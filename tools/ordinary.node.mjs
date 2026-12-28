// Where the script of an ordinary frame goes: the real game in Node (tools/wholepage.mjs) under V8's profiler, function by function (its own time, and with what it calls), the stand-in page's own work left out.
//   [GAME=<another copy>] node --expose-gc tools/ordinary.node.mjs [seconds, 30] [mission] [top, 40] [view]
import { Session } from 'node:inspector/promises';
import { openPage, startGame, frame, root } from './wholepage.mjs';
const N = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number), SECS = N[0] ?? 30, TOP = N[1] ?? 40, ID = process.argv.slice(2).find(a => /-/.test(a)), VIEW = process.argv.slice(2).find(a => /^(cockpit|nose|chase)$/.test(a));
const { MISSIONS } = await import(root + '/src/mission-data.js'); console.warn = () => {};
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(700);
if (ID) g().missions.start(ID); else g().begin({ mode: 'free' }); if (VIEW) g().rig.mode = VIEW; await run(1200); globalThis.gc?.();
const S = new Session(); S.connect(); await S.post('Profiler.enable'); await S.post('Profiler.setSamplingInterval', { interval: 100 }); await S.post('Profiler.start'); const n = SECS * 60, ms = [];
for (let i = 0; i < n; i++) { if (i % 180 === 0) g().combat.fireMissile?.(); g().combat.player.damage = 0; ms.push(await frame()); }
const { profile: P } = await S.post('Profiler.stop'), at = new Map(P.nodes.map(x => [x.id, x])), up = new Map(); for (const x of P.nodes) for (const k of x.children ?? []) up.set(k, x.id);
const nm = x => `${x.callFrame.functionName || '(top)'} ${x.callFrame.url.split('/').pop()}:${x.callFrame.lineNumber + 1}`, own = {}, all = {}; let page = 0, sum = 0;
P.samples.forEach((id, i) => { const us = P.timeDeltas[i + 1] ?? 0; let x = at.get(id), out = false; for (let q = id; q; q = up.get(q)) if (/wholepage|glslcount/.test(at.get(q).callFrame.url) && at.get(q).callFrame.functionName !== 'frame') { out = true; break; } if (/\(idle|\(program/.test(x.callFrame.functionName)) return; if (out) { page += us; return; } sum += us; own[nm(x)] = (own[nm(x)] ?? 0) + us; const seen = new Set(); for (let q = id; q; q = up.get(q)) { const w = nm(at.get(q)); if (!seen.has(w)) { seen.add(w); all[w] = (all[w] ?? 0) + us; } } });
const k = 1 / n; console.log(`${root}: ${(sum * k).toFixed(0)} us a frame of the game's own (and ${(page * k).toFixed(0)} of the stand-in page's); a frame ${ms.sort((a, b) => a - b)[n >> 1].toFixed(2)} ms in the middle`);
console.log('its own time:'); for (const [w, v] of Object.entries(own).sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log(`${(v * k).toFixed(1).padStart(7)} us  ${w}`);
console.log('with what it calls:'); for (const [w, v] of Object.entries(all).filter(([w]) => !/three\.|wholepage|\(root|task_queues|timers/.test(w)).sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log(`${(v * k).toFixed(1).padStart(7)} us  ${w}`);
process.exit(0);
