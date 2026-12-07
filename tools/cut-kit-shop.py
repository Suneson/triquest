"""cut-kit-shop.py: the kit shop's art into icons/kit/ (js/app/kit-shop-view.js).

    python tools/cut-kit-shop.py

  ui/<name>.webp   the sign, and per section its shelf, banner and card plate (kit-shop-dividers.csv:
                   MOSKE APP/Characters/Photos/Robots/Robots/UI/kit-shop/*.jpg), cut off the green.
  <id>.webp        each outfit's picture: its mannequin (kit-shop-mannequins.csv, Outfits/shop/<id>.jpg,
                   cut off the green) when it has been made, else its 3D still (tools/outfit-stills.html,
                   Outfits/stills/<id>.png). Rerun when more mannequins arrive.
The green cut is tools/cut-race-ui.py's. Build-time only (Pillow, numpy).
"""
import glob, importlib.util, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots'
OUT = os.path.join(ROOT, 'icons', 'kit')
PIC = 420   # an outfit's picture, tall side (drawn up to about 170 px)



def cut(path, name):
    """cut-race-ui.py's cut, keyed harder: this batch's screen is a deeper green (about 1,177,68), which
    the race cut left a fifth opaque."""
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    a = 1 - np.clip((g - np.maximum(r, b) - 28) / 50, 0, 1)
    g2 = np.minimum(g, np.maximum(r, b) + 6)
    im = Image.fromarray(np.dstack([r, g2, b, a * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    im = im.crop(Image.fromarray((a > 0.1).astype(np.uint8) * 255).getbbox())
    n = race.SIZE.get(name, race.DEFAULT)
    k = n / max(im.size)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    os.makedirs(race.OUT, exist_ok=True)
    dst = os.path.join(race.OUT, f'{name}.webp')
    im.save(dst, quality=86, method=4)
    return dst, im.size


spec = importlib.util.spec_from_file_location('race', os.path.join(ROOT, 'tools', 'cut-race-ui.py'))
race = importlib.util.module_from_spec(spec); spec.loader.exec_module(race)


def ui():
    race.OUT = os.path.join(OUT, 'ui')
    race.SIZE.update({'sign': 1000, **{f'shelf-{s}': 1000 for s in ('cycling', 'running', 'gym', 'swimming', 'casual')},
                      **{f'banner-{s}': 800 for s in ('cycling', 'running', 'gym', 'swimming', 'casual')}})
    race.DEFAULT = 480   # the card plates
    for f in sorted(glob.glob(os.path.join(ART, 'UI', 'kit-shop', '*.jpg'))):
        name = os.path.splitext(os.path.basename(f))[0]
        dst, size = cut(f, name)
        print(f'ui/{name:16} {size[0]}x{size[1]} {os.path.getsize(dst) // 1024} KB')


def outfits():
    race.OUT = OUT
    race.DEFAULT = PIC
    made = {os.path.splitext(os.path.basename(f))[0]: f for f in glob.glob(os.path.join(ART, 'Outfits', 'shop', '*.jpg'))}
    made.pop('mannequin', None); made.pop('mannequin-female', None)
    n = {'mannequin': 0, 'still': 0}
    for f in sorted(glob.glob(os.path.join(ART, 'Outfits', 'stills', '*.png'))):
        oid = os.path.splitext(os.path.basename(f))[0]
        if oid in made:
            cut(made[oid], oid); n['mannequin'] += 1; continue
        im = Image.open(f).convert('RGBA')
        im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox())
        k = PIC / max(im.size)
        if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        os.makedirs(OUT, exist_ok=True)
        im.save(os.path.join(OUT, f'{oid}.webp'), quality=86, method=4)
        n['still'] += 1
    # the ones with no 3D still of their own (ui-and-statue.csv: the earned kits and the boss sets)
    for oid in sorted(set(made) - {os.path.splitext(os.path.basename(f))[0] for f in glob.glob(os.path.join(ART, 'Outfits', 'stills', '*.png'))}):
        cut(made[oid], oid); n['mannequin'] += 1
    print(f"outfits: {n['mannequin']} mannequins, {n['still']} 3D stills")


if __name__ == '__main__':
    if 'outfits' not in sys.argv: ui()
    outfits()
