import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconcilerModule, {
  Stack, Inline, Text, Strong, Button, LoadingButton, DynamicTable, Lozenge, SectionMessage, TextArea, Label, Box, Heading,
  List, ListItem, useProductContext, xcss,
} from '@forge/react';

// @forge/react is CommonJS; this works whichever way the bundler resolves the default import.
const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;
import { rovo, view } from '@forge/bridge';
import { call, CATEGORY, Loading, ErrorMessage, plural, Muted, fmtDay } from './common.jsx';

const box = xcss({ padding: 'space.150', borderRadius: 'border.radius.200', backgroundColor: 'elevation.surface.sunken' });
const GROUPS = [['safety', 'Safety differences'], ['behaviour', 'Behaviour differences'], ['info', 'Information only']];

function Changes({ changes, foundLabel = 'Found' }) {
  return (
    <Stack space="space.200">
      {GROUPS.map(([cat, title]) => {
        const list = changes.filter((c) => c.category === cat);
        if (!list.length) return null;
        const files = [...new Set(list.map((c) => c.file))];
        const oneFile = files.length === 1;
        const rows = list.map((c, i) => ({
          key: `${c.id}-${i}`,
          cells: [
            { key: 's', content: oneFile ? <Text>{c.label}</Text> : <Stack space="space.025"><Text>{c.label}</Text><Muted>{c.file}</Muted></Stack> },
            { key: 'b', content: <Text>{c.before}</Text> },
            { key: 'f', content: <Text>{c.direction === 'up' ? <Strong>{c.after}</Strong> : c.after}</Text> },
          ],
        }));
        return (
          <Stack space="space.100" key={cat}>
            <Inline space="space.100" alignBlock="center" shouldWrap>
              <Lozenge appearance={CATEGORY[cat].appearance}>{CATEGORY[cat].label}</Lozenge>
              <Text><Strong>{title}</Strong> ({list.length}){oneFile ? <Muted> in {files[0]}</Muted> : null}</Text>
            </Inline>
            <DynamicTable head={{ cells: [{ key: 's', content: 'Setting' }, { key: 'b', content: 'Signed off' }, { key: 'f', content: foundLabel }] }} rows={rows} rowsPerPage={15} />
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
        <Text>{people.length ? `Approver: ${people.join(', ')}. ` : ''}Approve or decline in the approval panel on this request, or in the customer portal. Approving makes the found configuration the signed-off configuration. Declining requires a restore, which the next backup verifies.</Text>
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
  if (status === 'accepted') {
    const approvedBy = rec.approvals.flatMap((a) => a.approvers.filter((x) => x.decision === 'approved').map((x) => x.name)).filter(Boolean);
    return (
      <SectionMessage appearance="success" title="Accepted into the signed-off configuration">
        <Stack space="space.050">
          <Text>{approvedBy.length ? `Approved by ${approvedBy.join(', ')}. ` : ''}Later backups are compared with this configuration.</Text>
          {rec.decision?.reason ? <Text>Reason: {rec.decision.reason}</Text> : null}
        </Stack>
      </SectionMessage>
    );
  }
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
  const name = rec.machine?.name || 'This machine';
  const programs = [...new Set(main.map((c) => c.file))];
  const subject = programs.length === 1 && /\.urp$/i.test(programs[0]) ? `Program ${programs[0].replace(/\.urp$/i, '')} on ${name}` : name;
  const verdict = rec.unit === 'safety'
    ? `The safety configuration of ${name} differs from sign-off in ${plural(main.length, 'place')}.`
    : `${subject} differs from sign-off in ${plural(main.length, 'place')}${faster ? (faster === main.length ? (main.length === 1 ? '; it is faster or less restricted' : '; all are faster or less restricted') : `; ${faster} faster or less restricted`) : ''}.`;
  const open = ['underReview', 'waitingApproval', 'restoreRequired'].includes(rec.status.key);
  const askRovo = () => rovo.open({
    type: 'forge', agentKey: 'machine-change-reviewer', agentName: 'Machine Change Reviewer',
    prompt: `Draft a review note for ${rec.issueKey}.`,
  });
  // The description above already states what was found; the panel leads with where the record stands now.
  const underReview = rec.status.key === 'underReview';
  return (
    <Stack space="space.200">
      {underReview ? (
        <SectionMessage appearance={rec.unit === 'safety' ? 'warning' : 'information'} title="Decision needed">
          <Text>{verdict} Review the differences, then decide below.</Text>
        </SectionMessage>
      ) : <Decision rec={rec} onDone={refresh} />}
      {/* On a closed record the found values are history, so the column says when they were found. */}
      <Changes changes={rec.changes} foundLabel={open || underReview || !rec.openedAt ? 'Found' : `Found ${fmtDay(rec.openedAt)}`} />
      <Why rules={rec.rules} />
      {underReview ? <Decision rec={rec} onDone={refresh} /> : null}
      <Inline space="space.100">
        {open ? <Button onClick={askRovo}>Ask Rovo to draft a review note</Button> : null}
        <Button appearance="subtle" iconBefore="refresh" onClick={refresh}>Refresh</Button>
      </Inline>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
