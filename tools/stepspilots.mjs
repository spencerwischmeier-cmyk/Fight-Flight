// The stand-in pilots of the forty-fifth and forty-sixth (tools/act5pilots.mjs brings them): STEPS'
import { damOf, outOf } from '../src/areas/peaks-dams-plan.js';
export function pilots(T) {
  const { M, P, f, inp, toward, hills, near, jets, dog, pick, skill, G, MID, s1 } = T, by = {};
  // a place of a dam's own frame in the world
  const spot = (n, u, w, y) => { const D = damOf(n), [x, z] = outOf(D, u, w); return { x: x + MID, y, z: z + MID }; };
  // to and fro along a valley over something small, with the gun: to the one end, round, in on it level, past it to the other end
  function pass(key, e, ends, { high = 300, fall = 0.05, gun = 980, near: close = 190, aim = 0.03, level = 0 } = {}) {
    pick(e); if (s1.key !== key) { s1.key = key; s1.mode = 'out'; s1.end = Math.hypot(ends[0].x - P.x, ends[0].z - P.z) < Math.hypot(ends[1].x - P.x, ends[1].z - P.z) ? 0 : 1; }
    const q = e.pos, d = Math.hypot(q.x - P.x, q.z - P.z), t = d / 900;
    if (s1.mode === 'out') { const w = ends[s1.end], dw = Math.hypot(w.x - P.x, w.z - P.z), a = toward({ x: w.x, y: w.y + high, z: w.z }); inp.brake = dw < 1100 ? 1 : 0; inp.boost = dw > 2600 && Math.abs(a.ex) < 0.4 ? 1 : 0; if (dw < 480) s1.mode = 'in'; hills(120); return; }
    const a = toward({ x: q.x + (e.vel?.x ?? 0) * t, y: q.y + 1.2 + (d > 950 ? (d - 950) * fall : 0) + level, z: q.z + (e.vel?.z ?? 0) * t }); inp.brake = f.speed > 165 && Math.abs(a.ex) < 0.6 ? 1 : 0; inp.gun = d < gun && Math.hypot(a.ex, a.ey) < aim; const ahead = (q.x - P.x) * f.forward.x + (q.z - P.z) * f.forward.z;
    if (d < close || d < 900 && ahead < 0) { s1.mode = 'out'; s1.end ^= 1; } hills(24, Math.max(0, d - 200));
  }
  by.stepsPass = pass; const lake = (n, y) => { const D = damOf(n); return [spot(n, 0, -(skill().stick < 0.7 ? 2200 : 1900), D.crest + y), spot(n, 0, 1900, D.crest + y)]; };
  // Three Steps
  by['three-steps'] = how => {
    const J = M().job; if (!J) return; const n = J.phase; if (n < 0) { hills(); return; }
    if (n > 2) { const e = near(J.big.filter(e => e.alive && !J.leaving.has(e)), P) ?? near(jets(), P); if (e) { dog(e); hills(120); } else hills(); return; }
    const D = damOf(J.n ?? 1), W = J.wasp, B = J.boat;
    if (n === 2 && W && !W.dead && how !== 'boxes') { pass('wasp', W.e, [spot(3, -420, 760, D.crest + 60), spot(3, 420, 760, D.crest + 60)], { high: 40, fall: 0.03, aim: 0.04, close: 170 }); return; }
    if (n === 1 && B && !B.r.dead && B.seen && how !== 'boxes') { pass('boat', B.r.e, [spot(2, 0, 700, 1240 + 90), { x: 9060 + MID, y: 1330, z: 1500 + MID }], { high: 220, fall: 0.24, aim: 0.04 }); return; }
    const X = J.next; if (!X) { hills(); return; } pass(`box${J.n}`, X.r.e, lake(J.n, 20), {}); void G; void near;
  };
  return by;
}
