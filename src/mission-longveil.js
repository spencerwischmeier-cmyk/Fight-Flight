// "The Long Veil", the thirty-eighth: what the barges carry is made behind the great fall. A barge goes ahead of him up the river with her lamp lit, and does not slow down, and is gone into the water. So he goes the same way:
// in through 330 metres of falling river, up a nave as large as a cathedral, round the bend, and out of the cliff a mile and a half on. Two or three passes for the powder; then the furnace door stands open; and then the roof comes down.
// The hall is the country's (src/areas/delta-cave.js its numbers, delta-cave-rock.js what is seen of it); `LongVeil` runs what happens in it. No page in it: it runs in Node.
import * as THREE from 'three';
import { at, p2, me, foe, clamp, river } from './mission-delta.js';
import { Veil, smooth } from './veil-kit.js';
import { cave, caveAt, floorAt, halfAt, LONG } from './areas/delta-cave.js';

const V = at('The Long Veil'), IN = V(-5200, -11182), OUTSIDE = V(-3640, -11150), UP = river('The Amber', 'The Long Veil', { from: [1500, -6300], to: [-5200, -11182] });
const POOL = [[-5420, -10640], [-4830, -10420], [-4520, -9560]].map(q => V(...q));          // where the guns stand: on the banks of the pool under the fall
const hall = (s, side) => { const p = caveAt(s, side); return V(p.x, p.z); };
const STORES = [[430, -108], [560, 110], [690, -110], [815, 104]], GUNS = [[330, 122], [600, -124]], FURNACE = [905, -70];          // metres past the water, metres to the right
export const LONGVEIL = {
  id: 'the-long-veil', name: 'The Long Veil', place: 'The Long Veil', sky: 'dawn', kind: 'strike', act: 4, area: 'delta',
  blurb: 'In through the falling water, and out by the side.',
  medal: { name: 'The Long Veil', text: 'Fly in behind the great fall, and out again.' },
  checkpoints: true,
  brief: ['a48Brief1', 'i48Brief2', 'v48Brief3'],
  expect: 'Fly into the middle of the falling water, low and not too fast. Behind it is a hall you can fly through. It bends to the right, and you come out of the cliff. Go round and in again until the powder is gone.',
  suits: { by: 'turn', text: 'One that turns well does best in the bend.' },
  lives: 5, par: 280, ranks: { S: 8800, A: 7700, B: 6000, easy: { S: 6900, A: 6200, B: 4800 }, hard: { S: 10600, A: 9000, B: 6800 } },
  hints: { down: 'Slow down before the water, and keep to the middle. The brake helps in the bend.' },
  look: 'snow', words: { 'A barge': 'BARGE', 'Through the water': 'IN HERE', 'Round again': 'ROUND AGAIN', Out: 'OUT' }, goal: { island: 'The Long Veil', reach: 2600 },
  start: { at: { x: UP[5][0], y: 72, z: UP[5][1], toward: { x: UP[8][0], z: UP[8][1] } } },
  calls: { win: 'a48Win' },
  phases: [
    {
      goal: 'Follow the barge', plan: 'Follow a barge up the river, to the falls', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Up the river, after her lamp', say: 'a48Go' },
      done: { toast: 'She went in. Into the water', say: 'i48In' }, rest: 0,
    },
    {
      goal: 'Clear the pool', plan: 'Clear the guns round the pool', mood: 'boss',
      objective: { type: 'job' }, at: { ...V(-3300, -8250), y: 420, toward: V(-4850, -10300) },
      groups: [{ n: 2, at: 6, job: true, kind: 'heli' }],
      start: { toast: 'They have seen you: guns', say: 'a48Guns' },
      done: { toast: 'The pool is clear' }, rest: 1,
    },
    {
      goal: 'Through the water', plan: 'Go in through the falling water', mood: 'low',
      objective: { type: 'job' }, at: { ...V(-4150, -8950), y: 230, toward: V(-4950, -10300) },
      start: { toast: 'Low, and into the middle of it', say: 'i48Now' },
      done: { toast: 'You are behind the falls', say: 'a48Inside' }, rest: 0,
    },
    {
      goal: 'Burn the powder', plan: 'Burn the four powder stores in the hall', mood: 'boss',
      objective: { type: 'job' }, at: { ...V(-4150, -8950), y: 230, toward: V(-4950, -10300) },
      tips: [{ at: 1.2, toast: 'Powder on both docks' }],
      done: { toast: 'All the powder burns' }, rest: 0,
    },
    {
      goal: 'Round, and the furnace', plan: 'Hit the great furnace at the end of the hall', mood: 'boss',
      objective: { type: 'job' }, at: { ...V(-4150, -8950), y: 230, toward: V(-4950, -10300) },
      done: { toast: 'The roof is coming down', say: 'i48Out' }, rest: 0,
    },
    {
      goal: 'Get out', plan: 'Get out before the mountain sits down', mood: 'boss',
      objective: { type: 'job' }, at: { ...V(-3560, -10900), y: 300, toward: V(-3000, -9300) },
      done: { toast: 'Out, in the sun', say: 'a48There' }, rest: 2,
    },
    {
      goal: 'Down the river', plan: false, mood: null,
      objective: { type: 'job' }, at: { ...V(-3560, -10900), y: 300, toward: V(-3000, -9300) },
      tips: [{ at: 7, say: 'i48Quiet' }],
    },
  ],
  plan: () => ({ centre: [2200, 1200], span: 12500, aims: ['The barge', 'The guns', 'Through the water', 'The powder', 'The furnace', 'Out by the side'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(IN), r: 420, name: 'The Long Veil' }, look: { at: p2(IN), d: 0.9, yaw: -10, pitch: 24 } }, { t: 0.4, side: 'foe', units: { shape: 'cargo', n: 1, name: 'A barge', at: UP[UP.length - 12], to: UP[UP.length - 2], h: 0 }, path: UP.slice(-12), h: 30, draws: 4 }],
    [{ t: 0.05, ...me([UP[0], UP[Math.floor(UP.length / 2)], p2(V(-4700, -9600)), p2(IN)], 160), draws: 5, look: { at: p2(V(-4700, -9900)), d: 1.1, yaw: 20, pitch: 28 } }],
    [{ t: 0.05, ...me([p2(IN), p2(hall(500, 0)), p2(hall(1000, 0)), p2(hall(1500, 0)), p2(hall(2100, 0)), p2(hall(2900, 0)), p2(OUTSIDE)], 260), draws: 5, look: { at: p2(hall(1500, 0)), d: 1.0, yaw: -25, pitch: 40 } }, { t: 0.5, ...foe('fighter', 2, 'Waiting outside', p2(V(-1200, -9300)), p2(V(-3300, -10300)), 900) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), Q = {};
export class LongVeil extends Veil {
  static UP = UP;          // (the river up to the fall: what a stand-in follows)
  constructor(...a) {
    super(...a); const w = this.was; this.state = cave; cave.open = !w?.fell; this.passes = w?.passes ?? 0; this.burnt = w?.burnt ?? 0; this.leg = 'in'; this.was1 = false; this.col = null; this.wet = 0; this.shots = w?.shots ?? 0; this.scraped = 0; this.sat = !!w?.fell;
    this.stores = []; this.guns = []; this.pool = []; this.furnace = null; this.helis = []; this.bargeS = 0; this.gone = w?.gone ?? false; this.leftOver = w?.left ?? STORES.map((_, i) => i); this.gunsLeft = w?.gunsLeft ?? [0, 1];
    const S = this._cave(); S?.out?.(9999); S?.red?.(0);
  }
  _cave() { return this.thing('cave'); }
  // a place in the hall, in the world
  at3(s, side, up, out = new THREE.Vector3()) { const p = caveAt(s, side, Q), q = this.world(p.x, p.z, p.floor + up, out); return q; }
  begin(n, run) {
    if (n === 0) this._barge();
    if (n <= 1 && !this.pool.length) { const K = { gunHit: 2.2, flakHit: 6, flakEvery: 1.9 }; this.pool = this.stand(POOL.map((p, i) => ({ kind: i === 1 ? 'missile' : 'gun', ...p, k: i === 1 ? { armour: 60, mslEvery: 15 } : { armour: 60, ...K } }))); for (const r of this.pool) this.sleep(r); }
    if (n === 1) for (const r of this.pool) this.sleep(r, false);
    if (n >= 2) this.dropBarge();
    if (n <= 4 && !this.furnace) this._lay(n);          // (from the beginning: whoever flies in before he is told to finds all of it there)
    if (n === 4) this.opens = 2.5;
    if (n === 5) this._fall();
    if (n === 6 && !this.sat) this._sit(); void run;
  }
  _lay(n) {
    const spot = ([s, side]) => ({ ...hall(s, side), y: floorAt(s), h: 0 });
    if (n <= 3) { this.stores = this.stand(this.leftOver.map(i => ({ kind: 'fuel', i, ...spot(STORES[i]), even: true, k: { id: 'powder', name: 'Powder store', many: 'powder stores', tag: 'POWDER', armour: 55, radius: 26, aim: 9, blast: 1.5, burn: 9, chain: 0, chainHit: 0 } }))); }
    this.guns = this.stand(this.gunsLeft.map(i => ({ kind: 'gun', i, ...spot(GUNS[i]), k: { armour: 50, gunHit: 1.6, gunSpread: 0.05, flakRange: 0, gunRange: 1100, blast: 1 } }))); for (const r of this.guns) this.sleep(r);
    this.furnace = this.stand([{ kind: 'fuel', ...spot(FURNACE), even: true, k: { id: 'furnace', name: 'Furnace', many: 'furnaces', tag: 'FURNACE', armour: this.pick({ easy: 60, normal: 110, hard: 130 }), radius: 34, aim: 26, blast: 3.4, burn: 60, chain: 0, chainHit: 0 } }])[0]; if (this.furnace) this._shut(true);
  }
  // the furnace behind its door cannot be locked, or hurt
  _shut(on) { const r = this.furnace, e = r.e; if (on) { r.k1 = e.k; e.k = { ...e.k, shy: () => 0 }; e.safe = true; r.hp = e.hp; } else { e.k = r.k1; e.safe = false; e.hp = e.maxHp; } r.shut = on; }
  _open() { if (!this.furnace) return; this._shut(false); this.tell.toast('The furnace door stands open', 'good'); this.once('i48Door', 6, 0.2, 9); for (const r of this.guns) this.sleep(r, false); this._cave()?.red?.(0.35); this.tell.boom?.(this.at3(FURNACE[0], FURNACE[1], 20, _v), 0.7, 'bigBoom'); }

  // ---- the barge: up the river ahead of him, and into the water as he comes round the last bend
  _barge() { const B = this.thing('boats'), L = river('The Amber', 'The Long Veil', { from: [-4700, -9600], to: [-5200, -11182] }); this.way = L; this.bargeS = this.gone ? 1 : 0; const p = L[0], q = this.map(this.here(p[0], p[1], 0, _v), {}); this.boat = B?.put?.('barge', { x: q.x, z: q.z, h: 0.3, v: 9, deep: 0.9, lamp: 1, nets: 1, crew: 3 }) ?? null; this.B = { x: q.x, z: q.z, on: true }; }
  dropBarge() { if (this.boat) this.thing('boats')?.drop?.(this.boat); this.boat = null; if (this.B) this.B.on = false; }
  _sail(dt) {
    const L = this.way, B = this.B; if (!B?.on) return; const d = this.far(this.here(IN.x, IN.z, 0, _v)), want = clamp(1 - (d - 1900) / 4600, 0.15, 1); let v = clamp((want - this.bargeS) * 0.5, 0.004, 0.055); if (d > 5200) v = 0.004; this.bargeS = Math.min(1.02, this.bargeS + v * dt);
    const u = Math.min(0.9999, this.bargeS) * (L.length - 1), i = Math.floor(u), k = u - i, a = L[i], b = L[Math.min(L.length - 1, i + 1)], x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; this.map(this.here(x, z, 0, _v), B); const h = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
    if ((this.lampT = (this.lampT ?? 0) - dt) <= 0) { this.lampT = 0.07; _w.set(_v.x, 100 + 15, _v.z); const D = this.far(_w); if (D > 500) this.C._spawn?.('flare', _w, 0, 0, 0, 0.12, 4 + D / 330, 4 + D / 330); }          // (her lamp, seen from as far as he has to follow it)
    if (this.boat) { this.boat.x = B.x; this.boat.z = B.z; this.boat.h = Number.isFinite(h) && (b[0] !== a[0] || b[1] !== a[1]) ? h : this.boat.h; this.boat.v = 11; }
    if (this.bargeS > 0.55) this.once('i48Watch', 6, 0, 8); if (this.bargeS >= 1) { this.gone = true; this.here(IN.x, IN.z + 40, 0, _w); _w.y = 104; for (let j = 0; j < 8; j++) this.C._spawn?.('foam', _w, (Math.random() - 0.5) * 30, 9 + 9 * Math.random(), 14 * Math.random(), 2.6, 6, 26); this.dropBarge(); }
  }
  send() { const p = this.here(V(-3700, -9900).x, V(-3700, -9900).z, 0, _w), q = this.here(V(-4800, -10100).x, V(-4800, -10100).z, 0, _v), path = [{ x: p.x, z: p.z }, { x: q.x, z: q.z }]; const l = this.C.spawnHelis?.({ n: 2, x: p.x, z: p.z, path, high: 130, hold: 6 }) ?? []; this.helis.push(...l); return l.length; }

  // ---- through the hall and round again
  _round(dt) {
    const P = this.C.player, c = cave; if (P.dead) { this.was1 = c.inside && c.s > 60; return; }
    const in1 = c.inside && c.s > 20 && c.s < LONG - 20;
    if (in1 && !this.inS) { this.inS = true; this.leg = 'out'; this.passes++; this.wet = 1; this.tell.boom?.(P.pos, 0.6, 'waterfall'); this._splash(); if (this.passes === 2) for (const r of this.guns) this.sleep(r, false); }
    if (!in1 && this.inS) { this.inS = false; if (c.s > 1500) { this.outs = (this.outs ?? 0) + 1; this.leg = 'round'; this.tell.toast(this.phase < 5 ? 'Out! Round, and in again' : 'Out!', 'good'); this._waiting(); } else this.leg = 'round'; }
    if (this.leg === 'round') { const q = this.here(V(-4150, -8950).x, V(-4150, -8950).z, 0, _v), d = this.here(IN.x, IN.z, 0, _w), F = P.fwd, l = this.far(d); if (this.far(q) < 900 || (l > 1100 && l < 3600 && P.pos.z > d.z && Math.abs(P.pos.x - d.x) < 0.45 * (P.pos.z - d.z) && ((d.x - P.pos.x) * F.x + (d.z - P.pos.z) * F.z) / l > 0.8)) this.leg = 'in'; }
    else if (this.leg === 'in' && !in1) { const d = this.here(IN.x, IN.z, 0, _w); if (P.pos.z < d.z - 260 || (this.far(d) > 5200)) this.leg = 'round'; }
  }
  _splash() { const C = this.C, P = C.player; for (let i = 0; i < 10; i++) { _v.copy(P.pos).addScaledVector(P.fwd, 30 + 25 * i); _v.x += (Math.random() - 0.5) * 46; _v.y += (Math.random() - 0.5) * 30; C._spawn?.('foam', _v, P.fwd.x * 90, -20, P.fwd.z * 90, 0.9, 6, 30); } }
  // two fighters who saw the cliff spit out an aircraft
  _waiting() { if (this.waited || this.phase > 4) return; this.waited = true; const p = V(-1500, -9400); this.come(this.level === 'easy' ? 1 : 2, 'fighter', p.x, p.z, 700, V(-3400, -10600), { hold: 5 }); this.tell.toast('Fighters, waiting outside', 'bad'); }
  again() { // back on the river, pointing at the water
    if (this.phase < 1) return false; const a = V(-4150, -8950), b = V(-4950, -10300); if (this.phase >= 5) { const o = V(-3560, -10900), t = V(-3000, -9300); this.col = null; if (!this.sat) this._sit(); this.tell.setOff(this.goal.x + o.x, 300, this.goal.z + o.z, t.x - o.x, t.z - o.z); return true; }
    this.leg = 'in'; this.inS = false; cave.inside = false; this.tell.setOff(this.goal.x + a.x, 230, this.goal.z + a.z, b.x - a.x, b.z - a.z); return true;
  }

  // ---- the mountain sits down: from where the furnace stood, both ways; it comes after him as fast as he flies, nearly
  _fall() { this.col = { s: Math.max(120, cave.s - 420), v: 150, t: 0 }; const S = this._cave(); S?.red?.(1); this.tell.boom?.(this.C.player.pos, 1, 'glacierFall'); if (!cave.inside) this.col = null; }
  _chase(dt) {
    const K = this.col, P = this.C.player, C = this.C; if (!K) return; K.t += dt; const s = cave.inside ? cave.s : LONG, v = C.flight?.speed ?? 200, gap = s - K.s; K.v = clamp(v * (gap > 330 ? 1.12 : gap > 150 ? 1.0 : 0.94), 135, this.pick({ easy: 205, normal: 225, hard: 245 })); if (cave.inside) K.s += K.v * dt; this._cave()?.from?.(K.s);
    this.gap = gap; if (gap < 45 && cave.inside && !P.dead && (this.hurtT = (this.hurtT ?? 0) - dt) <= 0) { this.hurtT = 0.5; C._hurt?.(this.pick({ easy: 3, normal: 5, hard: 7 }), 'rock'); this.once('v48Behind', 6, 0, 4); }
    if ((K.d = (K.d ?? 0) - dt) <= 0 && cave.inside) { K.d = 0.11; const a = s + 90 + 520 * Math.random(), side = (Math.random() < 0.5 ? -1 : 1) * (34 + (halfAt(a) - 44) * Math.random()); if (a < LONG) { this._cave()?.drop?.(a, side, 5 + 9 * Math.random() * Math.random() * 1.6); if (Math.random() < 0.3) { this.at3(a, side, 3, _v); C.groundBlast?.(_v, 0.9); } } this.at3(Math.max(60, K.s), (Math.random() - 0.5) * 120, 40 + 40 * Math.random(), _v); C._spawn?.('soot', _v, 0, 4, 0, 3, 24, 70); }
  }
  _sit() { // it is over: the hall is gone, and the door in the cliff blows out dust for a while
    this.sat = true; cave.open = false; cave.inside = false; this.dustT = 14; const S = this._cave(); S?.shut?.(); this.at3(LONG + 80, 0, 40, _v); this.tell.boom?.(_v, 1, 'glacierFall'); this.C.scars?.columns?.add?.(_w.copy(_v), 0.8, 900, this.C.now);
    const A = this.air, W1 = this.here(IN.x, IN.z + 30, 0, _w); if (A) A.calve(W1.x, W1.z, 0, 1, 300, 150);          // (and the river under the fall jumps up)
  }
  _pour(dt) { if (!(this.dustT > 0)) return; this.dustT -= dt; if ((this.d1 = (this.d1 ?? 0) - dt) > 0) return; const A = this.air, u = 1 - this.dustT / 14; this.d1 = 0.10 + 0.25 * u; if (A) { this.at3(LONG + 78, (Math.random() - 0.5) * 120, 14 + 74 * Math.random(), _v); const k = (1 - 0.75 * u) * (0.6 + 0.8 * Math.random()); A.puff(_v.x, _v.y, _v.z, 20 * k, 5 + 9 * Math.random(), 62 * k, 5 + 6 * Math.random(), 18, 85 + 60 * Math.random(), 1, 0.55); return; } const C = this.C; this.at3(LONG + 90, (Math.random() - 0.5) * 120, 20 + 60 * Math.random(), _v); C._spawn?.('dust', _v, 13, 5, 34, 6, 16, 90); this.here(IN.x + (Math.random() - 0.5) * 300, IN.z + 60, 110, _w); C._spawn?.('foam', _w, 0, 12, 22, 5, 20, 90); }

  step(dt, n, run) {
    const f = this.facts, C = this.C, P = C.player; if (n < 6) this._round(dt); for (const r of this.pool) this.hide(r, n < 1);          // (one mark on the river, hers; the guns when they have seen him)
    cave.help = n >= 2 && n <= 4 && this.leg === 'in'; const see = cave.inside && cave.s > -20; for (const r of this.stores) this.hide(r, !see); for (const r of this.guns) this.hide(r, !see || !!r.sleeps); this.hide(this.furnace, !see || !!this.furnace?.shut);          // (nothing of the hall is known outside it)
    if (this.B?.on) this._sail(dt); this._pour(dt);
    this.fallen(this.guns, r => { this.gunsLeft = this.gunsLeft.filter(i => i !== r.i); this.shots++; });
    if (n === 0) { f.far = Math.max(0, this.far(this.here(IN.x, IN.z, 0, _v)) - 1500); f.complete = (this.gone || this.inS) && this.pt > 3; if (this.inS) this.gone = true; if (this.pt > 75) this.bargeS = Math.max(this.bargeS, 0.98); }
    else if (n === 1) { const left = this.fallen(this.pool, () => { this.shots++; }); f.total = this.pool.length; f.done = f.total - left; let up = 0; for (const e of this.helis) if (e.alive) up++; f.complete = this.pt > 2 && !left && (!up || this.pt > 45); if (this.pt > 9) this.once('h48Hall', 5, 0, 12); }
    else if (n === 2) { f.far = Math.max(0, this.far(this.here(IN.x, IN.z, 0, _v))); f.complete = this.inS && cave.s > 70; if (this.pt > 26) this.once('i48Slow', 5, 0, 8); }
    else if (n === 3) {
      const left = this.fallen(this.stores, r => { this.burnt++; this.leftOver = this.leftOver.filter(i => i !== r.i); this.fire(r); if (this.burnt === 1) this.once('v48Men', 5, 0.8, 9); }); f.total = STORES.length; f.done = STORES.length - left; f.complete = left === 0 && this.stores.length > 0;
      if (left && this.burnt && this.passes >= 5 && cave.inside) for (const r of this.stores) if (!r.dead && r.e.alive && cave.s > STORES[r.i][0] - 90 && cave.s < STORES[r.i][0] + 400) { C._kill(r.e, 'missile'); this.tell.toast('The fire has reached the powder', 'good'); break; }          // (nobody goes round for ever: from the fifth time on the fire on the docks does what he did not)
      if (!this.inS && this.pt > 6 && left) this.once(left === 1 ? 'i48One' : 'i48Again', 5, 0.6, 9);
    } else if (n === 4) { const r = this.furnace; if (r?.shut && !(cave.inside && cave.s < FURNACE[0] + 60) && (this.opens -= dt) <= 0) this._open(); f.total = 1; f.done = r && !r.hid && !r.e.alive ? 1 : 0; f.complete = !!r && this.pt > 0.3 && !r.hid && !r.e.alive; if (r?.shut) r.e.hp = r.hp; if (f.complete) { this.fire(r); this.at3(FURNACE[0], FURNACE[1], 20, _v); C.groundBlast?.(_v, 4); } if (this.pt > 3 && !this.inS) this.once('h48Eleven', 5, 0, 10); }
    else if (n === 5) { this._chase(dt); f.far = Math.max(0, LONG - (cave.inside ? cave.s : LONG)); f.complete = this.pt > 1 && !cave.inside && !P.dead; if (f.complete && !this.sat) { this._film(); this._sit(); } if (this.pt > 1.5) this.once('a48Out', 7, 0, 5); }
    else if (n === 6) { f.left = Math.max(0, 12 - this.pt); f.complete = this.pt > 12; }
    if (this.furnace?.shut && n < 4) this.furnace.e.hp = this.furnace.hp; void run;
    for (const r of this.fires ?? []) if ((r.t -= dt) <= 0) { r.t = 0.14; if (cave.inside || this.far(r.p) < 1500) { _v.copy(r.p); _v.x += (Math.random() - 0.5) * 24; _v.z += (Math.random() - 0.5) * 24; this.smoke(_v, 1.3, 16); } }
  }
  fire(r) { (this.fires ??= []).push({ t: 0, p: r.e.pos.clone() }); this._cave()?.burn?.(r.i ?? 9); }
  // from outside: the cliff, as he comes out of it and it goes
  _film() { const B = this.tell.boss?.(); if (!B?.glimpse) return; const P = this.C.player, eye = this.here(OUTSIDE.x + 420, OUTSIDE.z + 780, 260, new THREE.Vector3()), at1 = this.at3(LONG + 60, 0, 60); B.glimpse({ s: 4.2, eye, at: at1, fov: 50 }); void P; }
  points(put, n) {
    if (n === 0) { const B = this.B; if (B?.on) { const p = this.world(B.x, B.z, 0, _v); put(p.x, 112, p.z, 'A barge'); } return; }
    if (n === 1) { for (const r of this.pool) if (!r.dead) put(r.e.pos.x, r.e.pos.y, r.e.pos.z, r.kind === 'missile' ? 'Missiles' : 'Guns'); return; }
    if (n === 6) return;
    if (cave.inside && cave.s > 10) { const s = Math.min(cave.s + 640, LONG + 60); if (n === 3) for (const r of this.stores) if (!r.dead && r.s !== 0 && STORES[r.i][0] > cave.s + 30) put(r.e.pos.x, r.e.pos.y, r.e.pos.z, 'Powder'); if (n === 4 && FURNACE[0] > cave.s + 40) { const e = this.furnace?.e; if (e) put(e.pos.x, e.pos.y, e.pos.z, 'Furnace'); } if (cave.s > 560 || n === 5) { this.at3(s, 0, 60, _v); put(_v.x, _v.y, _v.z, 'Out'); } return; }
    if (n >= 5) return; const q = V(-4150, -8950), p = this.leg === 'round' ? this.here(q.x, q.z, 230, _v) : this.here(IN.x, IN.z, 165, _v); put(p.x, p.y, p.z, this.leg === 'round' ? 'Round again' : 'Through the water');
  }
  mine(e) { return this.own.some(r => r.e === e); }
  rows() { const out = []; if (this.burnt) out.push(['Powder stores', String(this.burnt), this.burnt * 500]); if (this.sat) out.push(['The furnace', 'Cold', 1500]); if (this.shots) out.push(['Guns', String(this.shots), this.shots * 250]); if (this.sat && this.passes <= 3) out.push(['Times through the water', String(this.passes), 1500 - 500 * Math.max(0, this.passes - 2)]); return [...out, ...this.mercy()]; }
  keep() { return { ...super.keep(), passes: this.passes, burnt: this.burnt, gone: this.gone, left: [...this.leftOver], gunsLeft: [...this.gunsLeft], fell: this.sat, shots: this.shots }; }
  tellTest() { return `cave ${cave.inside} s ${Math.round(cave.s)} side ${Math.round(cave.side)} leg ${this.leg} passes ${this.passes} gap ${Math.round(this.gap ?? 0)}`; }
  release() { super.release(); this.dropBarge(); cave.open = true; cave.inside = cave.help = false; const S = this._cave(); S?.out?.(9999); S?.from?.(-1e4); S?.red?.(0); S?.whole?.(); }
}
void smooth;
