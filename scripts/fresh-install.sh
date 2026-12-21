#!/usr/bin/env bash
# Fresh-install test, step 1: uninstall the app from the demo site, install it again, and
# create new web trigger addresses for it. A new installation starts with empty app storage
# ("Reinstalling an app creates a distinct installation and does not automatically restore data").
# Then run: MCL_SECRETS=... scripts/e2e.sh <NEW_PROJECT_KEY>
#
# Usage: MCL_SECRETS=<private dir> scripts/fresh-install.sh
# Writes url-backup-intake and url-test-harness into MCL_SECRETS. Never prints the addresses.
set -euo pipefail
: "${MCL_SECRETS:?Set MCL_SECRETS to the private folder with the test secrets}"
HERE="$(cd "$(dirname "$0")" && pwd)"
F() { "$HERE/forge.sh" "$@"; }

echo "== Uninstall"
F uninstall -e development --site @SITE@ --product jira --non-interactive 2>&1 | grep -Ev '^\s*$|Ctrl\+C' | tail -3

echo "== Install"
F install -e development --site @SITE@ --product jira --non-interactive --confirm-scopes 2>&1 | grep -Ev '^\s*$|Ctrl\+C' | tail -3

echo "== New web trigger addresses"
for key in backup-intake test-harness; do
  F webtrigger create -f "$key" -e development --site @SITE@ --product jira --non-interactive > "$MCL_SECRETS/wt-$key.txt" 2>&1
  grep -Eo 'https://[^[:space:]]+' "$MCL_SECRETS/wt-$key.txt" | tail -1 > "$MCL_SECRETS/url-$key"
  if [[ -s "$MCL_SECRETS/url-$key" ]]; then echo "saved url-$key"; else echo "FAILED to create $key"; exit 1; fi
done

echo "== The new installation starts empty"
"$HERE/harness.sh" setup-status | sed -E 's/"url":"[^"]*"/"url":"(hidden)"/'
