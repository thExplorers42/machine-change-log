#!/bin/bash
# Run with ../tools/with-browser: rovo-say.sh "<message>" <out-prefix> [wait=40]
# Types a message into the open Rovo chat in the shared Safari window, sends it, waits, then prints the
# last reply and the buttons inside the chat panel, and saves a screenshot.
T="$(cd "$(dirname "$0")/../../../tools" && pwd)"
msg="$1"; p="$2"; wait="${3:-40}"
q=$(printf '%s' "$msg" | sed "s/'/\\\\'/g")
echo "type: $("$T/js" "(() => {
  const ed = document.querySelector('[data-testid=\"chat-input-wrapper\"] [contenteditable=\"true\"]');
  if (!ed) return 'no composer';
  ed.focus(); document.execCommand('insertText', false, '$q');
  return 'typed: ' + ed.innerText.trim();
})()")"
sleep 1
echo "send: $("$T/js" "(() => {
  const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') || x.textContent || '').trim() === 'Submit');
  if (!b) return 'no submit'; if (b.disabled) return 'submit disabled'; b.click(); return 'sent';
})()")"
sleep "$wait"
"$T/shot" "$p.png" >/dev/null
echo "reply: $("$T/js" "(() => {
  const groups = document.querySelectorAll('[data-testid=\"rovo-chat-message-group\"]');
  const last = groups[groups.length - 1];
  return last ? last.innerText.slice(-1500) : 'none';
})()")"
echo "chat buttons: $("$T/js" "(() => {
  const c = document.querySelector('[data-testid=\"conversation-assistant.ui.conversation-assistant\"]');
  return c ? [...c.querySelectorAll('button')].map(b => (b.getAttribute('aria-label') || b.textContent || '').trim()).filter(Boolean).join(' | ') : 'none';
})()")"
