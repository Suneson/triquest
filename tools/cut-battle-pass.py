"""cut-battle-pass.py: the battle pass screen art (battle-pass-ui.csv, battle-pass-months.csv, 2 Dec 2026) into the app.

    python tools/cut-battle-pass.py

  MOSKE APP/Characters/Photos/Robots/Robots/UI/battle-pass/<name>.jpg into icons/battle-pass/:
    bg.webp                 the tiled blue page behind the track (no green: only resized)
    top.webp, bottom.webp   the fixed header (its window clear, the month's banner shows through) and bottom bar
    plate-free.webp, plate-pass.webp, node.webp   bp-row cut in three: the blue (free) plate, the gold (pass)
                            plate, and the level diamond (the page draws the rail)
    month-<nn>-<key>.webp   each month's banner (no green)
    seasons/season-<nn>-<key>.webp  each month's tall backdrop (battle-pass-seasons.csv), scrolled as you climb
    rewards/<name>.webp     the reward icons (PromptQueue Prompts/battle-pass-reward-icons.csv)
Build-time only (Pillow, numpy).
"""
import os, glob
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots\UI\battle-pass'
OUT = os.path.join(ROOT, 'icons', 'battle-pass')


def key(im):
    """The kit shop's key (tools/cut-kit-shop.py): the green goes clear, its spill on the edges goes."""
    rgb = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    a = 1 - np.clip((g - np.maximum(r, b) - 28) / 50, 0, 1)
    g2 = np.minimum(g, np.maximum(r, b) + 6)
    return Image.fromarray(np.dstack([r, g2, b, a * 255]).clip(0, 255).astype(np.uint8), 'RGBA')


def key_outside(im):
    """Key only the green joined to the picture's edge: a green button ringed by its rim keeps its colour."""
    from PIL import ImageDraw, ImageFilter
    k = key(im)
    a = np.asarray(k.getchannel('A'))
    clear = Image.fromarray(((a < 128) * 255).astype(np.uint8)).copy()   # its own buffer, so the fill can draw
    for x in range(5, clear.width, 97):   # seed along the top edge (a corner pixel may not be clean green)
        if clear.getpixel((x, 5)) == 255: ImageDraw.floodfill(clear, (x, 5), 128)
    outside = Image.fromarray(((np.asarray(clear) == 128) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
    keep = np.asarray(outside) == 0
    rgb = np.asarray(im.convert('RGB'))
    out = np.asarray(k).copy()
    out[keep] = np.dstack([rgb, np.full(rgb.shape[:2], 255, np.uint8)])[keep]
    return Image.fromarray(out, 'RGBA')


def tight(im, keep_height=False):
    box = im.getchannel('A').point(lambda v: 255 if v > 25 else 0).getbbox()
    if keep_height: box = (box[0], 0, box[2], im.height)
    return im.crop(box)


def diamond(im):
    """Only the level diamond: the rail stubs above and below it go clear, so the page's rail runs through unbroken.
    The diamond's rim is near-white and the rail blue, so the rim's top and bottom rows bound what stays."""
    rgba = np.asarray(im).astype(np.int16)
    light = (rgba[..., 3] > 100) & (rgba[..., :3].min(2) > 185)
    ys = np.where(light.any(1))[0]
    if not len(ys): return im
    out = np.asarray(im).copy()
    out[:max(0, ys[0] - 2), :, 3] = 0; out[ys[-1] + 3:, :, 3] = 0
    im = tight(Image.fromarray(out, 'RGBA'))
    # what is left of the rail beside the tips: strong blue pixels in the top and bottom eighths
    out = np.asarray(im).copy(); px = out.astype(np.int16)
    h = out.shape[0]; band = np.zeros(h, bool); band[:h // 8] = True; band[-h // 8:] = True
    rail = (px[..., 2] - px[..., 0] > 90) & (px[..., :3].min(2) < 185) & band[:, None]
    out[rail, 3] = 0
    return tight(Image.fromarray(out, 'RGBA'))


def fit(im, n):
    k = n / max(im.size)
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS) if k < 1 else im


def save(im, name, q=88):
    dst = os.path.join(OUT, f'{name}.webp')
    im.save(dst, quality=q, method=4)
    print(f'{name:28} {im.width}x{im.height} {os.path.getsize(dst) // 1024} KB')


def main():
    os.makedirs(OUT, exist_ok=True)
    save(fit(Image.open(os.path.join(SRC, 'bp-bg.jpg')).convert('RGB'), 900), 'bg', 80)
    save(fit(tight(key(Image.open(os.path.join(SRC, 'bp-top.jpg')))), 1100), 'top')
    save(fit(tight(key_outside(Image.open(os.path.join(SRC, 'bp-bottom.jpg')))), 1100), 'bottom')
    row = key(Image.open(os.path.join(SRC, 'bp-row.jpg')))
    w = row.width
    a, b = round(w * 0.43), round(w * 0.57)   # the middle column sits between 43% and 57% across
    save(fit(tight(row.crop((0, 0, a, row.height))), 320), 'plate-free')
    save(fit(tight(row.crop((b, 0, w, row.height))), 320), 'plate-pass')
    # the level diamond alone (the rail is drawn by the page, so rows join without a seam)
    h = row.height
    save(fit(diamond(tight(row.crop((round(w * 0.41), round(h * 0.3), round(w * 0.59), round(h * 0.7))))), 200), 'node')
    for f in sorted(glob.glob(os.path.join(SRC, 'bp-month-*.jpg'))):
        name = os.path.basename(f)[3:-4]   # month-12-gingerbread
        save(fit(unstrip(Image.open(f).convert('RGB'), os.path.basename(f)[7:9]), 1000), name, 82)
    from importlib import import_module
    unstrip = import_module('fix-season-strip').fix   # no dark strip down the middle
    # each month's season backdrop (battle-pass-seasons.csv): the scene the track climbs through
    os.makedirs(os.path.join(OUT, 'seasons'), exist_ok=True)
    for f in sorted(glob.glob(os.path.join(SRC, 'seasons', '*.jpg'))):
        save(fit(unstrip(Image.open(f).convert('RGB'), os.path.basename(f)[7:9]), 1000), 'seasons/' + os.path.basename(f)[:-4], 78)
    # the reward icons (battle-pass-reward-icons.csv), cut off their green
    os.makedirs(os.path.join(OUT, 'rewards'), exist_ok=True)
    for f in sorted(glob.glob(os.path.join(SRC, 'rewards', '*.jpg'))):
        save(fit(tight(key(Image.open(f))), 256), 'rewards/' + os.path.basename(f)[:-4])


if __name__ == '__main__':
    main()
