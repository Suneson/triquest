"""cut-war-fort.py: the club's war fortress (war-fort.csv, the Warfront Arena take) cut off its green into
icons/Plot/fort-arena.webp, for the map's left pad (js/core/plot-art.js, js/app/island-view.js), and the Siege
and Club Wars backdrops (UI/siege-bg) into icons/siege/bg-*.webp.

    python tools/cut-war-fort.py

Same key as tools/cut-siege.py: only the green joined to the picture's edges goes, so nothing green on the
building is eaten. Build-time only (Pillow, numpy).
"""
import importlib.util, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROBOTS = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots'
spec = importlib.util.spec_from_file_location('cut_siege', os.path.join(ROOT, 'tools', 'cut-siege.py'))
cs = importlib.util.module_from_spec(spec); spec.loader.exec_module(cs)

if __name__ == '__main__':
    # the fortress: as wide on the map as the stadium's picture is drawn (1168 px)
    cs.OUT = os.path.join(ROOT, 'icons', 'Plot')
    cs.SIZE['fort-arena'] = 1168
    dst, size = cs.cut(os.path.join(ROBOTS, 'Base', 'war-fort', 'war-fort-arena.jpg'), 'fort-arena')
    print(dst, size, os.path.getsize(dst) // 1024, 'KB')
    # the backdrops: whole pictures, no key
    for n in ('bg-siege', 'bg-war'):
        im = Image.open(os.path.join(ROBOTS, 'UI', 'siege-bg', f'{n}.jpg')).convert('RGB')
        im.thumbnail((720, 1280))
        out = os.path.join(ROOT, 'icons', 'siege', f'{n}.webp')
        im.save(out, quality=80, method=4)
        print(out, im.size, os.path.getsize(out) // 1024, 'KB')
