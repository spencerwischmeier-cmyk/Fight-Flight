// The Nettle's two rings of blades, the drums they stand on and the cone behind them (round 15).
//   rings({ far })     a generator (a few milliseconds a step): { drumA, bladesA, drumB, bladesB }, each built round its own hub on the axle
//   tailCone({ far })  the fixed cone behind the rear drum with the little vent in its end
// A blade is a scimitar: it leans forward out of its root, then sweeps back to a narrow tip, and twists from nearly fore-and-aft at the
// drum to half across the way it flies at the tip. Its front edge is a strip of bare worn metal, its last few centimetres are yellow.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { PIECE } from '../gear-look.js';

const { DEG, lerp } = K;
export const HUB = { y: 0.5, r: 0.5, A: 4.98, B: 5.88, tip: 1.96 };
// flat places on the paint sheet (jet-paint.js, `patch`): the blades' composite, the metal of their edges, the yellow of their tips
const FLAT = { body: [0.975, 0.975], edge: [0.855, 0.975], tip: [0.915, 0.975] };

const RS = [0, 0.1, 0.24, 0.4, 0.56, 0.7, 0.82, 0.915, 0.965, 1], US = [0, 0.055, 0.2, 0.48, 0.78, 1];
const curve = (list, t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, b] = [list[i], list[i + 1]], u = K.clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[1], b[1], u * u * (3 - 2 * u) * 0.5 + u * 0.5); };
const CHORD = [[0, 0.27], [0.2, 0.35], [0.45, 0.42], [0.7, 0.4], [0.88, 0.31], [0.96, 0.2], [1, 0.07]];
const PITCH = [[0, 78], [0.3, 66], [0.65, 55], [1, 47]];          // degrees of the chord from the plane the ring turns in
const LEAN = [[0, 0], [0.3, -0.075], [0.55, -0.03], [0.8, 0.13], [1, 0.36]];          // how far its middle has gone back along the chord
const THICK = [[0, 0.17], [0.15, 0.1], [0.5, 0.055], [1, 0.035]];

// one blade standing straight up from the hub, `dir` the way its ring turns (+1: from +X toward +Y); rows of points round the section
function bladeRows(dir) {
  const loop = [...US.slice(1).reverse().map(u => [u, 1]), [0, 0], ...US.slice(1).map(u => [u, -1])];
  return RS.map(t => {
    const r = lerp(HUB.r - 0.02, HUB.tip, t), c = curve(CHORD, t), b = curve(PITCH, t) * DEG, back = curve(LEAN, t), th = curve(THICK, t) * c;
    // along the chord, front to back: against the turn and to the rear; its face: the way the air is thrown
    const ch = [dir * Math.cos(b), Math.sin(b)], nr = [-Math.sin(b) * dir, Math.cos(b)];
    return loop.map(([u, side]) => {
      const d = (u - 0.42) * c + back, h = side * (0.5 * th * (u ? Math.pow(u, 0.5) * (1 - u) / 0.385 : 0) + (u === 1 ? 0.0015 : 0)) + 0.035 * c * 4 * u * (1 - u), tx = ch[0] * d + nr[0] * h, z = ch[1] * d + nr[1] * h;
      const a = tx / r; return [Math.sin(a) * r, Math.cos(a) * r, z];          // (laid round the hub: the tip ends on the circle)
    });
  });
}
// a grid of points as one smooth sheet, its squares painted flat in one of three colours, with no colour running into the next
function painted(rows, kind) {
  const whole = K.surface(rows, K.DARK_UV, null, rows[4].reduce((a, p) => a.map((v, i) => v + p[i] / rows[4].length), [0, 0, 0])), P = whole.attributes.position, N = whole.attributes.normal, I = whole.index, C = rows[0].length, sets = {};
  for (let i = 0; i < I.count; i += 3) { const v = [0, 1, 2].map(k => I.getX(i + k)), r = Math.min(...v.map(k => Math.floor(k / C))), c = Math.min(...v.map(k => k % C)), k = kind(r, c); (sets[k] ??= []).push(v); }
  const pos = [], nor = [], uv = [], idx = [];
  for (const k in sets) { const seen = new Map(); for (const v of sets[k]) for (const j of v) { if (!seen.has(j)) { seen.set(j, pos.length / 3); pos.push(P.getX(j), P.getY(j), P.getZ(j)); nor.push(N.getX(j), N.getY(j), N.getZ(j)); uv.push(...FLAT[k]); } idx.push(seen.get(j)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  whole.dispose(); return g;
}
function* blades(count, dir) {
  const rows = bladeRows(dir), mid = US.length - 1, one = painted(rows, (r, c) => (r >= 7 ? 'tip' : r >= 2 && (c === mid - 1 || c === mid) ? 'edge' : 'body')), all = [];
  for (let i = 0; i < count; i++) { const g = one.clone(); g.rotateZ(2 * Math.PI * i / count); all.push(g); if (i % 4 === 3) yield; }
  one.dispose(); return K.merge(all);
}
// a turned shape about the axle, told what it is made of (gear-look.js): `line` is [z, radius] from front to back
function turned(line, kind, n = 40) {
  const g = K.surface(line.map(([z, r]) => Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n; return [Math.cos(a) * r, Math.sin(a) * r, z]; })), (x, y, z, v, u) => [kind + 0.9 * u, v], null, [0, 0, line[Math.floor(line.length / 2)][0]]);
  return g;
}
// the drum: polished, with a rolled edge front and back; round the foot of each blade a collar it can twist in
function drum(count, long, n) {
  const h = long / 2, r = HUB.r, parts = [turned([[-h, r - 0.09], [-h, r - 0.018], [-h + 0.012, r - 0.004], [-h + 0.03, r], [h - 0.03, r], [h - 0.012, r - 0.004], [h, r - 0.018], [h, r - 0.09]], PIECE.chrome, n)];
  if (K.GRADE.plain) return K.merge(parts);
  for (const z of [-h + 0.07, h - 0.07]) parts.push(turned([[z - 0.012, r - 0.002], [z - 0.008, r + 0.007], [z + 0.008, r + 0.007], [z + 0.012, r - 0.002]], PIECE.frame, n));          // the two bands the shell is bolted by
  for (let i = 0; i < count; i++) {
    const a = 2 * Math.PI * i / count, ring = (R, up) => Array.from({ length: 13 }, (_, c) => { const q = 2 * Math.PI * c / 12, x = Math.cos(q) * R, z = Math.sin(q) * R * 1.12, b = x / r; return [Math.sin(b) * (r + up), Math.cos(b) * (r + up), z]; });
    const g = K.surface([ring(0.185, -0.006), ring(0.175, 0.014), ring(0.135, 0.022), ring(0.1, 0.06), ring(0.085, 0.06)], (x, y, z, v, u) => [PIECE.arm + 0.9 * u, v], [0, 1, 0]); g.rotateZ(a); parts.push(g);
  }
  return K.merge(parts);
}
export function* rings({ far = false } = {}) {
  if (far) return { still: [HUB.A, HUB.B].flatMap(z => [0, 1, 2, 3].map(i => { const a = i * Math.PI / 4, w = 0.16, x = Math.cos(a), y = Math.sin(a); return K.surface([[-1, 1].map(k => [x * HUB.tip * k, HUB.y + y * HUB.tip * k, z - w]), [-1, 1].map(k => [x * HUB.tip * k, HUB.y + y * HUB.tip * k, z + w])], K.DARK_UV, [-y, x, 0]); })) };
  const n = K.GRADE.plain ? 14 : 44, drumA = drum(8, 0.88, n), drumB = drum(6, 0.86, n);
  yield;
  const bladesA = yield* blades(8, 1);
  yield;
  const bladesB = yield* blades(6, -1);
  return { drumA, drumB, bladesA, bladesB };
}

// Behind the drums: a fixed cone of bare metal in two laps, and in its blunt end a small dark vent (oil cooler, bearing air).
export function tailCone({ far = false } = {}) {
  const z0 = HUB.B + 0.45, exit = 7.1, n = far ? 8 : K.GRADE.plain ? 16 : 40, C = [0, HUB.y, 6.6];
  const ring = (z, r) => Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n; return [Math.cos(a) * r, HUB.y + Math.sin(a) * r, z]; });
  const uv = (z, u) => [0.03 + 0.05 * Math.abs(((u * 9) % 1) * 2 - 1), lerp(0.12, 0.8, (z - z0) / (exit - z0))];
  const line = far ? [[z0, 0.47], [exit, 0.12]] : [[z0, 0.38], [z0 + 0.002, 0.476], [z0 + 0.02, 0.486], [6.42, 0.468], [6.56, 0.43], [6.562, 0.422], [6.74, 0.35], [6.92, 0.25], [7.04, 0.165], [exit, 0.13], [exit + 0.004, 0.118]];
  const shell = [K.surface(line.map(([z, r]) => ring(z, r)), (x, y, z, v, u) => uv(z, u), null, C)];
  const bore = K.surface([ring(exit + 0.004, 0.118), ring(exit - 0.03, 0.108), ring(exit - 0.34, 0.1)], (x, y, z, v, u) => [u * 7, v], null, C, true);
  const disc = new THREE.CircleGeometry(0.1, far ? 6 : 16); disc.translate(0, HUB.y, exit - 0.33);
  const dark = far ? [] : [K.surface([ring(HUB.B - 0.5, 0.42), ring(z0 + 0.03, 0.42)], K.DARK_UV, null, [0, HUB.y, HUB.B]), K.surface([ring(HUB.A - 0.6, 0.42), ring(HUB.A + 0.5, 0.42)], K.DARK_UV, null, [0, HUB.y, HUB.A])];          // (the axle, seen only in the gaps between the drums)
  return { shell, bore, disc, dark, exit };
}
