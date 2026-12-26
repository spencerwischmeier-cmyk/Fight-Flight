// Design B: one big engine, a needle with a waist, half-round side intakes with a cone in each, a thin diamond wing far back, one tall fin, two ventral fins.
import { K, THREE, DEG, lerp, clamp, uvTop, uvBottom, top, bottom, ramp, smax, smin, track, barrel, bell, sheet, steps, mouths, over, flared, flange, endWall, wing, fin, finish } from './clay-kit.js';
const NOSE = -9.2, TAIL = 7.0, EY = 0.05, LIP = -3.5;
// the middle tube: half-width, height over and depth under its own line
const TW = track([[NOSE, 0.015], [-8.8, 0.19], [-7.6, 0.4], [-6, 0.58], [-4, 0.68], [-1.5, 0.72], [1, 0.74], [4, 0.84], [6, 0.86], [TAIL, 0.82]]);
const TU = track([[NOSE, 0.015], [-8.8, 0.18], [-7.6, 0.36], [-6, 0.52], [-4, 0.66], [-1.5, 0.78], [1, 0.8], [4, 0.84], [6, 0.85], [TAIL, 0.81]]);
const TD = track([[NOSE, 0.015], [-8.8, 0.17], [-7.6, 0.34], [-6, 0.5], [-4, 0.62], [-1.5, 0.72], [1, 0.74], [4, 0.8], [6, 0.84], [TAIL, 0.81]]);
const TY = track([[NOSE, -0.12], [-7.5, -0.04], [-4, 0.02], [0, 0.05], [TAIL, EY]]);
// the trunk each side: it starts inside the mouth's ring, fills it, and draws in to a waist before the engine swells
const M = { x: 0.8, y: 0.02, rx: 0.5, ry: 0.62, p: 2.3 };
const RX = track([[LIP, 0.5], [-1.4, 0.5], [0.6, 0.42], [2.4, 0.3], [4.5, 0.18], [TAIL, 0.1]]);
const RY = track([[LIP, 0.62], [-1.4, 0.62], [0.6, 0.58], [2.4, 0.44], [4.5, 0.28], [TAIL, 0.1]]);
const CX = track([[LIP, M.x], [-1.4, M.x], [0.4, 0.82], [2, 0.8], [4.5, 0.72], [TAIL, 0.6]]);
// the strake: a thin edge that carries the wing's line forward along the trunk
const SPINE = track([[-4.6, 0], [-3.2, 0.2], [-1, 0.26], [2, 0.2], [5, 0.1], [TAIL, 0.02]]);
const Y = 0.02, WING = [[0.6, -1.2, 6.7, Y, 0.022], [1.15, -2.1, 6.6, Y, 0.022], [1.65, -0.35, 6.35, Y, 0.03], [1.78, 0.05, 6.28, Y, 0.033], [1.95, 0.3, 6.2, Y, 0.035], [3.4, 1.95, 5.6, Y - 0.04, 0.038], [5.1, 3.87, 4.88, Y - 0.08, 0.042], [5.38, 4.5, 4.76, Y - 0.085, 0.04]];
const wingAt = wing(WING, 1).at, trunkW = z => Math.max(TW(z), CX(z) + RX(z)), wide = flange(wingAt, trunkW, 0.65, 3.6, 6.2), fl = z => Math.max(0, smin((wide(z) - trunkW(z)) / RX(z), 0.45, 0.3));
const fus = z => ({ w: z < LIP ? trunkW(z) : wide(z), yc: TY(z) }), kk = z => 0.03 + 0.27 * ramp(LIP, LIP + 2, z);
const tubeT = (z, x) => TY(z) + TU(z) * barrel(x / TW(z)) + SPINE(z) * bell(x / 0.4), tubeB = (z, x) => TY(z) - TD(z) * barrel(x / TW(z)), side = (z, x) => RY(z) * flared((Math.abs(x) - CX(z)) / RX(z), 2.3, fl(z)), my = (z, x) => lerp(TY(z), M.y, ramp(0.5, 0.8, Math.abs(x)));
// (the wing's skin over the body, and the soft join up to it)
const onto = (z, x, y, up) => { const o = over(wingAt, z, x), h = Math.abs(x) / fus(z).w; if (!o || h < 0.5) return y; const e = Y + up * (o.y - wingAt(Math.abs(x)).le[1]) + (wingAt(Math.abs(x)).le[1] - Y), k = 0.01 + 0.26 * ramp(1, 0.8, h) * ramp(-1, 1, z); return up > 0 ? smax(y, e, k) : smin(y, e, k); };
const fore = { noseZ: NOSE, fus: z => ({ w: TW(z), yc: TY(z) }), topY: tubeT, bottomY: tubeB };
export const body = { fus, noseZ: NOSE, tailZ: TAIL, topY: (z, x) => (z < LIP - 0.3 ? tubeT(z, x) : onto(z, x, Math.max(my(z, x), smax(tubeT(z, x), M.y + side(z, x), kk(z))), 1)), bottomY: (z, x) => (z < LIP - 0.3 ? tubeB(z, x) : onto(z, x, Math.min(my(z, x), smin(tubeB(z, x), M.y - side(z, x), kk(z))), -1)) };
export function build() {
  const skin = [], dark = [], noz = [], bores = [];
  mouths({ fore, aft: body, M, lip: LIP, rake: [0.95, 0.35], from: [0.7, 0.3], skin, dark, tail: TAIL });
  skin.push(...endWall(body, { xs: [0], y: EY, r: 0.74 }));
  for (const s of [1, -1]) {
    skin.push(K.pod({ x: s * 0.62, y: M.y, rx: 0.36, ry: 0.4, n: 18, uvTop, uvBottom, stations: [[LIP - 0.75, 0.02], [LIP - 0.35, 0.42], [LIP + 0.05, 0.78], [LIP + 0.4, 0.92], [LIP + 1, 0.8], [LIP + 1.6, 0.3]] }));
    const y = Y; skin.push(...wing(WING, s).geo);
    skin.push(...wing([[0.6, 3.4, 7.6, y, 0.034], [1.02, 3.5, 7.95, y, 0.032], [1.08, 3.6, 7.86, y, 0.032], [1.8, 4.3, 6.1, y, 0.03]], s).geo);
    skin.push(...fin([0.62, -0.45], (180 - 32) * DEG, [[-0.1, 4.3, 6.9, 0.04], [0.3, 4.85, 7.0, 0.04], [1.0, 5.85, 7.15, 0.04], [1.12, 6.15, 7.15, 0.036]], s).geo);
  }
  const f = fin([0, 0.7], 0, [[-0.1, 1.4, 7.3, 0.028], [0.12, 2.6, 7.36, 0.032], [0.4, 3.35, 7.45, 0.036], [1.4, 4.95, 7.75, 0.038], [2.4, 6.5, 8.08, 0.036], [2.6, 7.05, 8.12, 0.034]], 1);
  skin.push(...f.geo, ...K.fillet({ body, at: f.at, normal: f.normal, from: -0.1, r: 0.22, out: 0.3, uvUp: top, uvDown: top }));
  const n = K.nozzle({ x: 0, y: EY, start: 6.7, exit: 8.55, r0: 0.79, r1: 0.6, pipeEnd: 5.8, tail: TAIL, petals: 20, n: 34 });
  noz.push(...n.shell); bores.push(n.bore); dark.push(...n.dark);
  const hood = K.hood({ topY: body.topY, z0: -7.3, z1: -2.3, crown: [-5.2, 1.06], wide: [-5.5, 0.43], end: [-4.0, 0.95, 0.35], lean: 25, bend: 0.65, blunt: 0.6, tail: 0.28 });
  return finish({ skin, dark, noz, bores, hood, bowZ: -6.15 });
}
