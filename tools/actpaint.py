# The countries of the acts still to come, painted in the dark: outlines in mist, one picture an act, art/pic-act-<id>.webp (1040 x 520), for the page of the eight acts (src/menu-acts.js).
# They stand there until the country is made and photographed (then the photograph takes the same name). usage: python3 tools/actpaint.py [id ...]
import sys, os
import numpy as np
from PIL import Image, ImageFilter
W, H, S = 1040, 520, 2
w, h = W * S, H * S
X = np.linspace(0, 1, w); Y = np.linspace(0, 1, h)[:, None]
rng = np.random.default_rng(7)
def noise1(n, seed):          # one line of smooth noise with n knots across the picture
    r = np.random.default_rng(seed); k = r.random(n + 3); t = X * n; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); return k[i] * (1 - f) + k[i + 1] * f
def fbm(n, seed, oct=6, gain=.5, ridge=False):
    out = np.zeros(w); a = 1; tot = 0
    for o in range(oct):
        v = noise1(n * 2 ** o, seed + o * 31); v = 1 - np.abs(2 * v - 1) if ridge else v
        out += a * v; tot += a; a *= gain
    return out / tot
def noise2(nx, ny, seed):
    r = np.random.default_rng(seed); g = Image.fromarray((r.random((ny, nx)) * 255).astype('uint8')); return np.asarray(g.resize((w // 4, h // 4), Image.BICUBIC).resize((w, h), Image.BILINEAR)).astype('float32') / 255
def cloud(seed, stretch=3): return sum(noise2(max(3, 6 * 2 ** o // stretch + 2), 5 * 2 ** o, seed + o) * .55 ** o for o in range(6)) / 2.16          # (`stretch`: so much longer than high)
def lerp(a, b, t): return a * (1 - t) + b * t
def col(c): return np.array(c, 'float32')
class Pic:
    def __init__(s, top, low, sun=None, glow=(1, .8, .5), horizon=.6, clouds=.25, seed=1):
        t = np.clip(Y / horizon, 0, 1)[..., None] ** 1.4; s.a = lerp(col(top), col(low), t) * np.ones((h, w, 1), 'float32')
        c = cloud(seed)[..., None]; s.a = s.a * (1 - clouds + clouds * 2 * np.clip((c - .3) * 2, 0, 1)); s.haze = col(low)
        if sun: d = np.hypot((X[None] - sun[0]) * 2, Y - sun[1])[..., None]; s.a += col(glow) * (.55 * np.exp(-d * 5) + .5 * np.exp(-(d * 26) ** 2))
    def mask(s, m, c, haze=0.0, foot=0.0, blur=0):          # what m covers (0 to 1) in the colour c, gone so far into the haze, and further at its foot
        if blur: m = np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(blur))).astype('float32') / 255
        m = m[..., None]; k = np.clip(haze + foot * np.clip((Y - .45) * 2.4, 0, 1), 0, 1)[..., None]; s.a = lerp(s.a, lerp(col(c), s.haze, k), m)
    def under(s, line): return np.clip((Y - line[None]) * h / 1.6, 0, 1)
    def mist(s, y, wide, k, seed, c=None): m = np.exp(-((Y - y) / wide) ** 2) * (0.35 + .9 * cloud(seed, 6)) * k; s.a = lerp(s.a, col(c) if c else s.haze, np.clip(m, 0, 1)[..., None])
    def water(s, y, c, k=.6):          # from y down a still water that gives back what stands over it
        n = int(y * h); below = h - n; src = s.a[max(0, n - below):n][::-1]; src = np.pad(src, ((0, below - len(src)), (0, 0), (0, 0)), 'edge'); rip = (noise2(30, 160, 5)[n:, :, None] - .5)
        im = Image.fromarray((np.clip(src, 0, 1) * 255).astype('uint8')).filter(ImageFilter.BoxBlur((3, 14))); ref = np.asarray(im).astype('float32') / 255; t = np.linspace(0, 1, below)[:, None, None]
        s.a[n:] = lerp(col(c), ref, k * (1 - .5 * t)) * (1 + rip * (.25 + .5 * t))
    def save(s, name):
        a = s.a * (1 - .32 * np.clip(np.hypot((X[None] - .5) * 1.25, Y - .5), 0, 1) ** 2)[..., None]; a = np.clip(a, 0, 1); im = Image.fromarray((a * 255).astype('uint8')).resize((W, H), Image.LANCZOS)
        g = np.asarray(im).astype('float32') + np.random.default_rng(3).normal(0, 2.0, (H, W, 1)); Image.fromarray(np.clip(g, 0, 255).astype('uint8')).save(f'art/pic-act-{name}.webp', quality=72, method=6); print(name, os.path.getsize(f'art/pic-act-{name}.webp') // 1024, 'KB')
def boxes(line, spec):          # walls standing on their heights: [x0, x1, top]
    for x0, x1, y in spec: i, j = int(x0 * w), max(int(x0 * w) + 1, int(x1 * w)); line[i:j] = np.minimum(line[i:j], y)
    return line

def delta():
    p = Pic((.10, .15, .15), (.42, .47, .38), sun=(.62, .40), glow=(.42, .36, .20), horizon=.52, clouds=.35, seed=11)
    for i, (y, a, n) in enumerate([(.42, .10, 3), (.47, .09, 4), (.52, .07, 6)]):
        l = y - a * fbm(n, 40 + i * 9, 5) + .008 * noise1(260, 70 + i); p.mask(p.under(l), (.07, .12, .09), .72 - i * .2, .5); p.mist(y + .04, .035, .75, 20 + i)
    p.water(.585, (.16, .17, .11), .75)
    # (the wood on both banks: crowns, one before another, with the river's bend left free)
    for i, (y, a, seed, far) in enumerate([(.565, .06, 1, .34), (.62, .10, 2, .17), (.73, .15, 3, .04)]):
        r = np.random.default_rng(seed); line = np.full(w, 9.0); gap = .56 - i * .03; wide = .05 + i * .115
        for k in range((420, 300, 260)[i]):
            x, s = r.random(), (.008 + .016 * r.random()) * (1 + i * .9)
            if abs(x - gap) < wide + s: continue
            t = min(1, (abs(x - gap) - wide) / (.16 + .1 * i)); s *= .45 + .55 * t; cy = y + .012 * i - a * t ** .95 * (.62 + .5 * r.random()); d = 1 - ((X - x) / s) ** 2; line = np.where(d > 0, np.minimum(line, cy - s * 1.5 * np.sqrt(np.clip(d, 0, 1))), line)
        line = line + .005 * noise1(420, seed + 5); foot = y + .02 + i * .055; m = p.under(line) * np.clip((foot + (.10 if i == 2 else 0) * np.clip((np.abs(X - gap) - wide) / .2, 0, 1) + .012 * noise1(30, seed) - Y) * h / 6, 0, 1); p.mask(m, (.035, .06, .042), far, .1)
        if i < 2: p.mist(y + .03, .03, .5, 60 + i)
    p.save('delta')
def peaks():
    p = Pic((.09, .14, .22), (.50, .56, .62), sun=(.30, .30), glow=(.40, .34, .26), horizon=.62, clouds=.3, seed=21)
    for i in range(5):
        y = .46 + i * .115; a = .30 - i * .012; l = y - a * (fbm(3 + i, 100 + i * 17, 8, .5, True) - .38) * 1.35; m = p.under(l); p.mask(m, (.06, .085, .12), .78 - i * .19, .55 - i * .06)
        if i < 4:          # snow where the wall leans toward the light
            dep = np.clip(Y - l[None], 0, 1); g = np.gradient(np.convolve(np.pad(l, 9, 'edge'), np.ones(19) / 19, 'valid'), X); u = X[None] - dep * (.42 + .25 * noise1(40, 60 + i))[None]
            f = np.interp(u, X, g); lit = np.clip(.42 + f * .55, 0, 1); lit = lit * lit * (3 - 2 * lit) * np.clip(1.25 - dep / (.17 - i * .02) + (noise2(260, 90, 9 + i) - .5) * .9, 0, 1) * m; p.mask(lit, (.62, .69, .78), .40 - i * .08, .25, 1.2)
        p.mist(y + .10, .045, .85 - i * .12, 30 + i)
    p.save('peaks')
def fire():
    p = Pic((.07, .07, .09), (.30, .22, .20), sun=(.56, .30), glow=(.50, .17, .05), horizon=.62, clouds=.45, seed=31)
    d = np.abs(X - .56); cone = .27 + np.maximum(0, d - .022) * 1.25 - .10 * np.exp(-((d - .02) / .30) ** 2) + .10 + .018 * fbm(30, 8, 5)
    # (the smoke leans away from it)
    lean = .56 + np.clip(.36 - Y, 0, 1) * .75; plume = np.exp(-((X[None] - lean) / (.03 + np.clip(.36 - Y, 0, 1) * .42)) ** 2) * (Y < .37); c = cloud(77, 2); p.mask(plume * np.clip((c - .22) * 2.6, 0, 1), (.13, .11, .115), .12); p.a += col((.55, .16, .04)) * (plume * np.exp(-((Y - .35) / .09) ** 2) * np.clip((c - .3) * 2.4, 0, 1))[..., None]
    for i, (cx, top, k) in enumerate([(.16, .50, 1.1), (.86, .47, .95)]): l = top + np.abs(X - cx) * k * .55 + .02 * fbm(24, 90 + i, 5); p.mask(p.under(l) * (Y < .66), (.08, .07, .08), .55, .4)
    p.mask(p.under(cone) * (Y < .68), (.045, .04, .045), .12, .5); r = np.random.default_rng(5)
    for k in range(4):          # lava: thin, broken, down the near side
        x = .56 + (k - 1.5) * .012; ys = np.arange(int(.375 * h), int(.665 * h)); xs = x + (k - 1.4) * .055 * ((ys / h - .375) / .29) + np.cumsum(r.normal(0, .00035, len(ys))); f = np.clip(1.2 - (ys / h - .375) / (.12 + .17 * r.random()), 0, 1) * (.45 + .55 * (np.interp(np.arange(len(ys)), np.arange(0, len(ys), 14), r.random(len(range(0, len(ys), 14))))))
        for q in range(-5, 6): p.a[ys, np.clip((xs * w).astype(int) + q, 0, w - 1)] += col((1.0, .30, .05)) * (f * np.exp(-(q / 2.2) ** 2) * .9)[:, None]
    p.water(.665, (.05, .045, .05), .8); p.mist(.655, .02, .5, 44)
    l = .90 - .16 * fbm(5, 12, 7, .55, True); p.mask(p.under(l), (.02, .02, .022), 0); p.save('fire')
def city():
    p = Pic((.05, .07, .13), (.36, .29, .31), sun=(.44, .54), glow=(.42, .24, .14), horizon=.62, clouds=.3, seed=41); lights = []
    for i, (base, tall, n, far) in enumerate([(.60, .20, 90, .62), (.61, .34, 60, .36), (.62, .43, 34, .14)]):
        r = np.random.default_rng(200 + i); spec = []
        for k in range(n):
            x = r.random(); m = np.exp(-((x - .42) / .17) ** 2) + .55 * np.exp(-((x - .70) / .08) ** 2); wd = (.006 + .011 * r.random()) * (1 + i * .35); top = base - tall * (.12 + .88 * m) * (.35 + .65 * r.random()); spec.append((x, x + wd, top))
            if r.random() < .3 and m > .5: spec.append((x + wd * .42, x + wd * .55, top - .03 * r.random() - .015))
            elif r.random() < .4: spec.append((x + wd * .2, x + wd * .8, top - .012))
            if i: lights += [(x, wd, top, base, r.random(), i)]
        p.mask(p.under(boxes(np.full(w, base), spec)) * (Y < .66), (.055, .06, .09), far, .25)
        if i:
            for x, wd, top, b, q, o in [t for t in lights if t[5] == i]:
                rr = np.random.default_rng(int(q * 1e6))
                for yy in np.arange(top + .012, b - .004, .0105):
                    for xx in np.arange(x + .0014, x + wd - .001, .0026):
                        if rr.random() < .30: a, c = int(yy * h), int(xx * w); s = .35 + .65 * rr.random(); p.a[a:a + 4, c:c + 3] += col((.62, .42, .20) if rr.random() < .8 else (.40, .48, .56)) * s * (.45 + .3 * i)
    p.mist(.60, .03, .45, 51); p.water(.64, (.05, .055, .08), .85)
    # (the great bridge over the bay)
    deck = .705 - .02 * np.exp(-((X - .55) / .5) ** 2); m = (np.abs(Y - deck[None]) < .0028).astype('float32')
    for t in (.28, .80): m = np.maximum(m, ((np.abs(X[None] - t) < .0034) | (np.abs(X[None] - t - .011) < .0034)) & (Y > .47) & (Y < .80)); 
    span = .52; u = (X - .28) / span; cable = np.where((u >= 0) & (u <= 1), .475 + .215 * (1 - (2 * u - 1) ** 2), np.where(u < 0, .475 + .235 * np.clip(-u / .55, 0, 1), .475 + .235 * np.clip((u - 1) / .4, 0, 1))); m = np.maximum(m, np.abs(Y - cable[None]) < .0017); hang = (np.abs((X * 90) % 1 - .5) < .045)[None] & (Y > cable[None]) & (Y < deck[None]); m = np.maximum(m, hang * .7)
    p.mask(m.astype('float32'), (.03, .03, .045), .06); r = np.random.default_rng(6)
    for x in np.arange(.01, .99, .0145): a, c = int((deck[int(x * w)] - .008) * h), int(x * w); p.a[a - 2:a + 2, c - 2:c + 2] += col((.75, .52, .26))
    p.save('city')
def charter():
    p = Pic((.13, .13, .15), (.54, .43, .30), sun=(.72, .47), glow=(.50, .32, .12), horizon=.56, clouds=.4, seed=61)
    for i, (y, a) in enumerate([(.55, .05), (.575, .035)]): p.mask(p.under(y - a * fbm(4 + i * 3, 300 + i, 5)), (.13, .11, .09), .72 - i * .2, .3)
    r = np.random.default_rng(9); line = np.full(w, .60); spec = []; stacks = []
    for k in range(26): x = .04 + .58 * r.random(); spec.append((x, x + .02 + .035 * r.random(), .575 - .05 * r.random()))
    for x0 in (.10, .33, .47):          # roofs like the teeth of a saw
        for t in range(7): i0 = int((x0 + t * .013) * w); n = int(.013 * w); line[i0:i0 + n] = np.minimum(line[i0:i0 + n], .565 - .02 * np.linspace(0, 1, n))
    for x, top in ((.14, .33), (.18, .30), (.225, .35), (.40, .27), (.435, .31), (.58, .38)): stacks.append((x, top)); spec.append((x, x + .0075, top))
    for x, top in stacks:          # the smoke, all of it one way
        lean = x + .004 + np.clip(top - Y, 0, 1) * 1.25 + .02 * np.sin(Y * 40 + x * 30); m = np.exp(-((X[None] - lean) / (.008 + np.clip(top - Y, 0, 1) * .30)) ** 2) * (Y < top + .005) * np.clip(1.15 - np.clip(top - Y, 0, 1) * 3.2, 0, 1); p.mask(m * np.clip((cloud(int(x * 999), 3) - .15) * 2.1, 0, 1), (.20, .17, .15), .28)
    boxes(line, spec)
    for cx, top, wd in ((.665, .44, .030), (.735, .455, .027)): u = np.clip((Y - top) / (.60 - top), 0, 1); m = np.abs(X[None] - cx) < wd * (.62 + .38 * (2 * u - .7) ** 2 / 1.69); p.mask((m & (Y > top) & (Y < .60)).astype('float32'), (.09, .075, .065), .30, .2, 1.5)
    p.mask(p.under(line) * (Y < .66), (.06, .05, .045), .16, .35); p.mist(.60, .028, .55, 71)
    f = p.under(np.full(w, .612) - .006 * fbm(5, 77, 4)); rows = .85 + .3 * np.abs(((X[None] - .72) / np.clip(Y - .56, .02, 1) * 3.2) % 1 - .5); p.mask(f, (.17, .125, .07), .18); p.a = np.where(f[..., None] > .5, p.a * (rows[..., None] * (1 - .55 * np.clip((Y - .6) * 2.2, 0, 1))[..., None]), p.a)
    # (the line across the plain, and its masts)
    for k in range(6): t = k / 5; x = .97 - .62 * t ** .55; ht = .30 * (1 - t) ** 1.7 + .035; b = .615 + .25 * (1 - t) ** 2; m = (np.abs(np.abs(X[None] - x) - .035 * ht / .3 * np.clip((Y - b + ht) / ht, 0, 1) ** 1.6) < .0011 + .001 * (1 - t)) & (Y > b - ht) & (Y < b); arms = (np.abs(Y - (b - ht * .86)) < .0025) | (np.abs(Y - (b - ht * .70)) < .0025); m |= arms & (np.abs(X[None] - x) < .05 * ht / .3); p.mask(m.astype('float32'), (.05, .04, .035), .5 * t)
    p.save('charter')
ALL = dict(delta=delta, peaks=peaks, fire=fire, city=city, charter=charter)
for k in (sys.argv[1:] or ALL): ALL[k]()
ims = [Image.open(f'art/pic-act-{k}.webp') for k in ALL]; s = Image.new('RGB', (W, 260 * 3))
for i, im in enumerate(ims): s.paste(im.resize((520, 260)), ((i % 2) * 520, i // 2 * 260))
os.makedirs('shots', exist_ok=True); s.save('shots/actpaint.jpg', quality=88)
