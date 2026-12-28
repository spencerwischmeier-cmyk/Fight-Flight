// Who and what moves on the airfield: the ground crew (rounded figures with joints), the vehicles, the parked aircraft and one that taxies.
// Plain numbers only (tools/basecrewtest.node.mjs runs it in Node); base-crew-mesh.js draws it.
//
// Everything stands on "bones": rows of a small table, three numbers and a place each, that says where that thing (or that arm) is in the
// airfield's own metres (u along the runway, y up, v across). Shapes never change; each frame only the table is written again, which is
// about 330 rows of 12 numbers. One mesh for people and vehicles, one for each kind of parked aircraft (drawn as often as it stands there),
// one for the soft shadows under all of them.
import { builder } from './base.js';
import { kit, GLOSS, PANE, CLEAR, STEEL, BLACK, GLASS, WHITE, YELLOW, RED } from './base-yard-kit.js';
import { RIDES, SIZE, ROLLS, PAINTS } from './base-yard-rides.js';
import { MADE, JETS } from './base-yard-small.js';
import { bent, folk, pipe } from './base-crew-folk.js';
import { seenAt, tidyUp } from './in-sight.js';

const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const ROWS = 512;

// ---- where they are
// parked aircraft: [shape, u, v, which way the nose points (radians from +u toward +v), canopy open, inside a shed]
// (none in the shelter the take-off film looks out of, u 330, since round 25: three metres from the lens the plain shape was folded paper. A tug waits there instead)
export const PARKED = [['sf26', 26, -116, 1.15, 1], ['pa60', 52, -116, 1.15, 0], ['sf26', 78, -116, 1.15, 0], ['sf26', 104, -116, 1.15, 1], ['sf26', 130, -116, 1.15, 0], ['nf12', 160, -101, 1.45, 0], ['qm88', -120, -174, 1.5708, 0, 1], ['sf26', -196, -124, 1.75, 1], ['sf26', 452, 100, -1.5708, 0, 1], ['sf26', 462, -40, 1.5708, 0]];
// one more goes up and down the taxiway: see taxi()
const TAXIES = 'sf26';
// vehicles that stand: [what, u, v, turn, inside, its paint (PAINTS in base-yard-rides.js), its number]
export const STANDING = [['bowser', -183, -117, 2.9, 0, 0, '31'], ['tug', 128.5, -127.5, 1.15], ['van', 64, -146, 0.2, 0, 'SLATE', '14'], ['fire', 91, -149, 1.45, 0, 0, '1'], ['fire', 100, -149, 1.45, 0, 0, '2'], ['loader', 45.5, -112, -0.6], ['trolley', 30, -130, 0.1], ['power', 71, -113, 0.5], ['power', -204, -130, 0.4],
  ['van', -262, -116, 1.4, 0, 'MOSS'], ['van', 12, -152, 3.2, 0, 'WHITE', '17'], ['pickup', -8, -112, 0.7, 0, 'PUTTY', '8'], ['tug', -110, -160, 1.9, 1, 0, '6'], ['pickup', 312, 74, 2.3, 0, 'MOSS', '9'], ['fire', 356, 46, -1.9, 0, 0, '3'], ['tug', 331.4, 94.5, -1.42, 1, 0, '4'], ['van', 189.5, 76, 1.9, 0, 'SAND', '12']];
// vehicles that drive, round and round a path with rounded corners: [what, metres a second, where it starts, corners]
const RING = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
export const DRIVING = [['pickup', 8, 40, RING(-10, 149, -139, -93)], ['bowser', 6.5, 200, RING(-246, 150, -146, -91)], ['bus', 8, 420, RING(-330, 143, -100, -80)], ['trolley', 0, 0, null, 4]];
// people: [trade, u, v, facing, what they do, a number that sets them apart, inside]
export const PEOPLE = [
  ['yellow', 448, 27, -1.2, 'wands', 0], ['green', 455, 28.5, -1.4, 'thumb', 1], ['orange', 350, 40.5, -1.9, 'watch', 2], ['orange', 353.5, 38.5, -1.5, 'wave', 3], ['white', -309, 56, -1.2, 'glasses', 4],
  ['yellow', 32, -102, -2.0, 'wands', 1], ['green', 27.5, -113.5, -2.2, 'kneel', 5], ['brown', 22.5, -109, 0.6, 'hips', 6], ['red', 47, -110.6, 2.2, 'carry', 7], ['red', 49.5, -114, 1.0, 'reach', 8], ['green', 74, -110, 0.8, 'point', 9], ['brown', 100.8, -113.4, 1.6, 'reach', 10], ['pilot', 97, -107, 2.8, 'talk', 11], ['green', 97.8, -106, -0.9, 'talk', 12],
  ['blue', -192.95, -120.3, -3.05, 'hose', 13], ['green', -198, -119.5, -1.4, 'kneel', 14], ['yellow', -196.6, -108, -1.5, 'signal', 15], ['orange', 95.5, -142.5, 1.4, 'watch', 16], ['orange', 97, -142.7, 1.8, 'talk', 17], ['green', -116, -167, 2.6, 'reach', 18, 1], ['brown', -124.5, -168, 0.3, 'kneel', 19, 1], ['green', -109, -158, 2.9, 'hips', 20, 1], ['white', 334, 84, -2.2, 'wave', 21], ['brown', 446, 86, -0.4, 'hips', 22],
];
// two leaves of shed 1's door that go to and fro: [the leaf's middle when open, when shut (metres from the shed's), its rail]; and how far shut it is, 0 to 1
export const DOOR = { u: -200, v: -154, leaves: [[-8.8, -3.05, 0], [8.9, 3.1, 1]], every: 96, slide: 15 };
export const doorAt = t => { const q = t % DOOR.every, s = DOOR.slide, h = DOOR.every / 2; return q < h ? smooth(h - s, h, q) : 1 - smooth(DOOR.every - s, DOOR.every, q); };
// and those who walk: [trade, metres a second, start, corners]
export const WALKING = [['green', 1.35, 0, RING(-6, 16, -118, -106)], ['brown', 1.25, 20, RING(60, 118, -103, -99)], ['blue', 1.4, 6, RING(-172, -128, -139, -128)], ['pilot', 1.3, 30, RING(56, 88, -140, -106)], ['white', 1.2, 55, RING(-90, -20, -142, -136)], ['yellow', 1.4, 10, RING(10, 144, -133, -129.5)]];

// those a camera of the films or of the roll-out stands beside: they are made a third time, close to (base-crew-folk.js)
const NEAR_LENS = new Set([0, 1, 2, 3, 5, 6, 9, 12, 13]);
const HANDS = { thumb: ['rest', 'thumb'], hips: ['grip', 'grip'], hose: ['grip', 'grip'], carry: ['grip', 'grip'], glasses: ['grip', 'grip'], point: ['rest', 'flat'], watch: ['rest', 'flat'], wave: ['grip', 'flat'], salute: ['rest', 'flat'], talk: ['rest', 'flat'] };

// ---- the table of bones
const R = new Float64Array(9);
function turn(yaw, pitch, roll) {                            // first rolled about +u, then the nose raised, then turned
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  R[0] = cy * cp; R[1] = -cy * sp * cr - sy * sr; R[2] = cy * sp * sr - sy * cr; R[3] = sp; R[4] = cp * cr; R[5] = -cp * sr; R[6] = sy * cp; R[7] = -sy * sp * cr + cy * sr; R[8] = sy * sp * sr + cy * cr;
}
const stand = (T, i, u, y, v, yaw, pitch = 0, roll = 0) => {
  turn(yaw, pitch, roll); const o = i * 12;
  T[o] = R[0]; T[o + 1] = R[1]; T[o + 2] = R[2]; T[o + 3] = u; T[o + 4] = R[3]; T[o + 5] = R[4]; T[o + 6] = R[5]; T[o + 7] = y; T[o + 8] = R[6]; T[o + 9] = R[7]; T[o + 10] = R[8]; T[o + 11] = v;
};
// one that hangs on another, at (x, y, z) of that one's own metres
const hang = (T, i, on, x, y, z, yaw, pitch, roll) => {
  turn(yaw, pitch, roll); const o = i * 12, p = on * 12;
  for (let r = 0; r < 12; r += 4) { const a = T[p + r], b = T[p + r + 1], c = T[p + r + 2]; T[o + r] = a * R[0] + b * R[3] + c * R[6]; T[o + r + 1] = a * R[1] + b * R[4] + c * R[7]; T[o + r + 2] = a * R[2] + b * R[5] + c * R[8]; T[o + r + 3] = a * x + b * y + c * z + T[p + r + 3]; }
};

// ---- a person: ten bones. 0 body, 1 head, 2 3 left arm, 4 5 right arm, 6 7 left leg, 8 9 right leg (their shapes: base-crew-folk.js)
const JOINTS = 10, HIP = 0.93, SHOULDER = 0.50, THIGH = 0.44, UPPER = 0.29;
// how they hold themselves. P: y the height of the hips, lean and twist of the body, hy hp the head, L and R the arms [swing forward, out,
// elbow, elbow outward], A and B the left and the right leg [hip, knee, out]
const P = { y: HIP, lean: 0, twist: 0, hy: 0, hp: 0, L: [0, 0, 0, 0], R: [0, 0, 0, 0], A: [0, 0, 0], B: [0, 0, 0] };
const set = (a, ...x) => { for (let i = 0; i < a.length; i++) a[i] = x[i] ?? 0; };
const POSES = {
  rest(t, k) {
    const w = Math.sin(t * 0.37 + k * 1.7), b = Math.sin(t * 1.5 + k); P.y = HIP - 0.008; P.lean = 0.012 * b; P.twist = 0.07 * w; P.hy = 0.35 * Math.sin(t * 0.31 + k * 2.3) * Math.max(0, Math.sin(t * 0.17 + k)); P.hp = 0.03 * b;
    set(P.L, 0.06, 0.12, 0.22); set(P.R, 0.04, 0.12, 0.26); set(P.A, 0.05 + 0.02 * w, -0.06, 0.09); set(P.B, -0.02, -0.05, 0.09);
  },
  hips() { set(P.L, -0.35, 0.55, 0.9, -1.25); set(P.R, -0.35, 0.55, 0.9, -1.25); },
  // beckons with both wands; once the aircraft rolls (`seen` goes to 1) one arm points the way down the runway and the other drops
  wands(t, k, far, seen) { const s = Math.sin(t * 3.1 + k), w = 1 - seen; set(P.L, 0.12, 1.35 + 0.17 * seen, 0, (1.15 + 0.62 * s) * w); set(P.R, 0.12 * w, 1.35 * w + 0.16 * seen, 0.2 * seen, (1.15 + 0.62 * s) * w); P.lean = -0.02; P.hy -= 0.7 * seen; },
  signal(t, k) { const s = smooth(-0.3, 0.5, Math.sin(t * 0.8 + k)); set(P.L, 0.1, 0.3 + 1.2 * s, 0.2, 0.3 + 0.9 * s); set(P.R, 0.1, 0.3 + 1.2 * s, 0.2, 0.3 + 0.9 * s); },
  thumb(t, k, far, seen) { const s = smooth(-0.55, -0.1, Math.sin(t * 0.7 + k)); set(P.R, 0.1 + 1.45 * s, 0.15, 0.3 + 0.25 * s); P.lean = -0.05 * s; P.hy = -0.1; if (seen > 0) POSES.salute(t, k, far, seen); },
  watch(t, k) { set(P.R, 1.5, 0.5, 1.9, -0.45); P.hp = 0.12; P.hy = 0.5 * Math.sin(t * 0.25 + k); set(P.L, 0, 0.35, 0.6, -0.9); },      // a hand over the eyes
  glasses() { set(P.R, 1.25, 0.35, 1.95, -0.35); set(P.L, 1.25, 0.35, 1.95, -0.35); P.hp = 0.1; },
  point(t, k) { const s = smooth(-0.2, 0.3, Math.sin(t * 0.5 + k)); set(P.R, 0.2 + 1.35 * s, 0.25, 0.25 - 0.15 * s); P.twist = -0.15 * s; },
  talk(t, k) { set(P.R, 0.5 + 0.25 * Math.sin(t * 2.1 + k), 0.25, 1.25 + 0.3 * Math.sin(t * 2.7 + k * 2)); P.hy = 0.1 * Math.sin(t * 0.9 + k); P.hp = 0.05 * Math.sin(t * 2.2 + k); },
  reach(t, k) { const s = 0.16 * Math.sin(t * 1.9 + k); set(P.L, 2.05 + s, 0.1, 0.45); set(P.R, 1.9 - s, 0.12, 0.6 + s); P.hp = 0.3; P.lean = -0.05; },      // working at something over his head
  hose() { set(P.L, 0.85, 0.1, 0.6); set(P.R, 0.55, 0.12, 0.9); P.lean = -0.14; set(P.A, 0.35, -0.3, 0.06); set(P.B, -0.28, -0.12, 0.06); P.hp = -0.2; },
  carry(t, k) { set(P.L, 0.5, 0.12, 1.2); set(P.R, 0.5, 0.12, 1.2); P.hp = -0.15 + 0.1 * Math.sin(t * 0.4 + k); },
  kneel(t, k) { const s = 0.12 * Math.sin(t * 2.4 + k); P.y = 0.49; P.lean = -0.28; set(P.A, 1.52, -1.5, 0.12); set(P.B, 0.06, -1.98, 0.1); set(P.L, 1.0 + s, 0.05, 0.5); set(P.R, 1.1 - s, 0.08, 0.6 - s); P.hp = -0.12; },
  // two who greet the aircraft that goes by: they do nothing much until it is near (`seen` 0 to 1)
  wave(t, k, far, seen) { const s = Math.sin(t * 6.2 + k); P.R[0] += (0.25 - P.R[0]) * seen; P.R[1] += (2.35 - P.R[1]) * seen; P.R[2] += (0.1 - P.R[2]) * seen; P.R[3] = (0.35 + 0.42 * s) * seen; P.lean += 0.02 * s * seen; set(P.L, -0.35 * seen + 0.05, 0.12 + 0.43 * seen, 0.2 + 0.7 * seen, -1.25 * seen); },
  salute(t, k, far, seen) { [2.0, 0.8, 2.4, -0.6].forEach((x, i) => { P.R[i] += (x - P.R[i]) * seen; }); P.hp += 0.04 * seen; },
  walk(t, k, far) {                                          // `far`: metres walked, so that feet do not slide
    const a = far / 0.74 * Math.PI, s = Math.sin(a), c = Math.cos(a); P.y = HIP - 0.006 - 0.018 * Math.cos(2 * a); P.lean = -0.045; P.twist = 0.07 * s; P.hy = 0.25 * Math.sin(t * 0.4 + k); P.hp = 0;
    set(P.A, 0.40 * s + 0.04, -0.12 - 0.75 * Math.max(0, c) * (0.6 - 0.4 * s), 0.02); set(P.B, -0.40 * s + 0.04, -0.12 - 0.75 * Math.max(0, -c) * (0.6 + 0.4 * s), 0.02); set(P.L, -0.42 * s, 0.08, 0.28 + 0.12 * -s); set(P.R, 0.42 * s, 0.08, 0.28 + 0.12 * s);
  },
};
// writes his ten rows. `look`: how far to turn toward the aircraft that goes by (0 to 1), `to` the way to it, `up` how high it stands
// (`w`: what he remembers of it, { tw, th }: body and head go round no faster than a man turns, or he spun about in one frame as it passed behind him)
function place(T, i, u, v, yaw, look, to, up, w, dt) {
  if (look > 0 || w.tw !== 0) {
    let d = ((to - yaw - P.twist) % TAU + TAU * 1.5) % TAU - Math.PI; if (Math.abs(d) > 2.6 && d * w.tw < 0) d = -d;      // (past straight behind he goes on looking over the same shoulder)
    w.tw += clamp(clamp(d * 0.45, -0.7, 0.7) * look - w.tw, -1.5 * dt, 1.5 * dt); P.twist += w.tw; w.th += clamp(clamp(d - w.tw, -1.15, 1.15) - w.th, -3.2 * dt, 3.2 * dt); P.hy += (w.th - P.hy) * look; P.hp += (clamp(up, -0.2, 0.7) - P.hp) * look;
  } else w.th = P.hy;
  stand(T, i, u, P.y, v, yaw + P.twist, P.lean); hang(T, i + 1, i, 0.0, 0.615, 0, P.hy, P.hp, 0);
  hang(T, i + 2, i, 0, SHOULDER, -0.205, 0, P.L[0], P.L[1]); hang(T, i + 3, i + 2, 0, -UPPER, 0, 0, P.L[2], P.L[3]); hang(T, i + 4, i, 0, SHOULDER, 0.205, 0, P.R[0], -P.R[1]); hang(T, i + 5, i + 4, 0, -UPPER, 0, 0, P.R[2], -P.R[3]);
  const c = Math.cos(yaw), s = Math.sin(yaw);                // (the legs stay where they stand when the body turns)
  for (const [k, z, g, q] of [[6, -0.09, P.A, 1], [8, 0.09, P.B, -1]]) { stand(T, i + k, u - s * z, P.y - 0.03, v + c * z, yaw, g[0], q * g[2]); hang(T, i + k + 1, i + k, 0, -THIGH, 0, 0, g[1], 0); }
}

// ---- paths: a ring of corners with rounded ones; where one is after `s` metres
export function pathOf(pts, r) {
  const n = pts.length, bits = []; let all = 0;
  const add = b => { b.from = all; all += b.l; bits.push(b); };
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n], l = Math.hypot(c[0] - b[0], c[1] - b[1]), x = (c[0] - b[0]) / l, z = (c[1] - b[1]) / l, h = Math.atan2(z, x);
    const l2 = Math.hypot(d[0] - c[0], d[1] - c[1]), x2 = (d[0] - c[0]) / l2, z2 = (d[1] - c[1]) / l2, side = Math.sign(x * z2 - z * x2), q = Math.min(r, l / 2, l2 / 2), q0 = Math.min(r, l / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2);
    add({ l: l - q - q0, u: b[0] + x * q0, v: b[1] + z * q0, x, z, h }); add({ l: q * Math.PI / 2, r: q, cu: c[0] - x * q + x2 * q, cv: c[1] - z * q + z2 * q, h, side });
  }
  return { all, at(s, out) { s = ((s % all) + all) % all; let b = bits[0]; for (const q of bits) if (s >= q.from) b = q; const d = s - b.from; if (b.r) { const h = b.h + b.side * d / Math.max(b.r, 1e-6); out.u = b.cu + Math.sin(h) * b.r * b.side; out.v = b.cv - Math.cos(h) * b.r * b.side; out.h = h; out.bend = b.side / b.r; } else { out.bend = 0; out.u = b.u + b.x * d; out.v = b.v + b.z * d; out.h = b.h; } return out; } };
}
// the one that taxies: along the taxiway, a slow turn on the spot at its end, a wait, and back
const TAXI = { a: -300, b: 330, v: -62, speed: 8, turn: 13, wait: 9 };
export function taxi(t, out = {}) {
  const L = TAXI.b - TAXI.a, go = L / TAXI.speed + 4, leg = go + TAXI.turn + TAXI.wait; let q = t % (2 * leg); const back = q > leg; if (back) q -= leg;
  const run = clamp(q, 0, go), ramp = 4, d = TAXI.speed * (run < ramp ? run * run / (2 * ramp) : run > go - ramp ? go - ramp - (go - run) ** 2 / (2 * ramp) : run - ramp / 2), h = Math.PI * smooth(0, 1, (q - go) / TAXI.turn);
  out.u = back ? TAXI.b - d : TAXI.a + d; out.v = TAXI.v; out.h = (back ? Math.PI : 0) + h; out.speed = run < ramp ? run / ramp : run > go - ramp ? (go - run) / ramp : 1; return out;
}

// ---- parked aircraft: read from base-yard-jets.js, with what hangs on them while they stand. SF-26s stand about in numbers (one shape drawn often);
// of the others there is one each, all of them one mesh together: so two draw calls, however many kinds.
const PAINT = { sf26: [0.142, 0.160, 0.182], pa60: [0.098, 0.112, 0.074], nf12: [0.150, 0.168, 0.185], qm88: [0.125, 0.135, 0.150], lb09: [0.300, 0.300, 0.270] };
export const ODD = Object.keys(JETS).filter(id => id !== 'sf26');
// some wear a fin of another colour, so that it stands out from the concrete behind it (a pale one at dusk had the very colour of the apron and looked like glass)
const FIN = { nf12: [0.060, 0.070, 0.085], pa60: [0.062, 0.070, 0.050], sf26: [0.092, 0.105, 0.120] };
const OPENED = 'qm88';                                       // (the one in the second shed has panels off: a skin of -0.45, which the shader opens here and there)
// how big one is: [half its length, half its span, how high its middle stands, how far its middle lies ahead of the point it turns on]
export const bulk = id => { const J = JETS[id]; return [(J.long[0] - J.long[1]) / 2, J.span / 2, -J.low, (J.long[0] + J.long[1]) / 2]; };
function jetShape(id, B = builder(), row = 0) {
  const J = JETS[id], b = Uint8Array.from(atob(J.data), c => c.charCodeAt(0)), D = new DataView(b.buffer), n = D.getUint16(0, true), m = D.getUint16(2, true), K = B.kit ??= kit(B, { at: (u, v) => ({ x: u, z: v }), heading: 0, height: 0 }), up = -J.low, first = B.pos.length / 3;
  const skin = PAINT[id], C = { skin, canopy: GLASS, frame: [0.10, 0.11, 0.12], dark: [0.075, 0.08, 0.085], nozzles: [0.085, 0.078, 0.072], bores: BLACK, seat: [0.05, 0.06, 0.05], gear: [0.55, 0.55, 0.53], tyre: BLACK }, S = { skin: id === OPENED ? -0.45 : GLOSS, canopy: CLEAR, dark: GLOSS };
  K.at(); const [lo, hi] = J.hinge, hu = -hi[2], hy = lo[1] + up + 0.05, nose = J.long[0] - 0.18 * (J.long[0] - J.long[1]);                       // the canopy turns about its rear edge
  // corners in the parked aircraft's own metres (u ahead, y up, v to the right), and their normals from the triangles that meet in them
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Uint16Array(m * 3);
  for (let i = 0; i < n; i++) { const o = 4 + i * 7; P[i * 3] = -D.getInt16(o + 4, true) / 1000; P[i * 3 + 1] = D.getInt16(o + 2, true) / 1000 + up; P[i * 3 + 2] = D.getInt16(o, true) / 1000; }
  for (let i = 0; i < m * 3; i++) I[i] = D.getUint16(4 + n * 7 + i * 2, true);
  for (let i = 0; i < m * 3; i += 3) {
    const a = I[i] * 3, c = I[i + 1] * 3, d = I[i + 2] * 3, x = P[c] - P[a], y = P[c + 1] - P[a + 1], z = P[c + 2] - P[a + 2], p = P[d] - P[a], q = P[d + 1] - P[a + 1], r = P[d + 2] - P[a + 2], X = y * r - z * q, Y = z * p - x * r, Z = x * q - y * p;
    for (const k of [a, c, d]) { N[k] += X; N[k + 1] += Y; N[k + 2] += Z; }
  }
  const kind = i => MADE[D.getUint8(4 + i * 7 + 6)], pane = [];
  for (let i = 0; i < n; i++) {
    const what = kind(i), lid = what === 'canopy' || what === 'frame', x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; let c = C[what];
    if (what === 'skin') { const under = N[i * 3 + 1] / l < -0.32 ? 1.22 : 1; c = c.map(q => q * under); if (x > nose && y > up - 0.6) c = [0.10, 0.105, 0.11]; else if (FIN[id] && y > up + 1.05 && x < J.long[1] * 0.45 && Math.abs(N[i * 3 + 1]) < 0.6 * l) c = FIN[id]; }                           // paler below, a dark nose
    K.bone = row + (lid ? 1 : 0); K.raw([x - (lid ? hu : 0), y - (lid ? hy : 0), z], [N[i * 3] / l, N[i * 3 + 1] / l, N[i * 3 + 2] / l], c, S[what] ?? 0); K.mark();
  }
  for (let i = 0; i < m * 3; i += 3) (kind(I[i]) === 'canopy' ? pane : B.idx).push(first + I[i], first + I[i + 1], first + I[i + 2]);
  // pins with ribbons on the legs, chocks, a cover on the probe: on a row of their own, since the one that taxies has none
  K.bone = row + 2; const ribbon = (u, y, v, l = 0.55) => K.face([u, y, v + 1], [[u, y, v], [u + 0.07, y, v], [u + 0.09, y - l, v + 0.02], [u + 0.02, y - l, v + 0.02]], [0.62, 0.03, 0.02], -3.05);
  const legs = J.legs, front = Math.max(...legs.map(g => g[0])), at = side => { const g = legs.filter(g => (side ? g[0] < front - 1 && g[1] * side > 0 : g[0] > front - 1)), us = g.map(q => q[0]); return [Math.min(...us), Math.max(...us), g.reduce((s, q) => s + q[1], 0) / g.length]; };
  for (const side of [0, -1, 1]) { const [u0, u1, z] = at(side), r = Math.min(0.58, 0.26 + 0.17 * up); ribbon(u1 - 0.3, up * 0.82, z + (side || 1) * 0.12, 0.5); for (const [u, s] of [[u0 - r, -1], [u1 + r, 1]]) K.hull([[u - 0.1, 0], [u + 0.1, 0], [u - s * 0.05, 0.15]], 0.2, 0.02, [0.42, 0.29, 0.03], 0, z); }
  if (id === 'sf26') { K.log([9.0, up - 0.1, 0], [8.2, up - 0.1, 0], 0.05, 6, [0.62, 0.03, 0.02]); ribbon(8.6, up - 0.12, 0, 0.7); } else ribbon(nose, up * 0.95, 0.3, 0.7);
  return { B, hu, hy, pane };
}

// ---- the whole of it. `field`: layoutBase()'s. Gives { jobs, life, jets, T, step }: jobs to be done one a frame, then the lists of numbers.
export function makeCrew() {
  const T = new Float32Array(ROWS * 12), B = builder(), K = kit(B, { at: (u, v) => ({ x: u, z: v }), heading: 0, height: 0 }), jobs = [], O = {}; K.at();
  const people = [], rides = [], shadows = []; let next = 0;
  const cast = (hu, hv, h, k = 1) => { const s = { u: 0, v: 0, h: 0, hu, hv, tall: h, k }; shadows.push(s); return s; };
  // (one that drives has somebody in it, and each of its wheels a row of its own: `rolls` is [where they are, how big])
  const putRide = (what, inside, paint, no, drives) => {
    const row = next++, rolls = drives && ROLLS[what], roll = rolls ? next : 0; if (rolls) next += rolls[0].length;
    jobs.push(() => { K.inside = inside ? 0.16 : 1; K.bone = row; RIDES[what](K, { col: PAINTS[paint], no, manned: drives, roll }); K.inside = 1; }); const [l, w, h] = SIZE[what]; return { row, rolls, steer: 0, s: cast(l, w, h, inside ? 0.8 : 1), l };
  };
  for (const [what, u, v, a, inside, paint, no] of STANDING) { const r = putRide(what, inside, paint, no); stand(T, r.row, u, 0, v, a); Object.assign(r.s, { u, v, h: a }); }
  DRIVING.forEach(([what, speed, from, corners]) => { if (corners) rides.push({ ...putRide(what, 0, what === 'pickup' ? 'WHITE' : 0, { pickup: '4', bowser: '32', bus: '20' }[what], true), speed, from, path: pathOf(corners, 9) }); });
  // each man is made two or three times over (base-crew-folk.js): `kinds` says where each make of him begins and ends in the list; see pick()
  const putPerson = (trade, pose, k, inside, close) => {
    const row = next, kinds = []; next += JOINTS;
    for (let fine = close ? 2 : 1; fine >= 0; fine--) jobs.push(() => { K.inside = inside ? 0.16 : 1; K.bone = row; const from = B.idx.length; folk(K, trade, { fine, k, pose, wands: pose === 'wands' || pose === 'signal', hands: HANDS[pose] }); kinds[fine] = [from, B.idx.length]; if (!fine) kinds.far = tidyUp(B, from, { rough: [0.1, 0.2], whole: true })[0]; K.bone = row; K.inside = 1; });
    return { row, kinds, kind: 1, d: 0, seen: 0, s: cast(0.2, 0.24, 1.75, inside ? 0.7 : 0.9) };
  };
  let folkFrom = false, folkEnd = 0; jobs.push(() => { folkFrom = true; });      // (vehicles come first in the list, people after)
  PEOPLE.forEach(([trade, u, v, a, pose, k, inside], i) => { const p = { ...putPerson(trade, pose, k, inside, NEAR_LENS.has(i)), u, v, a, pose, k, look: 0, tw: 0, th: 0, inside }; Object.assign(p.s, { u, v, h: a }); people.push(p); });
  WALKING.forEach(([trade, speed, from, corners], i) => people.push({ ...putPerson(trade, 'walk', 30 + i), speed, from, path: pathOf(corners, 1.5), pose: 'walk', k: 30 + i, look: 0, tw: 0, th: 0 }));
  jobs.push(() => { folkEnd = B.idx.length; });
  // the leaves of the sliding door: a steel frame, ribs, a pane, a yellow foot; and the lamp over the way in that flashes while they move (else it is sunk in the beam)
  const leaves = DOOR.leaves.map(() => { const r = next++; jobs.push(() => { K.bone = r; const C = [0.31, 0.345, 0.335]; K.box(0, 0, 0.12, 11.5, 6.1, 0.22, C); for (let k = 0; k <= 13; k++) K.box(-2.86 + k * 0.44, 0.13, 1.3, 11.45, 0.17, 0.05, [0.35, 0.385, 0.375]); K.box(0, 0.17, 0.12, 1.25, 6.1, 0.05, YELLOW).box(0, 0.19, 7.4, 8.7, 4.6, 0.06, GLASS, PANE); for (const x of [-2.95, 2.95]) K.box(x, 0.18, 0.12, 11.5, 0.16, 0.08, STEEL); for (const y of [4.2, 9.6]) K.box(0, 0.18, y, y + 0.16, 6.1, 0.08, STEEL); }); return r; });
  const alarm = next++; jobs.push(() => { K.bone = alarm; for (const x of [-7, 7]) K.turn(x, 1.2, [[0.16, 0.7], [0.16, 0.95], [0.09, 1.04], [0, 1.05]], 8, [0.9, 0.45, 0.05], 4.2); });
  // the fuel hose: from the lorry over the concrete, up through the man's hands and into the aircraft's side (its corners are places on the field)
  const hose = next++; jobs.push(() => { K.bone = hose; const L = bent([[-185.4, 0.95, -117.9], [-186.3, 0.10, -118.1], [-188.2, 0.05, -119.3], [-190.2, 0.05, -118.7], [-191.7, 0.05, -119.9], [-192.75, 0.45, -120.42], [-193.42, 1.13, -120.36], [-194.72, 1.60, -120.44]], 3); pipe(K, L, L.map(() => 0.038), 6, BLACK); K.log(L.at(-1), [-195.28, 1.62, -120.52], 0.075, 9, STEEL); });
  // the lamps of the one that taxies: a beacon on its back, red and green at its tips, one on the nose leg, and the glow in its two pipes
  const lit = next++; jobs.push(() => { K.bone = lit; const dot = (x, y, z, r, c, a) => K.turn(x, z, [[0, y - r], [r, y], [0, y + r]], 6, c, a); dot(-1, 2.86, 0, 0.09, [0.8, 0.2, 0.05], 4.7); dot(-2.75, 1.79, -6.72, 0.06, [1, 0.05, 0.03], 1); dot(-2.75, 1.79, 6.72, 0.06, [0.03, 1, 0.25], 1); K.log([5.75, 1.05, 0], [5.85, 1.05, 0], 0.11, 8, BLACK, 0, [1, 0.95, 0.85]); K.log([5.86, 1.05, 0], [5.87, 1.05, 0], 0.095, 8, [1, 0.95, 0.85], 1); K.inside = 0.2; for (const z of [-0.99, 0.99]) K.log([-9.32, 1.91, z], [-9.25, 1.91, z], 0.40, 9, [0.9, 0.30, 0.08], 0.55); K.inside = 1; });
  // the radar on the tower's roof, turning; and its aerial's foot (the tower stands at 62, -178)
  const radar = next++; jobs.push(() => { K.bone = radar; K.block(0, 0, 0.2, 0.42, 0.5, 0.5, STEEL).bar([0, 0.4, -1.9], [0, 0.4, 1.9], 0.1, STEEL); for (let k = -8; k <= 8; k++) K.bar([0.32 - 0.3 * (1 - (k / 8) ** 2), 0.42, k * 0.235], [0.55 - 0.3 * (1 - (k / 8) ** 2), 1.25, k * 0.235], 0.035, [0.5, 0.12, 0.05]); for (const y of [0, 0.5, 1]) for (let k = -8; k < 8; k++) { const q = j => [0.32 + 0.23 * y - 0.3 * (1 - (j / 8) ** 2), 0.42 + 0.83 * y, j * 0.235]; K.bar(q(k), q(k + 1), 0.05, [0.5, 0.12, 0.05]); } K.bar([0, 0.42, 0], [0.95, 0.75, 0], 0.05, STEEL).block(0.98, 0, 0.66, 0.84, 0.14, 0.3, STEEL); });
  // a flock on the grass by the runway's sea end that goes up as an aircraft comes: a body and two wings each
  // (and a smaller one between the runway and the taxiway, that the take-off film rolls past; each goes round over ground where nobody flies)
  const FLOCKS = [{ u: -392, v: 62, n: 14, wide: 26, deep: 14, cu: -430, cv: 118, reach: 620, lift: 0 }, { u: 168, v: -41, n: 11, wide: 21, deep: 4.5, cu: 96, cv: -78, reach: 150, lift: 0 }];
  const birds = FLOCKS.flatMap((F, f) => Array.from({ length: F.n }, (_, i) => ({ row: next + (f ? FLOCKS[0].n * 3 : 0) + i * 3, F, u: F.u + F.wide * Math.sin(i * 2.4) + i, v: F.v + F.deep * Math.cos(i * 3.9), k: i * 1.31 + f * 0.7 }))); next += birds.length * 3; let before = 0;
  jobs.push(() => { const c = [0.30, 0.31, 0.32], w = [0.16, 0.165, 0.175]; for (const b of birds) { K.bone = b.row; K.tube([[0.02, 0.02, 0.02], [0.08, 0.17, 0.07], [0.15, 0.09, 0.05, 0.05], [0.22, 0.015, 0.015, 0.16]], 4, c); for (const s of [1, 2]) { const q = s === 1 ? -1 : 1; K.bone = b.row + s; K.face([0, -1, 0], [[0.1, 0, 0], [-0.1, 0, 0], [-0.09, 0, q * 0.25], [0.09, 0.0, q * 0.25]], w).face([0, -1, 0], [[0.09, 0, q * 0.25], [-0.09, 0, q * 0.25], [-0.12, 0, q * 0.52]], w); } } });
  const flock = (t, jet) => {
    const dt = clamp(t - before, 0, 0.1), P2 = jet && jet.y < 160; before = t;
    for (const F of FLOCKS) {                                // (once frightened they stay up a good while; and nothing turns about in the air)
      F.fear = P2 && Math.hypot(jet.u - F.u, jet.v - F.v) < F.reach ? 14 : Math.max(0, (F.fear ?? 0) - dt); F.rate = (F.rate ?? 0) + ((F.fear > 0 ? (F.reach < 200 ? 0.095 : 0.075) : -0.045) - (F.rate ?? 0)) * Math.min(1, dt * 1.6);
      F.lift = clamp(F.lift + F.rate * dt, 0, 1); if (F.lift === 0 || F.lift === 1) F.rate *= 0.9;
    }
    for (const b of birds) {
      // (they come up in a second or two of each other and fly as fast as birds do, 15 metres a second at most; each looks the way it goes)
      const up = smooth(0, 1, clamp(b.F.lift * 1.35 - 0.025 * (b.k % 7), 0, 1)), a = b.k + t * (0.21 + 0.012 * (b.k % 3)), r = (34 + 9 * Math.sin(b.k * 5 + t * 0.3)) * (b.F.reach < 200 ? 0.72 : 1), au = b.F.cu + Math.cos(a) * r * 1.5, av = b.F.cv + Math.sin(a) * r, ay = 26 + 6 * Math.sin(b.k * 3 + t * 0.5);
      const wing = smooth(0, 0.004, up), u = b.u + (au - b.u) * up, v = b.v + (av - b.v) * up, y = ay * up + 0.9 * wing, glide = 0.35 + 0.65 * smooth(-0.5, 0.2, Math.sin(t * 0.8 + b.k * 9)) * 1, flap = 0.10 * (1 - wing) + wing * (0.22 + 0.78 * Math.sin(t * 15 + b.k * 7) * (up < 0.5 ? 1 : glide));
      const du = u - (b.pu ?? u), dv = v - (b.pv ?? v), rest = b.k * 2 + 0.6 * Math.sin(t * 0.2 + b.k), go = dt > 0 && Math.hypot(du, dv) > 1.2 * dt ? Math.atan2(dv, du) : up > 0.02 ? b.h : rest; b.pu = u; b.pv = v; b.h ??= rest; b.h += clamp(((go - b.h) % TAU + TAU * 1.5) % TAU - Math.PI, -0.8, 0.8) * 5 * dt;
      const off = smooth(0, 0.03, up), peck = -0.25 * Math.max(0, Math.sin(t * 0.9 + b.k * 4)); stand(T, b.row, u, y, v, b.h, peck + (0.22 * (1 - up) + 0.04 - peck) * off, 0);
      const shut = 1.42 * (1 - wing); hang(T, b.row + 1, b.row, 0.05 * shut, 0.165, -0.05, -shut, 0, -flap); hang(T, b.row + 2, b.row, 0.05 * shut, 0.165, 0.05, shut, 0, flap);      // (on the ground its wings lie back along it)
    }
  };
  // parked aircraft: three rows each (the body, the canopy, the chocks and ribbons)
  const jets = {}, all = [...PARKED.map(p => ({ id: p[0], u: p[1], v: p[2], a: p[3], open: p[4], inside: p[5] })), { id: TAXIES, u: 0, v: TAXI.v, a: 0, open: 0, taxi: true }];
  const three = q => { q.row = next; next += 3; const [l, w, y, mid] = bulk(q.id); q.mid = mid; if (!q.inside) q.s = [cast(l * 0.75, 1.0, y + 0.7, 0.75), cast(l * 0.24, w * 0.69, y + 0.3, 0.5)]; };
  const many = jets.sf26 = { list: all.filter(q => q.id === 'sf26') }, one = jets.others = { list: all.filter(q => q.id !== 'sf26'), B: builder() }, panes = [];
  many.list.forEach(three); one.list.forEach(three);
  jobs.push(() => { const J = jetShape('sf26'); many.B = J.B; J.B.idx.push(...J.pane); for (const q of many.list) Object.assign(q, { hu: J.hu, hy: J.hy }); });      // (the clear glass last, over all that is seen through it)
  // (`rows`: where each drawing's rows begin, and whether it stands under a roof; those of the one mesh say that corner by corner)
  one.list.forEach((q, i) => jobs.push(() => { const from = one.B.pos.length / 3, J = jetShape(q.id, one.B, q.row); Object.assign(q, { hu: J.hu, hy: J.hy }); panes.push(...J.pane); if (q.inside) for (let k = from; k < one.B.dim.length; k++) one.B.dim[k] = 0.16; if (i === one.list.length - 1) one.B.idx.push(...panes); }));
  many.rows = many.list.flatMap(q => [q.row, q.inside ? 1 : 0]); one.rows = [0, 0];
  const lidOf = q => hang(T, q.row + 1, q.row, q.hu, q.hy, 0, 0, q.open ? 0.5 : 0, 0), jetAt = (q, u, y, v, a, roll = 0) => { stand(T, q.row, u, y, v, a, 0, roll); lidOf(q); if (!q.taxi) T.copyWithin((q.row + 2) * 12, q.row * 12, q.row * 12 + 12); if (q.s) { const m = q.mid - 0.4; Object.assign(q.s[0], { u: u + Math.cos(a) * m, v: v + Math.sin(a) * m, h: a }); Object.assign(q.s[1], { u: u + Math.cos(a) * (m - 1.8), v: v + Math.sin(a) * (m - 1.8), h: a }); } };
  jobs.push(() => { stand(T, hose, 0, 0, 0, 0); for (const J of Object.values(jets)) for (const q of J.list) if (!q.taxi) jetAt(q, q.u, 0, q.v, q.a); });
  if (next > ROWS) throw new Error('too many bones: ' + next);
  // (each piece put in order as it is made, but the people: a man is one bit, and there are two or three makes of him)
  const places = []; let from = 0; const placed = jobs.flatMap(job => [() => { from = B.idx.length; job(); }, () => { if (B.idx.length > from && (!folkFrom || folkEnd)) places.push(...tidyUp(B, from, { rough: [0.2, 0.45] })); }]);
  // one frame: `t` seconds, `jet` = { u, y, v, near } the player's aircraft in the field's metres
  let wasU = 0, wasT = 0, rolls = 0;                           // (how fast the player's aircraft goes along the runway, metres a second)
  // its wheels go round as far as it has driven, and the front ones point into the bend
  const spinWheels = (r, far, bend) => {
    if (!r.rolls) return; const [at, R1] = r.rolls, front = at[0][0], base = front - at[at.length - 1][0]; r.steer += clamp(Math.atan(base * bend) - r.steer, -0.012, 0.012);
    at.forEach(([x, z], i) => hang(T, r.row + 1 + i, r.row, x, R1, z, x === front ? r.steer : 0, -((far / R1) % TAU), 0));
  };
  const step = (t, jet) => {
    const pace = clamp(t - wasT, 0, 0.1);
    if (jet && t > wasT) { if (t - wasT < 0.5) rolls += (Math.abs(jet.u - wasU) / (t - wasT) - rolls) * 0.2; else rolls = 0; } if (jet) wasU = jet.u; wasT = t;
    for (const r of rides) { r.path.at(r.from + r.speed * t, O); stand(T, r.row, O.u, 0.012 * Math.sin(t * 7 + r.row), O.v, O.h, 0.004 * Math.sin(t * 5.3 + r.row), 0.006 * Math.sin(t * 4.1)); spinWheels(r, r.speed * t, O.bend ?? 0); r.s.u = O.u; r.s.v = O.v; r.s.h = O.h; }
    for (const J of Object.values(jets)) for (const q of J.list) if (q.taxi) { taxi(t, O); jetAt(q, O.u, 0.01 * Math.sin(t * 6) * O.speed, O.v, O.h, 0.004 * Math.sin(t * 3.7)); stand(T, lit, O.u, 0, O.v, O.h); }
    { const s = doorAt(t); DOOR.leaves.forEach(([a, b, rail], i) => stand(T, leaves[i], DOOR.u + a + (b - a) * s, 0, DOOR.v + 0.35 + rail * 0.42, 0)); stand(T, alarm, DOOR.u, s > 0.001 && s < 0.999 ? 11.5 : 11.05, DOOR.v, 0); }
    stand(T, radar, 63, 26.6, -178, t * 1.9); flock(t, jet);
    for (const p of people) {
      let u = p.u, v = p.v, a = p.a, far = 0; if (p.path) { far = p.from + p.speed * t; p.path.at(far, O); u = O.u; v = O.v; a = O.h; }
      if (p.pose === 'wave' || p.pose === 'thumb' || p.pose === 'wands') { const by = jet && (p.pose === 'wave' || rolls > 3) && jet.y < 140 && Math.hypot(jet.u - u, jet.v - v) < 210 ? 1 : 0; p.seen += clamp(by - p.seen, -0.02, 0.035); }
      POSES.rest(t, p.k); POSES[p.pose]?.(t, p.k, far, p.seen);
      // their heads go after an aircraft that comes by low and fast
      const du = jet ? jet.u - u : 1e4, dv = jet ? jet.v - v : 0, d = Math.hypot(du, dv), want = jet && !p.inside && d < 420 && jet.y < 260 && p.pose !== 'kneel' && p.pose !== 'reach' ? 1 : 0; p.look += clamp(want - p.look, -0.03, 0.03);
      place(T, p.row, u, v, a, p.look, Math.atan2(dv, du), Math.atan2(jet ? jet.y - 1.5 : 0, Math.max(d, 1)), p, pace); p.s.u = u; p.s.v = v; p.s.h = a;
    }
  };
  // which make of each man is drawn. `eye`: { u, y, v, zoom } the camera in the field's metres and how much nearer its lens brings things; true if any changed
  const rank = [...people]; let picked = false;
  const pick = eye => {
    let changed = !picked, fine = 0; picked = true;
    for (const p of people) p.d = eye ? Math.hypot(p.s.u - eye.u, eye.y - 1, p.s.v - eye.v) / eye.zoom : 60;
    rank.sort((a, b) => a.d - b.d);
    for (const p of rank) { const slack = p.kind === 2 ? 1.12 : 1, far = p.kind === 0 ? 0.92 : 1, k = p.kinds[2] && p.d < 24 * slack && fine < 3 ? 2 : p.d < 95 * far ? 1 : 0; if (k === 2) fine++; if (k !== p.kind) { p.kind = k; changed = true; } }
    return changed;
  };
  // what is drawn of them: the stretches of the list for what is in the picture (in-sight.js), each man as he was picked. `F`: the field's frame; `folk`: false where a man is smaller than a dot
  const wheres = () => { const first = places.findIndex(p => p.from >= folkEnd); return first < 0 ? places.length : first; };
  let after = -1;
  const show = (S, F, folk) => {
    if (after < 0) after = wheres(); S.start(); S.seeRows(T, F, 0, after);
    if (folk) { for (const p of people) { const u = p.s.u, v = p.s.v, d = seenAt(F.x + F.ax * u - F.az * v, F.y + 1, F.z + F.az * u + F.ax * v, 1.7); if (d < 0) continue; if (p.kind) S.add(...p.kinds[p.kind]); else S.put(p.kinds.far, d); } S.seeRows(T, F, after); }
    S.end();
  };
  return { jobs: placed, places, pick, show, people, life: B, jets, T, step, shadows, rows: next };
}
