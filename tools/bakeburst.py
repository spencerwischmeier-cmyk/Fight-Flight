# Makes art/burst.webp and art/burst-heat.webp (src/burst-picture.js) out of what tools/bakeburst.c works out.
#   python3 tools/bakeburst.py [cells across: 80] [seed: 7]         works it out (one to two minutes of processor) and packs it
#   RAW=<file> python3 tools/bakeburst.py                          packs one that is there (<file>.log: its sizes)
# The box the burst was worked out in grew by steps; here every picture is cut out again as wide and as long as smooth curves say, just enough, and those curves are written into src/burst-picture.js.
import os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); SHOTS, PX, SIDE, N = 49, 146, 7, 1024
SET = dict(DENSE='3.0', SWELL='5.5', OUT='115', GUST='230', EPS='14', COOL='1.75', R0='2.3', DRIFT='72')
raw = os.environ.get('RAW')
if not raw:
    d = tempfile.mkdtemp(); raw = d + '/raw'; subprocess.check_call(['gcc', '-O3', '-ffast-math', '-march=native', '-o', d + '/bake', here + '/bakeburst.c', '-lm'])
    subprocess.check_call([d + '/bake', raw, *(sys.argv[1:3] or ['80', '7'])], stdout=open(raw + '.log', 'w'), env={**SET, **os.environ})
P = np.fromfile(raw, np.uint8); n = P.size // (PX * PX * 5); box = np.array([float(l.split()[2]) for l in open(raw + '.log') if len(l.split()) == 5][:n]); P = P[:n * PX * PX * 5].reshape(n, PX, PX, 5).astype(np.float32)
# how far out each reaches (what can be seen of it), in metres: across (half of it), and along (half of it, and where its middle stands)
y = (np.arange(PX) + 0.5) / PX * 2 - 1; across, lo, hi = [], [], []
for i in range(n):
    a = P[i, :, :, 3] > 14; r = np.abs(y)[a.any(1)].max(initial=0.05); x = y[a.any(0)]; across.append(r * box[i] * 1.07); lo.append(x.min(initial=0) * box[i] * 1.5); hi.append(x.max(initial=0) * box[i] * 1.5)
def smooth(v, least):          # (a smooth curve, never inside what is needed)
    v = np.array(v, float)
    for _ in range(80): v[1:-1] = np.maximum((v[:-2] + v[1:-1] * 2 + v[2:]) / 4, least[1:-1])
    return v
across = np.maximum.accumulate(across); across = smooth(across, across); lo = -smooth(-np.array(lo) * 1.05, -np.array(lo) * 1.05); hi = smooth(np.array(hi) * 1.05, np.array(hi) * 1.05)
mid, long = (lo + hi) / 2, np.maximum((hi - lo) / 2, across * 1.02); long = np.maximum.accumulate(long)
pages = [np.full((N, N), v, np.float32) for v in (128, 128, 128, 0, 0)]
for i in range(SHOTS):
    k = min(i, n - 1); sy, sx, o = across[k] / box[k], long[k] / box[k] / 1.5, PX / 2; ox = o + mid[k] / box[k] / 1.5 * o
    for c in range(5):          # (the light where there is no smoke: none that leans, so that nothing bleeds in at the edge)
        f = P[k, :, :, c].copy()
        if c < 3: f[P[k, :, :, 3] < 4] = 128
        im = Image.fromarray(f, 'F').transform((PX, PX), Image.AFFINE, (sx, 0, ox - sx * o, 0, sy, o - sy * o), Image.BICUBIC, fillcolor=128 if c < 3 else 0); im = np.clip(np.asarray(im), 0, 255).copy()
        if c > 2: im[:2] = im[-2:] = 0; im[:, :2] = im[:, -2:] = 0
        if c == 4: soft = np.asarray(Image.fromarray(im.astype(np.uint8)).filter(ImageFilter.GaussianBlur(7))).astype(np.float32); im = np.clip(im + 0.9 * (im - soft) * np.clip(im / 90, 0, 1), 0, 255)          # (the folds of the fire drawn a little deeper than they were worked out)
        pages[c][i // SIDE * PX:i // SIDE * PX + PX, i % SIDE * PX:i % SIDE * PX + PX] = im
sys.path.insert(0, here); from bakesplash import splash          # (water thrown up, in the last ten places of the heat: the burst is cold by then)
for i, a in enumerate(splash()): q = SHOTS - 10 + i; pages[4][q // SIDE * PX:q // SIDE * PX + PX, q % SIDE * PX:q % SIDE * PX + PX] = a
P8 = [np.clip(p + 0.5, 0, 255).astype(np.uint8) for p in pages]
Image.fromarray(np.vstack([np.hstack(P8[:2]), np.hstack(P8[2:4])]), 'L').convert('RGB').save(here + '/../art/burst.webp', quality=int(os.environ.get('Q', 74)), method=6)
Image.fromarray(P8[4], 'L').convert('RGB').save(here + '/../art/burst-heat.webp', quality=int(os.environ.get('Q', 74)), method=6)
js = here + '/../src/burst-picture.js'; t = open(js).read()
for name, v in (('BOX', across), ('LONG', long), ('MID', mid)): t = re.sub(name + r' = \[.*?\];', name + ' = [' + ', '.join(f'{v[min(i, n - 1)]:.2f}' for i in range(SHOTS)) + '];', t, flags=re.S)
open(js, 'w').write(t)
print(*(f'art/{f}.webp {os.path.getsize(here + "/../art/" + f + ".webp") // 1024} KB' for f in ('burst', 'burst-heat')), 'half as high as', across[0].round(1), 'to', across[-1].round(1), 'm, half as long as', long[0].round(1), 'to', long[-1].round(1), 'm', n, 'pictures')
