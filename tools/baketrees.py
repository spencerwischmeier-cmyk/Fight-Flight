#!/usr/bin/env python3
"""The pictures of trees, bushes, stands, reeds and rock for src/around.js, src/trees.js and the towns: photographs (tools/land/trees/) and, for what there is no photograph of
(a boulder, reeds, a sheep, bramble, a log), what tools/baketrees.c grows and draws; laid out and packed here.
   python3 tools/baketrees.py [art/trees-4.webp] [quality]        (half a minute; also shots/trees.png, to look at; --packed: do not grow them again;
--stands=art/old.webp: only the stands, 8, 10 and 11, are made; the rest is taken as it is out of an earlier sheet, in some seconds)
One picture without an alpha channel, 2304 x 768 (a browser throws away the colour of what is clear, and the smaller copies would get a dark rim): above, the colours of twelve pictures of 192 x 384 side by
side (the low ones two, one above the other), every one brought to the same mean brightness (0.10; how light a kind is stands in LEAVES, around.js) and written as a square root; below, how much is there.
Row 0 is the foot of the trees, as the graphics chip counts. A changed picture needs a new name (ART in src/shell.js, SHEET in src/around.js)."""
import os, subprocess, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here); work = os.path.join(root, 'shots'); os.makedirs(work, exist_ok=True); photos = os.path.join(here, 'land/trees')
args = [a for a in sys.argv[1:] if a[0] != '-']; out = args[0] if args else os.path.join(root, 'art/trees-4.webp'); quality = int(args[1]) if len(args) > 1 else 80
exe, raw = os.path.join(work, 'baketrees'), os.path.join(work, 'trees.bin')
old = next((a.split('=')[1] for a in sys.argv if a.startswith('--stands=')), None)
if '--packed' not in sys.argv and not old:
    subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-o', exe, os.path.join(here, 'baketrees.c'), '-lm'], check=True); subprocess.run([exe, raw], check=True)
W, H, ONE, LOW = 2304, 384, 192, 186; LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)
grown = np.fromfile(raw, np.float32).reshape(H, 1920, 4) if not old else None          # (light, cover, ...; row 0 the foot)
colour, cover = np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32)
def shrink(a, w, h):          # (each number by itself, as floats: the picture's own way of making things smaller)
    return np.stack([np.asarray(Image.fromarray(a[..., k]).resize((w, h), Image.LANCZOS)) for k in range(a.shape[2])], -1)
def torn(a, wide):          # a stand is cut where the photograph ended: its sides broken up, or a wood is a row of cards
    h, w = a.shape; rnd = np.random.default_rng(5); y = np.arange(h)
    for side in (0, 1):
        edge = sum(rnd.uniform(0.3, 1) * np.sin(y / h * f * 6.28 + rnd.uniform(0, 6.28)) / k for k, f in enumerate((1.3, 3.1, 7.7, 17, 39), 1)); edge = wide * (0.55 + 0.45 * np.clip(edge, -1, 1)); x = np.arange(w)[None]; x = x if side == 0 else w - 1 - x
        a *= np.clip((x - edge[:, None]) / 3 + 0.5, 0, 1)
    return a
def bitten(a, seed=3, deep=0.30):          # a crown as round as a ball is known again on every hill: bites out of its rim, ragged as leaves are
    h, w = a.shape; rnd = np.random.default_rng(seed); y, x = np.mgrid[0:h, 0:w]; dx, dy = (x / w - 0.5) / 0.5, (y / h - 0.60) / 0.42; r, t = np.hypot(dx, dy), np.arctan2(dy, dx)
    rim = 1 - deep * np.clip(sum(rnd.uniform(0.4, 1) * np.sin(f * t + rnd.uniform(0, 6.28)) / k for k, f in enumerate((2, 3, 5, 8, 13), 1)) * 0.5 + 0.35, 0, 1)
    leaf = np.asarray(Image.fromarray(rnd.uniform(-1, 1, (h // 7, w // 7)).astype(np.float32)).resize((w, h), Image.BICUBIC)); keep = np.clip((rim + 0.07 * leaf - r) * 40 + 0.5, 0, 1); return a * np.where((dy < -0.30) & (np.abs(dx) < 0.16), 1, keep)          # (not out of the trunk)
def lay(k, row, high, rgb, a, dull=0.0):
    m = a > 0.5; mean = (rgb @ LUM)[m].mean(); c = rgb * (0.10 / mean); c = c + (((c @ LUM)[..., None]) - c) * dull; s = (slice(row, row + high), slice(k * ONE, (k + 1) * ONE)); a = a.copy(); a[:, :3] = a[:, -3:] = 0; colour[s], cover[s] = c, a
    print(f'picture {k} at {row}: covers {m.mean():.2f}, brightness {mean:.3f}, colour {(rgb[m].mean(0) / mean).round(2)}')
def photo(name, k, row=0, high=H, box=None, flip=False, dull=0.0, tear=0, bites=False):
    im = np.asarray(Image.open(os.path.join(photos, name + '.webp')).convert('RGBA')).astype(np.float32) / 255; a = im[..., 3]; ys, xs = np.where(a > 0.3); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    if box: b = (int(b[0] + (b[2] - b[0]) * box[0]), int(b[1] + (b[3] - b[1]) * box[1]), int(b[0] + (b[2] - b[0]) * box[2]), int(b[1] + (b[3] - b[1]) * box[3]))
    im = im[b[1]:b[3], b[0]:b[2]]; im = im[::-1, ::-1 if flip else 1]; a = im[..., 3].copy()
    if tear: a = torn(a, tear * a.shape[1])
    if bites: a = bitten(a)
    q = np.dstack([np.power(im[..., :3], 2.2) * a[..., None], a]).astype(np.float32); s = shrink(q, ONE - 6, high - 4); q = np.zeros((high, ONE, 4), np.float32); q[:high - 4, 3:-3] = s; a = np.clip(q[..., 3], 0, 1); lay(k, row, high, np.clip(q[..., :3], 0, None) / np.maximum(a, 0.02)[..., None], a, dull)
def drawn(k, row, high):
    g = grown[row:row + high, k * ONE:(k + 1) * ONE]; l = np.power(g[..., 0], 1.6); lay(k, row, high, np.repeat(l[..., None], 3, 2), g[..., 1])
UP = H // 2 + 3
if old:
    o = np.asarray(Image.open(old).convert('RGB')).astype(np.float32) / 255; keep = o.shape[1] // ONE * ONE; colour[:, :keep], cover[:, :keep] = o[:H, :keep] ** 2, o[H:, :keep, 1]
else:
    photo('tree-fir', 0, dull=0.12); photo('tree-pine', 1, dull=0.38); photo('tree-oak', 2, dull=0.30, bites=True); photo('tree-birch', 4, dull=0.30); photo('tree-thorn', 5, dull=0.20)          # (dull: how much of its colour is taken out: photographs of leaves close to are greener than a hillside of them)
    photo('bush-gorse', 3, 0, 192, dull=0.18); drawn(3, UP, LOW); drawn(6, 0, 192); drawn(6, UP, LOW); drawn(7, 0, 192); drawn(7, UP, LOW)
from bakestands import clump          # (the stands of the far ring: 8 and 10 below firs, 8 and 10 above leaf trees; 11, below and above, the same two with ground between the trees, for the rim of a wood)
for k, row, leaf, seed, loose in ((8, 0, False, 11, 0), (8, 192, True, 4, 0), (10, 0, False, 3, 0), (10, 192, True, 12, 0), (11, 0, False, 21, 1), (11, 192, True, 22, 1)):
    q = clump(leaf, seed, loose=loose)[::-1]; a = np.clip(q[..., 3], 0, 1); lay(k, row, 192, np.clip(q[..., :3], 0, None) / np.maximum(a, 0.02)[..., None], a)
if not old: photo('outcrop', 9, 0, 188); photo('outcrop', 9, H // 2 + 2, LOW, box=(0.45, 0.25, 1, 1), flip=True, tear=0.05)
# what a leaf is carried out past its edge, picture by picture, or the smaller copies would be rimmed with what is not there
def spread(p, a):
    q, w, done, left = p * a, a.copy(), p.copy(), a < 0.25
    for r in (1, 2, 4, 8, 16, 40):
        k = np.exp(-0.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum(); one = lambda v: np.convolve(v, k)[3 * r:3 * r + len(v)]; blur = lambda m: np.apply_along_axis(one, 0, np.apply_along_axis(one, 1, m))
        b, c = blur(q), blur(w); ok = left & (c > 0.01); done[ok] = b[ok] / c[ok]; left &= ~ok
    done[left] = (p * a).sum() / max(a.sum(), 1e-6); return done
for k in range(12) if not old else (8, 10, 11):
    for rows in ([slice(0, 192), slice(192, H)] if k in (3, 6, 7, 8, 9, 10, 11) else [slice(0, H)]):
        s = (rows, slice(k * ONE, (k + 1) * ONE)); a = cover[s].copy()
        for c in range(3): colour[s + (c,)] = spread(colour[s + (c,)], a)
byte = lambda p: np.clip(p * 255 + 0.5, 0, 255).astype(np.uint8)
Image.fromarray(np.vstack([byte(np.sqrt(np.clip(colour, 0, 1))), np.repeat(byte(cover)[..., None], 3, 2)])).save(out, quality=quality, method=6)
a = cover[::-1, :, None]; look = byte(np.power(np.clip(colour, 0, 1), 1 / 2.2)[::-1]) * a + np.array([120, 150, 200]) * (1 - a); Image.fromarray(np.clip(look, 0, 255).astype(np.uint8)).save(os.path.join(work, 'trees.png'))
print(out, os.path.getsize(out), 'bytes')
