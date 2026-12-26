// The BX-27's wing: one line that runs out along the front wing, round the end plate and back in along the rear wing, as
// a wire bent once. Everything on it is measured in metres along that line, `s`, from the middle of the aircraft (0) round
// to the middle again (LOOP.end); `s1` and `s2` are where the bend begins and stops. The bend starts from nothing and
// goes back to nothing, so there is no line across the skin where it begins.
import * as K from '../airframe-kit.js';
import { uvTop, uvBottom } from './foes-kit.js';

const { DEG, lerp, clamp } = K;

export const FRONT_Y = -0.1, RISE = 2.4 * DEG, FALL = 6 * DEG;          // the front wing's height in the middle, how much it rises, how much the rear one falls
const S1 = 3.9, BEND = 2.64, SWEEP_F = Math.tan(38 * DEG), SWEEP_R = Math.tan(30 * DEG);
// (round 16: a third more wing. At a metre and a half across and a hand thick it read from the chase camera as a bent ribbon, not as wings that carry seven tonnes)
const FRONT_LE = -2.92, CHORD = 1.98, AFT = 1.74, TIP = 1.14;          // the front wing's leading edge carried on to the middle line; the chord at the front root, at the rear one, and where the bend begins and ends
const ROOT = 0.75;                                      // (the chord is CHORD here, where the wing leaves the body)

// the line itself, seen from ahead: the bend worked out once in small steps
const N = 400, bend = [];
{
  const k = u => 0.62 * Math.sin(2 * Math.PI * u) ** 2 + 0.38 * Math.sin(Math.PI * u) ** 2, whole = 0.5, a0 = RISE, a1 = Math.PI - FALL;
  let a = a0, x = S1 * Math.cos(RISE), y = FRONT_Y + S1 * Math.sin(RISE);
  for (let i = 0; i <= N; i++) { bend.push([x, y, a]); const d = BEND / N, am = a + (a1 - a0) * k((i + 0.5) / N) / whole / N / 2; x += Math.cos(am) * d; y += Math.sin(am) * d; a += (a1 - a0) * k((i + 0.5) / N) / whole / N; }
}
const S2 = S1 + BEND, [X2, Y2] = bend[N], END = S2 + X2 / Math.cos(FALL);
export const LOOP = { s1: S1, s2: S2, end: END, x1: bend[0][0], x2: X2, topY: Y2 + X2 * Math.tan(FALL) };
// where the line is at s, and which way it runs there (0: outward, 90 degrees: up, 180: back in)
export function lineAt(s) {
  if (s <= S1) return [s * Math.cos(RISE), FRONT_Y + s * Math.sin(RISE), RISE];
  if (s >= S2) { const d = s - S2; return [X2 - d * Math.cos(FALL), Y2 + d * Math.sin(FALL), Math.PI - FALL]; }
  const f = (s - S1) / BEND * N, i = Math.min(N - 1, Math.floor(f)), t = f - i, a = bend[i], b = bend[i + 1]; return [0, 1, 2].map(k => lerp(a[k], b[k], t));
}
// its leading edge runs steadily aft all the way round (the slope eases from the front wing's to the rear wing's), and its chord dips a little in the bend
const KF = (TIP - CHORD) / (S1 - ROOT), KR = (AFT - TIP) / (END - S2), herm = (a, b, da, db, L, t) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * da * L + (3 * t2 - 2 * t3) * b + (t3 - t2) * db * L; };
const Z1 = FRONT_LE + S1 * SWEEP_F, Z2 = Z1 + BEND * (SWEEP_F + SWEEP_R) / 2;
export function station(s, sign = 1) {
  const [x, y, a] = lineAt(s), t = clamp((s - S1) / BEND, 0, 1);
  const z = s <= S1 ? FRONT_LE + s * SWEEP_F : s >= S2 ? Z2 + (s - S2) * SWEEP_R : Z1 + BEND * (SWEEP_F * t + (SWEEP_R - SWEEP_F) * t * t / 2);
  const c = s <= S1 ? TIP + (s - S1) * KF : s >= S2 ? TIP + (s - S2) * KR : herm(TIP, TIP, KF, KR, BEND, t);
  return { le: [sign * x, y, z], te: [sign * x, y, z + c], t: c * lerp(0.086, 0.074, s <= S1 ? clamp((s - ROOT) / (S1 - ROOT), 0, 1) : s >= S2 ? clamp((END - s) / (END - S2), 0, 1) : 1), s, a };
}
// the two straight wings as the kit wants them: `s` metres out from the middle, `normal` the way the upper face looks
export const frontAt = sign => Object.assign(s => station(s, sign), { normal: [-sign * Math.sin(RISE), Math.cos(RISE), 0] });
export const rearAt = sign => Object.assign(r => ({ ...station(END - r, sign), s: r }), { normal: [sign * Math.sin(FALL), Math.cos(FALL), 0] });
export const REAR_TIP = END - S2;          // how far out the rear wing runs straight

// Which way the inside of the loop looks at s (over the front wing up, under the rear one down)
const innerN = (s, sign) => { const a = lineAt(s)[2]; return [-sign * Math.sin(a), Math.cos(a), 0]; };
// a point on its skin: `face` 1 the inside of the loop, -1 the outside; `lift` clear of it
export function onLoop(s, c, face, sign = 1, lift = 0) {
  const st = station(s, sign), n = innerN(s, sign), h = face * (K.halfThick(st, c) + lift), z = lerp(st.le[2], st.te[2], c);
  return [st.le[0] + n[0] * h, st.le[1] + n[1] * h, z];
}
// The paint sheet is a plan from above and below; a wall that stands up has no width there. So the end plate is unrolled
// outward on it, from the front wing's end below and from the rear wing's above. The dark upper colour and the pale lower
// one meet where a painter would mask them, half way round each bend.
// (Seen from above the rear wing's middle lies over the body's tail, whose bare burnt metal it must not wear: on the sheet everything of the
// rear wing lies REAR_Z further aft, on ground of its own.)
export const REAR_Z = 3.55, rearUp = (x, y, z) => uvTop(x, z + REAR_Z), rearDown = (x, y, z) => uvBottom(x, z + REAR_Z);
export const HALF_F = (() => { let s = S1; while (lineAt(s)[2] < Math.PI / 4) s += 0.01; return s; })(), HALF_R = (() => { let s = S1; while (lineAt(s)[2] < Math.PI * 0.75) s += 0.01; return s; })();
export const flatX = (s, rear) => (rear ? (s >= S2 ? lineAt(s)[0] : LOOP.x2 + S2 - s) : (s <= S1 ? lineAt(s)[0] : LOOP.x1 + s - S1));

// The end plate: the skin from s1 to s2, its light worked out from the line itself, not from the triangles (no facet shows).
export function endPlate(sign, { far = false, K: chords = 14, rows = 26 } = {}) {
  if (far) { rows = 5; chords = 2; } else if (K.GRADE.plain) rows = 8;
  const out = [], cs = Array.from({ length: chords + 1 }, (_, k) => 0.5 - 0.5 * Math.cos(Math.PI * k / chords)), e = 2e-3;
  // (its rows stand closer where it bends more: half by the way along it, half by how far it has turned)
  const done = s => 0.4 * (s - S1) / BEND + 0.6 * (lineAt(s)[2] - RISE) / (Math.PI - FALL - RISE), S = Array.from({ length: rows + 1 }, (_, i) => { let a = S1, b = S2; if (!i || i === rows) return i ? S2 : S1; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (done(m) < i / rows) a = m; else b = m; } return a; });
  const normal = (s, c, face) => {
    if (c === 0) return [0, 0, -1].map((v, i) => { const p = station(s + e, sign).le, q = station(s - e, sign).le, d = p.map((w, k) => w - q[k]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return v - d[i] * (-d[2]) / l; });      // (the very nose looks forward, square to the edge)
    const ca = clamp(c, 0.004, 0.996), a = onLoop(s + e, ca, face, sign), b = onLoop(s - e, ca, face, sign), p = onLoop(s, ca + 0.003, face, sign), q = onLoop(s, ca - 0.003, face, sign);
    const u = a.map((v, i) => v - b[i]), v = p.map((w, i) => w - q[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], w = innerN(s, sign), k = Math.sign(n[0] * w[0] + n[1] * w[1]) * face;
    return n.map(m => m * k);
  };
  const sheet = (list, face, rear, uv) => {
    const g = K.surface(list.map(s => cs.map(c => onLoop(s, c, face, sign))), (x, y, z, r, u) => { const s = list[Math.round(r * (list.length - 1))]; return uv(sign * flatX(s, rear), z + (rear ? REAR_Z : 0)); }, innerN((list[0] + list[list.length - 1]) / 2, sign).map(v => v * face)), M = g.attributes.normal;
    list.forEach((s, r) => cs.forEach((c, k) => { const n = normal(s, c, face), l = Math.hypot(...n) || 1; M.setXYZ(r * cs.length + k, n[0] / l, n[1] / l, n[2] / l); }));
    out.push(g);
  };
  const cut = at => { let i = 0; while (S[i] < at) i++; return i; }, f = cut(HALF_F), r = cut(HALF_R);
  sheet(S.slice(0, f + 1), -1, false, uvBottom); sheet(S.slice(f), -1, true, uvTop);          // outside: pale under the front wing's end, dark from there up and over
  sheet(S.slice(0, r + 1), 1, false, uvTop); sheet(S.slice(r), 1, true, uvBottom);          // inside: dark up the wall, pale under the rear wing
  return out;
}
