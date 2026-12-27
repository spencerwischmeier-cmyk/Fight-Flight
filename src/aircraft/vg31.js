// The VG-31 Longreach: a swing-wing interceptor: the fastest; its wings sweep back as speed builds.
// An invented design, and meant to look like no aircraft that ever flew: big and long-nosed, two engines side by
// side, each fed by a tall raked intake under its glove (round 22), a fixed glove each side and an outer wing that swings on a
// pivot in the glove (20 degrees of sweep when slow, 65 when fast, where its leading edge lines up with the
// glove's), one tall fin with the rudder that carries the all-moving tailplanes on its top (round 23: with tailplanes on the engines' flanks,
// the place every swing-wing that ever flew has them, a picture from the side came near several), and an air brake on the back between the engines.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { tipped, tipSpans } from './tips.js';
import { flatScreen, pane } from './panes.js';
import { boatTail } from './boattail.js';
import { petalled } from './pipes.js';
import { aerial, plate, vents } from './vents.js';
import { boss, conduit, dispenser } from './trim.js';
import { boxRamp } from './boxmouth.js';

const { DEG, lerp, clamp, uvTop, uvBottom, uvTail } = K;
const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);

// ---- the body: a round radar nose growing into a deep square-shouldered middle with the intake trunk under it
const KEYS = [
  // z       w     yt     yb     yc     a    b
  [-10.3, 0.02, -0.12, -0.16, -0.14, 2.0, 0.75],
  [-9.7, 0.20, 0.03, -0.27, -0.12, 2.0, 0.75],
  [-8.6, 0.42, 0.23, -0.43, -0.09, 2.0, 0.78],
  [-7.4, 0.60, 0.40, -0.56, -0.07, 2.0, 0.80],
  [-6.0, 0.74, 0.52, -0.67, -0.05, 2.1, 0.85],
  [-4.6, 0.92, 0.62, -0.76, -0.03, 2.4, 0.85],
  [-3.4, 1.22, 0.70, -0.84, 0.00, 3.0, 0.75],
  [-2.0, 1.52, 0.76, -0.92, 0.03, 3.6, 0.65],          // from here back square-shouldered, with a flat belly between the two trunks
  [-0.5, 1.76, 0.80, -1.04, 0.05, 4.0, 0.60],
  [2.0, 1.82, 0.80, -1.10, 0.05, 4.0, 0.60],
  [4.5, 1.74, 0.74, -1.04, 0.05, 4.0, 0.60],
  [6.8, 1.58, 0.64, -0.90, 0.04, 4.0, 0.60],
  [8.6, 1.45, 0.57, -0.68, 0.03, 4.0, 0.60],
];
const NOSE_Z = -10.3, TAIL_Z = 8.6, ENGINE_X = 0.78, ENGINE_Y = -0.05, EXIT = 9.9;
const BODY = K.makeBody(KEYS, (z, x, xh) => {
  const keep = 1 - Math.pow(xh, 5);
  return 0.2 * ramp(-4.2, -2.3, z) * (1 - ramp(-0.5, 3.2, z)) * gauss(x / 0.5) * keep          // the spine behind the canopy
    + 0.23 * ramp(1.4, 6.0, z) * gauss((Math.abs(x) - ENGINE_X) / 0.45) * keep;                // a shoulder over each engine, a hollow at the fin's foot (round 17)
}, [3.2, 0.6]);
const { topY, bottomY } = BODY;
// (round 22) two tall mouths under the gloves, their roofs far ahead of their floors, as the fastest of all needs; it had one shallow shovel under its belly
const BOX = { centre: [1.6, -0.27], half: [0.44, 0.55], square: 0.26, lean: 0.2, rakeFrom: [1.16, 0.28], rake: [1.0, 0.12] }, LIP = -3.7;

// ---- the swing wing. The pivot sits in the glove; the outer wing is drawn (and painted) where it sits when spread.
const WING_Y = 0.42, PIVOT = [2.5, WING_Y, 0.8], AHEAD = 0.9, BEHIND = 1.6, REACH = 4.5;      // chord ahead of and behind the pivot; pivot to tip
const SPREAD = 20 * DEG, SWEPT = 65 * DEG, GLOVE_X = 3.12, FLAP = { a: 0.78, b: 3.9 };      // (the flap: from just outside the glove, along the wing from the pivot)
const wingAt = sign => tipped(s => {
  const f = clamp(s / REACH, 0, 1);
  const st = { le: [sign * (PIVOT[0] + s), WING_Y, PIVOT[2] - AHEAD + s * Math.tan(SPREAD)], te: [sign * (PIVOT[0] + s), WING_Y, PIVOT[2] + BEHIND + s * 0.098], s };
  st.t = K.chordOf(st) * lerp(0.052, 0.036, f);
  return st;
}, REACH, { run: 0.54, lead: 0.62, trail: 0.1 });
// A leading-edge slat: a thin shell lying on the wing's nose from SLAT.a to SLAT.b along the wing. Its hinge line
// runs below and behind the leading edge, so a NEGATIVE angle slides it forward and down and opens a slot behind
// it (the same on both sides). It is mounted on the wing, and swings back with it.
const SLAT = { a: 0.95, b: 3.95 };
function slat(sign) {
  const sts = [SLAT.a, lerp(SLAT.a, SLAT.b, 1 / 3), lerp(SLAT.a, SLAT.b, 2 / 3), SLAT.b].map(wingAt(sign));
  const CS = [[1, 0.15], [1, 0.09], [1, 0.045], [1, 0.012], [0, 0], [-1, 0.012], [-1, 0.03], [-1, 0.055]];       // round the nose: [upper or lower face, how far along the chord]
  const shell = high => sts.map(st => CS.map(([side, c]) => { const w = Math.min(1, c / (side < 0 ? 0.055 : 0.15)), lift = lerp(high, high - 0.017, w * w), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + side * (K.halfThick(st, c) + lift), p[2] - (side ? 0 : lift)]; }));
  const O = shell(0.015), I = shell(0.003), n = sts.length - 1, e = CS.length - 1;
  const mid = K.mix3(K.mix3(sts[1].le, sts[1].te, 0.07), K.mix3(sts[2].le, sts[2].te, 0.07), 0.5);
  const uv = (x, y, z) => (y >= WING_Y ? uvTop(x, z) : uvBottom(x, z)), col = (g, k) => g.map(r => r[k]);
  const geo = K.merge([
    K.surface(O, uv, null, mid), K.surface(I, uv, null, mid, true),
    K.surface([col(O, 0), col(I, 0)], uv, [0, 0, 1]), K.surface([col(O, e), col(I, e)], uv, [0, 0, 1]),
    K.surface([O[0], I[0]], uv, [-sign, 0, 0]), K.surface([O[n], I[n]], uv, [sign, 0, 0]),
  ]);
  const ha = [sts[0].le[0], WING_Y - 0.3, sts[0].le[2] + 0.22], hb = [sts[n].le[0], WING_Y - 0.3, sts[n].le[2] + 0.22];
  geo.translate(-ha[0], -ha[1], -ha[2]);
  const axis = new THREE.Vector3(hb[0] - ha[0], 0, hb[2] - ha[2]).normalize().multiplyScalar(sign);      // along the leading edge, toward +X on both sides
  return { geo, origin: new THREE.Vector3(ha[0], ha[1], ha[2]), axis };
}
// The glove: its leading edge is the line the swept wing's leading edge falls on (through the glove's outer corner).
const GLOVE_LE = x => PIVOT[2] - AHEAD + (GLOVE_X - PIVOT[0]) * Math.tan(SPREAD) - (GLOVE_X - x) * Math.tan(SWEPT);
const GLOVE_TE = x => lerp(4.3, 3.5, (x - 1.45) / (GLOVE_X - 1.45));
const gloveAt = sign => x => {
  const st = { le: [sign * x, WING_Y, GLOVE_LE(x)], te: [sign * x, WING_Y, GLOVE_TE(x)], s: x };
  st.t = lerp(0.36, 0.23, clamp((x - 1.0) / (GLOVE_X - 1.0), 0, 1));
  return st;
};

const gloveTop = (z, x) => { const st = gloveAt(1)(Math.abs(x)); return WING_Y + K.halfThick(st, clamp((z - st.le[2]) / (st.te[2] - st.le[2]), 0, 1)); };

// ---- tail
// two small fins under the engines, leaning outward
const VFIN = { x: 1.05, y: -0.7, cant: 28 * DEG, h: 0.58 };          // (0.8 deep they went through the runway by a hand when it lifted its nose)
const vfinAt = sign => s => {
  const f = clamp(s / VFIN.h, 0, 1), st = { le: [sign * (VFIN.x + s * Math.sin(VFIN.cant)), VFIN.y - s * Math.cos(VFIN.cant), lerp(5.2, 6.5, f)], te: [sign * (VFIN.x + s * Math.sin(VFIN.cant)), VFIN.y - s * Math.cos(VFIN.cant), lerp(8.1, 7.45, f)], s };
  st.t = Math.max(0.04, K.chordOf(st) * 0.05);
  return st;
};
// (a tee: they stand on the fin's top, a hand below its end, and hang five degrees. On the paint's sheet they keep the place beside the engines that they always had, SHEET_X
// further out than they stand: over the middle line they would share the back's paint)
const DROOP = 5 * DEG, STAB_IN = 0.11, STAB_REACH = 2.42, STAB_DROP = STAB_REACH * Math.tan(DROOP), SHEET_X = 1.5;
const STAB = [[STAB_IN, 6.95], [STAB_IN + STAB_REACH, 9.1], [STAB_IN + STAB_REACH, 10.05], [STAB_IN, 9.4]], onSheet = l => l.map(([x, z]) => [x + SHEET_X, z]);
const FIN_Y = 0.5, FIN_H = 3.0, RUDDER = { a: 0.45, b: 2.3 }, STAB_PIVOT = [STAB_IN, FIN_Y + 2.86, 8.45];
const finAt = tipped(s => {
  const f = clamp(s / FIN_H, 0, 1), st = { le: [0, FIN_Y + s, lerp(4.0, 7.4, f)], te: [0, FIN_Y + s, lerp(8.5, 9.1, f)], s };
  st.t = Math.max(0.04, K.chordOf(st) * lerp(0.05, 0.035, f));
  return st;
}, FIN_H, { run: 0.28, lead: 0.6 });

// ---- the cockpit: one seat under a bubble (a second seat in tandem made it read too much like real aircraft)
const CAN = flatScreen(K.hood({ topY, z0: -7.2, z1: -1.6, crown: [-4.85, 1.12], wide: [-5.25, 0.47], end: [-3.95, 1.04, 0.41], lean: 22, bend: 0.8, blunt: 0.8, tail: 0.34 }), { bowZ: -5.85, zF: -6.56, low: 0.14, high: 0.15 });
const HEAD_Z = -5.05;
const HEAD = [0, topY(HEAD_Z, 0) + 0.25, HEAD_Z];

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 12 : 50, cols: far ? 9 : 27, capCols: far ? 9 : 81, uvTop, uvBottom, pipes: far ? null : { xs: [ENGINE_X, -ENGINE_X], y: ENGINE_Y, r: 0.56 } });
  yield;
  const dark = [], noz = [], bores = [], discs = [], lights = [], hinges = {}, drives = {}, out = {};
  const Kc = far ? 2 : 12;

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    // the fixed glove, thick enough to swallow the wing's root
    skin.push(...K.flyingSurface({ at: gloveAt(s), spans: far ? [1.0, GLOVE_X] : [1.0, 1.5, 2.1, 2.7, GLOVE_X], normal: [0, 1, 0], K: Kc, uvUp: top, uvDown: bottom }).fixed);
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: gloveAt(s), normal: [0, 1, 0], from: 1.0, r: 0.24, out: 0.42, K: Kc, uvUp: top, uvDown: bottom }));      // the soft join where it grows out of the body
    // the outer wing, one piece that turns about the pivot
    const w = K.flyingSurface({ at: wingAt(s), far, cut: { ...FLAP, frac: st => 1 - lerp(0.62, 0.48, st.s / REACH) / K.chordOf(st) }, wicks: 2, spans: far ? [-0.4, REACH] : [-0.4, 0, 0.62, 1.6, 2.6, 3.6, ...tipSpans(REACH, 0.54)], normal: [0, 1, 0], K: Kc, rootWall: true, uvUp: top, uvDown: bottom });
    const pv = [s * PIVOT[0], PIVOT[1], PIVOT[2]];
    const sw = K.swing(w.moving ? [...w.fixed, ...w.dark] : w.fixed, pv, [0, -s, 0]);       // a positive angle carries the tip back
    out['wing' + side] = sw.moving; hinges['wing' + side] = sw.hinge;
    drives['wing' + side] = { sweep: SWEPT - SPREAD, max: 50 * DEG };
    if (w.moving) {
      // the flap rides the wing: its hinge is measured from the wing's pivot, and it swings back with the wing
      // (the axis is turned so a positive angle puts the trailing edge DOWN on both sides)
      if (s < 0) w.hinge.axis.negate();
      out['flap' + side] = w.moving;
      hinges['flap' + side] = { origin: w.hinge.origin.clone().sub(new THREE.Vector3(...pv)), axis: w.hinge.axis };
      drives['flap' + side] = { flap: 30 * DEG, roll: -s * 15 * DEG, max: 36 * DEG, parent: 'wing' + side };          // (with the tailplanes on the fin it is the flaps that roll it: round 23)
      const sl = slat(s);
      out['slat' + side] = sl.geo;
      hinges['slat' + side] = { origin: sl.origin.sub(new THREE.Vector3(...pv)), axis: sl.axis };
      drives['slat' + side] = { flap: -16 * DEG, max: 18 * DEG, parent: 'wing' + side };
    }

    // all-moving tailplanes on top of the fin: they pitch together, and lean a little against each other in a roll
    const tipY = STAB_PIVOT[1] - STAB_DROP;
    const st = K.flyingSurface({
      at: tipped(K.taper({ rootLE: [s * STAB[0][0], STAB_PIVOT[1], STAB[0][1]], rootTE: [s * STAB[3][0], STAB_PIVOT[1], STAB[3][1]], tipLE: [s * STAB[1][0], tipY, STAB[1][1]], tipTE: [s * STAB[2][0], tipY, STAB[2][1]], span: STAB_REACH, thick: [0.05, 0.036] }), STAB_REACH, { run: 0.36, trail: 0.42, lead: 0.1, round: false }),
      wicks: 2, spans: far ? [0, STAB_REACH] : [0, 0.8, 1.6, ...tipSpans(STAB_REACH, 0.36, false)], normal: [s * Math.sin(DROOP), Math.cos(DROOP), 0], K: Kc, rootWall: true, uvUp: (x, y, z) => uvTop(x + s * SHEET_X, z), uvDown: (x, y, z) => uvBottom(x + s * SHEET_X, z),
    });
    // the pivot runs along the drooping span; on both sides a positive angle puts the trailing edge down
    const sp = K.swing(st.fixed, [s * STAB_PIVOT[0], STAB_PIVOT[1], STAB_PIVOT[2]], [Math.cos(DROOP), -s * Math.sin(DROOP), 0]);
    out['stab' + side] = sp.moving; hinges['stab' + side] = sp.hinge;
    drives['stab' + side] = { pitch: -13 * DEG, roll: -3 * DEG * s, max: 16 * DEG };

    yield;
    const PIPE = { x: s * ENGINE_X, y: ENGINE_Y, start: 8.3, exit: EXIT, r0: 0.62, r1: 0.47, petals: 10 }, nk = K.nozzle({ ...PIPE, pipeEnd: 7.4, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * ENGINE_X, ENGINE_Y), n: far ? 8 : 28, far }), nz = far ? nk : petalled(nk, { ...PIPE, kind: 'double', count: 11 });      // (two rows of plates: pipes.js)
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);

    // a fin under each engine
    skin.push(...K.flyingSurface({ at: vfinAt(s), spans: far ? [-0.25, VFIN.h] : [-0.25, 0, 0.3, VFIN.h], normal: [s * Math.cos(VFIN.cant), Math.sin(VFIN.cant), 0], K: far ? 2 : 8, uvUp: bottom, uvDown: bottom }).fixed);
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: vfinAt(s), normal: [s * Math.cos(VFIN.cant), Math.sin(VFIN.cant), 0], from: -0.25, r: 0.12, K: 8, M: 3, uvUp: bottom, uvDown: bottom }));
    if (!far) {
      // the round fairing over the wing's pivot, on top of the glove
      skin.push(K.fairing({ x: s * PIVOT[0], z0: PIVOT[2] - 1.0, z1: PIVOT[2] + 1.15, rx: 0.44, ry: 0.045, skinY: gloveTop, uv: uvTop, n: 10, rows: 10 }));
      // a pylon under each glove with its rail, and a formation-light strip along the nose
      skin.push(...K.pylon({ x: s * 2.35, y: WING_Y - 0.12, z0: -0.9, z1: 0.7, drop: 0.34, uv: uvBottom }));
      const edge = k => [-8.1, -7.8, -7.5, -7.2].map(z => { const w = BODY.fus(z).w * k; return [s * w, topY(z, s * w), z]; });
      lights.push(K.bodyStrip(edge, 0.72, 0.93));
    }
  }

  // the two intakes: a raked box each side, whose trunk runs back under the glove
  for (const sign of [1, -1]) {
    yield;
    const it = K.intake({
      join: far ? null : { body: BODY, inner: 180, r: 0.12 }, sign, ...BOX, uv: uvBottom, n: far ? 6 : 22, probe: far ? 0 : 5,
      outer: far ? [[1.2, 0.5, 0], [LIP, 0.98, 1]]
        : [[3.4, 0.03, 0], [1.6, 0.58, 0], [0, 0.93, 0], [-1.7, 1.01, 0.4], [-3.0, 1.015, 0.85], [LIP + 0.1, 1.0, 1], [LIP + 0.02, 0.985, 1], [LIP, 0.96, 1], [LIP + 0.04, 0.93, 1], [LIP + 0.2, 0.915, 0.95]],
      duct: far ? [[LIP + 0.02, 0.93, 1], [LIP + 0.1, 0.03, 1]] : [[LIP + 0.2, 0.915, 0.95], [-2.7, 0.87, 0.5], [-1.9, 0.76, 0.2], [-1.2, 0.6, 0], [-1.1, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    if (!far) { const wall = boxRamp({ body: BODY, sign, box: BOX, lip: LIP, uv: uvBottom, ahead: 0.24, back: 0.4, deep: 2.6 }); skin.push(...wall.skin); dark.push(...wall.dark); }      // the plate that keeps the slow air off the mouth
  }

  // (round 16: its back and its great fin were bare) a run of cables down the spine under lids, ending ahead of the air brake; the rudder's three jacks a side; flares by the fin's foot
  if (!far && !K.GRADE.plain) {
    const run = conduit({ z0: -1.35, z1: 1.55, wide: 0.17, high: 0.045, skinY: topY, uv: (x, y, z) => uvTop(x, z), every: 0.62 }); skin.push(run.skin);
    dark.push(run.ink, dispenser({ x: 0.42, z: 5.75 }), dispenser({ x: -0.6, z: 5.75 }));
    for (const sv of [0.8, 1.55, 2.3]) for (const f of [1, -1]) { const st = finAt(sv), L = K.chordOf(st), c1 = 1 - lerp(0.95, 0.6, sv / FIN_H) / L; skin.push(boss({ at: finAt, s: sv, c0: c1 - 0.6 / L, c1: c1 - 0.01 / L, normal: [1, 0, 0], side: f, wide: 0.06, high: 0.042, uv: (x, y, z) => uvTail(z, y - FIN_Y, f > 0, false) })); }
  }

  // the bullet at the crossing: it holds the tailplanes' bearings, the aerials that listen ahead and behind, and the tail lamp in its end
  if (!far) skin.push(K.pod({ x: 0, y: STAB_PIVOT[1], rx: 0.16, ry: 0.17, n: 10, stations: [[6.35, 0.03], [6.42, 0.28], [6.65, 0.58], [7.05, 0.84], [7.6, 0.98], [8.4, 1], [9.1, 0.9], [9.6, 0.68], [9.92, 0.42], [9.98, 0.2]], uvTop, uvBottom: uvTop }));
  // the fin and its rudder (the +X face is mirrored on the sheet so lettering reads the right way on both sides)
  const fin = K.flyingSurface({
    at: finAt, far, K: Kc, normal: [1, 0, 0], wicks: 2, spans: far ? [-0.3, FIN_H] : [-0.3, 0, 1.0, 2.0, ...tipSpans(FIN_H, 0.28)],
    cut: { ...RUDDER, frac: st => 1 - lerp(0.95, 0.6, st.s / FIN_H) / K.chordOf(st) },
    uvUp: (x, y, z) => uvTail(z, y - FIN_Y, true, false), uvDown: (x, y, z) => uvTail(z, y - FIN_Y, false, false),
  });
  skin.push(...fin.fixed);
  yield;
  if (!far) skin.push(...K.fillet({ body: BODY, at: finAt, normal: [1, 0, 0], from: -0.3, r: 0.22, out: 0.3, to: RUDDER.a - 0.03, K: Kc, uvUp: top, uvDown: top }));
  if (fin.moving) {
    out.rudder = fin.moving; hinges.rudder = fin.hinge; dark.push(...fin.dark);
    drives.rudder = { yaw: 22 * DEG, max: 26 * DEG };                    // a positive angle puts the trailing edge to the right
  }

  if (!far) {
    // the air brake: a plate on the back between the engines, opening upward about its front edge
    const brake = K.airbrake({ x0: -0.5, x1: 0.5, z0: 1.7, z1: 3.5, skinY: topY, uv: uvTop });
    out.brake = brake.moving; hinges.brake = brake.hinge; drives.brake = { brake: 50 * DEG, max: 55 * DEG };
    if (!K.GRADE.plain) dark.push(brake.well);
    // the body closing between the jet pipes; a gun fairing low on the right of the nose; a sensor ball under it
    // the doors under each engine that it is taken out by, two a side, standing a finger's width proud
    if (!K.GRADE.plain) for (const s of [1, -1]) for (const [z0, z1] of [[4.75, 6.25], [6.3, 7.8]]) skin.push(plate({ body: BODY, sign: s, z0, z1, a0: -79, a1: -50, proud: 0.014, bevel: 0.025, across: 2, along: 2, uv: uvBottom }));
    skin.push(...boatTail({ body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: 0.62, r1: 0.47, start: 8.3, exit: EXIT, z0: TAIL_Z, z1: 9.8, uvTop, uvBottom }));
    skin.push(K.fairing({ x: 0.42, z0: -7.0, z1: -4.9, rx: 0.13, ry: 0.07, skinY: bottomY, up: -1, uv: uvBottom }));
    // a fixed refuelling probe along the right of the nose (real aircraft are not the same on both sides)
    skin.push(K.pod({ x: 0.5, y: topY(-7.0, 0.5) + 0.05, rx: 0.045, ry: 0.045, n: 8, uvTop, uvBottom, stations: [[-8.15, 0.05], [-8.05, 0.7], [-7.9, 1], [-6.9, 1], [-6.5, 0.6], [-6.3, 0.05]] }));
    const ball = new THREE.SphereGeometry(0.115, 12, 8); ball.translate(0, bottomY(-8.3, 0) - 0.03, -8.3);
    dark.push(K.flat(ball));
  }

  yield;
  const can = pane({ hood: CAN, hoops: [-4.62], bow: 0.05, hoop: 0.04, uvSkin: uvTop, far });
  yield;
  const c = K.crew({ head: HEAD, hood: CAN, age: 'old' });
  if (can.fairing) skin.push(can.fairing);
  if (!far) {
    dark.push(...K.probes(BODY, [-8.95, -8.6]), ...K.muzzle({ x: 0.42, y: bottomY(-6.75, 0.42) - 0.03, z: -6.85, skinY: bottomY, up: -1 }),
      ...[1, -1].flatMap(s => vents({ x0: s * (ENGINE_X - 0.13), x1: s * (ENGINE_X + 0.13), z: 4.2, n: 9, gap: 0.1, deep: 0.04, skinY: topY })),
    K.pitot([0, -0.14, NOSE_Z]), aerial('shark', -0.9, topY), K.blade(0, bottomY(-5.6, 0), -5.6, -1));
    // a light strip on each side of the fin, high up: above the roundel, the number and the rudder, under the tailplanes
    for (const n of [1, -1]) {
      const row = sv => [0.3, 0.58].map(cf => { const st = finAt(sv), p = K.mix3(st.le, st.te, cf); return [n * K.halfThick(st, cf), p[1], p[2]]; });
      lights.push(K.strip(row(2.44), row(2.5), [n, 0, 0]));
    }
  }

  Object.assign(out, {
    skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs,
    hinges, drives,
  });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: K.merge([c.seat, ...can.struts]), lights: K.merge(lights) });        // far off: none of the small things

  const tipX = PIVOT[0] + REACH, tipLE = PIVOT[2] - AHEAD + REACH * Math.tan(SPREAD), gx = GLOVE_X;
  const WING = [[gx, GLOVE_LE(gx)], [tipX, tipLE], [tipX, tipLE + 0.9], [5.0, PIVOT[2] + BEHIND + 2.5 * 0.098], [gx, PIVOT[2] + BEHIND + 0.06]];
  // The wingtips move, so the vapour trails and the navigation lights RIDE the wings: each is given where it is with
  // the wing spread, and goes back with it. (The rails are on the gloves and under the body, which never move.)
  const rx = REACH - 0.1, rz = -AHEAD + REACH * Math.tan(SPREAD);                                   // the tip's leading edge, from the pivot
  const tip = (sign, back) => ({ on: sign > 0 ? 'wingR' : 'wingL', at: [sign * (PIVOT[0] + rx), WING_Y, PIVOT[2] + rz + back] });
  out.anchors = {
    eye: new THREE.Vector3(0, HEAD[1] - 0.02, HEAD_Z - 0.35), head: new THREE.Vector3(...HEAD),
    flames: [[ENGINE_X, ENGINE_Y, EXIT - 0.12], [-ENGINE_X, ENGINE_Y, EXIT - 0.12]], flameWide: 0.62 / 0.66,
    wingtipR: tip(1, 0.55), wingtipL: tip(-1, 0.55),
    lights: { right: tip(1, 0.12), left: tip(-1, 0.12), tail: [0, STAB_PIVOT[1], 10.0], beacon: [0, topY(0.4, 0) + 0.06, 0.9] },
    gun: [0.42, bottomY(-6.9, 0.42) - 0.03, -6.95],
    rails: [[2.35, WING_Y - 0.5, -1.2], [-2.35, WING_Y - 0.5, -1.2], [0.95, bottomY(1.5, 0.95) - 0.08, 1.2], [-0.95, bottomY(1.5, 0.95) - 0.08, 1.2]],
  };
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z,
    WING, wingFull: [[1.5, GLOVE_LE(1.5)], ...WING, [gx, GLOVE_TE(gx)], [1.5, GLOVE_TE(1.5)]],
    stabIs: { pts: STAB, y: STAB_PIVOT[1], rise: -Math.tan(DROOP) }, STAB: onSheet(STAB), stabHinge: onSheet([[STAB_IN, 8.45], [STAB_IN + STAB_REACH, 9.62]]),
    TAIL: [[4.0, 0], [7.4, FIN_H], [9.1, FIN_H], [8.5, 0]], tailFull: [[3.5, -0.3], [4.0, 0], [7.4, FIN_H], [9.1, FIN_H], [8.5, 0], [8.8, -0.3]],
    finMark: { x: 6.8, y: 1.5, sx: 6.6, sy: 0.75, rx: 7.55, ry: 2.4 },
    soot: [[ENGINE_X, 8.7], [-ENGINE_X, 8.7]], mark: { x: 5.2, z: 1.75, tx: 5.2, tz: 1.85 },
    well: CAN.well(-6.25, -4.6),
    more: [
      { pts: [[1.5, GLOVE_LE(1.5)], [gx, GLOVE_LE(gx)], [gx, GLOVE_TE(gx)], [1.5, GLOVE_TE(1.5)]], mirror: true },      // the glove
      { pts: [[gx, GLOVE_LE(gx)], [gx, GLOVE_TE(gx)]], mirror: true },                                                   // the slot the wing slides into
      { pts: [[gx + 0.1, GLOVE_LE(gx) + 0.42], [tipX - 0.15, tipLE + 0.24]], mirror: true },                             // the slat along the wing's leading edge
      { pts: [[3.9, 1.6], [5.3, 1.8], [5.3, 2.15], [3.9, 1.98]], closed: true, mirror: true },                           // a spoiler on the wing, just ahead of the flap
      { pts: [[1.5, GLOVE_LE(1.5) + 1.2], [2.6, GLOVE_LE(2.6) + 0.7]], mirror: true },                                   // a panel break across the glove
      { pts: [[-0.5, 1.7], [0.5, 1.7], [0.5, 3.5], [-0.5, 3.5]], closed: true },                                         // the air brake
      { pts: [[1.2, -2.4], [1.98, -2.2]], mirror: true }, { pts: [[1.6, -0.4], [1.96, -0.4]], mirror: true },                                 // the intake's cowl (underneath)
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
