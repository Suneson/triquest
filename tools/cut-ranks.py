"""cut-ranks.py: the Ranked arena's art cut off its green screen into icons/UI/ranks/<name>.webp.

    python tools/cut-ranks.py

Reads the rank badges (ui-round3.csv 'ranks': MOSKE APP/Characters/Photos/Robots/Robots/UI/round3/ranks/rank-*.jpg)
and, once challenge-board.csv has run, its pieces (UI/challenges/*.jpg; the backgrounds bg-<rank> are full
pictures, kept whole). The cut is tools/cut-race-ui.py's. Build-time only (Pillow, numpy).
"""
import glob, importlib.util, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots\UI'
OUT = os.path.join(ROOT, 'icons', 'UI', 'ranks')

spec = importlib.util.spec_from_file_location('race', os.path.join(ROOT, 'tools', 'cut-race-ui.py'))
race = importlib.util.module_from_spec(spec); spec.loader.exec_module(race)
race.OUT = OUT
race.SIZE.update({'card': 900, 'coin-pot': 320, 'seal-accepted': 260, 'seal-won': 260})
race.DEFAULT = 240   # a badge is drawn up to about 96 px

if __name__ == '__main__':
    for f in sorted(glob.glob(os.path.join(SRC, 'round3', 'ranks', 'rank-*.jpg')) + glob.glob(os.path.join(SRC, 'challenges', '*.jpg'))):
        name = os.path.splitext(os.path.basename(f))[0]
        if name.startswith('bg-'):
            os.makedirs(OUT, exist_ok=True)
            im = Image.open(f).convert('RGB')
            if im.width > 900: im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
            dst = os.path.join(OUT, f'{name}.webp'); im.save(dst, quality=82, method=6); size = im.size
        else:
            dst, size = race.cut(f, name)
        print(f'{name:18} {size[0]}x{size[1]} {os.path.getsize(dst) // 1024} KB')
