// The Palisade's second crewman, as the pilot sees them on looking to the right (round 16): helmet, visor, mask and hose, shoulders in
// webbing, an arm on their own lever and a small hooded screen in front of them. From the shoulders down they sit behind the pilot's
// right-hand console. Drawn only with the cockpit (src/aircraft/cockpits.js asks the seat's row for `mate`); from outside the crew is K.crew's.
//   mate(t, KIND)     t: the cockpit's own `Pieces`; everything from the pilot's eye (x right, y up, z back)
const AT = [0.63, -0.03, 0.12], SUIT = [0.06, 0.066, 0.042], PALE = [0.33, 0.34, 0.32], DARK = [0.012, 0.012, 0.013], WEB = [0.13, 0.12, 0.085], TUB = [0.05, 0.055, 0.053];
const mul = (c, k) => c.map(v => v * k), TAU = Math.PI * 2;
export function mate(t, KIND) {
  const on = (x, y, z) => [AT[0] + x, AT[1] + y, AT[2] + z], was = t.k;
  // a ball from pole to pole (h0, h1: how much of it, 0 the top; a0, a1: how far round, 0 straight ahead)
  const ball = (c, r, k, col, R = 6, C = 10, h0 = 0.02, h1 = 0.98, a0 = 0, a1 = TAU) => { const loop = a1 - a0 > TAU - 1e-6; t.grid(Array.from({ length: R + 1 }, (_, i) => { const h = Math.PI * (h0 + (h1 - h0) * i / R); return Array.from({ length: loop ? C : C + 1 }, (_, j) => { const a = a0 + (a1 - a0) * j / C; return on(c[0] + r * k[0] * Math.sin(h) * Math.sin(a), c[1] + r * k[1] * Math.cos(h), c[2] - r * k[2] * Math.sin(h) * Math.cos(a)); }); }), col, { loop }); };
  // the helmet's shell, its cover over the visor's top with a track on it, the ear's bulge, a rolled rubber edge below, and the visor: a dark mirror
  t.k = KIND.paint; ball([0, 0, 0], 0.14, [1, 1.04, 1.1], (r, c) => mul(PALE, (r > 7 ? 0.5 : r > 5 ? 0.85 : 1) * (c === 9 ? 0.72 : 1)), 9, 18);
  ball([0, 0.003, -0.003], 0.151, [1, 1.01, 1.09], (r, c) => mul(PALE, r === 0 || r === 3 ? 0.55 : 1.06), 3, 14, 0.19, 0.4, -1.35, 1.35);
  ball([-0.118, -0.03, 0.02], 0.05, [0.7, 1.15, 1], (r, c) => mul(PALE, 0.7 + 0.1 * (c % 2)), 4, 9);
  t.k = KIND.glass; ball([0, 0, -0.003], 0.147, [1.005, 1, 1.1], (r, c) => mul(DARK, r > 2 ? 0.7 : 1.3), 4, 14, 0.38, 0.62, -1.2, 1.2);
  t.k = KIND.metal; t.grid([0.1, 0.18, 0.26, 0.34].map(h => [-0.008, 0.008].map(d => on(d, 0.156 * Math.cos(Math.PI * h), -0.169 * Math.sin(Math.PI * h)))), mul(TUB, 2));
  t.k = KIND.rubber; t.tube(Array.from({ length: 13 }, (_, i) => { const a = -2.4 + 4.8 * i / 12; return on(0.112 * Math.sin(a), -0.088 - 0.018 * Math.cos(a), -0.12 * Math.cos(a)); }), 0.011, 5, mul(DARK, 2));
  t.k = KIND.rubber; ball([0, -0.075, -0.115], 0.06, [0.95, 1.1, 1], mul(DARK, 1.6), 4, 8);
  t.tube([[0, -0.11, -0.165], [0.03, -0.2, -0.19], [0.09, -0.28, -0.15], [0.13, -0.38, -0.1]].map(p => on(...p)), 0.016, 6, r => mul(DARK, r % 2 ? 3 : 1.6));
  // chest and shoulders, the straps over them, the collar of the life vest
  t.k = KIND.cloth; ball([0, -0.36, 0.06], 1, [0.24, 0.24, 0.17], (r, c) => mul(SUIT, 0.8 + 0.35 * ((r + c) % 2)), 5, 12);
  for (const s of [1, -1]) ball([s * 0.215, -0.275, 0.07], 0.098, [1.05, 0.95, 1], mul(SUIT, 1.1), 4, 8);
  t.tube([[-0.13, -0.19, 0.03], [-0.08, -0.2, -0.075], [0, -0.22, -0.11], [0.08, -0.2, -0.075], [0.13, -0.19, 0.03]].map(p => on(...p)), [0.036, 0.03], 6, mul(WEB, 0.8));
  for (const s of [1, -1]) { const p = [[0.1, -0.125, 0.1], [0.115, -0.13, 0.02], [0.105, -0.2, -0.095], [0.075, -0.34, -0.125]].map(([x, y, z]) => [s * x, y, z]); t.grid(p.map(q => [-0.022, 0.022].map(d => on(q[0] + d, q[1], q[2]))), mul(WEB, 1.3)); }
  // the near arm, forward to a lever, and the glove on it
  t.tube([[-0.235, -0.29, 0.06], [-0.255, -0.42, -0.02], [-0.225, -0.45, -0.17], [-0.17, -0.4, -0.32]].map(p => on(...p)), i => [0.062, 0.055, 0.046, 0.038][i], 7, (r, c) => mul(SUIT, 0.75 + 0.4 * (c % 3 === 0)), [0, 1, 0.01], 3);
  ball([-0.165, -0.385, -0.36], 0.045, [0.8, 0.8, 1.2], [0.085, 0.09, 0.062], 4, 7);
  // the seat's head box and rails behind
  t.k = KIND.metal; const box = (x0, x1, y0, y1, z0, z1, c) => t.box(AT[0] + x0, AT[0] + x1, AT[1] + y0, AT[1] + y1, AT[2] + z0, AT[2] + z1, c, mul(c, 0.4));
  box(-0.12, 0.12, -0.12, 0.12, 0.17, 0.3, mul(TUB, 0.8)); box(-0.2, 0.2, -0.6, -0.1, 0.24, 0.34, mul(TUB, 0.55)); for (const s of [1, -1]) box(s * 0.165 - 0.02, s * 0.165 + 0.02, -0.55, 0.06, 0.3, 0.37, TUB);
  // a hooded screen of their own, tilted up at them
  t.k = KIND.coaming; box(-0.16, 0.16, -0.27, -0.255, -0.72, -0.52, mul(TUB, 0.4)); t.k = KIND.screen; box(-0.15, 0.15, -0.46, -0.27, -0.72, -0.6, mul(TUB, 0.35));
  t.k = KIND.lamp; for (let i = 0; i < 5; i++) { const y = -0.3 - i * 0.03, w = [0.1, 0.07, 0.12, 0.05, 0.09][i]; t.quad(on(-0.12, y - 0.007, -0.598), on(-0.12 + w, y - 0.007, -0.598), on(-0.12 + w, y, -0.598), on(-0.12, y, -0.598), [0.02, 0.12, 0.06]); }
  t.k = was;
}
