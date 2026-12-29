// The brooks that fall over the great walls of the Highstair (act 5, FIR, round 36): twelve white threads, 480 to 1,270 m high, where the water of a hanging valley comes over the edge (found by letting rain run over the finished heights).
// One draw, some thousand triangles, nothing in the script while he flies. `build(kit)`: peaks.js asks for it. A thread follows the steepest way down from its lip, stands a little off the rock, tears into veils as it falls, and ends in a breath of spray.
import { LIT, lightFor } from '../delta-air.js';
import { SEA_LID, SEA_VEILS } from './cloud-sea.js';
import { landLight, plain } from './peaks-dams.js';
// where it goes over the edge (metres from the country's middle), and how much water there is
export const FALLS = [[-600, 14700, 1.2], [-1980, 9720, 0.9], [-510, 8550, 1.2], [-3750, 9810, 0.8], [-2070, -2670, 1.1], [-2340, -1200, 0.8], [10560, 4800, 1.3], [10440, 3540, 0.9], [8460, 2760, 0.8], [-13080, 9120, 1.2], [-8820, 11460, 1.0], [4620, 540, 1.3]];
const STEP = 9;
// the way down from a lip: points x, y, z a few metres apart, as far as it is steep
export function wayDown(heightAt, x, z) {
  const lean = (x, z, d) => [(heightAt(x + d, z) - heightAt(x - d, z)) / (2 * d), (heightAt(x, z + d) - heightAt(x, z - d)) / (2 * d)], P = []; let [a, b] = lean(x, z, 40), l = Math.hypot(a, b) || 1, wx = -a / l, wz = -b / l, flat = 0;
  for (let i = 0; i < 160; i++) { [a, b] = lean(x, z, 14); l = Math.hypot(a, b) || 1; const n = [a / Math.hypot(a, b, 1), -1 / Math.hypot(a, b, 1), b / Math.hypot(a, b, 1)]; P.push([x - n[0] * 3, heightAt(x, z) - n[1] * 1.5, z - n[2] * 3]);
    flat = l < 0.62 && i > 6 ? flat + 1 : 0; if (flat > 3) break; wx = wx * 0.6 - a / l * 0.4; wz = wz * 0.6 - b / l * 0.4; const q = Math.hypot(wx, wz) || 1; wx /= q; wz /= q; const s = STEP / Math.max(1, l * 0.8); x += wx * s; z += wz * s; }
  return P;
}
const VERT = /* glsl */`
precision highp float; attribute vec4 aRun; attribute vec3 aSide; uniform vec3 uEye; uniform sampler2D uShade; uniform vec4 uGrid; uniform sampler2D uWeather; uniform vec3 uDrift; uniform vec4 uCloudSea; varying vec4 vRun; varying vec3 vLit, vAir1, vLeft; varying float vThin, vDist; varying vec3 vAt;
${LIT}${SEA_LID}
void main() {      // (aRun: metres down, 0 to 1 of the way, -1 or 1, which one; aSide: half as wide, level, across the way)
  vec3 from = position - vec3(uEye.x, cameraPosition.y, uEye.z); vDist = length(from); float half1 = length(aSide), least = vDist * 0.0012; vThin = min(1.0, half1 / least); from += aSide / max(half1, 1e-3) * max(half1, least) * aRun.z;      // (never thinner than a point of the picture: paler instead)
  vAt = cameraPosition + from; vRun = aRun; from *= 0.988; { float lit1 = clamp((textureLod(uShade, position.xz / (2.0 * uGrid.z) + 0.5, 0.0).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0), grey1 = dot(uSunLow, vec3(0.30, 0.60, 0.10)); float lid1 = seaLid(vAt); vLit = mix(uSunLow, vec3(grey1) * vec3(1.12, 1.0, 0.86), 0.6) * (uSunK * 0.42 * lit1 * smoothstep(-0.02, 0.10, uSunDir.y) * (1.0 - 0.94 * lid1)) + seaLit(mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.4) * uAmbK * 2.4 * mix(2.4, 1.0, smoothstep(0.08, 0.45, uSunDir.y)), 1.0 - uCloudSea.z * lid1); } vAir1 = airColor(skyLow(from.xz, 0.004), uAmbSky, vDist, uSunDir.y); vLeft = airLeft(uHazeB * airShare(cameraPosition.y, position.y) * vDist, thinAir(vDist, cameraPosition.y)); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
const FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise, uCloudTex; uniform float uTime, uCloudLow; uniform vec2 uVeilRes; varying vec4 vRun; varying vec3 vLit, vAir1, vLeft, vAt; varying float vThin, vDist;
${SEA_VEILS}
void main() {
  float down = vRun.x, v = vRun.y, x = vRun.z, own = vRun.w * 0.37, l = max(0.0, log2(vDist * 0.0011 * 256.0 / 60.0)), a = textureLod(uNoise, vec2(x * 0.09 + own, down / 210.0 - uTime * 0.13), l).r, b = textureLod(uNoise, vec2(x * 0.45 + own + 0.4, down / 74.0 - uTime * 0.36), l).g, c = textureLod(uNoise, vec2(x * 1.3 + own + 0.7, down / 33.0 - uTime * 0.8), l + 1.0).b;
  // (whole and narrow over the edge; then it comes apart: heads that fall, threads between them, and in the end more air than water)
  float sway = 0.9 * (a - 0.5) * smoothstep(0.02, 0.30, v), torn = 0.42 * a + 0.36 * b + 0.22 * c, edge = 1.0 - smoothstep(0.20 + 0.40 * torn, 0.98, abs(x + sway) + 0.7 * (c - 0.5) + 0.5 * (b - 0.5)), al = edge * mix(0.95, 0.12 + 1.05 * smoothstep(0.38, 0.62, torn), smoothstep(0.0, 0.22, v)) * (0.95 - 0.35 * v) * vThin * smoothstep(0.0, 0.02, v) * smoothstep(1.0, 0.72, v);
  if (al < 0.01) discard; vec3 col = vec3(0.70, 0.73, 0.76) * (0.72 + 0.6 * c) * vLit; col = mix(vAir1, col, vLeft);
  if (uCloudSea.w > 0.5) col = throughSea(col, vAt, vDist); else if (cameraPosition.y > uCloudLow) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = col * cl.a + cl.rgb; }      // (the cloud before it)
  gl_FragColor = vec4(col, min(al, 0.92));
}`;
export const SHADERS = [['brooks over the walls', VERT, FRAG]];
export function* build(kit) {
  if (!kit.land?.u) return; const T = kit.THREE, P = [], R = [], S = [], I = [];
  for (let k = 0; k < FALLS.length; k++) {
    const [x, z, much] = FALLS[k], way = wayDown(kit.heightAt, x, z), n = way.length; if (n < 8) continue; let down = 0;
    for (let i = 0; i < n; i++) { const p = way[i], a = way[Math.max(0, i - 2)], b = way[Math.min(n - 1, i + 2)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, v = i / (n - 1), w = much * (3.2 + 8.0 * v); if (i) down += Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1], p[2] - way[i - 1][2]);
      for (const s of [-1, 1]) { P.push(p[0], p[1], p[2]); R.push(down, v, s, k); S.push(-dz / l * w, 0, dx / l * w); } if (i) { const o = P.length / 3 - 4; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
    const e = way[n - 1]; kit.spray({ x: e[0], z: e[2], y: e[1] - 4, wide: 34 * much, high: 26 * much }); yield;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aRun', new T.BufferAttribute(new Float32Array(R), 4)); g.setAttribute('aSide', new T.BufferAttribute(new Float32Array(S), 3)); g.setIndex(I);
  const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'brooks over the walls', vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...landLight(kit), ...lightFor(kit, ['uWeather', 'uCloudDist', 'uCloudTex', 'uVeilRes', 'uDrift', 'uCloudSea', 'uCloudLow']) }, transparent: true, depthWrite: false, ...plain(T) }))); m.name = 'brooks over the walls'; m.frustumCulled = false; m.renderOrder = 3; kit.use(g); kit.add(m, { see: 16000, x: -500, z: 5500, r: 13000 });
}
