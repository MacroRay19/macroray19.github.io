// One-off import from the local Obsidian vault into the writing collection.
// Re-run only after the vault copy is confirmed safe to publish. Note
// properties (created/updated/tags) are mapped into the blog frontmatter;
// wikilinks stay untouched in the body and are resolved at render time by
// src/plugins/remark-wikilinks.mjs.
// The vault path stays out of the repo; point OBSIDIAN_VAULT at the
// agent-engineering folder when running this script.
import { readFileSync, writeFileSync } from 'node:fs';

const VAULT = process.env.OBSIDIAN_VAULT;
if (!VAULT) {
  console.error('Usage: OBSIDIAN_VAULT=<path to vault folder> node scripts/import-writing.mjs');
  process.exit(1);
}
const OUT = new URL('../src/content/writing/', import.meta.url);

const IMPORTS = [
  {
    file: '00. AI 工程化.md',
    slug: 'ai-engineering',
    description: '把实验室里的模型变成生产级服务：部署、推理优化、MLOps 与监控回滚的完整命题。',
  },
  {
    file: '01. AI 工程演进链：从 Prompt 到 Graph.md',
    slug: 'ai-engineering-evolution',
    description: 'Prompt 到 Graph 的五个「X Engineering」不是营销轮换，而是一场瓶颈迁移的全景索引。',
  },
  {
    file: '02. Loop Engineering 循环工程.md',
    slug: 'loop-engineering',
    description: '让「下一次回车」不再由人按：Loop 的定义、四类型、五大件，以及三盆冷水。',
  },
  {
    file: '03. Prompt Engineering 提示词工程.md',
    slug: 'prompt-engineering',
    description: '写提示词的本质不是命令模型，而是塑造它的概率空间——演进链的起点。',
  },
  {
    file: '04. Context Engineering 上下文工程.md',
    slug: 'context-engineering',
    description: '模型未必知道，所以系统必须在合适的时机把正确的信息送进去：召回、压缩、组装。',
  },
];

function parseProps(fm) {
  const props = {};
  let m;
  if ((m = fm.match(/^created:\s*(.+)$/m))) props.pubDate = m[1].trim();
  if ((m = fm.match(/^updated:\s*(.+)$/m))) props.updated = m[1].trim();
  const inline = fm.match(/^tags:\s*\[(.+)\]$/m);
  if (inline) {
    props.tags = inline[1].split(',').map((s) => s.trim()).filter(Boolean);
  } else {
    const block = fm.match(/^tags:\s*\n((?:[ \t]*-[^\n]+\n?)+)/m);
    if (block) {
      props.tags = block[1]
        .split('\n')
        .map((l) => l.replace(/^[ \t]*-[ \t]*/, '').trim())
        .filter(Boolean);
    }
  }
  return props;
}

for (const { file, slug, description } of IMPORTS) {
  const raw = readFileSync(`${VAULT}/${file}`, 'utf8');
  const parsed = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const fm = parsed ? parsed[1] : '';
  const body = parsed ? parsed[2] : raw;
  const props = parseProps(fm);
  const title = file.replace(/\.md$/, '').replace(/^\d+\.\s*/, '');
  // The vault note repeats the title as an H1; the page template owns the H1.
  const stripped = body.trimStart().replace(/^#[^\n]*\n+/, '');
  const front = [
    '---',
    `title: "${title}"`,
    `description: "${description}"`,
    `pubDate: ${props.pubDate}`,
    props.updated ? `updated: ${props.updated}` : null,
    'series: Agent 工程化',
    'type: article',
    `tags: [${(props.tags ?? []).join(', ')}]`,
    '---',
    '',
  ].filter((l) => l !== null);
  writeFileSync(new URL(`${slug}.md`, OUT), [...front, stripped.trimStart()].join('\n') + '\n');
  console.log(`imported ${file} -> src/content/writing/${slug}.md`);
}
