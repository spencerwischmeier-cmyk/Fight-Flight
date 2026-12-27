// The people in the hangar's hall (round 20): a few of the ground crew at its edges, made from the airfield's own figures (base-crew-folk.js), each set in one
// pose for good. Two talk in the wide gate, dark against the evening. They are laid into the shape that holds the chocks (hangar-room.js), so they cost no draw call,
// and their light is worked out here corner by corner: it does not hang on the airfield's shapes staying as they are, as the hall's own kept light would.
// Nothing taller than a power cart may stand within 29 m of the middle: the camera goes round there.
import { builder } from './base.js';
import { kit } from './base-yard-kit.js';
import { folk } from './base-crew-folk.js';
import { HALL, LAMPS, TUBES } from './hangar-room-shape.js';

const HIP = 0.93, SHOULDER = 0.50, THIGH = 0.44, UPPER = 0.29;
// how each holds himself: lean and twist of the body, hy hp the head, L and R the arms [forward, out, elbow, elbow outward], A and B the legs [hip, knee, out]
const POSE = {
  talk: { twist: 0.1, hy: 0.15, hp: 0.05, L: [0.06, 0.12, 0.22], R: [0.62, 0.25, 1.35], A: [0.06, -0.05, 0.09], B: [-0.03, -0.05, 0.1], hands: ['rest', 'flat'] },
  hips: { lean: -0.02, hy: -0.1, L: [-0.35, 0.55, 0.9, -1.25], R: [-0.35, 0.55, 0.9, -1.25], A: [0.02, -0.02, 0.12], B: [0.0, -0.04, 0.1], hands: ['grip', 'grip'] },
  work: { lean: -0.16, hp: -0.38, L: [0.75, 0.12, 0.85], R: [0.85, 0.14, 0.7], A: [0.12, -0.08, 0.08], B: [-0.12, -0.06, 0.08], hands: ['grip', 'grip'] },
  rest: { twist: 0.12, hy: 0.35, hp: 0.04, L: [0.06, 0.12, 0.22], R: [0.04, 0.12, 0.26], A: [0.07, -0.08, 0.09], B: [-0.02, -0.05, 0.09], hands: ['rest', 'rest'] },
  carry: { hp: -0.12, L: [0.5, 0.12, 1.2], R: [0.5, 0.12, 1.2], A: [0.1, -0.08, 0.06], B: [-0.1, -0.1, 0.06], hands: ['grip', 'grip'] },
};
// trade, x, z, the way he looks (0 toward +x, a quarter turn toward the tail), pose, and which man he is
export const FOLK = [['yellow', -2.7, 32.3, 2.9, 'talk', 1], ['brown', -4.1, 32.7, -0.3, 'hips', 2], ['green', -10.9, 31.3, 2.75, 'rest', 5], ['blue', 29.0, -10.6, 0.05, 'work', 4], ['brown', -28.9, -4.9, 3.1, 'work', 3], ['blue', 9.9, 33.1, 1.5, 'work', 7]];

const R = new Float64Array(9);
function turn(yaw, pitch, roll) { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll); R[0] = cy * cp; R[1] = -cy * sp * cr - sy * sr; R[2] = cy * sp * sr - sy * cr; R[3] = sp; R[4] = cp * cr; R[5] = -cp * sr; R[6] = sy * cp; R[7] = -sy * sp * cr + cy * sr; R[8] = sy * sp * sr + cy * cr; }
const stand = (T, i, u, y, v, yaw, pitch = 0, roll = 0) => { turn(yaw, pitch, roll); T.set([R[0], R[1], R[2], u, R[3], R[4], R[5], y, R[6], R[7], R[8], v], i * 12); };
const hang = (T, i, on, y, z, yaw, pitch, roll) => { turn(yaw, pitch, roll); const o = i * 12, p = on * 12; for (let r = 0; r < 12; r += 4) { const a = T[p + r], b = T[p + r + 1], c = T[p + r + 2]; T[o + r] = a * R[0] + b * R[3] + c * R[6]; T[o + r + 1] = a * R[1] + b * R[4] + c * R[7]; T[o + r + 2] = a * R[2] + b * R[5] + c * R[8]; T[o + r + 3] = b * y + c * z + T[p + r + 3]; } };
function bones(u, v, yaw, P) {
  const T = new Float64Array(120), z4 = [0, 0, 0, 0], L = [...P.L, 0], Q = [...P.R, 0], A = P.A ?? z4, B = P.B ?? z4, y = HIP - 0.01;
  stand(T, 0, u, y, v, yaw + (P.twist ?? 0), P.lean ?? 0); hang(T, 1, 0, 0.615, 0, P.hy ?? 0, P.hp ?? 0, 0);
  hang(T, 2, 0, SHOULDER, -0.205, 0, L[0], L[1]); hang(T, 3, 2, -UPPER, 0, 0, L[2], L[3]); hang(T, 4, 0, SHOULDER, 0.205, 0, Q[0], -Q[1]); hang(T, 5, 4, -UPPER, 0, 0, Q[2], -Q[3]);
  const c = Math.cos(yaw), s = Math.sin(yaw); for (const [k, z, g, q] of [[6, -0.09, A, 1], [8, 0.09, B, -1]]) { stand(T, k, u - s * z, y - 0.03, v + c * z, yaw, g[0], q * g[2]); hang(T, k + 1, k, -THIGH, 0, 0, g[1], 0); }
  return T;
}

// the light at a point that looks along n: the lamps over the aircraft, the evening at the gate, the day at the door, and what comes back off the floor (three bytes, as the kept light is)
const pack = e => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, e) / 4) * 255)));
export function lightAt(p, n) {
  const up = 0.5 - 0.5 * n[1], e = [0.02 + 0.05 * up, 0.015 + 0.03 * up, 0.02 + 0.03 * up];
  for (const L of LAMPS) { const d = [L.x - p[0], L.y - p[1], L.z - p[2]], r2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, l = Math.sqrt(r2), c = (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / l, down = d[1] / l, t = Math.min(1, Math.max(0, (down - 0.70) / 0.22)); if (c > 0) e[0] += 124 * (0.035 + 0.965 * t * t * (3 - 2 * t)) * c / r2; }
  for (const L of TUBES) { const d = [L.x - p[0], L.y - p[1], L.z - p[2]], r2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 + 0.3, l = Math.sqrt(r2), c = (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / l; if (c > 0) e[0] += 124 * L.own * Math.max(0, 0.25 + 0.75 * d[1] / l) * c / r2; }
  for (const [ch, [a, b, h], z, s, k] of [[1, HALL.gate, HALL.z, -1, 0.9], [2, HALL.door, -HALL.z, 1, 1]]) for (let i = 0; i < 4; i++) for (const y of [h * 0.25, h * 0.75]) { const d = [a + (b - a) * (i + 0.5) / 4 - p[0], y - p[1], z - p[2]], r2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, l = Math.sqrt(r2), c = (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / l, f = -d[2] * s / l; if (c > 0 && f > 0) e[ch] += k * (b - a) * h / 8 * c * f * 3 / (Math.PI * (r2 + 1.5)); }
  return e.map(pack);
}
let made = null, part = null;
// all of them as one list of corners, in the way furnish() gives the hall's things, with their light in `lit`
export function crew() { while (!made) step(); return made; }
// behind the title, one man at a time (some 15 ms each on a slow machine; all six in the frame the hall is first seen in made it a long one)
export async function crewAhead(rest) { while (!made) { await rest(); if (!made) step(); } }
const byte = c => Math.max(0, Math.min(255, Math.round(255 * Math.pow(Math.max(0, c), 1 / 2.2))));
function step() {
  const out = part ??= { pos: [], nor: [], col: [], glow: [], idx: [], lit: [], men: 0 }; if (out.men >= FOLK.length) { made = out; return; }
  {
    const [trade, x, z, a, pose, k] = FOLK[out.men++];
    const B = builder(), K = kit(B, { at: (u, v) => ({ x: u, z: v }), heading: 0, height: 0 }); K.at(); folk(K, trade, { fine: 1, k, pose, hands: POSE[pose].hands });
    const T = bones(x, z, a, POSE[pose]), first = out.pos.length / 3;
    for (let i = 0; i < B.pos.length / 3; i++) {
      const b = B.bone[i] * 12, [px, py, pz] = B.pos.slice(i * 3, i * 3 + 3), [nx, ny, nz] = B.nor.slice(i * 3, i * 3 + 3), p = [], n = [];
      for (let r = 0; r < 12; r += 4) { p.push(T[b + r] * px + T[b + r + 1] * py + T[b + r + 2] * pz + T[b + r + 3]); n.push(T[b + r] * nx + T[b + r + 1] * ny + T[b + r + 2] * nz); }
      out.pos.push(...p); out.nor.push(...n); out.col.push(byte(B.tint[i * 4]), byte(B.tint[i * 4 + 1]), byte(B.tint[i * 4 + 2]), B.tint[i * 4 + 3] < 0 ? 150 : 30); out.glow.push(0, k, 0, 0); out.lit.push(...lightAt(p, n));
    }
    for (let i = 0; i < B.idx.length; i += 3) {      // (the airfield draws both sides of a face, the hall one: each is wound the way its corners look)
      const [a, b, c] = [first + B.idx[i], first + B.idx[i + 1], first + B.idx[i + 2]], P = out.pos, N = out.nor, u = [0, 1, 2].map(q => P[b * 3 + q] - P[a * 3 + q]), w = [0, 1, 2].map(q => P[c * 3 + q] - P[a * 3 + q]), m = [0, 1, 2].map(q => N[a * 3 + q] + N[b * 3 + q] + N[c * 3 + q]);
      if ((u[1] * w[2] - u[2] * w[1]) * m[0] + (u[2] * w[0] - u[0] * w[2]) * m[1] + (u[0] * w[1] - u[1] * w[0]) * m[2] < 0) out.idx.push(a, c, b); else out.idx.push(a, b, c);
    }
  }
}
