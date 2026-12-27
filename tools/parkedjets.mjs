// Makes src/base-yard-jets.js: the parked aircraft of the airfield as light shapes. It takes the game's own full shape with its
// wheels down (28,000 triangles), folds away the edges that show least (quadric errors, Garland and Heckbert 1997) until about
// 2,000 are left, and writes corners and what each is made of as a string (normals are worked out from the triangles when it is read).
//   node tools/parkedjets.mjs [triangles]
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
globalThis.window ??= { matchMedia: () => ({ matches: false }), addEventListener() {} };
globalThis.document ??= { addEventListener() {}, querySelector: () => null, getElementById: () => null, documentElement: { style: {} } };
const { buildAircraft, poseOf } = await import('../src/aircraft/index.js');
const WANT = +(process.argv[2] ?? 2100);
const WHO = ['sf26', 'pa60', 'nf12', 'qm88', 'lb09'];             // the common one, and four of those one can win: one each (base-crew.js, PARKED)
// what is left out (nobody sees it from outside) and how much of its triangles each thing keeps
const KEEP = { skin: 1, canopy: 0.7, frame: 0.6, dark: 0.7, nozzles: 0.5, bores: 0.4, seat: 0.6, gear: 0.45, tyre: 0.45 }, CODE = ['skin', 'canopy', 'frame', 'dark', 'nozzles', 'bores', 'seat', 'gear', 'tyre'];

function simplify(P, T, want) {                               // P: [[x,y,z]], T: [[a,b,c]]
  const Q = P.map(() => new Float64Array(10)), near = P.map(() => new Set()), live = T.map(() => true);
  const plane = (n, d, w, q) => { const [a, b, c] = n; [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d].forEach((x, i) => { q[i] += x * w; }); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const edges = new Map(), key = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a);
  T.forEach((t, i) => { const n = cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]])), l = Math.hypot(...n) || 1e-9, m = n.map(x => x / l), d = -dot(m, P[t[0]]); for (const v of t) { plane(m, d, l, Q[v]); near[v].add(i); } for (let k = 0; k < 3; k++) { const e = key(t[k], t[(k + 1) % 3]); edges.set(e, (edges.get(e) ?? []).concat([[i, m]])); } });
  // open edges are held in place by a wall standing on them
  for (const [e, fs] of edges) if (fs.length === 1) { const a = Math.floor(e / 1e6), b = e % 1e6, d = sub(P[b], P[a]), n = cross(d, fs[0][1]), l = Math.hypot(...n) || 1; const m = n.map(x => x / l); for (const v of [a, b]) plane(m, -dot(m, P[a]), dot(d, d) * 4, Q[v]); }
  const err = (q, p) => { const [x, y, z] = p; return q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]; };
  const heap = [], push = x => { let i = heap.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].c <= x.c) break; heap[i] = heap[p]; i = p; } heap[i] = x; };
  const pop = () => { const top = heap[0], x = heap.pop(); if (heap.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1].c < heap[k].c) k++; if (heap[k].c >= x.c) break; heap[i] = heap[k]; i = k; } heap[i] = x; } return top; };
  const stamp = P.map(() => 0), offer = (a, b) => { const q = Q[a].map((x, i) => x + Q[b][i]); let best = null; for (const p of [P[a], P[b], P[a].map((x, i) => (x + P[b][i]) / 2)]) { const c = err(q, p); if (!best || c < best.c) best = { c, p }; } const l = sub(P[a], P[b]); push({ c: best.c + 1e-7 * dot(l, l), p: best.p, a, b, sa: stamp[a], sb: stamp[b] }); };
  for (const e of edges.keys()) offer(Math.floor(e / 1e6), e % 1e6);
  let n = T.length;
  while (n > want && heap.length) {
    const { a, b, p, sa, sb } = pop(); if (stamp[a] !== sa || stamp[b] !== sb) continue;
    let bad = false;                                           // (not if a triangle would turn over)
    for (const v of [a, b]) for (const i of near[v]) { const t = T[i]; if (t.includes(a) && t.includes(b)) continue; const o = t.map(x => P[x]), m = t.map(x => (x === v ? p : P[x])), n0 = cross(sub(o[1], o[0]), sub(o[2], o[0])), n1 = cross(sub(m[1], m[0]), sub(m[2], m[0])); if (dot(n0, n1) < 0.2 * Math.hypot(...n0) * Math.hypot(...n1)) { bad = true; break; } }
    if (bad) continue;
    P[a] = p; Q[b].forEach((x, i) => { Q[a][i] += x; }); stamp[a]++; stamp[b] = -1;
    for (const i of near[b]) { const t = T[i]; if (t.includes(a)) { live[i] = false; n--; for (const v of t) near[v].delete(i); } else { t[t.indexOf(b)] = a; near[a].add(i); } }
    const round = new Set(); for (const i of near[a]) for (const v of T[i]) if (v !== a) round.add(v); for (const v of round) offer(a, v);
  }
  return T.filter((t, i) => live[i]);
}
const out = {};
for (const id of WHO) {
  const M = buildAircraft(id), pose = poseOf(M, { gear: 1 }), piles = {}, mats = {};
  const matOf = m => { if (mats[m.name]) return mats[m.name]; const a = pose[m.name] ?? 0, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(m.axis.x ?? m.axis[0], m.axis.y ?? m.axis[1], m.axis.z ?? m.axis[2]).normalize(), a); const L = new THREE.Matrix4().compose(m.origin, q, new THREE.Vector3(1, 1, 1)); return (mats[m.name] = m.parent && M.moverByName[m.parent] ? matOf(M.moverByName[m.parent]).clone().multiply(L) : L); };
  const add = (g, what, m) => { if (what === 'blade') what = 'dark'; if (!CODE.includes(what)) return; const G = (piles[what] ??= { P: [], T: [], at: new Map() }), p = g.attributes.position, v = new THREE.Vector3(), I = g.index; const to = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); const k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`; if (!G.at.has(k)) { G.at.set(k, G.P.length); G.P.push([v.x, v.y, v.z]); } to.push(G.at.get(k)); } const n = I ? I.count : p.count; for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map(k => to[I ? I.getX(i + k) : i + k]); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) G.T.push(t); } };
  for (const [k, g] of Object.entries(M.parts)) add(g, k);
  for (const m of M.movers) if (!/^bay(Frames|Well)|wellFrames|Bush|Pin|Hinge/.test(m.name)) add(m.geo, m.name === 'darkWells' ? null : m.material, matOf(m));      // (a well stays a dark hole)
  const all = Object.entries(piles).reduce((s, [k, G]) => s + G.T.length * KEEP[k], 0), pos = [], nor = [], kind = [], idx = [];
  for (const [k, G] of Object.entries(piles)) {
    const T = simplify(G.P, G.T, Math.round(G.T.length * KEEP[k] / all * WANT)), at = new Map(), fn = T.map(t => { const [a, b, c] = t.map(i => new THREE.Vector3(...G.P[i])); return b.sub(a).cross(c.sub(a)); }), round = G.P.map(() => []); T.forEach((t, i) => t.forEach(v => round[v].push(i)));
    // each corner once for every smooth piece of skin that meets there: faces more than 44 degrees apart are not of one piece
    const me = fn.map(n => n.clone().normalize());
    round.forEach((fs, v) => { const left = new Set(fs); while (left.size) { const mean = new THREE.Vector3(), piece = []; const [first] = left; piece.push(first); mean.add(fn[first]); left.delete(first); for (let go = true; go;) { go = false; for (const j of [...left]) if (me[j].dot(mean.clone().normalize()) > 0.72) { left.delete(j); piece.push(j); mean.add(fn[j]); go = true; } } for (const j of piece) at.set(j * 4 + T[j].indexOf(v), kind.length); pos.push(...G.P[v]); kind.push(CODE.indexOf(k)); } });
    T.forEach((t, i) => { for (let c = 0; c < 3; c++) idx.push(at.get(i * 4 + c)); });
  }
  let low = 1e9; for (let i = 1; i < pos.length; i += 3) low = Math.min(low, pos[i]);
  const n = kind.length, buf = Buffer.alloc(4 + n * 7 + idx.length * 2); buf.writeUInt16LE(n, 0); buf.writeUInt16LE(idx.length / 3, 2);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) buf.writeInt16LE(Math.round(pos[i * 3 + k] * 1000), 4 + i * 7 + k * 2); buf.writeUInt8(kind[i], 4 + i * 7 + 6); }
  idx.forEach((v, i) => buf.writeUInt16LE(v, 4 + n * 7 + i * 2));
  out[id] = { data: buf.toString('base64'), low: +low.toFixed(3), legs: M.anchors.gear.map(g => [+(-g.z).toFixed(2), +g.x.toFixed(2)]), long: [+(-(M.size.box.min.z ?? M.size.box.min[2])).toFixed(2), +(-(M.size.box.max.z ?? M.size.box.max[2])).toFixed(2)], span: +M.size.span.toFixed(2), hinge: [M.parts.canopy].map(g => { g.computeBoundingBox(); return [g.boundingBox.min.toArray(), g.boundingBox.max.toArray()].map(a => a.map(x => +x.toFixed(2))); })[0] };
  console.log(id, idx.length / 3, 'triangles', n, 'corners', buf.length, 'bytes; lowest', low, out[id].hinge, Object.entries(piles).map(([k, G]) => k + G.T.length).join(' '));
}
writeFileSync(new URL('../src/base-yard-jets.js', import.meta.url), `// Made by tools/parkedjets.mjs from the aircraft's own shapes: do not edit. x to the right, y up, nose toward -z, metres.
// data: corners (Uint16 count), triangles (Uint16 count), then for each corner position (3 x Int16, mm), what it is made of (Uint8,
// an index into MADE), then the triangles (Uint16). low: how far under the middle its wheels stand; legs: where they do ([ahead, to the right], metres);
// long: nose and tail; hinge: the box round its canopy.
export const MADE = ${JSON.stringify(CODE)};
export const JETS = ${JSON.stringify(out, null, 1)};
`);
