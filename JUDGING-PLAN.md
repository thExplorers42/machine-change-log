# JUDGING-PLAN.md: working backwards from the five criteria

**Category:** Apps for Specialized Industries (manufacturing).
**Bonus prizes targeted (designed in from day one):**
1. **Best app with Atlassian MCP** (lead): the read-only actions exposed through `rovo:mcp`, plus an open-source
   `SKILL.md` for third-party agents. The integrator's own Claude or Cursor asks the plant's change log "what changed
   since SAT?" under an account on the plant's site that the plant grants and revokes: agents working across company
   boundaries.
2. **Best Agents** (second): a `rovo:agent` (Machine Change Reviewer) built on the same reusable `action` modules and a
   reusable `rovo:skill` (`review-machine-change`) that any other Rovo agent can load.
Not targeted: Teamwork Graph (robot programs and change records are already Jira data; forcing them into a graph
connector would be a bolt-on) and Best Marketplace app (it needs a listing, which is not planned for this deadline).

## 1. Technological Implementation (tie-break #1)
What a judge does: installs from the link, runs Settings → Set up (one click), presses "Send sample backup 1 of 3" (or
runs the printed `curl`), and watches change records appear, get approved or declined, and close themselves.

Why it scores top:
- **Real parsers for real vendor files.** Universal Robots `.urp` (gzip XML program tree), `.installation` (gzip XML
  with an INI safety block and checksum), zip uploads. Tested on 136 real program versions from two real UR5e robots.
- **Structural diff, not text diff.** Programs are aligned as trees, so a MoveL replaced by a MoveJ, a renamed
  waypoint and a raised speed are reported as what they are (DATA.md shows the naive approach failing).
- **Deterministic safety classification** with the rule and source shown for every line. No LLM decides safety.
- **Closed loop:** baseline vs last-seen state, so the same drift never opens two records; a declined change is closed
  only when a later backup proves the restore.
- **Native gate:** JSM approval step configured through workflow status properties; a Forge workflow validator blocks
  "Accept into baseline" without a recorded reason (and, for safety changes, without an approval).
- **Robustness:** web trigger with a per-site token, size and format checks, async queue, per-machine lock, idempotent
  re-processing, readable errors. Unit tests on real files; a fresh install is run before submission.
- Not a single hardcoded path: any UR backup works (a judge can upload one exported from URSim).

## 2. Design
What a judge sees: everything happens in Jira places they already know.
- **Machines** (project page): one sentence answers the main question ("1 of 2 machines differs from its signed-off
  configuration, and it needs safety sign-off"), then a calm table.
- **Change record** (JSM request + issue panel): the verdict first, then each difference as "label: before → after",
  why it matters, and the file and key it came from. Native approval panel and queue.
- No portal intake: backups come through the backup address or the Machines page (DECISIONS 15).
- **Settings**: a three-step setup with clear empty, loading and error states.
- UI Kit / Atlassian Design System only; Atlassian vocabulary (requests, approvals, statuses); no invented jargon.

## 3. Potential Impact
- A specific person: the plant controls engineer who owns UR cobot cells after SAT (USER.md), plus the safety engineer
  and the integrator who share the record.
- Real pain, quoted with URLs (UR forum integrators diffing folders in VS Code, liability waivers, "PolyScope 5 does not
  provide a reliable audit trail").
- A dated legal driver: EU Machinery Regulation 2023/1230 applies from 20 Jan 2027, during judging. Annex III 1.1.9 and
  1.2.1(f) ask new machinery for evidence of software/configuration modifications and a 5-year log of safety software
  versions. The duty is the machine's and its manufacturer's (and whoever substantially modifies it); we never claim
  the app makes a plant compliant.
- Before/after measured on our own demo: steps removed (USER.md §6) and time from backup to a classified record
  (measured, reported in README; no invented percentages).

## 4. Innovation
- **Change control that writes itself from the machine.** Management of change is normally declared up front on a form
  nobody fills in at 2 a.m. Here the machine's own backups are the record; people only answer what a machine cannot:
  why, and is it acceptable. (Skydive-style shift: the routine work moves to the system, in the background, and a human
  can take over at any moment by approving, declining or editing.)
- **Restore verified by the machine**, not by a person ticking a box.
- **Safety triage by rules with sources, AI only for paperwork**, matching what practitioners say they accept.
- **Cross-company agent access**: the integrator's own AI client asks the plant's change log through MCP.
- First 30 seconds of the video: a real UR backup lands and Jira says, in plain words, that the emergency-stop inputs
  were unassigned overnight.

## 5. Presentation
- Story-first script (DEMO-SCRIPT.md): a person (night-shift tech, morning controls engineer), a moment (02:14), the
  pain (VS Code diffs, waivers), the shift (detected, not declared), proof (real UR5e files, live Jira), payoff (the
  03:00 backup closes the record).
- One golden journey end to end in the first two minutes; Rovo and MCP shown in their real contexts; architecture
  slide at the end.
- Every number on screen is measured or cited.
