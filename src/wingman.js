// A wingman worth having (round 11): whom he goes for, that he keeps out of the player's line of fire, and the words for it. combat.js
// (_friendPick, _friend) calls in here; C is the fight. News: 'friend:engage' (the friend, the jet, 'tail' or ''): he has gone
// for a new one of his own choosing; 'tail' when it is the one on the player's tail.
import { game, on } from './game.js';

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

// What he says of it: words until they are recorded (speaker 'wing').
export const LINES = {
  wTail: 'One on your tail, Ember One. I have him.',
  wEngage: 'I am on one of them.',
};
on('friend:engage', (f, e, why) => {
  if (e?.ship) return;
  if (why === 'tail') game.sound?.say?.('wTail', { who: 'wing', text: LINES.wTail, pri: 4, every: 25, ttl: 3 });
  else game.sound?.say?.('wEngage', { who: 'wing', text: LINES.wEngage, pri: 1, every: 60, ttl: 2 });
});
