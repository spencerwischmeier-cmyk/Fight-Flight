// The skimmer (round 21): `kind: 'skimmer'`, forty-four metres of it, that lives five metres over the sea on the air it squeezes under its wing.
// It never climbs and it cannot turn sharply: it makes long straight runs, past or toward what it is after, with a road of torn water behind it.
// How it is fought, which is like nothing else here:
//   from above it is lost in the sea's own echoes: no lock from high up unless one is close (`shy`), so one has to come down to the water;
//   from behind, low down, it rolls charges off its stern that throw columns of water up in one's way: go round them, or come from the side;
//   its two guns, one on each stern, reach all round but not dead ahead: head on it is blind;
//   from further off than its guns it sends missiles up out of the boxes on its back, by the same rules as everybody else's.
// Hurt, it slows; with two engines out it cannot hold itself up for long. Shot down, it meets the water it was flying over (ends.js: 'skip').
//
// combat.spawnSkimmer({ x, z, heading, goal: { x, z }, stay, hold, armed }) sends one; combat.spawn(1, { kind: 'skimmer' }) does too. All optional.
// News: 'skimmer' (e: it is there), 'skimmer:charge' (pos: a column goes up), 'skimmer:down' (e, by); with a goal, 'through' when it gets there.
import * as THREE from 'three';
import { game } from './game.js';
import { addKind, pointAlong } from './foe-kinds.js';
import { SKIMMER_TURRETS, SKIMMER_TUBES, KEEL } from './enemy-shapes.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), rnd = (k = 1) => (Math.random() * 2 - 1) * k, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const hear = (name, pos, gain = 1, ref = 900) => { try { game.sound?.play?.(name, { pos, gain, ref }); } catch (e) { /* only sound */ } };
export const SKIM = {
  fast: 158, slow: 118, turn: 9.5 * DEG,          // m/s on a run and in a turn; how fast it comes round (radians a second)
  high: KEEL + 2.1,                               // its middle over the water (m): its keels two metres clear
  clutter: 420, near: 1500,                       // a jet more than this far above it has to be nearer than that to lock it (m)
  beyond: 2200,                                   // how far past what it is after a run goes on (m)
  mslMin: 1500, mslRange: 6500, mslEvery: 11,
  chargeEvery: { easy: 2.4, normal: 1.5, hard: 1.1 }, warn: { easy: 1.7, normal: 1.35, hard: 1.15 }, chargeHit: 9, wide: 23, tall: 82,          // (warn: seconds before the jet gets there that the column goes up)
};
// Its guns fire at the pace of a gunship's; they lead a little less well, for the deck under them shakes
const GUN = { gunRange: 1550, gunEvery: 0.14, gunHit: 3, gunSpeed: 850, gunSpread: 0.035 };
export const CHARGES = 5, FALL = 2.35;          // (how many may be out at once; seconds from the stern to the water)

addKind({
  id: 'skimmer', name: 'Skimmer', many: 'skimmers', tag: 'SKIMMER', armour: 460, speed: 0.55, turn: 0.4, size: 2.5, tint: [1, 1, 1], gap: 2,
  brain: 'skimmer', fire: 0, hold: 1, fireRange: 0, fireCone: 0, evade: false, flareAt: 1300, flareEvery: 0.6, spoof: 0.15, score: 450,
  bank: 0.16, roll: 0.8, burner: false, low: 6, pieces: 9, own: flies, shy, lost: down,
});

const _g = new THREE.Vector3(), _f = new THREE.Vector3(), _t = new THREE.Vector3(), _i = new THREE.Quaternion();
const land = (C, x, z) => (C.ground ? C.ground(x, z) : 0);          // (0 or less: water)

// From high above there is nothing to lock: only the sea. Come down, or come close.
function shy(C, e, dist) {
  if (dist < SKIM.near || C.player.pos.y - e.pos.y < SKIM.clutter) return 1;
  if (C.target === e && dist < 7000 && C.now > (C.shySeaT ?? 0)) { C.shySeaT = C.now + 25; C.toast('Lost against the sea: come down low to lock it', 'info'); }
  return 0;
}
const fresh = e => ({ h: Math.atan2(-e.fwd.x, -e.fwd.z), aim: 0, landT: 0, veer: 0, run: 0, stay: 0, armed: true, salvo: 4 + Math.random() * 3, tube: 0, gunT: 0, burst: 0, seeT: 0, seen: true, dropT: 1.5, told: false, bob: Math.random() * 6, foamT: 0,
  charges: Array.from({ length: CHARGES }, () => ({ on: false, t: 0, up: -1, hit: false, pos: new THREE.Vector3(), vel: new THREE.Vector3() })) });

export function spawnSkimmer(C, o = {}) {
  const at = o.x != null ? { x: o.x, z: o.z } : openSea(C); if (!at) return null;
  const [e] = C.spawn(1, { kind: 'skimmer', bearing: 0, distance: 7000 }); if (!e) return null;
  const P = C.player.pos, to = o.goal ?? P, h = o.heading != null ? o.heading * DEG : Math.atan2(-(to.x - at.x), -(to.z - at.z)) + (o.goal ? 0 : 0.5 * (Math.random() < 0.5 ? -1 : 1));
  e.pos.set(at.x, SKIM.high, at.z); e.fwd.set(-Math.sin(h), 0, -Math.cos(h)); e.speed = SKIM.fast; e.vel.copy(e.fwd).multiplyScalar(e.speed); pointAlong(e.fwd, 0, e.right, e.quat); e.dist = e.pos.distanceTo(P);
  const w = e.wing = fresh(e); w.aim = h; w.stay = o.stay ?? 0; if (o.hold != null) w.salvo = o.hold; if (o.armed === false) w.armed = false;
  e.hasGoal = !!o.goal; if (o.goal) { e.gx = o.goal.x; e.gz = o.goal.z; } else nextRun(C, e, w);
  C.emit('skimmer', e); return e;
}
// Open sea ahead of the jet, room enough for a run: null when there is none.
function openSea(C) {
  const P = C.player, h0 = Math.atan2(-P.fwd.x, -P.fwd.z);
  for (const d of [6500, 5200, 8200]) for (let k = 0; k < 11; k++) {
    const h = h0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 17 * DEG, x = P.pos.x - Math.sin(h) * d, z = P.pos.z - Math.cos(h) * d; let open = true;
    for (let i = 0; i < 9 && open; i++) { const a = i * 0.785, r = i ? 1500 : 0; if (land(C, x + Math.cos(a) * r, z + Math.sin(a) * r) > 0 || land(C, x + (P.pos.x - x) * i / 14, z + (P.pos.z - z) * i / 14) > 0) open = false; }
    if (open) return { x, z };
  }
  return null;
}
// Free flight: waves 5, 11, 17 ... (where the second convoy was, and every other one after it: it comes instead)
export const skimmerDue = wave => wave >= 5 && wave % 6 === 5;
export function skimmerWave(C, wave) { return skimmerDue(wave) && spawnSkimmer(C, { stay: 150, hold: 9 }) ? 1 : 0; }

// Where the next run ends: past the jet, not quite over it, so that its whole length goes by
function nextRun(C, e, w) {
  const P = C.player, x = P.pos.x + P.vel.x * 5, z = P.pos.z + P.vel.z * 5, dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz) || 1, a = (w.veer || (Math.random() < 0.5 ? 1 : -1)) * (0.12 + 0.2 * Math.random()), c = Math.cos(a), s = Math.sin(a), far = d + SKIM.beyond;
  e.gx = e.pos.x + (dx * c - dz * s) / d * far; e.gz = e.pos.z + (dx * s + dz * c) / d * far; w.run = 0; w.veer = 0;
}

// How far off the shore is that way (m), or 0 when there is none within two kilometres
function ashore(C, p, h) { if (!C.ground) return 0; const x = -Math.sin(h), z = -Math.cos(h); for (let s = 200; s < 2300; s += s < 1000 ? 200 : 400) if (C.ground(p.x + x * s, p.z + z * s) > 0) return s; return 0; }

function flies(C, e, dt) {
  const w = e.wing ??= Object.assign(fresh(e), { late: true }), P = C.player, pos = e.pos, vel = e.vel;
  if (w.late) { w.late = false; w.aim = w.h; if (!e.hasGoal) nextRun(C, e, w); C.emit('skimmer', e); }
  const toP = _t.subVectors(P.pos, pos), dist = e.dist = toP.length();
  if (w.stay > 0 && (w.stay -= dt) <= 0) { if (dist > 6500) { let any = false; for (const c of w.charges) any ||= c.on; if (!any) { C.remove(e); return; } } w.stay = 3; }          // (free flight does not wait for it for ever)
  // flares, when one of the player's missiles is close
  let td = 1e9; for (const m of C.missiles) if (m.alive && m.target === e) td = Math.min(td, m.pos.distanceTo(pos));
  if (td > 1e8) e.flared = 0; else if (td < e.k.flareAt && (e.flareT -= dt) <= 0 && e.flared < 3) { e.flareT = e.k.flareEvery; e.flared++; C._flares(pos, vel, 1); if (e.flared === 1) C.emit('enemyFlare', pos); }

  // its run: straight for a place beyond the jet, or for where it was sent; then round, and back again
  const gx = e.gx - pos.x, gz = e.gz - pos.z, gd = Math.hypot(gx, gz) || 1; w.run += dt;
  if (e.hasGoal) { if (gd < 420) { C._through(e); return; } }
  else if (gd < 500 || (w.run > 9 && (gx * e.fwd.x + gz * e.fwd.z) < 0) || w.run > 60 || dist > 11000 && w.run > 12) nextRun(C, e, w);
  // land ahead: twice a second it looks along the way it wants to go, and further round to each side until the way is open
  if ((w.landT -= dt) <= 0) {
    w.landT = 0.4; const want = Math.atan2(-(e.gx - pos.x), -(e.gz - pos.z)); w.aim = want; w.block = 0;
    if (ashore(C, pos, want) || ashore(C, pos, w.h)) {          // (of all the ways round, the one that is open and costs the least: near where it wants to go, and not far from the way it points)
      let best = 1e9; for (let i = 0; i < 24; i++) { const h = i * 0.2618, shut = ashore(C, pos, h), c = Math.abs(wrap(h - want)) + 1.3 * Math.abs(wrap(h - w.h)) + (shut ? 9 - shut * 0.002 : 0); if (c < best) { best = c; w.aim = h; } }
      const near = ashore(C, pos, w.h); w.block = near && near < 1000 ? 9 : 1;          // (it is about to run aground: it turns harder, and slows)
    }
  }
  const hp = e.hp / e.maxHp, weak = (e.pipe >= 0 ? 0.86 : 1) * (hp < 0.3 ? 0.82 : 1), off = wrap(w.aim - w.h), rate = SKIM.turn * (w.block > 8 ? 2.6 : 1), turn = clamp(off * 0.7, -rate, rate);
  w.rate = (w.rate ?? 0) + (turn - (w.rate ?? 0)) * Math.min(1, dt * (w.block > 8 ? 4 : 1.6)); e.heading = w.h = wrap(w.h + w.rate * dt);
  const busy = Math.min(1, Math.abs(w.rate) / SKIM.turn); e.speed += ((SKIM.fast + (SKIM.slow - SKIM.fast) * busy) * weak - e.speed) * Math.min(1, dt * 0.35);
  // it rides the swell: never quite level, its inner wingtip a hand over the water in a turn
  w.bob += dt; const y = SKIM.high + 0.45 * Math.sin(w.bob * 1.9) + 0.3 * Math.sin(w.bob * 3.1 + 1) + busy * 1.6 - (hp < 0.3 ? 0.7 : 0);
  e.fwd.set(-Math.sin(w.h), 0, -Math.cos(w.h)); vel.copy(e.fwd).multiplyScalar(e.speed); vel.y = clamp((y - pos.y) * 2, -8, 8); pos.addScaledVector(vel, dt); if (pos.y < SKIM.high - 1.4) pos.y = SKIM.high - 1.4;
  const ground = land(C, pos.x, pos.z); if (ground > 0) { pos.y = Math.max(pos.y, ground + 9); }          // (a spit of sand: over it)
  e.bank += (clamp(-w.rate / SKIM.turn, -1.3, 1.3) * e.k.bank + 0.012 * Math.sin(w.bob * 1.3) - (e.pipe >= 0 ? 0.03 * Math.sin(w.bob * 5) : 0) - e.bank) * Math.min(1, dt * e.k.roll);
  _f.copy(e.fwd); _f.y = 0.022 + 0.010 * Math.sin(w.bob * 1.9 + 1.2); _f.normalize(); pointAlong(_f, e.bank, e.right, e.quat);
  e.burn = 0;

  if ((w.seeT -= dt) <= 0) { w.seeT = 0.4; w.seen = dist < 7500 && !C.hidden(pos, P.pos); }
  const fight = w.armed && w.seen && !P.dead && !(P.invuln > 0);
  if (fight) { guns(C, e, w, toP, dist, dt); missiles(C, e, w, toP, dist, dt); drops(C, e, w, toP, dist, dt); }
  charges(C, w, dt);
  if (e.hp < e.maxHp * 0.99) C._wear(e);
}

// The two stern guns: bursts, from the ends of the barrels that are drawn. They cannot bear on what is ahead of its bows.
function guns(C, e, w, toP, dist, dt) {
  if (dist > GUN.gunRange) { w.burst = Math.min(w.burst, 0.6); return; }
  if ((w.burst -= dt) < -1.7) w.burst = 1.3;
  if (w.burst <= 0 || (w.gunT -= dt) > 0) return;
  if (toP.dot(e.fwd) > 0.86 * dist) return;
  w.gunT = GUN.gunEvery; w.side = -(w.side ?? 1);
  const own = C.movingParts?.muzzle(e, w.side, _g); if (!own) _g.fromArray(SKIMMER_TURRETS[w.side > 0 ? 0 : 1].at).applyQuaternion(e.quat).add(e.pos);
  C._foeRound(_g, GUN);
}
// Its missiles go up out of the boxes and lean over: the smoke of it stands over the sea for miles
function missiles(C, e, w, toP, dist, dt) {
  const good = dist > SKIM.mslMin && dist < SKIM.mslRange; if (good) w.salvo -= dt;
  if (!C._ask(e, dist, toP, good && w.salvo <= C.fair.lock, dist > SKIM.mslMin * 0.8 && dist < SKIM.mslRange * 1.1, dt) || w.salvo > 0) return;
  C.threat = null; w.salvo = SKIM.mslEvery * (0.8 + Math.random() * 0.5) * C.level.fire; sends(C, e, w, toP, dist);
}
export function sends(C, e, w, toP, dist) {
  const T = SKIMMER_TUBES[w.tube = (w.tube + 1) % 4]; _g.set(T[0], T[1], T[2]).applyQuaternion(e.quat).add(e.pos); _f.copy(toP).normalize().multiplyScalar(0.35).addScaledVector(e.fwd, 0.4); _f.y = Math.max(_f.y, 0) + 0.95;
  C._launch(_g, _f, 90, C.playerTarget, false);
  if (dist < 5000) { C._spawn('flash', _g, e.vel.x, 2, e.vel.z, 0.12, 2, 7); for (let i = 0; i < 5; i++) { _g.y -= 0.4; C._spawn('smoke', _g, e.vel.x * 0.45 + rnd(7), 3 + rnd(3), e.vel.z * 0.45 + rnd(7), 2 + Math.random(), 2.4, 11); } }
  C.emit('skimmer:launch', e);
}
// A jet low behind it: a charge over the stern, thrown out to the side the jet is on
function drops(C, e, w, toP, dist, dt) {
  const P = C.player, along = toP.dot(e.fwd);
  if (!(along < -0.72 * dist && dist > 320 && dist < 2100 && P.pos.y < 300 && P.vel.dot(e.fwd) > 60)) { w.dropT = Math.max(w.dropT, 0.5); return; }
  if ((w.dropT -= dt) > 0) return;
  const c = w.charges.find(c => !c.on); if (!c) return;
  w.dropT = (SKIM.chargeEvery[C.level.id] ?? 1.5) * (0.8 + 0.4 * Math.random());
  // (it is thrown to where it will lie on the line the jet is coming down, and never quite well: to one side of it or the other)
  c.on = true; c.t = 0; c.up = -1; c.hit = false; c.pos.set(0, 3, 22).applyQuaternion(e.quat).add(e.pos); c.vel.copy(e.vel).multiplyScalar(0.35); c.vel.y = 13;
  const v = Math.hypot(P.vel.x, P.vel.z) || 1, vx = P.vel.x / v, vz = P.vel.z / v, lx = c.pos.x + c.vel.x * FALL - P.pos.x, lz = c.pos.z + c.vel.z * FALL - P.pos.z, off = clamp((lx * vz - lz * vx) + (Math.random() < 0.5 ? -1 : 1) * (4 + 30 * Math.random()), -170, 170) / FALL;
  c.vel.x -= vz * off; c.vel.z += vx * off;
  hear('mineDrop', c.pos, 0.6);
  if (!w.told) { w.told = true; C.toast('Charges off its stern: stay out of its wake', 'bad'); }
}
// The charges in the water: each goes off just before the jet gets to it, and for two seconds its column stands in the way
function charges(C, w, dt) {
  const P = C.player;
  for (const c of w.charges) {
    if (!c.on) continue; c.t += dt;
    if (c.up < 0) {
      if (c.pos.y > 0.3) { c.vel.y -= 14 * dt; c.pos.addScaledVector(c.vel, dt); if (c.pos.y <= 0.3) { c.pos.y = 0.2; c.vel.set(0, 0, 0); C._spawn('foam', c.pos, 0, 3, 0, 1, 1.5, 6); } continue; }
      const dx = c.pos.x - P.pos.x, dz = c.pos.z - P.pos.z, v = Math.hypot(P.vel.x, P.vel.z) || 1, ahead = (dx * P.vel.x + dz * P.vel.z) / v, wide = Math.abs(dx * P.vel.z - dz * P.vel.x) / v;
      if (ahead < 0 && c.t > 0.5 || c.t > 9) { c.on = false; continue; }          // (gone by: it sinks)
      if (ahead < v * (SKIM.warn[C.level.id] ?? 1.35) && wide < 260) { c.up = 0; C._geyser(_g.set(c.pos.x, 3, c.pos.z), 1.2); C.scars.add(c.pos, 0, 26, 0, 9); C._spawn('flash', _g, 0, 20, 0, 0.09, 6, 20); hear('splashBig', c.pos, 1, 1200); C.emit('skimmer:charge', c.pos); }
    } else {
      c.up += dt; if (c.up > 2.3) { c.on = false; continue; }
      const tall = SKIM.tall * Math.min(1, c.up * 3.2) * (c.up > 1.4 ? 1 - (c.up - 1.4) * 0.8 : 1), dx = c.pos.x - P.pos.x, dz = c.pos.z - P.pos.z;
      if (!c.hit && !P.dead && !(P.invuln > 0) && P.pos.y < tall && dx * dx + dz * dz < SKIM.wide * SKIM.wide) { c.hit = true; C._hurt(SKIM.chargeHit * C.level.hit * C.up.hit, 'flak'); C.emit('splash', P.pos, 1); }
    }
  }
}
// Drawn with the jets (combat.js, _drawJets): water torn up under the wing by four engines and flung out behind, two jets of it off the sterns, lace at the bows. S: the sprites.
export function skimmerSpray(S, e, d, now, day = 1) {
  if (d > 5200 || e.pos.y > 16) return;          // (asks for nothing that the replay does not know)
  const v = clamp(e.speed / SKIM.fast, 0, 1), near = clamp((d - 25) / 60, 0, 1) * (0.55 + 0.45 * day), pale = 0.4 + 0.6 * day, many = d < 1600 ? 3 : 2, fx = e.fwd.x, fz = e.fwd.z, rx = -fz, rz = fx, was = S.floor; S.floor = -1;
  // (off each stern a jet of it, torn, that rises and falls; behind that it opens and thins)
  for (let i = 0; i < many * 2; i++) {
    const s = i & 1 ? -1 : 1, j = i >> 1, n = now * (2.3 - 0.4 * j) + i * 0.37 + e.orbit, t = n % 1, back = 21 + 19 * j + (6 + 12 * j) * t, out = (8.4 + 1.5 * j) * s, l = 8 + 6 * j, tall = (3.2 + 2.6 * j) * (0.8 + 0.35 * Math.sin(n * 7.1)) * v;
    _g.set(e.pos.x - fx * back + rx * out, 1.2 + tall * 0.55, e.pos.z - fz * back + rz * out);
    S.add(_g, tall, 0, 0, 0, (j ? 0.2 : 0.42) * (1 - 0.6 * t * (j ? 1 : 0.3)) * near * v, i * 0.31 + Math.floor(n) * 0.77, j ? 5 : 4, pale); S.streak(-fx * l + rx * s * 1.6, 1.6 + 0.8 * j, -fz * l + rz * s * 1.6);
  }
  // under the wing, and out past its tips: a low white blast of it
  for (let i = 0; i < 3; i++) { const o = (i - 1) * 9; _g.set(e.pos.x + fx * (i === 1 ? 2 : -7) + rx * o, 1.3, e.pos.z + fz * (i === 1 ? 2 : -7) + rz * o); S.add(_g, i === 1 ? 3.6 : 2.4, 0, 0, 0, 0.3 * near * v, Math.floor(now * 9 + i * 0.4) * 0.37 + i, 5, pale); S.streak(-fx * 11 + rx * o * 0.4, 0, -fz * 11 + rz * o * 0.4); }
  // and what hangs over its wake for a while: a thin mist, wider and fainter the longer it has been there
  for (let i = 0; i < 5; i++) { const n = now * 0.9 + i * 0.2, t = n % 1, back = 60 + 200 * t, size = 7 + 9 * t; _g.set(e.pos.x - fx * back + rx * 5 * Math.sin(Math.floor(n) * 2.3 + i * 1.9), size * 0.42, e.pos.z - fz * back + rz * 5 * Math.sin(Math.floor(n) * 2.3 + i * 1.9)); S.add(_g, size, 0, 0, 0, 0.13 * Math.sin(3.14 * Math.min(1, 0.12 + t)) * v * near, i * 1.31 + Math.floor(n) * 0.57, 0.9, pale); S.streak(-fx * size * 1.2, 0, -fz * size * 1.2); }
  S.floor = was;
}
function down(C, e, by) { const w = e.wing; if (w) { for (const c of w.charges) c.on = false; } C.emit('skimmer:down', e, by); }
