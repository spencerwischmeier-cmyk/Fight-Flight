// The old stone ferryman, hewn: a hooded man with a beard, a pole in his right hand, his left arm held out for a lamp. He is worked out here once, as a solid (how far every point lies from his skin), meshed, and written
// down as numbers in src/ferryman-stone.js (corners in hundredths, how they face, how much sky they see). The game only reads that. Run again after changing him:   node tools/ferrystone.mjs
// His own units (2.5 m each: SCALE in src/ferryman-shape.js), the soles of his feet at 0, facing -Z, his right hand toward +X. 96 high.
import fs from 'fs'; import path from 'path';
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, hyp = Math.hypot;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
const hash = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const l = (p, q, t) => p + (q - p) * t; return l(l(l(hash(i, j, k), hash(i + 1, j, k), a), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b), l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c) * 2 - 1; };
// a bar that is thicker at one end
const cone = (x, y, z, a, b, r0, r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return hyp(px - bx * t, py - by * t, pz - bz * t) - mix(r0, r1, t); };
const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = hyp(a, b, d); return k < 1e-4 ? -Math.min(...r) : (k - 1) * k / hyp(a / r[0], b / r[1], d / r[2]); };

// ---- where his joints are (src/ferryman-shape.js knows the same two hands)
const HR = [15.6, 57, -19.5], HL = [-20.5, 63.5, -33];
const SR = [13.5, 67.5, 1], ER = [22.5, 50, -4], SL = [-13.5, 68, 0], EL = [-24, 53, -12];
// the robe: how far it goes out at a height, toward the side and toward the front, and its folds: deep at the hem, gone at the shoulders
const R = [[0, 21.5, 19], [6, 19.4, 17], [20, 16.4, 14], [40, 14.2, 11.6], [47, 13.6, 11.2], [58, 15.2, 11], [66, 15.2, 10], [71, 12, 8.4], [75, 7.4, 6.6]];
const girth = (y, k) => { let i = 0; while (i < R.length - 2 && y > R[i + 1][0]) i++; const a = R[i], b = R[i + 1], t = clamp((y - a[0]) / (b[0] - a[0])); return mix(a[k], b[k], t * t * (3 - 2 * t) * 0.5 + t * 0.5); };
function robe(x, y, z) {
  const bend = -0.0011 * y * y * 0.72, Z = z - bend;          // (he stoops: old, and the pole is long)
  const w = girth(y, 1), d = girth(y, 2), a = Math.atan2(x / w, -Z / d), deep = sm(74, 6, y), sway = 0.35 * Math.sin(y * 0.055 + 1) + 0.16 * Math.sin(y * 0.13);
  // (folds: some run from the belt, some from the shoulder; no two as wide as each other)
  const f1 = Math.sin(a * 9 + sway * 2 + 0.8 * Math.sin(a * 2 + 1)), f2 = Math.sin(a * 17 + sway * 3 + 1.3 * Math.sin(a * 3)), low = sm(46, 10, y), fold = (Math.abs(f1) ** 0.7 * Math.sign(f1) * (0.55 + 1.65 * low) + 0.5 * f2 * (0.4 + low)) * (0.35 + 0.8 * deep);
  const belt = Math.exp(-(((y - 45.5) / 1.5) ** 2)) * 0.9, k = hyp(x / w, Z / d) || 1e-4, out = (k - 1) * k / hyp(x / w / w, Z / d / d);
  return Math.max((out - fold + belt) * 0.82, y - 77, -y);
}
function sdf(x, y, z) {
  let d = robe(x, y, z); const bend = -0.0011 * y * y * 0.72;
  // shoulders under the mantle, and the mantle's edge: a second cloth over the robe, down to the elbows
  d = smin(d, egg(x, y, z, [0, 67, -3.2], [17, 8.6, 10]), 5);
  const mant = Math.max(egg(x, y, z, [0, 59, -3], [19.2, 20, 13.4]) - 0.85 * Math.sin(Math.atan2(x, -z - 3) * 13 + 0.12 * y) * sm(74, 52, y), 53.5 + 1.6 * Math.sin(Math.atan2(x, -z) * 5) - y); d = smin(d, mant, 1.2);
  // the hood: drawn far forward, a point behind, its folds round the opening
  let h = egg(x, y, z, [0, 82.6, -7.5], [8.3, 10.6, 11.2]); h = smin(h, cone(x, y, z, [0, 88.5, -6], [0, 90.5, 3.5], 4.6, 1.6), 4.5); h = smin(h, cone(x, y, z, [0, 86, 0], [0, 76, 6.5], 5.4, 3), 5); h = smin(h, egg(x, y, z, [0, 73, -4.5], [11.8, 7, 10.2]), 5);
  // (its opening a pointed arch, the cloth drawn forward round it in two rolls; behind that nothing: it goes in as deep as he is)
  const arch = Math.max(hyp(Math.abs(x) + 5.2, (y - 79.5) * 0.92) - 10.6, 72.6 - y), roll = Math.exp(-(((arch - 1.1) / 0.8) ** 2)) + 0.6 * Math.exp(-(((arch - 3.6) / 0.8) ** 2)); h -= 0.95 * roll * sm(-7, -14, z) + 0.4 * Math.sin(arch * 2.1 + z * 0.5) * sm(3, 6, arch) * sm(66, 74, y);
  h = smax(h, -Math.max(arch, z + 5.5), 0.7); d = smin(d, h, 2.2);
  // the beard: down over the breast in long locks, cut off square as they did it then
  { const t = clamp((75.5 - y) / 27), bw = mix(5.8, 3.9, t), bz = mix(-13.2, -15.6 , t) , lock = 0.9 * Math.sin(x * 2.3 + 0.9 * Math.sin(y * 0.35)) + 0.35 * Math.sin(y * 0.6 + x * 1.7); const b = Math.max(hyp(x / bw, (z - bz) / 3.6) - 1, 0) * 3.2 + Math.min(hyp(x / bw, (z - bz) / 3.6) - 1, 0) * 3.2 - lock * 0.6; d = smin(d, Math.max(b, y - 75.5, 49.5 + Math.abs(x) * 0.8 - y), 1.4); }
  // his right arm: bent, the hand before his breast on the pole; the wide sleeve hangs from it
  { let a = cone(x, y, z, SR, ER, 7.4, 6.8); a = smin(a, cone(x, y, z, ER, [16.4, 56, -16], 6.8, 5.4), 3); const t = clamp((z + 17) / 14), hang = mix(34, 40, t), cx = mix(17, 23, t); const s = smax(smax(Math.abs(x - cx) - 3.3 - 1.0 * Math.sin(z * 1.0 + y * 0.10), (hang - y) * 0.92, 2), Math.max(y - 57, Math.abs(z + 9.5) - 8.8), 2.5); a = smin(a, s * 0.9, 3); a = smax(a, -cone(x, y, z, [16.5, 56, -21], [18, 54.5, -12], 4.6, 3), 0.8); d = smin(d, a, 2.4); }
  // his left: held out before him and up, the sleeve falling back from it in one long sheet
  { let a = cone(x, y, z, SL, EL, 7.2, 6.4); a = smin(a, cone(x, y, z, EL, [-21.2, 60.4, -28], 6.4, 5), 3); const t = clamp((-z - 6) / 22), top = mix(55, 59, t), hang = 29 + 15 * Math.sin(t * 1.35), cx = mix(-23, -21.4, t); const s = smax(smax(Math.abs(x - cx) - mix(3.5, 2.8, t) - 0.95 * Math.sin(z * 0.85 + y * 0.14), (hang - y) * 0.62, 2), Math.max(y - top, Math.abs(z + 16.5) - 12.2), 2.5); a = smin(a, s * 0.9, 3); a = smax(a, -cone(x, y, z, [-20.8, 61.8, -33], [-22, 58.5, -24], 4.4, 2.8), 0.8); d = smin(d, a, 2.4); }
  // feet, half under the hem, and the block he was hewn out of
  for (const s of [-1, 1]) d = smin(d, Math.max(egg(x, y, z, [s * 8, 0.5, -20], [5.4, 4.6, 8]), -y), 1); 
  // four thousand years: pitted all over, a piece out of a shoulder, a long crack from the belt to the hem, one across the hood
  d += 0.32 * noise(x * 0.23, y * 0.23, z * 0.23) + 0.20 * noise(x * 0.62 + 9, y * 0.62, z * 0.62);
  d = smax(d, -egg(x, y, z, [-19.5, 74.5, 5], [5.2, 4.6, 6]) + 0.8 * noise(x * 0.5, y * 0.5, z * 0.5), 0.7); d = smax(d, -egg(x, y, z, [20, 5, -15], [5, 6.5, 6]) + 0.9 * noise(x * 0.45, y * 0.45 + 4, z * 0.45), 0.7);
  { const cr = Math.abs(x + 6.5 + 2.6 * noise(3, y * 0.16, 1) + 1.1 * noise(8, y * 0.5, 2)) - 0.34 * sm(48, 30, y); if (z < -4 && y < 48) d = Math.max(d, -Math.max(cr, -(d + 3.4))); const c2 = Math.abs(y - 91 - 0.5 * x + 1.8 * noise(x * 0.3, 2, z * 0.3)) - 0.3; if (y > 80) d = Math.max(d, -Math.max(c2, -(d + 1.7))); }
  return d + bend * 0;
}
// a fist: palm, four fingers round a bar that goes up through it (its middle at 0), a thumb
function fist(x, y, z, flip) {
  x *= flip; let d = egg(x, y, z, [2.6, 0, 2.2], [3.2, 4.1, 3.2]); for (let i = 0; i < 4; i++) { const v = 2.9 - i * 1.95, r = 1.12 - 0.05 * Math.abs(i - 1); let f = cone(x, y, z, [3.6, v, -0.4], [1.2, v - 0.1, -2.9], r, r); f = smin(f, cone(x, y, z, [1.2, v - 0.1, -2.9], [-2, v - 0.2, -2.2], r, r * 0.95), 0.4); f = smin(f, cone(x, y, z, [-2, v - 0.2, -2.2], [-2.5, v - 0.3, 0.2], r * 0.95, r * 0.8), 0.4); d = smin(d, f, 0.35); }
  let t = cone(x, y, z, [2, 2.2, 3.4], [-1.2, 3.9, 2.6], 1.5, 1.2); t = smin(t, cone(x, y, z, [-1.2, 3.9, 2.6], [-2.9, 3.6, 0.6], 1.2, 0.95), 0.4); d = smin(d, t, 0.6);
  d = smin(d, cone(x, y, z, [3, 0, 3], [4.6, -1.6, 8.5], 3, 3.4), 1.6); return d + 0.12 * noise(x * 0.9, y * 0.9, z * 0.9);
}
// ---- the skin of a solid, as a net: one corner in every cell it goes through (surface nets), drawn on to the skin, the way it faces out of the solid itself
function net(f, lo, hi, c) {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / c) + 1), at = (i, j, k) => (k * n[1] + j) * n[0] + i, V = new Float32Array(n[0] * n[1] * n[2]).fill(9), S = 4;
  // (far from the skin nothing need be asked: blocks of four first)
  for (let k = 0; k < n[2]; k += S) for (let j = 0; j < n[1]; j += S) for (let i = 0; i < n[0]; i += S) { const h = S * c / 2, m = f(lo[0] + i * c + h, lo[1] + j * c + h, lo[2] + k * c + h), all = Math.abs(m) < S * c * 2.4 + 2; for (let q = k; q < Math.min(k + S, n[2]); q++) for (let p = j; p < Math.min(j + S, n[1]); p++) for (let o = i; o < Math.min(i + S, n[0]); o++) V[at(o, p, q)] = all ? f(lo[0] + o * c, lo[1] + p * c, lo[2] + q * c) : m; }
  const id = new Int32Array(V.length).fill(-1), P = [], I = [], E = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1], [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1], [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let x = 0, y = 0, z = 0, m = 0; for (const e of E) { const a = V[at(i + e[0], j + e[1], k + e[2])], b = V[at(i + e[3], j + e[4], k + e[5])]; if (a < 0 === b < 0) continue; const t = a / (a - b); x += mix(e[0], e[3], t); y += mix(e[1], e[4], t); z += mix(e[2], e[5], t); m++; } if (!m) continue;
    const p = [lo[0] + (i + x / m) * c, lo[1] + (j + y / m) * c, lo[2] + (k + z / m) * c]; for (let q = 0; q < 3; q++) { const g = grad(f, p, c * 0.4), d = f(...p), l = clamp(d, -0.35 * c, 0.35 * c); for (let a = 0; a < 3; a++) p[a] -= g[a] * l; } id[at(i, j, k)] = P.length; P.push(p);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const a = V[at(i, j, k)] < 0; for (let q = 0; q < 3; q++) { const b = V[at(i + (q === 0), j + (q === 1), k + (q === 2))] < 0; if (a === b) continue; const u = [[0, 1, 0], [0, 0, 1], [1, 0, 0]][q], v = [[0, 0, 1], [1, 0, 0], [0, 1, 0]][q], g = (s, t) => id[at(i - u[0] * s - v[0] * t, j - u[1] * s - v[1] * t, k - u[2] * s - v[2] * t)], Q = [g(1, 1), g(0, 1), g(0, 0), g(1, 0)]; if (Q.some(o => o < 0)) continue; if (!a) Q.reverse(); const D = (o, w) => (P[o][0] - P[w][0]) ** 2 + (P[o][1] - P[w][1]) ** 2 + (P[o][2] - P[w][2]) ** 2; if (D(Q[0], Q[2]) < D(Q[1], Q[3])) I.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]); else I.push(Q[1], Q[2], Q[3], Q[1], Q[3], Q[0]); } }
  return { P, I };
}
function grad(f, p, e) { const g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)], l = hyp(...g) || 1; return g.map(a => a / l); }
const K = +(process.env.CELL ?? 1.62), t0 = Date.now(), parts = [[sdf, [-32, -1, -38], [32, 98, 27], K, [0, 0, 0]]];
{ const f = (x, y, z) => fist(x, y, z, 1), g = (x, y, z) => fist(x, y, z, -1); parts.push([f, [-5, -7, -5.5], [9.5, 7, 12], 1.15, HR], [g, [-9.5, -7, -5.5], [5, 7, 12], 1.15, HL]); }
const P = [], N = [], A = [], I = [];
for (const [f, lo, hi, c, off] of parts) { const m = net(f, lo, hi, c), base = P.length; for (const p of m.P) { const n = grad(f, p, c * 0.3); let s = 0; for (const [d, w] of [[0.8, 0.42], [2, 0.30], [4.5, 0.18], [9, 0.10]]) s += w * clamp(f(p[0] + n[0] * d, p[1] + n[1] * d + d * 0.25, p[2] + n[2] * d) / d); const q = p.map((v, i) => v + off[i]); P.push(q); N.push(n); A.push(clamp(s)); } for (const i of m.I) I.push(i + base); }
const n = P.length, pos = new Int16Array(n * 3), nor = new Int8Array(n * 4), ix = new Uint16Array(I); if (n > 65535) throw new Error('too many corners'); P.forEach((p, i) => { for (let q = 0; q < 3; q++) { pos[i * 3 + q] = Math.round(p[q] * 200); nor[i * 4 + q] = Math.round(N[i][q] * 127); } nor[i * 4 + 3] = Math.round(A[i] * 127); });
const b = t => Buffer.from(t.buffer, t.byteOffset, t.byteLength).toString('base64'), out = path.resolve(import.meta.dirname, '../src/ferryman-stone.js');
fs.writeFileSync(out, `// The old stone ferryman (written by tools/ferrystone.mjs, never by hand): ${n} corners in two-hundredths of his own units, how each faces and how much sky it sees, ${I.length / 3} triangles; where his two hands are.\nexport const HANDS = { right: ${JSON.stringify(HR)}, left: ${JSON.stringify(HL)} };\nexport const STONE = { at: '${b(pos)}', faces: '${b(nor)}', by: '${b(ix)}' };\n`);
console.log(`${n} corners, ${I.length / 3} triangles, ${(fs.statSync(out).size / 1024).toFixed(0)} KB, ${Date.now() - t0} ms`);
