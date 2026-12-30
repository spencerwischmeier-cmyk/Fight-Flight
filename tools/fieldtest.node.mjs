// Every airfield a country brings (AREA.base) can be taken off from and landed on, and every mission that begins on the ship has her near by, with water under her.
// (Acts 7 and 8 gave the way their runway lies in degrees where radians are read: the take-off began on the open sea.)   usage: node tools/fieldtest.node.mjs
import { ACTS, whole } from '../src/acts.js';
import { plan } from '../src/takeoff.js';
import { way } from '../src/landing.js';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const wheels = [[0, -2, -5], [1.5, -2, 2], [-1.5, -2, 2]];
const LANDS = { city: ['city-plan', 'city-shape', (P, x, z) => P.shore(x, z) > 0], charter: ['charter-plan', 'charter-shape', (P, x, z) => P.shore(x, z) > 0] };
for (const [id, [plans, shape, wet]] of Object.entries(LANDS)) {
  const P = await import(`../src/areas/${plans}.js`), S = await import(`../src/areas/${shape}.js`), b = P.BASE, H = (x, z) => S.height(x, z), c = Math.cos(b.heading), s = Math.sin(b.heading), y = b.height ?? H(b.x, b.z); let bad = 0, side = 0;
  for (let u = -b.length / 2; u <= b.length / 2; u += 25) for (const v of [-25, 0, 25]) { const x = b.x + c * u - s * v, z = b.z + s * u + c * v; if (wet(P, x, z) || Math.abs(H(x, z) - y) > 0.6) bad++; side++; }
  check(`${b.name}: dry and level from end to end, the way it is said to lie`, !bad, `${bad} of ${side} places are not`);
  const base = { ...b, y }, F = plan({ base, wheels, heightAt: H, stall: 80 }), p = F?.at(0, {}), q = F?.at(F.end * 0.7, {}), on = r => Math.abs(-(r.x - b.x) * s + (r.z - b.z) * c) < 5 && Math.abs((r.x - b.x) * c + (r.z - b.z) * s) < b.length / 2;
  check(`${b.name}: the take-off stands and rolls on the runway`, !!F && on(p) && on(q)); check(`${b.name}: there is a way down to it`, !!way(base, H));
}
for (const a of ACTS) if (a.cards || a.missions.some(m => !m.phases)) await whole(a.act);
const city = await import('../src/areas/city-plan.js'), { HALCYON } = await import('../src/mission-halcyon.js'); let n = 0;
for (const m of ACTS.flatMap(a => a.missions)) {
  if (m.from !== 'carrier') continue; n++; const S = m.ship, A = m.start?.at; check(`${m.name}: begins on the ship, and she is near where it begins`, !!S && !!A && Math.hypot(S.x - A.x, S.z - A.z) < 3000 && Math.hypot(S.x - A.x, S.z - A.z) > 300);
  if (m.area !== 'city') continue; const [gx, gz] = HALCYON[m.goal.island], dx = S.toward.x - S.x, dz = S.toward.z - S.z, l = Math.hypot(dx, dz); let least = 1e9; for (let t = 0; t <= 600; t += 20) for (const d of [-900, 0, 150]) { const k = S.speed * t + d; least = Math.min(least, city.shore(gx + S.x + dx / l * k, gz + S.z + dz / l * k)); }
  check(`${m.name}: ten minutes on she still has water, and is short of the Long One`, least > 300 && gz + S.z + dz / l * (S.speed * 600 + 150) > 4100, `${Math.round(least)} m from the shore at the least`);
}
const one = ACTS[6].missions[0]; check('act seven begins on the Morrow', one.from === 'carrier' && !!one.ship, `${n} missions begin on her`);
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
