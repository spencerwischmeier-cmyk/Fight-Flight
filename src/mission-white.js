// "White Water", the fifth extra: four skimmers (src/skimmer.js) out of the yard that built the Nightwharf, running for the Morrow five metres over the sea at
// 570 km/h, out of the setting sun. From high up there is nothing to lock; from low behind they roll charges off the stern; ahead of the bows their guns cannot
// reach. So it is fought at the height of the waves, and against the clock their own speed is: one; then two, from two sides; then the last, which
// comes for him and, when it has had enough, runs for the ship after all. `White` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { wrap } from './mission-logic.js';

const SUN = [-0.63, 0.777];          // the way the evening sun stands: they come out of it
const WAVES = [          // (metres from the ship, degrees from the sun, and its armour: its own, whatever a skimmer's is elsewhere)
  [{ run: 15500, side: 0, armour: 300 }],
  [{ run: 17000, side: -38, armour: 255 }, { run: 21500, side: 40, armour: 275 }],
  [{ run: 9800, side: 8, armour: 390, stays: true }],
];
const EASE = { easy: 0.9, normal: 1, hard: 0.85 }, KM = 60;          // (their armour by level: on Hard their guns do the rest); points for each kilometre from the ship at which one is stopped
export const WHITEWATER = {
  id: 'white-water', name: 'White Water', place: 'East of Gull Rocks', sky: 'dusk', kind: 'chase', extra: true,
  blurb: 'And four fast hulls that nobody counted.',
  checkpoints: true,
  brief: ['m15Brief1', 'm15Brief2', 'm15Brief3'],
  expect: 'Skimmers fly five metres over the sea. From high up nothing locks on to them: come down. Low behind one there are charges in the water, but ahead of it no gun can reach you. Each one that gets to the Morrow is a hit on her.',
  suits: { by: 'speed', text: 'A fast one does well: they do 570 km/h, and there is more than one.' },
  lives: 5, leaks: 3, ranks: { S: 10050, A: 8800, B: 6000, easy: { S: 8200, A: 7200, B: 4500 }, hard: { S: 12650, A: 11000, B: 7000 } },
  through: { one: 'A skimmer', many: 'skimmers', row: 'Hits on the Morrow', why: 'The Morrow was hit too often' },
  hints: { leak: 'Meet it half way and head on: missiles as you close, then the gun. The figure on its mark is how far off it is from you, not from her.', down: 'Come at them from ahead or from the side. Behind one, stay above 300 m until you are close.' },
  goal: { island: 'Gull Rocks', reach: 500, town: { x: 44000, z: 60000, name: 'Morrow' } },
  ship: { x: 0, z: 0, toward: { x: SUN[0] * 9000, z: SUN[1] * 9000 }, speed: 7 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: SUN[0] * 900, y: 190, z: SUN[1] * 900, toward: { x: SUN[0] * 9000, z: SUN[1] * 9000 } } },
  calls: { leak: 'm15Through', lastLeak: 'm15Through', win: 'm15Win' },
  phases: [
    {
      goal: 'Stop the first', plan: 'Stop the first skimmer before it reaches the Morrow', mood: 'dawn',
      objective: { type: 'job' },
      start: { toast: 'White water, out of the sun', say: 'm15Go' },
      tips: [{ at: 11, toast: 'Come down low, and it can be locked' }],
      done: { say: 'm15One' }, rest: 5,
    },
    {
      goal: 'Stop both', plan: 'Stop two at once, from two sides', mood: 'dawn',
      objective: { type: 'job' },
      groups: [{ n: 2, at: 24, kind: 'fighter', bearing: 40, distance: 7000, height: 1500, hold: 8, toast: 'Two fighters, to keep you off them' }],
      start: { toast: 'Two more: one left, one right', say: 'm15Two' },
      tips: [{ at: 13, toast: 'Behind one, stay above the spray' }],
      rest: 5,
    },
    {
      goal: 'Stop the last', plan: 'The last one: it comes for you', mood: 'boss',
      objective: { type: 'job' },
      at: { x: SUN[0] * 1500, y: 700, z: SUN[1] * 1500, toward: { x: SUN[0] * 9000, z: SUN[1] * 9000 } },
      start: { toast: 'This one is after you', say: 'm15Last' },
      done: { toast: 'All four are gone', say: 'm15Done', wait: 1.2, ttl: 12 }, rest: 5,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 5000, least: 13 }, mood: 'home',
      at: { x: SUN[0] * 8000, y: 900, z: SUN[1] * 8000, toward: { x: 0, z: 0 } },
      to: { x: 0, y: 120, z: 0, name: 'Morrow', ship: true },
      tips: [{ at: 6, say: 'm15Home' }],
    },
  ],
};

export class White {
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.goal = goal; this.tell = tell; this.facts = { at: -1, done: 0, total: 0, complete: false }; this.sure = null; this.phase = -1; this.list = []; this.sunk = was?.sunk ?? 0; this.short = was?.short ?? 0; this.turned = false; this.behind = 0; this.said = false; this._a = new THREE.Vector3(); this.t = 0;
  }
  // where the Morrow is, in the player's lap of the world
  _ship() { const S = this.tell.ship()?.pos, P = this.C.player.pos, x = S ? S.x : this.goal.x, z = S ? S.z : this.goal.z; this._a.set(P.x + wrap(x - P.x), 26, P.z + wrap(z - P.z)); return this._a; }
  _wave(n) {
    const C = this.C, S = this._ship().clone();
    for (const g of WAVES[n]) {
      const a = g.side * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), x = S.x + (SUN[0] * c - SUN[1] * s) * g.run, z = S.z + (SUN[1] * c + SUN[0] * s) * g.run, goal = { x: S.x, z: S.z };
      // (without that part of the fight a heavy comes in low in its place)
      const e = C.spawnSkimmer?.({ x, z, hold: g.stays ? 6 : 14, ...(g.stays ? {} : { goal }) }) ?? C.spawn(1, { kind: 'heavy', bearing: 0, distance: 9000, height: 400, goal })[0]; if (!e) continue;
      e.hp = e.maxHp = Math.round(g.armour * (EASE[C.level?.id] ?? 1)); this.list.push({ e, goal, stays: !!g.stays, down: false, out: false });
    }
  }
  update(dt, run) {
    const C = this.C, f = this.facts, P = C.player; this.t += dt; f.at = run.phase;
    if (this.phase !== run.phase) { this.phase = run.phase; f.complete = false; if (run.phase >= 0 && run.phase < 3) { this.list.length = 0; this._wave(run.phase); } }
    if (run.phase < 0 || run.phase > 2 || run.over) return;
    let left = 0, down = 0;
    for (const s of this.list) {
      if (s.down) { down++; continue; } if (s.out) continue;
      if (!s.e.alive) { s.out = true; this._hit(); this.tell.leaked(); if (run.over) return; continue; }          // (gone and nobody shot it down: it has got there)
      left++;
      // the last one has had enough of him: it goes for the ship, wherever it is
      if (s.stays && !this.turned && s.e.hp < s.e.maxHp * 0.5) { this.turned = true; const S = this._ship(); s.e.hasGoal = true; s.e.gx = S.x; s.e.gz = S.z; this.tell.toast('It runs for the Morrow: stop it', 'bad'); this.tell.say('m15Run', 7, 0.3, 7); }
      const x = P.pos.x - s.e.pos.x, z = P.pos.z - s.e.pos.z, d = Math.hypot(x, z); if (!this.said && d < 1900 && P.pos.y < 300 && (x * s.e.fwd.x + z * s.e.fwd.z) < -0.75 * d && (this.behind += dt) > 1.6) { this.said = true; this.tell.say('m15Astern', 7, 0, 5); }
    }
    f.total = this.list.length; f.done = down; f.complete = f.total > 0 && left === 0;
  }
  _hit() { const C = this.C, S = this._ship(); S.y = 22; C.groundBlast?.(S, 1.1, true); }
  kill(e) { const s = this.list.find(x => x.e === e && !x.out); if (s && !s.down) { s.down = true; this.sunk++; const S = this._ship(); this.short += Math.round(Math.min(12000, Math.hypot(e.pos.x - S.x, e.pos.z - S.z)) / 1000 * KM); } }
  driven() {} send() { return 0; } ships() { return 0; } down() {} has() { return false; }
  owns() { return false; }
  rows() { return this.sunk ? [['Stopped short of her', `${this.sunk} of 4`, this.short]] : []; }
  mark(marks, pool, phase) {
    let n = 0; const was = marks.length, S = this._ship(), put = (x, y, z, name) => { const k = pool[n]; k.x = x; k.y = y; k.z = z; k.name = name; marks[n++] = k; };
    if (phase < 3) for (const s of this.list) if (s.e.alive && !s.down) put(s.e.pos.x, 12, s.e.pos.z, 'Skimmer');
    const names = marks[n]?.name; put(S.x, 60, S.z, 'Morrow'); marks.length = n; return was !== n || names !== 'Morrow';
  }
  keep() { return { sunk: this.sunk, short: this.short }; }
  release() { this.list.length = 0; }
}
