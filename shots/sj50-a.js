// Design A: two engines close together, a chined nose that swells into the shoulders, cranked arrow wing, two canted fins, a W behind.
import { K, DEG, lerp, clamp, uvTop, top, bottom, ramp, smax, smin, track, barrel, bell, sheet, steps, over, endWall, wing, fin, finish } from './clay-kit.js';
const NOSE = -9.1, TAIL = 7.35, EX = 0.66, EY = 0.02, LIP = -3.7;
const W = track([[NOSE, 0.015], [-8.6, 0.2], [-7.6, 0.45], [-6.2, 0.68], [-4.8, 0.9], [-3.6, 1.16], [-2.2, 1.5], [-0.5, 1.72], [2, 1.78], [4.5, 1.72], [6.2, 1.56], [TAIL, 1.36]]);
const YC = track([[NOSE, -0.14], [-7, -0.04], [-4, 0.08], [0, 0.14], [4, 0.12], [TAIL, 0.06]]);
const DECK = track([[NOSE, 0.01], [-8.4, 0.17], [-7, 0.38], [-5.6, 0.5], [-4, 0.55], [-1, 0.6], [3, 0.5], [6, 0.3], [TAIL, 0.12]]);
const SPINE = track([[-5.5, 0], [-3.6, 0.2], [-2, 0.26], [1, 0.16], [4.5, 0.02], [TAIL, 0]]);
const BR = track([[-3, 0.2], [-1, 0.42], [1.5, 0.58], [4, 0.66], [6, 0.665], [TAIL, 0.63]]);          // the barrels over the engines
const HF = track([[NOSE, 0.01], [-8.4, 0.18], [-7, 0.37], [-5, 0.52], [-3, 0.6], [0, 0.6]]);             // the forebody's depth under the edge
const HA = track([[LIP - 0.5, 0.86], [-2, 0.94], [0.5, 0.94], [3, 0.84], [5.5, 0.7], [TAIL, 0.5]]);
const CW = track([[LIP - 0.5, 0.42], [0, 0.55], [4, 0.6], [TAIL, 0.5]]);                                 // how far the trunk's side leans in
const fus = z => ({ w: W(z), yc: YC(z) });
const WY = 0.13, WING = [[1.0, -3.5, 6.0, WY, 0.022], [1.5, -2.2, 5.9, WY, 0.026], [2.2, -0.39, 5.7, WY, 0.03], [2.72, 0.95, 5.58, WY, 0.034], [2.85, 1.12, 5.7, WY, 0.036], [3.75, 2.14, 6.72, WY - 0.015, 0.038], [3.85, 2.25, 6.7, WY - 0.018, 0.038], [5.2, 3.79, 5.24, WY - 0.04, 0.042], [5.45, 4.5, 4.97, WY - 0.043, 0.042], [5.56, 4.8, 4.86, WY - 0.045, 0.04]];
const wingAt = wing(WING, 1).at;
const topY = (z, x) => {
  const w = W(z), xh = Math.min(1, Math.abs(x) / w), base = YC(z) + DECK(z) * Math.pow(1 - xh ** 2, lerp(0.8, 1.8, ramp(-7, -1.5, z))) + SPINE(z) * bell(x / 0.62);
  const o = xh > 0.35 && over(wingAt, z, x), blend = o ? smax(base, o.y, 0.01 + 0.4 * ramp(1, 0.72, xh) * ramp(0, 0.12, o.c) * ramp(0, 0.08, 1 - o.c)) : base;
  return z < -3 ? blend : smax(blend, EY + BR(z) * barrel((Math.abs(x) - EX) / BR(z)) - 0.35 * (1 - ramp(-3, 1, z)), 0.22);
};
const fore = { fus, topY, bottomY: (z, x) => { const w = W(z) * lerp(1, 0.7, ramp(-6.4, LIP, z)), xh = Math.min(1, Math.abs(x) / w); return YC(z) - HF(z) * Math.pow(1 - xh ** 2.2, 0.62); } };
export const aft = { fus, topY, tailZ: TAIL, noseZ: NOSE, bottomY: (z, x) => {
  const t = (W(z) - Math.abs(x)) / CW(z), base = YC(z) - HA(z) * Math.min(1, smin(t, 1, 0.5));
  return z < 1 ? base : smin(base, EY - BR(z) * barrel((Math.abs(x) - EX) / BR(z)) + 0.25 * (1 - ramp(1, 5, z)), 0.18);
} };
export function build() {
  const skin = [], dark = [], noz = [], bores = [];
  skin.push(K.surface(sheet(aft, 1, steps(NOSE, TAIL, 90, 1.15), 61), top, [0, 1, 0]));
  skin.push(K.surface(sheet(fore, -1, steps(NOSE, LIP + 0.9, 44, 1.2), 41), bottom, [0, -1, 0]));
  dark.push(K.surface(sheet(fore, -1, steps(LIP + 0.85, LIP + 3, 6), 41), bottom, [0, -1, 0]));
  // the trunks: their front edge raked, its top corner first
  const rake = (x, y) => 0.95 * (YC(LIP) - y), rows = [0, 0.03, 0.12, 0.4, 0.9, 1.5, 2.2, 3, ...steps(3.7, TAIL - LIP, 34)], slant = d => 1 - ramp(0.2, 5, d);
  const S = sheet(aft, -1, rows.map(d => LIP + d), 81, (x, y, r) => slant(rows[r]) * rake(x, y));
  skin.push(K.surface(S, bottom, [0, -1, 0]));
  const inn = (row, g, dz) => row.map(([x, y, z]) => [x * (1 - g / 1.3), y + g, z + dz]);
  skin.push(K.surface([S[0], inn(S[0], 0.025, -0.015), inn(S[0], 0.05, 0.02), inn(S[0], 0.06, 0.3)], bottom, [0, 1, 0]));
  dark.push(K.surface([inn(S[0], 0.06, 0.3), inn(S[0], 0.1, 1), inn(S[0], 0.16, 2.4)], bottom, [0, 1, 0]));
  dark.push(K.surface([inn(S[0], 0.1, 1.9), S[0].map(([x, , z]) => [x * 0.9, YC(LIP) + 0.05, z + 1.9])], bottom, [0, 0, -1]));
  skin.push(...endWall(aft, { xs: [EX, -EX], y: EY, r: 0.55 }));
  for (const s of [1, -1]) {
    const y = WY;
    skin.push(...wing(WING, s).geo);
    // the shelf each side of the pipes that the fin stands on: its point is the W's middle stroke
    skin.push(...wing([[0.9, 3.4, 7.7, y - 0.03, 0.05], [1.3, 3.5, 8.0, y - 0.03, 0.05], [1.7, 3.6, 8.3, y - 0.03, 0.045], [1.82, 3.7, 8.15, y - 0.028, 0.045], [2.3, 4.0, 6.85, y - 0.015, 0.042], [2.78, 4.4, 5.6, y, 0.04]], s).geo);
    const f = fin([1.42, 0.14], 24 * DEG, [[-0.1, 2.75, 7.0, 0.034], [0.25, 3.35, 7.05, 0.04], [1.3, 4.8, 7.2, 0.04], [2.36, 6.26, 7.38, 0.038], [2.56, 6.8, 7.4, 0.034]], s);
    skin.push(...f.geo);
    const n = K.nozzle({ x: s * EX, y: EY, start: 7.05, exit: 8.55, r0: 0.6, r1: 0.45, pipeEnd: 6.2, tail: TAIL, petals: 16 });
    noz.push(...n.shell); bores.push(n.bore); dark.push(...n.dark);
  }
  const hood = K.hood({ topY, z0: -7.35, z1: -1.7, crown: [-5.1, 1.12], wide: [-5.4, 0.47], end: [-3.7, 0.96, 0.37], lean: 25, bend: 0.7, blunt: 0.62, tail: 0.3 });
  return finish({ skin, dark, noz, bores, hood, bowZ: -6.1 });
}
