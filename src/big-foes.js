// The big enemies and how they think: the jammer, which hides its friends and keeps them between itself and the player, the
// gunship, which comes in low and circles what it hunts with every gun it has, and bombers in their box. Their numbers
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
// (and one whose kind says `close`, a courier down on the deck among the waves, from no further than that: calls.js)
export const hiddenByJam = (C, e, dist, held) => (!!e.jammed && dist > C.jamSee * (held ? 1.25 : 1)) || (e.k.close > 0 && dist > e.k.close * (held ? 1.4 : 1));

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

// ---------------------------------------------------------------- bombers in a box (round 12)
// Bombers sent together fly close, each in its place on the first of them, and their gunners cover each other: whoever sits
// behind one of them is shot at by its neighbours as well. The answer: come at them from ahead or from the side, take one at the
// edge first, and pick up whichever is hurt: at black smoke it cannot keep up and drops out of the box.
const PLACES = [[0, 0, 0], [175, 45, 200], [-175, -40, 200], [0, 80, 400], [350, 0, 400], [-350, 30, 400]];          // (m: right, up, back)
export const COVERING = { gunRange: 1250, gunEvery: 0.16, gunHit: 2, gunSpeed: 820, gunSpread: 0.036 };
let boxes = 0;
export function boxUp(list) {
  if (list.length < 2) return;
  const a = list[0], h = Math.hypot(a.fwd.x, a.fwd.z) || 1, fx = a.fwd.x / h, fz = a.fwd.z / h; boxes++;
  list.forEach((e, i) => {
    const [x, y, z] = PLACES[i % PLACES.length], back = z + 600 * Math.floor(i / PLACES.length);
    e.pack = boxes; e.packN = i; e.timer = -i * 0.8;          // (their bursts one after another)
    if (i) e.pos.set(a.pos.x - fz * x - fx * back, a.pos.y + y, a.pos.z + fx * x - fz * back);
  });
}
// Whoever leads the box now: the first of those still whole (null: this one flies for itself).
function leadOf(C, e) {
  if (!e.pack || e.wound > 1) return null;
  let best = null;
  for (const o of C.enemies) if (o.alive && o.pack === e.pack && o.wound < 2 && (!best || o.packN < best.packN)) best = o;
  return best;
}
// Writes the goal of one that is not the leader and returns the speed it wants, or 0 (it leads, or it is nearly there: its own goal then).
export function boxFlies(C, e, goal) {
  const a = leadOf(C, e);
  if (!a || a === e) return 0;
  if (e.hasGoal && (e.gx - e.pos.x) ** 2 + (e.gz - e.pos.z) ** 2 < 2200 * 2200) return 0;
  const h = Math.hypot(a.fwd.x, a.fwd.z) || 1, fx = a.fwd.x / h, fz = a.fwd.z / h, p = PLACES[e.packN % PLACES.length], back = p[2] + 600 * Math.floor(e.packN / PLACES.length);
  const x = a.pos.x - fz * p[0] - fx * back, y = a.pos.y + p[1], z = a.pos.z + fx * p[0] - fz * back;
  goal.set(x + fx * 1500, y + a.fwd.y * 1500, z + fz * 1500);
  return Math.max(200, (a.speed + clamp((x - e.pos.x) * fx + (z - e.pos.z) * fz, -200, 300) * 0.25) / e.k.speed);
}
// Is the player sitting behind one of its box, where this one's gunner can reach him?
export function covers(C, e, toP, dist, reach, behind) {
  if (!e.pack || dist > COVERING.gunRange || toP.dot(e.fwd) > 0.3 * dist) return false;
  for (const o of C.enemies) if (o !== e && o.alive && o.pack === e.pack && o.dist < reach && _w.subVectors(C.player.pos, o.pos).dot(o.fwd) < behind * o.dist) return true;
  return false;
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
