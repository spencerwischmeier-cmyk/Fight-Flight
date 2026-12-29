// The WR-35 Windrow: a ground attacker that lays a row of fire along a road (round 42), won with the mission Dust Devil.
// An invented design (docs/AIRCRAFT.md is the contract). What says "this one and no other": each wing is three long feathers, one over the other on pivots of their own in a broad
// shoulder. Slow they spread like a buzzard's hand, with sky between them; fast they close over one another to a single swept blade. A lowered head, a long falling back, two steep
// fins, a small flat tail; under the shoulders the mouths, under the belly the two long boxes it sows from.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as PIPES from './pipes.js';
import { boxRamp } from './boxmouth.js';
import { flatScreen, pane } from './panes.js';

const { DEG, lerp, clamp, uvTop, uvBottom, DARK_UV } = K, { ramp, up, down } = F;

// ---- the body: the head hangs a little, the shoulders are the highest and broadest place, from there one long fall to the tail
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-8.5, 0.035, -0.42, -0.51, -0.465, 1.9, 0.66],
  [-8.32, 0.165, -0.29, -0.63, -0.46, 1.9, 0.66],
  [-7.8, 0.32, -0.10, -0.75, -0.43, 1.9, 0.70],
  [-6.9, 0.50, 0.13, -0.85, -0.36, 2.0, 0.72],
  [-5.8, 0.64, 0.33, -0.905, -0.26, 2.1, 0.71],
  [-4.6, 0.735, 0.50, -0.92, -0.15, 2.3, 0.68],
  [-3.2, 0.80, 0.63, -0.90, -0.05, 2.5, 0.64],
  [-1.8, 0.86, 0.69, -0.83, 0.04, 2.6, 0.60],
  [-0.2, 1.02, 0.72, -0.79, 0.10, 2.7, 0.58],
  [1.6, 1.14, 0.69, -0.75, 0.10, 2.8, 0.56],
  [3.4, 1.17, 0.62, -0.70, 0.07, 2.8, 0.55],
  [5.2, 1.12, 0.54, -0.63, 0.03, 2.8, 0.54],
  [6.6, 1.05, 0.48, -0.55, 0.0, 2.8, 0.52],
  [7.5, 1.00, 0.45, -0.50, -0.01, 2.8, 0.52],
];
const NOSE_Z = -8.5, TAIL_Z = 7.5, EXIT = 8.45, PIPE_X = 0.5, PIPE_Y = -0.01;
const BODY = K.makeBody(KEYS, null, [2.4, 0.56]), { topY, bottomY } = BODY;

// ---- the shoulder: a broad round plate, hunched like a vulture's, that stands out from the body all at once; the feathers' roots turn inside it
const SHY = 0.14, SHOULDER = [[0.62, -2.78, 4.5, 0.050], [1.0, -2.55, 4.45, 0.050], [1.4, -2.14, 4.2, 0.054], [1.78, -1.58, 3.75, 0.058], [2.08, -0.98, 3.1, 0.062], [2.3, -0.36, 2.35, 0.064], [2.42, 0.2, 1.65, 0.066]];
const shoulderAt = sign => F.sections(sign, SHOULDER.map(([x, a, b, t]) => [x, a, b, SHY, t])), SPANS = SHOULDER.map(q => q[0]);
// ---- the feathers: pivot [x, y, z], how far each lies back when spread and when shut, how long
const SPREAD = [25, 42, 59], SHUT = [61, 62, 63], PIVOT = [[1.45, SHY + 0.062, -0.15], [1.42, SHY, 0.95], [1.36, SHY - 0.062, 2.05]], LONG = [6.2, 6.15, 5.7];
// a point of feather i: s along it, c across it (behind its own line plus)
const quill = (sign, i) => {
  const a = SPREAD[i] * DEG, [px, py, pz] = PIVOT[i], L = LONG[i], d = [Math.cos(a), Math.sin(a)], put = (s, c, y) => [sign * (px + d[0] * s - d[1] * c), y, pz + d[1] * s + d[0] * c];
  return s => {
    const u = clamp(s / L, 0, 1.0), wide = 1.34 * (1 - 0.36 * u ** 1.3) * (i ? 1 : 1.04), bow = 0.42 * u ** 2.2, e = clamp((u - 0.86) / 0.14, 0, 1), round = 1 - Math.sqrt(1 - e * e);      // (the tip: the front corner gone in one curve, as a flight feather's)
    const y = py + 0.40 * u ** 2.4, le = -0.52 * wide + bow + 0.86 * wide * round, te = 0.48 * wide + bow - 0.05 * wide * e * e;
    return { le: put(s, le, y), te: put(s, Math.max(te, le + 0.03), y), t: Math.max(0.022, wide * lerp(0.066, 0.046, u) * (1 - 0.5 * round)), s };
  };
};
const QUILLS = far => (far ? [0, 0.5, 0.86, 1] : [-0.02, 0.16, 0.32, 0.48, 0.62, 0.75, 0.86, 0.925, 0.965, 0.99, 1]);

// ---- the tail: four quills more, of the wings' own cut. Two lie flat and turn whole, two stand up from the body's shoulders and lean well out
const STAB = { x0: 0.98, y: -0.05, fall: 0.05, pivot: 6.95, list: [[0, 5.75, 7.55], [0.6, 6.12, 7.82], [1.15, 6.62, 8.13], [1.6, 7.16, 8.38], [1.92, 7.68, 8.53], [2.1, 8.12, 8.6], [2.18, 8.5, 8.62]] }, STAB_L = STAB.list.at(-1)[0];
const along = (list, s) => { let i = 0; while (i < list.length - 2 && s > list[i + 1][0]) i++; const a = list[i], b = list[i + 1], f = (s - a[0]) / (b[0] - a[0]); return a.map((v, k) => lerp(v, b[k], f)); };
const stabAt = sign => s => { const [, a, b] = along(STAB.list, s), x = sign * (STAB.x0 + s), y = STAB.y - s * STAB.fall; return { le: [x, y, a], te: [x, y, b], t: Math.max(0.02, (b - a) * 0.048), s }; };
const CANT = 33 * DEG, FIN = { x: 0.78, y: 0.36, h: 2.86 }, FINS = [[0, 4.05, 6.95, 0.05], [0.6, 4.66, 7.22, 0.047], [1.2, 5.38, 7.58, 0.044], [1.8, 6.22, 8.02, 0.041], [2.3, 7.05, 8.42, 0.038], [2.62, 7.74, 8.67, 0.036], [2.78, 8.2, 8.78, 0.036], [FIN.h, 8.62, 8.84, 0.04]], RUDDER = { a: 0.6, b: 1.8 };
const finAt = s => F.finSections(s, [FIN.x, FIN.y], CANT, FINS);

// ---- the mouths: under the shoulder's front edge, on the body's side
const BOX = { centre: [1.19, -0.29], half: [0.35, 0.33], square: 0.55, lean: 0.02, rakeFrom: [0.9, 0], rake: [0.45, 0.5] }, LIP = -1.95;

// ---- the glass: a flat armoured pane ahead, one bubble behind
const CAN = flatScreen(K.hood({ topY, z0: -6.55, z1: -1.5, crown: [-4.35, 1.05], wide: [-4.6, 0.46], end: [-3.25, 0.965, 0.38], lean: 24, bend: 0.8, blunt: 0.7, tail: 0.32 }), { bowZ: -5.36, zF: -6.06, low: 0.15, high: 0.24 });
const HEAD_Z = -4.66, HEAD = [0, topY(HEAD_Z, 0) + 0.27, HEAD_Z], EYE = [0, HEAD[1] - 0.02, HEAD_Z - 0.33];

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = K.fuselage(BODY, { rings: far ? 12 : 42, cols: far ? 9 : 25, bias: 1.15, capCols: far ? 9 : 61, uvTop, uvBottom, pipes: far ? null : { xs: [PIPE_X, -PIPE_X], y: PIPE_Y, r: 0.43 } }), dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    const PIPE = { x: s * PIPE_X, y: PIPE_Y, start: 7.2, exit: EXIT, r0: 0.455, r1: 0.35, pipeEnd: 6.4, petals: 12, n: far ? 8 : 22 }, nz = K.nozzle({ ...PIPE, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * PIPE_X, PIPE_Y), far }), z2 = far ? nz : PIPES.petalled(nz, { ...PIPE, kind: 'broad', count: 10 });
    noz.push(...z2.shell); bores.push(z2.bore); discs.push(z2.disc); dark.push(...z2.dark);
    yield;
    // the shoulder
    const sh = shoulderAt(s), w = K.flyingSurface({ at: sh, far, K: far ? 2 : 14, normal: [0, 1, 0], spans: far ? [0.62, 1.4, 2.42] : SPANS, uvUp: up, uvDown: down });
    skin.push(...w.fixed);
    if (!far) skin.push(...K.fillet({ body: BODY, at: K.meshed(sh, SPANS), normal: [0, 1, 0], from: 0.62, r: 0.22, out: 0.3, fine: 0.45, lead: 0.05, K: 14, uvUp: up, uvDown: down }));
    // the mouth and its trunk, which dies away along the belly's side
    if (!far) {
      const it = K.intake({ sign: s, ...BOX, outer: [[4.6, 0.06, 0], [3.9, 0.42, 0], [2.8, 0.74, 0], [1.2, 0.93, 0], [-0.6, 1.0, 0.3], [-1.7, 1.0, 0.8], [LIP + 0.06, 1.0, 1], [LIP, 0.97, 1], [LIP + 0.02, 0.925, 1], [LIP + 0.12, 0.9, 1]], duct: [[LIP + 0.12, 0.9, 1], [LIP + 0.7, 0.88, 0.6], [LIP + 1.4, 0.8, 0.2], [LIP + 2.0, 0.7, 0], [LIP + 2.02, 0.03, 0]], uv: uvBottom, n: 24, join: { body: BODY, inner: 180, r: 0.1 } });
      skin.push(it.skin); dark.push(it.inside);
      const r = boxRamp({ body: BODY, sign: s, box: BOX, lip: LIP, uv: uvBottom, ahead: 0.42 }); skin.push(...r.skin); dark.push(...r.dark);
    }
    yield;
    // the feathers: turned back about their pivots by `sweep`
    for (let i = 0; i < 3; i++) {
      const at = quill(s, i), L = LONG[i], cut = i || far ? null : { a: 3.0, b: 5.0, frac: st => 1 - 0.34 / K.chordOf(st) }, spans = QUILLS(far).map(u => u * L), P = [s * PIVOT[i][0], PIVOT[i][1], PIVOT[i][2]];
      const q = K.flyingSurface({ at, spans: cut ? [...spans.filter(v => v < 2.95), 3.0, 5.0, ...spans.filter(v => v > 5.05)] : spans, cut, far, K: far ? 2 : 10, normal: [0, 1, 0], rootWall: true, wicks: 1, uvUp: up, uvDown: down });
      const g = K.merge(q.fixed); g.translate(-P[0], -P[1], -P[2]); const turn = (SHUT[i] - SPREAD[i]) * DEG;
      F.mover(out, `feather${i + 1}${side}`, g, P, [0, -s, 0], { sweep: turn, max: turn });
      if (q.moving) { if (s < 0) q.hinge.axis.negate(); const o = q.hinge.origin; F.mover(out, 'aileron' + side, q.moving, [o.x - P[0], o.y - P[1], o.z - P[2]], q.hinge.axis, { roll: -s * 20 * DEG, flap: 8 * DEG, max: 26 * DEG, parent: `feather1${side}` }); }
      yield;
    }
    // the flat tail
    const piv = [s * STAB.x0, STAB.y, STAB.pivot];
    F.mover(out, 'stab' + side, F.allMoving({ at: stabAt(s), spans: far ? [0, 1.6, STAB_L] : STAB.list.map(q => q[0]), pivot: piv, far, wicks: 1 }), piv, [1, 0, 0], { pitch: -17 * DEG, roll: -s * 8 * DEG, max: 24 * DEG });
    const fa = finAt(s), fin = F.fin({ sign: s, at: fa, spans: far ? [-0.3, 1.8, FIN.h] : [-0.3, ...FINS.map(q => q[0])], cut: { ...RUDDER, frac: st => 1 - lerp(0.8, 0.46, clamp(st.s / 1.8, 0, 1)) / K.chordOf(st) }, far, k: 10 });
    skin.push(...fin.fixed); if (fin.moving) F.mover(out, 'rudder' + side, fin.moving, fin.hinge.origin, fin.hinge.axis, { yaw: 21 * DEG, pitch: -s * 9 * DEG, max: 27 * DEG });
    if (!far) skin.push(...K.fillet({ body: BODY, at: fa, normal: fa.normal, from: -0.3, limit: 1.4, r: 0.14, out: 0.17, to: RUDDER.a - 0.03, K: 10, M: 3, fine: 0.5, uvUp: up, uvDown: up }));
    yield;
  }
  const can = far ? K.canopy({ hood: CAN, bowZ: -5.36, rows: 5, cols: 5, uvSkin: uvTop, far }) : pane({ hood: CAN, uvSkin: uvTop }), c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: K.merge([c.seat, ...(can.struts ?? [])]) });
  if (lights.length) out.lights = K.merge(lights);
  const tip = quill(1, 0)(LONG[0]).te, ride = s => ({ on: `feather1${s > 0 ? 'R' : 'L'}`, at: [s * tip[0], tip[1], tip[2] - 0.1] });
  const line = i => { const q = quill(1, i), L = LONG[i], P = v => [v[0], v[2]]; return [P(q(0.7).le), P(q(L * 0.93).le), P(q(L * 0.985).te), P(q(L * 0.5).te), P(q(0.7).te)]; };
  out.anchors = {
    eye: new THREE.Vector3(...EYE), head: new THREE.Vector3(...HEAD), flames: [[PIPE_X, PIPE_Y, EXIT - 0.12], [-PIPE_X, PIPE_Y, EXIT - 0.12]], flameWide: 0.455 / 0.66,
    wingtipR: ride(1), wingtipL: ride(-1), lights: { right: ride(1), left: ride(-1), tail: [0, 0.1, TAIL_Z + 0.02], beacon: [0, topY(1.2, 0) + 0.05, 1.2] },
    gun: [0, bottomY(-7.6, 0) - 0.05, -8.0], rails: [1, -1].map(s => [s * 2.08, SHY - 0.42, 0.2]).concat([1, -1].map(s => [s * 1.42, -0.95, 0.1])),
  };
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING: line(0), wingFull: line(0), wings: [{ pts: line(1) }, { pts: line(2) }],
    STAB: [[STAB.x0, 5.75], [STAB.x0 + 1.75, 7.38], [STAB.x0 + 2.18, 8.6], [STAB.x0, 7.55]], stabHinge: [[STAB.x0, STAB.pivot], [STAB.x0 + 1.9, STAB.pivot + 1.1]],
    TAIL: [[4.05, 0], [7.74, 2.62], [8.84, FIN.h], [6.95, 0]], tailFull: [[4.05, -0.3], ...FINS.map(q => [q[1], q[0]]), ...FINS.map(q => [q[2], q[0]]).reverse(), [6.95, -0.3]], finMark: { x: 6.3, y: 0.95, sx: 6.05, sy: 0.45, rx: 7.05, ry: 1.7 },
    soot: [[PIPE_X, TAIL_Z], [-PIPE_X, TAIL_Z]], mark: { x: 4.6, z: 1.4, tx: 4.6, tz: 1.4 }, well: CAN.well(EYE[2] - 0.75, EYE[2] + 1.2, 0.045, 8),
  };
  return out;
}
export const build = K.whole(steps);
