"""fix-season-strip.py: take the dark strip out of the battle pass's season backdrops.

The picture model painted a see-through band down the middle of some months (the place left for the track), with hard
edges. For each edge, this compares the colour just outside and just inside it, row by row (a running median, so a
branch or a lamp on the edge doesn't count), and lifts the band by that difference; the few pixels of the edge
itself are filled in from both sides. cut-battle-pass.py runs it on the source pictures.
"""
import numpy as np
from PIL import Image
from scipy.ndimage import median_filter, gaussian_filter1d

# month: the band's left and right edge, as a share of the width (and how far down it goes, where it fades out)
BANDS = {'02': (.326, .668), '07': (.330, .664), '08': (.360, .633), '10': (.322, .670), '12': (.313, .680, .72), '14': (.347, .646), '15': (.370, .623),
         '16': (.327, .666), '17': (.315, .685), '22': (.345, .655), '23': (.329, .665), '24': (.263, .729, .5)}


def fix(im, month):
    if month not in BANDS: return im
    a = np.asarray(im.convert('RGB')).astype(np.float32); h, w, _ = a.shape
    k = max(2, round(w * .005)); n = max(4, round(w * .014))   # half an edge's width, the strip compared
    lum = a.mean(axis=2); edges = []
    for i, e in enumerate(BANDS[month][:2]):
        x0 = round(e * w); r = round(w * .015)
        s = [abs(np.median(lum[:, x + 3] - lum[:, x - 3])) for x in range(x0 - r, x0 + r)]
        edges.append(x0 - r + int(np.argmax(s)))
    L, R = edges
    off = 6.0
    def gain(out, ins):
        g = np.log(out.mean(axis=1) + off) - np.log(ins.mean(axis=1) + off)
        g = median_filter(g, size=(round(h * .07) | 1, 1), mode='nearest')
        return gaussian_filter1d(g, h * .012, axis=0, mode='nearest')
    gl = gain(a[:, L - k - n:L - k], a[:, L + k:L + k + n]); gr = gain(a[:, R + k:R + k + n], a[:, R - k - n:R - k])
    if len(BANDS[month]) > 2:
        fade = np.clip((BANDS[month][2] - np.arange(h) / h) / .08 + .5, 0, 1)[:, None]; gl *= fade; gr *= fade
    t = np.linspace(0, 1, R - L + 1)[None, :, None]
    g = gl[:, None] * (1 - t) + gr[:, None] * t
    b = a.copy(); b[:, L:R + 1] = (a[:, L:R + 1] + off) * np.exp(g) - off
    for e in (L, R):   # the edge's own pixels: from one side to the other
        u = np.linspace(0, 1, 2 * k + 1)[None, :, None]
        b[:, e - k:e + k + 1] = b[:, e - k - 1][:, None] * (1 - u) + b[:, e + k + 1][:, None] * u
    print(month, (w, h), 'edges', L, R, 'lift', np.round(np.exp(np.median(gl)), 2), np.round(np.exp(np.median(gr)), 2))
    return Image.fromarray(np.clip(b, 0, 255).astype(np.uint8))
