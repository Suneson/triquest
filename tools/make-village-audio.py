"""make-village-audio.py: the village's music loop, and the base's quiet move and turn sounds.

    python tools/make-village-audio.py            the two sounds (synthesised here, no source files)
    python tools/make-village-audio.py <song>     also audio/base/village-theme.mp3 from a song file

The song is cut to 75-125 s between the two moments that sound most alike, so the jump back lands on the same place
in the music, then crossfaded over it. js/app/village-music.js plays it. Needs: pip install miniaudio lameenc
"""
import os, sys
import numpy as np
from importlib import import_module

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
gs = import_module('make-gel-sounds')
SR = gs.SR
OUT = os.path.join(HERE, '..', 'audio', 'base')


def tap(f0, f1, secs, decay, attack=0.004):
    """A soft round tap: one sine gliding f0 -> f1, a quiet octave over it, no noise and nothing bright."""
    n = int(SR * secs); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.018)
    ph = 2 * np.pi * np.cumsum(f) / SR
    a = (np.sin(ph) + 0.12 * np.sin(2 * ph) * np.exp(-t / 0.015)) * np.exp(-t / decay)
    k = int(SR * attack); a[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2
    e = int(SR * 0.012); a[-e:] *= np.linspace(1, 0, e)
    return a


def sounds():
    step = tap(300, 235, 0.11, 0.022)
    turn = np.zeros(int(SR * 0.26))
    for at, f, g in ((0, 215, 0.6), (0.075, 285, 1.0)):
        s = tap(f * 1.15, f, 0.17, 0.035, 0.006) * g; i = int(SR * at); turn[i:i + len(s)] += s
    for name, a in (('item-step', step), ('item-turn', turn)):
        gs.save_mp3(a / np.abs(a).max() * 0.7, os.path.join(OUT, f'{name}.mp3'))


def song(src):
    import miniaudio
    d = miniaudio.decode_file(src, nchannels=2, sample_rate=SR)
    a = np.frombuffer(d.samples, np.int16).astype(np.float32).reshape(-1, 2) / 32768
    mono = a.mean(axis=1)
    hop = 1024; win = np.hanning(4096)
    S = np.array([np.abs(np.fft.rfft(mono[i:i + 4096] * win))[8:372] for i in range(0, len(mono) - 4096, hop)])
    S = np.log1p(S[:, :S.shape[1] // 4 * 4].reshape(len(S), -1, 4).mean(axis=2) * 4)
    S -= S.mean(axis=0); S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-9
    fr = SR / hop; W = int(4 * fr)
    best = (-9, 0, 0)
    for lag in range(int(75 * fr), min(int(125 * fr), len(S) - W - int(12 * fr))):
        c = np.convolve((S[:-lag] * S[lag:]).sum(axis=1), np.ones(W) / W, 'valid')
        lo, hi = int(2 * fr), len(c) - int(8 * fr)   # not the intro's first moment, not the ending
        if hi <= lo: continue
        i = lo + int(np.argmax(c[lo:hi]))
        if c[i] > best[0]: best = (float(c[i]), i, lag)
    sim, i, lag = best
    s, n = (i + W // 2) * hop, lag * hop
    # line the two waveforms up to the sample
    m = SR // 2; ref = mono[s:s + m]
    r = range(-hop, hop + 1, 4)
    n += max(r, key=lambda k: float(ref @ mono[s + n + k:s + n + k + m]))
    x = int(SR * 0.4); t = np.linspace(0, np.pi / 2, x)[:, None]
    out = a[s:s + n].copy()
    out[:x] = a[s:s + x] * np.sin(t) ** 2 + a[s + n:s + n + x] * np.cos(t) ** 2
    out *= 10 ** (-19 / 20) / np.sqrt((out ** 2).mean())
    pk = np.abs(out).max()
    if pk > 0.9: out = np.tanh(out / 0.9) * 0.9
    db, _ = gs.env_db(out.mean(axis=1), 5)
    print(f'loop {s / SR:.1f}s + {n / SR:.1f}s, likeness {sim:.2f}; level every 5 s:', np.round(db).astype(int).tolist())
    p = int(SR * gs.PAD)
    out = np.concatenate([out[-p:], out, out[:p]])
    gs.save_mp3(out.reshape(-1), os.path.join(OUT, 'village-theme.mp3'), channels=2, kbps=96)


if __name__ == '__main__':
    sounds()
    if len(sys.argv) > 1: song(sys.argv[1])
