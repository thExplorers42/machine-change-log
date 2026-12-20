// Minimal XML tree on top of fast-xml-parser: { tag, attrs, children, text }.
import { XMLParser } from 'fast-xml-parser';

const parser = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  attributeNamePrefix: '',
  parseAttributeValue: false,
  parseTagValue: false,
  trimValues: false,
  processEntities: true,
  htmlEntities: false,
  ignoreDeclaration: true,
  ignorePiTags: true,
});

function convert(node) {
  const tag = Object.keys(node).find((k) => k !== ':@');
  if (tag === '#text') return { text: String(node['#text']) };
  const el = { tag, attrs: node[':@'] || {}, children: [], text: '' };
  for (const c of node[tag] || []) {
    const cc = convert(c);
    if (cc.tag) el.children.push(cc);
    else el.text += cc.text;
  }
  return el;
}

export function parseXml(text) {
  const out = parser.parse(text);
  const root = (Array.isArray(out) ? out : []).map(convert).find((n) => n.tag);
  if (!root) throw new Error('The file is not readable XML.');
  return root;
}

export const child = (el, tag) => (el ? el.children.find((c) => c.tag === tag) : undefined);
export const childrenOf = (el, tag) => (el ? el.children.filter((c) => c.tag === tag) : []);
