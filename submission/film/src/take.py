#!/usr/bin/env python3
"""One take of the Machine Change Log film, in the shared background Safari window.

  take.py <take> [--norec]      takes: night, rovo, decline, program, restored, machines, warm

Rules it keeps (apps/tools/README.md, apps/SHARED-BRIEF.md):
- holds apps/tools/.browser.lock for the whole take (kept fresh, so it never looks stale) and releases it after;
- never activates Safari and only drives Atlassian or blank tabs of the shared window (the user's WhatsApp tab is
  never touched);
- at most one page load every 20 s across all threads (apps/tools/.last-nav); stops at a human-check page.
Recording: winrec (ScreenCaptureKit) records only that window, without the mouse pointer. Clicks and typing are done
in the page by script; every click target is logged (events.jsonl) so the edit can draw a pointer on it.
The privacy mask (film-mask.js) blurs the signed-in person's name and avatar and other apps' projects in the sidebar.
"""
import json, os, re, shutil, subprocess, sys, tempfile, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.dirname(HERE)
RAW = os.path.join(FILM, 'raw')
TOOLS = os.path.abspath(os.path.join(FILM, '../../../tools'))
LOCK, LASTNAV = os.path.join(TOOLS, '.browser.lock'), os.path.join(TOOLS, '.last-nav')
WIN = open(os.path.join(TOOLS, '.safari-window-id')).read().strip()
WINREC = os.path.join(RAW, 'bin', 'winrec')
MASK = open(os.path.join(HERE, 'film-mask.js')).read()
HELPERS = open(os.path.join(HERE, 'film-helpers.js')).read()
APP, ENV = '9c4d3b00-b07c-45c7-ae09-b188f42527d3', '660d4df4-ccc4-40d3-9f86-5b99f7a52305'
MACHINES = f'/jira/servicedesk/projects/MCL/apps/{APP}/{ENV}'
_site = [l.split('=', 1)[1].strip().strip('"') for l in open(os.path.join(FILM, '../../../../codegeist-context/.env'))
         if l.startswith('FORGE_TEST_SITE=')][0]
SITE = 'https://' + _site.replace('https://', '').split('/')[0]
SAFETY, PROGRAM = 'Robot B: safety configuration differs from sign-off', 'Robot B: program pulley_v3 changed'
REASON = "Faster pulley moves keep the cycle time after the night's stops; checked on the cell, no collisions."


class Stop(Exception):
    pass


class Take:
    def __init__(self, name, record=True):
        self.name, self.record = name, record
        self.dir = os.path.join(RAW, name)
        os.makedirs(self.dir, exist_ok=True)
        self.ev_f = open(os.path.join(self.dir, 'events.jsonl'), 'a')
        self.rec = None
        self.have_lock = False

    # ---------- bookkeeping
    def ev(self, kind, **kw):
        kw = {'t': round(time.time(), 3), 'kind': kind, **kw}
        self.ev_f.write(json.dumps(kw) + '\n')
        self.ev_f.flush()
        short = {k: v for k, v in kw.items() if k not in ('t', 'kind')}
        print(f"[{time.strftime('%H:%M:%S')}] {kind} {json.dumps(short)[:220]}", flush=True)

    def lock(self):
        for i in range(400):
            try:
                os.mkdir(LOCK)
                self.have_lock = True
                break
            except FileExistsError:
                try:
                    if time.time() - os.stat(LOCK).st_mtime > 600:
                        shutil.rmtree(LOCK, ignore_errors=True)
                        continue
                except FileNotFoundError:
                    continue
                if i % 15 == 0:
                    print('waiting for the browser lock ...', flush=True)
                time.sleep(2)
        if not self.have_lock:
            raise Stop('browser busy for too long')
        os.environ['BROWSER_LOCK_HELD'] = '1'

        def keep():
            while self.have_lock:
                try:
                    os.utime(LOCK)
                except OSError:
                    pass
                time.sleep(20)
        threading.Thread(target=keep, daemon=True).start()
        self.ev('lock')

    def unlock(self):
        if self.have_lock:
            self.have_lock = False
            shutil.rmtree(LOCK, ignore_errors=True)
            self.ev('unlock')

    # ---------- Safari, only our window and only work tabs
    def osa(self, script, timeout=90):
        r = subprocess.run(['osascript', '-e', script], capture_output=True, text=True, timeout=timeout)
        return r.stdout.strip()

    def worktab(self):
        self.osa(f'''tell application "Safari"
  set w to window id {WIN}
  set u to ""
  try
    set u to URL of current tab of w
  end try
  if u contains "atlassian.net" or u contains "atlassian.com" or u is "about:blank" or u is "" then return
  repeat with t in tabs of w
    if URL of t contains "atlassian.net" then
      set current tab of w to t
      return
    end if
  end repeat
  set t to make new tab at end of tabs of w with properties {{URL:"about:blank"}}
  set current tab of w to t
end tell''')

    def js(self, code, timeout=90):
        with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as f:
            f.write(code)
            p = f.name
        try:
            script = f'''set js to read POSIX file "{p}" as «class utf8»
tell application "Safari"
  set u to ""
  try
    set u to URL of current tab of window id {WIN}
  end try
  if not (u contains "atlassian.net" or u contains "atlassian.com" or u is "about:blank" or u is "") then return "__NOT_WORK_TAB__"
  return do JavaScript js in current tab of window id {WIN}
end tell'''
            out = self.osa(script, timeout)
            if out == '__NOT_WORK_TAB__':
                self.worktab()
                out = self.osa(script, timeout)
            return out
        finally:
            os.unlink(p)

    def text_has(self, s):
        return self.js(f"document.body ? document.body.innerText.includes({json.dumps(s)}) + '' : 'false'") == 'true'

    def human_check(self):
        t = self.js("document.title + ' ' + (document.body ? document.body.innerText.slice(0, 400) : '')")
        if re.search(r'confirm you are human|verify you are human|captcha', t, re.I):
            self.ev('human-check')
            raise Stop('Atlassian is showing a human-check page. Not touching it; stopping.')

    def install(self):
        """Mask and helpers, as soon as the new document has a body."""
        r = self.js(f"(() => {{ if (!document.body) return 'nobody'; const a = {MASK}; const b = {HELPERS}; return a + ' / ' + b; }})()")
        return r

    def nav(self, path, until=None, timeout=60):
        url = path if path.startswith('http') else SITE + path
        try:
            last = int(open(LASTNAV).read().strip() or 0)
        except (FileNotFoundError, ValueError):
            last = 0
        gap = time.time() - last
        if gap < 20:
            time.sleep(20 - gap)
        open(LASTNAV, 'w').write(str(int(time.time())))
        self.worktab()
        self.js("window.__filmOld = 1; 'marked'")
        self.osa(f'tell application "Safari" to set URL of current tab of window id {WIN} to "{url}"')
        self.ev('nav', path=path)
        end = time.time() + timeout
        installed = False
        while time.time() < end:
            st = self.js("(window.__filmOld ? 'old' : (document.body ? document.readyState : 'nobody'))")
            if st not in ('old', 'nobody', ''):
                r = self.install()
                if 'installed' in r or 'already' in r:
                    installed = True
                    self.ev('masked', result=r)
                    break
            time.sleep(0.25)
        if not installed:
            self.ev('mask-failed')
        self.human_check()
        if until:
            return self.wait_text(until, max(5, end - time.time()))
        return True

    def wait_text(self, s, timeout=60, every=0.5):
        end = time.time() + timeout
        while time.time() < end:
            if self.text_has(s):
                self.ev('seen', text=s)
                return True
            time.sleep(every)
        self.ev('not-seen', text=s)
        return False

    def wait_js(self, expr, timeout=60, every=0.5, label=''):
        end = time.time() + timeout
        while time.time() < end:
            if self.js(expr) == 'true':
                self.ev('ok', what=label or expr[:80])
                return True
            time.sleep(every)
        self.ev('timeout', what=label or expr[:80])
        return False

    # ---------- page actions (helpers live in film-helpers.js as window.__film)
    def call(self, fn, *args):
        a = ', '.join(json.dumps(x) for x in args)
        return self.js(f"(() => {{ if (!window.__film) {{ const b = {HELPERS}; }} try {{ return String(window.__film.{fn}({a})); }} catch (e) {{ return 'ERR ' + e; }} }})()")

    def scroll_to(self, finder, arg, offset=120, ms=1400, label=''):
        r = self.call('scrollTo', finder, arg, offset, ms)
        self.ev('scroll', target=label or arg, result=r, ms=ms)
        time.sleep(ms / 1000 + 0.3)
        return r

    def aim_click(self, finder, arg, label='', pre=0.9, scroll=False):
        r = self.call('rect', finder, arg, scroll)
        if not r.startswith('['):
            self.ev('click-target-missing', target=label or arg, result=r)
            return False
        self.ev('aim', target=label or arg, rect=json.loads(r))
        time.sleep(pre)
        r2 = self.call('click', finder, arg)
        self.ev('click', target=label or arg, result=r2, rect=json.loads(r))
        return r2.startswith('clicked')

    def type_into(self, finder, arg, text, cps=13, label=''):
        r = self.call('rect', finder, arg, False)
        if r.startswith('['):
            self.ev('aim', target=label or arg, rect=json.loads(r))
            time.sleep(0.9)
            self.ev('click', target=label or arg, rect=json.loads(r), result='focus')
        r2 = self.call('type', finder, arg, text, cps)
        self.ev('type', target=label or arg, text=text, result=r2)
        self.wait_js("(window.__film && window.__film.typing === false) + ''", timeout=len(text) / cps * 3 + 10, every=0.3, label='typed')
        return r2

    def hold(self, s, why=''):
        self.ev('hold', s=s, why=why)
        time.sleep(s)

    def shot(self, name):
        p = os.path.join(self.dir, name + '.png')
        subprocess.run([os.path.join(TOOLS, 'shot'), p], capture_output=True, text=True, timeout=60)
        return p

    # ---------- recording
    def rec_start(self):
        if not self.record:
            return
        metrics = self.js("JSON.stringify({iw: innerWidth, ih: innerHeight, ow: outerWidth, oh: outerHeight, dpr: devicePixelRatio})")
        self.ev('metrics', **json.loads(metrics))
        mov = os.path.join(self.dir, 'take.mov')
        self.rec_log = open(os.path.join(self.dir, 'winrec.log'), 'w')
        self.rec = subprocess.Popen([WINREC, WIN, mov, '900'], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        line = ''
        end = time.time() + 20
        while time.time() < end:
            line = self.rec.stdout.readline()
            self.rec_log.write(line)
            if line.startswith('STARTED'):
                self.ev('rec-start', epoch=float(line.split()[1]))
                return
        raise Stop('recorder did not start: ' + line)

    def rec_stop(self):
        if not self.rec:
            return
        mov = os.path.join(self.dir, 'take.mov')
        open(mov + '.stop', 'w').close()
        out, _ = self.rec.communicate(timeout=60)
        self.rec_log.write(out)
        self.rec_log.close()
        self.ev('rec-stop', log=out.strip().splitlines()[-1] if out.strip() else '')
        self.rec = None


# ------------------------------------------------------------------------------------------------ the takes
def warm(tk):
    """Not filmed: open each page once, so the filmed loads are quick (first loads take 15-25 s)."""
    tk.nav('/browse/MCL-1', until='Waiting for safety sign-off', timeout=90)
    tk.nav('/browse/MCL-2', until='Decision needed', timeout=90)
    for i in range(5):
        tk.nav('/jira/servicedesk/projects/MCL/queues', timeout=60)
        ok = tk.wait_text(SAFETY, 25) and tk.wait_text(PROGRAM, 5)
        if ok:
            break
    tk.ev('queue-ready', ok=ok)


def night(tk):
    tk.rec_start()
    tk.nav('/jira/servicedesk/projects/MCL/queues', timeout=60)
    tk.wait_text(SAFETY, 40)
    tk.wait_text(PROGRAM, 10)
    tk.hold(5, 'queue with both records')
    tk.aim_click('link', SAFETY, label='safety record in the queue')
    tk.wait_text('Safety differences', 40)
    tk.wait_text('Waiting for safety sign-off', 40)
    tk.hold(4, 'safety record: title, status, approval')
    tk.scroll_to('heading', 'Safety differences', offset=90, ms=1800)
    tk.hold(7, 'the not-assigned rows')
    tk.scroll_to('cell', 'Reduced mode: tool speed limit', offset=260, ms=1500)
    tk.hold(6, 'speed limit and checksum rows')
    tk.scroll_to('text', 'Waiting for safety sign-off', offset=110, ms=1800)
    tk.hold(5, 'panel status')
    tk.scroll_to('heading', 'Why it matters', offset=100, ms=1600)
    tk.hold(7, 'why it matters, with sources')
    tk.rec_stop()


def rovo(tk):
    tk.rec_start()
    tk.nav('/browse/MCL-1', until='Ask Rovo to draft a review note', timeout=90)
    tk.hold(2, 'record')
    tk.scroll_to('button', 'Ask Rovo to draft a review note', offset=300, ms=1600)
    tk.hold(1.5)
    n0 = tk.call('goodResponses')
    tk.aim_click('button', 'Ask Rovo to draft a review note')
    tk.wait_js(f"(window.__film.goodResponses() > {int(n0) if n0.isdigit() else 0}) + ''", timeout=180, every=1, label='draft done')
    tk.hold(3, 'draft end')
    tk.call('chatScroll', 'top', 1)
    tk.hold(2, 'draft top')
    tk.call('chatScroll', 'bottom', 9000)
    tk.hold(10.5, 'read the draft')
    tk.type_into('composer', '', 'Yes, post it.', cps=12, label='Rovo message box')
    tk.hold(0.6)
    tk.aim_click('submit', '', label='send', pre=0.7)
    tk.wait_js("window.__film.chatButton('Confirm selected') + ''", timeout=150, every=1, label='confirmation card')
    tk.hold(2.5, 'card')
    tk.call('chatScroll', 'bottom', 600)
    tk.hold(1.5)
    n1 = tk.call('goodResponses')
    tk.aim_click('chatbutton', 'Confirm selected')
    tk.wait_js(f"(!window.__film.chatButton('Confirm selected') && window.__film.goodResponses() > {int(n1) if n1.isdigit() else 0}) + ''", timeout=120, every=1, label='posted')
    tk.hold(4, 'Rovo says it posted the note')
    tk.call('chatScroll', 'bottom', 600)
    tk.hold(2)
    tk.scroll_to('text', 'Review note (drafted with Rovo', offset=140, ms=2000)
    tk.hold(6, 'the internal note on the record')
    tk.rec_stop()


def decline(tk):
    tk.rec_start()
    tk.nav('/browse/MCL-1', until='Waiting for safety sign-off', timeout=90)
    tk.ev('close-rovo', result=tk.call('closeRovo'))
    tk.hold(2, 'record')
    tk.scroll_to('heading', 'Activity', offset=70, ms=2200)
    tk.wait_text('Review note (drafted with Rovo', 20)
    tk.hold(1)
    tk.scroll_to('text', 'Review note (drafted with Rovo', offset=150, ms=1200)
    tk.hold(7, 'the internal note on the record')
    tk.scroll_to('top', '', offset=0, ms=1800)
    tk.hold(2, 'record, approval panel')
    tk.aim_click('button', 'Decline', label='Decline')
    time.sleep(3)
    r = tk.call('confirmDialog', 'Decline')
    tk.ev('dialog', result=r)
    tk.wait_text('Restore required', 60)
    tk.hold(4, 'Restore required')
    tk.scroll_to('heading', 'Attachments', offset=110, ms=1800)
    tk.hold(5, 'restore kit attachment')
    tk.scroll_to('heading', 'Machine change', offset=80, ms=1800)
    tk.hold(7, 'panel: the next backup verifies the restore')
    tk.rec_stop()


def program(tk):
    tk.rec_start()
    tk.nav('/browse/MCL-2', until='Decision needed', timeout=90)
    tk.call('closeRovo')
    tk.hold(3, 'program record')
    tk.scroll_to('heading', 'Program differences', offset=90, ms=1600)
    tk.hold(5, 'three moves faster')
    tk.scroll_to('top', '', offset=0, ms=1200)
    tk.hold(1)
    if not tk.aim_click('status', 'Under review', label='status menu'):
        raise Stop('no "Under review" status button on MCL-2')
    time.sleep(2.5)
    if not tk.aim_click('menuitem', 'Accept into baseline', label='Accept into baseline (status menu)'):
        tk.ev('menu', items=tk.js("JSON.stringify([...document.querySelectorAll('[role=menuitem],[role=option],[role=menu] button,[role=listbox] *')].map(e => e.innerText.trim()).filter(Boolean).slice(0, 20))"))
        tk.call('escape')
        raise Stop('no "Accept into baseline" item in the status menu; nothing was changed')
    ok = tk.wait_text('Record why this change is acceptable', 40)
    tk.hold(4 if ok else 1, 'Transition failed')
    tk.call('escape')
    tk.hold(1)
    tk.scroll_to('textarea', 'Why is this change acceptable', offset=260, ms=1800)
    tk.hold(1)
    tk.type_into('textarea', 'Why is this change acceptable', REASON, cps=16, label='reason')
    tk.hold(1.2)
    tk.aim_click('button', 'Accept into baseline', label='Accept into baseline (panel)')
    tk.wait_text('Accepted into baseline', 60)
    tk.hold(3)
    tk.scroll_to('top', '', offset=0, ms=1400)
    tk.hold(5, 'status: Accepted into baseline')
    tk.rec_stop()


def restored(tk):
    tk.rec_start()
    tk.nav('/browse/MCL-1', until='Restored', timeout=90)
    tk.call('closeRovo')
    tk.hold(4, 'status Restored')
    tk.scroll_to('heading', 'Machine change', offset=80, ms=1800)
    tk.hold(6, 'panel: restored by the next backup')
    tk.rec_stop()


def machines(tk):
    tk.rec_start()
    tk.nav(MACHINES, until='Both machines match', timeout=90)
    tk.hold(5, 'every machine matches')
    tk.aim_click('link', 'Robot B', label='Robot B')
    tk.wait_text('Timeline', 40)
    tk.hold(1.5)
    tk.aim_click('tab', 'Timeline', label='Timeline tab')
    time.sleep(2)
    tk.hold(5, 'timeline top')
    tk.scroll_to('bottom', '', offset=0, ms=5000)
    tk.hold(5, 'timeline end')
    tk.rec_stop()


TAKES = {'warm': warm, 'night': night, 'rovo': rovo, 'decline': decline, 'program': program, 'restored': restored,
         'machines': machines}

if __name__ == '__main__':
    name = sys.argv[1]
    tk = Take(name, record='--norec' not in sys.argv and name != 'warm')
    code = 0
    try:
        tk.lock()
        tk.worktab()
        TAKES[name](tk)
    except Stop as e:
        print('STOP:', e, flush=True)
        code = 3
    except Exception as e:
        tk.ev('error', error=repr(e))
        code = 1
    finally:
        try:
            tk.rec_stop()
        except Exception as e:
            print('rec_stop:', e)
        tk.unlock()
    sys.exit(code)
