// The heights of a country (docs/AREAS.md): one grid of numbers that everybody asks. The picture is drawn from it (the same numbers, sent to the chip as they are), and the flying, the missiles and the
// missions' stand-ins in Node ask it here, with the same sum: what is seen is what is hit.
//
// Two grids: the country itself (2048 x 2048 points, 20 m apart) and the whole world round it, coarse (512 x 512, 128 m apart, going on where it began: the world repeats after 65,536 m). Past the country's
// edge only the coarse one counts. A height is kept as a whole number of thirty-seconds of a metre (two bytes), counted from `lo`.
// No page, no three.js. Points nobody has asked for are worked out as they are asked (Node, a table before the country is made); `making` in making.js fills all of them, beside the game where it can.
export const WORLD = 65536, MID = 32768, RIM_N = 512, RIM_CELL = 128, RIM_STEP = 8;      // (RIM_STEP: the coarse one is told in eights of its steps: some ten centimetres)
export const wrap = d => d - WORLD * Math.round(d / WORLD);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Between two points of a grid: a curve through both that never swings past them (its slope at a point is the harmonic middle of the slopes to either side, none at a top or a bottom). A cliff keeps its lip
// and a salt flat stays flat; the usual smooth curve rang on both sides of every wall.
export function curve(a, b, c, d, t) {
  const p = b - a, q = c - b, r = d - c, m = p * q > 0 ? 2 * p * q / (p + q) : 0, n = q * r > 0 ? 2 * q * r / (q + r) : 0, t2 = t * t, t3 = t2 * t;
  return b + m * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + n * (t3 - t2);
}
// ...and the same for the land's shader: `hills` whole numbers, one a point. landAt(p): p in metres from the country's middle
export const HEIGHTS_GLSL = /* glsl */`
uniform highp usampler2D uHeights, uFar;
#ifdef GROWN
uniform vec4 uBorn;                          // (AREA.grown: a piece of land that can rise out of the sea while he flies: its middle, how far, how much of it there is)
#endif
uniform vec4 uGrid;                          // metres of a step, the lowest there is, half the country's side, points a side
float curve4(vec4 h, float t) {
  vec3 s = h.yzw - h.xyz; float a = s.x * s.y, b = s.y * s.z, m = a > 0.0 ? 2.0 * a / (s.x + s.y) : 0.0, n = b > 0.0 ? 2.0 * b / (s.y + s.z) : 0.0, t2 = t * t, t3 = t2 * t;
  return h.y + m * (t3 - 2.0 * t2 + t) + s.y * (3.0 * t2 - 2.0 * t3) + n * (t3 - t2);
}
float near1(ivec2 i) { return float(texelFetch(uHeights, clamp(i, ivec2(0), ivec2(int(uGrid.w) - 1)), 0).r); }
float far1(ivec2 i) { return float(texelFetch(uFar, i & ${RIM_N - 1}, 0).r); }
vec4 nearRow(ivec2 i) { return vec4(near1(i + ivec2(-1, 0)), near1(i), near1(i + ivec2(1, 0)), near1(i + ivec2(2, 0))); }
vec4 farRow(ivec2 i) { return vec4(far1(i + ivec2(-1, 0)), far1(i), far1(i + ivec2(1, 0)), far1(i + ivec2(2, 0))); }
float landAt(vec2 p) {
  p -= ${WORLD}.0 * floor(p / ${WORLD}.0 + 0.5);
  float side = max(abs(p.x), abs(p.y)), k = smoothstep(uGrid.z - 640.0, uGrid.z - 64.0, side), h = 0.0;
  if (k < 1.0) {
    vec2 q = (p + uGrid.z) / (2.0 * uGrid.z / uGrid.w), f = floor(q), t = q - f; ivec2 i = ivec2(f);
    if (t.x + t.y == 0.0) h = near1(i);      // (on a point of the grid: from 20 metres a step on, all of them are)
    else h = curve4(vec4(curve4(nearRow(i + ivec2(0, -1)), t.x), curve4(nearRow(i), t.x), curve4(nearRow(i + ivec2(0, 1)), t.x), curve4(nearRow(i + ivec2(0, 2)), t.x)), t.y);
  }
  if (k > 0.0) {
    vec2 q = (p + ${MID}.0) / ${RIM_CELL}.0, f = floor(q), t = q - f; ivec2 i = ivec2(f);
    h = mix(h, curve4(vec4(curve4(farRow(i + ivec2(0, -1)), t.x), curve4(farRow(i), t.x), curve4(farRow(i + ivec2(0, 1)), t.x), curve4(farRow(i + ivec2(0, 2)), t.x)), t.y), k);
  }
#ifdef GROWN
  { vec2 d = p - uBorn.xy; float y = uGrid.y + h * uGrid.x; if (uBorn.w < 1.0 && dot(d, d) < uBorn.z * uBorn.z && y > GROWN) return GROWN + (y - GROWN) * uBorn.w; }
#endif
  return uGrid.y + h * uGrid.x;
}
`;

// broad low country for past the edge: bumps on bumps, going on after 65,536 m (`many` of them round the world)
const dice = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function round(x, z, many, k) {
  const u = (x / WORLD + 0.5) * many, v = (z / WORLD + 0.5) * many, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), M = many, w = q => ((q % M) + M) % M;
  const p = dice(w(i), w(j), k), q = dice(w(i + 1), w(j), k), r = dice(w(i), w(j + 1), k), o = dice(w(i + 1), w(j + 1), k);
  return (p + (q - p) * s) * (1 - t) + (r + (o - r) * s) * t;
}

export class Heights {
  constructor(area) {
    this.area = area; this.n = Math.round(area.size / area.cell); this.cell = area.cell; this.half = area.size / 2;
    const [lo, hi] = area.range ?? [-200, 1847.96875]; this.lo = lo; this.step = (hi - lo) / 65535;      // (a country that goes higher says so: range: [lowest, highest])
    this.near = new Uint16Array(this.n * this.n); this.far = null; this.whole = false;      // (0: not worked out yet)
    this.at = this.at.bind(this);
  }
  code(h) { const v = Math.round((h - this.lo) / this.step); return v < 1 ? 1 : v > 65535 ? 65535 : v; }
  // rows j0 to j1 of the country's own grid
  rows(j0, j1, into = this.near, from = 0) {
    const { n, cell, half } = this, f = this.area.height, lo = this.lo, one = 1 / this.step;
    for (let j = j0; j < j1; j++) { const z = j * cell - half, o = (j - from) * n; for (let i = 0; i < n; i++) { const v = (f(i * cell - half, z) - lo) * one + 0.5; into[o + i] = v < 1 ? 1 : v > 65535 ? 65535 : v; } }
  }
  _near(i, j) {
    const n = this.n; i = i < 0 ? 0 : i >= n ? n - 1 : i; j = j < 0 ? 0 : j >= n ? n - 1 : j;
    const o = j * n + i, v = this.near[o]; if (v) return v;
    return this.near[o] = this.code(this.area.height(i * this.cell - this.half, j * this.cell - this.half));
  }
  // the world round it. Within a kilometre of the edge the country's own heights; past it the lie of the land at the edge goes on and grows even (as a skin stretched from edge to edge of the world would lie), with low
  // hills on it, unless the country says itself what is out there (`far(x, z)`, the same for x and x + 65,536)
  rim() { if (!this.far) for (const _ of this.rimSteps()); return this.far; }
  *rimSteps() {
    if (this.far) return;
    const f = this.area.height, out = this.area.far, H = this.half, N = 128, C = WORLD / N, g = new Float32Array(N * N), fixed = new Uint8Array(N * N);
    if (!out) {
      let sum = 0, many = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = i * C - MID, z = j * C - MID; if (Math.max(Math.abs(x), Math.abs(z)) > H - 1) continue;
        fixed[j * N + i] = 1; if (Math.max(Math.abs(x), Math.abs(z)) < H - 1600) continue;
        const v = (f(x, z) + f(x + 170, z + 90) + f(x - 90, z + 170) + f(x - 120, z - 140)) / 4; g[j * N + i] = v < 0 ? Math.max(v, -40) * 12 : Math.min(v, 320); sum += g[j * N + i]; many++;
      }
      const mean = sum / Math.max(1, many); for (let o = 0; o < N * N; o++) if (!fixed[o]) g[o] = mean;
      yield; const M = N - 1; for (let r = 0; r < 160; r++) { if (r % 8 === 7) yield; for (let j = 0; j < N; j++) for (let i = (j + r) & 1; i < N; i += 2) { const o = j * N + i; if (!fixed[o]) g[o] += 1.72 * ((g[j * N + ((i + 1) & M)] + g[j * N + ((i - 1) & M)] + g[((j + 1) & M) * N + i] + g[((j - 1) & M) * N + i]) / 4 - g[o]); } }
    }
    const lie = (x, z) => { const u = (x + MID) / C, v = (z + MID) / C, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, M = N - 1, q = (p, r) => g[(r & M) * N + (p & M)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
    const far = new Uint16Array(RIM_N * RIM_N), round8 = v => Math.min(65528, Math.round(v / RIM_STEP) * RIM_STEP), inside = round8(this.code(0));
    for (let j = 0; j < RIM_N; j++) { if (j % 4 === 3) yield; for (let i = 0; i < RIM_N; i++) {
      const x = i * RIM_CELL - MID, z = j * RIM_CELL - MID, side = Math.max(Math.abs(x), Math.abs(z)); let h;      // (g: water counts twelve times as deep as it is, so that open sea at the edge goes on as open sea and is not a bay)
      if (side < H - 1400) { far[j * RIM_N + i] = inside; continue; }      // (nobody asks there)
      if (side <= H) h = f(x, z);
      else if (out) h = out(x, z);
      else {
        const e = side - H, k = smooth(0, 2600, e), l = lie(x, z), high = clamp(l, 0, 260), n1 = round(x, z, 14, 1), n2 = round(x, z, 37, 2), n3 = round(x, z, 96, 3), flat = smooth(0.42, 0.62, n1 * 0.55 + n2 * 0.45);
        h = (l < 0 ? Math.max(l * 0.4, -70) : l) + smooth(8, 60, l) * (0.35 + 0.65 * smooth(0, 6000, e)) * ((n1 - 0.5) * (60 + high * 0.5) + flat * (30 + high * 0.55) + (n2 - 0.5) * 34 + (n3 - 0.5) * 26);
        if (k < 1) h = f(clamp(x, -H, H), clamp(z, -H, H)) * (1 - k) + h * k;
      }
      far[j * RIM_N + i] = round8(this.code(h));
    } }
    this.far = far;
  }
  // metres over the water at x, z (metres from the country's middle): under 0 it is the bottom
  at(x, z) {
    x -= WORLD * Math.round(x / WORLD); z -= WORLD * Math.round(z / WORLD);
    const H = this.half, ax = x < 0 ? -x : x, az = z < 0 ? -z : z, side = ax > az ? ax : az, k = side <= H - 640 ? 0 : smooth(H - 640, H - 64, side); let h = 0;
    if (k < 1) {
      const u = (x + H) / this.cell, v = (z + H) / this.cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
      if (this.whole && i > 0 && j > 0 && i < this.n - 2 && j < this.n - 2) {
        const G = this.near, n = this.n; let o = (j - 1) * n + i;
        const p = curve(G[o - 1], G[o], G[o + 1], G[o + 2], a); o += n; const q = curve(G[o - 1], G[o], G[o + 1], G[o + 2], a); o += n; const r = curve(G[o - 1], G[o], G[o + 1], G[o + 2], a); o += n;
        h = curve(p, q, r, curve(G[o - 1], G[o], G[o + 1], G[o + 2], a), b);
      } else {
        const row = q => curve(this._near(i - 1, q), this._near(i, q), this._near(i + 1, q), this._near(i + 2, q), a);
        h = curve(row(j - 1), row(j), row(j + 1), row(j + 2), b);
      }
    }
    if (k > 0) {
      const G = this.far ?? this.rim(), M = RIM_N - 1, u = (x + MID) / RIM_CELL, v = (z + MID) / RIM_CELL, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
      const row = q => { const o = (q & M) * RIM_N; return curve(G[o + ((i - 1) & M)], G[o + (i & M)], G[o + ((i + 1) & M)], G[o + ((i + 2) & M)], a); };
      const f = curve(row(j - 1), row(j), row(j + 1), row(j + 2), b); h += (f - h) * k;
    }
    return this.lo + h * this.step;
  }
}
