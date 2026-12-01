"""cream-kit-cards.py: the kit shop's card plates with a cream middle (1 Dec 2026).

    python tools/cream-kit-cards.py   ->  icons/kit/ui/card-<section>-cream.webp

The painted plates (icons/kit/ui/card-<section>.webp) have a coloured middle (red, purple, yellow, blue, white)
inside their section's border. The shop now sits each section on its own coloured quilt, so every card's middle
turns the same cream, with a darker beige strip at the foot where the price goes. The border is kept as painted.

The middle is found from the card's centre: every pixel of the centre's hue (and the gloss stripes and price
strip inside it) as one filled region. Its light and shade are kept, so the gloss still reads.
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UI = os.path.join(ROOT, 'icons', 'kit', 'ui')
CREAM = np.array([246, 241, 230], np.float32)      # #F6F1E6
BAND = np.array([222, 211, 190], np.float32)       # #DED3BE, under the price
SECTIONS = ['cycling', 'running', 'gym', 'swimming', 'casual']


def hsv(rgb):
    r, g, b = rgb[..., 0] / 255, rgb[..., 1] / 255, rgb[..., 2] / 255
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, (mx - mn) / (mx + 1e-6), mx


def middle(rgb, alpha):
    """The plate's middle: everything joined to the centre that is coloured, stopped by the thin cream line
    that runs round every middle (the rims outside it may share its hue). The white casual plate's middle is
    the light area instead."""
    h, s, v = hsv(rgb)
    H, W = alpha.shape
    cy, cx = H // 2, W // 2
    s0 = np.median(s[cy - 20:cy + 20, cx - 20:cx + 20])
    like = ((s < 0.18) & (v > 0.72)) if s0 < 0.15 else (s > 0.3)
    like &= alpha > 200
    lab, _ = ndimage.label(like)
    keep = ndimage.binary_fill_holes(lab == lab[cy, cx])
    # the gloss stripes can reach the edge: fill each row between its first and last pixel
    rows = np.zeros_like(keep)
    for y in np.where(keep.any(1))[0]:
        xs = np.where(keep[y])[0]; rows[y, xs.min():xs.max() + 1] = True
    cols = np.zeros_like(keep)
    for x in np.where(keep.any(0))[0]:
        ys = np.where(keep[:, x])[0]; cols[ys.min():ys.max() + 1, x] = True
    return rows & cols, v


def cream(name):
    im = Image.open(os.path.join(UI, f'card-{name}.webp')).convert('RGBA')
    a = np.asarray(im).astype(np.float32)
    rgb, alpha = a[..., :3], a[..., 3]
    m, v = middle(rgb, alpha)
    rows = np.where(m.any(1))[0]
    top, bot = rows.min(), rows.max()
    # the price strip starts at the sharpest darkening in the lower third of the middle
    rv = np.array([np.median(v[y][m[y]]) if m[y].any() else 0 for y in range(len(v))])
    lo = top + (bot - top) * 2 // 3
    jumps = rv[lo + 3:bot - 30] - rv[lo:bot - 33]   # the strip is a good 50 px tall; the plate's inner shadow sits below
    band_top = lo + int(np.argmin(jumps)) + 2
    upper = np.median(rv[top:band_top])
    lower = np.median(rv[band_top + 2:bot - 2])
    vref = np.where((np.arange(len(v)) >= band_top)[:, None], max(1e-6, lower), max(1e-6, upper))
    shade = np.clip(v / vref, 0.9, 1.1)[..., None]
    out = rgb.copy()
    tone = np.where((np.arange(len(v)) >= band_top)[:, None, None], BAND, CREAM)
    fill = np.clip(tone * shade, 0, 255)
    # a soft edge: blend one pixel round the region so it meets the border cleanly
    soft = ndimage.gaussian_filter(m.astype(np.float32), 0.8)[..., None]
    out = out * (1 - soft) + fill * soft
    res = np.dstack([out, alpha]).clip(0, 255).astype(np.uint8)
    dst = os.path.join(UI, f'card-{name}-cream.webp')
    Image.fromarray(res, 'RGBA').save(dst, quality=90, method=6)
    print(name, 'middle', int(m.sum()), 'px, price strip from row', band_top, 'of', bot)


if __name__ == '__main__':
    for n in SECTIONS: cream(n)
