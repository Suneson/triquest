"""cutout-singles.py: cut one-facing repaints (<item>-lv<n>-<a|b|c|d>.jpg, one object on green) into
icons/Items/<same name>.webp, keyed as cutout-green.py does, painted shadow kept. Used for the 9 Dec
re-angled repaints (MOSKE APP/Art 9 Dec/out/items), which were painted from the 3D renders one side at a time.

    python tools/render-items/cutout-singles.py "<folder>" [name,name ...]
"""
import importlib.util, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('cg', os.path.join(HERE, 'cutout-green.py'))
cg = importlib.util.module_from_spec(spec); spec.loader.exec_module(cg)

folder = sys.argv[1]
only = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
for f in sorted(os.listdir(folder)):
    name, ext = os.path.splitext(f)
    if ext.lower() not in ('.jpg', '.jpeg', '.png') or (only and name not in only): continue
    im = Image.open(os.path.join(folder, f)).convert('RGB')
    rgb = np.asarray(im.resize((1024, round(im.height * 1024 / im.width)), Image.LANCZOS))
    obj, core, dark = cg.key(rgb)
    cg.one(rgb, obj, core, dark).save(os.path.join(cg.OUT, f'{name}.webp'), quality=88, method=6)
    print(name)
