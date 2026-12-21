#!/usr/bin/env bash
# Makes the submission gallery on the live site, in the demo film's order, from a clean project:
#   night backup (records open) -> safety engineer declines -> owner accepts the program change with a reason
#   -> restore backup closes the safety record.
# The browser is held only for three short runs (scripts/live/gallery.sh); the waits happen outside the lock.
# Then scripts/gallery-crop.py writes the cropped images to submission/screens/.
#
# Usage: MCL_SECRETS=<private dir> scripts/gallery.sh [raw-dir]   (default .dev/gallery; leaves the site Restored)
set -uo pipefail
: "${MCL_SECRETS:?Set MCL_SECRETS to the private folder with the test secrets}"
HERE="$(cd "$(dirname "$0")" && pwd)"; KEY=MCL
RAW="${1:-$HERE/../.dev/gallery}"; TOOLS="$(cd "$HERE/../../tools" && pwd)"
J() { "$HERE/jcurl.sh" "$@"; }
status_of() { J GET "/rest/api/3/issue/$1?fields=status" | jq -r '.fields.status.name'; }
wait_status() {  # wait_status <key> <status>: up to two minutes
  for _ in $(seq 1 24); do [[ "$(status_of "$1")" == "$2" ]] && { echo "  $1 is $2"; return 0; }; sleep 5; done
  echo "  timed out waiting for $1 to be '$2' (it is '$(status_of "$1")')"; exit 1
}
key_with() {  # newest record whose summary contains the words; waits for the search index (up to 90 s)
  local k=""
  for _ in $(seq 1 18); do
    k="$(J GET "/rest/api/3/search/jql?jql=project%3D$KEY%20AND%20summary~%22${1// /%20}%22%20ORDER%20BY%20created%20DESC&maxResults=1&fields=summary" | jq -r '.issues[0].key // ""')"
    [[ -n "$k" ]] && break; sleep 5
  done
  echo "$k"
}
approval_id() { J GET "/rest/servicedeskapi/request/$1/approval" | jq -r '.values[] | select(.finalDecision == "pending") | .id' | head -1; }
browser() { "$TOOLS/with-browser" "$HERE/live/gallery.sh" "$RAW" "$@" || { echo "browser run '$1' failed"; exit 1; }; }

rm -rf "$RAW"; mkdir -p "$RAW"
echo "== Clean state"
"$HERE/demo-state.sh" "$KEY" > /dev/null 2>&1 || { echo "demo-state failed"; exit 1; }
echo "== Night backup from Robot B"
echo "  $("$HERE/film-backup.sh" 1 | tail -1 | cut -c1-120)"
S="$(key_with 'safety configuration differs')"; P="$(key_with 'program pulley_v3 changed')"
[[ -n "$S" && -n "$P" ]] || { echo "records not found"; exit 1; }
echo "  safety record $S, program record $P"
wait_status "$S" "Waiting for approval"
browser night "$S" "$P"

echo "== Safety engineer declines $S"
J POST "/rest/servicedeskapi/request/$S/approval/$(approval_id "$S")" '{"decision":"decline"}' > /dev/null
wait_status "$S" "Restore required"
sleep 5
browser declined "$S" "$P"

echo "== Owner accepts the program change $P with a reason"
J PUT "/rest/api/3/issue/$P/properties/mcl-decision" \
  '{"decision":"accept","reason":"Faster pulley moves trialled on day shift; cycle time OK, no collisions."}' > /dev/null
J POST "/rest/api/3/issue/$P/transitions" '{"transition":{"id":"11"}}' > /dev/null
wait_status "$P" "Accepted into baseline"
sleep 10
echo "== Technician restores Robot B; the next backup"
echo "  $("$HERE/film-backup.sh" 2 | tail -1 | cut -c1-120)"
wait_status "$S" "Restored"
sleep 5
browser restored "$S" "$P"

echo "== Crop"
uv run -q --with pillow python "$HERE/gallery-crop.py" "$RAW" "$HERE/../submission/screens"
