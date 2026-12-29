// "Lantern Island", the thirty-seventh: the prison camp up the river, lit all night so that nobody runs. Up the river under the trees; the guns round the fence, with whatever he likes; then the six towers, with the gun alone and along the
// fence, for what goes past a tower goes on into the huts, and there are ninety people in those. Then the lamps are out and Drover puts down in the dark; and while they run for the landing somebody remembers the little aircraft on the grass.
// `Lantern` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { at, p2, me, foe, clamp, river, Road, turned } from './mission-delta.js';
import { Veil, RiverBoat } from './veil-kit.js';
import { Unseen } from './unseen.js';
import { Boats } from './mouths-boats.js';
import { CAMP, spotAt } from './areas/delta-things-plan.js';
import { goHome } from './mission-hunters.js';

const L = at('Lantern Island'), c = (u, v) => { const p = spotAt(CAMP, u, v); return L(p.x, p.z); }, cp = (u, v) => p2(c(u, v));
const UP = river('The Amber', 'Lantern Island', { from: [-3000, 4100], to: [500, -900] }), RUN = [Math.sin(70 * Math.PI / 180), -Math.cos(70 * Math.PI / 180)];          // the way up; and the way Drover runs in: north-east by east, with three kilometres of water behind him
export const LANTERN = {
  id: 'lantern-island', name: 'Lantern Island', place: 'Lantern Island', sky: 'night', kind: 'rescue', act: 4, area: 'delta',
  blurb: 'The camp up the river. Nothing may fall on the huts.',
  medal: { name: 'Lantern Island', text: 'Bring everybody home from Lantern Island.' },
  checkpoints: true, look: 'snow', words: { 'Lantern Island': 'THE CAMP' },
  brief: ['a47Brief1', 'x47Brief2', 'd47Brief3'],
  expect: 'Go up the river below the tops of the trees and they do not see you. Missiles for the guns outside the fence. For the towers the gun alone, and fly along the fence: what misses a tower goes on into the huts.',
  suits: { by: 'turn', text: 'One that turns well, and is steady when it is slow.' },
  lives: 4, leaks: 3, par: 330, ranks: { S: 12200, A: 10400, B: 8000, easy: { S: 10800, A: 9000, B: 6800 }, hard: { S: 14000, A: 11600, B: 8800 } },
  through: { one: 'A hut', many: 'huts', row: 'Huts hit', why: 'Too many of our own were hit' }, whys: { drover: 'Drover One was lost on the river' },
  hints: { leak: 'Come at the towers along the fence, never across it, and use the gun. Leave the trigger alone when a hut is behind the tower.', drover: 'The gun boats come up the river first. They can be hit from far off.', down: 'Out over the river and round again: the towers are weak, one by one.' },
  bar: 'Seen', barOnly: true,
  goal: { island: 'Lantern Island', reach: 2200 },
  start: { at: { x: UP[1][0], z: UP[1][1], y: 60, toward: { x: UP[4][0], z: UP[4][1] } } },
  calls: { leak: ['x47Hut', 'a47Hut'], lastLeak: 'x47Last', win: 'a47Win' },
  phases: [
    {
      goal: 'Up the river, unseen', plan: 'Go up the river, below the trees', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Stay below the tops of the trees', say: 'a47Go' },
      done: { toast: 'Lantern Island' }, rest: 0,
    },
    {
      goal: 'The guns outside', plan: 'Knock out the four guns outside the fence', mood: 'boss',
      objective: { type: 'job' }, at: { ...c(-1700, 900), y: 420, toward: c(0, 0) },
      start: { toast: 'The guns outside the fence first', say: 'x47Guns' },
      done: { toast: 'The guns are gone' }, rest: 0,
    },
    {
      goal: 'The towers: gun only', plan: 'Shoot out the six towers, with the gun alone', mood: 'boss',
      objective: { type: 'job' }, at: { ...c(1500, -300), y: 380, toward: c(0, -60) },
      start: { toast: 'Now the towers. Gun only', say: 'x47Gun' },
      tips: [{ at: 8, toast: 'Along the fence, not across it' }],
      done: { toast: 'It is dark on Lantern Island', say: 'd47Dark' }, rest: 0,
    },
    {
      goal: 'Cover Drover', plan: 'Cover Drover on the river until all are aboard', mood: 'boss',
      objective: { type: 'job' }, at: { ...c(-600, -1500), y: 600, toward: c(0, -200) },
      groups: [{ n: 2, at: 16, job: true, kind: 'heli', toast: 'Helicopters, over the trees' }],
      done: { toast: 'Drover is off the water', say: 'd47Up' }, rest: 0,
    },
    {
      goal: 'Home, with Whistler', plan: 'Take them home, with one more on your wing', mood: 'boss', turn: ['dawn', 45],
      objective: { type: 'destroyAll' }, at: { ...c(-600, -1500), y: 900, toward: c(-3000, 3000) },
      groups: [{ n: 2, at: 2, kind: 'fighter', bearing: 30, distance: 6500, height: 1500, hold: 8 }, { n: 1, at: 11, kind: 'ace', bearing: -45, distance: 7500, height: 1900, hold: 8, toast: 'An ace, late and angry' }],
      start: { toast: 'Their relief comes too late', say: 'v47Relief' },
      done: { toast: 'The sky is clear' },
    },
  ],
  plan: () => ({ centre: [-500, 1000], span: 11000, aims: ['Under the trees', 'Guns', 'Towers', 'Drover', 'Home'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 480, name: 'Lantern Island' }, look: { at: [0, 0], d: 0.8, yaw: -20, pitch: 30 } }, { t: 0.45, ...me([...UP.slice(1).map(q => [q[0], q[1]])], 60), draws: 5 }],
    [{ t: 0.05, side: 'goal', ring: { at: cp(-10, -40), r: 190, name: 'The huts: nothing may fall here' }, look: { at: cp(0, 0), d: 0.5, yaw: 40, pitch: 38 } }, { t: 0.5, ...me([cp(1300, -76), cp(188, -76), cp(-900, -76)], 200), draws: 3 }],
    [{ t: 0.05, side: 'friend', units: { shape: 'cargo', n: 1, name: 'Drover One', at: cp(1800, -900), to: cp(24, -262), h: 60 }, path: [[-RUN[0] * 4200 + cp(24, -262)[0], -RUN[1] * 4200 + cp(24, -262)[1]], cp(24, -262)], h: 200, draws: 4, look: { at: cp(24, -262), d: 1.1, yaw: -30, pitch: 28 } }, { t: 0.55, ...foe('escort', 2, 'Gun boats', [UP[4][0], UP[4][1]], [UP[8][0], UP[8][1]], 0) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), DOWN = river('The Amber', 'Lantern Island', { from: [-3000, 4100], to: [420, -640], side: 40 });
const HUTS = CAMP.huts.map(h => ({ u: h.u, v: h.v }));
export class Lantern extends Veil {
  static UP = UP;
  constructor(...a) {
    super(...a); const w = this.was; this.eyes = new Unseen(this, { eyes: CAMP.towers.filter((_, i) => i % 2 === 0).map(t => ({ ...L(t.x, t.z), h: 18, name: 'A tower', reach: 2700, low: 700 })), words: ['Unseen', 'In sight'] });          // (short: the notices stand beside them)
    this.eyes.rest = 4; this.unseen = w?.unseen ?? true; if (w) this.eyes.off = true;
    this.pits = []; this.towers = []; this.pitsLeft = w?.pits ?? [0, 1, 2, 3]; this.towersLeft = w?.towers ?? [0, 1, 2, 3, 4, 5]; this.marksHut = new Map(); this.huts = w?.huts ?? 0; this.drove = null; this.fleet = new Boats(this); this.helis = []; this.whistler = null; this.wT = -1; this.aboard = w?.aboard ?? false; this.shots = w?.shots ?? 0; this.boatsDown = w?.boats ?? 0;
    this.lampAt = CAMP.towers.map(() => new THREE.Vector3()); this.lamps = CAMP.towers.map(() => ({ h: 0, v: 0.1, out: false, on: false })); this.beams = null; this.lit = 0; this.camp0 = false;
  }
  camp() { return this.thing('camp'); }
  spot(u, v, y = 0, out = new THREE.Vector3()) { const p = c(u, v); this.here(p.x, p.z, 0, out); out.y = this.land(out.x, out.z) + y; return out; }
  begin(n, run) {
    if (n <= 2 && !this.towers.length) this._arm();
    if (n >= 1) this.eyes.off = true;
    if (n === 3) this._drover();
    if (n >= 3) { for (let i = 0; i < 6; i++) this._dark(i); this.camp()?.lamps?.(0.12); }
    if (n === 4) { this.fleet.release(); this._free(); } void run;
  }
  _arm() {
    this.pits = this.stand(this.pitsLeft.map(i => ({ kind: 'gun', i, ...c(CAMP.guns[i].u, CAMP.guns[i].v), k: { armour: 90, gunHit: 2.2, flakHit: 6, flakEvery: 2.1 } }))); for (const r of this.pits) this.sleep(r);
    // (a tower: a lamp and a man with a gun, 17 m up. No missile takes it: `shy`)
    this.towers = this.stand(this.towersLeft.map(i => { const t = CAMP.towers[i], p = L(t.x, t.z); this.here(p.x, p.z, 0, _v); return { kind: 'gun', as: 'tower', i, ...p, y: this.land(_v.x, _v.z), even: true, k: { id: 'tower', name: 'Tower', many: 'towers', tag: 'TOWER', armour: this.pick({ easy: 26, normal: 34, hard: 44 }), radius: 14, aim: 15, burn: 5, blast: 0.6, gunRange: 1150, gunHit: 1.1, gunEvery: 0.18, gunSpread: 0.05, flakRange: 0, shy: () => 0 } }; })); for (const r of this.towers) this.sleep(r);
    for (let i = 0; i < 6; i++) if (!this.towersLeft.includes(i)) this._dark(i);
  }
  _dark(i) { this.lamps[i].out = true; this.camp()?.tower?.(i, { on: false, dead: true }); }
  // ---- the lamps: they wander over the yard by themselves, until he is near and in sight; then they are on him, a little late
  _beams(dt) {
    const C = this.C, P = C.player; this.beams ??= (this.askB = (this.askB ?? 0) - dt) <= 0 ? (this.askB = 1, this.tell.beams?.(6) ?? null) : null; let any = false;
    CAMP.towers.forEach((t, i) => {
      const q = this.lamps[i], w = this.lampAt[i], p = L(t.x, t.z); this.here(p.x, p.z, 0, w); w.y = (this.base ??= this.land(w.x, w.z)) + 17; if (q.out) return; _v.subVectors(P.pos, w); const d = _v.length(), hunts = !P.dead && this.phase > 0 && d < 2300, wh = Math.atan2(-_v.x, -_v.z), wv = Math.asin(clamp(_v.y / Math.max(d, 1), -1, 1));
      if (hunts) { any = true; q.h = turned(q.h + clamp(turned(wh - q.h), -0.75 * dt, 0.75 * dt)); q.v += clamp(wv - q.v, -0.6 * dt, 0.6 * dt); } q.on = hunts; const T = this.camp(); if (T?.tower && q.was !== hunts) { q.was = hunts; T.tower(i, { on: !hunts }); }
    });
    if (any) { this.beams?.lay(this.lampAt, this.lamps.map ? this._show ??= this.lamps : this.lamps, false); this.laid = true; } else if (this.laid) { this.laid = false; this.beams?.hide(); }
  }
  // ---- the huts: every round of his that ends in one, and every missile
  _huts() {
    const C = this.C, P = C.player; this.spot(0, -40, 0, _w); if (this.far(_w) > 3200) return; const base = _w.y, co = Math.cos(CAMP.a), si = Math.sin(CAMP.a), hit = (p, room) => { const x = p.x - _w.x, z = p.z - _w.z, u = x * co + z * si, v = z * co - x * si - 40; for (let i = 0; i < HUTS.length; i++) if (Math.abs(u - HUTS[i].u) < 18 + room && Math.abs(v - HUTS[i].v) < 4.6 + room) return i; return -1; };
    for (const t of C.tracers?.items ?? []) { if (!t.alive || t.foe || t.by || t.pos.y > base + 6.5) continue; const i = hit(t.pos, 0.5); if (i >= 0) { t.alive = false; this._struck(i, 1, t.pos); } }
    for (const m of C.missiles ?? []) { if (!m.alive || !m.mine || m.pos.y > base + 14) continue; const i = hit(m.pos, 12); if (i >= 0) { m.alive = false; C.groundBlast?.(m.pos, 1); this._struck(i, 99, m.pos); } } void P;
  }
  _struck(i, n, p) { if (this.phase > 3) return; const k = (this.marksHut.get(i) ?? 0) + n, most = this.pick({ easy: 12, normal: 8, hard: 6 }); if (k >= most && this.t > (this.hutT ?? 0)) { this.marksHut.set(i, 0); this.hutT = this.t + 3; this.huts++; this.C._spawn?.('smoke', p, 0, 6, 0, 3, 4, 18); this.tell.leaked(); } else this.marksHut.set(i, Math.min(k, most)); }

  // ---- Drover, the boats that come for him, and the one who does not take a seat
  _drover() {
    const s = this.spot(CAMP.drover.u, CAMP.drover.v, 0); this.river0 = s.y; this.drove = new RiverBoat(this.C, { spot: s, level: s.y, run: [...RUN], load: this.pick({ easy: 33, normal: 37, hard: 42 }), away: { x: -0.94, z: 0.34 }, armour: this.pick({ easy: 700, normal: 560, hard: 520 }) }, w => { if (w === 'down') this.once('d47Down', 7, 0.4, 8); else if (w === 'half') this.once('x47Run', 6, 0, 8); else if (w === 'load') this.once('d47Load', 7, 0, 8); });
    this.drove.call(-3700); this.camp()?.people?.(1); const road = new Road(DOWN.map(q => [q[0], q[1]])); this.road = road;
    const when = this.pick({ easy: [12, 58], normal: [8, 36, 64], hard: [6, 30, 52, 72] }); this.sends = when.map((t, i) => ({ t, i }));
  }
  _boat(i) { const b = this.fleet.put([{ kind: 'gunboat', road: this.road, s: 900 + 260 * (i % 2), side: i % 2 ? 60 : -70, speed: this.pick({ easy: 17, normal: 20, hard: 22 }), theirs: true, nets: 0, lamp: 1, stop: this.road.length - 260, armour: 0.7 }])[0]; this.fleet.arm(b); b.gunT = 0; this.tell.toast(i ? 'Another gun boat, up the river' : 'A gun boat, coming up the river', 'bad'); if (i === 0) this.once('v47Boats', 6, 0.2, 8); }
  send(g) { const p = this.spot(-3800, -1500, 0, _v), t = this.spot(CAMP.drover.u, CAMP.drover.v, 0, _w), l = this.C.spawnHelis?.({ n: g.n, x: p.x, z: p.z, goal: { x: t.x, z: t.z }, stay: 0, hold: 6, high: 70 }) ?? []; this.helis.push(...l); return l.length; }
  _cover(dt) {
    const C = this.C, D = this.drove, F = D?.f; if (!F) return; for (let i = this.sends.length - 1; i >= 0; i--) if (this.pt > this.sends[i].t) this._boat(this.sends.splice(i, 1)[0].i);
    this.fleet.update(dt, () => { this.boatsDown++; this.shots++; this.once('x47Boat', 5, 0.6, 8); });
    // what is near him on the water fires at him: seen as tracer, felt as so much every second and a half
    for (const b of this.fleet.list) { if (b.dead || !b.e) continue; const d = b.pos.distanceTo(F.pos); if (d < 1150 && D.stage !== 'gone') { if ((b.gunT -= dt) <= 0) { b.gunT = 0.16; _v.copy(b.pos).setY(b.pos.y + 6); this.shoot(_v, F, 0.05, 20); } if ((b.hitT = (b.hitT ?? 2) - dt) <= 0) { b.hitT = 1.6; F.hp -= this.pick({ easy: 9, normal: 13, hard: 16 }); this.once('d47Hit', 6, 0, 6); } } }
    for (const e of this.helis) { if (!e.alive) continue; const d = e.pos.distanceTo(F.pos); if (d < 900 && D.stage !== 'gone' && (e.hT = (e.hT ?? 1.5) - dt) <= 0) { e.hT = 1.5; F.hp -= this.pick({ easy: 8, normal: 12, hard: 15 }); this.shoot(e.pos, F, 0.05, 18); } }
    if (F.hp <= 0 && F.alive) { F.hp = 1; this.facts.failed = 'drover'; }
  }
  // Whistler: out of the crowd, over the grass, and off
  _whistle(dt) {
    const D = this.drove; if (this.wT < 0) { if (this.phase === 3 && D && (D.stage === 'sat' && D.sat > 7 || D.stage === 'run' || D.stage === 'gone')) { this.wT = 0; this.once('i47Grass', 7, 0, 10); this.tell.toast('Somebody runs for the aircraft', 'info'); } return; }
    this.wT += dt; if (this.wT > 6.5 && !this.lastGun && !this.whistler) { this.lastGun = this.stand([{ kind: 'gun', ...c(-262, 60), k: { armour: 60, gunHit: 1.6, flakRange: 0, gunRange: 1500 } }])[0] ?? { dead: true, e: { alive: false } }; this.once('i47Gun', 7, 0.2, 8); }
    if (!this.whistler && this.lastGun && this.wT > 9 && (this.fallen([this.lastGun], () => { this.shots++; }) === 0 || this.wT > 40 || this.phase > 3)) this._off();
    const f = this.whistler; if (f?.alive && f.pilot) this._climb(f, dt);
  }
  _off() {
    const C = this.C, s = this.spot(CAMP.plane.u - 8, CAMP.plane.v, 1.6), f = C.spawnFriends?.(1, { bearing: 0, distance: 1200, hold: 2, quiet: true })?.[0]; this.camp()?.plane?.(false); if (!f) { this.whistler = { alive: false }; return; } const h = CAMP.strip.h; f.name = 'Whistler'; f.tag = f.tagHit = null; f.hp = f.maxHp = 900; f.pos.copy(s); f.fwd.set(-Math.sin(h), 0, -Math.cos(h)); f.speed = 4; f.vel.copy(f.fwd).multiplyScalar(4); f.bank = 0; f.pilot = () => {}; this.off0 = 0; this.whistler = f; C._pose?.(f); this.once('i47Roll', 7, 0.6, 9);
  }
  _climb(f, dt) {
    const C = this.C; this.off0 += dt; f.state = 'transit'; f.target = null; f.dist = f.pos.distanceTo(C.player.pos); if (f.air === undefined || f.rolls !== this) { f.rolls = this; f.air = 0; }
    f.speed = Math.min(210, f.speed + (f.air ? 9 : 17) * dt); if (f.speed > 78) f.air = Math.min(1, (f.air || 0.01) + dt * 0.5); const up = f.air * 0.30; f.fwd.y = 0; f.fwd.normalize(); f.fwd.y = up; f.fwd.normalize(); f.pos.addScaledVector(f.fwd, f.speed * dt); const g = this.land(f.pos.x, f.pos.z); if (!f.air) f.pos.y = g + 1.6; else f.pos.y = Math.max(f.pos.y, g + 3); f.vel.copy(f.fwd).multiplyScalar(f.speed); C._pose?.(f);
    if (f.pos.y > g + 190) this._free();
  }
  _free() { const f = this.whistler; if (this.phase === 4 && !f) { const g = this.C.spawnFriends?.(1, { bearing: 40, distance: 420, hold: 3, quiet: true })?.[0]; if (g) { g.name = 'Whistler'; g.hp = g.maxHp = 900; this.whistler = g; g.after = 'jets'; } } else if (f?.alive && f.pilot) { f.pilot = null; f.after = 'jets'; f.target = null; f.pickT = 0; } if (!this.freed) { this.freed = true; this.once('i47Air', 6, 0.4, 9); } }

  step(dt, n, run) {
    const f = this.facts, C = this.C, P = C.player; this._beams(dt); this._huts(); for (const r of this.pits) this.hide(r, n < 1); for (const r of this.towers) this.hide(r, n < 2);          // (one mark for the island, then the guns, then the towers: not ten boxes on one another)
    if (n >= 3) this._whistle(dt);
    if (n === 0) {
      const by = this.eyes.update(dt), d = this.far(this.spot(0, 0, 0, _v)); f.far = Math.max(0, d - 1300); if (by && this.unseen) { this.unseen = false; this.once('a47Seen', 6, 0, 6); const q = c(-2600, 2600); this.come(2, 'fighter', q.x, q.z, 700, { x: 0, z: 0 }, { hold: 6 }); this.tell.toast('They have seen you: fighters', 'bad'); f.complete = true; }
      if (d < 1300) f.complete = true; if (this.pt > 12) this.once('i47First', 5, 0, 10);
    } else if (n === 1) {
      if (this.pt < 0.5) for (const r of this.pits) this.sleep(r, false); const left = this.fallen(this.pits, r => { this.shots++; this.pitsLeft = this.pitsLeft.filter(i => i !== r.i); }); f.total = 4; f.done = 4 - left; f.complete = this.pt > 1 && left === 0; this._towers();
    } else if (n === 2) {
      if (this.pt < 0.5) for (const r of this.towers) this.sleep(r, false); const left = this._towers(); f.total = 6; f.done = 6 - left; f.complete = this.pt > 1 && left === 0; if (left === 3) this.once('v47Half', 5, 0.3, 8);
      if (C.target?.kind === 'tower' && C.missiles?.some?.(m => m.alive && m.mine)) this.once('x47Gun', 6, 0, 5);
    } else if (n === 3) {
      this._cover(dt); const D = this.drove, s = D?.stage; if (this.pt > 82 && !this.late && D?.f) { this.late = true; const q = c(-5200, -2500); this.come(this.pick({ easy: 1, normal: 2, hard: 2 }), 'fighter', q.x, q.z, 700, c(CAMP.drover.u, CAMP.drover.v), { hold: 6, prey: D.f }); this.tell.toast('Fighters, coming for Drover', 'bad'); } f.left = D ? D.left() : undefined; if (D?.f && !D.f.alive) f.failed = 'drover'; if (s === 'up' && D.f.pos.y > this.river0 + 40 || s === 'gone') { this.aboard = true; f.left = 0; f.complete = !!this.whistler || this.wT > 46; }
    } else if (n === 4) { if (this.pt > 9) this.once('i47Home', 5, 0, 10); this.fleet.update(dt); } void run; void P;
  }
  _towers() { return this.fallen(this.towers, r => { this.shots++; this.towersLeft = this.towersLeft.filter(i => i !== r.i); this._dark(r.i); this.tell.toast(this.towersLeft.length ? 'A lamp is out' : 'Every lamp is out', 'good'); r.e.wreck = false; r.e.sink = 0; }); }
  points(put, n) {
    if (n === 0) { const p = this.spot(0, 0, 60, _v); put(p.x, p.y, p.z, 'Lantern Island'); return; }
    if (n === 1) { for (const r of this.pits) if (!r.dead) put(r.e.pos.x, r.e.pos.y, r.e.pos.z, 'Guns'); return; }
    if (n === 2) { for (const r of this.towers) if (!r.dead) put(r.e.pos.x, r.e.pos.y + 3, r.e.pos.z, 'Tower'); return; }
    if (n === 3) { const F = this.drove?.f; if (F?.alive) put(F.pos.x, F.pos.y + 8, F.pos.z, 'Drover'); for (const b of this.fleet.list) if (!b.dead) put(b.pos.x, b.pos.y + 8, b.pos.z, 'Gun boat'); if (this.lastGun && !this.lastGun.dead) put(this.lastGun.e.pos.x, this.lastGun.e.pos.y, this.lastGun.e.pos.z, 'The last gun'); }
  }
  // back again: up the river, low, or over it
  again() { const w = this.phase === 0 ? { x: UP[1][0], z: UP[1][1], y: 110 } : { ...c(-1700, 900), y: 420 }, t = this.phase === 0 ? { x: UP[4][0], z: UP[4][1] } : c(0, 0); this.eyes.shy(8); this.tell.setOff(this.goal.x + w.x, w.y, this.goal.z + w.z, t.x - w.x, t.z - w.z); return true; }
  has(f) { return !!f && (f === this.drove?.f || f === this.whistler); } shot() {}
  down(f) { if (f === this.drove?.f && this.phase === 3) this.facts.failed = 'drover'; }
  mine(e) { return this.own.some(r => r.e === e) || !!e?.boat; }
  rows() { const out = []; if (this.unseen && this.phase >= 1) out.push(['Not seen on the river', 'Yes', 800]); if (this.shots) out.push(['Towers, guns, boats', String(this.shots), this.shots * 260]); if (this.aboard) { out.push(['Prisoners out', '90', 2000]); out.push(['No hut touched', this.huts ? 'No' : 'Yes', this.huts ? 0 : 1000]); } return [...out, ...this.mercy()]; }
  keep() { return { ...super.keep(), unseen: this.unseen, pits: [...this.pitsLeft], towers: [...this.towersLeft], huts: this.huts, aboard: this.aboard, shots: this.shots, boats: this.boatsDown }; }
  tellTest() { return `towers ${this.towersLeft.length} huts ${this.huts} drover ${this.drove?.stage} ${Math.round(this.drove?.s ?? 0)} hp ${Math.round(this.drove?.f?.hp ?? 0)} boats ${this.fleet.left()} w ${this.wT.toFixed(0)} ${this.whistler?.pilot ? 'rolls' : ''}`; }
  release() { super.release(); this.fleet.release(); this.drove?.release(); this.beams?.hide(); const T = this.camp(); if (T) { T.lamps?.(1); T.people?.(0); T.plane?.(true); for (let i = 0; i < 6; i++) T.tower?.(i, { on: true, dead: false }); } if (this.whistler?.pilot) this.whistler.pilot = null; this.whistler = null; }
}
void goHome;
