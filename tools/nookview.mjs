// The shade where an aircraft's parts meet (src/nooks.js), drawn by hand without a browser: grey paint under an even sky, without it and with it.
// usage: node tools/nookview.mjs shots/x.png 'sf26 qm88 pa60' [top|under|both]
import * as THREE from 'three';
import { spawnSync } from 'node:child_process';
import { writeFileSync, unlinkSync } from 'node:fs';
import { buildAircraft, wantShape } from '../src/aircraft/index.js';
import { Nooks } from '../src/nooks.js';
const [out = 'shots/nook.png', ids = 'sf26', side = 'both'] = process.argv.slice(2), W = 520, H = 330, files = [];
for (const id of ids.split(' ')) for (const from of side === 'both' ? ['top', 'under'] : [side]) {
  await wantShape(id); const model = buildAircraft(id), nook = new Nooks(); nook.fit(model); nook.work(Infinity);
  const L = model.size.box.max.z - model.size.box.min.z, mid = (model.size.box.max.z + model.size.box.min.z) / 2, C = new THREE.PerspectiveCamera(34, W / H, 0.1, 200); C.position.set(L * 0.55, from === 'top' ? L * 0.55 : -L * 0.4, mid + L * 0.9); C.lookAt(0, 0, mid); C.updateMatrixWorld();
  const M = C.projectionMatrix.clone().multiply(C.matrixWorldInverse), depth = new Float32Array(W * H).fill(1e9), at = new Float32Array(W * H * 6), a = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()];
  const draw = (g, o) => { const P = g.attributes.position, N = g.attributes.normal, I = g.index, n = I ? I.count : P.count;
    for (let k = 0; k + 2 < n; k += 3) { const v = [0, 1, 2].map(i => (I ? I.getX(k + i) : k + i)), s = v.map((j, i) => { a[i].set(P.getX(j) + o.x, P.getY(j) + o.y, P.getZ(j) + o.z, 1).applyMatrix4(M); return [(a[i].x / a[i].w * 0.5 + 0.5) * W, (0.5 - a[i].y / a[i].w * 0.5) * H, a[i].w]; });
      const d = (s[1][0] - s[0][0]) * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * (s[1][1] - s[0][1]); if (d > -1e-9) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(...s.map(q => q[1])) - 0.5)); y <= Math.min(H - 1, Math.max(...s.map(q => q[1])) - 0.5); y++) for (let x = Math.max(0, Math.ceil(Math.min(...s.map(q => q[0])) - 0.5)); x <= Math.min(W - 1, Math.max(...s.map(q => q[0])) - 0.5); x++) {
        const px = x + 0.5 - s[0][0], py = y + 0.5 - s[0][1], e = (px * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * py) / d, f = ((s[1][0] - s[0][0]) * py - px * (s[1][1] - s[0][1])) / d; if (e < 0 || f < 0 || e + f > 1) continue;
        const w = [1 - e - f, e, f], z = 1 / w.reduce((m, q, i) => m + q / s[i][2], 0), c = y * W + x; if (z >= depth[c]) continue; depth[c] = z;
        const b = w.map((q, i) => q / s[i][2] * z); for (let i = 0; i < 3; i++) { at[c * 6 + i] = b.reduce((m, q, j) => m + q * P.getComponent(v[j], i), 0) + o.getComponent(i); at[c * 6 + 3 + i] = b.reduce((m, q, j) => m + q * N.getComponent(v[j], i), 0); }
      } } };
  const O = new THREE.Vector3(); for (const [k, g] of Object.entries(model.parts)) if (k !== 'canopy') draw(g, O); for (const m of model.movers) if (!Object.keys(m.by ?? {}).every(q => q === 'gear')) draw(m.geo, m.rest ?? m.origin ?? O);
  for (const on of [0, 1]) { const px = Buffer.alloc(W * H * 3), p = new THREE.Vector3(), n = new THREE.Vector3(); for (let c = 0; c < W * H; c++) { let l = 0.5; if (depth[c] < 1e8) { p.fromArray(at, c * 6); n.fromArray(at, c * 6 + 3).normalize(); l = (0.42 + 0.30 * n.y + 0.08 * n.x) * (on ? 1 - 0.88 * (1 - nook.ask(p, n)) : 1); } px.fill(Math.round(255 * Math.max(0, l) ** 0.4545 * 0.95), c * 3, c * 3 + 3); }
    const f = `/tmp/nookview-${process.pid}-${files.length}.ppm`; writeFileSync(f, Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), px])); files.push(f); }
}
spawnSync('montage', [...files, '-tile', '4x', '-geometry', '+2+2', out]); for (const f of files) unlinkSync(f); console.log(out);
