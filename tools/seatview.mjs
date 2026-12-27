// The seat of any flyable aircraft without a browser, in plain Node (round 15; the drawing is shapeview.mjs's): its tub, stick and throttle in
// their own colours, matt, no glass and no live screens.   ID=qm88 node tools/seatview.mjs shots/x.png ["from;at;fov|..."] [cols] [w] [h]
//   from and at are measured from the pilot's eye (right, up, back); left out: ahead, down to the left, down to the right, over the shoulder.
import fs from 'fs'; import zlib from 'zlib'; import * as THREE from 'three';
const { buildAircraft, cockpitFor } = await import('../src/aircraft/index.js');
const ID = process.env.ID || 'sf26', C = cockpitFor(ID), E = buildAircraft(ID).anchors.eye, move = s => s.split(',').map((x, i) => (+x + E.getComponent(i)).toFixed(3)).join(',');
process.argv[3] = (process.argv[3] || '0,0,0;0,-0.13,-1;62|0,0,0;-0.8,-0.5,-1;62|0,0,0;0.8,-0.5,-1;62|-0.9,1,0.6;0,-0.3,-0.6;50').split('|').map(v => { const [p, q, f] = v.split(';'); return `${move(p)};${move(q)};${f}`; }).join('|');
const [, , out, views, COLS = '2', WW = '640', HH = '400', night] = process.argv, list = [C.tub, C.crew, C.stick?.geometry, C.throttle?.geometry].filter(Boolean).map(g => [g]), V = views.split('|').map(v => { const [a, b, f] = v.split(';'); return [a.split(',').map(Number), b.split(',').map(Number), +f]; });
const cols = +COLS, W = +WW, H = +HH, rows = Math.ceil(V.length / cols), png = Buffer.alloc((W * cols * 3 + 1) * H * rows), sun = new THREE.Vector3(-0.45, 0.6, -0.65).normalize(), Q = 2;
V.forEach(([from, at, fov], i) => {
  const w = W * Q, h = H * Q, img = new Float32Array(w * h * 3), zb = new Float32Array(w * h).fill(Infinity), cam = new THREE.PerspectiveCamera(fov, W / H, 0.03, 50), eye = new THREE.Vector3(...from);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) img.set(night ? [0.02, 0.03, 0.05] : [0.42, 0.52, 0.62], (y * w + x) * 3);
  cam.position.copy(eye); cam.lookAt(...at); cam.updateMatrixWorld(); const vp = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (const [g, x = 0, y = 0, z = 0, turn = 0] of list) {
    const m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z), P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, T = g.attributes.aTag, I = g.index?.array ?? Array.from({ length: P.count }, (_, i) => i), X = new Float32Array(P.count * 3), K = new Float32Array(P.count * 3);
    for (let v = 0; v < P.count; v++) {
      p.fromBufferAttribute(P, v).applyMatrix4(m); n.fromBufferAttribute(N, v).transformDirection(m); const l = (night ? 0.05 : 1) * Math.max(0, n.dot(sun)), a = (night ? 0.12 : 0.5) * (0.65 + 0.35 * n.y), gl = Math.max(0, T?.getY(v) ?? 0);
      for (let k = 0; k < 3; k++) K[v * 3 + k] = C.array[v * 3 + k] * (l * 2 + a + gl); const deep = -p.clone().applyMatrix4(cam.matrixWorldInverse).z; p.applyMatrix4(vp); X.set([(p.x * 0.5 + 0.5) * w, (0.5 - p.y * 0.5) * h, deep < 0.05 ? NaN : p.z], v * 3);
    }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = X[a], ay = X[a + 1], bx = X[b], by = X[b + 1], cx = X[c], cy = X[c + 1], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (!(X[a + 2] + X[b + 2] + X[c + 2] < 9) || area === 0) continue;
      for (let yy = Math.max(0, Math.floor(Math.min(ay, by, cy))); yy <= Math.min(h - 1, Math.ceil(Math.max(ay, by, cy))); yy++) for (let xx = Math.max(0, Math.floor(Math.min(ax, bx, cx))); xx <= Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))); xx++) {
        const u = ((bx - xx - 0.5) * (cy - yy - 0.5) - (cx - xx - 0.5) * (by - yy - 0.5)) / area, v = ((cx - xx - 0.5) * (ay - yy - 0.5) - (ax - xx - 0.5) * (cy - yy - 0.5)) / area, q = 1 - u - v; if (u < 0 || v < 0 || q < 0) continue;
        const z = u * X[a + 2] + v * X[b + 2] + q * X[c + 2], o = yy * w + xx; if (z >= zb[o]) continue; zb[o] = z; for (let k = 0; k < 3; k++) img[o * 3 + k] = u * K[a + k] + v * K[b + k] + q * K[c + k];
      }
    }
  }
  const ox = (i % cols) * W, oy = Math.floor(i / cols) * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) { let s = 0; for (let a = 0; a < Q; a++) for (let b = 0; b < Q; b++) s += Math.min(1, img[((y * Q + a) * w + x * Q + b) * 3 + k]); png[(oy + y) * (W * cols * 3 + 1) + 1 + (ox + x) * 3 + k] = 255 * Math.pow(s / 4, 1 / 2.2); }
});
const T = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = b => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(type, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; }, head = Buffer.alloc(13); head.writeUInt32BE(W * cols, 0); head.writeUInt32BE(H * rows, 4); head[8] = 8; head[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(png)), chunk('IEND', Buffer.alloc(0))]));
console.log(out, list.map(([g]) => (g.index?.count ?? g.attributes.position.count) / 3 | 0).join(' + '), 'triangles');
