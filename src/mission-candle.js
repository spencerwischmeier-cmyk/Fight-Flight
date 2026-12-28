// "Candle Bay", the sixteenth mission: a night with northern lights. The little town in the Long Sound keeps every lamp lit, because seven of its boats are
// still out, and lamps are what theirs steer by too. The boats come up the Sound one behind another, a light each, slow; flights come in from the sea for them and
// for the lamps on the quay. A hit on the quay and the town is dark for a while, and boats that see no lamps stop. The last boat is far behind, with an
// engine that will not run. `Candle` runs it. (A boat is to the fight what the Morrow is in Long Swell: a friend in nobody's list.) No page in it: it runs in Node.
import * as THREE from 'three';
import { NorthJob, levelOf } from './mission-north.js';
import { Hunters, sendAt } from './mission-hunters.js';

const SOLID = 1e6;
export const CANDLE = {
  id: 'candle-bay', name: 'Candle Bay', place: 'Candle Bay', area: 'north', sky: 'night', kind: 'defence', act: 2,
  medal: { id: 'clear-candle-bay', name: 'Candle Bay', text: 'Hold the sky over Candle Bay until the last boat is in.' },
  blurb: 'Seven boats are still out, and the town keeps its lamps lit for them. Hold the sky.',
  checkpoints: true,
  brief: ['a28Brief1', 'd28Brief2', 'a28Brief3'],
  expect: 'The boats come up the Sound with a light each. Flights come for them from the sea, and for the lamps on the quay: with the lamps out the boats stop. A lock or a hit draws them onto you.',
  suits: { by: 'turn', text: 'One that turns well does best: it is close work between the walls of the Sound.' },
  lives: 5, par: 300, leaks: 4, ranks: { S: 15800, A: 13500, B: 9500, easy: { S: 13500, A: 12000, B: 9500 }, hard: { S: 17800, A: 14800, B: 11000 } },
  look: 'boats', whys: { last: 'The last boat was lost' },
  through: { one: 'A boat', did: 'is lost', many: 'boats', row: 'Boats lost', why: 'Too many of the boats were lost' },
  hints: { last: 'Stay near her, and meet each flight out over the icebergs. A lock or a hit turns it on you.', leak: 'Meet each flight out over the icebergs, before it reaches the boats. A lock or a hit turns it on you.' },
  goal: { island: 'Hoarfell', reach: 500, town: { x: 58269, z: 12799, name: 'Candle Bay' } },
  ship: { x: -9800, z: 5200, toward: { x: -2000, z: 800 }, speed: 6 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: -9000, y: 190, z: 4750, toward: { x: -2000, z: 800 } } },
  // the way in, metres from the town; how far each boat still has to go as it begins, and how fast; how often one can be hit; how long the town is dark after a hit on the quay
  boats: { way: [[-5600, 3900], [-3900, 1700], [-2500, 600], [-900, 0], [-60, -130]], left: [800, 1350, 1900, 2450, 3000, 3550, 5700], speed: 20, wing: { easy: 0.6, normal: 0.35, hard: 0.4 }, more: { easy: -1, normal: 0, hard: 0 }, takes: { easy: 3, normal: 2, hard: 2 }, spoof: { easy: 0.6, normal: 0.5, hard: 0.58 }, tough: { easy: 2, normal: 1, hard: 2 }, dark: 13, last: 9 },
  calls: { leak: ['d28Lost', null, 'd28Lost2', null], win: 'a28Win' },
  phases: [
    {
      goal: 'Hold for the boats', plan: 'Hold the sky until the boats are in', mood: 'north',
      objective: { type: 'job' },
      groups: [
        { n: 4, at: 3, job: true, kind: 'drone', from: 0, run: 7000, toast: 'Drones, low, for the boats' }, { n: 2, at: 26, job: true, kind: 'fighter', from: 14, run: 7000, town: true, toast: 'Fighters, for the lamps' },
        { n: 4, at: 50, job: true, kind: 'fighter', from: -12, run: 7000, toast: 'More of them, for the boats' }, { n: 4, at: 78, job: true, kind: 'drone', from: 20, run: 7000, toast: 'Drones again' },
        { n: 4, at: 102, job: true, kind: 'fighter', from: 0, run: 7000, town: true, toast: 'Fighters, for the lamps' }, { n: 3, at: 126, job: true, kind: 'fighter', from: -16, run: 7000 },
      ],
      start: { toast: 'Ahead: seven small lights. Those are the boats', say: 'a28Go' },
      tips: [{ at: 14, say: 'd28Lamps' }, { at: 40, say: 'v28Why' }, { at: 76, toast: 'A lock or a hit draws them onto you' }],
      done: { toast: 'Six boats have done with the sea', say: 'd28One' }, rest: 1,
    },
    {
      goal: 'Bring the last boat in', plan: 'Then the last one, far out, with a bad engine', mood: 'last',
      objective: { type: 'job' },
      at: { x: -5200, y: 900, z: 5200, toward: { x: -2100, z: 600 } },
      groups: [{ n: 1, at: 7, kind: 'ace', bearing: 30, distance: 7500, height: 1500, hold: 6, toast: 'An ace, and he has seen her light' }, { n: 2, at: 10, job: true, kind: 'fighter', from: 4, run: 8000 }, { n: 3, at: 38, job: true, kind: 'drone', from: -10, run: 9000, toast: 'Drones, for the last boat' }],
      tips: [{ at: 5, say: 'd28Engine' }, { at: 30, say: 'd28Runs' }],
      done: { toast: 'The last boat is in', say: 'd28All' }, rest: 5,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 6000, least: 12 }, mood: 'home',
      to: { x: -9800, y: 120, z: 5200, name: 'Morrow', ship: true }, at: { x: -2500, y: 900, z: 1500, toward: { x: -9800, z: 5200 } },
      tips: [{ at: 4, say: 'a28Home' }],
    },
  ],
};

// a place `left` metres before the end of the way in: [x, z, ux, uz]
export function onWay(way, left, out = [0, 0, 0, 0]) {
  for (let i = way.length - 1; i > 0; i--) { const [a, b] = way[i - 1], [p, q] = way[i], L = Math.hypot(p - a, q - b); if (left <= L || i === 1) { const k = left / L; out[0] = p + (a - p) * k; out[1] = q + (b - q) * k; out[2] = (p - a) / L; out[3] = (q - b) / L; return out; } left -= L; }
  return out;
}
export class Candle extends NorthJob {
  constructor(combat, m, goal, tell, was = null) {
    super(combat, m, goal, tell); const B = this.B = m.boats, L = this.level = levelOf(combat, B.takes); this.hunters = new Hunters(combat); this.dark = 0; this.darks = was?.darks ?? 0; this.home = was?.home ?? 0; this.lost = was?.lost ?? 0; this._w = [0, 0, 0, 0];
    const mark = (name, spoof) => ({ friend: true, ship: false, name, alive: true, dead: false, home: false, pilot: true, invuln: 0, hp: SOLID, maxHp: SOLID, hitT: 0, flared: 1, kills: 0, size: 2, target: null, k: { spoof }, pos: new THREE.Vector3(), vel: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1) });
    this.boats = B.left.map((left, i) => ({ i, left, hits: 0, state: was && i < B.left.length - 1 ? 'gone' : 'out', lampT: i * 0.13, f: mark('A boat', B.spoof[L]) })); this.last = this.boats[this.boats.length - 1]; if (was) this.last.left = 2300;
    this.quay = mark('The quay', 0.25); this.place(-20, -20, 6, this.quay.pos); this._sail(0);
  }
  get out() { return this.boats.filter(b => b.state === 'out'); }
  _sail(dt) {
    const C = this.C, B = this.B, lit = this.dark <= 0; this.near(this.quay.pos);
    for (const b of this.boats) {
      if (b.state !== 'out') continue; const mine = b === this.last;
      const v = !lit ? 0 : mine ? (this.phase >= 1 ? (this.pt < 22 ? 4 : B.speed * 1.35) : B.last) : B.speed; b.v = (b.v ?? v) + (v - (b.v ?? v)) * Math.min(1, dt * 0.7);
      b.left -= b.v * dt; if (mine && this.phase < 1) b.left = Math.max(b.left, 2300);
      const w = onWay(B.way, Math.max(0, b.left), this._w), p = this.place(w[0], w[1], 0, b.f.pos); p.y = 3; b.f.fwd.set(w[2], 0, w[3]); b.f.vel.copy(b.f.fwd).multiplyScalar(b.v);
      if (b.left <= 0) { b.state = 'in'; b.f.alive = false; this.home++; this.tell.toast(mine ? 'She is in' : `A boat is in: ${this.home}`, 'good'); continue; }
      // her lamp, and a little white at her bow
      if ((b.lampT -= dt) <= 0) { b.lampT = 0.24; if (p.distanceToSquared(C.player.pos) < 144e6) { this._a.copy(p).setY(8); C._spawn?.('flash', this._a, b.f.vel.x, 0, b.f.vel.z, 0.36, 1.5, 2); if (b.v > 3) { this._a.y = 0.4; C._spawn?.('foam', this._a, 0, 0.6, 0, 2.4, 2, 7); } } }
    }
  }
  // A flight of theirs in from the sea, `from` degrees off the way the boats come; for the quay (`town`), or for whichever boat is furthest out.
  send(g) {
    const w = onWay(this.B.way, 9e3, [0, 0, 0, 0]), a = g.from * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), ux = -(w[2] * c - w[3] * s), uz = -(w[3] * c + w[2] * s), at = this.place(-2100 + ux * g.run, 600 + uz * g.run), to = g.town ? this.quay.pos : this.place(-2100, 600);
    const list = sendAt(this.C, Math.max(1, g.n + this.B.more[this.level]), g.kind, at.x, g.kind === 'drone' ? 450 : 1100, at.z, to.x - at.x, to.z - at.z, 7, 220);
    list.forEach((e, i) => { const up = this.phase < 1 ? this.out.filter(b => b !== this.last) : this.out; this.hunters.add(e, g.town ? this.quay : (up[up.length - 1 - i % Math.max(1, up.length)] ?? this.last).f); }); return list.length;
  }
  _hits() {
    const C = this.C; if (this.quay.hp < SOLID) {
      this.quay.hp = SOLID; this._a.copy(this.quay.pos); C.groundBlast?.(this._a, 0.8);
      if (this.dark <= 0) { this.darks++; this.dark = this.B.dark; this.tell.lamps?.(false); this.tell.toast('The lamps are out: the boats have stopped', 'bad'); this.tell.say('d28Dark', 7, 0.4, 7, 30); }
    }
    for (const b of this.boats) {
      if (b.state !== 'out' || b.f.hp >= SOLID) continue; b.f.hp = SOLID; b.hits++; b.v *= 0.3; this._a.copy(b.f.pos).setY(2); C.groundBlast?.(this._a, 0.6, true);
      if (b.hits >= this.B.takes[this.level] + (b === this.last ? this.B.tough[this.level] : 0)) { b.state = 'lost'; b.f.alive = false; this.lost++; this.tell.toast('A boat is gone', 'bad'); this.tell.leaked(); if (b === this.last) this.facts.failed = 'last'; } else this.tell.toast('A boat is hit, and still afloat', 'bad');
    }
  }
  update(dt, run) {
    const C = this.C, f = this.facts, now = run.phase; this.t += dt; this.pt += dt;
    if (this.begin(run) && now === 1) { if (this.last.state === 'out') { this.last.left = 2300; this.last.v = 4; } }
    if (!this.wing && C.spawnFriends) { this.wing = C.spawnFriends(1, { bearing: 150, distance: 420, hold: 4, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; this.wing.hp = this.wing.maxHp = 1200; } }          // (somebody of ours in the sky: without one theirs look for nobody but him)
    if (now > 1) return;
    if (this.wing?.alive && this.wing.target?.alive) this.wing.cooldown += dt * (1 - this.B.wing[this.level]);          // (he helps; the night is Ember One's)
    if (this.dark > 0 && (this.dark -= dt) <= 0) { this.tell.lamps?.(true); this.tell.toast('The lamps are lit again', 'good'); }
    this._sail(dt); this._hits(); if (run.over) return;
    // (whose boat is in, or gone, looks for the next)
    for (const h of this.hunters.list) if (!h.prey.alive) { const up = now < 1 ? this.out.filter(b => b !== this.last) : this.out; if (up.length) h.prey = up[up.length - 1].f; }
    this.hunters.update(dt);
    this.see(dt)?.lay(this.boats, this.t);
    if (now === 0) { let left = 0; for (const b of this.boats) if (b !== this.last && b.state === 'out') left++; f.total = this.boats.length - 1; f.done = f.total - left; f.complete = this.pt > 3 && left === 0; }
    else if (now === 1) { f.left = this.last.state === 'out' ? Math.max(0, 22 - this.pt) + this.last.left / (this.B.speed * 1.35) : 0; f.complete = this.last.state === 'in'; }
  }
  rows() { return [['Boats home', `${this.home} of ${this.B.left.length}`, this.home * 500], ['The town was dark', this.darks ? `${this.darks} ${this.darks === 1 ? 'time' : 'times'}` : 'Never', Math.max(0, 1000 - this.darks * 500)]]; }
  mark(marks, pool, phase) { const L = this.last; return this.lay(marks, pool, phase, phase <= 0 ? [[this.quay.pos.x, 30, this.quay.pos.z, 'Candle Bay']] : L.state === 'out' ? [[L.f.pos.x, 25, L.f.pos.z, 'The last boat']] : []); }
  has(f) { return false; }
  keep() { return { home: this.home, lost: this.lost, darks: this.darks }; }
  release() { this.tell.lamps?.(true); super.release(); this.quay.alive = false; for (const b of this.boats) b.f.alive = false; for (const e of this.C.enemies) if (e.prey && (e.prey === this.quay || this.boats.some(b => b.f === e.prey))) e.prey = null; }
}
