// The stand-ins of missions 36 to 40 (tools/mouthstest.node.mjs asks for them through tools/mouthspilots.mjs, whose tools these are).
import { cave, caveAt, floorAt, roofAt, LONG } from '../src/areas/delta-cave.js';
export function veilPilots(T) {
  const { toward, inp, c, f, M, P, near, jets, dog, go, hills, strafe, pick, fire, skill, MID, G, along, clamp } = T, by = {};
  const W = (x, z, y) => ({ x: x + MID, y, z: z + MID });
  // along the hall's own line, so far ahead as he is quick
  const hall = (up = 0.52, side = 0) => { const s = cave.s + 120 + f.speed * 0.85, p = caveAt(Math.min(s, LONG + 400), side), y = floorAt(s) + up * (roofAt(Math.min(s, LONG), 0) - floorAt(Math.min(s, LONG))), a = toward(W(p.x, p.z, y)); inp.brake = f.speed > 215 || Math.abs(a.ex) > 0.3 ? 1 : 0; return a; };
  by['the-long-veil'] = how => {
    const J = M().job, run = M().run, n = run.phase, slowly = skill().stick < 0.7;
    if (cave.inside && cave.s > -60) {
      const e = n === 3 ? near(J.stores.filter(r => !r.dead && r.e.pos.z < P.z - 60).map(r => r.e), P) : n === 4 && !J.furnace.shut && J.furnace.e.pos.z < P.z - 80 ? J.furnace.e : null; if (e) { pick(e); if (c.locked) fire(); } const a = hall(); if (e) { const d = e.pos.distanceTo(P); if (d < 900 && d > 220) { const b = toward(e.pos); inp.gun = Math.hypot(b.ex, b.ey) < 0.07; if (Math.abs(b.ex) > 0.25) hall(); } } if (n === 5) { inp.boost = Math.abs(a.ex) < 0.35 && how !== 'proud' ? 1 : 0; inp.brake = 0; } return;
    }
    if (n === 0) { along(J.constructor.UP); return; }
    if (n === 1) { const e = near(J.pool.filter(r => !r.dead).map(r => r.e), P); if (e) strafe(e); else { const h = near(jets(), P); if (h) { dog(h); hills(60); } else { go(M().goal, 900); hills(); } } return; }
    if (n >= 5) { go(M().marks[0] ?? { x: P.x + 3000, z: P.z + 6000 }, 600); hills(); return; }
    const j = near(jets(), P, 1800); if (j && J.leg === 'round') { dog(j); hills(); return; }
    // round to the river, and in: on the line of the hall, 150 m up, slowly
    const at0 = W(-5200, -11182, 162), d = Math.hypot(at0.x - P.x, at0.z - P.z); if (J.leg === 'round') { const a = go(W(-4150, -8950, 230), 330); if (a.d < 2500) inp.boost = 0; hills(120); return; }
    const u = Math.max(0, d - 700), aim = W(-5200 + u * 0.24, -11182 + Math.max(0, d - 700) * 0.97, 162 + u * 0.05), a = toward(d > 1000 ? aim : at0); inp.boost = 0; inp.brake = f.speed > (slowly ? 190 : 230) || Math.abs(a.ex) > 0.35 ? 1 : 0; void how;
  };
  return by;
}
