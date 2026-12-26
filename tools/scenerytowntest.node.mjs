// The harbour towns, their roads and their trees, without a browser: that everything stands on the ground it should,
// and what it costs to draw. usage: node tools/scenerytowntest.node.mjs
import { buildIslands, findBase, heightAt, levelPad, findHeadland } from '../src/island-shape.js';
import { FIELD, layoutBase, builder } from '../src/base.js';
import { TOWNS, PAD, QUAY, SEGS, dredge, frontAt, frameOf, spotOf, roadSegments, buildQuay } from '../src/town.js';
import { planTown, mapJobs, shadowJobs, MAP } from '../src/town-plan.js';
import { FAR, townShapes, townJobs, townCasts } from '../src/town-near.js';
import { townLamps, gleams } from '../src/town-lamps.js';
import { treeCells, groundTexture } from '../src/trees.js';

let fails = 0;
const check = (ok, what, more = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${more ? ' (' + more + ')' : ''}`); if (!ok) fails++; };

const islands = buildIslands(), big = islands[0], spot = findBase(big), field = layoutBase(spot);
for (const [fu, fv, fl, fw] of FIELD.flat) { const m = field.at(fu, fv); levelPad(big, m.x - big.x, m.z - big.z, spot.heading, spot.height, fl, fw, FIELD.skirt); }
const baseWas = heightAt(islands, spot.x, spot.z), lightWas = islands.slice(0, 2).map(i => findHeadland(i, 8));
for (const t of TOWNS) {
  const isl = islands.find(s => s.name === t.island), f = frameOf(t), mid = spotOf(t, 0, PAD.mid);
  levelPad(isl, mid.x - isl.x, mid.z - isl.z, Math.atan2(f.az, f.ax), t.height, PAD.along, PAD.across, PAD.skirt); dredge(isl, t);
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
  // the plan: every house by a street and on nobody else's ground
  planTown(t, ground); const P = t.plan, corners = h => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const x = a * (h.w / 2 - 0.6), z = b * (h.d / 2 - 0.6); return [h.u + x * h.c - z * h.s, h.v + x * h.s + z * h.c]; });
  const inside = (h, [u, v]) => { const x = u - h.u, z = v - h.v; return Math.abs(x * h.c + z * h.s) < h.w / 2 - 0.6 && Math.abs(z * h.c - x * h.s) < h.d / 2 - 0.6; };
  let clash = 0, onStreet = 0, hang = 0;
  for (const h of P.houses) {
    for (const q of P.houses) if (q !== h && Math.hypot(q.u - h.u, q.v - h.v) < 16 && corners(h).some(p => inside(q, p))) { clash++; break; }
    if (corners(h).some(([u, v]) => P.streets.some(s => s.pts.some((p, i) => { if (!i) return false; const [a, b] = s.pts[i - 1], du = p[0] - a, dv = p[1] - b, k = Math.min(1, Math.max(0, ((u - a) * du + (v - b) * dv) / (du * du + dv * dv))); return Math.hypot(u - a - du * k, v - b - dv * k) < s.half - 0.2; })))) onStreet++;
    if (corners(h).some(([u, v]) => ground(u, v) < h.g - 2.9 || ground(u, v) > h.g + 2.2)) hang++;
  }
  check(P.houses.length > 220 && !clash && onStreet < 2 && !hang, `${t.name}: houses beside the streets, none in another or in the road or in the air`, `${P.houses.length} houses, ${P.streets.length} streets, ${clash} ${onStreet} ${hang}`);
  const kinds = new Set(P.houses.map(h => `${h.roof}${h.kind}${h.floors}${h.gable}${h.dormers}${h.chimneys}`)).size; check(kinds > 60, `${t.name}: hardly two houses alike`, `${kinds} sorts`);
  const out = [];
  for (const far of [false, true]) {
    const b = builder(), T = townShapes(b, t); let most = 0, cpu = 0;
    for (const j of townJobs(b, T, t, ground, buildQuay, far)) { const c = process.cpuUsage().user; j(); const d = (process.cpuUsage().user - c) / 1000; most = Math.max(most, d); cpu += d; }
    T.pad(); const tris = b.idx.length / 3, nv = b.pos.length / 3;
    let top = 0, bad = 0; for (let i = 0; i < nv; i++) { const y = b.pos[i * 3 + 1]; if (!isFinite(y + b.nor[i * 3] + b.tint[i * 4] + T.own[i * 4] + T.own[i * 4 + 3])) bad++; if (T.own[i * 4 + 3] !== 5.5) top = Math.max(top, y - over(b.pos[i * 3], b.pos[i * 3 + 2])); }
    check(!bad && T.own.length === nv * 4 && b.tint.length === nv * 4 && b.idx.every(i => i < nv), `${t.name}${far ? ', far off' : ''}: a whole mesh`, `${tris} triangles, ${nv} corners, ${cpu.toFixed(0)} ms in pieces, the longest ${most.toFixed(1)}`);
    out.push(tris); if (!far) check(top < 47, `${t.name}: nothing stands taller than the jet can be held clear of`, `${top.toFixed(0)} m above what is under it`);
  }
  check(out[0] < 42000 && out[1] < 9000, `${t.name}: near and far`, `${out.join(' and ')} triangles, changing at ${FAR} m`);
  check(t.moored.length > 20 && t.moored.every(q => ground(q.u, q.v) <= 0), `${t.name}: its boats are afloat`, `${t.moored.length}`);
  // the map of shadows, streets and lamplight
  const map = new Uint8Array(MAP.w * MAP.h * 4); for (const j of mapJobs(t, map)) j(); for (const j of shadowJobs(map, townCasts(t), { u: 0.6, v: -0.8, tan: 1.1 })) j();
  const at = (u, v) => { const o = (Math.floor((v - MAP.v) / MAP.cell) * MAP.w + Math.floor((u - MAP.u) / MAP.cell)) * 4; return [...map.slice(o, o + 4)]; };
  const mid2 = P.streets[2].pts.filter((_, i) => i % 4 === 2).map(p => at(...p)); let shaded = 0; for (const h of P.houses) { const L = h.d / 2 + 2; if (at(h.u - 0.6 * L * 1.2, h.v + 0.8 * L * 1.2)[0] < 90) shaded++; }
  check(mid2.every(q => q[2] < 96 && q[3] < 256) && at(-300, -60)[0] === 255 && shaded > P.houses.length * 0.7, `${t.name}: streets, and every house's shadow away from the sun`, `${shaded} of ${P.houses.length}`);
  const lamps = townLamps(t, ground);
  check(lamps.length > 60 && lamps.length < 220 && lamps.every(l => l.length === 9 && l.every(isFinite) && l[1] < 60 + over(l[0], l[2])), `${t.name}: lamps`, `${lamps.length}, ${gleams(lamps, over).length} with a gleam on the water`);
}
const cells = treeCells();
check(cells.length > 5000 && cells.length * 2 < 19300, 'the trees\' places', `${cells.length}, ${cells.length * 2} triangles at the very most (19,300 until round 15)`);
let t0 = performance.now(); const tex = groundTexture(big, null, 1), ms = performance.now() - t0;
check(tex.image.data.length === (big.n + 1) ** 2 * 2, 'the ground, as the trees ask for it', `${(tex.image.data.byteLength / 1024).toFixed(0)} KB, ${ms.toFixed(1)} ms`);
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
