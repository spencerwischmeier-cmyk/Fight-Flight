// A shape in plain grey from many sides on one sheet, straight from its module: before it stands in any table and before any paint (round 42, "grey first").
//   node tools/sixsides.mjs out.png src/aircraft/mw46.js ['{"sweep":1,"pitch":0.5}'] [views] [w] [h] [cols]
//   views: names out of VIEWS (default: q34 rear side top under front tail chase), or "x,y,z;x,y,z;fov" with | between them; EDGE=1 draws the triangles' edges; STRIPES=1 mirrors long lamps (dents show at once)
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import * as THREE from 'three';
const VIEWS = { q34: [[-13, 5.5, -18], [0, 0.2, -0.4], 24], rear: [[-11, 6, 18], [0, 0.2, 0.8], 24], side: [[-60, 0.6, 0], [0, 0.4, 0], 11], top: [[0, 60, 0.02], [0, 0, 0], 18], under: [[-10, -9, -13], [0, 0, 0], 32], front: [[0, 0.6, -50], [0, 0.4, 0], 10.5], tail: [[0, 1.2, 40], [0, 0.4, 0], 13], chase: [[0, 5.4, 29], [0, 1.2, 0], 26], low: [[-5, -0.6, -15], [0, 0.4, -1], 36], close: [[-4.5, 2.2, -9], [0, 0.3, -4], 32], stern: [[-4, 2.2, 13], [0, 0.1, 5], 30], shoulder: [[-6, 4, -4], [-1, 0.2, 0], 36] };
const [, , out, file, inp = '{}', list = 'q34|rear|side|top|under|front|tail|chase', WW = '600', HH = '370', COLS = '4'] = process.argv, W = +WW, H = +HH, cols = +COLS, S = 2, input = JSON.parse(inp);
const raw = (await import(path.resolve(file))).build(), parts = [], made = {}, skip = new Set(['hinges', 'drives', 'anchors', 'paint', 'bays', 'materials', 'discs']);
const names = Object.keys(raw).filter(n => raw[n]?.isBufferGeometry && !skip.has(n)).sort((a, b) => (raw.drives?.[a]?.parent ? 1 : 0) - (raw.drives?.[b]?.parent ? 1 : 0)); let tris = 0;
for (const n of names) {
  const h = raw.hinges?.[n], d = raw.drives?.[n], m = new THREE.Matrix4(); tris += raw[n].index.count / 3;
  if (h) { let a = 0; for (const [k, v] of Object.entries(d)) if (k in input && k !== 'max') { const x = input[k]; a += Array.isArray(v) ? (x < 0 ? v[0] : v[1]) * x : v * x; } a = Math.max(-(d.max ?? 9), Math.min(d.max ?? 9, a)); m.compose(h.origin, new THREE.Quaternion().setFromAxisAngle(h.axis, a), new THREE.Vector3(1, 1, 1)); if (d.parent && made[d.parent]) m.premultiply(made[d.parent]); made[n] = m; }
  parts.push({ geo: raw[n], kind: d?.material ?? n, m });
}
for (const g of raw.discs ?? []) parts.push({ geo: g, kind: 'disc', m: new THREE.Matrix4() });
const sun = new THREE.Vector3(-0.4, 0.75, -0.45).normalize();
function draw([from, at, fov]) {
  const w = W * S, h = H * S, img = new Float32Array(w * h * 3), zb = new Float32Array(w * h).fill(Infinity), eye = new THREE.Vector3(...from), cam = new THREE.PerspectiveCamera(fov, w / h, 0.5, 500);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y / h, i = (y * w + x) * 3; img[i] = 0.50 + 0.16 * t; img[i + 1] = 0.55 + 0.12 * t; img[i + 2] = 0.62 + 0.06 * t; }
  cam.position.copy(eye); if (Math.abs(from[1]) > 40) cam.up.set(0, 0, -1); cam.lookAt(new THREE.Vector3(...at)); cam.updateMatrixWorld(); const vp = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), p = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(), q = new THREE.Vector4();
  for (const { geo, kind, m } of parts) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index.array, X = new Float32Array(P.count * 3), C = new Float32Array(P.count * 3);
    const base = kind === 'canopy' ? [0.05, 0.07, 0.1] : kind === 'disc' ? [0.5, 0.25, 0.1] : /dark|bores|seat|frame|tyre/.test(kind) ? [0.05, 0.05, 0.055] : kind === 'nozzles' ? [0.36, 0.34, 0.32] : [0.4, 0.41, 0.42];
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).transformDirection(m); e.copy(eye).sub(p).normalize(); const b = U && U.getX(i) > 0.98 && U.getY(i) > 0.98 && kind !== 'canopy' ? [0.04, 0.04, 0.045] : base;
      const l = Math.max(0, n.dot(sun)), sky = 0.5 + 0.5 * n.y, r = e.clone().negate().reflect(n), f = Math.pow(1 - Math.max(0, n.dot(e)), 4), sp = (kind === 'canopy' ? 0.8 : 0.22) * Math.pow(Math.max(0, r.dot(sun)), 40) + (kind === 'canopy' ? 0.5 : 0.12) * f * (0.4 + 0.6 * Math.max(0, r.y)), str = process.env.STRIPES ? 0.5 + 0.5 * Math.sign(Math.sin((r.x / Math.max(0.12, Math.abs(r.y))) * 5)) : 0;
      for (let k = 0; k < 3; k++) C[i * 3 + k] = process.env.STRIPES ? 0.1 + 0.7 * str * (r.y > 0 ? 1 : 0.5) : b[k] * (l * [1.02, 0.98, 0.9][k] + 0.1 + sky * [0.26, 0.3, 0.36][k]) + sp;
      q.set(p.x, p.y, p.z, 1).applyMatrix4(vp); X[i * 3] = (q.x / q.w * 0.5 + 0.5) * w; X[i * 3 + 1] = (0.5 - q.y / q.w * 0.5) * h; X[i * 3 + 2] = q.w < 0.5 ? NaN : q.z / q.w;
    }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = X[a], ay = X[a + 1], bx = X[b], by = X[b + 1], cx = X[c], cy = X[c + 1], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (!(X[a + 2] + X[b + 2] + X[c + 2] < 9) || area === 0 || (area > 0 && kind !== 'nozzles')) continue;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area, v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area, g = 1 - u - v; if (u < 0 || v < 0 || g < 0) continue;
        const z = u * X[a + 2] + v * X[b + 2] + g * X[c + 2], i = y * w + x; if (z >= zb[i]) continue; zb[i] = z; const line = process.env.EDGE && Math.min(u, v, g) < 0.04 ? 0.55 : 1;
        for (let k = 0; k < 3; k++) img[i * 3 + k] = (u * C[a + k] + v * C[b + k] + g * C[c + k]) * line;
      }
    }
  }
  return img;
}
const views = list.split('|').map(v => VIEWS[v] ?? (([a, b, f]) => [a.split(',').map(Number), b.split(',').map(Number), +f])(v.split(';'))), rows = Math.ceil(views.length / cols), TW = W * cols, TH = H * rows, png = Buffer.alloc((TW * 3 + 1) * TH);
views.forEach((v, i) => { const img = draw(v), ox = (i % cols) * W, oy = Math.floor(i / cols) * H; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) { let s = 0; for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) s += img[((y * S + a) * W * S + x * S + b) * 3 + k]; png[(oy + y) * (TW * 3 + 1) + 1 + (ox + x) * 3 + k] = Math.min(255, Math.max(0, 255 * Math.pow(s / (S * S), 1 / 1.35))); } });
const T = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = b => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }, chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; }, head = Buffer.alloc(13);
head.writeUInt32BE(TW, 0); head.writeUInt32BE(TH, 4); head[8] = 8; head[9] = 2; fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(png, { level: 5 })), chunk('IEND', Buffer.alloc(0))])); console.log(`${out} ${TW}x${TH}, ${tris} triangles`);
