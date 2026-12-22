# The Rovo agent on production: a real run

**22 December 2026, production app 2.12.0**, record MCL-1 (Robot B, the night backup with six safety differences). Done in the
real Jira UI by a scripted browser; names are masked.

1. **Ask Rovo to draft a review note** in the record's panel. Robot Log Reviewer read the record, the robot's status and its
   safety history, then drafted the note.

   ![The draft next to the record](../screens/05-rovo-review-note.png)

2. "Yes, post it." Rovo showed its own confirmation card. Nothing was posted before **Confirm selected**.

   ![Rovo's confirmation card](../usage/06-rovo-confirmation.png)

3. The note appeared on MCL-1 as an internal comment (read back through Jira's REST API: `jsdPublic: false`).

4. "Which robots differ from sign-off?" The agent answered from `list-machines`.

   ![The answer: only Robot B, with MCL-1 and MCL-2 open](../usage/05-rovo-question.png)

The app's own log lines (`forge logs -e production`, request ids and context keys left out):

```text
2026-12-22T00:56:16.782Z  Action get-change-record called on MCL-1, Rovo agent
2026-12-22T00:56:20.112Z  Action get-machine-status called on MCL-1, Rovo agent
2026-12-22T00:56:23.386Z  Action get-safety-history called on MCL-1, Rovo agent
2026-12-22T00:56:53.170Z  Action add-review-note called on MCL-1, Rovo agent
2026-12-22T00:57:06.533Z  Action list-machines called on MCL-1, Rovo agent
```
