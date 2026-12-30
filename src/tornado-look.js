// What is seen of the tornado (src/tornado.js): the rope, as a band that turns to the eye and is lit, turned and torn like a round thing at every point of it (no cone of cardboard); dust, straw and bales about its foot; the turning cloud it
// hangs from, with a hard dark edge, and the curtain of rain behind. Five draws, under eight thousand triangles, half of them the cow (src/cow-shape.js). Hung up by src/areas/charter-air.js: `new TornadoLook({ T, land, group, own, wind })`, `.see(list, sky, camera, dt)`.
import { SOFT_PARS, softMesh } from './areas/charter-soft.js';
import { HIGH } from './tornado.js';
import { cow, COAT } from './cow-shape.js';
const AXIS = /* glsl */`
uniform vec4 uFoot, uHow; uniform vec2 uLean;      // uFoot: x, ground, z, how much of it there is; uHow: its clock, its dice, how thick, how far it has turned
vec3 axisAt(float s) { float t = uHow.x, p = uHow.y * 6.28, b = sin(3.14159 * clamp(s, 0.0, 1.0)); return vec3(uFoot.x + uLean.x * s * s + b * (80.0 * sin(4.6 * s - 1.15 * t + p) + 30.0 * sin(9.7 * s - 2.3 * t)), uFoot.y + s * ${HIGH.toFixed(1)}, uFoot.z + uLean.y * s * s + b * (80.0 * cos(3.9 * s - 0.95 * t + p) + 30.0 * cos(8.9 * s - 2.0 * t))); }
float wideAt(float s) { return uHow.z * (0.35 + 0.65 * uFoot.w) * (66.0 + 52.0 * s + 300.0 * pow(s, 4.0) + 34.0 * exp(-s * 16.0) + 8.0 * sin(12.0 * s - 2.4 * uHow.x)); }
`;
const LIT = /* glsl */`
vec3 stormLit(vec3 N, vec3 alb, float open) { vec3 sun = uSunLow * uSunK * 0.3183; return alb * (sun * (max(dot(N, uSunDir), 0.0) * 0.9 + 0.10 * max(dot(N, uSunDir) + 0.6, 0.0)) + skyWhite() * 0.30 * open); }
`;
// ---- the rope
export const ROPE_VERT = SOFT_PARS + AXIS + /* glsl */`
varying vec2 vUv; varying vec3 vRight, vFrom; varying float vWide, vHigh, vDown;
void main() {
  float s = position.y, down = 1.0 - uFoot.w, w = wideAt(s) * 1.75; vec3 at = axisAt(s), from = fromEye(at); vec3 tan1 = normalize(axisAt(s + 0.02) - axisAt(s - 0.02)); vec3 right = normalize(cross(tan1, normalize(from))); from += right * position.x * w; vUv = position.xy; vRight = right; vFrom = from; vWide = w; vHigh = s * ${HIGH.toFixed(1)}; vDown = down;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
export const ROPE_FRAG = SOFT_PARS + AXIS + LIT + /* glsl */`
varying vec2 vUv; varying vec3 vRight, vFrom; varying float vWide, vHigh, vDown;
void main() {
  float s = vUv.y, x = vUv.x * 1.75, ax = abs(x), turn = uHow.w; if (s < vDown * 1.06 - 0.03) discard; vec3 V = normalize(vFrom), back = normalize(cross(vRight, vec3(0.0, 1.0, 0.0))); if (dot(back, V) > 0.0) back = -back;
  float z = sqrt(max(0.0, 1.0 - min(ax, 1.0) * min(ax, 1.0))), ang = asin(clamp(x, -1.0, 1.0)) * 0.15915494, up = vHigh / 340.0;
  // two skins of it seen through each other, streaks wound up it, faster the further in
  float a1 = texture2D(uNoise, vec2(ang * 1.0 - turn * 0.159 - up * 0.42, up * 0.55 + turn * 0.02)).r, a2 = texture2D(uNoise, vec2(ang * 3.0 - turn * 0.36 - up * 1.35, up * 1.10)).g, a3 = texture2D(uNoise, vec2(ang * 7.0 - turn * 0.60 - up * 3.4, up * 1.9)).b, b1 = texture2D(uNoise, vec2(-ang * 2.0 - turn * 0.24 + 0.5 - up * 0.8, up * 0.7)).g;
  float streak = 0.45 * a1 + 0.35 * a2 + 0.20 * a3, edge = ax + 0.62 * (0.5 - (0.62 * a1 + 0.38 * a2)) + 0.07 * (0.5 - a3), foot = exp(-s * 13.0), body = smoothstep(1.02 + 0.35 * foot, 0.70, edge), veil = smoothstep(1.72, 0.80, ax + 0.9 * (0.5 - b1)) * (0.20 + 0.45 * foot);
  float a = max(body * (0.80 + 0.20 * z), veil * smoothstep(0.35, 0.65, a2)); a *= smoothstep(vDown * 1.06 - 0.03, vDown * 1.06 + 0.10, s) * smoothstep(0.0, 0.012, s + 0.004) * smoothstep(0.93, 0.70, s) * min(1.0, uFoot.w * 3.0) * smoothstep(1.75, 1.45, ax); if (a < 0.004) discard;
  vec3 N = normalize(vRight * clamp(x, -1.0, 1.0) + back * z + vec3(0.0, 0.35 * (a2 - 0.5), 0.0) + vRight * 0.9 * (a1 - 0.5)); vec3 slate = vec3(0.150, 0.165, 0.165), straw = vec3(0.34, 0.25, 0.13), alb = mix(slate, straw, clamp(0.85 * foot + 0.28 * smoothstep(0.55, 0.2, s) * a1, 0.0, 1.0)) * (0.50 + 1.0 * streak);
  float lit1 = dot(N, uSunDir); vec3 c = alb * (uSunLow * uSunK * 0.3183 * (0.55 * smoothstep(0.05, 1.0, lit1) * (0.35 + 1.1 * streak) + 0.03) + skyWhite() * 0.26 * (0.35 + 0.5 * z * (1.0 - s * 0.6))); float rim = pow(1.0 - z, 3.0) * max(dot(V, uSunDir), 0.0); c += uSunLow * uSunK * 0.05 * rim; vec3 air = airBefore(vFrom), left = keeps(vFrom); gl_FragColor = vec4(mix(air, c, left) * a, a);
}`;
// ---- the dust about its foot: 46 soft cards that go round
export const FOOT_VERT = SOFT_PARS + AXIS + LIT + /* glsl */`
attribute vec4 aOne; varying vec2 vUv; varying vec4 vCol; varying float vSeed;
void main() {
  float life = fract(uTime * (0.10 + 0.06 * aOne.y) + aOne.x), t = uHow.w * (0.55 + 0.35 * aOne.z) + aOne.w * 6.283, r = uHow.z * (55.0 + 250.0 * aOne.z * aOne.z + 60.0 * life), y = 6.0 + (150.0 * aOne.y * (1.2 - aOne.z) + 20.0) * life; vec3 a = axisAt(clamp(y / ${HIGH.toFixed(1)}, 0.0, 1.0)), out1 = vec3(sin(t), 0.0, cos(t)), at = vec3(a.x, uFoot.y + y, a.z) + out1 * r, from = fromEye(at); float size = uHow.z * (46.0 + 70.0 * life + 40.0 * aOne.w);
  vUv = position.xy; vSeed = aOne.x; float k = smoothstep(0.35, 1.0, uFoot.w) * smoothstep(0.0, 0.18, life) * smoothstep(1.0, 0.45, life); vec4 mv = vec4(mat3(viewMatrix) * from, 1.0); mv.xy += position.xy * vec2(size * 1.35, size * 0.80);
  vec3 c = stormLit(normalize(out1 + vec3(0.0, 0.6, 0.0)), vec3(0.27, 0.205, 0.115), 0.6); vCol = vec4(mix(airBefore(from), c, keeps(from)), k * 0.62 * smoothstep(60.0, 260.0, length(from))); gl_Position = projectionMatrix * mv; }`;
export const FOOT_FRAG = 'precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying vec4 vCol; varying float vSeed; void main() { float r = length(vUv); if (r > 1.0) discard; float n = texture2D(uNoise, vUv * 0.17 + vSeed * vec2(7.3, 3.1) + uTime * 0.02).r, m = texture2D(uNoise, vUv * 0.5 + vSeed * vec2(1.3, 9.1) - uTime * 0.03).g, a = smoothstep(1.0, 0.1, r + 0.9 * (0.5 - n)) * smoothstep(1.0, 0.72, r) * (0.5 + 0.9 * m) * vCol.a; gl_FragColor = vec4(vCol.rgb * (0.72 + 0.5 * n + 0.25 * vUv.y) * a, min(a, 0.95)); }';
// ---- what goes round in it: bales, planks, a barn door and a sheet of tin
export const BITS_VERT = SOFT_PARS + AXIS + /* glsl */`
attribute vec4 aOrb; attribute vec4 aCol; varying vec3 vCol, vN, vFrom;      // aOrb: how far out, how high, its dice, 1: it tumbles, 0: it doesn't
void main() {
  float seed = aOrb.z, tumble = aOrb.w, t = uHow.w * 0.62 / (1.0 + 0.9 * aOrb.x) * (0.8 + 0.4 * seed) + seed * 43.0, lift = 0.5 + 0.5 * sin(uTime * (0.17 + 0.2 * seed) + seed * 20.0), y = aOrb.y * (0.35 + 0.65 * lift) * smoothstep(0.3, 1.0, uFoot.w) + 5.0, r = uHow.z * (wideAt(y / ${HIGH.toFixed(1)}) / max(uHow.z, 0.1) + 25.0 + 190.0 * aOrb.x); vec3 a = axisAt(y / ${HIGH.toFixed(1)}), out1 = vec3(sin(t), 0.0, cos(t)), way = vec3(cos(t), 0.0, -sin(t));
  vec3 p = position, n = normal; if (tumble > 0.5) { float q = uTime * (2.0 + 4.0 * seed) + seed * 9.0, c = cos(q), s = sin(q); p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); q *= 0.63; c = cos(q); s = sin(q); p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
  vec3 w = way * p.x + vec3(0.0, p.y, 0.0) + out1 * p.z; vN = way * n.x + vec3(0.0, n.y, 0.0) + out1 * n.z; vec3 from = fromEye(vec3(a.x, uFoot.y + y, a.z) + out1 * r + w); vCol = aCol.rgb; vFrom = from; gl_Position = uFoot.w < 0.4 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
export const BITS_FRAG = SOFT_PARS + LIT + 'varying vec3 vCol, vN, vFrom; void main() { vec3 N = normalize(vN); if (dot(N, vFrom) > 0.0) N = -N; gl_FragColor = vec4(mix(airBefore(vFrom), stormLit(N, vCol, 0.8), keeps(vFrom)), 1.0); }';
// ---- and one cow, upright, chewing: she goes round where she always has, rolls a little, swings her tail and looks at whoever flies by
export const COW_VERT = SOFT_PARS + AXIS + /* glsl */`
attribute vec4 aSkin; varying vec3 vAt, vN, vFrom; varying float vOpen;
void main() {
  float t = uHow.w * 0.384 + 17.63, lift = 0.5 + 0.5 * sin(uTime * 0.252 + 8.2), y = 210.0 * (0.35 + 0.65 * lift) * smoothstep(0.3, 1.0, uFoot.w) + 5.0, r = uHow.z * (wideAt(y / ${HIGH.toFixed(1)}) / max(uHow.z, 0.1) + 142.8); vec3 a = axisAt(y / ${HIGH.toFixed(1)}), out1 = vec3(sin(t), 0.0, cos(t)), way = vec3(cos(t), 0.0, -sin(t));
  vec3 p = position, n = aSkin.xyz; vAt = p; float jaw = smoothstep(5.5, 6.6, p.x) * smoothstep(1.95, 1.55, p.y - 0.75 * (6.9 - p.x)) * step(0.5, p.y), chew = uTime * 5.2; p += jaw * vec3(0.0, -0.05 - 0.05 * sin(chew), 0.09 * cos(chew)); float tail = max(0.0, -4.3 - p.x); p.z += tail * tail * 0.32 * sin(uTime * 2.3 + 0.5 * p.y);
  float q = 0.13 * sin(uTime * 0.9), c = cos(q), s = sin(q); p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); q = 0.10 * sin(uTime * 0.7 + 1.0); c = cos(q); s = sin(q); p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
  vec3 w = way * p.x + vec3(0.0, p.y, 0.0) + out1 * p.z; vN = way * n.x + vec3(0.0, n.y, 0.0) + out1 * n.z; vOpen = aSkin.w; vec3 from = fromEye(vec3(a.x, uFoot.y + y, a.z) + out1 * r + w); vFrom = from; gl_Position = uFoot.w < 0.4 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
export const COW_FRAG = SOFT_PARS + LIT + COAT + 'varying vec3 vAt, vN, vFrom; varying float vOpen; void main() { vec3 N = normalize(vN); gl_FragColor = vec4(mix(airBefore(vFrom), stormLit(N, cowCoat(vAt), mix(0.30, 0.95, vOpen) * (0.85 + 0.15 * N.y)), keeps(vFrom)), 1.0); }';
// ---- the cloud it hangs from, a slow wheel with a hard dark edge, and behind it, away from the sun, the curtain: slate, green, black, with light going off inside
export const WHEEL_VERT = SOFT_PARS + /* glsl */`
attribute vec2 aWhat; uniform vec4 uStorm; varying vec3 vP, vFrom; varying vec2 vWhat;      // aWhat: 0 the wheel, 1 the curtain; how far out, 0 to 1.   uStorm: x, z, the cloud's height, how much of it
void main() {
  vec3 p = position; vWhat = aWhat; if (aWhat.x < 0.5) { float a = atan(p.z, p.x), r = aWhat.y; float n = textureLod(uNoise, vec2(a * 0.318 + r * 0.6 - uTime * 0.006, r * 0.8), 0.0).r; p.y = uStorm.z + 60.0 - 175.0 * exp(-r * r * 90.0) - 90.0 * smoothstep(0.36, 0.16, r) + 150.0 * (n - 0.5) * smoothstep(0.05, 0.3, r) + 520.0 * smoothstep(0.62, 1.0, r); p.xz *= 1.0 + 0.10 * (n - 0.5); } else p.y *= uStorm.z + 260.0;
  vP = p; vec3 at = vec3(uStorm.x + p.x, p.y, uStorm.y + p.z), from = fromEye(at); vFrom = from; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0); gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999990); }`;
export const WHEEL_FRAG = SOFT_PARS + LIT + /* glsl */`
uniform vec4 uStorm, uBolt; varying vec3 vP, vFrom; varying vec2 vWhat;      // uBolt: where along the curtain, how strong, the wheel's own flicker, its dice
void main() {
  float a = atan(vP.z, vP.x) * 0.15915494, r = vWhat.y, k; vec3 c; vec3 left = keeps(vFrom), air = airBefore(vFrom); float lum = dot(skyWhite(), vec3(0.3, 0.6, 0.1));
  if (vWhat.x < 0.5) {
    float w = a - uTime * 0.010 / (0.25 + r), n = texture2D(uNoise, vec2(w * 1.0 + r * 0.9, r * 1.5)).r, m = texture2D(uNoise, vec2(w * 3.0 + r * 2.2, r * 3.6 + 0.4)).g, q = texture2D(uNoise, vec2(w * 6.0 + r * 3.5, r * 9.0)).b, lump = texture2D(uNoise, vP.xz * 0.00022 + 0.3).g, band = 0.42 * n + 0.22 * m + 0.12 * q + 0.24 * lump;
    float torn = texture2D(uNoise, vec2(a * 3.0 - uTime * 0.002, 0.37)).r; k = smoothstep(0.93, 0.84, r + 0.50 * (0.5 - torn) + 0.26 * (0.5 - n) + 0.12 * (0.5 - m)); vec3 dark = mix(vec3(0.030, 0.043, 0.040), vec3(0.085, 0.115, 0.100), smoothstep(0.30, 0.72, band)); float lip = smoothstep(0.70, 0.95, r + 0.12 * (n - 0.5));
    c = dark * (0.35 + 0.9 * lum) + uSunLow * uSunK * 0.004 * lip * max(dot(normalize(vec3(vP.x, 0.0, vP.z)), uSunDir), 0.0) * (0.4 + 1.2 * m); c += vec3(0.55, 0.70, 0.62) * uBolt.z * smoothstep(0.35, 0.75, n) * exp(-6.0 * abs(fract(a - uBolt.x + 0.5) - 0.5)) * 0.5; c = mix(air * vec3(0.34, 0.42, 0.38), c, max(left, vec3(0.72)));
  } else {
    float y = vWhat.y, h = vP.y, n = texture2D(uNoise, vec2(a * 26.0, h * 0.00018 + uTime * 0.004)).r, m = texture2D(uNoise, vec2(a * 70.0 + h * 0.0002, h * 0.0004 + uTime * 0.02)).g, s = 1.0 - abs(position2(a)); k = smoothstep(0.0, 0.35, s) * smoothstep(1.0, 0.86, y) * (0.80 + 0.20 * smoothstep(0.0, 0.10, y));
    vec3 deep = mix(vec3(0.070, 0.100, 0.092), vec3(0.030, 0.042, 0.041), smoothstep(0.05, 0.7, y)) * (0.72 + 0.7 * (0.6 * n + 0.4 * m)); c = deep * (0.35 + 0.9 * lum); c += vec3(0.60, 0.75, 0.66) * uBolt.y * exp(-pow((a - uBolt.x) * 26.0, 2.0)) * smoothstep(0.15, 0.9, y) * (0.3 + n); c = mix(air * vec3(0.40, 0.50, 0.44), c, max(left, vec3(0.62)));
  }
  k *= uStorm.w; if (k < 0.004) discard; gl_FragColor = vec4(c * k, k);
}`.replace('position2(a)', 'clamp((fract(a - uBolt.w + 0.5) - 0.5) * 4.0, -1.0, 1.0)');

const box = (o, x, y, z, w, h, d, c, orb) => { const P = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(([a, b, e]) => [x + a * w / 2, y + b * h / 2, z + e * d / 2]); for (const [n, ...f] of [[[0, 0, -1], 0, 1, 2, 3], [[0, 0, 1], 5, 4, 7, 6], [[-1, 0, 0], 4, 0, 3, 7], [[1, 0, 0], 1, 5, 6, 2], [[0, 1, 0], 3, 2, 6, 7], [[0, -1, 0], 4, 5, 1, 0]]) { const i = o.pos.length / 3; for (const q of f) { o.pos.push(...P[q]); o.nor.push(...n); o.col.push(...c, 0); o.orb.push(...orb); } o.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); } };
// Barley's empty barn: it stands in the way, and if nobody helps it goes up and round and away. uBarn: x, its foot, z, how far it has flown (0 it stands, 1 it's gone)
export const BARN_VERT = SOFT_PARS + /* glsl */`
attribute vec4 aCol; uniform vec4 uBarn, uTo; varying vec3 vCol, vN, vFrom;
void main() { vec3 p = position, n = normal; float k = uBarn.w, side = aCol.w; if (k > 0.0) { float t = k * 9.0, q = t * (0.8 + 0.5 * side) + side * 2.0, c = cos(q * 0.7), s = sin(q * 0.7); vec3 m = vec3(side * 4.0 - 6.0, 6.0, 0.0), o = p - m; o.xy = vec2(o.x * c - o.y * s, o.x * s + o.y * c); o.yz = vec2(o.y * c - o.z * s, o.y * s + o.z * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); float a = t * 1.1 + side, r = 90.0 + 30.0 * side; vec3 goal = vec3(uTo.x + cos(-a) * r - uBarn.x, 40.0 * t + side * 14.0, uTo.z + sin(-a) * r - uBarn.z); p = o + mix(m, goal, smoothstep(0.0, 1.6, t - side * 0.25)); }
  vec3 from = fromEye(uBarn.xyz + p); vCol = aCol.rgb; vN = n; vFrom = from; gl_Position = k >= 1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0); }`;
export const SHADERS = [['the rope', ROPE_VERT, ROPE_FRAG], ['the dust at its foot', FOOT_VERT, FOOT_FRAG], ['what goes round in it', BITS_VERT, BITS_FRAG], ['the cow', COW_VERT, COW_FRAG], ['the turning cloud', WHEEL_VERT, WHEEL_FRAG], ['Barley\'s barn', BARN_VERT, BITS_FRAG]];
export class TornadoLook {
  constructor({ T, land, group, own, wind }) {
    this.T = T; this.land = land; this.group = group; this.own = own; this.wind = wind; this.ropes = []; this.bolt = 0; this.boltT = 3;
    // the wheel (rings of 40) and the curtain (a quarter and more of a circle)
    const pos = [], what = [], idx = [], R = 5200, n = 44, rings = [0, 0.05, 0.10, 0.16, 0.24, 0.36, 0.52, 0.70, 0.84, 0.93, 1.0]; rings.forEach((r, i) => { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; pos.push(Math.cos(a) * r * R, 0, Math.sin(a) * r * R); what.push(0, r); if (i) { const p = (i - 1) * n + k, q = (i - 1) * n + (k + 1) % n; idx.push(p, q, q + n, p, q + n, p + n); } } });
    const o = pos.length / 3, m = 48; for (let k = 0; k <= m; k++) { const a = k / m * Math.PI * 2; for (let j = 0; j < 4; j++) { const y = [0, 0.3, 0.7, 1][j]; pos.push(Math.cos(a) * R * 1.02, y, Math.sin(a) * R * 1.02); what.push(1, y); if (k && j) { const q = o + k * 4 + j; idx.push(q, q - 1, q - 5, q, q - 5, q - 4); } } }
    this.wu = { ...land.u, uWind: wind, uStorm: { value: new T.Vector4(0, 0, 1000, 0) }, uBolt: { value: new T.Vector4() } }; this.wheel = this._mesh('the turning cloud', pos, idx, { aWhat: [what, 2] }, this.wu, WHEEL_VERT, WHEEL_FRAG, 3);
  }
  _mesh(name, pos, idx, more, u, vert, frag, order, solid = false) {
    const T = this.T, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); for (const k in more) g.setAttribute(k, new T.BufferAttribute(new Float32Array(more[k][0]), more[k][1])); g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1)); this.own(g);
    const soft = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }, m = new T.Mesh(g, this.own(new T.ShaderMaterial({ name, uniforms: u, vertexShader: vert, fragmentShader: frag, side: T.DoubleSide, ...(solid ? {} : soft) }))); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.visible = false; this.group.add(m); return m;
  }
  _rope() {
    const T = this.T, u = { ...this.land.u, uWind: this.wind, uFoot: { value: new T.Vector4() }, uHow: { value: new T.Vector4() }, uLean: { value: new T.Vector2() } }, pos = [], idx = [], S = 40; for (let i = 0; i <= S; i++) { const s = (i / S) ** 1.15; pos.push(-1, s, 0, 1, s, 0); if (i) { const o = i * 2; idx.push(o - 2, o - 1, o + 1, o - 2, o + 1, o); } }
    const rope = this._mesh('the rope', pos, idx, {}, u, ROPE_VERT, ROPE_FRAG, 5); let q = 31; const die = () => (q = (q * 16807) % 2147483647) / 2147483647, one = new Float32Array(46 * 4); for (let i = 0; i < 46; i++) one.set([die(), die(), die(), die()], i * 4);
    const f = softMesh({ T, u, name: 'the dust at its foot', vert: FOOT_VERT, frag: FOOT_FRAG, count: 46, attrs: { aOne: [one, 4] }, order: 6 }); this.own(f.geo); this.own(f.mesh.material); this.group.add(f.mesh);
    // (twice as large as they are: they're seen from a kilometer)
    const o = { pos: [], nor: [], col: [], orb: [], idx: [] }; for (let i = 0; i < 16; i++) box(o, 0, 0, 0, 7, 5.5, 5.5, [0.52, 0.38, 0.13], [die(), 60 + 330 * die(), die(), 1]); for (let i = 0; i < 22; i++) box(o, 0, 0, 0, 9 + 6 * die(), 0.5, 1.3, i % 3 ? [0.30, 0.10, 0.06] : [0.34, 0.27, 0.19], [die(), 40 + 480 * die(), die(), 1]); for (let i = 0; i < 26; i++) box(o, 0, 0, 0, ...(i % 3 ? [5 + 5 * die(), 0.4, 1.0] : [3.8, 3.0, 3.0]), i % 3 ? [0.33, 0.25, 0.16] : [0.50, 0.37, 0.13], [1.4 + 3.2 * die(), 260 + 420 * die(), die(), 1]); for (let i = 0; i < 3; i++) box(o, 0, 0, 0, 13, 0.6, 11, i ? [0.36, 0.37, 0.38] : [0.40, 0.07, 0.045], [0.4 + 0.4 * die(), 200 + 160 * die(), die(), 1]);
    const bits = this._mesh('what goes round in it', o.pos, o.idx, { normal: [o.nor, 3], aCol: [o.col, 4], aOrb: [o.orb, 4] }, u, BITS_VERT, BITS_FRAG, 0, true);
    const K = cow(), doris = this._mesh('the cow', K.pos, K.idx, {}, u, COW_VERT, COW_FRAG, 0, true); doris.geometry.setAttribute('aSkin', new T.BufferAttribute(K.skin, 4, true)); doris.material.side = T.FrontSide; return { u, rope, foot: f.mesh, bits, doris };
  }
  _barnMesh() {
    const T = this.T, o = { pos: [], nor: [], col: [], orb: [], idx: [] }, red = [0.36, 0.055, 0.035], dark = [0.05, 0.045, 0.04], tin = [0.30, 0.31, 0.31], white = [0.62, 0.60, 0.56], W = 13, H = 11, L = 26, face = (P, n, c, part) => { const i = o.pos.length / 3; for (const q of P) { o.pos.push(...q); o.nor.push(...n); o.col.push(...c, part); } for (let k = 2; k < P.length; k++) o.idx.push(i, i + k - 1, i + k); };
    for (const z of [-W / 2, W / 2]) face([[-L / 2, 0, z], [L / 2, 0, z], [L / 2, H * 0.62, z], [-L / 2, H * 0.62, z]], [0, 0, Math.sign(z)], red, z < 0 ? 0 : 1); for (const x of [-L / 2, L / 2]) { face([[x, 0, -W / 2], [x, 0, W / 2], [x, H * 0.62, W / 2], [x, H * 0.95, W * 0.28], [x, H * 1.12, 0], [x, H * 0.95, -W * 0.28], [x, H * 0.62, -W / 2]], [Math.sign(x), 0, 0], red, x < 0 ? 0 : 1); const e = x * 1.012; face([[e, 0, -2.6], [e, 0, 2.6], [e, 6, 2.6], [e, 6, -2.6]], [Math.sign(x), 0, 0], dark, x < 0 ? 0 : 1); for (const z of [-2.9, 2.9]) face([[e, 0, z - 0.25], [e, 0, z + 0.25], [e, 6.3, z + 0.25], [e, 6.3, z - 0.25]], [Math.sign(x), 0, 0], white, x < 0 ? 0 : 1); }
    for (const s of [-1, 1]) { const E = L / 2 + 0.9; face([[-E, H * 0.60, s * (W / 2 + 0.7)], [E, H * 0.60, s * (W / 2 + 0.7)], [E, H * 0.97, s * W * 0.28], [-E, H * 0.97, s * W * 0.28]], [0, 0.6, s * 0.8], tin, s < 0 ? 2 : 3); face([[-E, H * 0.97, s * W * 0.28], [E, H * 0.97, s * W * 0.28], [E, H * 1.15, 0], [-E, H * 1.15, 0]], [0, 0.9, s * 0.4], tin, s < 0 ? 2 : 3); }
    const u = { ...this.land.u, uWind: this.wind, uBarn: { value: new T.Vector4() }, uTo: { value: new T.Vector4() } }, m = this._mesh('Barley\'s barn', o.pos, o.idx, { normal: [o.nor, 3], aCol: [o.col, 4] }, u, BARN_VERT, BITS_FRAG, 0, true); return { m, u };
  }
  // list: the tornados there are; barn: { x, y, z, gone (0 to 1), to: [x, z] }; storm: { x, z, k } the cloud alone (null: it goes with the first of them)
  see(list, storm, camera, dt, barn = null) {
    if (barn) { const B = this.barn ??= this._barnMesh(); B.m.visible = barn.gone < 1; B.u.uBarn.value.set(barn.x, barn.y, barn.z, barn.gone); B.u.uTo.value.set(barn.to?.[0] ?? barn.x, 0, barn.to?.[1] ?? barn.z, 0); } else if (this.barn) this.barn.m.visible = false;
    const n = list?.length ?? 0; while (this.ropes.length < n) this.ropes.push(this._rope()); this.ropes.forEach((q, i) => { const N = list?.[i], on = !!N && N.k > 0.01; q.rope.visible = q.foot.visible = on; q.bits.visible = q.doris.visible = on && N.k > 0.4; if (!on) return; q.u.uFoot.value.set(N.x, N.ground(), N.z, N.k); q.u.uHow.value.set(N.t, N.seed, N.thick, N.spinA); q.u.uLean.value.set(N.leanX, N.leanZ); });
    const s = storm ?? null, k = s?.k ?? 0, S = this.wu.uStorm.value; S.w += ((k > 0 ? k : 0) - S.w) * (s?.now ? 1 : Math.min(1, dt * 0.8)); if (s?.now) { S.x = s.x; S.y = s.z; s.now = false; } if (s && S.w < 0.02) { S.x = s.x; S.y = s.z; } if (s) { S.x += (s.x - S.x) * Math.min(1, dt * 0.5); S.y += (s.z - S.y) * Math.min(1, dt * 0.5); S.z = s.y ?? 1000; } this.wheel.visible = S.w > 0.01;
    // light going off inside it
    const B = this.wu.uBolt.value, sun = this.land.u.uSunDir.value; B.w = Math.atan2(-sun.z, -sun.x) / (Math.PI * 2); if ((this.boltT -= dt) <= 0) { this.boltT = Math.random() < 0.45 ? 0.09 + 0.12 * Math.random() : 1.5 + 4.5 * Math.random(); this.bolt = 0.5 + 0.8 * Math.random(); if (this.boltT > 1) B.x = B.w + 0.30 * (Math.random() - 0.5); this.flash?.(this.bolt); } this.bolt *= Math.exp(-dt * 9); B.y = this.bolt; B.z = this.bolt * 0.8;
  }
}
