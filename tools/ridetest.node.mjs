// The airfield's vehicles and how everything alive there moves (src/base-ride-look.js, base-crew.js), in plain Node: node tools/ridetest.node.mjs
// Shapes and the shader's table agree (windows, lamps and wheels lie on the body), wheels roll as far as the vehicle drives, nobody spins about, no bird leaps.
globalThis.window ??= { matchMedia: () => ({ matches: false }), addEventListener() {} };
const { KINDS, RIDE_PARS } = await import('../src/base-ride-look.js'), { makeCrew, DRIVING, STANDING } = await import('../src/base-crew.js'), { ROLLS } = await import('../src/base-yard-rides.js');
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok   ' : 'FAIL ', what); };
for (const [name, k] of Object.entries(KINDS)) {
  const at = x => { const R = k.rows; let i = 0; while (i < R.length - 2 && R[i + 1][0] < x) i++; const f = (x - R[i][0]) / (R[i + 1][0] - R[i][0]); return R[i].map((a, j) => a + (R[i + 1][j] - a) * f); }, x0 = k.rows[0][0], x1 = k.rows.at(-1)[0];
  const wins = k.win.filter(w => w[0] < 9), fit = wins.every(([a, b]) => a > x0 && b < x1 && at(a)[3] >= k.head - 0.02 && at(b - (k.head - k.sill) * k.lean * (b === Math.max(...wins.map(w => w[1])) ? 1 : 0))[3] >= k.head - 0.12);
  check(k.rows.every((r, i) => !i || r[0] > k.rows[i - 1][0]) && k.rows.every(r => r[1] < r[2] && r[2] < r[3] && r[5] <= r[4]), `${name}: ${k.rows.length} cross-sections in order`);
  check(fit, `${name}: ${wins.length} side windows lie on the body`); check(k.wheels.filter(x => x > -9).every(x => x - k.r > x0 && x + k.r < x1), `${name}: its wheels stand under it`);
}
check(!/NaN|undefined/.test(RIDE_PARS), 'the shader has a number for everything');
const C = makeCrew(), T = C.T; C.jobs.forEach(j => j()); const born = 30, S = 60 * 45, was = new Float32Array(T.length), first = C.people[0].row; let spin = 0, leap = 0, fast = 0, who = ''; const vel = new Float64Array(C.rows).fill(-1), birds = [];
// an aircraft rolls down the runway and is gone; everybody looks after it, the birds go up
for (let k = 0; k < S; k++) {
  const s = k / 60; C.step(born + s, { u: 440 - Math.min(700, 4.5 * s * s), y: Math.max(0, (s - 8) * 12), v: 0 });
  if (k) {
    for (const p of C.people) for (const r of [p.row, p.row + 1]) { let d = 0; for (const i of [0, 2, 8, 10]) d = Math.max(d, Math.abs(T[r * 12 + i] - was[r * 12 + i])); if (d > spin) { spin = d; who = `${p.pose} at ${(born + s).toFixed(1)}`; } }
    for (let r = first; r < C.rows; r++) { const o = r * 12; if (C.people.some(p => r >= p.row && r < p.row + 10)) continue; const v = 60 * Math.hypot(T[o + 3] - was[o + 3], T[o + 7] - was[o + 7], T[o + 11] - was[o + 11]); if (v > 3) birds.push(r); if (T[o + 7] < 11 || T[o + 7] > 11.6) { if (vel[r] >= 0) leap = Math.max(leap, Math.abs(v - vel[r])); fast = Math.max(fast, v); vel[r] = v; } }
  }
  was.set(T);
}
check(spin < 0.12, `nobody turns body or head by more than ${spin.toFixed(3)} in one frame (${who})`); check(new Set(birds).size >= 30, `${new Set(birds).size} rows of birds go up`); check(fast < 32 && leap < 4, `a bird flies ${fast.toFixed(0)} m/s at most and never changes by more than ${leap.toFixed(1)} in a frame`);
// a wheel of the first that drives: how far it turned in a second on the straight against how far it went
{ const [what, speed] = DRIVING[0], r = ROLLS[what][1]; const row = STANDING.length + 1;      // (those that stand come first, a row each; then the one that drives, and its wheels)
  let turned = 0, went = 0, a0 = null, p0 = null; for (let k = 0; k <= 60; k++) { C.step(200 + k / 60, null); const o = row * 12, a = Math.atan2(T[o + 4], T[o + 5]), p = [T[o + 3], T[o + 11]]; if (a0 !== null) { let d = a - a0; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); turned += Math.abs(d); went += Math.hypot(p[0] - p0[0], p[1] - p0[1]); } a0 = a; p0 = p; }
  check(Math.abs(turned * r - went) < 0.25 * went && Math.abs(went - speed) < 0.25 * speed, `the ${what}'s wheel rolls ${(turned * r).toFixed(1)} m while it goes ${went.toFixed(1)}`); }
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
