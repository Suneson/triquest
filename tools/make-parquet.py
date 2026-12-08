"""make-parquet.py: big-plank herringbone floors that tile, icons/Tiles/<name>.webp (8 plank widths a side, 1024 px).

    python tools/make-parquet.py
"""
import numpy as np, cv2
S, C, L = 1024, 128, 4     # px; a plank's width; its length in widths
FLOORS = {'club-oak': ((194, 138, 86), (15, 12, 9), 5), 'club-walnut': ((110, 68, 43), (9, 6, 4), 9)}   # r,g,b; how much planks differ; seed
for name, (base, vary, seed) in FLOORS.items():
    rng = np.random.default_rng(seed); out = np.zeros((S, S, 3), np.float32); done = np.zeros((8, 8), bool)
    def plank(x, y, flat):
        w, h = (L * C, C) if flat else (C, L * C); n, m = L * C, C
        g = np.zeros((m, n), np.float32)
        for sx, sy, k in ((90, 2.2, .5), (160, 5, .6), (40, 1.1, .28)): g += k * (lambda a: (a - a.mean()) / a.std())(cv2.GaussianBlur(rng.standard_normal((m, n)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy))
        yy = np.arange(m)[:, None]; xx = np.arange(n)[None]
        d = np.minimum(np.minimum(xx, n - 1 - xx), np.minimum(yy, m - 1 - yy)).astype(np.float32)
        shade = 1 + g * .035 - .62 * np.exp(-(d / 2.2) ** 2) + .10 * np.exp(-((d - 7) / 3.5) ** 2) * (yy < m / 2)
        col = np.float32(base) + rng.normal(0, .55) * np.float32(vary) + rng.normal(0, 1.2, 3)
        p = shade[..., None] * col
        if not flat: p = p.transpose(1, 0, 2)
        iy = (np.arange(h) + y * C) % S; ix = (np.arange(w) + x * C) % S; out[np.ix_(iy, ix)] = p
    for k in range(8):       # the herringbone: each step one right and one down, a flat plank then an upright one
        plank(k, k, True); plank(k, k + 1, False)
    cover = (out.sum(2) == 0).mean(); assert cover < .001, cover
    cv2.imencode('.webp', out.clip(0, 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 88])[1].tofile(f'icons/Tiles/{name}.webp')
