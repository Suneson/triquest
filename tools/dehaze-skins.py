"""dehaze-skins.py: take the pale haze off a Tripo skin's up-facing surfaces (the tops of the arms and shoulders in its A-pose).
The haze is estimated on the mesh (so it never mixes patches of the atlas), then the white is taken back out of each
texel: true = (orig - h*255) / (1 - h), on the smooth layer only, keeping its hue and detail.

Why: Tripo paints from views round the sides, so what faces up in the A-pose (the tops of the arms and shoulders) comes
out pale and grey; with the arms down that shows as a light line down the side of the character (5 Dec 2026).
Run through tools/dehaze-skins.mjs, never on its own. Build-time only (numpy, opencv, Pillow)."""
import numpy as np, cv2, sys
from PIL import Image

def dehaze(pos, nrm, uv, idx, tex, up0=0.25, up1=0.55, hmax=0.55, iters=300):
    H, W = tex.shape[:2]
    blur = cv2.GaussianBlur(tex, (0, 0), 2)
    # one value per place on the body (UV seams split vertices)
    key = np.round(pos * 2e3).astype(np.int64)
    _, wid, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1); nw = inv.max() + 1
    tu = np.clip((uv[:, 0] * W).astype(int), 0, W - 1); tv = np.clip((uv[:, 1] * H).astype(int), 0, H - 1)
    col = np.zeros((nw, 3)); cnt = np.zeros(nw); np.add.at(col, inv, blur[tv, tu]); np.add.at(cnt, inv, 1); col /= cnt[:, None]
    ny = np.zeros(nw); np.add.at(ny, inv, nrm[:, 1]); ny /= cnt
    w = np.clip((ny - up0) / (up1 - up0), 0, 1)
    # neighbours along the mesh's edges
    e = np.concatenate([inv[idx[:, [0, 1]]], inv[idx[:, [1, 2]]], inv[idx[:, [2, 0]]]]); e = e[e[:, 0] != e[:, 1]]
    e = np.concatenate([e, e[:, ::-1]])
    deg = np.bincount(e[:, 0], minlength=nw).astype(float)
    # what the colour is just round the up-facing parts, spread over them (fixed where they face sideways or down)
    fixed = w < 0.05
    est = col.copy()
    for _ in range(iters):
        s = np.zeros((nw, 3)); np.add.at(s, e[:, 0], est[e[:, 1]])
        nxt = s / np.maximum(deg, 1)[:, None]
        est = np.where(fixed[:, None], col, nxt)
    # the white mixed in: orig = (1-h) est + h * 255
    h = 1 - (255 - col.mean(1)) / np.maximum(255 - est.mean(1), 1)
    paler = np.clip(((est.max(1) - est.min(1)) - (col.max(1) - col.min(1)) + 6) / 20, 0, 1)   # and greyer
    h = np.clip(h, 0, hmax) * w * paler
    # smooth it a little on the mesh
    for _ in range(4):
        s = np.zeros(nw); np.add.at(s, e[:, 0], h[e[:, 1]]); h = 0.5 * h + 0.5 * s / np.maximum(deg, 1)
    hv = h[inv]
    # into the atlas: each triangle's h, interpolated
    hm = np.zeros((H, W), np.float32)
    P = uv * [W, H]
    for t in idx:
        if hv[t].max() < 0.01: continue
        x = P[t, 0]; y = P[t, 1]
        x0, x1 = int(max(0, np.floor(x.min()) - 1)), int(min(W - 1, np.ceil(x.max()) + 1)); y0, y1 = int(max(0, np.floor(y.min()) - 1)), int(min(H - 1, np.ceil(y.max()) + 1))
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        d = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
        if abs(d) < 1e-9: continue
        a = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / d; b = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / d; c = 1 - a - b
        m = (a >= -.02) & (b >= -.02) & (c >= -.02)
        hm[y0:y1 + 1, x0:x1 + 1][m] = (a * hv[t[0]] + b * hv[t[1]] + c * hv[t[2]])[m]
    # out past the triangles' edges (the atlas's padding) so it doesn't show a seam
    hm = cv2.dilate(hm, np.ones((5, 5), np.uint8))
    hm = hm[..., None]
    # only the smooth layer: crisp white details (stripes, logos, teeth) keep their white
    low = cv2.GaussianBlur(tex, (0, 0), 5)
    out = (low - hm * 255) / (1 - hm) + (tex - low)
    return out.clip(0, 255), hm[..., 0]

if __name__ == '__main__':
    # called by tools/dehaze-skins.mjs: <prefix> (its .pos .nrm .uv .idx, -base.png) <out.png>
    name, out = sys.argv[1:3]
    pos = np.fromfile(name + '.pos', np.float32).reshape(-1, 3); nrm = np.fromfile(name + '.nrm', np.float32).reshape(-1, 3)
    uv = np.fromfile(name + '.uv', np.float32).reshape(-1, 2); idx = np.fromfile(name + '.idx', np.uint32).reshape(-1, 3)
    tex = np.asarray(Image.open(name + '-base.png').convert('RGB')).astype(np.float32)
    res, hm = dehaze(pos, nrm, uv, idx, tex)
    Image.fromarray(res.astype(np.uint8)).save(out)
    print(f'haze up to {hm.max():.2f}, {100 * float((hm > 0.05).mean()):.1f}% of the atlas')
