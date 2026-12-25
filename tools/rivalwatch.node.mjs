// Watches the six rivals fight in plain Node, each against stand-in pilots who are not perfect, and counts how dangerous each is and how.
// usage: node tools/rivalwatch.node.mjs [easy|normal|hard|all] [middling|behind|poor|all] [fights] [src]
//   middling   sees everything a third of a second late, aims loosely, fires a missile when he has held the lock a moment, gets half his flares and breaks off in time
//   behind     as middling, but he sits behind his man and never shoots: a rival has to do something about that
//   poor       flies about in gentle turns and never defends himself
import * as THREE from 'three';
import { setup, step, seed, ground } from './pilotwatch.node.mjs';
import { RIVALS } from '../src/mission-rivals.js';
const { PLAYER_TARGET } = await import('../src/combat.js');
const v = new THREE.Vector3();
export function middling(F, how) {
  const c = F.combat, f = F.flight, inp = F.inp, H = F.hand ??= { seen: [], want: 0, noise: 0, hold: 0, next: 0, ask: 0, dodge: 0, will: false, m: null };
  inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false;
  const t = c.target; H.noise += (Math.random() - 0.5) * 0.06 - H.noise * 0.02;
  if (how === 'poor') { inp.x = Math.sin(F.now * 0.21) * 0.35; inp.y = 0.12 * Math.abs(inp.x); }
  else if (t) {
    H.seen.push(t.pos.x, t.pos.y, t.pos.z); if (H.seen.length > 63) H.seen.splice(0, 3);          // (a third of a second ago)
    v.set(H.seen[0], H.seen[1], H.seen[2]).sub(f.pos);
    const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)) + H.noise, ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / Math.max(d, 1)))) + H.noise * 0.7, lim = 0.8;
    inp.x = Math.max(-lim, Math.min(lim, ex * 1.8)); inp.y = Math.max(-lim, Math.min(lim, ey * 1.8));
    if (d > 2400 && Math.abs(ex) < 0.5) inp.boost = 1;
    if (d < 800 && Math.abs(ex) > 0.6) inp.brake = 1;
    if (how === 'behind') { if (d < 700) inp.brake = 1; }
    else { inp.gun = d < 800 && Math.hypot(ex, ey) < 0.1 && Math.sin(F.now * 2) > 0; H.hold = c.locked ? H.hold + 1 / 60 : 0; if (H.hold > 0.7 && F.now > H.next) { c.fireMissile(); H.next = F.now + 3.5; } }
  }
  // a missile: half the time he breaks across it, half the time he remembers his flares
  if (how !== 'poor') {
    let near = null; for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && (!near || m.pos.distanceTo(f.pos) < near.pos.distanceTo(f.pos))) near = m;
    if (near && near !== H.m) { H.m = near; H.will = Math.random() < 0.5; H.flare = Math.random() < 0.5; H.way = Math.random() < 0.5 ? -1 : 1; }
    if (near) { const d = near.pos.distanceTo(f.pos); if (H.will && d < 1900) { inp.x = H.way * 0.5; inp.y = 1; } if (H.flare && d < 1000) { c.flare(); H.flare = false; } }
  }
  const land = Math.max(0, ground(f.pos.x, f.pos.z), ground(f.pos.x + f.forward.x * 1200, f.pos.z + f.forward.z * 1200));
  if (f.pos.y < land + 350 && f.forward.y < 0.3) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
}
export function duel(r, level, how, dice, secs = 150) {
  seed(dice);
  const F = setup(level, [r.at.x, r.at.y, r.at.z]), c = F.combat, P = c.player;
  c.sunny = !!r.sun; if (r.sun) c.world.shared.uSunDir.value.set(0.62, 0.3, -0.72).normalize();
  const e = c.spawnAce({ name: r.name, aircraft: r.aircraft, trick: r.trick, last: r.last, skill: 1 + 4 * r.skill, armour: Math.round(160 * r.tough), route: r.route, voice: r.id, distance: r.distance, height: r.height, hold: 4, style: r.style });
  e.k.placed = 0; e.k.fireCone = (30 + 25 * r.skill) * Math.PI / 180;          // (as missions.js does)
  const R = { secs: 0, locks: 0, shots: 0, hits: 0, gun: 0, lost: 0, gap: 0, last: 0, moves: 0, mean: 0, hp: 1, dmg: 0, minDist: 0 };
  let was = 0; const on = c.onEvent; c.onEvent = (n, a, b, d) => { if (n === 'launch' && !a.mine) R.shots++; on(n, a, b, d); };          // (counted as they go: a missile's place is used again)
  while (e.alive && F.now < secs) { middling(F, how); step(F); R.mean += e.dist / 60; if (P.damage > was) R.dmg += P.damage - was; was = P.damage; }
  for (const x of c.news) { if (x[0] === 'threat' && x[1]) R.locks++; if (x[0] === 'hit') { if (x[3]) R.gun++; else R.hits++; } if (x[0] === 'enemyMove') R.moves++; }
  R.secs = F.now; R.lost = P.losses; R.hp = Math.max(0, e.hp / e.maxHp); R.mean /= F.now; R.won = !e.alive; R.F = F; R.e = e;
  return R;
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const levels = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['easy', 'normal', 'hard'], hows = process.argv[3] && process.argv[3] !== 'all' ? [process.argv[3]] : ['middling', 'behind', 'poor'], N = +(process.argv[4] ?? 4);
  for (const level of levels) for (const how of hows) {
    console.log(`-- ${level}, ${how}: locks, missiles fired, missiles hit, gun hits, damage a minute; jets lost and duels won of ${N}; mean seconds`);
    for (const r of RIVALS) {
      const A = []; for (let i = 0; i < N; i++) A.push(duel(r, level, how, 900 + i * 13, how === 'middling' ? 240 : 90));
      const s = k => A.reduce((a, x) => a + x[k], 0), m = s('secs') / 60;
      console.log(`${r.name.padEnd(12)} locks ${(s('locks') / m).toFixed(1).padStart(4)}  shots ${(s('shots') / m).toFixed(1).padStart(4)}  hits ${(s('hits') / m).toFixed(1).padStart(4)}  gun ${(s('gun') / m).toFixed(1).padStart(4)}  damage ${(s('dmg') / m).toFixed(0).padStart(3)}  lost ${s('lost')}  won ${A.filter(x => x.won).length}  ${(s('secs') / N).toFixed(0).padStart(3)} s  moves ${(s('moves') / m).toFixed(1)}  apart ${(s('mean') / N).toFixed(0)} m`);
    }
  }
}
