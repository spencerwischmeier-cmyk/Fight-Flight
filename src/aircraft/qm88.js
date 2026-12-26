// The QM-88 Palisade: a four-engined heavy fighter, the biggest aircraft there is to fly. Won with the medal 'campaign'.
// An invented design, laid out so that no real aircraft comes to mind (round 15): four engines in two stacked pairs,
// each pair in one tall square-cornered nacelle that is its own intake trunk from the raked mouth to the scorched apron
// round the pipes; between the nacelles a flat tunnel with four weapon bays, and over it a spine as deep as a man; a crew
// of two side by side ahead; a broad cropped diamond of a wing low on the nacelles' sides; two tall fins on their tops
// and two short ones below, which fold out and up when the wheels come down.
// The nacelles are src/aircraft/qm88-nacelle.js; docs/AIRCRAFT.md says what build() must return.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { tipped, tipSpans } from './tips.js';
import { flatScreen, pane } from './panes.js';
import { aerial, vents } from './vents.js';
import * as N from './qm88-nacelle.js';

const { DEG, lerp, clamp, uvTop, uvBottom } = K, { ramp: smooth } = F;

// ---- the paint sheet ends 7.2 m out and the wing goes on to 7.9: beyond 5.9 m its paint is squeezed to fit
const FOLD = 5.9, TIP = 7.9, squeeze = x => (Math.abs(x) <= FOLD ? x : Math.sign(x) * (FOLD + (Math.abs(x) - FOLD) * (7.17 - FOLD) / (TIP - FOLD)));
const up = (x, y, z) => uvTop(squeeze(x), z), down = (x, y, z) => uvBottom(squeeze(x), z), drawn = pts => pts.map(([x, z]) => [squeeze(x), z]);
// (a piece the kit has painted by itself: what lies beyond the fold is moved in)
const refit = geo => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { if (uv.getY(i) > 0.75) continue; const top = uv.getX(i) < 0.5, x = (top ? uv.getX(i) - 0.25 : 0.75 - uv.getX(i)) * 14.4 / 0.5; uv.setX(i, (top ? uvTop : uvBottom)(squeeze(x), 0)[0]); } return geo; };

// ---- the middle body: a blunt nose, slab-sided at the cockpit, then the flat roof of the tunnel under the spine
const KEYS = [
  // z       w     yt     yb     yc     a    b
  [-10.5, 0.05, -0.20, -0.30, -0.25, 2.0, 0.60],
  [-10.1, 0.27, 0.00, -0.50, -0.24, 2.0, 0.60],
  [-9.2, 0.55, 0.22, -0.70, -0.20, 2.1, 0.62],
  [-8.1, 0.82, 0.42, -0.83, -0.15, 2.3, 0.66],
  [-6.8, 1.02, 0.58, -0.90, -0.10, 2.8, 0.66],
  [-5.4, 1.12, 0.70, -0.91, -0.05, 3.2, 0.62],
  [-4.0, 1.15, 0.80, -0.86, 0.00, 3.6, 0.58],
  [-2.6, 1.16, 0.86, -0.68, 0.06, 4.0, 0.55],
  [-1.0, 1.16, 0.88, -0.42, 0.12, 4.0, 0.55],
  [2.0, 1.14, 0.88, -0.36, 0.12, 4.0, 0.55],
  [5.0, 1.12, 0.84, -0.34, 0.12, 4.0, 0.55],
  [7.4, 1.06, 0.68, -0.26, 0.10, 4.0, 0.55],
  [9.0, 0.96, 0.40, -0.14, 0.08, 4.0, 0.55],
  [10.15, 0.86, 0.12, 0.03, 0.07, 4.0, 0.55],
];
const NOSE_Z = -10.5, TAIL_Z = 10.15, EXIT = 10.86;
const spine = z => 0.80 * smooth(-5.6, -2.4, z) * (1 - smooth(3.6, 9.4, z)) + 0.10 * smooth(3.0, 6.5, z) * (1 - smooth(8.2, 10.0, z));
const MADE = K.makeBody(KEYS, (z, x, xh) => spine(z) * Math.exp(-((Math.abs(x) / (0.62 - 0.12 * smooth(-2, 8, z))) ** 3.4)) * (1 - xh ** 6));
// (underneath: round at the nose, flat with small corners from the cockpit back)
const boxy = z => smooth(-9.5, -4.5, z);
const BODY = { ...MADE, bottomY: (z, x) => { const f = MADE.sec(z), xh = Math.min(1, Math.abs(x) / f.w), k = boxy(z); return f.yc - (f.yc - f.yb) * Math.pow(Math.max(0, 1 - Math.pow(xh, lerp(2.1, 5, k))), lerp(0.6, 0.42, k)); } };
const { topY, bottomY } = BODY;

// ---- the crew of two side by side under one wide hood: two flat panes meeting on a post, and a frame down the middle
const CAN = flatScreen(K.hood({ topY, z0: -8.35, z1: -2.3, crown: [-5.75, 1.50], wide: [-6.05, 0.80], end: [-4.35, 1.40, 0.68], lean: 27, bend: 0.9, blunt: 0.85, tail: 0.5 }), { bowZ: -6.95, zF: -7.78, low: 0.44, high: 0.5, split: true });
const HEAD_Z = -5.85, HEADS = [0.36, -0.36].map(x => [x, 1.07, HEAD_Z]);

// ---- the wing: low on the nacelles' sides, thick at the root, its front edge kinked, its back edge swept forward
const WING_Y = -0.62, RISE = 0.02, SECTIONS = [[2.1, -3.05, 7.0, 0.05], [3.15, -1.45, 6.68, 0.05], [TIP, 2.55, 5.3, 0.034]];
const wingAt = sign => { const at = F.sections(sign, SECTIONS.map(([x, a, b, t]) => [x, a, b, WING_Y + (x - 2.1) * RISE, t])); return tipped(at, TIP, { run: 0.42, lead: 0.55, trail: 0.16, round: false }); };
const LE = x => wingAt(1)(x).le[2], TE = x => wingAt(1)(x).te[2], SPLIT = 5.72;
const FLAP = { a: 2.75, b: 5.62, frac: st => 1 - lerp(1.15, 0.86, (st.s - 2.75) / 2.87) / K.chordOf(st) }, AIL = { a: 5.82, b: 7.36, frac: st => 1 - lerp(0.84, 0.66, (st.s - 5.82) / 1.54) / K.chordOf(st) };

// ---- tails
const CANT = 12 * DEG, FIN = { x: 1.72, y: 1.08, h: 2.95 }, FINS = [[0, 4.35, 8.75, 0.05], [FIN.h, 7.25, 9.15, 0.034]], RUDDER = { a: 0.42, b: 2.42 };
const finAt = sign => { const at = F.finSections(sign, [FIN.x, FIN.y], CANT, FINS); return Object.assign(tipped(at, FIN.h, { run: 0.32, lead: 0.5, trail: 0.05, round: false }), { normal: at.normal, up: at.up }); };
const KEEL = { x: 2.16, y: -1.13, h: 0.98, cant: 22 * DEG };          // the short fins below: hinged at the nacelles' lower corners
const STAB_Y = 0.10, STAB_PIVOT_Z = 8.95, STAB_DROP = 5 * DEG, STAB = [[2.28, 7.15], [5.15, 9.2], [5.15, 10.3], [2.28, 10.05]];
const stabAt = sign => { const run = STAB[1][0] - STAB[0][0], y1 = STAB_Y - run * Math.tan(STAB_DROP); return tipped(K.taper({ rootLE: [sign * STAB[0][0], STAB_Y, STAB[0][1]], rootTE: [sign * STAB[3][0], STAB_Y, STAB[3][1]], tipLE: [sign * STAB[1][0], y1, STAB[1][1]], tipTE: [sign * STAB[2][0], y1, STAB[2][1]], span: run, thick: [0.046, 0.034] }), run, { run: 0.3, lead: 0.34, trail: 0.05, round: false }); };

// ---- four bays in the tunnel's roof, two and two; a long missile in each
const BAYS = [[-3.0, 1.5], [1.75, 6.25]].flatMap(([z0, z1]) => [1, -1].map(s => ({ x0: s > 0 ? 0.04 : -0.84, x1: s > 0 ? 0.84 : -0.04, z0, z1, deep: 0.74 })));
const RAILS = [3.3, 4.35, 5.4, 6.45];

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, small = !far && !plain;
  const skin = K.fuselage(BODY, { rings: far ? 12 : 50, cols: far ? 9 : 27, capCols: far ? 9 : 27, uvTop, uvBottom }), dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    // the nacelle, its two pipes, and the ramp ahead of its mouth
    const nc = N.nacelle({ sign: s, far }); skin.push(...nc.skin); dark.push(...nc.dark);
    if (!far) { const r = N.ramp({ sign: s, bodyW: z => BODY.fus(z).w }); skin.push(...r.skin); dark.push(...r.dark); }
    yield;
    for (const y of N.PIPE_Y) {
      const nz = K.nozzle({ x: s * N.PIPE_X, y, start: 9.55, exit: EXIT, r0: 0.5, r1: 0.4, pipeEnd: 8.5, tail: N.END_Z - 0.02, petals: 10, n: far ? 8 : 20, far });
      noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
      yield;
    }
    // the wing: an inner piece with the flap, an outer one with the aileron
    const at = wingAt(s), w1 = K.flyingSurface({ at, far, K: far ? 2 : 14, normal: [0, 1, 0], uvUp: up, uvDown: down, spans: far ? [2.1, 3.15, SPLIT] : [2.1, 3.15, 4.4, SPLIT], cut: FLAP });
    skin.push(...w1.fixed);
    yield;
    const w2 = K.flyingSurface({ at, far, K: far ? 2 : 14, normal: [0, 1, 0], uvUp: up, uvDown: down, spans: far ? [SPLIT, TIP] : [SPLIT, 6.6, ...tipSpans(TIP, 0.42, false)], cut: AIL, wicks: 3 });
    skin.push(...w2.fixed);
    if (w1.moving) for (const [name, w, drive] of [['flap', w1, { flap: 30 * DEG, roll: -s * 5 * DEG, max: 36 * DEG }], ['aileron', w2, { roll: -s * 22 * DEG, flap: 8 * DEG, max: 30 * DEG }]]) {
      if (s < 0) w.hinge.axis.negate();                      // (a positive angle puts the back edge down on both sides)
      dark.push(...w.dark); F.mover(out, name + side, w.moving, w.hinge.origin, w.hinge.axis, drive);
    }
    yield;
    if (!far) {
      skin.push(...N.wallJoin({ sign: s, at, r: 0.34, out: 0.5 }));
      const sl = K.slat({ sign: s, at, a: 3.35, b: 7.3, frac: 0.1, under: 0.05 });
      F.mover(out, 'slat' + side, refit(sl.geo.translate(sl.origin.x ?? 0, 0, 0)).translate(-(sl.origin.x ?? 0), 0, 0), sl.origin, sl.axis, { flap: -15 * DEG, max: 18 * DEG });
    }
    yield;
    // the tall fin on the nacelle's top, with its rudder
    const fa = finAt(s), fin = F.fin({ sign: s, at: fa, far, k: 12, wicks: 2, spans: far ? [-0.2, FIN.h] : [-0.2, 0, 1.0, 2.0, ...tipSpans(FIN.h, 0.32, false)], cut: { ...RUDDER, frac: st => 1 - lerp(1.08, 0.66, st.s / FIN.h) / K.chordOf(st) } });
    skin.push(...fin.fixed);
    if (fin.moving) { dark.push(...fin.dark); F.mover(out, 'rudder' + side, fin.moving, fin.hinge.origin, fin.hinge.axis, { yaw: 22 * DEG, brake: s * 8 * DEG, max: 28 * DEG }); }
    if (!far) skin.push(...K.fillet({ body: N.asBody(s), at: fa, normal: fa.normal, from: -0.2, r: 0.2, out: 0.28, to: RUDDER.a - 0.03, K: 12, uvUp: (x, y, z) => uvTop(x, z), uvDown: (x, y, z) => uvTop(x, z) }));
    yield;
    // the short fin below: it folds out and up with the wheels down. (A hair of yaw keeps it drawn with the wheels up.)
    const kf = F.finSections(s, [KEEL.x, KEEL.y], 0, [[0, 0, 1, 0.05], [1, 0, 1, 0.05]]); void kf;
    const kd = [s * Math.sin(KEEL.cant), -Math.cos(KEEL.cant)], keelAt = q => { const f = clamp(q / KEEL.h, 0, 1), x = s * KEEL.x + kd[0] * q, y = KEEL.y + kd[1] * q; return { le: [x, y, lerp(5.3, 6.75, f)], te: [x, y, lerp(8.55, 8.35, f)], t: lerp(0.15, 0.06, f), s: q }; };
    const kp = (x, y, z) => uvBottom(s * (KEEL.x - 0.1 - Math.hypot(x - s * KEEL.x, y - KEEL.y)), z);
    const keel = K.flyingSurface({ at: tipped(keelAt, KEEL.h, { run: 0.14, lead: 0.2, trail: 0.03, round: false }), spans: far ? [0.01, KEEL.h] : [0.01, 0.5, ...tipSpans(KEEL.h, 0.14, false)], normal: [-kd[1] * s, kd[0] * s, 0], K: far ? 2 : 9, rootWall: true, uvUp: kp, uvDown: kp });
    F.mover(out, 'keel' + side, K.merge(keel.fixed).translate(-s * KEEL.x, -KEEL.y, -6.9), [s * KEEL.x, KEEL.y, 6.9], [0, 0, s], { gear: 84 * DEG, yaw: 1e-4, max: 86 * DEG });
    if (small) skin.push(K.pod({ x: s * KEEL.x, y: KEEL.y, rx: 0.075, ry: 0.075, n: 8, uvTop: uvBottom, uvBottom, stations: [[5.05, 0.05], [5.3, 0.8], [5.6, 1], [8.3, 1], [8.6, 0.7], [8.75, 0.05]] }));
    // the tailplane on the nacelle's side, turning whole
    const st = K.flyingSurface({ at: stabAt(s), spans: far ? [0, 2.87] : [0, 1.3, ...tipSpans(2.87, 0.3, false)], wicks: 2, normal: [s * Math.sin(STAB_DROP), Math.cos(STAB_DROP), 0], K: far ? 2 : 12, rootWall: true, uvUp: up, uvDown: down });
    const sp = K.swing(st.fixed, [s * STAB[0][0], STAB_Y, STAB_PIVOT_Z], [Math.cos(STAB_DROP), -s * Math.sin(STAB_DROP), 0]);
    F.mover(out, 'stab' + side, sp.moving, sp.hinge.origin, sp.hinge.axis, { pitch: -17 * DEG, roll: -7 * DEG * s, max: 24 * DEG });
    yield;
    if (far) continue;
    // four rails under each wing
    for (const x of RAILS) { const zl = LE(x) + 0.55; skin.push(...F.rail(s * x, K.under(at)(zl + 0.9, x), zl, zl + 2.0, 0.3)); }
    lights.push(F.bodyStrip(BODY, s, -9.0, -8.2, 0.72, 0.9), F.finStrip(fa, 2.5, 2.6, 1), F.finStrip(fa, 2.5, 2.6, -1));
    yield;
  }
  const can = pane({ hood: CAN, hoops: [], bow: 0.055, hoop: 0.044, post: 0.03, solid: 0.017, rail: 0.07, paintOut: 0.13, uvSkin: uvTop, far });
  yield;
  const crew = HEADS.map((head, i) => K.crew({ head, hood: i || far ? null : { ...CAN, at: CAN.at, over: CAN.over } }));
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { canopy: can.glass, discs });
  if (!far) {
    const brake = K.airbrake({ x0: -0.44, x1: 0.44, z0: 1.3, z1: 3.3, skinY: topY, uv: uvTop });
    F.mover(out, 'brake', brake.moving, brake.hinge.origin, brake.hinge.axis, { brake: 52 * DEG, max: 56 * DEG });
    if (!plain) dark.push(brake.well);
    dark.push(...K.probes(BODY, [-9.5, -9.1]), aerial('shark', -1.5, topY), K.blade(0, bottomY(-6.6, 0), -6.6, -1), K.blade(0, bottomY(-4.9, 0), -4.9, -1), ...K.muzzle({ x: -0.62, y: bottomY(-8.2, -0.62) - 0.03, z: -8.3, skinY: bottomY, up: -1 }), ...vents({ x0: -0.3, x1: 0.3, z: 4.4, n: 6, gap: 0.13, skinY: topY }));
    Object.assign(out, { frame: can.frame, pilot: K.merge(crew.map(c => c.pilot)), seat: K.merge([...crew.map(c => c.seat), ...can.struts]), lights: K.merge(lights) });
  }
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), nozzles: K.merge(noz), bores: K.merge(bores) });
  if (small) out.bays = BAYS;

  const wing = [[2.4, LE(2.4)], [TIP, LE(TIP)], [TIP, TE(TIP)], [SPLIT, TE(SPLIT)], [2.4, TE(2.4)]], tipZ = TE(TIP) - 0.5, tipY = WING_Y + (TIP - 2.1) * RISE;
  const under = K.under(wingAt(1));
  out.anchors = {
    eye: new THREE.Vector3(0, 1.05, HEAD_Z - 0.35), head: new THREE.Vector3(...HEADS[0]),
    flames: [1, -1].flatMap(s => N.PIPE_Y.map(y => [s * N.PIPE_X, y, EXIT - 0.12])), flameWide: 0.53 / 0.66,
    wingtipR: [TIP - 0.05, tipY, tipZ], wingtipL: [-TIP + 0.05, tipY, tipZ],
    lights: { right: [TIP - 0.12, tipY, LE(TIP) + 0.05], left: [-TIP + 0.12, tipY, LE(TIP) + 0.05], tail: [0, 0.08, TAIL_Z + 0.02], beacon: [0, topY(0.2, 0) + 0.05, 0.2] },
    gun: [-0.62, bottomY(-8.2, -0.62) - 0.03, -8.4],
    rails: [...[...RAILS].reverse().flatMap(x => { const z = LE(x) + 0.55; return [1, -1].map(s => [s * x, under(z + 0.9, x) - 0.38, z]); }), ...BAYS.map(b => { const x = (b.x0 + b.x1) / 2, z = b.z0 + 1.42; return { at: [x, -0.02, z], bay: true, leave: [x, -1.75, z - 0.3] }; })],
  };
  out.paint = {
    fus: z => ({ w: z > -3.3 && z < N.END_Z ? N.outer(clamp(z, -3.3, N.APRON_Z)) : BODY.fus(z).w }), NOSE_Z, TAIL_Z, reach: TIP,
    WING: drawn(wing), wingFull: drawn([[1.9, LE(2.1)], [2.1, LE(2.1)], [3.15, LE(3.15)], ...wing.slice(1, 4), [2.1, TE(2.1)], [1.9, TE(2.1)]]),
    STAB, stabHinge: [[2.28, STAB_PIVOT_Z], [5.1, 9.7]],
    TAIL: [[FINS[0][1], 0], [FINS[1][1], FIN.h], [FINS[1][2], FIN.h], [FINS[0][2], 0]], tailFull: [[4.2, -0.2], [FINS[0][1], 0], [FINS[1][1], FIN.h], [FINS[1][2], FIN.h], [FINS[0][2], 0], [8.9, -0.2]],
    finMark: { x: 6.9, y: 1.45, sx: 6.7, sy: 0.7, rx: 7.65, ry: 2.35 },
    soot: [[N.PIPE_X, 9.6], [-N.PIPE_X, 9.6]], mark: { x: 5.0, z: 3.0, tx: 5.0, tz: 3.1 }, well: CAN.well(-7.35, -4.7),
    more: [],
  };
  return out;
}
export const build = K.whole(steps);
