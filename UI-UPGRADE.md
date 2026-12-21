# UI upgrade: research and design (22 December 2026)

Goal: each screen understood in one glance, and an app that looks like an established Marketplace app. Behaviour, data,
scopes and egress stay the same.

## 1. What UI Kit offers, and what fits this app

Read: the UI Kit component index, the chart, ProgressTracker, Frame, Modal and xcss pages, the Events bridge API, Forge's
content security page, design tokens for Custom UI, and atlassian.design on progress trackers, empty states and
onboarding. Installed: `@forge/react` 12.6.2.

| Component | Finding | Used for |
|---|---|---|
| `ProgressTracker` | 3 to 6 steps, labels of 1 or 2 words | Where a change record stands; the example-data story |
| `StackBarChart` | `colorPalette` accepts a key-to-colour map; height is free | Backups received per day, matching or different |
| `DonutChart`, `PieChart`, `LineChart`, `BarChart` | Good for shares and trends of many items | Not used: a plant's first question is *which* robot differs, and a donut of two robots says less than counts |
| `Box` + `xcss` | Free widths (`'62%'`), tokens for colour, radius | Signed-off and found values as bars |
| `Pressable` | A primitive for custom buttons | Status counts that filter the table |
| `Frame` | Runs our own static HTML and JS inside UI Kit. **One per module.** Default policy blocks inline CSS, and allowing it is a permission change. Data arrives through the `events` bridge; `view.theme.enable()` brings Jira's tokens and dark mode | The robot's history, drawn as lanes. Built with an external stylesheet and SVG attributes, so the manifest needs **no new permission** |
| `Modal` | Native, focus handled | The first-run tour. The Atlaskit spotlight cannot point at UI Kit elements from inside a Frame |
| `EmptyState` | Header, one sentence, one action | No machines; not set up |
| `Lozenge`, `Breadcrumbs`, `Tabs`, `DynamicTable`, `HelperMessage` | Standard patterns | Throughout |

Atlassian guidance applied: tours of 3 or 4 steps that can be skipped at any step; empty states with one clear action;
colour never the only signal (every colour also has a word or number).

## 2. Design, screen by screen

| Screen | One glance answers | Before | After |
|---|---|---|---|
| **Machines** | Which robots differ, and what is the next step? | A sentence and a table of checksums | Four status counts that filter the table; the table leads with state, the size of the difference and the next step as a link |
| **Machine detail** | What happened to this robot since sign-off? | Grey facts box; a text table hidden in the second tab | A drawn history on top: a bar for each backup (how far from sign-off) and a lane for each record from opened to closed. One primary button for the open record. Tabs: Differences, Activity, Sign-off history |
| **Record panel** | Where does it stand, what changed, what do I do? | A message with a paragraph, two text tables, a list of long reasons | Progress tracker; old and new values as bars with the percentage; reasons one click away; decision box with one primary button |
| **Settings, before setup** | What do I get, and where do I click? | Two paragraphs and a list | Heading, three short lines, project key, one button, progress bar while it runs |
| **Settings** | Are backups arriving? | One long page: banner about SLAs, address, sample cell, activity | Tabs: **Backups** (14-day chart, address, one command at a time), **Sign-off**, **Activity**, **Example data** |
| **First visit** | What is this and where do I start? | Permanent explanations on every page | A tour of 3 or 4 steps per person and screen, remembered in Forge storage by account id, replayed with **Take the tour** |

Removed: the SLA paragraph (now in the docs), the "file contents are real, the order is staged" text, the *Sample* lozenges,
the introduction on the settings page, and the explanation above the sign-off history. One quiet line stays where it is
required: the licence credit for the example robot files, on the **Example data** tab.

## 3. The drawn history

`app/frame/history/` (source) is bundled by `npm run build:frame` into `app/static/history/`, which is committed, so
`forge deploy` works from a fresh clone. The model that turns stored events into columns and lanes is a pure function
(`model.js`) with unit tests. Every mark is a stored event: a backup, a record opened, a decision, a restore. Runs of
backups that match sign-off fold into one column with a count, so a robot backed up every night stays readable. The same
facts are in the **Activity** tab as a table, for keyboard and screen reader users.
