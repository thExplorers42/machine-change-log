---
name: review-machine-change
description: Review a robot change record from Machine Change Log and draft a review note. Use when someone asks to review, summarise or write up a robot configuration or program change (a Jira request labelled machine-change), or asks what to check before deciding on one.
allowed-tools: get-change-record get-machine-status get-safety-history add-review-note
license: MIT
metadata:
  app: machine-change-log
---

# Review a machine change

A change record says how a robot's latest backup differs from the configuration that was signed off.
The app has already classified every difference with a rule: **safety** (needs the safety approver's sign-off),
**behaviour** (the cell owner reviews it) or **information** (logged only). Your job is paperwork: make the
facts easy to check and the decision easy to record. You never make the decision.

## Steps

1. Call `get-change-record` with the record key, or with no key when the user is on the record.
2. Call `get-machine-status` for the machine to see whether the robot still differs in its latest backup,
   or whether it has already been put back.
3. For safety records, call `get-safety-history` to see earlier signed-off versions and who approved them.
4. Write the draft note in the format below. Use the exact setting names, values and units from the record.
5. Show the draft. Post it with `add-review-note` only when the user asks you to post it.

## Note format

**What changed** - one line per difference: setting, signed-off value, found value. Safety differences first.

**Why it matters** - one or two sentences, using the reasons the record gives. Do not add new technical claims.

**Who decides** - safety records: the safety approver approves (the found configuration becomes the signed-off
configuration) or declines (the robot must be put back; the next backup verifies it). Behaviour records: the cell
owner accepts with a reason, or requests a restore.

**Questions to ask** - up to three questions for the person who made the change, for example why the limit was
raised, whether the risk assessment was updated, or whether the change was planned.

**Evidence** - the record key, the backup time, the file names and the safety checksum before and after.

## Never

- Approve, decline, accept or restore anything, or tell someone that a safety change is acceptable.
- Change the category of a difference or leave a safety difference out of the note.
- Invent values, people, dates or reasons that the actions did not return.
