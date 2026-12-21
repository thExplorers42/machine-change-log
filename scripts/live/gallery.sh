#!/bin/bash
# Browser half of the submission gallery: one short run per story state, each under ../tools/with-browser.
# scripts/gallery.sh drives it (resets the site, sends the backups, makes the decisions between runs):
#   ../tools/with-browser scripts/live/gallery.sh <out-dir> night|decision|declined|restored <safety-key> <program-key>
# Every screenshot is taken on the production install, after mask.js has blurred the signed-in person's name,
# replaced the backup address and site host with placeholders, and hidden Jira's floating Rovo button.
# Raw captures go to <out-dir>; scripts/gallery-crop.py turns them into the submission images.
out="$1"; stage="$2"; S="$3"; P="$4"; mkdir -p "$out"
[ -n "$stage" ] && [ -n "$S" ] && [ -n "$P" ] || { sed -n '2,4p' "$0"; exit 1; }
source "$(dirname "$0")/lib.sh"
CHAT='document.querySelector("[data-testid=\"conversation-assistant.ui.conversation-assistant\"]")'
count_done() { "$T/js" "(() => { const c = $CHAT; return c ? [...c.querySelectorAll('button')].filter(b => (b.getAttribute('aria-label') || b.textContent).trim() === 'Good response').length : 0; })() + ''"; }

case "$stage" in
night)
  echo "1 Machines page"
  go "$MACHINES" machines; await "Last backup"; skip_tour
  snap g01-machines
  echo "  $(click 'Robot B')"; await "Safety checksum"; sleep 4
  snap g02-robot-b-differences

  echo "2 Safety record $S"
  go "/browse/$S" safety; await "Waiting for safety sign-off"; skip_tour
  snap g03-safety-record
  echo "  $(to_text 'Waiting for safety sign-off' 130)"; sleep 2
  snap g04-safety-panel

  echo "3 Rovo drafts a review note"
  before=$(count_done)
  echo "  $(click 'Ask Rovo to draft a review note')"
  t=0; while [ $t -lt 150 ]; do sleep 5; t=$((t + 5)); [ "$(count_done)" -gt "$before" ] && break; done
  echo "  draft after about $t s"; sleep 2
  snap g05-rovo-draft

  echo "4 Program record $P"
  go "/browse/$P" program; await "Decision needed"; skip_tour
  snap g06-program-record
  echo "  $(to_text 'Decision needed' 130)"; sleep 2   # differences, why it matters and the decision box
  snap g07-program-decision
  ;;
decision)
  echo "4b Program record $P: the decision"
  go "/browse/$P" program; await "Decision needed"; skip_tour
  echo "  $(to_text 'Decision needed' 130)"; sleep 2   # differences, why it matters and the decision box
  snap g07-program-decision
  ;;
declined)
  echo "5 Safety record $S after the decline"
  go "/browse/$S" declined; await "Put the robot back with"
  snap g08-restore-required
  echo "  $(to_text 'Attachments' 110)"; sleep 2
  snap g09-restore-kit
  ;;
restored)
  echo "6 Safety record $S after the restore backup"
  go "/browse/$S" restored; await "A later backup matched"
  echo "  $(to_text 'Restored' 130)"; sleep 2
  snap g10-restored

  echo "7 Machines page: both match; Robot B's timeline"
  go "$MACHINES" machines-after; await "Last backup"; skip_tour
  snap g11-machines-match
  echo "  $(click 'Robot B')"; await "Safety checksum"; sleep 4
  snap g12-robot-b-timeline

  echo "8 Settings"
  go "$SETTINGS" settings; await "Connect your backup script"; skip_tour
  snap g13-backup-address
  ;;
*) echo "unknown stage: $stage"; exit 1 ;;
esac
echo done
