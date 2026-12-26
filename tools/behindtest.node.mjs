// What comes behind the title (src/behind.js), as a browser does it: Node hides that it is Node, so nothing is there at once. The fight goes on without the great
// enemies, takes them in when they are here, and they are then what they always were; the airfield's crew waits for the parked aircraft's numbers and no longer.
globalThis.window ??= globalThis; globalThis.location ??= { search: '', href: 'http://x/' };
const P = process, say = console.log; let fails = 0; const check = (n, ok, more = '') => { if (!ok) fails++; say(ok ? 'PASS' : 'FAIL', n, more); };
await import('../src/aircraft/index.js'); await import('three');          // (the aircraft's shapes are read as Node does: shapestest has them the other way)
globalThis.process = undefined;
const { behind, wantBehind, Absent, lost } = await import('../src/behind.js');
globalThis.process = P;
const { setup, step, pilot } = await import('./pilotwatch.node.mjs');
const F = setup('normal', [0, 1900, 0]), C = F.combat, KEYS = ['hideout', 'cruiser', 'submarine', 'station', 'breakers'];
const early = KEYS.every(k => C[k] instanceof Absent);
check('nothing is here at the start, and asking does not wait', behind('great') === null && !lost('great'));
check('the fight begins without them', early);
let threw = ''; try { C.spawn(3, { kind: 'fighter' }); for (let i = 0; i < 300; i++) { pilot(F); step(F); } } catch (e) { threw = String(e.stack).slice(0, 300); }
check('and is fought without them', !threw, threw);
check('sent for too soon, nobody comes and nothing breaks', C.spawnCruiser({}) === null && C.spawnHideout({}) === null && C.spawnSubmarine({}) === null && C.spawnStation({}) === null);
const n0 = C.enemies.filter(e => e.fort).length, m = await wantBehind('great'); C.greatFoes(m);
check('once here they take their places', KEYS.every(k => !(C[k] instanceof Absent)) && C.enemies.filter(e => e.fort).length === n0 + 15 && C.cruiser.slots.length === 8 && C.submarine.slots.length === 7);
// (whatever the fight asks of them, the one who stands in for them has)
const src = (await import('node:fs')).readFileSync(new URL('../src/combat.js', import.meta.url), 'utf8'), A = new Absent(), missing = [];
for (const [, k, f] of src.matchAll(/this\.(hideout|cruiser|submarine|station|breakers)\.(\w+)/g)) if (!(f in A)) missing.push(`${k}.${f}`);
check('the stand-in has all that the fight asks for', !missing.length, missing.join(' '));
C.greatFoes(m); check('handed over twice, they are not made twice', C.enemies.filter(e => e.fort).length === n0 + 15);
C.setEnabled(false); const s = C.spawnCruiser({ x: 0, z: -6000, heading: 90, radio: false }); try { for (let i = 0; i < 120; i++) step(F); } catch (e) { threw = String(e.stack).slice(0, 300); }
check('the cruiser sails', s?.up && C.cruiser.parts.length === 7 && !threw, threw);
// the airfield's crew: what is known of the parked aircraft at once, and their shapes when they have come
const { JETS } = await import('../src/base-yard-small.js'), blank = JETS.sf26.data === 'AAAAAA==' && JETS.sf26.low < 0;
await wantBehind('parked'); const { makeCrew } = await import('../src/base-crew.js'), crew = makeCrew(); for (const j of crew.jobs) j();
check('the parked aircraft are known at once and have their shapes later', blank && JETS.sf26.data.length > 1000 && Object.values(crew.jets).every(j => (j.B ?? { pos: [] }).pos.length > 1000));
say(fails ? `${fails} checks FAILED` : 'all checks passed'); P.exit(fails ? 1 : 0);
