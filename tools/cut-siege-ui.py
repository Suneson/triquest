"""cut-siege-ui.py: the game-screen UI art (siege-ui.csv, 1 Dec 2026) into the app.

    python tools/cut-siege-ui.py

  MOSKE APP/Characters/Photos/Robots/Robots/UI/siege-ui/<name>.jpg, cut off the green, into
    icons/Pixelart/NEW/UI/close-plate(-down).webp   the Close button every screen has (css/polish.css)
    icons/siege/ui/<name>.webp                      the footbar, the board's buttons, steps bar, panels
    icons/siege/lobby-<mode>.webp                   the lobby's two banners (no green: only resized)
Build-time only (Pillow, numpy).
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r'D:\00_CLAUDE\00_Mokse Sports APP\MOSKE APP\Characters\Photos\Robots\Robots\UI\siege-ui'
UI = os.path.join(ROOT, 'icons', 'siege', 'ui')
PLATE = os.path.join(ROOT, 'icons', 'Pixelart', 'NEW', 'UI')

# name: (where, longest side in px)
SIZES = {
    'close-plate': (PLATE, 480), 'close-plate-down': (PLATE, 480),
    'footbar': (UI, 1600), 'hud-panel': (UI, 1000), 'intro-panel': (UI, 1000),
    'back-button': (UI, 160), 'info-button': (UI, 160), 'steps-badge': (UI, 160),
    'steps-frame': (UI, 900), 'steps-segment': (UI, 96),
    'start-plate': (UI, 640), 'start-plate-down': (UI, 640),
}


def cut(path):
    """The kit shop's key (tools/cut-kit-shop.py): the screen goes clear, its green spill on the edges goes."""
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    a = 1 - np.clip((g - np.maximum(r, b) - 28) / 50, 0, 1)
    g2 = np.minimum(g, np.maximum(r, b) + 6)
    im = Image.fromarray(np.dstack([r, g2, b, a * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    return im.crop(Image.fromarray((a > 0.1).astype(np.uint8) * 255).getbbox())


def fit(im, n):
    k = n / max(im.size)
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS) if k < 1 else im


def main():
    os.makedirs(UI, exist_ok=True)
    for name, (where, n) in SIZES.items():
        im = fit(cut(os.path.join(SRC, f'{name}.jpg')), n)
        dst = os.path.join(where, f'{name}.webp')
        im.save(dst, quality=88, method=4)
        print(f'{name:18} {im.width}x{im.height} {os.path.getsize(dst) // 1024} KB')
        if name == 'steps-segment':   # lying down too, for a bar with few (wide) segments
            im.rotate(90, expand=True).save(os.path.join(where, 'steps-segment-h.webp'), quality=88, method=4)
    for mode in ('siege', 'war'):
        im = fit(Image.open(os.path.join(SRC, f'lobby-{mode}.jpg')).convert('RGB'), 900)
        dst = os.path.join(ROOT, 'icons', 'siege', f'lobby-{mode}.webp')
        im.save(dst, quality=82, method=4)
        print(f'lobby-{mode:12} {im.width}x{im.height} {os.path.getsize(dst) // 1024} KB')


if __name__ == '__main__':
    main()
