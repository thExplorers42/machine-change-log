"""Turns the raw gallery captures (scripts/gallery.sh) into the submission images.

Crops off Jira's top bar and the left sidebar, which on the shared demo site list other apps and the account's
avatar, then trims empty page at the bottom. Names and the backup address were already masked in the page.

Run: uv run --with pillow python scripts/gallery-crop.py <raw-dir> <out-dir>
"""
import pathlib
import sys

from PIL import Image, ImageChops

SCALE = 2                       # captures are 2x
TOP, SIDE = 56 * SCALE, 321 * SCALE  # Jira's top bar, and the sidebar with its 1 px border, in pixels
CORNER = 28                     # the window's rounded bottom corner (transparent in the capture), in pixels

# capture -> submission image, in the story's order
NAMES = {
    'g01-machines': '01-machines.png',
    'g02-robot-b-differences': '02-robot-b-differences.png',
    'g03-safety-record': '03-safety-record.png',
    'g04-safety-panel': '04-safety-panel.png',
    'g05-rovo-draft': '05-rovo-review-note.png',
    'g06-program-record': '06-program-record.png',
    'g07-program-decision': '07-program-decision.png',
    'g08-restore-required': '08-restore-required.png',
    'g09-restore-kit': '09-restore-kit.png',
    'g10-restored': '10-restored.png',
    'g11-machines-match': '11-machines-match.png',
    'g12-robot-b-timeline': '12-robot-b-timeline.png',
    'g13-backup-address': '13-backup-address.png',
}


def flatten(img):
    """Put the capture on white: transparent pixels (window corners) would otherwise turn black."""
    rgba = img.convert('RGBA')
    out = Image.new('RGB', rgba.size, (255, 255, 255))
    out.paste(rgba, mask=rgba.getchannel('A'))
    return out


def trim_bottom(img, margin=24 * SCALE, widest=2.0):
    """Cut the empty white page below the content, but never make the image wider than `widest`:1."""
    rgb = img.convert('RGB')
    diff = ImageChops.difference(rgb, Image.new('RGB', rgb.size, (255, 255, 255))).convert('L')
    # Ignore a thin strip at the left edge, where a page border can run the full height.
    box = diff.point(lambda v: 255 if v > 12 else 0).crop((8, 0, img.width, img.height)).getbbox()
    if not box:
        return img
    bottom = max(box[3] + margin, int(img.width / widest))
    return img.crop((0, 0, img.width, min(bottom, img.height)))


def main(raw_dir, out_dir):
    raw, out = pathlib.Path(raw_dir), pathlib.Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    missing = []
    for src, dst in NAMES.items():
        path = raw / f'{src}.png'
        if not path.exists():
            missing.append(src)
            continue
        img = flatten(Image.open(path))
        img = trim_bottom(img.crop((SIDE, TOP, img.width, img.height - CORNER)))
        img.save(out / dst, optimize=True)
        print(f'{dst}  {img.width}x{img.height}')
    if missing:
        print('missing captures: ' + ', '.join(missing))
        return 1
    return 0


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    sys.exit(main(sys.argv[1], sys.argv[2]))
