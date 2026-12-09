"""put-logo.py: the real MOSKE logo on shirts in painted pictures. An image model draws its own bird, so the logo is pasted.

    python tools/put-logo.py

Each picture is read from its clean copy in `no-logo/` (made the first time), so running it twice is safe.
A spot is (x, y, width, turn clockwise in degrees, colour, box of a wrong bird to wipe first or None), in picture pixels.
"""
import os, shutil
import cv2, numpy as np
from PIL import Image

APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'MOSKE APP')
UI = os.path.join(APP, 'Characters', 'Photos', 'Robots', 'Robots', 'UI')
NAVY, WHITE = (32, 48, 104), (246, 246, 248)

a = np.asarray(Image.open(os.path.join(APP, 'Rooms', 'references', 'moske-logo.png')).convert('RGB')).astype(np.float32)
m = ((255 - a[..., 0]) / (255 - a[..., 0].min())).clip(0, 1)
ys, xs = np.where(m > .5); LOGO = Image.fromarray((m[ys.min():ys.max() + 1, xs.min():xs.max() + 1] * 255).astype(np.uint8))

HERO = [(807, 702, 62, -3, NAVY, (786, 680, 834, 720)), (1238, 678, 52, 2, WHITE, (1224, 664, 1254, 691)), (2083, 724, 46, 5, NAVY, (2081, 714, 2101, 741)), (1710, 651, 24, 0, WHITE, (1697, 640, 1719, 663))]
JOBS = {
    'events/hero-race.png': HERO,
    'bluff-race/refs/hero-race.png': HERO,
    'bluff-race/lobby.jpg': [(818, 707, 56, 0, WHITE, None), (1175, 696, 44, 0, WHITE, None), (1677, 696, 62, 0, WHITE, None), (2090, 732, 42, 6, WHITE, None)],
    # the club race tutorial's cards (race-tutorial.js)
    'bluff-race/tut-call.jpg': [(1170, 770, 40, 0, WHITE, None), (1700, 650, 60, 0, WHITE, None)],
    'bluff-race/tut-ready.jpg': [(840, 660, 58, 0, WHITE, None), (1250, 670, 46, 0, WHITE, None), (1670, 670, 58, 0, WHITE, None), (2045, 810, 34, 0, WHITE, None)],
    'bluff-race/tut-train.jpg': [(1100, 630, 62, 0, WHITE, None), (1715, 655, 48, 0, WHITE, None)],
    'bluff-race/tut-box.jpg': [(1040, 815, 56, 0, WHITE, None)],
    'bluff-race/finale-slip.jpg': [(894, 690, 46, 0, WHITE, None), (1764, 712, 72, 15, WHITE, None)],
}


def put(im, x, y, w, turn, col, wipe):
    if wipe:
        k = np.zeros(im.shape[:2], np.uint8); k[wipe[1]:wipe[3], wipe[0]:wipe[2]] = 255
        im = cv2.inpaint(im, k, 5, cv2.INPAINT_TELEA)
    l = LOGO.resize((w * 4, round(w * 4 * LOGO.height / LOGO.width)), Image.LANCZOS).rotate(-turn, Image.BICUBIC, expand=True)
    l = np.asarray(l.resize((l.width // 4, l.height // 4), Image.LANCZOS)).astype(np.float32)[..., None] / 255
    x0, y0 = x - l.shape[1] // 2, y - l.shape[0] // 2
    part = im[y0:y0 + l.shape[0], x0:x0 + l.shape[1]].astype(np.float32)
    light = cv2.GaussianBlur(part, (0, 0), 3).mean(-1, keepdims=True); light = (light / np.percentile(light, 90)).clip(0, 1.05)   # the cloth's own shading
    out = im.copy(); out[y0:y0 + l.shape[0], x0:x0 + l.shape[1]] = (part * (1 - l * .94) + np.array(col) * light * l * .94).clip(0, 255)
    return out


for f, spots in JOBS.items():
    p = os.path.join(UI, f); keep = os.path.join(os.path.dirname(p), 'no-logo', os.path.basename(p))
    if not os.path.exists(keep): os.makedirs(os.path.dirname(keep), exist_ok=True); shutil.copy2(p, keep)
    im = np.asarray(Image.open(keep).convert('RGB')).copy()
    for s in spots: im = put(im, *s)
    Image.fromarray(im).save(p, quality=96); print(f)
