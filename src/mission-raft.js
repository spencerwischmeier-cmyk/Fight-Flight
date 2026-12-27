// What there is to see of Ember Two in "Small Light" (src/mission-light.js): an orange raft with somebody in it, and the dye let into the
// water, a long bright green smear drifting off down the wind; and the floats they have put on Drover One. Three draw calls, about four hundred triangles, there from the first frame of that
// mission (so that nothing is made ready in the middle of it) and taken away after it.
import * as THREE from 'three';
import { game } from './game.js';
import { AIR_GLSL } from './air.js';
import { withFar } from './effects.js';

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
export function raftShape() {
  const pos = [], nor = [], col = [], add = (g, c) => { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(...c); } };
  add(new THREE.TorusGeometry(1.35, 0.3, 5, 10).rotateX(Math.PI / 2).translate(0, 0.3, 0), [0.92, 0.26, 0.03]);
  add(new THREE.CircleGeometry(1.3, 10).rotateX(-Math.PI / 2).translate(0, 0.2, 0), [0.05, 0.05, 0.06]);
  add(new THREE.SphereGeometry(1.2, 6, 3, 0, Math.PI, 0, Math.PI / 2).rotateY(Math.PI).translate(0, 0.4, 0), [0.95, 0.42, 0.05]);
  const body = [0.16, 0.2, 0.14]; add(new THREE.BoxGeometry(0.5, 0.7, 0.36).translate(0.1, 0.75, 0.45), body); add(new THREE.BoxGeometry(0.34, 0.34, 0.36).translate(0.1, 1.28, 0.45), [0.85, 0.85, 0.82]); add(new THREE.BoxGeometry(0.13, 0.75, 0.13).rotateZ(0.35).translate(0.42, 1.5, 0.45), body);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}

// Drover's floats: two long hulls with a keel and a step, a deck on top of each, and the struts that carry them (metres in the transport's own coordinates,
// nose toward -z, its belly at y -2.4). Their keels are at -5.5: src/mission-light.js sits him on the water by that.
const STATIONS = [[-11, 0.12, -4.25, -4.05], [-9.6, 0.62, -4.95, -3.95], [-6, 0.95, -5.4, -3.85], [1, 1, -5.5, -3.85], [1.05, 0.98, -5.2, -3.85], [6, 0.72, -4.8, -3.85], [9.5, 0.2, -4.2, -3.9]];
export function floatShape() {
  const pos = [], col = [], grey = [0.36, 0.39, 0.42], dark = [0.16, 0.05, 0.035], deck = [0.13, 0.14, 0.15], tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(...k); }, quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
  for (const x of [-4.6, 4.6]) {
    const ring = STATIONS.map(([z, w, keel, top]) => { const chine = keel + (top - keel) * 0.42; return [[x - w, top, z], [x - w, chine, z], [x, keel, z], [x + w, chine, z], [x + w, top, z]]; });
    for (let i = 0; i + 1 < ring.length; i++) { const A = ring[i], B = ring[i + 1]; for (let j = 0; j < 4; j++) quad(A[j], A[j + 1], B[j + 1], B[j], j === 1 || j === 2 ? dark : grey); quad(A[4], A[0], B[0], B[4], deck); }
    const s = Math.sign(x), strut = (z0, x1, y1, z1, w = 0.22) => { const a = [x, -3.9, z0], b = [x1, y1, z1]; for (const [p, q] of [[0, w * 2], [w, 0]]) { quad([a[0] - p, a[1], a[2] - q], [a[0] + p, a[1], a[2] + q], [b[0] + p, b[1], b[2] + q], [b[0] - p, b[1], b[2] - q], grey); quad([b[0] - p, b[1], b[2] - q], [b[0] + p, b[1], b[2] + q], [a[0] + p, a[1], a[2] + q], [a[0] - p, a[1], a[2] - q], grey); } };
    strut(-5.5, s * 1.9, -1.7, -5); strut(4, s * 1.9, -1.7, 4.4); strut(-4.8, s * 6.4, 0.3, -0.8); strut(3.4, s * 6.4, 0.5, 2.2);
  }
  // (the spreaders between the two)
  for (const z of [-4.6, 3]) { const y = -4, w = 0.16; quad([-4, y, z - w], [-4, y, z + w], [4, y, z + w], [4, y, z - w], grey); quad([-4, y - 0.02, z + w], [-4, y - 0.02, z - w], [4, y - 0.02, z - w], [4, y - 0.02, z + w], grey); quad([-4, y - w, z], [4, y - w, z], [4, y + w, z], [-4, y + w, z], grey); quad([4, y - w, z], [-4, y - w, z], [-4, y + w, z], [4, y + w, z], grey); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}

let made = null;
// Made and put into the scene, unseen, while the briefing is read: what comes into the scene there is made ready then, not as the flight begins (main.js, warmAgain).
export function readyRaft() { const scene = game.jet?.scene; if (scene?.add && !made) { make(); made.visible = made.floats.visible = false; scene.add(made, made.floats); } }
function make() {
  const far = game.jet.far ?? {}, haze = far.uHaze ?? { value: new THREE.Vector3(0.6, 0.65, 0.68) }, dye = new THREE.PlaneGeometry(182, 74, 1, 1).rotateX(-Math.PI / 2).translate(82, 0, 0);
  made = new THREE.Group(); made.name = 'raft and dye';
  made.dye = new THREE.Mesh(dye, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, uniforms: { uHaze: haze, uHazeB: far.uHazeB ?? { value: 4.6e-5 }, uLit: { value: new THREE.Vector3(0.7, 0.7, 0.7) }, uGone: { value: 0 } } }));
  made.dye.renderOrder = -0.35; made.dye.position.y = 0.42; const paint = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide }), far);
  made.raft = new THREE.Mesh(raftShape(), paint); made.floats = new THREE.Mesh(floatShape(), paint); made.floats.name = "Drover's floats"; made.floats.frustumCulled = false; made.raft.scale.setScalar(1.5);          // (half as big again as a real one: from a jet it is a speck)
  made.dye.frustumCulled = made.raft.frustumCulled = false; made.add(made.dye, made.raft); made.rotation.y = 0.7;
}
// Put it on the water at `at` (a Vector3). Returns { place(at, t), carry(drover), remove(), empty (nobody in it any more) }, or null where there is no scene to put it in.
// (`bare`: only his floats: nobody is in the water)
export function putRaft(at, bare = false) {
  const scene = game.jet?.scene; if (!scene?.add) return null;
  readyRaft(); made.visible = !bare; made.floats.visible = true;
  const H = made.dye.material.uniforms.uHaze.value, k = Math.max(H.x ?? H.r ?? 0.5, H.y ?? H.g ?? 0.5), hold = { empty: false,
    place(p, t) { made.position.set(p.x, 0, p.z); made.raft.position.y = 0.15 + Math.sin(t * 1.3) * 0.35; made.raft.rotation.set(Math.sin(t * 1.1) * 0.12, t * 0.05, Math.sin(t * 0.9 + 1) * 0.12); made.dye.material.uniforms.uGone.value = this.empty ? 1 : 0; made.dye.material.uniforms.uLit.value.setScalar(0.35 + 0.75 * k); },
    // his floats go where he goes (f: the friend, or null while there is none: they wait under the sea)
    carry(f) { if (f?.alive) { made.floats.position.copy(f.pos); made.floats.quaternion.copy(f.quat); } else made.floats.position.set(made.position.x, -60, made.position.z); },
    remove() { made.visible = made.floats.visible = false; } };
  hold.carry(null); hold.place(at, 0); return hold;
}
