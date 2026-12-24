// The fight: enemy jets, missiles, the gun, flares, damage, and the waves that keep it going.
import * as THREE from 'three';
import { buildEnemyGeometry, buildMissileGeometry } from './jet-shape.js';
import { Sprites, Ribbons, Tracers, withFar } from './effects.js';
import { SPECIALS, KINDS, LEVELS, HIT, waveMix, waveWords } from './weapon-data.js';

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const rnd = (k = 1) => (Math.random() * 2 - 1) * k;
const UP = new THREE.Vector3(0, 1, 0);
const MAX_ENEMIES = 16, MAX_MISSILES = 30;      // room for a swarm of drones, a salvo and a burst of rockets

// the player's missile, the enemy's missile, and the gun
export const MSL = { speed: 1000, turn: 72 * DEG, seek: 58 * DEG, life: 8, fuse: 28, range: 4800, cone: 24 * DEG, keep: 40 * DEG, reload: 3.2, time: 0.85, damage: 60 };
export const EMSL = { speed: 640, turn: 24 * DEG, seek: 58 * DEG, life: 8, fuse: 20, dodge: 0.64 };
export const GUN = { range: 1100, cone: 3.2 * DEG, every: 1 / 18, speed: 1050, damage: 10, radius: 17 };
export const PLAYER_TARGET = { isPlayer: true };

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1), _s = new THREE.Vector3();
const byScore = (p, q) => p.spScore - q.spScore;

// Turn a direction toward another by at most maxAngle.
function steer(fwd, want, maxAngle) {
  const ang = Math.acos(clamp(fwd.dot(want), -1, 1));
  if (ang < 1e-4) return;
  const s = Math.sin(ang);
  if (s < 1e-3) { fwd.addScaledVector(UP, 0.02).normalize(); return; }       // dead opposite: nudge off the line
  const t = Math.min(1, maxAngle / ang);
  fwd.multiplyScalar(Math.sin((1 - t) * ang) / s).addScaledVector(want, Math.sin(t * ang) / s).normalize();
}

// Attitude for something pointing along fwd, wings level apart from a bank (right wing down is positive).
function attitude(fwd, bank, right, out) {
  _x.crossVectors(fwd, UP);
  if (_x.lengthSq() < 1e-6) _x.copy(right); else _x.normalize();
  right.copy(_x);
  _y.crossVectors(_x, fwd);
  const c = Math.cos(bank), s = Math.sin(bank);
  _z.copy(_x).multiplyScalar(c).addScaledVector(_y, -s);
  _y.multiplyScalar(c).addScaledVector(_x, s);
  _m.makeBasis(_z, _y, _x.copy(fwd).negate());
  return out.setFromRotationMatrix(_m);
}

export class Combat {
  constructor({ jet, world, flight }) {
    this.world = world; this.flight = flight; this.jet = jet;
    this.enabled = true;
    this.now = 0;
    this.wave = 0; this.waveTimer = 3.5;
    this.target = null; this.lock = 0; this.locked = false; this.targetHidden = false;
    this.gunHeat = 0; this.gunSide = 1; this.firing = false;
    this.onToast = null; this.onHit = null; this.onEvent = null; this.playerWreck = null;
    this.gunT = null;                 // when the gun last fired a round
    // the arsenal (see weapon-data.js): how hard the fight is, the special weapon carried, and which of the two
    // weapons the fire control fires ('standard' or 'special')
    this.level = LEVELS.normal;
    this.special = SPECIALS.quartet;
    this.weapon = 'standard';
    this.rounds = {};                 // rounds left for each special weapon
    this.sp = { ready: 0, burst: 0, burstT: 0, shot: 0, locks: 0, salvo: [], cands: [] };
    this.lastKill = { kind: 'fighter', score: 0, how: '' };      // the jet a 'kill' news is about
    for (const id in SPECIALS) this.rounds[id] = SPECIALS[id].carried;
    this.player = {
      pos: flight.pos, fwd: flight.forward, vel: new THREE.Vector3(), speed: 0,
      damage: 0, dead: false, respawn: 0, invuln: 0, kills: 0, losses: 0,
      score: 0,                                                 // what the jets shot down were worth, added up
      ammo: 60, rails: [0, 0], flares: 3, flareT: 0,          // flareT: when the next flare may go
    };
    this.enemies = Array.from({ length: MAX_ENEMIES }, () => ({
      alive: false, pos: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1), vel: new THREE.Vector3(), right: new THREE.Vector3(1, 0, 0),
      quat: new THREE.Quaternion(), speed: 285, bank: 0, hp: 100, state: 'attack', timer: 0, cooldown: 6, turn: 0.4, side: 1,
      orbit: 0, flareT: 0, flared: 0, smokeT: 0, dist: 0, sx: 0, sy: 0, on: false,
      kind: 'fighter', k: KINDS.fighter, size: 1, maxHp: 100, score: 100, cx: 0, cz: -1,       // what sort of enemy it is
      spLock: 0, spCan: false, spT: 0, spHid: false, spScore: 0,                                 // the multi-target lock's hold on it
    }));
    this.missiles = Array.from({ length: MAX_MISSILES }, () => ({
      alive: false, pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, -1), right: new THREE.Vector3(1, 0, 0),
      speed: 0, max: 0, turn: 0, seek: 0, life: 0, fuse: 0, age: 0, prev: 1e9, target: null, mine: true, ribbon: -1, spoof: false,
      dmg: 0, prox: 0,          // armour it takes off; prox: an unguided rocket goes off this close to any jet
    }));
    this.parts = Array.from({ length: 220 }, () => ({ alive: false, kind: '', pos: new THREE.Vector3(), vel: new THREE.Vector3(), age: 0, life: 1, s0: 1, s1: 1, seed: 0, ribbon: -1, puff: 0 }));

    const far = jet.far, paint = jet.paint;
    const skin = withFar(new THREE.MeshStandardMaterial({ map: paint.map, roughnessMap: paint.orm, metalnessMap: paint.orm, roughness: 1, metalness: 1 }), far);
    skin.color.setRGB(1.32, 1.06, 0.72);          // sand-coloured, so they read as the other side
    this.enemyMesh = new THREE.InstancedMesh(buildEnemyGeometry(), skin, MAX_ENEMIES);
    // each kind of enemy has its own tint (and size): one colour per jet, there from the start so the shader is built for it
    this.enemyMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_ENEMIES * 3).fill(1), 3);
    this.enemyMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    const body = withFar(new THREE.MeshStandardMaterial({ color: 0xd4d7da, roughness: 0.5, metalness: 0.3 }), far);
    this.missileMesh = new THREE.InstancedMesh(buildMissileGeometry(), body, MAX_MISSILES);
    for (const m of [this.enemyMesh, this.missileMesh]) { m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    this.sprites = new Sprites(420, far, world.noise);
    this.ribbons = new Ribbons(30, 96, far, world.noise);
    this.tracers = new Tracers(48);
    jet.scene.add(this.enemyMesh, this.missileMesh, this.ribbons.mesh, this.tracers.mesh, this.sprites.mesh);
  }

  get alive() { let n = 0; for (const e of this.enemies) if (e.alive) n++; return n; }
  get inbound() { let n = 0; for (const m of this.missiles) if (m.alive && m.target === PLAYER_TARGET) n++; return n; }
  toast(text, kind) { this.onToast?.(text, kind); }
  emit(name, a, b) { this.onEvent?.(name, a, b); }        // for the sound: what just happened

  setEnabled(v) {
    this.enabled = v;
    for (const e of this.enemies) this._clear(e);
    for (const m of this.missiles) if (m.alive) this._end(m);
    this.target = null; this.lock = 0; this.locked = false;
    this.wave = 0; this.waveTimer = 3;
  }

  // An enemy's place in the pool, emptied: whoever takes it next starts as a plain fighter.
  _clear(e) { e.alive = false; e.kind = 'fighter'; e.k = KINDS.fighter; e.size = 1; e.maxHp = 100; e.score = KINDS.fighter.score; e.spLock = 0; e.spCan = false; }

  // ---------------------------------------------------------------- the arsenal's switches
  // How hard the fight is: 'easy', 'normal' or 'hard'. Missile agility, how often enemies fire and the damage the
  // player takes change at once; enemy armour changes for jets that arrive from now on.
  setLevel(id) { if (LEVELS[id]) this.level = LEVELS[id]; return this.level.id; }
  // Which special weapon is carried. Each keeps its own rounds, so changing over does not refill anything.
  setSpecial(id) {
    const W = SPECIALS[id];
    if (!W || W === this.special) return false;
    this.special = W;
    const S = this.sp;
    S.burst = 0; S.locks = 0; S.ready = Math.max(S.ready, this.now + 1);       // a moment to bring the new one up
    for (const e of this.enemies) e.spLock = 0;
    this.lock = 0; this.locked = false;
    return true;
  }
  // Which weapon the fire control fires: 'standard' (the missile) or 'special'.
  setWeapon(w) {
    w = w === 'special' ? 'special' : 'standard';
    if (w === this.weapon) return false;
    this.weapon = w; this.lock = 0; this.locked = false;          // each weapon locks by its own rules: start again
    return true;
  }
  // The rules the chosen target is locked by: the selected weapon's.
  get aim() { return this.weapon === 'special' ? this.special : MSL; }
  get specialAmmo() { return this.rounds[this.special.id]; }
  _rearm() { for (const id in SPECIALS) this.rounds[id] = SPECIALS[id].carried; }

  // Clear the sky and put the player's jet back to new: used when a sortie starts or ends.
  reset() {
    for (const e of this.enemies) this._clear(e);
    for (const m of this.missiles) if (m.alive) this._end(m);
    for (const p of this.parts) if (p.alive) { p.alive = false; if (p.ribbon >= 0) this.ribbons.close(p.ribbon); }
    const P = this.player;
    Object.assign(P, { damage: 0, dead: false, respawn: 0, invuln: 0, kills: 0, losses: 0, score: 0, ammo: 60, flares: 3, flareT: 0 });
    P.rails[0] = P.rails[1] = 0;
    this.target = null; this.lock = 0; this.locked = false; this.firing = false; this.playerWreck = null;
    this.wave = 0; this.waveTimer = 3.5;
    this._rearm();
    const S = this.sp;
    S.ready = 0; S.burst = 0; S.locks = 0; S.salvo.length = 0;
    this.weapon = 'standard';
  }

  // Send in a group of n enemy jets and return them. By default they arrive as a wave does: 8 km out, ahead of the
  // player and a little to one side. opts can say otherwise: bearing (degrees to the right of the player's nose),
  // distance and height (metres; height is above the sea), hold (seconds before they may fire), kind (a name for
  // what sort of enemy this is: 'fighter' unless said, or 'ace', 'heavy', 'drone'; see KINDS in weapon-data.js).
  // Each enemy carries kind, hp, maxHp and score. A heavy flies on along the line it arrived on.
  spawn(n, opts = {}) {
    const before = this.enemies.filter(e => e.alive);
    this._spawnWave(n, opts);
    return this.enemies.filter(e => e.alive && !before.includes(e));
  }

  // Is this point inside a cloud? Is there enough cloud between two points to hide one from the other?
  inCloud(p) { return this.world.cloudAt(p.x, p.y, p.z) > 0.08; }
  hidden(a, b) { return this.world.cloudBetween(a, b) > 1.1; }

  // The world wrapped round under the player: bring everything along.
  shift(v) {
    for (const e of this.enemies) if (e.alive) e.pos.add(v);
    for (const m of this.missiles) if (m.alive) m.pos.add(v);
    for (const p of this.parts) if (p.alive) p.pos.add(v);
    this.ribbons.shift(v); this.tracers.shift(v);
  }

  // ---------------------------------------------------------------- waves
  _flow(dt) {
    if (this.alive > 0) return;
    this.waveTimer -= dt;
    if (this.waveTimer > 0) return;
    this.wave++;
    const P = this.player, mix = waveMix(this.wave);
    let n = 0;
    if (mix.length === 1) { n = mix[0][1]; this._spawnWave(n); }
    else {
      // a mixed wave: the fighters lead, the guests come in behind and to one side of them
      const bearing = rnd(28), side = Math.random() < 0.5 ? -1 : 1;
      for (let i = 0; i < mix.length; i++) {
        n += mix[i][1];
        this._spawnWave(mix[i][1], { kind: mix[i][0], bearing: bearing + side * i * 9, distance: 8200 + i * 900 });
      }
    }
    P.ammo = 60; P.flares = 3; this._rearm();
    if (!P.dead) P.damage = Math.max(0, P.damage - 34);
    this.toast(`Wave ${this.wave}: ${mix.length === 1 ? n + ' bandits' : waveWords(this.wave)}`, 'info');       // a mixed wave says what is in it
    this.emit('wave', this.wave, n);
  }

  _spawnWave(n, opts = {}) {
    const P = this.player, k = KINDS[opts.kind] ?? KINDS.fighter;
    // out ahead of the player, swung to one side, coming this way
    _a.set(P.fwd.x, 0, P.fwd.z).normalize().applyAxisAngle(UP, opts.bearing != null ? -opts.bearing * DEG : rnd(28 * DEG));
    _b.copy(P.pos).addScaledVector(_a, opts.distance ?? 8200);
    _b.y = opts.height ?? clamp(P.pos.y + rnd(700), 1500, 5200);
    _c.crossVectors(_a, UP);
    for (let i = 0; i < n; i++) {
      const e = this.enemies.find(x => !x.alive);
      if (!e) break;
      e.alive = true; e.state = 'attack';
      e.kind = k.id; e.k = k; e.size = k.size; e.score = k.score;
      e.hp = e.maxHp = Math.round(k.armour * this.level.armour);
      e.pos.copy(_b).addScaledVector(_c, (i - (n - 1) / 2) * 420 * k.gap).addScaledVector(_a, (i % 2) * 380 * k.gap);
      e.pos.y += (i % 3 - 1) * 160 * k.gap;
      e.fwd.subVectors(P.pos, e.pos).normalize();
      e.speed = 285 * k.speed; e.bank = 0; e.turn = (21 + Math.random() * 7) * DEG * k.turn;
      // the first wave holds its fire until after the first pass (a hold that was asked for is kept to the second)
      e.cooldown = (opts.hold ?? (this.wave <= 1 ? 13 : 5) * k.hold) + Math.random() * 7;
      e.cx = e.fwd.x; e.cz = e.fwd.z;                    // the line a bomber holds
      e.spLock = 0; e.spCan = false; e.spT = 0; e.spHid = false;
      e.orbit = Math.random() * 6; e.flared = 0; e.flareT = 0; e.timer = 0; e.smokeT = 0;
      e.vel.copy(e.fwd).multiplyScalar(e.speed);
      attitude(e.fwd, 0, e.right, e.quat);
    }
  }

  // ---------------------------------------------------------------- enemy flying
  _enemy(e, dt) {
    const P = this.player, toP = _a.subVectors(P.pos, e.pos), dist = toP.length(), k = e.k, L = this.level;
    e.dist = dist;
    // is one of the player's missiles coming for this jet?
    let threat = null, td = 1e9;
    for (const m of this.missiles) {
      if (!m.alive || m.target !== e) continue;
      const d = m.pos.distanceTo(e.pos);
      if (d < td) { td = d; threat = m; }
    }
    const close = threat && td < 2400;
    if (close && k.evade) { if (e.state !== 'evade') { e.state = 'evade'; e.side = Math.random() < 0.5 ? -1 : 1; this.emit('enemyEvade', e); } }
    else if (e.state === 'evade') e.state = 'attack';
    // flares, for the kinds that carry them, once the missile is close (a heavy throws them without breaking away)
    if (!close) e.flared = 0;
    else if (k.flareAt > 0) {
      e.flareT -= dt;
      if (td < k.flareAt && e.flareT <= 0) { e.flareT = k.flareEvery; e.flared++; this._flares(e.pos, e.vel, 1); if (e.flared === 1) this.emit('enemyFlare', e.pos); }
    }

    const goal = _b;
    let rate = e.turn, want = 290;
    if (e.state === 'evade') {
      // break hard across the missile's path, toward cloud or the sea
      _c.subVectors(e.pos, threat.pos).normalize();
      _d.crossVectors(_c, UP).normalize().multiplyScalar(e.side);
      goal.copy(e.pos).addScaledVector(_d, 1500).addScaledVector(_c, 500);
      goal.y += e.pos.y > 1500 ? -700 : 500;
      rate *= 1.3; want = 340;
    } else if (e.state === 'extend') {
      // overshot: run out, then come back round
      goal.copy(e.pos).addScaledVector(e.fwd, 3000);
      goal.y = e.pos.y + (2800 - e.pos.y) * 0.4;
      e.timer -= dt; want = 320;
      if (e.timer <= 0) e.state = 'attack';
    } else if (k.brain === 'bomber') {
      // a bomber holds its line, weaving a little; once it has gone a long way past it comes round for another run
      if (dist > 15000) { const h = Math.hypot(toP.x, toP.z) || 1; e.cx = toP.x / h; e.cz = toP.z / h; }
      e.orbit += dt * 0.25;
      goal.set(e.pos.x + e.cx * 3000, e.pos.y + Math.sin(e.orbit) * 120, e.pos.z + e.cz * 3000);
      goal.x += -e.cz * Math.sin(e.orbit * 0.7) * 260; goal.z += e.cx * Math.sin(e.orbit * 0.7) * 260;
      want = 290;
    } else {
      // chase a point a little ahead of the player, each jet from its own angle
      goal.copy(P.pos).addScaledVector(P.vel, clamp(dist / 900, 0, 2.2));
      e.orbit += dt * 0.4;
      goal.x += Math.cos(e.orbit) * 180; goal.y += Math.sin(e.orbit * 1.3) * 120; goal.z += Math.sin(e.orbit) * 180;
      want = clamp(240 + (dist - 1200) * 0.03, 215, 335);
      const cosOff = toP.dot(e.fwd) / Math.max(dist, 1);
      if (dist < 420 && cosOff < 0.3) { e.state = 'extend'; e.timer = 4 + Math.random() * 3; }
      if (dist < 240) goal.copy(e.pos).addScaledVector(toP, -3).addScaledVector(UP, 300);      // do not ram
      e.cooldown -= dt;
      if (e.cooldown <= 0 && k.fire > 0 && dist > 700 && dist < k.fireRange && cosOff > Math.cos(k.fireCone)
          && !P.dead && P.invuln <= 0 && this.inbound < L.inbound && !this.hidden(e.pos, P.pos)) {
        e.cooldown = (7 + Math.random() * 7) * k.fire * L.fire;
        this._launch(e.pos, e.fwd, e.speed + 40, PLAYER_TARGET, false);
      }
    }
    // stay inside the sky, and do not wander off
    if (e.pos.y < 400) goal.y = Math.max(goal.y, e.pos.y + 900);
    if (e.pos.y > 7800) goal.y = Math.min(goal.y, e.pos.y - 900);
    if (dist > 16000 && k.brain !== 'bomber') goal.copy(P.pos);

    _c.subVectors(goal, e.pos).normalize();
    _d.copy(e.fwd);
    steer(e.fwd, _c, rate * dt);
    // lean into the turn
    const yawRate = (_d.z * e.fwd.x - _d.x * e.fwd.z) / Math.max(dt, 1e-4);     // turning left is positive
    e.bank += (clamp(-yawRate * 2.6, -1.35, 1.35) - e.bank) * ease(dt, 3);
    e.speed += (want * k.speed - e.speed) * ease(dt, 0.8);
    e.vel.copy(e.fwd).multiplyScalar(e.speed);
    e.pos.addScaledVector(e.vel, dt);
    attitude(e.fwd, e.bank, e.right, e.quat);
    // a damaged jet drags dark smoke
    if (e.hp <= e.maxHp * 0.4 && (e.smokeT -= dt) <= 0) {
      e.smokeT = 0.06;
      this._spawn('smoke', _a.copy(e.pos).addScaledVector(e.fwd, -8 * e.size), e.vel.x * 0.12 + rnd(3), e.vel.y * 0.12 + rnd(3), e.vel.z * 0.12 + rnd(3), 1.5, 3.5, 15);
    }
  }

  // ---------------------------------------------------------------- targeting
  _score(e) {
    _a.subVectors(e.pos, this.player.pos);
    const d = _a.length();
    return Math.acos(clamp(_a.dot(this.player.fwd) / Math.max(d, 1), -1, 1)) + d / 30000;
  }
  _sorted() { return this.enemies.filter(e => e.alive).map(e => [this._score(e), e]).sort((p, q) => p[0] - q[0]).map(p => p[1]); }
  nextTarget() {
    const list = this._sorted();
    if (!list.length) return;
    this.target = list[(list.indexOf(this.target) + 1) % list.length];
    this.lock = 0; this.locked = false;
  }
  // A tap on the screen: pick the boxed jet nearest the finger. Far-off jets bunch up into one spot,
  // so tapping the same bunch again steps through it.
  selectAt(x, y) {
    const near = [];
    for (const e of this.enemies) {
      if (!e.alive || !e.on) continue;
      const d = Math.hypot(e.sx - x, e.sy - y);
      if (d < 60) near.push([d, e]);
    }
    if (!near.length) return false;
    near.sort((p, q) => p[0] - q[0]);
    const bunch = near.filter(p => p[0] < near[0][0] + 32).map(p => p[1]);
    const again = this._tap && Math.hypot(x - this._tap.x, y - this._tap.y) < 16 && this.now - this._tap.t < 2.5;
    this._tap = { x, y, t: this.now };
    let best = bunch[0];
    if (again || best === this.target) best = bunch[(bunch.indexOf(this.target) + 1) % bunch.length];
    if (best !== this.target) { this.target = best; this.lock = 0; this.locked = false; }
    return true;
  }
  _targeting(dt) {
    const P = this.player;
    if (this.target && !this.target.alive) this.target = null;
    if (!this.target) { this.target = this._sorted()[0] ?? null; this.lock = 0; this.locked = false; }
    const t = this.target;
    if (!t) return;
    _a.subVectors(t.pos, P.pos);
    const dist = _a.length(), cos = _a.dot(P.fwd) / Math.max(dist, 1);
    // a lock needs the target in front, in range, and not hidden by cloud; how far and how wide is up to the
    // weapon the fire control is set to (unguided rockets do not lock at all)
    const A = this.aim, reach = A.lock === 'none' ? 0 : A.range;
    this.targetHidden = dist < reach * 1.5 && this.hidden(P.pos, t.pos);
    const can = !P.dead && dist < reach && cos > Math.cos(this.locked ? A.keep : A.cone) && !this.targetHidden;
    this.lock = clamp(this.lock + (can ? dt / A.time : -dt * 2.5), 0, 1);
    if (!can) this.locked = false; else if (this.lock >= 1) this.locked = true;
  }

  // The multi-target weapon's locks: the jets nearest the nose, as many as one press can go after (and there
  // are rounds for), each locked in its own time. e.spLock runs 0 to 1; at 1 that jet is locked.
  _multiLock(dt) {
    const W = this.special, P = this.player, S = this.sp, on = this.weapon === 'special' && W.lock === 'multi' && !P.dead;
    const list = S.cands;
    list.length = 0;
    if (on) {
      for (const e of this.enemies) {
        e.spCan = false;
        if (!e.alive) continue;
        _a.subVectors(e.pos, P.pos);
        const d = _a.length(), cos = _a.dot(P.fwd) / Math.max(d, 1);
        if (d > W.range || cos < Math.cos(e.spLock >= 1 ? W.keep : W.cone)) continue;
        if ((e.spT -= dt) <= 0) { e.spT = 0.25; e.spHid = this.hidden(P.pos, e.pos); }       // cloud is looked for four times a second, not every frame
        if (e.spHid) continue;
        e.spScore = Math.acos(clamp(cos, -1, 1)) + d / 30000 - (e === this.target ? 1 : 0) - (e.spLock >= 1 ? 0.2 : 0);
        list.push(e);
      }
      list.sort(byScore);
      const max = Math.min(W.targets, this.rounds[W.id]);
      for (let i = 0; i < list.length && i < max; i++) list[i].spCan = true;
    }
    let n = 0;
    for (const e of this.enemies) {
      if (!e.alive) { e.spLock = 0; continue; }
      if (on && e.spCan) e.spLock = Math.min(1, e.spLock + dt / W.time);
      else if (e.spLock > 0) e.spLock = Math.max(0, Math.min(e.spLock, 0.99) - dt * 2.5);
      if (e.spLock >= 1) n++;
    }
    if (n > S.locks) this.emit('multilock', n);
    S.locks = n;
  }

  // ---------------------------------------------------------------- weapons
  // The fire control: fires whichever weapon is selected.
  fireMissile() {
    if (this.weapon === 'special') return this.fireSpecial();
    const P = this.player;
    if (P.dead || P.ammo <= 0) return false;
    const rail = P.rails[0] <= this.now ? 0 : P.rails[1] <= this.now ? 1 : -1;
    if (rail < 0) return false;
    P.rails[rail] = this.now + MSL.reload; P.ammo--;
    _c.set(rail ? -3.4 : 3.4, -0.75, 0.6).applyQuaternion(this.flight.quat).add(P.pos);
    this._launch(_c, P.fwd, P.speed + 60, this.locked ? this.target : null, true);
    return true;
  }

  // Fire the special weapon. A salvo or a burst leaves the jet a round at a time over the next few frames.
  fireSpecial() {
    const P = this.player, W = this.special, S = this.sp, left = this.rounds[W.id];
    if (P.dead || S.burst > 0 || this.now < S.ready) return false;
    if (left <= 0) { this.toast(`${W.name} empty`, 'info'); return false; }
    S.salvo.length = 0;
    if (W.lock === 'multi') {
      const most = Math.min(W.targets, left);
      if (this.locked && this.target?.alive) S.salvo.push(this.target);          // the chosen target leads the salvo
      for (const e of this.enemies) if (e.alive && e.spLock >= 1 && e !== this.target && S.salvo.length < most) S.salvo.push(e);
      if (!S.salvo.length) { this.toast('No lock', 'info'); return false; }
      S.burst = S.salvo.length;
    } else if (W.lock === 'single') { S.salvo.push(this.locked ? this.target : null); S.burst = 1; }      // without a lock it flies straight, as the standard missile does
    else {
      S.burst = Math.min(W.burst, left);
      // rockets go where the nose points; a jet all but on the nose has the burst laid ahead of it, the way the gun is
      S.aim = null;
      let best = Math.cos(W.assist);
      for (const e of this.enemies) {
        if (!e.alive) continue;
        _a.subVectors(e.pos, P.pos);
        const d = _a.length();
        if (d > W.range) continue;
        _a.addScaledVector(e.vel, (d + 140) / W.speed).normalize();       // about how long a rocket takes to get that far
        const c = _a.dot(P.fwd);
        if (c > best) { best = c; S.aim = (S.aimDir ??= new THREE.Vector3()).copy(_a); }
      }
    }
    S.shot = 0; S.burstT = 0; S.ready = this.now + W.reload;
    this.emit('special', W.id, S.burst);
    return true;
  }

  // Let the next rounds of a salvo or burst go.
  _feedBurst(dt) {
    const S = this.sp, W = this.special, P = this.player;
    if (S.burst <= 0) return;
    if (P.dead) { S.burst = 0; return; }
    S.burstT -= dt;
    while (S.burst > 0 && S.burstT <= 0) {
      S.burstT += Math.max(W.every, 0.001);
      const i = S.shot++, side = i % 2 ? -1 : 1;
      S.burst--;
      if (this.rounds[W.id] <= 0) { S.burst = 0; break; }
      this.rounds[W.id]--;
      if (W.lock === 'none') { this._rocket(W, i, side); continue; }
      const t = S.salvo[i] ?? null;
      _c.set(side * (3.4 - (i >> 1) * 1.3), -0.75, 0.6).applyQuaternion(this.flight.quat).add(P.pos);
      const m = this._launch(_c, P.fwd, P.speed + 60, t && t.alive ? t : null, true);
      if (m) { m.max = W.speed; m.turn = W.turn; m.seek = Math.cos(W.seek); m.life = W.life; m.fuse = W.fuse; m.dmg = W.damage; }
    }
    if (S.burst <= 0) {
      S.salvo.length = 0;
      // the last round has gone: back to the standard missile, so the fire button is never left dead
      if (this.rounds[W.id] <= 0 && this.weapon === 'special') { this.setWeapon('standard'); this.toast(`${W.name} empty`, 'info'); }
    }
  }

  // One unguided rocket: no seeker, a short thin trail, and it goes off beside the first jet it passes.
  _rocket(W, i, side) {
    const m = this.missiles.find(x => !x.alive), P = this.player, f = this.flight, S = this.sp;
    if (!m) return;
    Object.assign(m, { alive: true, speed: P.speed + 300, target: null, mine: true, max: W.speed, turn: 0, seek: 1, life: W.life, fuse: W.fuse, age: 0, prev: 1e9, spoof: false, dmg: W.damage, prox: W.fuse });
    m.pos.set(side * (2.3 + (i >> 1) * 0.45), -0.95, -1.5).applyQuaternion(f.quat).add(P.pos);
    m.dir.copy(S.aim ?? P.fwd).addScaledVector(f.right, rnd(W.spread)).addScaledVector(f.up, rnd(W.spread)).normalize();
    m.ribbon = this.ribbons.open(1.3, 0.2, 1.5, 0.45);
    if (i % 3 === 0) this.emit('launch', m);          // two whooshes for the burst, not six on top of each other
  }

  flare() {
    const P = this.player;
    if (P.dead || P.flares <= 0 || this.now < P.flareT) return false;
    P.flares--; P.flareT = this.now + 0.7;
    this._flares(P.pos, P.vel, 4);
    this.emit('flare', P.flares);
    for (const m of this.missiles) {
      if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(P.pos) < 2200 && Math.random() < 0.8) { m.target = null; this.toast('Missile evaded', 'good'); this.emit('evaded'); }
    }
    return true;
  }

  _flares(pos, vel, n) {
    _x.crossVectors(vel, UP).normalize();
    for (let i = 0; i < n; i++) {
      const side = ((this.flareSide = -(this.flareSide ?? 1)) * (24 + Math.random() * 24));
      const p = this._spawn('flare', pos, vel.x * 0.86 + _x.x * side + rnd(6), vel.y * 0.86 - 4 + rnd(12), vel.z * 0.86 + _x.z * side + rnd(6), 2.2 + Math.random() * 0.8, 1.0, 1.0);
      if (p) p.pos.y -= 1.5;
    }
  }

  _gun(dt, input) {
    const P = this.player;
    this.gunHeat -= dt; this.firing = false;
    if (P.dead) return;
    // anything close enough and lined up? Lead it, so the rounds meet it.
    let aim = null;
    for (const e of this.enemies) {
      if (!e.alive || e.dist > GUN.range) continue;
      const tof = e.dist / GUN.speed;
      _a.subVectors(e.pos, P.pos).addScaledVector(e.vel, tof).addScaledVector(P.vel, -tof).normalize();
      if (_a.dot(P.fwd) > Math.cos(GUN.cone)) { aim = _d.copy(_a); break; }
    }
    if (!(aim || input.gun) || this.gunHeat > 0) return;
    this.gunHeat = GUN.every; this.firing = true; this.gunSide = -this.gunSide; this.gunT = this.now;
    _c.set(this.gunSide * 0.85, -0.25, -8.5).applyQuaternion(this.flight.quat).add(P.pos);
    _b.copy(aim ?? P.fwd).multiplyScalar(GUN.speed).add(P.vel);
    this.tracers.fire(_c, _b);
    this.muzzle = (this.muzzle ?? new THREE.Vector3()).copy(_c);
  }

  _tracerHits() {
    for (const t of this.tracers.items) {
      if (!t.alive) continue;
      _a.subVectors(t.pos, t.prev);
      const L2 = _a.lengthSq();
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const u = L2 > 0 ? clamp(_b.subVectors(e.pos, t.prev).dot(_a) / L2, 0, 1) : 0;
        _c.copy(t.prev).addScaledVector(_a, u);
        const r = GUN.radius * clamp(e.size, 1, 2);          // a big jet is a big target (a small one is not made any harder)
        if (_c.distanceToSquared(e.pos) > r * r) continue;
        t.alive = false; e.hp -= GUN.damage;
        this._spawn('spark', _c, rnd(10), rnd(10), rnd(10), 0.16, 4, 8);
        this.emit('gunhit', _c);
        if (e.hp <= 0) this._kill(e, 'gun');
        break;
      }
    }
  }

  _launch(pos, dir, speed, target, mine) {
    const m = this.missiles.find(x => !x.alive);
    if (!m) return null;
    const k = mine ? MSL : EMSL;
    Object.assign(m, { alive: true, speed, target, mine, max: k.speed, turn: k.turn * (mine ? 1 : this.level.missile), seek: Math.cos(k.seek), life: k.life, fuse: k.fuse, age: 0, prev: 1e9, spoof: false, dmg: mine ? MSL.damage : 0, prox: 0 });
    m.pos.copy(pos); m.dir.copy(dir).normalize();
    m.ribbon = this.ribbons.open(5, 0.35, mine ? 2.6 : 3.4, 0.6);
    this.emit('launch', m);
    return m;
  }

  _end(m, splash = false) {
    m.alive = false; m.target = null;
    this.ribbons.close(m.ribbon); m.ribbon = -1;
    if (splash) this._spawn('smoke', m.pos, 0, 14, 0, 1.6, 8, 30);
  }

  _missile(m, dt) {
    m.age += dt; m.life -= dt;
    const t = m.target, P = this.player;
    if (t) {
      const isP = t === PLAYER_TARGET;
      if (!isP && !t.alive) m.target = null;
      else {
        const tp = isP ? P.pos : t.pos, tv = isP ? P.vel : t.vel;
        _a.subVectors(tp, m.pos);
        const dist = _a.length();
        if (dist < m.fuse || (dist > m.prev && m.prev < m.fuse * 3.2)) {       // there, or as close as it will get
          this.explode(m.pos, 0.7);
          if (isP) this._hitPlayer(); else this._hitEnemy(t, m.dmg);
          this._end(m);
          return;
        }
        m.prev = dist;
        // the seeker only sees so far off its nose; flares and cloud can pull it off too
        if (m.age > 0.4 && _a.dot(m.dir) / dist < m.seek) m.target = null;
        else if (!isP && !m.spoof && dist < 900 && t.flared > 0) { m.spoof = true; if (Math.random() < t.k.spoof) m.target = null; }
        else if (isP && this.inCloud(tp) && Math.random() < dt * 0.9) m.target = null;
        if (!m.target) this._lost(m);
        if (m.target && m.age > 0.25) {
          _b.copy(tp).addScaledVector(tv, Math.min(dist / Math.max(m.speed, 100), 3) * 0.85).sub(m.pos).normalize();
          steer(m.dir, _b, m.turn * (isP ? 1 - EMSL.dodge * this.flight.turn : 1) * dt);
        }
      }
    }
    m.speed += (m.max - m.speed) * ease(dt, m.mine ? 2.2 : 1.4);
    if (m.prox > 0) {
      // an unguided rocket: did this step take it past a jet?
      const step = m.speed * dt;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const u = clamp(_a.subVectors(e.pos, m.pos).dot(m.dir), 0, step), r = m.prox * clamp(e.size, 0.9, 2.2);
        _b.copy(m.pos).addScaledVector(m.dir, u);
        if (_b.distanceToSquared(e.pos) > r * r) continue;
        this.explode(_b, 0.5);
        this._hitEnemy(e, m.dmg, 'rocket');
        m.pos.copy(_b);
        this._end(m);
        return;
      }
    }
    m.pos.addScaledVector(m.dir, m.speed * dt);
    if (m.life <= 0 || m.pos.y < 3) { if (m.target) this._lost(m); this._end(m, m.pos.y < 3); return; }
    this.ribbons.feed(m.ribbon, m.pos, this.now, m.prox > 0 ? 0.03 : 0.052);
  }

  // A missile that has lost what it was after.
  _lost(m) {
    this.toast(m.mine ? 'Miss' : 'Missile evaded', m.mine ? 'info' : 'good');
    this.emit(m.mine ? 'miss' : 'evaded');
  }

  _hitEnemy(e, damage, how = 'missile') {
    if (!e.alive) return;
    e.hp -= damage;
    if (e.hp <= 0) this._kill(e, how); else { this.toast('Hit', 'good'); this.emit('enemyHit', e); }
  }

  _kill(e, how = 'missile') {
    if (!e.alive) return;
    e.alive = false;
    const K = this.lastKill;                    // for whoever hears the 'kill' news: what it was and what it is worth
    K.kind = e.kind; K.score = e.score; K.how = how;
    this.explode(e.pos, 1.3 * clamp(e.size, 0.6, 1.7));
    // what is left falls away burning
    const w = this._spawn('wreck', e.pos, e.vel.x * 0.7, e.vel.y * 0.7, e.vel.z * 0.7, 5, 9, 9);
    if (w) w.ribbon = this.ribbons.open(4.5, 1.5, 11, 0.6, 0.3);
    this.player.kills++; this.player.score += e.score;
    if (this.target === e) { this.target = null; this.lock = 0; this.locked = false; }
    const left = this.alive;
    this.emit('kill', left, how);
    if (left === 0) { this.waveTimer = 6; this.toast('Wave cleared', 'good'); this.emit('clear'); } else this.toast('Destroyed', 'good');
  }

  _hitPlayer() {
    const P = this.player;
    if (P.dead || P.invuln > 0) return;
    P.damage = Math.min(100, P.damage + Math.round(HIT * this.level.hit));
    if (P.damage >= 100) {
      P.dead = true; P.respawn = 3.4; P.losses++;
      this.explode(P.pos, 1.8);
      // what is left of the jet falls away burning; the camera watches it go
      this.playerWreck = this._spawn('wreck', P.pos, P.vel.x * 0.75, P.vel.y * 0.75, P.vel.z * 0.75, 6, 9, 9);
      if (this.playerWreck) this.playerWreck.ribbon = this.ribbons.open(4.5, 1.5, 11, 0.6, 0.3);
      for (const m of this.missiles) if (m.alive && !m.mine) this._end(m);
      this.toast('Shot down', 'bad');
    } else this.toast('You are hit', 'bad');
    this.onHit?.(P.damage);
    this.emit('hit', P.damage);
    if (P.dead) this.emit('down', P.losses);
  }

  // ---------------------------------------------------------------- fire and smoke
  _spawn(kind, pos, vx, vy, vz, life, s0, s1) {
    const p = this.parts.find(x => !x.alive);
    if (!p) return null;
    Object.assign(p, { alive: true, kind, age: 0, life, s0, s1, seed: Math.random() * 7, ribbon: -1, puff: 0 });
    p.pos.copy(pos); p.vel.set(vx, vy, vz);
    return p;
  }

  explode(pos, k = 1) {
    this.emit('explode', pos, k);
    this._spawn('flash', pos, 0, 0, 0, 0.11, 16 * k, 44 * k);
    for (let i = 0; i < 8; i++) {
      const p = this._spawn('fire', pos, rnd(30), rnd(30) + 6, rnd(30), 0.5 + Math.random() * 0.45, 6 * k, 21 * k);
      if (p) p.pos.add(_x.set(rnd(7 * k), rnd(7 * k), rnd(7 * k)));
    }
    for (let i = 0; i < 7; i++) {
      const p = this._spawn('smoke', pos, rnd(16), rnd(12) + 5, rnd(16), 2.6 + Math.random() * 2, 11 * k, 40 * k);
      if (p) p.pos.add(_x.set(rnd(11 * k), rnd(11 * k), rnd(11 * k)));
    }
    for (let i = 0; i < 7; i++) this._spawn('bit', pos, rnd(95), rnd(95) + 20, rnd(95), 0.6 + Math.random() * 0.7, 1.2 * k, 0.4 * k);
  }

  _particles(dt) {
    for (const p of this.parts) {
      if (!p.alive) continue;
      p.age += dt;
      if (p.age >= p.life || p.pos.y < 2) { p.alive = false; if (p.ribbon >= 0) this.ribbons.close(p.ribbon); continue; }
      if (p.kind === 'flare') p.vel.y -= 14 * dt; else if (p.kind === 'wreck') p.vel.y -= 16 * dt; else if (p.kind === 'bit') p.vel.y -= 30 * dt;
      const drag = p.kind === 'smoke' || p.kind === 'fire' || p.kind === 'puff' ? 1.6 : p.kind === 'flare' ? 0.5 : p.kind === 'bit' ? 0.8 : p.kind === 'wreck' ? 0.12 : 0;
      p.vel.multiplyScalar(Math.exp(-drag * dt));
      p.pos.addScaledVector(p.vel, dt);
      if (p.kind === 'flare' && (p.puff -= dt) <= 0) {
        p.puff = 0.05;
        this._spawn('puff', p.pos, p.vel.x * 0.25, p.vel.y * 0.25, p.vel.z * 0.25, 0.9, 1.2, 5.5);
      }
      if (p.kind === 'wreck') {
        this.ribbons.feed(p.ribbon, p.pos, this.now, 0.05);
        p.puff -= dt;
        if (p.puff <= 0) { p.puff = 0.11; this._spawn('fire', p.pos, rnd(6), rnd(6), rnd(6), 0.45, 5, 13); }
      }
    }
  }

  // ---------------------------------------------------------------- every frame
  update(dt, input, now) {
    const P = this.player, f = this.flight;
    this.now = now;
    P.speed = f.speed; P.vel.copy(f.forward).multiplyScalar(f.speed);
    if (this.enabled) this._flow(dt);
    for (const e of this.enemies) if (e.alive) this._enemy(e, dt);
    this._targeting(dt);
    this._multiLock(dt);
    this._feedBurst(dt);
    this._gun(dt, input);
    for (const m of this.missiles) if (m.alive) this._missile(m, dt);
    this.tracers.update(dt);
    this._tracerHits();
    this._particles(dt);

    P.invuln = Math.max(0, P.invuln - dt);
    if (P.dead) {
      P.respawn -= dt;
      if (P.respawn <= 0) {
        P.dead = false; P.damage = 0; P.invuln = 4; P.flares = 3; P.ammo = Math.max(P.ammo, 20);
        for (const id in SPECIALS) this.rounds[id] = Math.max(this.rounds[id], Math.ceil(SPECIALS[id].carried / 3));
        f.pos.y = Math.max(f.pos.y, 2600);
        f.levelOut();
        this.toast('Back in the fight', 'info');
        this.emit('respawn');
      }
    }
  }

  // Lay out this frame's jets, missiles, smoke and glows for drawing.
  prepare(camera) {
    let n = 0;
    const tints = this.enemyMesh.instanceColor.array;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const t = e.k.tint;
      tints[n * 3] = t[0]; tints[n * 3 + 1] = t[1]; tints[n * 3 + 2] = t[2];
      this.enemyMesh.setMatrixAt(n++, _m.compose(e.pos, e.quat, _s.setScalar(e.size)));
    }
    this.enemyMesh.count = n; this.enemyMesh.instanceMatrix.needsUpdate = true; this.enemyMesh.instanceColor.needsUpdate = true;
    n = 0;
    for (const m of this.missiles) {
      if (!m.alive) continue;
      this.missileMesh.setMatrixAt(n++, _m.compose(m.pos, attitude(m.dir, 0, m.right, _q), _one));
    }
    this.missileMesh.count = n; this.missileMesh.instanceMatrix.needsUpdate = true;

    const S = this.sprites;
    S.material.uniforms.uSunView.value.copy(this.world.shared.uSunDir.value).transformDirection(camera.matrixWorldInverse);
    S.begin();
    // engine and rocket glows keep a pixel or so of size however far off they are, so a distant jet still shows as a spark
    const cam = camera.position;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      _a.copy(e.pos).addScaledVector(e.fwd, -9.4 * e.size);
      const d = _a.distanceTo(cam), behind = clamp(0.25 + _b.subVectors(_a, cam).dot(e.fwd) / Math.max(d, 1), 0, 1);
      S.add(_a, clamp(d * 0.0016, 1.3, 14) * clamp(e.size, 0.7, 1.6), 5 * behind, 1.9 * behind, 0.45 * behind, 0, 0, 0);
    }
    for (const m of this.missiles) {
      if (!m.alive) continue;
      _a.copy(m.pos).addScaledVector(m.dir, -2.3);
      S.add(_a, clamp(_a.distanceTo(cam) * 0.0022, 0.8, 16), 30, 17, 6, 0, 0, 0);
    }
    if (this.firing && this.muzzle) S.add(this.muzzle, 1.3, 24, 15, 5, 0, 0, 0);
    for (const p of this.parts) {
      if (!p.alive) continue;
      const t = p.age / p.life, grow = p.kind === 'flash' ? t : 1 - (1 - t) * (1 - t), size = p.s0 + (p.s1 - p.s0) * grow;
      if (p.kind === 'flash') { const k = (1 - t) * (1 - t); S.add(p.pos, size, 34 * k, 25 * k, 12 * k, 0, p.seed, 0); }
      else if (p.kind === 'fire') { const k = Math.pow(1 - t, 1.8); S.add(p.pos, size, 10 * k, 2.5 * k, 0.28 * k, 0.75 * Math.min(1, t * 2.2) * (1 - t * t), p.seed, 1, 0.16); }
      else if (p.kind === 'smoke') S.add(p.pos, size, 0, 0, 0, 0.62 * Math.min(1, t * 5) * Math.pow(1 - t, 1.2), p.seed, 1, 0.36);
      else if (p.kind === 'bit') { const k = 1 - t; S.add(p.pos, size, 26 * k, 11 * k, 2.2 * k, 0, p.seed, 0); }
      else if (p.kind === 'puff') S.add(p.pos, size, 0, 0, 0, 0.3 * Math.min(1, t * 8) * Math.pow(1 - t, 1.2), p.seed, 1, 1);
      else if (p.kind === 'flare') { const k = (1 - t * t) * (0.8 + 0.2 * Math.sin(this.now * 40 + p.seed)); S.add(p.pos, Math.max(size, p.pos.distanceTo(cam) * 0.003), 38 * k, 26 * k, 12 * k, 0, p.seed, 0); }
      else if (p.kind === 'spark') { const k = 1 - t; S.add(p.pos, size, 30 * k, 20 * k, 8 * k, 0, p.seed, 0); }
      else if (p.kind === 'wreck') S.add(p.pos, size, 14, 4.6, 0.8, 0.3, p.seed, 1, 0.2);
    }
    S.finish();
    this.ribbons.rebuild(camera.position, this.now);
    this.tracers.rebuild(camera.position);
  }
}
