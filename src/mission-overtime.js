// "Overtime", the seventy-second: a gray noon over the factory town. The shift's been in there for thirty hours, the doors are locked, and off the end of the Line a new fighter rolls every ninety seconds, takes off, and comes for him. He shoots the locks off four gates
// and the people stream out, into the pub. But the Line runs by itself. So he flies in at one end of it: eighteen hundred meters of hall, hammers forty meters wide that come down in a beat, furnaces, cranes with wings on their hooks, and before the far end the master
// clock. A hammer is up (he goes under it) or down (he goes over it): a green frame says which, honestly, because the hammer waits for whoever is on his way (src/areas/charter-line-solid.js). Then it turns out there's a spare clock at the other end, the lights
// go, everything runs faster, and he goes back the way he came. After that, for the first time in nine years, it's quiet, and somebody turns a radio on.
// `Overtime` runs it. The hall is charter-line.js to look at (`game.scenery.line8`), the town charter-works.js (`game.scenery.overtime`). No page in it: it runs in Node.
import * as THREE from 'three';
import { Charterlands, at, p2, me, foe, clamp, rnd } from './mission-charterlands.js';
import { GATES, LEVEL as Y } from './areas/charter-works-plan.js';
import { hall, tick, rest, wayIn, LINE1, CLOCKS, HAMMERS, place as inHall } from './areas/charter-line-solid.js';

const G = at('Overtime'), W0 = LINE1.x0, E0 = LINE1.x1, Z = LINE1.z, EVERY = 90;
export const OVERTIME = {
  id: 'overtime', name: 'Overtime', place: 'Overtime', sky: 'grindstone', hour: 'Gray noon', kind: 'strike', act: 8, area: 'charter',
  blurb: 'The shift\'s been in there for thirty hours. Somebody should clock them out.',
  medal: { name: 'Overtime', text: 'Fly through the Line twice and stop both clocks.' },
  checkpoints: true, bar: 'Next plane', barOnly: true,
  brief: ['a82Brief1', 'b82Brief2', 'v82Brief3'],
  expect: 'Shoot the locks off four gates. Then fly through the big hall: the green frame is the way past each hammer, under it or over it. Brake if it\'s too quick. The clock\'s at the far end, and the gun will do.',
  suits: { by: 'turn', text: 'One that turns well and slows down well. The hall doesn\'t care how fast you are.' },
  lives: 5, par: 260, ranks: { S: 12200, A: 9800, B: 6800, easy: { S: 9500, A: 7700, B: 5400 }, hard: { S: 13800, A: 11000, B: 7600 } },
  hints: { down: 'Brake before you go in, and fly for the green frame. It never lies.' },
  goal: { island: 'Overtime', reach: 6000 },
  start: { at: { ...G(-9300, -10300), y: 620, toward: G(-4600, -8300) } },
  calls: { win: 'a82Win' },
  phases: [
    { goal: 'Shoot off the four locks', plan: 'Shoot off the four locks', mood: 'charter', objective: { type: 'job' }, start: { toast: 'Four gates, four locks' }, tips: [{ at: 26, toast: 'One new fighter every 90 seconds' }], done: { toast: 'Everybody\'s out' }, rest: 1 },
    { goal: 'Through, to the clock', plan: 'Through the Line, to the clock', mood: 'boss', objective: { type: 'job' }, at: { ...G(-8300, -7900), y: 330, toward: G(W0, Z) }, start: { toast: 'In at the west end' }, done: { toast: 'The clock\'s dead' }, rest: 0 },
    { goal: 'Fresh off the Line', plan: 'Whatever just rolled off the Line', mood: 'duel', objective: { type: 'job' }, at: { ...G(-900, -7300), y: 700, toward: G(1500, -7400) }, start: { toast: 'They rolled out a whole batch' }, done: { toast: 'It\'s still running' }, rest: 0 },
    { goal: 'Back, to the spare clock', plan: 'Back through, to the spare clock', mood: 'boss', objective: { type: 'job' }, at: { ...G(900, -7850), y: 360, toward: G(E0, Z) }, start: { toast: 'Lights out, and it\'s running faster' }, done: { toast: 'It stopped' }, rest: 0 },
    { goal: 'Listen to that', plan: false, mood: 'home', objective: { type: 'job' }, at: { ...G(-5600, -7600), y: 300, toward: G(-7600, -7000) }, rest: 1 },
  ],
  plan: () => { const g = GATES.map(q => p2(G(q.x, q.z))), w = p2(G(W0, Z)), e = p2(G(E0, Z)); return { centre: p2(G(-3400, -7700)), span: 7600, aims: ['0.1', '1.0', '1.0', '2.0'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(G(-3250, -7500)), r: 2300, name: 'Overtime' }, look: { at: p2(G(-3250, -7500)), d: 1.2, yaw: -24, pitch: 40 } }, ...g.map((q, i) => ({ t: 0.25 + i * 0.12, side: 'goal', ring: { at: q, r: 170, name: GATES[i].name } })), { t: 0.75, ...foe('fighter', 1, 'One every 90 seconds', e, p2(G(400, -7000)), 500) }],
    [{ t: 0.05, ...me([p2(G(-7600, -7750)), w, e, p2(G(-1200, -7600))], 60), look: { at: p2(G(-3600, -7600)), d: 0.75, yaw: 12, pitch: 26 } }, { t: 0.55, side: 'goal', ring: { at: e, r: 190, name: 'The clock' } }],
    [{ t: 0.05, ...me([p2(G(-700, -7900)), e, w, p2(G(-6400, -7600))], 60) }, { t: 0.5, side: 'goal', ring: { at: w, r: 190, name: 'The spare' }, look: { at: p2(G(-3600, -7600)), d: 0.8, yaw: 170, pitch: 28 } }],
  ] }; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), Q = {}, SIL = { gunRange: 0, flakRange: 0, mslRange: 0 };
export class Overtime extends Charterlands {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.ajar = [...(w.ajar ?? [])]; this.open = this.ajar.length; this.broke = w.broke ?? 0; this.scratch = w.scratch ?? 0; this.rolled = w.rolled ?? 0; this.passes = w.passes ?? 0; this.clean = w.clean ?? 0; this.locks = []; this.clocks = []; this.nextT = this.pick({ easy: 40, normal: 30, hard: 16 }); this.was1 = false; this.hitT = -9; this.ding = 0; this.quiet = false; this.tries = 0;
    rest(); hall.help = 0; this.inHand();
  }
  get L8() { return this.thing('line8'); }
  get O8() { return this.thing('overtime'); }
  inHand() { const L = this.L8; if (L && !L.inHand) { L.whole(); L.inHand = true; } }
  spot(s, v, h, out = _v) { inHall(s, v, h, Q); return this.world(Q.x, Q.z, Q.y, out); }

  begin(n) {
    const go = (s, f) => this.after3(s, f), hard = this.pick({ easy: 0, normal: 1, hard: 2 }); this.inHand(); hall.still = false; hall.run = n === 3 ? this.pick({ easy: 1.0, normal: 1.18, hard: 1.4 }) : this.pick({ easy: 0.75, normal: 0.9, hard: 1.1 }); hall.help = this.pick({ easy: 0.95, normal: 0.7, hard: 0.4 }); this.dirty = 0; const L = this.L8;
    if (n > 0) for (const r of [...this.locks, ...(this.guns ?? [])]) if (!r.dead) { r.dead = true; if (r.e.alive) this.C.remove?.(r.e); } if (n > 0) for (const g of this.O8?.gates ?? []) { g.open(1); if (g.people) { g.people.go = 1; if (n === 4) g.people.run = 1; } } if (L) { L.lit = n === 3 ? 0.10 : 1; L.belt = n === 3 ? 15 : 7; if (n >= 2) L.clock(0, 1); if (n >= 4) L.clock(1, 1); }
    if (n === 0) {
      this.locks = this.stand(GATES.map(g => ({ kind: 'fuel', as: 'afloat', ...G(g.x + g.dx * 2.4, g.z + g.dz * 2.4), y: Y + 1, k: { name: 'Lock', tag: 'LOCK', armour: this.pick({ easy: 24, normal: 34, hard: 60 }), score: 0, size: 1, radius: 22, aim: 7, burn: 0, blast: 0.5, chain: 0, chainHit: 0, ...SIL }, calm: true }))); for (const [i, r] of this.locks.entries()) { r.e.known = true; r.i = i; if (this.ajar.includes(i)) { r.dead = true; this.C.remove?.(r.e); this._opens(i); } }          // (a gate that's open stays open, also for whoever begins again)
      this.guns = this.stand([[-2350, -8060, 30], ...(hard ? [[-3090, -7180, 30]] : []), ...(hard > 1 ? [[-1800, -8560, 33], [-4390, -8300, 31]] : [])].map(([x, z, h]) => ({ kind: 'gun', ...G(x, z), y: Y + h, k: { armour: 70, gunRange: this.pick({ easy: 1100, normal: 1300, hard: 1700 }), gunHit: this.pick({ easy: 0.7, normal: 1.1, hard: 2.2 }), flakRange: this.pick({ easy: 0, normal: 0, hard: 3000 }), flakHit: 4, flakEvery: 3.2 } })));
      go(1.5, () => this.once('b82Go', 8, 0, 9)); go(9, () => this.once('w82Smoke', 5, 0, 7)); go(this.nextT + 2, () => this.once('a82First', 7, 0, 8)); go(20, () => this.once('c82Hello', 6, 0, 12)); go(44, () => this.once('c82Lunch', 5, 0, 12));
    }
    if (n === 1) { this._clock(0); this.once('v82Runs', 8, 0.6, 9); go(7, () => this.once('a82Frame', 8, 0, 8)); go(20, () => this.once('w82Crazy', 4, 0, 6)); }
    if (n === 2) { const g = G(E0 + 60, Z), m = this.pick({ easy: 2, normal: 3, hard: 3 }); this.batch = this.come(m, 'fighter', g.x, g.z, 70, { x: g.x + 4000, z: g.z }, { hold: this.pick({ easy: 8, normal: 6, hard: 4 }), gap: 130 }); this.once('w82Another', 7, 2.6, 8); }
    if (n === 3) { this._clock(1); this.once('v82Spare', 9, 0.4, 8); go(6.5, () => this.once('c82Spare', 7, 0, 9)); go(14, () => this.once('a82Dark', 7, 0, 8)); }
    if (n === 4) this._quiet();
  }
  _opens(i) { const g = this.O8?.gates?.[i]; if (g) { g.open(1); if (g.people) { g.people.go = 1; g.people.run = 0.6; } } }
  _clock(i) { if (this.clocks.length) for (const r of this.clocks) this.hide(r); const c = CLOCKS[i], r = this.stand([{ kind: 'fuel', as: 'afloat', ...G(LINE1.x0 + c.s, Z), y: Y + c.h - 1, k: { name: 'Master clock', tag: i ? 'SPARE CLOCK' : 'CLOCK', armour: this.pick({ easy: 20, normal: 30, hard: 50 }), score: 0, size: 1, radius: 21, aim: 1, burn: 0, blast: 0.6, chain: 0, chainHit: 0, ...SIL }, calm: true }])[0]; if (!r) return; r.i = i; r.full = r.e.hp; r.e.known = true; this.clocks = [r]; }
  // off the end of the Line, down the strip and up: every ninety seconds as long as it runs, and never more than so many at a time
  _roll(dt, n) {
    if (n === 2 || n > 3 || this.quiet) { this.sure = null; return; } this.nextT -= dt; this.sure = clamp(1 - this.nextT / EVERY, 0, 1); if (this.nextT > 0) return; this.nextT = EVERY; const J = this.jets(this.tmp ??= []).length, most = this.pick({ easy: 1, normal: 2, hard: 3 }); if (J >= most) return;
    const w = n === 3 ? [W0 - 60, -4000] : [E0 + 80, 4000], g = G(w[0], Z), list = this.come(1, 'fighter', g.x, g.z, 55, { x: g.x + w[1], z: g.z }, { hold: this.pick({ easy: 9, normal: 7, hard: 5 }) }); this.rolled += list.length; if (list.length) { this.tell.toast('One more off the Line', 'bad'); }
  }
  step(dt, n) {
    const f = this.facts; this._hall(dt, n); this._roll(dt, n);
    if (n === 0) {
      const left = this.fallen(this.locks, r => { const i = r.i; this.ajar.push(i); this.open = this.ajar.length; this._opens(i); this.tell.boom?.(r.e.pos.clone(), 1, 'gateLock'); this.tell.toast(`${GATES[i].name} is open`, 'good'); this.once(['b82Gate1', 'w82Gate2', 'b82Gate3', 'v82Gate4'][this.open - 1], 7, 1.0, 8); });
      this.fallen(this.guns ?? []); f.total = 4; f.done = 4 - left; f.complete = !left && this.pt > 3; return;
    }
    if (n === 2) { const left = this.up(this.batch ?? []); f.total = this.batch?.length ?? 0; f.done = f.total - left; f.complete = this.pt > 4 && (!left || this.pt > 80); return; }
    if (n === 1 || n === 3) {
      const r = this.clocks[0], end = n === 1 ? W0 : E0, near = this.far(this.world(end, Z, 0, _v)); f.far = hall.inside ? undefined : near; if (!r) return;
      // (its back is steel: it stops only for whoever came through)
      if (hall.inside && r.e.alive && Math.abs(hall.s - CLOCKS[r.i].s) < 16 && Math.abs(hall.v) < 15 && Math.abs(hall.h - CLOCKS[r.i].h) < 15) { r.e.alive = false; this.C._hurt?.(6, 'rock'); this.tell.toast('Right through the dial', 'good'); }          // (whoever hasn't hit it may fly through it: that stops it, too)
      if (r.e.alive && r.e.hp < r.full && !hall.inside) { r.e.hp = r.full; if (this.t > (this.backT ?? 0)) { this.backT = this.t + 9; this.tell.toast('Its back is steel. Fly through', 'info'); } }
      if (!r.e.alive && !r.dead) { r.dead = true; this._stops(r, n); }
      if (r.dead) { this.outT = (this.outT ?? 0) + dt; f.complete = !hall.inside && this.outT > 0.8 || this.outT > 9; }
      return;
    }
    f.left = Math.max(0, 17 - this.pt); f.complete = this.pt > 17;
  }
  _stops(r, n) {
    this.outT = 0; this.broke++; const L = this.L8; if (L) L.clock(r.i, 1); const p = this.spot(CLOCKS[r.i].s, 0, CLOCKS[r.i].h, _w); this.tell.boom?.(p.clone(), 1, 'clockBreaks'); this.C.explode?.(p, 2.4); for (let i = 0; i < 34; i++) this.C._spawn?.('spark', _v.set(p.x + rnd(4), p.y + rnd(11), p.z + rnd(11)), rnd(30), 12 * Math.random(), rnd(24), 1.4, 1.2, 0);
    if (n === 3) { hall.still = true; hall.run = 0.35; if (L) { L.belt = 0; L.lit = 0.8; } this.once('w82Got2', 8, 0.5, 6); } else this.once('w82Got1', 8, 0.4, 6);
  }
  // ---- in the hall: the beat goes on, the frame shows the way, and what a hammer does to him
  _hall(dt, n) {
    const C = this.C, P = C.player, L = this.L8, in1 = hall.inside && !P.dead; tick(dt, in1 ? { s: hall.s, v: hall.v, way: hall.way, speed: P.vel?.length?.() || 200 } : null);
    if (L) { const S = in1 && n < 4 ? hall.slot : null; if (S) { const d = (S.s - hall.s) * hall.way; L.slot = { s: S.s, v: S.v, h: S.h, sure: S.sure, way: hall.way, k: clamp((d + 6) / 20, 0, 1) * clamp((560 - d) / 160, 0, 1) }; } else L.slot = null; }
    // (heard before it is seen: each of them where it stands)
    if ((this.ding -= dt) <= 0) for (const h of HAMMERS) if (h.news === 'down') { h.news = null; const p = this.spot(h.s, h.v, 10, _v), d = p.distanceTo(P.pos); if (d < 2600) { this.ding = 0.09; this.tell.boom?.(p.clone(), hall.inside ? 1 : 0.55, 'hammerDown'); if (hall.inside && d < 700) for (let i = 0; i < 10; i++) C._spawn?.('spark', _w.set(p.x + rnd(9), p.y - 4, p.z + rnd(16)), rnd(34), 14 * Math.random(), rnd(34), 0.7, 0.9, 0); } }
    const hit = hall.struck; if (hit) { hall.struck = null; if (!P.dead && n < 4) this._hits(hit); }
    if (in1 && !this.was1) { this.way0 = hall.way; this.from0 = hall.s; this.dirty0 = this.scratch; if (n === 1) this.once('b82In', 6, 0.2, 5); } if (!in1 && this.was1 && !P.dead && Math.abs(hall.s - this.from0) > 1500) { this.passes++; if (this.scratch === this.dirty0) { this.clean++; this.tell.toast('Not a scratch', 'good'); } if ((n === 1 || n === 3) && !this.clocks[0]?.dead) { this.tell.toast('It\'s still running. Turn around', 'info'); this.once('a82Again', 7, 0.6, 7); } }
    this.was1 = in1;
  }
  _hits(hit) {
    this.scratch++; const k = this.pick({ easy: 0.6, normal: 1, hard: 1.35 }), P = this.C.player, dmg = hit.what === 'load' ? 7 : (hit.deep > 16 ? 34 : hit.deep > 8 ? 20 : 9); this.C._hurt?.(dmg * k, 'rock'); this.tell.boom?.(P.pos.clone(), 0.9, 'hammerDown'); for (let i = 0; i < 14; i++) this.C._spawn?.('spark', _v.copy(P.pos), rnd(40), rnd(20), rnd(40), 0.8, 1, 0);
    if (this.t - this.hitT > 2) this.tell.toast(hit.what === 'load' ? 'You clipped a load' : hit.what === 'furnace' ? 'Shut. Follow the green frame' : 'The hammer got you', 'bad'); this.hitT = this.t; if (!P.dead && dmg > 15) this.once('w82Ouch', 6, 0.5, 5);
  }
  _quiet() {
    this.quiet = true; hall.still = true; const O = this.O8, L = this.L8; if (O) O.awake(0); if (L) { L.belt = 0; L.lit = 0.7; } for (const e of this.jets()) this.home(e, 1, 0.4); const p = this.world(GATES.find(g => g.dz > 0).x, GATES.find(g => g.dz > 0).z + 60, Y + 6, _w).clone(); this.once('v82Quiet', 9, 1.6, 9); this.after3(5.2, () => { this.tell.boom?.(p, 1, 'pubRadio'); this.once('b82Radio', 8, 1.4, 9); }); this.after3(11.5, () => this.once('c82Out', 7, 0, 9)); this.tell.boom?.(this.C.player.pos, 0.9, 'shiftWhistle');
    const B = this.tell.boss?.(), P = this.C.player; if (B?.glimpse && !P.dead) this.after3(3.4, () => { const g = GATES.find(q => q.dz > 0), e = this.world(g.x + 34, g.z + 78, Y + 8, new THREE.Vector3()), t = this.world(g.x - 5, g.z - 8, Y + 13, new THREE.Vector3()); if (B.glimpse({ s: 6.4, eye: e, at: t, fov: 50 }) !== false) this.film = 1; });
  }
  again() { if (this.phase < 1) return false; const [x, z, y, dx] = this.phase === 1 ? [-7600, -7700, 300, 1] : this.phase === 2 ? [-1500, -8300, 900, 1] : this.phase === 3 ? [200, -7700, 300, -1] : [-6200, -7300, 400, -1]; this.world(x, z, 0, _v); this.tell.setOff(_v.x, y, _v.z, dx, 0); return true; }
  points(put, n) {
    if (n === 0) { for (const [i, r] of this.locks.entries()) if (!r.dead) put(r.e.pos.x, Y + 16, r.e.pos.z, GATES[i].name); return; }
    if (n === 1 || n === 3) { const r = this.clocks[0]; if (r?.dead) return; if (hall.inside || this._lined(n)) { const c = CLOCKS[n > 1 ? 1 : 0]; const p = this.spot(c.s, 0, c.h + 14, _w); put(p.x, p.y, p.z, 'Clock'); } else { const p = this.world(n === 1 ? W0 : E0, Z, Y + 52, _w); put(p.x, p.y, p.z, 'Mouth'); } }
  }
  _lined(n) { const P = this.C.player, m = this.map(P.pos, Q), F = this.C.flight?.forward; return !!F && wayIn(m.x, P.pos.y, m.z, F, 900) === (n === 1 ? 1 : -1); }
  mark(marks, pool, phase) { const r = super.mark(marks, pool, phase); for (const k of marks) k.word = k.name === 'Mouth' ? 'IN HERE' : k.name === 'Clock' ? 'CLOCK' : 'LOCK'; return r; }
  rows() { return [...(this.open ? [['Gates open', `${this.open} of 4`, this.open * 450]] : []), ...(this.broke ? [['Clocks stopped', String(this.broke), this.broke * 1400]] : []), ...(this.clean ? [['Through without a scratch', String(this.clean), this.clean * 1100]] : []), ...(this.phase >= 4 && !this.scratch ? [['The hammers never touched you', 'All day', 600]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), ajar: this.ajar, broke: this.broke, scratch: this.scratch, rolled: this.rolled, passes: this.passes, clean: this.clean }; }
  release() { super.release(); rest(); const L = this.L8, O = this.O8; if (L) { L.slot = null; L.inHand = false; L.whole(); } if (O) { O.awake(1); for (const g of O.gates) { g.open(0); if (g.people) g.people.go = 0; } } }
}
