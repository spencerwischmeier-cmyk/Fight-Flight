// Who makes garbage while a fight flies itself: bytes a step by function, collected objects counted too (V8's sampling heap profiler).
// usage: node tools/pilotgarbage.node.mjs [src]
import { Session } from 'node:inspector/promises';
process.argv[4] ??= process.argv[2];
if (!process.argv[4]) process.argv.length = 2;
const { setup, step, seed } = await import('./pilotwatch.node.mjs');
seed(4);
const F = setup('normal'), c = F.combat;
c.spawnFriends?.(1, { aircraft: 'sf26' });
const refill = () => { if (c.enemies.filter(e => e.alive && !e.ship).length < 6) c.spawn(4, { kind: 'fighter' }); for (const e of c.enemies) if (e.alive) e.hp = e.maxHp; c.player.damage = 0; c.toasts = []; c.news.length = 0; };
for (let i = 0; i < 9000; i++) { if (i % 60 === 0) refill(); F.inp.x = Math.sin(F.now * 0.3) * 0.5; step(F); }          // (let the engine settle first: it goes on compiling for a good while, and until it is done every sum makes garbage)
const S = new Session(); S.connect();
await S.post('HeapProfiler.enable');
await S.post('HeapProfiler.startSampling', { samplingInterval: 512, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
const n = 6000;
for (let i = 0; i < n; i++) { if (i % 60 === 0) refill(); F.inp.x = Math.sin(F.now * 0.3) * 0.5; step(F); }
const { profile } = await S.post('HeapProfiler.stopSampling');
const by = {}; let all = 0;
(function walk(N, up = '') { const own = `${N.callFrame.functionName || '(top)'} ${N.callFrame.url.split('/').pop()}:${N.callFrame.lineNumber + 1}`, k = N.callFrame.url ? own : `${own} in ${up}`; by[k] = (by[k] ?? 0) + N.selfSize; all += N.selfSize; N.children.forEach(x => walk(x, own)); })(profile.head);
console.log(`${(all / n / 1024).toFixed(1)} KB a step in all`);
for (const [k, v] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`${(v / n).toFixed(0).padStart(6)} B  ${k}`);
