#!/usr/bin/env bash
# Props and terminal for filming (submission/SHOOT-SCRIPT.md). Uses the example robots' real files.
#   scripts/shoot-prep.sh props      make the folders for the cold open and the plant server's backup folder
#   scripts/shoot-prep.sh put-back   the technician put Robot B's safety settings back (before the second backup)
#   scripts/shoot-prep.sh terminal   open a clean shell in the plant folder; ./nightly-backup.sh sends the backup
# MCL_SECRETS=<private dir> is needed for "terminal" only. Folder: $SHOOT_DIR (default ~/Desktop/robot-log-shoot).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; DIR="${SHOOT_DIR:-$HOME/Desktop/robot-log-shoot}"
export PATH="${NODE24_BIN:-$HOME/.local/share/mise/installs/node/24/bin}:$PATH"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
files() { mkdir -p "$2"; unzip -qo "$WORK/$1.zip" -d "$2"; }   # files <zip> <folder> -> <folder>/programs/*
case "${1:-}" in
props)
  node "$HERE/../app/tools/sample-zip.mjs" "$WORK" >/dev/null
  usb="$DIR/ROBOT_BKP"
  files robot-b-signed-off "$usb/robot B"; files step-1-robot-b "$usb/robot B (1)"
  files robot-b-signed-off "$usb/robot B FINAL"; files step-1-robot-b "$usb/robot B FINAL use this one"
  files robot-a-signed-off "$usb/robot A old??"
  mkdir -p "$DIR/diff"
  gzip -dc "$usb/robot B/programs/default.installation" > "$DIR/diff/signed-off.installation.txt"
  gzip -dc "$usb/robot B (1)/programs/default.installation" > "$DIR/diff/last-night.installation.txt"
  files step-1-robot-b "$DIR/plant/robot-b"
  cat > "$DIR/plant/nightly-backup.sh" <<'S'
#!/bin/sh
# Nightly backup of Robot B, cell 2 (cron, 03:00)
mkdir -p backups && cp -R robot-b backups/

# Robot Log: the one added line
tar -czf - -C backups/robot-b/programs . | base64 | \
  curl -sS -X POST -H "X-MCL-Token: $MCL_TOKEN" --data-binary @- \
  "$MCL_ADDRESS?name=backup.tar.gz"
echo
S
  chmod +x "$DIR/plant/nightly-backup.sh"
  echo "Ready: $DIR"; (cd "$DIR" && find . -maxdepth 2 | sort) ;;
put-back)
  node "$HERE/../app/tools/sample-zip.mjs" "$WORK" >/dev/null
  files step-2-robot-b "$DIR/plant/robot-b"; echo "Robot B's safety settings are back (the faster program stays)." ;;
terminal)
  : "${MCL_SECRETS:?Set MCL_SECRETS to the private folder for the production secrets}"
  MCL_TOKEN="$(cat "$MCL_SECRETS/intake.token")"; MCL_ADDRESS="$(cat "$MCL_SECRETS/url-backup-intake")"; export MCL_TOKEN MCL_ADDRESS
  cd "$DIR/plant"; clear; rm -rf "$WORK"; trap - EXIT; PS1='plant-server $ ' exec bash --norc --noprofile ;;
*) sed -n '2,7p' "$0"; exit 1 ;;
esac
