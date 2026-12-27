// The outcrops inland (src/crags.js): how many, how dear, on what ground, and clear of whatever people and missions have stood there. usage: node tools/torstest.node.mjs
import { buildIslands, findBase, levelPad, heightAt } from '../src/island-shape.js';
import { FIELD, layoutBase, builder } from '../src/base.js';
import { TOWNS, PAD, frameOf, spotOf } from '../src/town.js';
import { VILLAGES } from '../src/town-villages.js';
import { wear } from '../src/land-worn.js';
import { TORS, torsOn, buildTors } from '../src/crags.js';
import { placesOn } from './landplaces.mjs';
let fails = 0; const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
const islands = buildIslands(), big = islands.find(s => s.name === 'Harrow'), spot = findBase(big), field = layoutBase(spot), over = (x, z) => heightAt(islands, x, z);
for (const [u, v, l, w] of FIELD.flat) { const m = field.at(u, v); levelPad(big, m.x - big.x, m.z - big.z, spot.heading, spot.height, l, w, FIELD.skirt); }
for (const t of TOWNS) { const isl = islands.find(s => s.name === t.island), m = spotOf(t, 0, PAD.mid), f = frameOf(t); levelPad(isl, m.x - isl.x, m.z - isl.z, Math.atan2(f.az, f.ax), t.height, PAD.along, PAD.across, PAD.skirt); }
islands.forEach(s => wear(s));
for (const name of Object.keys(TORS.most)) {
  const isl = islands.find(s => s.name === name), tors = torsOn(isl, { spot: isl === big ? spot : null, towns: TOWNS.filter(t => t.island === name), villages: VILLAGES.filter(t => t.island === name) }), B = builder(); buildTors(B, isl, tors, TORS.stone, over);
  const near = []; for (const [x, z] of placesOn(isl)) for (const t of tors) if (Math.hypot(t.x - x, t.z - z) < 90) near.push([Math.round(isl.x + x), Math.round(isl.z + z)]);
  check(tors.length >= 0.6 * TORS.most[name], `${name}: ${tors.length} outcrops, ${tors.filter(t => over(isl.x + t.x, isl.z + t.z) < 300).length} of them under 300 m`);
  check(B.idx.length / 3 < 9000 && B.pos.length / 3 < 30000, `${B.idx.length / 3} triangles, ${B.pos.length / 3} corners`); check(!near.length, `none within 90 m of a place where a mission stands something ${JSON.stringify(near)}`);
  let bare = 0, low = 0; for (let i = 0; i < B.pos.length; i += 3) { const d = B.pos[i + 1] - over(B.pos[i], B.pos[i + 2]); if (d > 24) bare++; if (!Number.isFinite(d)) low++; } check(!low && bare < B.pos.length / 3 * 0.01, `they stand on the ground, no corner lost (${bare} more than 24 m over it)`);
}
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
