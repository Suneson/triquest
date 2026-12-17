"""cut-ranks.py <raw dir>: the rank emblems, platforms and name banners, cut off their flat magenta or green.

    python tools/cut-ranks.py "../MOSKE APP/Art 17 Dec/ranks/out"

Nine ranks (17 Dec), from the user's rank sheet. Build-time only (Pillow, numpy, scipy).
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

# v5 (17 Dec): nine ranks, platform, emblem and banner each picked from Art 17 Dec/ranks/out (a or b, c or d)
IDS = ['r01-bronze', 'r02-silver', 'r03-gold', 'r04-sapphire', 'r05-ruby', 'r06-emerald', 'r07-elite', 'r08-titan', 'r09-pro']
PICK = {   # rank: (platform, emblem, banner)
    1: ('a', 'c', 'b'), 2: ('a', 'c', 'b'), 3: ('a', 'd', 'b'), 4: ('a', 'b', 'b'), 5: ('a', 'a', 'a'),
    6: ('a', 'a', 'a'), 7: ('a', 'b', 'a'), 8: ('a', 'a', 'a'), 9: ('a', 'b', 'b'),
}


def copper(im):
    """The painted bronze came out yellow: turned towards copper, the glass left alone."""
    a = np.asarray(im).astype(np.float32)
    k = np.clip((a[..., 0] - a[..., 2] - 12) / 30, 0, 1)[..., None]
    a[..., :3] = a[..., :3] * (1 - k) + np.clip(a[..., :3] * [1.16, .93, 1.12], 0, 255) * k
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def cut(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    green = a[4, 4, 1] > a[4, 4, 0]
    k = (g - np.maximum(r, b)) if green else (np.minimum(r, b) - g)   # how much of the key colour
    al = np.clip(1 - (k - 30) / 130, 0, 1)
    lab, _ = ndimage.label(al < 0.5)
    out = np.isin(lab, [i for i in np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])) if i])
    near = ndimage.binary_dilation(out, iterations=4)
    al = np.where(near, al, 1)
    al = np.clip((ndimage.gaussian_filter(al, 0.8) - 0.25) / 0.7, 0, 1)   # a hair inside the edge: no coloured rim
    rim = ndimage.binary_dilation(out, iterations=7)
    sp = np.where(rim, np.clip(k, 0, None), 0)
    if green:
        a[..., 1] -= sp
    else:
        a[..., 0] -= sp; a[..., 2] -= sp
    im = Image.fromarray(np.dstack([np.clip(a, 0, 255), al * 255]).astype(np.uint8), 'RGBA')
    return im.crop(Image.fromarray((al > 0.1).astype(np.uint8) * 255).getbbox())


def main(raw):
    for n, (p, e, b) in PICK.items():
        im = cut(f'{raw}/plat-{n}{p}.jpg').resize((760, 300), Image.LANCZOS)   # one size, so the feet land at one height
        im.save(f'icons/UI/ranks/plat-{n:02d}.webp', quality=88, method=6)
        im = cut(f'{raw}/ban-{n}{b}.jpg'); im = im.resize((760, round(im.height * 760 / im.width)), Image.LANCZOS)
        im.save(f'icons/UI/ranks/banner-{n:02d}.webp', quality=88, method=6)
        im = cut(f'{raw}/emb-{n}{e}.jpg'); box = 280 if n < 4 else 316   # the first three have smaller wings or none
        s = box / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        c = Image.new('RGBA', (320, 320)); c.alpha_composite(im, ((320 - im.width) // 2, (320 - im.height) // 2))
        c.save(f'icons/UI/club-ranks/{IDS[n - 1]}.webp', quality=90, method=6)


os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
main(sys.argv[1])
