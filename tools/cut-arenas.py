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
    # one a sport (arenas-2.csv); the six above are bronze/silver/platinum bike, gold/diamond/champion run.
    # A pick can be another kit's piece by its whole name.
    'bronze-run': {'backdrop': 'a', 'ground': 'a', 'bench': 'a', 'flowers': 'b', 'oak': 'b'},
    'bronze-swim': {'backdrop': 'a', 'ground': 'bronze-run-ground-a', 'buoy': 'a', 'jetty': 'b', 'reeds': 'a'},
    'silver-run': {'backdrop': 'b', 'ground': 'silver-ground-a', 'bleacher': 'a', 'board': 'a', 'hurdle': 'b'},
    'silver-swim': {'backdrop': 'b', 'ground': 'a', 'lifeguard': 'a', 'lounger': 'a', 'umbrella': 'b'},
    'gold-bike': {'backdrop': 'a', 'ground': 'b', 'barrier': 'a', 'cypress': 'a', 'rock': 'a'},
    'gold-swim': {'backdrop': 'b', 'ground': 'silver-swim-ground-a', 'block': 'a', 'boards': 'b', 'clock': 'b'},
    'platinum-run': {'backdrop': 'a', 'ground': 'b', 'bench': 'a', 'gate': 'a', 'mat': 'a'},
    'platinum-swim': {'backdrop': 'b', 'ground': 'b', 'block': 'a', 'chair': 'b', 'reel': 'b'},
    'diamond-bike': {'backdrop': 'b', 'ground': 'a', 'camper': 'a', 'fans': 'b', 'flags': 'a'},
    'diamond-swim': {'backdrop': 'b', 'ground': 'platinum-swim-ground-b', 'camera': 'b', 'podium': 'b', 'stand': 'b'},
    'champion-bike': {'backdrop': 'a', 'ground': 'a', 'barrier': 'b', 'lamp': 'b', 'tree': 'b'},
    'champion-swim': {'backdrop': 'a', 'ground': 'a', 'fans': 'a', 'flame': 'b', 'spotlight': 'a'},
}

def key(im):
    import importlib.util
    spec = importlib.util.spec_from_file_location('cm', os.path.join(os.path.dirname(__file__), 'cut-maps-key.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m.key(im)

only = sys.argv[1:]
for tier, pick in PICK.items():
    if only and tier not in only: continue
    src = lambda piece: os.path.join(SRC, (pick[piece] if len(pick[piece]) > 1 else f'{tier}-{piece}-{pick[piece]}') + '.jpg')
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
