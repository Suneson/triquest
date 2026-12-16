"""cut-club-walls.py: the club room's walls, one set a club level, and the floor not yet opened.

  python tools/cut-club-walls.py                     writes icons/Club/club-wall-* and js/core/club-walls.js, then: node tools/make-ktx.mjs
  python tools/cut-club-walls.py look <level> <png>  the joined picture with that level on it

Each painting (MOSKE APP/Art 15 Dec/out/walls/wall-N.jpg) is the same crop of the Ville club picture with its two walls
repainted; only the walls are kept, so the town round them never changes. wall-0 is bare plaster: it stands along the
part of the room a small or medium club hasn't opened yet.
"""
import json, os, sys
import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, '..', 'MOSKE APP', 'Art 15 Dec')
OUT = os.path.join(ROOT, 'icons', 'Club')
REV = 'r1'
S, T = 3840, 64
K = 100 / T
UP = 10 * T
CX, CY = S / 2, 17.5 * T
BOX = (256, 1300, 3584, 2708)      # the crop that was painted, in the 3840 x 4480 picture
SCREED = 'icons/Tiles/polished-concrete.webp'
SIZE = {n: 24 if n < 4 else 36 if n < 7 else 48 for n in range(1, 11)}
read = lambda p: cv2.imdecode(np.fromfile(p, np.uint8), cv2.IMREAD_COLOR)
W, H = BOX[2] - BOX[0], BOX[3] - BOX[1]
P = lambda u, v, z=0: (CX + (u - v) * T / 2 - BOX[0], CY + UP + (u + v) * T / 4 - z * T * .612 - BOX[1])


def poly(pts, blur=1.2, shape=None, shift=(0, 0)):
    m = np.zeros(shape or (H, W), np.float32)
    cv2.fillPoly(m, [np.int32([(x + shift[0], y + shift[1]) for x, y in pts])], 1.)
    return cv2.GaussianBlur(m, (0, 0), blur)


def painting(n):
    return cv2.resize(read(os.path.join(ART, 'out', 'walls', f'wall-{n}.jpg')), (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)


WALLS = [P(-1.4, 49.1, 8.7), P(-1.4, -1.4, 8.7), P(49.1, -1.4, 8.7), P(49.1, 0, 0), P(0, 0, 0), P(0, 49.1, 0)]


def wall(n):
    """The two walls of a level: (bgr, alpha)."""
    im, size = painting(n), SIZE[n]
    if size < 48:
        x = np.arange(W)[None, :] + BOX[0]
        shut = (np.abs(x - CX) > size * T / 2).astype(np.float32)
        shut = cv2.GaussianBlur(np.repeat(shut, H, 0), (0, 0), 1)[..., None]
        im = im * (1 - shut) + painting(0) * shut
    # where the painting's black floor creeps over the wall's foot, the wall just above it goes on
    foot = P(0, 0)[1] + np.abs(np.arange(W) + BOX[0] - CX) / 2
    yy = np.arange(H)[:, None]
    for _ in range(3):
        dark = (yy > foot - 26) & (im.max(2) < 22)
        up = np.roll(im, 14, 0)
        im[dark] = up[dark]
    return im, poly(WALLS)


def shut(n):
    """The floor a club of this level hasn't opened: bare screed behind a timber kerb. (bgr, alpha), or None."""
    size = SIZE[n]
    if size == 48:
        return None
    h = H + 900      # the floor runs below the painted crop
    yy, xx = np.mgrid[0:h, 0:W].astype(np.float32)
    p, q = (xx + BOX[0] - CX) / (T / 2), (yy + BOX[1] - CY - UP) / (T / 4)
    u, v = (p + q) / 2, (q - p) / 2
    tex = read(os.path.join(ROOT, SCREED))
    tex = cv2.resize(tex[..., :3] if tex.ndim == 3 else tex, (512, 512), interpolation=cv2.INTER_AREA)
    f = cv2.remap(tex, (np.mod(u / 6, 1) * 511).astype(np.float32), (np.mod(v / 6, 1) * 511).astype(np.float32), cv2.INTER_LINEAR).astype(np.float32)
    f = f * .35 + np.float32((176, 184, 192)) * .55
    far = np.maximum(u, v) - size
    f *= (1 - .3 * np.exp(-np.clip(np.minimum(u, v), 0, 99) / 1.1))[..., None]      # darker along the walls
    f *= (1 - .28 * np.exp(-np.clip(far - .5, 0, 99) / .5))[..., None]              # and behind the kerb
    a = poly([P(size, 0), P(48, 0), P(48, 48), P(0, 48), P(0, size), P(size, size)], 1, (h, W))
    z = .35      # the kerb: a board lying along the edge
    w = .45
    for top, side, pts in (
        ((122, 168, 206), (84, 122, 158), ((0, size), (size + w, size), (size + w, size + w), (0, size + w))),
        ((134, 180, 216), (70, 104, 138), ((size, 0), (size, size + w), (size + w, size + w), (size + w, 0)))):
        front = [pts[2], pts[3]] if pts[0][0] == 0 else [pts[2], pts[3]]
        e = poly([P(*front[0]), P(*front[1]), P(*front[1], z), P(*front[0], z)], .8, (h, W))[..., None]
        t = poly([P(*c, z) for c in pts], .8, (h, W))[..., None]
        f = f * (1 - e) + np.float32(side) * e
        f = f * (1 - t) + np.float32(top) * t
        a = np.maximum(a, np.maximum(e, t)[..., 0])
    return f, a


def layer(n):
    """Walls and closed floor of a level together, BOX wide, 900 px longer: RGBA."""
    im, a = wall(n)
    im, a = np.vstack([im, np.zeros((900, W, 3), np.float32)]), np.vstack([a, np.zeros((900, W), np.float32)])
    fl = shut(n)
    if fl:
        f, b = fl
        im, a = im * (1 - b[..., None]) + f * b[..., None], np.maximum(a, b)
    return Image.fromarray(np.dstack([im.clip(0, 255)[..., ::-1], a * 255]).astype(np.uint8), 'RGBA')


if __name__ == '__main__':
    if sys.argv[1:2] == ['look']:
        n = int(sys.argv[2])
        tiles = os.path.join(ROOT, 'icons', 'Club')
        pic = Image.new('RGB', (S, S + UP))
        for j in range(7):
            for i in range(6):
                pic.paste(Image.open(os.path.join(tiles, f'ville-{j}-{i}-r2.webp')).convert('RGB'), (i * 640, j * 640))
        l = layer(n)
        pic.paste(l, BOX[:2], l)
        pic.crop((0, 1100, S, 4200)).resize((1280, 1033)).save(sys.argv[3])
        sys.exit()
    N, sets = 640, {}
    for f in os.listdir(OUT):
        if f.startswith('club-wall-'):
            os.remove(os.path.join(OUT, f))
    for n in SIZE:
        pic, tiles = layer(n), []
        for j in range(0, pic.height, N):
            for i in range(0, pic.width, N):
                box = (i, j, min(i + N, pic.width), min(j + N, pic.height))
                t = pic.crop(box)
                if not t.getchannel('A').getextrema()[1]:
                    continue
                name = f'icons/Club/club-wall-{n}-{j // N}-{i // N}-{REV}.webp'
                t.save(os.path.join(ROOT, name), quality=88, method=6)
                tiles.append(dict(src=name, x=(BOX[0] + i) * K, y=(BOX[1] + j) * K, w=t.width * K, h=t.height * K))
        sets[n] = dict(size=SIZE[n], tiles=tiles)
        print(n, len(tiles), sum(os.path.getsize(os.path.join(ROOT, t['src'])) for t in tiles) // 1024, 'KB')
    with open(os.path.join(ROOT, 'js', 'core', 'club-walls.js'), 'w', newline='\n') as fh:
        fh.write("// club-walls.js: each club level's walls, and the floor it hasn't opened yet, drawn on the town picture (club-art.js) in world px.\n"
                 "// Written by tools/cut-club-walls.py. Don't edit by hand.\nexport const CLUB_WALLS = {\n"
                 + ''.join(f'  {n}: {json.dumps(s)},\n' for n, s in sets.items()) + '};\n')
