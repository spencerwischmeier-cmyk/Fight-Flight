// The shorter walk through the scene (src/walk.js) against three.js's own: the real game in Node (tools/wholepage.mjs) is flown, looked at from the seat, paused, put in the hangar and flown again, and after every frame each thing
// that is to be seen must stand where three.js would have put it. Also how many things are still asked, and how long both take.   node tools/walktest.node.mjs
import { openPage, startGame, frame, root } from './wholepage.mjs';
console.warn = () => {}; const { WALK } = await import(root + '/src/walk.js'), { MISSIONS } = await import(root + '/src/mission-data.js');
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
await startGame(); const g = () => globalThis.__game; let bad = 0, looked = 0, frames = 0; const wrong = new Map();
const look = () => {
  const S = g().jet.scene, seen = []; S.traverseVisible(o => seen.push(o)); const had = seen.map(o => o.matrixWorld.elements.slice()); WALK.on = false; S.updateMatrixWorld(); WALK.on = true; frames++;
  seen.forEach((o, i) => { looked++; const e = o.matrixWorld.elements; if (e.some((x, k) => Math.abs(x - had[i][k]) > 1e-6 * Math.max(1, Math.abs(x)))) { bad++; const n = o.name || o.parent?.name || o.type; wrong.set(n, (wrong.get(n) ?? 0) + 1); } else for (let k = 0; k < 16; k++) e[k] = had[i][k]; });
};
const run = async (n, done, check = false) => { for (let i = 0; i < n; i++) { await frame(); if (check) { const V = g().jet?.scene; if (V) { V.updateMatrixWorld(); look(); } } if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(60, null, true);
g().begin({ mode: 'free' }); await run(200, null, true); const c = g().combat; c.fireMissile(); c.fireSpecial(); c.flare(); await run(120, null, true); g().rig.mode = 'cockpit'; await run(40, null, true); g().setPaused(true); await run(10, null, true); g().rig.mode = 'chase'; await run(10, null, true); g().setPaused(false); await run(60, null, true);
{ const S = g().jet.scene, time = on => { WALK.on = on; let least = 1e9; for (let k = 0; k < 40; k++) { const t = process.hrtime.bigint(); for (let i = 0; i < 20; i++) S.updateMatrixWorld(); least = Math.min(least, Number(process.hrtime.bigint() - t) / 2e4); } WALK.on = true; return least; }; const a = time(false), b = time(true); console.log(`one walk: ${a.toFixed(1)} us as three.js does it, ${b.toFixed(1)} now`); }
g().end(); await run(60, null, true); g().hangar.open(); await run(120, null, true); g().hangar.close(); await run(60, null, true); g().missions.start('slow-freight'); await run(300, null, true); g().end(); await run(30, null, true);
console.log(bad ? `FAIL ${bad} of ${looked} places are not where three.js puts them: ${[...wrong].slice(0, 12).map(x => x.join(' ')).join(', ')}` : `PASS ${looked} places in ${frames} frames, all where three.js puts them`); process.exit(bad ? 1 : 0);
