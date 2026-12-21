import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stateFilter } from '../src/state-filter.js';

const MACHINES = [
  { id: 'a', state: 'matches', overdue: false },
  { id: 'b', state: 'needs-signoff', overdue: false },
  { id: 'c', state: 'needs-review', overdue: true },
  { id: 'd', state: 'restore-required', overdue: false },
];
const ids = (value) => {
  const { filter } = stateFilter(value);
  return (filter ? MACHINES.filter(filter) : MACHINES).map((m) => m.id).join('');
};

test('needs-review includes machines waiting for safety sign-off', () => {
  // Found live on 2026-12-21: an MCP call with state=needs-review returned no machines while Robot B needed sign-off.
  assert.equal(ids('needs-review'), 'bc');
  assert.equal(ids('needs-signoff'), 'b');
});

test('on-screen labels and loose spellings are accepted', () => {
  assert.equal(ids('Needs safety sign-off'), 'b');
  assert.equal(ids('Matches sign-off'), 'a');
  assert.equal(ids('restore_required'), 'd');
  assert.equal(ids('Backup overdue'), 'c');
});

test('an empty or unknown filter lists every machine, never none', () => {
  assert.equal(ids(undefined), 'abcd');
  assert.equal(ids('all'), 'abcd');
  assert.equal(ids('broken'), 'abcd');
  assert.match(stateFilter('broken').note, /Unknown state filter "broken"/);
  assert.equal(stateFilter('needs-review').note, null);
});

test('event type filter: known types, groups, and unknown values list everything', async () => {
  const { eventTypeFilter } = await import('../src/state-filter.js');
  const EVENTS = ['backup', 'record-opened', 'sent-for-signoff', 'accepted', 'restore-required', 'restored'].map((type) => ({ type }));
  const types = (v) => { const { filter } = eventTypeFilter(v); return (filter ? EVENTS.filter(filter) : EVENTS).map((e) => e.type).join(','); };
  assert.equal(types('sent-for-signoff'), 'sent-for-signoff');
  assert.equal(types('Restore required'), 'restore-required');
  assert.equal(types('declined'), 'restore-required');
  assert.equal(types('decisions'), 'sent-for-signoff,accepted,restore-required,restored');
  assert.equal(types('nonsense'), EVENTS.map((e) => e.type).join(','));
  assert.match(eventTypeFilter('nonsense').note, /Unknown event type/);
});
