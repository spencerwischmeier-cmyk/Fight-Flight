// The QM-88 Palisade: a four-engined heavy fighter, the biggest aircraft there is to fly. Won with the medal 'campaign'.
// An invented design, laid out so that no real aircraft comes to mind (round 15): four engines in two stacked pairs,
// each pair in one tall square-cornered nacelle that is its own intake trunk from the raked mouth to the scorched apron
// round the pipes; between the nacelles a flat tunnel with four weapon bays, and over it a spine as deep as a man; a crew
// of two side by side ahead; a broad cropped diamond of a wing low on the nacelles' sides; two tall fins on their tops
// with one plane laid across them like the beam of a gate, and two short ones below, which fold out and up when the wheels come down.
// The nacelles are src/aircraft/qm88-nacelle.js; docs/AIRCRAFT.md says what build() must return.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { fence, tipped, tipSpans } from './tips.js';
import { flatScreen, pane } from './panes.js';
import { aerial, scoop, vents } from './vents.js';
import * as N from './qm88-nacelle.js';
import * as PIPES from './pipes.js';

const { DEG, lerp, clamp, uvTop, uvBottom, DARK_UV } = K, { ramp: smooth } = F;

// ---- the paint sheet ends 7.2 m out and the wing goes on to 7.9: beyond 5.9 m its paint is squeezed to fit
const FOLD = 5.9, TIP = 7.9, squeeze = x => (Math.abs(x) <= FOLD ? x : Math.sign(x) * (FOLD + (Math.abs(x) - FOLD) * (7.17 - FOLD) / (TIP - FOLD)));
const up = (x, y, z) => uvTop(squeeze(x), z), down = (x, y, z) => uvBottom(squeeze(x), z), under2 = (x, z) => uvBottom(squeeze(x), z), drawn = pts => pts.map(([x, z]) => [squeeze(x), z]);
// (a piece the kit has painted by itself: what lies beyond the fold is moved in)
const refit = geo => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { if (uv.getY(i) > 0.75) continue; const top = uv.getX(i) < 0.5, x = (top ? uv.getX(i) - 0.25 : 0.75 - uv.getX(i)) * 14.4 / 0.5; uv.setX(i, (top ? uvTop : uvBottom)(squeeze(x), 0)[0]); } return geo; };

// ---- the middle body: a blunt nose, slab-sided at the cockpit, then the flat roof of the tunnel under the spine
const KEYS = [
  // z       w     yt     yb     yc     a    b
  [-10.5, 0.02, -0.235, -0.265, -0.25, 2.0, 0.60],
  [-10.38, 0.13, -0.13, -0.37, -0.25, 2.0, 0.60],
  [-10.05, 0.28, 0.01, -0.51, -0.24, 2.0, 0.60],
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
const CAN = flatScreen(K.hood({ topY, z0: -8.6, z1: -2.2, crown: [-5.7, 1.50], wide: [-5.95, 0.84], end: [-4.3, 1.31, 0.71], lean: 27, bend: 0.95, blunt: 0.6, tail: 0.2 }), { bowZ: -6.80, zF: -7.66, low: 0.44, high: 0.52, split: true });
const HEAD_Z = -5.85, HEADS = [0.34, -0.34].map(x => [x, 1.02, HEAD_Z]);

// ---- the wing: low on the nacelles' sides, thick at the root, its front edge kinked, its back edge swept forward
const ROOT = 2.36, WING_Y = -0.62, RISE = 0.02, SECTIONS = [[ROOT, -2.25, 6.95, 0.054], [3.3, -1.2, 6.62, 0.05], [TIP, 2.55, 5.3, 0.034]];
const wingAt = sign => { const at = F.sections(sign, SECTIONS.map(([x, a, b, t]) => [x, a, b, WING_Y + (x - ROOT) * RISE, t])); return tipped(at, TIP, { run: 0.42, lead: 0.55, trail: 0.16, round: false }); };
const LE = x => wingAt(1)(x).le[2], TE = x => wingAt(1)(x).te[2], SPLIT = 5.72;
const FLAP = { a: 2.75, b: 5.62, frac: st => 1 - lerp(1.15, 0.86, (st.s - 2.75) / 2.87) / K.chordOf(st) }, AIL = { a: 5.82, b: 7.36, frac: st => 1 - lerp(0.84, 0.66, (st.s - 5.82) / 1.54) / K.chordOf(st) };

const HINGE = x => { const st = wingAt(1)(x); return lerp(st.le[2], st.te[2], FLAP.frac(st)); };

// ---- tails
const CANT = 12 * DEG, FIN = { x: 1.72, y: 1.08, h: 2.95 }, FINS = [[0, 4.35, 8.75, 0.05], [FIN.h, 7.25, 9.15, 0.034]], RUDDER = { a: 0.42, b: 2.42 };
const finAt = sign => { const at = F.finSections(sign, [FIN.x, FIN.y], CANT, FINS); return Object.assign(tipped(at, FIN.h, { run: 0.32, lead: 0.5, trail: 0.05, round: false }), { normal: at.normal, up: at.up }); };
const KEEL = { x: 2.16, y: -1.13, h: 0.98, cant: 22 * DEG };          // the short fins below: hinged at the nacelles' lower corners
// The gate (round 23): two box mouths, two upright fins and a tailplane on each nacelle's side came near a real fast twin, seen from the front quarter. Now one straight plane lies
// across the tops of both fins and out over them, in two halves that meet in the middle and turn as one. On the paint's sheet it stands SHEET_X further out than it is, clear of the back's paint.
const TOP_X = FIN.x + FIN.h * Math.sin(CANT), STAB_Y = FIN.y + FIN.h * Math.cos(CANT) + 0.02, STAB_PIVOT_Z = 8.35, STAB_REACH = 3.2, SHEET_X = 2.5, STAB = [[0, 7.05], [STAB_REACH, 8.0], [STAB_REACH, 9.22], [0, 8.95]];
const stabAt = sign => tipped(K.taper({ rootLE: [0, STAB_Y, STAB[0][1]], rootTE: [0, STAB_Y, STAB[3][1]], tipLE: [sign * STAB_REACH, STAB_Y, STAB[1][1]], tipTE: [sign * STAB_REACH, STAB_Y, STAB[2][1]], span: STAB_REACH, thick: [0.056, 0.05] }), STAB_REACH, { run: 0.3, lead: 0.34, trail: 0.05, round: false });

// ---- four bays in the tunnel's roof, two and two; a long missile in each
const BAYS = [[-3.0, 1.5], [1.75, 6.25]].flatMap(([z0, z1]) => [1, -1].map(s => ({ x0: s > 0 ? 0.04 : -0.84, x1: s > 0 ? 0.84 : -0.04, z0, z1, deep: 0.74, every: 2.2, pipes: 0, nz: 2 })));
const RAILS = [3.25, 4.35, 5.45, 6.5];

// The point of the body's side at height y, `lift` off the skin.
const flank = (z, y, s, lift = 0) => { const f = BODY.sec(z), skinY = y > f.yc ? topY : bottomY, k = y > f.yc ? 1 : -1; let a = 0, b = f.w; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if ((skinY(z, m) - y) * k > 0) a = m; else b = m; } return [s * (a + lift), y, z]; };
// A pylon and its rail in few triangles: there are eight. A blade with a sharp front, and a squared beam with a raked nose.
function hanger(x, y, z) {
  const uv = (a, b, c) => under2(a, c), blade = [[0.015, 2.1, 0.05], [-0.045, 1, 0], [-0.25, 1, -0.02]].map(([h, k, o]) => [[0, 0.34 - (h < 0 ? h * 0.5 : 0) - o * 0.3], [0.036 * k, 0.62 - h * 0.4], [0.036 * k, 1.5], [0, 1.84 + o], [-0.036 * k, 1.5], [-0.036 * k, 0.62 - h * 0.4], [0, 0.34 - (h < 0 ? h * 0.5 : 0) - o * 0.3]].map(([dx, dz]) => [x + dx, y + h, z + dz]));
  // (the beam's faces each a strip of its own: edges stay edges. How far along; how much of its height and of its width there is)
  const T = -0.235, F = -0.36, along = [[0, 0.2, 0.4], [0.2, 1, 1], [1.92, 1, 1], [2.0, 0.8, 0.8]], at = (u, v, [d, k, q]) => [x + u * 0.05 * q, y + F + v * (T - F) * k, z + d];
  const box = [[[[-0.6, 1], [0.6, 1]], [0, 1, 0]], ...[1, -1].flatMap(s => [[[[0.6 * s, 1], [s, 0.74]], [s, 1, 0]], [[[s, 0.74], [s, 0.26], [0.82 * s, 0.17], [s, 0]], [s, 0, 0]]]), [[[-1, 0], [1, 0]], [0, -1, 0]]].map(([f, n]) => { const g = K.surface(along.map(l => f.map(([u, v]) => at(u, v, l))), uv, n), N = g.attributes.normal, C = f.length, s = n[0]; if (s) for (let j = 0; j < N.count; j++) n[1] && j % C === 0 ? N.setXYZ(j, 0, 1, 0) : N.setXYZ(j, s, 0, 0); return g; });          // (lit as round edges: see K.launcher)
  const end = l => K.surface([[at(-1, 0, l), at(1, 0, l)], [at(-0.6, 1, l), at(0.6, 1, l)]], uv, [0, 0, l[0] ? 1 : -1]);
  return [K.surface(blade, uv, null, [x, y - 0.1, z + 1.1]), ...box, end(along[0]), end(along[3]), K.surface([0.2, 1.9].map(d => [-0.014, 0.014].map(w => [x + w, y - 0.3615, z + d])), DARK_UV, [0, -1, 0])];
}

// The burnt ring standing off the pipe's wall behind the throat.
const burntRing = (x, y) => K.surface([0.4, 0.362].map(r => Array.from({ length: 25 }, (_, i) => [x + Math.cos(Math.PI * i / 12) * r, y + Math.sin(Math.PI * i / 12) * r, 9.62])), (a, b, c, v, u) => [u * 7, lerp(0.8, 0.97, v)], [0, 0, 1]);

// The inside of a pipe behind its throat, as the kit's own (fewer sides: the pipes are small).
const throat = (x, y) => K.surface([[EXIT - 0.655, 0.385 * 0.84], [EXIT - 0.93, 0.404], [EXIT - 1.71, 0.404], [8.5, 0.396]].map(([z, r]) => Array.from({ length: 25 }, (_, i) => [x + Math.cos(Math.PI * i / 12) * r, y + Math.sin(Math.PI * i / 12) * r, z])), (a, b, c, v, u) => [u * 7, v], null, [x, y, 9.4], true);
// The ring that holds the flame, in front of the wall that glows.
const holder = (x, y) => K.surface([[0.302, 0], [0.277, 0.02], [0.252, 0]].map(([r, d]) => Array.from({ length: 17 }, (_, i) => [x + Math.cos(Math.PI * i / 8) * r, y + Math.sin(Math.PI * i / 8) * r, 8.74 + d])), DARK_UV, [0, 0, 1]);

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, small = !far && !plain;
  const skin = K.fuselage(BODY, { rings: far ? 12 : 33, cols: far ? 9 : 19, capCols: far ? 9 : 19, uvTop, uvBottom }), dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    // the nacelle, its two pipes, and the ramp ahead of its mouth
    const nc = N.nacelle({ sign: s, far }); skin.push(...nc.skin); dark.push(...nc.dark);
    if (!far) { const r = N.ramp({ sign: s }); skin.push(...r.skin); dark.push(...r.dark); }
    yield;
    for (const y of N.PIPE_Y) {
      // (two rows of eight heavy plates; four pipes at the price of three: one burnt ring and one flame holder in each, not two)
      const PIPE = { x: s * N.PIPE_X, y, start: 9.55, exit: EXIT, r0: 0.48, r1: 0.385, pipeEnd: 8.5, tail: N.END_Z - 0.02, petals: 9, n: far ? 8 : 17 }, kit = K.nozzle({ ...PIPE, far });
      const nz = far || plain ? kit : PIPES.petalled?.(kit, { ...PIPE, kind: 'double', count: 8 }) ?? kit;
      noz.push(...(far || plain ? nz.shell : [...nz.shell.filter(g => g.index.count !== 240), burntRing(s * N.PIPE_X, y)]));
      bores.push(far ? nz.bore : throat(s * N.PIPE_X, y)); discs.push(nz.disc); dark.push(...(far ? nz.dark : [nz.dark[0], holder(s * N.PIPE_X, y), ...nz.dark.slice(3)]));
      yield;
    }
    // the wing: an inner piece with the flap, an outer one with the aileron
    const at = wingAt(s), w1 = K.flyingSurface({ at, far, K: far ? 2 : 12, normal: [0, 1, 0], uvUp: up, uvDown: down, spans: far ? [ROOT, 3.3, SPLIT] : [ROOT, 3.3, 4.4, SPLIT + 0.01], cut: FLAP });
    skin.push(...w1.fixed);
    yield;
    const w2 = K.flyingSurface({ at, far, K: far ? 2 : 12, normal: [0, 1, 0], uvUp: up, uvDown: down, spans: far ? [SPLIT, TIP] : [SPLIT - 0.01, 6.6, ...tipSpans(TIP, 0.42, false)], cut: AIL, wicks: 3 });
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
    const fa = finAt(s), fin = F.fin({ sign: s, at: fa, far, k: 10, wicks: 2, spans: far ? [-0.2, FIN.h] : [-0.2, 0, 1.0, 2.0, ...tipSpans(FIN.h, 0.32, false)], cut: { ...RUDDER, frac: st => 1 - lerp(1.08, 0.66, st.s / FIN.h) / K.chordOf(st) } });
    skin.push(...fin.fixed);
    if (fin.moving) { dark.push(...fin.dark); F.mover(out, 'rudder' + side, fin.moving, fin.hinge.origin, fin.hinge.axis, { yaw: 22 * DEG, brake: s * 8 * DEG, max: 28 * DEG }); }
    if (!far) skin.push(...K.fillet({ body: N.asBody(s), at: fa, normal: fa.normal, from: -0.2, r: 0.2, out: 0.28, to: RUDDER.a - 0.03, K: 9, M: 3, uvUp: (x, y, z) => uvTop(x, z), uvDown: (x, y, z) => uvTop(x, z) }));
    yield;
    // the short fin below: it folds out and up with the wheels down. (A hair of yaw keeps it drawn with the wheels up.)
    const kd = [s * Math.sin(KEEL.cant), -Math.cos(KEEL.cant)], keelAt = q => { const f = clamp(q / KEEL.h, 0, 1), x = s * KEEL.x + kd[0] * q, y = KEEL.y + kd[1] * q; return { le: [x, y, lerp(5.3, 6.75, f)], te: [x, y, lerp(8.55, 8.35, f)], t: lerp(0.15, 0.06, f), s: q }; };
    const kp = (x, y, z) => uvBottom(s * (KEEL.x - 0.1 - Math.hypot(x - s * KEEL.x, y - KEEL.y)), z);
    const keel = K.flyingSurface({ at: tipped(keelAt, KEEL.h, { run: 0.14, lead: 0.2, trail: 0.03, round: false }), spans: far ? [0.01, KEEL.h] : [0.01, 0.5, ...tipSpans(KEEL.h, 0.14, false)], normal: [-kd[1] * s, kd[0] * s, 0], K: far ? 2 : 9, rootWall: true, uvUp: kp, uvDown: kp });
    F.mover(out, 'keel' + side, K.merge(keel.fixed).translate(-s * KEEL.x, -KEEL.y, -6.9), [s * KEEL.x, KEEL.y, 6.9], [0, 0, s], { gear: 84 * DEG, yaw: 1e-4, stays: true, max: 86 * DEG });
    if (small) skin.push(K.pod({ x: s * KEEL.x, y: KEEL.y, rx: 0.075, ry: 0.075, n: 7, uvTop: uvBottom, uvBottom, stations: [[5.05, 0.05], [5.3, 0.8], [5.6, 1], [8.3, 1], [8.6, 0.7], [8.75, 0.05]] }));
    // its half of the plane across the fins' tops, turning whole about a straight line through both bearings (no share in the roll: the halves would part in the middle)
    const st = K.flyingSurface({ at: stabAt(s), spans: far ? [0, STAB_REACH] : [0, 1.6, ...tipSpans(STAB_REACH, 0.3, false)], wicks: 2, normal: [0, 1, 0], K: far ? 2 : 10, uvUp: (x, y, z) => uvTop(x + s * SHEET_X, z), uvDown: (x, y, z) => uvBottom(x + s * SHEET_X, z) });
    const sp = K.swing(st.fixed, [0, STAB_Y, STAB_PIVOT_Z], [1, 0, 0]);
    F.mover(out, 'stab' + side, sp.moving, sp.hinge.origin, sp.hinge.axis, { pitch: -13 * DEG, max: 16 * DEG });
    yield;
    if (far) continue;
    // the bearing on the fin's top that carries the plane, with an aerial in either end
    skin.push(K.pod({ x: s * TOP_X, y: STAB_Y, rx: 0.13, ry: 0.15, n: 7, uvTop, uvBottom: uvTop, stations: [[6.6, 0.08], [6.75, 0.46], [7.3, 0.9], [8.2, 1.02], [9.1, 0.88], [9.74, 0.42]] }));
    // what lies on the nacelle: the spill doors, engine doors above and below, a hydraulics door, a scoop, louvres
    if (small) {
      const sp = N.spill({ sign: s }); skin.push(...sp.skin); dark.push(...sp.dark);
      for (const [z0, z1, y0, y1] of [[4.55, 5.95, -0.05, 0.78], [6.03, 7.0, 0.3, 0.76], [2.5, 3.2, 0.1, 0.62], [-0.55, 0.75, -0.02, 0.74], [1.0, 1.55, 0.2, 0.7]]) skin.push(N.wallDoor({ sign: s, z0, z1, y0, y1 }));
      for (const [z0, z1] of [[4.7, 6.25], [6.33, 7.9]]) skin.push(N.flatDoor({ sign: s, z0, z1, x0: 1.12, x1: 2.14, up: -1 }));
      skin.push(N.flatDoor({ sign: s, z0: 0.1, z1: 1.3, x0: 1.42, x1: 2.1 }), N.flatDoor({ sign: s, z0: 7.0, z1: 8.7, x0: 1.02, x1: 1.4 }));
      const sc = scoop({ x: s * 1.62, z: 2.35, long: 0.75, wide: 0.13, high: 0.13, skinY: (z, x) => N.topOf(z, Math.abs(x)), uv: (x, y, z) => uvTop(x, z), n: 6 }); skin.push(...sc.skin); dark.push(...sc.dark);
      dark.push(...vents({ x0: s * 1.12, x1: s * 1.48, z: 5.3, n: 6, gap: 0.12, skinY: (z, x) => N.topOf(z, Math.abs(x)) }));
      // a fence on the wing where flap and aileron meet, and the canoes over the flap's tracks
      skin.push(fence({ at, s: SPLIT, from: 0.02, to: 0.5, high: 0.13, uv: up }), ...K.tracks({ sign: s, at: wingAt(1), xs: [3.55, 4.9], hinge: st => FLAP.frac(st), long: 1.3, rx: 0.075, ry: 0.12, uv: uvBottom }));
    }
    // four rails under each wing
    for (const x of RAILS) { const zl = LE(x) + 0.55; const y = K.under(at)(zl + 0.9, x); skin.push(...hanger(s * x, y, zl)); }
    lights.push(F.bodyStrip(BODY, s, -9.0, -8.2, 0.72, 0.9), F.finStrip(fa, 2.5, 2.6, 1), F.finStrip(fa, 2.5, 2.6, -1));
    yield;
  }
  const can = pane({ hood: CAN, hoops: [], bow: 0.055, hoop: 0.044, post: 0.03, solid: 0.017, rail: 0.07, paintOut: 0.13, thrift: true, uvSkin: uvTop, far });
  yield;
  const crew = HEADS.map((head, i) => K.crew({ head, hood: i || far ? null : { ...CAN, at: CAN.at, over: CAN.over } }));
  if (can.fairing) skin.push(can.fairing);
  // (the two front panes are cut off where they go into the nose: the painter darkens the skin under all the glass, hidden corners too)
  {
    const P = can.glass.attributes.position, I = can.glass.index.array, { zF, footZ, mid, strut } = CAN.screen, low = new Set();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (z > zF + 0.1 || Math.abs(x) > strut(z) + 1e-3) continue; const f = footZ(Math.abs(x)) - 0.025; if (z < f) { P.setXYZ(i, x, mid(x, f), f); low.add(i); } }
    can.glass.setIndex(Array.from({ length: I.length / 3 }, (_, k) => [I[k * 3], I[k * 3 + 1], I[k * 3 + 2]]).filter(q => { if (!q.some(i => low.has(i))) return true; const [a, b, c] = q.map(i => [P.getX(i), P.getZ(i)]); return (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 1e-5; }).flat());          // (and what is left of them that has no width, or turned over)
  }
  { const uv = can.glass.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + (uv.getX(i) - 0.5) * 0.52); }          // (a hood twice as wide as the others': its paint sheet is one metre across)
  Object.assign(out, { canopy: can.glass, discs });
  if (!far) {
    const brake = K.airbrake({ x0: -0.44, x1: 0.44, z0: 1.3, z1: 3.3, skinY: topY, uv: uvTop });
    F.mover(out, 'brake', brake.moving, brake.hinge.origin, brake.hinge.axis, { brake: 52 * DEG, max: 56 * DEG });
    if (!plain) dark.push(brake.well);
    dark.push(...K.probes(BODY, [-9.5, -9.1]), aerial('shark', -1.5, topY), K.blade(0, bottomY(-6.6, 0), -6.6, -1), K.blade(0, bottomY(-4.9, 0), -4.9, -1), ...K.muzzle({ x: -0.62, y: bottomY(-8.2, -0.62) - 0.03, z: -8.3, skinY: bottomY, up: -1 }), ...vents({ x0: -0.3, x1: 0.3, z: 4.4, n: 6, gap: 0.13, skinY: topY }));
    if (small) {
      // the brake chute's drum in the root of the tail, an eye ahead of the windscreen, the gun's fairing, the crew's steps on the left
      skin.push(K.surface([[8.5, 0.1], [9.0, 0.82], [9.6, 1], [10.24, 0.97], [10.3, 0.88], [10.28, 0.3]].map(([z, k]) => Array.from({ length: 13 }, (_, i) => [Math.cos(Math.PI * i / 6) * 0.17 * k, 0.13 + Math.sin(Math.PI * i / 6) * 0.15 * k, z])), (x, y, z) => uvTop(x, z), null, [0, 0.13, 9.5]));
      skin.push(K.fairing({ x: -0.62, z0: -8.5, z1: -5.6, rx: 0.15, ry: 0.08, skinY: bottomY, up: -1, uv: uvBottom, n: 6, rows: 7 }));
      const ball = new THREE.SphereGeometry(0.1, 10, 6); ball.translate(0.36, topY(-8.95, 0.36) + 0.01, -8.95); dark.push(K.flat(ball));
      for (const [i, y] of [0.12, -0.18, -0.48, -0.74].entries()) dark.push(K.surface([y, y - 0.075].map(h => [0, 0.17].map(d => flank(-6.5 + (i % 2) * 0.24 + d, h, -1, 0.004))), DARK_UV, [-1, 0, 0]));
    }
    // the frame down the middle of the hood, from the bow back
    // (round 19: let into the glass, half a finger proud: two centimetres high, it was a line of black dots along the hood's outline)
    const rib = Array.from({ length: 13 }, (_, i) => lerp(CAN.screen.bowZ + 0.02, -4.38, i / 12)), bar = x => rib.map(z => [x, CAN.over(x, z) + 0.006, z]);
    can.struts.push(K.surface([-0.04, 0.04].map(bar), DARK_UV, [0, 1, 0]), ...[-1, 1].map(q => K.surface([bar(q * 0.04), bar(q * 0.046).map(p => [p[0], p[1] - 0.012, p[2]])], DARK_UV, [q, 0, 0])));          // (with the struts: not drawn from the seat, and the cockpit's own hoops are measured from `frame`)
    Object.assign(out, { frame: can.frame, pilot: K.merge(crew.map(c => c.pilot)), seat: K.merge([...crew.map(c => c.seat), ...can.struts]), lights: K.merge(lights) });
  }
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), nozzles: K.merge(noz), bores: K.merge(bores) });
  if (small) out.bays = BAYS;

  const wing = [[2.4, LE(2.4)], [TIP, LE(TIP)], [TIP, TE(TIP)], [SPLIT, TE(SPLIT)], [2.4, TE(2.4)]], tipZ = TE(TIP) - 0.5, tipY = WING_Y + (TIP - ROOT) * RISE;
  const under = K.under(wingAt(1));
  out.anchors = {
    eye: new THREE.Vector3(0, 1.05, HEAD_Z - 0.35), head: new THREE.Vector3(...HEADS[0]),
    flames: [1, -1].flatMap(s => N.PIPE_Y.map(y => [s * N.PIPE_X, y, EXIT - 0.12])), flameWide: 0.51 / 0.66,
    wingtipR: [TIP - 0.05, tipY, tipZ], wingtipL: [-TIP + 0.05, tipY, tipZ],
    lights: { right: [TIP - 0.12, tipY, LE(TIP) + 0.05], left: [-TIP + 0.12, tipY, LE(TIP) + 0.05], tail: [0, 0.08, TAIL_Z + 0.02], beacon: [0, topY(0.2, 0) + 0.05, 0.2] },
    mist: [{ wing, y: WING_Y + 0.02, rise: RISE }],          // (its outline in true metres: paint.WING below is drawn in at the tip to fit the sheet)
    gun: [-0.62, bottomY(-8.2, -0.62) - 0.03, -8.4],
    rails: [...[...RAILS].reverse().flatMap(x => { const z = LE(x) + 0.55; return [1, -1].map(s => [s * x, under(z + 0.9, x) - 0.38, z]); }), ...BAYS.map(b => { const x = (b.x0 + b.x1) / 2, z = b.z0 + 1.42; return { at: [x, 0.25, z], bay: true, leave: [x, -1.75, z - 0.3] }; })],
  };
  out.paint = {
    fus: z => ({ w: z > -3.3 && z < N.END_Z ? N.outer(clamp(z, -3.3, N.APRON_Z)) : BODY.fus(z).w }), NOSE_Z, TAIL_Z: N.APRON_Z, reach: TIP,
    WING: drawn(wing), wingFull: drawn([[1.9, LE(ROOT)], [ROOT, LE(ROOT)], [3.3, LE(3.3)], ...wing.slice(1, 4), [ROOT, TE(ROOT)], [1.9, TE(ROOT)]]),
    stabIs: { pts: STAB, y: STAB_Y, rise: 0 }, STAB: STAB.map(([x, z]) => [x + SHEET_X, z]), stabHinge: [[SHEET_X, STAB_PIVOT_Z], [SHEET_X + STAB_REACH, STAB_PIVOT_Z]],
    TAIL: [[FINS[0][1], 0], [FINS[1][1], FIN.h], [FINS[1][2], FIN.h], [FINS[0][2], 0]], tailFull: [[4.2, -0.2], [FINS[0][1], 0], [FINS[1][1], FIN.h], [FINS[1][2], FIN.h], [FINS[0][2], 0], [8.9, -0.2]],
    finMark: { x: 6.9, y: 1.45, sx: 6.7, sy: 0.7, rx: 7.65, ry: 2.35 },
    soot: [[N.PIPE_X, 10.35], [-N.PIPE_X, 10.35]], mark: { x: 5.0, z: 3.0, tx: 5.0, tz: 3.1 }, well: CAN.well(-7.05, -4.75, 0.15),
    // what the skin is made of, for the painter: the hot aprons, a radar nose, dielectric caps on the fins, walkways, and where each vent dirties what lies behind it
    radome: -9.12,
    zones: [
      // the hot end of each nacelle: two metres of bare metal, straw where it is only warm, then brown, violet and blue toward the pipes
      { kind: 'titanium', on: 'top', from: [N.PIPE_X, N.END_Z + 0.8], pts: [[0.88, 8.35], [1.25, 7.8], [N.PIPE_X, 8.05], [2.0, 7.8], [2.42, 8.35], [2.42, 9.85], [0.88, 9.85]] },
      { kind: 'titanium', on: 'bottom', from: [N.PIPE_X, N.END_Z + 0.8], pts: [[0.88, 8.56], [2.42, 8.56], [2.42, 9.85], [0.88, 9.85]] },          // (further back here: the short fins take their paint from what lies ahead of it)
      { kind: 'radome', on: 'fin', pts: [[6.86, 2.58], [7.22, FIN.h], [9.15, FIN.h], [9.1, 2.58]] },
      { kind: 'walk', on: 'top', pts: [[2.62, 0.6], [3.35, 0.9], [3.35, 4.9], [2.62, 4.9]] },
      { kind: 'walk', on: 'top', pts: [[1.06, 1.7], [1.4, 1.7], [1.4, 4.9], [1.06, 4.9]] },
      { kind: 'steel', on: 'bottom', mirror: false, pts: [[-0.82, -8.75], [-0.44, -8.75], [-0.44, -7.9], [-0.82, -7.9]] },
      { kind: 'soot', on: 'bottom', mirror: false, pts: [[-0.86, -8.0], [-0.4, -8.0], [-0.34, -5.4], [-0.92, -5.4]], from: [-0.62, -8.4] },
      { kind: 'fill', on: 'both', pts: [[1.0, 6.25], [2.36, 6.25], [2.36, 6.3], [1.0, 6.3]] },
    ],
    vents: [[1.3, 5.95, 'top', 0.36], [0, 5.1, 'top', 0.6], [1.84, -0.5, 'top', 0.8], [1.62, 3.1, 'top', 0.2], [1.5, 3.7, 'bottom', 0.1], [1.9, 6.9, 'bottom', 0.12], [0.5, -5.6, 'bottom', 0.1], [4.1, 2.6, 'bottom', 0.08]],
    more: [
      // the nacelles: joints round them, the engines' doors, and small doors in rows (their walls take the same lines: wallUv)
      ...[-2.62, -0.72, 0.92, 2.42, 4.35, 8.05].map(z => ({ pts: [[N.inner(z), z], [N.outer(z), z]], mirror: true })),
      ...[[1.1, 4.5, 2.3, 6.1], [1.1, 6.4, 2.28, 7.9], [1.9, 2.62, 2.32, 3.3], [1.9, 3.42, 2.32, 4.15], [1.5, 1.15, 1.95, 1.62], [2.05, 1.1, 2.38, 2.2], [1.1, -0.5, 1.45, 0.5], [2.05, -0.45, 2.36, 0.15], [2.05, 0.3, 2.36, 0.78], [1.48, 8.2, 1.95, 8.75], [1.45, -0.55, 1.95, -0.2]].map(([a, b, c, d]) => ({ pts: [[a, b], [c, b], [c, d], [a, d]], closed: true, mirror: true })),
      // the spine and the roof of the tunnel
      { pts: [[0.47, -2.4], [0.47, 8.6]], mirror: true }, { pts: [[0.8, -2.2], [0.8, 8.8]], mirror: true },
      ...[-2.4, -0.9, 0.6, 4.1, 5.6, 7.1, 8.6, 9.3].map(z => ({ pts: [[-0.8, z], [0.8, z]] })),
      { pts: [[-0.44, 1.3], [0.44, 1.3], [0.44, 3.3], [-0.44, 3.3]], closed: true },
      { pts: [[0.2, 8.62], [0.2, 9.95]], mirror: true }, { pts: [[0.32, 8.75], [0.7, 8.75], [0.7, 9.2], [0.32, 9.2]], closed: true, mirror: true }, { pts: [[-0.84, 9.86], [0.84, 9.86]] },
      { pts: [[0.12, -0.6], [0.4, -0.6], [0.4, 0.2], [0.12, 0.2]], closed: true, mirror: true },
      // the nose: the radar's joint, avionics doors either side, the refuelling door ahead of the windscreen
      ...[-9.12, -8.0, -4.75, -3.6].map(z => ({ pts: [[-BODY.fus(z).w, z], [BODY.fus(z).w, z]] })),
      ...[[0.62, -7.9, 0.86, -7.1], [0.98, -4.6, 1.1, -3.75], [0.3, -4.0, 0.7, -3.0]].map(([a, b, c, d]) => ({ pts: [[a, b], [c, b], [c, d], [a, d]], closed: true, mirror: true })),
      { pts: [[-0.14, -9.0], [0.14, -9.0], [0.14, -8.2], [-0.14, -8.2]], closed: true },
      // the wing: the slat's back edge, two spoilers ahead of the flap, tank doors, the flap's and aileron's hinge
      { pts: drawn([[3.35, LE(3.35) + 0.8], [7.3, LE(7.3) + 0.36]]), mirror: true },
      ...[[2.95, 4.0], [4.15, 5.35]].map(([a, b]) => ({ pts: [[a, HINGE(a) - 0.75], [b, HINGE(b) - 0.68], [b, HINGE(b) - 0.08], [a, HINGE(a) - 0.08]], closed: true, mirror: true })),
      ...[[3.5, 1.6], [4.5, 2.4], [5.5, 3.1], [3.5, 3.2]].map(([x, z]) => ({ pts: [[x, z], [x + 0.55, z + 0.08], [x + 0.55, z + 0.5], [x, z + 0.42]], closed: true, mirror: true })),
    ],
  };
  return out;
}
export const build = K.whole(steps);
