"""flip-b.py: mirror the b picture of items whose repaint drew b facing the same way as a.

    python tools/render-items/flip-b.py [name ...]      (default: the FLIP_B list)

Turning an item swaps its footprint (w x h becomes h x w), so b must be the item a quarter turn on.
Gemini sometimes paints b with the long side running the same way as a (the pools did): mirrored
left to right, an isometric picture turns its long side the other way, which is what b should be.
Writes icons/Items/<name>-b.webp, its room copy (icons/room-items) and its mid in js/core/item-fit.js.
cutout-levels.py mirrors these again whenever it re-cuts them (it imports FLIP_B).
"""
import os, re, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
# the pool at every level, and three narrow decor pieces
FLIP_B = [f'pool-lv{n}' for n in range(1, 11)] + ['shoe-wall-lv1', 'towel-cart-lv1', 'fins-rack-lv1']


def flip(name):
    src = f'icons/Items/{name}-b.webp'
    for p, q in ((src, 88), (f'icons/room-items/Items/{name}-b.webp', 88)):
        path = os.path.join(ROOT, p)
        if os.path.exists(path):
            Image.open(path).convert('RGBA').transpose(Image.FLIP_LEFT_RIGHT).save(path, 'WEBP', quality=q, method=6)
    fp = os.path.join(ROOT, 'js', 'core', 'item-fit.js')
    s = open(fp, encoding='latin-1').read()
    m = re.search(r'("%s": \{\s*"w": [\d.]+,\s*"mid": )([\d.]+)' % re.escape(src), s)
    if m:
        s = s[:m.start(2)] + f'{1 - float(m[2]):.3f}' + s[m.end(2):]
        open(fp, 'w', encoding='latin-1', newline='\n').write(s)
    print('mirrored', name)


if __name__ == '__main__':
    for n in sys.argv[1:] or FLIP_B: flip(n)
