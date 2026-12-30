#!/usr/bin/env python3
"""Halcyon's ground (LAND, round 44): art/city-ground.webp and art/city-yards.webp, each four greys side by side in one picture (src/picture-slices.js takes them apart into the four channels of one).
city-ground: asphalt (20 m across), slabs of a square (40 m), crowns of street trees from above (24 m), flat roofs' tar and gravel (24 m).
city-yards: a suburb from straight above, 400 m across: its red, its green, its blue, and where its streets run (the lamps' light by night).
python3 tools/bakecityground.py <folder with asphalt.png plaza.png suburb.png>"""
import sys, os
import numpy as np
from PIL import Image
src, N = sys.argv[1], 512
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
def load(name, box=None):
    im = Image.open(os.path.join(src, name)).convert('RGB'); im = im.crop(box) if box else im
    return np.asarray(im.resize((N + 64, N + 64), Image.LANCZOS)).astype(np.float32) / 255
def seamless(a):      # the last 64 points run over into the first
    m = 64; b = a[:N, :N].copy(); w = np.linspace(0, 1, m, dtype=np.float32); w = w * w * (3 - 2 * w)
    b[:, :m] = a[:N, N:N + m] * (1 - w)[None, :, None] + b[:, :m] * w[None, :, None]
    c = a[N:N + m, :N].copy(); c[:, :m] = a[N:N + m, N:N + m] * (1 - w)[None, :, None] + c[:, :m] * w[None, :, None]
    b[:m] = c * (1 - w)[:, None, None] + b[:m] * w[:, None, None]; return b
lum = lambda a: a @ np.array([0.30, 0.60, 0.10], np.float32)
F2 = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None, :] ** 2
def blur(g, r): return np.fft.ifft2(np.fft.fft2(g) * np.exp(-2 * np.pi ** 2 * r * r * F2)).real.astype(np.float32)
def even(g, wide, spread):      # nothing broader than `wide` points, light and dark about one half
    d = g - blur(g, wide); return np.clip(0.5 + d / max(d.std(), 1e-4) * spread, 0, 1)
asphalt = even(lum(seamless(load('asphalt.png'))), 60, 0.13)
plaza = lum(seamless(load('plaza.png'))); plaza = np.clip(0.5 + (plaza - plaza.mean()) * 1.3, 0, 1)
r = np.random.default_rng(7)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); crowns = np.zeros((N, N), np.float32)
for _ in range(74):
    x, y, R = r.random() * N, r.random() * N, 22 + 30 * r.random(); dx = (xx - x + N / 2) % N - N / 2; dy = (yy - y + N / 2) % N - N / 2; a = np.arctan2(dy, dx); q = np.sqrt(dx * dx + dy * dy) / (R * (1 + 0.10 * np.sin(5 * a + x) + 0.07 * np.sin(9 * a + y)))
    h = np.sqrt(np.clip(1 - q * q, 0, 1)) * (0.65 + 0.35 * r.random()); crowns = np.maximum(crowns, h)
leaf = r.random((N, N)).astype(np.float32); leaf = blur(leaf, 1.6); leaf = (leaf - leaf.mean()) / leaf.std(); leaf2 = blur(r.random((N, N)).astype(np.float32), 5); leaf2 = (leaf2 - leaf2.mean()) / leaf2.std()
crowns = np.clip(crowns * (0.78 + 0.12 * leaf + 0.13 * leaf2), 0, 1)
g = r.random((N, N)).astype(np.float32); roofs = 0.5 + 0.055 * (blur(g, 1.0) - 0.5) / blur(g, 1.0).std() + 0.05 * (blur(g, 9) - 0.5) / blur(g, 9).std()
for i in range(9):
    x = r.integers(0, N); roofs[:, (x + np.arange(3)) % N] -= 0.10
for i in range(26):
    x, y, w, h = r.integers(0, N), r.integers(0, N), r.integers(20, 90), r.integers(16, 70); roofs[np.ix_((y + np.arange(h)) % N, (x + np.arange(w)) % N)] += r.normal(0, 0.05)
roofs = np.clip(roofs, 0, 1)
sub = seamless(load('suburb.png')); L = lum(sub); sat = sub.max(2) - sub.min(2); m = ((sat < 0.075) & (L > 0.36) & (L < 0.60)).astype(np.float32); m = np.clip((blur(m, 3.2) - 0.52) * 5, 0, 1); m = blur(m, 2.0)
def four(name, a, b, c, d, q):
    im = np.zeros((2 * N, 2 * N), np.float32); im[:N, :N] = a; im[:N, N:] = b; im[N:, :N] = c; im[N:, N:] = d
    p = os.path.join(root, name); Image.fromarray((im * 255 + 0.5).astype(np.uint8), 'L').convert('RGB').save(p, quality=q, method=6); print(name, os.path.getsize(p) // 1024, 'KB', [round(float(v.mean()), 3) for v in (a, b, c, d)])
four('city-ground.webp', asphalt, plaza, crowns, roofs, 80); four('city-yards.webp', sub[..., 0], sub[..., 1], sub[..., 2], m, 84)
