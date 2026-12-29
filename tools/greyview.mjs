// A new aircraft in grey before it is in any table: six sides, the chase camera's sixty dots, and its black shadow beside the plan of others.
//   node tools/greyview.mjs <out.png> src/aircraft/<id>.js ['{"pitch":1,...}'] [shot: "x,y,z;x,y,z;fov" | sides] [w] [h]
// Takes build() straight from the module (docs/AIRCRAFT.md, "What build() returns"): nothing else need exist yet. Clay, true normals, two seconds.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import * as THREE from 'three';
const [, , out, file, inp = '{}', shot = 'sides', WW = '640', HH = '400'] = process.argv, input = JSON.parse(inp), W = +WW, H = +HH, S = 2;
const mod = await import(path.resolve(file)), raw = mod.build({ far: !!input.far }), D = raw.drives ?? {}, parts = [];
const angle = n => { const d = D[n] ?? {}; let a = 0; for (const k in d) { const v = input[k]; if (v === undefined || k === 'max') continue; a += Array.isArray(d[k]) ? d[k][v < 0 ? 0 : 1] * v : d[k] * v; } return Math.max(-(d.max ?? 9), Math.min(d.max ?? 9, a)); };
const mat = n => { const h = raw.hinges[n], m = new THREE.Matrix4().compose(h.origin, new THREE.Quaternion().setFromAxisAngle(h.axis.clone().normalize(), angle(n)), new THREE.Vector3(1, 1, 1)), p = D[n]?.parent; return p ? m.premultiply(mat(p)) : m; };
let tris = 0;
for (const [n, g] of Object.entries(raw)) { if (!g?.isBufferGeometry) continue; tris += g.index.count / 3; parts.push({ kind: raw.materials?.[n] ?? D[n]?.material ?? n, name: n, geo: g, m: raw.hinges?.[n] ? mat(n) : new THREE.Matrix4() }); }
for (const g of raw.discs ?? []) { tris += g.index.count / 3; parts.push({ kind: 'dark', name: 'disc', geo: g, m: new THREE.Matrix4() }); }
const box = new THREE.Box3(); for (const p of parts) if (p.name !== 'dark') { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox.clone().applyMatrix4(p.m)); }
const c = box.getCenter(new THREE.Vector3()), L = Math.max(box.max.z - box.min.z, 1.02 * (box.max.x - box.min.x));
console.log(`${tris} triangles; span ${(box.max.x - box.min.x).toFixed(2)}, long ${(box.max.z - box.min.z).toFixed(2)}, tall ${(box.max.y - box.min.y).toFixed(2)}; nose ${box.min.z.toFixed(2)} tail ${box.max.z.toFixed(2)} y ${box.min.y.toFixed(2)} to ${box.max.y.toFixed(2)}`);
const sun = new THREE.Vector3(-0.35, 0.8, -0.45).normalize();
function draw(from, at, fov, black = false, w = W, h = H, up = null) {
  const FW = w * S, FH = h * S, img = new Float32Array(FW * FH * 3), zb = new Float32Array(FW * FH).fill(Infinity);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const t = y / FH, i = (y * FW + x) * 3; img[i] = black ? 1 : 0.42 + 0.2 * t; img[i + 1] = black ? 1 : 0.55 + 0.12 * t; img[i + 2] = black ? 1 : 0.72 + 0.04 * t; }
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 2000); if (up) cam.up.set(...up); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld();
  const vp = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), p = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  for (const { geo, kind, m } of parts) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index.array, X = new Float32Array(P.count * 3), C = new Float32Array(P.count * 3);
    const base = kind === 'canopy' ? [0.05, 0.07, 0.12] : /dark|bores|seat|frame/.test(kind) ? [0.06, 0.06, 0.07] : kind === 'nozzles' ? [0.42, 0.4, 0.38] : [0.62, 0.63, 0.65], shine = kind === 'canopy' ? 0.7 : 0.16;
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).transformDirection(m); e.copy(from).sub(p).normalize();
      const u = U.getX(i), b = kind === 'dark' && u >= 2 && u < 3 ? [0.3, 0.3, 0.31].map(v => v * Math.max(0.12, 1 - (u - 2) * 1.6)) : kind === 'dark' && u >= 4 && u < 5 ? [0.4, 0.4, 0.42] : u > 0.98 && U.getY(i) > 0.98 && kind !== 'canopy' ? [0.05, 0.05, 0.06] : base, flip = kind === 'nozzles' && n.dot(e) < 0 ? -1 : 1, l = Math.max(0, n.dot(sun) * flip), sky = 0.5 + 0.5 * n.y, half = e.add(sun).normalize(), sp = Math.pow(Math.max(0, n.dot(half) * flip), 50) * shine;
      for (let k = 0; k < 3; k++) C[i * 3 + k] = black ? 0 : b[k] * (l * [1.05, 1.0, 0.92][k] + 0.16 + sky * [0.26, 0.31, 0.38][k]) + sp;
      p.applyMatrix4(vp); X[i * 3] = (p.x * 0.5 + 0.5) * FW; X[i * 3 + 1] = (0.5 - p.y * 0.5) * FH; X[i * 3 + 2] = p.z;
    }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, ax = X[a], ay = X[a + 1], bx = X[b], by = X[b + 1], cx = X[d], cy = X[d + 1], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (area === 0 || (area > 0 && kind !== 'nozzles' && !black)) continue;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(FW - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(FH - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area, v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area, q = 1 - u - v;
        if (u < 0 || v < 0 || q < 0) continue;
        const z = u * X[a + 2] + v * X[b + 2] + q * X[d + 2], i = y * FW + x; if (z >= zb[i]) continue; zb[i] = z;
        for (let k = 0; k < 3; k++) img[i * 3 + k] = u * C[a + k] + v * C[b + k] + q * C[d + k];
      }
    }
  }
  const px = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let q = 0; q < 3; q++) { let s = 0; for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) s += img[((y * S + a) * FW + x * S + b) * 3 + q]; px[(y * w + x) * 3 + q] = Math.min(255, 255 * Math.pow(s / (S * S), 1 / 1.25)); }
  return px;
}
const v = (x, y, z) => new THREE.Vector3(x, y, z), D1 = 60, need = Math.max(L, (box.max.x - box.min.x) * W / H), fv = 2 * Math.atan(need * 0.52 / D1 / (W / H)) * 180 / Math.PI;
const SIDES = [
  [v(-11, 5, -17), v(0, 0, c.z - 0.6), 34], [v(-10.5, 6, 17), v(0, 0, c.z + 0.6), 34], [v(0, 5.4, c.z + 29), v(0, 1, c.z), 27],
  [v(-D1, 0.4, c.z), v(0, 0.4, c.z), fv], [v(0, D1, c.z + 0.01), v(0, 0, c.z), fv, false, [1, 0, 0]], [v(0, 0.6, c.z - D1), v(0, 0.2, c.z), fv * 0.86],
  [v(-9, -7, -14), v(0, 0, c.z), 36], [v(-4.5, 1.4, box.min.z - 3.4), v(0, 0, box.min.z + 5), 40], [v(0, D1, c.z + 0.01), v(0, 0, c.z), fv, true, [1, 0, 0]],
];
let cells, cols;
if (shot === 'sides') { cols = 3; cells = SIDES.map(([a, b, f, black, up]) => draw(a, b, f, black, W, H, up)); }
else { const list = shot.split('|'); cols = Math.min(3, list.length); cells = list.map(s => { const [a, b, f] = s.split(';'); return draw(v(...a.split(',').map(Number)), v(...b.split(',').map(Number)), +f); }); }
const rows = Math.ceil(cells.length / cols), TW = W * cols, TH = H * rows, png = Buffer.alloc((TW * 3 + 1) * TH);
cells.forEach((px, i) => { const ox = i % cols * W, oy = Math.floor(i / cols) * H; for (let y = 0; y < H; y++) px.copy(png, (oy + y) * (TW * 3 + 1) + 1 + ox * 3, y * W * 3, (y + 1) * W * 3); });
const T = Array.from({ length: 256 }, (_, n) => { let q = n; for (let k = 0; k < 8; k++) q = q & 1 ? 0xedb88320 ^ (q >>> 1) : q >>> 1; return q >>> 0; }), crc = b => { let q = 0xffffffff; for (const x of b) q = T[(q ^ x) & 255] ^ (q >>> 8); return (q ^ 0xffffffff) >>> 0; };
const chunk = (type, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(type, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
const head = Buffer.alloc(13); head.writeUInt32BE(TW, 0); head.writeUInt32BE(TH, 4); head[8] = 8; head[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(png, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
