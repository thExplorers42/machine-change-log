// Small builders for Atlassian Document Format (issue descriptions and comments).
export const text = (t, marks) => ({ type: 'text', text: String(t), ...(marks ? { marks } : {}) });
export const strong = (t) => text(t, [{ type: 'strong' }]);
export const em = (t) => text(t, [{ type: 'em' }]);
export const code = (t) => text(t, [{ type: 'code' }]);
export const link = (t, href) => text(t, [{ type: 'link', attrs: { href } }]);

const inline = (parts) => parts.flat().filter((x) => x !== null && x !== undefined && x !== '').map((x) => (typeof x === 'string' ? text(x) : x));
export const p = (...parts) => {
  const content = inline(parts);
  return content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
};
export const heading = (level, t) => ({ type: 'heading', attrs: { level }, content: [text(t)] });
export const bullets = (items) => ({ type: 'bulletList', content: items.filter(Boolean).map((i) => ({ type: 'listItem', content: [Array.isArray(i) ? p(...i) : p(i)] })) });
export const panel = (panelType, ...content) => ({ type: 'panel', attrs: { panelType }, content });
export const rule = () => ({ type: 'rule' });
const cell = (type, value) => ({ type, content: [Array.isArray(value) ? p(...value) : p(value === '' || value === undefined || value === null ? '-' : value)] });
export const table = (headers, rows) => ({
  type: 'table',
  attrs: { isNumberColumnEnabled: false, layout: 'default' },
  content: [
    { type: 'tableRow', content: headers.map((h) => cell('tableHeader', h)) },
    ...rows.map((r) => ({ type: 'tableRow', content: r.map((v) => cell('tableCell', v)) })),
  ],
});
export const doc = (...content) => ({ type: 'doc', version: 1, content: content.flat().filter(Boolean) });

// Inline Markdown: **bold** and `code` only. Single * and _ are left as typed, so names such as
// free_default or a*b survive.
const mdInline = (line) => line.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g).filter(Boolean).map((part) => {
  if (/^\*\*[^*]+\*\*$/.test(part)) return strong(part.slice(2, -2));
  if (/^`[^`]+`$/.test(part)) return code(part.slice(1, -1));
  return text(part);
});

// The small Markdown subset that Rovo writes (paragraphs, **labels**, - and 1. lists, # headings) as ADF
// blocks, so a note reads in Jira the way the user saw it in Rovo. Lines of one paragraph keep their breaks.
export function fromMarkdown(md) {
  const blocks = [];
  let para = null;
  let list = null;
  const close = () => { para = null; list = null; };
  for (const raw of String(md).replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) { close(); continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { close(); blocks.push(rule()); continue; }
    const head = line.match(/^(#{1,6})\s+(.*)$/);
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (head) {
      close();
      blocks.push({ type: 'heading', attrs: { level: Math.min(6, head[1].length + 2) }, content: mdInline(head[2].replace(/\*\*/g, '')) });
    } else if (bullet || numbered) {
      para = null;
      const type = bullet ? 'bulletList' : 'orderedList';
      if (!list || list.type !== type) {
        list = type === 'orderedList' ? { type, attrs: { order: 1 }, content: [] } : { type, content: [] };
        blocks.push(list);
      }
      list.content.push({ type: 'listItem', content: [{ type: 'paragraph', content: mdInline((bullet || numbered)[1]) }] });
    } else if (/^\*\*[^*]+\*\*:?$/.test(line)) {
      // A line that is all bold is a section label: it stands alone, and the text after it starts afresh.
      close();
      blocks.push({ type: 'paragraph', content: mdInline(line) });
    } else {
      list = null;
      if (para) para.content.push({ type: 'hardBreak' }, ...mdInline(line));
      else { para = { type: 'paragraph', content: mdInline(line) }; blocks.push(para); }
    }
  }
  return blocks;
}
