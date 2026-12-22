import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeState, robotNames } from '../src/machines.js';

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

test('a robot gets a tidy name and cell, and no two robots share a name', () => {
  const all = [{ id: 'ur-1', name: 'UR robot 1' }, { id: 'ur-2', name: 'Palletizer' }];
  assert.deepEqual(robotNames({ name: '  Welder   1 ', cell: ' Cell 4 ' }, 'ur-1', all), { name: 'Welder 1', cell: 'Cell 4' });
  assert.deepEqual(robotNames({ name: 'palletizer', cell: '' }, 'ur-2', all), { name: 'palletizer', cell: '' });
  assert.match(robotNames({ name: 'PALLETIZER' }, 'ur-1', all).error, /already called/);
  assert.match(robotNames({ name: '   ' }, 'ur-1', all).error, /Give the robot a name/);
});
