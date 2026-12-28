// Old Patience in the fight: the Charter's land-ship, crossing the salt at a walking pace. It is one of the great ships (src/fortress.js has the guns, the locks and what touches
// it, src/cruiser.js what a ship on the flat does), and is taken apart from outside inward:
//   the plates hang before the two engine houses: while one is up its engine cannot be hit from that side at all; with both of a house's plates gone the engine lies open;
//   the cranes hang a lost plate up again, one after another, as long as they stand;
//   with both engines gone the furnace between them opens; when that goes she breaks through the crust of the salt and is gone in half a minute.
// It takes the cruiser's place in the fight while it is there (`C.cruiser`, and its and the submarine's places for parts), and gives it back: nothing in src/combat.js knows of it.
// News: 'patience' (it is there), 'patience:part', 'patience:phase', 'patience:plate' (a crane has put one back), 'patience:down'.
import * as THREE from 'three';
import { game } from './game.js';
import { Fortress, FORT } from './fortress.js';
import { Cruiser, CRUISER_PARTS } from './cruiser.js';
import { SUB_PARTS } from './submarine.js';
import { FORT_PARTS } from './fortress.js';
import { LANDSHIP, PARTS, CORE, LAMPS, solid } from './landship-shape.js';
import { LandshipMeshes } from './landship-look.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a)), NEAR = 2400, SINKS = 26;
const hear = (name, pos, gain = 1, ref = 2200) => { try { game.sound?.play?.(name, { pos, gain, ref }); } catch (e) { /* only silence */ } };
// (worth: nothing opens by itself: this file says when)
const part = (k, id, o) => ({ ...FORT[k], id: 'patience-' + id, worth: 0, ...o });
export const KINDS = {
  turret: part('turret', 'turret', { name: 'Gun', many: 'guns', armour: 150, score: 220, radius: 10, blast: 1.7, gunRange: 1700, gunEvery: 0.18, flakRange: 3800, flakEvery: 3.2 }),
  launcher: part('launcher', 'launcher', { armour: 130, radius: 10, mslMin: 1500, mslRange: 6000, mslEvery: 17 }),
  radar: part('radar', 'bridge', { name: 'Bridge', many: 'bridges', tag: 'BRIDGE', armour: 170, score: 350, radius: 11, blast: 1.8 }),
  crane: part('radar', 'crane', { name: 'Crane', many: 'cranes', tag: 'CRANE', armour: 140, score: 300, radius: 11, blast: 1.2 }),
  plate: part('radar', 'plate', { name: 'Armour plate', many: 'plates', tag: 'PLATE', armour: 150, score: 150, radius: 13, blast: 1.1 }),
  engine: part('engine', 'engine', { name: 'Engine house', many: 'engine houses', tag: 'ENGINE', armour: 260, score: 500, radius: 12, blast: 2.8 }),
  core: part('core', 'furnace', { name: 'Furnace', many: 'furnaces', tag: 'FURNACE', armour: 520, score: 1500, radius: 12, blast: 4 }),
};
export const PATIENCE = {
  name: LANDSHIP, news: 'patience', parts: PARTS, core: CORE, kinds: KINDS, lines: {}, solid, opens: 1e9, guns: { easy: 1, normal: 2, hard: 3 }, pay: 800, reach: 115, muzzle: [22, 2.6],
  say: { found: `${LANDSHIP}: take her apart`, open: 'The furnace is open: hit it from above', falls: 'The salt is breaking under her', down: `${LANDSHIP} is gone`, bare: 'FURNACE OPEN' }, make: (far, many) => new LandshipMeshes(far, many),
};
const PLATES = PARTS.map((p, i) => i).filter(i => PARTS[i].kind === 'plate'), CRANES = PARTS.map((p, i) => i).filter(i => PARTS[i].kind === 'crane'), ENGINES = PARTS.map((p, i) => i).filter(i => PARTS[i].kind === 'engine');
const _a = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _one = new THREE.Vector3(1, 1, 1);

export class Landship extends Cruiser {
  constructor(combat) { const E = combat.enemies; super(combat, combat.jet.far, (s, n) => combat._many(s, n), E.slice(-FORT_PARTS - CRUISER_PARTS - SUB_PARTS, -FORT_PARTS), PATIENCE); this.mine0 = this.slots.map(e => [e, null]); this.plateT = PLATES.map(() => 0); this.craneNow = CRANES.map(() => [0, 0]); this.mend = 0; this.mended = 0; this.off(); }
  // Into the cruiser's place, and out of it again. (Its parts are the fight's own places for the cruiser's and the submarine's, borrowed.)
  take() {
    const C = this.C; if (C.cruiser === this) return; this.lent = C.cruiser; C.cruiser?.clear?.(); C.submarine?.clear?.(); this.slots.forEach((e, i) => { this.mine0[i][1] = { fort: e.fort, own: e.own, fortI: e.fortI }; e.fort = this.S.parts[i]; e.own = this; e.fortI = i; }); C.cruiser = this;
    if (!this.shown && C.jet?.scene) { this.shown = true; C.jet.scene.add(...this.meshes); }
  }
  off() { const C = this.C; if (C.cruiser === this) { this.clear(); this.look.hide(); C.cruiser = this.lent; } for (const [e, was] of this.mine0 ?? []) if (was) Object.assign(e, was); for (const x of [C.cruiser, C.submarine]) x?.slots?.forEach?.((e, i) => { if (x.S && x !== this) { e.fort = x.S.parts[i]; e.own = x; e.fortI = i; } }); for (const x of this.mine0 ?? []) x[1] = null; }
  _say() {}
  due() { return false; }
  // o: x, z, heading (degrees), route, speed (m/s); gone: the numbers of parts that are gone already (a checkpoint)
  send(o = {}) {
    this.look.build(); Fortress.prototype.send.call(this, { speed: 6, loop: false, radio: false, ...o, y: 0 }); this.height = 0; this.list = 0; this.sink = 0; this.route.forEach(p => { p.y = 0; }); this.plateT.fill(0); this.craneNow.forEach(c => { c[0] = 0; c[1] = 0; }); this.mend = 0; this.mended = 0;
    for (const i of ENGINES) this.slots[i].alive = false; for (const i of o.gone ?? []) { const e = this.slots[i]; e.alive = false; this.look.life.value[e.fort.tag] = 0; if (e.fort.kind === 'plate') this.plateT[PLATES.indexOf(i)] = 1; else if (e.fort.kind === 'crane') this.craneNow[CRANES.indexOf(i)][1] = 1; if (e.fort.kind !== 'plate') this.burning.push({ at: e.fort.nozzle ?? e.fort.at, half: 0, since: -99 }); }
    this.lostE = new Set((o.gone ?? []).filter(i => ENGINES.includes(i))); this._bare(true); this._ground(); this._place(); for (const e of this.slots) this._ride(e); this.dist = this.pos.distanceTo(this.C.player.pos); if (this.lostE.size === 2) this.unfold(); return this;
  }
  get lost() { const out = []; this.slots.forEach((e, i) => { if (i === CORE) return; if (ENGINES.includes(i) ? this.lostE?.has(i) : !e.alive) out.push(i); }); return out; }
  // an engine is there though its plates hide it: `alive` says only whether it can be hit
  count(kind) { if (kind === 'engine') return 2 - (this.lostE?.size ?? 0); return super.count(kind); }
  covered(house) { let n = 0; for (const i of PLATES) if (this.slots[i].alive && PARTS[i].house === house) n++; return n; }
  get health() { if (!this.up) return 0; let have = 0, all = 0; this.slots.forEach((e, i) => { all += e.maxHp; have += i === CORE ? (this.phase === 'open' ? Math.max(0, e.hp) : e.maxHp) : ENGINES.includes(i) ? (this.lostE.has(i) ? 0 : e.alive ? Math.max(0, e.hp) : e.maxHp) : e.alive ? Math.max(0, e.hp) : 0; }); return have / all; }
  // which engines lie open now
  _bare(quiet) { for (const i of ENGINES) { const e = this.slots[i], open = !this.lostE.has(i) && this.covered(PARTS[i].house) === 0; if (open === e.alive) continue; e.alive = open; if (!open && this.C.target === e) { this.C.target = null; this.C.lock = 0; this.C.locked = false; } if (open && !quiet) { this.C.toast('An engine house lies open', 'good'); this.C.emit('patience:bare', { house: PARTS[i].house }); } } }

  update(dt) {
    if (!this.busy) return; Fortress.prototype.update.call(this, dt); if (!this.up) return; this._cranes(dt); PLATES.forEach((i, k) => { if (!this.slots[i].alive && this.plateT[k] < 1) this.plateT[k] = Math.min(1, this.plateT[k] + dt / 2.2); });
  }
  // A plate is down and a crane stands: it swings round, takes a while, and hangs it up again
  _cranes(dt) {
    const C = this.C, every = { easy: 44, normal: 34, hard: 26 }[C.level.id] ?? 34; let job = null; for (const i of PLATES) if (!this.slots[i].alive && !this.lostE.has(ENGINES[PARTS[i].house])) { job = i; break; } const up = CRANES.filter(i => this.slots[i].alive);
    CRANES.forEach((i, k) => { const c = this.craneNow[k], e = this.slots[i]; if (!e.alive) { c[1] = Math.min(1, c[1] + dt * (0.25 + c[1] * 1.6)); return; } let h = Math.sin(this.age * 0.07 + k * 2.4) * 1.1 + (k ? Math.PI : 0); if (job != null) { const p = PARTS[job].at, q = PARTS[i].at; h = Math.atan2(-(p[0] - q[0]), -(p[2] - q[2])); } c[0] = wrapPi(c[0] + clamp(wrapPi(h - c[0]), -0.3 * dt, 0.3 * dt)); });
    if (job == null || !up.length) { this.mend = 0; return; } this.mend += dt * (up.length > 1 ? 1.25 : 1); if (this.mend < every) return;
    this.mend = 0; this.mended++; const e = this.slots[job]; e.alive = true; e.hp = Math.round(e.maxHp * 0.6); e.hitT = 0; e.sink = 0; this.look.life.value[e.fort.tag] = 1; this.plateT[PLATES.indexOf(job)] = 0; this._ride(e); const b = this.burning.findIndex(x => x.at === e.fort.at); if (b >= 0) this.burning.splice(b, 1);
    this._bare(); C.toast('A crane has hung a plate back up', 'bad'); hear('hullGroan', e.pos, 0.6); C.emit('patience:plate', { part: e });
  }
  lose(e, how, by = null) {
    const i = e.fortI, k = e.fort.kind; if (k === 'engine') this.lostE.add(i); super.lose(e, how, by); if (this.phase === 'falling') return;
    if (k === 'plate' || k === 'crane') { const b = this.burning.findIndex(x => x.at === e.fort.at); if (b >= 0 && k === 'plate') this.burning.splice(b, 1); for (let n = 0; n < 5; n++) { _c.copy(e.pos); this.C._spawn('dust', _c, rnd(9), -4, rnd(9), 3.4, 6, 26); } }
    if (k === 'plate') this._bare(); if (this.lostE.size === 2) this.unfold();
  }
  _fly(dt) {
    const runs = this.count('engine'); this.speed += (this.top * [0.42, 0.68, 1][runs] - this.speed) * Math.min(1, dt * 0.2); const p = this.route[this.leg];
    if (p) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z; this.heading = wrapPi(this.heading + clamp(wrapPi(Math.atan2(-dx, -dz) - this.heading), -0.02 * dt, 0.02 * dt)); if (dx * dx + dz * dz < 60 * 60) { if (this.leg + 1 < this.route.length) this.leg++; else { this.route.length = 0; if (!this.arrived) { this.arrived = true; this.C.emit('patience:arrive', this); } } } }
    this.bank = Math.sin(this.age * 0.9) * 0.0035; this.pitch = Math.sin(this.age * 0.63) * 0.003; this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed); this.pos.addScaledVector(this.vel, dt); this._ground();
    // the salt it grinds up, all along both sides, and the soot of its chimneys (far off that is all there is of it)
    if ((this.dustT = (this.dustT ?? 0) - dt) <= 0) { this.dustT = 0.1; const s = Math.random() < 0.5 ? 1 : -1; this.world([s * (19 + rnd(3)), 1.5, 70 - Math.random() * 130], _c, 0); this.C._spawn('dust', _c, s * 5 - this.vel.x, 5, -this.vel.z, 5.5, 7, 40); }
  }
  _ground() { const G = this.C.ground; this.pos.y = G ? Math.max(0, G(this.pos.x, this.pos.z)) : 0; }
  // Through the crust: she stops, lists, her stern stands up, and she goes down into the brine under it
  _falling(dt) {
    const C = this.C, t = this.fallT += dt, k = clamp((t - 5) / (SINKS - 5), 0, 1), g = this.floor0 ??= this.pos.y; this.speed *= Math.exp(-dt * 0.6); this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed); this.pos.addScaledVector(this.vel, dt);
    this.pitch = -0.3 * k * k; this.bank = 0.16 * Math.sin(Math.min(1, k * 1.6) * 1.57); this.pos.y = g - 1.5 * Math.min(1, t / 5) - 84 * Math.pow(k, 2.6); this._place(); this.look.lights.value = Math.max(0, (Math.random() < 0.7 ? 1 : 0.1) * (1 - t / 8)) * (this.lit ?? 1);
    if ((this.popT -= dt) <= 0 && k < 0.8) { const run = Math.min(1, t / 4), end = this.popN = -(this.popN || 1); this.popT = t < 4 ? 0.6 - 0.34 * run : 0.6 + Math.random() * 0.7 + k; this.world([rnd(10), 22 + Math.random() * 14, t < 4 ? 36 + end * (1 - run) * 50 : -60 + Math.random() * 130], _c, 0); if (_c.y > g + 2) C.explode(_c, t < 4 ? 1.1 + 0.7 * run : 1 + Math.random()); }
    if (t >= this.nextBoom) { this.nextBoom = 1e9; this._air(); hear('bigBoom', this.pos); for (let i = 0; i < 3; i++) C.explode(this.world([rnd(8), 28 + rnd(6), 36 + rnd(14)], _c, 0), 3.2); }
    // slabs of salt and brine thrown up all round where she goes in
    if ((this.boilT = (this.boilT ?? 0) - dt) <= 0) { this.boilT = 0.1; const s = Math.random() < 0.5 ? 1 : -1; this.world([s * (24 + rnd(5)), 0, rnd(90)], _c, 0); _c.y = g + 3; C._spawn(Math.random() < 0.6 ? 'dust' : 'puff', _c, s * 7, 9 + 14 * k, rnd(6), 3 + Math.random(), 7, 34 + 16 * k); }
    this._burn(dt); for (const b of this.burning) if (this.world(b.at, _a, 0).y < g) { this.burning.splice(this.burning.indexOf(b), 1); break; }
    if (t < SINKS) return; this._air(); for (let i = 0; i < 16; i++) { this.world([rnd(26), 0, rnd(90)], _c, 0); _c.y = g + 5; C._spawn('dust', _c, rnd(9), 16 + Math.random() * 22, rnd(9), 4 + Math.random() * 2, 12, 60); } this.floor0 = null; this._over();
  }
  clear() { super.clear(); this.floor0 = null; this.lostE?.clear?.(); }
  _place() { this.quat.setFromEuler(_e.set(this.pitch, this.heading, this.bank)); this.fwd.set(-Math.sin(this.heading), 0, -Math.cos(this.heading)); this.body.compose(this.pos, this.quat, _one); this.inv.copy(this.body).invert(); this.halves[0].copy(this.body); this.halves[1].copy(this.body); }
  draw(camera) { if (!this.busy) { this.look.hide(); return; } if (this.up) this.look.lights.value = this.lit = (this.C.lights ?? true) ? 1 : 0.35; this.near = camera.position.distanceTo(this.pos) < NEAR; this.look.draw(this.halves, { near: this.near, aim: this.aim, plates: this.plateT, cranes: this.craneNow }); }
  glow(S, cam, now) {
    if (!this.busy) return; const up = this.up, d = this.pos.distanceTo(cam);
    if (up && d < 14000 && (now - (this.sootT ?? -1) > 0.17 || now < this.sootT)) { this.sootT = now; const L = ENGINES.filter(i => !this.lostE.has(i)); if (L.length) { const p = PARTS[L[(Math.random() * L.length) | 0]].nozzle; this.world([rnd(2), p[1] + 2, p[2]], _a, 0); const q = this.C._spawn('smoke', _a, 4 + rnd(1.5), 9, 2 + rnd(1.5), 6.5, 3.4, 21); void q; } }
    if (this.phase === 'open') { const c = PARTS[CORE], k = 0.75 + 0.25 * Math.sin(now * 6); this.world([0, c.at[1] + 1, c.at[2]], _a, 0); S.add(_a, Math.max(9 * k + 3, d * 0.003), 12 * k, 4.4 * k, 1.2 * k, 0, 0, 0); }
    if (up && this.lit > 0.4 && d < 14000) { const z = Math.max(1, d * 0.0011); S.add(this.world(LAMPS.right, _a, 0), z, 0.6, 7, 1.6, 0, 0, 0); S.add(this.world(LAMPS.left, _a, 0), z, 8, 0.7, 0.5, 0, 0, 0); S.add(this.world(LAMPS.top, _a, 0), z * 1.4, 9, 3.4, 1.4, 0, 0, 0); }
    if (!up) { this.world([0, 24, 36], _a, 0); if (_a.y > this.floor0) S.add(_a, 13 + 2 * Math.sin(now * 19), 11, 3, 0.4, 0.4, Math.floor(now * 13), 1, 0.16); }
  }
}
// One of them for the whole game, made when it is first wanted
export const landship = C => (C.landship ??= new Landship(C));
