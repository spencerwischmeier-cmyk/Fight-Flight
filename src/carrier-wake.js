// The water a big ship leaves behind it, for the Morrow and her escorts (src/carrier.js): one mesh, one draw call, no picture.
// Everything is worked out where it is looked at, from where the point lies on its own ship: how far to the side, how far
// behind the stem. So there is a wave that breaks at the stem and peels off, lace along the side, boiling water under the
// counter that turns to a pale road miles long, and the two arms of swell every ship draws, 19.5 degrees to either side.
// The foam lies still in the sea and the ship sails out of it: the pattern is laid out by the way she has come (uRun).
import * as THREE from 'three';
import { FAR_PARS } from './effects.js';

export const ROUND_RUN = 4096;          // metres after which the pattern repeats: uRun may be wrapped there and nobody sees it
const ENTRY = 0.131, CUSP = 0.3535;     // how soon she reaches her full breadth (of her length); tan 19.47 degrees
const breadth = (s, b, L) => b * (1 - Math.exp(-Math.max(0, s) / (ENTRY * L)));

// ships: [[x, z of the stem, half her breadth at the water, her length there, how far astern the wake is drawn], ...]
export function buildWake(ships) {
  const pos = [], sea = [], idx = [];
  const strip = (X, Z, b, L, rows) => {          // rows: [s, x at one side, its height, x at the other, its height, and how much of a breaking sheet each side is]
    const o = pos.length / 3; rows.forEach(([s, x0, y0, x1, y1, k0 = 0, k1 = 0]) => { pos.push(X + x0, y0, Z + s, X + x1, y1, Z + s); sea.push(x0 + (k0 ? 1000 * k0 : 0), s, b, L, x1 + (k1 ? 1000 * k1 : 0), s, b, L); });
    for (let j = 0; j < rows.length - 1; j++) { const a = o + j * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  };
  for (const [X, Z, b, L, long] of ships) {
    const inner = s => breadth(s, b, L) + b * 0.25 + 3 + 0.125 * Math.max(0, s), S = [-3, 0, 0.03, 0.07, 0.13, 0.22, 0.35, 0.55, 0.8, 1, 1.4, 2, 3, 4.4, 7].map(k => (k < 0 ? k : k * L)).filter(s => s < L + long); S.push(L + long);
    strip(X, Z, b, L, S.map(s => [s, -inner(s), 1.2, inner(s), 1.2]));
    const from = S.filter(s => s > 0.5 * L && s <= 4.4 * L);
    for (const q of [-1, 1]) strip(X, Z, b, L, from.map(s => { const a = q * Math.max(inner(s), (CUSP - 0.11) * s - 14), c = q * ((CUSP + 0.1) * s + 16); return q > 0 ? [s, a, 1.2, c, 1.2] : [s, c, 1.2, a, 1.2]; }));
    // the wave at the stem, standing against her side: a sheet from the plating down to the water
    const bow = []; for (let i = 0; i <= 9; i++) { const s = 0.25 * L * (i / 9) ** 1.3, t = s / L; bow.push([s, breadth(s, b, L), 1.1 + b * 0.24 * Math.exp(-(((t - 0.045) / 0.075) ** 2)), breadth(s, b, L) + 1.5 + b * 0.1 + s * 0.1, 1.25]); }
    for (const q of [-1, 1]) strip(X, Z, b, L, bow.map(([s, x0, y0, x1, y1]) => (q > 0 ? [s, x0, y0, x1, y1, 1, 0] : [s, -x1, y1, -x0, y0, 0, -1])));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aSea', new THREE.BufferAttribute(new Float32Array(sea), 4)); g.setIndex(idx);
  return g;
}

export const WAKE_VERT = /* glsl */`
attribute vec4 aSea; varying vec4 vSea; varying float vSheet; varying vec3 vAt;
void main() {
  float s = floor(abs(aSea.x) / 1000.0 + 0.4); vSheet = s; vSea = vec4(aSea.x - sign(aSea.x) * 1000.0 * s, aSea.yzw);
  vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const WAKE_FRAG = /* glsl */`
uniform vec3 uSmoke, uHaze; uniform float uRun, uPace, uForce; varying vec4 vSea; varying float vSheet; varying vec3 vAt;
${FAR_PARS}
float dot1(vec2 p) { p = mod(p, 256.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dot1(i), dot1(i + vec2(1, 0)), f.x), mix(dot1(i + vec2(0, 1)), dot1(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float x = abs(vSea.x), s = vSea.y, b = vSea.z, L = vSea.w, aft = s - L, h = b * (1.0 - exp(-max(s, 0.0) / (${ENTRY} * L))), side = x - h, t = s / L;
  vec2 q = vec2(vSea.x, s - uRun); float px = max(fwidth(q.x), fwidth(q.y));
  float slow = soft(q / 32.0), mid = soft(q / 8.0 + 3.0 * slow), fine = soft(q / 2.0 + 2.0 * mid), near = clamp(1.6 - px * 0.7, 0.0, 1.0), nearer = clamp(1.4 - px * 2.0, 0.0, 1.0);
  // how much foam there ought to be here
  float want = 0.0, pale = 0.0;
  if (aft < 0.0) {
    float peel = 1.0 + 0.105 * s + 1.5 * (slow - 0.5), thick = 1.1 + b * 0.03 + 0.05 * s;                      // the bow's wave, peeling away from the side
    want = 1.12 * exp(-pow((side - peel) / thick, 2.0)) * exp(-t * 2.4);
    want = max(want, 0.62 * step(0.0, side) * smoothstep(peel + thick, peel - thick, side) * exp(-t * 1.5));      // what it leaves between itself and the ship
    want = max(want, 0.95 * exp(-max(side, 0.0) / (0.9 + 0.012 * s)) * smoothstep(-0.01, 0.03, t));
  } else {
    float wide = b * (0.97 + 0.3 * (1.0 - exp(-aft / (0.4 * L)))) + 0.034 * aft + (slow - 0.5) * (4.0 + 0.02 * aft), in_ = smoothstep(wide + 1.0 + 0.012 * aft, wide - 3.0 - 0.03 * aft, x);
    float old = exp(-aft / (1.9 * L)), boil = exp(-aft / (0.33 * L));
    want = in_ * (0.4 * old + 0.26 * boil + 0.12 * exp(-aft / (5.0 * L)));
    want = max(want, 0.8 * exp(-pow((x - wide) / (2.2 + 0.012 * aft), 2.0)) * exp(-aft / (2.6 * L)));                // its two edges, where the side's foam ends up
    want = max(want, 0.5 * exp(-pow((x - b * 1.1 - 0.105 * s) / (3.0 + 0.05 * s), 2.0)) * exp(-t * 1.6));
    pale = in_ * (0.75 * exp(-aft / (3.2 * L)) + 0.2 * boil) * smoothstep(L * 7.5, L * 5.0, s);                        // air beaten into the water: a pale green road
  }
  // the swell she draws: crests in ranks along two lines, one flank to the sky and one in shade
  float cusp = (x - ${CUSP} * s) / (9.0 + 0.055 * s), wave = 0.6667 * uPace * uPace * 0.6405, turn = (x * 0.577 - s * 0.816) * 6.2832 / max(wave, 8.0) + (slow - 0.5) * 1.5;
  float rank = uForce * exp(-cusp * cusp) * smoothstep(0.35, 0.9, t) * exp(-t * 0.55) * smoothstep(4.4, 3.2, t), crest = sin(turn);
  want = max(want, 0.62 * rank * smoothstep(0.55, 1.0, crest) * exp(-t * 0.35));
  want *= uForce; pale *= uForce;
  // foam breaks up as it thins: whole near the ship, then lace, then threads drawn out along her way
  float lace = 1.0 - abs(2.0 * mix(0.5, soft(q / 4.0 + 2.5 * mid), near) - 1.0), thread = soft(vec2(q.x / 2.0, q.y / 16.0) + mid);
  float curd = 1.0 - abs(2.0 * mix(0.5, soft(q + 1.7 * fine), nearer) - 1.0);          // (seen from close by: the small stuff)
  float grain = 0.3 * lace + 0.16 * curd + 0.22 * mix(0.5, fine, near) + 0.32 * mix(mid, thread, clamp(aft / L, 0.0, 1.0));
  float foam = smoothstep(1.0 - want * 0.98, 1.34 - want * 0.72, grain + 0.12) * step(0.02, want);
  if (vSheet > 0.0) { float up = fract(vSheet * 0.9999), torn = 0.6 * soft(vec2(s * 0.5 - uRun, up * 3.0 + s * 0.1)) + 0.4 * soft(vec2(s * 2.0 - uRun * 2.0, up * 9.0)); grain = 0.35 + 0.75 * torn; foam = smoothstep(0.2, 0.75, uForce * exp(-t * 8.0) * (1.15 - 0.7 * up) + 0.75 * (torn - 0.42)) * smoothstep(0.0, 0.012, t) * uForce; }
  float a = max(foam * 0.95, max(pale * 0.5 * (0.7 + 0.6 * mid), 0.0)), lift = rank * (1.0 - a);
  vec3 white = uSmoke * 0.8 + 0.015, sea = white * vec3(0.14, 0.5, 0.53);
  vec3 col = mix(sea, white * (0.3 + 0.85 * grain + 0.22 * fine), clamp(foam / max(a, 0.001), 0.0, 1.0));
  // (the ranks: a thin veil, light or dark)
  float veil = lift * abs(crest) * 0.26; col = mix(crest > 0.0 ? white * vec3(0.45, 0.55, 0.62) : vec3(0.0, 0.004, 0.01), col, a / max(a + veil, 0.001)); a = a + veil;
  float dist = length(vAt - cameraPosition);
  a *= smoothstep(-3.0, 0.5, s) * (1.0 - cloudInFront(dist)); if (a < 0.004) discard;
  gl_FragColor = vec4(mix(uHaze, col, exp(-dist / 30000.0)), min(a, 1.0));
}`;
export function wakeMaterial(far) {
  return new THREE.ShaderMaterial({ uniforms: { ...far, uRun: { value: 0 }, uPace: { value: 12 }, uForce: { value: 1 } }, vertexShader: WAKE_VERT, fragmentShader: WAKE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
}
// how much of a wake there is at this speed (m/s): none lying still, all of it from 11 on
export const force = v => { const t = Math.min(1, Math.max(0, (v - 0.8) / 10)); return t * (2 - t); };
// The wake of one ship by itself (the Ironwake, the Hollowtide): b half her breadth at the water, L her length there, stem where on her
// the stem is (z). sail(x, z, heading, speed) every frame. An empty speck until it is first wanted.
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
export function shipWake(far, b, L, stem, long) {
  const w = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), wakeMaterial(far)); let made = false, x0 = 0, z0 = 0;
  w.name = 'wake of a ship'; w.visible = false; w.frustumCulled = false; w.renderOrder = 3; w.matrixAutoUpdate = w.matrixWorldAutoUpdate = false;
  w.sail = (x, z, heading, speed) => {
    w.visible = speed > 1; if (!w.visible) return; if (!made) { made = true; w.geometry = buildWake([[0, stem, b, L, long]]); }
    const u = w.material.uniforms, went = Math.hypot(x - x0, z - z0); x0 = x; z0 = z; if (went < 60) u.uRun.value = (u.uRun.value + went) % ROUND_RUN; u.uPace.value = speed; u.uForce.value = force(speed);
    w.matrixWorld.copy(_m.compose(_p.set(x, 0, z), _q.setFromAxisAngle(UP, heading), _s));
  };
  return w;
}
