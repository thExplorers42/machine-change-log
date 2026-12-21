#!/usr/bin/env python3
"""The sound of the Machine Change Log film.

  * the narration: Azure AI Foundry text-to-speech clips (raw/audio/<beat>.mp3, made by tts.py), placed at the film
    times edit.py gives them;
  * original music, synthesised here with numpy (no samples, no third-party music): D minor under the morning and
    the forensics, a lift for the insight, silence under the plant's reply, a low drone under the twist, a soft bed
    under the decisions, D major for the payoff;
  * quiet interface sounds (mouse clicks, key presses) at the moments the picture shows them.

The music ducks under the voice. Writes into --out-dir:
  mix.wav, voice.wav   48 kHz stereo, loudness-normalised (two-pass loudnorm: -16 LUFS, -1.5 dBTP) unless --no-norm
  levels.png           voice / music / sound levels over the film, for checking without listening
  narration.srt        subtitles of the narration

  mix.py --timeline timeline.json --out-dir OUT [--no-norm] [--wav-dir raw/audio/wav]
(--wav-dir reads already-decoded WAV clips instead of decoding the MP3s with ffmpeg.)
"""
import argparse, json, math, os, re, subprocess, sys, wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import edit as E  # noqa: E402

SR = 48000
BPM = 80.0
BEAT = 60.0 / BPM
RNG = np.random.default_rng(20261221)
MUSIC_DB, DUCK_DB = -11.0, -7.0   # music bed against the voice's speaking level; extra dip under speech


# ------------------------------------------------------------------------------------------------ audio io
def decode(path, wav_dir=None):
    """A clip as mono float32 at SR."""
    if wav_dir:
        name = os.path.splitext(os.path.basename(path))[0] + '.wav'
        with wave.open(os.path.join(wav_dir, name)) as w:
            sr, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
            raw = w.readframes(w.getnframes())
        x = np.frombuffer(raw, {2: np.int16, 4: np.int32}[sw]).astype(np.float32) / (2 ** (8 * sw - 1))
        x = x.reshape(-1, ch).mean(axis=1)
        if sr != SR:
            t_out = np.arange(int(len(x) * SR / sr)) / SR
            x = np.interp(t_out, np.arange(len(x)) / sr, x).astype(np.float32)
        return x
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def write_f32(path, x):
    np.ascontiguousarray(x, np.float32).tofile(path)


def normalise(src_f32, dst_wav, target=-16.0, tp=-1.5, lra=11.0):
    """Two-pass EBU R128 loudness normalisation with ffmpeg's loudnorm (linear mode)."""
    inp = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', src_f32]
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats'] + inp +
                       ['-af', f'loudnorm=I={target}:TP={tp}:LRA={lra}:print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True, check=True)
    m = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1])
    af = (f"loudnorm=I={target}:TP={tp}:LRA={lra}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true:"
          f"print_format=json")
    r2 = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y'] + inp + ['-af', af, '-ar', str(SR), '-c:a', 'pcm_s24le', dst_wav],
                        capture_output=True, text=True, check=True)
    m2 = json.loads(r2.stderr[r2.stderr.rindex('{'):r2.stderr.rindex('}') + 1])
    return m, m2


# ------------------------------------------------------------------------------------------------ small dsp
def ramp(n, kind='smooth'):
    u = np.linspace(0.0, 1.0, max(1, n), dtype=np.float32)
    return u * u * (3 - 2 * u) if kind == 'smooth' else u


def add(buf, at, x, gain=1.0, pan=0.0):
    """Mix x (mono or stereo) into the stereo buffer at time `at` (s). pan -1 left .. +1 right (constant power)."""
    i = int(round(at * SR))
    if i >= len(buf):
        return
    if x.ndim == 1:
        a = (pan + 1) * math.pi / 4
        x = np.stack([x * math.cos(a), x * math.sin(a)], axis=1) * math.sqrt(2)
    j0, k0 = max(0, i), max(0, -i)
    n = min(len(buf) - j0, len(x) - k0)
    if n > 0:
        buf[j0:j0 + n] += x[k0:k0 + n] * gain


def bandpass(x, lo, hi):
    n = 1 << int(math.ceil(math.log2(len(x) * 2)))
    X = np.fft.rfft(x, n)
    f = np.fft.rfftfreq(n, 1 / SR)
    w = np.clip((f - lo * 0.6) / (lo * 0.4), 0, 1) * np.clip((hi * 1.4 - f) / (hi * 0.4), 0, 1)
    return np.fft.irfft(X * w, n)[:len(x)].astype(np.float32)


NOTE = {'C': -9, 'C#': -8, 'Db': -8, 'D': -7, 'D#': -6, 'Eb': -6, 'E': -5, 'F': -4, 'F#': -3, 'Gb': -3, 'G': -2,
        'G#': -1, 'Ab': -1, 'A': 0, 'A#': 1, 'Bb': 1, 'B': 2}


def hz(name):
    m = re.fullmatch(r'([A-G][#b]?)(-?\d)', name)
    return 440.0 * 2 ** ((NOTE[m.group(1)] + 12 * (int(m.group(2)) - 4)) / 12)


# ------------------------------------------------------------------------------------------------ instruments
def pad_note(f, dur, att=1.4, rel=2.2, bright=1.0):
    """A warm pad note: three slightly detuned additive voices (left, centre, right), soft harmonics."""
    n = int((dur + rel) * SR)
    t = np.arange(n, dtype=np.float32) / SR
    env = np.ones(n, np.float32)
    a = int(att * SR)
    env[:a] = ramp(a)
    h = int(dur * SR)
    env[h:] = np.exp(-(t[h:] - dur) / (rel / 4.0))
    env *= 1.0 + 0.07 * np.sin(2 * np.pi * 0.13 * t + RNG.uniform(0, 6.28))
    out = np.zeros((n, 2), np.float32)
    for det, (gl, gr) in ((-7, (0.85, 0.25)), (0, (0.6, 0.6)), (7, (0.25, 0.85))):
        fd = f * 2 ** (det / 1200)
        s = np.zeros(n, np.float32)
        for k in range(1, 10):
            if fd * k > 2600 * bright:
                break
            s += np.float32(1.0 / k ** (1.9 / bright)) * np.sin(2 * np.pi * fd * k * t + RNG.uniform(0, 6.28)).astype(np.float32)
        out[:, 0] += s * gl
        out[:, 1] += s * gr
    return out * env[:, None] * 0.33


def bass_note(f, dur, att=0.25, rel=1.2):
    n = int((dur + rel) * SR)
    t = np.arange(n, dtype=np.float32) / SR
    env = np.ones(n, np.float32)
    a = int(att * SR)
    env[:a] = ramp(a)
    h = int(dur * SR)
    env[h:] = np.exp(-(t[h:] - dur) / (rel / 4.0))
    s = np.sin(2 * np.pi * f * t) + 0.22 * np.sin(2 * np.pi * 2 * f * t) + 0.06 * np.sin(2 * np.pi * 3 * f * t)
    return (s * env).astype(np.float32)


def mallet(f, dur=1.8):
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    s = (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.6) + 0.30 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.22)
         + 0.10 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / 0.10))
    return (s * np.minimum(1.0, t / 0.006)).astype(np.float32)


def thump(f0=46.0):
    t = np.arange(int(0.42 * SR), dtype=np.float32) / SR
    f = f0 + 40.0 * np.exp(-t / 0.028)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.minimum(1.0, t / 0.003) * np.exp(-t / 0.12)).astype(np.float32)


def tick():
    n = int(0.03 * SR)
    t = np.arange(n, dtype=np.float32) / SR
    nz = bandpass(RNG.standard_normal(n).astype(np.float32), 2200, 7500) * np.exp(-t / 0.0022)
    tone = 0.5 * np.sin(2 * np.pi * 3150 * t) * np.exp(-t / 0.005)
    return (nz + tone).astype(np.float32)


def drone(f, dur, fade_in=4.0, fade_out=2.5):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    s = (np.sin(2 * np.pi * f * t) + 0.8 * np.sin(2 * np.pi * (f * 1.5 + 0.11) * t) + 0.25 * np.sin(2 * np.pi * (f * 2 - 0.07) * t))
    s *= 1.0 + 0.18 * np.sin(2 * np.pi * 0.09 * t)
    env = np.ones(n, np.float32)
    a, b = int(fade_in * SR), int(fade_out * SR)
    env[:a] = ramp(a)
    env[-b:] = ramp(b)[::-1]
    return (s * env).astype(np.float32)


def click_sound(kind='mouse'):
    """A soft UI click: a band-passed transient and a little body; mouse clicks have a quieter release."""
    def one(gain, lo, hi, dec, body_f):
        n = int(0.025 * SR)
        t = np.arange(n, dtype=np.float32) / SR
        nz = bandpass(RNG.standard_normal(n).astype(np.float32), lo, hi) * np.exp(-t / dec)
        body = 0.4 * np.sin(2 * np.pi * body_f * t) * np.exp(-t / 0.007)
        return (nz + body) * gain
    if kind == 'mouse':
        a, b = one(1.0, 1800, 6500, 0.0018, 170), one(0.5, 2000, 7000, 0.0015, 190)
        gap = 0.07
    else:
        g = float(RNG.uniform(0.6, 1.0))
        a = one(g, float(RNG.uniform(1100, 1500)), float(RNG.uniform(4200, 5600)), 0.0028, float(RNG.uniform(110, 160)))
        b = one(g * 0.35, 1500, 6000, 0.002, 150)
        gap = float(RNG.uniform(0.045, 0.07))
    out = np.zeros(int((gap + 0.03) * SR), np.float32)
    out[:len(a)] += a
    k = int(gap * SR)
    out[k:k + len(b)] += b[:len(out) - k]
    return out


# ------------------------------------------------------------------------------------------------ the score
CH = {  # chord: (bass, pad notes)
    'Dm': ('D2', ['D3', 'F3', 'A3']), 'Bb': ('Bb1', ['Bb2', 'D3', 'F3']), 'Gm': ('G1', ['G2', 'Bb2', 'D3']),
    'A': ('A1', ['A2', 'C#3', 'E3']), 'F': ('F1', ['F2', 'A2', 'C3', 'F3']), 'C': ('C2', ['C3', 'E3', 'G3']),
    'Eb': ('Eb2', ['Eb3', 'G3', 'Bb3']), 'D': ('D2', ['D3', 'F#3', 'A3']), 'Bm': ('B1', ['B2', 'D3', 'F#3']),
    'G': ('G1', ['G2', 'B2', 'D3']),
}
ARP = {'F': ['F4', 'A4', 'C5', 'A4'], 'C': ['C5', 'E5', 'G5', 'E5'], 'Dm': ['D4', 'F4', 'A4', 'F4'], 'Bb': ['Bb3', 'D4', 'F4', 'D4'],
       'Gm': ['G3', 'Bb3', 'D4', 'Bb3'], 'Eb': ['Eb4', 'G4', 'Bb4', 'G4'], 'D': ['D4', 'F#4', 'A4', 'D5'], 'A': ['A3', 'C#4', 'E4', 'A4'],
       'Bm': ['B3', 'D4', 'F#4', 'D4'], 'G': ['G3', 'B3', 'D4', 'G4']}


def chords(buf, plan, gain, bass_gain, bright=1.0, last_rel=2.2):
    for k, (t0, t1, name) in enumerate(plan):
        b, notes = CH[name]
        rel = last_rel if k == len(plan) - 1 else 1.6
        for nm in notes:
            add(buf, t0, pad_note(hz(nm), t1 - t0 + 0.6, rel=rel, bright=bright), gain)
        add(buf, t0, bass_note(hz(b), t1 - t0, rel=min(rel, 1.4)), bass_gain)


def even(t0, t1, names):
    step = (t1 - t0) / len(names)
    return [(t0 + i * step, t0 + (i + 1) * step, n) for i, n in enumerate(names)]


def score(total, cues):
    """The music stem (stereo) and the moments it must be silent."""
    buf = np.zeros((int((total + 3) * SR), 2), np.float32)
    t_a, t_b = cues['tension']
    s_a, s_b = cues['settle']
    o_a, o_b = cues['soft']
    r_a, r_b = cues['resolve']

    # 1-3: D minor; a clock at seven in the morning, a pulse under the forensics, a lift for the insight.
    insight = t_b - 11.3
    plan = even(0.0, insight, ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb']) + even(insight, t_b, ['F', 'C'])
    chords(buf, plan, 0.20, 0.12, last_rel=0.4)
    t = 0.0
    while t < 12.6:
        add(buf, t, tick(), 0.05 * (1.0 if t < 10.5 else (12.6 - t) / 2.1), pan=0.35)
        t += BEAT
    t = 13.0
    while t < t_b - 0.3:
        g = 0.30 if t < insight else 0.20
        if t >= insight and round((t - 13.0) / BEAT) % 2:
            t += BEAT
            continue
        add(buf, t, thump(), g)
        t += BEAT
    for k, (c0, c1, name) in enumerate(plan[-2:]):
        notes = ARP[name]
        t = c0 + 0.1
        i = 0
        while t < c1 - 0.2:
            add(buf, t, mallet(hz(notes[i % 4])), 0.05, pan=(-0.3, 0.3)[i % 2])
            t += BEAT
            i += 1
    cut = int(t_b * SR)  # hard silence under the plant's reply
    buf[cut - int(0.25 * SR):cut] *= ramp(int(0.25 * SR))[::-1, None]
    buf[cut:int((s_a - 0.05) * SR)] = 0

    # 4: it is already in Jira; the music settles (F major), fades before the twist.
    plan = even(s_a, s_b, ['F', 'C', 'Dm', 'Bb'])
    sec = np.zeros_like(buf)
    chords(sec, plan, 0.16, 0.09)
    t = s_a + 0.2
    i = 0
    while t < s_b - 1.5:
        name = next(n for (a, b, n) in plan if a <= t < b)
        add(sec, t, mallet(hz(ARP[name][i % 4])), 0.035, pan=(-0.25, 0.25)[i % 2])
        t += 2 * BEAT
        i += 1
    a, b = int(s_a * SR), int(s_b * SR)
    sec[a:a + int(1.2 * SR)] *= ramp(int(1.2 * SR))[:, None]
    sec[b - int(1.5 * SR):b] *= ramp(int(1.5 * SR))[::-1, None]
    sec[b:] = 0
    buf += sec

    # 5: the twist: silence for the e-stop line, then a low drone under the speed limit and the panel.
    d0, d1 = s_b + 3.2, o_a + 0.4
    add(buf, d0, drone(hz('D2'), d1 - d0), 0.10)

    # 6-8: people decide; a soft bed in B flat, quarter-note mallets.
    plan = even(o_a, o_b, ['Bb', 'F', 'Gm', 'Eb', 'Bb', 'F', 'Gm', 'Eb', 'Bb'])
    sec = np.zeros_like(buf)
    chords(sec, plan, 0.12, 0.07, bright=0.9)
    t = o_a + 0.5
    i = 0
    while t < o_b - 1.0:
        name = next(n for (a, b, n) in plan if a <= t < b)
        add(sec, t, mallet(hz(ARP[name][i % 4])), 0.03, pan=(-0.3, 0.3)[i % 2])
        t += BEAT
        i += 1
    a, b = int(o_a * SR), int(o_b * SR)
    sec[a:a + int(2.0 * SR)] *= ramp(int(2.0 * SR))[:, None]
    sec[b - int(1.0 * SR):b] *= ramp(int(1.0 * SR))[::-1, None]
    sec[b:] = 0
    buf += sec

    # 9-12: the payoff; D major, a slow pulse, the name card lands on the tonic, rings out under the architecture.
    final = r_b - 2.5
    plan = even(r_a, final, ['D', 'A', 'Bm', 'G', 'D', 'A']) + [(final, cues['end'], 'D')]
    sec = np.zeros_like(buf)
    chords(sec, plan, 0.17, 0.10, bright=1.1, last_rel=3.2)
    t = r_a + 0.2
    i = 0
    while t < final:
        name = next(n for (a, b, n) in plan if a <= t < b)
        add(sec, t, mallet(hz(ARP[name][i % 4])), 0.045, pan=(-0.3, 0.3)[i % 2])
        t += BEAT
        i += 1
    for k, nm in enumerate(['D4', 'F#4', 'A4', 'D5']):
        add(sec, final + k * BEAT / 2, mallet(hz(nm), 3.0), 0.06, pan=(-0.2, -0.05, 0.1, 0.25)[k])
    t = r_a + 0.2
    while t < r_a + 24.0:
        add(sec, t, thump(50.0), 0.15)
        t += 2 * BEAT
    a = int(r_a * SR)
    sec[a:a + int(1.0 * SR)] *= ramp(int(1.0 * SR))[:, None]
    buf += sec
    return buf


# ------------------------------------------------------------------------------------------------ voice, sfx, ducking
def place_voice(shots, wav_dir):
    """The narration track (mono) and the placements [(film_t0, clip, clip_from, clip_to)]."""
    total = max(s['end'] for s in shots)
    v = np.zeros(int((total + 3) * SR), np.float32)
    cache, placed = {}, []
    for s in shots:
        for clip, at, rng in s.get('voice') or []:
            if clip not in cache:
                cache[clip] = decode(os.path.join(E.RAW, 'audio', clip + '.mp3'), wav_dir)
            x = cache[clip]
            a, b = (rng if rng else (0.0, len(x) / SR))
            seg = x[int(a * SR):int(b * SR)].copy()
            f = int(0.012 * SR)
            seg[:f] *= ramp(f, 'lin')
            seg[-f:] *= ramp(f, 'lin')[::-1]
            t0 = s['start'] + at
            i = int(round(t0 * SR))
            v[i:i + len(seg)] += seg[:len(v) - i]
            placed.append((t0, clip, a, b))
    return v, placed


def ducking(voice, frame=0.01, depth_db=-6.0, att=0.08, rel=0.7):
    n = int(frame * SR)
    m = len(voice) // n
    rms = np.sqrt(np.mean(voice[:m * n].reshape(m, n) ** 2, axis=1) + 1e-12)
    active = (rms > 10 ** (-42 / 20)).astype(np.float32)
    g = np.zeros(m, np.float32)
    ka, kr = math.exp(-frame / att), math.exp(-frame / rel)
    cur = 0.0
    # look ahead 60 ms so the music is already down when a word starts
    look = int(0.06 / frame)
    act = np.concatenate([active[look:], np.zeros(look, np.float32)])
    act = np.maximum(act, active)
    for i in range(m):
        k = ka if act[i] > cur else kr
        cur = act[i] + (cur - act[i]) * k
        g[i] = cur
    gain_db = depth_db * g
    gain = 10 ** (gain_db / 20)
    return np.interp(np.arange(len(voice)), np.arange(m) * n + n / 2, gain).astype(np.float32)


def sfx(total, clicks, keys):
    buf = np.zeros((int((total + 3) * SR), 2), np.float32)
    for t in clicks:
        add(buf, t, click_sound('mouse'), 0.22, pan=0.1)
    last = -1.0
    for t in sorted(keys):
        if t - last < 0.075:   # typing that the picture speeds up stays at a believable rate
            continue
        add(buf, t, click_sound('key'), 0.11, pan=float(RNG.uniform(-0.15, 0.15)))
        last = t
    return buf


# ------------------------------------------------------------------------------------------------ subtitles
def sentences(text):
    parts = [p.strip() for p in re.split(r'(?<=[.?!])\s+|\s*\.\.\.\s*', text) if p.strip() and p.strip() != '...']
    return parts


def sentence_times(text, info):
    """Clip-time spans of each sentence. Sentence breaks are put in the pauses the speech actually has: of all ways to
    choose them, the one whose spans best match the sentences' lengths. Without enough pauses, spans follow length."""
    from itertools import combinations
    ss = sentences(text)
    start, end = info['start'], info['end']
    pauses = [(a, a + d) for a, d in info.get('pauses', [])]
    w = np.array([len(x) + 4 for x in ss], np.float64)
    w /= w.sum()
    k = len(ss) - 1
    if k == 0:
        return [(ss[0], start, end)]
    if k <= len(pauses):
        best = None
        for combo in combinations(pauses, k):
            edges = [start] + [v for p in combo for v in p] + [end]
            spans = [(edges[2 * i], edges[2 * i + 1]) for i in range(len(ss))]
            d = np.array([b - a for a, b in spans])
            cost = float(np.sum((d / d.sum() - w) ** 2))
            if best is None or cost < best[0]:
                best = (cost, spans)
        return [(x, a, b) for x, (a, b) in zip(ss, best[1])]
    cum = np.concatenate([[0], np.cumsum(w)]) * (end - start) + start
    return [(x, cum[i], cum[i + 1]) for i, x in enumerate(ss)]


def srt(placed, out):
    narr = {b['id']: b['text'] for b in json.load(open(os.path.join(E.HERE, 'narration.json')))['beats']}
    cues = []
    for t0, clip, a, b in placed:
        for s, sa, sb in sentence_times(narr[clip], E.CLIPS[clip]):
            mid = (sa + sb) / 2
            if a <= mid <= b:
                cues.append([t0 + sa - a, t0 + sb - a + 0.25, s])
    merged = []
    for c in sorted(cues):
        if merged and len(merged[-1][2]) + len(c[2]) < 70 and c[0] - merged[-1][1] < 0.6 and len(merged[-1][2]) < 30:
            merged[-1][1], merged[-1][2] = c[1], merged[-1][2] + ' ' + c[2]
        else:
            merged.append(c)
    for i in range(len(merged) - 1):
        merged[i][1] = min(merged[i][1], merged[i + 1][0] - 0.05)

    def ts(x):
        ms = int(round(x * 1000))
        return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'

    def wrap(s, w=42):
        if len(s) <= w:
            return s
        words, best = s.split(), None
        for k in range(1, len(words)):
            l1, l2 = ' '.join(words[:k]), ' '.join(words[k:])
            score_ = max(len(l1), len(l2))
            if best is None or score_ < best[0]:
                best = (score_, l1 + '\n' + l2)
        return best[1]
    with open(out, 'w') as f:
        for i, (a, b, s) in enumerate(merged, 1):
            f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{wrap(s)}\n\n')
    return len(merged)


# ------------------------------------------------------------------------------------------------ check picture
def levels_png(path, total, voice, music, fx, cues):
    from PIL import Image, ImageDraw
    Wd, Hd = 1800, 420
    im = Image.new('RGB', (Wd, Hd), (250, 250, 250))
    d = ImageDraw.Draw(im)
    n = int(0.1 * SR)

    def db(x):
        x = x if x.ndim == 1 else x.mean(axis=1)
        m = len(x) // n
        r = np.sqrt(np.mean(x[:m * n].reshape(m, n) ** 2, axis=1) + 1e-10)
        return 20 * np.log10(r)
    for k in ('tension', 'settle', 'soft', 'resolve'):
        a, b = cues[k]
        d.rectangle((a / total * Wd, 0, b / total * Wd, 18), fill=(220, 226, 240))
        d.text((a / total * Wd + 3, 3), k, fill=(60, 60, 90))
    for sig, col in ((voice, (40, 110, 220)), (music, (230, 120, 30)), (fx, (40, 160, 90))):
        y = db(sig)
        pts = [(i * 0.1 / total * Wd, 30 + (-(max(-70, v)) / 70) * (Hd - 50)) for i, v in enumerate(y)]
        d.line(pts, fill=col, width=1)
    for t in range(0, int(total) + 1, 10):
        x = t / total * Wd
        d.line((x, Hd - 18, x, Hd - 10), fill=(0, 0, 0))
        d.text((x + 2, Hd - 16), f'{t}', fill=(0, 0, 0))
    d.text((Wd - 330, 24), 'blue voice   orange music (ducked)   green UI', fill=(0, 0, 0))
    im.save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--timeline', required=True)
    ap.add_argument('--out-dir', required=True)
    ap.add_argument('--wav-dir')
    ap.add_argument('--no-norm', action='store_true')
    a = ap.parse_args()
    os.makedirs(a.out_dir, exist_ok=True)
    tl = json.load(open(a.timeline))
    total, shots, cues = tl['total'], tl['shots'], tl['music']

    voice, placed = place_voice(shots, a.wav_dir)
    print('voice placed:', ', '.join(f'{c}@{t:.2f}' for t, c, _, _ in placed), flush=True)
    music = score(total, cues)
    fx = sfx(total, tl['clicks'], tl['keys'])
    n = int(round(total * SR))
    voice, music, fx = voice[:n], music[:n], fx[:n]

    # levels: the music bed sits about 15 dB under the voice, and ducks 6 dB more while someone speaks
    def active_rms(x, floor_db):
        x = x if x.ndim == 1 else x.mean(axis=1)
        n50 = int(0.05 * SR)
        m = len(x) // n50
        r = np.sqrt(np.mean(x[:m * n50].reshape(m, n50) ** 2, axis=1))
        r = r[r > 10 ** (floor_db / 20)]
        return float(np.sqrt(np.mean(r ** 2))) if len(r) else 1.0
    v_rms = active_rms(voice, -40)
    m_rms = active_rms(music, -70)
    music *= (v_rms * 10 ** (MUSIC_DB / 20)) / m_rms
    fx *= v_rms / 0.08
    duck = ducking(voice, depth_db=DUCK_DB)
    music *= duck[:, None]
    tail = int(0.6 * SR)
    mix = np.stack([voice, voice], axis=1) + music + fx
    mix[-tail:] *= ramp(tail)[::-1, None]
    vo = np.stack([voice, voice], axis=1)
    print(f'peaks: mix {np.abs(mix).max():.3f} voice {np.abs(voice).max():.3f} music {np.abs(music).max():.3f} ui {np.abs(fx).max():.3f}', flush=True)

    levels_png(os.path.join(a.out_dir, 'levels.png'), total, voice, music, fx, cues)
    k = srt(placed, os.path.join(a.out_dir, 'narration.srt'))
    print('subtitles', k, flush=True)
    write_f32(os.path.join(a.out_dir, 'mix.f32'), mix)
    write_f32(os.path.join(a.out_dir, 'voice.f32'), vo)
    if not a.no_norm:
        for name in ('mix', 'voice'):
            m1, m2 = normalise(os.path.join(a.out_dir, name + '.f32'), os.path.join(a.out_dir, name + '.wav'))
            print(f"{name}: measured {m1['input_i']} LUFS, TP {m1['input_tp']} -> {m2['output_i']} LUFS, TP {m2['output_tp']}, "
                  f"LRA {m2['output_lra']}", flush=True)
            os.remove(os.path.join(a.out_dir, name + '.f32'))
    print('mix done', flush=True)


if __name__ == '__main__':
    main()
