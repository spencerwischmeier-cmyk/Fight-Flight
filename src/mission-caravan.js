// "Caravan", the twenty-sixth: five of Tamar's lorries go over the Long Dunes for water and spare parts, in the last of the light, with nothing round them for forty kilometres.
// What comes for them comes from behind the ridges: first there is only a thread of dust standing up behind a dune, and whoever sees it has ten seconds. Gun lorries that
// run alongside, helicopters low over the crests, fighters out of the sun. Tamarisk Lead drives the first lorry, because her aircraft is in the second, in pieces.
// `Caravan` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { Sand, at, foe, me, clamp, rnd } from './mission-sand.js';
import { Rides, Road } from './rides.js';

const D = at('The Long Dunes'), p2 = q => [q.x, q.z], WAY = [[9000, -12400], [11500, -10600], [14000, -9700], [17600, -7000]].map(q => p2(D(...q)));
export const CARAVAN = {
  id: 'caravan', name: 'Caravan', place: 'The Long Dunes', sky: 'dusk', kind: 'escort', act: 3, area: 'desert',
  blurb: 'Five lorries, forty miles of sand, and something behind every ridge.',
  medal: { name: 'Caravan', text: 'Bring Tamar\'s lorries across the Long Dunes.' },
  checkpoints: true,
  brief: ['a36Brief1', 't36Brief2', 'v36Brief3'],
  expect: 'They come from behind the dunes. First you see only dust, standing up over a ridge: go there at once. Gun lorries run beside the caravan and shoot into it, helicopters come low. Losing all five lorries loses it.',
  suits: { by: 'speed', text: 'A fast one does well: it comes first from one side and then from the other.' },
  lives: 4, ranks: { S: 19700, A: 16500, B: 11000, easy: { S: 16300, A: 13500, B: 9500 }, hard: { S: 24000, A: 16000, B: 8000 } },
  whys: { caravan: 'The whole caravan was lost' },
  hints: { caravan: 'Look for dust over a ridge and be there before they are over it. Whoever is nearest the lorries first.', down: 'The gun lorries shoot at you as well: come at them from the side, and low.' },
  goal: { island: 'The Long Dunes', reach: 4000 },
  start: { at: { ...D(6908, -13907), y: 340, toward: D(9620, -12420) } },          // (low behind them and a little to the left: the five, their lamps and their dust lie before him in the last light)
  caravan: { speed: 31, hp: { easy: 190, normal: 150, hard: 120 }, bite: { easy: 3, normal: 4, hard: 5 } },
  calls: { win: 'a36Win' },
  phases: [
    {
      goal: 'Cover the lorries', plan: 'Cover the lorries as far as the high dunes', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Five lorries, under way', say: 'a36Go' },
      tips: [{ at: 9, say: 't36Drive' }, { at: 16, toast: 'Watch the ridges: dust comes first' }],
      rest: 0,
    },
    {
      goal: 'Cover the lorries', plan: 'Cover them through the high dunes', mood: 'boss',
      objective: { type: 'job' }, at: { ...D(10500, -12500), y: 900, toward: D(13500, -9900) },
      start: { toast: 'The high dunes: watch both sides', say: 'v36Both' },
      rest: 0,
    },
    {
      goal: 'The last stretch', plan: 'Cover the last stretch to the wells', mood: 'boss',
      objective: { type: 'job' }, at: { ...D(13800, -11500), y: 1000, toward: D(16000, -8200) },
      start: { toast: 'The last stretch', say: 'q36Last' },
      done: { toast: 'They are across' },
    },
  ],
  plan: () => ({ centre: [-200, -400], span: 19000, aims: ['Five lorries', 'From behind the ridges|Helicopters', 'The wells at Sefa'], lines: [
    [{ t: 0, side: 'friend', units: { shape: 'cargo', n: 5, name: 'Five lorries', at: WAY[0], to: WAY[1], h: 0 }, look: { at: WAY[1], d: 1.5, yaw: -25, pitch: 34 } }, { t: 0.3, side: 'friend', path: WAY.slice(0, 3), h: 60, draws: 7 }, { t: 0.6, side: 'goal', ring: { at: WAY[3], r: 700, name: 'The wells at Sefa' }, look: { at: WAY[2], d: 1.5, yaw: -10, pitch: 34 } }],
    [{ t: 0.1, note: 'The Long Dunes', at: [0, -1500], h: 900, look: { at: [0, 0], d: 1.7, yaw: 30 } }],
    [{ t: 0.05, ...foe('cargo', 2, 'From behind the ridges', [-1500, 4200], [-900, 700], 0), look: { at: [-700, 800], d: 1.5, yaw: 60 } }, { t: 0.35, ...foe('heli', 2, 'Helicopters', [3600, -4300], [1500, -900], 250) }, { t: 0.6, ...me([p2(D(7000, -13700)), [-2000, -1500], [900, -200]], 900) }],
  ] }),
};

// What comes, and when (seconds into its part): from so many degrees round from the way the lorries go, so far off
const PLAN = [
  [{ t: 12, what: 'cars', n: 2, side: 80, run: 2600 }, { t: 48, what: 'helis', n: 2, side: -75, run: 4200 }, { t: 82, what: 'cars', n: 3, side: -95, run: 2600 }],
  [{ t: 3, what: 'fighter', n: 2, side: 150, run: 7000 }, { t: 14, what: 'cars', n: 2, side: 100, run: 2600 }, { t: 45, what: 'helis', n: 2, side: 60, run: 4200 }, { t: 70, what: 'cars', n: 3, side: -80, run: 2500 }, { t: 84, what: 'drone', n: 3, side: 20, run: 6000 }],
  [{ t: 4, what: 'fighter', n: 2, side: -30, run: 7500 }, { t: 16, what: 'helis', n: 2, side: 95, run: 4000 }, { t: 40, what: 'cars', n: 3, side: 70, run: 2600 }, { t: 48, what: 'cars', n: 2, side: -110, run: 2600 }, { t: 62, what: 'ace', n: 1, side: 160, run: 7500 }],
], PARTS = [0.3, 0.66, 1], AWAY = 9, _v = new THREE.Vector3(), _w = new THREE.Vector3();          // (PARTS: the share of the road at which each part is over; AWAY: how long the dust stands before what makes it is over the ridge, s)
const NAMES = ['Tamarisk Lead', 'The aircraft', 'The water', 'The spare parts', 'The kitchen'];
export class Caravan extends Sand {
  constructor(...a) {
    super(...a); const B = this.B = this.m.caravan; this.road = new Road(WAY); this.rides = new Rides(this); this.rides.big = 1.35; this.rides.cloud = 1.75;          // (they are what he has to find in all that sand)
    const L = this.was?.ours ?? NAMES.map((_, i) => [i, 1]), s0 = this.was?.s ?? 420, hp = this.pick(B.hp);
    this.ours = this.rides.ours(L.map(([i]) => ({ name: NAMES[i], road: this.road, s: s0 - i * 70, side: (i % 2 ? 1 : -1) * 5, speed: B.speed, kind: i === 2 ? 'tanker' : 'lorry' })), hp); this.ours.forEach((r, j) => { r.n = L[j][0]; r.e.hp = hp * Math.max(L[j][1], 0.55); r.dust = 1.2; }); this.gone = 0; this.cars = []; this.signs = []; this.helis = []; this.stopped = this.was?.stopped ?? 0; this.early = this.was?.early ?? 0;
  }
  // (those that still drive: one list, filled anew when one is lost)
  get left() { if (!this._l || this._ln !== this.gone) { this._ln = this.gone; (this._l ??= []).length = 0; for (const r of this.ours) if (!r.dead) this._l.push(r); } return this._l; }
  // the middle of the caravan, and which way it goes
  _mid() { const L = this.left; let s = 0; for (const r of L) s += r.s; s = L.length ? s / L.length : 0; const p = this.road.at(s, this._r ??= {}); this.mids = s; this.mh = p.h; return this.here(p.x, p.z, 0, _v); }
  begin(n) {
    this.todo = PLAN[n].map(x => ({ ...x })); if (!this.m.again) return;          // (flown again: from the other side, and what came in lorries comes on rotors first)
    const T = this.todo.filter(x => x.what === 'cars' || x.what === 'helis'), was = T.map(x => [x.what, x.n, x.run]); for (const x of this.todo) x.side = -x.side; T.forEach((x, i) => { [x.what, x.n, x.run] = was[(i + this.m.again) % T.length]; });
  }
  _sign(x) { const M = this._mid(), a = this.mh - x.side * Math.PI / 180, lead = this.B.speed * AWAY; const w = { ...x, t: AWAY, x: M.x - Math.sin(a) * x.run - Math.sin(this.mh) * lead - this.C.player.pos.x, z: M.z - Math.cos(a) * x.run - Math.cos(this.mh) * lead - this.C.player.pos.z }; const P = this.C.player.pos; w.gx = P.x + w.x - this.goal.x; w.gz = P.z + w.z - this.goal.z; this.signs.push(w); this.tell.toast(x.what === 'helis' ? 'Dust over a ridge: helicopters' : 'Dust behind a ridge', 'bad'); this.tell.beep?.(520, 0.12, 0.08); if (!this.once('t36Dust', 6, 0, 5)) this.once(x.side > 0 ? 'w36Right' : 'v36Left', 5, 0, 5); }
  _come(w) {
    if (w.what === 'cars') { const list = this.rides.theirs(Array.from({ length: w.n }, (_, i) => ({ kind: 'guncar', x: w.gx + i * 26, z: w.gz + i * 34, h: 0, speed: 44 })), { guncar: { armour: 60, gunRange: 1300, flakRange: 0, gunEvery: 0.2 } }); list.forEach((r, i) => { r.drive = (q, dt) => this._hunt(q, dt); r.lane = 70 + 34 * i; r.hand = w.side > 0 ? 1 : -1; r.dust = 1.3; r.back = -60 - 90 * i; this.cars.push(r); }); }
    else { const p = this.here(w.gx, w.gz, 0, _w), L = this.left, to = (this.bogged?.stuck > 0 && !this.bogged.dead ? this.bogged : L[(Math.random() * L.length) | 0])?.e; const list = this.C.spawnHelis?.({ n: w.n, x: p.x, z: p.z, around: to, hold: 5, high: 48 }) ?? []; for (const e of list) this.helis.push({ e, bite: 2 }); }
  }
  // A gun lorry: over the sand to its place beside the caravan, and along with it, firing into it
  _hunt(r, dt) {
    const L = this.left; if (!L.length) { r.speed = 0; return; } let to = L[0], bd = 1e9; for (const q of L) { const d = Math.hypot(q.x - r.x, q.z - r.z) + Math.abs(q.n - (r.n0 ??= (Math.random() * 5) | 0)) * 40; if (d < bd) { bd = d; to = q; } }
    const c = Math.cos(to.h), s = Math.sin(to.h), wx = to.x + c * r.lane * r.hand - s * r.back, wz = to.z - s * r.lane * r.hand - c * r.back, dx = wx - r.x, dz = wz - r.z, d = Math.hypot(dx, dz) || 1, near = d < 60; r.speed = near ? this.B.speed * 1.02 : d < 260 ? 40 : 47; const h = near ? to.h : Math.atan2(-dx, -dz); r.h += clamp(Math.atan2(Math.sin(h - r.h), Math.cos(h - r.h)), -1.6 * dt, 1.6 * dt);
    r.x += -Math.sin(r.h) * r.now * dt; r.z += -Math.cos(r.h) * r.now * dt; const far = Math.hypot(to.x - r.x, to.z - r.z); if (far > 420) return;
    to.e.hp -= this.pick(this.B.bite) * dt * (this.C.player.dead ? 0.3 : 1); if (to.e.hp < to.e.maxHp * 0.5) this.once('t36Hit', 7, 0, 5); if ((r.gun = (r.gun ?? 0) - dt) <= 0) { r.gun = Math.random() < 0.12 ? 0.9 : 0.11; _v.copy(r.e.pos).setY(r.e.base + 5); this.shoot(_v, to.e, 0.02, 9); if (Math.random() < 0.3) { _w.copy(to.e.pos); _w.x += rnd(7); _w.z += rnd(7); this.C._spawn?.('dust', _w, 0, 9, 0, 0.7, 1.4, 6); } }
  }
  step(dt, n) {
    const f = this.facts, C = this.C;
    for (let i = this.todo.length - 1; i >= 0; i--) if (this.pt > this.todo[i].t) { const x = this.todo.splice(i, 1)[0]; if (x.what === 'cars' || x.what === 'helis') this._sign(x); else { const M = this._mid(), a = this.mh - x.side * Math.PI / 180, g = { x: M.x - this.goal.x, z: M.z - this.goal.z }, L = this.left; this.come(x.n, x.what, g.x - Math.sin(a) * x.run, g.z - Math.cos(a) * x.run, x.what === 'drone' ? 500 : 1300, g, { hold: 6, prey: L[(Math.random() * L.length) | 0]?.e }); this.tell.toast(x.what === 'ace' ? 'An ace, out of the sun' : x.what === 'drone' ? 'Drones, low, for the lorries' : 'Two fighters, for the lorries', 'bad'); if (x.what === 'ace') this.once('v36Ace', 6, 1, 7); } }
    for (let i = this.signs.length - 1; i >= 0; i--) { const w = this.signs[i]; if ((this.dustT = (this.dustT ?? 0) - dt) <= 0) { this.dustT = 0.13; this.here(w.gx + rnd(60), w.gz + rnd(60), 0, _w); _w.y = this.land(_w.x, _w.z) + 12; C._spawn?.('dust', _w, 2, 11, 1, 4.8, 9, 44); } if ((w.t -= dt) <= 0) { this.signs.splice(i, 1); this._come(w); } }
    // the helicopters' rockets, at whichever lorry they are over
    for (const h of this.helis) if (h.e.alive && (h.bite -= dt) <= 0) { h.bite = 1.5; let to = null, bd = 1000; for (const r of this.left) { const d = r.e.pos.distanceTo(h.e.pos); if (d < bd) { bd = d; to = r; } } if (to) { to.e.hp -= this.pick(this.B.bite) * 2.4; this.shoot(h.e.pos, to.e, 0, 12); _w.copy(to.e.pos); _w.x += rnd(16); _w.z += rnd(16); C.groundBlast?.(_w, 0.35); } }
    this.rides.update(dt, this.lost ??= r => { if (r.ours) { this.gone++; const k = this.left.length; this.tell.toast(`${r.name === 'The aircraft' ? 'Her aircraft' : r.name === 'Tamarisk Lead' ? 'The first lorry' : 'A lorry'} is lost: ${k} left`, 'bad'); this.tell.say(r.n === 0 ? 't36Walk' : r.n === 1 ? 't36Plane' : k > 1 ? 'a36Lost' : 'a36OneLeft', 7, 0.3, 7); } else if (!r.told) { r.told = true; this.stopped++; const d = Math.min(...this.left.map(q => q.e.pos.distanceTo(r.e.pos)), 1e9); if (d > 900) this.early++; if (this.stopped === 3) this.once('q36Cars', 5, 0.8, 7); } });
    const L = this.left; this._mid(); f.done = L.length; f.total = this.ours.length ? 5 : 0; if (!L.length) { f.failed = 'caravan'; return; }
    f.complete = this.mids >= this.road.length * PARTS[n] - 60 && !this.signs.length; if (n === 2 && this.mids > this.road.length - 700) { for (const r of this.ours) r.stop = this.road.length - 40 - r.n * 45; f.complete = this.mids > this.road.length - 420; }
    // the last of them sticks in the sand: the others drive on, and for a quarter of a minute he has two places to be in
    if (n === 1 && this.pt > 38 && !this.bogged && L.length > 1) { this.bogged = L.at(-1); this.rides.bog(this.bogged, 17); this.tell.toast(`${this.bogged.name === 'The kitchen' ? 'The kitchen is' : 'The last one is'} stuck: stay with it`, 'bad'); this.tell.beep?.(420, 0.2, 0.1); this.once('t36Stuck', 7, 0.3, 6); }
    if (this.bogged && !this.bogged.dead && this.bogged.stuck <= 0 && L[0]) { const want = L[0].s - (this.bogged.n - L[0].n) * 70, behindBy = want - this.bogged.s; this.bogged.speed = behindBy > 30 ? this.B.speed * 1.4 : this.B.speed; if (!this.freed) { this.freed = true; this.tell.toast('Out of the sand, and after them', 'good'); } }
    if (n === 1 && this.pt > 30) this.once('t36Kettle', 4, 0, 6); if (n === 2 && this.mids > this.road.length - 2200) this.once('t36Smell', 6, 0, 7);
  }
  glow(S, cam, now) { this.rides.glow(S, cam, now); }
  points(put) { for (const w of this.signs) { this.here(w.gx, w.gz, 0, _w); put(_w.x, this.land(_w.x, _w.z) + 40, _w.z, 'Dust'); } const L = this.left[0]; if (L) put(L.e.pos.x, L.e.base + 14, L.e.pos.z, 'The lorries'); }
  rows() { const L = this.left; return [['Lorries across', `${L.length} of 5`, L.length * 1000], ['Gun lorries stopped', String(this.stopped), this.stopped * 300], ...(this.early ? [['Behind their ridge still', String(this.early), this.early * 150]] : [])]; }
  keep() { const L = this.left, lead = L[0]; return { ...super.keep(), ours: L.map(r => [r.n, clamp(r.e.hp / r.e.maxHp, 0, 1)]), s: lead ? lead.s + lead.n * 70 : 0, stopped: this.stopped, early: this.early }; }
  release() { super.release(); this.rides.release(); }
}
