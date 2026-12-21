// The robot's history, drawn: one bar per backup (how far it was from sign-off) and one lane per kind of record.
// Runs in a UI Kit Frame. The Machines page sends the stored events over the events bridge; nothing is fetched here.
import { events, router, view } from '@forge/bridge';
import { historyModel } from './model.js';

const NS = 'http://www.w3.org/2000/svg';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const GUTTER = 92; const BAR_TOP = 24; const BAR_BASE = 96; const LANES = { safety: 158, program: 200 };
const root = document.getElementById('root');
let model = null;

function el(parent, tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  parent.appendChild(n);
  return n;
}
const title = (n, text) => { const t = document.createElementNS(NS, 'title'); t.textContent = text; n.prepend(t); };
const day = (iso) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const time = (iso) => iso.slice(11, 16);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function tick(svg, cx, cy, cls, tip) {
  const g = el(svg, 'g');
  title(g, tip);
  el(g, 'circle', { cx, cy, r: 9, class: cls });
  el(g, 'path', { d: `M${cx - 4} ${cy}l3 3 5-6`, class: 'tick' });
}

function draw() {
  root.replaceChildren();
  if (!model || !model.columns.length) return;
  const { columns, lanes, hidden } = model;
  const W = Math.max(480, root.clientWidth);
  const colW = Math.min(190, (W - GUTTER - 8) / columns.length);
  const x = (i) => GUTTER + colW * (i + 0.5);
  const max = Math.max(1, ...columns.map((c) => (c.backup ? c.backup.safety + c.backup.behaviour : 0)));
  const describe = columns.filter((c) => c.backup).map((c) => `${day(c.at)} ${time(c.at)}: ${c.backup.signedOff ? 'signed off' : c.backup.safety + c.backup.behaviour ? `${c.backup.safety} safety, ${c.backup.behaviour} program differences` : 'matches sign-off'}`).join('; ');
  const hasRecords = lanes.safety.length + lanes.program.length > 0;
  const svg = el(root, 'svg', { width: W, height: hasRecords ? 216 : 128, role: 'img', 'aria-label': `Backups and change records in time order. ${describe}` });

  el(svg, 'text', { x: 0, y: 64, class: 'lane' }, 'Differences');
  el(svg, 'text', { x: 0, y: 80, class: 'sub' }, 'per backup');
  el(svg, 'line', { x1: GUTTER, x2: W, y1: BAR_BASE + 0.5, y2: BAR_BASE + 0.5, class: 'axis' });
  el(svg, 'text', { x: 0, y: BAR_BASE + 18, class: 'sub' }, 'UTC');

  let lastDay = null;
  columns.forEach((c, i) => {
    const cx = x(i);
    if (hasRecords) el(svg, 'line', { x1: cx, x2: cx, y1: BAR_BASE + 36, y2: LANES.program + 12, class: 'guide' });
    const d = day(c.at);
    if (d !== lastDay) el(svg, 'text', { x: cx, y: BAR_BASE + 31, 'text-anchor': 'middle', class: 'sub' }, d);
    el(svg, 'text', { x: cx, y: BAR_BASE + 17, 'text-anchor': 'middle' }, c.to !== c.at && day(c.to) !== d ? `to ${day(c.to)}` : time(c.at));
    lastDay = d;
    if (!c.backup) return;
    const { safety, behaviour, signedOff, count } = c.backup;
    if (!safety && !behaviour) {
      tick(svg, cx, BAR_BASE - 16, signedOff ? 'signed' : 'ok', signedOff ? 'Signed-off configuration' : `${plural(count, 'backup')} matching sign-off`);
      el(svg, 'text', { x: cx, y: BAR_BASE - 32, 'text-anchor': 'middle', class: 'sub' }, signedOff ? 'Signed off' : count > 1 ? `${count} match` : 'Matches');
      return;
    }
    const unit = (BAR_BASE - BAR_TOP - 8) / max;
    const w = Math.min(44, colW * 0.5);
    let y = BAR_BASE;
    for (const [n, cls, name] of [[behaviour, 'program', 'program'], [safety, 'safety', 'safety']]) {
      if (!n) continue;
      const h = Math.max(6, unit * n);
      y -= h;
      const r = el(svg, 'rect', { x: cx - w / 2, y, width: w, height: h - 1, rx: 3, class: cls });
      title(r, plural(n, `${name} difference`));
      if (h >= 16) el(svg, 'text', { x: cx, y: y + h / 2 + 4, 'text-anchor': 'middle', class: 'num' }, n);
      else el(svg, 'text', { x: cx + w / 2 + 6, y: y + h / 2 + 4, class: 'num' }, n);
    }
  });

  for (const [lane, y] of hasRecords ? Object.entries(LANES) : []) {
    el(svg, 'text', { x: 0, y: y + 4, class: 'lane' }, lane === 'safety' ? 'Safety' : 'Programs');
    el(svg, 'rect', { x: GUTTER, y: y - 1, width: W - GUTTER, height: 2, class: 'track' });
    for (const rec of lanes[lane]) {
      const x0 = rec.from < 0 ? GUTTER : x(rec.from) - 9;
      const x1 = rec.to === null ? W : x(rec.to);
      const restore = rec.steps.find((s) => s.type === 'restore');
      const xr = restore ? Math.max(x0, x(restore.at)) : x1;
      const state = rec.outcome === 'accepted' ? `Accepted${rec.by ? ` by ${rec.by}` : ''}${rec.reason ? `: ${rec.reason}` : ''}` : rec.outcome === 'restored' ? 'Restored' : restore ? 'Restore required' : 'Open';
      const g = el(svg, 'g');
      title(g, `${rec.key}: ${state}`);
      el(g, 'rect', { x: x0, y: y - 11, width: Math.max(18, x1 - x0), height: 22, rx: 11, class: restore ? 'restore' : 'open' });
      if (restore && xr > x0) el(g, 'rect', { x: x0, y: y - 11, width: xr - x0 + 9, height: 22, rx: 11, class: 'open' });
      const a = el(svg, 'a', { href: `/browse/${rec.key}`, tabindex: 0, 'aria-label': `${rec.key}, ${state}` });
      a.addEventListener('click', (ev) => { ev.preventDefault(); router.navigate(`/browse/${rec.key}`); });
      el(a, 'text', { x: x0 + 10, y: y + 4 }, rec.key);
      if (restore && x1 - xr > 118) el(svg, 'text', { x: xr + 16, y: y + 4 }, 'Restore required');
      if (rec.to === null && !restore && x1 - x0 > 110) el(svg, 'text', { x: x0 + 22 + rec.key.length * 7.5, y: y + 4 }, 'Open');
      if (rec.to !== null) {
        tick(svg, x1, y, 'ok', state);
        const word = rec.outcome === 'accepted' ? 'Accepted' : 'Restored';
        const next = lanes[lane].find((r) => r.from >= rec.to && r !== rec);
        const room = (next ? x(next.from) - 9 : W) - x1;
        if (room > 74) el(svg, 'text', { x: x1 + 14, y: y + 4, class: 'sub' }, word);
      }
    }
  }
  if (hidden) el(svg, 'text', { x: GUTTER, y: 12, class: 'sub' }, `${plural(hidden, 'earlier moment')} in Activity`);
  // Legend, right aligned on the first line.
  let lx = W - 142;
  for (const [cls, name] of [['safety', 'Safety'], ['program', 'Program']]) {
    el(svg, 'rect', { x: lx, y: 3, width: 10, height: 10, rx: 2, class: cls });
    el(svg, 'text', { x: lx + 15, y: 12, class: 'sub' }, name);
    lx += 72;
  }
}

view.theme.enable().catch(() => {});
let timer;
new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(draw, 60); }).observe(root);
events.on('mcl-history-data', (payload) => { model = historyModel(payload?.events || []); draw(); });
events.emit('mcl-history-ready');
