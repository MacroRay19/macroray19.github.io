// Converts Obsidian [[wikilinks]] at render time. Targets mapped in
// WIKI_LINK_MAP become internal links; everything else degrades to plain
// text so published pages never carry dead links into unimported notes.
// Only text nodes are rewritten, so code spans and code blocks stay literal.

const WIKI_LINK_MAP = {
  '00. AI 工程化': '/writing/ai-engineering',
  '01. AI 工程演进链：从 Prompt 到 Graph': '/writing/ai-engineering-evolution',
  '02. Loop Engineering 循环工程': '/writing/loop-engineering',
  '03. Prompt Engineering 提示词工程': '/writing/prompt-engineering',
  '04. Context Engineering 上下文工程': '/writing/context-engineering',
};

const WIKI_RE = /\[\[([^\][|]+)(?:\|([^\][]+))?\]\]/g;

export default function remarkWikilinks() {
  return (tree) => {
    const visit = (node) => {
      if (!node.children) return;
      const next = [];
      for (const child of node.children) {
        if (child.type === 'text' && WIKI_RE.test(child.value)) {
          WIKI_RE.lastIndex = 0;
          let last = 0;
          child.value.replace(WIKI_RE, (raw, target, label, offset) => {
            if (offset > last) next.push({ type: 'text', value: child.value.slice(last, offset) });
            const name = target.trim();
            const url = WIKI_LINK_MAP[name];
            const text = (label ?? name).trim();
            if (url) next.push({ type: 'link', url, children: [{ type: 'text', value: text }] });
            else next.push({ type: 'text', value: text });
            last = offset + raw.length;
            return raw;
          });
          if (last < child.value.length) next.push({ type: 'text', value: child.value.slice(last) });
        } else {
          visit(child);
          next.push(child);
        }
      }
      node.children = next;
    };
    visit(tree);
  };
}
