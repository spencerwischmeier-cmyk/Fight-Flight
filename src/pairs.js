// Two aces who work together (round 12). One, the draw, flies in front of the player and has him look at it; the other, the hunt,
// goes out to the side and comes in from there. When the hunt has fired, or the player turns on it, they change over. Shoot one down
// and the other is a different pilot: 'fury' (harder, sooner, never mind being shot at) or 'cold' (keeps off, more flares, comes in from a gate of its own).
//                                              answer: do not follow the one in front for long; turn into the one from the side
//
//   const [a, b] = combat.spawnPair({ first: {...}, second: {...}, bearing, distance, height, hold })
//     first, second   what spawnAce is given (name, aircraft, paint, trick, skill, armour, voice ...; armour 280 unless said),
//                     and `alone`: 'fury' or 'cold', what this one becomes when the other is down ('cold' for the first, 'fury' for the second)
//   combat.spawnAce({ ..., pair: true })         the same, his partner made like him; returns the first. pair: {...}: the partner's own things
// Two plain aces sent together (spawn(2, { kind: 'ace' }), and the waves of free flight) do it too.
// News: 'pair:hunt' (who, the draw, 'left' or 'right': the player's side it comes from), 'pair:swap' (the new draw, the new hunt),
// 'pair:alone' (who is left, who is down, 'fury' or 'cold'). When either has a voice (e.ace.voice), nothing is said here: MISSIONS says it.
import { game, on } from './game.js';
import { goOut } from './pilots.js';

export const PAIR = { out: 8, pass: 11, least: 4, lead: 1250, beam: 2300 };          // (seconds a hunt has to reach its place; to press home; the least between two changes; how far ahead the draw flies; how far out the hunt goes, m)
const paired = e => e.alive && !e.ship && e.k.jink > 0 && !e.route && !e.mood;

export function pairStep(C, dt) {
  if ((C.pairT = (C.pairT ?? 0) - dt) > 0) return;
  const step = 0.2 - Math.min(0, C.pairT); C.pairT = 0.2;
  const P = C.player, E = C.enemies;
  for (let i = 0; i < E.length; i++) {
    const e = E[i], m = e.mate;
    if (!e.alive || e.ship) continue;
    if (e.role && !(m && m.alive && m.mate === e)) { alone(C, e, m); continue; }
    if (!m || m.mate !== e || !m.alive || E.indexOf(m) < i) continue;
    if (!paired(e) || !paired(m) || e.prey || m.prey) { e.role = m.role = ''; continue; }
    e.roleT += step; m.roleT += step;
    if (!e.role) {
      if (Math.min(e.dist, m.dist) > 5200) continue;          // (still arriving, side by side)
      const first = eye(C, e) >= eye(C, m); part(C, first ? e : m, 'draw'); part(C, first ? m : e, 'hunt'); continue;
    }
    const d = e.role === 'draw' ? e : m, h = d === e ? m : e;
    if (P.dead) { h.roleIn = 0; h.roleT = 0; continue; }
    // out at its side, or long enough on the way: in
    if (!h.roleIn && h.roleT > 1.5 && (h.roleT > PAIR.out || h.atSpot)) {
      h.roleIn = 1; h.roleT = 0; h.fired = false; h.way = 'press'; h.cooldown = Math.min(h.cooldown, C.fair.lock + 0.6);          // (the rules for every missile still hold)
      const x = h.pos.x - P.pos.x, z = h.pos.z - P.pos.z;
      C.emit('pair:hunt', h, d, z * P.fwd.x - x * P.fwd.z > 0 ? 'right' : 'left');
    }
    // change over: it has fired, or had its time, or the player has turned on it
    if (d.roleT > PAIR.least && ((h.roleIn && (h.fired || h.roleT > PAIR.pass)) || eye(C, h) > eye(C, d) + 0.9)) { part(C, h, 'draw'); part(C, d, 'hunt'); C.emit('pair:swap', h, d); }
  }
}
// How much of the player's eye it has: his target, near his nose, near him.
const eye = (C, e) => (C.target === e ? 0.8 : 0) + ((e.pos.x - C.player.pos.x) * C.player.fwd.x + (e.pos.y - C.player.pos.y) * C.player.fwd.y + (e.pos.z - C.player.pos.z) * C.player.fwd.z) / Math.max(e.dist, 1) - e.dist / 7000;
function part(C, e, role) { e.role = role; e.roleT = 0; e.roleIn = 0; e.atSpot = false; e.way = ''; e.fired = false; if (role === 'hunt') { const P = C.player; e.side = (e.pos.z - P.pos.z) * P.fwd.x - (e.pos.x - P.pos.x) * P.fwd.z > 0 ? 1 : -1; } }

// Where its part takes it: writes the goal and returns the speed it wants (0: as any ace flies).
export function pairFlies(C, e, dist, goal) {
  const P = C.player, h = Math.hypot(P.fwd.x, P.fwd.z);
  if (h < 0.3 || dist > 6500) return 0;
  const fx = P.fwd.x / h, fz = P.fwd.z / h, x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z;
  if (e.role === 'draw') {
    // in front of him, showing its tail, swinging a little from side to side; not so near that it is no chase, nor so far that he gives up
    const along = x * fx + z * fz, sway = Math.sin(e.orbit * 1.7) * 520;
    if (along < 250) {          // (it is behind him: past him on the side it is on, flat out, close enough to be seen going by)
      const side = z * fx - x * fz > 0 ? 1 : -1;
      goal.set(P.pos.x + fx * 1700 - fz * side * 420, P.pos.y + 180, P.pos.z + fz * 1700 + fx * side * 420);
      return 395;
    }
    goal.set(P.pos.x + fx * (along + 1500) - fz * sway, P.pos.y + 160 + Math.sin(e.orbit) * 220, P.pos.z + fz * (along + 1500) + fx * sway);
    return Math.min(370, Math.max(225, P.speed + (PAIR.lead - along) * 0.1));
  }
  if (e.roleIn) return dist > 1500 ? 350 : 0;
  // out abeam, on the side it is on already, a little high
  goal.set(P.pos.x + P.vel.x * 1.5 - fz * e.side * PAIR.beam, P.pos.y + 350, P.pos.z + P.vel.z * 1.5 + fx * e.side * PAIR.beam);
  if (e.pos.distanceToSquared(goal) < 800 * 800) e.atSpot = true;
  return Math.min(395, Math.max(320, P.speed + 80));
}

function alone(C, e, gone) {
  const how = e.alone || (Math.random() < 0.5 ? 'fury' : 'cold');
  e.role = ''; e.roleIn = 0; e.mate = null; e.alone = '';
  if (how === 'fury') { e.k = { ...e.k, fire: e.k.fire * 0.72, placed: 0 }; e.turn *= 1.08; e.mvWait = Math.min(e.mvWait, 0.5); e.way = 'press'; e.wayT = 0; e.cooldown = Math.min(e.cooldown, C.fair.lock + 1.5); }
  else { e.k = { ...e.k, spoof: Math.min(0.9, e.k.spoof + 0.15), jink: e.k.jink * 1.08 }; if (e.ace) e.ace.flares += 2; goOut(e, C); }
  C.emit('pair:alone', e, gone, how);
}

export function spawnPair(C, o = {}) {
  const at = { distance: o.distance, height: o.height, hold: o.hold, armour: 280 }, b = o.bearing ?? 0;
  const one = C.spawnAce({ ...at, alone: 'cold', ...o.first, bearing: b - 5, pair: null }), two = one && C.spawnAce({ ...at, alone: 'fury', ...o.second, bearing: b + 5, pair: null });
  if (!two) return one ? [one] : [];
  one.mate = two; two.mate = one; one.lane = -0.5; two.lane = 0.5;
  return [one, two];
}

// ---- in free flight (round 13): every eighth wave from the ninth is a pair with names, and two fighters. (Clear of the waves of the great
// ships.) They fly a kind whose shape is made already, the player's own as a rule: making another in the middle of a flight is a stall.
export const duoDue = wave => wave >= 9 && wave % 8 === 1;
const DUOS = [
  [{ name: 'Sexton', paint: '#2f3a2c', trick: 'cut', last: 'deck' }, { name: 'Bellwether', paint: '#8a6a2a', trick: 'over', last: 'curtain' }],
  [{ name: 'Gannet', paint: '#c9cdd2', trick: 'over', last: 'headon' }, { name: 'Pike', paint: '#1f4a52', trick: 'roll', last: 'deck' }],
  [{ name: 'Mortar', paint: '#6b1f1a', trick: 'roll', last: 'headon' }, { name: 'Thimble', paint: '#4a4560', trick: 'cut', last: 'curtain' }],
];
// Sends them in and returns [how many jets, the words for the notice].
export function duoWave(C, wave) {
  const D = DUOS[((wave - 9) / 8) % DUOS.length], ready = Object.keys(C.friendMesh).filter(id => C.friendMesh[id] && id !== 'transport'), skill = Math.min(5, { easy: 1.6, normal: 2.6, hard: 3.6 }[C.level.id] + (wave - 9) / 16);
  const one = i => ({ ...D[i], aircraft: ready[(i + ready.length - 1) % Math.max(1, ready.length)], skill, armour: 260 }), bearing = Math.random() * 40 - 20;
  C._spawnWave(2, { bearing: bearing + (Math.random() < 0.5 ? -50 : 50), distance: 9600 });
  const P = spawnPair(C, { first: one(0), second: one(1), bearing, distance: 8600, hold: 5 });
  return [2 + P.length, `${D[0].name} and ${D[1].name}, a pair, and 2 fighters`];
}

// ---- what they call to each other: words until they are recorded, and only when neither has a voice of his own
export const LINES = {
  prLeft: 'I am coming in on his left. Keep him looking at you.',
  prRight: 'I am coming in on his right. Keep him looking at you.',
  prSwap: 'He has turned on me. Your turn.',
  prFury: 'You will answer for that.',
  prCold: 'Alone, then. I have all day.',
};
const say = (e, m, key, o) => { if (!e.ace?.voice && !m?.ace?.voice) game.sound?.say?.(key, { who: 'enemy', text: LINES[key], ...o }); };
on('pair:hunt', (e, m, side) => say(e, m, side === 'left' ? 'prLeft' : 'prRight', { pri: 3, every: 26, ttl: 2.5 }));
on('pair:swap', (e, m) => say(e, m, 'prSwap', { pri: 2, every: 34, ttl: 2 }));
on('pair:alone', (e, m, how) => say(e, m, how === 'fury' ? 'prFury' : 'prCold', { pri: 5, every: 10, wait: 1.6, ttl: 5 }));
