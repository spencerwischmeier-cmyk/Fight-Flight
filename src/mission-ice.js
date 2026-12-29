// "Under the Ice", the eighteenth mission: up the Long Sound at first light to the foot of the glacier. In a cave behind its front lies the Commodore's last boat,
// and nothing can be fired in there: but the front breaks off where it is hit, and what falls off a glacier shuts whatever is behind it. Three slabs stand over
// the mouth of the cave; with the third the ice comes down and the boat stays where it is. `Ice` runs it: the slabs are things on the surface that the fight can lock
// (sites with no picture of their own; what is seen of them is src/mission-north-look.js). No page in it: it runs in Node.
import * as THREE from 'three';
import { NorthJob, clamp, levelOf } from './mission-north.js';

export const ICE = {
  id: 'under-the-ice', name: 'Under the Ice', place: 'The Long Sound', area: 'north', sky: 'dawn', kind: 'strike', act: 2,
  // its own hour: an hour before the sun is over the glacier. The whole Sound lies in blue, there is one band of rose behind the ice, and the lamps in the cave are the only warm thing in it
  light: { dawn: { el: 1.6, az: 47, E0: 10, glint: 0.10, sat: 1.12, tint: [0.84, 0.98, 1.24], dust: 0.45, dustTo: [1.24, 0.86, 1.02], landAmb: 1.6, caps: [0.3, 0.9], ice: 0, veilK: 0.30, veilTint: [1.10, 0.90, 1.0], lamps: 0.9, cloud: { kind: 'sheet', family: 1, rags: 0.9, lift: 3000, dense: 0.42, fill: 0.2, billow: 0.5, clear: 0.58, whole: 0.90, cover: 0.65, thick: [0.06, 0.10] } } }, hour: 'Before sunrise',
  medal: { id: 'clear-under-the-ice', name: 'Under the Ice', text: 'Bring the front of the glacier down over the boat pen.' },
  blurb: 'Their last boat hides in a cave behind the ice front. Bring the ice down on it.',
  checkpoints: true,
  brief: ['a29Brief1', 'v29Brief2', 'a29Brief3'],
  expect: 'Up the fjord between the walls, then the ice front at its head. Three slabs of ice stand over the cave: hit them and they fall. Pull up over the glacier in time.',
  suits: { by: 'turn', text: 'One that turns well does best: there\'s little room at the head of the Sound.' },
  lives: 5, par: 260, ranks: { S: 11800, A: 8600, B: 5300, easy: { S: 10800, A: 9300, B: 7000 }, hard: { S: 13400, A: 8900, B: 4800 } },
  look: 'front',
  whys: { boat: 'The boat got out from under the ice' },
  hints: { boat: 'Don\'t wait for the guns. The slabs first: each takes three missiles.', down: 'Come at the ice along the water, fire, and climb early: the glacier goes up behind it.' },
  goal: { island: 'Hoarfell', reach: 2600 },
  ship: { x: -9000, z: 7500, toward: { x: -3635, z: 2997 }, speed: 6 }, from: 'carrier', home: 'carrier',
  start: { at: { x: -8300, y: 190, z: 6910, toward: { x: -4400, z: 3480 } } },
  // the three slabs (metres from the goal, on the edge of the water under the ice front), how much each takes; how long until the boat is out
  front: { slabs: [[1945, -1510], [2160, -1545], [2375, -1505]], pen: [2160, -1590], armour: 175, time: { easy: 260, normal: 230, hard: 200 } },
  calls: { win: 'a29Win' },
  phases: [
    {
      goal: 'Up the Long Sound', plan: 'Up the Long Sound to the foot of the glacier', mood: 'low',
      objective: { type: 'reach', within: 1700 },
      to: { x: 2160, y: 90, z: -1200, name: 'The ice front' },
      via: [{ x: -4400, z: 3480, name: 'The Sound', near: 700 }, { x: -2050, z: 2420, name: 'The Sound', near: 500 }, { x: -600, z: 1350, name: 'The Sound', near: 500 }, { x: 900, z: -200, name: 'The Sound', near: 500 }],
      groups: [
        { sites: [{ kind: 'gun', x: 1210, z: -1333, exact: true }, { kind: 'gun', x: 1843, z: -74, exact: true }, { kind: 'gun', x: 664, z: -964, exact: true }] },
        { n: 2, helis: { n: 2, high: 85, hold: 8, path: [32, 40, 48, 56, 48, 40] }, kind: 'heli', at: 5, toast: 'Helicopters over the water' },
        { n: 1, at: 14, kind: 'fighter', bearing: 170, distance: 6500, height: 900, hold: 9, toast: 'A fighter, behind you' },
      ],
      start: { toast: 'Follow the water to the ice', say: 'a29Go' },
      tips: [{ at: 12, say: 'v29Boat' }],
      done: { toast: 'The ice front: three slabs', say: 'a29Front' }, rest: 0,
    },
    {
      goal: 'Bring down the ice', plan: 'Hit the three slabs over the cave before the boat is out', mood: 'boss',
      objective: { type: 'job' },
      at: { x: -250, y: 260, z: 900, toward: { x: 900, z: -200 } },
      tips: [{ at: 6, toast: 'Fire at a slab, then climb over it' }, { at: 30, toast: 'The guns can wait: the ice first' }],
      done: { toast: 'The cave is shut', say: 'a29Shut' }, rest: 4,
    },
    {
      goal: 'Get out over the glacier', plan: 'Then out over the glacier, past whoever comes', mood: 'last',
      objective: { type: 'job' },
      at: { x: 1330, y: 1500, z: -3600, toward: { x: 1330, z: -6000 } },
      groups: [{ n: 2, at: 1, kind: 'fighter', bearing: -25, distance: 6500, height: 1900, hold: 7, toast: 'They saw the ice come down' }, { n: 2, at: 14, kind: 'ace', bearing: 40, distance: 7500, height: 2200, hold: 7, toast: 'Two aces, over the snow' }, { n: 2, at: 26, kind: 'drone', bearing: -140, distance: 6500, height: 1900, hold: 6, toast: 'Drones, up the glacier' }],
      start: { say: 'c29Boat' }, tips: [{ at: 9, say: 'v29Ask' }],
      done: { toast: 'Nobody left behind you' }, rest: 3,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 6000, least: 13 }, mood: 'home',
      to: { x: -9000, y: 120, z: 7500, name: 'Morrow', ship: true }, at: { x: -3500, y: 1500, z: -4500, toward: { x: -9000, z: 7500 } },
      tips: [{ at: 5, say: 'a29Home' }],
    },
  ],
};

export class Ice extends NorthJob {
  constructor(combat, m, goal, tell, was = null) {
    super(combat, m, goal, tell); this.F = m.front; this.level = levelOf(combat, this.F.time); this.time = this.F.time[this.level]; this.slabs = this.F.slabs.map(([x, z], i) => ({ i, at: this.place(x, z), e: null, down: 0 })); this.fell = 0; this.took = was?.took ?? 0; this.sent = was?.sent ?? 0;
    for (const s of this.slabs) s.at.y = 0;
  }
  // Each slab stands in the fight as something on the surface with no picture: the ice before him is the picture.
  _stand() {
    const list = this.C.spawnSites?.(this.slabs.map(s => ({ kind: 'fuel', x: s.at.x, z: s.at.z, calm: true }))) ?? [];
    list.forEach((e, i) => { e.kind = 'ice'; e.k = this._ice ??= { ...e.k, id: 'ice', name: 'Ice', many: 'slabs', tag: 'ICE', armour: this.F.armour, burn: 0, chain: 0, blast: 0, radius: 46, aim: 34, score: 0 }; e.hp = e.maxHp = Math.round(this.F.armour * (this.C.level?.armour ?? 1)); e.base = 0; e.pos.y = 34; this.slabs[i].e = e; });
    this.stood = true;
  }
  _fall(s) {
    s.down = 0.01; this.fell++; const C = this.C; this.near(s.at); const W = this.see(0)?.falls; if (W) W.calve(s.at.x, s.at.z, 0, 1, 206, 88); else { this._a.copy(s.at).setY(30); this.puff(this._a, 10, 0, 2, 12, 60, 3.2, 14, 52); } this.tell.boom?.(s.at, 1, 'glacierFall') ?? this.tell.boom?.(s.at, 1, 'iceFall'); this.tell.boom?.(s.at, 0.6);
    if (this.fell !== 2) this.show(this.fell === 1 ? 3.4 : 5, this._eye = s.at.clone().setY(52), s.at, this.fell === 1 ? -150 : -110, this.fell === 1 ? 38 : 50, this.fell === 1 ? 330 : 430);          // (the first and the last: by then he is climbing away over the glacier)
    if (this.fell === 1) this.tell.say('a29One', 6, 0.5, 6); else if (this.fell === 2) this.tell.say('v29Two', 6, 0.5, 6);
    if (this.fell < 3) this.tell.toast(this.fell === 1 ? 'One slab down: two more' : 'Two down: one more', 'good');
  }
  _falling(dt) {
    for (const s of this.slabs) {
      if (!(s.down > 0) || s.down >= 1) continue; const was = s.down; s.down = Math.min(1, s.down + dt / 3.4); this.near(s.at); if (this.view?.falls) continue;
      if (was < 0.55 && s.down >= 0.55) { this._a.copy(s.at).setY(2); for (let i = -3; i <= 3; i++) { this._a.set(s.at.x + i * 32, 3, s.at.z + 44); this.puff(this._a, 5, i * 3, 26 - 4 * Math.abs(i), 13, 18, 4, 22, 84); } }          // (it goes into the water)
      else if (Math.random() < dt * 16) { this._a.copy(s.at).setY(6 + 50 * (1 - s.down)); this._a.x += (Math.random() - 0.5) * 190; this._a.z += 34; this.puff(this._a, 1, 0, 6, 8, 8, 3, 14, 46); }
    }
    if (this.phase < 3) this.see(dt)?.lay(this.slabs, this.phase === 1 ? clamp(1 - (this.time - this.pt) / 45, 0, 1) : 0);          // (her bow comes out in the last of the time)
  }
  update(dt, run) {
    const f = this.facts, now = run.phase; this.t += dt; this.pt += dt;
    if (this.begin(run)) { if (now >= 2) for (const s of this.slabs) if (!s.down) s.down = 1; if (now === 1 && !this.stood) this._stand(); }
    if (now >= 0) this._falling(dt);
    if (now === 2) { if (this.letGo(75) && !this.saidHome && this.sent) { this.saidHome = true; this.tell.say('a29Home2', 5, 0.8, 8); } let up = 0; for (const e of this.C.enemies) if (e.alive && !e.ship && !e.site && e.mood !== 'home' && e.kind !== 'heli' && e.kind !== 'gun') up++; f.left = undefined; f.complete = this.pt > 32 && up === 0; }
    if (now === 1) {
      for (const s of this.slabs) if (s.e && !s.e.alive && !s.down) this._fall(s);
      const left = this.time - this.pt; f.total = 3; f.done = this.fell; f.left = Math.max(0, left); f.complete = this.fell >= 3; if (f.complete) this.took = this.pt; else if (left <= 0) f.failed = 'boat';
      if (left < 40 && !this.late && !f.complete) { this.late = true; this.tell.say('v29Late', 7, 0, 6); this.tell.toast('The boat is moving: forty seconds', 'bad'); }
    }
  }
  rows() { const q = this.phase > 1 && this.took ? Math.max(0, Math.round((this.time - this.took) * 15)) : 0; return [['The cave was shut', this.took ? `in ${Math.round(this.took)} s` : '-', this.took ? 1500 + q : this.fell * 400], ...this.gonehome()]; }
  // Up the Sound the mark is the next turn of the way, as on a low run; shot down in there, he begins again at the last one, over the water, pointing along it.
  _next() {
    const way = this.m.phases[0].via, P = this.C.player.pos, far = i => { const v = way[i] ?? this.m.phases[0].to; this.place(v.x, v.z, 0, this._b); return Math.hypot(this._b.x - P.x, this._b.z - P.z); };
    this.via ??= 0; while (this.via < way.length && (far(this.via) < way[this.via].near || far(this.via + 1) < far(this.via))) this.via++; return way[this.via] ?? this.m.phases[0].to;
  }
  again() {
    const way = this.m.phases[0].via, last = this.phase === 0 ? this.via - 1 : this.phase === 1 ? way.length - 1 : -1; if (last < 0) return false;
    const a = way[last], b = way[last + 1] ?? { x: 2160, z: -1200 }; this.place(a.x, a.z, 0, this._b); this.tell.setOff(this._b.x, 230, this._b.z, b.x - a.x, b.z - a.z); return true;
  }
  mark(marks, pool, phase) {
    if (phase <= 0) { const v = this._next(), was = pool[0].name; pool[0].x = this.goal.x + v.x; pool[0].y = 120; pool[0].z = this.goal.z + v.z; pool[0].name = v.name; const n = marks.length; marks[0] = pool[0]; marks.length = 1; return n !== 1 || was !== v.name; }
    return this.lay(marks, pool, phase, phase === 1 ? this.slabs.filter(s => !s.down).map(s => [s.at.x, 40, s.at.z, 'Ice']) : []);
  }
  keep() { return { took: this.took, sent: this.sent ?? 0 }; }
  release() { super.release(); this.C.targetLand = false; for (const s of this.slabs) if (s.e?.alive) { s.e.alive = false; s.e.wreck = false; } }
}
