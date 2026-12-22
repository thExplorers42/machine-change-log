import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconcilerModule, {
  Stack, Inline, Heading, Text, Strong, Button, ButtonGroup, LinkButton, LoadingButton, SectionMessage, Textfield, Label, HelperMessage,
  Box, CodeBlock, Code, Link, UserPicker, Select, DynamicTable, List, ListItem, ProgressBar, ProgressTracker,
  StackBarChart, Modal, ModalTransition, ModalHeader, ModalTitle, ModalBody, ModalFooter, Tabs, Tab, TabList, TabPanel, xcss,
} from '@forge/react';

// @forge/react is CommonJS; this works whichever way the bundler resolves the default import.
const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;
import { call, Nothing, Loading, ErrorMessage, fmtDate, fmtDay, Muted, withoutPrefix, useTour, TourModal } from './common.jsx';

const narrow = xcss({ maxWidth: '720px' });
const full = xcss({ width: '100%' }); // Jira shrinks what is in a tab to its content
const Panel = ({ children, isNarrow }) => <Box paddingBlock="space.300" xcss={isNarrow ? narrow : full}><Stack space="space.300">{children}</Stack></Box>;
const Field = ({ label, children }) => <Stack space="space.050"><Text size="small" weight="semibold" color="color.text.subtle">{label}</Text>{children}</Stack>;

const TOUR = [
  { title: 'Connect your backups', text: 'Add one line to the script that already saves your robot backups. It is on the Backups tab.' },
  { title: 'Choose who signs off', text: 'Set the people who approve or decline safety changes on the Sign-off tab.' },
  { title: 'Follow the results', text: 'Open Machines shows every robot and its state. The Activity tab lists backups and decisions.' },
  { title: 'Try it with example robots', text: 'The Example data tab adds two robots and three backups to walk through.' },
];

function SetupScreen({ onDone, goneKey }) {
  const [key, setKey] = useState(goneKey || 'MCL');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = async () => {
    setBusy(true); setError(null);
    try { await call('run-setup', { projectKey: key, projectName: 'Machine changes' }); await onDone(); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  return (
    <Box xcss={narrow}>
      <Stack space="space.300">
        {goneKey ? (
          <SectionMessage appearance="warning" title={`The project ${goneKey} was deleted`}>
            <Text>Set up again to create a new project. Robots of the deleted project are cleared. Settings, backup address and token stay.</Text>
          </SectionMessage>
        ) : null}
        <Stack space="space.100">
          <Heading as="h2" size="medium">Set up Robot Log</Heading>
          <Text>One step adds what you need. Existing projects are not changed.</Text>
        </Stack>
        <List type="unordered">
          <ListItem><Text>The service project <Strong>Machine changes</Strong>, with a request type for change records</Text></ListItem>
          <ListItem><Text>A workflow that sends safety changes to an approver, starting with you</Text></ListItem>
          <ListItem><Text>A private address for your backup script</Text></ListItem>
        </List>
        <Box xcss={xcss({ width: '240px' })}>
          <Label labelFor="key">Project key</Label>
          <Textfield id="key" value={key} isDisabled={busy} onChange={(e) => setKey(e.target.value.toUpperCase())} />
        </Box>
        <Inline><LoadingButton appearance="primary" isLoading={busy} onClick={run}>Set up Robot Log</LoadingButton></Inline>
        {busy ? <Stack space="space.075"><ProgressBar isIndeterminate ariaLabel="Setting up" /><Muted>This takes about half a minute.</Muted></Stack> : null}
        <ErrorMessage error={error} />
      </Stack>
    </Box>
  );
}

function BackupChart({ days }) {
  if (!days) return <Loading />;
  const total = days.reduce((n, d) => n + d.matches + d.differs, 0);
  if (!total) return (
    <Stack space="space.050">
      <Heading as="h3" size="small">Backups received</Heading>
      <Text>None in the last 7 days. Add the command below to your backup script, and each backup shows here.</Text>
    </Stack>
  );
  const label = (d) => `${Number(d.slice(8))} ${fmtDay(d).split(' ')[1]}`;
  const data = days.flatMap((d) => [{ day: label(d.day), result: 'Match', backups: d.matches }, { day: label(d.day), result: 'Differ', backups: d.differs }]);
  // The chart takes hex colours only: a token name is drawn as black in Jira. These are the theme's green and orange.
  return (
    <StackBarChart
      title="Backups received" subtitle="Last 7 days" data={data} xAccessor="day" yAccessor="backups" colorAccessor="result" height={260} hideMenu
      colorPalette={[{ key: 'Match', value: '#82B536' }, { key: 'Differ', value: '#FCA700' }]}
    />
  );
}

function Backups({ url, days }) {
  const [token, setToken] = useState(null);
  const [os, setOs] = useState('unix');
  const [busy, setBusy] = useState(null);
  const shown = token || '<token>';
  const command = os === 'unix'
    ? `tar -czf - -C /path/to/robot/programs . | base64 | \\\n  curl -sS -X POST -H "X-MCL-Token: ${shown}" --data-binary @- \\\n  "${url}?name=backup.tar.gz"`
    : `$b = [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\\backups\\robot-b.zip"))\nInvoke-RestMethod -Method Post -Body $b \`\n  -Headers @{ "X-MCL-Token" = "${shown}" } \`\n  -Uri "${url}?name=robot-b.zip"`;
  const [replacing, setReplacing] = useState(false);
  const [error, setError] = useState(null);
  const get = async (name) => { setBusy(name); setError(null); try { setToken((await call(name)).token); } catch (e) { setError(e.message); } setBusy(null); setReplacing(false); };
  return (
    <Panel>
      <BackupChart days={days} />
      <Stack space="space.200">
        <Stack space="space.050">
          <Heading as="h3" size="small">Connect your backup script</Heading>
          <Text>Add this command after the step that saves a robot backup.</Text>
        </Stack>
        <Field label="Backup address"><Code>{url || 'unavailable'}</Code></Field>
        <Inline spread="space-between" alignBlock="center" space="space.100" shouldWrap>
          <ButtonGroup label="Operating system">
            <Button isSelected={os === 'unix'} onClick={() => setOs('unix')}>Linux or macOS</Button>
            <Button isSelected={os === 'win'} onClick={() => setOs('win')}>Windows</Button>
          </ButtonGroup>
          <Inline space="space.100">
            <LoadingButton isLoading={busy === 'reveal-token'} onClick={() => (token ? setToken(null) : get('reveal-token'))}>{token ? 'Hide token' : 'Show token'}</LoadingButton>
            <Button appearance="subtle" onClick={() => setReplacing(true)}>Replace token</Button>
          </Inline>
        </Inline>
        <CodeBlock language={os === 'unix' ? 'bash' : 'powershell'} text={command} />
        <HelperMessage>Robots are recognized by the serial number in their programs.</HelperMessage>
        <ErrorMessage error={error} />
      </Stack>
      <ModalTransition>
        {replacing ? (
          <Modal onClose={() => setReplacing(false)} width="small">
            <ModalHeader><ModalTitle>Replace the token?</ModalTitle></ModalHeader>
            <ModalBody><Text>The current token stops working at once. Backup scripts that use it need the new one.</Text></ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={() => setReplacing(false)}>Cancel</Button>
              <LoadingButton appearance="warning" isLoading={busy === 'rotate-token'} onClick={() => get('rotate-token')}>Replace token</LoadingButton>
            </ModalFooter>
          </Modal>
        ) : null}
      </ModalTransition>
    </Panel>
  );
}

const STORY = ['Signed off', 'Night shift', 'Put back', 'New gripper'];
function ExampleData({ status, onChange }) {
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState(null);
  const act = async (name) => {
    setBusy(name); setError(null); setMsg(null);
    try {
      const r = await call(name);
      if (name === 'next-sample') setMsg(r.done ? 'All example backups were sent.' : `Sent: ${r.title}.`);
      if (name === 'add-sample') setMsg('Robot A and Robot B were added.');
      if (name === 'reset-sample') setMsg(`Removed ${(r.removed || []).join(' and ') || 'nothing'}. Change records in Jira are kept.`);
      await onChange();
    } catch (e) { setError(e.message); }
    setBusy(null);
  };
  const next = status.nextSample;
  const added = status.sampleMachines > 0;
  const at = !added ? 0 : next ? next.index : STORY.length;
  const items = STORY.map((label, i) => ({ id: String(i), label, percentageComplete: i < at ? 100 : 0, status: i < at ? 'visited' : i === at ? 'current' : 'unvisited' }));
  return (
    <Panel isNarrow>
      <Stack space="space.050">
        <Heading as="h3" size="small">Example robots</Heading>
        <Text>Two robots and three backups: a night-shift change, the restore, and a new gripper to approve.</Text>
      </Stack>
      <ProgressTracker items={items} label="Example backups" spacing="comfortable" animated={false} />
      {added && next ? <Text><Strong>{`${next.title}. `}</Strong>{next.detail}</Text> : null}
      {added && !next && !msg ? <Text>All example backups were sent.</Text> : null}
      <Inline space="space.100" shouldWrap>
        {!added ? <LoadingButton appearance="primary" isLoading={busy === 'add-sample'} isDisabled={Boolean(busy)} onClick={() => act('add-sample')}>Add example robots</LoadingButton> : null}
        {added && next ? <LoadingButton appearance="primary" isLoading={busy === 'next-sample'} isDisabled={Boolean(busy)} onClick={() => act('next-sample')}>{`Send backup ${next.index} of ${next.total}`}</LoadingButton> : null}
        {added ? <LoadingButton appearance="subtle" isLoading={busy === 'reset-sample'} isDisabled={Boolean(busy)} onClick={() => act('reset-sample')}>Remove example robots</LoadingButton> : null}
      </Inline>
      {msg ? <SectionMessage appearance="success"><Text>{msg}</Text></SectionMessage> : null}
      <ErrorMessage error={error} />
      <Text size="small" color="color.text.subtlest">Robot files: O2AC dataset, MIT license.</Text>
    </Panel>
  );
}

function SignOff({ status, onChange }) {
  const [approvers, setApprovers] = useState(status.approvers);
  const dayLabel = (d) => `${d} day${d === 1 ? '' : 's'}`;
  const [days, setDays] = useState({ label: dayLabel(status.overdueDays), value: status.overdueDays });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const save = async () => {
    setBusy(true); setSaved(false); setError(null);
    try { await call('save-settings', { approvers, overdueDays: days.value }); setSaved(true); await onChange(); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  return (
    <Panel isNarrow>
      <Box>
        <UserPicker name="approvers" label="Safety approvers" description="They approve or decline safety changes." isMulti defaultValue={status.approvers}
          onChange={(v) => { setSaved(false); setApprovers((Array.isArray(v) ? v : [v]).filter(Boolean).map((u) => u.id)); }} />
      </Box>
      <Box>
        <Label labelFor="days">Overdue after this long without a backup</Label>
        <Select inputId="days" value={days} onChange={(v) => { setSaved(false); setDays(v); }} options={[1, 2, 3, 7, 14].map((d) => ({ label: dayLabel(d), value: d }))} />
      </Box>
      <Inline space="space.100" alignBlock="center">
        <LoadingButton appearance="primary" isLoading={busy} onClick={save}>Save</LoadingButton>
        {saved ? <Text>Saved.</Text> : null}
      </Inline>
      <ErrorMessage error={error} />
    </Panel>
  );
}

// A record's event carries the record title ("Robot B: program pulley_v3 changed"); here it reads as a sentence.
function whatHappened(e) {
  const text = withoutPrefix(e.summary || e.type, e.machineName);
  if (e.type !== 'record-opened') return text;
  return `Record opened: ${text.charAt(0).toLowerCase()}${text.slice(1)}${/[.!?]$/.test(text) ? '' : '.'}`;
}

function Activity({ events }) {
  if (!events) return <Panel><Loading /></Panel>;
  if (!events.length) return <Panel><Nothing title="No activity yet">Backups, records and decisions are listed here as they happen.</Nothing></Panel>;
  const rows = events.map((e, i) => ({ key: `${e.at}-${i}`, cells: [
    { key: 'at', content: <Text>{fmtDate(e.at)}</Text> }, { key: 'm', content: <Text>{e.machineName || e.machineId}</Text> },
    // The Machine column already names the machine: "Robot B: program pulley_v3 changed" reads "program pulley_v3 changed".
    { key: 's', content: <Text>{whatHappened(e)}</Text> },
    { key: 'r', content: e.issueKey ? <Link href={`/browse/${e.issueKey}`}>{e.issueKey}</Link> : <Muted>—</Muted> },
  ] }));
  return (
    <Panel>
      <DynamicTable head={{ cells: [{ key: 'at', content: 'When' }, { key: 'm', content: 'Robot' }, { key: 's', content: 'What happened' }, { key: 'r', content: 'Record' }] }} rows={rows} rowsPerPage={15} />
    </Panel>
  );
}

function Settings({ status, onChange }) {
  const tour = useTour('settings');
  const [activity, setActivity] = useState({ events: null, backupDays: null });
  // Loaded again whenever the status changes, so sending an example backup updates the chart and the list.
  useEffect(() => { call('activity').then(setActivity).catch(() => setActivity({ events: [], backupDays: [] })); }, [status]);
  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center" space="space.200" shouldWrap>
        <Inline space="space.100" alignBlock="center">
          <Text>Change records open in <Link href={`/jira/servicedesk/projects/${status.projectKey}`}>{`Machine changes (${status.projectKey})`}</Link></Text>
        </Inline>
        <Inline space="space.100">
          <Button appearance="subtle" onClick={tour.start}>Take the tour</Button>
          {status.machinesPath ? <LinkButton href={status.machinesPath}>Open Machines</LinkButton> : null}
        </Inline>
      </Inline>
      <Tabs id="settings-tabs">
        <TabList><Tab>Backups</Tab><Tab>Sign-off</Tab><Tab>Activity</Tab><Tab>Example data</Tab></TabList>
        <TabPanel><Backups url={status.url} days={activity.backupDays} /></TabPanel>
        <TabPanel><SignOff status={status} onChange={onChange} /></TabPanel>
        <TabPanel><Activity events={activity.events} /></TabPanel>
        <TabPanel><ExampleData status={status} onChange={onChange} /></TabPanel>
      </Tabs>
      <ModalTransition>{tour.open ? <TourModal steps={TOUR} onClose={tour.close} /> : null}</ModalTransition>
    </Stack>
  );
}

function App() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(() => call('setup-status').then((s) => { setStatus(s); setError(null); }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  if (error) return <ErrorMessage error={error} onRetry={load} />;
  if (!status) return <Loading />;
  return status.ready ? <Settings status={status} onChange={load} /> : <SetupScreen onDone={load} goneKey={status.projectGone ? status.projectKey : null} />;
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
