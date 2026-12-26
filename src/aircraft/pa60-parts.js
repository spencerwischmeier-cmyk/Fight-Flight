// The Nettle's hard parts (round 15): the flat slots its hot air leaves by, its armour, its gun, the ring behind which the drums turn.
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { plate } from './vents.js';
import { HUB } from './pa60-blades.js';

const { lerp } = K;

// A flat slot in the flank, looking back and a little outward: a long blister that grows out of the slab side and is cut off square,
// with a bare burnt lip and two vanes across its mouth. { skin, lip (in the pipes' metal), dark }
const SLOT = { y: 0.46, high: 0.27, z0: 1.75, z1: 3.86, wide: 0.115 };
export function sideSlot({ body, sign, far = false }) {
  const n = far ? 6 : K.GRADE.plain ? 10 : 18, out = z => body.fus(z).w, C = z => out(z) - 0.02 + 0.075 * F.ramp(SLOT.z0, SLOT.z1, z);
  // the body's half-width falls away toward the tail while the blister runs on straight
  const xAt = z => lerp(out(SLOT.z0) - 0.09, 0.775, F.ramp(SLOT.z0 - 0.4, SLOT.z1, z)) , ring = (z, k, w = 1, dz = 0) => Array.from({ length: n + 1 }, (_, c) => {
    const a = 2 * Math.PI * c / n, ca = Math.cos(a), sa = Math.sin(a), e = v => Math.sign(v) * Math.pow(Math.abs(v), 0.62);
    return [sign * (xAt(z) + e(ca) * SLOT.wide * k * w), SLOT.y + e(sa) * SLOT.high * k, z + dz * ca];
  });
  const mid = [sign * 0.78, SLOT.y, 3.0], uv = (x, y, z) => (y > SLOT.y ? F.uvTop : F.uvBottom)(x, z);
  const skin = [K.surface([ring(SLOT.z0, 0.3, 0.4), ring(2.1, 0.62, 0.62), ring(2.6, 0.88, 0.86), ring(3.1, 1, 0.97), ring(3.62, 1.03, 1.02)], uv, null, mid)];
  const heat = (x, y, z, v, u) => [0.03 + 0.04 * Math.abs(((u * 5) % 1) * 2 - 1), lerp(0.5, 0.92, v)];
  const lip = [K.surface([ring(3.6, 0.99, 0.97), ring(3.625, 1.045, 1.06), ring(SLOT.z1 - 0.02, 1.02, 1.03, -0.05), ring(SLOT.z1, 0.985, 0.95, -0.05), ring(SLOT.z1 - 0.02, 0.94, 0.82, -0.05), ring(3.5, 0.92, 0.78)], heat, null, mid, false, 3)];
  const dark = [K.surface([ring(3.5, 0.92, 0.78), ring(3.3, 0.88, 0.7), ring(3.25, 0.03, 0.03)], K.DARK_UV, null, mid, true)];
  if (!far && !K.GRADE.plain) for (const k of [-0.36, 0, 0.36]) {          // the vanes that turn the air back along the body
    const y = SLOT.y + k * SLOT.high * 1.0, x0 = 0.775 - SLOT.wide * 0.86, x1 = 0.775 + SLOT.wide * 0.86;
    for (const f of [1, -1]) lip.push(K.surface([3.5, SLOT.z1 - 0.05].map((z, i) => [x0, x1].map((x, j) => [sign * x, y + f * 0.006 - i * 0.012, z - j * 0.05 * i])), () => [0.05, 0.9], [0, f, 0]));
  }
  return { skin, lip, dark };
}

// The armour: thick plates bolted to the slab sides round the pilot and the gun's drum, each a separate slab with worn bevelled edges, and a
// belly pan under them. `proud`: how far they stand off the skin.
const PLATES = [[-6.0, -5.62, -50, -4, 0.02], [-5.58, -4.42, -58, 2, 0.032], [-4.38, -3.2, -58, 4, 0.032], [-3.16, -2.05, -58, 4, 0.028]];
export const armour = ({ body, sign, uv }) => PLATES.map(([z0, z1, a0, a1, proud]) => plate({ body, sign, z0, z1, a0, a1, proud, bevel: 0.05, uv, across: 3, along: 1 }));

// The gun: a long blister under the chin, right of the middle line, and six barrels in a ring in a clamp
export function gunPack({ body }) {
  const x = 0.25, y = -0.84, tip = -6.95, skin = [K.pod({ x, y, rx: 0.17, ry: 0.17, n: 14, uvTop: F.uvBottom, uvBottom: F.uvBottom, stations: [[-6.42, 0.62], [-6.36, 0.8], [-6.1, 0.98], [-5.75, 1], [-5.35, 0.75], [-5.08, 0.05]] })];
  const dark = [F.barrel(x, y, tip + 0.12, -6.3, 0.032, 8), F.barrel(x, y, tip + 0.2, tip + 0.235, 0.098, 14), F.barrel(x, y, -6.46, -6.4, 0.112, 14)];
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; dark.push(F.barrel(x + Math.cos(a) * 0.066, y + Math.sin(a) * 0.066, tip, -6.3, 0.024, 7)); }
  return { skin, dark };
}

// The ring the body ends in: a turned steel band over the seam, and the dark slit the front drum turns behind
export function collar({ z }) {
  const n = K.GRADE.plain ? 14 : 32, ring = (zz, r) => Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n; return [Math.cos(a) * r, HUB.y + Math.sin(a) * r, zz]; });
  return [K.surface([[z - 0.22, 0.5], [z - 0.2, 0.546], [z - 0.02, 0.542], [z + 0.045, 0.522], [z + 0.05, 0.505], [z + 0.03, 0.4]].map(([a, r]) => ring(a, r)), (x, y, zz) => (y > HUB.y ? F.uvTop : F.uvBottom)(x, zz), null, [0, HUB.y, z - 0.1])];
}

// Rows of fasteners where the plates are bolted and the engine's doors shut: tiny dark squares, all in the one dark piece
export function fasteners({ body, sign }) {
  const out = [], dot = (z, a) => { const r = 0.011, w = body.fus(z).w, p = b => { const x = w * Math.cos(b[1]), y = Math.sin(b[1]) > 0 ? body.topY(b[0], x) : body.bottomY(b[0], x), n = K.bodyNormal(body, b[0], b[1]); return [sign * (x + n[0] * 0.036), y + n[1] * 0.036, b[0] + n[2] * 0.036]; }, da = r / w; const n = K.bodyNormal(body, z, a); out.push(K.surface([[p([z - r, a - da]), p([z - r, a + da])], [p([z + r, a - da]), p([z + r, a + da])]], K.DARK_UV, [sign * n[0], n[1], n[2]])); };
  for (const [z0, z1, a0, a1] of PLATES.slice(1)) for (const t of [0.07, 0.36, 0.64, 0.93]) for (const a of [a0 + 7, a1 - 6]) dot(lerp(z0, z1, t), a * K.DEG);
  return out;
}
