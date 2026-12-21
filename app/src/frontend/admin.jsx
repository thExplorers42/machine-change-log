import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconcilerModule, {
  Stack, Inline, Heading, Text, Strong, Button, LoadingButton, SectionMessage, Textfield, Label, Box, CodeBlock, Code, Link,
  UserPicker, Select, DynamicTable, List, ListItem, xcss,
} from '@forge/react';

// @forge/react is CommonJS; this works whichever way the bundler resolves the default import.
const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;
import { call, Loading, ErrorMessage, fmtDate, Muted, withoutPrefix } from './common.jsx';

const card = xcss({ padding: 'space.300', borderRadius: 'border.radius.200', borderColor: 'color.border', borderWidth: 'border.width', borderStyle: 'solid' });
const Section = ({ title, children }) => (
  <Box xcss={card}>
    <Stack space="space.200">
      <Heading as="h3" size="small">{title}</Heading>
      {children}
    </Stack>
  </Box>
);

function SetupCard({ onDone, goneKey }) {
  const [key, setKey] = useState(goneKey || 'MCL');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = async () => {
    setBusy(true); setError(null);
    try { await call('run-setup', { projectKey: key, projectName: 'Machine changes' }); await onDone(); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  return (
    <Section title="Set up">
      {goneKey ? (
        <SectionMessage appearance="warning" title={`The project ${goneKey} was deleted`}>
          <Text>Set up again to create a new project. Machine Change Log then starts over: it forgets the machines and records it kept for the deleted project. The settings, the backup address and its token stay the same.</Text>
        </SectionMessage>
      ) : null}
      <Text>Setup creates a Jira Service Management project for machine change records, with a workflow that sends safety changes to an approver, and the address your backup script sends backups to. It adds the issue type and workflow statuses it needs if they do not exist yet. Nothing that already exists is changed.</Text>
      <List type="unordered">
        <ListItem><Text>Service project <Strong>Machine changes</Strong> with request type <Strong>Machine change</Strong></Text></ListItem>
        <ListItem><Text>Workflow: Under review → Waiting for approval → Accepted into baseline, or Restore required → Restored</Text></ListItem>
        <ListItem><Text>You become the default safety approver. You can change this afterwards.</Text></ListItem>
      </List>
      <Stack space="space.050">
        <Label labelFor="key">Project key</Label>
        <Textfield id="key" value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} />
      </Stack>
      <Inline><LoadingButton appearance="primary" isLoading={busy} onClick={run}>Set up Machine Change Log</LoadingButton></Inline>
      {busy ? <Muted>This takes about half a minute.</Muted> : null}
      <ErrorMessage error={error} />
    </Section>
  );
}

function BackupAddress({ url }) {
  const [token, setToken] = useState(null);
  const [busy, setBusy] = useState(false);
  const shown = token || '<token>';
  const sh = `tar -czf - -C /path/to/robot/programs . | base64 | \\\n  curl -sS -X POST -H "X-MCL-Token: ${shown}" --data-binary @- \\\n  "${url}?name=backup.tar.gz"`;
  const ps = `$b = [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\\backups\\robot-b.zip"))\nInvoke-RestMethod -Method Post -Body $b \`\n  -Headers @{ "X-MCL-Token" = "${shown}" } \`\n  -Uri "${url}?name=robot-b.zip"`;
  const reveal = async () => { setBusy(true); try { setToken((await call('reveal-token')).token); } finally { setBusy(false); } };
  const rotate = async () => { setBusy(true); try { setToken((await call('rotate-token')).token); } finally { setBusy(false); } };
  return (
    <Section title="Backup address">
      <Text>Add one line to the script that already copies your robot backups. Each backup is compared with the signed-off configuration within seconds, and the reply says whether the machine matches.</Text>
      <Stack space="space.050"><Muted>Address</Muted><Code>{url || 'unavailable'}</Code></Stack>
      <Inline space="space.100">
        <LoadingButton isLoading={busy} onClick={reveal}>{token ? 'Token shown below' : 'Show token'}</LoadingButton>
        <Button appearance="subtle" onClick={rotate}>Create a new token</Button>
      </Inline>
      <Text><Strong>Linux or macOS</Strong></Text>
      <CodeBlock language="bash" text={sh} />
      <Text><Strong>Windows PowerShell</Strong></Text>
      <CodeBlock language="powershell" text={ps} />
      <Muted>The robot is identified by the serial number inside its programs. Add machine=&lt;id&gt; to the address to name it explicitly. Keep the token secret; creating a new token stops the old one.</Muted>
    </Section>
  );
}

function SampleCell({ status, onChange }) {
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState(null);
  const act = async (name) => {
    setBusy(name); setError(null); setMsg(null);
    try {
      const r = await call(name);
      if (name === 'next-sample') setMsg(r.done ? 'All sample backups have been sent.' : `Sent: ${r.title}. ${r.detail} Open the Machines page or the records in ${status.projectKey} to follow it.`);
      if (name === 'add-sample') setMsg('Robot A and Robot B were added. Their first backups are their signed-off configuration.');
      if (name === 'reset-sample') setMsg(`Removed ${(r.removed || []).join(' and ') || 'nothing'}. Change records in Jira are kept.`);
      await onChange();
    } catch (e) { setError(e.message); }
    setBusy(null);
  };
  const next = status.nextSample;
  const added = status.sampleMachines > 0;
  return (
    <Section title="Sample cell">
      <Text>Try the app with real backups from two UR5e robots (public O2AC dataset, MIT licence). The file contents are real; the order in which they arrive is staged.</Text>
      {!added ? (
        <Stack space="space.100">
          <Text>Adds Robot A and Robot B with their signed-off configuration. Then send three backups, one at a time: a night-shift safety change, the restore that follows, and a gripper change to approve.</Text>
          <Inline><LoadingButton appearance="primary" isLoading={busy === 'add-sample'} isDisabled={Boolean(busy)} onClick={() => act('add-sample')}>Add sample cell</LoadingButton></Inline>
        </Stack>
      ) : (
        <Stack space="space.100">
          {next ? <Text><Strong>Next ({next.index} of {next.total}): {next.title}.</Strong> {next.detail}</Text> : <Text>All {status.sampleSteps || 3} sample backups were sent.</Text>}
          <Inline space="space.100" shouldWrap>
            {next ? <LoadingButton appearance="primary" isLoading={busy === 'next-sample'} isDisabled={Boolean(busy)} onClick={() => act('next-sample')}>Send sample backup {next.index} of {next.total}</LoadingButton> : null}
            <LoadingButton appearance={next ? 'subtle' : 'default'} isLoading={busy === 'reset-sample'} isDisabled={Boolean(busy)} onClick={() => act('reset-sample')}>Remove sample cell</LoadingButton>
          </Inline>
        </Stack>
      )}
      {msg ? <SectionMessage appearance="success"><Text>{msg}</Text></SectionMessage> : null}
      <ErrorMessage error={error} />
    </Section>
  );
}

function Approvers({ status, onChange }) {
  const [approvers, setApprovers] = useState(status.approvers);
  const [days, setDays] = useState({ label: `${status.overdueDays} days`, value: status.overdueDays });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const save = async () => {
    setBusy(true); setSaved(false);
    try { await call('save-settings', { approvers, overdueDays: days.value }); setSaved(true); await onChange(); } finally { setBusy(false); }
  };
  return (
    <Section title="Sign-off">
      <UserPicker name="approvers" label="Safety approvers" description="They approve or decline safety changes in Jira or in the customer portal." isMulti defaultValue={status.approvers}
        onChange={(v) => setApprovers((Array.isArray(v) ? v : [v]).filter(Boolean).map((u) => u.id))} />
      <Stack space="space.050">
        <Label labelFor="days">Flag a machine when no backup arrived for</Label>
        <Select inputId="days" value={days} onChange={setDays} options={[1, 2, 3, 7, 14].map((d) => ({ label: `${d} day${d === 1 ? '' : 's'}`, value: d }))} />
      </Stack>
      <Inline space="space.100" alignBlock="center">
        <LoadingButton appearance="primary" isLoading={busy} onClick={save}>Save</LoadingButton>
        {saved ? <Text>Saved.</Text> : null}
      </Inline>
    </Section>
  );
}

// A record's event carries the record title ("Robot B: program pulley_v3 changed"); here it reads as a sentence.
function whatHappened(e) {
  const text = withoutPrefix(e.summary || e.type, e.machineName);
  if (e.type !== 'record-opened') return text;
  return `Record opened: ${text.charAt(0).toLowerCase()}${text.slice(1)}${/[.!?]$/.test(text) ? '' : '.'}`;
}

function Activity() {
  const [events, setEvents] = useState(null);
  useEffect(() => { call('activity').then((r) => setEvents(r.events)).catch(() => setEvents([])); }, []);
  if (!events) return <Loading />;
  const rows = events.map((e, i) => ({ key: `${e.at}-${i}`, cells: [
    { key: 'at', content: <Text>{fmtDate(e.at)}</Text> }, { key: 'm', content: <Text>{e.machineName || e.machineId}</Text> },
    // The Machine column already names the machine: "Robot B: program pulley_v3 changed" reads "program pulley_v3 changed".
    { key: 's', content: <Text>{whatHappened(e)}</Text> },
    { key: 'r', content: e.issueKey ? <Link href={`/browse/${e.issueKey}`}>{e.issueKey}</Link> : <Muted>—</Muted> },
  ] }));
  return (
    <Section title="Recent activity">
      {rows.length ? (
        <DynamicTable head={{ cells: [{ key: 'at', content: 'When' }, { key: 'm', content: 'Machine' }, { key: 's', content: 'What happened' }, { key: 'r', content: 'Record' }] }} rows={rows} rowsPerPage={10} />
      ) : <Muted>Nothing yet. Each backup that arrives is listed here.</Muted>}
    </Section>
  );
}

function App() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(() => call('setup-status').then((s) => { setStatus(s); setError(null); }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  if (error) return <ErrorMessage error={error} />;
  if (!status) return <Loading />;
  return (
    <Stack space="space.300">
      <Text>Every robot backup is compared with the configuration that was signed off. Differences become change records in Jira Service Management, with safety sign-off where it is needed.</Text>
      {!status.ready ? <SetupCard onDone={load} goneKey={status.projectGone ? status.projectKey : null} /> : (
        <Stack space="space.300">
          <SectionMessage appearance="success" title="Set up">
            <Text>Change records go to the service project <Link href={`/jira/servicedesk/projects/${status.projectKey}`}>{status.projectKey}</Link>. {status.machinesPath ? <Link href={status.machinesPath}>Machines</Link> : 'Machines'}, in the project sidebar, shows each robot against its sign-off.</Text>
            <Text>Jira Service Management gives every new service project two default SLAs, time to first response and time to resolution. Machine Change Log does not use them: change or remove them in the project's <Link href={`/jira/servicedesk/projects/${status.projectKey}/settings/sla`}>SLA settings</Link>.</Text>
          </SectionMessage>
          <BackupAddress url={status.url} />
          <Approvers status={status} onChange={load} />
          <SampleCell status={status} onChange={load} />
          <Activity />
        </Stack>
      )}
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
