// The BR-83 Bradawl's body: a fork. One long body whose first five metres are split down the middle, so that the bow is two thin blades with daylight between them; in the throat of the fork the
// muzzle of a gun that runs the whole length of the back under a row of coils, and comes out again behind, between the pipes.
import * as K from '../airframe-kit.js';
import { barrel, endWall, flow, lune, mouth, prow, ramp, roof, sheet, smax, spread, track } from './blend.js';

const { lerp, clamp } = K;
export const NOSE_Z = -10.3, TAIL_Z = 7.6, FORK = -5.25, LIP = -2.3, ENGINE = { x: 0.86, y: 0.0 }, GUN = { y: 0.27, r: 0.40 }, WY = 0.1;
const lines = {
  w: track([[NOSE_Z, 0.285], [-10.1, 0.345], [-9.4, 0.425], [-8, 0.55], [-6.5, 0.69], [-5, 0.83], [-3.6, 0.99], [-2.2, 1.18], [-0.8, 1.38], [1, 1.5], [4, 1.54], [6.4, 1.5], [TAIL_Z, 1.44]], 0.3),
  yc: track([[NOSE_Z, -0.16], [-8, -0.13], [-6, -0.06], [-4, 0.02], [-2, 0.07], [0, WY], [5, WY], [TAIL_Z, 0.06]]),
  deck: track([[NOSE_Z, 0.012], [-9.8, 0.075], [-8.6, 0.17], [-7, 0.26], [-5.4, 0.335], [-4, 0.385], [-2, 0.46], [0.5, 0.38], [4.5, 0.37], [6.4, 0.46], [TAIL_Z, 0.53]]),
  keel: track([[NOSE_Z, 0.012], [-9.8, 0.07], [-8.6, 0.155], [-7, 0.26], [-5.4, 0.38], [-4, 0.5], [LIP, 0.62], [-1, 0.6]]),
  trunk: track([[LIP - 0.8, 0.66], [-1.6, 0.76], [0, 0.84], [2.5, 0.8], [5, 0.7], [TAIL_Z, 0.6]]),
};
const top = (o, x, z, h) => {
  const y = o.yc + lune(h, o.deck, lerp(1.8, 3.2, ramp(-4, 3, z)), lerp(0.95, 0.6, ramp(-3, 6, z))), k = ramp(-3.4, -0.6, z); if (!k) return y;
  return lerp(y, smax(y, GUN.y + GUN.r * 1.06 * barrel(x / (GUN.r * 1.06)), 0.16), k);          // (the gun's back stands out of the deck from behind the seat to the stern)
};
const keel = (o, x, z, h) => { const k = ramp(-4.8, LIP, z); return o.yc - o.keel * lerp(Math.pow(Math.max(0, 1 - h ** 1.8), 0.85), Math.max(0, 1 - h ** 4) / (1 + (h / 0.52) ** 7), k); };
const trunk = (o, x, z, h) => o.yc - lune(h, o.trunk, lerp(7, 3.4, ramp(1, 6.5, z)), lerp(0.6, 0.55, ramp(1, 6.5, z)));
export const BODY = flow({ lines, noseZ: NOSE_Z, tailZ: TAIL_Z, top, bottom: (o, x, z, h) => (z < LIP + 0.3 ? keel(o, x, z, h) : trunk(o, x, z, h)) });
const of = f => (z, x) => { const o = BODY.at(z); return f(o, x, z, Math.min(1, Math.abs(x) / o.w)); };
export const FORE = { ...BODY, bottomY: of(keel) }, AFT = { ...BODY, bottomY: of(trunk) };
export const { fus, topY, bottomY } = BODY;
const TRUNK = { ...AFT, bottomY: (z, x) => { const y = AFT.bottomY(z, x), k = 1 - ramp(LIP + 0.8, LIP + 2.0, z); if (!k) return y; const q = FORE.bottomY(z, x) + 0.012; return lerp(y, Math.max(y, q), k * (1 - ramp(0.04, 0.12, q - y))); } };
const rake = y => 1.15 * Math.max(0, BODY.at(LIP).yc - y);
// half the slot's width: a finger's edge is left of each blade at its point
export const SLOT = track([[NOSE_Z, 0.262], [-9.6, 0.25], [-8, 0.24], [FORK, 0.235]], 0.3);
// the slot's walls are painted where the sheet is empty, beside the nose: [height, z] laid flat there (cl. `WALL` in the zones)
export const WALL = { x: 4.6, z: 0 }, wallUV = uvTop => (x, y, z) => uvTop(WALL.x + (y - fus(z).yc) * 1.0, z);

// the two blades: upper and lower skin from the slot to the edge, and the wall between them inside
function blades(uvTop, uvBottom, plain) {
  const out = [], zs = [NOSE_Z, -10.25, -10.12, -9.9, ...spread(-9.6, FORK, plain ? 7 : 15)], us = plain ? [0, 0.3, 0.65, 0.88, 1] : [0, 0.1, 0.24, 0.42, 0.6, 0.76, 0.88, 0.96, 1];
  for (const s of [1, -1]) {
    for (const side of [1, -1]) {
      const Y = side > 0 ? BODY.topY : FORE.bottomY, uv = side > 0 ? uvTop : uvBottom, at = (z, u) => lerp(SLOT(z), fus(z).w, u), g = K.surface(zs.map(z => us.map(u => { const x = s * at(z, u); return [x, Y(z, x), z]; })), (x, y, z) => uv(x, z), [0, side, 0]), N = g.attributes.normal;
      zs.forEach((z, r) => us.forEach((u, c) => { const k = Math.min(0.9995, at(z, u) / fus(z).w); N.setXYZ(r * us.length + c, ...K.bodyNormal(FORE, clamp(z, NOSE_Z + 1e-3, 0), side * Math.acos(s * k), side > 0)); })); out.push(g);
    }
    const wall = K.surface(zs.map(z => [0, 0.5, 1].map(k => { const x = SLOT(z); return [s * x, lerp(FORE.bottomY(z, x), BODY.topY(z, x), k), z]; })), wallUV(uvTop), [-s, 0, 0]); out.push(wall);
    // the rail along the wall, that the bolt runs between: a bar a hand high and two fingers deep
    if (!plain) { const bar = [-9.7, -9.62, ...spread(-9.2, FORK + 0.02, 7)].map((z, i) => { const x = SLOT(z), y = fus(z).yc + (z > -9 ? 0.0 : 0.0), h = Math.min(0.055, (BODY.topY(z, x) - FORE.bottomY(z, x)) * 0.3), d = i ? 0.035 : 0.002; return [[s * (x + 0.004), y + h, z], [s * (x - d), y + h * 0.8, z], [s * (x - d), y - h * 0.8, z], [s * (x + 0.004), y - h, z]]; }); out.push(K.surface(bar, (x, y, z) => uvTop(WALL.x + 0.9 + (y - fus(z).yc) * 0.5, z), [-s, 0, 0])); }
  }
  return out;
}
export function* shell({ far = false, plain = false, uvTop, uvBottom, pipes }) {
  const cols = far ? 9 : plain ? 23 : 33, skin = [], dark = [];
  if (far) { skin.push(sheet({ body: BODY, side: 1, zs: spread(FORK, TAIL_Z, 9), cols, uv: uvTop }), sheet({ body: AFT, side: -1, zs: spread(FORK, TAIL_Z, 9), cols, uv: uvBottom }), ...endWall({ body: BODY, n: 9 }), ...blades(uvTop, uvBottom, true)); return { skin, dark }; }
  skin.push(...blades(uvTop, uvBottom, plain)); yield;
  // (the points across keep to the crease beside the gun's back)
  const across = (c, z) => { const t = ramp(-2.2, 0, z), m = 0.32, e = GUN.r * 1.1 / fus(z).w, q = Math.abs(c); if (!t) return c; const u = lerp(m, e, t); return Math.sign(c) * (q <= m ? q * u / m : u + (q - m) * (1 - u) / (1 - m)); };
  skin.push(sheet({ body: BODY, side: 1, zs: spread(FORK, -1.2, plain ? 8 : 15), cols, uv: uvTop, across })); yield;
  skin.push(sheet({ body: BODY, side: 1, zs: spread(-1.2, TAIL_Z, plain ? 12 : 24), cols, uv: uvTop, across })); yield;
  skin.push(sheet({ body: FORE, side: -1, zs: spread(FORK, LIP + 1.2, plain ? 8 : 14), cols, uv: uvBottom })); yield;
  const d = [0, 0.05, 0.25, 0.6, 1.0, 1.5, 2.1, 2.8, ...spread(3.5, TAIL_Z - LIP, plain ? 6 : 13)], trunks = sheet({ body: TRUNK, side: -1, zs: d.map(q => LIP + q), cols: plain ? 29 : 41, uv: uvBottom, back: (x, y, r) => (1 - ramp(0.1, 4.2, d[r])) * rake(y) });
  skin.push(trunks); yield;
  const m = mouth({ edge: trunks.userData.rows[0], inner: FORE.bottomY, uv: uvBottom, plain, reach: 2.3, thick: 0.042, parts: [[-2, -0.25], [0.25, 2]] }); skin.push(...m.skin); dark.push(...m.dark, roof({ body: FORE, from: LIP + 1.15, to: LIP + 3.2, plain })); yield;
  if (!plain) dark.push(prow({ fore: FORE, aft: AFT, half: 0.66, z0: -1.1, z1: 0.9 }));
  skin.push(...endWall({ body: AFT, pipes }));
  return { skin, dark };
}
// ---- the wing: small, cropped, thin, its front edge taken up by the body's own
export const TIP_X = 4.95, LE = x => (x < 1.95 ? -1.9 + (x - 1.25) * 2.6 : -0.08 + (x - 1.95) * 1.12), TE = x => 5.15 - Math.max(0, x - 1.5) * 0.12;
export const wingY = x => WY - Math.max(0, x - 1.4) * 0.06;
export const wingAt = sign => x => { const st = { le: [sign * x, wingY(x), LE(x)], te: [sign * x, wingY(x), TE(x)], s: x }; st.t = Math.min(0.24, K.chordOf(st) * lerp(0.04, 0.036, clamp((x - 1) / 4, 0, 1))); return st; };
