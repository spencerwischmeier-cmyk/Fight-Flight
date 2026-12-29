// The great foes, the ships, the trains and the aircraft as the briefing's table shows them (src/briefing-figures.js): their real models, put together as they stand in the game, what nobody can see
// of them left out, how much light reaches each corner and their sharp edges worked out once; packed into art/holo-<name>-<stamp>.bin and named in src/briefing-figure-files.js.
//   node tools/holobake.node.mjs [names, all without them]      after a change of any of those models
import * as THREE from 'three'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import crypto from 'node:crypto';
const root = path.resolve(import.meta.dirname, '..'), src = f => import(path.join(root, 'src', f));
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)), I = M(), FLIP = new THREE.Matrix4().makeScale(-1, 1, 1);
const named = (P, names) => P.flatMap(p => (names[p.kind] ? [[names[p.kind], p.at]] : []));

// ---- each as a list of [shape, where (one matrix or several)], its weak places [[name, [x, y, z]], ...] in its own metres, and how fine it is to be
const F = await src('fortress-shape.js');
const guns = (P, at, big = 1) => [[P.house, at.map(([p, h]) => M(...p.at, 0, h, p.up < 0 ? Math.PI : 0, big))], [P.barrels, at.map(([p, h]) => M(p.at[0], p.at[1] + (p.up < 0 ? -1.2 : 1.2), p.at[2], 0.3, h, p.up < 0 ? Math.PI : 0, big))]];
const GREAT = {
  async nightwharf() {
    const P = { house: F.buildFortressPiece('house'), barrels: F.buildFortressPiece('barrels') }, T = F.PARTS.filter(p => p.kind === 'turret'), r = F.PARTS.find(p => p.kind === 'radar'), c = F.PARTS.find(p => p.kind === 'core'), leaf = F.buildFortressPiece('leaf');
    return { list: [[F.buildFortressHull(0, false), I], [F.buildFortressHull(1, false), I], ...guns(P, T.map((p, i) => [p, [0, Math.PI, 0.5, -0.5, 0.2, 2.9][i]])), [F.buildFortressPiece('dish'), M(...r.at, 0, 0.5)], [leaf, [M(-6.2, c.at[1] + 0.45, c.at[2]), M(6.2, c.at[1] + 0.45, c.at[2], 0, Math.PI)]]],
      weak: named(F.PARTS, { turret: 'Guns', launcher: 'Launchers', radar: 'Radar', engine: 'Engines' }), most: 26000 };
  },
  async longnight() {
    const A = await src('airship-shape.js'), L = await src('airship-look.js'), g = L.buildAirshipPreview({}), list = []; g.updateMatrixWorld(true); g.traverse(m => { if (m.isMesh) list.push([m.geometry, m.matrixWorld.clone()]); });
    return { list, weak: named(A.PARTS, { turret: 'Guns', launcher: 'Launchers', radar: 'Radar', engine: 'Engines' }) };
  },
  async ironwake() {
    const C = await src('cruiser-shape.js'), P = { house: C.buildCruiserPiece('house'), barrels: C.buildCruiserPiece('barrels') }, T = C.PARTS.filter(p => p.kind === 'turret'), r = C.PARTS.find(p => p.kind === 'radar'), c = C.PARTS.at(-1);
    return { list: [[C.buildCruiserHull(false), I], ...guns(P, T.map((p, i) => [p, [0.25, -0.2, Math.PI][i]])), [C.buildCruiserPiece('dish'), M(...r.at, 0, 0.6)], [C.buildCruiserPiece('leaf'), [M(-6, c.at[1] + 0.1, c.at[2]), M(6, c.at[1] + 0.1, c.at[2], 0, Math.PI)]]],
      weak: named(C.PARTS, { turret: 'Turrets', launcher: 'Launchers', radar: 'Her radar', engine: 'Engines' }) };
  },
  async hollowtide() {
    const S = await src('submarine-shape.js'), E = await src('enemy-shapes.js'), G = S.PARTS.filter(p => p.kind === 'turret'), W = S.WELL, list = [[S.buildSubHull(false), I], [S.buildSubPiece('gun'), G.map((p, i) => M(...p.at, 0.35, i ? Math.PI : 0))]], leaf = S.buildSubPiece('leaf'), at = [], birds = [];
    for (const z of S.WELLS) { for (const side of [-1, 1]) at.push(M(side * W.w, W.top + 0.25, z, 0, side > 0 ? Math.PI : 0, 0).multiply(M(0, 0, 0, 0, 0, 1.95))); birds.push(M(0, 7.2 + Math.sin(0.95) * 6, z + 0.6 + (1 - Math.cos(0.95)) * 5, 0.95)); }
    return { list: [...list, [leaf, at], [E.buildEnemyShape('winged'), birds]], weak: named(S.PARTS, { turret: 'Guns', radar: 'Radar', engine: 'Her screw', door: 'Missile doors' }) };
  },
  async patience() {
    const L = await src('landship-shape.js'), p = L.PARTS, of = k => p.filter(q => q.kind === k), B = k => L.buildLandshipPiece(k), c = p[L.CORE];
    return { list: [[L.buildLandship(false), I], [B('house'), of('turret').map((q, i) => M(...q.at, 0, i > 1 ? Math.PI + (i & 1 ? 0.5 : -0.5) : i ? -0.5 : 0.5))], [B('barrels'), of('turret').map((q, i) => M(q.at[0], q.at[1] + 0.8, q.at[2], 0.3, i > 1 ? Math.PI + (i & 1 ? 0.5 : -0.5) : i ? -0.5 : 0.5))], [B('gun'), M(...L.GUN, 0.16)],
      [B('plate'), of('plate').map(q => M(...q.at, 0, q.side > 0 ? 0 : Math.PI))], [B('crane'), of('crane').map((q, i) => M(...q.at, 0, i ? -0.9 : 0.7))], [B('door'), [-16.5, 16.5].map((x, k) => M(c.at[0] + x, c.at[1] - 0.4, c.at[2], 0, k ? Math.PI : 0))]],
      weak: named(p, { turret: 'Guns', launcher: 'Guns', crane: 'Cranes', plate: 'Plates', engine: 'Engines', core: 'The furnace' }) };
  },
  async ferryman() {
    const { sets } = await import(path.join(root, 'tools/ferryview-sets.mjs')), Y = await src('ferryman-shape.js');
    const list = sets.three().list, man = list.findIndex(([g]) => g.attributes.position.count === Y.buildStoneMan().attributes.position.count); list[man][2] = 'whole';
    return { list, most: 30000, weak: [...named(Y.PARTS, { turret: 'Guns', launcher: 'Launchers', radar: 'Arms', engine: 'Wheels' })] };
  },
  // (his thirteen carriages stand in a bend, as on a mountain: straight he is a line and no more. His gun is up)
  async stairkeeper() {
    const S = await src('keeper-shape.js'), P = Object.fromEntries(['gun', 'jaw', 'gear', 'wing', 'drive', 'rod', 'house', 'barrels', 'arm'].map(k => [k, S.buildKeeperPiece(k)])), R = 235, bend = z => { const a = z / R; return M(R * (1 - Math.cos(a)), 0, R * Math.sin(a), 0, a, 0); };      // (a: where along the bend; its heading goes with it)
    const cars = S.CARS.map(c => bend(c.mid).multiply(M(0, 0, -c.mid))), body = split(S.buildKeeper(false), S.CARS.length), list = body.map((g, i) => [g, cars[i]]), on = (i, m) => cars[i].clone().multiply(m), gun = on(S.carOf(S.GUN[2]), M(...S.GUN, 0.62));
    list.push([P.gun, gun]); for (const s of [0, 1]) list.push([P.jaw, gun.clone().multiply(M(s ? -1.45 : 1.45, -5.5, 0)).multiply(s ? FLIP : I)]);
    for (const c of S.ENGINES) for (const s of [1, -1]) { list.push([P.wing, on(c.i, M(s * 7.4, 15.4, c.mid)).multiply(s < 0 ? FLIP : I)]); for (let i = 0; i < 3; i++) list.push([P.drive, on(c.i, M(s * 13, 4.2, c.mid + (i - 1) * 6.6, 0, s > 0 ? 0 : Math.PI))]); list.push([P.rod, on(c.i, M(s * 14.2, 5.2, c.mid))]); }
    const weak = [], v = new THREE.Vector3(); for (const p of S.PARTS) { const m = cars[p.half]; if (p.kind === 'turret') { list.push([P.house, on(p.half, M(...p.at))], [P.barrels, on(p.half, M(p.at[0], p.at[1] + 1.2, p.at[2], 0.3))]); } if (p.kind === 'radar') list.push([P.arm, on(p.half, M(...p.at))]); const n = { turret: 'Guns', launcher: 'Launchers', radar: 'Signal arms', engine: 'Engines' }[p.kind]; if (n) weak.push([n, v.fromArray(p.at).applyMatrix4(m).toArray()]); }
    weak.push(['The great gun', v.set(0, 0, -S.MUZZLE * 0.55).applyMatrix4(gun).toArray()]); return { list, weak };
  },
  async morrow() { const V = await src('carrier-shape.js'); return { list: [[V.buildCarrierHull(false), I]], weak: [], most: 9000, edges: 3200 }; },
};
// (the train's body in one piece: `aCar` says whose each corner is)
function split(g, n) { const A = g.attributes, c = A.aCar, out = []; g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position.array, C = g.attributes.aCar, k = C.itemSize; void c; for (let i = 0; i < n; i++) out.push([]); for (let t = 0; t < P.length / 3; t += 3) { const i = Math.min(n - 1, Math.max(0, Math.round(C.array[t * k]))); for (let j = 0; j < 9; j++) out[i].push(P[t * 3 + j]); } return out.map(a => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3))); }

// what flies, swims and rolls by the way: small on the table, and thin
const E = await src('enemy-shapes.js'), rotor = (k, l) => { const R = E.ROTORS[k]; if (!R) return l; const blade = new THREE.BoxGeometry(1, 0.05, 1); return [...l, [blade, R.flatMap(([x, y, z, r]) => [0.35, 0.35 + Math.PI / 2].map(a => M(x, y, z, 0, a, 0.03, [r * 2, 1.6, r * 0.075])))]]; };      // (blades that stand: turning they are a haze, and here a red plate)
const enemy = (k, most) => async () => ({ list: rotor(k, [[E.buildEnemyShape(k), I]]), most, edges: 260, weak: [] });
const SMALL = { fighter: enemy('fighter', 900), ace: enemy('ace', 1000), drone: enemy('drone', 420), heavy: enemy('heavy', 1000), jammer: enemy('jammer', 900), gunship: enemy('gunship', 1200), transport: enemy('transport', 1100), winged: enemy('winged', 420), heli: enemy('heli', 900), lifter: enemy('lifter', 900), skimmer: enemy('skimmer', 1500),
  async escort() { const H = await src('ships-shape.js'); return { list: [[H.escortShape(false), I]], most: 1300, edges: 420, weak: [] }; },
  async cargo() { const H = await src('ships-shape.js'); return { list: [[H.cargoShape(), I]], most: 1500, edges: 420, weak: [] }; },
  async tamarisk() { const T = await src('tamarisk-shape.js'); return { list: [[T.buildTamarisk(), I]], most: 800, edges: 220, weak: [] }; },
  async lorry() { const R = await src('rides-shape.js'); return { list: [[R.buildRide('lorry'), I]], most: 700, edges: 220, weak: [] }; },
  async train() { const at = [], g = await inside('train-look.js', 'shapeOf'), { CARS, GAP } = await src('train.js'), { builder } = await src('base.js').then(m => m.builder ? m : src('town-mesh.js')); g.builder = builder; let z = 0; for (const k of ['loco', 'tender', 'ammo', 'ammo', 'gun', 'ammo', 'ammo', 'van']) { const l = CARS[k].long; at.push([soup(g(k)), M(0, 0, z + l / 2)]); z += l + GAP; } return { list: at, most: 3000, edges: 900, weak: [] }; },
  async coaches() { const at = [], g = await inside('train-look.js', 'shapeOf'), { CARS, GAP } = await src('train.js'), { builder } = await src('base.js').then(m => m.builder ? m : src('town-mesh.js')); g.builder = builder; let z = 0; for (const k of ['loco', 'tender', 'coach', 'coach', 'coach', 'coach', 'coach']) { const l = CARS[k].long; at.push([soup(g(k)), M(0, 0, z + l / 2)]); z += l + GAP; } return { list: at, most: 3000, edges: 900, weak: [] }; },
};
for (const k of ['gun', 'missile', 'radar', 'fuel']) SMALL[`site-${k}`] = async () => { const S = await src('sites.js'), g = S.buildSitePreview(k), list = []; g.updateMatrixWorld(true); g.traverse(m => { if (m.isMesh) for (let i = 0; i < (m.isInstancedMesh ? m.count : 1); i++) { const w = m.matrixWorld.clone(); if (m.isInstancedMesh) { const q = new THREE.Matrix4(); m.getMatrixAt(i, q); w.multiply(q); } list.push([m.geometry, w]); } }); return { list, most: 1100, edges: 420, weak: [], ground: -0.4 }; };
for (const k of ['barge', 'fisher', 'tug', 'gunboat', 'longboat']) SMALL[k] = async () => { const f = await inside('delta-boats.js', 'shapeOf'), { builder } = await src('base.js').then(m => m.builder ? m : src('town-mesh.js')), it = f({ THREE, builder }, k); let r; do r = it.next(); while (!r.done); return { list: [[soup(r.value.T, r.value.part, p => p < 1.5 || (p > 4.5 && p < 5.5)), M(0, 0, 0, 0, Math.PI / 2)]], most: 900, edges: 260, weak: [] }; };
// (a function a file keeps to itself: the file is read, given a door, and read in from beside itself)
async function inside(file, name) { const at = path.join(root, 'src', `.bake-${process.pid}-${file}`); fs.writeFileSync(at, `${fs.readFileSync(path.join(root, 'src', file), 'utf8')}\nexport { ${name} as __it };\n`); try { return (await import(at)).__it; } finally { fs.unlinkSync(at); } }
function soup(T, part, keep) { const P = T.B?.pos ?? T.pos, I_ = T.B?.idx ?? T.B?.index ?? T.idx, a = []; if (I_?.length) for (const i of I_) a.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); else for (let i = 0; i < P.length / 3; i += 3) { if (part && !keep(part[i] ?? 0)) continue; for (let j = 0; j < 9; j++) a.push(P[i * 3 + j]); } return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }

// ---- the hangar's aircraft: his own, and the rivals'
const { JET_IDS } = await src('airframes.js'), JETS = Object.fromEntries(JET_IDS.map(id => [`jet-${id}`, async () => {
  const { buildAircraft, carried, cruisePose, wantShape } = await src('aircraft/index.js'); await wantShape(id); const { middle } = await src('friend-shape.js'), g = middle(buildAircraft(id, { plain: true }), 1500); let r; do r = g.next(); while (!r.done); void carried; void cruisePose; return { list: [[r.value, I]], most: 1500, edges: 420, weak: [] }; }]));

// (the rivals' own, large, and the enemy's kinds as large as that: for the one that is spoken of)
const { DUELS } = await src('mission-rivals.js'), big = id => async () => { const { buildAircraft, wantShape } = await src('aircraft/index.js'); await wantShape(id); const { middle } = await src('friend-shape.js'), g = middle(buildAircraft(id, { plain: true }), 9000); let r; do r = g.next(); while (!r.done); return { list: [[r.value, I]], most: 9000, edges: 3000, weak: [] }; };
const LARGE = { ...Object.fromEntries(DUELS.map(d => [`rival-${d.rival.aircraft}`, big(d.rival.aircraft)])), ...Object.fromEntries(['fighter', 'ace', 'drone', 'heavy', 'gunship', 'transport', 'heli', 'skimmer', 'winged'].map(k => [`big-${k}`, async () => ({ list: rotor(k, [[E.buildEnemyShape(k), I]]), most: 9000, edges: 1600, weak: [] })])),
  async 'big-cargo'() { const H = await src('ships-shape.js'); return { list: [[H.cargoShape(), I]], edges: 1900, weak: [] }; }, async 'big-escort'() { const H = await src('ships-shape.js'); return { list: [[H.escortShape(false), I]], edges: 1500, weak: [] }; } };

// ---- the work: one skin, out of sight away, thinned, light, edges
const { thin } = await src('friend-shape.js');
function gather(list, marks = []) {
  const P = [], v = new THREE.Vector3(); let lost = 0;
  for (const [g0, at, how] of list) { const g = g0.index ? g0.toNonIndexed() : g0, A = g.attributes.position, n = g.index ? 0 : A.count - A.count % 3; for (const m of Array.isArray(at) ? at : [at]) { const f = m.determinant() < 0; for (let t = 0; t < n; t += 3) { const q = [0, 1, 2].map(k => v.fromBufferAttribute(A, t + k).applyMatrix4(m).toArray()); if (f) q.reverse(); if (q.flat().some(x => !Number.isFinite(x))) { lost++; continue; } P.push(...q[0], ...q[1], ...q[2]); marks.push(how === 'whole' ? 1 : 0); } } }
  if (lost) console.log('  not numbers:', lost); return P;
}
// (nose along +x, one unit long, its middle at nought)
function level(P) { let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) { const x = -P[i + 2], y = P[i + 1], z = P[i]; P[i] = x; P[i + 1] = y; P[i + 2] = z; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); } } const s = 1 / (hi[0] - lo[0]), c = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; for (let i = 0; i < P.length; i++) P[i] = (P[i] - c[i % 3]) * s; return { s, c, high: (hi[1] - lo[1]) * s, wide: (hi[2] - lo[2]) * s }; }
function weld(P, step) { const at = new Map(), pos = [], tri = []; for (let i = 0; i < P.length; i += 9) { const t = [0, 3, 6].map(k => { const a = [0, 1, 2].map(j => Math.round(P[i + k + j] / step)), key = a.join(); let id = at.get(key); if (id === undefined) { at.set(key, id = pos.length / 3); pos.push(P[i + k], P[i + k + 1], P[i + k + 2]); } return id; }); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) tri.push(...t); }
  const seen = new Set(), out = []; for (let i = 0; i < tri.length; i += 3) { const k = [tri[i], tri[i + 1], tri[i + 2]].sort((a, b) => a - b).join(); if (seen.has(k)) continue; seen.add(k); out.push(tri[i], tri[i + 1], tri[i + 2]); } return { pos, tri: out }; }
// How much of the sky each point sees, from so many sides: the whole of it drawn from each, near and far. Points a little off the skin along `nor`. Both sides of a skin count as skin.
function light(pos, tri, pts, nor, { N = 460, sides = 150 } = {}) {
  const n = pts.length / 3, got = new Float32Array(n), all = new Float32Array(n), seen = new Uint8Array(n), Z = new Float32Array(N * N), R = 0.72, q = new Float32Array(pos.length), up = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let cy = 0; for (let i = 1; i < pos.length; i += 3) cy = Math.max(cy, pos[i]); cy /= 2;
  for (let s = 0; s < sides; s++) {
    const y = 1 - 2 * (s + 0.5) / sides, r = Math.sqrt(1 - y * y), t = s * 2.39996; up.set(Math.cos(t) * r, y, Math.sin(t) * r); a.set(Math.abs(up.y) > 0.9 ? 1 : 0, Math.abs(up.y) > 0.9 ? 0 : 1, 0).cross(up).normalize(); b.crossVectors(up, a); Z.fill(-9); const k = N / 2 / R;
    for (let i = 0; i < pos.length; i += 3) { const x = pos[i], Y = pos[i + 1] - cy, z = pos[i + 2]; q[i] = (x * a.x + Y * a.y + z * a.z) * k + N / 2; q[i + 1] = (x * b.x + Y * b.y + z * b.z) * k + N / 2; q[i + 2] = x * up.x + Y * up.y + z * up.z; }
    for (let i = 0; i < tri.length; i += 3) { const A = tri[i] * 3, B = tri[i + 1] * 3, C = tri[i + 2] * 3, ax = q[A], ay = q[A + 1], bx = q[B], by = q[B + 1], cx = q[C], c_ = q[C + 1], D = (bx - ax) * (c_ - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-9) continue; const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(N - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, c_) - 0.5)), y1 = Math.min(N - 1, Math.floor(Math.max(ay, by, c_) - 0.5));
      for (let j = y0; j <= y1; j++) for (let o = x0; o <= x1; o++) { const X = o + 0.5, Y = j + 0.5, u = ((bx - X) * (c_ - Y) - (cx - X) * (by - Y)) / D, v = ((cx - X) * (ay - Y) - (ax - X) * (c_ - Y)) / D, w = 1 - u - v; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue; const z = u * q[A + 2] + v * q[B + 2] + w * q[C + 2]; if (z > Z[j * N + o]) Z[j * N + o] = z; } }
    for (let i = 0; i < n; i++) { const d = nor[i * 3] * up.x + nor[i * 3 + 1] * up.y + nor[i * 3 + 2] * up.z; if (d <= 0.02) continue; const e = 0.0022, x = pts[i * 3] + nor[i * 3] * e, Y = pts[i * 3 + 1] + nor[i * 3 + 1] * e - cy, z = pts[i * 3 + 2] + nor[i * 3 + 2] * e, X = Math.floor((x * a.x + Y * a.y + z * a.z) * k + N / 2), J = Math.floor((x * b.x + Y * b.y + z * b.z) * k + N / 2); all[i] += d; if (X < 0 || J < 0 || X >= N || J >= N || Z[J * N + X] < x * up.x + Y * up.y + z * up.z + 0.0016) { got[i] += d; seen[i] = 1; } }
  }
  const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = all[i] ? got[i] / all[i] : 0; return { ao: o, seen };
}
const faceN = (pos, tri) => { const N = new Float32Array(tri.length), A = new Float32Array(tri.length / 3); for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i] * 3, tri[i + 1] * 3, tri[i + 2] * 3], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1e-12; N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; A[i / 3] = l / 2; } return { N, A }; };
// what is never seen from anywhere goes: the middle of a face and three points in it, both sides
function hidden(pos, tri) { const { N } = faceN(pos, tri), pts = [], nor = [], n = tri.length / 3; for (const s of [1, -1]) for (const w of [[1 / 3, 1 / 3], [0.7, 0.15], [0.15, 0.7], [0.15, 0.15]]) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pts.push(pos[tri[i * 3] * 3 + k] * (1 - w[0] - w[1]) + pos[tri[i * 3 + 1] * 3 + k] * w[0] + pos[tri[i * 3 + 2] * 3 + k] * w[1]); nor.push(N[i * 3 + k] * s); } const { ao } = light(pos, tri, pts, nor, { N: 640, sides: 110 }), out = []; for (let i = 0; i < n; i++) { let f = 0, b = 0; for (let k = 0; k < 4; k++) { f = Math.max(f, ao[i + n * k]); b = Math.max(b, ao[i + n * (k + 4)]); } if (Math.max(f, b) > 0.012) { if (b > f + 0.05 && f < 0.012) out.push(tri[i * 3], tri[i * 3 + 2], tri[i * 3 + 1]); else out.push(tri[i * 3], tri[i * 3 + 1], tri[i * 3 + 2]); } } return out; }

function make({ list, weak = [], most = 24000, edges = 9000, ground = null }) {
  const marks = []; let P = gather(list, marks); if (ground != null) { const Q = []; for (let t = 0; t < P.length; t += 9) if (Math.max(P[t + 1], P[t + 4], P[t + 7]) > ground + 0.05) for (let k = 0; k < 9; k++) Q.push(k % 3 === 1 ? Math.max(P[t + k], ground) : P[t + k]); P = Q; } const at = level(P), all = P.length / 9; let { pos, tri } = weld(P, 4e-5); const met = tri.length / 3; tri = hidden(pos, tri); const kept = tri.length / 3, spare = new Set(); if (marks.includes(1)) { const W = weld(P.filter((_, i) => marks[Math.floor(i / 9)]), 4e-5).pos, K = new Set(); for (let i = 0; i < W.length; i += 3) K.add(`${Math.round(W[i] * 25000)},${Math.round(W[i + 1] * 25000)},${Math.round(W[i + 2] * 25000)}`); for (let t = 0; t < tri.length; t += 3) if ([0, 1, 2].every(k => { const v = tri[t + k] * 3; return K.has(`${Math.round(pos[v] * 25000)},${Math.round(pos[v + 1] * 25000)},${Math.round(pos[v + 2] * 25000)}`); })) spare.add(t / 3); }
  if (kept > most) { const own = [], rest = []; for (let t = 0; t < tri.length; t++) (spare.has(Math.floor(t / 3)) ? own : rest).push(pos[tri[t] * 3], pos[tri[t] * 3 + 1], pos[tri[t] * 3 + 2]); const w = weld(rest, 6e-4), g = thin(Float64Array.from(w.pos, v => v * 20), w.tri, new Array(w.tri.length / 3).fill(0), Math.max(400, most - own.length / 9)); let r; do r = g.next(); while (!r.done); const Q = own; for (const i of r.value.tri) for (let k = 0; k < 3; k++) Q.push(r.value.pos[i * 3 + k] / 20); ({ pos, tri } = weld(Q, 4e-5)); }
  // corners: a normal for each group of faces that meet there without an edge between them
  const { N, A } = faceN(pos, tri), n = tri.length / 3, round = Array.from({ length: pos.length / 3 }, () => []); for (let i = 0; i < n * 3; i++) round[tri[i]].push(i); const SOFT = Math.cos(33 * Math.PI / 180), V = [], NN = [], idx = new Uint32Array(n * 3), own = new Map();
  for (let i = 0; i < n * 3; i++) { const f = (i / 3) | 0; let x = 0, y = 0, z = 0; for (const j of round[tri[i]]) { const g = (j / 3) | 0; if (N[f * 3] * N[g * 3] + N[f * 3 + 1] * N[g * 3 + 1] + N[f * 3 + 2] * N[g * 3 + 2] > SOFT) { x += N[g * 3] * A[g]; y += N[g * 3 + 1] * A[g]; z += N[g * 3 + 2] * A[g]; } } const l = Math.hypot(x, y, z) || 1, q = [x / l, y / l, z / l], key = `${tri[i]},${q.map(v => Math.round(v * 24))}`; let id = own.get(key); if (id === undefined) { own.set(key, id = V.length / 3); V.push(pos[tri[i] * 3], pos[tri[i] * 3 + 1], pos[tri[i] * 3 + 2]); NN.push(...q); } idx[i] = id; }
  const { ao } = light(pos, tri, V, NN);
  // edges: where two faces meet at an angle, or one ends; runs in one line made one; the long ones first
  const E = new Map(); for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) { const a = tri[f * 3 + k], b = tri[f * 3 + (k + 1) % 3], key = a < b ? a * 4194304 + b : b * 4194304 + a, e = E.get(key); if (e) e.f.push(f); else E.set(key, { a: Math.min(a, b), b: Math.max(a, b), f: [f] }); }
  let sharp = [...E.values()].filter(e => e.f.length !== 2 || N[e.f[0] * 3] * N[e.f[1] * 3] + N[e.f[0] * 3 + 1] * N[e.f[1] * 3 + 1] + N[e.f[0] * 3 + 2] * N[e.f[1] * 3 + 2] < 0.88); const dark = new Float32Array(pos.length / 3); for (let i = 0; i < n * 3; i++) dark[tri[i]] = Math.max(dark[tri[i]], ao[idx[i]]); sharp = sharp.filter(e => dark[e.a] + dark[e.b] > 0.16);
  const ends = new Map(), put = (v, e) => { (ends.get(v) ?? ends.set(v, new Set()).get(v)).add(e); }; for (const e of sharp) { put(e.a, e); put(e.b, e); }
  const dir = e => { const x = pos[e.b * 3] - pos[e.a * 3], y = pos[e.b * 3 + 1] - pos[e.a * 3 + 1], z = pos[e.b * 3 + 2] - pos[e.a * 3 + 2], l = Math.hypot(x, y, z) || 1e-9; e.l = l; return [x / l, y / l, z / l]; }; let run = true; const live = new Set(sharp);
  while (run) { run = false; for (const e of live) { if (!live.has(e)) continue; for (const v of [e.a, e.b]) { const d = dir(e); let best = null; for (const o of ends.get(v) ?? []) { if (o === e || !live.has(o)) continue; const c = dir(o); if (Math.abs(d[0] * c[0] + d[1] * c[1] + d[2] * c[2]) > 0.9994) { const far = o.a === v ? o.b : o.a, was = e.a === v ? e.b : e.a; if (far !== was) { best = [o, far, was]; break; } } } if (best) { const [o, far, was] = best; live.delete(o); ends.get(o.a)?.delete(o); ends.get(o.b)?.delete(o); ends.get(v)?.delete(e); e.a = was; e.b = far; put(far, e); dir(e); run = true; } } } }
  let lines = [...live]; for (const e of lines) dir(e); lines = lines.filter(e => e.l > 0.0016).sort((a, b) => b.l - a.l).slice(0, edges);
  const w = weak.map(([name, p]) => [name, [-p[2], p[1], p[0]].map((v, k) => +((v - at.c[k]) * at.s).toFixed(4))]), group = []; for (const [name, p] of w) { let g = group.find(g => g[0] === name); if (!g) group.push(g = [name, []]); g[1].push(p); }
  return { V, NN, ao, idx, lines: lines.flatMap(e => [[...pos.slice(e.a * 3, e.a * 3 + 3), dark[e.a]], [...pos.slice(e.b * 3, e.b * 3 + 3), dark[e.b]]]), meta: { long: +(1 / at.s).toFixed(1), high: +at.high.toFixed(4), foot: +(-at.c[1] * at.s).toFixed(4), wide: +at.wide.toFixed(4), weak: group }, told: `${all} faces, ${met} met, ${kept} seen, ${n} left; ${V.length / 3} corners, ${lines.length} edges of ${sharp.length}` };
}
// Whole numbers of a half unit's 1/32767, each told by how far it is from the one before; high bytes apart from low ones: they pack to a third.
function pack(m) {
  // (corners in the order in which the faces ask for them, so that the numbers of the faces are small steps)
  const n = m.V.length / 3, to = new Int32Array(n).fill(-1), order = []; for (const i of m.idx) if (to[i] < 0) { to[i] = order.length; order.push(i); } const v = order.length, q = Math.round, big = m.V.reduce((a, x) => Math.max(a, Math.abs(x)), m.lines.reduce((a, p) => Math.max(a, Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2])), 0.5)), clamp = x => q(x / big * 32767), S = [];
  const two = a => { let p = 0; const lo = Buffer.alloc(a.length), hi = Buffer.alloc(a.length); a.forEach((x, i) => { let d = ((x - p) << 16) >> 16; p = x; d = d < 0 ? -2 * d - 1 : 2 * d; lo[i] = d & 255; hi[i] = d >> 8; }); S.push(lo, hi); }, one = a => { let p = 0; const b = Buffer.alloc(a.length); a.forEach((x, i) => { b[i] = (x - p) & 255; p = x; }); S.push(b); };
  for (let k = 0; k < 3; k++) two(order.map(i => clamp(m.V[i * 3 + k]))); for (let k = 0; k < 3; k++) one(order.map(i => q(m.NN[i * 3 + k] * 127))); one(order.map(i => q(m.ao[i] * 127)));
  { const a = Array.from(m.idx, i => to[i]); let top = 0; const d = a.map(i => { const r = top - i; if (i === top) top++; return r; }); const lo = Buffer.alloc(d.length), hi = Buffer.alloc(d.length); d.forEach((x, i) => { lo[i] = x & 255; hi[i] = x >> 8; }); S.push(lo, hi); }
  for (let k = 0; k < 3; k++) two(m.lines.map(p => clamp(p[k]))); one(m.lines.map(p => q(p[3] * 127)));
  const head = Buffer.from(JSON.stringify({ v, k: +big.toFixed(6), i: m.idx.length, e: m.lines.length / 2, ...m.meta })), len = Buffer.alloc(4); len.writeUInt32LE(head.length); return Buffer.concat([len, head, ...S]);
}

const LISTED = path.join(root, 'src/briefing-figure-files.js'), had = fs.existsSync(LISTED) ? (await import(LISTED)).FIGURES : {}, ALL = { ...GREAT, ...SMALL, ...JETS, ...LARGE }, ask = process.argv.slice(2).filter(a => !a.startsWith('-')), now = { ...had };
for (const [name, f] of Object.entries(ALL)) {
  if (ask.length && !ask.includes(name)) continue; const t0 = performance.now(); let m; try { m = make(await f()); } catch (e) { console.log(name, 'FAILED', String(e.stack).slice(0, 400)); continue; }
  const z = zlib.deflateRawSync(pack(m), { level: 9 }), file = `art/holo-${name}-${crypto.createHash('sha256').update(z).digest('hex').slice(0, 8)}.bin`; if (now[name] && now[name] !== file) fs.rmSync(path.join(root, now[name]), { force: true }); fs.writeFileSync(path.join(root, file), z); now[name] = file; console.log(name.padEnd(12), `${(z.length / 1024).toFixed(0)} KB`.padStart(7), m.told, `${Math.round(performance.now() - t0)} ms`);
}
fs.writeFileSync(LISTED, `// Written by tools/holobake.node.mjs: the figures of the briefing's table, and where each lies.\nexport const FIGURES = {\n${Object.entries(now).filter(([k]) => ALL[k]).map(([k, v]) => `  '${k}': '${v}',`).join('\n')}\n};\n`);
