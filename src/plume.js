// The afterburner's plume: one mesh a pipe (or one instanced mesh for many), one shader, no pass of its own.
//
// It is not a painted cone. Behind every pixel the shader walks a few steps through the hot gas itself, in the
// pipe's own coordinates (across: 1 is the pipe's lip; along: the same unit, 0 at the mouth, minus is inside the
// pipe). That is why it looks right from the side, from three quarters and straight down its axis, which is where
// the player's camera sits. What is in the gas:
//   the shock cells   a jet leaving a pipe faster than sound bounces between its own edges: a chain of bright
//                     diamonds, the first the brightest, further apart the harder and the higher the engine burns
//   the core          blue-white, thinning as it goes
//   the sheath        violet at the mouth, orange as it mixes with the air, torn to rags at the tail by a noise
//                     that runs aft with the gas (that is the flicker: the brightness itself never wobbles)
// The gas also hides a little of what is behind it (premultiplied blending), so it has body against a bright sky.
//
// A `Burner` holds what one engine's fire is doing: it catches with a flash, reaches out over a third of a second
// with a ball of fire at its head, and dies back the same way; the metal behind it glows and cools slowly.
//
// For anyone who wants plumes on other aircraft: `buildPlume` at the bottom.
import * as THREE from 'three';

// What kind of engine it is, by the aircraft's age (`era` in the aircraft table) and how wide the pipe is.
//   len      length in full burner at sea level, in pipe radii      cell    distance between diamonds, in pipe radii
//   dia      how bright the diamonds are                            orange  how soon the violet turns orange (0 to 1)
//   soot     how much smoke it makes                                gas     how thick and bright the sheath is
export const ENGINES = {
  big:     { len: 14.0, cell: 2.35, dia: 1.0,  orange: 0.42, soot: 0.0,  gas: 1.0 },
  small:   { len: 13.5, cell: 1.75, dia: 1.15, orange: 0.24, soot: 0.0,  gas: 0.85 },
  classic: { len: 18.0, cell: 2.6,  dia: 0.8,  orange: 0.66, soot: 0.12, gas: 1.15 },
  early:   { len: 20.0, cell: 2.1,  dia: 0.28, orange: 1.0,  soot: 0.75, gas: 1.2 },
};
export const engineOf = (era, pipes = 2) => (era === 'early' ? 'early' : era === 'classic' ? 'classic' : pipes === 1 ? 'small' : 'big');

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ---------------------------------------------------------------- one engine's fire
export const LIGHT = 0.5, OUT = 0.38;              // the engine power at which the burner catches, and at which it goes out
const REACH = 0.34, DIE = 0.3;                     // seconds for the plume to reach out, and to fall back
export class Burner {
  constructor() { this.fresh = true; this.lit = false; this.reach = 0; this.flash = 0; this.puff = 0; this.power = 0; this.heat = 0; this.length = 0; this.thin = 0; this.dry = 0; }
  // `thrust` 0 (cruise) to 1 (full); `height` metres; `mach`. The first call, and any gap over a quarter of a
  // second (a staged picture, a cut), goes straight to how the fire would be by then.
  update(dt, thrust, height = 0, mach = 0.8) {
    thrust = clamp(thrust);
    const jump = this.fresh || dt > 0.25, was = this.lit;
    this.fresh = false;
    this.lit = thrust > (this.lit ? OUT : LIGHT);
    const full = this.lit ? 0.55 + 0.45 * clamp((thrust - OUT) / (1 - OUT)) : 0;
    this.dry = thrust; this.thin = clamp(height / 12000);
    const long = (0.55 + 0.45 * full) * (1 + 0.45 * this.thin) * (1 + 0.14 * clamp(mach - 0.6, 0, 1.4));
    if (jump) { this.reach = this.lit ? 1 : 0; this.flash = this.puff = 0; this.power = full; this.heat = this.lit ? 1 : 0; this.length = long; return this; }
    if (this.lit && !was) { this.flash = 1; this.puff = 1; }
    if (!this.lit && was) this.puff = Math.max(this.puff, 0.45);
    this.reach = clamp(this.reach + dt * (this.lit ? 1 / REACH : -1 / DIE));
    this.flash = Math.max(0, this.flash - dt / 0.24);
    this.puff = Math.max(0, this.puff - dt / (this.lit ? 0.46 : 0.34));
    this.power += (full - this.power) * (1 - Math.exp(-dt * (full > this.power ? 11 : 6)));
    // the metal: hot in a moment, cool in seconds
    this.heat += ((this.lit ? 1 : 0) - this.heat) * (1 - Math.exp(-dt * (this.lit ? 4.5 : 0.75)));
    this.length += (long - this.length) * (1 - Math.exp(-dt * 6));
    return this;
  }
}

// ---------------------------------------------------------------- the noise the gas is torn by
// 64 x 64, tiling, with smaller copies: red is broad billows, green finer rags. 22 KB on the card.
let noiseTex = null;
function plumeNoise() {
  if (noiseTex) return noiseTex;
  const N = 64, data = new Uint8Array(N * N * 4);
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const value = (u, v, p, s) => {
    const x = u * p, y = v * p, x0 = Math.floor(x), y0 = Math.floor(y), a = x - x0, b = y - y0, k = a * a * (3 - 2 * a), l = b * b * (3 - 2 * b), h = (i, j) => hash((x0 + i) % p, (y0 + j) % p, s);
    return (h(0, 0) * (1 - k) + h(1, 0) * k) * (1 - l) + (h(0, 1) * (1 - k) + h(1, 1) * k) * l;
  };
  const sum = (u, v, p, s) => clamp(((value(u, v, p, s) * 0.55 + value(u, v, p * 2, s + 1) * 0.29 + value(u, v, p * 4, s + 2) * 0.16) - 0.5) * 1.7 + 0.5);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    data[i] = 255 * sum(x / N, y / N, 4, 7); data[i + 1] = 255 * sum(x / N, y / N, 8, 31); data[i + 2] = 0; data[i + 3] = 255;
  }
  noiseTex = new THREE.DataTexture(data, N, N);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true;
  return noiseTex;
}

// ---------------------------------------------------------------- the shape that holds the gas
// A closed tube just wide enough, 16 sides. `position.z` is -1 at the deep end inside the pipe, 0 at the mouth and
// 1 at the tail; the shader stretches it. `aGlow` marks four more corners: a soft card for the light the fire
// throws on cloud round the aircraft (folded away to nothing in clear air).
const RINGS = [[-1, 0.8], [-0.02, 0.96], [0.015, 1.3], [0.12, 1.62], [0.5, 1.75], [0.85, 1.75], [1, 1.5]], SIDES = 16;
let shape = null, shapeGlow = null;
function plumeGeometry(glow) {
  if (glow ? shapeGlow : shape) return glow ? shapeGlow : shape;
  const pos = [], mark = [], idx = [];
  for (const [z, r] of RINGS) for (let i = 0; i < SIDES; i++) { const a = i / SIDES * Math.PI * 2; pos.push(Math.cos(a) * r, Math.sin(a) * r, z); mark.push(0); }
  for (let k = 0; k < RINGS.length - 1; k++) for (let i = 0; i < SIDES; i++) {
    const a = k * SIDES + i, b = k * SIDES + (i + 1) % SIDES, c = a + SIDES, d = b + SIDES;
    idx.push(a, b, c, b, d, c);
  }
  const end = (RINGS.length - 1) * SIDES, tip = pos.length / 3; pos.push(0, 0, 1); mark.push(0);
  for (let i = 0; i < SIDES; i++) idx.push(tip, end + i, end + (i + 1) % SIDES);
  if (glow) {
    const q = pos.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x, y, 0); mark.push(1); }
    idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aGlow', new THREE.Float32BufferAttribute(mark, 1));
  g.setIndex(idx);
  if (glow) shapeGlow = g; else shape = g;
  return g;
}

const VERT = /* glsl */`
attribute float aGlow;
#ifdef MANY
  attribute vec4 aFire;      // power, reach, flash, seed
  attribute vec2 aSize;      // length, distance between diamonds
  attribute vec2 aBend;
#else
  uniform vec4 uFire; uniform vec2 uSize, uBend;
  #define aFire uFire
  #define aSize uSize
  #define aBend uBend
#endif
uniform float uDeep;
uniform sampler2D uProbe;    // green: how thick the cloud is where the camera is (jet.js works it out each frame)
varying vec3 vP, vD; varying float vGlow;
flat varying vec4 vFire; flat varying vec4 vRun;
void main() {
  vFire = aFire; vRun = vec4(aSize, aBend); vGlow = -1.0; vD = vec3(0.0);
  mat4 place = modelMatrix;
  #ifdef USE_INSTANCING
    place = modelMatrix * instanceMatrix;
  #endif
  if (aGlow > 0.5) {
    float cloud = texture2D(uProbe, vec2(0.5)).g;
    vGlow = min(1.0, cloud * 1.6) * aFire.x * aFire.y; vP = position;
    vec4 c = viewMatrix * place * vec4(0.0, 0.0, 2.5, 1.0);
    c.xy += position.xy * (vGlow > 0.01 ? 7.5 : 0.0);
    gl_Position = projectionMatrix * c;
    return;
  }
  vec3 p = position;
  p.z = p.z < 0.0 ? p.z * uDeep : p.z * aSize.x;
  vP = p;                                                 // where this is in the gas, before the bend
  float s = max(p.z, 0.0); p.xy += aBend * s * s;
  vec3 eye = (inverse(place) * vec4(cameraPosition, 1.0)).xyz;
  vD = p - eye;
  gl_Position = projectionMatrix * viewMatrix * place * vec4(p, 1.0);
}`;

const FRAG = /* glsl */`
uniform sampler2D uNoise;
uniform float uTime, uDeep, uGain, uPuff, uDry, uSteps, uNoon;          // (uNoon: 1 in full day, 0 at night)
uniform vec4 uKind;          // how bright the diamonds, how soon it turns orange, smoke, how thick the sheath
uniform vec3 uAir;           // the light in the air, for the smoke
varying vec3 vP, vD; varying float vGlow;
flat varying vec4 vFire; flat varying vec4 vRun;
const vec3 HOT = vec3(0.66, 0.82, 1.0), VIOLET = vec3(0.40, 0.26, 1.10), BLUE = vec3(0.10, 0.30, 1.25), ORANGE = vec3(1.25, 0.30, 0.035), GOLD = vec3(1.2, 0.60, 0.16);
// (smoothstep, but also defined when it runs downhill)
float slope(float a, float b, float x) { x = clamp((x - a) / (b - a), 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
// By day the soot's glow is lost against the sky: orange laid over blue came out as a pink sausage. What is left (round 26: more of it, he had called it bland, and four fifths of it were left out by day) is what a
// real one shows at noon: a clear blue-violet cone one sees the sea through, and the chain of knots in it, near white. The rest is the shaking of the air (jet.js, uHeat). By night all of it shows, and further back.
const vec3 PALE = vec3(0.62, 0.74, 1.0);
// the hot parts turn gold as they cool, then orange
vec3 aged(vec3 hot, float x) { return mix(mix(hot, GOLD, min(1.0, slope(0.10, 0.5, x) + uKind.y * uKind.y)), ORANGE, slope(0.35, 0.85, x)); }
// One chain of diamonds: how bright at z along the pipe and r off its middle line. Sharp at first, longer and softer
// as they go; the noise makes them tremble.
float diamonds(float z, float r, float x, float cell, vec2 n, out float wave) {
  float c = fract(z / cell + n.x * 0.14); wave = abs(c - 0.5) * 2.0;      // 0 at a diamond, 1 between two
  float q = r / (0.33 + 0.10 * x);          // (soft lenses of light: with straight edges they were cut glass)
  float k = q * 1.05 + wave * (1.9 - 0.9 * x);      // (round 26: half lens, half lozenge: pointed fore and aft, so a chain of them is a chain of knots and not a string of round lamps)
  return exp(-0.5 * (q * q * 1.3 + wave * wave * (5.0 - 3.0 * x) + 1.25 * k * k)) * (1.0 - 0.45 * x) * step(0.0, z) * (1.0 + n.y * 0.9);
}
vec2 torn(vec2 q, float w, float seed) {
  return vec2(texture2D(uNoise, vec2(q.x * 0.13 + w * 0.031 + seed, q.y * 0.13 + w * 0.019)).r,
              texture2D(uNoise, vec2(q.x * 0.21 - w * 0.047, q.y * 0.21 + w * 0.041 + seed)).g) - 0.5;
}
void main() {
  if (vGlow >= 0.0) {        // the light on cloud: warm, very soft
    float d = max(0.0, 1.0 - dot(vP.xy, vP.xy));
    gl_FragColor = vec4(mix(ORANGE, HOT, 0.25 * d) * d * d * vGlow * 0.16 * uGain, 0.0);
    return;
  }
  float power = vFire.x, reach = vFire.y, flash = vFire.z, seed = vFire.w, len = vRun.x, cell = vRun.y;
  vec2 bend = vRun.zw;
  vec3 d = normalize(vD), p = vP;
  // the line of sight in the straightened gas: exact in the bend at every step, near enough for where it leaves
  float s0 = max(p.z, 0.0);
  vec2 across = d.xy - 2.0 * bend * s0 * d.z;
  float a = dot(across, across), b = dot(p.xy, across), c = min(dot(p.xy, p.xy) - 3.0625, 0.0);
  float far = (sqrt(b * b - a * c) - b) / max(a, 1e-5);
  far = min(far, d.z > 0.0 ? (len - p.z) / max(d.z, 1e-4) : (p.z + uDeep) / max(-d.z, 1e-4));
  float dt = far / uSteps, t = dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + seed);
  // the steps are too long to find a diamond when the plume is seen from well behind it. From anywhere but straight
  // down the axis they are taken instead where the line of sight passes closest to the middle line, once, exactly;
  // straight down it (lengthwise near 1) their average is spread along the steps.
  float slant = sqrt(a), lengthwise = slope(0.17, 0.06, slant);
  float head = reach * len * 1.08;                        // how far the fire has got
  vec3 glowing = mix(ORANGE, vec3(0.62, 0.40, 0.50), uNoon * 0.85); float sheath = 1.0 + 0.10 * uNoon, rings = 1.0 - 0.15 * uNoon, thread = 1.0 - 0.25 * uNoon;
  float soot = uKind.z, run = uTime * 34.0 + seed * 17.0;
  vec3 light = vec3(0.0); float clear = 1.0;
  for (int i = 0; i < int(uSteps); i++) {
    float z = p.z + d.z * t, s = max(z, 0.0);
    vec2 q = p.xy + d.xy * t - bend * (s * s - s0 * s0);
    t += dt;
    float x = s / len, r = length(q);
    // the gas is thrown aft: the pattern that tears it moves with it, broad billows slower than the fine rags
    float w = z - run;
    vec2 n = torn(q, w, seed);
    float wave = abs(fract(z / cell + n.x * 0.14) - 0.5) * 2.0;      // 0 at a diamond, 1 between two
    // the edge: swells between the shocks, spreads and then draws in toward the tail, torn more and more as it goes
    float edge = (0.98 + 0.55 * x - 0.75 * x * x) * (1.0 + 0.07 * (wave - 0.5) * (1.0 - x)) * (z < 0.0 ? 0.86 : 1.0);
    float rr = r / edge + (n.x * 0.9 + n.y * 0.7) * (0.10 + 1.25 * x);
    float body = slope(1.12, 0.25, rr) * (1.0 - slope(0.62, 1.0, x + n.y * 0.35));
    float within = z < 0.0 ? mix(0.30, 0.75, uNoon) : 1.0; body *= within;      // (round 27: inside the pipe the gas is thin and clear, one sees the rings and the hot plates through it; the violet begins at the lip)
    body *= slope(x * 1.25 - 0.62, x * 1.25 - 0.12, n.x + 0.5 + 0.25 * (1.0 - rr));                  // the ragged tail
    float on = slope(head + 0.2, head - 1.6, z + n.x * 1.5);                                         // the plume reaching out
    body *= mix(1.0, 0.15 + 1.75 * (n.y + 0.5), 0.35 + 0.65 * slope(0.0, 0.6, x));                        // streaks in it, stronger as it goes
    float fade = exp(-(1.75 + 2.2 * uNoon) * x) * on;
    float core = (0.22 * within * exp(-r * r / 0.30) * exp(-9.0 * x) + 0.55 * thread * exp(-r * r / 0.05) * exp(-(3.0 + 3.0 * uNoon) * x)) * on;   // hot gas filling the mouth, and a thin thread on down the middle
    float diamond = lengthwise * 0.30 * slope(0.75, 0.0, r) * exp(-0.52 * z / cell) * step(0.0, z) * on;
    float warm = slope(0.12, 1.0, (x * 1.9 + 0.16 * rr) * (0.55 + 1.1 * uKind.y) + uKind.y * 0.5 - 0.12);
    float bz = (z - head * 0.80 + n.x * 2.0) / 1.7;
    float ball = uPuff * exp(-bz * bz) * slope(1.45, 0.1, r + abs(n.x) * 2.2 + n.y * 0.8);
    vec3 old = mix(aged(HOT, x), PALE, uNoon * 0.85); if (z < 0.0) old = mix(old, vec3(1.15, 0.56, 0.22), 0.75 - 0.35 * uNoon);
    vec3 glow = mix(mix(BLUE, mix(VIOLET, vec3(0.34, 0.36, 1.15), uNoon), slope(0.0, 0.22, x)) * (0.34 + 0.36 * exp(-0.4 * s)), glowing, warm) * body * fade * (sheath * uKind.w)
      + old * core * 2.4
      + old * diamond * uKind.x * 6.5 * rings
      + mix(ORANGE, GOLD, 0.45 + n.y) * 1.5 * ball
      + vec3(1.0, 0.86, 0.72) * flash * 5.0 * exp(-0.35 * s) * exp(-r * r * 1.1);
    float smoke = soot * slope(0.35, 0.8, x) * slope(1.2, 0.3, rr) * (0.4 + n.x + n.y) * on * (1.0 - slope(0.86, 1.0, x));
    float thick = (0.16 * body * fade + 0.4 * core + 0.15 * ball) + max(smoke, 0.0) * 0.5;
    float keep = exp(-thick * dt * 0.62);
    // no burner: the hot breath of the engine, dull orange in the pipe and gone a pipe's width behind it
    glow = glow * power + ORANGE * uDry * (0.5 + n.y) * slope(1.0, 0.15, r) * exp(-0.75 * s);
    light += clear * (glow * uGain * dt + uAir * (1.0 - keep) * step(0.001, smoke) * 0.35);
    clear *= keep;
  }
  if (lengthwise < 1.0 && power > 0.01) {
    float tc = -b / max(a, 1e-5), z = p.z + d.z * tc, x = clamp(z / len, 0.0, 1.0), wave;
    float r = length(p.xy + across * tc);
    vec2 n = torn(p.xy + across * tc, z - run, seed);
    float shine = diamonds(z, r, x, cell, n, wave) * exp(-(0.50 + 0.10 * uNoon) * z / cell) * slope(head + 0.2, head - 1.6, z) * slope(len, len * 0.8, z);
    light += mix(aged(HOT, x), PALE, uNoon * 0.85) * shine * rings * (1.0 - lengthwise) * uKind.x * 2.3 * min(1.0 / slant, 2.6) * mix(clear, 1.0, 0.6) * power * uGain;
  }
  // (never less than nothing, never a runaway: one bad pixel would spread through the whole glow)
  gl_FragColor = vec4(clamp(light, 0.0, 80.0), (1.0 - clear) * min(1.0, power * 1.4));
}`;

// ---------------------------------------------------------------- the material and the meshes
function plumeMaterial({ kind = 'big', many = false, steps = 10, deep = 2.6, probe = null } = {}) {
  const K = ENGINES[kind] ?? ENGINES.big;
  return new THREE.ShaderMaterial({
    defines: many ? { MANY: '' } : {},
    uniforms: {
      uNoise: { value: plumeNoise() }, uProbe: probe ?? { value: null }, uTime: { value: 0 }, uDeep: { value: deep }, uGain: { value: 1 }, uPuff: { value: 0 }, uDry: { value: 0 }, uSteps: { value: steps }, uNoon: { value: 0.35 },
      uKind: { value: new THREE.Vector4(K.dia, K.orange, K.soot, K.gas) }, uAir: { value: new THREE.Vector3(0.3, 0.3, 0.32) },
      uFire: { value: new THREE.Vector4(1, 1, 0, 0) }, uSize: { value: new THREE.Vector2(K.len, K.cell) }, uBend: { value: new THREE.Vector2() },
    },
    vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    // light added, and a little of what is behind taken away; the picture's own alpha is left as it was
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}

// One pipe's plume, for the player's jet: put it at the pipe's mouth with +Z aft and scale it to the pipe's radius.
export function makePlume(opts = {}) {
  const m = new THREE.Mesh(plumeGeometry(true), plumeMaterial(opts));
  m.frustumCulled = false; m.name = 'flame';
  m.userData.kind = ENGINES[opts.kind] ?? ENGINES.big;
  return m;
}
// Another aircraft's engines on the same mesh. `deep` is how far inside the pipe the fire starts, in pipe radii.
export function dressPlume(m, kind, deep = 2.6) {
  const K = m.userData.kind = ENGINES[kind] ?? ENGINES.big, u = m.material.uniforms;
  u.uKind.value.set(K.dia, K.orange, K.soot, K.gas); u.uDeep.value = deep;
}
// How it looks this frame, from a Burner. `bend` (a Vector2) is how far the gas is left behind in a turn.
export function setPlume(m, fire, time, bend, seed = 0) {
  const u = m.material.uniforms, K = m.userData.kind;
  u.uTime.value = time;
  u.uFire.value.set(fire.power, fire.reach, fire.flash * fire.flash, seed);
  const lit = fire.reach > 0 || fire.power > 0.01;
  u.uDry.value = lit ? 0 : 0.03 + 0.06 * fire.dry;
  u.uSize.value.set(lit ? K.len * fire.length * (1.24 - 0.34 * u.uNoon.value) : 3.2,          // (longer in the dark: the eye sees further down it)
    K.cell * (0.72 + 0.28 * fire.power) * (1 + 0.55 * fire.thin));
  u.uPuff.value = fire.puff * Math.min(1, fire.reach * 4);
  if (bend) u.uBend.value.copy(bend);
}

// Plumes for a whole flight of aircraft in ONE draw call (enemies and friends).
//   const P = buildPlume({ kind: 'classic', count: 24 });  scene.add(P.mesh);
//   every frame:  P.begin(time, gain);                      (gain 1; about 0.6 at noon: there is little of a flame to see against a bright sky)
//                 P.add(matrix, { power, reach, flash, length, seed });      once a burning pipe
//                 P.end();
// `matrix` is a Matrix4 that stands at the pipe's mouth with +Z pointing AFT, scaled by the pipe's radius in metres on
// all three axes. Only `power` (0 to 1) is needed; `length` multiplies the kind's own. 6 steps a pixel, not 10.
// A `Burner` of your own (one an aircraft) gives power, reach, flash and length if you want them to light and die.
export function buildPlume({ kind = 'classic', count = 24, steps = 6 } = {}) {
  const K = ENGINES[kind] ?? ENGINES.classic, base = plumeGeometry(false), g = new THREE.InstancedBufferGeometry();
  g.setIndex(base.index); g.setAttribute('position', base.attributes.position); g.setAttribute('aGlow', base.attributes.aGlow);
  const inst = n => { const at = new THREE.InstancedBufferAttribute(new Float32Array(count * n), n); at.setUsage(THREE.DynamicDrawUsage); return at; };
  const fire = inst(4), size = inst(2), bend = inst(2);
  g.setAttribute('aFire', fire); g.setAttribute('aSize', size); g.setAttribute('aBend', bend);
  const mat = plumeMaterial({ kind, many: true, steps, deep: 1.2 }), mesh = new THREE.InstancedMesh(g, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.name = 'plumes';
  return {
    mesh,
    begin(time, gain = 1) { mesh.count = 0; mat.uniforms.uTime.value = time; mat.uniforms.uGain.value = gain; mat.uniforms.uNoon.value = clamp((1 - gain) * 2.5); },
    add(matrix, f) {
      const i = mesh.count;
      if (i >= count || !(f.power > 0.01)) return false;
      mesh.count++;
      mesh.setMatrixAt(i, matrix);
      fire.setXYZW(i, f.power, f.reach ?? 1, f.flash ?? 0, f.seed ?? (i * 0.37) % 1);
      size.setXY(i, K.len * (f.length ?? 0.55 + 0.45 * f.power), K.cell);
      bend.setXY(i, f.bendX ?? 0, f.bendY ?? 0);
      return true;
    },
    end() { mesh.visible = mesh.count > 0; if (mesh.visible) mesh.instanceMatrix.needsUpdate = fire.needsUpdate = size.needsUpdate = bend.needsUpdate = true; },
  };
}

// For the model viewer: the four kinds of engine side by side, each behind a bit of dark pipe (`o.power`, `o.reach`,
// `o.puff`, `o.flash`, `o.bend`), and three small ones from the instanced version.
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/plume.js:plumePreview shots/x.png '{"ownMaterials":true}'
export function plumePreview(o = {}) {
  const group = new THREE.Group(), pipe = new THREE.MeshStandardMaterial({ color: 0x22252a, metalness: 0.7, roughness: 0.5, side: THREE.DoubleSide });
  Object.keys(ENGINES).forEach((kind, i) => {
    const at = i * 3.2, m = makePlume({ kind }), fire = new Burner().update(0, o.power ?? 1, o.height ?? 2000, 0.9);
    Object.assign(fire, { reach: o.reach ?? 1, puff: o.puff ?? 0, flash: o.flash ?? 0 });
    setPlume(m, fire, o.time ?? 3.1 + i, new THREE.Vector2(0, o.bend ?? 0), i * 0.29);
    m.material.uniforms.uGain.value = o.gain ?? 1;
    m.position.set(at, 0, 0); m.scale.setScalar(0.62); group.add(m);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.5, 2.2, 28, 1, true).rotateX(Math.PI / 2).translate(at, 0, -1.08), pipe); p.name = 'pipe' + i; group.add(p);
  });
  const P = buildPlume({ count: 4 }); P.begin(o.time ?? 3.1);
  for (let i = 0; i < 3; i++) P.add(new THREE.Matrix4().makeScale(0.4, 0.4, 0.4).setPosition(1.6 + i * 3.2, 2.2, 0), { power: 1 });
  P.end(); group.add(P.mesh);
  return group;
}
