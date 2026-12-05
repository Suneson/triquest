"""cut-siege-cards.py: the tactic cards (PromptQueue Prompts/siege-cards.csv, 5 Dec 2026) into the app.

    python tools/cut-siege-cards.py

  MOSKE APP/Characters/Photos/Robots/Robots/UI/cards/<name>.jpg into icons/siege/cards/<name>.webp:
    card-<id>      the 13 card pictures, full bleed, 300 wide (the frame is drawn over them)
    card-frame, card-back, card-slot, btn-move, btn-hit, drop, drop-bar: keyed off their green, cropped tight.
Build-time only (Pillow, numpy).
"""
import os, glob, importlib.util
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots\UI\cards'
OUT = os.path.join(ROOT, 'icons', 'siege', 'cards')
spec = importlib.util.spec_from_file_location('bp', os.path.join(ROOT, 'tools', 'cut-battle-pass.py'))
bp = importlib.util.module_from_spec(spec); spec.loader.exec_module(bp)
UI = {'card-frame': 360, 'card-back': 300, 'card-slot': 300, 'btn-move': 200, 'btn-hit': 200, 'drop': 160, 'drop-bar': 900}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(SRC, '*.jpg'))):
        name = os.path.splitext(os.path.basename(f))[0]
        if name in UI:
            im = bp.tight(bp.key_outside(Image.open(f)) if name != 'card-frame' else bp.key(Image.open(f)))
            im = bp.fit(im, UI[name])
        else:
            im = Image.open(f).convert('RGB'); im.thumbnail((300, 400))
        dst = os.path.join(OUT, f'{name}.webp')
        im.save(dst, quality=86, method=6)
        print(f'{name} {im.width}x{im.height} {os.path.getsize(dst) // 1024} KB')
