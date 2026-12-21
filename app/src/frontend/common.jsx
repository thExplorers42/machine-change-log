import React from 'react';
import { invoke } from '@forge/bridge';
import { Lozenge, SectionMessage, Text, Stack, Spinner, Inline } from '@forge/react';

export async function call(name, payload) {
  const r = await invoke(name, payload);
  if (r && r.error) throw new Error(r.error);
  return r;
}

export const STATE_APPEARANCE = {
  matches: 'success',
  'needs-review': 'moved',
  'needs-signoff': 'inprogress',
  'restore-required': 'removed',
  'no-backup': 'default',
};

export const StateLozenge = ({ state, label }) => <Lozenge appearance={STATE_APPEARANCE[state] || 'default'}>{label}</Lozenge>;

export const CATEGORY = {
  safety: { label: 'Safety', appearance: 'removed' },
  behaviour: { label: 'Behaviour', appearance: 'moved' },
  info: { label: 'Information', appearance: 'default' },
};

export function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)} UTC`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "21 Dec 2026" (UTC), for short labels such as "signed off 21 Dec 2026".
export function fmtDay(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function ago(iso) {
  if (!iso) return 'never';
  const s = Math.round((Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

export const Loading = ({ label = 'Loading' }) => (
  <Inline space="space.100" alignBlock="center">
    <Spinner size="medium" label={label} />
    <Text>{label}…</Text>
  </Inline>
);

export const ErrorMessage = ({ error }) =>
  error ? (
    <SectionMessage appearance="error" title="Something went wrong">
      <Text>{String(error)}</Text>
    </SectionMessage>
  ) : null;

export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

// Where the screen already names the machine, "Robot B: program pulley_v3 changed" reads "Program pulley_v3 changed".
export const withoutPrefix = (text, name) => {
  const t = String(text || '');
  if (!name || !t.startsWith(`${name}: `)) return t;
  const rest = t.slice(name.length + 2);
  return rest.charAt(0).toUpperCase() + rest.slice(1);
};

export function summarySentence(machines) {
  const n = machines.length;
  if (!n) return 'No machines yet.';
  const differ = machines.filter((m) => m.state !== 'matches' && m.state !== 'no-backup');
  const restore = machines.filter((m) => m.state === 'restore-required').length;
  const signoff = machines.filter((m) => m.state === 'needs-signoff').length;
  const overdue = machines.filter((m) => m.overdue).length;
  const parts = [];
  if (!differ.length) parts.push(n === 1 ? 'The machine matches its signed-off configuration.' : n === 2 ? 'Both machines match their signed-off configuration.' : `All ${n} machines match their signed-off configuration.`);
  else {
    parts.push(`${differ.length} of ${n} machines ${differ.length === 1 ? 'differs' : 'differ'} from ${differ.length === 1 ? 'its' : 'their'} signed-off configuration.`);
    const needs = [];
    if (signoff) needs.push(`${plural(signoff, 'needs', 'need')} safety sign-off`.replace(/^1 needs/, '1 needs'));
    if (restore) needs.push(`${restore} must be put back`);
    if (needs.length) parts.push(`${needs.join(', ')}.`.replace(/^./, (c) => c.toUpperCase()));
  }
  if (overdue) parts.push(`${plural(overdue, 'machine')} with no recent backup.`);
  return parts.join(' ');
}

export const Muted = ({ children }) => <Text color="color.text.subtle">{children}</Text>;
export { Stack };
