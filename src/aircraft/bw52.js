// The BW-52 Broadleaf: a flying-wing striker with no tail: carries the most, turns wide.
// An invented design. One broad swept wing with a thick middle blended into it: the cockpit sits on a short beak
// at the front, two engines are buried side by side behind it, breathing through scoops on top and blowing out of
// flat exhausts at the back. No fin and no tailplane: elevons on the trailing edge pitch and roll it, and the
// outermost surface on each side is split into an upper and a lower half that open like a clam: one side more
// than the other to yaw, both wide open as the air brake. (They rest shut: each side opens only for yaw its own way.)
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { hatches } from './trim.js';
import { tipped, tipSpans } from './tips.js';
import { flatScreen, pane } from './panes.js';
import { wallUV } from './duct-look.js';
import { boatTail } from './boattail.js';
import { boxed, lips } from './slot.js';

const { DEG, lerp, clamp, uvTop, uvBottom } = K;
const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);

// ---- the middle: a lens in cross-section, its sharp edge in the plane of the wing
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-6.4, 0.02, -0.03, -0.07, -0.05, 2.0, 0.80],
  [-5.8, 0.30, 0.16, -0.22, -0.05, 2.0, 0.85],
  [-4.8, 0.78, 0.40, -0.40, -0.06, 1.9, 1.00],
  [-3.6, 1.35, 0.60, -0.54, -0.07, 1.8, 1.15],
  [-2.2, 2.20, 0.72, -0.64, -0.08, 1.8, 1.25],
  [-0.6, 2.80, 0.76, -0.70, -0.08, 1.9, 1.30],
  [1.2, 2.90, 0.72, -0.70, -0.08, 2.0, 1.25],
  [2.8, 2.50, 0.58, -0.62, -0.07, 2.2, 1.00],
  [4.0, 1.85, 0.42, -0.48, -0.05, 2.8, 0.75],
  [4.8, 1.45, 0.32, -0.36, -0.03, 3.4, 0.60],
];
const NOSE_Z = -6.4, TAIL_Z = 4.8, ENGINE_X = 0.74, ENGINE_Y = -0.02, EXIT = 5.25, FLAT = 0.36, WIDE = 1.12;
const BODY = K.makeBody(KEYS, (z, x, xh) => {
  const keep = 1 - Math.pow(xh, 5);
  return 0.33 * ramp(-1.0, 0.7, z) * (1 - ramp(0.8, 4.9, z)) * gauss((Math.abs(x) - 0.85) / 0.6) * keep      // a hump over each engine
    - 0.2 * ramp(-2.7, -1.5, z) * (1 - ramp(-0.9, 0.5, z)) * gauss((Math.abs(x) - 0.93) / 0.4) * keep           // (round 22) a hollow that leads down into each mouth: the hump began before it and filled it, and it was a hood with no hole
    + 0.14 * ramp(-2.5, -1.1, z) * (1 - ramp(-0.8, 1.6, z)) * gauss(x / 0.45) * keep;                        // the spine behind the canopy
}, [3.0, 0.6]);
const { topY, bottomY } = BODY;

// ---- the wing, seen from above: a straight swept leading edge and a trailing edge like a shallow W
const WING_Y = -0.08, ROOT_X = 1.8, KINK_X = 3.6, TIP_X = 7.0;
const LE = x => -3.9 + (x - ROOT_X) * 0.904;
const TE = x => (x <= KINK_X ? 3.9 + (x - ROOT_X) * 0.28 : 4.404 - (x - KINK_X) * 0.56);
const THICK = [[0.6, 0.6], [ROOT_X, 0.56], [KINK_X, 0.34], [5.6, 0.2], [TIP_X, 0.11]];
const thickAt = x => { let i = 0; while (i < THICK.length - 2 && x > THICK[i + 1][0]) i++; const a = THICK[i], b = THICK[i + 1]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
const wingAt = sign => tipped(x => ({ le: [sign * x, WING_Y, LE(x)], te: [sign * x, WING_Y, TE(x)], t: thickAt(x), s: x }), TIP_X, { run: 0.13, lead: 0.34, trail: 0.05 });
const INBOARD = { a: 2.0, b: 3.42 }, ELEVON = { a: 3.8, b: 5.45 }, SPLIT = { a: 5.75, b: 6.86 };
const OPEN = 22 * DEG;            // how far each half of a split tip opens for full yaw (they rest shut: the drives are one-way)

// ---- the cockpit
const CAN = flatScreen(K.hood({ topY, z0: -5.15, z1: -0.5, crown: [-3.25, 1.1], wide: [-3.55, 0.47], end: [-2.2, 0.98, 0.4], lean: 34, bend: 0.95, blunt: 0.8, tail: 0.42 }), { bowZ: -4.02, zF: -4.86, low: 0.24, high: 0.3, split: true });
const HEAD_Z = -3.35;
const HEAD = [0, topY(HEAD_Z, 0) + 0.23, HEAD_Z];

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { coated: true, rings: far ? 10 : 46, cols: far ? 9 : 31, capCols: far ? 9 : 81, uvTop, uvBottom, pipes: far ? null : { xs: [ENGINE_X, -ENGINE_X], y: ENGINE_Y, r: 0.54 * WIDE, ry: 0.54 * FLAT } });
  yield;
  const dark = [], noz = [], bores = [], discs = [], lights = [], hinges = {}, drives = {}, out = {};
  const Kc = far ? 2 : 14;
  const keep = (name, part, drive) => {
    skin.push(...part.fixed);
    if (!part.moving) return;
    out[name] = part.moving; hinges[name] = part.hinge; drives[name] = drive; dark.push(...part.dark);
  };

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    const panel = (spans, cut, chord) => {
      const p = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], spans, cut: { ...cut, frac: st => 1 - chord / K.chordOf(st) }, uvUp: top, uvDown: bottom, wicks: cut === ELEVON ? 3 : 0 });
      if (s < 0) p.hinge?.axis.negate();            // on both sides a positive angle puts the trailing edge DOWN
      return p;
    };
    // three panels, each with its own surface: inboard elevon (pitch), elevon (pitch and roll), split tip (yaw, brake)
    keep('inboard' + side, panel(far ? [0.6, KINK_X] : [0.6, 1.2, ROOT_X, KINK_X], INBOARD, 0.85), { pitch: -14 * DEG, max: 20 * DEG });
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: wingAt(s), normal: [0, 1, 0], from: 0.6, r: 0.5, out: 0.6, fine: 0.6, K: Kc, uvUp: top, uvDown: bottom }));      // the soft join where the wing grows out of the body
    keep('elevon' + side, panel(far ? [KINK_X, 5.6] : [KINK_X, 4.6, 5.6], ELEVON, 0.72), { pitch: -18 * DEG, roll: -15 * DEG * s, max: 30 * DEG });
    if (!far && !K.GRADE.plain && s > 0) dark.push(hatches([[0.42, 1.05, 2.5, 3.5], [1.75, 2.35, -0.4, 0.75], [2.7, 3.15, 0.4, 1.3]]), hatches([[1.6, 2.2, -0.6, 0.8]], -1));      // (round 16: lids with saw teeth, the painter's)
    const tip = panel(far ? [5.6, TIP_X] : [5.6, 6.3, ...tipSpans(TIP_X, 0.13)], SPLIT, 0.58);
    skin.push(...tip.fixed);
    if (tip.moving) {
      tip.moving.dispose(); dark.push(...tip.dark);
      // the same piece of trailing edge as two half-shells on the one hinge, shut at rest
      const sts = [SPLIT.a - 0.002, lerp(SPLIT.a, SPLIT.b, 1 / 3), lerp(SPLIT.a, SPLIT.b, 2 / 3), SPLIT.b + 0.002].map(wingAt(s));
      const from = st => 1 - 0.58 / K.chordOf(st);
      for (const [name, half, uv] of [['splitUp', 1, top], ['splitDown', -1, bottom]]) {
        const g = K.halfFoil(sts, [0, 1, 0], uv, from, half);
        g.translate(-tip.hinge.origin.x, -tip.hinge.origin.y, -tip.hinge.origin.z);
        out[name + side] = g;
        hinges[name + side] = { origin: tip.hinge.origin.clone(), axis: tip.hinge.axis.clone() };
        // One-way drives: yaw to the right opens the RIGHT tip and leaves the left shut, yaw to the left the other
        // way about; the brake opens both. (The upper half opens with a negative angle, the lower with a positive.)
        drives[name + side] = { yaw: s > 0 ? [0, -half * OPEN] : [half * OPEN, 0], brake: -half * 32 * DEG, max: OPEN + 32 * DEG };
      }
    }

    // a raked scoop on top for each engine, half sunk into the hump behind it
    yield;
    const it = K.intake({
      join: far ? null : { body: BODY, inner: -90, r: 0.16 }, sign: s, centre: [0.9, 0.71], half: [0.5, 0.37], square: 0.42, lean: 0, rakeFrom: [0.5, 0.4], rake: [0.45, -0.6], uv: uvTop, n: far ? 6 : 24, probe: far ? 0 : 5,
      outer: far ? [[-1.3, 1.0, 1], [0.9, 0.6, 0]] : [[3.2, 0.04, 0], [1.4, 0.68, 0], [-0.2, 0.98, 0.3], [-1.0, 1.01, 0.8], [-1.28, 1.0, 1], [-1.35, 0.985, 1], [-1.37, 0.95, 1], [-1.33, 0.9, 1], [-1.15, 0.88, 0.9]],
      duct: far ? [[-1.32, 0.95, 1], [-1.25, 0.03, 1]] : [[-1.15, 0.88, 0.9], [-0.8, 0.84, 0.5], [-0.4, 0.74, 0.2], [0.0, 0.6, 0], [0.1, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    // (its floor is the body's own back, which goes on down into the dark as the duct's white wall)
    if (!far) dark.push(K.surface([0.1, 0.35, 0.65, 0.95, 1.3].map(d => Array.from({ length: 9 }, (_, i) => { const x = 0.9 + (0.49 - 0.13 * d) * (i / 4 - 1), z0 = -1.37 + (x - 0.5) * 0.45, y0 = topY(z0, x), z = z0 - (0.4 - y0) * 0.6 + d; return [s * x, Math.min(topY(z, x) + 0.03, 1.035), z]; })), wallUV(0.2, 0.9), [0, 1, 0]));

    // a flat exhaust: a round pipe squared into a slot, with the body's skin going on over and under it
    yield;
    const nz = K.nozzle({ x: s * ENGINE_X, y: ENGINE_Y, start: 4.25, exit: EXIT, r0: 0.57, r1: 0.46, pipeEnd: 3.3, petals: 10, n: far ? 8 : 28, far });
    boxed([...nz.shell, nz.bore, nz.disc, ...nz.dark], s * ENGINE_X, ENGINE_Y, { wide: WIDE, flat: FLAT });
    if (!far) skin.push(...lips({ body: BODY, sign: s, x: ENGINE_X, y: ENGINE_Y, half: 0.5, h: 0.46 * FLAT, z0: TAIL_Z, over: 5.2, under: 5.8, uvTop, uvBottom }));
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);

    if (!far) {
      const edge = k => [-5.3, -5.0, -4.7].map(z => { const w = BODY.fus(z).w * k; return [s * w, topY(z, s * w), z]; });
      lights.push(K.bodyStrip(edge, 0.55, 0.85));
      // a strip near each tip, on the upper skin
      const row = x => [0.32, 0.4].map(cf => { const st = wingAt(s)(x), p = K.mix3(st.le, st.te, cf); return [p[0], p[1] + K.halfThick(st, cf), p[2]]; });
      lights.push(K.strip(row(6.1), row(6.6), [0, 1, 0]));
    }
  }

  yield;
  const can = pane({ hood: CAN, bow: 0.045, slant: 0.35, uvSkin: uvTop, far });
  yield;
  const c = K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  // a long shallow bulge under the middle for the weapon bay
  if (!far) skin.push(K.fairing({ x: 0, z0: -1.9, z1: 3.0, rx: 1.0, ry: 0.13, skinY: bottomY, up: -1, uv: uvBottom, n: 12, rows: 12 }));
  // and a flat tail between the two pipes, where there was only a dark gap
  if (!far) skin.push(...boatTail({ body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: 0.57 * WIDE, r1: 0.46 * WIDE, start: 4.25, exit: EXIT, z0: TAIL_Z, z1: 5.6, edge: 0.025, wide: 0.42, flat: FLAT / WIDE, p: 5, uvTop, uvBottom }));
  if (!far) dark.push(...K.probes(BODY, [-5.9, -5.5], 0.8));          // (no aerials and no boom standing out: it hides from radar)

  Object.assign(out, {
    skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs,
    hinges, drives,
  });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: K.merge([c.seat, ...can.struts]), lights: K.merge(lights) });        // far off: none of the small things

  out.anchors = {
    eye: new THREE.Vector3(0, HEAD[1] - 0.02, HEAD_Z - 0.33), head: new THREE.Vector3(...HEAD),
    flames: [[ENGINE_X, ENGINE_Y, EXIT - 0.1], [-ENGINE_X, ENGINE_Y, EXIT - 0.1]], flameWide: 0.57 / 0.66,
    wingtipR: [TIP_X, WING_Y, TE(TIP_X) - 0.3], wingtipL: [-TIP_X, WING_Y, TE(TIP_X) - 0.3],
    lights: { right: [TIP_X, WING_Y, LE(TIP_X) + 0.2], left: [-TIP_X, WING_Y, LE(TIP_X) + 0.2], tail: [0, 0.05, TAIL_Z], beacon: [0, topY(1.6, 0) + 0.05, 2.0] },
    gun: [0.42, -0.12, -5.3],
    // (all inside: a bay either side of the middle, each with a long missile and a short one. src/aircraft/gear.js builds them)
    rails: [[0.92, 0.0], [-0.92, 0.0], [0.38, -0.3], [-0.38, -0.3]].map(([x, z]) => ({ at: [x, -0.17, z], bay: true, leave: [x, -1.35, z - 0.4] })),
  };
  if (!far && !K.GRADE.plain) out.bays = [1, -1].map(s => ({ x0: s > 0 ? 0.05 : -1.2, x1: s > 0 ? 1.2 : -0.05, z0: -2.5, z1: 1.9, deep: 0.66 }));
  const WING = [[ROOT_X, LE(ROOT_X)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [KINK_X, TE(KINK_X)], [ROOT_X, TE(ROOT_X)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z,
    WING, wingFull: [[0.6, LE(0.6)], ...WING, [0.6, TE(0.6)]],
    STAB: null, TAIL: null,
    soot: [[ENGINE_X, 4.5], [-ENGINE_X, 4.5]], mark: { x: 4.7, z: 1.3, tx: 4.7, tz: 1.4 },
    // (the opening runs 0.88 m ahead of the eye, as the first jet's does: the shared instrument panel stands 0.85 m
    // ahead, and any skin left nearer than that showed as a pale band across it from the seat)
    well: CAN.well(HEAD_Z - 0.33 - 0.88, -2.95, 0.03, 8),
    more: [
      { pts: [[0.5, -1.3], [1.25, -0.9], [1.25, 0.9], [0.5, 0.9]], closed: true, mirror: true },          // the scoops
      { pts: [[0.6, -0.6], [1.9, -0.6], [1.9, 2.2], [0.6, 2.2]], closed: true, mirror: true },            // the weapon bay doors (underneath)
      { pts: [[ROOT_X, LE(ROOT_X) + 0.5], [TIP_X - 0.3, LE(TIP_X - 0.3) + 0.3]], mirror: true },          // the leading edge's sharp strip
      { pts: [[KINK_X, LE(KINK_X) + 0.4], [KINK_X, TE(KINK_X) - 0.9]], mirror: true },                    // the break where the outer wing joins
      { pts: [[5.6, LE(5.6) + 0.35], [5.6, TE(5.6) - 0.7]], mirror: true },
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
