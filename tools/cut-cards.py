"""The club race's cards (bluff-view.js cardArt): MOSKE APP/Art 9 Dec/out/cards{1,2} -> icons/UI/bluff/cards, 3:4, 360x480.
PICK: which of the two paintings each card uses."""
import os, sys
from PIL import Image
SRC = os.path.join(os.path.dirname(__file__), '..', '..', 'MOSKE APP', 'Art 9 Dec', 'out')
OUT = os.path.join(os.path.dirname(__file__), '..', 'icons', 'UI', 'bluff', 'cards')
NAME = {'banana': 'banana', 'gel': 'gel', 'fog-bomb': 'fog', 'flare': 'flare', 'poker-face': 'poker', 'training-buddy': 'buddy', 'rally-horn': 'horn',
        'sealed-envelope': 'envelope', 'rival-mark': 'mark', 'recall': 'recall', 'lantern': 'lantern', 'snow-plough': 'snow-plough', 'rope': 'rope'}
PICK = {k: 1 for k in NAME}
PICK.update({'gel': 2, 'flare': 2, 'poker-face': 2, 'rally-horn': 2, 'rival-mark': 2, 'recall': 2})
os.makedirs(OUT, exist_ok=True)
for src, name in NAME.items():
    im = Image.open(os.path.join(SRC, f'cards{PICK[src]}', f'{src}.jpg')).convert('RGB')
    w, h = im.size; th = round(w * 4 / 3)
    if th <= h: im = im.crop((0, (h - th) // 2, w, (h - th) // 2 + th))
    else: tw = round(h * 3 / 4); im = im.crop(((w - tw) // 2, 0, (w - tw) // 2 + tw, h))
    im.resize((360, 480), Image.LANCZOS).save(os.path.join(OUT, f'{name}.webp'), quality=86)
print('cards', len(NAME))
