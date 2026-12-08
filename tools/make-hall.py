"""make-hall.py: the club hall's floors and furniture, on the painted building (docs/CLUB-HALL.md).

    python tools/make-hall.py <building, sharp png> <the drawing, guide png> <out.png> [floor texture] [bottom floor's texture] [the wall panels: r,g,b or a texture]

The building (walls, ceiling, stairs, low walls) is painted over tools/draw-hall.py's drawing. Its floors are left plain:
here they get our own tile textures, laid on the grid, so they're as sharp as the floors you paint. Wherever the drawing
has a floor's flat colour is floor; the painting's light and shadows stay on it. The furniture on the lower floors is the
club's own item art, for show.
"""
import sys
import cv2
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, guide, out = sys.argv[1:4]; TOP = sys.argv[4] if len(sys.argv) > 4 else 'club-oak'; LOW = sys.argv[5] if len(sys.argv) > 5 else 'club-walnut'
W, H, T = 3744, 6864, 104; CX, CY = 18 * T, 22 * T
rd = lambda p, f=cv2.IMREAD_COLOR: cv2.imdecode(np.fromfile(p, np.uint8), f)
im = cv2.resize(rd(src), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
g = cv2.resize(rd(guide), (W, H), interpolation=cv2.INTER_NEAREST)[..., ::-1].astype(int)
P = lambda u, v, z=0: (CX + (u - v) * T / 2, CY + (u + v) * T / 4 - z * T * 0.612)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

def lay(tex, z, mask, per=7.0, gain=1.0):
    """The texture on the floor at height z, where mask is, darker under the walls and at the foot of the steps."""
    t = rd(f'icons/Tiles/{tex}.webp'); n = t.shape[0]
    a = (xx - CX) / (T / 2); b = (yy - CY + z * T * 0.612) / (T / 4); u, v = (a + b) / 2, (b - a) / 2
    f = cv2.remap(np.tile(t, (2, 2, 1)), (np.mod(u / per, 1) * n).astype(np.float32), (np.mod(v / per, 1) * n).astype(np.float32), cv2.INTER_LINEAR).astype(np.float32)
    near = np.minimum(u, v) if z == 0 else np.minimum(np.minimum(u, v) + 99 * (np.maximum(u, v) < 36), np.maximum(u, v) - 36.2)
    f *= (gain * (1 - 0.38 * np.exp(-np.clip(near, 0, 99) / 1.1)))[..., None]
    return im * (1 - mask[..., None]) + f * mask[..., None]

# a floor: the drawing's black, and what the painter left black along its edges
black = (g.max(2) < 4).astype(np.uint8); dark = (im.max(2) < 46).astype(np.uint8)
black |= cv2.dilate(black, np.ones((27, 27), np.uint8)) & dark; black = cv2.dilate(black, np.ones((5, 5), np.uint8))
top = np.zeros((H, W), np.uint8); cv2.fillPoly(top, [np.int32([P(-1, -1), P(33, -1), P(33, 33), P(-1, 33)])], 1)
soft = lambda m: cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)
im = lay(LOW, -3, soft(black & (1 - top)), gain=1.1); im = lay(TOP, 0, soft(black & top))
# the brass line round each floor's front
def brass(n, z):
    for w0, w1, c in ((-.1, .42, (70, 44, 18)), (-.02, .34, (226, 178, 92)), (.04, .14, (255, 232, 168))):
        for a, b in (([(n + w0, 0), (n + w1, 0), (n + w1, n + w1), (n + w0, n + w0)], 1), ([(0, n + w0), (n + w0, n + w0), (n + w1, n + w1), (0, n + w1)], .9)):
            cv2.fillPoly(im, [np.int32([[round(8 * x), round(8 * y)] for x, y in (P(u, v, z) for u, v in a)])], tuple(float(k * b) for k in c[::-1]), cv2.LINE_AA, 3)
im = np.ascontiguousarray(im); brass(64, -3); brass(32, 0)
# the wall panels: a colour (r,g,b) or one of our textures, under the painting's light
WALL = sys.argv[6] if len(sys.argv) > 6 else ''
if WALL:
    m = ((g[..., 2] - g[..., 0] > 45) & (g[..., 2] > 80)).astype(np.uint8); m = cv2.dilate(m, np.ones((15, 15), np.uint8)) & ((im[..., 0] > im[..., 2] + 14) & (im[..., 0] > 60)).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); m = soft(m)
    lum = im.mean(2); light = lum / np.percentile(lum[m > 0.9], 40)
    if ',' in WALL: c = np.ones_like(im) * np.float32(WALL.split(','))[::-1]
    else:
        t = rd(f'icons/Tiles/{WALL}.webp'); n = t.shape[0]; a = np.abs(xx - CX) / (T / 2); z = (CY + a * T / 4 - yy) / (T * 0.612)
        c = cv2.remap(np.tile(t, (2, 2, 1)), (np.mod(a / 6, 1) * n).astype(np.float32), (np.mod(-z / 6, 1) * n).astype(np.float32), cv2.INTER_LINEAR).astype(np.float32)
    im = im * (1 - m[..., None]) + c * np.clip(light, 0.6, 1.5)[..., None] * m[..., None]

# the furniture, for show
SZ = {'persian-rug': (6, 4, 1.03), 'chesterfield-sofa': (5, 3, .9), 'chesterfield-armchair': (2, 2, .95), 'wingback-chair': (2, 2, .88), 'coffee-table': (3, 2, .92),
      'floor-lamp': (1, 1, 1), 'pool-table': (4, 5, .96), 'potted-palm': (3, 2, .7), 'card-table': (3, 3, .66), 'upright-piano': (3, 2, .85), 'globe-bar': (2, 2, .56), 'tartan-rug': (5, 4, 1.04)}
pic = Image.fromarray(im.clip(0, 255).astype(np.uint8)[..., ::-1])
def put(name, u, v, z, f='a', k=1.25):
    w, h, fit = SZ[name]; s = Image.open(f'icons/Items/clan-{name}-{f}.webp').convert('RGBA'); s = s.crop(s.getchannel('A').point(lambda a: 255 * (a > 200)).getbbox())
    if f in 'bd': w, h = h, w
    pw = round((w + h) / 2 * T * fit * k); s = s.resize((pw, round(s.height * pw / s.width)), Image.LANCZOS)
    x, y = P(u + w / 2, v + h / 2, z); pic.paste(s, (round(x - pw / 2), round(y + (w + h) / 2 * T / 4 * fit * k - s.height)), s)
# (none: both floors are the club's own to furnish)
# the ceiling and the bottom go dark behind the buttons
a = np.asarray(pic).astype(np.float32); y = np.linspace(0, 1, H)[:, None, None]
a *= 1 - 0.45 * np.clip((0.2 - y) / 0.2, 0, 1) - 0.5 * np.clip((y - 0.88) / 0.12, 0, 1)
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(out)
