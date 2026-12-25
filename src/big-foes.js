// Two big enemies of round 10, and how they think: the jammer, which hides its friends and keeps them between itself
// and the player, and the gunship, which comes in low and circles what it hunts with every gun it has. Their numbers
// are in weapon-data.js (KINDS.jammer, KINDS.gunship, JAM); combat.js calls in here, and C is the fight (Combat).
import * as THREE from 'three';
import { JAM } from './weapon-data.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const UP = new THREE.Vector3(0, 1, 0);
const _u = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();

// ---------------------------------------------------------------- the jammer
// Who is hidden now: e.jammed for every jet, C.jammer (the nearest jammer flying, or null) and C.jamSee (how far off a
// hidden jet can still be locked). Looked at five times a second. News 'jam': the jammer, or null when the last is gone.
export function jamStep(C, dt) {
  if ((C.jamT = (C.jamT ?? 0) - dt) > 0 && !(C.jammer && !C.jammer.alive)) return;
  C.jamT = 0.2;
  let near = null, nd = 1e18;
  for (const j of C.enemies) if (j.alive && j.k.jam) { const d = j.pos.distanceToSquared(C.player.pos); if (d < nd) { nd = d; near = j; } }
  if (near || C.jammer) for (const e of C.enemies) {
    if (e.ship) continue;
    let hid = false;
    if (near && e.alive && !e.k.jam) for (const j of C.enemies) if (j.alive && j.k.jam && j.pos.distanceToSquared(e.pos) < j.k.jam.reach * j.k.jam.reach) { hid = true; break; }
    e.jammed = hid;
  }
  C.jamSee = JAM[C.level.id] ?? JAM.normal;
  const was = C.jammer;
  C.jammer = near;
  if (!!was !== !!near) C.emit('jam', near);
}
// Is this jet hidden from a lock at this distance? (a lock already held stretches a little further before it goes)
export const hiddenByJam = (C, e, dist, held) => !!e.jammed && dist > C.jamSee * (held ? 1.25 : 1);

// Where it flies: beyond its escorts, seen from the player. With none left it runs, not so far that it is a chore to
// catch: past nine kilometres it only circles. Writes the goal and returns the speed it wants.
export function jammerFlies(C, e, dt, toP, dist, goal) {
  const P = C.player;
  let n = 0;
  _u.set(0, 0, 0);
  for (const o of C.enemies) if (o.alive && o !== e && !o.ship && !o.k.jam && o.pos.distanceToSquared(e.pos) < 12000 * 12000) { _u.add(o.pos); n++; }
  e.orbit += dt * 0.35;
  if (n) {
    _u.multiplyScalar(1 / n);
    _v.subVectors(_u, P.pos).setY(0);
    if (_v.lengthSq() < 9e4) _v.subVectors(e.pos, P.pos).setY(0);          // (they are all round the player: its own way, then)
    goal.copy(_u).addScaledVector(_v.normalize(), 2700); goal.y = Math.max(goal.y + 250, 1600);
  } else {
    _v.copy(toP).setY(0).normalize();
    if (dist > 9000) goal.set(e.pos.x - _v.z * 3000, e.pos.y, e.pos.z + _v.x * 3000);
    else goal.copy(e.pos).addScaledVector(_v, -3000);
    goal.y = e.pos.y + (2400 - e.pos.y) * 0.3;
  }
  // (it weaves as it goes, so its broad side shows now and then)
  goal.x += Math.cos(e.orbit) * 500; goal.z += Math.sin(e.orbit) * 500;
  return dist < 3200 ? 330 : 285;
}

// ---------------------------------------------------------------- the gunship
// What it is after: something it was sent to hunt (spawn's `hunt`: ships, sites or friends of a mission's, each with a
// pos), then the nearest friend, then the player. A thing on the list is gone when its `alive` is false.
function huntFor(C, e) {
  let best = null, bd = 1e18;
  if (e.hunt) for (const t of e.hunt) {
    if (!t || !t.pos || t.alive === false) continue;
    const d = t.pos.distanceToSquared(e.pos);
    if (d < bd) { bd = d; best = t; }
  }
  if (best) return best;
  if (C.friendsUp > 0) best = C._friendNear(e.pos, 7000);
  return best ?? C.player;
}
export function gunshipFlies(C, e, dt, goal) {
  if ((e.huntT = (e.huntT ?? 0) - dt) <= 0 || !e.prey || e.prey.alive === false) { e.huntT = 1.5; e.prey = huntFor(C, e); }
  const T = e.prey, k = e.k, G = C.ground;
  // it circles: aims for a point on a ring round what it hunts, a little further round than it is now (its left side in)
  const cx = e.hasGoal ? e.gx : T.pos.x, cz = e.hasGoal ? e.gz : T.pos.z, dx = e.pos.x - cx, dz = e.pos.z - cz, d = Math.hypot(dx, dz) || 1;
  const a = Math.atan2(dz, dx) - 0.75 * clamp(k.ring * 2.4 / d, 0.15, 1);
  goal.set(cx + Math.cos(a) * k.ring, 0, cz + Math.sin(a) * k.ring);
  const land = G ? Math.max(0, G(e.pos.x, e.pos.z), G(e.pos.x + e.vel.x * 6, e.pos.z + e.vel.z * 6)) : 0;
  goal.y = e.pos.y + clamp(land + k.low - e.pos.y, -260, 700) * (d > 3000 ? 1 : 0.6);
  return d > 4500 ? 330 : 290;
}
// Its guns: tracer inside gunRange, flak further out, at the player first and at what it hunts when he is not there to
// be shot at. Each side's turret reaches from guns[0] to guns[1] above its own wings, and no further: not over its back.
export function gunshipFires(C, e, dt, toP, dist) {
  const k = e.k, P = C.player;
  let M = null, d = dist;
  if (!P.dead && P.invuln <= 0 && dist < k.flakRange && bears(e, _w.copy(toP), dist)) M = P;
  else if (e.prey && e.prey !== P && e.prey.alive !== false) { d = _w.subVectors(e.prey.pos, e.pos).length(); if (d < k.gunRange && (e.prey.friend ? bears(e, _w, d) : true)) M = e.prey; }
  if (!M) return;
  if ((e.seeT -= dt) <= 0) { e.seeT = 0.5; e.see = !C.landBetween?.(e.pos, M.pos); }
  if (!e.see) return;
  const right = _w.dot(e.right) > 0 ? 1 : -1;
  if (d < k.gunRange) {
    if ((e.timer -= dt) < -1.5) e.timer = 1.5;          // (a second and a half of fire, a second and a half of peace)
    if (e.timer > 0 && (e.gunT -= dt) <= 0) {
      e.gunT = k.gunEvery;
      C._foeRound(C._turret(e, right, _v), k, M.vel ? M : (_still.pos = M.pos, _still));
      if (M !== P && !M.friend && Math.random() < 0.4) { M.hurt?.(k.gunHit, e); C.emit('gunship:hit', e, M); }          // (a mission's own thing: it keeps its own count)
    }
  }
  if (d > 500 && (M === P || M.friend)) C._flakAt(e, dt, d, M, k);
}
const _still = { pos: null, vel: new THREE.Vector3() };
const bears = (e, to, d) => { const up = Math.asin(clamp(_u.copy(UP).applyQuaternion(e.quat).dot(to) / Math.max(d, 1), -1, 1)); return up > e.k.guns[0] && up < e.k.guns[1]; };

// What a hit does to it, by where it comes from (dir: the way the round was going): next to nothing on the armour of its
// belly, a good deal on its back.
export function facing(e, dir) {
  if (!e.k.belly || !dir) return 1;
  const up = _u.copy(UP).applyQuaternion(e.quat).dot(dir) / (dir.length() || 1);
  return up > 0.34 ? e.k.belly : up < -0.34 ? e.k.back : 1;
}
