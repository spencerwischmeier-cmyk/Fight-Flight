// The Nettle's hard parts (round 15): the flat slots its hot air leaves by, its armour, its gun, the ring behind which the drums turn.
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { HUB } from './pa60-blades.js';

const { lerp } = K;

// A flat slot in the flank, looking back and a little outward: a long blister that grows out of the slab side and is cut off square,
// with a bare burnt lip and two vanes across its mouth. { skin, lip (burnt metal), dark }
const SLOT = { y: 0.46, high: 0.34, z0: 1.6, z1: 3.9, wide: 0.11 };
export function sideSlot({ body, sign }) {
  const n = K.GRADE.plain ? 10 : 18, out = z => body.fus(z).w;
  // the body's half-width falls away toward the tail while the blister runs on straight
  const xAt = z => lerp(out(SLOT.z0) - 0.09, 0.775, F.ramp(SLOT.z0 - 0.4, SLOT.z1, z)) , ring = (z, k, w = 1, dz = 0) => Array.from({ length: n + 1 }, (_, c) => {
    const a = 2 * Math.PI * c / n, ca = Math.cos(a), sa = Math.sin(a), e = v => Math.sign(v) * Math.pow(Math.abs(v), 0.5);
    return [sign * (xAt(z) + e(ca) * SLOT.wide * k * w), SLOT.y + e(sa) * SLOT.high * k, z + dz * ca];
  });
  const mid = [sign * 0.78, SLOT.y, 3.0], uv = (x, y, z) => (y > SLOT.y ? F.uvTop : F.uvBottom)(x, z);
  const skin = [K.surface([ring(SLOT.z0, 0.3, 0.4), ring(2.1, 0.62, 0.62), ring(2.6, 0.88, 0.86), ring(3.1, 1, 0.97), ring(3.62, 1.03, 1.02)], uv, null, mid)];
  // (where it grows out of the flank its light is the flank's own, and turns to its own over a hand's breadth: no crease along the join)
  { const P = skin[0].attributes.position, N = skin[0].attributes.normal; for (let i = 0; i < P.count; i++) { const z = P.getZ(i), k = 0.85 * (1 - F.ramp(0.0, 0.1, Math.abs(P.getX(i)) - out(z))), n = [N.getX(i) * (1 - k) + sign * k, N.getY(i) * (1 - k), N.getZ(i) * (1 - k)], l = Math.hypot(...n) || 1; N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l); } }
  const heat = () => [0.855, 0.975];          // the burnt metal on the paint sheet
  const lip = [K.surface([ring(3.6, 0.99, 0.97), ring(3.625, 1.045, 1.06), ring(SLOT.z1 - 0.02, 1.02, 1.03, -0.05), ring(SLOT.z1, 0.985, 0.95, -0.05), ring(SLOT.z1 - 0.02, 0.94, 0.82, -0.05), ring(3.5, 0.92, 0.78)], heat, null, mid, false, 3)];
  const dark = [K.surface([ring(3.5, 0.92, 0.78), ring(3.3, 0.88, 0.7), ring(3.25, 0.03, 0.03)], K.DARK_UV, null, mid, true)];
  if (!K.GRADE.plain) for (const k of [-0.36, 0, 0.36]) {          // the vanes that turn the air back along the body
    const y = SLOT.y + k * SLOT.high * 1.0, x0 = 0.775 - SLOT.wide * 0.86, x1 = 0.775 + SLOT.wide * 0.86;
    for (const f of [1, -1]) lip.push(K.surface([3.5, SLOT.z1 - 0.05].map((z, i) => [x0, x1].map((x, j) => [sign * x, y + f * 0.006 - i * 0.012, z - j * 0.05 * i])), heat, [0, f, 0]));
  }
  return { skin, lip, dark };
}

// The armour: flat plates 3 cm thick bolted to the slab sides round the pilot, corners cut off, edges bevelled and worn. Each is
// [front, back, foot, top] in metres; `flank(z, y)` finds the body's side at that height.
const PLATES = [[-5.5, -4.5, -0.66, -0.3], [-4.44, -3.36, -0.66, 0.3], [-3.3, -2.3, -0.66, 0.4], [-2.24, -1.5, -0.62, 0.4]];
const CUT = 0.11, BEVEL = 0.03;
export function armour({ body, sign, belly }) {
  const flank = (z, y) => { const f = body.sec(z), up = y > f.yc, h = K.clamp(up ? (y - f.yc) / (f.yt - f.yc) : (f.yc - y) / (f.yc - f.yb), 0, 0.99), [a, b] = up ? [f.a, f.b] : belly; return f.w * Math.pow(1 - Math.pow(h, 1 / b), 1 / a); };
  const facing = (z, y) => { const d = 0.02, x = flank(z, y), v = [1, -(flank(z, y + d) - x) / d, -(flank(z + d, y) - x) / d], l = Math.hypot(...v); return v.map(q => q / l); };
  const on = (z, y, h) => { const n = facing(z, y); return [sign * (flank(z, y) + n[0] * h), y + n[1] * h, z + n[2] * h]; };
  const skin = [], dark = [];
  PLATES.forEach(([z0, z1, y0, y1], i) => {
    const t = 0.028 + 0.006 * (i % 2), zs = [z0, z0 + BEVEL, z0 + CUT, z1 - CUT, z1 - BEVEL, z1], cut = z => Math.max(0, CUT - Math.min(z - z0, z1 - z));
    // (in two halves that meet at the body's own edge, each in its sheet's paint, laid out flat: seen from above a slab side is a line, and the paint on it smeared)
    const seam = body.sec((z0 + z1) / 2).yc, split = seam > y0 + 0.1 && seam < y1 - 0.1, flat = up => (x, y, z) => { const o = K.clamp(Math.abs(x) - 0.03 - (up ? 0.32 : 0.75) * Math.abs(y - seam), 0.02, 2) * sign; return (up ? F.uvTop : F.uvBottom)(o, z); };
    const half = (from, to, up) => skin.push(K.surface(zs.map((z, r) => { const a = y0 + cut(z), b = y1 - cut(z), e = r && r < zs.length - 1 ? t : -0.006; const col = [[a, -0.006], [a + BEVEL, e], [split ? seam : (a + b) / 2, e], [b - BEVEL, e], [b, -0.006]]; return col.slice(from, to).map(([y, h]) => on(z, y, h)); }), flat(up), [sign, 0, 0]));
    if (split) { half(0, 3, false); half(2, 5, true); } else half(0, 5, (y0 + y1) / 2 > seam);
    // (sooty steel, not black: from ahead rows of black dots glittered)
    const bolt = (z, y) => { const r = 0.013; skin.push(K.surface([[on(z - r, y, t + 0.003), on(z, y + r, t + 0.003)], [on(z, y - r, t + 0.003), on(z + r, y, t + 0.003)]], () => [0.665, 0.975], [sign, 0, 0])); };
    for (const k of [0.14, 0.5, 0.86]) for (const y of [y0 + 0.08, y1 - 0.08]) bolt(lerp(z0, z1, k), y);
    if (y1 - y0 > 0.5) for (const z of [z0 + 0.07, z1 - 0.07]) bolt(z, (y0 + y1) / 2);
  });
  return { skin, dark };
}

// The gun: a long blister under the chin, right of the middle line, and six barrels in a ring in a clamp
export function gunPack({ body }) {
  const x = 0.25, y = -0.84, tip = -6.95, skin = [K.pod({ x, y, rx: 0.17, ry: 0.17, n: 14, uvTop: F.uvBottom, uvBottom: F.uvBottom, stations: [[-6.42, 0.62], [-6.36, 0.8], [-6.1, 0.98], [-5.75, 1], [-5.35, 0.75], [-5.08, 0.05]] })];
  const dark = [F.barrel(x, y, tip + 0.12, -6.3, 0.032, 8), F.barrel(x, y, tip + 0.2, tip + 0.235, 0.098, 14), F.barrel(x, y, -6.46, -6.4, 0.112, 14)];
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; dark.push(F.barrel(x + Math.cos(a) * 0.066, y + Math.sin(a) * 0.066, tip, -6.3, 0.024, 7)); }
  return { skin, dark };
}

// The sighting ball under the chin, left of the middle line (the gun is on the right): a short collar, and a ball with a flat window of
// gold-coated glass that looks ahead and down
export function eyeBall() {
  const x = -0.24, y = -0.79, z = -6.12, r = 0.135, n = 12, at = (a, b, R) => [x + Math.cos(a) * Math.cos(b) * R, y - Math.sin(b) * R, z + Math.sin(a) * Math.cos(b) * R], ring = (b, R) => Array.from({ length: n + 1 }, (_, i) => at(2 * Math.PI * i / n, b, R));
  const cup = K.surface([[0.16, 1.28], [-0.02, 1.22], [-0.035, 1.02]].map(([dy, k]) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [x + Math.cos(a) * r * k, y + dy, z + Math.sin(a) * r * k]; })), (px, py, pz) => F.uvBottom(px, pz), null, [x, y + 0.05, z]);
  const ball = K.surface([0.1, 0.55, 1.0, 1.56].map(b => ring(b, r)), K.DARK_UV, null, [x, y, z]), d = [0, -0.42, -0.907], u = [0, 0.907, -0.42], c = [x + d[0] * r * 0.93, y + d[1] * r * 0.93, z + d[2] * r * 0.93];
  const disc = (R, o) => Array.from({ length: 11 }, (_, i) => { const a = 2 * Math.PI * i / 10; return [c[0] + Math.cos(a) * R + d[0] * o, c[1] + u[1] * Math.sin(a) * R + d[1] * o, c[2] + u[2] * Math.sin(a) * R + d[2] * o]; });
  return { skin: [cup, K.surface([disc(0.066, 0.012), disc(0.002, 0.012)], () => [0.915, 0.975], d)], dark: [ball, K.surface([disc(0.086, -0.02), disc(0.08, 0.014), disc(0.064, 0.014)], K.DARK_UV, d)] };
}

// The ring the body ends in: a turned steel band over the seam, and the dark slit the front drum turns behind
export function collar({ z }) {
  const n = K.GRADE.plain ? 14 : 32, ring = (zz, r) => Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n; return [Math.cos(a) * r, HUB.y + Math.sin(a) * r, zz]; });
  return [K.surface([[z - 0.23, 0.5], [z - 0.215, 0.578], [z - 0.2, 0.584], [z - 0.02, 0.56], [z + 0.045, 0.528], [z + 0.05, 0.51], [z + 0.03, 0.4]].map(([a, r]) => ring(a, r)), () => [0.605, 0.975], null, [0, HUB.y, z - 0.1])];
}
