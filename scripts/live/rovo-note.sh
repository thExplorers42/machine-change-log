#!/bin/bash
# Run with ../tools/with-browser: rovo-note.sh <issue-key> <out-prefix>
# The whole "draft a review note" journey in one locked run of the shared Safari window:
#   1. open the record and check the Machine change panel shows without a click;
#   2. press the panel's "Ask Rovo to draft a review note" and wait for the draft;
#   3. answer "Yes, post it." and wait for Rovo's own confirmation card;
#   4. press "Confirm selected" and wait for the result.
# Prints what it finds at each step and saves a screenshot after each one.
T="$(cd "$(dirname "$0")/../../../tools" && pwd)"
key="$1"; p="$2"
CHAT='document.querySelector("[data-testid=\"conversation-assistant.ui.conversation-assistant\"]")'
count_done() { "$T/js" "(() => { const c = $CHAT; return c ? [...c.querySelectorAll('button')].filter(b => (b.getAttribute('aria-label') || b.textContent).trim() === 'Good response').length : 0; })() + ''"; }
has_button() { "$T/js" "(() => { const c = $CHAT; return c ? [...c.querySelectorAll('button')].some(b => b.textContent.trim() === '$1') : false; })()"; }
last_reply() { "$T/js" "(() => { const g = document.querySelectorAll('[data-testid=\"rovo-chat-message-group\"]'); const l = g[g.length - 1]; return l ? l.innerText.slice(-${1:-600}) : 'none'; })()"; }
wait_for() {  # wait_for <seconds> <command...>: poll every 4 s until the command prints "true"
  local limit="$1"; shift; local t=0
  while [ $t -lt "$limit" ]; do [ "$("$@")" = "true" ] && return 0; sleep 4; t=$((t + 4)); done; return 1
}

# Screenshots fail while the Mac's screen is locked; the flow carries on without them (only a human check stops it).
snap() { "$T/shot" "$1" >/dev/null 2>&1 || echo "  (no screenshot: $(basename "$1"))"; }
"$T/look" "/browse/$key" "$p-0.png" 15 >/dev/null 2>&1; rc=$?; [ $rc -eq 3 ] && { echo "human check"; exit 3; }
echo "0 page: $("$T/js" 'location.pathname')"
echo "1 panel: $("$T/js" "(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Ask Rovo to draft a review note');
  if (b) b.scrollIntoView({ block: 'center' });
  const t = document.body.innerText;
  return 'rovoButton=' + !!b + ' waitingForSignOff=' + t.includes('Waiting for safety sign-off') + ' decisionNeeded=' + t.includes('Decision needed');
})()")"
sleep 2; snap "$p-1-panel.png"

echo "2 ask: $("$T/js" "(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Ask Rovo to draft a review note');
  if (!b) return 'no button'; b.click(); return 'clicked';
})()")"
sleep 6
done_before=$(count_done)
draft_done() { [ "$(count_done)" -gt "$done_before" ] && echo true || echo false; }
wait_for 150 draft_done || echo "2 (draft did not finish within 150 s)"
snap "$p-2-draft.png"
echo "2 draft ends: $(last_reply 300)"

echo "3 type: $("$T/js" "(() => {
  const ed = document.querySelector('[data-testid=\"chat-input-wrapper\"] [contenteditable=\"true\"]');
  if (!ed) return 'no composer';
  ed.focus(); document.execCommand('insertText', false, 'Yes, post it.'); return 'typed';
})()")"
sleep 1
echo "3 send: $("$T/js" "(() => {
  const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') || x.textContent || '').trim() === 'Submit');
  if (!b || b.disabled) return 'no submit'; b.click(); return 'sent';
})()")"
wait_for 120 has_button 'Confirm selected' || echo "3 (no confirmation card within 120 s)"
snap "$p-3-card.png"

done_before=$(count_done)
echo "4 confirm: $("$T/js" "(() => {
  const c = $CHAT; const b = c && [...c.querySelectorAll('button')].find(x => x.textContent.trim() === 'Confirm selected');
  if (!b) return 'no confirm button'; b.click(); return 'clicked';
})()")"
sleep 8
card_gone() { [ "$(has_button 'Confirm selected')" = false ] && [ "$(count_done)" -gt "$done_before" ] && echo true || echo false; }
wait_for 90 card_gone || echo "4 (no finished reply within 90 s)"
sleep 4; snap "$p-4-done.png"
echo "4 result: $(last_reply 500)"
