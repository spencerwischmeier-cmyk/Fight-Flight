// Hits on what floats and what stands on the ground (round 12), for combat.js: sparks and plates off steel, earth or stone
// thrown up off land, a column of water for a miss, and the fires that ships and wrecked sites burn with. C is the fight.
// Nothing here decides what a hit costs. The fires are worked out from the clock and from what the thing itself says (its
// armour, `sink`, `down`), like those in scars.js: they take no puffs from the fight's pool, and the replay shows them too.
import * as THREE from 'three';
import { READY as PICTURES } from './burst-picture.js';
import { SHIP_SCALE, SINK } from './weapon-data.js';
import { sparks } from './hits.js';
import { struckAt, broken, breaks } from './ships.js';
import { noteShip } from './foe-marks.js';
import { game } from './game.js';

const rnd = (k = 1) => (Math.random() * 2 - 1) * k, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _v = new THREE.Vector3();
const near2 = (C, p) => p.distanceToSquared(C.player.pos);

// The two great noises (round 18), as they begin: her back going, a radar's tower toppling. In the replay too. (A recording that is not there is only silence.)
export function goes(e, past, dt) {
  const at = e.site ? (e.kind === 'radar' ? 0.5 : -1) : breaks(e) ? SINK / 3 : -1; if (at < 0 || !(dt > 0) || past < at || past - dt >= at) return;
  try { game.sound?.play?.(e.site ? 'towerFall' : 'shipBreak', { pos: e.pos, gain: 1, ref: e.site ? 900 : 1700 }); } catch (err) { /* silence */ }
}

// A plate torn off: one of the fight's pieces, dark and scorched, spinning up and away.
export function plate(C, pos, vx, vy, vz, size, glow = false) {
  const B = C.bits; let b = null;
  for (let i = 0; i < B.length; i++) if (!B[i].alive) { b = B[i]; break; }
  if (!b) return;
  const g = 0.1 + Math.random() * 0.22;
  b.alive = true; b.age = 0; b.life = 2.2 + Math.random() * 2; b.seed = Math.random() * 7; b.pos.copy(pos); b.vel.set(vx, vy, vz);
  b.scale.set(size * (0.8 + Math.random()), size * 3, size * (0.6 + Math.random() * 0.8)); b.quat.set(rnd(), rnd(), rnd(), 1).normalize(); b.axis.set(rnd(), rnd(), rnd() + 0.01).normalize();
  b.rate = 5 + Math.random() * 8; b.drag = 0.3; b.fire = glow; b.r = g; b.g = g * 0.92; b.b = g * 0.84;
  b.ribbon = glow ? C.trails.open(1.6, 0.2, 2.4, 0.5, 0.2) : -1;
}

// A missile, a rocket or a bomb has hit a ship or a site (`at`: where it went off; dir: the way it was going).
export function steelHit(C, e, at, how) {
  const k = how === 'rocket' ? 0.65 : 1, far = near2(C, e.pos) > 49e6;
  if (e.ship && !e.site) { struckAt(e, at === e.pos ? C.player.pos : at); noteShip(C, e); }          // (the hole stays: src/foe-worn.js)
  _a.copy(at); if (!e.site) { _a.lerp(e.pos, 0.55); _a.y = clamp(_a.y, 5, 16 * SHIP_SCALE); } else _a.lerp(e.pos, 0.6);          // (its fuse goes off a little short of the plating)
  _b.subVectors(C.player.pos, e.pos).normalize().multiplyScalar(26); _b.y += 24;          // (back the way it came from, and up)
  if (C.cold?.near(_a)) C._spawn('flash', _a, 0, 0, 0, 0.09, 3 * k, 10 * k); else C._spawn('boil', _a, _b.x * 0.4, _b.y * 0.7, _b.z * 0.4, 1.3, 4 * k, 17 * k);          // (cold: on a tower's wall, src/cold-burst.js)
  if (far) return;
  sparks(C, _a, _b, how === 'rocket' ? 6 : 11, 62 * k, 2.2);
  for (let i = 0, n = how === 'rocket' ? 1 : 3; i < n; i++) plate(C, _a, _b.x + rnd(24), 26 + Math.random() * 34, _b.z + rnd(24), 1.6 * k, i === 0);
  if (e.site) for (let i = 0; i < 4; i++) C._spawn('clod', _a, rnd(30), 24 + Math.random() * 34, rnd(30), 1.4 + Math.random(), 1.2 * k, 0.7 * k);
}
// A gun round on steel: sparks back off it, and now and then a plate.
export function steelRound(C, pos, k) {
  const n = C.strikeN = (C.strikeN ?? 0) + 1;
  _b.subVectors(C.player.pos, pos).normalize().multiplyScalar(30); _b.y += 16;
  C._spawn('flash', pos, 0, 0, 0, 0.07, 1.8 * k, 7 * k); sparks(C, pos, _b, 4, 46, 1.7 * k);
  if (n % 2) C._spawn('smoke', pos, _b.x * 0.2, 7, _b.z * 0.2, 0.75, 1.0, 5.5 * k);          // (grey: burnt paint and rust, not steam)
  if (n % 5 === 0) plate(C, pos, _b.x + rnd(16), 18 + Math.random() * 20, _b.z + rnd(16), 0.8 * k);
}
// A gun round into the land: a spurt of earth; on a steep place, or high up where it is bare, stone: paler, and it sparks.
export function groundRound(C, pos, k) {
  const G = C.ground, n = C.strikeN = (C.strikeN ?? 0) + 1;
  if (near2(C, pos) > 16e6) { if (n % 2) C._spawn('dust', pos, rnd(3), 12, rnd(3), 1.1, 1.4 * k, 8 * k); return; }
  const stone = pos.y > 260 || (G && Math.abs(G(pos.x + 5, pos.z) - G(pos.x - 5, pos.z)) + Math.abs(G(pos.x, pos.z + 5) - G(pos.x, pos.z - 5)) > 9);
  // (stone goes to grey powder, in a hard little burst; earth to a brown spurt that hangs)
  C._spawn(stone ? 'smoke' : 'dust', pos, rnd(3), 15 + Math.random() * 12, rnd(3), 0.9 + Math.random() * 0.5, 0.9 * k, (stone ? 5.5 : 7) * k);
  if (stone) { sparks(C, pos, null, 2, 30, 1.2 * k); if (n % 2) C._spawn('clod', pos, rnd(16), 16 + Math.random() * 16, rnd(16), 0.8, 0.45 * k, 0.3 * k); }
  else C._spawn('clod', pos, rnd(9), 20 + Math.random() * 18, rnd(9), 0.9, 0.7 * k, 0.4 * k);
}
// A gun round into the sea: a thin spurt.
export function waterRound(C, x, z, k) {
  _a.set(x, 2.2, z);
  if (near2(C, _a) > 25e6) return;
  // (a white spire as high as a house, and round its foot the spray it was thrown out of)
  C._spawn('spout', _a, rnd(2), 19 + Math.random() * 11, rnd(2), 1.15, 0.9 * k, (3.0 + Math.random() * 1.2) * k); C.strikeN = (C.strikeN ?? 0) + 1;
  if (C.strikeN % 2 === 0) C._spawn('foam', _a, rnd(5), 3, rnd(5), 1.1, 1 * k, 5.5 * k);
}
// A missile or a rocket into the sea: a white column that goes up, hangs and falls back, and a ring of foam.
export function waterColumn(C, pos, k) {
  _a.set(pos.x, 3, pos.z);
  const far = near2(C, _a) > 49e6;
  if (PICTURES.burst) C._geyser(_a, 0.45 * k); else for (let i = 0, n = far ? 2 : 4; i < n; i++) C._spawn('spout', _a, rnd(5), (17 + i * 10) * Math.sqrt(k), rnd(4), 1.8 + i * 0.25, 6 * k, (15 - i * 1.6) * k);
  if (far) return;
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd(0.3), v = 30 * Math.sqrt(k); C._spawn('foam', _a, Math.cos(a) * v, 5, Math.sin(a) * v, 1.3, 3.5 * k, 11 * k); }
  C.scars.add(pos, 0, 17 * k, 0, 9);
}

// Something stored goes up in a wrecked site (combat.js, _burning): fuel in rolling fireballs, a missile site's rounds as
// burning streaks every which way; the last of a depot's is the big one.
export const popsOf = k => (k.chain ? 7 : k.mslRange ? 5 : k.gunRange ? 2 : 0);
export function cookOff(C, e) {
  const k = e.k, left = e.pops, r = k.chain ? 20 : 11;
  _a.copy(e.pos); _a.x += rnd(r); _a.y += 2 + Math.random() * 8; _a.z += rnd(r);
  if (k.chain && left === 0) { C.groundBlast(_a.copy(e.pos), 2.1); return; }
  C.explode(_a, k.chain ? 0.9 + Math.random() * 0.7 : 0.55, k.chain ? 0.4 : 1);
  if (near2(C, _a) > 49e6) return;
  for (let i = 0, n = k.chain ? 2 : k.mslRange ? 3 : 1; i < n; i++) {
    const a = Math.random() * 6.3, v = k.mslRange ? 60 + Math.random() * 90 : 30 + Math.random() * 40, p = C._spawn('ember', _a, Math.cos(a) * v, 40 + Math.random() * 70, Math.sin(a) * v, 1.8 + Math.random() * 1.4, 2, 0.8);
    if (p) p.ribbon = C.ribbons.open(2.2, 0.4, 4, 0.6, k.mslRange ? 0.7 : 0.16);
  }
}

// Every ship that is badly hit or going down, and every wrecked site that still burns (S: the sprites). A ship has up to three
// fires along its deck, one at three quarters of its armour gone from whole, all of them as it dies; the water puts them out.
const ALONG = [-0.05, 0.27, -0.29];
// turn: 1 for all but the flames of sites, 2 for those alone (drawn after the fight's own puffs).
export function surfaceFires(S, C, cam, now, turn) {
  const E = C.enemies, F = C.scars;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    if (!e.ship || e.fort || (turn === 2 && !e.site)) continue;
    if (e.site) {
      if (!e.wreck || e.sink <= 0) continue;
      const k = e.k.chain ? 2.1 : 1.25, age = e.k.burn - e.sink;
      F.fire(S, e.pos.x, e.pos.y - e.k.aim + 3, e.pos.z, k, 10 * k, clamp(e.sink / 5, 0, 1), age + 1.5, (i * 0.37) % 1, 1.1, cam, now, null, turn, e.k.chain ? 7 : 3);
      continue;
    }
    const dying = !e.alive && e.sink > 0, hurt = 1 - e.hp / e.maxHp, n = dying ? 3 : !e.alive ? 0 : hurt >= 0.75 ? 3 : hurt >= 0.5 ? 2 : hurt >= 0.28 ? 1 : 0;
    for (let j = 0; j < n; j++) {
      // (it goes under by one end first: `trim`; what is under water does not burn)
      const at = ALONG[j] * e.k.length, y = 9.5 * SHIP_SCALE - e.down + Math.sin(e.trim) * at + Math.sin(broken(e)) * Math.abs(at);
      if (y < 1.5) continue;
      F.fire(S, e.pos.x + e.fwd.x * at, y, e.pos.z + e.fwd.z * at, (dying ? 2.5 : 1.5) * (j ? 0.8 : 1), dying ? 11 : 6, dying ? 1 : 0.55 + 0.4 * hurt, dying ? SINK - e.sink + 9 : 99 + now % 3000, (i * 0.29 + j * 0.41) % 1, dying ? 1 : 0.6, cam, now, e.vel);
    }
  }
}
