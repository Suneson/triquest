"""cut-currency.py: the currency icons (currency.csv, 2 Dec 2026) cut off their green screen into
icons/UI/currency/<name>.webp. The medal is the premium currency (the user's pick, 2 Dec); the PB token is earned
for personal bests (js/core/pb-tokens.js).

    python tools/cut-currency.py [name ...]

Reads MOSKE APP/Characters/Photos/Robots/Robots/UI/currency/<name>.jpg; keys like cut-notify-ui.py.
"""
import glob, importlib.util, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('notify', os.path.join(HERE, 'cut-notify-ui.py'))
notify = importlib.util.module_from_spec(spec); spec.loader.exec_module(notify)
notify.race.OUT = os.path.join(os.path.dirname(HERE), 'icons', 'UI', 'currency')
notify.race.SIZE.update({'medal': 256, 'pb-token': 256})

KEEP = ['medal', 'pb-token']

if __name__ == '__main__':
    names = sys.argv[1:] or KEEP
    for n in names:
        print(*notify.cut(os.path.join(notify.race.SRC, 'currency', f'{n}.jpg'), n))
