// The stand-in pilots of LAND's two missions: 61 Rush Hour, 64 The Extension Cord (tools/act7pilots.mjs)
import { WAY } from '../src/mission-rushhour.js';
import { shore } from '../src/areas/city-plan.js';
export function pilots(T) {
  const { c, f, P, inp, toward, fire, M, G, s1, wrap, clamp, MID } = T, job = () => M().job, at = (x, z, y) => ({ x: P.x + wrap(MID + x - P.x), y, z: P.z + wrap(MID + z - P.z) });
  // down a street: at a point that runs before him along the way, the brake on before a corner
  const drive = j => { const k = j.cab, spd = c.player.speed, m = j.map(P, {}), ahead = clamp(spd * 1.5, 230, 420), side = Math.abs((m.x - k.x) * k.az - (m.z - k.z) * k.ax); let x, z; if (k.d > ahead) { x = k.x - k.ax * (k.d - ahead); z = k.z - k.az * (k.d - ahead); } else { x = k.x + k.bx * (ahead - Math.max(0, k.d)); z = k.z + k.bz * (ahead - Math.max(0, k.d)); }
    // (round the needle on its right)
    { const dx = x + 1500, dz = z + 3000, d = Math.hypot(dx, dz); if (d < 190) { const r = Math.hypot(k.bx, k.bz) || 1; x += -k.bz / r * 130; z += k.bx / r * 130; } }
    void side; const a = toward(at(x, z, 120)), fast = k.turn && k.d < 1000 ? 150 : 215; inp.boost = spd < fast - 20 ? 0.6 : 0; inp.brake = spd > fast ? 1 : 0; inp.highG = Math.abs(a.ex) > 0.5; return a; };
  const rush = how => { const j = job(), n = j?.phase ?? 0; if (!j || n <= 0) { toward(at(-1650, M().run ? Math.min(j ? j.map(P, {}).z - 900 : 3000, 3850) : 3000, 95)); inp.boost = 0; return; }
    if (n === 1) { if (how === 'high') { T.any(); return; } const g = j.guns.filter(q => !q.dead && j.far(q.e.pos) < 2600).sort((a, b) => j.far(a.e.pos) - j.far(b.e.pos))[0]; if (!j.cab.on) { toward(at(-1500, -600, 120)); return; } drive(j); if (g && c.target !== g.e && T.pick) T.pick(g.e); fire?.(g?.e); return; }
    if (n === 2) { const m = j.map(P, {}), wet = shore(m.x, m.z) > 0, e = T.near(T.jets(), P, 5000); if (how === 'careless' ? e : wet && m.z > 500 && e) { T.dog(e); T.hills(); if (how !== 'careless') { const q = j.map(e.pos, {}); if (shore(q.x, q.z) < 60) { inp.gun = false; inp.fire = false; inp.missile = false; toward(at(-900, 2600, 700)); } } } else { toward(at(-1000, 2400, Math.max(300, P.y))); inp.boost = 1; T.hills(); } return; }
    toward(at(-1000, 3000, 500)); };
  void f; void G; void WAY; return { 'rush-hour': rush };
}
