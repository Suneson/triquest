"""draw-hall.py: the exact drawing of the club hall for H3 to paint over (docs/CLUB-HALL.md).

    python tools/draw-hall.py <guide.png>

Two floors, each with its grid: the top one (tiles 0 to 32, against the two walls) and, three steps down all round its
front, the bottom one (on to LAST). One storey of walls, the ceiling spreading out over them. 36 tiles wide, 66 high.
The floors are flat black and the wall panels flat blue: tools/make-hall.py lays our own textures there.
"""
import sys
from PIL import Image, ImageDraw
K = 2; TW = 40 * K; W, H = 1440 * K, 2640 * K
N, DROP, STEPS, LAST = 32, 3, 3, 64      # the top grid; how far down the bottom floor is; steps between; its last tile
CX, CY = W / 2, 22 * TW
P = lambda u, v, z=0: (CX + (u - v) * TW / 2, CY + (u + v) * TW / 4 - z * TW * 0.612)
DARK = (52, 30, 20); WOOD = (112, 66, 42); LITE = (142, 90, 58); BLUE = (38, 70, 140); BRASS = (214, 172, 100)
F = 130; WH = 13; RIM = 1.2; TREAD = 1.5
if __name__ == '__main__':
    im = Image.new('RGB', (W, H), (34, 21, 15)); d = ImageDraw.Draw(im)
    def q(pts, c, o=None, w=2): d.polygon([P(*p) for p in pts], fill=c, outline=o, width=w * K)
    def slab(e, z0, z1, top, edge=None):
        """A floor to e at z0, its two front faces down to z1."""
        q([(0, e, z0), (e, e, z0), (e, e, z1), (0, e, z1)], (84, 49, 32), DARK); q([(e, 0, z0), (e, e, z0), (e, e, z1), (e, 0, z1)], (98, 58, 38), DARK)
        q([(0, 0, z0), (e, 0, z0), (e, e, z0), (0, e, z0)], top, DARK)
    # the bottom floor on its own plinth, a brass line round its grid
    slab(LAST + RIM, -DROP, -DROP - 3, LITE); q([(0, 0, -DROP), (LAST, 0, -DROP), (LAST, LAST, -DROP), (0, LAST, -DROP)], (0, 0, 0))
    d.line([P(LAST, 0, -DROP), P(LAST, LAST, -DROP), P(0, LAST, -DROP)], fill=BRASS, width=6 * K, joint='curve')
    # the steps all round, then the top floor
    for i in range(STEPS - 1, 0, -1): slab(N + RIM + i * TREAD, -DROP * i / STEPS, -DROP * (i + 1) / STEPS, LITE)
    slab(N + RIM, 0, -DROP / STEPS, LITE); q([(0, 0), (N, 0), (N, N), (0, N)], (0, 0, 0)); d.line([P(N, 0), P(N, N), P(0, N)], fill=BRASS, width=6 * K, joint='curve')
    for side in (0, 1):
        S = (lambda a, z: (a, 0, z)) if side else (lambda a, z: (0, a, z)); f = 1 if side else .86; c = lambda k: tuple(int(x * f) for x in k)
        def r(a, b, z0, z1, col, o=DARK): q([S(a, z0), S(b, z0), S(b, z1), S(a, z1)], c(col), o)
        e = N + RIM
        r(0, e, 0, WH, WOOD); r(e, F, -DROP, WH, WOOD)
        for i in range(0, 80, 8):
            z = 0 if i <= N else -DROP
            r(i + 1, i + 7, 4.2, WH - 1.5, BLUE); r(i + 1, i + 7, .7, 3.5, (126, 77, 49))
            if i > N - 2: r(i + 1, i + 7, -DROP + .5, .2, (126, 77, 49))
            r(i - .8, i + .8, z, WH, LITE); r(i - 1, i + 1, z, z + .8, WOOD)
            x, y = P(*S(i, 8.3)); d.ellipse([x - 11 * K, y - 15 * K, x + 11 * K, y + 15 * K], fill=(255, 220, 150), outline=BRASS, width=3 * K)
        # the steps and the rim meet the wall over it
        r(0, F, WH - 1, WH, LITE); r(0, F, WH - .25, WH, BRASS)
    q([(-F, -F, WH), (F, -F, WH), (F, 0, WH), (0, 0, WH), (0, F, WH), (-F, F, WH)], (74, 46, 32))
    for a in range(-96, 96, 8):
        for b in range(-96, 96, 8):
            if a < 0 or b < 0:
                q([(a + .7, b + .7, WH), (a + 7.3, b + .7, WH), (a + 7.3, b + 7.3, WH), (a + .7, b + 7.3, WH)], (50, 31, 22), (94, 59, 40)); q([(a + 1.7, b + 1.7, WH), (a + 7.3, b + 1.7, WH), (a + 7.3, b + 7.3, WH), (a + 1.7, b + 7.3, WH)], (60, 37, 26))
    d.line([P(0, F, WH), P(0, 0, WH), P(F, 0, WH)], fill=BRASS, width=5 * K)
    im.resize((W // K, H // K), Image.LANCZOS).save(sys.argv[1])
