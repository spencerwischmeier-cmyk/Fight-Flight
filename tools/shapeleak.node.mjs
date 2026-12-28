// Which shapes stay on the graphics chip for good? The real game in Node (tools/wholepage.mjs): the hangar along the aircraft and some flights, round after round; what each round leaves behind of lists of numbers, by who made them.
//   [GAME=<another copy>] node --expose-gc tools/shapeleak.node.mjs [rounds, 2] [aircraft looked at, 6] [hangar|flights: only those] [top, 14]
process.env.SCREEN ??= '844x390'; process.env.DPR ??= '3'; Error.stackTraceLimit = 14;
const { openPage, startGame, frame, asked, root } = await import('./wholepage.mjs');
const A = process.argv.slice(2), N = A.filter(a => /^\d+$/.test(a)).map(Number), ROUNDS = N[0] ?? 2, SEEN = N[1] ?? 6, TOP = N[2] ?? 14, only = A.find(a => /^(hangar|flights)$/.test(a));
const T = await import('three').catch(() => import(root + '/node_modules/three/build/three.module.js')), P = T.BufferAttribute.prototype, madeBy = new WeakMap(), of = new Map(); let last = null;
const who = () => new Error().stack.split('\n').slice(3).filter(l => /\/src\//.test(l)).slice(0, 4).map(l => l.trim().replace(/^at (?:async )?/, '').replace(/\(?(?:file:\/\/)?\/.*\/src\//, '').replace(/\)$/, '')).join(' < ');
Object.defineProperty(P, 'usage', { configurable: true, get() { return undefined; }, set(v) { if (!this.array || this.array.byteLength > 4000) madeBy.set(this, who()); Object.defineProperty(this, 'usage', { value: v, writable: true, enumerable: true, configurable: true }); } });
{ const M = asked.mem.buf, set = M.set.bind(M), del = M.delete.bind(M); M.set = (b, v) => { last = b; return set(b, v); }; M.delete = b => { of.delete(b); return del(b); }; }
{ let was = P.onUploadCallback; Object.defineProperty(P, 'onUploadCallback', { configurable: true, set(v) { was = v; }, get() { return function () { of.set(last, { by: madeBy.get(this) ?? '(small)', n: this.count, w: this.itemSize, sent: who() }); return was.call(this); }; } }); }
const { MISSIONS } = await import(root + '/src/mission-data.js'), { JET_IDS } = await import(root + '/src/airframes.js'), AH = await import(root + '/src/ahead.js'); console.warn = () => {};
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
await startGame(); const g = () => globalThis.__game, run = async (n, d) => { for (let i = 0; i < n; i++) { await frame(); if (d?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(600);
const look = () => { const h = {}; let all = 0; for (const [b, v] of asked.mem.buf) { const o = of.get(b) ?? { by: '(not an attribute)', n: 0, w: 0 }, k = `${o.by}  | sent by ${o.sent ?? '?'}`; (h[k] ??= [0, 0]); h[k][0]++; h[k][1] += v.b; all += v.b; } return { h, all }; };
let was = look(); console.log(`the title: ${(was.all / 1048576).toFixed(1)} MB in ${asked.mem.buf.size} lists`);
for (let r = 1; r <= ROUNDS; r++) {
  if (only !== 'flights') { g().hangar.open(); await run(20); for (const id of JET_IDS.slice(0, SEEN)) { if (!await run(900, () => g().ahead.want('jet:' + id, () => AH.aircraftAhead(id, g().jet), true))) continue; g().jet.setAirframe(id); g().jet.paintNow?.(); await run(40); } g().hangar.close(); await run(60); }
  if (only !== 'hangar') { g().begin({ mode: 'free' }); g().combat.spawnFriends?.(2, {}); await run(600); g().end(); await run(120); for (const id of ['last-light', 'cold-morning']) { g().missions.start(id); await run(400); g().end(); await run(120); } }
  await run(900); globalThis.gc?.(); await new Promise(q => setImmediate(q)); globalThis.gc?.(); await run(30); const now = look(), d = Object.entries(now.h).map(([k, [n, b]]) => [k, n - (was.h[k]?.[0] ?? 0), b - (was.h[k]?.[1] ?? 0)]).filter(x => Math.abs(x[2]) > 2000).sort((a, b) => b[2] - a[2]);
  console.log(`== round ${r}: ${(now.all / 1048576).toFixed(1)} MB in ${asked.mem.buf.size} lists, ${((now.all - was.all) / 1048576).toFixed(1)} more than before; ${g().renderer.info.memory.geometries} geometries`); for (const [k, n, b] of d.slice(0, TOP)) console.log(`${(b / 1024).toFixed(0).padStart(7)} KB in ${String(n).padStart(4)}  ${k}`); was = now;
}
process.exit(0);
