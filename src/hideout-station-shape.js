// The station in the snow, Farwatch: two great radar domes, a mast on stays, a power house, guns under white nets, tracked
// carriers and sledges. This file is its shapes and nothing else (src/hideout-station.js puts it in the fight). Where each
// thing stands comes from the land (game.scenery.north.station.pads); the shapes are in the station's own space: the front, -Z, looks
// over the water, metres, 0 at the level ground.
import * as THREE from 'three';
import { Piece, block, drum, tag, merge, STEEL, RUST, DARK, METAL, WARM, COLD } from './fortress-shape.js';
import { net, bar, cast, hash, NET } from './hideout-shape.js';

export const STATION = 'Farwatch';
export const DOME = { r: 15, y: 12.5, foot: 4.6, wall: 13.4 }, MAST = 62, LEVELS = [22, 40, 56];          // the ball's radius, how high its middle is, how high the wall it sits on; the mast's height and where its stays hold it
const SNOW = [0.74, 0.77, 0.82], CONC = [0.33, 0.335, 0.34], ORANGE = [0.52, 0.15, 0.03], GREY = [0.24, 0.26, 0.28], SHELL = [1.12, 1.15, 1.2], WHITE = [0.95, 0.96, 0.97], RED = [0.85, 0.1, 0.05], TARP = [0.2, 0.23, 0.2];
// Where everything stands when the land says nothing (or for a test): [what, x, z]
export const PLAN = [['dome', -80, 105], ['dome', 130, 105], ['mast', 25, 108], ['generators', -30, 85], ['gun', -120, 30], ['gun', 120, -10], ['gun', -55, -10], ['gun', 40, -20], ['launcher', -140, 80], ['launcher', 165, 55], ['tractors', 80, -5], ['sledges', -85, 25]];

const shift = (P, x, z, turn = 0, y = 0) => { const c = Math.cos(turn), s = Math.sin(turn); for (const q of [P].flat()) for (let i = 0; i < q.p.length; i += 3) { const u = q.p[i], v = q.p[i + 2]; q.p[i] = x + u * c + v * s; q.p[i + 1] += y; q.p[i + 2] = z - u * s + v * c; } return P; };
const windows = (x0, x1, y, z, h, side, col, glow) => { const P = new Piece(), n = Math.max(1, Math.round((x1 - x0) / 2)); for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * (k + 0.18) / n, b = x0 + (x1 - x0) * (k + 0.82) / n; if (side < 0) P.quad([a, y + h, z], [b, y + h, z], [b, y, z], [a, y, z], col); else P.quad([b, y + h, z], [a, y + h, z], [a, y, z], [b, y, z], col); } return tag(P, 0, glow); };

// what a dome stands on, and the dish that is inside it (seen once the roof has come in)
function domeFoot(far) {
  const o = [tag(drum(0, -8, 0, 17.5, 16.5, 8.5, CONC, far ? 8 : 20, SNOW), 0, 0), tag(drum(0, 0.4, 0, DOME.wall, DOME.wall, DOME.foot - 0.4, GREY, far ? 10 : 24, SNOW, DOME.wall - 0.9, [0.1, 0.11, 0.12]))];
  if (far) return o;
  o.push(tag(block(0, 0.4, -15, 6, 3.6, 5, GREY, 0.96, SNOW)), windows(-2, 2, 1.7, -17.56, 1.1, -1, WARM, 1.6), tag(block(9.8, 0.4, -10.6, 3, 2.2, 3, ORANGE, 0.95, SNOW)), tag(block(-10.2, 0.4, -10.4, 2.6, 2.6, 2.6, STEEL, 0.95, SNOW)));
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832 + 0.26, P = new Piece(), x = Math.cos(a) * (DOME.wall + 0.06), z = Math.sin(a) * (DOME.wall + 0.06), dx = -Math.sin(a) * 0.75, dz = Math.cos(a) * 0.75; if (z < -11.5) continue; P.quad([x + dx, 3.4, z + dz], [x - dx, 3.4, z - dz], [x - dx, 2.3, z - dz], [x + dx, 2.3, z + dz], k % 4 === 1 ? DARK : WARM); o.push(tag(P, 0, k % 4 === 1 ? 0 : 1.2)); }
  o.push(tag(drum(0, 0.6, 0, 2.6, 1.8, 7, STEEL, 10)), tag(block(0, 7.6, 0, 4.4, 1.6, 2.4, GREY)));
  for (let k = -3; k <= 3; k++) { const P = block(k * 2.1, -5.4 + Math.abs(k) * 0.8, 0.14 * k * k, 2, 10.8 - Math.abs(k) * 1.6, 0.3, k % 2 ? [0.4, 0.41, 0.42] : STEEL), c = Math.cos(0.7), s = Math.sin(0.7); for (let i = 0; i < P.p.length; i += 3) { const y = P.p[i + 1], z = P.p[i + 2] - 1.6; P.p[i + 1] = 11.4 + y * c - z * s; P.p[i + 2] = y * s + z * c; } o.push(tag(P)); }          // (leaning back, looking up)
  return o;
}
function powerHouse(far) {
  const o = [cast(0, -8, 0, 20, 8.4, 15, CONC, 1), tag(block(-1, 0.4, 0, 14, 5, 9.5, GREY, 0.97, SNOW))];
  for (const x of [-5, -1, 3]) o.push(tag(drum(x, 5.4, 1.8, 0.75, 0.65, 4.2, RUST, far ? 5 : 10, DARK)));
  if (far) return o;
  o.push(windows(-7, 5, 3, -4.84, 1, -1, WARM, 1.7), windows(-7, 5, 3, 4.84, 1, 1, WARM, 1.4), tag(block(-1, 0.4, -5.4, 2.4, 3, 1.2, ORANGE, 0.95, SNOW)));
  for (const z of [-2.4, 2.4]) o.push(tag(block(7.6, 0.4, z, 2.6, 2.9, 3.6, STEEL, 0.94, SNOW)), tag(block(7.6, 3.3, z, 0.3, 1.5, 0.3, DARK)), tag(bar([7.6, 4.7, z], [4.8, 5.2, z], 0.14, DARK)));
  for (const x of [-6, -3.6, -1.2]) o.push(tag(block(x, 1.1, 6.4, 1.6, 1.7, 1.6, RED, 0.96, SNOW)));
  return o;
}
// What a gun or a launcher stands in: snow banked over the arsenal's slab (30 m square for a gun, 33 for a launcher), and a white net over the back half
function pit(far, half = 15, tall = 9.4) {
  const o = [tag(block(0, -7, 0, half * 2 + 7, 8.96, half * 2 + 7, SNOW, half * 2 / (half * 2 + 7) + 0.03))]; if (far) return o;
  const w = half - 1.6, z0 = 5.5, z1 = half - 1, N = net([-w, tall, z1], [w, tall + 0.4, z1], [w + 0.6, tall - 1.6, z0], [-w - 0.6, tall - 1.3, z0], 1.3, 6), S = [net([-w, tall, z1], [-w - 0.6, tall - 1.3, z0], [-half - 1.6, 1.9, z0 - 1], [-half - 1.6, 1.9, z1 + 1], 0.6, 3), net([w + 0.6, tall - 1.6, z0], [w, tall + 0.4, z1], [half + 1.6, 1.9, z1 + 1], [half + 1.6, 1.9, z0 - 1], 0.6, 3), net([w, tall + 0.4, z1], [-w, tall, z1], [-w - 1, 1.9, half + 2.4], [w + 1, 1.9, half + 2.4], 0.5, 3)];
  for (const q of [N, ...S]) { for (let i = 0; i < q.c.length; i += 3) { const k = q.c[i + 1] / 0.15 * 0.7; q.c[i] = k; q.c[i + 1] = k * 1.02; q.c[i + 2] = k * 1.06; } o.push(tag(q, 0, NET)); }
  for (const [x, y, z] of [[-w, tall, z1], [w, tall + 0.4, z1], [w + 0.6, tall - 1.6, z0], [-w - 0.6, tall - 1.3, z0]]) o.push(tag(bar([x, 1.6, z], [x, y - 0.1, z], 0.3, METAL)));
  // snow thrown up along the front and the sides, crates and drums under the net
  for (let k = 0; k < 13; k++) { const u = k / 12 * 3 - 1.5, side = Math.abs(u) > 0.75, x = side ? Math.sign(u) * (half - 0.6) : u / 0.75 * (half - 2), z = side ? -half + (Math.abs(u) - 0.75) / 0.75 * half * 1.1 : -half + 0.8, h = 1.1 + 0.9 * hash(k, 3); o.push(tag(shift(block(0, 1.7, 0, half * 0.42, h, 3, SNOW, 0.5), x, z, side ? 1.57 + 0.2 * hash(k, 1) : 0.2 * hash(k, 2)))); }
  for (const [x, z, c, h] of [[-9.6, 10.6, TARP, 2], [-6.4, 11.4, ORANGE, 1.5], [-1.4, 11.8, TARP, 1.7], [1.8, 11, STEEL, 1.4]]) o.push(tag(block(x, 1.9, z, 2.7, h, 2.2, c, 0.95, SNOW)));
  return o;
}
function carrier(far) {          // a tracked snow carrier: two cabs, one behind the other
  const o = [tag(block(0, 0.9, -2.6, 2.7, 1.9, 4.2, ORANGE, 0.86, SNOW)), tag(block(0, 0.9, 2.9, 2.7, 1.7, 4.4, ORANGE, 0.9, SNOW))];
  for (const s of [1, -1]) for (const z of [-2.6, 2.9]) o.push(tag(block(s * 1.25, 0, z, 0.85, 1, 4.6, DARK, 0.86)));
  if (!far) o.push(windows(-1.1, 1.1, 1.9, -4.6, 0.7, -1, COLD, 0.7), tag(block(0, 1.2, 0.2, 0.7, 0.5, 1.2, METAL)), tag(block(0, 2.8, -2, 1.4, 0.3, 1.4, DARK)));
  return o;
}
function sledge(k) { const o = []; for (const s of [1, -1]) o.push(tag(block(s * 1, 0, 0, 0.24, 0.35, 6.4, METAL))); o.push(tag(block(0, 0.35, 0, 2.7, 0.25, 5.8, [0.28, 0.2, 0.12])), tag(block(0, 0.6, k % 2 ? 0.4 : -0.3, 2.3, 1 + 0.6 * hash(k, 1), 4.2 + hash(k, 5), k % 3 === 1 ? RUST : TARP, 0.86, SNOW))); return o; }

// A drift in the lee of something: long, low and round, highest near its thick end
function drift(x, z, long, wide, high, turn) {
  const P = new Piece(), n = 6, at = (k, i) => { const t = k / n, u = i / 2, f = Math.sin(Math.PI * Math.pow(t, 0.6)); return [u * wide * (0.3 + 0.7 * f) + 0.12 * long * t * t, high * f * Math.max(0, Math.cos(u * 1.5708)) ** 1.5 - 0.12, (t - 0.15) * long]; };
  for (let k = 0; k < n; k++) for (let i = -2; i < 2; i++) P.quad(at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i + 1), SNOW);
  return tag(shift(P, x, z, turn));
}
// A road from a to b, laid on the ground: bends a little; the shader draws the ruts (src/hideout-look.js, kind -4)
function road(a, b, ra, rb, ground, k) {
  const P = new Piece(), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < ra + rb + 8) return tag(P, 0, -4);
  const n = Math.ceil((l - ra - rb) / 6), nx = -dz / l, nz = dx / l, bow = (hash(k, 7) - 0.5) * 0.3 * l, mid = t => { const o = Math.sin(t * Math.PI) * bow; return [a.x + dx * t + nx * o, a.z + dz * t + nz * o]; };
  const row = j => { const t = (ra + (l - ra - rb) * j / n) / l, [x, z] = mid(t); return [-1, 0, 1].map(u => { const X = x + nx * u * 4.2, Z = z + nz * u * 4.2; return [[X, ground(X, Z) + 0.2, Z], [u, t * l, 0]]; }); };
  let was = row(0); for (let j = 1; j <= n; j++) { const now = row(j); for (const i of [0, 1]) { const q = [was[i], was[i + 1], now[i + 1], now[i]], o = P.p.length / 3; for (const [v, c] of q) { P.p.push(...v); P.c.push(...c); } P.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } was = now; }
  return tag(P, 0, -4);
}

// Everything that stands still, in one shape. pads: [{ what, x, z, y }] in the station's own space; ground(x, z): how high the snow lies there
export function buildStation(pads, far = false, ground = () => 0) {
  const out = [], add = (list, p, turn = 0) => out.push(...shift(list, p.x, p.z, turn, p.y ?? 0));
  for (const p of pads) {
    if (p.what === 'dome') add(domeFoot(far), p, 0.2 * Math.sign(p.x)); else if (p.what === 'generators') add(powerHouse(far), p, 0.1);
    else if (p.what === 'gun') add(pit(far), p, p.turn ?? 0); else if (p.what === 'launcher') add(pit(far, 16.5, 10), p, p.turn ?? 0);
    else if (p.what === 'mast') add([cast(0, -7, 0, 6, 7.8, 6, CONC, 0.9, SNOW)], p);
    else if (p.what === 'tractors') [[-6, -1, 0.3], [0, 1.5, 0.12], [6.5, -0.5, -0.35]].forEach(([x, z, a]) => add(shift(carrier(far), x, z, a), p));
    else if (p.what === 'sledges' && !far) [[-5, 0, 0.2], [-1.4, 1, 0.05], [2.4, -0.4, -0.1], [6.2, 0.8, 0.3]].forEach(([x, z, a], k) => add(shift(sledge(k), x, z, a), p));
  }
  if (!far) {
    // roads from the carriers' yard to all there is, drifts downwind of the big things, lamps on poles, drums and a plough's banks by the yard
    const yard = pads.find(p => p.what === 'tractors') ?? { x: 0, z: 0, y: 0 }, hub = { x: yard.x * 0.5, z: yard.z * 0.5 + 24 }; let k = 0;
    out.push(road(yard, hub, 6, 0, ground, 9)); for (const p of pads) if (p !== yard) { const r = { gun: 19, launcher: 20, dome: 18, generators: 12, mast: 6, sledges: 4 }[p.what] ?? 8; out.push(road(p.z < hub.z - 20 ? yard : hub, p, p.z < hub.z - 20 ? 9 : 0, r, ground, k++)); }
    for (const p of pads) { const r = { dome: 16.4, generators: 9, gun: 17, launcher: 18.5 }[p.what]; if (r) for (const [a, m] of [[0.25, 1], [-0.45, 0.7]]) out.push(drift(p.x + Math.sin(0.7 + a) * r * 0.9, p.z + Math.cos(0.7 + a) * r * 0.9, r * 1.25 * m, r * 0.62 * m, 1.5 * m, 0.7 + a * 0.3)); }
    for (const p of pads) if (p.what === 'dome' || p.what === 'launcher' || p.what === 'tractors') { const s = p.x > 0 ? -1 : 1, x = p.x + s * 13, z = p.z - 17, y = ground(x, z); out.push(tag(bar([x, y - 1, z], [x, y + 9, z], 0.16, METAL)), tag(block(x, y + 9, z, 2.2, 0.5, 0.7, GREY)), tag(block(x, y + 8.86, z, 1.9, 0.14, 0.5, WARM), 0, 3)); }
    for (let j = 0; j < 14; j++) { const x = yard.x + 13 + (j % 5) * 1.05, z = yard.z - 3 + Math.floor(j / 5) * 1.1, y = ground(x, z); out.push(tag(drum(x, y, z, 0.42, 0.42, 1.1, j % 4 ? RUST : ORANGE, 8, SNOW))); }
    for (const [x, z, t] of [[-13, 4, 0.2], [-9, 11, 1.2], [6, 12, 1.7]]) out.push(drift(yard.x + x, yard.z + z, 12, 2.6, 1.2, t));
  }
  // the cables on posts from the power house to each dome, and the walked paths beside them
  const G = pads.find(p => p.what === 'generators');
  if (G && !far) for (const d of pads.filter(p => p.what === 'dome' || p.what === 'mast')) { const dx = d.x - G.x, dz = d.z - G.z, l = Math.hypot(dx, dz), n = Math.max(1, Math.round((l - 24) / 26)); let was = [G.x + dx / l * 9, 5.4 + (G.y ?? 0), G.z + dz / l * 9]; for (let k = 1; k <= n; k++) { const t = (9 + (l - 26) * k / n) / l, at = [G.x + dx * t, 5.8 + (G.y ?? 0), G.z + dz * t]; out.push(tag(bar([at[0], (G.y ?? 0) - 1, at[2]], [at[0], at[1] + 0.4, at[2]], 0.3, [0.2, 0.15, 0.1])), tag(bar(was, at, 0.09, DARK))); was = at; } }
  return merge(out);
}
// The mast by itself, its foot at 0, so that it can fall over: red and white, three cross-trees and a row of drums
export function buildMast(far = false) {
  const o = [], n = far ? 3 : 8, w = y => 2.3 - 1.5 * y / MAST;
  for (let k = 0; k < n; k++) { const a = MAST * k / n, b = MAST * (k + 1) / n; o.push(tag(block(0, a, 0, w(a), b - a, w(a), k % 2 ? WHITE : RED, w(b) / w(a)))); }
  if (!far) { for (const [y, l] of [[LEVELS[0] + 1, 6], [LEVELS[1] + 1, 9], [LEVELS[2] - 2, 6]]) { o.push(tag(block(0, y, 0, l, 0.4, 0.5, STEEL)), tag(block(0, y + 0.7, 0, 0.5, 0.4, l * 0.8, STEEL))); for (const s of [1, -1]) o.push(tag(block(s * l * 0.46, y + 0.4, 0, 0.24, 2.4, 0.24, DARK))); } o.push(tag(drum(1.5, 47, 0, 0.9, 0.9, 2.2, WHITE, 8)), tag(drum(-1.5, 34, 0, 1.1, 1.1, 2.4, WHITE, 8))); }
  const g = merge(o); g.deleteAttribute('aTag'); return g;
}
export function buildStay() { const g = merge([tag(block(0, -0.045, -0.5, 0.09, 0.09, 1, METAL))]); g.deleteAttribute('aTag'); return g; }          // (1 m along -Z, to be stretched)

// The two domes' shells: flat panels, three corners each, both sides, every panel with corners of its own so that it can come
// away. domes: [{ x, y, z }] the ground under each. geometry.panels: [{ dome, mid, at: first corner }] says which is which.
export function buildShells(domes) {
  const ball = new THREE.IcosahedronGeometry(DOME.r, 2), B = (ball.index ? ball.toNonIndexed() : ball).attributes.position, pos = [], nor = [], col = [], panels = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
  domes.forEach((d, i) => {
    for (let t = 0; t < B.count; t += 3) {
      a.fromBufferAttribute(B, t); b.fromBufferAttribute(B, t + 1); c.fromBufferAttribute(B, t + 2); m.copy(a).add(b).add(c).divideScalar(3); if (m.y < DOME.foot - DOME.y - 1.2) continue;
      n.subVectors(b, a).cross(_t.subVectors(c, a)).normalize(); if (n.dot(m) < 0) { _t.copy(b); b.copy(c); c.copy(_t); n.negate(); }
      const at = pos.length / 3, k = 0.84 + 0.24 * hash(t, i), top = Math.max(0, n.y - 0.55) * 0.35;
      for (const [q, s] of [[[a, b, c], 1], [[a, c, b], -1]]) for (const v of q) { pos.push(v.x + d.x, v.y + d.y + DOME.y, v.z + d.z); nor.push(n.x * s, n.y * s, n.z * s); for (let h = 0; h < 3; h++) col.push(s > 0 ? SHELL[h] * k + 0.25 * top : 0.14 * k); }
      panels.push({ dome: i, at, mid: new THREE.Vector3(m.x, m.y + DOME.y, m.z) });
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.setIndex([...Array(pos.length / 3).keys()]); g.panels = panels; return g;
}
const _t = new THREE.Vector3();
