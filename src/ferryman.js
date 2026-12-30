// The Ferryman in the fight, the fourth act's boss (docs/BOSSES.md): an island that is not one. It is one of the great ships (src/fortress.js has the guns, the locks and what touches it), and takes the Nightwharf's place in the fight
// while it is there, as the Long Night does (`take`, `off`). What it is made of: src/ferryman-shape.js; how it is drawn: src/ferryman-look.js; its bar, its film and its great blows: src/boss.js, out of the table STAGE below.
//
//   asleep      an island in the river, trees on it, no mark, no name (`send({ x, z, heading, asleep: true })`): whoever flies over it sees a forest that is a little too even
//   it gets up  `show(true)`: the birds go, the trees slide off, the river falls out of it, its fires come up from bow to stern; fifteen seconds
//   1  the guns, which come out as their trees go, two launchers, and four cranes like an insect's legs that pole it down the river: six of the twelve
//   2  four paddle houses behind doors as high as a cathedral's: it breathes through them, the two of one side and then the two of the other; and after its great blow all four stand open and what strikes it does half as much again
//   3  its deck parts, and the thing it was built round stands up out of it: the old stone ferryman, 290 m high, the Charter's lamp in his hand. The lamp is its heart
//   the end     the lamp bursts, the works go from bow to stern and sink across the river; the stone man is left standing in it
// Its great blows: `flood`, a wall of water toward whoever is low (climb); `sky`, fire in the air for whoever is high (get down to the trees); in the third step `lamp`, a line out of the lamp.
// News: 'ferryman', 'ferryman:wake', 'ferryman:part', 'ferryman:phase', 'ferryman:step', 'ferryman:doors' ({ open }), 'ferryman:stands', 'ferryman:arrive', 'ferryman:down'.
import * as THREE from 'three';
import { game } from './game.js';
import { Fortress, BIG } from './fortress.js';
import { SCALE, NAME, PARTS, CORE, HOUSES, FRONT, LAMP, LAMPS, PIPES, STAND, HALF, DECK, SLEEP, wideAt, deckAt, solid } from './ferryman-shape.js';
import { FerrymanMeshes } from './ferryman-look.js';
import { toll } from './ferryman-bell.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, ease = t => t * t * (3 - 2 * t), wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, x) => ease(clamp((x - a) / (b - a)));
const hear = (name, pos, gain = 1, ref = 4000, more) => { try { return game.sound?.play?.(name, { pos, gain, ref, ...more }) ?? null; } catch (e) { return null; } };
export const RISES = 15, FALLS = 17, GAP = 14, BREATH = 21, FLOOD = { speed: 330, high: 205, reach: 3000, arc: 1.1, safe: 260 }, SKY = { low: 290, high: 1150, reach: 3200 }, SHELLS = 14;          // seconds; metres over the water
const part = (k, id, o) => ({ ...BIG[k], id: 'ferryman-' + id, worth: 0, ...o });
export const KINDS = {
  turret: part('turret', 'turret', { name: 'Gun', many: 'guns', armour: 125, radius: 24, blast: 2.6, gunHit: 2.4, flakHit: 6, gunSpread: 0.045 }), launcher: part('launcher', 'launcher', { armour: 135, radius: 24 }),
  radar: part('radar', 'crane', { name: 'Crane', many: 'cranes', tag: 'CRANE', armour: 120, score: 300, radius: 27, blast: 2.4 }),
  engine: part('engine', 'house', { name: 'Paddle house', many: 'paddle houses', tag: 'PADDLE HOUSE', armour: 195, score: 600, radius: 40, blast: 4.4 }),
  core: part('core', 'lamp', { name: 'Lamp', many: 'lamps', tag: 'LAMP', armour: 960, score: 2500, radius: 34, blast: 0.45 }),
};
export const FERRYMAN_LINES = {
  fwArrive: ['awacs', 'Ember One, that island is moving. That\'s not an island.'], fwHow: ['awacs', 'Guns under the trees, and four cranes pushing it along. Start with those.'], fwUnder: ['awacs', 'Its guns can\'t look down its own sides. Stay low along the river.'],
  fwDoors: ['awacs', 'It breathes through those doors, one side and then the other. Hit the wheels while they\'re open!'], fwPut: ['awacs', 'That lamp in his hand\'s what drives it. Put out the lamp, and leave the old man standing.'],
  fwOpen: ['awacs', 'The deck\'s opening. Something\'s standing up in there. Ember One, what is that?'], fwFall: ['awacs', 'It\'s breaking up. Get away from the river!'], fwDown: ['awacs', 'The works are gone. And he\'s still standing.'],
  fwCapt1: ['harbourmaster', 'I\'m sorry you had to see it. Nobody was supposed to see it.'], fwCapt2: ['harbourmaster', 'Two of my wheels are gone. Please stop now.'], fwCapt3: ['harbourmaster', 'Let him go, then. He was never ours.'], fwWing: ['wing', 'The trees are falling off it. It just keeps coming up.'], fwWing2: ['wing', 'Look at him. He was there all the time.'],
};
// where he lies and the way he goes: metres from the middle of the delta (docs/AREAS.md), from the Sleeping Pool down the Amber to the Stiltmarket's first bridge: 3.4 km
export const BED = { x: -600, z: 6200, heading: 221 }, WAY = [{ x: 250, z: 7150 }, { x: 900, z: 7900 }, { x: 1420, z: 8650 }];
const GUNS = ['turret', 'launcher', 'radar'], KM = 1 / SCALE, HOT = [1.0, 0.42, 0.14];
const STAGE = {
  name: NAME, line: 'An island that was on no map', music: 'ferryman', half: [165, 118, HALF * SCALE], mid: 58, tint: [1.5, 1.42, 1.25], shape: 'box', loop: 'tracksLoop', hatch: [0, 66, 60], leash: 2500, lens: [1.5, 2.1], guard: true, guide: true, quiet: 11.5, beam: 1700, beamK: 0.45,
  tips: [[0, 62, -206], [0, 50, 202], [65, 70, -97], [-65, 70, -97], [65, 70, 79], [-65, 70, 79], [0, 92, 0], [56, 0, 0], [-56, 0, 0]],
  steps: [{ kinds: GUNS, need: 6 }, { kinds: ['engine'], need: 4 }, { heart: true }], says: [['fySteps1', 'harbourmaster', 'Shut the doors. Shut all of them, and keep her moving.']],
  film: [{ s: 3.9, still: true, from: [-0.46, 0.212, -1.18], look: [0.0, 0.27, -0.1], fov: 60 }, { s: 3.9, still: true, from: [0.60, 0.02, -0.66], look: [0.13, 0.15, 0.02], fov: 66 }, { s: 3.7, his: true, back: 260, fill: 1.0 }], short: [{ s: 3.4, his: true, back: 260, fill: 1.0 }], station: { bow: 50, up: 190, fills: 0.62 },
  // its end, twelve seconds: the lamp goes white in his hand and bursts; the works from end to end, seen from the water; and he, who stands as they go down round him. Then he has him before him
  end: [{ s: 2.9, man: true, from: [-0.30, 0.42, -0.62], to: [-0.27, 0.45, -0.56], look: [0, 0.40, 0], fov: 50 }, { s: 4.7, still: true, from: [-1.12, 0.13, -1.12], look: [0, 0.15, 0.06], fov: 56, clear: 36 }, { s: 4.6, man: true, from: [-0.40, 0.34, -0.56], to: [-0.94, 0.24, -0.16], look: [0, 0.33, 0], fov: 56 }],
  after: { bow: 84, up: 210, fills: 0.5, aim: 130 },
  blow: { every: 27, first: 20, gap: 9,
    by: {
      flood: { kind: 'flood', awe: true, share: 62, wait: 5.6, ...FLOOD, from: [0, 0, -300], word: 'CLIMB: A WALL OF WATER', clear: 'YOU\'RE ABOVE IT', toast: 'Its bow is lifting out of the river', say: ['fyFlood', 'awacs', 'It\'s lifting its bow. It\'s going to throw the river at you. Climb!'], hits: ['fyHit1', 'harbourmaster', 'The river takes what\'s low. I did warn them.'], misses: ['fyMiss1', 'harbourmaster', 'Over it. Nice flying. I mean that.'], after: 'Its doors are open: go in now' },
      sky: { kind: 'sky', awe: true, share: 58, wait: 5.4, ...SKY, from: [0, 100, 0], word: 'DIVE: GET DOWN TO THE TREES', clear: 'YOU\'RE UNDER IT: STAY LOW', toast: 'Mortars all along its back', say: ['fySky', 'awacs', 'Mortars, straight up! The sky\'s about to burn. Get down to the trees!'], hits: ['fyHit2', 'harbourmaster', 'You should\'ve stayed with the trees.'], misses: ['fyMiss2', 'harbourmaster', 'Under it. You pick this country up fast.'], after: 'Its doors are open: go in now' },
      lamp: { kind: 'line', awe: true, soft: 0.55, share: 62, from: LAMP.map(v => v * SCALE), fix: 1.25, wide: 80, cone: 128, reach: 6000, colour: [1.0, 0.74, 0.34], word: 'GET OUT OF THE LIGHT', toast: 'The lamp is looking for you', say: ['fyLamp', 'awacs', 'That lamp\'s turning toward you. Get out of its light!'], hits: ['fyHit3', 'harbourmaster', 'They told me it was only a lamp.'], misses: ['fyMiss3', 'harbourmaster', 'Again. Turn it on him again.'], after: 'It\'s burned low: hit the lamp' },
    } },
};
export const FERRYMAN = {
  name: NAME, news: 'ferryman', stage: null, scale: SCALE, parts: PARTS, core: CORE, kinds: KINDS, lines: FERRYMAN_LINES, solid, opens: 1e9, guns: { easy: 1, normal: 2, hard: 3 }, pay: 1500, reach: 230 * SCALE, muzzle: [34 * SCALE * 0.9, 3.4 * SCALE], falls: FALLS,
  say: { found: `${NAME}: take it apart`, open: 'The lamp is its heart: put it out', falls: 'It\'s breaking up', down: `${NAME} is stopped`, bare: 'PUT OUT THE LAMP' }, make: (far, many) => new FerrymanMeshes(far, many),
  slabs: [0.05, 0.052, 0.055], slab: (i, n) => { const s = i % 2 ? 1 : -1, z = n === 1 ? -170 + i * 25 : 60 + i * 9; return [s * (wideAt(z) + 2), n === 1 ? 20 + rnd(8) : DECK + 4, z]; },
  rows: [1, -1].flatMap((s, k) => [[[s * 45, 43, -142], [s * 54, 40, -102], 5, [7, 4.2, 1.6]], [[s * 57, 39, -44], [s * 57, 39, 26], 7, [7, 4.2, 1.6]], [[s * 56, 39, 84], [s * 44, 43, 178], 8, [7, 4.2, 1.6]]]).concat([[[0, 60, -205], [0, 60, -205], 1, [9, 6, 2.4]]]),
  beams: [[65, 62, -97], [-65, 62, -97], [0, 60, -204]],
};
// (where he is watched from as he gets up: from over the pit as it opens, drawing back before him as he grows)
const SEEN = [[-26, 80, 30], [-48, 90, -38]];
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);
const TURRETS = PARTS.map((p, i) => i).filter(i => PARTS[i].kind === 'turret'), CRANES = PARTS.map((p, i) => i).filter(i => PARTS[i].kind === 'radar'), ENGINES = PARTS.map((p, i) => i).filter(i => PARTS[i].kind === 'engine'), COMES = [0, 1.2, 2.4, 7, 9, 13];          // (when each gun is out, seconds after it stands)
// where its legs are at rest while it poles, and folded: [turn, lift, the knee]
const LEG = PARTS.filter(p => p.kind === 'radar').map(p => { const s = Math.sign(p.at[0]), f = p.at[2] < -50 ? 0.62 : 0.15; return { s, turn: -s * (Math.PI / 2 - f), fold: -s * (p.at[2] < -50 ? -2.9 : -3.0) }; });

export class Ferryman extends Fortress {
  constructor(combat) {
    const slots = combat.enemies.slice(-PARTS.length), was = slots.map(e => ({ fort: e.fort, own: e.own, fortI: e.fortI, box: e.box, plain: e.plain })), S = { ...FERRYMAN }; super(combat, combat.jet.far, (s, n) => combat._many(s, n), slots, S); slots.forEach((e, i) => Object.assign(e, was[i]));
    S.solid = (x, y, z, pad = 0) => solid(x, y, z, pad, this.up2, this.phase === 'open' ? this.lids : this.wide); this.was = was; this.up2 = 0; this.lids = 0; this.wide = 0; this.rise = 0; this.doors = [0, 0, 0, 0]; this.wheels = [0, 1, 2, 3]; this.cranes = CRANES.map(() => [0, 0, 0, 0]); this.guns = TURRETS.map(() => 0); this.left = PARTS.map(() => true); this.swing = [0, 0]; this.manAt = new THREE.Matrix4(); this.level = new THREE.Matrix4(); this.water = 0; this.hpWas = PARTS.map(() => 0);
    this.pose = { near: true, aim: this.aim, doors: this.doors, wheels: this.wheels, guns: this.guns, cranes: this.cranes, swing: this.swing, pipes: 0, lids: 0, up: 0, man: null, level: this.level, leafy: true, dead: false }; this.asleep = false; this.shells = Array.from({ length: SHELLS }, () => ({ t: -1, x: 0, y: 0, z: 0, hx: 0, hy: 0, hz: 0 })); this.birdsAt = new THREE.Matrix4(); this.rang = 0; this.wall = null; this._wall = { t: 0, way: 0, x: 0, y: 0, z: 0, much: 0, high: 0, out: 0 }; this.shown = false;
  }
  *ahead() { yield* this.look.ahead(); }
  _say(key, wait = 0.5, pri = 5) { const l = this.S.lines[key]; if (!l || this.silent || (l[0] === 'wing' && !(this.C.friendsUp > 0))) return; try { game.sound?.say?.('fy' + key.slice(2), { who: l[0], text: l[1], pri, wait, ttl: 7, every: 60 }); } catch (e) { /* only words */ } }
  // Into the Nightwharf's place, and out of it again
  take() {
    const C = this.C; if (C.fortress === this) return; C.fortress.clear(); this.lent = C.fortress; this.slots.forEach((e, i) => { e.fort = this.S.parts[i]; e.own = this; e.fortI = i; e.box = 6500; e.plain = true; }); C.fortress = this;
    if (!this.shown && C.jet?.scene) { this.shown = true; C.jet.scene.add(...this.meshes); }
  }
  off() { const C = this.C; if (C.fortress !== this) return; this.look.hide(); C.fortress = this.lent; this.slots.forEach((e, i) => Object.assign(e, this.was[i])); }
  // o: x, z, heading (degrees), route [{ x, z }, ...] down the river, speed (m/s, 6); asleep: true: an island until `show`; gone: the numbers of parts that are gone already (a checkpoint)
  send(o = {}) {
    this.look.build(); this.take(); this.sending = true; this.S.stage = null; this.S.name = o.asleep ? 'Unknown' : NAME; this.left.fill(true); super.send({ speed: 6, loop: false, radio: false, ...o, y: 5000, opens: Infinity }); this.sending = false; this.silent = o.radio === false; if (o.asleep) try { game.sound?.setMood?.(null); } catch (e) { /* only music */ }
    this.route.forEach(p => { p.y = 0; }); this.water = this._river(this.pos.x, this.pos.z); this.asleep = !!o.asleep; this.rise = this.asleep ? 0 : 1; this.wokenT = this.asleep ? -1 : 99; this.doors.fill(0); this.guns.fill(this.asleep ? 0 : 1); this.lids = this.up2 = this.wide = 0; this.gap = 0; this.ventT = 0; this.gather = 0; this.slam = 0; this.wall = null; this.dead = false; this.step = 0; this.hot = !o.calm && !this.asleep; this.sinkT = 0; this.hushed = 0; this.standT = 0; this.shedT = 0; this.breathT = 0; this.held = false; this.poured = this.asleep ? 0 : 0.15;
    const go = this.look.forest.go.value; go.fill(-1); if (!this.asleep) go.fill(90); this.look.birds.u.value.x = -1; this.look.state.value.set(this.asleep ? -400 : 300, 1, 1, 33); this.look.flood.mesh.visible = false; this.pose.man = null; this.pose.birds = null; this.lastBlow = ''; this.half = -1; this.side = 0; for (const q of this.shells) q.t = -1; this.pose.dead = false; this._heights(0); this._place();
    for (const i of o.gone ?? []) { const e = this.slots[i]; e.alive = false; this.left[i] = false; this.look.life.value[e.fort.tag] = 0; this.burning.push({ at: e.fort.nozzle ?? e.fort.at, half: 0, since: -99 }); }
    for (const e of this.slots) { this._ride(e); this.hpWas[e.fortI] = e.hp; } this._open(); this.dist = this.pos.distanceTo(this.C.player.pos); if (ENGINES.every(i => !this.left[i])) this.stand(true); return this;
  }
  clear() { super.clear(); for (const q of this.shells) q.t = -1; this.pose.birds = null; this.look.flood.mesh.visible = false; this.wall = null; if (!this.sending) this.off(); }
  shift(v) { super.shift(v); if (this.wall) { this.wall.x += v.x; this.wall.z += v.z; } if (this.pose.man) { this.manAt.elements[12] += v.x; this.manAt.elements[14] += v.z; } if (this.at0) { this.at0.x += v.x; this.at0.z += v.z; } for (const q of this.shells) { q.x += v.x; q.hx += v.x; q.z += v.z; q.hz += v.z; } if (this.pose.birds) { this.birdsAt.elements[12] += v.x; this.birdsAt.elements[14] += v.z; } }
  _river(x, z) { return Math.max(0, this.C.ground?.(x, z) ?? 0); }
  // Onto the stage and up out of the river: the film (or none: from a checkpoint), its name, the wide bar
  show(film = true) { this.S.name = NAME; this.S.stage = STAGE; this.tagUp = null; this.wake(!film); game.boss?.raise?.({ id: 'ferryman', F: this, film }); return this; }
  wake(quick = false) { if (!this.asleep) return; this.asleep = false; this.wokenT = 0; this.rise = 0; if (quick) this.rise = 0.6; const go = this.look.forest.go.value; go[0] = quick ? 6 : 0; this.look.birds.u.value.x = 0; hear('hullGroan', this.pos, 1, 6000, { lag: 0 }); hear('bossTear', this.pos, 0.7, 6000); if (!quick) { this._say('fwArrive', 2.4, 7); this._say('fwWing', 7.5, 5); this._say('fwCapt1', 12.5, 6); } this.said = 3; this.C.emit('ferryman:wake', this); }
  get risen() { return this.rise >= 1; }
  count(kind) { if (kind === 'engine') { let n = 0; for (const i of ENGINES) if (this.left?.[i]) n++; return n; } return super.count(kind); }
  get health() { if (!this.up) return 0; if (this.asleep) return 1; let have = 0, all = 0; for (const e of this.slots) { all += e.maxHp; have += this.left[e.fortI] ? Math.max(0, e.hp) : 0; } return have / all; }
  // which of its parts can be hit: nothing while it sleeps; a gun when it has come out from under its trees; a paddle house while its doors stand open; the lamp when he holds it up
  _open() {
    for (const e of this.slots) {
      const i = e.fortI, k = e.fort.kind; if (!this.left[i]) { e.alive = false; continue; }
      const can = !this.asleep && this.phase !== 'falling' && (k === 'turret' ? this.guns[TURRETS.indexOf(i)] > 0.6 : k === 'engine' ? this.doors[ENGINES.indexOf(i)] > 0.3 || (e.alive && this._chased(e)) : k === 'core' ? this.phase === 'open' && this.up2 > 0.85 : this.rise > 0.6);
      if (can === e.alive) continue; e.alive = can; if (can) { this._ride(e); this.hpWas[i] = e.hp; e.seeT = 0; } else { const C = this.C; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } }
    }
  }
  _chased(e) { for (const m of this.C.missiles) if (m.alive && m.target === e && m.pos.distanceToSquared(e.pos) < 4e6) return true; return false; }

  // ---------------------------------------------------------------- how it lies in the river
  _heights(dt) {
    const w = this._river(this.pos.x, this.pos.z); this.water += (w - this.water) * Math.min(1, dt * 0.5 || 1); const r = this.rise, t = this.age, k = r < 1 ? Math.pow(ease(r), 0.85) : 1, wakes = r < 1 && !this.asleep ? Math.sin(Math.PI * r) : 0;
    this.pos.y = this.water + SLEEP * SCALE * (1 - k) + (this.asleep ? 0 : 0.8 * Math.sin(t * 0.5)) + wakes * 1.6 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
    // (it heels to one side and the other as the water leaves it: that is what the trees do not survive. And before it throws the river it puts its bow up)
    const heel = wakes * (0.075 * Math.sin(r * 7.5 + 0.4)) + (this.asleep ? 0 : 0.006 * Math.sin(t * 0.37)), lift = 0.098 * ease(clamp(this.gather)) - 0.04 * this.slam; this.bank += (heel - this.bank) * Math.min(1, dt * 1.4 || 1); this.pitch += (lift + 0.02 * wakes - this.pitch) * Math.min(1, dt * (this.slam > 0 ? 6 : 1.8) || 1);
  }
  _place() { this.quat.setFromEuler(_e.set(this.pitch, this.heading, this.bank)); this.fwd.set(-Math.sin(this.heading), 0, -Math.cos(this.heading)); this.body.compose(this.pos, this.quat, this.size); this.inv.copy(this.body).invert(); this.halves[0].copy(this.body); this.halves[1].copy(this.body); this.level.compose(_a.set(this.pos.x, this.water, this.pos.z), _q.setFromEuler(_e.set(0, this.heading, 0)), this.size); }
  world(at, out) { return out.set(at[0], at[1], at[2]).applyMatrix4(this.body); }
  _fly(dt) {
    const wheels = this.count('engine'), legs = this.count('radar'), want = this.top * (this.risen ? 0.30 + 0.12 * wheels + 0.055 * legs : 0.25 * this.rise) * (this.gather > 0 ? 0.4 : 1); this.speed += (want - this.speed) * Math.min(1, dt * 0.2); const p = this.route[this.leg];
    if (p && this.risen) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z; this.heading = wrapPi(this.heading + clamp(wrapPi(Math.atan2(-dx, -dz) - this.heading), -0.014 * dt, 0.014 * dt)); if (dx * dx + dz * dz < 140 * 140) { if (this.leg + 1 < this.route.length) this.leg++; else { this.route.length = 0; if (!this.arrived) { this.arrived = true; this.C.emit('ferryman:arrive', this); } } } }
    this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed); this.pos.addScaledVector(this.vel, dt); this._heights(dt);
  }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    if (!this.busy) return; const st = this.look.state.value;
    if (this.asleep) { this.age += dt; this.dist = this.pos.distanceTo(this.C.player.pos); this._heights(dt); this._place(); this._touch(); this.shows(dt); return; }
    if (this.wokenT < 99) this._rising(dt); this.S.beams = this.rise > 0.7 ? FERRYMAN.beams : null; const blow = game.boss?.F === this ? game.boss.b : null, kind = blow?.B.kind; this.held = blow?.stage === 'gather'; this.gather = clamp(this.gather + (kind === 'flood' && blow.stage === 'gather' ? dt / 3.4 : -dt * 1.6)); if (this.slam > 0) this.slam = Math.max(0, this.slam - dt * 0.7);
    if (this.gap > 0) this.gap -= dt;
    super.update(dt); if (this.phase === 'none') return; this._shells(dt); this.shows(dt); if (this.wall) this._surge(dt); if (!this.up) return; this._open();
    for (const e of this.slots) { const i = e.fortI; if (!e.alive) continue; if (this.gap > 0 && e.fort.kind !== 'turret' && e.hp < this.hpWas[i]) { e.hp -= (this.hpWas[i] - e.hp) * 0.5; if (e.hp <= 0) { this.C._kill(e, 'missile'); continue; } } this.hpWas[i] = e.hp; }
    const n = this.phase === 'open' ? 2 : game.boss?.F === this ? Math.min(1, game.boss.now) : 0; if (n > this.step) { this.step = n; if (n === 1) { this._say('fwDoors', 3, 7); this.C.toast('Hit the wheels while a door is open', 'good'); } this.C.emit('ferryman:step', { step: n }); } void st;
  }
  // It gets up: the birds first, then the river falls out of it, the trees go, the fires come up, the pipes stand, the legs unfold, the guns come out
  _rising(dt) {
    const C = this.C, t = this.wokenT += dt, was = this.rise; this.rise = Math.min(1, this.rise + (t > 0.9 ? dt / RISES : 0)); const go = this.look.forest.go.value; if (go[0] >= 0 && t > 2.2) go[0] += dt; const d = this.dist;
    if (this.rise > 0.02 && this.rise < 0.98 && (this.boilT = (this.boilT ?? 0) - dt) <= 0) { this.boilT = 0.05; const a = Math.random() * 6.28, z = -Math.cos(a) * 204, s = Math.sin(a) > 0 ? 1 : -1; this.world([s * (wideAt(z) + 5 + rnd(3)), 0, z], _c); _c.y = this.water + 3; const big = 46 + 50 * Math.random(); C._spawn('puff', _c, s * Math.cos(this.heading) * 9 + rnd(6), 13 + Math.random() * 16, -s * Math.sin(this.heading) * 9 + rnd(6), 2.6 + Math.random() * 1.6, big * 0.4, big); }
    // (whole trees with their earth go into the river: it goes up where they strike)
    if (go[0] > 1.5 && go[0] < 15 && (this.fallsT = (this.fallsT ?? 0) - dt) <= 0) { this.fallsT = 0.16; const s = Math.random() < 0.5 ? 1 : -1, z = rnd(185); this.world([s * (wideAt(z) + 9 + rnd(4)), 0, z], _c); _c.y = this.water + 3; C._spawn('puff', _c, rnd(8), 24 + Math.random() * 16, rnd(8), 2.2, 9, 40 + 26 * Math.random()); if (Math.random() < 0.3 && d < 5000) hear('strikeNear', _c, 0.3, 900); }
    if (was < 0.25 && this.rise >= 0.25) hear('bossTear', this.pos, 1, 6000, { lag: 0 }); if (was < 0.55 && this.rise >= 0.55) hear('hullGroan', this.pos, 1, 6000, { lag: 0 }); if (d < 5000) game.rig?.knock?.(0.004 * Math.sin(Math.PI * this.rise));
    if (was < 0.93 && this.rise >= 0.93) { this.hot = true; this.said = 0; } const s = t - RISES - 0.9; TURRETS.forEach((q, i) => { if (s > COMES[i] - 3) { if (go[i + 1] < 0) go[i + 1] = 0; go[i + 1] += dt * 1.8; } this.guns[i] = clamp((s - COMES[i]) / 2.2); }); if (s > 16) { if (go[7] < 0) go[7] = 0; go[7] += dt; } if (s > 34) this.wokenT = 99;
  }
  // ---- the replay (src/great-tape.js): four numbers of its own are written down, and put back
  now(G, o) { G[o] = this.rise; let d = 0; for (let i = 3; i >= 0; i--) d = d * 16 + Math.round(this.doors[i] * 15); G[o + 1] = d; G[o + 2] = this.phase === 'open' || this.phase === 'falling' ? Math.min(this.standT, 60) : 0; G[o + 3] = this.asleep ? -1 : this.wall ? 100 + this.wall.t : this.wokenT; }
  then(G, a, b, v, dt) {
    const w = G[a + 3], mix = k => G[a + k] + (G[b + k] - G[a + k]) * v; this.S.name = NAME; this.pose.birds = null; this.rise = mix(0); let d = Math.round(G[a + 1]); for (let i = 0; i < 4; i++) { this.doors[i] = (d % 16) / 15; d = Math.floor(d / 16); } this.standT = mix(2); this.asleep = w < 0; this.water = this._river(this.pos.x, this.pos.z); this.gather = this.slam = this.gap = 0; this.held = false; this.step = 0; this.S.beams = this.rise > 0.7 ? FERRYMAN.beams : null;
    this.wokenT = w >= 100 ? 99 : w; const go = this.look.forest.go.value, t = this.wokenT, s = t - RISES - 0.9; if (w < 0) { go.fill(-1); this.look.birds.u.value.x = -1; this.guns.fill(0); } else { go[0] = Math.max(0, t - 2.2); TURRETS.forEach((q, i) => { go[i + 1] = Math.max(-1, (s - COMES[i] + 3) * 1.8); this.guns[i] = clamp((s - COMES[i]) / 2.2); }); go[7] = Math.max(-1, s - 16); this.look.birds.u.value.x = t < 28 ? t - dt : -1; }
    if (this.phase !== 'falling') { this.pose.man = null; this.pose.dead = false; } if (this.phase === 'armoured') this.up2 = this.lids = 0;
    if (w >= 100 && G[b + 3] >= 100) { const f = this.wall ?? this._wall; if (!this.wall) { const P = this.C.player.pos; f.way = Math.atan2(-(P.x - this.pos.x), -(P.z - this.pos.z)); f.x = this.pos.x; f.z = this.pos.z; f.y = this.water; this.wall = f; } f.t = mix(3) - 100 - dt; this._surge(dt); } else if (this.wall) { this.wall = null; this.look.flood.mesh.visible = false; }
  }
  // Doors, wheels, legs, pipes, lids, the old man: how they stand now (the replay asks for the same)
  shows(dt) {
    if (game.replay?.on && this.phase === 'falling') this._sunk();
    const L = this.look, st = L.state.value, r = this.rise, t = this.age, up = this.up; this.shedT += dt;
    st.x = this.asleep ? -400 : this.phase === 'falling' || this.hulk ? st.x : r < 1 ? -230 + 480 * smooth(0.22, 0.72, r) : 300; const hot = this.gap > 0 && this.phase === 'armoured'; st.y += ((hot ? 1.55 : 0.95 + 0.12 * Math.sin(t * 0.9) + 0.6 * this.gather) - st.y) * Math.min(1, dt * 1.5); st.z = 0.55 + 0.45 * smooth(60, 0, this.wokenT < 99 ? this.wokenT : 60); st.w = 33;
    const u0 = (this.breathT ?? 0) % (BREATH / 2), h0 = Math.floor((this.breathT ?? 0) / (BREATH / 2)); if (h0 !== this.half) { this.half = h0; this.side = this._toward(); }          // (it breathes toward him: the two doors on the side he is on; if both of these are gone, the others)
    const side = this.step > 0 && this.phase === 'armoured' && this.risen && !(this.gather > 0) && !this.held && u0 < BREATH * 0.28 ? this.side : 0; if (this.step > 0) this.breathT = (this.breathT ?? 0) + dt;
    let open = 0; for (let i = 0; i < 4; i++) { const there = this.left[ENGINES[i]], want = there ? (hot || side === HOUSES[i][1] ? 1 : 0) : 0.55; if (!game.replay?.on) this.doors[i] += clamp(want - this.doors[i], -dt / 2.6, dt / 2.2); this.wheels[i] = (this.wheels[i] + dt * (there && !this.asleep ? (hot ? 0.75 : 0.22) * Math.min(1, r) : 0.02) * (up ? 1 : 0)) % (Math.PI * 2); open = Math.max(open, this.doors[i]); } this.wide = open;
    const legs = smooth(0.52, 0.97, r); for (let i = 0; i < 4; i++) { const c = this.cranes[i], g = LEG[i], alive = this.left[CRANES[i]], u = (t * 0.085 + i * 0.27) % 1, plant = u < 0.62 ? -0.42 + 0.84 * u / 0.62 : 0.42 - 0.84 * ease((u - 0.62) / 0.38), lift = u < 0.62 ? 0 : Math.sin((u - 0.62) / 0.38 * Math.PI), w = this.lame ??= [0, 0, 0, 0];
      w[i] = alive ? 0 : Math.min(1, w[i] + dt * 0.45); c[0] = legs; const down = w[i] * w[i]; c[1] = g.turn + (g.fold - g.turn) * (1 - legs) + g.s * plant * 0.55 * legs * (1 - down); c[2] = (0.08 + 0.72 * legs + 0.14 * lift) * (1 - down) - 0.55 * down; c[3] = -2.9 + (2.9 - 1.98) * legs + 0.45 * lift * legs - 0.35 * down; }
    this.pipes = smooth(0.45, 1, r) * 1.0; const S = this.pose; S.pipes = this.pipes; S.lids = this.lids; S.up = this.up2;
    if (this.phase === 'open') { if (!game.replay?.on) { const w = this.standT; this.standT += dt; if (w < 10.4 && this.standT >= 10.4) this._say('fwPut', 0.2, 7); } this.lids = clamp(this.standT / 3.2); this.up2 = clamp((this.standT - 1.6) / 8.5); const s = this.swing, v = this.swingV ??= [0, 0]; const push = this.up2 > 0 && this.up2 < 1 ? 1 : 0.25; v[0] += (-s[0] * 1.7 - v[0] * 0.25 + push * 0.22 * Math.sin(t * 1.1)) * dt; v[1] += (-s[1] * 1.7 - v[1] * 0.25 + push * 0.16 * Math.sin(t * 0.83 + 1)) * dt; s[0] += v[0] * dt; s[1] += v[1] * dt; }
    // the forest, the birds and the water
    const f = L.forest, go = f.go.value; f.u.value.set(t % 1000, 1, (this.water - this.pos.y) * KM, this.bank); let some = false; for (let i = 0; i < 8; i++) if (go[i] < 34) some = true; S.leafy = some; if (L.birds.u.value.x >= 0) L.birds.u.value.x += dt; if (!game.replay?.on && go[0] > 34 && this.wokenT >= 99) for (let i = 0; i < 8; i++) if (go[i] >= 0) go[i] += dt;
    const pour = this.asleep ? 0 : r < 1 ? smooth(0.02, 0.16, r) : this.poured; if (r >= 1 && !this.asleep) this.poured = Math.max(0.12, (this.poured ?? 1) - dt / 60); else if (!this.asleep) this.poured = 1; L.waters.u.value.set(t % 600, up || this.phase === 'falling' ? pour : 0.05, 0, clamp(this.speed / 6)); L.waters.w.value = this.asleep ? 0 : smooth(0.02, 0.12, r) * smooth(0.55, 0.2, r); L.waters.v.value.set(this.wide, st.y, this.asleep ? 0 : r < 1 ? 1 : 0.55 + 0.25 * clamp(this.speed / 6) + 0.3 * this.slam, L.lights.value); L.waters.u.value.z = (this.pos.y - this.water) * KM;
  }
  _toward() { const x = _a.copy(this.C.player.pos).applyMatrix4(this.inv).x < 0 ? -1 : 1; let here = false; for (let i = 0; i < 4; i++) if (HOUSES[i][1] === x && this.left[ENGINES[i]]) here = true; return here ? x : -x; }
  // (in the first step it is not its doors he is after)
  afterWord() { return this.phase === 'armoured' && this.step < 1 ? 'Its guns are silent: go in now' : null; }
  // over its bar, in the second step: whether there is anything to hit just now
  telling() { if (this.phase !== 'armoured' || this.step !== 1 || !this.risen) return null; for (const i of ENGINES) if (this.slots[i].alive) return 'Its doors are open: hit the wheels'; return 'Its doors are shut: wait for it'; }
  // after its great blow (and when it has waited too long): the doors of the paddle houses open and the heat comes out
  _breathe(s = GAP) { if (this.phase !== 'armoured') { this.gap = s; return; } this.gap = s; this.ventT = 0; hear('hullGroan', this.pos, 0.8, 4000); this.C.emit('ferryman:doors', { open: true }); }
  // ---- what the stage asks: which blow now; that it has been fired; that it is over
  // (the river for whoever is low, the sky for whoever is high; and never the sky twice running: the second time he sees the river from above)
  nextBlow() { const P = this.C.player; return this.phase === 'open' ? 'lamp' : P.pos.y - this.water < 340 || this.lastBlow === 'sky' ? 'flood' : 'sky'; }
  // from however high he is he can be down in time: a second and a half to see it, and then no steeper than some twenty-five degrees
  blowWait(kind) { if (kind !== 'sky') return undefined; return clamp(1.9 + (this.C.player.pos.y - this.water - SKY.low) / 88, 5.2, 10.5); }
  // What it does as it gathers: the bell in its church tolls four times; for the river its bow comes up streaming and every bird of the bank goes up before him; for the sky the mortars go off along its back, one after the other, and
  // what they threw hangs over the river as red stars
  gathers(kind, t, wait) {
    const C = this.C, P = C.player; if (t < 0.1 && this.rang > 1) this.rang = 0; if (this.rang < 4 && t >= this.rang * 1.28) { this.rang++; toll(this.dist, 1, kind === 'line' ? 82 : 98); if (this.rang === 1) hear('bossGroan', this.pos, 1, 7000, { lag: 0, rate: 0.66 }); }
    if (kind === 'flood') {
      if (this.birdT !== 1 && t < 1) { this.birdT = 1; const f = C.flight ?? game.flight, x = P.pos.x + f.forward.x * 760, z = P.pos.z + f.forward.z * 760; this.birdsAt.compose(_a.set(x, Math.max(this.water, C.ground?.(x, z) ?? 0) - DECK * SCALE + 30, z), _q.setFromEuler(_e.set(0, f.heading ?? 0, 0)), this.size); this.pose.birds = this.birdsAt; this.look.birds.u.value.x = 0; hear('gulls', _a.set(x, P.pos.y, z), 1, 1500, { lag: 0, rate: 0.78 }); }
      if ((this.pourT = (this.pourT ?? 0) - 1 / 60) <= 0) { this.pourT = 0.045; const s = Math.random() < 0.5 ? 1 : -1, z = -196 + 90 * Math.random(); this.world([s * (wideAt(z) + 2), 4 + 18 * Math.random(), z], _c); C._spawn('puff', _c, rnd(6), -26 - 20 * Math.random(), rnd(6), 1.5 + Math.random() * 0.6, 14, 44 + 26 * Math.random()); }
    } else this.birdT = 0;
    if (kind === 'sky') { const n = Math.min(SHELLS, Math.floor((t - 0.5) / Math.max(0.12, (wait - 2.4) / SHELLS)) + 1); for (let i = 0; i < n; i++) if (this.shells[i].t < 0 || this.shells[i].t > 90) this._mortar(i, P); }
  }
  _mortar(i, P) {
    const q = this.shells[i], C = this.C, k = (i + 0.5) / SHELLS, z = -186 + 372 * k, s = i % 2 ? 1 : -1; this.world([s * 26, DECK + 14, z], _c); q.x = _c.x; q.y = _c.y; q.z = _c.z; q.t = 0; const a = i * 2.4, r = 260 + 900 * Math.sqrt(k); q.hx = (this.pos.x + P.pos.x) / 2 + Math.cos(a) * r; q.hz = (this.pos.z + P.pos.z) / 2 + Math.sin(a) * r; q.hy = this.water + SKY.low + 90 + 560 * ((i * 5) % SHELLS) / SHELLS;
    C._spawn('flash', _c, 0, 30, 0, 0.16, 70, 190); C._spawn('fire', _c, rnd(8), 60, rnd(8), 0.7, 20, 66); C._spawn('smoke', _c, rnd(6), 34, rnd(6), 3.4, 26, 96); hear('bigBoom', _c, 0.55, 3600, { lag: 0, rate: 0.8 + 0.03 * i }); game.rig?.knock?.(0.009 * clamp(1.6 - this.dist / 2600, 0.2, 1)); game.haptics?.pulse?.(0.7, 0.3, 90);
  }
  _shells(dt) {
    const b = game.boss?.F === this ? game.boss.b : null, burns = b?.B.kind === 'sky' && b.stage === 'fire'; for (let i = 0; i < SHELLS; i++) { const q = this.shells[i]; if (q.t < 0) continue; q.t += dt; if (q.t > 1.6) q.hy -= 7 * dt; if (burns && b.t > 0.05 + i * 0.13 || !b || b.B.kind !== 'sky') { q.t = -1; if (burns) this._bursts(_c.set(q.hx, q.hy, q.hz)); } }
  }
  // a shell over the river: a flash, a ball of fire that comes apart and rains down burning
  _bursts(p) {
    const C = this.C; hear('bigBoom', p, 0.6, 2600, { rate: 0.9 + 0.3 * Math.random() }); game.rig?.knock?.(0.012 * clamp(1.4 - p.distanceTo(C.player.pos) / 1500, 0.1, 1)); for (let i = 0; i < 8; i++) C._spawn('fire', _b.copy(p).add(_d.set(rnd(46), rnd(34), rnd(46))), rnd(30), -14 - 26 * Math.random(), rnd(30), 1.1 + Math.random() * 0.9, 34, 120);
    for (let i = 0; i < 3; i++) C._spawn('smoke', _b.copy(p).add(_d.set(rnd(50), rnd(20), rnd(50))), rnd(8), -4, rnd(8), 5, 60, 210);
  }
  _shellAt(q, out) { const u = clamp(q.t / 1.6), e = 1 - (1 - u) * (1 - u); return out.set(q.x + (q.hx - q.x) * e, q.y + (q.hy - q.y) * e, q.z + (q.hz - q.z) * e); }
  // the streaks they draw as they go up (boss.js lays them with its own)
  streaks(St, n) { for (const q of this.shells) if (q.t >= 0 && q.t < 1.7) { this._shellAt(q, _a); _b.set(q.hx - q.x, (q.hy - q.y) * 1.3, q.hz - q.z).normalize(); const k = 1 - q.t / 1.7; St.ray(n++, _d.copy(_a).addScaledVector(_b, -60 - 260 * k), _b, 60 + 260 * k, 7, 5 * k + 0.6, HOT); } return n; }
  watched(out) { const m = this.pose.man?.elements; if (m) return out.set(m[12], this.water, m[14]); this.world(STAND, out); out.y = this.water; return out; }
  canBlow() { return this.risen && !(this.gap > 0) && (this.phase === 'armoured' || this.up2 >= 1); }
  fired(kind, way) {
    const C = this.C; this.lastBlow = kind; this.rang = 9; if (kind === 'flood') { game.rig?.hit?.(0.04 * clamp(1.6 - this.dist / 2600, 0.2, 1)); hear('splashBig', this.pos, 1, 6000, { lag: 0, rate: 0.6 }); hear('bigBoom', this.pos, 1, 6000, { lag: 0, rate: 0.6 }); for (let i = 0; i < 5; i++) { this.world([rnd(50), 0, -170 - 40 * Math.random()], _c); _c.y = this.water + 3; C._geyser(_c, 3 + Math.random() * 2); } this.slam = 1; this.gather = 0; const w = this.wall = this._wall; w.t = 0; w.way = way; w.x = this.pos.x; w.z = this.pos.z; w.y = this.water; for (let i = 0; i < 26; i++) { const s = rnd(); this.world([s * 60, 0, -150 - 50 * Math.random()], _c); _c.y = this.water + 4; C._spawn('puff', _c, -Math.sin(way) * 40 + rnd(30), 46 + Math.random() * 50, -Math.cos(way) * 40 + rnd(30), 3.2 + Math.random(), 40, 150); } }
    if (kind === 'sky') { /* the bursts are the stage's */ }
  }
  blown() { this._breathe(GAP); }
  // the wall goes out over the river and the trees
  front(t) { return 190 + FLOOD.speed * t; }
  _surge(dt) {
    const w = this.wall, C = this.C; w.t += dt; w.out = this.front(w.t); w.much = smooth(0, 0.35, w.t) * smooth(FLOOD.reach + 900, FLOOD.reach - 200, w.out); w.high = FLOOD.high * (1 - 0.32 * clamp(w.out / FLOOD.reach)); this.look.flood.put(w.x, w.y, w.z, w.way, w.out, w.high, w.much, this.age);
    if ((w.sprayT = (w.sprayT ?? 0) - dt) <= 0 && w.much > 0.3) { w.sprayT = 0.035; const P = C.player.pos, at = Math.atan2(-(P.x - w.x), -(P.z - w.z)), a = w.way + clamp(wrapPi(at - w.way) + rnd(0.5), -FLOOD.arc, FLOOD.arc), r = w.out + 0.3 * w.high; _c.set(w.x - Math.sin(a) * r, w.y + w.high * (0.75 + 0.3 * Math.random()), w.z - Math.cos(a) * r); C._spawn('puff', _c, -Math.sin(a) * 210, 16 + Math.random() * 20, -Math.cos(a) * 210, 1.6 + Math.random(), 22, 80 + 40 * Math.random()); }
    if (w.out > FLOOD.reach + 900) { this.wall = null; this.look.flood.mesh.visible = false; }
  }

  // ---------------------------------------------------------------- losing what it is made of
  lose(e, how, by = null) {
    const i = e.fortI, k = e.fort.kind, C = this.C; this.left[i] = false; super.lose(e, how, by); if (this.phase === 'falling') return;
    if (k === 'turret') { const g = this.look.forest.go.value, q = TURRETS.indexOf(i) + 1; if (g[q] < 0) g[q] = 0; } if (k === 'radar') hear('hullGroan', e.pos, 0.8, 3000);
    if (k === 'engine') { const s = Math.sign(e.fort.at[0]); hear('bossGroan', this.pos, 0.8, 5000); for (let n = 0; n < 12; n++) C._spawn('fire', _c.copy(e.pos).add(_a.set(rnd(30), rnd(40), rnd(30))), s * Math.cos(this.heading) * (30 + 50 * Math.random()), 10 + Math.random() * 50, -s * Math.sin(this.heading) * (30 + 50 * Math.random()), 1.4 + Math.random(), 20, 66); const left = this.count('engine'); if (left === 2) this._say('fwCapt2', 1.2, 6); if (!left) this.stand(); }
  }
  // All four wheels have stopped: the deck parts, and what it was built round stands up
  stand(quick = false) {
    if (this.phase !== 'armoured') return; this.gap = 0; super.unfold(); const core = this.slots[CORE]; core.alive = false; if (this.C.target === core) { this.C.target = null; this.C.lock = 0; this.C.locked = false; } this.standT = quick ? 20 : 0; this.lids = this.up2 = quick ? 1 : 0; this.swingV = [0, 0]; this.C.emit('ferryman:stands', this); if (quick) return;
    hear('bossTear', this.pos, 1, 8000, { lag: 0 }); hear('bossHorn', this.pos, 0.9, 8000);
    // (seen from low before him, whoever he is after meanwhile: the eye goes up with him)
    const G = game.boss; if (G?.F === this && G.glimpse && !G.film) { for (let i = this.burning.length - 1; i >= 0; i--) if (this.burning[i].at[2] > 10) this.burning.splice(i, 1); const eye = this.world(SEEN[0], new THREE.Vector3()); const at = this.seen ??= new THREE.Vector3(); this.world([0, DECK + 8, STAND[2]], at); if (G.glimpse({ s: 9.8, eye, at, fov: 62, hold: { bow: 34, up: 300, fills: 0.5, aim: 235 } })) this.watch = at; }
  }
  torn(n) { super.torn(n); if (n === 2) for (let i = 0; i < 10; i++) this.pops.push({ t: 0.2 + i * 0.16, at: [(i % 2 ? 1 : -1) * 30, DECK + 4, 74 + i * 11], half: 0, k: 2.2 }); }
  _break(how, by) { super._break(how, by); this.nextBoom = 1.2; this.boomAt = 1.6; this.at0 = this.pos.clone(); this.pose.man = null; this.gap = 0; this.wall = null; this.look.flood.mesh.visible = false; for (let i = this.burning.length - 1; i >= 0; i--) if (this.burning[i].at[2] > 10) this.burning.splice(i, 1); }          // (no smoke between the eye and the one who is left standing)
  // Its end: the lamp first; a breath of dark; then fire from the bow to the stern, the hull settles by the head across the river and lies there. The stone man goes down with it to his knees, and stands
  _falling(dt) {
    const C = this.C, t = this.fallT += dt, L = this.look, k = clamp((t - 2) / (FALLS - 3)), run = clamp((t - 3.3) / 8.4), water = this.water = this._river(this.pos.x, this.pos.z); this.speed *= Math.exp(-dt * 0.5); this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed); this.pos.addScaledVector(this.vel, dt); const sink = ease(k); this.pitch = 0.045 * sink; this.bank = this.rollTo * 0.10 * ease(clamp((t - 3) / 9)) + 0.004 * Math.sin(t * 9) * (1 - k); this.pos.y = water - 44 * SCALE * Math.pow(k, 1.35);          // (by the stern: the high wall behind him goes under, and he stands free of it)
    this._place(); void L; this._sunk();
    if (t - dt < 1.9 && t >= 1.9) { this.world(LAMP, _c); C._spawn('flash', _c, 0, 0, 0, 0.3, 60, 210); for (let i = 0; i < 6; i++) C._spawn('fire', _b.copy(_c).add(_a.set(rnd(9), rnd(9), rnd(9))), rnd(16), -8 - 14 * Math.random(), rnd(16), 0.8 + 0.5 * Math.random(), 12, 34); for (let i = 0; i < 46; i++) C._spawn('bit', _c, rnd(50), 4 + 46 * Math.random(), rnd(50), 2.4 + Math.random() * 1.8, 2.2, 0.7); hear('strikeNear', _c, 1, 3000); hear('bossTear', _c, 0.9, 5000, { lag: 0 }); }
    if (run > 0 && run < 1 && (this.popT -= dt) <= 0) { this.popT = 0.2; const z = 58 - 252 * run + rnd(12),          // (from his feet to its bow: the smoke round him has drawn off when he is looked at)
         s = Math.random() < 0.5 ? 1 : -1, w = wideAt(z); C.explode(this.world([s * w * (0.3 + 0.75 * Math.random()), 6 + Math.random() * 40, z], _c), 3.2 + Math.random() * 3); if (Math.random() < 0.55) { this.world([s * (w + 8), 0, z], _c); _c.y = water + 3; C._geyser(_c, 2 + Math.random() * 1.6); } }
    if (t >= this.nextBoom) { this.nextBoom = t < 9 ? 10.4 : 1e9; this._air(); hear('bigBoom', this.pos, 1.5, 7000); if (t > 9) for (let i = 0; i < 7; i++) C.explode(this.world([rnd(44), 30 + rnd(14), -190 + i * 27], _c), 6 + Math.random() * 3); }
    if (t - dt < 12.2 && t >= 12.2) toll(this.dist, 0.9, 98);          // (the bell once more, by itself)
    if (t > 1.5 && (this.boilT = (this.boilT ?? 0) - dt) <= 0) { this.boilT = 0.05; const a = Math.random() * 6.28, z = t > 6 ? -204 + 220 * Math.random() : -Math.cos(a) * 204, s = Math.sin(a) > 0 ? 1 : -1; this.world([s * (wideAt(z) + 6), 0, z], _c); _c.y = water + 3; C._spawn('puff', _c, rnd(9), 12 + 26 * Math.random() * (1 - 0.5 * k), rnd(9), 3 + Math.random(), 34, 110); }
    this._burn(dt); for (const b of this.burning) if (this.world(b.at, _d).y < water + 2) { this.burning.splice(this.burning.indexOf(b), 1); break; }
    if (t < FALLS) return; this._air(); this.hulk = true; for (const z of [-120, 30, 150]) C.scars?.add?.(this.world([rnd(20), DECK, z], _c), water, 60, 1, 900); this._over();
  }
  // where the old man stands as the ship leaves him: upright, sinking to his knees in the river
  _sunk() {
    const t = this.fallT; if (!this.pose.man) { this.manFrom ??= new THREE.Matrix4(); this.manFrom.multiplyMatrices(this.body, this.look.stood(1, _m)); this.pose.man = this.manAt; this.up2 = this.lids = 1; }
    this.look.lights.value = t < 1.9 ? (Math.random() < 0.6 ? 1 : 0.15) : 0; this.lit = 0; this.pose.dead = t > 1.9; this.look.lampOn.value = t < 1.9 ? 1.15 + 1.1 * t * t : t < 2.6 ? 3 * (2.6 - t) / 0.7 : -0.85 * smooth(5, 11, t);          // (the sky grows pale behind him: hewn stone takes it first)
    this._man(clamp((t - 2) / (FALLS - 4)));
  }
  _man(k) { const e = ease(k), from = this.manFrom, q = _q.setFromRotationMatrix(_m.extractRotation(from)), to = new THREE.Quaternion().setFromEuler(_e.set(0, this.heading, 0)); _a.setFromMatrixPosition(from); _a.y += (this.water - 33 * SCALE - _a.y) * e; q.slerp(to, e); this.manAt.compose(_a, q, _b.setScalar(1.22 * SCALE)); }

  // ---------------------------------------------------------------- drawing
  draw(camera) {
    if (!this.busy && !this.hulk) { this.look.hide(); return; } this.out += ((this.lampsOut ? 1 : 0) - this.out) * 0.12; if (this.up) this.look.lights.value = this.lit = this.asleep ? 0 : (1 - (this.dark || 0)) * (1 - this.out); else if (this.hulk) this.look.lights.value = 0;
    if (this.watch) { const G = game.boss; if (!G?.film?.glimpse) this.watch = null; else { const k = clamp(this.up2); this.world([-3 * k, DECK + 8 + 66 * ease(k), STAND[2] - 8 * k], _c); this.watch.lerp(_c, 0.12); const u = ease(clamp(this.standT / 9.8)), a = SEEN[0], b = SEEN[1], w = this._sw ??= [0, 0, 0]; for (let i = 0; i < 3; i++) w[i] = a[i] + (b[i] - a[i]) * u; this.world(w, G.film.eye); } }
    this.pose.near = camera.position.distanceTo(this.pos) < 5200; this.look.draw(this.halves, this.pose);
  }
  glow(S, cam, now) {
    if (!this.busy) return; this.aloft?.(S, cam, now); const d = this.pos.distanceTo(cam), C = this.C, up = this.up; if (this.asleep) return;
    for (let i = this.burning.length - 1, n = 0; i >= 0 && n < 5; i--) { const b = this.burning[i], W = C.ribbons.wind, t = this.age - b.since, hot = t < 14 ? 1 : 0.55; n++; C.scars.place(S, this.world(b.at, _a), 9, 0, hot, (b.at[0] * 0.013 + b.at[2] * 0.007 + 9) % 1, t, 1e6, 34, 46, 22, (hot === 1 ? 150 : 110), W.x, W.z, this.water, cam, now, 60); }
    // soot out of the pipes, lit from below; from ten kilometres it says where it is
    if (up && this.pipes > 0.9) { const B = C.scars?.bodies, W = C.ribbons?.wind; if (B && W) for (const i of [6, 9]) { const [x, z, h] = PIPES[i]; this.world([x, DECK + h, z], _a); B.add(S, _a.x, _a.y, _a.z, 0.13 * i, this.age + 60, 1e6, 60, 760, 9, 130, 0.06, 0, 0, 0.9, W.x, W.z, this.water); } }
    if (up && this.lit > 0.2) for (let i = 0; i < 4; i++) { const k = this.doors[i] * (this.left[ENGINES[i]] ? 1 : 0.35); if (k < 0.05) continue; const [z, s] = HOUSES[i], f = 0.85 + 0.15 * Math.sin(now * 7 + i * 2); this.world([s * (FRONT.x - 2), 18, z], _a); S.add(_a, Math.max(70 * k, d * 0.003), 2.6 * k * f, 0.72 * k * f, 0.12 * k * f, 0, 0, 0); }
    for (const q of this.shells) if (q.t >= 0) { this._shellAt(q, _a); const k = 0.75 + 0.25 * Math.sin(now * 19 + q.hx), e = _a.distanceTo(cam), l = clamp((e - 60) / 260); if (l > 0) { S.add(_a, Math.min(16, 0.05 * e) * k + e * 0.0045, 10 * k * l, 2.6 * k * l, 0.7 * k * l, 0, 0, 0); S.add(_a, Math.min(70, 0.16 * e) + e * 0.018, 0.5 * k * l, 0.11 * k * l, 0.03 * k * l, 0, 0, 0); } }
    if (up) this.look.lampOn.value = 0;
    // the lamp: by the time he stands it is the brightest thing in the country
    if (this.up2 > 0.35 && up) { const e = this.slots[CORE], b = game.boss?.b, q = b?.B.kind === 'line' ? clamp(b.t / b.wait) : 0, low = this.gap > 0 ? 0.55 : 1, k = (0.86 + 0.14 * Math.sin(now * 3.1)) * smooth(0.35, 1, this.up2) * low * (1 + 1.6 * q); this._lampAt(_a); S.add(_a, Math.max(44 * k, d * 0.0075), 7 * k, 4.4 * k, 1.7 * k, 0, 0, 0); if (d > 500) S.add(_a, Math.max(120 * k, d * 0.02), 1.0 * k, 0.55 * k, 0.18 * k, 0, 0, 0); this.look.lampOn.value = 1.15 * k; if (e.alive) e.pos.copy(_a); }
    if (up && this.lit > 0.3 && this.rise > 0.5) { this._rows(S, cam, now, d); if (!game.boss?.film) this._wanted(S, cam, now, d); if ((now * 0.6) % 1 < 0.14) for (const [z, s] of HOUSES) for (const q of [-1, 1]) { this.world([s * 63.4, 71, z + q * 24.4], _a); S.add(_a, Math.max(4, d * 0.0018), 13, 2.0, 1.2, 0, 0, 0); } if (this.rise > 0.5) { this.world(LAMPS.top, _a); S.add(_a, Math.max(7, d * 0.0022), 7, 4.8, 2, 0, 0, 0); } }
  }
  _lampAt(out) { out.setFromMatrixPosition(this.look.lampAt); _d.set(0, -20 * 1.22 * SCALE, 0).applyQuaternion(_q.setFromRotationMatrix(_m.extractRotation(this.look.lampAt))); return out.add(_d); }
}
void deckAt; void wrapPi; void _one;
// One of them for the whole game, made when it is first wanted; and the short way: `combat.spawnFerryman(o)`: there, awake and on the stage (film: true for the film)
export const ferryman = C => { C.ferryman ??= new Ferryman(C); C.spawnFerryman ??= (o = {}) => { const F = C.ferryman.send(o); if (o.asleep) return F; if (!o.bare) F.show(!!o.film); return F; }; return C.ferryman; };
