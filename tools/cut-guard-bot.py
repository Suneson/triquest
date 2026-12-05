"""cut-guard-bot.py: the Siege's guard bot, standing and broken (siege-specials.csv, siege-guard-broken.csv; 5 Dec 2026).

    python tools/cut-guard-bot.py

  MOSKE APP/Characters/Photos/Robots/Robots/UI/siege-props/guard-bot(-broken).jpg, off their flat grey, into
  icons/siege/guard-bot(-broken).webp, 360 px on the long side (drawn on a guard's hex, siege-view.js drawGuards).
The grey is keyed where it joins the picture's edge, so the bot's own light parts stay. Build-time only (Pillow, numpy).
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots\UI\siege-props'
OUT = os.path.join(ROOT, 'icons', 'siege')

def cut(path):
    im = Image.open(path).convert('RGB')
    rgb = np.asarray(im).astype(np.float32)
    key = np.median(np.concatenate([rgb[:6].reshape(-1, 3), rgb[:, :6].reshape(-1, 3), rgb[:, -6:].reshape(-1, 3)]), axis=0)
    dist = np.sqrt(((rgb - key) ** 2).sum(-1))
    near = Image.fromarray(np.where(dist < 26, 255, 0).astype(np.uint8)).copy()   # (a copy: floodfill can't write into numpy's memory)
    h, w = dist.shape
    for x, y in [(0, 0), (w - 1, 0), (w // 2, 0), (0, h // 2), (w - 1, h // 2), (0, h - 1), (w - 1, h - 1)]:
        if near.getpixel((x, y)) == 255: ImageDraw.floodfill(near, (x, y), 128)
    bg = np.asarray(near) == 128
    a = np.where(bg, 0, 255).astype(np.uint8)
    a = np.asarray(Image.fromarray(a).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2)))
    out = Image.fromarray(np.dstack([np.asarray(im), a]), 'RGBA')
    out = out.crop(Image.fromarray((a > 20).astype(np.uint8) * 255).getbbox())
    out.thumbnail((360, 360), Image.LANCZOS)
    return out

if __name__ == '__main__':
    for name in ['guard-bot', 'guard-bot-broken']:
        im = cut(os.path.join(SRC, f'{name}.jpg'))
        dst = os.path.join(OUT, f'{name}.webp')
        im.save(dst, quality=86, method=6)
        print(name, im.size, os.path.getsize(dst) // 1024, 'KB')
