// The viaduct on Harrow (src/viaduct.js): that it stands on the ground it was laid out for, that he is held over it, and what it costs. usage: node tools/viaducttest.node.mjs
import { buildIslands, heightAt } from '../src/island-shape.js';
import { wear } from '../src/land-worn.js';
import { builder } from '../src/base.js';
import { VIADUCT as V, TOP, rise, buildViaduct, viaductLamps, stoneTop } from '../src/viaduct.js';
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
// (round 23: solid for missiles, rounds and wrecks, open under its arches)
const R9 = (198 * 198 + 34 * 34) / 68, arc = (m, off = 0) => { const a = m / R9; return [V.x + (R9 + off) * Math.cos(a) - (R9 - 34), V.z + (R9 + off) * Math.sin(a)]; }, inside = (m, y, off = 0) => { const [x, z] = arc(m, off); return stoneTop(x, z, y) > y; };
const bay9 = 2 * R9 * Math.asin(198 / R9) / 19;
check(inside(0, TOP) && inside(100, TOP - 1) && inside(bay9 / 2, 20) && inside(-bay9 / 2, 12), 'deck and piers stop what flies into them');
check(!inside(0, 20) && !inside(bay9, 30) && !inside(0, TOP + 3) && !inside(0, TOP, 14) && !inside(0, TOP, -14), 'its arches are open, and so is the air over it and beside it');
{ let met = 0, all = 0; for (let m = -150; m <= 150; m += 3) for (let from = 0; from < 15; from += 5) { all++; let hit = false; for (let q = -60 + from; q < 60; q += 9) { const [x, z] = arc(m, q); if (stoneTop(x, z, TOP - 1)) hit = true; } if (hit) met++; } check(met === all, `nothing that goes nine metres at a time gets through the deck (${met} of ${all})`); }
{ // (and by the fight's own rule for a missile: src/hits.js)
  const { rockAhead } = await import('../src/hits.js'), V3 = (await import('three')).Vector3, C = { ground: land, arch: (x, y, z) => stoneTop(x, z, y) > y };
  const fly = (m, y) => { const [x, z] = arc(m, 120), [x1, z1] = arc(m, -60), M = { pos: new V3(x, y, z), dir: new V3(x1 - x, 0, z1 - z).normalize() }; for (let k = 0; k < 9; k++) if (rockAhead(C, M, 15)) return Math.hypot(...[arc(m)].map(([a, b]) => Math.hypot(M.pos.x - a, M.pos.z - b))); return -1; };
  const hit = [0, 21, 60, -90].map(m => fly(m, TOP - 1)), under = fly(0, 22); check(hit.every(d => d >= 0 && d < 16), `a missile at the deck bursts on it (${hit.map(d => d.toFixed(0))} m from its middle line)`); check(under < 0, 'and one aimed through an arch comes out on the other side'); }
process.exit(fails ? 1 : 0);
