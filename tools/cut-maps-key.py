"""The green key both map cuts use (cut-maps.py, cut-arenas.py)."""
import numpy as np
from PIL import Image

def key(im):
    """Off goes the backdrop: colours near the corners' green that touch the edge (a pine's own green stays)."""
    from scipy import ndimage
    a = np.asarray(im.convert('RGB')).astype(np.float32); h, w = a.shape[:2]
    corners = np.concatenate([a[:12, :12], a[:12, -12:], a[-12:, :12], a[-12:, -12:]]).reshape(-1, 3)
    bg = np.median(corners, axis=0)
    d = np.sqrt(((a - bg) ** 2).sum(-1))
    lab, _ = ndimage.label(d < 70)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    out_ = np.isin(lab, list(edge))
    near = ndimage.binary_dilation(out_, iterations=3)
    alpha = np.where(out_, 0.0, np.where(near, np.clip((d - 45) / 60, 0, 1), 1.0))
    alpha = ndimage.gaussian_filter(alpha, 0.7)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    a[..., 1] = np.where(near, np.minimum(g, np.maximum(r, b) + 10), g)   # no green fringe at the edge
    return Image.fromarray(np.dstack([a, alpha * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
