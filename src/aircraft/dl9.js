// The DL-9 Quickthorn: the light delta: small, one engine, quick off the mark.
// An invented design, and meant to look like no aircraft that ever flew (and nothing like the enemy's fighter, which
// is a delta with foreplanes, one fin and a belly intake). This one has no foreplanes and no tailplane: a cranked
// delta wing, sharply swept inboard and less so outboard, with a fin standing on each wingtip; and its one engine
// breathes through a scoop on its BACK, behind the canopy. Inboard elevons pitch it, outboard elevons pitch and
// roll it, a rudder on each tip fin yaws it, and an air brake opens under the belly. The jet pipe's petals are
// movers too: they open as the afterburner lights.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';

const { DEG, lerp, clamp, uvTop, uvBottom, uvTail } = K;
const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);

// ---- the body: slim, a little deeper than wide, with a raised spine behind the scoop that carries its duct aft
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-8.4, 0.02, 0.00, -0.04, -0.02, 2.0, 0.75],
  [-7.8, 0.17, 0.10, -0.16, -0.03, 2.0, 0.78],
  [-6.8, 0.37, 0.25, -0.34, -0.04, 2.0, 0.82],
  [-5.6, 0.54, 0.40, -0.48, -0.04, 2.1, 0.85],
  [-4.2, 0.67, 0.50, -0.58, -0.04, 2.2, 0.85],
  [-2.8, 0.78, 0.56, -0.64, -0.03, 2.4, 0.82],
  [-1.2, 0.86, 0.60, -0.68, -0.02, 2.5, 0.80],
  [0.8, 0.90, 0.62, -0.68, -0.02, 2.5, 0.80],
  [2.8, 0.88, 0.62, -0.66, -0.02, 2.4, 0.78],
  [4.6, 0.80, 0.58, -0.60, -0.01, 2.3, 0.76],
  [6.0, 0.70, 0.56, -0.56, 0.00, 2.1, 0.75],
  [7.0, 0.60, 0.54, -0.54, 0.00, 2.0, 0.75],
];
const NOSE_Z = -8.4, TAIL_Z = 7.0, ENGINE_Y = 0, EXIT = 7.85, MOUTH_Z = -2.35;
const BODY = K.makeBody(KEYS, (z, x, xh) => 0.2 * ramp(-2.0, -0.2, z) * (1 - ramp(3.4, 6.7, z)) * gauss(x / 0.5) * (1 - Math.pow(xh, 5)));
const { topY, bottomY } = BODY;

// ---- the wing, seen from above: the leading edge runs back steeply to a crank, then less steeply to a cropped tip
const WING_Y = -0.18, ROOT_X = 0.6, CRANK_X = 2.1, SPLIT_X = 2.75, TIP_X = 4.75;
const LE = x => (x <= CRANK_X ? -3.2 + (x - ROOT_X) * 2.3 : 0.25 + (x - CRANK_X) * 1.32);
const TE = x => 5.9 - (x - ROOT_X) * 0.1;
const wingAt = sign => x => {
  const st = { le: [sign * x, WING_Y, LE(x)], te: [sign * x, WING_Y, TE(x)], s: x };
  st.t = Math.max(0.055, K.chordOf(st) * lerp(0.042, 0.034, clamp((x - ROOT_X) / (TIP_X - ROOT_X), 0, 1)));
  return st;
};
const wingLow = (z, x) => { const st = wingAt(1)(Math.abs(x)); return WING_Y - K.halfThick(st, clamp((z - st.le[2]) / (st.te[2] - st.le[2]), 0, 1)); };
const INBOARD = { a: 1.0, b: SPLIT_X - 0.08 }, ELEVON = { a: SPLIT_X + 0.08, b: TIP_X - 0.3 };
// a fin on each wingtip, leaning out a little, with a short stub below the wing
const FIN_H = 1.85, CANT = 12 * DEG, FIN = { le0: 3.7, te0: 5.85, le1: 5.3, te1: 6.25 };
const RUDDER = { a: 0.2, b: FIN_H - 0.24 };
const finNormal = sign => [sign * Math.cos(CANT), -Math.sin(CANT), 0];             // the face that looks outward
const finAt = sign => sv => {
  const f = sv / FIN_H, x = sign * (TIP_X + sv * Math.sin(CANT)), y = WING_Y + sv * Math.cos(CANT);
  const st = { le: [x, y, sv >= 0 ? lerp(FIN.le0, FIN.le1, f) : FIN.le0 - sv * 1.5], te: [x, y, sv >= 0 ? lerp(FIN.te0, FIN.te1, f) : FIN.te0 + sv * 0.4], s: sv };
  st.t = Math.max(0.035, K.chordOf(st) * 0.05);
  return st;
};

// ---- the cockpit
const CAN = K.bubble({ z0: -6.75, z1: -3.0, w: 0.4, h: 0.48, topY, peak: [0.7, 0.55] });
const GLASS_END = -4.1, BOW_Z = -5.85, HEAD_Z = -4.95, EYE_Z = HEAD_Z - 0.33;
const HEAD = [0, topY(HEAD_Z, 0) + 0.25, HEAD_Z];

// ---- the jet pipe's petals, each a plate on a hinge at its front end (they open as the afterburner lights)
const PIPE = { start: 6.75, r0: 0.55, r1: 0.4, petals: 12 };
function petal(i) {
  const z0 = PIPE.start + 0.5 * (EXIT - PIPE.start), a0 = 2 * Math.PI * i / PIPE.petals + 0.02, a1 = 2 * Math.PI * (i + 1) / PIPE.petals - 0.02, am = (a0 + a1) / 2;
  const grid = [];
  for (const f of [0, 0.35, 0.7, 1]) {
    const z = lerp(z0, EXIT, f), r = lerp(PIPE.r0 * 0.985, PIPE.r1, Math.pow(f, 1.3)) + (i % 2) * 0.008, row = [];
    for (const a of [a0, am, a1]) row.push([Math.cos(a) * r, ENGINE_Y + Math.sin(a) * r, z]);
    grid.push(row);
  }
  const out = [Math.cos(am), Math.sin(am), 0];
  const geo = K.slab(grid, 0.022, (x, y, z, v, u) => [u * 7 / PIPE.petals, clamp((z - PIPE.start) / (EXIT - PIPE.start), 0, 1)], out);
  const origin = [Math.cos(am) * PIPE.r0 * 0.985, ENGINE_Y + Math.sin(am) * PIPE.r0 * 0.985, z0];
  geo.translate(-origin[0], -origin[1], -origin[2]);
  // the hinge runs round the pipe; a positive angle swings the petal's back end outward
  return { geo, hinge: { origin: new THREE.Vector3(...origin), axis: new THREE.Vector3(-Math.sin(am), Math.cos(am), 0) } };
}

export function build({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 12 : 54, cols: far ? 9 : 27, capCols: far ? 9 : 61, uvTop, uvBottom, pipes: far ? null : { xs: [0], y: ENGINE_Y, r: 0.5 } });
  const dark = [], lights = [], hinges = {}, drives = {}, materials = {}, out = {};
  const Kc = far ? 2 : 12;
  const keep = (name, part, drive) => {
    skin.push(...part.fixed);
    if (!part.moving) return;
    out[name] = part.moving; hinges[name] = part.hinge; drives[name] = drive; dark.push(...part.dark);
  };

  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    // the wing in two panels: an elevon on each (hinge axes are turned so a positive angle puts the trailing edge
    // DOWN on both sides)
    const inner = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], spans: far ? [0.4, CRANK_X, SPLIT_X] : [0.4, 0.8, 1.45, CRANK_X, SPLIT_X], cut: { ...INBOARD, frac: st => 1 - 0.85 / K.chordOf(st) }, uvUp: top, uvDown: bottom });
    const outer = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], spans: far ? [SPLIT_X, TIP_X] : [SPLIT_X, 3.4, 4.1, TIP_X - 0.12, TIP_X], cut: { ...ELEVON, frac: st => 1 - 0.62 / K.chordOf(st) }, uvUp: top, uvDown: bottom });
    if (s < 0) { inner.hinge?.axis.negate(); outer.hinge?.axis.negate(); }
    keep('inboard' + side, inner, { pitch: -24 * DEG, max: 26 * DEG });
    keep('elevon' + side, outer, { pitch: -14 * DEG, roll: -20 * DEG * s, max: 28 * DEG });

    // the tip fin and its rudder. The hinge runs up the fin: a positive angle swings the trailing edge to the RIGHT
    const fin = K.flyingSurface({
      at: finAt(s), far, K: far ? 2 : 10, normal: finNormal(s), rootWall: true, spans: far ? [-0.42, 0, FIN_H] : [-0.42, 0, 0.6, 1.25, FIN_H - 0.12, FIN_H],
      cut: { ...RUDDER, frac: st => 1 - lerp(0.52, 0.34, st.s / FIN_H) / K.chordOf(st) },
      uvUp: (x, y, z) => uvTail(z, Math.max(0, (y - WING_Y) / Math.cos(CANT)), s > 0, false), uvDown: (x, y, z) => uvTail(z, Math.max(0, (y - WING_Y) / Math.cos(CANT)), s < 0, true),
    });
    keep('rudder' + side, fin, { yaw: 22 * DEG, max: 26 * DEG });

    if (!far) {
      // two pylons under each wing with their rails, and a fairing over each elevon's jack
      skin.push(...K.pylon({ x: s * 3.4, y: WING_Y, z0: 2.9, z1: 4.25, drop: 0.3, uv: uvBottom }));
      skin.push(...K.pylon({ x: s * 1.95, y: WING_Y - 0.04, z0: 1.5, z1: 3.0, drop: 0.3, uv: uvBottom }));
      for (const [x, back] of [[1.6, 0.87], [3.75, 0.64]]) skin.push(K.fairing({ x: s * x, z0: TE(x) - back - 1.1, z1: TE(x) - back, rx: 0.06, ry: 0.075, skinY: wingLow, up: -1, uv: uvBottom, n: 6, rows: 6 }));
      // light strips: one along the nose, one high on the outside of each fin
      const edge = k => [-7.0, -6.6, -6.2].map(z => { const w = BODY.fus(z).w * k; return [s * w, topY(z, s * w), z]; });
      lights.push(K.strip(edge(0.7), edge(0.93), [0, 1, 0]));
      const fn = finNormal(s);
      const row = sv => [0.25, 0.5].map(cf => { const st = finAt(s)(sv), p = K.mix3(st.le, st.te, cf), h = K.halfThick(st, cf); return [p[0] + fn[0] * h, p[1] + fn[1] * h, p[2]]; });
      lights.push(K.strip(row(FIN_H - 0.2), row(FIN_H - 0.12), fn));
    }
  }

  // the scoop on the back: a wide low mouth standing out of the spine behind the canopy, its lower half buried
  const yC = topY(MOUTH_Z, 0) - 0.06;
  const it = K.intake({
    sign: 1, centre: [0, yC], half: [0.52, 0.36], square: 0.55, lean: 0, rakeFrom: [0, yC + 0.06], rake: [0, -0.7], uv: uvTop, n: far ? 8 : 24, probe: far ? 0 : 5,
    outer: far ? [[MOUTH_Z + 0.1, 1.0, 1], [0.9, 0.45, 0]] : [[0.9, 0.45, 0], [0.0, 0.8, 0], [-0.9, 0.97, 0.3], [-1.6, 1.01, 0.7], [-2.2, 1.0, 1], [-2.3, 0.985, 1], [-2.33, 0.95, 1], [-2.29, 0.9, 1], [-2.1, 0.88, 0.9]],
    duct: far ? [[MOUTH_Z + 0.12, 0.95, 1], [MOUTH_Z + 0.18, 0.03, 1]] : [[-2.1, 0.88, 0.9], [-1.7, 0.84, 0.5], [-1.3, 0.74, 0.2], [-1.0, 0.6, 0], [-0.9, 0.03, 0]],
  });
  skin.push(it.skin); dark.push(it.inside);

  // the jet pipe: the kit's ring, bore and back wall, with this aircraft's own petals in place of the kit's fixed ones
  const nz = K.nozzle({ x: 0, y: ENGINE_Y, start: PIPE.start, exit: EXIT, r0: PIPE.r0, r1: PIPE.r1, pipeEnd: 5.9, petals: PIPE.petals, n: far ? 8 : 24, far });
  dark.push(...nz.dark);
  let shell = nz.shell;
  if (!far) {
    shell = [nz.shell[0], ...nz.shell.slice(1 + PIPE.petals)];          // the outer ring, the seal under the petals and the lip
    for (const g of nz.shell.slice(1, 1 + PIPE.petals)) g.dispose();
    for (let i = 0; i < PIPE.petals; i++) {
      const p = petal(i), name = 'petal' + i;
      out[name] = p.geo; hinges[name] = p.hinge; drives[name] = { thrust: 9 * DEG, max: 10 * DEG, material: 'nozzles' }; materials[name] = 'nozzles';
    }
  }

  if (!far) {
    // the air brake: a plate under the belly, opening downward about its front edge
    const brake = K.airbrake({ x0: -0.32, x1: 0.32, z0: 0.6, z1: 1.9, skinY: bottomY, up: -1, uv: uvBottom });
    out.brake = brake.moving; hinges.brake = brake.hinge; drives.brake = { brake: 55 * DEG, max: 60 * DEG };
    dark.push(brake.well);
    // a gun fairing low on the right of the nose, and a small keel fin under the tail
    skin.push(K.fairing({ x: 0.2, z0: -6.5, z1: -4.8, rx: 0.1, ry: 0.06, skinY: bottomY, up: -1, uv: uvBottom }));
    const keel = sv => ({ le: [0, bottomY(5.6, 0) + 0.08 - sv, 4.7 + sv * 1.5], te: [0, bottomY(5.6, 0) + 0.08 - sv, 6.6 - sv * 0.4], t: 0.06, s: sv });
    skin.push(...K.flyingSurface({ at: keel, spans: [-0.1, 0.25, 0.5], normal: [1, 0, 0], K: 6, uvUp: bottom, uvDown: bottom }).fixed);
  }

  const can = K.canopy({ point: CAN.point, at: CAN.at, z0: CAN.z0, z1: CAN.z1, glassEnd: GLASS_END, bowZ: BOW_Z, rows: far ? 5 : 20, cols: far ? 5 : 17, uvSkin: uvTop, far });
  const c = K.crew({ head: HEAD });
  if (can.fairing) skin.push(can.fairing);
  if (!far) dark.push(c.visor, K.pitot([0, -0.02, NOSE_Z], 0.7), K.blade(0, topY(2.6, 0), 2.6, 1), K.blade(0, bottomY(-4.4, 0), -4.4, -1));

  Object.assign(out, {
    skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(shell), bores: nz.bore, discs: [nz.disc],
    hinges, drives, materials,
  });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });        // far off: none of the small things

  out.anchors = {
    eye: new THREE.Vector3(0, HEAD[1] - 0.02, EYE_Z), head: new THREE.Vector3(...HEAD),
    flames: [[0, ENGINE_Y, EXIT - 0.1]], flameWide: PIPE.r0 / 0.66,
    wingtipR: [TIP_X + 0.04, WING_Y, TE(TIP_X) - 0.2], wingtipL: [-TIP_X - 0.04, WING_Y, TE(TIP_X) - 0.2],
    lights: { right: [TIP_X + 0.06, WING_Y, LE(TIP_X) + 0.2], left: [-TIP_X - 0.06, WING_Y, LE(TIP_X) + 0.2], tail: [0, 0.6, TAIL_Z - 0.1], beacon: [0, topY(1.6, 0) + 0.05, 1.6] },
    gun: [0.2, bottomY(-6.4, 0.2) - 0.03, -6.45],
    rails: [[3.4, WING_Y - 0.36, 2.45], [-3.4, WING_Y - 0.36, 2.45], [1.95, WING_Y - 0.4, 1.05], [-1.95, WING_Y - 0.4, 1.05]],
  };
  const WING = [[CRANK_X, LE(CRANK_X)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [SPLIT_X, TE(SPLIT_X)], [0.95, TE(0.95)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z,
    WING, wingFull: [[0.4, LE(0.4)], ...WING, [0.4, TE(0.4)]],
    STAB: null,                                           // no tailplane and no foreplane
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0]], tailFull: [[FIN.le0 + 0.5, -0.35], [FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0], [FIN.te0 - 0.15, -0.35]],
    finMark: { x: 4.75, y: 0.72, sx: 4.7, sy: 0.3, rx: 5.2, ry: 1.3 },
    soot: [[0, TAIL_Z + 0.2]], mark: { x: 3.45, z: 3.7, tx: 3.45, tz: 3.8 },
    well: CAN.well(EYE_Z - 0.88, EYE_Z + 0.73, 0.045, 8),
    more: [
      { pts: [[0.95, LE(0.95) + 0.3], [CRANK_X - 0.1, LE(CRANK_X) + 0.1]], mirror: true },                             // the inner leading edge, back to the crank
      { pts: [[CRANK_X, LE(CRANK_X)], [CRANK_X + 0.25, TE(CRANK_X) - 0.9]], mirror: true },                            // the joint where the outer wing bolts on
      { pts: [[1.0, TE(1.0) - 0.85], [SPLIT_X - 0.08, TE(SPLIT_X) - 0.85]], mirror: true },                            // the inboard elevon's hinge
      { pts: [[SPLIT_X + 0.08, TE(SPLIT_X) - 0.62], [TIP_X - 0.3, TE(TIP_X) - 0.62]], mirror: true },                  // the outboard elevon's hinge
      { pts: [[SPLIT_X, TE(SPLIT_X) - 0.9], [SPLIT_X, TE(SPLIT_X)]], mirror: true },                                   // the gap between the two
      { pts: [[-0.5, -2.2], [0.5, -2.2], [0.46, 0.4], [-0.46, 0.4]], closed: true },                                   // the scoop's cowl on the back
      { pts: [[-0.32, 0.6], [0.32, 0.6], [0.32, 1.9], [-0.32, 1.9]], closed: true },                                   // the air brake (underneath)
      { pts: [[0.3, 3.6], [0.7, 3.6], [0.62, 5.6], [0.3, 5.6]], closed: true, mirror: true },                          // engine doors
    ],
  };
  return out;
}
