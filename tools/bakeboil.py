# Makes art/boil.webp: python3 tools/bakeboil.py [folder for a sheet to look at]. Half a minute. What is in it: tools/bakeboil.c.
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); N = 512
with tempfile.TemporaryDirectory() as t:
    subprocess.check_call(['gcc', '-O3', '-ffast-math', '-march=native', '-fopenmp', '-o', t + '/bake', here + '/bakeboil.c', '-lm'])
    subprocess.check_call([t + '/bake', t + '/raw'])
    P = np.fromfile(t + '/raw', np.uint8).reshape(4, N, N)
h = P[3].astype(np.float32); lo, hi = np.percentile(h, [0.5, 99.5]); P = np.stack([P[0], P[1], P[2], np.clip((h - lo) / (hi - lo) * 255, 0, 255).astype(np.uint8)])          # (how far it stands out: the whole of the byte)
Image.fromarray(np.vstack([np.hstack([P[0], P[1]]), np.hstack([P[2], P[3]])]), 'L').convert('RGB').save(here + '/../art/boil.webp', quality=int(os.environ.get('Q', 74)), method=6)
print('art/boil.webp', os.path.getsize(here + '/../art/boil.webp') // 1024, 'KB', 'm', P[2].mean() / 255, 'h', P[3].mean() / 255)
if len(sys.argv) > 1:
    F = P.astype(np.float32) / 255; dx, dy, m, h = F[0] * 2 - 1, F[1] * 2 - 1, F[2], F[3]; out = [np.repeat(h[..., None], 3, -1)]
    for sx, sy, sz in ((-0.7, 0.6, 0.3), (0.9, 0.1, 0.1)): lit = np.clip(m + dx * sx + dy * sy, 0, 1.6); out.append(np.stack([lit * 0.6 + m * s for s in (0.10, 0.14, 0.2)], -1))
    im = np.hstack(out); Image.fromarray((np.clip(np.vstack([im, im])[:768], 0, 1) ** (1 / 1.6) * 255).astype(np.uint8)).save(sys.argv[1] + '/boil.jpg', quality=85)
