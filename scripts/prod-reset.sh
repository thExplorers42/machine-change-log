#!/usr/bin/env bash
# Puts the PRODUCTION install on the demo site back in the film's starting state, the way an admin would, without the
# development test harness (production has none) and without uninstalling (which would turn the site's MCP tools off):
#   1. Settings › Remove sample cell (shared browser),
#   2. scripts/clean-site.sh deletes the Machine changes project, its workflow and schemes (Jira REST, as the admin),
#   3. Settings now says "The project MCL was deleted": Set up Machine Change Log again (a new project, so the first
#      record is MCL-1 again; the backup address and token stay the same),
#   4. Settings › Add sample cell: Robot A and Robot B match sign-off, no records.
#   5. Project settings › SLAs: delete the two default SLAs, as the setup banner suggests (skip with --keep-slas).
# About 5 minutes. Screenshots of each step go to .dev/prod/reset-<time>/ (git-ignored).
#
# Usage: MCL_SECRETS=<private dir for production> scripts/prod-reset.sh [--keep-slas] [KEY]
set -euo pipefail
: "${MCL_SECRETS:?Set MCL_SECRETS to the private folder for the production secrets}"
HERE="$(cd "$(dirname "$0")" && pwd)"
SLAS=1; [[ "${1:-}" == "--keep-slas" ]] && { SLAS=0; shift; }
KEY="${1:-MCL}"
[[ "$KEY" == MCL ]] || { echo "The browser steps use the MCL project key."; exit 2; }
OUT="$HERE/../.dev/prod/reset-$(date -u +%Y%m%dT%H%M%S)"; mkdir -p "$OUT"
B="$HERE/../../tools/with-browser"; W="$HERE/live/walk.sh"

echo "== 1. Remove sample cell"
"$B" "$W" "$OUT" remove-sample
echo "== 2. Delete the project"
"$HERE/clean-site.sh" --yes "$KEY" | grep -E '^(deleted|FAILED|no project|skipped)' || true
sleep 5
echo "== 3. Set up again, 4. add the sample cell"
cat > "$OUT/flow.sh" <<EOF
bash "$W" "$OUT" setup "$MCL_SECRETS" || exit \$?
bash "$W" "$OUT" sample
if [ "$SLAS" = 1 ]; then bash "$W" "$OUT" remove-slas; fi
EOF
"$B" "$OUT/flow.sh"
echo "== Records in $KEY (none expected)"
"$HERE/jcurl.sh" GET "/rest/api/3/search/jql?jql=project%3D$KEY&fields=summary" | jq -r '"\(.issues | length) records"'
