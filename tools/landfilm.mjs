// A film low over the land, without a browser: what shimmers, crawls or pops in? Draws frames a sixtieth of a second apart (tools/sceneryview.mjs), follows every bit of the picture from
// one to the next, and shows what is left over: things that change without moving. Beside the middle frame a map of it (black: steady, white: a tenth of full white from one frame to the next).
//   node tools/landfilm.mjs shots/film.jpg '[{"sky":"noon","at":[x,y,z],"above":60,"heading":30,"pitch":-6}]' [frames 8] [metres a second 250] [w 640] [h 300]
// SS=3 before it draws every frame three times as fine and makes it small again: what a perfect camera would leave (the errors of following, not of the picture). Compare with that.
// It prints for each view the mean of what is left, over the land (thousandths of full white), and the worst twentieth. `go`: the way it flies, if not the way it looks; "fov": 18.5 at 560 x 260 has the points of the picture as fine as a phone's (1688 x 780); `every`: how many sixtieths lie between two frames.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const [out, text, frames = '8', speed = '250', w = '640', h = '300'] = process.argv.slice(2), here = f => fileURLToPath(new URL(f, import.meta.url));
const SS = +(process.env.SS ?? 1), views = JSON.parse(text), n = +frames, all = [];
for (const v of views) {
  const a = (v.go ?? v.heading ?? 0) * Math.PI / 180, p = (v.climb ?? 0) * Math.PI / 180, go = +speed / 60 * (v.every ?? 1);
  for (let k = 0; k < n; k++) all.push({ ...v, at: [v.at[0] + Math.sin(a) * go * k, v.at[1] + Math.tan(p) * go * k, v.at[2] - Math.cos(a) * go * k], time: (v.time ?? 10) + k * (v.every ?? 1) / 60 });
}
const png = out.replace(/\.\w+$/, '-film.png');
const r = spawnSync('node', [here('./sceneryview.mjs'), png, JSON.stringify(all), +w * SS, +h * SS, frames], { encoding: 'utf8', maxBuffer: 1 << 24 });
if (r.status) { console.log(r.stdout.slice(-2000), r.stderr.slice(-2000)); process.exit(1); }
const py = `
import sys, numpy as np, cv2
png, out, rows, n, w, h, ss = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:8])
S = cv2.imread(png); H, W = S.shape[:2]; bw, bh = w * ss, h * ss; gx, gy = (W - n * bw) // max(n - 1, 1), (H - rows * bh) // max(rows - 1, 1)
X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); sheet = []
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
for r in range(rows):
    F = [cv2.resize(S[r * (bh + gy):r * (bh + gy) + bh, k * (bw + gx):k * (bw + gx) + bw], (w, h), interpolation=cv2.INTER_AREA) for k in range(n)]; G = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in F]; left = np.zeros((h, w), np.float32)
    for a, b in zip(G, G[1:]):
        fl = dis.calc(a, b, None); back = cv2.remap(b, X + fl[..., 0], Y + fl[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); e = cv2.absdiff(a, back).astype(np.float32); e[(X + fl[..., 0] > w - 2) | (X + fl[..., 0] < 1) | (Y + fl[..., 1] > h - 2) | (Y + fl[..., 1] < 1)] = 0; left += e / (n - 1)
    m = left[int(h * 0.4):] / 0.255; t = np.sort(m.ravel()); print('view %d: left over %.2f, worst twentieth %.1f' % (r, m.mean(), t[-len(t) // 20:].mean()))
    heat = cv2.cvtColor(np.clip(left * 10, 0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR); sheet.append(np.hstack([F[n // 2], heat]))
cv2.imwrite(out, np.vstack(sheet), [cv2.IMWRITE_JPEG_QUALITY, 88])
`;
const q = spawnSync('python3', ['-c', py, png, out, views.length, n, w, h, SS].map(String), { encoding: 'utf8' }); console.log(q.stdout + q.stderr.slice(-1500));
