"""Crops UI captures into submission/ui-upgrade/: Jira's top bar and sidebar go (they show other apps and the avatar).

Run: uv run --with pillow python scripts/before-after.py <capture.png> <out.png> [bottom-px]
"""
import importlib.util
import pathlib
import sys

from PIL import Image

spec = importlib.util.spec_from_file_location('gc', pathlib.Path(__file__).with_name('gallery-crop.py'))
gc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gc)

img = gc.flatten(Image.open(sys.argv[1]))
bottom = int(sys.argv[3]) * gc.SCALE if len(sys.argv) > 3 else img.height - gc.CORNER
img = gc.trim_bottom(img.crop((gc.SIDE, gc.TOP, img.width, bottom)), widest=2.6)
img.save(sys.argv[2], optimize=True)
print(sys.argv[2], img.size)
