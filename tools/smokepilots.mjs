// The stand-in pilots of 56 and 58 (tools/act6pilots.mjs has them called)
import { HOLM } from '../src/mission-holm.js';
export function pilots(T) {
  const { near, jets, dog, go, hills, toward, inp, P, M, G, f, skill } = T, by = {};
  // to the nearest bomber that has seen nobody, across his nose; and once they follow, over the crater, round it if there is time, and out to the other side as the clock runs down. `late`: he leaves it late; `greedy`: he sits over the crater
  by['on-the-hour'] = how => {
    const J = M().job, n = M().run.phase, V = HOLM['Old Smoke'], q = J.world(V[0], V[1]), d = Math.hypot(q.x - P.x, q.z - P.z), open = J.big.filter(b => !b.dead && b.state === 'route' && !b.dropped).sort((a, b) => a.e.pos.distanceTo(P) - b.e.pos.distanceTo(P))[0], left = J.next, run = left < (how === 'late' ? 2.5 : 6.5) / (0.55 + 0.45 * skill().stick);
    if (n < 0) { go(J.world(-8300, -3000), 1900); hills(); return; }
    const foe = near(jets().filter(e => e.kind === 'fighter'), P, 2600), time = left - (d - 900) / 250;
    if (J.baited && d < 1900 && (run && how !== 'greedy' || J.out > 0)) { J.out = run ? 5 : J.out - 1 / 60; const x = P.x - q.x, z = P.z - q.z, l = Math.hypot(x, z) || 1, ax = f.forward.x, az = f.forward.z, k = (x * ax + z * az) / l; toward(k > -0.2 ? { x: q.x + (x / l + ax) * 4000, y: 2850, z: q.z + (z / l + az) * 4000 } : { x: P.x + ax * 4000, y: 2850, z: P.z + az * 4000 }); inp.boost = 1; hills(300); return; }
    J.out = 0;
    if (open && (!J.baited || (time > 14 && open.e.pos.distanceTo(P) < 7000))) { const e = open.e, l = Math.max(500, Math.min(1500, e.pos.distanceTo(P) * 0.4)); toward({ x: e.pos.x + e.fwd.x * l, y: e.pos.y + 20, z: e.pos.z + e.fwd.z * l }); inp.boost = e.pos.distanceTo(P) > 3500 ? 1 : 0; hills(); return; }
    if (J.baited) { const far = J.big.filter(b => !b.dead && b.state === 'bait').some(b => b.e.dist > 2600); if (d > 1100) toward({ x: q.x, y: 2850, z: q.z }); else { const a = Math.atan2(P.z - q.z, P.x - q.x) + 0.8; toward({ x: q.x + Math.cos(a) * 850, y: 2850, z: q.z + Math.sin(a) * 850 }); } inp.boost = !far && time < 4 && d > 1500 ? 1 : 0; inp.brake = far || time > 20 ? 1 : 0; hills(300); return; }
    if (foe) { dog(foe); hills(); return; } go(q, 2700); hills(300);
  };
  // while he sees one he goes for him and shoots; when it's dark he flies to where one was, and sends a missile after nobody. In the second part he stays under them. `high`: he doesn't care who is the highest
  by['dry-lightning'] = how => {
    const J = M().job, n = M().run.phase, c = T.c, men = (J.men ?? []).filter(r => !r.dead && !r.home), seen = near(men.filter(r => !r.e.unseen).map(r => r.e), P), wait = skill().wait * 0.35;
    if (n < 0 || !men.length) { go(J.world(HOLM['First Fork'][0], HOLM['First Fork'][1]), n === 2 ? 900 : 1500); hills(); return; }
    if (seen) { J.dark1 = 0; dog(seen); } else {
      J.dark1 = (J.dark1 ?? 0) + 1 / 60; const g = J.ghosts?.[0]; if (g) { const t = Math.min(6, J.t - g.t); toward({ x: g.x + g.fx * 230 * t, y: g.y - 60, z: g.z + g.fz * 230 * t }); } else go(J.world(HOLM['First Fork'][0], HOLM['First Fork'][1]), 1500); inp.boost = 0;
      if (J.dark1 > 0.9 + wait && how !== 'waits') { J.dark1 = -2; c.fireMissile(); }
    }
    if (n === 1 && how !== 'high' && J.charge?.me && J.charge.k > 0.3) { const e = men[0].e; toward({ x: P.x + f.forward.x * 900, y: Math.max(G(P.x, P.z) + 250, Math.min(...men.map(r => r.e.pos.y)) - 260), z: P.z + f.forward.z * 900 }); void e; } hills(n === 2 ? 60 : 160);
  };
  return by;
}
