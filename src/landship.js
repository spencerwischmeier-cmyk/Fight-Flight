// Old Patience, the third act's boss (docs/BOSSES.md): a town on sixteen tracks, a kilometre long, that crosses the salt at a walking pace and does not stop for anybody.
// Everything about her that is a number is in the table below; where her parts stand is `PARTS` in src/landship-shape.js.
export const OLD = {
  name: 'Old Patience', line: 'A thousand meters, sixteen tracks, forty years', scale: GROWN, long: 360 * GROWN, high: 95 * GROWN,
  speed: 6.4,                     // m/s, unless whoever sends her says otherwise; with one engine two thirds of it, with none she creeps on
  // the fight, in three steps (numbers of PARTS): what guards her, what drives her, what she is
  steps: [{ id: 'guns', name: 'Her guns and cranes', parts: [0, 1, 2, 3, 6, 7] }, { id: 'engines', name: 'Her engine houses', parts: [12, 13], behind: [8, 9, 10, 11] }, { id: 'furnace', name: 'Her furnace', parts: [14] }],
  armour: { turret: 78, launcher: 95, radar: 150, crane: 84, plate: 66, engine: 115, core: 320 },
  mend: { easy: 46, normal: 36, hard: 28 },          // seconds a crane needs to hang a plate up again
  // the great blow: the main gun gathers light for `gather` seconds, follows him for the first `lay` of them and then stands still; along that line, `wide` to each side, nothing is spared for `burns`
  // seconds. It cannot look further round than `arc` from the bow (radians), nor lower than along her own flank. Then for `gap` seconds her guns are silent, her doors open to let the heat out, and
  // what strikes her does `weak` times as much. (With only her furnace left she gathers again after `rage` seconds, and then the doors stay open for `vent`; and if he keeps where the gun cannot look, she has to let the heat out all the same)
  blow: { first: 20, every: { easy: 40, normal: 33, hard: 27 }, last: { easy: 17, normal: 14, hard: 12 }, from: 5200, gather: 5, lay: 2.7, slew: 0.5, arc: 1.3, reach: 8000, wide: 110, burns: 1.5, hurts: { easy: 45, normal: 64, hard: 80 }, gap: 13, vent: 25, weak: 1.8, rage: 5 },
  sinks: 24, near: 5600,          // seconds she takes to go through the salt; nearer than this to the camera she is drawn in full (m)
};
// She is one of the great ships (src/fortress.js has the small guns, the locks and what touches her; src/cruiser.js what a ship on the flat does), and is taken apart from outside inward:
//   the plates hang before the two engine houses: while one is up its engine cannot be hit at all; with both of a house's plates gone it lies open;
//   the cranes hang a lost plate up again, one after another, as long as they stand;
//   with both engines gone she still creeps on, and the furnace between them is all she has: its armour doors open only while the main gun cools;
//   when that goes she breaks through the crust of the salt.
// She takes the cruiser's place in the fight while she is there (`C.cruiser`, and its and the submarine's places for parts), and gives it back: nothing in src/combat.js knows of her.
// News: 'patience' (she is there), 'patience:part', 'patience:phase', 'patience:plate' (a crane has put one back), 'patience:bare' (an engine lies open), 'patience:step' ({ step }),
//   'patience:blow' ({ stage: 'gather' | 'fixed' | 'fire' | 'over', h, v (which way, in the world), hit }), 'patience:arrive', 'patience:down'.
// For the stage (src/boss.js): `health` 1 to 0, `step` 0 to 2, `blowing` ({ t, fixed, h, v } or null), `gap` (seconds left in which she is weak), `doors` 0 to 1, pos, fwd, vel, dist.
import * as THREE from 'three';
import { game } from './game.js';
import { Fortress, FORT, FORT_PARTS } from './fortress.js';
import { Cruiser, CRUISER_PARTS } from './cruiser.js';
import { SUB_PARTS } from './submarine.js';
import { PARTS, CORE, LAMPS, GUN, MUZZLE, GROWN, solid } from './landship-shape.js';
import { LandshipMeshes } from './landship-look.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a)), by = (o, C) => o[C.level?.id] ?? o.normal;
const hear = (name, pos, gain = 1, ref = 2600, more) => { try { return game.sound?.play?.(name, { pos, gain, ref, ...more }) ?? null; } catch (e) { return null; } };
// (the bosses' own sounds, heard at once, for they are a warning; before they are fetched the fight's)
const NOW = { lag: 0 };
const cry = (name, other, pos, gain, ref = 9000) => hear(name, pos, gain, ref, NOW) ?? hear(other, pos, gain, 4000);
// (worth: nothing opens by itself: this file says when)
const K = OLD.scale, A = OLD.armour, part = (k, id, o) => ({ ...FORT[k], id: 'patience-' + id, worth: 0, ...o, radius: o.radius * K });
export const KINDS = {
  turret: part('turret', 'turret', { name: 'Gun', many: 'guns', armour: A.turret, score: 220, radius: 16, blast: 2.4, gunRange: 2000, gunEvery: 0.16, flakRange: 4200, flakEvery: 2.8 }),
  launcher: part('launcher', 'launcher', { armour: A.launcher, radius: 13, mslMin: 1800, mslRange: 6500, mslEvery: 18 }),
  radar: part('radar', 'bridge', { name: 'Bridge', many: 'bridges', tag: 'BRIDGE', armour: A.radar, score: 400, radius: 17, blast: 2.6 }),
  crane: part('radar', 'crane', { name: 'Crane', many: 'cranes', tag: 'CRANE', armour: A.crane, score: 300, radius: 19, blast: 1.8 }),
  plate: part('radar', 'plate', { name: 'Armour plate', many: 'plates', tag: 'PLATE', armour: A.plate, score: 150, radius: 24, blast: 1.9 }),
  engine: part('engine', 'engine', { name: 'Engine house', many: 'engine houses', tag: 'ENGINE', armour: A.engine, score: 600, radius: 22, blast: 4 }),
  core: part('core', 'furnace', { name: 'Furnace', many: 'furnaces', tag: 'FURNACE', armour: A.core, score: 2000, radius: 16, blast: 5 }),
};
// What the stage of the bosses is told (src/boss.js, the form of its BOSSES): the three notches of the wide bar, the film of her coming (shots in her own half length: right, up, back of her middle on the
// ground), and that her great blow is her own. It is hers only from `show` on: until then the world may change before she is seen (`omen`).
const hurt = (L, list) => { let have = 0, all = 0; for (const i of list) { const e = L.slots[i]; all += e.maxHp; if (L._stands(i)) have += PARTS[i].kind === 'engine' && !e.alive ? e.maxHp : Math.max(0, e.hp); } return all ? have / all : 0; };
const STAGE = {
  name: OLD.name, line: OLD.line, music: 'patience', half: [55 * K, OLD.high, OLD.long / 2], mid: 44 * K, loop: 'tracksLoop', station: { bow: 52, up: 165, fills: 0.48 }, shape: 'box',          // (station: where the film gives him his aircraft back: near enough to be afraid, far enough to turn)
  tint: [1.9, 1.45, 1.05], blow: { own: true, first: OLD.blow.first, every: OLD.blow.every.normal },
  steps: [{ left: L => hurt(L, OLD.steps[0].parts) }, { left: L => L.lostE.size === 2 ? 0 : hurt(L, ENGINES) * 0.6 + hurt(L, PLATES) * 0.4 }, { left: L => L.up ? L.phase === 'open' ? Math.max(0.01, L.slots[CORE].hp / L.slots[CORE].maxHp) : 1 : 0 }],
  film: [{ s: 3.6, from: [0.44, 0.035, -1.55], to: [0.41, 0.05, -1.18], look: [0, 0.30, -0.35], fov: 62 }, { s: 2.6, from: [0.50, 0.30, 0.30], to: [0.50, 0.34, -0.25], look: [0, 0.24, -0.45], fov: 58 }, { s: 3.4, his: true, back: 900, up: 34, fill: 0.86 }],
  short: [{ s: 3, his: true, back: 900, up: 34, fill: 0.86 }],
};
// (where she bursts as a step falls: from bow to stern along her decks)
const TEAR = [[28, 44, -120], [-30, 46, -60], [26, 58, -10], [-28, 50, 40], [30, 52, 90], [-24, 46, 150]];
export const PATIENCE = {
  scale: K, stage: null, beams: [[-13, 92, -44], [13, 92, -44], [-40, 42, 150], [40, 42, 150]],          // (beams: her searchlights, the two on the bridge look for him)
  name: OLD.name, news: 'patience', parts: PARTS, core: CORE, kinds: KINDS, lines: {}, solid, opens: 1e9, guns: { easy: 1, normal: 2, hard: 3 }, pay: 1200, reach: 215 * K, muzzle: [46 * K, 5.4 * K],
  say: { found: `${OLD.name}: take her apart`, open: 'Only the furnace is left', falls: 'The salt is breaking under her', down: `${OLD.name} is gone`, bare: 'FURNACE' }, make: (far, many) => new LandshipMeshes(far, many),
};
const of = kind => PARTS.map((p, i) => i).filter(i => PARTS[i].kind === kind), PLATES = of('plate'), CRANES = of('crane'), ENGINES = of('engine'), TRAIL = 16;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');

export class Landship extends Cruiser {
  constructor(combat) {
    const E = combat.enemies; super(combat, combat.jet.far, (s, n) => combat._many(s, n), E.slice(-FORT_PARTS - CRUISER_PARTS - SUB_PARTS, -FORT_PARTS), PATIENCE);
    this.plateT = PLATES.map(() => 0); this.craneNow = CRANES.map(() => [0, 0]); this.lostE = new Set(); this.kept = []; this.veiled = false; this.hpWas = PARTS.map(() => 0); this.gunNow = [0, 0.06, 0]; this.blowing = null; this._blow = { t: 0, fixed: false, h: 0, v: 0, hit: false, from: new THREE.Vector3(), way: new THREE.Vector3() }; this.scale ??= K; this.size ??= new THREE.Vector3(K, K, K); this.off();
  }
  // Into the cruiser's place, and out of it again
  take() {
    const C = this.C; if (C.cruiser === this) return; this.lent = C.cruiser; C.cruiser?.clear?.(); C.submarine?.clear?.(); this.slots.forEach((e, i) => { e.fort = this.S.parts[i]; e.own = this; e.fortI = i; e.box = 0; }); C.cruiser = this;          // (no small square on any part of her: what can be hit carries a light, see `glow`)
    if (!this.shown && C.jet?.scene) { this.shown = true; C.jet.scene.add(...this.meshes); }
  }
  off() { const C = this.C; if (C.cruiser === this) { this.clear(); this.look.hide(); C.cruiser = this.lent; } for (const x of [C.cruiser, C.submarine]) if (x?.S && x !== this) x.slots.forEach((e, i) => { e.fort = x.S.parts[i]; e.own = x; e.fortI = i; e.box = 2600 * (x.scale ?? 1); }); }
  _say() {}
  // Onto the stage: the film of her coming (or none, from a checkpoint), her name, the wide bar. Without a stage nothing happens
  show(film) { this.veil(false); this.S.stage = STAGE; game.boss?.raise?.({ id: 'patience', F: this, film }); }
  // Not known for what she is yet: no mark on her, no lock, and no name on the display; she is a hill that has lamps on it. (Outside her own step her parts say they are not alive: the display and the locks ask that)
  veil(on) { this._back(); this.veiled = on; this.S.name = on ? 'Unknown' : OLD.name; this.tagUp = null; if (on) this._away(); }
  _away() { for (const e of this.slots) if (e.alive) { e.alive = false; this.kept.push(e); this._forget(e); } }
  _back() { for (const e of this.kept) e.alive = true; this.kept.length = 0; }
  _stands(i) { const e = this.slots[i], k = PARTS[i].kind; return e.alive || k === 'engine' && !this.lostE.has(i); }
  // a step has fallen: she bursts from bow to stern
  torn() { for (let i = 0; i < TEAR.length; i++) this.pops.push({ t: 0.05 + 0.16 * i, at: TEAR[i], half: 0, k: 1.7 }); }
  due() { return false; }
  // o: x, z, heading (degrees), route, speed (m/s); gone: the numbers of parts that are gone already (a checkpoint)
  send(o = {}) {
    this.S.stage = null; this.look.build(); this.lostE.clear(); Fortress.prototype.send.call(this, { speed: OLD.speed, loop: false, radio: false, ...o, y: 0 }); this.height = 0; this.list = 0; this.sink = 0; this.route.forEach(p => { p.y = 0; }); this.plateT.fill(0); this.craneNow.forEach(c => { c[0] = 0; c[1] = 0; }); this.mend = 0; this.mended = 0;
    this.blowT = OLD.blow.first; this.blowing = null; this.gap = 0; this.burnT = 0; this.doors = 0; this.blows = 0; this.gunNow[0] = 0; this.gunNow[1] = 0.06; this.gunNow[2] = 0; this.step = 0; this.floor0 = null; this.dark = 0; this.looks = false; this.worn = 1;          // (worn: what strikes her does so many times as much: src/mission-patience.js, the longer it takes him)
    for (const i of ENGINES) this.slots[i].alive = false; for (const i of o.gone ?? []) { const e = this.slots[i]; e.alive = false; this.look.life.value[e.fort.tag] = 0; if (e.fort.kind === 'plate') this.plateT[PLATES.indexOf(i)] = 1; else if (e.fort.kind === 'crane') this.craneNow[CRANES.indexOf(i)][1] = 1; else this.burning.push({ at: e.fort.nozzle ?? e.fort.at, half: 0, since: -99 }); if (ENGINES.includes(i)) this.lostE.add(i); }
    this._bare(true); this._ground(); this._place(); for (let i = 0; i < this.slots.length; i++) { this._ride(this.slots[i]); this.hpWas[i] = this.slots[i].hp; } this.dist = this.pos.distanceTo(this.C.player.pos); if (this.lostE.size === 2) this._last(); this._steps(true);
    // (her shadow, the lanes of broken salt behind her, a mile of dust, the paler air she stands against: the great land's, `giant` in docs/AREAS.md; without it the dust in `glow` stands in)
    this.giant?.end?.(); this.giant = game.areas?.up?.giant?.({ long: OLD.long, wide: 110 * K, high: OLD.high, tracks: 96 * K, dust: 1 }) ?? null; this.ownShade = !!this.giant; return this;          // (ownShade: her shadow is cast already, the stage need not)
  }
  get lost() { const out = []; if (this.veiled) return out; this.slots.forEach((e, i) => { if (i === CORE) return; if (ENGINES.includes(i) ? this.lostE.has(i) : !e.alive) out.push(i); }); return out; }
  // an engine is there though its plates hide it: `alive` says only whether it can be hit
  count(kind) { if (kind === 'engine') return 2 - (this.lostE?.size ?? 0); return super.count(kind); }
  covered(house) { let n = 0; for (const i of PLATES) if (this.slots[i].alive && PARTS[i].house === house) n++; return n; }
  get health() { if (!this.up) return 0; if (this.veiled) return 1; let have = 0, all = 0; for (let i = 0; i < this.slots.length; i++) { const e = this.slots[i], k = PARTS[i].kind; all += e.maxHp; have += k === 'core' ? Math.max(0, e.hp) : k === 'engine' ? (this.lostE.has(i) ? 0 : e.alive ? Math.max(0, e.hp) : e.maxHp) : e.alive ? Math.max(0, e.hp) : 0; } return have / all; }
  // which engines lie open now
  _bare(quiet) { for (const i of ENGINES) { const e = this.slots[i], open = !this.lostE.has(i) && this.covered(PARTS[i].house) === 0; if (open === e.alive) continue; e.alive = open; this.hpWas[i] = e.hp; if (!open) this._forget(e); if (open && !quiet) { this.C.toast('An engine house lies open', 'good'); this.C.emit('patience:bare', { house: PARTS[i].house }); } } }
  _forget(e) { const C = this.C; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } }
  _steps(quiet) { const n = this.lostE.size === 2 ? 2 : OLD.steps[0].parts.some(i => this.slots[i].alive) ? 0 : 1; if (n === this.step) return; this.step = n; if (!quiet) this.C.emit('patience:step', { step: n }); }
  // Both engines are gone: the furnace is all there is, and its doors open while the gun cools: so the first thing she does is to fire once more, at him, with all she has left
  _last() { this.unfold(); for (let i = this.burning.length - 1; i >= 0; i--) if (!ENGINES.some(e => (PARTS[e].nozzle ?? PARTS[e].at) === this.burning[i].at)) this.burning.splice(i, 1); this.gap = 0; this.blowing = null; this.blowT = OLD.blow.rage; }

  update(dt) { this._back(); this._go(dt); if (this.veiled && this.up) this._away(); }
  _go(dt) {
    if (!this.busy) return; const C = this.C; this.giant?.move?.(this.pos.x, this.pos.y, this.pos.z, this.fwd.x, this.fwd.z, dt); this.dark = (this.gap > 0 || this.looks) && this.up ? 1 : 0;          // (while the gun cools her others are silent: Fortress asks for it. looks: they have somebody else to shoot at)
    Fortress.prototype.update.call(this, dt); if (!this.up) return; this._cranes(dt); this._gun(dt);
    for (let k = 0; k < PLATES.length; k++) if (!this.slots[PLATES[k]].alive && this.plateT[k] < 1) this.plateT[k] = Math.min(1, this.plateT[k] + dt / 3);
    // weak: what strikes her in the gap does more
    for (let i = 0; i < this.slots.length; i++) { const e = this.slots[i]; if (!e.alive) continue; const more = (this.gap > 0 ? OLD.blow.weak : 1) * this.worn; if (more > 1 && e.hp < this.hpWas[i]) { e.hp -= (this.hpWas[i] - e.hp) * (more - 1); if (e.hp <= 0) { C._kill(e, 'missile'); continue; } } this.hpWas[i] = e.hp; }
    // the furnace's doors, and what can be hit through them
    const open = this.gap > 0; this.doors += clamp((open ? 1 : 0) - this.doors, -0.8 * dt, 0.7 * dt); if (this.phase === 'open') { const e = this.slots[CORE], can = this.doors > 0.3 || (e.alive && this._chased(e)); if (e.alive !== can) { e.alive = can; if (can) { this._ride(e); this.hpWas[CORE] = e.hp; if (!C.picked || !C.target) { C.target = e; C.lock = 0; C.locked = false; } } else this._forget(e); } } this._steps();
  }
  // (a missile that is already on its way to it gets there, though the doors are closing)
  _chased(e) { for (const m of this.C.missiles) if (m.alive && m.target === e && m.pos.distanceToSquared(e.pos) < 4e6) return true; return false; }
  // ---- the great blow
  _gun(dt) {
    const C = this.C, P = C.player, B = OLD.blow, G = this.gunNow; G[2] = Math.max(0, G[2] - dt * 3); if (this.gap > 0) this.gap -= dt;
    if (this.burnT > 0) { this._scorch(dt); return; } const b = this.blowing;
    if (!b) {
      G[0] += clamp(-G[0], -0.08 * dt, 0.08 * dt); G[1] += clamp(0.06 - G[1], -0.05 * dt, 0.05 * dt); if (this.gap > 0 || !this.hot) return; if (this.dist < B.from) this.blowT -= dt / (this.phase === 'open' ? 1 : 1 + 0.22 * (this.worn - 1)); if (this.phase === 'open' && this.blowT < -7) { this.gap = B.vent; this.blowT = by(B.last, C); C.emit('patience:blow', { stage: 'over', hit: false }); return; } if (this.blowT > 0 || P.dead || P.invuln > 0 || !this._sees(0.92)) return;
      const n = this.blowing = this._blow; n.t = 0; n.fixed = false; n.hit = false; this.blows++; cry('bossCharge', 'beamStart', this.pos, 1.1); cry('bossGroan', 'hullGroan', this.pos, 1); C.emit('patience:blow', { stage: 'gather' }); return;
    }
    b.t += dt; if (!b.fixed) { const [h, v] = this._look(); G[0] += clamp(wrapPi(clamp(h, -B.arc, B.arc) - G[0]), -B.slew * dt * 1.6, B.slew * dt * 1.6); G[1] += clamp(clamp(v, -0.07, 0.62) - G[1], -B.slew * dt, B.slew * dt); if (b.t >= B.lay) { b.fixed = true; C.emit('patience:blow', { stage: 'fixed' }); } }
    this._muzzle(b); if (b.t < B.gather) return;
    this.blowing = null; this.burnT = B.burns; G[2] = 9; this._muzzle(this._blow); cry('bossBlast', 'bigBoom', _a.copy(this._blow.from), 1.4); C.emit('patience:blow', { stage: 'fire', h: b.h, v: b.v }); C.explode(b.from, 3 * K); for (let i = 0; i < 8; i++) C._spawn('dust', _c.copy(b.from).setY(this.pos.y + 4), rnd(60), 8 + Math.random() * 18, rnd(60), 5, 20, 140);
  }
  // where he is from the gun, in her own frame: [how far round from the bow, how far up]
  _look() { const q = (this._iq ??= new THREE.Quaternion()).copy(this.quat).invert(), l = this._l ??= [0, 0]; _b.subVectors(this.C.player.pos, this.world(GUN, _d, 0)); const d = _b.length() || 1; _b.applyQuaternion(q); l[0] = Math.atan2(-_b.x, -_b.z); l[1] = Math.asin(clamp(_b.y / d, -1, 1)); return l; }
  _sees(k) { const [h, v] = this._look(); return Math.abs(h) < OLD.blow.arc * k && v > -0.1 && v < 0.66 && this.dist < OLD.blow.reach && this.dist > 380 * K; }
  // where its mouth is and which way it points, in the world
  _muzzle(b) { const [h, v] = this.gunNow, c = Math.cos(v); b.way.set(-Math.sin(h) * c, Math.sin(v), -Math.cos(h) * c).applyQuaternion(this.quat).normalize(); this.world(GUN, b.from, 0).addScaledVector(b.way, MUZZLE * K); b.h = Math.atan2(-b.way.x, -b.way.z); b.v = Math.asin(clamp(b.way.y, -1, 1)); return b; }
  // the blow itself: along the line, and over the ground under it, for as long as it burns
  _scorch(dt) {
    const C = this.C, P = C.player, B = OLD.blow, b = this._blow; this.burnT -= dt; _a.subVectors(P.pos, b.from); const s = _a.dot(b.way), flat = Math.hypot(b.way.x, b.way.z) || 1, x = b.way.x / flat, z = b.way.z / flat, along = _a.x * x + _a.z * z, side = Math.abs(_a.x * z - _a.z * x), y = P.pos.y, line = b.from.y + b.way.y * s;
    if (!b.hit && !P.dead && !(P.invuln > 0) && along > 0 && along < B.reach && side < B.wide && y < line + B.wide && (y > line - B.wide || y < (C.ground?.(P.pos.x, P.pos.z) ?? 0) + 190)) { b.hit = true; C.emit('patience:blow', { stage: 'hit' }); C._hurt(by(B.hurts, C) * (C.up?.hit ?? 1), 'blast'); }
    // (the salt boils up along it, from her outward)
    for (let i = 0; i < 2; i++) { const d = 260 + (B.burns - this.burnT) / B.burns * 5200 * Math.random(); _c.set(b.from.x + x * d + rnd(20), 0, b.from.z + z * d + rnd(20)); _c.y = Math.max(0, C.ground?.(_c.x, _c.z) ?? 0) + 4; C._spawn(i ? 'dust' : 'puff', _c, rnd(9), 45 + Math.random() * 40, rnd(9), 3.6, 18, 90); }
    if (this.burnT > 0) return; this.gap = this.phase === 'open' ? B.vent : B.gap; this.blowT = by(this.phase === 'open' ? B.last : B.every, C); C.emit('patience:blow', { stage: 'over', hit: b.hit });
  }
  // (a ship in the air leaves her smoke behind her; hers stays with her, and hid the very doors he has to hit: a third as much of it)
  _burn(dt) { const was = this.smokeT; super._burn(dt); if (this.phase !== 'falling' && this.smokeT > was) this.smokeT = Math.max(0.24, this.smokeT * 3); }
  // A plate is down and a crane stands: it swings round, takes a while, and hangs it up again
  _cranes(dt) {
    const C = this.C, every = by(OLD.mend, C); let job = -1, up = 0; for (const i of PLATES) if (job < 0 && !this.slots[i].alive && !this.lostE.has(ENGINES[PARTS[i].house])) job = i; for (const i of CRANES) if (this.slots[i].alive) up++;
    for (let k = 0; k < CRANES.length; k++) { const i = CRANES[k], c = this.craneNow[k]; if (!this.slots[i].alive) { c[1] = Math.min(1, c[1] + dt * (0.12 + c[1] * 1.3)); continue; } let h = Math.sin(this.age * 0.05 + k * 2.4) * 1.1 + (k ? Math.PI : 0); if (job >= 0) { const p = PARTS[job].at, q = PARTS[i].at; h = Math.atan2(-(p[0] - q[0]), -(p[2] - q[2])); } c[0] = wrapPi(c[0] + clamp(wrapPi(h - c[0]), -0.22 * dt, 0.22 * dt)); }
    if (job < 0 || !up) { this.mend = 0; return; } this.mend += dt * (up > 1 ? 1.25 : 1); if (this.mend < every) return;
    this.mend = 0; this.mended++; const e = this.slots[job]; e.alive = true; e.hp = this.hpWas[job] = Math.round(e.maxHp * 0.6); e.hitT = 0; e.sink = 0; this.look.life.value[e.fort.tag] = 1; this.plateT[PLATES.indexOf(job)] = 0; this._ride(e);
    this._bare(); C.toast('A crane has hung a plate back up', 'bad'); hear('hullGroan', e.pos, 0.6); C.emit('patience:plate', { part: e });
  }
  lose(e, how, by0 = null) {
    const i = e.fortI, k = e.fort.kind; if (k === 'engine') this.lostE.add(i); super.lose(e, how, by0); if (this.phase === 'falling') { this.blowing = null; this.burnT = 0; return; }
    if (k === 'plate' || k === 'crane') { const b = this.burning.findIndex(x => x.at === e.fort.at); if (b >= 0 && k === 'plate') this.burning.splice(b, 1); for (let n = 0; n < 7; n++) { _c.copy(e.pos); this.C._spawn('dust', _c, rnd(14), -4, rnd(14), 4, 9 * K, 46 * K); } }
    if (k === 'plate') this._bare(); if (this.lostE.size === 2 && this.phase === 'armoured') this._last(); this._steps();
  }
  _fly(dt) {
    const runs = this.count('engine'); this.speed += (this.top * [0.42, 0.68, 1][runs] - this.speed) * Math.min(1, dt * 0.2); const p = this.route[this.leg];
    if (p) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z; this.heading = wrapPi(this.heading + clamp(wrapPi(Math.atan2(-dx, -dz) - this.heading), -0.012 * dt, 0.012 * dt)); if (dx * dx + dz * dz < 60 * 60) { if (this.leg + 1 < this.route.length) this.leg++; else { this.route.length = 0; if (!this.arrived) { this.arrived = true; this.C.emit('patience:arrive', this); } } } }
    this.bank = Math.sin(this.age * 0.6) * 0.002; this.pitch = Math.sin(this.age * 0.43) * 0.0018; this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed); this.pos.addScaledVector(this.vel, dt); this._ground();
    // the salt it grinds up, along both sides and before the plough
    if ((this.dustT = (this.dustT ?? 0) - dt) <= 0 && this.dist < 9000) { this.dustT = 0.11; const s = Math.random() < 0.5 ? 1 : -1, bow = Math.random() < 0.3; this.world(bow ? [rnd(44), 3, -192] : [s * (42 + rnd(4)), 2, 150 - Math.random() * 290], _c, 0); this.C._spawn('dust', _c, bow ? this.fwd.x * 10 + rnd(5) : s * Math.cos(this.heading) * 7, 7, bow ? this.fwd.z * 10 + rnd(5) : -s * Math.sin(this.heading) * 7, 6, 11 * K, 62 * K); }
  }
  _ground() { const G = this.C.ground; this.pos.y = G ? Math.max(0, G(this.pos.x, this.pos.z)) : 0; }
  // Through the crust: she stops, lists, her stern stands up, and she goes down into the brine under it
  _falling(dt) {
    const C = this.C, S = OLD.sinks, t = this.fallT += dt, k = clamp((t - 5) / (S - 5), 0, 1), g = this.floor0 ??= this.pos.y; this.speed *= Math.exp(-dt * 0.6); this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed); this.pos.addScaledVector(this.vel, dt); this.doors = Math.min(1, this.doors + dt);
    this.pitch = -0.26 * k * k; this.bank = 0.13 * Math.sin(Math.min(1, k * 1.6) * 1.57); this.pos.y = g - (3 * Math.min(1, t / 5) + 140 * Math.pow(k, 2.6)) * K; this._place(); this.look.lights.value = Math.max(0, (Math.random() < 0.7 ? 1 : 0.1) * (1 - t / 8)) * (this.lit ?? 1);
    if ((this.popT -= dt) <= 0 && k < 0.8) { const run = Math.min(1, t / 4), end = this.popN = -(this.popN || 1); this.popT = t < 4 ? 0.55 - 0.3 * run : 0.6 + Math.random() * 0.7 + k; this.world([rnd(24), 40 + Math.random() * 24, t < 4 ? 80 + end * (1 - run) * 90 : -120 + Math.random() * 270], _c, 0); if (_c.y > g + 2) C.explode(_c, (t < 4 ? 1.8 + 1.2 * run : 1.4 + Math.random() * 1.4) * 1.35); }
    if (t >= this.nextBoom) { this.nextBoom = 1e9; this._air(); hear('bigBoom', this.pos, 1.6, 5000); for (let i = 0; i < 4; i++) C.explode(this.world([rnd(14), 46 + rnd(8), 80 + rnd(34)], _c, 0), 7); }
    // slabs of salt and brine thrown up all round where she goes in
    if ((this.boilT = (this.boilT ?? 0) - dt) <= 0) { this.boilT = 0.09; const s = Math.random() < 0.5 ? 1 : -1; this.world([s * (47 + rnd(8)), 0, rnd(180)], _c, 0); _c.y = g + 4; C._spawn(Math.random() < 0.6 ? 'dust' : 'puff', _c, s * 11, 14 + 22 * k, rnd(9), 3.6 + Math.random(), 13 * K, (62 + 30 * k) * K); }
    this._burn(dt); for (const b of this.burning) if (this.world(b.at, _a, 0).y < g) { this.burning.splice(this.burning.indexOf(b), 1); break; }
    if (t < S) return; this._air(); for (let i = 0; i < 20; i++) { this.world([rnd(50), 0, rnd(180)], _c, 0); _c.y = g + 6; C._spawn('dust', _c, rnd(16), 24 + Math.random() * 34, rnd(16), 5 + Math.random() * 2, 22 * K, 110 * K); } this.floor0 = null; this._over();
  }
  clear() { this.kept.length = 0; this.veiled = false; this.S.name = OLD.name; this.tagUp = null; super.clear(); this.giant?.end?.(); this.giant = null; this.floor0 = null; this.lostE?.clear?.(); this.blowing = null; this.burnT = 0; this.gap = 0; this.dark = 0; }
  _place() { this.quat.setFromEuler(_e.set(this.pitch, this.heading, this.bank)); this.fwd.set(-Math.sin(this.heading), 0, -Math.cos(this.heading)); this.body.compose(this.pos, this.quat, this.size); this.inv.copy(this.body).invert(); this.halves[0].copy(this.body); this.halves[1].copy(this.body); }

  draw(camera) { if (!this.busy) { this.look.hide(); return; } if (this.up) this.look.lights.value = this.lit = (this.C.lights ?? true) ? 1 : 0.5; this.near = camera.position.distanceTo(this.pos) < OLD.near; this.look.draw(this.halves, { near: this.near, aim: this.aim, gun: this.gunNow, doors: this.doors, plates: this.plateT, cranes: this.craneNow }); }
  glow(S, cam, now) {
    if (!this.busy) return; const C = this.C, up = this.up, d = this.pos.distanceTo(cam), g = this.pos.y, F = this.fwd;
    // a mile of dust behind her: it hangs where she has been, wider and paler the older it is; and columns of soot out of the chimneys, eight hundred metres high: from twelve kilometres they say where she is (src/smoke-body.js)
    if (d < 26000 && !this.giant) for (let i = 0; i < TRAIL; i++) { const u = (i + 0.5) / TRAIL, back = 150 + 1650 * u, side = Math.sin(i * 2.4) * (24 + 70 * u), size = 34 + 100 * u; _a.set(this.pos.x - F.x * back - F.z * side, g + 14 + 62 * u + 6 * Math.sin(now * 0.2 + i), this.pos.z - F.z * back + F.x * side); if (_a.distanceTo(cam) < size * 1.4) continue; S.floor = g; S.add(_a, size, 0, 0, 0, 0.62 * Math.pow(1 - u, 0.7) * (up ? 1 : 0.6), i + 0.3 + 0.12 * Math.sin(now * 0.05 + i), 3, 0.34 + 0.12 * u); S.floor = 0; }
    if (up) { const B = C.scars?.bodies, W = C.ribbons?.wind; if (B && W) for (let i = 0; i < 2; i++) if (!this.lostE.has(ENGINES[i])) for (const s of [-9.5, 9.5]) { const n = this._n ??= [0, 0, 0]; n[0] = s; n[1] = 93; n[2] = i ? 116 : 44; this.world(n, _a, 0); B.add(S, _a.x, _a.y, _a.z, 0.2 * i + 0.13 * (s > 0 ? 1 : 0), this.age + 110, 1e6, 92, 1500, 6 * K, 85 * K, 0.06, 0, 0, 0.95, W.x, W.z, g); } }
    // her lamps, from far off the first of her that is seen; the beacons beat slowly
    if (up && d < 20000) { const z = Math.max(1.2, d * 0.0012), k = 0.55 + 0.45 * Math.sin(now * 1.9); S.add(this.world(LAMPS.right, _a, 0), z, 0.6, 7, 1.6, 0, 0, 0); S.add(this.world(LAMPS.left, _a, 0), z, 8, 0.7, 0.5, 0, 0, 0); S.add(this.world(LAMPS.top, _a, 0), z * 2, 11 * k, 2.4 * k, 1 * k, 0, 0, 0); if (d > 1800) for (let i = 0; i < 10; i++) { const n = this._n ??= [0, 0, 0]; n[0] = i % 2 ? 43 : -43; n[1] = 40.4; n[2] = -126 + i * 30; S.add(this.world(n, _a, 0), z * 0.8, 4.4, 3, 1.5, 0, 0, 0); } }
    // what can be hit now carries a light of its own, red and slow; when she is weak it is white and quick. (The parts of the step he is at, no others: her shape says the rest)
    if (up && !this.veiled && d < 16000) for (let i = 0; i < this.slots.length; i++) { const e = this.slots[i], k = PARTS[i].kind; if (!e.alive || i === CORE || !(this.step === 0 ? OLD.steps[0].parts.includes(i) : k === 'plate' || k === 'engine')) continue; const n = this._n ??= [0, 0, 0], p = PARTS[i].at; n[0] = p[0] + (k === 'plate' ? PARTS[i].side * 5 : 0); n[1] = p[1] + (k === 'crane' ? 37 : k === 'plate' ? 9 : 10); n[2] = p[2]; const weak = this.gap > 0, b = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(now * (weak ? 9 : 3.4) - i * 0.5), 2); S.add(this.world(n, _a, 0), Math.max(5.5, d * 0.0034) * (0.8 + 0.3 * b), 15 * b, (weak ? 11 : 2.6) * b, (weak ? 5 : 0.7) * b, 0, 0, 0); }
    // the furnace, when its doors stand open
    if (up && this.phase === 'open' && this.doors > 0.1) { const c = PARTS[CORE], k = (0.75 + 0.25 * Math.sin(now * 6)) * this.doors; this.world([0, c.at[1] + 2, c.at[2]], _a, 0); S.add(_a, Math.max((18 * k + 4) * K, d * 0.004), 13 * k, 4.8 * k, 1.3 * k, 0, 0, 0); }
    // the great gun: light that gathers in its mouth, sparks drawn into it, and on the ground the line it will burn; then the line
    const b = this.blowing ?? (this.burnT > 0 ? this._blow : null);
    if (b && up) {
      const B = OLD.blow, q = this.burnT > 0 ? 1 : clamp(b.t / B.gather, 0, 1), fire = this.burnT > 0, hot = fire ? 1 : q * q, x = -Math.sin(b.h), z = -Math.cos(b.h); S.add(b.from, (10 + 34 * hot) * 1.4, 4 + 14 * hot, 2 + 10 * hot, 1.4 + 7 * hot, 0, 0, 0);
      if (!fire) for (let i = 0; i < 7; i++) { const u = 1 - ((now * 0.9 + i / 7) % 1), a = i * 2.4 + now; _a.copy(b.from).addScaledVector(b.way, 30 * u); _a.x += Math.cos(a) * 95 * u; _a.y += Math.sin(a) * 95 * u; _a.z += Math.sin(a * 1.7) * 95 * u; S.add(_a, 1.6 + 2 * q, 9 * q, 5 * q, 3 * q, 0, 0, 0); }
      // (the line on the salt, src/landship-look.js: broad at first, its edges close in as the gun makes up its mind and stand still when it does)
      const beat = b.fixed && !fire ? 0.72 + 0.28 * Math.sin(now * 22) : 1, half = B.wide * (fire ? 1.15 : 1 + 1.4 * (1 - clamp(b.t / B.lay, 0, 1)));
      this.look.line.lay(b.from.x, b.from.z, x, z, B.reach, half, (fire ? 1 : 0.35 + 0.65 * q) * beat, fire ? 1 : 0, fire, now, this._high ??= (px, pz) => Math.max(0, C.ground?.(px, pz) ?? 0), cam);
      if (fire) for (let i = 0; i < 7; i++) { const u = 90 * Math.pow(2.05, i), l = u * 0.62; _a.copy(b.from).addScaledVector(b.way, u); S.add(_a, 32 + i * 6, 20, 12, 7, 0, 0, 0, 1.2); S.streak(b.way.x * l, b.way.y * l, b.way.z * l); }
    }
    else this.look.line.mesh.visible = false;
    if (!up) { this.world([0, 46, 80], _a, 0); if (_a.y > this.floor0) S.add(_a, (26 + 4 * Math.sin(now * 19)) * K, 11, 3, 0.4, 0.4, Math.floor(now * 13), 1, 0.16); }
  }
}
// One of them for the whole game, made when she is first wanted
export const landship = C => (C.landship ??= new Landship(C));
