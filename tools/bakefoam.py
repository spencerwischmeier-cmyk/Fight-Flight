# art/foam-2.webp: python3 tools/bakefoam.py art/foam-2.webp foam-lace.webp foam-churn.webp  (two photographs, seamless and from straight above: the net and the boil; the lead made them for round 17)
# (without them the two are drawn by tools/bakefoam.c, as in round 17; needs gcc, numpy, Pillow; half a minute)
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '../art/foam.webp'); N = 1024; M = 512
with tempfile.TemporaryDirectory() as d:
    subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-o', d + '/b', here + '/bakefoam.c', '-lm']); subprocess.check_call([d + '/b', d + '/o'])
    a, b = np.fromfile(d + '/o', np.float32).reshape(2, N, N)
def photo(f): return np.asarray(Image.open(f).convert('L').resize((N, N), Image.LANCZOS)).astype(np.float32)
def level(x):         # the net was photographed a little aslant, its upper part farther off: there it is its own lower part turned half round, the two grown together along the threads
    y = (np.arange(N) + .5) / N; ease = lambda a, b: np.clip((y - a) / (b - a), 0, 1); w = np.maximum(1 - ease(.41, .50), ease(.86, .965))[:, None]; o = np.roll(x[::-1, ::-1], -int(.06 * N), 0); f = lambda q: (q - q.min()) / np.ptp(q)
    m = np.clip(((w * 2 - 1) * 1.6 + .6 * (f(o) - f(x))) * 2.5 + .5, 0, 1); m = m * m * (3 - 2 * m); return x + (o - x) * m
def flat(x, k):       # without what is lighter or darker over a fifth of the square: from high up one would see the squares by it
    f = np.fft.fftfreq(N) * N; far = np.exp(-(f[:, None] ** 2 + f[None] ** 2) / (2 * 3.0 ** 2)); w = np.fft.ifft2(np.fft.fft2(x) * far).real; return x - k * (w - w.mean())
if len(sys.argv) > 3: a, b = flat(level(photo(sys.argv[2])), .9), flat(photo(sys.argv[3]), .8)
def half(x): return x.reshape(M, 2, M, 2).mean((1, 3))
def even(x):          # every value as often as every other: then foam over `1 - want` covers just `want` of the water
    o = np.argsort(x, axis=None); r = np.empty(o.size, np.float32); r[o] = np.linspace(0, 1, o.size); return r.reshape(x.shape)
net = even(half(a) if len(sys.argv) > 3 else half(np.maximum(a, np.quantile(a, .002)))); boil = half(b); lo, hi = np.quantile(boil, [.004, .996]); boil = np.clip((boil - lo) / (hi - lo), 0, 1)
high = boil * .75 + .5 * np.clip(net - .45, 0, .4); sx = (np.roll(high, -1, 1) - np.roll(high, 1, 1)); sy = (np.roll(high, -1, 0) - np.roll(high, 1, 0))
s = 2.2 * np.sqrt((sx ** 2).mean() + (sy ** 2).mean()); lay = lambda q: np.clip(.5 + .5 * np.tanh(q / s), 0, 1)
im = np.vstack([np.hstack([net, boil]), np.hstack([lay(sx), lay(sy)])])
Image.fromarray((im * 255 + .5).astype(np.uint8)).save(out, quality=72, method=6); print(out, os.path.getsize(out), 'bytes')
