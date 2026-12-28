#!/usr/bin/env python3
"""art/desert-ground.webp: the four grounds of the Cinnabar as greys, two by two, 512 points each, every one going on where it began (left edge to right, top to bottom):
   sand (ripples that fork and run out)          rock (a slab of bare sandstone: beds cut through, pits, cracks)
   gravel plain (rills that join, stones, the dark dots of bushes along them)          salt (a net of raised cracks)
All of it worked out here; nothing is a photograph of anywhere.      python3 tools/bakedesert.py [art/desert-ground.webp] [a sheet to look at]"""
import sys
import numpy as np
from PIL import Image
N = 512; rng = np.random.default_rng(28); f = np.fft.fftfreq(N) * N; FX, FY = np.meshgrid(f, f); R = np.hypot(FX, FY); R1 = np.maximum(R, 1)
def cloud(p, lo=1, hi=256): v = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * R1 ** -p * (R >= lo) * (R <= hi))); return v / v.std()
def soft(v, s): return np.real(np.fft.ifft2(np.fft.fft2(v) * np.exp(-2 * (np.pi * s * R / N) ** 2)))
def even(v, below=5): return np.real(np.fft.ifft2(np.fft.fft2(v - v.mean()) * np.clip((R - 1) / below, 0.12, 1)))      # what is broader than a fifth of it comes from the shader's noise, which does not repeat
def out(v, std, mean=0.5): v = v - v.mean(); return np.clip(mean + v / v.std() * std, 0.02, 0.98)

# sand: a ripple's own way of growing, waves of one length that push their neighbours aside; lit from one side
u = rng.standard_normal((N, N)); k0 = 40.0; ang = np.arctan2(FY, FX); band = np.exp(-((R - k0) / 9.0) ** 2) * np.exp(-(np.minimum(np.abs(ang), np.pi - np.abs(ang)) / 0.62) ** 2)
for i in range(16): u = np.real(np.fft.ifft2(np.fft.fft2(np.tanh(1.6 * u)) * band)); u /= u.std()
u = np.tanh(1.5 * u) + 0.25 * u; edge = np.roll(u, 1, 1) - np.roll(u, -1, 1); edge = np.maximum(edge, 0) * 0.8 + np.minimum(edge, 0) * 1.35; amp = 0.72 + 0.28 * np.tanh(1.2 * cloud(1.6, 1, 9)); sand = edge / edge.std() * amp + 0.35 * np.minimum(u, 0.5) * amp + 0.16 * cloud(0.1, 60) + 0.30 * cloud(1.2, 6, 60)
sand = out(even(sand), 0.085)

# rock: thin beds cut at a slant by a worn surface, cracks across them, pits
h = cloud(1.9, 1, 80); beds = np.sin((h * 5.5 + 0.12 * cloud(1.0, 8)) * 2 * np.pi); rock = 0.7 * beds * (0.6 + 0.4 * np.tanh(cloud(1.4, 1, 12))) + 0.5 * cloud(0.9, 10)
def net(n, jitter=1.0, wide=1.0):               # distance to the nearest line between two of n points strewn over a square that goes round: (first, second nearest), and which one
    p = rng.random((n, 2)) * N; g = max(1, int(np.sqrt(n) / 2)); d1 = np.full((N, N), 1e9); d2 = d1.copy(); who = np.zeros((N, N), int); Y, X = np.mgrid[0:N, 0:N].astype(float); X = X + jitter * 5 * cloud(1.6, 2, 40); Y = Y + jitter * 5 * cloud(1.6, 2, 40)
    for i, (a, b) in enumerate(p): dx = np.abs(X - a) % N; dx = np.minimum(dx, N - dx); dy = np.abs(Y - b) % N; dy = np.minimum(dy, N - dy); d = np.hypot(dx, dy); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); who = np.where(m, i, who); d1 = np.where(m, d, d1)
    return d2 - d1, who
gap, who = net(46, 2.2); rock -= 2.6 * np.exp(-(gap / 2.2) ** 2) * (0.4 + 0.6 * (cloud(1.4, 1, 12) > 0)); rock = out(even(rock), 0.115)

# the gravel plain: rain on a slope that goes round; where water gathers it cuts, and leaves pale sand
h = cloud(1.7) * 3.4; tilt = 0.10; W = [(0, 1, 1), (1, 0, 1), (0, -1, 1), (-1, 0, 1), (1, 1, 2 ** .5), (1, -1, 2 ** .5), (-1, 1, 2 ** .5), (-1, -1, 2 ** .5)]; idx = np.arange(N * N).reshape(N, N); A = np.ones(N * N)
for it in range(70):
    slope = np.stack([(h - np.roll(h, (-dy, -dx), (0, 1)) + tilt * dy) / l * (0.85 + 0.3 * rng.random((N, N))) for dy, dx, l in W]); to = np.stack([np.roll(idx, (-dy, -dx), (0, 1)) for dy, dx, _ in W]); best = slope.argmax(0)[None]; s = np.take_along_axis(slope, best, 0)[0]; rcv = np.take_along_axis(to, best, 0)[0].ravel(); ok = (s > 0).ravel()
    for _ in range(60): A = 1 + np.bincount(rcv[ok], (A * 0.9985)[ok], N * N)
    h = h - np.minimum(0.030 * np.sqrt(A.reshape(N, N)) * np.maximum(s, 0.02), np.maximum(s, 0.02) * 0.45); h = h + 0.10 * (soft(h, 1.0) - h) + (0.12 * (np.roll(h, 1, 0) + np.roll(h, -1, 0) + np.roll(h, 1, 1) + np.roll(h, -1, 1) - 4 * h) * (s <= 0)); h -= h.mean()
flow = np.log2(A.reshape(N, N)); chan = np.clip((soft(flow, 0.75) - 3.6) / 5.0, 0, 1); lit = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) + 0.6 * (np.roll(h, 1, 0) - np.roll(h, -1, 0)); lit = lit / lit.std()
stones = np.maximum(cloud(0.0, 90) - 1.3, 0) - 0.8 * np.maximum(-cloud(0.1, 70) - 1.4, 0); plain = 3.4 * chan ** 1.2 + 0.35 * np.tanh(lit) + 0.42 * stones + 0.25 * cloud(0.8, 12)
bush = np.zeros((N, N)); Y, X = np.mgrid[0:N, 0:N]; want = np.argwhere((chan > 0.25) & (chan < 0.75)); 
for a, b in np.concatenate([want[rng.integers(0, len(want), 210)], rng.integers(0, N, (150, 2))]): r = 1.0 + 1.5 * rng.random(); y, x = np.mgrid[-5:6, -5:6]; bush[(a + y) % N, (b + x) % N] = np.maximum(bush[(a + y) % N, (b + x) % N], np.clip(r + 0.6 - np.hypot(y, x), 0, 1))
plain = even(plain, 4); plain = plain / plain.std() - 2.7 * bush; plain = out(plain, 0.115)

# salt: plates with raised rims, some of them darker with damp
gap, who = net(170, 1.2); tone = rng.standard_normal(170)[who]; rim = np.exp(-(gap / 1.7) ** 2) - 0.75 * np.exp(-((gap - 5.0) / 2.6) ** 2); gap2, _ = net(700, 0.8); salt = 1.1 * rim + 0.22 * np.exp(-(gap2 / 1.3) ** 2) + 0.22 * tone + 0.35 * cloud(0.9, 6); salt = out(even(salt, 3), 0.085)

im = np.block([[sand, rock], [plain, salt]]); Image.fromarray((im * 255 + 0.5).astype(np.uint8)).save(sys.argv[1] if len(sys.argv) > 1 else 'art/desert-ground.webp', quality=80, method=6)
if len(sys.argv) > 2: Image.fromarray((im * 255).astype(np.uint8)).save(sys.argv[2])
