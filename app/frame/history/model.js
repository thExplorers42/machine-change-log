// Turns a machine's stored events into the drawn history: columns in time order, a bar for each backup and a lane
// segment for each change record. Pure, so the unit tests check it.
import { backupDrift, isBackup } from '../../src/activity.js';

const UNIT = { safety: 'safety', behaviour: 'program' };
const RECORD_EVENTS = ['record-opened', 'sent-for-signoff', 'restore-required', 'accepted', 'restored'];

export function historyModel(events, maxColumns = 12) {
  const sorted = [...events].filter((e) => isBackup(e) || RECORD_EVENTS.includes(e.type)).sort((a, b) => a.at.localeCompare(b.at));
  // Events of one backup share its arrival time: one column.
  const moments = [];
  for (const e of sorted) {
    let m = moments.at(-1);
    if (!m || m.at !== e.at) { m = { at: e.at, to: e.at, backup: null, marks: [] }; moments.push(m); }
    if (isBackup(e)) m.backup = { ...backupDrift(e), signedOff: e.type === 'signed-off', count: 1 };
    else m.marks.push(e);
  }
  // Runs of backups that match and change nothing fold into one column.
  const quiet = (m) => m.backup && !m.backup.signedOff && !m.marks.length && !m.backup.safety && !m.backup.behaviour;
  const columns = [];
  for (const m of moments) {
    const last = columns.at(-1);
    if (last && quiet(last) && quiet(m)) { last.backup.count += 1; last.to = m.at; } else columns.push(m);
  }
  const hidden = Math.max(0, columns.length - maxColumns);
  const lanes = { safety: [], program: [] };
  const open = new Map();
  columns.forEach((c, i) => {
    for (const e of c.marks) {
      const lane = lanes[UNIT[e.unit]];
      if (!lane) continue;
      let rec = open.get(e.issueKey);
      if (!rec) { rec = { key: e.issueKey, from: i, to: null, outcome: null, steps: [] }; open.set(e.issueKey, rec); lane.push(rec); }
      if (e.type === 'record-opened') rec.count = e.count || null;
      if (e.type === 'restore-required') rec.steps.push({ at: i, type: 'restore', by: e.by || null });
      if (e.type === 'accepted' || e.type === 'restored') { rec.to = i; rec.outcome = e.type; rec.by = e.by || null; rec.reason = e.reason || null; }
    }
  });
  const shift = (rec) => ({ ...rec, from: rec.from - hidden, to: rec.to === null ? null : rec.to - hidden, steps: rec.steps.map((s) => ({ ...s, at: s.at - hidden })) });
  const visible = (rec) => rec.to === null || rec.to >= 0;
  return {
    hidden,
    columns: columns.slice(hidden).map(({ at, to, backup }) => ({ at, to, backup })),
    lanes: { safety: lanes.safety.map(shift).filter(visible), program: lanes.program.map(shift).filter(visible) },
  };
}
