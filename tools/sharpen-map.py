"""sharpen-map.py: a big background with real detail, painted on the PC's own ComfyUI (H3) in overlapping pieces.

    python tools/sharpen-map.py cut  <picture> <work dir> <scale> "<a sentence about it, or empty>" [piece px, default 1536] [only these pieces: 3,7]
    (run <work dir>/pieces.csv with PromptQueue's tests/live_comfy_run.py, mp=4 format=png, into <work dir>)
    python tools/sharpen-map.py join <picture> <work dir> <scale> <out.png>

`cut` blows the picture up and cuts it into pieces that overlap by a quarter; H3 repaints each one sharp, with nothing
moved. `join` takes only their fine detail: each piece is lined up with the picture, its broad colours and light are put
back to the picture's, and the overlaps are blended. A piece that drifted (its detail doesn't lie on the picture's) is
left out and named.
"""
import csv, glob, json, os, sys
import cv2
import numpy as np

mode, src, work, scale = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
img = cv2.imdecode(np.fromfile(src, np.uint8), cv2.IMREAD_COLOR)
W, H = round(img.shape[1] * scale), round(img.shape[0] * scale)
big = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4 if scale > 1 else cv2.INTER_AREA)
os.makedirs(os.path.join(work, 'in'), exist_ok=True)
save = lambda p, a: cv2.imencode(os.path.splitext(p)[1], a)[1].tofile(p)

def spots(size, n):
    k = max(1, int(np.ceil((size - n) / (n * 0.75))) + 1)
    return [0] if size <= n else [round(i * (size - n) / (k - 1)) for i in range(k)]

if mode == 'cut':
    N = int(sys.argv[6]) if len(sys.argv) > 6 else 1536
    only = {int(n) for n in sys.argv[7].split(',')} if len(sys.argv) > 7 else None   # just these pieces again
    xs, ys = spots(W, N), spots(H, N)
    boxes = [(x, y, min(N, W), min(N, H)) for y in ys for x in xs]
    json.dump(boxes, open(os.path.join(work, 'boxes.json'), 'w'))
    prompt = ('<Picture 1> is a close-up crop of a hand-painted game background, a little blurry. ' + (sys.argv[5] + ' ' if sys.argv[5] else '') +
              'Output the same crop again, only sharper. Copy <Picture 1> exactly: the same things in the same places at the same size and angle, the same colours, the same light and shadows, cut off at the edges in the same way. '
              'Plain areas of floor, grass, sand, stone or water stay plain. Do not add, remove, move, complete or redesign anything. Only the detail gets crisp: clean edges and fine, quiet texture in the same painted 3D game style.')
    with open(os.path.join(work, 'pieces.csv'), 'w', newline='', encoding='utf8') as f:
        w = csv.writer(f); w.writerow(['id', 'output', 'theme', 'image1'])
        for i, (x, y, a, b) in enumerate(boxes):
            if only and i not in only: continue
            p = os.path.abspath(os.path.join(work, 'in', f'{i:03d}.png')); save(p, big[y:y + b, x:x + a]); w.writerow([f'p{i:03d}', f'out/{i:03d}', prompt, p])
    print(f'{W} x {H}: {len(boxes)} pieces')
else:
    boxes = json.load(open(os.path.join(work, 'boxes.json')))
    acc = np.zeros((H, W, 3), np.float32); wt = np.zeros((H, W, 1), np.float32); bad = []
    for i, (x, y, a, b) in enumerate(boxes):
        base = big[y:y + b, x:x + a].astype(np.float32)
        g = lambda m: cv2.GaussianBlur(cv2.cvtColor(m, cv2.COLOR_BGR2GRAY), (0, 0), 3)
        new, cc = None, 0
        for p in glob.glob(os.path.join(work, 'out', f'{i:03d}*.png')):   # painted more than once: the truest one
            t = cv2.resize(cv2.imdecode(np.fromfile(p, np.uint8), cv2.IMREAD_COLOR), (a, b), interpolation=cv2.INTER_AREA).astype(np.float32)
            try: c, M = cv2.findTransformECC(g(base), g(t), np.eye(2, 3, dtype=np.float32), cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 60, 1e-5))
            except cv2.error: continue
            if c > cc: cc = c; new = cv2.warpAffine(t, M, (a, b), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
        if cc < 0.9: bad.append((i, round(float(cc), 3)))
        if cc < 0.9: continue
        s = 24   # px: broader than this is the picture's own, finer is the piece's
        new += cv2.GaussianBlur(base, (0, 0), s) - cv2.GaussianBlur(new, (0, 0), s)
        ramp = lambda n: np.clip(np.minimum(np.arange(n) + 1, n - np.arange(n)) / (n * 0.2), 0.001, 1)
        m = (ramp(b)[:, None] * ramp(a)[None, :])[..., None].astype(np.float32)
        acc[y:y + b, x:x + a] += new * m; wt[y:y + b, x:x + a] += m
    out = np.where(wt > 0, acc / np.maximum(wt, 1e-6), big)
    save(sys.argv[5], out.clip(0, 255).astype(np.uint8)); print('joined; check:', bad)
