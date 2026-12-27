// The seat as it is seen from outside, through the glass (the JETS bot, round 25). While a pilot sat in it, it was a few grey boxes behind his shoulders; with nobody in it in the
// hangar those boxes were a cut-out of grey card. This is the part that stands over the sill: a head box with a leather pad, the ears that hold the head, two tubes for the
// little parachutes, a stitched back with its straps hanging down, the rails it runs up. What lies lower is found by the tub's own shader (tub-look.js).
// All in metres from the middle of the helmet, nose toward -Z. Its `uv` says what a corner is made of (`SEAT`, read in src/pilot-suit.js) and how far along a seam it lies.
import * as THREE from 'three';

export const SEAT = { cover: 2.1, shell: 2.3, pad: 2.5, cushion: 2.7, web: 2.9, metal: 3.1, stripe: 3.3, plate: 3.5 };
const add = (n, i, a) => { n[i * 3] += a[0]; n[i * 3 + 1] += a[1]; n[i * 3 + 2] += a[2]; };

class Shape {
  constructor(at) { this.at = at; this.p = []; this.n = []; this.uv = []; this.i = []; }
  // a sheet through rows of points, lit smoothly; `loop`: each row closes on itself. along(r, c): the second paint number
  sheet(rows, kind, { loop = false, along = null } = {}) {
    const base = this.p.length / 3, W = rows[0].length, n = new Array(rows.length * W * 3).fill(0), first = this.i.length;
    rows.forEach((row, r) => row.forEach((q, c) => { this.p.push(q[0] + this.at[0], q[1] + this.at[1], q[2] + this.at[2]); this.uv.push(kind, along ? along(r, c) : 0); }));
    for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < (loop ? W : W - 1); c++) {
      const d = (c + 1) % W, a = r * W + c, b = r * W + d, e = (r + 1) * W + d, f = (r + 1) * W + c, P = [rows[r][c], rows[r][d], rows[r + 1][d], rows[r + 1][c]];
      const u = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]], v = [P[3][0] - P[1][0], P[3][1] - P[1][1], P[3][2] - P[1][2]], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const k of [a, b, e, f]) add(n, k, x);
      this.i.push(base + a, base + b, base + e, base + a, base + e, base + f);
    }
    for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; this.n.push(n[k] / l, n[k + 1] / l, n[k + 2] / l); }
    return first;
  }
  // a lid over the last ring given
  lid(ring, kind, normal) { const base = this.p.length / 3; for (const q of ring) { this.p.push(q[0] + this.at[0], q[1] + this.at[1], q[2] + this.at[2]); this.n.push(...normal); this.uv.push(kind, 0); } for (let k = 1; k < ring.length - 1; k++) this.i.push(base, base + k, base + k + 1); }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1)); return g;
  }
}
// it leans back a little, all of it together
const lean = ([x, y, z]) => [x, y, z + 0.16 * (y + 0.36)];
// a block with its corners taken off, seen from above: eight points, going round so that the outside is lit
const ring = (w, zf, zb, y, b = 0.018) => [[-w + b, zf], [-w, zf + b], [-w, zb - b], [-w + b, zb], [w - b, zb], [w, zb - b], [w, zf + b], [w - b, zf]].map(([x, z]) => lean([x, y, z]));
const pipe = (x, z, r, y, n = 5) => Array.from({ length: n }, (_, k) => { const a = -k / n * Math.PI * 2; return lean([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); });

// `age`: 'early' a plain bucket with a small pad on an armour plate; 'old' a broad back with two striped loops over the head; else a modern one, whose loop is between the knees
export function seatShow(head, age = 'glass', front = true) {
  const S = new Shape(head), early = age === 'early', old = age === 'old', W = early ? 0.185 : 0.17;
  if (early) {
    const plate = [[0.19, -0.52], [0.185, -0.22], [0.11, -0.06], [0.085, 0.09], [0.06, 0.115]].map(([w, y]) => ring(w, 0.275, 0.29, y, 0.005)); S.sheet(plate, SEAT.shell, { loop: true }); S.lid(plate[4], SEAT.shell, [0, 1, 0]);
  } else {
    const box = [[0.098, 0.215, 0.335, -0.135], [0.118, 0.195, 0.36, -0.10], [0.128, 0.19, 0.365, 0.075], [0.122, 0.20, 0.355, 0.118], [0.10, 0.225, 0.33, 0.14]].map(([w, a, b, y]) => ring(w, a, b, y, 0.024)); S.sheet(box, SEAT.shell, { loop: true }); S.lid(box[4], SEAT.shell, [0, 1, 0]);
    const back = [[0.20, 0.245, 0.35, -0.52], [0.195, 0.24, 0.345, -0.21], [0.165, 0.245, 0.335, -0.155]].map(([w, a, b, y]) => ring(w, a, b, y)); S.sheet(back, SEAT.shell, { loop: true }); S.lid(back[2], SEAT.shell, [0, 1, 0]);
    for (const s of [1, -1]) {
      const T = [pipe(s * 0.178, 0.335, 0.027, -0.50), pipe(s * 0.178, 0.335, 0.027, 0.08), pipe(s * 0.178, 0.335, 0.031, 0.105), pipe(s * 0.178, 0.335, 0.018, 0.125)]; S.sheet(T, SEAT.metal, { loop: true, along: r => r > 1 ? 1 : 0 }); S.lid(T[3], SEAT.metal, [0, 1, 0]);
      if (!old) { const E = [[-0.075, 0.115, 0.20], [0.055, 0.105, 0.20], [0.082, 0.135, 0.20]].map(([y, a, b]) => [[s * 0.118, b], [s * 0.118, a], [s * 0.142, a + 0.012], [s * 0.142, b]].map(([x, z]) => lean([x, y, z]))); if (s < 0) for (const e of E) e.reverse(); S.sheet(E, SEAT.shell, { loop: true }); S.lid(E[2], SEAT.shell, [0, 1, 0]); }
      const q = [[0.215, 0.055], [0.325, 0.055], [0.325, -0.045], [0.215, -0.045]].map(([z, y]) => lean([s * 0.1295, y, z])); S.sheet(s > 0 ? [[q[0], q[1]], [q[3], q[2]]] : [[q[1], q[0]], [q[2], q[3]]], SEAT.plate, { along: (r, c) => (s > 0 ? c : 1 - c) + 2 * (1 - r) });      // (a small placard on each side)
    }
  }
  // the pad behind the helmet, and the stitched back: a cushion each, its rim turned back
  const cushion = (kind, w, y0, y1, z, bulge, R, C, rows) => S.sheet(Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => { const u = c / (C - 1) * 2 - 1, v = r / (R - 1) * 2 - 1, rim = r === 0 || c === 0 || r === R - 1 || c === C - 1, k = (1 - u ** 4) * (1 - v ** 6); return lean([u * w, y1 + (y0 - y1) * (v + 1) / 2, rim ? z + 0.03 : z - bulge * k]); })), kind, { along: r => r / (R - 1) * rows });
  if (early) cushion(SEAT.pad, 0.062, -0.075, 0.055, 0.262, 0.028, 4, 5, 1); else cushion(SEAT.pad, 0.092, -0.095, 0.082, 0.19, 0.022, 5, 4, 3);
  cushion(SEAT.cushion, W, -0.52, early ? -0.20 : -0.165, early ? 0.265 : 0.235, 0.032, 6, 6, 5);
  // the shoulder straps: over the top of the back and down it, a buckle on each
  for (const s of [1, -1]) {
    const z0 = early ? 0.235 : 0.205, L = [[0.055, early ? -0.185 : -0.135, z0 + 0.045], [0.064, early ? -0.205 : -0.165, z0 - 0.004], [0.078, -0.25, z0 - 0.016], [0.090, -0.36, z0 - 0.018], [0.082, -0.50, z0 - 0.018]];
    S.sheet(L.map(([x, y, z]) => [-0.021, 0.021].map(o => lean([s * x + o, y, z]))), SEAT.web, { along: r => r * 2 });
    const b = [[-0.027, 0.014], [0.027, 0.014], [0.027, -0.018], [-0.027, -0.018]].map(([x, y]) => [s * 0.0795 + x, -0.262 + y]); S.sheet([[b[0], b[1]], [b[3], b[2]]].map(r => r.map(([x, y]) => lean([x, y, z0 - 0.024]))), SEAT.metal);
  }
  // two striped loops over the head: they fire the older seats
  if (old) for (const s of [1, -1]) {
    const c = [[0.012, 0.10, 0.235], [0.014, 0.142, 0.205], [0.032, 0.158, 0.195], [0.082, 0.158, 0.195], [0.100, 0.142, 0.205], [0.102, 0.10, 0.235]].map(p => lean([s * p[0], p[1], p[2]])), far = [0]; for (let k = 1; k < c.length; k++) far.push(far[k - 1] + Math.hypot(c[k][0] - c[k - 1][0], c[k][1] - c[k - 1][1], c[k][2] - c[k - 1][2]));
    S.sheet(c.map((p, k) => { const a = c[Math.max(0, k - 1)], b = c[Math.min(5, k + 1)], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), n = [-d[1] / l * s, d[0] / l * s]; return [0, 1, 2].map(j => { const t = -j / 3 * Math.PI * 2, u = Math.cos(t) * 0.008, v = Math.sin(t) * 0.008; return [p[0] + n[0] * u, p[1] + n[1] * u, p[2] + v * s]; }); }), SEAT.stripe, { loop: true, along: k => far[k] * 38 });
  }
  // what it runs up when it goes: two rails, tied together at the top (the front seat only: the second's stand against the bulkhead)
  if (front && !early) for (const s of [1, -1]) { const r = [-0.52, 0.02].map(y => [[s * 0.215, 0.375], [s * 0.215, 0.41], [s * 0.19, 0.41], [s * 0.19, 0.375]].map(([x, z]) => lean([x, y, z]))); if (s > 0) for (const q of r) q.reverse(); S.sheet(r, SEAT.metal, { loop: true }); }
  if (front && !early) S.sheet([-0.215, 0.215].map(x => [[-0.045, 0.40], [-0.045, 0.43], [-0.015, 0.43], [-0.015, 0.40]].map(([y, z]) => lean([x, y, z]))), SEAT.metal, { loop: true });
  return S.build();
}

// What nobody can see is left out: of the seat and of whoever sits in it, all that lies under the skin's opening (the body's own points say how high the skin stands there).
export function underSkin(geo, skin, eye, low = 0.035) {
  if (!geo?.index || !skin || !eye) return geo;
  const P = skin.attributes.position, cell = 0.1, top = new Map(), key = (x, z) => Math.round(x / cell) * 1000 + Math.round(z / cell);
  if (!geo.boundingBox) geo.computeBoundingBox(); const B = geo.boundingBox;
  const I = skin.index, n = I ? I.count : P.count, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    const [x, y, z] = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k); a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y); c.fromBufferAttribute(P, z);
    if (Math.max(a.z, b.z, c.z) < B.min.z - 0.1 || Math.min(a.z, b.z, c.z) > B.max.z + 0.1 || Math.max(a.x, b.x, c.x) < B.min.x - 0.1 || Math.min(a.x, b.x, c.x) > B.max.x + 0.1) continue;
    for (let u = 0; u <= 8; u++) for (let v = 0; v <= 8 - u; v++) { const w = 8 - u - v, px = (a.x * u + b.x * v + c.x * w) / 8, py = (a.y * u + b.y * v + c.y * w) / 8, pz = (a.z * u + b.z * v + c.z * w) / 8, k = key(px, pz), was = top.get(k); if (!was) top.set(k, [py, py]); else if (py > was[0]) was[0] = py; }
  }
  // (a corner is hidden if the lowest top of the skin about it is over it)
  const Q = geo.attributes.position, deep = i => { let y = 9; const x = Q.getX(i), z = Q.getZ(i); for (const dx of [-0.05, 0.05]) for (const dz of [-0.05, 0.05]) { const t = top.get(key(x + dx, z + dz)); if (!t) return false; y = Math.min(y, t[0]); } return y < eye && Q.getY(i) < y - low; };      // (over his head: the hd90's own back round its slit of glass, which is no opening)
  const G = geo.index.array, hidden = new Uint8Array(Q.count).map((_, i) => deep(i) ? 1 : 0), keep = [];
  for (let i = 0; i < G.length; i += 3) if (!(hidden[G[i]] && hidden[G[i + 1]] && hidden[G[i + 2]])) keep.push(G[i], G[i + 1], G[i + 2]);
  if (keep.length < G.length) geo.setIndex(new THREE.BufferAttribute(new G.constructor(keep), 1));
  return geo;
}
