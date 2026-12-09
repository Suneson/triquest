"""cut-club.py: the club room, the open top floor of the club house with the town round it.

  python tools/cut-club.py              writes icons/Club/* and js/core/club-art.js (the Ville), then: node tools/make-ktx.mjs
  python tools/cut-club.py look <skin> <out.png>      just the joined picture of a skin

Two paintings, 60 x 60 tiles each (MOSKE APP .../CLAN/hall/refs/two.py): the house on magenta, and what lies round
it (Base/city/ville/refs/clubtown.py), one a skin. A skin may have its own house outside (ch-<skin>.png); the room
itself always comes from the one house, so it is the same in every skin.
"""
import json, os, sys
import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, '..', 'MOSKE APP', 'Characters', 'Photos', 'Robots', 'Robots')
HALL, TOWN = os.path.join(ART, 'CLAN', 'hall'), os.path.join(ART, 'Base', 'city', 'ville')
OUT = os.path.join(ROOT, 'icons', 'Club')
REV = 'r1'          # in every file's name: bump it when a painting changes
S, T = 3840, 64     # the picture, and a tile in it
K = 100 / T         # world px per px: a tile is 100 wide, as on the base
CX, CY = S / 2, 17.5 * T
P = lambda u, v, z=0: (CX + (u - v) * T / 2, CY + (u + v) * T / 4 - z * T * .612)
read = lambda p: cv2.imdecode(np.fromfile(p, np.uint8), cv2.IMREAD_COLOR)
fit = lambda p: cv2.resize(read(p), (S, S), interpolation=cv2.INTER_AREA).astype(np.float32)


def join(skin):
    house = fit(os.path.join(HALL, 'two', 'club-bare.png'))
    own = os.path.join(TOWN, f'ch-{skin}.png')
    if os.path.exists(own):      # its own outside; the room (walls, wall tops, floor) stays the one
        room = np.zeros((S, S), np.uint8)
        cv2.fillPoly(room, [np.int32([P(-1.4, -1.4, 8.7), P(49.1, -1.4, 8.7), P(49.1, 0, 0), P(49, 49, 0), P(0, 49.1, 0), P(-1.4, 49.1, 8.7)])], 1)
        m = cv2.GaussianBlur(room.astype(np.float32), (0, 0), 1.2)[..., None]
        house = house * m + fit(own) * (1 - m)
    guide = cv2.resize(read(os.path.join(HALL, 'refs', 'two-club.png')), (S, S), interpolation=cv2.INTER_NEAREST).astype(int)
    bg = fit(os.path.join(TOWN, f'ct-{skin}.png'))
    # magenta out, but only near the drawing's own magenta, so nothing inside the house goes
    mag = np.minimum(house[..., 2], house[..., 0]) - house[..., 1]
    near = cv2.dilate(((guide[..., 1] < 20) & (guide[..., 0] > 230) & (guide[..., 2] > 230)).astype(np.uint8), np.ones((61, 61), np.uint8))
    a = cv2.GaussianBlur((1 - np.clip((mag - 30) / 110, 0, 1) * near).astype(np.float32), (0, 0), .9)[..., None]
    spill = np.clip(mag, 0, None) * np.where(near > 0, .95, 0)
    house[..., 0] -= spill
    house[..., 2] -= spill
    shadow = np.zeros((S, S), np.float32)      # the house's shadow on the ground, to the lower right
    cv2.fillPoly(shadow, [np.int32([P(53, -4, -22), P(59, -3, -22), P(59, 54, -22), P(53, 53, -22)])], 1.)
    bg *= (1 - .25 * cv2.GaussianBlur(shadow, (0, 0), 14))[..., None]
    im = house * a + bg * (1 - a)
    # the oak floor on the true grid, darker along the two walls
    hole = (guide.max(2) < 5).astype(np.uint8)
    hole |= cv2.dilate(hole, np.ones((17, 17), np.uint8)) & (im.max(2) < 40).astype(np.uint8)
    hole = cv2.GaussianBlur(cv2.dilate(hole, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), .9)[..., None]
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    p, q = (xx - CX) / (T / 2), (yy - CY) / (T / 4)
    u, v = (p + q) / 2, (q - p) / 2
    oak = cv2.resize(read(os.path.join(HALL, 'oak.webp')), (512, 512), interpolation=cv2.INTER_AREA)
    f = cv2.remap(oak, (np.mod(u / 7, 1) * 511).astype(np.float32), (np.mod(v / 7, 1) * 511).astype(np.float32), cv2.INTER_LINEAR).astype(np.float32)
    f *= (1 - .35 * np.exp(-np.clip(np.minimum(u, v), 0, 99) / 1.1))[..., None]
    return Image.fromarray((im * (1 - hole) + f * hole).clip(0, 255).astype(np.uint8)[..., ::-1])


if sys.argv[1:2] == ['look']:
    join(sys.argv[2]).save(sys.argv[3])
    sys.exit()
os.makedirs(OUT, exist_ok=True)
pic = join('ville')
tiles = []
N = 640
for j in range(S // N):
    for i in range(S // N):
        name = f'icons/Club/ville-{j}-{i}-{REV}.webp'
        pic.crop((i * N, j * N, (i + 1) * N, (j + 1) * N)).save(os.path.join(ROOT, name), quality=90, method=6)
        tiles.append(dict(src=name, x=i * N * K, y=j * N * K, w=N * K, h=N * K))
at = lambda u, v: [round(c * K, 1) for c in P(u, v)]
art = dict(world=dict(w=S * K, h=S * K), tiles=tiles, grid=48, tileW=T * K, floor=dict(back=at(0, 0), right=at(48, 0), front=at(48, 48), left=at(0, 48)))
with open(os.path.join(ROOT, 'js', 'core', 'club-art.js'), 'w', newline='\n') as fh:
    fh.write("// club-art.js: the club room (the open top floor of the club house, the town round it), in world px.\n// Written by tools/cut-club.py. Don't edit by hand.\nexport const CLUB = " + json.dumps(art, indent=1) + ';\n')
