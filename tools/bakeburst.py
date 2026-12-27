# Makes art/burst.webp and art/burst-heat.webp (src/burst-picture.js) out of what tools/bakeburst.c works out.
#   python3 tools/bakeburst.py [cells across: 96] [seed: 7]         works it out (some two minutes of processor) and packs it
#   RAW=<file> python3 tools/bakeburst.py                          packs one that is there (<file>.log: its sizes)
# The box the burst was worked out in grew by steps; here every picture is cut out again as wide as a smooth curve says, just wide enough, and that curve is written into src/burst-picture.js.
import os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); SHOTS, PX, SIDE, N = 49, 146, 7, 1024
SET = dict(DENSE='3.0', SWELL='5.5', OUT='115', GUST='230', EPS='14', COOL='1.75', R0='2.3', DRIFT='72')
raw = os.environ.get('RAW')
if not raw:
    d = tempfile.mkdtemp(); raw = d + '/raw'; subprocess.check_call(['gcc', '-O3', '-ffast-math', '-march=native', '-o', d + '/bake', here + '/bakeburst.c', '-lm'])
    subprocess.check_call([d + '/bake', raw, *(sys.argv[1:3] or ['96', '7'])], stdout=open(raw + '.log', 'w'), env={**SET, **os.environ})
P = np.fromfile(raw, np.uint8); n = P.size // (PX * PX * 5); box = np.array([float(l.split()[2]) for l in open(raw + '.log') if len(l.split()) == 5][:n]); P = P[:n * PX * PX * 5].reshape(n, PX, PX, 5).astype(np.float32)
# how far out each reaches (what can be seen of it), in shares of its own picture, and in metres (across: half the height; along: half as much again)
y = np.abs((np.arange(PX) + 0.5) / PX * 2 - 1); need = []
for i in range(n):
    a = P[i, :, :, 3] > 14; r = max(y[a.any(1)].max(initial=0.05), y[a.any(0)].max(initial=0.05)); need.append(r * box[i] * 1.06)
need = np.array(need); wide = np.maximum.accumulate(need)
for _ in range(60): wide[1:-1] = np.maximum((wide[:-2] + wide[1:-1] * 2 + wide[2:]) / 4, need[1:-1])          # (smooth, and never too narrow)
wide = np.maximum.accumulate(np.minimum(wide, box))
pages = [np.full((N, N), v, np.float32) for v in (128, 128, 128, 0, 0)]
for i in range(SHOTS):
    k = min(i, n - 1); s = wide[k] / box[k]; o = PX / 2
    for c in range(5):          # (the light where there is no smoke: none that leans, so that nothing bleeds in at the edge)
        f = P[k, :, :, c].copy()
        if c < 3: f[P[k, :, :, 3] < 4] = 128
        im = Image.fromarray(f, 'F').transform((PX, PX), Image.AFFINE, (s, 0, o - s * o, 0, s, o - s * o), Image.BICUBIC, fillcolor=128 if c < 3 else 0); im = np.clip(np.asarray(im), 0, 255).copy()
        if c > 2: im[:2] = im[-2:] = 0; im[:, :2] = im[:, -2:] = 0
        if c == 4: soft = np.asarray(Image.fromarray(im.astype(np.uint8)).filter(ImageFilter.GaussianBlur(7))).astype(np.float32); im = np.clip(im + 0.9 * (im - soft) * np.clip(im / 90, 0, 1), 0, 255)          # (the folds of the fire drawn a little deeper than they were worked out)
        pages[c][i // SIDE * PX:i // SIDE * PX + PX, i % SIDE * PX:i % SIDE * PX + PX] = im
P8 = [np.clip(p + 0.5, 0, 255).astype(np.uint8) for p in pages]
Image.fromarray(np.vstack([np.hstack(P8[:2]), np.hstack(P8[2:4])]), 'L').convert('RGB').save(here + '/../art/burst.webp', quality=int(os.environ.get('Q', 74)), method=6)
Image.fromarray(P8[4], 'L').convert('RGB').save(here + '/../art/burst-heat.webp', quality=int(os.environ.get('Q', 74)), method=6)
js = here + '/../src/burst-picture.js'; t = open(js).read(); t = re.sub(r'export const BOX = \[.*?\];', 'export const BOX = [' + ', '.join(f'{wide[min(i, n - 1)]:.2f}' for i in range(SHOTS)) + '];', t, flags=re.S); open(js, 'w').write(t)
print(*(f'art/{f}.webp {os.path.getsize(here + "/../art/" + f + ".webp") // 1024} KB' for f in ('burst', 'burst-heat')), 'half as high as', wide[0].round(1), 'to', wide[-1].round(1), 'm', n, 'pictures')
