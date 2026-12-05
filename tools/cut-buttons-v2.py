"""cut-buttons-v2.py: the calm button set (PromptQueue Prompts/ui-buttons-v2.csv, 4 Dec 2026) into the app.

    python tools/cut-buttons-v2.py

  MOSKE APP/Characters/Photos/Robots/Robots/UI/buttons-v2/<name>.jpg into icons/UI/buttons/<name>.webp:
    btn-primary (blue), btn-confirm (green), btn-secondary (cream), btn-dark (navy), btn-danger (red),
    btn-pass (navy with the thin warm rim, buying the pass), bar-bottom (the plain navy foot bar).
  Each is keyed off its green, cropped tight and printed with its size: css/buttons.css slices them
  (border-image), so the round ends keep their shape at any width.
Build-time only (Pillow, numpy).
"""
import os, glob, importlib.util
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots\UI\buttons-v2'
OUT = os.path.join(ROOT, 'icons', 'UI', 'buttons')

# the battle pass cutter's key: only the green joined to the edge goes, so the green button keeps its colour
spec = importlib.util.spec_from_file_location('bp', os.path.join(ROOT, 'tools', 'cut-battle-pass.py'))
bp = importlib.util.module_from_spec(spec); spec.loader.exec_module(bp)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(SRC, '*.jpg'))):
        name = os.path.splitext(os.path.basename(f))[0]
        im = bp.tight(bp.key_outside(Image.open(f)))
        im = bp.fit(im, 1100 if name.startswith('bar') else 480)
        dst = os.path.join(OUT, f'{name}.webp')
        im.save(dst, quality=90, method=6)
        print(f'{name} {im.width}x{im.height} {os.path.getsize(dst) // 1024} KB')
