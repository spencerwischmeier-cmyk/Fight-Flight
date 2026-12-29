// The BK-61 Bodkin's body: a dragonfly's: a small head, a deep short chest that carries all four wings, and behind it a long thin tail that is the spine carried on, over the pipe and far past it.
// It breathes over its shoulders: behind the seat the back narrows to a ridge, and a mouth stands on either side of it.
import * as K from '../airframe-kit.js';
import { barrel, endWall, flow, lune, mouth, over, point, ramp, roof, sheet, smax, spread, track } from './blend.js';

const { lerp, clamp } = K;
export const NOSE_Z = -7.9, TAIL_Z = 2.9, LIP = -2.25, ENGINE = { x: 0, y: -0.23 }, BOOM = { y: 0.42, r: 0.25, end: 9.55 };
const lines = {
  w: track([[NOSE_Z, 0.018], [-7.55, 0.125], [-6.6, 0.32], [-5.4, 0.49], [-4.1, 0.62], [-2.8, 0.77], [-1.4, 0.92], [0.1, 0.96], [1.5, 0.87], [TAIL_Z, 0.68]]),
  yc: track([[NOSE_Z, -0.12], [-6.5, -0.05], [-4.5, 0.02], [-2, 0.04], [TAIL_Z, 0.0]]),
  ridge: track([[NOSE_Z, 0.016], [-7.55, 0.105], [-6.6, 0.26], [-5.2, 0.42], [-3.6, 0.52], [LIP, 0.56], [0, 0.56]]),
  hump: track([[LIP - 0.8, 0.6], [-1.4, 0.71], [0, 0.7], [1.4, 0.6], [TAIL_Z, 0.46]]),
  keel: track([[NOSE_Z, 0.016], [-7.55, 0.115], [-6.6, 0.29], [-5.2, 0.45], [-3.6, 0.57], [-1.5, 0.69], [0.4, 0.77], [1.8, 0.78], [TAIL_Z, 0.77]]),
};
const fore = (o, x, z, h) => { const k = ramp(-3.5, LIP + 0.15, z); return o.yc + o.ridge * lerp(Math.pow(Math.max(0, 1 - h * h), 0.62), Math.max(0, 1 - h ** 3) / (1 + (h / 0.5) ** 5), k); };
const aft = (o, x, z, h) => { const y = o.yc + lune(h, o.hump, lerp(3.2, 2.2, ramp(-1, 2.6, z)), lerp(0.6, 0.55, ramp(-1, 2.6, z))), k = ramp(-1.6, 1.2, z); return k ? lerp(y, smax(y, BOOM.y + BOOM.r * barrel(x / BOOM.r), 0.2), k) : y; };
const belly = (o, x, z, h) => o.yc - lune(h, o.keel, lerp(2, 2.5, ramp(-6, -2, z)) - 0.3 * ramp(1, 2.8, z), lerp(0.62, 0.5, ramp(-6, 0, z)));
export const BODY = flow({ lines, noseZ: NOSE_Z, tailZ: TAIL_Z, top: (o, x, z, h) => (z < LIP + 0.3 ? fore(o, x, z, h) : aft(o, x, z, h)), bottom: belly });
const of = f => (z, x) => { const o = BODY.at(z); return f(o, x, z, Math.min(1, Math.abs(x) / o.w)); };
export const FORE = { ...BODY, topY: of(fore) }, AFT = { ...BODY, topY: of(aft) };
export const { fus, topY, bottomY } = BODY;
const TRUNK = { ...AFT, topY: (z, x) => { const y = AFT.topY(z, x), k = 1 - ramp(LIP + 0.7, LIP + 1.8, z); if (!k) return y; const q = FORE.topY(z, x) - 0.012; return lerp(y, Math.min(y, q), k * (1 - ramp(0.04, 0.12, y - q))); } };
const rake = y => 0.8 * Math.max(0, y - BODY.at(LIP).yc);

export function* shell({ far = false, plain = false, uvTop, uvBottom, pipes }) {
  const cols = far ? 9 : plain ? 23 : 31, skin = [], dark = [];
  if (far) return { skin: [sheet({ body: AFT, side: 1, zs: spread(NOSE_Z, TAIL_Z, 12), cols, uv: uvTop }), sheet({ body: BODY, side: -1, zs: spread(NOSE_Z, TAIL_Z, 12), cols, uv: uvBottom }), ...endWall({ body: BODY, n: 9 })], dark };
  skin.push(sheet({ body: BODY, side: -1, zs: spread(NOSE_Z, TAIL_Z, plain ? 24 : 42, 1.1), cols, uv: uvBottom })); yield;
  skin.push(sheet({ body: FORE, side: 1, zs: spread(NOSE_Z, LIP + 1.1, plain ? 14 : 28, 1.1), cols, uv: uvTop })); yield;
  const d = [0, 0.05, 0.25, 0.6, 1.0, 1.5, 2.1, 2.8, ...spread(3.5, TAIL_Z - LIP, plain ? 6 : 14)], trunks = sheet({ body: TRUNK, side: 1, zs: d.map(q => LIP + q), cols: plain ? 29 : 41, uv: uvTop, back: (x, y, r) => (1 - ramp(0.1, 3.4, d[r])) * rake(y) });
  skin.push(trunks); yield;
  const m = mouth({ edge: trunks.userData.rows[0], inner: FORE.topY, sign: 1, uv: uvTop, plain, reach: 2.0, thick: 0.034, parts: [[-2, -0.15], [0.15, 2]] }); skin.push(...m.skin); dark.push(...m.dark, roof({ body: FORE, side: 1, from: LIP + 1.05, to: LIP + 2.75, plain })); yield;
  skin.push(...endWall({ body: AFT, pipes }));
  skin.push(point(BODY, uvTop));
  return { skin, dark };
}
// ---- the four wings: two pairs, long, narrow, widest two thirds of the way out as a dragonfly's are, the front pair leaning a little forward and lifted, the hind pair leaning back and lowered, so that from behind they are two and not one
export const FRONT = { tip: 5.4, le: over([[0.35, -2.62], [1.2, -2.76], [2.6, -3.04], [4.0, -3.38], [4.85, -3.54], [5.25, -3.5], [5.4, -3.36]]), te: over([[0.35, -1.2], [1.2, -1.5], [2.6, -1.8], [4.0, -2.16], [4.85, -2.56], [5.25, -2.94], [5.4, -3.18]]), rise: x => -0.16 + 0.2 * x - 0.005 * x * x },
  HIND = { tip: 6.0, le: over([[0.35, 0.42], [1.2, 0.66], [2.6, 1.18], [4.2, 1.88], [5.2, 2.36], [5.75, 2.72], [6.0, 3.0]]), te: over([[0.35, 2.3], [1.2, 2.34], [2.6, 2.74], [4.2, 3.24], [5.2, 3.46], [5.75, 3.42], [6.0, 3.2]]), rise: x => 0.27 - 0.13 * x + 0.003 * x * x };
export const wingAt = (sign, W) => x => { const st = { le: [sign * x, W.rise(x), W.le(x)], te: [sign * x, W.rise(x), Math.max(W.le(x) + 0.08, W.te(x))], s: x }; st.t = Math.max(0.028, K.chordOf(st) * lerp(0.085, 0.06, clamp(x / 5, 0, 1))); return st; };
// ---- the tail behind the body: [z, half its width, half its height], its middle at boomY
export const boomY = z => BOOM.y + 0.1 * ramp(3, 9.5, z), LENGTHS = [[1.6, 0.25, 0.25], [2.9, 0.25, 0.25], [3.6, 0.235, 0.24], [4.8, 0.2, 0.215], [6.2, 0.165, 0.185], [7.6, 0.145, 0.165], [8.4, 0.15, 0.165], [9.0, 0.12, 0.13], [9.4, 0.06, 0.065], [BOOM.end, 0.012, 0.012]];
// ---- its two claspers: small swept blades at the very end, a flat vee
export const CLASP = { lie: 32 * K.DEG, reach: 1.45, foot: [0.08, 0.5] };
const cle = over([[0, 7.55], [0.4, 7.95], [0.9, 8.6], [1.25, 9.2], [1.45, 9.72]]), cte = over([[0, 8.95], [0.4, 9.05], [0.9, 9.35], [1.25, 9.66], [1.45, 9.8]]);
export const claspAt = sign => s => { const c = Math.cos(CLASP.lie), q = Math.sin(CLASP.lie), x = sign * (CLASP.foot[0] + s * c), y = CLASP.foot[1] + s * q, st = { le: [x, y, cle(s)], te: [x, y, Math.max(cle(s) + 0.05, cte(s))], s }; st.t = Math.max(0.024, K.chordOf(st) * 0.055); return st; };
