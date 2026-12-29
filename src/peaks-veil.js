// A thin fall of water in the wind (act 5, over the lip of Underledge's roof, and down its gully): a ribbon through a few points, turned to the eye, white threads that run down it and tear. One draw.
//   veil(kit, [{ x, y, z, w }], { see })      metres from the country's middle; w: how wide it is there
import { LIT, lightFor, over, MID } from './delta-air.js';
const VERT = /* glsl */`
precision highp float; attribute vec4 aAt; attribute vec3 aRun; varying vec3 vRun; varying float vFar; varying vec3 vLight;      // aAt: the middle of it there, how wide; aRun: which side, metres run, how steep (1 falls free)
${LIT}
void main() {
  vec3 at = vec3(nearest(aAt.xz), aAt.y).xzy; float sway = aRun.z * (0.9 * sin(uTime * 0.7 + aRun.y * 0.05) + 0.4 * sin(uTime * 1.9 + aRun.y * 0.13)) * smoothstep(0.0, 60.0, aRun.y); at.xz += vec2(0.93, 0.37) * sway; vec3 from = at - cameraPosition; float dist = length(from); vFar = dist;
  vec3 side = aRun.z > 0.5 ? normalize(vec3(-from.z, 0.0, from.x) + 1e-5) : vec3(0.35, 0.0, 0.94); from += side * aRun.x * max(aAt.w, dist * 0.0016); vRun = vec3(aRun.x, aRun.y, aRun.z); vLight = lightOf(from, 0.34) * airLeft(uHazeB * airShare(cameraPosition.y, at.y) * dist, dist).g;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (from * 0.996), 1.0);
}`, FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec3 vRun; varying float vFar; varying vec3 vLight;
void main() {
  float v = vRun.y / 46.0 - uTime * mix(0.16, 0.42, vRun.z), lod = clamp(log2(vFar / 260.0), 0.0, 4.0); float a = textureLod(uNoise, vec2(vRun.x * 0.045 + 0.31, v * 0.42), lod).r, b = textureLod(uNoise, vec2(vRun.x * 0.10 + 0.7, v * 1.1), lod).g, x = abs(vRun.x);
  float t = smoothstep(1.0, 0.15, x + 0.9 * (a - 0.45)) * (0.25 + 1.15 * smoothstep(0.36, 0.66, mix(b, a, 0.35))); t *= smoothstep(0.0, 5.0, vRun.y) * mix(0.85, 0.72, vRun.z); if (t < 0.01) discard; t = min(t, 0.92); gl_FragColor = vec4(vec3(0.74, 0.79, 0.82) * vLight * t, t);
}`;
export function veil(kit, pts, { see = 5000 } = {}) {
  const T = kit.THREE, n = pts.length, A = new Float32Array(n * 8), R = new Float32Array(n * 6), I = []; let long = 0, x = 0, z = 0; pts.forEach((p, i) => { const q = pts[Math.max(0, i - 1)], d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); long += d; const o = pts[Math.min(n - 1, i + 1)], s = Math.abs(o.y - q.y) / (Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z) || 1) > 0.9 ? 1 : 0; for (const e of [0, 1]) { A.set([p.x + MID, p.y, p.z + MID, p.w], (i * 2 + e) * 4); R.set([e * 2 - 1, long, s], (i * 2 + e) * 3); } if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); x += p.x / n; z += p.z / n; });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('aAt', new T.BufferAttribute(A, 4)); g.setAttribute('aRun', new T.BufferAttribute(R, 3)); g.setIndex(I); const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'a thin fall', vertexShader: VERT, fragmentShader: FRAG, uniforms: lightFor(kit), ...over(T) }))); m.name = 'a thin fall'; m.frustumCulled = false; m.renderOrder = 7; kit.add(m, { see, x, z, r: 150 }); return m;
}
export const SHADERS = [['a thin fall', VERT, FRAG]];
