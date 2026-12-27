// "Small Light", the twelfth mission: Ember Two is in the water off Gull Rocks with a beacon and one lamp, and the mist has come in.
// He is found by ear (the beacon is louder the nearer the jet is and the straighter it points at him), before two helicopters that are
// looking for the same thing; then Drover One, who has floats on tonight, comes down on the water beside him, sits there while he is
// pulled in, and takes off again, with whoever Evensong could not talk out of it coming for them. Then all of them home.
// `SmallLight` below is the whole of it: the search, the flying boat (a friend of the fight's own, flown from here, as the transports of
// Slow Freight are) and what he does on the water. src/mission-raft.js draws the raft and its dye. No page in it: it runs in Node.
import * as THREE from 'three';
import { wrap } from './mission-logic.js';
import { Hunters, sendAt } from './mission-hunters.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const SMALLLIGHT = {
  id: 'small-light', name: 'Small Light', place: 'Gull Rocks', sky: 'mist', kind: 'rescue', act: 2,
  blurb: 'Ember Two is in the water, in the mist, with one small light. Find it first.',
  checkpoints: true,
  brief: ['a12Brief1', 'd12Brief2', 'd12Brief3'],
  expect: 'The beacon beeps faster and higher as you point at it. Two helicopters are after the same light. Then Drover One lands on the water beside it, and cannot move for a minute: keep everybody off.',
  suits: { by: 'turn', text: 'One that turns well does best: you will not be far from the raft.' },
  lives: 4, par: 330, ranks: { S: 12000, A: 10500, B: 7500, easy: { S: 9750, A: 8900, B: 7000 }, hard: { S: 14600, A: 12500, B: 8000 } },
  whys: { taken: 'They found Ember Two first', drover: 'Drover One was shot down' },
  hints: { taken: 'Turn until the beeps come fastest, then fly straight that way. Or watch the radar: the helicopters are going there too.', drover: 'Meet each flight before it reaches the water. A lock or a hit turns it on you. The helicopters first: they do not stop.' },
  bar: 'Beacon',          // (the bar on the readout is how well it is heard)
  goal: { island: 'Gull Rocks', reach: 500, town: { x: 31500, z: 51500, name: 'Last seen' } },
  ship: { x: -600, z: 12500, toward: { x: -200, z: 0 }, speed: 7 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: -575, y: 190, z: 11600, toward: { x: -200, z: 0 } } },
  // the raft is at one of these (metres from the goal), another each time; how near he must come to see it; where the helicopters begin
  // from; and Drover's own: the way he runs in (into the wind), his armour, how long he sits there
  rescue: {
    spots: [[-1900, -1500], [1700, -2300], [2500, 700], [-700, -3000], [900, 1500], [-2300, 900]], sight: 1100, helis: { x: -10500, z: -2500, at: 16, n: 2 },
    run: [-0.82, -0.57], armour: { easy: 620, normal: 520, hard: 420 }, load: 34, clear: 6500,
  },
  calls: { win: 'a12Win', fire: 'd8Fire' },          // (Drover says so himself when he is shot at)
  phases: [
    {
      goal: 'Find the light', plan: 'Find Ember Two by the beacon, before their helicopters do',
      objective: { type: 'job' }, mood: 'low',          // (quiet: the beacon is to be heard)
      start: { toast: 'Turn until the beeps come faster', say: 'a12Go' },
      tips: [{ at: 18, toast: 'Two helicopters want that light too', say: 'a12Helis' }, { at: 34, say: 'w12Near' }, { at: 60, toast: 'See where the helicopters are going' }],
      done: { toast: 'There: a raft, and green dye', say: 'w12Found' }, rest: 0,
    },
    {
      goal: 'Keep them off the water', plan: 'Cover Drover One: down on the water, alongside, and up again',
      objective: { type: 'job' },
      groups: [
        { n: 2, at: 14, job: true, kind: 'fighter', from: -95, run: 7600, toast: 'Two fighters, for Drover' },
        { n: 3, at: 62, job: true, kind: 'drone', from: 60, run: 6500, toast: 'Drones, low on the water' },
        { n: 2, at: 84, job: true, kind: 'heli', from: -70, run: 5200, toast: 'More helicopters: they will not stop' },
        { n: 2, at: 104, job: true, kind: 'fighter', from: 150, run: 7600, toast: 'Two more, from behind him' },
      ],
      start: { say: 'd12In' },
      tips: [{ at: 7, say: 'e12Evensong' }, { at: 17, say: 'a12Voice' }, { at: 25, toast: 'A lock or a hit draws them onto you' }],
      done: { toast: 'Drover One is off the water', say: 'd12Up' }, rest: 0,
    },
    {
      goal: 'See them out of it', plan: 'See them clear of the mist',
      objective: { type: 'job' },
      turn: ['dusk', 40],
      groups: [
        { n: 1, at: 2, kind: 'ace', bearing: 30, distance: 7500, height: 1500, hold: 7, say: 'e12Ace', toast: 'An ace who does not listen' },
        { n: 2, at: 8, job: true, kind: 'fighter', from: -40, run: 7000 },
      ],
      tips: [{ at: 14, say: 'w12Tea' }],
      done: { toast: 'They are clear' }, rest: 0,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 6000, least: 16 }, mood: 'home',
      to: { x: -600, y: 120, z: 12500, name: 'Morrow', ship: true },
      at: { x: 1500, y: 900, z: 1500, toward: { x: -600, z: 12500 } },
      tips: [{ at: 1.5, say: 'e12Courier' }, { at: 13, say: 'a12Think' }],
    },
  ],
};

// Drover's way down and up again, by how far he has still to go to the raft (s, metres: negative before it): his height as he comes in, and what he
// keeps to on the water. Sums only.
const FLARE = 2600, TOUCH = 850, ON = 4.9;          // from here he glides by hand; here his keels touch; and how high he sits on his floats (src/mission-raft.js: their keels are 5.5 m under him)
export const glide = s => (s >= -TOUCH ? ON : s <= -FLARE ? 170 : ON + (170 - ON) * ((-s - TOUCH) / (FLARE - TOUCH)) ** 1.4);

export class SmallLight {
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.m = m; this.R = m.rescue; this.goal = goal; this.tell = tell; const R = this.R, L = combat.level?.id ?? 'normal';
    this.spot = was?.spot ?? Math.floor(Math.random() * R.spots.length); const q = R.spots[this.spot];
    this.raft = new THREE.Vector3(goal.x + q[0], 0.4, goal.z + q[1]); this._here(this.raft);
    this.found = !!was; this.tookFind = was?.tookFind ?? 0; this.t = 0; this.beep = 0; this.lamp = 0; this.s = 0; this.over = 0; this.phase = -1;
    this.facts = { at: -1, done: 0, total: 0, complete: false, left: undefined, far: undefined, failed: undefined };
    this.hunters = new Hunters(combat); this.helis = []; this.there = new Set(); this.drover = null; this.most = R.armour[L] ?? R.armour.normal; this.hpWas = was?.hp ?? 1; this.sat = 0; this.v = 0; this.good = true; this.sure = 0;          // (the bar is how well the beacon is heard: full is good)
   
    this.at = { x: goal.x, y: 60, z: goal.z, name: 'Last seen' };
    this.fly = (f, dt) => this._fly(f, dt); this._a = new THREE.Vector3(); this._to = new THREE.Vector3();
    combat._friendKind?.('transport');          // (his shape is built now, not as he comes in)
    this.mark3 = tell.raft?.(this.raft) ?? null;          // (the raft and its dye, where there is a scene to put them in)
    if (was) { const [ux, uz] = R.run; tell.setOff(this.raft.x - ux * 2600 + 900, 700, this.raft.z - uz * 2600, ux, uz); }
  }
  _here(p) { const P = this.C.player.pos; p.x = P.x + wrap(p.x - P.x); p.z = P.z + wrap(p.z - P.z); }          // (in the player's own lap of the world)
  _flat(p) { const P = this.C.player.pos; return Math.hypot(p.x - P.x, p.z - P.z); }

  // How well the beacon is heard, 0 to 1: by how far off it is, and by how straight the nose points at it.
  hear() {
    const P = this.C.player, d = this._flat(this.raft), dx = this.raft.x - P.pos.x, dz = this.raft.z - P.pos.z, h = Math.hypot(P.fwd.x, P.fwd.z) || 1, on = (dx * P.fwd.x + dz * P.fwd.z) / (Math.max(d, 1) * h);
    return clamp(1.12 - d / 13000, 0.12, 1) * (0.16 + 0.84 * clamp((on + 0.25) / 1.25, 0, 1) ** 3);
  }
  _seek(dt, run) {
    const C = this.C, P = C.player, f = this.facts, R = this.R, k = this.sure = this.hear(), d = this._flat(this.raft);
    if ((this.beep -= dt) <= 0 && !P.dead) { this.beep = 1.25 - 1.08 * k; this.tell.beep(430 + 620 * k, 0.06, 0.05 + 0.06 * k); }
    if (run.phase < 0) return;
    // the two who are after the same light: they do not know where it is either, at first
    if (!this.sentHelis && this.t > R.helis.at) {
      this.sentHelis = true; const x = this.goal.x + R.helis.x, z = this.goal.z + R.helis.z, at = { x, z }; this._here(at);
      this.helis = this._helis(R.helis.n, at.x, at.z);
    }
    for (const e of this.helis) { if (e.alive && Math.hypot(wrap(e.pos.x - this.raft.x), wrap(e.pos.z - this.raft.z)) < 170) this.there.add(e); if (!e.alive) this.there.delete(e); }
    if (this.there.size) { if (!this.over) this.tell.toast('They are over the raft: stop them', 'bad'); this.over += dt; }
    f.failed = this.over > 12 ? 'taken' : undefined;
    // seen: near, not too high, and somewhere in front of him; or right over it
    const dx = this.raft.x - P.pos.x, dz = this.raft.z - P.pos.z, on = (dx * P.fwd.x + dz * P.fwd.z) / Math.max(d, 1);
    if (!P.dead && P.pos.y < 1100 && ((d < R.sight && on > 0.55) || d < 420)) { this.found = true; this.tookFind = this.t; this._flare(); }
    f.complete = this.found; this.at.name = 'Last seen'; this.at.x = this.goal.x; this.at.z = this.goal.z;
  }
  _helis(n, x, z) {
    const C = this.C, to = { x: this.raft.x, z: this.raft.z };
    const list = C.spawnHelis ? C.spawnHelis({ n, x, z, goal: to, high: 70, hold: 9 }) : sendAt(C, n, 'drone', x, 300, z, to.x - x, to.z - z);
    return list ?? [];
  }
  // His flare: up, red, and two more of them.
  _flare() { const C = this.C; this._a.copy(this.raft); this._a.y = 30; this._to.set(4, 60, 4); C._flares?.(this._a, this._to, 2); this.lamp = 0; }

  // A flight of theirs, placed by the raft: `from` degrees right of the way Drover runs in, `run` metres off.
  send(g) {
    const a = g.from * Math.PI / 180, [ux, uz] = this.R.run, c = Math.cos(a), s = Math.sin(a), x = this.raft.x + (ux * c - uz * s) * g.run, z = this.raft.z + (uz * c + ux * s) * g.run;
    if (g.kind === 'heli') { const list = this._helis(g.n, x, z); this.helis.push(...list); return list.length; }
    const list = sendAt(this.C, g.n, g.kind, x, g.kind === 'drone' ? 500 : 1500, z, this.raft.x - x, this.raft.z - z, 6, 300);
    if (this.drover) for (const e of list) this.hunters.add(e, this.drover);
    return list.length;
  }

  // Drover comes: seven kilometres out on his run in, at five hundred metres; or, taken up again later, just off the water.
  _call(up = false) {
    const C = this.C, [ux, uz] = this.R.run, f = C.spawnFriends?.(1, { aircraft: 'transport', bearing: 0, distance: 1200, hold: 999, quiet: true })?.[0]; if (!f) return;
    this._was = { k: f.k, name: f.name };
    f.k = { ...f.k, burner: false, brain: 'bomber', roll: 0.7, bank: 0.5 }; f.pilot = this.fly; f.name = 'Drover One'; f.tag = f.tagHit = null; f.after = 'none';
    f.maxHp = this.most; f.hp = this.most * (up ? Math.max(0.6, this.hpWas) : 1); f.turn = 0.09; f.flareT = 0; f.bank = 0;
    this.s = up ? 1900 : -7400; this.stage = up ? 'up' : 'in'; this.v = up ? 95 : 150;
    f.pos.set(this.raft.x + ux * this.s, up ? 160 : 520, this.raft.z + uz * this.s); f.fwd.set(ux, 0, uz); f.speed = this.v; f.vel.copy(f.fwd).multiplyScalar(this.v); C._pose?.(f);
    this.drover = f;
  }
  _fly(f, dt) {
    const C = this.C, [ux, uz] = this.R.run, r = this.raft; f.dist = f.pos.distanceTo(C.player.pos); f.state = 'transit'; f.low = 60;
    // flares when a missile is close, as the transports have them
    let near = 1e9; for (const m of C.missiles) if (m.alive && m.target === f) near = Math.min(near, m.pos.distanceTo(f.pos));
    if (near > 2400) f.flared = 0; else if ((f.flareT -= dt) <= 0 && near < 1300) { f.flareT = 2.2; f.flared++; C._flares?.(f.pos, f.vel, 1); }
    this.s = (f.pos.x - r.x) * ux + (f.pos.z - r.z) * uz;
    if (this.stage === 'in' && this.s < -FLARE) {
      const a = Math.max(this.s + 1500, -FLARE); C._fly(f, this._to.set(r.x + ux * a, glide(a) + (this.s < -4500 ? 260 : 60), r.z + uz * a), f.turn * 1.6, clamp(-this.s / 40, 92, 150), dt); C._wear(f); this.v = f.speed; return;
    }
    if (this.stage === 'gone') { C._fly(f, this._to.set(f.pos.x + this.away.x * 3000, 900, f.pos.z + this.away.z * 3000), f.turn, 170, dt); C._wear(f); return; }
    // from here he is flown by hand: down the last of the glide, along the water, still, and off it again
    const was = f.pos.y; let y = ON;
    if (this.stage === 'in') {
      const wet = this.s > -TOUCH; this.v = wet ? Math.max(4, Math.sqrt(Math.max(0, -this.s)) * 2.05) : Math.max(60, this.v - 2.2 * dt); y = glide(this.s);
      if (wet && !this.wet) { this.wet = true; this._splash(f, 1.6); this.tell.say('d12Down', 7, 0.6, 8); }
      if (this.s > -14) { this.stage = 'sat'; this.v = 0; this.sat = 0; }
    } else if (this.stage === 'sat') {
      const half = this.R.load / 2, w = this.sat; this.sat += dt; if (w < half && this.sat >= half) this.tell.say('d12Boot', 6, 0, 6);
      if (this.sat >= this.R.load) { this.stage = 'run'; this.tell.say('d12Aboard', 7, 0, 7); if (this.mark3) this.mark3.empty = true; }
    } else {          // (the run, and the first of the climb)
      this.v = Math.min(118, this.v + (this.stage === 'run' ? 2.5 : 3.2) * dt);
      if (this.stage === 'run' && this.v > 66) { this.stage = 'up'; this.lift = this.s; this._splash(f, 1.2); }
      if (this.stage === 'up') { const u = Math.max(0, this.s - (this.lift ?? this.s - 1200)); y = ON + u * u / (u + 700) * 0.16; if (y > 150 || !(this.lift != null)) { this.stage = 'gone'; const h = this.m.ship, x = h.x - (r.x - this.goal.x), z = h.z - (r.z - this.goal.z), l = Math.hypot(x, z); this.away = { x: x / l, z: z / l }; y = Math.max(y, f.pos.y); } }
    }
    const roll = this.v < 70 && y < ON + 1 ? 1 : 0, t = this.t;
    f.fwd.set(ux, 0, uz); f.pos.x += ux * this.v * dt; f.pos.z += uz * this.v * dt; f.pos.y = y + roll * (Math.sin(t * 1.15) * 0.45 + Math.sin(t * 0.71) * 0.25);
    f.speed = this.v; f.fwd.y = clamp((f.pos.y - was) / Math.max(this.v * dt, 0.05), -0.1, 0.16) + (y < 14 && this.v > 30 ? 0.05 : 0); f.fwd.normalize(); f.vel.copy(f.fwd).multiplyScalar(this.v); f.vel.y = 0; f.bank = roll * Math.sin(t * 0.83) * 0.045; C._pose?.(f);
    if (y < ON + 1 && this.v > 9 && (this.foam = (this.foam ?? 0) - dt) <= 0) { this.foam = 0.07; this._spray(f, Math.min(1, this.v / 60)); }
    C._wear(f);
  }
  _splash(f, k) { for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; this._a.set(f.pos.x - f.fwd.z * s * 4.6, 1, f.pos.z + f.fwd.x * s * 4.6); this.C._spawn?.('foam', this._a, f.vel.x * 0.5 - f.fwd.z * s * (12 + i * 2), 9 * k, f.vel.z * 0.5 + f.fwd.x * s * (12 + i * 2), 1.7, 3, 15 * k); } }
  _spray(f, k) { for (const s of [-1, 1]) { this._a.set(f.pos.x - f.fwd.x * 2 - f.fwd.z * s * 4.6, 0.8, f.pos.z - f.fwd.z * 2 + f.fwd.x * s * 4.6); this.C._spawn?.('foam', this._a, f.vel.x * 0.25 - f.fwd.z * s * 9 * k, 4 * k, f.vel.z * 0.25 + f.fwd.x * s * 9 * k, 1.5 + k, 2, 6 + 9 * k); } }

  // A helicopter that has got to him while he cannot move: rockets into the water round him, and some of them not into the water.
  _harass(dt) {
    const f = this.drover, C = this.C; if (!f?.alive) return;
    for (const e of this.helis) {
      if (!e.alive || e.kind === 'drone' || e.pos.distanceToSquared(f.pos) > 900 * 900) continue;
      if ((e.volleyAt = (e.volleyAt ?? 1.5) - dt) > 0) continue;
      e.volleyAt = 1.5; const a = Math.random() * 6.28, r = 12 + Math.random() * 26; this._a.set(f.pos.x + Math.cos(a) * r, 1, f.pos.z + Math.sin(a) * r); C._spawn?.('spout', this._a, 0, 22, 0, 1.6, 4, 13); C._hitFriend?.(f, 13);
    }
  }

  update(dt, run) {
    const C = this.C, f = this.facts, P = C.player.pos; this.t += dt; this._here(this.raft);
    f.at = run.phase;
    if (this.phase !== run.phase) {
      this.phase = run.phase; f.complete = false; f.left = f.far = undefined;
      if (run.phase === 1) { this._call(); if (!this.drover) f.complete = true; }          // (a fight with no friends to send: he is taken aboard unseen)
      if (run.phase === 2) { if (!this.drover) this._call(true); this.tell.expect?.('e12Courier'); }
    }
    if (this.mark3) { this.mark3.place(this.raft, this.t); this.mark3.carry(this.drover); }
    // his lamp: a small white light, a flash every second and a half
    if (run.phase <= 1 && !(this.sat >= this.R.load) && (this.lamp -= dt) <= 0) { this.lamp = 1.5; if (this._flat(this.raft) < 5000) { this._a.copy(this.raft); this._a.y = 1.6; C._spawn?.('glare', this._a, 0, 0, 0, 0.32, 5, 8); } }
    if (run.phase <= 0) { this._seek(dt, run); return; }
    this.hunters.update(dt); this._harass(dt);
    const d = this.drover; this.sure = null; if (run.phase < 3) { this.at.name = 'Ember Two'; this.at.x = this.raft.x; this.at.z = this.raft.z; }
    if (d && !d.alive && run.phase < 3) { f.failed = 'drover'; return; }
    if (!d) { f.complete = true; return; }
    this.hpWas = d.alive ? d.hp / d.maxHp : this.hpWas;
    if (run.phase === 1) { f.left = this._left(); f.complete = this.stage === 'up' || this.stage === 'gone'; }
    else if (run.phase === 2) { const off = Math.hypot(d.pos.x - this.raft.x, d.pos.z - this.raft.z); f.far = Math.max(0, this.R.clear - off); f.complete = this.stage === 'gone' && off > this.R.clear; }
  }
  // Seconds until he is off the water, about: what the readout counts down.
  _left() {
    const s = -this.s, up = 28;
    if (this.stage === 'in') return (s > FLARE ? (s - FLARE) / 125 + 60 : s > TOUCH ? (s - TOUCH) / 70 + 34 : Math.sqrt(Math.max(s, 0)) * 0.98 + 4) + this.R.load + up;
    if (this.stage === 'sat') return this.R.load - this.sat + up;
    return Math.max(0, (66 - this.v) / 2.5);
  }
  driven() {} kill() {}
  owns() { return false; }
  has(f) { return !!f && f === this.drover; }
  rows() {
    const quick = this.found ? Math.max(0, Math.round((100 - this.tookFind) * 20)) : 0, kept = this.drover || this.phase > 2 ? Math.round(this.hpWas * 100) : 0;
    return [['Light found', this.found ? `${Math.round(this.tookFind)} s` : 'No', quick], ['Drover One', kept ? `${kept}% whole` : '-', kept * 20]];
  }
  mark(marks, pool, phase) {
    const to = this.m.phases[phase]?.to, S = to && this.tell.ship()?.pos, k = pool[0], was = k.name + marks.length;
    if (to) { this.at.x = S ? S.x : this.goal.x + to.x; this.at.z = S ? S.z : this.goal.z + to.z; this.at.name = to.name; }
    k.x = this.at.x; k.y = this.at.y; k.z = this.at.z; k.name = this.at.name;
    marks[0] = k; marks.length = phase === 2 ? 0 : 1;
    return was !== k.name + marks.length;
  }
  keep() { return { spot: this.spot, tookFind: this.tookFind, hp: this.hpWas }; }
  release() { const f = this.drover; if (f && this._was) { f.pilot = null; f.k = this._was.k; f.name = this._was.name; f.tag = f.tagHit = null; } this.drover = null; this.mark3?.remove?.(); }
}
