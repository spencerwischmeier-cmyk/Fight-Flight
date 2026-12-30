// "Speed Limit", the sixty-fifth: low golden sun, and Jaybird wants a race. Two laps, no guns: up Founders' Avenue, round the Spire, down Cross Street, under the Second, between the raised leaves of the First, out under the Long One, round its tower,
// round the Wheel and back. She flies the same course by the same laws: she turns no tighter than he can, she waits when she's far ahead and says so; toward the end she runs out of tricks, but she stays close. The arrows in the air turn red where he's too fast for
// what's coming; flying close to a wall or a bridge pushes (the bar). Dispatch writes them both up. Then she cheats, her brother turns up, and it ends between the mirrors of the Crescent. She hands over what's in her pocket: a call code. "You ever look up?"
// `SpeedLimit` runs it; the course: src/mission-speedlimit-route.js, src/race-course.js; its lights: src/race-way.js. No page in it: it runs in Node.
import * as THREE from 'three';
import { Halcyon, at, p2, me, foe, clamp, smooth } from './mission-halcyon.js';
import { RaceCourse } from './race-course.js';
import { ROUTE } from './mission-speedlimit-route.js';
import { raceWay, streamers } from './race-way.js';
import { livery } from './foe-coats.js';
import { over as thingsOver, setLeaves } from './areas/city-works-solid.js';
import { over as housesOver } from './areas/city-solid.js';

const G = at('The Rond'), START = [-1500, 3900], LINE = -700, MIRROR = () => [2.5, 2.3, 2.05], CRES = [3400, -3300, 1100];
const g2 = ([x, z]) => G(x, z), R = new RaceCourse(ROUTE), gate = n => R.gates.find(g => g.name === n);
export const COURSE = R;

export const SPEEDLIMIT = {
  id: 'speed-limit', name: 'Speed Limit', place: 'Founders\' Avenue', sky: 'goldenhour', hour: 'Late sun', kind: 'duel', act: 7, area: 'city',
  blurb: 'Jaybird wants a race. She cheats.',
  medal: { name: 'Speed Limit', text: 'Race Jaybird through downtown, and get what\'s in her pocket.' },
  checkpoints: true, bar: 'Slipstream', barOnly: true, words: { 'Next gate': 'GATE', Jaybird: 'JAYBIRD', 'Up there': 'UP THERE' },
  brief: ['a75Brief1', 'a75Brief2', 't75Brief3'],
  expect: 'Follow the arrows. When they turn red you\'re too fast for the next bend, so brake. Fly close to walls and under bridges: it fills the slipstream bar, and that\'s free speed.',
  suits: { by: 'turn', text: 'One that turns well. Top speed won\'t help you at the Spire.' },
  lives: 4, par: 300, ranks: { S: 9000, A: 8100, B: 6000, easy: { S: 7400, A: 6600, B: 5000 }, hard: { S: 10900, A: 9000, B: 6400 } },
  hints: { down: 'Brake before the bend, not in it. Red arrows mean you\'re too fast.' },
  goal: { island: 'The Rond', reach: 9000 },
  start: { at: { ...G(START[0], START[1]), y: 95, toward: G(-1500, -700) } },
  calls: { win: 'a75Win' },
  phases: [
    { goal: 'Race Jaybird: lap one', plan: 'Two laps, no guns. Follow the arrows', mood: 'race', objective: { type: 'job' }, start: { toast: 'Two laps, no guns' }, done: { toast: 'One lap to go' }, rest: 0 },
    { goal: 'Race Jaybird: lap two', plan: false, mood: 'race', objective: { type: 'job' }, at: { ...G(-1500, 600), y: 92, toward: G(-1500, -700) }, rest: 0.1 },
    { goal: 'Beat them both', plan: 'She cheats. So does her brother', mood: 'boss', objective: { type: 'job' }, at: { ...G(-500, -900), y: 420, toward: G(3400, -3300) }, start: { toast: 'She\'s heading for the Crescent' }, done: { toast: 'Okay, okay! You win' }, rest: 0.1 },
    { goal: 'Look up', plan: false, mood: 'low', objective: { type: 'job' }, at: { ...G(1200, -1500), y: 700, toward: G(-600, -2800) }, rest: 1.5 },
  ],
  plan: () => { const way = []; const D = START[1] - LINE, n = Math.max(1, Math.round(D / 420)); for (let i = 0; i < n; i++) way.push(p2(G(START[0], START[1] - D * i / n))); const N = Math.round(R.all / 420); for (let i = 0; i < N; i++) { const o = R.at(R.all * i / N, {}); way.push(p2(G(o.x, o.z))); } return { centre: p2(G(-900, 900)), span: 13800, aims: ['0.0', '1.0'], lines: [
    [{ t: 0, ...me([...way, p2(G(-1500, LINE - 40))], 300), look: { at: p2(G(-900, 700)), d: 1.55, yaw: -16, pitch: 42 } }, { t: 0.55, side: 'goal', ring: { at: p2(G(-1500, -3000)), r: 420, name: 'The Spire' } }, { t: 0.7, side: 'goal', ring: { at: p2(G(-4400, 860)), r: 380, name: 'The Wheel' } }],
    [{ t: 0.05, ...foe('ace', 2, 'Jaybird and her brother', p2(G(1200, -2600)), p2(G(3400, -2200)), 900), look: { at: p2(G(3400, -3300)), d: 1.0, yaw: 24, pitch: 34 } }, { t: 0.4, side: 'goal', ring: { at: p2(G(3400, -3300)), r: 1100, name: 'The Crescent' } }],
    [{ t: 0.05, ...me([p2(G(-1500, 600)), p2(G(-1500, -700)), p2(G(-1500, -2200))], 300), look: { at: p2(G(-1500, -1400)), d: 0.8, yaw: -20, pitch: 34 } }, { t: 0.5, side: 'goal', ring: { at: p2(G(-1500, -3000)), r: 420, name: 'Brake here' } }],
  ] }; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), Q = {}, N1 = {}, A = {}, B = {};
export class SpeedLimit extends Halcyon {
  constructor(...a) {
    super(...a); this.good = true; const w = this.was ?? {}; this.N = { last: this.pick({ easy: 0.86, normal: 0.93, hard: 0.985 }), grip: this.pick({ easy: 52, normal: 60, hard: 70 }), lead: this.pick({ easy: 120, normal: 190, hard: 260 }), skill: this.pick({ easy: 1.6, normal: 2.4, hard: 3.4 }), armour: this.pick({ easy: 200, normal: 250, hard: 300 }) };
    this.lap = w.lap ?? 0; this.ps = -4600; this.js = -4560; this.side = 40; this.jv = 200; this.ref = w.ref ?? 215; this.draft = 0; this.drafted = w.drafted ?? 0; this.gi = 0; this.clean = w.clean ?? 0; this.missed = w.missed ?? 0; this.tickets = w.tickets ?? 0; this.won = w.won ?? null; this.pushT = 0; this.offT = 0; this.brakes = 0; this.leaf = 0; this.pilot = (f, dt) => this._jay(f, dt); this.pack = []; this.C._friendKind?.('bk61');
  }
  get S() { return this.tell.scenery?.() ?? {}; }
  get F() { return this.C.flight; }

  // ---- her, while it is a race: a friend by the fight's rules (no lock, no box to shoot at), flown along the course
  _her() {
    if (this.f?.alive) return this.f; const f = this.C.spawnFriends?.(1, { aircraft: 'bk61', bearing: 20, distance: 200, hold: 999, quiet: true })?.[0]; if (!f) return null; this.f = f; this.fwas = { name: f.name, tag: f.tag, tint: f.tint }; f.pilot = this.pilot; f.name = 'Jaybird'; f.tag = 'JAYBIRD'; f.tagHit = null; f.tint = livery('Jaybird', MIRROR()); f.after = 'none'; f.hp = f.maxHp = 9999; return f;
  }
  _drop() { const f = this.f; if (!f) return; f.pilot = null; f.name = this.fwas.name; f.tag = this.fwas.tag; f.tint = this.fwas.tint ?? null; if (this.C._clearFriend) this.C._clearFriend(f); else f.alive = false; this.f = null; }
  // where she is s metres along; before the line she comes in beside him over the water; on lap two she takes the Slant
  _where(s, out) {
    if (s < 0) { out.x = -1500; out.y = 86; out.z = LINE - s; out.dx = 0; out.dy = 0; out.dz = -1; out.bend = 0; return out; }
    const u = s - R.all; if (u > 900 && u < SHORT.out && !(this.lap > 1)) { const t = (u - 900) / (SHORT.out - 900); let l = t * SHORT.all, k = 0; while (k < SHORT.pts.length - 2 && l > SHORT.long[k]) l -= SHORT.long[k++]; const p = SHORT.pts[k], q = SHORT.pts[k + 1], e = Math.min(1, l / SHORT.long[k]), d = SHORT.long[k]; out.x = p[0] + (q[0] - p[0]) * e; out.z = p[1] + (q[1] - p[1]) * e; out.y = 96; out.dx = (q[0] - p[0]) / d; out.dy = 0; out.dz = (q[1] - p[1]) / d; out.bend = 0; this.cut = true; return out; }
    this.cut = false; return R.at(s, out);
  }
  _pace(dt) {
    const gap = this.js - this.ps, L = this.lap, end = 2 * R.all, late = L === 1 && this.ps > R.all + gate('The Long One').s, first = L === 0; let want = first ? (this.ps > gate('Back under').s ? 40 : this.N.lead) : late ? -400 : this.N.lead * 0.9;
    let v = this.ref * (1 + clamp((want - gap) / 900, -0.25, 0.22)); if (late) v = gap < -140 ? this.ref * 1.03 : gap > 260 ? this.ref * 0.80 : this.ref * this.N.last; if (gap > 620) { v = Math.min(v, this.ref * 0.55); if (gap > 700) this.once(first ? 'j75Wait' : 'j75Ahead', 5, 0, 5); } if (this.ps < 0) { v = this.F?.speed ?? 200; const w = this.ps > -900 ? 120 : 34; v = clamp(v + (w - gap) * 0.9, 90, 330); }
    const top = this.cut ? 150 : R.pace(Math.max(0, this.js), 330, this.N.grip * 1.25, 40); v = Math.min(v, Math.max(top, 120)); if (this.js > end && L > 1) v = Math.max(v, 210); this.jv += clamp(v - this.jv, -60 * dt, 46 * dt); this.js += this.jv * dt * (this.cut ? (SHORT.out - 900) / SHORT.all : 1);
  }
  _jay(f, dt) {
    const C = this.C, P = C.player; f.dist = f.pos.distanceTo(P.pos); f.state = 'transit'; f.low = 20; if (this.phase >= 2) { this._runs(f, dt); return; }
    this._pace(dt); this._where(this.js, A); const near = Math.abs(this.js - this.ps) < 90 && Math.abs(this.off ?? 0) < 60; this.sideTo = near ? ((this.off ?? 0) > 0 ? -38 : 38) : clamp(-600 * (A.bend ?? 0) * 40, -26, 26); this.side += clamp(this.sideTo - this.side, -22 * dt, 22 * dt); const side = this.cut ? 0 : this.side + 4 * Math.sin(this.t * 0.9);
    this.world(A.x - A.dz * side, A.z + A.dx * side, A.y + (this.ps < 0 ? 6 : 0) + 5 * Math.sin(this.t * 0.7), _v); if (f.set && _v.distanceToSquared(f.pos) < 250000) f.pos.lerp(_v, Math.min(1, dt * 7)); else f.pos.copy(_v); f.set = true;
    _w.set(A.dx, A.dy, A.dz); if (f.fwd.lengthSq() < 0.5) f.fwd.copy(_w); f.fwd.lerp(_w, Math.min(1, dt * 6)).normalize(); f.speed = this.jv; f.vel.copy(f.fwd).multiplyScalar(this.jv); const b = clamp(Math.atan(this.jv * this.jv * (A.bend ?? 0) / 14), -1.35, 1.35); f.bank += (b - f.bank) * Math.min(1, dt * 5); C._pose?.(f);
  }
  // the race is over and she runs for the Crescent, over the roofs, looking back
  _runs(f, dt) {
    const C = this.C, m = this.map(f.pos, Q), dx = CRES[0] - m.x, dz = CRES[1] - m.z, d = Math.hypot(dx, dz); this.jv += clamp(clamp(265 - (f.dist - 700) * 0.12, 190, 330) - this.jv, -50 * dt, 50 * dt); const y = d > 1500 ? 560 : 420; this.world(CRES[0], CRES[1], y, _v); C._fly(f, _v, 0.5, this.jv, dt); f.pos.y += clamp(y - f.pos.y, -60, 70) * dt * 0.5; C._pose?.(f);
  }

  // ---- him: how far along, which gate, how close to a wall
  _him(dt) {
    const P = this.C.player, F = this.F, m = this.map(P.pos, Q); if (P.dead) return; const v = F?.speed ?? P.vel.length();
    if (this.ps < 0) { const was = this.ps; this.ps = LINE - m.z; if (this.ps >= 0) { this.gi = 1; this.clean++; this.off = m.x + 1500; if (was < 0) this._go(); } else { if (this.ps < -5200) this.ps = -5200; this.off = m.x + 1500; } this.speed = v; return; }
    const next = R.gates[this.gi % R.gates.length], gs = next.s + Math.floor(this.gi / R.gates.length) * R.all; R.near(m.x, P.pos.y, m.z, this.ps, N1, 260, Math.min(800, Math.max(60, gs + 90 - this.ps))); if (N1.off < 1200 || N1.s < this.ps) this.ps = Math.max(this.ps - 400 * dt, N1.s); this.off = N1.side; this.away = N1.off;
    if (v > 120) this.ref += (clamp(v, 150, 300) - this.ref) * Math.min(1, dt / 9);
    if (this.ps >= gs) { const ok = N1.off < next.wide + 60; this.gi++; if (ok) { this.clean++; this.tell.boom?.(P.pos, 0.5, 'raceGate'); if (/Bridge|Loop|Long|under/.test(next.name)) { this.tell.boom?.(P.pos, 0.7, 'underBridge'); this.draft = Math.min(1, this.draft + 0.34); this.drafted += 1; } } else { this.missed++; this.js += this.lap < 2 ? 90 : 0; this.tell.toast('Missed the gate: she gains on you', 'bad'); } this._news(next.name, v); }
    // off the way for long: back to it, in words
    this.offT = N1.off > 420 ? this.offT + dt : 0; if (this.offT > 3.5) { this.offT = -6; this.tell.say('t75Route', 7, 0, 6); this.tell.toast('Back to the arrows', 'bad'); }
    // the slipstream: a wall, a pier or a deck within sixty metres
    if ((this.nearT = (this.nearT ?? 0) - dt) <= 0) { this.nearT = 0.1; const y = P.pos.y, c = F ? F.forward : P.fwd, l = Math.hypot(c.x, c.z) || 1, rx = -c.z / l, rz = c.x / l; let k = 0; for (const d of [30, 55, 82]) for (const s of [-1, 1]) if (!k && this._solid(m.x + rx * d * s, m.z + rz * d * s, y)) k = d < 40 ? 1 : d < 60 ? 0.75 : 0.45; if (!k) for (const d of [18, 34]) if (this._solid(m.x, m.z, y + d)) { k = d < 20 ? 1 : 0.6; break; } if (!k && y < 26 && m.z > -500) k = 0.55; this.close = k; }
    this.draft = clamp(this.draft + (this.close ?? 0) * dt * 0.42, 0, 1); if (this.close > 0.4) { this.drafted += dt; if (this.drafted > 0.8 && this.talkT <= 0 && this.lap < 1) this.once('j75Under', 4, 0.2, 6); }
    const wants = (F?.boost ?? this.tell.boost?.() ?? 0) > 0.3; if (this.draft > 0.03 && wants && F && v < 345) { this.draft = Math.max(0, this.draft - dt * 0.24); F.speed += 21 * dt * (0.5 + 0.5 * this.draft); this.pushT = 0.3; } else this.pushT -= dt; this.sure = this.draft;
    // too fast for what is coming? (the arrows say it; the first times a word does)
    const need = R.pace(this.ps + v * 0.6, 340, this.N.grip * 0.9, 30); this.hot = clamp((v - need) / 70, 0, 1); if (this.hot > 0.75 && (this.brakeT = (this.brakeT ?? 0) - dt) <= 0 && this.brakes < 3) { this.brakes++; this.brakeT = 9; this.tell.toast('Brake', 'bad'); }
    const gap = Math.round(this.ps - this.js); this.word = `${gap >= 0 ? '1st' : '2nd'} · ${Math.abs(gap) > 950 ? `${(Math.abs(gap) / 1000).toFixed(1)} km` : `${Math.round(Math.abs(gap) / 10) * 10} m`}`;
    if (this.first == null) this.first = gap >= 0; else if (this.first !== gap >= 0 && Math.abs(gap) > 25) { this.first = gap >= 0; if (this.talkT <= 0) this.once(this.first ? 'j75Passed' : 'j75Back', 5, 0.3, 4); }
  }
  once(key, pri, wait = 0, ttl) { const r = super.once(key, pri, wait, ttl); if (r) this.talkT = Math.max(this.talkT ?? 0, wait + 5.5); return r; }          // (how long the radio is likely busy: what can wait for quiet does)
  _solid(x, z, y) { return thingsOver(x, z, y) > 0 || housesOver(x, z, y) > 0; }
  _go() { this.tell.boom?.(this.C.player.pos, 0.9, 'raceStart'); this.tell.toast('Go!', 'good'); this.once('j75Go', 9, 0, 5); }
  // what is said along the way
  _news(name, v) {
    const two = this.gi > R.gates.length; const speeding = v > 60; if (speeding && this.gi % 2 === 0) this.tickets++;
    if (!two) { if (name === 'Start') return; if (this.gi === 2 && this.talkT < 2.5) this.once('t75Corner', 7, 0, 5); if (name === 'Cross Street') this.once('t75Bridge', 6, 0, 8); if (name === 'First Bridge') this.once('t75Ticket1', 5, 1.5, 7); if (name === 'The Long One') this.once('t75Ticket2', 5, 1, 7); if (name === 'Back under') this.once('w75Close', 4, 0, 7); }
    else { if (name === 'Cross Street') this.once('t75Half', 8, 0, 7); if (name === 'First Bridge') this.once('t75Ticket3', 5, 1.5, 7); if (name === 'Round the tower') this.once('t75Ticket4', 5, 0, 7); if (name === 'The Wheel') this.once('j75Last', 7, 0, 6); }
  }
  // the drawbridge: up for lap one, on its way down for lap two
  _bridge(dt) { const L = R.all, s = this.ps, to = this.phase > 1 ? 0 : s > L + gate('Cross Street').s - 700 ? 0.55 : s > 1200 ? 1 : this.phase === 1 ? 1 : 0; if (this.leaf === to) return; const was = this.leaf; this.leaf += clamp(to - was, -0.10 * dt, 0.17 * dt); if (this.S.bridges?.open) this.S.bridges.open(0, this.leaf); else setLeaves(this.leaf); if (!this.rang && this.leaf > 0.02 && to > 0.5) { this.rang = true; this.world(1000, -1100, 30, _v); this.tell.boom?.(_v.clone(), 0.8, 'drawbridge'); } }

  // ---- the parts
  begin(n) {
    if (n < 2) this._her(); if (n === 0) { this.lap = 0; this.once('j75Hello', 8, 0.2, 8); this.once('j75Rules', 7, 5.2, 10); }
    if (n === 1) { this.lap = 1; if (this.ps < 0) { this.leaf = 1; this.S.bridges?.open?.(0, 1); setLeaves(1); this.lapped = true; this.js = -30; } this.once('j75Lap', 7, 0.4, 7); }
    if (n === 2) { this.lap = 2; if (this.won == null) this.won = true; this.sure = null; this.word = null; this._her(); if (!this.f?.set && this.f) { this.world(500, -1500, 520, this.f.pos); this.f.fwd.set(0.85, 0, -0.5).normalize(); this.f.set = true; this.jv = 240; } this.once(this.won ? 'j75Lost' : 'j75Won', 9, 0.3, 9); this.once('t75Fight', 6, 7, 9); }
    if (n === 3) { this._drop(); this.once('j75Give', 8, 0.2, 10); this.once('j75Look', 8, 5.6, 14); }
  }
  step(dt, n) {
    const f = this.facts, C = this.C; this.talkT = (this.talkT ?? 0) - dt;
    if (n < 2) { this._him(dt); this._bridge(dt); const all = R.gates.length; f.total = all; f.done = clamp(this.gi - (n && !this.lapped ? all : 0), 0, all); f.far = this.ps < 0 ? -this.ps : undefined; if (this.ps < 0 && this.ps > -3.7 * Math.max(150, this.C.player.vel.length())) this.once('j75Three', 9, 0, 5);
      if (n === 1 && this.lapped && this.ps >= 0) { this.lapped = false; this.ps += R.all; this.js = this.ps + (this.js < 0 ? 60 : this.js); this.gi += all; }
      if (n === 0) f.complete = this.ps >= R.all; else { if (this.cut) { this.once('j75Short', 7, 0.6, 6); this.once('w75Short', 5, 4.5, 7); } f.complete = this.ps >= 2 * R.all; if (f.complete && this.won == null) this.won = this.js < this.ps; } return; }
    this._bridge(dt);
    if (n === 2) {
      if (!this.duel) { const h = this.f ? this.map(this.f.pos, B) : null, there = h ? Math.hypot(h.x - CRES[0], h.z - CRES[1]) < 1000 : true; if ((there || this.pt > 24) && (this.f ? this.f.dist < 2600 : true) || this.pt > 32) this._cheat(); return; }
      for (const e of this.pack) if (e.alive && !e.gone && e.hp < e.maxHp * 0.28) { e.gone = true; const m = this.map(e.pos, Q); this.home(e, m.x - 3400 || 1, m.z + 3300 || 1); if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } this._beaten(e); }
      for (const e of this.pack) if (e.alive && !e.gone && e.pos.y > 760) { e.fwd.y -= 0.9 * dt * smooth(760, 1300, e.pos.y) + 0.15 * dt; e.fwd.normalize(); }          // (it's a fight between towers, not over them)
      if (this.pt > this.dueT + 55) for (const e of this.pack) if (e.alive && !e.gone) e.hp -= e.maxHp * 0.007 * dt;          // (nobody is kept here all evening)
      for (const e of this.pack) if (!e.alive && !e.gone) { e.gone = true; this._beaten(e); }
      const up = this.pack.filter(e => !e.gone).length; f.total = 2; f.done = 2 - up; f.complete = up === 0; return;
    }
    // up there: he turns his nose to it, or he has had long enough
    this.world(-600, -2800, 2700, _v); _w.subVectors(_v, C.player.pos).normalize(); const F = C.player.fwd, on = _w.dot(F); f.complete = this.pt > 23.5; if (this.pt > 11.5) { this.once('w75Look', 7, 0.4, 9); this.once('v75Code', 8, 5.2, 12); if (!this.film && (on > 0.965 || this.pt > 14)) { this.film = true; this._film(); } }
  }
  _film() { const B1 = this.tell.boss?.(), P = this.C.player; if (!B1?.glimpse || P.dead) return; this.world(-600, -2800, 2700, _v); const e = new THREE.Vector3().copy(P.pos).addScaledVector(P.fwd, -46); e.y += 6; B1.glimpse({ s: 5.2, eye: e, at: _v.clone(), fov: 44 }); }
  _beaten(e) { if (e.her) { this.herOut = true; this.once('j75Hit', 8, 0, 6); } else if (!this.herOut) this.once('j75Alone', 7, 0.4, 7); this.tell.toast(e.her ? 'Jaybird gives up' : 'Her brother goes home', 'good'); }
  // she turns round with everything on; he comes out from behind a tower
  _cheat() {
    const C = this.C, f = this.f, p = f ? f.pos.clone() : this.world(CRES[0], CRES[1], 460, new THREE.Vector3()), P = C.player; this.duel = true; this.dueT = this.pt; this._drop(); this.once('j75Cheat', 8, 0, 6); this.once('e75Brother', 7, 5.5, 9);
    const one = (name, tag, q, hold, trick, k) => { const dx = q.x - P.pos.x, dz = q.z - P.pos.z, F = P.fwd, e = C.spawnAce?.({ name, tag, aircraft: 'bk61', paint: '#d8dee6', trick, last: trick === 'over' ? 'curtain' : 'headon', skill: this.N.skill, armour: Math.round(this.N.armour * k), flares: 5, hold, height: Math.max(q.y, 420), bearing: Math.atan2(dx * -F.z + dz * F.x, dx * F.x + dz * F.z) * 180 / Math.PI, distance: Math.max(700, Math.hypot(dx, dz)) }); if (e) { e.tint = livery(name, MIRROR()); e.known = true; } return e; };
    const a = one('Jaybird', 'JAYBIRD', p, 7, 'over', 1.1), o = this.world(CRES[0] + 900, CRES[1] - 1500, 640, _v), b = one('Her brother', 'BROTHER', o, 11, 'cut', 0.8); if (a) { a.her = true; this.pack.push(a); } if (b) this.pack.push(b); for (const e of this.pack) e.street = true; C._flares?.(p, _w.set(0, -20, 0), 6); if (!this.pack.length) this.pack = this.come(2, 'ace', CRES[0] + 1500, 0, 600, null, { hold: 8 });
  }

  // back after a crash: on the course, where he was, at a walk; she waits for him
  again() {
    if (this.phase > 1 || this.phase < 0) return false; const s = this.ps < 0 ? this.ps : this.ps - 120; if (s < 0) { const p = this.world(-1500, LINE - s, 0, _v); this.tell.setOff(p.x, 110, p.z, 0, -1); } else { R.at(s, A); const p = this.world(A.x, A.z, 0, _v); this.tell.setOff(p.x, Math.max(A.y + 22, 80), p.z, A.dx, A.dz); }
    if (this.F) this.F.speed = Math.min(this.F.speed, 175); this.js = Math.max(this.ps - 200, Math.min(this.js, this.ps + 520)); return true;
  }
  // the arrows and the gates (a picture of its own: src/race-way.js)
  _shows() {
    if (typeof globalThis.innerWidth !== 'number') return; if (this.wayL === undefined) this.wayL = this.over9 ? null : raceWay(this.C.jet); const W = this.wayL; if (!W) return; W.start();
    if (this.phase >= 0 && this.phase < 2) { const s0 = this.ps, far = 1500, step = 74; if (s0 > -3600) for (let k = Math.ceil((s0 + 110) / step); k * step < s0 + far; k++) { const s = k * step; this._way(s, A); const u = (s - s0) / far, top = this.F?.speed ?? 200, need = s < 0 ? 400 : R.pace(s, 340, this.N.grip * 0.9, 0), heat = clamp((top - Math.sqrt(need * need + 2 * 30 * Math.max(0, s - s0 - top * 0.5))) / 60, 0, 1); this.world(A.x, A.z, A.y - 17, _v); W.arrow(_v, A.dx, A.dz, clamp((A.bend ?? 0) * 110, -0.6, 0.6), smooth(1, 0.55, u) * smooth(60, 200, s - s0), heat, k * 0.13); }
      for (let i = 0; i < 4; i++) { const k = this.gi + i, g = R.gates[k % R.gates.length], s = g.s + Math.floor(k / R.gates.length) * R.all; if (s - s0 > 3400) break; this.world(g.x, g.z, g.y + 4, _v); W.gate(_v, g.dx, g.dz, Math.min(g.wide, 90), 36, i ? 0.35 : 1, i ? 0 : 1); } }
    W.end(this.t);
    // their smoke: hers blue, his orange (one sees them a mile off)
    if (this.smokes === undefined) this.smokes = streamers(this.C.jet, [[0.10, 0.36, 1.0], [1.0, 0.34, 0.05]]); const Z = this.smokes; if (Z) { const her = this.f?.alive ? this.f : this.pack.find(e => e.her && e.alive), him = this.pack.find(e => !e.her && e.alive); if (her) Z.at(0, _w.copy(her.pos).addScaledVector(her.fwd, -9), this.t); else Z.off(0); if (him) Z.at(1, _w.copy(him.pos).addScaledVector(him.fwd, -9), this.t); else Z.off(1); Z.see(this.t); }
  }
  _way(s, out) { if (s < 0) { out.x = -1500; out.y = 88; out.z = LINE - s; out.dx = 0; out.dz = -1; out.bend = 0; return out; } return R.at(s, out); }
  update(dt, run) { super.update(dt, run); this._shows(); }

  points(put, n) {
    if (n < 2) { const g = R.gates[this.gi % R.gates.length], p = this.world(g.x, g.z, 0, _w); put(p.x, g.y + 26, p.z, 'Next gate'); return; }
    if (n === 2 && !this.duel && this.f) put(this.f.pos.x, this.f.pos.y + 20, this.f.pos.z, 'Jaybird');
    if (n === 3) { const p = this.world(-600, -2800, 0, _w); put(p.x, 2700, p.z, 'Up there'); }
  }
  // mirrors: the sun flashes on them as they roll
  _flash(S, cam, now, f, k) { const d = f.pos.distanceTo(cam); if (d > 6000) return; _w.copy(f.pos).addScaledVector(f.fwd, -8); S.add(_w, Math.max(1.6, d * 0.004), 9, 6, 3.4, 0, 0, 0); const q = Math.max(0, Math.sin(now * 1.9 + k) * Math.sin(now * 3.7 + k * 2)) ** 7; if (q > 0.02) { _w.copy(f.pos).setY(f.pos.y + 1.4); S.add(_w, Math.max(4, d * 0.016) * (0.6 + 0.6 * q), 15 * q, 14 * q, 12 * q, 0, 0, 0); } }
  glow(S, cam, now) { if (this.f?.alive) this._flash(S, cam, now, this.f, 0); for (const [i, e] of this.pack.entries()) if (e.alive) this._flash(S, cam, now, e, i * 2); }
  rows() { const g = this.clean + this.missed; return [...(this.won != null && this.phase > 1 ? [this.won ? ['Won the race', 'Yes', 2200] : ['Won the race', 'No', 0]] : []), ['Gates', `${this.clean} of ${Math.max(g, 1)}`, this.clean * 70], ...(this.drafted > 1 ? [['Slipstream', `${Math.round(this.drafted)} s`, Math.min(900, Math.round(this.drafted) * 25)]] : []), ...(this.pack.length ? [['Jaybird and her brother', `${this.pack.filter(e => e.gone).length} of 2`, this.pack.filter(e => e.gone).length * 700]] : []), ...(this.tickets ? [['Speeding tickets', String(this.tickets), this.tickets * 25]] : []), ...this.mercy()]; }
  mercy() { return []; }          // (the two who give up go home: that is no mercy of his)
  keep() { return { ...super.keep(), lap: this.lap, clean: this.clean, missed: this.missed, tickets: this.tickets, drafted: this.drafted, won: this.won, ref: this.ref }; }
  tellTest() { return `lap ${this.lap} him ${Math.round(this.ps)} her ${Math.round(this.js)} off ${Math.round(this.away ?? 0)} gate ${this.gi} ref ${Math.round(this.ref)} v ${Math.round(this.F?.speed ?? 0)} jv ${Math.round(this.jv)} draft ${this.draft.toFixed(2)} hot ${(this.hot ?? 0).toFixed(1)} ${this.pack.map(e => (e.gone ? '-' : Math.round(e.hp))).join('/')}`; }
  release() { super.release(); this.over9 = true; this.wayL?.gone(); this.wayL = null; this.smokes?.gone(); this.smokes = null; this._drop(); if (this.S.bridges?.open) this.S.bridges.open(0, 0); setLeaves(0); }
}

// her way through the Slant on lap two: from Clock Square to Cross Street, past the whole Spire
const SHORT = (() => { const pts = [[-1500, -1590], [-1330, -1670], [-170, -2830], [60, -3010]], long = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])); return { pts, long, all: long.reduce((a, b) => a + b, 0), out: gate('Cross Street').s + 60 }; })();
