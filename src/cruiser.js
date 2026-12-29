// The Ironwake in the fight: a heavy cruiser at sea, taken apart as the Nightwharf is (src/fortress.js has the guns, the
// parts, the locks and what touches it; this file is what a ship of the sea does otherwise). Three turrets, two
// launchers, a radar and an engine room; with five points' worth of them gone the hatch over its magazine blows open,
// and when that is hit it lists, settles and goes under.
//
// News: 'cruiser' (it is there), 'cruiser:part', 'cruiser:phase', 'cruiser:arrive', 'cruiser:down', each with what the
// fortress' news of the same name brings. docs/MODELS-ENEMY.md says how a mission uses it.
import * as THREE from 'three';
import { game } from './game.js';
import { Fortress, FORT } from './fortress.js';
import { Searchlights } from './searchlight.js';
import { CRUISER, PARTS, CORE, LAMPS, SEARCH, solid } from './cruiser-shape.js';
import { CruiserMeshes } from './cruiser-look.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
export const CRUISER_PARTS = PARTS.length, WAVE = 13;          // free flight sends it as this wave, and every thirteenth after
export const SCALE = 1.6;          // how many times its shape's metres it is in the world (round 33: 480 m from stem to stern)
const GUARD = ['turret', 'launcher', 'radar'];
const NEAR = 2600 * SCALE, SINKS = 24, CRUISE = 15, TURN = 0.9 * DEG;    // nearer than this to the camera it is drawn in full (m); seconds it takes to go under; its speed (m/s); how fast it turns (radians a second)
const hear = (name, pos, gain = 1, ref = 2200) => { try { game.sound?.play?.(name, { pos, gain, ref }); } catch (e) { /* a missing effect is only silence */ } };

// Its parts' numbers: the Nightwharf's, changed where a warship at sea is different (heavier turrets, thicker flak, and
// launchers that see further over the water)
const part = (k, id, o) => ({ ...FORT[k], id: 'cruiser-' + id, ...o });
export const KINDS = {
  turret: part('turret', 'turret', { armour: 170, score: 220, radius: 16, blast: 2.4, gunRange: 1950, gunEvery: 0.17, flakRange: 4200, flakEvery: 2.9 }),
  launcher: part('launcher', 'launcher', { armour: 150, radius: 16, mslMin: 1600, mslRange: 6500, mslEvery: 16 }),
  radar: part('radar', 'radar', { armour: 90, radius: 14 }),
  engine: part('engine', 'engine', { name: 'Engine room', many: 'engine rooms', armour: 260, score: 350, radius: 20, blast: 3.4, worth: 2 }),
  core: part('core', 'magazine', { name: 'Magazine', many: 'magazines', tag: 'MAGAZINE', armour: 420, score: 1200, radius: 18, blast: 5 }),
};
export const CRUISER_LINES = {
  crArrive: ['awacs', 'Big ship on the water. That\'s the Ironwake, and she\'s seen you.'],
  crHow: ['awacs', 'Come at her from behind. Only one turret can aim back there.'],
  crRadar: ['awacs', 'Her radar\'s gone. Her gunners are just guessing now.'],
  crEngine: ['awacs', 'Engine room hit. She\'s losing way.'],
  crOpen: ['awacs', 'Her magazine\'s open, between the tower and the funnels. Put one right in it.'],
  crFall: ['awacs', 'She\'s going over. Stay clear of her.'],
  crDown: ['awacs', 'The Ironwake\'s gone. Nothing left but foam.'],
  crCapt1: ['enemy', 'All guns, one target. Make the sea boil under it.'],
  crCapt3: ['enemy', 'Abandon ship. Everyone. Now.'],
  crWing2: ['wing', 'Three hundred meters of ship. Gone.'],
};
const LINES = Object.fromEntries(Object.entries(CRUISER_LINES).map(([k, v]) => ['fw' + k.slice(2), v]));          // (the fortress' code asks for its own lines by its own keys)

export const IRONWAKE = {
  // (stage: a lesser great one of src/boss.js: no card and no film, but its name, the wide bar, a groan)
  scale: SCALE, stage: { lesser: true, name: CRUISER, music: 'boss', half: [31, 45, 240], tint: [1, 1.05, 1.1], steps: [{ kinds: GUARD, need: 4 }, { kinds: ['engine'], need: 1 }, { heart: true }] },
  rows: [[[-13, 12, -120], [-13, 12, 120], 8, [6, 5, 3.4]], [[13, 12, -120], [13, 12, 120], 8, [6, 5, 3.4]]],
  name: CRUISER, news: 'cruiser', parts: PARTS, core: CORE, kinds: KINDS, lines: LINES, solid, opens: 5, guns: { easy: 1, normal: 2, hard: 3 }, pay: 700, reach: 175 * SCALE, muzzle: [27 * SCALE, 3.3 * SCALE],
  say: { found: `${CRUISER}: take her apart`, open: 'Her magazine is open: hit it from above', falls: `${CRUISER} is going down`, down: `${CRUISER} is sunk`, bare: 'MAGAZINE OPEN' },
  make: (far, many) => new CruiserMeshes(far, many, SCALE),
};

const _a = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _one = new THREE.Vector3(1, 1, 1), _low = new THREE.Vector3();

export class Cruiser extends Fortress {
  constructor(combat, far, many, slots, S = IRONWAKE) { super(combat, far, many, slots, S); this.sway = 0; if (S === IRONWAKE) { this.lamps = new Searchlights(combat, SEARCH.length, 0.6); this.lampAt = SEARCH.map(() => new THREE.Vector3()); } }          // (S: the submarine is one of these too)
  _say(key, wait, pri) { const said = 'cr' + key.slice(2), l = this.S.lines[key]; if (!l || this.silent || (l[0] === 'wing' && !(this.C.friendsUp > 0))) return; try { game.sound?.say?.(said, { who: l[0], text: l[1], pri: pri ?? 5, wait: wait ?? 0.5, ttl: 7, every: 60 }); } catch (e) { /* only words */ } }
  *ahead() { yield* this.look.ahead(); }

  // Send it in. o: x, z; heading (degrees); route: [{ x, z }, ...] sailed in turn (loop: false: once, then 'cruiser:arrive');
  // speed (m/s, 15); calm; opens; radio: false. By itself it is put on open water ahead of the jet.
  send(o = {}) {
    this.look.build(); this.lamps?.begin();
    const P = this.C.player, spot = o.x != null ? o : this._water();
    super.send({ speed: CRUISE, ...o, x: spot.x, z: spot.z, heading: o.heading ?? spot.heading, y: 0 });
    this.pos.y = 0; this.height = 0; this.list = 0; this.helm = null; this.leans = null; this.route.forEach(p => { p.y = 0; });
    this._place(); for (const e of this.slots) this._ride(e);
    this.dist = this.pos.distanceTo(P.pos);
    return this;
  }
  // Open water with room to turn, as near to straight ahead at seven kilometres as there is any
  _water() {
    const C = this.C, P = C.player, h0 = Math.atan2(-P.fwd.x, -P.fwd.z);
    for (const d of [7000, 9000, 5500, 12000]) for (let k = 0; k < 13; k++) {
      const h = h0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 27 * DEG, x = P.pos.x - Math.sin(h) * d, z = P.pos.z - Math.cos(h) * d;
      if (this._open(x, z, 1700)) return { x, z, heading: (h + Math.PI / 2 + 0.35) / DEG };          // (its side to be seen)
    }
    return { x: P.pos.x - Math.sin(h0) * 7000, z: P.pos.z - Math.cos(h0) * 7000, heading: h0 / DEG + 110 };
  }
  _open(x, z, r) { const G = this.C.ground; if (!G) return true; if (G(x, z) > 0) return false; for (let a = 0; a < 6.28; a += 0.52) if (G(x + Math.cos(a) * r, z + Math.sin(a) * r) > 0 || G(x + Math.cos(a) * r / 2, z + Math.sin(a) * r / 2) > 0) return false; return true; }

  // In free flight its shapes are built in the lull after the wave before its own, a step at a time, not as it arrives
  update(dt) {
    if (this.busy) { super.update(dt); this._search(dt); return; }
    if (this.look.built || !this.C.enabled || (this.C.wave + 1) % WAVE || (this.stepT = (this.stepT ?? 0) - dt) > 0) return;
    this.stepT = 0.5; (this.job ??= this.look.ahead()).next();
  }
  // Its two searchlights, after dark: they sweep out to each side, and stay on a jet they come across
  _search(dt) {
    const S = this.lamps; S.burning = this.up && this.hot && this.count('engine') > 0 && S.dark();          // (no engine room, no light)
    if (S.burning && this.dist < 6000) for (let i = 0; i < SEARCH.length; i++) S.step(i, this.world(SEARCH[i], this.lampAt[i], 0), this.heading + (i ? -1 : 1) * (Math.PI / 2 + 0.9 * Math.sin(this.age * 0.33 + i * 2)), 0.14 + 0.12 * Math.sin(this.age * 0.27 + i), dt); else for (const l of S.lamps) l.on = l.near = false;
    S.end(dt);
  }
  stops(t) { if (this.lamps?.burning) for (let i = 0; i < SEARCH.length; i++) if (this.lamps.struck(i, this.lampAt[i], t)) return true; return super.stops(t); }
  due(wave) { return wave % WAVE === 0 || (wave === 1 && game.params?.get?.('cruiser') === '1'); }

  _fly(dt) {
    const C = this.C, G = C.ground, runs = this.count('engine') > 0;
    this.speed += ((runs ? this.top : this.top * 0.16) - this.speed) * Math.min(1, dt * 0.12);
    let turn = 0; const p = this.route[this.leg];
    if (p) {
      const dx = p.x - this.pos.x, dz = p.z - this.pos.z;
      turn = clamp(wrapPi(Math.atan2(-dx, -dz) - this.heading) * 2, -1, 1);
      if (dx * dx + dz * dz < 250 * 250) { if (this.leg + 1 < this.route.length) this.leg++; else if (this.loop) this.leg = 0; else { this.route.length = 0; if (!this.arrived) { this.arrived = true; C.emit('cruiser:arrive', this); } } }
    } else if (!this.arrived) turn = 0.35;
    // (never aground: with land ahead it puts its helm hard over, to whichever side is open)
    if (G) for (const s of [350, 800, 1300]) if (G(this.pos.x + this.fwd.x * s, this.pos.z + this.fwd.z * s) > 0) { const q = 0.7, l = G(this.pos.x - Math.sin(this.heading + q) * s, this.pos.z - Math.cos(this.heading + q) * s); turn = this.helm ??= l > 0 ? -1 : 1; break; } else if (s === 1300) this.helm = null;
    const rate = turn * TURN * clamp(this.speed / 8, 0.1, 1);
    this.heading = wrapPi(this.heading + rate * dt);
    // hurt, it leans to one side and settles by the head: a little for every wound
    this.list += ((this.burning.length * 0.55 * DEG) * (this.leans ??= Math.random() < 0.5 ? -1 : 1) - this.list) * Math.min(1, dt * 0.2);
    this.bank = this.list - rate / TURN * 1.6 * DEG + Math.sin(this.age * 0.52) * 0.7 * DEG; this.pitch = Math.sin(this.age * 0.37) * 0.3 * DEG;
    this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed);
    this.pos.addScaledVector(this.vel, dt); this.pos.y = (Math.sin(this.age * 0.41) * 0.35 - this.burning.length * 0.12) * this.scale;
  }
  _place() {
    this.quat.setFromEuler(_e.set(this.pitch, this.heading, this.bank)); this.fwd.set(-Math.sin(this.heading), 0, -Math.cos(this.heading));
    this.body.compose(this.pos, this.quat, this.size); this.inv.copy(this.body).invert(); this.halves[0].copy(this.body); this.halves[1].copy(this.body);
  }
  // Going under: it rolls to the side it leaned to, its bow goes down and its stern stands out of the water, then slides after it
  _falling(dt) {
    const C = this.C, t = this.fallT += dt, k = clamp(t / SINKS, 0, 1), side = this.leans ?? 1;
    this.speed *= Math.exp(-dt * 0.22);
    this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed); this.pos.addScaledVector(this.vel, dt);
    this.bank = this.list + side * (0.3 * Math.min(1, t / 8) + 0.7 * k * k); this.pitch = -0.34 * k * k * (1 + k * 0.6); this.pos.y = (-3 * Math.min(1, t / 6) - 112 * Math.pow(k, 4)) * this.scale;
    this._place();
    this.look.lights.value = Math.max(0, (Math.random() < 0.7 ? 1 : 0.1) * (1 - t / 7)) * (this.lit ?? 1);
    // (first the fire runs along her from both ends to the magazine, a blast at a time, quicker and quicker; then the magazine; after that whatever is left, here and there, less and less)
    if ((this.popT -= dt) <= 0 && k < 0.85) {
      const run = Math.min(1, t / 4), end = this.popN = -(this.popN || 1), z = t < 4 ? PARTS[CORE].at[2] + end * (1 - run) * 92 + rnd(6) : -100 + Math.random() * 210;
      this.popT = t < 4 ? 0.62 - 0.36 * run : 0.55 + Math.random() * 0.6 + k * 1.2; this.world([rnd(9), 14 + Math.random() * 10, z], _c); if (_c.y > 1) C.explode(_c, t < 4 ? 1.1 + 0.7 * run : 1 + Math.random() * 1.2 * (1 - k));
    }
    if (t >= this.nextBoom) { this.nextBoom = 1e9; this._air(); hear('bigBoom', this.pos); for (let i = 0; i < 3; i++) C.explode(this.world([rnd(8), 18 + rnd(6), PARTS[CORE].at[2] + rnd(14)], _c), 3.2); for (const s of [-1, 1]) { this.world([s * 26, 0, PARTS[CORE].at[2] + rnd(10)], _c); _c.y = 3; C._geyser(_c, 1.5); } }          // (and the sea goes up on both sides of her)
    this._boil(dt, k);
    this._burn(dt);
    for (const b of this.burning) if (this.world(b.at, _low, 0).y < 1) { this.burning.splice(this.burning.indexOf(b), 1); break; }          // (what is under water is out)
    if (t < SINKS) return;
    this._air();
    for (let i = 0; i < 18; i++) { this.world([rnd(24), 0, rnd(110)], _c); _c.y = 6; C._spawn('puff', _c, rnd(9), 24 + Math.random() * 34, rnd(9), 2.8 + Math.random() * 2, 12, 46 + Math.random() * 40); }
    this._over(); this.leans = null; this.list = 0;
  }
  // the sea boils where the hull goes in
  _boil(dt, k) { if ((this.boilT = (this.boilT ?? 0) - dt) <= 0) { this.boilT = 0.12; this.world([rnd(18), 4, rnd(140)], _c); _c.y = 3; this.C._spawn('puff', _c, rnd(5), 7 + 9 * k, rnd(5), 1.8 + Math.random(), 8 * this.scale, (26 + 14 * k) * this.scale); } }
  draw(camera) {
    if (!this.busy) { this.look.hide(); return; }
    if (this.up) this.look.lights.value = this.lit = (this.C.lights ?? true) ? 1 : 0.2;
    this.near = camera.position.distanceTo(this.pos) < NEAR;
    this.look.draw(this.halves, { near: this.near, aim: this.aim, dish: this.dish, open: this.open });
    this.look.search(this.lampAt, this.lamps.lamps, this.lamps.burning && this.dist < 6000);
    this.look.foam(this.pos.x, this.pos.z, this.heading, this.phase === 'falling' && this.fallT > 9 ? 0 : this.speed);
  }
  glow(S, cam, now) {
    if (!this.busy) return;
    const up = this.up, d = this.pos.distanceTo(cam);
    // (its funnels' heat and haze: a little smoke while the engine room lives)
    if (up && d < 9000 && this.count('engine') && (now - (this.sootT ?? -1) > 0.35 || now < this.sootT)) { this.sootT = now; this.world([rnd(7), 48, 34], _a, 0); this.C._spawn('smoke', _a, this.vel.x * 0.4 + rnd(2), 7, this.vel.z * 0.4 + rnd(2), 3.4, 6, 30); }
    if (this.phase === 'open') { const c = PARTS[CORE], k = 0.75 + 0.25 * Math.sin(now * 6); this.world([0, c.at[1] + 1, c.at[2]], _a, 0); S.add(_a, Math.max((8 * k + 3) * this.scale, d * 0.003), 12 * k, 4.4 * k, 1.2 * k, 0, 0, 0); }
    if (!up) { this.world([0, 18, PARTS[CORE].at[2]], _a, 0); if (_a.y > 0) S.add(_a, 13 + 2 * Math.sin(now * 19), 11, 3, 0.4, 0.4, Math.floor(now * 13), 1, 0.16); return; }
    if (this.lamps.burning && d < 6000) for (let i = 0; i < SEARCH.length; i++) { const L = this.lamps.lamps[i]; if (L.out) continue; _c.subVectors(cam, this.lampAt[i]); const face = clamp((-Math.sin(L.h) * _c.x - Math.cos(L.h) * _c.z) / Math.max(d, 1), 0, 1) ** 6; S.add(this.lampAt[i], 1.8 + 4 * face, 2.6 + 8 * face, 2.4 + 7.4 * face, 2 + 6 * face, 0, 0, 0); }
    if (this.lit > 0.5 && d < 14000) {
      this._rows(S, cam, now, d); const z = Math.max(1, d * 0.0011);
      S.add(this.world(LAMPS.right, _a, 0), z, 0.6, 7, 1.6, 0, 0, 0); S.add(this.world(LAMPS.left, _a, 0), z, 8, 0.7, 0.5, 0, 0, 0); S.add(this.world(LAMPS.top, _a, 0), z * 1.4, 9, 8.4, 7, 0, 0, 0); S.add(this.world(LAMPS.tail, _a, 0), z, 7, 6.6, 5.6, 0, 0, 0);
    }
  }
}
