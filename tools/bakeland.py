# The slow part of tools/bakeland.mjs: rain on a grid of heights. Each round every point drains to its lowest neighbour (hollows are filled first, so
# that all of it reaches the sea), the water that gathers cuts its bed (deeper the more there is and the steeper it runs), slopes steeper than rock
# stands slide, and the land is pushed up again toward the shape it had: valleys that join like branches, ridges between them, fans at their feet.
import sys, json, base64, heapq
import numpy as np
from numba import njit
from scipy import ndimage as ni
from PIL import Image

DIR, OUT = sys.argv[1], sys.argv[2]
SIZES = {'Harrow': 768, 'Stonewake': 448, 'Kiln Head': 384, 'Cleftmoor': 640, 'Hoarfell': 640}
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

@njit(cache=True)
def drain(h, noise):                       # fills hollows; order from the sea up, and whom each point drains to
    n = h.shape[0]; N = n * n; done = np.zeros(N, np.uint8); order = np.empty(N, np.int64); rec = np.empty(N, np.int64); f = h.copy().ravel(); q = [(0.0, 0)]; q.pop()
    for i in range(N):
        y, x = divmod(i, n)
        if x == 0 or y == 0 or x == n - 1 or y == n - 1: heapq.heappush(q, (f[i], i)); done[i] = 1; rec[i] = i
    k = 0
    while q:
        v, i = heapq.heappop(q); order[k] = i; k += 1; y, x = divmod(i, n)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                a, b = y + dy, x + dx
                if (dx == 0 and dy == 0) or a < 0 or b < 0 or a >= n or b >= n: continue
                j = a * n + b
                if done[j]: continue
                done[j] = 1; rec[j] = i
                if f[j] <= v: f[j] = v + 1e-3
                heapq.heappush(q, (f[j], j))
    for i in range(N):                     # the steepest way down, a little at random (or all of it would run along the grid)
        y, x = divmod(i, n)
        if x == 0 or y == 0 or x == n - 1 or y == n - 1: continue
        best = 0.0
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx == 0 and dy == 0: continue
                j = (y + dy) * n + x + dx; s = (f[i] - f[j]) / (1.4142 if dx and dy else 1.0) * (0.75 + 0.5 * noise[(i * 8 + dy * 3 + dx) % noise.size])
                if s > best: best = s; rec[i] = j
    return f.reshape(n, n), order, rec

@njit(cache=True)
def cut(h, order, rec, k, m, cell, land, soft):
    n = h.shape[0]; H = h.ravel(); L = land.ravel(); A = np.ones(n * n) * cell * cell; O = np.argsort(H); S = soft.ravel()
    for q in range(n * n - 1, -1, -1):
        i = O[q]
        if rec[i] != i: A[rec[i]] += A[i]
    for q in range(n * n):
        i = O[q]; r = rec[i]
        if r == i or L[i] <= 0: continue
        dx = r - i; d = cell * (1.4142 if abs(dx) in (n - 1, n + 1) else 1.0); F = k * S[i] * L[i] * A[i] ** m / d
        if H[i] > H[r]: H[i] = (H[i] + F * H[r]) / (1 + F)
    return A.reshape(n, n)

@njit(cache=True)
def breach(h, order, rec, land, most):     # a hollow with no way out is not filled to its brim: its river saws through the lip
    n = h.shape[0]; H = h.ravel(); L = land.ravel()
    for q in range(n * n - 1, -1, -1):
        i = order[q]; r = rec[i]
        if r != i and L[r] > 0 and H[r] > H[i] - 0.05: H[r] = max(H[r] - most * L[r], H[i] - 0.05)

@njit(cache=True)
def slide(h, talus, land, moved):          # what is too steep to lie falls to its neighbours
    n = h.shape[0]; out = h.copy()
    for y in range(1, n - 1):
        for x in range(1, n - 1):
            if land[y, x] <= 0: continue
            for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                e = h[y, x] - h[y + dy, x + dx] - talus[y, x]
                if e > 0: q = e * 0.2; out[y, x] -= q; out[y + dy, x + dx] += q; moved[y + dy, x + dx] += q
    return out

def fbm(n, cell, seed, first, octaves, ridged=False):
    rnd, out, amp, total = np.random.RandomState(seed), np.zeros((n, n)), 1.0, 0.0
    for o in range(octaves):
        wave = first / 2 ** o; m = int(np.ceil(n * cell / wave)) + 5
        c = np.arange(n) * cell / wave + 1.5 + rnd.rand(); g = ni.map_coordinates(rnd.uniform(-1, 1, (m, m)), np.meshgrid(c, c, indexing='ij'), order=3, mode='nearest')
        out += amp * ((1 - 2 * np.abs(g)) if ridged else g); total += amp; amp *= 0.5
    return out / total

def near(X, Z, segs):
    d = np.full(X.shape, 1e9)
    for x0, z0, x1, z1 in segs:
        ax, az = x1 - x0, z1 - z0; t = np.clip(((X - x0) * ax + (Z - z0) * az) / max(ax * ax + az * az, 1), 0, 1); d = np.minimum(d, np.hypot(X - x0 - t * ax, Z - z0 - t * az))
    return d

worn = {}
for I in json.load(open(DIR + 'list.json')):
    n1, size, N = I['n'] + 1, I['size'], SIZES[I['name']]; raw = np.fromfile(DIR + I['file'] + '.h', np.float32).reshape(n1, n1).astype(float); harrow = I['name'] == 'Harrow'
    M = 2 * I['n'] if harrow else I['n']                 # the grid the game will use
    cell = size / N; at = (np.arange(N) + 0.5) * cell; X, Z = np.meshgrid(at - size / 2, at - size / 2)
    spline = ni.map_coordinates(raw, [(Z + size / 2) / size * I['n'], (X + size / 2) / size * I['n']], order=3, mode='nearest')
    base = ni.map_coordinates(raw, [(Z + size / 2) / size * I['n'], (X + size / 2) / size * I['n']], order=1, mode='nearest')
    keep = np.ones((N, N))                                   # 0 where people have built, and nothing may move
    for t in I['towns']: keep *= smooth(520, 900, np.hypot(X - t['x'], Z - t['z']))
    for t in I['heads']: keep *= smooth(70, 260, np.hypot(X - t['x'], Z - t['z']))
    if not harrow:                                           # (what stands there, or is stood there by a mission: tools/landplaces.mjs; and the gorge from wall to wall)
        for t in I['places']: keep *= smooth(85, 210, np.hypot(X - t['x'], Z - t['z']))
        if I['gorge']: keep *= smooth(340, 620, near(X, Z, I['gorge']))
    if I['roads']: keep *= smooth(35, 160, near(X, Z, I['roads']))
    if I['field']:
        F = I['field']; dx, dz = X - F['x'], Z - F['z']; U, V = dx * F['ax'] + dz * F['az'], dz * F['ax'] - dx * F['az']
        keep *= smooth(0, 420, np.hypot(np.maximum(np.abs(U) - 760, 0), np.maximum(np.abs(V + 40) - 330, 0)))
        q = np.minimum(np.minimum(U - F['u'], F['u'] + F['size'] - U), np.minimum(V - F['v'], F['v'] + F['size'] - V)); keep *= 1 - 0.6 * smooth(0, 380, q)       # (the country round the airfield has gullies of its own, around.js)
    T = spline.copy()
    if harrow:                                               # bays and points along the shore, where the edge of its square had cut it straight
        d = ni.distance_transform_edt(spline > 0) * cell - ni.distance_transform_edt(spline <= 0) * cell
        bays = np.maximum(fbm(N, cell, 5, 1700, 3) * 1300 - 60, 0) + np.maximum(fbm(N, cell, 6, 460, 4) * 210, 0); s = d - np.minimum(bays, 560) * keep
        shore = np.where(s < 0, s * 0.055, s * 0.07 + 6 * smooth(0, 60, s) * smooth(-0.2, 0.5, fbm(N, cell, 7, 800, 3)) + (np.maximum(s, 0) / 105) ** 2.1)
        T = np.where(d > -1800, np.minimum(T, shore) + (T - np.minimum(T, shore)) * smooth(90, 620, s), T); T = np.where(keep > 0.02, T, spline)
    else:                                                    # and here buttresses and clefts in the cliffs, cut inward only: the shape as it is some way to one side, where that is lower
        k = {'cliffs': 95, 'gorge': 120}.get(I['kind'], 70); wx, wz = fbm(N, cell, 51, 420, 4) * k * 2 * keep, fbm(N, cell, 52, 420, 4) * k * 2 * keep
        side = ni.map_coordinates(raw, [(Z + wz + size / 2) / size * I['n'], (X + wx + size / 2) / size * I['n']], order=3, mode='nearest'); T = np.where(keep > 0.02, np.minimum(T, np.maximum(side, -14)), spline)
    dry = smooth(2, 26, T); land = keep * dry
    if I['kind'] == 'north': ice = np.fromfile(DIR + I['file'] + '.ice', np.uint8).reshape(n1, n1) / 255.; land *= 1 - ni.map_coordinates(ice, [(Z + size / 2) / size * I['n'], (X + size / 2) / size * I['n']], order=1)
    slope0 = np.hypot(*np.gradient(ni.gaussian_filter(T, 90 / cell), cell))
    if harrow: T = T + land * ((lambda w: ni.gaussian_filter(T, 62 / cell) * (1 - w) + ni.gaussian_filter(T, 28 / cell) * w)(smooth(420, 800, T)) - T)      # (the old grid's own squares go)
    T = T + land * (4 + 0.075 * np.clip(T, 0, 900)) * (0.35 + 0.65 * smooth(0.05, 0.5, slope0)) * (fbm(N, cell, 21, 760, 5, True) * 1.5 + fbm(N, cell, 22, 190, 4) * 0.75 + (fbm(N, cell, 23, 1300, 2) * 1.6 if harrow else 0))
    h, moved, rnd = T.copy(), np.zeros((N, N)), np.random.RandomState(3)
    talus = cell * (1.05 + 1.3 * smooth(-0.35, 0.35, fbm(N, cell, 31, 500, 4)) + 2.2 * smooth(0.45, 1.3, slope0))
    bare = np.zeros((N, N))
    # hard rock and soft: whole buttresses that hardly wear, beds that stand out as steps, and the valleys where it is rotten (or every steep face is cut into even flutes)
    lump = fbm(N, cell, 61, 820, 3) + 0.6 * fbm(N, cell, 62, 300, 2); beds = np.sin((T + 0.16 * X + 0.10 * Z + 90 * fbm(N, cell, 63, 700, 3)) / 21.0) + 0.7 * np.sin((T + 0.16 * X + 0.10 * Z) / 9.3 + 2)
    soft = np.exp(3.2 * lump) * np.where(beds > 0.55, 0.22, 1.25); soft = soft / soft.mean()
    for it in range(70):
        if it % 8 == 0: bare = smooth(0.55, 1.0, np.hypot(*np.gradient(ni.gaussian_filter(h, 25 / cell), cell)))
        f, order, rec = drain(h, rnd.rand(1 << 16)); breach(h, order, rec, land, 9.0); h = np.where(land > 0, h + 0.03 * np.minimum(f - h, 40) * land, h)
        A = cut(h, order, rec, 0.014 * (cell / 12), 0.5, cell, land, soft)
        h += (T - h) * 0.026
        if it in (44, 56): sl = np.hypot(*np.gradient(ni.gaussian_filter(h, 30 / cell), cell)); up = land * smooth(0.45, 1.0, sl) * (17 if it == 44 else 12) * (1 + 1.1 * smooth(450, 900, h)) * fbm(N, cell, 40 + it, 230 if it == 44 else 105, 3, True); h += up; T = T + up; talus = np.maximum(talus, cell * (1.5 + 1.6 * smooth(0.5, 1.1, sl)))
        moved *= 0.95; h = slide(h, talus, land, moved); h += 0.045 * land * (1 - 0.9 * bare) * ni.laplace(h)
    h = T + (h - T) * smooth(0, 0.3, land)
    if I['peak'] and harrow: h = np.where(h > 0, h + (I['peak'] - 1 - h.max()) * (np.maximum(h, 0) / h.max()) ** 2.5, h)
    print(I['name'], 'moved by', np.abs(h - spline)[spline > 5].mean().round(1), 'm on average, at most', np.abs(h - spline).max().round(0), 'peak', h.max().round(0), flush=True)
    if True:                                                 # the heights of the grid: squeezed into a byte each, fine near nothing and coarse far from it
        c = np.arange(M + 1) * size / M / cell - 0.5; g = ni.map_coordinates(ni.gaussian_filter(h, 0.5), np.meshgrid(c, c, indexing='ij'), order=1, mode='nearest')
        half = np.arange(M + 1) * (I['n'] / M); was = ni.map_coordinates(raw, np.meshgrid(half, half, indexing='ij'), order=1, mode='nearest')
        k2 = ni.map_coordinates(keep, np.meshgrid(c, c, indexing='ij'), order=1, mode='nearest'); r = np.where(k2 > 0.004, g - was, 0); r[was < -14] = 0
        if not harrow: r = np.where(was <= 0.5, np.minimum(r, 0), r)                   # (nothing comes up out of the sea)
        if I['kind'] == 'north': r = np.clip(r, -240, 80)
        top = np.abs(r).max(); q = np.round(np.sign(r) * np.sqrt(np.abs(r) / top) * 127).astype(np.int8); worn[I['name']] = (M, round(float(top), 3), q)
        np.save('/tmp/bakeland/' + I['file'] + '-g.npy', was + np.sign(q) * (q / 127.) ** 2 * top)
    fine = np.where(np.maximum(h, spline) < -8, spline, h); gz, gx = np.gradient(fine, cell)
    comp = lambda s: np.clip(128 + 127 * np.sign(s) * np.sqrt(np.minimum(np.abs(s), 6) / 6), 0, 255)
    spur = (fine - ni.gaussian_filter(fine, 55 / cell)) / 9 + 0.5 * (fine - ni.gaussian_filter(fine, 160 / cell)) / 26; run = smooth(np.log(cell * cell * 60), np.log(cell * cell * 6000), np.log(A)) * land
    hollow = np.clip(np.tanh(spur) - 0.85 * ni.gaussian_filter(run, 0.8), -1, 1)
    hidden = np.zeros((N, N))                                # how much of the sky the ground round about hides
    P = np.pad(fine, 40, mode='edge')
    for a in range(12):
        best = np.zeros((N, N)); ca, sa = np.cos(a * np.pi / 6), np.sin(a * np.pi / 6)
        for r in (1.5, 3, 5, 8, 13, 21, 34): best = np.maximum(best, (P[40 + int(round(sa * r)):, 40 + int(round(ca * r)):][:N, :N] - fine) / (r * cell))
        hidden += best / np.sqrt(1 + best * best)
    sky = np.clip(1 - 1.25 * hidden / 12, 0.15, 1)
    raw1 = (lambda f: (lambda a, b: np.clip((-b * -0.5 + 0.75 + a * 0.45) / np.sqrt(1 + a * a + b * b), 0, 1))(*np.gradient(f, cell)))(spline); Image.fromarray(np.where(spline > 0, 40 + 215 * raw1, 20).astype(np.uint8)).save(f"/tmp/bakeland/{I['file']}-was.png")
    sheet = np.block([[comp(gx), comp(gz)], [128 + 127 * hollow, 255 * sky]]).round().astype(np.uint8)
    Image.fromarray(sheet, 'L').save(OUT + f"art/worn-{I['file']}.webp", quality=80, method=6)
    lamb = np.clip((-gx * -0.5 + 0.75 + gz * 0.45) / np.sqrt(1 + gx * gx + gz * gz), 0, 1) * (0.35 + 0.65 * sky); Image.fromarray(np.where(fine > 0, 40 + 215 * lamb, 20).astype(np.uint8)).save(f"/tmp/bakeland/{I['file']}.png")
if worn:
    import re
    old = {k: (int(m), float(t), np.frombuffer(base64.b64decode(q), np.int8)) for k, m, t, q in re.findall(r"'([^']+)': \{ n: (\d+), top: ([\d.]+), moved: '([^']+)'", open(OUT + 'src/land-worn-data.js').read())}      # (islands not baked this time stay as they were)
    worn = {k: {**old, **worn}[k] for k in SIZES if k in old or k in worn}
    with open(OUT + 'src/land-worn-data.js', 'w') as f:
        f.write('// Written by tools/bakeland.mjs, not by hand: how far rain and rivers have moved each point of an island\'s grid (land-worn.js reads it).\nexport const WORN = {\n')
        for k, (m, top, q) in worn.items(): f.write(f"  '{k}': {{ n: {m}, top: {top}, moved: '{base64.b64encode(q.tobytes()).decode()}' }},\n")
        f.write('};\n')
