// The harbour towns, their roads and their trees, without a browser: that everything stands on the ground it should,
// and what it costs to draw. usage: node tools/scenerytowntest.node.mjs
import { buildIslands, findBase, heightAt, levelPad, findHeadland } from '../src/island-shape.js';
import { FIELD, layoutBase, builder } from '../src/base.js';
import { TOWNS, PAD, QUAY, SEGS, FAR, frameOf, spotOf, roadSegments, buildTown, townLamps } from '../src/town.js';
import { treeCells, groundTexture } from '../src/trees.js';

let fails = 0;
const check = (ok, what, more = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${more ? ' (' + more + ')' : ''}`); if (!ok) fails++; };

const islands = buildIslands(), big = islands[0], spot = findBase(big), field = layoutBase(spot);
for (const [fu, fv, fl, fw] of FIELD.flat) { const m = field.at(fu, fv); levelPad(big, m.x - big.x, m.z - big.z, spot.heading, spot.height, fl, fw, FIELD.skirt); }
const baseWas = heightAt(islands, spot.x, spot.z), lightWas = islands.slice(0, 2).map(i => findHeadland(i, 8));
for (const t of TOWNS) {
  const isl = islands.find(s => s.name === t.island), f = frameOf(t), mid = spotOf(t, 0, PAD.mid);
  levelPad(isl, mid.x - isl.x, mid.z - isl.z, Math.atan2(f.az, f.ax), t.height, PAD.along, PAD.across, PAD.skirt);
}
check(heightAt(islands, spot.x, spot.z) === baseWas && baseWas === spot.height, 'the airfield is where it was');
const over = (x, z) => heightAt(islands, x, z);
for (const [k, t] of TOWNS.entries()) {
  const ground = (u, v) => { const p = spotOf(t, u, v); return over(p.x, p.z); };
  ground.world = over;
  const isl = islands.find(s => s.name === t.island);
  const f = frameOf(t);
  let level = 0, n = 0, sea = 0, m = 0;
  for (let u = -240; u <= 240; u += 40) { for (let v = 40; v <= 240; v += 40) { n++; if (Math.abs(ground(u, v) - t.height) < 1.5) level++; } for (const v of [QUAY.front - 30, QUAY.front - 110, QUAY.front - 200]) { m++; if (ground(u, v) < 1) sea++; } }
  check(level / n > 0.95, `${t.name}: level ground for the streets`, `${level} of ${n}`);
  check(sea / m > 0.9, `${t.name}: water in front of the quay`, `${sea} of ${m}`);
  check(isl && Math.abs(over(lightWas[k].x, lightWas[k].z) - lightWas[k].height) < 3, `${t.name}: the lighthouse still stands on its headland`);
  const segs = roadSegments(t);
  let dry = 0, steps = 0, steep = 0;
  for (const [x0, z0, x1, z1] of segs) { const L = Math.hypot(x1 - x0, z1 - z0); let was = null; for (let s = 0; s <= L; s += 20) { const h = over(x0 + (x1 - x0) * s / L, z0 + (z1 - z0) * s / L); steps++; if (h > 2) dry++; if (was != null) steep = Math.max(steep, Math.abs(h - was) / 20); was = h; } }
  check(segs.length <= SEGS && dry === steps, `${t.name}: the roads run on dry land`, `${segs.length} lengths, ${(steps * 20 / 1000).toFixed(1)} km, steepest ${(steep * 100).toFixed(0)}%`);
  const out = [];
  for (const far of [false, true]) {
    const b = builder(), t0 = performance.now();
    b.at(t.x, t.z, 0, f.ax, f.az); buildTown(b, t, ground, far);
    const ms = performance.now() - t0, tris = b.idx.length / 3, nv = b.pos.length / 3;
    let top = 0, bad = 0; for (let i = 0; i < nv; i++) { const y = b.pos[i * 3 + 1]; if (!isFinite(y)) bad++; top = Math.max(top, y - over(b.pos[i * 3], b.pos[i * 3 + 2])); }
    check(!bad && nv < 65536 && b.tint.length === nv * 4 && b.idx.every(i => i < nv), `${t.name}${far ? ', far off' : ''}: a whole mesh`, `${tris} triangles, ${ms.toFixed(1)} ms`);
    out.push(tris); if (!far) check(top < 47, `${t.name}: nothing stands taller than the jet can be held clear of`, `${top.toFixed(0)} m above what is under it`);
  }
  check(out[0] < 9000 && out[1] < out[0] / 3, `${t.name}: the far version is a third or less`, `${out.join(' and ')} triangles, changing at ${FAR} m`);
  const lamps = townLamps(t, ground);
  check(lamps.length > 60 && lamps.length < 200 && lamps.every(l => l.length === 9 && l.every(isFinite) && l[1] < 60 + over(l[0], l[2])), `${t.name}: lamps`, `${lamps.length}`);
}
const cells = treeCells();
check(cells.length > 5000 && cells.length * 2 < 19300, 'the trees\' places', `${cells.length}, ${cells.length * 2} triangles at the very most (19,300 until round 15)`);
let t0 = performance.now(); const tex = groundTexture(big, null, 1), ms = performance.now() - t0;
check(tex.image.data.length === (big.n + 1) ** 2 * 2, 'the ground, as the trees ask for it', `${(tex.image.data.byteLength / 1024).toFixed(0)} KB, ${ms.toFixed(1)} ms`);
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
