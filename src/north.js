// Hoarfell, the cold north: a country of its own at the far corner of the world, 42 km from the start. Snow mountains with
// bare dark faces, a fjord wide enough to fly down (the Long Sound), a glacier that comes down to its head and breaks off
// there, icebergs outside its mouth, drift ice, a small harbour town (Candle Bay) and a station on a shelf over the ice (Farwatch).
//
// The ground is part of the island's grid of heights like any other (island-shape.js asks northHeight below); the icebergs stand
// in the water between the grid's points, so bergAt() says how high each is, and heightAt counts them. Plain numbers and
// shapes only: tools/scenerynorthtest.node.mjs runs all of it in Node. Everything is in the country's own metres from its middle.
import { through, across } from './gorge.js';
import { AIR_GLSL } from './air.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (d, W = 65536) => d - W * Math.round(d / W);

// Its middle is more than 30 km from every other island's, both ways round the world, and its whole square is on this side of the seam.
export const NORTH = { name: 'Hoarfell', x: 60480, z: 9980, size: 10080, n: 240, seed: 97, peak: 1330, land: 4900 };

// ---- the Long Sound: [x, z, half the width of the water] from the open sea in the south-west to the ice at its head
const SOUND = through([[-5300, 4150], [-4200, 3350], [-3150, 2750], [-2050, 2420], [-1000, 1830], [-250, 900], [450, 100], [1350, -480], [2150, -960]],
  [800, 560, 330, 290, 270, 280, 300, 430, 600]);
// the glacier: from the ice cliff at the head up to the snowfield between the peaks, and the height of its surface
const ICE = through([[2330, -1080], [2480, -1720], [2120, -2380], [1330, -2700], [420, -2560]], [560, 430, 380, 420, 640]);
const ICE_TOP = [58, 130, 270, 440, 640], ICE_KNOTS = [0, 0.24, 0.47, 0.71, 1];
const iceTop = t => { let k = 0; while (k < 3 && t > ICE_KNOTS[k + 1]) k++; const f = smooth(0, 1, (t - ICE_KNOTS[k]) / (ICE_KNOTS[k + 1] - ICE_KNOTS[k])), g = (t - ICE_KNOTS[k]) / (ICE_KNOTS[k + 1] - ICE_KNOTS[k]); return ICE_TOP[k] + (ICE_TOP[k + 1] - ICE_TOP[k]) * (0.35 * f + 0.65 * g); };

// How far a point is outside the edge of a line (below 0: inside it), and how far along; 1e9 anywhere further than `reach`.
// Each 300 m square keeps the lengths of line that can matter to it.
const SQ = 300;
function field(L, reach) {
  const squares = new Map();
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1], b = L[i], far = reach + Math.max(a[2], b[2]);
    const seg = [a[0], a[1], b[0] - a[0], b[1] - a[1], a[2], b[2] - a[2], 1 / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), i - 1];
    for (let j = Math.floor((Math.min(a[1], b[1]) - far) / SQ); j <= (Math.max(a[1], b[1]) + far) / SQ; j++)
      for (let k = Math.floor((Math.min(a[0], b[0]) - far) / SQ); k <= (Math.max(a[0], b[0]) + far) / SQ; k++) { const key = j * 1000 + k; if (!squares.has(key)) squares.set(key, []); squares.get(key).push(seg); }
  }
  const out = { d: 1e9, t: 0 };
  return (x, z) => {
    const list = squares.get(Math.floor(z / SQ) * 1000 + Math.floor(x / SQ));
    out.d = 1e9;
    if (list) for (let i = 0; i < list.length; i++) {
      const s = list[i], ax = x - s[0], az = z - s[1], t = clamp((ax * s[2] + az * s[3]) * s[6], 0, 1), ex = ax - s[2] * t, ez = az - s[3] * t;
      const d = Math.sqrt(ex * ex + ez * ez) - s[4] - s[5] * t;
      if (d < out.d) { out.d = d; out.t = (s[7] + t) / (L.length - 1); }
    }
    return out;
  };
}
const toSound = field(SOUND, 900), toIce = field(ICE, 900);

// Sharp crests with smaller ones running down from them. Each size is turned a good way round from the one before, so that no
// line of the noise's own squares is left to be seen. 0 to about 1
function crests(x, z, s, noise, octaves) {
  let sum = 0, amp = 0.5, w = 1;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(noise(x, z, s + i * 31)); n *= n;
    sum += n * amp * w; w = clamp(n * 1.8, 0, 1); amp *= 0.5;
    const u = (x * 0.7986 - z * 0.6018) * 2.05 + 3.7; z = (x * 0.6018 + z * 0.7986) * 2.05 - 1.9; x = u;
  }
  return sum;
}

// ---- level ground for what is built: the middle of the shore, which way is inland, the level, half sizes, how far in its middle is
const shoreOf = (k, side, back) => { const p = SOUND[k], [nx, nz] = across(SOUND, k); return { x: p[0] + nx * side * (p[2] + back), z: p[1] + nz * side * (p[2] + back), inland: Math.atan2(nz * side, nx * side) }; };
const nearest = (x, z) => { let b = 0, m = 1e9; SOUND.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; b = i; } }); return b; };
export const TOWN = { name: 'Candle Bay', ...shoreOf(nearest(-2300, 2500), 1, 24), height: 6, along: 230, across: 95, mid: 95, skirt: 190 };
// (its streets are not straight: they follow the shore, by so many metres inland at u along it: north-built.js, and the trodden snow in north-ground.js)
export const townBend = u => 9 * Math.sin(u / 57 + 0.8) + 4 * Math.sin(u / 23);
export const STATION = { name: 'Farwatch', ...shoreOf(nearest(560, 20), 1, 130), height: 64, along: 150, across: 85, mid: 85, skirt: 170 };
// Thole, a few houses and a church on the shelf under the west wall, and the one road there is: from the cove in the north past the village and down to the plain (what missions drive along it: mission-cornice.js)
export const THOLE = { name: 'Thole', x: -3215, z: -1740, inland: 0 };
export const ROAD = [[-3366, -3020], [-3369, -2934], [-3415, -2848], [-3445, -2762], [-3434, -2676], [-3410, -2590], [-3384, -2504], [-3369, -2418], [-3383, -2332], [-3404, -2246], [-3430, -2160], [-3460, -2074], [-3452, -1988], [-3432, -1902], [-3402, -1816], [-3364, -1730], [-3325, -1644], [-3286, -1558], [-3256, -1472], [-3271, -1386], [-3286, -1300], [-3275, -1214], [-3263, -1128], [-3274, -1042], [-3234, -956], [-3223, -870], [-3200, -784], [-3189, -698], [-3164, -612], [-3155, -526], [-3091, -440], [-3071, -354], [-3007, -268], [-2937, -182], [-2888, -96], [-2838, -10], [-2805, 76], [-2758, 162], [-2679, 248], [-2577, 334], [-2464, 420]];
const PADS = [TOWN, STATION].map(t => { const c = Math.cos(t.inland), s = Math.sin(t.inland); return { x: t.x + c * t.mid, z: t.z + s * t.mid, c, s, h: t.height, a: t.along + 40, b: t.across + 40, skirt: t.skirt }; });      // (a cell of the grid more than is built on)

// The hidden harbour's shore (harbour.js), under the wall on the far side, where no chart has one: deep water up to its quay, a strip a hundred metres wide,
// the wall behind it. The harbour's own numbers: u east, v south of the middle of its bay. (It is laid where the sea was: the worn ground's pictures say "flat" there.)
export const HAVEN = { x: 6470, z: 300 };
function haven(u, v, h) {
  const k = smooth(-1000, -790, v) * (1 - smooth(2140, 2380, v)); if (k <= 0) return h;
  const d = -1985 - 62 * smooth(600, 1500, v) - u;          // (metres inland of the water's edge)
  const to = d < 0 ? Math.min(h, Math.max(-40, -1.5 + d * 0.3)) : Math.max(Math.min(h, 3.4 + d * 3.4), 2.6 + Math.min(44, Math.max(0, d - 90) * 0.45));
  return h + (to - h) * k;
}

// The height of the ground, and how much of it is ice (northHeight.ice, 0 to 1). `fbm` and `noise` are island-shape.js's own.
export function northHeight(x, z, s, fbm, noise) {
  northHeight.ice = 0;
  if (Math.hypot(x / 4500, z / 4250) > 1.28) return -40;
  const wx = x + 420 * fbm(x / 1900, z / 1900, s + 1, 3), wz = z + 420 * fbm(x / 1900, z / 1900, s + 2, 3);
  const coast = 1 - Math.hypot(wx / 4500, wz / 4250) + 0.13 * fbm(x / 1050, z / 1050, s + 3, 4);
  let h;
  if (coast <= 0) h = Math.max(coast * 190, -40);
  else {
    const inland = smooth(-0.04, 0.30, coast);
    const a = wx * 0.88 + wz * 0.47, b = wz * 0.88 - wx * 0.47, big = crests(a / 2150 + 5.2, b / 2150 + 1.7, s + 5, noise, 7), arm = crests(b / 820 + 2.2, a / 820 + 8.1, s + 6, noise, 5);
    // (the great crests stand far above the valleys between them, and lesser ones run down their sides)
    h = 50 * smooth(0, 0.04, coast) + inland * (Math.pow(big, 2.3) * 2350 + (0.25 + big) * Math.pow(arm, 1.6) * 520 + 60);
    if (h > 1000) h = 1000 + 380 * (1 - Math.exp(-(h - 1000) / 380));      // (nothing stands higher than the bottom of the clouds)
    h = Math.max(h, 4);
  }
  // the fjord: deep water, a foot of stones, a wall that leans back as it climbs, and hanging gullies down it
  const S = toSound(x, z), ds = S.d;
  let w = 1e9;
  if (ds < 900) {
    if (ds < 0) w = Math.max(-40, -2 + ds * 0.3);
    else {
      const gully = crests(x / 430, z / 430, s + 12, noise, 3), d = Math.max(0, ds + 70 * (gully - 0.45) * smooth(20, 160, ds));
      w = -2 + 9 * Math.min(1, d / 22) + 560 * (1 - Math.exp(-Math.max(0, d - 16) / 270)) + 0.55 * d;
      w += 1e4 * smooth(760, 900, ds);
    }
    h = Math.min(h, w);
  }
  // the glacier: a slow river of ice in a valley of its own, higher in the middle, which breaks off where the water begins
  const G = toIce(x, z);
  if (G.d < 850 && ds > 0) {
    G.d += 150 * fbm(x / 520, z / 520, s + 23, 3) * smooth(0, 0.2, G.t);
    const top = iceTop(G.t) + 14 * fbm(x / 170, z / 170, s + 21, 2);
    if (G.d < 0) { const e = clamp(1 + G.d / 420, 0, 1); h = top + 22 * (1 - e * e); northHeight.ice = smooth(0, -40, G.d); }
    else { const up = top + 6 + 260 * (1 - Math.exp(-G.d / 190)) + 0.7 * G.d + 1e4 * smooth(560, 700, G.d); h = Math.max(Math.min(h, up), top - 12 - G.d * 1.1); }
  }
  for (const p of PADS) {
    const dx = x - p.x, dz = z - p.z, u = Math.abs(-dx * p.s + dz * p.c) - p.a, v = Math.abs(dx * p.c + dz * p.s) - p.b, out = Math.hypot(Math.max(u, 0), Math.max(v, 0));
    if (out < p.skirt && ds > -10) h += (p.h - h) * (1 - smooth(0, p.skirt, out));
  }
  if (x > 3900 && z > -720) h = haven(x - HAVEN.x, z - HAVEN.z, h);
  return h;
}

// ---- icebergs. Each is a ring of corners round its middle: `r` metres to the waterline there and `top` the height of its edge,
// and the height of the middle. What is drawn and what is solid come from the same few numbers.
const K = 14, STEP = 6.2832 / K, SIN = Math.sin(STEP), SHOULDER = 0.86, INNER = 0.45;
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function makeBerg(x, z, size, tall, kind, seed) {
  const rnd = mulberry(seed * 7919 + 13), lean = rnd() * 6.283, long = 0.72 + 0.5 * rnd(), turn = rnd() * 6.283, r = [], top = [], mid = [];
  for (let k = 0; k < K; k++) {
    const a = k / K * 6.2832, e = Math.hypot(Math.cos(a - turn) * long, Math.sin(a - turn) / long), slope = 0.5 + 0.5 * Math.cos(a - lean);
    const bite = rnd();                                     // (a bay where a piece has fallen out, a corner that has stayed; not in the glacier's front, which stands shoulder to shoulder)
    r.push(size * (seed >= 900 ? 0.94 + 0.2 * bite : bite < 0.24 ? 0.66 + 0.5 * bite : 0.86 + 0.28 * bite) / Math.max(0.6, e));
    if (kind === 0) { const low = 0.74 + 0.32 * slope; top.push(tall * (low - 0.05 + 0.13 * rnd())); mid.push(tall * (low + 0.08 * rnd())); }      // flat-topped, a little tipped
    else if (kind === 1) { const s = 0.16 + 0.60 * slope * slope + 0.12 * rnd(); top.push(tall * s); mid.push(tall * (0.45 + 0.75 * slope * slope)); }  // a wedge, one peak
    else { const s = Math.abs(Math.cos(a - lean)); top.push(tall * (0.12 + 0.62 * s + 0.16 * rnd())); mid.push(tall * (0.20 + 0.85 * s * s)); }          // two horns with a low saddle between
  }
  return { x, z, r, top, mid, peak: tall * (kind === 0 ? 0.94 : kind === 1 ? 0.8 : 0.3), reach: Math.max(...r), kind };
}
// (the big ones stand in a field outside the mouth with 260 m and more of water between any two: room for a wing and a turn; small ones in the Sound)
export const BERGS = [
  [-4500, 2150, 170, 58, 0], [-4980, 2900, 120, 66, 1], [-4380, 2850, 74, 46, 2], [-3720, 4080, 150, 72, 1], [-3180, 4350, 210, 46, 0], [-4460, 4640, 130, 82, 2],
  [-3820, 4780, 80, 38, 1], [-2480, 4520, 110, 60, 1], [-4960, 3800, 88, 44, 0], [-4900, 1450, 105, 70, 2], [-2860, 4860, 70, 34, 2], [-4080, 3520, 58, 36, 1], [-4420, 3950, 66, 30, 0], [-1850, 4700, 150, 40, 0],
  [-2700, 2570, 34, 17, 1], [-1420, 2040, 40, 22, 2], [-360, 1160, 36, 18, 1], [330, 330, 44, 26, 1], [1130, -560, 60, 34, 2], [1500, -190, 46, 24, 1], [1850, -760, 78, 38, 0], [1500, -820, 38, 20, 1],
].map((b, i) => makeBerg(...b, i + 1));
// the front of the glacier: towers of ice along the edge of the water, leaning on the ice behind
export const FRONT = (() => {
  const out = [], rnd = mulberry(4242), c = SOUND[SOUND.length - 1];
  for (let a = -2.6; a < 0.9; a += 0.088) {                 // round the end of the Sound, where ice stands behind the water
    const x = c[0] + Math.cos(a) * (c[2] + 16), z = c[1] + Math.sin(a) * (c[2] + 16);
    if (toIce(x + Math.cos(a) * 60, z + Math.sin(a) * 60).d > -20) continue;
    out.push(makeBerg(x + (rnd() - 0.5) * 22, z + (rnd() - 0.5) * 22, 42 + rnd() * 17, 56 + rnd() * 24, rnd() < 0.88 ? 0 : 1, 900 + out.length)); out[out.length - 1].front = a;      // (which way the ice lies behind it)
  }
  return out;
})();
const ALL = [...BERGS, ...FRONT], bergSquares = new Map();
for (const b of ALL) for (let j = Math.floor((b.z - b.reach) / SQ); j <= (b.z + b.reach) / SQ; j++) for (let k = Math.floor((b.x - b.reach) / SQ); k <= (b.x + b.reach) / SQ; k++) { const key = j * 1000 + k; if (!bergSquares.has(key)) bergSquares.set(key, []); bergSquares.get(key).push(b); }
// How high the ice stands at a point (0: open water).
export function bergAt(x, z) {
  const list = bergSquares.get(Math.floor(z / SQ) * 1000 + Math.floor(x / SQ));
  if (!list) return 0;
  let best = 0;
  for (const b of list) {
    const dx = x - b.x, dz = z - b.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d >= b.reach) continue;
    let a = Math.atan2(dz, dx) / 6.2832 * K; if (a < 0) a += K;
    // (where the line from the middle crosses the straight edge between two corners: how far along it, and how far out)
    const k = Math.floor(a) % K, q = (k + 1) % K, phi = (a - Math.floor(a)) * STEP, s0 = b.r[k] * Math.sin(phi), s1 = b.r[q] * Math.sin(STEP - phi), f = s0 / (s0 + s1), mix = l => l[k] * (1 - f) + l[q] * f;
    const t = d * (s0 + s1) / (b.r[k] * b.r[q] * SIN);
    if (t >= 1) continue;
    const y = t > SHOULDER ? mix(b.top) * (1 - t) / (1 - SHOULDER) : t > INNER ? mix(b.mid) + (mix(b.top) - mix(b.mid)) * (t - INNER) / (SHOULDER - INNER) : b.peak + (mix(b.mid) - b.peak) * t / INNER;
    if (y > best) best = y;
  }
  return best;
}
// Their shape: flat faces, each with its own light; below the water a foot of ice that shows pale through it. { pos, nor, shade, ice, idx }
export function bergMesh() {
  const pos = [], nor = [], shade = [], ice = [], at = [];
  let foot = null;                                          // where the berg being made stands, for the hills' shadow on it
  const tri = (a, b, c, open, round) => {      // (round: the lean of its three corners, shared with the faces beside it: half of that goes into its light, or a berg was cut out of card)
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const l = Math.hypot(nx, ny, nz) || 1;
    [a, b, c].forEach((p, i) => { pos.push(p[0], p[1], p[2]); const r = round?.[i], x = nx / l + (r ? 1.3 * r[0] : 0), y = ny / l + (r ? 1.3 * r[1] : 0), z = nz / l + (r ? 1.3 * r[2] : 0), m = Math.hypot(x, y, z) || 1; nor.push(x / m, y / m, z / m); shade.push(255, open); ice.push(255); at.push(foot); });
  };
  for (const b of ALL) {
    foot = [b.x, b.z];
    const on = (k, t, y) => { const a = (k % K) / K * 6.2832, q = b.r[k % K] * t; return [b.x + Math.cos(a) * q, y, b.z + Math.sin(a) * q]; };
    // (the lean of each side, and of each corner between two of them)
    const lean = Array.from({ length: K }, (_, k) => { const s0 = on(k, SHOULDER, b.top[k]), s1 = on(k + 1, SHOULDER, b.top[(k + 1) % K]), w0 = on(k, 1, 0), x1 = s1[0] - s0[0], y1 = s1[1] - s0[1], z1 = s1[2] - s0[2], x2 = w0[0] - s0[0], y2 = w0[1] - s0[1], z2 = w0[2] - s0[2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], l = Math.hypot(...n) || 1; return n.map(v => v / l); });
    const corner = Array.from({ length: K }, (_, k) => { const u = lean[(k + K - 1) % K], v = lean[k], n = [u[0] + v[0], u[1] + v[1], u[2] + v[2]], l = Math.hypot(...n) || 1; return n.map(x => x / l); });
    for (let k = 0; k < K; k++) {
      const q = k + 1, c0 = corner[k], c1 = corner[q % K], m0 = b.mid[k], m1 = b.mid[q % K], t0 = b.top[k], t1 = b.top[q % K];
      const c = [b.x, b.peak, b.z], i0 = on(k, INNER, m0), i1 = on(q, INNER, m1), s0 = on(k, SHOULDER, t0), s1 = on(q, SHOULDER, t1), w0 = on(k, 1, 0), w1 = on(q, 1, 0), d0 = on(k, 1.22, -9), d1 = on(q, 1.22, -9);
      const up = b.kind ? [[0, 1, 0], [0, 1, 0], [0, 1, 0]] : undefined; tri(c, i1, i0, 255, up && [[0, 0.5, 0], c1, c0].map((v, i) => i ? [0.35 * v[0], 0.6, 0.35 * v[2]] : v)); tri(i0, i1, s0, 245, up); tri(i1, s1, s0, 245, up); tri(s0, s1, w0, 215, [c0, c1, c0]); tri(s1, w1, w0, 215, [c1, c1, c0]); if (!b.front || Math.cos((k + 0.5) / K * 6.2832 - b.front) < 0.35) { tri(w0, w1, d0, 190); tri(w1, d1, d0, 190); }      // (the foot of a tower of the glacier stands in its ice, but for the side to the water)
    }
  }
  const idx = new Uint16Array(pos.length / 3); for (let i = 0; i < idx.length; i++) idx[i] = i;
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), shade: new Uint8Array(shade), ice: new Uint8Array(ice), at, idx };
}

// ---- drift ice: flat plates on the water, thick under the glacier, in lanes down the Sound, in a wide tongue among the bergs.
// How much of the water is covered (0 to 1) at a point; `high` is the ground there.
export function driftAt(x, z, high) {
  if (high > -1.5) return 0;
  const S = toSound(x, z);
  let k = 0;
  if (S.d < 0) k = 0.16 + 0.62 * smooth(0.70, 0.97, S.t) + 0.14 * Math.sin(S.t * 41) + 0.10 * smooth(-60, -10, S.d);
  k = Math.max(k, 0.62 * smooth(2300, 500, Math.hypot(x + 4300, z - 3300)) * (0.75 + 0.45 * Math.sin(x / 520 + z / 760)));
  for (const b of BERGS) k = Math.max(k, 0.55 * smooth(b.reach * 2.6 + 60, b.reach * 1.1, Math.hypot(x - b.x, z - b.z)));
  return clamp(k, 0, 0.85) * smooth(-1.5, -4, high) * smooth(5000, 4500, Math.max(Math.abs(x), Math.abs(z)));
}
// Only the squares with ice in them: { pos (x, how much, z), idx }
export function driftMesh(depthAt, cell = 180) {
  const pos = [], idx = [], n = Math.floor(10000 / cell), half = n * cell / 2, id = new Int32Array((n + 1) * (n + 1)).fill(-1), k = new Float32Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i * cell - half, z = j * cell - half; k[j * (n + 1) + i] = driftAt(x, z, depthAt(x, z)); }
  const vert = (i, j) => { const o = j * (n + 1) + i; if (id[o] < 0) { id[o] = pos.length / 3; pos.push(i * cell - half, k[o], j * cell - half); } return id[o]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const o = j * (n + 1) + i;
    if (Math.max(k[o], k[o + 1], k[o + n + 1], k[o + n + 2]) < 0.03) continue;
    const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1);
    idx.push(a, c, d, a, d, b);
  }
  return { pos: new Float32Array(pos), idx: new Uint16Array(idx) };
}
// The plates themselves, as a picture that repeats: r how far inside its plate a point is, g which plate it is (drawn when that is less than the cover asked for)
export function floeTexels(out = null, from = 0, to = 256) {
  const N = 256, cells = 13, rnd = mulberry(77), px = [], pz = [], pick = [];
  for (let i = 0; i < cells * cells; i++) { px.push(rnd()); pz.push(rnd()); pick.push(rnd()); }
  out ??= new Uint8Array(N * N * 2);
  for (let j = from; j < to; j++) for (let i = 0; i < N; i++) {
    const x = i / N * cells + 0.10 * Math.sin(j / N * 6.2832 * 9), z = j / N * cells + 0.10 * Math.sin(i / N * 6.2832 * 11), cx = Math.floor(x), cz = Math.floor(z);
    let a = 81, b = 81, who = 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      const o = ((cz + v + cells) % cells) * cells + (cx + u + cells) % cells, p = cx + u + px[o] - x, q = cz + v + pz[o] - z, d = p * p + q * q;
      if (d < a) { b = a; a = d; who = o; } else if (d < b) b = d;
    }
    a = Math.sqrt(a); b = Math.sqrt(b);
    const e = clamp((b - a) * 1.15 - 0.10 * pick[who], 0, 1), o = (j * N + i) * 2;
    out[o] = Math.round(255 * e); out[o + 1] = Math.round(255 * pick[who]);
  }
  return out;
}
export const FLOE_VERT = /* glsl */`
varying vec3 vWorld;
varying float vCover;
void main() {
  vec3 q = vec3(position.x, 0.8, position.z);
  vCover = position.y;
  vec4 wp = modelMatrix * vec4(q, 1.0); vWorld = wp.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
}`;
export const FLOE_FRAG = /* glsl */`
uniform sampler2D uSkyLut, uNoise, uCloudTex, uFloes;
uniform vec2 uSunAz, uVeilRes;
uniform vec3 uSunDir, uSunLow, uAmbSky;
uniform float uFade, uFill, uAmbK, uSunK, uCloudLow, uHazeB;
#ifdef LANE
uniform vec4 uLane;
uniform vec2 uShut;
#endif
${AIR_GLSL}varying vec3 vWorld;
varying float vCover;
// one size of plate: how much of the pixel it covers (x), how near its edge (y), the foot of ice under the water round it (z), and which plate it is (w). rag: its edge, gnawed by the water
vec4 plates(vec2 uv, float want, float metres, float tile, float rag) {
  vec4 t = texture2D(uFloes, uv);
  float px = metres * 13.0 / tile, soft = clamp(px * 1.4, 0.012, 0.6), on = 1.0 - smoothstep(want - 0.02 - soft * 0.5, want + 0.02 + soft * 0.5, t.g), r = t.r + rag;
  return vec4(on * smoothstep(0.10 - soft * 0.5, 0.10 + soft * 0.5, r), smoothstep(0.10, 0.10 + 6.0 / tile + soft, r), on * smoothstep(0.005, 0.09, r), fract(t.g * 37.3));
}
void main() {
  vec3 to = vWorld - cameraPosition;
  float dist = length(to), metres = max(length(fwidth(vWorld.xz)), 0.02);
  vec2 p = vWorld.xz;
  float patches = texture2D(uNoise, p / 1450.0).r, want = clamp(vCover * (0.22 + 1.45 * smoothstep(0.34, 0.62, patches)), 0.0, 0.93);
#ifdef LANE
  // (the pack of "Icebreaker": one lane through it, from her stern back as far as uShut.x: src/mission-north-look.js)
  { vec2 q = p - uLane.xy; float along = dot(q, uLane.zw), side = abs(q.x * uLane.w - q.y * uLane.z) + 26.0 * (patches - 0.5);
    float lane = (1.0 - smoothstep(40.0, 58.0, side)) * (1.0 - smoothstep(20.0, 70.0, along)) * smoothstep(-uShut.x - 160.0, -uShut.x + 60.0, along); want *= 1.0 - 0.97 * lane; }
#endif
  // (the plates' edges run together from afar: only how much of the water they cover is left)
  float near = 1.0 - smoothstep(0.6, 1.4, metres); vec4 n1 = texture2D(uNoise, p / 47.0); float rag = 0.20 * (n1.r - 0.5);
  vec4 big = plates(p / 520.0, want, metres, 520.0, 0.5 * rag), small = plates(vec2(p.y, -p.x) / 118.0 + 0.3, want * 0.85, metres, 118.0, rag), bits = near > 0.0 ? plates(p / 27.0 + 0.7, want * 0.80 * smoothstep(0.34, 0.60, n1.b), metres, 27.0, 0.0) * vec4(near, 1.0, near, 1.0) : vec4(0.0);
  float far = smoothstep(9.0, 42.0, metres), most = big.x > 0.5 ? 0.0 : small.x > 0.5 ? 1.0 : 2.0, own = most < 0.5 ? big.w : most < 1.5 ? small.w : bits.w, lie = most < 0.5 ? big.y : most < 1.5 ? small.y : 0.55 * bits.y;
  float solid = max(big.x, max(small.x * 0.94, bits.x * 0.80)), foot = max(big.z, max(small.z, bits.z)) * (1.0 - far), a = mix(solid, want * 0.72, far);
  // old thick ice under snow, young ice grey and wet; the wind has driven the snow on it into low ridges, and it is worn to blue along its rim
  float age = smoothstep(0.10, 0.50, own + 0.25 * step(most, 0.5)), drift = 0.62 * n1.g + 0.38 * n1.a;
  vec3 snow = mix(vec3(0.255, 0.335, 0.385), vec3(0.520, 0.560, 0.612), age * smoothstep(0.24, 0.52, drift + 0.16 * age)) * (0.80 + 0.40 * drift) * (0.86 + 0.28 * patches);
  vec3 alb = mix(mix(vec3(0.200, 0.335, 0.390), snow, 0.25 + 0.75 * lie), snow * 0.93, far);
  // (leads: where the pack has torn from end to end and frozen over again, a dark grey band that winds for miles; and what was pushed up beside it)
  float lead = abs(patches - 0.465 + 0.010 * (n1.r - 0.5)), torn = smoothstep(0.42, 0.62, want) * (1.0 - 0.8 * far); alb = mix(alb, vec3(0.100, 0.145, 0.175) * (0.75 + 0.5 * n1.g), 0.88 * torn * (1.0 - smoothstep(0.0055, 0.0085 + 0.0008 * metres, lead))); alb *= 1.0 + 0.16 * torn * smoothstep(0.0085, 0.0100, lead) * (1.0 - smoothstep(0.0110, 0.0190, lead)) * smoothstep(0.42, 0.60, n1.r);
  // between them the water is thick with what they have rubbed off each other: a grey skin of it lies in the lee, and each has a green foot that shines up through the water
  float slush = 0.52 * smoothstep(0.38, 0.62, 0.55 * n1.b + 0.45 * patches + 0.30 * (want - 0.4)) * smoothstep(0.05, 0.40, want) * (1.0 - far), under = max(0.62 * foot, max(slush, (0.24 + 0.20 * n1.g) * smoothstep(0.03, 0.22, vCover) * (1.0 - far)));      // (and everywhere in the shelter of the ice a film of needles as thin as breath: it dulls the water, which was black as a hole)

  vec3 wet = mix(vec3(0.066, 0.102, 0.120) * (0.7 + 0.6 * n1.g), vec3(0.060, 0.190, 0.205), smoothstep(0.1, 0.8, foot));
  alb = mix(wet, alb, a / max(a + (1.0 - a) * under, 1e-3)); a = a + (1.0 - a) * under;
  float tip = 0.0; if (metres < 1.2) tip = (1.0 - smoothstep(0.5, 1.2, metres)) * (n1.g - texture2D(uNoise, (p + uSunAz * 1.2) / 47.0).g) * 2.6;      // (its ridges, lit from one side)
  vec3 amb = (uAmbSky * 2.6 + vec3(0.8, 0.95, 1.15) * uFill) * uAmbK;
  vec3 col = alb * (uSunLow * uSunK * max(uSunDir.y, 0.03) * 0.3183 * clamp(1.0 + tip, 0.3, 1.8) + amb);
  vec2 az = normalize(to.xz + 1e-4);
  float u = acos(clamp(dot(az, uSunAz), -1.0, 1.0)) * 0.31830989;
  col = mix(airColor(texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, 0.045)).rgb, uAmbSky, dist, uSunDir.y), col, airLeft(uHazeB * dist * airShare(cameraPosition.y, 0.0), dist));
  float above = smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y);
  if (above > 0.0) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); a *= mix(1.0, cl.a, above); }
  gl_FragColor = vec4(col, a * uFade * 0.96);
}`;

// Level places by the Sound where a gun, a radar or a launcher can stand, from the mouth to the head, in world metres (found by a search
// over the heights and written down; the test looks at each): [x, z, the height there]
const LEDGES = [[56674, 12270, 73], [57035, 12306, 106], [58004, 12893, 7], [61178, 10368, 70], [61013, 9365, 267], [61144, 9016, 197], [62170, 10228, 257], [61521, 8998, 216], [62323, 9906, 191], [61690, 8647, 141], [62143, 8442, 180]];
// The level places at Farwatch where a fight's targets stand (foes: combat.spawnStation): [what for, u along the shelf, v inland, how much
// room it has]. north-built.js keeps its fixed buildings off all of them; what it puts on the ones it marks is taken away by standIns(false).
export const STATION_PADS = [['dome', -100, 110, 24], ['dome', 112, 126, 24], ['mast', 10, 150, 26], ['generators', -44, 122, 13],
  ['gun', -150, 20, 9], ['gun', 150, 14, 9], ['gun', -74, 2, 9], ['gun', 62, 2, 9], ['launcher', -158, 74, 10], ['launcher', 164, 92, 10], ['tractors', 98, 20, 14], ['sledges', -112, 24, 12]];
// and the same at Candle Bay: at both ends of the town, on the street behind the quay, and two moorings for ships off the piers
export const TOWN_PADS = [['gun', -232, 24, 12], ['gun', 234, 30, 12], ['gun', -22, 10, 11], ['gun', 90, 2, 11], ['launcher', -236, 92, 14], ['launcher', 236, 92, 14], ['radar', 232, 146, 14], ['ship', -12, -190, 60], ['ship', 160, -230, 60]];
const spotAt = (t, u, v) => { const c = Math.cos(t.inland), s = Math.sin(t.inland); return { x: NORTH.x + t.x + s * u + c * v, z: NORTH.z + t.z - c * u + s * v }; };
const padsOf = (t, list) => ({ heading: Math.atan2(Math.cos(t.inland), Math.sin(t.inland)), pads: list.map(([what, u, v, r]) => ({ what, ...spotAt(t, u, v), y: what === 'ship' ? 0 : t.height, r })) });
// ---- what other parts are given (game.scenery.north): the line down the Sound in world metres, in the same form as the gorge's
export function publishNorth() {
  const at = (p, i, L) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)]; return { x: NORTH.x + p[0], z: NORTH.z + p[1], width: Math.round(p[2] * 2), floor: 0, heading: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  const line = SOUND.map(at);
  line.name = 'The Long Sound'; line.island = NORTH.name; line.arms = []; line.arches = []; line.falls = []; line.site = { x: NORTH.x, z: NORTH.z };
  const put = t => ({ name: t.name, x: NORTH.x + t.x, y: t.height, z: NORTH.z + t.z, inland: t.inland });
  return { name: NORTH.name, x: NORTH.x, z: NORTH.z, sound: line, mouth: line[nearest(-3650, 3050)], head: line[line.length - 1],
    glacier: ICE.filter((p, i) => toSound(p[0], p[1]).d > 40 && (i % 4 === 0 || i === ICE.length - 1)).map(p => ({ x: NORTH.x + p[0], z: NORTH.z + p[1], width: Math.round(p[2] * 2) })),
    // (heading: a thing built with its front toward -z and turned by it, `rotation.y = heading`, looks out over the water)
    town: { ...put(TOWN), ...padsOf(TOWN, TOWN_PADS) }, station: { ...put(STATION), ...padsOf(STATION, STATION_PADS) }, ledges: LEDGES.map(([x, z, y]) => ({ x, y, z })), bergs: BERGS.map(b => ({ x: NORTH.x + b.x, z: NORTH.z + b.z, r: Math.round(b.reach), top: Math.round(Math.max(b.peak, ...b.mid, ...b.top)) })) };
}
export { SOUND, ICE, wrap };
