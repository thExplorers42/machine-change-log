// Sample cell: adds the two sample robots and sends the staged backups (see sample-story.js).
import { route } from '@forge/api';
import { getConfig, readyConfig, saveConfig, saveMachine, getMachine, listMachines, deleteMachine, deleteByPrefix, deleteLarge } from './store.js';
import { jira, addComment } from './jira.js';
import { doc, p } from './adf.js';
import { receiveBackup } from './ingest.js';
import { MACHINES, STEPS, ROBOT_A_SIGNED, ROBOT_B_SIGNED, zip } from './sample-story.js';

export { MACHINES, STEPS };

export async function addSampleCell(by) {
  await readyConfig();
  const results = [];
  for (const m of MACHINES) {
    if (!(await getMachine(m.id))) {
      await saveMachine({ ...m, sample: true, createdAt: new Date().toISOString(), baseline: null, latest: null, openRecords: {}, state: 'no-backup' });
    }
  }
  results.push(await receiveBackup({ bytes: zip(ROBOT_A_SIGNED), name: 'robot-a-signed-off.zip', machineHint: 'robot-a', source: 'sample', by }));
  results.push(await receiveBackup({ bytes: zip(ROBOT_B_SIGNED), name: 'robot-b-signed-off.zip', machineHint: 'robot-b', source: 'sample', by }));
  const cfg = await getConfig();
  cfg.sampleStep = 0;
  await saveConfig(cfg);
  return results;
}

export async function sendNextSample(by) {
  const cfg = await readyConfig();
  const i = cfg.sampleStep || 0;
  if (i >= STEPS.length) return { done: true };
  const step = STEPS[i];
  const result = await receiveBackup({ bytes: zip(step.files), name: `${step.machine}-backup.zip`, machineHint: step.machine, source: 'sample', by });
  cfg.sampleStep = i + 1;
  await saveConfig(cfg);
  return { step: i + 1, title: step.title, detail: step.detail, result, remaining: STEPS.length - i - 1 };
}

// Removes the sample machines and everything the app stored about them. Jira records stay (they are the audit trail);
// records still open get a comment and are no longer tracked, so a replayed sample starts clean.
export async function resetSample() {
  const machines = (await listMachines()).filter((m) => m.sample);
  for (const m of machines) {
    for (const ref of Object.values(m.openRecords || {})) {
      if (!ref?.key) continue;
      try {
        await addComment(ref.key, doc(p('The sample cell was reset, so Machine Change Log no longer tracks this record. You can close or delete it.')), { internal: true });
        await jira('DELETE', route`/rest/api/3/issue/${ref.key}/properties/mcl-record`);
      } catch (e) { console.warn(`Could not untrack ${ref.key}: ${e.message}`); }
      await deleteLarge(`record:${ref.key}`);
    }
    await deleteByPrefix(`event:${m.id}:`);
    await deleteByPrefix(`snapshot:${m.id}:`);
    await deleteMachine(m.id);
  }
  const cfg = await getConfig();
  if (cfg) { cfg.sampleStep = 0; await saveConfig(cfg); }
  return { removed: machines.map((m) => m.name) };
}

export const nextStepInfo = (cfg) => {
  const i = cfg?.sampleStep || 0;
  return i < STEPS.length ? { index: i + 1, total: STEPS.length, title: STEPS[i].title, detail: STEPS[i].detail } : null;
};
