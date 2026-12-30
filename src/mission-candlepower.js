// "Candlepower", the sixty-eighth: no lamp burns anywhere in Halcyon. No lock, no radar, no marks: the whole city's in the Hush. They come for the only voice left, Dispatch, on a battery up in the Spire. Then somebody on a roof turns on
// a flashlight and points it at one of them. And somebody else. Where the beams cross, there he is, and he can be locked. The Broker makes his offer: whoever turns his light off gets power tomorrow. It gets very quiet and very dark.
// Then one light. Then all of them.      `Candlepower` runs it; the beams are src/people-lights.js, the dark is src/hush.js. It runs in Node.
import * as THREE from 'three';
import { Halcyon, at, p2, me, foe, clamp, rnd } from './mission-halcyon.js';
import { PeopleLights } from './people-lights.js';

const R = at('The Rond'), SPIRE = { x: -1500, z: -3000, y: 742 };
export const CANDLEPOWER = {
  id: 'candlepower', name: 'Candlepower', place: 'The dark city', sky: 'candlepower', hour: 'Night, no lights', kind: 'duel', act: 7, area: 'city',
  blurb: 'No radar, no lock, no lights. Then somebody finds a flashlight.',
  medal: { name: 'Candlepower', text: 'Keep Dispatch on the air in the dark.' },
  checkpoints: true,
  brief: ['a78Brief1', 'v78Brief2', 'a78Brief3'],
  expect: 'You\'ve got no radar and no lock. Stay close to the Spire and look for their tracers. Whoever stands in the light, you can lock.',
  suits: { by: 'turn', text: 'One that turns. It\'s all close to the Spire.' },
  lives: 4, par: 270, ranks: { S: 15200, A: 13000, B: 10400, easy: { S: 12600, A: 11200, B: 8900 }, hard: { S: 19600, A: 17400, B: 13800 } },
  hints: { down: 'Keep circling the Spire. Down between the towers they lose you too.', job: 'Whoever shoots at the Spire flies straight for five seconds. That\'s your shot.' },
  whys: { quiet: 'Dispatch went off the air' },
  goal: { island: 'The Rond', reach: 9000 },
  start: { at: { ...R(-1500, 4600), y: 820, toward: R(-1500, -3000) } },
  dark: { reach: { easy: 1600, normal: 1250, hard: 950 }, cost: { easy: 0.7, normal: 1.0, hard: 1.5 }, tough: { easy: 1.0, normal: 1.15, hard: 1.5 }, many: { easy: 2, normal: 3, hard: 3 } },
  calls: { win: 'a78Win' },
  phases: [
    {
      goal: 'Keep Dispatch on the air', plan: 'They\'re after Dispatch, up in the Spire. Keep them off her', mood: 'low',
      objective: { type: 'job' }, start: { toast: 'No radar, no lock. Guns and eyes', say: 'a78Go' },
      done: { toast: 'Somebody down there can aim' }, rest: 2.5,
    },
    {
      goal: 'Shoot whoever shines', plan: 'Whoever stands in the light, you can lock', mood: 'candles',
      objective: { type: 'job' }, at: { ...R(-1500, -200), y: 820, toward: R(-1500, -3000) },
      start: { toast: 'In the beams you can lock them', say: 't78More' },
      done: { toast: 'Quiet. Too quiet' }, rest: 2,
    },
    {
      goal: 'Stay with her', plan: 'Then the Broker makes the city an offer', mood: 'low',
      objective: { type: 'job' }, at: { ...R(-1500, -400), y: 860, toward: R(-1500, -3000) },
      start: { say: 'b78Offer' }, done: {}, rest: 0,
    },
    {
      goal: 'The rest of them', plan: 'And whatever\'s left of them, in whatever light there is', mood: 'candles',
      objective: { type: 'job' }, at: { ...R(-1500, -300), y: 860, toward: R(-1500, -3000) },
      start: { toast: 'All of them. They\'re all on' },
    },
  ],
  plan: () => ({ centre: p2(R(-1500, -2400)), span: 9400, aims: ['0.0', '1.0', '2.0', '2.0'], lines: [
    [{ t: 0.05, side: 'goal', ring: { at: p2(R(-1500, -3000)), r: 420, name: 'Dispatch' }, look: { at: p2(R(-1500, -3000)), d: 1.0, yaw: -28, pitch: 24 } }],
    [{ t: 0.05, ...foe('fighter', 4, 'Raiders', p2(R(-3600, -6200)), p2(R(-1700, -3400)), 760), look: { at: p2(R(-2000, -3800)), d: 0.9, yaw: 26, pitch: 22 } }],
    [{ t: 0.05, ...me([p2(R(-1500, 1200)), p2(R(-1100, -1600)), p2(R(-1500, -3000))], 820), look: { at: p2(R(-1500, -2200)), d: 1.1, yaw: 60, pitch: 30 } }],
  ] }),
};
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), COAT = [0.14, 0.14, 0.155];
export class Candlepower extends Halcyon {
  constructor(...a) {
    super(...a); const w = this.was; this.K = this.m.dark; this.hush.high = 6000; this.hush.reach = this.pick(this.K.reach); this.hush.marks = false; this.hush.told = 1; this.lit({ all: 0 }); this.thing('tower')?.lamp?.(0); this.lamps = new PeopleLights().first(-1760, -2560, 90); this.thing('people')?.(this.lamps); this.lamps.spread.x = -1760; this.lamps.spread.z = -2560;
    this.men = []; this.she = w?.she ?? 100; this.litHits = w?.litHits ?? 0; this.share = 0; this.wide = 0; this.fly = (C, e, dt) => this._raid(e, dt); this.her = { pos: new THREE.Vector3(), vel: new THREE.Vector3() }; this.kNow = 0; this.rNow = 0; this.worst = this.she;
  }
  // how many lights burn, and how far out from the first of them: where it goes, and in how many seconds
  _light(k, r, secs = 3) { this.kTo = k; this.rTo = r; this.kV = Math.max(1e-6, Math.abs(k - this.kNow) / secs); this.rV = Math.max(1, Math.abs(r - this.rNow) / secs); }
  begin(n) {
    for (const r of this.men) if (r.e.alive && !r.dead) this.C.remove?.(r.e); this.men.length = 0; this.sent = 0; this.waveT = 0; this.idle = 0; this.quietT = 0; this.over = 0; this.she = Math.max(this.she, 60); const one = 1.5 / this.lamps.n;
    if (n === 0) { this.kNow = 0; this.rNow = 6000; this._light(0, 6000, 0.1); this.after3(3, () => { this._send(0); this._send(1); }); this.after3(5.5, () => this.once('t78Hello', 7, 0, 9)); this.after3(14, () => this.once('w78Dark', 6, 0, 7));
      this.after3(this.pick({ easy: 17, normal: 21, hard: 25 }), () => { this._light(one, 6000, 0.1); this.tell.boom?.(this.C.player.pos, 0.5, 'beamOn'); this.once('w78Roof', 9, 1.2, 7); this.tell.toast('Somebody\'s got a flashlight', 'good'); this.first1 = true; this.after3(6, () => { this.lock1 = true; }); this.after3(6, () => this._light(4.5 / this.lamps.n, 6000, 2)); this.after3(10, () => { this._light(0.012, 6000, 5); this.once('t78Light', 8, 0, 9); }); }); }
    if (n === 1) { this.kNow = Math.max(this.kNow, 0.012); this.rNow = 6000; this._light(0.05, 6000, 8); this.after3(26, () => this.once('t78Hot', 5, 0, 8)); this.after3(45, () => this.once('b78Cute', 6, 0, 8)); }
    // the offer: they go out, one after the other; nothing for a while; one; all
    if (n === 2) {
      this.kNow = Math.max(this.kNow, 0.22); this.rNow = 7000; this.after3(7.5, () => { this._light(0.10, 7000, 3); this.tell.boom?.(this.C.player.pos, 0.6, 'lightsOut'); this.once('w78Going', 7, 0.6, 6); }); this.after3(11, () => this._light(0, 7000, 5)); this.after3(17.5, () => this.once('t78Figured', 9, 0, 8)); this.after3(21, () => { this._send(2); this._send(3); });
      this.after3(28.5, () => { this.kNow = one; this.rNow = 6000; this._light(one, 6000, 0.1); this.tell.boom?.(this.C.player.pos, 0.6, 'beamOn'); }); this.after3(31, () => this.once('t78Who', 10, 0, 6)); this.after3(35.5, () => this._all()); this.after3(43, () => { this.over = 1; });
    }
    if (n === 3) { this.kNow = 1; this.rNow = 12000; this._light(1, 12000, 0.1); for (let i = 0; i < 5; i++) this.after3(0.5 + i * 0.6, () => this._send(4 + i, i > 2)); this.after3(2, () => this.once('t78All', 10, 0, 9)); this.after3(14, () => this.once('v78Blind', 7, 0, 8)); this.after3(20, () => this.once('b78Hm', 7, 0, 6)); }
  }
  // all of them: from that one roof outward, street by street, till there's no dark left between here and the hills. Seven seconds of it: they all point at the top of the Spire, at her
  _all() {
    this.herT = 8; this.top9 = { pos: this.world(SPIRE.x, SPIRE.z, 893).clone(), alive: true, self: true };          // (and every one of them points at her)
    this.kNow = 1; this.rNow = 40; this.kTo = 1; this.rTo = 12000; this.rV = 760; const p = this.C.player.pos; this.tell.boom?.(p, 1, 'lightsOn'); this.after3(0.8, () => this.tell.boom?.(p, 0.9, 'flashlights')); this.after3(3.2, () => this.tell.boom?.(p, 0.8, 'cityCheers'));
    const g = this.tell.boss?.(); if (!g?.glimpse || this.C.player.dead) return; const eye = this.world(-420, -4720, 830).clone(), to = this.world(-1560, -2700, 520).clone(); g.glimpse({ s: 6.8, eye, at: to, fov: 62 });
  }
  // one of theirs: `hunts`: he's after the player; else he goes for the Spire, over and over
  _send(i, hunts = false) {
    const a = i * 2.4 + 0.6, g = this.mid, d = 3600, x = SPIRE.x + Math.cos(a) * d, z = SPIRE.z + Math.sin(a) * d, e = this.come(1, hunts ? 'ace' : 'fighter', x - g[0], z - g[1], 760, { x: SPIRE.x - g[0], z: SPIRE.z - g[1] }, { hold: hunts ? 6 : 99 })[0]; if (!e) return null; e.tint = COAT; e.pos.y = 780 + 25 * (i % 3);
    const r = { e, i, hunts, dead: false, state: 'in', t: 0, side: i % 2 ? 1 : -1, up: rnd(40) }; if (!hunts) { e.k = { ...e.k, own: this.fly, name: 'Raider', tag: 'RAIDER' }; e.hp = e.maxHp = Math.round(e.maxHp * this.pick(this.K.tough)); } this.men.push(r); return r;
  }
  // (who hunts him must not lose him in the dark, nor climb out of the light: from too far off or too high he comes straight back)
  _hunter(r) { const e = r.e; if (r.home) return; if ((e.dist > 2300 || e.pos.y > 1180) && !r.back) { r.back = true; r.k0 = e.k; e.k = { ...e.k, own: this.back9 ??= (C, q, dt) => { const P = C.player; q.dist = q.pos.distanceTo(P.pos); C._fly(q, _w.set(P.pos.x + P.vel.x, clamp(P.pos.y + 40, 560, 860), P.pos.z + P.vel.z), q.turn, 265, dt); C._wear(q); } }; } else if (r.back && e.dist < 1700 && e.pos.y < 980) { r.back = false; e.k = r.k0; e.state = 'attack'; } }
  _raid(e, dt) {
    const r = this.men.find(x => x.e === e && !x.dead), C = this.C, P = C.player; if (!r) return; e.dist = e.pos.distanceTo(P.pos); r.t += dt; e.low = 60; const q = this.world(SPIRE.x, SPIRE.z, SPIRE.y + r.up, _w), d = Math.hypot(q.x - e.pos.x, q.z - e.pos.z), lit = e.shone ?? 0, blind = this.phase === 3 && lit > 0.8;
    if (r.home) { q.set(e.pos.x + r.hx * 4000, 1500, e.pos.z + r.hz * 4000); C._fly(e, q, e.turn, 260, dt); C._wear(e); return; }
    if (r.state === 'in') {
      const s = Math.sin(r.t * 1.1 + r.i) * (lit > 0.5 ? 130 : 40) * clamp(d / 1200, 0, 1); q.x += -(q.z - e.pos.z) / (d || 1) * s; q.z += (q.x - e.pos.x) / (d || 1) * s; C._fly(e, q, e.turn * 1.2, this.pick({ easy: 150, normal: 168, hard: 185 }), dt);
      const on = e.fwd.x * (q.x - e.pos.x) + e.fwd.z * (q.z - e.pos.z) > 0.94 * d; if (d < 1500 && d > 330 && on && !blind && (r.gun = (r.gun ?? 0) - dt) <= 0) { r.gun = 0.11; this.world(SPIRE.x, SPIRE.z, SPIRE.y, this.her.pos); this._tracer(e); this._hurts(this.pick(this.K.cost) * 0.11, r); }
      if (d < 330 || (d < 700 && !on)) { r.state = 'out'; r.t = 0; const a = Math.atan2(e.fwd.z, e.fwd.x) + r.side * (0.5 + 0.5 * Math.random()); r.ox = e.pos.x + Math.cos(a) * 2900; r.oz = e.pos.z + Math.sin(a) * 2900; r.oy = 560 + 300 * Math.random(); r.side = -r.side; }
    } else { q.set(r.ox, r.oy, r.oz); C._fly(e, q, e.turn, 205, dt); if (r.t > 11 || Math.hypot(q.x - e.pos.x, q.z - e.pos.z) < 500) { r.state = 'in'; r.t = 0; r.up = rnd(40); } }
    C._wear(e);
  }
  // a round of his at her window: a foe's, that hurts nobody in the air
  _tracer(e) { const T = this.C.tracers; if (!T?.fire) return; _v.copy(e.pos).addScaledVector(e.fwd, 14); const h = this.her.pos, x = h.x - _v.x + rnd(26), y = h.y - _v.y + rnd(18), z = h.z - _v.z + rnd(26), l = Math.hypot(x, y, z) || 1, t = T.fire(_v, _w.set(x / l * 880, y / l * 880, z / l * 880), Math.min(2.2, l / 880)); if (t) { t.foe = true; t.by = null; t.dmg = 0.01; t.dim = false; } }
  _hurts(k, r) {
    if (this.won) return; const was = this.she; this.she = Math.max(0, this.she - k); this.worst = Math.min(this.worst, this.she); this.hurtT = this.t; r.shot = true; if (!this.shot1) { this.shot1 = true; this.tell.toast('Tracers at the Spire. Go for them', 'bad'); this.once('t78Shot', 7, 0.5, 6); }
    if (was > 66 && this.she <= 66) { this.tell.toast('Dispatch: signal at two thirds', 'bad'); this.once('a78Weak', 8, 0, 6); } if (was > 33 && this.she <= 33) { this.tell.toast('Dispatch: signal nearly gone', 'bad'); this.once('t78Low', 9, 0, 6); }
  }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, L = this.lamps, S = L.spread; let left = 0;
    // (nobody at her window for a while: she comes in better again)
    if (!this.won && this.t - (this.hurtT ?? -9) > 4) this.she = Math.min(100, this.she + 0.35 * dt);
    // the lights go where they were told to
    this.kNow += clamp(this.kTo - this.kNow, -this.kV * dt, this.kV * dt); this.rNow += clamp(this.rTo - this.rNow, -this.rV * dt, this.rV * dt); L.k = this.kNow; S.r = this.rNow; L.update(dt, this._mid());
    for (const r of this.men) { if (r.dead) continue; const e = r.e; if (!e.alive) { r.dead = true; this._got(r, (r.shone ?? 0) > 0.35); continue; } if (r.home) { if (e.dist > 6000) { r.dead = true; C.remove?.(e); } continue; } r.shone = e.shone; left++; if (r.hunts) this._hunter(r); }
    // (nobody down for a good while: Ember Two takes one of those the lamps are on)
    this.idle = (this.idle ?? 0) + dt; if ((n === 1 || n === 3) && this.idle > this.pick({ easy: 32, normal: 45, hard: 75 })) { const r = this.men.find(q => !q.dead && !q.home && q.e.alive && (q.e.shone ?? 0) > 0.5 && q.e !== C.target) ?? this.men.find(q => !q.dead && !q.home && q.e.alive); if (r) { this.idle = 0; C._kill?.(r.e, 'missile', this.two ??= { name: 'Ember Two', friend: true, kills: 0, alive: true, pos: P.pos }); } }
    if (!this.won) L.follow(this.herT > 0 ? [this.top9] : this._list()); if (this.herT > 0) { this.herT -= dt; L.bright = 1 + 1.4 * Math.min(1, this.herT); } else L.bright = 1; const m = this.pick(this.K.many);
    if (n === 0) { f.total = 2; f.done = this.men.length ? 2 - left : 0; f.complete = this.men.length > 1 && left === 0; if (this.lock1 && this.men.some(r => !r.dead && r.e.alive && (r.e.shone ?? 0) > 0.5)) this.once('a78Lock', 8, 0, 7); }
    if (n === 1) {
      const all = this.pick({ easy: 5, normal: 5, hard: 6 }); if (this.sent < all && (this.waveT -= dt) <= 0 && left < m) { const i = this.sent++; this._send(i + 10, i === 3 || i === 5); this.waveT = 3; } f.total = all; f.done = this.sent - left; f.complete = this.sent >= all && left === 0; this._light(clamp(0.05 + 0.032 * f.done, 0, 0.27), 7000, 4);
    }
    if (n === 2) { f.total = 0; f.complete = !!this.over; this.she = Math.max(this.she, 25); }
    if (n === 3) {
      f.total = 5; f.done = this.men.length < 5 ? 0 : 5 - left; if (this.men.length >= 5 && this.pt > 20 && left <= 2 && left > 0 && !this.gone1) { this.gone1 = true; for (const r of this.men) if (!r.dead && !r.home) { r.home = true; const l = Math.hypot(r.e.pos.x - P.pos.x, r.e.pos.z - P.pos.z) || 1; r.hx = (r.e.pos.x - P.pos.x) / l; r.hz = (r.e.pos.z - P.pos.z) / l; r.back = false; r.e.k = { ...r.e.k, own: this.fly }; this.leaving.add(r.e); } this.tell.toast('They\'ve had enough. Let them go', 'good'); this.once('e78Blind', 8, 0.3, 6); left = 0; }
      if (this.men.length >= 5 && left === 0 && !this.won) { this.won = 0.01; this.me9 = { pos: P.pos, alive: true, self: true }; L.follow([this.me9]); this.tell.boom?.(P.pos, 1, 'cityCheers'); this.once('t78End', 10, 2.2, 9); }
      if (this.won) { this.won += dt; f.complete = this.won > 9; }
    }
    if (this.she <= 0 && n !== 2 && !this.won) f.failed = 'quiet';
  }
  _mid() { const M = this.mid0 ??= { x: 0, z: 0 }; M.x = this.goal.x - this.mid[0]; M.z = this.goal.z - this.mid[1]; return M; }
  _list() { const L = this.list9 ??= []; L.length = 0; for (const r of this.men) if (!r.dead && !r.home && r.e.alive && L.length < 6) L.push(r.e); return L; }
  _got(r, light) {
    this.idle = 0; if (light) this.litHits++; this.tell.boom?.(this.C.player.pos, light ? 0.7 : 0.4, 'crowdCheer'); if (light && this.litHits === 1) this.once('w78Got', 8, 0.8, 10); else if (this.litHits === 4) this.once('t78Roofs', 6, 0.8, 8);
  }
  points(put, n) { if (n < 0) return; const q = this.world(SPIRE.x, SPIRE.z, 905, _v); put(q.x, q.y, q.z, 'Dispatch'); }
  // (her mark stays, whatever the dark says: it's the one lamp left. Beside it how strong she still comes in)
  mark(marks, pool, phase) { const r = super.mark(marks, pool, phase), s = Math.round(this.she / 5) * 5; if (s !== this.s9) { this.s9 = s; this.w9 = `${s}%`; } for (const k of marks) k.word = this.w9; this.hush.marks = true; return r; }
  // her battery lamp, on top of the Spire: the only light in the city that was on before
  glow(S, cam, now) { const q = this.world(SPIRE.x, SPIRE.z, 893, _v), d = q.distanceTo(cam), k = 0.55 + 0.45 * Math.max(0, Math.sin(now * 2.1)) * (0.3 + 0.7 * this.she / 100); S.add(q, Math.max(2.2, d * 0.0042), 16 * k, 7.5 * k, 2.2 * k); for (const r of this.men) { if (r.dead || !r.e.alive) continue; const e = r.e, dd = e.pos.distanceTo(cam); if (dd > 2600) continue; const g = Math.min(1, (2600 - dd) / 1300) * 0.6; _v.copy(e.pos).addScaledVector(e.fwd, -6); S.add(_v, Math.max(1.2, dd * 0.0024), 9 * g, 3.4 * g, 1.2 * g); } }
  rows() { return [...(this.litHits ? [['Hits in the light', String(this.litHits), this.litHits * 250]] : []), ['Dispatch on the air', `${Math.round(this.she)}%`, Math.round(this.she) * 15], ...this.mercy()]; }
  keep() { return { ...super.keep(), she: this.she, litHits: this.litHits }; }
  tellTest() { return `she ${Math.round(this.she)} k ${this.kNow.toFixed(4)} r ${Math.round(this.rNow)} ${this.men.filter(r => !r.dead).map(r => `${r.hunts ? 'ace' : 'raid'}${r.e.unseen ? '-' : '+'}${r.state} shone ${(r.e.shone ?? 0).toFixed(2)} ${Math.round(r.e.pos.y)}m ${Math.round(r.e.hp)}hp ${Math.round(r.e.dist)}`).join(', ')}`; }
  release() { this.thing('tower')?.lamp?.(1); this.lamps.release(); this.thing('people')?.(null); for (const r of this.men) { r.e.unseen = false; r.e.shone = 0; if (!r.dead && r.e.alive) this.C.remove?.(r.e); } super.release(); this.men.length = 0; }
}
