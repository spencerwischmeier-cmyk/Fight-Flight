// Boats on water, never aground; birds, cars, beams and smoke where they belong; all of it within its budget. No graphics.
// usage: node tools/scenerylifetest.node.mjs
import { buildIslands, heightAt } from '../src/island-shape.js';
import { MOVERS, FLOCKS, moverAt, solidArrays, softArrays, carLengths } from '../src/life.js';
import { TOWNS } from '../src/town.js';

let fails = 0;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
const islands = buildIslands(), over = (x, z) => heightAt(islands, x, z);

for (const [k, m] of MOVERS.entries()) {
  const room = m.kind === 'ferry' ? 130 : 60, round = 6.2831853 * Math.hypot(m.ax, m.az) / m.speed;
  let worst = 0, where = null, fast = 0, slow = 1e9, last = moverAt(m, 0), turn = 0, way = null;
  for (let i = 1; i <= 1440; i++) {
    const p = moverAt(m, round * i / 1440);
    for (let a = 0; a < 6.28; a += 0.785) { const h = over(p.x + Math.cos(a) * room, p.z + Math.sin(a) * room); if (h > worst) { worst = h; where = p; } }
    const v = Math.hypot(p.x - last.x, p.z - last.z) / (round / 1440); fast = Math.max(fast, v); slow = Math.min(slow, v); last = p;
    const w = Math.atan2(p.wz, p.wx); if (way !== null) turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(w - way), Math.cos(w - way))) / (round / 1440)); way = w;
  }
  check(worst === 0, `${m.kind} ${k} has ${room} m of water all the way round${worst ? ` (ground ${worst.toFixed(1)} m at ${Math.round(where.x)}, ${Math.round(where.z)})` : ''}, ${slow.toFixed(1)} to ${fast.toFixed(1)} m/s`);
  check(turn < 0.12, `${m.kind} ${k} turns gently (${(turn * 57.3).toFixed(1)} degrees a second at most)`);
}
for (const f of FLOCKS) if (f.of == null) { const h = Math.max(...[[0, 0], [150, 0], [-150, 0], [0, 150], [0, -150]].map(([a, b]) => over(f.x + a, f.z + b))); check(h > 40 && f.y + 60 > h - 40, `the flock at ${f.x}, ${f.z} has a cliff under it (${Math.round(h)} m, birds round ${f.y})`); }
const roads = TOWNS.flatMap(t => t.roads), cars = carLengths(roads, over);
check(cars.every(c => c.y0 > 0 && c.y1 > 0 && Math.abs(c.y1 - c.y0) < 40), `${cars.length} lengths of road for cars, all on land, none like a wall`);
const solid = solidArrays(), soft = softArrays({ heightAt: over, roads, lighthouses: [1, 2, 3, 4].map(k => ({ x: k, y: 20, z: k })), chimneys: [{ x: 1, y: 1, z: 1, size: 5 }, { x: 1, y: 1, z: 1, size: 5 }] });
const tri = (solid.position.length + soft.position.length) / 9;
check(tri <= 6000, `${tri} triangles in two draw calls (limit 6,000)`);
for (const [name, A] of [['solid', solid], ['soft', soft]]) check(Object.entries(A).every(([k, a]) => a.length === A.position.length / 3 * (k === 'position' || k === 'normal' ? 3 : 4) && a.every(Number.isFinite)), `${name}: every corner has its numbers`);
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
