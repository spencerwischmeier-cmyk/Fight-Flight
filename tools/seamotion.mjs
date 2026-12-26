// Does the sea flicker, crawl or shimmer in flight? Draws six frames a thirtieth of a second apart at 250 m/s (tools/sceneryview.mjs, no browser), lays each over the next as the
// water moved, and says for each distance how much is left over: `flicker` in grey levels of 255, beside `contrast` (from one pixel to the next). A picture of still water comes out
// at about 0.4 of its contrast, because of the laying over; glitter at 0.5 to 0.7.   node tools/seamotion.mjs <sky> <metres up> <pitch> <heading> ['{"uGlint":0}' to leave the glitter out]
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const [sky = 'noon', up = '600', pitch = '-8', heading = '40', set = '{}'] = process.argv.slice(2), here = import.meta.dirname, out = path.join(here, '../shots', `sea-${sky}-${up}.png`);
const W = 640, H = 296, a = heading * Math.PI / 180, step = 250 / 30, views = [];
for (let i = 0; i < 6; i++) views.push({ sky, set: JSON.parse(set), at: [21000 + Math.sin(a) * step * i, +up, 47000 - Math.cos(a) * step * i], heading: +heading, pitch: +pitch, time: 20 + i / 30, photos: 0, worn: 0 });
const r = spawnSync('node', [path.join(here, 'sceneryview.mjs'), out, JSON.stringify(views), W, H, 3], { encoding: 'utf8' }); if (r.status) { console.log(r.stdout + r.stderr); process.exit(1); }
const code = `
import sys, warnings, numpy as np
from PIL import Image
warnings.simplefilter('ignore'); f, W, H, up, pitch, step = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), *map(float, sys.argv[4:7])
im = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) @ np.array([.2126, .7152, .0722], np.float32)
L = [im[i // 3 * (H + 4):i // 3 * (H + 4) + H, i % 3 * (W + 4):i % 3 * (W + 4) + W] for i in range(6)]
p = np.radians(pitch); ty = np.tan(np.radians(26)); tx = ty * W / H; ys, xs = np.mgrid[0:H, 0:W]; dx = ((xs + .5) / W * 2 - 1) * tx; v = (1 - (ys + .5) / H * 2) * ty
dy = np.sin(p) + v * np.cos(p); sea = dy < -.004; t = np.where(sea, up / np.maximum(-dy, 1e-4), 0); X = dx * t; Z = (np.cos(p) - v * np.sin(p)) * t; R = np.hypot(X, Z)
def later(img):      # the picture a step on, where each bit of water was before
    z = Z - step; cz = z * np.cos(p) - up * np.sin(p); cy = -z * np.sin(p) - up * np.cos(p); ok = (cz > 1) & sea; c = np.maximum(cz, 1)
    sx = (X / c / tx + 1) / 2 * W - .5; sy = (1 - cy / c / ty) / 2 * H - .5; ok &= (sx > 1) & (sx < W - 2) & (sy > 1) & (sy < H - 2)
    x = np.where(ok, np.floor(sx), 0).astype(int); y = np.where(ok, np.floor(sy), 0).astype(int); a = sx - x; b = sy - y
    return np.where(ok, (img[y, x] * (1 - a) + img[y, x + 1] * a) * (1 - b) + (img[y + 1, x] * (1 - a) + img[y + 1, x + 1] * a) * b, np.nan)
res = np.nanmean(np.array([np.abs(later(L[i + 1]) - L[i]) for i in range(5)]), 0); g = np.hypot(np.gradient(L[0], axis=0), np.gradient(L[0], axis=1))
print('   metres off   flicker  contrast  share')
for a, b in ((0, 150), (150, 400), (400, 1000), (1000, 2500), (2500, 6000), (6000, 60000)):
    m = (R >= a) & (R < b) & sea & np.isfinite(res)
    if m.sum() > 200: print(f'{a:6}-{b:<6} {res[m].mean():8.2f} {g[m].mean():9.2f} {res[m].mean() / max(g[m].mean(), .01):6.2f}')
`;
process.stdout.write(spawnSync('python3', ['-c', code, out, W, H, up, pitch, step], { encoding: 'utf8' }).stdout);
