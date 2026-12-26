// The clouds each sky has: where they are, how tall, and what they are made of. Plain numbers, no graphics, so it
// runs in plain Node (tools/scenerybasetest.node.mjs).
//
// A weather map is what the cloud pass and the fight's own cloud questions both read: for every 128 m square of the
// world, how much of it is covered (cov) and how tall the cloud there may grow (top, as a share of 5,000 m).
// 'dusk' keeps the map the game was tuned with (textures.js). The other skies build their own here, out of the
// same tiling noise the sea and land already use, so a new map costs a few hundredths of a second, once.
//
// Each sky's `cloud` block in sky.js:
//   kind    'towers' (dusk's own map), 'few' (only the hearts of dusk's biggest clouds), 'puffs' (small separate
//           heaps), 'sheet' (thin broken sheets), 'deck' (one layer from horizon to horizon, with rifts in it),
//           'storm' (a deck with towers standing up out of it: `towers` [from, to] is the share of the sky without one
//           and the share short of a full one, `tall` how high they go)
//   open    ('few') [x, z, radius]: no cloud at all within so many metres of there
//   thin    ('few') [[x, z, radius], ...]: a low thin sheet with holes in it over each of these places (the harbour towns); glow: how
//           strongly the lights below colour the cloud there (left out: not at all; at most two places)
//   shift   [across, down] moves the pattern, in shares of the world: so that a sky's rifts lie where they should
//   lift    metres the whole layer is raised above its usual 1,400 m
//   dense   how solid the cloud is (1 as at dusk; 0.5 lets light through)
//   fill    how far a covered column is filled in between its lumps (a deck is 0.4 or so; 0 leaves heaps)
//   ragged  how deep (a share of 5,000 m) the underside of a filled layer hangs in lumps (0 or left out: flat); under 0: how much a heap is filled in at its foot (noon), so it sits on one flat base
//   clear, whole   the share of the sky with no cloud at all, and the share that is less than fully covered
//           (so clear 0.13 leaves rifts over an eighth of the sky; for 'few', from and to are levels of dusk's cover)
//   cover   how solid the fullest cover is
//   drift   metres a second the wind carries the whole map (left out: it stands still, and the noise blows through it)
//   billow  1: round billows, cauliflower tops (0 or left out: dusk's torn, stringy lumps)
//   congest ('puffs') how much taller than `thick` allows the heaps grow in the busiest places: a few towers among many small ones
//   thick   [least, most] height of the cloud as a share of 5,000 m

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

// A heap is about as broad as it is tall. Out of the noise alone came pillars with walls, which far off stood in the haze like tombstones, and lone specks as round as
// balloons: so a top may only stand as high as there is cloud for about 2 km round it, and what stands all alone thins out to shreds. (Two sweeps of a sliding sum.)
export function* settle(cov, top, N, nz, { tall = 0.86, lone = 0.14, torn = 0.48, dome = 0 } = {}) {
  const M = N - 1, R = 7, side = 2 * R + 1, a = new Float32Array(N * N), b = new Float32Array(N * N);
  for (let turn = 0, from = cov; turn < 2; turn++, from = a) {
    for (let y = 0; y < N; rest(y) && (yield), y++) { const r = y * N; let sum = 0; for (let k = -R; k <= R; k++) sum += from[r + (k & M)]; for (let x = 0; x < N; x++) { b[r + x] = sum / side; sum += from[r + ((x + R + 1) & M)] - from[r + ((x - R) & M)]; } }
    for (let x = 0; x < N; rest(x) && (yield), x++) { let sum = 0; for (let k = -R; k <= R; k++) sum += b[(k & M) * N + x]; for (let y = 0; y < N; y++) { a[y * N + x] = sum / side; sum += b[((y + R + 1) & M) * N + x] - b[((y - R) & M) * N + x]; } }
  }
  for (let i = 0; i < N * N; i++) {
    if (cov[i] <= 0) continue;
    const s = a[i], x = i % N / N, y = Math.floor(i / N) / N, cap = 0.045 + tall * s * (1 - dome * (1 - smooth(0.25, 0.85, s))) * (0.55 - 0.2 * dome + (0.9 + 0.7 * dome) * smooth(0.30, 0.70, nz(1, x * 4 + 0.6, y * 4 + 0.35) * 0.45 + nz(0, x * 13, y * 13 + 0.4) * 0.55)), t = top[i];      // (and unevenly, in shoulders: smooth domes were igloos. `dome`: the great ones low at their edges, or they had walls)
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

// The weather map for a sky. `dusk` is the map the world was built with ({ cov, top, N, data }), `noise` the
// tiling noise as { data, N }. Returns { cov, top, N, data, share } (share: how much of the sky has any cloud).
export const makeSkyClouds = (spec, dusk, noise) => whole(cloudSteps(spec, dusk, noise));
// The same a slice at a time, a few milliseconds each, for while somebody flies: call next() once a frame until it is done; its value is the map.
export function* cloudSteps(spec, dusk, noise) {
  const N = dusk.N;
  if (!spec || spec.kind === 'towers') return dusk;
  const cov = new Float32Array(N * N), top = new Float32Array(N * N);
  const [t0, t1] = spec.thick ?? [0.1, 0.2], from = spec.from ?? 0.5, to = spec.to ?? 0.65;
  if (spec.kind === 'few') {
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
  } else {
    const nz = sampler(noise), c = new Float32Array(N * N), hist = new Uint32Array(1024);
    for (let y = 0; y < N; rest(y) && (yield), y++) for (let x = 0; x < N; x++) {
      const u = x / N + (spec.shift?.[0] ?? 0), v = y / N + (spec.shift?.[1] ?? 0);
      const groups = nz(0, u * 3 + 0.13, v * 3 + 0.71);            // lumps about 5 km apart
      const regions = nz(0, u + 0.37, v + 0.61);                   // broad busy and empty areas
      let k;
      if (spec.kind === 'puffs') {                                 // heaps 2 km apart, gathered in streets down the wind with clear lanes between (`streets`: how strictly)
        k = nz(1, u * 4 + 0.55, v * 4 + 0.19) * 0.72 + groups * 0.28 + (regions - 0.5) * 0.3 + 0.24 * (nz(0, u * 14 + 0.3, v * 14 + 0.7) - 0.5) + 0.10 * (nz(1, u * 17 + 0.8, v * 17 + 0.2) - 0.5);      // (the last two: bays and capes a few hundred metres deep along their sides)
        if (spec.streets) k += spec.streets * Math.cos(6.2832 * (5 * u - 12 * v + (nz(0, u * 2 + 0.3, v * 2 + 0.8) - 0.5) * 1.6));      // (5.0 km from one to the next, whole ones in the world so its seam does not show)
      }
      else k = groups * 0.45 + regions * 0.55;                     // 'sheet', 'deck' and 'storm'
      c[y * N + x] = k;
      hist[Math.min(1023, Math.max(0, Math.floor(k * 1024)))]++;
    }
    // the levels of the noise that leave the asked-for share of the sky clear, and fully covered
    const level = share => { let n = 0; const want = share * N * N; for (let b = 0; b < 1024; b++) { n += hist[b]; if (n >= want) return (b + 1) / 1024; } return 1; };
    const lo = level(spec.clear ?? 0.6), hi = Math.max(level(spec.whole ?? 0.9), lo + 0.004);
    for (let y = 0; y < N; rest(y) && (yield), y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, k = (spec.cover ?? 0.9) * smooth(lo, hi, c[i]);
      cov[i] = k;
      top[i] = Math.min(1, t0 + (t1 - t0) * smooth(0.3, 0.7, nz(1, x / N * 2 + 0.2, y / N * 2 + 0.7)) * (spec.congest ? 1 + spec.congest * smooth(0.55, 0.75, nz(0, x / N * 3 + 0.13, y / N * 3 + 0.71)) : 1) * (spec.kind === 'puffs' ? k * (0.35 + 1.1 * smooth(0.30, 0.70, nz(1, x / N * 7 + 0.4, y / N * 7 + 0.1))) : Math.sqrt(k)));      // (a heap is a dome: low at its rim)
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
  if (spec.kind === 'few' || spec.kind === 'puffs') yield* settle(cov, top, N, sampler(noise), spec.kind === 'few' ? { tall: 1.5, lone: 0.16, torn: 0.3, dome: 0.5 } : {});
  let any = 0;
  for (let i = 0; i < N * N; i++) if (cov[i] > 0.003) any++;
  return { cov, top, N, data: yield* packing(cov, top, N, (spec.billow ?? 0) > 0.84 && (spec.fill ?? 0) < 0.31 ? 0.03 : 0.003), share: any / (N * N) };
}
