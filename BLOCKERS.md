# BLOCKERS.md: steps only a human can do

None of these block the build. They are needed for the submission or for site-wide settings.

| # | Step | Why a human | When |
|---|---|---|---|
| 0 | ~~Sign a browser in to the demo site~~ Done 05:45 UTC: a signed-in Safari window is shared (apps/tools). **New, 06:43 UTC:** that window shows Atlassian's "Let's confirm you are human" page; a person must clear it. Agents never click it. Until then: no real-browser checks | Human check (CAPTCHA) | Before the last UI checks and the Rovo note proof |
| 1 | Enable MCP tools for the app: admin.atlassian.com → Apps → Sites → (site) → Connected apps → Machine Change Log → Enable tools | Site-wide admin setting on the shared demo site | Before the MCP demo |
| 2 | Record and upload the demo video (YouTube unlisted) | Publishing | Submission |
| 3 | Submit on Devpost (text drafted in submission/DEVPOST.md) | Publishing | Submission |
| 4 | Marketplace listing (optional bonus): create vendor, distribute, submit | Publishing, legal | Submission |
| 5 | Prove the Rovo agent. **Mostly done by the agent (06:22 UTC)** in the signed-in Safari window: Machine Change Reviewer answered "Which machines differ from sign-off?" and "Show the safety configuration history of Robot A"; `forge logs` shows `list-machines` and `get-safety-history` (proof/rovo-agent.txt). Left: on an open safety record, "Draft a review note for this record", confirm posting, check `add-review-note` in `forge logs` | Needs the browser (blocked by the human check, step 0) | Before DONE.md |
| 6 | Prove the MCP tools (after step 1): add `https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3` as a remote MCP server in an MCP client (for example Claude: Settings → Connectors → Add custom connector), sign in and allow access, then ask it to call `list-machines`. Check `forge logs` for `act-list-machines` | The OAuth consent screen needs a person | Before DONE.md |
