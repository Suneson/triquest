"""club-sizes.py: js/core/club-sizes.js, every club item at one scale, measured from its 3D model.

    ARGS="tools/render-items/rig.py|<dec>|<sizes.json>" blender -b --python tools/render-items/club-sizes.py   # measure
    python tools/render-items/club-sizes.py <sizes.json>                                                      # write

Sized by their footprint alone, a champagne bucket stood as tall as a person and the pool table was half its size.
Here every picture is drawn TILES tiles to the metre (the figures are about 2.4) and the footprint follows from that.
"""
import json, math, os, sys
TILES = 2.1
# a little bigger than life: the bar-top pieces (too small to tap at their own size), rugs, and a few small models
MORE = {'clan-beer-tap': 1.4, 'clan-espresso-machine-vintage': 1.4, 'clan-decanters': 1.4, 'clan-brass-till': 1.5,
        'clan-champagne-bucket': 1.4, 'clan-cake-stand': 1.5, 'clan-cocktail-station': 1.3, 'clan-side-table': 1.35,
        'clan-ottoman': 1.35, 'clan-bar-stool': 1.2, 'clan-persian-rug': 1.15, 'clan-gramophone': 1.25, 'clan-globe-bar': 1.15, 'clan-wingback-chair': 1.1,
        # what stands against the high walls (the open top floor, 8 Dec)
        'clan-bookcase': 1.75, 'clan-trophy-cabinet': 1.75, 'clan-back-bar-shelves': 1.6, 'clan-grandfather-clock': 1.6, 'clan-fireplace': 1.4, 'clan-phone-box': 1.35, 'clan-upright-piano': 1.3, 'clan-jukebox': 1.3}


def measure():
    import glob, numpy as np
    A = os.environ['ARGS'].split('|')
    exec(open(A[0]).read(), globals())
    src = open(os.path.join(os.path.dirname(A[0]), 'render-club4.py')).read()
    items = eval(src[src.index('ITEMS = {') + 8:src.index('\n}\n') + 2])
    out = {}
    for n, (fid, size, ax, yaw) in sorted(items.items()):
        reset(); root, ms = load(glob.glob(f'{A[1]}/*{fid}*.glb')[0]); bpy.context.view_layer.update()
        P = []
        for o in ms:
            m = np.array(o.matrix_world); v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', v)
            P.append(v.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3])
        P = np.concatenate(P); e = P.max(0) - P.min(0)
        P = P * (size / (e[2] if ax == 'z' else max(e[0], e[1])))
        t = math.radians(yaw)
        x = P[:, 0] * math.cos(t) - P[:, 1] * math.sin(t); y = P[:, 0] * math.sin(t) + P[:, 1] * math.cos(t)
        # metres: the footprint (w along u, h along v, facing a) and how wide its picture is facing a/c and b/d
        out[n] = dict(w=float(np.ptp(y)), h=float(np.ptp(x)), a=float(np.ptp(x - y)) * 0.7071, b=float(np.ptp(x + y)) * 0.7071)
    json.dump(out, open(A[2], 'w'))


def write(path):
    rows = []
    for n, r in json.load(open(path)).items():
        k = TILES * MORE.get(n, 1)
        want = [r['w'] * k, r['h'] * k]
        size = [max(1, math.floor(v + 0.45)) for v in want]
        wide = lambda i: r[i] * k / (sum(size) * 0.7071)
        while max(wide('a'), wide('b')) > 1.06:   # it would stick out: one more tile where it sticks out most
            i = 0 if want[0] - size[0] >= want[1] - size[1] else 1
            size[i] += 1
        rows.append(f"  '{n}': [{size[0]}, {size[1]}, {wide('a'):.2f}, {wide('b'):.2f}],")
    open('js/core/club-sizes.js', 'w', newline='\n').write(
        '// club-sizes.js: written by tools/render-items/club-sizes.py, every club item at one scale.\n'
        '// { id: [w, h, fit, fitB] }: its footprint facing a, and how much of it the picture covers facing a/c and b/d.\n'
        'export const CLUB_SIZES = {\n' + '\n'.join(rows) + '\n};\n')


if 'bpy' in sys.modules or 'ARGS' in os.environ: measure()
else: write(sys.argv[1])
