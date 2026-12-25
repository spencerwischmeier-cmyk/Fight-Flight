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
//     route      'gorge': he is at home in the gorge on Cleftmoor, and now and then breaks off to fly it end to end (src/routes.js, den)
//     pair       true, or his partner's own things: two who work together (src/pairs.js)
//     voice      anything: kept on e.ace.voice for whoever says his lines
//     and spawn's own bearing, distance, height, hold
// News: 'ace:phase' (e, 1 to 3, the move that is new), 'ace:flares' (e, how many are left), 'ace:down' (e, seconds the
// fight took). e.ace: { name, phase, trick, second, last, skill, flares, voice, since }.
import * as THREE from 'three';
import { KINDS } from './weapon-data.js';
import { TRICKS } from './pilots.js';
import { spawnPair } from './pairs.js';

export const PARTS = [1, 0.62, 0.27];          // the share of his armour at which each part begins
export const ENDS = ['curtain', 'deck', 'headon'];
const GUN = { gunRange: 850, gunEvery: 0.12, gunHit: 2, gunSpeed: 900, gunSpread: 0.02 };
const SKIN = [0.42, 0.54, 0.7];                // (the friendly paint the far-off shapes are baked in: his own is laid over it)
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
    skill, flares: o.flares ?? 4 + Math.round(skill), voice: o.voice ?? null, phase: 1, since: C.now, gun: skill >= 3 && o.gun !== false, gunT: 3, clear: 0, den: o.route ? { wait: 9, in: 0, t: 0 } : null,
  };
  // (his own numbers: a copy of the ace's, so that running out of flares is his affair alone)
  e.k = { ...A, name: e.ace.name, tag: String(o.tag ?? e.ace.name).toUpperCase(), armour: o.armour ?? 420, turn: A.turn * (0.92 + 0.2 * s), speed: A.speed * (0.97 + 0.07 * s), spoof: 0.5 + 0.2 * s, fire: 0.75 - 0.25 * s, jink: 1.25 + 0.2 * s, shade: 1, score: o.score ?? 1000 };
  e.score = e.k.score; e.hp = e.maxHp = Math.round(e.k.armour * C.level.armour); e.trick = trick;
  e.speed = 285 * e.k.speed; e.turn = 24.5 * Math.PI / 180 * e.k.turn;
  const F = C._friendKind(o.aircraft ?? 'sf26');
  if (F) { e.craft = F; e.anchors = F.anchors; e.aircraft = F.id; }
  e.tint = tintOf(o.paint); e.alone = o.alone ?? '';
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
    e.force = move; e.mv = ''; e.twist = 0; e.state = 'attack'; e.way = 'press'; e.wayT = 0;
    if (A.phase === 3) e.k.fire *= 0.75; else e.turn *= 1.06;
    A.clear = move === 'curtain' ? 4 : 2.4; breakClean(C, e);
    C.emit('ace:phase', e, A.phase, move);
  }
  // (between two parts he gets clear: burning flares behind him that nothing can lock through, and a harder turn while they last)
  if (A.clear > 0) {
    A.clear -= dt;
    if (C.target === e) { C.lock = 0; C.locked = false; }
    if ((A.clearT = (A.clearT ?? 0) - dt) <= 0) { A.clearT = 0.4; C._flares(e.pos, e.vel, 2); }
  }
  // his flares are numbered, and when they are gone nothing pulls a missile off him any more
  if (e.flared === 1 && !A.used) { A.used = true; aceFlare(C, e); }
  else if (e.flared === 0) { A.used = false; if (!A.flares) e.k.spoof = 0; }
  // his gun, when he has got in close behind: half a second of tracer, then a long breath
  if (A.gun && !P.dead && P.invuln <= 0 && dist < GUN.gunRange && (A.gunT -= dt) < 0.5) {
    if (A.gunT <= 0) A.gunT = 4 + Math.random() * 2;
    else if ((e.gunT -= dt) <= 0 && _p.subVectors(P.pos, e.pos).dot(e.fwd) > 0.985 * dist) { e.gunT = GUN.gunEvery; C._foeRound(C._friendMuzzle(e, _p), GUN); }
  }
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
