// "The Red Burn", the fifty-third: a night flown by the light of the lava, and he decides where it goes. Three forks, three foundries. A gate in the mouth of a side channel is shot open, and the river takes its time to get there: he sees it
// coming, and so do they. At the second fork two things can be shot, and one of them is the bank that keeps it from the Rows, where the people are. Theirs send lifters with a block to shut it again. At the first fork theirs blow that bank
// themselves; a loose crag hangs over the way there: down with it, and the river has only one way left to go.   `RedBurn` runs it. No page in it: it runs in Node. What burns and falls: src/areas/fire-lava.js, fire-gates.js, fire-things-works.js.
import * as THREE from 'three';
import { Holm, at, p2, me, foe, pal, clamp } from './mission-holm.js';
import { GATES, BANKS, CRAGS, spotOn, longOf } from './areas/fire-lines.js';

const F = at('Second Fork'), NAMES = ['Number One', 'Number Two', 'Number Three'];
const GUNS = { 3: [[2060, -860], [1960, -330]], 2: [[1230, -1960], [1250, -1440]], 1: [[640, -3090], [60, -3020]] };

export const REDBURN = {
  id: 'the-red-burn', name: 'The Red Burn', place: 'The Works', sky: 'burnlight', hour: 'Night', kind: 'strike', act: 6, area: 'fire',
  blurb: 'Tonight you decide where the lava goes.',
  medal: { name: 'The Red Burn', text: 'Burn all three foundries, and keep the lava off the Rows.' },
  checkpoints: true,
  brief: ['a63Brief1', 't63Brief2', 'a63Brief3'],
  expect: 'Steel gates hold the lava back. Shoot one open and the lava runs down to the foundry behind it. Watch which gate you hit: one way leads to the huts.',
  suits: { by: 'strike', text: 'One that hits hard on the ground, and turns tight in a valley.' },
  words: { 'Gate three': 'GATE', 'Gate two': 'THIS GATE', 'Wrong way': 'NOT THIS', 'Loose rock': 'ROCK', Winch: 'WINCH', Lava: 'LAVA', 'The Rows': 'THE ROWS', Lifter: 'LIFTER' },
  lives: 4, par: 285, ranks: { S: 9200, A: 7700, B: 5600, easy: { S: 6400, A: 5800, B: 4400 }, hard: { S: 11000, A: 9200, B: 6600 } },
  hints: { rows: 'The lava runs to the huts for most of a minute. Shoot the big loose rock that hangs over the channel: it falls in and shuts it.', shut: 'The lifters carry a block. Get them before they hover over the gate.' },
  whys: { rows: 'The lava got to the Rows' },
  goal: { island: 'Second Fork', reach: 9000 },
  start: { at: { ...F(3300, 6500), y: 420, toward: F(2450, 1500) } },
  flow: { three: { easy: 22, normal: 20, hard: 18 }, two: { easy: 30, normal: 27, hard: 25 }, one: { easy: 20, normal: 18, hard: 16 }, rows1: { easy: 66, normal: 52, hard: 37 }, rows2: { easy: 70, normal: 56, hard: 41 } },      // (seconds the fire takes down each way)
  calls: { win: 'a63Win' },
  phases: [
    { goal: 'Follow the lava up', plan: 'Follow the lava up from the sea', mood: 'low', objective: { type: 'job' }, start: { toast: 'The Red Burn', say: 'a63Go' }, rest: 0.1 },
    { goal: 'Shoot the gate open', plan: 'Shoot the first gate open', mood: null, objective: { type: 'job' }, at: { ...F(2600, 2600), y: 420, toward: F(1820, -600) }, start: { toast: 'The gate, on the right' }, done: { toast: 'Number Three won\'t last' }, rest: 0.4 },
    { goal: 'Open the right gate', plan: 'Second fork: the right-hand gate, not the left', mood: 'boss', objective: { type: 'job' }, at: { ...F(2300, 900), y: 420, toward: F(1020, -1690) }, start: { toast: 'The right-hand gate. Not the left', say: 'a63Two' }, done: { toast: 'Two down' }, rest: 1 },
    { goal: 'Keep it off the Rows', plan: 'Keep the lava off the huts', mood: 'boss', objective: { type: 'job' }, at: { ...F(1700, 100), y: 520, toward: F(-100, -2450) }, start: { toast: 'They blew the west bank', say: 'v63Blew' }, done: { toast: 'It\'s shut' }, rest: 0.6 },
    { goal: 'Break the last gate', plan: 'Both winches of the last gate', mood: 'boss', objective: { type: 'job' }, at: { ...F(1500, -300), y: 480, toward: F(400, -2760) }, start: { toast: 'Two winches hold it', say: 'a63Last' }, done: { toast: 'All three' }, rest: 4 },
  ],
  plan: () => ({ centre: [300, 2600], span: 13000, aims: ['0.0', '1.0', '1.1', '1.2', '2.0'], lines: [
    [{ t: 0, ...me([p2(F(3300, 6500)), p2(F(2450, 1500)), p2(F(1700, -600))], 420), look: { at: p2(F(2000, 1500)), d: 1.3, yaw: 14, pitch: 28 } }],
    [{ t: 0.05, side: 'goal', ring: { at: p2(F(2700, -700)), r: 380, name: 'Number Three' }, look: { at: p2(F(1700, -1200)), d: 0.8, yaw: -16, pitch: 34 } }, { t: 0.4, side: 'goal', ring: { at: p2(F(1900, -1880)), r: 380, name: 'Number Two' } }, { t: 0.65, side: 'friend', ring: { at: p2(F(-600, -1500)), r: 380, name: 'The Rows' } }],
    [{ t: 0, side: 'goal', ring: { at: p2(F(1150, -3060)), r: 380, name: 'Number One' }, look: { at: p2(F(700, -2400)), d: 0.9, yaw: 20, pitch: 32 } }, { t: 0.4, ...foe('cargo', 2, 'They want it shut', p2(F(2300, -3200)), p2(F(1050, -1750)), 0) }, { t: 0.6, ...pal('cargo', 1, 'Nobody gets burned here', p2(F(-600, -1500)), p2(F(-500, -1450)), 0) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), CH = ['one', 'two', 'three'];
export class RedBurn extends Holm {
  constructor(...a) {
    super(...a); const w = this.was; this.gone3 = w?.gone3 ?? 0; this.wrong = w?.wrong ?? 0; this.lifted = w?.lifted ?? 0; this.saved = w?.saved ?? 0; this.runs = {}; this.falls = []; this.doors = [null, null, null]; this.swing = []; this.drops = [null, null]; this.lifters = [];
    this.base = Object.fromEntries([...GATES, ...BANKS].map(g => [g.ch, (g.s - 9) / (longOf(g.ch) + 40)]));
  }
  // ---- the fire: how far down a way it has come (0 to 1), and where its front is
  get lava() { return this._lava ??= this.thing('lava'); }
  k(ch) { return this.runs[ch]?.k ?? this.base[ch]; }
  put(ch, k) { (this.runs[ch] ??= { to: k, by: 0 }).k = k; this.lava?.set?.(ch, k); }
  send2(ch, secs, to = 1) { const r = this.runs[ch] ??= {}; r.k ??= this.base[ch]; r.to = to; r.by = Math.abs(to - this.base[ch]) / Math.max(1, secs); }
  front(ch, out = {}) { const p = spotOn(ch, clamp(this.k(ch), 0, 1) * longOf(ch)); out.x = p.x; out.z = p.z; out.y = p.y; return out; }
  _runs(dt) { for (const ch in this.runs) { const r = this.runs[ch]; if (r.k === r.to || !r.by) continue; r.k = r.k < r.to ? Math.min(r.to, r.k + r.by * dt) : Math.max(r.to, r.k - 2.2 * r.by * dt); this.lava?.set?.(ch, r.k); } }
  // a foundry it has reached: alight, then down, in eleven seconds
  _fall(i) { if (this.falls.some(f => f.i === i)) return; const g = this.thing('works')?.list?.[i], p = g ? { x: g.x, z: g.z, y: g.y } : { ...[{ x: 1300, z: -3100, y: 240 }, { x: 2100, z: -1900, y: 162 }, { x: 3000, z: -700, y: 90 }][i] }; this.falls.push({ i, t: 0, n: 0, p }); this.gone3++; }
  _burnDown(dt) {
    const W = this.thing('works'), V = this.thing('volcano');
    for (const f of this.falls) { if (f.t > 13) continue; f.t += dt; W?.flood?.(f.i, clamp(f.t / 11, 0, 1)); const at1 = [0.2, 2.4, 4.6, 7.5][f.n]; if (at1 != null && f.t >= at1) { const a = f.n * 2.2 + f.i, r = 70 + 40 * f.n, w = this.world(f.p.x + Math.cos(a) * r, f.p.z + Math.sin(a) * r, 0, _v); w.y = this.land(w.x, w.z) + 14; this.C.groundBlast?.(w, 1.6 + 0.4 * f.n, false); this.tell.boom?.(w, 1, f.n === 3 ? 'fortressFall' : 'bigBoom'); if (f.n === 1) { V?.fountain?.({ x: w.x, z: w.z, y: w.y, high: 130, wide: 26, secs: 5 }); this.tell.toast(`${NAMES[f.i]} is gone`, 'good'); } f.n++; } }
  }
  // ---- the gates
  _spec(more) { return { id: 'gate', name: 'Gate', many: 'gates', tag: 'GATE', armour: this.pick({ easy: 60, normal: 90, hard: 125 }), radius: 24, size: 1.5, aim: 8, burn: 5, blast: 1.8, chain: 0, chainHit: 0, score: 350, ...more }; }
  _gate(i, name) { const g = GATES[i], r = this.stand([{ kind: 'fuel', as: 'gate', ...F(g.x, g.z), y: g.y + 4, even: true, i, k: this._spec({ name }) }])[0]; this.doors[i] = r; this.thing('gates')?.door?.(i, 0); return r; }
  _open(i, secs) { const g = GATES[i], w = this.world(g.x, g.z, g.y + 6, _v); this.swing.push({ i, t: 0 }); this.tell.boom?.(w, 1, 'ironGate'); this.thing('volcano')?.fountain?.({ x: w.x, z: w.z, y: g.y + 2, high: 46, wide: 15, secs: 3.2 }); this.send2(g.ch, secs); }
  _bank(j, loud = true) { const g = BANKS[j], w = this.world(g.x, g.z, g.y + 5, _v); this.sink = { j, t: 0 }; if (loud) { this.C.groundBlast?.(w, 2.2, false); this.tell.boom?.(w, 1.2, 'bigBoom'); } this.send2(g.ch, this.pick(this.m.flow[g.ch])); this.rowsT = 0; this._crag(j); }
  _crag(j) { const g = CRAGS[j]; if (this.drops[j]) return; const r = this.stand([{ kind: 'fuel', as: 'crag', ...F(g.x, g.z), y: this.land(this.world(g.x, g.z, 0, _w).x, _w.z) + 24, even: true, j, k: this._spec({ id: 'crag', name: 'Loose rock', many: 'rocks', tag: 'ROCK', armour: this.pick({ easy: 36, normal: 55, hard: 80 }), radius: 30, aim: 4, burn: 0, blast: 0.8, score: 300 }) }])[0]; this.drops[j] = { r, t: -1, j }; }
  _shut(j, dt) {          // (a crag that has been hit: it leans, falls, and the way is shut behind the fire that has passed already)
    const d = this.drops[j]; if (!d) return; if (d.t < 0) { if (d.r.dead || !d.r.e.alive) { d.r.dead = true; d.t = 0; } return; } if (d.t > 9) return; const was = d.t; d.t += dt; this.thing('gates')?.crag?.(j, clamp(d.t / 1.9, 0, 1));
    if (was < 1.9 && d.t >= 1.9) { const g = CRAGS[j], p = spotOn(g.ch, g.s), w = this.world(p.x, p.z, p.y + 6, _v); this.C.groundBlast?.(w, 1.7, false); this.tell.boom?.(w, 1, 'rockFall'); this.thing('volcano')?.fountain?.({ x: w.x, z: w.z, y: p.y, high: 60, wide: 30, secs: 2.4 }); const stop = (g.s - 24) / (longOf(g.ch) + 40), r = this.runs[g.ch]; r.to = stop; r.by = Math.max(r.by, 0.02); this.held = true; this.tell.toast('That did it: it\'s shut', 'good'); this.thing('rows')?.wave?.(1); this.thing('rows')?.run?.(0); }
  }
  _guns(n) { const many = this.pick({ easy: 1, normal: 2, hard: 2 }); this.stand(GUNS[n].slice(0, many).map(([x, z]) => ({ kind: 'gun', ...F(x, z), k: { armour: this.pick({ easy: 60, normal: 80, hard: 100 }), gunHit: 2, flakHit: this.pick({ easy: 3, normal: 5, hard: 7 }), flakRange: 2600 } }))); }

  begin(n) {
    const R = this.thing('rows'); R?.people?.(1);
    if (n === 0) { this.thing('gates')?.reset?.(); this.lava?.reset?.(); this.thing('works')?.whole?.(); if (!this.wing) { this.wing = this.C.spawnFriends?.(1, { bearing: -55, distance: 180, hold: 3, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } } }
    // (from a checkpoint: what has burned already has burned)
    if (n >= 2 && !this.runs.three) { this._done(2); this.gone3 = Math.max(this.gone3, 1); } if (n >= 3 && !this.runs.two) { this._done(1); this.gone3 = Math.max(this.gone3, 2); }
    if (n >= 4 && !this.drops[0]) { this.put('rows1', (CRAGS[0].s - 24) / (longOf('rows1') + 40)); this.thing('gates')?.bank?.(0, 1); this.thing('gates')?.crag?.(0, 1); this.drops[0] = { t: 99, j: 0 }; this.put('rows2', (CRAGS[1].s - 24) / (longOf('rows2') + 40)); this.thing('gates')?.bank?.(1, 1); this.thing('gates')?.crag?.(1, 1); this.drops[1] = { t: 99, j: 1 }; }
    if (n <= 1 && !this.doors[2]) { this._gate(2, 'Gate three'); this._guns(3); this.m.words['Gate three'] = 'GATE'; }
    if (n === 2) { this._gate(1, 'Gate two'); this._guns(2); if (this.pick({ easy: 0, normal: 1, hard: 1 }) && !this.wrong) { const g = BANKS[1]; this.left = this.stand([{ kind: 'fuel', as: 'bank', ...F(g.x, g.z), y: g.y + 3, even: true, k: this._spec({ id: 'bank', name: 'West bank', many: 'banks', tag: 'NOT THIS', armour: this.pick({ easy: 90, normal: 90, hard: 90 }), score: 0, shy: () => 0.45 }) }])[0]; } }
    if (n === 3) { this.held = false; if (this.left && !this.left.dead) { this.C.remove?.(this.left.e); this.left.dead = true; this.left = null; } this.both = !!this.drops[1]; this.after3(1.4, () => this._bank(0)); }
    if (n === 4) { const g = GATES[0], S = Math.sin(g.a), K = Math.cos(g.a); this.winches = this.stand([-1, 1].map(e => ({ kind: 'fuel', as: 'winch', ...F(g.x - S * e * (g.w + 16), g.z + K * e * (g.w + 16)), y: g.y + 32, even: true, k: this._spec({ id: 'winch', name: 'Winch', many: 'winches', tag: 'WINCH', armour: this.pick({ easy: 45, normal: 65, hard: 90 }), radius: 16, size: 1, aim: 0, blast: 1.1, score: 300 }) }))); this._guns(1);
      this.after3(4, () => { this.come(this.pick({ easy: 1, normal: 2, hard: 3 }), 'fighter', ...Object.values(F(3600, -5200)), 700, F(300, -2700), { hold: 5 }); this.once('f63Hey', 6, 0.5, 9); }); }
  }
  _done(i) { this.falls.push({ i, t: 99, n: 9, p: {} }); this.put(CH[i], 1); this.thing('works')?.flood?.(i, 1); this.thing('gates')?.door?.(i, 1); }

  step(dt, n) {
    const f = this.facts, C = this.C, m = this.map(C.player.pos, this._m ??= {}), G = this.thing('gates');
    this._runs(dt); this._burnDown(dt); this._shut(0, dt); this._shut(1, dt);
    for (const s of this.swing) if (s.t < 1.3) { s.t += dt; G?.door?.(s.i, clamp(s.t / 1.3, 0, 1)); } if (this.sink && this.sink.t < 1.2) { this.sink.t += dt; G?.bank?.(this.sink.j, clamp(this.sink.t / 1.2, 0, 1)); }
    for (const i of [2, 1, 0]) if (this.k(CH[i]) >= 0.985 && (this.runs[CH[i]]?.to ?? 0) === 1) this._fall(i);
    this._wrongWay(dt, n);
    if (n === 0) { if (this.pt > 5) this.once('t63Low', 6, 0, 8); if (this.pt > 10.5) this.once('w63Light', 5, 0, 7); f.complete = m.z < 900 || this.pt > 22 || this.doors[2]?.dead; return; }
    if (n === 1) {
      const d = this.doors[2]; if (this.pt > 1) this.once('a63Three', 7, 0, 7); if (d && !d.r3 && (d.dead || !d.e.alive)) { d.dead = d.r3 = true; this._open(2, this.pick(this.m.flow.three)); this.tell.toast('It\'s open. Here it comes', 'good'); this.once('t63Goes', 7, 1.2, 8); }
      if (this.k('three') > 0.75) this.once('e63Run', 6, 0, 6); f.complete = this.k('three') >= 0.93; return;
    }
    if (n === 2) {
      const d = this.doors[1]; if (this.gone3 && this.pt > 2.5 && !d.r3) this.once('f63Three', 6, 1.6, 8);
      if (!d.r3 && (d.dead || !d.e.alive)) { d.dead = d.r3 = true; this._open(1, this.pick(this.m.flow.two)); this.tell.toast('It\'s open. Hold it open', 'good'); if (!this.lifted) this.after3(this.pick({ easy: 3, normal: 1.5, hard: 0.5 }), () => this._lift()); this.after3(this.pick({ easy: 24, normal: 13, hard: 9 }), () => { if (this.k('two') < 0.8) this._lift(1); this.come(this.pick({ easy: 1, normal: 2, hard: 2 }), 'fighter', ...Object.values(F(4200, -4600)), 600, F(900, -1700), { hold: 5 }); }); }
      this._block(dt); f.complete = this.k('two') >= 0.985 && !this.wild; return;
    }
    if (n === 3) {
      const d = this.drops, ch = this.held ? null : d[0]?.t >= 1.9 ? 'rows2' : 'rows1', left = ch ? Math.max(0, (1 - this.k(ch)) / Math.max(1e-4, this.runs[ch]?.by ?? 1)) : undefined; f.left = !ch || this.pt < 1.6 ? undefined : left; this.thing('rows')?.run?.(this.held ? 0 : clamp((this.pt - 3) / 5, 0, 1));
      if (this.pt > 4.5) this.once('t63Rock', 8, 0, 8); if (ch && left < 18 && this.pt > 5) this.once('a63Hurry', 8, 0, 6);
      // (one is shut, and theirs blow the other one too: at the second fork, unless he has been there already)
      if (this.held && !this.both && d[0].t > 3.2) { this.both = true; this.held = false; if (this.left) this.left = null; this._bank(1); this.tell.toast('They blew the other bank too', 'bad'); this.once('a63Other', 9, 0.3, 7); }
      f.total = 2; f.done = (d[0]?.t >= 1.9 ? 1 : 0) + (d[1]?.t >= 1.9 ? 1 : 0); f.complete = this.held && this.both && Math.min(d[0].t, d[1]?.t ?? 9) > 3.4; if (this.held && this.both) this.once('t63Shut', 7, 0.8, 8); return;
    }
    if (n === 4) {
      const W = this.winches, up = W.filter(r => !r.dead && r.e.alive).length; f.total = 2; f.done = 2 - up; if (up === 1) this.once('w63One', 6, 0.4, 6);
      if (!up && !this.burst) { this.burst = true; for (const r of W) r.dead = true; this._open(0, this.pick(this.m.flow.one)); this.tell.toast('It\'s through', 'good'); this.once('t63All', 7, 1, 8); } if (this.burst && this.k('one') > 0.55) this.once('f63Mold', 7, 0, 9); const F0 = this.falls.find(q => q.i === 0); if (F0 && F0.t > 3.4) { f.complete = true; for (const e of this.jets()) this.home(e, this.goal.x + 9000, this.goal.z - 9000); }
    }
  }
  // the left-hand bank of the second fork is gone, by his own hand: the same crag trick, sooner than he should have needed it
  _wrongWay(dt, n) {
    const L = this.left; if (L && !L.dead && !L.e.alive) { L.dead = true; this.left = null; this.wrong++; this.wild = true; this.held = false; this._bank(1, false); this.tell.toast('That one goes to the huts!', 'bad'); this.once('a63Wrong', 9, 0.2, 8); this.once('t63Rock2', 8, 3.4, 9); this.thing('rows')?.run?.(1); }
    if (this.wild && this.held) { this.wild = false; this.once('t63Shut', 7, 0.8, 8); }
    if (this.wild || n === 3 && !this.held) { const ch = this.wild || this.drops[0]?.t >= 1.9 ? 'rows2' : 'rows1'; if (this.k(ch) >= 0.995) { this.rowsT = (this.rowsT ?? 0) + dt; if (this.rowsT > 5) this.facts.failed = 'rows'; } }
  }
  // two lifters with a block for the open gate: whoever hovers over it for three seconds has shut it
  _lift(only = 0) { const g = GATES[1], a = this.world(3400, -3500, 0, new THREE.Vector3()), b = this.world(g.x, g.z, 0, new THREE.Vector3()); this.lifted++; const n = only || this.pick({ easy: 1, normal: 2, hard: 2 }), list = this.C.spawnHelis?.({ n: 0, lifters: n, x: a.x, z: a.z, goal: { x: b.x, z: b.z }, high: 64, armed: false }) ?? []; for (const e of list) { e.k = { ...e.k, name: 'Lifter' }; this.lifters.push({ e, t: 0 }); } if (list.length) { this.tell.toast(n > 1 ? 'Two lifters, coming to shut it' : 'A lifter, coming to shut it', 'bad'); this.once('v63Lift', 8, 0.3, 8); } }
  _block(dt) {
    const g = GATES[1], d = this.doors[1]; for (const l of this.lifters) { if (l.off || !l.e.alive) continue; const w = this.world(g.x, g.z, 0, _v), q = Math.hypot(l.e.pos.x - w.x, l.e.pos.z - w.z); if (!d.r3 || this.k('two') > 0.9) { if (q < 500 && this.k('two') > 0.9) { l.off = true; this.home(l.e, this.goal.x + 7000, this.goal.z - 5000); } continue; }
      if (q < 190) { l.t += dt; if (l.t > 0.6) this.once('a63Hover', 7, 0, 5); if (l.t > this.pick({ easy: 5, normal: 3.6, hard: 2.8 })) { l.off = true; w.y = g.y + 8; this.C.groundBlast?.(w, 0.8, false); this.runs.two.to = this.base.two; this.swing = this.swing.filter(s => s.i !== 1); this._gate(1, 'Gate two'); this.shutN = (this.shutN ?? 0) + 1; this.tell.toast('They shut it. Open it again', 'bad'); this.once('w63Shut', 7, 0.4, 7); this.home(l.e, this.goal.x + 7000, this.goal.z - 5000); } } }
  }
  points(put, n) {
    const mk = (g, up, name) => { const p = this.world(g.x, g.z, 0, _v); put(p.x, g.y + up, p.z, name); };
    if (n <= 1) { const d = this.doors[2]; if (n < 1) mk({ x: 2450, z: 1500, y: 10 }, 60, 'Lava'); else if (!d?.r3) mk(GATES[2], 44, 'Gate three'); else mk({ ...this.front('three', this._f ??= {}) }, 14, 'Lava'); return; }
    if (n === 2) { if (this.wild) { mk({ ...CRAGS[1] }, 74, 'Loose rock'); mk(this.front('rows2', this._f ??= {}), 14, 'Lava'); return; } const d = this.doors[1]; if (!d?.r3) { mk(GATES[1], 44, 'Gate two'); if (this.left && !this.left.dead) mk(BANKS[1], 34, 'Wrong way'); } else { for (const l of this.lifters) if (l.e.alive && !l.off) put(l.e.pos.x, l.e.pos.y + 14, l.e.pos.z, 'Lifter'); mk(this.front('two', this._f ??= {}), 14, 'Lava'); } return; }
    if (n === 3) { if (!this.held) { const j = this.drops[0]?.t >= 1.9 ? 1 : 0; if (this.drops[j]) mk(CRAGS[j], 74, 'Loose rock'); mk(this.front(CRAGS[j].ch, this._f ??= {}), 14, 'Lava'); } return; }
    if (this.burst) { mk(this.front('one', this._f ??= {}), 14, 'Lava'); return; } for (const r of this.winches ?? []) if (!r.dead && r.e.alive) put(r.e.pos.x, r.e.pos.y + 14, r.e.pos.z, 'Winch');
  }
  rows() { return [['Foundries burned', `${Math.min(3, this.gone3)} of 3`, Math.min(3, this.gone3) * 700], ...(this.phase >= 3 && this.held !== false ? [['The Rows', 'not a scratch', 900]] : []), ...(this.wrong ? [['Wrong gates', String(this.wrong), -400 * this.wrong]] : this.phase >= 2 ? [['No wrong gate', '', 400]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), gone3: this.gone3, wrong: this.wrong, saved: this.saved }; }
  tellTest() { return `lava ${Object.entries(this.runs).map(([c, r]) => c + ' ' + r.k.toFixed(2)).join(' ')} gone ${this.gone3} wrong ${this.wrong} shut ${this.shutN ?? 0}${this.held ? ' held' : ''}`; }
  release() { super.release(); this.lava?.reset?.(); this.thing('gates')?.reset?.(); this.thing('works')?.whole?.(); this.thing('rows')?.run?.(0); this.thing('rows')?.wave?.(0); }
}
