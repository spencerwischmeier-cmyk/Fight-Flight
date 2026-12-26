// The water a big ship leaves behind it, for the Morrow and her escorts (src/carrier.js): one mesh, one draw call, no picture.
// Everything is worked out where it is looked at, from where the point lies on its own ship: how far to the side, how far
// behind the stem. So there is a wave that breaks at the stem and peels off, lace along the side, boiling water under the
// counter that turns to a pale road miles long, and the two arms of swell every ship draws, 19.5 degrees to either side.
// The foam lies still in the sea and the ship sails out of it: the pattern is laid out by the way she has come (its x in uWay).
// Where a ship has turned, the water behind her still lies along her old course (Course below bends the mesh to it).
// The same shader serves the fleet's small ships (fleetWake, for src/ships.js): all their wakes in one draw call.
import * as THREE from 'three';
import { foamSun } from './sea-light.js';
import { game } from './game.js';
import { FAR_PARS } from './effects.js';
import { AIR_GLSL } from './air.js';

export const ROUND_RUN = 4096;          // metres after which the pattern repeats: uRun may be wrapped there and nobody sees it
const ENTRY = 0.131, CUSP = 0.3535;     // how soon she reaches her full breadth (of her length); tan 19.47 degrees
const breadth = (s, b, L) => b * (1 - Math.exp(-(b > 15 ? (Math.max(0, s) / (0.206 * L)) ** 1.25 : Math.max(0, s) / (ENTRY * L))));          // (the Morrow's bow is the finer one: `water` in carrier-shape.js)

// ships: [[x, z of the stem, half her breadth at the water, her length there, how far astern the wake is drawn], ...]
// bends: with rows close enough together behind her to lie round a corner
export function buildWake(ships, bends = false) {
  const pos = [], sea = [], of = [], idx = []; let end = 0;
  const strip = (X, Z, b, L, rows) => {          // rows: [s, x at one side, its height, x at the other, its height, and how much of a breaking sheet each side is]
    const o = pos.length / 3; rows.forEach(([s, x0, y0, x1, y1, k0 = 0, k1 = 0]) => { pos.push(X + x0, y0, Z + s, X + x1, y1, Z + s); sea.push(x0 + (k0 ? 1000 * k0 : 0), s, b, L, x1 + (k1 ? 1000 * k1 : 0), s, b, L); of.push(0, end, 0, end); });
    for (let j = 0; j < rows.length - 1; j++) { const a = o + j * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  };
  for (const [X, Z, b, L, long] of ships) {
    end = L + long; const inner = s => breadth(s, b, L) + b * 0.25 + 3 + 0.125 * Math.max(0, s), S = [-3, 0, 0.03, 0.07, 0.13, 0.22, 0.35, 0.55, 0.8, 1, 1.4, 2, 3, 4.4, 7].map(k => (k < 0 ? k : k * L)).filter(s => s < L + long && !(bends && s > L)); if (bends) for (let s = L + 40; s < L + long - 20; s += 40) S.push(s); S.push(L + long);
    strip(X, Z, b, L, S.map(s => [s, -inner(s), 1.2, inner(s), 1.2]));
    const from = S.filter(s => s > 0.5 * L && s <= 4.4 * L);
    for (const q of [-1, 1]) strip(X, Z, b, L, from.map(s => { const a = q * Math.max(inner(s), (CUSP - 0.11) * s - 14), c = q * ((CUSP + 0.1) * s + 16); return q > 0 ? [s, a, 1.2, c, 1.2] : [s, c, 1.2, a, 1.2]; }));
    // the wave at the stem, standing against her side: a sheet from the plating down to the water
    const bow = []; for (let i = 0; i <= 9; i++) { const s = 0.25 * L * (i / 9) ** 1.3, t = s / L; bow.push([s, breadth(s, b, L), 1.1 + b * 0.24 * Math.exp(-(((t - 0.045) / 0.075) ** 2)), breadth(s, b, L) + 1.5 + b * 0.1 + s * 0.1, 1.25]); }
    for (const q of [-1, 1]) strip(X, Z, b, L, bow.map(([s, x0, y0, x1, y1]) => (q > 0 ? [s, x0, y0, x1, y1, 1, 0] : [s, -x1, y1, -x0, y0, 0, -1])));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aSea', new THREE.BufferAttribute(new Float32Array(sea), 4)); g.setAttribute('aOf', new THREE.BufferAttribute(new Float32Array(of), 2)); g.setIndex(idx);
  return g;
}

export const MOST = 6;          // ships that can share one mesh of wakes
export const WAKE_VERT = /* glsl */`
attribute vec4 aSea; attribute vec2 aOf; uniform vec3 uWay[${MOST}]; varying vec4 vSea; varying vec4 vWay; varying float vSheet; varying vec3 vAt;
void main() {
  vWay = vec4(uWay[int(aOf.x + 0.5)], aOf.y);          // (whose wake this is: how far she has run, how fast, how much of a wake; and where it ends)
  float s = floor(abs(aSea.x) / 1000.0 + 0.4); vSheet = s; vSea = vec4(aSea.x - sign(aSea.x) * 1000.0 * s, aSea.yzw);
  vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const WAKE_FRAG = /* glsl */`
uniform vec3 uWhite, uHaze; uniform float uHazeB; ${AIR_GLSL}varying vec4 vSea; varying vec4 vWay;
#define uRun vWay.x
#define uPace vWay.y
#define uForce vWay.z
 varying float vSheet; varying vec3 vAt;
${FAR_PARS}
float dot1(vec2 p) { p = mod(p, 256.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dot1(i), dot1(i + vec2(1, 0)), f.x), mix(dot1(i + vec2(0, 1)), dot1(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float x = abs(vSea.x), s = vSea.y, b = vSea.z, L = vSea.w, aft = s - L, h = b * (1.0 - exp(-(b > 15.0 ? pow(max(s, 0.0) / (0.206 * L), 1.25) : max(s, 0.0) / (${ENTRY} * L)))), side = x - h, t = s / L;
  vec2 q = vec2(vSea.x, s - uRun); float px = max(fwidth(q.x), fwidth(q.y));
  float slow = soft(q / 32.0), mid = mix(0.5, soft(q / 8.0 + 3.0 * slow), clamp(1.6 - px * 0.07, 0.0, 1.0)), fine = soft(q / 2.0 + 2.0 * mid), near = clamp(1.6 - px * 0.7, 0.0, 1.0), nearer = clamp(1.4 - px * 2.0, 0.0, 1.0);
  // how much foam there ought to be here
  float want = 0.0, pale = 0.0;
  if (aft < 0.0) {
    float peel = 1.0 + 0.105 * s + 1.5 * (slow - 0.5), thick = 1.1 + b * 0.03 + 0.05 * s;                      // the bow's wave, peeling away from the side
    want = 1.12 * exp(-pow((side - peel) / thick, 2.0)) * exp(-t * 2.4);
    want = max(want, 0.62 * step(0.0, side) * smoothstep(peel + thick, peel - thick, side) * exp(-t * 1.5));      // what it leaves between itself and the ship
    want = max(want, 0.95 * exp(-max(side, 0.0) / (0.9 + 0.012 * s)) * smoothstep(-0.01, 0.03, t));
  } else {
    float wide = b * (0.97 + 0.3 * (1.0 - exp(-aft / (0.4 * L)))) + 0.034 * aft + (slow - 0.5) * (4.0 + 0.02 * aft), in_ = smoothstep(wide + 1.0 + 0.012 * aft, wide - 3.0 - 0.03 * aft, x);
    float old = exp(-aft / (2.3 * L)), boil = exp(-aft / (0.24 * L)); old *= 0.72 + 0.56 * smoothstep(0.3, 0.75, soft(vec2(q.x / 26.0, q.y / 70.0) + 9.0));          // (thick here, open there)
    want = in_ * (0.36 * old + 0.3 * boil + 0.11 * exp(-aft / (5.0 * L)));
    { float w = 2.2 + 0.012 * aft, far_ = w / (w + 0.25 * px); want = max(want, (0.45 + 0.35 * far_) * (0.48 + 0.85 * slow) * exp(-pow((x - wide) / w * far_, 2.0)) * exp(-aft / (2.6 * L))); }                // its two edges, where the side's foam ends up
    want = max(want, 0.5 * exp(-pow((x - b * 1.1 - 0.105 * s) / (3.0 + 0.05 * s), 2.0)) * exp(-t * 1.6));
    pale = in_ * (0.75 * exp(-aft / (3.2 * L)) + 0.2 * boil) * smoothstep(L * 7.5, L * 5.0, s);                        // air beaten into the water: a pale green road
  }
  // the swell she draws: crests in ranks along two lines, one flank to the sky and one in shade
  float cusp = (x - ${CUSP} * s) / (9.0 + 0.055 * s), wave = 0.6667 * uPace * uPace * 0.6405, turn = (x * 0.577 - s * 0.816) * 6.2832 / max(wave, 8.0) + (slow - 0.5) * 1.5;
  float rank = uForce * exp(-cusp * cusp) * smoothstep(0.35, 0.9, t) * exp(-t * 0.55) * smoothstep(4.4, 3.2, t), crest = sin(turn);
  want = max(want, 0.62 * rank * smoothstep(0.55, 1.0, crest) * exp(-t * 0.35));
  { float out_ = uForce * smoothstep(vWay.w, vWay.w * 0.6 + 0.4 * L, s); want *= out_; pale *= out_; rank *= out_; }          // (nothing ends in a line)
  // foam breaks up as it thins: whole near the ship, then lace, then threads drawn out along her way
  float lace = 1.0 - abs(2.0 * mix(0.5, soft(q / 4.0 + 2.5 * mid), near) - 1.0), thread = mix(0.5, soft(vec2(q.x / 2.0, q.y / 16.0) + mid), clamp(1.6 - px * 0.30, 0.0, 1.0));          // (what is smaller than a pixel is only its average: at a slant it came out as rows of dashes)
  float curd = 1.0 - abs(2.0 * mix(0.5, soft(q + 1.7 * fine), nearer) - 1.0);          // (seen from close by: the small stuff)
  float grain = 0.3 * lace + 0.16 * curd + 0.22 * mix(0.5, fine, near) + 0.32 * mix(mid, thread, clamp(aft / L, 0.0, 1.0));
  float foam = smoothstep(1.0 - want * 0.98 - 0.10 * (1.0 - near) * 0.6, 1.34 - want * 0.72 + 0.06 * (1.0 - near), grain + 0.12) * step(0.02, want);
  if (vSheet > 0.0) { float up = fract(vSheet * 0.9999), torn = 0.6 * soft(vec2(s * 0.5 - uRun, up * 3.0 + s * 0.1)) + 0.4 * soft(vec2(s * 2.0 - uRun * 2.0, up * 9.0)); grain = 0.35 + 0.75 * torn; foam = smoothstep(0.2, 0.75, uForce * exp(-t * 8.0) * (1.15 - 0.7 * up) + 0.75 * (torn - 0.42)) * smoothstep(0.0, 0.012, t) * uForce; }
  float a = max(foam * 0.95, max(pale * 0.5 * (0.7 + 0.6 * mid), 0.0)), lift = rank * (1.0 - a);
  vec3 white = uWhite, sea = white * vec3(0.14, 0.5, 0.53);
  vec3 col = mix(sea, white * (0.3 + 0.85 * grain + 0.22 * fine), clamp(foam / max(a, 0.001), 0.0, 1.0));
  // (the ranks: a thin veil, light or dark)
  float veil = lift * crest * crest * 0.22 * smoothstep(0.28, 0.72, 0.6 * mid + 0.4 * mix(0.5, fine, near)); col = mix(crest > 0.0 ? white * vec3(0.45, 0.55, 0.62) : vec3(0.0, 0.004, 0.01), col, a / max(a + veil, 0.001)); a = a + veil;
  float dist = length(vAt - cameraPosition);
  a *= smoothstep(-3.0, 0.5, s) * (1.0 - cloudInFront(dist)); if (a < 0.004) discard;
  gl_FragColor = vec4(mix(uHaze, col, airLeft(uHazeB * dist * airShare(cameraPosition.y, 0.0), dist)), min(a, 1.0));
}`;
// Foam is as white as the sea's own whitecaps (src/shaders.js): it lies flat, so a low sun hardly lights it. Asked once a frame.
const WHITE = { value: new THREE.Vector3(0.7, 0.7, 0.7) };
export function foamLight() {
  const u = game.world?.bgPass?.u; if (!u?.uSunE || !u.uAmbSky) return WHITE.value; const y = 0.03 + 0.25 * Math.max(0, u.uSunDir?.value.y ?? game.atmo?.sunDir?.y ?? 0.5);
  return foamSun(WHITE.value, u.uSunE.value, y, u.uSunDir?.value.y ?? 0.5).addScaledVector(u.uAmbSky.value, 1.5).multiplyScalar(0.76).addScalar(0.004);
}
export function wakeMaterial(far) {
  return new THREE.ShaderMaterial({ uniforms: { ...far, uWhite: WHITE, uWay: { value: Array.from({ length: MOST }, () => new THREE.Vector3(0, 12, 1)) } }, vertexShader: WAKE_VERT, fragmentShader: WAKE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
}
// how much of a wake there is at this speed (m/s): none lying still, all of it from 11 on
export const force = v => { const t = Math.min(1, Math.max(0, (v - 0.8) / 10)); return t * (2 - t); };
// The way a ship has come: her heading at every STEP metres of it, for as far back as her wake is drawn. Headings, not places, so
// the world may be shifted under it (Flight.shift). `back` is how far astern of her middle her stern is.
const STEP = 24, wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Course {
  constructor(back, long) { this.back = back; const n = this.n = Math.ceil(long / STEP) + 2; this.h = new Float64Array(n); this.px = new Float64Array(n + 1); this.pz = new Float64Array(n + 1); this.ph = new Float64Array(n + 1); this.bend = 0; this.run = 0; this.rest(); }
  // (the swell's length goes by her speed; one that is slowing down leaves the swell she has made)
  pace(speed) { if (!(speed < this.fast && speed > 0 && speed < this.fast * 0.8)) this.fast = speed; return this.fast; }
  rest() { this.fresh = true; this.fast = 0; }          // she is somewhere new: no way behind her
  go(x, z, heading) {
    if (!this.fresh && Math.abs(wrapPi(heading - this.now)) > 0.06) this.rest();          // (no ship turns so far in a frame: this is another one, put in her place)
    const went = this.fresh ? 0 : Math.hypot(x - this.x, z - this.z); this.x = x; this.z = z;
    if (this.fresh) { this.fresh = false; this.now = heading; this.h.fill(heading); this.at = 0; this.part = 0; }
    this.now += wrapPi(heading - this.now); if (went > 60) return;          // (carried there with the whole world)
    this.run = (this.run + went) % ROUND_RUN; this.part += went;
    while (this.part >= STEP) { this.part -= STEP; this.at = (this.at + 1) % this.n; this.h[this.at] = this.now; }
  }
  // Where the water lies that she has been through, seen from her middle with her heading taken as `from`: px, pz, ph
  lay(from) {
    const { px, pz, ph, h, n } = this; let x = 0, z = 0, was = this.now - from, most = 0, S = Math.sin(was), K = Math.cos(was);
    for (let i = 0; i <= n; i++) {
      const a = i ? h[(this.at - i + 1 + n * 2) % n] - from : was, d = i ? (i === 1 ? this.part : STEP) : 0, s0 = S, k0 = K; if (a !== was) { S = Math.sin(a); K = Math.cos(a); was = a; }
      x += (S + s0) / 2 * d; z += (K + k0) / 2 * d; px[i] = x + S * this.back; pz[i] = z + K * this.back; ph[i] = a; most = Math.max(most, Math.abs(a - ph[0]));
    }
    this.bend = most;
  }
}
// Bend a wake laid out straight (base: its places, sea: aSea) along the course into out, from vertex o on; stem: z of her stem, X, Z: where she is
export function bendWake(out, o, base, sea, n, C, stem, X = 0, Z = 0) {
  const { px, pz, ph, part } = C, last = C.n, L = sea[3]; let was = NaN, c = 0, q = 0;
  for (let v = 0; v < n; v += 2) {          // (two to a row)
    const s = sea[v * 4 + 1], a = s - L; let x, z, h, tight = 0;
    if (a <= 0) h = ph[0];
    else {
      const i = a < part ? 0 : Math.min(last - 1, 1 + Math.floor((a - part) / STEP)), t = Math.min(1, i ? (a - part) / STEP - i + 1 : a / Math.max(part, 1e-6)), lo = Math.max(0, i - 1), hi = Math.min(last, i + 2);
      x = px[i] + (px[i + 1] - px[i]) * t; z = pz[i] + (pz[i + 1] - pz[i]) * t; h = ph[i] + (ph[i + 1] - ph[i]) * t; tight = (ph[lo] - ph[hi]) / (STEP * (hi - lo));
    }
    if (h !== was) { was = h; c = Math.cos(h); q = Math.sin(h); } if (a <= 0) { x = q * (stem + s); z = c * (stem + s); }
    for (let k = v; k < v + 2; k++) {          // (inside a tight turn the arms of her swell would cross themselves: they are drawn together there)
      let w = base[k * 3]; if (w * tight < -0.7) w = -0.7 / tight;
      const j = (o + k) * 3; out[j] = X + x + c * w; out[j + 1] = base[k * 3 + 1]; out[j + 2] = Z + z - q * w;
    }
  }
}
// The wake of one ship by itself (the Ironwake, the Hollowtide): b half her breadth at the water, L her length there, stem where on her
// the stem is (z). sail(x, z, heading, speed) every frame. An empty speck until it is first wanted.
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
export function shipWake(far, b, L, stem, long) {
  const w = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), wakeMaterial(far)), C = new Course(L + stem, long); let base = null, bent = false;
  w.name = 'wake of a ship'; w.visible = false; w.frustumCulled = false; w.renderOrder = 3; w.matrixAutoUpdate = w.matrixWorldAutoUpdate = false;
  w.course = C;
  w.sail = (x, z, heading, speed) => {
    w.visible = speed > 1; if (!w.visible) { C.rest(); return; } if (!base) { w.geometry = buildWake([[0, stem, b, L, long]], true); base = w.geometry.attributes.position.array.slice(); }
    C.go(x, z, heading); C.lay(C.now); foamLight();
    const g = w.geometry.attributes, bend = C.bend > 0.003; if (bend || bent) { bent = bend; bendWake(g.position.array, 0, base, g.aSea.array, g.position.count, C, stem); g.position.needsUpdate = true; }
    w.material.uniforms.uWay.value[0].set(C.run, C.pace(speed), force(speed));
    w.matrixWorld.compose(_p.set(x, 0, z), _q.setFromAxisAngle(UP, heading), _s);
  };
  return w;
}
// The wakes of a fleet of small ships, up to MOST of them, in one mesh laid out in the world. Every frame: begin(), then
// add(ship, x, z, heading, speed, [half her breadth, length, z of the stem, how far astern]) for each, then finish().
export function fleetWake(far) {
  const VERTS = 200, INDEX = 540, g = new THREE.BufferGeometry(), dyn = (n, k) => new THREE.BufferAttribute(new Float32Array(MOST * VERTS * k), k).setUsage(n);
  const pos = dyn(THREE.DynamicDrawUsage, 3), sea = dyn(THREE.StaticDrawUsage, 4), of = dyn(THREE.StaticDrawUsage, 2), idx = new THREE.BufferAttribute(new Uint16Array(MOST * INDEX), 1);
  g.setAttribute('position', pos); g.setAttribute('aSea', sea); g.setAttribute('aOf', of); g.setIndex(idx); g.setDrawRange(0, 0);
  const w = new THREE.Mesh(g, wakeMaterial(far)), shapes = new Map(), slot = new Array(MOST).fill(null), ways = new Map(); let n = 0, frame = 0;
  w.name = 'wakes of the fleet'; w.visible = false; w.frustumCulled = false; w.renderOrder = 3; w.matrixAutoUpdate = w.matrixWorldAutoUpdate = false;
  w.begin = () => { n = 0; frame++; };
  w.add = (ship, x, z, heading, speed, size) => {
    if (n >= MOST) return; let S = shapes.get(size);
    if (!S) { const a = buildWake([[0, size[2], size[0], size[1], size[3]]], true); S = { pos: a.attributes.position.array, sea: a.attributes.aSea.array, of: a.attributes.aOf.array, idx: a.index.array, n: a.attributes.position.count }; shapes.set(size, S); }
    let C = ways.get(ship); if (!C || C.size !== size) { C = new Course(size[1] + size[2], size[3]); C.size = size; ways.set(ship, C); } if (C.seen !== frame - 1) C.rest(); C.seen = frame;
    if (slot[n] !== S) {          // (another sort of ship than was in this place: what does not change from frame to frame)
      slot[n] = S; sea.array.set(S.sea, n * VERTS * 4); for (let i = 0; i < S.n; i++) { of.array[(n * VERTS + i) * 2] = n; of.array[(n * VERTS + i) * 2 + 1] = S.of[i * 2 + 1]; }
      for (let i = 0; i < INDEX; i++) idx.array[n * INDEX + i] = n * VERTS + (i < S.idx.length ? S.idx[i] : 0); sea.needsUpdate = of.needsUpdate = idx.needsUpdate = true;
    }
    C.go(x, z, heading); C.lay(0); bendWake(pos.array, n * VERTS, S.pos, S.sea, S.n, C, size[2], x, z); w.material.uniforms.uWay.value[n].set(C.run, C.pace(speed), force(speed)); n++;
  };
  w.finish = () => { w.visible = n > 0; g.setDrawRange(0, n * INDEX); if (n) { pos.needsUpdate = true; foamLight(); } };
  w.room = [VERTS, INDEX]; w.count = () => n;
  return w;
}
