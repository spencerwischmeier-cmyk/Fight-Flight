// "Small Light", the twelfth mission: Ember Two is in the water among the icebergs off the Long Sound with a beacon and one lamp, and the mist has come in.
// He is found by ear (the beacon is louder the nearer the jet is and the straighter it points at him), before two helicopters that are
// looking for the same thing; then Drover One, who has floats on tonight, comes down on the water beside him, sits there while he is
// pulled in, and takes off again, with whoever Evensong could not talk out of it coming for them. Then all of them home.
// `SmallLight` below is the whole of it: the search, the flying boat (a friend of the fight's own, flown from here, as the transports of
// Slow Freight are) and what he does on the water. src/mission-raft.js draws the raft and its dye. No page in it: it runs in Node.
import * as THREE from 'three';
import { wrap } from './mission-logic.js';
import { Hunters, sendAt, goHome } from './mission-hunters.js';
import { FlyingBoat } from './mission-drover.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const SMALLLIGHT = {
  id: 'small-light', name: 'Small Light', place: 'The icebergs', area: 'north', sky: 'mist', kind: 'rescue', act: 2,
  medal: { id: 'clear-small-light', name: 'Small Light', text: 'Find Ember Two in the mist, and see him home.' },
  blurb: 'Ember Two is in the water, in the mist, with one small light. Find it first.',
  checkpoints: true,
  brief: ['a22Ice', 'd22Brief2', 'd22Brief3'],
  expect: 'The beacon beeps faster and higher as you point at it. The mist hides it until you are nearly over it, or right down on the water. Two helicopters are after the same light. Then Drover One lands on the water beside it, and cannot move for a minute: keep everybody off.',
  suits: { by: 'turn', text: 'One that turns well does best: you will not be far from the raft.' },
  lives: 4, par: 330, ranks: { S: 12000, A: 10500, B: 7500, easy: { S: 9750, A: 8900, B: 7000 }, hard: { S: 14600, A: 12500, B: 8000 } },
  whys: { taken: 'They found Ember Two first', drover: 'Drover One was shot down' },
  hints: { taken: 'Turn until the beeps come fastest, then fly straight that way. Or watch the radar: the helicopters are going there too.', drover: 'Meet each flight before it reaches the water. A lock or a hit turns it on you. The helicopters first: they do not stop.' },
  bar: 'Beacon',          // (the bar on the readout is how well it is heard)
  goal: { island: 'Hoarfell', reach: 500, town: { x: 55780, z: 12980, name: 'Last seen' } },
  ship: { x: -600, z: 12500, toward: { x: -200, z: 0 }, speed: 7 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: -575, y: 190, z: 11600, toward: { x: -200, z: 0 } } },
  // the raft is at one of these (metres from the goal), another each time; how near he must come to see it; where the helicopters begin
  // from; and Drover's own: the way he runs in (into the wind), his armour, how long he sits there. (Each of the six lies near an iceberg, with a clear lane of water
  // through all of them along `run`: they were searched for, tools/missionnorthtest.node.mjs looks at them again)
  rescue: {
    spots: [[-100, -2000], [500, -800], [-900, 0], [-400, 1100], [700, 2000], [100, 200]], sight: 1100, helis: { x: -10500, z: -2500, at: 16, n: 2 },
    run: [-0.5, -0.866], armour: { easy: 620, normal: 520, hard: 540 }, load: 34, clear: 6500,
  },
  calls: { win: 'a22Win' },
  phases: [
    {
      goal: 'Find the light', plan: 'Find Ember Two by the beacon, before their helicopters do',
      objective: { type: 'job' }, mood: 'mist',          // (quiet: the beacon is to be heard)
      start: { toast: 'Turn until the beeps come faster', say: 'a22Go' },
      tips: [{ at: 9, toast: 'The mist hides it until you are near' }, { at: 18, toast: 'Two helicopters want that light too', say: 'a22Two' }, { at: 60, toast: 'See where the helicopters are going' }],
      done: { toast: 'There: a raft, and green dye', say: 'w22Found' }, rest: 0,
    },
    {
      goal: 'Cover Drover One', plan: 'Cover Drover One: down on the water, alongside, and up again',
      objective: { type: 'job' },
      groups: [
        { n: 2, at: 14, job: true, kind: 'fighter', from: -95, run: 7600, toast: 'Two fighters, for Drover' },
        { n: 3, at: 62, job: true, kind: 'drone', from: 60, run: 6500, toast: 'Drones, low on the water' },
        { n: 2, at: 84, job: true, kind: 'heli', from: -70, run: 5200, toast: 'More helicopters: they will not stop' },
        { n: 2, at: 104, job: true, kind: 'fighter', from: 150, run: 7600, toast: 'Two more, from behind him' },
      ],
      start: { say: 'd22In', wait: 6.5 },
      tips: [{ at: 12.5, say: 'v22Name' }, { at: 23, say: 'a22Voice' }, { at: 25, toast: 'A lock or a hit draws them onto you' }],
      done: { toast: 'Drover One is off the water', say: 'd22Up' }, rest: 0,
    },
    {
      goal: 'See them out of it', plan: 'See them clear of the mist',
      objective: { type: 'job' },
      turn: ['dusk', 40],
      groups: [
        { n: 1, at: 2, kind: 'ace', bearing: 30, distance: 7500, height: 1500, hold: 7, toast: 'An ace who does not listen' },
        { n: 2, at: 8, job: true, kind: 'fighter', from: -40, run: 7000 },
      ],
      tips: [{ at: 7.5, say: 'e22Ace' }, { at: 15, say: 'w22Tea' }],
      done: { toast: 'They are clear' }, rest: 0,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 6000, least: 21 }, mood: 'home',
      to: { x: -600, y: 120, z: 12500, name: 'Morrow', ship: true },
      at: { x: -1500, y: 900, z: 3500, toward: { x: -600, z: 12500 } },
      tips: [{ at: 0.5, say: 'v22Courier' }, { at: 12, say: 'a22Think' }],
    },
  ],
};

export class SmallLight {
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.m = m; this.R = m.rescue; this.goal = goal; this.tell = tell; const R = this.R, L = combat.level?.id ?? 'normal';
    this.spot = was?.spot ?? Math.floor(Math.random() * R.spots.length); const q = R.spots[this.spot];
    this.raft = new THREE.Vector3(goal.x + q[0], 0.4, goal.z + q[1]); this._here(this.raft);
    this.found = !!was; this.tookFind = was?.tookFind ?? 0; this.t = 0; this.beep = 0; this.lamp = 0; this.over = 0; this.phase = -1;
    this.facts = { at: -1, done: 0, total: 0, complete: false, left: undefined, far: undefined, failed: undefined };
    this.hunters = new Hunters(combat); this.helis = []; this.there = new Set(); this.most = R.armour[L] ?? R.armour.normal; this.hpWas = was?.hp ?? 1; this.good = true; this.sure = 0;          // (the bar is how well the beacon is heard: full is good)
   
    this.at = { x: goal.x, y: 60, z: goal.z, name: 'Last seen' };
    this._a = new THREE.Vector3(); this._to = new THREE.Vector3();
    const h = m.ship; this.boat = new FlyingBoat(combat, { spot: this.raft, run: R.run, load: R.load, armour: this.most, away: { x: h.x - q[0], z: h.z - q[1] } }, what => {
      if (what === 'down') tell.say('d22Down', 7, 0.6, 8); else if (what === 'half') tell.say('d22Boot', 6, 0, 6); else if (what === 'load') { tell.say('d22Aboard', 7, 0, 7); if (this.mark3) this.mark3.empty = true; }
    });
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
    // (he hears whoever is really there: Ember One, or the helicopters)
    if (!this.heard && this.t > 12 && (d < 2900 || this.helis.some(e => e.alive && Math.hypot(wrap(e.pos.x - this.raft.x), wrap(e.pos.z - this.raft.z)) < 1500))) { this.heard = true; this.tell.say('w22Near', 5, 0, 7); }
    // seen: near, not too high, and somewhere in front of him; or right over it
    const dx = this.raft.x - P.pos.x, dz = this.raft.z - P.pos.z, on = (dx * P.fwd.x + dz * P.fwd.z) / Math.max(d, 1);
    // (and through the mist, which lies from 50 to 200 m over the water: seen from right above, or from under it, long before it is seen across it)
    if (!P.dead && P.pos.y < 1100 && ((d < R.sight && on > 0.55) || d < 420) && !((C.world?.cloudBetween?.(P.pos, this.raft) ?? 0) > 2)) { this.found = true; this.tookFind = this.t; this._flare(); }
    f.complete = this.found; this.at.name = 'Last seen'; this.at.x = this.goal.x; this.at.z = this.goal.z;
  }
  _helis(n, x, z) {
    const C = this.C, to = { x: this.raft.x, z: this.raft.z }; let up = 0; for (const e of this.helis) if (e.alive) up++;
    n = Math.min(n, 3 - up); if (n <= 0) return [];          // (four of them at once on Hard were more rockets in six seconds than anybody can turn away from)
    const list = C.spawnHelis ? C.spawnHelis({ n, x, z, goal: to, high: 70, hold: 9 }) : sendAt(C, n, 'drone', x, 300, z, to.x - x, to.z - z);
    return list ?? [];
  }
  // His flare: up, red, and two more of them.
  _flare() { const C = this.C; this._a.copy(this.raft); this._a.y = 30; this._to.set(4, 60, 4); C._flares?.(this._a, this._to, 2); this.lamp = 0; }

  // A flight of theirs, placed by the raft: `from` degrees right of the way Drover runs in, `run` metres off.
  send(g) {
    const a = g.from * Math.PI / 180, [ux, uz] = this.R.run, c = Math.cos(a), s = Math.sin(a), x = this.raft.x + (ux * c - uz * s) * g.run, z = this.raft.z + (uz * c + ux * s) * g.run;
    if (g.kind === 'heli') { const list = this._helis(g.n, x, z); this.helis.push(...list); return g.n; }          // (never asked for twice: fewer of them came, and that is how many there are)
    const list = sendAt(this.C, g.n, g.kind, x, g.kind === 'drone' ? 500 : 1500, z, this.raft.x - x, this.raft.z - z, 6, 300);
    if (this.drover) for (const e of list) this.hunters.add(e, this.drover);
    return list.length;
  }

  // Drover comes; or, taken up again later, he is just off the water.
  _call(up = false) { this.boat.call(up, this.hpWas); }
  get drover() { return this.boat.f; }
  get stage() { return this.boat.stage; }
  get s() { return this.boat.s; }
  get wet() { return this.boat.wet; }
  get sat() { return this.boat.sat; }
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
      if (run.phase === 2) { if (!this.drover) this._call(true); this.tell.expect?.('v22Courier'); this._calledOff(); }
    }
    if (!this.mark3 && (this.ask = (this.ask ?? 1) - dt) <= 0) { this.ask = 1; this.mark3 = this.tell.raft?.(this.raft) ?? null; }          // (begun without its briefing: the script may still be on its way)
    if (this.mark3) { this.mark3.place(this.raft, this.t); this.mark3.carry(this.drover); }
    // his lamp: a small white light, a flash every second and a half
    if (run.phase <= 1 && !(this.sat >= this.R.load) && (this.lamp -= dt) <= 0) { this.lamp = 1.5; if (this._flat(this.raft) < 5000) { this._a.copy(this.raft); this._a.y = 1.6; C._spawn?.('flash', this._a, 0, 0, 0, 0.32, 0.7, 1.3); } }
    if (run.phase <= 0) { this._seek(dt, run); return; }
    this.hunters.update(dt); this._harass(dt);
    const d = this.drover; this.sure = null; if (run.phase < 3) { this.at.name = 'Ember Two'; this.at.x = this.raft.x; this.at.z = this.raft.z; }
    if (d && !d.alive && run.phase < 3) { f.failed = 'drover'; return; }
    if (!d) { f.complete = true; return; }
    this.hpWas = d.alive ? d.hp / d.maxHp : this.hpWas;
    if (run.phase === 1) { f.left = this.boat.left(); f.complete = this.stage === 'up' || this.stage === 'gone'; }
    else if (run.phase === 2) { const off = Math.hypot(d.pos.x - this.raft.x, d.pos.z - this.raft.z); f.far = Math.max(0, this.R.clear - off); f.complete = this.stage === 'gone' && off > this.R.clear; }
  }
  // He is off the water, and Evensong talks some of them out of it: of those still after him no more than two stay. (Whoever has kept them down never notices; a slow
  // pilot had eight round him by then and lost him on Hard three times in five.)
  _calledOff() {
    let n = 0; const d = this.drover?.pos; if (!d || !this.helped) return;
    for (const h of this.hunters.list) if (h.e.alive && ++n > 2) goHome(h.e, h.e.pos.x - d.x || 1, h.e.pos.z - d.z);
    if (n > 2) this.tell.toast(n > 3 ? 'Some of them turn for home' : 'One of them turns for home', 'good');
  }
  // Drover is hit, and says so: twice while he is on his floats, once when he is off them
  shot() {
    const f = this.drover; if (this.helped && f?.alive && f.hp < f.maxHp / 3) f.hp += 14;          // (what is left of him takes half as much from each hit: he is nursed home, not finished off by the first stray one)
    if (this.stage === 'sat' && this.sat > this.R.load - 5) return;          // (they are about to go: that is the better thing to hear)
    const up = this.stage === 'up' || this.stage === 'gone', key = up ? 'd22Behind' : 'd22Fire', n = this.told ??= { d22Behind: 0, d22Fire: 0 };
    if (n[key] < (up ? 1 : 2) && this.tell.say(key, 5, 0.3, 7, 25)) n[key]++;
  }
  driven() {} kill(e, how) { if (how !== 'friend' && this.phase >= 1) this.helped = true; }          // (he has covered him: what makes it easier is for whoever tries)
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
  release() { this.boat.release(); this.mark3?.remove?.(); }
}
