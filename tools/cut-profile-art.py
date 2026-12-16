"""cut-profile-art.py: Art 15 Dec: the rank emblems without numbers off their magenta into icons/UI/club-ranks/<id>-v2.webp,
and the empty profile backdrops into icons/Profile/backdrops/<id>.webp (1080 x 1920, and <id>-s.webp for the picker).

    python tools/cut-profile-art.py
"""
import os
import cv2, numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); ART = os.path.join(ROOT, '..', 'MOSKE APP', 'Art 15 Dec', 'out')
EM = {'r01-5k': 'profile/em-rookie', 'r02-10k': 'profile2/em-hare', 'r03-21k': 'profile/em-stride', 'r04-sprint': 'profile/em-runner',
      'r05-113': 'profile3/em-contender-a', 'r06-42k': 'profile/em-elite', 'r07-82k': 'profile/em-pro', 'r08-226': 'profile2/em-titan'}

def cut(p):
    bgr = cv2.imread(p); im = bgr.astype(np.float32); b, g, r = im[..., 0], im[..., 1], im[..., 2]
    mag = ((r > 150) & (b > 150) & (g < 110)).astype(np.uint8)
    _, lab = cv2.connectedComponents(mag)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge)).astype(np.uint8); bg = cv2.dilate(cv2.morphologyEx(bg, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)), np.ones((3, 3), np.uint8)) > 0
    a = cv2.GaussianBlur((~bg).astype(np.float32), (0, 0), 1.2)
    rim = cv2.dilate(bg.astype(np.uint8), np.ones((13, 13), np.uint8)) > 0
    k = np.minimum(r, b) - g; on = rim & (k > 0); r, b = np.where(on, r - k * .85, r), np.where(on, b - k * .85, b)   # despill the rim
    ys, xs = np.where(a > 0.05); box = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    img = Image.fromarray(np.dstack([r, g, b, a * 255]).clip(0, 255).astype(np.uint8)[box], 'RGBA')
    s = max(img.size); sq = Image.new('RGBA', (s, s), (0, 0, 0, 0)); sq.paste(img, ((s - img.width) // 2, (s - img.height) // 2))
    return sq.resize((320, 320), Image.LANCZOS)

for k, p in EM.items(): cut(os.path.join(ART, p + '.jpg')).save(os.path.join(ROOT, 'icons/UI/club-ranks', k + '-v2.webp'), quality=90, method=6)
out = os.path.join(ROOT, 'icons/Profile/backdrops'); os.makedirs(out, exist_ok=True)
for f in sorted(os.listdir(os.path.join(ART, 'profile2'))):
    if not f.startswith('bd-'): continue
    im = Image.open(os.path.join(ART, 'profile2', f)).convert('RGB').resize((1080, 1906), Image.LANCZOS).resize((1088, 1920)).crop((4, 0, 1084, 1920))
    im.save(os.path.join(out, f[3:-4] + '.webp'), quality=82, method=6); im.resize((270, 480), Image.LANCZOS).save(os.path.join(out, f[3:-4] + '-s.webp'), quality=80, method=6)
