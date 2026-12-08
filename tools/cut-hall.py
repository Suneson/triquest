"""cut-hall.py: the club room's hall, the whole building round its floor, as map tiles.

    python tools/cut-hall.py <hall png> <skin>

The picture is painted over an exact drawing (MOSKE APP/Characters/Photos/Robots/Robots/CLAN/hall/refs/guide-4.png, tools/draw-hall.py, 36
floor tiles wide and 66 high; the 32 x 32 floor's back corner 23 down the middle), made sharp by tools/sharpen-map.py.
Writes icons/Hall/<skin>-<row>-<col>.webp with a small copy each, and the skin into js/core/hall-art.js. Every skin
shares the drawing, so one floor serves them all. Then: node tools/make-ktx.mjs
"""
import json, os, re, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
W, H, N = 3744, 6864, 1248    # 104 px a tile
src, skin = sys.argv[1:3]
im = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
os.makedirs('icons/Hall', exist_ok=True); tiles = []
for r, y in enumerate(range(0, H, N)):
    for c, x in enumerate(range(0, W, N)):
        t = im.crop((x, y, min(W, x + N), min(H, y + N))); n = f'icons/Hall/{skin}-{r}-{c}'
        t.save(n + '.webp', 'WEBP', quality=84, method=6); t.resize((max(1, t.width // 4), max(1, t.height // 4)), Image.LANCZOS).save(n + '-s.webp', 'WEBP', quality=80, method=6)
        tiles.append({'src': n + '.webp', 'small': n + '-s.webp', 'x': x, 'y': y, 'w': t.width, 'h': t.height})
p = 'js/core/hall-art.js'; skins = {}
if os.path.exists(p): skins = json.loads(re.search(r'skins: (\{.*\}),\n', open(p, encoding='utf8').read()).group(1))
skins[skin] = tiles
T = 104
open(p, 'w', encoding='utf8', newline='\n').write(f'''// hall-art.js: the club room's hall (the building round its floor) in map tiles, a set for each skin, and where the
// 32 x 32 floor lies in it, in px. Written by tools/cut-hall.py. Don't edit by hand.
export const HALL = {{
  w: {W}, h: {H}, back: [{18 * T}, {23 * T}], right: [{34 * T}, {31 * T}], left: [{2 * T}, {31 * T}], front: [{18 * T}, {39 * T}],
  skins: {json.dumps(skins)},
}};
''')
print(len(tiles), 'tiles')
