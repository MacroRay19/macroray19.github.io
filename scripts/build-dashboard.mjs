// Builds the Markdown publish dashboard in the vault (发布看板.md).
// Runs after sync so the list reflects what was just published or retracted.
// Kept as Markdown because this machine's DLP encrypts .base files, which
// Obsidian cannot read back.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const cfg = JSON.parse(readFileSync(join(repo, 'scripts/publish.local.json'), 'utf8'));
const vault = cfg.vault;
const dirs = cfg.dirs ?? ['.'];

function parse(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  const fm = m ? m[1] : '';
  const line = (k) => {
    const r = fm.match(new RegExp(`^${k}:\\s*["']?(.+?)["']?\\s*$`, 'm'));
    return r ? r[1].replace(/^["']|["']$/g, '').trim() : '';
  };
  return {
    publish: /^publish:\s*["']?true["']?\s*$/mi.test(fm),
    marked: /^publish:/mi.test(fm),
    slug: line('slug'),
    created: line('created'),
  };
}

function fallbackSlug(stem) {
  const base = stem.replace(/^\d+[.\s]*/, '').trim();
  return /^[A-Za-z0-9][A-Za-z0-9 _-]*$/.test(base) ? base.toLowerCase().replace(/\s+/g, '-') : '';
}

const published = [];
const marked = [];
for (const dir of dirs) {
  const abs = join(vault, dir);
  if (!existsSync(abs)) continue;
  for (const f of readdirSync(abs).filter((f) => f.endsWith('.md'))) {
    const raw = readFileSync(join(abs, f), 'utf8');
    const p = parse(raw);
    if (!p.marked) continue;
    const stem = basename(f, '.md');
    const slug = p.slug || fallbackSlug(stem);
    const note = { file: stem, slug, created: p.created, publish: p.publish };
    marked.push(note);
    if (p.publish && slug) published.push(note);
  }
}

published.sort((a, b) => (b.created || '').localeCompare(a.created || ''));
marked.sort((a, b) => (b.created || '').localeCompare(a.created || ''));

const rows = published
  .map(
    (n) =>
      `| [[${n.file}]] | \`${n.slug}\` | ${n.created || '—'} | [打开](https://macroray19.github.io/writing/${n.slug}/) |`,
  )
  .join('\n');

const falseRows = marked
  .filter((n) => !n.publish)
  .map((n) => `| [[${n.file}]] | \`${n.slug || '（未填）'}\` | ${n.created || '—'} | publish: false |`)
  .join('\n');

const pendingSlug = marked
  .filter((n) => n.publish && !n.slug)
  .map((n) => `| [[${n.file}]] | 缺 slug | ${n.created || '—'} | 不会发布 |`)
  .join('\n');

const out = `# 发布看板

> 线上博客：<https://macroray19.github.io/>  
> 由脚本根据笔记 frontmatter 生成（\`publish: true\` 即可上线），最后更新：${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC

## 已发布（${published.length} 篇）

| 笔记 | URL slug | 日期 | 线上 |
| --- | --- | --- | --- |
${rows || '| — | — | — | — |'}

${falseRows ? `## 已标记未发布 / 已下架\n\n| 笔记 | URL slug | 日期 | 状态 |\n| --- | --- | --- | --- |\n${falseRows}\n` : ''}${pendingSlug ? `## 已标记但缺 slug（不会发布）\n\n| 笔记 | slug | 日期 | 状态 |\n| --- | --- | --- | --- |\n${pendingSlug}\n` : ''}
## 怎么用

- 在 Obsidian 打开本页即可看当前已发布文章；点第一列跳笔记，点「打开」看线上
- 发布/下架：修改笔记的 \`publish\` 属性，再按发布快捷键（本页随后自动刷新）
- 想改日期：改笔记的 \`created\` 属性
`;

const outDir = join(vault, '00 看板索引');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, '发布看板.md'), out, 'utf8');
console.log(`dashboard updated: ${published.length} published, ${marked.length} marked`);
