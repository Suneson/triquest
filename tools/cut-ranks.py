"""cut-ranks.py <raw dir>: the rank emblems, platforms and name banners, cut off their flat magenta or green.

    python tools/cut-ranks.py "../MOSKE APP/Art 15 Dec/out"

All platforms copy number 7's front view. Build-time only (Pillow, numpy, scipy).
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

PLATS = {1: 'plat8/p8-01a', 2: 'plat8/p8-02b', 3: 'plat8/p8-03a', 4: 'plat7/p7-04a', 5: 'plat8/p8-05a', 6: 'plat7/p7-06b',
         8: 'plat7/p7-08c', 9: 'plat7/p7-09a', 10: 'plat7/p7-10b'}
EMBS = {'r01-5k': 'r4-01b', 'r02-10k': 'r4-02c', 'r03-21k': 'r4-03a', 'r04-sprint': 'r4-04b', 'r05-113': 'r4-05b',
        'r06-42k': 'r4-06a', 'r07-82k': 'r4-07b', 'r08-226': 'r4-08e', 'r09-moske': 'r4-09b', 'r10-challenger': '../emb/emb-10f'}
BANS = {1: 'ban-01a', 2: 'ban-02b', 3: 'ban-03b'}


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
    for n, f in PLATS.items():
        im = cut(f'{raw}/{f}.jpg').resize((760, 300), Image.LANCZOS)   # one size, so the feet land at one height
        (copper(im) if n == 1 else im).save(f'icons/UI/ranks/plat-{n:02d}.webp', quality=88, method=6)
    for n, f in BANS.items():
        im = cut(f'{raw}/ban/{f}.jpg'); im = im.resize((760, round(im.height * 760 / im.width)), Image.LANCZOS)
        (copper(im) if n == 1 else im).save(f'icons/UI/ranks/banner-{n:02d}.webp', quality=88, method=6)
    for n, f in EMBS.items():
        im = cut(f'{raw}/emb4/{f}.jpg'); box = 262 if n < 'r04' else 316   # the first three have no wings: a little smaller
        s = box / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        if n == 'r01-5k':
            im = copper(im)
        c = Image.new('RGBA', (320, 320)); c.alpha_composite(im, ((320 - im.width) // 2, (320 - im.height) // 2))
        c.save(f'icons/UI/club-ranks/{n}-v4.webp', quality=90, method=6)


os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
main(sys.argv[1])
