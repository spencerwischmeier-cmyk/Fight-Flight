// Helicopters: `kind: 'heli'`, slim, with rocket drums and a chin gun, and `kind: 'lifter'`, a fat unarmed carrier with two
// rotors side by side. They fly as nothing else here does: low over land, round ships and between the walls of the gorge, they
// hover, they turn on the spot, and they lean the way they go. Near the ground they are hard to lock (the radar sees the
// ground as well): get close, or use the gun, where one burst is enough. Their shapes are in src/enemy-shapes.js, their
// rotors in src/foe-moving.js.
//
// combat.spawnHelis({...}) sends some (see below); combat.spawn(n, { kind: 'heli', ... }) does too, as for any other kind.
import * as THREE from 'three';
import { game } from './game.js';
import { addKind } from './foe-kinds.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), rnd = (k = 1) => (Math.random() * 2 - 1) * k, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const hear = (name, pos, gain = 1, ref = 900) => { try { game.sound?.play?.(name, { pos, gain, ref }); } catch (e) { /* only sound */ } };
export const HELI = {
  fast: 72, push: 15, yaw: 1.5,          // its speed (m/s), how hard it can push itself about (m/s a second), how fast it turns on the spot (radians a second)
  high: 62, hide: 20, pop: 95,           // how high it flies over what is under it, how low it goes when a missile comes, how high it pops up to shoot (m)
  see: 4600, near: 850, far: 1500,       // it turns on the jet from here; it tries to keep between these two (m)
  clutter: 130, slow: 0.4, reach: 3300,  // under this height a lock takes 1 / slow times as long, and only from inside reach (m)
};
// Its rockets fly as heavy tracer does: straight, slow enough to be seen coming, and nothing to lock with.
const ROCKET = { gunSpeed: 430, gunRange: 1900, gunHit: 9, gunSpread: 0.017 }, CHIN = { gunSpeed: 820, gunRange: 1200, gunHit: 2, gunSpread: 0.034, gunEvery: 0.12 };
const VOLLEY = { easy: [4, 9], normal: [6, 7], hard: [6, 5.5] };          // rockets in a volley, seconds between volleys (Hard: eight until round 22, four of which could strike in half a second: 57 off him)

const both = { speed: 0.25, turn: 1, tint: [1, 1, 1], brain: 'heli', fire: 0, hold: 1, fireRange: 0, fireCone: 0, evade: false, flareAt: 1500, flareEvery: 0.6, bank: 0.5, roll: 2, burner: false, low: 60, own: flies, shy, lost: down };
addKind({ ...both, id: 'heli', name: 'Helicopter', many: 'helicopters', tag: 'HELI', armour: 60, size: 0.95, gap: 0.5, spoof: 0.3, score: 150, fall: [1.4, 1], pieces: 5 });
addKind({ ...both, id: 'lifter', name: 'Lifter', many: 'lifters', tag: 'LIFTER', armour: 110, size: 1.5, gap: 0.7, spoof: 0.25, score: 200, fall: [1.7, 1.1], pieces: 7 });
export const isHeli = e => e.kind === 'heli' || e.kind === 'lifter';

const _g = new THREE.Vector3(), _f = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const groundAt = (C, x, z) => (C.ground ? Math.max(0, C.ground(x, z)) : 0);

// How quickly it can be locked: slowly while it is down among the ground's own echoes, and not at all from far off
function shy(C, e, dist) {
  const w = e.wing; if (!w || e.pos.y - w.land > HELI.clutter) return 1;
  if (dist > HELI.reach) { if (C.target === e && dist < HELI.reach * 1.5 && C.now > (C.shyT ?? 0)) { C.shyT = C.now + 25; C.toast('Low over the ground: get closer to lock', 'info'); } return 0; }
  return HELI.slow;
}
const fresh = (C, e) => ({ land: groundAt(C, e.pos.x, e.pos.z), landT: Math.random() * 0.2, walls: false, h: Math.atan2(-e.fwd.x, -e.fwd.z), turn: Math.random() * 6.28, side: Math.random() < 0.5 ? -1 : 1, hide: 0, volley: 0, volleyT: 0, wait: 3 + Math.random() * 4, gunT: 0, path: null, leg: 0, to: null, ring: 380, high: HELI.high, armed: e.kind === 'heli', stay: 0, seen: true, tiltX: 0, tiltZ: 0 });

// { n: 2 (slim ones), lifters: 0, x, z (where they start; left out, over the nearest low land ahead), goal: { x, z } (they fly
//   there; a carrier that gets there is 'through'), path: [{ x, z }, ...] (flown in turn and round again) or 'gorge' (up and
//   down the arm of Cleftmoor's gorge that ends at the falls, between its walls), around: a ship
//   (they circle it), high (metres above what is under them), hold (seconds before they shoot), armed: false }. Returns them.
export function spawnHelis(C, o = {}) {
  const gorge = o.path === 'gorge' ? gorgeWay(o.gorge ?? game.scenery?.gorge) : null; if (gorge) o = { ...o, path: gorge, x: gorge[0].x, z: gorge[0].z, high: o.high ?? 75 }; else if (o.path === 'gorge') o = { ...o, path: null };
  const P = C.player, spot = o.x != null ? o : o.around?.pos ? { x: o.around.pos.x + 500, z: o.around.pos.z + 300 } : landNear(C) ?? { x: P.pos.x + P.fwd.x * 6000 + rnd(900), z: P.pos.z + P.fwd.z * 6000 + rnd(900) }, out = [];
  for (const [kind, n] of [['heli', o.n ?? 2], ['lifter', o.lifters ?? 0]]) if (n > 0) out.push(...C.spawn(n, { kind, bearing: 0, distance: 8000 }));
  out.forEach((e, i) => {
    const a = i * 2.4, r = 90 + 60 * i; e.pos.set(spot.x + Math.cos(a) * r, 0, spot.z + Math.sin(a) * r);
    e.wing = null; const w = e.wing = fresh(C, e); w.high = o.high ?? HELI.high + (i % 3) * 14; e.pos.y = w.land + w.high; w.wait = (o.hold ?? 4) + Math.random() * 3 + i; if (o.armed === false) w.armed = false;
    e.gx = o.goal?.x ?? spot.x; e.gz = o.goal?.z ?? spot.z; e.hasGoal = !!o.goal; w.to = o.around?.pos ? o.around : null; w.ring = o.ring ?? (w.to ? 420 : 300 + 110 * i); w.stay = o.stay ?? 0;
    // (the path is kept as steps from one point to the next: the world may be wrapped round under them, and gx, gz go with it)
    if (o.path?.length) { w.path = o.path.map((p, k, all) => { const q = all[(k + 1) % all.length]; return [q.x - p.x, q.z - p.z]; }); w.leg = 0; e.gx = o.path[0].x; e.gz = o.path[0].z; e.hasGoal = false; }
    // (in the gorge each starts further along, and the walls leave no room to slide about: w.walls)
    if (gorge) { w.walls = true; const k = Math.min(gorge.length - 2, 1 + i * 3), p = o.path[k], q = o.path[k + 1]; e.pos.x = p.x; e.pos.z = p.z; e.gx = q.x; e.gz = q.z; w.leg = k + 1; w.land = groundAt(C, p.x, p.z); w.high = o.high + (i % 3) * 16; e.pos.y = w.land + w.high; }
    w.h = Math.atan2(-(e.gx - e.pos.x), -(e.gz - e.pos.z)); e.speed = 0; e.vel.set(0, 0, 0); e.fwd.set(-Math.sin(w.h), 0, -Math.cos(w.h)); e.quat.setFromEuler(_e.set(0, w.h, 0));
  });
  return out;
}
// The way up the gorge and back, a point every two hundred metres or so, kept off its two ends
function gorgeWay(G) {
  const L = G?.arms?.[0]?.line; if (!L || L.length < 12) return null; const out = [];
  for (let i = 4; i < L.length - 5; i++) { const q = out.at(-1); if (!q || Math.hypot(L[i].x - q.x, L[i].z - q.z) > 190) out.push({ x: L[i].x, z: L[i].z }); }
  return out.length > 3 ? [...out, ...out.slice(1, -1).reverse()] : null;
}
// Low land ahead of the jet, 3 to 9 km off, not too steep: where they are at home. null when there is none.
export function landNear(C) {
  const G = C.ground, P = C.player; if (!G) return null;
  const h0 = Math.atan2(-P.fwd.x, -P.fwd.z);
  for (const d of [5200, 7000, 3800, 8800]) for (let k = 0; k < 9; k++) {
    const h = h0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 16 * DEG, x = P.pos.x - Math.sin(h) * d, z = P.pos.z - Math.cos(h) * d, y = G(x, z);
    if (y > 4 && y < 420 && Math.abs(G(x + 120, z) - y) < 70 && Math.abs(G(x, z + 120) - y) < 70) return { x, z };
  }
  return null;
}
// Free flight: with land near ahead, these waves bring two of them (and a carrier with the even ones): 4, 9, 12, 14, 17, 19, 22 ...
// (picked to miss the waves that belong to a great ship: 7, 10, 13, 20, 21 ...)
export const heliDue = wave => wave >= 4 && (wave % 5 === 4 || wave % 5 === 2);
export function heliWave(C, wave) {
  if (!heliDue(wave)) return 0; const at = landNear(C); if (!at) return 0;
  return spawnHelis(C, { n: 2, lifters: wave % 2 ? 0 : 1, x: at.x, z: at.z, stay: 90 }).length;
}

function flies(C, e, dt) {
  const w = e.wing ??= Object.assign(fresh(C, e), { far: true }), P = C.player, pos = e.pos, vel = e.vel;
  // (sent as a wave is, from eight kilometres out: it comes most of the way in and works from there)
  if (w.far) { w.far = false; if (!e.hasGoal) { e.gx = pos.x + (P.pos.x - pos.x) * 0.55; e.gz = pos.z + (P.pos.z - pos.z) * 0.55; } e.speed = 0; vel.set(0, 0, 0); }
  const toX = P.pos.x - pos.x, toY = P.pos.y - pos.y, toZ = P.pos.z - pos.z, dist = e.dist = Math.sqrt(toX * toX + toY * toY + toZ * toZ), flat = Math.max(1, Math.hypot(toX, toZ));
  if (w.to?.pos) { if (w.to.alive === false) w.to = null; else { e.gx = w.to.pos.x; e.gz = w.to.pos.z; } }
  // free flight does not wait for them for ever
  if (w.stay > 0 && (w.stay -= dt) <= 0) { if (dist > 6000) { C.remove(e); return; } w.stay = 4; }
  // what is under it and ahead of it, five times a second
  if ((w.landT -= dt) <= 0) { w.landT = 0.2; w.land = w.walls ? Math.min(groundAt(C, pos.x, pos.z), w.land + 12) : Math.max(groundAt(C, pos.x, pos.z), groundAt(C, pos.x + vel.x * 1.6, pos.z + vel.z * 1.6), groundAt(C, pos.x + vel.x * 3.4, pos.z + vel.z * 3.4)); w.seen = dist < HELI.see && !C.hidden(pos, P.pos); }
  // one of the player's missiles is coming: down, across it, and flares
  let td = 1e9; for (const m of C.missiles) if (m.alive && m.target === e) td = Math.min(td, m.pos.distanceTo(pos));
  if (td < 2300) { if (w.hide <= 0) w.side = Math.random() < 0.5 ? -1 : 1; w.hide = 1.6; e.flareT -= dt; if (td < e.k.flareAt && e.flareT <= 0 && e.flared < 2) { e.flareT = e.k.flareEvery; e.flared++; C._flares(pos, vel, 1); if (e.flared === 1) C.emit('enemyFlare', pos); } } else { w.hide -= dt; if (td > 1e8) e.flared = 0; }

  let gx = e.gx - pos.x, gz = e.gz - pos.z, gd = Math.max(1, Math.hypot(gx, gz)), want = HELI.fast, high = w.high, face = null;
  const fight = w.armed && w.seen && !P.dead && !(P.invuln > 0);
  if (e.hasGoal && gd < 130) { e.hasGoal = false; if (e.kind === 'lifter') { C._through(e); return; } }
  if (w.path && gd < (w.walls ? 70 : 160)) { const s = w.path[w.leg]; e.gx += s[0]; e.gz += s[1]; w.leg = (w.leg + 1) % w.path.length; }
  if (w.walls) { if (fight || w.hide > 0) { face = Math.atan2(-toX, -toZ); want = 14; } else want = 44; if (w.hide > 0) high = 34; }          // (between walls: it stops and turns, and can only go down)
  else if (w.hide > 0) { gx = -toZ * w.side; gz = toX * w.side; want = HELI.fast * 1.15; high = HELI.hide; }
  else if (fight) {
    // it turns to face the jet wherever it is, slides sideways to keep out of its nose, backs off when it is close
    face = Math.atan2(-toX, -toZ); const away = flat < HELI.near ? -1 : flat > HELI.far ? 1 : 0; w.turn += dt * 0.5;
    gx = toX / flat * away + -toZ / flat * w.side * (away ? 0.6 : 1); gz = toZ / flat * away + toX / flat * w.side * (away ? 0.6 : 1); want = away > 0 ? HELI.fast * 0.8 : 26; if (Math.sin(w.turn) * w.side < -0.97) w.side = -w.side; if (w.volley > 0 || w.wait < 1.5) high = HELI.pop;
    const back = Math.hypot(e.gx - pos.x, e.gz - pos.z); if (back > 2600) { gx += (e.gx - pos.x) / back * 2; gz += (e.gz - pos.z) / back * 2; }          // (never far from what it was sent to look after)
  } else if (!e.hasGoal && !w.path) {
    // on station: round and round what it guards, stopping now and then to look about
    w.turn += dt; const c = Math.floor(w.turn / 11) % 3 === 2, out = clamp((gd - w.ring) / 120, -1, 1); if (c && gd < w.ring * 1.5) { want = 0; face = w.h + 0.6 * w.side; } else { want = gd > 1200 ? HELI.fast : 38; }
    const x = gx / gd * out + -gz / gd * w.side * (1 - Math.abs(out) * 0.7), z = gz / gd * out + gx / gd * w.side * (1 - Math.abs(out) * 0.7); gx = x; gz = z;
  }
  const l = Math.hypot(gx, gz) || 1, ax = clamp((gx / l * want - vel.x) * 0.9, -HELI.push, HELI.push), az = clamp((gz / l * want - vel.z) * 0.9, -HELI.push, HELI.push);
  vel.x += ax * dt; vel.z += az * dt;
  const y = w.land + high, vy = clamp((y - pos.y) * 0.9, w.hide > 0 ? -34 : -14, pos.y < w.land + 14 ? 40 : 18); vel.y += (vy - vel.y) * Math.min(1, dt * 2.4);
  // (its mates' airspace)
  for (const o of C.enemies) if (o !== e && o.alive && o.wing && isHeli(o)) { const dx = pos.x - o.pos.x, dz = pos.z - o.pos.z, q = dx * dx + dz * dz; if (q < 70 * 70 && q > 0.01) { const r = Math.sqrt(q); vel.x += dx / r * 22 * dt; vel.z += dz / r * 22 * dt; } }
  pos.x += vel.x * dt; pos.y += vel.y * dt; pos.z += vel.z * dt; const here = groundAt(C, pos.x, pos.z) + 7; if (pos.y < here) { pos.y = here; vel.y = Math.max(vel.y, 3); }
  e.speed = Math.hypot(vel.x, vel.z);
  // nose and lean: it turns to what it wants to look at, or the way it goes; it dips its nose to go and lifts it to stop
  const aim = face ?? (e.speed > 6 ? Math.atan2(-vel.x, -vel.z) : w.h); w.h = wrap(w.h + clamp(wrap(aim - w.h) * 2.2, -HELI.yaw, HELI.yaw) * dt);
  const sh = Math.sin(w.h), ch = Math.cos(w.h), ahead = -sh * (ax + vel.x * 0.09) - ch * (az + vel.z * 0.09), right = ch * (ax + vel.x * 0.07) - sh * (az + vel.z * 0.07), ease = Math.min(1, dt * 2.6);
  const down = fight && w.volley > 0 ? Math.asin(clamp(toY / Math.max(dist, 1), -0.5, 0.6)) : 0;
  w.tiltX += (clamp(-ahead * 0.022, -0.36, 0.34) + down - w.tiltX) * ease; w.tiltZ += (clamp(-right * 0.026, -0.5, 0.5) - w.tiltZ) * ease; e.bank = -w.tiltZ;
  e.quat.setFromEuler(_e.set(w.tiltX, w.h, w.tiltZ)); e.fwd.set(0, 0, -1).applyQuaternion(e.quat); e.right.set(ch, 0, -sh);
  // dust, or spray, under one that is down low and close enough to see
  if (dist < 2600 && pos.y - w.land < 34 && (w.dustT = (w.dustT ?? 0) - dt) <= 0) { w.dustT = 0.12; const a = Math.random() * 6.28; _g.set(pos.x + Math.cos(a) * 9, groundAt(C, pos.x, pos.z) + 1.5, pos.z + Math.sin(a) * 9); C._spawn('puff', _g, Math.cos(a) * 13, 2, Math.sin(a) * 13, 1, 3, 11); }
  if (fight && dist < 2300) shoots(C, e, w, dist, dt); else w.wait = Math.max(w.wait - dt * 0.5, 1.5);
  if (e.hp < e.maxHp * 0.99) C._wear(e);
}
// Rockets in a volley, out of both drums by turns, when its nose is on the jet; the chin gun in bursts, close in
function shoots(C, e, w, dist, dt) {
  const P = C.player, V = VOLLEY[C.level.id] ?? VOLLEY.normal; w.wait -= dt;
  _f.copy(P.pos).addScaledVector(P.vel, dist / ROCKET.gunSpeed).sub(e.pos).normalize(); const on = _f.dot(e.fwd);
  if (w.volley <= 0 && w.wait <= 0 && dist > 450 && dist < 1900 && on > 0.8) { w.volley = V[0]; w.volleyT = 0.25; hear('rockets', e.pos); C.emit('heli:rockets', e); }
  if (w.volley > 0 && (w.volleyT -= dt) <= 0) {
    w.volleyT = 0.17; w.volley--; w.side2 = -(w.side2 ?? 1); if (w.volley <= 0) w.wait = V[1] * (0.8 + Math.random() * 0.5);
    _g.set(1.9 * w.side2, -0.7, -1.6).applyQuaternion(e.quat).add(e.pos); C._foeRound(_g, ROCKET); C._spawn('flash', _g, e.vel.x, e.vel.y, e.vel.z, 0.07, 1.4, 4); C._spawn('smoke', _g, rnd(3) - e.fwd.x * 12, 1, rnd(3) - e.fwd.z * 12, 1.1, 1.5, 7);
  }
  if (w.volley <= 0 && dist < CHIN.gunRange && w.wait > 2 && Math.sin(C.now * 1.7 + e.orbit) > 0.2 && (w.gunT -= dt) <= 0) { w.gunT = CHIN.gunEvery; _g.set(0, -1.36, -6).applyQuaternion(e.quat).add(e.pos); C._foeRound(_g, CHIN); }
}
function down(C, e, by) { C.emit('heli:down', e, by); }
