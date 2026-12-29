// The Hollowtide in the fight: a missile submarine. It comes up through the sea in white water, opens the wells along its
// back and sends winged missiles (src/winged.js) one after another toward a town or a fleet; deck guns keep the jet off.
// Hurt, or with a salvo gone, it dives, runs under the water to somewhere else (a dark shape and a trail of bubbles give it
// away) and comes up again. Its parts are the open doors, the tower, the stern and the two guns; eight points' worth of
// them and its back breaks. With its last salvo gone it cannot dive again: it stays up, wells open, until it is sunk.
//
// It is one of the great ships (src/fortress.js has the guns, the locks and what touches it; src/cruiser.js the sailing).
// News: 'sub' (sent), 'sub:up', 'sub:fire', 'sub:dive', 'sub:part', 'sub:phase', 'sub:down'. docs/MODELS-ENEMY.md says what comes with each.
import * as THREE from 'three';
import { game } from './game.js';
import { Fortress, FORT } from './fortress.js';
import { Cruiser } from './cruiser.js';
import { TOWNS } from './town.js';
import { SUBMARINE, PARTS, DOOR0, WELLS, WELL, LAMPS, solid } from './submarine-shape.js';
import { SubMeshes } from './submarine-look.js';
import { sendWinged, wingedLeft, WINGED } from './winged.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = t => t * t * (3 - 2 * t);
export const SUB_PARTS = PARTS.length, SUB_WAVE = 7;          // free flight sends it as this wave, and every fourteenth after
export const SCALE = 1.6;          // how many times its shape's metres it is in the world (round 33: 300 m)
const DRAWN = 2600 * SCALE, SINKS = 20, WORLD = 65536;                 // nearer than this to the camera it is drawn in full (m); seconds it takes to go down; the world repeats
const DEEP = -34 * SCALE, RISE = 7, DIVE = 8, RUN = 58;                // how far under it lies (m); seconds to come up, and to go under; its fastest under water (m/s: it has somewhere to be)
const OPENS_AT = 2.5, SWING = 3, EVERY = 4.6, STAYS = 15;      // once up: seconds until the doors start to open, how long they take, between missiles, and how long they stand open after the last
const EACH = { easy: 2, normal: 3, hard: 4 };                  // missiles in a salvo
const hear = (name, pos, gain = 1, ref = 2200) => { try { game.sound?.play?.(name, { pos, gain, ref }); } catch (e) { /* a missing effect is only silence */ } };

const part = (k, id, o) => ({ ...FORT[k], id: 'sub-' + id, ...o });
export const KINDS = {
  turret: part('turret', 'gun', { name: 'Deck gun', many: 'deck guns', tag: 'GUN', armour: 120, radius: 13, blast: 1.4, worth: 1, gunRange: 1700, gunEvery: 0.16, flakRange: 3600, flakEvery: 3.4 }),
  radar: part('radar', 'tower', { name: 'Tower', many: 'towers', tag: 'TOWER', armour: 230, score: 300, radius: 17, blast: 2, worth: 2 }),
  engine: part('engine', 'stern', { name: 'Stern', many: 'sterns', tag: 'STERN', armour: 230, score: 300, radius: 19, blast: 2.6, worth: 2 }),
  door: part('radar', 'door', { name: 'Missile well', many: 'missile wells', tag: 'WELL', armour: 170, score: 350, radius: 14, blast: 3, worth: 3 }),
};
export const SUB_LINES = {
  sbArrive: ['awacs', 'There\'s something really big moving under the water. Look for a dark shape.'],
  sbUp: ['awacs', 'There! It\'s coming up. That\'s the Hollowtide.'],
  sbHow: ['awacs', 'Hit the hatches on its back while they\'re open. That\'s where it hurts.'],
  sbFire: ['awacs', 'Winged missile\'s away. It\'s slow and low. Chase it down from behind.'],
  sbDive: ['awacs', 'It\'s diving. Follow the bubbles, it\'ll be back.'],
  sbTower: ['awacs', 'Its tower\'s gone. Those gunners are shooting blind.'],
  sbStern: ['awacs', 'That got it in the stern. It can barely steer.'],
  sbSpent: ['awacs', 'It\'s got nothing left to shoot and it can\'t dive. Finish it.'],
  sbNear: ['awacs', 'That missile\'s almost there. Stop it now.'],
  sbFall: ['awacs', 'Its back\'s broken. It\'s going down for good.'],
  sbDown: ['awacs', 'The Hollowtide\'s gone. The sea can keep it.'],
  sbOut: ['enemy', 'Surface. Open the wells. Send them all.'],
  sbCapt3: ['enemy', 'Flooding, all decks. All decks!'],
};
const LINES = Object.fromEntries(Object.entries(SUB_LINES).map(([k, v]) => ['fw' + k.slice(2), v]));          // (the fortress' code asks for its lines by its own keys)

export const HOLLOWTIDE = {
  scale: SCALE, stage: { lesser: true, name: SUBMARINE, music: 'boss', half: [19, 26, 150], tint: [1, 1.05, 1.1], steps: [{ kinds: ['door'], need: 2 }, { kinds: ['turret', 'radar', 'engine'], need: 2 }] },
  name: SUBMARINE, news: 'sub', parts: PARTS, core: -1, kinds: KINDS, lines: LINES, solid, opens: 8, guns: { easy: 1, normal: 2, hard: 2 }, pay: 600, reach: 120 * SCALE, muzzle: [10 * SCALE, 0.95 * SCALE],
  say: { found: `${SUBMARINE}: something under the water`, falls: `${SUBMARINE}'s back is broken`, down: `${SUBMARINE} is sunk`, under: 'UNDER WATER' },
  make: (far, many) => new SubMeshes(far, many, SCALE),
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1), _m = new THREE.Matrix4(), _n = new THREE.Matrix4();

export class Submarine extends Cruiser {
  constructor(combat, far, many, slots) {
    super(combat, far, many, slots, HOLLOWTIDE);
    this.st = 'deep'; this.stT = 0; this.left = PARTS.map(() => true); this.birds = WELLS.map(() => 0); this.salvos = 0; this.each = 3; this.wounds = 0; this.wet = 0; this.sway = 0; this.upN = 0;
    this.to = { x: 0, z: 0, y: 0, pos: null, name: '' }; this.goal = new THREE.Vector3(); this.foamT = 0; this.bubT = 0;
  }
  _say(key, wait, pri) { const l = this.S.lines[key]; if (!l || this.silent) return; try { game.sound?.say?.('sb' + key.slice(2), { who: l[0], text: l[1], pri: pri ?? 5, wait: wait ?? 0.5, ttl: 7, every: 45 }); } catch (e) { /* only words */ } }
  // On the surface, and what can be hit can be hit; under: there, and not to be seen but for its shape
  get up() { return this.phase === 'armoured' && (this.st === 'top' || (this.st !== 'deep' && this.pos.y > -7 * SCALE)); }
  get under() { return this.phase === 'armoured' && !this.up; }
  // For the radar: about where it will come up, null while it is up or not there. k grows from 0 to 1 over its last twenty seconds
  // under, and the guess closes in with it (900 m out at first): { x, z, k }, the same object every time
  get hint() {
    if (!this.busy || this.phase !== 'armoured' || (this.st !== 'deep' && this.st !== 'rise')) return null;
    const H = this._hint ??= { x: 0, z: 0, k: 0 }, k = H.k = this.st === 'rise' ? 1 : clamp(1 - this.stT / 20, 0, 1), a = this.upN * 2.4 + 1, off = 900 * (1 - k);
    const at = this.st === 'rise' ? this.pos : this.goal; H.x = at.x + Math.cos(a) * off; H.z = at.z + Math.sin(a) * off; return H;
  }
  count(kind) { let n = 0; for (const e of this.slots) if (this.left[e.fortI] && e.fort.kind === kind) n++; return n; }
  get health() { if (!this.busy || this.phase === 'falling') return 0; let have = 0, all = 0; for (const e of this.slots) { all += e.maxHp; if (this.left[e.fortI]) have += Math.max(0, e.hp); } return all ? have / all : 0; }
  get spent() { return this.salvos <= 0 || !this.count('door') || !(this.count('radar') || this.count('engine')); }          // it has no reason to dive again, or cannot

  // Send it in. o: target ({ x, z, y? }, or anything with a `pos`: a ship; left out, the nearest harbour town), salvos (3),
  // (a list of ships is a fleet: a missile each in turn) each (missiles in a salvo: 2, 3 or 4 by level), after (seconds before it comes up: 6), x, z, heading (degrees), radio: false.
  send(o = {}) {
    this.look.build();
    const C = this.C, P = C.player, to = this._target(o.target), spot = o.x != null ? o : this._first(to);
    const radio = o.radio;
    Fortress.prototype.send.call(this, { speed: 7, opens: o.opens, radio, x: spot.x, z: spot.z, y: 0, heading: spot.heading ?? Math.atan2(-(to.x - spot.x), -(to.z - spot.z)) / DEG });
    this.pos.y = DEEP; this.height = 0; this.list = 0; this.helm = null; this.leans = null;
    this.salvos = o.salvos ?? 3; this.each = o.each ?? EACH[C.level.id] ?? 3; this.fired = 0; this.load = 0; this.upN = 0; this.wet = 1; this.open = 0; this.firstN = this.salvos;
    this.left.fill(true); this.wounds = 0; this.st = 'deep'; this.stT = o.after ?? 6; this.goal.copy(this.pos); this._show(false);
    this.dist = this.pos.distanceTo(P.pos); this._place();
    return this;
  }
  _target(t) {
    const T = this.to, P = this.C.player.pos; T.pos = null; T.ship = null; T.y = 0; T.name = '';
    // (a fleet: a list of ships, each missile at the next one still afloat)
    this.fleet = Array.isArray(t) ? t : null; if (this.fleet) t = t.find(q => q.alive !== false) ?? t[0];
    if (t?.pos) { T.pos = t.pos; T.ship = t; T.x = t.pos.x; T.z = t.pos.z; T.y = 0; }
    else if (Number.isFinite(t?.x) && Number.isFinite(t?.z)) { T.x = t.x; T.z = t.z; T.y = t.y ?? 0; T.name = t.name ?? ''; }
    else {
      let best = 1e18; for (const q of TOWNS) { const x = q.x + Math.round((P.x - q.x) / WORLD) * WORLD, z = q.z + Math.round((P.z - q.z) / WORLD) * WORLD, d = (x - P.x) ** 2 + (z - P.z) ** 2; if (d < best) { best = d; T.x = x; T.z = z; T.y = q.height ?? 0; T.name = q.name; } }
    }
    return T;
  }
  // Where it first comes up: open water about 6 km from the jet, and (when it can be had) no nearer than 9 km to what it fires at
  _first(to) {
    const P = this.C.player.pos, h0 = Math.atan2(-this.C.player.fwd.x, -this.C.player.fwd.z); let best = null, bs = -1e9;
    for (const d of [6000, 7500, 4800]) for (let k = 0; k < 12; k++) {
      const h = h0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 30 * DEG, x = P.x - Math.sin(h) * d, z = P.z - Math.cos(h) * d, far = Math.hypot(to.x - x, to.z - z), s = -Math.abs(wrapPi(h - h0)) - Math.max(0, 9000 - far) / 3000 - Math.max(0, far - 24000) / 20000;
      if (s > bs && this._open(x, z, 1100)) { bs = s; best = { x, z }; }
    }
    return best ?? this._water();
  }
  // ... and where next: open water 1.5 to 2.4 km from here, rather ahead of the jet and not under its nose
  _next() {
    const P = this.C.player, G = this.goal.copy(this.pos); let bs = -1e9;
    for (let k = 0; k < 18; k++) {
      const a = k / 18 * Math.PI * 2 + rnd(0.2), d = 1500 + Math.random() * 900, x = this.pos.x + Math.cos(a) * d, z = this.pos.z + Math.sin(a) * d, dx = x - P.pos.x, dz = z - P.pos.z, l = Math.hypot(dx, dz);
      const s = -Math.abs(l - 3600) / 2500 + (dx * P.fwd.x + dz * P.fwd.z) / Math.max(l, 1) * 0.5 + Math.random() * 0.4; if (s > bs && this._open(x, z, 700)) { bs = s; G.set(x, 0, z); }
    }
    return G;
  }
  clear() { super.clear(); if (this.left) { this.st = 'deep'; this.open = 0; } }
  shift(v) { if (!this.busy) return; super.shift(v); this.goal.add(v); if (!this.to.pos) { this.to.x += v.x; this.to.z += v.z; } }
  due(wave) { return wave % 14 === SUB_WAVE || (wave === 1 && game.params?.get?.('submarine') === '1'); }

  // Which of its parts can be hit just now
  _show(on) {
    const C = this.C;
    for (const e of this.slots) {
      const was = e.alive; e.alive = on && this.left[e.fortI] && (e.fort.kind !== 'door' || this.open > 0.45);
      if (was && !e.alive) { e.on = false; e.see = false; e.laid = false; e.spLock = 0; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } }
      else if (e.alive && !was) this._ride(e);
    }
  }
  _go(st) { this.st = st; this.stT = 0; }
  _dive(hurt) {
    if (this.st !== 'top' || this.spent) return;
    this._go('dive'); this.wounds = 0; hear('hullGroan', this.pos, 0.9); this.C.toast(`${SUBMARINE} is diving`, 'info');
    this.C.emit('sub:dive', { sub: this, hurt: !!hurt, salvos: this.salvos, health: this.health }); this._say('fwDive', 0.8);
  }
  _steps(dt) {
    const C = this.C; this.stT += this.st === 'deep' ? -dt : dt; this.wet = clamp(this.wet + (this.st === 'top' ? -dt / 26 : 1), 0, 1);
    if (this.to.pos && this.to.ship?.alive !== false) { this.to.x = this.to.pos.x; this.to.z = this.to.pos.z; }
    if (this.st === 'deep') {
      if (this.stT > 0 || (this.pos.distanceToSquared(_a.set(this.goal.x, this.pos.y, this.goal.z)) > 300 * 300 && this.stT > -14)) return;
      this._go('rise'); this.upN++; this.birds.fill(0); this.said1 = false; hear('hullGroan', this.pos);
    } else if (this.st === 'rise') {
      if (!this.said1 && this.pos.y > -14 * SCALE) { this.said1 = true; hear('shipSink', this.pos, 0.9); C.emit('sub:up', this); C.toast(`${SUBMARINE} is coming up`, 'bad'); if (this.upN === 1) { this._say('fwUp', 0.3, 6); this._say('fwOut', 5); } }
      if (this.stT >= RISE) { this._go('top'); this.load = this.salvos > 0 ? this.each : 0; this.nextT = 2.4; this.shots = 0; this.next = 0; this.lastAt = 0; if (this.salvos <= 0) this._say('fwSpent', 1, 6); }
    } else if (this.st === 'top') {
      const wants = this.stT > OPENS_AT && this.count('door') > 0; this.open = clamp(this.open + (wants ? dt : -dt) / SWING, 0, 1);
      if (this.open >= 1 && this.load > 0 && this.count('door') > 0) {
        // the next well that still stands: its missile is raised, then goes
        if (!this.left[DOOR0 + this.next]) this.next = (this.next + 1) % WELLS.length;
        else { if (this.birds[this.next] < 0) this.birds[this.next] = 0; this.birds[this.next] = Math.min(1, this.birds[this.next] + dt / 1.8); if ((this.nextT = (this.nextT ?? 1.8) - dt) <= 0 && this.birds[this.next] >= 1) this._send(this.next); }
      }
      if (this.load <= 0 && this.shots > 0) { this.lastAt += dt; if (this.lastAt > STAYS) { if (!this.spent) this._dive(false); else if (!this.saidSpent) { this.saidSpent = true; this._say('fwSpent', 0.3, 6); } } }
    } else if (this.st === 'dive') {
      this.open = Math.max(0, this.open - dt / 2.4);
      if (this.stT >= DIVE) { this._go('deep'); this.open = 0; this._next(); this.stT = clamp(this.goal.distanceTo(this.pos) / RUN, 16, 34); }
    }
  }
  _send(i) {
    if (this.fleet) { const L = this.fleet.filter(q => q.alive !== false), q = L[this.fired % Math.max(1, L.length)]; if (q) { this.to.pos = q.pos ?? null; this.to.ship = q.pos ? q : null; if (!q.pos) { this.to.x = q.x; this.to.z = q.z; } } }
    const C = this.C, z = WELLS[i]; this.birds[i] = -1; this.next = (i + 1) % WELLS.length; this.nextT = EVERY; this.load--; this.shots++;
    if (this.load === 0) { this.salvos--; this.saidSpent = false; this.lastAt = 0; }
    this.world([0, WELL.top + 5, z - 1], _c, 1); _b.set(this.fwd.x * 0.62, 0.8, this.fwd.z * 0.62);
    const e = sendWinged(C, _c, _b, this.to.pos ? this.to.ship : this.to); if (!e) return;
    this.fired++;
    C._spawn('flash', _c, 0, 0, 0, 0.16, 8, 26); for (let k = 0; k < 9; k++) { this.world([rnd(5), WELL.top, z + rnd(6)], _a, 1); C._spawn('spout', _a, rnd(14), 4 + Math.random() * 7, rnd(14), 2.2 + Math.random() * 1.4, 5, 27); }
    hear('launchBig', _c, 1, 2600); C.toast('Winged missile away', 'bad'); C.emit('sub:fire', e, this.load, this); if (this.fired === 1) this._say('fwFire', 0.8, 6);
  }

  update(dt) {
    if (!this.busy) {
      // (in free flight its shapes are built in the lull before its wave, a step at a time)
      if (this.look.built || !this.C.enabled || (this.C.wave + 1) % 14 !== SUB_WAVE || (this.stepT = (this.stepT ?? 0) - dt) > 0) return;
      this.stepT = 0.5; (this.job ??= this.look.ahead()).next(); return;
    }
    if (this.phase === 'falling') { Fortress.prototype.update.call(this, dt); return; }
    this._steps(dt); this._show(this.up);
    if (this.st !== 'deep') { Fortress.prototype.update.call(this, dt); this._white(dt); return; }
    this.age += dt; this.dist = this.pos.distanceTo(this.C.player.pos); this.mark = null; this._fly(dt); this._place(); this._bubbles(dt);
  }
  _fight(dt) { if (this.st === 'top' || (this.st === 'rise' && this.pos.y > -3 * SCALE)) super._fight(dt); }

  _fly(dt) {
    const t = clamp(this.stT / (this.st === 'rise' ? RISE : DIVE), 0, 1);
    if (this.st === 'deep') {
      // under: to where it means to come up, no faster than it needs to be
      const dx = this.goal.x - this.pos.x, dz = this.goal.z - this.pos.z, d = Math.hypot(dx, dz), want = d < 120 ? 4 : clamp(d / Math.max(this.stT, 3), 8, RUN);
      this.speed += (want - this.speed) * Math.min(1, dt * 0.5);
      if (d > 120) this.heading = wrapPi(this.heading + clamp(wrapPi(Math.atan2(-dx, -dz) - this.heading), -14 * DEG * dt, 14 * DEG * dt));
      this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed); this.pos.addScaledVector(this.vel, dt); this.pos.y = DEEP; this.pitch = 0; this.bank = 0; return;
    }
    super._fly(dt);
    if (this.st === 'rise') {
      this.speed += (this.top - this.speed) * Math.min(1, dt * 0.7);
      // the bow breaks out first, hangs, and falls flat
      this.pos.y = DEEP * (1 - smooth(Math.min(1, t * 1.25))) + Math.sin(Math.min(1, t * 1.25) * Math.PI) * 2; this.pitch = 0.2 * Math.sin(Math.min(1, t * 1.15) * Math.PI) * (t < 0.87 ? 1 : 0) - (t > 0.87 ? 0.03 * Math.sin((t - 0.87) / 0.13 * Math.PI) : 0); this.bank *= t;
    } else if (this.st === 'dive') { this.pos.y += DEEP * t * t; this.pitch -= 0.13 * Math.sin(t * Math.PI); this.speed = Math.max(this.speed, 9 * t); }
  }
  // White water: as it comes up and goes down, off its back for a while after, and at its bow
  _white(dt) {
    const C = this.C; if (this.dist > 9000 || (this.foamT -= dt) > 0) return;
    const moving = this.st !== 'top', y = this.pos.y; this.foamT = moving ? 0.045 : 0.16;
    if (moving && y > -30 * SCALE) for (let k = 0; k < 2; k++) {
      const z = this.st === 'rise' ? clamp(-88 + this.stT / RISE * 190 * Math.random(), -90, 90) : rnd(92), s = Math.random() < 0.5 ? -1 : 1; this.world([s * (6 + Math.random() * 8), 0, z], _c, 0); _c.y = 2.4;
      C._spawn(k ? 'foam' : 'spout', _c, s * Math.cos(this.heading) * 5 + rnd(3), 8 + Math.random() * 11, -s * Math.sin(this.heading) * 5 + rnd(3), 1.4 + Math.random() * 1.1, 5 * SCALE, (17 + Math.random() * 10) * SCALE);
    } else if (this.wet > 0.72 && !moving) {          // (it runs off in sheets)
      const s = Math.random() < 0.5 ? -1 : 1; this.world([s * 9.5, 5 + Math.random() * 3, rnd(66)], _c, 0); C._spawn('foam', _c, s * Math.cos(this.heading) * 4, -5, -s * Math.sin(this.heading) * 4, 0.9, 1.6, 7);
    } else if (this.speed > 2) { this.world([rnd(4), 0, -92], _c, 0); _c.y = 2.4; C._spawn('foam', _c, rnd(3), 5, rnd(3), 1.1, 3, 11); }
  }
  _bubbles(dt) {
    if (this.dist > 7000 || (this.bubT -= dt) > 0) return; this.bubT = 0.05 + 3 / (20 + this.speed * 3);          // (nothing of the fight's smoke lives under 2 m: they start just over it)
    const last = this.stT < 5, s = rnd(last ? 9 : 5); _c.set(this.pos.x + Math.sin(this.heading) * rnd(70) + Math.cos(this.heading) * s, 2.3, this.pos.z + Math.cos(this.heading) * rnd(70) - Math.sin(this.heading) * s);
    this.C._spawn('foam', _c, 0, last ? 5 : 1.2, 0, 1.6 + Math.random(), 1.5, last ? 12 : 6);          // (thicker in the last seconds: here it comes)
  }

  lose(e, how, by = null) {
    const C = this.C, k = e.k, p = e.fort;
    this.left[e.fortI] = false; e.alive = false; e.on = false; e.hp = 0; this.look.life.value[p.tag] = 0; if (p.kind === 'door') this.birds[e.fortI - DOOR0] = -1;
    C.explode(e.pos, k.blast); if (k.blast > 1.8) hear('bigBoom', e.pos);
    for (let i = 0; i < 3; i++) this.pops.push({ t: 0.25 + i * 0.35 + Math.random() * 0.2, at: p.at, half: p.half, k: k.blast * (0.4 + Math.random() * 0.4) });
    if (this.pops.length > 12) this.pops.splice(0, this.pops.length - 12);
    this.burning.push({ at: p.kind === 'engine' ? p.nozzle : p.at, half: p.half, since: this.age });
    if (by) by.kills++; else C.player.score += e.score;
    if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; }
    const left = this.count(p.kind); let gone = 0; for (const s of this.slots) if (!this.left[s.fortI]) gone += s.k.worth;
    C.toast(`${k.name} destroyed${left ? `: ${left} left` : ''}`, 'good'); C.emit('sub:part', { kind: p.kind === 'radar' ? 'tower' : p.kind === 'engine' ? 'stern' : p.kind === 'turret' ? 'gun' : 'door', left, health: this.health, by, part: e });
    if (gone >= this.opens) { if (!by) C.player.kills++; this._break(how, by); return; }
    if (p.kind === 'radar') this._say('fwTower', 0.8); else if (p.kind === 'engine') this._say('fwStern', 0.8);
    if (++this.wounds >= 2) this._dive(true);
  }
  unfold() { /* (it has no core to open) */ }

  _place() {
    this.quat.setFromEuler(_e.set(this.pitch, this.heading, this.bank)); this.fwd.set(-Math.sin(this.heading), 0, -Math.cos(this.heading));
    this.body.compose(this.pos, this.quat, this.size); this.inv.copy(this.body).invert();
    if (this.phase !== 'falling') { this.halves[0].copy(this.body); this.halves[1].copy(this.body); return; }
    // broken in two: both ends rise as the middle fills, then the halves slide apart and under, the stern last
    const t = this.fallT, u = clamp((t - 3) / (SINKS - 5), 0, 1), sag = 0.12 * smooth(clamp(t / 3, 0, 1));
    for (let h = 0; h < 2; h++) {
      _q.setFromEuler(_e.set((h ? -1 : 1) * (sag + (h ? 0.92 : 0.62) * Math.pow(u, 1.2)), 0, (h ? 0.35 : -0.5) * u * u)); _c.set(0, -14 - 62 * Math.pow(u, h ? 4 : 3.2), (h ? 9 : -5) * u);
      _m.compose(_c, _q, _one).multiply(_n.makeTranslation(0, 14, 0)); this.halves[h].copy(this.body).multiply(_m);
    }
  }
  _falling(dt) {
    const C = this.C, t = this.fallT += dt, k = clamp(t / SINKS, 0, 1);
    this.speed *= Math.exp(-dt * 0.3); this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed); this.pos.addScaledVector(this.vel, dt);
    this.pos.y += ((-2 - 34 * k * k * k) * SCALE - this.pos.y) * Math.min(1, dt * 0.8); this.pitch *= 1 - Math.min(1, dt); this._place();
    this.look.lights.value = Math.max(0, (Math.random() < 0.7 ? 1 : 0.1) * (1 - t / 6)) * (this.lit ?? 1);
    if ((this.popT -= dt) <= 0 && k < 0.7) { this.popT = 0.4 + Math.random() * 0.6; this.world([rnd(6), 6 + Math.random() * 6, rnd(k < 0.3 ? 14 : 70)], _c); if (_c.y > 1) C.explode(_c, 1.1 + Math.random() * 1.5); }
    if (t >= this.nextBoom) { this.nextBoom = 1e9; this._air(); hear('bigBoom', this.pos); for (let i = 0; i < 3; i++) C.explode(this.world([rnd(6), 8, rnd(10)], _c, 0), 3); }
    this._boil(dt, k);
    this._burn(dt); for (let i = this.burning.length - 1; i >= 0; i--) { const b = this.burning[i]; if (this.world(b.at, _c, b.half).y < 1) this.burning.splice(i, 1); }
    if (t < SINKS) return;
    this._air(); for (let i = 0; i < 16; i++) { this.world([rnd(20), 0, rnd(50)], _c); _c.y = 5; C._spawn('spout', _c, rnd(9), 18 + Math.random() * 26, rnd(9), 2.6 + Math.random() * 2, 10, 34 + Math.random() * 30); }
    this._over(); this.leans = null; this.list = 0;
  }

  _boil(dt, k) { if ((this.boilT = (this.boilT ?? 0) - dt) <= 0) { this.boilT = 0.1; this.world([rnd(14), 0, rnd(20 + 60 * k)], _c); _c.y = 2.4; this.C._spawn('spout', _c, rnd(5), 8 + 10 * k, rnd(5), 1.6 + Math.random(), 5, 18 + 14 * k); } }
  draw(camera) {
    if (!this.busy) { this.look.hide(); return; }
    const fall = this.phase === 'falling', y = this.pos.y; if (!fall) this.look.lights.value = this.lit = (this.C.lights ?? true) ? 1 : 0.35;
    this.near = camera.position.distanceTo(this.pos) < DRAWN; const S = this.pic ??= { near: true, broken: false, sunk: false, aim: this.aim, open: 0, birds: this.birds, wet: 1 };
    S.near = this.near; S.broken = fall; S.sunk = !fall && y < -26 * SCALE; S.open = this.open; S.wet = this.wet; this.look.draw(this.halves, S);
    // (plainest just before it breaks the surface; in the last seconds under, it grows out of the deep)
    const k = fall || this.dist > 9000 ? 0 : this.st === 'top' ? 0 : this.st === 'deep' ? 0.55 + 0.35 * clamp(1 - this.stT / 6, 0, 1) : clamp((-2 - y) / (14 * SCALE), 0, 1); this.look.dark(this.pos.x, this.pos.z, this.heading, k);
    this.look.foam(this.pos.x, this.pos.z, this.heading, fall || y < -16 * SCALE ? 0 : this.speed);
  }
  glow(S, cam, now) {
    if (!this.busy || this.under) return;
    const d = this.pos.distanceTo(cam);
    if (this.phase === 'falling') { this.world([0, 4, 0], _a, 0); if (_a.y > -4) S.add(_a.setY(Math.max(_a.y, 4)), 17 + 2 * Math.sin(now * 19), 11, 3, 0.4, 0.4, Math.floor(now * 13), 1, 0.16); return; }
    // the glow out of its open wells, and from far off a spark for each
    if (this.open > 0.3) for (let i = 0; i < WELLS.length; i++) if (this.left[DOOR0 + i]) S.add(this.world([0, WELL.top - 0.5, WELLS[i]], _a, 1), Math.max(4.5, d * 0.0016), 5 * this.open, 2 * this.open, 0.5 * this.open, 0, 0, 0);
    if (this.lit > 0.5 && d < 12000) { const z = Math.max(0.8, d * 0.001); S.add(this.world(LAMPS.right, _a, 0), z, 0.5, 6, 1.4, 0, 0, 0); S.add(this.world(LAMPS.left, _a, 0), z, 7, 0.6, 0.4, 0, 0, 0); if ((now * 0.7) % 1 < 0.15) S.add(this.world(LAMPS.top, _a, 0), z * 1.6, 13, 6, 1.5, 0, 0, 0); }
  }
}
export { wingedLeft, sendWinged, WINGED };
