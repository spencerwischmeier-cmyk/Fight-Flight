"""Makes art/stone.webp (until round 17 art/rock.webp), once, on the build machine: a rock face, square on, as a crag is built (python3 tools/bakerock.py [picture of it]).
Hard rock breaks along planes: beds that lie nearly level and joints that stand nearly upright, so a face is facets with sharp edges between them, large
ones and on each of them smaller ones, some set back, with a ledge where a bed sticks out. Four grey pictures of 512 x 512 lie side by side in the file
(as in art/worn-*.webp; src/land-worn.js `unpack`):  r  how the face leans along itself,  g  how it leans up it (both squeezed: 0.5 + slope / 5),
b  light and dark (each facet's own shade, cracks, lichen; how much sky a spot sees),  a  ledges, where grass and rubble lie.
It repeats, and is of no one size: the shader lays it 380, 61 and 9.7 metres across.  First row: the foot of the face.
The grain of the stone comes from a photograph, the second argument (git show 751d8fb:art/cliff.webp > shots/cliff-photo.webp); without it the rock is smoother."""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur

N, OUT = 1024, 512
R = np.random.default_rng(5)
Y, X = np.mgrid[0:N, 0:N] / N
g = lambda a, s: blur(a, s, mode='wrap')
def noise(cx, cy, octaves=4, gain=0.55):
    """Soft noise that repeats, -1 to 1 or so, cx by cy lumps across."""
    f = np.fft.fft2(R.standard_normal((N, N))); u, v = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); out = 0
    for o in range(octaves):
        r = np.hypot(u / cx, v / cy) / 2 ** o; a = np.fft.ifft2(f * np.exp(-((r - 1) / 0.45) ** 2)).real; out = out + gain ** o * a / a.std()
    return out / np.std(out) * 0.45
def warp(k, c): return noise(c, c) * k, noise(c, c) * k

def facets(cx, cy, tilt, step, wx, wy, bulge=0.6):
    """Planes at all angles, one round each of cx x cy scattered points: the foremost shows. Also which one, and how near its edge."""
    x, y = (X + wx) * cx, (Y + wy) * cy
    px, py = R.random((cy, cx)), R.random((cy, cx)); way = R.integers(0, 5, (cy, cx)); a, b = R.normal(0, 0.22, (2, cy, cx)) * tilt; big1 = tilt * R.uniform(0.6, 1.4, (cy, cx))      # (joints: a face turns one way, the other, up, down, or not at all)
    sx = a + big1 * ((way == 0) * 1.0 - (way == 1)); sy = b + big1 * ((way == 2) * 0.8 - (way == 3) * 1.1); up = R.normal(0, step, (cy, cx)); tone = R.random((cy, cx))
    i0, j0 = np.floor(x).astype(int), np.floor(y).astype(int); best = np.full(x.shape, -1e9); second = best.copy(); which = np.zeros_like(x)
    for dj in (-2, -1, 0, 1, 2):
        for di in (-2, -1, 0, 1, 2):
            i, j = i0 + di, j0 + dj; a, b = i % cx, j % cy
            dx, dy = x - i - px[b, a], y - j - py[b, a]
            v = up[b, a] + sx[b, a] * dx + sy[b, a] * dy - bulge * (dx * dx + dy * dy)
            new = v > best; second = np.where(new, best, np.maximum(second, v)); which = np.where(new, tone[b, a], which); best = np.where(new, v, best)
    return best, which, best - second

# heights in units of the tile's own width: a facet as wide as a cell may stand out by a good part of it
wx, wy = warp(0.022, 3); vx, vy = warp(0.0035, 14); ux, uy = warp(0.0009, 40)
h = np.zeros((N, N)); tone = np.zeros((N, N)); crack = np.zeros((N, N))
layers = [(3, 4, 1.0, 0.45, 0.120, wx, wy), (5, 9, 0.9, 0.40, 0.050, wx + vx, wy + vy), (14, 8, 0.9, 0.35, 0.022, wx + vx, wy + vy), (17, 29, 0.9, 0.35, 0.0095, wx + vx + ux, wy + vy + uy), (47, 38, 0.9, 0.35, 0.0036, wx + vx + ux, wy + vy + uy), (110, 131, 1.0, 0.35, 0.0011, ux, uy)]
some = np.clip(0.55 + 0.9 * noise(4, 5, 3), 0.1, 1.4)                      # (smooth slabs here, shattered there)
for k, (cx, cy, tilt, step, high, ax, ay) in enumerate(layers):
    f, w, e = facets(cx, cy, tilt, step, ax, ay); m = 1 if k < 2 else some
    h += high * f * m; tone += (w - 0.5) * (0.5 if k in (1, 2, 3) else 0.25) * (m if k > 1 else 1)
    if 0 < k < 5: crack = np.maximum(crack, np.exp(-(e / (0.05 + 0.03 * k)) ** 2) * (0.35 + 0.65 * (w > 0.55)) * (1.15 - 0.17 * k))
# beds: the rock stands forward and back by turns as one goes up it; where one sticks out it makes a ledge
yy = (Y + 0.6 * wy + 0.5 * vy + 0.05 * np.sin(2 * np.pi * X + 1)) % 1; edges = np.sort(np.r_[R.random(17)]); beds = np.zeros((N, N)); push = R.normal(0, 1, 18)
for q in range(18):
    lo, hi = (edges[q - 1] if q else -1 + edges[-1]), (edges[q] if q < 17 else 1 + edges[0]); beds += np.where((yy >= lo) & (yy < hi), push[q % 17], 0)
h += 0.0042 * g(beds, 1.2) * np.clip(1.6 * noise(5, 7, 3), 0, 1.6)      # (here and there, not everywhere: with beds all over, a slope seen from 60 m was a smear of level streaks)
# worn a little, then the grain of the stone
h = 0.7 * h + 0.3 * g(h, 1.6); grain = noise(170, 170, 2, 0.8); h += 0.00035 * grain

def even(a, r0=14):
    """The same picture with no grain: as much in it one way as the other, for all that is smaller than a r0-th of the tile."""
    f = np.fft.fft2(a); u, v = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); r = np.hypot(u, v); th = np.arctan2(v, u) % np.pi
    R1 = np.clip((np.log2(np.maximum(r, 1)) * 2).astype(int), 0, 21); T1 = (th / np.pi * 24).astype(int) % 24; n = np.zeros((22, 24)); p = n.copy(); np.add.at(n, (R1, T1), 1); np.add.at(p, (R1, T1), np.abs(f) ** 2)
    p = blur(p / np.maximum(n, 1), (0.6, 0.8), mode=('nearest', 'wrap')); k = np.sqrt(p.mean(1, keepdims=True) / np.maximum(p, 1e-9)); w = np.clip((r - r0 / 2) / r0, 0, 1)
    return np.fft.ifft2(f * (1 + (np.clip(k, 0.25, 2.0)[R1, T1] - 1) * w)).real
def shrink(a): return a.reshape(OUT, 2, OUT, 2).mean((1, 3))
sx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * N / 2; sy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * N / 2     # (row 0 is the foot: up is the way the rows run)
big = g(h, 46); sx -= 0.0; ao = sum(w * np.clip((h - g(h, s)) * N / s, -1.2, 0.8) for s, w in ((3, 0.10), (9, 0.16), (26, 0.20)))
# from overhead: a shelf above keeps the sky off (looked for up to a twelfth of the tile)
roof = np.zeros((N, N))
for d in (3, 6, 11, 19, 32, 52, 84): roof = np.maximum(roof, (np.roll(h, -d, 0) - h) * N / d)
shut = np.clip(roof, 0, 2.2) / 2.2
old = np.asarray(Image.open(sys.argv[2] ).convert('L').resize((N, N)), float)[::-1] if len(sys.argv) > 2 else None
light = 0.50 + 0.20 * tone + ao - 0.20 * shut - 0.24 * np.clip(crack, 0, 1) + 0.030 * grain + 0.05 * noise(24, 24, 3)
lichen = np.clip((noise(60, 60, 3) + 0.9 * noise(9, 9, 2) - 0.75) * 2.2, 0, 1); light += 0.10 * lichen * (1 - shut)
if old is not None:                                                       # (what the photograph knows of the stone's own skin: only its small things, none of its beds)
    o = even(np.clip(old - g(old, 14), -70, 70)); light += 0.0019 * o
light = 0.35 * light + 0.65 * even(light)
ledge = np.clip((-g(sy, 3.5) - 0.55) * 1.5, 0, 1) * np.clip(0.75 + 0.9 * noise(12, 12, 3), 0, 1); ledge = np.clip(g(ledge, 1.2) * 1.25, 0, 1)
P = [shrink(np.clip(0.50196 + v, 0, 1)) for v in (sx / 5, sy / 5)] + [shrink(np.clip(light - light.mean() + 0.50196, 0, 1)), shrink(ledge)]
print('slopes', np.abs(sx).mean().round(2), np.abs(sy).mean().round(2), 'up', sy.mean().round(3), 'light', light.std().round(3), 'ledge', ledge.mean().round(3))
sheet = np.block([[P[0], P[2]], [P[1], P[3]]])                            # (as `unpack` takes it apart: r above g, b above a; rows from the foot up)
Image.fromarray((sheet * 255 + 0.5).astype(np.uint8)).save('art/stone.webp', quality=88, method=6)
if len(sys.argv) > 1:                                                      # how it looks lit, laid twice beside itself
    nx, ny = -(P[0] - 0.50196) * 5, -(P[1] - 0.50196) * 5; l = 1 / np.sqrt(1 + nx * nx + ny * ny); lit = np.clip(0.55 * nx * l + 0.45 * ny * l + 0.7 * l, 0, None) * 0.75 + 0.35 * (0.5 + 0.5 * ny * l)
    c = np.stack([lit * k * np.clip(0.2 + 1.6 * P[2], 0, 2) for k in (0.55, 0.52, 0.47)], -1); a = P[3][..., None]; c = c * (1 - a) + a * np.array([0.20, 0.24, 0.10]) * (0.5 + lit[..., None])
    im = Image.fromarray((np.clip(c, 0, 1) ** (1 / 1.6) * 255).astype(np.uint8)[::-1]); s = Image.new('RGB', (1536, 1024)); [s.paste(im, (x * 512, y * 512)) for x in range(3) for y in range(2)]; s.save(sys.argv[1], quality=88)
