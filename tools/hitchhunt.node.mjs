// Which frames of a flight are felt? The real game in Node (tools/wholepage.mjs): free flight and any missions, with everything that can happen for the first time made to happen (missiles, both kinds of special weapon, flares, guns,
// kills, a kill camera, friends, his own aircraft lost, a change of sky, lightning), under V8's profiler. For each flight: the frames that took far more of the processor than those round them, what had just happened, where the time
// went; the frames that sent more than SEND kilobytes to the chip; how often memory was tidied.
//   [GAME=<another copy>] node --expose-gc tools/hitchhunt.node.mjs [seconds a flight, 40] [mission,mission | all | free] [top, 12]
import { Session } from 'node:inspector/promises';
import { openPage, startGame, frame, asked, root } from './wholepage.mjs';
const N = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number), SECS = N[0] ?? 40, TOP = N[1] ?? 12, SEND = 300, ask = process.argv.slice(2).find(a => /[a-z]/.test(a)) ?? 'free';
const { MISSIONS } = await import(root + '/src/mission-data.js'); console.warn = () => {}; const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300));
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
const F = []; let cur = null; 
// (whose numbers were those? looked for in the scene by the list itself)
const owner = d => { let who = ''; const see = o => { if (who || !o.geometry) return; const A = o.geometry.attributes; for (const k in A) if ((A[k].data ?? A[k]).array === d) who = `${o.name || o.parent?.name || o.type}.${k}`; if (o.geometry.index?.array === d) who = `${o.name || o.parent?.name || o.type}.index`; if (o.instanceMatrix?.array === d) who = `${o.name || o.type}.instanceMatrix`; }; globalThis.__game.jet.scene.traverse(see); return who; };
asked.log = (kind, what, n = 0, d = null) => { if (!cur) return; if (kind === 'shader') cur.say.push('SHADER ' + what); else { cur.sent += n; if (n > 4e4) cur.big.push(`${kind} ${what} ${kind === 'picture' ? '' : owner(d)} ${(n / 1024).toFixed(0)}K`); } };
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(700);
const S = new Session(); S.connect(); await S.post('Profiler.enable'); await S.post('Profiler.setSamplingInterval', { interval: 200 });
const now = () => Number(process.hrtime.bigint() / 1000n), nm = x => `${x.callFrame.functionName || '(top)'} ${x.callFrame.url.split('/').pop()}:${x.callFrame.lineNumber + 1}`;
const { PerformanceObserver } = await import('node:perf_hooks'); let gc = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 2) gc++; }).observe({ entryTypes: ['gc'] });
const flight = async (name, go) => {
  F.length = 0; globalThis.gc?.(); go(); await run(600, () => !doc.body.classList.contains('holding')); const c = g().combat, emit = c.onEvent; c.onEvent = function (...a) { cur?.say.push(a[0]); return emit?.apply(this, a); };
  const do_ = { 200: () => c.fireMissile(), 260: () => c.flare(), 330: () => c.fireSpecial(), 420: () => { const e = c.enemies.find(e => e.alive && !e.ship && !e.site); if (e) c._hitEnemy(e, 9999); }, 520: () => { const e = c.enemies.find(e => e.alive && !e.ship && !e.site); if (e) c._hitEnemy(e, 9999, 'gun'); },
    600: () => c.spawnFriends?.(1, {}), 700: () => { g().rig.mode = 'cockpit'; }, 850: () => { g().rig.mode = 'chase'; }, 900: () => { const e = c.enemies.find(e => e.alive && (e.ship || e.site)); if (e) c._hitEnemy(e, 99999); }, 1000: () => { const f = c.friends.find(f => f.alive); if (f) c._hitFriend(f, 999); }, 1150: () => c._hurt(999), 1500: () => c.fireSpecial(), 1600: () => c.fireMissile() };
  await S.post('Profiler.start'); gc = 0;
  for (let i = 0; i < SECS * 60; i++) { cur = { i, sent: 0, big: [], say: [] }; if (do_[i]) { cur.say.push('do' + i); do_[i](); } else if (i > 1700 && i % 90 === 0) c.fireMissile(); if (i > 1300) c.player.damage = 0; cur.a = now(); cur.ms = await frame(); cur.b = now(); F.push(cur); } cur = null;
  const { profile: P } = await S.post('Profiler.stop'), up = new Map(), at = new Map(P.nodes.map(x => [x.id, x])); for (const x of P.nodes) for (const k of x.children ?? []) up.set(k, x.id); c.onEvent = emit;
  let t = P.startTime, k = 0; for (const f of F) f.in = new Map(); P.samples.forEach((id, i) => { t += P.timeDeltas[i] ?? 0; while (k < F.length && F[k].b < t) k++; if (k >= F.length || F[k].a > t) return; const us = P.timeDeltas[i + 1] ?? 0, seen = new Set(); let first = true; for (let n = id; n; n = up.get(n)) { const w = nm(at.get(n)); if (seen.has(w)) continue; seen.add(w); const q = F[k].in.get(w) ?? [0, 0]; q[0] += us; if (first) q[1] += us; first = false; F[k].in.set(w, q); } });
  const near = i => { const a = F.slice(Math.max(0, i - 15), i + 16).map(f => f.ms).sort((x, y) => x - y); return a[a.length >> 1]; };
  const mid = F.map(f => f.ms).sort((a, b) => a - b)[F.length >> 1], heavy = F.filter((f, i) => { f.over = f.ms - near(i); return f.ms > 2 * near(i) && f.over > 2; }).sort((a, b) => b.over - a.over);
  console.log(`\n== ${name}: a frame ${mid.toFixed(1)} ms; ${heavy.length} of ${F.length} over twice their neighbours; ${gc} long tidyings of memory; ${F.filter(f => f.sent > SEND * 1024).length} frames sent over ${SEND} KB`);
  for (const f of heavy.slice(0, TOP)) { const said = [...new Set(F.slice(Math.max(0, f.i - 3), f.i + 1).flatMap(q => q.say))].join(' ').slice(0, 100), in_ = [...f.in].filter(([w]) => !/^(frame wholepage|tick main|\(top\)|\(anon|flight |emit game|\(program|\(garbage)/.test(w) || /garbage/.test(w)).sort((a, b) => b[1][0] - a[1][0]).slice(0, 9).map(([w, [a, s]]) => `${w} ${(a / 1000).toFixed(1)}${s > 500 ? '*' : ''}`).join(', ');
    console.log(`  ${(f.i / 60).toFixed(2).padStart(6)} s  ${f.ms.toFixed(1).padStart(5)} ms (+${f.over.toFixed(1)})  [${said}]  ${in_}`); }
  for (const f of F.filter(f => f.sent > SEND * 1024).sort((a, b) => b.sent - a.sent).slice(0, 6)) console.log(`  ${(f.i / 60).toFixed(2).padStart(6)} s  sent ${(f.sent / 1024).toFixed(0)} KB: ${f.big.join(', ').slice(0, 460)}  [${[...new Set(f.say)].join(' ').slice(0, 80)}]`);
  g().missions.leave?.(); g().end(); await run(120);
};
if (ask === 'free' || ask === 'all') await flight('free flight', () => { g().begin({ mode: 'free' }); });
for (const m of MISSIONS) if (ask === 'all' || ask.split(',').includes(m.id)) await flight(m.id, () => g().missions.start(m.id));
if (errors.length) console.log('errors:', [...new Set(errors)].slice(0, 4).join('\n')); process.exit(0);
