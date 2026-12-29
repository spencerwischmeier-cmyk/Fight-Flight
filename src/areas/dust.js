// The sandstorm of the Cinnabar: a wall more than a kilometre high that one sees coming from twenty kilometres off, and brown dusk inside it, where sight opens and shuts between some 300 and 900 metres.
// Whoever flies the mission says each frame where it stands: game.scenery.dust.wall({ x, z, dx, dz, half, long, high }) (world metres; the way it lies, half its breadth and length); off() when it is over;
// `inside` (0 to 1) and `sight` (metres) are for whoever wants to know. Outside it costs one mesh of 5,000 triangles; inside, the haze that every shader has already is thickened (as for falling snow,
// World.setMurk), and some two hundred grains fly past in one draw. No pass of its own, nothing made in flight.
import { game } from '../game.js';
import { AIR_GLSL, HAZE_H, LOW, LOW_H } from '../air.js';
import { castBig } from '../moment.js';
import { HEIGHTS_GLSL, WORLD, MID } from './heights.js';
const wrap = d => d - WORLD * Math.round(d / WORLD), clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ROUND = 176, ROWS = [0, 0.04, 0.1, 0.18, 0.27, 0.37, 0.48, 0.59, 0.7, 0.8, 0.88, 0.94, 0.975, 1], PUFFS = 240, GRAINS = 230, VEILS = 24;

// Where the skin of it is: `t` round it, `row` from the ground (0) over its brow to the line along its top (1). Its ends run low; it bulges, leans over its own foot and rolls
const SKIN = /* glsl */`
uniform vec4 uAt;            // the middle (metres from the country's middle), half its breadth, half its length
uniform vec4 uLie;           // the way it lies, its height, the time
uniform sampler2D uNoise;
${HEIGHTS_GLSL}
vec2 gPaint;
float n1(vec2 p) { return textureLod(uNoise, p, 1.0).r; }
vec3 skin(float t, float row) {
  float c = cos(t), s = sin(t), f = clamp(row, 0.0, 1.0) * 1.5707963, cf = max(cos(f), 0.0), in1 = pow(cf, 0.55);
  float a = sign(c) * pow(abs(c), 0.42) * uAt.w * (0.80 + 0.20 * pow(cf, 0.4)), b = sign(s) * pow(abs(s), 0.50) * uAt.z * in1, along = a + b * 0.6, taper = 1.0 - 0.66 * smoothstep(0.45, 1.0, abs(a) / uAt.w);
  float tall = uLie.z * taper * (0.74 + 0.55 * n1(vec2(along / 5200.0 + 0.3, uLie.w * 0.004)) + 0.34 * (n1(vec2(along / 1700.0, uLie.w * 0.008 + 0.5)) - 0.4)), up = pow(sin(f), 0.80);
  float bulge = in1 * (190.0 * sin(up * 2.7) - 40.0 + 560.0 * (n1(vec2(along / 2300.0, up * 0.42 - uLie.w * 0.0065)) - 0.5) + 330.0 * (n1(vec2(along / 900.0 + 0.7, up * 1.1 - uLie.w * 0.013)) - 0.5) * (0.35 + up) + 240.0 * smoothstep(0.14, 0.0, row));
  vec2 q = vec2(a, b) + normalize(vec2(c * 0.5, s)) * bulge, p = uAt.xy + uLie.xy * q.x + vec2(-uLie.y, uLie.x) * q.y; gPaint = vec2(along, uLie.z * up + (1.0 - in1) * uAt.z * 0.8);
  return vec3(p.x, tall * up, p.y);
}
vec3 fromEye(vec3 p) { vec2 far = p.xz + ${MID}.0 - cameraPosition.xz; far -= ${WORLD}.0 * floor(far / ${WORLD}.0 + 0.5); return vec3(far.x, p.y - cameraPosition.y, far.y); }
`;
const WALL_VERT = /* glsl */`
precision highp float; precision highp int;
${SKIN}
varying vec3 vFrom, vN; varying vec2 vPaint; varying float vRow;
#ifdef PUFFS
attribute vec4 aPuff; varying vec2 vAt; varying float vSeed;
#endif
void main() {
#ifdef PUFFS
  // heads of dust standing out of the skin: each a round of its own turned to the eye, creeping up the wall and gone at its brow
  float life = fract(aPuff.w * 7.0 + uLie.w * 0.0035), row = aPuff.y * 0.35 + life * 0.62; vec3 p = skin(aPuff.x, row); vPaint = gPaint + position.xy * 300.0; float size = aPuff.z * (0.55 + 0.9 * row); p.y += max(landAt(p.xz), 0.0);
  vFrom = fromEye(p); vec3 rd = normalize(vFrom), right = normalize(vec3(-rd.z, 0.0, rd.x)), top = cross(right, rd); vN = right; vAt = position.xy; vSeed = aPuff.w; vRow = row + 0.25 * position.y; vFrom += (right * position.x * 1.25 + top * position.y) * size - rd * size * 0.35;
#else
  float t = position.x, row = position.y, d = row > 0.9 ? -0.05 : 0.05; vec3 p = skin(t, row); vPaint = gPaint; vec3 pa = skin(t + 0.028, row), pb = skin(t, row + d);
  vN = normalize(cross(pb - p, pa - p) * sign(d)); if (vN.y < 0.0) vN.y *= 0.3; vN = normalize(mix(vN, vec3(0.0, 1.0, 0.0), smoothstep(0.62, 0.92, row))); vRow = row; p.y += max(landAt(p.xz), 0.0) - 90.0 * step(row, 0.01); vFrom = fromEye(p);
#endif
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vFrom, 1.0); gl_Position.z = min(gl_Position.z, gl_Position.w * 0.999999);
}`;
const WALL_FRAG = /* glsl */`
precision highp float;
uniform sampler2D uNoise, uSkyLut; uniform vec2 uSunAz; uniform vec3 uSunDir, uSunLow, uAmbSky; uniform float uSunK, uAmbK, uHazeB, uShare; uniform vec4 uLie;
varying vec3 vFrom, vN; varying vec2 vPaint; varying float vRow;
#ifdef PUFFS
varying vec2 vAt; varying float vSeed;
#endif
${AIR_GLSL}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
void main() {
  float dist = length(vFrom), alpha = uShare; vec3 rd = vFrom / dist, N; vec2 q = vPaint + vec2(0.0, -uLie.w * 9.0); float px = max(length(fwidth(vPaint)), 1.0);
#ifdef PUFFS
  alpha *= smoothstep(60.0, 560.0, dist); float r = length(vAt), n = textureLod(uNoise, vAt * 0.31 + vSeed * 9.0, 1.0).r, m = textureLod(uNoise, vAt * 0.83 + vSeed * 5.0, 1.0).g; r += 0.62 * (n - 0.5) + 0.34 * (m - 0.5); if (r > 0.98) discard;
  vec3 top = cross(vN, rd); N = normalize(vN * vAt.x + top * (vAt.y + 0.7 * (n - 0.5)) - rd * sqrt(max(1.0 - min(r * r, 1.0), 0.02))); float h = 0.36 + 0.6 * (1.0 - r) + 0.5 * (m - 0.5), c = m;
  alpha *= smoothstep(0.96, 0.42, r) * smoothstep(0.0, 0.16, vRow) * smoothstep(1.06, 0.86, vRow) * 0.92;
#else
  // heads upon heads of dust, rolling up and over: the same noise at three sizes, dark in the seams between
  N = normalize(vN); if (dot(N, rd) > 0.15) discard; alpha *= smoothstep(0.0, 0.022, vRow) * smoothstep(12.0, 130.0, dist);
  float a = textureLod(uNoise, q / vec2(1700.0, 1250.0), log2(px * 0.09)).r, b = textureLod(uNoise, (q + 260.0 * a) / vec2(640.0, 470.0) + 0.37, log2(px * 0.25)).r, c = textureLod(uNoise, (q + 120.0 * b) / vec2(210.0, 150.0) + 0.71, log2(px * 0.8)).g; c = mix(c, 0.5 + 0.8 * (b - 0.5), 0.72 * smoothstep(2200.0, 500.0, dist));      // (from close to its finest curls would be blown up to fur)
  float h = 0.55 * (1.0 - abs(2.0 * a - 1.0) * 1.5) + 0.45 * (1.0 - abs(2.0 * b - 1.0) * 1.5) + 0.22 * (c - 0.5); N = normalize(N + vec3(0.0, 0.5 * (b - 0.5) + 0.45 * (a - 0.5) + 0.36 * (c - 0.5), 0.0) + 0.7 * vec3(uSunDir.x, 0.0, uSunDir.z) * (h - 0.45));
#endif
  // (the land under this sky has twice the sun and half the shade that a cloud of dust has: light goes through it from grain to grain, and with the land's own its folds stood out like torn card)
  float lit = 0.36 + 0.60 * smoothstep(-0.55, 1.0, dot(N, uSunDir)), foot = smoothstep(0.0, 0.75, vRow), seam = smoothstep(0.02, 0.62, h);
  vec3 dust = mix(vec3(0.30, 0.150, 0.070), vec3(0.54, 0.325, 0.170), foot * 0.75 + 0.25 * c);
  vec3 col = dust * (uSunLow * (uSunK * 0.5) * 0.3183 * lit * (0.25 + 0.75 * seam) * (0.30 + 0.70 * foot) + (uAmbSky * 1.3 + skyLow(vFrom.xz, 0.05) * 0.6) * (uAmbK * 2.1) * (0.30 + 0.40 * foot + 0.30 * seam));
  col += dust * uSunLow * (uSunK * 0.5) * 0.2 * pow(max(dot(rd, uSunDir), 0.0), 6.0) * smoothstep(0.55, 1.05, vRow);
#ifndef PUFFS
  // (where the skin turns away from the eye one looks through more and more of the dust before it: every fold ends in the brown they all hang in, and not in an edge)
  { float edge1 = 1.0 - smoothstep(0.10, 0.62, -dot(normalize(vN), rd)), brow = smoothstep(0.60, 0.92, vRow); col = mix(col, vec3(0.50, 0.295, 0.150) * (uSunLow * (uSunK * 0.5) * 0.3183 * 0.44 + (uAmbSky * 1.3 + skyLow(vFrom.xz, 0.05) * 0.6) * (uAmbK * 2.1) * 0.80) * (0.72 + 0.56 * (0.5 * b + 0.5 * c)), max(0.85 * edge1, 0.75 * brow)); }
#endif
  vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, max(vFrom.y + cameraPosition.y, 0.0)) * dist, dist); col = mix(airColor(skyLow(vFrom.xz, 0.004), uAmbSky, dist, uSunDir.y), col, left);
  // (close to, one is in it already: its folds go under in the dust that hangs before them, and no edge of the skin is seen for what it is)
  vec3 hang = vec3(0.47, 0.275, 0.140) * (uSunLow * (uSunK * 0.5) * 0.3183 * 0.42 + (uAmbSky * 1.3 + skyLow(vFrom.xz, 0.05) * 0.6) * (uAmbK * 2.1) * 0.85) * (0.80 + 0.35 * (c - 0.5) + 0.30 * foot); float near1 = smoothstep(3200.0, 420.0, dist); col = mix(col, hang, 0.80 * near1);
  col = mix(airColor(skyLow(vFrom.xz, 0.004), uAmbSky, 30000.0, uSunDir.y) * 0.9, col, 0.30 + 0.70 * smoothstep(90.0, 800.0, dist));
  gl_FragColor = vec4(col, alpha);
}`;
const GRAIN_VERT = /* glsl */`
precision highp float;
attribute vec4 aSeed; uniform vec3 uOff, uRel; uniform vec4 uGrain; varying float vA, vX, vTone;      // uGrain: how much of it there is, aspect, the time, how tall a point is
void main() {
  vec3 box = vec3(90.0, 46.0, 90.0), p = (fract(aSeed.xyz + uOff / box) - 0.5) * box; vec3 run = uRel * (0.014 + 0.010 * aSeed.w);
  vec4 a = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0), b = projectionMatrix * vec4(mat3(viewMatrix) * (p + run), 1.0);
  vX = position.x; vTone = aSeed.w; float d = length(p); vA = uGrain.x * smoothstep(5.0, 14.0, d) * smoothstep(45.0, 24.0, d);
  if (a.w < 1.0 || b.w < 1.0 || aSeed.w > uGrain.x * 1.2) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 s = (b.xy / b.w - a.xy / a.w) * vec2(uGrain.y, 1.0); s = vec2(-s.y, s.x) / max(length(s), 1e-4); vec4 q = position.y < 0.0 ? a : b; float w = max((0.05 + 0.10 * aSeed.w * aSeed.w) * projectionMatrix[1][1] / q.w, uGrain.w); q.xy += s * vec2(1.0 / uGrain.y, 1.0) * position.x * w * q.w; gl_Position = q;
}`;
const GRAIN_FRAG = /* glsl */`
precision highp float; uniform vec3 uTint; varying float vA, vX, vTone;
void main() { float dark = step(fract(vTone * 7.0), 0.5); gl_FragColor = vec4(uTint * mix(1.25 + 0.95 * vTone, 0.42, dark), vA * (0.34 + 0.34 * vTone) * mix(1.0, 0.65, dark) * (1.0 - vX * vX)); }`;

// Inside: great rags of thicker and thinner dust that come out of the brown and go by, a box of nine hundred metres round the eye that he never leaves
const VEIL_VERT = /* glsl */`
precision highp float; precision highp int;
${HEIGHTS_GLSL}
attribute vec4 aSeed; uniform vec3 uOff; uniform vec4 uGrain; uniform sampler2D uSkyLut; uniform vec2 uSunAz; varying vec2 vUv; varying vec4 vHow; varying float vOver; varying vec3 vAir;
void main() {
  vec3 box = vec3(900.0, 460.0, 900.0), p = (fract(aSeed.xyz + uOff / box) - 0.5) * box; float d = length(p), size = 110.0 + 150.0 * aSeed.w; vec3 rd = p / d, right = normalize(vec3(-rd.z, 0.0, rd.x)), top = cross(right, rd);
  vUv = position.xy; vHow = vec4(aSeed.w, uGrain.x * smoothstep(50.0, 210.0, d) * smoothstep(450.0, 310.0, d), aSeed.x + aSeed.z, p.y / 230.0); p += (right * position.x * 1.7 + top * position.y) * size; if (vHow.y < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  { float u = acos(clamp(dot(p.xz / max(length(p.xz), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; vAir = textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, 0.0579), 0.0).rgb; }      // (the colour of the brown there, as the air has it: air.js)
  { vec2 on = p.xz + cameraPosition.xz - ${MID}.0; on -= ${WORLD}.0 * floor(on / ${WORLD}.0 + 0.5); vOver = (p.y + cameraPosition.y - landAt(on)) / 70.0; }      // (gone before it meets the ground: no edge there)
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
const VEIL_FRAG = /* glsl */`
precision highp float; uniform vec4 uGrain; uniform sampler2D uNoise; varying vec2 vUv; varying vec4 vHow; varying float vOver; varying vec3 vAir;
void main() {
  float n = textureLod(uNoise, vUv * vec2(0.23, 0.17) + vHow.z * 7.0 + vec2(uGrain.z * 0.012, 0.0), 1.5).r, m = textureLod(uNoise, vUv * vec2(0.61, 0.43) + vHow.z * 3.0 + vec2(uGrain.z * 0.03, 0.0), 1.0).g, r = length(vUv) + 0.9 * (n - 0.5) + 0.4 * (m - 0.5), a = smoothstep(0.95, 0.15, r) * smoothstep(1.0, 0.8, abs(vUv.x)) * smoothstep(1.0, 0.8, abs(vUv.y)) * vHow.y * smoothstep(0.05, 1.0, vOver); if (a < 0.01) discard;
  gl_FragColor = vec4(vAir * (0.50 + 0.62 * vHow.x + 0.45 * (m - 0.35) + 0.24 * vHow.w), a * 0.58);
}`;

export class Dust {
  constructor(kit, uBlown) {
    const T = kit.THREE, U = kit.uniforms, L = kit.land.u; this.kit = kit; this.uBlown = uBlown; this.want = null; this.share = 0; this.since = 0; this.inside = 0; this.sight = 99999; this.k = 0;
    const alpha = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
    const uniforms = this.u = { uAt: { value: new T.Vector4() }, uLie: { value: new T.Vector4(1, 0, 1300, 0) }, uShare: { value: 0 }, uNoise: U.uNoise, uSkyLut: U.uSkyLut, uSunAz: U.uSunAz, uSunDir: U.uSunDir, uSunLow: U.uSunLow, uAmbSky: U.uAmbSky, uSunK: U.uSunK, uAmbK: U.uAmbK, uHazeB: U.uHazeB, uHeights: L.uHeights, uFar: L.uFar, uGrid: L.uGrid };
    const hang = (g, m, name, order) => { const o = new T.Mesh(g, m); o.name = name; o.frustumCulled = false; o.renderOrder = order; o.visible = false; kit.group.add(o); return o; };
    // the wall: a skin of so many columns round and rows up and over
    { const at = [], idx = [], g = new T.BufferGeometry(); for (const r of ROWS) for (let i = 0; i <= ROUND; i++) { const u = i / ROUND * 4 - 1, side = u < 1 ? 1 : -1, e = Math.sin((side > 0 ? u : 2 - u) * Math.PI / 2); at.push(i === ROUND ? -Math.PI : side * Math.acos(Math.sign(e) * Math.pow(Math.abs(e), 1 / 0.42)), r, 0); }      // (evenly along it, closer at the ends where it turns)
      for (let j = 0; j + 1 < ROWS.length; j++) for (let i = 0; i < ROUND; i++) { const a = j * (ROUND + 1) + i, b = a + ROUND + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3)); g.setIndex(idx); this.wallMesh = hang(g, new T.ShaderMaterial({ ...alpha, depthWrite: true, side: T.DoubleSide, vertexShader: WALL_VERT, fragmentShader: WALL_FRAG, uniforms }), 'the wall of dust', 58); }
    // the heads that stand out of it and tear its edge: along its two long sides mostly
    { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); const s = new Float32Array(PUFFS * 4), d = k => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v); };
      for (let i = 0; i < PUFFS; i++) { const x = (i + d(i)) / PUFFS * 4 - 1, side = x < 1 ? 1 : -1, e = Math.max(-0.97, Math.min(0.97, side > 0 ? x : x - 2)), c = Math.sign(e) * Math.pow(Math.abs(e), 1 / 0.42); s[i * 4] = side * Math.acos(c); s[i * 4 + 1] = d(i + 500); s[i * 4 + 2] = 250 + 330 * d(i + 900); s[i * 4 + 3] = d(i + 1300); }
      g.setAttribute('aPuff', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = PUFFS; this.puffs = hang(g, new T.ShaderMaterial({ ...alpha, side: T.DoubleSide, defines: { PUFFS: 1 }, vertexShader: WALL_VERT, fragmentShader: WALL_FRAG, uniforms }), 'heads of dust', 59); }
    { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); const s = new Float32Array(GRAINS * 4); let n = 9; for (let i = 0; i < s.length; i++) { n = Math.imul(n ^ (n >>> 15), 2246822519) + 0x6D2B79F5 | 0; s[i] = ((n ^ (n >>> 13)) >>> 0) / 4294967296; } g.setAttribute('aSeed', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = GRAINS;
      const m = this.grains = new T.Mesh(g, new T.ShaderMaterial({ ...alpha, side: T.DoubleSide, vertexShader: GRAIN_VERT, fragmentShader: GRAIN_FRAG, uniforms: this.g = { uOff: { value: new T.Vector3() }, uRel: { value: new T.Vector3() }, uGrain: { value: new T.Vector4(0, 2, 0, 0.0018) }, uTint: { value: new T.Vector3(0.5, 0.34, 0.2) } } })); m.name = 'grains'; m.frustumCulled = false; m.renderOrder = 61; m.visible = false; kit.group.add(m); }
    { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); const s = new Float32Array(VEILS * 4); for (let i = 0; i < VEILS; i++) { s[i * 4] = i * 0.618 % 1; s[i * 4 + 1] = i * 0.414 % 1; s[i * 4 + 2] = i * 0.732 % 1; s[i * 4 + 3] = i * 0.236 % 1; } g.setAttribute('aSeed', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = VEILS;
      this.veils = hang(g, new T.ShaderMaterial({ ...alpha, side: T.DoubleSide, vertexShader: VEIL_VERT, fragmentShader: VEIL_FRAG, uniforms: { ...this.g, uNoise: U.uNoise, uSkyLut: U.uSkyLut, uSunAz: U.uSunAz, uHeights: L.uHeights, uFar: L.uFar, uGrid: L.uGrid } }), 'rags of dust', 60); }
    this.was = new T.Vector3(); this.rel = new T.Vector3(); this.off1 = new T.Vector3(); this.at = { x: 0, z: 0, dx: 1, dz: 0, half: 1500, long: 9000, high: 1300 };
    kit.each((camera, time, dt) => this._frame(camera, time, dt)); kit.later(() => this._clear());
  }
  // where it stands, said each frame
  wall(o) { const a = this.at; const t = game.time ?? 0; if (!this.want || t < this.since) this.since = t < 5 ? t - 9 : t; this.want = a;      // (it stands there already as a flight begins; later it takes two seconds to rise)
    a.x = o.x; a.z = o.z; const l = Math.hypot(o.dx, o.dz) || 1; a.dx = o.dx / l; a.dz = o.dz / l; a.half = o.half ?? 1500; a.long = o.long ?? 9000; a.high = o.high ?? 1300; this.said = 0; }
  off() { this.want = null; }
  // how deep in it a place is, in metres (under 0: outside), as long as it stands
  deep(x, y, z) { const a = this.at, px = wrap(x - a.x), pz = wrap(z - a.z), u = px * a.dx + pz * a.dz, v = pz * a.dx - px * a.dz; return Math.min(a.half - Math.abs(v), a.long - Math.abs(u), (a.high * 0.98 - (y - Math.max(0, this.kit.heightAt(wrap(x - MID), wrap(z - MID))))) * 1.4); }
  _frame(camera, time, dt) {
    const c = camera.position, w = this.kit.lend.world, on = !!this.want; this.share = on ? clamp(((game.time ?? 0) - this.since) / 2, 0, 1) : Math.hypot(c.x - this.was.x, c.z - this.was.z) > 900 ? 0 : clamp(this.share - dt / 4, 0, 1);      // (it dies down in four seconds, but not over the first seconds of the next flight, somewhere else)
    if (on && this.said++ > 200) this.want = null;      // (nobody has said a word for three seconds: the mission is over)
    if (this.share <= 0) { if (this.k || this.shades) this._clear(); this.wallMesh.visible = this.puffs.visible = false; return; }
    const a = this.at, U = this.u, deep = this.deep(c.x, c.y, c.z); U.uAt.value.set(wrap(a.x - MID), wrap(a.z - MID), Math.max(a.half - 430, a.half * 0.5), a.long - 300); U.uLie.value.set(a.dx, a.dz, a.high, time % 4000); U.uShare.value = this.share * (1 - smooth(0.30, 0.88, this.inside));
    // sight: long breaths and short gusts, by time and by place
    const p = time * 0.21 + (c.x + c.z * 0.7) / 1900, q = time * 0.53 - (c.x * 0.6 - c.z) / 760, open = clamp(0.5 + 0.34 * Math.sin(p) + 0.26 * Math.sin(q) * Math.sin(p * 0.37 + 1), 0, 1);
    const jump = Math.hypot(c.x - this.was.x, c.z - this.was.z) > 900 || dt <= 0, to = smooth(-330, 70, deep) * this.share; this.inside += (to - this.inside) * (jump ? 1 : Math.min(1, dt * 4)); if (this.inside < 0.002) this.inside = 0;
    this.sight = 420 + 950 * Math.pow(open, 1.6) + 5200 * Math.pow(1 - this.inside, 3);
    // (the haze lies thicker the lower the land is: how much of it is between the eye and the ground here, as air.js reckons it, or what is called sight would be half of it by the shore)
    const lo = Math.max(0, this.kit.heightAt(wrap(c.x - MID), wrap(c.z - MID))), dh = Math.max(1, c.y - lo), share = (HAZE_H * (Math.exp(-lo / HAZE_H) - Math.exp(-c.y / HAZE_H)) + LOW * LOW_H * (Math.exp(-lo / LOW_H) - Math.exp(-c.y / LOW_H))) / dh, k = this.inside * 3.0 / this.sight / 1.5e-3 / clamp(share, 0.35, 2.6);
    // the shadow it throws goes over the ground before it: a wall as high as that takes the sun from two kilometres of land
    { this.shades = true; const B = this.big ??= { round: true }; B.x = a.x; B.y = Math.max(0, this.kit.heightAt(wrap(a.x - MID), wrap(a.z - MID))) + a.high * 0.30; B.z = a.z; B.dx = a.dx; B.dz = a.dz; B.long = a.long * 0.96; B.wide = a.half * 0.86; B.high = a.high * 0.74; B.k = 0.70 * this.share; castBig(B); }
    // (Storm says each frame how thick falling snow is, and says none here: `sand` is what lies over that)
    this.k = k; w.sand = k; w.setMurk?.(w.murk ?? 0, 0); this._dim(1 - 0.56 * this.inside * smooth(0, 900, deep + 250));
    w.thinClouds?.(1 - 0.985 * smooth(0.25, 0.9, this.inside)); this.wallMesh.visible = this.puffs.visible = this.inside < 0.985; if (this.uBlown) this.uBlown.value = Math.max(0.0, this.inside);
    // the grains: carried by a gale along the wall, met by who flies at three hundred metres a second
    const G = this.g; this.grains.visible = this.veils.visible = this.inside > 0.04; if (this.grains.visible) {
      const wx = a.dx * 24 + a.dz * 9, wz = a.dz * 24 - a.dx * 9; if (dt > 0 && !jump) { this.rel.set(wx - (c.x - this.was.x) / dt, 1.5 - (c.y - this.was.y) / dt, wz - (c.z - this.was.z) / dt); G.uRel.value.lerp(this.rel, Math.min(1, dt * 8)); } const o = this.off1; o.x = (o.x + wx * dt) % 9000; o.y = (o.y + 1.5 * dt) % 9200; o.z = (o.z + wz * dt) % 9000;
      G.uOff.value.set((o.x - (c.x % 9000)) % 9000, (o.y - (c.y % 9200)) % 9200, (o.z - (c.z % 9000)) % 9000); G.uGrain.value.set(this.inside, camera.aspect, time % 4000, 0.0017); const h = w.atmo?.ambHorizon; if (h) G.uTint.value.set(h[0] * 1.15, h[1] * 1.12, h[2] * 1.1); }
    this.was.copy(c);
  }
  _dim(k) { const p = game.post; if (!p) return; p.dim = k; const l = p.grade?.light, v = p.final?.u?.uLight?.value, q = Math.min(1, 2 * (1 - k)); if (l && v) v.set(l[0] * (1 + 0.05 * q), l[1] * (1 - 0.07 * q), l[2] * (1 - 0.17 * q)); }       // (the eye in the brown dusk: post.js, sunAt)
  _clear() { if (this.shades) { this.shades = false; castBig(null); } const w = this.kit.lend.world; this.k = this.inside = 0; this.sight = 99999; if (w) { w.sand = 0; w.thinClouds?.(1); this._dim(1); w.setMurk?.(0, 0); } if (this.uBlown) this.uBlown.value = 0; this.grains.visible = this.veils.visible = this.wallMesh.visible = this.puffs.visible = false; }
}
export const SHADERS = [['the wall of dust', WALL_VERT, WALL_FRAG], ['heads of dust', WALL_VERT, WALL_FRAG, ['PUFFS']], ['grains', GRAIN_VERT, GRAIN_FRAG], ['rags of dust', VEIL_VERT, VEIL_FRAG]];      // (for tools/desertglsl.node.mjs)
