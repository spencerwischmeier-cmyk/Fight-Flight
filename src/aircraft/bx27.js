// The BX-27 Halyard: a fighter whose two pairs of wings are one. (docs/AIRCRAFT.md is the contract; the pieces come from
// src/airframe-kit.js and foes-kit.js; the wing's own line is bx27-loop.js.)
// An invented design: the front wing is low and sweeps back from behind the cockpit, the rear one stands on a short fin,
// sweeps FORWARD and comes down to meet it, and the two run into each other round a curved end plate with no corner
// anywhere. All four trailing edges carry a control surface: to raise the nose the front pair goes down and the rear pair
// up, so the whole aircraft is lifted as well as turned. A slim body with a waist between the wings, two cheek intakes under the
// front wing's roots, one plain round pipe with a cooling ring round it, one long clear hood.
import * as K from '../airframe-kit.js';
import { frontAt, rearAt, station, endPlate, onLoop, flatX, LOOP, RISE, FALL, REAR_TIP, REAR_Z, rearUp, rearDown } from './bx27-loop.js';
import { plainPipe } from './pipes.js';
import { aerial, scoop, vents } from './vents.js';
import { door } from './ashwing.js';
import * as F from './foes-kit.js';

const { DEG, lerp } = K;

// ---- the design
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-7.05, 0.02, -0.17, -0.21, -0.19, 2.0, 0.60],
  [-6.96, 0.09, -0.105, -0.27, -0.185, 2.0, 0.58],
  [-6.7, 0.175, -0.03, -0.34, -0.18, 2.0, 0.63],
  [-6.1, 0.30, 0.09, -0.44, -0.16, 2.0, 0.72],
  [-5.2, 0.43, 0.24, -0.54, -0.14, 2.0, 0.82],
  [-4.1, 0.54, 0.37, -0.62, -0.13, 2.05, 0.90],
  [-2.9, 0.62, 0.47, -0.68, -0.12, 2.2, 0.92],
  [-1.4, 0.66, 0.54, -0.70, -0.10, 2.3, 0.88],
  [0.2, 0.61, 0.54, -0.655, -0.07, 2.3, 0.84],
  [1.7, 0.54, 0.525, -0.575, -0.03, 2.2, 0.76],
  [3.1, 0.54, 0.54, -0.52, 0.01, 2.1, 0.64],
  [4.5, 0.585, 0.585, -0.525, 0.03, 2.0, 0.55],
  [5.9, 0.575, 0.60, -0.54, 0.03, 2.0, 0.51],
];
const NOSE_Z = -7.05, TAIL_Z = 5.9, ENGINE_Y = 0.03, EXIT_Z = 6.95;
const BODY = K.makeBody(KEYS, (z, x, xh) => 0.2 * F.ramp(-2.9, -1.2, z) * (1 - 0.55 * F.ramp(0.4, 3.0, z)) * (1 - F.ramp(4.2, 5.8, z)) * F.gauss(x / 0.3) * (1 - Math.pow(xh, 5)));      // the spine from the hood to the fin
const CAN = K.hood({ topY: BODY.topY, z0: -5.5, z1: -0.7, crown: [-3.45, 0.965], wide: [-3.75, 0.425], end: [-2.2, 0.79, 0.345], lean: 20, bend: 0.82, blunt: 0.74, tail: 0.3 });
const BOW_Z = -4.3, EYE = [0, 0.66, -3.92], HEAD = [0, 0.68, -3.57];
// the control surfaces: the hinge lines run square to nothing, each a steady share of its own wing
const FRONT = { a: 1.32, b: 3.66, frac: st => 1 - lerp(0.52, 0.34, (st.s - 1.32) / 2.34) / K.chordOf(st) };
const REAR = { a: 0.42, b: 3.72, frac: st => 1 - lerp(0.5, 0.34, (st.s - 0.42) / 3.3) / K.chordOf(st) };
const SLAT = { a: 1.45, b: 3.8, frac: 0.15, under: 0.08, lift: 0.007, thick: 0.006 };
const ROOT = [0.6, 1.75, 0.95];          // the front wing's leading edge curves forward from here (metres out) to there
// the fin: short and swept, standing on the spine, with the rear wing across its top under a slim fairing
const FIN_Y = 0.57, FIN_TOP = LOOP.topY - FIN_Y;
const finAt = () => F.finSections(1, [0, FIN_Y], 0, [[-0.07, 3.33, 5.84, 0.08], [0, 3.42, 5.86, 0.08], [FIN_TOP, 4.46, 5.98, 0.095]]);
const RUDDER = { a: 0.24, b: FIN_TOP - 0.2, frac: st => 1 - lerp(0.62, 0.46, st.s / 1.3) / K.chordOf(st) };
const TOP_POD = { x: 0, y: LOOP.topY - 0.005, rx: 0.135, ry: 0.15, stations: [[3.5, 0.03], [3.64, 0.36], [3.95, 0.78], [4.5, 1], [5.5, 1], [6.1, 0.72], [6.5, 0.36], [6.72, 0.05]] };
const CHEEK = { centre: [0.915, -0.44], half: [0.285, 0.33], square: 0.5, lean: -0.03, rakeFrom: [0.63, -0.11], rake: [0.4, 0.5] }, LIP = -3.0;
// (behind the mouth the trunk leans in toward the body and is one with its side by the waist: it never comes to a point of its own)
const CHEEK_BACK = [[4.3, 0.3, 0], [3.5, 0.52, 0], [2.5, 0.77, 0], [1.2, 0.95, 0], [-0.4, 1.02, 0.1], [-2.0, 1.03, 0.65], [-2.9, 1.0, 1]], leanIn = z => { const k = F.ramp(-0.5, 4.2, z); return [-0.56 * k, 0.18 * k]; };
const BRAKE = { z0: 0.75, z1: 2.35, half: 0.27 };
const RAILS = [2.05, 3.25], RAIL_UP = 0.115;          // (the pylon's head ends inside the wing, which is thin)
const PIPE = { x: 0, y: ENGINE_Y, start: 5.62, exit: EXIT_Z, r0: 0.495, r1: 0.385 };

// A skin that shows from above and from below: whole triangles above `y` take the upper paint, those below it the lower (a
// line of triangles stretched between the two would smear one across the other).
function twoTone(g, y, dz = 0) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, seen = new Map(), pos = [], nor = [], uv = [], idx = [];
  for (let t = 0; t < I.length; t += 3) {
    const top = (P.getY(I[t]) + P.getY(I[t + 1]) + P.getY(I[t + 2])) / 3 > (typeof y === 'function' ? y((P.getZ(I[t]) + P.getZ(I[t + 1]) + P.getZ(I[t + 2])) / 3) : y);
    for (let k = 0; k < 3; k++) {
      const v = I[t + k], key = v * 2 + (top ? 1 : 0);
      if (!seen.has(key)) { seen.set(key, pos.length / 3); pos.push(P.getX(v), P.getY(v), P.getZ(v)); nor.push(N.getX(v), N.getY(v), N.getZ(v)); uv.push(...(top ? F.uvTop : F.uvBottom)(P.getX(v), P.getZ(v) + dz)); }
      idx.push(seen.get(key));
    }
  }
  const out = g.clone(), B = (a, n) => new P.constructor(new Float32Array(a), n);
  out.setAttribute('position', B(pos, 3)); out.setAttribute('normal', B(nor, 3)); out.setAttribute('uv', B(uv, 2)); out.setIndex(idx);
  return out;
}

// The soft join along both edges of an intake's trunk (the kit's cowlJoin, for a trunk that leans in).
function cheekJoin(sign) {
  const whole = CHEEK_BACK.toReversed(), { centre, half, square, lean, rakeFrom, rake } = CHEEK, mid = z => { let i = 0; while (i < whole.length - 2 && z > whole[i + 1][0]) i++; return K.mix3(whole[i], whole[i + 1], (z - whole[i][0]) / (whole[i + 1][0] - whole[i][0])); };
  // (the upper one begins behind the front wing, whose own soft join is ahead of it: the two cut through each other in a ragged line)
  const lists = { 1: whole, [-1]: [mid(-0.78), mid(0.1), ...whole.filter(r => r[0] > 0.5)] };
  return [1, -1].flatMap(turn => { const rows = lists[turn], n = rows.length - 1; return K.fillet({
    body: BODY, normal: [0, 1, 0], from: 0, limit: 2.6, faces: [1], r: 0.15, out: 0.13, M: 3, uvUp: turn > 0 ? F.down : F.up, own: rows.map((_, i) => i / n), lead: 0.25, trail: 0.12,
    away: J => { const [dx, dy] = leanIn(J[2]), x = J[0] - sign * (centre[0] + dx), y = J[1] - centre[1] - dy, l = Math.hypot(x, y) || 1; return [x / l, y / l, 0]; },
    skinAt: (t, c) => {
      const i = Math.min(n - 1, Math.floor(c * n)), [z, grow, slant] = K.mix3(rows[i], rows[i + 1], c * n - i), a = Math.PI + turn * t, ca = Math.cos(a), sa = Math.sin(a);
      const ex = Math.sign(ca) * Math.abs(ca) ** square, ey = Math.sign(sa) * Math.abs(sa) ** square, x = centre[0] + ex * half[0] * grow + ey * lean, y = centre[1] + ey * half[1] * grow, zz = z + slant * ((x - rakeFrom[0]) * rake[0] + (rakeFrom[1] - y) * rake[1]), [dx, dy] = leanIn(zz);
      return [sign * (x + dx), y + dy, zz];
    },
  }); });
}

export function* steps({ far = false } = {}) {
  const plain = far || K.GRADE.plain;
  const skin = K.fuselage(BODY, { rings: far ? 10 : 50, cols: far ? 9 : 27, capCols: far ? 9 : 61, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [0], y: ENGINE_Y, r: 0.44 } });
  if (!plain) { const tip = (r, z) => Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 4; return [Math.cos(a) * r, -0.19 + Math.sin(a) * r, z]; }); skin.push(K.surface([tip(0.024, NOSE_Z + 0.012), tip(0.018, NOSE_Z - 0.006), tip(0.001, NOSE_Z - 0.013)], F.up, [0, 0, -1])); }          // (the very tip, closed)
  yield;
  const dark = [], noz = [], bores = [], lights = [], out = { hinges: {}, drives: {} };
  let slatLine = null;

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L', straight = frontAt(s), front = far ? straight : Object.assign(K.rooted(straight, ...ROOT), { normal: straight.normal }), rear = rearAt(s);
    // the front wing, its flap (down with the stick back: it lifts the nose) and the slat along its leading edge
    const f = F.wingPanel({ sign: s, at: front, normal: front.normal, far, spans: far ? [0.5, LOOP.s1] : [0.6, 0.69, 0.77, 0.85, 0.93, 1.02, 1.12, 1.22, 2.4, 3.3, LOOP.s1], cut: FRONT, wicks: 0 });
    skin.push(...f.fixed);
    if (f.moving) { raise(f.moving, front.normal); dark.push(...f.dark); F.mover(out, 'flap' + side, f.moving, f.hinge.origin, f.hinge.axis, { pitch: 8 * DEG, roll: -s * 18 * DEG, flap: 22 * DEG, max: 32 * DEG }); }
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: front, normal: front.normal, from: 0.4, r: 0.17, out: 0.14, to: FRONT.a - 0.04, uvUp: F.up, uvDown: F.down }));      // the soft join (the leading edge itself runs forward along the shoulder, over the intake)
    if (f.moving) {
      const sl = F.slat({ sign: s, at: front, normal: front.normal, ...SLAT });
      F.mover(out, 'slat' + side, sl.geo, sl.origin, sl.axis, { flap: -16 * DEG, pitch: [0, -6 * DEG], max: 20 * DEG });
      if (s > 0) slatLine = sl.line;
    }
    yield;
    // the rear wing, and its surface that goes the other way
    const r = K.flyingSurface({ at: rear, normal: rear.normal, far, K: far ? 2 : 14, spans: [0.02, 0.42, 1.2, 2.4, 3.3, REAR_TIP], cut: REAR, wicks: 3, uvUp: rearUp, uvDown: rearDown }); if (r.hinge && s < 0) r.hinge.axis.negate();
    skin.push(...r.fixed);
    if (r.moving) { raise(r.moving, rear.normal); dark.push(...r.dark); F.mover(out, 'elevon' + side, r.moving, r.hinge.origin, r.hinge.axis, { pitch: -25 * DEG, roll: -s * 21 * DEG, flap: 7 * DEG, max: 31 * DEG }); }
    yield;
    skin.push(...endPlate(s, { far }));
    yield;

    // the cheek intake: its trunk is the body's own shoulder under the wing's root and runs out at the waist
    const it = K.intake({
      ...CHEEK, sign: s, uv: F.uvBottom, n: far ? 6 : 22, probe: far ? 0 : 6,
      outer: far ? [[3.0, 0.5, 0], [1.2, 0.95, 0], [LIP, 1, 1]] : [...CHEEK_BACK, [-2.98, 0.985, 1], [LIP, 0.95, 1], [-2.95, 0.915, 1], [-2.75, 0.9, 0.9]],
      duct: far ? [[LIP + 0.02, 0.95, 1], [LIP + 0.1, 0.03, 1]] : [[-2.75, 0.9, 0.9], [-2.3, 0.86, 0.6], [-1.8, 0.78, 0.3], [-1.3, 0.66, 0.1], [-1.2, 0.03, 0]],
    });
    { const P = it.skin.attributes.position; for (let i = 0; i < P.count; i++) { const [dx, dy] = leanIn(P.getZ(i)); P.setX(i, P.getX(i) + s * dx); P.setY(i, P.getY(i) + dy); } it.skin.computeVertexNormals(); }
    skin.push(twoTone(it.skin, z => CHEEK.centre[1] + 0.02 + leanIn(z)[1])); dark.push(it.inside);
    if (far) continue;
    skin.push(...cheekJoin(s));
    // the plate that keeps the slow air off the body out of the mouth: as tall as the mouth, raked with it, its lower corner round; and the dark slot behind it
    { const sp = K.splitter({ ...CHEEK, sign: s, body: BODY, lip: LIP, gap: 0.05, ahead: 0.1, uv: F.uvBottom }); dark.push(...sp.dark); }
    skin.push(K.slab(Array.from({ length: 8 }, (_, i) => { const v = i / 7, y = lerp(-0.118, -0.752, v), zf = LIP - 0.24 + 0.36 * v + 0.16 * Math.max(0, (v - 0.72) / 0.28) ** 2.4; return [0, 0.4, 1].map(u => [s * lerp(0.67, 0.68, u), y + 0.05 * u * (v - 0.35), lerp(zf, LIP + 0.5, u)]); }), 0.012, (px, py, pz) => F.uvBottom(px + s * (py + 0.4) * 0.5, pz), [s, 0, 0]));
    yield;
    // the weapon rails, under the front wing only
    for (const x of RAILS) { const st = front(x); skin.push(...F.rail(st.le[0], st.le[1] - RAIL_UP, st.le[2] - 0.42, st.le[2] + 1.25, 0.17)); }
    // over each hinge the jack that moves the surface, in its own slim fairing; and one at the rear wing's root on each side
    skin.push(...K.tracks({ sign: s, at: front, xs: plain ? [2.65] : [1.62, 2.65, 3.5], hinge: FRONT.frac, long: 0.62, rx: 0.036, ry: 0.052, uv: F.uvBottom }));
    skin.push(...K.tracks({ sign: s, at: rear, xs: plain ? [2.0] : [0.85, 2.05, 3.3], hinge: REAR.frac, long: 0.62, rx: 0.036, ry: 0.05, uv: (x, z) => rearDown(x, 0, z) }));
    // a row of little blades ahead of the front flap that stir the air down onto it
    if (!plain) skin.push(...stirrers(front, s, 2.3, 3.6, 7, 0.44));
    // light strips: along the nose, and on the outside of each end plate
    lights.push(F.bodyStrip(BODY, s, -6.35, -5.75, 0.72, 0.88));
    lights.push(K.surface([5.08, 5.26, 5.44].map(p => [0.36, 0.45, 0.54].map(c => onLoop(p, c, -1, s, 0.006))), () => [0.5, 0.5], [s, 0, 0]));
  }
  yield;

  // the fin and its rudder, and the long fairing on its top that the rear wing passes through
  const at = finAt(), f = F.fin({ at, far, single: true, spans: [-0.07, 0, 0.24, 0.7, FIN_TOP], cut: RUDDER });
  skin.push(...f.fixed);
  if (!far) skin.push(...K.fillet({ body: BODY, at, normal: at.normal, from: -0.07, r: 0.2, out: 0.24, to: RUDDER.a - 0.03, K: 12, uvUp: F.up, uvDown: F.up }));
  if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder', f.moving, f.hinge.origin, f.hinge.axis, { yaw: 22 * DEG, max: 26 * DEG }); }
  yield;
  skin.push(twoTone(K.pod({ ...TOP_POD, n: far ? 6 : 14, uvTop: F.uvTop, uvBottom: F.uvBottom }), TOP_POD.y, REAR_Z));
  if (!far) {
    const podAs = K.podBody(TOP_POD);
    for (const s of [1, -1]) { const w = rearAt(s); skin.push(...K.fillet({ body: podAs, at: w, normal: w.normal, from: 0.03, r: 0.07, out: 0.2, to: REAR.a - 0.03, K: 12, uvUp: rearUp, uvDown: rearDown })); }
    lights.push(F.finStrip(at, 1.15, 1.23, 1), F.finStrip(at, 1.15, 1.23, -1));
  }
  yield;

  // the jet pipe: a plain cone of rolled steel, and round it a ring that stands off on struts and draws cool air in over it
  const nk = K.nozzle({ ...PIPE, pipeEnd: 4.7, tail: TAIL_Z, inner: false, n: far ? 8 : 28, far }), nz = far ? nk : plainPipe(nk, { ...PIPE, laps: [0.5] });
  noz.push(...nz.shell); bores.push(nz.bore); dark.push(...nz.dark);
  if (!far) { const e = ejector(plain); skin.push(...e.skin); noz.push(...e.noz); }
  warm(nz.shell);
  yield;

  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.007, slant: 0.4, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (!far) {
    // the air brake: a long door on the spine ahead of the fin
    const rows = [];
    for (let i = 0; i <= 6; i++) { const z = lerp(BRAKE.z0, BRAKE.z1, i / 6), row = []; for (let k = 0; k <= 8; k++) { const x = lerp(-BRAKE.half, BRAKE.half, k / 8); row.push([x, BODY.topY(z, x), z]); } rows.push(row); }
    const origin = [0, BODY.topY(BRAKE.z0, 0) + 0.014, BRAKE.z0], d = F.door(rows, [0, 1, 0], F.up, origin);
    dark.push(d.well);
    F.mover(out, 'brake', d.panel, origin, [1, 0, 0], { brake: -52 * DEG, max: 56 * DEG });
    skin.push(can.fairing);
    if (!K.GRADE.plain) for (const sign of [1, -1]) for (const [z0, z1] of [[3.55, 4.6], [4.65, 5.7]]) skin.push(...door({ sign, x0: 0.03, x1: 0.4, z0, z1, body: BODY, uv: F.uvBottom }));          // the engine's doors
    // the cooling ring's air: a small scoop each side of the fin's foot; slats over the engine behind them
    for (const s of [1, -1]) { const sc = scoop({ x: s * 0.36, z: 2.75, long: 0.62, wide: 0.075, high: 0.085, skinY: BODY.topY, uv: F.up, n: 8 }); skin.push(...sc.skin); dark.push(...sc.dark, ...vents({ x0: s * 0.22, x1: s * 0.42, z: 4.35, n: 3, gap: 0.11, deep: 0.034, rake: 0.22, skinY: BODY.topY })); }
    dark.push(...K.probes(BODY, [-6.0]),
      // eyes that watch for missiles: a flat dark pane on each cheek of the nose and on each side of the top fairing's tail; the fuel pipe that ends there
      ...[1, -1].flatMap(s => [pane(BODY, s, -5.62, -5.4, -24 * DEG, 10 * DEG), pane(K.podBody(TOP_POD), s, 5.98, 6.16, -20 * DEG, 30 * DEG)]), F.barrel(0, TOP_POD.y - 0.075, 6.2, 6.62, 0.014, 6), aerial('shark', -0.35, BODY.topY), K.blade(0, BODY.bottomY(-4.9, 0), -4.9, -1), ...K.muzzle({ x: 0.4, y: BODY.topY(-3.9, 0.4) - 0.012, z: -3.9, r: 0.032, skinY: BODY.topY, trough: 0.6 }));
    out.frame = can.frame; out.seat = c.seat; out.lights = K.merge(lights);
  }
  yield;
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c?.pilot, nozzles: K.merge(noz), bores: K.merge(bores), discs: [nz.disc] });

  const plate = onLoop((LOOP.s1 + LOOP.s2) / 2, 0.02, -1, 1), trail = station(5.9).te, z = (s, c) => { const st = station(s); return lerp(st.le[2], st.te[2], c); };
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[0, ENGINE_Y, EXIT_Z - 0.1]], flameWide: 0.78,
    wingtipR: trail, wingtipL: [-trail[0], trail[1], trail[2]],
    lights: { right: plate, left: [-plate[0], plate[1], plate[2]], tail: [0, TOP_POD.y, 6.74], beacon: [0, BODY.topY(0.35, 0) + 0.05, 0.35] },
    gun: [0.4, BODY.topY(-3.9, 0.4) + 0.01, -4.05],
    rails: RAILS.toReversed().flatMap(x => { const st = station(x), y = st.le[1] - RAIL_UP - 0.236, zr = st.le[2] + 0.42; return [[x, y, zr], [-x, y, zr]]; }),
  };
  const X = s => flatX(s), WING = [[0.66, z(0.66, 0)], [X(LOOP.s1), z(LOOP.s1, 0)], [X(LOOP.s1), z(LOOP.s1, 1)], [2.2, z(2.2, 1)], [0.66, z(0.66, 1)]];
  const E = LOOP.end, zr = (s, c) => z(s, c) + REAR_Z, STAB = [[0.13, zr(E - 0.13, 0)], [LOOP.x2, zr(LOOP.s2, 0)], [LOOP.x2, zr(LOOP.s2, 1)], [0.13, zr(E - 0.13, 1)]];          // (where the rear wing lies on the sheet)
  const lies = (y, slope, pts) => ({ wing: pts, y, rise: slope });          // (a hard pull's mist lies on both pairs, each at its own height)
  out.anchors.mist = [lies(station(0.66).le[1], Math.tan(RISE), [WING[0], WING[1], WING[2], WING[4]]), lies(station(E - 0.13).le[1], -Math.tan(FALL), STAB.map(([x, za]) => [x, za - REAR_Z]))];
  const TAIL = [[3.42, 0], [4.5, FIN_TOP - 0.02], [6.0, FIN_TOP - 0.02], [5.88, 0]];
  // on the end plate, unrolled: the joint where it is bolted on, two ribs and the spar
  const across = (s, rear) => [0.03, 0.97].map(c => [flatX(s, rear), (rear ? zr : z)(s, c)]), along = (c, a, b) => Array.from({ length: 6 }, (_, i) => { const s = lerp(a, b, i / 5); return [flatX(s), z(s, c)]; });
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0.3, z(0.3, 0)], ...WING, [0.3, z(0.3, 1)]],
    STAB, stabHinge: [[0.42, zr(E - 0.42, 0.72)], [LOOP.x2 - 0.1, zr(LOOP.s2 + 0.1, 0.7)]],
    TAIL, tailFull: [[3.33, -0.07], ...TAIL, [5.84, -0.07]], finMark: { x: 4.86, y: 0.8, sx: 4.8, sy: 0.3, rx: 4.08, ry: 0.44 },
    // (the body's end is bare metal round the engine, blued and browned toward the pipe, in panels that do not end in one line; the ring behind it the same, further gone)
    zones: [
      { kind: 'titanium', on: 'top', mirror: false, pts: [[-0.7, 5.02], [-0.34, 5.02], [-0.34, 4.74], [0.34, 4.74], [0.34, 5.02], [0.7, 5.02], [0.7, 5.97], [-0.7, 5.97]], from: [0, 6.75] },
      { kind: 'titanium', on: 'bottom', mirror: false, pts: [[-0.7, 4.86], [-0.42, 4.62], [0.42, 4.62], [0.7, 4.86], [0.7, 5.97], [-0.7, 5.97]], from: [0, 6.75] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-0.68, 5.975], [0.68, 5.975], [0.68, 6.52], [-0.68, 6.52]], from: [0, 7.25] },
    ],
    soot: [[0, 6.95]], mark: { x: 2.3, z: -0.48, tx: 2.3, tz: -0.45 }, well: CAN.well(-4.85, -2.7, 0.055, 8),
    more: [{ pts: [[-BRAKE.half, BRAKE.z0], [BRAKE.half, BRAKE.z0], [BRAKE.half, BRAKE.z1], [-BRAKE.half, BRAKE.z1]], closed: true },
      { pts: across(LOOP.s1), mirror: true }, { pts: across(4.6), mirror: true }, { pts: across(5.6), mirror: true }, { pts: along(0.3, LOOP.s1, 5.9), mirror: true }, { pts: across(5.3, true), mirror: true }, { pts: across(6.0, true), mirror: true }, { pts: across(LOOP.s2, true), mirror: true },
      ...(slatLine ? [{ pts: slatLine, mirror: true }] : [])],
  };
  return out;
}

// Both wings are seen from behind at a grazing angle nearly all the time. There the dark wall ahead of a hinge, a third of a pixel high, broke up
// into a row of dashes. So the round nose of each surface stands a few millimetres above the skin ahead of it: from behind it hides the wall, from above the gap is as it was.
const raise = (g, n) => g.translate(n[0] * 0.01, n[1] * 0.01, 0);
// The pipe's cone wears the warm brown end of the burnt metal's picture: its middle is as dark as rubber, and from the chase camera the whole
// tail was one black hole.
function warm(shell) { for (const g of shell) { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) if (U.getY(i) < 0.7) U.setY(i, 0.74 + 0.34 * U.getY(i)); } }
// Small upright blades in a row across a wing's upper face at the chord share `c`, each turned a little to the air, every other one the other way.
function stirrers(at, sign, a, b, n, c) {
  return Array.from({ length: n }, (_, i) => {
    const st = at(lerp(a, b, i / (n - 1))), p = K.mix3(st.le, st.te, c), y = p[1] + K.halfThick(st, c), turn = (i % 2 ? 1 : -1) * 0.011;
    const face = d => K.surface([[[p[0] - turn, y - 0.008, p[2] - 0.035], [p[0] + turn, y - 0.008, p[2] + 0.035]], [[p[0] - turn * 0.2, y + 0.022, p[2] - 0.008], [p[0] + turn, y + 0.022, p[2] + 0.033]]], F.up, [d, 0, 0]);
    return [face(1), face(-1)];
  }).flat();
}
// A dark pane let into a body's flank: from z0 to z1 and between two angles round the section, with its front edge raked.
function pane(body, sign, z0, z1, a0, a1) {
  return K.surface([0, 0.5, 1].map(v => [0, 0.5, 1].map(u => { const z = lerp(z0, z1, v) + 0.06 * u * (1 - v), a = lerp(a0, a1, u), w = body.fus(z).w * Math.cos(a), x = (body.cx ?? 0) + w, y = Math.sin(a) >= 0 ? body.topY(z, x) : body.bottomY(z, x), n = K.bodyNormal(body, z, a); return [sign * (x + n[0] * 0.005), y + n[1] * 0.005, z]; })), K.DARK_UV, [sign, 0, 0]);
}

// The ring round the jet pipe: a short thick-lipped sleeve, open at both ends, on six thin struts. Its outside is skin: heat-stained
// metal laid out on the paint sheet behind the body (ring zones in `paint`), the way round it unrolled, so nothing is stretched down its sides.
const RING_X = 0.62;
function ejector(plain) {
  const n = plain ? 12 : 44, z0 = 5.99, z1 = 6.5, uv = (px, py, pz, v, u) => [0.022 + 0.06 * Math.abs(((u * 12) % 1) * 2 - 1), 0.86 + 0.1 * v], C = [0, ENGINE_Y, (z0 + z1) / 2];
  const ring = (z, r) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [Math.cos(a) * r, ENGINE_Y + Math.sin(a) * r, z]; });
  // (two halves, the upper one on the sheet's upper side and the lower one on its lower)
  const outside = rows => [1, -1].map(up => K.surface(rows.map(([z, r]) => Array.from({ length: n / 2 + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [Math.cos(a) * r, ENGINE_Y + up * Math.sin(a) * r, z]; })), (px, py, pz, v, u) => (up > 0 ? F.uvTop : F.uvBottom)(RING_X * (1 - 2 * u), pz), null, C));
  if (plain) return { skin: outside([[z0, 0.55], [z1, 0.52]]), noz: [K.surface([ring(z1, 0.52), ring(z1 - 0.02, 0.44)], uv, [0, 0, 1])] };          // (a wingman's: thinned to a few triangles, two thin skins would tear)
  const skin = outside([[z0, 0.536], [z0 + 0.012, 0.556], [z0 + 0.05, 0.562], [z0 + 0.3, 0.553], [z1 - 0.02, 0.524], [z1, 0.514]]);
  const noz = [K.surface([ring(z0, 0.536), ring(z0 + 0.03, 0.521), ring(z1 - 0.1, 0.499), ring(z1, 0.504)], uv, null, C, true), K.surface([ring(z1, 0.504), ring(z1, 0.514)], uv, [0, 0, 1])];
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) * Math.PI / 3, at = (r, z) => [Math.cos(a) * r, ENGINE_Y + Math.sin(a) * r, z]; noz.push(K.flat(K.bar(at(0.45, 6.2), at(0.51, 6.2), 0.016, 0.12), 0.3, 0.9)); }
  return { skin, noz };
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
