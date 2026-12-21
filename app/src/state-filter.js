// The state filter of the list-machines action (Rovo and MCP). Agents pass what they think the state is called,
// so keys and on-screen labels are both accepted. An unknown value never yields an empty list: an empty answer
// would read as "no machine needs attention", the one answer this app must not give by mistake.
const FILTERS = {
  matches: (m) => m.state === 'matches',
  // Anything waiting for a decision, including safety sign-off.
  'needs-review': (m) => m.state === 'needs-review' || m.state === 'needs-signoff',
  'needs-signoff': (m) => m.state === 'needs-signoff',
  'restore-required': (m) => m.state === 'restore-required',
  overdue: (m) => Boolean(m.overdue),
  'no-backup': (m) => m.state === 'no-backup',
};
const ALIASES = {
  'matches-sign-off': 'matches', match: 'matches', matching: 'matches',
  'needs-safety-sign-off': 'needs-signoff', 'needs-sign-off': 'needs-signoff', 'safety-sign-off': 'needs-signoff',
  review: 'needs-review', open: 'needs-review', differs: 'needs-review',
  restore: 'restore-required', 'backup-overdue': 'overdue', 'no-backup-yet': 'no-backup',
};

// Returns { filter, note }: filter is null when every machine should be listed; note explains an ignored value.
export function stateFilter(value) {
  const key = String(value ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-');
  if (!key || key === 'all' || key === 'any') return { filter: null, note: null };
  const filter = FILTERS[ALIASES[key] || key];
  if (filter) return { filter, note: null };
  return { filter: null, note: `Unknown state filter "${value}", so all machines are listed. Known states: ${Object.keys(FILTERS).join(', ')}.` };
}

// The event type filter of the search-changes action, with the same rule: an unknown value filters nothing.
const EVENT_TYPES = ['machine-added', 'backup', 'signed-off', 'auto-accepted', 'record-opened', 'sent-for-signoff',
  'accepted', 'restore-required', 'restored', 'backup-overdue'];
const EVENT_GROUPS = {
  decisions: ['accepted', 'restore-required', 'restored', 'sent-for-signoff'],
  approved: ['accepted'], approval: ['accepted'], declined: ['restore-required'], decline: ['restore-required'],
  opened: ['record-opened'], records: ['record-opened'], record: ['record-opened'], backups: ['backup'],
  overdue: ['backup-overdue'],
};

export function eventTypeFilter(value) {
  const key = String(value ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-');
  if (!key || key === 'all' || key === 'any') return { filter: null, note: null };
  const types = EVENT_TYPES.includes(key) ? [key] : EVENT_GROUPS[key];
  if (types) return { filter: (e) => types.includes(e.type), note: null };
  return { filter: null, note: `Unknown event type "${value}", so all events are listed. Known types: ${EVENT_TYPES.join(', ')}, or decisions.` };
}
