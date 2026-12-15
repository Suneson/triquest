"""cut-nav.py: dock icons painted on magenta -> icons/UI/nav/nav-<name>.webp (160 px, clear background).
  python tools/cut-nav.py <painting.jpg> <name> [...]"""
import sys, os
import cv2, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'icons', 'UI', 'nav')
for src, name in zip(sys.argv[1::2], sys.argv[2::2]):
    a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    bg = np.median(np.concatenate([a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3), a[:, :12].reshape(-1, 3), a[:, -12:].reshape(-1, 3)]), 0)
    mag = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]           # how magenta a pixel is
    al = 1 - np.clip((mag - 18) / (np.minimum(bg[0], bg[2]) - bg[1] - 40), 0, 1)
    n, lab, st, _ = cv2.connectedComponentsWithStats((al > .5).astype(np.uint8))
    keep = lab == 1 + int(np.argmax(st[1:, 4])); al *= cv2.dilate(keep.astype(np.uint8), np.ones((5, 5)))
    c = (a - bg * (1 - al[..., None])) / np.maximum(al[..., None], .05)
    over = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1] - 6, 0, None) * (c[..., 0] > c[..., 1] + 6) * (np.abs(c[..., 0] - c[..., 2]) < 90)
    c[..., 0] -= over * .8; c[..., 2] -= over * .5               # no pink left on the edges
    im = Image.fromarray(np.dstack([c.clip(0, 255), al * 255]).astype(np.uint8), 'RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox())
    s = max(im.size); sq = Image.new('RGBA', (int(s * 1.04),) * 2); sq.paste(im, ((sq.width - im.width) // 2, (sq.height - im.height) // 2))
    sq.resize((160, 160), Image.LANCZOS).save(os.path.join(OUT, f'nav-{name}.webp'), quality=92)
    print(name, 'ok')
