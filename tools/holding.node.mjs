// What the graphics chip still holds after flight on flight, in plain Node behind a stand-in page (tools/wholepage.mjs), on an iPhone's screen: a free flight, three missions, the same three again (as
// tools/memtest.chrome.mjs does in a browser), then as many more flights as asked. After each: pictures, shapes, the script's memory, the listeners; and what came and what went since the last, by size.
//   [GAME=<another copy>] [LIST=1: every picture that is new since the last line, and whose] [MISSIONS=a,b,c] [SECS=3] [VISIT=1: one flight begun from the hall] node --expose-gc tools/holding.node.mjs [more flights, 0]
process.env.SCREEN ??= '844x390'; process.env.DPR ??= '3';
const { openPage, startGame, frame, asked, root } = await import('./wholepage.mjs');
const MORE = +(process.argv[2] ?? 0), SECS = +(process.env.SECS ?? 3), { MISSIONS } = await import(root + '/src/mission-data.js'); let bad = 0; const errors = [];
const { doc } = openPage('http://localhost/index.html?nosw=1&takeoff=0', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300)); console.warn = () => {}; process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 300)));
// (whose picture it is: three.js listens for a picture's end just before it makes it on the chip)
const T3 = await import('three').catch(() => import(root + '/node_modules/three/build/three.module.js')), hear = T3.EventDispatcher.prototype.addEventListener, chipSet = asked.mem.tex.set.bind(asked.mem.tex); let whose = null;
T3.EventDispatcher.prototype.addEventListener = function (k, f) { if (k === 'dispose' && (this.isTexture || this.isRenderTarget)) whose = this; return hear.call(this, k, f); };
asked.mem.tex.set = (o, x) => { const t = whose, i = t?.image; x.who = t ? (t.name || t.texture?.name || (i?.src ?? i?.currentSrc ?? '').split('/').slice(-2).join('/') || `${t.type ?? t.constructor.name}, ${t.isRenderTarget ? 'drawn into' : i?.data ? 'numbers' : i?.tagName ?? 'nothing yet'}`) : '?'; return chipSet(o, x); };
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(200);
const ears = () => { let n = 0; for (const l of globalThis._on.values()) n += l.length; for (const l of doc._on.values()) n += l.length; for (const e of doc.all()) for (const l of e._on?.values?.() ?? []) n += l.length; return n; };
const rows = []; let before = {};
const count = async what => { globalThis.gc?.(); await new Promise(r => setImmediate(r)); globalThis.gc?.(); const h = asked.held(), m = process.memoryUsage(), by = {}; for (const x of asked.mem.tex.values()) { const o = by[x.s] ??= [0, 0]; o[0]++; o[1] += x.b / 1048576; }
  const d = []; for (const k of new Set([...Object.keys(by), ...Object.keys(before)])) { const n = (by[k]?.[0] ?? 0) - (before[k]?.[0] ?? 0), mb = (by[k]?.[1] ?? 0) - (before[k]?.[1] ?? 0); if (n || Math.abs(mb) > 0.01) d.push([mb, `${n > 0 ? '+' : ''}${n} ${k} (${mb.toFixed(1)})`]); } before = by;
  let things = 0; g().jet?.scene?.traverse(() => things++); const row = { what, pictures: h.pictures, n: h.n, shapes: h.shapes, heap: m.heapUsed / 1048576, arrays: m.arrayBuffers / 1048576, ears: ears(), things }; rows.push(row);
  console.log(`${what.padEnd(34)} pictures ${h.pictures.toFixed(1)} MB in ${h.n}, shapes ${h.shapes.toFixed(1)}, script ${row.heap.toFixed(1)} + ${row.arrays.toFixed(1)}, ${row.ears} listeners, ${things} things`); if (rows.length > 1 && d.length) console.log('      ' + d.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).slice(0, 14).map(x => x[1]).join('; '));
  if (process.env.LIST) for (const x of [...asked.mem.tex.values()].filter(x => !x.told && (x.told = true)).sort((a, b) => b.b - a.b)) if (x.b > 2e5) console.log(`        ${(x.b / 1048576).toFixed(1).padStart(6)} MB  ${x.s}  ${x.who}`); };
await count('title, settled');
g().begin({ mode: 'free' }); g().combat.spawnFriends?.(2, {}); await run(SECS * 120); await count('free flight'); g().end(); await run(40); await count('title again');
const ids = MISSIONS.map(m => m.id), some = process.env.MISSIONS?.split(',') ?? [ids[0], ids[5], ids[8]];
let hall = 0; const go = async (id, what) => { g().missions.start(id); await run(SECS * 60); if ([...asked.mem.tex.values()].some(x => /hangar-light/.test(x.who))) hall++; g().end(); await run(40); await count(what); };
for (let i = 0; i < 6; i++) await go(some[i % 3], `after mission ${i + 1} (${some[i % 3]})`);
const one = rows.at(-4), two = rows.at(-1); check('the same three missions again leave no more behind', two.pictures <= one.pictures + 0.5 && two.shapes <= one.shapes + 1.5, `${one.pictures.toFixed(1)} -> ${two.pictures.toFixed(1)} MB of pictures, ${one.shapes.toFixed(1)} -> ${two.shapes.toFixed(1)} of shapes`);
if (process.env.VISIT) { g().hangar.open(); await run(200); await go(ids[0], 'flown straight from the hall'); }
if (MORE) { for (let i = 0; i < MORE; i++) { if (i % 4 === 3) { g().begin({ mode: 'free' }); await run(SECS * 60); g().end(); await run(40); await count(`flight ${i + 1} more (free)`); } else await go(ids[i % ids.length], `flight ${i + 1} more (${ids[i % ids.length]})`); }
  const mid = rows.at(-1 - (MORE >> 1)), end = rows.at(-1); for (const [k, by] of [['pictures', 6], ['shapes', 4], ['heap', 5], ['arrays', 6], ['ears', 4], ['things', 40]]) check(`${k}: flat over the last ${MORE >> 1} flights`, end[k] - mid[k] <= by, `${mid[k].toFixed(1)} -> ${end[k].toFixed(1)}`); }
check('the hall\'s pictures are given back while he flies', !hall, `${hall} flights with them`); check('no numbers had to be fetched back from the chip (src/spent.js)', !g().spent?.fetched.length, (g().spent?.fetched ?? []).slice(0, 6).map(f => f.split('\n').slice(0, 5).map(l => l.trim().slice(-80)).join(' < ')).join(' | ')); check('nothing went wrong', !errors.length, errors.slice(0, 3).join(' | ')); process.exit(bad ? 1 : 0);
