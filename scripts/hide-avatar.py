"""Blurs the account's initials avatar (Jira's purple circle) wherever it appears in the given screenshots.
Run: uv run --with pillow --with numpy --with scipy python scripts/hide-avatar.py <image.png>...
"""
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

for path in sys.argv[1:]:
    img = Image.open(path).convert('RGB')
    a = np.asarray(img).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    purple = (abs(r - 82) < 22) & (abs(g - 67) < 22) & (abs(b - 170) < 25)
    lab, _ = ndimage.label(ndimage.binary_dilation(purple, iterations=3))
    hits = 0
    for s in ndimage.find_objects(lab):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        if not (16 <= h <= 120 and 0.7 < w / h < 1.4) or purple[s].mean() < 0.35:
            continue
        box = (max(s[1].start - 2, 0), max(s[0].start - 2, 0), min(s[1].stop + 2, img.width), min(s[0].stop + 2, img.height))
        img.paste(img.crop(box).filter(ImageFilter.GaussianBlur(max(6, h / 4))), box[:2])
        hits += 1
    if hits:
        img.save(path, optimize=True)
    print(path.rsplit('/', 1)[-1], hits)
