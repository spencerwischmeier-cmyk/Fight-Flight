// Which frames of a flight are long, and what was going on in them? The real game in Node (tools/wholepage.mjs) under V8's own profiler: the frames that took far more of the processor than their
// neighbours, how far apart they lie (every sixty: something done once a second), and which functions they spent it in that an ordinary frame does not.
//   [GAME=<another copy>] node --expose-gc tools/heavyframes.node.mjs [seconds, 30] [mission]
import { Session } from 'node:inspector/promises';
import { openPage, startGame, frame, root } from './wholepage.mjs';
const SECS = +(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 30), ID = process.argv.slice(2).find(a => /-/.test(a));
const { MISSIONS } = await import(root + '/src/mission-data.js'); console.warn = () => {};
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(700);
if (ID) g().missions.start(ID); else g().begin({ mode: 'free' }); await run(900); globalThis.gc?.();      // (fifteen seconds first: the engine has compiled what it will)
const S = new Session(); S.connect(); await S.post('Profiler.enable'); await S.post('Profiler.setSamplingInterval', { interval: 150 }); await S.post('Profiler.start');
const now = () => Number(process.hrtime.bigint() / 1000n), F = []; for (let i = 0; i < SECS * 60; i++) { if (i % 90 === 0) g().combat.fireMissile?.(); g().combat.player.damage = 0; const a = now(), ms = await frame(); F.push([a, now(), ms]); }
const { profile: P } = await S.post('Profiler.stop'), at = new Map(P.nodes.map(x => [x.id, x])), up = new Map(); for (const x of P.nodes) for (const k of x.children ?? []) up.set(k, x.id);
const mid = F.map(f => f[2]).sort((a, b) => a - b)[F.length >> 1], heavy = new Set(F.map((f, i) => [f[2], i]).filter(([ms]) => ms > mid * 2.2).map(([, i]) => i)), nm = x => `${x.callFrame.functionName || '(top)'} ${x.callFrame.url.split('/').pop()}:${x.callFrame.lineNumber + 1}`;
let t = P.startTime, k = 0; const long = {}, rest = {}; P.samples.forEach((id, i) => { t += P.timeDeltas[i] ?? 0; while (k < F.length && F[k][1] < t) k++; if (k >= F.length || F[k][0] > t) return; const into = heavy.has(k) ? long : rest, us = P.timeDeltas[i + 1] ?? 0, seen = new Set(); for (let n = id; n; n = up.get(n)) { const f = nm(at.get(n)); if (!seen.has(f)) { seen.add(f); into[f] = (into[f] ?? 0) + us; } } });
const H = heavy.size, R = F.length - H; console.log(`a frame ${mid.toFixed(1)} ms, ${H} of ${F.length} took more than ${(mid * 2.2).toFixed(1)}: ${[...heavy].slice(0, 60).map(i => `${i}:${F[i][2].toFixed(0)}`).join(' ')}`);
const apart = {}; [...heavy].forEach((a, i, l) => { if (i) { const d = a - l[i - 1]; apart[d] = (apart[d] ?? 0) + 1; } }); console.log('frames apart: ' + Object.entries(apart).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([d, n]) => `${d} (${n})`).join(', '));
console.log('milliseconds of the clock more in a long frame than in an ordinary one:'); for (const [f, us] of Object.entries(long).map(([f, us]) => [f, us / H / 1000 - (rest[f] ?? 0) / R / 1000]).filter(([f]) => !/^\((root|program|idle)/.test(f)).sort((a, b) => b[1] - a[1]).slice(0, 45)) console.log(us.toFixed(2).padStart(8), f);
process.exit(0);
