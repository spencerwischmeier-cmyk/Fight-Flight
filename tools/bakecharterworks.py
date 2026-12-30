#!/usr/bin/env python3
"""The Charterlands' brick (WORKS, round 45): art/charter-works.webp, 1024 x 1024. Colour: a factory's front, five bays by four floors, 40 m x 32 m, that goes on without a seam to the right and upward. Alpha: where there is glass (its panes are lit by the shader).
python3 tools/bakecharterworks.py <factory.png> <out.webp>"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((1056, 1056), Image.LANCZOS)).astype(np.float32) / 255; N, m = 1024, 32
w = np.linspace(0, 1, m, dtype=np.float32); w = w * w * (3 - 2 * w); b = a[:N, :N].copy()
b[:, :m] = a[:N, N:N + m] * (1 - w)[None, :, None] + b[:, :m] * w[None, :, None]; c = a[N:N + m, :N].copy(); b[:m] = c * (1 - w)[:, None, None] + b[:m] * w[:, None, None]
# even out what is broader than a bay, so that no bright corner comes back every forty metres
lum = b @ np.array([0.3, 0.6, 0.1], np.float32); broad = nd.gaussian_filter(lum, 150, mode='wrap'); b = np.clip(b * (broad.mean() / broad)[..., None], 0, 1)
r, g, bl = b[..., 0], b[..., 1], b[..., 2]; cool = ((r - bl) < 0.055).astype(np.float32); big = nd.binary_opening(nd.gaussian_filter(cool, 3) > 0.55, iterations=9); big = nd.binary_closing(big, iterations=6)
lab, n = nd.label(big); keep = np.zeros_like(big); 
for i, s in enumerate(nd.find_objects(lab)):
    h, v = s[0].stop - s[0].start, s[1].stop - s[1].start
    if 90 < h < 240 and 70 < v < 170: keep |= lab == i + 1
print('windows found', sum(1 for s in nd.find_objects(nd.label(keep)[0])))
glass = nd.gaussian_filter(keep.astype(np.float32), 1.2) * np.clip(1.4 - 4 * np.abs(nd.gaussian_filter(lum, 1) - lum), 0.3, 1)
out = np.dstack([b, 0.15 + 0.85 * np.clip(glass, 0, 1)]); im = Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA'); im.save(sys.argv[2], 'WEBP', quality=80, alpha_quality=70, method=6)
Image.fromarray((np.clip(glass, 0, 1) * 255).astype(np.uint8)).resize((400, 400)).save('/tmp/works-mask.png')
