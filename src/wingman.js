// A wingman worth having (round 11): whom he goes for, that he keeps out of the player's line of fire, and the words for it. combat.js
// (_friendPick, _friend) calls in here; C is the fight. News: 'friend:engage' (the friend, the jet, 'tail' or ''): he has gone
// for a new one of his own choosing; 'tail' when it is the one on the player's tail.
import * as THREE from 'three';
import { game, on } from './game.js';
import { stageOf } from './hits.js';

// How much nearer a jet counts as being, for him (m): the one pressing the player from behind above all, then one the player can see being fought.
export function worth(C, e) {
  const P = C.player, x = e.pos.x - P.pos.x, y = e.pos.y - P.pos.y, z = e.pos.z - P.pos.z, d = Math.hypot(x, y, z) || 1, off = (x * P.fwd.x + y * P.fwd.y + z * P.fwd.z) / d;
  if (onTail(e, off, d)) return 2200;
  return off > 0.6 && d < 3500 ? 700 : 0;
}
const onTail = (e, off, d) => !e.prey && off < 0.1 && d < 3200 && (e.way === 'press' || e.kind === 'drone');
export function engaged(C, f, e) {
  const P = C.player, x = e.pos.x - P.pos.x, y = e.pos.y - P.pos.y, z = e.pos.z - P.pos.z, d = Math.hypot(x, y, z) || 1;
  C.emit('friend:engage', f, e, f.order !== 'attack' && onTail(e, (x * P.fwd.x + y * P.fwd.y + z * P.fwd.z) / d, d) ? 'tail' : '');
}

// The player has something in front of his nose, and he is between the two: out to the side he is already on.
export function clearOfFire(C, f) {
  const P = C.player, t = C.target;
  if (!t || t === f || P.dead) return;
  const x = f.pos.x - P.pos.x, y = f.pos.y - P.pos.y, z = f.pos.z - P.pos.z, along = x * P.fwd.x + y * P.fwd.y + z * P.fwd.z;
  if (along < 30 || along > 1700 || along > t.dist) return;
  const sx = x - P.fwd.x * along, sy = y - P.fwd.y * along, sz = z - P.fwd.z * along, s = Math.hypot(sx, sy, sz), room = 60 + along * 0.09;
  if (s > room) return;
  const k = 1.3 * (1 - s / room) / Math.max(s, 5);
  f.awayX += sx * k; f.awayY += (sy + 2) * k; f.awayZ += sz * k;
}

// ---- hurt (round 13): he flies as a hurt enemy does (flies() in wounded.js), says so, stays near the player and fires less often; under
// a third of his armour he goes home, as ever. News: 'friend:hurt' (f).
export function friendWounds(C, f) {
  const s = stageOf(f); if (s === f.wound) return;
  const worse = s > f.wound; f.wound = s;
  if (worse && s === 2 && !f.home) C.emit('friend:hurt', f);
}
// On the wing and badly hurt: a little low, dropping back and coming up again.
export function withPlayer(C, f, place) { const t = C.now * 0.9 + f.orbit; place.addScaledVector(C.player.fwd, -16 - 14 * Math.sin(t)); place.y -= 9 + 5 * Math.sin(t * 1.7); }

// ---- help! (round 13) An enemy who has been on a friend's tail for a moment and a half: the friend calls, the box round that enemy says whom he is
// after, the picker takes him a little sooner, and the friend brings him across the player's nose. Shot at by the player he forgets the
// friend and turns on him. One call at a time. News: 'friend:help' (f, e), 'friend:thanks' (f, e): the player had him off.
export const HELP = { near: 2800, after: 1.1, every: 26, lasts: 20, reach: 5200 };
export const newHelp = () => ({ f: null, e: null, k: null, was: null, until: 0, hp: 0, t: 0 });
export function helpStep(C, dt) {
  const H = C.help; if ((H.t -= dt) > 0) return;
  H.t = 0.3;
  if (H.f) {
    const { f, e } = H, mine = e.hp < H.hp && C.target === e; H.hp = e.hp;
    if (mine && e.alive && !e.ace) { e.prey = null; e.preyT = 6; }          // (that stung: he turns on whoever did it)
    if (f.alive && !f.home && e.alive && e.prey === f && C.now < H.until) return;
    if (e.k === H.k) e.k = H.was; else if (e.k.tag === H.k.tag) e.k = { ...e.k, tag: H.was.tag };          // (somebody has given him other numbers meanwhile: pairs.js)
    H.f = H.e = H.k = H.was = null; f.chaseT = 0; f.helpAt = C.now + HELP.every;
    if (f.alive && !f.home && mine) C.emit('friend:thanks', f, e);
    return;
  }
  for (const f of C.friends) {
    if (!f.alive || f.home || f.pilot) continue;
    seen.at = C.now; seen.id = f.aircraft;
    let on = null;
    for (const e of C.enemies) {
      if (!e.alive || e.ship || e.prey !== f || e.ace || e.mood) continue;
      const x = f.pos.x - e.pos.x, y = f.pos.y - e.pos.y, z = f.pos.z - e.pos.z, d = Math.hypot(x, y, z) || 1;
      if (d < HELP.near && x * e.fwd.x + y * e.fwd.y + z * e.fwd.z > 0.7 * d && x * f.fwd.x + y * f.fwd.y + z * f.fwd.z > 0 ) { on = e; break; }
    }
    f.chaseT = on ? f.chaseT + 0.3 : Math.max(0, f.chaseT - 0.3);
    if (!on || f.chaseT < HELP.after || C.now < f.helpAt || C.player.dead || on.dist > HELP.reach) continue;
    H.f = f; H.e = on; H.was = on.k; H.k = on.k = { ...on.k, tag: `ON ${f.name}`.toUpperCase() }; H.until = C.now + HELP.lasts; H.hp = on.hp; on.preyT = HELP.lasts;          // (he hangs on to him meanwhile: it has to be somebody the player can get at)
    C.emit('friend:help', f, on);
    return;
  }
}
// Bringing him along: to a point ahead of the player and across his nose, weaving. false when there is no player to bring him to.
export function drags(C, f, goal) {
  const P = C.player; if (P.dead) return false;
  const s = Math.sin(C.now * 0.8 + f.orbit) * 700, far = f.pos.distanceTo(P.pos) > 2600 ? 900 : 1500;
  goal.copy(P.pos).addScaledVector(P.fwd, far); goal.x -= P.fwd.z * s; goal.z += P.fwd.x * s; goal.y += 120;
  return true;
}

// ---- while the player lands (round 13): the fight stands still then, so landing.js steps him here. He circles ahead of the player and above, and when the
// wheels are down comes over low from behind, pulls up and is gone. In a mission the sky has been emptied by then: he is sent again, if he was there a minute ago.
const seen = { at: -1e9, id: '' }, L = { f: null, sent: false, pass: 0 }, _g = new THREE.Vector3(), _q = new THREE.Vector3();
export function coverBegins(C, why) {
  L.f = C.friends?.find(f => f.alive && !f.home && !f.pilot) ?? null; L.pass = 0; L.sent = false;
  if (!L.f && C.spawnFriends && why === 'mission' && C.now - seen.at < 60 && C.now >= seen.at) { L.f = C.spawnFriends(1, { aircraft: seen.id, quiet: true })[0] ?? null; L.sent = !!L.f; }
  if (!L.f) return null;
  const f = L.f, P = C.player; f.formed = false; f.target = null; f.order = null; C._trailsOff(f);
  f.fwd.set(P.fwd.x, 0, P.fwd.z).normalize(); f.pos.copy(P.pos).addScaledVector(f.fwd, 500); f.pos.x -= f.fwd.z * 420; f.pos.z += f.fwd.x * 420; f.pos.y += 170; f.speed = 210; f.vel.copy(f.fwd).multiplyScalar(210);
  return f;
}
export function coverStep(C, dt, A) {
  const f = L.f; if (!f) return;
  if (!f.alive) { L.f = null; return; }
  const W = A.way, P = C.player; let rate = f.turn, want = 215;
  f.dist = f.pos.distanceTo(P.pos); f.awayX = f.awayY = f.awayZ = 0;
  if (A.phase !== 'air' && A.phase !== 'crash' && !L.pass) {
    L.pass = 1; C._trailsOff(f); f.bank = 0; f.speed = 310; f.fwd.set(W.dx, 0, W.dz);
    f.pos.set(P.pos.x - W.dx * 1500 - W.dz * 75, Math.max(P.pos.y, W.y ?? 0) + 78, P.pos.z - W.dz * 1500 + W.dx * 75); f.vel.copy(f.fwd).multiplyScalar(310);
  }
  if (L.pass) {
    const past = (f.pos.x - P.pos.x) * W.dx + (f.pos.z - P.pos.z) * W.dz;
    if (past > 260) L.pass = 2;
    _g.copy(f.pos); _g.x += W.dx * 2000; _g.z += W.dz * 2000;
    if (L.pass === 2) { _g.y += 1900; _g.x -= W.dz * 900; _g.z += W.dx * 900; }
    want = L.pass === 2 ? 430 : 320; f.low = 20;
  } else {
    // round a point ahead of the player, a little further round than he is now
    _q.copy(P.pos); _q.x += W.dx * 950; _q.z += W.dz * 950;
    const a = Math.atan2(f.pos.z - _q.z, f.pos.x - _q.x) + 0.7;
    _g.set(_q.x + Math.cos(a) * 640, Math.max(P.pos.y, (W.y ?? 0) + 120) + 190, _q.z + Math.sin(a) * 640); f.low = 150; rate *= 0.9;
  }
  C._fly(f, _g, rate, want, dt); C._wear(f);
}
export function coverEnds(C) {
  const f = L.f; L.f = null; if (!f?.alive) return;
  if (L.sent) { C.removeFriend(f); return; }
  const P = C.player; C._trailsOff(f); f.low = 400; f.fwd.copy(P.fwd); f.pos.copy(P.pos).addScaledVector(P.fwd, 200); f.pos.x -= P.fwd.z * 120; f.pos.z += P.fwd.x * 120; f.speed = P.speed || 285; f.vel.copy(f.fwd).multiplyScalar(f.speed);
}
on('landing:begin', o => { const f = game.combat && coverBegins(game.combat, o?.why); if (f) game.sound?.say?.('wOver', { who: 'wing', text: LINES.wOver, pri: 2, every: 60, wait: 5, ttl: 6 }); });
on('landing:end', () => { if (game.combat) coverEnds(game.combat); });
on('end', () => { L.f = null; seen.at = -1e9; });

// What he says of it: words until they are recorded (speaker 'wing').
export const LINES = {
  wTail: 'One on your tail, Ember One. I\'ve got him.',
  wEngage: 'I\'m on one of them.',
  wHurt: 'I\'m hurt, but I\'m still with you.',
  wHelp: 'Ember One, he\'s right behind me. Get him off!',
  wThanks: 'He\'s off me. I owe you one.',
  wOver: 'Go on in, Ember One. I\'ve got the sky.',
};
on('friend:engage', (f, e, why) => {
  if (e?.ship) return;
  if (why === 'tail') game.sound?.say?.('wTail', { who: 'wing', text: LINES.wTail, pri: 4, every: 25, ttl: 3 });
  else game.sound?.say?.('wEngage', { who: 'wing', text: LINES.wEngage, pri: 1, every: 60, ttl: 2 });
});
on('friend:hurt', f => { game.toast?.(`${f.name} is hurt`, 'info'); game.sound?.say?.('wHurt', { who: 'wing', text: LINES.wHurt, pri: 4, every: 20, wait: 0.5, ttl: 4 }); });
on('friend:help', f => { game.toast?.(`${f.name}: one on my tail`, 'info'); game.sound?.say?.('wHelp', { who: 'wing', text: LINES.wHelp, pri: 5, every: 20, ttl: 3 }); });
on('friend:thanks', () => game.sound?.say?.('wThanks', { who: 'wing', text: LINES.wThanks, pri: 3, every: 20, wait: 1, ttl: 4 }));
