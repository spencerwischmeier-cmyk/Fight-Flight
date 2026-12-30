// The longest frames there are, by TIME: the real game in Node (tools/wholepage.mjs) flown several times over in fresh programs from the same throw of the dice, and for every frame the least time any run took (what else
// the machine does falls away; what a first time costs, cold code and all, stays, as it does on his phone). The time the stand-in page itself takes over a shader is taken off. One more run under V8's profiler says what was in them.
//   echo -19 > /proc/self/autogroup; [GAME=<another copy>] [Q='&gov=8'] node tools/hitchtime.node.mjs [runs, 3] [flight,flight | all | missions] [top, 25]
// Flights: free, field (its landing), ship (take-off, landing), sky, seat (views, pause), replay, rivals, and any mission by its name (its first minute, then everything shot down so that its parts change).
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
const A = process.argv.slice(2), child = A.includes('child'), PROF = process.env.PROF === '1';
const { openPage, startGame, frame, asked, root } = await import('./wholepage.mjs');
const { MISSIONS } = await import(root + '/src/mission-data.js'), OWN = ['free', 'field', 'ship', 'sky', 'seat', 'replay', 'rivals'], word = A.find(a => /^[a-z]/.test(a) && a !== 'child') ?? 'free';
const names = word === 'all' ? [...OWN, ...MISSIONS.map(m => m.id)] : word === 'missions' ? MISSIONS.map(m => m.id) : word.split(','), N = A.filter(a => /^\d+$/.test(a)).map(Number), RUNS = N[0] ?? 3, TOP = N[1] ?? 25;
if (!child) {
  const all = [], OUT = `/tmp/hitchtime-${process.pid}.json`; let sum = 0;
  for (const name of names) {
    let best = null, said = null; const go = prof => { const o = spawnSync(process.execPath, ['--expose-gc', process.argv[1], name, 'child'], { encoding: 'utf8', maxBuffer: 1e9, env: { ...process.env, PROF: prof ? '1' : '', OUT } }); try { const j = JSON.parse(readFileSync(OUT, 'utf8')); rmSync(OUT); return j; } catch (e) { console.log(name, 'gave no answer', String(e).slice(0, 200), (o.stdout + o.stderr).slice(-600)); return null; } };
    for (let r = 0; r < RUNS; r++) { const j = go(false); if (!j) break; best ? j.ms.forEach((m, i) => { if (m < best[i]) best[i] = m; }) : best = j.ms; said = j.said; if (j.errors.length && !r) console.log(name, 'errors:', j.errors.slice(0, 2).join(' | ')); } if (!best) continue;
    const P = go(true), mid = best.slice().sort((a, b) => a - b), over = k => best.filter(m => m > k).length; sum += best.length;
    console.log(`${name}: ${best.length} frames, the middle one ${mid[mid.length >> 1].toFixed(1)} ms, one in a hundred over ${mid[Math.floor(mid.length * 0.99)].toFixed(1)}; ${over(8)} over 8, ${over(12)} over 12, ${over(16)} over 16, the longest ${mid.at(-1).toFixed(1)}`);
    best.forEach((m, i) => { if (m > 6) { let k = i, x = 0; for (let j = Math.max(0, i - 2); j <= i + 2; j++) if ((P?.ms[j] ?? 0) > x) { x = P.ms[j]; k = j; } all.push({ m, name, i, said: [...new Set(said.slice(Math.max(0, i - 2), i + 1).flat())].join(' ').slice(0, 90), what: P?.what[k] ?? '' }); } });
  }
  console.log(`\nthe longest of ${sum} frames:`); for (const f of all.sort((a, b) => b.m - a.m).slice(0, TOP)) console.log(`${f.m.toFixed(1).padStart(6)} ms  ${f.name} ${(f.i / 60).toFixed(2)} s  [${f.said}]  ${f.what}`);
  process.exit(0);
}
let seed = 7; Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const name = names[0], errors = []; console.warn = () => {}; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300));
const { doc } = openPage(`http://localhost/index.html?nosw=1${process.env.Q ?? ''}`, { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))), ...(name === 'ship' ? { 'sft-takeoff': '2' } : {}) });
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(700);
const F = [], wall = () => Number(process.hrtime.bigint() / 1000n); let cur = [], S = null; asked.log = kind => { if (kind === 'shader') cur.push('SHADER'); };
if (PROF) { const { Session } = await import('node:inspector/promises'); S = new Session(); S.connect(); await S.post('Profiler.enable'); await S.post('Profiler.setSamplingInterval', { interval: 200 }); }
const c = () => g().combat, foe = ship => c().enemies.find(e => e.alive && !!(e.ship || e.site) === ship), kill = (ship, how) => { const e = foe(ship); if (e) c()._hitEnemy(e, 99999, how); return !!e; };
// what is done in which frame
const DO = {}, at = (s, f, what = String(f).slice(6, 60)) => { DO[Math.round(s * 60)] = [f, what]; }; let secs = 45;
const fight = (from = 0) => { at(from + 3, () => c().fireMissile(), 'missile'); at(from + 4, () => c().flare(), 'flare'); at(from + 5, () => c().fireSpecial(), 'special'); at(from + 7, () => kill(false), 'kill'); at(from + 9, () => kill(false, 'gun'), 'kill by gun'); at(from + 10, () => c().spawnFriends?.(1, {}), 'friend'); at(from + 13, () => kill(true), 'ship sunk'); at(from + 15, () => { const f = c().friends.find(f => f.alive); if (f) c()._hitFriend(f, 999); }, 'friend lost'); at(from + 17, () => { c().player.invuln = 0; c()._hurt(40); }, 'hit'); at(from + 20, () => { c().player.invuln = 0; c()._hurt(40); }, 'hit again'); at(from + 23, () => { c().player.invuln = 0; c()._hurt(999); }, 'shot down'); at(from + 29, () => c().fireSpecial(), 'special'); };
let go = () => g().begin({ mode: 'free' });
if (name === 'free') { at(0.5, () => g().takeoff?.skip?.(), 'skip'); fight(1); }
else if (name === 'field') { secs = 60; at(2, () => g().takeoff?.skip?.(), 'skip'); at(4, () => { g().landing.offer({ why: 'free', at: 'land' }); g().landing.begin(); }, 'landing'); }
else if (name === 'ship') { secs = 75; at(20, () => { g().takeoff?.skip?.(); }, 'skip'); at(22, () => { g().landing.offer({ why: 'free', at: 'carrier' }); g().landing.begin(); }, 'landing on her'); }
else if (name === 'sky') { at(0.5, () => g().takeoff?.skip?.(), 'skip'); for (let i = 0; i < 7; i++) at(3 + i * 6, () => doc.getElementById('sky-next').click(), 'another sky'); }
else if (name === 'seat') { at(0.5, () => g().takeoff?.skip?.(), 'skip'); ['cockpit', 'nose', 'chase', 'cockpit', 'chase'].forEach((v, i) => at(3 + i * 3, () => { g().rig.mode = v; }, 'view ' + v)); at(20, () => g().setPaused(true), 'pause'); at(23, () => g().setPaused(false), 'back'); at(26, () => { g().rig.mode = 'cockpit'; }, 'view'); at(27, () => g().setPaused(true), 'pause'); at(28, () => g().setPaused(false), 'back'); secs = 32; }
else if (name === 'replay') { at(0.5, () => g().takeoff?.skip?.(), 'skip'); fight(1); at(34, () => g().end(), 'end'); at(36, () => g().replay?.play?.(), 'replay'); secs = 60; }
else if (name === 'rivals') { const { DUELS } = await import(root + '/src/duels.js').catch(() => ({})); go = () => {}; const R = (await import(root + '/src/mission-rivals.js')), L = Object.values(R).find(v => Array.isArray(v) && v[0]?.kind === 'duel') ?? DUELS ?? []; L.forEach((m, i) => { at(0.5 + i * 25, () => g().missions.start(m), 'rival ' + m.name); at(12 + i * 25, () => kill(false), 'kill'); at(18 + i * 25, () => kill(false), 'kill'); at(25.2 + i * 25, () => { g().missions.leave?.(); g().end(); }, 'end'); }); secs = 26 * L.length; if (!L.length) errors.push('no rivals found'); }
else { go = () => g().missions.start(name); secs = 100; at(3, () => c().fireMissile(), 'missile'); at(8, () => c().fireSpecial(), 'special'); for (let t = 55; t < 98; t += 1.5) at(t, () => { kill(false) || kill(true); }, 'kill'); }
if (S) await S.post('Profiler.start');
const step = async f => { cur = []; const own = asked.own, a = wall(), before = process.cpuUsage(); if (f) { cur.push('*' + f[1]); f[0](); } let ms = await frame(); const b = wall(), u = process.cpuUsage(before); ms = Math.min((u.user + u.system) / 1000, (b - a) / 1000) - (asked.own - own); F.push({ a, b, ms, say: cur }); };
await step([go, 'begin']); await run(600, () => !doc.body.classList.contains('holding')); const emit = c().onEvent; c().onEvent = function (...a) { cur.push(a[0]); return emit?.apply(this, a); };
for (let i = 0; i < secs * 60; i++) await step(DO[i]);
let what = null;
if (S) {
  const { profile: P } = await S.post('Profiler.stop'), up = new Map(), node = new Map(P.nodes.map(x => [x.id, x])), nm = x => `${x.callFrame.functionName || '(top)'} ${x.callFrame.url.split('/').pop().replace('.js', '')}:${x.callFrame.lineNumber + 1}`; for (const x of P.nodes) for (const k of x.children ?? []) up.set(k, x.id);
  let t = P.startTime, k = 0; const into = F.map(() => new Map()); P.samples.forEach((id, i) => { t += P.timeDeltas[i] ?? 0; while (k < F.length && F[k].b < t) k++; if (k >= F.length || F[k].a > t || F[k].ms < 4) return; const us = P.timeDeltas[i + 1] ?? 0, seen = new Set(); let first = true; for (let n = id; n; n = up.get(n)) { const w = nm(node.get(n)); if (seen.has(w)) continue; seen.add(w); const q = into[k].get(w) ?? [0, 0]; q[0] += us; if (first) q[1] += us; first = false; into[k].set(w, q); } });
  what = into.map(M => [...M].filter(([w]) => !/wholepage|hitchtime|^\((root|program|idle|anon)|^tick main|\(top\) :|glslcount/.test(w)).sort((a, b) => b[1][0] - a[1][0]).slice(0, 9).map(([w, [a, s]]) => `${w} ${(a / 1000).toFixed(1)}${s > 700 ? '*' : ''}`).join(', '));
}
writeFileSync(process.env.OUT, JSON.stringify({ ms: F.map(f => +Math.max(0, f.ms).toFixed(2)), said: F.map(f => f.say), what, errors: [...new Set(errors)] })); process.exit(0);
