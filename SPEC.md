# SPEC.md: Machine Change Log

**One line:** every robot backup the plant already takes is compared with the configuration that was signed off at
handover; any difference becomes a Jira Service Management record with the right sign-off step, and a declined change
closes itself when a later backup proves the machine was put back.

**Product names (distinct on the shared site):** app "Machine Change Log", Rovo agent "Machine Change Reviewer",
Rovo skill "Review a machine change", MCP server `machine-change-log`. Site footprint uses the MCL prefix only.

**Status:** this is the plan the app was built from. Items marked *(not built)* were dropped; what shipped is in
README.md, and why in DECISIONS.md.

## 1. Golden journey (what the demo and a judge's fresh install both run)

Cast: Priya, plant controls engineer (agent licence). Tomasz, safety engineer (approver; may be a portal customer).
Night technician (no Jira at all). Integrator (portal customer). Names are illustrative.

1. **Setup (once, 1 minute).** Jira admin opens Apps → Machine Change Log → Set up. One button creates the service
   project "Machine changes" (key MCL by default), its workflow with an approval step, request types and the robot
   registry; adds the admin as the default safety approver; shows the backup address (web trigger URL + token) and a
   one-line `curl` for the existing backup script. Optional: "Add sample cell" registers two UR5e robots from the
   public O2AC dataset with their signed-off configuration.
2. **Baseline.** First backup of a machine (or "Add sample cell") becomes the signed-off configuration, recorded
   with who, when, safety checksum and controller software version. No record is opened for a first backup.
3. **02:14, night.** The technician changes things at the teach pendant (emergency-stop inputs unassigned, reduced
   speed raised, a pick program sped up). Nothing is written down.
4. **03:00, scheduled backup.** The existing backup script sends the files (one `curl` line). The app answers in the
   same call: "Robot B (UR5e 20205500607): safety configuration differs from sign-off; 1 program changed."
   It opens two records in the MCL queue:
   - **Safety record** (red): "Robot B: safety configuration changed since sign-off". Emergency-stop input A/B:
     configurable input 0/1 → not assigned; reduced-mode TCP speed limit 0.25 → 0.75 m/s; safety checksum
     4170629268 → 2748684593. Status "Waiting for approval", approver Tomasz (native JSM approval).
   - **Program record** (amber): "Robot B: program pulley_v3 changed". Three linear moves 600/600/250 → 800 mm/s.
     Status "Under review", assigned to the cell owner.
5. **08:00, morning.** Priya opens the queue. Each record shows (issue panel): the verdict sentence, each difference as
   "setting: before → after", why it matters, where it came from (file and key), and the rule's source. "Ask Rovo"
   drafts the review note from facts the app supplies.
6. **Decisions (native).**
   - Tomasz declines the safety change in JSM (in Jira or in the customer portal). Status → "Restore required"; the record now
     carries the restore kit (the signed-off installation file attached) and the cell shows "Restore required".
   - Priya accepts the program change with a reason ("cycle-time trial approved by production"). A workflow validator
     refuses "Accept into baseline" without a reason. The program's signed-off version moves forward and the decision
     joins the trace log.
7. **Next backup.** The robot is put back. The next backup matches the signed-off safety configuration; the app comments
   "Restore verified: safety checksum matches sign-off again (4170629268)" and moves the record to "Restored". The
   project page shows "All machines match their signed-off configuration".
8. **Robot A, a legitimate change.** A new gripper changes payload 1.0 → 1.27 kg and centre of gravity. Safety record →
   Tomasz approves → status "Accepted into baseline" → signed-off configuration updated; the safety history shows
   both versions with dates and approvers (5-year trace log).
9. **Anyone asks.** In Rovo chat: "What changed on Robot B since sign-off and who approved it?" The agent answers from
   the app's actions. The integrator's own AI client asks the same through MCP.

## 2. Screens

| Screen | Module | Content | States |
|---|---|---|---|
| Machines | `jira:projectPage` (MCL only) | Sentence summary; table: machine, cell, model and serial, signed-off (date, by), safety checksum, last backup (age), state lozenge (Matches sign-off / Needs review / Restore required / Backup overdue / No backup yet), open records. Row → machine detail: timeline of backups and decisions; safety configuration history; "Download signed-off files". | empty (no machines: points to setup and the curl line), loading, error with retry |
| Machine change | `jira:issuePanel` (MCL only, our records) | Verdict line; changes grouped as Safety / Behaviour / Information; each line before → after, why it matters, source (file, key, rule id); signed-off and found files; decision area (reason field + Accept into baseline / Request restore / Send for safety sign-off, matching the workflow state); "Ask Rovo to draft a review note". | no-change, processing, record closed (read-only), app record missing |
| Portal view *(not built)* | `jiraServiceManagement:portalRequestDetailPanel` | Same comparison, read-only, for portal customers (integrator, approver without licence). | as above |
| Settings | `jira:adminPage` | 1 Set up project and workflow (create or adopt), 2 Approvers and backup schedule, 3 Backup address (URL, token rotate, curl and PowerShell lines). Sample data: add sample cell, send next sample backup (scripted night), reset sample data. Health: last ingest, errors. | not set up, set up, partial (each step shows what failed and a retry) |

## 3. Atlassian pieces

**Native (configured by the app's setup, nothing manual):**
- JSM service project (company-managed) MCL with request types: "Machine change" (app-raised), "Submit a robot
  backup" (portal, attachment; *not built*, DECISIONS 15). Queue: the template's default "All open" plus labels `mcl-safety`, `mcl-behaviour`.
- Workflow "MCL machine change": Under review → (Send for safety sign-off) → Waiting for approval → approved:
  Accepted into baseline / declined: Restore required → (app, after a verifying backup) Restored. Also Under review →
  Accept into baseline (validator: reason recorded; safety records must go through approval) and → Request restore.
  Approval step via JSM status properties (`approval.active`, `approval.field.id`, transitions approved/rejected).
- Native approvals (approve or decline in Jira or in the customer portal), notifications, audit history. The two
  default SLAs JSM adds to every service project are not used (the setup banner says so; DECISIONS 42).
- Jira attachments as evidence (found files and signed-off files) and entity properties for the app's data.
- Assets (P1): object schema "Machine Change Log" with object type Robot; the app keeps attributes current.

**Forge modules:** `webtrigger` (backup intake, token), `consumer` + queue (processing), `trigger`
(`avi:jira:updated:issue` for status changes; `avi:jira:created:issue` for portal backups, *not built*), `scheduledTrigger`
(daily: backup overdue), `jira:projectPage`, `jira:issuePanel`, `jiraServiceManagement:portalRequestDetailPanel` (*not built*),
`jira:adminPage`, `jira:workflowValidator`, `rovo:agent`, `action` × 6, `rovo:skill`, `rovo:mcp`. UI Kit throughout.
Storage: Forge KVS + custom entities. No external egress. No Forge LLM.

**Rovo agent "Machine Change Reviewer" actions:** `list-machines`, `get-machine-status` (drift vs sign-off),
`get-change-record`, `get-safety-history`, `search-changes` (all GET) and `add-review-note` (CREATE, posts an internal
comment after the user confirms). **MCP:** the five GET actions. **Skill** "Review a machine change": the review
procedure and note format; usable by any Rovo agent. **Open-source `SKILL.md`** for third-party agents using MCP.

## 4. Engine (deterministic, unit-tested on real files)

- **Intake:** a zip, a tar(.gz), or single files (`.urp`, `.oldN` ignored for comparison but kept, `.installation`,
  `.script`, `.txt`, `.variables`), max 4 MB. Files are content-hashed (SHA-256).
- **Machine resolution:** `?machine=<id>` or the controller serial inside `.urp` files; a serial that does not match
  the registered machine is refused with a readable error.
- **Parsers:** `.installation` → safety INI (sections and keys), safety checksum, payload (mass, CoG), TCP, safe home,
  software version. `.urp` → program tree (moves, waypoints with joint angles, speeds, accelerations, structure).
  Other files → hash only ("file changed").
- **Comparison:** last-seen snapshot → new events; signed-off baseline → drift. Program trees aligned structurally
  (LCS over node paths), so replaced moves, renamed waypoints and raised speeds are reported as what they are.
- **Classification (rules table with source per rule):** Safety (safety settings, safety I/O, checksum, payload, TCP,
  safe home, controller software version) → approval required. Behaviour (speed or acceleration up, waypoint moved,
  motion added or removed, program logic) → owner review. Information (names, metadata, format-only keys when the
  safety checksum is unchanged) → logged, accepted automatically.
- **Records:** at most one safety record and one program record per machine open at a time; new drift updates the
  open record (comment) instead of opening a duplicate.
- **Restore verification:** a later backup equal to the signed-off state closes "Restore required" records and
  resolves open "Under review" records whose differences disappeared.

## 5. Security and limits

Web trigger: per-site random token (rotatable) in header or query; size cap; type sniffing; no secrets in responses.
Async processing (queue) with a per-machine lock; idempotent per backup hash. Display conditions limit panels to the
MCL project. All writes asApp except user decisions (asUser, so Jira history shows the person). Data stays in Atlassian.

## 6. Scope

- **P0:** engine + tests; web trigger intake; JSM project/workflow/approval/request-type setup; records with panel;
  decisions via workflow; restore verification; Machines page; admin setup with sample cell and scripted sample backups;
  Rovo agent + actions + skill; rovo:mcp; validator.
- **P1:** backup-overdue check (built). Not built: portal backup submission, portal panel, Assets registry, safety
  history export (CSV).
- **P2:** generic text-config adapter (PLC exports as text); planned-change matching (link a planned change request so
  matching drift is pre-approved).

## 7. Not built (and why)

- No robot connectivity, OPC UA, or agents on the shop floor: plants already take backups; we read those.
- No backup tool, no program editor, no AI that edits robot code.
- No AI safety judgement: rules with sources decide the category; AI only drafts paperwork.
- No compliance claim: the app helps produce evidence for Machinery Regulation 2023/1230 Annex III 1.1.9 / 1.2.1(f).
- No other robot brands in P0 (UR only, real files); P2 text adapter for others.
- No Bitbucket dependency, Confluence pages or Teamwork Graph connector (not needed for the journey).

## 8. Spike first (riskiest native pieces)

1. Create a workflow with approval status properties and a Forge validator through the REST API; assign it to MCL.
2. Create request types and raise requests as the app with the right request type; approvers as portal customers.
3. Attach files from Forge; read portal attachments in a trigger.
4. Web trigger with binary or base64 body; response text in a terminal.
