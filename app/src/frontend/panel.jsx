import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconcilerModule, {
  Stack, Inline, Text, Strong, Button, LoadingButton, SectionMessage, TextArea, Label, Box, Heading, HelperMessage, ProgressTracker,
  List, ListItem, useProductContext, xcss,
} from '@forge/react';

// @forge/react is CommonJS; this works whichever way the bundler resolves the default import.
const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;
import { rovo, view } from '@forge/bridge';
import { call, Loading, ErrorMessage, plural, Muted, fmtDay, DiffList, useTour, TourCard } from './common.jsx';

const box = xcss({ padding: 'space.150', borderRadius: 'border.radius.200', backgroundColor: 'elevation.surface.sunken' });
const TOUR = [
  { title: 'Where this change stands', text: 'The steps at the top show how far this record is: found, decided, and closed.' },
  { title: 'What changed', text: 'Each difference shows the signed-off value, then the value found in the backup. Why it matters gives the reason and its source.' },
  { title: 'What to do next', text: 'Program changes are decided here. Safety changes are approved or declined in the approval panel of this request. When a robot is put back, the next backup closes the record.' },
];

// The record's path, in one or two words per step. The path after the decision depends on what was decided.
function stages(rec) {
  const decide = rec.unit === 'safety' ? 'Safety sign-off' : 'Review';
  const path = {
    underReview: [['Found', decide, 'Closed'], 1],
    waitingApproval: [['Found', 'Safety sign-off', 'Closed'], 1],
    restoreRequired: [['Found', rec.unit === 'safety' ? 'Declined' : 'Reviewed', 'Put back', 'Verified'], 2],
    accepted: [['Found', rec.unit === 'safety' ? 'Approved' : 'Accepted', 'Signed off'], 3],
    restored: [['Found', 'Put back', 'Verified'], 3],
  }[rec.status.key];
  if (!path) return null;
  const [labels, at] = path;
  // On a closed record the last step stays current, as Atlassian's own example of a finished journey does.
  const current = Math.min(at, labels.length - 1);
  return labels.map((label, i) => ({ id: String(i), label, percentageComplete: i < current ? 100 : 0, status: i < current ? 'visited' : i === current ? 'current' : 'unvisited' }));
}

function Why({ rules }) {
  const [open, setOpen] = useState(false);
  const shown = rules.filter((r) => r.category !== 'info');
  if (!shown.length) return null;
  return (
    <Stack space="space.100">
      <Inline><Button appearance="subtle" iconBefore={open ? 'chevron-down' : 'chevron-right'} onClick={() => setOpen(!open)}>Why it matters</Button></Inline>
      {open ? <List type="unordered">
        {shown.map((r) => (
          <ListItem key={r.id}>
            <Text><Strong>{r.title}.</Strong> {r.why} <Muted>Source: {r.source}.</Muted></Text>
          </ListItem>
        ))}
      </List> : null}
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
        <Text>{people.length ? `Approver: ${people.join(', ')}. ` : ''}Approve or decline in the approval panel of this request or in the customer portal.</Text>
      </SectionMessage>
    );
  }
  if (status === 'restoreRequired') {
    return (
      <SectionMessage appearance="warning" title="Restore required">
        <Text>Put the machine back with the signed-off files attached to this request. The next matching backup closes the record.</Text>
      </SectionMessage>
    );
  }
  if (status === 'accepted') {
    const approvedBy = rec.approvals.flatMap((a) => a.approvers.filter((x) => x.decision === 'approved').map((x) => x.name)).filter(Boolean);
    return (
      <SectionMessage appearance="success" title="Accepted into the signed-off configuration">
        <Stack space="space.050">
          <Text>{approvedBy.length ? `Approved by ${approvedBy.join(', ')}. ` : ''}This is now the signed-off configuration.</Text>
          {rec.decision?.reason ? <Text>Reason: {rec.decision.reason}</Text> : null}
        </Stack>
      </SectionMessage>
    );
  }
  if (status === 'restored') return <SectionMessage appearance="success" title="Restored"><Text>A later backup matched the signed-off configuration.</Text></SectionMessage>;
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
        {rec.unit === 'safety' ? null : <HelperMessage>A reason is required to accept.</HelperMessage>}
        <ErrorMessage error={error} />
      </Stack>
    </Box>
  );
}

function App() {
  const context = useProductContext();
  const [rec, setRec] = useState(null);
  const [error, setError] = useState(null);
  const tour = useTour('record');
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
    type: 'forge', agentKey: 'machine-change-reviewer', agentName: 'Robot Log Reviewer',
    prompt: `Draft a review note for ${rec.issueKey}.`,
  });
  // The description above already states what was found; the panel leads with where the record stands now.
  const underReview = rec.status.key === 'underReview';
  const items = stages(rec);
  return (
    <Stack space="space.250">
      {tour.open ? <TourCard steps={TOUR} onClose={tour.close} /> : null}
      {items ? <Box paddingBlock="space.100"><ProgressTracker items={items} label="Progress of this change record" spacing="comfortable" animated={false} /></Box> : null}
      {underReview ? (
        <SectionMessage appearance={rec.unit === 'safety' ? 'warning' : 'information'} title="Decision needed">
          <Text>{verdict}</Text>
        </SectionMessage>
      ) : <Decision rec={rec} onDone={refresh} />}
      {/* On a closed record the found values are history, so the column says when they were found. */}
      <DiffList changes={rec.changes} foundLabel={open || underReview || !rec.openedAt ? 'Found' : `Found ${fmtDay(rec.openedAt)}`} />
      <Why rules={rec.rules} />
      {underReview ? <Decision rec={rec} onDone={refresh} /> : null}
      <Inline space="space.100">
        {open ? <Button onClick={askRovo}>Ask Rovo to draft a review note</Button> : null}
        <Button appearance="subtle" iconBefore="refresh" onClick={refresh}>Refresh</Button>
        <Button appearance="subtle" onClick={tour.start}>Take the tour</Button>
      </Inline>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
