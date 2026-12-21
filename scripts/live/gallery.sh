#!/bin/bash
# Browser half of the submission gallery: one short run per story state, each under ../tools/with-browser.
# scripts/gallery.sh drives it (resets the site, sends the backups, makes the decisions between runs):
#   ../tools/with-browser scripts/live/gallery.sh <out-dir> night|decision|declined|restored <safety-key> <program-key>
# Every screenshot is taken on the production install, after mask.js has blurred the signed-in person's name,
# replaced the backup address and site host with placeholders, and hidden Jira's floating Rovo button.
# Raw captures go to <out-dir>; scripts/gallery-crop.py turns them into the submission images.
T="$(cd "$(dirname "$0")/../../../tools" && pwd)"; HERE="$(cd "$(dirname "$0")" && pwd)"
out="$1"; stage="$2"; S="$3"; P="$4"; mkdir -p "$out"
[ -n "$stage" ] && [ -n "$S" ] && [ -n "$P" ] || { sed -n '2,4p' "$0"; exit 1; }
APP=9c4d3b00-b07c-45c7-ae09-b188f42527d3; ENV="${MCL_ENV:-660d4df4-ccc4-40d3-9f86-5b99f7a52305}"   # production
CHAT='document.querySelector("[data-testid=\"conversation-assistant.ui.conversation-assistant\"]")'

go() { "$T/look" "$1" "$out/raw-$2.png" "${3:-${MCL_WAIT:-16}}" >/dev/null 2>&1; [ $? -eq 3 ] && { echo "human check"; exit 3; }; return 0; }
mask() { echo "  mask: $("$T/js" -f "$HERE/mask.js")"; }
snap() { sleep 1; mask; sleep 1; "$T/shot" "$out/$1.png" >/dev/null 2>&1 || echo "  (no screenshot: $1)"; }
click() {  # click <exact button or link text>
  "$T/js" "(() => { const b = [...document.querySelectorAll('button,a,[role=button]')].find(x => x.textContent.trim() === '$1'); if (!b) return 'not found: $1'; b.click(); return 'clicked $1'; })()"
}
tab() {  # select the tab whose text is <text>
  "$T/js" "(() => { const t = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === '$1'); if (!t) return 'no tab $1'; t.click(); return 'tab $1'; })()"
}
to_text() {  # to_text <exact text> [px above]: scroll so that text sits <px> below the top of its scroll area.
  # Headings win over other elements, so a status button with the same words is not picked.
  "$T/js" "(() => {
    const own = (sel) => [...document.querySelectorAll(sel)].filter((x) => x.children.length === 0 && x.textContent.trim() === '$1');
    const e = own('h1,h2,h3,h4,h5,h6')[0] || own('span,div,strong,p')[0];
    if (!e) return 'not found: $1';
    e.scrollIntoView({ block: 'start' });
    let p = e.parentElement;
    while (p && !(p.scrollHeight > p.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
    (p || document.scrollingElement).scrollBy(0, -(${2:-0}));
    return 'at $1';
  })()"
}
count_done() { "$T/js" "(() => { const c = $CHAT; return c ? [...c.querySelectorAll('button')].filter(b => (b.getAttribute('aria-label') || b.textContent).trim() === 'Good response').length : 0; })() + ''"; }

case "$stage" in
night)
  echo "1 Machines page"
  go "/jira/servicedesk/projects/MCL/apps/$APP/$ENV" machines
  snap g01-machines
  echo "  $(click 'Robot B')"; sleep 6
  snap g02-robot-b-differences

  echo "2 Safety record $S"
  go "/browse/$S" safety
  snap g03-safety-record
  echo "  $(to_text 'Waiting for safety sign-off' 150)"; sleep 2
  snap g04-safety-panel

  echo "3 Rovo drafts a review note"
  before=$(count_done)
  echo "  $(click 'Ask Rovo to draft a review note')"
  t=0; while [ $t -lt 150 ]; do sleep 5; t=$((t + 5)); [ "$(count_done)" -gt "$before" ] && break; done
  echo "  draft after about $t s"; sleep 2
  snap g05-rovo-draft

  echo "4 Program record $P"
  go "/browse/$P" program
  snap g06-program-record
  echo "  $(to_text 'Decision needed' -35)"; sleep 2   # differences, why it matters and the decision box
  snap g07-program-decision
  ;;
decision)
  echo "4b Program record $P: the decision"
  go "/browse/$P" program
  echo "  $(to_text 'Decision needed' -35)"; sleep 2   # differences, why it matters and the decision box
  snap g07-program-decision
  ;;
declined)
  echo "5 Safety record $S after the decline"
  go "/browse/$S" declined
  snap g08-restore-required
  echo "  $(to_text 'Attachments' 110)"; sleep 2
  snap g09-restore-kit
  ;;
restored)
  echo "6 Safety record $S after the restore backup"
  go "/browse/$S" restored
  echo "  $(to_text 'Restored' 150)"; sleep 2
  snap g10-restored

  echo "7 Machines page: both match; Robot B's timeline"
  go "/jira/servicedesk/projects/MCL/apps/$APP/$ENV" machines-after
  snap g11-machines-match
  echo "  $(click 'Robot B')"; sleep 6
  echo "  $(tab 'Timeline')"; sleep 3
  snap g12-robot-b-timeline

  echo "8 Settings"
  go "/jira/settings/apps/$APP/$ENV" settings
  echo "  $(to_text 'Backup address' 40)"; sleep 2
  snap g13-backup-address
  ;;
*) echo "unknown stage: $stage"; exit 1 ;;
esac
echo done
