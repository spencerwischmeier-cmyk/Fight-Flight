// What a mission brings that is built behind its briefing (bringsWith in src/ahead.js), and that the queue gets through it, in plain Node.
globalThis.window ??= globalThis; globalThis.location ??= { search: '', href: 'http://x/' };
const { Ahead, bringsWith, friendAhead } = await import('../src/ahead.js');
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const D = await import('../src/mission-data.js'), R = await import('../src/mission-rivals.js');
const all = [...(D.MISSIONS ?? []), ...(D.EXTRAS ?? []), ...R.DUELS, ...(await import('../src/mission-needle.js')).EXTRAS].filter(m => m?.id), of = id => bringsWith(all.find(m => m.id === id) ?? null);
console.log('      ', all.map(m => { const b = bringsWith(m); return b.aircraft.length + b.big.length ? `${m.id}: ${[...b.aircraft, ...b.big].join(' ')}` : ''; }).filter(Boolean).join(', '));
check('a rival comes in an aircraft of his own', of('rival-wren').aircraft.join() === 'tb12' && of('rival-daybreak').aircraft.join() === 'vg31');
check('the submarine, the cruiser and the mountain base are seen coming', of('long-arms').big.includes('submarine') && of('ironwake').big.includes('cruiser') && of('needles-eye').big.includes('hideout'));
check('no mission at all brings nothing', bringsWith(null).aircraft.length === 0 && bringsWith('m3').big.length === 0);
const { setup } = await import('./pilotwatch.node.mjs'), C = setup('normal', [0, 1900, 0]).combat, A = new Ahead();
for (const k of ['cruiser', 'submarine', 'hideout']) check(`the fight can build the ${k} a step at a time`, typeof (C[k]?.ahead ?? C[k]?.look?.ahead) === 'function');
A.want('cruiser', () => C.cruiser.ahead(), true); A.want('submarine', () => C.submarine.look.ahead(), true); A.want('friend:tb12', () => friendAhead('tb12', C, null), true);
let n = 0; for (; n < 4000 && A.jobs.length; n++) A.step();
check('and all of it is there before the flight', C.cruiser.look.built && C.submarine.look.built && !!C.friendMesh.tb12 && A.done.size === 3, `${n} frames`);
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
