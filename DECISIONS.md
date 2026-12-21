# DECISIONS.md

Each decision: what, why, what it costs. Newest last.

1. **Persona: the plant's controls engineer after SAT handover** (not the integrator). The plant owns the machine,
   carries the Machinery Regulation duty after a substantial modification, and already runs Jira/JSM in the cases we
   found. Integrators join as portal customers or through MCP, without licences.
2. **Detected, not declared.** Records are opened from the backups plants already take, not from a form. People only
   answer why and whether it is acceptable. This is the innovation; the UI stays standard Jira.
3. **Deterministic rules decide safety, AI only drafts paperwork.** Practitioners distrust AI on safety; a rule with a
   source is auditable. No Forge LLM (billed, and not needed). Rovo writes notes and answers questions.
4. **Universal Robots first, real files only.** The O2AC dataset (MIT) gives two real UR5e robots, 136 program
   versions and 6 installation files with real safety-checksum changes. Generic text adapters are P2.
5. **Intake by web trigger plus portal attachment.** One `curl` line in the existing backup script, or a portal
   request with an attachment. Bitbucket is off the critical path (token has no Bitbucket scopes; most plants keep
   backups on a file share).
6. **Own company-managed workflow with native JSM approvals** configured by status properties. Approve/decline by
   email or portal comes for free, and approvers need no agent licence.
7. **Jira status is the single source of truth for decisions.** The app reacts to status changes, so a board drag, an
   email approval and the panel button all behave the same.
8. **At most one open safety record and one open program record per machine.** Further drift updates the open record.
   Avoids record floods from repeated nightly backups.
9. **Storage: Forge KVS + custom entities, content-addressed by SHA-256.** Parsed models are small JSON; raw files are
   kept (compressed, chunked) for the restore kit and are also attached to records as evidence.
10. **Synthetic parts of the demo are labelled** (plant, cell names, arrival order and times, which installation
    is "default" for robot B, integrator name). File contents are real and unedited.
11. **Teamwork Graph and Confluence not used.** Neither is needed for the journey; adding them would be a bolt-on.
12. **Product name "Machine Change Log"**, agent "Machine Change Reviewer", MCP server `machine-change-log`: distinct
    on the shared site and searchable on the Marketplace.
13. **UI Kit only** (no Custom UI) for consistency with Atlassian design and less surface to test.

## Build decisions (2026-12-21)

14. **Approvals use `approvalConfiguration` on the workflow status**, not status properties. The workflows API rejects
    the old `approval.*` properties (deprecated, CHANGE-1656). This replaces "configured by status properties" in 6.
    Verified on the site: the approval is created when a record enters "Waiting for approval"; approve or decline
    moves it on its own.
15. **No portal attachment intake.** Request types created by the API get only a Summary field, with no attachment
    field and no update API. Backups arrive through the backup address (web trigger) or the upload on the Machines
    page. This replaces 5.
16. **Web trigger with static responses and our own token.** Static outputs keep the app eligible for Runs on
    Atlassian. The token is a header (`X-MCL-Token`), compared in constant time. HMAC-signed web triggers exist, but a
    plant's backup script can send a header with one curl line and cannot easily sign requests.
17. **Forge KVS only.** Parsed models, files (base64) and records are stored as JSON, in chunks when large. Files are
    small (KB), so Object Store and custom entities were not needed. This replaces 9.
18. **One queue with a per-machine concurrency key (limit 1).** Backups from one machine are compared in arrival order,
    never in parallel. The consumer is idempotent (it remembers the last 30 processed backups), because delivery is
    at least once.
19. **Setup is additive.** It reuses global statuses and the "Machine change" issue type by name, or creates them. The
    workflow, workflow scheme and issue type scheme belong to the project it creates. It never edits objects that
    already exist, and it resumes where it stopped if a step fails.
20. **The status trigger filters on the record's issue property** (`event.runtime.issue.properties['mcl-record']
    .machineId`, a Preview feature) and puts the machine id in the payload. Filtering on labels failed live: the
    expression errors when an issue has no labels.
21. **A development test harness**, a web trigger that does nothing unless the `MCL_HARNESS_KEY` environment variable
    is set (only in the development environment). It runs the admin-page steps for `scripts/e2e.sh`, because no browser
    signed in to the site is available. Results go to the function log only.
22. **Decisions are recorded in the record itself.** "Accept into baseline" needs a reason in the `mcl-decision` issue
    property, enforced by a Forge workflow validator. This works from the panel, a board drag or the REST API. Safety
    records can only be accepted through the approval.
23. **Sample story: Robot A's installation pair runs in reverse** (free_default → wrs2020.10), so the demo has one
    safety change an engineer would approve: lighter payload plus an added safeguard reset input. See DATA.md.
24. **Setup reuses a project only if this app set it up before** (it carries the `mcl-project` property), for example
    after an uninstall and reinstall. Any other project with the chosen key is left alone and setup asks for another
    key. If the project name "Machine changes" is taken, the new project is called "Machine changes (KEY)". Both cases
    were found by the fresh-install test (2026-12-21).
25. **Gzip is read with Node's zlib, capped at 40 MB unpacked.** fflate's gunzip trusts the size in the last 4 bytes of
    the file. tar on macOS pads its output with zeros when it writes to a pipe, so the documented one-line command
    (`tar -czf - … | base64 | curl …`) arrived as an empty archive. zlib reads the stream itself, and the cap also
    stops gzip bombs. Both are covered by tests.
26. **Rule texts are quoted from the sources, not paraphrased beyond them.** EVIDENCE.md lists each rule with its
    section, page and quote. Two texts were narrowed to what the handbook says (motion speed, features).
27. **Screenshots without a signed-in browser.** `scripts/shoot-ui.sh` draws every screen from captured resolver output
    with Atlaskit components. `scripts/shoot-ui.sh live` uses the agent browser's profile once it is signed in; it
    copies the profile if the browser is open, so it never disturbs another session. Real names, the site address
    and backup addresses are masked in both.
28. **Real-host UI check in the signed-in Safari window (2026-12-21) changed five things.** The local renderer had
    hidden them:
    - Jira already prints the module title on the Machines page and the admin page, so the app's own headings
      ("Machines", "Machine Change Log") are gone; the first line on the Machines page is the summary sentence.
    - UI Kit's `Button` has no link style (`appearance="link"` falls back to a grey button), so machine names are a
      `Pressable` with link-coloured text, and "back" is a subtle button with an arrow icon.
    - The admin page was only reachable from Manage apps (Configure and Get started pages never show in the sidebar).
      A second `jira:adminPage` entry with the same screen puts it under Jira settings → Apps, which is also what the
      "not set up" message tells people.
    - New projects use the blank service project template (`company-managed-blank-service-project`). The facilities
      template added a "Questions for facilities" queue and work types such as "Request a move", and JSM has no API
      to remove queues. The blank template gives All open, Assigned to me, Unassigned and Resolved.
    - The machines page stays a `jira:projectPage`, not a JSM queue page: queue pages cannot have display
      conditions, so they show in every service project on the site (four other apps' pages show up in MCL2 that way).
29. **New records show the "Machine change" panel without a click.** Jira shows an app's issue panel only after
    someone adds it from the toolbar. Adding it by hand on the demo site wrote two issue properties
    (`ari:cloud:ecosystem::extension/<app>/<env>/static/change-panel` = `[{id, added, collapsed:false}]` and
    `issue.content.panel.customised.flag`); the app now writes the same two when it opens a record. This is observed
    behaviour, not a documented API: if Jira ignores the properties, the panel is still one click away and the
    description carries the full record.
30. **The record panel leads with where the record stands; the description holds what was found.** The panel sits
    below the description and attachments, so its old verdict box repeated the description. It now opens with the
    live state (Decision needed, Waiting for safety sign-off, Restore required, Accepted, Restored), then the
    differences with their sources. The description's verdict is one short sentence; the table follows it.
31. **Review notes keep their shape in Jira.** Rovo writes its draft in Markdown (bold labels, lists). The
    `add-review-note` action converts that small subset (paragraphs with line breaks, `**labels**`, `-` and `1.` lists,
    `#` headings, inline code, rules) to ADF, so the internal comment reads the way the person confirmed it in Rovo.
    Single `*` and `_` are left alone, so names such as `free_default` survive. Found in the first real Rovo run.
32. **Agent filters never answer "none" by mistake.** An MCP call with `state: needs-review` returned no machines while
    Robot B was waiting for safety sign-off. `needs-review` now includes `needs-signoff`, labels such as "Needs safety
    sign-off" are accepted, and an unknown state or event type lists everything with a note. For this app an empty
    list means "nothing needs attention", so a wrong empty list is the worst possible answer.
33. **Action log lines name the calling module and whether a Rovo agent was in context**, never inputs or people.
    Rovo calls carry `agentId` and `accountId`; MCP calls carry only `cloudId`, `moduleKey` and `userAccess`. That is
    how `proof/` tells the two apart.
34. **The Machines table has five columns.** At 1024 px with the Jira sidebar open, seven columns wrapped machine
    names and truncated the Sample tag. Model and serial now sit under the machine name, the sign-off date under the
    checksum, and a differing checksum reads "found 2748684593" on one line. Checked in the real host at 1440, 1024
    and 800 px (2026-12-21).
35. **Timing claims come from the app's own logs.** The backup consumer logs when it starts comparing a backup, when
    each record is open and when it is done. Across four runs the reply took about 2 s and both records existed about
    8 s after the backup was sent; the first run after a quiet spell took longer (cold start). Records sometimes
    appeared in Jira search 10 to 50 s later than they existed, so scripts poll records by key, and the text says
    "about 8 seconds" only for the records themselves (`proof/timing.txt`).
36. **Gallery images are taken from the live site in the film's order, masked in the page and cropped.**
    `scripts/gallery.sh` resets the project, sends the night backup through the real backup address, and holds the
    shared browser only for three short runs, with the decline, the accepted program change and the restore backup
    in between. `scripts/live/mask.js` blurs the account's name, replaces the backup address and site host with
    placeholders, and hides the development "DEV" badges (production shows none) and Jira's floating Rovo button.
    `scripts/gallery-crop.py` cuts off Jira's top bar and sidebar, which list other apps on the shared site. The
    first batch showed the real web trigger address in two settings shots, because the mask only knew the older
    `atlassian-dev.net` host; the mask now covers `*.webtrigger.atlassian.app`, those captures were deleted, and no
    committed file ever held the address (checked with `git grep`).
37. **Production is deployed and stays clean.** Judges install production (2.0.0, eligible for Runs on Atlassian).
    It has no environment variables, so the development test harness is inert there, and nothing in the code depends
    on the environment.
38. **The judge guide follows the film's order.** The program change is accepted before the restore backup, so the
    restore backup answers "matches", MCL-1 closes as Restored and the Machines page says "Both machines match their
    signed-off configuration", exactly as in the video. The README keeps the shorter order that the e2e test runs.
