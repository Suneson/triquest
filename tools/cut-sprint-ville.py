"""cut-sprint-ville.py: the pictures of sprint-ville-2.csv and shop-dividers-3.csv (7 Dec) into the game.

    python tools/cut-sprint-ville.py [name ...]

Their screens are soft greens, greys and pinks, not one key colour, so a picture is cut off the colour its own
edges have: that colour and its shadow, reached from the edges, and the holes of exactly that colour.
Build-time only (Pillow, numpy, scipy).
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots\UI'
# picture: (file in icons/, long side, square canvas)
CUT = {'sprint-ville/test-2-short-with-picture': ('UI/brand/logo', 720, 0), 'sprint-ville/logo-one-line': ('UI/brand/logo-line', 560, 0),
       'battle/nav-battle': ('UI/nav/nav-battle', 128, 1), 'battle/tab-1v1': ('UI/battle/tab-1v1', 160, 1),
       'battle/tab-pvp': ('UI/battle/tab-pvp', 160, 1), 'battle/tab-pve': ('UI/battle/tab-pve', 160, 1),
       'events/nav-events': ('UI/events/nav-events', 128, 1), 'events/medal-finisher': ('UI/events/medal-finisher', 256, 1),
       'events/medal-podium': ('UI/events/medal-podium', 256, 1), 'events/parcel': ('UI/events/parcel', 256, 1), 'events/course': ('UI/events/course', 320, 0),
       'ranked/vs': ('UI/ranked/vs', 200, 1), 'ranked/kind-xp': ('UI/ranked/kind-xp', 160, 1), 'ranked/kind-days': ('UI/ranked/kind-days', 160, 1),
       'ranked/won': ('UI/ranked/won', 200, 1), 'ranked/empty': ('UI/ranked/empty', 300, 0), 'ranked/tab-essentials': ('UI/tabs/tab-base', 128, 1)}
SECTIONS = ('build', 'decor', 'train', 'recover', 'stands', 'builders')
for s in SECTIONS:
    CUT[f'base-shop/shelf-{s}'] = (f'UI/base-shop/shelf-{s}', 1000, 0)
    CUT[f'base-shop/banner-{s}'] = (f'UI/base-shop/banner-{s}', 800, 0)


def cut(src, top=1, spill=False):
    """`top`: only that much of the picture, from the top. `spill`: nothing in it is green, so any green goes."""
    im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    im = im[:round(len(im) * top)].copy()
    s = ndi.gaussian_filter(im, (1.2, 1.2, 0))
    H, W = s.shape[:2]
    bg = np.median(np.concatenate([s[:30].reshape(-1, 3), s[:, :12].reshape(-1, 3), s[:, -12:].reshape(-1, 3)]), 0); n = bg / np.linalg.norm(bg)
    grey = np.ones(3) / 3 ** .5
    k = s @ n / np.linalg.norm(bg)                       # how bright against the screen
    off = np.linalg.norm(s - (s @ n)[..., None] * n, axis=2)   # how far from its hue
    tint = np.linalg.norm(n - (n @ grey) * grey)               # a greyish screen gets a tighter limit
    lim = 7 + 40 * min(tint, .5)
    near = (off < lim * np.clip(k, .35, 1)) & (k > .3) & (k < 1.14)
    exact = (off < lim * .7) & (k > .93) & (k < 1.07)
    lab, _ = ndi.label(near)
    rim = np.setdiff1d(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])), 0)
    clear = np.isin(lab, rim)
    lab, n_ = ndi.label(ndi.binary_opening(exact & ~clear, iterations=3))
    if n_:
        size = ndi.sum(lab > 0, lab, range(1, n_ + 1))
        clear |= ndi.binary_dilation(np.isin(lab, [i + 1 for i, z in enumerate(size) if z > 500]), iterations=3) & near
    obj = ndi.binary_opening(~clear, iterations=3)
    lab, n_ = ndi.label(obj); size = ndi.sum(obj, lab, range(1, n_ + 1))
    obj = np.isin(lab, [i + 1 for i, z in enumerate(size) if z > size.max() * .004])
    # the edge pixels take the colour from just inside, so no screen colour is left on them
    core = ndi.binary_erosion(obj, iterations=3)
    idx = ndi.distance_transform_edt(~core, return_distances=False, return_indices=True)
    rgb = np.where(core[..., None], im, im[idx[0], idx[1]])
    if spill: rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) + 3)
    a = np.clip(ndi.gaussian_filter(ndi.binary_erosion(obj, iterations=1).astype(np.float32), 1.3), 0, 1)
    return Image.fromarray(np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8), 'RGBA')


def save(im, name, q=88):
    dst = os.path.join(ROOT, 'icons', *name.split('/')) + '.webp'
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, quality=q, method=6)
    print(f'{name:26} {im.width}x{im.height} {os.path.getsize(dst) // 1024} KB')


def main(only):
    for src, (name, size, square) in CUT.items():
        f = next((p for e in ('.jpg', '.png') if os.path.exists(p := os.path.join(ART, *src.split('/')) + e)), None)
        if not f or (only and src.split('/')[-1] not in only): continue
        im = cut(f, top=.69 if src.endswith('banner-stands') else 1, spill=src.startswith(('battle/', 'ranked/', 'events/medal-finisher')))
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
        k = size / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        if square: c = Image.new('RGBA', (size, size)); c.paste(im, ((size - im.width) // 2, (size - im.height) // 2)); im = c
        save(im, name)
    if not only or 'quilts' in only:
        for s in SECTIONS:
            q = Image.open(os.path.join(ART, 'base-shop', f'quilt-{s}.jpg')).convert('RGB')
            save(q.resize((720, round(q.height * 720 / q.width)), Image.LANCZOS), f'UI/base-shop/quilt-{s}', 80)
    if not only or 'icon' in only:
        a = Image.open(os.path.join(ART, 'sprint-ville', 'icon-athlete.jpg')).convert('RGB')
        for n in (180, 192, 512): a.resize((n, n), Image.LANCZOS).save(os.path.join(ROOT, 'icons', f'icon-{n}.png'), optimize=True)
    for n in ('hero-race', 'hero-xmas-5k', 'hero-xmas-10k'):
        f = os.path.join(ART, 'events', n + '.png')
        if os.path.exists(f) and (not only or n in only):
            h = Image.open(f).convert('RGB')
            if n == 'hero-xmas-10k': h = h.crop((round(h.width * .08), round(h.height * .16), round(h.width * .92), h.height))  # less sky: the runners stay above the words
            save(h.resize((1000, round(h.height * 1000 / h.width)), Image.LANCZOS), 'UI/events/' + n, 82)


if __name__ == '__main__': main(sys.argv[1:])
