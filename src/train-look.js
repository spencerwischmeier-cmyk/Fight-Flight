// What a train of the Highstair looks like (act 5, RAIL): one shape a kind of car, all of a kind in one draw; its lamps; its smoke and steam. What it does: src/train.js. Asked for by the country's things (src/areas/peaks-rail.js): show(kit).
// A car's own metres: x to the right, y over the rails, its nose at -z. Everything on this line is large: a coach has two floors.
import { shapes, DARK, STEEL, RUST } from './areas/desert-kit.js';
import { railLook, lampMesh, litHigh } from './areas/peaks-rail-look.js';
import { CARS, line } from './train.js';
import { LINE } from './areas/peaks-line.js';
import { LIT, lightFor, many, sent, over, lens, clamp01, wrap, MID } from './delta-air.js';
import { game, on } from './game.js';
const { PI, sin, cos, abs, min, max } = Math, PLAIN = 1, RIB = 15.4, STEELY = 19.3, ENAMEL = 27.3, BOARD = 9.4, COACH = 26, BLACK = [0.030, 0.031, 0.034], SOOT = [0.045, 0.043, 0.042], IRON = [0.085, 0.088, 0.092], WHEEL = [0.060, 0.052, 0.046], BRASS = [0.42, 0.28, 0.09], TARP = [0.135, 0.140, 0.105], WOOD = [0.16, 0.12, 0.085], GLASS = [0.02, 0.026, 0.03];
const MOST = { loco: 5, tender: 5, motor: 4, coach: 22, wagon: 18, ammo: 14, tank: 10, flat: 12, gun: 8, rack: 6, van: 5, turret: 8, launcher: 6 };
// (the colour of what is painted: theirs is the Charter's grey-green and rust red, ours the old line's green and cream)
const PAINT = { theirs: [[0.115, 0.128, 0.118], [0.150, 0.062, 0.042], [0.105, 0.108, 0.118]], ours: [[0.045, 0.125, 0.075], [0.050, 0.110, 0.085], [0.185, 0.052, 0.036]] };

function shapeOf(kind) {
  const T = shapes({ X: x => x, Z: z => z, builder: shapeOf.builder, heightAt: () => 0 }), part = [], mark = p => { while (part.length < T.B.pos.length / 3) part.push(now); now = p; }; let now = 0; T.at(0, 0, 0, 1, 0);
  const c = CARS[kind] ?? { long: 6 }, L = c.long, Z = L / 2;
  // what every car stands on: a frame, two bogies, eight wheels, buffers
  const wheel = (z, r) => { for (const e of [-1, 1]) { const x = e * 2.75, P = []; for (let k = 0; k < 10; k++) P.push([x, r + r * cos(k * PI / 5), z + r * sin(k * PI / 5)]); for (let k = 1; k + 2 < 10; k += 2) { T.solid(0, r, z); T.face([P[0], P[k], P[k + 1], P[k + 2]], WHEEL, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, PLAIN); } } };
  const under = (wide = 6.2, bogies = true) => { T.box(0, 0, 1.75, 2.45, wide, L - 0.6, SOOT, STEELY); if (bogies) for (const e of [-1, 1]) { const z = e * L * 0.34; T.box(0, z, 0.7, 1.75, 5.2, 5.4, SOOT, PLAIN); wheel(z - 1.7, 0.95); wheel(z + 1.7, 0.95); } for (const e of [-1, 1]) for (const x of [-1.9, 1.9]) T.box(x, e * (Z + 0.25), 1.9, 2.5, 0.7, 0.9, DARK, PLAIN); };
  // a roof bowed over a body w wide, from y0, h high; from z0 to z1
  const roof = (w, y0, h, z0, z1, col, k = STEELY, n = 6) => { for (let i = 0; i < n; i++) { const a = PI * i / n, b = PI * (i + 1) / n, x0 = -w / 2 * cos(a), x1 = -w / 2 * cos(b), u = y0 + h * sin(a), v = y0 + h * sin(b); T.solid(0, y0 - 2, (z0 + z1) / 2); T.face([[x0, u, z0], [x1, v, z0], [x1, v, z1], [x0, u, z1]], col, 0, [[0, i], [0, i + 1], [z1 - z0, i + 1], [z1 - z0, i]], 0, k); for (const z of [z0, z1]) T.solid(0, y0, z0 + z1 - z).face([[x0, y0, z], [x1, y0, z], [x1, v, z], [x0, u, z]], col, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, k); } };
  const tube = (z0, z1, y, r, col, n = 14, cap = true, k0 = STEELY) => { T.tube([[0, y, z0], [0, y, z1]], r, col, n, k0); if (cap) for (const z of [z0, z1]) for (let k = 0; k < n; k += 2) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI, d = (k + 2) / n * 2 * PI; T.solid(0, y, (z0 + z1) / 2).face([[0, y, z], [r * cos(a), y + r * sin(a), z], [r * cos(b), y + r * sin(b), z], [r * cos(d), y + r * sin(d), z]], col, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, PLAIN); } };
  const side = (w, y0, y1, z0, z1, col, k, num = 0) => { for (const e of [-1, 1]) T.solid(0, y0, 0).face([[e * w / 2, y0, z0], [e * w / 2, y0, z1], [e * w / 2, y1, z1], [e * w / 2, y1, z0]], col, 0, [[0, y0], [z1 - z0, y0], [z1 - z0, y1], [0, y1]], num, k); };
  const end = (w, y0, y1, z, col, k) => T.solid(0, y0, 0).face([[-w / 2, y0, z], [w / 2, y0, z], [w / 2, y1, z], [-w / 2, y1, z]], col, 0, [[0, y0], [w, y0], [w, y1], [0, y1]], 0, k);
  const ONE = [1, 1, 1];          // (what is painted, part 1: its colour is the car's own)
  if (kind === 'loco') {
    under(5.4, false); for (const z of [-5.6, -1.4, 2.8, 7.0]) wheel(z, 2.05); for (const z of [-12, -9.6, 11]) wheel(z, 0.95);
    for (const e of [-1, 1]) { T.box(e * 3.05, 0.7, 1.75, 2.15, 0.22, 13.4, [0.30, 0.30, 0.30], STEELY); T.box(e * 2.95, -10.6, 1.4, 3.6, 1.3, 3.6, SOOT, STEELY); T.box(e * 3.1, -1.5, 4.1, 4.35, 1.5, 21, SOOT, STEELY); }
    tube(-13.4, 5.6, 6.0, 2.35, BLACK, 18, true, ENAMEL); tube(-14.0, -13.3, 6.0, 1.9, IRON, 14, true, ENAMEL); for (const z of [-9.2, -4.6, 0, 4]) T.tube([[0, 6.0, z], [0, 6.0, z + 0.35]], 2.42, BRASS, 18, ENAMEL);
    T.lathe(0, -11.2, [[8.0, 0.75], [9.7, 0.66], [10.1, 0.95], [10.4, 0.95], [10.4, 0.5]], 10, BLACK, ENAMEL).lathe(0, -5.4, [[8.0, 1.1], [8.9, 1.05], [9.4, 0.7], [9.6, 0.02]], 10, BRASS, ENAMEL).lathe(0, 0.6, [[8.0, 0.95], [8.8, 0.9], [9.2, 0.02]], 10, BLACK, ENAMEL);
    T.box(0, 9.6, 2.45, 8.6, 6.8, 8.6, BLACK, ENAMEL); mark(1); side(6.9, 3.4, 5.6, 5.4, 13.8, ONE, STEELY); mark(0); roof(7.2, 8.6, 1.5, 4.6, 14.8, SOOT); for (const e of [-1, 1]) T.solid(0, 6, 9).face([[e * 3.45, 6.0, 7], [e * 3.45, 6.0, 11.4], [e * 3.45, 8.1, 11.4], [e * 3.45, 8.1, 7]], GLASS, 0, [[0, 0], [4, 0], [4, 2], [0, 2]], 0, 14.3); end(4.6, 7.4, 8.4, 5.28, GLASS, 14.3);
    // (the plough before it, for the snow)
    for (const e of [-1, 1]) { T.solid(0, 1, -10).face([[0, 0.25, -17.2], [e * 3.7, 0.25, -14.2], [e * 3.9, 3.6, -13.6], [0, 4.2, -15.2]], [0.16, 0.045, 0.03], 0, [[0, 0], [5, 0], [5, 4], [0, 4]], 0, STEELY); T.solid(0, 2, -20).face([[0, 0.25, -17.2], [e * 3.7, 0.25, -14.2], [e * 3.9, 3.6, -13.6], [0, 4.2, -15.2]], SOOT, 0, [[0, 0], [5, 0], [5, 4], [0, 4]], 0, STEELY); }
    T.box(0, -14.1, 7.7, 8.5, 0.9, 0.5, BRASS, PLAIN);
  } else if (kind === 'tender') {
    under(6.2); mark(1); T.box(0, 0, 2.45, 6.4, 6.6, L - 1, ONE, STEELY); mark(0); T.box(0, 0, 6.2, 6.5, 6.9, L - 0.6, SOOT, STEELY); for (let i = 0; i < 4; i++) { const z = -4.2 + i * 2.6; for (const e of [-1, 1]) T.solid(0, 3, z).face([[0, 7.5 + 0.35 * sin(i * 5), z], [e * 3.0, 6.4, z - 1.5], [e * 3.0, 6.4, z + 1.7], [0, 7.4 + 0.35 * cos(i * 3), z + 1.6]], [0.018, 0.017, 0.017], 0, [[0, 0], [3, 0], [3, 3], [0, 3]], 0, 7.4); }
  } else if (kind === 'motor') {
    under(6.6); mark(1); T.box(0, 0.6, 2.45, 8.0, 6.7, L - 5, ONE, STEELY); mark(0); for (const e of [-1, 1]) { const z = e * (Z - 2.0); mark(1); T.solid(0, 4, 0).face([[-3.35, 2.4, z + e * 1.7], [3.35, 2.4, z + e * 1.7], [3.2, 5.2, z + e * 1.5], [-3.2, 5.2, z + e * 1.5]], ONE, 0, [[0, 0], [7, 0], [7, 3], [0, 3]], 0, STEELY); mark(0); T.solid(0, 4, 0).face([[-3.2, 5.2, z + e * 1.5], [3.2, 5.2, z + e * 1.5], [2.9, 8.0, z - e * 0.4], [-2.9, 8.0, z - e * 0.4]], GLASS, 0, [[0, 0], [6, 0], [6, 3], [0, 3]], 0, 14.3); for (const x of [-1, 1]) T.solid(0, 4, 0).face([[x * 3.35, 2.4, z + e * 1.7], [x * 3.35, 2.4, z - e * 0.5], [x * 3.3, 8, z - e * 0.5], [x * 3.2, 5.2, z + e * 1.5]], IRON, 0, [[0, 0], [2, 0], [2, 5], [0, 3]], 0, STEELY); }
    roof(6.7, 8.0, 1.3, -Z + 2.6, Z - 2.6, SOOT); for (const z of [-7, -1, 5]) T.lathe(0, z, [[9.1, 1.3], [9.7, 1.3], [9.7, 0.4]], 10, IRON, STEELY); side(6.76, 3.0, 4.0, -Z + 3, Z - 3, [0.42, 0.30, 0.05], PLAIN);
  } else if (kind === 'coach') {
    under(6.4); mark(1); side(6.9, 2.45, 9.2, -Z + 0.4, Z - 0.4, ONE, COACH + 0.3, 1); for (const e of [-1, 1]) end(6.9, 2.45, 9.2, e * (Z - 0.4), ONE, STEELY); mark(0); roof(7.1, 9.2, 1.4, -Z + 0.3, Z - 0.3, [0.10, 0.105, 0.11]); for (const e of [-1, 1]) T.box(0, e * (Z - 0.1), 2.6, 5.6, 2.4, 1.0, DARK, PLAIN); for (let z = -13; z <= 13; z += 5.2) T.box(0, z, 10.5, 11.0, 1.0, 1.4, IRON, PLAIN);
  } else if (kind === 'wagon') {
    under(6.4); mark(1); side(6.9, 2.45, 8.2, -Z + 0.4, Z - 0.4, ONE, BOARD); for (const e of [-1, 1]) end(6.9, 2.45, 8.2, e * (Z - 0.4), ONE, BOARD); mark(0); roof(7.1, 8.2, 1.1, -Z + 0.2, Z - 0.2, [0.12, 0.12, 0.118]); side(7.05, 2.7, 7.6, -2.1, 2.1, WOOD, BOARD); for (const z of [-Z + 0.6, -5.6, -2.3, 2.3, 5.6, Z - 0.6]) side(7.08, 2.45, 8.2, z - 0.14, z + 0.14, IRON, STEELY);
  } else if (kind === 'ammo') {
    under(6.6); mark(1); side(6.8, 2.45, 7.6, -Z + 0.6, Z - 0.6, ONE, RIB); for (const e of [-1, 1]) end(6.8, 2.45, 7.6, e * (Z - 0.6), ONE, RIB); mark(0); roof(6.9, 7.6, 1.4, -Z + 0.5, Z - 0.5, [0.115, 0.12, 0.10]); side(6.92, 4.5, 5.5, -Z + 0.6, Z - 0.6, [0.52, 0.30, 0.03], PLAIN); side(6.96, 4.72, 5.28, -Z + 0.6, Z - 0.6, [0.36, 0.035, 0.02], PLAIN); for (const z of [-7, 0, 7]) for (const e of [-1, 1]) T.solid(0, 5, z).face([[e * 3.54, 5, z - 1.3], [e * 3.54, 6.3, z], [e * 3.54, 5, z + 1.3], [e * 3.54, 3.7, z]], [0.62, 0.58, 0.48], 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, PLAIN);
  } else if (kind === 'tank') {
    under(5.6); T.box(0, 0, 2.45, 2.9, 5.2, L - 2, SOOT, STEELY); tube(-Z + 1.4, Z - 1.4, 5.5, 2.75, [0.215, 0.205, 0.185], 16); T.lathe(0, 0, [[8.0, 1.2], [8.7, 1.2], [8.7, 0.02]], 10, STEEL, STEELY); for (const z of [-7, 7]) T.tube([[0, 5.5, z], [0, 5.5, z + 0.5]], 2.84, IRON, 16, STEELY); side(5.6, 5.1, 5.9, -5, 5, [0.36, 0.035, 0.02], PLAIN);
  } else if (kind === 'flat') {
    under(6.6); T.box(0, 0, 2.45, 2.8, 6.8, L - 0.6, WOOD, BOARD); { const S = [[-3.1, 2.8], [-2.9, 5.6], [-1.5, 7.3], [0.4, 7.5], [2.2, 6.6], [3.0, 5.0], [3.1, 2.8]], zz = [-Z + 2, -Z + 4.5, -2, 3, Z - 4, Z - 2], k = [0.72, 0.94, 1, 0.90, 0.97, 0.70]; for (let i = 0; i + 1 < zz.length; i++) for (let j = 0; j + 1 < S.length; j++) { const p = (q, m) => [S[q][0] * (0.9 + 0.1 * k[m]), 2.8 + (S[q][1] - 2.8) * k[m], zz[m]]; T.solid(0, 3, (zz[i] + zz[i + 1]) / 2).face([p(j, i), p(j + 1, i), p(j + 1, i + 1), p(j, i + 1)], TARP, 0, [[0, j * 2], [0, j * 2 + 2], [5, j * 2 + 2], [5, j * 2]], 0, 11.3); } for (const m of [0, 5]) for (let j = 1; j + 2 < S.length; j++) { const p = q => [S[q][0] * (0.9 + 0.1 * k[m]), 2.8 + (S[q][1] - 2.8) * k[m], zz[m]]; T.solid(0, 4, 0).face([p(0), p(j), p(j + 1), p(j + 1)], TARP, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, 11.3); } }
  } else if (kind === 'gun' || kind === 'rack') {
    under(6.6); T.box(0, 0, 2.45, 2.9, 6.9, L - 0.6, SOOT, STEELY); mark(1); for (const e of [-1, 1]) T.box(e * 3.2, 0, 2.9, 4.6, 0.35, L - 3, ONE, STEELY); for (const e of [-1, 1]) T.box(0, e * (Z - 2), 2.9, 4.6, 6.4, 0.35, ONE, STEELY); T.box(0, Z - 5.4, 2.9, 6.0, 4.6, 5, ONE, STEELY); mark(0); for (let i = 0; i < 6; i++) T.box(-2.2 + (i % 3) * 2.2, -Z + 3.4 + (i > 2 ? 1.5 : 0), 2.9, 3.8 + (i % 2) * 0.5, 1.8, 1.2, WOOD, BOARD); T.lathe(0, -1.5, [[2.9, 2.3], [4.2, 2.1], [4.2, 0.1]], 12, IRON, STEELY);
  } else if (kind === 'van') {
    under(6.2); mark(1); side(6.6, 2.45, 8.0, -Z + 2.6, Z - 2.6, ONE, BOARD); for (const e of [-1, 1]) end(6.6, 2.45, 8.0, e * (Z - 2.6), ONE, BOARD); mark(0); T.box(0, 0, 2.45, 2.7, 6.4, L - 0.8, WOOD, BOARD); roof(6.9, 8.0, 0.9, -Z + 0.4, Z - 0.4, [0.12, 0.12, 0.118]); T.lathe(1.6, 1.5, [[8.5, 0.28], [10.2, 0.28], [10.2, 0.05]], 6, SOOT, STEELY); for (const e of [-1, 1]) for (const x of [-3, 3]) T.bar([x, 2.6, e * (Z - 0.8)], [x, 8.0, e * (Z - 0.8)], 0.12, IRON, PLAIN); for (const e of [-1, 1]) for (const z of [-2.4, 2.4]) T.solid(0, 6, 0).face([[e * 3.34, 5.2, z - 0.7], [e * 3.34, 5.2, z + 0.7], [e * 3.34, 6.8, z + 0.7], [e * 3.34, 6.8, z - 0.7]], GLASS, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, 14.8);
  } else if (kind === 'turret') {          // (turns and raises as one: its middle is where it is hinged)
    T.box(0, 0.8, -1.0, 1.2, 3.4, 3.2, IRON, STEELY); for (const x of [-1.95, 1.95]) T.box(x, 0, -1.2, 1.8, 0.25, 3.6, [0.13, 0.145, 0.13], STEELY); for (const x of [-1.1, -0.5, 0.5, 1.1]) { T.bar([x, 0.4, 0], [x, 0.4, -7.2], 0.17, BLACK, PLAIN); T.bar([x, 0.4, -6.4], [x, 0.4, -7.4], 0.28, BLACK, PLAIN); }
  } else if (kind === 'launcher') {
    T.box(0, 0.4, -1.1, 1.9, 5.0, 6.4, [0.13, 0.145, 0.13], STEELY); for (const x of [-1.6, 0, 1.6]) for (const y of [-0.3, 1.1]) T.solid(0, 0, 5).face([[x - 0.6, y - 0.55, -2.84], [x + 0.6, y - 0.55, -2.84], [x + 0.6, y + 0.55, -2.84], [x - 0.6, y + 0.55, -2.84]], [0.42, 0.40, 0.36], 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, PLAIN);
  }
  mark(0); T.pad(); return { pos: T.B.pos, nor: T.B.nor, tint: T.B.tint, own: T.own, idx: T.B.idx, part };
}
const CAR = /* glsl */`
attribute vec4 iAt, iHow, iLook; attribute float aPart;      // iAt: the world's metres, which way; iHow: nose up, lean, burnt (0 to 1), a flash; iLook: its paint; and 1 in a tunnel, where the lamps are all the light there is
void onCar(inout vec3 p, inout vec3 n, inout vec4 tint) {
  float a = iHow.y, c = cos(a), s = sin(a); p.xy = mat2(c, s, -s, c) * p.xy; n.xy = mat2(c, s, -s, c) * n.xy; a = iHow.x; c = cos(a); s = sin(a); p.yz = mat2(c, s, -s, c) * p.yz; n.yz = mat2(c, s, -s, c) * n.yz; a = iAt.w; c = cos(a); s = sin(a); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
  tint.rgb *= mix(vec3(1.0), iLook.rgb, step(0.5, aPart)); tint.rgb = mix(tint.rgb, vec3(0.020, 0.018, 0.017), 0.88 * iHow.z) * (1.0 + 1.6 * iHow.w) * mix(vec3(1.0), vec3(0.95, 0.52, 0.23), iLook.w); p += iAt.xyz;
}`;
const PUFFS = 320, SMOKE_VERT = /* glsl */`
precision highp float; attribute vec4 aAt, aHow; varying vec2 vC; varying vec4 vHow; varying vec3 vCol, vAir1, vLeft, vRim;      // aAt: where, how wide; aHow: how thick, how dark, its own throw, how it lies
${LIT}
void main() { vec3 p = aAt.xyz; p.xz = nearest(p.xz); vec3 a = p - cameraPosition; float dist = length(a); vec3 in1 = a / max(dist, 0.1), r1 = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), u1 = cross(r1, in1); float c = cos(aHow.w), s = sin(aHow.w); vec2 q = position.xy; vC = vec2(c * q.x - s * q.y, s * q.x + c * q.y); vHow = aHow;
  vec3 at = a + (r1 * q.x + u1 * q.y) * aAt.w; vCol = mix(vec3(0.86, 0.87, 0.89), vec3(0.085, 0.080, 0.078), aHow.y); vec3 L = lightOf(a, 0.06 + 0.30 * (0.5 + 0.5 * q.y)); vCol *= L * 0.70; vRim = vec3(dot(uSunDir, r1), dot(uSunDir, u1), 0.0); vAir1 = airColor(skyLow(a.xz, 0.004), uAmbSky, dist, uSunDir.y); vLeft = airLeft(uHazeB * airShare(cameraPosition.y, max(p.y, 0.0)) * dist, dist); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * at, 1.0); }`;
const SMOKE_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; varying vec2 vC; varying vec4 vHow; varying vec3 vCol, vAir1, vLeft, vRim;
void main() { float r = length(vC); if (r > 1.0) discard; float n = textureLod(uNoise, vC * 0.17 + vHow.z * 7.0, 1.0).r, m = textureLod(uNoise, vC * 0.42 + vHow.z * 3.0, 1.0).g, e = r + 1.10 * (n - 0.5) + 0.75 * (m - 0.5), a = smoothstep(0.86, 0.20, e) * smoothstep(1.0, 0.75, r) * vHow.x; if (a < 0.006) discard;
  vec3 c = vCol * (0.42 + 1.0 * m + 0.35 * (n - 0.5)); gl_FragColor = vec4(mix(vAir1, c, vLeft) * a, a); }`;

// What is heard of them: a whistle as one comes out of a tunnel or sees something on its rails, wagons that come off the line, a piece of the Harp, rock over a mouth. (A sound that is not there is silent.)
let wired = false;
function sounds() {
  if (wired) return; wired = true; const play = (name, pos, gain = 1, ref = 900) => game.sound?.play?.(name, { pos, gain, ref }), at = T => T.cars[0]?.pos, near = (p, d) => p && game.flight && p.distanceToSquared(game.flight.pos) < d * d; let crash = -9;
  for (const n of ['train:out', 'train:whistle', 'train:held']) on(n, T => { if (near(at(T), 5000)) play('trainWhistle', at(T), 1, 1400); });
  on('train:off', (T, i) => { const p = T.cars[i]?.pos, now = game.combat?.now ?? 0; if (now - crash > 0.7 && near(p, 5000)) { crash = now; play('trainCrash', p, 1, 1000); } });
  on('harp:break', () => play('steelBreaks', null, 1)); let was = {}; line.told = (what, k) => { if (what !== 'shut') return; const T = LINE; void T; if ((was[k] ?? 0) < 0.05 && line.mouths[k] > 0) play('rockFall', null, 1); was[k] = line.mouths[k]; };
}
// the beam of a locomotive's lamps, that is seen where there is snow, rain or dark in the air: a strip from the lamp forward that always shows him its broad side
const BEAM_VERT = /* glsl */`
precision highp float; attribute vec4 aFrom, aGo; varying vec2 vB; varying float vK; uniform float uHazeB;      // aFrom: where, how strong; aGo: which way, how long
void main() { vec3 p = aFrom.xyz; p.xz += floor((cameraPosition.xz - p.xz) / 65536.0 + 0.5) * 65536.0; float l = position.y, w = mix(0.8, 15.0, l); vec3 a = p + aGo.xyz * aGo.w * l - cameraPosition, s = normalize(cross(aGo.xyz, normalize(a) + 1e-4)); vB = vec2(position.x, l); float d = length(a), end = abs(dot(aGo.xyz, a / max(d, 1.0))); vK = aFrom.w * exp(-d * uHazeB * 0.5) * (1.0 - 0.85 * smoothstep(0.80, 0.99, end)) * smoothstep(4.0, 30.0, d); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (a + s * position.x * w), 1.0); }`;
const BEAM_FRAG = /* glsl */`
precision highp float; varying vec2 vB; varying float vK; void main() { float x = 1.0 - abs(vB.x), k = x * x * (3.0 - 2.0 * x) * pow(1.0 - vB.y, 1.7) * smoothstep(0.0, 0.02, vB.y) * vK; if (k < 0.002) discard; gl_FragColor = vec4(vec3(1.0, 0.84, 0.58) * k, 0.0); }`;
export async function show(kit) {
  sounds();
  if (!kit.land.u) return; const T = kit.THREE, kinds = {}; shapeOf.builder = kit.builder; const later = () => new Promise(r => setTimeout(r));
  for (const kind of Object.keys(MOST)) {
    const S = shapeOf(kind), g = new T.InstancedBufferGeometry(), most = MOST[kind], n = S.pos.length / 3; g.setAttribute('position', new T.BufferAttribute(new Float32Array(S.pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(S.nor), 3)); g.setAttribute('aTint', new T.BufferAttribute(new Float32Array(S.tint), 4)); g.setAttribute('aHouse', new T.BufferAttribute(new Float32Array(S.own), 4)); g.setAttribute('aPart', new T.BufferAttribute(new Float32Array(S.part), 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(S.idx), 1)); void n;
    const at = many(T, g, 'iAt', 4, most), how = many(T, g, 'iHow', 4, most), look = many(T, g, 'iLook', 4, most), shade = many(T, g, 'aShade', 2, most, Uint8Array, true); g.instanceCount = 0;
    const m = new T.Mesh(g, railLook(kit, null, (L, was) => { L.vertexShader = L.vertexShader.replace('void main() {', `${CAR}\nvoid main() {`).replace(was, `${was}\n  { vec3 pc = position, nc = normal; vec4 tc = aTint; onCar(pc, nc, tc); wp.xyz = pc; facing = nc; vTint = tc; wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; }`); })); m.name = `train: ${kind}`; m.frustumCulled = false; m.visible = false; kit.group.add(m); kinds[kind] = { m, g, at, how, look, shade, most, n: 0, triangles: S.idx.length / 3 }; await later();
  }
  const dim = { value: 1 }, L = lampMesh(kit, 60, dim); L.m.name = 'lamps of the trains'; kit.group.add(L.m); let nl = 0; const lamp = (x, y, z, size, r, g, b, k) => { if (nl >= 60) return; L.at.setXYZW(nl, x, y, z, size); L.hue.setXYZW(nl++, r, g, b, k); };
  const pg = new T.InstancedBufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); pg.setIndex([0, 1, 2, 0, 2, 3]); const pa = many(T, pg, 'aAt', 4, PUFFS), ph = many(T, pg, 'aHow', 4, PUFFS); pg.instanceCount = 0; const smoke = new T.Mesh(pg, kit.use(new T.ShaderMaterial({ name: 'steam', vertexShader: SMOKE_VERT, fragmentShader: SMOKE_FRAG, uniforms: lightFor(kit), ...over(T) }))); smoke.name = 'steam'; smoke.frustumCulled = false; smoke.renderOrder = 38; smoke.visible = false; kit.group.add(smoke);
  const BEAMS = 6, bg = new T.InstancedBufferGeometry(); { const P = [], I = []; for (let i = 0; i <= 8; i++) P.push(-1, (i / 8) ** 1.5, 0, 0, (i / 8) ** 1.5, 0, 1, (i / 8) ** 1.5, 0); for (let i = 0; i < 8; i++) for (const o of [0, 1]) { const a = i * 3 + o; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } bg.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); bg.setIndex(I); } const ba = many(T, bg, 'aFrom', 4, BEAMS), bd = many(T, bg, 'aGo', 4, BEAMS); bg.instanceCount = 0;
  const beam = new T.Mesh(bg, kit.use(new T.ShaderMaterial({ name: 'beams', vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, uniforms: { uHazeB: kit.uniforms.uHazeB ?? kit.land.u.uHazeB }, ...over(T) }))); beam.name = 'beams of the trains'; beam.frustumCulled = false; beam.renderOrder = 37; beam.visible = false; kit.group.add(beam); kit.later(() => bg.dispose());
  for (const k in kinds) kit.later(() => kinds[k].g.dispose()); kit.later(() => { pg.dispose(); L.g.dispose(); });
  const put = (kind, q, x, y, z, h, pitch, roll, col, burnt, flash) => { const S = kinds[kind]; if (S.n >= S.most) return; const i = S.n++; S.at.setXYZW(i, x, y, z, h); S.how.setXYZW(i, pitch, roll, burnt, flash); S.look.setXYZW(i, col[0], col[1], col[2], q.inside ? 1 : 0); S.shade.setXY(i, q.lit1 ?? 1, q.open1 ?? 1); };
  const order = [];
  kit.each((camera, time, dt) => {
    const see = lens(camera), C = game.combat, now = C?.now ?? 0, dark = clamp01(((kit.lamps?.value ?? 0) - 0.6) / 3), land = kit.land; kit.railLit.value = 0.16 + 1.5 * dark; for (const k in kinds) kinds[k].n = 0; nl = 0; let np = 0, nb = 0; order.length = 0; const air = clamp01(0.75 * dark + 0.5 * (game.scenery?.rain ?? 0));
    for (const t of line.trains) {
      const cols = t.ours ? PAINT.ours : PAINT.theirs;
      for (const q of t.cars) {
        const d = see(q.x, q.y + 4, q.z, 22, 9000); if (d < 0) continue; const X = q.pos.x, Z = q.pos.z, burnt = q.alive ? clamp01(0.55 - q.hp / q.maxHp) : 1; if ((q.askT = (q.askT ?? q.seed) - dt) <= 0) { q.askT = 0.8; q.lit1 = q.inside ? 0 : litHigh(kit, q.x, q.y + 8, q.z); q.open1 = q.inside ? 0.09 : land.openAt?.(q.x, q.z) ?? 1; }
        const e = q.real ?? q.own, flash = now < (e.hitT ?? 0) ? 1 : 0; put(q.kind, q, X, q.y, Z, q.h, q.pitch, q.roll, cols[q.kind === 'coach' || t.ours ? 0 : (q.i * 7 + t.id) % 3], burnt, flash);
        if ((q.kind === 'gun' || q.kind === 'rack') && !q.fall) { const c = cos(q.h), s = sin(q.h), o = q.kind === 'gun' ? -1.5 : -1.2; put(q.kind === 'gun' ? 'turret' : 'launcher', q, X + s * o, q.y + 5.3, Z + c * o, q.real ? e.aimH ?? q.h : q.h, q.real ? e.aimV ?? 0.4 : 0.35, 0, cols[0], burnt, flash); }
        const c = cos(q.h), s = sin(q.h), w = (x, y, z, size, r, g, b, k) => lamp(X + x * c + z * s, q.y + y, Z - x * s + z * c, size, r, g, b, k);
        if (q.alive && !q.fall && q.c.power) { const z = -q.c.long / 2 - 0.4; if ((air > 0.05 || q.inside) && nb < BEAMS && q === t.cars[t.units[0]?.a ?? 0]) { ba.setXYZW(nb, X + z * s, q.y + 8.2, Z + z * c, 0.95 * max(air, q.inside ? 0.45 : 0)); bd.setXYZW(nb++, -s, -0.045, -c, 130); } const face = clamp01(((camera.position.x - X) * -s + (camera.position.z - Z) * -c) / Math.max(1, d) * 1.5); if (face > 0.05) { w(0, 8.2, z, 3.4, 1, 0.86, 0.62, 5 * face); w(-2.3, 3.4, z, 2.2, 1, 0.86, 0.62, 3 * face); w(2.3, 3.4, z, 2.2, 1, 0.86, 0.62, 3 * face); } }
        if (q.alive && !q.fall && q.i === t.cars.length - 1) for (const x of [-2.4, 2.4]) w(x, 5.4, q.c.long / 2 + 0.3, 2.2, 1, 0.09, 0.03, 3.2);
      }
      for (const p of t.puffs) { if (np >= PUFFS) break; const u = p.t / p.life, r = (p.dark > 0.5 ? 2.2 + 13 * Math.sqrt(u) : 2.8 + 40 * u ** 0.62) * (0.7 + 0.3 * p.k) * (p.big ?? 1), y = p.y + p.vy * 2.4 * (1 - Math.exp(-p.t / 2.4)) + p.t * 1.3, dr = 1 - Math.exp(-p.t / 1.6), x = p.x + p.vx * 1.6 * dr + p.t * 3.1, z = p.z + p.vz * 1.6 * dr + p.t * 1.3; const d = see(x, y, z, r, 14000); if (d < 0) continue; order.push([d, x, y, z, r, min(1, p.t * 5) * (1 - u) ** 1.2 * (p.dark > 0.5 ? 0.30 : 0.46) * min(1, p.k) * (1 + 0.9 * clamp01((d - 1200) / 3500)), p.dark, p.seed, p.seed * 40 + p.t * 0.05]); np++; }
    }
    { const H = kit.scenery.heard; if (H) { let k = 0; for (const t of line.trains) if (t.units.length && t.speed > 2) { const q = t.cars[0], d = Math.hypot(wrap(q.x + MID - camera.position.x), q.y - camera.position.y, wrap(q.z + MID - camera.position.z)); k = max(k, clamp01(1 - d / 1500) ** 2 * clamp01(t.speed / 14)); } H.train = k; H.tunnel = kit.scenery.cave?.deep ?? 0; } }
    order.sort((a, b) => b[0] - a[0]); for (let i = 0; i < order.length; i++) { const o = order[i]; pa.setXYZW(i, o[1] + MID, o[2], o[3] + MID, o[4]); ph.setXYZW(i, o[5], o[6], o[7], o[8]); }
    pg.instanceCount = order.length; smoke.visible = order.length > 0; if (order.length) { sent(pa, order.length); sent(ph, order.length); }
    for (const k in kinds) { const S = kinds[k]; S.g.instanceCount = S.n; S.m.visible = S.n > 0; if (S.n) { sent(S.at, S.n); sent(S.how, S.n); sent(S.look, S.n); sent(S.shade, S.n); } } bg.instanceCount = nb; beam.visible = nb > 0; if (nb) { sent(ba, nb); sent(bd, nb); } L.g.instanceCount = nl; L.m.visible = nl > 0; if (nl) { sent(L.at, nl); sent(L.hue, nl); }
  });
  kit.scenery.trains = { kinds, get triangles() { let n = 0; for (const k in kinds) n += kinds[k].n * kinds[k].triangles; return n; } };
}
void LINE; void RUST; void max; void abs;
