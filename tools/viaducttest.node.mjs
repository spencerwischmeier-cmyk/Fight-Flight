// The viaduct on Harrow (src/viaduct.js): that it stands on the ground it was laid out for, that he is held over it, and what it costs. usage: node tools/viaducttest.node.mjs
import { buildIslands, heightAt } from '../src/island-shape.js';
import { wear } from '../src/land-worn.js';
import { builder } from '../src/base.js';
import { VIADUCT as V, TOP, rise, buildViaduct, viaductLamps } from '../src/viaduct.js';
let fails = 0; const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
const islands = buildIslands(); islands.forEach(s => wear(s)); const land = (x, z) => heightAt(islands, x, z);
const b = builder(), own = buildViaduct(b, land), tri = b.idx.length / 3, far = b.coarse / 3;
check(own.length / 4 === b.pos.length / 3 && b.tint.length / 4 === b.pos.length / 3, 'every corner has its four lists');
check(tri < 4600 && b.pos.length / 3 < 65536, `${tri} triangles near by, ${far} from afar`);
check([...b.pos].every(Number.isFinite) && Math.max(...b.idx) < b.pos.length / 3, 'every number is one');
const ends = [-198, 198].map(v => land(V.x, V.z + v)); check(ends.every(h => h > TOP - 5 && h < TOP + 9), `both ends meet the hillside (${ends.map(h => h.toFixed(0))} m, the bed at ${TOP})`);
let low = 1e9; for (let v = -150; v <= 150; v += 10) low = Math.min(low, land(V.x + 34, V.z + v)); check(low < 9, `the cove under it lies at ${low.toFixed(0)} m`);
const G = (x, z) => Math.max(land(x, z), rise(x, z)); let least = 1e9, steepest = 0;
for (let v = -190; v <= 190; v += 5) { const u = Math.sqrt(593.5 ** 2 - v * v) - 559.5; least = Math.min(least, G(V.x + u, V.z + v) + 40 - TOP - 1.3); }          // (the least height he is ever held at over ground is 40 m)
for (let v = -200; v <= 200; v += 20) for (let u = -260; u <= 280; u += 5) { const a = rise(V.x + u, V.z + v), q = rise(V.x + u + 5, V.z + v); steepest = Math.max(steepest, Math.abs(q - a) / 5); }
check(least > 8, `at his lowest he passes ${least.toFixed(1)} m over the parapet`); check(steepest < 0.25, `and is lifted there on a slope of ${steepest.toFixed(2)}`);
check(rise(V.x + 300, V.z) === 0 && rise(V.x, V.z + 420) === 0, 'and nowhere else');
check(viaductLamps().every(l => l.length === 9 && l.every(Number.isFinite) && l[1] > TOP + 1.9 && l[1] < TOP + 3.5 && land(l[0], l[2]) < TOP), 'its red lamps stand on its piers');
process.exit(fails ? 1 : 0);
