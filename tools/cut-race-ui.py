"""cut-race-ui.py: the stadium race's UI art (stadium-race.csv, ui-round3.csv 'stadium') cut off its green
screen into icons/UI/race/<name>.webp, cropped to the object and sized for a phone.

    python tools/cut-race-ui.py [name ...]   (only those, else all)

Reads MOSKE APP/Characters/Photos/Robots/Robots/UI/{stadium-race/*,round3/stadium}/<name>.jpg.
Build-time only (Pillow, numpy).
"""
import glob, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots\UI'
OUT = os.path.join(ROOT, 'icons', 'UI', 'race')

# the longest side each is drawn at, in px (about 2.5x its size on screen)
SIZE = {
    'gate-left': 1400, 'gate-right': 1400, 'curtain-left': 1400, 'curtain-right': 1400, 'curtain-pelmet': 1100,
    'gate-door': 1400, 'gate-crest': 600,   # stadium-gates.csv (1 Dec): the door with no logo, and its crest
    'gate-dust': 900, 'confetti-burst': 700, 'result-panel': 900, 'contributor-row': 900, 'podium': 800,
    'hud-lap-board': 760, 'km-gate': 700, 'finish-arch': 700, 'runner-card': 600, 'banner-win': 800,
    'banner-lose': 800, 'race-trophy': 420, 'boost-trail': 420, 'halfway-flag': 300, 'top-crown': 160,
}
DEFAULT = 200   # the round icons and buttons


def cut(path, name):
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # how green a pixel is beyond its other two colours: the screen is about 255, the object near 0
    greenness = g - np.maximum(r, b)
    a = 1 - np.clip((greenness - 40) / 90, 0, 1)
    # the green the screen left on the edges: no more green than the larger of red and blue
    g2 = np.minimum(g, np.maximum(r, b) + 6)
    out = np.dstack([r, g2, b, a * 255]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(out, 'RGBA')
    box = Image.fromarray((a > 0.1).astype(np.uint8) * 255).getbbox()
    im = im.crop(box)
    n = SIZE.get(name, DEFAULT)
    k = n / max(im.size)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, f'{name}.webp')
    im.save(dst, quality=88, method=6)
    return dst, im.size


if __name__ == '__main__':
    files = glob.glob(os.path.join(SRC, 'stadium-race', '*', '*.jpg')) + glob.glob(os.path.join(SRC, 'round3', 'stadium', '*.jpg'))
    files += glob.glob(os.path.join(SRC, 'stadium-gates', '*.jpg'))
    if len(sys.argv) > 1: files = [f for f in files if os.path.splitext(os.path.basename(f))[0] in sys.argv[1:]]
    total = 0
    for f in sorted(files):
        name = os.path.splitext(os.path.basename(f))[0]
        dst, size = cut(f, name)
        total += os.path.getsize(dst)
        print(f'{name:16} {size[0]}x{size[1]} {os.path.getsize(dst) // 1024} KB')
    print(f'{len(files)} pictures, {total // 1024} KB')
