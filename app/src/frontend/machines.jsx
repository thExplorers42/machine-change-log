import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconcilerModule, {
  Box, Stack, Inline, Heading, Text, Strong, Button, LoadingButton, DynamicTable, Link, Lozenge, SectionMessage, EmptyState,
  Tabs, Tab, TabList, TabPanel, Modal, ModalTransition, ModalHeader, ModalTitle, ModalBody, ModalFooter, FilePicker, Select, Label,
  Code, Pressable, xcss,
} from '@forge/react';

// @forge/react is CommonJS; this works whichever way the bundler resolves the default import.
const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;
import { call, StateLozenge, CATEGORY, fmtDate, fmtDay, ago, Loading, ErrorMessage, summarySentence, Muted, withoutPrefix } from './common.jsx';

const card = xcss({ padding: 'space.200', borderRadius: 'border.radius.200', backgroundColor: 'elevation.surface.sunken' });
// UI Kit buttons have no link style, so the machine name is a Pressable that reads like a link.
const nameLink = xcss({ backgroundColor: 'color.background.neutral.subtle', padding: 'space.0', ':hover': { textDecoration: 'underline' } });
const CHUNK = 350000;

const TYPE_LABEL = {
  backup: 'Backup', 'signed-off': 'Signed off', 'record-opened': 'Record opened', accepted: 'Accepted', 'restore-required': 'Restore required',
  restored: 'Restored', 'auto-accepted': 'Accepted automatically', 'sent-for-signoff': 'Sent for sign-off', 'backup-overdue': 'Backup overdue',
  'machine-added': 'Machine added',
};

const RECORD_STATUS = { 'waiting-approval': 'waiting for approval', 'under-review': 'under review', 'restore-required': 'restore required' };

function recordLinks(records) {
  if (!records?.length) return <Muted>None</Muted>;
  const sorted = [...records].sort((a, b) => (a.unit === 'safety' ? -1 : 0) - (b.unit === 'safety' ? -1 : 0));
  return (
    <Stack space="space.050">
      {sorted.map((r) => (
        <Inline key={r.key} space="space.075" alignBlock="baseline" shouldWrap>
          <Link href={`/browse/${r.key}`}>{r.key}</Link>
          <Muted>{r.unit === 'safety' ? 'safety' : 'program'}{RECORD_STATUS[r.status] ? `, ${RECORD_STATUS[r.status]}` : ''}</Muted>
        </Inline>
      ))}
    </Stack>
  );
}

function MachineTable({ machines, onOpen }) {
  // Five columns, so the table still reads at 1024 px with the sidebar open, or with Rovo beside it.
  const head = {
    cells: [
      { key: 'machine', content: 'Machine', isSortable: true, width: 30 },
      { key: 'checksum', content: 'Safety checksum', width: 21 },
      { key: 'backup', content: 'Last backup', width: 13 },
      { key: 'state', content: 'State', width: 18 },
      { key: 'records', content: 'Open records', width: 18 },
    ],
  };
  const rows = machines.map((m) => ({
    key: m.id,
    cells: [
      // DynamicTable sorts by the cell key, so it carries the name.
      { key: m.name, content: (
        <Stack space="space.025" alignInline="start">
          <Inline space="space.075" alignBlock="center" shouldWrap>
            <Pressable xcss={nameLink} onClick={() => onOpen(m.id)}><Text color="color.link">{m.name}</Text></Pressable>
            {m.sample ? <Lozenge>Sample</Lozenge> : null}
          </Inline>
          {m.cell ? <Muted>{m.cell}</Muted> : null}
          <Muted>{[m.model, m.serial ? `serial ${m.serial}` : null].filter(Boolean).join(' · ') || '—'}</Muted>
        </Stack>
      ) },
      { key: 'checksum', content: m.checksum ? (
        <Stack space="space.050" alignInline="start">
          <Code>{m.checksum}</Code>
          {m.latestChecksum && m.latestChecksum !== m.checksum
            ? <Inline space="space.050" alignBlock="center" shouldWrap><Text color="color.text.danger">found</Text><Code>{m.latestChecksum}</Code></Inline>
            : null}
          <Muted>signed off {fmtDay(m.signedOffAt)}</Muted>
        </Stack>
      ) : <Muted>—</Muted> },
      { key: 'backup', content: (
        <Stack space="space.025">
          <Text>{ago(m.lastBackupAt)}</Text>
          {m.overdue ? <Lozenge appearance="moved">Backup overdue</Lozenge> : null}
        </Stack>
      ) },
      { key: 'state', content: <StateLozenge state={m.state} label={m.stateLabel} /> },
      { key: 'records', content: recordLinks(m.openRecords) },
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
          <Text>Upload a zip or tar.gz of the robot's programs folder, or a single .urp or .installation file. It is compared with the signed-off configuration.</Text>
          <FilePicker label="Backup file" description="Up to 3 MB" onChange={(f) => setFiles(f || [])} />
          <Stack space="space.050">
            <Label labelFor="machine">Machine</Label>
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

function ChangeTable({ changes }) {
  const head = { cells: [{ key: 'c', content: 'Category' }, { key: 's', content: 'Setting' }, { key: 'b', content: 'Signed off' }, { key: 'f', content: 'Found' }] };
  const rows = changes.map((c, i) => ({
    key: `${c.id}-${i}`,
    cells: [
      { key: 'c', content: <Lozenge appearance={CATEGORY[c.category].appearance}>{CATEGORY[c.category].label}</Lozenge> },
      { key: 's', content: <Stack space="space.025"><Text>{c.label}</Text><Muted>{c.file}</Muted></Stack> },
      { key: 'b', content: <Text>{c.before}</Text> },
      { key: 'f', content: <Text>{c.after}</Text> },
    ],
  }));
  if (!rows.length) return <Text>The latest backup matches the signed-off configuration.</Text>;
  return <DynamicTable head={head} rows={rows} rowsPerPage={25} />;
}

function MachineDetail({ id, onBack }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { call('machine', { id }).then(setData).catch((e) => setError(e.message)); }, [id]);
  if (error) return <Stack space="space.200"><Inline><Button appearance="subtle" iconBefore="arrow-left" onClick={onBack}>Machines</Button></Inline><ErrorMessage error={error} /></Stack>;
  if (!data) return <Loading />;
  const m = data.machine;
  const timelineRows = data.events.map((e, i) => ({
    key: `${e.at}-${i}`,
    cells: [
      { key: 'at', content: <Text>{fmtDate(e.at)}</Text> },
      { key: 'type', content: <Text><Strong>{TYPE_LABEL[e.type] || e.type}</Strong></Text> },
      { key: 'what', content: <Stack space="space.025"><Text>{withoutPrefix(e.summary, m.name)}</Text>{e.reason ? <Muted>Reason: {e.reason}</Muted> : null}</Stack> },
      { key: 'rec', content: e.issueKey ? <Link href={`/browse/${e.issueKey}`}>{e.issueKey}</Link> : <Muted>—</Muted> },
    ],
  }));
  const historyRows = data.safetyHistory.map((h, i) => ({
    key: `${h.at}-${i}`,
    cells: [
      { key: 'at', content: <Text>{fmtDate(h.at)}</Text> },
      { key: 'crc', content: h.checksum ? <Code>{h.checksum}</Code> : <Muted>—</Muted> },
      { key: 'sw', content: <Text>{h.software ? `PolyScope ${h.software}` : '—'}</Text> },
      { key: 'by', content: <Stack space="space.025"><Text>{h.by || (h.via === 'signed-off' ? 'Initial sign-off' : '—')}</Text>{h.reason ? <Muted>{h.reason}</Muted> : null}</Stack> },
      { key: 'rec', content: h.issueKey ? <Link href={`/browse/${h.issueKey}`}>{h.issueKey}</Link> : <Muted>—</Muted> },
    ],
  }));
  return (
    <Stack space="space.200">
      <Inline><Button appearance="subtle" iconBefore="arrow-left" onClick={onBack}>Machines</Button></Inline>
      <Inline space="space.150" alignBlock="center">
        <Heading as="h2" size="medium">{m.name}</Heading>
        <StateLozenge state={m.state} label={m.stateLabel} />
        {m.overdue ? <Lozenge appearance="moved">Backup overdue</Lozenge> : null}
      </Inline>
      <Box xcss={card}>
        <Inline space="space.400" shouldWrap>
          <Stack space="space.025"><Muted>Robot</Muted><Text>{[m.model, m.serial].filter(Boolean).join(' · ')}</Text></Stack>
          <Stack space="space.025"><Muted>Cell</Muted><Text>{m.cell || '—'}</Text></Stack>
          <Stack space="space.025"><Muted>Signed off</Muted><Text>{fmtDate(m.signedOffAt)}{m.signedOffBy ? ` by ${m.signedOffBy}` : ''}</Text></Stack>
          <Stack space="space.025"><Muted>Signed-off safety checksum</Muted><Text>{m.checksum || '—'}</Text></Stack>
          <Stack space="space.025"><Muted>Last backup</Muted><Text>{fmtDate(m.lastBackupAt)}</Text></Stack>
        </Inline>
      </Box>
      <Tabs id="machine-tabs">
        <TabList>
          <Tab>Differences now</Tab>
          <Tab>Timeline</Tab>
          <Tab>Safety configuration history</Tab>
        </TabList>
        <TabPanel>
          <Box paddingBlock="space.200"><ChangeTable changes={data.drift} /></Box>
        </TabPanel>
        <TabPanel>
          <Box paddingBlock="space.200">
            <DynamicTable head={{ cells: [{ key: 'at', content: 'When' }, { key: 'type', content: 'What' }, { key: 'what', content: 'Details' }, { key: 'rec', content: 'Record' }] }} rows={timelineRows} rowsPerPage={20} />
          </Box>
        </TabPanel>
        <TabPanel>
          <Box paddingBlock="space.200">
            <Stack space="space.150">
              <Text>Every safety configuration this machine has been signed off with, newest first. Kept as evidence of safety software and configuration changes.</Text>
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

  if (error) return <ErrorMessage error={error} />;
  if (!data) return <Loading />;
  if (open) return <MachineDetail id={open} onBack={() => { setOpen(null); load(); }} />;
  if (!data.ready) {
    return <EmptyState header="Machine Change Log is not set up" description="A Jira admin can set it up in Settings > Marketplace apps > Machine Change Log." />;
  }
  return (
    <Stack space="space.200">
      {/* Jira shows the page title ("Machines"); the first line answers whether every robot matches its sign-off. */}
      <Inline spread="space-between" alignBlock="center" space="space.200" shouldWrap>
        <Text>{data.machines.length ? summarySentence(data.machines) : ''}</Text>
        <Inline space="space.100">
          <Button appearance="subtle" iconBefore="refresh" onClick={load}>Refresh</Button>
          <Button appearance="primary" onClick={() => setUploading(true)}>Upload a backup</Button>
        </Inline>
      </Inline>
      {notice ? (
        <SectionMessage appearance="information" title={notice.title}>
          <Text>{notice.text}</Text>
        </SectionMessage>
      ) : null}
      {data.machines.length ? <MachineTable machines={data.machines} onOpen={setOpen} /> : (
        <EmptyState
          header="No machines yet"
          description="A machine appears when its first backup arrives, from your backup script or with Upload a backup. That first backup becomes its signed-off configuration. To try the app first, a Jira admin can add a sample cell with two real UR5e robots in Settings > Marketplace apps > Machine Change Log."
        />
      )}
      <ModalTransition>
        {uploading ? <UploadModal machines={data.machines} onClose={() => setUploading(false)} onDone={afterUpload} /> : null}
      </ModalTransition>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
