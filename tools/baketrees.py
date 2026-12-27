#!/usr/bin/env python3
"""The pictures of trees, bushes, stands, reeds and rock for src/around.js and src/trees.js: grown and drawn by tools/baketrees.c, packed here.
   python3 tools/baketrees.py [art/trees-1.webp] [quality]        (half a minute; also shots/trees.png, to look at)
Four grey pictures, each 1920 x 384 (ten pictures of 192 x 384 side by side, the bushes, stands and rocks two one above the other), laid two by two:
light and dark | how much is there / the way each leaf looks: right | up (0.5 is straight at the eye). A changed picture needs a new name (ART in src/shell.js, SHEET in src/around.js)."""
import os, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here); work = os.path.join(root, 'shots'); os.makedirs(work, exist_ok=True)
args = [a for a in sys.argv[1:] if a[0] != '-']; out = args[0] if args else os.path.join(root, 'art/trees-1.webp'); quality = int(args[1]) if len(args) > 1 else 74
exe, raw = os.path.join(work, 'baketrees'), os.path.join(work, 'trees.bin')
if '--packed' not in sys.argv:
    subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-o', exe, os.path.join(here, 'baketrees.c'), '-lm'], check=True); subprocess.run([exe, raw], check=True)
W, H, ONE = 1920, 384, 192
d = np.fromfile(raw, np.float32).reshape(H, W, 4); light, cover, nx, ny = (d[..., k].copy() for k in range(4))
# what a leaf is carried out past its edge, picture by picture, or the smaller copies would be rimmed with black and with the wrong side's light
def spread(p, a):
    q, w = p * a, a.copy(); done = p.copy(); left = a < 0.02
    for r in (1, 2, 4, 8, 16, 40):
        k = np.exp(-0.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum()
        one = lambda v: np.convolve(v, k)[3 * r:3 * r + len(v)]; blur = lambda m: np.apply_along_axis(one, 0, np.apply_along_axis(one, 1, m))
        b, c = blur(q), blur(w); ok = left & (c > 0.004); done[ok] = b[ok] / c[ok]; left &= ~ok
    done[left] = (p * a).sum() / max(a.sum(), 1e-6); return done
for k in range(10):
    for rows in ([slice(0, 192), slice(192, H)] if k in (3, 6, 7, 8, 9) else [slice(0, H)]):
        s = (rows, slice(k * ONE, (k + 1) * ONE)); a = cover[s]
        for p in (light, nx, ny): p[s] = spread(p[s], a)
planes = [light, cover, nx * 0.5 + 0.5, ny * 0.5 + 0.5]; q = [np.clip(p * 255 + 0.5, 0, 255).astype(np.uint8) for p in planes]
Image.fromarray(np.vstack([np.hstack(q[:2]), np.hstack(q[2:])])).save(out, quality=quality, method=6)          # (row 0 of each is the foot of the trees, as the graphics chip counts)
a = cover[::-1, :, None]; look = np.stack([light[::-1] * 255] * 3, -1) * a + np.array([120, 150, 200]) * (1 - a); Image.fromarray(np.clip(look, 0, 255).astype(np.uint8)).save(os.path.join(work, 'trees.png'))
print(out, os.path.getsize(out), 'bytes')
