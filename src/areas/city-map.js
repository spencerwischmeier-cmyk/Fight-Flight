// What lies where in the middle of Halcyon, as two pictures for the ground's shader (city-ground.js), worked out of the plan (city-plan.js) while the country is made: a twentieth of a second, in steps. Plain numbers; the page only hangs them up.
//   map: a point every 12 m. r: metres to the nearest lot (128: its edge; over it: outside, four to a metre), g: dice of that lot, b: what kind of ground (KIND) times 16, a: which way the street runs there with that lot on its right hand (256: once round)
//   far: a point every 18 m, with smaller copies: the colour of all that from miles off (its square root), a: how much lamplight there is by night
import { BLOCKS, prepare, QUARTERS, quarterAt, PARK } from './city-plan.js';
export const MAP = { n: 1536, cell: 12, x0: -8400, z0: -12900 }, FAR = { n: 1024, cell: 18, x0: -8400, z0: -12900 };
export const KIND = { none: 0, street: 1, lane: 2, plaza: 3, park: 4, yard: 6, campus: 7, garden: 9, hill: 10 };
const BY = { stacks: 1, glasshouse: 7, oldwater: 2, ironside: 6, mercy: 9, terraces: 10, greenhead: 0, suburbs: 0 }, OF = QUARTERS.map(q => BY[q.id]);
const LOOK = { 0: [0.105, 0.110, 0.080, 0.10], 1: [0.070, 0.070, 0.072, 0.75], 2: [0.120, 0.105, 0.090, 0.55], 3: [0.150, 0.150, 0.140, 0.6], 4: [0.040, 0.060, 0.022, 0.10], 6: [0.105, 0.100, 0.092, 0.5], 7: [0.075, 0.090, 0.055, 0.45], 9: [0.060, 0.075, 0.035, 0.25], 10: [0.070, 0.075, 0.045, 0.35] };
export function* makeMaps() {
  yield* prepare();
  const { n, cell, x0, z0 } = MAP, map = new Uint8Array(n * n * 4), near = new Float32Array(n * n).fill(32);
  // whose ground is it
  for (let j = 0; j < n; j++) { const z = z0 + (j + 0.5) * cell; let was = -2; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * cell, o = (j * n + i) * 4; if (i % 4 === 0 || was === -2) { const q = quarterAt(x, z); was = q < 0 ? 0 : OF[q]; if (x > PARK.x0 - 200 && x < PARK.x1 + 300 && z > PARK.z0 && z < -5950) was = KIND.park; } map[o] = 255; map[o + 1] = 128; map[o + 2] = was * 16; } if (j % 12 === 11) yield; }
  // the lots: every point within 32 m of one hears of it
  let done = 0; for (const q of QUARTERS) { if (q.id === 'suburbs' || q.id === 'greenhead') continue; const L = BLOCKS[q.id]; yield;
    for (const l of L) { const c = Math.cos(l.a), s = Math.sin(l.a), ex = Math.abs(l.w * c) + Math.abs(l.d * s) + 32, ez = Math.abs(l.w * s) + Math.abs(l.d * c) + 32, i0 = Math.max(0, Math.floor((l.x - ex - x0) / cell)), i1 = Math.min(n - 1, Math.ceil((l.x + ex - x0) / cell)), j0 = Math.max(0, Math.floor((l.z - ez - z0) / cell)), j1 = Math.min(n - 1, Math.ceil((l.z + ez - z0) / cell)), dice = Math.floor(l.seed * 256);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x0 + (i + 0.5) * cell - l.x, dz = z0 + (j + 0.5) * cell - l.z, u = dx * c + dz * s, v = dz * c - dx * s, a = Math.abs(u) - l.w, b = Math.abs(v) - l.d, d = a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b), k = j * n + i; if (d >= near[k]) continue; near[k] = d;
        // (the way along the side it lies before, the lot to the right of who goes there: east along a north side would have it on the right, for z is south)
        const way = b > a ? (v < 0 ? l.a : l.a + Math.PI) : (u > 0 ? l.a + Math.PI / 2 : l.a - Math.PI / 2), o = k * 4; map[o] = Math.max(0, Math.min(255, Math.round(128 + d * 4))); map[o + 1] = dice; if (l.kind === 'plaza' && d < 1) map[o + 2] = KIND.plaza * 16; else if (d < 0 && map[o + 2] === KIND.plaza * 16) map[o + 2] = BY[l.q] * 16; map[o + 3] = Math.round((way / 6.2831853 + 2) * 256) & 255; }
      if (++done % 30 === 0) yield; } }
  // from miles off
  const m = FAR.n, far = new Uint8Array(m * m * 4); for (let j = 0; j < m; j++) { const z = z0 + (j + 0.5) * FAR.cell; for (let i = 0; i < m; i++) { const x = x0 + (i + 0.5) * FAR.cell, k = Math.min(n - 1, Math.floor((z - z0) / cell)) * n + Math.min(n - 1, Math.floor((x - x0) / cell)), kind = map[k * 4 + 2] >> 4, d = near[k], L = LOOK[kind] ?? LOOK[0], o = (j * m + i) * 4;
      let [r, g, b, a] = L; if (d < 0 && kind !== 3) { a *= 0.25; r *= 1.2; g *= 1.15; b *= 1.1; }
      far[o] = Math.sqrt(r) * 255; far[o + 1] = Math.sqrt(g) * 255; far[o + 2] = Math.sqrt(b) * 255; far[o + 3] = a * 255; } if (j % 24 === 23) yield; }
  return { map, far };
}
