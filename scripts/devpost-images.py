"""Builds the Devpost thumbnail, the gallery images, the two diagram cards and the video's title and end cards, in the
look of submission/THEME.md, from the real screens in submission/screens/ and the rendered diagrams in
submission/diagrams/. (Gallery 5 sets a real transcript as text.)
Run: uv run --with pillow python scripts/devpost-images.py <folder with Inter-*.ttf>
"""
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'submission'
SCREENS, OUT = ROOT / 'screens', ROOT / 'devpost'
FONTS = pathlib.Path(sys.argv[1])
# submission/THEME.md
PAGE, CARD, INK, SUBTLE, BORDER, ACCENT = '#F8F8F8', '#FFFFFF', '#292A2E', '#505258', '#DDDEE1', '#1868DB'

GALLERY = [
    ('gallery-1-machines.png', '01-machines.png', 'One robot changed overnight. Jira knows.',
     'Every robot against the configuration that was signed off, with the next step for the one that differs.'),
    ('gallery-2-safety-record.png', '04-safety-panel.png', 'Six safety settings changed. Each one sourced.',
     'Signed off and found, side by side. The safety engineer approves or declines in Jira Service Management.'),
    ('gallery-3-rovo-review-note.png', '05-rovo-review-note.png', 'Rovo writes the review note. You confirm.',
     "The Rovo agent Robot Log Reviewer drafts from the record's own data. It posts the note only after a person confirms."),
    ('gallery-4-restored.png', '12-robot-b-timeline.png', 'The next backup closes the record.',
     'Declined, put back, verified: a later backup matched sign-off, so the record closed as Restored. Nobody ticked a box.'),
    ('diagram-user-flow.png', '../diagrams/user-flow.png', 'The backup the plant already takes is the record.',
     'Blue: Robot Log. Orange: a person acts or decides. Green: back to a signed-off state. Grey: what the plant already has.'),
    ('diagram-architecture.png', '../diagrams/architecture.png', 'How it is built on Forge',
     'A web trigger and queue feed the compare engine; Jira Service Management holds the records and approvals; a Rovo agent and MCP tools read the same actions.'),
]


def font(weight, size):
    return ImageFont.truetype(str(FONTS / f'Inter-{weight}.ttf'), size)


def background(w, h):
    return Image.new('RGB', (w, h), PAGE)


def wrap(draw, text, f, width):
    lines = ['']
    for word in text.split():
        trial = (lines[-1] + ' ' + word).strip()
        if draw.textlength(trial, font=f) > width:
            lines.append(word)
        else:
            lines[-1] = trial
    return lines


def card(base, img, x, y, radius=12):
    mask = Image.new('L', (img.width * 2, img.height * 2), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, mask.width - 1, mask.height - 1), radius * 2, fill=255)
    base.paste(img, (x, y), mask.resize(img.size, Image.LANCZOS))
    ImageDraw.Draw(base).rounded_rectangle((x - 1, y - 1, x + img.width, y + img.height), radius, outline=BORDER, width=2)


def gallery(dst, src, title, sub):
    shot = Image.open(SCREENS / src).convert('RGB')
    shot = shot.resize((1304, round(shot.height * 1304 / shot.width)), Image.LANCZOS)
    lines = wrap(ImageDraw.Draw(shot), sub, font('Regular', 26), 1288)
    top = 176 + 36 * len(lines)
    img = background(1400, top + shot.height + 48)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((56, 44, 141, 53), 4, fill=ACCENT)
    d.text((56, 74), title, font=font('Bold', 46), fill=INK)
    y = 144
    for line in lines:
        d.text((56, y), line, font=font('Regular', 26), fill=SUBTLE)
        y += 36
    card(img, shot, 48, top)
    img.save(OUT / dst, optimize=True)
    print(dst, img.size)


def mcp_answer():
    """The real answer in submission/proof/mcp-agent-run.md, session 1, set as text (shortened at the ellipsis)."""
    mono = lambda w, s: ImageFont.truetype(str(FONTS / f'JetBrainsMono-{w}.ttf'), s)
    img = background(1400, 1040)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((56, 44, 141, 53), 4, fill=ACCENT)
    d.text((56, 74), "The robot's builder asks their own AI.", font=font('Bold', 46), fill=INK)
    d.text((56, 144), 'A real Claude Code session on the production app, over Atlassian MCP. Set from its transcript.', font=font('Regular', 26), fill=SUBTLE)
    d.rounded_rectangle((48, 212, 1352, 992), 12, fill='#1D1F24')
    white, grey, blue, red, amber = '#F4F5F7', '#A9ABAF', '#8FB8F6', '#FD9891', '#FBC828'
    d.rounded_rectangle((80, 242, 1320, 312), 8, fill='#2F3238')
    d.text((104, 258), '> What changed on Robot B last night?', font=mono('Bold', 28), fill=white)
    y = 336
    for call in ('search-changes  Robot B, 1 day', 'get-change-record  MCL-1', 'get-change-record  MCL-2'):
        d.ellipse((104, y + 9, 114, y + 19), fill='#82B536')
        d.text((128, y), call, font=mono('Regular', 20), fill=grey)
        y += 32
    y += 20
    for line in wrap(d, "Robot B's safety configuration and its pulley_v3 program both differ from sign-off.", mono('Bold', 23), 1190):
        d.text((104, y), line, font=mono('Bold', 23), fill=white)
        y += 34
    for head, col, rows in [
        ('Safety: MCL-1, waiting for approval', red, [
            ('Emergency stop input (channel A)', 'Configurable input 0', 'Not assigned'), ('Emergency stop input (channel B)', 'Configurable input 1', 'Not assigned'),
            ('Reduced mode input (channel A)', 'Configurable input 2', 'Not assigned'), ('Reduced mode input (channel B)', 'Configurable input 3', 'Not assigned'),
            ('Reduced mode: tool speed limit', '0.25 m/s', '0.75 m/s'), ('Safety checksum', '4170629268', '2748684593')]),
        ('Program pulley_v3: MCL-2, under review', amber, [
            ('MoveL to turn_left (Center grasp)', '600 mm/s', '800 mm/s'), ('MoveL to pick_1 (Center grasp)', '600 mm/s', '800 mm/s'), ('MoveL to above_inclined', '250 mm/s', '800 mm/s')]),
    ]:
        y += 22
        d.text((104, y), head, font=mono('Bold', 22), fill=blue)
        y += 38
        for name, was, now in rows:
            d.text((104, y), name, font=mono('Regular', 21), fill=white)
            d.text((640, y), was, font=mono('Regular', 21), fill=grey)
            d.text((980, y), now, font=mono('Bold', 21), fill=col)
            y += 34
    d.text((104, y + 16), '\u2026', font=mono('Regular', 21), fill=grey)
    img.save(OUT / 'gallery-5-mcp-integrator.png', optimize=True)
    print('gallery-5-mcp-integrator.png', img.size)


def thumbnail():
    img = background(1500, 1000)
    # Two real screens at the right, running off the edge.
    for src, crop_h, width, x, y in [('02-robot-b-differences.png', 1300, 1180, 772, 110), ('01-machines.png', 900, 1180, 846, 640)]:
        shot = Image.open(SCREENS / src).convert('RGB')
        shot = shot.crop((0, 0, shot.width, min(crop_h, shot.height)))
        shot = shot.resize((width, round(shot.height * width / shot.width)), Image.LANCZOS)
        card(img, shot.crop((0, 0, 1500 - x + 40, min(shot.height, 490 if y == 110 else 320))), x, y)
    d = ImageDraw.Draw(img)
    big = font('Bold', 92)
    d.text((78, 250), 'What changed', font=big, fill=INK)
    d.text((78, 356), 'on ', font=big, fill=INK)
    d.text((78 + d.textlength('on ', font=big), 356), 'Robot B', font=big, fill=ACCENT)
    d.text((78, 462), 'last night?', font=big, fill=INK)
    d.rounded_rectangle((80, 600, 185, 610), 5, fill=ACCENT)
    d.text((78, 638), 'Robot Log', font=font('SemiBold', 54), fill=INK)
    d.text((80, 708), 'for Jira Service Management', font=font('Regular', 33), fill=SUBTLE)
    img.save(OUT / 'devpost-thumbnail-1500x1000.png', optimize=True)
    print('thumbnail', img.size)


def video_card(dst, lines, y):
    img = background(1920, 1080)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((160, y - 52, 280, y - 40), 6, fill=ACCENT)
    for text, weight, size, colour, gap in lines:
        d.text((156 if size > 80 else 160, y), text, font=font(weight, size), fill=colour)
        y += gap
    (ROOT / 'cards').mkdir(exist_ok=True)
    img.save(ROOT / 'cards' / dst, optimize=True)
    print(dst, img.size)


only = sys.argv[2:]   # optional: names of the images to build, or 'cards'
for row in GALLERY:
    if not only or row[0] in only:
        gallery(*row)
if not only or 'gallery-5-mcp-integrator.png' in only:
    mcp_answer()
if not only:
    thumbnail()
if not only or 'cards' in only:
    video_card('title.png', [('What changed', 'Bold', 150, INK, 170), ('on Robot B last night?', 'Bold', 150, INK, 0)], 390)
    video_card('end.png', [('Robot Log', 'Bold', 170, INK, 220), ('The robot keeps the record. People make the call.', 'SemiBold', 52, INK, 110),
                           ('For Jira Service Management. Built on Forge.', 'Regular', 40, SUBTLE, 62),
                           ('github.com/thexplorers42/machine-change-log', 'Regular', 40, ACCENT, 0)], 330)
