// The people on the Morrow's deck: about fifty figures in the colours of their trades, one shape drawn that many times in one draw
// call. The shape's limbs bend in the shader (src/carrier-deck-look.js, CREW); here is only who stands where, and what each does
// from moment to moment. All of it comes from the clock and from the moments of the catapult (`stage.shot`: seconds since it was
// fired, negative before) and of the wire (`stage.trap`, `stage.free`), so nothing has to be kept or put back.
import * as THREE from 'three';
import { DECK, portAt, runX } from './carrier-shape.js';
import { Kit } from './carrier-deck-shape.js';

const Y = DECK.y, DEG = Math.PI / 180, CLOTHES = 250;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const JERSEY = { yellow: [0.50, 0.33, 0.025], green: [0.045, 0.165, 0.06], blue: [0.03, 0.065, 0.21], purple: [0.13, 0.04, 0.18], red: [0.32, 0.03, 0.022], brown: [0.125, 0.068, 0.034], white: [0.42, 0.42, 0.39] };

// One of them, standing, front toward -z: 1.8 m with boots and helmet on.
export function crewShape() {
  const K = new Kit(), TROUSERS = [0.028, 0.032, 0.05], BOOT = [0.02, 0.018, 0.016], GLOVE = [0.09, 0.075, 0.05], SKIN = [0.32, 0.19, 0.13], VEST = [0.6, 0.6, 0.6], ONE = [1, 1, 1];
  const part = (limb, low, side) => { K.tag = [limb, low, side, 0]; return K; }, oval = (P, col, kind, n, flat = 0.66) => {          // a limb or body: rings [y, breadth, forward] one over another, oval
    for (let k = 0; k < P.length - 1; k++) { const [y0, r0, z0 = 0] = P[k], [y1, r1, z1 = 0] = P[k + 1]; let last = null; for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), ny = (r0 - r1) / (Math.hypot(y1 - y0, r0 - r1) || 1), nn = [c * 0.9, ny, -s], e = [K.corner([c * r0, y0, z0 - s * r0 * flat], nn, col, kind), K.corner([c * r1, y1, z1 - s * r1 * flat], nn, col, kind)]; if (last) K.idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e; } }
  };
  part(0, 0, 0); oval([[0.84, 0.165], [0.98, 0.175], [1.2, 0.185], [1.38, 0.215], [1.46, 0.20], [1.52, 0.085]], ONE, CLOTHES, 8); oval([[1.04, 0.19], [1.12, 0.215], [1.36, 0.225], [1.49, 0.14]], VEST, CLOTHES, 8, 0.86); oval([[1.2, 0.222], [1.245, 0.224]], [1.9, 1.9, 1.8], CLOTHES, 8, 0.9); oval([[0.84, 0.172], [0.9, 0.176]], [0.03, 0.03, 0.03], 0, 8, 0.7);          // (a jersey, and the float coat over it)
  K.box(0, 1.16, 0.19, 0.24, 0.24, 0.07, [0.62, 0.62, 0.6], 0); K.box(0.1, 1.18, -0.2, 0.1, 0.13, 0.05, [0.5, 0.5, 0.5], CLOTHES);
  for (const s of [-1, 1]) {
    part(s < 0 ? 1 : 2, 0, s); K.at(s * 0.235, 0, 0, 0); oval([[1.12, 0.056], [1.3, 0.066], [1.45, 0.078], [1.505, 0.04]], ONE, CLOTHES, 5, 1); part(s < 0 ? 1 : 2, 1, s); oval([[0.86, 0.042], [1.0, 0.052], [1.14, 0.057]], ONE, CLOTHES, 5, 1); oval([[0.72, 0.03, -0.01], [0.8, 0.05, -0.01], [0.88, 0.044]], GLOVE, 0, 4, 0.8);
    part(s < 0 ? 3 : 4, 0, s); K.at(s * 0.1, 0, 0, 0); oval([[0.45, 0.078], [0.7, 0.098], [0.93, 0.115]], TROUSERS, 0, 5, 1); part(s < 0 ? 3 : 4, 1, s); oval([[0.1, 0.07], [0.3, 0.075], [0.48, 0.08]], TROUSERS, 0, 5, 1); K.box(0, 0, -0.045, 0.11, 0.13, 0.28, BOOT, 0, 0.8);
  }
  K.at(); part(5, 0, 0); oval([[1.46, 0.055], [1.56, 0.075], [1.66, 0.085], [1.72, 0.085]], SKIN, 0, 6, 1.1);
  oval([[1.58, 0.112, 0.012], [1.68, 0.125, 0.008], [1.77, 0.118, 0.005], [1.83, 0.075], [1.852, 0.001]], ONE, CLOTHES, 8, 1.16);          // helmet, ear cups, goggles
  for (const s of [-1, 1]) K.box(s * 0.118, 1.565, 0.01, 0.05, 0.12, 0.1, [0.03, 0.03, 0.03], 0, 0.8); K.box(0, 1.645, -0.128, 0.19, 0.075, 0.05, [0.03, 0.035, 0.04], 2, 0.94);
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
  ['blue', 17.6, 6.0, 10, 'watch'], ['red', 18.6, 15.0, 95, 'work'], ['red', 18.5, 18.8, 80, 'talk'], ['red', 17.6, 19.4, -100, 'talk'], ['yellow', 17.8, 28.0, -95, 'watch'], ['white', 19.4, 33.4, -90, 'fold'], ['green', 18.8, 34.2, -88, 'fold'], ['red', 17.0, 48.6, -70, 'fold'], ['red', 16.9, 52.0, -80, 'watch'],
  ['blue', 16.4, 63.6, 30, 'work'], ['blue', 17.9, 68.0, -90, 'watch'], ['purple', 17.4, 96.6, 60, 'work'], ['brown', 17.8, 103.0, 50, 'kneel'], ['brown', 19.6, 118.6, 50, 'work'], ['blue', 22.8, 129.2, -60, 'talk'], ['blue', 21.9, 128.6, 100, 'talk'], ['green', 16.8, 88.0, -80, 'fold'],
  ['brown', -31.2, 37.8, -100, 'work'], ['blue', -30.0, 45.2, 60, 'watch'], ['red', -29.6, 42.8, -60, 'work'], ['brown', -6.0, -112.0, 200, 'work'], ['green', -5.2, -96.0, 130, 'watch'], ['blue', -4.6, -88.4, 60, 'talk'], ['green', -3.7, -88.0, -110, 'talk'],
];

// The figures' numbers, laid out afresh every frame (54 of them: about a twentieth of a millisecond)
export class Crew {
  constructor(material, shade) {
    const n = PEOPLE.length, g = new THREE.InstancedBufferGeometry(); this.n = n; this.g = g; g.instanceCount = 0;
    const attr = (k, w) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.at = attr('iAt', 4); this.pose = attr('iPose', 4); this.arms = attr('iArms', 4); this.legs = attr('iLegs', 3); this.tone = attr('iTone', 3);
    PEOPLE.forEach(([who], i) => { const c = JERSEY[who], k = 0.82 + 0.3 * ((i * 0.618) % 1); this.tone.setXYZ(i, c[0] * k, c[1] * k, c[2] * k); });
    this.mesh = new THREE.Mesh(g, material); this.mesh.name = 'deck crew'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.matrixAutoUpdate = this.mesh.matrixWorldAutoUpdate = false;
    const s = new THREE.InstancedBufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1]), 3)); s.setIndex([0, 1, 2, 0, 2, 3]); s.setAttribute('iAt', this.at); s.setAttribute('iPose', this.pose); s.instanceCount = n;
    this.shade = new THREE.Mesh(s, shade); this.shade.name = 'crew shadows'; this.shade.frustumCulled = false; this.shade.visible = false; this.shade.renderOrder = -0.5; this.shade.matrixAutoUpdate = this.shade.matrixWorldAutoUpdate = false;
  }
  build() { const s = crewShape(); for (const k of ['position', 'normal', 'aCol', 'aLimb']) this.g.setAttribute(k, s.attributes[k]); this.g.setIndex(s.index); this.g.instanceCount = this.n; this.mesh.triangles = s.index.count / 3 * this.n; }
  // `stage`: { shot, stand (somebody is on the catapult), jet: [x, z] in the ship's metres, trap (seconds since the wire), free (seconds since it let go), coming (metres off, or Infinity) }
  update(now, stage) {
    const T = stage.shot, on = stage.stand;
    for (let i = 0; i < this.n; i++) {
      const [, x0, z0, look, what, x1, z1, when] = PEOPLE[i], q = i * 1.7, slow = Math.sin(now * 0.5 + q), nod = Math.sin(now * 1.9 + q);
      let x = x0, z = z0, yaw = -look * DEG, lean = 0.10, down = 0, head = 0.25 * slow, la = 0.1, lb = 0.25, ra = 0.1, rb = 0.25, ll = 0.06, rl = -0.06, knee = 0;
      const face = (tx, tz) => Math.atan2(-(tx - x), -(tz - z));
      // everybody leans into the wind that comes over the bow: forward if he looks that way, back if he looks aft
      lean = 0.03 + 0.10 * Math.cos(yaw);
      const run = (ax, az, bx, bz, t, long) => { const k = clamp(t / long, 0, 1); x = mix(ax, bx, k); z = mix(az, bz, k); if (k > 0 && k < 1) { yaw = Math.atan2(-(bx - ax), -(bz - az)); const p = now * 11 + q; ll = 0.75 * Math.sin(p); rl = -ll; knee = 1.1 * Math.cos(p); la = -0.7 * Math.sin(p); ra = -la; lb = rb = 1.3; lean = 0.34; head = 0; return true; } return false; };
      if (what === 'kneel') { down = 1; lean = 0.22; la = 0.75; lb = 0.5; ra = 0.5; rb = 0.9; }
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
      this.at.setXYZW(i, x, Y + (what === 'paddles' || (x < L && z > 90 && z < 98) ? -0.35 : 0), z, yaw); this.pose.setXYZW(i, lean, down, head, q); this.arms.setXYZW(i, la, lb, ra, rb); this.legs.setXYZ(i, ll, rl, knee);
    }
    this.at.needsUpdate = this.pose.needsUpdate = this.arms.needsUpdate = this.legs.needsUpdate = true;
  }
}
