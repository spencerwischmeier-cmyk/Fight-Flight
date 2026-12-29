// The CL-29 Celandine's body and its two kinds of blade: a swallow. A small pointed body whose edge runs into two thin curved wings, and two long blades that trail far behind it with the jet between them.
import * as K from '../airframe-kit.js';
import { endWall, flow, lune, mouth, over, point, ramp, roof, sheet, spread, track } from './blend.js';

const { lerp, clamp } = K;
export const NOSE_Z = -7.2, TAIL_Z = 3.5, LIP = -2.35, ENGINE = { x: 0, y: 0.08 }, WY = 0.2;
const lines = {
  w: track([[NOSE_Z, 0.02], [-6.9, 0.14], [-6.2, 0.32], [-5.2, 0.5], [-4.2, 0.64], [-3.2, 0.8], [-2.2, 0.98], [-1, 1.08], [0.6, 1.04], [2, 0.88], [TAIL_Z, 0.7]]),
  yc: track([[NOSE_Z, -0.14], [-6.2, -0.08], [-5, 0.0], [-3.2, 0.12], [-1.5, WY], [1.5, 0.18], [TAIL_Z, 0.11]]),
  deck: track([[NOSE_Z, 0.018], [-6.85, 0.11], [-6, 0.27], [-4.8, 0.4], [-3, 0.46], [-1, 0.48], [1, 0.5], [TAIL_Z, 0.56]]),
  keel: track([[NOSE_Z, 0.018], [-6.85, 0.12], [-6, 0.29], [-4.8, 0.46], [-3.4, 0.62], [LIP, 0.7], [-1, 0.66]]),
  trunk: track([[LIP - 0.8, 0.62], [-1.8, 0.72], [-0.4, 0.76], [1.2, 0.72], [TAIL_Z, 0.62]]),
};
const top = (o, x, z, h) => o.yc + lune(h, o.deck, lerp(1.7, 2, ramp(-4, 0, z)), lerp(lerp(0.95, 0.8, ramp(-5, -1, z)), 0.5, ramp(0.5, 3.2, z)));
// (under the chin the forward body narrows to a throat, and the mouths stand either side of it)
const keel = (o, x, z, h) => { const k = ramp(-5.2, LIP, z); return o.yc - o.keel * lerp(Math.pow(Math.max(0, 1 - h * h), 0.7), Math.max(0, 1 - h ** 3) / (1 + (h / 0.46) ** 5), k); };
const trunk = (o, x, z, h) => o.yc - lune(h, o.trunk, lerp(3.4, 2.1, ramp(0, 3.2, z)), lerp(0.62, 0.5, ramp(0, 3.2, z)));
export const BODY = flow({ lines, noseZ: NOSE_Z, tailZ: TAIL_Z, top, bottom: (o, x, z, h) => (z < LIP + 0.3 ? keel(o, x, z, h) : trunk(o, x, z, h)) });
const of = f => (z, x) => { const o = BODY.at(z); return f(o, x, z, Math.min(1, Math.abs(x) / o.w)); };
export const FORE = { ...BODY, bottomY: of(keel) }, AFT = { ...BODY, bottomY: of(trunk) };
export const { fus, topY, bottomY } = BODY;
// (near their front edge the trunks lie a finger inside the throat's skin and come out from under it at its shoulder)
const TRUNK = { ...AFT, bottomY: (z, x) => { const y = AFT.bottomY(z, x), k = 1 - ramp(LIP + 0.7, LIP + 1.9, z); if (!k) return y; const q = FORE.bottomY(z, x) + 0.012; return lerp(y, Math.max(y, q), k * (1 - ramp(0.04, 0.12, q - y))); } };
const rake = y => 0.9 * Math.max(0, BODY.at(LIP).yc - y);

export function* shell({ far = false, plain = false, uvTop, uvBottom, pipes }) {
  const cols = far ? 9 : plain ? 23 : 33, skin = [], dark = [];
  if (far) return { skin: [sheet({ body: BODY, side: 1, zs: spread(NOSE_Z, TAIL_Z, 12), cols, uv: uvTop }), sheet({ body: AFT, side: -1, zs: spread(NOSE_Z, TAIL_Z, 12), cols, uv: uvBottom }), ...endWall({ body: BODY, n: 9 })], dark };
  skin.push(sheet({ body: BODY, side: 1, zs: spread(NOSE_Z, TAIL_Z, plain ? 24 : 42, 1.1), cols, uv: uvTop })); yield;
  skin.push(sheet({ body: FORE, side: -1, zs: spread(NOSE_Z, LIP + 1.1, plain ? 13 : 24, 1.1), cols, uv: uvBottom })); yield;
  const d = [0, 0.05, 0.25, 0.6, 1.0, 1.5, 2.1, 2.8, ...spread(3.3, TAIL_Z - LIP, plain ? 4 : 9)], trunks = sheet({ body: TRUNK, side: -1, zs: d.map(q => LIP + q), cols: plain ? 29 : 45, uv: uvBottom, back: (x, y, r) => (1 - ramp(0.1, 3.6, d[r])) * rake(y) });
  skin.push(trunks); yield;
  const m = mouth({ edge: trunks.userData.rows[0], inner: FORE.bottomY, uv: uvBottom, plain, reach: 2.2, thick: 0.04, parts: [[-2, -0.2], [0.2, 2]] }); skin.push(...m.skin); dark.push(...m.dark, roof({ body: FORE, from: LIP + 1.05, to: LIP + 3.0, plain })); yield;
  skin.push(...endWall({ body: AFT, pipes }));
  skin.push(point(BODY, uvTop));
  return { skin, dark };
}
// ---- the wing: a drawn bow. Its two edges as lines over x; its ends rise. Ahead of it the edge of the body runs into its front without a corner
export const TIP_X = 6.62, RISE = x => WY + 0.035 * (x - 1) + 0.82 * ramp(1.9, 7.6, x) ** 1.4;
export const LE = over([[0.5, -4.6], [0.72, -3.55], [0.98, -2.72], [1.5, -2.0], [2.3, -1.45], [3.4, -0.92], [4.6, -0.18], [5.65, 0.78], [6.3, 1.68], [TIP_X, 2.42]]);
export const TE = over([[0.5, 1.75], [0.95, 1.3], [1.5, 0.93], [2.2, 0.62], [3.0, 0.52], [3.9, 0.68], [4.8, 1.1], [5.7, 1.68], [6.3, 2.17], [TIP_X, 2.5]]);
export const wingAt = sign => x => { const st = { le: [sign * x, RISE(x), LE(x)], te: [sign * x, RISE(x), Math.max(LE(x) + 0.06, TE(x))], s: x }; st.t = Math.max(0.026, Math.min(0.225, K.chordOf(st) * lerp(0.078, 0.05, clamp((x - 1.5) / 4, 0, 1)))); return st; };
// ---- the tail: two blades that leave the body's flanks under the wing's rear edge and run back past the pipe, further and further apart, turned up a third of the way to upright.
// `s` is metres along the blade; from Z0 on both its edges are at the same z, so that it can bend across (BENDS: where)
export const LEAN = 34 * K.DEG, LONG = 9.4, BENDS = [5.55, 7.75];
const Zo = 0.35, Zi = 3.1, END = 9.75, zOut = s => lerp(Zo, END, s / LONG), zIn = s => { const z = zOut(s); return z > 5.2 ? z : lerp(Zi, 5.2, ((z - Zo) / (5.2 - Zo)) ** 1.6); };
const xOut = track([[Zo, 0.66], [1.6, 0.98], [3.4, 1.3], [5.4, 1.66], [7.6, 2.1], [END, 2.58]], 0.3), xIn = track([[Zi, 0.42], [3.9, 0.66], [5.2, 1.06], [6.6, 1.47], [8.2, 2.0], [END, 2.545]], 0.3), lift = z => 0.1 + 0.95 * ramp(1, 13, z) ** 1.15;
export const bladeAt = sign => s => { const za = zOut(s), zb = zIn(s), a = xOut(za), b = xIn(zb), st = { le: [sign * a, lift(za) + (a - b) * Math.tan(LEAN) * 0.8, za], te: [sign * b, lift(zb), zb], s }; st.t = clamp((a - b) * 0.24 + 0.012, 0.025, 0.17); return st; };
export const bladeNormal = sign => [-sign * Math.sin(LEAN), Math.cos(LEAN), 0];
