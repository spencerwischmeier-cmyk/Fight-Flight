// The Long Night in the fight: the Commodore's airship, a kilometre long, the boss of the second act (docs/BOSSES.md). She is one of the great ships (src/fortress.js has the guns, the locks and what touches her),
// taken apart in three steps: her gun decks, her engines (each that goes turns her a little and lowers her), and her heart: then the skin tears open before it, her ribs are lit from inside and gas burns
// blue along them. When the heart goes, fire runs along her from bow to stern until only the skeleton hangs there, burning, and lets itself down on to the sea; and there it lies.
// Her great blow, a broadside of the whole keel, is the stage's (src/boss.js, 'side').
//
// She takes the Nightwharf's place in the fight while she is there (`C.fortress`, and its seventeen places for parts) and gives it back when she is cleared away: nothing in src/combat.js knows of her.
// `combat.longnight`, `combat.spawnLongNight(o)` with the options of `spawnFortress`. News: 'longnight', 'longnight:part', 'longnight:phase', 'longnight:arrive', 'longnight:down'.
import * as THREE from 'three';
import { game } from './game.js';
import { Fortress, BIG } from './fortress.js';
import { SCALE, NAME, PARTS, CORE, LAMPS, HEART, HALF, BRIDGE, DECKS, RIBS, solid, topAt, footAt, sideAt } from './airship-shape.js';
import { AirshipMeshes, GUN } from './airship-look.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, ease = t => t * t * (3 - 2 * t), DEG = Math.PI / 180;
const hear = (name, pos, gain = 1, ref = 3000) => { try { game.sound?.play?.(name, { pos, gain, ref }); } catch (e) { /* only silence */ } };
export const FALLS = 30;          // seconds from her heart going to her lying on the sea
const part = (k, id, o) => ({ ...BIG[k], id: 'longnight-' + id, ...o });
export const KINDS = {
  turret: part('turret', 'turret', { name: 'Gun deck', many: 'gun decks', tag: 'GUNS', armour: 165, radius: 27 }), launcher: part('launcher', 'launcher', { armour: 180, radius: 29 }), radar: part('radar', 'radar', { name: 'Lookout', many: 'lookouts', tag: 'LOOKOUT', armour: 120, radius: 27 }),
  engine: part('engine', 'engine', { armour: 250, radius: 34 }), core: part('core', 'heart', { name: 'Heart', many: 'hearts', tag: 'HEART', armour: 800, radius: 118, blast: 7 }),
};
export const LONGNIGHT_LINES = {
  fwArrive: ['awacs', 'That\'s no cloud. Those are lights. That whole thing\'s one ship.'], fwHow: ['awacs', 'Her guns hang under her keel. Take those first.'], fwUnder: ['awacs', 'She\'s blind on top and right under the keel. Use it.'], fwRadar: ['awacs', 'Her lookout\'s gone. She\'s feeling around for you now.'],
  fwEngine: ['awacs', 'Lost an engine. She\'s turning. She\'s getting lower.'], fwHalf: ['awacs', 'Look at her burn. Keep going.'], fwOpen: ['awacs', 'Her skin\'s open. You can see right into her. Hit the fire!'], fwFall: ['awacs', 'Get out from under her, Ember One!'], fwDown: ['awacs', 'She\'s down. All of her. I didn\'t think you could do it.'],
  fwCapt1: ['commodore', 'So small, and so late. Put out his light.'], fwCapt2: ['commodore', 'Hold her up. Hold her up!'], fwCapt3: ['commodore', 'Then let it be bright.'], fwWing: ['wing', 'It just keeps coming out of the sky.'], fwWing2: ['wing', 'It\'s getting light. Look at that.'],
};
export const LONGNIGHT = {
  name: NAME, news: 'longnight', loop: 'airshipLoop', stage: 'longnight', scale: SCALE, lamps: 3, parts: PARTS, core: CORE, kinds: KINDS, lines: LONGNIGHT_LINES, solid, opens: 11, guns: { easy: 2, normal: 3, hard: 4 }, pay: 1200, reach: 330 * SCALE, muzzle: [13 * GUN * SCALE, 1.25 * GUN * SCALE], falls: FALLS,
  say: { found: `${NAME}: take her apart`, open: 'Her skin is open: hit the fire inside', falls: 'She\'s burning from end to end', down: `${NAME} is down`, bare: 'HER HEART IS OPEN' }, make: (far, many) => new AirshipMeshes(far, many),
  slabs: [0.055, 0.06, 0.07], slab: (i, n) => (n === 1 ? [(i % 2 ? 1 : -1) * 20, -74 + rnd(6), -205 + i * 30] : [(i % 2 ? 1 : -1) * (sideAt(-180 + i * 28) + 2), rnd(24), -180 + i * 28]),
  rows: [...[1, -1].flatMap(s => [[[s * 40, 40, -262], [s * 52, 44, 60], 9, [3.0, 6.4, 8.6]], [[s * 60, -22, -210], [s * 40, -12, 180], 9, [3.0, 6.4, 8.6]], [[s * 21, -67, -207], [s * 21, -67, 191], 11, [8.4, 4.4, 1.5]]]), [[0, topAt(-250) + 6, -250], [0, 112, 296], 6, [9, 1.6, 1.0]]],
  beams: [[0, -86, DECKS[0] - 50], [0, -86, DECKS[2] + 50], [0, -86, DECKS[1]], [0, topAt(-170) + 12, -186], [0, topAt(60) + 12, 74]],
};
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');

export class LongNight extends Fortress {
  constructor(combat, far, many) {
    const slots = combat.enemies.slice(-PARTS.length), was = slots.map(e => ({ fort: e.fort, own: e.own, fortI: e.fortI, box: e.box, plain: e.plain })); super(combat, far, many, slots, LONGNIGHT); slots.forEach((e, i) => Object.assign(e, was[i]));
    this.was = was; this.shown = true; this.props = PARTS.filter(p => p.kind === 'engine').map((_, i) => i * 1.1); this.heat = 0; this.torn2 = 0; this.front = -1e6;
  }
  *ahead() { yield* this.look.ahead(); }
  // (her lines have keys of their own: under the Nightwharf's the Nightwharf's voices would be heard)
  _say(key, wait = 0.5, pri = 5) { const l = this.S.lines[key]; if (!l || this.silent || (l[0] === 'wing' && !(this.C.friendsUp > 0))) return; try { game.sound?.say?.('ln' + key.slice(2), { who: l[0], text: l[1], pri, wait, ttl: 7, every: 60 }); } catch (e) { /* only words */ } }
  // Into the Nightwharf's place, and out of it again
  take() {
    const C = this.C; if (C.fortress === this) return; C.fortress.clear(); this.lent = C.fortress; this.slots.forEach((e, i) => { e.fort = this.S.parts[i]; e.own = this; e.fortI = i; e.box = 6500; e.plain = true; }); C.fortress = this;
    if (!this.shown && C.jet?.scene) { this.shown = true; C.jet.scene.add(...this.meshes); }
  }
  off() { const C = this.C; if (C.fortress !== this) return; this.look.hide(); C.fortress = this.lent; this.slots.forEach((e, i) => Object.assign(e, this.was[i])); }
  send(o = {}) {
    this.look.build(); this.take(); this.sending = true; this.heat = 0; this.torn2 = 0; this.front = -1e6; this.look.skin.value.set(-1e6, 0, 0, 1); super.send({ speed: 62, dive: 12, ...o, y: o.y ?? Math.max(2600, this.C.player.pos.y + 300) }); this.sending = false; this.boomAt = 1.6; this.bangT = 0; return this;
  }
  clear() { super.clear(); if (!this.sending) this.off(); }
  _break(how, by) { super._break(how, by); this.front = -HALF - 60; this.nextBoom = 1.6; }
  _place() {
    this.quat.setFromEuler(_e.set(this.pitch, this.heading, this.bank)); this.fwd.set(0, 0, -1).applyQuaternion(this.quat); this.body.compose(this.pos, this.quat, this.size); this.inv.copy(this.body).invert(); this.halves[0].copy(this.body); this.halves[1].copy(this.body);
  }
  world(at, out) { return out.set(at[0], at[1], at[2]).applyMatrix4(this.body); }
  _fly(dt) {
    // each engine that has gone lowers her: she cannot hold where she was
    const out = 6 - this.count('engine'), h = this.height; this.height = h - 110 * out; const legs = this.route.map(p => p.y); for (const p of this.route) p.y = Math.max(1100, p.y - 110 * out); super._fly(dt); this.route.forEach((p, i) => { if (legs[i] != null) p.y = legs[i]; }); this.height = h;
    this.bank = clamp(this.bank, -0.09, 0.09);
  }
  _launch(e) { const C = this.C, s = Math.sign(e.fort.at[0]) || 1; _c.copy(e.pos).addScaledVector(_a.set(s, 0, 0).applyQuaternion(this.quat), 14 * SCALE); _b.subVectors(C.player.pos, e.pos).normalize().addScaledVector(_a, 0.8); C._launch(_c, _b, 140, C.playerTarget, false); C._spawn('flash', _c, 0, 0, 0, 0.12, 8, 26); for (let i = 0; i < 3; i++) C._spawn('smoke', _c, rnd(9), -3, rnd(9), 1.8, 9, 34); }
  // An engine or a deck gone: she shudders, and what guarded it falls away burning
  lose(e, how, by = null) {
    super.lose(e, how, by); if (this.phase === 'falling') return; const C = this.C, k = e.fort.kind; if (k === 'engine') { this.bank += Math.sign(e.fort.at[0]) * -0.03; hear('bossGroan', this.pos, 0.7, 4000); }
    for (let i = 0; i < (k === 'engine' ? 7 : 4); i++) C._spawn('fire', _c.copy(e.pos).add(_a.set(rnd(10), rnd(6), rnd(12))), this.vel.x + rnd(20), -14 - Math.random() * 40, this.vel.z + rnd(20), 1.6 + Math.random() * 1.2, 7 * SCALE, 20 * SCALE);
  }
  unfold() { if (this.phase !== 'armoured') return; super.unfold(); hear('bossTear', this.pos, 1, 6000); for (const s of [1, -1]) for (let i = 0; i < 5; i++) this.pops.push({ t: 0.1 + i * 0.22 + Math.random() * 0.1, at: [s * sideAt(HEART[2]), rnd(24), HEART[2] + rnd(50)], half: 0, k: 1.2 + Math.random() }); }

  update(dt) {
    super.update(dt); if (this.phase !== 'none') this.shows(dt);
  }
  // Her skin, her propellers and the light in her, from how she stands. (The replay asks for the same: src/great-tape.js)
  shows(dt) {
    const S = this.look.skin.value, open = this.phase === 'open'; if (open) { this.torn2 = Math.min(1, this.torn2 + dt / 1.8); this.heat += (1 - this.heat) * Math.min(1, dt * 0.7); } else if (this.phase === 'armoured') this.heat = this.torn2 = 0;
    this.front = this.phase === 'falling' ? -HALF - 60 + (2 * HALF + 130) * this._run() : -1e6; if (this.phase === 'falling') { this.heat = Math.max(0, 1 - this._run() * 0.7); this.torn2 = 1; }
    const beat = 0.75 + 0.25 * Math.sin(this.age * (open ? 5.2 : 1.1)); S.x = this.front; S.y = this.heat * beat; S.z = ease(clamp(this.torn2)); S.w = this.up ? 0.55 + 0.45 * Math.sin(this.age * 0.7) : 0; this._spin(dt);
  }
  _run() { return clamp((this.fallT - 1.2) / 11.5); }          // (how far along her the fire has got: 0 to 1)
  _spin(dt) { let i = 0; for (const e of this.slots) if (e.fort.kind === 'engine') { const spin = e.alive ? 2.3 * (0.5 + 0.5 * this.speed / Math.max(this.top, 1)) : this.up ? 0.25 : 0.12; this.props[i] = (this.props[i] + spin * dt * (e.fort.at[0] < 0 ? -1 : 1)) % (Math.PI * 2); i++; } }

  // Her end: the fire goes along her, bow to stern, in twelve seconds; what is left sinks slowly, bow a little down, and lies on the water
  _falling(dt) {
    const C = this.C, t = this.fallT += dt, land = Math.max(0, C.ground?.(this.pos.x, this.pos.z) ?? 0), k = clamp((t - 2) / (FALLS - 2)), low = land + 30 * SCALE, was = this.pos.y; this.speed *= Math.exp(-dt * 0.11);
    this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed); this.pos.addScaledVector(this.vel, dt); const u = k * k * (1.9 - 0.9 * k); this.pos.y = this.fallY + (low - this.fallY) * u; this.vel.y = dt > 0 ? (this.pos.y - was) / dt : 0;
    this.pitch += (-0.13 * Math.sin(Math.PI * clamp(k * 1.05)) - this.pitch) * Math.min(1, dt * 0.35); this.bank += (this.rollTo * 0.10 * k - this.bank) * Math.min(1, dt * 0.3); this._place(); this.look.lights.value = 0; this.lit = 0;
    this.fires(dt); if (t >= this.nextBoom) { this.nextBoom = 1e9; this._air(); hear('bigBoom', this.pos, 1, 6000); for (let i = 0; i < 4; i++) C.explode(this.world([rnd(30), rnd(16), HEART[2] + rnd(50)], _c), (5 + Math.random() * 2) * 1.3); }
    if (t >= (this.bangT ?? 0)) { const run = this._run(); this.bangT = t + (run < 1 ? 0.75 - 0.35 * run : 1.6 + Math.random() * 1.4); const z = run < 1 ? clamp(this.front + 45, -300, 290) : -280 + Math.random() * 540; this.world([rnd(24), rnd(24), z], _c); if (_c.y > land + 10) C.explode(_c, run < 1 ? 2.2 + 1.6 * Math.random() : 1.2 + Math.random()); }
    this._burn(dt); if (t < FALLS) return;
    this._lies(land);
  }
  fires(dt) {
    const C = this.C, run = this._run(), k = clamp((this.fallT - 2) / (FALLS - 2)), front = -HALF - 60 + (2 * HALF + 130) * run;
    // fire all round the ring where the skin is going, and behind it on the bare ribs, less and less
    if (run > 0 && (this.popT -= dt) <= 0) {
      this.popT = 0.026; const z = run < 1 ? front + 40 + rnd(16) : -HALF + 40 + Math.random() * 540, a = Math.random() * Math.PI * 2, w = sideAt(clamp(z, -300, 300)), h = (topAt(clamp(z, -300, 300)) - footAt(clamp(z, -300, 300))) / 2; this.world([Math.cos(a) * w * 0.95, Math.sin(a) * h * 0.95, clamp(z, -306, 306)], _c);
      const life = 1.1 + Math.random() * 0.9, fade = run < 1 ? 1 : 1 - 0.6 * k; if (Math.random() < fade) C._spawn('fire', _c, this.vel.x * 0.6 + rnd(9), this.vel.y * 0.5 + 16 + Math.random() * 16, this.vel.z * 0.6 + rnd(9), life, 22 * SCALE, (74 + 40 * Math.random()) * SCALE); if (Math.random() < 0.42) C._spawn('smoke', _c, this.vel.x * 0.4 + rnd(8), 22 + Math.random() * 16, this.vel.z * 0.4 + rnd(8), 5.5, 24 * SCALE, 95 * SCALE);
    }
  }
  // she lies on the sea: it goes up along the whole of her
  _lies(land) {
    const C = this.C; this._air(); for (let i = 0; i < 5; i++) { this.world([rnd(40), 0, -240 + i * 120], _c); _c.y = 3; if (land <= 0) C._geyser(_c, 2.6 + Math.random()); } for (let i = 0; i < 22; i++) { this.world([rnd(60), 0, rnd(300)], _c); _c.y = land + 8; C._spawn('puff', _c, rnd(14), 40 + Math.random() * 50, rnd(14), 3.6 + Math.random() * 2, 24, 120 + Math.random() * 70); }
    this.front = 1e6; this.heat = 0; this.hulk = true; for (const z of [-190, 40, 200]) C.scars?.add?.(this.world([0, 0, z], _c), land, 60, 1, 900); this.look.skin.value.set(520, 0, 1, 0); this._over();
  }
  // (the heart is gone when she burns: the class' own glow of it, and of six jets, is left out here)
  draw(camera) {
    if (!this.busy && !this.hulk) { this.look.hide(); return; } this.out += ((this.lampsOut ? 1 : 0) - this.out) * 0.12; if (this.up) this.look.lights.value = this.lit = (1 - (this.dark || 0)) * (1 - this.out); else this.look.lights.value = 0;          // (her lamps burn by day and by night)
    this.near = camera.position.distanceTo(this.pos) < 8500; this.look.draw(this.halves, { near: this.near, aim: this.aim, dish: this.dish, props: this.props, bones: this.phase === 'open' || this.phase === 'falling' || this.hulk });
  }
  glow(S, cam, now) {
    if (!this.busy) return; this.aloft?.(S, cam, now); const d = this.pos.distanceTo(cam);
    for (let i = this.burning.length - 1, n = 0; i >= 0 && n < 6 && this.up; i--) { const b = this.burning[i], W = this.C.ribbons.wind, t = this.age - b.since, hot = t < 14 ? 1 : 0.6; n++; this.C.scars.place(S, this.world(b.at, _a), 3.4 * SCALE, 0, hot, (b.at[0] * 0.013 + b.at[2] * 0.007 + 9) % 1, t, 1e6, 15 * SCALE, 60, 11 * SCALE, (hot === 1 ? 74 : 56) * SCALE, W.x - this.vel.x * 0.7, W.z - this.vel.z * 0.7, -1e4, cam, now, 0.65 * this.top); }
    if (this.up) for (const e of this.slots) if (e.fort.kind === 'engine') { this.world(e.fort.nozzle, _a); if (e.alive) S.add(_a, Math.max(4.5 * SCALE, d * 0.0012), 1.4, 3.2, 4.4, 0, 0, 0); else S.add(_a, (13 + 2 * Math.sin(now * 23 + e.fortI * 2)) * SCALE, 9, 2.4, 0.3, 0.35, Math.floor(now * 15) + e.fortI, 1, 0.16); }
    if (this.phase === 'open' || (this.phase === 'falling' && this.fallT < 4)) { const k = 0.75 + 0.25 * Math.sin(now * 5.2); for (const s of [1, -1]) { this.world([s * 40, HEART[1], HEART[2]], _a); S.add(_a, Math.max(46 * k * SCALE, d * 0.004), 5.5 * k, 1.9 * k, 0.4 * k, 0, 0, 0); } }
    if (this.up && this.lit > 0.3) { this._rows(S, cam, now, d); this._wanted(S, cam, now, d); this.world(BRIDGE, _a); S.add(_a, Math.max(10, d * 0.0016), 3.4 * this.lit, 2.0 * this.lit, 0.8 * this.lit, 0, 0, 0); if ((now * 0.55) % 1 < 0.1) for (const k of ['left', 'right', 'tail']) { S.add(this.world(LAMPS[k], _a), Math.max(3, d * 0.0018), 13, 2.2, 1.4, 0, 0, 0); } }
  }
}
void RIBS; void DEG;
