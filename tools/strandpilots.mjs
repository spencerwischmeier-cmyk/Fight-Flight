// The stand-in pilots of 51 and 52 (tools/act6pilots.mjs has them called)
import { FINGERS } from '../src/mission-holm.js';
export function pilots(T) {
  const { near, jets, dog, go, hills, strafe, toward, inp, P, M, G, c, f, s1, pick, fire, skill, clamp } = T, by = {};
  const L = FINGERS.slice(0, 4).flat();
  // low along the lava: to the next end of a tongue that lies before him (way 1: west, -1: back east); when it gets too hot, a little out over the sand
  const lava = (J, low = 85) => {
    const m = J.map(P), H = J.heat; if (H.k > 0.86) s1.hot = true; else if (H.k < 0.25) s1.hot = false;
    s1.way ??= 1; const list = s1.way > 0 ? L : [...L].reverse(); let q = list.find(p => (p[0] - m.x) * s1.way < -250); if (!q) { s1.way *= -1; q = (s1.way > 0 ? L : [...L].reverse()).find(p => (p[0] - m.x) * s1.way < -250) ?? L[3]; }
    const w = J.world(q[0], q[1] + (s1.hot ? 380 : 0)); const a = toward({ x: w.x, y: G(P.x, P.z) + (Math.hypot(w.x - P.x, w.z - P.z) > 2500 ? 160 : low), z: w.z }); inp.boost = 0; inp.brake = Math.abs(a.ex) > 0.5 ? 1 : 0; hills(55); return a;
  };
  by['black-sand'] = how => {
    const J = M().job, n = M().run.phase; if (n <= 0) { const w = J.world(-2900, 1650); toward({ x: w.x, y: 420, z: w.z }); hills(); return; }
    if (n === 1) { lava(J); return; }
    if (n === 2) {
      const e = near(jets(), P, 1700), r = near(J.posts.filter(r => !r.dead && r.kind === 'missile').map(r => r.e), P);
      if (how !== 'proud' && r) { const d = r.pos.distanceTo(P), to = Math.atan2((r.pos.x - P.x) * f.right.x + (r.pos.z - P.z) * f.right.z, (r.pos.x - P.x) * f.forward.x + (r.pos.z - P.z) * f.forward.z); if (d > 450 && d < 2300 && Math.abs(to) < 1 && P.y < 700) { pick(r); toward({ x: r.pos.x, y: r.pos.y + 6 + d * 0.04, z: r.pos.z }); inp.boost = 0; inp.gun = d < 950 && Math.abs(to) < 0.06; if (c.locked) fire(); hills(35, d - 120); return; } if (e) { dog(e); hills(); return; } lava(J); return; }
      if (r) strafe(r); else if (e) { dog(e); hills(); } else lava(J); return;
    }
    const e = near((J.jets2 ?? []).filter(r => r.e.alive && (r.state !== 'lava' || r.e.dist < 900)).map(r => r.e), P, 5000), r = near((J.ends ?? []).filter(r => !r.dead && !r.sleeps && r.kind === 'missile').map(r => r.e), P); if (r && (!e || r.dist < 3500)) strafe(r); else if (e) { dog(e); hills(60); } else { const w = J.world(-6800, 2600), d = Math.hypot(w.x - P.x, w.z - P.z); if (d > 1800) go(w, 480); else { toward({ x: P.x + f.forward.x * 900 + f.right.x * 500, y: 480, z: P.z + f.forward.z * 900 + f.right.z * 500 }); } inp.boost = 0; hills(); }
  };
  // 'thumb': the same way, a third of a second late, never steady, and he does not know of the brake
  for (const id of Object.keys(by)) { const real = by[id], late = []; by[id] = how => { real(how); if (how !== 'thumb') return; late.push([inp.x, inp.y]); const q = late.length > 20 ? late.shift() : [0, 0], t = M().job.t; inp.x = clamp(q[0] + 0.22 * Math.sin(t * 2.1) + 0.12 * Math.sin(t * 5.3), -1, 1); inp.y = clamp(q[1] + 0.18 * Math.sin(t * 1.7 + 1) + 0.1 * Math.sin(t * 4.1), -1, 1); inp.brake = 0; }; }
  return by;
}
