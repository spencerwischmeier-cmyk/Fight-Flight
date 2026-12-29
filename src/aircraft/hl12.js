// The HL-12 Hemlock: a night hunter that is nothing but a V: two long thin arms and the point where they meet (round 42). Whoever has not seen it takes its first shot three times as hard.
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { across, line, lightAcross, ramp, relit, vee } from './blend.js';
import { ductUV } from './duct-look.js';
import { diamond } from './sv21-parts.js';
import { hatches } from './trim.js';
import { tipped, tipSpans } from './tips.js';

const { DEG, lerp, clamp } = K;
const Z0 = 8.6, z = v => v - Z0, NOSE_Z = z(0);
const EDGE = [[0, 0.015], [0.42, 0.13], [1.47, 0.42], [2.95, 0.86], [4.5, 1.42], [6.6, 2.24], [9.0, 3.24], [11.75, 4.42], [14.25, 5.55], [15.85, 6.25]].map(([a, b]) => [z(a), b]);
const REAR = [[0, 10.2], [0.12, 10.208], [0.42, 10.3], [0.9, 10.62], [1.5, 11.2], [2.4, 12.1], [3.4, 13.2], [4.6, 14.65], [5.6, 15.95], [6.25, 16.85]].map(([a, b]) => [a, z(b)]);
const JOINT = 2.45, TIP_X = 6.25, ENGINE = { x: 1.5, half: 0.84 };
const over = line([[0, 0], [0.5, 0.06], [1.6, 0.21], [2.8, 0.38], [4.2, 0.47], [6, 0.42], [8.0, 0.27], [10.2, 0.1]].map(([a, b]) => [z(a), b]), 0.6);
const under = line([[0, 0], [0.5, 0.05], [1.6, 0.17], [3.2, 0.34], [4.6, 0.44], [7.8, 0.45], [9.2, 0.42], [10.2, 0.38]].map(([a, b]) => [z(a), b]), 0.6);
const girth = line([[0, 0.02], [2, 0.62], [4, 1.18], [6, 1.5], [10.2, 1.4]].map(([a, b]) => [z(a), b]), 0.5);
const round = (x, w, p) => { const u = Math.min(1, x / w); return (1 - u * u) ** p; };
const EW = line(EDGE, 0.8);
const VEE = vee({
  edge: EDGE, rear: REAR, joint: JOINT, soft: 0.8,
  thick: [[0, 0.3], [0.7, 0.38], [1.5, 0.47], [2.45, 0.42], [3.4, 0.31], [4.6, 0.19], [6.25, 0.085]],
  lie: [[0, 0], [1.4, 0.06], [2.6, 0.14], [3.8, 0.19], [5, 0.16], [6.25, 0.02]], droop: [[z(0), -0.16], [z(1.6), -0.1], [z(3.6), -0.02], [z(5), 0]],
  top: (q, x) => over(q) * round(x, Math.min(EW(q), girth(q) + 0.35), lerp(1, 2.1, ramp(z(1.2), z(6), q))),
  fade: [0.2, 0.05],
  bottom: (q, x) => under(q) * round(x, Math.min(EW(q), girth(q) + 0.45), lerp(1, 1.25, ramp(z(1.2), z(6), q))),
});
const BODY = VEE.body, wingAt = s => tipped(x => VEE.at(s * x), TIP_X, { run: 0.16, lead: 0.3, trail: 0.02, round: false });
const CAN = K.hood({ topY: BODY.topY, z0: z(2.5), z1: z(8.6), crown: [z(4.75), 1.08], wide: [z(4.55), 0.45], end: [z(6.3), 0.9, 0.33], lean: 28, bend: 0.9, blunt: 0.6, tail: 0.3 });
const BOW_Z = z(3.72), EYE_Z = z(4.12), HEAD = [0, 0.81, z(4.47)];
// ---- the two lids over the engines: a low lens of skin each, that swells out of the back and sinks into it again. In front it is open along the leading edge's own slant, behind along the inner
// edge's: the air goes in and the fire comes out on TOP, where nobody below sees either
const lipF = x => z(6.45) + 2.1 * (x - ENGINE.x), lipB = x => z(9.7) + 1.05 * (x - ENGINE.x), rise = line([[0, 0.3], [0.2, 0.335], [0.5, 0.33], [0.8, 0.275], [1, 0.23]]);
const lens = u => (u = Math.abs(u), u >= 1 ? 0 : (1 - u ** 2.4) ** 1.7);
const lidH = (q, x) => { const u = (Math.abs(x) - ENGINE.x) / ENGINE.half, a = clamp((q - lipF(Math.abs(x))) / (lipB(Math.abs(x)) - lipF(Math.abs(x))), 0, 1); return BODY.topY(q, x) + rise(a) * lens(u); };
const US = [-1, -0.95, -0.87, -0.76, -0.62, -0.42, -0.2, 0, 0.2, 0.42, 0.62, 0.76, 0.87, 0.95, 1], lidZ = (x, t) => lerp(lipF(x), lipB(x), t), outX = u => ENGINE.x + u * ENGINE.half;
// (an inside: the lens again, `d` metres thinner than the lid, over the skin itself for a floor. Walked round: over the roof, back along the floor)
const ring = (s, q, d, k = 0.93) => [...US.map(u => { const x = outX(u * k), v = q(x); return [s * x, Math.max(BODY.topY(v, x) + 0.004, lidH(v, x) - d), v]; }), ...US.slice().reverse().map(u => { const x = outX(u * k), v = q(x); return [s * x, BODY.topY(v, x) + 0.004, v]; })];
const burnt = (x, y, q) => [0.06 + 0.38 * Math.abs((x * 0.9) % 1), clamp(0.5 + 0.4 * (q - lipB(Math.abs(x)) + 0.5), 0.02, 0.9)];
function lid(s, plain) {
  const N = plain ? 8 : 18, sheet = (ts, off, uv) => { const rows = ts.map(t => US.map(u => { const x = outX(u), q = lidZ(x, t); return [s * x, lidH(q, x) + (Math.abs(u) === 1 ? -0.006 : off), q]; })), g = K.surface(rows, uv, [0, 1, 0]), M = g.attributes.normal; rows.flat().forEach(([x, , q], i) => { const b = lidZ(Math.abs(x), 1) - 0.01, a = lidZ(Math.abs(x), 0) + 0.01; M.setXYZ(i, ...lightAcross(VEE, clamp(q, a, b), x, 1, lidH)); }); return g; };
  const skin = [sheet(Array.from({ length: N + 1 }, (_, i) => 0.915 * i / N), 0, F.up)], metal = [sheet([0.913, 0.96, 1], 0.003, burnt)], front = d => x => lipF(x) + d, back = d => x => lipB(x) - d;
  // the front lip: rolled over like the edge of a sheet; then the coat goes on for a hand and the dark begins
  const n = US.length, roof = (q, d) => ring(s, q, d, 1).slice(0, n); if (!plain) skin.push(K.surface([roof(front(0), 0), roof(front(-0.016), 0.01), roof(front(-0.018), 0.024), roof(front(0.004), 0.036), roof(front(0.14), 0.042)], F.up, [0, -1, -1.2]));
  const dark = [K.surface([front(0.12), front(0.5), front(0.95), front(1.2)].map((q, i) => ring(s, q, 0.043 + 0.012 * i)), ductUV([0, 0.38, 0.83, 1.0]), null, [s * ENGINE.x, 0.42, z(7.2)], true)];
  { const r = ring(s, front(1.19), 0.08); dark.push(K.surface([r.slice(0, n), r.slice(n).reverse()], () => [2.4, 0.97], [0, 0, -1])); }
  // the rear lip's edge, the pipe behind it, and its glowing end
  metal.push(K.surface([roof(back(0), -0.003), roof(back(0), 0.024)], () => [0.2, 0.9], [0, 0, 1]), K.surface([roof(back(0), 0.024), roof(back(0.16), 0.03)], () => [0.2, 0.95], [0, -1, 0]));
  const deep = 1.35, bore = K.surface([0.12, 0.45, 0.9, deep].map((d, i) => ring(s, back(d), 0.03 + 0.008 * i)), (x, y, q, v, u) => [u * 7, v], null, [s * ENGINE.x, 0.42, z(9.0)], true), e = ring(s, back(deep - 0.01), 0.055), disc = K.surface([e.slice(0, n), e.slice(n).reverse()], (x, y, q, v, u) => [u, v], [0, 0, 1]);
  return { skin, metal, dark, bore, disc };
}
// ---- what moves: hinge lines along the inner edge; two elevons on each arm, and at its end a clam that opens for yaw and as the air brake
const hinge = (a, b, da, db) => { const za = VEE.te(a) - da, zb = VEE.te(b) - db; return { a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) }; };
const INNER = hinge(2.66, 3.78, 0.68, 0.64), OUTER = hinge(3.94, 5.0, 0.62, 0.56), CLAM = hinge(5.14, 5.98, 0.54, 0.46), OPEN = 31 * DEG;
const BAYS = [1, -1].map(s => ({ x0: s > 0 ? 0.04 : -0.74, x1: s > 0 ? 0.74 : -0.04, z0: z(4.05), z1: z(8.45), deep: 0.6, saw: 0.17 }));
const GUN = { x: 0.7, z: z(3.05) };

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, xs = far ? [0, 0.08, 0.3, 0.8, 1.6, JOINT] : plain ? [0, 0.05, 0.15, 0.32, 0.55, 0.85, 1.2, 1.6, 2.0, JOINT] : [0, 0.025, 0.06, 0.11, 0.18, 0.26, 0.35, 0.45, 0.56, 0.68, 0.82, 0.98, 1.16, 1.36, 1.58, 1.82, 2.08, 2.28, JOINT], k = far ? 8 : plain ? 16 : 34;
  const skin = across(VEE, { xs, K: k, uvTop: F.uvTop, uvBottom: F.uvBottom }), dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s);
    if (far) skin.push(...F.wingPanel({ sign: s, at, far, spans: [JOINT, 3.6, 4.8, TIP_X] }).fixed);
    else for (const [name, spans, cut, drive, wicks] of [
      ['flaperon', [JOINT - 0.002, 2.66, 3.86], INNER, { pitch: -19 * DEG, roll: -s * 8 * DEG, flap: 9 * DEG, max: 28 * DEG }, 0],
      ['elevon', [3.86, 3.94, 5.0, 5.07], OUTER, { pitch: -17 * DEG, roll: -s * 22 * DEG, max: 33 * DEG }, 0],
      ['clam', [5.07, 5.14, 5.98, ...tipSpans(TIP_X, 0.16, false)], CLAM, null, 0]]) {
      const w = F.wingPanel({ sign: s, at, k, spans, cut, wicks }), o = w.hinge.origin; skin.push(...w.fixed.map(g => relit(g, VEE))); dark.push(...w.dark);
      if (drive) { relit(w.moving, VEE, [o.x, o.y, o.z]); F.mover(out, name + side, w.moving, o, w.hinge.axis, drive); }
      else { w.moving.dispose(); for (const h of [1, -1]) F.mover(out, (h > 0 ? 'splitUp' : 'splitDown') + side, F.halfFoil({ at, a: cut.a, b: cut.b, frac: cut.frac, normal: [0, 1, 0], side: h, origin: o }), o, w.hinge.axis, { yaw: s > 0 ? [0, -h * OPEN] : [h * OPEN, 0], brake: -h * 34 * DEG, max: OPEN + 34 * DEG }); }
      yield;
    }
    const l = far ? null : lid(s, plain);
    if (l) { skin.push(...l.skin); noz.push(...l.metal); dark.push(...l.dark); bores.push(l.bore); discs.push(l.disc); }
    else { skin.push(K.surface([0, 0.5, 1].map(t => US.filter((_, i) => i % 2 === 0).map(u => { const x = outX(u), q = lidZ(x, t); return [s * x, lidH(q, x), q]; })), F.up, [0, 1, 0])); const e = ring(s, x => lipB(x) - 0.05, 0.03), n = US.length; noz.push(K.surface([e.slice(0, n), e.slice(n).reverse()], () => [0.2, 0.9], [0, 0, 1])); bores.push(K.surface([ring(s, x => lipB(x) - 0.06, 0.03), ring(s, x => lipB(x) - 0.5, 0.05)], () => [0.5, 0.5], null, [s * ENGINE.x, 0.42, z(9.4)], true)); discs.push(K.surface([e.slice(0, n), e.slice(n).reverse()], (x, y, q, v, u) => [u, v], [0, 0, 1])); }
    yield;
    if (far) continue;
    lights.push(K.strip(row(s * 0.52, 0.055, 0.063), row(s * 0.74, 0.055, 0.0635), [0, 1, 0]), K.strip(row(s * 5.2, 0.24, 0.262), row(s * 5.6, 0.24, 0.265), [0, 1, 0]));
    if (!plain) {
      // flush air-data ports, and the eyes: a pane of dark gold on each side of the point, flush in its edge
      for (const [x, q] of [[0.12, z(0.85)], [0.24, z(1.25)]]) dark.push(diamond({ x: s * x, z: q, half: 0.02, sweep: 1.4, y: BODY.topY, uv: K.DARK_UV }));
      dark.push(diamond({ x: s * 0.3, z: z(2.0), half: 0.125, sweep: 2.6, y: BODY.bottomY, up: -1, lift: 0.004, uv: K.DARK_UV })); skin.push(diamond({ x: s * 0.3, z: z(2.0), half: 0.1, sweep: 2.6, y: BODY.bottomY, up: -1, lift: 0.009, uv: () => [0.915, 0.975] }));
    }
  }
  if (!far) dark.push(diamond({ x: GUN.x, z: GUN.z, half: 0.034, sweep: 3.6, y: BODY.topY, uv: K.DARK_UV }));
  if (!far && !plain) dark.push(hatches([[0.42, 0.74, z(4.4), z(5.5)], [2.0, 2.4, z(7.3), z(8.4)], [0.2, 0.62, z(7.1), z(8.3)]]), hatches([[0.98, 1.55, z(6.4), z(7.9)], [0.2, 0.5, z(2.6), z(3.4)]], -1));
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.016, slant: 0.32, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark.length ? dark : [K.inked([])]), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;
  const edge = (x, b = 0) => [x, VEE.at(x).le[1], VEE.le(x) + b], flame = [ENGINE.x, BODY.topY(lipB(ENGINE.x), ENGINE.x) + 0.12, lipB(ENGINE.x) - 0.08], tip = [TIP_X - 0.05, VEE.at(TIP_X).le[1], VEE.te(TIP_X) - 0.12], mir = p => [-p[0], p[1], p[2]];
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [flame, mir(flame)], flameWide: 0.95, flameFlat: 0.24, wingtipR: tip, wingtipL: mir(tip),
    lights: { right: edge(6.0, 0.02), left: mir(edge(6.0, 0.02)), tail: [0, 0.02, VEE.tail + 0.01], beacon: [0, BODY.topY(z(9.0), 0) + 0.04, z(9.0)] },
    mist: [{ wing: [[1.5, VEE.le(1.5)], [3.6, VEE.le(3.6)], [5.9, VEE.le(5.9)], [5.9, VEE.te(5.9)], [3.6, VEE.te(3.6)], [1.5, VEE.te(1.5)]], y: 0.12, rise: 0.03 }],
    gun: [GUN.x, BODY.topY(GUN.z, GUN.x) + 0.01, GUN.z - 0.1],
    rails: [[0.53, z(6.1)], [-0.53, z(6.1)], [0.21, z(6.25)], [-0.21, z(6.25)]].map(([x, q]) => ({ at: [x, 0.05, q], bay: true, leave: [x, -1.3, q - 0.4] })),
  };
  const LE = VEE.le, TE = VEE.te, WING = [[JOINT, LE(JOINT)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [3.9, TE(3.9)], [JOINT, TE(JOINT)]], ws = [0.9, 1.6, JOINT, 3.4, 4.4, 5.4, TIP_X];
  const along = (f, x0, x1, a, b, n = 8) => { const X = Array.from({ length: n + 1 }, (_, i) => lerp(x0, x1, i / n)); return [...X.map(x => [x, f(x) + a]), ...X.reverse().map(x => [x, f(x) + b])]; }, deck = (a, b, k = 0.8) => { const X = [-k, -0.4, 0, 0.4, k].map(outX); return [...X.map(x => [x, lipB(x) + a]), ...X.slice().reverse().map(x => [x, Math.min(TE(x) - 0.03, lipB(x) + b)])]; };
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z: VEE.tail, WING, wingFull: [...ws.map(x => [x, LE(x)]), ...ws.slice().reverse().map(x => [x, TE(x)])], STAB: null, TAIL: null, soot: [[0, 9.9]],          // (behind it on purpose: the tiles bring their own)
    mark: { x: 3.5, z: z(11.5), tx: 3.5, tz: z(11.6) }, well: CAN.well(EYE_Z - 0.8, EYE_Z + 1.2, 0.045, 10), finish: 'tiles', radome: false,
    strokes: night,
    zones: [
      { kind: 'radome', on: 'both', pts: [[0, z(-0.1)], ...along(LE, 0.03, TIP_X, -0.05, 0.16, 20)] }, { kind: 'radome', on: 'both', pts: along(TE, 0, TIP_X, -0.1, 0.05, 14) },
      { kind: 'tiles', on: 'top', from: [ENGINE.x, lipB(ENGINE.x)], pts: deck(-0.35, 2) }, { kind: 'soot', on: 'top', from: [ENGINE.x, lipB(ENGINE.x) - 0.2], pts: deck(-0.2, 1.3, 0.7) }, { kind: 'soot', on: 'top', from: [ENGINE.x - 0.3, lipB(ENGINE.x) - 0.5], pts: deck(-0.4, 1.0, 0.5) },
    ],
    more: [
      ...[INNER, OUTER, CLAM].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })),
      { ...hatch(0.04, 0.74, z(4.05), z(8.45), 0.35), mirror: true }, { ...hatch(2.75, 3.3, z(9.8), z(11.2), 0.28), mirror: true }, { ...hatch(3.95, 4.4, z(12.3), z(13.4), 0.22), mirror: true }, { ...hatch(0.95, 1.4, z(4.9), z(5.7), 0.22), mirror: true },
      { pts: [[JOINT, LE(JOINT) + 0.3], [JOINT, TE(JOINT) - 0.1]], mirror: true }, { pts: [[5.07, LE(5.07) + 0.2], [5.07, TE(5.07) - 0.1]], mirror: true },
    ],
  };
  return out;
}
const row = (x, c0, c1) => [c0, c1].map(c => { const a = Math.abs(x), q = lerp(VEE.le(a), VEE.te(a), c); return [x, BODY.topY(q, a), q]; });
// a panel with sawn ends, its teeth `wide` across, as steep as the leading edge
const hatch = (x0, x1, z0, z1, wide) => { const n = Math.max(2, Math.round((x1 - x0) / (wide / 2))), w = (x1 - x0) / n, seam = (q, d) => Array.from({ length: n + 1 }, (_, i) => [x0 + w * i, q + (i & 1 ? -1 : 0) * d * w * 1.3]); return { pts: [...seam(z0, 1), ...seam(z1, -1).reverse()], closed: true }; };
// Whatever coat it is given it wears dark, with violet in it: a wash over everything, uneven as a coat that is sprayed on by hand and rubbed by gloves
function night(g, isTop, R) {
  for (const s of [1, -1]) {
    g.beginPath(); g.moveTo(0, z(-0.2)); for (let x = 0; x <= TIP_X + 0.05; x += 0.2) g.lineTo(s * (x + 0.08), VEE.le(x) - 0.05); for (let x = TIP_X; x >= 0; x -= 0.2) g.lineTo(s * x, VEE.te(x) + 0.08); g.closePath(); g.fillStyle = isTop ? 'rgba(23,20,28,0.8)' : 'rgba(20,18,24,0.84)'; g.fill();
    for (let i = 0; i < 46; i++) { const x = 0.2 + R() * 5.8, a = VEE.le(x), q = lerp(a, VEE.te(x), 0.1 + 0.8 * R()), r = 0.18 + 0.5 * R(), gr = g.createRadialGradient(s * x, q, 0, s * x, q, r), v = R() < 0.6 ? '88,78,104' : '8,7,10'; gr.addColorStop(0, `rgba(${v},0.10)`); gr.addColorStop(1, `rgba(${v},0)`); g.fillStyle = gr; g.fillRect(s * x - r, q - r, 2 * r, 2 * r); }
  }
}
export const build = K.whole(steps);
