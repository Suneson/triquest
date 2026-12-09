"""cut-ranks.py: the 10 club rank emblems (Art 9 Dec, picked 9 Dec) off their green into icons/UI/club-ranks/<id>.webp.

    python tools/cut-ranks.py
"""
import os
import cv2, numpy as np
from PIL import Image

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'MOSKE APP', 'Art 9 Dec', 'out')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons', 'UI', 'club-ranks')
PICK = {  # rank id: picture (A = ranks1, B = ranks2; 9 and 10 redone without the shine, 9 with the real logo pasted)
    'r01-5k': 'ranks2/r01-5k', 'r02-10k': 'ranks1/r02-10k', 'r03-21k': 'ranks2/r03-21k', 'r04-sprint': 'ranks2/r04-sprint',
    'r05-113': 'ranks2/r05-113', 'r06-42k': 'ranks2/r06-42k', 'r07-82k': 'ranks2/r07-82k', 'r08-226': 'ranks2/r08-226',
    'r09-moske': 'ranks-final/r09-moske-medal', 'r10-challenger': 'ranks-final1/r10-challenger',
}
SIZE = 320

def cut(path):
    """The background: green connected to the picture's edge (a green shield inside a rim stays)."""
    bgr = cv2.imread(path); im = bgr.astype(np.float32); b, g, r = im[..., 0], im[..., 1], im[..., 2]
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV); h_, s_, v_ = hsv[..., 0].astype(int), hsv[..., 1].astype(int), hsv[..., 2].astype(int)
    green = ((h_ >= 30) & (h_ <= 85) & (s_ > 80) & (v_ > 70)).astype(np.uint8)
    n, lab = cv2.connectedComponents(green)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    bg = cv2.morphologyEx(bg.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) > 0
    a = cv2.GaussianBlur((~bg).astype(np.float32), (0, 0), 1.2)
    # despill: on the rim only, pull green down to the larger of red and blue
    rim = (a < 0.999) & (a > 0) | (cv2.dilate(bg.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0)
    k = g - np.maximum(r, b); g2 = np.where(rim & (k > 0), np.maximum(r, b) + k * 0.2, g)
    rgb = np.dstack([r, g2, b]).clip(0, 255).astype(np.uint8)
    ys, xs = np.where(a > 0.05); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    rgba = np.dstack([rgb, (a * 255).astype(np.uint8)])[y0:y1 + 1, x0:x1 + 1]
    img = Image.fromarray(rgba, 'RGBA'); s = max(img.size); sq = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    sq.paste(img, ((s - img.width) // 2, (s - img.height) // 2)); return sq.resize((SIZE, SIZE), Image.LANCZOS)

os.makedirs(OUT, exist_ok=True)
for k, p in PICK.items():
    cut(os.path.join(ART, p + '.jpg')).save(os.path.join(OUT, k + '.webp'), quality=90, method=6)
    print(k)
