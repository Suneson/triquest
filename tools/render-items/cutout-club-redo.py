"""cutout-club-redo.py: the club pieces whose repaint had wrong sides or holes (8 Dec 2026), into icons/Items.

    python tools/render-items/cutout-club-redo.py "<MOSKE APP>"

- Repainted on magenta by ComfyUI (PromptQueue Prompts/club-redo.csv): green leather, felt and glass survive the cut.
- Round pieces from their concept art on grey, the same from every side: the cake stand, palm and champagne bucket.
- Sides that were copies of another side: mirrored or copied from the right one.
Run it after cutout-club4.py, which would put the old ones back.
"""
import glob, os, re, sys
import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage as ndi

APP = sys.argv[1]
OUT = 'icons/Items'
REDO = APP + '/Characters/Photos/Robots/Robots/Repaint/club-redo/'
CONCEPT = APP + '/Characters/Photos/Robots/Robots/Items/Clan/'


def save(rgb, alpha, name):
    big, n = ndi.label(alpha > 0.5)   # specks go
    if n > 1:
        size = ndi.sum(alpha > 0.5, big, range(1, n + 1))
        keep = np.isin(big, [i + 1 for i, s in enumerate(size) if s > 0.004 * size.max()])
        alpha = alpha * ndi.binary_dilation(keep, iterations=2)
    ys, xs = np.nonzero(alpha > 0.03)
    sl = slice(max(0, ys.min() - 2), ys.max() + 3), slice(max(0, xs.min() - 2), xs.max() + 3)
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)[sl], 'RGBA')
    im.thumbnail((720, 720), Image.LANCZOS)
    im.save(f'{OUT}/{name}.webp', quality=90, method=6)


def magenta(path, name):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    q = a.shape[0] // 2
    spill = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    alpha = 1 - np.clip((spill - 50) / 120, 0, 1)
    alpha = np.clip((ndi.gaussian_filter(alpha, 0.6) - 0.25) / 0.65, 0, 1)
    edge = ndi.binary_dilation(alpha < 0.98, iterations=4)
    lim = a[..., 1] + 12
    rgb = a.copy()
    for c in (0, 2): rgb[..., c] = np.where(edge & (spill > 12), np.minimum(a[..., c], np.maximum(lim, a[..., c] - spill + 12)), a[..., c])
    for i, side in enumerate('abcd'):
        sl = slice(i // 2 * q, (i // 2 + 1) * q), slice(i % 2 * q, (i % 2 + 1) * q)
        save(rgb[sl], alpha[sl], f'{name}-{side}')


def grey(name, holes):
    a = np.asarray(Image.open(CONCEPT + name + '.jpg').convert('RGB')).astype(np.float32)
    bg = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), 0)
    near = np.abs(a - bg).max(2) < 14
    lab, n = ndi.label(near)
    out = np.isin(lab, list(set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}))
    if holes:
        size = ndi.sum(near, lab, range(n + 1)); out |= near & (size[lab] > 60)
    out = ndi.binary_dilation(out, iterations=2)
    alpha = np.clip(ndi.gaussian_filter((~out).astype(np.float32), 0.9), 0, 1)
    for side in 'abcd': save(a, alpha, f'{name}-{side}')


def side(name, to, frm, flip):
    im = Image.open(f'{OUT}/{name}-{frm}.webp').convert('RGBA')
    return f'{OUT}/{name}-{to}.webp', ImageOps.mirror(im) if flip else im.copy()


for f in sorted(glob.glob(REDO + '*.jpg')): magenta(f, re.sub(r'(_v\d+)?\.jpg$', '', os.path.basename(f)))
grey('clan-cake-stand', False); grey('clan-potted-palm', True); grey('clan-champagne-bucket', False)
if '--sides' in sys.argv:   # once, on cutout-club4.py's pictures
    todo = [side('clan-persian-rug', 'c', 'a', False), side('clan-persian-rug', 'd', 'b', False),
            side('clan-shuffleboard', 'a', 'c', False), side('clan-shuffleboard', 'b', 'd', False),
            side('clan-globe-bar', 'b', 'a', True), side('clan-penny-farthing', 'd', 'a', True),
            side('clan-brass-till', 'a', 'b', False), side('clan-brass-till', 'b', 'a', False),
            side('clan-coffee-table', 'b', 'a', True), side('clan-coffee-table', 'c', 'd', True)]
    for path, im in todo: im.save(path, quality=90, method=6)
