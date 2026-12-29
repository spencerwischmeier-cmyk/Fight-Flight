#!/usr/bin/env python3
"""art/desert-rills.webp: what water and wind have drawn on the Cinnabar, as greys, two by two, 512 points each, every one going on where it began (left edge to right, top to bottom). Water runs DOWN the picture, the wind blows to the RIGHT:
   the plain after ten thousand rains: rills that join (pale), stones between them (dark), bushes along them          the same ground as HEIGHTS (the shader asks twice, a step apart toward the sun)
   the back of a dune as HEIGHTS: ripples as long as a lorry that fork and run out                                     the floor of a wadi: threads that part and meet round bars of gravel
All of it worked out here; nothing is a photograph of anywhere.      python3 tools/bakerills.py [art/desert-rills.webp] [a sheet to look at]"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
N = 512; rng = np.random.default_rng(37); f = np.fft.fftfreq(N) * N; FX, FY = np.meshgrid(f, f); R = np.hypot(FX, FY); R1 = np.maximum(R, 1)
def cloud(p, lo=1, hi=256, long=1.0): Q = np.hypot(FX, FY * long); Q1 = np.maximum(Q, 1); v = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * Q1 ** -p * (Q >= lo) * (Q <= hi))); return v / v.std()
def soft(v, s): return np.real(np.fft.ifft2(np.fft.fft2(v) * np.exp(-2 * (np.pi * s * R / N) ** 2)))
def even(v, below=5): return np.real(np.fft.ifft2(np.fft.fft2(v - v.mean()) * np.clip((R - 1) / below, 0.12, 1)))
def out(v, std, mean=0.5): v = v - v.mean(); return np.clip(mean + v / v.std() * std, 0.02, 0.98)
Y, X = np.mgrid[0:N, 0:N].astype(float)
def bend(v, dx, dy): return map_coordinates(v, [Y + dy, X + dx], order=1, mode='grid-wrap')

# rain on a slope that goes round: it leans to the bottom of the picture, and where water gathers it cuts
h = cloud(1.9, 2) * 5.0; tilt = 0.55; W = [(0, 1, 1), (1, 0, 1), (0, -1, 1), (-1, 0, 1), (1, 1, 2 ** .5), (1, -1, 2 ** .5), (-1, 1, 2 ** .5), (-1, -1, 2 ** .5)]; idx = np.arange(N * N).reshape(N, N); A = np.ones(N * N)
for it in range(60):
    slope = np.stack([(h - np.roll(h, (-dy, -dx), (0, 1)) + tilt * dy) / l * (0.75 + 0.5 * rng.random((N, N))) for dy, dx, l in W]); to = np.stack([np.roll(idx, (-dy, -dx), (0, 1)) for dy, dx, _ in W]); best = slope.argmax(0)[None]; s = np.take_along_axis(slope, best, 0)[0]; rcv = np.take_along_axis(to, best, 0)[0].ravel(); ok = (s > 0).ravel()
    for _ in range(50): A = 1 + np.bincount(rcv[ok], (A * 0.9975)[ok], N * N)
    h = h - np.minimum(0.020 * np.sqrt(A.reshape(N, N)) * np.maximum(s, 0.02), np.maximum(s, 0.02) * 0.40); h = h + 0.08 * (soft(h, 1.0) - h) + (0.12 * (np.roll(h, 1, 0) + np.roll(h, -1, 0) + np.roll(h, 1, 1) + np.roll(h, -1, 1) - 4 * h) * (s <= 0)); h -= h.mean()
dx, dy = 3.2 * cloud(1.2, 9, 34), 3.2 * cloud(1.2, 9, 34); flow = bend(np.log2(A.reshape(N, N)), dx, dy); h = bend(h, dx, dy)
chan = np.clip((soft(flow, 0.8) - 3.4) / 5.2, 0, 1); great = np.clip((soft(flow, 1.6) - 6.0) / 3.2, 0, 1); wash = np.clip(soft(chan, 3.0) * 2.2, 0, 1)
stones = np.maximum(cloud(0.0, 90) - 1.5, 0) - 0.8 * np.maximum(-cloud(0.1, 70) - 1.6, 0); between = np.tanh(1.2 * cloud(1.3, 3, 60))
low = np.tanh(1.1 * (soft(h, 14) - h) / (soft(h, 14) - h).std()); plain = 1.15 * low + 0.8 * chan ** 1.2 + 1.2 * great + 0.40 * between * (low < 0.3) + 0.16 * stones + 0.10 * cloud(0.5, 30)      # (the lower it lies the paler: silt)
bush = np.zeros((N, N)); want = np.argwhere(soft(h, 14) - h > 0.5 * (soft(h, 14) - h).std()); spots = np.concatenate([want[rng.integers(0, len(want), 1100)], rng.integers(0, N, (500, 2))])
for a, b in spots: r = 0.7 + 1.3 * rng.random() ** 1.8; y, x = np.mgrid[-5:6, -5:6]; bush[(a + y) % N, (b + x) % N] = np.maximum(bush[(a + y) % N, (b + x) % N], np.clip(r + 0.6 - np.hypot(y, x * (0.8 + 0.4 * rng.random())), 0, 1))
plain = even(plain, 4); plain = np.clip(0.5 + plain / plain.std() * 0.115, 0.22, 0.98) * (1 - 0.85 * bush) + 0.85 * bush * 0.08
high = even(h - soft(h, 14), 6); high = high / high.std() + 0.16 * stones + 0.10 * cloud(0.8, 20) + 0.9 * bush; high = out(np.tanh(0.6 * high), 0.15)

# the dune's back: crests across the wind (bottom to top), one length, that fork and die; their fronts are steeper than their backs
u = rng.standard_normal((N, N)); k0 = 17.0; ang = np.arctan2(FY, FX); band = np.exp(-((R - k0) / 4.5) ** 2) * np.exp(-(np.minimum(np.abs(ang), np.pi - np.abs(ang)) / 0.55) ** 2)
for i in range(18): u = np.real(np.fft.ifft2(np.fft.fft2(np.tanh(1.5 * u)) * band)); u /= u.std()
u = bend(u, 5.0 * np.tanh(u) + 5.0 * cloud(1.4, 2, 12), 0 * u); small = rng.standard_normal((N, N)); band2 = np.exp(-((R - 62) / 14.0) ** 2) * np.exp(-(np.minimum(np.abs(ang), np.pi - np.abs(ang)) / 0.45) ** 2)
for i in range(10): small = np.real(np.fft.ifft2(np.fft.fft2(np.tanh(1.5 * small)) * band2)); small /= small.std()
amp = 0.62 + 0.38 * np.tanh(1.4 * cloud(1.6, 1, 8)); dune = out(even(u * amp + 0.20 * small * (1.2 - amp) + 0.45 * cloud(1.8, 2, 14), 3), 0.15)

# the floor of a wadi: long threads round long bars, all going one way
bed = np.zeros((N, N))
for lo, wide, much in ((3, 5.0, 0.9), (5, 3.2, 1.0), (9, 1.8, 0.7), (14, 1.1, 0.5)): v = cloud(2.0, lo, 60, 4.2); g = np.hypot(np.roll(v, 1, 0) - np.roll(v, -1, 0), np.roll(v, 1, 1) - np.roll(v, -1, 1)) / 2 + 0.010; bed = np.maximum(bed, much * np.exp(-(v / g / (wide * (0.7 + 0.45 * np.clip(cloud(1.5, 1, 7), -1, 1.4)))) ** 2))
braid = 1.5 * bed + 0.7 * np.tanh(cloud(1.3, 3, 70, 4.0)) + 0.12 * cloud(0.4, 40, 256, 1.6) - 0.5 * np.maximum(cloud(0.1, 60) - 1.4, 0); braid = out(even(braid, 3), 0.14)

im = np.block([[plain, high], [dune, braid]]); Image.fromarray((im * 255 + 0.5).astype(np.uint8)).save(sys.argv[1] if len(sys.argv) > 1 else 'art/desert-rills.webp', quality=82, method=6)
if len(sys.argv) > 2: Image.fromarray((im * 255).astype(np.uint8)).save(sys.argv[2])
