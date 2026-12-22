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
  return `${fmtDay(iso)}, ${d.toISOString().slice(11, 16)} UTC`;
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

// With onRetry the message offers the next step; next to a form, the form's own button is the next step.
export const ErrorMessage = ({ error, onRetry }) =>
  error ? (
    <SectionMessage appearance="error" title="Something went wrong">
      <Text>{String(error)}</Text>
      {onRetry ? <Inline><Button onClick={onRetry}>Try again</Button></Inline> : null}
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
  if (!n) return '';
  const differ = machines.filter((m) => m.state !== 'matches' && m.state !== 'no-backup');
  const overdue = machines.filter((m) => m.overdue).length;
  const parts = [];
  if (!differ.length) parts.push(n === 1 ? 'The robot matches its sign-off.' : n === 2 ? 'Both robots match their sign-off.' : `All ${n} robots match their sign-off.`);
  else {
    parts.push(`${differ.length} of ${n} robots ${differ.length === 1 ? 'differs from its' : 'differ from their'} sign-off.`);
  }
  if (overdue) parts.push(`${plural(overdue, 'robot')} with no recent backup.`);
  return parts.join(' ');
}

// Jira gives a text a top margin when something comes before it. In a box of its own it lines up with its neighbour.
export const Muted = ({ children }) => <Text color="color.text.subtle">{children}</Text>;
export { Stack };
// An empty part of a page: left-aligned with the rest of it. (EmptyState centres itself, which suits a whole empty page.)
export const Nothing = ({ title, children, action }) => (
  <Stack space="space.100" alignInline="start">
    <Stack space="space.050"><Heading as="h3" size="small">{title}</Heading>{children ? <Box><Text>{children}</Text></Box> : null}</Stack>
    {action}
  </Stack>
);

// ---- signed off against found, as a picture ----
const BAR = { safety: 'color.background.accent.red.subtle', behaviour: 'color.background.accent.orange.subtle', info: 'color.background.accent.gray.subtle' };
const cell = (width) => xcss({ width });
const line = xcss({ paddingBlock: 'space.100' });
// UI Kit draws a border on all four sides or not at all, so the line under a row is a box of its own.
const rule = xcss({ height: '1px', backgroundColor: 'color.background.accent.gray.subtler' });
const Row = ({ children }) => <Stack space="space.0"><Box xcss={line}>{children}</Box><Box xcss={rule} /></Stack>;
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
    <Box><Text>{strong ? <Strong>{text}</Strong> : text}</Text></Box>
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
      {/^not assigned$/i.test(c.after || '') ? <Lozenge appearance="removed">{c.after}</Lozenge> : <Box><Text><Strong>{c.after || '—'}</Strong></Text></Box>}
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
              {files.length === 1 ? <Box><Muted>{files[0]}</Muted></Box> : null}
            </Inline>
            <Row>
              <Inline space="space.100">
                <Box xcss={LABEL_CELL}><Text size="small" weight="semibold" color="color.text.subtle">Setting</Text></Box>
                <Box xcss={VALUE_CELL}><Text size="small" weight="semibold" color="color.text.subtle">{`Signed off → ${foundLabel}`}</Text></Box>
              </Inline>
            </Row>
            {shown.map((c, i) => (
              <Row key={`${c.id}-${i}`}>
                <Inline space="space.100" alignBlock="center">
                  <Box xcss={LABEL_CELL}><Stack space="space.025"><Text>{c.label}</Text>{files.length > 1 ? <Box><Muted>{c.file}</Muted></Box> : null}</Stack></Box>
                  <Box xcss={VALUE_CELL}><Values c={c} /></Box>
                </Inline>
              </Row>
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

const tourCard = xcss({ padding: 'space.200', borderRadius: '8px', backgroundColor: 'elevation.surface.sunken' });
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
