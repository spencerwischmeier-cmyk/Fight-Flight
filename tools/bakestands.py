#!/usr/bin/env python3
"""Two small woods for the far ring of trees (src/trees.js, pictures 8 below and above): some thirty photographed trees (tools/land/trees/) stood one behind the other on a patch of ground 27 m wide and 22 m deep,
seen from twenty degrees above, the way a pilot sees a wood. Each tree has a size, a tint and a lean of its own, a dark foot, and throws shade on what stands behind it; the patch has no straight edge
anywhere, a few gaps, and one or two dead trunks. (Until round 26 a stand was one photograph of a wood's edge: seen from the air a clipped hedge on the grass, row behind row.)
   python3 tools/bakestands.py        draws both to shots/stands.png; tools/baketrees.py takes clump() for its sheet"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); photos = os.path.join(here, 'land/trees')
PX = 36.0; WIDE, DEEP = 27.0, 22.0; S20, C20 = 0.342, 0.940          # (points a metre while it is put together)
_got = {}
def tree(name):
    if name not in _got:          # (an oak has bites out of its rim: a crown as round as a ball is known again on every hill)
        im = Image.open(os.path.join(photos, name + '.webp')).convert('RGBA'); a = np.asarray(im)[..., 3]; ys, xs = np.where(a > 80); im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); q = np.asarray(im).astype(np.float32) / 255
        rgb = np.power(q[..., :3], 2.2); m = q[..., 3] > 0.5; mean = (rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32))[m].mean(); rgb = rgb / mean * 0.10; lum = (rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
        _got[name] = (np.dstack([rgb + (lum - rgb) * 0.30, q[..., 3]]), im.width / im.height)          # (all of one brightness, a third of their colour taken out: leaves close to are greener than a hillside of them)
    return _got[name]
def bitten(q, rnd):
    h, w = q.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); dx, dy = (x / w - 0.5) / 0.5, (0.42 - y / h) / 0.44; r, t = np.hypot(dx, dy), np.arctan2(dy, dx)
    rim = 1.02 - 0.34 * np.clip(sum(rnd.uniform(0.4, 1) * np.sin(f * t + rnd.uniform(0, 6.28)) / k for k, f in enumerate((2, 3, 5, 9, 17, 31), 1)) * 0.5 + 0.35, 0, 1); keep = np.clip((rim - r) * 30 + 0.5, 0, 1)
    out = q.copy(); out[..., 3] *= np.where((dy < -0.55) & (np.abs(dx) < 0.16), 1, keep); return out
def snag(high, rnd):          # a dead trunk with what is left of its boughs
    w, h = int(high * 0.42 * PX), int(high * PX); im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im); x = w / 2; lean = rnd.uniform(-0.06, 0.06) * h
    d.line([(x, h), (x + lean, h * 0.04)], fill=255, width=int(0.30 * PX))
    for _ in range(9):
        t = rnd.uniform(0.30, 0.95); s = rnd.choice([-1, 1]); l = (1.1 - t) * w * rnd.uniform(0.3, 0.75); x0, y0 = x + lean * t, h * (1 - 0.96 * t); d.line([(x0, y0), (x0 + s * l, y0 - l * rnd.uniform(0.1, 0.9))], fill=255, width=max(2, int(0.11 * PX)))
    a = np.asarray(im).astype(np.float32) / 255; return np.dstack([np.full((h, w), 0.125), np.full((h, w), 0.112), np.full((h, w), 0.094), a]).astype(np.float32)
def small(q, w, h):
    p = np.dstack([q[..., :3] * q[..., 3:], q[..., 3]]); return np.stack([np.asarray(Image.fromarray(p[..., k]).resize((w, h), Image.BOX if w * 2 < q.shape[1] else Image.BILINEAR)) for k in range(4)], -1)
def clump(leaf, seed, size=192, loose=False):
    """(the colour times how much is there, how much is there), row 0 at the TOP, `size` points a side: 27 m of wood across, its foot at the bottom.
    Round 27: nothing about it is straight any more. Its front runs in and out, lowest in the middle, young trees and bushes stand along it and a few a little way before it; `loose`: the rim of a wood, a shallow
    strip of single trees, saplings and bushes with ground between them"""
    rnd = np.random.default_rng(seed); W = int((WIDE + 9.0) * PX); top = 15.5; DEEP = 12.0 if loose else 22.0; H = int((DEEP * S20 + top * C20) * PX); out = np.zeros((H, W, 4), np.float32); spots = []
    n = (15 if leaf else 19) if loose else 52 if leaf else 70; gap = (3.6 if leaf else 2.9) if loose else 3.5 if leaf else 2.8
    waves = [(rnd.uniform(0.5, 1), rnd.uniform(0, 6.28)) for _ in range(3)]
    front = lambda x: -0.96 + (0.10 if loose else 0.30) * (1 + sum(a * np.sin(f * x + b) for f, (a, b) in zip((2.7, 6.1, 11.0), waves)) / 1.6) + 0.55 * abs(x) ** 3          # (where the wood begins, at x -1 to 1 along it: -1 is nearest to the eye)
    thin = lambda x: 0.30 + 0.70 * (0.5 + 0.5 * np.sin(4.1 * x + seed)) * (1 - 0.5 * abs(x))
    for _ in range(9000):          # where they stand: an oval with a torn rim, none too close to another
        if len(spots) >= n: break
        x, z = rnd.uniform(-1, 1), rnd.uniform(-1, 1); a = np.arctan2(z, x)
        if (abs(x) ** 3 + abs(z) ** 3) ** (1 / 3) > 0.93 + 0.08 * np.sin(3 * a + seed) + 0.08 * np.sin(5 * a + 2 * seed): continue          # (an oval left the corners bare, and a wood made of them was islands)
        if z < front(x) or (loose and rnd.uniform() > thin(x)): continue
        x *= WIDE / 2; z *= DEEP / 2
        if all((x - p) ** 2 + (z - q) ** 2 * 1.2 > gap * gap for p, q in spots): spots.append((x, z))
    # (and what grows before it and among it: bushes)
    low = []
    for _ in range(4000):
        if len(low) >= (20 if loose else 22): break
        x = rnd.uniform(-1.04, 1.04); z = front(x) + (rnd.uniform(-0.25, 1.6) if loose else rnd.exponential(0.16) - 0.20)
        if -1.02 < z < 1 and all((x * WIDE / 2 - p) ** 2 + (z * DEEP / 2 - q) ** 2 > (2.2 if loose else 1.2) for p, q, *_ in low): low.append((x * WIDE / 2, z * DEEP / 2, 1))
    spots = [(x, z, 0) for x, z in spots] + low
    spots.sort(key=lambda s: -s[1]); kinds = [('tree-oak', 0.92, 9.0, 13.5), ('tree-birch', 0.62, 9.0, 14.5), ('tree-fir', 0.50, 10.0, 15.5), ('tree-pine', 0.66, 9.0, 13.5)]; dead = {[i for i, q in enumerate(spots) if not q[2]][len(spots) // 5 if not loose else 2]}
    for i, (x, z, bush) in enumerate(spots):
        roll = rnd.uniform(); k = (0 if roll < 0.56 else 1 if roll < 0.86 else 2 if roll < 0.94 else 3) if leaf else (2 if roll < 0.74 else 3 if roll < 0.86 else 1 if roll < 0.95 else 0); name, broad, lo, hi = kinds[k]
        edge = min(1, max(0, (z / DEEP * 2 - front(x / WIDE * 2)) / 0.45), max(0, (1 - abs(x) / WIDE * 2) / 0.35)); high = rnd.uniform(lo, hi) * (0.92 if z > 0 else 1) * (0.52 + 0.48 * edge if not loose else rnd.choice([1.0, 0.8, 0.5, 0.36], p=[0.40, 0.28, 0.18, 0.14])) * (0.62 if rnd.uniform() < 0.14 else 1)
        if bush:          # (gorse without its flowers, broad and dark, sunk into the grass)
            leafy = rnd.uniform() < 0.45; src, asp = tree('tree-oak' if leafy else 'bush-gorse'); src = src[:int(src.shape[0] * 0.80)] if leafy else src; high = rnd.uniform(1.0, 3.9) * rnd.uniform(0.6, 1); w, h = int(high * rnd.uniform(1.3, 2.1) * PX), int(high * PX); q = small(src[int(src.shape[0] * 0.05):, ::-1] if rnd.uniform() < 0.5 else src[int(src.shape[0] * 0.05):], w, h); q[..., :3] /= np.maximum(q[..., 3:], 1e-3)
            l = (q[..., :3] @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]; q[..., :3] = np.minimum(l, 0.22) * np.array([0.84, 1.00, 0.40]) * (1 + rnd.uniform(-0.12, 0.12) * np.array([1, 0, 0.5])) * rnd.uniform(0.50, 0.95); up = np.linspace(1, 0, h)[:, None]; across = np.linspace(-1, 1, w)[None]
            q[..., :3] *= (0.55 + 0.60 * np.clip(up / 0.7, 0, 1))[..., None]; q[..., 3] *= np.clip((1.0 - (across ** 2 + np.clip(0.35 - up, 0, 1) ** 2 * 6) + 0.22 * np.sin(across * 13 + seed + i) * np.sin(up * 9 + i)) * 9, 0, 1)
        elif i in dead: q = snag(high * 0.95, rnd)
        else:
            src, asp = tree(name); src = bitten(src, rnd) if k == 0 else src; w, h = int(high * broad * rnd.uniform(0.92, 1.22) * PX), int(high * C20 * PX); q = src[:, ::-1] if rnd.uniform() < 0.5 else src; q = small(q, w, h); q[..., :3] /= np.maximum(q[..., 3:], 1e-3)
            tint = np.array([[0.96, 1.02, 0.80], [1.20, 1.14, 0.86], [0.86, 0.98, 0.88], [0.90, 0.94, 0.86]][k]) * rnd.uniform(0.80, 1.22) * (1 + rnd.uniform(-0.09, 0.09, 3) * [1, 0.3, 1])
            up = np.linspace(1, 0, h)[:, None]; across = np.linspace(-1, 1, w)[None]; crown = 0.62 if k in (0, 1) else 0.5
            shade = 0.44 + 0.71 * np.clip((up - 0.08) / 0.70, 0, 1) ** 0.9; shade = shade * (1.0 - 0.38 * across ** 2 * (up < crown + 0.2)) * (1.0 + 0.30 * np.clip((up - 0.70) / 0.3, 0, 1)); q[..., :3] *= tint * shade[..., None]          # (its foot in the dark, its head in the light, its sides turning away)
        h, w = q.shape[:2]; cx = int(W / 2 + x * PX); foot = H - 1 - int((z + DEEP / 2) * S20 * PX); x0 = cx - w // 2; y0 = foot - h + 1
        # (the dark between it and those behind it: round its whole shape, most below)
        soft = Image.fromarray(np.uint8(np.clip(q[..., 3], 0, 1) * 255)); pad = int(1.5 * PX); big = Image.new('L', (w + 2 * pad, h + 2 * pad), 0); big.paste(soft, (pad, int(pad * 1.25))); big = np.asarray(big.resize((big.width // 6, big.height // 6)).filter(ImageFilter.GaussianBlur(pad / 12)).resize(big.size, Image.BILINEAR)).astype(np.float32) / 255
        def paste(dst, src, X, Y, fn):
            a, b = max(0, X), max(0, Y); c, d = min(W, X + src.shape[1]), min(H, Y + src.shape[0])
            if c > a and d > b: s = (slice(b, d), slice(a, c)); dst[s] = fn(dst[s], src[b - Y:d - Y, a - X:c - X])
        paste(out, big, x0 - pad, y0 - pad, lambda D, B: np.dstack([D[..., :3] * (1 - 0.60 * B[..., None]), D[..., 3]]))
        paste(out, q, x0, y0, lambda D, Q: np.dstack([D[..., :3] * (1 - Q[..., 3:]) + Q[..., :3] * Q[..., 3:], D[..., 3] + Q[..., 3] * (1 - D[..., 3])]))
    s = np.stack([np.asarray(Image.fromarray(out[..., k]).resize((size - 6, size - 4), Image.BOX)) for k in range(4)], -1); full = np.zeros((size, size, 4), np.float32); full[4:, 3:-3] = s; return full
if __name__ == '__main__':
    sheet = Image.new('RGB', (6 * 390, 390), (96, 104, 60))
    for i, (leaf, seed, loose) in enumerate([(False, 3, 0), (True, 4, 0), (False, 11, 0), (True, 12, 0), (False, 21, 1), (True, 22, 1)]):
        q = clump(leaf, seed, loose=loose); a = q[..., 3:]; print(leaf, seed, 'covers', round(float((a > 0.5).mean()), 2)); c = np.power(np.clip(q[..., :3] * 1.6 + np.power(np.array([96, 104, 60]) / 255, 2.2) * (1 - a), 0, 1), 1 / 2.2)
        sheet.paste(Image.fromarray(np.uint8(c * 255)).resize((384, 384), Image.LANCZOS), (i * 390 + 3, 3))
    sheet.save(os.path.join(os.path.dirname(here), 'shots/stands.png'))
