// Machine registry helpers: identity, state and the summary sentences people read.
import { listMachines, getMachine } from './store.js';

export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'machine';

export async function findMachine(hint) {
  if (!hint) return null;
  const h = String(hint).trim();
  const direct = await getMachine(slug(h));
  if (direct) return direct;
  const all = await listMachines();
  const lower = h.toLowerCase();
  return all.find((m) => m.id === h || m.name.toLowerCase() === lower || m.serial === h) || null;
}

// The name and cell a person typed for a robot, or an { error } to show them. Names are how people, Rovo and MCP clients
// refer to a robot, so two robots can't share one.
export function robotNames({ name, cell }, id, all) {
  const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const n = clean(name);
  if (!n) return { error: 'Give the robot a name.' };
  if (all.some((m) => m.id !== id && m.name.toLowerCase() === n.toLowerCase())) return { error: `Another robot is already called ${n}.` };
  return { name: n, cell: clean(cell) };
}

export const STATE_LABEL = {
  'no-backup': 'No backup yet',
  matches: 'Matches sign-off',
  'needs-review': 'Needs review',
  'needs-signoff': 'Needs safety sign-off',
  'restore-required': 'Restore required',
};

export function computeState(machine, overdueDays = 2) {
  const open = Object.values(machine.openRecords || {}).filter(Boolean);
  let state = 'matches';
  if (!machine.baseline) state = 'no-backup';
  else if (open.some((r) => r.status === 'restore-required')) state = 'restore-required';
  else if (machine.openRecords?.safety) state = 'needs-signoff';
  else if (open.length) state = 'needs-review';
  const last = machine.lastBackupAt ? Date.parse(machine.lastBackupAt) : null;
  // Sample robots only get the backups someone sends from the settings page, so they are never overdue.
  const overdue = !machine.sample && Boolean(machine.baseline) && (!last || Date.now() - last > overdueDays * 86400000);
  return { state, overdue };
}

export function machineLine(m) {
  return [m.name, [m.model, m.serial ? `serial ${m.serial}` : null].filter(Boolean).join(', '), m.cell].filter(Boolean).join(' · ');
}

export function snapshotChecksum(snapshot, models) {
  const inst = Object.entries(snapshot.files).filter(([, f]) => f.kind === 'installation');
  if (!inst.length) return null;
  const pick = inst.find(([p]) => /(^|\/)default\.installation$/.test(p)) || inst[0];
  return models(pick[1].hash)?.checksum || null;
}
