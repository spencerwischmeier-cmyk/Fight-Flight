// Boats on water, never aground; birds, cars, beams and smoke where they belong; all of it within its budget. No graphics.
// usage: node tools/scenerylifetest.node.mjs
import { buildIslands, heightAt } from '../src/island-shape.js';
import { MOVERS, FLOCKS, ROOKS, MILLS, moverAt, BERTH, solidArrays, softArrays, carLengths } from '../src/life.js';
import { TOWNS } from '../src/town.js';

let fails = 0;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
const islands = buildIslands(), over = (x, z) => heightAt(islands, x, z);

for (const [k, m] of MOVERS.entries()) {
  const room = { ferry: 130, coaster: 160, tanker: 180 }[m.kind] ?? 60, round = 6.2831853 * Math.hypot(m.ax, m.az) / m.speed;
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
check(ROOKS.every(([x, z]) => { const h = over(x, z), lean = Math.hypot(over(x + 30, z) - over(x - 30, z), over(x, z + 30) - over(x, z - 30)) / 60; if (!(h > 5 && lean < 0.5)) console.log('   ', x, z, h, lean); return h > 5 && lean < 0.5; }), 'the rooks sit on open ground, none on a wall');
for (const f of FLOCKS) if (f.of == null && !f.quay) { const h = Math.max(...[[0, 0], [150, 0], [-150, 0], [0, 150], [0, -150]].map(([a, b]) => over(f.x + a, f.z + b))); check(h > 40 && f.y + 60 > h - 40, `the flock at ${f.x}, ${f.z} has a cliff under it (${Math.round(h)} m, birds round ${f.y})`); }
{ // a carrier in the middle of the fishing ground ahead of the start, and one steaming through it: everybody keeps his distance, and nobody jumps
  let close = 1e9, jump = 0;
  for (const m of MOVERS.slice(8, 10)) { let was = null; for (let t = 0; t < 900; t += 0.5) { const ship = { x: m.x - 3000 + 8 * t, z: m.z + 60 }, p = moverAt(m, t, ship); close = Math.min(close, Math.hypot(p.x - ship.x, p.z - ship.z)); if (was && p.here) jump = Math.max(jump, Math.hypot(p.x - was.x, p.z - was.z)); was = p; } }
  check(close >= BERTH - 1 && jump < 12, `boats keep ${Math.round(close)} m from a carrier that steams through them (and move ${jump.toFixed(1)} m in half a second at most)`);
}
const roads = TOWNS.flatMap(t => t.roads), cars = carLengths(roads, over);
check(cars.every(c => c.y0 > 0 && c.y1 > 0 && Math.abs(c.y1 - c.y0) < 40), `${cars.length} lengths of road for cars, all on land, none like a wall`);
const mill = MILLS.map(([x, z]) => over(x, z)); check(mill.every(y => y > 40), `the mills stand on the hill (${mill.map(Math.round).join(', ')} m)`);
const solid = solidArrays({ heightAt: over, roads }), soft = softArrays({ heightAt: over, roads, lighthouses: [1, 2, 3, 4].map(k => ({ x: k, y: 20, z: k })), chimneys: [{ x: 1, y: 1, z: 1, size: 5 }, { x: 1, y: 1, z: 1, size: 5 }], grid: TOWNS[0].roads });
const tri = (solid.position.length + soft.position.length) / 9;
check(tri <= 14100, `${tri} triangles in two draw calls (limit 14,100: 4,900 of them pylons, poles and wires, two a bar)`);
for (const [name, A] of [['solid', solid], ['soft', soft]]) check(Object.entries(A).every(([k, a]) => a.length === A.position.length / 3 * (k === 'position' || k === 'normal' ? 3 : 4) && a.every(Number.isFinite)), `${name}: every corner has its numbers`);
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
