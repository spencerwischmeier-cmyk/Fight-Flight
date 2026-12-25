// Work done a step a frame (src/ahead.js): an aircraft built in stages is the aircraft built at once, one step a call,
// what is wanted now goes first, and asking for something half done finishes it.
import * as THREE from 'three';
import { Ahead, aircraftAhead } from '../src/ahead.js';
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
  check('something already waiting can be hurried', log.join() === 'y0');
  A.want('bad', function* () { throw new Error('no'); }, true); const w = console.warn; console.warn = () => {}; A.step(); console.warn = w;
  check('a step that fails does not hold up the rest', A.ready('bad'));
}
{
  const A = new Ahead(), took = []; let n = 0;
  A.want('jet:dl9', () => aircraftAhead('dl9', jet), true);
  while (!A.ready('jet:dl9') && n++ < 50) { const t = performance.now(); A.step(); took.push(Math.round(performance.now() - t)); }
  const all = took.reduce((a, b) => a + b, 0), most = Math.max(...took);
  check('an aircraft takes five to seven steps', n >= 5 && n <= 7, `${took.join(', ')} ms: ${all} in all, the longest ${most}`);
  const m = buildAircraft('dl9'); check('...and is then there at once', m.id === 'dl9' && m.triangles > 5000 && m.movers.length > 3);
}
{
  buildAhead('cj3'); const a = buildAircraft('cj3');
  check('one asked for half way through is finished there and then, whole', a.id === 'cj3' && !!a.parts.skin && a.anchors.gear.length >= 3 && buildAhead('cj3') && buildAircraft('cj3') === a);
}
console.log(fails ? `${fails} checks FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
