// Thin wrapper over the Jira and Jira Service Management REST APIs.
import { asApp, asUser as asUserApi, route, getAppContext } from '@forge/api';
import { randomBytes } from 'node:crypto';

export class JiraError extends Error {
  constructor(status, body, what) {
    let detail = '';
    let fields = [];
    try {
      const j = JSON.parse(body);
      detail = [...(j.errorMessages || []), ...Object.values(j.errors || {})].join(' ') || j.message || '';
      fields = Object.keys(j.errors || {});
    } catch { detail = String(body || '').slice(0, 300); }
    super(`${what} failed (${status})${detail ? `: ${detail}` : ''}`);
    this.status = status;
    this.detail = detail;
    this.fields = fields; // which request fields Jira rejected, e.g. ['projectName']
  }
}

export async function jira(method, path, body, { asUser = false, headers = {} } = {}) {
  const requester = asUser ? asUserApi() : asApp();
  const isBinary = body instanceof Uint8Array;
  const res = await requester.requestJira(path, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined && !isBinary ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isBinary ? body : JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const text = await res.text();
  if (!res.ok) throw new JiraError(res.status, text, `${method} ${String(path.value || path)}`);
  return text ? JSON.parse(text) : null;
}

export const experimental = { 'X-ExperimentalApi': 'opt-in' };

export async function setIssueProperty(issueKey, key, value, opts) {
  return jira('PUT', route`/rest/api/3/issue/${issueKey}/properties/${key}`, value, opts);
}
// Jira shows an app's issue panel on a work item only after someone adds it from the toolbar. Adding it
// stores these two issue properties (seen on the demo site); writing the same values shows the
// "Machine change" panel on every new record. If Jira ignores them, the panel is still one click away.
export async function showIssuePanel(issueKey, moduleKey) {
  const ctx = getAppContext();
  const key = `ari:cloud:ecosystem::extension/${ctx.appAri.appId}/${ctx.environmentAri.environmentId}/static/${moduleKey}`;
  // The key contains slashes, which route() refuses in a path; Jira accepts it percent-encoded.
  await setIssueProperty(issueKey, encodeURIComponent(key), [{ id: randomBytes(4).toString('hex'), added: Date.now(), collapsed: false }]);
  await setIssueProperty(issueKey, 'issue.content.panel.customised.flag', { createdOn: new Date().toISOString() });
}

export async function getIssueProperty(issueKey, key) {
  try {
    return (await jira('GET', route`/rest/api/3/issue/${issueKey}/properties/${key}`)).value;
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

export async function addComment(issueKey, adf, { internal = false, asUser = false } = {}) {
  return jira('POST', route`/rest/api/3/issue/${issueKey}/comment`, {
    body: adf,
    ...(internal ? { properties: [{ key: 'sd.public.comment', value: { internal: true } }] } : {}),
  }, { asUser });
}

export async function transition(issueKey, transitionId, { asUser = false } = {}) {
  return jira('POST', route`/rest/api/3/issue/${issueKey}/transitions`, { transition: { id: String(transitionId) } }, { asUser });
}

export async function getIssue(issueKey, fields = 'summary,status,labels,assignee,created,resolutiondate', opts) {
  return jira('GET', route`/rest/api/3/issue/${issueKey}?fields=${fields}`, undefined, opts);
}

// Multipart upload built by hand, so it works the same in every runtime.
export async function attachFiles(issueKey, files) {
  if (!files.length) return [];
  const boundary = `----mcl${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
  const parts = [];
  for (const f of files) {
    const safe = String(f.name).replace(/["\r\n]/g, '_');
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${safe}"\r\nContent-Type: application/octet-stream\r\n\r\n`));
    parts.push(Buffer.from(f.bytes));
    parts.push(Buffer.from('\r\n'));
  }
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return jira('POST', route`/rest/api/3/issue/${issueKey}/attachments`, new Uint8Array(Buffer.concat(parts)), {
    headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}`, 'X-Atlassian-Token': 'no-check' },
  });
}

export async function hasProjectPermission(projectKey, permission) {
  try {
    const r = await jira('GET', route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=${permission}`, undefined, { asUser: true });
    return Boolean(r?.permissions?.[permission]?.havePermission);
  } catch {
    return false;
  }
}
export const canBrowseProject = (projectKey) => hasProjectPermission(projectKey, 'BROWSE_PROJECTS');

export async function getApprovals(issueKey) {
  try {
    return (await jira('GET', route`/rest/servicedeskapi/request/${issueKey}/approval`))?.values || [];
  } catch {
    return [];
  }
}
