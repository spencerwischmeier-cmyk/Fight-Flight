// Which thin parts of an aircraft come out as dashes from the chase camera: no paint, no browser, a second an aircraft. The game draws
// one sample a dot, so a part narrower than a dot is there in one dot and gone in the next. Each aircraft is drawn in plain clay with one
// sample a dot and with 16; a dot where the two differ by more than a tenth is a dash, and is counted for the part it shows or misses.
// (tools/crawl.mjs does the same with the real paint and tells how much crawls from one moment to the next, but takes minutes.)
// (MOVE=0.4 before it, round 18: the same picture again with the camera turned four tenths of a dot, a sixtieth of a second later; only the dashes that
//  flip between the two are counted: those are what crawls)
// usage: [MOVE=0.4] [SRC=.../shots/old/src] node tools/dashes.mjs [ids|all] ['x,y,z;x,y,z;fov'] [w] [h] ['{"roll":0.3}'] [out.png: the dashes in red]
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
const SRC = process.env.SRC ? path.resolve(process.env.SRC) : path.resolve(import.meta.dirname, '../src');
const { buildAircraft, poseOf } = await import(SRC + '/aircraft/index.js'), { AIRFRAMES } = await import(SRC + '/airframes.js');
const [, , list = 'all', view = '6.5,5,21;0,0.4,0;44', WW = '844', HH = '390', inp = '{}', out = ''] = process.argv, W = +WW, H = +HH, input = { gear: 0, ...JSON.parse(inp) }, sun = new THREE.Vector3(-0.5, 0.75, 0.2).normalize();
const ids = list === 'all' ? AIRFRAMES.map(a => a.id) : list.split(','), [from, at, fov] = view.split(';').map((s, i) => (i < 2 ? new THREE.Vector3(...s.split(',').map(Number)) : +s));
const MOVE = +(process.env.MOVE ?? 0);
function draw(model, pose, S, k, pan = 0) {
  const w = W * S, h = H * S, lum = new Float32Array(w * h).fill(0.45), who = new Uint8Array(w * h), zb = new Float32Array(w * h).fill(9), cam = new THREE.PerspectiveCamera(fov, w / h, 0.5, 500);
  cam.position.copy(from).multiplyScalar(k); cam.lookAt(at); if (pan) { cam.rotateY(pan * fov * Math.PI / 180 / HH); cam.rotateX(pan * 0.6 * fov * Math.PI / 180 / HH); } cam.updateMatrixWorld(); const vp = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), made = {}, p = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  const parts = Object.entries(model.parts).filter(([k]) => model.materials?.[k] !== 'blur').map(([name, geo]) => ({ name, geo, kind: name, m: new THREE.Matrix4() }));
  for (const v of model.movers) { const only = Object.keys(v.by); if (!only.length || only.every(k => ['gear', 'squat', 'press', 'dip', 'spin', 'spinN', 'bay'].includes(k)) && !v.stays || v.name === 'hook' || v.name === 'launchBar') continue;
    const m = new THREE.Matrix4().compose(v.origin, new THREE.Quaternion().setFromAxisAngle(v.axis, pose[v.name]), new THREE.Vector3(1, 1, 1)); if (v.parent && made[v.parent]) m.premultiply(made[v.parent]); made[v.name] = m; parts.push({ name: v.name, geo: v.geo, kind: v.material, m }); }
  parts.forEach(({ geo, kind, m }, id) => {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index ? geo.index.array : Array.from({ length: P.count }, (_, i) => i), X = new Float32Array(P.count * 3), C = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).transformDirection(m); e.copy(cam.position).sub(p).normalize();
      const black = /dark|bores|seat|frame/.test(kind) || (U && U.getX(i) > 0.93 && U.getY(i) > 0.952), base = kind === 'canopy' ? 0.12 : black ? 0.05 : 0.62; e.add(sun).normalize();
      C[i] = base * (0.35 + 0.75 * Math.max(0, n.dot(sun)) + 0.15 * n.y) + 0.25 * Math.pow(Math.max(0, n.dot(e)), 24); p.applyMatrix4(vp); X[i * 3] = (p.x * 0.5 + 0.5) * w; X[i * 3 + 1] = (0.5 - p.y * 0.5) * h; X[i * 3 + 2] = p.z; }
    for (let t = 0; t < I.length; t += 3) { const i0 = I[t], i1 = I[t + 1], i2 = I[t + 2], a = i0 * 3, b = i1 * 3, c = i2 * 3, ax = X[a], ay = X[a + 1], bx = X[b], by = X[b + 1], cx = X[c], cy = X[c + 1], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (area === 0 || (area > 0 && kind !== 'nozzles')) continue;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy))); y <= y1; y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))); x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area, v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area, q = 1 - u - v; if (u < 0 || v < 0 || q < 0) continue;
        const z = u * X[a + 2] + v * X[b + 2] + q * X[c + 2], i = y * w + x; if (z >= zb[i]) continue; zb[i] = z; lum[i] = u * C[i0] + v * C[i1] + q * C[i2]; who[i] = id + 1; } } });
  return { lum, who, names: ['sky', ...parts.map(q => q.name.replace(/[RL]$/, ''))] };
}
const pics = [];
for (const id of ids) {
  const model = buildAircraft(id), pose = poseOf(model, input), k = Math.max(0.55, Math.max(model.size.length, model.size.span) / 19), S = 4, A = draw(model, pose, 1, k), B = draw(model, pose, S, k), M = MOVE ? draw(model, pose, 1, k, MOVE) : null, sum = {}, pic = Buffer.alloc(W * H * 3); let all = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, thin = A.who[y * W + x], most = {}; for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) { const j = (y * S + a) * W * S + x * S + b; s += B.lum[j]; most[B.who[j]] = (most[B.who[j]] ?? 0) + 1; }
    const i = y * W + x, d = Math.abs(A.lum[i] - s / 16) > 0.1 && !most[0] && thin && (!M || Math.abs(M.lum[i] - A.lum[i]) > 0.1); let l = Math.min(255, A.lum[i] * 255);
    if (d) { all++; for (const [w, c] of Object.entries(most)) if (c <= 8 || +w === thin) { const n = A.names[w]; sum[n] = (sum[n] ?? 0) + 1; } } pic[i * 3] = d ? 255 : l; pic[i * 3 + 1] = pic[i * 3 + 2] = d ? 0 : l; }
  console.log(id.padEnd(5), String(all).padStart(5), Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, c]) => `${n} ${c}`).join(', ')); pics.push(pic);
}
if (out) { const raw = path.resolve(out) + '.raw'; fs.writeFileSync(raw, Buffer.concat(pics)); spawnSync('convert', ['-size', `${W}x${H * pics.length}`, '-depth', '8', 'rgb:' + raw, path.resolve(out)]); fs.unlinkSync(raw); }
