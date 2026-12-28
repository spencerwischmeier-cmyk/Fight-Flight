// The Thousand Mouths from above without a browser: node tools/deltamap.mjs shots/x.png [x z metres] [pixels]   (a relief, lit from the north-west, in the colours of its four grounds)
import fs from 'fs';
import { execFileSync } from 'child_process';
const [, , out = 'shots/delta.png', X = '0', Z = '0', WIDE = '40960', PX = '1024'] = process.argv;
const t0 = performance.now();
const { height, Shape } = await import('../src/areas/delta-shape.js');
Shape.build(); const t1 = performance.now();
const n = +PX, w = +WIDE, d = w / n, h = new Float32Array((n + 1) * (n + 1));
for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) h[j * (n + 1) + i] = height(+X - w / 2 + i * d, +Z - w / 2 + j * d);
const t2 = performance.now();
const A = await import('../src/areas/delta.js').catch(() => null);
const g = new Float32Array(n * n * 3), o = [0, 0, 0, 0], sun = [-0.55, 0.62, -0.56];
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const c = j * (n + 1) + i, nx = (h[c] - h[c + 1]) / d, nz = (h[c] - h[c + n + 1]) / d, l = 1 / Math.hypot(nx, 1, nz), lit = Math.max(0, (nx * sun[0] + sun[1] + nz * sun[2]) * l);
  let col = [0.5, 0.34, 0.22];
  if (A?.AREA) { const s = 1 - l; A.AREA.ground(+X - w / 2 + i * d, +Z - w / 2 + j * d, h[c], s, o); col = [0, 1, 2].map(k => o.reduce((q, v, m) => q + v * A.AREA.grounds[m].colour[k], 0)); }
  if (h[c] < 0) { const k = Math.exp(h[c] / 9); col = [0.02 + 0.2 * k, 0.09 + 0.25 * k, 0.13 + 0.2 * k]; }
  for (let k = 0; k < 3; k++) g[(j * n + i) * 3 + k] = col[k] * (0.22 + 1.35 * (h[c] < 0 ? 0.6 : lit));
}
fs.mkdirSync('shots', { recursive: true });
fs.writeFileSync('/tmp/desertmap.raw', Buffer.from(g.buffer));
execFileSync('python3', ['-c', `import numpy as np; from PIL import Image; a=np.fromfile('/tmp/desertmap.raw',np.float32).reshape(${n},${n},3); a=np.clip(a,0,1)**(1/2.2); Image.fromarray((a*255).astype(np.uint8)).save('${out}')`]);
console.log(`made in ${(t1 - t0).toFixed(0)} ms, ${((t2 - t1) * 1e6 / h.length).toFixed(0)} ns a height, ${h.reduce((a, b) => Math.min(a, b)).toFixed(0)} to ${h.reduce((a, b) => Math.max(a, b)).toFixed(0)} m`);
