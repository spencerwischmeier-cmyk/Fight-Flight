// The holes a hit leaves, written down for the replay (round 18): on the tape (src/tape.js, `holes`), each with its time, so that a ship is whole at the start of
// the film and is holed when the missile strikes her. Small ships keep the last two (`hitA`, `hitB`: src/ships.js), the great one in the air its six (`uWound`: src/fortress-look.js).
import { game } from './game.js';
const MOST = 200;
const put = h => { const R = game.replay, T = R?.tape; if (!T?.holes || R.on) return; h.t = T.time; if (T.holes.length >= MOST) T.holes.shift(); T.holes.push(h); };
// a small ship's, as it stands now (and none, when a new ship takes the place of an old one)
export function noteShip(C, e) { const slot = C.enemies.indexOf(e); if (slot >= 0) put({ slot, a: e.hitA || 0, b: e.hitB || 0, i: -1 }); }
export function noteGreat(F, i, w) { F.shown = -1; put({ slot: -1, F, i, x: w.x, y: w.y, z: w.z, w: w.w }); }
// What of it was there at time `t` of the tape (src/replay.js, each frame): on the puppet of a ship, on the great ship
export function shipThen(T, e, slot, t) { let a = 0, b = 0; for (const h of T.holes) { if (h.t > t) break; if (h.slot === slot && h.i < 0) { a = h.a; b = h.b; } } e.hitA = a; e.hitB = b; }
export function greatThen(T, F, t) {
  const W = F.look?.life?.wounds?.value; if (!W) return;
  let n = 0; for (const h of T.holes) if (h.F === F && h.t <= t) n++; if (F.shown === n && F.shownOn === T) return; F.shown = n; F.shownOn = T;
  for (const w of W) w.set(0, 0, 0, 0); for (const h of T.holes) if (h.F === F && h.t <= t) W[h.i].set(h.x, h.y, h.z, h.w);
}
