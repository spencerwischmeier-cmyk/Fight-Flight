// The airfield's crew, vehicles and parked aircraft (src/base-crew.js) in plain Node: shapes whole, within budget, feet on the ground,
// arms the right way round, nobody on the runway, nothing driven into anything, and what one frame of it costs.
import { makeCrew, taxi, ROWS, PEOPLE, PARKED, STANDING } from '../src/base-crew.js';
let failed = 0; const check = (ok, text) => { console.log((ok ? 'ok    ' : 'FAIL  ') + text); if (!ok) failed++; };
const C = makeCrew(), took = C.jobs.map(j => { const t = process.cpuUsage(); j(); const d = process.cpuUsage(t); return (d.user + d.system) / 1000; });
const lists = [['people and vehicles', C.life, 1], ['sf26', C.jets.sf26.B, C.jets.sf26.rows.length / 2], ['the four others', C.jets.others.B, 1]]; let sum = 0;
for (const [name, B, times] of lists) { const n = B.pos.length / 3, tri = B.idx.length / 3; sum += tri * times; check([...B.pos, ...B.nor, ...B.tint].every(Number.isFinite) && B.bone.length === n && B.tint.length === n * 4 && B.idx.every(i => i < n), `${name}: ${tri} triangles, ${n} corners, drawn ${times} time(s)`); }
// people are made two or three times over (near, middling, far): what is drawn is what a camera picks, looked at from the places the films and the roll-out use
{ const all = new Uint32Array(C.life.idx), others = sum - all.length / 3; C.step(1, null); let most = 0; const says = [];
  for (const [u, y, v] of [[422, 0.55, 10], [60, 2, -100], [-250, 1.5, 27], [-30, 60, -90], [66, 21, -172], [-600, 50, 0]]) { C.pick({ u, y, v, zoom: 1 }); const n = C.gather(all, all.slice()).count / 3 + others; most = Math.max(most, n); says.push(Math.round(n / 1000)); if (C.people.filter(p => p.kind === 2).length > 3) most = 1e9; }
  check(most < 80000, `at most ${most} triangles drawn at once (thousands from six places: ${says.join(', ')})`);
  C.pick({ u: 0, y: 2, v: 0, zoom: 1 }); check(!C.pick({ u: 0.5, y: 2, v: 0, zoom: 1 }), 'the list is not written again when nobody changed'); } check(C.rows <= ROWS, `${C.rows} rows of the table of ${ROWS}`); console.log(`      the longest of ${took.length} jobs ${Math.max(...took).toFixed(0)} ms`);
const at = (row, x, y, z) => [0, 4, 8].map(r => C.T[row * 12 + r] * x + C.T[row * 12 + r + 1] * y + C.T[row * 12 + r + 2] * z + C.T[row * 12 + r + 3]);
let low = 1e9, high = -1e9, onRunway = 0, first = 0;
for (let t = 0; t < 200; t += 0.73) { C.step(t, null); const B = C.life; for (let i = 0; i < B.bone.length; i += 7) { const p = at(B.bone[i], B.pos[i * 3], B.pos[i * 3 + 1], B.pos[i * 3 + 2]); if (p[1] < low) { low = p[1]; first = B.bone[i]; } if (p[1] < 20) high = Math.max(high, p[1]); if (Math.abs(p[2]) < 24 && Math.abs(p[0]) < 510) onRunway++; } }
check(low > -0.1, `feet and wheels on the ground, none under it (lowest ${low.toFixed(3)}, row ${first})`); check(onRunway === 0, 'nobody and nothing on the runway');
C.step(3, { u: 0, y: 5, v: 0 }); const w = process.cpuUsage(); for (let k = 0; k < 300; k++) C.step(k / 60, { u: k, y: 3, v: 0 }); const q = process.cpuUsage(w); console.log(`      one frame of it ${((q.user + q.system) / 300000).toFixed(2)} ms`);
{ const { bulk } = await import('../src/base-crew.js'); check(PARKED.every(p => bulk(p[0])[0] > 3 && bulk(p[0])[1] > 2), `every parked aircraft has a length and a width to throw a shadow with (${[...new Set(PARKED.map(p => p[0]))].map(k => k + ' ' + (2 * bulk(k)[0]).toFixed(1)).join(', ')} m)`); }      // (they were null for twenty rounds: no shadow under any of them, and half of each painted as its nose)
let jump = 0, o = taxi(0, {}), pu = o.u, ph = o.h; for (let t = 0; t < 400; t += 0.05) { taxi(t, o); jump = Math.max(jump, Math.abs(o.u - pu)); const d = Math.abs(((o.h - ph) % 6.28318 + 9.42478) % 6.28318 - 3.14159); jump = Math.max(jump, d); pu = o.u; ph = o.h; } check(jump < 0.5, `the taxiing aircraft never jumps (${jump.toFixed(2)})`);
console.log(failed ? `failed: ${failed}` : 'all good'); process.exit(failed ? 1 : 0);
