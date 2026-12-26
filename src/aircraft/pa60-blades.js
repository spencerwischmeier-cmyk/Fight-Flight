// The Nettle's two rings of blades, the drums they stand on and the cone behind them (round 15).
//   rings({ far })     a generator (a few milliseconds a step): { still (the drums, where they stand), bladesA, bladesB, blurA, blurB (each built round its hub) }
//   tailCone({ far })  the fixed cone behind the rear drum with the little vent in its end
// A blade is a scimitar: it leans forward out of its root, then sweeps back to a narrow tip, and twists from nearly fore-and-aft at the
// drum to half across the way it flies at the tip. Its front edge is a strip of bare worn metal, its last few centimetres are yellow.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';

const { DEG, lerp } = K;
export const HUB = { y: 0.5, r: 0.5, A: 4.98, B: 5.88, tip: 1.96 };

const RS = [0, 0.12, 0.3, 0.5, 0.7, 0.86, 0.95, 1], US = [0, 0.06, 0.28, 0.64, 1];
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
// one ring of them as the material `blade` wants it: u 0 at the front edge to 1 at the back one, v 0 at the drum to 1 at the tip. Round the
// foot of each a collar it can twist in.
function* blades(count, dir) {
  const rows = bladeRows(dir), C = rows[0].length, mid = US.length - 1, r = HUB.r;
  const one = [K.surface(rows, (x, y, z, v, c) => [US[Math.abs(Math.round(c * (C - 1)) - mid)], RS[Math.round(v * (RS.length - 1))]], null, rows[3].reduce((a, p) => a.map((q, i) => q + p[i] / C), [0, 0, 0]))];
  if (!K.GRADE.plain) {
    const ring = (R, up) => Array.from({ length: 10 }, (_, c) => { const q = 2 * Math.PI * c / 9, b = Math.cos(q) * R / r; return [Math.sin(b) * (r + up), Math.cos(b) * (r + up), Math.sin(q) * R * 1.12]; });
    one.push(K.surface([ring(0.185, -0.006), ring(0.172, 0.016), ring(0.13, 0.022), ring(0.092, 0.075)], () => [0.5, 0.01], [0, 1, 0]));
  }
  const all = [], whole = K.merge(one);
  for (let i = 0; i < count; i++) { const g = whole.clone(); g.rotateZ(2 * Math.PI * i / count); all.push(g); if (i % 4 === 3) yield; }
  whole.dispose(); return K.merge(all);
}
// the ring they make when they turn too fast to be seen: u the angle, the way the ring turns, v 0 at the drum to 1 at the tips; its rim
// stands a little further back than its middle, as the tips do
function blur(dir) {
  const n = 40, row = v => { const r = lerp(HUB.r + 0.01, HUB.tip + 0.01, v); return Array.from({ length: n + 1 }, (_, i) => { const a = dir * 2 * Math.PI * i / n; return [Math.cos(a) * r, Math.sin(a) * r, 0.22 * v * v]; }); };
  return K.surface([row(0), row(1)], (x, y, z, v, u) => [u, v], [0, 0, 1]);
}
// the drums: polished steel, a rolled edge front and back and two raised bands the shell is bolted by. (A turned shape looks the same however
// far it has gone round: they stand still, in the skin's own mesh.)
const STEEL = () => [0.605, 0.975];          // the bare steel on the paint sheet (jet-paint.js)
function drum(z, long, n) {
  const h = long / 2, r = HUB.r, band = d => (K.GRADE.plain ? [] : [[d - 0.014, r], [d - 0.008, r + 0.009], [d + 0.012, r]]);
  const line = [[-h, r - 0.09], [-h, r - 0.016], [-h + 0.02, r], ...band(-h + 0.09), [h - 0.02, r], [h, r - 0.016], [h, r - 0.09]];
  return K.surface(line.map(([d, R]) => Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n; return [Math.cos(a) * R, HUB.y + Math.sin(a) * R, z + d]; })), STEEL, null, [0, HUB.y, z]);
}
export function* rings({ far = false } = {}) {
  const n = far ? 8 : K.GRADE.plain ? 14 : 32, still = [drum(HUB.A, 0.88, n), drum(HUB.B, 0.86, n)];
  if (far) return { still: [...still, ...[HUB.A, HUB.B].flatMap(z => [0, 1, 2, 3].map(i => { const a = i * Math.PI / 4, w = 0.16, x = Math.cos(a), y = Math.sin(a); return K.surface([[-1, 1].map(k => [x * HUB.tip * k, HUB.y + y * HUB.tip * k, z - w]), [-1, 1].map(k => [x * HUB.tip * k, HUB.y + y * HUB.tip * k, z + w])], K.DARK_UV, [-y, x, 0]); }))] };
  yield;
  const bladesA = yield* blades(8, 1);
  yield;
  const bladesB = yield* blades(6, -1);
  return { still, bladesA, bladesB, blurA: blur(1), blurB: blur(-1) };
}

// Behind the drums: a fixed cone of bare metal in two laps, and in its blunt end a small dark vent (oil cooler, bearing air).
export function tailCone({ far = false } = {}) {
  const z0 = HUB.B + 0.45, exit = 7.1, n = far ? 8 : K.GRADE.plain ? 14 : 28, C = [0, HUB.y, 6.6];
  const ring = (z, r) => Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n; return [Math.cos(a) * r, HUB.y + Math.sin(a) * r, z]; });
  const uv = (z, u) => [0.03 + 0.05 * Math.abs(((u * 9) % 1) * 2 - 1), lerp(0.12, 0.8, (z - z0) / (exit - z0))];
  const line = far ? [[z0, 0.47], [exit, 0.12]] : [[z0, 0.38], [z0 + 0.002, 0.476], [z0 + 0.02, 0.486], [6.42, 0.468], [6.56, 0.43], [6.562, 0.422], [6.74, 0.35], [6.92, 0.25], [7.04, 0.165], [exit, 0.13], [exit + 0.004, 0.118]];
  const shell = [K.surface(line.map(([z, r]) => ring(z, r)), (x, y, z, v, u) => uv(z, u), null, C)];
  const bore = K.surface([ring(exit + 0.004, 0.118), ring(exit - 0.03, 0.108), ring(exit - 0.34, 0.1)], (x, y, z, v, u) => [u * 7, v], null, C, true);
  const disc = new THREE.CircleGeometry(0.1, far ? 6 : 16); disc.translate(0, HUB.y, exit - 0.33);
  const dark = far ? [] : [K.surface([ring(HUB.B - 0.5, 0.42), ring(z0 + 0.03, 0.42)], K.DARK_UV, null, [0, HUB.y, HUB.B]), K.surface([ring(HUB.A - 0.6, 0.42), ring(HUB.A + 0.5, 0.42)], K.DARK_UV, null, [0, HUB.y, HUB.A])];          // (the axle, seen only in the gaps between the drums)
  return { shell, bore, disc, dark, exit };
}
