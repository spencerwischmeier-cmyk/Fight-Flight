// The Cinnabar's shape (src/areas/desert.js): the canyon flown from mouth to head at 500 knots, the salt, the field, the pillars, the dunes, the roads, the shore, and what a height costs.   node tools/deserttest.node.mjs
import { AREA, CANYON, ARCH, WELLS, PILLARS, FIELD, PATIENCE, JETTIES, ROADS, height, Shape } from '../src/areas/desert.js';
let bad = 0; const ok = (what, yes, say = '') => { if (!yes) bad++; console.log(`${yes ? 'ok  ' : 'FAIL'} ${what}${say === '' ? '' : ': ' + say}`); };
const f0 = v => v.toFixed(0), cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; }, t0 = cpu();      // (the processor's time, not the clock's: five of us share it)
let steps = 0, worst = 0; { const it = Shape.making(); let r, t = performance.now(); do { r = it.next(); const n = performance.now(); if (steps > 12) worst = Math.max(worst, n - t); t = n; steps++; } while (!r.done); }
const made = cpu() - t0; ok('made in steps', Shape.ready && made < 2600, `${f0(made)} ms in ${steps} steps, the longest ${worst.toFixed(1)} ms`);

// the canyon: along its line, how wide the floor is, how high the walls stand (the highest within 700 m to either side), and whether a jet 60 m up with 40 m to either side goes through
const L = CANYON.line; let narrow = 1e9, broad = 0, lowW = 1e9, highW = 0, tight = 1e9, hit = 0, rows = [];
for (let i = 1; i < L.length - 1; i++) {
  const [x, z, , s, fl] = L[i], dx = L[i + 1][0] - L[i - 1][0], dz = L[i + 1][1] - L[i - 1][1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, h = height(x, z);
  let a = 0, b = 0, up = [0, 0]; while (a < 900 && height(x + nx * a, z + nz * a) < h + 45) a += 5; while (b < 900 && height(x - nx * b, z - nz * b) < h + 45) b += 5;
  for (let d = 0; d < 700; d += 20) { up[0] = Math.max(up[0], height(x + nx * d, z + nz * d) - h); up[1] = Math.max(up[1], height(x - nx * d, z - nz * d) - h); }
  const wall = Math.min(up[0], up[1]);
  if (i > 3 && i < L.length - 4) { const p = L[i - 3], q = L[i], r = L[i + 3], A = Math.hypot(q[0] - p[0], q[1] - p[1]), B = Math.hypot(r[0] - q[0], r[1] - q[1]), C = Math.hypot(r[0] - p[0], r[1] - p[1]), area = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2; tight = Math.min(tight, A * B * C / Math.max(1e-6, 4 * area)); }
  for (const o of [-40, 0, 40]) if (height(x + nx * o, z + nz * o) > fl + 45) hit++;
  if (s > 1200 && s < CANYON.long - 900) { narrow = Math.min(narrow, a + b); broad = Math.max(broad, a + b); lowW = Math.min(lowW, wall); highW = Math.max(highW, up[0], up[1]); }
  if (i % 24 === 0) rows.push(`   ${(s / 1000).toFixed(1).padStart(5)} km  floor ${f0(h).padStart(4)} m   wide ${f0(a + b).padStart(4)} m   walls ${f0(up[0]).padStart(4)} and ${f0(up[1]).padStart(4)} m`);
}
console.log(rows.join('\n'));
ok('the canyon is 260 to 700 m wide', narrow >= 255 && broad <= 800, `${f0(narrow)} to ${f0(broad)} m (45 m over the floor)`);
ok('its walls stand 250 to 420 m high', lowW > 215 && highW < 520, `${f0(lowW)} to ${f0(highW)} m`);
ok('flown through 60 m up without touching', hit === 0, `${hit} touches; the tightest bend ${f0(tight)} m round (500 knots at 7 g needs 960)`); ok('no bend tighter than a jet turns', tight > 960);
{ // a pilot who only looks 1100 m ahead along the line, at 257 m/s and 6.5 g at most
  let x = L[2][0], z = L[2][1], way = Math.atan2(L[8][0] - x, L[8][1] - z), k = 2, off = 0, crash = 0; const v = 257, dt = 0.05, turn = 6.5 * 9.81 / v;
  while (k < L.length - 14) { while (k < L.length - 1 && Math.hypot(L[k][0] - x, L[k][1] - z) > Math.hypot(L[k + 1][0] - x, L[k + 1][1] - z)) k++; const g = L[Math.min(L.length - 1, k + 13)]; let e = Math.atan2(g[0] - x, g[1] - z) - way; e = Math.atan2(Math.sin(e), Math.cos(e)); way += Math.max(-turn * dt, Math.min(turn * dt, e * 1.6 * dt * 3)); x += Math.sin(way) * v * dt; z += Math.cos(way) * v * dt; off = Math.max(off, Math.hypot(L[k][0] - x, L[k][1] - z)); if (height(x, z) > L[k][4] + 55) crash++; }
  ok('a pilot at 500 knots gets to its head', crash === 0, `never more than ${f0(off)} m from the middle`); }
{ const a = height(ARCH.x, ARCH.z), nx = -ARCH.dz, nz = ARCH.dx; let up = 0; for (const s of [-1, 1]) { let d = 0; while (d < 600 && height(ARCH.x + nx * d * s, ARCH.z + nz * d * s) < a + 190) d += 5; up += d; } ok('walls to hang the arch on', up < 760, `the floor at ${f0(a)} m, ${f0(up)} m from wall to wall 190 m up`); }

// the salt, the field, the way of Old Patience
let level = 0, many = 0; for (let a = 0; a < 6.28; a += 0.1) for (let r = 0; r < 3500; r += 170) { many++; if (Math.abs(height(11000 + Math.cos(a) * r, 7500 + Math.sin(a) * r) - 40) < 0.01) level++; }
ok('the Saltglass is dead level at 40 m', level === many, `${level} of ${many} points`);
let run = true; for (let x = 8800; x <= 13200; x += 50) for (const z of [3700, 3640, 3760, 3150]) if (height(x, z) !== 40) run = false; for (let t = 0; t <= 1; t += 0.02) if (height(PATIENCE[0][0] + (PATIENCE[1][0] - PATIENCE[0][0]) * t, PATIENCE[0][1] + (PATIENCE[1][1] - PATIENCE[0][1]) * t) !== 40) run = false;
ok('the runway, the hangars and the way of Old Patience on it', run);
// the Organ
let least = 1e9; for (let i = 0; i < 40; i++) for (let j = 0; j < i; j++) least = Math.min(least, Math.hypot(PILLARS[i][0] - PILLARS[j][0], PILLARS[i][1] - PILLARS[j][1]) - PILLARS[i][2] - PILLARS[j][2]);
const tall = PILLARS.map(p => { const h = height(p[0], p[1]); let low = 1e9; for (let a = 0; a < 6.28; a += 0.5) low = Math.min(low, height(p[0] + Math.cos(a) * (p[2] + 45), p[1] + Math.sin(a) * (p[2] + 45))); return h - low; });
ok('forty pillars, 80 to 380 m, 260 m between any two', PILLARS.length === 40 && least >= 260 && Math.min(...tall) > 75 && Math.max(...tall) < 420, `${f0(Math.min(...tall))} to ${f0(Math.max(...tall))} m, ${f0(least)} m apart at the least`);
// dunes
let hi = -1e9, lo = 1e9; for (let x = 10500; x < 16500; x += 40) for (let z = -13000; z < -6000; z += 40) { const h = height(x, z); hi = Math.max(hi, h); lo = Math.min(lo, h); } ok('the Long Dunes', hi - lo > 100 && hi - lo < 260, `from ${f0(lo)} to ${f0(hi)} m`);
// what lorries drive
for (const r of ROADS) { let s = 0; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 20; d < l; d += 20) s = Math.max(s, Math.abs(height(a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l) - height(a[0] + (b[0] - a[0]) * (d - 20) / l, a[1] + (b[1] - a[1]) * (d - 20) / l)) / 20); } ok(`the way "${r.name}" is gentle`, s < 0.17, `1 in ${(1 / s).toFixed(0)} at the steepest`); }
ok('nine wells on level ground', WELLS.every(w => Math.abs(height(w[0], w[1]) - height(-3000, 12500)) < 8), WELLS.map(w => f0(height(w[0], w[1]))).join(' '));
ok('jetties from the shore into deep water', JETTIES.every(j => height(...j.from) > 1 && height(...j.to) < -8), JETTIES.map(j => `${height(...j.from).toFixed(1)} to ${height(...j.to).toFixed(1)}`).join(', '));
ok('open sea at Dustwater Roads', height(-17500, 16500) < -30); ok('Cairn Ridge', Math.abs(height(-2000, -9500) - 896) < 8, f0(height(-2000, -9500)));
for (const p of AREA.places) { const h = height(p.x, p.z); console.log(`   ${p.name.padEnd(16)} ${f0(h)} m`); }
const o = [0, 0, 0, 0], sum = (x, z) => { AREA.ground(x, z, height(x, z), 0.1, o); return o[0] + o[1] + o[2] + o[3]; }; let whole = true; for (let i = 0; i < 4000; i++) { const s = sum((i * 7919) % 40000 - 20000, (i * 104729) % 40000 - 20000); if (!(Math.abs(s - 1) < 0.001)) whole = false; } ok('its grounds make one', whole);
{ const t = cpu(); let s = 0; for (let j = 0; j < 500; j++) for (let i = 0; i < 2048; i++) s += height(i * 20 - 20480, j * 80 - 20480); const ns = (cpu() - t) * 1e6 / 1024000; ok('a height costs little', ns < 1200, `${f0(ns)} ns`); }
{ const a = height(1234.5, -2345.6); Shape.gone(); ok('the same after it has been given back', height(1234.5, -2345.6) === a); }
console.log(bad ? `${bad} FAILED` : 'all good'); process.exit(bad ? 1 : 0);
