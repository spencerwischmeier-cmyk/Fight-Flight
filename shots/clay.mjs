// Clay pictures of the three designs on one sheet, with the sun's own shadow: node shots/clay.mjs out.png a,b,c [views]
import fs from 'fs';
import zlib from 'zlib';
import * as THREE from 'three';
const [, , out, list = 'a,b,c', vs = 'chase,front,plan', WW = '640', HH = '400'] = process.argv;
const VIEWS = { chase: [[-7.6, 6.4, 19], [0.45, 0, 1.0], 27], front: [[-10.6, 3.3, -16.2], [0, 0.25, -1.1], 28], plan: [[0, 33, 0.02], [0, 0, -0.2], 31], under: [[-9, -7, -13], [0, 0, 0], 34], side: [[-25, 1, 0], [0, 0.2, 0], 40], mouth: [[-4.6, 0.3, -10.5], [-0.8, -0.2, -3], 26], tail: [[-4, 3.4, 17], [0, 0, 4], 28], dead: [[0, 3, 22], [0, 0, 0], 30], nose: [[0, 0.6, -24], [0, 0.3, 0], 28] };
const W = +WW, H = +HH, S = 2, input = { gear: 0 }, wearHurt = null;
const sun = new THREE.Vector3(-0.62, 0.74, 0.12).normalize(), KIT = [[0.62, 0.64, 0.61], [0.03, 0.035, 0.05], [0.06, 0.06, 0.06], [0.2, 0.22, 0.13], [0.5, 0.47, 0.38], [0.7, 0.5, 0.05]];
function draw(model, pose, from, at, fov, glass) {
  const w = W * S, h = H * S, img = new Float32Array(w * h * 3), zb = new Float32Array(w * h).fill(Infinity);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y / h, i = (y * w + x) * 3; img[i] = 0.42 + 0.2 * t; img[i + 1] = 0.55 + 0.12 * t; img[i + 2] = 0.72 + 0.04 * t; }
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 500); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld();
  const vp = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), made = {};
  const parts = Object.entries(model.parts).filter(([name]) => model.materials?.[name] !== 'blur').map(([name, geo]) => ({ name, geo, kind: name, m: new THREE.Matrix4() }));
  for (const v of model.movers) {
    if (Object.keys(v.by).every(k => ['gear', 'squat', 'press', 'dip', 'spin', 'spinN'].includes(k)) && !input.gear) continue;
    if ((v.name === 'hook' && !input.hook) || (v.name === 'launchBar' && !input.bar)) continue;
    if (Object.keys(v.by).join() === 'bay' && !input.gear && !input.bay) continue;
    const m = new THREE.Matrix4().compose(v.origin, new THREE.Quaternion().setFromAxisAngle(v.axis, pose[v.name]), new THREE.Vector3(1, 1, 1));
    if (v.parent && made[v.parent]) m.premultiply(made[v.parent]); made[v.name] = m; parts.push({ name: v.name, geo: v.geo, kind: v.material, m });
  }
  if (input.stores) {          // (`"stores":1` hangs the missiles on their rails as jet.js does: outermost pair short, the rest long)
    const far = Math.max(...model.anchors.rails.map(r => Math.abs(r.x)));
    for (const r of model.anchors.rails) parts.push({ name: 'store', kind: 'store', geo: buildStore(Math.abs(r.x) > far - 0.05 ? 'short' : 'long').geo, m: new THREE.Matrix4().makeTranslation(r.x, r.y, r.z) });
  }
  if (input.tanks) { const T = tankPlace(model); if (T) for (const s of [1, -1]) parts.push({ name: 'tank', kind: 'store', geo: buildTank(), m: new THREE.Matrix4().makeScale(1, 1, T.k).setPosition(s * T.x, T.y, T.z) }); }          // (`"tanks":1`)
  const p = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  const SM = 2048, sm = new Float32Array(SM * SM).fill(-1e9), sx = new THREE.Vector3(0, 1, 0).cross(sun).normalize(), sy = sun.clone().cross(sx), SC = SM / 24;
  for (const { geo } of parts) { const P = geo.attributes.position.array, I = geo.index.array, q = i => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; return [(x * sx.x + y * sx.y + z * sx.z) * SC + SM / 2, (x * sy.x + y * sy.y + z * sy.z) * SC + SM / 2, x * sun.x + y * sun.y + z * sun.z]; };
    for (let t = 0; t < I.length; t += 3) { const [ax, ay, az] = q(I[t]), [bx, by, bz] = q(I[t + 1]), [cx, cy, cz] = q(I[t + 2]), ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (!ar) continue;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(SM - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(SM - 1, Math.max(ax, bx, cx)); x++) { const u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / ar, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / ar, w2 = 1 - u - v; if (u < 0 || v < 0 || w2 < 0) continue; const d = u * az + v * bz + w2 * cz, k = y * SM + x; if (d > sm[k]) sm[k] = d; } } }
  const shade = (x, y, z) => { const u = (x * sx.x + y * sx.y + z * sx.z) * SC + SM / 2, v = (x * sy.x + y * sy.y + z * sy.z) * SC + SM / 2, d = x * sun.x + y * sun.y + z * sun.z + 0.05; let c = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) c += sm[Math.round(v + b * 1.6) * SM + Math.round(u + a * 1.6)] > d ? 1 : 0; return c / 25; };
  for (const { name, geo, kind, m } of parts) {
    if (kind === 'canopy' && !glass) continue;
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, open = geo.userData.open, I = open && (input.gear || input.bay) ? geo.index.array.subarray(0, input.gear ? open.gear : open.bay) : geo.index.array, X = new Float32Array(P.count * 3), Q = new Float32Array(P.count * 3), D = new Float32Array(P.count * 3), C = new Float32Array(P.count * 3);
    const base = kind === 'canopy' ? [0.05, 0.07, 0.12] : /dark|bores|seat|frame/.test(kind) ? [0.06, 0.06, 0.07] : kind === 'nozzles' ? [0.42, 0.4, 0.38] : [0.51, 0.525, 0.545], shine = kind === 'canopy' ? 0.7 : 0.16;
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).transformDirection(m); e.copy(from).sub(p).normalize();
      const b = kind === 'store' ? [geo.attributes.color.getX(i), geo.attributes.color.getY(i), geo.attributes.color.getZ(i)] : kind === 'pilot' ? KIT[U.getX(i) > 0.95 ? 5 : Math.min(4, Math.floor(U.getX(i) * 5))] : U.getX(i) > 0.98 && U.getY(i) > 0.98 && kind !== 'canopy' ? [0.05, 0.05, 0.06] : kind !== 'canopy' && U.getX(i) > 0.83 && U.getY(i) > 0.95 ? [0.3, 0.27, 0.25] : base, flip = kind === 'nozzles' && n.dot(e) < 0 ? -1 : 1, l = Math.max(0, n.dot(sun) * flip), sky = 0.5 + 0.5 * n.y, half = e.add(sun).normalize(), sp = Math.pow(Math.max(0, n.dot(half) * flip), 50) * shine;
      for (let k = 0; k < 3; k++) { D[i * 3 + k] = b[k] * l * [1.12, 1.06, 0.96][k] + sp; C[i * 3 + k] = b[k] * (0.1 + sky * [0.27, 0.32, 0.4][k]); } Q[i * 3] = p.x; Q[i * 3 + 1] = p.y; Q[i * 3 + 2] = p.z;
      const deep = p.distanceTo(from) && -e.copy(p).applyMatrix4(cam.matrixWorldInverse).z; p.applyMatrix4(vp); if (deep < 0.12) p.z = NaN; X[i * 3] = (p.x * 0.5 + 0.5) * w; X[i * 3 + 1] = (0.5 - p.y * 0.5) * h; X[i * 3 + 2] = p.z;
    }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = X[a], ay = X[a + 1], bx = X[b], by = X[b + 1], cx = X[c], cy = X[c + 1], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (!(X[a + 2] + X[b + 2] + X[c + 2] < 9) || area === 0 ||          // (nothing behind the eye)
          (area > 0 && kind !== 'nozzles')) continue;          // (faces that look away are not drawn, as in the game)
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area, v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area, q = 1 - u - v;
        if (u < 0 || v < 0 || q < 0) continue;
        const z = u * X[a + 2] + v * X[b + 2] + q * X[c + 2], i = y * w + x; if (z >= zb[i]) continue; zb[i] = z;
        if (kind === 'canopy' && input.stripes) { p.set(0, 0, 0); n.set(0, 0, 0); for (const [f, g] of [[u, a], [v, b], [q, c]]) { p.x += f * P.array[g]; p.y += f * P.array[g + 1]; p.z += f * P.array[g + 2]; n.x += f * N.array[g]; n.y += f * N.array[g + 1]; n.z += f * N.array[g + 2]; } p.sub(from).normalize(); p.reflect(n.normalize()); const l = p.y < 0.02 ? 0.12 : 0.05 + 0.85 * (Math.sin(p.x / p.y * 5.5) > 0.35) + 0.25 * (Math.abs(p.z / p.y * 0.9 - Math.round(p.z / p.y * 0.9)) < 0.05); img[i * 3] = l * 0.95; img[i * 3 + 1] = l; img[i * 3 + 2] = l * 1.08; continue; }
        const wa = u * Q[a] + v * Q[b] + q * Q[c], wb = u * Q[a + 1] + v * Q[b + 1] + q * Q[c + 1], wc = u * Q[a + 2] + v * Q[b + 2] + q * Q[c + 2], lit = 1 - shade(wa, wb, wc);
        for (let k = 0; k < 3; k++) img[i * 3 + k] = u * C[a + k] + v * C[b + k] + q * C[c + k] + lit * (u * D[a + k] + v * D[b + k] + q * D[c + k]);
      }
    }
  }
  return img;
}

const GL = { A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'], C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'] };
const ids = list.split(','), views = vs.split(','), cols = ids.length, TW = W * cols, TH = H * views.length, png = Buffer.alloc((TW * 3 + 1) * TH);
for (const [i, id] of ids.entries()) {
  const model = (await import(`./sj50-${id}.js`)).build();
  let tri = 0; const bb = new THREE.Box3(); for (const g of Object.values(model.parts)) { tri += g.index.count / 3; g.computeBoundingBox(); bb.union(g.boundingBox); }
  console.log(id, 'long', (bb.max.z - bb.min.z).toFixed(2), 'wide', (bb.max.x - bb.min.x).toFixed(2), 'tall', (bb.max.y - bb.min.y).toFixed(2), 'triangles', tri);
  for (const [r, v] of views.entries()) {
    const V = VIEWS[v], img = draw(model, {}, new THREE.Vector3(...V[0]), new THREE.Vector3(...V[1]), V[2], true), ox = i * W, oy = r * H;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let q = 0; q < 3; q++) {
      let s = 0; for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) s += img[((y * S + a) * W * S + x * S + b) * 3 + q];
      let c = 255 * Math.pow(s / 4, 1 / 1.25); const gx = Math.floor((x - 18) / 7), gy = Math.floor((y - 16) / 7); if (GL[id.toUpperCase()]?.[gy]?.[gx] === '1') c = 255; if (x < 1 || y < 1) c = 40;
      png[(oy + y) * (TW * 3 + 1) + 1 + (ox + x) * 3 + q] = Math.min(255, Math.max(0, c));
    }
  }
}
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(type, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
const head = Buffer.alloc(13); head.writeUInt32BE(TW, 0); head.writeUInt32BE(TH, 4); head[8] = 8; head[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(png, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
console.log(`saved ${out} ${TW}x${TH}`);
