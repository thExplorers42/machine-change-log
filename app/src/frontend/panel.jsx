import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconcilerModule, {
  Stack, Inline, Text, Strong, Button, LoadingButton, DynamicTable, Lozenge, SectionMessage, TextArea, Label, Box, Heading,
  List, ListItem, useProductContext, xcss,
} from '@forge/react';

// @forge/react is CommonJS; this works whichever way the bundler resolves the default import.
const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;
import { rovo, view } from '@forge/bridge';
import { call, CATEGORY, fmtDate, Loading, ErrorMessage, plural, Muted } from './common.jsx';

const box = xcss({ padding: 'space.150', borderRadius: 'border.radius.200', backgroundColor: 'elevation.surface.sunken' });
const GROUPS = [['safety', 'Safety differences'], ['behaviour', 'Behaviour differences'], ['info', 'Information only']];

function Changes({ changes }) {
  return (
    <Stack space="space.200">
      {GROUPS.map(([cat, title]) => {
        const list = changes.filter((c) => c.category === cat);
        if (!list.length) return null;
        const rows = list.map((c, i) => ({
          key: `${c.id}-${i}`,
          cells: [
            { key: 's', content: <Stack space="space.025"><Text>{c.label}</Text><Muted>{c.file}</Muted></Stack> },
            { key: 'b', content: <Text>{c.before}</Text> },
            { key: 'f', content: <Text>{c.direction === 'up' ? <Strong>{c.after}</Strong> : c.after}</Text> },
          ],
        }));
        return (
          <Stack space="space.100" key={cat}>
            <Inline space="space.100" alignBlock="center">
              <Lozenge appearance={CATEGORY[cat].appearance}>{CATEGORY[cat].label}</Lozenge>
              <Text><Strong>{title}</Strong> ({list.length})</Text>
            </Inline>
            <DynamicTable head={{ cells: [{ key: 's', content: 'Setting' }, { key: 'b', content: 'Signed off' }, { key: 'f', content: 'Found' }] }} rows={rows} rowsPerPage={15} />
          </Stack>
        );
      })}
    </Stack>
  );
}

function Why({ rules }) {
  const shown = rules.filter((r) => r.category !== 'info');
  if (!shown.length) return null;
  return (
    <Stack space="space.100">
      <Heading as="h4" size="xsmall">Why it matters</Heading>
      <List type="unordered">
        {shown.map((r) => (
          <ListItem key={r.id}>
            <Text><Strong>{r.title}.</Strong> {r.why} <Muted>Source: {r.source}.</Muted></Text>
          </ListItem>
        ))}
      </List>
    </Stack>
  );
}

function Decision({ rec, onDone }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const status = rec.status.key;
  const decide = async (decision) => {
    setBusy(decision); setError(null);
    try { await call('decide', { issueKey: rec.issueKey, decision, reason }); await onDone(); } catch (e) { setError(e.message); }
    setBusy(null);
  };
  if (status === 'waitingApproval') {
    const people = rec.approvals.flatMap((a) => a.approvers.map((x) => x.name)).filter(Boolean);
    return (
      <SectionMessage appearance="information" title="Waiting for safety sign-off">
        <Text>{people.length ? `Approver: ${people.join(', ')}. ` : ''}Approve or decline in the approval panel on this request, from the portal, or by email. Approving makes the found configuration the signed-off configuration. Declining requires a restore, which the next backup verifies.</Text>
      </SectionMessage>
    );
  }
  if (status === 'restoreRequired') {
    return (
      <SectionMessage appearance="warning" title="Restore required">
        <Text>Put the machine back to its signed-off configuration. The signed-off files are attached to this request. The next backup verifies the restore and closes this record.</Text>
      </SectionMessage>
    );
  }
  if (status === 'accepted') return <SectionMessage appearance="success" title="Accepted into the signed-off configuration"><Text>Later backups are compared with this configuration.</Text></SectionMessage>;
  if (status === 'restored') return <SectionMessage appearance="success" title="Restored"><Text>A later backup showed the machine back at its signed-off configuration.</Text></SectionMessage>;
  if (status !== 'underReview') return null;
  return (
    <Box xcss={box}>
      <Stack space="space.150">
        <Heading as="h4" size="xsmall">Decision</Heading>
        <Stack space="space.050">
          <Label labelFor="reason">Reason</Label>
          <TextArea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this change acceptable, or why must it be put back?" resize="vertical" />
        </Stack>
        <Inline space="space.100" shouldWrap>
          {rec.unit !== 'safety' ? <LoadingButton appearance="primary" isLoading={busy === 'accept'} isDisabled={Boolean(busy) || reason.trim().length < 5} onClick={() => decide('accept')}>Accept into baseline</LoadingButton> : null}
          <LoadingButton isLoading={busy === 'restore'} isDisabled={Boolean(busy)} onClick={() => decide('restore')}>Request restore</LoadingButton>
          <LoadingButton isLoading={busy === 'signoff'} isDisabled={Boolean(busy)} onClick={() => decide('signoff')}>Send for safety sign-off</LoadingButton>
        </Inline>
        {rec.unit === 'safety' ? <Muted>Safety changes are accepted only through safety sign-off.</Muted> : <Muted>Accepting needs a reason; it is kept in the change log.</Muted>}
        <ErrorMessage error={error} />
      </Stack>
    </Box>
  );
}

function App() {
  const context = useProductContext();
  const [rec, setRec] = useState(null);
  const [error, setError] = useState(null);
  const issueKey = context?.extension?.issue?.key;
  const load = useCallback(async () => {
    if (!issueKey) return;
    try { setRec(await call('record', { issueKey })); setError(null); } catch (e) { setError(e.message); }
  }, [issueKey]);
  useEffect(() => { load(); }, [load]);
  const refresh = async () => { await load(); try { await view.refresh(); } catch { /* the issue view may not support refresh */ } };

  if (error) return <ErrorMessage error={error} />;
  if (!rec) return <Loading />;
  const main = rec.changes.filter((c) => c.category !== 'info');
  const faster = main.filter((c) => c.direction === 'up').length;
  const verdict = rec.unit === 'safety'
    ? `The safety configuration of ${rec.machine?.name || 'this machine'} differs from sign-off in ${plural(main.length, 'place')}.`
    : `${rec.machine?.name || 'This machine'} differs from sign-off in ${plural(main.length, 'place')}${faster ? `, ${faster} of them faster or less restricted` : ''}.`;
  const askRovo = () => rovo.open({
    type: 'forge', agentKey: 'machine-change-reviewer', agentName: 'Machine Change Reviewer',
    prompt: `Draft a review note for ${rec.issueKey}.`,
  });
  return (
    <Stack space="space.200">
      <SectionMessage appearance={rec.unit === 'safety' ? 'warning' : 'information'} title={verdict}>
        <Text>
          {rec.machine ? `${rec.machine.name} · ${[rec.machine.model, rec.machine.serial].filter(Boolean).join(' · ')}${rec.machine.cell ? ` · ${rec.machine.cell}` : ''}. ` : ''}
          Opened {fmtDate(rec.openedAt)}. Status: {rec.status.name}.
        </Text>
      </SectionMessage>
      <Decision rec={rec} onDone={refresh} />
      <Changes changes={rec.changes} />
      <Why rules={rec.rules} />
      <Inline space="space.100">
        <Button onClick={askRovo}>Ask Rovo to draft a review note</Button>
        <Button appearance="subtle" onClick={refresh}>Refresh</Button>
      </Inline>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
