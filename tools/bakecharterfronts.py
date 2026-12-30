# The house fronts of the Charterlands (act 8, SIGNET): photographs, front on, cut at a floor's and a bay's line and laid side by side, 4 x 2 pictures of 512, into art/charter-fronts.webp.
#   python3 tools/bakecharterfronts.py <folder of the pngs> [out]
# Order: greystone (8 bays x 4 floors), plaster (8 x 3), grand (5 x 4), factory (5 x 3) | village (4 x 2: two of brick, two of timber), masonry (one picture, goes on without a seam), slates, tiles. The shader (src/areas/charter-city-look.js, TILE) has the same numbers.
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import map_coordinates, gaussian_filter
D, OUT, S = sys.argv[1].rstrip('/') + '/', (sys.argv[2] if len(sys.argv) > 2 else 'art/charter-fronts.webp'), 512
def even(a, r=170):      # (what light there was more of on one side than on the other goes out)
    l = gaussian_filter(a.mean(2), r, mode='nearest'); return a * (l.mean() / l)[:, :, None]
def cut(a, x0, x1, y0, y1, tw, th):
    k = 3; y = (np.arange(th * k) + 0.5) / (th * k) * (y1 - y0) + y0 - 0.5; x = (np.arange(tw * k) + 0.5) / (tw * k) * (x1 - x0) + x0 - 0.5; Y, X = np.meshgrid(y, x, indexing='ij')
    b = np.stack([map_coordinates(a[:, :, c], [Y, X], order=1, mode='reflect') for c in range(3)], 2); b = b.reshape(th, k, tw, k, 3).mean((1, 3))
    return np.asarray(Image.fromarray(np.uint8(np.clip(b, 0, 255))).filter(ImageFilter.UnsharpMask(0.8, 70, 0))).astype(float)
def round_(a, m=70):      # (its left side goes over into its right one, its foot into its top: no seam)
    h, w, _ = a.shape; t = np.linspace(0, 1, m)[None, :, None]; b = a[:, :w - m].copy(); b[:, :m] = a[:, :m] * t + a[:, w - m:] * (1 - t); t = np.linspace(0, 1, m)[:, None, None]; c = b[:h - m].copy(); c[:m] = b[:m] * t + b[h - m:] * (1 - t); return c
load = lambda n: np.asarray(Image.open(D + n + '.png').convert('RGB')).astype(float)
def floors(a, x0, x1, ys, th): return np.concatenate([cut(a, x0, x1, y0, y1, S, h) for (y0, y1), h in zip(ys, th)], 0)
g = floors(even(load('greystone')), 32, 985.5, [(0, 201), (201, 408), (408, 620), (620, 841)], [128] * 4)
p = floors(even(load('plaster')), 0, 1024, [(198, 462), (462, 742), (742, 1008)], [171, 171, 170])
r = floors(even(load('grand')), 2.6, 1001, [(0, 221), (221, 425), (425, 656), (656, 873)], [128] * 4)
f = floors(even(load('factory')), 0, 1024, [(243, 509), (509, 775), (775, 1036)], [171, 171, 170])
v = load('village'); v = np.concatenate([np.concatenate([cut(v, a0, a1, -100, 345, 256, 256), cut(v, a0, a1, 345, 800, 256, 256)], 0) for a0, a1 in ((4, 506), (512, 1020))], 1)
sq = lambda a: np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 255))).resize((S, S), Image.LANCZOS)).astype(float)
m, sl, ti = [sq(round_(even(load(n), 90))) for n in ('plinth', 'slates', 'tiles')]
tiles = [g, p, r, f, v, m, sl, ti]
sheet = np.uint8(np.clip(np.concatenate([np.concatenate(tiles[:4], 1), np.concatenate(tiles[4:], 1)], 0), 0, 255))
Image.fromarray(sheet).save(OUT, quality=84, method=6); print(OUT, sheet.shape)
for n, t in zip('greystone plaster grand factory village masonry slates tiles'.split(), tiles): print(n, 'mean (linear)', ((t.reshape(-1, 3) / 255.0) ** 2).mean(0).round(3))
