// Design C: two engines set apart with a flat deck between, slanted mouths from chin to shoulder, a lambda wing with a notch, fins leaning in over the pipes.
import { K, DEG, lerp, clamp, uvTop, uvBottom, top, bottom, ramp, smax, smin, track, barrel, bell, sheet, steps, mouths, over, flared, flange, endWall, wing, fin, finish } from './clay-kit.js';
const NOSE = -9.0, TAIL = 7.1, EX = 1.18, EY = -0.02, LIP = -3.35;
const FW = track([[NOSE, 0.015], [-8.4, 0.22], [-7.4, 0.48], [-6, 0.72], [-4.6, 0.9], [-3.1, 1.04], [-1.6, 1.24], [0, 1.42], [3, 1.4], [TAIL, 1.1]]);          // the nose's own edge
const YC = track([[NOSE, -0.12], [-7, -0.02], [-4, 0.1], [0, 0.14], [4, 0.1], [TAIL, 0.02]]);
const UP = track([[NOSE, 0.01], [-8.3, 0.17], [-7, 0.38], [-5.6, 0.54], [-4, 0.62], [-1.5, 0.64], [1.5, 0.52], [4.5, 0.3], [TAIL, 0.16]]);
const DN = track([[NOSE, 0.01], [-8.3, 0.18], [-7, 0.36], [-5, 0.52], [-3, 0.6], [0, 0.56], [4, 0.36], [TAIL, 0.16]]);
// the trunks: square behind the mouth, round over the engine
const M = { x: 1.2, y: -0.06, rx: 0.54, ry: 0.58, p: 3.4 };
const CX = track([[LIP, M.x], [LIP + 2, M.x], [1, 1.2], [3, EX], [TAIL, EX]]), CY = track([[LIP, M.y], [1.5, -0.06], [4, -0.04], [TAIL, EY]]);
const RX = track([[LIP, 0.54], [LIP + 2, 0.54], [1, 0.62], [4.5, 0.69], [6, 0.68], [TAIL, 0.64]]);
const RY = track([[LIP, 0.58], [LIP + 2, 0.58], [1, 0.64], [4.5, 0.69], [6, 0.68], [TAIL, 0.64]]);
const P = track([[LIP, 3.4], [LIP + 2, 3.4], [1, 3], [4, 2.2], [TAIL, 2]]);
const Y = -0.06, WING = [[1.3, -0.6, 7.0, Y, 0.02], [1.62, -1.38, 6.75, Y, 0.024], [1.9, -1.06, 6.4, Y, 0.027], [2.1, -0.82, 6.0, Y, 0.03], [2.2, -0.7, 5.75, Y, 0.031], [3.3, 0.64, 3.75, Y - 0.02, 0.042], [3.38, 0.74, 3.72, Y - 0.02, 0.043], [4.4, 1.98, 4.35, Y - 0.04, 0.044], [5.2, 2.96, 4.84, Y - 0.055, 0.044], [5.5, 3.65, 5.02, Y - 0.06, 0.038]];
const wingAt = wing(WING, 1).at, trunkW = z => Math.max(FW(z), CX(z) + RX(z)), wide = flange(wingAt, trunkW, 0.75, 2.6, 5.4), fl = z => Math.max(0, smin((wide(z) - trunkW(z)) / RX(z), 0.45, 0.3));
const fus = z => ({ w: z < LIP ? trunkW(z) : wide(z), yc: YC(z) }), kk = z => 0.03 + 0.34 * ramp(LIP, LIP + 2.4, z);
const onto = (z, x, y, up) => { const o = over(wingAt, z, x), h = Math.abs(x) / fus(z).w; if (!o || h < 0.6) return y; const q = wingAt(Math.abs(x)).le[1], e = q + up * (o.y - q), k = 0.01 + 0.3 * ramp(1, 0.86, h) * ramp(-0.8, 0.6, z); return up > 0 ? smax(y, e, k) : smin(y, e, k); };
const xh = (z, x) => Math.min(1, Math.abs(x) / FW(z)), out = (z, x) => 3 * Math.max(0, Math.abs(x) - FW(z)), side = (z, x) => RY(z) * flared((Math.abs(x) - CX(z)) / RX(z), P(z), fl(z)), mid = (z, x) => lerp(YC(z), CY(z), ramp(0.6, 1.0, Math.abs(x)));
const deckT = (z, x) => YC(z) + UP(z) * Math.pow(1 - xh(z, x) ** 2, lerp(0.75, 1.05, ramp(-7, -3, z))) - out(z, x), deckB = (z, x) => YC(z) - DN(z) * Math.pow(1 - xh(z, x) ** 2.4, 0.6) + out(z, x);
const fore = { noseZ: NOSE, fus: z => ({ w: FW(z), yc: YC(z) }), topY: deckT, bottomY: deckB };
export const body = { fus, noseZ: NOSE, tailZ: TAIL, topY: (z, x) => (z < LIP - 0.6 ? deckT(z, x) : onto(z, x, Math.max(mid(z, x), smax(deckT(z, x), CY(z) + side(z, x), kk(z))), 1)), bottomY: (z, x) => (z < LIP - 0.6 ? deckB(z, x) : onto(z, x, Math.min(mid(z, x), smin(deckB(z, x), CY(z) - side(z, x), kk(z))), -1)) };
export function build() {
  const skin = [], dark = [], noz = [], bores = [];
  mouths({ fore, aft: body, M, lip: LIP, rake: [0.8, 0.85], from: [0.75, 0.45], skin, dark, tail: TAIL, cols: 121 });
  skin.push(...endWall(body, { xs: [EX, -EX], y: EY, r: 0.56 }, 121));
  // the deck runs on between the pipes to a flat point
  for (const s of [1, -1]) skin.push(...wing([[0, 3, 8.7, 0.03, 0.045], [0.12, 3, 8.55, 0.03, 0.045], [0.52, 3, 7.5, 0.03, 0.055]], s).geo);
  for (const s of [1, -1]) {
    skin.push(...wing(WING, s).geo);
    const f = fin([1.6, 0.4], -17 * DEG, [[-0.15, 3.3, 7.3, 0.036], [0.3, 4.05, 7.45, 0.04], [1.3, 5.45, 7.85, 0.04], [2.25, 6.8, 8.2, 0.038], [2.5, 7.35, 8.25, 0.034]], s);
    skin.push(...f.geo, ...K.fillet({ body, at: f.at, normal: f.normal, from: -0.15, r: 0.2, out: 0.24, uvUp: top, uvDown: top }));
    const n = K.nozzle({ x: s * EX, y: EY, start: 6.8, exit: 8.35, r0: 0.61, r1: 0.45, pipeEnd: 5.9, tail: TAIL, petals: 16 });
    noz.push(...n.shell); bores.push(n.bore); dark.push(...n.dark);
  }
  const hood = K.hood({ topY: body.topY, z0: -7.1, z1: -1.7, crown: [-4.95, 1.2], wide: [-5.3, 0.47], end: [-3.7, 1.06, 0.38], lean: 25, bend: 0.7, blunt: 0.62, tail: 0.3 });
  return finish({ skin, dark, noz, bores, hood, bowZ: -5.9 });
}
