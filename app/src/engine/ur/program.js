// Parses a Universal Robots .urp program (gzip XML) into a flat, ordered list of program nodes.
import { parseXml, child } from '../xml.js';

const IGNORED_ATTRS = new Set(['reference', 'referenceName', 'id', 'kinematicsFlags', 'keepHidden', 'keepSynchronizedWithDisk', 'class']);
const PATH_TYPES = new Set(['Folder', 'SubProgram', 'Loop', 'If', 'ElseIf', 'Else', 'Thread', 'Switch', 'Case', 'Until', 'Event']);

function linkParents(el, parent = null) {
  el.parent = parent;
  for (const c of el.children) linkParents(c, el);
}

// Resolves PolyScope's relative references such as "../../../../Assignment[2]/variable".
function resolveRef(from, ref) {
  let el = from;
  for (const step of String(ref).split('/')) {
    if (!el) return null;
    if (step === '..') { el = el.parent; continue; }
    if (step === '.' || step === '') continue;
    const m = /^([^[\]]+)(?:\[(\d+)\])?$/.exec(step);
    if (!m) return null;
    const matches = el.children.filter((c) => c.tag === m[1]);
    el = matches[(m[2] ? Number(m[2]) : 1) - 1];
  }
  return el;
}

function exprText(el) {
  if (!el) return '';
  let s = '';
  for (const c of el.children) {
    if (c.tag === 'ExpressionChar') s += c.attrs.character ?? '';
    else if (c.tag === 'ExpressionToken') s += c.attrs.token ?? '';
    else if (c.tag === 'ExpressionVariable' || c.tag === 'ExpressionWaypoint' || c.tag === 'ExpressionGeomFeature') {
      const refEl = c.children[0];
      const target = refEl?.attrs.reference ? resolveRef(refEl, refEl.attrs.reference) : null;
      s += target?.attrs.name || refEl?.attrs.referencedName || c.attrs.referencedName || 'value';
    } else s += exprText(c);
  }
  return s.trim();
}

function programChildren(el) {
  const own = child(el, 'children');
  if (own) return own.children;
  for (const wrapper of el.children) {
    if (wrapper.tag === 'subprogram' || wrapper.tag === 'suppressedNode') {
      const inner = child(wrapper, 'children');
      if (inner) return inner.children;
    }
  }
  return [];
}

function plainAttrs(el) {
  const out = {};
  for (const [k, v] of Object.entries(el.attrs)) if (!IGNORED_ATTRS.has(k)) out[k] = String(v);
  return out;
}

function describe(el) {
  let tag = el.tag;
  let src = el;
  let suppressed = false;
  if (tag === 'SuppressedNode') {
    const inner = child(el, 'suppressedNode');
    if (inner) { src = inner; tag = inner.attrs.class || 'Node'; suppressed = true; }
  }
  const node = { type: tag, name: '', attrs: {} };
  const a = src.attrs;
  switch (tag) {
    case 'Move': {
      const wp = programChildren(src).find((c) => c.tag === 'Waypoint');
      node.name = wp?.attrs.name || '';
      node.attrs = {
        motionType: a.motionType || '', speed: a.speed ?? '', acceleration: a.acceleration ?? '',
        blendRadius: a.blendRadius ?? '', feature: child(src, 'feature')?.attrs.referencedName || '',
        tcp: child(src, 'tcp')?.attrs.referencedName || (a.useActiveTCP === 'true' ? 'Active TCP' : ''),
      };
      break;
    }
    case 'Waypoint': {
      const pos = child(src, 'position');
      const mp = child(src, 'motionParameters')?.attrs || {};
      node.name = a.name || '';
      node.attrs = {
        kind: a.type || '', joints: child(pos, 'JointAngles')?.attrs.angles || '',
        tcpOffset: child(pos, 'TCPOffset')?.attrs.pose || '', baseToFeature: child(src, 'BaseToFeature')?.attrs.pose || '',
        blendRadius: mp.blendRadius ?? '', cartesianSpeed: mp.cartesianSpeed ?? '', cartesianAcceleration: mp.cartesianAcceleration ?? '',
        jointSpeed: mp.jointSpeed ?? '', jointAcceleration: mp.jointAcceleration ?? '',
      };
      break;
    }
    case 'Folder':
      node.name = a.name || '';
      break;
    case 'SubProgram': {
      const sp = child(src, 'subprogram');
      node.name = sp?.attrs.name || '';
      node.attrs = { file: child(sp || src, 'programFile')?.attrs['resolves-to'] || '' };
      break;
    }
    case 'Contributed': {
      node.type = `URCap:${a.strategyProgramNodeType || 'node'}`;
      node.attrs = { urcap: a.strategyURCapName || '' };
      for (const d of child(src, 'dataModel')?.children || []) if (d.attrs.key) node.attrs[d.attrs.key] = d.attrs.value ?? '';
      break;
    }
    case 'Comment':
      node.attrs = { comment: a.comment || '' };
      break;
    default: {
      node.attrs = plainAttrs(src);
      const expr = exprText(child(src, 'expression'));
      if (expr) node.attrs.expression = expr;
      const variable = child(src, 'variable') || child(src, 'loopVariable');
      if (variable?.attrs.name) node.attrs.variable = variable.attrs.name;
      for (const c of src.children) {
        if (['children', 'expression', 'variable', 'loopVariable', 'suppressedNode', 'subprogram'].includes(c.tag)) continue;
        if (c.attrs.value !== undefined) node.attrs[c.tag] = String(c.attrs.value);
        else if (c.text && c.text.trim()) node.attrs[c.tag] = c.text.trim();
        else if (c.attrs.referencedName) node.attrs[c.tag] = c.attrs.referencedName;
      }
      if (tag === 'Popup' || tag === 'Assignment' || tag === 'Loop') node.name = '';
    }
  }
  if (suppressed) node.attrs.suppressed = 'yes';
  return { node, src };
}

const TYPE_LABELS = { 'gui.program.direction.MoveDirectionNode': 'Direction', CallSubProgram: 'Call subprogram', CircleMove: 'Circle move' };

export function labelOf(n) {
  switch (n.type) {
    case 'Move': return `${n.attrs.motionType || 'Move'}${n.name ? ` to ${n.name}` : ''}`;
    case 'Waypoint': return `Waypoint ${n.name || '(unnamed)'}`;
    case 'Folder': return `Folder "${n.name}"`;
    case 'SubProgram': return `Subprogram ${n.name}`;
    case 'Assignment': return `Assignment ${n.attrs.variable || ''}`.trim();
    case 'Wait': return 'Wait';
    case 'Popup': return 'Popup';
    case 'Comment': return 'Comment';
    default:
      if (n.type.startsWith('URCap:')) return `${n.type.slice(6)} (${(n.attrs.urcap || 'URCap').replace(/_/g, ' ')})`;
      if (TYPE_LABELS[n.type]) return TYPE_LABELS[n.type];
      return n.type.replace(/^gui\.program\.[a-z.]*\./, '').replace(/Node$/, '');
  }
}

export function parseProgram(text, fileName = '') {
  const root = parseXml(text);
  if (root.tag !== 'URProgram') throw new Error(`${fileName || 'File'} is not a Universal Robots program.`);
  linkParents(root);
  const nodes = [];
  const counts = new Map();
  const walk = (els, depth, path) => {
    for (const el of els) {
      const { node, src } = describe(el);
      node.depth = depth;
      node.path = path;
      node.label = labelOf(node);
      // Same-named siblings (two "If" nodes in one folder) get a number so each change keeps its own identity.
      const slot = `${path.join('/')}|${node.label}`;
      const seen = counts.get(slot) || 0;
      counts.set(slot, seen + 1);
      if (seen > 0) node.label = `${node.label} #${seen + 1}`;
      nodes.push(node);
      const nextPath = PATH_TYPES.has(node.type) || node.type === 'Move' ? [...path, node.label] : path;
      walk(programChildren(src), depth + 1, nextPath);
    }
  };
  const main = child(child(root, 'children'), 'MainProgram') || root;
  walk(programChildren(main), 0, []);
  const a = root.attrs;
  return {
    kind: 'program',
    name: a.name || fileName.replace(/\.urp$/, ''),
    serial: a.robotSerialNumber || null,
    installation: a.installation || '',
    lastSavedIn: a.lastSavedIn || null,
    createdIn: a.createdIn || null,
    nodes,
  };
}
