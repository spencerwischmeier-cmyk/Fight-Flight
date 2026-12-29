// The flood that runs down the Ladder when the Third Step has gone (act 5, "The Flood"). Two halves:
//   Flood      plain numbers, runs in Node: how far down the valley's own line the front is, how fast, how high; where its water stands at a place; how far before it somebody is. Whoever runs the mission calls update(dt) and says how it is to go.
//   FloodLook  what is seen of it: a wall of brown water with white in it that bends with the valley, its long back up to the broken dam; trees and roofs that roll in it; its spray. Three draws, made with the country (peaks-dams.js) and out of the picture until show(flood).
// The line is floodLine's (src/areas/peaks-dams-plan.js): a point every 40 m, metres from the country's middle.
import { lakeOf, DAMS, GAP, FLOOD_STEP } from './areas/peaks-dams-plan.js';
import { LIT } from './delta-air.js';
import { SPRAY_FRAG } from './areas/giant.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- how high it lies at its height: the ground, a lake as it stands now, the crest of a wall it has to go over
export function bedOf(L, out = new Float32Array(L.n)) {
  for (let i = 0; i < L.n; i++) { const w = L.lake[i] ? lakeOf(L.lake[i]).y : 0; out[i] = Math.max(L.y[i], w); }
  for (const D of DAMS) { const s = L.dam[D.n], i = Math.round(s / FLOOD_STEP); if (D.n === GAP.dam) continue; out[i] = Math.max(out[i], D.crest + 2); if (i > 0) out[i - 1] = Math.max(out[i - 1], D.crest + 1); if (i + 1 < L.n) out[i + 1] = Math.max(out[i + 1], D.crest - (FLOOD_STEP - D.top) / D.lean); }
  return out;
}
// how high it stands behind its front, as a part of the front's own height: metres behind it over metres of height (the same as BACK below)
const BACK = [[0, 1], [1, 0.94], [3, 0.82], [6, 0.70], [12, 0.56], [25, 0.42], [50, 0.32], [100, 0.24], [330, 0.15]];
export const backAt = q => { for (let i = 1; i < BACK.length; i++) if (q < BACK[i][0]) { const a = BACK[i - 1], b = BACK[i]; return a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0]); } return BACK.at(-1)[1]; };

// it stands higher where the valley is narrow, and lies down where that opens (the same in the shader: narrowAt)
export const narrowAt = room => clamp(Math.sqrt(660 / Math.max(room, 1)), 0.82, 1.32);
export class Flood {
  constructor(line) { this.L = line; this.bed = bedOf(line); this.s = 60; this.v = 0; this.want = 0; this.high = 62; this.to = 62; this.on = false; this.t = 0; this.much = 0; this.bedT = 0; this.version = 1; }
  start(s = 60, high = 84) { this.s = s; this.high = this.to = high; this.on = true; this.t = 0; this.much = this.much || 0.01; }
  // metres along the line of the point nearest to a place (metres from the middle), and how far beside it; `hint`: near where it was last (0: look everywhere)
  near(x, z, out = {}) {
    const L = this.L; let b = 0, bd = 1e18; const go = (a, e, by) => { for (let i = Math.max(0, a); i < Math.min(L.n, e); i += by) { const dx = L.x[i] - x, dz = L.z[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; b = i; } } };
    go(0, L.n, 12); go(b - 12, b + 13, 1); const i = Math.min(L.n - 2, Math.max(0, b - (b === L.n - 1 ? 1 : 0))), tx = (L.x[i + 1] - L.x[i]) / FLOOD_STEP, tz = (L.z[i + 1] - L.z[i]) / FLOOD_STEP, dx = x - L.x[i], dz = z - L.z[i]; out.i = b; out.s = clamp(i * FLOOD_STEP + dx * tx + dz * tz, 0, L.long); out.side = dz * tx - dx * tz; out.off = Math.sqrt(bd); return out;
  }
  // a place on the line: { x, z, y (the bed's height), dx, dz (the way it runs) }
  at(s, out = {}) { const L = this.L, q = clamp(s / FLOOD_STEP, 0, L.n - 1.001), i = q | 0, f = q - i, a = Math.max(0, i - 2), b = Math.min(L.n - 1, i + 3), dx = L.x[b] - L.x[a], dz = L.z[b] - L.z[a], l = Math.hypot(dx, dz) || 1; out.x = L.x[i] + (L.x[i + 1] - L.x[i]) * f; out.z = L.z[i] + (L.z[i + 1] - L.z[i]) * f; out.y = this.bed[i] + (this.bed[i + 1] - this.bed[i]) * f; out.dx = dx / l; out.dz = dz / l; return out; }
  // where its water stands at a place, metres over the sea; -1e9 where it has not come yet
  top(x, z) { if (!this.on) return -1e9; const q = this.near(x, z, this._q ??= {}), L = this.L, w = q.side < 0 ? L.left[q.i] : L.right[q.i]; if (Math.abs(q.side) > w + 10 || q.off > w + 60) return -1e9; const back = this.s - q.s - 0.05 * this.high * (q.side / w) ** 2 * 20; if (back < -4) return -1e9; const i = Math.min(L.n - 2, q.s / FLOOD_STEP | 0), f = q.s / FLOOD_STEP - i; return this.bed[i] + (this.bed[i + 1] - this.bed[i]) * f + this.high * narrowAt(L.left[i] + L.right[i]) * this.much * backAt(Math.max(0, back) / this.high); }
  update(dt) {
    if (!this.on) return; this.t += dt; this.much = Math.min(1, this.much + dt / 3); this.v += clamp(this.want - this.v, -30 * dt, 30 * dt); this.s = Math.min(this.L.long - 60, this.s + this.v * dt); this.high += clamp(this.to - this.high, -7 * dt, 7 * dt);
    if ((this.bedT -= dt) <= 0) { this.bedT = 0.4; bedOf(this.L, this.bed); this.version++; }
  }
}

// ======================================================================== what is seen
const PARS = /* glsl */`
precision highp float; precision highp int; uniform highp sampler2D uWay; uniform sampler2D uNoise; uniform vec3 uEye; uniform vec4 uWave;      // uWave: how far the front has come, how high it is, 0 to 1 how much of it there is, its speed; uCount: points of the line
uniform float uCount;
${LIT}
void wayAt(float s, out vec3 at, out vec2 run, out vec2 room) {
  float q = clamp(s / ${FLOOD_STEP}.0, 2.0, uCount - 4.01); int i = int(q); float f = q - float(i); vec4 a = texelFetch(uWay, ivec2(i, 0), 0), b = texelFetch(uWay, ivec2(i + 1, 0), 0), c = texelFetch(uWay, ivec2(i - 2, 0), 0), d = texelFetch(uWay, ivec2(i - 1, 0), 0), e = texelFetch(uWay, ivec2(i + 2, 0), 0), g = texelFetch(uWay, ivec2(i + 3, 0), 0);
  vec4 m = mix(a, b, f); at = vec3(m.x, m.z, m.y); run = normalize(mix(normalize(e.xy - c.xy), normalize(g.xy - d.xy), f)); room = mix(texelFetch(uWay, ivec2(i, 1), 0).xy, texelFetch(uWay, ivec2(i + 1, 1), 0).xy, f);
}
vec3 seenFrom(vec3 p) { return p - vec3(uEye.x, cameraPosition.y, uEye.z); }
float narrowAt(vec2 room) { return clamp(sqrt(660.0 / max(room.x + room.y, 1.0)), 0.82, 1.32); }
// (-1 to 1: where tongues of it run on ahead, and where it hangs back)
float tongueAt(float across, float t) { return clamp(4.2 * (textureLod(uNoise, vec2(across / 1150.0 + 0.13, t * 0.019), 1.0).g - 0.5) + 2.0 * (textureLod(uNoise, vec2(across / 520.0 + 0.6, t * 0.041), 2.0).r - 0.5), -1.0, 1.0); }
float raggedAt(float across, float t) { return 0.62 + 0.76 * textureLod(uNoise, vec2(across / 640.0, t * 0.030), 1.0).r + 0.48 * (textureLod(uNoise, vec2(across / 210.0 + 0.4, t * 0.080), 1.0).g - 0.5) + 0.13 * (textureLod(uNoise, vec2(across / 83.0 + 0.7, t * 0.19), 1.0).b - 0.5); }
`;
// ---- the wall and its back. position.x: across (-1 to 1); aRow: metres before (over 0) or behind the front for each metre of its height, how high as a part of it, the row's number of 0 (its foot) to 1 (its crest) and on (the back: 1 to 2)
const WALL_VERT = /* glsl */`${PARS}
attribute vec3 aRow; varying vec3 vP, vAt; varying vec2 vRun, vHow; varying float vDist, vSide, vTongue;      // vAt: metres across, metres along the valley, the row's number; vHow: how high of the wall's height, how far behind the front; vSide: across, -1 to 1
void main() {
  float u = position.x, H = uWave.y * uWave.z, face = clamp(aRow.z, 0.0, 1.0), old = smoothstep(1.0, 1.5, aRow.z), s = uWave.x + aRow.x * H - 1.0 * H * u * u; vec3 at; vec2 run, room; wayAt(s, at, run, room); float across = u * (u < 0.0 ? room.x : room.y), tongue = tongueAt(across, uTime), rag = raggedAt(across, uTime); vec2 side = vec2(-run.y, run.x);
  // (tongues of it run on ahead, low and quick; between them it stands up, hangs over and comes down)
  float ahead = H * (1.15 * tongue * (1.0 - 0.45 * face * face) + 0.50 * (rag - 1.0) * face) * (1.0 - old) * (1.0 - u * u * u * u); s += ahead; wayAt(s, at, run, room); side = vec2(-run.y, run.x); across = u * (u < 0.0 ? room.x : room.y); H *= narrowAt(room);
  float h = aRow.y * mix(1.0, clamp(rag - 0.26 * max(tongue, 0.0), 0.45, 1.6), smoothstep(0.15, 0.85, face) * (1.0 - 0.80 * smoothstep(1.0, 1.35, aRow.z))), behind = max(uWave.x - s, 0.0);
  // (its back: long swells that run down the valley slower than it does, steep just behind the front, and boils)
  float n = textureLod(uNoise, vec2(across / 330.0, (s - uTime * uWave.w * 0.6) / 900.0), 0.0).r - 0.5, m = textureLod(uNoise, vec2(across, s - uTime * uWave.w * 0.8) / 71.0, 0.0).g - 0.5, back = smoothstep(1.02, 1.12, aRow.z);
  float ph = (s - uTime * uWave.w * 0.55) / 41.0 + 9.0 * n, sw = sin(ph) + 0.4 * sin(ph * 2.0 + 1.0), much = (0.13 * H * exp(-behind / 900.0) + 2.2) * (1.0 - 0.6 * u * u); vec3 p = vec3(at.x + side.x * across, at.y - 3.0 + H * h + back * (much * sw * smoothstep(0.0, 120.0, behind) + 5.0 * m * exp(-behind / 700.0)), at.z + side.y * across);
  vP = p; vAt = vec3(across, s, aRow.z); vRun = run; vHow = vec2(h, behind); vSide = u; vTongue = tongue; vec3 from = seenFrom(p); vDist = length(from); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0); gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999995);
}`;
const WALL_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform vec3 uEye; uniform vec4 uWave; varying vec3 vP, vAt; varying vec2 vRun, vHow; varying float vDist, vSide, vTongue;
${LIT}
// (long things that lie along the current: how sharp they are drawn is asked of the way across them only, or from low down they were gone)
vec4 along(vec2 at, float wide, float long1, float lod) { return textureLod(uNoise, at / vec2(wide, long1), max(lod - log2(wide), 0.0)); }
void main() {
  vec3 from = vP - vec3(uEye.x, cameraPosition.y, uEye.z), rd = from / vDist, N = normalize(cross(dFdx(vP), dFdy(vP))); if (N.y < 0.0) N = -N; if (dot(N, rd) > 0.0 && N.y < 0.2) N = -N; float metres = vDist * 0.0011, x = vAt.x, row = vAt.z, t = uTime, face = 1.0 - smoothstep(1.0, 1.08, row), behind = vHow.y, y = vHow.x, u = abs(vSide);
  float lod = log2(max(metres, 0.04) * 128.0), run1 = vAt.y - t * uWave.w * 0.88; vec2 flow = vec2(x, run1);
  // ---- its face: water that is lifted and torn, dark tongues that run up it, white that comes down over them from the crest
  vec4 a1 = textureLod(uNoise, vec2(x / 170.0, y * 0.55 - t * 0.13), max(lod - 7.4, 0.0)), a2 = textureLod(uNoise, vec2(x / 53.0 + 0.3 * a1.b, y * 1.15 - t * 0.31), max(lod - 5.7, 0.0)), a3 = textureLod(uNoise, vec2(x / 17.0, y * 3.1 - t * 0.85), max(lod - 4.1, 0.0));
  float white1 = clamp(smoothstep(0.60, 1.00, y + (a1.r - 0.5) * 1.1 + (a2.g - 0.5) * 0.7) + 0.7 * smoothstep(0.57, 0.74, 0.62 * a2.r + 0.38 * a3.g) * smoothstep(0.06, 0.5, y) + smoothstep(0.26, 0.04, y + (a3.r - 0.5) * 0.24) * 0.9 + 0.75 * smoothstep(0.0, 0.8, vTongue) * smoothstep(0.42, 0.60, 0.5 * a2.b + 0.5 * a3.r), 0.0, 1.0);
  // ---- its back: froth just behind the crest; after that long streaks of foam that run with the current, thick lines and thin ones, drawn out and bent; froth along both walls; dark brown between
  float bend = 60.0 * (along(flow, 900.0, 1500.0, lod).b - 0.5); vec2 f1 = vec2(x + bend, run1); vec4 b0 = along(f1, 620.0, 2600.0, lod), b1 = along(f1, 210.0, 2100.0, lod), b2 = along(f1 + 17.0 * (b0.g - 0.5), 74.0, 1050.0, lod), b3 = along(f1, 27.0, 420.0, lod), c1 = textureLod(uNoise, flow / 118.0, max(lod - 6.9, 0.0)), c2 = textureLod(uNoise, flow / 37.0, max(lod - 5.2, 0.0));
  float fresh = exp(-behind / 170.0), young = exp(-behind / 1100.0), lines = smoothstep(0.540, 0.67, 0.40 * b1.r + 0.36 * b2.g + 0.24 * b3.r), threads = 1.0 - smoothstep(0.012, 0.050 + 0.0006 * metres, abs(b2.r - 0.5)), wall1 = smoothstep(0.66, 0.96, u + 0.30 * (b1.b - 0.5)), froth = smoothstep(0.60 - 0.30 * fresh, 0.80 - 0.24 * fresh, 0.5 * c1.r + 0.3 * c2.g + 0.2 * b3.b);
  float white2 = clamp(froth * (0.95 * fresh + 0.62 * young) + lines * (0.42 + 0.62 * young) * (0.35 + 1.2 * c2.r) * smoothstep(0.22, 0.52, 0.6 * c1.g + 0.4 * c2.g) + 0.07 * threads * young + wall1 * (0.35 + 0.5 * c1.g) * (0.45 + 0.55 * lines), 0.0, 1.0), white = mix(white2, white1, face), lip = smoothstep(0.80, 1.0, row) * (1.0 - smoothstep(1.03, 1.14, row)); white = clamp(white + 0.35 * lip * a3.g, 0.0, 1.0);
  // (the swell as light and shade, farther than its corners stand close enough to show it)
  float ph = (vAt.y - t * uWave.w * 0.55) / 41.0 + 9.0 * (textureLod(uNoise, vec2(x / 330.0, (vAt.y - t * uWave.w * 0.6) / 900.0), 0.0).r - 0.5), slope = (cos(ph) + 0.8 * cos(ph * 2.0 + 1.0)) * (0.40 * young + 0.10) * (1.0 - smoothstep(6.0, 22.0, metres)), swell = sin(ph) * 0.5 + 0.5;
  N = normalize(mix(vec3(-vRun.x * slope, 1.0, -vRun.y * slope), N, max(face, 0.45)) + vec3((mix(c2.b, a2.b, face) - 0.5) * 1.3 + (b2.b - 0.5) * 0.8 * (1.0 - face), 0.22, (mix(c2.r, a2.r, face) - 0.5) * 1.3) * mix(0.55, 0.8, face));
  vec3 brown = mix(vec3(0.090, 0.065, 0.042), vec3(0.026, 0.020, 0.014), smoothstep(0.25, 0.70, mix(b0.g * 0.5 + c1.b * 0.5 + 0.25 * (0.5 - swell), a1.g, face) + 0.35 * (mix(c2.g, a3.r, face) - 0.5))), foam = mix(vec3(0.42, 0.375, 0.305), vec3(0.78, 0.765, 0.73), max(fresh, face * smoothstep(0.25, 0.85, y))) * (0.42 + 0.98 * mix(c2.r * 0.6 + b3.r * 0.4, a3.r, face)), alb = mix(brown, foam, white * 0.94);
  float sun = max(dot(N, uSunDir), 0.0), thin = face * smoothstep(0.55, 1.0, y) * pow(max(dot(rd, uSunDir), 0.0), 3.0); vec3 amb = mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.62) * uAmbK, sunW = mix(uSunLow, vec3(dot(uSunLow, vec3(0.30, 0.60, 0.10))) * vec3(1.15, 1.0, 0.82), 0.4) * uSunK * smoothstep(-0.02, 0.10, uSunDir.y);
  float open = mix(0.74 + 0.50 * swell * young, 0.40 + 0.72 * smoothstep(0.0, 0.95, y), face); vec3 col = alb * (sunW * (sun * 0.55 + 0.10 + 0.5 * thin) + amb * (1.40 + 0.85 * N.y) * open);
  // (wet and smooth between the foam: the grey sky lies in it, toward the horizon)
  vec3 r = reflect(rd, normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.65))); float f = 0.02 + 0.75 * pow(1.0 - max(dot(-rd, N), 0.0), 5.0); col += skyLow(r.xz, clamp(asin(clamp(r.y, 0.0, 1.0)), 0.02, 1.4)) * f * 0.75 * (1.0 - white) * (1.0 - 0.7 * face);
  vec3 air = airColor(skyLow(rd.xz, 0.004), uAmbSky, vDist, uSunDir.y); col = mix(air, col, airLeft(uHazeB * vDist * 0.72 * airShare(cameraPosition.y, vP.y), thinAir(vDist * 0.72, cameraPosition.y)));          // (a little less haze on it than on the rock: it has to be found at once)
  gl_FragColor = vec4(col, smoothstep(0.0, 0.12, uWave.z));
}`;
// ---- what it carries: trunks with their roots, crowns, pieces of roof. iIt: across (-1 to 1), metres behind the front, its own dice, which kind
const RAFT_VERT = /* glsl */`${PARS}
attribute vec4 iIt; attribute vec3 aCol; attribute float aSort; varying vec3 vCol, vN, vP; varying float vDist;
void main() {
  if (abs(aSort - iIt.w) > 0.5) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } float own = iIt.z, H = uWave.y * uWave.z, back = iIt.y, t = uTime * (0.6 + 0.5 * own) + own * 40.0; bool roll = back < 60.0; float turn = fract(t * 0.11), up = roll ? smoothstep(0.0, 0.7, turn) : 1.0;
  float s = uWave.x - (roll ? H * (0.10 + 0.55 * smoothstep(0.6, 1.0, turn)) - 3.0 : back) - H * iIt.x * iIt.x; vec3 at; vec2 run, room; wayAt(s, at, run, room); float across = iIt.x * 0.86 * (iIt.x < 0.0 ? room.x : room.y); vec2 side = vec2(-run.y, run.x); if (roll) { s += H * 1.0 * tongueAt(across, uTime) * (1.0 - 0.5 * up); wayAt(s, at, run, room); side = vec2(-run.y, run.x); } H *= narrowAt(room);
  float q = max(uWave.x - s, 0.0) / max(H, 1.0), level = roll ? up * 0.98 : 0.92 / (1.0 + 0.10 * q) ; vec3 a = normalize(vec3(sin(own * 91.0), 0.35 + 0.4 * own, cos(own * 57.0))); float w = roll ? t * 1.7 : 0.35 * sin(t * 1.3) + own * 6.0, c = cos(w), d = sin(w); mat3 R = mat3(a.x * a.x * (1.0 - c) + c, a.x * a.y * (1.0 - c) + d * a.z, a.x * a.z * (1.0 - c) - d * a.y, a.x * a.y * (1.0 - c) - d * a.z, a.y * a.y * (1.0 - c) + c, a.y * a.z * (1.0 - c) + d * a.x, a.x * a.z * (1.0 - c) + d * a.y, a.y * a.z * (1.0 - c) - d * a.x, a.z * a.z * (1.0 - c) + c);
  vec3 p = vec3(at.x + side.x * across, at.y - 2.0 + H * level + 3.0 * sin(t * 2.1), at.z + side.y * across) + R * position * (0.8 + 0.7 * fract(own * 7.3)); vN = R * normal; vCol = aCol * (0.7 + 0.6 * fract(own * 13.7)); vP = p; vec3 from = seenFrom(p); vDist = length(from); gl_Position = vDist > 5200.0 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
const RAFT_FRAG = /* glsl */`
precision highp float; uniform vec3 uEye; varying vec3 vCol, vN, vP; varying float vDist;
${LIT}
void main() { vec3 from = vP - vec3(uEye.x, cameraPosition.y, uEye.z), rd = from / vDist, N = normalize(vN); if (dot(N, rd) > 0.0) N = -N; vec3 amb = mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.5) * uAmbK, col = vCol * (uSunLow * uSunK * max(dot(N, uSunDir), 0.0) * 0.6 + amb * (1.3 + 0.8 * N.y)); vec3 air = airColor(skyLow(rd.xz, 0.004), uAmbSky, vDist, uSunDir.y); gl_FragColor = vec4(mix(air, col, airLeft(uHazeB * vDist * airShare(cameraPosition.y, vP.y), thinAir(vDist, cameraPosition.y))), 1.0); }`;
// ---- its spray: blown off the crest, pushed along before its foot, and left hanging over its back. iIt: across, its own dice, seconds it lasts, which (0 crest, 1 foot, 2 back)
const MIST_VERT = /* glsl */`${PARS}
attribute vec4 iIt; varying vec2 vUv; varying vec4 vCol; varying vec3 vHow, vWay;
void main() {
  float own = iIt.y, life = iIt.z, clock = uTime / life + own * 17.0, k = fract(clock), age = k * life, H = uWave.y * uWave.z, dice1 = fract(sin(floor(clock) * 12.9898 + own * 78.233) * 43758.5453), u = clamp(iIt.x + (dice1 - 0.5) * 0.2, -1.0, 1.0), kind = iIt.w, v = uWave.w;
  float s = uWave.x - H * u * u + (kind < 0.5 ? H * 0.05 + (0.10 * v - 4.0) * age * 0.3 : kind < 1.5 ? 6.0 + H * (0.15 + 0.9 * k) : kind < 2.5 ? -0.3 * H - v * age * 0.72 : -0.4 * H - v * age * 0.22); vec3 at; vec2 run, room; wayAt(s, at, run, room); float across = u * (u < 0.0 ? room.x : room.y), tongue = tongueAt(across, uTime); s += H * tongue * (kind < 0.5 ? 0.6 : kind < 1.5 ? 1.5 : 0.0); wayAt(s, at, run, room); vec2 side = vec2(-run.y, run.x); float rag = raggedAt(across, uTime); H *= narrowAt(room);
  // (0: thrown up off the crest, as high again as it is; 1: pushed along before its foot; 2: left lying over its back; 3: the cloud that stands over all of it and is seen from behind every bend)
  float y = kind < 0.5 ? H * (0.80 * rag + 1.55 * k - 0.75 * k * k) : kind < 1.5 ? 2.0 + H * 0.16 * k : kind < 2.5 ? H * (0.75 + 0.75 * k) : H * (1.0 + 1.9 * sqrt(k)), wide = H * (kind < 0.5 ? 0.38 + 1.05 * sqrt(k) : kind < 1.5 ? 0.55 + 0.75 * k : kind < 2.5 ? 0.9 + 1.7 * sqrt(k) : 1.5 + 2.6 * sqrt(k)) * (0.7 + 0.6 * own), high = wide * (kind > 0.5 && kind < 1.5 ? 0.55 : 0.85), thick = smoothstep(0.0, 0.10, k) * pow(1.0 - k, 1.1) * (kind < 0.5 ? 1.7 : kind < 1.5 ? 1.05 : kind < 2.5 ? 0.75 : 0.62) * uWave.z;
  vec3 from = seenFrom(vec3(at.x + side.x * across, at.y + y, at.z + side.y * across)); float dist = length(from); vec3 in1 = normalize(vec3(from.x, 0.0, from.z)), right = vec3(-in1.z, 0.0, in1.x), p = from + right * position.x * wide * 0.5 + vec3(0.0, position.y * high * 0.5, 0.0); thick *= smoothstep(0.35, 1.3, dist / max(wide, 1.0));
  vUv = position.xy; vHow = vec3(own, 0.0, 1.0); vWay = p; vec3 lit = vec3(0.72, 0.69, 0.63) * lightOf(from, 0.34) * (kind < 1.5 ? 1.0 : 0.85), air = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y); vCol = vec4(mix(air, lit, airLeft(uHazeB * dist * airShare(cameraPosition.y, at.y + y), thinAir(dist, cameraPosition.y))), min(thick, 1.3)); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
const TORN_VERT = /* glsl */`${PARS}
attribute vec4 iAt; attribute vec3 aCol; attribute float aSort; varying vec3 vCol, vN, vP; varying float vDist;
void main() {
  float own = fract(iAt.x * 0.137 + iAt.z * 0.071), sort = own < 0.62 ? 0.0 : own < 0.93 ? 2.0 : 1.0; vec3 to = seenFrom(iAt.xyz); if (abs(aSort - sort) > 0.5 || uWave.x < iAt.w + 90.0 || length(to) > 4200.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float a = own * 31.0, c = cos(a), s = sin(a), up = 0.25 * sin(own * 77.0); vec3 q = position * (0.9 + 0.9 * fract(own * 7.7)); q.xy = vec2(q.x * cos(up) - q.y * sin(up), q.x * sin(up) + q.y * cos(up)); vec3 p = iAt.xyz + vec3(c * q.x - s * q.z, q.y + 1.0, s * q.x + c * q.z);
  vN = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z); vCol = aCol * vec3(0.75, 0.66, 0.6) * (0.7 + 0.5 * fract(own * 13.7)); vP = p; vec3 from = seenFrom(p); vDist = length(from); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
export const SHADERS = [['flood: what it left', TORN_VERT, RAFT_FRAG], ['flood: the wall', WALL_VERT, WALL_FRAG], ['flood: what it carries', RAFT_VERT, RAFT_FRAG], ['flood: its spray', MIST_VERT, SPRAY_FRAG]];
// (metres before or behind for each metre of its height; how high; its number)
const ROWS = [[0.16, -0.12, 0], [0.02, 0.06, 0.08], [-0.10, 0.20, 0.2], [-0.19, 0.36, 0.34], [-0.23, 0.52, 0.48], [-0.21, 0.68, 0.62], [-0.13, 0.83, 0.77], [0.0, 0.95, 0.9], [0.10, 1.0, 1.0], [-0.02, 1.05, 1.03], [-0.25, 1.04, 1.07]];
{ let q = 0.25, step = 0.32; for (let i = 0; i < 40; i++) { q += step; step = q < 9 ? Math.min(0.42, step + 0.02) : step * 1.30; ROWS.push([-q, 0, Math.min(2, 1.07 + 0.93 * (i + 1) / 40)]); if (q > 330) break; } for (const r of ROWS) if (r[2] > 1.07) r[1] = backAt(-r[0]); ROWS.at(-1)[2] = 2; }
export class FloodLook {
  // kit: the country's (THREE, group, land.u, use); light: the uniforms its own shaders want (peaks-dams.js, landLight)
  constructor(kit, line, light, torn = null) {
    const T = kit.THREE; this.line = line; const data = this.data = new Float32Array(line.n * 8), tex = this.tex = new T.DataTexture(data, line.n, 2, T.RGBAFormat, T.FloatType); tex.minFilter = tex.magFilter = T.NearestFilter; this.version = 0; this._way(bedOf(line)); kit.use(tex);
    const wave = this.wave = { value: new T.Vector4(0, 0, 0, 0) }, u = { ...light, uWay: { value: tex }, uCount: { value: line.n }, uWave: wave }, over = { side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }, hang = (g, m, name, order) => { kit.use(g); kit.use(m); const o = new T.Mesh(g, m); o.name = name; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; o.visible = false; kit.group.add(o); return o; };
    { const C = 72, P = [], R = [], I = []; for (const [a, h, n] of ROWS) for (let j = 0; j <= C; j++) { P.push(j / C * 2 - 1, 0, 0); R.push(a, h, n); } for (let i = 0; i < ROWS.length - 1; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j; I.push(a, a + 1, a + C + 1, a + 1, a + C + 2, a + C + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aRow', new T.BufferAttribute(new Float32Array(R), 3)); g.setIndex(I);
      this.wall = hang(g, new T.ShaderMaterial({ name: 'flood: the wall', vertexShader: WALL_VERT, fragmentShader: WALL_FRAG, uniforms: u, ...over }), 'flood: the wall', 3); }
    { const P = [], N = [], C = [], S = [], tri = (a, b, c, col, k) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n) || 1; for (const p of [a, b, c]) { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); C.push(...col); S.push(k); } };
      const log = [0.115, 0.082, 0.052], leaf = [0.030, 0.043, 0.024], root = [0.075, 0.052, 0.033]; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283, b = (i + 1) / 4 * 6.283, p = (t, r, x) => [x, Math.cos(t) * r, Math.sin(t) * r]; tri(p(a, 0.62, -13), p(b, 0.62, -13), p(b, 0.22, 11), log, 0); tri(p(a, 0.62, -13), p(b, 0.22, 11), p(a, 0.22, 11), log, 0); tri([-13, 0, 0], p(a, 2.8, -14.5), p(a + 0.6, 2.2, -14), root, 0); tri(p(a, 3.4, -3), p(a + 2.2, 3.4, -2), [13, 0, 0], leaf, 0); }      // (0: a fir with its roots; 1: a roof; 2: a broken trunk)
      for (const s of [-1, 1]) { const q = [[-6, 0, s * 4.6], [6, 0, s * 4.6], [6, 3.6, 0], [-6, 3.6, 0]], c = [0.115, 0.075, 0.062]; tri(q[0], q[1], q[2], c, 1); tri(q[0], q[2], q[3], c, 1); } for (const x of [-6, 6]) tri([x, 0, -4.4], [x, 0, 4.4], [x, 3.4, 0], [0.30, 0.27, 0.22], 1); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283, b = (i + 1) / 3 * 6.283, p = (t, x) => [x, Math.cos(t) * 0.6, Math.sin(t) * 0.6]; tri(p(a, -6), p(b, -6), p(b, 6), log, 2); tri(p(a, -6), p(b, 6), p(a, 6), log, 2); }
      const g = new T.InstancedBufferGeometry(), at = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); at('position', P, 3); at('normal', N, 3); at('aCol', C, 3); at('aSort', S, 1); const n = 130, A = new Float32Array(n * 4); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) A.set([r() * 2 - 1, i < 62 ? 0 : 60 + 900 * r() * r(), r(), i % 9 === 4 ? 1 : i % 3 === 0 ? 2 : 0], i * 4); g.setAttribute('iIt', new T.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
      this.raft = hang(g, new T.ShaderMaterial({ name: 'flood: what it carries', vertexShader: RAFT_VERT, fragmentShader: RAFT_FRAG, uniforms: u, side: T.DoubleSide }), 'flood: what it carries', 2); }
    { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new T.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); const n = 150, A = new Float32Array(n * 4); let s = 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const k = i < 74 ? 0 : i < 100 ? 1 : i < 126 ? 2 : 3; A.set([((i * 0.618) % 1) * 2 - 1, r(), k === 0 ? 2.2 + 1.8 * r() : k === 1 ? 2 + 1.2 * r() : k === 2 ? 4 + 4 * r() : 6 + 5 * r(), k], i * 4); } g.setAttribute('iIt', new T.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
      this.mist = hang(g, new T.ShaderMaterial({ name: 'flood: its spray', vertexShader: MIST_VERT, fragmentShader: SPRAY_FRAG, uniforms: u, transparent: true, depthWrite: false, ...over }), 'flood: its spray', 8); }
    this.all = [this.wall, this.raft, this.mist];
    // what it has torn out and left lying along both walls, as high up as it came
    if (torn?.length) { const g0 = this.raft.geometry, g = new T.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'aCol', 'aSort']) g.setAttribute(n, g0.attributes[n]); g.setAttribute('iAt', new T.InstancedBufferAttribute(torn, 4)); g.instanceCount = torn.length / 4; this.torn = hang(g, new T.ShaderMaterial({ name: 'flood: what it left', vertexShader: TORN_VERT, fragmentShader: RAFT_FRAG, uniforms: u, side: T.DoubleSide }), 'flood: what it left', 1); this.all.push(this.torn); }
  }
  _way(bed) { const L = this.line, d = this.data, n = L.n; for (let i = 0; i < n; i++) { d[i * 4] = L.x[i]; d[i * 4 + 1] = L.z[i]; d[i * 4 + 2] = bed[i]; d[(n + i) * 4] = L.left[i]; d[(n + i) * 4 + 1] = L.right[i]; } this.tex.needsUpdate = true; }
  // each frame while there is one; null: none
  show(F) { const on = !!F?.on && F.much > 0.01; if (on !== this.on) { this.on = on; for (const m of this.all) m.visible = on; } if (!on) return;  if (F.version !== this.version) { this.version = F.version; this._way(F.bed); } this.wave.value.set(F.s, F.high, F.much, F.v); }
  // what stands about its front is drawn only while the front is before the eye. x, y, z: from the eye to the front; e: the camera's matrix
  seen(x, y, z, e) { if (!this.on) return; const ahead = -(x * e[8] + y * e[9] + z * e[10]) > -1500, d = Math.hypot(x, y, z); this.raft.visible = ahead && d < 6400; this.mist.visible = ahead; }
}
void smooth;
