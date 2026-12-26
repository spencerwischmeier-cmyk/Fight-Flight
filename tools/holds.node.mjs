// What does the whole game hold after a long evening on an iPhone? The real page in plain Node (tools/wholepage.mjs): the title and every picture it can show, the hangar along all twenty aircraft (each built and
// painted), flights and missions; after each the pictures, shapes and depth on the chip, and what of the script's own numbers is left once the rubbish is gone. What grows from one round to the next is a leak.
// No browser, no queue; minutes. Its screen is an iPhone's (844 x 390, three points to one).
// Also every shader that is built on the way, by where it was: in a flight there should be none.
//   [GAME=<another copy>] node --expose-gc tools/holds.node.mjs [rounds, 2] [list] [visits: first all the title's pictures; `0 visits`: only those]      WHO=1: who made the script's large lists of numbers that are still held at the end (slower)
process.env.SCREEN ??= '844x390'; process.env.DPR ??= '3';
const big = []; if (process.env.WHO) for (const k of ['Float32Array', 'Uint8Array', 'Uint8ClampedArray', 'Uint16Array', 'Uint32Array', 'Int8Array', 'Int16Array', 'Float64Array']) {
  const Real = globalThis[k]; globalThis[k] = new Proxy(Real, { construct(T, a, N) { const o = Reflect.construct(T, a, N === globalThis[k] ? T : N); if (o.byteLength > 200000 && !(a[0] instanceof ArrayBuffer)) big.push([new WeakRef(o.buffer), o.byteLength, k, new Error().stack.split('\n').slice(2, 5).map(l => l.replace(/^.*\/((?:src|node_modules)\/[^)]*)\)?$/, '$1').trim()).join(' < ')]); return o; } });
}
const { openPage, frame, asked, root } = await import('./wholepage.mjs');
const ROUNDS = +(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 2), LIST = process.argv.includes('list');
const { MISSIONS } = await import(root + '/src/mission-data.js'), { JET_IDS } = await import(root + '/src/airframes.js'), A = await import(root + '/src/ahead.js');
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300)); console.warn = () => {}; process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 300)));
const M = n => n.toFixed(1).padStart(6), all = [], built = []; let where = 'the start'; asked.log = (kind, what) => { if (kind === 'shader') built.push([where, what]); };
const count = what => {
  globalThis.gc?.(); const h = asked.held(), m = process.memoryUsage(), g = globalThis.__game;
  const canvases = [...doc.all()].filter(e => e.tagName === 'CANVAS').reduce((s, c) => s + (c.width || 0) * (c.height || 0) * 4 / 1048576, 0);
  all.push({ what, ...h, script: m.heapUsed / 1048576, arrays: m.arrayBuffers / 1048576 });
  console.log(`${what.padEnd(34)} pictures ${M(h.pictures)} MB in ${h.n}, depth ${M(h.depth)}, shapes ${M(h.shapes)}, canvases on the page ${M(canvases)}, script ${M(m.heapUsed / 1048576)} + arrays ${M(m.arrayBuffers / 1048576)}; ${g?.renderer?.info.programs.length} shaders, ${g?.renderer?.info.memory.geometries} geometries`);
  if (LIST) console.log('     ' + h.by.slice(0, 26).map(([k, [n, b]]) => `${n} of ${k} ${b.toFixed(1)}`).join('; '));
};
await import(root + '/src/main.js');
const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(600);
count('the title');
if (process.argv.includes('visits')) {      // every picture the title has to show, one after another: what is built, sent and slow on the way
  const seen = new Map(), slow = []; const doing = asked.log; asked.log = (k, w, n) => { doing(k, w, n); if (k === 'picture' && n > 1e6 || k === 'shape' && n > 4e5) slow.push(`${k} ${(n / 1048576).toFixed(1)} MB ${w}`); }; where = 'the title\'s pictures';
  for (let i = 0; i < 24000; i++) { const ms = await frame(), v = g().visit, k = `${v?.sky ?? g().scenery?.sky ?? ''} ${v?.place ?? ''}`; if (!seen.has(k)) seen.set(k, [0, 0]); const q = seen.get(k); q[0]++; if (ms > q[1]) q[1] = ms; if (ms > 12) slow.push(`frame ${i} ${ms.toFixed(0)} ms (${k})`); }
  console.log([...seen].map(([k, [n, m]]) => `${k}: ${n} frames, longest ${m.toFixed(0)} ms`).join('; ')); console.log(`${slow.length} heavy moments: ${slow.slice(0, 40).join('; ')}`); console.log('shaders:', built.filter(b => b[0] === where).map(b => b[1]).join('; ') || 'none'); count('the title, all its pictures seen'); if (ROUNDS === 0) process.exit(0);
}
for (let r = 1; r <= ROUNDS; r++) {
  where = `round ${r}: hangar`; g().hangar.open(); await run(20); let missed = 0;
  for (const id of JET_IDS) { const ok = await run(900, () => g().ahead.want('jet:' + id, () => A.aircraftAhead(id, g().jet), true)); if (!ok) { missed++; continue; } g().jet.setAirframe(id); g().jet.paintNow?.(); await run(12); if (id === JET_IDS[9]) count(`round ${r}: hangar, ten seen`); }
  count(`round ${r}: hangar, all twenty${missed ? ` (${missed} not built)` : ''}`);
  g().hangar.close(); where = `round ${r}: title`; await run(60); count(`round ${r}: the hangar shut`);
  where = `round ${r}: free flight`; g().begin({ mode: 'free' }); g().combat.spawnFriends?.(2, {}); await run(900); count(`round ${r}: in a free flight`); g().end(); await run(120);
  for (const id of ['last-light', 'cold-morning', ...MISSIONS.filter(m => m.weather === 'storm' || /storm|night/.test(m.sky ?? '')).slice(0, 2).map(m => m.id)]) { where = `round ${r}: ${id}`; g().missions.start(id); await run(600); if (id === 'cold-morning') count(`round ${r}: in ${id}`); g().end(); await run(120); }
  count(`round ${r}: the title after ${r * 5} flights`);
}
const last = all.at(-1), first = all.find(a => /round 1: the title/.test(a.what)); if (first !== last) console.log(`from the first round's end to the last's: pictures ${(last.pictures - first.pictures).toFixed(1)}, shapes ${(last.shapes - first.shapes).toFixed(1)}, script ${(last.script - first.script).toFixed(1)}, arrays ${(last.arrays - first.arrays).toFixed(1)} MB`);
const top = all.reduce((a, b) => (a.pictures + a.shapes + a.depth > b.pictures + b.shapes + b.depth ? a : b)); console.log(`most on the chip: ${top.what}: ${(top.pictures + top.shapes + top.depth).toFixed(0)} MB`); console.log('     ' + top.by.slice(0, 34).map(([k, [n, b]]) => `${n} of ${k} ${b.toFixed(1)}`).join('; '));
for (const w of new Set(built.map(b => b[0]))) if (/round/.test(w)) { const l = built.filter(b => b[0] === w); console.log(`shaders built, ${w}: ${l.length}: ${l.map(b => b[1]).slice(0, 8).join('; ')}`); }
if (big.length) { globalThis.gc?.(); const by = new Map(), seen = new Set(); let sum = 0; for (const [ref, n, k, at] of big) { const o = ref.deref(); if (!o || seen.has(o)) continue; seen.add(o); const q = by.get(at) ?? [0, 0, k]; q[0]++; q[1] += n / 1048576; sum += n / 1048576; by.set(at, q); } console.log(`the script's large lists still held: ${sum.toFixed(0)} MB`); for (const [at, [n, mb, k]] of [...by].sort((a, b) => b[1][1] - a[1][1]).slice(0, 32)) console.log(`${mb.toFixed(1).padStart(7)} MB in ${n} ${k}: ${at.slice(0, 230)}`); }
if (errors.length) console.log('errors:', errors.slice(0, 4).join(' | ')); process.exit(errors.length ? 1 : 0);
