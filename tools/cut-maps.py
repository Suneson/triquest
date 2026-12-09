"""The club race's maps (bluff-set.js): MOSKE APP/Art 9 Dec/out/maps -> icons/UI/bluff/maps.
Backdrops 1400 wide, grounds 512 tiles, props keyed off their green and trimmed, 512 tall at most."""
import os, numpy as np
from PIL import Image, ImageFilter
SRC = os.path.join(os.path.dirname(__file__), '..', '..', 'MOSKE APP', 'Art 9 Dec', 'out', 'maps')
OUT = os.path.join(os.path.dirname(__file__), '..', 'icons', 'UI', 'bluff', 'maps')
os.makedirs(OUT, exist_ok=True)
PROPS = {'forest': ['ferns', 'lantern', 'pine', 'sign'], 'summit': ['cairn', 'hut', 'larch', 'rock'], 'blizzard': ['cabin', 'marker', 'pine', 'snowman']}

def key(im):
    """Off goes the backdrop: colours near the corners' green that touch the edge (a pine's own green stays)."""
    from scipy import ndimage
    a = np.asarray(im.convert('RGB')).astype(np.float32); h, w = a.shape[:2]
    corners = np.concatenate([a[:12, :12], a[:12, -12:], a[-12:, :12], a[-12:, -12:]]).reshape(-1, 3)
    bg = np.median(corners, axis=0)
    d = np.sqrt(((a - bg) ** 2).sum(-1))
    lab, _ = ndimage.label(d < 70)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    out_ = np.isin(lab, list(edge))
    near = ndimage.binary_dilation(out_, iterations=3)
    alpha = np.where(out_, 0.0, np.where(near, np.clip((d - 45) / 60, 0, 1), 1.0))
    alpha = ndimage.gaussian_filter(alpha, 0.7)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    a[..., 1] = np.where(near, np.minimum(g, np.maximum(r, b) + 10), g)   # no green fringe at the edge
    return Image.fromarray(np.dstack([a, alpha * 255]).clip(0, 255).astype(np.uint8), 'RGBA')

for m, props in PROPS.items():
    bd = Image.open(os.path.join(SRC, f'{m}-backdrop.jpg')).convert('RGB'); bd = bd.resize((1400, round(1400 * bd.height / bd.width)), Image.LANCZOS)
    bd.save(os.path.join(OUT, f'{m}-backdrop.webp'), quality=86)
    Image.open(os.path.join(SRC, f'{m}-ground.jpg')).convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, f'{m}-ground.webp'), quality=86)
    for p in props:
        im = key(Image.open(os.path.join(SRC, f'{m}-{p}.jpg')))
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
        if im.height > 512 or im.width > 512: im.thumbnail((512, 512), Image.LANCZOS)
        im.save(os.path.join(OUT, f'{m}-{p}.webp'), quality=88)
        print(m, p, im.size)
