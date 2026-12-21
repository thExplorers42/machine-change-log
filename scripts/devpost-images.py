"""Builds the Devpost thumbnail, the gallery images, the two diagram cards and the video's title and end cards, in the
look of submission/THEME.md, from the real screens in submission/screens/ and the rendered diagrams in
submission/diagrams/. (Screen 14 is a frame of the integrator's MCP client, filmed on production.)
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
    ('gallery-5-mcp-integrator.png', '14-mcp-answer.png', 'The integrator asks from their own AI client.',
     "An outside AI client reads the plant's change log through the app's MCP tools: what was declined, restored and accepted, and why."),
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
if not only:
    thumbnail()
if not only or 'cards' in only:
    video_card('title.png', [('What changed', 'Bold', 150, INK, 170), ('on Robot B last night?', 'Bold', 150, INK, 0)], 390)
    video_card('end.png', [('Robot Log', 'Bold', 170, INK, 220), ('The robot keeps the record. People make the call.', 'SemiBold', 52, INK, 110),
                           ('For Jira Service Management. Built on Forge.', 'Regular', 40, SUBTLE, 62),
                           ('github.com/thexplorers42/machine-change-log', 'Regular', 40, ACCENT, 0)], 330)
