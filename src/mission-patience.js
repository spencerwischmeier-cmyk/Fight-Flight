// "Old Patience", the twenty-ninth: the Charter's land-ship crosses the Saltglass toward the town at a walking pace, and nothing on the ground can stop her. She is taken apart
// from outside inward (src/landship.js): the cranes that hang her armour up again, the plates before her two engine houses, the engines, the furnace; against the only clock she
// has, which is her own: where the salt ends she has Fort Tamar's road under her guns. Every engine lost makes her slower, so whoever hurts her buys time.
// `Patience` runs it. No page in it: it runs in Node.
import { Sand, at, foe, pal, me } from './mission-sand.js';
import { behind } from './behind.js';
import { wrap } from './mission-logic.js';

const S = at('The Saltglass'), p2 = q => [q.x, q.z], FROM = S(10350, 7550), TO = S(7600, 5400);
export const OLDPATIENCE = {
  id: 'old-patience', name: 'Old Patience', place: 'The Saltglass', sky: 'dusk', kind: 'hunt', act: 3, area: 'desert',
  blurb: 'A fortress on tracks, as long as a street, walking to Fort Tamar.',
  medal: { name: 'Old Patience', text: 'Stop the land-ship before she is over the salt.' },
  checkpoints: true,
  brief: ['a39Brief1', 't39Brief2', 'v39Brief3'],
  expect: 'She has armour plates before both engine houses, and two cranes that hang them up again. So: cranes, then the plates, then the engines behind them, and the furnace last, from above. The clock is how long she takes to the edge of the salt. Losing an engine slows her.',
  suits: { by: 'missiles', text: 'One that carries many missiles, or heavy ones: she takes a great deal of it.' },
  lives: 4, par: 330, ranks: { S: 14200, A: 12400, B: 9600, easy: { S: 11400, A: 10000, B: 7800 }, hard: { S: 17600, A: 14800, B: 10500 } },
  whys: { town: 'Old Patience is over the salt: the town is under her guns' },
  hints: { town: 'The cranes first: while one stands, every plate comes back. And both plates of the same engine house, not one of each.', down: 'Low along her side the fewest guns can reach you. Go away from her bow, never across it.' },
  goal: { island: 'The Saltglass', reach: 4000 },
  start: { at: { ...S(4300, 9800), y: 900, toward: FROM } },
  walk: { from: FROM, to: TO, speed: { easy: 5.8, normal: 6.5, hard: 7.4 } },
  calls: { win: 'a39Win' },
  phases: [
    {
      goal: 'Break her cranes', plan: 'Break the two cranes that hang up her armour', mood: 'boss',
      objective: { type: 'job' },
      groups: [{ n: 2, at: 30, kind: 'fighter', bearing: 80, distance: 7000, height: 1800, hold: 9, toast: 'Two fighters, for company' }],
      start: { toast: 'There she is. The cranes first', say: 'a39Go' },
      tips: [{ at: 8, say: 't39Kitchen' }, { at: 18, say: 'q39Hour' }],
      done: { toast: 'Both cranes are down: what falls now stays down', say: 'v39Cranes' }, rest: 0,
    },
    {
      goal: 'Tear off the plates, stop the engines', plan: 'Tear off her plates, and stop both engines behind them', mood: 'boss',
      objective: { type: 'job' }, at: { ...S(5200, 8900), y: 900, toward: FROM },
      groups: [{ n: 3, at: 25, kind: 'drone', bearing: 0, distance: 6500, height: 1000, hold: 8, toast: 'Drones, off her deck' }, { n: 2, at: 70, kind: 'fighter', bearing: -80, distance: 7000, height: 1800, hold: 9 }],
      start: { toast: 'Two plates before each engine house' },
      tips: [{ at: 6, toast: 'Both plates of one house, then the engine in it' }],
      done: { toast: 'She has no engines. The furnace is open', say: 'a39Open' }, rest: 0,
    },
    {
      goal: 'Put out the furnace', plan: 'Put a missile into her furnace', mood: 'boss',
      objective: { type: 'job' }, at: { ...S(5600, 8300), y: 1100, toward: FROM },
      start: { toast: 'Between the chimneys, from above' },
      done: { toast: 'The salt is breaking under her' }, rest: 0,
    },
    {
      goal: 'Get clear of her', plan: false, mood: null,
      objective: { type: 'job' },
      start: { say: 't39Salt' },
    },
  ],
  plan: () => ({ centre: [-2200, -300], span: 14500, aims: ['Two cranes', 'Plates and engines', 'The furnace'], lines: [
    [{ t: 0, ...foe('warship', 1, 'Old Patience', p2(FROM), p2(TO), 0), draws: 8, look: { at: p2(FROM), d: 1, yaw: -30, pitch: 26 } }, { t: 0.55, side: 'goal', ring: { at: p2(TO), r: 500, name: 'Where the salt ends' }, look: { at: p2(TO), d: 1.4, yaw: 10 } }],
    [{ t: 0.05, note: 'Two cranes', at: [p2(FROM)[0] + 250, p2(FROM)[1] - 250], h: 700, look: { at: p2(FROM), d: 0.8, yaw: 50 } }, { t: 0.4, note: 'Plates and engines', at: [p2(FROM)[0] - 250, p2(FROM)[1] + 300], h: 1100 }, { t: 0.7, note: 'The furnace', at: p2(FROM), h: 1600 }],
    [{ t: 0.1, ...me([p2(S(4300, 9800)), p2(S(7600, 8500)), p2(FROM)], 700), look: { at: p2(S(7600, 8500)), d: 1.4, yaw: 60 } }],
  ] }),
};
void pal;

export class Patience extends Sand {
  constructor(...a) { super(...a); const was = this.was; this.L = null; this.to = { x: this.m.walk.to.x, z: this.m.walk.to.z }; this.parts = was?.parts ?? 0; this.pay = was?.pay ?? 0; this._send(); }
  // (she comes with the act's other pictures, src/act3-show.js: here since the briefing, or else as soon as it is)
  _send() {
    const S = behind('act3'), C = this.C, W = this.m.walk, was = this.was; if (!S) return; const L = this.L = S.landship(C); L.take(); const from = was?.at ? this.here(was.at[0], was.at[1]) : this.here(W.from.x, W.from.z), to = this.here(W.to.x, W.to.z);
    L.send({ x: from.x, z: from.z, heading: Math.atan2(-(to.x - from.x), -(to.z - from.z)) * 180 / Math.PI, route: [{ x: to.x, z: to.z }], speed: this.pick(W.speed), gone: was?.gone ?? [] }); this.spoken = L.mended; this.stood = L.slots.map(e => e.alive); this.cranes = L.slots.map((e, i) => i).filter(i => L.slots[i].fort.kind === 'crane');
  }
  _left() { const p = this.L.pos; return Math.hypot(wrap(p.x - this.goal.x - this.to.x), wrap(p.z - this.goal.z - this.to.z)); }
  step(dt, n) {
    if (!this.L) { this._send(); if (!this.L) return; } const f = this.facts, L = this.L;
    // what he has shot away, as it goes
    for (let i = 0; i < L.slots.length; i++) { const e = L.slots[i], up = e.alive || L.slots[i].fort.kind === 'engine' && !L.lostE.has(i) && L.up || L.slots[i].fort.kind === 'core' && L.phase !== 'falling' && L.phase !== 'none'; if (this.stood[i] && !up && L.busy) { if (L.phase !== 'falling' || L.slots[i].fort.kind === 'core') { this.parts++; this.pay += e.k.score; } if (L.phase !== 'falling') this._gone(L.slots[i].fort.kind); } this.stood[i] = up; }
    if (L.mended !== this.spoken) { this.spoken = L.mended; if (!this.once('t39Again', 6, 0.4, 6)) this.once('a39Cranes', 5, 0.4, 6); }
    const left = this._left(), pace = Math.max(1.5, L.speed); if (n < 3 && L.up) { f.left = left / pace; if (left < 90) { f.failed = 'town'; return; } if (left < 900) this.once('v39Near', 7, 0, 7); }
    if (n === 0) { f.total = 2; f.done = 0; for (const i of this.cranes) if (!L.slots[i].alive) f.done++; f.complete = this.pt > 0.5 && f.done === 2; }
    else if (n === 1) { f.total = 2; f.done = L.lostE.size; f.complete = f.done === 2 || !L.up; }
    else if (n === 2) { f.total = 0; f.complete = L.phase === 'falling' || !L.busy; }
    else { f.left = undefined; f.complete = this.pt > 15 || !L.busy; }
  }
  _gone(kind) { if (kind === 'plate') this.once('w39Plate', 4, 0.3, 5); else if (kind === 'engine') { if (this.L.lostE.size === 1) this.once('v39Slow', 6, 0.8, 7); else this.once('q39Engines', 5, 6, 9); } else if (kind === 'radar') this.once('v39Bridge', 5, 0.6, 7); else if (kind === 'crane') this.once('t39Crane', 5, 0.5, 6); }
  points(put, n) {
    const L = this.L; if (!L?.busy) return; const near = L.pos.distanceTo(this.C.player.pos) < 1800; if (!near) { put(L.pos.x, L.pos.y + 40, L.pos.z, 'Old Patience'); }
    else if (n === 0) { for (const i of this.cranes) if (L.slots[i].alive) put(L.slots[i].pos.x, L.slots[i].pos.y + 14, L.slots[i].pos.z, 'Crane'); }
    if (n < 3) { const q = this.here(this.to.x, this.to.z); put(q.x, this.land(q.x, q.z) + 20, q.z, 'The edge of the salt'); }
  }
  rows() { return [['Parts shot away', String(this.parts), this.pay], ...(this.L?.mended === 0 && this.phase > 0 ? [['No plate came back', 'Yes', 700]] : [])]; }
  keep() { const L = this.L; if (!L) return this.was; return { ...super.keep(), at: [L.pos.x - this.goal.x, L.pos.z - this.goal.z], gone: L.lost, parts: this.parts, pay: this.pay }; }
  after(dt) { void dt; }
  release() { this.L?.off(); }
}
