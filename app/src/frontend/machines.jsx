import React, { useEffect, useRef, useState, useCallback } from 'react';
import ForgeReconcilerModule, {
  Box, Stack, Inline, Heading, Text, Strong, Button, LoadingButton, DynamicTable, Link, Lozenge, SectionMessage, EmptyState,
  Tabs, Tab, TabList, TabPanel, Modal, ModalTransition, ModalHeader, ModalTitle, ModalBody, ModalFooter, FilePicker, Select, Label, Textfield,
  Code, Pressable, Frame, LinkButton, xcss,
} from '@forge/react';

// @forge/react is CommonJS; this works whichever way the bundler resolves the default import.
const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;
import { events } from '@forge/bridge';
import { call, Nothing, StateLozenge, fmtDate, fmtDay, ago, Loading, ErrorMessage, summarySentence, Muted, withoutPrefix, DiffList, useTour, TourModal } from './common.jsx';

const frameCard = xcss({ padding: 'space.200', borderRadius: '8px', borderColor: 'color.border', borderWidth: 'border.width', borderStyle: 'solid' });
// UI Kit buttons have no link style, so the machine name is a Pressable that reads like a link.
// A link, so its text starts at the page's left edge; a button would be indented by its padding.
const BackLink = ({ onClick }) => (
  <Inline><Pressable xcss={nameLink} onClick={onClick}><Text color="color.link">← All robots</Text></Pressable></Inline>
);
// Jira shrinks what is in a tab to its content; the tables should use the page's width.
const tabBody = xcss({ width: '100%', paddingBlock: 'space.200' });
const nameLink = xcss({ backgroundColor: 'color.background.neutral.subtle', padding: 'space.0', ':hover': { textDecoration: 'underline' } });
const CHUNK = 350000;

const TYPE_LABEL = {
  backup: 'Backup', 'signed-off': 'Signed off', 'record-opened': 'Record opened', accepted: 'Accepted', 'restore-required': 'Restore required',
  restored: 'Restored', 'auto-accepted': 'Accepted automatically', 'sent-for-signoff': 'Sent for sign-off', 'backup-overdue': 'Backup overdue',
  'machine-added': 'Machine added',
};

// What each open record waits for, as the next step.
const NEXT_STEP = { 'waiting-approval': 'Approve or decline', 'under-review': 'Review', 'restore-required': 'Follow restore' };
const recordsInOrder = (records) => [...(records || [])].sort((a, b) => (b.unit === 'safety') - (a.unit === 'safety'));

const TOUR = [
  { title: 'Every robot against its sign-off', text: 'Each backup is compared with the configuration you signed off. The counts at the top show how many robots match. Choose a count to filter the list.' },
  { title: 'Go to what needs a decision', text: 'When a robot differs, a change record opens in this project. Next step links to it.' },
  { title: 'See what happened to a robot', text: 'Choose a robot to see what each backup found, and what was decided.' },
];

const DOT = {
  matches: 'color.background.success.bold', 'needs-review': 'color.background.warning.bold', 'needs-signoff': 'color.background.information.bold', 'restore-required': 'color.background.danger.bold',
};
const COUNTS = [['matches', 'Match sign-off'], ['needs-review', 'Need review'], ['needs-signoff', 'Need safety sign-off'], ['restore-required', 'Restore required']];
const tile = (selected) => xcss({
  width: '184px', padding: 'space.150', borderRadius: '8px', borderWidth: 'border.width', borderStyle: 'solid',
  borderColor: selected ? 'color.border.selected' : 'color.border', backgroundColor: selected ? 'color.background.selected' : 'elevation.surface',
  ':hover': { backgroundColor: selected ? 'color.background.selected.hovered' : 'elevation.surface.hovered' },
});
const stateDot = (state) => xcss({ width: '10px', height: '10px', borderRadius: '5px', backgroundColor: DOT[state] });

function StateCounts({ machines, filter, onFilter }) {
  return (
    <Inline space="space.150" rowSpace="space.150" shouldWrap>
      {COUNTS.map(([state, label]) => {
        const n = machines.filter((m) => m.state === state).length;
        return (
          <Pressable key={state} xcss={tile(filter === state)} onClick={() => onFilter(filter === state ? null : state)}>
            <Stack space="space.050" alignInline="start">
              <Heading as="h3" size="large" color={n ? 'color.text' : 'color.text.subtlest'}>{String(n)}</Heading>
              <Inline space="space.075" alignBlock="center"><Box xcss={stateDot(state)} /><Box><Text color="color.text.subtle">{label}</Text></Box></Inline>
            </Stack>
          </Pressable>
        );
      })}
    </Inline>
  );
}

function Differences({ drift }) {
  if (!drift.safety && !drift.behaviour) return <Muted>None</Muted>;
  return (
    <Inline space="space.050" rowSpace="space.050" shouldWrap>
      {drift.safety ? <Lozenge appearance="removed">{`${drift.safety} safety`}</Lozenge> : null}
      {drift.behaviour ? <Lozenge appearance="moved">{`${drift.behaviour} program`}</Lozenge> : null}
    </Inline>
  );
}

function MachineTable({ machines, onOpen }) {
  // Five columns, so the table still reads at 1024 px with the sidebar open, or with Rovo beside it.
  const head = {
    cells: [
      { key: 'machine', content: 'Robot', isSortable: true, width: 28 },
      { key: 'state', content: 'State', isSortable: true, width: 20 },
      { key: 'differences', content: 'Differences', width: 18 },
      { key: 'next', content: 'Next step', width: 20 },
      { key: 'backup', content: 'Last backup', width: 14 },
    ],
  };
  const rows = machines.map((m) => ({
    key: m.id,
    cells: [
      // DynamicTable sorts by the cell key, so it carries the name.
      { key: m.name, content: (
        <Stack space="space.025" alignInline="start">
          <Pressable xcss={nameLink} onClick={() => onOpen(m.id)}><Text color="color.link" weight="medium">{m.name}</Text></Pressable>
          <Box><Muted>{m.cell || [m.model, m.serial].filter(Boolean).join(' · ') || '—'}</Muted></Box>
        </Stack>
      ) },
      { key: m.stateLabel, content: <StateLozenge state={m.state} label={m.stateLabel} /> },
      { key: 'differences', content: <Differences drift={m.drift} /> },
      { key: 'next', content: m.openRecords.length ? (
        <Stack space="space.050">
          {recordsInOrder(m.openRecords).map((r) => <Box key={r.key}><Text><Link href={`/browse/${r.key}`}>{`${NEXT_STEP[r.status] || 'Open'} ${r.key}`}</Link></Text></Box>)}
        </Stack>
      ) : <Muted>—</Muted> },
      { key: 'backup', content: (
        <Stack space="space.025">
          <Text>{ago(m.lastBackupAt)}</Text>
          {m.overdue ? <Lozenge appearance="moved">Overdue</Lozenge> : null}
        </Stack>
      ) },
    ],
  }));
  return <DynamicTable head={head} rows={rows} rowsPerPage={20} />;
}

function UploadModal({ machines, onClose, onDone }) {
  const [files, setFiles] = useState([]);
  const [machineId, setMachineId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const options = [{ label: 'Identify by robot serial number', value: '' }, ...machines.map((m) => ({ label: m.name, value: m.id }))];

  const send = async () => {
    setBusy(true); setError(null);
    try {
      const f = files[0];
      const data = f.data;
      const uploadId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      const total = Math.ceil(data.length / CHUNK);
      for (let i = 0; i < total; i += 1) await call('upload-chunk', { uploadId, index: i, data: data.slice(i * CHUNK, (i + 1) * CHUNK) });
      const r = await call('upload-finish', { uploadId, total, name: f.name, machineId: machineId?.value || undefined });
      onDone(r);
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <Modal onClose={onClose}>
      <ModalHeader><ModalTitle>Upload a robot backup</ModalTitle></ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          <FilePicker label="Backup file" description="A zip or tar.gz of the robot's programs folder, or one .urp or .installation file. Up to 3 MB." onChange={(f) => setFiles(f || [])} />
          <Stack space="space.050">
            <Label labelFor="machine">Robot</Label>
            <Select inputId="machine" options={options} value={machineId} onChange={setMachineId} placeholder="Identify by robot serial number" />
          </Stack>
          <ErrorMessage error={error} />
        </Stack>
      </ModalBody>
      <ModalFooter>
        <Button appearance="subtle" onClick={onClose}>Cancel</Button>
        <LoadingButton appearance="primary" isLoading={busy} isDisabled={!files.length} onClick={send}>Compare</LoadingButton>
      </ModalFooter>
    </Modal>
  );
}

function EditModal({ machine, onClose, onSaved }) {
  const [name, setName] = useState(machine.name);
  const [cell, setCell] = useState(machine.cell || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const save = async () => {
    setBusy(true); setError(null);
    try { await call('update-machine', { id: machine.id, name, cell }); onSaved(); } catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <Modal onClose={onClose} width="small">
      <ModalHeader><ModalTitle>Edit robot</ModalTitle></ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          <Box><Label labelFor="robot-name">Robot name</Label><Textfield id="robot-name" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setError(null); }} />{error ? <Text size="small" color="color.text.danger">{error}</Text> : null}</Box>
          <Box><Label labelFor="robot-cell">Cell</Label><Textfield id="robot-cell" value={cell} maxLength={80} placeholder="Cell 4 · palletizing" onChange={(e) => setCell(e.target.value)} /></Box>
        </Stack>
      </ModalBody>
      <ModalFooter>
        <Button appearance="subtle" onClick={onClose}>Cancel</Button>
        <LoadingButton appearance="primary" isLoading={busy} isDisabled={!name.trim()} onClick={save}>Save</LoadingButton>
      </ModalFooter>
    </Modal>
  );
}

// The drawn history runs in a Frame (static/history). It asks for its data when it is ready.
function History({ events: list, hasRecords }) {
  const latest = useRef(list);
  latest.current = list;
  useEffect(() => {
    const send = () => events.emit('mcl-history-data', { events: latest.current });
    const sub = events.on('mcl-history-ready', send);
    send();
    return () => { sub.then((s) => s.unsubscribe()); };
  }, [list]);
  return <Frame resource="history" height={hasRecords ? '216px' : '128px'} width="100%" />;
}

const Fact = ({ label, children }) => <Stack space="space.025"><Text size="small" color="color.text.subtle">{label}</Text><Box><Text>{children}</Text></Box></Stack>;

function MachineDetail({ id, onBack }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const load = useCallback(() => { setError(null); call('machine', { id }).then(setData).catch((e) => setError(e.message)); }, [id]);
  useEffect(() => { load(); }, [load]);
  if (error) return <Stack space="space.200"><BackLink onClick={onBack} /><ErrorMessage error={error} onRetry={load} /></Stack>;
  if (!data) return <Loading />;
  const m = data.machine;
  const timelineRows = data.events.map((e, i) => ({
    key: `${e.at}-${i}`,
    cells: [
      { key: 'at', content: <Text>{fmtDate(e.at)}</Text> },
      { key: 'type', content: <Text><Strong>{TYPE_LABEL[e.type] || e.type}</Strong></Text> },
      { key: 'what', content: <Stack space="space.025"><Text>{withoutPrefix(e.summary, m.name)}</Text>{e.reason ? <Box><Muted>Reason: {e.reason}</Muted></Box> : null}</Stack> },
      { key: 'rec', content: e.issueKey ? <Link href={`/browse/${e.issueKey}`}>{e.issueKey}</Link> : <Muted>—</Muted> },
    ],
  }));
  const historyRows = data.safetyHistory.map((h, i) => ({
    key: `${h.at}-${i}`,
    cells: [
      { key: 'at', content: <Text>{fmtDate(h.at)}</Text> },
      { key: 'crc', content: h.checksum ? <Code>{h.checksum}</Code> : <Muted>—</Muted> },
      { key: 'sw', content: <Text>{h.software ? `PolyScope ${h.software}` : '—'}</Text> },
      { key: 'by', content: <Stack space="space.025"><Text>{h.by || (h.via === 'signed-off' ? 'Initial sign-off' : '—')}</Text>{h.reason ? <Box><Muted>{h.reason}</Muted></Box> : null}</Stack> },
      { key: 'rec', content: h.issueKey ? <Link href={`/browse/${h.issueKey}`}>{h.issueKey}</Link> : <Muted>—</Muted> },
    ],
  }));
  const open = recordsInOrder(m.openRecords);
  return (
    <Stack space="space.200">
      <BackLink onClick={onBack} />
      <Inline spread="space-between" alignBlock="center" space="space.200" shouldWrap>
        <Inline space="space.150" alignBlock="center">
          <Heading as="h2" size="medium">{m.name}</Heading>
          <StateLozenge state={m.state} label={m.stateLabel} />
          {m.overdue ? <Lozenge appearance="moved">Backup overdue</Lozenge> : null}
        </Inline>
        <Inline space="space.100">
          {data.canEdit ? <Button appearance="subtle" onClick={() => setEditing(true)}>Edit</Button> : null}
          {open.map((r, i) => <LinkButton key={r.key} href={`/browse/${r.key}`} appearance={i ? 'default' : 'primary'}>{`${NEXT_STEP[r.status] || 'Open'} ${r.key}`}</LinkButton>)}
        </Inline>
      </Inline>
      <Inline space="space.400" rowSpace="space.100" shouldWrap>
        <Fact label="Model and serial number">{[m.model, m.serial].filter(Boolean).join(' · ') || '—'}</Fact>
        <Fact label="Cell">{m.cell || '—'}</Fact>
        <Fact label="Signed off">{`${fmtDay(m.signedOffAt)}${m.signedOffBy ? ` by ${m.signedOffBy}` : ''}`}</Fact>
        <Fact label="Safety checksum">{m.checksum || '—'}</Fact>
        <Fact label="Last backup">{ago(m.lastBackupAt)}</Fact>
      </Inline>
      {/* A robot with only its sign-off has no history to draw yet. */}
      {data.events.some((e) => e.type === 'backup') ? <Box xcss={frameCard}><Stack space="space.100"><Heading as="h3" size="small">Backups and decisions</Heading><History events={data.events} hasRecords={data.events.some((e) => e.type === 'record-opened')} /></Stack></Box> : null}
      <ModalTransition>{editing ? <EditModal machine={m} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} /> : null}</ModalTransition>
      <Tabs id="machine-tabs">
        <TabList>
          <Tab>Differences</Tab>
          <Tab>Activity</Tab>
          <Tab>Sign-off history</Tab>
        </TabList>
        <TabPanel>
          <Box xcss={tabBody}>{data.drift.length ? <DiffList changes={data.drift} /> : <Nothing title="No differences">The latest backup matches the signed-off configuration.</Nothing>}</Box>
        </TabPanel>
        <TabPanel>
          <Box xcss={tabBody}>
            <DynamicTable head={{ cells: [{ key: 'at', content: 'When' }, { key: 'type', content: 'What' }, { key: 'what', content: 'Details' }, { key: 'rec', content: 'Record' }] }} rows={timelineRows} rowsPerPage={20} />
          </Box>
        </TabPanel>
        <TabPanel>
          <Box xcss={tabBody}>
            <Stack space="space.0">
              <DynamicTable head={{ cells: [{ key: 'at', content: 'Signed off' }, { key: 'crc', content: 'Safety checksum' }, { key: 'sw', content: 'Software' }, { key: 'by', content: 'Approved by' }, { key: 'rec', content: 'Record' }] }} rows={historyRows} />
            </Stack>
          </Box>
        </TabPanel>
      </Tabs>
    </Stack>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [filter, setFilter] = useState(null);
  const tour = useTour('machines');
  const load = useCallback(() => call('overview').then((d) => { setData(d); setError(null); }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const afterUpload = async (r) => {
    setUploading(false);
    setNotice({ title: r.machineName, text: r.message });
    for (let i = 0; i < 20; i += 1) {
      await new Promise((ok) => setTimeout(ok, 2000));
      const s = await call('backup-status', { machineId: r.machineId, snapshotId: r.snapshotId }).catch(() => null);
      if (s?.processed) break;
    }
    load();
  };

  if (error) return <ErrorMessage error={error} onRetry={load} />;
  if (!data) return <Loading />;
  if (open) return <MachineDetail id={open} onBack={() => { setOpen(null); load(); }} />;
  if (!data.ready) {
    return <EmptyState header="Robot Log is not set up yet" description="A Jira admin sets it up in Settings > Marketplace apps > Robot Log." />;
  }
  const { machines } = data;
  if (!machines.length) {
    return (
      <Stack space="space.300">
        {notice ? <SectionMessage appearance="information" title={notice.title}><Text>{notice.text}</Text></SectionMessage> : null}
        <EmptyState
          header="No robots yet"
          description="A robot appears here when its first backup arrives. That backup becomes its signed-off configuration."
          primaryAction={<Button appearance="primary" onClick={() => setUploading(true)}>Upload a backup</Button>}
        />
        <ModalTransition>{uploading ? <UploadModal machines={machines} onClose={() => setUploading(false)} onDone={afterUpload} /> : null}</ModalTransition>
      </Stack>
    );
  }
  const shown = filter ? machines.filter((m) => m.state === filter) : machines;
  return (
    <Stack space="space.300">
      {/* Jira shows the page title ("Machines"); the first line answers whether every robot matches its sign-off. */}
      <Inline spread="space-between" alignBlock="center" space="space.200" shouldWrap>
        <Text>{summarySentence(machines)}</Text>
        <Inline space="space.100">
          <Button appearance="subtle" onClick={tour.start}>Take the tour</Button>
          <Button appearance="primary" onClick={() => setUploading(true)}>Upload a backup</Button>
        </Inline>
      </Inline>
      {notice ? (
        <SectionMessage appearance="information" title={notice.title}>
          <Text>{notice.text}</Text>
        </SectionMessage>
      ) : null}
      <StateCounts machines={machines} filter={filter} onFilter={setFilter} />
      {shown.length ? <MachineTable machines={shown} onOpen={setOpen} /> : (
        <Nothing title="No robots in this state" action={<Button onClick={() => setFilter(null)}>Show all robots</Button>} />
      )}
      <ModalTransition>
        {uploading ? <UploadModal machines={data.machines} onClose={() => setUploading(false)} onDone={afterUpload} /> : null}
      </ModalTransition>
      <ModalTransition>{tour.open ? <TourModal steps={TOUR} onClose={tour.close} /> : null}</ModalTransition>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
