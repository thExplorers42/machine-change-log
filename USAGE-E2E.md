# Machine Change Log: end-to-end usage

**Who and what for.** The plant's controls engineer, who owns robot cells after handover, and the safety engineer who
signs off safety changes. Every robot backup the plant already takes is compared with the signed-off configuration;
each difference becomes a Jira Service Management record that a person decides on.

How this guide was checked: on the **production** install (version 2.3.0) on the shared demo site, 21 December 2026.
"Checked on production" means the step was done in the real Jira UI, through the backup address or through MCP on that
install. Screenshots are from production on the same day (names blurred). Steps marked **Not re-checked on
production** are described from the code and were not walked there in this pass.

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 250}}}%%
flowchart TD
    change["Night shift changes a robot at the teach pendant. Nothing is written down"]
    backup["The nightly backup script also sends the robot files to Machine Change Log"]
    compare["Machine Change Log compares them with the configuration signed off at handover"]
    record["It opens a record in Jira Service Management: each difference, why it matters, who decides"]
    safety["Safety change: the safety engineer approves or declines"]
    program["Program change: the cell owner accepts it with a reason"]
    restore["Declined: the next backup proves the robot was put back and closes the record"]
    baseline["The signed-off configuration and the safety history move forward"]
    change --> backup --> compare --> record
    record --> safety
    record --> program
    safety -- "declined" --> restore
    safety -- "approved" --> baseline
    program -- "accepted" --> baseline
```

## 1. Install

- **Judge path:** the production install link, [Install Machine Change Log (production)](https://developer.atlassian.com/console/install/9c4d3b00-b07c-45c7-ae09-b188f42527d3?signature=AYABeHempzzr4T3Oa%2FkH9g8qm0kAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbQzG9DF%2F3Ya3AX7mdMYLAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNidTCPqmDly%2FKf8QQIBEIA7A8HYzGWNo91AIL%2B6yNKQDmEn39e%2FM2L0OBOLfvjBq3eAK0RErNtusGMy%2BtkGfcOEavQ8yK2M8zw%2BU%2FcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGHaswS6aFuT9yX9AL%2BbFxjAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMJAJ%2FBH9UhwCGPf6bAgEQgDue9VNCLKZz0pMVSaGyMy4LCyejgbcY8tufPNSrm%2B0lAN6yIYImWrKMLePvJ60g1ykAiuywHwoFx4ZYFgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAaCjmsJo3lc7rjMQXiwwTL4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyN5vgskpvQtGs8SrQCARCAO6GtNKRUo5MMuNGcSc720pbh0%2Bj1ANeb7w2e8XOIZ74vzscOI%2BXH%2F2xwYtCqblvLPmbCp96Mw9vc8E8UAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEKYsedkneepGPVc67LwtVT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK%2BRJJWj0baTa5UVrm1fxNCON93eLa2nafg3Z7EyV3e8P4BKGQRjiX9ZNbPw7KkM%2BBz16uxrp2uNeRldrS0%2BseGsyE%3D&product=jira).
  Or install from source:
  ```sh
  git clone https://github.com/thexplorers42/machine-change-log && cd machine-change-log/app
  npm install && forge register && forge deploy -e production
  forge install -e production --product jira --site <your-site>.atlassian.net
  ```
- **Site needs:** Jira Cloud with **Jira Service Management**, and **Rovo** for the agent (a Forge demo site from
  `forge site provision` has all three; a free developer site has no Rovo, and everything except the agent works).
  Site admin rights: setup creates a project and a workflow.
- **First-run setup the app does** (one button, about 30 s): the service project **Machine changes** (key `MCL`,
  changeable), request type **Machine change**, the statuses *Under review*, *Waiting for approval*, *Restore
  required*, *Accepted into baseline*, *Restored*, a workflow with JSM's approval step and a decision validator, the
  backup address and its token. The person who sets up becomes the safety approver; the overdue threshold starts at
  2 days. Jira does not let an app remove the template's *Emailed request* type, so it stays (seen in the production
  logs at every setup).
- **MCP tools, once per site (admin):** admin.atlassian.com → **Apps → Sites →** your site **→ Connected apps →
  Machine Change Log → View app details** → **Tools** ("Expose tools to MCP-compatible apps") → **Enable tools** →
  **Enable**. Off by default; a reinstall turns them off again. Checked on production: the five tools are listed.

## 2. Every screen, in the order you meet it

### Settings page (Jira admin)
**Settings (⚙) → Marketplace apps → Machine Change Log** (also the app's *Get started* page).

1. **Set up Machine Change Log.** Before setup the page shows only this card.

   ![The setup card before setup](submission/usage/01-setup-card.png)

2. After setup a banner links the project and the Machines page, and notes the two default JSM SLAs the app does not
   use. The page then has four sections. Checked on production: banner, SLA note and the sections *Backup address*,
   *Sign-off*, *Sample cell*, *Recent activity*.

   ![Settings after setup](submission/usage/02-set-up.png)

   - **Backup address:** the address, the token hidden as `X-MCL-Token: <token>` until **Show token**, **Create a
     new token** (stops the old one; **Not re-checked on production**), and ready-made Linux/macOS and Windows
     PowerShell lines. Screenshot: [submission/screens/13-backup-address.png](submission/screens/13-backup-address.png).
   - **Sign-off:** **Safety approvers** (people picker) and **Flag a machine when no backup arrived for** (1, 2, 3, 7
     or 14 days), then **Save** → "Saved." Checked on production.
   - **Sample cell:** **Add sample cell** adds Robot A (UR5e, serial 20205500180, Cell 1 · bearing plate assembly)
     and Robot B (UR5e, serial 20205500607, Cell 2 · pulley assembly), real files from the O2AC dataset (MIT).
     Message: "Robot A and Robot B were added. Their first backups are their signed-off configuration." Then **Send
     sample backup 1 of 3**, **2 of 3**, **3 of 3**, and **Remove sample cell**.

     ![Sample cell added](submission/usage/03-sample-cell.png)

   - **Recent activity:** When, Machine, What happened, Record (last 30 events). On production at the start state:
     two rows, "Sample data: this backup is the signed-off configuration." for Robot A and Robot B.

### The Machines page
**Machine changes** project sidebar → **Machines**. Checked on production at the start state: "Both machines match
their signed-off configuration.", Robot A checksum 2748684593 and Robot B checksum 4170629268, both *Matches
sign-off*, open records *None*. Click a robot for its detail: Robot, Cell, Signed off (when and by whom), Signed-off
safety checksum, Last backup, and the tabs **Differences now**, **Timeline**, **Safety configuration history**
(Robot B at the start: "The latest backup matches the signed-off configuration.").

![Machines page](submission/screens/01-machines.png)

**Upload a backup** (top right) opens "Upload a robot backup": a file (zip, tar.gz, .urp or .installation, up to
3 MB), a **Machine** choice (default "Identify by robot serial number"), then **Compare**. **Not re-checked on
production.**

### The night shift: sample backup 1 of 3
Settings → **Send sample backup 1 of 3**. Robot B's backup arrives with its emergency-stop and reduced-mode inputs
unassigned, the reduced-mode speed limit raised from 0.25 to 0.75 m/s (checksum 4170629268 → 2748684593), and three
moves in program pulley_v3 sped up to 800 mm/s. Two records open (checked on production earlier on 21 Dec; production
logs show "Opened MCL-1 (safety) in 3.2–3.9 s", "Opened MCL-2 (behaviour) in 2.2–2.4 s", each backup done 6.9–9.2 s
after it arrived):

- **MCL-1** "Robot B: safety configuration differs from sign-off": priority High, straight to **Waiting for
  approval** with the configured approver. If no approver is set, it stays *Under review* with a comment saying so.
- **MCL-2** "Robot B: program pulley_v3 changed": priority Medium, **Under review**.

![Sample backup sent](submission/usage/04-sample-backup-sent.png)

The Machines page then says "1 of 2 machines differs from its signed-off configuration. 1 needs safety sign-off."

### A record and its Machine change panel
The description lists each difference ("setting: signed off → found"); the found files are attached. The **Machine
change** panel shows where the record stands (*Decision needed*, *Waiting for safety sign-off*, *Restore required*,
*Accepted into the signed-off configuration*, *Restored*), the differences, **Why it matters** (the rule and its
published source) and, while open, **Ask Rovo to draft a review note**.

| | |
|---|---|
| ![Safety record](submission/screens/03-safety-record.png) | ![Safety panel](submission/screens/04-safety-panel.png) |

On a record **Under review**, the panel's **Decision** box has a **Reason** field and **Accept into baseline**
(program records only, needs at least 5 characters), **Request restore** and **Send for safety sign-off**. Safety
records are accepted only through the approval. The panel's **Request restore** and **Send for safety sign-off** were
**not re-checked on production**; **Accept into baseline** was.

### Decide
- **Decline the safety record** (approval panel → **Decline**): MCL-1 → **Restore required**; the signed-off files
  are attached as the restore kit with a comment "Restore required. Put Robot B back…". Checked on production.

  ![Restore required](submission/screens/08-restore-required.png)

- **Accept the program change without a reason** from the status menu: Jira refuses with "Record why this change is
  acceptable in the Machine change panel first. Safety changes cannot be accepted here: use Send for safety
  sign-off." Checked on production.

  ![The validator refuses](submission/usage/07-validator-refusal.png)

- **Accept with a reason** in the panel (e.g. "Faster pulley moves trialled on day shift; cycle time OK, no
  collisions."): MCL-2 → **Accepted into baseline**, a comment records who and why, and the program becomes part of
  the signed-off configuration. Checked on production.

### The robot is put back: sample backup 2 of 3
Robot B's safety configuration is back at sign-off. MCL-1 closes itself as **Restored** ("A later backup showed the
machine back at its signed-off configuration."), and the Machines page says "Both machines match their signed-off
configuration." Checked on production.

![Restored](submission/screens/10-restored.png)

### An approved change: sample backup 3 of 3
Robot A gets a lighter gripper (payload 1.27 → 1 kg, new centre of gravity) and a two-channel safeguard stop reset
input (checksum 2748684593 → 1475618907). **MCL-3** waits for approval. Approve it in Jira or in the customer portal
(**View request in portal**). Checked on production in the portal.

![Approve in the customer portal](submission/usage/08-portal-approval.png)

Robot A's **Safety configuration history** then shows both versions and who approved the change; Robot B's
**Timeline** tells the whole story.

| | |
|---|---|
| ![Robot A safety history](submission/usage/09-robot-a-safety-history.png) | ![Robot B timeline](submission/screens/12-robot-b-timeline.png) |

### A real backup through the backup address
```sh
tar -czf - -C /path/to/robot/programs . | base64 | \
  curl -sS -X POST -H "X-MCL-Token: <token>" --data-binary @- "<backup address>?name=backup.tar.gz"
```
The reply is one line, for example "Received. The machine matches its signed-off configuration." Refusals, checked on
production (21 Dec, 16:32 UTC):

| Sent | Reply |
|---|---|
| no or wrong token | 401 "Not accepted: missing or wrong token. Copy the command from Machine Change Log settings in Jira." |
| GET | 405 "Use POST with the backup as the request body." |
| not base64 | 400 "Not accepted: the upload could not be read. Send a base64-encoded zip, tar.gz, .urp or .installation file." |
| no robot files | 422 "Not accepted: no Universal Robots program or installation files were found in the upload." |
| `machine=` unknown | 404 "Not accepted: no machine with that id. Leave out machine= to identify the robot by its serial number." |
| Robot B's files as `machine=robot-a` | 409 "Not accepted: these files were saved on a different robot than this machine. Nothing was recorded." |

## 3. The Rovo agent: Machine Change Reviewer
Open Rovo chat → choose **Machine Change Reviewer**. Answered on production (proof:
[proof/rovo-agent-production.txt](proof/rovo-agent-production.txt)):

- `Which machines differ from their signed-off configuration?`
- `Show the safety configuration history of Robot A.`
- On an open record, the panel's **Ask Rovo to draft a review note** opens Rovo with "Draft a review note for MCL-1."
  Reply `Yes, post it.`, then **Confirm selected** on Rovo's card. Checked on production.

Also offered as conversation starters, **not re-checked on production in this pass**: `What changed on Robot B since
sign-off?`, `Which records were declined this month?`.

![Rovo answering](submission/usage/05-rovo-question.png)

It reads through five actions (list-machines, get-machine-status, get-change-record, get-safety-history,
search-changes). It writes only one thing: **add-review-note** posts the note as an internal comment, as you, after
Rovo's own confirmation card (**Confirm selected**). It never approves, declines or accepts anything.

![Rovo's confirmation card](submission/usage/06-rovo-confirmation.png)

## 4. MCP
- **Endpoint:** `https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3`
  (`claude mcp add --transport http machine-change-log <endpoint>`, then `/mcp` to sign in).
- **Tools on production:** `list-machines` (state), `get-machine-status` (machine), `get-change-record` (issueKey),
  `get-safety-history` (machine), `search-changes` (days, machine, type). All read only.
- **Example, checked on production 21 Dec 16:55 UTC:** "Which machines differ from their signed-off configuration?"
  → `list-machines {}` answered Robot A *Matches sign-off* (checksum 2748684593) and Robot B *Matches sign-off*
  (4170629268), no open records: none differ. Earlier the same day, after the journey, `get-change-record
  {"issueKey":"MCL-2"}` returned the three pulley_v3 speed changes (600 → 800 mm/s and 250 → 800 mm/s):
  [proof/mcp-tools-production.txt](proof/mcp-tools-production.txt).

## 5. What happens without anyone clicking
- **Backup address** (web trigger): checks the token, compares at once for the reply, then queues the backup; the
  queue compares one machine at a time in arrival order.
- **Compare → records:** opens, updates ("The latest backup changed this record."), attaches found files, closes
  records as *Restored* when a later backup matches sign-off (also "Reverted before a decision" for a record still
  under review), and auto-accepts information-only changes (names, comments).
- **Status trigger** (Jira issue updated): reacts to decisions made in Jira's own UI (status menu, approval panel,
  customer portal, board): accepted → baseline moves; restore required → restore kit; approved → accepted. It is
  registered with **ignoreSelf**, so Jira does not send the app events for transitions the app itself made; the
  panel's buttons therefore hand their decision straight to the same handler (DECISIONS 41). The same status within
  10 minutes is handled once.
- **Workflow validator:** *Accept into baseline* needs a recorded reason and refuses safety records.
- **Daily scheduled trigger:** flags machines whose backups stopped arriving (threshold under Sign-off). Sample robots
  are never flagged.

## 6. Reset and demo data
- **Remove sample cell** (Settings): deletes Robot A and Robot B with their events and stored files, untracks their
  open records with an internal comment, and keeps every Jira record. Message: "Removed Robot A and Robot B. Change
  records in Jira are kept."

  ![Sample removed](submission/usage/10-sample-removed.png)

- **Back to the demo start** (the shared demo site): `MCL_SECRETS=<private dir> scripts/prod-reset.sh` removes the
  sample cell, deletes the MCL project, sets up again through the UI, adds the sample cell and removes the two default
  SLAs (about 5 minutes). After it: both machines match sign-off and the project has no records. Setting up again
  after the project was deleted keeps settings, the backup address and the token, and forgets machines and records.
- **Uninstall** removes the app's storage (kept 28 days by Forge for recovery); the project and records stay in Jira.

## 7. Limits and known gaps
- Universal Robots e-Series (PolyScope 5) only; the app reads backups, it does not connect to robots.
- The app does not use Forge LLM, so there is no shared LLM quota; Rovo's own limits apply to the agent.
- Times: the app's pages show UTC ("2026-12-21 14:58 UTC"); Jira and the portal show the viewer's local time.
- The queue usually compares within seconds; once on production it started 82–86 s after the backup arrived.
- Moving a program record to *Waiting for approval* from Jira's status menu does not fill the Approvers field (the
  panel's **Send for safety sign-off** does). **Not checked on production.**
- The panel appears by default through an undocumented issue property; if Jira stops reading it, the panel is one
  click away on the record's toolbar.
- Backups cannot come through the portal: API-created request types cannot carry an attachment field.

## 8. Troubleshooting
| Problem | Fix |
|---|---|
| No **Machine change** panel on a record | It shows only on records the app opened; if collapsed, click **Machine change** under the summary. |
| A new record is not in the queue yet | Jira search lists new items 10–50 s late; the Machines page links the record at once. |
| "Not accepted: missing or wrong token" | Copy the command again from **Backup address**; a new token stops the old one. |
| The MCP client lists no tools | Enable tools for the site (section 1); a reinstall turns them off. |
| "You do not have access to the Machine Change Log service project on this site." | Use an account that can browse the Machine changes project. |
