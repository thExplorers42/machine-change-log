"""The edit decision list of the Machine Change Log film: shots, timing, cameras, captions, voice and music cues.

Shared by render.py (picture) and mix.py (sound). Every picture comes from a real recording of the production app
(raw/<take>/take.mov), a real terminal session (.cast) or the real robot files (the opening diff). Most footage plays at 1-2.2x;
waits are cut harder (Rovo's draft ~17x, the MCP answer 6x, reloads up to 8.5x); one scroll is slowed (0.57x) and a
few shots hold a frame while the voice finishes. NOTES.md lists them.

Units: page cameras and boxes are in CSS px of the 1440 x 771 page (capture px / 2, toolbar cropped);
terminal cameras are in terminal cells (col, row). Times inside a shot are seconds from the shot's start.
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.dirname(HERE)
RAW = os.path.join(FILM, 'raw')
FPS = 30
W, H = 1920, 1080
BOX = (64, 22, 1792, 960)          # where the page (or a window) sits on the canvas
CAPTION_Y = 1000                   # first caption line baseline area (strip below the box)
PAGE_W, PAGE_H = 1440, 771.4       # CSS px of the recorded page
ASPECT = BOX[2] / BOX[3]


def clip_info():
    p = os.path.join(RAW, 'audio', 'clips.json')
    return json.load(open(p)) if os.path.exists(p) else {}


CLIPS = clip_info()


def cam(t, cx, cy, w):
    return (t, cx, cy, w)


FULL = (PAGE_W / 2, PAGE_H / 2, PAGE_W)


def full(t):
    return (t,) + FULL


# ------------------------------------------------------------------------------------------------------------ shots
# A shot: kind 'page' | 'term' | 'diff' | 'image'; 'segs' = [(film_dur, src_from, src_to)], played in order;
# 'cam' = camera keys [(t, cx, cy, w)]; 'xf' = crossfade from the previous shot (s).
# 'voice' = [(clip, at, (from, to) or None)]; 'captions' = [(t0, t1, line1, line2)]; 'marks' = highlight boxes
# [(t0, t1, (x, y, w, h))] in source units.

def beats():
    B = []

    # 1-2. The moment, and why today fails: the real diff of Robot B's signed-off files against last night's.
    B.append(dict(name='1-2 the moment / why today fails', shots=[dict(
        kind='diff', dur=36.6, xf=0,
        # scroll keys: (t, top line); the checksum hunk is reached as the voice says "check the safety checksum"
        scroll=[(0.0, 0), (1.5, 0), (21.0, 66), (22.2, 66), (23.6, 'crc-8')],
        cam=[(0, 'full'), (24.5, 'full'), (31.0, 'crc-zoom')],
        marks=[(23.9, 36.6, 'crc')],
        voice=[('b01', 0.8, None), ('b02', 13.0, None)],
        captions=[(1.0, 12.4, 'Handover note, night shift:', '“Robot B kept stopping. Fixed it.”'),
                  (25.8, 36.4, '“…[the robot] does not provide a reliable audit trail showing who accessed the robot or what changes were made.”',
                   'A robot integrator, 2026')],
    )]))

    # 3. The insight: the plant's nightly backup script, its one added line, the real reply.
    B.append(dict(name='3 the insight', shots=[dict(
        kind='term', cast='plant/beat3.cast', title='plant-backups — bash', font=28, xf=0.45, cols=114,
        segs=[(3.4, 0.0, 3.4), (6.0, 3.4, 5.62), (2.1, 5.62, 7.72), (1.5, 7.72, 12.17), (2.3, 12.17, 12.6)],
        cam=[(0, 'full')],
        marks=[(5.6, 15.3, 'added-line')],
        voice=[('b03', 0.3, None)],
        silence=(11.4, 15.3),          # no music under the reply
        captions=[],
    )]))

    # 4. It is already in Jira: the queue, the safety record, its approval.
    B.append(dict(name='4 already in Jira', shots=[
        dict(kind='page', take='night', xf=0.45,
             segs=[(6.9, 2.8, 9.7)],
             cam=[cam(0, 690, 330, 1060)],
             voice=[('b04', 0.3, None)]),
        dict(kind='page', take='night', xf=0.3,
             segs=[(6.7, 11.9, 18.6), (2.3, 18.6, 18.6)],
             cam=[full(0), full(1.2), cam(3.2, 660, 330, 1100), cam(5.4, 660, 330, 1100), cam(7.0, 1150, 240, 820)]),
    ]))

    # 5. The twist: the rows that say what really changed, then the panel's reason with its source.
    B.append(dict(name='5 the twist', shots=[
        dict(kind='page', take='night', xf=0.3,
             segs=[(2.4, 18.6, 21.0), (12.2, 21.0, 28.0), (1.9, 28.0, 29.9), (6.2, 29.9, 36.0)],
             cam=[cam(0, 660, 385, 1300), cam(2.4, 675, 400, 1150), cam(14.4, 675, 395, 860),
                  cam(16.3, 675, 395, 860), cam(17.6, 680, 330, 860), cam(22.7, 680, 330, 760)],
             marks=[(7.2, 14.6, (781, 245, 104, 230)), (17.2, 22.7, (350, 316, 643, 62))],
             voice=[('b05a', 0.3, None), ('b05b', 6.3, None), ('b05c', 15.3, None)]),
        dict(kind='page', take='night', xf=0.4,
             segs=[(3.4, 38.4, 41.8)],
             cam=[cam(0, 680, 470, 820), cam(3.4, 680, 495, 770)]),
    ]))

    # 6. People decide; Rovo does the paperwork.
    B.append(dict(name='6 rovo', shots=[
        dict(kind='page', take='rovo', xf=0.4,
             segs=[(2.5, 12.9, 15.4), (1.8, 15.4, 20.5), (1.0, 20.5, 37.6)],
             cam=[cam(0, 700, 330, 1150), cam(2.6, 700, 330, 1150), cam(4.2, 1010, 330, 860)],
             voice=[('b06', 0.3, None)]),
        dict(kind='page', take='rovo', xf=0.2,
             segs=[(2.0, 37.7, 40.9), (2.2, 43.0, 53.7), (2.0, 53.7, 56.4), (0.9, 56.4, 58.2),
                   (1.0, 58.2, 65.4), (3.0, 65.4, 71.15), (1.3, 71.15, 78.0), (1.3, 78.0, 79.3)],
             cam=[cam(0, 1100, 330, 680), cam(3.9, 1100, 330, 680), cam(4.5, 1100, 545, 720),
                  cam(6.9, 1100, 545, 720), cam(7.6, 1100, 400, 760), cam(10.9, 1100, 400, 760),
                  cam(11.5, 1100, 300, 720), cam(13.7, 1100, 300, 720)]),
        dict(kind='page', take='decline', xf=0.35,
             segs=[(0.8, 14.17, 15.5), (2.0, 15.5, 19.0)],
             cam=[cam(0, 660, 400, 1000), cam(2.8, 660, 420, 940)]),
    ]))

    # 7. Decline, and the restore kit.
    B.append(dict(name='7 decline', shots=[
        dict(kind='page', take='decline', xf=0.35,
             segs=[(3.2, 25.1, 28.3), (1.8, 28.3, 31.8), (1.2, 31.8, 33.0)],
             cam=[cam(0, 1030, 250, 900)],
             voice=[('b07', 3.3, (0.0, 1.0))]),
        dict(kind='page', take='decline', xf=0.3,
             segs=[(4.3, 37.9, 42.2)],
             cam=[cam(0, 660, 445, 900), cam(4.3, 660, 450, 860)],
             voice=[('b07', 0.2, (1.25, 5.1))]),
    ]))

    # 8. The program change needs a why.
    B.append(dict(name='8 program', shots=[
        dict(kind='page', take='program', xf=0.35,
             segs=[(2.6, 7.0, 9.6)],
             cam=[cam(0, 660, 430, 1000)],
             voice=[('b08', 0.3, (0.0, 4.3))]),
        dict(kind='page', take='program', xf=0.25,
             segs=[(3.0, 20.4, 25.7), (2.4, 25.7, 29.4)],
             cam=[cam(0, 1060, 260, 1000), cam(2.8, 1060, 260, 1000), cam(3.4, 520, 470, 1050)],
             voice=[('b08', 3.2, (4.95, 7.9))]),
        dict(kind='page', take='program', xf=0.25,
             # after the click the panel spins and reloads (45.6-50.7); skim it, then hold the accepted panel
             segs=[(0.5, 35.1, 36.1), (2.2, 36.1, 43.2), (1.3, 43.2, 45.65), (0.6, 45.65, 50.75), (2.4, 50.75, 52.85)],
             cam=[cam(0, 680, 370, 900), cam(4.0, 680, 370, 900), cam(4.6, 680, 470, 900), cam(7.0, 680, 470, 840)]),
        dict(kind='page', take='program', xf=0.3,
             segs=[(1.8, 54.6, 57.4)],
             cam=[cam(0, 1060, 230, 900)]),
    ]))

    # 9. The payoff: the next backup proves the restore; the record closes itself.
    B.append(dict(name='9 payoff', shots=[
        dict(kind='term', cast='plant/beat9.cast', title='plant-backups — bash', font=28, xf=0.45, cols=114,
             segs=[(1.0, 0.0, 1.0), (2.5, 1.0, 3.5), (1.5, 3.5, 7.59), (2.4, 7.59, 8.2)],
             cam=[(0, 'region', 0, 0, 84, 15), (7.4, 'region', 0, 0, 66, 11)],
             voice=[('b09a', 0.3, None)],
             silence=(4.2, 7.7)),
        dict(kind='page', take='restored', xf=0.4,
             segs=[(2.4, 3.0, 6.6)],
             cam=[cam(0, 1040, 250, 980)]),
        dict(kind='page', take='restored', xf=0.25,
             segs=[(1.1, 9.1, 11.0), (3.6, 11.0, 16.0)],
             cam=[cam(0, 660, 330, 900), cam(4.7, 660, 310, 840)],
             voice=[('b09b', 0.4, None)]),
    ]))

    # 10. The integrator's own AI assistant asks the change log, through MCP.
    B.append(dict(name='10 integrator', shots=[dict(
        kind='term', cast='integrator/mcp.cast', title='integrator — terminal', font=17, xf=0.45,
        segs=[(0.9, 24.7, 25.6), (4.4, 25.6, 30.0), (0.7, 30.0, 30.7), (3.0, 30.7, 48.9), (1.4, 48.95, 50.35), (4.5, 50.35, 50.36)],
        # close on the question while it is typed; pull back for the tool calls; the whole answer; then its records
        cam=[(0, 'region', 0, 30, 64, 40), (5.9, 'region', 0, 30, 64, 40), (6.9, 'region', 0, 13.5, 100, 39.5),
             (9.0, 'region', 0, 13.5, 100, 39.5), (10.2, 'region', 0, 0.5, 100, 34.5), (11.4, 'region', 0, 0.5, 100, 34.5),
             (12.8, 'region', 0, 7.6, 100, 32.6)],
        hide_header=True, redact=True,
        typing=[(25.62, 29.95, 56), (30.68, 30.69, 1)],
        voice=[('b10', 0.3, None)],
    )]))

    # 11. The person, resolved: every machine matches; Robot B's timeline. The name.
    B.append(dict(name='11 resolved', shots=[
        dict(kind='page', take='machines', xf=0.45,
             segs=[(2.4, 2.6, 8.0), (2.2, 8.0, 11.45), (0.4, 11.45, 13.9), (1.4, 13.9, 16.0), (1.1, 16.0, 17.6), (2.8, 17.6, 23.6), (2.3, 23.6, 28.6), (3.4, 28.6, 33.8)],
             cam=[cam(0, 850, 300, 1120), cam(4.4, 850, 300, 1120), cam(6.4, 860, 380, 1200), cam(8.2, 860, 520, 1150),
                  cam(12.8, 860, 520, 1150), cam(15.0, 860, 470, 1150)],
             voice=[('b11a', 0.5, None), ('b11b', 9.2, None)],
             captions=[(5.4, 10.8, 'From 20 January 2027, new machinery in the EU must collect evidence of changes to its software and configuration.',
                        'Regulation (EU) 2023/1230, Annex III 1.1.9')],
             namecard=(12.9, 16.0)),
    ]))

    # 12. For judges: the architecture.
    B.append(dict(name='12 architecture', shots=[dict(
        kind='image', image='architecture.png', dur=6.5, xf=0.5,
        captions=[(0.4, 6.5, 'Forge: web trigger, queue, compare engine, workflow validator, Rovo agent with six actions, rovo:mcp with five tools.', '')],
    )]))
    return B


def shot_dur(s):
    return s['dur'] if 'dur' in s else sum(d for d, _, _ in s['segs'])


def timeline():
    """Absolute film times. Each shot starts where the previous ended (its crossfade eats into its own start)."""
    t = 0.0
    out = []
    for bi, b in enumerate(beats()):
        b_start = t
        for si, s in enumerate(b['shots']):
            s = dict(s)
            s['start'], s['end'], s['beat'], s['index'] = t, t + shot_dur(s), b['name'], (bi, si)
            out.append(s)
            t = s['end']
        b['start'], b['end'] = b_start, t
    return out, t


def music_cues(shots):
    """Music sections in film time, from the story's sound column."""
    st = {s['beat'].split(' ')[0] + '.' + str(s['index'][1]): s for s in shots}
    beat = lambda n: [s for s in shots if s['beat'].startswith(n + ' ')]
    b3, b4, b5, b6, b9, b10, b11, b12 = (beat(n) for n in ('3', '4', '5', '6', '9', '10', '11', '12'))
    return dict(
        tension=(0.0, b3[0]['start'] + b3[0]['silence'][0] - 0.1),   # low pulse under the opening and the insight
        settle=(b4[0]['start'] + 0.2, b5[0]['start'] + 5.6),   # settles a little; drops out before the e-stop line
        soft=(b6[0]['start'] + 0.2, b9[0]['start'] + b9[0]['silence'][0] - 0.1),   # soft under Rovo, decline, program
        resolve=(b9[1]['start'] - 0.1, b11[0]['end'] + 0.4),   # resolves at the payoff, calm to the end
        end=b12[0]['start'] + 3.5,
    )


if __name__ == '__main__':
    shots, total = timeline()
    for s in shots:
        v = ', '.join(f"{c}@{s['start'] + a:.1f}" for c, a, _ in s.get('voice', []))
        print(f"{s['start']:7.2f} {s['end']:7.2f} {s['end'] - s['start']:5.2f}  {s['beat']:<34} {s['kind']:<5} {s.get('take', s.get('cast', ''))!s:<22} {v}")
    print(f'total {total:.2f} s = {int(total // 60)}:{total % 60:05.2f}')
    print(json.dumps(music_cues(shots), indent=None))
