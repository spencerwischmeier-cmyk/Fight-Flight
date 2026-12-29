// The clouds each sky has: where they are, how tall, and what they are made of. Plain numbers, no graphics, so it
// runs in plain Node (tools/scenerybasetest.node.mjs).
//
// A weather map is what the cloud pass and the fight's own cloud questions both read: for every 128 m square of the
// world, how much of it is covered (cov) and how tall the cloud there may grow (top, as a share of 5,000 m).
// 'dusk' keeps the map the game was tuned with (textures.js). The other skies build their own here, out of the
// same tiling noise the sea and land already use, so a new map costs a few hundredths of a second, once.
//
// Each sky's `cloud` block in sky.js:
//   kind    'towers' (dusk's own map), 'few' (only the hearts of dusk's biggest clouds), 'heaps' (noon's families,
//           laid one by one: heaps()), 'sheet' (thin broken sheets), 'deck' (one layer from horizon to horizon, with rifts in it),
//           'storm' (a deck with towers standing up out of it: `towers` [from, to] is the share of the sky without one
//           and the share short of a full one, `tall` how high they go)
//           'wall' (a front that stands across the world: `wall` { at: [x, z] a place on its line, wide: how deep the bad weather is }; walled())
//   open    ('few') [x, z, radius]: no cloud at all within so many metres of there
//   thin    ('few') [[x, z, radius], ...]: a low thin sheet with holes in it over each of these places (the harbour towns); glow: how
//           strongly the lights below colour the cloud there (left out: not at all; at most two places)
//   shift   [across, down] moves the pattern, in shares of the world: so that a sky's rifts lie where they should
//   lift    metres the whole layer is raised above its usual 1,400 m
//   dense   how solid the cloud is (1 as at dusk; 0.5 lets light through)
//   fill    how far a covered column is filled in between its lumps (a deck is 0.4 or so; 0 leaves heaps)
//   ragged  how deep (a share of 5,000 m) the underside of a filled layer hangs, in rolls (rolls()) and udders (0 or left out: flat)
//   clear, whole   the share of the sky with no cloud at all, and the share that is less than fully covered
//           (so clear 0.13 leaves rifts over an eighth of the sky; for 'few', from and to are levels of dusk's cover)
//   cover   how solid the fullest cover is
//   drift   metres a second the wind carries the whole map (left out: it stands still, and the noise blows through it)
//   billow  1: round billows, cauliflower tops (0 or left out: dusk's torn, stringy lumps)
//   wakes   (mist) [[x, z, how broad], ...]: the islands that stand out of it and leave a lane and eddies in it, down the wind (wake())
//   family  ('towers', 'few' and 'sheet') how many middling and small ones stand in rows round the great ones' feet, 0 to 1 (left out: none, and 'towers' is dusk's map as it was made)
//   rags    the share of the small ones in rows that are torn and thin (left out: 0.26)
//   thick   [least, most] height of the cloud as a share of 5,000 m

import { Standing } from './sky-front.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// One blended sample of a channel of the tiling noise (a 256 x 256 picture of bytes, four to a point), 0 to 1.
function sampler(noise) {
  const d = noise.data, N = noise.N, M = N - 1;
  return (ch, u, v) => {
    const x = (u - Math.floor(u)) * N, y = (v - Math.floor(v)) * N, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const a = ((y0 & M) * N + (x0 & M)) * 4 + ch, b = ((y0 & M) * N + ((x0 + 1) & M)) * 4 + ch;
    const c = (((y0 + 1) & M) * N + (x0 & M)) * 4 + ch, e = (((y0 + 1) & M) * N + ((x0 + 1) & M)) * 4 + ch;
    return ((d[a] * (1 - fx) + d[b] * fx) * (1 - fy) + (d[c] * (1 - fx) + d[e] * fx) * fy) / 255;
  };
}

// A fair sky's heaps, one by one (noon). Out of one noise and a threshold came clouds all of one size, like balls of wool on threads. A real sky has families:
//   fields   of small ones, 300 to 900 m across, in rows down the wind, where the air is only just rising; every size, most of them small, some already going to rags
//   middling heaps along the same rows, two or three heads on one base
//   great    ones, 3 to 8 km of one flat base with towers of every height on it, the tallest inland of its middle, small ones round its feet
// Between the fields the sky is empty. Each is a handful of domes laid into the map (the higher wins), their outlines pushed in and out by the noise; `scatter`: how many of the small ones, `great`: of the great.
const at = (a, b, c) => { let h = Math.imul(a + 71, 374761393) ^ Math.imul(b + 13, 668265263) ^ Math.imul(c + 5, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); h = Math.imul(h ^ h >>> 16, 2246822519); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const W = 65536, WX = 12 / 13, WZ = 5 / 13;
function builder(cov, top, N, nz) {
  const M = N - 1, cell = W / N;      // (the way the wind blows: 5 across and 12 along make whole rows round the world)
  // one dome: its middle, half its length down the wind and half its breadth, its height, how solid, how torn its outline
  const dome = (x, z, long, wide, tall, solid, torn) => {
    const r = Math.max(long, wide) * 1.25, n = Math.ceil(r / cell), cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const gx = cx + i, gz = cz + j, dx = (gx + 0.5) * cell - x, dz = (gz + 0.5) * cell - z, a = (dx * WX + dz * WZ) / long, b = (dz * WX - dx * WZ) / wide;
      let q = a * a + b * b; if (q > 1.6) continue;
      const u = gx / N, v = gz / N; q = Math.sqrt(q) + torn * (nz(0, u * 9 + 0.3, v * 9 + 0.7) + nz(1, u * 23 + 0.8, v * 23 + 0.2) - 1);      // (bays and capes)
      if (q >= 1) continue;
      const o = (gz & M) * N + (gx & M), c = solid * smooth(1.05, tall > 0.12 ? 0.34 : 0.05, q); let t = tall * Math.pow(1 - Math.max(q, 0) ** (tall > 0.12 ? 3 : 2), tall > 0.12 ? 0.42 : 0.5);      // (solid only at its heart: the noise needs a wide soft rim to bite its knobs out of, or a heap is a loaf. A tower is firmer: solid at its heart alone it was a tent)
      if (c < 0.10) continue;      // (thinner than that the noise leaves nothing of it, and every ray that passed looked for it there)
      if (tall > 0.12) t *= 0.55 + 0.55 * smooth(0.36, 0.60, nz(0, u * 13 + 0.4, v * 13 + 0.9));      // (clefts between its heads: a great one was one loaf with a rough skin)
      if (c > cov[o]) cov[o] = c; if (t > top[o]) top[o] = t;
    }
  };
  // a heap of some size (half its length, metres). Its foot is two or three lobes run together. On it stands one main tower up the wind of the middle, about as broad as it
  // is tall, with smaller heads standing on its shoulders at every height; others down the wind of it, each lower than the last; and at that end it is eaten: low, thin and torn
  const heap = (x, z, size, tall, a, b) => {
    const flat = Math.min(tall * 0.36, 0.03 + size / 5000 * 0.07), wide = size * (0.50 + 0.35 * at(a, b, 1)), far = size > 900, heads = Math.round(1.6 + size / 700 + 1.6 * at(a, b, 2));
    const put = (u, w, long, broad, h, solid, torn) => dome(x + u * WX - w * WZ, z + u * WZ + w * WX, long, broad, h, solid, torn);
    put(-0.10 * size, 0, size * 0.80, wide, flat, 0.93, 0.6); put(0.45 * size, (at(a, b, 3) - 0.5) * wide, size * 0.55, wide * 0.6, flat * 0.9, 0.86, 0.75);
    if (far) put((at(a, b, 4) - 0.6) * size, (at(a, b, 5) < 0.5 ? -0.7 : 0.7) * wide, size * 0.42, wide * 0.5, flat * 0.8, 0.88, 0.7);
    for (let k = 0; k < heads; k++) {
      const s = at(a, b, 10 + k), along = k ? -0.45 + 1.15 * (k - 0.6 * at(a, b, 30 + k)) / heads : -0.30 + 0.25 * at(a, b, 30), h = tall * (k ? 0.22 + 0.68 * s * (1 - 0.35 * Math.max(along, 0)) : 1);
      const u = along * size, w = (at(a, b, 50 + k) * 2 - 1) * (k ? 0.62 : 0.2) * wide, r = Math.min(size * 0.5, 150 + h * 5000 * (0.26 + 0.16 * at(a, b, 40 + k)));
      put(u, w, r, r * 0.88, h * 0.90, 0.95, 0.5);
      if (size > 500) for (let m = 0; m < 5; m++) {      // (no two at one height, or together they were the flat crown of a hat; nor lower the further out, or they were a tent)
        const f = 6.2832 * (at(a, b, 70 + k * 5 + m) * 0.8 + m * 0.2), q = 0.45 + 0.65 * at(a, b, 190 + k * 5 + m), v = at(a, b, 130 + k * 5 + m), small = r * (0.26 + 0.24 * at(a, b, 250 + k * 5 + m));
        put(u + Math.cos(f) * r * q, w + Math.sin(f) * r * q, small, small, m ? h * (0.34 + 0.62 * v) : h, 0.95, 0.35);
      }
    }
    if (far) for (let m = 0; m < 3; m++) put((0.72 + 0.30 * m) * size, (at(a, b, 330 + m) - 0.5) * wide * 1.2, size * (0.30 - 0.05 * m), size * 0.16, flat * (1.5 - 0.35 * m), 0.52 - 0.06 * m, 1.0);
  };
  return { dome, heap };
}
const row = (nz, x, z) => 0.5 + 0.5 * Math.cos(6.2832 * (10 * x / W - 24 * z / W + (nz(0, x / W * 2 + 0.3, z / W * 2 + 0.8) - 0.5) * 2.4));      // (rows 2.5 km apart, whole ones in the world)
function* heaps(cov, top, N, spec, nz) {
  const [low, high] = spec.thick, { heap } = builder(cov, top, N, nz), G = 6;
  const [ox, oz] = spec.shift ?? [0, 0], busy = (x, z) => nz(0, x / W + 0.37 + ox, z / W + 0.61 + oz) * 0.55 + nz(0, x / W * 3 + 0.13 + ox, z / W * 3 + 0.71 + oz) * 0.45 - (spec.bare ?? 0);      // (broad busy and empty places)
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {                                // the great ones, some 11 km apart, where it is busy
    const x = (i + 0.15 + 0.7 * at(i, j, 201)) * W / G, z = (j + 0.15 + 0.7 * at(i, j, 202)) * W / G, k = busy(x, z) + 0.16 * (at(i, j, 203) - 0.5);
    if (k < 0.47) continue; const big = smooth(0.47, 0.60, k) * (0.6 + 0.4 * at(i, j, 204)), size = 1300 + 2300 * big;
    heap(x, z, size, low + (high - low) * (0.42 + 0.58 * big), i + 300, j);
    for (let m = 0; m < 7; m++) { const f = 6.2832 * at(i, j, 210 + m), d = size * (1.05 + 0.5 * at(i, j, 220 + m)); heap(x + Math.cos(f) * d, z + Math.sin(f) * d * 0.8, 260 + 420 * at(i, j, 230 + m), low * (0.7 + 1.3 * at(i, j, 240 + m)), i + 400 + m * 7, j); }
    if (i % 2) yield;
  }
  yield* rows(cov, top, N, nz, (x, z) => smooth(0.45, 0.555, busy(x, z)), 0.58, 0.86, low, high, spec);
}
// The middling ones and the fields of small ones, in rows down the wind: `mid` and `small` say how many there may be, there(x, z), 0 to 1, where. Also what stands round the feet
// of dusk's towers, and the rainbow's and the night's (grouped()).
function* rows(cov, top, N, nz, there, mid, small, low, high, spec) {
  const { dome, heap } = builder(cov, top, N, nz), A = 26, B = 88, [px, pz, pr] = spec.open ?? [0, 0, 0], far = d => Math.abs(d - W * Math.round(d / W)), shut = (x, z) => pr > 0 && Math.hypot(far(x - px), far(z - pz)) < pr;
  for (let j = 0; j < A; j++) for (let i = 0; i < A; i++) {
    const x = (i + at(i, j, 301)) * W / A, z = (j + at(i, j, 302)) * W / A; if (at(i, j, 303) > mid * there(x, z) * smooth(0.45, 0.9, row(nz, x, z)) || shut(x, z)) continue;
    const s = at(i, j, 304) ** 2; heap(x, z, 520 + 800 * s, low + (high - low) * (0.10 + 0.24 * s * at(i, j, 305)), i + 500, j); if (i === 12) yield;
  }
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {                                // (most of them very small, every fourth going to rags)
    const x = (i + at(i, j, 401)) * W / B, z = (j + at(i, j, 402)) * W / B; if (at(i, j, 403) > small * there(x, z) * (0.06 + 0.94 * smooth(0.35, 0.85, row(nz, x, z))) || shut(x, z)) continue;
    const s = at(i, j, 404) ** 2.2, r = 210 + 430 * s, old = at(i, j, 405) < (spec.rags ?? 0.26);
    if (old) dome(x, z, r * 2.0, r * 0.8, 0.045 + 0.03 * s, 0.42, 0.9); else { dome(x, z, r * 1.25, r, 0.045 + 0.055 * s, 0.9, 0.6); if (s > 0.1) dome(x + r * 0.35 * (at(i, j, 406) * 2 - 1), z + r * 0.3 * (at(i, j, 407) * 2 - 1), r * 0.6, r * 0.55, 0.06 + 0.10 * s, 0.93, 0.4); }
    if (i === 40 && j % 6 === 5) yield;
  }
}
// Dusk's towers (and what the rainbow and the night have of them) as families: each only as tall as it is broad, shoulders on it, and round the feet of the great ones, down the
// wind of them most, middling and small ones in rows. Before, some stood alone and upright in the haze like chimneys. The great ones stay where they always were.
function* grouped(cov, top, N, nz, spec, how) {
  yield* settle(cov, top, N, nz, how);
  yield* rows(cov, top, N, nz, about(cov, N), 0.5 * spec.family, 0.8 * spec.family, 0.07, 0.62, spec);
}
// how much cloud there is round a place and up the wind of it, 0 to 1 (counted once, for every 2 km)
function about(cov, N) {
  const C = 32, S = N / C, g = new Float32Array(C * C), wide = new Float32Array(C * C);
  for (let i = 0; i < N * N; i++) if (cov[i] > 0.3) g[Math.floor(i / N / S) * C + Math.floor(i % N / S)] += 1 / (S * S);
  for (let z = 0; z < C; z++) for (let x = 0; x < C; x++) for (let j = -1; j <= 1; j++) for (let i = -2; i <= 1; i++) wide[z * C + x] += 0.11 * g[(z + j & C - 1) * C + (x + i & C - 1)];
  return (x, z) => smooth(0.10, 0.45, wide[(Math.floor(z * C / W) & C - 1) * C + (Math.floor(x * C / W) & C - 1)]);
}

// A heap is about as broad as it is tall. Out of the noise alone came pillars with walls, which far off stood in the haze like tombstones, and lone specks as round as
// balloons: so a top may only stand as high as there is cloud for about 2 km round it, and what stands all alone thins out to shreds. (Two sweeps of a sliding sum.)
export function* settle(cov, top, N, nz, { tall = 0.86, lone = 0.14, torn = 0.48, dome = 0 } = {}) {
  const M = N - 1, R = 7, side = 2 * R + 1, a = new Float32Array(N * N), b = new Float32Array(N * N);
  for (let turn = 0, from = cov; turn < 2; turn++, from = a) {
    for (let y = 0; y < N; rest(y) && (yield), y++) { const r = y * N; let sum = 0; for (let k = -R; k <= R; k++) sum += from[r + (k & M)]; for (let x = 0; x < N; x++) { b[r + x] = sum / side; sum += from[r + ((x + R + 1) & M)] - from[r + ((x - R) & M)]; } }
    for (let x = 0; x < N; rest(x) && (yield), x++) { let sum = 0; for (let k = -R; k <= R; k++) sum += b[(k & M) * N + x]; for (let y = 0; y < N; y++) { a[y * N + x] = sum / side; sum += b[((y + R + 1) & M) * N + x] - b[((y - R) & M) * N + x]; } }
  }
  for (let i = 0; i < N * N; i++) {
    if (i % (N * 64) === N * 64 - 1) yield; if (cov[i] <= 0) continue;
    // (round 37: broad shoulders and heads a mile apart. Falling evenly from its heart to its rim every far tower was a tent; the root of the cover makes a dome of it)
    const s = a[i], x = i % N / N, y = Math.floor(i / N) / N, broad = 0.45 * s + 0.50 * Math.sqrt(1 - (1 - s) * (1 - s)), cap = 0.045 + tall * broad * (0.80 + 0.36 * smooth(0.36, 0.64, nz(1, x * 29 + 0.7, y * 29 + 0.1))) * (1 - dome * (1 - smooth(0.25, 0.85, s))) * (0.55 - 0.2 * dome + (0.9 + 0.7 * dome) * smooth(0.30, 0.70, nz(1, x * 4 + 0.6, y * 4 + 0.35) * 0.45 + nz(0, x * 13, y * 13 + 0.4) * 0.55)), t = top[i] * Math.pow(Math.max(cov[i], 0.10) / 0.88, -0.5);      // (and unevenly, in shoulders: smooth domes were igloos. `dome`: the great ones low at their edges, or they had walls)
    top[i] = t < cap * 0.6 ? t : cap * (1 - 0.4 * Math.exp(-(t / cap - 0.6) / 0.4));      // (it bends over toward the cap instead of being cut off at it)
    if (lone) cov[i] *= smooth(0.2 * lone, lone, s) * (1 - torn * (1 - smooth(lone, 0.46, s)));      // (`torn`: the small ones thinner, so that the noise bites through them: a small cloud is a rag, not an egg)
  }
}

// The rest of a weather map, from its cover and tops: how far each clear square is from the nearest cloud (so the
// cloud pass can stride across clear air) and the tallest top nearby (so it can stride down to the tops from
// above). The same sums as makeWeather() in textures.js, and packed the same way.
export const packWeather = (cov, top, N) => whole(packing(cov, top, N, 0.03));      // (as dusk's: heaps, `bare` below)
const rest = y => (y & 63) === 63;                         // (every pass over the map stops for breath after 64 rows: see cloudSteps)
const whole = g => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
// (`bare`: a cover so thin that no cloud ever stands in it counts as open sky: rays stride further there. BARE in shaders.js, cloudAt in world.js)
function* packing(cov, top, N, bare = 0.003) {
  const M = N - 1, d = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) d[i] = cov[i] > bare ? 0 : 1e9;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < N; rest(y) && (yield), y++) {
      const r = y * N, up = ((y - 1) & M) * N;
      for (let x = 0; x < N; x++) {
        const xl = (x - 1) & M, xr = (x + 1) & M;
        let v = d[r + x];
        if (v === 0) continue;
        v = Math.min(v, d[r + xl] + 1, d[up + x] + 1, d[up + xl] + 1.4142, d[up + xr] + 1.4142);
        d[r + x] = v;
      }
    }
    for (let y = N - 1; y >= 0; rest(y) && (yield), y--) {
      const r = y * N, dn = ((y + 1) & M) * N;
      for (let x = N - 1; x >= 0; x--) {
        const xl = (x - 1) & M, xr = (x + 1) & M;
        let v = d[r + x];
        if (v === 0) continue;
        v = Math.min(v, d[r + xr] + 1, d[dn + x] + 1, d[dn + xr] + 1.4142, d[dn + xl] + 1.4142);
        d[r + x] = v;
      }
    }
  }
  const R = 9, tmp = new Float32Array(N * N), maxTop = new Float32Array(N * N);
  for (let y = 0; y < N; rest(y) && (yield), y++) for (let x = 0; x < N; x++) {
    let m = 0;
    for (let k = -R; k <= R; k++) { const j = y * N + ((x + k) & M); if (cov[j] > bare && top[j] > m) m = top[j]; }
    tmp[y * N + x] = m;
  }
  for (let y = 0; y < N; rest(y) && (yield), y++) for (let x = 0; x < N; x++) {
    let m = 0;
    for (let k = -R; k <= R; k++) { const v = tmp[((y + k) & M) * N + x]; if (v > m) m = v; }
    maxTop[y * N + x] = m;
  }
  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    data[i * 4] = Math.round(cov[i] * 255);
    data[i * 4 + 1] = Math.round(top[i] * 255);
    data[i * 4 + 2] = Math.min(255, Math.floor(d[i] * 2));
    data[i * 4 + 3] = Math.min(255, Math.ceil(maxTop[i] * 255));
  }
  return data;
}

const torn = (nz, u, v) => 0.11 * (nz(0, u * 14 + 0.3, v * 14 + 0.7) - 0.5) + 0.07 * (nz(1, u * 30 + 0.8, v * 30 + 0.2) - 0.5);

// The underside of a deck is no ceiling: long rolls lie across the wind, 1.6 km from one to the next, bent, broken off and run together, with lumps along them.
// 0 is the belly of one, 1 the hollow between two (solid() in shaders.js hangs the underside by it, the light goes by it too).
function rolls(nz, u, v) {
  const bend = (nz(0, u * 4 + 0.4, v * 4 + 0.1) - 0.5) * 5 + (nz(1, u * 10 + 0.2, v * 10 + 0.5) - 0.5) * 2.2, wave = 0.5 + 0.5 * Math.cos(6.2832 * (16 * u + 38 * v + bend));
  return Math.min(1, Math.max(0, Math.pow(wave, 1.6) * smooth(0.30, 0.62, nz(1, u * 6 + 0.7, v * 6 + 0.3)) * 1.15 + 0.9 * smooth(0.46, 0.80, nz(0, u * 20 + 0.1, v * 20 + 0.6)) - 0.08));
}

// Mist on the sea is a sea itself: long low swells stand in it across the wind, 900 m from crest to crest, here strong and there gone, small lumps on their backs.
function swell(nz, u, v) {
  const bend = (nz(0, u * 4 + 0.2, v * 4 + 0.9) - 0.5) * 4 + (nz(1, u * 14 + 0.6, v * 14 + 0.1) - 0.5) * 1.6, wave = 0.5 + 0.5 * Math.cos(6.2832 * (62 * u + 30 * v + bend));
  return 0.68 * wave * (0.25 + 0.75 * smooth(0.32, 0.60, nz(1, u * 6 + 0.5, v * 6 + 0.2))) + 0.40 * smooth(0.30, 0.72, nz(0, u * 30 + 0.4, v * 30 + 0.8)) + 0.24 * smooth(0.35, 0.65, nz(1, u * 10, v * 10 + 0.4));
}
// What an island leaves in it: a lane of thin mist down the wind, and eddies that turn away from one side of it and the other by turns, as they do behind a post in a stream.
// Gives where to look the noise up instead (it is wound round the eddies' hearts: that alone draws their arms), and how much mist is left.
const wound = [0, 0, 1];
function wake(list, x, z) {
  let left = 1, near = false; const W = 65536;
  for (const [ix, iz, r] of list) {
    let dx = x - ix, dz = z - iz; dx -= W * Math.round(dx / W); dz -= W * Math.round(dz / W);
    const s = (dx * 12 + dz * 5) / 13, c = (dz * 12 - dx * 5) / 13; if (s < -r || s > r * 9 || Math.abs(c) > r * 2.6) continue; near = true;
    let a = s, b = c;
    for (let m = 0; m < 5; m++) {
      const side = m % 2 ? -1 : 1, es = r * (1.9 + 1.45 * m), ec = side * r * (0.55 + 0.05 * m), q = Math.hypot(a - es, b - ec) / (r * (0.80 + 0.06 * m)), t = side * 3.4 * Math.exp(-q * q * 1.6) * (1 - 0.12 * m);
      if (q < 2.2) { const cs = Math.cos(t), sn = Math.sin(t), ka = a - es, kb = b - ec; a = es + ka * cs - kb * sn; b = ec + ka * sn + kb * cs; }
    }
    left *= 1 - 0.88 * Math.exp(-((b / (r * (0.42 + 0.02 * a / r))) ** 2)) * smooth(-0.2, 0.7, a / r) * (1 - smooth(4.5, 9, a / r));
    x += ((a - s) * 12 - (b - c) * 5) / 13; z += ((a - s) * 5 + (b - c) * 12) / 13;
  }
  wound[0] = x / W; wound[1] = z / W; wound[2] = near ? Math.min(left, 0.999) : 1; return wound;
}

// A front that stands (sky-front.js, Standing). From the clear side inward: a low torn shelf of cloud that runs before it, the wall itself, towers of every height
// shoulder to shoulder with bays and capes in their line, behind them the deck they grow out of, going to pieces at its far side. In the clear: a few heaps,
// more of them toward the sun, so that it comes down between them, and none for `open` metres round where a flight starts.
function* walled(cov, top, N, nz, spec) {
  const f = new Standing(spec.wall), cell = W / N, wide = spec.wall.wide, [t0, t1] = spec.thick;
  for (let y = 0; y < N; rest(y) && (yield), y++) for (let x = 0; x < N; x++) {
    const s = -f.along((x + 0.5) * cell, (y + 0.5) * cell); if (s < -4600 || s > wide + 5200) continue;
    const u = x / N, v = y / N, bays = nz(0, u * 5 + 0.2, v * 5 + 0.6) - 0.5, capes = nz(1, u * 17 + 0.7, v * 17 + 0.1) - 0.5, o = y * N + x;
    const d = s + 5200 * bays + 2100 * capes, roll = rolls(nz, u, v), back = wide - s + 7000 * bays + 5000 * capes;      // (metres in behind its edge, and to its end)
    const deck = smooth(-250, 650, d) * smooth(-1800, 2600, back);
    let c = 0.97 * deck * (1 - 0.5 * roll * smooth(1800, 4500, d)), t = deck > 0 ? (t0 + (t1 - t0) * smooth(0.3, 0.7, nz(1, u * 3 + 0.2, v * 3 + 0.7))) * (0.5 + 0.5 * deck) * (1.1 - 0.4 * roll) : 0;
    const line = smooth(-250, 1500, d) * (1 - smooth(5200, 9500, d));      // the wall
    if (line > 0) {
      const big = smooth(0.34, 0.66, nz(0, u * 9 + 0.5, v * 9 + 0.3)), h = spec.tall * (0.56 + 0.26 * big + 0.12 * (nz(0, u * 27 + 0.1, v * 27 + 0.8) - 0.5)) * Math.pow(line, 0.5) * (0.55 + 0.45 * smooth(600, 4200, d));
      if (h > t) t = h; c = Math.max(c, 0.97 * Math.min(1, line * 2.2));
    }
    const lip = smooth(-2900, -2000, d) * (1 - smooth(-900, 250, d)) * smooth(0.46, 0.60, nz(1, u * 7 + 0.4, v * 7 + 0.9));      // the shelf before it
    if (lip > 0.05) { c = Math.max(c, 0.66 * lip); t = Math.max(t, 0.05 + 0.04 * lip); }
    cov[o] = c; top[o] = Math.min(1, t);
  }
  // its towers: great heaps shoulder to shoulder in three ranks, each higher than the one before it, laid as noon's are (out of the noise alone they were a row of flames; all in one rank a cliff with flutes), the last up to the roof of the weather
  const { heap } = builder(cov, top, N, nz), long = W * Math.SQRT2;
  for (const [n, deep, low1, more, size] of [[35, 900, 0.30, 0.34, 1900], [25, 2700, 0.62, 0.34, 2700], [17, 5200, 0.90, 0.24, 3300]]) for (let i = 0; i < n; i++) {
    const t = (i + 0.7 * at(i, n, 611)) * long / n, l = -(deep + 1900 * at(i, n, 612)), k = at(i, n, 613);
    heap(f.x + f.dx * l - f.dz * t, f.z + f.dz * l + f.dx * t, size + 1500 * k, spec.tall * (low1 + more * k), i + 800, n); if (i % 3 === 2) yield;
  }
  // (a tower narrower than it is tall leans down the wind like a fin, and from the start the wall was a saw: its heights are evened out over half a mile, and the noise cuts the heads out of that)
  const M = N - 1, R = 3, one = new Float32Array(N * N);
  for (let turn = 0; turn < 2; turn++) for (let y = 0; y < N; rest(y) && (yield), y++) for (let x = 0; x < N; x++) {      // (along the rows into `one`, down the columns back again)
    const o = y * N + x; let sum = 0; if (turn) { for (let k = -R; k <= R; k++) sum += one[((y + k) & M) * N + x]; } else { for (let k = -R; k <= R; k++) sum += top[y * N + ((x + k) & M)]; one[o] = sum / (2 * R + 1); continue; }
    if (top[o] > 0.16) top[o] = 0.16 + (top[o] - 0.16) * 0.48 + (Math.max(sum / (2 * R + 1), 0.16) - 0.16) * 0.52;
  }
  for (let i = 0; i < 130; i++) {      // the great ones toward the sun, close enough together that it comes down between them
    const x = at(i, 3, 601) * W, z = at(i, 3, 602) * W, s = f.along(x, z), a = s < 0 ? s + ACROSS : s; if (a < 15500 || a > ACROSS - wide - 4500 || at(i, 3, 603) > 0.75) continue;
    heap(x, z, 1100 + 1700 * at(i, 3, 604), 0.16 + 0.34 * at(i, 3, 604) * at(i, 3, 605), i + 700, 3); if (i % 8 === 7) yield;
  }
  for (let i = 0; i < N * N; i++) if (top[i] > 0.80) top[i] = 0.80 + 0.18 * (1 - Math.exp(-(top[i] - 0.80) / 0.18));      // (the roof of the weather: they spread out under it instead of being cut off)
  yield* rows(cov, top, N, nz, (x, z) => { const s = f.along(x, z), a = s < 0 ? s + ACROSS : s; return a < 3000 || a > ACROSS - wide - 2500 ? 0 : 0.30 + 0.70 * smooth(11000, 17000, a); }, 0.45, 0.75, 0.05, 0.34, spec);
}
const ACROSS = W / Math.SQRT2;

// The weather map for a sky. `dusk` is the map the world was built with ({ cov, top, N, data }), `noise` the
// tiling noise as { data, N }. Returns { cov, top, N, data, share } (share: how much of the sky has any cloud).
export const makeSkyClouds = (spec, dusk, noise) => whole(cloudSteps(spec, dusk, noise));
// The same a slice at a time, a few milliseconds each, for while somebody flies: call next() once a frame until it is done; its value is the map.
export function* cloudSteps(spec, dusk, noise) {
  const N = dusk.N;
  if (!spec || spec.kind === 'towers' && !spec.family) return dusk;
  const cov = new Float32Array(N * N), top = new Float32Array(N * N);
  const [t0, t1] = spec.thick ?? [0.1, 0.2], from = spec.from ?? 0.5, to = spec.to ?? 0.65;
  if (spec.lay) yield* spec.lay(cov, top, N, sampler(noise), spec);      // (a country that lays its own: areas/peaks-sky.js)
  else if (spec.kind === 'towers') { cov.set(dusk.cov); top.set(dusk.top); yield; yield* grouped(cov, top, N, sampler(noise), spec, { tall: 1.7, lone: 0.12, torn: 0.35, dome: 0.55 }); }
  else if (spec.kind === 'few') {
    // only the hearts of dusk's biggest clouds are left standing, nearly as tall as they were
    const [ox, oz, or] = spec.open ?? [0, 0, 0], cell = 65536 / N, far = d => Math.abs(d - 65536 * Math.round(d / 65536));
    const nz = sampler(noise);
    for (let i = 0; i < N * N; i++) {
      if (i % (N * 64) === N * 64 - 1) yield;
      const x = i % N / N, y = Math.floor(i / N) / N, c = dusk.cov[i] < 0.02 ? 0 : dusk.cov[i] + 0.7 * (nz(0, x * 6 + 0.2, y * 6 + 0.9) - 0.5) + 0.35 * (nz(1, x * 9, y * 9 + 0.3) - 0.5);      // (bays and capes along their sides: a cut straight through left straight walls)
      const away = or ? smooth(or, or * 1.25, Math.hypot(far((i % N + 0.5) * cell - ox), far((Math.floor(i / N) + 0.5) * cell - oz))) : 1;
      const k = smooth(from, to, c) * away;
      cov[i] = 0.9 * k; top[i] = k > 0 ? 0.06 + (Math.max(dusk.top[i], 0.06) - 0.06) * Math.pow(k, 0.7) : 0.04;      // (domes again: cut out of dusk's as they stood they had walls)
    }
    for (const [tx, tz, r] of spec.thin ?? []) {
      const n = Math.ceil(r / cell), cx = Math.floor(tx / cell), cz = Math.floor(tz / cell);
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        const x = (cx + i) & (N - 1), z = (cz + j) & (N - 1), o = z * N + x, k = 1 - smooth(0.45, 1, Math.hypot(i, j) * cell / r);
        const c = 0.72 * smooth(0.36, 0.58, nz(1, x / N * 5 + 0.3, z / N * 5 + 0.6) * 0.6 + k * 0.28) * Math.min(1, k * 2.5);
        if (c > cov[o]) { cov[o] = c; if (top[o] < 0.075) top[o] = 0.045 + 0.03 * c; }
      }
    }
  } else if (spec.kind === 'wall') yield* walled(cov, top, N, sampler(noise), spec);
  else if (spec.kind === 'heaps') yield* heaps(cov, top, N, spec, sampler(noise));
  else {
    const nz = sampler(noise), c = new Float32Array(N * N), hist = new Uint32Array(1024);
    // (rolls, swells and torn shores repeat after half the world, 33 km: a quarter of the sums)
    const H = N / 2, form = spec.wakes ? swell : spec.ragged > 0 ? rolls : null, tile = form && new Float32Array(H * H), rim = form && new Float32Array(H * H), su = spec.shift?.[0] ?? 0, sv = spec.shift?.[1] ?? 0;
    if (form) for (let y = 0; y < H; rest(y) && (yield), y++) for (let x = 0; x < H; x++) { const o = y * H + x, u = x / N, v = y / N; tile[o] = form(nz, u, v); rim[o] = torn(nz, u + su, v + sv); }
    for (let y = 0; y < N; rest(y) && (yield), y++) for (let x = 0; x < N; x++) {
      const eddy = spec.wakes ? wake(spec.wakes, (x + 0.5) * 65536 / N, (y + 0.5) * 65536 / N) : null, u = (eddy ? eddy[0] : x / N) + (spec.shift?.[0] ?? 0), v = (eddy ? eddy[1] : y / N) + (spec.shift?.[1] ?? 0);
      const groups = nz(0, u * 3 + 0.13, v * 3 + 0.71);            // lumps about 5 km apart
      const regions = nz(0, u + 0.37, v + 0.61);                   // broad busy and empty areas
      let k = groups * 0.45 + regions * 0.55 + (form ? eddy && eddy[2] < 1 ? torn(nz, u, v) : rim[(y & H - 1) * H + (x & H - 1)] : 0);                     // 'sheet', 'deck' and 'storm' (the last two: the shores of a deck's rifts are torn)
      if (eddy) k -= 0.30 * (1 - eddy[2]);
      c[y * N + x] = k;
      hist[Math.min(1023, Math.max(0, Math.floor(k * 1024)))]++;
    }
    // the levels of the noise that leave the asked-for share of the sky clear, and fully covered
    const level = share => { let n = 0; const want = share * N * N; for (let b = 0; b < 1024; b++) { n += hist[b]; if (n >= want) return (b + 1) / 1024; } return 1; };
    const lo = level(spec.clear ?? 0.6), hi = Math.max(level(spec.whole ?? 0.9), lo + 0.004);
    for (let y = 0; y < N; rest(y) && (yield), y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, k = (spec.cover ?? 0.9) * smooth(lo, hi, c[i]);
      if (spec.wakes) { const e = wake(spec.wakes, (x + 0.5) * 65536 / N, (y + 0.5) * 65536 / N); cov[i] = k; top[i] = t0 + (t1 - t0) * Math.min(1, e[2] < 1 ? swell(nz, e[0], e[1]) : tile[(y & H - 1) * H + (x & H - 1)]) * smooth(0, 0.6, k); continue; }
      cov[i] = spec.ragged > 0 ? k * (1 - 0.5 * tile[(y & H - 1) * H + (x & H - 1)]) : k;
      top[i] = Math.min(1, t0 + (t1 - t0) * smooth(0.3, 0.7, nz(1, x / N * 2 + 0.2, y / N * 2 + 0.7)) * Math.sqrt(k) * (form ? 1.12 - 0.42 * tile[(y & H - 1) * H + (x & H - 1)] : 1));      // (a heap is a dome: low at its rim)
    }
    if (spec.kind === 'storm') {
      // the towers: lumps about 8 km apart, ragged at the edge, their hearts solid to the top (and none within 2 km of
      // the first 6 km a free flight covers: it starts in the open)
      const tw = (x, y) => nz(0, x * 2, y * 2) * 0.84 + nz(1, x * 5 + 0.1, y * 5 + 0.35) * 0.16;
      hist.fill(0);
      for (let y = 0; y < N; rest(y) && (yield), y++) for (let x = 0; x < N; x++) { const k = tw(x / N, y / N); c[y * N + x] = k; hist[Math.min(1023, Math.max(0, Math.floor(k * 1024)))]++; }
      const a = level(spec.towers[0]), b = Math.max(level(spec.towers[1]), a + 0.004);
      const wide = new Float32Array(N * N), tall = new Float32Array(N * N);
      for (let i = 0; i < N * N; i++) {
        const k = smooth(a, b, c[i]);
        if (k > 0) { wide[i] = Math.min(1, k * 2.4); tall[i] = spec.tall * (0.62 + 0.5 * smooth(0.32, 0.68, nz(1, (i % N) / N * 5 + 0.7, Math.floor(i / N) / N * 5 + 0.2))) * (0.25 + 0.75 * k); }
      }
      yield* settle(wide, tall, N, nz, { tall: 1.5, lone: 0, torn: 0, dome: 0.6 });      // (heaped up toward its heart, as broad as tall: the small ones stood over the deck like a wood of firs)
      for (let i = 0; i < N * N; i++) if (wide[i] > 0) { cov[i] = Math.max(cov[i], (spec.cover ?? 0.9) * wide[i]); top[i] = Math.max(top[i], tall[i]); }
    }
  }
  if (spec.kind === 'sheet' && spec.family) {      // (dawn's thin sheets: broken into bands across the wind, as a high sheet ripples, and flecks in rows where they fray)
    const nz = sampler(noise);
    for (let i = 0; i < N * N; i++) {
      if (i % (N * 64) === N * 64 - 1) yield; if (cov[i] <= 0) continue;
      const u = i % N / N, v = Math.floor(i / N) / N, bend = (nz(0, u * 3 + 0.4, v * 3 + 0.1) - 0.5) * 6 + (nz(1, u * 12 + 0.2, v * 12 + 0.5) - 0.5) * 1.6, band = 0.5 + 0.5 * Math.cos(6.2832 * (36 * u + 15 * v + bend));
      const k = 1 - 0.75 * band * smooth(0.40, 0.60, nz(1, u * 5 + 0.7, v * 5 + 0.3)); cov[i] *= k; top[i] *= 0.6 + 0.4 * k; if (cov[i] < 0.06) cov[i] = 0;
    }
    yield* rows(cov, top, N, nz, about(cov, N), 0, 0.55 * spec.family, 0.05, 0.10, spec);
    for (let i = 0; i < N * N; i++) if (top[i] > t1) top[i] = t1;      // (thin, all of it)
  }
  if (spec.kind === 'few') yield* grouped(cov, top, N, sampler(noise), spec, { tall: 1.5, lone: 0.16, torn: 0.3, dome: 0.5 });
  let any = 0;
  for (let i = 0; i < N * N; i++) if (cov[i] > 0.003) any++;
  const packed = yield* packing(cov, top, N, (spec.billow ?? 0) > 0.84 && (spec.fill ?? 0) < 0.31 ? 0.03 : 0.003); if (spec.sea) yield* finely(packed, cov, top, N); return { cov, top, N, data: packed, share: any / (N * N) };
}
// the height of a sea of cloud to a tenth of a metre: the whole steps in the second byte as ever, what is left over in the third, wherever there is cloud all round (weatherAt in shaders.js)
function* finely(data, cov, top, N) {
  const M = N - 1, on = (x, y) => cov[(y & M) * N + (x & M)] > 0.02;
  for (let y = 0; y < N; rest(y) && (yield), y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!on(x, y) || !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1) || !on(x - 1, y - 1) || !on(x + 1, y + 1) || !on(x + 1, y - 1) || !on(x - 1, y + 1)) continue; const t = Math.min(254.99, top[i] * 255), h = Math.floor(t); data[i * 4 + 1] = h; data[i * 4 + 2] = Math.round((t - h) * 255); }
}
