# The integrator's own AI asks the plant's log: a real run

**22 December 2026, production app 2.9.0.** Three headless Claude Code sessions, each given one question, the open skill
[`skills/robot-log`](../../skills/robot-log/SKILL.md) and Robot Log's tools on the Atlassian MCP server
(`https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3`). No other MCP server, no shell, no files, no web.

How to read it, and what to know:

- The calls and answers are unedited, except that people's names and the site address are replaced, and long tool results are cut at "…".
- Claude Code reached the endpoint through a small local pass-through that reuses an OAuth sign-in made earlier. It forwards
  `tools/list` and `tools/call` and adds nothing.
- The robots' files are real; the order of events is a made-up demo. Session 1 (00:31 UTC) ran right after the night backup, with
  both records open. Sessions 2 and 3 (00:08 UTC) ran on an earlier round of the same story, after the decisions; there the decline
  and the acceptance were made through Jira's REST API, and the restore backup was sent to the real backup address.

## 1. "What changed on Robot B last night?"

Claude Code 2.1.354, model `claude-opus-5-6`

**Skill** `robot-log`

**Tool** `search-changes {"machine": "Robot B", "days": 1}`

```json
{"since":"2026-12-21T00:31:24.291Z","count":4,"events":[{"at":"2026-12-22T00:30:38.528Z","machine":"Robot B","type":"record-opened","summary":"Robot B: program pulley_v3 changed","record":"MCL-2","by":null,"reason":null,"safetyChecksum":"2748684593"},{"at":"2026-12-22T00:30:38.528Z","machine":"Robot B","type":"backup","summary":"Backup differs from sign-off: 6 safety differences, 3 program differences.","record":null,"by":null,"reason":null,"safetyChecksum":"2748684593"},{"at":"2026-12-22T00:30:38.528Z","machine":"Robot B","type":"record-opened","summary":"Robot B: safety configuration differs from sign-off","record":"MCL-1","by":null,"reason":null,"safetyChecksum":"2748684593"},{"at":"2026- …
```

**Tool** `get-change-record {"issueKey": "MCL-1"}`

**Tool** `get-change-record {"issueKey": "MCL-2"}`

```json
{"key":"MCL-1","title":"Robot B: safety configuration differs from sign-off","status":"Waiting for approval","type":"safety change (needs safety sign-off)","machine":{"name":"Robot B","model":"UR5e","serial":"20205500607","cell":"Cell 2 · pulley assembly"},"openedAt":"2026-12-22T00:30:41.777Z","differences":[{"category":"safety","setting":"Emergency stop input (channel A)","signedOff":"Configurable input 0","found":"Not assigned","file":"default.installation","whyItMatters":"This safety input is no longer assigned. A safety device wired to it no longer acts on the robot.","rule":"UR-SAFETY-IO"},{"category":"safety","setting":"Emergency stop input (channel B)","signedOff":"Configurable input  …
```

```json
{"key":"MCL-2","title":"Robot B: program pulley_v3 changed","status":"Under review","type":"change for owner review","machine":{"name":"Robot B","model":"UR5e","serial":"20205500607","cell":"Cell 2 · pulley assembly"},"openedAt":"2026-12-22T00:30:44.691Z","differences":[{"category":"behaviour","setting":"MoveL to turn_left (Folder \"Center grasp\"): speed","signedOff":"600 mm/s","found":"800 mm/s","file":"pulley_v3.urp","whyItMatters":"Faster than signed off. Higher speed means longer stopping distances and more energy in a collision.","rule":"UR-MOTION-SPEED"},{"category":"behaviour","setting":"MoveL to pick_1 (Folder \"Center grasp\"): speed","signedOff":"600 mm/s","found":"800 mm/s","file …
```

**Claude:**

> **Robot B's safety configuration and its `pulley_v3` program both differ from sign-off.** The differences were found in the backup at 00:30 UTC on 22 Dec. Both change records are still open, and no decision has been made on either.
> 
> **Safety: MCL-1, waiting for approval**
> 
> | Setting | Signed off | Found |
> |---|---|---|
> | Emergency stop input (channel A) | Configurable input 0 | Not assigned |
> | Emergency stop input (channel B) | Configurable input 1 | Not assigned |
> | Reduced mode input (channel A) | Configurable input 2 | Not assigned |
> | Reduced mode input (channel B) | Configurable input 3 | Not assigned |
> | Reduced mode: tool speed limit | 0.25 m/s | 0.75 m/s |
> | Safety checksum | 4170629268 | 2748684593 |
> 
> - **Inputs:** a safety device wired to any of these four inputs, including an emergency stop, no longer acts on the robot.
> - **Configuration:** the risk assessment was made with the signed-off values, and this backup doesn't match them.
> 
> **Program `pulley_v3`: MCL-2, under review**
> 
> | Move | Signed-off speed | Found |
> |---|---|---|
> | MoveL to `turn_left` (Center grasp) | 600 mm/s | 800 mm/s |
> | MoveL to `pick_1` (Center grasp) | 600 mm/s | 800 mm/s |
> | MoveL to `above_inclined` | 250 mm/s | 800 mm/s |
> 
> Higher speeds mean longer stopping distances and more energy in a collision.
> 
> **Who decides**
> - **MCL-1:** waiting for (name)'s approval.
> - **MCL-2:** waiting for owner review; the record doesn't name an approver.
> 
> **What the log doesn't show**
> - **Who made the changes, or why:** neither is recorded.
> - **Anything before 00:27 UTC:** the signed-off configuration is Robot B's first backup, signed off by (name) at that time, about 3.5 minutes before the backup that differed.


## 2. "What changed on Robot B since our SAT, and who decided?"

Claude Code 2.1.354, model `claude-opus-5-6`

**Skill** `robot-log`

**Tool** `search-changes {"machine": "Robot B", "type": "decisions", "days": 3650}`

**Tool** `get-safety-history {"machine": "Robot B"}`

**Tool** `get-machine-status {"machine": "Robot B"}`

```json
{"since":"2016-12-24T00:08:26.505Z","count":3,"events":[{"at":"2026-12-22T00:07:38.669Z","machine":"Robot B","type":"restored","summary":"Restore verified by a backup.","record":"MCL-1","by":null,"reason":null,"safetyChecksum":"4170629268"},{"at":"2026-12-22T00:07:25.182Z","machine":"Robot B","type":"accepted","summary":"Change accepted into the signed-off configuration by (name).","record":"MCL-2","by":"(name)","reason":"Faster pulley moves trialled on day shift; cycle time OK, no collisions.","safetyChecksum":null},{"at":"2026-12-22T00:07:13.009Z","machine":"Robot B","type":"restore-required","summary":"Restore required (decided by (name)).","record":"MCL-1","by":"(name)","reason":null,"sa …
```

```json
{"machine":"Robot B","state":"Matches sign-off","lastBackupAt":"2026-12-22T00:07:38.669Z","signedOffAt":"2026-12-22T00:07:24.955Z","signedOffBy":"(name)","signedOffSafetyChecksum":"4170629268","latestSafetyChecksum":"4170629268","differencesFromSignOff":[],"moreDifferences":0,"informationOnlyDifferences":0,"openRecords":[]}
```

```json
{"machine":"Robot B","currentSignedOffChecksum":"4170629268","versions":[{"at":"2026-12-21T23:19:50.529Z","checksum":"4170629268","software":"5.10.0.106288","by":"(name)","reason":null,"via":"signed-off","issueKey":null,"summary":"First backup: it became the signed-off configuration."}]}
```

**Tool** `get-change-record {"issueKey": "MCL-1"}`

**Tool** `get-change-record {"issueKey": "MCL-2"}`

```json
{"key":"MCL-1","title":"Robot B: safety configuration differs from sign-off","status":"Restored","type":"safety change (needs safety sign-off)","machine":{"name":"Robot B","model":"UR5e","serial":"20205500607","cell":"Cell 2 · pulley assembly"},"openedAt":"2026-12-21T23:42:36.083Z","differences":[{"category":"safety","setting":"Emergency stop input (channel A)","signedOff":"Configurable input 0","found":"Not assigned","file":"default.installation","whyItMatters":"This safety input is no longer assigned. A safety device wired to it no longer acts on the robot.","rule":"UR-SAFETY-IO"},{"category":"safety","setting":"Emergency stop input (channel B)","signedOff":"Configurable input 1","found":" …
```

```json
{"key":"MCL-2","title":"Robot B: program pulley_v3 changed","status":"Accepted into baseline","type":"change for owner review","machine":{"name":"Robot B","model":"UR5e","serial":"20205500607","cell":"Cell 2 · pulley assembly"},"openedAt":"2026-12-21T23:42:39.017Z","differences":[{"category":"behaviour","setting":"MoveL to turn_left (Folder \"Center grasp\"): speed","signedOff":"600 mm/s","found":"800 mm/s","file":"pulley_v3.urp","whyItMatters":"Faster than signed off. Higher speed means longer stopping distances and more energy in a collision.","rule":"UR-MOTION-SPEED"},{"category":"behaviour","setting":"MoveL to pick_1 (Folder \"Center grasp\"): speed","signedOff":"600 mm/s","found":"800 m …
```

**Claude:**

> Robot B has two change records since its sign-off, and (name) decided both. The safety change was declined and restored; the program speed change was accepted and is still in place.
> 
> **MCL-1: safety configuration, declined and restored**
> 
> | Setting | Signed off | Found |
> |---|---|---|
> | Emergency stop input (channel A) | Configurable input 0 | Not assigned |
> | Emergency stop input (channel B) | Configurable input 1 | Not assigned |
> | Reduced mode input (channel A) | Configurable input 2 | Not assigned |
> | Reduced mode input (channel B) | Configurable input 3 | Not assigned |
> | Reduced mode: tool speed limit | 0.25 m/s | 0.75 m/s |
> | Safety checksum | 4170629268 | 2748684593 |
> 
> - **Decision:** (name) required a restore on 2026-12-22 at 00:07:13 UTC. No reason was recorded.
> - **Outcome:** a backup verified the restore at 00:07:38 UTC. The log doesn't name who carried it out.
> 
> **MCL-2: program `pulley_v3`, accepted**
> 
> | Move | Signed-off speed | New speed |
> |---|---|---|
> | MoveL to turn_left | 600 mm/s | 800 mm/s |
> | MoveL to pick_1 | 600 mm/s | 800 mm/s |
> | MoveL to above_inclined | 250 mm/s | 800 mm/s |
> 
> - **Decision:** (name) accepted it into the signed-off configuration on 2026-12-22 at 00:07:25 UTC.
> - **Reason given:** "Faster pulley moves trialled on day shift; cycle time OK, no collisions."
> 
> **Where it stands now:** the latest backup (2026-12-22 00:07:38 UTC) matches the current sign-off, with no open records. The safety checksum is back to the original 4170629268. That sign-off now includes the faster speeds, so "matches" does not mean the program is as it was at the original sign-off.
> 
> **Check your SAT date:** the log doesn't label any entry as the SAT. I used the first signed-off backup, from 2026-12-21 at 23:19 UTC, as the starting point. If your SAT was earlier, changes made before that backup won't appear here.

## 3. "We have a service visit on cell 2 tomorrow. Is the robot as we left it?"

Claude Code 2.1.354, model `claude-opus-5-6`

**Skill** `robot-log`

**Tool** `list-machines {}`

```json
{"projectKey":"MCL","machines":[{"name":"Robot A","id":"robot-a","model":"UR5e","serial":"20205500180","cell":"Cell 1 · bearing plate assembly","state":"Matches sign-off","backupOverdue":false,"lastBackupAt":"2026-12-21T23:19:49.708Z","signedOffAt":"2026-12-21T23:19:49.708Z","signedOffBy":"(name)","signedOffSafetyChecksum":"2748684593","latestSafetyChecksum":"2748684593","softwareVersion":"5.9.1.1031110","openRecords":[]},{"name":"Robot B","id":"robot-b","model":"UR5e","serial":"20205500607","cell":"Cell 2 · pulley assembly","state":"Matches sign-off","backupOverdue":false,"lastBackupAt":"2026-12-22T00:07:38.669Z","signedOffAt":"2026-12-22T00:07:24.955Z","signedOffBy":"(name)","signedOffSafe …
```

**Claude:**

> Robot B is the only robot in cell 2. It matches the current sign-off, but that sign-off is recent, so I'm checking what changed before it.

**Tool** `get-machine-status {"machine": "Robot B"}`

**Tool** `get-safety-history {"machine": "Robot B"}`

**Tool** `search-changes {"machine": "Robot B", "days": 365}`

```json
{"machine":"Robot B","state":"Matches sign-off","lastBackupAt":"2026-12-22T00:07:38.669Z","signedOffAt":"2026-12-22T00:07:24.955Z","signedOffBy":"(name)","signedOffSafetyChecksum":"4170629268","latestSafetyChecksum":"4170629268","differencesFromSignOff":[],"moreDifferences":0,"informationOnlyDifferences":0,"openRecords":[]}
```

```json
{"since":"2025-12-22T00:08:33.632Z","count":8,"events":[{"at":"2026-12-22T00:07:38.669Z","machine":"Robot B","type":"restored","summary":"Restore verified by a backup.","record":"MCL-1","by":null,"reason":null,"safetyChecksum":"4170629268"},{"at":"2026-12-22T00:07:38.669Z","machine":"Robot B","type":"backup","summary":"Backup matches the signed-off configuration.","record":null,"by":null,"reason":null,"safetyChecksum":"4170629268"},{"at":"2026-12-22T00:07:25.182Z","machine":"Robot B","type":"accepted","summary":"Change accepted into the signed-off configuration by (name).","record":"MCL-2","by":"(name)","reason":"Faster pulley moves trialled on day shift; cycle time OK, no collisions.","safe …
```

```json
{"machine":"Robot B","currentSignedOffChecksum":"4170629268","versions":[{"at":"2026-12-21T23:19:50.529Z","checksum":"4170629268","software":"5.10.0.106288","by":"(name)","reason":null,"via":"signed-off","issueKey":null,"summary":"First backup: it became the signed-off configuration."}]}
```

**Tool** `get-change-record {"issueKey": "MCL-1"}`

**Tool** `get-change-record {"issueKey": "MCL-2"}`

```json
{"key":"MCL-1","title":"Robot B: safety configuration differs from sign-off","status":"Restored","type":"safety change (needs safety sign-off)","machine":{"name":"Robot B","model":"UR5e","serial":"20205500607","cell":"Cell 2 · pulley assembly"},"openedAt":"2026-12-21T23:42:36.083Z","differences":[{"category":"safety","setting":"Emergency stop input (channel A)","signedOff":"Configurable input 0","found":"Not assigned","file":"default.installation","whyItMatters":"This safety input is no longer assigned. A safety device wired to it no longer acts on the robot.","rule":"UR-SAFETY-IO"},{"category":"safety","setting":"Emergency stop input (channel B)","signedOff":"Configurable input 1","found":" …
```

```json
{"key":"MCL-2","title":"Robot B: program pulley_v3 changed","status":"Accepted into baseline","type":"change for owner review","machine":{"name":"Robot B","model":"UR5e","serial":"20205500607","cell":"Cell 2 · pulley assembly"},"openedAt":"2026-12-21T23:42:39.017Z","differences":[{"category":"behaviour","setting":"MoveL to turn_left (Folder \"Center grasp\"): speed","signedOff":"600 mm/s","found":"800 mm/s","file":"pulley_v3.urp","whyItMatters":"Faster than signed off. Higher speed means longer stopping distances and more energy in a collision.","rule":"UR-MOTION-SPEED"},{"category":"behaviour","setting":"MoveL to pick_1 (Folder \"Center grasp\"): speed","signedOff":"600 mm/s","found":"800 m …
```

**Claude:**

> **Not entirely.** Robot B, the only robot in cell 2, has its original safety configuration back, but three moves in `pulley_v3` are now faster than in the first signed-off version. It shows "Matches sign-off" because the faster speeds were accepted into the sign-off.
> 
> **Still different: program speeds (MCL-2, accepted)**
> 
> | Move | First sign-off | Now |
> |---|---|---|
> | MoveL to `turn_left` | 600 mm/s | 800 mm/s |
> | MoveL to `pick_1` | 600 mm/s | 800 mm/s |
> | MoveL to `above_inclined` | 250 mm/s | 800 mm/s |
> 
> (name) accepted these on 22 Dec at 00:07 UTC. The reason given was: "Faster pulley moves trialled on day shift; cycle time OK, no collisions." The record notes that higher speed means longer stopping distances and more energy in a collision.
> 
> **Changed, then restored: safety configuration (MCL-1)**
> - **What was found:** the 21 Dec backup (23:42 UTC) had both emergency stop inputs and both reduced mode inputs unassigned. The reduced mode tool speed limit was 0.75 m/s instead of 0.25 m/s.
> - **What was decided:** (name) declined the change and required a restore, with no reason recorded.
> - **Where it stands:** the 22 Dec backup (00:07 UTC) verified the restore. The safety checksum is back to the signed-off `4170629268`, and no records are open.
> 
> **Before the visit**
> - **Confirm your handover version:** the log for Robot B only starts on 21 Dec at 23:19 UTC, when its first backup became the sign-off. If you left the robot before then, compare your own handover backup or safety checksum with `4170629268`.
> - **Take a fresh backup on arrival:** the log can't show anything changed since the last one.
> - **Ask the plant about two things:** whether the risk assessment covers the 800 mm/s moves, and how the safety inputs came to be unassigned. The records I checked cover neither.
> 
> This compares configurations only; it doesn't show that the robot is safe or that the emergency stop wiring has been tested.

## The app side: production `forge logs`

```text
INFO    2026-12-22T00:31:23.829Z 223991a4-e187-4066-980c-04f1980e37b4 Action search-changes called, no Rovo agent in context, module search-changes (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:31:26.973Z ae6a983b-f3c5-437c-a4b6-e210b3c4e089 Action get-change-record called, no Rovo agent in context, module get-change-record (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:31:27.739Z a92db892-8751-4415-b8ed-9ef4d3348b3f Action get-change-record called, no Rovo agent in context, module get-change-record (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:26.148Z e3719043-bc8e-402e-b93c-e14b1d51aa6a Action search-changes called, no Rovo agent in context, module search-changes (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:27.549Z e0963a6d-ce1e-4bd5-9c84-86287c59c217 Action get-machine-status called, no Rovo agent in context, module get-machine-status (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:27.644Z 23458bbd-c442-4332-87cc-757c52737718 Action get-safety-history called, no Rovo agent in context, module get-safety-history (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:28.953Z 9471722c-8d7e-42d4-962c-87f0ccf08ddb Action list-machines called, no Rovo agent in context, module list-machines (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:30.974Z 51cdd1a9-3100-4d2b-a8b8-c074377d4666 Action get-change-record called, no Rovo agent in context, module get-change-record (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:31.869Z 4a49e19b-6196-47eb-ab4b-ab3b7e3fee67 Action get-change-record called, no Rovo agent in context, module get-change-record (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:32.555Z b8267116-c527-4e16-b002-f83f280082a8 Action get-machine-status called, no Rovo agent in context, module get-machine-status (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:33.306Z 443ac993-2824-443d-8cf7-bd402f4cfff6 Action search-changes called, no Rovo agent in context, module search-changes (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:33.335Z d6831594-9468-4796-801d-40ed0cc63736 Action get-safety-history called, no Rovo agent in context, module get-safety-history (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:36.003Z aa88ba27-51a3-49fd-9e0e-00894e7673e6 Action get-change-record called, no Rovo agent in context, module get-change-record (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T00:08:36.570Z d4b3c0dc-ae21-485a-ac51-66ed7f22bfa2 Action get-change-record called, no Rovo agent in context, module get-change-record (context keys: cloudId,moduleKey,userAccess)
```
