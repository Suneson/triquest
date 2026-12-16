"""cut-ranks.py <platforms|emblems> <raw dir>: the rank platforms and emblems, cut off their flat magenta or green.

    python tools/cut-ranks.py platforms "../MOSKE APP/Art 15 Dec/out/plat7"
    python tools/cut-ranks.py emblems "../MOSKE APP/Art 15 Dec/out/emb"

All platforms copy number 7's front view. Build-time only (Pillow, numpy, scipy).
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

PLATS = {1: 'p7-01a', 2: 'p7-02a', 3: 'p7-03a', 4: 'p7-04a', 5: 'p7-05b', 6: 'p7-06b', 8: 'p7-08c', 9: 'p7-09a', 10: 'p7-10b'}
EMBS = {'r01-5k': 'emb-01b', 'r02-10k': 'emb-02b', 'r03-21k': 'emb-03a', 'r04-sprint': 'emb-04b', 'r05-113': 'emb-05b',
        'r06-42k': 'emb-06d', 'r07-82k': 'emb-07c', 'r08-226': 'emb-08f', 'r09-moske': 'emb-09a', 'r10-challenger': 'emb-10e'}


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


def main(what, raw):
    if what == 'platforms':
        for n, f in PLATS.items():
            im = cut(f'{raw}/{f}.jpg'); im = im.resize((760, 300), Image.LANCZOS)   # one size, so the feet land at one height
            im.save(f'icons/UI/ranks/plat-{n:02d}.webp', quality=88, method=6); print(n, im.size)
    else:
        for n, f in EMBS.items():
            im = cut(f'{raw}/{f}.jpg'); s = 312 / max(im.size)
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
            c = Image.new('RGBA', (320, 320)); c.alpha_composite(im, ((320 - im.width) // 2, (320 - im.height) // 2))
            c.save(f'icons/UI/club-ranks/{n}-v3.webp', quality=90, method=6); print(n, im.size)


os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
main(*sys.argv[1:3])
