# Theme: Robot Log

Every diagram, gallery image, slide and video card uses the app's own look. The values are the light-theme
[Atlassian design tokens](https://atlassian.design/components/tokens/all-tokens) that the app's screens use
(`app/src/frontend/*.jsx`, `app/frame/history/style.css`).

## Colours

| Use | Hex | Token |
|---|---|---|
| Page behind a card | `#F8F8F8` | `elevation.surface.sunken` |
| Card, screen | `#FFFFFF` | `elevation.surface` |
| Text | `#292A2E` | `color.text` |
| Second line, captions | `#505258` | `color.text.subtle` |
| Hints, connector lines | `#6B6E76` | `color.text.subtlest` |
| Borders | `#DDDEE1` | `color.border` on white |
| **Robot Log** (accent, buttons, open records) | `#1868DB`, fill `#E9F2FE` | `color.background.brand.bold`, `color.background.information` |
| Safety difference, restore required | `#C9372C`, bar `#F87168`, fill `#FFECEB` | `color.icon.danger`, `accent.red.subtle`, `background.danger` |
| Program difference, a person's decision | `#E06C00`, bar `#FCA700`, fill `#FFF5DB` | `color.border.warning`, `accent.orange.subtle`, `background.warning` |
| Matches sign-off, restored, accepted | `#6A9A23`, fill `#EFFFD6` | `color.background.success.bold`, `background.success` |

## Type and shape

- **Font:** the app inherits Jira's *Atlassian Sans*. Diagrams name it first, then Inter, Segoe UI, Helvetica Neue and Arial (Mermaid ignores
  font names with a hyphen). Images use
  **Inter**, an open font very close to it. Titles bold, everything else regular; sentence case.
- **Code and terminals:** a monospace font, on the terminal's own dark background.
- **Corners:** 8 px in the app; 12 px on 1400 px wide images. **Borders:** 1 px. **Shadows:** none, or very soft.

## In diagrams

| Box | Fill, border |
|---|---|
| Robot Log | `#E9F2FE`, `#1868DB` |
| A person acts or decides | `#FFF5DB`, `#E06C00` |
| Ends in a signed-off state | `#EFFFD6`, `#6A9A23` |
| Atlassian products | `#FFFFFF`, `#505258` |
| Already at the plant, or another company's | `#F8F8F8`, `#6B6E76` |

`scripts/theme-diagrams.py` writes these into every Mermaid block; `scripts/devpost-images.py` builds the gallery images,
the thumbnail and the video cards.

## Do and don't

- **Do** keep a flat, light background, one blue accent, and the same meaning for a colour everywhere.
- **Do** add a word or a number wherever colour carries meaning.
- **Don't** use gradients, dark navy backgrounds, orange as decoration, or Mermaid's default grey and purple.
- **Don't** put red on a title or thumbnail: it means a safety difference.
