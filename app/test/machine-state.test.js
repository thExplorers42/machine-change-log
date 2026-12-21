import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeState } from '../src/machines.js';

const DAY = 86400000;
const machine = (extra) => ({ baseline: { id: 'b1' }, openRecords: {}, lastBackupAt: new Date(Date.now() - 5 * DAY).toISOString(), ...extra });

test('a real machine with no backup for longer than the threshold is overdue', () => {
  assert.equal(computeState(machine({}), 2).overdue, true);
  assert.equal(computeState(machine({ lastBackupAt: new Date().toISOString() }), 2).overdue, false);
});

test('sample robots are never overdue: they only get the backups sent from the settings page', () => {
  assert.equal(computeState(machine({ sample: true }), 2).overdue, false);
  assert.equal(computeState(machine({ sample: true, lastBackupAt: null }), 2).overdue, false);
});

test('state follows the open records', () => {
  assert.equal(computeState(machine({ openRecords: { safety: { key: 'MCL-1', status: 'waiting-approval' } } })).state, 'needs-signoff');
  assert.equal(computeState(machine({ openRecords: { behaviour: { key: 'MCL-2', status: 'under-review' } } })).state, 'needs-review');
  assert.equal(computeState(machine({ openRecords: { safety: { key: 'MCL-1', status: 'restore-required' } } })).state, 'restore-required');
  assert.equal(computeState({ openRecords: {} }).state, 'no-backup');
});
