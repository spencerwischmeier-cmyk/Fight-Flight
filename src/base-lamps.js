// What stands on the airfield's ground and belongs to it: the lamps along the runway with their glass and stalks, the four boxes
// that show red and white and so tell a pilot whether he is too high or too low, the masts that carry the approach lights down to
// the sea; and the grass round the camera, blade by blade. Two draw calls: one mesh for all the lamps (about 13,000 triangles, in the
// close field's own material), one for the grass (GRASS below; not on "Smoothest"). base-ground.js has the ground itself.
import * as THREE from 'three';
import { half } from './short-numbers.js';
import { kit } from './base-yard-kit.js';
import { FIELD, builder, SLOPE_LAMPS, approachBars } from './base.js';
import { GROUND } from './base-ground.js';
import { InSight, inPlaces } from './in-sight.js';

const IRON = [0.30, 0.31, 0.32], YELLOW = [0.62, 0.42, 0.03], ORANGE = [0.55, 0.15, 0.025], COLLAR = [0.200, 0.192, 0.172], DARK = [0.03, 0.03, 0.034], LENS = [0.9, 0.85, 0.75], GLOSS = -0.35, PANE = -1;

// one lamp on its stalk, 0.46 m tall: a collar of concrete let into the ground, a stem made to snap, the housing, the glass (126 triangles)
function lamp(K, u, v, glass) {
  K.turn(u, v, [[0.25, 0], [0.235, 0.022], [0, 0.026]], 7, COLLAR).turn(u, v, [[0.10, 0.022], [0.034, 0.07], [0.030, 0.19], [0.05, 0.20]], 5, YELLOW, GLOSS);
  K.turn(u, v, [[0.05, 0.20], [0.095, 0.27], [0.105, 0.33], [0.082, 0.335]], 7, IRON, GLOSS).turn(u, v, [[0.080, 0.33], [0.082, 0.39], [0.055, 0.44], [0, 0.46]], 7, glass, 0.9);
}
// and as many more as are wanted, each a copy of the first moved to its place (worked out one by one they took a tenth of a second)
function lamps(K, B, field, places, glass) {
  const o = B.pos.length, i0 = B.idx.length, [u0, v0] = places[0]; K.at(); lamp(K, u0, v0, glass);
  const pos = B.pos.slice(o), nor = B.nor.slice(o), tint = B.tint.slice(o / 3 * 4), idx = B.idx.slice(i0), n = pos.length / 3;
  for (let k = 1; k < places.length; k++) {
    const du = places[k][0] - u0, dv = places[k][1] - v0, dx = field.ax * du - field.az * dv, dz = field.az * du + field.ax * dv;
    for (let i = 0; i < pos.length; i += 3) B.pos.push(pos[i] + dx, pos[i + 1], pos[i + 2] + dz);
    for (const x of nor) B.nor.push(x); for (const x of tint) B.tint.push(x); for (const x of idx) B.idx.push(x + n * k); K.mark();
  }
}
// a thin three-sided bar from a to b, without ends (six triangles)
function bar(K, a, b, r, col) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), p = Math.abs(d[1]) < 0.9 * l ? [d[2], 0, -d[0]] : [d[1], -d[0], 0], pl = Math.hypot(...p) || 1, q = [d[1] * p[2] - d[2] * p[1], d[2] * p[0] - d[0] * p[2], d[0] * p[1] - d[1] * p[0]], ql = Math.hypot(...q) || 1, e = [];
  for (let i = 0; i < 3; i++) { const c = Math.cos(i * 2.0944), s = Math.sin(i * 2.0944), n = p.map((x, k) => x / pl * c + q[k] / ql * s); e.push(K.raw(a.map((x, k) => x + n[k] * r), n, col, 0), K.raw(b.map((x, k) => x + n[k] * r), n, col, 0)); }
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; K.idx.push(e[i * 2], e[j * 2], e[j * 2 + 1], e[i * 2], e[j * 2 + 1], e[i * 2 + 1]); }
  K.mark();
}

export function lampJobs(B, field, ground) {
  const K = kit(B, field), jobs = [], L = FIELD.runL, clear = LENS, green = [0.1, 0.75, 0.3], red = [0.75, 0.07, 0.04], blue = [0.08, 0.18, 0.75];
  const row = (from, to, step, at) => { const out = []; for (let x = from; x <= to; x += step) out.push(at(x)); return out; };
  for (const s of [-1, 1]) jobs.push(() => lamps(K, B, field, row(-L, L, 50, u => [u, s * 24]), clear));
  jobs.push(() => { lamps(K, B, field, row(-20, 20, 8, v => [-L - 4, v]), green); lamps(K, B, field, row(-20, 20, 8, v => [L + 4, v]), red); }, () => lamps(K, B, field, row(-450, 450, 75, u => [u, -72]), blue));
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
    for (const v of half > 6 ? [-12.6, -9.8, -7, -4.6, -2.3, 0, 2.3, 4.6, 7, 9.8, 12.6] : [-4.6, -2.3, 0, 2.3, 4.6]) { K.box(u, v, top - 0.2, top - 0.08, 0.05, 0.05, IRON).log([u + 0.13, top + 0.04, v], [u - 0.14, top + 0.075, v], 0.12, 7, IRON, GLOSS, LENS); }
    if (top - foot < 4) { for (const v of [-half * 0.8, 0, half * 0.8]) K.turn(u, v, [[0.07, foot - 0.5], [0.045, top - 0.3]], 6, ORANGE, GLOSS).box(u, v, foot - 0.4, foot + 0.12, 0.6, 0.6, COLLAR); return; }
    // a lattice mast: four legs that lean in, a brace across each face at every stage, a ladder and a place to stand
    const n = Math.max(2, Math.round((top - foot) / 2.6)), wide = 0.45 + 0.055 * (top - foot), at = k => wide + (0.42 - wide) * (k / n), Y = k => foot + (top - 0.35 - foot) * (k / n), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    K.box(u, 0, foot - 4, foot + 0.5, wide * 2 + 1.2, wide * 2 + 1.2, COLLAR);
    for (let k = 0; k < n; k++) for (let c = 0; c < 4; c++) {
      const [a, b] = C[c], [d, e] = C[(c + 1) % 4], r0 = at(k), r1 = at(k + 1), paint = Math.floor(k * 7 / n) % 2 ? [0.62, 0.62, 0.6] : ORANGE;
      bar(K, [u + a * r0, Y(k), b * r0], [u + a * r1, Y(k + 1), b * r1], 0.055, paint); bar(K, [u + a * r0, Y(k), b * r0], [u + d * r1, Y(k + 1), e * r1], 0.03, paint); bar(K, [u + a * r1, Y(k + 1), b * r1], [u + d * r1, Y(k + 1), e * r1], 0.03, paint);
    }
    K.box(u, 0, top - 0.42, top - 0.34, 1.5, 1.5, IRON, 0, true);
    for (const v of [-1, 1]) K.log([u, top - 1.7, v * 0.4], [u, top - 0.3, v * half * 0.72], 0.035, 4, ORANGE);
  });
  return jobs;
}

// ---- grass. Every tuft belongs to one of three boxes that go with the camera, the nearest the thickest; a tuft that falls out of a
// box behind it comes in again before it, always in the same places of the field, small at the edge, so nothing is seen to appear.
export const GRASS = { boxes: [[9, 1050], [30, 950], [110, 330]], blades: 7 };      // [metres across, tufts]: 2,330 tufts, 48,930 triangles
const GRASS_VERT = /* glsl */`
attribute vec3 aBlade;       // which way round the tuft, how far up the blade (0 to 1), which edge of it
attribute vec4 aTuft;        // where in its box, the box's size, a number of its own
uniform vec3 uCam, uSunDir, uSunLow, uAmbSky, uSunHere;
uniform vec4 uJetAt, uJetWay, uAim;      // (uAim: how far before the lens the picture's lower edge meets the ground, and the way it looks)
uniform vec2 uOpen;
uniform sampler2D uWeather; uniform vec3 uDrift; uniform float uShadeLow;      // (the clouds' shadows, as the land has them: LAND_VERT)
uniform float uTime, uSunK, uAmbK, uFill, uPix, uGale, uWetGround, uLamps;
varying vec3 vCol;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wave(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + 1.0), f.x), f.y); }
void main() {
  float box = aTuft.z, n = aTuft.w; vec2 c = uCam.xz + uAim.xy + uAim.zw * box, p = c + mod(aTuft.xy * box - c + 0.5 * box, box) - 0.5 * box;
  float ax = abs(p.x), ay = abs(p.y), patchy = wave(p / 9.0), k = fract(n * 37.0 + aBlade.x * 5.13), dist = length(vec3(p.x, 0.0, p.y) - uCam);
  // how tall: cut short along the runway, left standing at the edges of the paving and beyond the mower; none on the paving or round the sheds
  float off = max(ay - 27.0, ax - 524.0), taxi = max(abs(p.y + 62.0) - 8.0, ax - 470.0), hem = min(off, taxi);
  for (int i = -1; i <= 1; i++) hem = min(hem, max(abs(p.x - 462.0 * float(i)) - 8.0, max(p.y - 0.0, -70.0 - p.y)));
  hem = min(hem, max(abs(p.x + 30.0) - 222.0, max(p.y + 68.0, -152.0 - p.y)));
  { float s = p.x > 25.0 && p.x < 513.0 ? abs(mod(p.x - 25.0, 122.0) - 61.0) : 1000.0; hem = min(hem, max(s - mix(8.3, 11.6, smoothstep(73.0, 84.0, p.y)), max(20.0 - p.y, p.y - 113.0))); hem = min(hem, max(abs(p.x - 95.5) - 11.3, abs(p.y + 155.0) - 7.5)); }      // (the shelters' own concrete across the runway, the fire station's: base-yard.js)
  { vec2 d = abs(p + vec2(0.0, 58.5)) - vec2(555.0, 118.5); hem = min(hem, min(abs(length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 45.0) - 2.4, abs(p.x + 630.0) - 3.6)); }      // (the track round the field, the road before its end)
  float mown = step(ax, 560.0) * step(ay, 88.0), high = mix(0.30 + 0.45 * patchy, 0.085 + 0.080 * patchy, mown);
  high = max(high, (0.14 + 0.32 * smoothstep(0.40, 0.75, patchy)) * (1.0 - smoothstep(2.0, 6.0, hem)));
  float weed = step(0.965, fract(n * 91.7)); high *= mix(1.0, mix(1.5, 1.7, mown), weed);
  float grows = step(0.12, hem) * step(mix(0.62, 0.0, smoothstep(0.3, 3.4, hem + 2.5 * (patchy - 0.5))), n) * step(ax, 655.0) * step(ay, 180.0) * step(0.0, max(max(ax - 330.0, p.y + 66.0), -215.0 - p.y)) * step(0.22, wave(p / 3.1 + 40.0) + 0.12);
  float stray = step(0.68, fract(n * 91.7));                 // (from the widest box cut grass is too small to see: only what the mower left)
  if (box > 100.0) { grows *= max(1.0 - mown, stray); high = max(high, mown * (0.15 + 0.15 * patchy)); }
  float edge = 1.0 - smoothstep(0.34 * box, 0.49 * box, length(p - c));
  if (grows * edge < 0.001 || uCam.y > 11.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec3(0.0); return; }      // (nothing grows here: no more work for this corner)
  high *= grows * edge * (0.6 + 0.7 * k) * smoothstep(0.5, 1.7, dist) * (1.0 - smoothstep(4.0, 11.0, uCam.y));      // (none right before the lens)
  high *= 1.0 - 0.96 * smoothstep(4.5, 6.5, uLamps) * smoothstep(2.5, 11.0, dist);      // (after dark the far ones were black ticks on the lawn: there the ground's own picture is enough)
  high = min(high, dist * uPix * 90.0);                      // (nor a blade across the picture through a long lens: 90 of its points at most)
  float turn = aBlade.x * 6.2832 + n * 40.0, t = aBlade.y; vec2 out2 = vec2(cos(turn), sin(turn)), across = vec2(-out2.y, out2.x);
  // the wind goes over it in waves; a jet's breath lays it flat
  float gust = wave(p / 7.0 - vec2(uTime * 1.6, uTime * 0.7)), lean = (0.10 + 0.55 * gust) * uGale + 0.05 * sin(uTime * 5.0 + n * 60.0) * uGale;
  vec2 bend = vec2(0.85, 0.35) * lean;
  if (uJetAt.w > 0.0) { vec2 d = p - uJetAt.xy; float back = -dot(d, uJetWay.xy), side = dot(d, vec2(-uJetWay.y, uJetWay.x)); bend -= uJetWay.xy * (1.0 + 0.4 * sin(uTime * 31.0 + n * 50.0)) * 1.3 * smoothstep(0.0, 9.0, back) * exp(-max(back, 0.0) / 70.0 - side * side / (260.0 + 3.0 * max(back, 0.0))) / (1.0 + 0.02 * uJetAt.z * uJetAt.z); }
  float l = length(bend); bend *= min(1.0, 1.15 / max(l, 0.01)); l = min(l, 1.15);
  float spread = (0.34 + 0.70 * k) * mix(1.0, 0.5, weed); vec2 tip = out2 * spread + bend * 1.2;
  vec3 q = vec3(p.x, 0.0, p.y); float root = (box < 20.0 ? 0.11 : box < 60.0 ? 0.17 : 0.30) * mix(1.0, 0.25, weed);      // (cut grass stands apart, a carpet; a weed comes out of one root)
  q.xz += out2 * root * (0.4 + k) + tip * high * t * t; q.y = high * t * (1.0 - 0.30 * dot(tip, tip) * t) * step(0.001, high) - 0.01;
  float wide = max(0.0018 + 0.0018 * k, dist * uPix * 0.95) * (1.0 - 0.35 * t) * step(0.001, high);      // (its tip is thinner than a point of the picture and comes out as a row of dots: pale straw on green they were strings of beads, so it ends in the ground's own colour, below)
  q.xz += across * aBlade.z * wide;
  vec4 wp = modelMatrix * vec4(q, 1.0);
  // colour: dark at the root, green, straw where it is dry and at the tips; a flower here and there
  vec3 green = mix(vec3(0.120, 0.165, 0.048), vec3(0.205, 0.220, 0.085), k), straw = vec3(0.420, 0.340, 0.175);
  vec3 alb = mix(green, straw, clamp(smoothstep(0.35, 0.9, patchy) * 0.7 + 0.45 * t * t - 0.1 + 0.5 * weed, 0.0, 1.0) * mix(1.0, 0.6, mown));
  float bloom = step(0.62, wave(p / 11.0 + 9.0)) * step(0.86, fract(n * 53.3)) * step(0.7, k); alb = mix(alb, fract(n * 11.0) < 0.55 ? vec3(0.62, 0.60, 0.54) : vec3(0.60, 0.42, 0.03), bloom * step(0.9, t));
  // further off, and after dark, a blade must not stand out from the field it grows in: it takes the colour that the ground there has (base-ground.js, turf)
  float low3 = smoothstep(0.5, 7.0, dist) * (1.0 - smoothstep(0.10, 0.45, uSunHere.z));
  { float same = max(max(smoothstep(6.0, 34.0, dist) * 0.75, 0.90 * low3), clamp(uLamps * 0.16, 0.0, 0.92)); same = max(same, 0.28 + 0.52 * t * t); vec3 field = mix(vec3(0.135, 0.150, 0.064), vec3(0.205, 0.176, 0.092), clamp(patchy * 1.3 - 0.35, 0.0, 1.0)) * mix(0.8, 1.3, k); alb = mix(alb, field * mix(0.95, 1.2, t), same) * (1.0 - 0.28 * smoothstep(5.0, 6.8, uLamps)); }
  vec3 rd = normalize(wp.xyz - cameraPosition), face = normalize(vec3(out2.x, 0.55, out2.y));
  vec3 N = normalize(mat3(modelMatrix) * face); float sunny = dot(N, uSunDir);
  float root2 = max(t, 0.9 * smoothstep(4.0, 20.0, dist));      // (the dark at a blade's foot is for close by: from ten metres off short grass was black stubs)
  float through = pow(max(dot(rd, uSunDir), 0.0), 3.0);      // against the light a blade glows
  vec2 az = wp.xz - uDrift.xy + uSunDir.xz / max(uSunDir.y, 0.0244) * (uShadeLow + 300.0); vec2 wb = textureLod(uWeather, (az + uSunDir.xz / max(uSunDir.y, 0.0244) * 1500.0) / 65536.0, 0.0).rg;
  float past = (1.0 - 0.9 * textureLod(uWeather, az / 65536.0, 0.0).r) * (1.0 - 0.9 * wb.r * smoothstep(0.3, 0.6, wb.g));
  vec3 lit = uSunLow * uSunK * uOpen.x * past * (0.60 * max(sunny, 0.0) + 0.35 * max(-sunny, 0.0) + 0.45 * through + mix(0.08, 0.30, smoothstep(0.10, 0.45, uSunHere.z))) * 0.3183 * mix(0.5, 1.0, root2);
  lit *= 1.0 - 0.78 * low3;      // (a low sun strikes a blade full and the ground hardly at all: further off every blade was a gold spark on a dark lawn)
  vec3 amb = (uAmbSky * 0.8 * 2.6 + vec3(0.8, 0.95, 1.15) * uFill * 0.8) * uAmbK * uOpen.y * (1.0 + 1.7 * (1.0 - smoothstep(0.10, 0.45, uSunHere.z)));      // (late in the day it stands against the bright west: base-ground.js, late)
  { vec3 c = uSunLow / max(dot(uSunLow, vec3(0.3333)), 1e-4); amb = mix(amb, dot(amb, vec3(0.3, 0.6, 0.1)) * mix(vec3(1.0), c, 0.13), 0.75 * (1.0 - smoothstep(0.10, 0.45, uSunHere.z))); }      // (and has its colour, as the ground does)
  vCol = (1.0 - 0.18 * low3) * alb * (lit * mix(vec3(1.0), vec3(1.25, 1.25, 0.7), through) + amb) * mix(0.60, 1.0, root2) * (1.0 - 0.25 * uWetGround);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const GRASS_FRAG = /* glsl */`varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }`;

const LOOK = new THREE.Vector3();
// one shape for each box: over the paving, where nothing grows, the nearer two are not drawn at all (a start from the middle of the runway had 2,000 tufts in them that all came to nothing)
function grassShapes() {
  const blade = [], idx = [], n = GRASS.blades;
  for (let b = 0; b < n; b++) { const o = b * 5, a = b / n; blade.push(a, 0, -1, a, 0, 1, a, 0.6, -1, a, 0.6, 1, a, 1, 0); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  const count = GRASS.boxes.reduce((s, b) => s + b[1], 0), t = GRASS.boxes.map(b => new Float32Array(b[1] * 4)), at = t.map(() => 0); let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < count; j++) GRASS.boxes.forEach(([size, k], b) => { if (Math.floor((j + 1) * k / count) > Math.floor(j * k / count)) { const i = at[b]; t[b][i] = rnd(); t[b][i + 1] = rnd(); t[b][i + 2] = size; t[b][i + 3] = rnd(); at[b] += 4; } });
  const position = new THREE.BufferAttribute(new Float32Array(n * 5 * 3), 3), aBlade = new THREE.BufferAttribute(new Float32Array(blade), 3), index = new THREE.BufferAttribute(new Uint16Array(idx), 1);      // (position: unused; three wants one)
  return t.map((a, b) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', position); g.setAttribute('aBlade', aBlade); g.setAttribute('aTuft', new THREE.InstancedBufferAttribute(a, 4)); g.setIndex(index); g.instanceCount = GRASS.boxes[b][1]; return g; });
}
// how far it is from (u, v) to the nearest grass there can be, metres, at the least: some of the terms of `hem` in the shader above, none of which changes faster than one walks
const toGrass = (u, v) => { const x = Math.abs(u), off = Math.max(Math.abs(v) - 27, x - 524), taxi = Math.max(Math.abs(v + 62) - 8, x - 470), apron = Math.max(Math.abs(u + 30) - 222, v + 68, -152 - v); return -Math.min(off, taxi, apron); };

// Both of them, as scenery.js uses them: `tasks` (a piece a frame), shade(lit, open), update(camera, near, smooth).
export class FieldGround {
  constructor({ scene, field, ground, material, shared }) {
    this.field = field; this.lit = 1; this.open = 1;
    const m = this.lamps = new THREE.Mesh(new THREE.BufferGeometry(), material); m.name = 'field lamps'; m.frustumCulled = false; m.visible = false; m.geometry.setDrawRange(0, 0); scene.add(m);
    const b = builder(), places = []; this.tasks = inPlaces(b, lampJobs(b, field, ground), places, { cell: 120 }); this.sight = new InSight(m, places);
    this.tasks.push(() => {
      const g = m.geometry, n = b.pos.length / 3, nor = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(b.nor[i * 3 + k] * 127);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aTint', half(b.tint, 4));
      g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(n * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx), 1)); g.setDrawRange(0, Infinity);
      b.pos.length = b.nor.length = b.tint.length = b.idx.length = 0; this.ready = true; this.shade(this.lit, this.open);
    });
    this.u = { uCam: { value: new THREE.Vector3() }, uAim: { value: new THREE.Vector4() }, uOpen: { value: new THREE.Vector2(1, 1) }, uPix: { value: 0.002 }, uGale: { value: 0.6 }, ...Object.fromEntries(['uSunDir', 'uSunLow', 'uAmbSky', 'uTime', 'uSunK', 'uAmbK', 'uFill', 'uWeather', 'uDrift', 'uShadeLow', 'uLamps'].map(k => [k, shared[k]])),
      uSunHere: GROUND.uSunHere, uJetAt: GROUND.uJetAt, uJetWay: GROUND.uJetWay, uWetGround: GROUND.uWetGround };
    const straw = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: GRASS_VERT, fragmentShader: GRASS_FRAG, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.grass = new THREE.Group(); this.tufts = grassShapes().map((g, i) => { const m = new THREE.Mesh(g, straw); m.name = `grass ${GRASS.boxes[i][0]}`; m.frustumCulled = false; this.grass.add(m); return m; });
    this.grass.name = 'grass'; this.grass.visible = false; this.grass.rotation.y = -field.heading; scene.add(this.grass);
  }
  shade(lit, open) {
    this.lit = lit; this.open = open; this.u.uOpen.value.set(lit, 0.5 + 0.5 * open);
    const a = this.ready && this.lamps.geometry.attributes.aShade; if (!a) return;
    for (let i = 0; i < a.count; i++) { a.array[i * 2] = lit * 255; a.array[i * 2 + 1] = open * 255; } a.needsUpdate = true;
  }
  update(camera, x, z, near, smooth, sky, spare = 0) {       // (x, z: from the camera to the middle of the field; spare, 0 to 3: what the governor wants given up)
    this.lamps.visible = near && !!this.ready; if (this.lamps.visible) this.sight.see();
    const c = camera.position, F = this.field, u = -x * F.ax - z * F.az, v = -z * F.ax + x * F.az, up = c.y - F.height;
    this.grass.visible = !smooth && near && up < 11 && Math.abs(u) < 720 && Math.abs(v) < 245;
    if (!this.grass.visible) return;
    this.grass.position.set(c.x + x, F.height, c.z + z); this.u.uCam.value.set(u, up, v);
    // the boxes lie before the lens, not round it: from where the picture's lower edge meets the ground (six metres on through a long lens at a man's knee)
    camera.getWorldDirection(LOOK); const l = Math.hypot(LOOK.x, LOOK.z), low = Math.asin(-LOOK.y) + camera.fov * Math.PI / 360, foot = l < 0.3 ? 0 : Math.min(45, up / Math.tan(Math.max(0.02, low))) * Math.min(1, l * 1.2), k = l < 0.3 ? 0 : 0.36 * l;
    const du = (LOOK.x * F.ax + LOOK.z * F.az) / (l || 1), dv = (LOOK.z * F.ax - LOOK.x * F.az) / (l || 1); this.u.uAim.value.set(du * Math.max(0, foot), dv * Math.max(0, foot), du * k, dv * k);
    this.tufts.forEach((m, i) => { const [box, n] = GRASS.boxes[i], A = this.u.uAim.value; m.visible = toGrass(u + A.x + A.z * box, v + A.y + A.w * box) < box / 2; m.geometry.instanceCount = Math.round(n * (1 - 0.22 * spare)); });
    this.u.uPix.value = 2 * Math.tan(camera.fov * Math.PI / 360) / 780; this.u.uGale.value = sky === 'storm' ? 1.5 : sky === 'mist' || sky === 'dawn' ? 0.35 : 0.7;
  }
}
