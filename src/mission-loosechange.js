// "Loose Change", the seventy-fifth: late copper sun, shadows a mile long. The Payroll leaves the capital: thirty cars, two hundred fifty miles an hour, dead straight for the Slot, with everything nine years took, and in the last car behind the engine the Charter's great
// seal: no seal, no signature. He flies along with it, low over the wheat: near it he keeps its speed with the throttle let go (`flight.pace`), boost brings him up on it, the brake lets it go ahead. The coupling that glows is the one that's loose enough for the gun: from
// the back, one after another. What's cut off rolls out, sways, goes over the bank and bursts: coins over eight miles of country, and out of every village come people with buckets. Guns on flat cars that turn slowly, bridges to hop, cuttings where there's no room beside
// it, two pairs of fighters down the line; and the Slot is the clock: a line that gets shorter. The seal's car last; and Barley catches it with a tractor, more or less.
// `LooseChange` runs it. The train as numbers: src/payroll.js; its picture and the coins: src/payroll-look.js (`game.scenery.payroll`). No page in it: it runs in Node.
import * as THREE from 'three';
import { Charterlands, at, p2, me, foe, clamp, rnd } from './mission-charterlands.js';
import { Payroll, LINE75, SIDE } from './payroll.js';
import { HOPS } from './areas/charter-plan.js';
import { treesAt } from './areas/charter-shape.js';
import { hold as houses } from './areas/charter-solid.js';
import { GANTRIES } from './areas/charter-works-plan.js';          // (and the bridges over the line are solid in Node, too)

const K = LINE75, HOME = 'Little Debt', G = at(HOME), on = (s, side = 0, up = 0) => K.at(s, side, up, {}), spot = (s, side, up) => { const p = on(s, side); return { ...G(p.x, p.z), y: p.y + up }; };
const OVER = [...HOPS.filter(h => h.kind !== 'slot'), ...GANTRIES];
const S0 = K.from + 350, HALF = K.from + 8600, LAST = K.from + 18600;
export const LOOSECHANGE = {
  id: 'loose-change', name: 'Loose Change', place: 'The Payroll Line', sky: 'payday', hour: 'Late copper sun', kind: 'strike', act: 8, area: 'charter',
  blurb: 'Thirty cars, two hundred fifty miles an hour, and nine years of everybody\'s money.',
  medal: { name: 'Loose Change', text: 'Take the Payroll apart, and keep the seal out of the Slot.' },
  checkpoints: true, bar: 'To the Slot', barOnly: true,
  brief: ['a85Brief1', 'v85Brief2', 'b85Brief3'],
  expect: 'Get in low behind the train. Close to it you keep its speed by yourself. Shoot the coupling that glows, with the gun: boost to come up on it, brake to drop back. From the back, one after another, before it gets to the Slot.',
  suits: { by: 'gun', text: 'One with a good gun: a coupling is nothing for a missile.' },
  lives: 5, par: 250, ranks: { S: 12000, A: 9800, B: 6800, easy: { S: 8900, A: 7400, B: 5200 }, hard: { S: 12600, A: 10000, B: 7000 } },
  hints: { down: 'Stay behind the gun cars, or switch sides: they turn slowly. And don\'t fly in front of it.' },
  goal: { island: HOME, reach: 16000 },
  start: { at: { ...spot(K.from - 1500, -2300, 420), toward: spot(K.from + 1700, -100, 0) } },
  calls: { win: 'a85Win' },
  phases: [
    { goal: 'Catch the Payroll', plan: 'Get in low behind the Payroll', mood: 'payroll', objective: { type: 'job' }, start: { toast: 'There it goes. Get in behind it' }, done: { toast: 'You\'ve got its speed' }, rest: 0 },
    { goal: 'Cut the cars loose', plan: 'Shoot the couplings, from the back', mood: 'payroll', objective: { type: 'job' }, at: { ...spot(K.from + 200, -160, 120), toward: spot(K.from + 1400, 0, 0) }, start: { toast: 'Shoot the coupling that glows' }, done: { toast: 'Halfway there' }, rest: 0 },
    { goal: 'Cut the rest of them', plan: 'All of them, before the Slot', mood: 'payroll', objective: { type: 'job' }, at: { ...spot(HALF - 1300, -160, 130), toward: spot(HALF, 0, 0) }, done: { toast: 'Only the seal\'s car left' }, rest: 0 },
    { goal: 'The seal\'s car', plan: 'The seal\'s car, last of all', mood: 'boss', objective: { type: 'job' }, at: { ...spot(LAST - 900, -160, 120), toward: spot(LAST, 0, 0) }, start: { toast: 'One coupling. That\'s the seal' }, done: { toast: 'It\'s off!' }, rest: 0 },
    { goal: 'Watch it roll out', plan: false, mood: 'home', objective: { type: 'job' }, at: { ...spot(LAST, -300, 260), toward: spot(LAST + 1500, 0, 0) }, rest: 1 },
  ],
  plan: () => { const w = [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => p2(spot(K.from + (K.to - K.from) * t, 0, 0))), m = w[2]; return { centre: [(w[0][0] + w[5][0]) / 2, (w[0][1] + w[5][1]) / 2], span: 30000, aims: ['0.1', '1.0', '2.0', '1.0'], lines: [
    [{ t: 0, ...foe('cargo', 3, 'The Payroll', w[0], w[2], 0), path: w, h: 40, draws: 6, look: { at: w[1], d: 0.9, yaw: 30, pitch: 26 } }, { t: 0.45, side: 'goal', ring: { at: w[5], r: 700, name: 'The Slot' } }],
    [{ t: 0.05, ...foe('cargo', 1, 'The seal', w[1], w[3], 0), look: { at: m, d: 0.8, yaw: -20, pitch: 30 } }],
    [{ t: 0.05, ...me([w[0], w[1], w[2], w[3], w[4]], 160), look: { at: w[3], d: 1.2, yaw: 24, pitch: 34 } }],
  ] }; },
};

const near9 = v => { const d = v - 32768; return d - 65536 * Math.round(d / 65536); };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), Q = {}, A = [], SIL = { gunRange: 0, flakRange: 0, mslRange: 0 };
export class LooseChange extends Charterlands {
  constructor(...a) { super(...a); const w = this.was ?? {}; this.gone = w.gone ?? 0; this.s0 = w.s ?? null; this.pts = w.pts ?? 0; this.quick = w.quick ?? 0; this.low = w.low ?? 0; this.T = null; this.c = null; this.guns = []; this.age = 0; this.fl = this.C.flight; this.wasWet = this.fl?.wet; this.hop = 0; this.near = false; this.ahead = 0; this.jets9 = []; }
  get look() { return this.thing('payroll'); }
  get want() { const f = this.fl; return Math.max(this.pick({ easy: 96, normal: 106, hard: 113 }), (f?.stallSpeed ?? 90) + 12); }
  _train(n) {
    const g = Math.min(9, Math.max(this.gone, [0, 0, 4, 9, 9][n])), s = this.s0 ?? [S0, K.from + 1700, HALF, LAST, LAST + 600][n]; this.s0 = null; this.gone = g; this.T = new Payroll({ s, v: n ? this.want : 78, want: this.want, gone: g }, (what, c) => this._told(what, c)); this.look?.show(this.T); this.rails?.own(true);
    // its four guns: numbers of the fight that ride along
    this.guns = this.T.cars.filter(c => c.kind === 'gun').map((car, i) => ({ car, i: 3 - i, a: null, r: null, dead: car.gone }));
  }
  // (a gun is there for the fight only while its car is one of the last two groups: places for targets are few)
  _gun(q) { const c = q.car; q.r = this.stand([{ kind: 'gun', as: 'afloat', ...G(c.x, c.z), y: c.y + 2, k: { name: 'Gun car', tag: 'GUNS', armour: 90, score: 250, radius: 17, aim: 4, burn: 1, blast: 0.3, chain: 0, chainHit: 0, gunRange: 1000, gunEvery: 0.16, gunHit: this.pick({ easy: 0.7, normal: 1.2, hard: 2.0 }), gunSpread: 0.026, flakRange: 0, mslRange: 0 } }])[0] ?? null; }
  get rails() { return this.thing('rails'); }
  // the coupling that hangs on last: a target of its own, soft enough for a second or two of the gun
  _pin() {
    const g = this.T.last; if (g > 10 || this.c && !this.c.dead || this.T.s < K.from - 100 || this.t < (this.wait ?? 0)) return; const p = this.T.pin(Q), late = this._late(), base = this.pick({ easy: 44, normal: 70, hard: 96 }) * (g === 10 ? 3.6 : 1) * (late > 0 ? Math.max(0.4, 1 - late * 0.3) : 1);
    const r = this.stand([{ kind: 'fuel', as: 'afloat', ...G(p.x, p.z), y: p.y, k: { name: g === 10 ? 'The seal\'s coupling' : 'Coupling', tag: 'COUPLING', armour: Math.round(base), score: 0, size: 1, radius: 13, aim: 0.6, burn: 0, blast: 0.15, chain: 0, chainHit: 0, shy: () => 0, ...SIL }, even: true, calm: true }])[0]; if (!r) return; r.e.known = true; r.g = g; r.t = 0; this.c = r;
  }
  // how far behind he is, in couplings: whoever has a slow hand finds the next ones softer, and the train a little slower
  _late() { const u = clamp((this.T.s - K.from) / (K.to - K.from - 1200), 0, 1); return u * 11 - (this.T.last - 1) - 0.8; }
  _told(what, c) {
    const C = this.C, L = this.look, P = C.player; if (what === 'loose') { return; } const p = this.world(c?.x ?? 0, c?.z ?? 0, (c?.y ?? 0) + 2, _w);
    if (what === 'off') { for (let i = 0; i < 16; i++) { const e = i & 3; C._spawn?.(e ? 'spark' : 'dust', _v.set(p.x + rnd(6), p.y - 1, p.z + rnd(6)), K.dx * c.v * 0.6 + rnd(14), 9 * Math.random(), K.dz * c.v * 0.6 + rnd(14), e ? 0.9 : 1.6, e ? 0.9 : 3, e ? 0 : 13); } return; }
    if (what === 'open') { L?.lid(c); L?.coins.burst(c.x, c.y + 9, c.z, K.dx * c.v * 0.66, K.dz * c.v * 0.66, 180, 33, 15); L?.folk(c.s); if (this.t > (this.jingle ?? -9) + 0.7) { this.jingle = this.t; this.tell.boom?.(p.clone(), 1, 'coinBurst'); } for (let i = 0; i < 5; i++) C._spawn?.('spark', _v.set(p.x + rnd(9), p.y + 7, p.z + rnd(9)), K.dx * c.v * 0.7 + rnd(16), 16 * Math.random(), K.dz * c.v * 0.7 + rnd(16), 1.1, 1.2, 0); return; }
    if (what === 'burst') { L?.coins.burst(c.x, c.y + 3, c.z, K.dx * c.v * 0.6, K.dz * c.v * 0.6, 60, 20, 16); L?.folk(c.s); for (let i = 0; i < 9; i++) C._spawn?.('dust', _v.set(p.x + rnd(8), p.y - 1, p.z + rnd(8)), K.dx * c.v * 0.3 + rnd(9), 8 * Math.random(), K.dz * c.v * 0.3 + rnd(9), 3.2, 4, 26); if (this.t > (this.jingle ?? -9) + 0.9) { this.jingle = this.t; this.tell.boom?.(p.clone(), 1, 'coinBurst'); } return; }
    if (what === 'seal') { this.sealAt = this.t; this.tell.boom?.(p.clone(), 1, 'sealDown'); L?.tractor(c.x + K.dx * 25, c.z + K.dz * 25, Math.atan2(-K.dz, -K.dx)); }
    if (what === 'slot' && this.T.last <= 10 && this.phase < 4) this.facts.failed = 'The seal made it into the Slot'; void P;
  }

  begin(n) {
    const go = (s, f) => this.after3(s, f);
    // (taken up again from a checkpoint the part before it is begun first, and two seconds later this one: the train stands where this one begins)
    this.begun = (this.begun ?? 0) + 1; if (!this.T || this.begun === 2 && this.t < 5) { for (const g of this.guns) if (g.r && !g.r.dead) { this.C.remove?.(g.r.e); g.r.dead = true; } if (this.c && !this.c.dead) { this.C.remove?.(this.c.e); this.c.dead = true; } this.c = null; this._train(n); }
    if (n === 0) { this.once('a85Go', 8, 0.5, 8); go(7, () => this.once('w85Low', 7, 0, 8)); }
    if (n === 1) { this._pin(); this.once('w85Glow', 8, 0.4, 7); }
    if (n === 3) { this.wait = Math.max(this.wait ?? 0, this.t + 5); this.once('v85Seal', 9, 0.6, 7); }
    if (n === 4) { this.once('w85SealOff', 9, 0.2, 6); for (const e of this.jets()) this.home(e, 1, 0.3); if (this.T.last <= 10) { this.T.cut(); } }
  }
  // ---- beside it: its speed, and a floor low over the wheat
  _pace(n, dt) {
    const f = this.fl, P = this.C.player; if (!f) return; const m = this.map(P.pos, Q); K.along(m.x, m.z, A); this.ps = A[0]; this.pv = A[1]; const c = this.T.last <= 10 ? this.T.pin(_w).x !== undefined && this.T.first(this.T.last) : null, cs = c ? c.s + c.long / 2 : this.T.s, behind = cs - this.ps, up = P.pos.y - on(clamp(this.ps, K.from - 900, K.to)).y; this.behind = behind; this.up1 = up;
    const F = f.forward, along = F.x * K.dx + F.z * K.dz, close = n < 4 && !P.dead && along > 0.72 && Math.abs(this.pv) < 420 && up < 300 && behind > -800 && behind < 1500; this.near = close; const k = this.pick({ easy: 0.13, normal: 0.11, hard: 0.09 }); if (close) { this.slot9 = cs - this.T.tail() + 62; const b = behind - this.slot9, v = this.T.v + (b > 0 ? Math.min(150, Math.sqrt(b * 58 + 1) - 1) * Math.min(1, b / 60) : clamp(b * k, -13, 0)); f.pace = f.pace == null ? v : f.pace + clamp(v - f.pace, -90 * dt, 60 * dt); } else f.pace = null; this.beside = Math.abs(this.pv) < 300 && up < 200; if (this.look) this.look.near = this.beside;
    f.ski = this.beside ? 11 : 0; if (this.beside && f.agl < 60) this.low += dt; if (behind < -320 && behind > -1500 && Math.abs(this.pv) < 500 && n > 0 && n < 4) { this.ahead += dt; if (this.ahead > 2.5) this.once('a85Front', 6, 0, 5); }
  }
// (the land's own walls take him for somebody who flies into a hillside as soon as he's under forty meters; here he may be at eleven: only what somebody built holds him off)
  _wet(on) {
    const f = this.fl; if (!f) return; if (on && (!this.view9 || f.view !== this.view9)) f.view = this.view9 ??= (...a) => this._view(...a); else if (!on && f.view === this.view9) f.view = null; if (on && !this.wet9) { const old = f.wet, walls = f.walls; this.wet9 = (x, z) => !!this.beside && !(treesAt(near9(x), near9(z)) > 2) || !!old?.(x, z); this.walls9 = q => { if (!this.beside || q.agl > 48) return walls?.(q) ?? false; const h = houses(q); if (q.rub) { q.rub.soft = false; q.rub.easy = true; } return h; }; this.old9 = old; this.old8 = walls; f.wet = this.wet9; f.walls = this.walls9; }
    else if (!on && this.wet9) { if (f.wet === this.wet9) f.wet = this.old9; if (f.walls === this.walls9) f.walls = this.old8; this.wet9 = null; f.pace = null; f.ski = 0; }
  }

  // (a button that goes down while he looks back ends it: not one he has been holding all along)
  _press(L) { const f = this.fl, b = (f.boost ?? 0) > 0.6, r = (f.brake ?? 0) > 0.6, was = L.was ??= [b, r]; const hit = b && !was[0] || r && !was[1]; if (!b) was[0] = false; if (!r) was[1] = false; return hit; }
  // ---- how it's looked at: from higher up and a little to the side, down on the row of cars, so that the train fills the middle and his own aircraft the lower corner; and twice for two seconds back at what he has let loose
  _view(at, to, up, dt) {
    const T = this.T, P = this.C.player, n = this.phase; if (!T) return; const want = this.near && n >= 0 && n < 4 && !P.dead ? 1 : 0; this.vk = (this.vk ?? 0) + (want - (this.vk ?? 0)) * Math.min(1, dt * 1.6); const L = this.back9;
    if (L && (L.t += dt) < 2.1 && !P.dead && !(L.t > 0.6 && this._press(L))) { const c = L.car, q = this.world(c.x, c.z, c.y + 7, _w); L.side ??= (this.pv ?? 0) < 0 ? -1 : 1; at.set(P.pos.x + K.dx * 26 - K.dz * L.side * 13, P.pos.y + 7, P.pos.z + K.dz * 26 + K.dx * L.side * 13); const f = Math.min(1, L.t * 2.5); to.set(P.pos.x + (q.x - P.pos.x) * f, P.pos.y + (q.y - P.pos.y) * f, P.pos.z + (q.z - P.pos.z) * f); if (at.distanceTo(to) < 30) to.addScaledVector(_v.set(K.dx, 0, K.dz), -40); up.set(0, 1, 0); return; } this.back9 = null;
    // (always from his right: he's in the lower left then, clear of the buttons, and the train runs up the middle)
    const k = this.vk; if (k < 0.01) return; const rx = -K.dz, rz = K.dx; at.x += (rx * 13 - K.dx * 3) * k; at.z += (rz * 13 - K.dz * 3) * k; at.y += 5.5 * k; const g = on(Math.min(K.to, this.ps + 190), SIDE, 6), q = this.world(g.x, g.z, g.y, _w), d0 = _v.copy(to).sub(at).normalize(), x0 = d0.x, y0 = d0.y, z0 = d0.z, d1 = _v.copy(q).sub(at).normalize(), m = 0.60 * k; to.set(at.x + (x0 + (d1.x - x0) * m) * 60, at.y + (y0 + (d1.y - y0) * m) * 60, at.z + (z0 + (d1.z - z0) * m) * 60);
  }

  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, T = this.T, L = this.look; if (L && !L.on) L.show(T); this.age += dt; { const b = this.behind ?? 999; T.want = (n === 1 || n === 2 || n === 3 ? Math.max((this.fl?.stallSpeed ?? 80) + 10, this.want - clamp(this._late(), 0, 2.5) * 6) : this.want) + (n < 4 && this.pt > (n ? 0 : 5) && b < (this.slot9 ?? 180) - 45 && b > -2600 && Math.abs(this.pv ?? 0) < 900 ? Math.min(46, ((this.slot9 ?? 180) - 45 - b) * 0.17) : 0); } T.update(dt); this._wet(true); this._pace(n, dt); this.sure = clamp((K.to - T.s) / (K.to - K.from), 0, 1);
    // the targets ride along
    const c = this.c, vx = K.dx * T.v, vz = K.dz * T.v; if (c && !c.dead) { c.t += dt; T.pin(Q, c.g); const p = this.world(Q.x, Q.z, Q.y, _w), e = c.e; if (e.alive) { if (this.near && c.t > 8 && e.hp > 1) e.hp = Math.max(1, e.hp - e.maxHp * dt / 14); if (e.k) e.k.radius = 13 + clamp((c.t - 8) * 0.6, 0, 10);          /* (it wears by itself, the longer he works at it: whoever's aircraft can't point its nose at it gets it, too) */ e.base = Q.y; e.pos.set(p.x, Q.y + 1.2, p.z); e.vel?.set?.(vx, 0, vz); } else { c.dead = true; this._cut(c); } }
    for (const g of this.guns) {
      if (g.dead) continue; const q = g.car, wake = !q.free && q.g <= T.last + 1 && n > 0 && n < 4; if (!wake || g.r && !g.r.e.alive) { if (g.r) { if (g.r.e.alive && !g.r.dead) C.remove?.(g.r.e); g.r.dead = true; g.dead = true; } continue; } if (!g.r) this._gun(g); if (!g.r) continue;
      const e = g.r.e, p = this.world(q.x, q.z, q.y + 2, _w); e.base = q.y + 1; e.pos.set(p.x, q.y + 6, p.z); e.vel?.set?.(vx, 0, vz);
      // (it turns after him, slowly: whoever goes over to the other side has a few seconds)
      const to = Math.atan2(P.pos.z - p.z, P.pos.x - p.x); g.a ??= to; const d = Math.atan2(Math.sin(to - g.a), Math.cos(to - g.a)), w = this.pick({ easy: 0.35, normal: 0.5, hard: 0.75 }) * dt; g.a += clamp(d, -w, w); L?.gun(g.i, g.a); this.sleep(g.r, Math.abs(d) > 0.3 || P.dead);
    }
    if (T.v > 40 && (this.dustT = (this.dustT ?? 0) - dt) <= 0 && Math.abs(this.behind ?? 9e9) < 2600) { this.dustT = 0.07; const q = on(T.tail() - 4, SIDE, 2), p = this.world(q.x, q.z, q.y, _w); C._spawn?.('dust', _v.set(p.x + rnd(5), p.y, p.z + rnd(5)), vx * 0.35 + rnd(6), 3 + 3 * Math.random(), vz * 0.35 + rnd(6), 1.1, 1.6, 8); if (Math.random() < 0.10) { const w = on(T.s - 20, SIDE, 12.4), z = this.world(w.x, w.z, w.y, _w); C._spawn?.('spark', _v.copy(z), vx * 0.8 + rnd(10), 5 * Math.random(), vz * 0.8 + rnd(10), 0.5, 0.9, 0); } }
    if (n === 0) { const d = Math.hypot(this.behind, this.pv); f.far = Math.max(0, this.behind); f.complete = this.near && this.behind < 760 && Math.abs(this.pv) < 200 && this.up1 < 190 && this.T.s > K.from + 1500 || this.pt > 40 && d < 2500; if (this.pt > 26) this.once('w85Low', 7, 0, 6); return; }
    // what comes down the line, and what's in the way
    if (T.s > K.from + 5600) this._pair(0, 'a85Jets'); if (T.s > K.from + 14300) this._pair(1, 'a85Jets2'); if (n < 4) this._hops(); for (const q of this.jets9) if (q.t < this.t) { for (const e of q.list) if (e.alive && !this.leaving.has(e)) this.home(e, -1, 0.4); q.t = 1e9; }
    if (n === 1 || n === 2) { this._pin(); f.total = 28; f.done = 28 - T.left; f.complete = T.last > (n === 1 ? 4 : 9); if (n === 1 && this.pt > 14) this.once('c85Hello', 5, 0, 9); if (T.s > K.to - 8050) this.once('a85Slot', 8, 0, 8); if (T.s > K.to - 3200) this.once('a85Hurry', 9, 0, 7); return; }
    if (n === 3) { this._pin(); f.far = Math.max(0, K.to - T.s); f.complete = T.last > 10; if (T.s > K.to - 3200) this.once('a85Hurry', 9, 0, 7); return; }
    // it rolls out; a film of it, with a tractor in it
    const S = T.cars[1]; if (S.v < 34 && !this.b9) { this.b9 = true; this.once('b85Catch', 9, 1.2, 8); } if (S.rest && !this.film) { this.film = 1; const B = this.tell.boss?.(); if (B?.glimpse && !P.dead) {
      // (from whichever side the ground lets one look: the line runs through cuttings, too; and so high that nothing of the land and none of its trees is in between; else from beside the rails)
      const t = this.world(S.x + K.dx * 8, S.z + K.dz * 8, S.y + 4, new THREE.Vector3()), look = side => { const e = this.world(S.x + K.dx * (54 + 130 / Math.abs(side)) - K.dz * side, S.z + K.dz * (54 + 130 / Math.abs(side)) + K.dx * side, S.y + 10, new THREE.Vector3()); let up = 0; for (let k = 0; k <= 10; k++) { const u = k / 10 * 0.9, x = e.x + (t.x - e.x) * u, z = e.z + (t.z - e.z) * u, y = e.y + (t.y - e.y) * u, g = Math.max(this.land(x, z), this.land(x + 7, z), this.land(x - 7, z), this.land(x, z + 7), this.land(x, z - 7)) + 6 * (1 - u) + 1 + (treesAt(near9(x), near9(z)) > 1 ? 24 : 0); up = Math.max(up, (g - y) / (1 - u)); } e.y += up; return { e, up: up + (Math.abs(side) < 20 ? 3 : 0) }; }, [{ e }] = [42, -42, 8, -8].map(look).sort((a, b) => a.up - b.up); B.glimpse({ s: 6.2, eye: e, at: t, fov: 44 }); } this.once('v85Look', 8, 2.4, 9); this.after3(8, () => this.once('c85Out', 7, 0, 9)); }
    f.complete = S.rest && this.t > (this.sealAt ?? 1e9) + 12.5;
  }
  _cut(c) {
    const T = this.T, g = T.cut(); this.gone = g; const n = T.cars.filter(q => q.g === g).length, p = c.e.pos; this.tell.boom?.(p.clone(), 1, 'couplingShot'); for (let i = 0; i < 16; i++) this.C._spawn?.('spark', _v.copy(p), K.dx * T.v * 0.6 + rnd(24), 14 * Math.random(), K.dz * T.v * 0.6 + rnd(24), 0.9, 1.1, 0); this.pts += n * 130; if (c.t < 9) { this.quick++; } this.c = null; if (g === 1 || g === 3) this.after3(3.8, () => { this.back9 = { t: 0, car: T.cars[T.first(g).i + 1] }; });          // (they roll back past him: just then)
    if (g < 10) this.tell.toast(T.left ? `${n} loose, ${T.left} to go` : 'That\'s all the money', 'good'); const say = { 1: 'b85One', 2: 'w85Two', 3: 'v85Nine', 4: 'b85Buckets', 5: 'c85Count', 6: 'w85Half' }[g]; if (say) this.once(say, 7, 2.6, 7); if (T.cars.some(q => q.kind === 'gun' && q.g === T.last)) this.once('a85Gun', 7, 0.8, 6); this.wait = this.t + (g === 9 ? 5 : g === 4 ? this.pick({ easy: 15, normal: 15, hard: 12 }) : this.pick({ easy: 11, normal: 11, hard: 9 })) * (this._late() > 0.5 ? 0.3 : 1);
  }
  _pair(i, key) { if (this.jets9[i]) return; const p = on(Math.min(K.to, this.T.s + 5200), 500), g = G(p.x, p.z), q = on(this.T.s + 1200), list = this.come(this.pick({ easy: 1, normal: 2, hard: 2 }), 'fighter', g.x, g.z, 620, G(q.x, q.z), { hold: this.pick({ easy: 8, normal: 6, hard: 5 }) }); this.jets9[i] = { list, t: this.t + this.pick({ easy: 26, normal: 34, hard: 46 }) }; this.once(key, 8, 0.2, 7); }
  _hops() { const s = this.ps ?? 0; for (const h of OVER) { if (s < h.s - 900 || s > h.s - 250) continue; (this.seenHops ??= new Set()); if (this.seenHops.has(h.s)) continue; this.seenHops.add(h.s); if (h.kind === 'bridge') { if (!this.once('a85Bridge', 8, 0, 4)) this.tell.toast('Bridge: hop it', 'info'); } else if (h.kind === 'signals') { if (!this.once('a85Bridge', 8, 0, 4)) this.tell.toast('Signal bridge: hop it', 'info'); } else if (h.kind === 'foot') this.tell.toast('Footbridge: they\'re waving', 'info'); else if (!this.once('a85Cut', 8, 0, 5)) this.tell.toast('Cutting: stay above it', 'info'); } }

  // set down again behind it, in its lane, with its speed
  again() { if (!this.T) return false; const s = this.T.tail() - 750, p = on(s, -120), w = this.world(p.x, p.z, 0, _v); this.tell.setOff(w.x, p.y + 150, w.z, K.dx, K.dz); return true; }
  points(put, n) {
    const T = this.T; if (!T) return; if (n === 0) { const q = on(T.tail(), SIDE), p = this.world(q.x, q.z, q.y + 9, _w); put(p.x, p.y, p.z, 'Payroll'); return; }
    if (n < 4 && this.c && !this.c.dead) { const e = this.c.e.pos; put(e.x, e.y + 5, e.z, 'Coupling'); } else if (n === 4) { const c = T.cars[1], p = this.world(c.x, c.z, c.y + 8, _w); put(p.x, p.y, p.z, 'Seal'); }
  }
  mark(marks, pool, phase) { const r = super.mark(marks, pool, phase); for (const k of marks) k.word = { Payroll: 'PAYROLL', Coupling: 'COUPLING', Seal: 'THE SEAL' }[k.name] ?? null; return r; }
  // the coupling glows: red hot, and brighter the nearer it is to going
  glow(S, cam, now) { const c = this.c; if (!c || c.dead || !c.e.alive) return; const p = c.e.pos, d = p.distanceTo(cam); if (d > 5000) return; const k = 0.62 + 0.38 * Math.sin(now * 8), hurt = 1 - c.e.hp / c.e.maxHp; S.add(_w.copy(p), Math.max(2.4, d * 0.006), (9 + 14 * hurt) * k, (3.4 + 6 * hurt) * k, 0.7 * k, 0, 0, 0); S.add(_w, Math.max(7, d * 0.013), 2.4 * k, 0.8 * k, 0.14 * k, 0, 0, 0); }
  rows() { const T = this.T, n = T ? 28 - T.left : 0; return [...(n ? [['Cars full of money', `${n} of 28`, this.pts]] : []), ...(this.phase >= 4 ? [['The great seal', 'Caught by a tractor', 1500]] : []), ...(this.quick ? [['Couplings gone in no time', String(this.quick), this.quick * 160]] : []), ...(this.low > 20 ? [['Low over the wheat', `${Math.round(this.low)} s`, Math.min(800, Math.round(this.low) * 8)]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), gone: this.T ? Math.min(9, this.T.last - 1) : this.gone, pts: this.pts, quick: this.quick, low: this.low }; }
  release() { super.release(); this._wet(false); const L = this.look; L?.show(null); this.rails?.own(false); }
}
