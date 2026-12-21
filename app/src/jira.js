// Thin wrapper over the Jira and Jira Service Management REST APIs.
import { asApp, asUser as asUserApi, route } from '@forge/api';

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

export async function canBrowseProject(projectKey) {
  try {
    const r = await jira('GET', route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=BROWSE_PROJECTS`, undefined, { asUser: true });
    return Boolean(r?.permissions?.BROWSE_PROJECTS?.havePermission);
  } catch {
    return false;
  }
}

export async function getApprovals(issueKey) {
  try {
    return (await jira('GET', route`/rest/servicedeskapi/request/${issueKey}/approval`))?.values || [];
  } catch {
    return [];
  }
}
