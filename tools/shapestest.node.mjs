// Aircraft's shapes fetched as they are wanted (src/aircraft/shapes.js), as a browser does it: Node hides that it is Node, so nothing is there at once.
import * as THREE from 'three';
const P = process; let fails = 0; const say = console.log, check = (n, ok, more = '') => { if (!ok) fails++; say(ok ? 'PASS' : 'FAIL', n, more); };
globalThis.process = undefined;
const { shapeHere, wantShape, shapeOf, SHAPES } = await import('../src/aircraft/shapes.js');
const { buildAircraft, buildAhead, cockpitFor, isBuilt } = await import('../src/aircraft/index.js'), { Ahead, aircraftAhead, friendAhead } = await import('../src/ahead.js'), { Jet } = await import('../src/jet.js'), { Combat } = await import('../src/combat.js');
const { AIRFRAMES } = await import('../src/airframes.js');
check('every aircraft in the table but the first has its module on the list', AIRFRAMES.slice(1).every(a => SHAPES.includes(a.id)) && SHAPES.length === AIRFRAMES.length - 1);
check('at the start none of them is here, the first jet is', SHAPES.every(id => !shapeHere(id)) && shapeHere('sf26'));
const warn = console.warn; let warned = 0; console.warn = () => warned++;
check('one asked for too soon is shown as the first jet, and nothing is kept', buildAircraft('vt70').id === 'sf26' && warned === 1);
check('nor has it a cockpit yet', cockpitFor('st44') === null && isBuilt('st44'));
console.warn = warn;
await wantShape('vt70'); check('a moment later it is itself', shapeHere('vt70') && buildAircraft('vt70').id === 'vt70' && buildAircraft('vt70').source === 'module');
// step by step, as the hangar and the briefing ask
const A = new Ahead(), turn = () => new Promise(r => setTimeout(r, 1));
A.want('jet:cj3', () => aircraftAhead('cj3', null), true);
{ const j = A.jobs[0], run = j.run; let asked = 0; j.run = { next: () => (asked++, run.next()) }; A.step(); j.run = run; check('a step that has to wait for the script does not spin', A.jobs.length === 1 && asked === 1); }
let n = 0; for (; n < 3000 && !A.ready('jet:cj3'); n++) { A.step(); await turn(); } check('the hangar\'s next aircraft comes whole, with its cockpit', A.ready('jet:cj3') && buildAircraft('cj3').id === 'cj3' && !!cockpitFor('cj3'), `${n} frames`);
const kinds = { friendMesh: {}, _friendKind: Combat.prototype._friendKind, friendMids: null, jet: { scene: new THREE.Scene() }, jetMeshes: [], ends: { expect() {} }, _many: g => new THREE.Mesh(g) };
A.want('friend:aj8', () => friendAhead('aj8', kinds, null), true); for (n = 0; n < 3000 && !A.ready('friend:aj8'); n++) { A.step(); await turn(); }
check('a friend\'s too', kinds.friendMesh.aj8?.id === 'aj8', `${n} frames`);
check('one that flies in unannounced is the first jet\'s shape that once', kinds._friendKind('tb12').id === 'sf26' && !('tb12' in kinds.friendMesh)); await wantShape('tb12'); check('and the next time itself', kinds._friendKind('tb12').id === 'tb12');
// putting one on
const put = { airframeId: 'sf26', scheme: {}, worn: [], _mount(m) { this.airframeId = m.id; }, setPaint() { this.worn.push(this.airframeId); }, setAirframe: Jet.prototype.setAirframe };
put.setAirframe('dl9'); put.setAirframe('fs17'); check('nothing changes until its script is here', put.airframeId === 'sf26'); await Promise.all([wantShape('dl9'), wantShape('fs17')]); await turn();
check('then the last one asked for goes on, and only that', put.airframeId === 'fs17' && put.worn.join() === 'fs17', put.worn.join());
// looking along all twenty keeps only the last few, and going back to the first builds it again
{ const jet = { airframeId: 'st44' }, all = SHAPES.slice(0, 9); for (const id of all) { A.want('jet:' + id, () => aircraftAhead(id, jet), true); for (n = 0; n < 5000 && !A.ready('jet:' + id); n++) { A.step(); await turn(); } }
  const left = all.filter(id => A.ready('jet:' + id)); check('looking along nine keeps the last six and the one on show', left.length >= 6 && left.length <= 7 && left.includes('st44') && left.includes(all.at(-1)), left.join(' '));
  const first = buildAircraft('st44'); A.trim(1, 'st44'); check('taking off keeps the one flown', buildAircraft('st44') === first && !A.ready('jet:vt70') && all.filter(id => A.ready('jet:' + id)).length <= 2);
  A.want('jet:vt70', () => aircraftAhead('vt70', jet), true); for (n = 0; n < 5000 && !A.ready('jet:vt70'); n++) { A.step(); await turn(); } check('one let go is built again when it is wanted', A.ready('jet:vt70') && buildAircraft('vt70').id === 'vt70', `${n} frames`); }
say(fails ? `${fails} checks FAILED` : 'all checks passed'); P.exit(fails ? 1 : 0);
