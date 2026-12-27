// What there is to see of Ember Two in "Small Light" (src/mission-light.js): an orange raft with somebody in it, and the dye he has let into the
// water, a long bright green smear drifting off down the wind. Two draw calls, under two hundred triangles, there from the first frame of that
// mission (so that nothing is made ready in the middle of it) and taken away after it.
import * as THREE from 'three';
import { game } from './game.js';
import { AIR_GLSL } from './air.js';

const VERT = /* glsl */`varying vec3 vSea; varying vec2 vAt; void main() { vAt = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); vSea = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
// (the dye: thick and yellow where it leaves the raft, thinner and greener as it goes, torn into streaks by the water. No picture: two octaves of plain noise)
const FRAG = /* glsl */`
precision highp float; uniform vec3 uHaze, uLit; uniform float uHazeB, uGone; varying vec3 vSea; varying vec2 vAt;
${AIR_GLSL}
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float s = (vAt.x + 6.0) / 170.0, bend = (n2(vec2(vAt.x / 38.0, 3.0)) - 0.5) * 26.0 * s, wide = 5.0 + 24.0 * sqrt(max(s, 0.0)), y = (vAt.y - bend) / wide;
  float torn = 0.55 * n2(vec2(vAt.x / 21.0, vAt.y / 5.0)) + 0.45 * n2(vec2(vAt.x / 7.0, vAt.y / 2.2) + 9.0);
  float a = smoothstep(0.0, 0.03, s) * smoothstep(1.0, 0.35, s) * exp(-2.2 * y * y) * smoothstep(0.18, 0.62, torn + 0.30 * (1.0 - s)) * (0.85 - 0.45 * s) * (1.0 - 0.6 * uGone);
  if (a < 0.006) discard;
  vec3 col = mix(vec3(0.42, 0.86, 0.10), vec3(0.05, 0.42, 0.24), smoothstep(0.0, 0.8, s + 0.25 * abs(y))) * uLit;
  float d = length(vSea - cameraPosition); gl_FragColor = vec4(mix(uHaze, col, airLeft(uHazeB * d * airShare(cameraPosition.y, 0.0), d)), a);
}`;

// The raft: a ring of two tubes, a floor, a canopy half up, and whoever is in it. Its colours are in its corners.
function raftShape() {
  const pos = [], nor = [], col = [], add = (g, c) => { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(...c); } };
  add(new THREE.TorusGeometry(1.35, 0.3, 5, 10).rotateX(Math.PI / 2).translate(0, 0.3, 0), [0.92, 0.26, 0.03]);
  add(new THREE.CircleGeometry(1.3, 10).rotateX(-Math.PI / 2).translate(0, 0.2, 0), [0.05, 0.05, 0.06]);
  add(new THREE.SphereGeometry(1.2, 6, 3, 0, Math.PI, 0, Math.PI / 2).translate(0, 0.4, 0), [0.95, 0.42, 0.05]);
  const body = [0.16, 0.2, 0.14]; add(new THREE.BoxGeometry(0.5, 0.7, 0.36).translate(0.1, 0.75, 0.45), body); add(new THREE.BoxGeometry(0.34, 0.34, 0.36).translate(0.1, 1.28, 0.45), [0.85, 0.85, 0.82]); add(new THREE.BoxGeometry(0.13, 0.75, 0.13).rotateZ(0.35).translate(0.42, 1.5, 0.45), body);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}

let made = null;
// Put it on the water at `at` (a Vector3). Returns { place(at, t), remove(), empty (nobody in it any more) }, or null where there is no scene to put it in.
export function putRaft(at) {
  const J = game.jet, scene = J?.scene; if (!scene?.add) return null;
  if (!made) {
    const far = J.far ?? {}, haze = far.uHaze ?? { value: new THREE.Vector3(0.6, 0.65, 0.68) }, dye = new THREE.PlaneGeometry(182, 74, 1, 1).rotateX(-Math.PI / 2).translate(82, 0, 0);
    made = new THREE.Group(); made.name = 'raft and dye';
    made.dye = new THREE.Mesh(dye, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, uniforms: { uHaze: haze, uHazeB: far.uHazeB ?? { value: 4.6e-5 }, uLit: { value: new THREE.Vector3(0.7, 0.7, 0.7) }, uGone: { value: 0 } } }));
    made.dye.renderOrder = -0.35; made.dye.position.y = 0.42; made.raft = new THREE.Mesh(raftShape(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false })); made.raft.scale.setScalar(1.5);          // (half as big again as a real one: from a jet it is a speck)
    made.dye.frustumCulled = made.raft.frustumCulled = false; made.add(made.dye, made.raft);
  }
  const H = made.dye.material.uniforms.uHaze.value, k = Math.max(H.x ?? H.r ?? 0.5, H.y ?? H.g ?? 0.5), hold = { empty: false,
    place(p, t) { made.position.set(p.x, 0, p.z); made.raft.position.y = 0.15 + Math.sin(t * 1.3) * 0.35; made.raft.rotation.set(Math.sin(t * 1.1) * 0.12, t * 0.05, Math.sin(t * 0.9 + 1) * 0.12); made.dye.material.uniforms.uGone.value = this.empty ? 1 : 0; made.dye.material.uniforms.uLit.value.setScalar(0.35 + 0.75 * k); },
    remove() { made.removeFromParent(); } };
  made.rotation.y = 0.7; scene.add(made); hold.place(at, 0); return hold;
}
