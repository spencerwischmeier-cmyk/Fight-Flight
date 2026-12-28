// The people on the Morrow's deck: about fifty figures in the colours of their trades, one shape drawn that many times in one draw
// call. The shape's limbs bend in the shader (src/carrier-deck-look.js, CREW); here is only who stands where, and what each does
// from moment to moment. All of it comes from the clock and from the moments of the catapult (`stage.shot`: seconds since it was
// fired, negative before) and of the wire (`stage.trap`, `stage.free`), so nothing has to be kept or put back.
import * as THREE from 'three';
import { DECK, portAt, runX } from './carrier-shape.js';
import { Kit, kitSpeck } from './carrier-deck-shape.js';

const Y = DECK.y, DEG = Math.PI / 180, CLOTHES = 250;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const JERSEY = { yellow: [0.50, 0.33, 0.025], green: [0.055, 0.215, 0.085], blue: [0.035, 0.09, 0.30], purple: [0.18, 0.055, 0.25], red: [0.40, 0.042, 0.030], brown: [0.19, 0.105, 0.055], white: [0.52, 0.52, 0.49] };

// One of them, standing, front toward -z: 1.8 m with boots and helmet on. `far`: the same man in a fifth of the faces.
export function crewShape(far = false) {
  const K = new Kit(), TROUSERS = [0.050, 0.055, 0.069], BOOT = [0.024, 0.02, 0.017], GLOVE = [0.13, 0.11, 0.075], SKIN = [0.36, 0.215, 0.145], VEST = [0.62, 0.62, 0.62], ONE = [1, 1, 1], TAPE = [1.9, 1.9, 1.8], BLACK = [0.03, 0.03, 0.032];
  const part = (limb, low, side) => { K.tag = [limb, low, side, 0]; return K; }, oval = (P, col, kind, n, flat = 0.66) => {          // a limb or body: rings [y, breadth, forward] one over another, oval
    if (far) n = Math.max(4, Math.ceil(n * 0.45));
    for (let k = 0; k < P.length - 1; k++) { const [y0, r0, z0 = 0] = P[k], [y1, r1, z1 = 0] = P[k + 1]; let last = null; for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), ny = (r0 - r1) / (Math.hypot(y1 - y0, r0 - r1) || 1), nn = [c * 0.9, ny, -s], e = [K.corner([c * r0, y0, z0 - s * r0 * flat], nn, col, kind), K.corner([c * r1, y1, z1 - s * r1 * flat], nn, col, kind)]; if (last) K.idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e; } }
  };
  if (far) {
    part(0, 0, 0); oval([[0.80, 0.16], [0.97, 0.182]], TROUSERS, 0, 10, 0.74); oval([[0.95, 0.19], [1.40, 0.225], [1.53, 0.09]], ONE, CLOTHES, 10, 0.72); oval([[1.06, 0.20], [1.36, 0.232], [1.5, 0.13]], VEST, CLOTHES, 10, 0.88); K.box(0, 1.14, 0.2, 0.26, 0.27, 0.08, [0.5, 0.5, 0.48], 0);
    for (const s of [-1, 1]) {
      part(s < 0 ? 1 : 2, 0, s); K.at(s * 0.235, 0, 0, 0); oval([[1.12, 0.062], [1.49, 0.08]], ONE, CLOTHES, 8, 1); part(s < 0 ? 1 : 2, 1, s); oval([[0.72, 0.035], [0.87, 0.045]], GLOVE, 0, 8, 1); oval([[0.87, 0.05], [1.15, 0.06]], ONE, CLOTHES, 8, 1);
      part(s < 0 ? 3 : 4, 0, s); K.at(s * 0.1, 0, 0, 0); oval([[0.45, 0.088], [0.93, 0.12]], TROUSERS, 0, 8, 1); part(s < 0 ? 3 : 4, 1, s); oval([[0.1, 0.08], [0.48, 0.09]], TROUSERS, 0, 8, 1); K.box(0, 0, -0.045, 0.11, 0.13, 0.28, BOOT, 0, 0.8);
    }
    K.at(); part(5, 0, 0); oval([[1.48, 0.06], [1.6, 0.085]], SKIN, 0, 8, 1.1); oval([[1.58, 0.115], [1.70, 0.128], [1.80, 0.10], [1.85, 0.01]], ONE, CLOTHES, 12, 1.14); K.box(0, 1.64, -0.125, 0.2, 0.08, 0.06, BLACK, 0, 0.94);
    return K.done();
  }
  // a jersey, creased where he bends; over it the float coat, rolls of it one over another, its collar, its bands of tape, pouches; a pack behind
  part(0, 0, 0); oval([[0.80, 0.158], [0.90, 0.176], [0.985, 0.182]], TROUSERS, 0, 10, 0.74); oval([[0.95, 0.186], [1.0, 0.195], [1.06, 0.18], [1.2, 0.19], [1.4, 0.218], [1.47, 0.19], [1.53, 0.075]], ONE, CLOTHES, 10, 0.7);
  oval([[1.05, 0.172], [1.07, 0.206], [1.12, 0.216], [1.165, 0.203], [1.21, 0.222], [1.27, 0.226], [1.315, 0.211], [1.36, 0.229], [1.43, 0.222], [1.49, 0.165], [1.515, 0.09]], VEST, CLOTHES, 10, 0.88); oval([[1.225, 0.229], [1.262, 0.231]], TAPE, CLOTHES, 10, 0.90); oval([[1.485, 0.115], [1.515, 0.135], [1.555, 0.118], [1.56, 0.09]], [0.5, 0.5, 0.5], CLOTHES, 10, 0.95);
  for (const s of [-1, 1]) { K.face([[s * 0.075 - 0.02, 1.275, -0.207], [s * 0.075 - 0.02, 1.43, -0.200], [s * 0.075 + 0.02, 1.43, -0.200], [s * 0.075 + 0.02, 1.275, -0.207]], TAPE, CLOTHES); K.box(s * 0.105, 1.085, -0.205, 0.095, 0.115, 0.055, [0.44, 0.44, 0.44], CLOTHES, 0.88); }
  K.box(0, 1.13, 0.195, 0.25, 0.27, 0.085, [0.5, 0.5, 0.48], 0, 0.86).box(0, 1.2, 0.245, 0.14, 0.09, 0.02, [0.12, 0.12, 0.12], 0).box(0.02, 1.33, -0.2, 0.012, 0.13, 0.014, BLACK, 0); oval([[0.985, 0.194], [1.03, 0.192]], BLACK, 0, 10, 0.72);
  for (const s of [-1, 1]) {
    // an arm: the shoulder rounded over, the sleeve in folds at the elbow, a glove with its cuff, fingers and a thumb
    part(s < 0 ? 1 : 2, 0, s); K.at(s * 0.235, 0, 0, 0); oval([[1.11, 0.060], [1.16, 0.069], [1.22, 0.064], [1.32, 0.074], [1.42, 0.083], [1.475, 0.071], [1.515, 0.025]], ONE, CLOTHES, 6, 1);
    part(s < 0 ? 1 : 2, 1, s); oval([[0.875, 0.045], [0.92, 0.055], [1.0, 0.053], [1.07, 0.062], [1.14, 0.063], [1.165, 0.04]], ONE, CLOTHES, 6, 1); oval([[0.70, 0.026, -0.022], [0.745, 0.043, -0.018], [0.80, 0.049, -0.008], [0.845, 0.04], [0.90, 0.055]], GLOVE, 0, 5, 0.62); K.box(-s * 0.035, 0.755, -0.045, 0.024, 0.075, 0.03, GLOVE, 0, 0.8);
    // a leg: trousers that bag at the knee and over the boot, a pocket on the thigh; boots with a heel and a toe
    part(s < 0 ? 3 : 4, 0, s); K.at(s * 0.1, 0, 0, 0); oval([[0.44, 0.080], [0.50, 0.094], [0.56, 0.088], [0.72, 0.106], [0.86, 0.118], [0.95, 0.105]], TROUSERS, 0, 7, 1.04); K.box(s * 0.094, 0.62, 0, 0.035, 0.16, 0.13, [0.042, 0.046, 0.058], 0, 0.9);
    part(s < 0 ? 3 : 4, 1, s); oval([[0.115, 0.066], [0.15, 0.088], [0.21, 0.080], [0.34, 0.086], [0.43, 0.092], [0.49, 0.084]], TROUSERS, 0, 7, 1.06); oval([[0.03, 0.054, 0.02], [0.17, 0.052, 0.012]], BOOT, 0, 6, 1.25); K.box(0, 0, -0.035, 0.108, 0.03, 0.30, [0.012, 0.012, 0.012], 0, 1).box(0, 0.03, -0.095, 0.10, 0.072, 0.165, BOOT, 0, 0.72);
  }
  K.at(); part(5, 0, 0); oval([[1.46, 0.055, 0.01], [1.545, 0.058, 0.005], [1.575, 0.072, -0.012], [1.635, 0.088, -0.006], [1.72, 0.09]], SKIN, 0, 8, 1.12); K.box(0, 1.60, -0.108, 0.026, 0.045, 0.03, SKIN, 0, 0.6);
  oval([[1.60, 0.104, 0.022], [1.64, 0.120, 0.014], [1.70, 0.126, 0.008], [1.76, 0.120, 0.006], [1.81, 0.094, 0.006], [1.84, 0.055, 0.006], [1.85, 0.001, 0.006]], ONE, CLOTHES, 10, 1.14); oval([[1.695, 0.129, 0.008], [1.728, 0.128, 0.007]], BLACK, 0, 10, 1.14); K.box(0, 1.775, 0.125, 0.09, 0.03, 0.02, TAPE, CLOTHES);
  for (const s of [-1, 1]) { K.box(s * 0.116, 1.555, 0.012, 0.062, 0.125, 0.10, [0.05, 0.05, 0.052], 0, 0.72); K.bar([s * 0.10, 1.57, -0.02], [s * 0.012, 1.52, -0.085], 0.006, BLACK, 0, 3); } K.box(0, 1.65, -0.132, 0.185, 0.072, 0.05, BLACK, 0, 0.92).box(0, 1.660, -0.142, 0.158, 0.052, 0.036, [0.10, 0.065, 0.02], 2, 0.94);          // cups, a microphone, goggles in their frame
  return K.done();
}

// Who, where and what: [jersey, x, z, which way he looks (degrees from the bow, to starboard), what he does, more]
const C = DECK.cat, stopZ = DECK.wires[2] - 92, stopX = runX(stopZ), L = portAt(94);
export const PEOPLE = [
  // (they stand where the film's cameras see them and never between one and the aircraft: /home/claude/run/cameras.md, REPLAY's numbers)
  ['yellow', 0.4, C.z - 8.2, 80, 'shooter'], ['yellow', C.x + 7.4, C.z - 5.2, 190, 'director'], ['green', C.x + 2.6, C.z + 1.2, -120, 'runner', C.x + 9.4, C.z + 3.4, 1.05], ['green', C.x - 2.5, C.z - 4.2, 120, 'runner', -5.0, C.z - 6.2, 0.95],
  ['white', C.x + 8.8, C.z + 7.6, -60, 'thumb'], ['white', C.x - 7.6, C.z + 11.4, 55, 'thumb'], ['green', C.x + 9.6, C.z + 0.6, -95, 'kneel'], ['green', -3.4, C.z - 11.5, 80, 'kneel'], ['red', C.x + 10.4, C.z + 10.8, -50, 'kneel'], ['green', 0.2, -67.6, 150, 'watch'],
  ['white', L - 1.2, 95.4, 172, 'paddles'], ['white', L - 2.6, 94.6, 168, 'paddles'], ['white', L - 3.9, 95.8, 165, 'watch'], ['green', L - 1.4, 91.5, 160, 'kneel'], ['white', L - 4.4, 92.8, 160, 'watch'],
  ['yellow', stopX + 9.5, stopZ - 26, 150, 'beckon'], ['green', stopX + 17.5, stopZ + 6, -80, 'hook', stopX + 3.2, stopZ + 5.4], ['blue', stopX + 19, stopZ + 2, -90, 'watch'], ['yellow', stopX + 18.6, stopZ + 12, -100, 'watch'],
  ['brown', 19.4, -31.5, 60, 'kneel'], ['brown', 21.0, -14.6, 40, 'work'], ['purple', 20.0, -21.6, 70, 'work'], ['blue', 17.4, -23.2, 130, 'talk'], ['blue', 18.4, -22.9, -120, 'talk'], ['red', 18.6, -10.6, 100, 'work'], ['red', 17.2, -13.8, 20, 'talk'], ['green', 20.6, 0.4, 30, 'work'], ['brown', 21.0, -46.6, 50, 'work'],
  ['blue', 17.2, 6.0, 10, 'walk', 16.6, 44.0, 0], ['red', 18.6, 15.0, 95, 'work'], ['red', 18.5, 18.8, 80, 'talk'], ['red', 17.6, 19.4, -100, 'talk'], ['yellow', 16.6, 28.0, -95, 'walk', 16.4, -9.0, 31], ['white', 19.4, 33.4, -90, 'fold'], ['green', 18.8, 34.2, -88, 'fold'], ['red', 17.0, 48.6, -70, 'fold'], ['red', 16.9, 52.0, -80, 'watch'],
  ['blue', 16.4, 63.6, 30, 'work'], ['blue', 17.4, 68.0, -90, 'walk', 16.2, 104.0, 13], ['purple', 17.4, 96.6, 60, 'work'], ['brown', 17.8, 103.0, 50, 'kneel'], ['brown', 19.6, 118.6, 50, 'work'], ['blue', 22.8, 129.2, -60, 'talk'], ['blue', 21.9, 128.6, 100, 'talk'], ['green', 16.8, 88.0, -80, 'fold'],
  // with the aircraft under tow: who walks ahead and beckons the tug on, a man at each wing, one at the tail with the chocks, the driver. Their places are reckoned from the aircraft
  ['yellow', -3.6, -16.4, 0, 'tow'], ['blue', -3.95, 2.2, 0, 'tow'], ['blue', 4.1, 2.6, 0, 'tow'], ['brown', 1.7, 10.4, 0, 'tow'], ['blue', 0, -12.32, 0, 'drive'],
  ['brown', -31.2, 37.8, -100, 'work'], ['blue', -30.0, 45.2, 60, 'watch'], ['red', -29.6, 42.8, -60, 'work'], ['brown', -6.0, -112.0, 200, 'work'], ['green', -5.2, -96.0, 130, 'walk', -4.4, -126.0, 47], ['blue', -4.6, -88.4, 60, 'talk'], ['green', -3.7, -88.0, -110, 'talk'],
];

// The figures' numbers, laid out afresh every frame (54 of them: about a twentieth of a millisecond). The nine nearest the camera
// are drawn with folds and fingers, the rest as the same man in a fifth of the faces; the shadows are one list of all.
const FIRST = PEOPLE.findIndex(p => p[4] === 'tow'), NEAR = 9, NEAR_M = 60, KEYS = ['at', 'pose', 'arms', 'legs', 'tone'];
export class Crew {
  constructor(material, shade) {
    const n = PEOPLE.length; this.n = n; this.off = new Float32Array(n); this.best = new Float32Array(NEAR); 
    const set = (count, name) => {
      const g = new THREE.InstancedBufferGeometry(), o = { g, n: 0 }; g.instanceCount = 0; const attr = (k, w) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * w), w); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
      o.at = attr('iAt', 4); o.pose = attr('iPose', 4); o.arms = attr('iArms', 4); o.legs = attr('iLegs', 3); o.tone = attr('iTone', 3);
      o.mesh = new THREE.Mesh(g, material); o.mesh.name = name; o.mesh.frustumCulled = false; o.mesh.visible = false; o.mesh.matrixAutoUpdate = o.mesh.matrixWorldAutoUpdate = false; return o;
    };
    this.near = set(NEAR, 'deck crew near'); this.rest = set(n, 'deck crew'); for (const o of [this.near, this.rest]) { const s = kitSpeck(true); for (const k in s.attributes) o.g.setAttribute(k, s.attributes[k]); o.g.setIndex(s.index); }      // (until build())
    this.mesh = this.rest.mesh; this.close = this.near.mesh; this.g = this.rest.g;
    this.hue = PEOPLE.map(([who], i) => { const c = JERSEY[who], k = 0.74 + 0.3 * ((i * 0.618) % 1), grey = 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2], old = 0.12 + 0.26 * ((i * 0.377) % 1); return c.map(x => (x + (grey * 1.1 - x) * old) * k); });          // (washed and bleached by the sun: no two alike)
    const s = new THREE.InstancedBufferGeometry(), attr = (k, w, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); a.setUsage(THREE.DynamicDrawUsage); s.setAttribute(k, a); return a; }; s.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1]), 3)); s.setIndex([0, 1, 2, 0, 2, 3]); this.at = attr('iAt', 4, n + 1); this.pose = attr('iPose', 4, n + 1); s.instanceCount = n + 1;          // (one more: what is under tow)
    this.shade = new THREE.Mesh(s, shade); this.shade.name = 'crew shadows'; this.shade.frustumCulled = false; this.shade.visible = false; this.shade.renderOrder = -0.5; this.shade.matrixAutoUpdate = this.shade.matrixWorldAutoUpdate = false;
  }
  build() { for (const [o, far, most] of [[this.near, false, NEAR], [this.rest, true, this.n]]) { const s = crewShape(far); for (const k of ['position', 'normal', 'aCol', 'aLimb']) o.g.setAttribute(k, s.attributes[k]); o.g.setIndex(s.index); o.mesh.triangles = s.index.count / 3 * most; } this.triangles = this.close.triangles + this.mesh.triangles * (this.n - NEAR) / this.n; }
  // How far off (squared) the ninth nearest of them stands: up to there they are drawn in full
  _reach(eye) {
    const { off, best } = this; if (!eye) { off.fill(1e9); return -1; } best.fill(NEAR_M * NEAR_M);
    for (let i = 0; i < this.n; i++) { const P = PEOPLE[i], d = off[i] = (P[1] - eye.x) ** 2 + (P[2] - eye.z) ** 2 + (Y - eye.y) ** 2; if (d < best[NEAR - 1]) { let k = NEAR - 1; while (k > 0 && best[k - 1] > d) { best[k] = best[k - 1]; k--; } best[k] = d; } }
    return best[NEAR - 1];
  }
  // `stage`: { shot, stand (somebody is on the catapult), jet: [x, z] in the ship's metres, trap (seconds since the wire), free (seconds since it let go), coming (metres off, or Infinity) }
  // `seen(x, y, z)`, in the ship's metres: is he in the picture? (his shadow is laid either way: it reaches further than he does)
  update(now, stage, eye = null, seen = null) {
    const T = stage.shot, on = stage.stand, A = this.near, F = this.rest; A.n = F.n = 0; const m2 = this._reach(eye);
    for (let i = 0; i < this.n; i++) {
      const [, x0, z0, look, what, x1, z1, when] = PEOPLE[i], q = i * 1.7, slow = Math.sin(now * 0.5 + q), nod = Math.sin(now * 1.9 + q);
      let x = x0, z = z0, yaw = -look * DEG, lean = 0.10, down = 0, head = 0.25 * slow, la = 0.06, lb = 0.42, ra = 0.02, rb = 0.36, ll = 0.05 + 0.09 * Math.sin(q * 2.1), rl = -0.05 - 0.07 * Math.cos(q * 1.3), knee = 0.10 * Math.sin(q * 3.7);
      const face = (tx, tz) => Math.atan2(-(tx - x), -(tz - z));
      // everybody leans into the wind that comes over the bow: forward if he looks that way, back if he looks aft
      lean = 0.03 + 0.10 * Math.cos(yaw);
      const run = (ax, az, bx, bz, t, long) => { const k = clamp(t / long, 0, 1); x = mix(ax, bx, k); z = mix(az, bz, k); if (k > 0 && k < 1) { yaw = Math.atan2(-(bx - ax), -(bz - az)); const p = now * 11 + q; ll = 0.75 * Math.sin(p); rl = -ll; knee = 1.1 * Math.cos(p); la = -0.7 * Math.sin(p); ra = -la; lb = rb = 1.3; lean = 0.34; head = 0; return true; } return false; };
      // a walk of 1.35 m a second, the feet in step with the ground
      const step = far => { const p = far * 4.1 + q; ll = 0.42 * Math.sin(p); rl = -ll; knee = 0.75 * Math.cos(p); la = -0.36 * Math.sin(p); ra = -la; lb = rb = 0.45; lean += 0.05; };
      if (what === 'tow' || what === 'drive') {
        const W = stage.tow, c = Math.cos(W.yaw), s = Math.sin(W.yaw), a = x0 + (what === 'tow' ? 0.1 * slow : 0); x = W.x + a * c + z0 * s; z = W.z - a * s + z0 * c; yaw = W.yaw;
        if (what === 'drive') { ll = 1.5; rl = 1.42; knee = 0.5; la = 0.95 + 0.05 * nod; ra = 1.0; lb = 0.35; rb = 0.3; lean = -0.04; head = W.go < 0 ? 2.2 : 0.3 * slow; }
        else { if (W.go < 0) yaw += Math.PI; if (W.go) step(W.far); if (i === FIRST) { yaw += W.go ? 0 : Math.PI; if (W.go) { ra = 1.5 + 0.25 * nod; rb = 1.0 + 0.4 * nod; head = 0.9; } else { la = ra = 2.0; lb = rb = 1.1; } } else if (x0 < -3 || x0 > 3) head += x0 < 0 ? -0.5 : 0.5; }
      }
      else if (what === 'walk') {          // to somewhere, a while there, and back
        const far = Math.hypot(x1 - x0, z1 - z0), go = far / 1.35, all = 2 * go + 44, t = (now + when) % all, there = t - go - 24, k = t < go ? t / go : there < 0 ? 1 : there < go ? 1 - there / go : 0; x = mix(x0, x1, k); z = mix(z0, z1, k);
        if (k > 0 && k < 1) { yaw = t < go ? Math.atan2(-(x1 - x0), -(z1 - z0)) : Math.atan2(x1 - x0, z1 - z0); step(k * far); } else { yaw += k * 1.9; la = 0.5; lb = 1.5; ra = 0.4 + 0.4 * Math.max(0, nod); rb = 1.6; }
      }
      else if (what === 'kneel') { down = 1; lean = 0.22; la = 0.75; lb = 0.5; ra = 0.5; rb = 0.9; }
      else if (what === 'work') { const w = 0.5 + 0.5 * Math.sin(now * 2.1 + q); lean = 0.42 + 0.06 * slow; la = 0.9 + 0.2 * w; lb = 0.5 + 0.4 * w; ra = 1.0 - 0.2 * w; rb = 0.9 - 0.4 * w; ll = 0.2; rl = -0.16; knee = 0.25; head = 0; }
      else if (what === 'talk') { ra = 0.5 + 0.45 * Math.max(0, nod); rb = 1.2 + 0.3 * nod; la = 0.15; lb = 0.9; }
      else if (what === 'fold') { la = ra = 0.42; lb = rb = 1.75; ll = 0.02; rl = -0.02; }
      else if (what === 'watch') { la = -0.1; lb = 0.7; ra = 0.1 + 0.05 * nod; if (stage.jet && Math.hypot(stage.jet[0] - x, stage.jet[1] - z) < 160) head = clamp(Math.atan2(Math.sin(face(...stage.jet) - yaw), Math.cos(face(...stage.jet) - yaw)), -1.2, 1.2); }
      else if (what === 'thumb') { yaw = on || T > -9 ? face(C.x, C.z) : yaw; down = T > -3 && T < 4 ? smooth(-2.6, -1.9, T) * (1 - smooth(2.6, 3.4, T)) : 0; ra = T > -1.6 && T < 0.6 ? 2.7 : 0.3; rb = 0.2; la = 0.3; lb = 0.9; }
      else if (what === 'director') { yaw = on ? face(C.x, C.z - 5) : yaw; if (on && T < -0.5) { const w = Math.sin(now * 3.4); la = 1.75 + 0.1 * w; ra = 1.75 - 0.1 * w; lb = 0.7 + 0.65 * w; rb = 0.7 + 0.65 * w; } else if (T < 2.4 && T > -9) { la = 0.2; ra = 2.0 * (1 - smooth(1.4, 2.4, T)); down = smooth(-0.5, 0, T) * (1 - smooth(1.6, 2.4, T)); } }
      else if (what === 'shooter') {          // he salutes, goes down on one knee, touches the deck and points along it; it fires; he follows it with his arm, then stands
        yaw = on || T < 3 ? face(C.x, C.z - 8) : yaw;
        if (T > -1.5 && T < 4.5) { const k = smooth(-1.1, -0.45, T), up = smooth(2.8, 3.8, T); down = k * (1 - up); const p = smooth(-0.3, 0.05, T); lean = 0.10 + 0.42 * k * (1 - up) * (1 - 0.6 * p); yaw = mix(yaw, 0, p); ra = mix(mix(2.2, 0.75, k), 1.62, p) * (1 - up) + 0.2 * up; rb = mix(1.6 * (1 - k), 0.02, p); la = 0.5; lb = 1.2; head = 0; }
        else if (on) { ra = 2.75; rb = 0.35 * Math.sin(now * 13); la = 0.1; lb = 0.3; } else { la = ra = 0.35; lb = rb = 1.4; }
      } else if (what === 'runner') {          // under the aircraft until it is made fast, then out from under it, bent low
        const t = T + 2.75 - when; if (T > -9 && (on || T < 8)) { if (t <= 0) { down = 1; lean = 0.55; la = 1.1; lb = 0.4; ra = 1.3; rb = 0.3 + 0.2 * nod; yaw = face(C.x, z); } else if (!run(x0, z0, x1, z1, t, 1.7)) { down = smooth(1.7, 2.1, t) * (1 - smooth(6, 7, t)); yaw = face(C.x, C.z - 6); ra = t < 4 ? 2.5 : 0.4; rb = 0.2; lean = 0.2; } } else { x = x1; z = z1; }
      } else if (what === 'paddles') { const near = stage.coming < 1500; ra = 0.62; rb = 1.95; la = near && i % 2 ? 2.8 : 0.35; lb = near && i % 2 ? 0.1 : 1.3; head = 0.1 * slow; if (stage.trap >= 0 && stage.trap < 6 && stage.jet) yaw = face(...stage.jet); }
      else if (what === 'beckon') { if (stage.trap > 0.5 && stage.trap < 14 && stage.jet) { yaw = face(...stage.jet); const w = Math.sin(now * 3.1); if (stage.free < 0) { la = ra = 2.6; lb = rb = 0.1; } else { la = ra = 1.7; lb = 0.8 + 0.7 * w; rb = 0.8 + 0.7 * w; } } else { la = ra = 0.4; lb = rb = 1.6; } }
      else if (what === 'hook') { const t = stage.trap > 0 ? stage.trap - 3.0 : -1; if (t > 0 && t < 12) { if (!run(x0, z0, x1, z1, t, 2.6)) { if (t < 5.2) { yaw = face(stopX, stopZ); ra = 2.4; rb = 0.5 * Math.sin(now * 8); lean = 0.3; } else run(x1, z1, x0, z0, t - 5.2, 3); } } else down = 1; }
      const y = Y + (what === 'paddles' || (x < L && z > 90 && z < 98) ? -0.35 : what === 'drive' ? 0.30 : 0), c = this.hue[i], O = A.n < NEAR && this.off[i] <= m2 ? A : F;
      this.at.setXYZW(i, x, y, z, yaw); this.pose.setXYZW(i, lean, down, head, q); if (seen && !seen(x, y, z)) continue; const k = O.n++;
      O.at.setXYZW(k, x, y, z, yaw); O.pose.setXYZW(k, lean, down, head, q); O.arms.setXYZW(k, la, lb, ra, rb); O.legs.setXYZ(k, ll, rl, knee); O.tone.setXYZ(k, c[0], c[1], c[2]);
    }
    { const W = stage.tow; this.at.setXYZW(this.n, W.x, Y, W.z, W.yaw); this.pose.setXYZW(this.n, 0, 9, 0, 0); } this.at.needsUpdate = this.pose.needsUpdate = true;
    for (const O of [A, F]) { O.g.instanceCount = O.n; O.mesh.visible = O.mesh.visible && O.n > 0; if (O.n) for (const k of KEYS) O[k].needsUpdate = true; }
  }
}
