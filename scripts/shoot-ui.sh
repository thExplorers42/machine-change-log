#!/usr/bin/env bash
# One command for screenshots of every screen.
#   scripts/shoot-ui.sh            local: renders each screen from captured resolver output with the real UI Kit tree,
#                                  then draws it with Atlaskit components (tools/ui-preview). Works without a browser sign-in.
#   scripts/shoot-ui.sh live [PROJECT_KEY] [ISSUE_KEY ...]
#                                  live: the real app on the demo site through the agent browser's signed-in profile
#                                  (needs BLOCKERS.md row 0; close the playwright MCP browser first).
# Real people's names are masked in both: they are read from Jira (/myself) and from MCL_MASK_NAMES.
# Screenshots go to tools/ui-preview/shots/ (git-ignored).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$HERE/.."
export PATH="${NODE24_BIN:-$HOME/.local/share/mise/installs/node/24/bin}:$PATH"
me="$("$HERE/jcurl.sh" GET /rest/api/3/myself 2>/dev/null | jq -r '.displayName // empty' || true)"
export MCL_MASK_NAMES="${MCL_MASK_NAMES:-}${MCL_MASK_NAMES:+,}${me}"

if [[ "${1:-}" == "live" ]]; then
  shift
  exec node "$HERE/shoot-live.mjs" "$@"
fi

node "$HERE/render-ui.mjs"
cd "$ROOT/tools/ui-preview"
node shoot.mjs \
  machines-not-set-up:1180 machines-empty:1180 machines-matching:1180 machines-night:1180,760 machines-final:1180 \
  panel-safety-waiting:720,460 panel-program-review:720,460 panel-restore-required:720 panel-restored:720 \
  panel-program-accepted:720 panel-gripper-waiting:720 panel-gripper-accepted:720 panel-no-data:720 \
  admin-not-set-up:1000 admin-set-up:1000 admin-sample-started:1000 admin-final:1000
echo "Screenshots: $(cd "$ROOT" && pwd)/tools/ui-preview/shots/"
