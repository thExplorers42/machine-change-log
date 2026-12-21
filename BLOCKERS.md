# BLOCKERS.md: steps only a human can do

None of these block the build. They are needed for the submission or for site-wide settings.

| # | Step | Why a human | When |
|---|---|---|---|
| 0 | Sign the Playwright browser in to the demo site once (HUMAN-TODO item). Until then, screens are checked with the local renderer (`scripts/render-ui.mjs`, `tools/ui-preview`) | The browser profile is on an account without site access; agents must not use the API token to sign in | Before final UI checks |
| 1 | Enable MCP tools for the app: admin.atlassian.com → Apps → Sites → (site) → Connected apps → Machine Change Log → Enable tools | Site-wide admin setting on the shared demo site | Before the MCP demo |
| 2 | Record and upload the demo video (YouTube unlisted) | Publishing | Submission |
| 3 | Submit on Devpost (text drafted in submission/DEVPOST.md) | Publishing | Submission |
| 4 | Marketplace listing (optional bonus): create vendor, distribute, submit | Publishing, legal | Submission |
| 5 | Prove the Rovo agent: in Jira open Rovo chat → agents → **Machine Change Reviewer** → ask "Which machines differ from sign-off?", then on a safety record ask "Draft a review note for this record" and confirm posting. Then run `scripts/forge.sh logs -e development --since 15m` and check for `act-list-machines` and `act-add-review-note` invocations | Rovo chat needs a signed-in user in a browser | Before DONE.md |
| 6 | Prove the MCP tools (after step 1): add `https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3` as a remote MCP server in an MCP client (for example Claude: Settings → Connectors → Add custom connector), sign in and allow access, then ask it to call `list-machines`. Check `forge logs` for `act-list-machines` | The OAuth consent screen needs a person | Before DONE.md |
