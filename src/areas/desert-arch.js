// The arch over the Red Stair, drawn: the bar of desert-arch-shape.js as a skin, in the beds and the photograph of rock that the walls have (land-shader.js), under the same light and in the same air.
import { AIR_GLSL } from '../air.js';
import { ROCK_PARS } from '../land-worn.js';
import { MOMENT_PARS } from '../moment.js';
import { ARCH, noise } from './desert-shape.js';
import { bar, HALF_SPAN } from './desert-arch-shape.js';
const VERT = /* glsl */`
precision highp float;
varying vec3 vWorld, vNormal1; varying vec2 vLand;
void main() { vec2 c = position.xz + 32768.0; c += floor((cameraPosition.xz - c) / 65536.0 + 0.5) * 65536.0; vWorld = vec3(c.x, position.y, c.y); vNormal1 = normal; vLand = position.xz; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0); }`;
const FRAG = /* glsl */`
precision highp float;
uniform sampler2D uNoise, uCliff, uBeds, uSkyLut; uniform vec4 uBedAt; uniform vec2 uSunAz; uniform vec3 uSunDir, uSunLow, uAmbSky; uniform float uSunK, uAmbK, uHazeB, uFill, uEase, uPlain;
varying vec3 vWorld, vNormal1; varying vec2 vLand;
const float uBare = 0.0; float lodM;
${AIR_GLSL}${MOMENT_PARS}${ROCK_PARS}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
void main() {
  vec3 to = vWorld - cameraPosition, goX = dFdx(vWorld), goY = dFdy(vWorld); float dist = length(to), metres = max(length(fwidth(vWorld)) * 0.7, 0.02); vec3 rd = to / dist, Ng = normalize(vNormal1); vec2 p = vWorld.xz; lodM = log2(metres);
  float mid = texture2D(uNoise, (p + vWorld.y * vec2(0.3, 0.2)) / 330.0).r, big = textureLod(uNoise, p / 2900.0, 1.0).r, fine = textureLod(uNoise, (p + vWorld.y) / 41.0, lodM + 2.63).g;
  float bed = (vWorld.y + 30.0 * (big - 0.5) + 8.0 * (mid - 0.5) + dot(vLand, uBedAt.yz) + 13.0 * (big - 0.5) + 5.0 * (mid - 0.5) + 1.6 * (fine - 0.5)) * uBedAt.x; vec4 beds = textureGrad(uBeds, vec2(bed, 0.5), vec2(max(fwidth(vWorld.y), 0.3 * metres) * uBedAt.x, 0.0), vec2(0.0)); vec3 stone = beds.rgb * beds.rgb;
  float turn1 = floor(atan(Ng.z, Ng.x) * 1.2732395 + 0.5 + 0.4 * (mid - 0.5)); vec2 run = vec2(-sin(turn1 * 0.7853982), cos(turn1 * 0.7853982)); bool level = abs(Ng.y) > 0.74, seam = fwidth(turn1 + (level ? 31.0 : 0.0)) > 0.0; vec4 t; vec3 cut; float far = log2(metres);
  if (level) { t = rockAt(p, seam ? vec2(metres, 0.0) : goX.xz, seam ? vec2(0.0, metres) : goY.xz, far, 0.0); cut = vec3(t.x, 0.0, t.y); }
  else { t = rockAt(vec2(dot(p, run), vWorld.y), seam ? vec2(metres, 0.0) : vec2(dot(goX.xz, run), goX.y), seam ? vec2(0.0, metres) : vec2(dot(goY.xz, run), goY.y), far, turn1 * 0.13); cut = vec3(run.x * t.x, t.y, run.y * t.x); }
  float streak = textureLod(uNoise, vec2(dot(p, run) / 71.0, vWorld.y / 610.0), max(0.0, log2(metres * 3.6))).r;
  stone *= clamp(1.0 + 1.5 * t.b, 0.35, 1.7) * (0.86 + 0.28 * mid) * (1.0 + 0.5 * (beds.a - 0.5)) * (1.0 - 0.45 * smoothstep(0.50, 0.70, streak + 0.12 * (fine - 0.5)) * smoothstep(0.9, 0.4, abs(Ng.y)));
  vec3 N = normalize(Ng + cut * 4.0); float up = max(N.y, 0.0), down = max(-Ng.y, 0.0), face = smoothstep(-0.12, 0.24, dot(Ng, uSunDir));
  vec3 sunE = uSunLow * uSunK, facing = min(skyLow(N.xz + 1e-4, 0.0997), vec3(0.4)), amb = (uAmbSky * (0.78 + 1.82 * up) + facing * 0.55 * (1.0 - up) + vec3(0.8, 0.95, 1.15) * (uFill * (0.45 + 0.55 * up))) * (uAmbK * mix(0.92, 0.42, down));
  amb += vec3(0.42, 0.19, 0.08) * sunE * max(uSunDir.y, 0.0) * 0.16 * (0.35 + down);      // (what the sunlit sand throws back up)
  vec3 col = stone * (sunE * max(dot(N, uSunDir), 0.0) * face * 0.3183 + amb); if (uMoAc.x + uMoBc.x > 0.0) col += stone * momentLand(vWorld, N) * 0.3183;
  vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, vWorld.y) * dist, dist); gl_FragColor = vec4(mix(airColor(skyLow(to.xz, 0.004), uAmbSky, dist, uSunDir.y), col, left), 1.0);
}`;
export function* buildArch(kit) {
  const T = kit.THREE, nx = -ARCH.dz, nz = ARCH.dx, N = 100, R = 34, o = { top: 0, low: 0, wide: 0 }, P = new Float32Array((N + 1) * R * 3), idx = [];
  for (let i = 0; i <= N; i++) { if (i % 12 === 11) yield; const s = (i / N * 2 - 1) * HALF_SPAN; bar(s, o); const mid = (o.top + o.low) / 2, tall = (o.top - o.low) / 2, rough = 0.6 + 0.9 * Math.abs(s) / HALF_SPAN;
    for (let k = 0; k < R; k++) { const t = k / R * 6.28319, c = Math.cos(t), q = Math.sin(t), v = Math.sign(q) * Math.pow(Math.abs(q), 0.58) * tall; let y = mid + v, u = Math.sign(c) * Math.pow(Math.abs(c), 0.5) * o.wide;
      // (beds that stand out and beds worn back, blocks gone from its edges, its foot spreading into the wall)
      u += Math.sign(c) * Math.min(1, Math.abs(c) * 2.5) * rough * (4.2 * Math.sin(y / 5.3 + 2.0 * noise(s / 70, 3)) + 13 * noise(s / 48 + 9, y / 34) + 6 * noise(s / 17, y / 11)); y += rough * (7 * noise(s / 30, u / 26 + 5) + 3 * noise(s / 11, u / 9)); const e = (i * R + k) * 3; P[e] = ARCH.x + nx * s + ARCH.dx * u; P[e + 1] = y; P[e + 2] = ARCH.z + nz * s + ARCH.dz * u; } }
  yield; for (let i = 0; i < N; i++) for (let k = 0; k < R; k++) { const p = i * R + k, q = i * R + (k + 1) % R; idx.push(p, q, p + R, q, q + R, p + R); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(idx); yield; g.computeVertexNormals(); yield;
  { const n = g.attributes.normal, v = (N >> 1) * R + (R >> 2); if (n.getY(v) < 0) { for (let i = 0; i < n.array.length; i++) n.array[i] = -n.array[i]; } }
  const u = kit.land.u, pick = {}; for (const k of ['uNoise', 'uCliff', 'uBeds', 'uSkyLut', 'uBedAt', 'uSunAz', 'uSunDir', 'uSunLow', 'uAmbSky', 'uSunK', 'uAmbK', 'uHazeB', 'uFill', 'uEase', 'uPlain', 'uMoA', 'uMoB', 'uMoAc', 'uMoBc']) if (u[k]) pick[k] = u[k];
  const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide, uniforms: pick }))); m.name = 'the arch'; m.frustumCulled = false; kit.add(m, { see: 7500, x: ARCH.x, z: ARCH.z, r: 320 }); return m;
}
export const SHADERS = [['the arch', VERT, FRAG]];      // (for tools/desertglsl.node.mjs)
