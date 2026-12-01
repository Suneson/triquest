"""cut-notify-ui.py: the notification and text-box art (notify-ui.csv, 1 Dec 2026) cut off its green screen into
icons/UI/notify/<name>.webp, the same way as cut-race-ui.py.

    python tools/cut-notify-ui.py [name ...]

Reads MOSKE APP/Characters/Photos/Robots/Robots/UI/notify/<name>.jpg. Build-time only (Pillow, numpy).
"""
import glob, importlib.util, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('race', os.path.join(HERE, 'cut-race-ui.py'))
race = importlib.util.module_from_spec(spec); spec.loader.exec_module(race)
race.OUT = os.path.join(os.path.dirname(HERE), 'icons', 'UI', 'notify')
# the longest side each is drawn at, in px: panels are stretched by border-image, so they keep their corners sharp
race.SIZE.update({'toast-panel': 900, 'dialog-panel': 1000, 'alert-panel': 700, 'tooltip-bubble': 600,
                  'portrait-frame': 320, 'levelup-ribbon': 800, 'count-badge': 96, 'bell-button': 200})

import numpy as np
from PIL import Image


def cut(path, name):
    """Like race.cut, but measured against this picture's own green (these came back a darker green, ~#0BAA48)."""
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    greenness = g - np.maximum(r, b)
    edge = np.concatenate([greenness[:8].ravel(), greenness[-8:].ravel(), greenness[:, :8].ravel(), greenness[:, -8:].ravel()])
    bg = float(np.median(edge))                       # how green the screen is
    a = 1 - np.clip((greenness - bg * 0.3) / (bg * 0.45), 0, 1)
    g2 = np.minimum(g, np.maximum(r, b) + 6)
    im = Image.fromarray(np.dstack([r, g2, b, a * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    im = im.crop(Image.fromarray((a > 0.5).astype(np.uint8) * 255).getbbox())
    n = race.SIZE.get(name, race.DEFAULT); k = n / max(im.size)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    os.makedirs(race.OUT, exist_ok=True)
    dst = os.path.join(race.OUT, f'{name}.webp'); im.save(dst, quality=90, method=6)
    return dst, im.size


def split_dialog():
    """dialog-panel has a name tab on its top left. For a box of any size it comes apart: dialog-body (the panel,
    its left half the mirror of its right, so no tab) is stretched by border-image, dialog-tab sits behind the name."""
    src = os.path.join(race.OUT, 'dialog-panel.webp')
    if not os.path.exists(src): return
    a = np.asarray(Image.open(src).convert('RGBA')).copy()
    h, w = a.shape[:2]
    top = int(np.where(a[:, w * 7 // 10, 3] > 128)[0].min())            # the panel's own top edge, right of the tab
    body = a[max(0, top - 8):].copy()
    body[:, : w // 2] = body[:, ::-1][:, : w // 2]
    Image.fromarray(body).save(os.path.join(race.OUT, 'dialog-body.webp'), quality=90, method=6)
    xs = np.where(a[top // 2, :, 3] > 128)[0]
    tab = a[: top + 14, max(0, xs.min() - 12): xs.max() + 12]
    Image.fromarray(tab).save(os.path.join(race.OUT, 'dialog-tab.webp'), quality=90, method=6)
    print('dialog-body', body.shape[1], 'x', body.shape[0], ' dialog-tab', tab.shape[1], 'x', tab.shape[0])


if __name__ == '__main__':
    files = sorted(glob.glob(os.path.join(race.SRC, 'notify', '*.jpg')))
    if len(sys.argv) > 1: files = [f for f in files if os.path.splitext(os.path.basename(f))[0] in sys.argv[1:]]
    for f in files:
        name = os.path.splitext(os.path.basename(f))[0]
        dst, size = cut(f, name)
        print(f'{name:16} {size[0]}x{size[1]} {os.path.getsize(dst) // 1024} KB')
    split_dialog()
