// "Rush Hour", the sixty-first, and the first sight of the city: in under the Long One, and there it stands in the gold haze. The Charter's white patrol asks him nicely to leave, and guns light up on four roofs. Below the roofs nobody can see him: so Dispatch, who has
// run this town's traffic for twenty-nine years, talks him through downtown like a cab driver, turn by turn, and from below he takes the four roofs. Then eight of theirs, right over the avenues: "Not over the streets, hon." He leads them out over the bay, and there they
// fall. At the end the whole city leans on its horns.
// `RushHour` runs it. No page in it: it runs in Node. The arrows that hang in the air before each corner, and the two signs on the display: src/rush-show.js (job.cab, job.where).
import * as THREE from 'three';
import { Halcyon, at, line, me, foe, clamp, smooth } from './mission-halcyon.js';
import { topAt } from './areas/city-solid.js';
import { shore, ROOFS } from './areas/city-plan.js';

const O = at('The Rond');
// The way through town: the squares in their order, which way he goes out of each (-1 left, 1 right, 0 straight on), what Dispatch says before it
export const WAY = [
  { x: -1500, z: -1500, turn: 1, say: 't71Clock', name: 'Market Street' }, { x: 0, z: -1500, turn: -1, say: 't71Ferry', name: 'Third Avenue' }, { x: 0, z: -3000, turn: -1, say: 't71Landing', name: 'Cross Street' },
  { x: -1500, z: -3000, turn: 0, say: 't71Rond', name: 'round the needle' }, { x: -3000, z: -3000, turn: 1, say: 't71Penny', name: 'First Avenue' }, { x: -3000, z: -4500, turn: 1, say: 't71Garden', name: 'North Street' },
  { x: -1500, z: -4500, turn: 1, say: 't71Court', name: "Founders' Avenue" }, { x: -1500, z: -3000, turn: 0, name: 'round the needle' }, { x: -1500, z: -1500, turn: 0, name: 'the bay' }];
const FROM = { x: -1500, z: 200 }, OUT = { x: -1500, z: 1500 };
const B = (x, z, y) => ({ ...O(x, z), y }), M = p => { const q = O(p.x ?? p[0], p.z ?? p[1]); return [q.x, q.z]; };
export const RUSHHOUR = {
  id: 'rush-hour', name: 'Rush Hour', place: 'Downtown', sky: 'rushhour', hour: 'Morning, gold haze', kind: 'low run', act: 7, area: 'city',
  blurb: 'Dispatch talks you through downtown like a cab driver.',
  medal: { name: 'Rush Hour', text: 'Clear the four roofs and keep the streets clean.' },
  checkpoints: true, bar: false,
  brief: ['a71Brief1', 'v71Brief2', 't71Brief3'],
  expect: 'You fly down the avenues, below the roofs. Brake, then turn: the arrows show you where. The guns on the roofs only see you when you\'re above them. Shoot the jets down over the water, not over the streets.',
  suits: { by: 'turn', text: 'One that turns tight, with a good brake.' },
  lives: 4, par: 270, ranks: { S: 9000, A: 7600, B: 5600, easy: { S: 8000, A: 6600, B: 4800 }, hard: { S: 11000, A: 9400, B: 6800 } },
  hints: { down: 'Hold the brake before every corner. And stay below the roofs.' },
  goal: { island: 'The Rond', reach: 9000 },
  // (the Morrow lies out in the bay, and the act begins on her catapult. Slow: ten minutes from now she still has water before the Long One)
  ship: { ...O(-1720, 7750), toward: O(-1500, -3000), speed: 4 }, from: 'carrier', home: 'carrier',
  start: { at: { ...B(-1700, 6900, 150), toward: O(-1500, -3000) } },
  words: {}, calls: { win: 'a71Win' },
  phases: [
    { goal: 'Fly in under the bridge', plan: 'In under the Long One', objective: { type: 'job' }, start: { say: 'a71Bridge' }, rest: 0.1, mood: 'low' },
    { goal: 'Hit the four roof guns', plan: 'Down the avenues, four roofs from below', objective: { type: 'job' }, at: { ...B(-1500, 2200, 220), toward: O(-1500, -3000) }, start: { toast: 'Get down in the streets', say: 'a71Guns' }, rest: 0.6, mood: 'low' },
    { goal: 'Lead them over the bay', plan: 'Then take their jets out over the bay', objective: { type: 'job' }, at: { ...B(-1500, -900, 420), toward: O(-1500, 3000) }, start: { toast: 'Eight jets over the avenues' }, rest: 0.6, mood: 'fight' },
    { goal: 'Listen to that', plan: false, objective: { type: 'job' }, rest: 1.5, mood: 'low' },
  ],
  plan: () => ({ centre: M([-1200, -400]), span: 15500, aims: ['1.0', '1.1', '1.2'], lines: [
    [{ t: 0, ...me([M([-1700, 6900]), M([-1650, 3800]), M([-1500, 300])], 300), look: { at: M([-1500, 1000]), d: 1.1, yaw: -14, pitch: 22 } }],
    [{ t: 0, ...me([M([-1500, 300]), ...WAY.slice(0, 7).map(M), M([-1500, -600])], 160), look: { at: M([-1500, -3000]), d: 0.62, yaw: 16, pitch: 40 } }, ...ROOFS.map(([x, z], i) => ({ t: 0.12 + 0.14 * i, side: 'foe', ring: { at: M([x, z]), r: 170, name: i === 0 ? 'Roof guns' : '' } }))],
    [{ t: 0, ...foe('fighter', 4, 'Eight of theirs', M([-1500, -5200]), M([-1500, 1400]), 900), look: { at: M([-1300, 1400]), d: 0.95, yaw: -20, pitch: 30 } }, { t: 0.4, ...me([M([-1500, -900]), M([-1300, 2400])], 600) }, { t: 0.5, side: 'goal', ring: { at: M([-900, 1900]), r: 1500, name: 'Over the water' } }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = {}, SLOW = 175;
export class RushHour extends Halcyon {
  constructor(...a) {
    super(...a); this.hush.off = true; const w = this.was ?? {}; this.guns = []; this.leg = w.leg ?? 0; this.turns = w.turns ?? 0; this.low = w.low ?? 0; this.under = w.under ?? false; this.splash = w.splash ?? 0; this.fell = w.fell ?? 0; this.sent = 0; this.eight = []; this.highT = 0;
    // (for the picture and the display: the corner before him; over what he is)
    this.cab = { on: false, turn: 0, d: 0, brake: false, x: 0, z: 0, ax: 0, az: -1, bx: 0, bz: -1, k: 0, name: '' }; this.where = { on: false, water: false, k: 0 };
    if (globalThis.document?.body && !globalThis.process?.versions?.node) import('./rush-show.js').then(m => { if (!this.gone) this.show = m.hang?.(this); }).catch(e => console.warn('The arrows did not come:', e));
  }
  // the guns on the roofs: each on the corner of the house nearest to its place, at its edge toward the street
  _roofs() {
    if (this.guns.length) return; const hit = this.was?.roofs ?? [], list = [];
    ROOFS.forEach(([x, z, h], i) => { if (hit.includes(i)) return; let b = null, best = 1e9; for (let u = -70; u <= 70; u += 5) for (let v = -70; v <= 70; v += 5) { const y = topAt(x + u, z + v), d = Math.hypot(u, v) + (y > 260 ? 300 : 0); if (y > 50 && d < best && Math.abs(topAt(x + u + 4, z + v) - y) < 1 && Math.abs(topAt(x + u - 4, z + v) - y) < 1 && Math.abs(topAt(x + u, z + v + 4) - y) < 1 && Math.abs(topAt(x + u, z + v - 4) - y) < 1) { best = d; b = [x + u, z + v, y]; } }
      const p = b ?? [x, z, h]; list.push({ i, kind: i % 2 ? 'missile' : 'gun', ...O(p[0], p[1]), y: p[2], calm: true, even: true, k: { armour: this.pick({ easy: 45, normal: 60, hard: 80 }), score: 500 } }); });
    this.guns = this.stand(list); for (const g of this.guns) { g.e.roof = true; this.sleep(g); } this.hits = hit.length;
  }
  begin(n) {
    if (n === 0 && !this.wing) { this.wing = this.C.spawnFriends?.(1, { bearing: 62, distance: 180, hold: 14, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } this.after3(4.2, () => this.once('w71Wow', 5, 0, 3)); }
    if (n === 1) this._roofs();          // (nothing is marked while he first sees the city)
    if (n === 1) { this.tell.beep?.(620, 0.12, 0.2); this.after3(5.7, () => this.once('t71Down', 9, 0, 9)); this.after3(31, () => this.once('t71Speed', 7, 0, 5)); }
    if (n === 2) { for (const g of this.guns) if (!g.dead) this.sleep(g); this.after3(0.4, () => this._send()); this.after3(6.5, () => this.once('v71Eight', 9, 0, 8)); this.after3(11.5, () => this.once('t71Water', 9, 0, 9)); this.after3(17.5, () => this.once('w71Follow', 5, 0, 8)); }
    if (n === 3) { this.tell.boom?.(this.world(-1500, -900, 60, _v), 1, 'cityHorns'); this.after3(2.2, () => this.once('t71Horns', 8, 0, 9)); this.after3(9.5, () => this.once('b71Bye', 7, 0, 8)); }
  }
  // four at a time, from the north down over the avenues, high enough to be seen against the sky
  _send() {
    const w = this.sent++; if (w > 1) return; const p = O(w ? 600 : -1500, w ? -4200 : -4700), l = this.come(4, 'fighter', p.x, p.z, w ? 900 : 760, O(-1500, 1500), { hold: 4, gap: 120, tough: this.pick({ easy: 0.5, normal: 0.65, hard: 0.95 }) }); this.eight.push(...l);
  }
  // where he is in town: the corner before him. Whoever takes another way is met again at the nearest corner that lies ahead
  _drive(dt, m) {
    const P = this.C.player, c = this.cab, W = WAY[Math.min(this.leg, WAY.length - 1)], from = this.leg ? WAY[this.leg - 1] : FROM, dx = W.x - from.x, dz = W.z - from.z, l = Math.hypot(dx, dz) || 1, ax = dx / l, az = dz / l, d = (W.x - m.x) * ax + (W.z - m.z) * az, side = Math.abs((m.x - W.x) * az - (m.z - W.z) * ax);
    const next = WAY[this.leg + 1] ?? OUT, bl = Math.hypot(next.x - W.x, next.z - W.z) || 1, bx = (next.x - W.x) / bl, bz = (next.z - W.z) / bl;
    c.on = true; c.turn = W.turn; c.d = d; c.x = W.x; c.z = W.z; c.ax = ax; c.az = az; c.bx = bx; c.bz = bz; c.name = W.name; c.brake = W.turn !== 0 && d < 950 && d > -100 && P.speed > SLOW; c.k = smooth(1500, 1250, d);
    if (d < 1250 && d > 200 && side < 500 && W.say) this.once(W.say, 7, 0, 5); if (W.turn && d < 900 && P.speed > SLOW + 25 && !this.told) { this.told = true; this.tell.toast('Hold the brake, then turn', 'warn'); this.after3(3, () => this.once('t71Brake', 5, 0, 5)); }
    // (round it: he's out of the square on the far side, or well along the new street)
    const past = (m.x - W.x) * bx + (m.z - W.z) * bz, off = Math.abs((m.x - W.x) * bz - (m.z - W.z) * bx); if (past > 190 && off < 330) { if (W.turn && P.pos.y < 260) { this.turns++; this.tell.toast(['Nice turn', 'Clean', 'Right on the line', 'Like a local'][this.turns % 4], 'good'); } this.leg = Math.min(WAY.length - 1, this.leg + 1); this.lostT = 0; }
    else if (side > 420 || d < -520) { this.lostT = (this.lostT ?? 0) + dt; if (this.lostT > 2.5) { this.lostT = 0; this._again(m); } } else this.lostT = 0;
    if (this.leg === WAY.length - 1 && past > 700) this.leg = 0;
  }
  // (a wrong turn is no harm: the next corner is the one of the way that is nearest, before him, and leads to a roof that still stands)
  _again(m) {
    const f = this.C.player.fwd, hl = Math.hypot(f.x, f.z) || 1; let best = -1, bs = 1e9; for (let i = 0; i < WAY.length; i++) { const w = WAY[i], p = i ? WAY[i - 1] : FROM, dx = w.x - m.x, dz = w.z - m.z, d = Math.hypot(dx, dz), ahead = (dx * f.x + dz * f.z) / (d * hl + 1), lx = w.x - p.x, lz = w.z - p.z, ll = Math.hypot(lx, lz) || 1, side = Math.abs((m.x - w.x) * lz - (m.z - w.z) * lx) / ll, s = d * 0.5 + side * 2 + (ahead < 0.2 ? 1800 : 0); if (s < bs) { bs = s; best = i; } }
    if (best >= 0 && best !== this.leg) { this.leg = best; this.once('t71Lost', 6, 0, 6); }
  }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, m = this.map(P.pos, _q), wet = shore(m.x, m.z) > 0; this.cab.on = false; this.where.on = false; if (P.dead) return;
    if (n === 0) {
      const d = m.z - 3850; f.far = Math.max(0, d); if (!this.under && Math.abs(d) < 60 && P.pos.y < 78 && m.x > -4900 && m.x < 1500) { this.under = true; this.tell.toast('Under the bridge', 'good'); }
      if (m.z < 4700 && this.pt > 9.6) this.once('b71Hello', 5, 0, 9); f.complete = m.z < 2300 || this.pt > 60; return;
    }
    if (n === 1) {
      f.total = 4; const left = this.fallen(this.guns, g => { const k = 4 - this.guns.filter(q => !q.dead).length + 0; this.tell.toast('Roof cleared', 'good'); this.once(['', 't71Roof1', '', 't71Roof3'][k], 6, 0.6, k === 3 ? 8 : 3); void g; }); f.done = 4 - left;
      for (const g of this.guns) if (!g.dead) this.sleep(g, P.pos.y < g.y + 22);
      const over = P.pos.y > 300 && m.z < -500 && m.z > -5600 && m.x > -3900 && m.x < 1300; this.highT = over ? this.highT + dt : Math.max(0, this.highT - dt); if (over && this.highT > 3) { this.once('t71High', 7, 0, 6); if (!this.toldHigh) { this.toldHigh = true; this.tell.toast('Too high: below the roofs they can\'t see you', 'warn'); } }
      if (m.z < -550 && P.pos.y < 200) this.low += dt; this._drive(dt, m); f.complete = left === 0 && this.pt > 4; if (f.complete) this.once('t71Roofs', 8, 0.4, 7); return;
    }
    if (n === 2) {
      // (they stay low over the bay, with the city behind them: up in the blue it would be a fight like any other. And whoever is slow is not kept for ever: the last two give up)
      let up = 0; for (const e of this.eight) if (e.alive && !this.leaving.has(e)) { up++; if (e.pos.y > 1400) { e.pos.y += (1400 - e.pos.y) * 0.5 * dt; if (e.vel?.y > 0) e.vel.y *= 1 - 1.5 * dt; } }
      if (this.sent >= 2 && up > 0 && up <= 2 && (this.lateT = (this.lateT ?? 0) + dt) > this.pick({ easy: 45, normal: 60, hard: 90 })) for (const e of this.eight) if (e.alive && !this.leaving.has(e)) { this.home(e, 0.2, -1); this.tell.toast('The last of them turn back', 'good'); } f.total = 8; f.done = clamp(this.eight.length - up, 0, 8); const w = this.where; w.on = true; w.water = wet; w.k += ((wet ? 1 : 0) - w.k) * Math.min(1, dt * 4);
      if (this.sent === 1 && this.pt > 6 && (up <= 1 || this.pt > this.pick({ easy: 95, normal: 75, hard: 60 }))) { this._send(); this.once('a71Four', 7, 0.3, 7); this.tell.toast('Four more', 'warn'); }
      f.complete = this.sent >= 2 && up === 0 && this.pt > 5; return;
    }
    f.left = Math.max(0, 16 - this.pt); f.complete = this.pt > 16;
  }
  // where they come down
  kill(e, how) {
    super.kill(e, how); const i = this.eight.indexOf(e); if (i < 0 || e.counted) return; e.counted = true; if (how === 'friend') return;      // (what Ember Two does is not on his bill)
    const m = this.map(e.pos, {}), wet = shore(m.x, m.z) > -30;
    if (wet) { this.splash++; this.tell.toast('Splash', 'good'); if (this.splash === 1) this.once('t71Splash', 6, 0.5, 7); } else { this.fell++; this.tell.toast('That came down in the streets', 'bad'); this.once(this.fell === 1 ? 't71Land' : 't71Land2', 7, 0.3, 5); }
  }
  points(put, n) {
    const P = this.C.player, W = this.m.words; if (n <= 0) { const p = this.world(-1650, 3780, 0, _v); W.Bridge = 'UNDER'; put(p.x, 48, p.z, 'Bridge'); return; }
    if (n === 1) {
      // (the corner: before it at the square, close to it already down the new street, so that whoever steers at the mark goes round)
      const c = this.cab, t = c.turn && c.d < 420 ? 640 : 0, p = this.world(c.x + c.bx * t, c.z + c.bz * t, 0, _v); W.Corner = c.brake ? 'BRAKE' : c.turn > 0 ? 'RIGHT' : c.turn < 0 ? 'LEFT' : 'STRAIGHT'; put(p.x, 95, p.z, 'Corner'); W.Roof = 'ROOF';
      for (const g of this.guns) if (!g.dead && this.far(g.e.pos) < 1900) put(g.e.pos.x, g.e.pos.y, g.e.pos.z, 'Roof'); return;
    }
    if (n === 2 && !this.where.water) { const m = this.map(P.pos, _q), p = this.world(clamp(m.x, -3500, 3500), 1900, 0, _v); W.Water = 'OVER WATER'; put(p.x, 260, p.z, 'Water'); }
  }
  rows() { const roofs = 4 - this.guns.filter(g => !g.dead).length; return [['Roofs cleared', `${roofs} of 4`, roofs * 400], ...(this.turns ? [['Corners taken low', String(this.turns), this.turns * 150]] : []), ...(this.under ? [['Under the bridge', 'Yes', 300]] : []), ...(this.splash ? [['Down in the water', String(this.splash), this.splash * 250]] : []), ...(this.fell ? [['Down in the streets', String(this.fell), this.fell * -200]] : this.splash ? [['Clean streets', 'Yes', 600]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), roofs: [0, 1, 2, 3].filter(i => !this.guns.some(g => g.i === i && !g.dead)), leg: this.leg, turns: this.turns, low: this.low, under: this.under, splash: this.splash, fell: this.fell }; }
  tellTest() { const c = this.cab, m = this.map(this.C.player.pos, {}); return `leg ${this.leg} ${c.turn} ${Math.round(c.d)} m, at ${Math.round(m.x)} ${Math.round(m.z)}, roofs ${this.guns.filter(g => !g.dead).length} up, turns ${this.turns}, splash ${this.splash} fell ${this.fell}`; }
  release() { this.gone = true; this.show?.gone?.(); this.show = null; super.release(); this.guns.length = 0; }
}
void line; void _w;
