"""cut-fronts.py: what of the treadmill is in front of the runner on it, at every level and from both sides.

    python tools/cut-fronts.py [preview.png]

The picture is one flat card, so the athlete is drawn over all of it. These are the parts nearer to us than the
athlete: the console with its bars, and the near post. They're cut out of the room copy along the picture's own edges
(icons/room-items/Items/treadmill-lv<n>-<a|b>-front.webp, the copy's size), and js/app/base-gl.js draws them over the
athlete. The shapes are in thousandths of the machine's solid width, from its solid top left corner.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw

A = [[(60, 0), (300, 0), (325, 45), (360, 80), (400, 95), (470, 145), (560, 170), (600, 135), (700, 130), (700, 205), (600, 220), (590, 245), (505, 290), (440, 305), (60, 145)],
     [(430, 285), (506, 275), (474, 480), (460, 560), (378, 560), (394, 480)]]
A3 = [[(60, 0), (400, 0), (480, 130), (600, 150), (600, 350), (505, 380), (440, 390), (60, 250)],
      [(430, 380), (508, 370), (466, 620), (384, 620)]]
B = [[(990, 0), (830, 0), (735, 50), (700, 95), (625, 100), (560, 155), (520, 165), (330, 160), (330, 240), (440, 262), (465, 285), (545, 302), (610, 314), (990, 150)],
     [(542, 295), (626, 304), (656, 570), (570, 570)]]
B3 = [[(990, 0), (640, 0), (530, 140), (430, 160), (430, 355), (500, 392), (570, 402), (990, 250)],
      [(516, 388), (598, 385), (622, 660), (544, 660)]]
mirror = lambda shapes: [[(1000 - x, y) for x, y in s] for s in shapes]
shift = lambda shapes, d: [[(x + d, y) for x, y in s] for s in shapes]
# a level whose picture stands a little differently in its box
SHAPES = {(3, 'a'): A3, (3, 'b'): B3, (8, 'b'): mirror(A), (4, 'b'): shift(B, -30), (5, 'b'): shift(B, -8), (6, 'b'): shift(B, -14), (9, 'b'): shift(B, -20), (10, 'b'): shift(B, -16)}
BIG = 4

sheet = Image.new('RGB', (2000, 1640), (110, 150, 90))
for n in range(1, 11):
    for k, f in enumerate('ab'):
        im = Image.open(f'icons/room-items/Items/treadmill-lv{n}-{f}.webp').convert('RGBA')
        px = np.asarray(im).copy()
        ys, xs = np.where(px[..., 3] > 240)
        x0, y0, u = xs.min(), ys.min(), (xs.max() + 1 - xs.min()) / 1000
        m = Image.new('L', (im.width * BIG, im.height * BIG))
        for s in SHAPES.get((n, f), A if f == 'a' else B):
            ImageDraw.Draw(m).polygon([((x0 + x * u) * BIG, (y0 + y * u) * BIG) for x, y in s], fill=255)
        m = np.asarray(m.resize(im.size, Image.LANCZOS)).astype(float) / 255
        px[..., 3] = (px[..., 3] * m).round().astype(np.uint8)
        px[px[..., 3] < 60] = 0   # the soft edge of the picture stays behind
        out = Image.fromarray(px)
        out.save(f'icons/room-items/Items/treadmill-lv{n}-{f}-front.webp', 'WEBP', quality=88, method=6)
        at = (((n - 1) % 5) * 400, ((n - 1) // 5) * 820 + k * 410)
        sheet.paste(im.convert('L').convert('RGBA'), at, im); red = Image.new('RGBA', im.size, (255, 60, 60, 120)); sheet.paste(out, at, out); sheet.paste(red, at, out.getchannel('A').point(lambda a: a * 120 // 255))
if len(sys.argv) > 1: sheet.save(sys.argv[1])
