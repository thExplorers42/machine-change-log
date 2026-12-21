#!/usr/bin/env bash
# Renders submission/diagrams/*.mmd to SVG and PNG with Inter (the theme's image font).
# Usage: scripts/render-diagrams.sh <folder with Inter-Regular.ttf and Inter-Bold.ttf>
# MMDC: the mermaid-cli command (default: npx -y @mermaid-js/mermaid-cli). MMDC_PUPPETEER: optional puppeteer config file.
set -euo pipefail
FONTS="$(cd "${1:?folder with the Inter fonts}" && pwd)"; cd "$(dirname "$0")/../submission/diagrams"
W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
for w in Regular:400 Bold:700; do
  printf '@font-face{font-family:Inter;font-weight:%s;src:url(data:font/ttf;base64,%s)}\n' "${w#*:}" "$(base64 < "$FONTS/Inter-${w%:*}.ttf" | tr -d '\n')"
done > "$W/inter.css"
for f in *.mmd; do
  sed 's/Atlassian Sans, Inter/Inter/' "$f" > "$W/$f"
  ${MMDC:-npx -y @mermaid-js/mermaid-cli} ${MMDC_PUPPETEER:+-p "$MMDC_PUPPETEER"} -i "$W/$f" -o "${f%.mmd}.png" -C "$W/inter.css" -b white -s 2 -q &
  ${MMDC:-npx -y @mermaid-js/mermaid-cli} ${MMDC_PUPPETEER:+-p "$MMDC_PUPPETEER"} -i "$f" -o "${f%.mmd}.svg" -b white -q &
  wait
done
