// The shape of the Countinghouse, the last act's boss (src/count.js fights it, src/count-look.js draws it, src/areas/charter-plinth.js has it sitting in the middle of Signet the whole act long). Plain numbers and lists of triangles. Runs in Node.
// Sitting it is the Plinth: a bastion 1,500 m square with sloping walls and buttresses, 240 m high, four gun towers on its corners, a paved square on its roof and behind that a palace of spires. Standing it is the same house on six legs 700 m long. Under the stone it is an adding machine.
// Its own metres: x to its right, y up, -z the way it looks; y = 0 is the lower edge of its walls (the ground, as long as it sits), x = z = 0 its middle.
// A corner knows what it is made of (aLook.x), where on it (aLook.yz, metres; on walls the metres along the wall and the height), how dark it stands (aLook.w), which bone carries it (aWho.x), which part it belongs to (aWho.y) and one number more (aWho.z).
//   countSteps(simple)   the house (near by, or a twentieth of it for far off)       hallSteps()   what is inside it, a small world of its own       pose(M, st), legs(...)   how it stands       solid(...), inHall(...)   what is hit
import * as THREE from 'three';
import { Bag as Sack } from './bellows-shape.js';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, h1 = x => { const q = Math.sin(x * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); }, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const NAME = 'The Countinghouse', HALF = 750, TOP = 240, ROOF = 575, LIFT = 680, KNEEL = 104, SPIRE = 480;
// how far out the wall stands at a height
export const wallAt = y => HALF - (HALF - ROOF) * clamp(y / TOP);
// what a corner is made of
export const STONE = 0, WALL = 1, SLATE = 2, PAVE = 3, BRASS = 4, IRON = 5, DIGIT = 6, BEAD = 7, LAMP = 8, TREE = 9, ARCADE = 10, LEDGER = 11, SPINE = 12, HOT = 13, PANE = 14, LANTERN = 15, WAYIN = 16;
export const TOWERS = [[-496, -496], [496, -496], [-496, 496], [496, 496]], PIVOT = 312;          // (its gun towers on the roof; how high the barrels are hinged)
export const HIPS = [[-345, -300], [345, -300], [-345, 60], [345, 60], [-345, 420], [345, 420]], GAUGE = 430, HIP = 46, BONE = 365, ANKLE = 84;          // (where its legs hang, how high; its feet stand further apart than its hips: so far to each side; how long thigh and shin are; how high the ankle is over the ground)
export const LEAF = { x: 330, z: -HALF + 4, wide: 328, y0: 4, y1: 230 }, DOOR = { x: 318, y: 226 };          // (the two leaves of its front: their hinges)
export const DRAWER = { wide: 480, y: -30, high: 34, z0: -704, long: 330, out: 330 }, BELL = [0, -84, 260], BELLY = { x: 222, y0: -62, y1: 96, z0: -500, z1: 560 };          // (the drawer: half as wide, its foot, how high, where its front board is, how deep, how far it shoots out; the bell's hook; the machine that hangs under the house)
export const RACK = [[-252, 62], [-252, 2], [-252, -56], [-150, -98], [0, -98], [150, -98], [252, -56], [252, 2], [252, 62]];          // (its nine rods: x, y; they run from front to back, down its sides and along under it)
export const PALACE = { z: 296, x: 330, deep: 186, high: 100, step: 40, tx: 452, tz: 252 };          // (its middle, half its width and depth, how high its house over the square; the terrace it stands on: high, half wide, half deep)
export const B = { body: 0, leaf: 1, drawer: 3, bell: 4, palace: 5, tower: 10, gun: 14, thigh: 18, shin: 24, foot: 30, gov: 36, sleeve: 42 }, BONES = 48;
export const RODS = 9, BEADS = 10, REGISTER = 8, GATES = 4;
// what he can hit: four gun towers, six knees, and in its belly the pins of the Balance (one place that moves on from pin to pin)
export const HALLMID = [0, 442], BALANCE = { y: 192, arm: 132, pin: 206 };
export const PARTS = [
  ...TOWERS.map(([x, z], k) => ({ kind: 'turret', at: [x, PIVOT + 4, z], up: 1, k })),
  ...HIPS.map(([x, z], k) => ({ kind: 'engine', at: [x * 1.1, -270, z - 160], nozzle: [x * 1.1, -270, z - 160], up: 1, k })),
  { kind: 'core', at: [0, BALANCE.pin, HALLMID[1]], up: 1, k: 0 },
].map((p, i) => ({ ...p, tag: i + 1, half: 0, name: '' }));
export const CORE = PARTS.length - 1, KNEE1 = 4, PUSH = 20, SINK = 21, HID = 22;          // (PUSH: the tag of what comes out through the stone as it wakes, the number wheels of its front; SINK: of the stone that makes way for them; HID: of what hangs under it, folded away as it kneels: its hall is there)

// ---------------------------------------------------------------- helpers
class Bag extends Sack { as(kind, bone = this.bone, tag = 0, ex = 0, shade = 1) { return super.as(kind, bone, tag, ex, shade); } }          // (what belongs to a part says so each time)
// a face with its own numbers: corners [place], uv [[u, v], ...], out: which way it looks
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function face(G, p, uv, out, s = [1, 1, 1, 1]) { let n = cross(sub(p[1], p[0]), sub(p[3], p[0])); if (dot(n, n) < 1e-6) n = cross(sub(p[2], p[1]), sub(p[3], p[1])); const l = Math.hypot(...n) || 1, k = dot(n, out) < 0 ? -1 / l : 1 / l; n = n.map(v => v * k); G.quad([p[0], n, uv[0][0], uv[0][1], s[0]], [p[1], n, uv[1][0], uv[1][1], s[1]], [p[2], n, uv[2][0], uv[2][1], s[2]], [p[3], n, uv[3][0], uv[3][1], s[3]]); }
// a point on one of the four walls: u along it, y up, o out of it. 0 front, 1 right, 2 back, 3 left
const SIDE = [[1, 0, 0, -1], [0, 1, 1, 0], [-1, 0, 0, 1], [0, -1, -1, 0]];
const on = (side, u, y, o = 0) => { const S = SIDE[side], d = wallAt(y) + o; u = clamp(u, -d, d); return [S[0] * u + S[2] * d, y, S[1] * u + S[3] * d]; }, outOf = side => [SIDE[side][2], 0.72, SIDE[side][3]];
// a piece of a wall, from u0 to u1 and y0 to y1; kind WALL has its windows by its own metres
function wall(G, side, u0, u1, y0, y1, o0 = 0, o1 = o0, s0 = 1, s1 = 1) { face(G, [on(side, u0, y0, o0), on(side, u1, y0, o0), on(side, u1, y1, o1), on(side, u0, y1, o1)], [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], outOf(side), [s0, s0, s1, s1]); }
// a buttress against a wall: its foot stands out, its head leans in; stepped twice
function buttress(G, side, u, w, y0, y1, out) {
  const S = SIDE[side], al = [S[0], 0, S[1]], steps = [[y0, out], [lerp(y0, y1, 0.42), out * 0.72], [lerp(y0, y1, 0.42) + 9, out * 0.56], [lerp(y0, y1, 0.80), out * 0.40], [lerp(y0, y1, 0.80) + 8, out * 0.26], [y1, out * 0.2]];
  for (let i = 0; i < steps.length - 1; i++) { const [a, p] = steps[i], [b, q] = steps[i + 1], s = 0.82 + 0.18 * i / 4; wall(G, side, u - w / 2, u + w / 2, a, b, p, q, s, s); for (const k of [-1, 1]) face(G, [on(side, u + k * w / 2, a, 0), on(side, u + k * w / 2, a, p), on(side, u + k * w / 2, b, q), on(side, u + k * w / 2, b, 0)], [[0, a], [p, a], [q, b], [0, b]], al.map(v => v * k), [0.55, 0.85, 0.85, 0.55]); }
  face(G, [on(side, u - w / 2, y1, 0), on(side, u + w / 2, y1, 0), on(side, u + w / 2, y1, out * 0.2), on(side, u - w / 2, y1, out * 0.2)], [[0, 0], [w, 0], [w, 4], [0, 4]], [0, 1, 0]);
}
// a band that runs along a wall: h high, stands out by `o`; with a lid
function course(G, side, u0, u1, y, h, o, kind = STONE) { const k = G.kind; G.kind = kind; wall(G, side, u0, u1, y, y + h, o, o); G.kind = STONE; face(G, [on(side, u0, y + h, o), on(side, u1, y + h, o), on(side, u1, y + h, 0), on(side, u0, y + h, 0)], [[u0, 0], [u1, 0], [u1, o], [u0, o]], [0, 1, 0]); face(G, [on(side, u0, y, o), on(side, u1, y, o), on(side, u1, y, 0), on(side, u0, y, 0)], [[u0, 0], [u1, 0], [u1, o], [u0, o]], [0, -1, 0], [0.4, 0.4, 0.3, 0.3]); G.kind = k; }
// a needle of stone: four sides, a pyramid on it
function pinnacle(G, x, z, y, w, h, kind = SLATE) { const r = w / 2; G.at(x, 0, z); const c = [[-r, y, -r], [r, y, -r], [r, y, r], [-r, y, r]], N = [[0, 0.2, -1], [1, 0.2, 0], [0, 0.2, 1], [-1, 0.2, 0]]; const k0 = G.kind; G.kind = kind; for (let k = 0; k < 4; k++) G.tri([c[k], N[k], 0, 0], [c[(k + 1) % 4], N[k], w, 0], [[0, y + h, 0], N[k], w / 2, h]); G.kind = k0; G.at(); }
// a tower of the palace: storeys that draw in, tall windows, little spires on its shoulders and a great one
function tower(G, x, z, y0, w, high, tiers, simple) {
  let y = y0, a = w; const each = high * 0.66;
  for (let t = 0; t < tiers; t++) {
    const h = each * (t === 0 ? 0.52 : 0.48 / (tiers - 1)), r = a / 2, b = r * 0.95; G.kind = WALL;
    for (let k = 0; k < 4; k++) { const c = Math.cos(k * TAU / 4), s = Math.sin(k * TAU / 4), P = (u, v, d) => [x + c * u + s * d, v, z - s * u + c * d]; const U = 40 * k + x; face(G, [P(-r, y, r), P(r, y, r), P(b, y + h, b), P(-b, y + h, b)], [[U - r, y], [U + r, y], [U + b, y + h], [U - b, y + h]], [s, 0, c], [0.8, 0.8, 1, 1]);
      // (ribs up its edges and its middle)
      if (!simple) { G.kind = STONE; for (const e of w > 60 ? [-1, 0, 1] : [-1, 1]) { const u = e * r * 0.92, q = Math.max(2.2, a * 0.05), d = r + q * 0.9; face(G, [P(u - q, y, d), P(u + q, y, d), P(u + q * 0.7, y + h * 1.05, d - r + b), P(u - q * 0.7, y + h * 1.05, d - r + b)], [[0, y], [2 * q, y], [2 * q, y + h], [0, y + h]], [s, 0.1, c]); for (const j of [-1, 1]) face(G, [P(u + j * q, y, r - 2), P(u + j * q, y, d), P(u + j * q * 0.7, y + h * 1.05, d - r + b), P(u + j * q * 0.7, y + h * 1.05, b - 2)], [[0, y], [q, y], [q, y + h], [0, y + h]], [c * j, 0, -s * j], [0.7, 0.9, 0.9, 0.7]); } G.kind = WALL; } }
    G.kind = SLATE; face(G, [[x - b, y + h, z - b], [x + b, y + h, z - b], [x + b, y + h, z + b], [x - b, y + h, z + b]], [[0, 0], [a, 0], [a, a], [0, a]], [0, 1, 0]);
    if (!simple) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pinnacle(G, x + i * r * 0.90, z + j * r * 0.90, y + h, a * 0.17, a * (0.80 + 0.5 * h1(x + t + i * 3 + j)));
    y += h; a *= 0.70;
  }
  pinnacle(G, x, z, y, a * 1.12, high - each);
}

// ---------------------------------------------------------------- the house
// the front's own number wheels: eight strips of a drum, four on each leaf (its own metres: x from the hinge)
function register(G, leaf, sgn) {
  G.as(BRASS, B.leaf + leaf, PUSH); const y0 = 66, y1 = 196, mid = (y0 + y1) / 2, R = 78, z = y => -(wallAt(y) - HALF) - 16;          // (z here: from the leaf's hinge plane, following the slope)
  const X = u => sgn * (LEAF.x - u) * -1; void X;
  // (frame)
  const x0 = sgn > 0 ? -LEAF.wide + 4 : 8, x1 = sgn > 0 ? -8 : LEAF.wide - 4, F = (a, b, c, d) => { const p = [[a, c, z(c)], [b, c, z(c)], [b, d, z(d)], [a, d, z(d)]]; face(G, p, [[a, c], [b, c], [b, d], [a, d]], [0, 0.3, -1]); face(G, [[a, d, z(d)], [b, d, z(d)], [b, d, z(d) + 26], [a, d, z(d) + 26]], [[a, 0], [b, 0], [b, 26], [a, 26]], [0, 1, 0]); face(G, [[a, c, z(c)], [b, c, z(c)], [b, c, z(c) + 26], [a, c, z(c) + 26]], [[a, 0], [b, 0], [b, 26], [a, 26]], [0, -1, 0]); };
  F(x0, x1, y0 - 12, y0); F(x0, x1, y1, y1 + 12); const n = 4, W = (x1 - x0) / n;
  for (let k = 0; k <= n; k++) { const x = x0 + W * k; F(x - 4, x + 4, y0, y1); for (const j of [-1, 1]) face(G, [[x + 4 * j, y0, z(y0)], [x + 4 * j, y1, z(y1)], [x + 4 * j, y1, z(y1) + 26], [x + 4 * j, y0, z(y0) + 26]], [[0, y0], [0, y1], [26, y1], [26, y0]], [j, 0, 0], [0.8, 0.8, 0.4, 0.4]); }
  for (let k = 0; k < n; k++) {          // (which of the eight, read from the left as one stands before it: looking at -z's face, its right side (+x) is on the left)
    const xa = x0 + W * k + 4, xb = xa + W - 8, i = sgn > 0 ? 3 - k : 7 - k; G.as(DIGIT, B.leaf + leaf, PUSH, i); const seg = 8, A = 56 * Math.PI / 180;
    for (let j = 0; j < seg; j++) { const a = lerp(-A, A, j / seg), b = lerp(-A, A, (j + 1) / seg), P = (x, w) => { const y = mid + Math.sin(w) * R; return [x, y, z(mid) + 46 - Math.cos(w) * R + (y - mid) * 0.73]; }, sh = w => 0.35 + 0.65 * Math.cos(w); face(G, [P(xb, a), P(xa, a), P(xa, b), P(xb, b)], [[0, a / A], [1, a / A], [1, b / A], [0, b / A]], [0, Math.sin((a + b) / 2), -1], [sh(a), sh(a), sh(b), sh(b)]); }
  }
}
function* walls(G, simple) {
  for (let side = 0; side < 4; side++) {
    G.at().as(WALL, B.body); const open = side === 0;
    // (the wall itself, in bays between the buttresses; the front has a gap for its two leaves)
    if (simple) { if (open) { wall(G, 0, -HALF, -LEAF.x, 0, TOP, 0, 0, 0.75, 1); wall(G, 0, LEAF.x, HALF, 0, TOP, 0, 0, 0.75, 1); wall(G, 0, -LEAF.x, LEAF.x, LEAF.y1, TOP); } else wall(G, side, -HALF, HALF, 0, TOP, 0, 0, 0.75, 1); for (let k = -4; k <= 4; k++) { if (open && Math.abs(k) < 3) continue; G.kind = STONE; wall(G, side, k * 140 - 17, k * 140 + 17, 0, TOP - 12, 34, 7, 0.95, 1.05); G.kind = WALL; } }
    else {
      const bays = 12, W = 1240 / bays;
      for (let i = 0; i <= bays; i++) { const u = -620 + W * i; if (open && Math.abs(u) < LEAF.x + 8) continue; G.kind = STONE; const big = i % 3 === 0; buttress(G, side, u, big ? 40 : 26, 0, big ? TOP - 4 : TOP - 22, big ? 54 : 36); }
      const cut = [-HALF, -LEAF.x, LEAF.x, HALF]; for (let i = 0; i < 3; i++) { const a = cut[i], b = cut[i + 1]; if (open && i === 1) { G.kind = WALL; wall(G, 0, a, b, LEAF.y1, TOP); continue; } G.kind = STONE; wall(G, side, a, b, 0, 34, 10, 7, 0.55, 0.8); G.kind = WALL; wall(G, side, a, b, 34, 104, 0, 0, 0.7, 0.9); course(G, side, a, b, 104, 7, 9); G.kind = ARCADE; wall(G, side, a, b, 111, 131, -3, -3, 0.7, 0.8); G.kind = WALL; course(G, side, a, b, 131, 4, 6); wall(G, side, a, b, 135, 196, 0, 0, 0.9, 1); course(G, side, a, b, 196, 8, 12); G.kind = WALL; wall(G, side, a, b, 204, TOP, -2, -2); }
      // (battlements, a rail of stone teeth, each as large as a house)
      G.kind = STONE; for (let i = 0; i < 26; i++) { const u = -560 + 1120 * (i + 0.5) / 26; wall(G, side, u - 13, u + 13, TOP - 8, TOP + 15, 13, 15); const t = p => { const S = SIDE[side], d = ROOF + p[2]; return [S[0] * p[0] + S[2] * d, p[1], S[1] * p[0] + S[3] * d]; }; face(G, [t([u - 13, TOP + 15, 15]), t([u + 13, TOP + 15, 15]), t([u + 13, TOP + 15, 0]), t([u - 13, TOP + 15, 0])], [[0, 0], [26, 0], [26, 15], [0, 15]], [0, 1, 0]); for (const k of [-1, 1]) face(G, [t([u + 13 * k, TOP - 8, 0]), t([u + 13 * k, TOP - 8, 14]), t([u + 13 * k, TOP + 15, 15]), t([u + 13 * k, TOP + 15, 0])], [[0, 0], [14, 0], [15, 23], [0, 23]], [SIDE[side][0] * k, 0, SIDE[side][1] * k], [0.6, 0.8, 0.9, 0.7]); face(G, [t([u - 13, TOP, 0]), t([u + 13, TOP, 0]), t([u + 13, TOP + 15, 0]), t([u - 13, TOP + 15, 0])], [[0, 0], [26, 0], [26, 15], [0, 15]], [-SIDE[side][2], 0, -SIDE[side][3]], [0.7, 0.7, 0.9, 0.9]); }
      // a stair that zigzags up the wall: people's size, and lamps on it
      G.kind = STONE; if (!open) for (let i = 0; i < 6; i++) { const u0 = i % 2 ? 470 : 360, u1 = i % 2 ? 360 : 470, y0 = 6 + i * 33, y1 = y0 + 33; face(G, [on(side, u0, y0, 6), on(side, u1, y1, 6), on(side, u1, y1 + 5, 6), on(side, u0, y0 + 5, 6)], [[u0, 0], [u1, 0], [u1, 5], [u0, 5]], outOf(side)); face(G, [on(side, u0, y0 + 5, 6), on(side, u1, y1 + 5, 6), on(side, u1, y1 + 5, 0), on(side, u0, y0 + 5, 0)], [[u0, 0], [u1, 0], [u1, 6], [u0, 6]], [0, 1, 0]); }
    }
    yield;
  }
}
// its two leaves: a wall like the rest of it, on hinges, and seen from the back a page
function leaves(G, simple) {
  for (let l = 0; l < 2; l++) {
    const sgn = l ? 1 : -1, bone = B.leaf + l, z = y => (HALF - wallAt(y)), X = sgn > 0 ? [-LEAF.wide, 0] : [0, LEAF.wide], P = (x, y, o = 0) => [x, y, z(y) - o]; G.at().as(WALL, bone); const U = sgn * LEAF.x, w = (y0, y1, o0 = 0, o1 = o0, s0 = 1, s1 = 1, a = X[0], b = X[1]) => face(G, [P(a, y0, o0), P(b, y0, o0), P(b, y1, o1), P(a, y1, o1)], [[U + a, y0], [U + b, y0], [U + b, y1], [U + a, y1]], [0, 0.72, -1], [s0, s0, s1, s1]);
    if (simple) w(0, LEAF.y1, 0, 0, 0.75, 1); else { G.kind = STONE; w(0, 34, 10, 7, 0.55, 0.8); G.kind = WALL; w(34, 104, 0, 0, 0.7, 0.9); G.kind = STONE; w(104, 111, 9); G.kind = ARCADE; w(111, 131, -3, -3, 0.7, 0.8); G.kind = STONE; w(131, 135, 6); G.kind = WALL; w(135, 196, 0, 0, 0.9, 1); G.kind = STONE; w(196, 204, 12); G.kind = WALL; w(204, LEAF.y1, -2, -2);
      G.kind = STONE; for (let i = 0; i < 3; i++) { const u = sgn * (LEAF.x - 14 - i * 103.3) - U, big = i === 1, ww = big ? 40 : 26, st = [[0, big ? 54 : 36], [52, big ? 45 : 30], [100, big ? 37 : 24], [108, big ? 29 : 19], [190, big ? 20 : 14], [222, big ? 11 : 7]]; if (sgn * (U + u) < 30) continue; for (let j = 0; j < 5; j++) { G.tag = j ? SINK : 0; w(st[j][0], st[j + 1][0], st[j][1], st[j + 1][1], 0.85, 0.95, u - ww / 2, u + ww / 2); for (const k of [-1, 1]) face(G, [P(u + k * ww / 2, st[j][0], 0), P(u + k * ww / 2, st[j][0], st[j][1]), P(u + k * ww / 2, st[j + 1][0], st[j + 1][1]), P(u + k * ww / 2, st[j + 1][0], 0)], [[0, st[j][0]], [st[j][1], st[j][0]], [st[j][1], st[j + 1][0]], [0, st[j + 1][0]]], [k, 0, 0], [0.55, 0.85, 0.85, 0.55]); } G.tag = 0; } }
    // (its back: ruled paper between brass; its edges)
    G.as(LEDGER, bone); face(G, [P(X[0], 0, -34), P(X[1], 0, -34), P(X[1], LEAF.y1, -34), P(X[0], LEAF.y1, -34)], [[X[0], 0], [X[1], 0], [X[1], LEAF.y1], [X[0], LEAF.y1]], [0, -0.5, 1]); G.kind = BRASS; for (const x of X) face(G, [P(x, 0, 0), P(x, 0, -34), P(x, LEAF.y1, -34), P(x, LEAF.y1, 0)], [[0, 0], [34, 0], [34, 230], [0, 230]], [x === 0 ? -sgn * -1 : -sgn, 0, 0]); face(G, [P(X[0], LEAF.y1, 0), P(X[1], LEAF.y1, 0), P(X[1], LEAF.y1, -34), P(X[0], LEAF.y1, -34)], [[0, 0], [328, 0], [328, 34], [0, 34]], [0, 1, 0]); face(G, [P(X[0], 0, 0), P(X[1], 0, 0), P(X[1], 0, -34), P(X[0], 0, -34)], [[0, 0], [328, 0], [328, 34], [0, 34]], [0, -1, 0]);
    register(G, l, sgn);
  }
}
// the roof: the paved square in front, the terrace behind it, trees along its edges, the palace
function* roof(G, simple) {
  G.at().as(PAVE, B.body); const q = (x0, x1, z0, z1, y) => face(G, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [0, 1, 0]); q(-ROOF, ROOF, -ROOF, ROOF, TOP); if (!simple) { G.kind = STONE; const s = (x0, x1, z0, z1, y0, y1) => { G.at((x0 + x1) / 2, y0, (z0 + z1) / 2); G.block(x1 - x0, y1 - y0, z1 - z0); G.at(); }; for (let i = 0; i < 6; i++) s(-150 + i * 6, 150 - i * 6, -2 + i * 9, 60, TOP + i * 8, TOP + i * 8 + 8); for (const x of [-452, 452]) s(x - 5, x + 5, -400, 60, TOP, TOP + 7); s(-420, 420, -462, -452, TOP, TOP + 7); }
  // (four drums under its gun towers)
  for (const [x, z] of TOWERS) { G.at(x, 0, z).as(WALL, B.body); G.lathe(simple ? [[72, TOP - 40, WALL], [62, TOP + 48, STONE], [0, TOP + 48, STONE]] : [[80, TOP - 60, STONE, 0.7], [72, TOP - 6, STONE], [76, TOP, STONE], [70, TOP + 4, WALL], [62, TOP + 36, ARCADE], [62, TOP + 44, STONE], [70, TOP + 46, STONE], [70, TOP + 53, STONE], [60, TOP + 53, STONE], [58, TOP + 48, PAVE], [0.1, TOP + 48, PAVE]], simple ? 8 : 16); }
  G.at(); yield;
  if (!simple) { G.as(TREE, B.body); for (let i = 0; i < 46; i++) { const a = i % 2 ? 1 : -1, x = i < 30 ? a * (478 + 22 * h1(i)) : (h1(i * 3) > 0.5 ? 1 : -1) * (190 + 270 * h1(i * 11)), z = i < 30 ? -395 + (i >> 1) * 26 : -4 + 10 * h1(i * 7), s = 8 + 5 * h1(i * 5), y = TOP; G.at(x, y, z, h1(i) * 6).as(TREE, B.body, 0, h1(i * 2.7)); G.lathe([[s * 0.2, 0, TREE, 0.4], [s * 0.9, s * 0.7, TREE, 0.7], [s, s * 1.4, TREE], [s * 0.6, s * 2.1, TREE], [0.1, s * 2.6, TREE]], 5); } G.at(); }
  // the palace: a terrace with buttresses, on it a long house with a front of columns, and out of it the spires
  const P = PALACE, T2 = TOP + P.step, T3 = TOP + P.high; G.at(0, 0, P.z).as(WALL, B.body); const ring = (X, Z, rows, lid) => { for (let k = 0; k < 4; k++) { const c = Math.round(Math.cos(k * TAU / 4)), s = Math.round(Math.sin(k * TAU / 4)), a = k % 2 ? Z : X, d = k % 2 ? X : Z, Q = (u, y, o) => [c * u + s * o, y, -s * u + c * o]; for (const [y0, y1, o0, o1, kind] of rows) { G.kind = kind; face(G, [Q(-a - o0, y0, d + o0), Q(a + o0, y0, d + o0), Q(a + o1, y1, d + o1), Q(-a - o1, y1, d + o1)], [[-a, y0], [a, y0], [a, y1], [-a, y1]], [s, 0.2, c]); }
      if (!simple && lid === PAVE) { G.kind = STONE; const n = k % 2 ? 6 : 10; for (let i = 0; i <= n; i++) { const u = -a + 2 * a * i / n; for (const [y0, y1, o0, o1] of [[TOP, TOP + 30, 24, 16], [TOP + 30, T2 + 9, 11, 9]]) { face(G, [Q(u - 9, y0, d + o0), Q(u + 9, y0, d + o0), Q(u + 9, y1, d + o1), Q(u - 9, y1, d + o1)], [[u - 9, y0], [u + 9, y0], [u + 9, y1], [u - 9, y1]], [s, 0.2, c]); for (const j of [-1, 1]) face(G, [Q(u + 9 * j, y0, d), Q(u + 9 * j, y0, d + o0), Q(u + 9 * j, y1, d + o1), Q(u + 9 * j, y1, d)], [[0, y0], [o0, y0], [o1, y1], [0, y1]], [c * j, 0, -s * j], [0.6, 0.9, 0.9, 0.6]); } } } }
    G.kind = lid; const y = rows.at(-1)[1], o = rows.at(-1)[3]; face(G, [[-X - o, y, -Z - o], [X + o, y, -Z - o], [X + o, y, Z + o], [-X - o, y, Z + o]], [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], [0, 1, 0]); };
  ring(P.tx, P.tz, simple ? [[TOP, T2, 14, 4, WALL]] : [[TOP, TOP + 34, 6, 2, WALL], [TOP + 34, TOP + 38, 7, 7, STONE], [TOP + 38, T2 + 4, 3, 3, STONE]], PAVE);
  ring(P.x, P.deep, simple ? [[T2, T3, 0, 0, WALL]] : [[T2, T2 + 8, 5, 5, STONE], [T2 + 8, T2 + 28, 0, 0, ARCADE], [T2 + 28, T2 + 32, 4, 4, STONE], [T2 + 32, T3 - 8, 0, 0, WALL], [T3 - 8, T3, 5, 5, STONE]], SLATE); G.at(); yield;
  if (!simple) { G.at(0, 0, P.z).as(PANE, B.body); G.lathe([[96, T3 + 0.6, PANE], [0.1, T3 + 0.7, PANE]], 20, { keep: true }); G.at(); }          // (light from the hall under them: seen when they lean apart)
  // (the spires in five sheaves, which lean apart at the end: a middle one and four round it)
  let i = 0; for (const [x, z, w, h, t, g] of SPIRES) { if (simple && w < 54) continue; G.at().as(WALL, B.palace + g); tower(G, x, P.z + z, T3 - 10, w, h - P.high, simple ? 2 : t, simple); if (++i % 5 === 4) yield; } G.at();
}
// [x, z from the palace's middle, how wide its foot, how high over the square, storeys, which sheaf]
export const SPIRES = [
  [0, 0, 112, 480, 4, 0],
  [-76, -36, 62, 410, 4, 0],
  [76, -36, 62, 396, 4, 0],
  [-66, 54, 54, 362, 4, 0],
  [66, 54, 54, 378, 4, 0],
  [0, -92, 50, 330, 3, 0],
  [-166, -72, 70, 366, 4, 1],
  [-266, -128, 56, 290, 3, 1],
  [-120, -150, 40, 240, 2, 1],
  [-216, -40, 38, 250, 2, 1],
  [-308, -164, 36, 214, 2, 1],
  [-192, -152, 34, 206, 2, 1],
  [166, -72, 70, 350, 4, 2],
  [266, -128, 56, 302, 3, 2],
  [120, -150, 40, 234, 2, 2],
  [220, -44, 38, 244, 2, 2],
  [308, -164, 36, 220, 2, 2],
  [192, -152, 34, 200, 2, 2],
  [-170, 86, 66, 326, 3, 3],
  [-270, 130, 54, 272, 3, 3],
  [-114, 148, 38, 230, 2, 3],
  [170, 86, 66, 338, 3, 4],
  [270, 130, 54, 264, 3, 4],
  [116, 148, 38, 236, 2, 4],
];
// its gun towers: a turret with a round back, and two barrels as long as a street is wide
function guns(G, simple) {
  for (let k = 0; k < 4; k++) {
    G.at().as(IRON, B.tower + k, k + 1); G.lathe(simple ? [[56, TOP + 48, IRON], [50, TOP + 74, IRON], [30, TOP + 92, IRON], [0, TOP + 96, IRON]] : [[57, TOP + 49, BRASS], [57, TOP + 54, IRON], [52, TOP + 57, IRON], [54, TOP + 70, IRON], [47, TOP + 84, IRON], [34, TOP + 94, BRASS], [30, TOP + 95, IRON], [22, TOP + 100, IRON], [0.1, TOP + 104, IRON]], simple ? 8 : 14);
    if (!simple) { G.at(0, TOP + 56, -46); G.block(66, 34, 30, 0.86, 0.6, 0, 6); G.at(0, TOP + 97, 18); G.block(12, 12, 16, 0.8); G.at(); }
    G.as(IRON, B.gun + k, k + 1); for (const s of [-1, 1]) { G.at(s * 15, 0, 0, 0, -Math.PI / 2); const n = simple ? 5 : 10; G.lathe(simple ? [[10, 20, IRON], [6, 116, IRON]] : [[13, 10, IRON], [13, 34, BRASS], [14, 36, BRASS], [14, 42, IRON], [10, 46, IRON], [8.4, 74, IRON], [9.4, 75, BRASS], [9.4, 79, IRON], [7.6, 80, IRON], [6.6, 112, IRON], [9, 113, IRON], [9, 122, IRON], [5.6, 122, IRON, 0.2], [5, 112, IRON, 0.1]], n); } G.at();
  }
}
// what is under it, seen when he flies between its legs: a ceiling of iron, girders, nine rods with beads as large as houses, the drawer, the bell
function* belly(G, simple) {
  G.at().as(IRON, B.body, HID); const q = wallAt(96) - 6; face(G, [[-q, 96, -q], [q, 96, -q], [q, 96, q], [-q, 96, q]], [[-q, -q], [q, -q], [q, q], [-q, q]], [0, -1, 0], [0.8, 0.8, 0.8, 0.8]);
  G.tag = 0; for (let side = 0; side < 4; side++) { if (side === 0) { for (const s of [-1, 1]) { const a = s * LEAF.x, b = s * HALF; const S = [on(0, a, 0, -46), on(0, b * 0.93, 0, -46), on(0, b * 0.93, 96, -46), on(0, a, 96, -46)]; face(G, S, [[0, 0], [420, 0], [420, 96], [0, 96]], [0, 0, 1], [0.7, 0.7, 0.5, 0.5]); } continue; } face(G, [on(side, -HALF + 46, 0, -46), on(side, HALF - 46, 0, -46), on(side, HALF - 46, 96, -46), on(side, -HALF + 46, 96, -46)], [[0, 0], [1400, 0], [1400, 96], [0, 96]], [-SIDE[side][2], 0, -SIDE[side][3]], [0.7, 0.7, 0.5, 0.5]); }
  G.kind = STONE; for (let side = 0; side < 4; side++) for (const [a, b] of side ? [[-HALF, HALF]] : [[-HALF, -LEAF.x], [LEAF.x, HALF]]) face(G, [on(side, a, 0, 10), on(side, b, 0, 10), on(side, b, 0, -46), on(side, a, 0, -46)], [[a, 0], [b, 0], [b, 56], [a, 56]], [0, -1, 0], [0.5, 0.5, 0.35, 0.35]);
  // (the machine that hangs under the house: a case of iron with drums of brass in it, light in its seams)
  { const Q = BELLY; G.at().as(IRON, B.body, HID); const f = (p, uv, o, k = IRON, sh) => { G.kind = k; face(G, p, uv, o, sh); }, L = Q.z1 - Q.z0; for (const s of [-1, 1]) f([[s * Q.x, Q.y0, Q.z0], [s * Q.x, Q.y0, Q.z1], [s * Q.x, Q.y1, Q.z1], [s * Q.x, Q.y1, Q.z0]], [[0, 0], [L, 0], [L, 158], [0, 158]], [s, 0, 0], IRON, [0.7, 0.7, 1, 1]); for (const [z, s] of [[Q.z0, -1], [Q.z1, 1]]) f([[-Q.x, Q.y0, z], [Q.x, Q.y0, z], [Q.x, Q.y1, z], [-Q.x, Q.y1, z]], [[0, 0], [444, 0], [444, 158], [0, 158]], [0, 0, s]); f([[-Q.x, Q.y0, Q.z0], [Q.x, Q.y0, Q.z0], [Q.x, Q.y0, Q.z1], [-Q.x, Q.y0, Q.z1]], [[0, 0], [444, 0], [444, L], [0, L]], [0, -1, 0], IRON, [0.8, 0.8, 0.8, 0.8]);
    // (frames that hold the rods, fore and aft, and drums turning between them)
    G.under = true; for (const z of simple ? [] : [Q.z0 + 6, Q.z1 - 6]) { for (const s of [-1, 1]) { G.at(s * 252, Q.y0 - 16, z).as(BRASS, B.body, HID); G.block(30, 160, 20); } G.at(0, -116, z).as(BRASS, B.body, HID); G.block(380, 34, 20); for (const s of [-1, 1]) { G.at(s * 212, -100, z); G.block(70, 40, 20); } } G.under = false; if (!simple) for (let i = 0; i < 5; i++) { G.at(0, Q.y0 + 4, -380 + i * 190, 0, 0, Math.PI / 2).as(BRASS, B.body, HID); G.lathe([[0.1, -196, BRASS], [34, -196, BRASS], [38, -186, IRON], [38, -70, BRASS], [42, -66, BRASS], [42, 66, IRON], [38, 70, IRON], [38, 186, BRASS], [34, 196, BRASS], [0.1, 196, BRASS]], 12); } G.at(); }
  if (simple) { G.as(BEAD, B.body, HID); for (const [x, y] of RACK) { G.at(x, y, 0, 0, Math.PI / 2); G.lathe([[26, -430, BEAD], [26, 30, BEAD]], 5); } G.at().as(BRASS, B.drawer); const D = DRAWER; face(G, [[-D.wide, D.y, 0], [D.wide, D.y, 0], [D.wide, D.y + D.high, 0], [-D.wide, D.y + D.high, 0]], [[0, 0], [960, 0], [960, 34], [0, 34]], [0, 0, -1]); face(G, [[-D.wide, D.y, 0], [D.wide, D.y, 0], [D.wide, D.y, D.long], [-D.wide, D.y, D.long]], [[0, 0], [960, 0], [960, 330], [0, 330]], [0, -1, 0]); G.as(BRASS, B.bell); G.lathe([[56, -92, BRASS], [24, -10, BRASS], [3, 6, BRASS]], 7); return; } yield;
  G.as(IRON, B.body, HID); G.under = true; for (let i = 0; i < 9; i++) { const z = -600 + i * 150; G.at(0, 72, z); G.block(1240, 24, 16); } for (const x of [-560, 560]) { G.at(x, 66, 0); G.block(18, 20, 1240); } G.under = false; G.at(); yield;
  for (let r = 0; r < RODS; r++) { const [x, y] = RACK[r]; G.at(x, y, 0, 0, Math.PI / 2).as(BRASS, B.body, HID); G.lathe([[4.5, BELLY.z0, BRASS], [4.5, BELLY.z1, BRASS]], 6); G.at(); for (let j = 0; j < BEADS; j++) { G.at(x, y, -464 + j * 45.5, 0, Math.PI / 2).as(BEAD, B.body, HID, r * 32 + j); round(G, 28, 22, 12); if (j === 4) yield; } if (r % 2) yield; } G.at();
  // (the drawer: wood within, coins of nothing, a brass front with a cup to pull it by)
  { const D = DRAWER, x = D.wide, y0 = D.y, y1 = D.y + D.high, z0 = 0, z1 = D.long; G.as(IRON, B.drawer); const f = (p, o, s, k = IRON) => { G.kind = k; face(G, p, [[p[0][0] + p[0][2], p[0][1]], [p[1][0] + p[1][2], p[1][1]], [p[2][0] + p[2][2], p[2][1]], [p[3][0] + p[3][2], p[3][1]]], o, s); }; f([[-x, y0, z0], [x, y0, z0], [x, y0, z1], [-x, y0, z1]], [0, -1, 0], [0.8, 0.8, 0.8, 0.8], SPINE); f([[-x, y0 + 5, z0], [x, y0 + 5, z0], [x, y0 + 5, z1], [-x, y0 + 5, z1]], [0, 1, 0], undefined, LEDGER); f([[-x - 8, y0 - 6, z0 - 10], [x + 8, y0 - 6, z0 - 10], [x + 8, y1 - 4, z0 - 10], [-x - 8, y1 - 4, z0 - 10]], [0, 0, -1], undefined, BRASS); f([[-x - 8, y0 - 6, z0], [x + 8, y0 - 6, z0], [x + 8, y1 - 4, z0], [-x - 8, y1 - 4, z0]], [0, 0, 1], undefined, BRASS); f([[-x - 8, y1 - 4, z0 - 10], [x + 8, y1 - 4, z0 - 10], [x + 8, y1 - 4, z0], [-x - 8, y1 - 4, z0]], [0, 1, 0], undefined, BRASS); f([[-x - 8, y0 - 6, z0 - 10], [x + 8, y0 - 6, z0 - 10], [x + 8, y0 - 6, z0], [-x - 8, y0 - 6, z0]], [0, -1, 0], undefined, BRASS); for (const s of [-1, 1]) for (const o of [-1, 1]) f([[s * x + o, y0, z0], [s * x + o, y0, z1], [s * x + o, y1 - 5, z1], [s * x + o, y1 - 5, z0]], [o, 0, 0], undefined, SPINE); for (let i = -4; i <= 4; i++) { const u = i * 94; for (const o of [-1, 1]) f([[u + o * 2, y0 + 5, z0], [u + o * 2, y0 + 5, z1], [u + o * 2, y1 - 8, z1], [u + o * 2, y1 - 8, z0]], [o, 0, 0], undefined, SPINE); } G.at(0, y0 + 6, -14).as(BRASS, B.drawer); G.block(120, 14, 14); G.at(); yield; }
  G.as(BRASS, B.bell); G.lathe([[56, -92, BRASS, 0.8], [51, -84, BRASS], [38, -56, BRASS], [31, -28, BRASS], [24, -10, BRASS], [8, -4, BRASS], [6, 6, BRASS]], 18, { keep: true }); G.lathe([[52, -91, IRON, 0.3], [34, -56, IRON, 0.3], [26, -28, IRON, 0.2]], 16, { inward: true }); G.lathe([[11, -104, IRON], [12, -96, IRON], [3, -86, IRON], [2, -30, IRON]], 6);
}
// a bead: round near by, r out from its rod, h half as long
const round = (G, r, h, seg, n = 6) => { const rows = []; for (let i = 0; i <= n; i++) { const a = lerp(-1.25, 1.25, i / n); rows.push([6 + (r - 6) * Math.cos(a) ** 0.8, h * Math.sin(a) / Math.sin(1.25), BEAD, 0.72 + 0.28 * Math.cos(a)]); } G.lathe(rows, seg, { keep: true }); };
// its legs: piers of stone with brass at the joints. Bones: the thigh hangs from its hip (y down to -BONE), the shin from the knee, the foot stands on the ground
function* legsOf(G, simple) {
  const pier = (w0, d0, w1, d1, y0, y1, kind = WALL, s0 = 1, s1 = 1) => { for (let k = 0; k < 4; k++) { const c = Math.round(Math.cos(k * TAU / 4)), s = Math.round(Math.sin(k * TAU / 4)), a0 = (k % 2 ? d0 : w0) / 2, b0 = (k % 2 ? w0 : d0) / 2, a1 = (k % 2 ? d1 : w1) / 2, b1 = (k % 2 ? w1 : d1) / 2, P = (u, y, d) => [c * u + s * d, y, -s * u + c * d]; G.kind = kind; face(G, [P(-a0, y0, b0), P(a0, y0, b0), P(a1, y1, b1), P(-a1, y1, b1)], [[k * 90 - a0, y0], [k * 90 + a0, y0], [k * 90 + a1, y1], [k * 90 - a1, y1]], [s, 0, c], [s0, s0, s1, s1]); } }, lid = (w, d, y, up, kind = STONE) => { G.kind = kind; face(G, [[-w / 2, y, -d / 2], [w / 2, y, -d / 2], [w / 2, y, d / 2], [-w / 2, y, d / 2]], [[0, 0], [w, 0], [w, d], [0, d]], [0, up, 0], up < 0 ? [0.5, 0.5, 0.5, 0.5] : undefined); };
  for (let k = 0; k < 6; k++) {
    const L = -BONE; G.at().as(STONE, B.thigh + k);
    if (simple) { pier(76, 88, 84, 100, L, 10); G.bone = B.shin + k; pier(80, 84, 62, 68, L, 0); G.bone = B.foot + k; pier(170, 200, 110, 124, 0, 44, STONE); lid(110, 124, 44, 1); pier(84, 92, 66, 72, 44, 96, STONE); G.as(STONE, B.sleeve + k, KNEE1 + k + 1); G.lathe([[74, -58, STONE], [70, 58, STONE]], 6); G.lathe([[70, 58, STONE], [36, 58, STONE]], 6); continue; }
    // (thigh)
    pier(84, 98, 82, 96, L + 6, L + 56, STONE, 0.8, 1); pier(94, 108, 94, 108, L + 56, L + 66, BRASS); lid(94, 108, L + 66, 1, BRASS); lid(94, 108, L + 56, -1, BRASS); pier(72, 84, 80, 96, L + 66, -150); pier(98, 116, 98, 116, -150, -134, STONE); lid(98, 116, -150, -1); lid(98, 116, -134, 1); pier(80, 96, 90, 110, -134, -40); pier(106, 126, 116, 134, -40, 30, STONE, 1, 0.6); lid(106, 126, -40, -1);
    G.kind = STONE; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { G.at(x * 39, L + 66, z * 46); G.block(14, 150, 14, 0.8); } G.at();
    // (the hip: a drum of brass on the axle)
    G.at(0, 0, 0, 0, 0, Math.PI / 2).as(BRASS, B.thigh + k); G.lathe([[0.1, -72, BRASS], [34, -72, BRASS], [48, -64, BRASS], [52, -54, IRON], [52, 54, BRASS], [48, 64, BRASS], [34, 72, BRASS], [0.1, 72, BRASS]], 14); G.at(); yield;
    // (shin: slimmer, with two rods of brass behind it that push)
    G.as(STONE, B.shin + k); pier(66, 70, 60, 64, L + 20, L + 60, STONE, 0.8, 1); pier(64, 68, 72, 78, L + 60, -120); pier(86, 92, 86, 92, -120, -108, BRASS); lid(86, 92, -120, -1, BRASS); lid(86, 92, -108, 1, BRASS); pier(74, 80, 88, 94, -108, -16, STONE); G.kind = STONE; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { G.at(x * 33, L + 60, z * 35); G.block(12, 170, 12, 0.8); } G.at(); for (const x of [-20, 20]) { G.as(BRASS, B.shin + k); G.tube([[x, L + 34, 44, 7], [x, -180, 56, 7]], 7); G.as(IRON, B.shin + k); G.tube([[x, -200, 57, 11], [x, -60, 52, 11]], 7); }
    // (the foot, the third of its joints: a stair for giants, a pedestal, a brass ring at the ankle, toes of stone)
    G.as(STONE, B.foot + k); pier(176, 204, 170, 198, -2, 14, STONE, 0.6, 1); lid(170, 198, 14, 1); pier(148, 172, 142, 166, 14, 28, STONE); lid(142, 166, 28, 1); pier(118, 136, 110, 126, 28, 42, STONE); lid(110, 126, 42, 1); pier(88, 98, 72, 80, 42, 92, ARCADE); lid(178, 206, -2, -1); G.at(0, ANKLE, 0, 0, 0, Math.PI / 2).as(BRASS, B.foot + k); G.lathe([[0.1, -58, BRASS], [28, -58, BRASS], [35, -50, IRON], [35, 50, BRASS], [28, 58, BRASS], [0.1, 58, BRASS]], 12); G.at(); for (const x of [-60, 0, 60]) { G.at(x, 0, -112).as(STONE, B.foot + k); G.block(46, 20, 44, 0.8, 0.7, 0, 8); } G.at(); yield;
    // the governor in its knee: a brass post, four arms, four balls that fly out as it turns, and a ring that glows
    { const tag = KNEE1 + k + 1; G.as(HOT, B.gov + k, tag); G.lathe([[26, -54, BRASS], [18, -42, HOT], [18, 42, BRASS], [26, 54, BRASS]], 10); G.as(BRASS, B.gov + k, tag); G.lathe([[56, -58, BRASS], [60, -52, BRASS], [26, -46, BRASS]], 12); G.lathe([[26, 46, BRASS], [60, 52, BRASS], [56, 58, BRASS]], 12); for (let j = 0; j < 4; j++) { const a = j * TAU / 4, s = Math.sin(a), c = Math.cos(a); G.at().as(BRASS, B.gov + k, tag); G.tube([[s * 16, 38, c * 16, 3.2], [s * 50, 6, c * 50, 2.8], [s * 16, -34, c * 16, 2.8]], 5); G.at(s * 52, 4, c * 52).as(HOT, B.gov + k, tag); G.lathe([[0.1, -15, HOT], [11, -11, HOT], [15, 0, HOT], [11, 11, HOT], [0.1, 15, HOT]], 9); } G.at(); }
    // the shutter round it: a house of stone and brass with eight sides, that slides up the thigh
    G.as(STONE, B.sleeve + k, KNEE1 + k + 1); G.lathe([[70, -62, BRASS, 0.6], [80, -62, BRASS], [80, -53, STONE], [76, -49, ARCADE], [75, -29, STONE], [78, -25, WALL], [74, 34, STONE], [80, 38, BRASS], [80, 48, STONE], [70, 60, STONE], [54, 64, STONE, 0.6]], 8); G.lathe([[70, -62, IRON, 0.3], [66, 54, IRON, 0.3]], 8, { inward: true }); yield;
  }
}
const wait = function* (list) { for (const it of list) yield* it; };
export function* countSteps(simple = false) {
  const G = new Bag(); yield* wait([walls(G, simple)]); leaves(G, simple); yield; yield* roof(G, simple); guns(G, simple); yield; const sit = G.p.length / 3;
  yield* belly(G, simple); yield* legsOf(G, simple); yield; const g = G.mesh(); g.userData.sit = sit; return g;          // (sit: so many corners are all there is to see of it as long as it sits)
}
export function buildCount(simple = false) { const s = countSteps(simple); let r = s.next(); while (!r.done) r = s.next(); return r.value; }

// ---------------------------------------------------------------- inside: a gallery, and at its end the great hall with the Balance. Its own bones: 0 the walls, 1 the beam, 2 and 3 the pans, 5 to 9 the roof's five sheaves
export const HALL = { half: 205, y0: 6, y1: 226, z0: -742, z1: -118, r: 560, dome: 520, eye: 200 };          // (it's larger inside than outside: nobody sees both at once)          // (the gallery's half width, floor, ceiling, where it begins and ends; the hall's radius, how high its dome, how wide the hole in it)
export const GATE = [{ z: -590, rods: [120] }, { z: -458, rods: [82, 164] }, { z: -326, rods: [120] }, { z: -196, rods: [82, 164] }], BEADR = 25;          // (rods across his way, with beads on them)
export const halfAt = z => lerp(300, HALL.half, smooth(HALL.z0, -640, z));
// where the beads of gate g stand now: -1 to 1 (the middle of their row, times how far it goes). They cross every 3.2 seconds, each gate a beat after the one before
export const beadAt = (g, t) => { const u = ((t / 3.2 - g * 0.5) % 2 + 2) % 2, k = u < 1 ? smooth(0, 0.36, u) : 1 - smooth(0, 0.36, u - 1); return k * 2 - 1; }, ROW = 4, REACH = HALL.half - ROW * BEADR - 4;
function drum(G, at, out, wide, R, i, A = 0.95, seg = 6) { const mid = at, along = [out[2], 0, -out[0]]; G.kind = DIGIT; G.ex = i; for (let j = 0; j < seg; j++) { const a = lerp(-A, A, j / seg), b = lerp(-A, A, (j + 1) / seg), P = (u, w) => [mid[0] + along[0] * u + out[0] * (Math.cos(w) * R - R * 0.62), mid[1] + Math.sin(w) * R, mid[2] + along[2] * u + out[2] * (Math.cos(w) * R - R * 0.62)], sh = w => 0.3 + 0.7 * Math.cos(w); face(G, [P(-wide / 2, a), P(wide / 2, a), P(wide / 2, b), P(-wide / 2, b)], [[0, a / A], [1, a / A], [1, b / A], [0, b / A]], [out[0], Math.sin((a + b) / 2), out[2]], [sh(a), sh(a), sh(b), sh(b)]); } G.ex = 0; }
export function* hallSteps() {
  const G = new Bag(), H = HALL; G.at().as(LEDGER, 0); const zs = [H.z0, -690, -640, -540, -430, -320, -210, H.z1 + 46]; let n = 0;
  // (floor: ruled, like a page; ceiling; walls: drums of numbers between pilasters, books as high as houses at their feet, lamps)
  for (let i = 0; i < zs.length - 1; i++) { const a = zs[i], b = zs[i + 1], p = halfAt(a), q = halfAt(b); G.kind = LEDGER; face(G, [[-p, H.y0, a], [p, H.y0, a], [q, H.y0, b], [-q, H.y0, b]], [[-p, a], [p, a], [q, b], [-q, b]], [0, 1, 0]); G.kind = IRON; face(G, [[-p, H.y1, a], [p, H.y1, a], [q, H.y1, b], [-q, H.y1, b]], [[-p, a], [p, a], [q, b], [-q, b]], [0, -1, 0], [0.7, 0.7, 0.7, 0.7]); for (const s of [-1, 1]) { G.kind = SPINE; face(G, [[s * (p + 14), H.y0, a], [s * (q + 14), H.y0, b], [s * (q + 14), H.y1, b], [s * (p + 14), H.y1, a]], [[a, 0], [b, 0], [b, 220], [a, 220]], [-s, 0, 0], [0.5, 0.5, 0.7, 0.7]); } }
  yield;
  for (let i = 0; i < 6; i++) { const z = -648 + i * 98, w = halfAt(z); for (const s of [-1, 1]) {
    for (let r = 0; r < 3; r++) for (const o of [-22, 22]) drum(G, [s * (w + 2), 74 + r * 52, z + o], [-s, 0, 0], 40, 27, (n++ * 7) % 23);
    G.kind = BRASS; for (let r = 0; r < 4; r++) { G.at(s * (w + 6), 45 + r * 52, z); G.block(20, 5, 92); } G.at();
    // (a pilaster with a lamp, and an arch of iron over the way)
    G.kind = STONE; G.at(s * (w - 1), H.y0, z - 49); G.block(26, 206, 13, 0.92); G.at(s * (w - 16), 150, z - 49).as(LAMP, 0); G.lathe([[0.1, -8, LAMP], [5, -3, LAMP], [6, 4, LAMP], [0.1, 11, LAMP]], 6); G.at(); G.as(IRON, 0);
    for (let b = 0; b < 7; b++) { const u = b / 7, tall = 16 + 15 * h1(n + b * 3.3 + s), zz = z - 40 + u * 82; G.at(s * (w - 6), H.y0, zz).as(SPINE, 0, 0, h1(n * 1.7 + b * 5.1)); G.block(22, tall, 9.6); } G.at(); }
    G.as(IRON, 0); const A = 7, W = w - 6; for (let j = 0; j < A; j++) { const a = Math.PI * j / A, b = Math.PI * (j + 1) / A, P = (t, e) => [Math.cos(t) * W, 186 + Math.sin(t) * 36, z - 49 + e]; face(G, [P(a, -6), P(b, -6), P(b, 6), P(a, 6)], [[0, 0], [40, 0], [40, 12], [0, 12]], [0, -1, 0]); face(G, [P(a, -6), P(b, -6), [P(b, 0)[0], H.y1, z - 55], [P(a, 0)[0], H.y1, z - 55]], [[0, 0], [40, 0], [40, 20], [0, 20]], [0, 0, -1]); } yield; }
  // rods across his way, and the beads on them
  GATE.forEach((q, g) => { q.rods.forEach((y, r) => { G.at(0, y, q.z, 0, 0, Math.PI / 2).as(BRASS, 0); G.lathe([[3.4, -H.half - 8, BRASS], [3.4, H.half + 8, BRASS]], 6); for (let j = 0; j < ROW; j++) { G.at((j - (ROW - 1) / 2) * 2 * BEADR, y, q.z, 0, 0, Math.PI / 2).as(BEAD, 0, 0, 512 + g * 32 + j); round(G, 29, BEADR - 1, 16, 8); } void r; }); G.at(); }); yield;
  // the way in, and past each row of beads: a green frame on the side that's free (its side is turned over by the chip: uSide), as in the works of 72
  { const bar = (x0, x1, y0, y1, z, g, t = 1.5) => { for (const [a, b, c, d] of [[x0, x1, y0, y0 + 2 * t], [x0, x1, y1 - 2 * t, y1], [x0, x0 + 2 * t, y0, y1], [x1 - 2 * t, x1, y0, y1]]) { G.at().as(WAYIN, 0, 0, g); face(G, [[a, c, z], [b, c, z], [b, d, z], [a, d, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, -1]); face(G, [[a, d, z - 5], [b, d, z - 5], [b, d, z + 5], [a, d, z + 5]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 0]); face(G, [[a, c, z - 5], [b, c, z - 5], [b, c, z + 5], [a, c, z + 5]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, -1, 0]); } }; GATE.forEach((q, g) => bar(12, H.half - 12, 16, 210, q.z - 30, g)); bar(-292, 292, 14, 218, H.z0 + 4, 9, 2.6); } yield;
  // the great hall: a round of galleries, drums and windows of light, floor over floor; its dome; the hole in it through which he leaves
  const R = H.r, cz = HALLMID[1], N = 46, pt = (a, r, y) => [Math.sin(a) * r, y, cz - Math.cos(a) * r], gap = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * R < H.half + 4;
  G.as(LEDGER, 0); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU, p = pt(a, R + 20, 6), q = pt(b, R + 20, 6); face(G, [[0, 6, cz], p, q, [0, 6, cz]], [[0, cz], [p[0], p[2]], [q[0], q[2]], [0, cz]], [0, 1, 0]); }
  for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, m = (a + b) / 2, out = [-Math.sin(m), 0, Math.cos(m)], open = gap(m); const band = (y0, y1, r0, r1, kind, s = 1) => { G.kind = kind; face(G, [pt(a, r0, y0), pt(b, r0, y0), pt(b, r1, y1), pt(a, r1, y1)], [[a * R, y0], [b * R, y0], [b * R, y1], [a * R, y1]], [out[0], r1 < r0 ? -0.6 : 0, out[2]], [s, s, s, s]); };
    if (!open) { band(6, 38, R + 6, R + 6, SPINE, 0.6); band(38, 44, R - 8, R - 8, BRASS); band(44, 96, R + 14, R + 14, SPINE, 0.4); drum(G, pt(m, R + 6, 70), out, 62, 28, (i * 5) % 23); band(96, 102, R - 10, R - 10, BRASS); band(102, 154, R + 14, R + 14, SPINE, 0.4); drum(G, pt(m, R + 6, 128), out, 62, 28, (i * 11 + 3) % 23); band(154, 160, R - 10, R - 10, BRASS); band(160, 226, R + 2, R + 2, ARCADE, 0.8); }
    band(226, 236, R - 14, R - 12, BRASS); band(236, 350, R, R * 0.91, PANE); band(350, 440, R * 0.91, R * 0.68, IRON, 0.7); band(440, H.dome, R * 0.68, H.eye, PANE);
    // (floors of the galleries, people-sized rails on them)
    if (!open) for (const y of [44, 102, 160]) { G.kind = BRASS; face(G, [pt(a, R - 8, y), pt(b, R - 8, y), pt(b, R + 14, y), pt(a, R + 14, y)], [[0, 0], [70, 0], [70, 20], [0, 20]], [0, 1, 0]); face(G, [pt(a, R - 8, y - 6), pt(b, R - 8, y - 6), pt(b, R + 14, y - 6), pt(a, R + 14, y - 6)], [[0, 0], [70, 0], [70, 20], [0, 20]], [0, -1, 0], [0.5, 0.5, 0.5, 0.5]); }
    if (i % 3 === 0 && !gap(a)) { G.at(...pt(a, R - 9, 0), -a).as(STONE, 0); G.block(18, 350, 20, 0.7); G.at(...pt(a, R - 24, 206)).as(LAMP, 0); G.lathe([[0.1, -11, LAMP], [7, -4, LAMP], [8, 5, LAMP], [0.1, 15, LAMP]], 6); G.at(); } if (i % 6 === 5) yield; }
  // (the lids over the hole: five sheaves of the palace seen from below; they lean away at the end)
  for (let k = 0; k < 4; k++) { G.at().as(IRON, 6 + k); const a = [[-1, -1], [1, -1], [-1, 1], [1, 1]][k], E = H.eye + 8; face(G, [[0, H.dome + 4, cz], [a[0] * E, H.dome + 4, cz], [a[0] * E, H.dome + 4, cz + a[1] * E], [0, H.dome + 4, cz + a[1] * E]], [[0, 0], [E, 0], [E, E], [0, E]], [0, -1, 0], [0.5, 0.5, 0.5, 0.5]); }
  yield;
  // the Balance: a stair of stone, a pillar, a beam with a blade in its middle, two pans on chains. On one of them eleven lamps that weigh nothing; on the other nothing, and it hangs down on that side
  G.at(0, 0, cz).as(STONE, 0); G.lathe([[74, 6, STONE], [74, 16, STONE], [58, 16, STONE], [58, 26, STONE], [40, 26, STONE], [38, 38, BRASS], [24, 44, BRASS], [15, 58, BRASS], [11, 120, BRASS], [16, 126, BRASS], [11, 132, BRASS], [9, 178, BRASS], [18, 186, BRASS], [0.1, 190, BRASS]], 14); G.at();
  G.as(BRASS, 1); const M = BALANCE.arm; G.under = true; for (const s of [-1, 1]) { G.tube([[0, 4, 0, 10], [s * 44, 14, 0, 7.4], [s * 92, 10, 0, 5.6], [s * M, -2, 0, 4.2]], 7); G.tube([[0, -10, 0, 5], [s * 60, -12, 0, 3.4], [s * M, -2, 0, 3]], 5); for (let j = 1; j < 5; j++) G.tube([[s * j * 24, 11, 0, 1.8], [s * (j * 24 + 12), -10, 0, 1.8]], 4); G.at(s * M, -2, 0, 0, Math.PI / 2).as(HOT, 1, CORE + 1, s < 0 ? 1 : 2); G.lathe([[0.1, -16, HOT], [11, -15, HOT], [11, 15, HOT], [0.1, 16, HOT]], 10); G.at().as(BRASS, 1); }
  G.at(0, 14, 0, 0, Math.PI / 2).as(HOT, 1, CORE + 1, 0); G.lathe([[0.1, -20, HOT], [15, -18, HOT], [15, 18, HOT], [0.1, 20, HOT]], 12); G.at(0, 26, 0).as(BRASS, 1); G.lathe([[10, 0, BRASS], [3, 24, BRASS], [7, 28, BRASS], [0.1, 46, BRASS]], 8); G.at(); G.under = false; yield;
  for (const p of [2, 3]) { G.at().as(BRASS, p); for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + 0.5; G.tube([[0, 0, 0, 1.5], [Math.sin(a) * 44, -92, Math.cos(a) * 44, 1.5]], 4); } G.lathe([[0.1, -106, BRASS], [26, -104, BRASS], [44, -96, BRASS], [50, -91, BRASS]], 18, { keep: true }); G.lathe([[0.1, -103, BRASS, 0.8], [25, -101, BRASS, 0.8], [43, -94, BRASS], [50, -91, BRASS]], 18, { inward: true }); if (p === 2) for (let j = 0; j < 11; j++) { const r = j < 3 ? 12 : 31, a = j < 3 ? j / 3 * TAU : (j - 3) / 8 * TAU; G.at(Math.sin(a) * r, -96 + (r > 20 ? 4 : 0), Math.cos(a) * r).as(LANTERN, 2, 0, j); G.lathe([[3.4, 0, LANTERN], [4.6, 5, LANTERN], [4.4, 11, LANTERN], [1.6, 15, LANTERN], [0.1, 18, LANTERN]], 7); } } G.at();
  yield; return G.mesh();
}
export function buildHall() { const s = hallSteps(); let r = s.next(); while (!r.done) r = s.next(); return r.value; }

// ---------------------------------------------------------------- how it stands
const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), DOWN = new THREE.Vector3(0, -1, 0), _k = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
export const makeBones = (n = BONES) => Array.from({ length: n }, () => new THREE.Matrix4());
const NUL = new THREE.Matrix4().makeScale(0, 0, 0);
// a bone that hangs from p and points at q (its y runs back along it), its x kept level with the house's
function hang(M, p, q) { _y.subVectors(p, q).normalize(); _x.set(1, 0, 0); _z.crossVectors(_x, _y).normalize(); _x.crossVectors(_y, _z); M.makeBasis(_x, _y, _z).setPosition(p); }
// where the knee is: hip and ankle given (its own metres), the two bones as long as they are; it bends forward (-z)
export function kneeOf(hip, ankle, out) { _u.subVectors(ankle, hip); const d = Math.min(_u.length(), BONE * 2 - 0.5), a = d / 2, h = Math.sqrt(Math.max(0, BONE * BONE - a * a)); _u.normalize(); _k.set(0, 0, -1).addScaledVector(_u, _u.z).normalize(); return out.copy(hip).addScaledVector(_u, a).addScaledVector(_k, h); }
// st: { lift (0 sits, 500 stands), feet: [6] Vector3 (each foot's sole, its own metres), tilt: [6] (radians, a foot in the air), leaf: 0 to 1, drawer: 0 to 1, bell: radians, fold: 0 to 1 (its spires lean apart), yaw: [4], pitch: [4], gov: [6] (radians turned), slide: [6] 0 to 1 (its shutters), knees: [6] Vector3 (written here), t }
export function pose(M, st) {
  M[0].identity(); for (let l = 0; l < 2; l++) { const s = l ? 1 : -1; M[B.leaf + l].compose(_v.set(s * LEAF.x, 0, -HALF), _q.setFromEuler(_e.set(0, -s * 1.86 * smooth(0, 1, st.leaf ?? 0), 0)), _one); }
  M[B.drawer].makeTranslation(0, 0, DRAWER.z0 - DRAWER.out * (st.drawer ?? 0)); M[B.bell].compose(_v.set(BELL[0], BELL[1] + 200 * (1 - smooth(140, 420, st.lift ?? 0)), BELL[2]), _q.setFromEuler(_e.set(0, 0, st.bell ?? 0)), _one);
  for (let g = 0; g < 5; g++) { const f = st.fold ?? 0, a = g ? 0.78 * f : 0, x = g ? (g % 2 ? -1 : 1) : 0, z = g ? (g < 3 ? -1 : 1) : 0; if (!a) { M[B.palace + g].identity(); if (!g && f) M[B.palace].makeTranslation(0, -320 * f, 0); continue; } _v.set(x * PALACE.x * 0.95, TOP + PALACE.high, PALACE.z + z * PALACE.deep * 0.95); M[B.palace + g].compose(_v, _q.setFromAxisAngle(_w.set(z, 0, -x).normalize(), a), _one); _v.negate(); M[B.palace + g].multiply(_t9.makeTranslation(_v.x, _v.y, _v.z)); }
  for (let k = 0; k < 4; k++) { const [x, z] = TOWERS[k], w = st.yaw?.[k] ?? 0; M[B.tower + k].compose(_v.set(x, 0, z), _q.setFromEuler(_e.set(0, w, 0)), _one); M[B.gun + k].compose(_v.set(x - Math.sin(w) * 34, PIVOT, z - Math.cos(w) * 34), _q.setFromEuler(_e.set(st.pitch?.[k] ?? 0.15, w, 0)), _one); }
  if (!(st.lift > 1)) { for (let i = B.thigh; i < BONES; i++) M[i].copy(NUL); return; }
  for (let k = 0; k < 6; k++) {
    const [x, z] = HIPS[k], F = st.feet[k], hip = _hip.set(x, HIP, z), an = _an.copy(F).setY(F.y + ANKLE), kn = kneeOf(hip, an, st.knees[k]); hang(M[B.thigh + k], hip, kn); hang(M[B.shin + k], kn, an);
    M[B.foot + k].compose(F, _q.setFromEuler(_e.set(st.tilt?.[k] ?? 0, 0, 0)), _one); const g = st.gov?.[k] ?? 0, open = st.slide?.[k] ?? 0; _u.subVectors(hip, kn).normalize(); M[B.gov + k].compose(kn, _q.setFromEuler(_e.set(0, g, 0)), _one); _w.copy(kn).addScaledVector(_u, 112 * open); M[B.sleeve + k].compose(_w, _q.setFromUnitVectors(_y.set(0, 1, 0), _x.copy(_u).lerp(_y, 1 - open).normalize()), _one);
  }
}
const _t9 = new THREE.Matrix4(), _hip = new THREE.Vector3(), _an = new THREE.Vector3(); void DOWN;
// the bones of the inside. tilt: radians the beam hangs down on its right side; fold: the roof opens; pins: how many are out
export function poseHall(M, st) {
  M[0].identity(); const a = -(st.tilt ?? 0.36), c = Math.cos(a), s = Math.sin(a), m = BALANCE.arm; M[1].compose(_v.set(0, BALANCE.y, HALLMID[1]), _q.setFromEuler(_e.set(0, 0, a)), _one);
  for (const [i, k] of [[2, -1], [3, 1]]) { M[i].makeTranslation(k * m * c + 2 * s, BALANCE.y + k * m * s - 2 * c, HALLMID[1]); if (st.drop && i === 3) M[i].elements[13] = Math.max(118, M[i].elements[13] - st.drop); }
  M[4].identity(); M[5].identity(); for (let g = 0; g < 4; g++) { const f = 1.9 * (st.fold ?? 0), x = g % 2 ? 1 : -1, z = g < 2 ? -1 : 1; _v.set(x * (HALL.eye + 8), HALL.dome + 4, HALLMID[1] + z * (HALL.eye + 8)); M[6 + g].compose(_v, _q.setFromAxisAngle(_w.set(z, 0, -x).normalize(), f), _one); _v.negate(); M[6 + g].multiply(_t9.makeTranslation(_v.x, _v.y, _v.z)); }
}
// where the three pins are (0 the middle, 1 the left end, 2 the right end), its own metres
export function pinAt(i, tilt, out) { const a = -(tilt ?? 0.36), c = Math.cos(a), s = Math.sin(a); if (!i) return out.set(-14 * s, BALANCE.y + 14 * c, HALLMID[1]); const k = i === 1 ? -1 : 1; return out.set(k * BALANCE.arm * c + 2 * s, BALANCE.y + k * BALANCE.arm * s - 2 * c, HALLMID[1]); }

// ---------------------------------------------------------------- what is hit
// how far a point is from a piece of a line, squared
const seg2 = (x, y, z, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz || 1)); const ex = x - a.x - dx * t, ey = y - a.y - dy * t, ez = z - a.z - dz * t; return ex * ex + ey * ey + ez * ez; };
export const spireR = (S, y) => { const [, , w, h] = S, u = (y - TOP) / h; return u < 0 || u > 1 ? -1 : u < 0.72 ? w * 0.5 * (1 - 0.62 * u) : w * 0.24 * (1 - (u - 0.72) / 0.28); };
// Is a point (its own metres) in the house, or within `pad` of it? st: as pose has it, or null: it sits
export function solid(x, y, z, pad = 0, st = null) {
  if (y > TOP + SPIRE + pad || Math.abs(x) > 1000 + pad || Math.abs(z) > 1200 + pad) return false; const up = (st?.lift ?? 0) > 1, ax = Math.abs(x), az = Math.abs(z);
  // (the walls and what is between them; standing, its hollow under-side is open up to the iron ceiling)
  if (y < TOP + pad && y > (up ? -pad : -1e4)) { const w = wallAt(y) + pad + 6; if (ax < w && az < w) { if (!up || y > 60 - pad) return !((st?.leaf ?? 0) > 0.5 && inDoor(x, y, z, pad)); if (ax > w - 62 - pad || az > w - 62 - pad) return !((st?.leaf ?? 0) > 0.5 && inDoor(x, y, z, pad)); } }
  if (up && y > -130 - pad && y < 96 && ax < 282 + pad && z > BELLY.z0 - pad && z < BELLY.z1 + pad && (ax < 180 + pad || y > -88 - pad)) return true;
  if (y >= TOP - 2) {
    for (let k = 0; k < 4; k++) { const d = Math.hypot(x - TOWERS[k][0], z - TOWERS[k][1]); if (d < (y < TOP + 53 ? 70 : lerp(58, 24, clamp((y - TOP - 53) / 52))) + pad && y < TOP + 104 + pad) return true; }
    if (!(st?.fold > 0.4)) { const pz = z - PALACE.z; if (ax < PALACE.x + 5 + pad && Math.abs(pz) < PALACE.deep + 5 + pad && y < TOP + PALACE.high + pad || ax < PALACE.tx + 12 + pad && Math.abs(pz) < PALACE.tz + 12 + pad && y < TOP + PALACE.step + 6 + pad) return true; for (const S of SPIRES) { const r = spireR(S, y); if (r > 0 && Math.abs(x - S[0]) < r + pad && Math.abs(pz - S[1]) < r + pad) return true; } }
  }
  if (!up) return false;
  for (let k = 0; k < 6; k++) { const F = st.feet[k], K = st.knees[k]; if (Math.abs(x - F.x) > 320 + pad) continue; _hip.set(HIPS[k][0], HIP, HIPS[k][1]); _an.copy(F).setY(F.y + ANKLE); const r = 44 + pad; if (seg2(x, y, z, _hip, K) < r * r || seg2(x, y, z, K, _an) < r * r) return true; if ((x - K.x) ** 2 + (z - K.z) ** 2 < (((st.slide?.[k] ?? 0) > 0.5 ? 58 : 76) + pad) ** 2 && Math.abs(y - K.y) < 60 + pad) return true; if (Math.abs(x - F.x) < 90 + pad && Math.abs(z - F.z) < 104 + pad && y > F.y - 4 - pad && y < F.y + 40 + pad) return true; }
  if ((st.drawer ?? 0) > 0.05) { const z0 = DRAWER.z0 - DRAWER.out * (st.drawer - 0.06); if (ax < DRAWER.wide + 8 + pad && z > z0 - 14 - pad && z < z0 + DRAWER.long && y > DRAWER.y - 8 - pad && y < DRAWER.y + DRAWER.high + 6 + pad) return true; }
  if ((st.leaf ?? 0) > 0.05) for (let l = 0; l < 2; l++) { const s = l ? 1 : -1, a = 1.86 * smooth(0, 1, st.leaf), dx = x - s * LEAF.x, dz = z + HALF, c = Math.cos(a), n = Math.sin(a), u = -(dx * s * c + dz * -n), v = dx * s * n * -1 + dz * c * -1; void v; if (u > -10 && u < LEAF.wide + pad && y > -pad && y < LEAF.y1 + pad) { const w = Math.abs(dx * s * n - dz * -c * 1); void w; const px = s * LEAF.x - s * Math.cos(a) * u, pz = -HALF - Math.sin(a) * u; if (Math.hypot(x - px, z - pz) < 40 + pad) return true; } }
  return false;
}
// the hole its leaves leave, and the gallery behind it
export function inDoor(x, y, z, pad = 0) { return z < HALL.z1 && Math.abs(x) < DOOR.x - pad && y > 8 && y < DOOR.y - pad; }
// inside: how far a point is from what stands there, and what it is. Returns metres to the nearest wall (under 0: in it); out: which way is free (a unit step), what: 'wall' | 'bead' | 'balance'
export function inHall(x, y, z, t, out, st = null) {
  let d = 1e9; const take = (v, nx, ny, nz, what) => { if (v < d) { d = v; out.x = nx; out.y = ny; out.z = nz; out.what = what; } }, H = HALL, dz = z - HALLMID[1], r = Math.hypot(x, dz), inRoom = z > H.z1 - 6 || r < H.r - 30;
  take(y - H.y0, 0, 1, 0, 'floor');
  if (!inRoom) { const w = halfAt(z); take(w - 14 - Math.abs(x), x > 0 ? -1 : 1, 0, 0, 'wall'); take(H.y1 - 14 - y, 0, -1, 0, 'roof'); for (let g = 0; g < GATE.length; g++) { const q = GATE[g], zz = z - q.z; if (Math.abs(zz) > 60) continue; const m = (typeof t === 'number' ? beadAt(g, t) : t[g]) * REACH; for (const ry of q.rods) { const u = clamp(x - m, -ROW * BEADR, ROW * BEADR), e = Math.hypot(x - m - u, y - ry, zz), n = e || 1; take(e - 27, (x - m - u) / n, (y - ry) / n || 0.3, 0, 'bead'); } } return d; }
  const door = z < H.z1 + 60 && Math.abs(x) < H.half + 30 && y < H.y1; if (!door) { const w = H.r - 44 - Math.max(0, y - 236) * 0.45 - (y > 350 ? (y - 350) * 1.0 : 0); take(w - r, -x / (r || 1), y > 250 ? -0.5 : 0, -dz / (r || 1), 'wall'); } else take(H.half + 16 - Math.abs(x), x > 0 ? -1 : 1, 0, 0, 'wall');
  if (!(st?.fold > 0.5 && r < H.eye - 10)) take(H.dome - 24 - y, 0, -1, 0, 'roof');
  // the Balance: its pillar and its stair; the beam and the pans are given to him (they swing away)
  if (y < 190) take(r - (y < 30 ? 76 : y < 46 ? 40 : 17), x / (r || 1), 0, dz / (r || 1), 'balance');
  return d;
}
