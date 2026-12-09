"""Cut the trophy showcase, the boss trophies and the boss-board banners and crest frames out of their green
backgrounds (MOSKE APP/Art 9 Dec/out/show1|show2, the user's picks, 9 Dec).

  icons/Items/showcase-lv<n>-<a|b>.webp   the showcase, 1 to 3 slots (b: a mirrored)
  icons/Items/boss-trophy-<boss>.webp     a boss's trophy, to stand in a slot
  icons/UI/profile/banner-top<n>.webp     the monthly boss board's 1st, 2nd, 3rd: a profile banner
  icons/UI/profile/frame-top<n>.webp      ... and a crest frame (its middle cut out)

Trophies and the showcase keep green that isn't touching the edge (a runner's green vest); banners and frames
have none of their own, so every green goes, the frame's middle with it.
"""
import os, sys
import numpy as np, cv2
from PIL import Image

SRC = os.path.join(os.path.dirname(__file__), '..', '..', 'MOSKE APP', 'Art 9 Dec', 'out')
ROOT = os.path.join(os.path.dirname(__file__), '..')
PICK = {  # out: (take, size)
    'Items/showcase-lv1': ('show1/showcase-lv1', 720), 'Items/showcase-lv2': ('show1/showcase-lv2', 720),
    'Items/showcase-lv3': ('show2/showcase-lv3', 720),
    'Items/boss-trophy-blomvelt': ('show2/trophy-blomvelt', 360), 'Items/boss-trophy-kipchomba': ('show1/trophy-kipchomba', 360),
    'Items/boss-trophy-pogaro': ('show2/trophy-pogaro', 360), 'Items/boss-trophy-ledrick': ('show2/trophy-ledrick', 360),
    **{f'UI/profile/banner-top{n}': (f'show2/banner-top{n}', 700) for n in (1, 2, 3)},
    **{f'UI/profile/frame-top{n}': (f'show1/frame-top{n}', 400) for n in (1, 2, 3)},
}

def cut(path, every):
    bgr = cv2.imread(path); im = bgr.astype(np.float32); b, g, r = im[..., 0], im[..., 1], im[..., 2]
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV); h_, s_, v_ = (hsv[..., i].astype(int) for i in range(3))
    green = ((h_ >= 30) & (h_ <= 85) & (s_ > 80) & (v_ > 70)).astype(np.uint8)
    if every: bg = green > 0
    else:
        n, lab = cv2.connectedComponents(green)
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        bg = np.isin(lab, list(edge))
        # background caught inside (between a runner's arms and the tape): green as bright as the edge's
        key = np.median(im[bg], axis=0)
        for i in set(range(1, n)) - edge:
            m = lab == i
            if m.sum() > 30 and np.abs(np.median(im[m], axis=0) - key).max() < 45: bg |= m
    bg = cv2.morphologyEx(bg.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) > 0
    a = cv2.GaussianBlur((~bg).astype(np.float32), (0, 0), 1.2)
    rim = cv2.dilate(bg.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    k = g - np.maximum(r, b); g2 = np.where(rim & (k > 0), np.maximum(r, b) + k * 0.2, g)
    rgb = np.dstack([r, g2, b]).clip(0, 255).astype(np.uint8)
    ys, xs = np.where(a > 0.05)
    rgba = np.dstack([rgb, (a * 255).astype(np.uint8)])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return Image.fromarray(rgba, 'RGBA')

for out, (src, size) in PICK.items():
    img = cut(os.path.join(SRC, src + '.jpg'), out.startswith('UI/'))
    s = size / max(img.size); img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    dst = os.path.join(ROOT, 'icons', out)
    if out.startswith('Items/showcase'):
        img.save(dst + '-a.webp', quality=90); img.transpose(Image.FLIP_LEFT_RIGHT).save(dst + '-b.webp', quality=90)
    else: img.save(dst + '.webp', quality=90)
    print(out, img.size)
