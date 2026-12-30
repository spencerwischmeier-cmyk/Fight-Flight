// The stand-in pilots of 65 and 69 (WORKS; tools/act7pilots.mjs calls them)
import { COURSE } from '../src/mission-speedlimit.js';
export function pilots(T) {
  const { near, jets, dog, go, hills, strafe, toward, inp, P, M, f, s1, skill, clamp } = T, by = {}, A = {}, k = () => skill().stick;
  // along the arrows: he looks a second ahead, brakes when they turn red (a slow hand sooner, and he never goes as fast)
  by['speed-limit'] = how => {
    const J = M().job, n = M().run.phase; inp.boost = 0; inp.brake = 0;
    if (n < 2) { const v = f.speed, s = J.ps, look = clamp(v * (how === 'careless' ? 1.9 : 1.15), 130, 420); J._way(s + look, A); const p = J.world(A.x, A.z, A.y); toward({ x: P.x + T.wrap(p.x - P.x), y: p.y, z: P.z + T.wrap(p.z - P.z) }); const slow = k() < 0.7, top = slow ? 215 : k() < 0.9 ? 250 : 320, need = s < 0 ? top : Math.min(top, COURSE.pace(s + v * 0.5, top, (slow ? 34 : 50) * (how === 'careless' ? 2 : 1), 26)); inp.boost = v < need - 12 ? 1 : 0; inp.brake = v > need + 10 ? 1 : 0; return; }
    if (n === 2) { const e = near(J.pack.filter(e => e.alive && !e.gone), P); if (e) { dog(e); hills(); } else { const m = M().marks[0]; if (m) { go(m, 520); hills(); } } return; }
    const m = M().marks[0]; if (m) toward({ x: m.x, y: m.y, z: m.z });
  };
  for (const id of Object.keys(by)) { const real = by[id], late = []; by[id] = how => { real(how); if (how !== 'thumb') return; late.push([inp.x, inp.y]); const q = late.length > 14 ? late.shift() : [0, 0], t = M().job.t; inp.x = clamp(q[0] + 0.18 * Math.sin(t * 2.1) + 0.10 * Math.sin(t * 5.3), -1, 1); inp.y = clamp(q[1] + 0.12 * Math.sin(t * 1.7 + 1) + 0.08 * Math.sin(t * 4.1), -1, 1); }; }
  void strafe; void s1; return by;
}
