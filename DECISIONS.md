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
    placeholders, and hides Jira's floating Rovo button. (On the development install it also hid the "DEV" badges;
    the final gallery is from production, which has none: 47.)
    `scripts/gallery-crop.py` cuts off Jira's top bar and sidebar, which list other apps on the shared site. The
    first batch showed the real web trigger address in two settings shots, because the mask only knew the older
    `atlassian-dev.net` host; the mask now covers `*.webtrigger.atlassian.app`, those captures were deleted, and no
    committed file ever held the address (checked with `git grep`).
37. **Production is deployed and stays clean.** Judges install production (2.0.0, eligible for Runs on Atlassian).
    It has no environment variables, so the development test harness is inert there. (Corrected in 44: "nothing in
    the code depends on the environment" was wrong. Two keys are built from the environment at run time.)
38. **The judge guide follows the film's order.** The program change is accepted before the restore backup, so the
    restore backup answers "matches", MCL-1 closes as Restored and the Machines page says "Both machines match their
    signed-off configuration", exactly as in the video. The README keeps the shorter order that the e2e test runs.
39. **Priority comes from the rule category, never from a judgement about the change.** Records used the template's
    default priority, so a sped-up move showed "Critical". Safety records are now High and program records Medium,
    matched by name among the project's priorities. If a site has neither name, Jira's default stays; if a create
    screen refuses the field, the record is created without it, because the record matters more than its priority.
40. **Sample robots are never "backup overdue".** They only get the backups someone sends from the settings page, so
    a judge who installs on one day and comes back two days later would have seen both flagged. Real robots are
    flagged as before, and the judge guide says so.
41. **Decisions made in the Machine change panel are queued, and each status change is handled once.** Found by
    walking the judge guide by hand on production: accepting MCL-2 in the panel moved the Jira status, but the
    signed-off configuration did not move, and the next backup opened a second program record. The panel changes the
    status through the app's own call (as the user), and the status trigger has `ignoreSelf`, so Jira never sent
    that change to the app. The development tests decided through Jira REST, which the trigger does see, so they
    could not catch it. The panel now puts its decision on the same per-machine queue as a status change made in
    Jira, and a record remembers the last status it handled for 10 minutes, so a decision that arrives both ways is
    applied once. `ignoreSelf` stays: the app's own updates must not loop back. Fixed in production 2.2.0 and
    walked again by hand (proof/production-walkthrough.txt).
42. **The JSM template's default SLAs are pointed out, not removed by setup.** Every new service project gets "Time
    to first response" and "Time to resolution", which mean nothing for a machine change. Setup never changes what
    Jira itself created (19), so the success banner says the app does not use them and links to the project's SLA
    settings, and the judge guide's troubleshooting says the same. On the demo site, `scripts/prod-reset.sh` deletes
    them through the UI, as an admin would.
43. **On a closed record the Found column says when.** Under a green "Restored" banner, a column headed "Found" read
    as the current state; on closed records it now says "Found 21 Dec 2026".
44. **Production replaced development on the demo site, on a clean project.** The validator in the workflow and the
    issue property that shows the panel are keyed by an extension ARI built from the environment id at run time
    (`src/setup.js:208`, `src/jira.js:49`), and setup reuses a workflow it finds by name. A project and workflow set
    up by the development install would have kept the development validator. So development was uninstalled, its
    project, workflow and schemes were deleted, and production was installed and set up through the UI; the
    workflow's validator now carries the production environment id. A site admin enabled the MCP tools for the
    production installation. This corrects 37.
45. **Setup starts over when its project was deleted.** The settings page checks that the project still exists: a
    404 means deleted, and any other failure keeps the setup as it was. It then says "The project MCL was deleted"
    and offers setup again, which forgets the machines, records and history kept for the deleted project and keeps
    the settings, the backup address and its token. Without this, an admin who deleted the project was left with a
    settings page pointing at nothing. It is also what lets `scripts/prod-reset.sh` reset production through the UI
    only, since production has no test harness.
46. **Approvals: in Jira and in the customer portal, not by email.** On production a safety record was approved in
    the customer portal and declined in Jira. Approval by email was never tested, so the app's text and the docs no
    longer claim it.
47. **The gallery was retaken on production.** Production 2.3.0, no SLAs, nothing to hide but the account's name and
    the backup address. The mask missed one thing: the approver's initials avatar, an image whose alt text is empty.
    It was blurred in the three affected images after capture, and the mask now blurs initials images too.
48. **The test-harness web trigger stays in the production manifest, inert.** Forge has one manifest for every
    environment, so a development-only module would need a second manifest kept in step by hand, or no end-to-end
    test on development. Production has no `MCL_HARNESS_KEY`, so the trigger answers 404 to every call; this was
    checked on the production install with and without a key. The README says so.
49. **The regulation is quoted for what it asks, and of whom.** The README and USER.md said "the law now asks for
    this record". Annex III of Regulation (EU) 2023/1230 applies from 20 January 2027 to new machinery and falls on
    its manufacturer (EVIDENCE.md). The text now says that new machinery must collect evidence of changes to its
    software and configuration from that date, and that plants and integrators will be asked for that evidence.
50. **USAGE-E2E.md from checked steps only, marked where not re-checked.** The usage guide was checked on the production
    install (2.3.0) on 21 December 2026: the settings page, sign-off Save, the Machines page and a machine's detail, the
    backup address refusals and MCP `list-machines` in this pass, and the journey (sample backups, Rovo note, validator,
    decline, accept, portal approval, history) earlier the same day. The shared browser was busy and once used by two
    flows at the same moment, so the walk stopped before any click; on the user's 17:05 UTC deadline the guide marks
    upload, token rotation, the panel's Request restore and Send for safety sign-off, and two Rovo starters as not
    re-checked on production. Screenshots are reused production captures with names blurred.
51. **UI upgrade: one glance per screen, standard Atlassian patterns.** Status counts lead the Machines page, the robot's
    history is drawn (UI Kit Frame, no new permission), old and new values stand side by side, settings are in tabs.
    Explanations moved into a first-run tour, kept per person in Forge storage. Design notes: UI-UPGRADE.md.
52. **Where the example data comes from is said in the docs, not in the records.** Records and activity read like a plant's
    own. DATA.md and the README say what is real and what is made up; the app keeps one line with the files' licence.
53. **The app is now called Robot Log** (was Machine Change Log), at the user's request, before submission. Changed: app
    titles, the Rovo agent (Robot Log Reviewer), the MCP server name, texts, docs and the registered app name. Kept: app
    id, repository, project key MCL, module keys and storage keys, so no reinstall and no new consent. `clean-site.sh`
    recognises workflows and schemes with either name.
54. **One theme for diagrams, images and video cards** (submission/THEME.md), taken from the Atlassian tokens the app's
    screens use: flat light page, one blue accent, red only for safety, orange for programs and people's decisions, green
    for a signed-off state. Scripts write it into the Mermaid blocks and build the images, so they stay the same.
55. **Polish pass: fewer elements, one wording.** Removed the Machines page's Refresh button, the restated counts in its
    summary line, the detail text in the example-data message and the wide empty state on the Backups tab. The robot's
    chart has a heading and shows only after a first backup. The screens say "robot" throughout ("Machines" stays as the
    page name), dates have one format, errors offer **Try again**, and replacing the token now asks first, because the
    old one stops at once.
56. **MCP depth: a real agent, not more tools.** The five tools stay read-only on MCP: a company outside the plant may
    ask, only people inside decide. What was added is what an outside agent needs: descriptions that say which tool to use
    next, robot names instead of internal ids in `search-changes`, the open skill in `skills/robot-log/` with the
    handover question as a recipe, and a recorded Claude Code session that answers it from the production site.
57. **Screens retaken headless, initials hidden.** All images of the 22 December pass come from production 2.12.0 or, where nothing on the screen changed, 2.11.0, taken in a headless signed-in browser. The account's initials avatar is blurred afterwards with `scripts/hide-avatar.py`, on top of the in-page masking of names and addresses. The setup image shows the "project was deleted" message because a first install cannot be repeated without a reinstall, which would turn the MCP tools off.
58. **Edit robot: name and cell, real robots only.** A robot sent by a backup script arrived as "UR robot" and a serial number, and no screen could change it. Project admins can now name it; names must be unique, because Rovo and MCP find robots by name, and a comparison that is running keeps the new name. An owner field was left out: Jira refuses a record whose assignee can't be assigned, and losing a record is worse than an unassigned one.
