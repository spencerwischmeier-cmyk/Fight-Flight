// A weather front: the line along which one sky's weather gives way to another's (sky-change.js). It comes in from ahead of
// whoever is flying, passes over the place where the change began at half time, and goes on behind them. On one side of it
// stand the old clouds, on the other the new ones, and where one of the two is the storm it brings (or takes away) a wall of
// towers with the rain under it (storm.js), and the rough sea starts there too (shaders.js, ocean()).
//
// Plain numbers, no graphics: tools/skyfronttest.node.mjs checks it.
const WORLD = 65536, HALF = WORLD / 2, CELL = 128;
const near = d => d - WORLD * Math.floor((d + HALF) / WORLD);          // a distance on a world that repeats, the short way round
const ease = x => { const t = x < 0 ? 0 : x > 1 ? 1 : x; return t * t * (3 - 2 * t); };

// Distances are squeezed so that all the world has changed when the time is up, though the line crosses the sky near by at a
// speed one can watch: s metres from the start along its way count as s / (1 + |s| / R), never more than R.
export class Front {
  constructor() { this.x = this.z = 0; this.dx = 1; this.dz = 0; this.R = 8000; this.W = 1400; this.lead = -9400; this.line = -1e6; this.wide = 1e6; this.pace = 0; }
  // from (x, z), moving along (dx, dz); `seconds`: how long it all takes
  begin(x, z, dx, dz, seconds) {
    const l = Math.hypot(dx, dz) || 1;
    this.x = x; this.z = z; this.dx = dx / l; this.dz = dz / l; this.R = Math.min(10000, Math.max(5000, seconds * 180)); this.W = 1400;
    this.pace = (this.R + this.W) / (this.W * seconds);              // how much of its own width it moves on in a second
    return this.at(0);
  }
  // k of the way through: `line` is how far from the start the middle of it is now (metres), `wide` half its width there
  at(k) {
    const l = this.lead = (2 * k - 1) * (this.R + this.W), c = Math.min(0.92, Math.abs(l) / this.R), m = c * this.R / (1 - c);
    this.line = l < 0 ? -m : m; this.wide = this.W / ((1 - c) * (1 - c));
    return this;
  }
  along(x, z) { return near(x - this.x) * this.dx + near(z - this.z) * this.dz; }      // metres from the start, along its way
  // how far the new weather has come at (x, z): 0 not yet, 1 altogether
  share(x, z) { const s = this.along(x, z); return ease(0.5 + (this.lead - s / (1 + Math.abs(s) / this.R)) / (2 * this.W)); }
}

// A front that stands: the sky called 'front' (sky.js, `wall`). Clear evening on one side of its line, on the other a wall of towers with rain under it, a dark deck
// behind them, and out of that into the clear again. The line runs across the whole world corner to corner, so on a world that repeats it meets itself.
// `along` as Front's: metres from the line toward the clear side; the rain is under 0, `wide` metres of it. storm.js asks it where it rains, world.js where the sea is rough, sky-clouds.js lays the clouds by it.
const ACROSS = WORLD / Math.SQRT2;                                    // from the line to itself again, straight across
export class Standing {
  constructor({ at, wide }) { this.x = at[0]; this.z = at[1]; this.dx = -Math.SQRT1_2; this.dz = Math.SQRT1_2; this.wide = wide; this.line = 0; this.stands = true; }
  along(x, z) { const s = (x - this.x) * this.dx + (z - this.z) * this.dz; return s - ACROSS * Math.round(s / ACROSS); }
  share(x, z) { const s = this.along(x, z); return ease(0.5 - s / 2400) * ease(0.5 + (s + this.wide) / 3600); }
  // where the curtains of its rain hang: a row just inside the line and thinner ones behind it, each at its own depth
  curtains() {
    const out = [], h = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, long = WORLD * Math.SQRT2;
    for (const [gap, deep, more, wall, soft] of [[1450, 700, 1500, true, 1], [2600, 3600, 3400, false, 0.8], [3600, 8000, 3000, false, 0.55]]) {
      const n = Math.round(long / gap);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.6 * h(i, gap)) * long / n, l = -(deep + more * h(i, gap + 1)), r = (wall ? 1500 : 1700) + 800 * h(i, gap + 2), x = this.x + this.dx * l - this.dz * t, z = this.z + this.dz * l + this.dx * t;
        if (h(i, gap + 3) < (wall ? 0.06 : 0.3)) continue;      // (and here and there one sees through under it)
        out.push({ row: wall ? 0 : gap, x: x - WORLD * Math.floor(x / WORLD), z: z - WORLD * Math.floor(z / WORLD), r, wall, soft: soft * (0.62 + 0.38 * h(i, gap + 4)) });
      }
    }
    return out;
  }
}

// The weather map of the two skies at once. `a` and `b` are maps as sky-clouds.js makes them; b is laid `rx`, `rz` squares over,
// so that each lies where the wind has carried it. `lumps` is the tiling noise's bytes ({ data, N }); `foul` 1 where the new sky
// is the storm, -1 where the old one is, 0 for neither. `split`: the two lie at different heights, so no cloud may belong to both:
// each thins out toward the line and this share of the way from it to its edge is clear. rows() works out some rows of it at a time, a few each frame.
//
// A ray crossing the sky is told how far off the nearest cloud is and how high the tallest near by stands (packWeather in
// sky-clouds.js). Both are kept true, and close, here: well clear of the line a sky's own answers hold, up to the line itself.
export class MixedMap {
  constructor(a, b, rx, rz, front, lumps, foul, split = 0) {
    Object.assign(this, { N: a.N, a, b, rx, rz, front, foul, split, cov: new Float32Array(a.cov), top: new Float32Array(a.top), data: new Uint8Array(a.data), row: 0, swell: foul || split ? swellOf(lumps) : null });
  }
  // `n` rows more, from where the last call ended; ox, oz: how far the wind has carried the map. Returns the first of them
  rows(n, ox, oz) {
    const { N, a, b, front: f, cov, top, data, foul, split } = this, M = N - 1, first = this.row, two = 1 / (2 * f.W), A = a.data, B = b.data, off = 4 * f.W / CELL;
    const { rise, near: high, n: ln } = this.swell ?? { n: 256 }, lm = ln - 1, lx = foul > 0 ? this.rx : 0;      // (the storm's own towers grow from this same noise: sky-clouds.js. So the wall's are the ones that stay)
    for (let r = 0; r < n; r++) {
      const z = (first + r) & M, zn = near((z + 0.5) * CELL + oz - f.z), zs = zn * f.dz, ze = Math.abs(zn), bz = ((z + this.rz) & M) * N, lz = ((foul > 0 ? z + this.rz : z) & lm) * ln;
      for (let x = 0; x < N; x++) {
        const i = z * N + x, j = bz + ((x + this.rx) & M), xn = near((x + 0.5) * CELL + ox - f.x), s = xn * f.dx + zs, q = (f.lead - s / (1 + (s < 0 ? -s : s) / f.R)) * two + 0.5;
        const o = i * 4, p = j * 4, xe = xn < 0 ? -xn : xn, seam = (HALF - (xe > ze ? xe : ze)) / 64 - 8;      // (half the world away the two skies meet a second time, at the seam)
        let c, t, d, h;
        if (q <= 0) { c = a.cov[i]; t = a.top[i]; d = Math.min(A[o + 2], Math.max(B[p + 2], Math.min(-q * off - 8, seam))); h = q < -0.55 && seam > 12 ? A[o + 3] : Math.max(A[o + 3], B[p + 3]); }
        else if (q >= 1) { c = b.cov[j]; t = b.top[j]; d = Math.min(B[p + 2], Math.max(A[o + 2], Math.min((q - 1) * off - 8, seam))); h = q > 1.55 && seam > 12 ? B[p + 3] : Math.max(A[o + 3], B[p + 3]); }
        else {
          const l = foul || split ? rise[lz + ((x + lx) & lm)] : 0.5, k = ease(q + 3.2 * (l - 0.5) * q * (1 - q) * 0.6);      // (its edge runs in and out)
          const ca = a.cov[i], cb = b.cov[j], ta = a.top[i], tb = b.top[j]; d = Math.min(A[o + 2], B[p + 2]); h = Math.max(A[o + 3], B[p + 3]);
          if (split) {
            const old = q < 0.5, u = ((old ? 1 - 2 * q : 2 * q - 1) - split) / (1 - split);      // (0 where the clear strip ends, 1 where this side's own weather begins)
            c = u <= 0 ? 0 : (old ? ca : cb) * ease((u - 0.5 * (1 - l)) / (1 - 0.5 * (1 - l))); t = old ? ta : tb;
            if (foul && old === foul < 0 && c > 0.02) { const w = 4 * u * (1 - u) * l; c += (0.95 - c) * Math.min(1, w * 1.3); if (TALL * w > t) t = TALL * w; }
          } else c = ca * (1 - k) + cb * k; t = cb <= 0.003 ? ta : ca <= 0.003 ? tb : ta * (1 - k) + tb * k;
          if (!split && foul && c > 0.02) {      // the wall: towers along the line, wherever there is cloud for them to grow from
            const w = 4 * k * (1 - k) * l;
            c += (0.95 - c) * Math.min(1, w * 1.3); if (TALL * w > t) t = TALL * w;
          }
        }
        if (foul && q > -0.55 && q < 1.55) { const e = high[lz + ((x + lx) & lm)]; if (e > h) h = e; }
        cov[i] = c; top[i] = t; data[o] = c * 255 + 0.5; data[o + 1] = t * 255 + 0.5; data[o + 2] = d; data[o + 3] = h;
      }
    }
    this.row = (first + n) & M;
    return first;
  }
}
// Where the wall's towers may rise, 0 to 1 for each square of the noise, and how high the tallest within 9 squares can be (a byte). Made once.
let swells = null;
function swellOf(lumps) { for (const _ of swellPieces(lumps)) void _; return swells; }
function* swellPieces(lumps) {
  if (swells) return;
  const n = lumps.N, m = n - 1, rise = new Float32Array(n * n), high = new Uint8Array(n * n), t = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) rise[i] = ease((lumps.data[i * 4] / 255 - 0.42) * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (let k = -9; k <= 9; k++) v = Math.max(v, rise[y * n + ((x + k) & m)]); t[y * n + x] = v; if (x === m && (y & 31) === 31) yield; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (let k = -9; k <= 9; k++) v = Math.max(v, t[((y + k) & m) * n + x]); high[y * n + x] = Math.ceil(v * TALL * 255) + (v > 0 ? 1 : 0); if (x === m && (y & 31) === 31) yield; }
  swells = { n, rise, near: high };
}
// What a front is going to ask of the two skies' maps, a piece a frame before it begins (all in its first frame that was one of 30 ms: SMOOTH, round 13)
export function* frontPieces(a, b, lumps, foul) {
  for (const m of [a, b]) for (const k of ['cov', 'top']) { void m[k]; yield; }
  if (foul && lumps.data) yield* swellPieces(lumps);
}
export const TALL = 0.62;                                              // how high the wall's towers go, as a share of 5,000 m
