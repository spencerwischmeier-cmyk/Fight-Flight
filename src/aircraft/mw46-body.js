// The MW-46 Moonwort's body: a falcon's: short, deep-chested, one edge that runs from the beak into the crescent of the wing. The mouth is a smile under the chest.
import * as K from '../airframe-kit.js';
import { bell, endWall, flow, lune, mouth, over, point, prow, ramp, roof, sheet, spread, track } from './blend.js';

const { lerp, clamp } = K;
export const NOSE_Z = -7.3, TAIL_Z = 5.0, LIP = -3.0, ENGINE = { x: 0, y: 0.0 }, WY = 0.1;
const lines = {
  w: track([[NOSE_Z, 0.02], [-6.95, 0.2], [-6.2, 0.43], [-5.0, 0.68], [-4.0, 0.86], [-3.0, 1.1], [-2.0, 1.34], [-0.8, 1.46], [1, 1.42], [2.6, 1.22], [4, 0.96], [TAIL_Z, 0.77]]),
  yc: track([[NOSE_Z, -0.2], [-6.5, -0.14], [-5, -0.03], [-3, 0.07], [-1, WY], [3, WY], [TAIL_Z, 0.04]]),
  deck: track([[NOSE_Z, 0.018], [-6.9, 0.14], [-6.0, 0.32], [-4.6, 0.48], [-3, 0.6], [-1, 0.68], [1.5, 0.62], [3.5, 0.57], [TAIL_Z, 0.6]]),
  keel: track([[NOSE_Z, 0.018], [-6.9, 0.15], [-6.0, 0.3], [-4.6, 0.42], [-3.4, 0.5], [-2, 0.46], [0, 0.4]]),
  trunk: track([[LIP - 0.8, 0.86], [-2.2, 0.98], [-0.6, 1.0], [1.4, 0.92], [3.4, 0.8], [TAIL_Z, 0.67]]),
};
const sharp = z => lerp(1.0, 0.75, ramp(-5, -1.5, z)) - 0.25 * ramp(2, 4.6, z);
const top = (o, x, z, h) => o.yc + lune(h, o.deck, lerp(1.7, 2.2, ramp(-4, 0, z)), sharp(z));
const keel = (o, x, z, h) => o.yc - lune(h, o.keel, 2.0, 0.85) - 0.07 * bell((z + 2.7) / 1.3) * bell(x / 0.7);
const trunk = (o, x, z, h) => o.yc - lune(h, o.trunk, lerp(2.6, 2.2, ramp(1, 4.6, z)), lerp(0.62, 0.5, ramp(1, 4.6, z)));
export const BODY = flow({ lines, noseZ: NOSE_Z, tailZ: TAIL_Z, top, bottom: (o, x, z, h) => (z < LIP + 0.3 ? keel(o, x, z, h) : trunk(o, x, z, h)) });
export const FORE = { ...BODY, bottomY: (z, x) => { const o = BODY.at(z); return keel(o, x, z, Math.min(1, Math.abs(x) / o.w)); } }, AFT = { ...BODY, bottomY: (z, x) => { const o = BODY.at(z); return trunk(o, x, z, Math.min(1, Math.abs(x) / o.w)); } };
export const { fus, topY, bottomY } = BODY;
// the trunk begins inside the keel at its two corners and comes out from under it: so the mouth is a smile that ends in two points
const SMILE = { ...AFT, bottomY: (z, x) => { const o = BODY.at(z), h = Math.min(1, Math.abs(x) / o.w), k = 1 - ramp(LIP + 0.2, LIP + 2.6, z), y = AFT.bottomY(z, x); return k ? lerp(y, FORE.bottomY(z, x) + 0.012 - (o.trunk - o.keel) * 1.02 * Math.pow(Math.max(0, 1 - Math.pow(h / 0.86, 2.4)), 0.8), k) : y; } };

export function* shell({ far = false, plain = false, uvTop, uvBottom, pipes }) {
  const cols = far ? 9 : plain ? 23 : 33, skin = [], dark = [];
  if (far) return { skin: [sheet({ body: BODY, side: 1, zs: spread(NOSE_Z, TAIL_Z, 12), cols, uv: uvTop }), sheet({ body: AFT, side: -1, zs: spread(NOSE_Z, TAIL_Z, 12), cols, uv: uvBottom }), ...endWall({ body: BODY, n: 9 })], dark };
  skin.push(sheet({ body: BODY, side: 1, zs: spread(NOSE_Z, TAIL_Z, plain ? 26 : 44, 1.12), cols, uv: uvTop })); yield;
  skin.push(sheet({ body: FORE, side: -1, zs: spread(NOSE_Z, LIP + 1.0, plain ? 13 : 24, 1.1), cols, uv: uvBottom })); yield;
  const d = [0, 0.05, 0.25, 0.6, 1.0, 1.6, 2.2, 2.9, ...spread(3.6, TAIL_Z - LIP, plain ? 6 : 12)], trunks = sheet({ body: SMILE, side: -1, zs: d.map(q => LIP + q), cols: plain ? 25 : 37, uv: uvBottom, back: (x, y, r) => (1 - ramp(0.1, 4, d[r])) * (0.55 * (x / 1.0) ** 2 + 0.1) });
  skin.push(trunks); yield;
  const m = mouth({ edge: trunks.userData.rows[0], inner: FORE.bottomY, uv: uvBottom, plain, reach: 2.4 }); skin.push(...m.skin); dark.push(...m.dark, roof({ body: FORE, from: LIP + 0.95, to: LIP + 3.1, plain })); yield;
  if (!plain) dark.push(prow({ fore: FORE, aft: AFT, half: 0.64, z0: -0.6, z1: 0.4 }));
  skin.push(...endWall({ body: AFT, pipes }));
  skin.push(point(BODY, uvTop));
  return { skin, dark };
}
// ---- the crescent: front and rear edge as lines over x, open. It turns about PIVOT: its root is a round shoulder (RADIUS about the pivot) that slides under the glove, so that open or shut nothing gapes.
export const PIVOT = [1.6, WY, -0.55], RADIUS = 1.25, FOLD = 47 * K.DEG, TIP_X = 6.72, ROOT_X = 0.95, JOIN = [PIVOT[0] + Math.cos(-48 * K.DEG) * RADIUS, PIVOT[2] + Math.sin(-48 * K.DEG) * RADIUS];
export const wingY = x => WY + 0.1 * bell((Math.max(x, 1.5) - 2.6) / 2.6) - 0.4 * ramp(3.0, 7.4, x) ** 1.3;          // (up to the elbow, then down: a gull's)
const fore = over([JOIN, [3.6, -1.1], [4.7, -0.28], [5.6, 0.85], [6.2, 2.1], [6.55, 3.3], [TIP_X, 4.35]]), aft = over([[ROOT_X, 1.75], [1.5, 1.62], [2.3, 1.5], [3.2, 1.54], [4.0, 1.8], [4.75, 2.32], [5.45, 3.02], [6.1, 3.76], [TIP_X, 4.42]]);
export const LE = x => (x < JOIN[0] ? PIVOT[2] - Math.sqrt(Math.max(0, RADIUS ** 2 - (x - PIVOT[0]) ** 2)) : fore(x)), TE = aft;
export const wingAt = sign => x => { const st = { le: [sign * x, wingY(x), LE(x)], te: [sign * x, wingY(x), Math.max(LE(x) + 0.05, TE(x))], s: x }; st.t = Math.max(0.028, Math.min(0.215, K.chordOf(st) * lerp(0.07, 0.05, clamp((x - 2) / 4, 0, 1)))); return st; };
// the glove: fixed, grown out of the body's edge, its front the crescent's own line carried on inward
export const GLOVE_LE = over([[0.8, -3.95], [1.0, -3.3], [1.3, -2.62], [1.75, -2.02], JOIN]), GLOVE_TE = x => lerp(1.3, -0.72, ramp(1.2, 2.55, x));
export const gloveAt = sign => x => { const z = GLOVE_LE(x), st = { le: [sign * x, wingY(x), z], te: [sign * x, wingY(x), Math.max(z + 0.35, GLOVE_TE(x))], s: x }; st.t = lerp(0.36, 0.229, clamp((x - 0.8) / 1.6, 0, 1)); return st; };
// ---- the tail: two small crescents either side of the pipe, the wing's own line once more, turned up a little; they close in with the wings
export const TAIL_TIP = 2.42, LIFT = 24 * K.DEG, TAIL_PIVOT = [0.98, 0.06, 4.25], tailY = x => 0.05 + (x - 0.95) * Math.tan(LIFT);
export const TAIL_LE = over([[0.6, 2.95], [1.1, 3.55], [1.65, 4.35], [2.1, 5.35], [TAIL_TIP, 6.5]]), TAIL_TE = over([[0.6, 5.0], [0.98, 5.22], [1.4, 5.48], [1.9, 5.95], [TAIL_TIP, 6.58]]);
export const tailAt = sign => x => { const st = { le: [sign * x, tailY(x), TAIL_LE(x)], te: [sign * x, tailY(x), Math.max(TAIL_LE(x) + 0.05, TAIL_TE(x))], s: x }; st.t = Math.max(0.026, K.chordOf(st) * 0.05); return st; };
export const tailNormal = sign => [-sign * Math.sin(LIFT), Math.cos(LIFT), 0];
