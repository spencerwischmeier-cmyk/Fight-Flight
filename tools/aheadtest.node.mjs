// Work done a step a frame (src/ahead.js): an aircraft built in stages is the aircraft built at once, one step a call,
// what is wanted now goes first, and asking for something half done finishes it.
import * as THREE from 'three';
import { Ahead, aircraftAhead } from '../src/ahead.js';
import { friendAhead } from '../src/ahead.js';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { buildAhead, buildAircraft } from '../src/aircraft/index.js';
let fails = 0;
const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const mats = { skin: new THREE.Material() }, jet = { mats, glow: null };
{
  const A = new Ahead(), log = [];
  const count = (k, n) => function* () { for (let i = 0; i < n; i++) { log.push(k + i); yield; } };
  A.want('slow', count('s', 3)); A.want('fast', count('f', 2), true);
  A.step(); A.step(); A.step();
  check('what is wanted now goes first, a step a frame', log.join() === 'f0,f1' && A.ready('fast') && !A.ready('slow'));
  for (let i = 0; i < 40; i++) A.step();
  check('...and the rest follows in its own time', log.join() === 'f0,f1,s0,s1,s2' && A.ready('slow') && A.want('slow') === true);
  A.want('x', count('x', 2)); A.want('y', count('y', 2)); A.want('y', null, true); log.length = 0; A.step();
  check('something already waiting can be hurried', log[0] === 'y0' && !log.includes('x0'));      // (as many of its steps as fit in the frame's few milliseconds: round 30)
  { const B = new Ahead(), l = []; B.want('ship', function* () { for (let k = 0; k < 90; k++) { l.push(k); const t = performance.now(); while (performance.now() - t < 0.5); yield; } }); let n = 0; while (!B.ready('ship') && n < 400) { B.step(true); n++; } check('behind an opaque page as much of it as fits is done each frame', n < 40, `${n} frames for ninety steps`); }
  A.want('bad', function* () { throw new Error('no'); }, true); const w = console.warn; console.warn = () => {}; A.step(); console.warn = w;
  check('a step that fails does not hold up the rest', A.ready('bad'));
}
{
  const A = new Ahead(), took = []; let n = 0;
  A.want('jet:dl9', () => aircraftAhead('dl9', jet), true);
  while (!A.ready('jet:dl9') && n++ < 200) { const t = performance.now(); A.step(); took.push(Math.round(performance.now() - t)); }
  const all = took.reduce((a, b) => a + b, 0), most = Math.max(...took);
  check('an aircraft takes several short steps', n >= 5 && n <= 150, `${took.join(', ')} ms: ${all} in all, the longest ${most}`);
  const m = buildAircraft('dl9'); check('...and is then there at once', m.id === 'dl9' && m.triangles > 5000 && m.movers.length > 3);
}
{
  buildAhead('cj3'); const a = buildAircraft('cj3');
  check('one asked for half way through is finished there and then, whole', a.id === 'cj3' && !!a.parts.skin && a.anchors.gear.length >= 3 && buildAhead('cj3') && buildAircraft('cj3') === a);
}
{
  // a friend's shapes made behind the title: the first one of a flight then finds its close shape waiting
  const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
  combat.setEnabled(false);
  const A = new Ahead(); let n = 0;
  A.want('friend:tb12', () => friendAhead('tb12', combat, {}), true);
  while (!A.ready('friend:tb12') && n++ < 1500) A.step();
  const [f] = combat.spawnFriends(1, { aircraft: 'tb12' }), M = combat.friendMids;
  check("a friend's far and close shapes are there before it is", !!f && !M.job && M.mesh(f, f.aircraft, f.pos) === M.kinds.tb12.mesh && !!M.kinds.tb12.mesh, `${n} frames`);
}
console.log(fails ? `${fails} checks FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
