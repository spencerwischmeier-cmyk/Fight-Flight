#!/usr/bin/env python3
"""The ground, the forest and the trees of the Charterlands (LAND, round 45). Each file is four greys two by two (src/picture-slices.js takes them apart into the four channels of one picture).
charter-ground.webp    barley (its rows run up the picture, 34 m across), stubble (30 m), plough (13 m), winter wheat (22 m)
charter-ground-2.webp  cobbles (11 m), a meadow (60 m), the floor of a wood (12 m), clumps (noise with a few sharp tufts, for whatever else)
charter-roof.webp      a closed autumn wood from straight above, 150 m across: red, green, blue (as the photograph has them), and how high it stands (dark: between the crowns)
charter-trees.webp     sixteen trees, four by four, each filling its square: red, green, blue, outline. Rows, from the first: from the side beech, maple, oak, birch; fir, poplar, wine-red beech, a bush of a hedge; and the same eight from above
python3 tools/bakecharter.py <ground folder> <trees8 folder> <folder of the islands' trees: tree-fir.png ...>"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
G, T, OLD = sys.argv[1:4]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
def F2(N): return np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None, :] ** 2
def blur(g, r):
    N = g.shape[0]; return np.fft.ifft2(np.fft.fft2(g) * np.exp(-2 * np.pi ** 2 * r * r * F2(N))).real.astype(np.float32)
def load(f, n): return np.asarray(Image.open(f).convert('RGB').resize((n, n), Image.LANCZOS)).astype(np.float32) / 255
def seam(a): return float(np.abs(a[0] - a[-1]).mean() + np.abs(a[:, 0] - a[:, -1]).mean()), float(np.abs(a[1] - a[0]).mean() + np.abs(a[:, 1] - a[:, 0]).mean())
def seamless(a, m=64):      # (N + m points in, N out: the last m run over into the first)
    N = a.shape[0] - m; b = a[:N, :N].copy(); w = np.linspace(0, 1, m, dtype=np.float32); w = w * w * (3 - 2 * w)
    b[:, :m] = a[:N, N:N + m] * (1 - w)[None, :, None] + b[:, :m] * w[None, :, None]; c = a[N:N + m, :N].copy(); c[:, :m] = a[N:N + m, N:N + m] * (1 - w)[None, :, None] + c[:, :m] * w[None, :, None]
    b[:m] = c * (1 - w)[:, None, None] + b[:m] * w[:, None, None]; return b
def tile(f, n):      # (what already goes on where it began is left alone)
    a = load(f, n); e, i = seam(a); print(os.path.basename(f), 'edge', round(e, 3), 'inside', round(i, 3)); return a if e < i * 1.7 else seamless(load(f, n + 64))
lum = lambda a: a @ np.array([0.30, 0.60, 0.10], np.float32)
def even(g, wide, spread): d = g - blur(g, wide); return np.clip(0.5 + d / max(d.std(), 1e-4) * spread, 0, 1)
def four(name, ch, q):
    a, b, c, d = ch; im = np.vstack([np.hstack([a, b]), np.hstack([c, d])]); p = os.path.join(root, name)
    Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8), 'L').convert('RGB').save(p, quality=q, method=6); print(name, im.shape, os.path.getsize(p) // 1024, 'KB', [round(float(v.mean()), 3) for v in ch])
g = lambda n: os.path.join(G, n + '.png')
four('charter-ground.webp', [even(lum(tile(g('barley'), 512)), 90, 0.17), even(lum(tile(g('stubble'), 512)), 90, 0.17), even(lum(tile(g('plough'), 512)), 90, 0.20), even(lum(tile(g('winterwheat'), 512)), 90, 0.20)], 70)
r = np.random.default_rng(5); n = r.random((512, 512)).astype(np.float32); one = lambda s: (lambda v: (v - v.mean()) / v.std())(blur(n, s)); clump = np.clip(0.5 + 0.10 * one(1.4) + 0.09 * one(5) + 0.08 * one(19), 0, 1)
four('charter-ground-2.webp', [even(lum(tile(g('cobbles'), 512)), 60, 0.17), even(lum(tile(g('meadow'), 512)), 70, 0.17), even(lum(tile(g('forestfloor'), 512)), 60, 0.17), clump], 66)
# the wood from above: its broad light and dark taken out, its colours kept
N = 768; c = tile(g('canopy'), N); L = lum(c); c = c * (np.clip(blur(L, 60).mean() / np.maximum(blur(L, 60), 0.05), 0.75, 1.3))[..., None]; L = lum(c); top = blur(L, 1.2); near = blur(L, 16); high = np.clip(0.5 + (top - near) * 2.6, 0, 1); high = np.clip(high * 0.75 + 0.55 * np.clip((top - 0.10) * 2.2, 0, 1) - 0.12, 0, 1)
four('charter-roof.webp', [c[..., 0], c[..., 1], c[..., 2], high], 74)

S = 224
def soft(v, s): return np.asarray(Image.fromarray((np.clip(v, 0, 1) * 255 + 0.5).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(s))).astype(np.float32) / 255
def fill(rgb, a):      # colour goes on under what is cut away, or the smaller pictures have a pale rim
    rgb = rgb.astype(np.float32); a = a.astype(np.float32); k = a.copy(); c = rgb * a[..., None]; out = c.copy(); w = a.copy()
    for s in (2, 6, 18, 60):
        im = [soft(c[..., q], s) for q in range(3)]; kk = soft(k, s); m = np.clip(1 - w, 0, 1); f = np.stack(im, -1) / np.maximum(kk, 1e-4)[..., None]; use = (kk > 0.012) * m; out += f * use[..., None]; w += use
    return np.clip(out / np.maximum(w, 1e-4)[..., None], 0, 1)
def side(f, tint=None, low=1.0):
    im = Image.open(f); a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255; rgb, al = a[..., :3], a[..., 3]
    if al.min() > 0.99:
        if rgb[:40, :40].mean() > 0.5: al = np.clip((0.95 - rgb.min(-1)) / 0.20, 0, 1); rgb = np.clip((rgb - (1 - al)[..., None]) / np.maximum(al, 0.15)[..., None], 0, 1)
        else: al = np.clip((rgb.max(-1) - 0.05) / 0.11, 0, 1)
    ys, xs = np.where(al > 0.5); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; y1 = int(y0 + (y1 - y0) * low); print(os.path.basename(f), 'wide', round((x1 - x0) / (y1 - y0), 2))
    if tint is not None: L = lum(rgb)[..., None]; wood = (np.abs(rgb.max(-1) - rgb.min(-1)) < 0.10)[..., None]; rgb = np.where(wood, rgb, np.clip(L * np.array(tint[0]) * 1.0 + (rgb - L) * tint[1], 0, 1))
    rgb = fill(rgb, al); q = [Image.fromarray(v[y0:y1, x0:x1].astype(np.float32)).resize((S - 6, S - 6), Image.LANCZOS) for v in (rgb[..., 0], rgb[..., 1], rgb[..., 2], al)]
    out = np.zeros((S, S, 4), np.float32); out[..., :3] = [float((rgb[..., k] * al).sum() / al.sum()) for k in range(3)]; out[3:-3, 3:-3] = np.stack([np.asarray(v) for v in q], -1); return np.clip(out, 0, 1)
can = np.asarray(Image.open(g('canopy')).convert('RGB')).astype(np.float32) / 255
def above(x, y, R, k):      # one crown cut out of the wood: round, its rim torn, the dark between the crowns left out
    m = int(R * 1.12); yy, xx = np.mgrid[-m:m, -m:m].astype(np.float32); c = can[np.ix_((y + np.arange(-m, m)) % 1024, (x + np.arange(-m, m)) % 1024)]; a = np.arctan2(yy, xx); q = np.hypot(xx, yy) / R
    rim = 1 + 0.07 * np.sin(5 * a + k) + 0.05 * np.sin(9 * a + 2 * k) + 0.03 * np.sin(17 * a + 3 * k); L = lum(c); al = np.clip((rim - q) * 9, 0, 1) * np.clip((L - 0.07 - 0.10 * np.clip((q - 0.7) * 3, 0, 1)) * 14, 0, 1); al = np.where(q < 0.62, 1.0, al)
    c = fill(c, al); return np.stack([np.asarray(Image.fromarray(v.astype(np.float32)).resize((S, S), Image.LANCZOS)) for v in (c[..., 0], c[..., 1], c[..., 2], al)], -1)
t8, old = lambda n: os.path.join(T, n + '.png'), lambda n: os.path.join(OLD, n + '.png')
rows = [[side(t8('beech')), side(t8('maple')), side(old('tree-oak'), ((1.36, 1.00, 0.34), 0.25)), side(t8('birch'))], [side(old('tree-fir')), side(t8('poplar')), side(t8('beech'), ((0.92, 0.40, 0.42), 0.42)), side(old('tree-oak'), ((1.18, 0.80, 0.44), 0.30), 0.74)],
        [above(778, 440, 74, 1), above(565, 585, 52, 2), above(314, 836, 54, 3), above(390, 934, 57, 4)], [above(473, 403, 41, 5), above(655, 245, 54, 6), above(429, 333, 47, 7), above(80, 580, 50, 8)]]
at = np.zeros((4 * S, 4 * S, 4), np.float32)
for j in range(4):
    for i in range(4): at[j * S:(j + 1) * S, i * S:(i + 1) * S] = rows[j][i][::-1]      # (the first line of a picture is the lowest of what it shows)
four('charter-trees.webp', [at[..., 0], at[..., 1], at[..., 2], at[..., 3]], 84)
if len(sys.argv) > 4:
    b = np.array([0.42, 0.44, 0.50]); sh = at[..., :3] * at[..., 3:] + b * (1 - at[..., 3:]); sh = np.vstack([sh[j * S:(j + 1) * S][::-1] for j in range(4)]); w = np.concatenate([c, np.repeat(high[..., None], 3, -1)], 1); Image.fromarray((sh * 255).astype(np.uint8)).save(sys.argv[4] + '/trees.jpg', quality=90); Image.fromarray((w * 255).astype(np.uint8)).save(sys.argv[4] + '/roof.jpg', quality=88)
