"""Makes art/fire-ground.webp and art/fire-crust.webp, once, on the build machine: python3 tools/bakefire.py. Each file is four grey pictures of 512 x 512, two by two, every one of them the same at its left and its right edge.
fire-ground (what lies there; its own light and dark about the middle grey):  1 ash and black sand   2 rough lava, broken blocks   3 smooth lava, frozen in ropes   4 cinders
fire-crust (what burns):  1 how near the next crack in the crust is (255: in the crack)   2 the plates' own relief   3 heaps and hollows of a field of lava, for from far off   4 where moss and lichen sit"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, map_coordinates
from scipy.spatial import cKDTree
N, OUT = 1024, 512
R = np.random.default_rng(43); Y, X = np.mgrid[0:N, 0:N] / N
g = lambda a, s: blur(a, s, mode='wrap')
def noise(c, octaves=4, gain=0.55, wide=0.45):
    f = np.fft.fft2(R.standard_normal((N, N))); u, v = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); r = np.hypot(u, v); out = 0
    for o in range(octaves): a = np.fft.ifft2(f * np.exp(-((r / (c * 2 ** o) - 1) / wide) ** 2)).real; out = out + gain ** o * a / a.std()
    return out / out.std()
def cells(c, wx=0, wy=0):
    """stones: c across. Their own numbers, how far it is to the edge (in widths of a stone), the way from the middle"""
    n = int(c * c); P = R.random((n, 2)); T = None
    for _ in range(3):      # (a little more even than thrown)
        Q = np.concatenate([P + [a, b] for a in (-1, 0, 1) for b in (-1, 0, 1)]); q = R.random((n * 14, 2)); _, i = cKDTree(Q).query(q); i %= n; d = q - P[i]; d -= np.round(d); s = np.zeros((n, 2)); k = np.bincount(i, minlength=n); np.add.at(s, i, d); P = (P + 0.8 * s / np.maximum(k, 1)[:, None]) % 1
    Q = np.concatenate([P + [a, b] for a in (-1, 0, 1) for b in (-1, 0, 1)]); x, y = (X + wx).ravel(), (Y + wy).ravel(); x, y = x % 1, y % 1; d, i = cKDTree(Q).query(np.stack([x, y], 1), k=2); a, b = Q[i[:, 0]], Q[i[:, 1]]; m, t = (a + b) / 2, b - a
    e = np.abs((m[:, 0] - x) * t[:, 0] + (m[:, 1] - y) * t[:, 1]) / np.hypot(t[:, 0], t[:, 1]) * c; own = R.random((3, n))[:, i[:, 0] % n]; return own.reshape(3, N, N), e.reshape(N, N), np.stack([x - a[:, 0], y - a[:, 1]]).reshape(2, N, N) * c
def lit(h, k, soft=0):      # (light from the upper left, a little of the sky's shut out in the hollows)
    if soft: h = g(h, soft)
    sx = np.roll(h, -1, 1) - np.roll(h, 1, 1); sy = np.roll(h, -1, 0) - np.roll(h, 1, 0); return k * (-0.7 * sx - 0.7 * sy)
def shut(h): return sum(w * (h - g(h, s)) for s, w in ((3, 1.0), (9, 0.8), (26, 0.6)))
def even(a, spread=0.17, mid=0.5, over=60): a = a - g(a, over); a = a / a.std() * spread; return np.clip(mid + 0.42 * np.tanh(a / 0.42), 0, 1)
def small(a): return a.reshape(OUT, 2, OUT, 2).mean((1, 3))
w1, w2 = noise(5, 3) * 0.010, noise(5, 3) * 0.010
# ash and sand: grains, soft drifts, a few stones lying in it with their shadow
o, e, off = cells(46, w1, w2); stones = np.clip(1 - (np.hypot(*off) / 0.33) ** 2, 0, 1) * (o[0] > 0.90); drift = noise(7, 4, 0.6); h = 0.6 * drift + 0.18 * noise(60, 2) + 2.6 * np.sqrt(stones); ash = lit(h, 1.0) * 1.2 + 0.05 * shut(h) + 0.05 * noise(190, 2) - 0.10 * np.roll(np.roll(stones, 5, 0), 5, 1); ash = even(ash, 0.115)
# rough lava: blocks as big as cars, smaller ones between them, spikes on all of it
h = np.zeros((N, N)); tone = 0
for c, deep, many in ((13, 1.0, 0.75), (27, 0.62, 0.8), (58, 0.36, 0.85), (118, 0.18, 0.9)):
    o, e, off = cells(c, w1 + noise(40, 2) * 0.0016, w2 + noise(40, 2) * 0.0016); d = np.clip(e / 0.32, 0, 1); body = (d ** 0.55) * (0.35 + 0.65 * o[0]) + 0.55 * ((o[1] - 0.5) * off[0] + (o[2] - 0.5) * off[1]); h += deep * body * (o[0] < many); tone = tone + deep * 0.10 * (o[1] - 0.5)
h += 0.10 * noise(150, 3, 0.8); rough = lit(h, 1.0, 0.8) * 1.5 + 0.26 * shut(h) + tone; rough = even(rough, 0.21, 0.47, 90)
# ropes: a skin that was pushed together while it was soft: arcs in bundles, each bundle its own way
o, e, off = cells(7, noise(3, 3) * 0.022, noise(3, 3) * 0.022); a = o[0] * 6.283; along = off[0] * np.cos(a) + off[1] * np.sin(a); side = -off[0] * np.sin(a) + off[1] * np.cos(a); bend = along + 0.9 * side ** 2 + 0.10 * noise(9, 3); fine = np.sin(bend * (34 + 16 * o[1]) + 1.4 * noise(12, 3)); h = 0.55 * np.abs(fine) ** 0.7 * np.clip(e * 3, 0.1, 1) * (0.35 + 0.65 * np.clip(0.5 + noise(6, 2), 0, 1)) + 1.1 * np.clip(e / 0.22, 0, 1) ** 0.6 + 0.35 * noise(9, 3); ropes = lit(h, 1.0, 1.0) * 1.7 + 0.17 * shut(h) + 0.02 * noise(200, 2); ropes = even(ropes, 0.165)
# cinders: small stones, all alike
h = 0
for c, deep in ((44, 0.8), (90, 0.8), (150, 0.5)): o, e, off = cells(c); h = h + deep * (np.clip(e / 0.4, 0, 1) ** 0.6 * (0.5 + 0.5 * o[0]) + 0.3 * (o[1] - 0.5) * off[0])
cind = even(lit(h, 1.0, 0.7) + 0.14 * shut(h) + 0.10 * noise(9, 3), 0.17)
q = [small(v) for v in (ash, rough, ropes, cind)]; Image.fromarray((np.block([[q[0], q[1]], [q[2], q[3]]]) * 255).astype(np.uint8), 'L').convert('RGB').save('art/fire-ground.webp', quality=80, method=6)
# the crust: plates that have broken apart, broken again, crazed; each crack wide where the plates have drifted and closed elsewhere
glow = np.zeros((N, N)); rel = 0; drift = np.clip(0.55 + 0.45 * noise(5, 2), 0.05, 1.5)
for k, (c, wide, much) in enumerate(((7, 0.105, 1.0), (17, 0.075, 0.80), (39, 0.070, 0.50))):
    o, e, off = cells(c, w1 * (1.5 if k == 0 else 1) + noise(26, 3) * 0.0030, w2 * (1.5 if k == 0 else 1) + noise(26, 3) * 0.0030); open_ = np.clip(drift * (1.0 if k == 0 else np.clip(0.4 + 0.9 * noise(4 + 3 * k, 2), 0, 1.4)), 0.04, 1.4); glow = np.maximum(glow, much * np.exp(-(e / (wide * open_)) ** 1.25)); rel = rel + (0.5, 0.35, 0.2)[k] * (np.clip(e / 0.25, 0, 1) ** 0.6 + 0.8 * (o[0] - 0.5))
rel = rel + 0.30 * np.abs(np.sin(noise(7, 3) * 6)) * 0.5 + 0.10 * noise(70, 3); relief = even(lit(rel, 1.0, 1.0) * 1.4 + 0.25 * shut(rel) + 0.10 * noise(9, 3), 0.19); glow = np.clip(g(glow, 0.7), 0, 1)
# heaps and hollows of a field, from far off: folds that hang together, sharp at their backs
def fold(c, o=4): n = 0; a = 1.0; return sum((0.55 ** k) * (1 - 2.1 * np.abs(noise(c * 2 ** k, 1, wide=0.5) * 0.55)) for k in range(o))
h = fold(5, 5) + 0.4 * noise(4, 3); heaps = even(lit(h, 1.0, 1.4) * 2.2 + 0.30 * shut(h), 0.19, 0.5, 120)
moss = noise(6, 5, 0.72); moss = np.clip(0.5 + 0.24 * moss, 0, 1)
q = [small(v) for v in (glow, relief, heaps, moss)]; Image.fromarray((np.block([[q[0], q[1]], [q[2], q[3]]]) * 255).astype(np.uint8), 'L').convert('RGB').save('art/fire-crust.webp', quality=82, method=6)
print('done')
