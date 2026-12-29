#!/usr/bin/env python3
# The trees of the Thousand Mouths, grown leaf by leaf and looked at from the side and from above (LAND, round 35):
#   python3 tools/bakejungle.py [crowns] [heads] [roof]     writes art/delta-crowns.webp and art/delta-heads-2.webp (sixteen trees each, four by four) and art/delta-roof-2.webp (240 m of roof that goes on where it began)
#   ... look                                                writes shots/jungle-*.png as well: lit, to look at
# Each picture is four grey ones, two by two (src/picture-slices.js takes them apart): which way a leaf faces (right, up; of the roof: east, south), how much sky it sees, and (heads) how much of the point it covers or (roof) which tree it is.
# crowns, rows 0 and 1: the eight makes of the roof from the side (round 37: before that there were four, all of one size and heaps of balls, and the forest was broccoli), rows 2 and 3: the same from above
# heads, row 0: four that stand a little over the others from the side, row 1: the same from above, row 2: giants (umbrella, with lianas, a ragged one, a dead one), row 3: the bank (mangrove on its roots, a curtain of lianas, a fallen tree, reeds and big leaves)
import sys, os
import numpy as np
from numba import njit
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
rng = np.random.default_rng(35)

# ---- a tree: a list of leaves. x, y (up), z; which way it faces; which way it points; how long; how light; 1: wood
class Tree:
    def __init__(s): s.L = []
    def add(s, P, N, D, R, T, W=None):
        n = len(P); s.L.append(np.column_stack([P, N, D, np.broadcast_to(R, n), np.broadcast_to(T, n), np.zeros(n) if W is None else np.broadcast_to(W, n)]))
    # (`side`, `foot`: past so many metres to the side, and below that height, leaves are left out, more and more of them and more here than there: nothing may end in the picture's own straight edge)
    def all(s, side=None, foot=None):
        L = np.concatenate(s.L).astype(np.float32); keep = np.ones(len(L), bool); f = rng.normal(size=8)
        if side: keep &= np.abs(L[:, 0]) < side + 0.55 * np.sin(L[:, 1] * 1.7 + f[0]) + 0.4 * np.sin(L[:, 1] * 4.1 + f[1]) + 0.5 * rng.normal(size=len(L)) * 0.5
        if foot is not None: keep &= L[:, 1] > foot + 0.09 * L[:, 0] ** 2 * (0.5 + 0.5 * abs(f[4])) + 0.9 * np.sin(L[:, 0] * 1.1 + f[2]) + 0.6 * np.sin(L[:, 0] * 2.9 + f[3]) + 0.45 * rng.normal(size=len(L))
        return L[keep]
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6)
def ball(n): return unit(rng.normal(size=(n, 3)))
# a heap of twigs over a lobe (an egg: its middle, its half sizes): every twig a handful of leaves in a flat fan, hanging a little
def lobe(t, c, r, twigs, leaves=26, size=(0.09, 0.17), up=0.35, light=1.0, low=-0.35, fan=0.46):
    d = ball(int(twigs * 1.6)); d = d[d[:, 1] > low][:twigs]; n = len(d); f = rng.normal(size=(5, 3)); q = 0.84 + 0.22 * rng.random((n, 1)) + 0.13 * np.sin(d @ f.T * 2.6 + f[:, 0]).sum(1, keepdims=True) / 1.6; C = np.asarray(c) + d * np.asarray(r) * q; g = unit(d / np.asarray(r)); g = unit(g + [0, up, 0])
    k = np.repeat(np.arange(n), leaves); m = len(k); a = ball(m); G = g[k]; a = a - 0.75 * G * (a * G).sum(1, keepdims=True); P = C[k] + a * fan * (0.3 + 0.8 * rng.random((m, 1))) - np.array([0, 1, 0]) * 0.12 * rng.random((m, 1))
    N = unit(G * 0.9 + ball(m) * 0.75); D = unit(a + [0, -0.35, 0]); tw = 0.82 + 0.36 * rng.random(n)
    t.add(P, N, D, size[0] + (size[1] - size[0]) * rng.random(m), light * tw[k] * (0.85 + 0.3 * rng.random(m)))
# a bough: short lengths of wood from a to b, bent
def bough(t, a, b, r0, r1, sag=0.0, tone=0.75, crook=0.12):
    a = np.asarray(a, float); b = np.asarray(b, float); n = max(6, int(np.linalg.norm(b - a) / max(r1, 0.05) / 0.7)); u = np.linspace(0, 1, n)[:, None]; l = np.linalg.norm(b - a); off = ball(1) * crook * l
    P = a + (b - a) * u + off * np.sin(u * np.pi) - np.array([0, 1, 0]) * sag * np.sin(u * np.pi); R = r0 + (r1 - r0) * u[:, 0]
    for k in range(9): d = ball(n); t.add(P + d * R[:, None] * 0.7, unit(d + [0, 0.3, 0]), np.broadcast_to(unit(b - a), (n, 3)), R * 0.8, tone * (0.70 + 0.6 * rng.random(n)), 1)
    return P
# lianas and hanging roots: a string that sags or hangs, with leaves on it
def vine(t, a, length, leafy=1.0, sway=0.4, tone=0.8):
    n = int(length / 0.10); u = np.linspace(0, 1, n); s = rng.normal(size=2) * sway; P = np.asarray(a) + np.column_stack([s[0] * np.sin(u * 2.2), -length * u, s[1] * np.sin(u * 2.2)]); t.add(P, unit(rng.normal(size=(n, 3)) + [0, 0, 0.4]), np.broadcast_to([0, -1, 0], (n, 3)), 0.055, 0.45 * tone, 1)
    m = int(n * 3.2 * leafy); k = rng.integers(0, n, m); t.add(P[k] + rng.normal(size=(m, 3)) * 0.13, unit(rng.normal(size=(m, 3)) + [0, 0.7, 0]), unit(rng.normal(size=(m, 3)) + [0, -1.2, 0]), 0.10 + 0.13 * rng.random(m), tone * (0.7 + 0.6 * rng.random(m)))

# a slow unevenness, plain sums of waves: the same place gives the same number
class Rough:
    def __init__(s, n=7): s.a = rng.random((3, n)) * 6.283; s.w = np.stack([unit(rng.normal(size=(n, 2))) * (0.7 + 0.6 * rng.random((n, 1))) for _ in range(3)])
    def at(s, x, z, size, k=0): return np.sin((np.outer(x, s.w[k, :, 0]) + np.outer(z, s.w[k, :, 1])) * 6.283 / size + s.a[k]).mean(1) * 1.6
# twigs at C that look along g: each a flat fan of leaves (what `lobe` does for its egg)
def sprays(t, C, g, leaves=22, size=(0.08, 0.15), fan=0.44, light=1.0, loose=0.55, droop=0.35, own=0.18):
    n = len(C); k = np.repeat(np.arange(n), leaves); m = len(k); a = ball(m); G = g[k]; a = a - 0.75 * G * (a * G).sum(1, keepdims=True); P = C[k] + a * fan * (0.3 + 0.8 * rng.random((m, 1))) - np.array([0, 1, 0]) * 0.12 * rng.random((m, 1))
    N = unit(G + ball(m) * loose); D = unit(a + [0, -droop, 0]); tw = 1 - own + 2 * own * rng.random(n)
    t.add(P, N, D, size[0] + (size[1] - size[0]) * rng.random(m), np.broadcast_to(light, n)[k] * tw[k] * (0.88 + 0.24 * rng.random(m)))
# a crown as it is from above: no heap of balls but one roof of twigs, uneven at every size, parted by dark clefts between its great boughs, its rim torn
#   R: how wide, high: from the rim to the top, flat: how level the top is, boughs, cleft: how deep it goes down between them, rough, thin: how much of it is missing
def dome(t, R, high, n, c=(0, 0, 0), flat=2.2, boughs=9, cleft=0.9, rough=0.55, thin=0.0, deep=0.45, wood=0.0, each=0.7, **leaf):
    q = Rough(); f = rng.random(4) * 6.283; k = np.arange(boughs) + 0.5; a = k * 2.4 + rng.random(boughs); d = 0.92 * (k / boughs) ** 0.55; B = np.column_stack([np.cos(a) * d, np.sin(a) * d]) + 0.10 * rng.normal(size=(boughs, 2)); up = each * rng.normal(size=boughs)
    def rim(th): return 1 + 0.10 * np.sin(2 * th + f[0]) + 0.08 * np.sin(3 * th + f[1]) + 0.06 * np.sin(5 * th + f[2]) + 0.05 * np.sin(9 * th + f[3])
    def tall(x, z):
        r = np.hypot(x, z) / (R * rim(np.arctan2(z, x))); D = np.hypot(x[:, None] / R - B[:, 0], z[:, None] / R - B[:, 1]) * (1 + 0.10 * q.at(x, z, 2.1, 2))[:, None]; o = np.sort(D, 1); w = np.clip((o[:, 1] - o[:, 0]) / 0.30, 0, 1); w = w * w * (3 - 2 * w); own = up[np.argmin(D, 1)]
        return high * (1 - np.minimum(r, 1.25) ** flat) + own * w - cleft * (1 - w) - 0.35 * cleft * np.minimum(o[:, 0] / 0.35, 1.4) ** 2 + rough * (0.75 * q.at(x, z, 2.6) + 0.5 * q.at(x, z, 1.15, 1)), r
    th = rng.random(n) * 6.283; ro = np.sqrt(rng.random(n)) * 1.04; x = np.cos(th) * ro * R * rim(th); z = np.sin(th) * ro * R * rim(th); y, r = tall(x, z); e = 0.35; gx = (tall(x + e, z)[0] - tall(x - e, z)[0]) / (2 * e); gz = (tall(x, z + e)[0] - tall(x, z - e)[0]) / (2 * e); g = unit(np.column_stack([-gx, np.full(n, 1.15), -gz]))
    y = y - deep * rng.exponential(size=n); keep = rng.random(n) > thin * np.clip(0.5 + 1.1 * q.at(x, z, 3.3, 2), 0, 1) * 1.5; C = np.column_stack([x, y, z]) + np.asarray(c); sprays(t, C[keep], g[keep], **leaf)
    if wood:
        for i in range(boughs): p = np.array([B[i, 0] * R, float(tall(np.array([B[i, 0] * R]), np.array([B[i, 1] * R]))[0][0]) - 0.35, B[i, 1] * R]) + np.asarray(c); bough(t, np.array([0, -3.2, 0]) + np.asarray(c), p, 0.20 * wood, 0.06 * wood, -0.25, tone=1.15); [bough(t, p * 0.6 + np.array([0, -1.0, 0]) * 0.4 * (rng.random() < 0.5), p + ball(1)[0] * [1.5, 0.5, 1.5], 0.08 * wood, 0.03 * wood, tone=1.15) for _ in range(3)]
# a palm's head: fronds that bow, leaflets to both sides of each
def star(t, c, l0, fronds=17, light=1.0):
    for i in range(fronds):
        a = i * 2.4 + 0.3 * rng.random(); l = l0 * (0.8 + 0.4 * rng.random()); up = 0.9 * rng.random(); d = np.array([np.cos(a), 0, np.sin(a)]); q = np.array([-np.sin(a), 0, np.cos(a)]); m = 26; u = np.linspace(0.05, 1, m)
        for s in (-1, 1):
            for v in (0.3, 0.65, 1.0): P = np.asarray(c) + d * (u * l)[:, None] + np.array([0, 1, 0]) * (l0 * 0.33 * (0.4 + up) * u - l0 * 0.70 * u * u - 0.10 * l0 * v)[:, None] + q * s * v * 0.17 * l0 * (np.sin(np.pi * np.minimum(1, 0.15 + u * 0.80)))[:, None]; t.add(P, unit(q * s * 0.55 + [0, 0.9, 0] + 0 * P), unit(d * 0.6 + q * s + [0, -0.3, 0] + 0 * P), 0.050 * l0, light * (0.70 + 0.55 * rng.random(m)))
def under(t, R, heads=15, vines=22, light=0.72):      # what fills the wall under a crown: lower heads in its shade, and lianas
    for i in range(heads): a = i * 2.4 + rng.random(); d = R * (0.35 + 0.45 * rng.random()); y = -1.2 - 4.4 * rng.random(); r = 0.7 + 0.8 * rng.random(); lobe(t, (np.cos(a) * d, y, np.sin(a) * d), (r * 1.2, r * 0.8, r * 1.2), int(34 * r * r), 12, light=light)
    for i in range(vines): a = rng.random() * 6.283; d = R * (0.55 + 0.4 * rng.random()); vine(t, (np.cos(a) * d, 0.6 - 2.5 * rng.random(), np.sin(a) * d), 1.6 + 4.0 * rng.random(), tone=0.7)

# the eight of the roof: each a make of its own. About 12 m across here, the page draws them 7 to 26 (scatter.js, MAKES)
def roof_tree(kind, skirt=True):
    t = Tree(); R = 5.2
    if kind == 0:   dome(t, 5.6, 3.4, 1500, (0, 1.4, 0), flat=2.4, boughs=12, cleft=0.55, rough=0.5); s = 1            # a broad one, its roof hardly parted
    elif kind == 1: dome(t, 5.4, 4.9, 1700, (0, 0.2, 0), flat=2.0, boughs=6, cleft=0.35, rough=0.38, each=0.3, leaves=20, size=(0.06, 0.11), fan=0.36, loose=0.45); s = 1      # small, dense, round, dark
    elif kind == 2:   # feathery: flat plates of small leaves, one over the other, with air between them
        for i in range(15):
            a = i * 2.4 + 0.7 * rng.random(); d = 4.5 * ((i + 0.3) / 15) ** 0.6; p = np.array([np.cos(a) * d, 4.2 - 0.16 * d * d + 0.8 * rng.normal(), np.sin(a) * d]); r = 1.3 + 1.0 * rng.random(); bough(t, (0, -2.6, 0), p - [0, 0.2, 0], 0.15, 0.05, -0.3, tone=1.1); n = int(52 * r * r); b = rng.random(n) * 6.283; o = np.sqrt(rng.random(n)) * r * (1 + 0.22 * np.sin(5 * b + i) + 0.12 * np.sin(11 * b)); C = p + np.column_stack([np.cos(b) * o, -0.17 * o * o + 0.24 * rng.normal(size=n), np.sin(b) * o]); sprays(t, C, unit(np.column_stack([0.25 * np.cos(b) * o / r, np.ones(n), 0.25 * np.sin(b) * o / r]) + 0.30 * rng.normal(size=(n, 3))), 20, (0.05, 0.09), 0.40, 1.0, 0.5, 0.1)
        s = 1
    elif kind == 3:   # an open one: rosettes of great leaves at the ends of pale boughs
        for i in range(30):
            a = i * 2.4 + 0.8 * rng.random(); d = 4.9 * ((i + 0.5) / 30) ** 0.55; p = np.array([np.cos(a) * d, 4.0 - 0.15 * d * d + 0.9 * rng.normal(), np.sin(a) * d]); bough(t, (0, -3, 0), p, 0.15, 0.06, 0.4, tone=1.5)
            for j in range(5): c = p + ball(1)[0] * [0.9, 0.5, 0.9] * (j > 0); m = 10; b = np.arange(m) * 2.4 + rng.random(); o = 0.18 + 0.36 * rng.random(m); t.add(c + np.column_stack([np.cos(b) * o, 0.25 - 0.5 * o * o, np.sin(b) * o]), unit(np.column_stack([np.cos(b) * 0.5, np.full(m, 1.0), np.sin(b) * 0.5])), unit(np.column_stack([np.cos(b), np.full(m, -0.25), np.sin(b)])), 0.20, 0.85 + 0.40 * rng.random(m))
        s = 0.8
    elif kind == 4:   # two or three heads grown over with creepers: humps under a blanket
        for x, z, y, r in [(1.5, 0.4, 1.2, 3.4), (-2.4, 0.9, -0.3, 2.9), (-0.3, -2.4, 0.1, 2.7)]: dome(t, r, 3.6, int(75 * r * r), (x, y, z), flat=1.8, boughs=4, cleft=0.3, rough=0.5, each=0.3, size=(0.09, 0.16), loose=0.5)
        for i in range(80): a = rng.random() * 6.283; d = 3.4 + 1.6 * rng.random(); vine(t, (np.cos(a) * d, 1.6 - 1.8 * rng.random(), np.sin(a) * d), 1.0 + 2.6 * rng.random(), 2.0, 0.2, 1.0)
        s = 1
    elif kind == 5:   # a stand of palms
        for i in range(10): a = i * 2.4 + rng.random(); d = 4.2 * (i / 9.0) ** 0.6; c = (np.cos(a) * d, 4.2 - 2.2 * rng.random() - 0.08 * d * d, np.sin(a) * d); star(t, c, 1.8 + 0.6 * rng.random()); bough(t, (c[0] * 0.8, -6, c[2] * 0.8), c, 0.13, 0.10, tone=1.2, crook=0.03)
        dome(t, 4.6, 1.6, 500, (0, -1.8, 0), boughs=6, light=0.62); s = 0.9
    elif kind == 6:   # half bare: grey boughs, leaves here and there
        for i in range(13):
            a = i * 2.4 + rng.random(); d = 4.8 * ((i + 0.5) / 13) ** 0.55; e = np.array([np.cos(a) * d, 4.3 - 0.13 * d * d + 0.8 * rng.normal(), np.sin(a) * d]); P = bough(t, (0, -3.2, 0), e, 0.24, 0.07, -0.4, tone=1.6)
            for j in range(9): m = P[int((0.45 + 0.55 * rng.random()) * (len(P) - 1))]; b = m + np.array([np.cos(a), 0.7, np.sin(a)]) * (0.4 + 0.9 * rng.random()) + ball(1)[0] * [1.0, 0.5, 1.0]; bough(t, m, b, 0.07, 0.03, tone=1.6); (lobe(t, b, (0.55, 0.32, 0.55), 11, 14, (0.07, 0.13)) if rng.random() < 0.42 else None)
        dome(t, 4.9, 1.2, 420, (0, -2.6, 0), boughs=7, light=0.55); s = 0.8
    else:             # bamboo: plumes that lean outward and hang
        for i in range(64):
            a = i * 2.4 + 0.5 * rng.random(); l = 3.0 + 3.0 * rng.random(); m = 30; u = np.linspace(0.12, 1, m); w = 5.6 * (0.35 + 0.65 * ((i + 1) / 64) ** 0.6); d = np.array([np.cos(a), 0, np.sin(a)]); C = d * (w * u ** 1.6)[:, None] + np.array([0, 1, 0]) * (-1.5 + (6.6 - 2.6 * (w / 5.6) ** 2) * u * (1.75 - 0.85 * u) - 0.4 * l * u ** 5)[:, None] + 0.22 * rng.normal(size=(m, 3)); sprays(t, C, unit(np.column_stack([np.full(m, d[0] * 0.5), np.ones(m), np.full(m, d[2] * 0.5)]) + 0.25 * rng.normal(size=(m, 3))), 13, (0.07, 0.12), 0.34, 0.95 + 0.25 * rng.random(), 0.5, 1.1)
        s = 0.9
    if skirt: under(t, R * s)
    return t.all(5.6, -4.6) if skirt else t.all()
# the four that stand out of it, a little over the others (scatter.js: three in four of the `giants`)
def great_tree(kind, skirt=True):
    t = Tree()
    if kind == 0:   dome(t, 5.6, 2.7, 1900, (0, 1.9, 0), flat=2.8, boughs=10, cleft=1.5, rough=0.45, each=0.5, leaves=22, size=(0.055, 0.105), fan=0.38, wood=1)      # parted into its great boughs
    elif kind == 1: dome(t, 5.7, 1.5, 1700, (0, 2.9, 0), flat=3.6, boughs=16, cleft=0.7, rough=0.40, each=0.25, thin=0.25, deep=0.2, leaves=20, size=(0.05, 0.095), fan=0.38, loose=0.4, wood=1)      # flat as a table
    elif kind == 2: dome(t, 5.8, 3.2, 1500, (0, 1.5, 0), flat=1.9, boughs=8, cleft=1.1, rough=0.85, thin=0.75, each=0.9, leaves=22, size=(0.07, 0.13), wood=1.3)      # ragged, with holes in it
    else:
        dome(t, 5.4, 4.6, 1900, (0, 0.6, 0), flat=2.0, boughs=9, cleft=0.8, rough=0.55, leaves=20, size=(0.06, 0.115), fan=0.38)                                      # high, hung with lianas
        for i in range(46): a = rng.random() * 6.283; d = 4.0 + 1.5 * rng.random(); vine(t, (np.cos(a) * d, 1.2 - 1.5 * rng.random(), np.sin(a) * d), 1.5 + 4.0 * rng.random() ** 1.5, 1.2, 0.2)
    if skirt: under(t, 4.7, 13, 16, 0.6)
    return t.all(5.7, -4.6) if skirt else t.all()

# giants, 13 m across here (the page draws them 26 to 40): foot at -6.6
def giant(kind):
    t = Tree(); foot = -6.7
    if kind < 3:
        top = 3.4; bough(t, (0, foot, 0), (0.15, top - 2.0, 0), 0.40, 0.24, tone=1.25, crook=0.02)
        for k in range(5): a = k * 1.257 + 0.3; bough(t, (np.cos(a) * 0.95, foot, np.sin(a) * 0.95), (0.05, foot + 2.0, 0), 0.05, 0.22, tone=1.1, crook=0.02)      # (its roots stand like boards)
        if kind == 0:   dome(t, 5.7, 2.0, 1900, (0.1, top - 0.4, 0), flat=2.6, boughs=13, cleft=0.8, rough=0.42, each=0.4, leaves=22, size=(0.05, 0.10), fan=0.38, wood=1)
        elif kind == 1: dome(t, 5.0, 3.0, 1700, (0.1, top - 1.1, 0), flat=2.0, boughs=9, cleft=0.9, rough=0.5, each=0.5, leaves=22, size=(0.05, 0.10), fan=0.38, wood=1)
        else:           dome(t, 5.5, 2.5, 1500, (0.1, top - 0.8, 0), flat=2.2, boughs=8, cleft=1.3, rough=0.6, thin=0.6, each=0.8, leaves=20, size=(0.06, 0.12), wood=1.3)
        if kind == 1:
            for i in range(34): a = rng.random() * 6.283; d = 1.0 + 3.6 * rng.random(); vine(t, (np.cos(a) * d, top + 0.4 - 0.10 * d * d, np.sin(a) * d), 1.5 + 5.0 * rng.random() ** 1.6, leafy=0.8, sway=0.3)
        lobe(t, (0, foot + 0.2, 0), (1.9, 1.0, 1.9), 130, 14, light=0.8)
    else:              # dead, bleached, a few ferns on its arms
        bough(t, (0, foot, 0), (0.3, 2.4, 0.1), 0.40, 0.17, tone=1.5, crook=0.04)
        for i in range(9):
            a = i * 2.4 + rng.random(); y = -0.8 + 3.2 * i / 9; e = np.array([np.cos(a) * (2.2 + 2.2 * rng.random()), y + 1.6 + 2.0 * rng.random(), np.sin(a) * (2.2 + 2.0 * rng.random())]); s0 = (0.12, y, 0.05); bough(t, s0, e, 0.17, 0.05, -0.3, tone=1.5)
            for j in range(4): u = 0.45 + 0.5 * rng.random(); m = np.asarray(s0) * (1 - u) + e * u; bough(t, m, m + ball(1)[0] * [1.3, 0.9, 1.3] + [0, 0.7, 0], 0.07, 0.025, tone=1.5)
            if i % 2 == 0: lobe(t, e * 0.5 + np.asarray(s0) * 0.5, (0.45, 0.3, 0.45), 16, 12, (0.10, 0.2))
        lobe(t, (0, foot + 0.3, 0), (2.0, 1.1, 2.0), 140, 14, light=0.8)
    return t.all()

# what stands with its feet in the water: 13 m across, the water at -6.4
def bank(kind):
    t = Tree(); wet = -6.5
    if kind == 0:      # mangrove: heads of small leaves on a cage of roots
        for i in range(20): x = -5.6 + 11.2 * i / 19 + 0.4 * rng.normal(); r = 1.3 + 0.9 * rng.random(); lobe(t, (x, -0.6 + 1.9 * rng.random() - 0.05 * x * x, 1.6 * rng.normal()), (r, r * 0.75, r), int(60 * r * r), 24, (0.07, 0.13))
        for i in range(90):
            x = -5.8 + 11.6 * rng.random(); z = 1.8 * rng.normal(); s = rng.choice([-1, 1]) * (0.7 + 1.3 * rng.random()); y0 = -2.6 + 1.4 * rng.random(); n = 34; u = np.linspace(0, 1, n); P = np.column_stack([x + s * u, y0 + (wet - y0) * u ** 2.1, z + 0.3 * u]); t.add(P, unit(rng.normal(size=(n, 3)) * 0.5 + [0, 0.3, 1]), unit(np.gradient(P, axis=0)), 0.12, 0.85 + 0.3 * rng.random(), 1)
    elif kind == 1:    # a curtain of lianas over the water
        for i in range(17): x = -5.6 + 11.2 * i / 16; r = 1.2 + 0.9 * rng.random(); lobe(t, (x, 3.0 + 1.3 * rng.normal() * 0.6 - 0.03 * x * x, rng.normal()), (r, r * 0.8, r), int(50 * r * r))
        for i in range(150): x = -6.2 + 12.4 * rng.random(); vine(t, (x, 3.2 - 1.8 * rng.random(), 1.3 * rng.normal()), 3.0 + 6.0 * rng.random(), leafy=1.35, sway=0.35, tone=0.9)
        for i in range(12): x = -5.8 + 11.6 * rng.random(); r = 1.0 + 0.9 * rng.random(); lobe(t, (x, -3.6 + 2.2 * rng.random(), -0.8), (r, r, r), int(36 * r * r), 13, light=0.85)
    elif kind == 2:    # one that has fallen into the river, over bushes
        for i in range(15): x = -5.7 + 11.4 * i / 14; r = 1.1 + 1.1 * rng.random(); lobe(t, (x, -4.6 + 2.6 * rng.random() * (1 - 0.02 * x * x), -0.6 + rng.normal() * 0.6), (r, r * 0.9, r), int(50 * r * r), 15)
        P = bough(t, (-4.6, -2.2, 0.8), (5.6, wet + 0.2, 2.2), 0.34, 0.16, 0.2, tone=1.35, crook=0.03)
        for k in range(12): m = P[int((0.35 + 0.6 * rng.random()) * (len(P) - 1))]; bough(t, m, m + [1.0 + rng.random(), 1.6 * rng.random() + 0.3, rng.normal() * 0.8], 0.08, 0.025, tone=1.3)
        for i in range(22): x = -5.8 + 11.6 * rng.random(); vine(t, (x, -2.4 + 1.5 * rng.random(), rng.normal()), 1.5 + 2.4 * rng.random())
    else:              # big leaves and reeds at the water's edge
        for i in range(120):
            x = -5.9 + 11.8 * rng.random(); z = 1.3 * rng.normal(); h = (3.0 + 4.6 * rng.random()) * (1 - 0.012 * x * x); lean = rng.normal() * 0.35; n = 40; u = np.linspace(0, 1, n); P = np.column_stack([x + lean * h * u * u, wet + h * u * (1 - 0.18 * u), z + 0 * u]); t.add(P, unit(np.column_stack([np.full(n, rng.normal() * 0.5), 0.2 + 0.6 * u, np.ones(n)])), unit(np.gradient(P, axis=0)), 0.12 + 0.05 * rng.random(), 0.8 + 0.5 * rng.random())
        for i in range(70):
            x = -5.8 + 11.6 * rng.random(); y = wet + 0.8 + 3.0 * rng.random(); a = rng.random() * 6.283; l = 0.7 + 0.7 * rng.random(); n = 60; u = rng.random(n); v = (rng.random(n) - 0.5) * np.sin(u * np.pi) * l * 0.62; d = np.array([np.cos(a), 0.25, 0.4 * np.sin(a)]); q = np.array([-np.sin(a) * 0.3, 0.8, 0.3]); P = np.array([x, y, 1.0 + 0.8 * rng.normal()]) + d * u[:, None] * l * 1.5 - np.array([0, 1, 0]) * (u ** 2)[:, None] * 0.6 + q * v[:, None]; t.add(P, unit(np.array([0.2 * rng.normal(), 0.75, 0.6]) + 0 * P), unit(d + 0 * P), 0.16, 1.0 + 0.3 * rng.random())
        for i in range(9): x = -5.6 + 11.2 * rng.random(); r = 0.9 + 0.8 * rng.random(); lobe(t, (x, -5.2 + rng.random(), -1.2), (r, r, r), int(40 * r * r), 13, light=0.8)
    return t.all(5.4)

# ---- how much sky a leaf sees: through a grid of how many leaves there are
@njit(cache=True, fastmath=True)
def fill(L, lo, cell, G, wrap):
    a, b, c = G.shape
    for i in range(len(L)):
        x = int((L[i, 0] - lo[0]) / cell); y = int((L[i, 1] - lo[1]) / cell); z = int((L[i, 2] - lo[2]) / cell)
        if wrap: x %= a; z %= c
        if 0 <= x < a and 0 <= y < b and 0 <= z < c: G[x, y, z] += L[i, 9] * L[i, 9] * 1.5
@njit(cache=True, fastmath=True)
def sky(L, lo, cell, G, wrap, D, K, steps, thick):
    a, b, c = G.shape; out = np.zeros(len(L), np.float32)
    for i in range(len(L)):
        s = 0.0
        for d in range(len(D)):
            t = 0.0
            for q in range(1, steps + 1):
                w = cell * (0.6 + q * 0.9); x = int(np.floor((L[i, 0] + D[d, 0] * w - lo[0]) / cell)); y = int(np.floor((L[i, 1] + D[d, 1] * w - lo[1]) / cell)); z = int(np.floor((L[i, 2] + D[d, 2] * w - lo[2]) / cell))
                if wrap: x %= a; z %= c
                if x < 0 or y < 0 or z < 0 or x >= a or y >= b or z >= c: break
                t += G[x, y, z]
            s += K[d] * np.exp(-t * thick)
        out[i] = s
    return out
def around():
    n = 22; k = np.arange(n) + 0.5; y = 0.12 + 0.88 * k / n; a = k * 2.39996; r = np.sqrt(1 - y * y); D = np.column_stack([np.cos(a) * r, y, np.sin(a) * r]); K = (0.35 + 0.65 * y); return D, K / K.sum()
def lit(L, cell=0.5, wrap=0.0, steps=10, thick=None):
    lo = L[:, :3].min(0) - 1.0; hi = L[:, :3].max(0) + 1.0
    if wrap: lo[0] = lo[2] = 0; hi[0] = hi[2] = wrap
    G = np.zeros(np.maximum(1, np.round((hi - lo) / cell).astype(int)), np.float32); fill(L, lo.astype(np.float64), cell, G, bool(wrap))
    D, K = around()
    return sky(L, lo.astype(np.float64), cell, G, bool(wrap), D, K, steps, thick or 0.9 / cell ** 2)

# ---- leaf by leaf on to the picture, the nearest in front. The eye looks along -w; right u, up v
@njit(cache=True, fastmath=True)
def lay(L, S, own, u, v, w, W, H, px, ox, oy, Z, out, wrap):
    for i in range(len(L)):
        x = (L[i, 0] * u[0] + L[i, 1] * u[1] + L[i, 2] * u[2] - ox) / px; y = (L[i, 0] * v[0] + L[i, 1] * v[1] + L[i, 2] * v[2] - oy) / px; z = L[i, 0] * w[0] + L[i, 1] * w[1] + L[i, 2] * w[2]
        n0 = L[i, 3]; n1 = L[i, 4]; n2 = L[i, 5]; nu = n0 * u[0] + n1 * u[1] + n2 * u[2]; nv = n0 * v[0] + n1 * v[1] + n2 * v[2]; nw = n0 * w[0] + n1 * w[1] + n2 * w[2]
        if nw < 0: nu = -nu; nv = -nv; nw = -nw
        du = L[i, 6] * u[0] + L[i, 7] * u[1] + L[i, 8] * u[2]; dv = L[i, 6] * v[0] + L[i, 7] * v[1] + L[i, 8] * v[2]; l = np.sqrt(du * du + dv * dv); short = max(l, 0.45)
        if l < 1e-3: du = 1.0; dv = 0.0
        else: du /= l; dv /= l
        r = L[i, 9] / px; a = r * short; b = r * 0.52 * (0.35 + 0.65 * nw) if L[i, 11] < 0.5 else r * 0.6; b = max(b, 0.7); a = max(a, 0.8); m = int(a + 1.5)
        for j in range(int(y) - m, int(y) + m + 1):
            for k in range(int(x) - m, int(x) + m + 1):
                p = k + 0.5 - x; q = j + 0.5 - y; s = (p * du + q * dv) / a; t = (q * du - p * dv) / b
                if s < -1 or s > 1: continue
                e = 1 - s * s
                if L[i, 11] < 0.5: e = e * (1 - 0.35 * s)
                if t < -e or t > e: continue
                jj = j; kk = k
                if wrap: jj %= H; kk %= W
                elif j < 0 or k < 0 or j >= H or k >= W: continue
                zz = z + 0.02 * t
                if zz > Z[jj, kk]:
                    Z[jj, kk] = zz; f = 1.0 - 0.22 * (1 - abs(t)) * (1 if L[i, 11] < 0.5 else 0) + 0.10 * t
                    out[jj, kk, 0] = nu; out[jj, kk, 1] = nv; out[jj, kk, 2] = S[i] * L[i, 10] * f; out[jj, kk, 3] = own[i]
def eye(deg):      # looking level (0) or down (90)
    a = np.radians(deg); return np.array([1.0, 0, 0]), np.array([0, np.cos(a), -np.sin(a)]), np.array([0, np.sin(a), np.cos(a)])

SS, WIDE = 3, 13.2
MAKES, GREAT = 192, 224      # (points a side of one tree in either picture: 768 and 896 in all. Twice 1024 would hold 11 MB on the chip, these hold 7.4; the one of before held 5.6)
def head(L, deg, mid=(0.0, 0.0), gain=1.15, N=GREAT):
    S = np.clip(lit(L, 0.4, steps=13), 0, 1) ** 1.45 * 1.5; u, v, w = eye(deg); n = N * SS; Z = np.full((n, n), -1e9, np.float32); out = np.zeros((n, n, 4), np.float32); lay(L, S.astype(np.float32), np.ones(len(L), np.float32), u, v, w, n, n, WIDE / n, mid[0] - WIDE / 2, mid[1] - WIDE / 2, Z, out, False)
    q = out.reshape(N, SS, N, SS, 4); c = q[..., 3:].mean((1, 3)); f = q[..., :3] * q[..., 3:]; f = f.mean((1, 3)) / np.maximum(c, 1e-4); f[..., 2] = np.clip(f[..., 2] * gain, 0, 1); f[..., :2] = f[..., :2] * 0.5 + 0.5
    # (round the outline the nearest leaves' own numbers, so that no smaller picture of it has a rim)
    from scipy.ndimage import distance_transform_edt as far
    k = far(c[..., 0] < 0.25, return_distances=False, return_indices=True); g = f[k[0], k[1]]; edge = np.ones((N, N), bool); edge[2:-2, 2:-2] = False; c = c[..., 0] ** 0.8; c[edge] = 0
    return np.dstack([g, c])

def heads():
    rows = [[head(great_tree(k), 14, (0, -0.6)) for k in range(4)], [head(great_tree(k, False), 68, (0, 0.45)) for k in range(4)], [head(giant(k), 8, (0, -0.30)) for k in range(4)], [head(bank(k), 5, (0, -0.4)) for k in range(4)]]
    return np.vstack([np.hstack(r) for r in rows])      # (row 0 of the numbers is the foot of the lowest tree: the page reads it from below, as here)
def crowns():      # eight from the side, the same eight from above
    side = [head(roof_tree(k), 14, (0, -0.6), N=MAKES) for k in range(8)]; top = [head(roof_tree(k, False), 68, (0, 0.45), N=MAKES) for k in range(8)]
    return np.vstack([np.hstack(side[:4]), np.hstack(side[4:]), np.hstack(top[:4]), np.hstack(top[4:])])
# 240 m of roof. No net of places: the great ones first, wherever they do not stand in each other, then the middling, then small ones into what is left, and here and there nothing: a dark hole
#   (what tone a tree is of, its alpha, says its make as well: the page's colours are read off it, delta-roof.js)
TONE = {0: (0.10, 0.80), 1: (0.02, 0.30), 2: (0.62, 0.86), 3: (0.55, 0.90), 4: (0.25, 0.70), 5: (0.30, 0.52), 6: (0.91, 0.97), 7: (0.66, 0.84), 8: (0.20, 0.78), 9: (0.40, 0.84), 10: (0.62, 0.93), 11: (0.05, 0.45)}
def roof(n=768, wide=240.0):
    kinds = [roof_tree(k, False) for k in range(8)] + [great_tree(k, False) for k in range(4)]; kinds = [L[L[:, 1] > -3.4] for L in kinds]; parts = []; ss = 2; P = np.zeros((0, 3)); q = Rough(9)
    # (how wide, how many tries, which makes, how much two of them may stand in each other)
    for lo, hi, tries, makes, near in [(11.0, 16.0, 60, (8, 9, 10, 11), 0.80), (6.2, 9.5, 900, (0, 0, 0, 2, 4, 8, 11, 1), 0.74), (3.6, 6.0, 2600, (0, 1, 1, 2, 3, 4, 5, 5, 7, 6), 0.72), (2.2, 3.4, 5200, (1, 1, 3, 4, 5, 7), 0.70)]:
        for _ in range(tries):
            x, z = rng.random(2) * wide; r = lo + (hi - lo) * rng.random() ** 1.4
            if lo > 10 and len(P) > 21: break
            d = np.abs(P[:, :2] - [x, z]); d = np.hypot(*np.minimum(d, wide - d).T) if len(P) else np.zeros(0)
            if len(P) and (d < (P[:, 2] + r) * near).any(): continue
            if lo < 6 and np.sin(x * 6.283 / wide * 3 + 1.1) * np.sin(z * 6.283 / wide * 2 + 0.4) + 0.5 * np.sin((2 * x - 3 * z) * 6.283 / wide) > 1.02: continue      # (holes)
            P = np.vstack([P, [x, z, r]]); k = int(rng.choice(makes))
            if k < 8 and lo < 7 and np.sin((x + z) * 6.283 / wide + 2.0) * np.sin((x - 2 * z) * 6.283 / wide) > 0.55: k = int(rng.choice((5, 5, 7, 3)))      # (a wet place: palms, bamboo)
            s = r / 5.6; L = kinds[k]; most = int(6500 * s * s) if k != 5 else 3000; big = max(1.0, (len(L) / most) ** 0.5 * 0.55); L = L[rng.random(len(L)) < most / len(L)].copy(); a = rng.random() * 6.283; c, e = np.cos(a), np.sin(a)
            for o in (0, 3, 6): v = L[:, o] * c - L[:, o + 2] * e; L[:, o + 2] = L[:, o] * e + L[:, o + 2] * c; L[:, o] = v
            L[:, 0] *= s; L[:, 2] *= s; L[:, 1] *= 0.6 * s + 0.4; L[:, 9] = L[:, 9] * big * min(s, 1.6) + 0.12; L[:, 0] += x; L[:, 2] += z; L[:, 1] += 1.1 * (r - 5) * (0.8 if r < 10 else 0.95) + 1.6 * rng.normal() * (r < 10); L[:, 11] = 0; lo1, hi1 = TONE[k]; parts.append((L, lo1 + (hi1 - lo1) * rng.random()))
    print('trees', len(parts), 'leaves', sum(len(p[0]) for p in parts), flush=True); c1 = 1.0; lo = np.array([0.0, -16.0, 0.0]); G = np.zeros((int(wide), 44, int(wide)), np.float32); D, K = around()
    for L, _ in parts: fill(L, lo, c1, G, True)
    u, v, w = np.array([1.0, 0, 0]), np.array([0, 0, 1.0]), np.array([0, 1.0, 0]); Z = np.full((n * ss, n * ss), -20.0, np.float32); out = np.zeros((n * ss, n * ss, 4), np.float32); out[..., 3] = 0.15; out[..., 2] = 0.03
    for L, own in parts: S = np.clip(sky(L, lo, c1, G, True, D, K, 9, 0.9), 0, 1) ** 1.35 * 1.5; lay(L, S.astype(np.float32), np.full(len(L), own, np.float32), u, v, w, n * ss, n * ss, wide / (n * ss), 0.0, 0.0, Z, out, True)
    q = out.reshape(n, ss, n, ss, 4); f = q[..., :3].mean((1, 3)); f[..., :2] = f[..., :2] * 0.5 + 0.5; f[..., 2] = np.clip(f[..., 2] * 1.1, 0, 1); return np.dstack([f, q[:, 0, :, 0, 3]])

def pack(a, file, quality): 
    b = np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8); Image.fromarray(np.vstack([np.hstack([b[..., 0], b[..., 1]]), np.hstack([b[..., 2], b[..., 3]])])).convert('L').save(file, quality=quality, method=6); print(file, os.path.getsize(file) >> 10, 'KB', flush=True)
def show(a, file, alpha, sun=(0.55, 0.62, 0.56), leaf=(0.050, 0.085, 0.020)):
    n = np.dstack([a[..., 0] * 2 - 1, a[..., 1] * 2 - 1]); z = np.sqrt(np.maximum(0, 1 - (n ** 2).sum(-1))); d = np.maximum(0, n[..., 0] * sun[0] + n[..., 1] * sun[1] + z * sun[2]); b = a[..., 2]; c = np.asarray(leaf) * (0.8 + 0.5 * (a[..., 3:] if not alpha else 0.5)) * 6 * (d * np.minimum(1, b * 1.6) + 0.35 * b)[..., None]
    if alpha: c = np.where(a[..., 3:] > 0.42, c, [0.35, 0.45, 0.55])
    Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[::-1]).save(file)
if __name__ == '__main__':
    what = sys.argv[1:]; look = 'look' in what; what = [w for w in what if w != 'look'] or ['crowns', 'heads', 'roof']
    if 'crowns' in what: h = crowns(); pack(h, 'art/delta-crowns.webp', 26); (show(h, 'shots/jungle-crowns.png', True) if look else None)
    if 'heads' in what: h = heads(); pack(h, 'art/delta-heads-2.webp', 22); (show(h, 'shots/jungle-heads.png', True) if look else None)
    if 'roof' in what: r = roof(); pack(r, 'art/delta-roof-2.webp', 20); (show(r, 'shots/jungle-roof.png', False) if look else None)
