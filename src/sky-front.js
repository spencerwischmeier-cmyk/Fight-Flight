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
  constructor() { this.x = this.z = 0; this.dx = 1; this.dz = 0; this.R = 8000; this.W = 1400; this.lead = -9400; this.line = -1e6; this.wide = 1e6; }
  // from (x, z), moving along (dx, dz); `seconds`: how long it all takes
  begin(x, z, dx, dz, seconds) {
    const l = Math.hypot(dx, dz) || 1;
    this.x = x; this.z = z; this.dx = dx / l; this.dz = dz / l; this.R = Math.min(10000, Math.max(5000, seconds * 180)); this.W = 1400;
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

// The weather map of the two skies at once. `a` and `b` are maps as sky-clouds.js makes them; b is laid `rx`, `rz` squares over,
// so that each lies where the wind has carried it. `lumps` is the tiling noise's bytes ({ data, N }); `foul` 1 where the new sky
// is the storm, -1 where the old one is, 0 for neither. rows() works out some rows of it at a time, a few each frame.
export class MixedMap {
  constructor(a, b, rx, rz, front, lumps, foul) {
    const N = this.N = a.N;
    Object.assign(this, { a, b, rx, rz, front, lumps, foul, cov: Float32Array.from(a.cov), top: Float32Array.from(a.top), data: Uint8Array.from(a.data), row: 0 });
    // (how far to the nearest cloud, how high the tallest near by: for a ray to be safe under either sky, the least and the most)
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const i = (z * N + x) * 4, j = this._other(x, z) * 4; this.data[i + 2] = Math.min(a.data[i + 2], b.data[j + 2]); this.data[i + 3] = Math.max(a.data[i + 3], b.data[j + 3]); }
    this.high = Uint8Array.from({ length: N * N }, (_, i) => this.data[i * 4 + 3]);
  }
  _other(x, z) { const M = this.N - 1; return ((z + this.rz) & M) * this.N + ((x + this.rx) & M); }
  // `n` rows more, from where the last call ended; ox, oz: how far the wind has carried the map. Returns the first of them
  rows(n, ox, oz) {
    const { N, a, b, front: f, cov, top, data, high, foul } = this, M = N - 1, first = this.row, ld = this.lumps.data, lm = this.lumps.N - 1, two = 1 / (2 * f.W);
    for (let r = 0; r < n; r++) {
      const z = (first + r) & M, zs = near((z + 0.5) * CELL + oz - f.z) * f.dz, bz = ((z + this.rz) & M) * N, lz = ((z * 3 >> 1) & lm) * (lm + 1);
      for (let x = 0; x < N; x++) {
        const i = z * N + x, j = bz + ((x + this.rx) & M), s = near((x + 0.5) * CELL + ox - f.x) * f.dx + zs, q = (f.lead - s / (1 + (s < 0 ? -s : s) / f.R)) * two + 0.5;
        let c, t, h = high[i];
        if (q <= 0) { c = a.cov[i]; t = a.top[i]; }
        else if (q >= 1) { c = b.cov[j]; t = b.top[j]; }
        else {
          const l = ld[(lz + ((x * 3 >> 1) & lm)) * 4] / 255, k = ease(q + 1.6 * (l - 0.5) * 4 * q * (1 - q) * 0.5);      // (its edge runs in and out)
          c = a.cov[i] * (1 - k) + b.cov[j] * k; t = a.top[i] * (1 - k) + b.top[j] * k;
          if (foul && c > 0.02) {      // the wall: towers along the line, wherever there is cloud for them to grow from
            const w = 4 * k * (1 - k) * ease((l - 0.40) * 5);
            c += (0.95 - c) * Math.min(1, w * 1.6); if (TALL * w > t) t = TALL * w;
          }
        }
        if (foul && q > -1.3 && q < 2.3 && h < TALL_BYTE) h = TALL_BYTE;
        cov[i] = c; top[i] = t; const o = i * 4; data[o] = c * 255 + 0.5; data[o + 1] = t * 255 + 0.5; data[o + 3] = h;
      }
    }
    this.row = (first + n) & M;
    return first;
  }
}
export const TALL = 0.62;                                              // how high the wall's towers go, as a share of 5,000 m
const TALL_BYTE = Math.ceil(TALL * 255) + 1;
