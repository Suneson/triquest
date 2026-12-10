"""The 1v1 arenas, one a rank (bluff-set.js arena-*): MOSKE APP/Art 9 Dec/out/arenas -> icons/UI/bluff/maps.
The picked try of each piece (a or b); the same cut as the club race's maps (cut-maps.py)."""
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
SRC = os.path.join(os.path.dirname(__file__), '..', '..', 'MOSKE APP', 'Art 9 Dec', 'out', 'arenas')
OUT = os.path.join(os.path.dirname(__file__), '..', 'icons', 'UI', 'bluff', 'maps')
PICK = {
    'bronze': {'backdrop': 'a', 'ground': 'a', 'bales': 'a', 'fence': 'b', 'tractor': 'a'},
    'silver': {'backdrop': 'a', 'ground': 'a', 'bunting': 'a', 'cones': 'b', 'stand': 'a'},
    'gold': {'backdrop': 'a', 'ground': 'b', 'arch': 'a', 'barrier': 'a', 'palm': 'a'},
    'platinum': {'backdrop': 'a', 'ground': 'a', 'lamp': 'a', 'rail': 'b', 'seats': 'a'},
    'diamond': {'backdrop': 'a', 'ground': 'b', 'fans': 'b', 'screen': 'b', 'podium': 'b'},
    'champion': {'backdrop': 'a', 'ground': 'a', 'torch': 'a', 'fireworks': 'a', 'trophy': 'a'},
}

def key(im):
    import importlib.util
    spec = importlib.util.spec_from_file_location('cm', os.path.join(os.path.dirname(__file__), 'cut-maps-key.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m.key(im)

only = sys.argv[1:]
for tier, pick in PICK.items():
    if only and tier not in only: continue
    src = lambda piece: os.path.join(SRC, f'{tier}-{piece}-{pick[piece]}.jpg')
    bd = Image.open(src('backdrop')).convert('RGB'); bd = bd.resize((1400, round(1400 * bd.height / bd.width)), Image.LANCZOS)
    bd.save(os.path.join(OUT, f'arena-{tier}-backdrop.webp'), quality=86)
    Image.open(src('ground')).convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, f'arena-{tier}-ground.webp'), quality=86)
    for p in pick:
        if p in ('backdrop', 'ground'): continue
        im = key(Image.open(src(p)))
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
        if im.height > 512 or im.width > 512: im.thumbnail((512, 512), Image.LANCZOS)
        im.save(os.path.join(OUT, f'arena-{tier}-{p}.webp'), quality=88)
        print(tier, p, im.size, round(im.width / im.height, 3))
