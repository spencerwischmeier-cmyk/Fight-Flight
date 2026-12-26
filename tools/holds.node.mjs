// What does the whole game hold after a long evening on an iPhone? The real page in plain Node (tools/wholepage.mjs): the title and every picture it can show, the hangar along all twenty aircraft (each built and
// painted), flights and missions; after each the pictures, shapes and depth on the chip, and what of the script's own numbers is left once the rubbish is gone. What grows from one round to the next is a leak.
// No browser, no queue; minutes. Its screen is an iPhone's (844 x 390, three points to one).
//   [GAME=<another copy>] node --expose-gc tools/holds.node.mjs [rounds, 2] [list]
process.env.SCREEN ??= '844x390'; process.env.DPR ??= '3';
const { openPage, frame, asked, root } = await import('./wholepage.mjs');
const ROUNDS = +(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 2), LIST = process.argv.includes('list');
const { MISSIONS } = await import(root + '/src/mission-data.js'), { JET_IDS } = await import(root + '/src/airframes.js'), A = await import(root + '/src/ahead.js');
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300)); console.warn = () => {}; process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 300)));
const M = n => n.toFixed(1).padStart(6), all = [];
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
for (let r = 1; r <= ROUNDS; r++) {
  g().hangar.open(); await run(20); let missed = 0;
  for (const id of JET_IDS) { const ok = await run(900, () => g().ahead.want('jet:' + id, () => A.aircraftAhead(id, g().jet), true)); if (!ok) { missed++; continue; } g().jet.setAirframe(id); g().jet.paintNow?.(); await run(12); if (id === JET_IDS[9]) count(`round ${r}: hangar, ten seen`); }
  count(`round ${r}: hangar, all twenty${missed ? ` (${missed} not built)` : ''}`);
  g().hangar.close(); await run(60); count(`round ${r}: the hangar shut`);
  g().begin({ mode: 'free' }); g().combat.spawnFriends?.(2, {}); await run(900); count(`round ${r}: in a free flight`); g().end(); await run(120);
  for (const id of ['last-light', 'cold-morning', ...MISSIONS.filter(m => m.weather === 'storm' || /storm|night/.test(m.sky ?? '')).slice(0, 2).map(m => m.id)]) { g().missions.start(id); await run(600); if (id === 'cold-morning') count(`round ${r}: in ${id}`); g().end(); await run(120); }
  count(`round ${r}: the title after ${r * 5} flights`);
}
const last = all.at(-1), first = all.find(a => /round 1: the title/.test(a.what)); if (first !== last) console.log(`from the first round's end to the last's: pictures ${(last.pictures - first.pictures).toFixed(1)}, shapes ${(last.shapes - first.shapes).toFixed(1)}, script ${(last.script - first.script).toFixed(1)}, arrays ${(last.arrays - first.arrays).toFixed(1)} MB`);
const top = all.reduce((a, b) => (a.pictures + a.shapes + a.depth > b.pictures + b.shapes + b.depth ? a : b)); console.log(`most on the chip: ${top.what}: ${(top.pictures + top.shapes + top.depth).toFixed(0)} MB`); console.log('     ' + top.by.slice(0, 34).map(([k, [n, b]]) => `${n} of ${k} ${b.toFixed(1)}`).join('; '));
if (errors.length) console.log('errors:', errors.slice(0, 4).join(' | ')); process.exit(errors.length ? 1 : 0);
