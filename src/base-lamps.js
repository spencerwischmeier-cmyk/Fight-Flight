// What stands on the airfield's ground and belongs to it: the lamps along the runway with their glass and stalks, the four boxes
// that show red and white and so tell a pilot whether he is too high or too low, the masts that carry the approach lights down to
// the sea; and the grass round the camera, blade by blade. Two draw calls: one mesh for all the lamps (about 14,000 triangles, in the
// close field's own material), one for the grass (GRASS below; not on "Smoothest"). base-ground.js has the ground itself.
import * as THREE from 'three';
import { kit } from './base-near.js';
import { FIELD, builder, SLOPE_LAMPS, approachBars } from './base.js';
import { GROUND } from './base-ground.js';

const IRON = [0.30, 0.31, 0.32], YELLOW = [0.62, 0.42, 0.03], ORANGE = [0.55, 0.15, 0.025], COLLAR = [0.36, 0.345, 0.31], DARK = [0.03, 0.03, 0.034], LENS = [0.9, 0.85, 0.75], GLOSS = -0.35, PANE = -1;

// one lamp on its stalk, 0.4 m tall: a collar of concrete let into the ground, a stem made to snap, the housing, the glass
function lamp(K, u, v, glass) {
  K.turn(u, v, [[0.30, 0], [0.28, 0.04], [0, 0.045]], 9, COLLAR).turn(u, v, [[0.12, 0.04], [0.034, 0.08], [0.030, 0.18], [0.045, 0.19], [0.030, 0.21]], 7, YELLOW, GLOSS);
  K.turn(u, v, [[0.05, 0.20], [0.085, 0.24], [0.095, 0.30], [0.105, 0.33], [0.082, 0.335]], 8, IRON, GLOSS).turn(u, v, [[0.080, 0.33], [0.084, 0.38], [0.062, 0.435], [0, 0.46]], 8, glass, 0.9);
}

export function lampJobs(B, field, ground) {
  const K = kit(B, field), jobs = [], L = FIELD.runL, clear = LENS, green = [0.1, 0.75, 0.3], red = [0.75, 0.07, 0.04], blue = [0.08, 0.18, 0.75];
  for (const s of [-1, 1]) jobs.push(() => { K.at(); for (let u = -L; u <= L; u += 50) lamp(K, u, s * 24, clear); });
  jobs.push(() => { K.at(); for (let v = -20; v <= 20; v += 8) { lamp(K, -L - 4, v, green); lamp(K, L + 4, v, red); } for (let u = -450; u <= 450; u += 75) lamp(K, u, -72, blue); });
  // the boxes of the way down: three lenses each in a hooded orange case on four short legs, looking up the approach
  jobs.push(() => {
    for (const [u, v] of SLOPE_LAMPS) {
      K.at(u, v, Math.PI); K.box(0, 0, 0, 0.05, 1.7, 2.1, COLLAR);
      for (const a of [-0.5, 0.5]) for (const b of [-0.75, 0.75]) K.box(a, b, 0.05, 0.42, 0.06, 0.06, YELLOW, GLOSS);
      K.box(-0.05, 0, 0.42, 0.78, 1.2, 1.75, ORANGE, GLOSS, true).box(0.62, 0, 0.74, 0.80, 0.42, 1.78, ORANGE, GLOSS, true);
      for (const b of [-0.55, 0, 0.55]) K.log([0.5, 0.60, b], [0.62, 0.60, b], 0.13, 12, DARK, 0, LENS);
    }
  });
  // the approach's bars: level with the runway, so the masts under them grow as the ground falls away to the beach
  for (const [u, y, half] of approachBars()) jobs.push(() => {
    const w = field.at(u, 0), foot = Math.max(ground(w.x, w.z), -1.5) - field.height, top = y - 0.3;
    K.at(); K.box(u, 0, top - 0.32, top - 0.2, 0.14, half * 2, ORANGE, GLOSS, true);
    for (const v of half > 6 ? [-12.6, -9.8, -7, -4.6, -2.3, 0, 2.3, 4.6, 7, 9.8, 12.6] : [-4.6, -2.3, 0, 2.3, 4.6]) { K.box(u, v, top - 0.2, top - 0.08, 0.05, 0.05, IRON).log([u + 0.13, top + 0.04, v], [u - 0.14, top + 0.075, v], 0.12, 9, IRON, GLOSS, LENS); }
    if (top - foot < 4) { for (const v of [-half * 0.8, 0, half * 0.8]) K.turn(u, v, [[0.07, foot - 0.5], [0.045, top - 0.3]], 6, ORANGE, GLOSS).box(u, v, foot - 0.4, foot + 0.12, 0.6, 0.6, COLLAR); return; }
    // a lattice mast: four legs that lean in, a brace across each face at every stage, a ladder and a place to stand
    const n = Math.max(2, Math.round((top - foot) / 2.6)), wide = 0.45 + 0.055 * (top - foot), at = k => wide + (0.42 - wide) * (k / n), Y = k => foot + (top - 0.35 - foot) * (k / n), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    K.box(u, 0, foot - 4, foot + 0.5, wide * 2 + 1.2, wide * 2 + 1.2, COLLAR);
    for (let k = 0; k < n; k++) for (let c = 0; c < 4; c++) {
      const [a, b] = C[c], [d, e] = C[(c + 1) % 4], r0 = at(k), r1 = at(k + 1), paint = Math.floor(k * 7 / n) % 2 ? [0.62, 0.62, 0.6] : ORANGE;
      K.log([u + a * r0, Y(k), b * r0], [u + a * r1, Y(k + 1), b * r1], 0.05, 4, paint); K.log([u + a * r0, Y(k), b * r0], [u + d * r1, Y(k + 1), e * r1], 0.028, 3, paint); K.log([u + a * r1, Y(k + 1), b * r1], [u + d * r1, Y(k + 1), e * r1], 0.028, 3, paint);
    }
    K.box(u, 0, top - 0.42, top - 0.34, 1.5, 1.5, IRON, 0, true);
    for (const v of [-1, 1]) K.log([u, top - 1.7, v * 0.4], [u, top - 0.3, v * half * 0.72], 0.035, 4, ORANGE);
  });
  return jobs;
}

// ---- grass. Every tuft belongs to one of three boxes that go with the camera, the nearest the thickest; a tuft that falls out of a
// box behind it comes in again before it, always in the same places of the field, small at the edge, so nothing is seen to appear.
export const GRASS = { boxes: [[9, 1050], [30, 950], [110, 500]], blades: 7 };      // [metres across, tufts]: 2,500 tufts, 52,500 triangles
const GRASS_VERT = /* glsl */`
attribute vec3 aBlade;       // which way round the tuft, how far up the blade (0 to 1), which edge of it
attribute vec4 aTuft;        // where in its box, the box's size, a number of its own
uniform vec3 uCam, uSunDir, uSunLow, uAmbSky, uSunHere;
uniform vec4 uJetAt, uJetWay;
uniform vec2 uOpen;
uniform float uTime, uSunK, uAmbK, uFill, uPix, uGale, uWetGround;
varying vec3 vCol;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wave(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + 1.0), f.x), f.y); }
void main() {
  float box = aTuft.z, n = aTuft.w; vec2 c = uCam.xz, p = c + mod(aTuft.xy * box - c + 0.5 * box, box) - 0.5 * box;
  float ax = abs(p.x), ay = abs(p.y), patchy = wave(p / 9.0), k = fract(n * 37.0 + aBlade.x * 5.13), dist = length(vec3(p.x, 0.0, p.y) - uCam);
  // how tall: cut short along the runway, left standing at the edges of the paving and beyond the mower; none on the paving or round the sheds
  float off = max(ay - 27.0, ax - 524.0), taxi = max(abs(p.y + 62.0) - 8.0, ax - 470.0), hem = min(off, taxi);
  for (int i = -1; i <= 1; i++) hem = min(hem, max(abs(p.x - 462.0 * float(i)) - 8.0, max(p.y - 0.0, -70.0 - p.y)));
  hem = min(hem, max(abs(p.x + 30.0) - 222.0, max(p.y + 68.0, -152.0 - p.y)));
  { vec2 d = abs(p + vec2(0.0, 58.5)) - vec2(555.0, 118.5); hem = min(hem, min(abs(length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 45.0) - 2.4, abs(p.x + 630.0) - 3.6)); }      // (the track round the field, the road before its end)
  float mown = step(ax, 560.0) * step(ay, 88.0), high = mix(0.30 + 0.45 * patchy, 0.050 + 0.055 * patchy, mown);
  high = max(high, (0.10 + 0.30 * smoothstep(0.45, 0.8, patchy)) * (1.0 - smoothstep(1.0, 3.2, hem)));
  float weed = step(0.95, fract(n * 91.7)); high *= mix(1.0, mix(1.6, 2.2, mown), weed);
  float grows = step(0.12, hem) * step(mix(0.80, 0.0, smoothstep(0.3, 3.4, hem + 2.5 * (patchy - 0.5))), n) * step(ax, 655.0) * step(ay, 180.0) * step(0.0, max(max(ax - 330.0, p.y + 66.0), -215.0 - p.y)) * step(0.22, wave(p / 3.1 + 40.0) + 0.6 * mown * 0.0 + 0.12);
  grows *= max(1.0 - mown, step(box, 100.0));                // (from the widest box cut grass is too small to see)
  float edge = 1.0 - smoothstep(0.34 * box, 0.49 * box, length(p - c));
  high *= grows * edge * (0.6 + 0.7 * k) * smoothstep(0.5, 1.7, dist);      // (none right before the lens)
  float turn = aBlade.x * 6.2832 + n * 40.0, t = aBlade.y; vec2 out2 = vec2(cos(turn), sin(turn)), across = vec2(-out2.y, out2.x);
  // the wind goes over it in waves; a jet's breath lays it flat
  float gust = wave(p / 7.0 - vec2(uTime * 1.6, uTime * 0.7)), lean = (0.10 + 0.55 * gust) * uGale + 0.05 * sin(uTime * 5.0 + n * 60.0) * uGale;
  vec2 bend = vec2(0.85, 0.35) * lean;
  if (uJetAt.w > 0.0) { vec2 d = p - uJetAt.xy; float back = -dot(d, uJetWay.xy), side = dot(d, vec2(-uJetWay.y, uJetWay.x)); bend -= uJetWay.xy * (1.0 + 0.4 * sin(uTime * 31.0 + n * 50.0)) * 1.3 * smoothstep(0.0, 9.0, back) * exp(-max(back, 0.0) / 70.0 - side * side / (260.0 + 3.0 * max(back, 0.0))) / (1.0 + 0.02 * uJetAt.z * uJetAt.z); }
  float l = length(bend); bend *= min(1.0, 1.15 / max(l, 0.01)); l = min(l, 1.15);
  float spread = (0.22 + 0.55 * k) * mix(1.0, 0.5, weed); vec2 tip = out2 * spread + bend * 1.2;
  vec3 q = vec3(p.x, 0.0, p.y); float root = (box < 20.0 ? 0.11 : box < 60.0 ? 0.17 : 0.30) * mix(1.0, 0.25, weed);      // (cut grass stands apart, a carpet; a weed comes out of one root)
  q.xz += out2 * root * (0.4 + k) + tip * high * t * t; q.y = high * t * (1.0 - 0.30 * dot(tip, tip) * t) * step(0.001, high) - 0.01;
  float wide = max(0.0016 + 0.0016 * k, dist * uPix * 0.75) * (1.0 - 0.5 * t) * step(0.001, high);
  q.xz += across * aBlade.z * wide;
  vec4 wp = modelMatrix * vec4(q, 1.0);
  // colour: dark at the root, green, straw where it is dry and at the tips; a flower here and there
  vec3 green = mix(vec3(0.075, 0.115, 0.030), vec3(0.150, 0.165, 0.060), k), straw = vec3(0.330, 0.265, 0.130);
  vec3 alb = mix(green, straw, clamp(smoothstep(0.35, 0.9, patchy) * 0.7 + 0.45 * t * t - 0.1 + 0.5 * weed, 0.0, 1.0) * mix(1.0, 0.6, mown));
  float bloom = step(0.62, wave(p / 11.0 + 9.0)) * step(0.86, fract(n * 53.3)) * step(0.7, k); alb = mix(alb, fract(n * 11.0) < 0.55 ? vec3(0.62, 0.60, 0.54) : vec3(0.60, 0.42, 0.03), bloom * step(0.9, t));
  vec3 rd = normalize(wp.xyz - cameraPosition), face = normalize(vec3(out2.x, 0.55, out2.y));
  vec3 N = normalize(mat3(modelMatrix) * face); float sunny = dot(N, uSunDir);
  float through = pow(max(dot(rd, uSunDir), 0.0), 3.0);      // against the light a blade glows
  vec3 lit = uSunLow * uSunK * uOpen.x * (0.50 * max(sunny, 0.0) + 0.25 * max(-sunny, 0.0) + 0.60 * through + 0.10) * 0.3183 * mix(0.5, 1.0, t);
  vec3 amb = (uAmbSky * 0.8 * 2.6 + vec3(0.8, 0.95, 1.15) * uFill * 0.8) * uAmbK * uOpen.y;
  vCol = alb * (lit * mix(vec3(1.0), vec3(1.25, 1.25, 0.7), through) + amb) * mix(0.60, 1.0, t) * (1.0 - 0.25 * uWetGround);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const GRASS_FRAG = /* glsl */`varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }`;

function grassShape() {
  const g = new THREE.InstancedBufferGeometry(), blade = [], idx = [], n = GRASS.blades;
  for (let b = 0; b < n; b++) { const o = b * 5, a = b / n; blade.push(a, 0, -1, a, 0, 1, a, 0.6, -1, a, 0.6, 1, a, 1, 0); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  const count = GRASS.boxes.reduce((s, b) => s + b[1], 0), t = new Float32Array(count * 4); let i = 0, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [size, k] of GRASS.boxes) for (let j = 0; j < k; j++, i += 4) { t[i] = rnd(); t[i + 1] = rnd(); t[i + 2] = size; t[i + 3] = rnd(); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 5 * 3), 3));      // (unused; three wants one)
  g.setAttribute('aBlade', new THREE.BufferAttribute(new Float32Array(blade), 3)); g.setAttribute('aTuft', new THREE.InstancedBufferAttribute(t, 4)); g.setIndex(idx); g.instanceCount = count;
  return g;
}

// Both of them, as scenery.js uses them: `tasks` (a piece a frame), shade(lit, open), update(camera, near, smooth).
export class FieldGround {
  constructor({ scene, field, ground, material, shared }) {
    this.field = field; this.lit = 1; this.open = 1;
    const m = this.lamps = new THREE.Mesh(new THREE.BufferGeometry(), material); m.name = 'field lamps'; m.frustumCulled = false; m.visible = false; m.geometry.setDrawRange(0, 0); scene.add(m);
    const b = builder(); this.tasks = lampJobs(b, field, ground);
    this.tasks.push(() => {
      const g = m.geometry, n = b.pos.length / 3, nor = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(b.nor[i * 3 + k] * 127);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(b.tint), 4));
      g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(n * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx), 1)); g.setDrawRange(0, Infinity);
      b.pos.length = b.nor.length = b.tint.length = b.idx.length = 0; this.ready = true; this.shade(this.lit, this.open);
    });
    this.u = { uCam: { value: new THREE.Vector3() }, uOpen: { value: new THREE.Vector2(1, 1) }, uPix: { value: 0.002 }, uGale: { value: 0.6 }, ...Object.fromEntries(['uSunDir', 'uSunLow', 'uAmbSky', 'uTime', 'uSunK', 'uAmbK', 'uFill'].map(k => [k, shared[k]])),
      uSunHere: GROUND.uSunHere, uJetAt: GROUND.uJetAt, uJetWay: GROUND.uJetWay, uWetGround: GROUND.uWetGround };
    this.grass = new THREE.Mesh(grassShape(), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: GRASS_VERT, fragmentShader: GRASS_FRAG, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.grass.name = 'grass'; this.grass.frustumCulled = false; this.grass.visible = false; this.grass.rotation.y = -field.heading; scene.add(this.grass);
  }
  shade(lit, open) {
    this.lit = lit; this.open = open; this.u.uOpen.value.set(lit, 0.5 + 0.5 * open);
    const a = this.ready && this.lamps.geometry.attributes.aShade; if (!a) return;
    for (let i = 0; i < a.count; i++) { a.array[i * 2] = lit * 255; a.array[i * 2 + 1] = open * 255; } a.needsUpdate = true;
  }
  update(camera, x, z, near, smooth, sky) {                  // (x, z: from the camera to the middle of the field)
    this.lamps.visible = near && !!this.ready;
    const c = camera.position, F = this.field, u = -x * F.ax - z * F.az, v = -z * F.ax + x * F.az, up = c.y - F.height;
    this.grass.visible = !smooth && near && up < 30 && Math.abs(u) < 720 && Math.abs(v) < 245;
    if (!this.grass.visible) return;
    this.grass.position.set(c.x + x, F.height, c.z + z); this.u.uCam.value.set(u, up, v);
    this.u.uPix.value = 2 * Math.tan(camera.fov * Math.PI / 360) / 780; this.u.uGale.value = sky === 'storm' ? 1.5 : sky === 'mist' || sky === 'dawn' ? 0.35 : 0.7;
  }
}
