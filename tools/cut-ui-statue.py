"""cut-ui-statue.py: the pictures of ui-and-statue.csv (7 Dec) into the game.

    python tools/cut-ui-statue.py [ui [plate ...] | statue [level ...]]

  ui      the icons, crests and plates off their green screen, to icons/UI/<folder>/ (crests to icons/UI/club/)
  statue  the statue's levels 1-9 off their grey, to icons/Items/hall-statue-lv<n>-a.webp, and turned the
          other way for -b (a mirror, with the bird on the plinth put the right way round again)
After the statue: python tools/make-room-items.py, with the new pictures in js/core/item-fit.js.
Build-time only (Pillow, numpy, scipy).
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots'
PLATES = {'ranks/rank-podium': 1100, 'ranks/rank-frame': 900, 'ranks/rank-header': 1000, 'ranks/rank-me': 1000, 'ui/card-frame': 700,
          'ui/quest-frame': 800, 'ui/duel-frame': 1000, 'chat/chat-bar': 1100}
ICONS = {'base': ['battle-pass', 'edit-base', 'wall-row', 'wall-style', 'wall-remove', 'undo'], 'chat': ['send'],
         'ranked': ['match', 'clock-48', 'sport-run', 'sport-bike', 'sport-swim'],
         'club': ['door-open', 'door-request', 'door-private', 'clubs', 'leader', 'co-leader', 'crest-wave', 'crest-bolt', 'crest-peak', 'crest-sun', 'crest-wheel', 'crest-bird'],
         'journal': ['xp', 'quests']}


def green(rel, size):
    rgb = np.asarray(Image.open(os.path.join(ART, 'UI', rel + '.jpg')).convert('RGB')).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    a = 1 - np.clip((g - np.maximum(r, b) - 28) / 50, 0, 1)
    # the biggest pieces only: stray marks at the corners of the sheet go
    lab, n = ndi.label(a > 0.5)
    area = ndi.sum(a > 0.5, lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, z in enumerate(area) if z > area.max() * 0.02])
    a = a * ndi.binary_dilation(keep, iterations=4)
    g2 = np.minimum(g, np.maximum(r, b) + 6)
    im = Image.fromarray(np.dstack([r, g2, b, a * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    im = im.crop(Image.fromarray((a > 0.1).astype(np.uint8) * 255).getbbox())
    k = size / max(im.size)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    if rel == 'ranks/rank-frame':   # laid over the table: its cream middle goes
        q = np.asarray(im).copy(); light = (q[..., :3].min(2) > 215) & (q[..., 3] > 200)
        lab, _ = ndi.label(light); q[..., 3][ndi.binary_dilation(lab == lab[q.shape[0] // 2, q.shape[1] // 2], iterations=2)] = 0
        im = Image.fromarray(q, 'RGBA')
    if rel == 'ui/quest-frame': im = unclip(im)
    dst = os.path.join(ROOT, 'icons', 'UI', *(('frames', os.path.basename(rel)) if rel.startswith('ui/') else rel.split('/'))) + '.webp'
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, quality=88, method=6)
    print(f'{rel:22} {im.width}x{im.height} {os.path.getsize(dst) // 1024} KB')


def unclip(im):
    """The clipboard's clip on its own (frames/quest-clip.webp), and the frame without it, so the frame can stretch."""
    W, H = im.size
    al = np.asarray(im)[..., 3] > 128
    top = int(np.argmax(al[:, W // 4]))            # the frame's own top edge, clear of the clip
    x0, x1, y1 = round(W * 0.369), round(W * 0.633), top + round(W * 0.084)
    im.crop((x0, 0, x1, y1)).resize((round((x1 - x0) * 0.9), round(y1 * 0.9)), Image.LANCZOS).save(os.path.join(ROOT, 'icons', 'UI', 'frames', 'quest-clip.webp'), quality=88, method=6)
    q = np.asarray(im).copy()
    a, b = x0 - 12, x1 + 12; t = np.linspace(0, 1, b - a)[None, :, None]
    q[: y1 + 16, a:b] = q[: y1 + 16, a - 4:a - 3] * (1 - t) + q[: y1 + 16, b + 3:b + 4] * t
    return Image.fromarray(q[top:], 'RGBA')


# where the bird is on each plinth (2048 px), its half width, and which way that face runs (+1 the left face, -1 the right)
BIRD = {1: (752, 1392, 1), 2: (715, 1530, 1), 3: (730, 1446, 1), 4: (1347, 1552, -1), 5: (1354, 1584, -1), 6: (742, 1434, 1), 7: (752, 1382, 1), 8: (710, 1587, 1), 9: (748, 1395, 1)}
HALF = (150, 84)
SLOPE = 0.56


def turn_bird(a, n):
    """The bird flipped along its own face, so it reads right once the whole picture is mirrored."""
    cx, cy, way = BIRD[n]; s = SLOPE * way
    H, W = a.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    u = xx - cx; v = yy - cy - s * u
    src = [cy + v - s * u, cx - u]
    flip = np.dstack([ndi.map_coordinates(a[..., c].astype(np.float32), src, order=1, mode='nearest') for c in range(3)])
    m = np.clip((HALF[0] - np.abs(u)) / 14, 0, 1) * np.clip((HALF[1] - np.abs(v)) / 14, 0, 1)
    return a * (1 - m[..., None]) + flip * m[..., None]


def cutout(a):
    """The figure's alpha: the flat grey reached from the edges goes (no pose has a closed gap to see through)."""
    bg = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)]), 0)
    d = np.abs(ndi.gaussian_filter(a, (1, 1, 0)) - bg).max(2)
    flat = d < 9
    lab, _ = ndi.label(flat)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    clear = np.isin(lab, list(edge))
    obj = ndi.binary_opening(~clear, iterations=2)
    ol, on = ndi.label(obj); obj = ol == 1 + int(np.argmax(ndi.sum(obj, ol, range(1, on + 1))))
    obj = ndi.binary_erosion(obj, iterations=1)
    return np.clip(ndi.gaussian_filter(obj.astype(np.float32), 1.6), 0, 1)


def statue():
    for n in ([int(q) for q in sys.argv[2:]] or BIRD):
        a = np.asarray(Image.open(os.path.join(ART, 'Items', 'levels', f'hall-statue-lv{n}.jpg')).convert('RGB')).astype(np.float32)
        print('level', n)
        al = cutout(a)
        for face, rgb, alpha in (('a', a, al), ('b', turn_bird(a, n)[:, ::-1], al[:, ::-1])):
            # a soft shadow on the ground to the lower right, as the other items have
            low = alpha.copy(); low[: int(alpha.shape[0] * 0.62)] = 0
            sh = ndi.gaussian_filter(ndi.shift(low, (-26, 60), order=0), 22) * 0.34
            out = alpha + sh * (1 - alpha)
            im = Image.fromarray(np.dstack([rgb * (alpha / np.maximum(out, 1e-5))[..., None], out * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
            im = im.crop(Image.fromarray((out > 0.03).astype(np.uint8) * 255).getbbox())
            k = 720 / im.height
            im = im.resize((round(im.width * k), 720), Image.LANCZOS)
            im.save(os.path.join(ROOT, 'icons', 'Items', f'hall-statue-lv{n}-{face}.webp'), quality=86, method=6)


if __name__ == '__main__':
    want = sys.argv[1:2] or ['ui', 'statue']
    if 'ui' in want:
        for rel, size in PLATES.items():
            if len(sys.argv) < 3 or rel in sys.argv[2:]: green(rel, size)
        for folder, names in ICONS.items():
            for name in names:
                if len(sys.argv) < 3: green(f'{folder}/{name}', 256 if name.startswith('crest') else 220)
    if 'statue' in want: statue()
