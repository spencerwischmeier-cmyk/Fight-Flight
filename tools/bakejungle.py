#!/usr/bin/env python3
# The trees of the Thousand Mouths, grown leaf by leaf and looked at from the side and from above (LAND, round 35):
#   python3 tools/bakejungle.py            writes art/delta-heads.webp (sixteen trees, four by four) and art/delta-roof.webp (240 m of roof that goes on where it began)
#   python3 tools/bakejungle.py look       writes shots/jungle-*.png as well: both lit, to look at
# Each picture is four grey ones, two by two (src/picture-slices.js takes them apart): which way a leaf faces (right, up; of the roof: east, south), how much sky it sees, and (heads) how much of the point it covers or (roof) which tree it is.
# heads, row 0: trees of the roof from the side, row 1: the same from above, row 2: giants that stand out of it (umbrella, umbrella with lianas, one in flower, a dead one), row 3: the bank (mangrove on its roots, a curtain of lianas, a fallen tree, reeds and big leaves)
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

# the four of the roof: about 12 m across, the top at 5, hanging down to -6
def roof_tree(kind, skirt=True):
    t = Tree(); R = 5.2
    if kind == 0:      # a broad one: a cauliflower of heads, no two of a size
        L = [(0.6, 3.0, 0, 2.1)] + [(np.cos(a) * d, 3.0 - 0.115 * d * d + 1.1 * rng.normal() * 0.6, np.sin(a) * d, 1.0 + 1.1 * rng.random()) for a, d in [(i * 2.4 + 0.8 * rng.random(), 1.4 + 3.1 * ((i + 1) / 16) ** 0.55) for i in range(16)]] + [(np.cos(a) * d, 3.4 - 0.115 * d * d + 0.9 * rng.random(), np.sin(a) * d, 0.55 + 0.5 * rng.random()) for a, d in [(rng.random() * 6.283, 4.9 * rng.random() ** 0.5) for i in range(24)]]
        for x, y, z, r in L: lobe(t, (x, y, z), (r, r * 0.80, r), int(44 * r * r))
    elif kind == 1:    # a high round one, small leaves
        L = [(np.cos(a) * d, 4.1 - 0.17 * d * d + 0.9 * rng.random(), np.sin(a) * d, 0.75 + 0.85 * rng.random()) for a, d in [(i * 2.4 + 0.9 * rng.random(), 4.7 * (i / 33) ** 0.55) for i in range(34)]]
        for x, y, z, r in L: lobe(t, (x, y, z), (r, r * 0.95, r), int(64 * r * r), 24, (0.07, 0.13))
    elif kind == 2:    # two trunks, a taller head and a lower one beside it, their twigs hanging
        L = [(1.6 + np.cos(a) * d, 3.9 - 0.20 * d * d + 0.7 * rng.random(), np.sin(a) * d, 0.7 + 0.8 * rng.random()) for a, d in [(i * 2.4 + rng.random(), 3.1 * (i / 17) ** 0.55) for i in range(18)]] + [(-2.3 + np.cos(a) * d, 1.7 - 0.18 * d * d + 0.7 * rng.random(), np.sin(a) * d, 0.7 + 0.8 * rng.random()) for a, d in [(i * 2.4 + rng.random(), 2.8 * (i / 15) ** 0.55) for i in range(16)]]
        for x, y, z, r in L: lobe(t, (x, y, z), (r, r * 0.9, r), int(56 * r * r), 24, (0.09, 0.17), up=0.1)
        for i in range(60): x, y, z, r = L[rng.integers(0, len(L))]; a = rng.random() * 6.283; vine(t, (x + np.cos(a) * r * 0.9, y, z + np.sin(a) * r * 0.9), 0.6 + 1.2 * rng.random(), 1.6, 0.1, 1.05)
    else:              # an open one with large leaves, its boughs to be seen, holes in it
        for i in range(17):
            a = i * 2.4 + 0.9 * rng.random(); d = 0.8 + 3.9 * ((i + 0.5) / 17) ** 0.6; p = (np.cos(a) * d, 3.8 - 0.13 * d * d + 1.5 * rng.normal() * 0.6, np.sin(a) * d); r = 0.75 + 0.7 * rng.random(); bough(t, (0, -2.5, 0), (p[0] * 0.9, p[1] - 0.3, p[2] * 0.9), 0.17, 0.06, 0.3); lobe(t, p, (r, r * 0.8, r), int(30 * r * r), 18, (0.14, 0.27), fan=0.7)
    if skirt:          # what fills the wall under it: lower heads in the shade, and lianas
        for i in range(17): a = i * 2.4 + rng.random(); d = 2.2 + 2.6 * rng.random(); y = -1.5 - 4.2 * rng.random(); r = 1.1 + 0.8 * rng.random(); lobe(t, (np.cos(a) * d, y, np.sin(a) * d), (r, r * 0.9, r), int(34 * r * r), 12, light=0.86)
        for i in range(26): a = rng.random() * 6.283; d = 3.2 + 2.0 * rng.random(); vine(t, (np.cos(a) * d, 1.2 - 2.5 * rng.random(), np.sin(a) * d), 2.0 + 4.0 * rng.random())
    return t.all(5.5, -4.6) if skirt else t.all()

# giants, 13 m across here (the page draws them 26 to 40): foot at -6.6
def giant(kind):
    t = Tree(); foot = -6.7
    if kind < 3:
        top = 3.4; bough(t, (0, foot, 0), (0.15, top - 2.6, 0), 0.42, 0.24, tone=1.25, crook=0.02)
        for k in range(5): a = k * 1.257 + 0.3; bough(t, (np.cos(a) * 0.95, foot, np.sin(a) * 0.95), (0.05, foot + 2.0, 0), 0.05, 0.22, tone=1.1, crook=0.02)      # (its roots stand like boards)
        n = 26
        for i in range(n):
            a = i * 2.4 + 0.5 * rng.random(); d = (4.6 if kind != 1 else 4.0) * ((i + 0.4) / n) ** 0.55; p = np.array([np.cos(a) * d, top + 1.3 - (0.13 if kind != 1 else 0.20) * d * d + 1.0 * rng.normal() * 0.6, np.sin(a) * d]); r = 0.75 + 0.85 * rng.random(); bough(t, (0.12, top - 2.8 + 0.5 * rng.random(), 0), p - [0, 0.35, 0], 0.17, 0.05, -0.15, tone=1.1)
            lobe(t, p, (r, r * 0.78, r), int(84 * r * r), 24, (0.055, 0.105) if kind != 2 else (0.08, 0.14), up=0.6, fan=0.42)
        if kind == 1:
            for i in range(34): a = rng.random() * 6.283; d = 1.0 + 3.2 * rng.random(); vine(t, (np.cos(a) * d, top + 0.6 - 0.2 * d * d, np.sin(a) * d), 1.5 + 5.0 * rng.random() ** 1.6, leafy=0.8, sway=0.3)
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

N, SS, WIDE = 256, 3, 13.2
def head(L, deg, mid=(0.0, 0.0), gain=1.15):
    S = np.clip(lit(L, 0.4, steps=13), 0, 1) ** 1.45 * 1.5; u, v, w = eye(deg); n = N * SS; Z = np.full((n, n), -1e9, np.float32); out = np.zeros((n, n, 4), np.float32); lay(L, S.astype(np.float32), np.ones(len(L), np.float32), u, v, w, n, n, WIDE / n, mid[0] - WIDE / 2, mid[1] - WIDE / 2, Z, out, False)
    q = out.reshape(N, SS, N, SS, 4); c = q[..., 3:].mean((1, 3)); f = q[..., :3] * q[..., 3:]; f = f.mean((1, 3)) / np.maximum(c, 1e-4); f[..., 2] = np.clip(f[..., 2] * gain, 0, 1); f[..., :2] = f[..., :2] * 0.5 + 0.5
    # (round the outline the nearest leaves' own numbers, so that no smaller picture of it has a rim)
    from scipy.ndimage import distance_transform_edt as far
    k = far(c[..., 0] < 0.25, return_distances=False, return_indices=True); g = f[k[0], k[1]]; edge = np.ones((N, N), bool); edge[2:-2, 2:-2] = False; c = c[..., 0] ** 0.8; c[edge] = 0
    return np.dstack([g, c])

def heads():
    rows = []; trees = [roof_tree(k) for k in range(4)]; rows.append([head(L, 14, (0, -0.6)) for L in trees]); rows.append([head(roof_tree(k, False), 68, (0, 0.6)) for k in range(4)])
    rows.append([head(giant(k), 8, (0, -0.30)) for k in range(4)]); rows.append([head(bank(k), 5, (0, -0.4)) for k in range(4)])
    return np.vstack([np.hstack(r) for r in rows]), trees      # (row 0 of the numbers is the foot of the lowest tree: the page reads it from below, as here)
def palm():
    t = Tree()
    for i in range(15):
        a = i * 2.4; l = 3.4 + 0.9 * rng.random(); d = np.array([np.cos(a), 0, np.sin(a)]); q = np.array([-np.sin(a), 0, np.cos(a)]); u = np.linspace(0.05, 1, 46)
        for s in (-1, 1): P = d * (u * l)[:, None] + np.array([0, 1, 0]) * (2.0 + 0.9 * u - 2.2 * u * u)[:, None] + q * s * 0.28 * np.sin(np.pi * np.minimum(1, 0.15 + u * 0.85))[:, None]; t.add(P, unit(q * s * 0.5 + [0, 0.8, 0] + 0 * P), unit(d * 0.7 + q * s + 0 * P), 0.34, 1.05 + 0.3 * rng.random(46))
    return t.all()
def roof(n=1024, wide=240.0):
    kinds = [roof_tree(k, False) for k in (0, 1, 2, 3, 0, 1)] + [giant(0), palm()]; kinds[6] = kinds[6][kinds[6][:, 1] > 0]; parts = []; cell = 10.0; m = int(wide / cell); ss = 2
    for j in range(m):
        for i in range(m):
            for again in range(2 if rng.random() < 0.5 else 1):
                q = rng.random(); k = 7 if q < 0.06 else 6 if q < 0.12 else rng.integers(0, 6); s = {7: 1.0 + 0.4 * rng.random(), 6: 1.7 + 0.8 * rng.random()}.get(k, (0.66 + 0.95 * rng.random() ** 1.5) * (0.6 if again else 1)); L = kinds[k]; most = int(5200 * s * s) if k != 7 else 1400; L = L[rng.random(len(L)) < most / len(L)].copy(); a = rng.random() * 6.283; c, e = np.cos(a), np.sin(a)
                for o in (0, 3, 6): x = L[:, o] * c - L[:, o + 2] * e; L[:, o + 2] = L[:, o] * e + L[:, o + 2] * c; L[:, o] = x
                L[:, :3] *= s; L[:, 9] = L[:, 9] * 0.9 + 0.20; L[:, 0] += (i + 0.5 + 0.8 * (rng.random() - 0.5)) * cell; L[:, 2] += (j + 0.5 + 0.8 * (rng.random() - 0.5)) * cell; L[:, 1] += (4.5 if k == 6 else 1.0 if k == 7 else 0) + 5.0 * rng.random() - (4 if again else 0) + 1.5 * s; L[:, 11] = 0; parts.append((L, 0.02 + 0.96 * rng.random()))
    print('leaves', sum(len(p[0]) for p in parts), flush=True); c1 = 1.0; lo = np.array([0.0, -14.0, 0.0]); G = np.zeros((int(wide), 40, int(wide)), np.float32); D, K = around()
    for L, _ in parts: fill(L, lo, c1, G, True)
    u, v, w = np.array([1.0, 0, 0]), np.array([0, 0, 1.0]), np.array([0, 1.0, 0]); Z = np.full((n * ss, n * ss), -9.0, np.float32); out = np.zeros((n * ss, n * ss, 4), np.float32)
    for L, own in parts: S = np.clip(sky(L, lo, c1, G, True, D, K, 9, 1.1), 0, 1) ** 1.35 * 1.5; lay(L, S.astype(np.float32), np.full(len(L), own, np.float32), u, v, w, n * ss, n * ss, wide / (n * ss), 0.0, 0.0, Z, out, True)
    q = out.reshape(n, ss, n, ss, 4); f = q[..., :3].mean((1, 3)); f[..., :2] = f[..., :2] * 0.5 + 0.5; f[..., 2] = np.clip(f[..., 2] * 1.1, 0, 1); return np.dstack([f, q[:, 0, :, 0, 3]])

def pack(a, file, quality): 
    b = np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8); Image.fromarray(np.vstack([np.hstack([b[..., 0], b[..., 1]]), np.hstack([b[..., 2], b[..., 3]])])).convert('L').save(file, quality=quality, method=6); print(file, os.path.getsize(file) >> 10, 'KB', flush=True)
def show(a, file, alpha, sun=(0.55, 0.62, 0.56), leaf=(0.050, 0.085, 0.020)):
    n = np.dstack([a[..., 0] * 2 - 1, a[..., 1] * 2 - 1]); z = np.sqrt(np.maximum(0, 1 - (n ** 2).sum(-1))); d = np.maximum(0, n[..., 0] * sun[0] + n[..., 1] * sun[1] + z * sun[2]); b = a[..., 2]; c = np.asarray(leaf) * (0.8 + 0.5 * (a[..., 3:] if not alpha else 0.5)) * 6 * (d * np.minimum(1, b * 1.6) + 0.35 * b)[..., None]
    if alpha: c = np.where(a[..., 3:] > 0.42, c, [0.35, 0.45, 0.55])
    Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[::-1]).save(file)
if __name__ == '__main__':
    what = sys.argv[1:]; look = 'look' in what
    if 'roof' not in what: h, _ = heads(); pack(h, 'art/delta-heads.webp', 36); (show(h, 'shots/jungle-heads.png', True) if look else None)
    if 'heads' not in what: r = roof(); pack(r, 'art/delta-roof.webp', 38); (show(r, 'shots/jungle-roof.png', False) if look else None)
