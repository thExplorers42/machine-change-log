# Robot Log

What happened to your robot last night?

## The problem

Factory robots get changed at any hour, by whoever is on shift, and nobody writes it down. By morning, a safety setting may be different and no one knows.

## What it does

- Compares each robot's nightly backup with the setup people signed off, and shows which robots changed.

![Machines page: Robot A matches sign-off, Robot B needs safety sign-off](devpost/gallery-1-machines.png)

- Opens a Jira record that lists each safety change and why it matters, then waits for the safety engineer to approve or decline.

![Safety record with six changed settings and Approve and Decline buttons](devpost/gallery-2-safety-record.png)

- Rovo, Atlassian's AI helper, drafts the review note, and a person confirms before it is posted.

![Rovo's draft review note next to the safety record](devpost/gallery-3-rovo-review-note.png)

- Closes a declined change by itself once a later backup shows the robot is back to normal.

![The same record, closed as Restored](devpost/gallery-4-restored.png)

- Lets the company that built the robot cell ask what changed from its own AI app, through MCP (a standard way for AI apps to use other tools).

![Claude Code asked what changed on Robot B last night, and its answer](devpost/gallery-5-mcp-integrator.png)

## How it's built

An app on Forge, Atlassian's app platform, for Jira Service Management. It reads Universal Robots backup files, and fixed rules with published sources, not AI, decide what counts as a safety change.

![Architecture diagram](devpost/diagram-architecture.png)

## Try it

- [Install the app](https://developer.atlassian.com/console/install/9c4d3b00-b07c-45c7-ae09-b188f42527d3?signature=AYABeHempzzr4T3Oa%2FkH9g8qm0kAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbQzG9DF%2F3Ya3AX7mdMYLAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNidTCPqmDly%2FKf8QQIBEIA7A8HYzGWNo91AIL%2B6yNKQDmEn39e%2FM2L0OBOLfvjBq3eAK0RErNtusGMy%2BtkGfcOEavQ8yK2M8zw%2BU%2FcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGHaswS6aFuT9yX9AL%2BbFxjAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMJAJ%2FBH9UhwCGPf6bAgEQgDue9VNCLKZz0pMVSaGyMy4LCyejgbcY8tufPNSrm%2B0lAN6yIYImWrKMLePvJ60g1ykAiuywHwoFx4ZYFgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAaCjmsJo3lc7rjMQXiwwTL4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyN5vgskpvQtGs8SrQCARCAO6GtNKRUo5MMuNGcSc720pbh0%2Bj1ANeb7w2e8XOIZ74vzscOI%2BXH%2F2xwYtCqblvLPmbCp96Mw9vc8E8UAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEKYsedkneepGPVc67LwtVT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK%2BRJJWj0baTa5UVrm1fxNCON93eLa2nafg3Z7EyV3e8P4BKGQRjiX9ZNbPw7KkM%2BBz16uxrp2uNeRldrS0%2BseGsyE%3D&product=jira)
- Code: https://github.com/thexplorers42/machine-change-log
- Turn on MCP (site admin, once): admin.atlassian.com → Apps → Sites → your site → Connected apps → Robot Log → View app details → Tools ("Expose tools to MCP-compatible apps") → Enable tools → Enable.
- [Step-by-step guide, no robot needed](https://github.com/thexplorers42/machine-change-log/blob/main/submission/JUDGE-INSTALL.md)

## Category and bonus

Bonus: Best app with Atlassian MCP. "What changed on Robot B last night?" The company that built the robot cell asks its own AI, and gets the plant's real answer: both emergency-stop inputs unassigned, the reduced speed limit tripled, three moves made faster. Five read-only tools and an open skill make it work in any AI app that speaks MCP. See [real Claude Code runs](https://github.com/thexplorers42/machine-change-log/blob/main/submission/proof/mcp-agent-run.md).

Category: Apps for Specialized Industries (manufacturing). Also relevant: Best Agents ([production run of the Rovo agent](https://github.com/thexplorers42/machine-change-log/blob/main/submission/proof/rovo-agent-run.md)).
