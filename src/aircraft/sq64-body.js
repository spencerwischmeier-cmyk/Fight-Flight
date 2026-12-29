// The SQ-64 Squall's body: a long box with a bird's head: a blunt round bow, a back as flat as a deck for the twelve doors in it, and a belly that hangs in one long curve. The wing is the longest and
// thinnest of all, laid across the shoulders; a strut each side holds it from a sponson low on the flank, and in the front of each sponson is a mouth.
import * as K from '../airframe-kit.js';
import { endWall, flow, lune, over, point, ramp, sheet, spread, track } from './blend.js';

const { lerp, clamp } = K;
export const NOSE_Z = -8.6, TAIL_Z = 6.3, ENGINE = { x: 0.52, y: 0.2 }, BACK_Y = 0.8;
const lines = {
  w: track([[NOSE_Z, 0.03], [-8.5, 0.2], [-8.15, 0.44], [-7.4, 0.7], [-6.2, 0.93], [-4.6, 1.07], [-2.4, 1.13], [2, 1.13], [4.6, 1.1], [TAIL_Z, 1.06]], 0.25),
  yc: track([[NOSE_Z, -0.16], [-7.6, -0.1], [-6, -0.02], [-4, 0.08], [0, 0.14], [TAIL_Z, 0.18]]),
  deck: track([[NOSE_Z, 0.025], [-8.5, 0.13], [-8.15, 0.27], [-7.4, 0.42], [-6.2, 0.53], [-4.8, 0.61], [-3.4, 0.66], [-2.4, 0.67], [0, 0.66], [4.4, 0.63], [TAIL_Z, 0.42]]),
  square: track([[NOSE_Z, 2], [-6.5, 2.2], [-4.5, 3.4], [-2.6, 9], [4.6, 9], [TAIL_Z, 5]]),
  keel: track([[NOSE_Z, 0.025], [-8.5, 0.14], [-8.15, 0.3], [-7.4, 0.5], [-6, 0.72], [-4.2, 0.9], [-1.5, 1.02], [1.5, 1.0], [4, 0.82], [TAIL_Z, 0.44]]),
};
const top = (o, x, z, h) => o.yc + lune(h, o.deck, o.square, lerp(0.55, 0.42, ramp(-6, -3, z)));
const bottom = (o, x, z, h) => o.yc - lune(h, o.keel, lerp(2, 3, ramp(-7, -2, z)), lerp(0.55, 0.6, ramp(-6, 0, z)));
export const BODY = flow({ lines, noseZ: NOSE_Z, tailZ: TAIL_Z, top, bottom });
export const { fus, topY, bottomY } = BODY;
export function* shell({ far = false, plain = false, uvTop, uvBottom, pipes }) {
  const cols = far ? 9 : plain ? 21 : 29, zs = far ? spread(NOSE_Z, TAIL_Z, 11) : [NOSE_Z, -8.58, -8.53, -8.44, -8.3, ...spread(-8.1, TAIL_Z, plain ? 18 : 34)], skin = [];
  // (the points gather at the square shoulder)
  const across = (c, z) => { const t = ramp(-5, -2.6, z), q = Math.abs(c); return t && !far ? Math.sign(c) * lerp(q, q < 0.6 ? q / 0.6 * 0.74 : 0.74 + (q - 0.6) / 0.4 * 0.26, t) : c; };
  skin.push(sheet({ body: BODY, side: 1, zs, cols, uv: uvTop, across })); yield;
  skin.push(sheet({ body: BODY, side: -1, zs, cols, uv: uvBottom })); yield;
  skin.push(...endWall({ body: BODY, n: far ? 9 : 81, pipes, coat: far ? null : (x, z) => uvTop(x, z) }));
  skin.push(point(BODY, uvTop));
  return { skin, dark: [] };
}
// ---- the wing: an albatross's: long, thin, a bend at the wrist, the hand swept back to a point
export const TIP_X = 7.18, LE = over([[0.4, -1.5], [1.2, -1.34], [2.6, -1.06], [4.2, -0.68], [5.5, -0.16], [6.4, 0.42], [6.95, 0.98], [TIP_X, 1.36]]), TE = over([[0.4, 0.66], [1.2, 0.52], [2.6, 0.42], [4.2, 0.5], [5.5, 0.78], [6.4, 1.1], [6.95, 1.34], [TIP_X, 1.48]]);
export const wingY = x => 0.6 + 0.045 * (x - 1) - 0.16 * ramp(4.6, 7.6, x) ** 1.4;
export const wingAt = sign => x => { const st = { le: [sign * x, wingY(x), LE(x)], te: [sign * x, wingY(x), Math.max(LE(x) + 0.07, TE(x))], s: x }; st.t = Math.max(0.028, K.chordOf(st) * lerp(0.125, 0.085, clamp((x - 1) / 5, 0, 1))); return st; };
// ---- the sponson: a slim nacelle low on the flank: mouth, wheel and the strut's foot in one
export const SPONSON = { centre: [1.3, -0.36], half: [0.36, 0.3], lip: -2.75, end: 4.4 };
// the strut, from the sponson's shoulder up to the wing's underside: [out, up, back]
export const STRUT = { from: [1.45, -0.28, -0.25], to: [4.25, 0, -0.12], chord: [0.62, 0.42] };
// ---- the tail: a wide low vee
export const VEE = { lie: 36 * K.DEG, foot: [0.72, 0.42], reach: 3.0 };
const vle = over([[0, 4.5], [0.6, 5.05], [1.5, 5.98], [2.4, 6.98], [2.8, 7.52], [3.0, 7.9]]), vte = over([[0, 6.85], [0.6, 7.0], [1.5, 7.4], [2.4, 7.86], [2.8, 8.06], [3.0, 8.12]]);
export const veeAt = sign => s => { const c = Math.cos(VEE.lie), q = Math.sin(VEE.lie), x = sign * (VEE.foot[0] + s * c), y = VEE.foot[1] + s * q, st = { le: [x, y, vle(s)], te: [x, y, Math.max(vle(s) + 0.06, vte(s))], s }; st.t = Math.max(0.028, K.chordOf(st) * 0.06); return st; };
veeAt.normal = sign => [-sign * Math.sin(VEE.lie), Math.cos(VEE.lie), 0];
