// Where it will come down: a broad band that lies on the land itself, painted on rock and snow, with arrowheads in it that run the way it will come. No line on the display: what stands before it hides it, what is far away is small.
//   Band.slide(S)                a mountainside about to come down (src/keeper-slide.js): from where it breaks off to where it stops
//   Band.sheet(at, h, ground)    the way before the plough: at: [x, y, z] of its nose, h: where it looks
//   Band.show(k, hot, from, dt)  each frame: how strong (0: out of the picture), about to happen, metres of it that are over
// One draw, 800 triangles, nothing made in flight.
import * as THREE from 'three';
import { game } from './game.js';
import { FAR_PARS, lights } from './effects.js';

const ACROSS = 8, DOWN = 36, N = (ACROSS + 1) * (DOWN + 1), _c = new THREE.Vector3(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const VERT = /* glsl */`
attribute vec3 aWay; varying vec3 vWay; varying float vDist, vFace;
void main() {
  vWay = aWay; vec3 to = cameraPosition - position; vDist = length(to); to /= max(vDist, 1.0);
  // (it is paint and not a sheet: taken for a little nearer than it is, or every bump of the rock would bite a piece out of it)
  vec4 c = projectionMatrix * viewMatrix * vec4(position, 1.0), n = projectionMatrix * viewMatrix * vec4(position + to * min(14.0 + vDist * 0.03, vDist * 0.5), 1.0); c.z = n.z / n.w * c.w; gl_Position = c;
}`;
const FRAG = /* glsl */`
uniform vec3 uSmokeSun, uSmokeSky; uniform vec4 uBand; uniform float uBandLong;
varying vec3 vWay; varying float vDist, vFace;
${FAR_PARS}
void main() {
  float x = abs(vWay.x), s = vWay.y, wob = 0.06 * sin(s * 0.021 + vWay.x * 2.0) + 0.04 * sin(s * 0.053 - vWay.x * 3.0);
  float edge = 1.0 - smoothstep(0.45, 0.97, x + wob), ends = smoothstep(uBand.w, uBand.w + 90.0, s) * (1.0 - smoothstep(uBandLong - 260.0, uBandLong - 20.0, s));
  // the arrowheads: 110 m from one to the next, a light that runs down it, sharp in front and fading behind; far off, where they would only flicker, their middle tone
  float run = s + x * vWay.z * 0.7 - uBand.z, w = clamp(fwidth(run) / 110.0, 0.02, 1.0), f = fract(run / 110.0), bars = mix(f * f * (1.0 - smoothstep(1.0 - 2.0 * w, 1.0, f)), 0.33, smoothstep(0.25, 0.7, w));
  float a = edge * ends * uBand.x * (0.15 + 0.50 * bars) * mix(1.0, 1.25, uBand.y) * (1.0 - cloudInFront(vDist)) * smoothstep(60.0, 420.0, vDist); if (a < 0.004) discard;
  float lit = 0.16 + 0.24 * dot(uSmokeSun, vec3(0.33)) + 0.4 * dot(uSmokeSky, vec3(0.33));
  gl_FragColor = vec4(mix(vec3(0.85, 0.060, 0.030), vec3(1.10, 0.085, 0.030), uBand.y) * lit * (0.8 + 0.7 * bars), min(a, 0.8));
}`;

export const Band = {
  mesh: null, want: new Float32Array(N * 3), new: true, k: 0, run: 0,
  // (as its briefing is read)
  ready() {
    if (this.mesh) return this.mesh; const scene = game.jet?.scene, far = game.jet?.far; if (!scene?.add || !far || !globalThis.document) return null;
    const g = new THREE.BufferGeometry(), X = []; for (let i = 0; i < DOWN; i++) for (let j = 0; j < ACROSS; j++) { const a = i * (ACROSS + 1) + j, b = a + ACROSS + 1; X.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setIndex(X); for (const n of ['position', 'aWay']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'where it comes down', uniforms: { ...far, ...lights(far), uBand: { value: new THREE.Vector4() }, uBandLong: { value: 1 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.name = 'where it comes down'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 2.6; scene.add(m); return m;
  },
  _put(i, j, x, y, z, u, s, w) { const o = (i * (ACROSS + 1) + j) * 3, W = this.want, A = this.mesh.geometry.attributes.aWay.array; W[o] = x; W[o + 1] = y; W[o + 2] = z; A[o] = u; A[o + 1] = s; A[o + 2] = w; },
  _laid(long) { const g = this.mesh.geometry, P = g.attributes.position.array, W = this.want, m = ((DOWN >> 1) * (ACROSS + 1) + (ACROSS >> 1)) * 3; g.attributes.aWay.needsUpdate = true; this.mesh.material.uniforms.uBandLong.value = long; if (this.new || this.k < 0.02 || Math.hypot(P[m] - W[m], P[m + 2] - W[m + 2]) > 320) { P.set(W); this.k = 0; this.new = false; g.attributes.position.needsUpdate = true; } },
  slide(S) {
    if (!this.ready()) return; const L = S.long; for (let i = 0; i <= DOWN; i++) { const s = L * i / DOWN; S.at(s, _c); S._dirs(s); const w = S.half(s) * 1.08; for (let j = 0; j <= ACROSS; j++) { const u = j / ACROSS * 2 - 1, x = _c.x - S.dz * w * u, z = _c.z + S.dx * w * u; this._put(i, j, x, Math.min(S.G(x, z), S.topAt(s) + 140) + 9, z, u, s, w); } } this._laid(L);
  },
  sheet(at, h, G, long = 1700) {
    if (!this.ready()) return; const c = Math.cos(h), n = Math.sin(h); for (let i = 0; i <= DOWN; i++) { const s = 30 + (long - 30) * i / DOWN, w = 150 + 0.42 * s; for (let j = 0; j <= ACROSS; j++) { const u = j / ACROSS * 2 - 1, x = at.x - n * s + c * w * u, z = at.z - c * s - n * w * u; this._put(i, j, x, Math.min(Math.max(G(x, z), at.y - 60), at.y + 110) + 5, z, u, s, w); } } this._laid(long);
  },
  show(k, hot = 0, from = -200, dt = 1 / 60) {
    const m = this.mesh; if (!m) return; this.k += (k - this.k) * Math.min(1, dt * (k > this.k ? 5 : 3.5)); if (k <= 0 && this.k < 0.02) { if (m.visible) { m.visible = false; this.new = true; this.k = 0; } return; }
    const g = m.geometry.attributes.position, P = g.array, W = this.want, q = Math.min(1, dt * 7); for (let i = 0; i < P.length; i++) P[i] += (W[i] - P[i]) * q; g.needsUpdate = true;
    this.run += dt * (hot ? 330 : 170); if (this.run > 9900) this.run -= 9900; m.material.uniforms.uBand.value.set(this.k * (hot ? 0.86 + 0.14 * Math.sin(this.run * 0.045) : 0.8 + 0.12 * Math.sin(this.run * 0.03)), hot ? 1 : 0, this.run, from); m.visible = true;
  },
  hide() { if (this.mesh) { this.mesh.visible = false; this.new = true; this.k = 0; } },
};
