// Fights in the cold north and among its icebergs, in plain Node: does anybody fly into the rock, or get thrown up over it? The player flies the Long
// Sound low and up and down it, or out among the icebergs, while pairs, fighters, drones, runners and a friend are about him.
// usage: node tools/northwatch.node.mjs [fights of each, default 3]     exits 1 if anything goes through the rock
import { setup, step, seed, ground, islands } from './pilotwatch.node.mjs';
import { publishNorth, BERGS, NORTH } from '../src/north.js';
import { goHome } from '../src/wounded.js';
const N = publishNorth(), S = N.sound, many = +(process.argv[2] ?? 3), dt = 1 / 60;
for (const s of islands) while (s.grow) s.grow(50);          // (the north's grid filled, as it is by the time one gets there)
const wrap = d => d - 65536 * Math.round(d / 65536), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const OUT = BERGS.filter(b => b.x < -3000).map(b => ({ x: NORTH.x + b.x, z: NORTH.z + b.z }));
export function flies(F, path, high) {          // along the points of a path and back again
  const f = F.flight, inp = F.inp; F.leg ??= 0; F.dir ??= 1;
  let p = path[F.leg]; if (Math.hypot(wrap(p.x - f.pos.x), wrap(p.z - f.pos.z)) < 420) { F.leg += F.dir; if (F.leg < 0 || F.leg >= path.length) { F.dir *= -1; F.leg += 2 * F.dir; } p = path[F.leg]; }
  const x = wrap(p.x - f.pos.x), z = wrap(p.z - f.pos.z), d = Math.hypot(x, z) || 1, ex = Math.atan2(x * f.right.x + z * f.right.z, x * f.forward.x + z * f.forward.z);
  const land = Math.max(0, ground(f.pos.x + f.forward.x * 700, f.pos.z + f.forward.z * 700), ground(f.pos.x, f.pos.z)), want = land > 60 ? land + 200 : high;
  inp.x = clamp(ex * 2, -1, 1); inp.y = clamp((clamp((want - f.pos.y) / 400, -0.3, 0.7) - f.forward.y) * 4, -1, 1); inp.brake = Math.abs(ex) > 0.7 ? 1 : 0; inp.boost = 0; inp.gun = false;
}
export function fight(kind, dice, secs = 90) {
  seed(dice); const berg = kind === 'icebergs', path = berg ? OUT : S.filter((_, i) => i % 4 === 0), a = path[berg ? 0 : 6], F = setup('normal', [a.x, 260, a.z]), c = F.combat;
  F.leg = berg ? 1 : 7; if (kind === 'pair') c.spawnPair({ first: { name: 'A' }, second: { name: 'B' }, distance: 5000, height: 900 }); else c.spawn(4, { kind: kind === 'drones' ? 'drone' : 'fighter', distance: 5000, height: 700 });
  c.spawnFriends(1, { aircraft: 'sf26' });
  const T = { pops: 0, worst: 0, inside: 0, low: 1e9, steps: 0, who: {} }, was = new Map();
  for (let i = 0; i < secs / dt; i++) {
    flies(F, path, berg ? 150 : 240); const P = c.player; P.damage = 0; P.invuln = Math.max(P.invuln, kind === 'runners' ? 0 : 0);
    if (kind === 'runners' && i % 900 === 300) for (const e of c.enemies) if (e.alive && !e.ship && !e.mood) { goHome(c, e); break; }
    if (kind === 'runners' && c.alive < 3) c.spawn(2, { kind: 'fighter', distance: 3500, height: 700 });
    step(F);
    for (const e of [...c.enemies, ...c.friends]) {
      if (!e.alive || e.ship) { was.delete(e); continue; }
      const y = was.get(e); if (y != null) { const jump = e.pos.y - y - e.vel.y * dt; T.steps++; if (jump > 1.5) { T.pops++; if (jump > 14 && process.env.SAY) console.log(kind, dice, F.now.toFixed(1), e.kind, e.mood, e.mv, e.state, 'jump', jump.toFixed(0), 'y', y.toFixed(0), 'now', e.pos.y.toFixed(0), 'ground', ground(e.pos.x, e.pos.z).toFixed(0), 'vy', e.vel.y.toFixed(0), 'v', e.speed.toFixed(0), 'climb', e.climb.toFixed(2), 'aside', e.aside.toFixed(2), 'at', wrap(e.pos.x - NORTH.x) | 0, wrap(e.pos.z - NORTH.z) | 0); T.worst = Math.max(T.worst, jump); const k = e.friend ? 'friend' : e.mood || e.mv || e.role || e.kind; T.who[k] = (T.who[k] ?? 0) + 1; } }
      const g = ground(e.pos.x, e.pos.z); if (g > 0) { T.low = Math.min(T.low, e.pos.y - g); if (e.pos.y < g + 5) T.inside++; } was.set(e, e.pos.y);
    }
  }
  return T;
}
// hunters down the Sound behind the player, and a wreck: where each comes down
export function hunters(dice) {
  seed(dice); const path = S.filter((_, i) => i % 4 === 0), a = path[8], F = setup('normal', [a.x, 240, a.z]), c = F.combat; c.fjord = S; F.leg = 9;
  const E = c.spawn(3, { kind: 'drone', route: 'sound' }), T = { on: E.filter(e => e.route).length, least: 1e9, wide: 0, after: 0 };
  for (let i = 0; i < 40 * 60; i++) { flies(F, path, 240); c.player.damage = 0; step(F); for (const e of E) if (e.alive && e.route) { T.after += dt; T.least = Math.min(T.least, e.pos.y - ground(e.pos.x, e.pos.z)); } }
  return T;
}
export function wrecks(dice) {
  seed(dice); const F = setup('normal', [S[30].x, 900, S[30].z]), c = F.combat, out = { n: 0, deep: 0 };
  for (let k = 0; k < 8; k++) { const q = k % 2 ? OUT[k % OUT.length] : S[(k * 9) % S.length], [e] = c.spawn(1, { distance: 2000 }); e.pos.set(q.x + 300, 500, q.z + 250); e.fwd.set(-0.8, -0.1, -0.6).normalize(); e.vel.copy(e.fwd).multiplyScalar(260); F.flight.pos.set(q.x, 1000, q.z); c._kill(e, 'gun'); out.n++;
    for (let i = 0; i < 20 * 60 && e.fall > 0; i++) { c.player.damage = 0; F.flight.pos.set(q.x, 1000, q.z); step(F); const g = Math.max(0, ground(e.pos.x, e.pos.z)); if (e.fall > 0 && e.pos.y < g - 45) { out.deep++; break; } } }
  return out;
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  let bad = 0;
  { const T = [1, 2, 3].map(hunters), W = [1, 2].map(wrecks); console.log(`hunters   ${T.map(t => t.on)} of 3 each sent down the Sound, on it ${T.map(t => t.after | 0)} jet-seconds, never nearer the rock or the ice than ${Math.min(...T.map(t => t.least)) | 0} m; wrecks gone deep into rock: ${W.reduce((a, w) => a + w.deep, 0)} of ${W.reduce((a, w) => a + w.n, 0)}`); if (T.some(t => t.on < 3 || t.least < 10)) bad++; }
  if (many) for (const kind of ['pair', 'fighters', 'drones', 'runners', 'icebergs']) { const R = Array.from({ length: many }, (_, i) => fight(kind, 70 + i * 13)), s = k => R.reduce((a, t) => a + t[k], 0), who = {}; for (const t of R) for (const k in t.who) who[k] = (who[k] ?? 0) + t.who[k];
    console.log(`${kind.padEnd(9)} thrown up over rock in ${s('pops')} of ${s('steps')} steps, the worst ${Math.max(...R.map(t => t.worst)).toFixed(0)} m; in the rock ${s('inside')}; nearest over it ${Math.min(...R.map(t => t.low)).toFixed(0)} m; ${JSON.stringify(who)}`); bad += s('inside'); }
  process.exit(bad ? 1 : 0);
}
