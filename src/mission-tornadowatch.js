// "Tornado Watch", the seventy-fourth: the Flats, stubble to the horizon and nobody living there, a green-black sky with the sun coming in under it. Twelve of theirs against him, too many, and nothing to hide behind but the weather. "That's not
// weather, son. That's a tornado." He can't fight it; he can use it: it turns against the clock, and whoever flies round it that way (it on his left) is slung round at twice the speed, missiles lose their heads near it, and whoever cuts the corner
// after him is gone. Then it splits in two, and the second walks toward Barley's barn. It lives on heat: the Charter's burners stand under it, flaring their leftovers day and night. Put the stove out and it starves. A cow is fine.
// `TornadoWatch` runs it; the weather is src/tornado.js. It runs in Node.
import * as THREE from 'three';
import { Charterlands, at, p2, me, foe, clamp, rnd, smooth } from './mission-charterlands.js';
import { Tornado, HIGH } from './tornado.js';

const R = at('The Flats'), EYE = [-1800, 15400], BARN = [-6300, 16600], STOVE = [[-4300, 13150], [-3050, 12350], [-5250, 14050], [-5750, 12750], [-2350, 13450]], GUNS = [[-4500, 12700], [-3050, 13050]];
export const TORNADOWATCH = {
  id: 'tornado-watch', name: 'Tornado Watch', place: 'The Flats', sky: 'greensky', hour: 'Afternoon, green sky', kind: 'dogfight', act: 8, area: 'charter',
  blurb: 'Twelve of them, one of you, and some weather.',
  medal: { name: 'Tornado Watch', text: 'Let the weather win one for you.' },
  checkpoints: true,
  brief: ['a84Brief1', 'v84Brief2', 'b84Brief3'],
  expect: 'Twelve is too many. Fly around the tornado the way it turns: keep it on your left, half a mile off. It throws you faster, and takes whoever follows too close.',
  suits: { by: 'speed', text: 'Anything. The faster ones come around quicker.' },
  lives: 3, par: 230, ranks: { S: 7600, A: 6200, B: 4200, easy: { S: 6000, A: 5000, B: 3600 }, hard: { S: 8400, A: 6800, B: 4600 } },
  hints: { down: 'Get to the tornado and stay by it, a few hundred meters off. Missiles go blind there.', job: 'Keep it on your left and keep turning. They\'ll cut the corner. It\'ll take them.' },
  goal: { island: 'The Flats', reach: 12000 },
  start: { at: { ...R(-12200, 15900), y: 620, toward: R(-3000, 15400) } },
  calls: { win: 'a84Win' },
  phases: [
    {
      goal: 'Get to the tornado', plan: 'Twelve of them, and nothing to hide behind. Get to the weather', mood: 'low',
      objective: { type: 'job' }, start: { toast: 'Twelve of them. Don\'t stop to fight', say: 'a84Twelve' }, done: { toast: 'Around it. Keep it on your left' }, rest: 0.2,
    },
    {
      goal: 'Around it, on your left', plan: 'Fly around it with the wind. Whoever follows too close is gone', mood: 'fight',
      objective: { type: 'job' }, at: { ...R(-900, 16700), y: 480, toward: R(-600, 15000) }, start: {}, done: { toast: 'It\'s splitting in two' }, rest: 0.5,
    },
    {
      goal: 'Put out the burners', plan: 'It lives on heat: put out the Charter\'s burners before it gets to Barley\'s barn', mood: 'fight',
      objective: { type: 'job' }, at: { ...R(-1200, 14600), y: 520, toward: R(-3800, 13000) }, start: { toast: 'It lives on their heat. Put it out', say: 'b84Two' },
    },
  ],
  words: { 'The barn': 'BARN' },
  plan: () => ({ centre: p2(R(-3000, 14800)), span: 12500, aims: ['0.0', '1.0', '2.0'], lines: [
    [{ t: 0.05, side: 'goal', ring: { at: p2(R(...EYE)), r: 900, name: 'The Flats' }, look: { at: p2(R(-3000, 15200)), d: 1.0, yaw: -26, pitch: 24 } }],
    [{ t: 0.05, ...foe('fighter', 12, 'Twelve', p2(R(4200, 14200)), p2(R(-3500, 15400)), 900), look: { at: p2(R(-600, 15000)), d: 0.9, yaw: 24, pitch: 22 } }],
    [{ t: 0.05, ...me([p2(R(-12200, 15900)), p2(R(-4600, 15900)), p2(R(-1800, 16200)), p2(R(-1100, 15300))], 600), look: { at: p2(R(-3600, 15400)), d: 1.0, yaw: 60, pitch: 26 } }],
  ] }),
};
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
export class TornadoWatch extends Charterlands {
  constructor(...a) {
    super(...a); const w = this.was; this.eaten = w?.eaten ?? 0; this.others = w?.others ?? 0; this.barnGone = w?.barnGone ?? 0; this.men = []; this.trail = []; this.pack = (C, e, dt) => this._pack(e, dt); this.tw = this.thing('twister'); this.barn = { x: BARN[0], y: this.ground9(...BARN), z: BARN[1], gone: this.barnGone, to: EYE }; if (this.tw) this.tw.barn = this.barn; this._storm(EYE, true); this.all = 12;
  }
  ground9(x, z) { return this.land(x + 32768, z + 32768); }
  _storm(p, now = false) { if (this.tw) this.tw.storm = { x: p[0], z: p[1], k: 1, y: 1340, now }; }
  // a tornado of ours: it takes, it throws, it tells
  _twister(x, z, k, thick = 1, seed = 0.37) {
    const N = new Tornado({ C: this.C, tell: this.tell, level: this.level, x, z, k, thick, seed }); this.tw?.list.push(N); (this.storms ??= []).push(N);
    N.spare = () => this.phase < 1 || (this.phase === 1 && this.pt < 13.5) || this.t - (this.lastT ?? -9) < this.pick({ easy: 4.5, normal: 6, hard: 7.5 }); N.on = { takes: e => { if (!this.eaten && !this.sent1) { this.sent1 = true; this.once('e84Taken', 9, 0.4, 5); } this.lastT = this.t; }, taken: e => this._taken(e), hurled: () => { this.hurls = (this.hurls ?? 0) + 1; this.tell.toast('It threw you out', 'bad'); this.once('w84Thrown', 9, 0.6, 6); }, sling: () => { if ((this.slings = (this.slings ?? 0) + 1) < 3) this.tell.toast('It\'s slinging you around', 'good'); }, missile: () => { if (!this.missed && (this.phase !== 1 || this.pt > 23)) { this.missed = true; this.once('v84Missile', 7, 0.3, 7); } } }; return N;
  }
  _taken(e) { this.eaten++; this.lastT = this.t; this.tell.boom?.(e.pos, 0.9, 'tornadoThrows'); const r = this.men.find(x => x.e === e && !x.dead); if (r) { r.dead = true; r.how = 'storm'; } this.C.chutes?.send?.(e, 0.6); if (this.eaten === 1) this.once('w84Gone', 8, 0.5, 8); if (this.eaten === 5) this.once('b84Bill', 6, 0.8, 8); }
  begin(n) {
    if (n === 0 || !this.men.length) { for (const r of this.men) if (!r.dead && r.e.alive) this.C.remove?.(r.e); this.men.length = 0; }
    if (n === 0) { this.after3(0.2, () => this._come(12, 1900)); this.after3(21, () => { const N = this.N = this._twister(EYE[0], EYE[1], 0.02); N.pace = 9; N.to = [EYE[0] + 500, EYE[1] - 500]; this.tell.boom?.(this.world(...EYE, 300, _v), 1, 'tornadoTouches'); this.once('w84What', 9, 1.2, 7); this.after3(6, () => this.once('b84Weather', 10, 0, 9)); this.after3(13, () => this.once('x84Close', 7, 0, 8)); }); }
    if (n >= 1 && !this.N) { this.N = this._twister(EYE[0] + 100, EYE[1] - 100, 1); this.N.pace = 9; this.N.to = [EYE[0] + 500, EYE[1] - 500]; this._come(n === 1 ? 10 : 5, 3400); }
    if (n === 1) { this.after3(this.t < 40 ? 3.6 : 0.4, () => this.once('b84Left', 10, 0, 9)); this.after3(8.6, () => this.once('x84Close', 6, 0, 7)); this.gone0 = this._gone(); this.after3(31, () => this.once('b84Cow', 6, 0, 9)); this.idle = 0; }
    if (n === 2) {
      const M = this.M = this._twister(this.N.x, this.N.z, 0.35, 0.85, 0.71); M.want = 1; this.tell.boom?.(this.world(M.x, M.z, 200, _v), 1, 'tornadoTouches'); const secs = this.pick({ easy: 140, normal: 112, hard: 95 }); M.to = [...BARN]; M.pace = Math.hypot(M.x - BARN[0], M.z - BARN[1]) / secs; this.N.to = [EYE[0] + 1500, EYE[1] - 900]; this.N.pace = 12;
      const g = this.mid; this.stove = this.stand(STOVE.slice(0, this.pick({ easy: 4, normal: 5, hard: 5 })).map(([x, z]) => ({ kind: 'fuel', x: x - g[0], z: z - g[1], k: { name: 'Burner', many: 'burners', tag: 'BURNER', armour: this.pick({ easy: 120, normal: 130, hard: 150 }), score: 0, chain: 0, chainHit: 0, burn: 4, blast: 1.5 } }))); this.nest = this.stand(GUNS.slice(0, this.pick({ easy: 1, normal: 2, hard: 2 })).map(([x, z]) => ({ kind: 'gun', x: x - g[0], z: z - g[1] })));
      this.after3(6, () => this.once('v84Stove', 9, 0, 9)); this.after3(12.5, () => this.once('b84Barn', 8, 0, 9)); this.after3(this.pick({ easy: 112, normal: 88, hard: 74 }), () => { if (!this.starved) this.once('b84Hurry', 7, 0, 7); });
    }
  }
  _come(n, x) { const g = this.mid; for (let i = 0; i < n; i++) { const k = i % 4, row = i >> 2, e = this.come(1, i === 0 ? 'ace' : 'fighter', x + row * 420 + 120 * k - g[0], 14200 + (k - 1.5) * 420 + row * 90 - g[1], 780 + 70 * k + 60 * row, { x: -4000 - g[0], z: 15400 - g[1] }, { hold: 7 })[0]; if (!e) continue; this.men.push({ e, i, dead: false, t: 0, side: i % 2 ? 1 : -1, k0: e.k }); } }
  _gone() { return this.men.reduce((n, r) => n + (r.dead ? 1 : 0), 0); }
  _left() { return this.men.reduce((n, r) => n + (r.dead || r.home ? 0 : 1), 0); }
  // Only so many of them are at him at a time; the rest hang on behind him, all over the sky, and cut every corner he flies
  _hunt(dt) {
    const most = this.pick({ easy: 2, normal: 3, hard: 4 }), P = this.C.player; let at = 0; if ((this.trT = (this.trT ?? 0) - dt) <= 0) { this.trT += 0.25; this.trail.push([P.pos.x, P.pos.y, P.pos.z]); if (this.trail.length > 30) this.trail.shift(); }
    for (const r of this.men) { if (r.dead) continue; const e = r.e; if (!e.alive) { r.dead = true; this.others++; this.idle = 0; continue; } r.t += dt; if (r.home) { if (e.dist > 7000 || r.t > 25) { r.dead = true; this.C.remove?.(e); } continue; } if (!r.packed) at++; }
    for (const r of this.men) if (!r.dead && !r.home) { if (!r.packed && at > most) { r.packed = true; r.e.k = { ...r.k0, own: this.pack }; at--; } else if (r.packed && at < most && r.t > 3) { r.packed = false; r.e.k = r.k0; r.e.state = 'attack'; r.t = 0; at++; } }
  }
  _pack(e, dt) {
    const r = this.men.find(x => x.e === e && !x.dead), C = this.C, P = C.player; if (!r) return; e.dist = e.pos.distanceTo(P.pos); e.low = 90; const L = this.trail, back = 8 + (r.i * 5) % 11, q = L[Math.max(0, L.length - back)] ?? [P.pos.x, P.pos.y, P.pos.z], N = this.N;
    _w.set(q[0], q[1] + 30 + 22 * (r.i % 5), q[2]); if (N && N.k > 0.5 && N.d < 1900) { const c = this.world(N.x, N.z, 0, _v), k = 0.26 + 0.06 * (r.i % 5); _w.x += (c.x - _w.x) * k; _w.z += (c.z - _w.z) * k; } else { _w.x += r.side * (90 + 40 * r.i) * -P.fwd.z; _w.z += r.side * (90 + 40 * r.i) * P.fwd.x; }
    const f = Math.hypot(_w.x - e.pos.x, _w.z - e.pos.z); C._fly(e, _w, e.turn * 1.25, clamp(210 + f * 0.09, 220, 400), dt); C._wear(e);
  }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player; for (const N of this.storms ?? []) N.update(dt); this._hunt(dt); const N = this.N; this.idle = (this.idle ?? 0) + dt; if (this.tw?.storm && N) { this.tw.storm.x = N.x; this.tw.storm.z = N.z; }
    const d = N ? N.off(P.pos) : 9e9; if (n === 0) { f.total = 0; f.far = N ? Math.max(0, d - 1100) : undefined; f.complete = !!N && N.k > 0.75 && !P.dead && (d < 1150 || this._left() === 0); }
    if (n === 1) {
      if (this.pt > 20 && N.slung > 0.6) this.once('x84Sling', 7, 0, 6);
      const need = this.pick({ easy: 5, normal: 7, hard: 8 }), got = this._gone() - this.gone0; f.total = need; f.done = Math.min(need, got); f.complete = got >= need || this._left() <= 3;
      // (he circles and circles and nobody's near enough: the one who hangs on closest is drawn in)
      if (this.idle > this.pick({ easy: 14, normal: 20, hard: 30 }) && N.near > 0.3) { const r = this.men.filter(x => !x.dead && !x.home && x.e.alive && N.off(x.e.pos) < 1700).sort((p, q) => N.off(p.e.pos) - N.off(q.e.pos))[0]; if (r) { this.idle = 0; this._sweep(r.e); } }
    }
    if (n === 2) {
      const M = this.M, left = this.fallen(this.stove, r => { this.lit1 = (this.lit1 ?? 0) + 1; if (this.lit1 === 1) this.once('b84One', 7, 0.6, 7); void r; }), all = this.stove.length; f.total = all; f.done = all - left; if (left === 2 && this.lit1) this.once('v84Thin', 7, 0.6, 7); M.thick += ((0.36 + 0.5 * left / all) - M.thick) * Math.min(1, dt * 0.6); if (this.nest) this.fallen(this.nest);
      if (left === 0 && !this.starved) { this.starved = 0.01; M.want = 0; this.N.want = 0; this.once('b84Starve', 10, 1, 8); for (const r of this.men) if (!r.dead) { r.home = true; r.t = 0; r.e.k = r.k0; this.home(r.e, 14000 - this.mid[0], 9000 - this.mid[1]); } this.after3(6.5, () => { this.once('b84Fine', 9, 0, 9); }); }
      if (this.starved) { this.starved += dt; if (this.tw?.storm) this.tw.storm.k = Math.max(0.001, 1 - this.starved / 14); f.complete = this.starved > 11.5; }
      // it gets to the barn
      const bd = Math.hypot(M.x - BARN[0], M.z - BARN[1]); this.toBarn = bd; if (!this.barnGone && M.k > 0.5 && bd < 90) { this.barnGone = 0.001; this.barn.to = [M.x, M.z]; this.tell.boom?.(this.world(...BARN, 40, _v), 1, 'barnFlies'); this.tell.toast('There goes the barn', 'bad'); this.once('b84Barn2', 9, 1.0, 8); M.to = [BARN[0] - 2600, BARN[1] + 900]; }
      if (!this.starved && !this.barnGone) f.left = Math.max(0, Math.round((bd - 90) / Math.max(1, M.pace))); if (f.left < 25 && !this.said25) { this.said25 = true; this.tell.toast('It\'s nearly at the barn', 'bad'); }
    }
    if (this.barnGone > 0 && this.barnGone < 1) { this.barnGone = Math.min(1, this.barnGone + dt / 9); this.barn.gone = this.barnGone; }
    // the cow goes by, now and then
    if (N && N.k > 0.8 && d < 900 && (this.cowT = (this.cowT ?? 26) - dt) <= 0) { this.cowT = 40; this.tell.boom?.(P.pos, 0.7, 'cowPasses'); }
    if (N) this.sling9 = N.slung;
  }
  _sweep(e) { this.lastT = this.t; this.N.take(e); }
  points(put, n) {
    const N = this.N; if (n < 2) { if (N) { const p = this.world(N.x, N.z, 0, _v); if (n === 0 || N.off(this.C.player.pos) > 1600) put(p.x, this.land(p.x, p.z) + 420, p.z, 'The tornado'); } else { const p = this.world(EYE[0], EYE[1], 0, _v); put(p.x, this.land(p.x, p.z) + 700, p.z, 'The weather'); } return; }
    if (!this.starved) for (const r of this.stove ?? []) if (!r.dead) { put(r.e.pos.x, r.e.pos.y + 20, r.e.pos.z, 'Burner'); break; } if (!this.barnGone) { const p = this.world(...BARN, 0, _v); put(p.x, this.barn.y + 26, p.z, 'The barn'); }
  }
  // the burners' flames, as long as they burn
  glow(S, cam, now) { if (this.phase !== 2) return; for (const r of this.stove ?? []) if (!r.dead) { const p = r.e.pos, d = p.distanceTo(cam); if (d > 9000) continue; const k = 0.75 + 0.25 * Math.sin(now * 13 + p.x); _v.set(p.x, p.y + 15 + 3 * k, p.z); S.add(_v, Math.max(9 * k, d * 0.006), 16 * k, 7 * k, 1.8 * k); _v.y += 9; S.add(_v, Math.max(6 * k, d * 0.004), 9 * k, 3.4 * k, 0.8 * k); if (Math.random() < 0.12 && d < 5000) this.smoke(_v, 1.4, 14); } }
  rows() { return [...(this.eaten ? [['Taken by the tornado', String(this.eaten), this.eaten * 320]] : []), ['Barley\'s barn', this.barnGone ? 'Gone' : 'Standing', this.barnGone ? 0 : 1100], ['The cow', 'Fine', 100], ...this.mercy()]; }
  keep() { return { ...super.keep(), eaten: this.eaten, others: this.others, barnGone: this.barnGone ? 1 : 0 }; }
  tellTest() { const N = this.N; return `eaten ${this.eaten} others ${this.others} left ${this._left()} storm ${N ? `${Math.round(N.x)} ${Math.round(N.z)} k ${N.k.toFixed(2)} off ${Math.round(N.off(this.C.player.pos))} near ${N.near.toFixed(2)} slung ${N.slung.toFixed(2)}` : '-'} speed ${Math.round(this.C.flight?.speed ?? 0)} barn ${this.barnGone.toFixed?.(2)} ${Math.round(this.toBarn ?? -1)} at ${this.men.filter(r => !r.dead && !r.packed && !r.home).length}`; }
  release() { for (const N of this.storms ?? []) N.release(); if (this.tw) { this.tw.list.length = 0; this.tw.storm = this.tw.barn = null; } for (const r of this.men) { if (r.k0) r.e.k = r.k0; if (!r.dead && r.e.alive) this.C.remove?.(r.e); } super.release(); this.men.length = 0; }
}
void HIGH; void rnd; void smooth;
