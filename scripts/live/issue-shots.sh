#!/bin/bash
# Run with ../tools/with-browser: issue-shots.sh <issue-key> <out-prefix> [steps=4] [step-px=600]
# Opens a work item in the shared Safari window and screenshots it, scrolling the left (main) column between shots.
T="$(cd "$(dirname "$0")/../../../tools" && pwd)"
key="$1"; prefix="$2"; steps="${3:-4}"; px="${4:-600}"
"$T/look" "/browse/$key" "$prefix-0.png" 14 >/dev/null && echo "$prefix-0.png"
for ((i = 1; i < steps; i++)); do
  "$T/js" "(() => { const m = document.querySelector('[data-testid=\"issue.views.issue-details.issue-layout.container-left\"]'); if (!m) return 'none'; m.scrollTop = $i * $px; return m.scrollTop; })()" >/dev/null
  sleep 1.5
  "$T/shot" "$prefix-$i.png" >/dev/null && echo "$prefix-$i.png"
done
