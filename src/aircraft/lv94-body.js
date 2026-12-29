// The LV-94 Levanter's body: a chisel. The bow is a straight edge as wide as a man is tall; from it two flanks run back as if drawn with a ruler, and under it the flat belly is the ramp that
// presses the air into one broad mouth with a chevron for a lip, split by a keel.
import * as K from '../airframe-kit.js';
import { barrel, bell, endWall, flow, lune, mouth, prow, ramp, roof, sheet, smax, spread, track } from './blend.js';

const { lerp, clamp } = K;
export const NOSE_Z = -9.7, TAIL_Z = 7.3, LIP = -2.7, ENGINE = { x: 0.86, y: 0.0 }, WY = 0.05, ROCKET = { y: 0.4, r: 0.25 };
const lines = {
  w: track([[NOSE_Z, 0.45], [-9.55, 0.53], [-9.2, 0.575], [-7, 0.76], [-5, 0.93], [-3.4, 1.1], [-2, 1.3], [-0.5, 1.5], [2, 1.62], [5, 1.62], [TAIL_Z, 1.54]], 0.25),
  yc: track([[NOSE_Z, -0.24], [-8, -0.19], [-5.5, -0.07], [-3, 0.02], [0, WY], [TAIL_Z, WY]]),
  deck: track([[NOSE_Z, 0.004], [-9.3, 0.05], [-8.4, 0.15], [-7, 0.3], [-5.4, 0.46], [-3.4, 0.58], [-1, 0.64], [2, 0.64], [5, 0.59], [TAIL_Z, 0.555]]),
  flat: track([[NOSE_Z, 2.6], [-6, 2.4], [-3, 2.2], [0, 2.6], [4, 4], [TAIL_Z, 5]]),
  spine: track([[-4.5, 0], [-3, 0.1], [-1, 0.16], [2, 0.12], [4, 0.04], [5, 0]]),
  keel: track([[NOSE_Z, 0.004], [-9.3, 0.04], [-8, 0.12], [-6, 0.24], [-4, 0.37], [LIP, 0.42], [0, 0.4]]),
  trunk: track([[LIP - 0.8, 0.94], [-1.6, 0.98], [0.5, 0.97], [3, 0.86], [5.4, 0.74], [TAIL_Z, 0.665]]),
};
const top = (o, x, z, h) => o.yc + lune(h, o.deck, o.flat, lerp(0.95, 0.62, ramp(-1, 6.5, z))) ;
// (the rocket lies in the back: its barrel comes out of the spine and ends in a bell between and over the two pipes)
const back = (o, x, z, h) => { const y = top(o, x, z, h) + o.spine * bell(x / 0.62), k = ramp(-0.5, 5.5, z); return k ? lerp(y, smax(y, ROCKET.y + ROCKET.r * barrel(x / ROCKET.r), 0.12), k) : y; };
const keel = (o, x, z, h) => o.yc - lune(h, o.keel, 5, 0.8);
// (the trunk: a flat floor and steep sides that stop short of the edge; behind, it widens until it is the whole belly)
const trunk = (o, x, z, h) => { const k = ramp(LIP + 1.6, 5.2, z), side = lerp(0.8, 0.93, k), soft = lerp(0.1, 0.42, k), low = o.trunk * Math.pow(clamp(1 - ramp(side - soft, side + 0.06, h), 0, 1), lerp(0.8, 0.62, k)); return Math.min(keel(o, x, z, h) + 0.012, o.yc - low); };
export const BODY = flow({ lines, noseZ: NOSE_Z, tailZ: TAIL_Z, top: back, bottom: (o, x, z, h) => (z < LIP + 0.3 ? keel(o, x, z, h) : trunk(o, x, z, h)) });
const of = f => (z, x) => { const o = BODY.at(z); return f(o, x, z, Math.min(1, Math.abs(x) / o.w)); };
export const FORE = { ...BODY, bottomY: of(keel) }, AFT = { ...BODY, bottomY: of(trunk) };
export const { fus, topY, bottomY } = BODY;
const CHEVRON = 0.62;

export function* shell({ far = false, plain = false, uvTop, uvBottom, pipes }) {
  const cols = far ? 9 : plain ? 23 : 35, skin = [], dark = [];
  if (far) return { skin: [sheet({ body: BODY, side: 1, zs: spread(NOSE_Z, TAIL_Z, 12), cols, uv: uvTop }), sheet({ body: AFT, side: -1, zs: spread(NOSE_Z, TAIL_Z, 12), cols, uv: uvBottom }), ...endWall({ body: BODY, n: 9 })], dark };
  const zs = [NOSE_Z, -9.68, -9.62, -9.5, -9.3, ...spread(-9.0, TAIL_Z, plain ? 20 : 38, 1.05)];
  const upper = sheet({ body: BODY, side: 1, zs, cols, uv: uvTop }), fore = sheet({ body: FORE, side: -1, zs: [...zs.slice(0, 5), ...spread(-9.0, LIP + 1.6, plain ? 9 : 16)], cols, uv: uvBottom }); skin.push(upper, fore); yield;
  // (the bow's edge: eight millimetres of it, lit as the skin over it)
  skin.push(K.litAs(K.surface([fore.userData.rows[0], upper.userData.rows[0]], (x, y, z) => uvTop(x, z), [0, 0, -1]), upper)); yield;
  // (closer points where the trunk's sides stand)
  const across = (c, z) => { const k = Math.sign(c), q = Math.abs(c), m = 0.72; return k * (q < 0.5 ? q / 0.5 * m : m + (1 - m) * ((q - 0.5) / 0.5) ** 1.1); };
  const d = [0, 0.05, 0.25, 0.6, 1.0, 1.5, 2.1, 2.8, ...spread(3.6, TAIL_Z - LIP, plain ? 6 : 13)], trunks = sheet({ body: AFT, side: -1, zs: d.map(q => LIP + q), cols: plain ? 29 : 43, uv: uvBottom, across, back: (x, y, r) => (1 - ramp(0.1, 4, d[r])) * CHEVRON * Math.abs(x) });
  skin.push(trunks); yield;
  const m = mouth({ edge: trunks.userData.rows[0], inner: FORE.bottomY, uv: uvBottom, plain, reach: 2.4 }); skin.push(...m.skin); dark.push(...m.dark, roof({ body: FORE, from: LIP + 1.55, to: LIP + 2.9, plain })); yield;
  if (!plain) dark.push(prow({ fore: FORE, aft: AFT, half: 0.74, z0: -0.2, z1: 0.6 }));
  // the keel that splits the mouth: a wedge from the ramp down to the floor
  const zk = LIP + 0.12, sts = [-0.05, 0.5, 1.05].map(f => { const y0 = FORE.bottomY(zk, 0), y = lerp(y0, AFT.bottomY(zk + 0.4, 0), f); return { le: [0, y, zk - 0.55 * (1 - f)], te: [0, y, zk + 1.5], t: 0.09, s: f }; });
  skin.push(...K.foil(sts, [1, 0, 0], (x, y, z) => uvBottom(x + 0.1, z), (x, y, z) => uvBottom(x - 0.1, z), () => 0, () => 1, plain ? 6 : 9));
  skin.push(...endWall({ body: AFT, pipes }));
  return { skin, dark };
}
// ---- the wing: the flank's own line goes on at 66 degrees; the outer third hangs on a hinge along HX, and is a talon: its rear edge runs back as its front does
export const HX = 3.4, TIP_X = 5.8, LE = x => (x < HX ? -2.4 + (x - 1.24) * 2.28 : -2.4 + (HX - 1.24) * 2.28 + (x - HX) * 1.72), TE = x => (x < 1.55 ? 7.05 : x < HX ? 7.05 - (x - 1.55) * 0.6 : 7.05 - (HX - 1.55) * 0.6 + (x - HX) * 0.88);
export const wingAt = sign => x => { const st = { le: [sign * x, WY, LE(x)], te: [sign * x, WY, Math.max(LE(x) + 0.3, TE(x))], s: x }; st.t = Math.min(0.3, K.chordOf(st) * lerp(0.036, 0.042, clamp((x - 1) / 4, 0, 1))); return st; };
