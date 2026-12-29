// The MW-46 Moonwort: a falcon (its trait: STOOP). Won with 'clear-thin-air'.
// An invented design (round 42; docs/AIRCRAFT.md is the contract). What says "this one and no other": from above it is a crescent moon, the wing's front one curve from the body's edge to a tip that
// points straight back; and the moon shuts. Each wing turns 47 degrees about a pin in its glove and lies along the body, a spearhead with nothing sticking out, and two small crescents beside the pipe
// close in after it. No fin. The air goes in through a smile under the chest. The body and all its curves are mw46-body.js.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { petalled } from './pipes.js';
import { door } from './ashwing.js';
import { aerial, scoop } from './vents.js';
import { spread } from './blend.js';
import { AFT, BODY, ENGINE, FOLD, GLOVE_LE, GLOVE_TE, JOIN, LE, NOSE_Z, PIVOT, ROOT_X, TAIL_LE, TAIL_PIVOT, TAIL_TE, TAIL_TIP, TAIL_Z, TE, TIP_X, LIFT, bottomY, fus, gloveAt, shell, tailAt, tailNormal, tailY, topY, wingAt, wingY } from './mw46-body.js';

const { DEG, lerp, clamp } = K;
const PIPE = { y: ENGINE.y, start: 4.75, exit: 6.1, r0: 0.61, r1: 0.46, petals: 16 };
const hinge = (a, za, b, zb) => ({ a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) });
const FLAP = hinge(2.75, 0.98, 3.75, 1.18), ELEVON = hinge(4.05, 1.34, 5.5, 2.42), MID = 3.9;
const CAN = K.hood({ topY, z0: -6.1, z1: 0.2, crown: [-3.7, 0.95], wide: [-4.0, 0.45], end: [-2.3, 0.78, 0.35], lean: 30, bend: 0.9, blunt: 0.62, tail: 0.32 });
const HEAD = [0, 0.69, -3.98], EYE = [0, 0.67, -4.33], BOW_Z = -4.72;
const BAY = { x0: -0.6, x1: 0.6, z0: -0.6, z1: 3.75, deep: 0.62 }, BRAKE = { x: 0.32, z0: 0.6, z1: 2.1 }, GUN = { x: 0.78, z: -3.3 };

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, { skin, dark } = yield* shell({ far, plain, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: { xs: [0], y: ENGINE.y, r: 0.56 } });
  const lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), k = plain ? 9 : 14, pin = [s * PIVOT[0], PIVOT[1], PIVOT[2]], wing = [];
    // the wing: one mover with all that is on it; its flap and its elevon ride it (it stands in the list before them)
    out['wing' + side] = null;
    const piece = (name, spans, cut, drive, wicks = 0) => {
      const p = F.wingPanel({ sign: s, at, spans, cut, k, wicks, far }); wing.push(...p.fixed); if (!p.moving) return; wing.push(...p.dark);
      F.mover(out, name + side, p.moving, p.hinge.origin.clone().sub(new THREE.Vector3(...pin)), p.hinge.axis, { ...drive, parent: 'wing' + side });
    };
    piece('flap', far ? [ROOT_X, 1.6, JOIN[0], MID] : [ROOT_X, 1.15, 1.45, 1.8, 2.12, JOIN[0], 2.75, 3.1, 3.45, 3.75, MID], FLAP, { flap: 26 * DEG, pitch: -4 * DEG, max: 30 * DEG }); yield;
    piece('elevon', far ? [MID, 5.2, 6.2, TIP_X] : [MID, 4.05, 4.5, 4.95, 5.25, 5.5, 5.75, 6.0, 6.2, 6.36, 6.48, 6.58, 6.66, TIP_X], ELEVON, { roll: -s * 19 * DEG, pitch: -5 * DEG, flap: 5 * DEG, max: 26 * DEG }, 2); yield;
    const g = K.swing(wing, pin, [0, -s, 0]); F.mover(out, 'wing' + side, g.moving, g.hinge.origin, g.hinge.axis, { trait: FOLD, sweep: 13 * DEG, max: FOLD });
    // the glove it slides under
    skin.push(...K.flyingSurface({ at: gloveAt(s), far, spans: far ? [0.8, JOIN[0]] : [0.8, 0.9, 1.05, 1.25, 1.5, 1.8, 2.1, 2.3, JOIN[0]], normal: [0, 1, 0], K: far ? 2 : k, uvUp: F.up, uvDown: F.down }).fixed);
    if (!far) { skin.push(...K.fillet({ body: BODY, at: gloveAt(s), normal: [0, 1, 0], from: 0.8, r: 0.2, out: 0.3, fine: 0.4, K: 13, uvUp: F.up, uvDown: F.down })); yield; }
    // the tail's crescent: it turns whole for pitch, on a sleeve that swings it in when the wings shut
    const p = [s * TAIL_PIVOT[0], TAIL_PIVOT[1], TAIL_PIVOT[2]], n = tailNormal(s);
    F.mover(out, 'tail' + side, F.allMoving({ at: tailAt(s), spans: far ? [0.7, 1.4, 2.0, TAIL_TIP] : [0.7, 0.95, 1.25, 1.55, 1.85, 2.05, 2.2, 2.32, TAIL_TIP], pivot: p, far, normal: n }), p, [Math.cos(LIFT), s * Math.sin(LIFT), 0], { pitch: -15 * DEG, yaw: s * 13 * DEG, roll: -s * 5 * DEG, flap: -3 * DEG, max: 25 * DEG });
    yield; if (far) continue;
    skin.push(K.pod({ x: s * 0.86, y: 0.06, rx: 0.14, ry: 0.11, n: 10, stations: [[2.6, 0.03], [3.3, 0.55], [3.9, 0.95], [4.3, 1], [4.7, 0.66], [5.02, 0.05]], uvTop: F.uvTop, uvBottom: F.uvBottom }));
    lights.push(F.bodyStrip(BODY, s, -5.6, -4.8, 0.8, 0.87));
    if (!plain) {
      const sc = scoop({ x: s * 0.42, z: -0.9, long: 0.62, wide: 0.085, high: 0.07, skinY: topY, uv: F.uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
      dark.push(K.inked([-0.12, 0, 0.12].map((q, i) => ({ uv: [F.uvTop(s * (0.36 + q), 3.2 + i * 0.1), F.uvTop(s * (0.36 + q), 3.95 + i * 0.1)], w: 0.036, kind: 'slat' }))));
      skin.push(...door({ sign: s, x0: 0.05, x1: 0.5, z0: 3.85, z1: 4.8, body: AFT, uv: F.uvBottom, proud: 0.009 }));
      // the pin's cap, flush in the glove
      dark.push(K.inked([{ uv: Array.from({ length: 21 }, (_, i) => F.uvTop(s * (PIVOT[0] + Math.sin(i / 10 * Math.PI) * 0.2), PIVOT[2] - Math.cos(i / 10 * Math.PI) * 0.2)), w: 0.02, kind: 'edge' }]));
    }
    yield;
  }
  const nk = K.nozzle({ x: 0, ...PIPE, pipeEnd: 3.7, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, 0, PIPE.y), n: far ? 8 : 26, far }), nz = far ? nk : petalled(nk, { x: 0, ...PIPE, kind: 'feathers', count: 21 });
  dark.push(...nz.dark); yield;
  if (!far) {
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: F.uvTop }); F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 50 * DEG, max: 55 * DEG }); if (!plain) dark.push(b.well);
    dark.push(...K.probes(BODY, [-6.55]), aerial('shark', -0.1, topY), K.blade(0, bottomY(-4.0, 0), -4.0, -1), gunport());
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.021, slant: 0.22, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far }); yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(nz.shell), bores: nz.bore, discs: [nz.disc] });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = [BAY];

  const on = (s, p) => ({ on: s > 0 ? 'wingR' : 'wingL', at: p }), tip = s => on(s, [s * (TIP_X - 0.02), wingY(TIP_X), TE(TIP_X) - 0.04]), edge = (f, x0, x1, n, d = 0) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return [x, f(x) + d]; });
  out.sweepAt = [330, 520];          // metres a second: from where on the wings are drawn in a little by themselves (the stoop does the rest)
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[0, ENGINE.y, PIPE.exit - 0.12]], flameWide: PIPE.r0 / 0.66, wingtipR: tip(1), wingtipL: tip(-1),
    trait: [1, -1].map(s => [s * 2.3, wingY(2.3) + 0.12, JOIN[1]]),          // (the two shoulders, where the air tears off as the wings shut)
    lights: { right: on(1, [6.4, wingY(6.4), LE(6.4) + 0.05]), left: on(-1, [-6.4, wingY(6.4), LE(6.4) + 0.05]), tail: [0, topY(4.9, 0) + 0.02, 4.95], beacon: [0, topY(-0.6, 0) + 0.04, -0.6] },
    mist: [{ wing: [[1.5, LE(1.5)], [2.6, LE(2.6)], [4.7, LE(4.7)], [6.1, LE(6.1)], [6.1, TE(6.1)], [3.2, TE(3.2)], [1.5, TE(1.5)]], y: wingY(1.5), rise: -0.02, on: 'wing' }],
    gun: [-GUN.x, topY(GUN.z, GUN.x) + 0.01, GUN.z - 0.1],
    rails: [1, -1].map(s => ({ at: [s * 0.3, bottomY(1.6, 0.3) + 0.52, 1.58], bay: true, leave: [s * 0.3, bottomY(1.6, 0.3) - 0.75, 1.2] })), stores: ['long', 'long'],
  };
  out.paint = {
    bends: [1.45, 3.0, 5.2, TIP_X - 0.05].map(x => [x, wingY(x)]),          // (where its wing bends: a wing man's own shadow follows it, foe-shade.js)
    fus, NOSE_Z, TAIL_Z, WING: [[1.45, LE(1.45) - 0.35], [TIP_X, LE(TIP_X) - 1.6], [TIP_X, TE(TIP_X)], [3.2, TE(3.2)], [1.45, TE(1.45)]], wingFull: [...edge(GLOVE_LE, 0.9, JOIN[0], 6), ...edge(LE, JOIN[0] + 0.1, TIP_X, 16), ...edge(TE, 0.95, TIP_X, 14).reverse()],
    STAB: [[0.75, TAIL_LE(0.75)], [TAIL_TIP, TAIL_LE(TAIL_TIP)], [TAIL_TIP, TAIL_TE(TAIL_TIP)], [0.75, TAIL_TE(0.75)]], stabHinge: [[0.98, 4.25], [2.1, 5.7]], TAIL: null, soot: [[0, TAIL_Z + 0.2]],
    mark: { x: 3.55, z: 0.45, tx: 3.55, tz: 0.4 }, well: CAN.well(EYE[2] - 0.96, EYE[2] + 1.35, 0.03, 10), finish: 'smooth', radome: -6.45, tally: { from: -2.5, to: -1.2, at: z => [-0.44, topY(z, -0.44)] },
    zones: [
      // the whole front of the moon, from the body's edge to the tip, is bare metal, as wide as a hand; so are the two small ones behind
      { kind: 'titanium', on: 'both', from: [6.0, 6], pts: [...edge(GLOVE_LE, 0.95, JOIN[0], 8, -0.07), ...edge(LE, JOIN[0] + 0.1, TIP_X, 20, -0.07), ...edge(LE, JOIN[0] + 0.1, TIP_X, 20, 0.12).reverse(), ...edge(GLOVE_LE, 0.95, JOIN[0], 8, 0.12).reverse()] },
      { kind: 'titanium', on: 'both', from: [2.4, 8], pts: [...edge(TAIL_LE, 1.0, TAIL_TIP, 10, -0.06), ...edge(TAIL_LE, 1.0, TAIL_TIP, 10, 0.1).reverse()] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-0.8, 4.92], [-0.6, 4.78], [-0.4, 4.92], [-0.2, 4.78], [0, 4.92], [0.2, 4.78], [0.4, 4.92], [0.6, 4.78], [0.8, 4.92], [0.8, 5.9], [0.3, 5.9], [0.3, 8.2], [-0.3, 8.2], [-0.3, 5.9], [-0.8, 5.9]], from: [0, 5.1] },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.12, -6.5], [0.12, -6.5], [0.42, -5.4], [0.46, -4.8], [-0.46, -4.8], [-0.42, -5.4]] },
    ],
    vents: [[0.36, 3.6, 'top', 0.2], [-0.36, 3.6, 'top', 0.2]],
    more: [
      ...[FLAP, ELEVON].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[MID, LE(MID)], [MID, TE(MID)]], mirror: true },
      { pts: edge(GLOVE_TE, 1.35, JOIN[0], 8), mirror: true }, { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true },
      { pts: edge(x => lerp(LE(x), TE(x), 0.34), 2.7, 6.2, 10), mirror: true }, { pts: edge(x => lerp(LE(x), TE(x), 0.62), 2.6, 4.0, 5), mirror: true },
      ...[-2.4, -0.6, 2.9].map(z => ({ pts: [[-fus(z).w, z], [fus(z).w, z]] })), { pts: [[0.44, -5.8], [0.6, -5.1], [0.58, -4.3], [0.44, -4.3]], closed: true, mirror: true },
    ],
  };
  return out;
}
// the gun fires through a slit in the left shoulder, flush with it: pointed ahead, square behind
const gunport = () => K.surface([[-0.42, 0.002], [-0.28, 0.01], [-0.05, 0.014], [0.12, 0.014]].map(([dz, w]) => [-w, 0, w].map(d => [-GUN.x + d, topY(GUN.z + dz, GUN.x - d) + 0.007, GUN.z + dz])), K.DARK_UV, [0, 1, 0]);
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
