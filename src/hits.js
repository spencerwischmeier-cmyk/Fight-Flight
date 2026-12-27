// What a hit looks like (round 11), for combat.js: sparks and scraps where a round strikes, how a hurt aircraft shows it,
// a motor lighting, and a missile that meets rock. How it all looks while it burns: _drawJets and _drawParts in combat.js.
// C is the fight (Combat). What a hit costs is not decided here.
import * as THREE from 'three';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rnd = (k = 1) => (Math.random() * 2 - 1) * k;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _off = new THREE.Vector3(), _q = new THREE.Quaternion();
const ZAXIS = new THREE.Vector3(0, 0, 1);

// How far gone an aircraft is, by the share of its armour it has lost: 0 nothing to see; 1 a thin white trail (fuel
// from a holed tank); 2 black smoke; 3 on fire, one wing down and coming to pieces. (4: shot down.)
export const STAGES = [0.24, 0.48, 0.72];
export const stageOf = e => { const h = 1 - e.hp / e.maxHp; return h >= STAGES[2] ? 3 : h >= STAGES[1] ? 2 : h >= STAGES[0] ? 1 : 0; };
// The smoke of each: life (s), width at the start and how much it spreads, strength, shade.
const SMOKE = [null, [2.8, 0.22, 1.7, 0.55, 1.1], [3.6, 0.55, 7, 0.8, 0.17], [4.4, 0.85, 11, 0.88, 0.1]];

// The trail of a hurt aircraft, once a frame, from `at` (where its engine is). Returns its stage.
export function hurtShows(C, e, at) {
  const lv = stageOf(e), T = C.trails, w = clamp(e.size, 0.6, 1.8);
  if (lv !== e.trailLv) {
    T.close(e.trail);
    const S = SMOKE[lv]; e.trail = S ? T.open(S[0], S[1] * w, S[2] * w, S[3], S[4]) : -1;
    if (lv > e.trailLv && lv > 1) { burst(C, e, lv === 3 ? 1 : 0.6); e.shedT = C.now + 0.5; }
    e.trailLv = lv;
  }
  // (whole and high up it draws a white one of its own, as the player's does from the same height on: ice out of its burnt fuel)
  if (lv === 0) { const y = e.pos.y; if (e.trail < 0) { if (y > 6400 && e.dist < 9000 && e.alive) e.trail = T.open(9, 0.6, 4.6, 0.62, 1.05); } else if (y < 6150 || e.dist > 11000) { T.close(e.trail); e.trail = -1; } }
  if (e.trail >= 0) T.feed(e.trail, at, C.now, lv ? 0.05 : 0.17);
  // the wing that drops, and is caught, and drops again (seen only: how it flies is the pilots' business)
  const want = lv === 3 && !e.friend ? e.side * (0.3 + 0.13 * Math.sin(C.now * 2.1 + e.orbit) + 0.05 * Math.sin(C.now * 7.3)) : 0;
  e.droop = (e.droop ?? 0) + (want - (e.droop ?? 0)) * 0.04;
  if (Math.abs(e.droop) > 0.002 && !e.friend) e.quat.multiply(_q.setFromAxisAngle(ZAXIS, e.droop));
  // on fire: scraps and sparks blow off it, now one, now two
  if (lv === 3 && C.now >= (e.shedT ?? 0) && e.dist < 5000) {
    e.shedT = C.now + 0.35 + Math.random() * 0.9;
    scrap(C, e, at, 0.8); sparks(C, at, e.vel, 4, 26);
    if (Math.random() < 0.45) C._spawn('boil', at, e.vel.x * 0.7, e.vel.y * 0.7, e.vel.z * 0.7, 1, 1.6 * w, 6 * w);
  }
  return lv;
}

// Sparks: streaks of light thrown off a thing that is moving at `vel`, slowing in the air as they burn out. off: the way out of the skin where it was struck (or null: all round).
// (round 23: each its own speed, life and heat, most of them slow and soon gone. All alike they were a drawing of a star)
export function sparks(C, pos, vel, n, v, k = 1, off = null) {
  for (let i = 0; i < n; i++) {
    const u = Math.random(), fast = 0.12 + 1.25 * u * u; _b.set(rnd(1), rnd(1) + 0.2, rnd(1)); if (off) _b.addScaledVector(off, 0.8); _b.normalize().multiplyScalar(v * fast);
    const p = C._spawn('glint', pos, (vel?.x ?? 0) + _b.x, (vel?.y ?? 0) + _b.y, (vel?.z ?? 0) + _b.z, 0.07 + 0.34 * Math.random() * (1.2 - 0.6 * u), 0.26 * k, 0.12 * k);
    if (p) { p.rx = _b.x; p.ry = _b.y; p.rz = _b.z; }
  }
}
// One scrap of its skin, no bigger than a door, in its own paint.
export function scrap(C, e, pos, k = 1) {
  C._throw(e, 4 + Math.floor(Math.random() * 3), false);
  const b = C.thrown;
  if (!b) return;
  if (b.ribbon >= 0) { C.trails.close(b.ribbon); b.ribbon = -1; }
  b.pos.copy(pos); b.scale.multiplyScalar(0.34 * k); b.life = 1.4 + Math.random() * 1.2; b.fire = Math.random() < 0.3; b.rate *= 2;
}
// Something goes in it: a spurt of fire and two scraps.
export function burst(C, e, k = 1) {
  const w = clamp(e.size, 0.6, 1.8) * k;
  for (let i = 0; i < 2; i++) C._spawn('boil', e.pos, e.vel.x * 0.85 + rnd(12), e.vel.y * 0.85 + rnd(12), e.vel.z * 0.85 + rnd(12), 1.1, 2 * w, 9 * w);
  sparks(C, e.pos, e.vel, 6, 60);
  for (let i = 0; i < 2; i++) scrap(C, e, e.pos, k);
}

// Where a gun round strikes: a flash, sparks off it, grey dust, and every so often a scrap. e: what was hit (or null).
export function gunStrike(C, pos, k, vel, e) {
  const vx = vel?.x ?? 0, vy = vel?.y ?? 0, vz = vel?.z ?? 0, n = C.strikeN = (C.strikeN ?? 0) + 1;
  // (the jet is a bigger thing than its middle: strikes walk about over it, so a burst is seen to rake it)
  _a.copy(pos); if (e && !e.ship) _a.set(e.pos.x + rnd(2.4) * e.size, e.pos.y + rnd(0.8) * e.size, e.pos.z + rnd(2.4) * e.size);
  // (from further off a brighter one, or he does not see that he hits: twice as wide at 400 m as beside it)
  const wide = k * (1 + clamp((Math.hypot(_a.x - C.player.pos.x, _a.y - C.player.pos.y, _a.z - C.player.pos.z) - 80) / 300, 0, 1.4));
  { const p = C._spawn('flash', _a, vx, vy, vz, 0.05, 0.5 * wide, (0.6 + 0.8 * Math.random()) * wide); if (p) { p.rx = rnd(1.1) * k; p.ry = rnd(1.1) * k; p.rz = rnd(1.1) * k; } }          // (a wink of white, not a lamp: it was thirteen metres wide. Drawn out some way or other, no two alike: a round one is a lamp again)
  if (e && !e.ship) _b.copy(_a).sub(e.pos).normalize(); else _b.set(0, 1, 0);
  sparks(C, _a, vel, 6, 55, 1.2 * k, _off.copy(_b));
  if (n % 2) C._spawn('smoke', _a, vx * 0.8, vy * 0.8 + 2, vz * 0.8, 0.35 + 0.3 * Math.random(), 0.5, (1.4 + 1.6 * Math.random()) * k);
  if (e && !e.ship && !e.fort && n % 3 === 0) scrap(C, e, _a, 0.7);
}

// A motor lights: a flash, a ball of its own light, and the smoke of it blown back in a cloud. The flash is as wide as the
// distance bears: at full size, 15 m from the camera as the player's own leave, it was a plain white disc under the jet.
export function motorLights(C, m, tail) {
  _a.copy(m.pos).addScaledVector(m.dir, -tail);
  const big = m.shape === 'long' ? 1.5 : m.shape === 'rocket' ? 0.5 : 1, v = m.speed * 0.45;
  const S = C.sprites, near = clamp(Math.hypot(_a.x - S.ex, _a.y - S.ey, _a.z - S.ez) / 90, 0.2, 1);
  C._spawn('flash', _a, m.dir.x * v, m.dir.y * v, m.dir.z * v, 0.13, 1.4 * big * near, 7 * big * near);
  if (m.shape !== 'rocket') for (let i = 0; i < 3; i++) C._spawn('puff', _a, m.dir.x * v * (0.4 + i * 0.3) + rnd(9), m.dir.y * v * (0.4 + i * 0.3) + rnd(9), m.dir.z * v * (0.4 + i * 0.3) + rnd(9), 1.1 + i * 0.25, 1.1 * big, 7.5 * big);
}

// Where a rocket is drawn: they corkscrew out round the line they fly, each its own way about (what it hits is worked out
// from the line itself). out: a vector to fill in.
export function corkscrew(m, out) {
  const r = 1.9 * Math.min(1, m.age * 1.6), a = m.age * (m.twirl > 0 ? 11 : -11) + (m.twirl ?? 0) * 1.7, h = Math.hypot(m.dir.x, m.dir.z) || 1, rx = -m.dir.z / h, rz = m.dir.x / h, c = Math.cos(a) * r, s = Math.sin(a) * r;
  return out.set(m.pos.x + rx * c - m.dir.x * m.dir.y / h * s, m.pos.y + h * s, m.pos.z + rz * c - m.dir.z * m.dir.y / h * s);
}

// ---------------------------------------------------------------- rock
// Moves a missile on by `far` metres along its way and says whether it met the land (or an arch of rock) in doing it: if so
// it is left standing on the rock where it struck. Looked at every 12 m; high above every hill it costs nothing.
const TOPS = 1500;
export function rockAhead(C, m, far) {
  const G = C.ground, y1 = m.pos.y + m.dir.y * far;
  if (!G || Math.min(m.pos.y, y1) > TOPS) { m.pos.addScaledVector(m.dir, far); return false; }
  const n = Math.max(1, Math.ceil(far / 12)), step = far / n;
  for (let i = 0; i < n; i++) {
    m.pos.addScaledVector(m.dir, step);
    const h = G(m.pos.x, m.pos.z);
    if ((h > 0 && m.pos.y < h + 2) || (C.arch && C.arch(m.pos.x, m.pos.y, m.pos.z))) {
      m.pos.addScaledVector(m.dir, -step * 0.5);
      if (h > 0 && m.pos.y < h && h - m.pos.y < 14) m.pos.y = h + 1;          // (a slope come down on: out on top of it. A wall met head on: where it struck.)
      return true;
    }
  }
  return false;
}
// What it leaves there: the blast, dust and stones thrown out off the face, and brown smoke that hangs on it.
export function rockBurst(C, pos, dir, k = 1) {
  const G = C.ground, x = pos.x, z = pos.z, few = pos.distanceToSquared(C.player.pos) > 25e6;
  _a.set(0, 1, 0);
  if (G) _a.set(G(x - 12, z) - G(x + 12, z), 24, G(x, z - 12) - G(x, z + 12)).normalize();          // which way the rock faces
  if (G && !few && _a.y > 0.86 && pos.y - G(x, z) < 14) C.scars?.add(pos, G(x, z), 9 * k, 0, 24);          // (on open ground it leaves a burnt patch; on a cliff there is nowhere for one to lie)
  if (_a.dot(dir) > -0.1) _a.copy(dir).negate();          // (an arch, or an edge: back the way it came)
  C.explode(pos, 0.5 * k);
  for (let i = 0, n = few ? 4 : 8; i < n; i++) {
    const v = (22 + Math.random() * 34) * k;
    C._spawn('dust', pos, _a.x * v + rnd(17), _a.y * v + rnd(13) + 4, _a.z * v + rnd(17), 2.6 + Math.random() * 1.8, 4 * k, (17 + Math.random() * 9) * k);
  }
  for (let i = 0, n = few ? 0 : 7; i < n; i++) { const v = (24 + Math.random() * 46) * k; C._spawn('clod', pos, _a.x * v + rnd(24), _a.y * v + rnd(18) + 16, _a.z * v + rnd(24), 1.3 + Math.random() * 1.1, 1.1 * k, 0.6 * k); }
  C.emit('rock', pos);
}
