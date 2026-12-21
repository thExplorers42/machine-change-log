#!/bin/bash
# Run with ../tools/with-browser: scroll-shots.sh <out-prefix> [steps=3] [step-px=620]
# Screenshots the current page of the shared Safari window, scrolling Jira's main content area between shots.
T="$(cd "$(dirname "$0")/../../../tools" && pwd)"
prefix="$1"; steps="${2:-3}"; px="${3:-620}"
for ((i = 0; i < steps; i++)); do
  "$T/js" "(() => { const m = document.getElementById('jira-page-layout-main') || document.scrollingElement; m.scrollTop = $i * $px; return m.scrollTop; })()" >/dev/null
  sleep 1
  "$T/shot" "$prefix-$i.png" >/dev/null && echo "$prefix-$i.png"
done
"$T/js" "(() => { const m = document.getElementById('jira-page-layout-main') || document.scrollingElement; m.scrollTop = 0; return 0; })()" >/dev/null
