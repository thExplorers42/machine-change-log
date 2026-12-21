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
