#!/usr/bin/env bash
# For filming: sends one example backup to the backup address the way a plant's backup script does, with the
# one-line command shown on the settings page (tar | base64 | curl). The files are the example robots' real UR5e files.
#
# Usage: MCL_SECRETS=<private dir> scripts/film-backup.sh <step> [folder]
#   step 1 = Robot B's night backup, 2 = Robot B after the restore, 3 = Robot A after the gripper change.
#   folder (default /tmp/plant-backups) gets <robot>/programs with that step's files, so the terminal in the film
#   shows a plausible plant path. The command printed and run is the settings page's line, with the token and
#   address read from MCL_TOKEN and MCL_ADDRESS (set from MCL_SECRETS here), so neither appears on screen.
set -euo pipefail
: "${MCL_SECRETS:?Set MCL_SECRETS to the private folder with the test secrets}"
HERE="$(cd "$(dirname "$0")" && pwd)"
STEP="${1:?step 1, 2 or 3}"; ROOT="${2:-/tmp/plant-backups}"
export PATH="${NODE24_BIN:-$HOME/.local/share/mise/installs/node/24/bin}:$PATH"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT

node "$HERE/../app/tools/sample-zip.mjs" "$WORK" > /dev/null
ZIP="$(ls "$WORK"/step-"$STEP"-*.zip)"
ROBOT="$(basename "$ZIP" .zip | sed -E 's/^step-[0-9]+-//')"
rm -rf "${ROOT:?}/$ROBOT"; mkdir -p "$ROOT/$ROBOT"
unzip -q "$ZIP" -d "$ROOT/$ROBOT"            # -> $ROOT/<robot>/programs/*.urp, default.installation

export MCL_TOKEN="$(cat "$MCL_SECRETS/intake.token")"
export MCL_ADDRESS="$(cat "$MCL_SECRETS/url-backup-intake")"
echo "\$ tar -czf - -C $ROOT/$ROBOT/programs . | base64 | \\"
echo "    curl -sS -X POST -H \"X-MCL-Token: \$MCL_TOKEN\" --data-binary @- \"\$MCL_ADDRESS?name=backup.tar.gz\""
tar -czf - -C "$ROOT/$ROBOT/programs" . | base64 | \
  curl -sS -X POST -H "X-MCL-Token: $MCL_TOKEN" --data-binary @- "$MCL_ADDRESS?name=backup.tar.gz"
