"""Makes art/crag.webp, once, on the build machine: a rock face, square on, as frost and joints break it (python3 tools/bakecrag.py [a picture of it lit] [a photograph for the grain]).
Round 18, in place of art/stone.webp, whose facets were smooth pillows with a few thin cracks: from 60 m they were a soft smear. Here a face is blocks: joints that stand nearly
upright and beds that lie nearly level cut it, every block stands out or back by its own amount (so there is a shelf over it and a shadow under it), and is cut into smaller ones the same way,
five times over; buttresses with gullies between them; whole slabs here and shattered places there. Four grey pictures of 512 x 512 in the file (src/land-worn.js `unpack`):
r  how the face leans along itself,  g  how it leans up it (both squeezed: 0.5 + slope / 5),  b  light and dark (how much sky a spot sees, cracks, each block's own shade, water stains),
a  ledges, where grass and rubble lie. The shader lays it 380, 61 and 9.7 metres across.  First row: the foot of the face."""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
N, OUT = 1024, 512
R = np.random.default_rng(18); Y, X = np.mgrid[0:N, 0:N] / N
g = lambda a, s: blur(a, s, mode='wrap')
def noise(cx, cy, octaves=4, gain=0.55):
    f = np.fft.fft2(R.standard_normal((N, N))); u, v = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); out = 0
    for o in range(octaves):
        r = np.hypot(u / cx, v / cy) / 2 ** o; a = np.fft.ifft2(f * np.exp(-((r - 1) / 0.45) ** 2)).real; out = out + gain ** o * a / a.std()
    return out / np.std(out) * 0.45
def blocks(cx, cy, wx, wy, skew):
    """Blocks in rough courses: which one a spot is in (its shade, its depth, how it leans), and how near its edge."""
    x, y = (X + wx + skew * np.sin(2 * np.pi * Y) / cx) * cx, (Y + wy) * cy; q = np.floor(y).astype(int); best = np.full(x.shape, 1e9); second = best.copy()
    px, py = R.uniform(0.15, 0.85, (cy, cx)), R.uniform(0.2, 0.8, (cy, cx)); size = R.uniform(0.75, 1.35, (2, cy, cx)); turn = R.normal(0, 0.16, (cy, cx)); own = R.random((4, cy, cx)); out = np.zeros((4,) + x.shape)
    off = np.zeros((2,) + x.shape); i0 = np.floor(x).astype(int)
    for dj in (-1, 0, 1):
        for di in (-2, -1, 0, 1, 2):
            i, j = i0 + di, q + dj; a, b = i % cx, j % cy; dx, dy = x - i - px[b, a], y - j - py[b, a]; dx, dy = dx + dy * turn[b, a], dy - dx * turn[b, a]
            ax, ay = np.abs(dx) * size[0][b, a], np.abs(dy) * size[1][b, a]; d = (ax ** 5 + ay ** 5) ** 0.2      # (nearly square, corners knocked off)
            new = d < best; second = np.where(new, best, np.minimum(second, d)); best = np.where(new, d, best)
            for k in range(4): out[k] = np.where(new, own[k][b, a], out[k])
            off[0] = np.where(new, dx, off[0]); off[1] = np.where(new, dy, off[1])
    return out, second - best, off
shatter = np.clip(0.60 + 1.1 * noise(3, 3, 3), 0.12, 1.5); w1x, w1y = noise(3, 3, 5) * 0.045, noise(3, 3, 5) * 0.040; w2x, w2y = noise(17, 17, 4) * 0.006, noise(17, 17, 4) * 0.006
butt = noise(3, 1, 4, 0.5); h = 0.026 * (1 - np.abs(butt) * 2.2) + 0.022 * noise(5, 4, 5, 0.6); tone = np.zeros((N, N)); crack = np.zeros((N, N))
for k, (cx, cy, deep, lean) in enumerate([(4, 3, 0.036, 0.16), (7, 9, 0.019, 0.16), (17, 15, 0.0080, 0.16), (31, 37, 0.0038, 0.16), (74, 67, 0.0015, 0.15), (150, 163, 0.0006, 0.12)]):
    o, e, off = blocks(cx, cy, w1x * (1 if k < 3 else 0.8) + w2x * (k > 0), w1y * (1 if k < 3 else 0.8) + w2y * (k > 0), 0.3); m = 1 if k < 1 else np.clip(shatter * (0.8 + 0.12 * k), 0, 1.4)
    stand = np.sign(o[0] - 0.5) * np.abs(2 * o[0] - 1) ** 1.6                                       # (most lie nearly flush, a few stand well out or have fallen away)
    h += m * (deep * stand + lean * (off[0] * (o[1] - 0.5) / cx + off[1] * (o[2] - 0.62) / cy) * 1.6)
    tone += (o[3] - 0.5) * (0.28, 0.40, 0.36, 0.26, 0.18, 0.12)[k] * m
    if k < 5: crack = np.maximum(crack, np.exp(-(e / (0.022 + 0.012 * k)) ** 2) * np.clip(noise(6 + 3 * k, 6 + 3 * k, 2) * 1.6 + 0.45, 0, 1) * (1.0 - 0.13 * k))
h = 0.72 * h + 0.28 * g(h, 1.4); grain = noise(170, 170, 2, 0.8); h += 0.00022 * grain - 0.004 * crack
def shrink(a): return a.reshape(OUT, 2, OUT, 2).mean((1, 3))
sx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * N / 2; sy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * N / 2
ao = sum(w * np.clip((h - g(h, s)) * N / s, -1.3, 0.7) for s, w in ((2.5, 0.09), (7, 0.15), (20, 0.20), (50, 0.16)))
roof = np.zeros((N, N))
for d in (2, 4, 7, 12, 20, 32, 52, 84): roof = np.maximum(roof, (np.roll(h, -d, 0) - h) * N / d)
shut = np.clip(roof - 0.10, 0, 1.6) / 1.6
stain = np.clip(noise(26, 1.4, 3) * 1.8 - 0.25, 0, 1) * np.clip(noise(4, 3, 2) * 2.2, 0, 1)      # (where water comes down: few, broken)
light = 0.50 + 0.24 * tone + 0.70 * ao - 0.24 * shut - 0.26 * np.clip(crack, 0, 1) - 0.12 * stain + 0.035 * grain + 0.05 * noise(24, 24, 3)
lichen = np.clip((noise(60, 60, 3) + 0.9 * noise(9, 9, 2) - 0.75) * 2.2, 0, 1); light += 0.12 * lichen * (1 - shut)
if len(sys.argv) > 2: o = np.asarray(Image.open(sys.argv[2]).convert('L').resize((N, N)), float)[::-1]; light += 0.0021 * np.clip(o - g(o, 9), -60, 60)
light = light - light.mean(); light = 0.50196 + np.where(light < 0, np.maximum(light, -0.42 - 0.1 * np.tanh(-light)), light) * 0.92
ledge = np.clip((-g(sy, 2.6) - 0.62) * 1.3, 0, 1) * np.clip(0.75 + 1.1 * noise(9, 9, 3), 0, 1); ledge = np.clip(g(ledge, 1.0) * 1.35, 0, 1)
P = [shrink(np.clip(0.50196 + v, 0, 1)) for v in (sx / 5, sy / 5)] + [shrink(np.clip(light, 0, 1)), shrink(ledge)]
print('slopes', np.abs(sx).mean().round(2), np.abs(sy).mean().round(2), 'light', P[2].std().round(3), 'ledge', ledge.mean().round(3), 'means', [p.mean().round(3) for p in P])
sheet = np.block([[P[0], P[2]], [P[1], P[3]]]); Image.fromarray((sheet * 255 + 0.5).astype(np.uint8)).save('art/crag.webp', quality=84, method=6)
if len(sys.argv) > 1:
    nx, ny = -(P[0] - 0.50196) * 5, -(P[1] - 0.50196) * 5; l = 1 / np.sqrt(1 + nx * nx + ny * ny); lit = np.clip(0.55 * nx * l + 0.45 * ny * l + 0.7 * l, 0, None) * 0.75 + 0.35 * (0.5 + 0.5 * ny * l)
    c = np.stack([lit * k * np.clip(0.2 + 1.6 * P[2], 0, 2) for k in (0.55, 0.52, 0.47)], -1); a = P[3][..., None]; c = c * (1 - a) + a * np.array([0.20, 0.24, 0.10]) * (0.5 + lit[..., None])
    Image.fromarray((np.clip(c, 0, 1) ** (1 / 1.6) * 255).astype(np.uint8)[::-1]).resize((768, 768)).save(sys.argv[1], quality=88)
