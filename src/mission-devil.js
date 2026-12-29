// "Dust Devil", the twenty-third: a column of theirs drives for Fort Tamar inside the wall of a sandstorm, where nothing can be locked and nobody sees further than a
// thousand metres. Evensong hears the drivers talking and says where; he goes in, finds lamps, fires, and has to come out again, because an engine cannot breathe that air for long.
// In, a glimpse, out, a breath, in again: that is the mission. The storm travels with the column (`inside`, `clear`); how it looks is the sky's (`game.scenery.dust`).
// `Devil` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { Sand, at, foe, pal, me, clamp } from './mission-sand.js';
import { Rides, Road } from './rides.js';

const R = at('Cairn Ridge'), p2 = q => [q.x, q.z], WAY = [[-2200, -13900], [-5200, -13400], [-8000, -11600], [-10800, -10000]].map(q => p2(R(...q)));
export const DUSTDEVIL = {
  id: 'dust-devil', name: 'Dust Devil', place: 'North of Cairn Ridge', sky: 'dust', weather: 'dust', kind: 'chase', act: 3, area: 'desert',
  blurb: 'A column drives for Fort Tamar, inside the storm.',
  medal: { name: 'Dust Devil', text: 'Stop the column in the sandstorm.' },
  checkpoints: true,
  brief: ['a33Brief1', 'v33Brief2', 't33Brief3'],
  expect: 'In the dust you see a thousand metres at best, and so do they. Look for lamps. The bar shows how much dust the engine has swallowed: when it is nearly full, climb out into clean air and come in again.',
  suits: { by: 'turn', text: 'One that turns well does best: what you see, you see late.' },
  lives: 4, leaks: 4, par: 270, ranks: { S: 10600, A: 10000, B: 8400, easy: { S: 8500, A: 8000, B: 6400 }, hard: { S: 12800, A: 11500, B: 9300 } },
  through: { one: 'A lorry', many: 'lorries', row: 'Got through', why: 'Too many lorries reached Fort Tamar' },
  hints: { leak: 'Come in along the column and not across it: one pass can stop two or three.', down: 'When the dust bar is nearly full, climb. Above the storm the engine is clean again in eight seconds.' },
  bar: 'Dust', barOnly: true,
  goal: { island: 'Cairn Ridge', reach: 2600 },
  start: { at: { ...R(-13000, -14800), y: 520, toward: R(-3600, -13600) } },
  storm: { half: 1500, long: 5000, high: 1300, see: { easy: 1500, normal: 1250, hard: 1120 }, choke: { easy: 34, normal: 27, hard: 25 }, speed: { easy: 17, normal: 19, hard: 20.5 } },
  calls: { leak: 'a33Through', lastLeak: 'a33Last', win: 'a33Win' },
  phases: [
    {
      goal: 'Find the column', plan: 'Find the column in the storm', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'They are inside the storm', say: 'a33Go' },
      tips: [{ at: 7, say: 'v33Ear' }, { at: 15, toast: 'Go in low, and look for lamps' }],
      done: { toast: 'Lamps! There they are', say: 'a33Lamps' }, rest: 0,
    },
    {
      goal: 'Stop the lorries', plan: 'Stop the lorries before they reach Fort Tamar', mood: 'boss',
      objective: { type: 'job' }, at: { ...R(-12200, -14200), y: 1500, toward: R(-5200, -13400) },
      tips: [{ at: 5, toast: 'Bar nearly full: climb out of it' }, { at: 22, say: 'q33Storm' }],
      done: { toast: 'The column has stopped', say: 'a33Stopped' }, rest: 2,
    },
    {
      goal: 'The ones without lamps', plan: 'A second column, without lamps: look when it flashes', mood: 'boss',
      objective: { type: 'job' }, at: { ...R(-9500, -14600), y: 700, toward: R(-3600, -13600) },
      start: { toast: 'A second column, lamps out', say: 'v33Second' },
      tips: [{ at: 6, toast: 'Lightning shows them: look then' }],
      done: { toast: 'Nothing drives in there any more' }, rest: 2,
    },
    {
      goal: 'Clear the sky', plan: 'Meet whoever waits outside the dust', mood: null,
      objective: { type: 'destroyAll' }, at: { ...R(-10500, -13600), y: 1900, toward: R(-4000, -9500) },
      groups: [{ n: 2, at: 1, kind: 'fighter', bearing: 35, distance: 6500, height: 2200, hold: 8 }, { n: 1, at: 9, kind: 'ace', bearing: -50, distance: 7000, height: 2600, hold: 8, toast: 'And an ace' }],
      start: { toast: 'These did not dare come in', say: 'v33Wait' },
      done: { toast: 'The sky is clear' },
    },
  ],
  plan: () => ({ centre: [-4800, -2400], span: 23000, aims: ['The storm', 'The column|Fort Tamar', 'Without lamps', 'Waiting outside'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(R(-11500, -9500)), r: 1300, name: 'Fort Tamar' }, look: { at: p2(R(-10500, -10500)), d: 1.3, yaw: -20 } }, { t: 0.4, note: 'The storm', at: WAY[1], h: 2200, storm: { at: WAY[1], r: 4200, dir: Math.atan2(WAY[3][1] - WAY[0][1], WAY[3][0] - WAY[0][0]) }, look: { at: WAY[1], d: 1.7, yaw: 25, pitch: 30 } }],
    [{ t: 0.05, side: 'foe', units: { shape: 'cargo', n: 3, name: 'The column', at: WAY[0], to: WAY[1], h: 0 }, path: WAY, h: 60, draws: 7, look: { at: WAY[2], d: 1.6, yaw: -30, pitch: 34 } }, { t: 0.6, side: 'foe', units: { shape: 'cargo', n: 2, name: 'Without lamps', at: [WAY[0][0] + 700, WAY[0][1] - 500], to: WAY[1], h: 0 } }],
    [{ t: 0.1, ...me([p2(R(-13000, -14800)), p2(R(-8800, -13800)), p2(R(-5200, -13300))], 700), look: { at: WAY[2], d: 1.5, yaw: 50 } }, { t: 0.55, ...foe('fighter', 2, 'Waiting outside', p2(R(-1000, -8500)), p2(R(-6500, -10800)), 2400) }],
  ] }),
};
void pal;

const SECOND = ['lorry', 'guncar', 'tanker', 'lorry', 'lorry'], DARK = 4;          // (the second column, and how many of it count)
const COLUMN = ['guncar', 'lorry', 'lorry', 'tanker', 'lorry', 'guncar', 'lorry', 'tanker', 'lorry', 'lorry', 'guncar'], MANY = 8, GAP = 90, _v = new THREE.Vector3(), _w = new THREE.Vector3();
const say = m => `${Math.round(m / 100) * 100}`.replace(/\B(?=(\d{3})+$)/, ',');
export class Devil extends Sand {
  constructor(...a) {
    super(...a); this.S = this.m.storm; this.road = new Road(WAY); this.rides = new Rides(this); this.grit = 0; this.sure = 0; this.mid = new THREE.Vector3(); this.see = this.pick(this.S.see); this.ear = 3; this.heardAt = new THREE.Vector3(); this.has0 = false; this.choked = 0; this.stopped = this.was?.stopped ?? 0; this.guns = this.was?.guns ?? 0; this.glimpse = 0;
    const k = this.was?.left ?? COLUMN.map((_, i) => i), s0 = this.was?.s ?? 1500, v = this.pick(this.S.speed); this.lead = s0;
    const gap = this.gap = i => i * GAP + (this.m.again && i > 4 ? 620 : 0);          // (flown again: two halves, with a hole between them)
    this.cars = this.rides.theirs(k.map(i => ({ kind: COLUMN[i], road: this.road, s: s0 - gap(i), side: (i % 2 ? 1 : -1) * 7, speed: v, n: i })), { guncar: { gunRange: 1100, flakRange: 1100, gunEvery: 0.18 } }); this.cars.forEach((r, j) => { r.n = k[j]; r.dust = 0; this._hide(r, true); }); this._middle();
  }
  // where the storm is: round the middle of what still drives
  _middle(dt = 0) { let n = 0, s = 0; for (const r of this.cars) if (!r.dead && !r.out) { s += r.s; n++; } if (n) this.at = this.at == null || !dt ? s / n : this.at + clamp(s / n - this.at, -75 * dt, 75 * dt); const p = this.road.at(clamp(this.at ?? 0, 0, this.road.length), this._r ??= {}); this.here(p.x, p.z, 0, this.mid); this.h = this.h == null ? p.h : this.h + clamp(p.h - this.h, -0.01, 0.01); return this.mid; }
  // 0 in clean air, 1 deep in the dust
  inside(p) { const x = p.x - this.mid.x, z = p.z - this.mid.z, u = -(x * Math.sin(this.h) + z * Math.cos(this.h)), w = x * Math.cos(this.h) - z * Math.sin(this.h), S = this.S; return clamp(Math.min((S.half - Math.abs(w)) / 260, (S.long - Math.abs(u)) / 400, (S.high - (p.y - this.land(p.x, p.z))) / 200), 0, 1); }
  // The second column: fewer, nearer together, no lamps, and only the lightning in the dust to see them by
  begin(n) {
    if (n !== 2) return; this.rides.release(); const v = this.pick(this.S.speed) * 1.1, s0 = 1500; this.dark = true; this.done0 = this.stopped; this.flash = 3; this.lit = 0; this.has0 = false; this.ear = 2;
    this.cars = this.rides.theirs(SECOND.map((kind, i) => ({ kind, road: this.road, s: s0 - i * 75, side: (i % 2 ? 1 : -1) * 8, speed: v })), { guncar: { gunRange: 1000, flakRange: 0, gunEvery: 0.2 } }); this.cars.forEach((r, j) => { r.n = j; r.dust = 0; this._hide(r, true); });
  }
  // A stroke somewhere in the dust near them: for three seconds they can be seen from twice as far
  _bolt(dt) {
    if (this.lit > 0) this.lit -= dt; if ((this.flash -= dt) > 0) return; this.flash = 5 + Math.random() * 3; const C = this.C, m = this.cars.filter(r => !r.dead && !r.out); if (!m.length) return; const r = m[(Math.random() * m.length) | 0], p = this.boltAt ??= new THREE.Vector3(); p.copy(r.e.pos); p.x += (Math.random() - 0.5) * 900; p.z += (Math.random() - 0.5) * 900; p.y = r.e.base + 420; this.lit = 3.4; this.struck = this.t;
    C._spawn?.('glare', p, 0, 0, 0, 0.35, 700, 900); const d = this.far(p); this.after3(Math.min(4, d / 340), () => this.tell.boom?.(p, 1.1, d < 1500 ? 'thunderNear' : 'thunderFar')); if (!this.toldLit) { this.toldLit = true; this.once('a33Flash', 6, 0.4, 5); }
  }
  // One that is not to be seen is not in the fight at all: no box, no lock, no gun of its own
  _hide(r, on) { if (on === !r.seen) return; r.seen = !on; r.e.alive = !on; if (on) { const C = this.C; r.e.on = false; if (C.target === r.e) { C.target = null; C.lock = 0; C.locked = false; } } }
  _ears(dt) {
    let near = null, nd = 1e9; for (const r of this.cars) if (!r.dead && !r.out) { const d = this.far(r.e.pos); if (d < nd) { nd = d; near = r; } }
    if (!near) return nd; if (this.C.player.dead) return nd; let seen = false; for (const r of this.cars) if (r.seen && !r.dead) seen = true; if (seen) { this.ear = Math.max(this.ear, 4); this.heardAt.copy(near.e.pos); return nd; }
    if ((this.ear -= dt) > 0) return nd; this.ear = this.pt > 90 ? 5 : 8; this.heardAt.copy(near.e.pos); this.has0 = true;
    const F = this.C.player.fwd, x = near.e.pos.x - this.C.player.pos.x, z = near.e.pos.z - this.C.player.pos.z, a = Math.atan2(x * -F.z + z * F.x, x * F.x + z * F.z) / Math.PI * 180, w = Math.abs(a) < 18 ? 'straight ahead' : Math.abs(a) > 140 ? 'behind you' : `to your ${a > 0 ? 'right' : 'left'}`;
    this.tell.toast(`Heard: ${say(nd)} m, ${w}`, 'info'); return nd;
  }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player; this._middle(dt); this.glimpse += dt; if (n === 2) this._bolt(dt);
    const k = n > 2 ? 0 : P.dead ? 0 : this.inside(P.pos), H = this.tell.scenery?.()?.dust; if (n < 3) H?.wall?.({ x: this.mid.x, z: this.mid.z, dx: -Math.sin(this.h), dz: -Math.cos(this.h), half: this.S.half, long: this.S.long, high: this.S.high }); else if (!this.passed) { this.passed = true; H?.off?.(); }
    // the engine: dust in, dust out
    this.grit = clamp(this.grit + (k > 0.15 ? dt / this.pick(this.S.choke) * k : -dt / 8), 0, 1); this.sure = n > 2 ? null : this.grit;
    if (this.grit > 0.78 && !this.warned) { this.warned = true; this.tell.toast('The engine is choking: climb out', 'bad'); this.tell.beep?.(300, 0.3, 0.12, 'sawtooth'); if (!this.once('a33Choke', 7, 0, 5)) this.tell.say('a33Choke', 7, 0, 4, 60); } else if (this.grit < 0.3) this.warned = false;
    if (this.grit >= 1 && !P.dead && (this.choked -= dt) <= 0) { this.choked = 1.1; C._hurt?.(8, 'dust'); }
    if (n > 2) { for (const r of this.cars) this._hide(r, false); this.rides.update(dt); return; }
    // what he can see of them: the dust opens and shuts
    // (the longer he is at it the thinner the storm grows, so that nobody has to look for them for ten minutes)
    const see = this.see * (n === 2 ? (this.lit > 0 ? 2.2 : 0.75) : 1) * (1 + clamp((this.pt - (n === 2 ? 50 : 100)) / 160, 0, 0.8)) * (0.86 + 0.2 * Math.sin(this.glimpse * 0.33) + 0.1 * Math.sin(this.glimpse * 0.91)); let live = 0;
    for (const r of this.cars) { if (r.dead || r.out) continue; if (r.kind !== 'guncar') live++; const d = r.e.pos.distanceTo(P.pos); this._hide(r, P.dead || d > see * (r.seen ? 1.12 : 1)); if (r.seen && !this.dark && this.C._spawn && Math.random() < dt * 6) { _v.copy(r.e.pos).addScaledVector(r.e.fwd, 6).setY(r.e.base + 3); C._spawn('flash', _v, 0, 0, 0, 0.35, 1.4, 1.8); } }
    this.rides.update(dt, r => { if (r.kind !== 'guncar') { this.stopped++; if (r.kind === 'tanker' && !this.spilt) { this.spilt = true; this.tell.toast('Its fuel burns back down the column', 'good'); } if (this.stopped === 1) this.once('t33One', 5, 0.8, 14); else if (this.stopped === 4 && n === 1) { this.once('v33Half', 6, 0.6, 8); for (const c of this.cars) c.speed *= 1.18; } } else { this.guns++; this.once('w33Gun', 4, 0.5, 14); } });
    const d = this._ears(dt);
    for (const r of this.cars) if (!r.dead && !r.out && r.s >= this.road.length - 60) { r.out = true; this._hide(r, true); r.s = this.road.length; r.speed = 0; if (r.kind !== 'guncar') { this.tell.leaked(); if (this.facts.failed) return; } }
    if (n === 0) { f.far = Math.max(0, d - see); f.complete = false; for (const r of this.cars) if (r.seen) f.complete = true; }
    else { const was = n === 2 ? this.done0 ?? 0 : 0; f.total = n === 2 ? DARK : MANY; f.done = this.stopped - was; f.complete = live === 0; }
  }
  // Lamps in the dust. True light would not come through it from further than he sees a lorry; but a smear of it is what tells him where to look, so it is drawn a little way before his eyes, as large as it would be out there
  glow(S, cam, now) {
    if (!this.dark) this.rides.glow(S, cam, now, 1.4); if (this.phase > 2) return; const k = this.inside(cam); if (k < 0.25) return;
    // (the lightning: the dust itself lights up, all round where it was)
    if (this.dark && this.boltAt) { const t = this.t - this.struck, b = t < 0 ? 0 : Math.max(0, 1 - t / 0.16) + (t > 0.2 ? 0.8 * Math.exp(-(t - 0.2) * 3.2) : 0); if (b > 0.01) { _w.copy(this.boltAt).sub(cam); const l = _w.length() || 1; _w.multiplyScalar(Math.min(1, 260 / l)).add(cam); const near = clamp(1.5 - l / 4000, 0.3, 1); S.add(_w, 190, 2.6 * b * near, 2.5 * b * near, 2.9 * b * near, 0, 0, 0); S.add(_w, 46, 9 * b * near, 9 * b * near, 10 * b * near, 0, 0, 0); } }
    if (this.dark) return; const up = cam.y - this.land(cam.x, cam.z), low = clamp(1.6 - up / 700, 0.25, 1);
    for (const r of this.cars) { if (r.dead || r.out) continue; const d = r.e.pos.distanceTo(cam); if (d > 3000 || d < 320) continue; const n = 150, b = low * k * clamp((3000 - d) / 1200, 0, 1) * clamp((d - 320) / 260, 0, 1) * (0.75 + 0.25 * Math.sin(now * 3.1 + r.n * 1.9)); _w.copy(r.e.pos).setY(r.e.base + 4).sub(cam).multiplyScalar(n / d).add(cam); S.add(_w, 4.2 + 500 / d, 3.4 * b, 2.3 * b, 1.1 * b, 0, 0, 0); S.add(_w, 1.3, 11 * b, 8.6 * b, 4.8 * b, 0, 0, 0); }
  }
  points(put, n) { if (n < 3 && this.has0) put(this.heardAt.x, this.land(this.heardAt.x, this.heardAt.z) + 20, this.heardAt.z, 'Heard here'); }
  rows() { return [['Lorries stopped', `${this.stopped} of ${MANY + (this.phase >= 2 ? DARK : 0)}`, this.stopped * 450], ...(this.guns ? [['Gun lorries', String(this.guns), this.guns * 300]] : [])]; }
  keep() { const left = this.cars.filter(r => !r.dead && !r.out); return { ...super.keep(), stopped: this.stopped, guns: this.guns, left: left.map(r => r.n), s: left.length ? left[0].s + this.gap(left[0].n) : 0 }; }
  release() { super.release(); this.tell.scenery?.()?.dust?.off?.(); this.rides.release(); }
}
void _w;
