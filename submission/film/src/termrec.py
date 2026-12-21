#!/usr/bin/env python3
"""Records a real terminal session in a pseudo-terminal as an asciicast v2 file: the program's real output with its
real timing. Commands are typed into the session by this script, one key at a time, at a person's pace.

Used for the film's terminal beats (the plant's backup script, the integrator's MCP client). Nothing is shown on the
Mac's screen; the edit draws the terminal from the .cast file.

  termrec.py <out.cast> <steps.json>
steps.json: {"argv": [...], "cwd": "...", "env": {...}, "unset": [...], "cols": 100, "rows": 30, "steps": [
  {"wait": "<regex on output after the last key typed>", "timeout": 30, "anywhere": false} | {"sleep": 1.5} | {"type": "text", "cps": 14} |
  {"key": "enter" | "ctrl-c" | "ctrl-d" | "esc" | "down" | "up"} | {"idle": 3.0, "timeout": 120}]}
Values in "env" that start with "@file:" are read from that file (secrets never appear in steps.json or output).
"""
import codecs, fcntl, json, os, pty, random, re, select, struct, sys, termios, time

ANSI = re.compile(r'\x1b\[[0-?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[()][0-9A-Za-z]|\x1b[=>78DEHMNOZc]')
KEYS = {'enter': '\r', 'ctrl-c': '\x03', 'ctrl-d': '\x04', 'esc': '\x1b', 'down': '\x1b[B', 'up': '\x1b[A', 'tab': '\t'}


def main():
    out_path, steps_path = sys.argv[1], sys.argv[2]
    cfg = json.load(open(steps_path))
    env = dict(os.environ)
    for k in cfg.get('unset', []):
        env.pop(k, None)
    for k, v in cfg.get('env', {}).items():
        env[k] = open(v[6:]).read().strip() if isinstance(v, str) and v.startswith('@file:') else v
    cols, rows = cfg.get('cols', 100), cfg.get('rows', 30)
    pid, fd = pty.fork()
    if pid == 0:
        os.chdir(cfg.get('cwd', os.getcwd()))
        os.execvpe(cfg['argv'][0], cfg['argv'], env)
    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack('HHHH', rows, cols, 0, 0))
    t0 = time.time()
    out = open(out_path, 'w')
    out.write(json.dumps({'version': 2, 'width': cols, 'height': rows, 'timestamp': int(t0),
                          'env': {'TERM': env.get('TERM', 'xterm-256color')}}) + '\n')
    dec = codecs.getincrementaldecoder('utf-8')('replace')
    state = {'buf': '', 'last': time.time(), 'alive': True}

    def pump(timeout):
        if not state['alive']:
            time.sleep(timeout)
            return False
        r, _, _ = select.select([fd], [], [], timeout)
        if not r:
            return True
        try:
            data = os.read(fd, 65536)
        except OSError:
            state['alive'] = False
            return False
        if not data:
            state['alive'] = False
            return False
        s = dec.decode(data)
        if s:
            out.write(json.dumps([round(time.time() - t0, 4), 'o', s]) + '\n')
            out.flush()
            state['buf'] += s
            state['last'] = time.time()
        return True

    def screen_text():
        # Cursor-forward moves stand for spaces (TUIs such as Ink draw gaps between words that way).
        s = re.sub(r'\x1b\[(\d*)C', lambda m: ' ' * int(m.group(1) or 1), state['buf'])
        return ANSI.sub('', s)

    def log(msg):
        print(f'[{time.time() - t0:7.2f}] {msg}', flush=True)

    for st in cfg['steps']:
        if 'wait' in st:
            # By default only output that arrives after the previous step counts (a prompt seen before is not new).
            end, ok = time.time() + st.get('timeout', 30), False
            mark = 0 if st.get('anywhere') else state.get('mark', 0)
            while time.time() < end:
                if re.search(st['wait'], screen_text()[mark:]):
                    ok = True
                    break
                if not pump(0.1):
                    break
            log(f"wait {st['wait']!r}: {'ok' if ok else 'TIMEOUT'}")
            if not ok and st.get('required', True):
                log('aborting')
                break
        elif 'sleep' in st:
            end = time.time() + st['sleep']
            while time.time() < end:
                pump(0.05)
        elif 'type' in st:
            cps = st.get('cps', 14)
            for ch in st['type']:
                os.write(fd, ch.encode())
                end = time.time() + random.uniform(0.55, 1.45) / cps
                while time.time() < end:
                    pump(0.01)
            log(f"typed {len(st['type'])} chars")
            state['mark'] = len(screen_text())
        elif 'key' in st:
            os.write(fd, KEYS[st['key']].encode())
            state['mark'] = len(screen_text())
            log(f"key {st['key']}")
            pump(0.05)
        elif 'idle' in st:
            end = time.time() + st.get('timeout', 120)
            while time.time() < end:
                pump(0.1)
                if time.time() - state['last'] >= st['idle']:
                    break
            log(f"idle {st['idle']}s reached")
    end = time.time() + 3
    while time.time() < end and state['alive']:
        pump(0.1)
    try:
        os.kill(pid, 9)
    except ProcessLookupError:
        pass
    out.close()
    log(f'saved {out_path}')


if __name__ == '__main__':
    main()
