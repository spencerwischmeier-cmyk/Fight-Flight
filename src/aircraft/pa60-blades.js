// The Nettle's two rings of blades, the drums they stand on and the cone behind them (round 15).
//   rings({ far })     a generator (a few milliseconds a step): { still (the drums, where they stand), bladesA, bladesB, blurA, blurB (each built round its hub) }
//   tailCone({ far })  the fixed cone behind the rear drum with the little vent in its end
// A blade is a scimitar: it leans forward out of its root, then sweeps back to a narrow tip, and twists from nearly fore-and-aft at the
// drum to half across the way it flies at the tip. Its front edge is a strip of bare worn metal, its last few centimetres are yellow.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';

const { DEG, lerp } = K;
export const HUB = { y: 0.5, r: 0.5, A: 4.98, B: 5.88, tip: 1.96 };

const FINE = { rs: [0, 0.13, 0.31, 0.5, 0.68, 0.83, 0.93, 0.98, 1], us: [0, 0.05, 0.25, 0.62, 1] }, PLAIN = { rs: [0, 0.35, 0.7, 1], us: [0, 1] };          // (a friend's shape is thinned to 2,500 triangles)
// along the blade (t 0 at the drum, 1 at the tip): its chord, metres; the chord's angle to the plane the ring turns in; how far its middle has
// gone back along the chord; its thickness against the chord
const chordAt = t => 0.43 * Math.sqrt(Math.max(0.02, 1 - ((t - 0.45) / 0.565) ** 2)), pitchAt = t => (78 - 44 * t + 13 * t * t) * DEG;
const leanAt = t => -0.085 * Math.sin(Math.PI * Math.min(1, t ** 0.8)) + 0.36 * t ** 3, thickAt = t => 0.036 + 0.13 * Math.exp(-6 * t);

// one blade standing straight up from the hub, `dir` the way its ring turns (+1: from +X toward +Y); rows of points round the section
function bladeRows(dir, { rs, us }) {
  const loop = [...us.slice(1).reverse().map(u => [u, 1]), [0, 0], ...us.slice(1).map(u => [u, -1])];
  return rs.map(t => {
    const r = lerp(HUB.r - 0.02, HUB.tip, t), c = chordAt(t), b = pitchAt(t), back = leanAt(t), th = thickAt(t) * c;
    // along the chord, front to back: against the turn and to the rear; its face: the way the air is thrown
    const ch = [dir * Math.cos(b), Math.sin(b)], nr = [-Math.sin(b) * dir, Math.cos(b)];
    return loop.map(([u, side]) => {
      const d = (u - 0.42) * c + back, h = side * (0.5 * th * (u ? Math.pow(u, 0.5) * (1 - u) / 0.385 : 0) + (u === 1 ? 0.0015 : 0)) + 0.035 * c * 4 * u * (1 - u), tx = ch[0] * d + nr[0] * h, z = ch[1] * d + nr[1] * h;
      const a = tx / r; return [Math.sin(a) * r, Math.cos(a) * r, z];          // (laid round the hub: the tip ends on the circle)
    });
  });
}
// one ring of them as the material `blade` wants it: u 0 at the front edge to 1 at the back one, v 0 at the drum to 1 at the tip. Round the
// foot of each a collar it can twist in.
function* blades(count, dir) {
  const by = K.GRADE.plain ? PLAIN : FINE, { rs, us } = by, rows = bladeRows(dir, by), C = rows[0].length, mid = us.length - 1, r = HUB.r, half = rows[rows.length >> 1];
  const one = [K.surface(rows, (x, y, z, v, c) => [us[Math.abs(Math.round(c * (C - 1)) - mid)], rs[Math.round(v * (rs.length - 1))]], null, half.reduce((a, p) => a.map((q, i) => q + p[i] / C), [0, 0, 0]))];
  if (!K.GRADE.plain) {
    const ring = (R, up) => Array.from({ length: 13 }, (_, c) => { const q = 2 * Math.PI * c / 12, b = Math.cos(q) * R / r; return [Math.sin(b) * (r + up), Math.cos(b) * (r + up), Math.sin(q) * R * 1.12]; });
    one.push(K.surface([ring(0.18, -0.006), ring(0.165, 0.02), ring(0.1, 0.07)], () => [0.5, 0.01], [0, 1, 0]));
  }
  const all = [], whole = K.merge(one);
  for (let i = 0; i < count; i++) { const g = whole.clone(); g.rotateZ(2 * Math.PI * i / count); all.push(g); if (i % 4 === 3) yield; }
  whole.dispose(); return K.merge(all);
}
// the ring they make when they turn too fast to be seen: u the angle, the way the ring turns, v 0 at the drum to 1 at the tips; its rim
// stands a little further back than its middle, as the tips do
function blur(dir, from = 0) {          // (`from`: 0 for eight blades, 0.5 for six: src/aircraft/rings.js, blurMaterial)
  const n = 40, row = v => { const r = lerp(HUB.r + 0.01, HUB.tip + 0.01, v); return Array.from({ length: n + 1 }, (_, i) => { const a = dir * 2 * Math.PI * i / n; return [Math.cos(a) * r, Math.sin(a) * r, 0.22 * v * v]; }); };
  return K.surface([row(0), row(1)], (x, y, z, v, u) => [u, from + v / 2], [0, 0, 1]);
}
// the drums: polished steel, a rolled edge front and back and two raised bands the shell is bolted by. (A turned shape looks the same however
// far it has gone round: they stand still, in the skin's own mesh.)
// Their steel, and the cone's coat, are painted on the sheet behind the body (`paint.zones` in pa60.js), the way round them unrolled: one flat patch
// of polish read as chrome. Two halves, the upper one on the sheet's upper side and the lower one on its lower.
export const ROUND = 0.8;          // half the way round, as metres on the sheet
const unrolled = (line, n, C) => [1, -1].map(up => K.surface(line.map(([z, R]) => Array.from({ length: n / 2 + 1 }, (_, c) => { const a = 2 * Math.PI * c / n; return [Math.cos(a) * R, HUB.y + up * Math.sin(a) * R, z]; })), (x, y, z, v, u) => (up > 0 ? K.uvTop : K.uvBottom)(ROUND * (1 - 2 * u), z), null, C));
function drum(z, long, n) {
  const h = long / 2, r = HUB.r, band = d => (K.GRADE.plain ? [] : [[d - 0.014, r], [d - 0.008, r + 0.009], [d + 0.012, r]]);
  const line = n < 11 ? [[-h, r], [h, r]] : [[-h, r - 0.09], [-h, r - 0.016], [-h + 0.02, r], ...band(-h + 0.09), [h - 0.02, r], [h, r - 0.016], [h, r - 0.09]];
  return unrolled(line.map(([d, R]) => [z + d, R]), n, [0, HUB.y, z]);
}
export function* rings({ far = false } = {}) {
  const n = far ? 8 : K.GRADE.plain ? 14 : 32, still = [...drum(HUB.A, 0.88, n), ...drum(HUB.B, 0.86, n)];
  if (far) return { still: [...still, ...[HUB.A, HUB.B].flatMap(z => [0, 1, 2, 3].map(i => { const a = i * Math.PI / 4, w = 0.16, x = Math.cos(a), y = Math.sin(a); return K.surface([[-1, 1].map(k => [x * HUB.tip * k, HUB.y + y * HUB.tip * k, z - w]), [-1, 1].map(k => [x * HUB.tip * k, HUB.y + y * HUB.tip * k, z + w])], K.DARK_UV, [-y, x, 0]); }))] };
  yield;
  const bladesA = yield* blades(8, 1);
  yield;
  const bladesB = yield* blades(6, -1);
  return { still, bladesA, bladesB, blurA: blur(1), blurB: blur(-1, 0.5) };
}

// Behind the drums: a fixed cone in two laps, and in its blunt end a small dark vent (oil cooler, bearing air). Nothing burns in it: it wears
// the aircraft's own coat (`skin`), and only its end is bare metal (it was all burnt metal, and read as a jet pipe with its mouth stopped up).
export function tailCone({ far = false } = {}) {
  const z0 = HUB.B + 0.45, exit = 7.1, n = far ? 8 : K.GRADE.plain ? 14 : 28, C = [0, HUB.y, 6.6];
  const ring = (z, r) => Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n; return [Math.cos(a) * r, HUB.y + Math.sin(a) * r, z]; });
  const uv = (z, u) => [0.03 + 0.05 * Math.abs(((u * 9) % 1) * 2 - 1), lerp(0.7, 0.96, (z - z0) / (exit - z0))];
  const line = far ? [[z0, 0.47], [exit, 0.12]] : [[z0, 0.38], [z0 + 0.002, 0.476], [z0 + 0.02, 0.486], [6.42, 0.468], [6.56, 0.43], [6.562, 0.422], [6.74, 0.35], [6.92, 0.25], [7.04, 0.165], [exit, 0.13], [exit + 0.004, 0.118]];
  const split = far ? 1 : line.findIndex(([z]) => z >= 7.04), skin = far ? [] : unrolled(line.slice(0, split + 1), n, C), shell = [K.surface((far ? line : line.slice(split)).map(([z, r]) => ring(z, r)), (x, y, z, v, u) => uv(z, u), null, C)];
  const bore = K.surface([ring(exit + 0.004, 0.118), ring(exit - 0.03, 0.108), ring(exit - 0.34, 0.1)], (x, y, z, v, u) => [u * 7, v], null, C, true);
  const disc = new THREE.CircleGeometry(0.1, far ? 6 : 16); disc.translate(0, HUB.y, exit - 0.33);
  const dark = far ? [] : [K.surface([ring(HUB.B - 0.5, 0.42), ring(z0 + 0.03, 0.42)], K.DARK_UV, null, [0, HUB.y, HUB.B]), K.surface([ring(HUB.A - 0.6, 0.42), ring(HUB.A + 0.5, 0.42)], K.DARK_UV, null, [0, HUB.y, HUB.A])];          // (the axle, seen only in the gaps between the drums)
  return { skin, shell, bore, disc, dark, exit };
}
