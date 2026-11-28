"""check-levels.py: how far each item-level repaint has drifted from the 3D render it was painted over.

    python tools/render-items/check-levels.py "<repaint folder>" "<render sheets folder>" <out folder> [--four]

(--four: the club's four-side sheets, Repaint/club-dividers over Items/11-25_Greenscreen club dividers.)

Every repaint is meant to keep its render's outline exactly: lv1 is painted over <item>-lv1-sheet.jpg
(Items/11-26_Greenscreen item levels 2 views) and every later level over lv1. A repaint that came out
from a new angle or a flatter perspective no longer stands on its footprint in the game. So for each
repaint and each of its two views this keys both pictures, lines the repaint's outline up with the
render's (same width, bottom middle on the same spot) and measures:

    iou     how much the two outlines cover each other (1 = the same)
    tall    the repaint's height over the render's at that width (1 = the same)
    slope   the change in angle of the outline's lowest edges, in degrees: a flattened view shows here

It writes <out>/check.json and, for each repaint, <out>/<name>.jpg: the render's outline drawn in red
over the repaint, the two views side by side, small enough to look through on a phone.
"""
import importlib.util, json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('cg', os.path.join(HERE, 'cutout-green.py'))
cg = importlib.util.module_from_spec(spec); spec.loader.exec_module(cg)
W = 1024  # work size: enough for outlines, quick


def latest(folder):
    best = {}
    for f in os.listdir(folder):
        m = re.fullmatch(r'(.+?)(?:_v(\d+))?\.(jpe?g|png)', f, re.I)
        if not m: continue
        v = int(m[2] or 1)
        if m[1] not in best or v > best[m[1]][0]: best[m[1]] = (v, f)
    return {n: f for n, (v, f) in sorted(best.items())}


def views(path, quad=False):
    im = Image.open(path).convert('RGB')
    if quad:  # four-side sheets (sheets4.py): a, b on top, c, d below, one in each quarter
        rgb = np.asarray(im.resize((W, W), Image.LANCZOS))
        _, core, _ = cg.key(rgb)
        Q = W // 2
        return [(rgb[ys, xs], ndi.binary_fill_holes(core[ys, xs]))
                for ys, xs in ((slice(i // 2 * Q, (i // 2 + 1) * Q), slice(i % 2 * Q, (i % 2 + 1) * Q)) for i in range(4))]
    rgb = np.asarray(im.resize((W, round(im.height * W / im.width)), Image.LANCZOS))
    _, core, _ = cg.key(rgb)
    try: at = cg.split_at(core)
    except SystemExit: at = W // 2
    out = []
    for xs in (slice(0, at), slice(at, None)):
        m = ndi.binary_fill_holes(core[:, xs])
        out.append((rgb[:, xs], m))
    return out


def box(m):
    ys, xs = np.nonzero(m)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def base_slopes(m):
    """The angles of the outline's lowest edge, left half and right half, in degrees."""
    x0, y0, x1, y1 = box(m)
    xs = np.arange(x0, x1)
    low = np.array([np.nonzero(m[:, x])[0].max() if m[:, x].any() else np.nan for x in xs], float)
    mid = np.nanargmax(low)  # the lowest point: the corner nearest the camera
    out = []
    for part in (slice(0, mid + 1), slice(mid, None)):
        px, py = xs[part], low[part]
        ok = ~np.isnan(py)
        if ok.sum() < 8: out.append(0.0); continue
        a = np.polyfit(px[ok], py[ok], 1)[0]
        out.append(float(np.degrees(np.arctan(a))))
    return out


def fit(ref, rep):
    """rep scaled and moved onto ref: same outline width, bottom middles together."""
    rx0, ry0, rx1, ry1 = box(ref)
    px0, py0, px1, py1 = box(rep)
    k = (rx1 - rx0) / max(1, px1 - px0)
    crop = Image.fromarray((rep[py0:py1, px0:px1] * 255).astype(np.uint8))
    w, h = max(1, round((px1 - px0) * k)), max(1, round((py1 - py0) * k))
    crop = np.asarray(crop.resize((w, h), Image.NEAREST)) > 127
    out = np.zeros(ref.shape, bool)
    cx = (rx0 + rx1) // 2 - w // 2
    top = ry1 - h
    ys, xs = slice(max(0, top), min(ref.shape[0], top + h)), slice(max(0, cx), min(ref.shape[1], cx + w))
    out[ys, xs] = crop[ys.start - top: ys.stop - top, xs.start - cx: xs.stop - cx]
    return out, k, h / (ry1 - ry0)


def main():
    rep_dir, ren_dir, out_dir = sys.argv[1:4]
    quad = '--four' in sys.argv  # the club's four-side sheets: <name>.jpg over <name>-sheet.jpg
    os.makedirs(out_dir, exist_ok=True)
    results = {}
    for name, f in latest(rep_dir).items():
        if quad:
            item, lv, back, sheet = name, 1, '', os.path.join(ren_dir, f'{name}-sheet.jpg')
        else:
            m = re.fullmatch(r'(.+)-lv(\d+)(-back)?', name)
            if not m: continue
            item, lv, back = m[1], int(m[2]), m[3] or ''
            sheet = os.path.join(ren_dir, f'{item}-lv1{back}-sheet.jpg')
        if not os.path.exists(sheet):
            print('no render for', name); continue
        ren, rep = views(sheet, quad), views(os.path.join(rep_dir, f), quad)
        row, tiles = {'item': item, 'level': lv, 'back': bool(back), 'file': f, 'views': []}, []
        for (rgb_r, m_r), (rgb_p, m_p) in zip(ren, rep):
            if not m_r.any() or not m_p.any():
                row['views'].append(None); continue
            # the repaint onto the render's frame, so the two outlines can be laid over each other
            on, k, tall = fit(m_r, m_p)
            iou = (on & m_r).sum() / max(1, (on | m_r).sum())
            sr, sp = base_slopes(m_r), base_slopes(on)
            slope = max(abs(sr[0] - sp[0]), abs(sr[1] - sp[1]))
            row['views'].append({'iou': round(float(iou), 3), 'tall': round(float(tall), 3), 'slope': round(slope, 1)})
            # the picture: the repaint, moved and scaled as measured, the render's outline in red
            x0, y0, x1, y1 = box(m_p)
            pic = Image.fromarray(rgb_p[y0:y1, x0:x1])
            pic = pic.resize((max(1, round(pic.width * k)), max(1, round(pic.height * k))), Image.LANCZOS)
            canvas = Image.fromarray(np.full(m_r.shape + (3,), 238, np.uint8))
            rx0, ry0, rx1, ry1 = box(m_r)
            canvas.paste(pic, ((rx0 + rx1) // 2 - pic.width // 2, ry1 - pic.height))
            edge = m_r & ~ndi.binary_erosion(m_r, iterations=3)
            a = np.asarray(canvas).copy(); a[edge] = (230, 30, 30)
            ys, xs = np.nonzero(m_r | on)
            pad = 12
            tiles.append(Image.fromarray(a[max(0, ys.min() - pad): ys.max() + pad, max(0, xs.min() - pad): xs.max() + pad]))
        vs = [v for v in row['views'] if v]
        row['iou'] = min(v['iou'] for v in vs) if vs else 0
        row['slope'] = max(v['slope'] for v in vs) if vs else 0
        row['tall'] = max((abs(v['tall'] - 1) for v in vs), default=0)
        results[name] = row
        if tiles:
            h = max(t.height for t in tiles)
            sheet_im = Image.new('RGB', (sum(t.width for t in tiles) + 10 * (len(tiles) - 1), h), (238, 238, 238))
            x = 0
            for t in tiles: sheet_im.paste(t, (x, h - t.height)); x += t.width + 10
            sheet_im.thumbnail((900, 450), Image.LANCZOS)
            sheet_im.save(os.path.join(out_dir, f'{name}.jpg'), quality=82)
        print(f"{name:32s} iou {row['iou']:.2f}  slope {row['slope']:5.1f}  tall {row['tall']:.2f}")
    with open(os.path.join(out_dir, 'check.json'), 'w') as fh:
        json.dump(results, fh, indent=1)


if __name__ == '__main__':
    main()
