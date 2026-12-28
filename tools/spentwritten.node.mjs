// Does anybody write to, or read, a list that src/spent.js has let go of? Written to, the new numbers never reach the chip, and what they are the shape of is not there (round 32: the track and the worn grass round
// the enemy's sites were missing whenever the title had been open for ten seconds). Read, the script waits for the chip. The real game in Node (tools/wholepage.mjs): a long title, then both take-offs, missions of every
// kind with sites, ships and snow, briefings, the hangar, changes of sky, with long stays in the menu between them. Names each such list once.
//   [GAME=<another copy>] node --expose-gc tools/spentwritten.node.mjs
process.env.SCREEN ??= '844x390';
const { openPage, startGame, frame, root } = await import('./wholepage.mjs'), { MISSIONS } = await import(root + '/src/mission-data.js'), { isGone } = await import(root + '/src/spent.js');
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-flown': '1', 'sft-school': 'done', 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) }); console.warn = () => {};
await startGame(); const g = () => globalThis.__game, gone = new Map(), bad = new Map(); let n = 0, most = 0, now = '';
const look = () => g().jet.scene.traverse(o => { const G = o.geometry; if (!G) return; for (const k of ['index', ...Object.keys(G.attributes)]) { const a = k === 'index' ? G.index : G.attributes[k]; if (!a || a.isInterleavedBufferAttribute || !isGone(a)) continue; const was = gone.get(a);
  if (was === undefined) gone.set(a, a.version); else if (a.version !== was && !bad.has(a)) bad.set(a, `${k} of ${o.name || o.parent?.name || o.type}, ${a.count} corners, written while ${now}`); } }), run = async (k, d) => { for (let i = 0; i < k; i++) { await frame(); if (++n % 20 === 0) { look(); most = Math.max(most, gone.size); } if (d?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); now = 'the title was open'; await run(1500);
const fly = async (what, begin, k = 300) => { now = what; begin(); await run(k); g().end(); now = 'the menu was open after ' + what; await run(800); };
await fly('a free flight', () => g().begin({ mode: 'free' }));
for (const s of ['noon', 'night']) { g().takeoff.ship = true; g().scenery.setSky(s); now = 'the sky became ' + s; await run(800); await fly('a flight from the ship, ' + s, () => g().begin({ mode: 'free' })); } g().takeoff.ship = false;
for (const id of process.argv[2]?.split(',') ?? ['harrow-watch', 'hard-frost', 'salt-road', 'midnight-hold', 'small-light']) { if (!MISSIONS.some(m => m.id === id)) continue; doc.getElementById('campaign')?.click(); await run(5); now = 'the briefing of ' + id; g().missions.brief(id); await run(400); await fly(id, () => g().missions.start(id), 500); }
now = 'the hangar was open'; doc.getElementById('hangar-open')?.click?.(); await run(500); g().hangar?.close?.(); await run(300); await fly('the last flight', () => g().begin({ mode: 'free' }));
for (const t of bad.values()) console.log('FAIL', t); for (const f of g().spent.fetched) console.log('FAIL read:', f.split('\n').slice(0, 5).map(l => l.trim().slice(-70)).join(' < '));
const k = bad.size + g().spent.fetched.length; console.log(`${n} frames, ${most} lists let go (${(g().spent.freed / 1048576).toFixed(0)} MB): ${k ? `${k} FAILED` : 'nobody wrote to one of them, nobody read one'}`); process.exit(k ? 1 : 0);
