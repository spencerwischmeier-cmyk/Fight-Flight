// Duels (round 11): one named ace, in one of the player's own aircraft types, who fights in three parts. combat.js calls in here;
// C is the fight (Combat). docs/PILOTS.md has the whole story.
//
//   const e = combat.spawnAce({ name: 'Corvin Hale', aircraft: 'vg31', paint: '#5b1d26', trick: 'over', skill: 3 })
//     name       who is on the radio and on the box round him (tag: a shorter one for the box)
//     aircraft   the id of a flyable aircraft; paint: its one colour ('#rrggbb', 0xrrggbb or [r, g, b] in linear light)
//     trick      his favourite move, one of TRICKS in pilots.js ('over', 'cut', 'roll'); second: the one he adds when hurt
//     last       what he does once near the end: 'curtain' (all his flares at once, then over the top), 'deck' (down to
//                the water and away between the waves) or 'headon' (round, and straight at the player)
//     skill      1 to 5: how hard he turns, how soon he moves again, how many flares he carries, and from 3 on his gun
//     armour     hit points on Normal (420: seven standard missiles or so); flares: how many times he can use them
//     style      his answer to a pilot who sits behind him and gives him no shot (ANSWERS below); by his aircraft unless said
//     route      'gorge': he is at home in the gorge on Cleftmoor, and now and then breaks off to fly it end to end (src/routes.js, den)
//     pair       true, or his partner's own things: two who work together (src/pairs.js)
//     voice      anything: kept on e.ace.voice for whoever says his lines
//     and spawn's own bearing, distance, height, hold
// News: 'ace:phase' (e, 1 to 3, the move that is new), 'ace:flares' (e, how many are left), 'ace:down' (e, seconds the
// fight took), 'ace:answer' (e, his style: he has had enough of being followed). e.ace: { name, phase, trick, second, last, skill, flares, voice, since }.
import * as THREE from 'three';
import { KINDS } from './weapon-data.js';
import { TRICKS } from './pilots.js';
import { spawnPair } from './pairs.js';
import { nearCloud, sunOf } from './cover.js';
import { livery } from './foe-coats.js';          // foes: (each ace's second colour)

export const PARTS = [1, 0.62, 0.27];          // the share of his armour at which each part begins
export const ENDS = ['curtain', 'deck', 'headon'];
// Round 12. Watched against a pilot who is only fair at it (tools/rivalwatch.node.mjs), not one of the six ever got a shot at him: they were
// followed round until they were down. So now each keeps count of how long he has gone without a lock on the player, and when that is
// long enough (the better he is the sooner) he does something about it, his own thing, the same every time: flares, clear away, and back
// at him from far enough off that the missile he comes with is a fair one.                    answer: do not chase; turn to meet him
//   over    straight up and away, and down on you from above
//   toll    he stays where he is: there is a gun in his tail; then round and head on    (do not sit dead behind him)
//   low     down to the water and away, and up at you from below
//   stop    he stands on the brake and comes round inside you with the gun              (go through and up, do not turn with him)
//   sun     up into the sun, and down out of it (with no sun: over)
//   cloud   into the nearest cloud, and out of it somewhere else (with no cloud: low)
export const ANSWERS = ['over', 'toll', 'low', 'stop', 'sun', 'cloud'];
const STYLE = { cj3: 'over', aj8: 'toll', tb12: 'low', fs17: 'stop', vg31: 'sun', sf26: 'cloud' }, BY_TRICK = { over: 'over', cut: 'stop', roll: 'low' };
const PATIENCE = { easy: 1.35, normal: 1, hard: 0.75 };
const SLOW = 300;          // the slowest an enemy missile flies (EMSL.slow in combat.js), m/s
const TOLL = { gunRange: 1000, gunEvery: 0.15, gunHit: 4, gunSpeed: 850, gunSpread: 0.026 };
const GUN = { burst: 0.8, gunRange: 1000, gunEvery: 0.12, gunHit: 3, gunSpeed: 900, gunSpread: 0.02 };
const SKIN = [0.265, 0.31, 0.37];                // (the friendly paint the far-off shapes are baked in: his own is laid over it)
const _p = new THREE.Vector3(), _col = new THREE.Color();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function tintOf(paint) {
  const c = Array.isArray(paint) ? _col.setRGB(paint[0], paint[1], paint[2]) : _col.set(paint ?? '#5b1d26');
  return [c.r / SKIN[0], c.g / SKIN[1], c.b / SKIN[2]];
}

export function spawnAce(C, o = {}) {
  if (o.pair) { const { pair, bearing, distance, height, hold, ...me } = o; return spawnPair(C, { bearing, distance, height, hold, first: me, second: { ...me, ...(pair === true ? { name: `${o.name ?? 'Ace'} Two`, tag: null } : pair) } })[0] ?? null; }
  const skill = clamp(+(o.skill ?? 3) || 3, 1, 5), s = (skill - 1) / 4, A = KINDS.ace;
  const [e] = C.spawn(1, { kind: 'ace', bearing: o.bearing ?? 0, distance: o.distance, height: o.height, hold: o.hold, trick: o.trick });
  if (!e) return null;
  const trick = TRICKS.includes(o.trick) ? o.trick : e.trick, i = TRICKS.indexOf(trick);
  e.ace = {
    name: o.name ?? 'Ace', trick, second: TRICKS.includes(o.second) ? o.second : TRICKS[(i + 1) % TRICKS.length], last: ENDS.includes(o.last) ? o.last : ENDS[i],
    skill, flares: o.flares ?? 4 + Math.round(skill), voice: o.voice ?? null, phase: 1, since: C.now, gun: skill >= 3 && o.gun !== false, gunT: 3, clear: 0, style: ANSWERS.includes(o.style) ? o.style : STYLE[o.aircraft] ?? BY_TRICK[trick], dry: 0, n: 0, twice: false, eased: false, did: '', didT: 0, rush: 1.1, hx: 0, hy: 0, hz: 0, tollT: 2, tollN: 0, den: o.route ? { wait: 9, in: 0, t: 0 } : null,
  };
  // (his own numbers: a copy of the ace's, so that running out of flares is his affair alone)
  e.k = { ...A, name: e.ace.name, tag: String(o.tag ?? e.ace.name).toUpperCase(), armour: o.armour ?? 420, turn: A.turn * (0.92 + 0.2 * s), speed: A.speed * (0.97 + 0.07 * s), spoof: 0.5 + 0.2 * s, fire: 1.1 - 0.5 * s, jink: 1.25 + 0.2 * s, shade: 1, score: o.score ?? 1000 };
  e.score = e.k.score; e.hp = e.maxHp = Math.round(e.k.armour * C.level.armour); e.trick = trick;
  e.cooldown = (o.hold ?? 4) + Math.random() * 1.5;          // (he comes in shooting: the first pass is a duel of nerves)
  e.speed = 285 * e.k.speed; e.turn = 24.5 * Math.PI / 180 * e.k.turn;
  const F = C._friendKind(o.aircraft ?? 'sf26');
  if (F) { e.craft = F; e.anchors = F.anchors; e.aircraft = F.id; }
  e.tint = livery(o.name, tintOf(o.paint)); e.alone = o.alone ?? '';
  C.emit('ace:phase', e, 1, trick);
  return e;
}

// What a hit does to him: it cannot carry him past the start of his next part, so nothing of the fight is skipped.
export function aceHit(e, damage) {
  const next = PARTS[e.ace.phase];
  if (next == null) return damage;
  return Math.min(damage, Math.max(0, e.hp - Math.max(1, Math.floor(e.maxHp * next) - 1)));
}

// Once a step for each ace in a duel, before he flies.
export function aceStep(C, e, dt, dist) {
  const A = e.ace, P = C.player;
  if (e.hp < e.maxHp * (PARTS[A.phase] ?? -1)) {
    A.phase++;
    const move = A.phase === 2 ? A.second : A.last;
    A.did = ''; A.dry = 0; A.twice = false; e.force = move; e.mv = ''; e.twist = 0; e.state = 'attack'; e.way = 'press'; e.wayT = 0;
    if (A.phase === 3) e.k.fire *= 0.75; else e.turn *= 1.06;
    A.clear = move === 'curtain' ? 4 : move === 'deck' ? Math.min(9, 2.4 + Math.max(0, e.pos.y - 600) / 420) : 2.4;          // (from high up it is a long way down)
    breakClean(C, e);
    C.emit('ace:phase', e, A.phase, move);
  }
  // (between two parts he gets clear: burning flares behind him that nothing can lock through, and a harder turn while they last)
  if (A.clear > 0) {
    A.clear -= dt;
    if (C.target === e) { C.lock = 0; C.locked = false; }
    if ((A.clearT = (A.clearT ?? 0) - dt) <= 0) { A.clearT = 0.4; C._flares(e.pos, e.vel, 2); }
  }
  if (C.threat?.by === e) A.dry = 0; else if (dist < 6000 && !A.did && !P.dead) A.dry += _p.subVectors(e.pos, P.pos).dot(P.fwd) > 0.5 * dist ? dt : dt * 0.3;          // (how long he has gone without a lock, with the player after him above all: see aceAnswer)
  // (he has just hit the player: the easier of them give him a moment to find his feet)
  if (C.restAt > C.now) { if (!A.eased) { A.eased = true; A.dry = 0; e.cooldown = Math.max(e.cooldown, C.fair.rest + (5 - A.skill) * 2); } } else A.eased = false;
  // his flares are numbered, and when they are gone nothing pulls a missile off him any more
  if (e.flared === 1 && !A.used) { A.used = true; aceFlare(C, e); }
  else if (e.flared === 0) { A.used = false; if (!A.flares) e.k.spoof = 0; }
  // a gun in his tail: at whoever sits behind him, a second at a time
  if (A.style === 'toll' && !P.dead && P.invuln <= 0 && dist < TOLL.gunRange && _p.subVectors(P.pos, e.pos).dot(e.fwd) < -0.86 * dist) {
    if ((A.tollT -= dt) < -1.1) A.tollT = 2.6 - 0.2 * A.skill;
    if (A.tollT < 0 && (A.tollN -= dt) <= 0) { A.tollN = TOLL.gunEvery; C._foeRound(_p.copy(e.pos).addScaledVector(e.fwd, -8), TOLL); }
  }
  // his gun, when he has got in close behind: half a second of tracer, then a long breath
  // (it is ready again after a while wherever he is, so that there is something in it for a pass)
  if (A.gun && A.gunT > GUN.burst) A.gunT -= dt;
  else if (A.gun && !P.dead && P.invuln <= 0 && dist < GUN.gunRange && _p.subVectors(P.pos, e.pos).dot(e.fwd) > 0.97 * dist && (A.gunT -= dt) < GUN.burst) {
    if (A.gunT <= 0) A.gunT = (A.style === 'stop' ? 3 : 4) + Math.random() * 2;
    else if ((e.gunT -= dt) <= 0 && _p.subVectors(P.pos, e.pos).dot(e.fwd) > 0.985 * dist) { e.gunT = GUN.gunEvery; C._foeRound(C._friendMuzzle(e, _p), GUN); }
  }
}
// He has gone too long without a shot: his answer. Called for each named ace every step he is free to fly as he likes; writes the goal and
// returns the speed he wants, or 0 (nothing now). A.rush: how much harder than usual he turns while it lasts.
const patience = (C, A) => Math.max(3.5, 13 - 1.9 * A.skill) * (PATIENCE[C.level.id] ?? 1);
export function aceAnswer(C, e, dt, toP, dist, goal) {
  const A = e.ace, P = C.player;
  if (P.dead || e.role) { A.did = ''; A.dry = 0; return 0; }
  if (!A.did) {
    if (A.dry < patience(C, A) || e.force || A.clear > 0 || e.mv) return 0;
    A.dry = 0; A.didT = 0; e.jink = 0;
    // which way: on past him or straight on, whichever is away from the player
    const h = Math.max(1, Math.hypot(toP.x, toP.z)), S = sunOf(C); let style = A.style;
    if (style === 'cloud') { if (nearCloud(C, e)) { e.force = 'cloud'; A.clear = 1.6; breakClean(C, e); C.emit('ace:answer', e, style); return 0; } style = 'low'; }
    if (style === 'sun' && !S) style = 'over';
    if (style === 'stop' && A.n++ % 2) style = 'low';          // (every other time: so there is a missile to come as well)
    A.did = style; A.hx = -toP.x / h; A.hz = -toP.z / h; A.hy = style === 'over' ? 0.75 : style === 'low' ? -0.55 : 0.05;
    if (style === 'sun') { const k = Math.hypot(S.x, S.z) || 1; A.hx = S.x / k; A.hz = S.z / k; A.hy = Math.min(0.7, S.y / k + 0.1); }
    if (style === 'stop') e.side = toP.dot(e.right) > 0 ? 1 : -1;
    A.clear = style === 'toll' ? 1 : 3; breakClean(C, e);
    C.emit('ace:answer', e, A.style);
  }
  A.didT += dt; A.rush = 1.4;
  if (A.did === 'stop') {          // (brake, and round inside him: then an ordinary fight again)
    if (A.didT > 5.5 || (A.didT > 1.5 && dist > 2600)) { A.did = ''; A.dry = 0; return 0; }
    else { goal.copy(P.pos).addScaledVector(P.vel, Math.min(0.9, dist / 900)); A.rush = 3; if (e.speed > 185) e.speed -= 55 * dt; A.gunT = Math.min(A.gunT, 1.2); return 215; }
  }
  if (A.did !== 'in') {
    // away, until he is far enough off to come back with a fair shot
    // (which hangs on how fast he will be met: the way the missile must fly, and what the two close while he turns and locks on)
    const far = Math.max(2600, (SLOW + P.speed) * (C.fair.flight + 0.1) + (270 + P.speed) * (C.fair.lock + 0.8)), more = Math.max(0, C.fair.flight - 3.5) * 70;
    if (dist > far || A.didT > 7 + 2.3 * C.fair.flight) { A.did = 'in'; A.didT = 0; }
    else {
      const G = C.ground, land = G ? Math.max(0, G(e.pos.x, e.pos.z), G(e.pos.x + e.vel.x * 3, e.pos.z + e.vel.z * 3)) : 0;
      goal.set(e.pos.x + A.hx * 2000, e.pos.y + A.hy * 2000, e.pos.z + A.hz * 2000);
      if (A.did === 'over' || A.did === 'sun') goal.y = Math.min(goal.y, Math.max(land + 2600, Math.min(4800, P.pos.y + 2600))); else goal.y = Math.max(goal.y, land + 560);
      return Math.min(680 + more, Math.max(480, P.speed + more + (A.did === 'toll' ? 165 : 200)));          // (whoever comes after him with the burner lit does not catch him: turning to meet him is the answer)
    }
  }
  // and in: nose on him, the missile when the rules allow it, then the gun
  if (e.fired && A.skill > 4.4 && !A.twice && dist > 1300) { A.twice = true; e.fired = false; }          // (the very best come with two)
  if (e.fired || A.didT > 9) { A.twice = false; A.did = ''; A.dry = e.fired ? patience(C, A) * 0.4 : 0; return 0; }
  goal.copy(P.pos).addScaledVector(P.vel, Math.min(1.2, dist / 1500)); A.rush = 2.3;
  e.cooldown = Math.min(e.cooldown, C.fair.lock);
  return dist > 2200 ? 270 : 330;          // (no hurry: the further off he is when he fires the fairer the shot, and the rules want it fair)
}
// One use of his flares: false when there are none left.
export function aceFlare(C, e) {
  const A = e.ace;
  if (A.flares <= 0) return false;
  if (--A.flares === 0) { e.k.flareAt = 0; e.k.spoof *= 0.5; }          // (the last of them are still burning)
  C.emit('ace:flares', e, A.flares);
  return true;
}
// Any lock on him is gone, and any missile after him loses him.
function breakClean(C, e) {
  C.emit('enemyFlare', e.pos);
  for (const m of C.missiles) if (m.alive && m.target === e) { m.target = null; m.spoof = true; }
  if (C.target === e && C.lock > 0) { C.lock = 0; C.locked = false; C.toast('Lock broken', 'info'); C.emit('lockBroken', e); }
}
export function aceDown(C, e) { C.emit('ace:down', e, C.now - e.ace.since); }
