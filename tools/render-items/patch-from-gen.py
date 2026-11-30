"""patch-from-gen.py: take only what an AI edit changed, and keep the rest of the original pixel for pixel.

    python tools/render-items/patch-from-gen.py <originals dir> <edits dir> <out dir> [names...]

For an edit like "take the lane rope out of the pool", Gemini returns the whole picture redrawn: a few pixels
bigger or smaller, nudged, turned a hair. This lines each edit up with its original (ECC, a full homography),
finds where they really differ (blurred difference, small specks dropped, only where the original is
water: an edit made for the water), and pastes the edit in there only,
with a soft edge. Everywhere else is the original. A sheet of original | edit | result with the patched areas
outlined is written beside the out folder (<out>-check.jpg) to look at.
"""
import os, sys
import cv2
import numpy as np

src, gen, out = sys.argv[1:4]
names = sys.argv[4:] or sorted(f for f in os.listdir(gen) if f.lower().endswith(('.jpg', '.png', '.webp')))
os.makedirs(out, exist_ok=True)
check = []
for name in names:
    a = cv2.imread(os.path.join(src, name)); b = cv2.imread(os.path.join(gen, name))
    if a is None or b is None:
        print('skip', name); continue
    h, w = a.shape[:2]
    b = cv2.resize(b, (w, h), interpolation=cv2.INTER_AREA)
    # line the edit up with the original (on a smaller copy, then scaled back)
    k = 0.25
    ga = cv2.cvtColor(cv2.resize(a, None, fx=k, fy=k), cv2.COLOR_BGR2GRAY).astype(np.float32)
    gb = cv2.cvtColor(cv2.resize(b, None, fx=k, fy=k), cv2.COLOR_BGR2GRAY).astype(np.float32)
    H = np.eye(3, dtype=np.float32)
    try:
        _, H = cv2.findTransformECC(ga, gb, H, cv2.MOTION_HOMOGRAPHY, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-6), None, 5)
    except cv2.error as e:
        print(name, 'no alignment:', e); continue
    S = np.diag([1 / k, 1 / k, 1]).astype(np.float32)
    Hf = S @ H @ np.linalg.inv(S)
    bw = cv2.warpPerspective(b, Hf, (w, h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    # where they differ: blurred colour difference, closed, small specks dropped
    d = cv2.GaussianBlur(cv2.absdiff(a, bw).max(axis=2), (0, 0), 3)
    m = (d > 38).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    keep = np.zeros_like(m)
    # only changes in the water: a patch whose original is mostly not water (a ladder, a hose, a grille on
    # the wall that Gemini redrew) keeps the original
    hsv = cv2.cvtColor(a, cv2.COLOR_BGR2HSV)
    water = ((hsv[..., 0] >= 85) & (hsv[..., 0] <= 125) & (hsv[..., 1] >= 35)).astype(np.uint8)
    water = cv2.dilate(water, np.ones((41, 41), np.uint8))   # and just by it (a rope along the rim)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > 0.00015 * w * h:
            part = lab == i
            if water[part].mean() > 0.45: keep[part] = 1
    keep = cv2.dilate(keep, np.ones((13, 13), np.uint8))
    soft = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 4)[..., None]
    res = (a * (1 - soft) + bw * soft).astype(np.uint8)
    cv2.imwrite(os.path.join(out, name), res, [cv2.IMWRITE_JPEG_QUALITY, 95])
    shift = np.abs(Hf[:2, 2]).max()
    print(f'{name}: patched {keep.mean() * 100:.1f}% of the picture, edit was off by up to {shift:.0f} px')
    lined = res.copy(); cs, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(lined, cs, -1, (0, 0, 255), 4)
    row = np.hstack([a, b, lined]); check.append(cv2.resize(row, (1800, int(1800 * h / (3 * w)))))
if check:
    cv2.imwrite(os.path.normpath(out) + '-check.jpg', np.vstack(check), [cv2.IMWRITE_JPEG_QUALITY, 80])
