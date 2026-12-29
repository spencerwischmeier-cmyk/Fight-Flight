// The Nightwharf in the fight: a warship of the air that takes minutes to bring down. It flies its route, its turrets
// and launchers shoot from where they stand, and it is taken apart piece by piece: seventeen parts, each with armour of
// its own, which sit in combat.enemies as ground sites do (e.site and e.ship are true, e.fort is the part), so boxes,
// locks, the gun and missiles find them with no code of their own. When enough of it is gone its core opens; when the
// core goes its back breaks and it falls. Its shape is src/fortress-shape.js, its drawing src/fortress-look.js.
//
// combat.js owns one (`combat.fortress`) and calls: update, stops, draw, glow, lose, shift, clear, due and arrive.
// News it sends: 'fortress' (it is there), 'fortress:part', 'fortress:phase', 'fortress:arrive', 'fortress:down'
// (docs/MODELS-ENEMY.md says what comes with each).
import * as THREE from 'three';
import { game, on } from './game.js';
import { SCALE, NAME, PARTS, CORE, BREAK, HANGAR, LAMPS, PIPE, solid } from './fortress-shape.js';
import { FortressMeshes } from './fortress-look.js';
import { lamplit } from './searchlight.js';
import { layFlak } from './gunfire.js';
import { noteGreat } from './foe-marks.js';
import './boss.js';          // (the stage: it puts itself on `game.boss`)

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k;
const lens = () => Math.min(1, (game.camera?.fov ?? 55) / 55);          // (through a long lens a far lamp need not be drawn large to be seen)
const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
export const FORT_PARTS = PARTS.length;
export const EVERY = 10;               // free flight sends it as every tenth wave
const NEAR = 2600;                     // nearer than this to the camera it is drawn in full (m, times its scale)
const FALL = 20;                       // seconds from the core going to the sea
const TURN = 2.4 * DEG;                // how fast it can turn with every engine running (radians a second)
const OPENS = 11;                      // how much of it must be gone before the core opens (each part's `worth`; 22 in all)

// What each kind of part is to the fight: the same fields a ground site has in weapon-data.js. radius is how near its
// middle a round must pass; worth, how much its loss does toward opening the core.
const none = { gunRange: 0, gunEvery: 0, gunHit: 0, gunSpeed: 0, gunSpread: 0, flakRange: 0, flakEvery: 0, flakHit: 0, flakNear: 0, mslMin: 0, mslRange: 0, mslEvery: 0, spoof: 0, flareAt: 0, evade: false, site: true, ship: true, size: 1.2, aim: 0, burn: 12 };
export const FORT = {
  turret: { ...none, id: 'fort-turret', name: 'Turret', many: 'turrets', tag: 'TURRET', armour: 150, score: 200, radius: 9, blast: 1.6, worth: 1,
    gunRange: 1900, gunEvery: 0.15, gunHit: 3, gunSpeed: 880, gunSpread: 0.036, flakRange: 3600, flakEvery: 3.4, flakHit: 8, flakNear: 55 },
  launcher: { ...none, id: 'fort-launcher', name: 'Launcher', many: 'launchers', tag: 'LAUNCHER', armour: 180, score: 250, radius: 11, blast: 2.2, worth: 1, mslMin: 1500, mslRange: 6000, mslEvery: 15 },
  radar: { ...none, id: 'fort-radar', name: 'Radar', many: 'radars', tag: 'RADAR', armour: 120, score: 250, radius: 9, blast: 1.3, worth: 1 },
  engine: { ...none, id: 'fort-engine', name: 'Engine', many: 'engines', tag: 'ENGINE', armour: 245, score: 300, radius: 11, blast: 2.4, worth: 2 },
  core: { ...none, id: 'fort-core', name: 'Core', many: 'cores', tag: 'CORE', armour: 760, score: 1500, radius: 13, blast: 4, worth: 0 },
};
const RADAR_LOST = 1.5;                // with its radar gone the launchers take this much longer, and the guns are this much wilder
const GUNS = { easy: 2, normal: 3, hard: 4 };          // turrets that may fire their guns at the jet at one time
const PAY = 900;                       // credits for the whole ship

// Its sounds, by name, from where it is: nothing happens if the game has no such sound, or no sound at all.
const hear = (name, pos, gain = 1, ref = 2200) => { try { game.sound?.play?.(name, { pos, gain, ref }); } catch (e) { /* a missing effect is only silence */ } };
const mood = name => { try { game.sound?.setMood?.(name); } catch (e) { /* as above */ } };

// What is said about it, and by it: Sundial, the ship's captain (an enemy voice) and the wingman, if one is up. Shown as
// words until each is recorded under its key. A mission with words of its own sends the ship in with radio: false.
export const FORTRESS_LINES = {
  fwArrive: ['awacs', 'Ember One, that is not an aircraft. That is a ship. Nightwharf, dead ahead.'],
  fwHow: ['awacs', 'It is armoured from end to end. Take it apart: guns, launchers, engines.'],
  fwUnder: ['awacs', 'The deck guns cannot reach under its wings. Use that.'],
  fwRadar: ['awacs', 'Its radar is gone. Those gunners are half blind.'],
  fwEngine: ['awacs', 'Engine out. It is slowing down.'],
  fwHalf: ['awacs', 'It is burning in five places. Keep at it.'],
  fwOpen: ['awacs', 'The deck is open. That glow is its core. Hit it from above.'],
  fwFall: ['awacs', 'Its back is breaking. Get clear, Ember One.'],
  fwDown: ['awacs', 'Nightwharf is down. I never thought I would say that.'],
  fwCapt1: ['enemy', 'One fighter? Burn it out of my sky.'],
  fwCapt2: ['enemy', 'Engine room, answer me. Engine room!'],
  fwCapt3: ['enemy', 'All hands. Brace.'],
  fwWing: ['wing', 'Nothing that big should fly.'],
  fwWing2: ['wing', 'We did that. We actually did that.'],
};

// What makes this ship itself. The rest of this file is how any great ship of parts fights: the cruiser (src/cruiser.js)
// gives a list of its own. news: what its news is called; reach: nothing of it lies further than this from its middle (m)
// scale: how many times its shape's own metres it is in the world (round 34: 3.4, 730 m from tip to tip; every length in its shape file, and everything the shape is asked, stays in the shape's metres);
// stage: which boss it is to src/boss.js. grown: its parts' numbers for a ship so much larger (radius, blast, reach); the cruiser and the others take FORT as it is.
export { SCALE };
const grown = (K, k) => Object.fromEntries(Object.entries(K).map(([n, q]) => [n, { ...q, radius: q.radius * k * 0.9, blast: q.blast * 1.45, gunRange: q.gunRange * 1.3, flakRange: q.flakRange * 1.35, flakNear: q.flakNear * 1.15, mslRange: q.mslRange * 1.2, mslMin: q.mslMin * 1.15 }]));
export const BIG = grown(FORT, SCALE);
export const NIGHTWHARF = { name: NAME, news: 'fortress', scale: SCALE, stage: 'nightwharf', parts: PARTS, core: CORE, kinds: BIG, lines: FORTRESS_LINES, solid, opens: OPENS, guns: GUNS, pay: PAY, reach: 140 * SCALE, muzzle: [13 * SCALE, 1.25 * SCALE],
  say: { found: `${NAME}: take it apart`, open: 'The core is open: hit it from above', falls: `${NAME} is breaking up`, down: `${NAME} is down`, bare: 'CORE OPEN' }, make: (far, many) => new FortressMeshes(far, many),
  // rows: lamps along its edges [from, to, how many, colour, which half]; beams: searchlights, where each stands
  rows: [[[-106, -1.2, 14], [-30, 2.4, -22], 9, [9, 4.2, 1.3]], [[106, -1.2, 14], [30, 2.4, -22], 9, [9, 4.2, 1.3]], [[-15, 4.5, -74], [-15, 4.2, 22], 6, [5, 6.6, 8]], [[15, 4.5, -74], [15, 4.2, 22], 6, [5, 6.6, 8]], [[-34, 32, 76], [34, 32, 76], 5, [12, 2.4, 1.2], 1]],
  beams: [[0, -17, -46], [0, -17, 24], [-55, -3, -4], [55, -3, -4]] };

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _l = new THREE.Vector3();
const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _row = [0, 0, 0], RED_ALERT = [11, 1.5, 0.7];

const _w = new THREE.Vector3(), _w2 = new THREE.Vector3(), _wm = new THREE.Matrix4();
export class Fortress {
  // slots: the entries of combat.enemies that are this ship's parts, in the order of PARTS. many: combat's maker of instanced meshes
  constructor(combat, far, many, slots, S = NIGHTWHARF) {
    this.C = combat; this.slots = slots; this.S = S; this.scale = S.scale ?? 1; this.size = new THREE.Vector3().setScalar(this.scale); this.pipe = new THREE.Vector3().setScalar(PIPE * this.scale);
    this.look = S.make(far, many, combat);
    this.phase = 'none';                 // 'none', 'armoured', 'open' (the core can be hit), 'falling'
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.quat = new THREE.Quaternion(); this.fwd = new THREE.Vector3(0, 0, -1);
    this.body = new THREE.Matrix4(); this.inv = new THREE.Matrix4(); this.halves = [new THREE.Matrix4(), new THREE.Matrix4()];
    this.last = new THREE.Vector3(1e6, 0, 0);
    this.aim = S.parts.filter(p => p.kind === 'turret').map(() => [0, 0.3]);
    this.burning = [];                   // parts shot away, burning where they stood: { at, half, since }
    this.dist = Infinity;                // how far it is from the player (m), for its engines' sound; Infinity when there is none
    this.mark = null;                    // the one part of it the round map shows (with the chosen one)
    this.route = []; this.leg = 0; this.laid = 0; this.waves = false;
    slots.forEach((e, i) => { e.fort = S.parts[i]; e.own = this; e.fortI = i; e.box = 2600 * this.scale; e.plain = true; });          // (box: past this only the chosen part is boxed; plain: only the chosen part is named)
  }
  get meshes() { return this.look.all; }
  _say(key, wait = 0.5, pri = 5) {
    const line = this.S.lines[key];
    if (!line || this.silent || (line[0] === 'wing' && !(this.C.friendsUp > 0))) return;
    try { game.sound?.say?.(key, { who: line[0], text: line[1], pri, wait, ttl: 7, every: 60 }); } catch (e) { /* only words */ }
  }
  get up() { return this.phase === 'armoured' || this.phase === 'open'; }          // still flying
  get busy() { return this.phase !== 'none'; }                                      // flying or falling
  get parts() { return this.up ? this.slots.filter(e => e.alive) : []; }
  count(kind) { let n = 0; for (const e of this.slots) if (e.alive && e.fort.kind === kind) n++; return n; }
  // How much of it is left, 1 to 0: the armour of everything on it, the core counted from the start.
  get health() {
    if (!this.up) return 0;
    let have = 0, all = 0;
    for (const e of this.slots) { all += e.maxHp; have += e.fortI === this.S.core && this.phase === 'armoured' ? e.maxHp : e.alive ? Math.max(0, e.hp) : 0; }
    return all ? have / all : 0;
  }

  // Send it in. o: x, z (world metres) and y (height above the sea, 2,400 unless said); heading (degrees, 0 flies toward
  // -z, 90 toward -x, as a ship's); route: [{ x, z, y }, ...] flown in turn and round again (loop: false: once, then
  // 'fortress:arrive' and on straight ahead), a wide circle with no route; speed (m/s, 90); calm: true keeps its
  // guns quiet until it is hit or the jet is inside 4 km; drones: true lets it launch pairs of them from its hangar.
  send(o = {}) {
    const C = this.C, P = C.player;
    this.clear();
    _a.set(P.fwd.x, 0, P.fwd.z); if (_a.lengthSq() < 1e-6) _a.set(0, 0, -1); _a.normalize();
    this.pos.set(o.x ?? P.pos.x + _a.x * 8000, o.y ?? clamp(P.pos.y + 200, 1800, 3000), o.z ?? P.pos.z + _a.z * 8000);
    if (C.ground) this.pos.y = Math.max(this.pos.y, C.ground(this.pos.x, this.pos.z) + 500);
    this.heading = o.heading != null ? o.heading * DEG : Math.atan2(-_a.x, -_a.z) + 125 * DEG;          // (by itself it comes slantwise across the jet's bows, its side to be seen)
    this.route = (o.route ?? []).filter(p => Number.isFinite(p?.x) && Number.isFinite(p?.z)).map(p => new THREE.Vector3(p.x, p.y ?? this.pos.y, p.z));
    this.opens = o.opens ?? this.S.opens; this.dive = o.dive ?? 9;          // (a mission may keep the core shut until it calls unfold(), and say how fast the ship may sink)
    this.leg = 0; this.loop = o.loop !== false; this.arrived = false; this.height = this.pos.y; this.top = o.speed ?? 90; this.speed = this.top; this.bank = 0; this.pitch = 0;
    this.silent = o.radio === false; this.said = 0;
    this.hot = !o.calm; this.drones = !!o.drones; this.droneT = 25; this.flakT = 2; this.crewT = 0; this.open = 0; this.dish = 0; this.age = 0; this.smokeT = 0; this.pops = [];
    this.phase = 'armoured'; this.last.set(1e6, 0, 0); this.hurtT = 0; this.hush = 0; this.lampsOut = false; this.out = 0; this.boomAt = undefined;
    this.look.life.value.fill(1); this.burning.length = 0; this.wounds = 0; for (const w of this.look.life.wounds?.value ?? []) w.set(0, 0, 0, 0);
    this._place();
    for (const e of this.slots) {
      const k = this.S.kinds[e.fort.kind];
      Object.assign(e, { alive: e.fortI !== this.S.core, kind: k.id, k, size: k.size, score: k.score, sink: 0, wreck: false, fall: 0, pops: 0, bank: 0, speed: this.speed, base: 0, heading: this.heading,
        timer: rnd(1.5), gunT: 0, cooldown: 7 + Math.random() * 8, smokeT: 0, flared: 0, lead: null, hasGoal: false, holdCourse: false, spLock: 0, spCan: false, spT: 0, spHid: false, on: false, hot: true, see: false, seeT: Math.random() * 0.3, laid: false, tiltX: 0, tiltZ: 0, aimH: 0, aimV: 0, state: 'fort', hitT: 0, arrived: false });
      e.hp = e.maxHp = Math.round(k.armour * C.level.armour);
      this._ride(e);
    }
    this.dist = this.pos.distanceTo(P.pos); this.groanT = 20; mood('boss');
    C.emit(this.S.news, this); C.emit(`${this.S.news}:phase`, { phase: 'armoured', fortress: this });
    this._say('fwArrive', 1.5, 6); this._say('fwCapt1', 7); this._say('fwWing', 10);
    return this;
  }
  clear() {
    if (this.busy) mood(null);          // (gone: its music with it)
    this.dist = Infinity;
    this.hulk = false; this.phase = 'none'; this.waves = false; this.burning.length = 0; this.dark = 0; this.aloft = null;          // (nor is the next one struck by the last one's lightning)
    for (const e of this.slots) { e.alive = false; e.hp = 0; e.sink = 0; e.on = false; e.spLock = 0; if (this.C.target === e) { this.C.target = null; this.C.lock = 0; this.C.locked = false; } }
  }
  shift(v) { if (this.hulk) for (const h of this.halves) { h.elements[12] += v.x; h.elements[13] += v.y; h.elements[14] += v.z; } if (!this.busy) return; this.pos.add(v); for (const p of this.route) p.add(v); this._place(); for (const e of this.slots) if (e.alive) this._ride(e); }

  // ---------------------------------------------------------------- free flight
  // Is this wave its own? Every tenth; and ?fortress=1 sends it first.
  due(wave) { return wave % EVERY === 0 || (wave === 1 && game.params?.get?.('fortress') === '1'); }
  arrive() { this.send(); this.waves = true; if (this.S.stage === 'nightwharf') game.boss?.raise?.({ id: 'nightwharf', F: this, film: true }); this.C.toast(this.S.say.found, 'bad'); game.progress?.wave?.(); }          // (not the news 'wave': that brings the radio's "bandits inbound")

  // ---------------------------------------------------------------- where it is
  // Its place this frame, and each half's: one ship until its back breaks.
  _place() {
    this.quat.setFromEuler(_e.set(this.pitch, this.heading, this.bank));
    this.fwd.set(0, 0, -1).applyQuaternion(this.quat);
    this.body.compose(this.pos, this.quat, this.size); this.inv.copy(this.body).invert();
    if (this.phase !== 'falling') { this.halves[0].copy(this.body); this.halves[1].copy(this.body); return; }
    // the two halves hinge at the break, sag for four seconds, then part: the bow goes down nose first, rolling slowly
    // toward the side with fewer engines left; the stern hangs back, stands on its tail and turns over
    const t = this.fallT, sag = Math.min(1, t / 4) ** 2 * 0.16, loose = Math.max(0, t - 4), u = Math.min(1, loose / 14);
    for (let h = 0; h < 2; h++) {
      const s = h ? 1 : -1, pitch = s * sag + s * u * u * (h ? 1.05 : 0.85), roll = (h ? -0.9 : 0.75) * this.rollTo * u * u;
      _q.setFromEuler(_e.set(pitch, (h ? -0.25 : 0.12) * u, roll));
      _c.set(0, h ? -8 * u : 0, BREAK + (h ? loose * 9 : -loose * 2));
      _m.compose(_c, _q, _one).multiply(_n.makeTranslation(0, 0, -BREAK));
      this.halves[h].copy(this.body).multiply(_m);
    }
  }
  // a part's place in the world (its own middle, or any point of the ship's), on the half that carries it
  // A missile or a rocket has struck part `e` of it (`at`: where in the world it went off): the mark is burnt into the plating there and stays. The last six are kept; a second blow
  // close to an old one makes that one wider.
  wound(e, at, how) {
    const W = this.look.life.wounds?.value; if (!W || !e.fort?.at) return;
    _w.copy(at).applyMatrix4(_wm.copy(this.halves[e.fort.half ?? 0]).invert()); _w2.fromArray(e.fort.at); const far = _w.sub(_w2).length(); if (far > 7) _w.multiplyScalar(7 / far); _w.add(_w2);
    const size = how === 'rocket' ? 2.6 : 4.4; for (const w of W) if (w.w > 0 && _w.distanceToSquared(w) < 36) { w.w = Math.min(8, w.w + size * 0.35); noteGreat(this, W.indexOf(w), w); return; }
    const i = this.wounds++ % W.length; noteGreat(this, i, W[i].set(_w.x, _w.y, _w.z, size * (0.85 + Math.random() * 0.4)));
  }
  world(at, out, half = at[2] < BREAK ? 0 : 1) { return out.set(at[0], at[1], at[2]).applyMatrix4(this.halves[half]); }
  own(v) { return v.applyMatrix4(this.inv); }          // (a point of the world in its own metres; the Stairkeeper, who bends, has another way)
  _ride(e) { this.world(e.fort.at, e.pos, e.fort.half); e.vel.copy(this.vel); e.fwd.copy(this.fwd); e.quat.copy(this.quat); e.dist = e.pos.distanceTo(this.C.player.pos); }

  _fly(dt) {
    const C = this.C, engines = this.count('engine'), pull = engines / 6;
    // fewer engines: slower, slower to turn, leaning toward the dead side; with two or none it cannot hold its height
    this.speed += (this.top * (0.38 + 0.62 * pull) - this.speed) * Math.min(1, dt * 0.25);
    let turn = 0, aimY = this.height;
    const p = this.route[this.leg];
    if (p) {
      const dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz);
      turn = clamp(wrapPi(Math.atan2(-dx, -dz) - this.heading) * 0.5, -1, 1); aimY = p.y;
      if (d < 700) {
        if (this.leg + 1 < this.route.length) this.leg++;
        else if (this.loop) this.leg = 0;
        else { this.route.length = 0; this.height = p.y; if (!this.arrived) { this.arrived = true; C.emit(`${this.S.news}:arrive`, this); } }
      }
    } else if (!this.arrived) turn = 0.55;          // (nowhere to go: a circle of about four kilometres)
    if (engines <= 2) aimY = Math.min(aimY, 1100);
    if (C.ground) for (const s of [0, 1200, 2600]) aimY = Math.max(aimY, C.ground(this.pos.x + this.fwd.x * s, this.pos.z + this.fwd.z * s) + 350 + 100 * this.scale);          // (never into a hill)
    const rate = turn * TURN * (0.4 + 0.6 * pull), climb = clamp((aimY - this.pos.y) * 0.05, -(this.dive ?? 9), 11);
    this.heading = wrapPi(this.heading + rate * dt);
    let lean = 0; for (const e of this.slots) if (e.fort.kind === 'engine' && !e.alive) lean -= Math.sign(e.fort.at[0]) * 2.2 * DEG;
    const sway = Math.sin(this.age * 0.23) * 0.5 * DEG;
    this.bank += (rate / TURN * 7 * DEG + lean + sway - this.bank) * Math.min(1, dt * 0.4);
    this.pitch += (climb * 0.35 * DEG + Math.sin(this.age * 0.31) * 0.25 * DEG - this.pitch) * Math.min(1, dt * 0.4);
    this.vel.set(-Math.sin(this.heading) * this.speed, climb, -Math.cos(this.heading) * this.speed);
    this.pos.addScaledVector(this.vel, dt);
  }

  // ---------------------------------------------------------------- every frame, before the fight looks at its enemies
  update(dt) {
    if (!this.busy) return;
    const C = this.C, P = C.player, L = this.look.life.value;
    this.age += dt; this.dish += dt * 1.3; this.dist = this.pos.distanceTo(P.pos);
    if (this.phase === 'falling') { this._falling(dt); return; }
    this._fly(dt); this._place();
    let hit = false;
    this.mark = null;
    for (const e of this.slots) {
      if (!e.alive) continue;
      this.mark ??= e;
      this._ride(e);
      if (e.hp < e.maxHp) hit = true;
      L[e.fort.tag] = C.now < e.hitT ? 2 : 1;
      // one that has taken a beating smokes
      if (e.hp <= e.maxHp * 0.5 && (e.smokeT -= dt) <= 0) { e.smokeT = 0.3; C._spawn('smoke', e.pos, rnd(4), 4 + rnd(3), rnd(4), 2.6, 6 * this.scale, 28 * this.scale); }
    }
    if (!this.hot && (hit || this.pos.distanceTo(P.pos) < (this.wakes ?? 3400 + 600 * this.scale))) this.hot = true;
    if (this.phase === 'open') this.open += (1 - this.open) * Math.min(1, dt * 1.4);
    this._burn(dt);
    // (hurt, the hull groans now and then, oftener the less of it is left)
    if (this.burning.length > 3 && (this.groanT -= dt) <= 0) { this.groanT = 12 + 20 * this.health + Math.random() * 8; if (this.dist < 5000) hear('hullGroan', this.pos, 0.8); }
    // (a word on how to go about it the first time the jet comes in, and on where the guns cannot reach a while later)
    if (this.said === 0 && this.dist < 4200 + 800 * (this.scale - 1)) { this.said = 1; this._say('fwHow', 0.3); } else if (this.said === 1 && this.age > 55 && this.phase === 'armoured') { this.said = 2; this._say('fwUnder', 0, 3); }
    if (this.hush > 0) this.hush -= dt; else if (this.hot && !(this.dark > 0)) this._fight(dt);          // (hush: while its great gun gathers, and as it cools after: src/boss.js)
             // (dark: struck by lightning, src/mission-struck.js)
    this._touch();
    this._rockets();
    if (C.friendsUp > 0) this._shoo(dt);
  }

  // Everything shot away burns on: a ragged column of fire and smoke from where it stood, streaming back as the ship
  // flies on. One count for the whole ship, so sixteen fires cost the smoke pool no more than six.
  _burn(dt) {
    const C = this.C, B = this.burning;
    for (const q of this.pops) if (q.t > 0 && (q.t -= dt) <= 0) C.explode(_c.set(q.at[0] + rnd(7), q.at[1] + rnd(5), q.at[2] + rnd(9)).applyMatrix4(this.halves[q.half]), q.k);
    if (!B.length || (this.smokeT -= dt) > 0) return;
    this.smokeT = Math.max(0.055, 0.2 / Math.sqrt(B.length));
    const b = B[(Math.random() * B.length) | 0], fresh = this.age - b.since < 14;
    const K = this.scale; this.world(b.at, _c, b.half); _c.x += rnd(5) * K; _c.y += (rnd(2) + 1) * K; _c.z += rnd(5) * K;
    C._spawn('fire', _c, this.vel.x * 0.75 + rnd(6), this.vel.y + 5, this.vel.z * 0.75 + rnd(6), 0.6 + Math.random() * 0.4, (fresh ? 8 : 5) * K, (fresh ? 20 : 12) * K);
  }

  // ---------------------------------------------------------------- its guns
  _fight(dt) {
    const C = this.C, P = C.player, L = C.level, quiet = P.dead || P.invuln > 0, radar = this.count('radar') > 0;
    const crew = this.S.guns[L.id] ?? 3, [out, wide] = this.S.muzzle;
    let firing = 0, reach = 0;
    // each turret swings to the jet, led by the time its rounds take, as far as its own arc lets it: a turret on the
    // deck cannot reach under the ship, one under the belly cannot reach over it, and none fires through the ship
    let i = -1;
    for (const e of this.slots) {
      if (e.fort.kind !== 'turret') continue;
      i++;
      if (!e.alive) continue;
      const a = this.aim[i], k = e.k, up = e.fort.up, d = e.dist, on = !quiet && d < k.flakRange;
      let h = 0, v = 0.3;
      if (on) {
        _b.copy(P.pos).addScaledVector(P.vel, d / k.gunSpeed).sub(e.pos).normalize(); _l.copy(_b).applyQuaternion(_q.copy(this.quat).invert());
        if (up < 0) { _l.x = -_l.x; _l.y = -_l.y; }
        h = Math.atan2(-_l.x, -_l.z); v = Math.asin(clamp(_l.y, -1, 1));
        if ((e.seeT -= dt) <= 0) {
          e.seeT = 0.3; e.see = v > -0.07 && v < 1.4;
          for (let s = 14 * this.scale; e.see && s <= 74 * this.scale; s += 10 * this.scale) { this.own(_c.copy(e.pos).addScaledVector(_b, s)); if (this.S.solid(_c.x, _c.y, _c.z, 0)) e.see = false; }
          if (e.see && C.landBetween?.(e.pos, P.pos)) e.see = false;
        }
      } else e.see = false;
      a[0] = wrapPi(a[0] + clamp(wrapPi(h - a[0]), -1.5 * dt, 1.5 * dt)); a[1] += clamp(clamp(v, -0.05, 1.35) - a[1], -1.1 * dt, 1.1 * dt);
      e.laid = on && e.see && Math.abs(wrapPi(h - a[0])) < 0.16 && Math.abs(v - a[1]) < 0.16;
      if (e.see) reach++;
      // tracer, in bursts; only so many of them at a time, so there is always a way in
      if (!e.laid || d > k.gunRange) continue;
      if ((e.timer -= dt) < -1.8) e.timer = 1.3;
      if (e.timer > 0 && ++firing <= crew && (e.gunT -= dt) <= 0) {
        e.gunT = k.gunEvery; e.side = -e.side || 1;
        _c.copy(e.pos).addScaledVector(_b, out); _c.addScaledVector(_d.set(1, 0, 0).applyQuaternion(this.quat), wide * e.side);
        C._foeRound(_c, lamplit(radar ? k : (this.wild ??= { ...k, gunSpread: k.gunSpread * RADAR_LOST }), this.lamps?.wide ?? 1), P);
        if (e.dist < 3000) C._spawn('flash', _c, this.vel.x, this.vel.y, this.vel.z, 0.05, 1.5 * this.scale, 4.5 * this.scale);
      }
    }
    // flak: one fuse for the whole ship, quicker the more turrets can reach the jet. It bursts where the jet will be if
    // it flies straight on: turning is the answer to it.
    const far = this.pos.distanceTo(P.pos), T = this.S.kinds.turret;
    if (reach && far > 700 && far < T.flakRange && (this.flakT -= dt * Math.sqrt(reach)) <= 0) {
      this.flakT = T.flakEvery * (0.7 + Math.random() * 0.6) * L.fire;
      const b = C.flak.find(x => x.t <= 0);
      if (b) layFlak(C, b, P, T, far, (40 + far * 0.04) * (this.lamps?.wide ?? 1));          // (gunfire.js: one account with every gun)
    }
    // missiles: one launcher at a time, always through the fight's own launch call, so whatever limits it keeps hold here too
    if (quiet) return;
    for (const e of this.slots) {
      if (!e.alive || e.fort.kind !== 'launcher') continue;
      const k = e.k, reach = e.dist > k.mslMin && e.dist < k.mslRange;
      if (reach) e.cooldown -= dt;
      if (C._ask) {
        // (the fight's one lock and one budget for everything that fires at the player: it locks on first, is announced, and
        // fires only a shot that can be answered)
        const good = reach && e.cooldown <= C.fair.lock;
        if (!C._ask(e, e.dist, _d.subVectors(P.pos, e.pos), good, e.dist > k.mslMin * 0.8 && e.dist < k.mslRange * 1.1, dt) || e.cooldown > 0) continue;
        C.threat = null;
      } else if (!reach || e.cooldown > 0 || C.inbound >= L.inbound || C.world.cloudBetween(e.pos, P.pos) > 1.1) continue;
      e.cooldown = k.mslEvery * (0.8 + Math.random() * 0.5) * L.fire * (radar ? 1 : RADAR_LOST);
      this._launch(e);
    }
    // and, when a mission asks for them, a pair of drones out of the hangar now and then
    if (this.drones && (this.droneT -= dt) <= 0) {
      this.droneT = 40;
      if (C.alive < 2 && far < 9000) for (const [j, e] of C.spawn(2, { kind: 'drone', hold: 6 }).entries()) {
        this.world([(j - 0.5) * 8, HANGAR[1], HANGAR[2] + 14 + j * 14], e.pos, 1); e.fwd.copy(this.fwd).negate(); e.vel.copy(e.fwd).multiplyScalar(e.speed);
      }
    }
  }
  _launch(e) {
    const C = this.C;
    _c.copy(e.pos); _c.y += 5 * this.scale; _d.subVectors(C.player.pos, e.pos).normalize(); _d.y += 0.6;
    C._launch(_c, _d, 140, PLAYER, false);
    C._spawn('flash', _c, 0, 0, 0, 0.12, 5, 16);
    for (let i = 0; i < 3; i++) C._spawn('smoke', _c, rnd(9), 3, rnd(9), 1.8, 6, 24);
  }

  // ---------------------------------------------------------------- what touches it
  // A round of the player's (or a friend's) that did not find a part: has the ship itself stopped it? One that strikes an
  // engine's casing anywhere along its length has hit that engine.
  stops(t) {
    if (!this.up || t.pos.distanceToSquared(this.pos) > this.S.reach ** 2) return false;
    _a.copy(t.prev).applyMatrix4(this.inv); _b.copy(t.pos).applyMatrix4(this.inv);
    const n = Math.max(1, Math.ceil(_a.distanceTo(_b) / 3));
    for (let i = 1; i <= n; i++) {
      _l.lerpVectors(_a, _b, i / n);
      if (!this.S.solid(_l.x, _l.y, _l.z, 0)) continue;
      _c.copy(_l).applyMatrix4(this.body);
      this.C._strike(_c, t.fat || 1, this.vel);
      if (!t.by && _l.y < -2) for (const e of this.slots) if (e.alive && e.fort.kind === 'engine' && Math.abs(_l.x - e.fort.at[0]) < 6 && Math.abs(_l.y - e.fort.at[1]) < 6 && Math.abs(_l.z - e.fort.at[2]) < 22) return e;
      return true;
    }
    return false;
  }
  // Unguided rockets burst on its skin.
  _rockets() {
    const C = this.C;
    for (const m of C.missiles) {
      if (!m.alive || !(m.prox > 0) || m.pos.distanceToSquared(this.pos) > this.S.reach ** 2) continue;
      _l.copy(m.pos).applyMatrix4(this.inv);
      if (this.S.solid(_l.x, _l.y, _l.z, 1)) { C.explode(m.pos, 0.5); C._end(m); }
    }
  }
  // A friend about to fly into it is eased over or under: nobody steers for them round a thing this big.
  _shoo(dt) {
    for (const f of this.C.friends) {
      if (!f.alive || f.pos.distanceToSquared(this.pos) > (160 * this.scale) ** 2) continue;
      _l.copy(f.pos).addScaledVector(f.vel, 0.25).addScaledVector(this.vel, -0.25).applyMatrix4(this.inv);
      if (this.S.solid(_l.x, _l.y, _l.z, 12 / Math.sqrt(this.scale))) f.pos.addScaledVector(_c.set(0, _l.y >= -2 ? 1 : -1, 0).applyQuaternion(this.quat), 110 * dt);
    }
  }
  // The jet against the ship's real outline, with the way it has come since the last frame looked over in steps: into
  // it is the end of the jet, a brush with it (inside two metres) is a scrape.
  _touch() {
    const C = this.C, P = C.player;
    _b.copy(P.pos).applyMatrix4(this.inv);
    const was = this.last, K = this.scale, near = this.S.reach / K, n = Math.min(6, Math.ceil(was.distanceTo(_b) / 2));
    let what = 0;
    if (!P.dead && !(P.invuln > 0) && _b.lengthSq() < near ** 2 && was.lengthSq() < (near + 60) ** 2) for (let i = 1; i <= n && what < 2; i++) {
      _l.lerpVectors(was, _b, i / n);
      if (this.S.solid(_l.x, _l.y, _l.z, 0.3 / K)) what = 2; else if (this.S.solid(_l.x, _l.y, _l.z, 2.2 / K)) what = 1;
    }
    was.copy(_b);
    if (what === 2 && C.now < (C.mercyT ?? 0)) what = 1;          // (just after the film: he has been put before it, and it fills his picture)
    if (what === 2) { C.emit('crash', Math.round(P.speed), 'ship'); C._hurt(100, 'crash'); }
    else if (what === 1 && C.now >= this.hurtT) { this.hurtT = C.now + 0.9; C.emit('crash', Math.round(P.speed), 'ship'); C._strike(P.pos, 2, P.vel); C._hurt(18 * C.up.hit, 'crash'); }
  }

  // ---------------------------------------------------------------- losing a part
  // Called by the fight when a part's armour is gone. It blows out, burns where it stood, and what it did is lost.
  lose(e, how, by = null) {
    const C = this.C, k = e.k, p = e.fort;
    e.alive = false; e.on = false; this.look.life.value[p.tag] = 0;
    C.explode(e.pos, k.blast);
    if (k.blast > 2) hear('bigBoom', e.pos);
    for (let i = 0; i < 3; i++) this.pops.push({ t: 0.25 + i * 0.35 + Math.random() * 0.2, at: p.at, half: p.half, k: k.blast * (0.4 + Math.random() * 0.4) });
    if (this.pops.length > 12) this.pops.splice(0, this.pops.length - 12);
    this.burning.push({ at: p.kind === 'engine' ? p.nozzle : p.at, half: p.half, since: this.age });
    if (by) by.kills++; else C.player.score += e.score;
    if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; }
    if (p.kind === 'core') { if (!by) C.player.kills++; this._break(how, by); return; }
    const left = this.count(p.kind);
    C.toast(`${k.name} destroyed${left ? `: ${left} left` : ''}`, 'good');
    C.emit(`${this.S.news}:part`, { kind: p.kind, left, health: this.health, by, part: e });
    let gone = 0; for (const s of this.slots) if (!s.alive) gone += s.k.worth;
    if (this.phase === 'armoured' && gone < this.opens) {
      if (p.kind === 'radar') this._say('fwRadar', 0.8); else if (p.kind === 'engine' && left === 5) this._say('fwEngine', 0.8); else if (p.kind === 'engine' && left === 3) this._say('fwCapt2', 1); else if (this.burning.length === 6) this._say('fwHalf', 1, 4);
    }
    if (this.phase === 'armoured' && gone >= this.opens) this.unfold();
  }
  // A step of it has fallen (src/boss.js): armour comes off in slabs as large as houses, one after another along it, a blast behind each. S.slab(i, step): where, in its own metres
  torn(n) {
    const C = this.C, K = this.scale, at = this.S.slab ?? ((i, k) => [(i % 2 ? 1 : -1) * 14.5, rnd(6), k === 1 ? -72 + i * 7 : 24 - i * 6]), paint = this.S.slabs ?? [0.15, 0.16, 0.17];
    for (let i = 0; i < 14; i++) {
      const p = at(i, n), half = p[2] < BREAK ? 0 : 1; this.world(p, _c, half); this.pops.push({ t: 0.03 + i * 0.075, at: p, half, k: (0.7 + Math.random() * 0.7) * Math.sqrt(K) }); let b = null; for (const x of C.bits) if (!x.alive) { b = x; break; } if (!b) continue;
      _d.set(Math.sign(p[0]) || 1, 0, 0).applyQuaternion(this.quat); const w = 6 + Math.random() * 13; b.alive = true; b.age = -i * 0.05; b.life = 9 + Math.random() * 4; b.seed = Math.random() * 7; b.scale.set(w * 1.5, 5 + Math.random() * 4, w); b.pos.copy(_c).addScaledVector(_d, 5); b.vel.copy(this.vel).multiplyScalar(0.8).addScaledVector(_d, 16 + Math.random() * 26); b.vel.y += 6 + rnd(14);
      b.quat.copy(this.quat); b.axis.set(rnd(), rnd(), rnd() + 0.01).normalize(); b.rate = 0.7 + Math.random() * 1.5; b.drag = 0.55; b.fire = i % 2 === 0; b.ribbon = i % 3 === 0 ? C.trails.open(5, 1.6, 15, 0.6, 0.25) : -1; const s = 0.7 + Math.random() * 0.5; b.r = paint[0] * s; b.g = paint[1] * s; b.b = paint[2] * s;
    }
  }
  // The leaves over its core swing up (by themselves when enough of it is gone, or when a mission says so).
  unfold() {
    if (this.phase !== 'armoured') return;
    const C = this.C;
    this.phase = 'open';
    const core = this.slots[this.S.core]; core.alive = true; core.spLock = 0; core.hp = core.maxHp = Math.round(core.k.armour * C.level.armour); this._ride(core);
    if (!C.picked || !C.target) { C.target = core; C.lock = 0; C.locked = false; }
    C.explode(core.pos, 1.6);
    C.toast(this.S.say.open, 'good');
    C.emit(`${this.S.news}:phase`, { phase: 'open', fortress: this });
    this._say('fwOpen', 0.6, 7);
  }
  // Its core is gone: every gun falls silent, its lights go out, and its back breaks.
  _break(how, by) {
    const C = this.C;
    this.phase = 'falling'; this.fallT = 0; this.how = how; this.by = by;
    let lean = 0; for (const e of this.slots) { if (e.fort.kind === 'engine' && !e.alive) lean -= Math.sign(e.fort.at[0]); e.alive = false; e.on = false; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } }
    this.rollTo = lean < 0 ? -1 : 1; this.fallY = this.pos.y; this.popT = 0.1; this.nextBoom = 4;
    hear('hullGroan', this.pos); hear('fortressFall', this.pos);
    C.toast(this.S.say.falls, 'good');
    C.emit(`${this.S.news}:phase`, { phase: 'falling', fortress: this });
    this._say('fwCapt3', 0.6, 7); this._say('fwFall', 4, 7);
  }
  _falling(dt) {
    const C = this.C, t = this.fallT += dt, land = Math.max(0, C.ground?.(this.pos.x, this.pos.z) ?? 0), k = clamp((t - 1) / (FALL - 1), 0, 1);
    this.speed *= Math.exp(-dt * 0.07); this.pitch *= Math.exp(-dt * 0.2); this.bank += -this.rollTo * 0.02 * dt;
    this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed);
    const y = this.pos.y; this.pos.addScaledVector(this.vel, dt); this.pos.y = this.fallY + (land - 20 * this.scale - this.fallY) * k * k; this.vel.y = dt > 0 ? (this.pos.y - y) / dt : 0;
    this._place();
    this.look.lights.value = Math.max(0, (Math.random() < 0.6 ? 1 : 0.05) * (1 - t / 3.2)) * (this.lit ?? 1);
    // blasts all along it, a great one as it parts; fire and smoke from every wound
    if ((this.popT -= dt) <= 0) {
      this.popT = 0.38 + Math.random() * 0.45;
      // (first the fire runs in along the wings to where its back breaks, one side and then the other, quicker and quicker)
      const run = t < 4 ? t / 4 : 2, end = this.popN = -(this.popN || 1); if (run < 1) this.popT = 0.52 - 0.30 * run;
      const half = run < 1 || Math.random() < 0.6 ? 0 : 1, at = run < 1 ? [end * (92 - 84 * run) + rnd(4), 0, 5 + rnd(9)] : Math.random() < 0.45 ? [rnd(9), rnd(7), BREAK + (half ? 1 : -1) * Math.random() * 10] : half ? [rnd(9), rnd(8), 30 + Math.random() * 48] : Math.random() < 0.5 ? [rnd(95), 0, 5 + rnd(14)] : [rnd(9), rnd(9), -70 + Math.random() * 90];
      C.explode(this.world(at, _c, half), (run < 1 ? 1.1 + 0.8 * run : 1.2 + Math.random() * 1.6) * (0.4 + 0.6 * this.scale));
    }
    if (t >= this.nextBoom) { this.nextBoom = 1e9; this._air(); hear('bigBoom', this.pos); for (let i = 0; i < 3; i++) C.explode(this.world([rnd(12), rnd(6), BREAK + rnd(8)], _c, 0), 3.2 * (0.4 + 0.6 * this.scale)); }
    this._burn(dt);
    // (its halves are as hard to fly through as the whole was: the pieces are given the benefit of the doubt)
    if (t < FALL) return;
    this._air();
    for (let i = 0; i < 3; i++) { this.world([rnd(60), 0, rnd(60)], _c, i % 2); _c.y = land + 6; C.explode(_c, (3 + Math.random() * 1.5) * (0.4 + 0.6 * this.scale)); }
    if (land <= 0) for (let i = 0; i < 3; i++) { this.world([rnd(70), 0, rnd(50)], _c, i % 2); _c.y = 3; C._geyser(_c, (2.2 + Math.random()) * (0.4 + 0.6 * this.scale)); }
    if (land <= 0) for (let i = 0; i < 26; i++) { this.world([rnd(80), 0, rnd(70)], _c, i % 2); _c.y = 8; C._spawn('puff', _c, rnd(16), 55 + Math.random() * 75 * this.scale, rnd(16), 3.4 + Math.random() * 2.4, 14 * this.scale, (60 + Math.random() * 60) * this.scale); }          // (the sea thrown up where it went in)
    this.hulk = land <= 0 && this.scale > 1; if (this.hulk) for (const h of [0, 1]) C.scars?.add?.(this.world([0, 0, h ? 40 : -10], _c, h), 0, 60, 1, 900);          // (what burns on the water, and its smoke, for the rest of the flight)
    this._over();
  }
  // Gone: its pay, its news, and in free flight the next wave
  _over() {
    const C = this.C, done = this.slots[this.S.core] ?? this.slots[0], waves = this.waves;
    hear('bigBoom', this.pos); mood(null); this.dist = Infinity;
    this.phase = 'none'; this.burning.length = 0; this.waves = false;
    const K = C.lastKill; K.kind = done.kind; K.score = done.score; K.how = this.S.news;
    game.progress?.earn?.(this.S.pay, this.S.news);
    C.toast(this.S.say.down, 'good');
    this._say('fwDown', 1.5, 7); this._say('fwWing2', 5);
    C.emit(`${this.S.news}:down`, { x: this.pos.x, z: this.pos.z, how: this.how, by: this.by, time: this.age });
    if (waves) { C.waveTimer = 9; C.emit('clear'); }
  }

  // Room for a great blast: the smoke pool is full of old puffs by now, so the ones furthest gone are let go early.
  _air() { for (const p of this.C.parts) if (p.alive && (p.kind === 'smoke' || p.kind === 'puff') && p.age > p.life * 0.45) p.alive = false; }

  // ---------------------------------------------------------------- drawing
  draw(camera, now) {
    this.laid++;
    if (this.hulk) { this.look.lights.value = 0; this.look.draw(this.halves, { near: camera.position.distanceTo(this.pos) < NEAR * this.scale, aim: this.aim, dish: this.dish, open: this.open }); this.hidden = false; return; }          // (it lies where it fell, its halves standing out of the sea)
    if (!this.busy) { if (this.laid < 8 || !this.hidden) this.look.hide(this.laid < 6); this.hidden = this.laid >= 6; return; }
    this.hidden = false;
    const C = this.C;
    this.out += ((this.lampsOut ? 1 : 0) - this.out) * 0.12; if (this.up) this.look.lights.value = this.lit = ((C.lights ?? true) ? 1 : 0.25) * (1 - (this.dark || 0)) * (1 - this.out);
    this.near = camera.position.distanceTo(this.pos) < NEAR * this.scale;
    this.look.draw(this.halves, { near: this.near, aim: this.aim, dish: this.dish, open: this.open });
  }
  // Rows of lamps along its edges with a slow wave of light running down each: from twelve kilometres it is seen, and seen to be one thing
  _rows(S, cam, now, d) {
    const R = this.S.rows; if (!R) return; const z = Math.max(0.9, d * (0.00115 + 0.0013 * clamp((d - 3500) / 6000, 0, 1)) * lens()) * (this.S.lamps ?? 1);          // (from far off a whole point of the picture each, or they are lost in it. S.lamps: a dark ship's are larger)
    const red = game.boss?.F === this && game.boss.now > 1;          // (two of its steps gone: alarm, every lamp of the rows red and quick)
    for (let k = 0; k < R.length; k++) {
      const r = R[k], a = r[0], b = r[1], n = r[2], c = red ? RED_ALERT : r[3], half = r[4];
      for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0, w = 0.5 + 0.5 * Math.sin(now * (red ? 5 : 1.5) - u * 6 + k * 1.7), low = this.S.lamps ? 0.55 : 0.30, beat = low + (1 - low) * w * w * w; _row[0] = a[0] + (b[0] - a[0]) * u; _row[1] = a[1] + (b[1] - a[1]) * u; _row[2] = a[2] + (b[2] - a[2]) * u; S.add(this.world(_row, _a, half ?? 0), z, c[0] * beat, c[1] * beat, c[2] * beat, 0, 0, 0); }
    }
  }
  // A slow red lamp on every part that can be hit now, while the stage is its own (Old Patience has hers in src/landship.js): where to go is seen on the ship itself, not only on the display
  _wanted(S, cam, now, d) {
    const B = game.boss; if (!B?.shows?.(this) || B.lesser || d > 9000) return; const k = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 2.6)), T = B.T?.steps?.[B.now]; if (!T || T.heart || !T.kinds) return;
    for (const e of this.slots) if (e.alive && T.kinds.includes(e.fort.kind)) { _b.subVectors(cam, e.pos).normalize(); S.add(_a.copy(e.pos).addScaledVector(_b, 20 * this.scale), Math.max(4, d * 0.0046 * lens()), 15 * k, 1.5 * k, 0.8 * k, 0, 0, 0); }
  }
  // Its lights: a burner at each engine still running, the core's glow, lamps on its tips (S: the fight's sprites)
  glow(S, cam, now) {
    if (!this.busy) return;
    this.aloft?.(S, cam, now);          // (blue fire on its masts: src/mission-struck.js)
    // (the smoke of what was shot away: one body from each place, the newest six of them, none beside another; it stays behind in the air as the ship flies on)
    for (let i = this.burning.length - 1, n = 0; i >= 0 && n < 6; i--) {
      const b = this.burning[i]; let by = false; for (let j = this.burning.length - 1; j > i && !by; j--) { const q = this.burning[j]; by = q.half === b.half && Math.abs(q.at[0] - b.at[0]) + Math.abs(q.at[2] - b.at[2]) < 32; } if (by) continue;
      n++; const W = this.C.ribbons.wind, t = this.age - b.since, hot = t < 14 ? 1 : 0.6; this.C.scars.place(S, this.world(b.at, _a, b.half), 1.6 * this.scale, 0, hot, (b.at[0] * 0.013 + b.at[2] * 0.007 + 9) % 1, t, 1e6, 8 * this.scale, 46 + 8 * Math.max(0, this.vel.y), 6 * this.scale, (hot === 1 ? 40 : 30) * this.scale, W.x - this.vel.x * 0.7, W.z - this.vel.z * 0.7, -1e4, cam, now, 0.65 * this.top);
    }
    const up = this.up, d = this.pos.distanceTo(cam), behind = clamp(0.35 + _b.subVectors(this.pos, cam).dot(this.fwd) / Math.max(d, 1), 0, 1);
    for (const e of this.slots) {
      if (e.fort.kind !== 'engine') continue;
      this.world(e.fort.nozzle, _a, 0);
      if (up && e.alive) {
        // (near enough to see the shape of a flame: the same plume as every other engine has, src/plume.js, as long as
        // the ship is working hard; with none to be had, or further off, beads of light as before)
        const P = this.C.plume;
        if (P && d < 2600 * this.scale) {
          const f = this.fire ??= { power: 0, reach: 1, length: 0, seed: 0 }, hard = clamp(this.speed / this.top, 0.3, 1);
          f.power = 0.5 + 0.35 * hard; f.length = 0.4 + 0.3 * hard; f.seed = (e.fortI * 0.173) % 1;
          if (P.add(_n.compose(_a, this.quat, this.pipe), f) !== false) { S.add(_a, 4.4 * this.scale, 6 * behind, 2.5 * behind, 0.9 * behind, 0, 0, 0); continue; }
        }
        S.add(_a, Math.max(5.2 * this.scale, d * 0.0021), 9 * behind, 4.2 * behind, 1.7 * behind, 0, 0, 0);
        // (close enough for beads to show as beads, twice as many, overlapping)
        const N = d < 1500 ? 9 : 4, gap = 21 * this.scale / N;
        if (d < 5000 * this.scale) for (let j = 1; j <= N; j++) {
          _b.copy(_a).addScaledVector(this.fwd, -gap * j);
          const u = j / N, f = (1 - u * 0.85) * (0.4 + 0.5 * behind) * (N > 4 ? 0.62 : 1);
          S.add(_b, this.scale * (4.4 - 2.9 * u) * (1 + 0.07 * Math.sin(now * 37 + j * 2 + e.fortI)), 9 * f, 3.6 * f, 1.5 * f, 0, 0, 0);
        }
      } else S.add(_a, Math.max((5 + Math.sin(now * 23 + e.fortI * 2)) * this.scale, d * 0.0014), 9, 2.4, 0.3, 0.35, Math.floor(now * 15) + e.fortI, 1, 0.16);
    }
    if (!up) { for (const h of [0, 1]) { this.world([0, 0, BREAK + (h ? 2 : -2)], _a, h); S.add(_a, (15 + 2 * Math.sin(now * 19 + h * 3)) * this.scale, 11, 3, 0.4, 0.4, Math.floor(now * 13) + h, 1, 0.16); } return; }
    if (this.phase === 'open') { const c = this.slots[CORE], k = 0.75 + 0.25 * Math.sin(now * 6); this.world([0, c.fort.at[1] + 0.6, c.fort.at[2]], _a, 0); S.add(_a, Math.max((9 * k + 3) * this.scale, d * 0.003), 12 * k, 4.4 * k, 1.2 * k, 0, 0, 0); }
    if (this.lit > 0.5 && d < 14000 + 6000 * (this.scale - 1)) {
      this._rows?.(S, cam, now, d); this._wanted(S, cam, now, d);
      const z = Math.max(1.1, d * 0.0012 * lens());
      S.add(this.world(LAMPS.right, _a, 0), z, 0.6, 7, 1.6, 0, 0, 0); S.add(this.world(LAMPS.left, _a, 0), z, 8, 0.7, 0.5, 0, 0, 0);
      if ((now * 0.8) % 1 < 0.12) { S.add(this.world(LAMPS.top, _a, 0), z * 1.7, 14, 3, 2, 0, 0, 0); S.add(this.world(LAMPS.tail, _a, 1), z * 1.7, 14, 3, 2, 0, 0, 0); }
    }
  }
}
// ---------------------------------------------------------------- on the flat display
// Sixteen boxes on one ship would bury it: the chosen part has the usual box (src/hud.js), the others a small mark, a
// ring on an engine and a square on what shoots; and along the top, the ship's name and how much of it is left.
const INK = '#fff6e6', EDGE = 'rgba(20,12,6,0.55)', RED = '#ff6a52', AMBER = '#ffbe6b';
on('hud', hud => { marks(hud, game.combat?.fortress); marks(hud, game.combat?.cruiser); marks(hud, game.combat?.submarine); });
function marks(hud, F) {
  if (!F?.up && !F?.under) return;          // (under: the submarine, below)
  const g = hud.g, C = F.C;
  for (let pass = hud.partShapes ? 2 : 0; pass < 2; pass++) {          // (src/marks.js draws them, by kind and named)
    g.beginPath();
    for (const e of F.slots) {
      if (!e.alive || !e.on || e === C.target) continue;
      const x = e.sx, y = e.sy, r = e.fort.kind === 'core' ? 7 : 3.2;
      if (e.fort.kind === 'engine' || e.fort.kind === 'core') { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.3); } else g.rect(x - 2.6, y - 2.6, 5.2, 5.2);
    }
    g.strokeStyle = pass ? INK : EDGE; g.lineWidth = pass ? 1.3 : 3.4; g.globalAlpha = 0.85; g.stroke(); g.globalAlpha = 1;
  }
  if (F.pos.distanceTo(C.player.pos) > 14000 || game.boss?.shows?.(F) || F.asleep) return;          // (a boss has a wide bar of its own: src/boss.js)
  const h = Math.max(0, Math.min(1, F.health)), { x, y, w } = hud.boss ?? { x: hud.w / 2 - 75, y: hud.h * 0.075, w: 150 };          // (where hud.js keeps a place for it)
  g.fillStyle = EDGE; g.fillRect(x - 1, y - 1, w + 2, 5); g.fillStyle = F.phase === 'open' ? RED : h > 0.4 ? INK : AMBER; g.fillRect(x, y, w * h, 3);
  g.font = "600 11px 'Saira', system-ui, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = EDGE; g.lineWidth = 3;
  const words = F.under ? `${F.S.name.toUpperCase()}  ${F.S.say.under}` : F.phase === 'open' ? `${F.S.name.toUpperCase()}  ${F.S.say.bare}` : F.S.name.toUpperCase();
  g.strokeText(words, x + w / 2, y - 8); g.fillStyle = INK; g.fillText(words, x + w / 2, y - 8);
}

let PLAYER = { isPlayer: true };
export function playerIs(target) { PLAYER = target; }          // (combat.js hands over its own marker for "the player" as it starts: this file must not import it back)
