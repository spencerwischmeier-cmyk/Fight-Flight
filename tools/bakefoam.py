# art/foam.webp from tools/bakefoam.c: python3 tools/bakefoam.py [out.webp]   (needs gcc, numpy, Pillow; half a minute)
# (with two photographs, seamless and from straight above, in the place of what the C file makes: ... out.webp net.webp boil.webp)
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '../art/foam.webp'); N = 1024; M = 512
with tempfile.TemporaryDirectory() as d:
    subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-o', d + '/b', here + '/bakefoam.c', '-lm']); subprocess.check_call([d + '/b', d + '/o'])
    a, b = np.fromfile(d + '/o', np.float32).reshape(2, N, N)
def photo(f): return np.asarray(Image.open(f).convert('L').resize((N, N), Image.LANCZOS)).astype(np.float32)
if len(sys.argv) > 3: a, b = photo(sys.argv[2]), photo(sys.argv[3])
def half(x): return x.reshape(M, 2, M, 2).mean((1, 3))
def even(x):          # every value as often as every other: then foam over `1 - want` covers just `want` of the water
    o = np.argsort(x, axis=None); r = np.empty(o.size, np.float32); r[o] = np.linspace(0, 1, o.size); return r.reshape(x.shape)
net = even(half(a) if len(sys.argv) > 3 else half(np.maximum(a, np.quantile(a, .002)))); boil = half(b); lo, hi = np.quantile(boil, [.004, .996]); boil = np.clip((boil - lo) / (hi - lo), 0, 1)
high = boil * .75 + .5 * np.clip(net - .45, 0, .4); sx = (np.roll(high, -1, 1) - np.roll(high, 1, 1)); sy = (np.roll(high, -1, 0) - np.roll(high, 1, 0))
s = 2.2 * np.sqrt((sx ** 2).mean() + (sy ** 2).mean()); lay = lambda q: np.clip(.5 + .5 * np.tanh(q / s), 0, 1)
im = np.vstack([np.hstack([net, boil]), np.hstack([lay(sx), lay(sy)])])
Image.fromarray((im * 255 + .5).astype(np.uint8)).save(out, quality=72, method=6); print(out, os.path.getsize(out), 'bytes')
