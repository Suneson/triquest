"""cut-ville.py: the Ville (the home town round the gym) cut into the base's map tiles.

  python tools/cut-ville.py

Reads the approved painting (MOSKE APP .../Base/city/ville/ville-default.png, 6000 x 2320, the gym's floor black) and
ville-tall.png (refs/taller.py: the same with TOP px more town above and 440 px more water below, 6000 x 2900),
lays the gym's floor and the MOSKE sign, and writes icons/Ville/* and js/core/ville-art.js. One px of the painting
is K px of the world, which keeps a floor tile the size it had on the old map (about 100 world px).
Then: node tools/make-ktx.mjs
"""
import json, os, sys
import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, '..', 'MOSKE APP', 'Characters', 'Photos', 'Robots', 'Robots', 'Base', 'city', 'ville')
OUT = os.path.join(ROOT, 'icons', 'Ville')
REV = 'r2'          # in every file's name: bump it when the painting changes
K = 2.5             # world px per px of the painting
TOP = 140           # the tall picture starts this many px higher: every place here is measured on the 2320 one
Y = lambda y: (y + TOP) * K
BX, BY, TX, TY = 3019.5, 852, 20.14, 9.8   # the floor, measured on the painting: its back corner, a step along u
FLOOR = (208, 204, 196)                    # BGR
os.chdir(ART)
sys.path.insert(0, 'refs')
sys.argv = ['x', 'none']
import master  # noqa: E402  (the town's template: the sign and the van)

os.makedirs(OUT, exist_ok=True)
P = lambda u, v, z=0: (BX + (u - v) * TX, BY + (u + v) * TY - z * 25.3)


def floor(im, k):
    """The gym's floor: grey slabs of 2 x 2 tiles on the true grid, darker along the two walls."""
    H, W = im.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    p, q = ((xx + .5) / k - BX) / TX, ((yy + .5) / k - BY) / TY
    u, v = (p + q) / 2, (q - p) / 2
    b = ((im.max(2) < 30) & (np.minimum(u, v) > -1) & (np.maximum(u, v) < 49.6)).astype(np.uint8)
    _, l, st, _ = cv2.connectedComponentsWithStats(b)
    b = (l == 1 + st[1:, 4].argmax()).astype(np.uint8)
    b = cv2.dilate(cv2.morphologyEx(b, cv2.MORPH_CLOSE, np.ones((9 * k, 9 * k), np.uint8)), np.ones((4 * k + 1,) * 2, np.uint8))
    F = np.empty_like(im)
    F[:] = FLOOR
    rg = np.random.default_rng(3)
    cell = rg.uniform(.97, 1.02, (60, 60)).astype(np.float32)
    F *= cell[np.clip(np.floor(u / 2).astype(int) + 5, 0, 59), np.clip(np.floor(v / 2).astype(int) + 5, 0, 59)][..., None]
    F += cv2.GaussianBlur(rg.normal(0, 1, (H, W)).astype(np.float32), (0, 0), k)[..., None] * 7 * k
    e = np.minimum(np.abs(np.mod(u + 1, 2) - 1), np.abs(np.mod(v + 1, 2) - 1))
    F *= (1 - .1 * np.exp(-(e / .04) ** 2))[..., None]
    F *= (1 - .25 * np.exp(-np.clip(np.minimum(u, v), 0, 99)))[..., None]
    a = cv2.GaussianBlur(b.astype(np.float32), (0, 0), k)[..., None]
    return im * (1 - a) + F * a


raw = cv2.imread('ville-default.png').astype(np.float32)
H, W = raw.shape[:2]
G = master.town2('ville', W)
signed = master.sign(G, raw, 10)
tall = cv2.imread('ville-tall.png').astype(np.float32)
SEAM = 60           # px under the old top edge where the two were painted together
signed[:SEAM] = tall[TOP:TOP + SEAM]
one = floor(signed.copy(), 1).clip(0, 255).astype(np.uint8)
big = cv2.resize(signed, (W * 2, H * 2), interpolation=cv2.INTER_LANCZOS4)
big = (big + (big - cv2.GaussianBlur(big, (0, 0), 2)) * .6).clip(0, 255)   # a touch sharper when you're close
big[cv2.resize((raw.max(2) < 30).astype(np.uint8), (W * 2, H * 2), interpolation=cv2.INTER_NEAREST) > 0] = 0
big = floor(big, 2).clip(0, 255).astype(np.uint8)
# the whole map: the strips above and below round the painting
tall2 = cv2.resize(tall, (W * 2, len(tall) * 2), interpolation=cv2.INTER_LANCZOS4)
tall2 = (tall2 + (tall2 - cv2.GaussianBlur(tall2, (0, 0), 2)) * .6).clip(0, 255).astype(np.uint8)
map1, map2 = tall.astype(np.uint8), tall2
map1[TOP:TOP + H], map2[TOP * 2:(TOP + H) * 2] = one, big


def save(name, im, q=88):
    im = Image.fromarray(im[..., ::-1]) if isinstance(im, np.ndarray) else im
    im.save(os.path.join(OUT, f'{name}-{REV}.webp'), quality=q, method=6)
    return f'icons/Ville/{name}-{REV}.webp'


for f in os.listdir(OUT):
    os.remove(os.path.join(OUT, f))
tiles = []
TW, TH = 1000, 580
for j in range(len(map1) // TH):
    for i in range(W // TW):
        x, y = i * TW, j * TH
        small = save(f'town-{j}-{i}', map1[y:y + TH, x:x + TW])
        tiles.append(dict(small=small, src=save(f'near-{j}-{i}', map2[y * 2:(y + TH) * 2, x * 2:(x + TW) * 2], 82), x=x * K, y=y * K, w=TW * K, h=TH * K))

# the MOSKE store's roof and wall where they stand in front of the road: the van drives behind them
roof = np.array([(4647, 1400), (4647, 1225), (4633, 1213), (4800, 1130), (4900, 1083), (5000, 1035), (5135, 971), (5227, 1013), (5300, 1050), (5460, 1137), (5460, 1400)], np.float32)
x0, y0, x1, y1 = 4620, 960, 5460, 1400
m = np.zeros(((y1 - y0) * 4, (x1 - x0) * 4), np.uint8)
cv2.fillPoly(m, [np.int32((roof - (x0, y0)) * 4)], 255)
m = cv2.resize(m, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA)
cover = Image.fromarray(np.dstack([one[y0:y1, x0:x1, ::-1], m]))
cover = dict(src=save('store-roof', cover, 90), x=x0 * K, y=Y(y0), w=(x1 - x0) * K, h=(y1 - y0) * K)

# what isn't built yet (town-view.js): the two ruins, and a row's empty ground with its buildings one by one
import plots  # noqa: E402  (refs/plots.py)
cut = {}
for n, (x, y, p) in plots.pieces(big).items():
    cut[n] = dict(src=save(n, Image.fromarray(p[..., [2, 1, 0, 3]]), 86), x=x * K, y=Y(y), w=p.shape[1] / 2 * K, h=p.shape[0] / 2 * K)
unbuilt = dict(
    ruins=dict(club=dict(pic=cut['club-ruin']), store=dict(pic=cut['store-ruin'], cover=cut['store-ruin-cover'])),
    rows=[dict(empty=cut['huts-empty'], on=[dict(id=f'builder-{w}', pic=cut[w]) for w in ('gold', 'green', 'red')]),
          dict(empty=cut['shops-empty'], on=[dict(id='coffee-shop', pic=cut['coffee']), dict(id='gel-stand', pic=cut['gel'])])])

# the van: arriving (nose down-left) and leaving (tail to us, nose up-right)
vans = {}
plan = master.PL
plan.v_, keep = Image.open('van-back.png').convert('RGB'), plan.VAN
for k, a in (('in', keep['van-l']), ('out', plan.van()['van'])):
    w = 560
    a = a.resize((w, round(a.height * w / a.width)), Image.LANCZOS)
    vans[k] = dict(src=save(f'van-{k}', a, 90), w=round(7.6 * 2 * TX * 1.05 * K), ar=round(a.height / a.width, 4))


def hexa(u, v, w, l, h, dx=0, dy=0):
    return [[round((a + dx) * K), round(Y(b + dy))] for a, b in (P(u, v + l), P(u + w, v + l), P(u + w, v), P(u + w, v, h), P(u, v, h), P(u, v + l, h))]


HUT = dict(blue=34.5, red=18.5, green=2.5, gold=-13.5)
places = [dict(id='club', pts=hexa(-46, 59, 28, 26, 13, -5, 0))]
places += [dict(id='gear', pts=hexa(-9, -29, 14.5, 12.5, 10)), dict(id='coffee-shop', pts=hexa(8, -29, 14.5, 12.5, 10)), dict(id='gel-stand', pts=hexa(25, -29, 14.5, 12.5, 10))]
places += [dict(id='store', pts=hexa(72, -34, 28, 24, 12, -20, 22))]
places += [dict(id=f'builder-{w}', pts=hexa(-27, v, 10.5, 10.5, 7.5)) for w, v in reversed(HUT.items())]

art = dict(
    world=dict(w=round(W * K), h=round(len(map1) * K)), tiles=tiles, grid=48, tileW=round(TX * 2 * K, 3),
    floor={k: [round(P(*p)[0] * K, 1), round(Y(P(*p)[1]), 1)] for k, p in dict(back=(0, 0), right=(48, 0), front=(48, 48), left=(0, 48)).items()},
    places=places,
    # where a friend comes out of their hut, then the way round the gym's corner and in at its front-left door, in tiles
    doors={w: [-14, v + 5] for w, v in HUT.items()},
    way=[[-13, 53], [6, 53], [6, 47]],
    # the road's middle, from where the van stops by the gym's side door to the map's edge
    road=dict(stop=[round(3738 * K), round(Y(1679))], far=[round(6450 * K), round(Y(311))]),
    vans=vans, cover=cover, unbuilt=unbuilt,
)
with open(os.path.join(ROOT, 'js', 'core', 'ville-art.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write("// ville-art.js: the Ville, the town round the gym, in world px (2.5 to a px of the painting).\n// Written by tools/cut-ville.py. Don't edit by hand.\nexport const VILLE = " + json.dumps(art, indent=1) + ';\n')
cv2.imwrite(os.path.join(os.environ.get('LOOK', OUT + '/..'), 'ville-look.jpg'), cv2.resize(map1, (2400, 1160), interpolation=cv2.INTER_AREA)) if os.environ.get('LOOK') else None
print(len(tiles), 'tiles')
