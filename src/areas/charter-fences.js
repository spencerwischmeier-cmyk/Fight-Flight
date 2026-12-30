// The Fences as they stand (act 8, SKIES): 235 flak towers of concrete, 40 m high, four barrels on top; 470 guns in pits of sandbags; 120 rangefinder towers with a beam that turns; searchlights. src/fence.js has their law, this file what is
// seen: every barrel turns after what it shoots at (on the chip: nothing is moved in the script), droops when its stretch is blind, flashes when it fires. Near by a tower has everything, from afar forty triangles; what is not in the picture
// is not sent. Six draws at the most, one where no Fence is near.   docs/CHARTER-MISSIONS.md, "The Fences"
//   build(kit)      game.scenery.fences = { lamps(on), sweep: [{ x, y, z }] }        lamps: the searchlights (76 to 78 want them): null, by the sky
import { game } from '../game.js';
import { FENCES } from './charter-plan.js';
import { AVENUE } from './charter-avenue.js';
import { SOFT_PARS, softMesh } from './charter-soft.js';
import { stands } from './charter-solid.js';
const MID = 32768, near = d => d - 65536 * Math.round(d / 65536), TAU = Math.PI * 2;
const CON = [0.33, 0.315, 0.285], DARK = [0.055, 0.055, 0.058], STEEL = [0.105, 0.110, 0.108], BAG = [0.20, 0.165, 0.10], RED = [0.42, 0.055, 0.035], WHITE = [0.60, 0.59, 0.55], BRASS = [0.55, 0.36, 0.10];
// ---- shapes: boxes and tubes with a number at each corner that says what of it moves: 0 stands, 1 turns, 2 turns and lifts, 3 a flash at the barrel's end, 4 the rangefinder's beam
class Shape {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.part = 0; this.kind = 0; }
  face(p, c, k = this.kind) { const [a, b, d] = [p[0], p[1], p[p.length - 1]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); const o = this.pos.length / 3; for (const q of p) { this.pos.push(...q); this.nor.push(...n); this.col.push(...c, this.part + k * 0.1); } for (let i = 2; i < p.length; i++) this.idx.push(o, o + i - 1, o + i); return this; }
  // a box, its foot's half sizes and its head's; open: no top, under: with a bottom
  box(x, z, y0, y1, w, d, c, { w1 = w, d1 = d, top = c, under = false, a = 0 } = {}) {
    const C = Math.cos(a), S = Math.sin(a), P = (u, y, v) => [x + u * C - v * S, y, z + u * S + v * C], A = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => P(u, y0, v)), B = [[-w1, -d1], [w1, -d1], [w1, d1], [-w1, d1]].map(([u, v]) => P(u, y1, v));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.face([A[j], A[i], B[i], B[j]], c); } if (top) this.face([B[3], B[2], B[1], B[0]], top); if (under) this.face(A, c); return this;
  }
  // a tube along the way he flies (forward is -z), from z0 to z1
  tube(x, y, z0, z1, r0, r1, c, n = 6) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; this.face([[x + Math.cos(a) * r0, y + Math.sin(a) * r0, z0], [x + Math.cos(b) * r0, y + Math.sin(b) * r0, z0], [x + Math.cos(b) * r1, y + Math.sin(b) * r1, z1], [x + Math.cos(a) * r1, y + Math.sin(a) * r1, z1]], c); } return this; }
  ring(r0, r1, y0, y1, c, n = 12, top = c) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, P = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r]; this.face([P(a, r1, y0), P(a, r1 - 0.25, y1), P(b, r1 - 0.25, y1), P(b, r1, y0)], c); this.face([P(a, r1 - 0.25, y1), P(a, r0, y1), P(b, r0, y1), P(b, r1 - 0.25, y1)], top); this.face([P(b, r0, y0), P(b, r0, y1), P(a, r0, y1), P(a, r0, y0)], c); } return this; }
  geo(T, n) { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.nor), 3)); g.setAttribute('aCol', new T.BufferAttribute(new Float32Array(this.col), 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(this.idx), 1)); const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage), b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage); g.setAttribute('aAt', a); g.setAttribute('aHow', b); g.instanceCount = 0; return g; }
}
const UP = 41.4;          // the height the barrels turn at
function tower() {
  const s = new Shape(), W = 13;
  s.box(0, 0, -6, 31, W + 1.2, W + 1.2, CON, { w1: W, d1: W, top: null }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { s.box(x * (W - 1), z * (W - 1), -6, 35.5, 4.6, 4.6, CON, { w1: 4.1, d1: 4.1, a: 0.785 }); s.box(x * (W + 0.6), z * (W + 0.6), 27.2, 30.4, 4.2, 4.2, CON, { w1: 5.6, d1: 5.6, top: null, a: 0.785 }); s.box(x * (W + 0.6), z * (W + 0.6), 30.4, 32.6, 5.6, 5.6, CON, { top: DARK, a: 0.785 }); }
  s.box(0, 0, 31, 33.4, W + 0.2, W + 0.2, CON, { w1: W + 3.4, d1: W + 3.4, top: null }).box(0, 0, 33.4, 36, W + 3.4, W + 3.4, CON).box(0, 0, 36, 39.2, 8.4, 8.4, CON, { w1: 8, d1: 8 });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, C = Math.cos(a), S = Math.sin(a), put = (u, v, y0, y1, w, d, c) => s.box(u * C - v * S, u * S + v * C, y0, y1, w, d, c, { a, top: null }); for (const u of [-5.4, 0, 5.4]) for (const y of [8, 15, 22]) put(u, W + 0.95 - y * 0.032, y, y + 1.8, 0.85, 0.3, DARK); put(0, W + 1.1, -2, 4.6, 1.9, 0.35, DARK); put(-3.6, W + 0.9, 0, 30, 0.5, 0.5, CON); put(3.6, W + 0.9, 0, 30, 0.5, 0.5, CON); }          // (slits, a steel door, ribs)
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2; s.box(Math.cos(a) * (W + 8), Math.sin(a) * (W + 8), -1, 1.5, 3.2, 1.0, BAG, { w1: 2.8, d1: 0.6, a: a + Math.PI / 2 }); }          // (sandbags about its foot)
  s.kind = 1; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = W + 2.4 + (i * 7 % 5); s.box(Math.cos(a) * r, Math.sin(a) * r, -0.6, 0.5, 0.75, 0.2, BRASS, { a: i * 1.7 }); } s.kind = 0;
  s.part = 1; s.box(0, 0, 39.2, 40.6, 4.4, 4.4, STEEL).box(-3.2, 0.6, 40.4, 43.4, 0.5, 2.6, STEEL).box(3.2, 0.6, 40.4, 43.4, 0.5, 2.6, STEEL);
  s.part = 2; s.box(0, 0.8, 40.4, 42.6, 2.6, 2.4, STEEL); for (const x of [-2.1, -0.75, 0.75, 2.1]) { s.tube(x, UP + (Math.abs(x) > 1 ? 0.2 : 0.7), 0, -12.5, 0.34, 0.22, STEEL); s.tube(x, UP + (Math.abs(x) > 1 ? 0.2 : 0.7), -12.3, -13.4, 0.42, 0.42, DARK, 5); }
  s.part = 3; flash(s, 0, UP + 0.4, -15, 4.2); return s;
}
function flash(s, x, y, z, r) { s.face([[x - r, y, z + r * 0.9], [x + r, y, z + r * 0.9], [x + r, y, z - r * 1.3], [x - r, y, z - r * 1.3]], [1, 1, 1]).face([[x, y - r, z + r * 0.9], [x, y + r, z + r * 0.9], [x, y + r, z - r * 1.3], [x, y - r, z - r * 1.3]], [1, 1, 1]).face([[x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z]], [1, 1, 1]); }
function towerFar() { const s = new Shape(), W = 13; s.box(0, 0, -6, 31.5, W + 1.6, W + 1.6, CON, { w1: W + 1, d1: W + 1, top: null }).box(0, 0, 31.5, 36, W + 1, W + 1, CON, { w1: W + 3.6, d1: W + 3.6 }).box(0, 0, 36, 39.6, 8.4, 8.4, CON); s.part = 2; s.box(0, -5, UP - 0.6, UP + 0.9, 2.3, 8.5, STEEL); s.part = 3; flash(s, 0, UP + 0.4, -15, 5.5); return s; }
function finder() {
  const s = new Shape(), W = 5.2; s.box(0, 0, -6, 30, W + 1, W + 1, CON, { w1: W, d1: W, top: null }).box(0, 0, 30, 33, W, W, CON, { w1: W + 2.6, d1: W + 2.6, top: null }).box(0, 0, 33, 35, W + 2.6, W + 2.6, CON).box(0, 0, 35, 40, 3.6, 3.6, WHITE, { w1: 3.2, d1: 3.2, top: null }).box(0, 0, 37, 38.6, 3.7, 3.7, RED, { w1: 3.6, d1: 3.6, top: null }); s.box(0, 0, 40, 41, 4.2, 4.2, CON);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, C = Math.cos(a), S = Math.sin(a); for (const y of [6, 13, 20]) s.box(-(W + 0.75 - y * 0.03) * S, (W + 0.75 - y * 0.03) * C, y, y + 1.7, 0.8, 0.3, DARK, { a, top: null }); }
  s.part = 4; s.box(0, 0, 41, 44.6, 1.5, 1.5, STEEL).box(0, 0, 44.6, 47.2, 11.5, 1.15, WHITE, { under: true }); for (const e of [-1, 1]) { s.box(e * 10.4, 0, 44.1, 47.7, 1.5, 1.7, RED, { under: true }); s.kind = 2; s.box(e * 10.4, -1.75, 45, 46.9, 0.95, 0.12, [1, 0.9, 0.7]); s.kind = 0; } s.box(0, 1.6, 47.2, 50.2, 2.8, 0.25, STEEL); return s;
}
function lampShape() { const s = new Shape(); s.box(0, 0, -1, 0.8, 2.2, 2.2, DARK); s.part = 1; s.box(0, 0, 0.8, 1.4, 1.5, 1.5, STEEL).box(-1.55, 0, 1.4, 4.0, 0.14, 0.5, STEEL).box(1.55, 0, 1.4, 4.0, 0.14, 0.5, STEEL); s.part = 2; s.tube(0, 3.4, 1.0, -1.1, 1.0, 1.35, STEEL, 9); s.kind = 2; s.face(Array.from({ length: 9 }, (_, i) => [Math.cos(i / 9 * TAU) * 1.25, 3.4 + Math.sin(i / 9 * TAU) * 1.25, -1.0]), [1, 0.98, 0.9]); s.kind = 0; return s; }
// a man of hers: he stands beside his gun and looks up
function man(s, x, z, a, c = [0.085, 0.080, 0.070]) { s.box(x, z, 0, 0.85, 0.17, 0.14, [0.05, 0.05, 0.05], { a, top: null }).box(x, z, 0.85, 1.5, 0.27, 0.17, c, { a, w1: 0.23, top: null }).box(x, z, 1.52, 1.78, 0.11, 0.12, [0.42, 0.27, 0.19], { a }).box(x, z, 1.74, 1.86, 0.16, 0.17, [0.09, 0.10, 0.08], { a }); }
function pit() { const s = new Shape(); s.ring(5.6, 7.4, -1.5, 1.5, BAG, 12).box(0, 0, -1, 0.7, 2.6, 2.6, DARK); s.kind = 1; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 3.4 + (i % 3) * 0.7; s.box(Math.cos(a) * r, Math.sin(a) * r, -0.4, 0.5, 0.6, 0.18, BRASS, { a: i * 1.7 }); } s.kind = 0; man(s, -4.4, 2.2, 0.6); man(s, 3.6, 3.4, -0.5); s.part = 1; s.box(0, 0, 0.7, 2.6, 0.9, 0.9, STEEL).box(0, -1.1, 1.2, 3.9, 2.4, 0.15, STEEL, { w1: 2.0 }); s.part = 2; s.box(0, 0.8, 2.2, 3.4, 0.6, 1.9, STEEL).tube(0, 2.9, -0.5, -9.4, 0.26, 0.17, STEEL, 5).tube(0, 2.9, -9.2, -10.1, 0.33, 0.33, DARK, 5); s.part = 3; flash(s, 0, 2.9, -11.5, 2.6); return s; }

export const FENCE_VERT = SOFT_PARS + /* glsl */`
attribute vec3 normal2; attribute vec4 aCol, aAt, aHow;      // aAt: x, foot, z, its dice; aHow: how it stands: 0 blind (drooping), 1 awake, 2 firing; the sun on it; the sky over it; the height its barrels turn at
uniform vec3 uAim; uniform float uNow, uFill; varying vec3 vCol, vN, vP; varying vec4 vHow; varying vec2 vF; varying vec3 vFrom;
void main() {
  float part = floor(aCol.w + 0.05), kind = fract(aCol.w) * 10.0; vec3 p = position, n = normal2; float seed = aAt.w, state = aHow.x, high = aHow.w; vF = vec2(0.0);
  vec3 to = uAim - vec3(aAt.x, aAt.y + high, aAt.z); float yaw, lift; vec2 flat2 = normalize(to.xz + vec2(0.001)); lift = clamp(atan(to.y, length(to.xz)), 0.02, 1.35);
  float rest = seed * 6.2832; vec2 way = state > 0.5 ? flat2 : vec2(sin(rest), cos(rest)); if (state < 0.5) lift = -0.16;
  if (part > 0.5 && part < 3.5) {
    float kick = 0.0; float beat = fract(uNow * (1.15 + 0.5 * seed) + seed * 7.0), lit9 = state > 1.5 ? step(beat, 0.055) : 0.0; if (part > 1.5) kick = state > 1.5 ? 1.3 * exp(-beat * 9.0) : 0.0;
    if (part > 1.5) { p.z += part < 2.5 ? kick : 0.0; vec3 q = p - vec3(0.0, high, 0.0); float c = cos(lift), s = sin(lift); p = vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c) + vec3(0.0, high, 0.0); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c); }
    p.xz = vec2(-p.x * way.y - p.z * way.x, p.x * way.x - p.z * way.y); p.xz *= 1.0; n.xz = vec2(-n.x * way.y - n.z * way.x, n.x * way.x - n.z * way.y);
    if (part > 2.5) { vF = vec2(1.0, lit9); if (lit9 < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vN = vP = vFrom = vec3(0.0); vHow = vec4(0.0); return; } }
  } else if (part > 3.5) { float a = state > 0.5 ? uTime * 0.9 + seed * 6.28 : seed * 6.28; float c = cos(a), s = sin(a); if (state < 0.5) p.y -= 0.22 * p.x; p.xz = vec2(p.x * c - p.z * s, p.x * s + p.z * c); n.xz = vec2(n.x * c - n.z * s, n.x * s + n.z * c); }
  vec3 from = fromEye(vec3(aAt.x + p.x, aAt.y + p.y, aAt.z + p.z)); vCol = aCol.rgb * (state < 0.5 && part > 3.5 ? 0.25 : 1.0); vN = n; vP = vec3(p.x + seed * 91.0, p.y, p.z); vHow = vec4(kind, aHow.y, aHow.z, seed); vFrom = from;
  if (kind > 1.5) vF.y = state > 0.5 ? 1.0 : 0.0;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`.replace('attribute vec3 normal2;', '').replace(/normal2/g, 'normal');
export const FENCE_FRAG = SOFT_PARS + /* glsl */`
uniform float uFill; varying vec3 vCol, vN, vP, vFrom; varying vec4 vHow; varying vec2 vF;
void main() {
  vec3 air = airBefore(vFrom), left = keeps(vFrom); if (vF.x > 0.5) { gl_FragColor = vec4(left * vec3(9.0, 5.4, 2.2) + air * (1.0 - left), 1.0); return; }
  vec3 N = normalize(vN); if (dot(N, vFrom) > 0.0) N = -N; float far = length(vFrom), up = abs(N.y); vec2 uv = up > 0.6 ? vP.xz : vec2(vP.x + vP.z, vP.y);
  float n = texture2D(uNoise, uv * 0.011).r, m = texture2D(uNoise, uv * 0.058 + 0.3).g, run = texture2D(uNoise, vec2(uv.x * 0.105, uv.y * 0.009 + vHow.w)).b, fine = smoothstep(1400.0, 300.0, far); vec3 alb = vCol * (0.72 + 0.40 * n + 0.28 * (m - 0.5));
  if (up < 0.6) alb *= 1.0 - 0.34 * smoothstep(0.50, 0.74, run); { float seam = min(abs(fract(vP.y / 2.6) - 0.5), 0.5); alb *= 1.0 - 0.16 * fine * smoothstep(0.46, 0.50, seam) * step(up, 0.6); } alb *= 1.0 - 0.35 * smoothstep(5.0, -1.0, vP.y) * step(up, 0.6);
  float sun = max(dot(N, uSunDir), 0.0) * vHow.y, open = vHow.z * (0.42 + 0.58 * clamp(0.55 + 0.6 * N.y, 0.0, 1.0)); vec3 sky = (uAmbSky * 2.6 + vec3(0.8, 0.95, 1.15) * uFill) * uAmbK * 0.40;
  vec3 c = alb * (uSunLow * uSunK * 0.3183 * sun + sky * open + uSunLow * uSunK * 0.020 * clamp(-N.y + 0.4, 0.0, 1.0)); if (vHow.x > 0.5 && vHow.x < 1.5) { vec3 R = reflect(normalize(vFrom), N); c += vec3(0.9, 0.55, 0.16) * uSunLow * uSunK * 0.35 * pow(max(dot(R, uSunDir), 0.0), 12.0) * vHow.y; } if (vHow.x > 1.5) c += vec3(1.0, 0.75, 0.40) * vF.y * 1.5;
  gl_FragColor = vec4(mix(air, c, left), 1.0);
}`;
// a searchlight's beam: a long soft band from its lamp toward the sky, sweeping
export const RAY_VERT = SOFT_PARS + /* glsl */`
attribute vec4 aAt; uniform float uLamp; uniform vec3 uAim; uniform float uSeek; varying vec2 vUv; varying float vK;
void main() { float s = position.y, t = uTime * (0.10 + 0.07 * aAt.w) + aAt.w * 6.28; vec3 dir = normalize(vec3(sin(t) * 0.75, 1.15 + 0.35 * sin(t * 0.7 + aAt.w * 9.0), cos(t * 0.83 + aAt.w * 4.0) * 0.75)), at = aAt.xyz; vec3 to = normalize(uAim - at + vec3(sin(t * 5.0), cos(t * 4.0), sin(t * 3.0)) * 60.0); dir = normalize(mix(dir, to, uSeek * step(aAt.w, 0.45)));
  float l = 2600.0; vec3 from = fromEye(at + dir * l * s * s); vec3 side = normalize(cross(dir, normalize(from) + vec3(0.0, 0.0, 0.001))); from += side * position.x * (2.0 + 62.0 * s * s); vUv = position.xy; vK = uLamp * smoothstep(9000.0, 5000.0, length(fromEye(at))) * smoothstep(20.0, 260.0, length(from)); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0); if (vK < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
export const RAY_FRAG = 'precision highp float; varying vec2 vUv; varying float vK; void main() { float v = 1.0 - abs(vUv.x), a = v * v * (1.0 - vUv.y) * (0.35 + 0.65 * exp(-vUv.y * 5.0)); gl_FragColor = vec4(vec3(0.80, 0.90, 1.0) * a * vK * 0.34, 0.0); }';
export const SHADERS = [['the Fences', FENCE_VERT, FENCE_FRAG], ['searchlights', RAY_VERT, RAY_FRAG]];

// what of it is solid, for whoever asks without a page as well (tools): solids((x, z) => the ground there)
export const solids = G => [...FENCES, AVENUE].flatMap(f => [...f.towers.flatMap(([x, z]) => { const y = G(x, z); return [{ x, z, y: y - 6, h: 42, w: 28, d: 28 }, { x, z, y: y + 30.5, h: 6, w: 33, d: 33 }, { x, z, y: y + 36, h: 7, w: 16, d: 16 }]; }), ...f.finders.flatMap(([x, z]) => { const y = G(x, z); return [{ x, z, y: y - 6, h: 39, w: 12, d: 12 }, { x, z, y: y + 31, h: 4, w: 15, d: 15 }, { x, z, y: y + 35, h: 12, r: 5 }]; })]);
export function* build(kit) {
  if (!kit.land.u || kit.scenery.fences) return; const T = kit.THREE, u = { ...kit.uniforms, ...kit.land.u, uAim: { value: new T.Vector3(0, 900, 0) }, uNow: { value: 0 }, uWind: { value: new T.Vector4() } }, S = kit.scenery; u.uFill ??= { value: 0 };
  const mat = new T.ShaderMaterial({ name: 'the Fences', uniforms: u, vertexShader: FENCE_VERT, fragmentShader: FENCE_FRAG, side: T.DoubleSide }); kit.later(() => mat.dispose());
  const G = (x, z) => Math.max(0, kit.heightAt(x, z)), all = { tower: [], finder: [], pit: [] }, lights = [];
  for (const f of [...FENCES, AVENUE]) { for (const [k, list] of [['tower', f.towers], ['finder', f.finders], ['pit', f.pits]]) list.forEach(([x, z], i) => all[k].push({ x, z, y: G(x, z), id: f.id, i, seed: ((x * 0.137 + z * 0.311) % 1 + 1) % 1, lit: 1, open: 1 })); for (const [x, z] of f.lights) lights.push({ x, z, y: G(x, z), id: f.id, i: 0, seed: ((x * 0.137 + z * 0.311) % 1 + 1) % 1, lit: 1, open: 1 }); if (f.id % 8 === 7) yield; }
  // (what stands is hit where it is seen; pits are flat)
  stands('the Fences', solids(G));
  const M = {}, make = (name, shape, n, high) => { const g = shape.geo(T, n), m = new T.Mesh(g, mat); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; kit.group.add(m); kit.later(() => g.dispose()); return M[name] = { m, g, a: g.attributes.aAt, h: g.attributes.aHow, n, high }; };
  make('flak towers', tower(), 14, UP); yield; make('flak towers, far', towerFar(), 235, UP); make('rangefinders', finder(), 40, 46); yield; make('guns in pits', pit(), 84, 2.9); make('searchlight lamps', lampShape(), 30, 3.4); yield;
  const at = new Float32Array(lights.length * 4); lights.forEach((l, i) => at.set([l.x, l.y + 3, l.z, ((l.x * 0.071 + l.z * 0.093) % 1 + 1) % 1], i * 4)); const ru = { ...u, uLamp: { value: 0 }, uSeek: { value: 0 } };
  const rays = softMesh({ T, u: ru, name: 'searchlights', vert: RAY_VERT, frag: RAY_FRAG, count: lights.length, attrs: { aAt: [at, 4] }, order: 6, add: true, corners: { pos: Float32Array.of(-1, 0, 0, 1, 0, 0, -1, 0.25, 0, 1, 0.25, 0, -1, 1, 0, 1, 1, 0), idx: Uint16Array.of(0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4) } }); kit.group.add(rays.mesh); kit.later(() => { rays.geo.dispose(); rays.mesh.material.dispose(); });
  const F0 = S.fences = { want: null, seek: 0, lamps(k) { this.want = k; } }; let next = 0, lampK = 0, turn = 0;
  const aim = u.uAim.value, put = (q, n, o, state) => { q.a.setXYZW(n, o.x, o.y, o.z, o.seed); q.h.setXYZW(n, state, o.lit, o.open, q.high); };
  kit.each((camera, time, dt) => {
    const F = game.combat?.fence ?? null, P = game.combat?.player?.pos, c = camera.position, x = near(c.x - MID), z = near(c.z - MID), e = camera.matrixWorld.elements; u.uNow.value = F?.t ?? time;
    // what they look at: him; if they are his: whoever is after him
    let gx = P ? near(P.x - MID) : 0, gy = P?.y ?? 900, gz = P ? near(P.z - MID) : 0; if (F?.look) { gx = F.look.x; gy = F.look.y; gz = F.look.z; } else if (F?.side === 'ours') { let bd = 1e9; for (const q of game.combat.enemies) if (q.alive && !q.site && !q.ship) { const d = q.pos.distanceToSquared(P); if (d < bd) { bd = d; gx = near(q.pos.x - MID); gy = q.pos.y; gz = near(q.pos.z - MID); } } if (bd > 8e8) { gy = P.y + 1500; } } const k9 = Math.min(1, dt * 1.6); aim.x += (gx - aim.x) * k9; aim.y += (gy - aim.y) * k9; aim.z += (gz - aim.z) * k9;
    const sky = kit.lend.sky?.(), wantL = F0.want ?? (sky === 'harvestmoon' ? 0.55 : sky === 'curfew' ? 1 : sky === 'laststorm' ? 0.4 : 0); lampK += (wantL - lampK) * Math.min(1, dt); rays.mesh.visible = lampK > 0.01; ru.uLamp.value = lampK; ru.uSeek.value += (F0.seek - ru.uSeek.value) * Math.min(1, dt);
    if ((next -= dt) > 0) return; next = 0.12; turn = (turn + 1) % 1000; const ways = [0, 0, 0, 0, 0];
    const state = id => (!F ? 1 : F.dark.has(id) || F.awake.size && !F.awake.has(id) && F.blind?.(id) ? 0 : F.awake.has(id) ? (F.seen || F.side === 'ours' && F.guns ? (F.awake.get(id).far < 4200 ? 2 : 1) : 1) : 1), seen = (o, r) => { const dx = o.x - x, dz = o.z - z; return -(dx * e[8] + dz * e[10]) + r + 60 + Math.abs(c.y * e[9]) > 0; };
    const N1 = M['flak towers'], N2 = M['flak towers, far'], N3 = M.rangefinders, N4 = M['guns in pits'], N5 = M['searchlight lamps'];
    for (const o of all.tower) { const d = Math.hypot(o.x - x, o.z - z); if (d > 11000 || !seen(o, 40)) continue; if ((turn + (o.x & 31)) % 32 === 0 || !o.asked) { o.asked = 1; o.lit = kit.land.litAt?.(o.x, o.z) ?? 1; o.open = kit.land.openAt?.(o.x, o.z) ?? 1; } const s = state(o.id); if (d < 1500 && ways[0] < N1.n) put(N1, ways[0]++, o, s); else if (ways[1] < N2.n) put(N2, ways[1]++, o, s); }
    for (const o of all.finder) { const d = Math.hypot(o.x - x, o.z - z); if (d > 9000 || ways[2] >= N3.n || !seen(o, 40)) continue; if (!o.asked) { o.asked = 1; o.lit = kit.land.litAt?.(o.x, o.z) ?? 1; } const dead = F?.kept?.get(o.id)?.[o.i]?.dead; put(N3, ways[2]++, o, dead || F?.dark.has(o.id) ? 0 : 1); }
    for (const o of all.pit) { const d = Math.hypot(o.x - x, o.z - z); if (d > 2300 || ways[3] >= N4.n || !seen(o, 12)) continue; if (!o.asked) { o.asked = 1; o.lit = kit.land.litAt?.(o.x, o.z) ?? 1; } put(N4, ways[3]++, o, state(o.id)); }
    for (const o of lights) { const d = Math.hypot(o.x - x, o.z - z); if (d > 2200 || ways[4] >= N5.n || !seen(o, 12)) continue; put(N5, ways[4]++, o, state(o.id) ? 1 : 0); }
    [N1, N2, N3, N4, N5].forEach((q, i) => { q.g.instanceCount = ways[i]; q.m.visible = ways[i] > 0; if (ways[i]) { q.a.needsUpdate = q.h.needsUpdate = true; } });
  });
  yield;
}
