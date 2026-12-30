# The house fronts of Halcyon (act 7, TOWERS): eight photographs, front on, cut at a floor's and a bay's line and laid side by side, 4 x 2 pictures of 512, into art/city-fronts.webp.
#   python3 tools/bakefronts.py <folder of the pngs> [out]
# Each picture is a whole number of cells (a cell: one bay wide, one floor high), so any cell may stand beside any other: the shader (src/areas/city-towers-look.js) throws the dice for every floor. FRONTS there has the same numbers.
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import map_coordinates, gaussian_filter
D, OUT, S = sys.argv[1].rstrip('/') + '/', (sys.argv[2] if len(sys.argv) > 2 else 'art/city-fronts.webp'), 512
# name: metres of picture a bay and a floor are (points), where a cell begins (parts of one), how many cells
CUT = {'glass': (70.69, 111.01, 0.11, 0.97, 13, 8), 'bronze': (74.25, 106.0, 0.06, 0.0, 12, 9), 'stone': (108.28, 121.25, 0.125, 0.39, 9, 8), 'brick': (84.70, 114.72, 0.205, 0.97, 11, 7), 'balconies': (257.32, 101.89, 0.045, 0.0, 3, 10), 'concrete': (111.33, 122.54, 0.07, 0.93, 9, 7)}
def even(a):      # (what light there was more of on one side than on the other goes out)
    l = gaussian_filter(a.mean(2), 190, mode='nearest'); return a * (l.mean() / l)[:, :, None]
def cut(a, x0, y0, w, h, tw=S, th=S):
    k = 3; y = (np.arange(th * k) + 0.5) / (th * k) * h + y0 - 0.5; x = (np.arange(tw * k) + 0.5) / (tw * k) * w + x0 - 0.5; Y, X = np.meshgrid(y, x, indexing='ij')
    b = np.stack([map_coordinates(a[:, :, c], [Y, X], order=1, mode='nearest') for c in range(3)], 2); b = b.reshape(th, k, tw, k, 3).mean((1, 3))
    return np.asarray(Image.fromarray(np.uint8(np.clip(b, 0, 255))).filter(ImageFilter.UnsharpMask(0.8, 70, 0)))
load = lambda n: np.asarray(Image.open(D + n + '.png').convert('RGB')).astype(float)
tiles = []
for n, (px, py, u, v, nx, ny) in CUT.items():
    x0, y0 = u * px, v * py - (py if v * py + ny * py > 1024 else 0)
    if y0 < 0: y0 += py; ny_ = ny if y0 + ny * py <= 1025 else ny - 1
    else: ny_ = ny
    assert x0 + nx * px <= 1026 and y0 + ny_ * py <= 1026 and ny_ == ny, (n, x0 + nx * px, y0 + ny_ * py, ny_)
    tiles.append(cut(even(load(n)), x0, y0, nx * px, ny * py))
# the old town: four houses, four floors; each house as wide as the others
a = load('oldtown'); xs = [0, 263, 530, 806, 1024]; t = [cut(a, xs[i] + 3, 18, xs[i + 1] - xs[i] - 6, 247.5 * 4, 128) for i in range(4)]; tiles.append(np.concatenate(t, 1))
# four roofs from above
a = load('roofs'); R = [(388, 66, 350, 392), (384, 540, 398, 432), (4, 88, 310, 338), (4, 516, 282, 440)]; q = [cut(a, *r, 256, 256) for r in R]; tiles.append(np.concatenate([np.concatenate(q[:2], 1), np.concatenate(q[2:], 1)], 0))
sheet = np.concatenate([np.concatenate(tiles[:4], 1), np.concatenate(tiles[4:], 1)], 0)
Image.fromarray(sheet).save(OUT, quality=86, method=6); print(OUT, sheet.shape)
for n, t in zip([*CUT, 'oldtown', 'roofs'], tiles): m = (t.reshape(-1, 3) / 255.0) ** 2; print(n, 'mean (linear)', m.mean(0).round(3))
