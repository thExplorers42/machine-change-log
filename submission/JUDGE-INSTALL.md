# Machine Change Log: install and try it (about 15 minutes)

Machine Change Log compares every robot backup with the configuration that was signed off, and turns each
difference into a Jira Service Management record that a person decides on. You don't need a robot: the app carries
a sample cell made from two real UR5e robots' files, and three sample backups that play out a night-shift change.

## What you need
- A Jira Cloud site with **Jira Service Management**, and **Rovo** for the agent. We tested on a Forge demo site
  (`forge site provision`), which has Jira, Jira Service Management and Rovo. A free Cloud developer site has no
  Rovo: everything except the agent works there.
- **Site admin** rights. Setup creates a service project and its workflow, and enabling MCP tools is an admin setting.
- For the MCP part: an MCP client, for example Claude Code, Claude Desktop, Cursor or MCP Inspector.

## 1. Install
1. Open the install link: [Install Machine Change Log (production)](https://developer.atlassian.com/console/install/9c4d3b00-b07c-45c7-ae09-b188f42527d3?signature=AYABeHempzzr4T3Oa%2FkH9g8qm0kAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbQzG9DF%2F3Ya3AX7mdMYLAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNidTCPqmDly%2FKf8QQIBEIA7A8HYzGWNo91AIL%2B6yNKQDmEn39e%2FM2L0OBOLfvjBq3eAK0RErNtusGMy%2BtkGfcOEavQ8yK2M8zw%2BU%2FcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGHaswS6aFuT9yX9AL%2BbFxjAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMJAJ%2FBH9UhwCGPf6bAgEQgDue9VNCLKZz0pMVSaGyMy4LCyejgbcY8tufPNSrm%2B0lAN6yIYImWrKMLePvJ60g1ykAiuywHwoFx4ZYFgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAaCjmsJo3lc7rjMQXiwwTL4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyN5vgskpvQtGs8SrQCARCAO6GtNKRUo5MMuNGcSc720pbh0%2Bj1ANeb7w2e8XOIZ74vzscOI%2BXH%2F2xwYtCqblvLPmbCp96Mw9vc8E8UAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEKYsedkneepGPVc67LwtVT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK%2BRJJWj0baTa5UVrm1fxNCON93eLa2nafg3Z7EyV3e8P4BKGQRjiX9ZNbPw7KkM%2BBz16uxrp2uNeRldrS0%2BseGsyE%3D&product=jira).
2. Choose your site and approve the permissions. In plain words: the app opens and updates Jira work items and
   service requests (the change records and their attachments), creates its project, request type and workflow at
   setup, and keeps each robot's signed-off configuration in the app's own Forge storage. It calls nothing outside
   Atlassian.

## 2. Set up (about 30 seconds)
1. In Jira, open **Settings (⚙) › Marketplace apps**, then choose **Machine Change Log** in the sidebar's **Apps**
   list. (The app's **Get started** link opens the same page.)
2. Click **Set up Machine Change Log**. Keep the project key **MCL**, or choose another if your site already uses it.
   Setup creates:
   - the service project **Machine changes**, with the request type **Machine change**;
   - a workflow with the statuses *Under review*, *Waiting for approval*, *Restore required*, *Accepted into
     baseline* and *Restored*, Jira Service Management's approval step on *Waiting for approval*, and a validator
     that blocks *Accepted into baseline* without a recorded reason;
   - the **backup address** with its token, for the plant's backup script.

   You become the safety approver. Change it under **Sign-off**.
3. Under **Sample cell**, click **Add sample cell**. This adds **Robot A** (Cell 1, bearing plate assembly) and
   **Robot B** (Cell 2, pulley assembly). Each robot's first backup becomes its signed-off configuration.

The record keys below are the ones a fresh site gets (MCL-1, MCL-2, MCL-3). If you chose another project key, yours
start with it.

## 3. The journey (about 5 minutes)
1. **Machines.** Open the **Machine changes** project and choose **Machines** in its sidebar. Both robots say
   **Matches sign-off**.
2. **The night shift.** Back on the settings page, click **Send sample backup 1 of 3**. This is Robot B's nightly
   backup after someone changed it at the pendant. Within about 10 seconds, two records open:
   - **MCL-1** "Robot B: safety configuration differs from sign-off", status **Waiting for approval**, priority
     **High**;
   - **MCL-2** "Robot B: program pulley_v3 changed", status **Under review**, priority **Medium**.

   The Machines page now says "1 of 2 machines differs from its signed-off configuration. 1 needs safety
   sign-off." Click **Robot B** to see each difference on the **Differences now** tab, and the **Timeline**.
3. **The safety record.** Open **MCL-1**. The description lists the six differences: four emergency-stop and
   reduced-mode inputs are no longer assigned, and the reduced-mode tool speed limit rose from 0.25 to 0.75 m/s,
   which changed the safety checksum. The **Machine change** panel says what happens next, and **Why it matters**
   gives the rule and its published source for each kind of change. The found installation file is attached.
4. **Rovo drafts the review note.** In the panel, click **Ask Rovo to draft a review note**. Rovo chat opens with
   the agent **Machine Change Reviewer** and the record already named, and drafts a note in about 20 seconds: what
   changed, why it matters, who decides, questions to ask the person who made the change, and the evidence. Reply
   `Post it`. Rovo shows its own confirmation card; after you confirm, the note is an internal comment on MCL-1,
   written as you.
5. **Decline.** In the approval panel at the top right, click **Decline**. MCL-1 moves to **Restore required**,
   and the signed-off installation file is attached as the restore kit.
6. **The program change.** Open **MCL-2**: three moves in pulley_v3 now run faster than signed off. First try
   **Accept into baseline** from the status menu (**Under review ▾**): Jira refuses with a **Transition failed**
   message, "Record why this change is acceptable in the Machine change panel first. …". Then, in the panel, write a
   reason (for example `Faster pulley moves trialled on day shift; cycle time OK, no collisions.`) and click
   **Accept into baseline**. A comment records who accepted it and why, and the program is now part of the
   signed-off configuration.
7. **The machine proves the restore.** Click **Send sample backup 2 of 3**: the technician put Robot B's
   installation back. Within about 10 seconds, MCL-1 closes as **Restored** ("A later backup showed the machine
   back at its signed-off configuration."), and the Machines page says "Both machines match their signed-off
   configuration." Nobody ticked a box.
8. **An approved change.** Click **Send sample backup 3 of 3**: Robot A got a lighter gripper (payload 1.27 kg to
   1 kg, a new centre of gravity) and a two-channel safeguard stop reset input. **MCL-3** opens and waits for
   approval. **Approve** it, in Jira or in the customer portal (the record's **View request in portal** link shows
   the approver the same Approve and Decline). Robot A's signed-off configuration moves forward: on the Machines
   page, Robot A's **Safety configuration history** shows both versions and who approved the change.

Robot B's **Timeline** now tells the whole story: signed off, the night backup, both records opened, the decline,
the accepted program change, and the restore.

## 4. The Rovo agent: Machine Change Reviewer
Open Rovo chat, choose **Machine Change Reviewer**, and try:
- `Which machines differ from their signed-off configuration?` (uses list-machines)
- `What changed on Robot B since sign-off?` (get-machine-status)
- `Show the safety configuration history of Robot A.` (get-safety-history)
- `Which records were declined this month?` (search-changes)
- On a record: `Draft a review note for this change record.` (get-change-record, then add-review-note only after
  you confirm)

The agent never approves, declines, accepts or calls a safety change acceptable. It answers with what you can see in
Jira: every action checks your access to the Machine changes project.

## 5. The MCP tools: for the integrator's own AI client
1. **Enable the tools (admin, once per site).** Go to admin.atlassian.com, then **Apps › Sites ›** your site
   **› Connected apps › Machine Change Log › View app details**. Under **Tools**, "Expose tools to MCP-compatible
   apps", choose **Enable tools**, then **Enable**. The tools are off by default on each site.
2. **Connect a client** to `https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3`. For example, in
   Claude Code:
   ```bash
   claude mcp add --transport http machine-change-log https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3
   ```
   Then run `/mcp`, sign in with your Atlassian account and choose your site. The tools answer with your own access.
3. **Ask:**
   - `Which machines differ from their signed-off configuration?` (list-machines)
   - `Before the service visit: is Robot B as we left it at handover?` (get-machine-status)
   - `Who approved the payload change on Robot A?` (get-safety-history)
   - `Show me change record MCL-1.` (get-change-record)
   - `Which records were declined in the last 30 days?` (search-changes)

The five tools only read. Decisions stay in Jira, with the people at the plant. A ready-made skill for outside agents
is in [`mcp-skill/SKILL.md`](../mcp-skill/SKILL.md) (MIT).

## 6. Send a real backup (optional)
On the settings page, **Backup address** shows the address, a token, and a ready-made line for Linux and macOS and
one for Windows PowerShell:

```sh
tar -czf - -C /path/to/robot/programs . | base64 | \
  curl -sS -X POST -H "X-MCL-Token: <token>" --data-binary @- \
  "<backup address>?name=backup.tar.gz"
```

The reply is one plain line, for example "Received. The machine matches its signed-off configuration." Any Universal
Robots e-Series backup works (a `/programs` folder with `.urp` and `.installation` files, for example one saved from
URSim). The robot is recognised by the serial number inside its files; a new robot's first backup becomes its
signed-off configuration. You can also click **Upload a backup** on the Machines page.

## Clean up
Uninstalling takes away what the app stored: the machines, their signed-off configurations and history, and the
token. (Forge keeps an uninstalled app's storage for 28 days so the installation can be recovered, then deletes it.)
The **Machine changes** project and its records stay in Jira; delete the project if you don't need it.

## Troubleshooting
| You see | Do |
|---|---|
| No **Machine change** panel on a record | The panel shows only on records the app opened. If it is collapsed, click the **Machine change** button under the summary. |
| A new record is not in the queue yet | Jira's search can list new work items 10 to 50 seconds after they exist. The Machines page links to the record straight away. |
| The backup reply says "Not accepted: missing or wrong token" | Copy the command again from **Backup address**. **Create a new token** stops the old one. |
| The backup reply says "Not accepted: Machine Change Log is not set up yet" | Run step 2 first. |
| The MCP client lists no Machine Change Log tools | Step 5.1: the tools are off by default on each site. |
| A tool or the agent says "You do not have access to the Machine Change Log service project on this site." | Sign in with an account that can browse the Machine changes project. |
| No Rovo on the site | Free Cloud developer sites have no Rovo. Use a Forge demo site, or skip step 4. |
| Records show "Time to first response" and "Time to resolution" | Jira Service Management gives every new service project these two SLAs. Machine Change Log does not use them; change or remove them in the project's **Project settings › SLAs**. |
| A robot says **Backup overdue** | Real robots are flagged when no backup arrived for the time set under **Sign-off** (2 days by default). The sample robots are never flagged: they only get the backups you send. |

Machine Change Log keeps the record of what changed and who decided. It does not judge whether a change is safe,
and it does not claim compliance with any regulation.
