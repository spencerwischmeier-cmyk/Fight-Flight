// The rescue helicopter that keeps station on the Morrow's starboard side while aircraft fly (round 16): ours, grey over grey with an
// orange tail, a door open and a man's winch over it. It is part of the deck's one shape (src/carrier-deck-shape.js), so it costs no draw call
// of its own: its corners say so in aPlan (16, and which part: 0 the body, 1 the rotor, 2 the tail's), and FIT_VERT turns its blades and sways it.
export const HELI = { x: 205, y: 43, z: -74, mast: -0.35, high: 2.62, tail: [0.62, 1.95, 9.55] };          // where it hangs, metres of the ship's; its mast and its tail rotor in its own
export const HELI_AT = [HELI.x, HELI.y, HELI.z];          // (where it is now, the ship's metres: src/place-sound.js hears it there)
// Where it is against HELI, and how far its nose is down (w): up and down her side in two minutes and a half; while somebody lands it waits on her quarter
let along = 0, speed = 0;
export function heliAt(o, now, dt, landing) {
  const want = landing ? 215 : 100 + 130 * Math.sin(now * 0.042), v = Math.min(14, Math.max(-14, (want - along) * 0.25)), was = speed; speed += Math.min(2.2 * dt, Math.max(-2.2 * dt, v - speed)); along += speed * dt;
  o.set(4 * Math.sin(now * 0.17) + 0.5 * Math.sin(now * 0.61) - (landing ? 20 : 0) * Math.min(1, along / 215), 2.2 * Math.sin(now * 0.23 + 1) + 0.25 * Math.sin(now * 1.1), along, 0.03 - speed * 0.010 - (speed - was) / Math.max(dt, 0.004) * 0.02);
  HELI_AT[0] = HELI.x + o.x; HELI_AT[1] = HELI.y + o.y; HELI_AT[2] = HELI.z + o.z;
}
const GREY = [0.19, 0.205, 0.215], LOW = [0.27, 0.285, 0.29], DARK = [0.04, 0.043, 0.047], GLASS = [0.02, 0.026, 0.03], ORANGE = [0.55, 0.13, 0.015], WHITE = [0.5, 0.5, 0.48], BLACK = [0.012, 0.012, 0.013];

// a skin through rings: [z, half its breadth, half its height, how high its middle is, how square]
function loft(K, rows, n, paint) {
  const at = (r, t) => { const [z, w, h, y, e = 2.4] = rows[r], c = Math.cos(t), s = Math.sin(t), p = 2 / e; return [Math.sign(c) * Math.abs(c) ** p * w, y + Math.sign(s) * Math.abs(s) ** p * h, z]; };
  const sub = (a, b) => a.map((v, i) => v - b[i]); let last = null;
  rows.forEach((row, r) => {
    const ring = []; for (let i = 0; i <= n; i++) {
      const t = i / n * 6.2832 - 1.5708, a = at(r, t), u = sub(at(r, t + 0.12), at(r, t - 0.12)), v = sub(at(Math.min(r + 1, rows.length - 1), t), at(Math.max(r - 1, 0), t)), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1, [col, kind] = paint(a, r);
      ring.push(K.corner(a, m.map(x => x / l), col, kind));
    }
    if (last) for (let i = 0; i < n; i++) K.idx.push(last[i], last[i + 1], ring[i + 1], last[i], ring[i + 1], ring[i]); last = ring;
  });
}

export function helicopter(K) {
  K.at(HELI.x, HELI.z, 0, HELI.y); K.on = [16, 0];
  const body = [[-6.9, 0.05, 0.05, -0.35], [-6.7, 0.42, 0.34, -0.32], [-6.1, 0.80, 0.62, -0.18], [-5.2, 1.02, 0.95, 0.06, 2.8], [-4.2, 1.12, 1.14, 0.20, 3.2], [-2.9, 1.15, 1.20, 0.24, 3.6], [1.6, 1.15, 1.20, 0.24, 3.6], [2.9, 0.95, 0.98, 0.42, 3], [4.4, 0.52, 0.56, 0.78], [6.6, 0.32, 0.36, 0.98], [8.7, 0.20, 0.27, 1.12], [8.75, 0.02, 0.02, 1.12]];
  loft(K, body, 14, ([x, y, z]) => {
    const pane = z < -3.9 && z > -5.95 && y > 0.12 && y < 1.12; if (pane) return [GLASS, 2]; if (z > 6.4 && z < 8.2) return [ORANGE, 1]; return [y < -0.35 ? LOW : z < -6.2 ? DARK : GREY, 1];
  });
  // engines and gearbox over the cabin, their intakes and pipes, the mast
  for (const s of [-1, 1]) loft(K, [[-2.4, 0.30, 0.30, 1.62], [-1.9, 0.36, 0.36, 1.62], [0.8, 0.36, 0.38, 1.62], [2.0, 0.26, 0.28, 1.55]].map(r => r), 8, () => [GREY, 1]);
  K.box(0, 1.30, -0.2, 1.5, 0.75, 4.2, GREY, 1, 0.86); for (const s of [-1, 1]) K.box(s * 0.5, 1.5, -2.36, 0.42, 0.36, 0.1, BLACK).bar([s * 0.72, 1.72, 1.6], [s * 1.0, 1.78, 2.25], 0.17, DARK, 0, 7, 0.2, true, BLACK);
  K.bar([0, 1.9, HELI.mast], [0, HELI.high, HELI.mast], 0.14, DARK, 0, 6); K.turn(0, HELI.high, HELI.mast, [[0.1, -0.22], [0.38, -0.12], [0.36, 0.08], [0, 0.2]], DARK, 0, 8);
  // the cabin's open door, dark inside, a man in it; the winch; windows; wheels
  K.box(1.12, -0.62, -0.4, 0.10, 1.5, 1.7, BLACK).box(1.16, -0.60, 1.15, 0.06, 1.42, 1.5, LOW, 1).box(1.17, 0.02, 1.15, 0.06, 0.5, 0.8, GLASS, 2).box(1.14, -0.6, -0.25, 0.22, 0.62, 0.4, [0.05, 0.09, 0.03]).box(1.16, 0.02, -0.25, 0.2, 0.26, 0.24, WHITE); for (const z of [-2.2, 0.6]) K.box(-1.14, 0.1, z, 0.05, 0.6, 0.8, GLASS, 2);
  K.bar([0.9, 1.32, -0.9], [1.62, 1.34, -0.9], 0.07, DARK, 0, 5).box(1.62, 1.12, -0.9, 0.24, 0.3, 0.34, WHITE);
  for (const s of [-1, 1]) { K.bar([s * 0.95, -0.55, -3.1], [s * 1.45, -1.18, -3.0], 0.07, LOW, 1, 5); K.wheel(s * 1.45, -1.25, -3.0, 0.34, 0.2); K.box(s * 1.17, 0.30, 4.6, 0.02, 0.02, 0.02, GREY); }
  K.bar([0, 0.7, 7.3], [0, -0.05, 7.9], 0.06, LOW, 1, 5); K.wheel(0, -0.2, 7.95, 0.24, 0.14);
  // fin, tailplane
  K.face([[0.09, 1.2, 8.0], [0.09, 1.2, 9.2], [0.06, 2.6, 10.2], [0.06, 2.6, 9.6]], ORANGE, 1).face([[-0.09, 1.2, 9.2], [-0.09, 1.2, 8.0], [-0.06, 2.6, 9.6], [-0.06, 2.6, 10.2]], ORANGE, 1).face([[0.09, 1.2, 9.2], [-0.09, 1.2, 9.2], [-0.06, 2.6, 10.2], [0.06, 2.6, 10.2]], GREY, 1).face([[-0.09, 1.2, 8.0], [0.09, 1.2, 8.0], [0.06, 2.6, 9.6], [-0.06, 2.6, 9.6]], GREY, 1);
  K.box(0, 1.16, 8.9, 3.6, 0.07, 0.85, GREY, 1, 0.92);
  // four long blades, drooping a little toward their tips, and the small four at the tail
  K.on = [16, 1]; for (let b = 0; b < 4; b++) { const a = b * 1.5708 + 0.3, c = Math.cos(a), s = Math.sin(a), P = (r, w, y) => [c * r - s * w, y, HELI.mast + s * r + c * w], y = r => HELI.high + 0.05 + 0.32 * Math.sin(Math.min(1, r / 6.5) * 1.6); for (const [r0, r1] of [[0.5, 4], [4, 8.1]]) K.face([P(r0, 0.26, y(r0)), P(r1, 0.26, y(r1)), P(r1, -0.26, y(r1) + 0.05), P(r0, -0.26, y(r0) + 0.05)], r1 > 8 ? DARK : BLACK, 0); K.face([P(7.7, 0.262, y(7.9) + 0.012), P(8.1, 0.262, y(8.1) + 0.012), P(8.1, -0.262, y(8.1) + 0.062), P(7.7, -0.262, y(7.9) + 0.062)], [0.5, 0.36, 0.03], 0); }
  K.on = [16, 2]; { const [x, y, z] = HELI.tail; for (let b = 0; b < 4; b++) { const a = b * 1.5708, c = Math.cos(a), s = Math.sin(a), P = (r, w) => [x, y + c * r - s * w, z + s * r + c * w]; K.face([P(0.1, 0.11), P(1.45, 0.11), P(1.45, -0.11), P(0.1, -0.11)], DARK, 0); } }
  K.on = null; K.at();
}
