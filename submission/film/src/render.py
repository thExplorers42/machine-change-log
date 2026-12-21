#!/usr/bin/env python3
"""Renders the picture of the Machine Change Log film from edit.py.

  render.py --out video.mp4 [--jobs 6] [--timeline t.json]  whole film (needs ffmpeg); --jobs renders runs in parallel
  render.py --frames 12.5,80 --png-dir dir                   single frames (locally: frames come from raw/bin/vinfo)

What is drawn on top of the real footage: the frame around it, captions, a mouse pointer and click ring placed on the
logged click targets (the recorder hides the real pointer), amber boxes that point at a line, and blur boxes over
names and other apps' entries. Terminals are drawn from their real asciicast recordings; the opening diff is drawn
from the real robot files.
"""
import argparse, hashlib, json, math, os, re, shutil, subprocess, sys, tempfile

import cv2
import numpy as np
import pyte
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import edit as E  # noqa: E402

FPS, W, H = E.FPS, E.W, E.H
BX, BY, BW, BH = E.BOX
TITLE_H = 44
FONTS = os.path.join(E.RAW, 'fonts')
BG_TOP, BG_BOT = np.array([17, 24, 39], np.float32), np.array([8, 11, 20], np.float32)
TERM_BG = (21, 23, 28)
AMBER = (245, 158, 11)
HAVE_FFMPEG = shutil.which('ffmpeg') is not None

# Post blur boxes (CSS px of the page) per take: other apps' pages listed under the project's queues in the sidebar
# (Arrivals, CRA overview, Filings) were not covered by the in-page mask during the first take.
POST_BLUR = {'night': [(0, 1e9, (34, 574, 276, 106))]}


def font(name, px):
    return ImageFont.truetype(os.path.join(FONTS, name), int(round(px)))


def smooth(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def keyed(keys, t):
    """keys: [(t, *values)] -> values at t, smoothstep between keys."""
    if t <= keys[0][0]:
        return keys[0][1:]
    for a, b in zip(keys, keys[1:]):
        if t <= b[0]:
            u = smooth((t - a[0]) / max(1e-6, b[0] - a[0]))
            return tuple(va + (vb - va) * u if isinstance(va, (int, float)) and isinstance(vb, (int, float)) else (vb if u > 0.5 else va)
                         for va, vb in zip(a[1:], b[1:]))
    return keys[-1][1:]


class TimeMap:
    def __init__(self, segs):
        self.segs, self.starts = segs, []
        t = 0.0
        for d, _, _ in segs:
            self.starts.append(t)
            t += d
        self.dur = t

    def src(self, t):
        for (d, a, b), s in zip(self.segs, self.starts):
            if t < s + d:
                return a + (b - a) * max(0.0, t - s) / d
        d, a, b = self.segs[-1]
        return b

    def local(self, src):
        """First film-local time showing source time src, or None if src is cut out."""
        for (d, a, b), s in zip(self.segs, self.starts):
            if b > a and a - 1e-6 <= src <= b + 1e-6:
                return s + (src - a) / (b - a) * d
        return None


# ------------------------------------------------------------------------------------------------ canvas pieces
def make_background():
    g = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    bg = (BG_TOP * (1 - g) + BG_BOT * g).repeat(W, axis=1)
    # soft shadow under the box
    sh = np.zeros((H, W), np.float32)
    cv2.rectangle(sh, (BX + 6, BY + 14), (BX + BW - 6, BY + BH + 10), 1.0, -1)
    sh = cv2.GaussianBlur(sh, (0, 0), 18) * 0.55
    bg = bg * (1 - sh[..., None])
    return bg.astype(np.uint8)


def round_mask(w, h, r):
    m = Image.new('L', (w * 4, h * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w * 4 - 1, h * 4 - 1), r * 4, fill=255)
    return np.asarray(m.resize((w, h), Image.LANCZOS), np.float32)[..., None] / 255.0


BOX_MASK = None


def put_box(canvas, content, top_bar=None):
    """content: BW x BH (page) or BW x (BH - TITLE_H) (window) RGB array; rounded corners."""
    global BOX_MASK
    if BOX_MASK is None:
        BOX_MASK = round_mask(BW, BH, 14)
    full = np.empty((BH, BW, 3), np.uint8)
    if top_bar is not None:
        full[:TITLE_H] = top_bar
        full[TITLE_H:] = content
    else:
        full[:] = content
    region = canvas[BY:BY + BH, BX:BX + BW].astype(np.float32)
    canvas[BY:BY + BH, BX:BX + BW] = (full * BOX_MASK + region * (1 - BOX_MASK)).astype(np.uint8)


_bars = {}


def title_bar(title):
    if title not in _bars:
        im = Image.new('RGB', (BW, TITLE_H), (40, 43, 50))
        d = ImageDraw.Draw(im)
        for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
            d.ellipse((20 + i * 22, 15, 34 + i * 22, 29), fill=c)
        f = font('Inter-Medium.ttf', 19)
        tw = d.textlength(title, font=f)
        d.text(((BW - tw) / 2, 11), title, font=f, fill=(201, 209, 217))
        d.line((0, TITLE_H - 1, BW, TITLE_H - 1), fill=(28, 30, 35))
        _bars[title] = np.asarray(im)
    return _bars[title]


def view(src, cx, cy, w, out_w, out_h, bg):
    """Camera: the source region centred on (cx, cy), w wide (source px), scaled into out_w x out_h.
    Crop (with a margin), scale with area/cubic filtering, then a sub-pixel shift, so slow moves stay smooth."""
    s = out_w / w
    h = w * out_h / out_w
    x0, y0 = cx - w / 2, cy - h / 2
    sh, sw = src.shape[:2]
    ix0, iy0 = max(0, int(math.floor(x0)) - 3), max(0, int(math.floor(y0)) - 3)
    ix1, iy1 = min(sw, int(math.ceil(x0 + w)) + 3), min(sh, int(math.ceil(y0 + h)) + 3)
    if ix1 - ix0 < 2 or iy1 - iy0 < 2:
        return np.full((out_h, out_w, 3), bg, np.uint8), (lambda x, y: (x, y)), s
    crop = src[iy0:iy1, ix0:ix1]
    interp = cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC
    scaled = cv2.resize(crop, (max(1, round((ix1 - ix0) * s)), max(1, round((iy1 - iy0) * s))), interpolation=interp)
    rx, ry = scaled.shape[1] / (ix1 - ix0), scaled.shape[0] / (iy1 - iy0)
    ox, oy = (x0 - ix0) * rx, (y0 - iy0) * ry
    M = np.float32([[1, 0, -ox], [0, 1, -oy]])
    out = cv2.warpAffine(scaled, M, (out_w, out_h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=bg)
    return out, (lambda x, y: ((x - ix0) * rx - ox, (y - iy0) * ry - oy)), s


def clamp_cam(cx, cy, w, sw, sh, aspect, allow_out=False):
    h = w / aspect
    if not allow_out:
        w = min(w, sw)
        h = w / aspect
        if h > sh:
            h = sh
            w = h * aspect
        cx = min(max(cx, w / 2), sw - w / 2)
        cy = min(max(cy, h / 2), sh - h / 2)
    return cx, cy, w


def draw_mark(img, x, y, w, h, alpha, scale=1.0):
    if alpha <= 0:
        return
    pad = 6 * scale
    x0, y0, x1, y1 = int(x - pad), int(y - pad), int(x + w + pad), int(y + h + pad)
    over = img.copy()
    cv2.rectangle(over, (x0, y0), (x1, y1), AMBER, -1, lineType=cv2.LINE_AA)
    a = 0.10 * alpha
    img[:] = (img * (1 - a) + over * a).astype(np.uint8)
    t = max(2, int(round(3 * scale)))
    over = img.copy()
    rr = int(10 * scale)
    pts = cv2.ellipse2Poly((0, 0), (1, 1), 0, 0, 360, 10)
    cv2.line(over, (x0 + rr, y0), (x1 - rr, y0), AMBER, t, cv2.LINE_AA)
    cv2.line(over, (x0 + rr, y1), (x1 - rr, y1), AMBER, t, cv2.LINE_AA)
    cv2.line(over, (x0, y0 + rr), (x0, y1 - rr), AMBER, t, cv2.LINE_AA)
    cv2.line(over, (x1, y0 + rr), (x1, y1 - rr), AMBER, t, cv2.LINE_AA)
    for (cx, cy, a0) in ((x0 + rr, y0 + rr, 180), (x1 - rr, y0 + rr, 270), (x1 - rr, y1 - rr, 0), (x0 + rr, y1 - rr, 90)):
        cv2.ellipse(over, (cx, cy), (rr, rr), 0, a0, a0 + 90, AMBER, t, cv2.LINE_AA)
    img[:] = (img * (1 - alpha) + over * alpha).astype(np.uint8)


def frost(img, x0, y0, x1, y1, tint=(235, 236, 240), tint_a=0.35, sigma=None):
    h, w = img.shape[:2]
    x0, y0, x1, y1 = max(0, int(x0)), max(0, int(y0)), min(w, int(x1)), min(h, int(y1))
    if x1 - x0 < 2 or y1 - y0 < 2:
        return
    reg = img[y0:y1, x0:x1].astype(np.float32)
    s = sigma or max(4.0, (y1 - y0) / 3)
    reg = cv2.GaussianBlur(reg, (0, 0), s)
    reg = cv2.GaussianBlur(reg, (0, 0), s)
    reg = reg * (1 - tint_a) + np.array(tint, np.float32) * tint_a
    img[y0:y1, x0:x1] = reg.astype(np.uint8)


# ------------------------------------------------------------------------------------------------ pointer
_ptr = {}


def pointer_sprite(hpx):
    hpx = int(max(14, min(48, round(hpx))))
    if hpx not in _ptr:
        k = 8
        pts = [(0, 0), (0, 16.6), (4.1, 12.9), (6.9, 19.1), (9.6, 18.0), (6.9, 11.9), (12.2, 11.9)]
        sc = hpx * k / 19.5
        size = (int(14 * sc) + 4 * k, int(21 * sc) + 4 * k)
        im = Image.new('RGBA', size, (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        off = 2 * k
        poly = [(off + x * sc, off + y * sc) for x, y in pts]
        sh = Image.new('RGBA', size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).polygon([(x + 0.8 * sc, y + 1.4 * sc) for x, y in poly], fill=(0, 0, 0, 110))
        sh = sh.filter(ImageFilter.GaussianBlur(1.4 * sc))
        im = Image.alpha_composite(im, sh)
        d = ImageDraw.Draw(im)
        d.polygon(poly, fill=(255, 255, 255, 255))
        inner = [(off + x * sc, off + y * sc) for x, y in [(1.35, 3.3), (1.35, 13.3), (4.5, 10.3), (7.4, 16.8), (8.4, 16.4), (5.5, 10.0), (9.4, 10.0)]]
        d.polygon(inner, fill=(10, 10, 10, 255))
        im = im.resize((size[0] // k, size[1] // k), Image.LANCZOS)
        a = np.asarray(im, np.float32) / 255.0
        _ptr[hpx] = (a[..., :3] * 255.0, a[..., 3:4], 2)
    return _ptr[hpx]


def paste_rgba(img, rgb, alpha, x, y, op=1.0):
    h, w = alpha.shape[:2]
    x, y = int(round(x)), int(round(y))
    H_, W_ = img.shape[:2]
    sx0, sy0 = max(0, -x), max(0, -y)
    dx0, dy0 = max(0, x), max(0, y)
    dx1, dy1 = min(W_, x + w), min(H_, y + h)
    if dx1 <= dx0 or dy1 <= dy0:
        return
    a = alpha[sy0:sy0 + dy1 - dy0, sx0:sx0 + dx1 - dx0] * op
    c = rgb[sy0:sy0 + dy1 - dy0, sx0:sx0 + dx1 - dx0]
    reg = img[dy0:dy1, dx0:dx1].astype(np.float32)
    img[dy0:dy1, dx0:dx1] = (c * a + reg * (1 - a)).astype(np.uint8)


def ripple(img, x, y, u, scale):
    if not 0 <= u <= 1:
        return
    r = (8 + 26 * smooth(u)) * scale
    a = 0.55 * (1 - u)
    over = img.copy()
    cv2.circle(over, (int(x), int(y)), int(r), (37, 99, 235), max(2, int(3 * scale)), cv2.LINE_AA)
    img[:] = (img * (1 - a) + over * a).astype(np.uint8)


class Pointer:
    """Pointer path from the take's logged aim/click targets, in film-local time."""

    def __init__(self, take, tm, span):
        self.moves = []
        evs = load_events(take)
        clicks = [e for e in evs if e['kind'] == 'click' and e.get('rect')]
        aims = {round(e['src'], 2): e for e in evs if e['kind'] == 'aim'}
        for c in clicks:
            lc = tm.local(c['src'])
            if lc is None or lc < 0.15 or lc > tm.dur:
                continue
            x, y, w, h = c['rect']
            tx, ty = x + min(w * 0.5, 60), y + h * 0.55
            aim = max([a for a in aims.values() if a['src'] <= c['src'] and a['src'] > c['src'] - 3], key=lambda a: a['src'], default=None)
            la = tm.local(aim['src']) if aim else None
            md = min(0.7, max(0.35, (lc - la) if la is not None else 0.5))
            self.moves.append(dict(t0=max(0.0, lc - 0.08 - md), t1=lc - 0.08, click=lc, to=(tx, ty)))
        prev = None
        for m in self.moves:
            m['frm'] = prev['to'] if prev and m['t0'] - prev['click'] < 1.6 else (m['to'][0] + 150, m['to'][1] + 120)
            m['fade_in'] = not (prev and m['t0'] - prev['click'] < 1.6)
            prev = m

    def state(self, t):
        """-> (x, y, opacity, ripple_u) in source CSS px, or None."""
        cur = None
        for m in self.moves:
            if t >= m['t0']:
                cur = m
        if cur is None:
            return None
        nxt = [m for m in self.moves if m['t0'] > t]
        if t < cur['t1']:
            u = smooth((t - cur['t0']) / max(1e-3, cur['t1'] - cur['t0']))
            x = cur['frm'][0] + (cur['to'][0] - cur['frm'][0]) * u
            y = cur['frm'][1] + (cur['to'][1] - cur['frm'][1]) * u
            op = min(1.0, (t - cur['t0']) / 0.2) if cur['fade_in'] else 1.0
        else:
            x, y = cur['to']
            after = t - cur['click']
            op = 1.0 if after < 1.1 or (nxt and nxt[0]['t0'] - cur['click'] < 1.6) else max(0.0, 1 - (after - 1.1) / 0.3)
        rip = (t - cur['click']) / 0.45 if t >= cur['click'] else -1
        return x, y, op, rip


# ------------------------------------------------------------------------------------------------ takes
_events = {}


def load_events(take):
    if take not in _events:
        ev = [json.loads(l) for l in open(os.path.join(E.RAW, take, 'events.jsonl'))]
        i0 = max(i for i, e in enumerate(ev) if e['kind'] == 'rec-start')
        t0 = ev[i0]['epoch']
        out = []
        for e in ev[i0:]:
            e = dict(e)
            e['src'] = e['t'] - t0
            out.append(e)
        _events[take] = out
    return _events[take]


def vinfo_frame(path, t):
    tmp = tempfile.mkdtemp()
    p = os.path.join(tmp, 'f.png')
    subprocess.run([os.path.join(E.RAW, 'bin', 'vinfo'), path, f'{max(0.0, t):.3f}', p], capture_output=True)
    im = np.asarray(Image.open(p).convert('RGB'))
    shutil.rmtree(tmp, ignore_errors=True)
    return im[180:180 + 1542]


class TakeReader:
    FW, FH = 2880, 1542

    def __init__(self, take):
        self.path = os.path.join(E.RAW, take, 'take.mov')
        self.proc, self.start, self.idx, self.frame = None, None, -1, None

    def _open(self, start):
        self.close()
        self.start, self.idx, self.frame = max(0.0, start), -1, None
        self.proc = subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '3', '-ss', f'{self.start:.3f}', '-i', self.path, '-vf',
                                      f'fps={FPS},crop={self.FW}:{self.FH}:0:180', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                                     stdout=subprocess.PIPE, bufsize=1 << 26)

    def get(self, t):
        if not HAVE_FFMPEG:
            return vinfo_frame(self.path, t)
        if self.proc is None or t < self.start + (self.idx / FPS if self.idx >= 0 else 0) - 0.5 / FPS or t > self.start + self.idx / FPS + 3:
            self._open(t)
        want = max(0, int(round((t - self.start) * FPS)))
        n = self.FW * self.FH * 3
        while self.idx < want:
            buf = self.proc.stdout.read(n)
            if len(buf) < n:
                break
            self.frame = np.frombuffer(buf, np.uint8).reshape(self.FH, self.FW, 3)
            self.idx += 1
        return self.frame

    def close(self):
        if self.proc:
            self.proc.kill()
            self.proc.wait()
            self.proc = None


# ------------------------------------------------------------------------------------------------ terminals
SUBST = {'⏺': '●', '⏵': '▸', '◐': '◒', '◑': '◒', '✢': '✶', '✳': '✶', '✻': '✶', '✽': '✶', '∷': '⁘'}
ANSI16 = {'black': (40, 42, 48), 'red': (240, 113, 120), 'green': (126, 211, 137), 'brown': (229, 192, 123),
          'blue': (97, 175, 239), 'magenta': (198, 120, 221), 'cyan': (86, 182, 194), 'white': (220, 223, 228),
          'brightblack': (110, 118, 129), 'brightred': (255, 123, 114), 'brightgreen': (152, 230, 160),
          'brightbrown': (240, 207, 140), 'brightblue': (130, 190, 255), 'brightmagenta': (220, 150, 240),
          'brightcyan': (110, 210, 220), 'brightwhite': (255, 255, 255)}
HEADER = ('Claude Code v', '▐▛', '▝▜', 'CVP', 'Updated:', '/changelog', 'Fable 5', '5.5. Switch', 'Your organization',
          'centrally managed', 'scratchpad')


def color(c, default):
    if c == 'default':
        return default
    if c in ANSI16:
        return ANSI16[c]
    if isinstance(c, str) and re.fullmatch(r'[0-9a-fA-F]{6}', c):
        return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
    return default


class Term:
    """Replays an asciicast through a terminal emulator; draws the screen at 2x."""

    def __init__(self, cast, font_px, hide_header=False, redact=False, cols=None):
        lines = open(os.path.join(E.RAW, cast)).read().splitlines()
        hdr = json.loads(lines[0])
        self.cols, self.rows = cols or hdr['width'], hdr['height']
        self.events = [json.loads(l) for l in lines[1:]]
        self.hide_header, self.tokens = hide_header, []
        if redact:
            self.tokens = json.load(open(os.path.join(E.RAW, 'redact.json')))['tokens']
        self.f = font('JetBrainsMono-Regular.ttf', font_px * 2)
        self.fb = font('JetBrainsMono-Bold.ttf', font_px * 2)
        self.cw = self.f.getlength('M')
        self.ch = round(font_px * 2 * 1.32)
        self.base = round((self.ch - font_px * 2 * 1.18) / 2)
        self.w, self.h = round(self.cw * self.cols), self.ch * self.rows
        self._reset()
        self._cache = {}

    def _reset(self):
        self.screen = pyte.Screen(self.cols, self.rows)
        self.stream = pyte.Stream(self.screen)
        self.i, self.t = 0, -1.0

    def at(self, t):
        if t < self.t:
            self._reset()
        while self.i < len(self.events) and self.events[self.i][0] <= t:
            ts, kind, data = self.events[self.i]
            if kind == 'o':
                self.stream.feed(data)
            self.i += 1
        self.t = t
        return self

    def rows_text(self):
        return [''.join(self.screen.buffer[y][x].data for x in range(self.cols)) for y in range(self.rows)]

    def hidden_rows(self, texts):
        if not self.hide_header:
            return 0
        last = -1
        for y, r in enumerate(texts):
            if any(m in r for m in HEADER):
                last = y
        return last + 1

    def find_row(self, needle):
        for y, r in enumerate(self.rows_text()):
            if needle in r:
                return y
        return None

    def image(self):
        texts = self.rows_text()
        hide = self.hidden_rows(texts)
        key = hashlib.md5(repr([[(c.data, c.fg, c.bg, c.bold, c.reverse) for c in (self.screen.buffer[y][x] for x in range(self.cols))]
                                for y in range(self.rows)]).encode() + bytes([hide])).hexdigest()
        if key in self._cache:
            return self._cache[key]
        im = Image.new('RGB', (self.w, self.h), TERM_BG)
        d = ImageDraw.Draw(im)
        fg0 = (212, 216, 222)
        for y in range(hide, self.rows):
            row = self.screen.buffer[y]
            x = 0
            while x < self.cols:
                c = row[x]
                fg, bg = color(c.fg, fg0), color(c.bg, TERM_BG)
                if c.reverse:
                    fg, bg = bg, fg
                run, x1 = [], x
                while x1 < self.cols:
                    c1 = row[x1]
                    f1, b1 = color(c1.fg, fg0), color(c1.bg, TERM_BG)
                    if c1.reverse:
                        f1, b1 = b1, f1
                    if (f1, b1, c1.bold) != (fg, bg, c.bold):
                        break
                    run.append(SUBST.get(c1.data, c1.data) or ' ')
                    x1 += 1
                px = round(x * self.cw)
                if bg != TERM_BG:
                    d.rectangle((px, y * self.ch, round(x1 * self.cw) - 1, (y + 1) * self.ch - 1), fill=bg)
                s = ''.join(run)
                if s.strip():
                    d.text((px, y * self.ch + self.base), s, font=self.fb if c.bold else self.f, fill=fg)
                x = x1
        arr = np.asarray(im).copy()
        for tok in self.tokens:
            for y in range(hide, self.rows):
                for m in re.finditer(r'\b' + re.escape(tok) + r'\b', texts[y]):
                    x0, x1 = m.start(), m.end()
                    frost(arr, x0 * self.cw - 3, y * self.ch + 3, x1 * self.cw + 3, (y + 1) * self.ch - 3,
                          tint=(150, 156, 170), tint_a=0.45, sigma=self.ch / 2.2)
        if len(self._cache) > 400:
            self._cache.clear()
        self._cache[key] = arr
        return arr


# ------------------------------------------------------------------------------------------------ the diff
class Diff:
    def __init__(self):
        self.lines = open(os.path.join(E.RAW, 'diff', 'robot-b.diff')).read().split('\n')
        self.fs = 44
        self.f = font('JetBrainsMono-Regular.ttf', self.fs)
        self.fb = font('JetBrainsMono-Bold.ttf', self.fs)
        self.cw = self.f.getlength('M')
        self.lh = 60
        self.pad = 40
        self.w = BW * 2
        self.h = self.lh * (len(self.lines) + 40)
        im = Image.new('RGB', (self.w, self.h), TERM_BG)
        d = ImageDraw.Draw(im)
        for i, l in enumerate(self.lines):
            y = self.pad + i * self.lh
            l = l[:150]
            if l.startswith('diff '):
                d.text((self.pad, y + 8), l, font=self.fb, fill=(240, 242, 245))
            elif l.startswith('---') or l.startswith('+++'):
                d.text((self.pad, y + 8), l, font=self.fb, fill=(200, 205, 212))
            elif l.startswith('@@'):
                d.text((self.pad, y + 8), l, font=self.f, fill=(103, 232, 249))
            elif l.startswith('-'):
                d.rectangle((0, y, self.w, y + self.lh - 1), fill=(63, 29, 34))
                d.text((self.pad, y + 8), l, font=self.f, fill=(252, 165, 165))
            elif l.startswith('+'):
                d.rectangle((0, y, self.w, y + self.lh - 1), fill=(20, 48, 31))
                d.text((self.pad, y + 8), l, font=self.f, fill=(134, 239, 172))
            else:
                d.text((self.pad, y + 8), l, font=self.f, fill=(156, 163, 175))
        self.img = np.asarray(im)
        self.crc = next(i for i, l in enumerate(self.lines) if l.startswith('-crc'))

    def line_y(self, i):
        return self.pad + i * self.lh


# ------------------------------------------------------------------------------------------------ text overlays
_txt = {}


def text_layer(line1, line2, size1=30, size2=23):
    key = (line1, line2, size1, size2)
    if key not in _txt:
        f1, f2 = font('Inter-Medium.ttf', size1), font('Inter-Regular.ttf', size2)
        im = Image.new('RGBA', (W, 96), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        w1 = d.textlength(line1, font=f1)
        y1 = 8 if line2 else 26
        d.text(((W - w1) / 2 + 1, y1 + 2), line1, font=f1, fill=(0, 0, 0, 150))
        d.text(((W - w1) / 2, y1), line1, font=f1, fill=(245, 247, 250, 255))
        if line2:
            w2 = d.textlength(line2, font=f2)
            d.text(((W - w2) / 2, y1 + size1 + 12), line2, font=f2, fill=(170, 182, 199, 255))
        a = np.asarray(im, np.float32) / 255.0
        _txt[key] = (a[..., :3] * 255.0, a[..., 3:4])
    return _txt[key]


_card = None


def namecard_layer():
    global _card
    if _card is None:
        cw, chh = 1060, 168
        im = Image.new('RGBA', (cw + 60, chh + 60), (0, 0, 0, 0))
        sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((30, 38, 30 + cw, 38 + chh), 22, fill=(0, 0, 0, 140))
        im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(14)))
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((30, 30, 30 + cw, 30 + chh), 22, fill=(15, 23, 42, 238))
        f1, f2 = font('Inter-Bold.ttf', 56), font('Inter-Regular.ttf', 29)
        t1, t2 = 'Machine Change Log', 'for Jira Service Management · built on Forge'
        d.text((30 + (cw - d.textlength(t1, font=f1)) / 2, 30 + 30), t1, font=f1, fill=(248, 250, 252, 255))
        d.text((30 + (cw - d.textlength(t2, font=f2)) / 2, 30 + 104), t2, font=f2, fill=(186, 198, 214, 255))
        a = np.asarray(im, np.float32) / 255.0
        _card = (a[..., :3] * 255.0, a[..., 3:4])
    return _card


def fade(t, t0, t1, f=0.35):
    if t < t0 or t > t1:
        return 0.0
    return min(1.0, (t - t0) / f, (t1 - t) / f)


# ------------------------------------------------------------------------------------------------ shots
class Shot:
    def __init__(self, s):
        self.s = s
        self.kind = s['kind']
        self.dur = s['end'] - s['start']
        self.tm = TimeMap(s['segs']) if 'segs' in s else None
        self.reader = self.term = self.diff = self.pointer = None
        if self.kind == 'page':
            self.reader = TakeReader(s['take'])
            self.pointer = Pointer(s['take'], self.tm, (s['segs'][0][1], s['segs'][-1][2]))
        elif self.kind == 'term':
            self.term = Term(s['cast'], s['font'], s.get('hide_header', False), s.get('redact', False), s.get('cols'))
        elif self.kind == 'diff':
            self.diff = Diff()
        elif self.kind == 'image':
            self.img = np.asarray(Image.open(os.path.join(E.RAW, 'assets', s['image'])).convert('RGB'))

    def close(self):
        if self.reader:
            self.reader.close()

    # each returns the full canvas for local time t
    def render(self, t, bg):
        canvas = bg.copy()
        getattr(self, 'r_' + self.kind)(canvas, t)
        for (t0, t1, l1, l2) in self.s.get('captions', []):
            a = fade(t, t0, t1)
            if a > 0:
                rgb, al = text_layer(l1, l2)
                paste_rgba(canvas, rgb, al, 0, BY + BH + 6, a)
        nc = self.s.get('namecard')
        if nc:
            a = fade(t, nc[0], nc[1] + 1, 0.5)
            if a > 0:
                rgb, al = namecard_layer()
                paste_rgba(canvas, rgb, al, (W - rgb.shape[1]) / 2, BY + BH - rgb.shape[0] - 26, a)
        return canvas

    def r_page(self, canvas, t):
        src_t = self.tm.src(t)
        fr = self.reader.get(src_t)
        if fr is None:
            fr = np.zeros((1542, 2880, 3), np.uint8)
        fr = fr.copy() if any(True for _ in POST_BLUR.get(self.s['take'], [])) else fr
        for (a, b, (x, y, w, h)) in POST_BLUR.get(self.s['take'], []):
            if a <= src_t <= b:
                frost(fr, x * 2, y * 2, (x + w) * 2, (y + h) * 2, sigma=14)
        cx, cy, cw = keyed(self.s['cam'], t)
        cx, cy, cw = clamp_cam(cx, cy, cw, E.PAGE_W, E.PAGE_H, E.ASPECT)
        out, to_out, s = view(fr, cx * 2, cy * 2, cw * 2, BW, BH, (255, 255, 255))
        k = s * 2  # output px per CSS px
        for (t0, t1, (x, y, w, h)) in self.s.get('marks', []):
            a = fade(t, t0, t1, 0.3)
            if a > 0:
                ox, oy = to_out(x * 2, y * 2)
                draw_mark(out, ox, oy, w * k, h * k, a, scale=max(1.0, k / 1.25))
        st = self.pointer.state(t) if self.pointer else None
        if st:
            x, y, op, rip = st
            ox, oy = to_out(x * 2, y * 2)
            ripple(out, ox, oy, rip, max(1.0, k / 1.25))
            rgb, al, off = pointer_sprite(22 * math.sqrt(k / 1.244))
            paste_rgba(out, rgb, al, ox - off, oy - off, op)
        put_box(canvas, out)

    def r_term(self, canvas, t):
        tm = self.term.at(self.tm.src(t))
        img = tm.image()
        cw_out, ch_out = BW, BH - TITLE_H
        aspect = cw_out / ch_out
        mode = self.s['cam'][0][1]
        if mode == 'full':
            w = max(tm.w + 120, (tm.h + 80) * aspect)
            cx, cy = tm.w / 2, tm.h / 2
        elif mode == 'region':  # ('region', c0, r0, c1, r1): at least that block of cells, top-anchored, centred across
            c0, r0, c1, r1 = keyed([(k[0],) + tuple(k[2:6]) for k in self.s['cam']], t)
            w = max((c1 - c0) * tm.cw + 60, ((r1 - r0) * tm.ch + 40) * aspect)
            cx, cy = (c0 + c1) / 2 * tm.cw, r0 * tm.ch - 20 + w / aspect / 2
        else:  # ('rows', r0, r1): show those rows, never narrower than the terminal
            r0, r1 = self._rows(t)
            h = (r1 - r0) * tm.ch
            w = max(h * aspect, tm.w + 60)
            cx, cy = tm.w / 2, (r0 + r1) / 2 * tm.ch
        out, to_out, s = view(img, cx, cy, w, cw_out, ch_out, TERM_BG)
        for (t0, t1, what) in self.s.get('marks', []):
            a = fade(t, t0, t1, 0.3)
            if a > 0 and what == 'added-line':
                ya, yb = tm.find_row('Machine Change Log: the one added line'), tm.find_row('MCL_ADDRESS?name')
                if ya is not None and yb is not None:
                    texts = tm.rows_text()
                    maxc = max(len(texts[y].rstrip()) for y in range(ya, yb + 1))
                    x0, y0 = to_out(-0.4 * tm.cw, ya * tm.ch)
                    x1, y1 = to_out((maxc + 0.4) * tm.cw, (yb + 1) * tm.ch)
                    draw_mark(out, x0, y0 + 2, x1 - x0, y1 - y0 - 4, a)
        put_box(canvas, out, title_bar(self.s['title']))

    def _rows(self, t):
        keys = [(k[0], k[2], k[3]) for k in self.s['cam']]
        return keyed(keys, t)

    def r_diff(self, canvas, t):
        dv = self.diff
        cw_out, ch_out = BW, BH - TITLE_H
        aspect = cw_out / ch_out
        vis_h_full = dv.w / aspect
        keys = []
        for (kt, line) in self.s['scroll']:
            if isinstance(line, str):
                line = dv.crc - int(line.split('-')[1])
            keys.append((kt, float(line)))
        top = keyed(keys, t)[0]
        zoom_keys = []
        for (kt, what) in self.s['cam']:
            zoom_keys.append((kt, 1.0 if what == 'full' else 1.42))
        z = keyed(zoom_keys, t)[0]
        w = dv.w / z
        crc_y = dv.line_y(dv.crc) + dv.lh
        base_cy = dv.pad + top * dv.lh + vis_h_full / 2 - dv.pad
        cy = base_cy + (crc_y - base_cy) * (z - 1) / 0.42 if z > 1 else base_cy
        cx = w / 2
        out, to_out, s = view(dv.img, cx, cy, w, cw_out, ch_out, TERM_BG)
        for (t0, t1, what) in self.s.get('marks', []):
            a = fade(t, t0, t1, 0.35)
            if a > 0 and what == 'crc':
                y0 = dv.line_y(dv.crc)
                x0, yy0 = to_out(dv.pad - 10, y0 + 8)
                x1, yy1 = to_out(dv.pad + dv.cw * 18, y0 + 2 * dv.lh - 8)
                draw_mark(out, x0, yy0, x1 - x0, yy1 - yy0, a)
        put_box(canvas, out, title_bar('diff — Robot B: signed off at handover vs. last night’s backup'))

    def r_image(self, canvas, t):
        if not hasattr(self, 'card'):
            im = self.img
            sc = min(1500 / im.shape[1], 880 / im.shape[0])
            w, h = int(im.shape[1] * sc), int(im.shape[0] * sc)
            small = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)
            pad = 26
            card = np.full((h + 2 * pad, w + 2 * pad, 3), 255, np.uint8)
            card[pad:pad + h, pad:pad + w] = small
            self.card, self.card_mask = card, round_mask(card.shape[1], card.shape[0], 16)
            self.card_xy = ((W - card.shape[1]) // 2, 40)
        card, m, (cx0, cy0) = self.card, self.card_mask, self.card_xy
        reg = canvas[cy0:cy0 + card.shape[0], cx0:cx0 + card.shape[1]].astype(np.float32)
        canvas[cy0:cy0 + card.shape[0], cx0:cx0 + card.shape[1]] = (card * m + reg * (1 - m)).astype(np.uint8)


# ------------------------------------------------------------------------------------------------ main
def film_events(shots_meta):
    """Times the sound needs: clicks and key presses, in film seconds."""
    clicks, keys = [], []
    for s in shots_meta:
        if s['kind'] == 'page':
            tm = TimeMap(s['segs'])
            p = Pointer(s['take'], tm, None)
            clicks += [s['start'] + m['click'] for m in p.moves if m['click'] < s['end'] - s['start']]
            evs = load_events(s['take'])
            for k, e in enumerate(evs):
                if e['kind'] == 'type':
                    a = tm.local(e['src'])
                    n = len(e.get('text', ''))
                    done = next((x['src'] for x in evs[k + 1:] if x['kind'] == 'ok' and x.get('what') == 'typed'), e['src'] + n / 13.0)
                    b = tm.local(min(done, s['segs'][-1][2])) if a is not None else None
                    if a is not None and b is not None and b > a:
                        keys += [s['start'] + a + (b - a) * i / max(1, n) for i in range(n)]
        elif s['kind'] == 'term':
            tm = TimeMap(s['segs'])
            for (a0, a1, n) in s.get('typing', []):
                for i in range(n):
                    a = tm.local(a0 + (a1 - a0) * i / max(1, n - 1))
                    if a is not None:
                        keys.append(s['start'] + a)
            ev = [json.loads(l) for l in open(os.path.join(E.RAW, s['cast'])).read().splitlines()[1:]]
            for ts, kind, data in ev:
                if kind == 'o' and len(data) == 1 and data.isprintable():
                    a = tm.local(ts)
                    if a is not None:
                        keys.append(s['start'] + a)
                if kind == 'o' and data.startswith('\r\n') and len(data) <= 3:
                    a = tm.local(ts)
                    if a is not None:
                        keys.append(s['start'] + a)
    return sorted(clicks), sorted(keys)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out')
    ap.add_argument('--timeline')
    ap.add_argument('--frames')
    ap.add_argument('--png-dir', default='.')
    ap.add_argument('--jobs', type=int, default=1)
    ap.add_argument('--range')
    a = ap.parse_args()
    shots_meta, total = E.timeline()
    if a.timeline:
        clicks, keys = film_events(shots_meta)
        json.dump(dict(total=total, shots=[{k: v for k, v in s.items() if k in ('start', 'end', 'beat', 'kind', 'voice', 'silence', 'index')} for s in shots_meta],
                       clicks=clicks, keys=keys, music=E.music_cues(shots_meta)), open(a.timeline, 'w'), indent=1)
        print('timeline', a.timeline, f'{total:.2f}s', len(clicks), 'clicks', len(keys), 'keys', flush=True)
    bg = make_background()
    if a.frames:
        os.makedirs(a.png_dir, exist_ok=True)
        for T in [float(x) for x in a.frames.split(',')]:
            s = next(s for s in shots_meta if s['start'] <= T < s['end'])
            sh = Shot(s)
            img = sh.render(T - s['start'], bg)
            sh.close()
            p = os.path.join(a.png_dir, f'f{T:07.2f}.png')
            Image.fromarray(img).save(p)
            print(p, s['beat'], flush=True)
        return
    if not a.out:
        return
    n = int(round(total * FPS))
    if a.range:
        f0, f1 = (int(v) for v in a.range.split(':'))
        render_range(shots_meta, f0, f1, a.out, bg)
        return
    if a.jobs <= 1:
        render_range(shots_meta, 0, n, a.out, bg)
        return
    # parallel: equal runs of frames, each encoded on its own, joined without re-encoding
    tmp = a.out + '.parts'
    os.makedirs(tmp, exist_ok=True)
    cuts = [round(n * k / a.jobs) for k in range(a.jobs + 1)]
    procs, parts = [], []
    for k in range(a.jobs):
        part = os.path.join(tmp, f'part{k:02d}.mp4')
        parts.append(part)
        log = open(os.path.join(tmp, f'part{k:02d}.log'), 'w')
        procs.append(subprocess.Popen([sys.executable, os.path.abspath(__file__), '--out', part, '--range', f'{cuts[k]}:{cuts[k + 1]}'],
                                      stdout=log, stderr=subprocess.STDOUT))
    bad = [k for k, p in enumerate(procs) if p.wait() != 0]
    if bad:
        for k in bad:
            print(open(os.path.join(tmp, f'part{k:02d}.log')).read()[-3000:], flush=True)
        raise SystemExit(f'render parts failed: {bad}')
    lst = os.path.join(tmp, 'parts.txt')
    open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', a.out], check=True)
    print('video done', a.out, n, 'frames', flush=True)


def shot_at(shots_meta, T):
    return next(k for k, s in enumerate(shots_meta) if s['start'] <= T < s['end'] or k == len(shots_meta) - 1)


def render_range(shots_meta, f0, f1, out, bg):
    """Frames f0..f1-1 into one H.264 file. A run that starts inside a crossfade first draws the previous shot's
    last frame, so the joined film is the same as one rendered in a single pass."""
    enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-threads', '4',
                            '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    cur, cur_i, last_frame = None, -1, None
    i0 = shot_at(shots_meta, f0 / FPS)
    s0 = shots_meta[i0]
    if f0 > 0 and i0 > 0 and f0 / FPS - s0['start'] < s0.get('xf', 0):
        p = shots_meta[i0 - 1]
        fl = int(p['end'] * FPS) + 1          # that shot's last frame, by the same test the single pass uses
        while shot_at(shots_meta, fl / FPS) != i0 - 1:
            fl -= 1
        sh = Shot(p)
        last_frame = sh.render(fl / FPS - p['start'], bg)
        sh.close()
    for f in range(f0, f1):
        T = f / FPS
        i = shot_at(shots_meta, T)
        if i != cur_i:
            if cur:
                cur.close()
            cur, cur_i = Shot(shots_meta[i]), i
            print(f'[{T:7.2f}] shot {i}: {shots_meta[i]["beat"]} {shots_meta[i]["kind"]}', flush=True)
        s = shots_meta[i]
        img = cur.render(T - s['start'], bg)
        xf = s.get('xf', 0)
        if last_frame is not None and xf > 0 and T - s['start'] < xf:
            u = smooth((T - s['start']) / xf)
            img = (last_frame.astype(np.float32) * (1 - u) + img.astype(np.float32) * u).astype(np.uint8)
        if T + 1 / FPS >= s['end'] - 1e-6:
            last_frame = img
        enc.stdin.write(img.tobytes())
    if cur:
        cur.close()
    enc.stdin.close()
    if enc.wait() != 0:
        raise SystemExit('encoder failed')
    print('range done', f0, f1, out, flush=True)


if __name__ == '__main__':
    main()
