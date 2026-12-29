// The CL-29 Celandine's body and its two kinds of blade: a swallow. A small pointed body whose edge runs into two thin curved wings, and two long blades that trail far behind it with the jet between them.
import * as K from '../airframe-kit.js';
import { bell, curve, endWall, flow, lune, mouth, ramp, sheet, smin, spread, track } from './blend.js';

const { lerp, clamp } = K;
export const NOSE_Z = -7.2, TAIL_Z = 3.5, LIP = -2.35, ENGINE = { x: 0, y: 0.08 }, WY = 0.2;
const lines = {
  w: track([[NOSE_Z, 0.02], [-6.9, 0.14], [-6.2, 0.32], [-5.2, 0.5], [-4.2, 0.64], [-3.2, 0.8], [-2.2, 0.98], [-1, 1.08], [0.6, 1.04], [2, 0.9], [TAIL_Z, 0.72]]),
  yc: track([[NOSE_Z, -0.14], [-6.2, -0.08], [-5, 0.0], [-3.2, 0.12], [-1.5, WY], [1.5, 0.18], [TAIL_Z, 0.1]]),
  deck: track([[NOSE_Z, 0.018], [-6.85, 0.11], [-6, 0.27], [-4.8, 0.4], [-3, 0.46], [-1, 0.48], [1, 0.47], [TAIL_Z, 0.47]]),
  keel: track([[NOSE_Z, 0.018], [-6.85, 0.12], [-6, 0.29], [-4.8, 0.46], [-3.4, 0.62], [LIP, 0.7], [-1, 0.66]]),
  trunk: track([[LIP - 0.8, 0.62], [-1.8, 0.72], [-0.4, 0.76], [1.2, 0.68], [TAIL_Z, 0.5]]),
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
  const m = mouth({ edge: trunks.userData.rows[0], inner: FORE.bottomY, uv: uvBottom, plain, reach: 2.2, thick: 0.04, parts: [[-2, -0.2], [0.2, 2]] }); skin.push(...m.skin); dark.push(...m.dark); yield;
  skin.push(...endWall({ body: AFT, pipes }));
  return { skin, dark };
}
// ---- the wing: a drawn bow. Front and rear edge as curves of [out, back]; its ends rise
const RISE = x => WY + 0.02 * (x - 1) + 0.42 * ramp(2.6, 7.4, x) ** 1.4, lay = P => { const c = curve(P); return t => { const [x, z] = c(t); return [x, RISE(x), z]; }; };
export const FRONT = lay([[0.55, -2.75], [1.1, -2.1], [2.0, -1.62], [3.2, -1.12], [4.4, -0.36], [5.4, 0.66], [6.05, 1.75], [6.4, 2.9]]);
export const REAR = lay([[0.55, 1.5], [1.1, 1.0], [1.9, 0.62], [2.9, 0.48], [3.9, 0.66], [4.85, 1.18], [5.7, 1.98], [6.4, 2.95]]);
export const wingAt = sign => t => { const a = FRONT(t), b = REAR(t), st = { le: [sign * a[0], a[1], a[2]], te: [sign * b[0], b[1], b[2]], s: t }; st.t = Math.max(0.028, K.chordOf(st) * lerp(0.075, 0.045, t)); return st; };
// ---- the tail: two blades that leave the body's flanks at the wing's rear edge and run back past the pipe, further and further apart, turned up a third of the way to upright
export const LEAN = 34 * K.DEG;
const out = curve([[0.72, 0.4], [1.02, 1.9], [1.3, 3.6], [1.62, 5.6], [2.02, 7.7], [2.5, 9.7]]), inn = curve([[0.5, 3.0], [0.78, 4.0], [1.08, 5.1], [1.45, 6.6], [1.92, 8.2], [2.5, 9.76]]), lift = z => 0.12 + 0.62 * ramp(0.5, 11, z) ** 1.2;
export const bladeAt = sign => t => { const a = out(t), b = inn(t), st = { le: [sign * a[0], lift(a[1]) + (a[0] - b[0]) * Math.tan(LEAN) * 0.6, a[1]], te: [sign * b[0], lift(b[1]), b[1]], s: t }; st.t = Math.max(0.03, Math.min(0.2, (a[0] - b[0]) * 0.28 + 0.03)); return st; };
bladeAt.normal = sign => [-sign * Math.sin(LEAN), Math.cos(LEAN), 0];
