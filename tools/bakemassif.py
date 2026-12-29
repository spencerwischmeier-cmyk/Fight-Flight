"""Makes art/peaks-rock.webp, once, on the build machine: a great wall of granite and lime, square on (python3 tools/bakemassif.py [a picture of it lit]). Round 39, for the Highstair alone, in place of art/crag.webp,
whose curled little edges made fur of a wall eight hundred metres high as soon as one flew along it. Here a face is slabs: whole, nearly even, as tall as houses; between them long straight cracks that run up and a few
roofs that run across, each slab standing a little further out or back than the next and leaning its own way, so that one is in the light and its neighbour is not; and only here and there is it broken small.
Four grey pictures of 512 x 512 in the file, as art/crag.webp has them:  r how the face leans along itself, g how it leans up it (0.5 + slope / 5), b light and dark, a ledges.  First row: the foot of the face."""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
from scipy.spatial import cKDTree
N, OUT = 1024, 512
R = np.random.default_rng(39); Y, X = np.mgrid[0:N, 0:N] / N
g = lambda a, s: blur(a, s, mode='wrap')
def noise(cx, cy, octaves=4, gain=0.55):
    f = np.fft.fft2(R.standard_normal((N, N))); u, v = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); out = 0
    for o in range(octaves):
        r = np.hypot(u / cx, v / cy) / 2 ** o; a = np.fft.ifft2(f * np.exp(-((r - 1) / 0.45) ** 2)).real; out = out + gain ** o * a / a.std()
    return out / np.std(out) * 0.45
def cells(cx, cy, wx=0, wy=0, loose=0.38):
    """Slabs with straight edges: cx across, cy up. Their own numbers, how far to the edge (in widths of one), and the way from the middle."""
    P = np.array([((i + 0.5 * (j % 2) + 0.5 + R.uniform(-loose, loose)) / cx, (j + 0.5 + R.uniform(-loose, loose)) / cy) for j in range(cy) for i in range(cx)]); n = len(P); own = R.random((5, n))
    Q = np.concatenate([P + [a, b] for a in (-1, 0, 1) for b in (-1, 0, 1)]) * [cx, cy]; x, y = (X + wx) * cx, (Y + wy) * cy; d, i = cKDTree(Q).query(np.stack([x.ravel(), y.ravel()], 1), k=2); a, b = Q[i[:, 0]], Q[i[:, 1]]
    m, t = (a + b) / 2, b - a; e = np.abs(((m[:, 0] - x.ravel()) * t[:, 0] + (m[:, 1] - y.ravel()) * t[:, 1])) / np.hypot(t[:, 0], t[:, 1]); k = i[:, 0] % n
    return own[:, k].reshape(5, N, N), e.reshape(N, N), np.stack([x.ravel() - a[:, 0], y.ravel() - a[:, 1]]).reshape(2, N, N), np.abs(t[:, 0] / np.hypot(t[:, 0], t[:, 1])).reshape(N, N)
def jag(c, much):          # (an edge of rock is short straight pieces, not a wave: every place is moved as the splinter it belongs to is)
    o, _, _, _ = cells(c, c); return (o[0] - 0.5) * much, (o[1] - 0.5) * much
j1, j2, j3 = jag(34, 0.016), jag(90, 0.006), jag(17, 0.020); wx, wy = noise(3, 2, 2) * 0.026, noise(2, 3, 2) * 0.030
broken = np.clip(0.55 + 1.6 * noise(3, 3, 3, 0.6), 0, 1.25)          # (whole here, shattered there)
h = 0.020 * noise(3, 2, 3, 0.45) + 0.0045 * noise(9, 6, 3, 0.5); tone = np.zeros((N, N)); crack = np.zeros((N, N))
for k, (cx, cy, deep, lean, thin) in enumerate([(6, 1, 0.034, 0.17, 0.024), (14, 4, 0.0170, 0.19, 0.026), (31, 14, 0.0075, 0.20, 0.034), (61, 47, 0.0026, 0.17, 0.040), (140, 120, 0.0010, 0.13, 0.07)]):
    w = (wx + j1[0] + j2[0] + (j3[0] if k == 0 else 0), wy + j1[1] + j2[1] + (j3[1] if k == 0 else 0)); o, e, off, up = cells(cx, cy, *w); m = 1.0 if k == 0 else 0.25 + 0.55 * broken if k == 1 else np.clip(broken - 0.12 * k + 0.05, 0.04, 1.1)
    stand = np.sign(o[0] - 0.5) * np.abs(2 * o[0] - 1) ** 1.5; h += m * (deep * stand + lean * 1.3 * (off[0] * (o[1] - 0.5) / cx + off[1] * (o[2] - 0.60) / cy)); tone += (o[3] - 0.5) * (0.34, 0.30, 0.26, 0.20, 0.12)[k] * m
    line = np.exp(-(e / thin) ** 2); go = np.clip(0.55 + 1.5 * noise(4 + 5 * k, 4 + 5 * k, 2), 0, 1)          # (no crack runs on unbroken for ever; those that run up are open, those that run across are shut)
    crack = np.maximum(crack, line * go * (0.12 + 0.88 * up) * np.clip(m * 1.2, 0, 1) * (1.0 - 0.13 * k))
h = 0.80 * h + 0.20 * g(h, 1.2); grain = noise(210, 210, 2, 0.8); pits = noise(75, 75, 3, 0.7); h += 0.00030 * grain + 0.00045 * pits - 0.0045 * crack
def shrink(a): return a.reshape(OUT, 2, OUT, 2).mean((1, 3))
sx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * N / 2; sy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * N / 2
ao = sum(w * np.clip((h - g(h, s)) * N / s, -1.3, 0.6) for s, w in ((2.5, 0.09), (7, 0.15), (20, 0.20), (50, 0.15)))
roof = np.zeros((N, N))
for d in (2, 4, 7, 12, 20, 32, 52): roof = np.maximum(roof, (np.roll(h, -d, 0) - h) * N / d)
shut = np.clip(roof - 0.14, 0, 1.6) / 1.6
stain = np.clip(noise(30, 1.2, 3) * 1.9 - 0.30, 0, 1) * np.clip(noise(4, 2, 2) * 2.2, 0, 1); pale = np.clip(noise(5, 3, 3) * 1.6 - 0.35, 0, 1)
light = 0.50 + 0.30 * tone + 0.62 * ao - 0.20 * shut - 0.55 * np.clip(crack, 0, 1) - 0.18 * stain + 0.10 * pale + 0.070 * grain + 0.080 * pits + 0.05 * noise(20, 20, 3)
light = light - light.mean(); light = 0.50196 + np.where(light < 0, np.maximum(light, -0.42 - 0.1 * np.tanh(-light)), light) * 0.95
ledge = np.clip((-g(sy, 2.6) - 0.50) * 1.4, 0, 1) * np.clip(0.75 + 1.1 * noise(9, 9, 3), 0, 1); ledge = np.clip(g(ledge, 1.0) * 1.35, 0, 1)
P = [shrink(np.clip(0.50196 + v, 0, 1)) for v in (sx / 5, sy / 5)] + [shrink(np.clip(light, 0, 1)), shrink(ledge)]
print('slopes', np.abs(sx).mean().round(2), np.abs(sy).mean().round(2), 'light', P[2].std().round(3), 'ledge', ledge.mean().round(3), 'means', [p.mean().round(3) for p in P])
sheet = np.block([[P[0], P[2]], [P[1], P[3]]]); Image.fromarray((sheet * 255 + 0.5).astype(np.uint8)).save('art/peaks-rock.webp', quality=86, method=6)
if len(sys.argv) > 1:
    nx, ny = -(P[0] - 0.50196) * 3.1, -(P[1] - 0.50196) * 3.1; l = 1 / np.sqrt(1 + nx * nx + ny * ny); lit = np.clip(0.55 * nx * l + 0.45 * ny * l + 0.7 * l, 0, None) * np.clip(1 + 1.35 * (P[2] - 0.5), 0.35, 1.7)
    Image.fromarray((np.clip(np.hstack([lit, P[2]]), 0, 1) ** (1 / 1.8) * 255).astype(np.uint8)[::-1]).save(sys.argv[1], quality=90)
