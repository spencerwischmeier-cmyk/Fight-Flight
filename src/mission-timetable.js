// "The Timetable", the forty-second. By day the Charter's ammunition trains hide in the tunnels of the lower Stair and run from one to the next: forty seconds in the open, then under the mountain again. An old man in signal box nine
// has the timetable, and he telephones. So it is a game of time: three lines on the display say where, and in how many seconds, and he has to be there when it comes out. Then two trains at once, in two places. And then the noon train,
// with people in it, and the last of theirs, under steel plates, so close behind it that nobody can touch it: but a rock hangs over the mouth of the next tunnel. Let the people in, and shut the door behind them.
// `Timetable` runs it, over RAIL's trains (src/train.js); its three lines are drawn by src/climb-show.js. No page in it: it runs in Node.
import * as THREE from 'three';
import { High, at, p2, me, foe, clamp, rnd } from './peak-kit.js';
import { trains, line } from './train.js';
import { LINE, TUNNELS } from './areas/peaks-line.js';

const D = at('The Door'), T = Object.fromEntries(TUNNELS.map(t => [t.id, t])), spot = (s, side = 0, up = 0) => LINE.place(s, side, up), on = (s, side = 0) => { const p = spot(s, side); return D(p.x, p.z); };
// where they are in the open, from the top down: out of one tunnel's lower mouth, into the next one's upper
const GAPS = [{ name: 'High Ledge', out: T.five.from, in: T.four.to }, { name: 'Long Wall', out: T.four.from, in: T.three.to }, { name: 'Low Wall', out: T.three.from, in: T.two.to }, { name: 'Last Bend', out: T.two.from, in: T.one.to }];
const AMMO = ['loco', 'tender', 'ammo', 'ammo', 'ammo', 'gun', 'van'], NOON = ['loco', 'tender', 'coach', 'coach', 'coach', 'van'], DEEP = 16;
export const TIMETABLE = {
  id: 'the-timetable', name: 'The Timetable', place: 'The Stair', sky: 'clear', hour: 'Noon', kind: 'strike', act: 5, area: 'peaks', look: 'snow',
  blurb: 'Three trains of ammunition, to the second. And the noon train has people in it.',
  medal: { name: 'The Timetable', text: 'Stop three trains between two tunnels.' },
  checkpoints: true,
  brief: ['a52Brief1', 'b52Brief2', 'a52Brief3'],
  expect: 'The three lines say where a train comes out, and when. Be there. One hit on the ammunition is enough. At the end: let the noon train in, then bring down the rock behind it.',
  suits: { by: 'speed', text: 'One that is quick from place to place: nothing here waits for anybody.' },
  lives: 4, leaks: 2, par: 250, ranks: { S: 8300, A: 7300, B: 5600, easy: { S: 6800, A: 6000, B: 4500 }, hard: { S: 10800, A: 9200, B: 6900 } },
  through: { one: 'A train', many: 'trains', row: 'Reached the coast', why: 'Too many trains reached the coast' },
  whys: { noon: 'The noon train was hit' },
  hints: { leak: 'Do not follow them: fly to the next place on the timetable and be there first.', noon: 'Wait until the last coach is in the tunnel. Then the rock.', down: 'The gun wagon is near the end of the train. Come from the front.' },
  words: { 'Loose rock': 'WAIT', 'The rock': 'NOW' },
  goal: { island: 'The Door', reach: 9000 },
  start: { at: { ...D(-1500, 17600), y: 1150, toward: D(0, 12000) } },
  trains: { speed: { easy: 20, normal: 22, hard: 25 }, rest: { easy: 18, normal: 14, hard: 12 }, behind: { easy: 400, normal: 320, hard: 240 } },
  calls: { win: 'a52Win' },
  phases: [
    {
      goal: 'The first train', plan: 'Be there when the first train comes out', mood: null,
      objective: { type: 'job' },
      start: { toast: 'The timetable: where, and when', say: 'b52Go' },
      done: { toast: 'Cancelled' }, rest: 2,
    },
    {
      goal: 'Two trains at once', plan: 'Two trains at once, in two places', mood: null,
      objective: { type: 'job' }, at: { ...D(-1300, 14600), y: 1300, toward: D(100, 11000) },
      start: { toast: 'Two trains, in two places', say: 'b52Two' },
      done: { toast: 'Both of them are dealt with' }, rest: 2,
    },
    {
      goal: 'Shut the tunnel in time', plan: 'Let the noon train in, then shut the tunnel', mood: 'boss',
      objective: { type: 'job' }, at: { ...D(-2100, 18900), y: 1300, toward: D(300, 10700) },
      start: { toast: 'The noon train: people', say: 'b52Noon' },
      tips: [{ at: 8, say: 'b52Behind' }, { at: 17, say: 'b52Rock' }],
    },
  ],
  plan: () => { const w = on(5995), v = on(4900), r = on(7000); return { centre: [-800, 3600], span: 12500, aims: ['0.1', '1.1', '2.0'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(D(200, 10800)), r: 2700, name: 'The Stair' }, look: { at: p2(D(-200, 11200)), d: 1.6, yaw: -40, pitch: 34 } }, { t: 0.4, side: 'foe', units: { shape: 'cargo', n: 1, name: 'First train', at: p2(on(6420)), to: p2(w), h: 0 }, path: [6420, 6150, 5850, 5570].map(s => p2(on(s))), h: 60 }],
    [{ t: 0.05, side: 'goal', ring: { at: p2(on(6700)), r: 330, name: 'Fourth tunnel' }, look: { at: p2(on(6500)), d: 0.9, yaw: -30, pitch: 30 } }, { t: 0.5, side: 'foe', units: { shape: 'cargo', n: 1, name: 'Two at once', at: p2(on(5350)), to: p2(v), h: 0 }, path: [5350, 5000, 4700, 4450].map(s => p2(on(s))), h: 60, look: { at: p2(v), d: 1, yaw: 60, pitch: 26 } }],
    [{ t: 0.1, side: 'goal', ring: { at: p2(r), r: 260, name: 'The rock' }, look: { at: p2(r), d: 0.8, yaw: 120, pitch: 24 } }, { t: 0.35, ...me([p2(D(-1100, 14200)), p2(D(-300, 12400)), p2(r)], 1100) }],
  ] }; },
};
void foe;

const _v = new THREE.Vector3(), tail = q => q.s + q.long;          // (they come down: the end of a train is further up)
export class Timetable extends High {
  constructor(...a) { super(...a); this.runs = []; this.table = []; this.v = this.pick(this.m.trains.speed); this.stopped = this.was?.stopped ?? 0; this.quick = this.was?.quick ?? 0; this.M = trains(this.C); this.M.clear(); this.tableT = 0; if (typeof document !== 'undefined' && !globalThis.process?.versions?.node) import('./climb-show.js').catch(e => console.warn('The timetable did not come:', e)); }
  // One of theirs: waits in the tunnel over gap `g`, and is out at `when` (seconds of this part)
  _send(g, when, cars = AMMO, name = 'Ammunition') { const t = this.C.spawnTrain({ cars, s: GAPS[g].out + DEEP, speed: 0, dir: -1, track: 0, name }); t.hidden = true; this.runs.push({ T: t, g, out: when, state: 'in', name, first: true }); return this.runs.at(-1); }
  at(s) { return spot(s); }
  // (when it is out at the next place, if it was out at this one at `t`: to the second, or the old man would never say it)
  _next(t, g) { return t + (GAPS[g].out - (GAPS[g + 1]?.out ?? 2900) - DEEP) / this.v + this.pick(this.m.trains.rest); }
  begin(n) {
    this.tell.scenery?.()?.air?.told?.add?.('lift').add('thin'); this.M.clear(); this.runs.length = 0; this.stand1 = null; const e = this.level === 'easy' ? 6 : 0;
    if (n === 0) { this.list = [this._send(1, 32 + e)]; }
    if (n === 1) { this.list = [this._send(0, 26 + e), this._send(2, 47 + e, ['loco', 'tender', 'ammo', 'ammo', 'ammo', 'gun', 'van'])]; this.after3(20, () => { const p = this.world(1200, 6200), q = this.world(-300, 11500); this.come(2, 'fighter', p.x - this.goal.x, p.z - this.goal.z, 700, { x: q.x - this.goal.x, z: q.z - this.goal.z }, { hold: 7 }); this.once('t52Fighters', 6, 0, 9); this.tell.toast('Two fighters from the north', 'bad'); }); }
    if (n === 2) {
      this.gap = this.pick(this.m.trains.behind); this.noon = this.C.spawnTrain({ cars: NOON, s: 7900, speed: this.v, dir: -1, track: 0, ours: true, name: 'The 12:04' }); this.last = this.C.spawnTrain({ cars: ['loco', 'tender', 'ammo', 'ammo', 'ammo', 'ammo', 'van'], s: 7900 + this.noon.long + this.gap, speed: this.v, dir: -1, track: 0, name: 'Ammunition' }); this.last.hidden = true;
this.doors = ['four', 'three', 'two'].map((id, i) => ({ id, i, at: T[id].to, e: null })); this.door = 0; this.state3 = 'wait'; this._hang();
    }
  }
  // the rock over the mouth, once there is a place for it in the fight (the wagons of the part before burn for a while)
  _hang() { const d = this.doors[this.door]; if (d.e) return true; const t = T[d.id], p = spot(t.to - 22, 0, t.h + 46), r = this.stand([{ kind: 'fuel', ...D(p.x, p.z), y: p.y, as: 'rock', even: true, k: { name: 'Loose rock', tag: '', armour: 50, radius: 22, chain: 0, chainHit: 0, blast: 0.5, score: 0, burn: 0 } }])[0]; if (r) { d.r = r; d.e = r.e; } return !!r; }
  // ---- theirs, from one tunnel to the next
  _drive(r) {
    const t = r.T; if (r.done) return; if (t.gone) { r.done = true; r.cancelled = this.t; this.stopped++; if (r.first) this.quick++; this.tell.toast('Cancelled', 'good'); if (this.stopped === 1) this.once('t52First', 6, 1.4, 9); return; }
    if (r.state === 'in') { if (this.pt >= r.out - DEEP / this.v) { r.state = 'out'; t.hidden = false; t.speed = this.v; if ((this.told1 = (this.told1 ?? 0) + 1) < 3) this.once('b52Out', 7, 0, 3); } }
    else if (t.s <= GAPS[r.g].in - (GAPS[r.g].in - (GAPS[r.g + 1]?.out ?? 2900)) + DEEP) {          // (deep enough in the next: there it stands until its time)
      t.speed = 0; r.first = false; if (r.g >= GAPS.length - 1) { r.done = true; t.remove(); this.tell.leaked(); return; }
      r.out = this._next(r.out, r.g); r.g++; r.state = 'in'; t.hidden = true; this.once('b52Missed', 6, 0.5, 8);
    }
  }
  // three lines: what comes out next, where, and in how many seconds
  _rows() {
    const L = []; if (this.phase === 2) { const d = this.doors?.[this.door], n = this.noon, l = this.last; if (d && !this.shut && !n?.held) { L.push({ name: 'The 12:04, people', in: Math.max(0, (tail(n) - d.at + 12) / this.v), kind: 'ours', verb: 'is in' }, { name: 'Ammunition', in: Math.max(0, (l.s - d.at) / this.v), kind: 'foe', verb: 'is in' }); L.head = `Into the ${T[d.id].name.toLowerCase()}`; } this.table = L; return; }
    for (const r of this.runs) {
      if (r.done) { if (r.cancelled && this.t - r.cancelled < 9) L.push({ name: GAPS[r.g].name, off: true, in: -1, kind: 'foe' }); continue; }
      let t = r.out, g = r.g; for (let k = 0; k < 3 && g < GAPS.length; k++, g++) { const now = r.state === 'out' && k === 0; if (!now || tail(r.T) > GAPS[g].in) L.push({ name: GAPS[g].name, in: now ? 0 : Math.max(0, t - this.pt), now, left: now ? Math.max(0, (tail(r.T) - GAPS[g].in) / this.v) : 0, kind: 'foe', s: (GAPS[g].out + GAPS[g].in) / 2, last: g === GAPS.length - 1 }); t = this._next(t, g); }
    }
    L.sort((a, b) => (b.off ? 1 : 0) - (a.off ? 1 : 0) || a.in - b.in || a.left - b.left); L.length = Math.min(3, L.length); L.head = 'In the open'; for (const r of L) r.tag = r.now ? 'NOW' : `IN ${Math.floor(r.in / 60)}:${String(Math.floor(r.in % 60)).padStart(2, '0')}`; this.table = L;
  }
  // ---- the door
  _door(dt) {
    const f = this.facts, n = this.noon, l = this.last, d = this.doors[this.door]; if (!n || !l || !this._hang()) return;
    if (this.over3) { f.complete = this.t - this.over3 > 5.5; return; }
    if (this.shut) {          // the rock is on its way down
      const u = Math.min(1, (this.t - this.shut) / 1.5); line.shut(this.shutId, u); if (!l.gone && !this.early) { l.speed = Math.max(l.speed, this.v * 0.85); if (l.s < d.at - 3) { l.hidden = false; for (const q of l.cars) if (q.alive && q.s < d.at + 45) l.lose(q.i); } }          // (its nose was in already: then it falls on that)
      if (l.gone && !this.bang) { this.bang = this.t; this.tell.toast('Cancelled', 'good'); for (const q of l.cars) if (q.kind === 'ammo') this.after3(0.15 + q.i * 0.24, () => { if (q.alive) l.lose(q.i); this.C.groundBlast?.(_v.copy(q.pos), 2.7); this.C.scars?.columns?.add?.(q.pos, 0.8, 300); if (q.i % 2) this.tell.boom?.(q.pos, 0.9); }); this.once('t52Last', 7, 2.2, 9); this.tell.boom?.(l.cars[0].pos, 1); } if (this.bang && this.t - this.bang > 4) { this.over3 = this.t; this.onTime = !this.early; if (this.onTime) this.once('b52Arrive', 8, 0, 9); } if (!this.early) return;
    }
    if (n.cars.some(q => !q.alive)) { f.failed = 'noon'; return; }
    if (this.early) {          // the noon train stands before it: they get out and walk, and what is behind it stands as well
      const free = tail(n) + 60 - l.s; if (l.speed > 0 && l.s - tail(n) < 130) l.speed = Math.max(0, l.speed - 7 * dt); void free; this.walk = Math.max(0, this.walk - dt); f.left = Math.ceil(this.walk); if (this.walk <= 0 && !this.walked) { this.walked = true; f.left = undefined; l.hidden = false; for (const q of l.cars) { q.hp = q.maxHp = 60; q.own.hp = 60; } this.tell.toast('They are clear: now the train', 'good'); }
      if (l.gone && !this.bang) { this.bang = this.t; this.stopped++; } if (this.bang && this.t - this.bang > 3) this.over3 = this.t; return;
    }
    // (a rock that is hit falls, whoever is under it)
    if (!d.e.alive && !d.dead) {
      d.dead = d.r.dead = true; this.shut = this.t; this.shutId = d.id; const p = spot(d.at + 18, 0, 20), w = this.world(p.x, p.z, p.y); this.tell.boom?.(w, 1, 'rockDoor'); this._dust(d.at, 22, 105); this.after3(0.9, () => this._dust(d.at, 26, 30)); this.after3(1.5, () => this._dust(d.at, 20, 12));
      const inn = tail(n) < d.at + 52, under = !inn && n.s < d.at + 34;          // (it takes a second and a half to fall: the last coach just makes it)
      if (under) { f.failed = 'noon'; this.tell.toast('That fell on the noon train', 'bad'); return; }
      if (!inn) { this.early = true; this.walk = 24; this.tell.toast('Too early: the noon train is outside', 'bad'); this.once('b52Early', 8, 0.4, 9); } else { this.stopped++; this.tell.toast(tail(n) > d.at - 6 ? 'Shut, by a hair' : 'Shut', 'good'); }
      return;
    }
    // (after a door that was missed the old man gives the last one a red signal: it falls behind, and the next time there is longer)
    if (this.door) l.speed = l.s - tail(n) < this.gap + 170 * this.door ? this.v * 0.72 : this.v;
    const inn = tail(n) < d.at - 8; this.state3 = inn ? 'now' : 'wait'; if (inn) this.once('b52Now', 9, 0, 3);
    if (l.s < d.at - 30) {          // both of them are through: the next rock
      this.hide(d.r); if (this.door >= 2) { this.tell.toast('The last train is through', 'bad'); f.failed = 'leak'; return; } this.door++; const w = this.doors[this.door]; this.heard.delete('b52Now'); this.tell.toast(`Another rock: the ${T[w.id].name.toLowerCase()}`, 'info'); this.once('b52Late', 7, 0.4, 9);
    }
  }
  // grey dust of stone before the mouth, so many clouds of it, from so high
  _dust(s0, n, high) { const C = this.C; for (let i = 0; i < n; i++) { const p = spot(s0 + 10 + 24 * Math.random(), rnd(46), 4 + high * Math.random()), q = this.world(p.x, p.z, p.y); C._spawn?.(i % 5 ? 'dust' : 'smoke', q, rnd(14), high > 50 ? -16 - 10 * Math.random() : 5 + 8 * Math.random(), rnd(14), 3.5 + 3 * Math.random(), 8, 34 + 30 * Math.random()); } }
  step(dt, n) {
    const f = this.facts; if (n < 2) {
      for (const r of this.runs) this._drive(r); const open = this.list?.filter(r => !r.done).length ?? 0; f.total = n ? 2 : 0; f.done = n ? 2 - open : 0; f.complete = open === 0 && this.pt > 2 && !this.runs.some(r => r.cancelled && this.t - r.cancelled < 2.5);
    } else this._door(dt);
    if ((this.tableT -= dt) <= 0) { this.tableT = 0.2; this._rows(); }
  }
  points(put, n) {
    if (n < 0) return; if (n === 2) { const d = this.doors?.[this.door]; if (d?.e && !this.shut) put(d.e.pos.x, d.e.pos.y + 14 + 0.065 * this.far(d.e.pos), d.e.pos.z, this.state3 === 'now' ? 'The rock' : 'Loose rock'); else if (this.last && !this.over3) { const q = this.last.cars[0].pos; put(q.x, q.y + 14, q.z, 'The last train'); } return; }
    let k = 0; for (const r of this.table) if (r.s && !r.off && k++ < 1 + n) { const p = spot(r.s, 0, 22), q = this.world(p.x, p.z, p.y); put(q.x, q.y, q.z, r.name); }
  }
  // (beside the mark the same time as on the board: so one sees which is which)
  mark(marks, pool, phase) { const r = super.mark(marks, pool, phase); if (this.phase < 2) for (const k of marks) for (const q of this.table) if (q.name === k.name && !q.off) { k.word = q.tag; break; } return r; }
  rows() { return [['Trains stopped', String(this.stopped), this.stopped * 700], ...(this.quick ? [['At the first place', String(this.quick), this.quick * 400]] : []), ...(this.over3 ? [['The 12:04', this.onTime ? 'On time' : 'Late', this.onTime ? 1500 : -400]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), stopped: this.stopped, quick: this.quick }; }
  mine(e) { return !!e.car || e.kind === 'rock'; }
  tellTest() { return this.phase === 2 ? `door ${this.door} ${this.state3} noon ${Math.round(this.noon?.s ?? 0)} last ${Math.round(this.last?.s ?? 0)} ${this.last?.left()} ${this.early ? 'early' : ''}` : this.table.map(r => `${r.name} ${r.off ? 'off' : r.now ? 'NOW ' + Math.round(r.left) : Math.round(r.in)}`).join(', '); }
  release() { super.release(); this.M.clear(); this.table = []; }
}
void clamp; void _v;
