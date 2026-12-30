// The geese of "Front Door" (src/mission-frontdoor.js, job.geese): a string of them, a V with one leg longer than the other, that crosses before him from left to right in the first quarter of a minute, low over the woods, on their way south. One draw, two triangles a wing.
import * as THREE from 'three';
import { game, on, off } from './game.js';
const VERT = /* glsl */`
attribute vec4 aBird; uniform float uT; uniform vec3 uFrom, uGo; varying float vUp;
void main() { float beat = sin(uT * 5.6 + aBird.w * 6.0), glide = smoothstep(0.55, 0.9, sin(uT * 0.31 + aBird.w * 9.0)); beat *= 1.0 - glide; vec3 side = vec3(-uGo.z, 0.0, uGo.x), q = position; float w = abs(q.x); vec3 at = uFrom + uGo * (uT * 17.0 - aBird.y) + side * aBird.x + vec3(0.0, aBird.z + 1.1 * sin(uT * 0.6 + aBird.w * 5.0), 0.0);
  vec3 p = at + side * q.x + uGo * q.z + vec3(0.0, q.y + w * (0.18 + 0.55 * beat) - step(0.9, w) * 0.22 * beat, 0.0); vUp = 0.5 + 0.5 * beat; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FRAG = /* glsl */`precision mediump float; varying float vUp; uniform vec3 uInk; void main() { gl_FragColor = vec4(uInk * (0.6 + 0.6 * vUp), 1.0); }`;
export function hang(job) {
  const scene = game.jet?.scene; if (!scene?.add) return null; const S = 2.1, pos = [], idx = [], tri = (...p) => { const n = pos.length / 3; pos.push(...p); idx.push(n, n + 1, n + 2); };
  tri(-0.12, 0, -0.9, 0.12, 0, -0.9, 0, 0.04, 1.25); for (const s of [-1, 1]) { tri(0, 0, 0.35, s * 0.95, 0, 0.30, 0, 0, -0.25); tri(s * 0.95, 0, 0.30, s * 1.9, 0, -0.15, 0, 0, -0.25); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.map(v => v * S)), 3)); g.setIndex(idx); const L = []; for (let i = 0; i < 23; i++) { const s = i === 0 ? 0 : i % 2 && i < 16 ? -1 : 1, k = i === 0 ? 0 : i < 16 ? Math.ceil(i / 2) : i - 8; L.push(s * k * 6.2 + Math.sin(i * 7) * 0.9, k * 7.0 + Math.sin(i * 3) * 1.1, Math.sin(i * 5) * 1.2, (i * 0.37) % 1); } g.setAttribute('aBird', new THREE.InstancedBufferAttribute(new Float32Array(L), 4)); g.instanceCount = L.length / 4;
  const u = { uT: { value: 0 }, uFrom: { value: new THREE.Vector3() }, uGo: { value: new THREE.Vector3(0.52, 0, 0.854) }, uInk: { value: new THREE.Vector3(0.035, 0.030, 0.028) } }, mat = new THREE.ShaderMaterial({ name: 'geese', vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: THREE.DoubleSide }), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = 'geese'; m.visible = false; scene.add(m); let told = false;
  const each = () => { const G = job.geese, P = job.C.player.pos, w = job.world(G.x, G.z, 0); m.visible = G.on && G.t < 60 && Math.hypot(w.x - P.x, w.z - P.z) < 3600; if (!m.visible) return; u.uT.value = G.t; u.uFrom.value.set(w.x, Math.max(G.y, job.land(w.x, w.z) + 150), w.z); if (!told && Math.hypot(w.x - P.x, w.z - P.z) < 900) { told = true; job.tell.boom?.(u.uFrom.value, 0.8, 'geeseBy'); } };
  on('tick', each); return { each, gone() { off('tick', each); scene.remove(m); g.dispose(); mat.dispose(); } };
}
