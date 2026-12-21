// One-click setup: service project, issue type, statuses, workflow with a JSM approval step, request type.
// Every step checks what already exists, so running setup again continues where it stopped.
import { route, getAppContext } from '@forge/api';
import { randomBytes } from 'node:crypto';
import { jira, experimental } from './jira.js';
import { getConfig, saveConfig, getToken, setToken, forgetMachinesAndRecords } from './store.js';

export const STATUS_DEFS = {
  underReview: { name: 'Under review', category: 'TODO', description: 'A machine differs from its signed-off configuration and needs a decision.' },
  waitingApproval: { name: 'Waiting for approval', category: 'TODO', description: 'Waiting for the safety approver.' },
  restoreRequired: { name: 'Restore required', category: 'IN_PROGRESS', description: 'The change was not accepted. The machine must be put back to its signed-off configuration.' },
  accepted: { name: 'Accepted into baseline', category: 'DONE', description: 'The change was accepted and is now part of the signed-off configuration.' },
  restored: { name: 'Restored', category: 'DONE', description: 'A later backup showed the machine back at its signed-off configuration.' },
};

export const TRANSITIONS = {
  accept: '11', requestRestore: '21', sendForSignoff: '31', approved: '41', declined: '51', restoreVerified: '61', reverted: '71',
};

const ISSUE_TYPE_NAME = 'Machine change';
// A blank service project: generic queues (All open, Assigned to me, Unassigned, Resolved) and no template
// work types or request types to clear up. Setup adds the Machine change work type, workflow and request type.
const TEMPLATE = 'com.atlassian.servicedesk:company-managed-blank-service-project';

export class SetupError extends Error {}

async function findFields() {
  const fields = await jira('GET', route`/rest/api/3/field`);
  const num = (f) => Number(String(f.id).replace(/\D/g, '')) || 0;
  const approvers = fields
    .filter((f) => f.name === 'Approvers' && f.schema?.custom === 'com.atlassian.jira.plugin.system.customfieldtypes:multiuserpicker')
    .sort((a, b) => num(a) - num(b))[0];
  const requestType = fields.find((f) => f.schema?.custom === 'com.atlassian.servicedesk:vp-origin');
  if (!approvers || !requestType) throw new SetupError('Jira Service Management with approvals is needed on this site.');
  return { approvers: approvers.id, requestType: requestType.id };
}

async function ensureStatuses() {
  const ids = {};
  const missing = [];
  for (const [key, def] of Object.entries(STATUS_DEFS)) {
    const found = await jira('GET', route`/rest/api/3/statuses/search?searchString=${def.name}&maxResults=50`);
    const match = (found.values || []).find((s) => s.name.toLowerCase() === def.name.toLowerCase() && s.statusCategory === def.category && s.scope?.type === 'GLOBAL');
    if (match) ids[key] = match.id;
    else missing.push([key, def]);
  }
  if (missing.length) {
    const created = await jira('POST', route`/rest/api/3/statuses`, {
      scope: { type: 'GLOBAL' },
      statuses: missing.map(([, d]) => ({ name: d.name, statusCategory: d.category, description: d.description })),
    });
    for (const [key, def] of missing) ids[key] = created.find((s) => s.name === def.name)?.id;
  }
  return ids;
}

async function doneResolution() {
  const list = await jira('GET', route`/rest/api/3/resolution`);
  return (list.find((r) => r.name === 'Done') || list[0])?.id;
}

async function ensureIssueType() {
  const types = await jira('GET', route`/rest/api/3/issuetype`);
  const existing = types.find((t) => t.name === ISSUE_TYPE_NAME && !t.subtask && !t.scope);
  if (existing) return existing.id;
  const created = await jira('POST', route`/rest/api/3/issuetype`, {
    name: ISSUE_TYPE_NAME,
    description: 'A robot backup differs from the signed-off configuration (Machine Change Log).',
    hierarchyLevel: 0,
  });
  return created.id;
}

const orNull = (e) => { if (e.status === 404) return null; throw e; };
const projectExists = (id) => jira('GET', route`/rest/api/3/project/${id}`).then(() => true, (e) => { if (e.status === 404) return false; throw e; });

// Creates the service project. An existing project is reused only if this app set it up before
// (it carries the mcl-project property), for example after the app was uninstalled and installed again.
async function ensureProject(cfg, { projectKey, projectName, leadAccountId }) {
  if (cfg.projectId) {
    const p = await jira('GET', route`/rest/api/3/project/${cfg.projectId}`).catch(orNull);
    if (p) return { id: String(p.id), key: p.key };
  }
  const existing = await jira('GET', route`/rest/api/3/project/${projectKey}`).catch(orNull);
  if (existing) {
    const ours = await jira('GET', route`/rest/api/3/project/${existing.key}/properties/mcl-project`).catch(orNull);
    if (ours) return { id: String(existing.id), key: existing.key, reused: true };
    throw new SetupError(`A project with key ${existing.key} already exists. Choose another key.`);
  }
  const create = (name) => jira('POST', route`/rest/api/3/project`, {
    key: projectKey,
    name,
    projectTypeKey: 'service_desk',
    projectTemplateKey: TEMPLATE,
    leadAccountId,
    assigneeType: 'UNASSIGNED',
    description: 'Change records opened by Machine Change Log when a robot backup differs from its signed-off configuration.',
  });
  let created;
  try {
    created = await create(projectName);
  } catch (e) {
    // Project names are unique on a site: if the name is taken, add the key ("Machine changes (MCL2)").
    if (e.status !== 400 || !e.fields?.includes('projectName')) throw e;
    created = await create(`${projectName} (${projectKey})`);
  }
  return { id: String(created.id), key: created.key };
}

async function findServiceDesk(projectId) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    let start = 0;
    for (;;) {
      const page = await jira('GET', route`/rest/servicedeskapi/servicedesk?start=${start}&limit=50`);
      const sd = (page.values || []).find((s) => String(s.projectId) === String(projectId));
      if (sd) return sd.id;
      if (page.isLastPage !== false) break;
      start += 50;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new SetupError('The service project was created, but its service desk is not ready yet. Run setup again in a minute.');
}

async function ensureIssueTypeInProject(projectId, issueTypeId) {
  const res = await jira('GET', route`/rest/api/3/issuetypescheme/project?projectId=${projectId}`);
  const entry = res.values?.[0];
  const scheme = entry?.issueTypeScheme;
  if (!scheme) throw new SetupError('Could not read the project issue types.');
  const items = await jira('GET', route`/rest/api/3/issuetypescheme/mapping?issueTypeSchemeId=${scheme.id}&maxResults=100`);
  const typeIds = (items.values || []).map((v) => String(v.issueTypeId));
  if (typeIds.includes(String(issueTypeId))) return scheme.id;
  const shared = scheme.isDefault || (entry.projectIds || []).length > 1;
  if (!shared) {
    await jira('PUT', route`/rest/api/3/issuetypescheme/${scheme.id}/issuetype`, { issueTypeIds: [String(issueTypeId)] });
    return scheme.id;
  }
  const created = await jira('POST', route`/rest/api/3/issuetypescheme`, {
    name: `Machine Change Log issue types (${projectId})`,
    issueTypeIds: [String(issueTypeId), ...typeIds],
    defaultIssueTypeId: String(issueTypeId),
  });
  await jira('PUT', route`/rest/api/3/issuetypescheme/project`, { issueTypeSchemeId: created.issueTypeSchemeId, projectId: String(projectId) });
  return created.issueTypeSchemeId;
}

function workflowPayload(name, statuses, resolutionId, validatorKey) {
  const s = statuses;
  const resolve = resolutionId ? [{ ruleKey: 'system:update-field', parameters: { field: 'resolution', value: String(resolutionId), mode: 'replace' } }] : [];
  const blockDuringApproval = { operation: 'ALL', conditionGroups: [], conditions: [{ ruleKey: 'system:block-in-progress-approval', parameters: {} }] };
  const t = (id, name, from, to, extra = {}) => ({
    id, type: 'DIRECTED', name, toStatusReference: to, links: from.map((f) => ({ fromStatusReference: f })),
    actions: [], validators: [], triggers: [], properties: {}, ...extra,
  });
  const decisionValidator = {
    ruleKey: 'forge:expression-validator',
    parameters: { key: validatorKey, config: '{}', disabled: 'false', tag: '' },
  };
  return {
    scope: { type: 'GLOBAL' },
    statuses: Object.entries(STATUS_DEFS).map(([k, d]) => ({ id: s[k], statusReference: s[k], name: d.name, statusCategory: d.category })),
    workflows: [{
      name,
      description: 'Machine Change Log: decide on differences between a machine backup and its signed-off configuration.',
      startPointLayout: { x: -160, y: 0 },
      statuses: [
        { statusReference: s.underReview, layout: { x: 0, y: 0 }, properties: {} },
        {
          statusReference: s.waitingApproval, layout: { x: 320, y: -140 }, properties: {},
          approvalConfiguration: {
            active: 'true', conditionType: 'number', conditionValue: '1', exclude: ['reporter'],
            fieldId: s.approversFieldId, transitionApproved: TRANSITIONS.approved, transitionRejected: TRANSITIONS.declined,
          },
        },
        { statusReference: s.restoreRequired, layout: { x: 320, y: 160 }, properties: {} },
        { statusReference: s.accepted, layout: { x: 680, y: 0 }, properties: {} },
        { statusReference: s.restored, layout: { x: 680, y: 160 }, properties: {} },
      ],
      transitions: [
        { id: '1', type: 'INITIAL', name: 'Create', toStatusReference: s.underReview, links: [], actions: [], validators: [], triggers: [], properties: {} },
        t(TRANSITIONS.accept, 'Accept into baseline', [s.underReview], s.accepted, { validators: validatorKey ? [decisionValidator] : [], actions: resolve }),
        t(TRANSITIONS.requestRestore, 'Request restore', [s.underReview], s.restoreRequired),
        t(TRANSITIONS.sendForSignoff, 'Send for safety sign-off', [s.underReview], s.waitingApproval),
        t(TRANSITIONS.approved, 'Approved', [s.waitingApproval], s.accepted, { conditions: blockDuringApproval, actions: resolve }),
        t(TRANSITIONS.declined, 'Declined', [s.waitingApproval], s.restoreRequired, { conditions: blockDuringApproval }),
        t(TRANSITIONS.restoreVerified, 'Restore verified', [s.restoreRequired], s.restored, { actions: resolve }),
        t(TRANSITIONS.reverted, 'Reverted before decision', [s.underReview], s.restored, { actions: resolve }),
      ],
    }],
  };
}

async function findWorkflowId(name) {
  try {
    const existing = await jira('POST', route`/rest/api/3/workflows`, { workflowNames: [name] });
    return existing.workflows?.[0]?.id || null;
  } catch (e) {
    // Live behaviour: an unknown name gives 404 (the API reference lists only 200, 400 and 401).
    if (e.status === 404) return null;
    throw e;
  }
}

async function ensureWorkflow(name, statuses, approversFieldId) {
  const existingId = await findWorkflowId(name);
  if (existingId) return existingId;
  const resolutionId = await doneResolution();
  const ctx = getAppContext();
  const validatorKey = `ari:cloud:ecosystem::extension/${ctx.appAri.appId}/${ctx.environmentAri.environmentId}/static/decision-validator`;
  const payload = workflowPayload(name, { ...statuses, approversFieldId }, resolutionId, validatorKey);
  try {
    const created = await jira('POST', route`/rest/api/3/workflows/create`, payload);
    return created.workflows[0].id;
  } catch (e) {
    // If the validator cannot be attached on this site, create the workflow without it rather than failing setup.
    if (!/validator|forge|extension/i.test(e.message)) throw e;
    console.warn(`Workflow created without the decision validator: ${e.message}`);
    const created = await jira('POST', route`/rest/api/3/workflows/create`, workflowPayload(name, { ...statuses, approversFieldId }, resolutionId, null));
    return created.workflows[0].id;
  }
}

async function ensureWorkflowScheme(projectId, schemeName, workflowName) {
  const current = await jira('GET', route`/rest/api/3/workflowscheme/project?projectId=${projectId}`);
  const scheme = current.values?.[0]?.workflowScheme;
  if (scheme && scheme.defaultWorkflow === workflowName) return scheme.id;
  const created = await jira('POST', route`/rest/api/3/workflowscheme`, {
    name: schemeName,
    description: 'Machine Change Log workflow for every issue type in the project.',
    defaultWorkflow: workflowName,
  });
  await jira('PUT', route`/rest/api/3/workflowscheme/project`, { workflowSchemeId: String(created.id), projectId: String(projectId) });
  return created.id;
}

async function ensureRequestType(serviceDeskId, issueTypeId) {
  const list = await jira('GET', route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/requesttype?limit=100`);
  const ours = (list.values || []).find((r) => r.name === 'Machine change');
  // The template's sample request types do not belong in a machine change portal.
  for (const r of list.values || []) {
    if (r.name === 'Machine change') continue;
    try { await jira('DELETE', route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/requesttype/${r.id}`, undefined, { headers: experimental }); }
    catch (e) {
      // The email channel's request type cannot be removed (400); it is not shown on the portal.
      if (e.status === 400) console.info(`Kept request type ${r.name}: Jira does not allow removing it.`);
      else console.warn(`Could not remove template request type ${r.name}: ${e.message}`);
    }
  }
  if (ours) return ours.id;
  const created = await jira('POST', route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/requesttype`, {
    issueTypeId: String(issueTypeId),
    name: 'Machine change',
    description: 'A robot backup differs from its signed-off configuration.',
    helpText: 'Opened by Machine Change Log. Each record lists what differs, why it matters and who decides.',
  }, { headers: experimental });
  return created.id;
}

// If the project this app set up was deleted, setup is offered again. A failed check (not a 404) keeps the setup.
export async function setupStatus() {
  const cfg = (await getConfig()) || {};
  let ready = Boolean(cfg.ready);
  let projectGone = false;
  if (ready && cfg.projectId) {
    projectGone = !(await projectExists(cfg.projectId).catch(() => true));
    ready = !projectGone;
  }
  return { ready, projectGone, cfg, hasToken: Boolean(await getToken()) };
}

export async function runSetup({ projectKey = 'MCL', projectName = 'Machine changes', accountId }) {
  const key = String(projectKey || 'MCL').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9]{1,9}$/.test(key)) throw new SetupError('The project key must be 2 to 10 letters or digits and start with a letter.');
  const cfg = (await getConfig()) || {};
  const steps = [];
  const step = async (label, fn) => {
    try {
      const value = await fn();
      steps.push(label);
      return value;
    } catch (e) {
      if (e instanceof SetupError) throw e;
      console.error(`Setup step "${label}" failed: ${e?.stack || e}`);
      throw new SetupError(`Setup stopped at "${label}": ${e.message}. Fix the cause and run setup again; it continues where it stopped.`);
    }
  };
  cfg.fields = await step('Found the Approvers and Request Type fields', findFields);
  cfg.statuses = await step('Statuses ready', ensureStatuses);
  cfg.issueTypeId = await step('Issue type "Machine change" ready', ensureIssueType);
  // The project set up before was deleted (for example to start a demo over). Its records went with it, and the new
  // project's records reuse the same keys (MCL-1, ...), so the machines, records and history kept for it are
  // forgotten too. Settings and the backup address with its token stay.
  if (cfg.projectId && !(await step('Checked the project set up before', () => projectExists(cfg.projectId)))) {
    await step('Forgot the machines and records of the deleted project', forgetMachinesAndRecords);
    Object.assign(cfg, { projectId: null, ready: false, sampleStep: 0 });
    await saveConfig(cfg);
  }
  const project = await step(`Service project ${key} ready`, () => ensureProject(cfg, { projectKey: key, projectName, leadAccountId: accountId }));
  if (project.reused) steps.push(`Reused project ${project.key}, which Machine Change Log set up before`);
  cfg.projectId = project.id;
  cfg.projectKey = project.key;
  await saveConfig(cfg);
  cfg.serviceDeskId = await step('Service desk found', () => findServiceDesk(project.id));
  await step('Issue type added to the project', () => ensureIssueTypeInProject(project.id, cfg.issueTypeId));
  cfg.workflowName = `Machine Change Log (${project.key})`;
  cfg.workflowId = await step('Workflow with safety approval ready', () => ensureWorkflow(cfg.workflowName, cfg.statuses, cfg.fields.approvers));
  cfg.workflowSchemeId = await step('Workflow assigned to the project', () => ensureWorkflowScheme(project.id, `Machine Change Log (${project.key})`, cfg.workflowName));
  cfg.requestTypeId = await step('Request type "Machine change" ready', () => ensureRequestType(cfg.serviceDeskId, cfg.issueTypeId));
  await step('Project marked for Machine Change Log', () => jira('PUT', route`/rest/api/3/project/${project.key}/properties/mcl-project`, { version: 1 }));
  cfg.transitions = TRANSITIONS;
  if (!cfg.approvers?.length && accountId) cfg.approvers = [accountId];
  cfg.overdueDays = cfg.overdueDays || 2;
  if (!(await getToken())) await setToken(randomBytes(24).toString('base64url'));
  cfg.ready = true;
  cfg.setupAt = new Date().toISOString();
  cfg.setupBy = accountId || null;
  await saveConfig(cfg);
  return { steps, cfg };
}

export async function rotateToken() {
  const token = randomBytes(24).toString('base64url');
  await setToken(token);
  return token;
}
