#!/usr/bin/env bash
# Measures how long a real backup takes to become Jira records: sends sample backup 1 (Robot B's night backup)
# to the backup address the way a plant's script does, then reads the two records by key every second, and
# also reports when Jira's search (which is indexed and can lag) lists them.
# Run on a clean demo state (scripts/demo-state.sh). Leaves the site in the "night" state.
#
# Usage: MCL_SECRETS=<private dir> scripts/measure-backup.sh [KEY]
set -euo pipefail
: "${MCL_SECRETS:?Set MCL_SECRETS to the private folder with the test secrets}"
HERE="$(cd "$(dirname "$0")" && pwd)"; KEY="${1:-MCL}"
export PATH="${NODE24_BIN:-$HOME/.local/share/mise/installs/node/24/bin}:$PATH"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT

node "$HERE/../app/tools/sample-zip.mjs" "$WORK" > /dev/null
mkdir -p "$WORK/b"; unzip -q "$WORK"/step-1-*.zip -d "$WORK/b"
tar -czf - -C "$WORK/b/programs" . | base64 > "$WORK/body"
echo "backup: $(du -k "$WORK/body" | cut -f1) KB as sent (tar.gz, base64)"

now() { python3 -c 'import time; print(f"{time.time():.2f}")'; }
since() { python3 -c "print(f'{$(now) - $1:.1f}')"; }
status() {  # status of an issue by key (direct read, not search), empty if it does not exist yet
  "$HERE/jcurl.sh" GET "/rest/api/3/issue/$1?fields=status" | jq -r '.fields.status.name // empty' 2>/dev/null || true
}
listed() {  # how many issues Jira's search lists in the project (search is indexed, so it can lag)
  "$HERE/jcurl.sh" GET "/rest/api/3/search/jql?jql=project%3D$KEY&fields=status" | jq -r '.issues | length' 2>/dev/null || echo 0
}

t0="$(now)"
reply="$(curl -sS -X POST -H "X-MCL-Token: $(cat "$MCL_SECRETS/intake.token")" --data-binary @"$WORK/body" \
  "$(cat "$MCL_SECRETS/url-backup-intake")?name=backup.tar.gz")"
echo "reply after $(since "$t0") s: $reply"

opened=""; waiting=""; found=""
for _ in $(seq 1 150); do
  a="$(status "$KEY-1")"; b="$(status "$KEY-2")"
  [ -z "$opened" ] && [ -n "$a" ] && [ -n "$b" ] && { opened="$(since "$t0")"; echo "both records exist after $opened s ($KEY-1 $a, $KEY-2 $b)"; }
  [ -z "$waiting" ] && [ "$a" = "Waiting for approval" ] && { waiting="$(since "$t0")"; echo "safety record waiting for approval after $waiting s"; }
  [ -n "$opened" ] && [ -z "$found" ] && [ "$(listed)" -ge 2 ] && { found="$(since "$t0")"; echo "Jira search lists both after $found s"; }
  [ -n "$opened" ] && [ -n "$waiting" ] && [ -n "$found" ] && break
  sleep 1
done
[ -n "$opened" ] && [ -n "$waiting" ] && [ -n "$found" ] || { echo "FAIL: not ready after about 3 minutes"; exit 1; }
