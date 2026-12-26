// The SV-21 Foxglove: a quiet striker that breathes through its back (round 15), won with the medal 'clear-hard-frost'.
// An invented design (docs/AIRCRAFT.md is the contract; the pieces come from src/airframe-kit.js and foes-kit.js). What says
// "this one and no other": one sharp edge all the way round; the air goes in ON TOP, over the pilot's shoulders,
// through two mouths under one saw-toothed lip, either side of the spine the glass runs on into (round 16: the back is one line
// from the nose to the slit); the wing's back edge is a zigzag; two all-moving tails lie at 35
// degrees; the fire comes out of a slit between them and runs over a deck of tiles that ends in a point.
// (The tiles, the slats, the soot in the mouths and the slit are PAINT: made of pieces, they flickered from the chase camera.)
// Seen from above there are only two directions on the whole aircraft: every edge lies at 52 degrees, one way or the other
// (SWEEP metres back for a metre out), the teeth of the mouth, of the slit and of the doors too. That is how it hides.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { sawFrame, slats, diamond, plateau } from './sv21-parts.js';
import { throat } from './throat.js';

const { DEG, lerp, clamp } = K, { ramp } = F;
const SWEEP = Math.tan(52 * DEG);
// how far a point `x` metres out lies behind the tip of its tooth: teeth `wide` metres across, one of them on the middle line
const tooth = (x, wide) => SWEEP * Math.abs(x - Math.round(x / wide) * wide);
// a smooth line through [z, value] pairs
const curve = list => z => { let i = 0; while (i < list.length - 2 && z > list[i + 1][0]) i++; const a = list[i], b = list[i + 1], t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1), s = j => { const p = list[Math.max(0, j - 1)], q = list[Math.min(list.length - 1, j + 1)]; return (q[1] - p[1]) / (q[0] - p[0]) * (b[0] - a[0]); }; const t2 = t * t, t3 = t2 * t; return a[1] * (2 * t3 - 3 * t2 + 1) + s(i) * (t3 - 2 * t2 + t) + b[1] * (3 * t2 - 2 * t3) + s(i + 1) * (t3 - t2); };

// ---- the body: flat facets at the nose (a and b near 1: the skin runs straight from the spine to the edge), rounder toward
// the middle, and a tail that comes to a point between the tails, its edges parallel to the wing's
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-7.9, 0.02, -0.07, -0.11, -0.09, 1.2, 0.95],
  [-7.4, 0.27, 0.04, -0.21, -0.085, 1.2, 0.95],
  [-6.5, 0.62, 0.235, -0.35, -0.08, 1.2, 0.98],
  [-5.3, 0.98, 0.42, -0.49, -0.07, 1.3, 1.02],
  [-3.9, 1.29, 0.54, -0.61, -0.07, 1.5, 1.08],
  [-2.4, 1.50, 0.60, -0.70, -0.07, 1.7, 1.12],
  [-0.6, 1.62, 0.60, -0.74, -0.07, 1.8, 1.15],
  [1.4, 1.62, 0.56, -0.73, -0.07, 1.8, 1.12],
  [3.2, 1.50, 0.47, -0.62, -0.07, 1.9, 1.05],
  [4.6, 1.36, 0.36, -0.44, -0.07, 2.1, 0.95],          // (the edge keeps to the wing's own height for as long as there is wing: or the join between them crumples)
  [5.75, 1.20, 0.22, -0.25, -0.04, 2.3, 0.85],
  [6.5, 0.62, 0.115, -0.11, -0.005, 2.4, 0.8],
  [7.25, 0.03, 0.022, -0.012, 0.005, 2.4, 0.8],
];
const NOSE_Z = -7.9, TAIL_Z = 7.25;
// the floor the fire runs over, from inside the pipe out to the point of the tail; and the slit's own sizes
const SLIT = { x: 0.66, h: 0.135, end: 5.32, hinge: 4.62, disc: 3.3 }, DECK = curve([[3.0, -0.10], [4.0, 0.03], [5.0, 0.12], [5.8, 0.115], [6.6, 0.062], [7.25, 0.018]]);
// Two facets a side ahead of the wing: up from the edge at a slant, then nearly level to the spine; the crease between them fades out as the wing begins
const FACET = (u, h) => { const a = h * (1 - 0.30 * u), b = h * 2.05 * (1 - u), k = 0.035 * h + 1e-4, d = (a - b) / k; return b + k * (d > 30 ? 0 : d < -30 ? d : -Math.log(1 + Math.exp(-d))) + (d > 30 ? 0 : 0); };
const BELLY = [3.4, 0.9];
const PLAIN = K.makeBody(KEYS, null, BELLY);
const FLOOR = z => PLAIN.topY(z, 0) - 0.25;                                          // the trough's floor
// What only the station decides, kept for the last few (a row of points asks for the same one again and again):
//   t  how much of the trough the mouth lies in there is here; its sides come up between 0.74 and 1.12 m out
//   d  the deck: sunk from inside the pipe to the tail's point, where it runs out level with the skin
//   f  how far the nose's facets still hold
const station = () => ({ z: NaN, c: null, t: 0, d: 0, f: 0, floor: 0, deck: 0 }), seen = [station(), station(), station(), station()]; let turn = 0, last = seen[0];
const here = z => {
  if (last.z === z) return last;
  for (let i = 0; i < 4; i++) if (seen[i].z === z) return last = seen[i];
  const h = last = seen[turn]; turn = (turn + 1) & 3; h.z = z; h.c = PLAIN.fus(z);
  h.t = ramp(-3.0, -1.95, z) * (1 - ramp(0.2, 1.2, z)); h.d = ramp(1.6, 3.0, z); h.f = 1 - ramp(-4.2, -0.8, z);
  h.floor = h.t ? FLOOR(z) : 0; h.deck = h.d ? DECK(z) : 0; return h;
};
const BODY = K.makeBody(KEYS, (z, x, u) => {
  const h = here(z), ax = Math.abs(x), t = h.t && ax < 1.12 ? h.t * (1 - ramp(0.74, 1.12, ax)) : 0, d = h.d && ax < 0.8 ? h.d * (1 - ramp(0.7, 0.8, ax)) : 0;
  if (!t && !d && !h.f) return 0;
  const { c } = h, y = c.yc + (c.yt - c.yc) * Math.max(0, 1 - u ** c.a) ** c.b;
  return (h.f ? (c.yc + FACET(u, c.yt - c.yc) - y) * h.f * (1 - t) : 0) + (t ? (h.floor - y) * t : 0) + (d ? Math.min(0, h.deck - y) * d : 0);
}, BELLY);

// ---- the spine (round 16): the glass runs on into a ridge that reaches the cowl and carries its roof, so that the back is ONE line from
// the nose to the slit; the air goes in either side of it, over the pilot's shoulders. (Before, the glass was a bubble, then came a dip, then a hump.)
const SPINE = curve([[-3.6, 0.895], [-3.0, 0.888], [-2.3, 0.884], [-1.7, 0.880], [-0.9, 0.875], [0, 0.87]]);
const spineY = (z, x) => { const y = BODY.topY(z, x), k = ramp(-3.75, -2.5, z) * (1 - ramp(-0.9, 0, z)), u = Math.abs(x) / 0.265; return k && u < 2 ? y + Math.max(0, SPINE(z) - BODY.topY(z, 0)) * k * (Math.exp(-(u ** 2.6)) - 0.0024 * u) : y; };

// ---- the glass: low, one piece
const CAN = K.hood({ topY: spineY, z0: -6.75, z1: -2.2, crown: [-4.5, 1.05], wide: [-4.75, 0.48], end: [-3.45, 0.95, 0.38], lean: 25, bend: 0.8, blunt: 0.72, tail: 0.34 });
const BOW_Z = -5.42, EYE = [0, 0.735, -5.02], HEAD = [0, 0.755, -4.67];

// ---- the cowl over the mouth, the engine and the slit: a hood of skin on the body's back
const LIP_Z = -1.72, TEETH = 0.68, LIP_X = 1.02, CROWN = curve([[-1.8, 0.888], [-1.0, 0.908], [0.2, 0.90], [2.0, 0.80], [3.4, 0.665], [4.7, 0.52]]);
const COWL_X = curve([[-1.8, LIP_X], [-0.6, 1.13], [1.6, 1.16], [3.4, 1.0], [4.7, 0.88]]);
const THROAT = throat({ x: 4.3, z: -8.4 });      // (beside the nose, where the sheet is empty)
const lipZ = x => LIP_Z + tooth(x, TEETH), cowlEnd = x => SLIT.hinge + 0.02 + 0.5 * tooth(x, TEETH / 2);
function cowlY(z, x) {
  const u = Math.min(1, Math.abs(x) / COWL_X(z)), box = Math.max(1 - ramp(-1.8, -0.3, z), ramp(3.4, 4.7, z)), n = lerp(2.3, 5, box) + 4 * ramp(3.5, 4.6, z), m = lerp(1.9, 0.75, box);
  const base = PLAIN.topY(z, x), edge = BODY.topY(z, COWL_X(z) * Math.sign(x || 1)), foot = lerp(base, edge, u * u);
  const y = foot + (CROWN(z) - PLAIN.topY(z, 0)) * (1 - u ** n) ** m;
  return u < 0.999 ? Math.max(y, BODY.topY(z, x) + 0.009) : edge - 0.03;          // (always a hair above the body's skin until the seam itself: no ragged line where they meet)
}
const topY = (z, x) => (z > lipZ(x) && z < cowlEnd(x) && Math.abs(x) < COWL_X(z) ? Math.max(BODY.topY(z, x), cowlY(z, x)) : BODY.topY(z, x));
const across = [0, 1 / 6, 1 / 3, 1 / 2, 2 / 3, 0.79, 0.88, 0.95, 1], COLS = [...across.slice(1).reverse().map(u => -u), ...across];
function cowl(far) {
  const us = far ? [-1, -2 / 3, 0, 2 / 3, 1] : COLS, N = far ? 4 : 22, rows = [];
  for (let r = 0; r <= N; r++) {
    const t = (r / N) ** (far ? 1 : 1.15);
    rows.push(us.map(u => { const xl = u * LIP_X, xe = u * COWL_X(4.7); let z = lerp(lipZ(xl), cowlEnd(xe), t); const x = u * COWL_X(z); return [x, cowlY(z, x), z]; }));
  }
  const outer = K.surface(rows, F.up, [0, 1, 0]);
  if (far) return { skin: [outer], dark: [K.surface([us.map(u => [u * LIP_X * 0.94, cowlY(LIP_Z + 0.3, u * LIP_X * 0.94) - 0.03, lipZ(u * LIP_X) + 0.02]), us.map(u => [u * LIP_X * 0.94, BODY.topY(-1.6, u * LIP_X * 0.94) + 0.01, lipZ(u * LIP_X) + 0.02])], K.DARK_UV, [0, 0, -1])] };
  // where it runs into the body it takes over the body's own light, so no line shows
  { const n = outer.attributes.normal, C = us.length; for (let r = 3; r < N; r++) for (const c of [0, C - 1]) { const [x, , z] = rows[r][c], a = Math.acos(clamp(x / BODY.fus(z).w, -1, 1)), b = K.bodyNormal(BODY, z, a, true); n.setXYZ(r * C + c, b[0], b[1], b[2]); } }
  // the lip: rolled over like the edge of a sheet, 3 cm thick, then the mouth's roof; painted for a hand's width, then dark
  const roof = (z, u, sink) => { const x = u * LIP_X * 0.965, e = Math.abs(u) > 0.97; return [x, e ? BODY.topY(z, x) - 0.012 : Math.max(BODY.topY(z, x) + 0.004, cowlY(z, u * COWL_X(z)) - sink), z]; };
  const lip = [[0, 0], [-0.016, 0.012], [-0.018, 0.024], [0.0, 0.036], [0.06, 0.042], [0.2, 0.05]].map(([dz, sink], i) => us.map((u, c) => (i ? roof(lipZ(u * LIP_X) + (dz < 0 ? dz * (1 - Math.abs(u) ** 6) : dz), u, sink) : rows[0][c])));
  const last = lip[lip.length - 1], deep = [0.5, 0.95].map(d => us.map(u => { const p = roof(LIP_Z + d + 0.36, u, 0.07 + 0.05 * d); return [p[0] * 0.95, p[1] - (Math.abs(u) > 0.9 ? 0.05 : 0), p[2]]; }));
  const skin = [outer, K.surface(lip.slice().reverse(), F.up, null, [0, -3, -1.4], true, 2)], floor = d => us.map(u => { const x = u * LIP_X * 0.965, z = lipZ(u * LIP_X) + d; return [x, BODY.topY(z, x) + 0.006, z]; });
  // the first metre inside wears the coat still, sootier a hand at a time until nothing is left of it (throat.js): roof, floor and the back wall
  const sooty = (geo, k = 0) => F.painted(geo, (x, y, z) => THROAT.uv((z - lipZ(clamp(x, -LIP_X, LIP_X)) - 0.03) / 0.72 + k, 0.5 + x / LIP_X / 2)), black = () => THROAT.uv(1), dark = [], plain = K.GRADE.plain;
  const roofs = [last, ...deep], floors = [...(plain ? [floor(0.2)] : [floor(0.02), floor(0.2), floor(0.42)]), floor(0.66), us.map(u => { const x = u * LIP_X * 0.9; return [x, BODY.topY(-0.3, x) + (Math.abs(u) > 0.9 ? -0.03 : 0.006), -0.3]; })], back = [deep[1], deep[1].map(p => [p[0], BODY.topY(p[2], p[0]), p[2]])];
  if (plain) dark.push(K.surface(roofs, K.DARK_UV, [0, -1, 0]), K.surface(floors, K.DARK_UV, [0, 1, 0]), K.surface(back, K.DARK_UV, [0, 0, -1]));
  else skin.push(sooty(K.surface(roofs, black, [0, -1, 0]), 0.12), sooty(K.surface(floors, black, [0, 1, 0])), K.surface(back, black, [0, 0, -1]));
  // the spine between the two mouths, from under the glass's end to where the roof has come down over it; inside, it goes into the dark with the rest
  {
    const zs = plain ? [-3.75, -3.0, -2.4, -1.8, -1.2, -0.7] : [-3.76, -3.45, -3.2, -2.95, -2.7, -2.45, -2.2, -1.95, -1.75, -1.6], xs = plain ? [0, 0.2, 0.34, 0.54] : [0, 0.08, 0.15, 0.21, 0.27, 0.33, 0.4, 0.47, 0.54], all = [...xs.slice(1).reverse().map(x => -x), ...xs], C = all.length;
    const ridge = (rows, uv) => { const g = K.surface(rows.map(z => all.map(x => [x, Math.abs(x) > 0.53 ? BODY.topY(z, x) - 0.004 : spineY(z, x) + 0.002, z])), uv, [0, 1, 0]), N = g.attributes.normal, e = 4e-3; rows.forEach((z, r) => all.forEach((x, c) => { const nx = -(spineY(z, x + e) - spineY(z, x - e)) / (2 * e), nz = -(spineY(z + e, x) - spineY(z - e, x)) / (2 * e), l = Math.hypot(nx, 1, nz); N.setXYZ(r * C + c, nx / l, 1 / l, nz / l); })); return g; };
    skin.push(ridge(zs, F.up)); if (!plain) skin.push(ridge([-1.6, -1.4, -1.15, -0.8, -0.4], (x, y, z) => THROAT.uv(0.1 + (z + 1.6) / 0.6, 0.5 + x)));
  }
  return { skin, dark };
}

// ---- the wing: one straight front edge; behind, a zigzag whose legs lie along the two front edges
// (round 16: level as far as the zigzag, then it bends down in two folds and runs on five and a half degrees below level: high shoulders and low
// tips, where a flat wing seen from behind was one ruled line)
const WING_Y = -0.07, DROOP = [[2.55, 0], [3.15, 0.02], [3.9, 0.085], [6.2, 0.315]], wingY = x => { let i = 0; while (i < 2 && x > DROOP[i + 1][0]) i++; const a = DROOP[i], b = DROOP[i + 1]; return WING_Y - Math.max(0, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); };
const LE = x => -2.3 + (x - 1.3) * SWEEP, TIP_X = 6.2, CUT_X = 5.65;          // (round 17: the outer wing and the tails grow narrower outward: of one width to the end they were boards)
const BACK = [[1.1, 4.88], [2.55, 4.88 - 1.45 * SWEEP], [3.15, 4.88 - 0.85 * SWEEP], [3.9, 4.88 - 1.6 * SWEEP], [CUT_X, 4.88 - 1.6 * SWEEP + (CUT_X - 3.9) * SWEEP * 0.826], [TIP_X, LE(TIP_X) + 0.01]];
const TE = x => { let i = 0; while (i < BACK.length - 2 && x > BACK[i + 1][0]) i++; const a = BACK[i], b = BACK[i + 1]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
const THICK = [0.40, 0.235, 0.20, 0.135, 0.105, 0.03];
const wingAt = sign => x => { let i = 0; while (i < BACK.length - 2 && x > BACK[i + 1][0]) i++; const f = clamp((x - BACK[i][0]) / (BACK[i + 1][0] - BACK[i][0]), 0, 1), zl = LE(x); return { le: [sign * x, wingY(x), zl], te: [sign * x, wingY(x), Math.max(zl + 0.05, TE(x))], t: lerp(THICK[i], THICK[i + 1], f), s: x }; };
const FLAP = { a: 1.62, b: 2.48, frac: st => 1 - 0.62 / K.chordOf(st) }, ELEVON = { a: 3.98, b: 5.42, frac: st => 1 - 0.52 / K.chordOf(st) };

// ---- the tails: 35 degrees up from level, each turning whole; the same swept leg and the same cut end as the wing's
const LIE = 35 * DEG, ROOT = [0.99, 0.13], U = Math.cos(LIE), TLE = 4.0, TCH = 2.12, TIP_U = 2.36, SLIM = 0.66, CUT_U = (2 * TIP_U * SWEEP - TCH) / SWEEP / (1 + SLIM), TAIL_TE = u => TLE + TCH + u * SWEEP * SLIM;
const TAILS = [[0.05, TLE + 0.3, TAIL_TE(0.05)], [0.3, TLE + 0.3 * SWEEP, TAIL_TE(0.3)], [CUT_U, TLE + CUT_U * SWEEP, TAIL_TE(CUT_U)], [TIP_U, TLE + TIP_U * SWEEP, TLE + TIP_U * SWEEP + 0.05]];
const tailAt = sign => { const at = F.finSections(sign, ROOT, Math.PI / 2 - LIE, TAILS.map(([u, a, b], i) => [u / U, a, b, [0.072, 0.07, 0.055, 0.055][i]])); return at; };
const PIVOT_Z = TLE + 1.35, TAIL_LE = x => TLE + (x - ROOT[0]) * SWEEP;

// two weapon bays side by side under the duct, one long and one short missile in each
const BAYS = [1, -1].map(s => ({ x0: s > 0 ? 0.05 : -1.12, x1: s > 0 ? 1.12 : -0.05, z0: -2.5, z1: 1.95, deep: 0.62, saw: 0.535 / 2 * SWEEP }));

// ---- the slit
const box = (y, z, w, h, round, n) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n, c = Math.cos(a), s = Math.sin(a), q = Math.abs(c) < 1e-9 ? 0 : Math.sign(c) * Math.abs(c) ** round, p = Math.abs(s) < 1e-9 ? 0 : Math.sign(s) * Math.abs(s) ** round; return [q * w, y + p * h, z]; });
const burnt = (x, y, z) => [0.06 + 0.38 * Math.abs((x * 0.9) % 1), clamp(0.42 + 0.5 * (z - 4.2) / 1.3, 0.02, 0.98)];
const MID = DECK(SLIT.disc) + 0.282, slitY = z => DECK(z) + SLIT.h + 0.008;
function slit(far) {
  const n = far ? 8 : 32, { x: W, h: H, end, disc: Z } = SLIT, y = slitY(end), shell = [], dark = [], cheeks = [];
  const bore = K.surface(far ? [box(y, end - 0.1, W - 0.02, H, 0.3, n), box(MID, Z, 0.58, 0.27, 0.8, n)]
    : [[4.88, W - 0.016, H + 0.006, 0.19], [4.7, W - 0.02, H + 0.006, 0.26], [4.2, W - 0.05, 0.175, 0.45], [3.7, 0.58, 0.24, 0.7], [Z, 0.58, 0.27, 0.8], [Z + 0.004, 0.3, 0.14, 1]].map(([z, w, h, q]) => box(DECK(z) + h + 0.012, z, w, h, q, n)), (px, py, pz, v, u) => [u * 7, v], null, [0, MID + 0.04, 4.2], true);
  const disc = new THREE.CircleGeometry(1, far ? 10 : 24); disc.scale(0.58, 0.27, 1); disc.translate(0, MID, Z + 0.01);
  if (far) shell.push(K.surface([box(y, 4.6, W + 0.04, H + 0.05, 0.4, n), box(y, end, W + 0.02, H + 0.02, 0.3, n)], burnt, null, [0, y, 4.9]));
  else {
    // a cheek each side carries the lid's hinge: its inner wall is bare metal, its outside the body's own skin run up to it, and it dies away along the deck
    for (const s of [1, -1]) {
      const h0 = z => cowlY(z, W) - DECK(z), line = [[4.4, h0(4.4) - 0.03], [4.64, h0(4.64) - 0.012], [4.9, h0(4.66) - 0.012 + 0.1 * (0.3 - h0(4.66))], [5.3, 0.30], [5.62, 0.15], [5.86, 0.045], [5.97, 0.012], [6.0, -0.05]], x = W + 0.004, foot = z => lerp(0.90, 0.82, ramp(4.4, 5.9, z)), top = ([z, h]) => DECK(z) + h;
      shell.push(K.surface(line.map(q => [0, 0.5, 1].map(k => [s * x, lerp(DECK(q[0]) - 0.02, top(q), k), q[0]])), burnt, [-s, 0, 0]));
      // (it lies a finger proud of the skin to its very end, then goes under all at once: skimming it, it came through in rags)
      const outer = K.surface(line.map((q, r) => [0, 0.05, 0.14, 0.35, 0.6, 0.82, 1].map(k => {
        const px = lerp(x, foot(q[0]), k), z = q[0] - (r > 4 ? (px - x) * SWEEP * 0.95 : 0), y = BODY.topY(z, foot(z)), e = clamp((k - 0.1) / 0.9, 0, 1), up = 1 - e * e * (3 - 2 * e);          // (its end lies along one of the two directions, like every edge)
        return [s * px, r === line.length - 1 ? Math.min(BODY.topY(z, px), DECK(z) + 0.02) - 0.05 : k < 1 ? Math.max(BODY.topY(z, px) + 0.011, lerp(y, top(q), up)) : y - 0.012, z];
      })), F.up, [0, 1, 0]);
      { const N = outer.attributes.normal; line.forEach(([z], r) => { const b = K.bodyNormal(BODY, z, Math.acos(s * foot(z) / BODY.fus(z).w), true); N.setXYZ(r * 7 + 6, b[0], b[1], b[2]); }); }
      cheeks.push(outer);
    }
    const cone = new THREE.ConeGeometry(0.15, 0.45, 12); cone.rotateX(Math.PI / 2); cone.translate(0, MID, Z + 0.24); dark.push(K.flat(cone));
    // (the floor under the lid: soot upon soot toward the engine, over whatever the painter wrote there)
    { const zs = [5.12, 4.98, 4.84, 4.6], xs = [-1, -0.5, 0, 0.5, 1].map(k => k * (W - 0.004)); cheeks.push(F.painted(K.surface(zs.map(z => xs.map(px => [px, BODY.topY(z, px) + 0.004, z])), F.up, [0, 1, 0]), (px, py, z) => THROAT.uv(0.52 + (5.12 - z) * 1.2, 0.5 + px * 0.7))); }
    for (const [w, h] of [[0.44, 0.2], [0.27, 0.12]]) dark.push(K.surface([box(MID, Z + 0.3, w + 0.025, h + 0.018, 1, 20), box(MID, Z + 0.32, w, h, 1, 20), box(MID, Z + 0.3, w - 0.025, h - 0.018, 1, 20)], K.DARK_UV, [0, 0, 1]));      // the flame holder
    for (const x of [-0.33, 0, 0.33]) cheeks.push(F.painted(F.box(0.014, 0.26, 0.5, x, slitY(4.7), 4.75), (px, y, z) => THROAT.uv(0.7 + (5 - z) * 0.6, 0.5 + x)));      // three thin vanes: nobody sees the turbine from behind
  }
  return { shell, bore, disc, dark, cheeks };
}
// The lid of the slit: the cowl's own skin carried on to a saw-toothed edge, hinged under the cowl's end. It lifts a little in full burner.
const LID_O = [0, 0.465, SLIT.hinge];
function lid() {
  const xs = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map(k => k * (SLIT.x - 0.012)), W = 2 * (SLIT.x - 0.012) / 4, end = x => SLIT.end - 0.3 + 0.3 * (1 - tooth(x, W) / (SWEEP * W / 2)) - 0.02;
  // (at the hinge it has the cowl's own arch, at its teeth it is flat: no corner of it stands out over the shoulders)
  const y = (z, x) => lerp(cowlY(4.6, x) - 0.012, slitY(5.3) + SLIT.h + 0.03, ramp(0, 1, clamp((z - 4.6) / 0.66, 0, 1)));
  const ts = [0, 0.04, 0.35, 0.7, 1], outer = ts.map(t => xs.map(x => { const z = lerp(4.58, end(x), t); return [x, y(z, x) - (t ? 0 : 0.03), z]; }));
  const straw = (x, y, z) => [0.06 + 0.38 * Math.abs((x * 0.9) % 1), clamp(0.32 + 0.34 * (z - 4.58) / 0.74, 0.02, 0.7)], g = K.merge([K.slab(outer, 0.026, straw, [0, 1, 0])]);          // (round 17: straw and bronze, not the black of a pipe's very lip: from the chase camera it was a hole in the back)
  g.translate(-LID_O[0], -LID_O[1], -LID_O[2]);
  return g;
}

// ---- the paint's outlines: strips along the edges, saw-toothed seams
// a seam from side to side: teeth `wide` across from x0 to x1, their tips at z (aft 1: they point back)
const seam = (x0, x1, z, wide = 0.3, aft = -1) => { const n = Math.max(2, Math.round((x1 - x0) / (wide / 2))), w = (x1 - x0) / n; return Array.from({ length: n + 1 }, (_, i) => [x0 + w * i, z + (i & 1 ? 0 : -aft * w * SWEEP)]); };
// a door or a panel: long sides straight along the flow, both ends saw-toothed
const hatch = (x0, x1, z0, z1, wide = 0.3) => ({ pts: [...seam(x0, x1, z0, wide, -1), ...seam(x0, x1, z1, wide, 1).reverse()], closed: true });
// a strip along a line of the wing, from `a` to `b` metres behind it
const along = (line, x0, x1, a, b) => [[x0, line(x0) + a], [x1, line(x1) + a], [x1, line(x1) + b], [x0, line(x0) + b]];
// the deck behind the slit: ceramic tiles, painted (round 16: laid as real pieces, their joints were a black and white speckle from the chase camera;
// painted, they melt into one scorched trough with the distance, as tiles do in a photograph). Its outline, `d` metres in from the tail's edge
const deckLine = d => { const zs = [4.7, 5.9, 6.1, 6.3, 6.5, 6.7, 6.9, 7.06], x = z => Math.max(0.02, Math.min(0.655, BODY.fus(z).w - d)); return [...zs.map(z => [x(z), z]), ...zs.slice().reverse().map(z => [-x(z), z])]; };
// the whole front edge in one line, from the nose along the body's sharp side and the blade ahead of the wing to the wing's tip: [x, z]
const EDGE = [...[-7.85, -7.4, -6.9, -6.4, -5.8, -5.2, -4.6, -4.0, -3.4].map(z => [BODY.fus(z).w, z]), [1.424, -3.2], [1.698, -2.4], [1.836, -2.0], [1.92, -1.8], [2.48, -0.8], [2.9, LE(2.9)], [6.12, LE(6.12)]];
// a strip along it, from `a` to `b` metres in (square to the line; narrower toward the nose)
const rim = (a, b) => { const at = d => EDGE.map((p, i) => { const q = EDGE[Math.max(0, i - 1)], r = EDGE[Math.min(EDGE.length - 1, i + 1)], x = r[0] - q[0], z = r[1] - q[1], l = Math.hypot(x, z), k = d * (0.5 + 0.5 * clamp(i / 9, 0, 1)); return [Math.max(0.01, p[0] - z / l * k), p[1] + x / l * k]; }); return [...at(a), ...at(b).reverse()]; };

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 12 : 54, cols: far ? 9 : 35, bias: 1.1, capCols: far ? 5 : 9, uvTop: F.uvTop, uvBottom: F.uvBottom });
  const dark = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  { const c = cowl(far); skin.push(...c.skin); dark.push(...c.dark); }
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s);
    // three lengths of wing: the inner one with its flap, the zig that nothing moves on, the outer one with its elevon
    const inner = F.wingPanel({ sign: s, at, far, spans: far ? [1.1, 2.55, 3.15] : [1.1, 1.62, 2.05, 2.55, 3.15], cut: FLAP });
    skin.push(...inner.fixed);
    if (!far) {
      const blade = { x0: 0.95, x1: 2.5, ahead: 2.35 };
      const keen = x => { const st = at(x); return { ...st, t: st.t * lerp(0.16, 1, ramp(1.0, 1.75, x)) }; };          // (it starts as sharp as the body's own edge)
      skin.push(...K.fillet({ body: BODY, at: K.rooted(keen, blade.x0, blade.x1, blade.ahead), normal: [0, 1, 0], faces: [1], from: 1.1, r: 0.3, out: 0.36, fine: 0.4, to: FLAP.a - 0.05, uvUp: F.up, uvDown: F.down }));
      skin.push(...K.fillet({ body: BODY, at, normal: [0, 1, 0], faces: [-1], from: 1.1, r: 0.3, out: 0.36, fine: 0.4, to: FLAP.a - 0.05, uvUp: F.up, uvDown: F.down }));
      skin.push(...K.rootBlade({ at: keen, ...blade, uvUp: F.up, uvDown: F.down }));
    }
    if (inner.moving) { dark.push(...inner.dark); F.mover(out, 'flap' + side, inner.moving, inner.hinge.origin, inner.hinge.axis, { flap: 22 * DEG, pitch: -7 * DEG, brake: 26 * DEG, max: 34 * DEG }); }
    yield;
    const outer = F.wingPanel({ sign: s, at, far, spans: far ? [3.15, 3.9, CUT_X, TIP_X] : [3.15, 3.9, 3.98, 4.7, 5.42, CUT_X, 5.92, TIP_X], cut: ELEVON });
    skin.push(...outer.fixed);
    if (outer.moving) { dark.push(...outer.dark); F.mover(out, 'elevon' + side, outer.moving, outer.hinge.origin, outer.hinge.axis, { pitch: -9 * DEG, roll: -s * 19 * DEG, brake: -30 * DEG, max: 36 * DEG }); }
    yield;
    // the tail turns whole about a line along itself (its axis points to the right on both sides: a positive angle puts either back edge down)
    const hang = [s * (ROOT[0] + 0.04), ROOT[1] + 0.03, PIVOT_Z], n = [-s * Math.sin(LIE), Math.cos(LIE), 0];
    F.mover(out, 'tail' + side, F.allMoving({ at: tailAt(s), spans: far ? [0.3 / U, CUT_U / U, TIP_U / U] : [0.05 / U, 0.3 / U, 0.9 / U, CUT_U / U, (CUT_U + TIP_U) / 2 / U, TIP_U / U], pivot: hang, far, normal: n }), hang, [U, -s * -Math.sin(LIE), 0], { pitch: -16 * DEG, yaw: s * 15 * DEG, roll: -s * 5 * DEG, brake: 6 * DEG, max: 27 * DEG });
    yield;
    if (far) continue;
    // the long fairing on the shoulder that carries the tail's spindle
    skin.push(K.pod({ x: s * 1.0, y: 0.085, rx: 0.205, ry: 0.135, n: 12, phase: Math.PI / 12, uvTop: F.uvTop, uvBottom: F.uvBottom, stations: [[2.6, 0.03], [3.2, 0.42], [3.9, 0.78], [4.6, 0.97], [5.3, 1], [5.9, 0.72], [6.4, 0.04]] }));
    lights.push(F.bodyStrip(BODY, s, -6.55, -5.95, 0.865, 0.915));
    // the wingtip lamp's glass, flush in the front edge and wrapped round it: red on the left, clear on the right until the sheet has a green
    if (!K.GRADE.plain) {
      const wrap = (x0, x1, deep, lift) => [[-1, 1], [-1, 0.4], [-1, 0.1], [1, 0], [1, 0.1], [1, 0.4], [1, 1]].map(([f, k]) => [x0, (x0 + x1) / 2, x1].map(x => { const st = at(x), c = deep * k / K.chordOf(st), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + f * (K.halfThick(st, c) + lift), p[2] - lift * (1 - k)]; }));
      skin.push(K.surface(wrap(5.80, 6.06, 0.115, 0.005), () => (s < 0 ? [0.735, 0.975] : [0.605, 0.975]), null, [s * 5.93, wingY(5.93), LE(5.93) + 0.3]));
    }
    { const row = x => [0.25, 0.275].map(c => { const st = at(x), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick(st, c), p[2]]; }); lights.push(K.strip(row(4.6), row(5.3), [0, 1, 0])); }
  }

  const p = slit(far);
  dark.push(...p.dark); skin.push(...p.cheeks);
  if (!far) F.mover(out, 'lid', lid(), LID_O, [1, 0, 0], { thrust: -5 * DEG, max: 6 * DEG, material: 'nozzles' });
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.012, slant: 0.3, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  yield;
  if (!far) {
    // the back of the glass ends in teeth
    const zE = CAN.zE, cE = CAN.at(zE), edge = a => zE - 0.3 * clamp((CAN.point(zE, a)[1] - cE.foot) / (cE.top - cE.foot), 0, 1);
    if (!K.GRADE.plain) { const f = sawFrame({ hood: CAN, edge, uv: (x, y, z) => F.uvTop(x * 0.6, -3.1 + (z + 3.6) * 0.2) }); skin.push(f.skin); dark.push(f.seal); }
    yield;
    for (const s of [1, -1]) {
      // warm air leaves through slanted slats on the cowl's shoulders, cool air through a smaller patch ahead of them
      for (const [x0, x1, z, n, gap] of [[0.34, 0.62, 2.35, 7, 0.105], [0.30, 0.50, 0.55, 4, 0.085]]) { const g = K.GRADE.plain ? slats({ x0: s * x0, x1: s * x1, z, n: 1, gap: 0, deep: n * gap - 0.05, sweep: SWEEP, y: topY }) : slats({ x0: s * x0, x1: s * x1, z, n, gap, sweep: SWEEP, y: topY, rim: F.up }); dark.push(...g.dark); skin.push(...g.skin); }
      // doors that stand a hair proud: an equipment door on each cheek, two underneath and the engine's
      for (const [x0, x1, z0, z1, teeth, under] of [[0.80, 1.0, -4.95, -4.2, 1], [0.16, 0.62, -3.75, -2.75, 2, 1], [0.17, 0.80, 4.55, 5.75, 3, 1]]) if (!K.GRADE.plain) skin.push(plateau({ x0: s * x0, x1: s * x1, z0, z1, teeth, sweep: SWEEP, y: under ? BODY.bottomY : topY, up: under ? -1 : 1, proud: 0.009, uv: under ? F.down : F.up }));
      // the engine's extra mouths: two doors behind the lip that stand open, hinged at the back, while it flies slowly or stands on the runway
      if (!K.GRADE.plain) {
        const x0 = 0.09, x1 = 0.50, z0 = -1.0, z1 = -0.2, zh = z1 - (x1 - x0) / 4 * SWEEP - 0.01, a = [s * x0, topY(zh, x0), zh], b = [s * x1, topY(zh, x1), zh], g = plateau({ x0: s * x0, x1: s * x1, z0, z1, teeth: 2, sweep: SWEEP, y: topY, proud: 0.01, uv: F.up });
        g.translate(-a[0], -a[1], -a[2]);
        F.mover(out, s > 0 ? 'mouthR' : 'mouthL', g, a, [s * (b[0] - a[0]), s * (b[1] - a[1]), 0], { flap: 30 * DEG, max: 32 * DEG });
        const xs = [0, 0.25, 0.5, 0.75, 1].map(t => lerp(x0 + 0.03, x1 - 0.03, t)); dark.push(K.surface([0, 0.5, 1].map(t => xs.map(x => { const z = lerp(z0 + 0.17, zh, t); return [s * x, topY(z, x) + 0.0035, z]; })), K.DARK_UV, [0, 1, 0]));
      }
      // flush air-data ports on the nose instead of tubes standing out of it
      for (const [x, z] of [[0.13, -7.25], [0.30, -6.85]]) dark.push(diamond({ x: s * x, z, half: 0.02, sweep: 1, y: BODY.topY, uv: K.DARK_UV }));
    }
    // a pane of dark gold glass flush under the nose (it looks; nothing sticks out), in a dark frame
    dark.push(diamond({ x: 0, z: -6.15, half: 0.235, sweep: SWEEP, y: BODY.bottomY, up: -1, lift: 0.004, uv: K.DARK_UV }));
    skin.push(diamond({ x: 0, z: -6.15, half: 0.2, sweep: SWEEP, y: BODY.bottomY, up: -1, lift: 0.009, uv: () => [0.915, 0.975] }));
    // the slot of the gun's shutter, on the right edge
    dark.push(diamond({ x: 0.70, z: -5.62, half: 0.034, sweep: 3.6, y: BODY.topY, uv: K.DARK_UV }));
    yield;
  }
  if (!far) { skin.push(can.fairing); out.frame = can.frame; out.seat = c.seat; out.lights = K.merge(lights); }
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c?.pilot, nozzles: K.merge(p.shell), bores: p.bore, discs: [p.disc] });

  // a small lamp that swings out of the belly with the wheels: a plate hinged at its rear edge, its glass on the inside
  if (!far && !K.GRADE.plain) {
    const z = -3.05, y = BODY.bottomY(z, 0), w = 0.085, plate = K.slab([-0.2, -0.1, 0].map(d => [-w, 0, w].map(x => [x, BODY.bottomY(z + d, x) - y - 0.004, d - (d < -0.15 ? 0.05 * (1 - Math.abs(x) / w) : 0)])), 0.014, F.down, [0, -1, 0]);
    const ring = (r, h) => Array.from({ length: 13 }, (_, i) => { const a = 2 * Math.PI * i / 12; return [Math.cos(a) * r, h, -0.105 + Math.sin(a) * r]; });
    const eye = [K.surface([ring(0.068, 0.012), ring(0.068, 0.034), ring(0.058, 0.034)], K.DARK_UV, null, [0, 0.015, -0.105]), K.surface([ring(0.058, 0.03), ring(0.03, 0.024), ring(0.002, 0.022)], () => [0.605, 0.975], [0, 1, 0])];
    F.mover(out, 'lamp', K.merge([plate, ...eye]), [0, y, z], [1, 0, 0], { gear: -78 * DEG, max: 80 * DEG });
  }

  const tipY = ROOT[1] + TIP_U * Math.tan(LIE);
  if (!far && !K.GRADE.plain) out.bays = BAYS;
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[0, slitY(5.3), SLIT.end - 0.12]], flameWide: 0.9, flameFlat: 0.24,
    wingtipR: [TIP_X - 0.05, wingY(TIP_X), LE(TIP_X) + 0.05], wingtipL: [-TIP_X + 0.05, wingY(TIP_X), LE(TIP_X) + 0.05],
    lights: { right: [TIP_X - 0.1, wingY(TIP_X), LE(TIP_X) - 0.05], left: [-TIP_X + 0.1, wingY(TIP_X), LE(TIP_X) - 0.05], tail: [0, 0.03, TAIL_Z], beacon: [0, CROWN(1.0) + 0.04, 1.0] },
    gun: [0.8, 0.02, -5.9],
    rails: [[0.84, -0.2], [-0.84, -0.2], [0.34, -0.3], [-0.34, -0.3]].map(([x, z]) => ({ at: [x, -0.2, z], bay: true, leave: [x, -1.35, z - 0.4] })),
  };
  const WING = [[1.6, LE(1.6)], [TIP_X, LE(TIP_X)], [CUT_X, TE(CUT_X)], [3.9, TE(3.9)], [1.6, TE(1.6)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[1.1, LE(1.1)], [TIP_X, LE(TIP_X)], ...BACK.slice(0, 5).reverse()],
    STAB: [[1.0, TLE], [ROOT[0] + TIP_U, TLE + TIP_U * SWEEP], [ROOT[0] + CUT_U, TAIL_TE(CUT_U)], [1.0, TLE + TCH]], stabHinge: [[1.1, PIVOT_Z], [ROOT[0] + 1.6, PIVOT_Z]],
    TAIL: null, soot: [[0, 8.8]], mark: { x: 4.35, z: 2.35, tx: 3.02, tz: 1.5 }, well: CAN.well(EYE[2] - 0.9, -3.95, 0.05, 8),
    // what each part is made of (docs/LOOK.md): soot in a fan over the deck (its tiles are real pieces that take the coat's grey), matt edges that let radar in and not out, strips of tape along them
    // (`soot` lies behind the tail on purpose: the painter would put a round pipe's bare ring and smudge there; the tiles bring their own scorch)
    finish: 'tiles', radome: false,
    zones: [
      { kind: 'tiles', on: 'top', from: [0, 5.05], mirror: false, pts: deckLine(0.09) },
      // (the scorch: densest where the fire comes out, in a fan that runs on over the tail's point)
      ...[[0, 1.0], [0.3, 0.8], [-0.3, 0.8]].map(([x, reach]) => ({ kind: 'soot', on: 'top', from: [x, 4.8], mirror: false, pts: deckLine(0.02).map(([a, z]) => [a, Math.min(z, 4.8 + 2.4 * reach)]) })),
      { kind: 'titanium', on: 'top', from: [0, 5.35], pts: [[0.66, 4.66], [0.9, 4.66], [0.86, 5.9], [0.66, 5.9]] },
      ...THROAT.zones,
      // (one strip all the way: a strip that stopped short ended on the flank in an arrow's head)
      { kind: 'radome', on: 'both', pts: rim(0, 0.085) },
      { kind: 'radome', on: 'top', pts: [[0, LIP_Z - 0.02], ...[0.34, 0.68, 1.02].map(x => [x, lipZ(x) - 0.02]), ...[1.02, 0.68, 0.34, 0].map(x => [x, lipZ(x) + 0.09])] },
      { kind: 'fill', on: 'both', pts: along(x => TE(x), 3.95, 5.45, -0.58, -0.53) },
      { kind: 'radome', on: 'both', pts: along(TAIL_LE, 1.12, 3.16, 0, 0.13) }, { kind: 'fill', on: 'both', pts: along(x => TAIL_TE(x - ROOT[0]), 1.3, ROOT[0] + CUT_U - 0.1, -0.2, -0.155) },
    ],
    more: [
      { ...hatch(0.05, 1.12, -2.5, 1.95, 0.54), mirror: true },                                            // the bay doors (underneath) and the panels over them
      { ...hatch(1.18, 1.95, -0.9, 1.1, 0.26), mirror: true }, { ...hatch(0.12, 0.5, -7.0, -6.7 + 0.35, 0.19), mirror: true },
      { ...hatch(0.62, 1.0, -4.9, -3.4, 0.19), mirror: true }, { ...hatch(0.12, 0.8, 2.9, 4.3, 0.34), mirror: true },
      { pts: [[2.55, TE(2.55)], [2.55, TE(2.55) - 0.7], [3.15, TE(2.55) - 0.7 - 0.6 * SWEEP], [3.15, LE(3.15) + 0.26]], mirror: true },
      { pts: [[3.9, TE(3.9)], [3.52, TE(3.9) - 0.38 * SWEEP], [3.9, TE(3.9) - 0.76 * SWEEP], [3.9, LE(3.9) + 0.26]], mirror: true },
      { pts: [[4.7, LE(4.7) + 0.26], [5.0, LE(4.7) + 0.26 + 0.3 * SWEEP], [4.7, LE(4.7) + 0.26 + 0.6 * SWEEP]], mirror: true },
    ],
  };
  return out;
}
// In one go, or a piece at a time while the game runs (src/aircraft/index.js, stages)
export const build = K.whole(steps);
