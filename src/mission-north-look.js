// What there is to see of the second act's new missions that nothing else needs: the front of ice over the boat pen (src/mission-ice.js), the boats of Candle Bay
// (mission-candle.js), the snow on the edge of the west wall, the rock over the guns and the lorries (mission-cornice.js), and the pack ice with one lane in it
// (mission-icebreaker.js). Ice, snow and rock are drawn in the land's own material, as the icebergs are, so that they are lit and coloured as what they stand on. Each is
// made as its briefing is read and is out of the picture when its mission is over. The shapes are plain numbers (tools/missionnorthtest.node.mjs looks at them).
import * as THREE from 'three';
import { game } from './game.js';
import { withFar } from './effects.js';
import { NORTH } from './north.js';

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(1, 1, 1), W = 65536, wrap = d => d - W * Math.round(d / W);
function dice(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// A sheet of points `n` along and `k` across, every face flat, in the land's own form: position, normal, light, ice. `ice` 0 to 255; `soft`: how far each face is turned to the sky for its light
export function sheet(rows, { ice = 255, lit = 255, open = 225, soft = 0 } = {}) {
  const pos = [], nor = [], shade = [], cold = [], a = new THREE.Vector3(), b = new THREE.Vector3(), tri = (p, q, r) => {
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); a.cross(b).normalize(); if (soft) a.lerp(_p.set(0, 1, 0), soft).normalize();
    for (const v of [p, q, r]) { pos.push(...v); nor.push(a.x, a.y, a.z); shade.push(lit, open); cold.push(ice); } };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) { const p = rows[i][j], q = rows[i][j + 1], r = rows[i + 1][j + 1], s = rows[i + 1][j]; if ((i + j) % 2) { tri(p, r, q); tri(p, s, r); } else { tri(p, s, q); tri(q, s, r); } }
  return { pos, nor, shade, cold };
}
const geometry = (...parts) => {
  const g = new THREE.BufferGeometry(), all = k => parts.flatMap(p => p[k]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(all('pos'), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(all('nor'), 3)); g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(all('shade')), 2, true)); g.setAttribute('aIce', new THREE.BufferAttribute(new Uint8Array(all('cold')), 1, true)); return g;
};
// One slab of the front: 206 m wide, its foot 30 to 38 m over the water, its top ragged at 82 to 98, leaning out, split from top to bottom every twenty metres or so. x along, z toward the water (+), from its own middle.
export function slabShape(seed = 1) {
  const rnd = dice(seed * 77 + 5), N = 15, top = [], rows = [], HALF = 103; let step = 0; for (let i = 0; i <= N; i++) { if (rnd() < 0.55) step = 16 * rnd(); top.push(82 + step); }
  // (round the block as one goes along it: under it from the back, up the front in four steps, over the top to the back)
  for (let i = 0; i <= N; i++) { const x = -HALF + 2 * HALF * i / N, e = i === 0 || i === N ? 8 : 0, h = top[i], foot = 30 + 8 * rnd(), deep = i % 2 ? -7 - 7 * rnd() : 3 * rnd(), j = () => (rnd() - 0.5) * 6 + deep; rows.push([[x, foot + 5, -34], [x, foot, 16 - e + j() * 0.5], [x + j() * 0.6, foot + 0.30 * (h - foot), 27 - e + j()], [x + j() * 0.6, foot + 0.64 * (h - foot), 33 - e + j()], [x, h, 30 - e + j()], [x, h + 5 + 4 * rnd(), 2 + j()], [x, h - 6, -34]]); }
  const end = (r, flip) => { const c = [r[0][0], 55, 0], f = r.map(p => [...p]), out = []; for (let k = 0; k < f.length; k++) out.push(flip ? [f[(k + 1) % f.length], f[k], c, c] : [f[k], f[(k + 1) % f.length], c, c]); return out.map(l => sheet([[l[0], l[1]], [l[2], l[3]]])); };
  return [sheet(rows, { lit: 105, open: 205 }), ...end(rows[0], false), ...end(rows[N], true)];
}
// The lip of snow on the edge of the wall: 190 m along (z), hanging out toward -x. `ground(x, z)`: the wall, metres from its own middle, heights over its middle's.
export function lipShape(ground, seed = 1) {
  const rnd = dice(seed * 131 + 3), N = 12, rows = [];
  for (let i = 0; i <= N; i++) { const u = i / N, z = -95 + 190 * u, k = Math.sin(Math.PI * Math.min(1, Math.max(0, u * 1.06 - 0.03))) ** 0.6, w = 0.75 + 0.5 * rnd(), g = x => ground(x, z); rows.push([[46, g(46) - 2, z], [22, g(22) + 7 * k, z], [2, Math.max(g(2), g(22) - 6) + 13 * k, z], [-15 * k * w, Math.max(g(2), g(22) - 6) + 13 * k, z], [-27 * k * w, Math.max(g(2), g(22) - 6) + 6 * k, z], [-24 * k * w, Math.max(g(2), g(22) - 6) - 3 * k, z], [-6, Math.min(g(-6), g(2)) - 6, z]]); }
  return sheet(rows, { ice: 0, open: 255, soft: 0.45 });
}
// The rock over a battery: an outcrop 84 m long that stands out of the snow, hollow on the side of the road, with the guns in under its lip
export function roofShape(seed = 1) {
  const rnd = dice(seed * 57 + 9), N = 9, rows = []; for (let i = 0; i <= N; i++) { const z = -42 + 84 * i / N, k = Math.sin(Math.PI * i / N) ** 0.45, j = () => (rnd() - 0.5) * 7 * k, y = h => -8 + (h + 8) * k; rows.push([[86, -10, z], [66 + j(), y(20) + j(), z], [36 + j(), y(37) + j(), z], [6 + j(), y(33) + j(), z], [-19 * k + j(), y(27) + j() * 0.6, z], [-24 * k + j() * 0.5, y(18) + j() * 0.3, z], [-3, y(15), z], [20, y(13), z], [24, -8, z]]); }
  return sheet(rows, { ice: 0, open: 150, lit: 235 });
}

// ---- plain painted things: boats, lorries, the bow of the boat in the ice. Colours in their corners.
const painted = () => { const pos = [], col = [], tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(...k); }, quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
  return { tri, quad, box(x0, x1, y0, y1, z0, z1, k, top = k) { quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], k); quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], k); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], k); quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], k); quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top); },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; } }; };
// A fishing boat, 17 m, nose toward -z
export function boatShape() {
  const P = painted(), HULL = [0.05, 0.12, 0.2], RED = [0.3, 0.05, 0.03], DECK = [0.23, 0.17, 0.11], WHITE = [0.6, 0.6, 0.57], DARK = [0.03, 0.035, 0.04], WARM = [2.6, 1.7, 0.7];
  const R = [[-8.6, 0.1, 3.2], [-6.4, 1.7, 2.5], [-2, 2.4, 1.9], [4, 2.4, 1.8], [8.2, 1.9, 2.1]].map(([z, w, h]) => [[-w, h, z], [-w * 0.86, 0.5, z], [-w * 0.5, -1, z], [w * 0.5, -1, z], [w * 0.86, 0.5, z], [w, h, z]]);
  for (let i = 0; i + 1 < R.length; i++) { const A = R[i], B = R[i + 1]; for (let j = 0; j < 5; j++) P.quad(A[j], B[j], B[j + 1], A[j + 1], j === 0 || j === 4 ? HULL : RED); P.quad(A[5], B[5], B[0], A[0], DECK); } { const E = R[4]; P.quad(E[0], E[1], E[4], E[5], HULL); P.quad(E[1], E[2], E[3], E[4], RED); }
  P.box(-1.5, 1.5, 1.7, 4.4, 1.2, 5.2, WHITE, DARK); P.box(-1.3, 1.3, 3.1, 4, 1.1, 1.2, WARM); P.box(-0.1, 0.1, 1.8, 8.4, -1.6, -1.4, DARK); P.box(-0.08, 0.08, 4.4, 8.6, 5.2, 5.4, DARK); P.box(-0.25, 0.25, 8.2, 8.8, 5.05, 5.55, WARM); P.box(-1.4, 1.4, 1.8, 2.5, -4.4, -2.4, [0.32, 0.17, 0.05]); return P.done();
}
// A lorry under canvas, 9 m, nose toward -z; its shadow lies under it
export function lorryShape() {
  const P = painted(), CAB = [0.36, 0.09, 0.05], CANVAS = [0.30, 0.27, 0.19], DARK = [0.03, 0.03, 0.035], LAMP = [2.4, 2.1, 1.5], SNOW = [0.75, 0.79, 0.85];
  P.quad([-2.4, 0.12, 5.6], [2.4, 0.12, 5.6], [2.4, 0.12, -5.2], [-2.4, 0.12, -5.2], [0.10, 0.12, 0.16]); P.box(-1.2, 1.2, 0.8, 1.2, -4.6, 5, DARK); P.box(-1.25, 1.25, 1, 2.0, -4.6, -3.1, CAB, CAB); P.box(-1.25, 1.25, 1, 3.1, -3.1, -1.4, CAB, SNOW); P.box(-1.1, 1.1, 2.1, 2.9, -3.16, -3.1, DARK); for (const x of [-0.95, 0.6]) P.box(x, x + 0.35, 1.3, 1.65, -4.68, -4.6, LAMP);
  const A = [[-1.35, 1.2], [-1.35, 2.7], [-0.8, 3.5], [0.8, 3.5], [1.35, 2.7], [1.35, 1.2]]; for (let i = 0; i < 5; i++) { const [x, y] = A[i], [u, v] = A[i + 1]; P.quad([x, y, -1.1], [x, y, 5], [u, v, 5], [u, v, -1.1], i === 2 ? SNOW : CANVAS); } for (const [z, f] of [[5, 1], [-1.1, -1]]) for (let i = 1; i + 1 < 6; i++) { const a = [...A[0], z], b = [...A[i], z], c = [...A[i + 1], z]; f > 0 ? P.tri(a, c, b, DARK) : P.tri(a, b, c, CANVAS); }
  for (const z of [-3.6, 1.8, 3.4]) for (const x of [-1.3, 1]) P.box(x, x + 0.3, 0, 1.05, z - 0.52, z + 0.52, DARK); return P.done();
}
// Whatever comes out of the cave: a round black bow and a tower with one lamp, nose toward +z, 76 m of it
export function hullShape() {
  const P = painted(), SKIN = [0.035, 0.04, 0.045], TOP = [0.055, 0.06, 0.065], ICE = [0.42, 0.47, 0.52], N = 7, R = [[38, 0.2, 1.5], [35, 3, 2.6], [27, 4.8, 3.6], [10, 5.6, 4], [-38, 5.6, 4]].map(([z, w, h]) => Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * i / N; return [-Math.cos(a) * w, Math.sin(a) * h - 0.6, z]; }));
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < N; j++) P.quad(R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j], j > 1 && j < 5 ? (i === 2 && j === 3 ? ICE : TOP) : SKIN); P.box(-1.7, 1.7, 3, 9.6, -6, 5, SKIN, TOP); P.box(-0.3, 0.3, 9.6, 14, -2.4, -1.8, SKIN); P.box(-0.35, 0.35, 9.7, 10.4, 4, 4.5, [2.4, 0.4, 0.2]); return P.done();
}

// ---- in the picture
const scene = () => game.jet?.scene, ground = (x, z) => game.scenery?.heightAt?.(NORTH.x + x, NORTH.z + z) ?? 0;
const landOf = () => scene()?.getObjectByName?.('icebergs')?.material ?? null, paint = (extra = {}) => withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, ...extra }), game.jet.far ?? {});
// a place on Hoarfell in the lap of the world he is in: metres from the country's middle
const lay = (o, x, z) => { const e = game.flight?.pos ?? _p.set(0, 0, 0); o.position.x = e.x + wrap(NORTH.x + x - e.x); o.position.z = e.z + wrap(NORTH.z + z - e.z); };
const own = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.visible = false; scene().add(m); return m; };
let ice = null, boats = null, wall = null, pack = null;

// The front of ice: three slabs, what is black behind them, and the bow that comes out of it. It is laid by `slabs[i].down` (0 it stands, 1 it lies in the water).
export function readyFront(F) {
  if (ice || !scene()?.add || !landOf()) return ice; const mat = landOf(), dark = new THREE.MeshBasicMaterial({ color: 0x03070b });
  ice = { slabs: F.slabs.map((_, i) => own(geometry(...slabShape(i + 1)), mat, 'slab of ice')), cave: own(new THREE.PlaneGeometry(640, 44).translate(0, 19, 62), withFar(dark, game.jet.far ?? {}), 'boat pen'), boat: own(hullShape(), paint(), 'last boat') }; return ice;
}
export function putFront(F) {
  if (!readyFront(F)) return null; const [px, pz] = F.pen, all = [...ice.slabs, ice.cave, ice.boat]; for (const m of all) m.visible = true;
  return {
    // (it comes away whole and drops the height of the cave: it stands in the water then, a wall where the door was)
    lay(slabs, out = 0) {
      ice.slabs.forEach((m, i) => { const [x, z] = F.slabs[i], k = slabs[i].down, f = k * k; lay(m, x, z + 12 * Math.min(1, k * 1.5)); m.position.y = -39 * f; m.rotation.set(0.13 * f, 0.03 * (i - 1) * k, 0.045 * (1 - i) * f); });
      lay(ice.cave, px, pz); lay(ice.boat, px + 100, pz - 3 + 105 * out); ice.boat.position.y = 0; ice.boat.scale.setScalar(1.6); ice.boat.visible = slabs.some(s => s.down < 0.5);
    },
    remove() { for (const m of all) m.visible = false; },
  };
}

export function readyBoats(n) { if (boats || !scene()?.add) return boats; const m = boats = new THREE.InstancedMesh(boatShape(), paint(), n); m.name = 'boats of Candle Bay'; m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene().add(m); return m; }
export function putBoats(n) {
  if (!readyBoats(n)) return null; boats.visible = true;
  return { lay(list, t) { boats.count = 0; for (const b of list) if (b.state === 'out') { const f = b.f, a = b.i * 1.7; boats.setMatrixAt(boats.count++, _m.compose(_p.set(f.pos.x, 0.3 + 0.35 * Math.sin(t * 1.3 + a), f.pos.z), _q.setFromEuler(_e.set(0.045 * Math.sin(t * 1.1 + a), Math.atan2(-f.fwd.x, -f.fwd.z), 0.09 * Math.sin(t * 0.9 + a * 2))), _s.set(1.35, 1.35, 1.35))); } boats.instanceMatrix.needsUpdate = true; }, remove() { boats.visible = false; } };
}

// The west wall: the lips of snow, the rock over the batteries, the lorries on the road
export function readyWall(L) {
  if (wall || !scene()?.add || !landOf()) return wall; const mat = landOf(), roofs = L.lips.filter(l => !l.village).map((l, i) => { const [x, z] = l.foot, h = ground(x, z), s = roofShape(i + 1); for (let k = 0; k < s.pos.length; k += 3) { s.pos[k] += x; s.pos[k + 1] += h; s.pos[k + 2] += z; } return s; });
  wall = { lips: L.lips.map((l, i) => { const [x, z] = l.top, h = ground(x, z); const m = own(geometry(lipShape((u, v) => ground(x + u, z + v) - h, i + 1)), mat, 'lip of snow'); m.userData.y = h; return m; }), roofs: own(geometry(...roofs), mat, 'rock over the guns'), lorries: new THREE.InstancedMesh(lorryShape(), paint(), L.lorries) };
  wall.lorries.name = 'lorries'; wall.lorries.frustumCulled = false; wall.lorries.visible = false; wall.lorries.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene().add(wall.lorries); return wall;
}
export function putWall(L) {
  if (!readyWall(L)) return null; for (const m of [...wall.lips, wall.roofs, wall.lorries]) m.visible = true;
  return {
    lay(lorries, lips) {
      wall.lips.forEach((m, i) => { const q = lips[i], k = Math.min(1, q.down * 3); lay(m, ...L.lips[i].top); m.position.x -= 60 * k; m.position.y = m.userData.y - 90 * k * k; m.rotation.z = 0.5 * k; m.visible = k < 1; }); lay(wall.roofs, 0, 0); wall.roofs.position.y = 0;
      const M = wall.lorries; M.count = 0; for (const l of lorries) if (l.alive) { const f = l.f; M.setMatrixAt(M.count++, _m.compose(_p.set(f.pos.x, f.pos.y - 1.4, f.pos.z), _q.setFromEuler(_e.set(l.lean ?? 0, Math.atan2(-f.fwd.x, -f.fwd.z), 0)), _s.set(1.25, 1.25, 1.25))); } M.instanceMatrix.needsUpdate = true;
    },
    remove() { for (const m of [...wall.lips, wall.roofs, wall.lorries]) m.visible = false; },
  };
}

// The pack: the drift ice's own plates (north.js), lying close, over sixteen kilometres of the north coast, and one lane through it that ends at her stern. When she has stopped the lane closes from its far end.
const LONG = 17000, DEEP = 6200, CELL = 200;
export function packShape() {
  const nx = LONG / CELL, nz = DEEP / CELL, pos = [], idx = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = i * CELL - LONG / 2, z = j * CELL - DEEP / 2, e = Math.min(1, (LONG / 2 - Math.abs(x)) / 900, (DEEP / 2 - Math.abs(z)) / 700); pos.push(x, 2.5 * Math.max(0, e) ** 0.7, z); if (i < nx && j < nz) { const o = j * (nx + 1) + i; idx.push(o, o + nx + 1, o + nx + 2, o, o + nx + 2, o + 1); } }
  return { pos, idx };
}
export function readyPack() {
  if (pack) return pack; const like = scene()?.getObjectByName?.('drift ice')?.material; if (!like) return null; const S = packShape(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.pos, 3)); g.setIndex(S.idx);
  const mat = like.clone(); mat.uniforms = { ...like.uniforms, uFade: { value: 1 }, uLane: { value: new THREE.Vector4(0, 0, 1, 0) }, uShut: { value: new THREE.Vector2(9000, 0) } };
  mat.fragmentShader = like.fragmentShader.replace('uniform float uFade,', 'uniform vec4 uLane; uniform vec2 uShut;\nuniform float uFade,').replace(/want = clamp\(vCover([^;]*);/, `want = clamp(vCover$1;
  { vec2 q = p - uLane.xy; float along = dot(q, uLane.zw), side = abs(q.x * uLane.w - q.y * uLane.z) + 26.0 * (patches - 0.5);
    float lane = (1.0 - smoothstep(40.0, 58.0, side)) * (1.0 - smoothstep(20.0, 70.0, along)) * smoothstep(-uShut.x - 160.0, -uShut.x + 60.0, along); want *= 1.0 - 0.97 * lane; }`);
  pack = own(g, mat, 'pack ice'); pack.renderOrder = -0.36; pack.frustumCulled = false; return pack;
}
export function putPack() {
  if (!readyPack()) return null; pack.visible = true; const U = pack.material.uniforms;
  return { lay(x, z, at, fwd, open) { lay(pack, x, z); pack.position.y = 0; U.uLane.value.set(at.x, at.z, fwd.x, fwd.z); U.uShut.value.x = open; }, remove() { pack.visible = false; } };
}

// By the word in a mission's data (`look`): ready as its briefing is read, and put into the picture for its class
const KINDS = { front: [m => readyFront(m.front), m => putFront(m.front)], boats: [m => readyBoats(m.boats.left.length), m => putBoats(m.boats.left.length)], wall: [m => readyWall(m.wall), m => putWall(m.wall)], pack: [() => readyPack(), () => putPack()] };
export const readyNorth = m => KINDS[m.look]?.[0](m) ?? null;
export const putNorth = m => (scene()?.add ? KINDS[m.look]?.[1](m) ?? null : null);
