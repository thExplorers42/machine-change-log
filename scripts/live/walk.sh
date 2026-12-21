#!/bin/bash
# The judge guide (submission/JUDGE-INSTALL.md) walked by hand on the production install: every step is a click or
# typed text in the real Jira UI of the shared Safari window, as a judge would do it. One short run per step:
#   ../tools/with-browser scripts/live/walk.sh <out-dir> <step> [args]
# Steps:
#   setup <secrets-dir>      Settings: Set up Machine Change Log, then read the backup address and the token
#                            (Show token) straight into <secrets-dir>; nothing secret is printed or captured.
#   sample                   Settings: Add sample cell
#   send <n>                 Settings: Send sample backup <n> of 3
#   sla                      The SLA settings page the setup banner links to
#   validator <key>          Status menu: Accept into baseline without a reason (the workflow must refuse)
#   accept <key> <reason>    Machine change panel: type the reason, press Accept into baseline
#   decline <key>            Approval panel: Decline
#   portal-approve <key> <portal-id>   Customer portal: Approve
#   history <machine>        Machines page: the machine's Safety configuration history
#   remove-slas              Project settings > SLAs: delete the two default SLAs (the setup banner suggests it)
#   remove-sample            Settings: Remove sample cell
# Screenshots are masked with mask.js and stay in <out-dir> (inside the git-ignored .dev/).
T="$(cd "$(dirname "$0")/../../../tools" && pwd)"; HERE="$(cd "$(dirname "$0")" && pwd)"
out="$1"; step="$2"; shift 2; mkdir -p "$out"
APP=9c4d3b00-b07c-45c7-ae09-b188f42527d3; ENV="${MCL_ENV:-660d4df4-ccc4-40d3-9f86-5b99f7a52305}"
SETTINGS="/jira/settings/apps/$APP/$ENV"; MACHINES="/jira/servicedesk/projects/MCL/apps/$APP/$ENV"

go() { "$T/look" "$1" "$out/raw-$2.png" "${3:-16}" >/dev/null 2>&1; [ $? -eq 3 ] && { echo "human check"; exit 3; }; return 0; }
snap() { sleep 1; echo "  mask: $("$T/js" -f "$HERE/mask.js")"; sleep 1; "$T/shot" "$out/$1.png" >/dev/null 2>&1 || echo "  (no screenshot: $1)"; }
click() {  # click <exact text of a button, link or menu item>
  "$T/js" "(() => { const b = [...document.querySelectorAll('button,a,[role=button],[role=menuitem],[role=option]')].filter(x => x.textContent.trim() === '$1').pop(); if (!b) return 'not found: $1'; b.scrollIntoView({ block: 'center' }); b.click(); return 'clicked $1'; })()"
}
has() { "$T/js" "document.body.innerText.includes('$1')"; }
wait_text() {  # wait_text <seconds> <text>
  local t=0; while [ "$t" -lt "$1" ]; do [ "$(has "$2")" = true ] && return 0; sleep 3; t=$((t + 3)); done; return 1
}
run_js() { local f="$out/.step.js"; cat > "$f"; "$T/js" -f "$f"; rm -f "$f"; }

case "$step" in
setup)
  sec="$1"; [ -d "$sec" ] || { echo "no secrets dir"; exit 1; }
  go "$SETTINGS" settings
  if [ "$(has 'was deleted')" = true ]; then echo "  warning shown: $("$T/js" "(document.body.innerText.match(/The project \\w+ was deleted/) || ['?'])[0]")"; fi
  echo "  setup card: $(has 'Set up Machine Change Log')"
  snap w01-setup-card
  echo "  $(click 'Set up Machine Change Log')"
  if wait_text 150 'Change records go to the service project'; then echo "  set up"; else
    echo "  setup did not finish: $("$T/js" "(document.body.innerText.match(/Setup stopped[^\\n]*/) || ['no error shown'])[0]")"; snap w02-setup-failed; exit 1; fi
  echo "  SLA note: $(has 'two default SLAs')"
  # The backup address and the token go straight into private files; only their lengths are printed. The address is
  # read before mask.js runs, because the mask replaces it with a placeholder in the page.
  run_js > "$sec/url-backup-intake-page" <<'JS'
(() => { const m = document.body.innerText.match(/https:\/\/[a-z0-9.-]+\.(?:webtrigger\.atlassian\.app|atlassian-dev\.net)\/[^\s"'?]*/); return m ? m[0] : ''; })()
JS
  snap w02-set-up
  echo "  $(click 'Show token')"
  wait_text 30 'Token shown below' || echo "  (token not shown)"
  run_js > "$sec/intake.token" <<'JS'
(() => { const m = document.body.innerText.match(/X-MCL-Token: ([A-Za-z0-9_-]{20,})"/); return m ? m[1] : ''; })()
JS
  chmod 600 "$sec/url-backup-intake-page" "$sec/intake.token"
  echo "  saved address ($(tr -d '\n' < "$sec/url-backup-intake-page" | wc -c | tr -d ' ') chars) and token ($(tr -d '\n' < "$sec/intake.token" | wc -c | tr -d ' ') chars)"
  go "$SETTINGS" settings-again 12   # reload, so the token is hidden again before any screenshot
  ;;
sample)
  go "$SETTINGS" settings
  echo "  $(click 'Add sample cell')"
  wait_text 120 'Send sample backup 1 of 3' && echo "  sample cell added" || echo "  (no next-backup button)"
  echo "  message: $(has 'Robot A and Robot B were added')"
  snap w03-sample-cell
  ;;
send)
  n="$1"; go "$SETTINGS" settings
  echo "  $(click "Send sample backup $n of 3")"
  if [ "$n" -lt 3 ]; then next="Send sample backup $((n + 1)) of 3"; else next='All 3 sample backups were sent'; fi
  wait_text 120 "$next" && echo "  sent" || echo "  (no sign that it was sent)"
  echo "  message: $("$T/js" "(document.body.innerText.match(/Sent: [^\\n]*/) || ['none'])[0].slice(0, 200)")"
  snap "w04-sent-$n"
  ;;
sla)
  go "/jira/servicedesk/projects/MCL/settings/sla" sla 16
  echo "  page: $("$T/js" 'document.title')"
  echo "  shows SLAs: $(has 'Time to resolution')"
  snap w05-sla-settings
  ;;
validator)
  key="$1"; go "/browse/$key" "validator-$key"
  echo "  status button: $("$T/js" "(() => { const b = document.querySelector('[data-testid*=\"status-button\"]') || [...document.querySelectorAll('button')].find(x => x.textContent.trim().startsWith('Under review')); if (!b) return 'not found'; b.click(); return 'opened ' + b.textContent.trim(); })()")"
  sleep 3
  # The menu item reads "Accept into baseline → Accepted into baseline"; the panel's own button (disabled without a
  # reason) has the bare text, so pick the item that names the target status too.
  echo "  $("$T/js" "(() => { const i = [...document.querySelectorAll('[role=menuitem],[role=option],button,[role=button]')].filter(x => x.textContent.trim().startsWith('Accept into baseline') && x.textContent.includes('Accepted into baseline')).pop(); if (!i) return 'no menu item'; i.click(); return 'chose Accept into baseline in the status menu'; })()")"
  sleep 4
  if wait_text 30 'Record why this change is acceptable'; then echo "  refused: $("$T/js" "(document.body.innerText.match(/Record why this change is acceptable[^\\n]*/) || [''])[0]")"; else echo "  (no refusal shown)"; fi
  snap "w06-validator-$key"
  "$T/js" "document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) || 'esc'" >/dev/null
  ;;
accept)
  key="$1"; reason="$2"; go "/browse/$key" "accept-$key"
  REASON="$reason" run_js <<JS
(() => {
  const ta = document.querySelector('textarea[placeholder^="Why is this change acceptable"]');
  if (!ta) return 'no reason field';
  ta.scrollIntoView({ block: 'center' }); ta.focus();
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, $(printf '%s' "$reason" | jq -Rs .));
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  return 'typed the reason';
})()
JS
  sleep 2
  echo "  $(click 'Accept into baseline')"
  wait_text 60 'Accepted into baseline' && echo "  accepted" || echo "  (no Accepted into baseline yet)"
  sleep 3; snap "w07-accepted-$key"
  ;;
decline)
  key="$1"; go "/browse/$key" "decline-$key"
  echo "  $(click 'Decline')"
  sleep 4
  # Some sites ask to confirm in a dialog.
  echo "  dialog: $("$T/js" "(() => { const d = document.querySelector('[role=dialog]'); if (!d) return 'none'; const b = [...d.querySelectorAll('button')].find(x => x.textContent.trim() === 'Decline'); if (!b) return 'dialog without Decline: ' + d.innerText.slice(0, 120); b.click(); return 'confirmed'; })()")"
  wait_text 60 'Restore required' && echo "  declined: Restore required" || echo "  (status not changed yet)"
  sleep 3; snap "w08-declined-$key"
  ;;
portal-approve)
  key="$1"; portal="$2"; go "/servicedesk/customer/portal/$portal/$key" "portal-$key" 35   # the portal is a separate app and loads slowly
  echo "  page: $("$T/js" "document.body.innerText.slice(0, 160).replace(/\\s+/g, ' ')")"
  snap "w09-portal-$key"
  echo "  $(click 'Approve')"
  sleep 4
  echo "  dialog: $("$T/js" "(() => { const d = document.querySelector('[role=dialog]'); if (!d) return 'none'; const b = [...d.querySelectorAll('button')].find(x => x.textContent.trim() === 'Approve'); if (!b) return 'dialog without Approve'; b.click(); return 'confirmed'; })()")"
  sleep 6
  echo "  after: $("$T/js" "(document.body.innerText.match(/(Approved|You approved|approved this)[^\\n]*/i) || ['no approval text'])[0].slice(0, 160)")"
  snap "w10-portal-approved-$key"
  ;;
history)
  m="$1"; go "$MACHINES" machines
  echo "  $(click "$m")"; sleep 6
  echo "  $("$T/js" "(() => { const t = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Safety configuration history'); if (!t) return 'no history tab'; t.click(); return 'history tab'; })()")"
  sleep 4
  echo "  versions: $("$T/js" "(() => { const t = document.querySelector('[role=tabpanel]'); return t ? t.innerText.replace(/\\s+/g, ' ').slice(0, 400) : 'no panel'; })()")"
  snap "w11-history-$(echo "$m" | tr ' A-Z' '-a-z')"
  ;;
remove-slas)
  # What the setup banner suggests: Machine Change Log does not use the two default SLAs of a new service project.
  go "/jira/servicedesk/projects/MCL/settings/sla" sla 22
  for _ in 1 2; do
    echo "  menu: $("$T/js" "(() => { const b = document.querySelector('[data-testid*=\"summary-with-actions.dropdown\"]'); if (!b) return 'no SLA left'; b.click(); return 'opened'; })()")"
    sleep 2
    echo "  item: $("$T/js" "(() => { const i = [...document.querySelectorAll('[role=menuitem]')].find(x => x.textContent.trim() === 'Delete'); if (!i) return 'no Delete item'; i.click(); return 'chose Delete'; })()")"
    sleep 2
    # Jira's onboarding popovers are dialogs too: find the one that has a Delete button.
    echo "  confirm: $("$T/js" "(() => { const d = [...document.querySelectorAll('[role=dialog]')].find(x => x.innerText.includes('Delete Metric')); const b = d && [...d.querySelectorAll('button')].find(x => x.textContent.trim() === 'Confirm'); if (!b) return 'no Delete Metric dialog'; b.click(); return 'deleted'; })()")"
    sleep 5
  done
  echo "  SLAs left: $("$T/js" "document.querySelectorAll('[data-testid*=\"summary-with-actions.dropdown\"]').length + ''")"
  snap w13-slas-removed
  ;;
remove-sample)
  go "$SETTINGS" settings
  echo "  $(click 'Remove sample cell')"
  wait_text 90 'Add sample cell' && echo "  removed" || echo "  (sample cell still there)"
  echo "  message: $("$T/js" "(document.body.innerText.match(/Removed [^\\n]*/) || ['none'])[0]")"
  snap w12-sample-removed
  ;;
*) echo "unknown step: $step"; exit 1 ;;
esac
echo done
