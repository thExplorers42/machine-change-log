import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupsPerDay, backupDrift } from '../src/activity.js';
import { historyModel } from '../frame/history/model.js';

const at = (d, h) => `2026-12-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:00:00.000Z`;
const STORY = [
  { type: 'signed-off', at: at(20, 1) },
  { type: 'record-opened', at: at(21, 1), unit: 'safety', issueKey: 'MCL-1', count: 6 },
  { type: 'record-opened', at: at(21, 1), unit: 'behaviour', issueKey: 'MCL-2', count: 3 },
  { type: 'backup', at: at(21, 1), summary: 'Backup differs from sign-off: 6 safety differences, 3 behaviour differences.' },
  { type: 'restore-required', at: at(21, 8), unit: 'safety', issueKey: 'MCL-1', by: 'A' },
  { type: 'accepted', at: at(21, 9), unit: 'behaviour', issueKey: 'MCL-2', by: 'B', reason: 'ok on day shift' },
  { type: 'restored', at: at(21, 10), unit: 'safety', issueKey: 'MCL-1' },
  { type: 'backup', at: at(21, 10), drift: { safety: 0, behaviour: 0 }, summary: 'Backup matches the signed-off configuration.' },
];

test('history: one column per moment, a lane segment per record with its outcome', () => {
  const m = historyModel([...STORY].reverse());
  assert.equal(m.columns.length, 5);
  assert.deepEqual(m.columns.map((c) => c.backup && [c.backup.safety, c.backup.behaviour]), [[0, 0], [6, 3], null, null, [0, 0]]);
  const [s] = m.lanes.safety; const [p] = m.lanes.program;
  assert.deepEqual([s.key, s.from, s.to, s.outcome, s.steps[0].at], ['MCL-1', 1, 4, 'restored', 2]);
  assert.deepEqual([p.key, p.from, p.to, p.outcome, p.reason], ['MCL-2', 1, 3, 'accepted', 'ok on day shift']);
});

test('history: matching backups in a row fold into one column; old columns are counted, not drawn', () => {
  const quiet = Array.from({ length: 5 }, (_, i) => ({ type: 'backup', at: at(22 + i, 1), drift: { safety: 0, behaviour: 0 } }));
  const m = historyModel([...STORY, ...quiet]);
  assert.equal(m.columns.length, 6);
  assert.equal(m.columns.at(-1).backup.count, 5);
  const short = historyModel([...STORY, ...quiet], 3);
  assert.equal(short.hidden, 3);
  assert.equal(short.lanes.safety[0].from, -2);
  assert.equal(historyModel(STORY.slice(0, 2)).lanes.safety[0].to, null);
});

test('activity: backups per day count matches and differences, and read the counts of older events', () => {
  assert.deepEqual(backupDrift(STORY[3]), { safety: 6, behaviour: 3 });
  const days = backupsPerDay(STORY, 3, Date.parse(at(22, 5)));
  assert.deepEqual(days, [{ day: '2026-12-20', matches: 1, differs: 0 }, { day: '2026-12-21', matches: 1, differs: 1 }, { day: '2026-12-22', matches: 0, differs: 0 }]);
});
