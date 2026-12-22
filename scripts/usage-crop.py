"""Turns production captures from the walks of 22 Dec 2026 into the images of USAGE-E2E.md.

Every source is a real capture of the production install in a signed-in browser (scripts/live/walk.sh,
scripts/live/rovo-note.sh, scripts/prod-reset.sh), kept in the git-ignored .dev/ui-final/. This script crops each one
to the part the guide talks about and blurs what the in-page mask left: the account's initials avatar. Jira's top
bar (account avatar) and the admin sidebar (other apps on the shared site) are cropped off.

Run: uv run --with pillow python scripts/usage-crop.py .dev/ui-final submission/usage
"""
import pathlib
import sys

from PIL import Image, ImageChops, ImageFilter

SCALE = 2                     # captures are 2x: boxes below are in CSS pixels
STD = (321, 56, 1440, None)   # without Jira's top bar and the sidebar, to the bottom (then trimmed)

# source (in the capture folder) -> (image, crop box in CSS px, blur boxes in CSS px of the source)
SHOTS = {
    'w01b-setup-again.png': ('01-setup-card.png', STD, []),
    'w02-set-up.png': ('02-set-up.png', STD, []),
    'w03-sample-cell.png': ('03-sample-cell.png', STD, []),
    'w04-sent-1.png': ('04-sample-backup-sent.png', STD, []),
    'w06-validator-MCL-2.png': ('07-validator-refusal.png', (0, 56, 1440, 865), []),
    'w15-rovo-question.png': ('05-rovo-question.png', (1003, 56, 1440, None), []),
    'w14-rovo-card.png': ('06-rovo-confirmation.png', (1003, 56, 1440, None), []),
    'w09-portal-MCL-3.png': ('08-portal-approval.png', (20, 116, 1230, 665), [(207, 524, 245, 562)]),
    'w11-history-robot-a.png': ('09-robot-a-safety-history.png', STD, []),
    'w12-sample-removed.png': ('10-sample-removed.png', STD, []),
}


def flatten(img):
    """Put the capture on white: transparent pixels (window corners) would otherwise turn black."""
    rgba = img.convert('RGBA')
    out = Image.new('RGB', rgba.size, (255, 255, 255))
    out.paste(rgba, mask=rgba.getchannel('A'))
    return out


def trim_bottom(img, margin=24 * SCALE):
    """Cut the empty white page below the content."""
    diff = ImageChops.difference(img, Image.new('RGB', img.size, (255, 255, 255))).convert('L')
    box = diff.point(lambda v: 255 if v > 12 else 0).crop((8, 0, img.width, img.height)).getbbox()
    return img.crop((0, 0, img.width, min(box[3] + margin, img.height))) if box else img


def main(src_dir, out_dir):
    src, out = pathlib.Path(src_dir), pathlib.Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for name, (dst, crop, blurs) in SHOTS.items():
        if (src / name).stat().st_size == 84102:  # the blank grey frame of a minimized window
            sys.exit(f'{name} is a blank capture')
        img = flatten(Image.open(src / name))
        for (l, t, r, b) in blurs:
            box = (l * SCALE, t * SCALE, r * SCALE, b * SCALE)
            img.paste(img.crop(box).filter(ImageFilter.GaussianBlur(9)), box)
        l, t, r, b = crop
        img = img.crop((l * SCALE, t * SCALE, r * SCALE, img.height if b is None else b * SCALE))
        if b is None:
            img = trim_bottom(img)
        img.save(out / dst, optimize=True)
        print(f'{dst}: {img.width} x {img.height}')


if __name__ == '__main__':
    main(*sys.argv[1:3])
