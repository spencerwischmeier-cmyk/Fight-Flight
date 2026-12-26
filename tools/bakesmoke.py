# Makes art/smoke.webp: python3 tools/bakesmoke.py [folder for a sheet to look at]. A minute or so. What is in it: tools/bakesmoke.c.
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); W = 1024
with tempfile.TemporaryDirectory() as t:
    subprocess.check_call(['gcc', '-O3', '-ffast-math', '-march=native', '-o', t + '/bake', here + '/bakesmoke.c', '-lm'])
    subprocess.check_call([t + '/bake', t + '/raw'])
    P = np.fromfile(t + '/raw', np.uint8).reshape(4, W, W)
# where there is nothing the lean is none and the light middling, spread out from the edge a little so that nothing dark bleeds in when it is drawn small
P = P.copy(); none = P[3] < 3
P[0][none] = P[1][none] = 128; P[2][none] = 128
# four grey pages side by side in one picture (grey keeps them apart: colour is saved at half size)
sheet = np.vstack([np.hstack([P[0], P[1]]), np.hstack([P[2], P[3]])])
Image.fromarray(sheet, 'L').convert('RGB').save(here + '/../art/smoke.webp', quality=int(os.environ.get('Q', 78)), method=6)
print('art/smoke.webp', os.path.getsize(here + '/../art/smoke.webp') // 1024, 'KB')
if len(sys.argv) > 1:          # lit from the upper left, the upper right and from behind, over blue
    F = P.astype(np.float32) / 255; dx, dy, m, a = F[0] * 2 - 1, F[1] * 2 - 1, F[2], F[3]; out = []
    for sx, sy in ((-0.6, 0.7), (0.8, 0.3)):
        lit = np.clip(m + dx * sx + dy * sy, 0, 1.4); sky = np.array([0.32, 0.45, 0.62]); c = np.stack([lit * k + m * s for k, s in ((0.78, 0.10), (0.74, 0.13), (0.66, 0.17))], -1)
        im = c * a[..., None] + sky * (1 - a[..., None]); out.append(im)
    Image.fromarray((np.clip(np.hstack(out), 0, 1) ** (1 / 1.6) * 255).astype(np.uint8)).save(sys.argv[1] + '/bake.jpg', quality=88)
