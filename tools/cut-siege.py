"""cut-siege.py: the Siege board's art (siege-board.csv) cut off its green into icons/siege/<name>.webp.

    python tools/cut-siege.py

Reads MOSKE APP/Characters/Photos/Robots/Robots/UI/siege/*.jpg: the hex tiles (hex-*), the board edge, the
HP bar frame, the bonus icons (icon-*) and the hex markers (mark-*). The screen is the deep green of the
newer batches (about 1,177,68), keyed like tools/cut-kit-shop.py. Build-time only (Pillow, numpy).
The 3D props (UI/siege-props) go to Tripo instead.
"""
import glob, os
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots\UI\siege'
OUT = os.path.join(ROOT, 'icons', 'siege')
# the longest side each is kept at: a hex is drawn up to ~150 px wide on a phone, an icon up to ~56
SIZE = {'board-edge': 900, 'hp-frame': 900, 'hp-frame-red': 900}
DEFAULT = {'hex': 360, 'mark': 360, 'icon': 160, 'fx': 360, 'banner': 700, 'vs': 240}
# see-through art (the fog, the shield): the green shows through them, so it is keyed everywhere, not only round the edge
SEE_THROUGH = {'mark-fog', 'fx-shield'}


def cut(path, name):
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    a = 1 - np.clip((g - np.maximum(r, b) - 28) / 50, 0, 1)
    # only the screen round the picture is keyed: green near the screen's own colour, joined to the edges.
    # The grass on a tile is green too, and stays solid.
    key = np.median(np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3), rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)]), axis=0)
    near = (np.sqrt(((rgb - key) ** 2).sum(-1)) < 95) | (a < 0.35)
    m = Image.fromarray(np.where(near, 255, 0).astype(np.uint8)).copy()
    h, w = near.shape
    for x, y in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if m.getpixel((x, y)) == 255: ImageDraw.floodfill(m, (x, y), 128)
    screen = np.asarray(m) == 128
    # the screen's edge: a pixel or two of the soft key, so the outline isn't jagged
    from PIL import ImageFilter
    edge = np.asarray(Image.fromarray(screen.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
    if name not in SEE_THROUGH: a = np.where(screen, a * 0, np.where(edge, np.minimum(a, 1.0), 1.0))
    g2 = np.minimum(g, np.maximum(r, b) + 6)
    im = Image.fromarray(np.dstack([r, g2, b, a * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    im = im.crop(Image.fromarray((a > 0.1).astype(np.uint8) * 255).getbbox())
    n = SIZE.get(name, DEFAULT.get(name.split('-')[0], 360))
    k = n / max(im.size)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, f'{name}.webp')
    im.save(dst, quality=86, method=4)
    return dst, im.size


if __name__ == '__main__':
    total = 0
    for f in sorted(glob.glob(os.path.join(SRC, '*.jpg'))):
        name = os.path.splitext(os.path.basename(f))[0]
        dst, size = cut(f, name)
        total += os.path.getsize(dst)
        print(f'{name:16} {size[0]}x{size[1]} {os.path.getsize(dst) // 1024} KB')
    print(f'{total // 1024} KB')
