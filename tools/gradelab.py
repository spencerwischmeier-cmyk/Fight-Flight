# The game's last pass (glow, tone curve, corners, grain) done again in numpy on the raw frames that tools/gradelab.mjs saves,
# so numbers can be tried in seconds without a browser. `render(hdr, G)` with G = OLD is the pass as it was before round 11.
# usage: python3 -I tools/gradelab.py <folder> <out.jpg> <setting,setting,...> <name,name,...> [width of one picture]
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
L = np.array([.2126, .7152, .0722], np.float32)

def load(folder, name):
    s = json.load(open(f'{folder}/{name}.json'))
    return np.fromfile(f'{folder}/{name}.hdr', np.float16).reshape(s['h'], s['w'], 4)[::-1, :, :3].astype(np.float32)

def shrink(a):      # (each half-size pixel reads the point between four and the four points a pixel away from it, as the shader does)
    h, w = a.shape[0] // 2 * 2, a.shape[1] // 2 * 2
    a = a[:h, :w]
    q = (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4
    p = np.pad(q, ((1, 1), (1, 1), (0, 0)), 'edge')
    c = (p[1:-1, 1:-1] * 4 + p[:-2, :-2] + p[2:, 2:] + p[:-2, 2:] + p[2:, :-2]) / 8
    return c
def big(a, h, w):
    return np.stack([np.asarray(Image.fromarray(a[..., k]).resize((w, h), Image.BILINEAR)) for k in range(3)], -1)
def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

def bloom(hdr, lo=.9, hi=2.6, weights=(1, 1, 1, 1, 1, 1), finest=0):      # (finest: the largest picture of the glow that is built up to, 0 is half the screen's size)
    c = np.minimum(hdr, 160.); l = (c @ L)[..., None]
    c = c * smooth(lo, hi, l); c = c / (1 + (c.sum(-1, keepdims=True) * .3))
    a = shrink(c); a = a / np.maximum(1 - a.sum(-1, keepdims=True) * .3, .02)
    downs = [a]
    for i in range(5): downs.append(shrink(downs[-1]))
    low = downs[-1] * weights[5]
    for i in range(4, finest - 1, -1): low = big(low, *downs[i].shape[:2]) + downs[i] * weights[i]
    return big(low, *hdr.shape[:2])

M = lambda *v: np.array(v, np.float32).reshape(3, 3).T      # (GLSL writes a matrix by columns)
TO2020, TOSRGB = M(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956), M(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187)
INSET = M(.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859)
OUTSET = M(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405)
def curve(x):
    x2 = x * x; x4 = x2 * x2
    return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + .4298 * x2 + .1191 * x - .00232
def display(c): return np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)

OLD = dict(exposure=.5, bloom=.075, power=1.22, sat=1.22, grain=.028, corner=.62, black=0., shade=(1, 1, 1), light=(1, 1, 1), lo=.9, hi=2.6, weights=(1,) * 6, finest=0, sharp=0., s=(0., 0.))
def render(hdr, G, seed=1):
    was = G; G = {**OLD, **G}; h, w = hdr.shape[:2]
    c = hdr
    if G['sharp']:
        s = c * G['exposure']; s = s / (1 + (s @ L)[..., None]); p = np.pad(s, ((1, 1), (1, 1), (0, 0)), 'edge')
        s = np.maximum(s + G['sharp'] * (1 - (s @ L)[..., None]) * (s - (p[:-2, :-2] + p[2:, 2:] + p[:-2, 2:] + p[2:, :-2]) / 4), 0); c = s / np.maximum(1 - (s @ L)[..., None], 2e-3) / G['exposure']
    c = c + bloom(hdr, G['lo'], G['hi'], G['weights'], G['finest']) * G['bloom']
    y, x = np.mgrid[0:h, 0:w]; q = np.hypot((x + .5) / w - .5, ((y + .5) / h - .5) * h / w)[..., None]
    q = q * q; c = c * (1 + (G['corner'] - 1) * np.minimum(q * (.125 + 6.25 * q), 1))
    if G.get('meter'):      # (the iris, round 15: PROBE_FRAG in jet.js, settled)
        t = [(1.5 - np.hypot((i + .5) / 5 - .5, ((j + .5) / 4 - .5) * 1.4), float(hdr[int((1 - (j + .5) / 4) * h), int((i + .5) / 5 * w)] @ L)) for j in range(4) for i in range(5)]
        t = [(a, np.log2(np.clip(b / G['meter'], .05, 6))) for a, b in t if b > 1e-4]; iris = float(np.clip(2 ** (-.34 * sum(a * b for a, b in t) / max(sum(a for a, _ in t), 1e-6)), .76, 1.36)); c = c * iris; was['iris'] = iris
    c = c * G['exposure']; l = (c @ L)[..., None]; c = np.where(l > 3, c * (3 + (l - 3) / (1 + (l - 3) / 11)) / np.maximum(l, 1e-6), c)      # (the shoulder, round 15)
    flame = (smooth(.84, .95, 1 - c[..., 2] / np.maximum(c[..., 0], 1e-4)) * smooth(1.15, 1.9, c[..., 0] / np.maximum(c[..., 1], 1e-4)) * smooth(.08, .5, c[..., 0]))[..., None]      # (fire keeps its colour, round 19)
    c = c @ TO2020.T @ INSET.T
    c = np.clip((np.log2(np.maximum(c, 1e-10)) + 12.47393) / 16.5, 0, 1)
    c = curve(c)
    c = c - G['black']; c = .5 * (c + np.sqrt(c * c + .0005)) / (1 - G['black'])      # (the soft foot, round 15)
    c = np.maximum(c, 0) ** G['power']
    l = (c @ L)[..., None]
    if any(G['s']): c = np.minimum(c, 1); c = c + (G['s'][0] + (G['s'][1] - G['s'][0]) * c) * c * (1 - c) * (2 * c - 1); l = (c @ L)[..., None]      # (an S round the middle: how strong in the shade, how strong in the light)
    sat = G['sat'] * (1 - G.get('dull', 0) * (1 - smooth(.02, .5, l)))      # (colour thins out toward the dark, round 22)
    c = l + (sat + (np.maximum(sat, G.get('flame', 1.35)) - sat) * flame) * (c - l)
    tint = np.array(G['shade'], np.float32) * (1 - smooth(0, .75, l)) + np.array(G['light'], np.float32) * smooth(0, .75, l)
    c = np.sqrt(np.maximum(c * tint, 0) ** 2 + G.get('foot', 0) ** 2)      # (no black is quite black, round 22)
    c = np.maximum(c @ OUTSET.T, 0) ** 2.2
    c = display(np.clip(c @ TOSRGB.T, 0, 1))
    l = (c @ L)[..., None]
    c = c + (np.random.default_rng(seed).random((h, w, 1)) - .5) * G['grain'] * (1.3 - 1.02 * smooth(.05, .55, l)) * smooth(-.02, .05, l)
    return (np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)

SETS = {'old': {}}
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gradelab.json')
if os.path.exists(here): SETS.update(json.load(open(here)))
if __name__ == '__main__':
    folder, out, sets, names = sys.argv[1], sys.argv[2], sys.argv[3].split(','), sys.argv[4].split(',')
    W = int(sys.argv[5]) if len(sys.argv) > 5 else 480
    rows = []
    for n in names:
        hdr = load(folder, n); row = []
        for s in sets:
            G = SETS[s]; G = {**G, **G.get('seats' if n.endswith('-seat') and 'seats' in G else 'runs' if '-run' in n and 'runs' in G else 'skies', {}).get(n.split('-')[0], {})}      # (a name like dusk-seat or dusk-run: the grade from the seat, or over the runway)
            im = Image.fromarray(render(hdr, G)); im = im.resize((W, round(W * im.height / im.width)), Image.LANCZOS)
            ImageDraw.Draw(im).text((4, 2), f"{n} {s} iris {G.get('iris', 1):.2f}", fill=(255, 255, 0)); row.append(np.asarray(im))
        rows.append(np.hstack(row))
    Image.fromarray(np.vstack(rows)).save(out, quality=90)
