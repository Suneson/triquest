"""club-low-walls.py: guides for repainting the club room with lower walls, keeping its floor exactly.

    python tools/render-items/club-low-walls.py <out dir> [--k 0.5]
    python tools/render-items/club-low-walls.py --merge <repaint dir>

Guide: each level's room (icons/Pixelart/NEW/CLUB/big-N.webp) with only the walls squashed down toward
the floor's back edges, to k of their height. Every pixel on and below that edge line stays where it is,
so the floor, its grid (room32-art.js 'club') and every club item picture still fit. Saved on flat green
#00FF00 for the club-walls CSV (MOSKE APP/PromptQueue Prompts/club-walls.csv), out dir/club-low-N.png.

Merge: takes each repaint (<repaint dir>/club-low-N.*), lays its walls (above the edge line) over the old
floor (below it), keys the green, and writes big-N.webp back. The floor is never taken from the repaint.
"""
import os, re, sys
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CLUB = os.path.join(ROOT, 'icons', 'Pixelart', 'NEW', 'CLUB')
# the floor's corners, % of the picture (js/core/room32-art.js 'club')
LEFT, BACK, RIGHT = (0.43, 63.4), (49.43, 30.22), (99.62, 64.02)
GREEN = (0, 255, 0)
SKIRT = 0.012   # the old walls' skirting reaches this far (share of the height) below the floor's edge line


def edge(W, H, lift=0.0):
    """y of the floor's back edges for every column (the line the walls stand on), `lift` px higher."""
    xs = np.arange(W) / W * 100
    y = np.where(xs < BACK[0],
                 LEFT[1] + (xs - LEFT[0]) / (BACK[0] - LEFT[0]) * (BACK[1] - LEFT[1]),
                 BACK[1] + (xs - BACK[0]) / (RIGHT[0] - BACK[0]) * (RIGHT[1] - BACK[1]))
    return y / 100 * H - lift


def squash(im, k):
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    H, W = a.shape[:2]
    e = edge(W, H)
    ys = np.arange(H)[:, None].astype(np.float32)
    # above the edge: read from further up, so the wall's height becomes k of what it was
    src = np.where(ys < e[None, :], e[None, :] - (e[None, :] - ys) / k, ys)
    out = np.zeros_like(a)
    ok = src >= 0
    yi = np.clip(np.round(src).astype(int), 0, H - 1)
    xi = np.broadcast_to(np.arange(W)[None, :], (H, W))
    out[ok] = a[yi[ok], xi[ok]]
    return Image.fromarray(out.astype(np.uint8))


def blank(im, k):
    """The room with its walls as plain grey blocks k of their old height: no windows, nothing to copy squashed.
    (A squashed copy of the old walls made Gemini paint squashed panels and keep the green windows, 29 Nov.)"""
    a = np.asarray(im.convert('RGBA')).copy()
    H, W = a.shape[:2]
    e = edge(W, H, lift=-H * SKIRT)   # down to just under the old skirting, so none of it shows
    solid = a[..., 3] > 128
    ys = np.arange(H)[:, None]
    above = ys < e[None, :]
    # the old wall's top in each column, and the new one k of the way up
    has = (solid & above).any(axis=0)
    top_old = np.where(has, np.argmax(solid & above, axis=0), e)
    top = e - k * (e - top_old)
    cap = H * 0.011                                     # the wall's top edge, seen from above
    xs = np.arange(W)
    face = np.where(xs < W * BACK[0] / 100, 132, 168)  # the left wall in shade, the right wall lit
    wall = above & (ys >= top[None, :]) & has[None, :]
    lid = wall & (ys < (top + cap)[None, :])
    a[above] = (0, 0, 0, 0)
    a[wall, :3] = np.broadcast_to(face[None, :, None], (H, W, 1))[wall]
    a[wall, 3] = 255
    a[lid] = (214, 214, 214, 255)
    return Image.fromarray(a)


def on_green(im):
    bg = Image.new('RGBA', im.size, GREEN + (255,))
    bg.alpha_composite(im)
    return bg.convert('RGB')


def guides(out, k):
    os.makedirs(out, exist_ok=True)
    for n in range(1, 11):
        im = Image.open(os.path.join(CLUB, f'big-{n}.webp'))
        g = on_green(blank(im, k))
        g.resize((g.width // 2, g.height // 2), Image.LANCZOS).save(os.path.join(out, f'club-low-{n}.png'))
        # the room as it is, full height on black: a style reference only
        ref = Image.new('RGBA', im.size, (0, 0, 0, 255)); ref.alpha_composite(im.convert('RGBA'))
        ref.convert('RGB').resize((im.width // 2, im.height // 2), Image.LANCZOS).save(os.path.join(out, f'club-style-{n}.jpg'), quality=88)
        print('guide', n)


def key_green(rgb):
    r, g, b = [rgb[..., i].astype(np.int16) for i in range(3)]
    green = (g > 150) & (g - r > 70) & (g - b > 70)
    a = np.where(green, 0, 255).astype(np.uint8)
    return a


def extent(mask):
    """The room's outline: its leftmost and rightmost columns and its lowest row (the slab's three corners)."""
    xs = np.nonzero(mask.any(0))[0]; ys = np.nonzero(mask.any(1))[0]
    return xs[0], xs[-1], ys[-1]


def align(rep, old):
    """Gemini moves and resizes the room: scale and shift the repaint so its slab's left, right and
    bottom corners land on the game picture's, on a green canvas of the game picture's size."""
    W, H = old.size
    l0, r0, b0 = extent(np.asarray(old)[..., 3] > 128)
    rgb = np.asarray(rep)
    l1, r1, b1 = extent(key_green(rgb) > 0)
    s = (r0 - l0) / (r1 - l1)
    big = rep.resize((round(rep.width * s), round(rep.height * s)), Image.LANCZOS)
    out = Image.new('RGB', (W, H), GREEN)
    out.paste(big, (round(l0 - l1 * s), round(b0 - b1 * s)))
    print(f'  aligned: scale {s:.3f}')
    return out


def merge(rep):
    files = {}
    for f in os.listdir(rep):
        m = re.fullmatch(r'club-low-(\d+)(?:_v(\d+))?\.(png|jpe?g|webp)', f, re.I)
        if m and (int(m[1]) not in files or int(m[2] or 1) > files[int(m[1])][0]):
            files[int(m[1])] = (int(m[2] or 1), f)
    for n, (_, f) in sorted(files.items()):
        old = Image.open(os.path.join(CLUB, f'big-{n}.webp')).convert('RGBA')
        W, H = old.size
        new = np.asarray(align(Image.open(os.path.join(rep, f)).convert('RGB'), old))
        a = key_green(new)
        despill = new.copy()   # green fringes on the walls' edges: green no higher than the larger of red and blue
        despill[..., 1] = np.minimum(new[..., 1], np.maximum(new[..., 0], new[..., 2]))
        wall = np.dstack([despill, a])
        e = edge(W, H, lift=-H * SKIRT)   # the new wall's own skirting replaces the old one
        ys = np.arange(H)[:, None]
        above = ys < e[None, :]
        # the walls must be solid: green showing low on them is a window Gemini kept (29 Nov), so no merge
        oa = np.asarray(old)[..., 3] > 128
        has = (oa & above).any(axis=0)
        h = 0.5 * (e - np.where(has, np.argmax(oa & above, axis=0), e))   # the new walls' height (guides at k 0.5)
        band = above & (ys >= (e - 0.7 * h)[None, :]) & has[None, :]
        holes = (a == 0)[band].mean() if band.any() else 0
        if holes > 0.005:
            print(f'SKIPPED {n} {f}: {holes:.1%} of its walls is green (windows or holes): run that row again')
            continue
        o = np.asarray(old).copy()
        o[above] = wall[above]
        Image.fromarray(o).save(os.path.join(CLUB, f'big-{n}.webp'), quality=90, method=6)
        print('merged', n, f)


if __name__ == '__main__':
    if sys.argv[1] == '--merge':
        merge(sys.argv[2])
    else:
        k = float(sys.argv[sys.argv.index('--k') + 1]) if '--k' in sys.argv else 0.5
        guides(sys.argv[1], k)
