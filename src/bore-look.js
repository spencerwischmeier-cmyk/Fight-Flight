// What is drawn for BORE's missions and nobody else needs: the long shell on its two grips, the roofs of concrete over the guns under the rope, the ropemen's huts (48). Plain painted things in the scene's own light, a draw each, there while their mission is.
// Fetched when a class of theirs has a page to be seen on; nothing is made anew in flight.
import * as THREE from 'three';
import { game } from './game.js';
import { withFar } from './effects.js';
import { LINE } from './areas/peaks-line.js';
import { bore } from './areas/peaks-bore.js';

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(1, 1, 1);
const scene = () => game.jet?.scene, paint = (extra = {}) => withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, ...extra }), game.jet.far ?? {});
// corners with colours: faces of four or three points, seen from both sides where `both`
function painted() {
  const pos = [], col = [], tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(...k); }, quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
  return { tri, quad,
    box(x0, x1, y0, y1, z0, z1, k, top = k) { quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], k); quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], k); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], k); quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], k); quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top); quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], k); },
    // turned about z: rings of [z, radius, colour of the band that begins there]
    turned(rings, n = 14, cy = 0) { for (let i = 0; i + 1 < rings.length; i++) { const [z0, r0, k] = rings[i], [z1, r1] = rings[i + 1]; for (let j = 0; j < n; j++) { const a = j / n * 6.28319, b = (j + 1) / n * 6.28319, P = (t, r, z) => [Math.cos(t) * r, cy + Math.sin(t) * r, z]; quad(P(a, r0, z0), P(b, r0, z0), P(b, r1, z1), P(a, r1, z1), k); } } },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; } };
}
// 34 metres, its nose toward -z: olive, two brass rings, a red point; straps where the grips hold it, and the two hangers up to the rope (its own frame: the middle of the shell)
function shellShape() {
  const P = painted(), O = [0.105, 0.115, 0.075], D = [0.045, 0.048, 0.045], B = [0.42, 0.27, 0.09], R = [0.42, 0.045, 0.03];
  P.turned([[17, 0.05, D], [17, 2.9, D], [15.6, 3.3, B], [14.6, 3.35, O], [5.2, 3.35, B], [4.2, 3.35, O], [-6, 3.35, O], [-9.5, 3.0, O], [-13, 2.1, R], [-15.6, 1.05, R], [-17, 0.05, R]], 18);
  for (const z of [-9, 9]) { P.turned([[z + 0.7, 3.62, D], [z - 0.7, 3.62, D]], 18); }
  return P.done();
}
const hangerShape = () => { const P = painted(), D = [0.05, 0.05, 0.05]; P.box(-0.4, 0.4, -14, 0, -0.4, 0.4, D); P.box(-1.5, 1.5, -0.6, 1.6, -2.4, 2.4, [0.16, 0.05, 0.03]); P.box(-3.7, 3.7, -14.6, -13.4, -0.6, 0.6, D); return P.done(); };
// A roof of concrete over four guns: 44 metres, open on the valley's side (-z), streaked, snow on it
function bunkerShape() {
  const P = painted(), C = [0.34, 0.335, 0.32], D = [0.20, 0.195, 0.185], N = [0.03, 0.03, 0.032], S = [0.72, 0.75, 0.80];
  P.box(-22, 22, -9, 3.2, -8, 14, D, C); P.quad([-22, 12, 14], [22, 12, 14], [20, 15, 2], [-20, 15, 2], S); P.quad([-20, 15, 2], [20, 15, 2], [22.5, 11.2, -13], [-22.5, 11.2, -13], C); P.quad([-22.5, 11.2, -13], [22.5, 11.2, -13], [22.5, 8.6, -13.4], [-22.5, 8.6, -13.4], D); P.quad([-22.5, 8.6, -13.4], [22.5, 8.6, -13.4], [22, 8.6, 14], [-22, 8.6, 14], N);
  P.quad([22, -9, 14], [-22, -9, 14], [-22, 12, 14], [22, 12, 14], D); for (const s of [-1, 1]) P.quad([s * 22, -9, -8], [s * 22, -9, 14], [s * 22, 12, 14], [s * 22.5, 8.6, -13], D);
  for (const x of [-22, -7.4, 7.4, 22]) P.box(x - 1.3, x + 1.3, -9, 8.8, -11, 6, C); for (const x of [-14.7, 0, 14.7]) { P.box(x - 1.9, x + 1.9, 3.2, 5.6, -4, 3, [0.09, 0.10, 0.085]); for (const e of [-0.9, 0.9]) P.box(x + e - 0.25, x + e + 0.25, 5, 5.5, -17, -3, N); }
  return P.done();
}
// A ropemen's hut: stone below, dark boards, snow on a steep roof, one warm window on each side
function hutShape() {
  const P = painted(), S = [0.33, 0.32, 0.30], W = [0.13, 0.08, 0.045], N = [0.76, 0.79, 0.84], L = [3.2, 1.9, 0.7]; P.box(-7, 7, -6, 3, -5, 5, S); P.box(-7.2, 7.2, 3, 6, -5.2, 5.2, W);
  P.quad([-8, 5.6, 6.4], [8, 5.6, 6.4], [8, 11.4, 0], [-8, 11.4, 0], [0.55, 0.19, 0.04]); P.quad([8, 5.6, -6.4], [-8, 5.6, -6.4], [-8, 11.4, 0], [8, 11.4, 0], [0.55, 0.19, 0.04]); for (const s of [-1, 1]) { P.tri([s * 7.2, 6, -5.2], [s * 7.2, 6, 5.2], [s * 7.2, 11, 0], W); P.quad([-2.4, 3.8, s * 5.26], [0.2, 3.8, s * 5.26], [0.2, 5.4, s * 5.26], [-2.4, 5.4, s * 5.26], L); P.quad([s * 7.26, 3.8, -1.2], [s * 7.26, 3.8, 1.2], [s * 7.26, 5.4, 1.2], [s * 7.26, 5.4, -1.2], L); } P.box(3, 4.6, 6, 13, -1, 0.6, S, N);
  return P.done();
}
// A bucket as this mission needs it: as big as a house, rust and iron, a broad red band round it, three shells lying in it, a lamp cage below (RED while it is only on its way); drawn over the country's own, which is a third of it. Its nose toward -z, the rope 13 m over its middle
function bucketShape() {
  const P = painted(), B = [0.17, 0.075, 0.042], D = [0.075, 0.045, 0.034], R = [0.62, 0.035, 0.02], I = [0.05, 0.05, 0.052], S = [0.13, 0.14, 0.10], N = [0.45, 0.05, 0.03], L = 13, W = 7, H = 6.5, k = 0.80;
  const side = (y0, y1, c) => { const f = y => k + (1 - k) * (y + H) / (2 * H), a = f(y0), b = f(y1); for (const s of [-1, 1]) { P.quad([s * W * a, y0, -L * a], [s * W * a, y0, L * a], [s * W * b, y1, L * b], [s * W * b, y1, -L * b], c); P.quad([-W * a, y0, s * L * a], [W * a, y0, s * L * a], [W * b, y1, s * L * b], [-W * b, y1, s * L * b], c); } };
  side(-H, -2.6, D); side(-2.6, 1.9, R); side(1.9, H, B); P.quad([-W * k, -H, -L * k], [W * k, -H, -L * k], [W * k, -H, L * k], [-W * k, -H, L * k], I); P.quad([-W, H - 1.8, -L], [W, H - 1.8, -L], [W, H - 1.8, L], [-W, H - 1.8, L], I);
  for (const s of [-1, 1]) { P.box(s * W - 0.7, s * W + 0.7, H - 0.6, H + 0.6, -L - 0.7, L + 0.7, I); P.box(-W - 0.7, W + 0.7, H - 0.6, H + 0.6, s * L - 0.7, s * L + 0.7, I); for (const z of [-7, 0, 7]) P.box(s * W * 0.93 - 0.5, s * W * 0.93 + 0.7, -H, H, z - 0.6, z + 0.6, B); P.quad([s * W, H, -L * 0.8], [s * W, H, -L * 0.8 + 1.4], [s * 0.9, 12.4, 0.8], [s * 0.9, 12.4, -0.8], I); P.quad([s * W, H, L * 0.8], [s * W, H, L * 0.8 - 1.4], [s * 0.9, 12.4, -0.8], [s * 0.9, 12.4, 0.8], I); }
  for (const x of [-4.2, 0, 4.2]) { for (let j = 0; j < 8; j++) { const a = j / 8 * 6.283, b = (j + 1) / 8 * 6.283, p = (t, z, r) => [x + Math.cos(t) * r, H + 0.6 + Math.sin(t) * r, z]; P.quad(p(a, 9, 1.9), p(b, 9, 1.9), p(b, -5, 1.9), p(a, -5, 1.9), S); P.quad(p(a, -5, 1.9), p(b, -5, 1.9), p(b, -11, 0.2), p(a, -11, 0.2), N); } }
  P.box(-2.2, 2.2, 11.6, 14.2, -4, 4, I); P.box(-1.2, 1.2, -H - 2.4, -H, -1.2, 1.2, I); return P.done();
}
// the ropes, as thick as they have to be to be seen from two kilometres: metres from the middle of the line
function ropeShape(R, mid) { const P = painted(), K = [0.035, 0.035, 0.038], a = {}, b = {}; for (const side of [0, 1]) for (let s = 0; s + 60 <= R.length + 59; s += 60) { R.at(s, a, side); R.at(Math.min(R.length, s + 60), b, side); const nx = -a.dz * 1.05, nz = a.dx * 1.05, A = (q, u, v) => [q.x - mid.x + nx * u, q.y - mid.y + v * 1.05, q.z - mid.z + nz * u]; P.quad(A(a, -1, 0), A(b, -1, 0), A(b, 0, 1), A(a, 0, 1), K); P.quad(A(a, 0, 1), A(b, 0, 1), A(b, 1, 0), A(a, 1, 0), K); P.quad(A(a, 1, 0), A(b, 1, 0), A(b, 0, -1), A(a, 0, -1), K); P.quad(A(a, 0, -1), A(b, 0, -1), A(b, -1, 0), A(a, -1, 0), K); } return P.done(); }
let things = null;
function made() { if (things || !scene()?.add) return things; const mat = paint({ side: THREE.DoubleSide }), own = (geo, n, name) => { const m = new THREE.InstancedMesh(geo, mat, n); m.name = name; m.frustumCulled = false; m.visible = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene().add(m); return m; }; return things = { shell: own(shellShape(), 1, 'the long shell'), hangers: own(hangerShape(), 2, 'its hangers'), bunkers: own(bunkerShape(), 3, 'guns under concrete'), huts: own(hutShape(), 2, 'ropemen\'s huts'), buckets: own(bucketShape(), 40, 'great buckets'), rope: own(new THREE.BufferGeometry(), 1, 'the great rope') }; }
const put = (m, i, x, y, z, rx, ry, rz, k = 1) => { m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.setScalar(k))); };

// 48. J: its class
export function ropeLook(J) {
  const T = made(); if (!T) return null; const at = {}, R0 = J.R, mid = { x: -6200, y: 1600, z: 2000 }; let hung = 0; T.rope.geometry.dispose(); T.rope.geometry = ropeShape(R0, mid); const _t = new THREE.Vector3();
  return {
    step() {
      const R = J.R; J.world(mid.x, mid.z, mid.y - (R.torn >= 0 ? Math.min(900, 4.9 * R.tornFor * R.tornFor) : 0), _t); T.rope.count = 1; T.rope.visible = !(R.torn >= 0 && R.tornFor > 9); put(T.rope, 0, _t.x, _t.y, _t.z, 0, 0, 0); T.rope.instanceMatrix.needsUpdate = true;
      let m = 0; for (const b of R.buckets) { if (!b.on) continue; J.world(b.x, b.z, b.y, _t); if (_t.distanceToSquared(J.C.player.pos) > 49e6) continue; put(T.buckets, m++, _t.x, _t.y, _t.z, b.tip || 0, b.h, b.roll || 0); } T.buckets.count = m; T.buckets.visible = m > 0; T.buckets.instanceMatrix.needsUpdate = true;
      let n = 0; for (const r of J.bunkers) { const e = r.e; r.h1 ??= Math.atan2(-(0.45), -(0.9)); if (r.dead && !r.gone1) r.gone1 = true; put(T.bunkers, n++, e.pos.x, e.pos.y - 5 - (r.gone1 ? 9 : 0), e.pos.z, r.gone1 ? 0.12 : 0, r.h1, r.gone1 ? 0.17 : 0, 1.55); } T.bunkers.count = n; T.bunkers.visible = n > 0; T.bunkers.instanceMatrix.needsUpdate = true;
      n = 0; for (const h of J.huts) if (!h.dead) put(T.huts, n++, h.p.x, h.p.y + 1, h.p.z, 0, 0.6, 0, 1.8); T.huts.count = n; T.huts.visible = n > 0; T.huts.instanceMatrix.needsUpdate = true;
      if (!J.long && T.shell.visible) T.shell.visible = T.hangers.visible = false;
    },
    // L: { x, y, z (the rope over its middle, or once it falls its own middle), h, tip (how far its nose has gone down), front, fall }
    shell(L) {
      const f = L.fall; T.shell.count = 1; T.shell.visible = true; const q = J.world(f ? f.x : L.x, f ? f.z : L.z, f ? f.y : L.y - 14, at.p ??= new THREE.Vector3()), t = L.tip; let y = q.y, x = q.x, z = q.z; const fx = -Math.sin(L.h), fz = -Math.cos(L.h);
      if (!f && !L.front) { const back = 9 - 9 * Math.cos(t); x -= fx * back; z -= fz * back; y -= 9 * Math.sin(t); }          // (it swings about the grip that still holds)
      put(T.shell, 0, x, y, z, -t, L.h, 0); T.shell.instanceMatrix.needsUpdate = true; hung = 0; if (!f) for (const e of L.front ? [-9, 9] : [-9]) put(T.hangers, hung++, q.x + fx * e, q.y + 14, q.z + fz * e, 0, L.h, 0); T.hangers.count = hung; T.hangers.visible = hung > 0; T.hangers.instanceMatrix.needsUpdate = true;
    },
    remove() { for (const m of Object.values(T)) { m.visible = false; m.count = 0; } },
  };
}

// ---- 44: the cranes that hang in the vault of the Bore, and the gate that comes down at its mouth. In there only the lamps are light: their own colours are the light on them (no sun), and go down with the lamps
function craneShape(last) {
  const P = painted(), k = last ? 1.35 : 1, D = [0.05, 0.043, 0.036], M = [0.20, 0.145, 0.085], Y = [0.55, 0.34, 0.07], R = [0.34, 0.06, 0.03], F = last ? R : Y;
  for (const z of [-7, 7]) { P.box(-52, 52, 1.5 * k, 6 * k, z - 1.4, z + 1.4, F, D); for (let x = -48; x <= 48; x += 8) P.quad([x, 1.5, z * 1.21], [x + 1.6, 1.5, z * 1.21], [x + 9.6, 6 * k, z * 1.21], [x + 8, 6 * k, z * 1.21], M); }          // (two girders across the vault, bars on their sides)
  for (const x of [-52, 52]) P.box(x - 3, x + 3, -1, 7.5 * k, -10, 10, M, D); P.box(-9, 9, -2.5, 3, -9, 9, M, D); P.box(-13, -7, -7, -1, -4, 4, F, D); P.box(-12.5, -7.5, -5.5, -2.6, -4.1, -3.9, [2.2, 1.5, 0.7]); P.box(-12.5, -7.5, -5.5, -2.6, 3.9, 4.1, [2.2, 1.5, 0.7]);          // (the trolley, and the cabin with its lamp on)
  for (const x of [-3, -1, 1, 3]) P.box(x - 0.25, x + 0.25, -26 * k, -2.5, -0.25, 0.25, D); P.box(-4.5, 4.5, -31 * k, -25 * k, -2.2, 2.2, F, D); P.box(-1.2, 1.2, -36 * k, -31 * k, -1.2, 1.2, D); return P.done();
}
function gateShape() {
  const P = painted(), C = [0.055, 0.056, 0.058], B = [0.095, 0.092, 0.086], Y = [0.42, 0.29, 0.03], K = [0.02, 0.02, 0.02]; P.box(-76, 76, 0, 134, -2.5, 2.5, C); for (let y = 12; y < 134; y += 20) for (const s of [-1, 1]) P.box(-76, 76, y, y + 3, s * 2.5 - 1.1, s * 2.5 + 1.1, B); for (let x = -68; x <= 68; x += 17) for (const s of [-1, 1]) P.box(x - 0.9, x + 0.9, 0, 134, s * 2.5 - 1.3, s * 2.5 + 1.3, B);
  for (const s of [-1, 1]) for (let i = 0; i < 19; i++) { const x = -76 + i * 8, z = s * 4; P.quad([x, 0, z], [x + 8, 0, z], [x + 12, 7, z], [x + 4, 7, z], i % 2 ? K : Y); } return P.done();
}
let inside = null;
export function tunnelLook(J) {
  if (!scene()?.add) return null; if (!inside) { const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), own = (geo, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.visible = false; m.frustumCulled = false; scene().add(m); return m; }; inside = { mat, cranes: [own(craneShape(false), 'a crane'), own(craneShape(false), 'a crane'), own(craneShape(true), 'the last crane')], gate: own(gateShape(), 'the gate') }; }
  const T = inside, A = {}, set = (m, s, side, up, roll = 0) => { const p = LINE.place(s, side, up, A); J.world(p.x, p.z, p.y, m.position); m.rotation.set(0, p.heading, roll, 'YXZ'); };
  return {
    step() {
      const lit = J.thing('line')?.bore?.lit ?? 1, dark = J.phase === 4 && !J.fell; T.mat.color.setScalar(0.12 + (dark ? 0.16 : 0.88) * lit);
      T.cranes.forEach((m, i) => { const c = J.cranes.find(c => c.i === i); m.visible = !!c && bore.inside && Math.abs(bore.s - c.s) < 1700; if (m.visible) set(m, c.s, 0, Math.max(5, c.up1 - (c.fall || 0)), c.fall ? 0.16 * Math.min(1, c.fall / 50) * (i % 2 ? 1 : -1) : c.last && J.half ? 0.13 : 0); });
      const g = J.gateOn || J.phase > 6; T.gate.visible = g && !!J.mouth; if (T.gate.visible) set(T.gate, J.mouth.s - J.mouth.way * 9, 0, Math.max(0, J.open) - 1);
    },
    remove() { for (const m of [...T.cranes, T.gate]) m.visible = false; },
  };
}
