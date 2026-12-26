"""See bakeburns.mjs. python3 bakeburns.py <heights> <points a side> <metres apart> <picture in> <picture out> <a map to look at>"""
import sys, heapq, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation
f, n, cell, src, out, look = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), *sys.argv[4:7]
h = np.fromfile(f, np.float32).reshape(n, n).astype(float); im = np.asarray(Image.open(src).convert('L')).copy(); b = im[n:, :n] / 255.0
z = gaussian_filter(h, 1.0) + 14 * gaussian_filter(b, 0.8)                 # (the beds the rain has cut, as the picture has them, lead the water)
sea = h < 1.0; to = np.full(n * n, -1); done = sea.ravel().copy(); order = []; Z = z.ravel().tolist(); H = []
for o in np.flatnonzero(done): heapq.heappush(H, (Z[o], int(o)))
R = np.random.default_rng(3).random(n * n) * 0.4; near = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1)]
while H:                                                                    # from the shore up: each point drains to the one it was reached from
    v, o = heapq.heappop(H); order.append(o); y, x = divmod(o, n)
    for dx, dy in near:
        a, c = x + dx, y + dy
        if 0 <= a < n and 0 <= c < n and not done[p := c * n + a]: done[p] = True; to[p] = o; heapq.heappush(H, (max(Z[p] + R[p], v + 1e-4), p))
area = np.ones(n * n) * cell * cell / 1e6
for o in reversed(order):
    if to[o] >= 0: area[to[o]] += area[o]
least = 0.10; wet = (area > least) & ~sea.ravel() & (h.ravel() > 1.5)
main = np.full(n * n, -1); best = np.zeros(n * n)                           # (which of those above it is the larger)
for o in np.flatnonzero(wet):
    t = to[o]
    if t >= 0 and area[o] > best[t]: best[t] = area[o]; main[t] = o
px = (np.arange(n * n) % n).astype(float); py = (np.arange(n * n) // n).astype(float); W = np.flatnonzero(wet)
for _ in range(5):                                                          # the line smoothed: it was a stair of points
    d, u = to[W], main[W]; u = np.where(u >= 0, u, W); px[W], py[W] = 0.5 * px[W] + 0.25 * (px[d] + px[u]), 0.5 * py[W] + 0.25 * (py[d] + py[u])
# (and on gentle ground it wanders, as water does: in bends of some 130 m, and wider ones on the flat. Without them the burns ran down the plains as if ruled)
gy, gx = np.gradient(gaussian_filter(h, 2.0), cell); gentle = 1.0 / (1.0 + (gaussian_filter(np.hypot(gx, gy), 2.0) / 0.17) ** 2); G = np.random.default_rng(11)
def bends(metres):
    v = gaussian_filter(G.standard_normal((n, n)), metres / cell / 4.4, mode='wrap'); return v / v.std()
shore = np.clip((h - 1.5) / 5.0, 0, 1)
wander = [((4 + 20 * gentle) * bends(150) * 0.8 + 46 * gentle * bends(430) * 0.8) * (0.25 + 0.75 * shore) / cell for _ in 'xy']
px[W], py[W] = px[W] + wander[0].ravel()[W], py[W] + wander[1].ravel()[W]
sd = np.full((n, n), 1e9); far = 40.0; m = int(far / cell) + 2
for o in W[np.argsort(area[W])]:                                            # metres to its left or right, the larger burns last
    t = to[o]; x0, y0, x1, y1 = px[o], py[o], px[t], py[t]; ex, ey = x1 - x0, y1 - y0; l = np.hypot(ex, ey)
    if l < 1e-3: continue
    a0, a1, c0, c1 = max(0, int(min(x0, x1)) - m), min(n, int(max(x0, x1)) + m + 1), max(0, int(min(y0, y1)) - m), min(n, int(max(y0, y1)) + m + 1)
    X, Y = np.meshgrid(np.arange(a0, a1), np.arange(c0, c1)); k = np.clip(((X - x0) * ex + (Y - y0) * ey) / l ** 2, 0, 1); qx, qy = X - x0 - k * ex, Y - y0 - k * ey
    d = np.hypot(qx, qy) * cell; s = np.where(ex * (Y - y0) - ey * (X - x0) >= 0, 1.0, -1.0) * d; P = sd[c0:c1, a0:a1]; new = d < np.abs(P); P[new] = s[new]
has = np.abs(sd) < far
b2 = np.where(has, 0.1 + 0.1 * np.clip(sd / far, -1, 1), np.maximum(b, 0.205))
rim = binary_dilation(has & (sd < 0), np.ones((3, 3), bool), 2) & ~has; b2[rim] = np.maximum(b2[rim], 0.36)      # (on the side where b falls to nought it must climb out steeply, or the shader took the rim for a second burn)
im[n:, :n] = np.clip(b2 * 255 + 0.5, 0, 255).astype(np.uint8); Image.fromarray(im).save(out, quality=93, method=6)
g = np.clip(h / max(h.max(), 1), 0, 1) ** 0.6; M = np.stack([g * 0.8, g * 0.9, g * 0.7], -1); M[sea] = (0.1, 0.2, 0.4); M[np.abs(sd) < cell * 0.7] = (0.3, 0.8, 1); Image.fromarray((M * 255).astype(np.uint8)).save(look)
print(out, 'burns', round(float(np.hypot(px[W] - px[to[W]], py[W] - py[to[W]]).sum() * cell / 1000), 1), 'km; the largest drains', round(float(area[W].max()), 2), 'sq km')
