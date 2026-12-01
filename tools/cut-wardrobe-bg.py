"""cut-wardrobe-bg.py: the wardrobe's painted rooms (round3 backgrounds, 2 Dec 2026) into icons/wardrobe/.

    python tools/cut-wardrobe-bg.py

  bg-wardrobe-locker.jpg   -> icons/wardrobe/bg-locker.webp    behind the wardrobe's 3D stage
  bg-wardrobe-dressing.jpg -> icons/wardrobe/bg-dressing.webp  behind the kit shop's try-on
Build-time only (Pillow).
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots\UI\round3\backgrounds'
OUT = os.path.join(ROOT, 'icons', 'wardrobe')

for src, name in [('bg-wardrobe-locker', 'bg-locker'), ('bg-wardrobe-dressing', 'bg-dressing')]:
    im = Image.open(os.path.join(SRC, src + '.jpg')).convert('RGB')
    k = 900 / im.width
    im = im.resize((900, round(im.height * k)), Image.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, name + '.webp')
    im.save(dst, quality=80, method=6)
    print(name, im.size, os.path.getsize(dst) // 1024, 'KB')
