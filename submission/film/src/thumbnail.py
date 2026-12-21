#!/usr/bin/env python3
"""The film's thumbnail (1280 x 720): a real frame of the safety record from the film, and the question the film opens
with. Nothing of the twist.

  thumbnail.py <film frame png, 1920x1080> <out.png>
"""
import os, sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import edit as E  # noqa: E402

FONTS = os.path.join(E.RAW, 'fonts')
TW, TH = 1280, 720


def font(name, px):
    from PIL import ImageFont
    return ImageFont.truetype(os.path.join(FONTS, name), px)


def main(src, out):
    frame = Image.open(src).convert('RGB')
    bx, by, bw, bh = E.BOX
    page = frame.crop((bx + 150, by, bx + 150 + 1260, by + bh))   # the record, without the sidebar sliver
    # background: the film's navy gradient
    y = np.linspace(0, 1, TH)[:, None, None]
    bg = (np.array([17, 24, 39]) * (1 - y) + np.array([8, 11, 20]) * y) * np.ones((TH, TW, 3))
    im = Image.fromarray(bg.astype(np.uint8))
    # the app card on the right, bleeding off the right and bottom edges
    cw = 870
    ch = int(page.height * cw / page.width)
    card = page.resize((cw, ch), Image.LANCZOS)
    x0, y0 = 470, 78
    sh = Image.new('L', (TW, TH), 0)
    ImageDraw.Draw(sh).rounded_rectangle((x0 + 10, y0 + 18, x0 + cw + 40, y0 + ch + 40), 26, fill=170)
    sh = sh.filter(ImageFilter.GaussianBlur(26))
    im.paste((0, 0, 0), (0, 0), sh)
    mask = Image.new('L', (cw, ch), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, cw - 1, ch + 40), 22, fill=255)
    im.paste(card, (x0, y0), mask)
    # a soft fade from the text side over the card's left edge
    fade = np.zeros((TH, TW), np.float32)
    xs = np.arange(TW)
    fade[:] = np.clip((640 - xs) / 140.0, 0, 1)[None, :] * 0.85
    arr = np.asarray(im).astype(np.float32)
    navy = np.array([14, 19, 32], np.float32)
    arr = arr * (1 - fade[..., None]) + navy * fade[..., None]
    im = Image.fromarray(arr.astype(np.uint8))
    d = ImageDraw.Draw(im)
    # the question
    f1 = font('Inter-Bold.ttf', 66)
    lines = ['What changed', 'on Robot B', 'last night?']
    ty = 150
    for ln in lines:
        d.text((64, ty), ln, font=f1, fill=(248, 250, 252))
        ty += 80
    # amber rule, then the name
    d.rounded_rectangle((66, ty + 26, 66 + 90, ty + 33), 3, fill=(245, 158, 11))
    d.text((64, ty + 58), 'Machine Change Log', font=font('Inter-SemiBold.ttf', 36), fill=(248, 250, 252))
    d.text((64, ty + 106), 'for Jira Service Management', font=font('Inter-Regular.ttf', 25), fill=(170, 182, 200))
    im.save(out)
    print(out, im.size)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
