// The governor (src/governor.js) against made-up phones: a chip that needs so many ms at full looks, a screen with its
// own beat (a frame is only ever shown on one), stalls, heat and Low Power Mode.
import { Governor, Beat, Pacer, LADDER, SHARPER, rung } from '../src/governor.js';
let bad = 0;
const check = (what, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${more !== '' ? '  (' + more + ')' : ''}`); };
const store = () => { const m = new Map(); return { get: k => m.get(k), set: (k, v) => m.set(k, v), m }; };
// a small repeatable roll of the dice
const dice = (s = 5) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// fly `secs` seconds; need(step, t) is the chip's ms for a frame; beat the screen's ms. Gives what the player saw.
function fly(g, secs, need, beat = 1000 / 60, extra = () => 0) {
  const r = dice(); let t = 0, late = 0, n = 0, owe = 0, longest = 0, run = 0; const path = [[0, g.step]];
  while (t < secs * 1000) {
    const want = need(rung(g.step), t / 1000) * (0.96 + 0.08 * r()) + extra(t / 1000);
    owe = Math.max(0, owe);
    const ms = Math.max(1, Math.ceil((want - 0.3) / beat)) * beat;
    t += ms; n++;
    if (ms > g.pace * 1.4) { late++; run += ms; longest = Math.max(longest, run); } else run = 0;
    if (g.frame(ms)) path.push([+(t / 1000).toFixed(1), g.step]);
  }
  return { late: late / n, path, longest, step: g.step, fps: n / secs };
}
const chip = full => s => 2 + full * s.cost;

{ const g = new Governor(); const r = fly(g, 60, chip(9)); check('a fast phone climbs to full looks and stays', g.step <= 0 && r.late < 0.01, `step ${g.step}, late ${(r.late * 100).toFixed(1)}%, ${r.path.length - 1} changes`); }
{ const g = new Governor(); const r = fly(g, 120, chip(30)); const after = r.path.filter(p => p[0] > 40).length;
  check('a middling phone finds a step that holds 60', 2 + 30 * LADDER[g.step].cost < 16.7, `step ${g.step}, ${r.fps.toFixed(1)} fps`);
  check('...quickly: no more than 2 s of late frames at a stretch', r.longest < 2000, `${Math.round(r.longest)} ms`);
  check('...and does not see-saw: few late frames, few changes once settled', r.late < 0.03 && after <= 6, `late ${(r.late * 100).toFixed(1)}%, ${after} changes after 40 s`); }
{ const g = new Governor(); const r = fly(g, 60, chip(58)); check('a slow phone gets the cheap picture within 2 s', r.path.find(p => 2 + 58 * LADDER[p[1]].cost < 16.7)?.[0] < 2.5, JSON.stringify(r.path.slice(0, 5))); }
{ const g = new Governor(); const r = fly(g, 90, (s, t) => 2 + (t > 30 ? 34 : 14) * s.cost); const down = r.path.find(p => p[0] > 30); check('heat: when the chip slows in mid flight it gives way within a second', down && down[0] < 31.2, JSON.stringify(r.path)); }
{ const g = new Governor(); const r = fly(g, 60, chip(9), 1000 / 60, () => 0); const before = g.step; let changed = 0; for (let k = 0; k < 40; k++) { for (let i = 0; i < 50; i++) changed += g.frame(16.7) ? 1 : 0; changed += g.frame(180) ? 1 : 0; } check('a lone stall now and then changes nothing', changed === 0 && g.step === before && r, `${changed} changes`); }
{ const g = new Governor(); fly(g, 3, chip(9), 1000 / 30); const s0 = g.step; const r = fly(g, 30, chip(9), 1000 / 30); check('Low Power Mode (30 a second) unannounced: the looks come back once it is found out', g.pace > 30 && g.step <= 2, `step ${s0} after 3 s, ${g.step} after 33 s, pace ${g.pace.toFixed(1)}`); check('...within a few seconds', r.path.filter(p => p[0] > 12).every((p, i, a) => i === 0 || p[1] <= a[i - 1][1]), JSON.stringify(r.path));
  fly(g, 20, chip(9)); check('...and 60 is the aim again when it is turned off', g.pace < 20); }
{ const g = new Governor(); g.idleList([33.4, 33.3, 33.2, 33.4, 33.3, 33.3]); const r = fly(g, 30, chip(9), 1000 / 30); check('Low Power Mode known from the start: nothing is given up', r.path.every(p => p[1] <= 2) && g.step === 0, JSON.stringify(r.path)); }
{ const g = new Governor(); g.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); fly(g, 60, chip(150)); check('a phone too slow for 60 is not taken for one in Low Power Mode when the pace was measured', g.pace < 20 && g.step === 8, `step ${g.step}`); }
{ const g = new Governor(); const r = fly(g, 60, chip(8), 1000 / 120); check('a 120 a second screen: full looks at 60 or better', g.step <= 0 && r.fps >= 60, `${r.fps.toFixed(0)} fps`); }
{ const s = store(), g = new Governor(s); fly(g, 60, chip(30)); const kept = g.step, g2 = new Governor(s); check('where it settled is where the next flight begins', Math.abs(g2.step - kept) <= 1 && s.m.size === 1, `${kept} then ${g2.step}`); const r = fly(g2, 30, chip(30)); check('...with no slide at its start', r.longest < 700, `${Math.round(r.longest)} ms`); }
{ const g = new Governor({ mode: 'best' }); fly(g, 60, chip(90)); check('"Best looking" gives way only so far', g.step === 5, `step ${g.step}`); const h = new Governor({ mode: 'smooth' }); fly(h, 60, chip(5)); check('"Smoothest" never climbs above its own top step', h.step === 4, `step ${h.step}`); }
{ check('every step down is cheaper and no sharper than the one above', LADDER.every((s, i) => !i || (s.cost < LADDER[i - 1].cost && s.size <= LADDER[i - 1].size && s.steps <= LADDER[i - 1].steps))); }
// the sharper picture above the top (step -1)
{ const g = new Governor(); const r = fly(g, 120, chip(8)); check('a phone with room to spare is given the sharper picture, and keeps it', g.step === -1 && r.late < 0.003, `after ${r.path.find(p => p[1] === -1)?.[0]} s, late ${(r.late * 100).toFixed(2)}%`); }
{ const s = store(), g = new Governor(s), r = fly(g, 3000, chip(12.5)), tries = r.path.filter(p => p[1] === -1).map(p => p[0]);
  check('one that holds full looks and no more tries it three times in all, at least ten minutes apart', tries.length === 3 && tries[1] - tries[0] > 600 && g.step === 0, tries.join(' ')); check('...each try over in a moment', r.longest < 700 && r.late < 0.002, `${Math.round(r.longest)} ms at the longest`);
  const g2 = new Governor(s), r2 = fly(g2, 1500, chip(12.5)); check('...and the phone remembers it', r2.path.every(p => p[1] >= 0)); g2.forgive(); fly(g2, 60, chip(8)); check('until the player chooses the picture anew', g2.step === -1); }
{ const g = new Governor(); for (let i = 0; i < 9000; i++) g.frame(16.7, false); check('nor on the title screen, where it costs less than it will in the air', g.step === 0); }
// (round 22) A phone that grows hot in mid flight: from then on every second beat and no more, whatever is asked of it. Its pace was measured at 60 as the game began.
{ const s = store(), g = new Governor(s); g.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); fly(g, 60, chip(13)); const was = g.step, r = fly(g, 60, chip(13), 1000 / 30), t = r.path.findLast?.(() => true)?.[0];
  check('hot in mid flight, held to 30 by the phone: found out within four seconds, the picture given back', g.pace > 30 && g.step === was && t < 4, JSON.stringify(r.path)); check('...and no late frames after that', r.late < 0.07, `${(r.late * 100).toFixed(1)} %`);
  check('...nor is the coarse step kept for the next visit', +s.get('gov-auto') === was, s.get('gov-auto')); const c = fly(g, 10, chip(13)); check('...cool again: 60 at once', g.pace < 20 && c.late < 0.02 && g.hot == null, `step ${g.step}`); }
{ const g = new Governor(); g.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); fly(g, 60, chip(17)); const was = g.step, r = fly(g, 120, chip(22), 1000 / 30); check('...and while it is hot nothing finer than it had: more heat, and 60 could not be seen to be back', r.path.every(p => p[1] >= was) && g.step === was, `${was}, then ${g.step}`); const b = fly(g, 20, chip(17)); check('...so that it is', g.pace < 20, `step ${g.step}, ${b.fps.toFixed(0)} fps`); }
{ const g = new Governor(); g.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); fly(g, 60, chip(17)); const was = g.step; for (let i = 0; i < 48; i++) g.idle(33.3); check('...paused as it grows hot: known at once', g.pace > 30 && g.hot === was); const r = fly(g, 60, chip(17), 1000 / 30); check('...and nothing given up', r.path.length === 1, JSON.stringify(r.path)); }
{ let n = 0; for (let full = 10; full < 160; full += 2) for (const extra of [0, 4, 8]) { const g = new Governor(); g.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); fly(g, 40, (s, t) => extra + 2 + full * (1 + 0.3 * Math.sin(t * 0.4)) * s.cost); if (g.pace > 20) n++; } check('a phone that is only slow is never taken for a hot one', n === 0, `${n} of 225`); }
{ const g = new Governor(); g.idleList([33.4, 33.3, 33.2, 33.4, 33.3, 33.3]); fly(g, 120, chip(3), 1000 / 30); check('never in Low Power Mode', g.step === 0, `step ${g.step}`); }
{ const s = store(), g = new Governor(s); fly(g, 60, chip(8)); const r = fly(g, 60, chip(13)); check('it gives way when the phone warms', g.step === 0 && s.get('gov-auto') === '0', `late ${(r.late * 100).toFixed(1)}%, kept ${s.get('gov-auto')}`); }
{ const s = store(), g = new Governor(s); fly(g, 60, chip(8)); check('the next flight starts with it', new Governor(s).step === -1); const m = new Governor({ mode: 'smooth' }); fly(m, 200, chip(3)); check('"Smooth" never has it', m.step === 4); check('it is step 0 in everything but the size', SHARPER.size > 1 && SHARPER.steps === LADDER[0].steps && SHARPER.cost > 1); }
// (round 17: heat, and low over the land)
{ const g = new Governor(); let at = null; for (let i = 0; i < 60 * 60 * 30; i++) if (g.frame(16.7, true) && g.step === 0 && i > 60 * 60) { at ??= i / 3600; } check('the sharper picture is a treat: a quarter of an hour of it in one flight and no more, then as long a rest', at > 14 && at < 17 && g.step === 0, `back at step 0 after ${at?.toFixed(1)} minutes`); }
{ const g = new Governor(); for (let i = 0; i < 60 * 60 * 9.5; i++) g.frame(16.7, true); const was = g.step; g.frame(16.7, false); check('...and after eight minutes it goes at the next moment nobody flies', was === -1 && g.step === 0); for (let i = 0; i < 60 * 60 * 6; i++) g.frame(16.7, true); const early = g.step; for (let i = 0; i < 60 * 60 * 6; i++) g.frame(16.7, true); check('...and comes back once it has rested', early === 0 && g.step === -1); }
{ const go = low => { const g = new Governor(); g.step = 0; let i = 0; while (i < 400) { i++; g.frame(33.3, true, low); if (g.step >= 3) break; } return i * 33.3; }; const a = go(true), b = go(false); check('late low over the land, the smaller picture comes in one step', a < 1400 && a < b * 0.6, `${Math.round(a)} ms, ${Math.round(b)} elsewhere`); }
// (round 43) Whose fault are the late frames? A tablet whose processor is late, not its chip: the picture is not to be made coarse for nothing.
// own(t): ms of the script; full: ms of the chip at full looks; hz: the screen's beat
const both = (g, secs, own, full, hz = 60) => { const r = dice(); let t = 0, n = 0, late = 0, by = {}; while (t < secs * 1000) { const o = own(t / 1000, r), c = 2 + full * g.now.cost, beat = 1000 / hz, ms = Math.max(1, Math.ceil(Math.max(o + 1.5, c) / beat - 0.02)) * beat; t += ms; n++; if (ms > 23.4) late++; g.beat = beat; by[g.step] = (by[g.step] ?? 0) + ms; g.frame(ms, true, false, o); } return { fps: n / secs, late: late / n, by }; };
const slowOwn = (mid, much) => (t, r) => mid + 2.5 * (r() - 0.5) + (r() < much ? 8 + 6 * r() : 0);
{ const s = store(); s.set('gov-auto', '8'); const g = new Governor(s); g.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); const r = both(g, 90, slowOwn(11.5, 0.19), 9); check('the script is late in a fifth of the frames, the chip is not: from the coarsest picture it finds its way back up', g.step <= 3, `step ${g.step}, ${r.fps.toFixed(1)} a second, ${JSON.stringify(Object.fromEntries(Object.entries(r.by).map(([k, v]) => [k, Math.round(v / 1000)])))} s`); }
{ const g = new Governor(); g.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); const r = both(g, 90, slowOwn(11.5, 0.19), 9), coarse = Object.entries(r.by).filter(([k]) => +k >= 5).reduce((a, [, v]) => a + v, 0); check('...and begun at step 2 it does not stay down', g.step <= 4 && coarse < 45000, `step ${g.step}, ${Math.round(coarse / 1000)} s coarse of 90`); }
{ const s = store(); s.set('gov-auto', '8'); const g = new Governor(s); g.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); const r = both(g, 120, slowOwn(11.5, 0.19), 26), ok = 2 + 26 * LADDER[Math.max(0, g.step)].cost; check('a late script AND a weak chip: it stops where the chip begins to be late', g.step >= 3 && r.fps > 42, `step ${g.step}, chip ${ok.toFixed(1)} ms, ${r.fps.toFixed(1)} a second`); const q = new Governor(); q.range = { top: 8, low: 8, start: 8 }; q.step = 8; const r8 = both(q, 120, slowOwn(11.5, 0.19), 26); check('...and is hardly slower for it than the coarsest', r.fps > r8.fps * 0.94, `${r.fps.toFixed(1)} beside ${r8.fps.toFixed(1)}`); }
{ let worst = 0, at = ''; for (const full of [14, 20, 30, 45, 60, 90]) { const g = new Governor(), h = new Governor(); for (const x of [g, h]) x.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); const a = both(g, 90, slowOwn(4, 0.01), full), k = Math.min(8, LADDER.findIndex(s => 2 + full * s.cost < 16.4) < 0 ? 8 : LADDER.findIndex(s => 2 + full * s.cost < 16.4)); if (g.step < k - 1 && g.step >= 0) { worst++; at += ` ${full}: ${g.step} for ${k}`; } } check('a quick script and a weak chip: as ever', worst === 0, at); }
{ const s = store(); s.set('gov-auto', '8'); const g = new Governor(s); g.idleList([11.1, 11.1, 11.2, 11.1, 11.1]); const r = both(g, 90, slowOwn(11.5, 0.1), 14, 90); check('a 90 a second screen: 22 ms is on time there, the picture is not worn down for it', g.step <= 4, `step ${g.step}, ${r.fps.toFixed(1)} a second`); }
{ const g = new Governor(); g.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); both(g, 90, slowOwn(11.5, 0.19), 9); const h = new Governor(); h.idleList([16.6, 16.7, 16.7, 16.6, 16.7]); both(h, 90, () => 3, 40);
  check('late by the script: the shadows and the small things go; late by the chip: not for that', g.lean === true && g.now.shadowEvery === 3 && g.now.spare === 3 && !h.lean, `${g.lean} at step ${g.step}, ${h.lean} at step ${h.step}`);
  both(g, 60, () => 3, 9); check('...and they come back once the script is quick again', !g.lean, `${g.ownMean.toFixed(1)} ms`); }
// (round 21: up high and low over the land each keep their step)
{ const s = store(), g = new Governor(s); g.step = 0; const go = (secs, low, full) => { let t = 0, late = 0, first = null; while (t < secs * 1000) { const ms = Math.max(1, Math.ceil((full * g.now.size ** 2 - 0.3) / (1000 / 60))) * (1000 / 60); t += ms; if (ms > 17) late++; g.frame(ms, true, low); if (g.step === 0) first ??= t; } return { late, first, step: g.step }; };
  const a = [go(10, false, 12), go(14, true, 22), go(12, false, 12), go(14, true, 22), go(9, false, 12), go(4, true, 22)]; check('the second time low over the land the smaller picture is there at once', a[1].late > 20 && a[3].step >= 3 && a[5].late <= 8, a.map(x => `step ${x.step}, ${x.late} late`).join('; '));
  check('and up again the full one is back in three seconds or so, not a step every five', a[2].first < 3500 && a[2].step <= 0 && a[4].first < 3500, `${a[2].first?.toFixed(0)} ms`); go(1, false, 12); check('a hop over a ridge changes nothing', g.isLow && g.step >= 3);
  { const k = new Governor(); k.step = -1; for (let j = 0; j < 4; j++) for (let i = 0; i < 600; i++) k.frame(16.7, true, j % 2 === 1); check('a phone that holds the sharper picture low down too keeps it', k.step === -1 && k.land === -1, `step ${k.step}`); }
  const n = new Governor(s); n.step = 0; for (let i = 0; i < 20; i++) n.frame(16.7, true, true); check('the next visit knows it from the first', n.step === n.land && n.land >= 3, `step ${n.step}`); }
{ const b = new Beat(), r = dice(); let real = 0, given = 0, worst = 0, t = 0, was = 0; for (let i = 1; i < 6000; i++) { const at = Math.round(i * 1000 / 60 + (r() - 0.5)); const ms = at - was; was = at; real += ms; const d = b.smooth(ms); given += d; if (i > 50) worst = Math.max(worst, Math.abs(d - 1000 / 60)); t = Math.max(t, Math.abs(real - given)); } check('the clock: whole-millisecond times come out even', worst < 0.3, `${worst.toFixed(2)} ms off at most`); check('...and never leave the real time', t < 6, `${t.toFixed(1)} ms`); }
{ const b = new Beat(); let g = 0; for (const ms of [16, 17, 33, 34, 50, 17, 16, 210]) g += b.smooth(ms); check('late frames still count for their full length', Math.abs(g - 393) < 6, g.toFixed(1)); }
{ check('the small things go first: some at step 1, more at 2, all this side of a smaller picture by step 2, and never back', LADDER[0].spare === 0 && LADDER[1].spare === 1 && LADDER[2].spare === 2 && LADDER[2].size === 1 && LADDER.every((s, i) => !i || s.spare >= LADDER[i - 1].spare)); }
// the screen's beats, `ms` apart, with the browser's rounding: which are drawn on?
const beats = (ms, n, late = () => false) => { const p = new Pacer(), r = dice(), at = []; let t = 0; for (let i = 1; i < n; i++) { t = i * ms; if (late(i)) continue; if (p.due(t + (r() - 0.5) * 0.8)) at.push(i); } return at.slice(at.findIndex(i => i > 80)); };
const gaps = at => at.slice(1).map((x, i) => x - at[i]);
{ const g = gaps(beats(1000 / 120, 1200)); check('a 120 a second screen is drawn on every second beat, never one, never three', g.every(x => x === 2), `${g.length} pictures`); }
{ const g = gaps(beats(1000 / 60, 600)); check('a 60 one on every beat', g.every(x => x === 1)); }
{ const g = gaps(beats(1000 / 90, 600)); check('a 90 one on every beat (every second would be 45)', g.every(x => x === 1)); }
{ const g = gaps(beats(1000 / 30, 300)); check('Low Power Mode on every beat', g.every(x => x === 1)); }
{ const p = new Pacer(); let t = 0, n = 0, d = 0; for (let i = 0; i < 900; i++) { t += i % 2 ? 26.4 : 6.9; n++; if (p.due(t)) d++; } check('a 60 screen told of its frames unevenly is not taken for a fast one', d === n, `${d} of ${n}`); }
{ const at = beats(1000 / 60, 600, i => i % 9 === 0), g = gaps(at); check('late frames on a 60 screen are not made later still', g.filter(x => x > 2).length === 0 && g.filter(x => x === 1).length > 400); }
console.log(bad ? `${bad} checks FAILED` : 'all checks passed');
process.exit(bad ? 1 : 0);
