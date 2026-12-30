# The cow of mission 84 as a solid: a sum of soft-joined muscles and bones, cut into triangles, thinned out, and written down as numbers (src/cow-shape.js).
#   python3 tools/cowmake.py          (needs numpy, scikit-image, fast-simplification; writes src/cow-shape.js anew and keeps the coat that is in it)
# x forward, y up, z > 0 the side turned to the pilot. The ground is at y = -5.25, the withers at 2.2: about five times a real one's meters.
import numpy as np, sys
from skimage import measure
import fast_simplification as fs
H = 0.065
X, Y, Z = np.meshgrid(np.arange(-7.4, 8.6, H), np.arange(-5.5, 4.3, H), np.arange(-3.0, 3.6, H), indexing='ij'); X, Y, Z = (a.astype(np.float32) for a in (X, Y, Z))
TURN = 24          # (degrees: it looks at whoever flies by)
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def bend(x, y, z, a=TURN, x0=3.0, x1=5.4):          # the neck turns, the head with it
    t = np.clip((x - x0) / (x1 - x0), 0, 1); t = t * t * (3 - 2 * t) * np.radians(a); c, s = np.cos(t), np.sin(t); u = x - 3.6; return 3.6 + u * c + z * s, y, -u * s + z * c
def ell(P, c, r, rot=0.0, yaw=0.0):
    x, y, z = P[0] - c[0], P[1] - c[1], P[2] - c[2]
    if yaw: a = np.radians(yaw); x, z = x * np.cos(a) + z * np.sin(a), -x * np.sin(a) + z * np.cos(a)
    if rot: a = np.radians(rot); x, y = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a)
    k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2) + 1e-6; return np.where(k0 < 1e-3, -min(r), k0 * (k0 - 1) / k1)
def cone(P, a, b, ra, rb, sy=1.0, sz=1.0, sx=1.0):          # a round bone from a to b, thick ra and rb; sy, sz: flattened that way
    a, b = np.array(a, float), np.array(b, float); d = b - a; q = d * np.array([sx, sy, sz]); x, y, z = (P[0] - a[0]) * sx, (P[1] - a[1]) * sy, (P[2] - a[2]) * sz
    h = np.clip((x * q[0] + y * q[1] + z * q[2]) / (q @ q), 0, 1); return (np.sqrt((x - h * q[0]) ** 2 + (y - h * q[1]) ** 2 + (z - h * q[2]) ** 2) - (ra + (rb - ra) * h)) / max(1.0, 0.75 * max(sx, sy, sz))
def solid(P):
    N = bend(*P); A = (P[0], P[1], np.abs(P[2])); B = (N[0], N[1], np.abs(N[2]))
    # ---- the trunk: a deep barrel, a flat back, a wide bony rump
    d = ell(P, (0.0, 0.0, 0), (3.7, 2.08, 1.90)); d = smin(d, ell(P, (-0.7, -0.35, 0), (2.5, 1.95, 1.98)), 0.4); d = smin(d, ell(P, (2.1, 0.12, 0), (1.85, 2.02, 1.42)), 0.6); d = smin(d, ell(P, (-2.9, 0.72, 0), (1.72, 1.32, 1.42)), 0.6)
    d = smin(d, cone(P, (2.6, 1.62, 0), (-3.9, 1.52, 0), 0.56, 0.50, 1.0, 0.72), 0.45); d = smin(d, ell(P, (2.55, 1.72, 0), (0.95, 0.52, 0.42)), 0.35)          # spine, withers
    d = smin(d, cone(A, (-2.25, 1.50, 1.16), (-4.20, 1.18, 0.62), 0.36, 0.30), 0.42); d = smin(d, ell(A, (-2.18, 1.60, 1.20), (0.36, 0.26, 0.30)), 0.30); d = smin(d, cone(A, (-0.55, 1.05, 1.42), (0.25, -0.75, 1.66), 0.28, 0.22), 0.70)          # hook bones, pin bones
    d = smin(d, cone(A, (-3.0, 0.45, 0.92), (-2.70, -1.15, 1.08), 0.98, 0.62), 0.45); d = smin(d, cone(A, (-3.85, 0.75, 0.72), (-3.72, -1.45, 0.88), 0.62, 0.36), 0.40)          # thigh
    d = smin(d, cone(A, (2.05, 1.40, 0.80), (3.12, -0.35, 1.02), 0.46, 0.66), 0.55); d = smin(d, cone(A, (3.12, -0.40, 1.02), (2.50, -1.40, 1.04), 0.62, 0.55), 0.50)          # shoulder blade, upper arm
    d = smin(d, ell(P, (3.25, -1.12, 0), (0.95, 0.82, 0.62)), 0.45)          # brisket
    d = smax(d, -ell(A, (-1.42, 1.02, 2.02), (0.60, 0.74, 0.48)), 0.60)          # the hollow before the hip
    d = smax(d, -ell(P, (-3.6, 2.42, 0.0), (0.6, 0.30, 0.55)), 0.35)
    # ---- the neck and its loose skin
    d = smin(d, cone(N, (3.0, 0.52, 0), (5.35, 2.62, 0), 1.52, 0.86, 1.0, 1.62), 0.55); d = smin(d, cone(N, (3.55, -1.25, 0), (5.35, 1.55, 0), 0.62, 0.34, 1.0, 3.2), 0.35)
    # ---- the head: a long wedge, a dished face, a broad muzzle
    h = ell(N, (5.86, 2.90, 0), (0.86, 0.52, 0.62), -37); h = smin(h, cone(N, (6.00, 2.74, 0), (7.20, 1.86, 0), 0.54, 0.43, 1.0, 0.98), 0.25); h = smin(h, cone(B, (5.78, 2.20, 0.27), (6.95, 1.48, 0.16), 0.40, 0.26), 0.25)          # skull, face, jaw
    h = smin(h, ell(N, (5.48, 3.25, 0), (0.28, 0.26, 0.48), -20), 0.20); h = smin(h, ell(N, (7.32, 1.72, 0), (0.42, 0.45, 0.56), -34), 0.20); h = smin(h, ell(N, (7.10, 1.38, 0), (0.42, 0.24, 0.40), -34), 0.20)          # the ridge between the ears, muzzle, lower lip
    h = smin(h, ell(B, (6.12, 2.94, 0.50), (0.30, 0.17, 0.17), -36), 0.14); h = smax(h, -ell(B, (7.66, 1.93, 0.27), (0.13, 0.10, 0.08), 20), 0.05); h = smax(h, -ell(B, (6.62, 2.20, 0.78), (0.55, 0.16, 0.22), -36), 0.22)          # brow, nostrils, the hollow of the cheek
    h = smin(h, ell(B, (6.20, 2.86, 0.575), (0.165, 0.145, 0.105)), 0.03)          # eyes
    e = cone(B, (5.50, 3.02, 0.50), (5.36, 2.98, 1.12), 0.15, 0.33, 1.0, 1.0, 2.3); e = smin(e, cone(B, (5.36, 2.98, 1.12), (5.18, 2.74, 1.72), 0.33, 0.10, 1.0, 1.0, 2.3), 0.10); e = smax(e, -ell(B, (5.52, 2.96, 1.14), (0.15, 0.20, 0.46), 0, 0), 0.08); h = smin(h, e, 0.12)
    d = smin(d, h, 0.30)
    # ---- the legs: [foot forward or back] elbow, knee, cannon, fetlock, pastern, hoof
    def hoof(d, x, z): t = cone(P, (x, -4.84, z), (x + 0.12, -5.20, z), 0.31, 0.40); t = smax(t, -(P[1] + 5.25), 0.03); t = smax(t, 0.035 - np.maximum(np.abs(P[2] - z), (x + 0.02 - P[0])), 0.04); return smin(d, t, 0.06)
    for z, k in ((1.0, 0.42), (-1.0, -0.22)):          # fore
        s = lambda y: k * max(0.0, (-1.3 - y) / 3.7)
        l = cone(P, (2.52, -1.35, z * 1.06), (2.74 + s(-3.0), -3.0, z), 0.52, 0.30); l = smin(l, ell(P, (2.80 + s(-3.12), -3.12, z), (0.30, 0.40, 0.31)), 0.14); l = smin(l, cone(P, (2.76 + s(-3.4), -3.4, z), (2.72 + s(-4.35), -4.35, z), 0.235, 0.22, 1, 1.05), 0.14); l = smin(l, ell(P, (2.71 + s(-4.45), -4.45, z), (0.29, 0.26, 0.27)), 0.10)
        l = smin(l, cone(P, (2.74 + s(-4.5), -4.5, z), (2.84 + s(-4.92), -4.92, z), 0.23, 0.25), 0.10); l = hoof(l, 2.82 + s(-4.9), z); l = smin(l, ell(P, (2.46 + s(-4.6), -4.62, z), (0.10, 0.12, 0.20)), 0.06); d = smin(d, l, 0.22)
    for z, k in ((1.02, -0.50), (-1.02, 0.30)):          # hind
        s = lambda y: k * max(0.0, (-1.2 - y) / 3.8)
        l = cone(P, (-2.72, -1.05, z * 1.06), (-3.92 + s(-2.7), -2.72, z), 0.66, 0.30); l = smin(l, cone(P, (-3.72, -1.30, z * 0.9), (-4.30 + s(-2.5), -2.50, z), 0.34, 0.14), 0.22); l = smin(l, ell(P, (-4.02 + s(-2.8), -2.80, z), (0.35, 0.44, 0.29)), 0.14); l = smin(l, ell(P, (-4.34 + s(-2.6), -2.58, z), (0.17, 0.22, 0.16)), 0.12)
        l = smin(l, cone(P, (-4.02 + s(-3.1), -3.1, z), (-3.88 + s(-4.35), -4.35, z), 0.265, 0.235, 1, 1.08), 0.14); l = smin(l, ell(P, (-3.86 + s(-4.45), -4.45, z), (0.30, 0.27, 0.28)), 0.10); l = smin(l, cone(P, (-3.83 + s(-4.5), -4.5, z), (-3.72 + s(-4.92), -4.92, z), 0.24, 0.26), 0.10); l = hoof(l, -3.74 + s(-4.9), z); l = smin(l, ell(P, (-4.12 + s(-4.6), -4.62, z), (0.10, 0.12, 0.20)), 0.06); d = smin(d, l, 0.22)
    # ---- the udder, its four quarters
    u = ell(A, (-2.05, -1.72, 0.34), (0.78, 0.86, 0.52)); u = smin(u, ell(A, (-2.85, -1.62, 0.34), (0.66, 0.84, 0.50)), 0.16); u = smin(u, cone(A, (-1.90, -2.40, 0.42), (-1.86, -2.86, 0.46), 0.14, 0.085), 0.10); u = smin(u, cone(A, (-2.80, -2.30, 0.36), (-2.80, -2.74, 0.38), 0.13, 0.085), 0.10); d = smin(d, u, 0.16)
    # ---- the tail, blown out a little, and its tuft
    T = [(-4.20, 1.72, 0.0, 0.24), (-4.72, 1.42, 0.03, 0.17), (-5.10, 0.55, 0.10, 0.13), (-5.35, -0.55, 0.20, 0.11), (-5.62, -1.45, 0.26, 0.12)]; t = None
    for a, b in zip(T, T[1:]): c = cone(P, a[:3], b[:3], a[3], b[3]); t = c if t is None else smin(t, c, 0.08)
    t = smin(t, cone(P, (-5.64, -1.45, 0.26), (-5.95, -2.35, 0.24), 0.17, 0.34), 0.14); t = smin(t, cone(P, (-5.95, -2.35, 0.24), (-6.45, -3.20, 0.16), 0.33, 0.06), 0.08); return smin(d, t, 0.14)
P = (X, Y, Z); F = solid(P); v, f, _, _ = measure.marching_cubes(F, 0.0, spacing=(H, H, H)); v += [X[0, 0, 0], Y[0, 0, 0], Z[0, 0, 0]]
want = int(sys.argv[1]) if len(sys.argv) > 1 else 4200; w, g = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_count=want, agg=4)
def at(p): return solid(tuple(p[:, i].astype(np.float64) for i in range(3)))
for _ in range(2):          # (back onto the true skin)
    e = 0.01; n = np.stack([at(w + e * np.eye(3)[i]) - at(w - e * np.eye(3)[i]) for i in range(3)], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; w = w - n * np.clip(at(w), -0.05, 0.05)[:, None]
e = 0.03; n = np.stack([at(w + e * np.eye(3)[i]) - at(w - e * np.eye(3)[i]) for i in range(3)], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
c = np.cross(w[g[:, 1]] - w[g[:, 0]], w[g[:, 2]] - w[g[:, 0]]); flip = (c * n[g].mean(1)).sum(1) < 0; g[flip] = g[flip][:, ::-1]
ao = np.zeros(len(w))          # how open to the sky each point is
for r, k in ((0.15, 1.0), (0.4, 0.8), (0.9, 0.6), (1.7, 0.35)): ao += k * np.clip(at(w + n * r) / r, 0, 1)
ao /= 2.75; print('raw', len(v), 'kept', len(w), 'points', len(g), 'triangles', 'ao', ao.min().round(2), ao.max().round(2), 'box', w.min(0).round(2), w.max(0).round(2))
# ---- written down
import base64, os, re
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'cow-shape.js'); coat = re.search(r'glsl \*/`\n(.*)\n`;', open(OUT).read(), re.S).group(1)
v, f = w, g
# (points in the order the triangles ask for them: kinder to a phone's graphics chip, and to the zip)
order = {}; tri = []
c = v[f].mean(1); f = f[np.lexsort((np.round(c[:, 1] * 2), np.round(c[:, 0])))]
for t in f: tri.append([order.setdefault(int(i), len(order)) for i in t])
k = np.array(sorted(order, key=order.get)); v, n, ao = v[k], n[k], ao[k]; f = np.array(tri)
raw = np.round(v * 4000).astype('<i2').tobytes() + np.clip(np.round(n * 127), -127, 127).astype('i1').tobytes() + np.round(np.clip(ao, 0, 1) * 255).astype('u1').tobytes(); raw += b'\0' * (len(raw) % 2) + f.astype('<u2').tobytes()
s = base64.b64encode(raw).decode()
open(OUT, 'w').write(f"""// Doris: the one cow the tornado of mission 84 carries round (src/tornado-look.js). A true cow's build: barrel, withers, hips, hocks, split hooves, udder and all; {len(v)} points, {len(f)} triangles.
// Made by tools/cowmake.py out of soft-joined bones and muscles; not written by hand. x forward, y up, z the side she turns to whoever flies by; the ground under her hooves is y = -5.25.   No page in it: it runs in Node.
export const POINTS = {len(v)}, TRIANGLES = {len(f)};
const DATA = '{s}';
export function cow() {{
  const t = atob(DATA), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); const n = POINTS, q = new Int16Array(b.buffer, 0, n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = q[i] / 4000;
  const N = new Int8Array(b.buffer, n * 6, n * 3), O = new Uint8Array(b.buffer, n * 9, n), skin = new Int8Array(n * 4), m = n * 10; for (let i = 0; i < n; i++) {{ skin[i * 4] = N[i * 3]; skin[i * 4 + 1] = N[i * 3 + 1]; skin[i * 4 + 2] = N[i * 3 + 2]; skin[i * 4 + 3] = O[i] >> 1; }}
  return {{ pos, skin, idx: new Uint16Array(b.buffer, m + (m % 2), TRIANGLES * 3) }};          // skin: which way it faces, and how open to the sky it is
}}
export const COAT = /* glsl */`
{coat}
`;
""")
print(len(s), len(v), len(f))
