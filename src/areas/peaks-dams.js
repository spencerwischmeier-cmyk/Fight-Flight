// The three dams of the Ladder as they are seen: curved walls of old concrete, crest roads with lamps, lifts, power houses, the sluices' iron towers with their counterweights, Dynamo Hall, its pipes, the great wires over the ridge; the lakes behind them; and
// the water that comes over, out of and through the walls. Where everything stands: peaks-dams-plan.js. What the missions ask for stands on `game.scenery.dams` (class Dams, below); src/flood.js is what runs down the valley.
// Built with the country's kit (kit.js): `yield* dams(kit)`.
import { DAMS, LAKES, GAP, HOUSES, HALL, LINES, TOWER, arcOf, thickAt, onDam, outOf, damOf, lakeOf, chargeAt, full } from './peaks-dams-plan.js';
import { shapes, dice, STEEL, DARK, RUST } from './desert-kit.js';
import { HEIGHTS_GLSL } from './heights.js';
import { LIT, lightFor, over } from '../delta-air.js';
import { SEA_LID } from './cloud-sea.js';
import { SPRAY_VERT, SPRAY_FRAG } from './giant.js';
import { floodSteps, drownSteps, DROWN } from './peaks-dams-plan.js';
import { FloodLook, SHADERS as FLOOD } from '../flood.js';

const GREY = [0.245, 0.236, 0.215], PALE = [0.33, 0.32, 0.295], ROAD = [0.105, 0.105, 0.108], COPPER = [0.12, 0.25, 0.20], IRON = [0.085, 0.092, 0.095], RED = [0.30, 0.055, 0.035], WARM = [1, 0.66, 0.32], COLD = [0.80, 0.92, 1];
const WALL = 30, BLOCK = 16;          // (the kind of face the paint below knows; and how long one block of a wall is, metres)

// ---- the paint of the walls: a face carries metres along the crest and metres down from it. Lifts of two and a half metres, a joint every sixteen; what forty winters of seeping have drawn down it: black, white with lime, rust under iron; moss at the foot, and on
// the lake's side the pale band between high water and low, and slime under it
const PAINT = /* glsl */`
  if (hk == 30.0) {
#ifdef CRACKS
    // (a star of cracks round the place where the charge lies, bent, nine of them; and pieces of rings between those)
    float crack3 = 0.0; if (uCrack > 0.0) { vec2 d3 = hp - vec2(-12.0, 104.0); d3.x *= 0.86; float r3 = length(d3), a3 = atan(d3.y, d3.x) * 1.4323945, id3 = floor(a3), far3 = 150.0 * uCrack, out3 = smoothstep(far3, far3 * 0.75, r3);
      float bend3 = textureLod(uNoise, vec2(r3 / 210.0, id3 * 0.31 + 0.13), 1.0).r - 0.5 + 0.35 * (textureLod(uNoise, vec2(r3 / 47.0, id3 * 0.17 + 0.6), 1.0).g - 0.5), ray3 = abs(a3 - id3 - 0.5 + 1.5 * bend3 * smoothstep(0.0, 50.0, r3)) * 0.698 * r3, w3 = 0.08 + 0.34 * uCrack * (1.0 - r3 / 170.0) * (0.5 + textureLod(uNoise, vec2(r3 / 33.0, id3 * 0.7), 1.0).r);
      float ring3 = floor(r3 / 36.0 + 0.5), rag3 = 15.0 * (textureLod(uNoise, vec2(a3 * 0.11, ring3 * 0.37), 1.0).b - 0.5), far4 = abs(r3 - ring3 * 36.0 + rag3), part3 = step(0.56, textureLod(uNoise, vec2(id3 * 0.23 + 0.4, ring3 * 0.41), 2.0).r) * step(0.5, ring3);
      crack3 = out3 * smoothstep(5.0, 24.0 + 18.0 * fract(id3 * 0.37), r3) * max(1.0 - smoothstep(w3, w3 + 1.4 * hpx + 0.3, ray3), 0.85 * part3 * (1.0 - smoothstep(0.6 * w3, 0.6 * w3 + 1.4 * hpx + 0.3, far4))); }
#endif
    float down = hp.y, wet3 = smoothstep(0.62, 0.95, hs), px = max(hw.x, hw.y), k1 = 1.0 - smoothstep(0.5, 2.4, hw.y), k2 = 1.0 - smoothstep(0.35, 3.0, hw.x);
    vec2 block = floor(vec2(hp.x / 16.0, down / 2.5)); float own = TH(block + hz), lift = abs(fract(down / 2.5) - 0.5) * 2.5, joint = abs(fract(hp.x / 16.0) - 0.5) * 16.0;
    float big3 = textureLod(uNoise, hp / 210.0 + hz * 0.3, log2(px * 0.61)).r, mid3 = textureLod(uNoise, hp / 43.0 + hz * 0.7, log2(px * 3.0)).g, small3 = textureLod(uNoise, hp / 7.0, log2(px * 18.0)).b;
    vec2 gx = vec2(hw.x, 0.0), gy = vec2(0.0, hw.y); float s1 = textureGrad(uNoise, vec2(hp.x / 61.0 + hz * 0.17, down / 900.0), gx / 61.0, gy / 900.0).g, s2 = textureGrad(uNoise, vec2(hp.x / 17.0 + 0.3, down / 420.0 + hz * 0.21), gx / 17.0, gy / 420.0).r, s3 = textureGrad(uNoise, vec2(hp.x / 5.3 + 0.7, down / 190.0), gx / 5.3, gy / 190.0).b;
    alb = vTint.rgb * (0.66 + 0.68 * big3) * (0.84 + 0.32 * mid3) * mix(1.0, 0.90 + 0.20 * own, k1) * (0.94 + 0.12 * small3);
    float run3 = 0.55 * s1 + 0.45 * s2, long3 = smoothstep(0.0, 26.0, down); alb *= mix(vec3(1.0), vec3(0.34, 0.345, 0.34), 0.92 * long3 * smoothstep(0.47, 0.62, run3 + 0.10 * (s3 - 0.5) + 0.05 * (big3 - 0.5)));
    alb = mix(alb, vec3(0.62, 0.61, 0.575), 0.55 * smoothstep(0.58, 0.70, 0.5 * s2 + 0.5 * s3) * smoothstep(8.0, 40.0, down) * (1.0 - smoothstep(0.5, 0.62, run3)));
    alb = mix(alb, vec3(0.20, 0.105, 0.055), 0.40 * smoothstep(0.64, 0.74, s3) * smoothstep(0.55, 0.62, mid3) * long3);
    alb = mix(alb, vec3(0.050, 0.062, 0.032) * (0.7 + 0.6 * small3), 0.70 * smoothstep(0.42, 0.62, 0.5 * mid3 + 0.5 * s1) * smoothstep(0.55, 1.0, down / vShineHigh(hz)));
    alb *= 1.0 - 0.32 * k1 * clamp((0.10 - lift) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.25 / hw.y) - 0.45 * k2 * clamp((0.12 - (8.0 - joint)) / hw.x + 0.5, 0.0, 1.0) * min(1.0, 0.3 / hw.x);
#ifdef CRACKS
    alb = mix(alb, vec3(0.022), 0.80 * crack3); alb = mix(alb, vec3(0.050, 0.055, 0.056), 0.7 * uCrack * smoothstep(0.55, 0.75, s2) * smoothstep(-20.0, 40.0, down - 60.0));
#endif
    if (hs > 0.9) { alb = vTint.rgb * (0.55 + 0.9 * small3) * (0.6 + 0.8 * mid3); }      // (broken concrete, inside a block)
    else if (hs > 0.45) { float high3 = smoothstep(7.0, 9.0, down) , low3 = smoothstep(26.0, 34.0, down + 6.0 * (mid3 - 0.5)); alb = mix(alb, vec3(0.50, 0.49, 0.45) * (0.8 + 0.4 * s2), 0.7 * high3 * (1.0 - low3)); alb = mix(alb, vec3(0.052, 0.054, 0.040) * (0.6 + 0.8 * s2), 0.85 * low3); gloss = 0.35 * low3; }
    glow = 0.0;
  } else if (hk < 1.5) {
`;
function look(kit, more = {}) {
  const L = kit.lend.builtLook(); let f = L.fragmentShader, v = L.vertexShader; const was = '  if (hk < 1.5) {\n', at = '  vTint = aTint;';
  if (f && !f.includes(was)) console.warn('The dams stand unpainted: the towns\' paint has changed.'); if (v && !v.includes(at)) console.warn('The dams\' weights hang still: the land\'s shader has changed.');
  f = f.replace(was, PAINT).replace('void main() {', 'float vShineHigh(float n) { return n > 2.5 ? 225.0 : n > 1.5 ? 165.0 : 130.0; }\nvoid main() {');
  if (more.vertex) v = v.replace('void main() {', `${more.pars}\nvoid main() {`).replace(at, `${at}\n${more.vertex}`);
  L.fragmentShader = f; L.vertexShader = v; if (more.uniforms) L.uniforms = { ...L.uniforms, ...more.uniforms }; if (more.defines) { L.defines = { ...L.defines, ...more.defines }; L.fragmentShader = `uniform float uCrack;\n${L.fragmentShader}`; } return kit.use(new kit.THREE.ShaderMaterial(L));
}

// ---- one wall. Its columns are `BLOCK` metres long; where the Third Step will break, the wall ends lower and blocks of the moving mesh stand on it (blocksOf)
const DOWN = [0, 7, 22, 44, 70, 100, 130, 160, 190, 222];
const gapTo = (D, u) => { if (D.n !== GAP.dam) return 0; const m = (GAP.u0 + GAP.u1) / 2, w = (GAP.u1 - GAP.u0) / 2, q = Math.abs(u - m) / w; return q >= 1 ? 0 : Math.round(GAP.to * Math.min(1, (1 - q) * 2.6 + 0.12 * Math.sin(u * 0.7)) / 14) * 14; };
export function columns(D) { const n = Math.round(2 * D.half / BLOCK), out = []; for (let i = -4; i < n + 4; i++) { const a = -D.half + 2 * D.half * i / n, b = -D.half + 2 * D.half * (i + 1) / n; out.push([a, b, gapTo(D, (a + b) / 2)]); } return out; }
const arc = (D, u) => (Math.abs(u) > D.half ? 0 : arcOf(D, u));
function* wall(kit, D) {
  const T = shapes(kit), w = WALL + 0.2, up = WALL + 0.5, r = dice(D.n * 77), cols = columns(D), seen = D.high + 16; T.put(D.x, D.z, D.a, 0, D.crest);
  const P = (u, v, d) => [u, -d, arc(D, u) + v], rows = DOWN.map(d => d * D.high / 222).filter(d => d < D.high).concat([D.high, seen]); let k = 0;
  const strip = (a, b, d0, d1) => { T.solid((a + b) / 2, -(d0 + d1) / 2, arc(D, (a + b) / 2) - 4 + 6).face([P(a, thickAt(D, d1), d1), P(b, thickAt(D, d1), d1), P(b, thickAt(D, d0), d0), P(a, thickAt(D, d0), d0)], GREY, 0, [[a, d1], [b, d1], [b, d0], [a, d0]], D.n, w); };
  for (const [a, b, gap] of cols) {
    for (let i = 0; i < rows.length - 1; i++) if (rows[i + 1] > gap) strip(a, b, Math.max(gap, rows[i]), rows[i + 1]);
    for (const [d0, d1] of [[0, 40], [40, Math.min(150, D.high)], [Math.min(150, D.high), D.high]]) if (d1 > gap && d1 > d0) { const t = Math.max(d0, gap); T.solid((a + b) / 2, -t, arc(D, (a + b) / 2) + 30).face([P(a, 0, d1), P(b, 0, d1), P(b, 0, t), P(a, 0, t)], GREY, 0, [[a, d1], [b, d1], [b, t], [a, t]], D.n, up); }
    if (gap) { const q = thickAt(D, gap); T.solid((a + b) / 2, -400, 0).face([P(a, 0, gap), P(b, 0, gap), P(b, q, gap), P(a, q, gap)], GREY, 0, [[a, 0], [b, 0], [b, q], [a, q]], D.n, WALL + 0.95); }
    if (++k % 6 === 0) yield;
  }
  // (between two columns of which one ends lower: the broken face of the higher one)
  for (let i = 1; i < cols.length; i++) { const g0 = cols[i - 1][2], g1 = cols[i][2]; if (g0 === g1) continue; const u = cols[i][0], lo = Math.max(g0, g1), hi = Math.min(g0, g1), q0 = thickAt(D, hi), q1 = thickAt(D, lo); T.solid(u + (g0 > g1 ? 9 : -9), -(lo + hi) / 2, arc(D, u) + 8).face([P(u, 0, lo), P(u, q1, lo), P(u, q0, hi), P(u, 0, hi)], [0.27, 0.26, 0.24], 0, [[0, lo], [q1, lo], [q0, hi], [0, hi]], D.n, WALL + 0.95); }
  yield;
  // the crest: a road between two parapets, posts with lamps, a kerb of pale stone. Not over the gap: that part goes with the blocks
  let n = 0; for (const [a, b, gap] of cols) { if (!gap) crest(T, D, a, b, kit, n); n++; if (n % 8 === 0) yield; }
  // walks of iron along the face, with a door here and there
  for (const f of D.n === 3 ? [0.27, 0.55, 0.80] : [0.36, 0.70]) { const d = D.high * f, v = thickAt(D, d) + 0.7; for (const [a, b, gap] of cols) { if (gap >= d || Math.abs(a + b) / 2 > D.half * (1.08 - 0.62 * f)) continue; T.solid((a + b) / 2, -d - 6, arc(D, (a + b) / 2) + v).face([P(a, v - 1.2, d), P(b, v - 1.2, d), P(b, v + 1.1, d), P(a, v + 1.1, d)], IRON, 0, [[a, 0], [b, 0], [b, 2], [a, 2]], 0, 1).face([P(a, v + 1.1, d), P(b, v + 1.1, d), P(b, v + 1.1, d - 1.5), P(a, v + 1.1, d - 1.5)], [0.17, 0.17, 0.165], 0, [[a, 0], [b, 0], [b, 1.5], [a, 1.5]], 0, 9.3); } yield; }
  // the lift: a shaft up the whole face with a line of small windows, and its house on the crest
  { const u = D.half * (D.n === 3 ? 0.62 : 0.60), z = arc(D, u) + D.top + 4; T.put(D.x, D.z, D.a, 0, D.crest); const v = d => arc(D, u) + thickAt(D, d); for (let i = 0; i < 6; i++) { const d0 = D.high * i / 6, d1 = D.high * (i + 1) / 6, z1 = v(d1) + 5; for (const s of [-1, 1]) T.solid(u, -(d0 + d1) / 2, z1 - 8).face([[u + s * 5, -d0, v(d0) - 3], [u + s * 5, -d0, v(d0) + 5], [u + s * 5, -d1, z1], [u + s * 5, -d1, v(d1) - 3]], PALE, 0, [[0, d0], [8, d0], [8, d1], [0, d1]], D.n, w); T.solid(u, -(d0 + d1) / 2, z1 - 20).face([[u - 5, -d0, v(d0) + 5], [u + 5, -d0, v(d0) + 5], [u + 5, -d1, z1], [u - 5, -d1, z1]], PALE, 0, [[0, d1 - d0], [10, d1 - d0], [10, 0], [0, 0]], 100 + 1000 * Math.round((d1 - d0) * 10), 2.4); }
    T.hall({ w: 16, d: 13, eaves: 11, rise: 4.5, wall: PALE, tone: COPPER, seed: 0.34, roof: 3, windows: 13, ends: 3, hip: true, over: 0.6, x: u, z, low: -4 }); }
  // two towers in the lake that take the water for the turbines, each with a little bridge to the crest
  for (const s of [-0.23, 0.23]) { const u = D.half * s - (D.n === 3 ? 90 * Math.sign(-s) : 0), z = arc(D, u) - 24; T.put(D.x, D.z, D.a, 0, D.crest).lathe(u, z, [[-90, 8.4], [-1, 8], [0, 9.6], [2.2, 9.6], [2.3, 8], [13, 8]], 18, PALE, up, D.n).lathe(u, z, [[13, 9.4], [13.6, 9.4], [22, 0.01]], 18, COPPER, 19.3, 0).box(u, z + 12, 0.2, 1.4, 4.4, 26, PALE, 12.4); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; T.box(u + Math.cos(a) * 8, z + Math.sin(a) * 8, 5, 10, 1.6, 1.6, DARK, 14.5, 0, null); } { const [lx, lz] = outOf(D, u, z); kit.lamp(lx, D.crest + 23, lz, RED.map(c => c * 3), { size: 1.4, blink: 1, phase: r() }); } }
  yield;
  // the abutments: where the wall goes into the rock, steps of concrete up the slope, and a keeper's house
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) T.put(D.x, D.z, D.a, 0, D.crest).box(s * (D.half + 22 + i * 15), 9, -30, 3 + i * 7, 18, 30 + 4 * i, GREY, w, D.n, PALE);
  yield* T.doneSoft(`dam ${D.n}`, 16000, this.paint);
}
function crest(T, D, a, b, kit, n, y = 0) {
  const m = (a + b) / 2, A = arc(D, a), B = arc(D, b), P = (u, v, h) => [u, h + y, (u === a ? A : B) + v], t = D.top; T.solid(m, y - 30, arc(D, m) + t / 2);
  T.face([P(a, 0, 0), P(b, 0, 0), P(b, t, 0), P(a, t, 0)], ROAD, 0, [[a, 0], [b, 0], [b, t], [a, t]], 0, 12.3);
  for (const [v0, v1] of [[-0.9, 0.7], [t - 0.7, t + 0.9]]) { T.solid(m, y + 0.4, arc(D, m) + (v0 + v1) / 2); for (const v of [v0, v1]) T.face([P(a, v, -1.4), P(b, v, -1.4), P(b, v, 1.5), P(a, v, 1.5)], PALE, 0, [[a, 0], [b, 0], [b, 2.9], [a, 2.9]], 0, 12.2); T.solid(m, y - 9, arc(D, m)).face([P(a, v0, 1.5), P(b, v0, 1.5), P(b, v1, 1.5), P(a, v1, 1.5)], [0.52, 0.51, 0.48], 0, [[a, 0], [b, 0], [b, 1.6], [a, 1.6]], 0, 12.2); }
  if (kit && n % 3 === 1) { const z = arc(D, m); T.box(m, z + 0.3, y, y + 8.5, 0.5, 0.5, IRON, 1).box(m, z + 1.8, y + 8.3, y + 8.7, 0.5, 3.4, IRON, 1); const [lx, lz] = outOf(D, m, z + 3); kit.lamp(lx, D.crest + 8.2, lz, WARM, { size: 1.1 }); }
}

// ---- what of the dams can move: the blocks of the Third Step that will break out, and the six counterweights. aMove: a block's middle (the world's metres) and when it goes (seconds after the first); a weight: which it is, 100 and more
const MOVE = { pars: /* glsl */`
attribute vec4 aMove; uniform float uGone, uDrop[6], uBox[18]; uniform vec4 uBoat;
mat3 tumble(vec3 a, float t) { float c = cos(t), s = sin(t), q = 1.0 - c; return mat3(q * a.x * a.x + c, q * a.x * a.y + s * a.z, q * a.x * a.z - s * a.y, q * a.x * a.y - s * a.z, q * a.y * a.y + c, q * a.y * a.z + s * a.x, q * a.x * a.z + s * a.y, q * a.y * a.z - s * a.x, q * a.z * a.z + c); }`,
vertex: /* glsl */`
  if (aMove.w >= 300.0) { vec3 q = wp.xyz; q.xz = position.xz - aMove.xz; float c = cos(uBoat.w), s = sin(uBoat.w); wp.xyz = vec3(uBoat.x + c * q.x + s * q.z, uBoat.y + position.y + 0.35 * sin(uTime * 1.1), uBoat.z - s * q.x + c * q.z); facing = vec3(c * facing.x + s * facing.z, facing.y, c * facing.z - s * facing.x); wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; }
  else if (aMove.w >= 200.0) { if (uBox[int(aMove.w - 199.5)] < 0.5) wp.y = -9000.0; }
  else if (aMove.w >= 100.0) { float d = uDrop[int(aMove.w - 99.5)]; wp.y -= d; if (d > 190.0) wp.y = -9000.0; }
  else if (uGone > aMove.w) {
    float t = uGone - aMove.w; vec3 mid1 = aMove.xyz, r1 = fract(sin(vec3(dot(mid1, vec3(1.27, 3.11, 0.74)), dot(mid1, vec3(2.69, 1.83, 2.46)), dot(mid1, vec3(1.13, 2.71, 1.24)))) * 4375.85), way = vec3((r1.x - 0.5) * 16.0, 3.0 + 9.0 * r1.y, 17.0 + 26.0 * r1.z);
    float ease = smoothstep(0.0, 0.8, t); mat3 R = tumble(normalize(r1 - vec3(0.5, 0.2, 0.5)), t * ease * (0.5 + 1.5 * r1.y)); mid1.xz = cameraPosition.xz + mod(mid1.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
    wp.xyz = mid1 + R * (wp.xyz - mid1) + way * t * ease - vec3(0.0, 4.9 * t * t, 0.0); facing = R * facing; if (t > 7.0) wp.y = -9000.0;
  }` };
function* moving(kit, gone, drop, box, boat, crack) {
  const T = shapes(kit), D = damOf(GAP.dam), aMove = [], mark = (x, y, z, w) => { while (aMove.length < T.B.pos.length / 3 * 4) aMove.push(kit.X(x), y, kit.Z(z), w); }, C = [0.27, 0.262, 0.24], r = dice(5); let n = 0;
  for (const [a, b, gap] of columns(D)) {
    if (!gap) continue; const m = (a + b) / 2, P = (u, v, d) => [u, -d, arc(D, u) + v], mid = (GAP.u0 + GAP.u1) / 2;
    for (let d0 = 0; d0 < gap; d0 += 14) {
      const d1 = d0 + 14, q0 = thickAt(D, d0), q1 = thickAt(D, d1), k = [m, -(d0 + 7), arc(D, m) + q0 / 2]; T.put(D.x, D.z, D.a, 0, D.crest).solid(...k);
      T.face([P(a, q1, d1), P(b, q1, d1), P(b, q0, d0), P(a, q0, d0)], GREY, 0, [[a, d1], [b, d1], [b, d0], [a, d0]], 3, WALL + 0.2).face([P(a, 0, d1), P(b, 0, d1), P(b, 0, d0), P(a, 0, d0)], GREY, 0, [[a, d1], [b, d1], [b, d0], [a, d0]], 3, WALL + 0.5);
      for (const u of [a, b]) T.face([P(u, 0, d1), P(u, q1, d1), P(u, q0, d0), P(u, 0, d0)], C, 0, [[0, d1], [q1, d1], [q0, d0], [0, d0]], 3, WALL + 0.95); for (const d of d0 ? [d0, d1] : [d1]) T.face([P(a, 0, d), P(b, 0, d), P(b, d === d0 ? q0 : q1, d), P(a, d === d0 ? q0 : q1, d)], C, 0, [[a, 0], [b, 0], [b, q0], [a, q0]], 3, WALL + 0.95);
      if (!d0) crest(T, D, a, b, null, 0);
      // (it bursts low in the middle, and what stood on that comes after)
      const [bx, bz] = outOf(D, m, k[2]); mark(bx, D.crest - d0 - 7, bz, 0.15 + 0.011 * Math.hypot(m - mid, (d0 - 104) * 1.2) + 0.5 * r() * (d0 < 90 ? 1 : 0.3) + (d0 < 60 ? 0.35 : 0)); if (++n % 24 === 0) yield;
    }
  }
  // the counterweights: a block of iron in a cage, white bands on it, on two chains
  let w = 0; const [sx, sy, sz] = TOWER.weight; for (const D2 of DAMS) for (let i = 0; i < D2.gates.length; i++, w++) {
    const u = D2.gates[i], [x, y, z] = onDam(D2, u, D2.top + 16, 0), t = TOWER.high - TOWER.hang; T.put(x, z, D2.a, 0, y + TOWER.hang).box(0, 0, -sy / 2, sy / 2, sx, sz, [0.32, 0.055, 0.035], 19.3, 0);
    for (const h of [-0.28, 0.28]) T.box(0, 0, sy * h - 0.8, sy * h + 0.8, sx + 0.5, sz + 0.5, [0.72, 0.70, 0.64], 19.3, 0); for (const a of [-1, 1]) T.bar([a * 4.5, sy / 2, 0], [a * 4.5, t - 2, 0], 0.45, IRON); mark(x, y + TOWER.hang, z, 100 + w);
  }
  yield;
  // the charges: a crate as large as a lorry, banded yellow and black, on a trestle astride the road, a red lamp on it (its light is the mission's)
  for (const D2 of DAMS) for (let i = 0; i < 6; i++) { const q = chargeAt(D2, i), Y = [0.46, 0.33, 0.035], K = [0.028, 0.028, 0.026]; T.put(q.x, q.z, D2.a, 0, q.y); for (const s of [-1, 1]) for (const v of [-1, 1]) T.bar([s * 3, -1.8, v * 1.7], [s * 4.2, -6.2, v * 4.6], 0.26, [0.20, 0.15, 0.10]); for (let j = 0; j < 5; j++) T.box(-3.4 + j * 1.7, 0, -1.9, 1.9, 1.7, 4.2, j & 1 ? K : Y, 1); T.box(0, 0, 1.9, 3.1, 1.2, 1.2, [0.34, 0.03, 0.02], 1).tube([[3.5, -1, 0], [8, -5.5, 1], [16, -5.6, 1.4]], 0.12, K, 3, 1); mark(q.x, q.y, q.z, 200 + (3 - D2.n) * 6 + i); }
  // the launch on the lake: grey, a wheelhouse, a mast with a lamp, an awning over whoever sits at the box
  T.put(0, 0, 0, 0, 0).face([[-2.2, 1.5, 7], [2.2, 1.5, 7], [2.5, 1.7, -3], [-2.5, 1.7, -3]], [0.22, 0.17, 0.11], 0, [[0, 0], [4, 0], [4, 10], [0, 10]], 0, 1); for (const s of [-1, 1]) T.solid(0, 1, 0).face([[s * 2.2, 1.9, 7], [s * 1.9, -0.6, 7], [s * 2.0, -0.6, -4], [s * 2.6, 2.1, -4]], [0.16, 0.18, 0.18], 0, [[0, 0], [2, 0], [2, 11], [0, 11]], 0, 1).face([[s * 2.6, 2.1, -4], [s * 2.0, -0.6, -4], [0, -0.4, -9.5], [0, 2.7, -10]], [0.16, 0.18, 0.18], 0, [[0, 0], [2, 0], [2, 6], [0, 6]], 0, 1); T.solid(0, 1, 0).face([[-2.2, 1.9, 7], [2.2, 1.9, 7], [1.9, -0.6, 7], [-1.9, -0.6, 7]], [0.14, 0.15, 0.15], 0, [[0, 0], [4, 0], [4, 2], [0, 2]], 0, 1).face([[-2.6, 2.1, -4], [2.6, 2.1, -4], [0, 2.7, -10]], [0.24, 0.22, 0.17], 0, [[0, 0], [5, 0], [2, 6]], 0, 1);
  T.box(0, -1.5, 1.6, 4.3, 3.2, 3.4, [0.42, 0.42, 0.39], 1).box(0, -1.5, 4.3, 4.6, 3.8, 4.2, [0.20, 0.21, 0.20], 1).box(0, -3.25, 2.8, 3.9, 2.8, 0.12, DARK, 14.4, 0, null).box(0, 4, 3.4, 3.6, 4, 5, [0.23, 0.24, 0.17], 1); for (const s of [-1, 1]) T.bar([s * 1.8, 1.7, 6.2], [s * 1.8, 3.5, 6.2], 0.1, IRON); T.bar([0, 4.6, -1], [0, 9.4, -1], 0.13, IRON); mark(0, 0, 0, 300);
  T.pad(); const m = T.done('dams: what moves', 14000, look(kit, { ...MOVE, uniforms: { uGone: gone, uDrop: drop, uBox: box, uBoat: boat, uCrack: crack }, defines: { CRACKS: 1 } })); if (m?.geometry) m.geometry.setAttribute('aMove', new kit.THREE.BufferAttribute(new Float32Array(aMove), 4)); yield;
}
// ---- the sluices' towers: two legs of lattice astride the crest road, a house of tin across their heads with the winch in it, and an arm out over the valley for the weight
function* towers(kit) {
  const T = shapes(kit); let any = false;
  for (const D of DAMS) for (const u of D.gates) {
    any = true; const [x, y, z] = onDam(D, u, D.top / 2, 0), H = TOWER.high, W = TOWER.wide; T.put(x, z, D.a, 0, y);
    for (const s of [-1, 1]) for (const v of [-1, 1]) T.lattice(s * W / 2, v * (D.top / 2 - 1.2), 0, H, 3.2, 2.4, IRON, 0.32, 4); for (const s of [-1, 1]) for (const h of [14, 30]) T.bar([s * W / 2, h, -D.top / 2 + 1.5], [s * W / 2, h, D.top / 2 - 1.5], 0.4, IRON);
    T.box(0, 6, H, H + 1.2, W + 7, D.top + 20, IRON, 19.3).hall({ w: W + 4, d: D.top - 1, eaves: H + 7.5, rise: 3, wall: [0.30, 0.31, 0.30], kind: 0, tone: [0.24, 0.10, 0.06], roof: 3, windows: 15, ends: 15, seed: 0.4, low: H + 1, x: 0, z: 0 });
    for (const s of [-1, 1]) { T.bar([s * 6.5, H + 0.4, -D.top / 2], [s * 6.5, H + 0.4, TOWER.out], 0.8, IRON).bar([s * 6.5, H - 13, D.top / 2 - 1], [s * 6.5, H, TOWER.out - 5], 0.55, IRON); } kit.lamp(x, y + H + 11.5, z, [2.4, 0.25, 0.15], { size: 1.6, blink: 1, phase: u * 0.01 }); kit.lamp(x, y + H - 1, z + 13, COLD, { size: 1.5 }); kit.lamp(x - W / 2, y + 9, z, WARM, { size: 1.2 }); yield;
  }
  if (any) yield* T.doneSoft('sluice towers', 8000);
}
// ---- the power houses, Dynamo Hall and its pipes
const ribs = (T, w, d, eaves, rise, col, n) => { for (let i = 0; i <= n; i++) { const x = -w / 2 + w * i / n; let p = null; for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8, q = [x, eaves + Math.sin(a) * rise, -Math.cos(a) * d / 2]; if (p) T.bar(p, q, 0.55, col); p = q; } for (const s of [-1, 1]) T.bar([x, -6, s * d / 2], [x, eaves, s * d / 2], 0.7, col); } };
function* houses(kit) {
  const T = shapes(kit), G = kit.heightAt;
  for (const H of HOUSES) { const g = Math.min(G(H.x, H.z), G(H.x - H.w / 2, H.z), G(H.x + H.w / 2, H.z)) + 1; T.put(H.x, H.z, H.a, 0, g).hall({ w: H.w, d: H.d, eaves: H.high, rise: 5, wall: [0.42, 0.40, 0.36], tone: [0.17, 0.18, 0.18], roof: 3, windows: 13, ends: 13, seed: 0.62, low: -16, front: 20 }).box(0, H.d / 2 + 5, -14, 1.5, H.w + 8, 12, GREY, 12.3); const D = damOf(H.dam); for (let i = -1; i <= 1; i++) { const q = thickAt(D, D.high * 0.86), z1 = arcOf(D, H.u + i * 26) + q - H.v; T.tube([[i * 26, D.crest - D.high * 0.86 - g, z1 - 4], [i * 26, D.crest - D.high * 0.86 - g - 3, z1 + 8], [i * 26, 6, -H.d / 2 - 6], [i * 26, 5, -H.d / 2 + 2]], 3.1, [0.24, 0.25, 0.24], 8); }
    for (let i = -2; i <= 2; i++) { const [lx, lz] = outOf(D, H.u + i * H.w / 5, H.v + H.d / 2 + 2); kit.lamp(lx, g + 9, lz, WARM, { size: 1.3 }); } yield; }
  // Dynamo Hall: iron and glass, a vault as high as a church. By day one sees the sky in it, at night it stands there like a lantern
  { const H = HALL, g = Math.max(H.y, G(H.x, H.z)) + 0.5, W = H.w, d = H.d, N = 16, GL = [0.10, 0.135, 0.14]; T.put(H.x, H.z, H.a, 0, g); T.box(0, 0, -18, 3, W + 6, d + 6, [0.40, 0.375, 0.33], 12.4);
    for (let i = 0; i < N; i++) { const a = -W / 2 + W * i / N, b = a + W / N; for (const s of [-1, 1]) T.solid(0, 10, 0).face([[a, 3, s * d / 2], [b, 3, s * d / 2], [b, H.eaves, s * d / 2], [a, H.eaves, s * d / 2]], GL, 0.75, [[a, 0], [b, 0], [b, 18], [a, 18]], 1, 1); for (let k = 0; k < 8; k++) { const p = Math.PI * k / 8, q = Math.PI * (k + 1) / 8, y0 = H.eaves + Math.sin(p) * H.rise, y1 = H.eaves + Math.sin(q) * H.rise, z0 = -Math.cos(p) * d / 2, z1 = -Math.cos(q) * d / 2; T.solid(0, 0, 0).face([[a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1]], GL, k === 3 || k === 4 ? 0.42 : 0.62, [[a, 0], [b, 0], [b, 9], [a, 9]], 1, 1); } }
    yield; ribs(T, W, d + 0.8, H.eaves, H.rise + 0.4, IRON, N); for (const s of [-1, 1]) for (const y of [3.4, 12, H.eaves]) T.bar([-W / 2, y, s * (d / 2 + 0.5)], [W / 2, y, s * (d / 2 + 0.5)], 0.5, IRON);
    // its two ends: brick, with a wheel of a window, and a square tower for the wires at the valley's end
    for (const s of [-1, 1]) { const x = s * W / 2, pts = [[x, -10, -d / 2], [x, -10, d / 2]], B = [0.27, 0.125, 0.082]; for (let k = 8; k >= 0; k--) { const a = Math.PI * k / 8; void pts; void a; } for (let k = 0; k < 8; k++) { const p = Math.PI * k / 8, q = Math.PI * (k + 1) / 8, A = [x, H.eaves + Math.sin(p) * H.rise, -Math.cos(p) * d / 2], C = [x, H.eaves + Math.sin(q) * H.rise, -Math.cos(q) * d / 2]; T.solid(0, 5, 0).face([[x, -10, A[2]], [x, -10, C[2]], C, A], B, 0, [[A[2] + 30, 0], [C[2] + 30, 0], [C[2] + 30, C[1]], [A[2] + 30, A[1]]], 2, 12.3); } for (let k = 0; k < 12; k++) { const p = k / 12 * 6.283, q = (k + 1) / 12 * 6.283, R = 11; T.solid(0, 24, 0).face([[x + s * 0.3, 23, 0], [x + s * 0.3, 23 + Math.sin(p) * R, Math.cos(p) * R], [x + s * 0.3, 23 + Math.sin(q) * R, Math.cos(q) * R]], GL, 0.95, [[0, 0], [1, 0], [1, 1]], 1, 1); } }
    T.box(W / 2 + 9, 0, -12, 46, 15, 15, [0.27, 0.125, 0.082], 12.3).box(W / 2 + 9, 0, 46, 48, 17, 17, PALE, 12.4); for (const s of [-1, 1]) for (const y of [30, 38]) T.box(W / 2 + 9 + s * 5, 8.2, y, y + 4, 2.6, 0.5, DARK, 14.4, 0, null);
    const c = Math.cos(H.a), n = Math.sin(H.a); for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) { const u = i * W / 9, v = s * (d / 2 + 7); kit.lamp(H.x + u * c - v * n, g + 7, H.z + u * n + v * c, i % 2 ? WARM : COLD, { size: 1.5 }); }
    // the yard of its transformers: grey boxes with ribs, steel gantries
    for (let i = 0; i < 6; i++) { const x = -70 + i * 26; T.put(H.x, H.z, H.a, 0, g).box(x, d / 2 + 30, -8, 6.5, 9, 7, [0.23, 0.25, 0.25], 15.4).lattice(x + 13, d / 2 + 42, -6, 19, 2.2, 1.6, STEEL, 0.2, 2); if (i) T.bar([x - 13, 18.5, d / 2 + 42], [x + 13, 18.5, d / 2 + 42], 0.5, STEEL); } yield; }
  // four pipes down the slope from the First Step to it, on saddles, a man could walk upright in them
  { const D = damOf(1); for (let i = 0; i < 4; i++) { const [x0, z0] = outOf(D, 74 + i * 13, 52), x1 = HALL.x + 42 + i * 13, z1 = HALL.z - HALL.d / 2 - 12, pts = []; for (let k = 0; k <= 7; k++) { const t = k / 7, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = Math.max(G(x, z) + 4.5, HALL.y + 6); pts.push([x - D.x, y - 900, z - D.z]); } T.put(D.x, D.z, 0, 0, 900).tube(pts, 2.9, [0.26, 0.27, 0.26], 8); } yield; }
  yield* T.doneSoft('power houses', 9000);
}
// ---- the great wires: pylons with three arms, six wires, from ridge to ridge. Seen, never hit
export function pylons() { const out = []; for (const L of LINES) { const P = [L.from, ...L.via, L.to], line = []; let left = 0; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az); for (let s = left; s < l; s += L.every) { line.push([ax + (bx - ax) * s / l, az + (bz - az) * s / l]); left = s + L.every - l; } } out.push(line); } return out; }
function* wires(kit) {
  const T = shapes(kit), G = kit.heightAt, H = 58, ARMS = [[34, 13], [43, 10.5], [52, 8]]; let n = 0;
  for (const line of pylons()) for (let i = 0; i < line.length; i++) {
    const [x, z] = line[i], a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], way = Math.atan2(b[1] - a[1], b[0] - a[0]), g = G(x, z); T.put(x, z, way, 0, g).lattice(0, 0, -3, 33, 9.5, 3.4, STEEL, 0.34, 4).lattice(0, 0, 33, H, 3.4, 1.4, STEEL, 0.24, 3);
    for (const [y, r] of ARMS) for (const s of [-1, 1]) T.bar([0, y, s * 1.2], [0, y - 0.6, s * r], 0.36, STEEL).bar([0, y + 3.2, s * 1.0], [0, y - 0.6, s * r], 0.24, STEEL).bar([0, y - 0.6, s * r], [0, y - 4.0, s * r], 0.2, [0.34, 0.20, 0.12]);
    if (i + 1 < line.length) { const [x1, z1] = line[i + 1], c = line[Math.min(line.length - 1, i + 2)], w1 = Math.atan2(c[1] - z, c[0] - x), l = Math.hypot(x1 - x, z1 - z), g1 = G(x1, z1), sag = 11; T.put(x, z, 0, 0, 0);
      for (const [y, r] of ARMS) for (const s of [-1, 1]) { const p = [-Math.sin(way) * s * r, g + y - 4, Math.cos(way) * s * r], q = [x1 - x - Math.sin(w1) * s * r, g1 + y - 4, z1 - z + Math.cos(w1) * s * r]; let o = p; for (let k = 1; k <= 4; k++) { const t = k / 4, e = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - 4 * sag * t * (1 - t), p[2] + (q[2] - p[2]) * t]; T.wire(o, e); o = e; } } void l; }
    if (n % 5 === 0) kit.lamp(x, g + H + 1, z, [2.2, 0.22, 0.12], { size: 1.3, blink: 1, phase: n * 0.13 }); if (++n % 3 === 0) yield;
  }
  yield* T.doneSoft('the great wires', 5200);
}

// ---- the lakes: one draw. Dark and still; the mountains stand in them upside down (the look goes on over the heights until it meets one), cat's paws of wind wander over them
const LAKE_VERT = /* glsl */`
precision highp float; precision highp int; attribute float aWhich; uniform vec3 uEye, uLevel; varying vec3 vP; varying float vWhich;
void main() { vP = vec3(position.x, aWhich < 0.5 ? uLevel.x : aWhich < 1.5 ? uLevel.y : uLevel.z, position.z); vWhich = aWhich; vec3 from = vP - vec3(uEye.x, cameraPosition.y, uEye.z); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0); gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999995); }`;
const LAKE_FRAG = /* glsl */`
precision highp float; precision highp int; uniform sampler2D uNoise, uShade; uniform vec3 uEye, uMud, uStirs; uniform vec4 uGap, uFront; uniform vec2 uFrontWay; uniform float uMistK; uniform sampler2D uWeather; uniform vec3 uDrift; uniform vec4 uCloudSea; varying vec3 vP; varying float vWhich;
${LIT}${HEIGHTS_GLSL}${SEA_LID}
vec3 skyAt(vec3 r) { return skyLow(r.xz, asin(clamp(r.y, 0.0, 1.0))); }
float evenAt(vec2 p) { vec2 q = (p + uGrid.z) / (2.0 * uGrid.z / uGrid.w), f = floor(q), t = q - f; ivec2 i = ivec2(f); return uGrid.y + uGrid.x * mix(mix(near1(i), near1(i + ivec2(1, 0)), t.x), mix(near1(i + ivec2(0, 1)), near1(i + ivec2(1, 1)), t.x), t.y); }
void main() {
  float uStir = vWhich < 0.5 ? uStirs.x : vWhich < 1.5 ? uStirs.y : uStirs.z; vec3 from = vP - vec3(uEye.x, cameraPosition.y, uEye.z); float dist = length(from); vec3 rd = from / dist; float metres = dist * 0.0011 / max(-rd.y, 0.03), deep = vP.y - landAt(vP.xz); if (deep < -0.6 || cameraPosition.y < vP.y - 0.5) discard; if (uGap.w > 0.0 && vWhich < 0.5 && distance(vP.xz, uGap.xy) < uGap.z) discard;
  vec2 p = vP.xz; float big = textureLod(uNoise, p / 1900.0 + uTime * vec2(0.0016, 0.0009), 0.0).r, paw = smoothstep(0.50, 0.66, 0.65 * big + 0.35 * textureLod(uNoise, p / 520.0 + uTime * vec2(-0.004, 0.006), 0.0).g + 0.10 * uStir), fade = 1.0 / (1.0 + metres * 0.35), l1 = log2(max(metres, 0.05) * 128.0 / 37.0), l2 = log2(max(metres, 0.05) * 128.0 / 9.0);
  vec2 n = (textureLod(uNoise, p / 37.0 + uTime * vec2(0.021, 0.013), max(l1, 0.0)).rg + textureLod(uNoise, vec2(p.y, -p.x) / 31.0 + uTime * vec2(-0.017, 0.024), max(l1, 0.0)).gb - 1.0) * 0.5 + (textureLod(uNoise, p / 9.0 + uTime * vec2(0.05, -0.04), max(l2, 0.0)).rg - 0.5) * 0.35 * fade;
  vec3 N = normalize(vec3(n.x, 0.0, n.y) * (mix(0.012, 0.15, paw) + 0.25 * uStir) + vec3(0.0, 1.0, 0.0)), r = reflect(rd, N); r.y = max(r.y, 0.004); r = normalize(r);
  float see = max(dot(-rd, N), 0.0), f = 0.021 + 0.979 * pow(1.0 - see, 5.0); f = mix(f, f * 0.72, paw); vec3 sky = skyAt(r), sunW = uSunLow * uSunK, amb = mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.5) * uAmbK, grey9 = vec3(0.0); float hit = 0.0, lid9 = seaLid(vec3(vP.x + 32768.0, vP.y, vP.z + 32768.0));
  if (lid9 > 0.0) { sunW *= 1.0 - 0.94 * lid9; amb = seaLit(amb, 1.0 - uCloudSea.z * lid9); grey9 = seaLit(uAmbSky * uAmbK, 2.0) * (2.2 * (1.0 - uCloudSea.z)); sky = mix(sky, grey9, lid9); }      // (under a lid of cloud no sun and no blue sky lie in it, but the lid)
  if (f > 0.03) { float t = 40.0, step1 = 1.42; vec3 q; float h = 0.0, was = 0.0, a = 0.0, b = 0.0, most9 = -1e4; bool met = false;
    // (how far the hills rise over the glance at the most, on all its way: hardly at all at a ridge's edge, a great deal behind it. By that the edge is soft. Asked only whether one is met, a point every twenty metres, it was the teeth of a saw. Round 38)
    for (int i = 0; i < 14; i++) { q = vP + r * t; vec2 g = (q.xz + uGrid.z) / (2.0 * uGrid.z / uGrid.w); h = uGrid.y + uGrid.x * near1(ivec2(floor(g + 0.5))); float c = h - q.y; if (c > most9) { most9 = c; if (!met) { a = b = t; } } if (c > 0.0 && !met) { met = true; a = was; b = t; } was = t; t *= step1; }
    { float wide1 = 9.0 + 0.011 * b; hit = smoothstep(-wide1, wide1, most9); }
    if (hit > 0.0) { for (int i = 0; i < 5; i++) { float m = 0.5 * (a + b); q = vP + r * m; h = evenAt(q.xz); if (h > q.y) b = m; else a = m; } q = vP + r * b; vec2 uv = (q.xz + uGrid.z) / (2.0 * uGrid.z);
      float sun1 = texture2D(uShade, uv).r, n1 = textureLod(uNoise, q.xz / 170.0, 2.0).r, n2 = textureLod(uNoise, q.xz / 610.0, 1.0).g; vec3 wood = vec3(0.019, 0.027, 0.018), rock = vec3(0.185, 0.182, 0.172), snow = vec3(0.70, 0.73, 0.78), a1; float lean1 = 0.5; { vec2 s1 = vec2(evenAt(q.xz + vec2(50.0, 0.0)) - evenAt(q.xz - vec2(50.0, 0.0)), evenAt(q.xz + vec2(0.0, 50.0)) - evenAt(q.xz - vec2(0.0, 50.0))) / 100.0; lean1 = max(dot(normalize(vec3(-s1.x, 1.0, -s1.y)), uSunDir), 0.0); a1 = mix(wood, rock * (0.65 + 0.7 * n1), max(smoothstep(0.85, 1.35, length(s1) + 0.5 * (n1 - 0.5)), smoothstep(1720.0, 2050.0, q.y + 500.0 * (n2 - 0.5) + 260.0 * (n1 - 0.5)))); } a1 = mix(a1, snow, smoothstep(2180.0, 2420.0, q.y + 420.0 * (n1 - 0.5)));
      float d1 = b; vec3 lit = a1 * (sunW * sun1 * 0.55 * lean1 + amb * 1.9) * 0.86; vec3 left = airLeft(uHazeB * d1 * airShare(vP.y, q.y), thinAir(d1, vP.y)); sky = mix(sky, mix(mix(skyAt(normalize(vec3(r.x, 0.03, r.z))), grey9, lid9), lit, left), hit); }
  }
  // (the flood that comes down toward this lake lies in it before it is there: its wall, brown and torn, and the spray over it)
  if (uFront.w > 0.0 && f > 0.03) { float den = dot(r.xz, uFrontWay), way = dot(uFront.xz - vP.xz, uFrontWay); if (den < -0.02 && way < -5.0) { float t9 = way / den, y9 = vP.y + r.y * t9, over9 = y9 - uFront.y; vec2 q9 = vP.xz + r.xz * t9 - uFront.xz; float side9 = abs(dot(q9, vec2(-uFrontWay.y, uFrontWay.x))), n9 = textureLod(uNoise, vec2(side9 / 210.0, uTime * 0.05 + y9 / 160.0), 1.0).r; if (t9 < 3600.0 && side9 < 620.0) { float h9 = 40.0; vec3 c9 = mix(vec3(0.085, 0.062, 0.040), vec3(0.50, 0.47, 0.41), smoothstep(-0.45 * h9, 0.1 * h9, over9 + 26.0 * (n9 - 0.5))) * (amb * 2.0); float a9 = (1.0 - smoothstep(-6.0, 1.1 * h9, over9 + 34.0 * (n9 - 0.5))) * smoothstep(620.0, 420.0, side9); sky = mix(sky, mix(skyAt(normalize(vec3(r.x, 0.03, r.z))), c9, airLeft(uHazeB * t9, t9)), a9); } } }
  vec3 body = mix(vec3(0.0085, 0.0225, 0.0245), uMud, uStir) * (amb * 2.4 + sunW * 0.5 * max(uSunDir.y, 0.0)) * (0.85 + 0.3 * big); body = mix(vec3(0.052, 0.058, 0.050) * (amb * 2.2 + sunW * 0.4 * max(uSunDir.y, 0.0)), body, smoothstep(0.0, 5.0, deep));
  vec3 col = mix(body, sky, clamp(f, 0.0, 1.0)); float glint = pow(max(dot(r, uSunDir), 0.0), mix(900.0, 160.0, paw)) * (1.0 - hit); col += sunW * glint * mix(3.0, 1.3, paw) * smoothstep(0.0, 0.05, uSunDir.y) * f * 6.0;
  float foam = uStir * smoothstep(0.56, 0.72, textureLod(uNoise, p / 61.0 + uTime * vec2(0.01, 0.03), max(l1, 0.0)).g + 0.25 * (big - 0.5)); col = mix(col, vec3(0.42, 0.40, 0.35) * (amb * 2.2 + sunW * 0.3), 0.6 * foam);
  // (mist that lies on it on a cold morning: in banks, with holes between them)
  if (uMistK > 0.6) { float bank = smoothstep(0.36, 0.68, 0.68 * textureLod(uNoise, p / 2100.0 + uTime * vec2(0.0009, 0.0005), 1.0).r + 0.32 * textureLod(uNoise, p / 690.0 - uTime * vec2(0.0012, 0.0007), 1.0).g), thick = smoothstep(0.6, 1.0, uMistK) * (0.008 + 0.16 * bank) / max(-rd.y, 0.05); vec3 pale = skyLow(rd.xz, 0.10); pale = mix(pale, vec3(dot(pale, vec3(0.25, 0.60, 0.15))) * vec3(0.94, 1.0, 1.08), 0.72) * (0.86 + 0.22 * bank); pale = mix(pale, vec3(0.56, 0.645, 0.75) * (dot(amb, vec3(0.25, 0.60, 0.15)) * 5.2 + dot(sunW, vec3(0.10, 0.45, 0.45)) * 0.2), 0.8); col = mix(col, pale, (1.0 - exp(-thick)) * 0.92); }
  vec3 air = airColor(skyLow(rd.xz, 0.004), uAmbSky, dist, uSunDir.y); if (lid9 > 0.0) air = mix(air, vec3(dot(air, vec3(0.30, 0.55, 0.15))) * vec3(0.80, 0.86, 0.93) * (1.2 * (1.0 - uCloudSea.z)), lid9); col = mix(air, col, airLeft(uHazeB * dist * airShare(cameraPosition.y, vP.y), thinAir(dist, cameraPosition.y)));
  gl_FragColor = vec4(col, 1.0);
}`;
export const LAND_U = ['uEye', 'uHeights', 'uFar', 'uGrid', 'uShade', 'uMistK'];
export const landLight = kit => ({ ...lightFor(kit), ...Object.fromEntries(LAND_U.map(k => [k, kit.land.u?.[k]]).filter(e => e[1])) });
export const plain = T => ({ side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
function lakes(kit) {
  const T = kit.THREE, P = [], W = [], I = []; LAKES.forEach((L, k) => { const o = P.length / 3; for (const [x, z] of L.ring) { P.push(x, L.level, z); W.push(k); } for (const f of T.ShapeUtils.triangulateShape(L.ring.map(p => new T.Vector2(p[0], p[1])), [])) I.push(o + f[0], o + f[1], o + f[2]); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aWhich', new T.BufferAttribute(new Float32Array(W), 1)); g.setIndex(I);
  const u = { ...landLight(kit), ...lightFor(kit, ['uWeather', 'uDrift', 'uCloudSea']), uLevel: { value: new T.Vector3(...LAKES.map(L => L.level)) }, uStirs: { value: new T.Vector3() }, uFront: { value: new T.Vector4(0, 0, 0, 0) }, uFrontWay: { value: new T.Vector2(0, 1) }, uGap: { value: new T.Vector4(0, 0, 0, 0) }, uMud: { value: new T.Vector3(0.060, 0.046, 0.030) } }, m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'lakes', vertexShader: LAKE_VERT, fragmentShader: LAKE_FRAG, uniforms: u, ...plain(T) }))); m.name = 'lakes'; m.frustumCulled = false; m.renderOrder = -1; kit.use(g); kit.add(m, { see: 26000, x: 9200, z: 2000, r: 9000 }); return u;
}

// ---- water that falls: over a crest, out of three gates in an arc, through the gap; and the little that always runs over the Third Step. aRun: metres across, how far down (0 to 1), which, how fast it goes there (metres a second)
const FALL_VERT = /* glsl */`
precision highp float; attribute vec4 aRun; uniform vec3 uEye; uniform float uPour[12], uLake; varying vec4 vRun; varying vec3 vLit, vAir1, vLeft; varying float vMuch, vDist;
${LIT}
void main() { int i = int(aRun.z + 0.5); vMuch = uPour[i]; vRun = aRun; vec3 p = position; if (i == 9 && aRun.y < 0.3) { float e = 1.0 - aRun.y / 0.3; p.y = max(p.y, mix(p.y, uLake - 1.0, e * e)); } vec3 from = p - vec3(uEye.x, cameraPosition.y, uEye.z); if (vMuch < 0.004) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } vDist = length(from); from *= 1.0 - min(0.0015, 2.0 / vDist); vLit = lightOf(from, 0.40); vAir1 = airColor(skyLow(from.xz, 0.004), uAmbSky, vDist, uSunDir.y); vLeft = airLeft(uHazeB * airShare(cameraPosition.y, position.y) * vDist, thinAir(vDist, cameraPosition.y)); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0); }`;
const FALL_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uBrown; varying vec4 vRun; varying vec3 vLit, vAir1, vLeft; varying float vMuch, vDist;
void main() {
  float kind = floor(vRun.z + 0.5), v = vRun.y, x = vRun.x, down = vRun.w, lod = log2(max(vDist * 0.0011, 0.05) * 128.0 / 14.0), t = uTime; bool gap = kind > 8.5 && kind < 9.5;
  x += 5.0 * (textureLod(uNoise, vec2(x / 330.0, down / 620.0 - t * 0.08), 3.0).b - 0.5);
  float a = textureLod(uNoise, vec2(x / 58.0, down / 430.0 - t * 0.115), max(lod - 2.0, 0.0)).r, b = textureLod(uNoise, vec2(x / 23.0 + 0.4, down / 240.0 - t * 0.20), max(lod - 0.7, 0.0)).g, c = textureLod(uNoise, vec2(x / 8.5, down / 95.0 - t * 0.48), max(lod + 0.7, 0.0)).b, n = 0.48 * a + 0.36 * b + 0.16 * c;
  float thick = gap ? 1.0 : smoothstep(0.72 - 0.62 * vMuch, 0.90 - 0.62 * vMuch, n + 0.10 * (1.0 - v)), edge = kind > 2.5 && kind < 8.5 || kind > 10.5 ? smoothstep(1.0, 0.55, abs(fract(vRun.x / 100.0 + 0.5) - 0.5) * 2.0 + 0.6 * (n - 0.5)) : kind > 9.5 ? smoothstep(17.0, 9.0, abs(x + 160.0) + 16.0 * (n - 0.45) + 3.0 * v) * (0.35 + 0.65 * smoothstep(0.36, 0.56, c)) : 1.0;
  float white = smoothstep(0.40, 0.66, n + (gap ? 0.26 * v - 0.13 : 0.22 * v + 0.01)); vec3 col = mix(uBrown * (0.30 + 1.2 * b), vec3(0.52, 0.50, 0.45) * (0.45 + 0.90 * c), white) * vLit * (gap ? 0.72 : 0.85); float al = clamp(thick * edge * (gap ? 1.0 : 0.55 + 0.45 * white), 0.0, 0.97) * smoothstep(0.0, 0.03, v) * (gap ? 1.0 : smoothstep(1.0, 0.93, v)) * smoothstep(0.0, 0.06, vMuch);
  if (al < 0.012) discard; gl_FragColor = vec4(mix(vAir1, col, vLeft), al);
}`;
// which of the twelve: 0 1 2 over the crest of the Third, Second, First; 3 4 5 the Second's gates, 6 7 8 the First's; 9 the gap; 10 what always runs over the Third; 11 jets out of its cracks
function falls(kit) {
  const T = kit.THREE, P = [], R = [], I = [], sheet = (rows, cols, f) => { const o = P.length / 3; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const q = f(i / rows, j / cols); P.push(q[0], q[1], q[2]); R.push(q[3], i / rows, q[4], q[5]); } for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = o + i * (cols + 1) + j; I.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2); } };
  const at = (D, u, y, w, ...more) => { const [x, z] = outOf(D, u, w); return [x, y, z, ...more]; };
  DAMS.forEach((D, k) => {
    const face = (u, v, which) => { if (v < 0.08) { const q = v / 0.08; return at(D, u, D.crest + 5.5 - 1.5 * q, arcOf(D, u) - 8 + (D.top + 9) * q, u, which, 20 * q); } const d = (v - 0.08) / 0.92 * D.high; return at(D, u, D.crest + 4 - d, arcOf(D, u) + thickAt(D, d) + 3 + 8 * Math.sqrt(d / D.high), u, which, 20 + d); };
    sheet(9, 26, (v, w) => face((w * 2 - 1) * (D.half - 8), v, k)); if (D.n === 3) sheet(9, 6, (v, w) => { const q = face(-160 + (w - 0.5) * 34, v, 10); q[1] -= v < 0.08 ? 4.6 : 0; return q; });
    D.gates.forEach((u, i) => { const d0 = D.high * 0.60, v0 = 40, drop = D.high - d0 + 2, tt = Math.sqrt(drop / 4.9); for (const turn of [0, 1]) sheet(9, 3, (v, w) => { const s = v * tt, r = 5 + 9 * v, q = (w - 0.5) * 2 * r; return at(D, u + (turn ? 0 : q), D.crest - d0 - 4.9 * s * s + (turn ? q * 0.7 : 0), arcOf(D, u) + thickAt(D, d0) - 2 + v0 * s, (w - 0.5) * 99, 3 + (k - 1) * 3 + i, s * 45); }); });
  });
  // jets out of the cracks of the Third Step, before it goes
  { const D = damOf(3); for (const [u, d0, v0] of [[-86, 118, 24], [-44, 76, 19], [-6, 128, 30], [34, 92, 22], [71, 134, 26]]) { const tt = Math.sqrt((D.high - d0) / 4.9); for (const turn of [0, 1]) sheet(8, 2, (v, w) => { const t = v * tt, r = 0.7 + 3.6 * v * v, q = (w - 0.5) * 2 * r; return at(D, u + (turn ? 0 : q), D.crest - d0 - 4.9 * t * t + (turn ? q * 0.7 : 0), arcOf(D, u) + thickAt(D, d0) - 1 + v0 * t, (w - 0.5) * 99, 11, t * 40); }); } }
  // the gap: the lake draws down toward it, goes over what is left of the wall, and falls
  { const D = damOf(3), m = (GAP.u0 + GAP.u1) / 2, h = (GAP.u1 - GAP.u0) / 2; sheet(16, 14, (v, w) => { const q = w * 2 - 1, wide = h * (v < 0.3 ? 2.4 - 4.75 * v : 0.975 + 0.35 * (v - 0.3)), u = m + q * wide, dip = 1 - q * q * 0.85, sill = D.crest - 40 - 84 * dip; let y, z; if (v < 0.3) { const e = v / 0.3; y = sill; z = -330 + 330 * e; } else { const e = (v - 0.3) / 0.7; y = sill - (sill - D.foot + 4) * e * e; z = 150 * e; } return at(D, u, y, arcOf(D, Math.max(-D.half, Math.min(D.half, u))) + z, q * h, 9, v * 260); }); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aRun', new T.BufferAttribute(new Float32Array(R), 4)); g.setIndex(I);
  const u = { ...landLight(kit), uPour: { value: new Float32Array(12) }, uLake: { value: 1520 }, uBrown: { value: new T.Vector3(0.125, 0.100, 0.066) } }, mesh = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'falling water', vertexShader: FALL_VERT, fragmentShader: FALL_FRAG, uniforms: u, transparent: true, depthWrite: false, ...plain(T) }))); mesh.name = 'falling water'; mesh.frustumCulled = false; mesh.renderOrder = 4; kit.use(g); kit.add(mesh, { see: 13000, x: 9100, z: 4200, r: 7000 }); return u;
}
// ---- the clouds of spray where it comes down: the falls' own cards (giant.js), a strength for each place
const PLUMES = [[3, 120, 330, 190, 26], [2, 190, 360, 95, 16], [1, 165, 340, 85, 14]].map(([n, w, wide, high, many]) => { const D = damOf(n), [x, z] = outOf(D, 0, w); return { x, z, y: D.foot + 2, wide, high, n: many }; });
function plumes(kit) {
  if (!kit.land.u) return null; const T = kit.THREE, at = [], how = []; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  PLUMES.forEach((o, k) => { for (let i = 0; i < o.n; i++) { const life = 7 + 6 * r(), off = r() - 0.5, low = i % 3 === 0; at.push(o.x + off * o.wide, o.y + 0.03 * o.high, o.z + (r() - 0.3) * (low ? 160 : 80), life * i / o.n + r()); how.push(o.high * (low ? 0.9 + 0.6 * r() : 1.1 + 1.2 * r()), life, r(), 0.05 * k); } });
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new T.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); g.setAttribute('aPuff', new T.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aHow', new T.InstancedBufferAttribute(new Float32Array(how), 4)); g.instanceCount = at.length / 4;
  const much = { value: new Float32Array(4) }, vert = SPRAY_VERT.replace('void main() {', 'uniform float uMuch[4];\nvoid main() {').replace('vCol = vec4(', 'thick *= uMuch[int(back * 20.0 + 0.5)]; vCol = vec4('), m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'spray of the dams', uniforms: { ...kit.land.u, uMuch: much, uWindOf: { value: new T.Vector3(1.5, 0.95, 9) }, uDust: { value: new T.Vector3(0.80, 0.79, 0.76) }, uBack: { value: new T.Vector4() } }, vertexShader: vert, fragmentShader: SPRAY_FRAG, transparent: true, depthWrite: false, ...plain(T) })));
  m.name = 'spray of the dams'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 7; m.visible = false; kit.group.add(m); kit.use(g); return { m, much: much.value };
}

// ---- the mist on the lakes on a cold morning (`lakemist`): banks of it that stand on the water and wander, soft where they touch it. Only under a sky with that much mist
const BANK_VERT = /* glsl */`
precision highp float; attribute vec4 iAt, iHow; uniform vec3 uEye; uniform float uMistK; varying vec2 vUv; varying vec4 vCol; varying vec3 vHow, vWay;      // iAt: where, how wide; iHow: how high, its own dice, seconds of its round
${LIT}
void main() {
  float t = uTime / iHow.z + iHow.y * 9.0, k = fract(t); vec3 at = iAt.xyz; at.xz += vec2(0.6, 1.0) * (k - 0.5) * 420.0; float wide = iAt.w, high = iHow.x, thick = smoothstep(0.0, 0.2, k) * smoothstep(1.0, 0.8, k) * smoothstep(0.6, 1.0, uMistK); vec3 from = at - vec3(uEye.x, cameraPosition.y, uEye.z); float dist = length(from);
  thick *= smoothstep(0.30, 1.0, dist / wide) * smoothstep(9000.0, 6000.0, dist); if (thick < 0.004) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } vec3 in1 = normalize(vec3(from.x, 0.0, from.z)), right = vec3(-in1.z, 0.0, in1.x), up = normalize(mix(vec3(0.0, 1.0, 0.0), in1, 0.75 * smoothstep(0.15, 0.7, -from.y / dist))), p = from + right * position.x * wide * 0.5 + up * (position.y * 0.5 + 0.34) * high * (1.0 + 2.2 * smoothstep(0.15, 0.7, -from.y / dist));
  vUv = position.xy; vHow = vec3(iHow.y, 0.0, 1.0); vWay = p; vec3 lit = skyLow(from.xz, 0.12); lit = mix(lit, vec3(dot(lit, vec3(0.25, 0.60, 0.15))) * vec3(0.95, 1.0, 1.07), 0.65) * 1.12; vec3 air = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y); vCol = vec4(mix(air, lit, airLeft(uHazeB * dist * airShare(cameraPosition.y, at.y), thinAir(dist, cameraPosition.y))), thick * 1.35); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
function banks(kit) {
  const T = kit.THREE, at = [], how = []; let s = 19; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const L of LAKES) for (let i = 0; i < 26; i++) { const q = r() * (L.mid.length - 2), a = L.mid[q | 0], b = L.mid[(q | 0) + 1], f = q % 1, w = a[2] + (b[2] - a[2]) * f, o = (r() * 2 - 1) * w * 0.8; at.push(a[0] + (b[0] - a[0]) * f + o, L.level, a[1] + (b[1] - a[1]) * f + (r() - 0.5) * 160, 190 + 330 * r()); how.push(20 + 34 * r(), r(), 60 + 70 * r(), 0); }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new T.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); g.setAttribute('iAt', new T.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('iHow', new T.InstancedBufferAttribute(new Float32Array(how), 4)); g.instanceCount = at.length / 4;
  const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'mist on the lakes', vertexShader: BANK_VERT, fragmentShader: SPRAY_FRAG, uniforms: landLight(kit), transparent: true, depthWrite: false, ...plain(T) }))); m.name = 'mist on the lakes'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 6; m.visible = false; kit.group.add(m); kit.use(g); return m;
}

// ---- what the missions hold in their hands: game.scenery.dams
//   weight(i)      the counterweight i (0 to 2 the Second Step's, 3 to 5 the First's) has been shot off: it falls, its gate comes up, water shoots out under it
//   charge(n, k, on)   the box at the place k (0 to 5) on the crest of dam n     boat(x, y, z, heading)   the launch on a lake; boat(): none
//   gate(i, k)     how far a gate is open without that (0 to 1)      over(n, k)   how much comes over the crest of dam n
//   sink(n, m, s)  its lake sinks by m metres in s seconds            crack(k)     the Third Step before it goes: 0 to 1, water in thin jets
//   flooded        how far the water has come: 2 it is in the second lake, 3 in the first as well (they are brown and rough)
//   breach()       the Third Step breaks (GAP.k, .since: seconds)     reset()      all of it whole and full again
export class Dams {
  constructor(kit) { this.kit = kit; this.gone = { value: -1 }; this.drop = { value: new Float32Array(6) }; this.box = { value: new Float32Array(18) }; this.cracked = { value: 0 }; this.at = { value: new kit.THREE.Vector4(0, -5000, 0, 0) }; this.speed = new Float32Array(6); this.open = new Float32Array(6); this.want = new Float32Array(6); this.overs = { 1: 0, 2: 0, 3: 0 }; this.sinks = {}; this.since = -1; this.cracks = 0; this.flooded = 0; this.landed = null; full(); }
  weight(i) { if (this.speed[i] || this.drop.value[i]) return; this.speed[i] = 0.01; this.want[i] = 1; }
  gate(i, k) { this.want[i] = k; }
  charge(n, k, on = true) { this.box.value[(3 - n) * 6 + k] = on ? 1 : 0; }
  boat(x, y, z, h) { if (x == null) this.at.value.set(0, -5000, 0, 0); else this.at.value.set(this.kit.X(x), y, this.kit.Z(z), h); }
  over(n, k) { this.overs[n] = k; }
  sink(n, m, s) { const L = lakeOf(n); this.sinks[n] = { from: L.y, to: L.level - m, t: 0, s }; }
  crack(k) { this.cracks = k; }
  breach() { if (this.since >= 0) return; this.since = 0; this.gone.value = 0; this.cracks = 1; this.sink(3, 46, 9); }
  // how far the front of a flood has come (metres along its line; null: none): the land behind it is mud, and in the lakes before it it stands upside down
  wetTo(F) { if (this.drownK) this.drownK.value = F ? Math.max(0.004, F.s / F.L.long * 250 / 255) : 0; const w = this.water; if (!w) return; if (!F) { w.uFront.value.w = 0; return; } const q = F.at(F.s, this._f ??= {}); w.uFront.value.set(q.x, q.y + F.high * F.much, q.z, 1); w.uFrontWay.value.set(q.dx, q.dz); }
  reset() { this.wetTo(null); this.water?.uStirs.value.set(0, 0, 0); this.cracked.value = 0; this.flood?.show(null); this.flooded = 0; full(); this.gone.value = -1; this.since = -1; this.cracks = 0; this.drop.value.fill(0); this.box.value.fill(0); this.boat(); this.speed.fill(0); this.open.fill(0); this.want.fill(0); this.sinks = {}; this.overs[1] = this.overs[2] = this.overs[3] = 0; }
  update(camera, time, dt) {
    if (this.since >= 0) { if (this.since < 9 && this.since + dt >= 9) this.sink(3, 118, 110); this.since += dt; this.gone.value = this.since; GAP.k = Math.min(1, this.since / 2.4); }
    for (let i = 0; i < 6; i++) { if (this.speed[i] && this.drop.value[i] < 200) { this.speed[i] += 9.8 * dt; this.drop.value[i] += this.speed[i] * dt; if (this.drop.value[i] >= 165) { this.drop.value[i] = 200; this.landed?.(i); } } this.open[i] += Math.max(-dt / 3, Math.min(dt / 3, this.want[i] - this.open[i])); }
    for (const n in this.sinks) { const q = this.sinks[n], L = lakeOf(+n); q.t += dt; const k = Math.min(1, q.t / q.s), e = 1 - (1 - k) * (1 - k); L.y = q.from + (q.to - q.from) * e; if (k >= 1) delete this.sinks[n]; }
    this.cracked.value += Math.max(-dt, Math.min(dt * 0.9, this.cracks - this.cracked.value)); const p = this.falls?.uPour.value; if (p) { p[11] = this.since < 0 && this.cracks > 0.3 ? Math.min(1, this.cracks) : this.since < 0.9 && this.since >= 0 ? 1 : 0; p[0] = this.overs[3]; p[1] = this.overs[2]; p[2] = this.overs[1]; for (let i = 0; i < 6; i++) p[3 + i] = this.open[i] * 0.95; p[9] = this.since < 0 ? 0 : Math.min(1, Math.max(0, (this.since - 1.3) / 2.2)); p[10] = this.since < 0 ? 0.55 : 0; this.falls.uLake.value = LAKES[0].y; }
    const w = this.water?.uLevel.value; if (w) { w.set(LAKES[0].y, LAKES[1].y, LAKES[2].y); const G = this.water.uGap.value; if (this.since < 0) G.w = 0; else if (!G.w) { const D = damOf(3), [x, z] = outOf(D, (GAP.u0 + GAP.u1) / 2, -90); G.set(x, z, 300, 1); } const q = this.water.uStirs.value, k = Math.min(1, dt * 0.4), F = this.flooded; q.x += ((this.since >= 0 ? 1 : 0) - q.x) * k; q.y += ((F > 1 ? 1 : 0) - q.y) * k; q.z += ((F > 2 ? 1 : 0) - q.z) * k; }
    if (this.flood?.on && this.water?.uFront.value.w) { const f = this.water.uFront.value, o = this.water.uEye.value; this.flood.seen(f.x - o.x, f.y - camera.position.y, f.z - o.z, camera.matrixWorld.elements); }
    if (this.mist) this.mist.visible = (this.water.uMistK?.value ?? 0) > 0.6;
    const s = this.spray; if (s) { const g = (a) => Math.max(this.open[a], this.open[a + 1], this.open[a + 2]); s.much[0] = this.since < 0 ? 0.30 * this.cracks : 0.3 + 1.1 * Math.min(1, Math.max(0, this.since - 2.6) / 7); s.much[1] = Math.max(0.75 * g(0), 1.3 * this.overs[2]); s.much[2] = Math.max(0.75 * g(3), 1.3 * this.overs[1]); const d = Math.abs(((camera.position.x - kitMid - 9000 + 32768) % 65536 + 65536) % 65536 - 32768); s.m.visible = d < 14000 && s.much[0] + s.much[1] + s.much[2] > 0.01; }
  }
}
const kitMid = 32768;
export function* build(kit) {
  const D = kit.scenery.dams = new Dams(kit), paint = look(kit), self = { paint }; for (const d of DAMS) { yield* wall.call(self, kit, d); yield; } yield* moving(kit, D.gone, D.drop, D.box, D.at, D.cracked); yield* towers(kit); yield* houses(kit); yield* wires(kit);
  if (kit.land.u) { D.water = lakes(kit); yield; D.falls = falls(kit); yield; D.spray = plumes(kit); yield; D.mist = banks(kit); yield; D.line = yield* floodSteps(kit.heightAt); yield; { const { out, torn } = yield* drownSteps(kit.heightAt, D.line), T = kit.THREE, t = kit.use(new T.DataTexture(out, DROWN.nx, DROWN.nz, T.RedFormat)); t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; if (kit.land.u.uDrown) { kit.land.u.uDrown.value = t; kit.later(() => { kit.land.u && (kit.land.u.uDrown.value = null); }); } D.drownK = kit.land.u.uDrownK ?? null; yield; D.flood = new FloodLook(kit, D.line, landLight(kit), torn); } yield; } kit.each((c, t, dt) => D.update(c, t, dt)); kit.later(() => D.reset());
}
export const SHADERS = [['mist on the lakes', BANK_VERT, SPRAY_FRAG], ['lakes', LAKE_VERT, LAKE_FRAG], ['falling water', FALL_VERT, FALL_FRAG], ...FLOOD];
void RUST; void over;
