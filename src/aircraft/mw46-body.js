// The MW-46 Moonwort's body: a falcon's: short, deep-chested, one edge that runs from the beak into the crescent of the wing. The mouth is a smile under the chest.
import * as K from '../airframe-kit.js';
import { barrel, bell, curve, endWall, flow, lune, mouth, ramp, sheet, smax, smin, spread, track } from './blend.js';

const { lerp, clamp } = K;
export const NOSE_Z = -7.3, TAIL_Z = 5.0, LIP = -3.0, ENGINE = { x: 0, y: 0.0 }, WY = 0.1;
const lines = {
  w: track([[NOSE_Z, 0.02], [-6.95, 0.2], [-6.2, 0.43], [-5.0, 0.68], [-4.0, 0.86], [-3.0, 1.1], [-2.0, 1.34], [-0.8, 1.46], [1, 1.42], [2.6, 1.22], [4, 0.96], [TAIL_Z, 0.76]]),
  yc: track([[NOSE_Z, -0.2], [-6.5, -0.14], [-5, -0.03], [-3, 0.07], [-1, WY], [3, WY], [TAIL_Z, 0.04]]),
  deck: track([[NOSE_Z, 0.018], [-6.9, 0.14], [-6.0, 0.32], [-4.6, 0.48], [-3, 0.6], [-1, 0.68], [1.5, 0.62], [3.5, 0.53], [TAIL_Z, 0.5]]),
  keel: track([[NOSE_Z, 0.018], [-6.9, 0.15], [-6.0, 0.3], [-4.6, 0.42], [-3.4, 0.5], [-2, 0.46], [0, 0.4]]),
  trunk: track([[LIP - 0.8, 0.86], [-2.2, 0.98], [-0.6, 1.0], [1.4, 0.92], [3.4, 0.76], [TAIL_Z, 0.6]]),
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
  const m = mouth({ edge: trunks.userData.rows[0], inner: FORE.bottomY, uv: uvBottom, plain, reach: 2.4 }); skin.push(...m.skin); dark.push(...m.dark); yield;
  skin.push(...endWall({ body: AFT, pipes }));
  return { skin, dark };
}
// ---- the crescent. Two curves of [out, height, back], the wing's front and rear edge, from inside the body to the point where they meet. It turns about PIVOT: its root is a round
// shoulder (RADIUS about the pivot) that slides under the glove, so that open or shut nothing gapes.
const DROP = x => WY + 0.1 * bell((x - 2.6) / 2.6) - 0.36 * ramp(3.0, 7.2, x) ** 1.3;          // (up to the elbow, then down: a gull's)
export const PIVOT = [1.6, WY, -0.55], RADIUS = 1.25, FOLD = 47 * K.DEG;
const round = a => [PIVOT[0] + Math.cos(a * K.DEG) * RADIUS, PIVOT[2] + Math.sin(a * K.DEG) * RADIUS];
const lay = c => t => { const [x, z] = c(t); return [x, DROP(Math.max(x, 1.5)), z]; };
const fore = curve([round(-48), [3.6, -1.12], [4.7, -0.3], [5.6, 0.82], [6.2, 2.15], [6.5, 3.5], [6.6, 4.75]]), T0 = 0.16;
export const FRONT = lay(t => (t < T0 ? round(lerp(-118, -48, t / T0)) : fore((t - T0) / (1 - T0))));
export const REAR = lay(curve([[0.95, 1.7], [1.45, 1.62], [2.3, 1.5], [3.2, 1.55], [4.0, 1.82], [4.75, 2.36], [5.45, 3.12], [6.05, 3.98], [6.6, 4.8]]));
export const wingAt = sign => t => { const a = FRONT(t), b = REAR(t), st = { le: [sign * a[0], a[1], a[2]], te: [sign * b[0], b[1], b[2]], s: t }; st.t = Math.max(0.03, K.chordOf(st) * lerp(0.07, 0.042, t)); return st; };
// the glove: fixed, grown out of the body's edge, its front the crescent's own line carried on inward
const gloveLE = curve([[0.85, -3.75], [1.25, -2.75], [1.75, -2.02], round(-48)]), gloveTE = x => lerp(1.3, -0.75, ramp(1.2, 2.5, x));
export const gloveAt = sign => t => { const [x, z] = gloveLE(t), st = { le: [sign * x, DROP(Math.max(x, 1.5)), z], te: [sign * x, DROP(Math.max(x, 1.5)), Math.max(z + 0.35, gloveTE(x))], s: t }; st.t = lerp(0.36, 0.235, t); return st; };
// ---- the tail: two small crescents either side of the pipe, the wing's own line once more; they close in with the wings
export const TAIL_PIVOT = [0.95, 0.05, 4.2];
const tle = curve([[0.6, 2.9], [1.15, 3.55], [1.7, 4.4], [2.1, 5.45], [2.3, 6.75]]), tte = curve([[0.6, 5.0], [0.98, 5.22], [1.4, 5.48], [1.85, 5.98], [2.3, 6.8]]);
export const tailAt = sign => t => { const a = tle(t), b = tte(t), y = x => 0.05 + 0.13 * (x - 0.95), st = { le: [sign * a[0], y(a[0]), a[1]], te: [sign * b[0], y(b[0]), b[1]], s: t }; st.t = Math.max(0.028, K.chordOf(st) * 0.05); return st; };
