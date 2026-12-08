"""cut-bluff.py: the club race's pictures (bluff-race-1.csv and three sheets, 7 Dec) into icons/UI/bluff.

    python tools/cut-bluff.py
"""
import importlib.util, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('sv', os.path.join(HERE, 'cut-sprint-ville.py')); sv = importlib.util.module_from_spec(spec); spec.loader.exec_module(sv)
ART = os.path.join(sv.ART, 'bluff-race'); OUT = os.path.join(sv.ROOT, 'icons', 'UI', 'bluff')
os.makedirs(OUT, exist_ok=True)
src = lambda n: os.path.join(ART, n)


def save(im, name, size, square=False, q=86):
    im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()) if im.mode == 'RGBA' else im
    im.thumbnail((size, size), Image.LANCZOS)
    if square:
        c = Image.new('RGBA', (size, size)); c.paste(im, ((size - im.width) // 2, (size - im.height) // 2)); im = c
    im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6)


def clean(im, drop=None):
    """The biggest piece only; `drop(r, g, b)`: what's left of the screen's colour."""
    a = np.asarray(im).copy()
    if drop: a[..., 3][drop(*(a[..., i].astype(np.float32) for i in range(3)))] = 0
    lab, n = ndi.label(a[..., 3] > 60)
    a[..., 3][lab != 1 + np.argmax(ndi.sum(lab > 0, lab, range(1, n + 1)))] = 0
    return Image.fromarray(a, 'RGBA')


GREEN = lambda r, g, b: (g > r * 1.04) & (g > b * 1.15)
PINK = lambda r, g, b: (r > g * 1.35) & (b > g * 1.05)


def sheet(file, cols, names, size):
    im = sv.cut(src(file)); rows = len(names) // cols; w, h = im.width / cols, im.height / rows
    for i, n in enumerate(names):
        part = im.crop((round(i % cols * w), round(i // cols * h), round((i % cols + 1) * w), round((i // cols + 1) * h)))
        save(clean(part, GREEN if n == 'box-open' else None), n, size, True)


sheet('sheet-items.png', 3, ['banana', 'peel', 'box', 'box-open', 'baton', 'call', 'card-back', 'made', 'caught'], 192)
# one picture each from H3 (bluff-race-h3.csv); the two badges replace the sheet's
# (the part of its height to keep, from the top: the face is what you read in a small button)
for n, h in (('laugh', .74), ('doubt', .82), ('shh', .84), ('flex', .86), ('banana', .84), ('gg', .84)):
    im = clean(sv.cut(src(f'emote-{n}.jpg'))); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
    h = round(im.height * h); x = max(0, (im.width - h) // 2); save(im.crop((x, 0, im.width - x, h)), f'emote-{n}', 160, True)
for f, n in (('badge-caught', 'caught'), ('badge-made-clean', 'made')): save(clean(sv.cut(src(f + '.jpg'))), n, 192, True)
save(Image.open(src('lobby.jpg')).convert('RGB'), 'lobby', 1000, q=82)
save(Image.open(src('backdrop.jpg')).convert('RGB').crop((500, 250, 2900, 1344)), 'backdrop', 1100, q=80)
# the houses' feet were painted into a road: cut above it
for n, top, l, r, drop in (('house', .75, .26, .74, None), ('shop', .86, .19, .79, None), ('palm', 1, .3, .7, PINK)):
    im = sv.cut(src(f'prop-{n}.jpg'), top)
    save(clean(im.crop((round(im.width * l), 0, round(im.width * r), im.height)), drop), n, 420)

# the ground: the grass picture repeats every 1024 px; the road is two lanes, the line between them dashed
Image.open(src('tile-grass.jpg')).convert('RGB').crop((1024, 0, 2048, 1024)).resize((384, 384), Image.LANCZOS).save(os.path.join(OUT, 'grass.webp'), quality=80)
road = np.asarray(Image.open(src('tile-road.jpg')).convert('RGB').crop((0, 0, 1024, 1024)).resize((512, 512), Image.LANCZOS)).astype(np.float32)
road = (road - 178) * 1.6 + 178
road[:, :256] *= np.array([.36, .50, .80]); road[:, 256:] *= np.array([.82, .42, .42])
im = Image.fromarray(road.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
for x in (10, 490): d.rectangle((x, 0, x + 12, 512), fill=(245, 243, 236))
d.rectangle((250, 0, 262, 280), fill=(245, 243, 236))
im.save(os.path.join(OUT, 'road.webp'), quality=84)
# the pool (H3, 8 Dec), repeated mirrored
for n in ('water', 'deck'): Image.open(src(f'tile-{n}.jpg')).convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, n + '.webp'), quality=82)
print(len(os.listdir(OUT)), sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024, 'KB')
