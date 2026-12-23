// Syncs vault notes marked `publish: true` into the writing collection.
// The vault stays the single source of truth: generated posts carry a
// `source` frontmatter key pointing at the vault file, and a note that
// loses the marker (or is deleted) retracts its post on the next run.
// Notes without the marker are never touched, and hand-written posts in
// the collection (no source key) are out of scope for this script.
//
// Vault location: OBSIDIAN_VAULT env var, or scripts/publish.local.json
// (gitignored): { "vault": "...", "dirs": ["relative/folder"], "defaultSeries": "..." }
// Only top-level .md files of each configured dir are scanned.
// `--list` reports the publish state on both sides without writing.

import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';

const OUT = new URL('../src/content/writing/', import.meta.url);
const CONFIG_FILE = new URL('./publish.local.json', import.meta.url);
const TYPES = new Set(['article', 'essay', 'note']);
const LIST_ONLY = process.argv.includes('--list');

function loadConfig() {
  if (process.env.OBSIDIAN_VAULT) {
    return { vault: process.env.OBSIDIAN_VAULT, dirs: ['.'] };
  }
  if (existsSync(CONFIG_FILE)) {
    const cfg = JSON.parse(readFileSync(CONFIG_FILE, 'utf8'));
    if (!cfg.vault) throw new Error('publish.local.json is missing "vault"');
    cfg.dirs ??= ['.'];
    return cfg;
  }
  console.error(
    'Vault not configured: set OBSIDIAN_VAULT, or create scripts/publish.local.json',
  );
  process.exit(1);
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  return { fm: m ? m[1] : '', body: m ? m[2] : raw };
}

function parseProps(fm) {
  const props = {};
  const line = (key) => fm.match(new RegExp(`^${key}:\s*(.+)$`, 'm'))?.[1].trim();
  for (const key of ['publish', 'slug', 'title', 'description', 'series', 'type', 'created', 'updated']) {
    props[key] = line(key);
  }
  props.publish = /^publish:\s*['"]?true['"]?\s*$/mi.test(fm);
  const inline = fm.match(/^tags:\s*\[(.+)\]$/m);
  if (inline) {
    props.tags = inline[1].split(',').map((s) => s.trim()).filter(Boolean);
  } else {
    const block = fm.match(/^tags:\s*\n((?:[ \t]*-[^\n]+\n?)+)/m);
    if (block) {
      props.tags = block[1].split('\n').map((l) => l.replace(/^[ \t]*-[ \t]*/, '').trim()).filter(Boolean);
    }
  }
  return props;
}

function slugify(stem) {
  const base = stem.replace(/^\d+[.\s]*/, '').trim();
  if (/^[A-Za-z0-9][A-Za-z0-9 _-]*$/.test(base)) {
    return base.toLowerCase().replace(/\s+/g, '-');
  }
  return null; // CJK or mixed names need an explicit `slug` in frontmatter
}

function firstParagraph(body) {
  for (const line of body.split('\n')) {
    const t = line.replace(/^>\s?/, '').trim();
    if (!t || t.startsWith('#') || t.startsWith('---')) continue;
    const plain = t.replace(/[*_`[\]]/g, '').replace(/^一句话[：:]\s*/, '');
    return plain.length > 60 ? `${plain.slice(0, 60).trimEnd()}…` : plain;
  }
  return '';
}

const config = loadConfig();

if (LIST_ONLY) {
  console.log('== vault 中标记 publish: true 的笔记 ==');
  let marked = 0;
  for (const dir of config.dirs) {
    const abs = `${config.vault}/${dir}`.replace(/\/+$/, '');
    if (!existsSync(abs)) continue;
    for (const file of readdirSync(abs).filter((f) => f.endsWith('.md'))) {
      const { fm } = parseFrontmatter(readFileSync(`${abs}/${file}`, 'utf8'));
      const props = parseProps(fm);
      if (!props.publish) continue;
      marked++;
      const slug = props.slug || slugify(file.replace(/\.md$/, '')) || '(缺 slug，不会发布)';
      console.log(`  ${slug}  ← ${dir}/${file}  pubDate: ${props.created || '(缺 created，不会发布)'}`);
    }
  }
  if (!marked) console.log('  （无）');

  console.log('== 博客 collection 中由脚本管理的文章（带 source 标记）==');
  let managed = 0;
  for (const f of readdirSync(OUT).filter((f) => f.endsWith('.md'))) {
    const raw = readFileSync(new URL(f, OUT), 'utf8');
    const source = raw.match(/^source:\s*(.+)$/m)?.[1].trim();
    if (!source) continue;
    managed++;
    const pubDate = raw.match(/^pubDate:\s*(.+)$/m)?.[1].trim() || '?';
    console.log(`  ${f.replace(/\.md$/, '')}  ← ${source}  pubDate: ${pubDate}`);
  }
  if (!managed) console.log('  （无）');

  console.log('== 其他已发布文章（手写或旧流程导入，不受同步影响）==');
  const rest = readdirSync(OUT).filter(
    (f) => f.endsWith('.md') && !readFileSync(new URL(f, OUT), 'utf8').match(/^source:/m),
  );
  for (const f of rest) console.log(`  ${f.replace(/\.md$/, '')}`);
  if (!rest.length) console.log('  （无）');
  process.exit(0);
}

const now = new Date().toISOString().slice(0, 10);
const managed = new Map(); // slug -> source file (published this run)
let imported = 0;
let skipped = 0;

for (const dir of config.dirs) {
  const abs = `${config.vault}/${dir}`.replace(/\/+$/, '');
  if (!existsSync(abs)) {
    console.error(`[skip] folder not found: ${abs}`);
    continue;
  }
  for (const file of readdirSync(abs).filter((f) => f.endsWith('.md'))) {
    const raw = readFileSync(`${abs}/${file}`, 'utf8');
    const { fm, body } = parseFrontmatter(raw);
    const props = parseProps(fm);
    if (!props.publish) continue;

    const stem = file.replace(/\.md$/, '');
    const slug = props.slug || slugify(stem);
    if (!slug) {
      console.warn(`[skip] ${file}: CJK filename needs an explicit "slug:" in frontmatter`);
      skipped++;
      continue;
    }
    if (managed.has(slug)) {
      console.warn(`[skip] ${file}: slug "${slug}" already taken by ${managed.get(slug)}`);
      skipped++;
      continue;
    }
    if (!props.created) {
      console.warn(`[skip] ${file}: missing "created:" property (used as pubDate)`);
      skipped++;
      continue;
    }

    const type = TYPES.has(props.type) ? props.type : 'article';
    if (props.type && !TYPES.has(props.type)) console.warn(`[warn] ${file}: unknown type "${props.type}", using "article"`);
    const series = props.series || config.defaultSeries;
    const description = props.description || firstParagraph(body);
    const title = props.title || stem.replace(/^\d+[.\s]*/, '');

    // The vault note repeats the title as an H1; the page template owns the H1.
    const stripped = body.trimStart().replace(/^#[^\n]*\n+/, '');
    const front = [
      '---',
      `title: ${JSON.stringify(title)}`,
      `description: ${JSON.stringify(description)}`,
      `pubDate: ${props.created}`,
      props.updated ? `updated: ${props.updated}` : null,
      series ? `series: ${JSON.stringify(series)}` : null,
      `type: ${type}`,
      `tags: [${(props.tags ?? []).join(', ')}]`,
      `source: ${file}`,
      '---',
      '',
    ].filter((l) => l !== null);
    writeFileSync(new URL(`${slug}.md`, OUT), [...front, stripped.trimStart()].join('\n') + '\n');
    managed.set(slug, file);
    console.log(`[ok] ${file} -> src/content/writing/${slug}.md`);
    imported++;
  }
}

// Retract posts whose vault source is gone or no longer marked publish.
let retracted = 0;
for (const f of readdirSync(OUT).filter((f) => f.endsWith('.md'))) {
  const raw = readFileSync(new URL(f, OUT), 'utf8');
  const source = raw.match(/^source:\s*(.+)$/m)?.[1].trim();
  if (!source || managed.has(f.replace(/\.md$/, ''))) continue;
  const abs = `${config.vault}/${config.dirs[0] === '.' ? '' : `${config.dirs[0]}/`}${source}`;
  if (!existsSync(abs)) {
    unlinkSync(new URL(f, OUT));
    console.log(`[retracted] ${f}: vault note deleted`);
    retracted++;
    continue;
  }
  const { fm } = parseFrontmatter(readFileSync(abs, 'utf8'));
  if (!/^publish:\s*['"]?true['"]?\s*$/mi.test(fm)) {
    unlinkSync(new URL(f, OUT));
    console.log(`[retracted] ${f}: publish flag off`);
    retracted++;
  }
}

console.log(`done: ${imported} imported, ${retracted} retracted, ${skipped} skipped`);
console.log(`done: ${imported} imported, ${retracted} retracted, ${skipped} skipped`);
if (imported === 0 && retracted === 0 && skipped === 0) {
  console.log('(no notes carry "publish: true" yet)');
}
