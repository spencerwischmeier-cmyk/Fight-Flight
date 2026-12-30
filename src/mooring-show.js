// The cables of 69 (Wide Load): from the Morrow's side to the sockets of Founders' Landing: they run out one after the other, hang, and light goes along them when they're live. One draw; only where there is a picture.
//   const M = moorings(jet, 4);   M.lay(i, from, to, sag);   M.show(run (0 to 1: how far they have run out), live (0 to 1), clock);   M.gone()
import * as THREE from 'three';
const VERT = /* glsl */`
precision highp float; attribute vec4 iFrom, iTo; varying vec2 vAt; varying float vOwn; uniform float uRun;
void main() { float run = clamp(uRun * 1.6 - iTo.w * 0.6, 0.0, 1.0), t = min(position.y, run), e = 0.02; vec3 d = iTo.xyz - iFrom.xyz, p = iFrom.xyz + d * t; float sag = iFrom.w * (2.0 - run); p.y -= 4.0 * sag * t * (1.0 - t); vec3 way = normalize(d + vec3(0.0, -4.0 * sag * (1.0 - 2.0 * t), 0.0)), eye = cameraPosition - p; float far = length(eye); vec3 s = normalize(cross(way, eye / far) + 1e-5);
  float w = max(0.55, far * 0.0011); vAt = vec2(position.x, t); vOwn = iTo.w; gl_Position = run < 0.01 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p + s * position.x * w, 1.0); }`;
const FRAG = /* glsl */`
precision highp float; varying vec2 vAt; varying float vOwn; uniform float uLive, uClock;
void main() { float x = 1.0 - vAt.x * vAt.x, go = smoothstep(0.80, 1.0, fract(vAt.y * 2.0 - uClock * 1.4 + vOwn)); vec3 c = mix(vec3(0.035, 0.035, 0.04) * (0.5 + x), vec3(1.0, 0.62, 0.20) * (0.55 + 2.2 * go) * (0.4 + x), uLive); gl_FragColor = vec4(c, 1.0); }`;
export const SHADERS = [['moorings', VERT, FRAG]];
export function moorings(jet, n = 4) {
  if (!jet?.scene?.add) return null; const N = 24, pos = [], idx = []; for (let k = 0; k <= N; k++) for (const x of [-1, 1]) pos.push(x, k / N, 0); for (let k = 0; k < N; k++) { const p = k * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
  const g = new THREE.InstancedBufferGeometry(), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('iFrom', a); g.setAttribute('iTo', b); g.setIndex(idx); g.instanceCount = 0;
  const u = { uRun: { value: 0 }, uLive: { value: 0 }, uClock: { value: 0 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'moorings', vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: THREE.DoubleSide })); m.name = 'moorings'; m.frustumCulled = false; m.visible = false; jet.scene.add(m);
  return {
    lay(i, p, q, sag = 5) { a.setXYZW(i, p.x, p.y, p.z, sag); b.setXYZW(i, q.x, q.y, q.z, i / n); a.needsUpdate = b.needsUpdate = true; g.instanceCount = Math.max(g.instanceCount, i + 1); },
    show(run, live, clock) { m.visible = run > 0; u.uRun.value = run; u.uLive.value = live; u.uClock.value = clock % 1000; },
    gone() { jet.scene.remove(m); g.dispose(); m.material.dispose(); },
  };
}
