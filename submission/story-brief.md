# Story brief: Machine Change Log

**Project in one line** (checked against the code and README): every robot backup a plant already takes is compared
with the configuration signed off at handover; any difference becomes a Jira Service Management record, and safety
differences go to the safety engineer for sign-off.

## The six answers

1. **Whose moment?** A plant controls engineer at shift handover, seven in the morning, reading the night shift's
   one-line note: "Robot B kept stopping. Fixed it." Uneasy: something changed on a safety-rated machine overnight,
   and nobody can say what.
2. **Why do today's options fail them?** Change control is a form you fill in *before* you change anything, and nobody
   fills in a form at two in the morning. The robot itself keeps no record ("…does not provide a reliable audit trail
   showing who accessed the robot or what changes were made", a robot integrator on the UR forum, 2026). So every
   morning starts with forensics: pull the backup, diff the folders, compare the safety checksum with the binder.
3. **The one reframing insight:** *the backup you already take is the change record.* Don't ask people to declare a
   change; the machine's own files already say what changed. People answer only what a machine can't: is it
   acceptable, and why.
4. **What makes it real?** Real UR5e files from two robots (Team O2AC, World Robot Summit 2020, MIT licence) and the
   robot maker's factory-default installation (Apache-2.0); the settings page's one-line backup command run for real
   against the live address; a live Jira Service Management site with native approvals; Rovo drafting from the real
   record; one dated fact: from 20 January 2027, new machinery in the EU must collect evidence of changes to its software and
   configuration (Regulation (EU) 2023/1230, Annex III 1.1.9; the duty is the machine's and its manufacturer's).
5. **The one strong example, start to finish:** Robot B's night backup → the safety record opens itself and goes to
   the safety engineer → the reveal: the emergency-stop inputs are no longer assigned, and the reduced-mode speed limit
   is three times the signed-off value → Rovo drafts the review note, posted only after a person confirms → Decline →
   restore kit → the technician puts it back, the next backup proves it → the record closes itself as Restored.
6. **How does the person end?** The morning starts with a decision instead of a diff. Robot B is back to what was
   signed off, the faster program stays with a written reason, and the integrator can see the same history from their
   own assistant. Closing line: **"The robot keeps the record. People make the call."**

## Choices (with one reason each)

- **Hook shape:** lived moment, first person, cold open on the handover note. The persona's day (USER.md, step 3)
  starts exactly there.
- **Register and music:** tense alertness that settles into calm control. Industrial and serious, never melodramatic;
  a low pulse under the opening, resolving to a steady bed at the payoff. No music under the two app replies.
- **Voice:** female, low-to-mid, measured, slight tension early, relieved by the end; neutral international or Indian
  English. A practitioner who understates makes the safety reveal land harder. (The user preferred a deeper, serious
  female voice for Nightscore.)
- **Narration share:** about 55%. The app's own words carry the key moments with no voice over them: the backup
  reply in the terminal, the "Not assigned" rows, Rovo's draft and confirmation card, the "Restored" status.
- **Tech in the story?** Only as the people's tools: one added line in the backup script, a native approval, Rovo for
  paperwork, the integrator's own assistant through MCP. Forge and the architecture get one 8-second hold at the end,
  for judges.
- **Nearest reference:** the Aevy short (first-person cold open, one insight that reframes it, tense register).
  Borrowed: the "seven in the morning" opening, the twist in the middle third, ending on what the person now does.
- **Real-world footage:** none needed. Optional: the user's own photo of a factory floor without logos.
- **Length:** about 3:00 (the hackathon limit is 5:00; judges want the golden journey in the first two minutes, and
  it is complete by 2:20).

## Disclosures (go in the upload text and AUDIT.md, never in the film)

- AI voice and music, if used.
- The cell, the people, the clock times and the order of events are dramatised. The robot files are real; the
  backups are sent with the real command from the settings page.
- Rovo's draft is real model output from that run; parts of the waiting may be sped up.
- The backup script on screen is a plausible example; the plant's own copy step will differ.
