import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';
import {
  Lozenge, SectionMessage, Text, Strong, Stack, Spinner, Inline, Box, Icon, Button, Heading, Modal, ModalHeader, ModalTitle, ModalBody, ModalFooter, xcss,
} from '@forge/react';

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
  behaviour: { label: 'Program', appearance: 'moved' },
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

// ---- signed off against found, as a picture ----
const BAR = { safety: 'color.background.accent.red.subtle', behaviour: 'color.background.accent.orange.subtle', info: 'color.background.accent.gray.subtle' };
const cell = (width) => xcss({ width });
const line = xcss({ paddingBlock: 'space.100', borderBlockEndColor: 'color.border', borderBlockEndWidth: 'border.width', borderBlockEndStyle: 'solid' });
const LABEL_CELL = cell('40%');
const VALUE_CELL = cell('60%');

// "600 mm/s" and "800 mm/s" become numbers in one unit; positions, names and checksums do not.
function numbers(c) {
  if (/checksum/i.test(c.label)) return null;
  const read = (v) => String(v ?? '').match(/^(-?\d+(?:\.\d+)?)\s*([^\d\s,][^\d,]*)?$/);
  const a = read(c.before); const b = read(c.after);
  if (!a || !b || (a[2] || '').trim() !== (b[2] || '').trim() || a[1] < 0 || b[1] < 0) return null;
  return { a: Number(a[1]), b: Number(b[1]) };
}

const ValueBar = ({ share, color, text, strong }) => (
  <Inline space="space.100" alignBlock="center">
    <Box xcss={cell('52%')}><Box xcss={xcss({ width: `${Math.max(3, Math.round(share * 100))}%`, height: '12px', borderRadius: '3px', backgroundColor: color })} /></Box>
    <Text>{strong ? <Strong>{text}</Strong> : text}</Text>
  </Inline>
);

function Values({ c }) {
  const n = numbers(c);
  if (n && Math.max(n.a, n.b) > 0) {
    const max = Math.max(n.a, n.b);
    const pct = n.a > 0 ? Math.round(((n.b - n.a) / n.a) * 100) : null;
    return (
      <Stack space="space.050">
        <ValueBar share={n.a / max} color="color.background.accent.gray.subtler" text={c.before} />
        <ValueBar share={n.b / max} color={BAR[c.category]} text={`${c.after}${pct ? ` (${pct > 0 ? '+' : '−'}${Math.abs(pct)}%)` : ''}`} strong />
      </Stack>
    );
  }
  return (
    <Inline space="space.100" alignBlock="center" shouldWrap>
      <Text color="color.text.subtle">{c.before || '—'}</Text>
      <Icon glyph="arrow-right" size="small" label="now" color="color.icon.subtle" />
      {/^not assigned$/i.test(c.after || '') ? <Lozenge appearance="removed">{c.after}</Lozenge> : <Text><Strong>{c.after || '—'}</Strong></Text>}
    </Inline>
  );
}

const GROUP_TITLE = { safety: 'Safety', behaviour: 'Program', info: 'Names and comments' };
const FIRST = 12;

export function DiffList({ changes, foundLabel = 'Found' }) {
  const [all, setAll] = useState(false);
  return (
    <Stack space="space.300">
      {['safety', 'behaviour', 'info'].map((cat) => {
        const list = changes.filter((c) => c.category === cat);
        if (!list.length) return null;
        const files = [...new Set(list.map((c) => c.file))];
        const shown = all ? list : list.slice(0, FIRST);
        return (
          <Stack space="space.0" key={cat}>
            <Inline space="space.100" alignBlock="center" shouldWrap>
              <Lozenge appearance={CATEGORY[cat].appearance}>{`${list.length} ${GROUP_TITLE[cat].toLowerCase()}`}</Lozenge>
              {files.length === 1 ? <Muted>{files[0]}</Muted> : null}
            </Inline>
            <Box xcss={line}>
              <Inline space="space.100">
                <Box xcss={LABEL_CELL}><Text size="small" weight="semibold" color="color.text.subtle">Setting</Text></Box>
                <Box xcss={VALUE_CELL}><Text size="small" weight="semibold" color="color.text.subtle">{`Signed off, then ${foundLabel.charAt(0).toLowerCase()}${foundLabel.slice(1)}`}</Text></Box>
              </Inline>
            </Box>
            {shown.map((c, i) => (
              <Box xcss={line} key={`${c.id}-${i}`}>
                <Inline space="space.100" alignBlock="center">
                  <Box xcss={LABEL_CELL}><Stack space="space.025"><Text>{c.label}</Text>{files.length > 1 ? <Muted>{c.file}</Muted> : null}</Stack></Box>
                  <Box xcss={VALUE_CELL}><Values c={c} /></Box>
                </Inline>
              </Box>
            ))}
            {list.length > shown.length ? <Box paddingBlock="space.100"><Button appearance="subtle" onClick={() => setAll(true)}>{`Show all ${list.length}`}</Button></Box> : null}
          </Stack>
        );
      })}
    </Stack>
  );
}

// ---- first-run tour: opens once for each person and screen, and again from "Take the tour" ----
export function useTour(screen) {
  const [open, setOpen] = useState(false);
  useEffect(() => { call('tour-status', { screen }).then((r) => { if (!r.seen) setOpen(true); }).catch(() => {}); }, [screen]);
  const close = () => { setOpen(false); call('tour-seen', { screen }).catch(() => {}); };
  return { open, start: () => setOpen(true), close };
}

const dot = (on) => xcss({ width: '8px', height: '8px', borderRadius: '4px', backgroundColor: on ? 'color.background.brand.bold' : 'color.background.accent.gray.subtler' });
const Dots = ({ n, at }) => <Inline space="space.075" alignBlock="center">{Array.from({ length: n }, (_, i) => <Box key={i} xcss={dot(i === at)} />)}</Inline>;

function useSteps(steps, onClose) {
  const [at, setAt] = useState(0);
  const last = at === steps.length - 1;
  const buttons = (
    <Inline space="space.100" alignBlock="center">
      {last ? null : <Button appearance="subtle" onClick={onClose}>Skip</Button>}
      {at ? <Button appearance="subtle" onClick={() => setAt(at - 1)}>Back</Button> : null}
      <Button appearance="primary" onClick={last ? onClose : () => setAt(at + 1)}>{last ? 'Done' : 'Next'}</Button>
    </Inline>
  );
  return { step: steps[at], at, buttons };
}

export function TourModal({ steps, onClose }) {
  const { step, at, buttons } = useSteps(steps, onClose);
  return (
    <Modal onClose={onClose} width="small">
      <ModalHeader><ModalTitle>{step.title}</ModalTitle></ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          {step.picture || null}
          <Text>{step.text}</Text>
        </Stack>
      </ModalBody>
      <ModalFooter><Inline spread="space-between" alignBlock="center" grow="fill"><Dots n={steps.length} at={at} />{buttons}</Inline></ModalFooter>
    </Modal>
  );
}

const tourCard = xcss({ padding: 'space.200', borderRadius: '8px', backgroundColor: 'color.background.discovery' });
// In a work item the tour is a card in the panel, so it never covers the page.
export function TourCard({ steps, onClose }) {
  const { step, at, buttons } = useSteps(steps, onClose);
  return (
    <Box xcss={tourCard}>
      <Stack space="space.100">
        <Heading as="h4" size="xsmall">{step.title}</Heading>
        <Text>{step.text}</Text>
        <Inline spread="space-between" alignBlock="center"><Dots n={steps.length} at={at} />{buttons}</Inline>
      </Stack>
    </Box>
  );
}
