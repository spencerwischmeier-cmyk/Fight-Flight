// The shape of the land: a handful of islands grown from fixed seeds, each kept as a grid of heights.
// Nothing here touches the page or the graphics chip, so it runs in plain Node (tools/scenerytest.node.mjs).

import { SITE, gorgeHeight } from './gorge.js';
import { NORTH, northHeight, bergAt } from './north.js';

export const WORLD = 65536;          // the world repeats every this many metres (the same number as in textures.js)

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- seeded noise
function hash(ix, iz, seed) {
  let h = (Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iz, 0x165667b1) ^ Math.imul(seed, 0x9e3779b1)) | 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// smooth bumps, -1 to 1
function noise(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = hash(ix, iz, seed), b = hash(ix + 1, iz, seed), c = hash(ix, iz + 1, seed), d = hash(ix + 1, iz + 1, seed);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
// bumps on bumps, about -1 to 1
function fbm(x, z, seed, octaves = 4) {
  let sum = 0, amp = 0.5, f = 1;
  for (let i = 0; i < octaves; i++) { sum += amp * noise(x * f, z * f, seed + i * 17); f *= 2.03; amp *= 0.5; }
  return sum;
}
// sharp ridges with smooth valleys between them, 0 to about 1
function ridged(x, z, seed, octaves = 6) {
  let sum = 0, amp = 0.5, f = 1, w = 1;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(noise(x * f, z * f, seed + i * 31));
    n *= n;
    sum += n * amp * w;
    w = clamp(n * 1.7, 0, 1); f *= 2.07; amp *= 0.5;       // detail gathers on the ridges and leaves the valleys smooth
  }
  return sum;
}
function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- the kinds of island
// Each takes a spot in metres from the island's middle and gives the height there: above 0 is land, below is sea bed.
const SUN_X = 0.342, SUN_Z = -0.94;       // roughly where the evening sun sits, for deciding which coast gets the cliffs

const SHAPES = {
  // one big mountain with ridges running down to a gentle coast
  mountain(x, z, s) {
    const wx = x + 700 * fbm(x / 2300, z / 2300, s + 1, 3), wz = z + 700 * fbm(x / 2300, z / 2300, s + 2, 3);
    const u = (wx * 0.94 + wz * 0.342) / 4500, v = (-wx * 0.342 + wz * 0.94) / 2900;     // long axis lies across the sunlight
    const coast = 1 - Math.hypot(u, v) + 0.16 * fbm(x / 1700, z / 1700, s + 3, 4);
    if (coast <= 0) return coast * 90;                       // the sea bed shelves away gently
    const inland = smooth(0, 0.72, coast);
    const ridge = 0.6 * ridged(wx / 2600 + 3.1, wz / 2600 + 7.7, s + 5, 6) + 0.4 * ridged(wx / 1150 + 1.3, wz / 1150 + 4.9, s + 6, 5);
    const massif = Math.pow(inland, 1.5) * (0.16 + 0.84 * ridge) * 1500;
    const hills = smooth(0.02, 0.3, coast) * (25 + 55 * (fbm(x / 620, z / 620, s + 9, 4) * 0.5 + 0.5));
    return 110 * Math.min(coast, 0.05) + hills + massif;
  },
  // a tilted tableland: sheer cliffs on the sunward coast, sloping down to a beach in the lee
  cliffs(x, z, s) {
    const wx = x + 320 * fbm(x / 1100, z / 1100, s + 1, 3), wz = z + 320 * fbm(x / 1100, z / 1100, s + 2, 3);
    const coast = 1 - Math.hypot(wx / 1750, wz / 1450) + 0.2 * fbm(x / 800, z / 800, s + 3, 4);
    const side = smooth(-0.55, 0.45, (x * SUN_X + z * SUN_Z) / 1500);      // 1 on the cliff coast, 0 in the lee
    if (coast <= 0) return coast * (70 + 260 * side);        // deep water under the cliffs, a shelf off the beach
    const edge = 0.04 + 0.5 * (1 - side) * (1 - side);       // how far inland the ground takes to reach full height
    const top = 150 + 115 * side + 80 * fbm(x / 900, z / 900, s + 5, 4);
    let h = top * smooth(0, edge, coast);
    h += 125 * (0.35 + 0.65 * side) * smooth(0.4, 0.46, coast + 0.08 * fbm(x / 500, z / 500, s + 7, 3));     // a second tier
    return h + 100 * Math.min(coast, 0.03);
  },
  // a ring of reef round a lagoon, breaking the surface as sandy islets
  atoll(x, z, s) {
    const r = Math.hypot(x, z * 1.18) + 150 * fbm(x / 800, z / 800, s + 1, 3);
    const d = r - 1150;                                      // metres outside (+) or inside (-) the middle of the reef
    const wide = 110 + 70 * (fbm(x / 600, z / 600, s + 2, 2) * 0.5 + 0.5);
    const crest = smooth(0, 1, 1 - Math.abs(d) / wide);
    const islet = smooth(-0.12, 0.3, fbm(x / 520, z / 520, s + 3, 3));
    const out = Math.max(0, d - wide * 0.6), sea = d > 0 ? -1.2 - out * (0.085 + 0.14 * smooth(20, 190, out + 90 * fbm(x / 210, z / 210, s + 4, 3))) : -1.6 - 24 * smooth(0, 1, -d / 760), head = d < -240 ? 21 * smooth(0.385, 0.59, fbm(x / 170, z / 170, s + 6, 2)) * smooth(240, 420, -d) : 0;          // (heads of coral stand up in the lagoon, pale rings in the dark water)
    return Math.max(sea, Math.min(sea + head, -3.4)) + (-1.6 + 13 * islet - sea) * crest;        // (the reef flat sits just too deep for surf to cover it)
  },
  // sea stacks: tall pillars of rock standing in the water
  stacks(x, z, s, p) {
    let h = -14;
    for (const [px, pz, rad, tall] of p.list) {
      const d = Math.hypot(x - px, z - pz) / rad * (1 + 0.22 * fbm(x / 70, z / 70, s + 1, 2));
      if (d > 3) continue;
      // (what has fallen from them lies under water, uneven, and breaks the surface only in places)
      const apron = -14 + 10 * (1 - smooth(0.9, 2.2, d)) + 9 * fbm(x / 62, z / 62, s + 5, 3) * (1 - smooth(1.2, 2.0, d));
      const body = d > 0.95 ? -99 : tall * (1 - smooth(0.55, 0.95, d)) * (0.86 + 0.14 * fbm(x / 40, z / 40, s + 9, 2));
      h = Math.max(h, apron, body);
    }
    return h < -9 ? h * 3 + 18 : h;                          // (falls away into the deep: a flat floor at twelve metres would be seen, and drawn, for nothing)
  },
  // low jagged rocks, awash at the edges
  rocks(x, z, s, p) {
    let h = -12;
    for (const [px, pz, rad, tall] of p.list) {
      const d = Math.hypot(x - px, z - pz) / rad * (1 + 0.3 * fbm(x / 90, z / 90, s + 1, 3));
      if (d > 2) continue;
      h = Math.max(h, -12 + (tall + 12) * (1 - smooth(0, 1.6, d)) * (0.55 + 0.9 * ridged(x / 160, z / 160, s + 4, 3)));
    }
    return h < -9 ? h * 3 + 18 : h;
  },
  // a tableland with a gorge winding through it from sea to sea (gorge.js)
  gorge(x, z, s) { return gorgeHeight(x, z, s, fbm); },
};

// Where each one sits. The jet starts at (25600, 38400) heading for the sun: open sea ahead, the mountain off to the
// right, the atoll close by on the left, a small cliff island behind.
const PLAN = [
  { name: 'Harrow', kind: 'mountain', x: 36200, z: 28400, size: 9600, n: 160, seed: 11, peak: 1380 },
  { name: 'Stonewake', kind: 'cliffs', x: 25350, z: 12750, size: 4800, n: 128, seed: 23 },
  { name: 'Lantern Atoll', kind: 'atoll', x: 20700, z: 31300, size: 3600, n: 120, seed: 37 },
  { name: 'The Tines', kind: 'stacks', x: 31300, z: 23300, size: 1600, n: 80, seed: 41, count: 7 },
  { name: 'Gull Rocks', kind: 'rocks', x: 27200, z: 48600, size: 1800, n: 72, seed: 53, count: 9 },
  // behind the start, where the title screen's camera first looks: its cliffs face the sun and glow
  { name: 'Kiln Head', kind: 'cliffs', x: 19000, z: 47800, size: 3600, n: 96, seed: 71, scale: 0.7, tall: 0.85 },
  // far out on its own, 27 km from the start: a finer grid than the rest, for its walls
  { ...SITE, kind: 'gorge', size: 8400, n: 240, seed: 83 },
];

// The cold north (north.js): its grid is as fine as the gorge's and takes as long to work out, and nobody is near it when the game
// starts. So it begins empty and is filled a few rows at a time (`grow`); until it is full, a question about a place in it is worked out for that place alone (`one`).
function northIsland() {
  const n = NORTH.n, n1 = n + 1, cell = NORTH.size / n, half = NORTH.size / 2;
  const isl = { name: NORTH.name, kind: 'north', x: NORTH.x, z: NORTH.z, size: NORTH.size, radius: half, n, cell, h: new Float32Array(n1 * n1).fill(-40), ice: new Uint8Array(n1 * n1), peak: NORTH.peak, land: NORTH.land, extra: bergAt, row: 0, grow: null };
  isl.one = (x, z) => {                                    // the height at one point, without the grid
    const rim = smooth(0.93, 0.99, Math.max(Math.abs(x), Math.abs(z)) / half), v = northHeight(x, z, NORTH.seed, fbm, noise);
    return rim > 0 && v > -40 ? v + (-40 - v) * rim : v;
  };
  isl.grow = (rows = 1e9) => {
    for (; rows > 0 && isl.row < n1; rows--, isl.row++) for (let i = 0, j = isl.row; i < n1; i++) {
      isl.h[j * n1 + i] = isl.one(i * cell - half, j * cell - half);
      isl.ice[j * n1 + i] = Math.round(255 * northHeight.ice);
    }
    if (isl.row >= n1) isl.grow = null;
    return !isl.grow;
  };
  return isl;
}

// Builds every island's grid of heights. The same every time.
export function buildIslands() {
  return [...PLAN.map(plan => {
    const p = { ...plan }, n1 = p.n + 1, cell = p.size / p.n, half = p.size / 2, f = SHAPES[p.kind];
    if (p.count) {          // scatter the rocks: [x, z, radius, height]
      const rnd = mulberry(p.seed * 7919);
      p.list = [];
      for (let i = 0; i < p.count; i++) {
        const a = rnd() * 6.283, r = Math.sqrt(rnd()) * half * 0.62, tall = p.kind === 'stacks';
        p.list.push([Math.cos(a) * r, Math.sin(a) * r, tall ? 42 + rnd() * 30 : 70 + rnd() * 110, tall ? 75 + rnd() * 120 : 6 + rnd() * 26]);
      }
    }
    const h = new Float32Array(n1 * n1);
    let peak = 0;
    for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
      const x = i * cell - half, z = j * cell - half;
      const sc = p.scale ?? 1;                              // the same kind of island, smaller
      let v = f(x / sc, z / sc, p.seed, p) * (p.tall ?? 1);
      const rim = smooth(0.86, 0.97, Math.max(Math.abs(x), Math.abs(z)) / half);      // always sea at the edge of the grid
      if (rim > 0 && v > -30) v += (-30 - v) * rim;
      h[j * n1 + i] = v;
      if (v > peak) peak = v;
    }
    if (p.peak) {           // stretch the land so the summit is exactly as high as planned
      const k = p.peak / peak;
      for (let i = 0; i < h.length; i++) if (h[i] > 0) h[i] *= k;
      peak = p.peak;
    }
    return { name: p.name, kind: p.kind, x: p.x, z: p.z, size: p.size, radius: half, n: p.n, cell, h, peak };
  }), northIsland()];
}

// Metres of ground above the sea at a point; 0 over water. Knows that the world repeats.
export function heightAt(islands, x, z) {
  let best = 0;
  for (let k = 0; k < islands.length; k++) {
    const s = islands[k], half = s.radius;
    let dx = x - s.x, dz = z - s.z;
    dx -= WORLD * Math.round(dx / WORLD); dz -= WORLD * Math.round(dz / WORLD);
    if (dx <= -half || dx >= half || dz <= -half || dz >= half) continue;
    if (s.extra) { const e = s.extra(dx, dz); if (e > best) best = e; }      // (its icebergs, which stand between the grid's points)
    if (s.grow) { const v = s.one(dx, dz); if (v > best) best = v; continue; }      // (the north, asked about before its grid is full)
    const fx = (dx + half) / s.cell, fz = (dz + half) / s.cell, i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
    const n1 = s.n + 1, o = j * n1 + i, H = s.h;
    const h = (H[o] * (1 - tx) + H[o + 1] * tx) * (1 - tz) + (H[o + n1] * (1 - tx) + H[o + n1 + 1] * tx) * tz;
    if (h > best) best = h;
  }
  return best;
}

// Where to draw an island for a camera at (cx, cz): the copy of it nearest the camera, as an offset from the camera
// (out.dx, out.dz), and how solidly to draw it (out.fade, 1 to 0). An island fades out before it gets half a world
// away, where "nearest" flips from one side to the other, so the change of copy is never seen.
export const FADE_FROM = 27000, FADE_TO = 31500;
export function nearestCopy(isl, cx, cz, out) {
  let dx = isl.x - cx, dz = isl.z - cz;
  dx -= WORLD * Math.round(dx / WORLD); dz -= WORLD * Math.round(dz / WORLD);
  out.dx = dx; out.dz = dz;
  out.fade = (1 - smooth(FADE_FROM, FADE_TO, Math.abs(dx))) * (1 - smooth(FADE_FROM, FADE_TO, Math.abs(dz)));
  return out;
}

// Is there land in the way of the straight line between two points ({x, y, z} each)? For missiles and lock-on.
export function landBetween(islands, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz);
  if (Math.min(a.y, b.y) > 1400) return false;            // nothing stands that tall
  const n = Math.min(96, Math.max(2, Math.ceil(len / 60)));
  for (let i = 1; i < n; i++) {
    const t = i / n, y = a.y + dy * t;
    if (y < 1400 && heightAt(islands, a.x + dx * t, a.z + dz * t) > y) return true;
  }
  return false;
}

// Light that never changes, worked out once per grid point: how much of the low sun gets past the hills in the way
// (lit), and how open the spot is to the sky (open). Both 0 to 255.
// (`from`, `to`, `into`: only those rows of it, into arrays from an earlier call, for spreading the work over a few frames; whole when `to` is past the last)
export function shadeIsland(isl, sunX, sunZ, tanEl, from = 0, to = 1e9, into = null) {
  if (isl.grow) isl.grow();
  const { n, cell, h } = isl, n1 = n + 1, { lit, open } = into ?? { lit: new Uint8Array(n1 * n1), open: new Uint8Array(n1 * n1) }, edge = into ? (into.edge ??= new Uint8Array(n1 * n1)) : new Uint8Array(n1 * n1);
  const every = n > 200 ? 2 : 1;                          // (the gorge's fine grid is asked at every other point and the rest are filled in: a quarter of the work)
  const soft = 0.006;                                     // the sun is a disc, so the edge of a shadow is a little soft
  const wide = Math.max(soft, 0.2 * tanEl);               // (`edge` is not whether the sun is seen but by how much it clears the hills, or misses: between two points of the grid that has a finer edge than yes and no have: hillSun in scenery.js)
  for (let j = from; j < Math.min(n1, to); j += every) for (let i = 0; i < n1; i += every) {
    const o = j * n1 + i, h0 = h[o];
    if (h0 < -9 && every === 1) continue;                                // too deep to be seen
    const base = Math.max(h0, 0) + 1.5;
    let horizon = -1, t = 1.5, step = 1;                  // walk toward the sun, a cell at a time and then faster
    for (;;) {
      const x = Math.round(i + sunX * t), z = Math.round(j + sunZ * t);
      if (x < 0 || z < 0 || x > n || z > n) break;
      const tan = (h[z * n1 + x] - base) / (t * cell);
      if (tan > horizon) horizon = tan;
      t += step; step *= 1.045;
    }
    lit[o] = Math.round(255 * clamp((tanEl - horizon) / (2 * soft) + 0.5, 0, 1)); edge[o] = Math.round(255 * clamp((tanEl - horizon) / (2 * wide) + 0.5, 0, 1));
    let hidden = 0;
    for (let k = 0; k < 8; k++) {
      const dx = k < 3 ? -1 : k < 5 ? 0 : 1, dz = [-1, 0, 1, -1, 1, -1, 0, 1][k], len = dx && dz ? 1.414 : 1;
      for (const d of [2, 5]) {
        const x = clamp(i + dx * d, 0, n), z = clamp(j + dz * d, 0, n);
        hidden += Math.max(0, (h[z * n1 + x] - h0) / (d * cell * len));
      }
    }
    open[o] = Math.round(255 * clamp(1 - hidden / 16 * 1.7, 0.3, 1));
  }
  if (every === 2 && to >= n1) for (const a of [lit, open, edge]) {
    for (let j = 0; j < n1; j += 2) for (let i = 1; i < n; i += 2) a[j * n1 + i] = (a[j * n1 + i - 1] + a[j * n1 + i + 1]) >> 1;
    for (let j = 1; j < n; j += 2) for (let i = 0; i < n1; i++) a[j * n1 + i] = (a[(j - 1) * n1 + i] + a[(j + 1) * n1 + i]) >> 1;
  }
  return { lit, open, edge };
}

// A place for a base on an island: the most level stretch of low ground big enough for a short runway (about
// 900 m by 240 m), clear of the water. Returns { x, z, height, heading, rough } in world metres; heading is the way
// the runway would run (radians, 0 along +X), rough is how many metres the ground varies along it.
export function findBase(isl, REACH = 450, WIDE = 120) {
  const { n, cell, h, radius } = isl, n1 = n + 1, at = (i, j) => h[clamp(j, 0, n) * n1 + clamp(i, 0, n)];
  const reach = Math.round(REACH / cell), wide = Math.max(1, Math.round(WIDE / cell));
  let best = null;
  for (let j = reach; j <= n - reach; j += 2) for (let i = reach; i <= n - reach; i += 2) {
    const h0 = at(i, j);
    if (h0 < 12 || h0 > 260) continue;
    for (let d = 0; d < 4; d++) {                           // four ways a runway could lie
      const ax = [1, 0, 0.707, 0.707][d], az = [0, 1, 0.707, -0.707][d];
      let lo = h0, hi = h0;
      for (let s = -reach; s <= reach && hi - lo < 90; s++) for (let w = -wide; w <= wide; w += wide) {
        const v = at(Math.round(i + ax * s - az * w), Math.round(j + az * s + ax * w));
        if (v < lo) lo = v; if (v > hi) hi = v;
      }
      const rough = hi - lo + (lo < 8 ? 200 : 0) + h0 * 0.02;      // level, dry, and rather low than high
      if (!best || rough < best.score) best = { score: rough, i, j, heading: Math.atan2(az, ax), rough: hi - lo };
    }
  }
  if (!best) return null;
  const { i, j } = best;
  return { x: isl.x + i * cell - radius, z: isl.z + j * cell - radius, height: Math.round(h[j * n1 + i]), heading: best.heading, rough: Math.round(best.rough) };
}

// Which grid squares get drawn at a given coarseness (1 = every square, 2 = every other): those with any corner
// above the deepest water that can be seen through. Returns the triangle count, for keeping an eye on the cost.
export const SEEN_DEPTH = -12;
export function countTriangles(isl, step = 1) {
  const { n, h } = isl, n1 = n + 1;
  let quads = 0;
  for (let j = 0; j < n; j += step) for (let i = 0; i < n; i += step) {
    if (Math.max(h[j * n1 + i], h[j * n1 + i + step], h[(j + step) * n1 + i], h[(j + step) * n1 + i + step]) >= SEEN_DEPTH) quads++;
  }
  return quads * 2;
}

// Level the ground for an airfield: a flat pad `height` metres up around a point given in the island's own
// metres (x, z from its middle), `along` by `across` metres each way from it along `heading`, with the ground
// blended back into the hillside over `skirt` metres beyond. Changes the island's heights in place, so the mesh,
// the shadows and heightAt() all see the same ground. Call it before anything is shaded or drawn.
export function levelPad(isl, x, z, heading, height, along, across, skirt = 200) {
  const { n, cell, h, radius } = isl, n1 = n + 1, ax = Math.cos(heading), az = Math.sin(heading);
  const reach = Math.hypot(along, across) + skirt;
  const i0 = clamp(Math.floor((x + radius - reach) / cell), 0, n), i1 = clamp(Math.ceil((x + radius + reach) / cell), 0, n);
  const j0 = clamp(Math.floor((z + radius - reach) / cell), 0, n), j1 = clamp(Math.ceil((z + radius + reach) / cell), 0, n);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const dx = i * cell - radius - x, dz = j * cell - radius - z;
    const u = Math.abs(dx * ax + dz * az) - along, v = Math.abs(-dx * az + dz * ax) - across;
    const out = Math.hypot(Math.max(u, 0), Math.max(v, 0));         // metres outside the pad (0 on it)
    if (out >= skirt) continue;
    const o = j * n1 + i;
    h[o] += (height - h[o]) * (1 - smooth(0, skirt, out));
  }
}

// A headland for a lighthouse: the dry ground farthest from the island's middle that is not a bare skerry (there
// is more land behind it). Returns { x, z, height } in world metres, or null.
export function findHeadland(isl, least = 6) {
  const { n, cell, h, radius } = isl, n1 = n + 1;
  let best = null, far = 0;
  for (let j = 2; j < n - 1; j++) for (let i = 2; i < n - 1; i++) {
    const v = h[j * n1 + i];
    if (v < least) continue;
    const x = i * cell - radius, z = j * cell - radius, d = Math.hypot(x, z);
    if (d <= far) continue;
    // the next grid point toward the middle must be land too, or this is only a rock in the surf
    const k = Math.max(d, 1), bi = Math.round(i - x / k * 2), bj = Math.round(j - z / k * 2);
    if (h[bj * n1 + bi] < least * 0.5) continue;
    far = d; best = { x: isl.x + x, z: isl.z + z, height: v };
  }
  return best;
}
