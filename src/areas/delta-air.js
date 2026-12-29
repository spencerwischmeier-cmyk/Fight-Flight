// What the forest breathes out (LAND, round 35): rags of steam that stand up out of the roof of trees, lie in its hollows, thin out and are gone; at dawn everywhere, in the rain in long veils that walk over the hills, by noon hardly one.
// One draw. The chip lays them itself, as scatter.js lays its trees: a net of cells round the eye, the same dice for the same cell, so that nothing is written and nothing sent but how much of it there is under this sky.
import { AIR_GLSL } from '../air.js';
import { HEIGHTS_GLSL } from './heights.js';
const CELL = 820, SIDE = 13;      // metres to a cell; cells a side: out to five kilometres
export const AIR_BY = { dawn: 0.85, mist: 0.9, rain: 1, storm: 0.7, deluge: 0.55, overcast: 0.45, dusk: 0.42, night: 0.35, moonless: 0.2, rainbow: 1, noon: 0 };      // (how many of the cells have one)
export const RAG_VERT = /* glsl */`
precision highp float; precision highp int;
uniform vec3 uEye; uniform float uTime, uHazeB, uSunK, uAmbK, uMany; uniform sampler2D uSkyLut, uOpen; uniform vec3 uSunDir, uSunLow, uAmbSky; uniform vec2 uSunAz; uniform float uHalf;
${HEIGHTS_GLSL}${AIR_GLSL}
varying vec2 vUv; varying vec4 vCol; varying vec4 vHow;
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
uvec3 dice(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); int n = ${SIDE}; ivec2 c = ivec2(floor(uEye.xz / ${CELL}.0)) + ivec2(gl_InstanceID % n, gl_InstanceID / n) - n / 2;
  vec3 a = vec3(dice(uvec3(uint(c.x + 32768), uint(c.y + 32768), 71u)) & 65535u) / 65535.0, b = vec3(dice(uvec3(uint(c.x + 32768), uint(c.y + 32768), 72u)) & 65535u) / 65535.0;
  // (each has its own hour: it comes, stands for a minute, and goes; and drifts with what wind there is)
  float life = 70.0 + 60.0 * b.x, t = uTime / life + b.y, k = fract(t), here = step(fract(a.z + floor(t) * 0.618), uMany) * smoothstep(0.0, 0.25, k) * smoothstep(1.0, 0.65, k); if (here <= 0.002) return;
  vec2 pick = a.xy; { float best = -1.0; for (int i = 0; i < 4; i++) { vec2 q = fract(a.xy + vec2(0.37, 0.61) * float(i) + b.zx * float(i)), g = ((vec2(c) + 0.1 + 0.8 * q) * ${CELL}.0) / (2.0 * uHalf) + 0.5; float m = textureLod(uOpen, g, 1.0).b; if (m > best) { best = m; pick = q; } } }      // (of four places in its cell the one where the most mist lies: so most of them lie along the water)
  vec2 at = (vec2(c) + 0.1 + 0.8 * pick) * ${CELL}.0 + vec2(2.6, 1.1) * (k - 0.5) * life; if (max(abs(at.x), abs(at.y)) > uHalf - 900.0) return; float ground = landAt(at); if (ground < 2.0) return;
  vec3 from = vec3(at.x - uEye.x, ground - cameraPosition.y, at.y - uEye.z); float dist = length(from), wide = 300.0 + 620.0 * b.z * b.z, high = (70.0 + 75.0 * b.x) * (0.7 + 0.5 * k); if (dist > ${(CELL * (SIDE / 2 - 0.6)).toFixed(1)}) return;
  // (in the low places first: where the ground round about stands over it)
  float low = smoothstep(-6.0, 26.0, 0.25 * (landAt(at + vec2(420.0, 0.0)) + landAt(at - vec2(420.0, 0.0)) + landAt(at + vec2(0.0, 420.0)) + landAt(at - vec2(0.0, 420.0))) - ground);
  vec3 in1 = normalize(vec3(from.x, 0.0, from.z)), right = vec3(-in1.z, 0.0, in1.x), p = from + right * position.x * wide * 0.5 + vec3(0.0, (position.y + 0.62) * high * 0.62, 0.0) - in1 * wide * 0.14;
  float foot = landAt(at + right.xz * position.x * wide * 0.5 - in1.xz * wide * 0.14); vUv = position.xy; vHow = vec4(b.xz, a.x, (p.y + cameraPosition.y - foot) / 30.0);
  float toSun = max(dot(normalize(from), uSunDir), 0.0); vec3 air = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), left = airLeft(uHazeB * dist * airShare(cameraPosition.y, max(ground, 0.0)), thinAir(dist, cameraPosition.y));
  vec3 sunW = mix(uSunLow, vec3(dot(uSunLow, vec3(0.30, 0.60, 0.10))) * vec3(1.08, 1.0, 0.90), 0.5) * uSunK, lit = vec3(0.86, 0.89, 0.90) * (sunW * (0.055 + 0.17 * toSun * toSun * toSun) + mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.4) * min(uAmbK, 2.2) * 1.55);      // (by night the land is lit far more than it is, to be seen; steam that was too would glow)
  lit *= 1.0 + 0.30 * smoothstep(0.24, 0.06, uSunDir.y); vCol = vec4(mix(air, mix(lit, air, 0.35), left), here * (0.42 + 0.58 * low) * smoothstep(220.0, 700.0, dist) * smoothstep(${(CELL * (SIDE / 2 - 0.6)).toFixed(1)}, ${(CELL * (SIDE / 2 - 0.6) * 0.7).toFixed(1)}, dist));
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
export const RAG_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying vec4 vCol, vHow;
void main() {
  float r = length(vUv * vec2(1.0, vUv.y < 0.0 ? 0.7 : 1.0)), a = 1.0 - r; if (a <= 0.0) discard; a = a * a * (3.0 - 2.0 * a);
  float n = texture2D(uNoise, vUv * vec2(0.24, 0.09) + vHow.xy * vec2(7.3, 3.1) + 0.10 * vUv.yx * vec2(1.0, 0.0) + vec2(0.0, -0.0016 * uTime)).r, m = texture2D(uNoise, vUv * vec2(0.62, 0.21) + vHow.zx * 3.7 + vec2(0.0, -0.0036 * uTime)).g, f = texture2D(uNoise, vUv * vec2(1.7, 0.6) + vHow.yz * 9.0 + vec2(0.0, -0.007 * uTime)).r;
  // (eaten away from outside by its own noise, never cut off: with a rim to it each was a pink lens that lay on the forest)
  a = smoothstep(0.0, 0.34, 0.50 * n + 0.34 * m + 0.26 * f - 0.36 - 0.34 * (1.0 - a)) * sqrt(a) * vCol.a * smoothstep(0.0, 1.0, vHow.w); if (a < 0.004) discard; gl_FragColor = vec4(vCol.rgb * (0.92 + 0.12 * vUv.y), min(a, 0.62));
}`;
export function* build(kit) {
  const T = kit.THREE, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new T.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); g.instanceCount = SIDE * SIDE;
  const u = kit.land.u; if (!u) return; const many = { value: 0 }, m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'steam over the forest', uniforms: { ...u, uMany: many }, vertexShader: RAG_VERT, fragmentShader: RAG_FRAG, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })));
  m.name = 'steam over the forest'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 5.5; kit.group.add(m); yield;
  kit.each(camera => { const k = AIR_BY[kit.lend.sky?.()] ?? 0.3; many.value = k; m.visible = k > 0 && camera.position.y < 4200; });
}
export const SHADERS = [['steam over the forest', RAG_VERT, RAG_FRAG]];
