// What only the CD-33 Larkspur and the GW-34 Riptide promise: wings that fold on a deck with all that sits on them, foreplanes that hang on a
// friend too, a mouth with a rounded lip. Plain Node.   node tools/cdgwtest.node.mjs
import * as THREE from 'three';
import { buildAircraft, poseOf, anchorNow, carried } from '../src/aircraft/index.js';
import { tankPlace } from '../src/aircraft/tanks.js';
let good = 0, bad = 0;
const ok = (c, what, more = '') => { if (c) good++; else { bad++; console.log('FAIL', what, more); } };
const M = buildAircraft('gw34'), rest = poseOf(M, { gear: 1, fold: 0 }), up = poseOf(M, { gear: 1, fold: 1 }), P = (p, pose) => anchorNow(M, pose, p, new THREE.Vector3());
const box = (name, pose) => { const m = M.moverByName[name], c = carried(M, m, pose), g = c.geo.clone(); g.computeBoundingBox(); return g.boundingBox.translate(c.at); };
for (const s of ['R', 'L']) {
  const side = s === 'R' ? 1 : -1, tip = M.anchors.wingtips[s === 'R' ? 0 : 1], a = P(tip, rest), b = P(tip, up);
  ok(Math.abs(a.x - side * 5.8) < 0.01, `wing ${s} lies out when it is not folded`, a.x);
  ok(b.y > 1.8 && b.y < 2.6 && Math.abs(b.x) < 3.3 && b.x * side > 1.8, `folded, its tip stands over the inner wing`, b.toArray().map(v => v.toFixed(2)));
  for (const n of ['aileron', 'slatOut']) { const q = box(n + s, up); ok(M.moverByName[n + s].parent === 'outer' + s && q.min.y > -0.6 && q.max.y > 1.2, `${n}${s} goes up with it`, q.min.y.toFixed(2) + ' to ' + q.max.y.toFixed(2)); }
  // (clear of the V tail, whose root stands at z 4 and further back; and of the canopy)
  const w = box('outer' + s, up); ok(w.max.z < 3.9, 'the folded wing stands clear of the tail', w.max.z.toFixed(2)); ok(Math.min(Math.abs(w.min.x), Math.abs(w.max.x)) > 1.5, '...and of the body', w.min.x.toFixed(2) + ' ' + w.max.x.toFixed(2));
}
ok(M.anchors.rails.every(r => r.on), 'every missile hangs on the outer wing and rides it'); ok(tankPlace(M).x + 0.29 < 3.3, 'the drop tank hangs inside the fold', tankPlace(M).x);
ok(Math.abs(up.outerR) > 1.6 && Math.abs(rest.outerR ?? 0) < 1e-6, 'the fold turns past upright, and is shut in flight', up.outerR);
for (const plain of [false, true]) { const C = buildAircraft('cd33', { plain }), hang = poseOf(C, { gear: 1 }).foreplaneR, fly = poseOf(C, { gear: 0 }).foreplaneR; ok(hang < -0.08 && Math.abs(fly) < 1e-6, `the Larkspur's foreplanes hang with the wheels down${plain ? ', on a friend too' : ''}`, `${hang} ${fly}`); }
console.log(`cdgw: ${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
