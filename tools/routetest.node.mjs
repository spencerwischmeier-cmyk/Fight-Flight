// Checks enemies in the gorge on Cleftmoor (src/routes.js) in plain Node, over the real ground: they keep between the walls
// and under the arches the whole way, hunt a player who flies it, let him go when he climbs out, and there are ledges for guns.
// usage: node tools/routetest.node.mjs
import * as THREE from 'three';
import { setup, step, seed, ground, gorge } from './pilotwatch.node.mjs';
import { archAt } from '../src/gorge.js';
import { buildIslands } from '../src/island-shape.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const isl = buildIslands().find(i => i.kind === 'gorge');
const inArch = p => archAt(p.x - isl.x, p.y, p.z - isl.z, 6);
// the player set down on the line at t (0 to 1), or far off
function scene(level, t, way = 1, L = gorge) {
  const F = setup(level), f = F.flight, p = L[Math.round(t * (L.length - 1))];
  f.pos.set(p.x, 110, p.z); f.heading = -p.heading - Math.PI / 2 + (way < 0 ? Math.PI : 0); f.pitch = 0; f.bank = 0; f._sync(); f.path?.copy(f.forward);
  F.combat.player.speed = f.speed; F.combat.player.vel.copy(f.forward).multiplyScalar(f.speed);
  return F;
}
// hold the player on the line: he is not flown by hand here, only carried along it
function carry(F, L, s, high = 110) {
  const n = L.length - 1, i = Math.min(n - 1, Math.floor(s)), k = s - i, a = L[i], b = L[i + 1], f = F.flight;
  f.pos.set(a.x + (b.x - a.x) * k, high, a.z + (b.z - a.z) * k);
  const h = Math.atan2(b.z - a.z, b.x - a.x); f.heading = -h - Math.PI / 2; f.pitch = 0; f.bank = 0; f._sync();
}
// ---- runs, both ways, in the gorge and in both arms
for (const [name, route] of [['the gorge', { from: 0, run: true }], ['the gorge the other way', { from: 1, run: true }], ['the south arm', { arm: 1, from: 0, run: true }]]) {
  seed(3); const F = scene('normal', 0.5); F.flight.pos.y = 3000;
  const c = F.combat, list = [...c.spawn(2, { kind: 'fighter', route, hold: 999 }), ...c.spawn(2, { kind: 'drone', route: { ...route, from: Math.abs(route.from - 0.12), to: 1 - route.from, high: 70 }, hold: 999 })];
  let rock = 0, arch = 0, least = 1e9, slow = 1e9, turned = 0; const ended = new Set();
  for (let i = 0; i < 60 * 60; i++) {
    F.inp.x = 0.4; F.flight.pos.y = Math.max(F.flight.pos.y, 2900); step(F);
    for (const x of c.news.splice(0)) if (x[0] === 'route:end') ended.add(x[1]);
    for (const e of list) if (e.route) { const g = ground(e.pos.x, e.pos.z); least = Math.min(least, e.pos.y - g); if (g > e.pos.y - 26) { rock++; if (process.env.SAY) console.log(i, e.kind, e.route.i, Math.round(e.pos.y), Math.round(g)); } if (inArch(e.pos)) arch++; if (i > 120) slow = Math.min(slow, e.speed); turned = Math.max(turned, Math.abs(e.bank)); }
  }
  check(`${name}: two fighters and two drones fly it end to end`, ended.size === 4 && rock === 0 && arch === 0, `${ended.size} arrived; ${rock} steps against rock, ${arch} in an arch; nearest the ground ${least.toFixed(0)} m, slowest ${slow.toFixed(0)} m/s, bank ${turned.toFixed(1)}`);
}
// ---- hunters: behind a player who flies it
for (const level of ['easy', 'normal', 'hard']) {
  seed(9); const F = scene(level, 0.3), c = F.combat, list = c.spawn(3, { kind: 'fighter', route: 'gorge', hold: 2 });
  const first = Math.min(...list.map(e => e.pos.distanceTo(F.flight.pos))), behind = list.every(e => e.pos.clone().sub(F.flight.pos).dot(F.flight.forward) < 0);
  let s = 0.3 * 90, rock = 0, near = 1e9, threats = 0, far = 0, n = 0;
  for (let i = 0; i < 60 * 20; i++) { s += 250 / 90 / 60; F.flight.speed = 250; carry(F, gorge, s); const p = F.flight.pos.clone(); step(F); F.flight.pos.copy(p); for (const e of list) { if (ground(e.pos.x, e.pos.z) > e.pos.y - 26 || inArch(e.pos)) rock++; near = Math.min(near, e.dist); n++; if (e.dist > 3000) far++; } }
  threats = c.news.filter(x => x[0] === 'threat' && x[1]).length;
  check(`${level}: three hunters come up the gorge behind him and stay out of the rock`, behind && first > 700 && rock === 0 && near < 1100 && far / n < 0.2, `from ${first.toFixed(0)} m to ${near.toFixed(0)} m, locked on ${threats} times, ${rock} steps against rock`);
  // out over the top: they let the gorge go and come up after him
  F.inp.x = 0.2; for (let i = 0; i < 60 * 14; i++) { F.flight.pos.y = 1500; step(F); }
  check(`${level}: when he climbs out they follow as any fighters do`, list.every(e => !e.route && e.pos.y > ground(e.pos.x, e.pos.z) + 100), list.map(e => Math.round(e.pos.y)).join(' '));
}
// ---- ledges
{ const F = scene('normal', 0.5), c = F.combat, all = c.ledges(), sites = c.spawnSites(all.slice(0, 6).map(l => ({ kind: 'gun', x: l.x, z: l.z })));
  check('there are ledges for guns on both walls', all.length >= 8 && all.some(l => l.side > 0) && all.some(l => l.side < 0), `${all.length}, from ${Math.round(Math.min(...all.map(l => l.y)))} to ${Math.round(Math.max(...all.map(l => l.y)))} m up`);
  check('a gun on one stands on the rock and sees the water', sites.length === 6 && sites.every((e, i) => Math.abs(e.base - all[i].y) < 8));
  check('an arm has its own', c.ledges({ arm: 1 }).length > 0, `${c.ledges({ arm: 1 }).length} and ${c.ledges({ arm: 0 }).length}`);
}
// ---- a named ace at home there
for (const [k, off] of [[1, [-8800, 900]], [2, [5200, -5600]], [3, [300, 6400]]]) {
  seed(20 + k); const F = scene('normal', 0.5), c = F.combat, P = F.flight.pos; P.set(isl.x + off[0], 900, isl.z + off[1]);
  const e = c.spawnAce({ aircraft: 'tb12', trick: 'roll', last: 'deck', skill: 3.4, route: 'gorge', distance: 6200, height: 700, bearing: 0, hold: 5 });
  let rock = 0, runs = 0, inside = 0, was = null, on = 0;
  for (let i = 0; i < 60 * 150; i++) {          // (the player goes round and round above, and leaves him to it)
    F.inp.x = 0.35; P.y = Math.max(P.y, 1300); c.player.damage = 0; step(F);
    const r = !!e.route; if (r) { inside++; if (ground(e.pos.x, e.pos.z) > e.pos.y - 26 || inArch(e.pos)) rock++; } if (was && !r) runs++; was = r;
    if (Math.hypot(P.x - isl.x, P.z - isl.z) > 9000) P.set(isl.x + off[0] * 0.8, 1300, isl.z + off[1] * 0.8);
  }
  check(`an ace at home in the gorge flies it now and then, start ${k}`, runs >= 1 && rock === 0 && inside < 60 * 110, `${runs} times in 150 s, ${Math.round(inside / 60)} s of it inside, ${rock} steps against rock, the news ${c.news.filter(x => x[0] === 'ace:den').length} times`);
}
console.log(fails ? `${fails} checks FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
