// "Thin Air", the forty-third: a duel of height, three and a half thousand metres up. Rime, five white aircraft, circle in the sun with long white trails behind them; one of them bends his down, falls on him, shoots, goes through under
// him and is then for some seconds the lower one, slow and spent: that is the moment. A missile does not climb well in this air. Height is everything, and the wind gives it: where it strikes a ridge it goes straight up with the snow in
// it, and carries him as well. Then two of them fall at once, out of the sun and from the other side. Their leader does it differently: he goes through and straight up again, and hangs at the top of it for a breath.
// He is not shot down: when he has had enough he says so, and goes home (he comes back in 48).      `ThinAir` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { High, at, p2, me, foe, clamp, rnd } from './peak-kit.js';
import { livery } from './foe-coats.js';

const D = at('The Elder');
// where the wind strikes the rock and goes up: [x, z, how wide, from, to (metres over the sea), its name]
// (the western flanks: it blows from the west, src/high-air.js, whose own lift is under all of it)
const LADDERS = [[6300, -12050, 560, 2300, 4900, 'Rising wind'], [-2350, -13750, 560, 2300, 4900, 'Rising wind'], [800, -9350, 560, 2300, 4900, 'Rising wind']];
export const THINAIR = {
  id: 'thin-air', name: 'Thin Air', place: 'The Elder', sky: 'thin', hour: 'High noon', kind: 'duel', act: 5, area: 'peaks', look: 'snow',
  blurb: 'Five white aircraft, and whoever is lower has lost.',
  medal: { name: 'Thin Air', text: 'Beat Rime over the high pass.' },
  checkpoints: true,
  brief: ['a53Brief1', 'v53Brief2', 'a53Brief3'],
  expect: 'They fall on you out of the sun. Turn in under one, let him go by, and he is below you and slow: now. The wind at the ridges lifts you. Missiles fly badly uphill.',
  suits: { by: 'climb', text: 'One that climbs well: height is worth more than anything here.' },
  lives: 4, par: 270, ranks: { S: 10400, A: 8800, B: 6600, easy: { S: 8300, A: 7000, B: 5300 }, hard: { S: 12800, A: 10800, B: 8000 } },
  hints: { down: 'Fly into the snow that blows up from the ridges: the wind carries you. When one falls on you turn toward him and down.' },
  bar: 'Height', barOnly: true,
  goal: { island: 'The Elder', reach: 9000 },
  start: { at: { ...D(8600, -6200), y: 3350, toward: D(2600, -12600) } },
  rime: { tough: { easy: 0.62, normal: 0.75, hard: 0.85 }, lead: { easy: 330, normal: 400, hard: 480 }, every: { easy: 7, normal: 4, hard: 2.6 }, spent: { easy: 12, normal: 9.5, hard: 7.5 }, hang: { easy: 6, normal: 5, hard: 4 } },
  calls: { win: 'a53Win' },
  phases: [
    {
      goal: 'Two of the five', plan: 'The first two fall on you, one at a time', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Five white trails, above you', say: 'a53Go' },
      tips: [{ at: 5, say: 'r53Below' }],
      done: { toast: 'Two of the five are down' }, rest: 3,
    },
    {
      goal: 'The next two', plan: 'The next two fall together', mood: null,
      objective: { type: 'job' }, at: { ...D(7600, -8200), y: 3500, toward: D(2400, -12800) },
      start: { toast: 'Now they fall two at a time', say: 'v53Pair' },
      done: { toast: 'One left' }, rest: 3,
    },
    {
      goal: 'Rime Lead', plan: 'And then their leader', mood: 'boss',
      objective: { type: 'job' }, at: { ...D(7000, -9400), y: 3600, toward: D(2000, -13000) },
      start: { toast: 'Rime Lead comes down himself', say: 'r53Lead' },
      tips: [{ at: 14, say: 'v53Hang' }],
    },
  ],
  plan: () => ({ centre: [5200, 2800], span: 17000, aims: ['1.0', '1.1', '1.2'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(D(3000, -12200)), r: 1500, name: 'High Halt' }, look: { at: p2(D(3000, -12200)), d: 1.5, yaw: -30, pitch: 30 } }],
    [{ t: 0.05, ...foe('ace', 2, 'Rime', p2(D(2600, -11600)), p2(D(4300, -10000)), 4300), look: { at: p2(D(3500, -11200)), d: 1.0, yaw: 20, pitch: 16 } }, { t: 0.45, ...foe('ace', 2, 'Rime', p2(D(900, -13000)), p2(D(2600, -12000)), 4300) }, { t: 0.7, ...foe('ace', 1, 'Rime Lead', p2(D(1600, -14800)), p2(D(2600, -13200)), 4500) }],
    [{ t: 0.1, ...me([p2(D(8600, -6200)), p2(D(6000, -9600)), p2(D(6300, -12050)), p2(D(3200, -12600))], 3500), look: { at: p2(D(6300, -12050)), d: 1.1, yaw: 60, pitch: 20 } }, { t: 0.35, side: 'goal', ring: { at: p2(D(6300, -12050)), r: 560, name: 'Rising wind' } }],
  ] }),
};

// Their trails: long, smooth and slow to go. (The fight's own ribbons are for smoke of a few seconds: every length of them wanders off by itself, and in twenty seconds they were lightning.) Plain numbers; src/climb-show.js draws them, one draw
// for all five: `at`: for each point x, y, z from the goal and when it was laid; `run`: metres along it; the newest first
export const LONG = 128, EVERY = 0.22, LAST = 26;
export class Trails {
  constructor(n) { this.n = n; this.at = new Float32Array(n * LONG * 4); this.run = new Float32Array(n * LONG); this.len = new Int32Array(n); this.laid = new Int32Array(n); this.last = new Float64Array(n).fill(-99); this.now = 0; }
  feed(k, x, y, z, now) {
    const A = this.at, o = k * LONG * 4, len = this.len[k]; this.now = Math.max(this.now, now);
    if (len > 1) { const d = Math.hypot(x - A[o + 4], y - A[o + 5], z - A[o + 6]); if (d > 500) this.len[k] = 0; }          // (set to another place: a new one)
    if (!this.len[k] || now - this.last[k] >= EVERY) { A.copyWithin(o + 4, o, o + (LONG - 1) * 4); this.run.copyWithin(k * LONG + 1, k * LONG, k * LONG + LONG - 1); this.len[k] = Math.min(LONG, this.len[k] + 1); this.laid[k]++; this.last[k] = now; A[o + 3] = now; if (this.len[k] === 1) { this.run[k * LONG] = 0; } }
    A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = now; if (this.len[k] > 1) this.run[k * LONG] = this.run[k * LONG + 1] + Math.hypot(x - A[o + 4], y - A[o + 5], z - A[o + 6]);
  }
}
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), NAMES = ['Rime Two', 'Rime Three', 'Rime Four', 'Rime Five', 'Rime Lead'], CAP = 5100;
export class ThinAir extends High {
  constructor(...a) { super(...a); this.R = this.m.rime; this.rime = []; this.fly = (C, e, dt) => this._own(e, dt); this.down1 = this.was?.down1 ?? 0; this.above = this.was?.above ?? 0; this.wait = 8; this.puffT = 0; this.sky = new Trails(5); if (typeof document !== 'undefined' && !globalThis.process?.versions?.node) import('./climb-show.js').catch(e => console.warn('The trails did not come:', e)); }
  begin(n) {
    if (!this.rime.length) {
      const first = n * 2, P = this.map(this.C.player.pos); const list = this.come(5 - first, 'ace', P.x - this.mid[0] - 2600, P.z - this.mid[1] - 2400, 0, { x: 0, z: 0 }, { hold: 5, gap: 380 }); list.forEach((e, j) => this._make(e, first + j));
    }
    this.wait = n ? 6 : 11; this.k0 = this.down1; for (const r of this.rime) { r.on = r.i >> 1 === n; if (r.on) { r.state = 'high'; r.t = 0; } }
  }
  _make(e, i) {
    const C = this.C, lead = i === 4, r = { e, i, lead, state: 'high', t: 0, on: false, dead: false, shot: false, spent: 0 };
    const F = C._friendKind?.('sv21'); if (F) { e.craft = F; e.anchors = F.anchors; e.aircraft = F.id; } const T = [0.80 / 0.265, 0.84 / 0.31, 0.88 / 0.37]; e.tint = livery('Rime', T); 
    e.k = { ...e.k, name: NAMES[i], tag: 'RIME', own: this.fly, evade: false, spoof: 0, flareAt: 0, jink: 0, shade: 1, shy: (K, x) => this._shy(r, x) }; if (lead) { e.hp = e.maxHp = this.pick(this.R.lead); } else e.hp = e.maxHp = Math.round(e.maxHp * this.pick(this.R.tough)); e.pos.y = 4150 + i * 70;
    // (they have been up there for a while: their trails stand in the sky already, across his way)
    const P = C.player.pos, dx = P.x - e.pos.x, dz = P.z - e.pos.z, l = Math.hypot(dx, dz) || 1, b = this.here(0, 0, 0, _u).clone(); e.fwd.set(-dz / l, 0, dx / l); e.vel.copy(e.fwd).multiplyScalar(e.speed); for (let j = LONG - 1; j > 0; j--) this.sky.feed(i, e.pos.x - e.fwd.x * j * 52 - b.x, e.pos.y + 70 * Math.sin(j * 0.05 + i), e.pos.z - e.fwd.z * j * 52 - b.z, this.t - j * EVERY * 1.002);
    this.rime.push(r); return r;
  }
  // how well a lock holds on him: hardly at all uphill, and at once when he is spent below
  _shy(r, e) { const up = e.pos.y - this.C.player.pos.y; if (r.state === 'hang') return 2.2; if (!r.on) return up > 100 ? 0 : 0.6; if (r.state === 'spent') return up > 250 ? 0.8 : 2; return up > 250 ? 0.3 : 1.2; }
  _trail(r) { const e = r.e, b = this.here(0, 0, 0, _u); this.sky.feed(r.i, e.pos.x - e.fwd.x * 11 - b.x, e.pos.y - e.fwd.y * 11, e.pos.z - e.fwd.z * 11 - b.z, this.t); }
  _sun() { const s = this.C.trails?.sun, h = Math.hypot(s?.x ?? 0.4, s?.z ?? 0.4) || 1; return [(s?.x ?? 0.4) / h, (s?.z ?? 0.4) / h]; }
  // ---- their flying
  _own(e, dt) {
    const r = this.rime.find(x => x.e === e), C = this.C, P = C.player; if (!r) return; r.t += dt; e.dist = e.pos.distanceTo(P.pos); const [sx, sz] = this._sun(), dy = e.pos.y - P.pos.y, top = r.on ? CAP : CAP + 500; let want = 240, turn = e.turn;
    if (r.state === 'high') {          // a wide circle up in the sun
      const side = r.on && r.i % 2 && this.phase === 1 ? -1 : 1, H = clamp(P.pos.y + (r.on ? 720 : 1250), 4000, top), cx = P.pos.x + sx * 1700 * side, cz = P.pos.z + sz * 1700 * side, a = Math.atan2(e.pos.z - cz, e.pos.x - cx) + 0.6, d = Math.hypot(e.pos.x - cx, e.pos.z - cz); _v.set(cx + Math.cos(a) * 1500, e.pos.y + clamp(H - e.pos.y, -260, 320), cz + Math.sin(a) * 1500); void d; if (e.dist > 6000) want = 330; turn *= 0.7;
      if (r.on && dy < -120 && r.t > 4) this._to(r, 'spent');          // (somebody is over him: he gets out from under)
    } else if (r.state === 'fall') {
      const t = Math.min(3, e.dist / 420); _v.copy(P.pos).addScaledVector(P.vel ?? P.fwd, t * 0.9); _v.y -= 60; want = 385; turn *= r.lead ? 1.25 : 1.05; this._shots(r, e, dt);
      if (dy < 40 || e.dist < 260 || r.t > 11) { r.past = true; if (r.lead) this._to(r, 'zoom'); else this._to(r, 'spent'); }
    } else if (r.state === 'spent') {          // he is through, and lower, and everything he had is gone
      if (r.t < 1.6) _v.copy(e.pos).addScaledVector(e.fwd, 900).setY(e.pos.y - 420); else { if (!r.go || r.t % 5 < dt) r.go = Math.atan2(e.fwd.z, e.fwd.x) + rnd(0.5); _v.set(e.pos.x + Math.cos(r.go) * 1500, Math.max(Math.min(P.pos.y - 500, e.pos.y), this.land(e.pos.x, e.pos.z) + 420), e.pos.z + Math.sin(r.go) * 1500); } want = r.t < 1.6 ? 300 : 205; turn *= 0.55;
      if (r.t > this.pick(this.R.spent) * (this.pt > 110 ? 1.6 : 1)) this._to(r, 'climb');
    } else if (r.state === 'climb') { const L = this._near(e.pos), q = this.world(L[0], L[1]); _v.set(q.x, clamp(P.pos.y + 700, 4000, top), q.z); if (Math.hypot(q.x - e.pos.x, q.z - e.pos.z) < 500) e.pos.y = Math.min(top, e.pos.y + 55 * dt); want = 255; if (dy > 480 || r.t > 13) this._to(r, 'high'); }
    else if (r.state === 'zoom') { _v.set(e.pos.x + e.fwd.x * 260, Math.min(CAP + 900, e.pos.y + 1400), e.pos.z + e.fwd.z * 260); want = Math.max(110, 340 - r.t * 48); turn *= 1.9; if (r.t > 4.6 || e.pos.y > P.pos.y + 1050 || (e.pos.y > CAP + 500 && r.t > 1.2)) { this._to(r, 'hang'); this.tell.toast('He hangs: now', 'good'); } }
    else if (r.state === 'hang') { r.k = (r.k ?? 0) + dt; _v.set(e.pos.x + e.fwd.x * 200, e.pos.y + (r.t < 2.4 ? 500 : -160), e.pos.z + e.fwd.z * 200); want = 82; turn *= 0.6; if (r.t > this.pick(this.R.hang)) this._to(r, 'climb'); }
    else if (r.state === 'home') { const q = this.world(4200, -19500); _v.set(q.x, 4300, q.z); want = 290; }
    C._fly(e, _v, turn, want, dt); if (r.state === 'hang') e.speed += (82 - e.speed) * Math.min(1, dt * 1.6); C._wear(e); this._trail(r);
  }
  _to(r, state) {
    if (state === 'spent' && r.past) { r.past = false; this.falls = (this.falls ?? 0) + 1; if (this.falls <= 2 || this.falls % 4 === 0) this.tell.toast('Below you, and slow: now', 'good'); this.once('v53Low', 7, 0.2, 6); }
    r.state = state; r.t = 0; if (state === 'fall') { r.shot = false; r.rounds = 0; r.e.cooldown = 0.2; }
  }
  // One missile a fall, by the rules of everybody, and the gun when he is close
  _shots(r, e, dt) {
    const C = this.C, P = C.player, to = _w.subVectors(P.pos, e.pos), c = to.dot(e.fwd) / Math.max(1, e.dist), good = !P.dead && P.invuln <= 0 && !r.shot && e.dist > 750 && e.dist < 3600 && c > 0.8; e.cooldown -= dt;
    if (C._ask?.(e, e.dist, to, good, good, dt) && e.cooldown <= 0) { r.shot = true; e.fired = true; C.threat = null; C._offRail(C._launch(_u.copy(e.pos).addScaledVector(e.fwd, 9), e.fwd, e.speed + 40, C.playerTarget, false)); }
    if (e.dist < 950 && c > 0.985 && (r.gun = (r.gun ?? 0) - dt) <= 0) { r.gun = 0.11; this.shoot(e.pos, P, 0, 22); if (c > 0.991 && Math.random() < 0.42) C._hurt?.(this.pick({ easy: 2.5, normal: 4.5, hard: 6.5 }), 'gun'); }
  }
  _near(p) { const m = this.map(p, this._mq ??= {}); let b = LADDERS[0], bd = 1e18; for (const L of LADDERS) { const d = (L[0] - m.x) ** 2 + (L[1] - m.z) ** 2; if (d < bd) { bd = d; b = L; } } return b; }
  // the wind along the ridges carries him, and blows snow up with it
  _wind(dt) {
    const P = this.C.player, F = this.C.flight, m = this.map(P.pos, this._mp ??= {}); let k = 0; for (const [x, z, r, lo, hi] of LADDERS) { const d = Math.hypot(m.x - x, m.z - z); if (d < r && P.pos.y > lo && P.pos.y < hi) k = Math.max(k, Math.min(1, (r - d) / 160) * Math.min(1, (hi - P.pos.y) / 300)); }
    this.lift = (this.lift ?? 0) + (k - (this.lift ?? 0)) * Math.min(1, dt * 2.2); if (this.lift > 0.02 && F?.pos && !P.dead) { F.pos.y += 62 * this.lift * dt; if (this.lift > 0.5) { this.rode = (this.rode ?? 0) + dt; if (!this.told5) { this.told5 = true; this.tell.toast('The wind carries you up', 'good'); } } }
    if ((this.puffT -= dt) <= 0) { this.puffT = 0.13; const L = LADDERS[(this.li = ((this.li ?? 0) + 1) % LADDERS.length)], q = this.world(L[0], L[1]), d = this.far(q); if (d < 9000) { const a = Math.random() * 6.283, R = L[2] * Math.sqrt(Math.random()) * 0.8, y = Math.max(this.land(q.x, q.z) + 60, Math.min(L[4] - 700, P.pos.y - 900 + 800 * Math.random())); const p = this.air?.puff?.(q.x + Math.cos(a) * R, y, q.z + Math.sin(a) * R, 14 + rnd(5), 80 + 40 * Math.random(), 6 + rnd(5), 7.5, 70, 260, 0.20, 0.05, 0); if (p) p.lit = p.want = 1; } }
  }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player; let left = 0, busy = 0, high = -1e9; this._wind(dt);
    for (const r of this.rime) {
      if (r.dead) continue; if (!r.e.alive) { r.dead = true; this.down1++; if (this.down1 === 1) this.once('r53One', 6, 1.2, 8); continue; } if (r.on || r.i >> 1 < n) left += r.i >> 1 === n ? 1 : 0; if (!r.on) continue;
      high = Math.max(high, r.e.pos.y); if (r.state === 'fall' || r.state === 'zoom' || r.state === 'hang' || (r.state === 'spent' && r.t < 4)) busy++; if (r.state === 'home') continue;
      if (r.lead && r.e.hp <= 130) { r.state = 'home'; r.t = 0; r.done = true; r.e.hp = Math.max(r.e.hp, 200); for (const m of C.missiles) if (m.alive && m.target === r.e) { m.target = null; m.life = Math.min(m.life, 0.8); }          // (what is in the air already is nobody's fault)
         this.home(r.e, ...p2(D(4200, -19500))); r.e.k = { ...r.e.k, shy: () => 0 }; this.once('r53Enough', 8, 0.4, 9); this.tell.toast('He has had enough. Let him go', 'good'); this.after3(5.5, () => { this.over = true; }); }
    }
    // (whoever has been up there for a hundred seconds more is tired: one hit is enough)
    if (this.pt > 100) for (const r of this.rime) if (r.on && !r.dead && !r.lead && r.e.hp > 60) r.e.hp = 60;
    // a missile sent up after somebody runs out of breath
    for (const m of C.missiles) { if (!m.alive || !m.mine) continue; const r = this.rime.find(x => x.e === m.target); if (!r || r.state === 'hang' || r.state === 'spent') continue; if (m.up == null || m.age < 0.1) m.up = r.e.pos.y - P.pos.y; if (m.up > 380 && m.age > 1.7 && m.life > 0.4) { m.life = 0.35; if ((this.told7 ?? -99) < this.t - 14) { this.told7 = this.t; this.tell.toast('Uphill it runs out of breath', 'info'); this.once('a53Uphill', 6, 0.2, 7); } } }
    // who falls next: from high enough, one at a time, or two
    const gate = n === 1 ? 2 : 1; if (!P.dead) this.wait -= dt; if (this.wait <= 0 && busy === 0) { const L = this.rime.filter(r => r.on && !r.dead && r.state === 'high' && r.e.pos.y > P.pos.y + 260 && r.e.dist < 5200).slice(0, gate); if (L.length) { L.forEach((r, i) => (i ? this.after3(1.3, () => { if (r.state === 'high') this._to(r, 'fall'); }) : this._to(r, 'fall'))); this.wait = this.pick(this.R.every); if ((this.told8 = (this.told8 ?? 0) + 1) < 5) this.tell.toast(L.length > 1 ? 'Two are falling' : 'One is falling: turn in under him', 'bad'); this.once('a53Fall', 7, 0, 5); } }
    const mine = P.pos.y - high; this.sure = high > -1e8 && !this.over ? clamp(0.5 + mine / 1500, 0.02, 1) : null; this.good = true; this.word = mine > 60 ? 'Above them' : 'Below them'; if (mine > 60 && !P.dead) this.above += dt; if (this.pt > 26 && this.word === 'Below them') this.once('w53Wind', 5, 0, 8);
    const want = n < 2 ? 2 : 1; f.total = n < 2 ? 2 : 0; f.done = n < 2 ? want - left : 0; f.complete = n < 2 ? left === 0 && this.pt > 1 : !!this.over || (this.rime.every(r => r.dead) && this.pt > 1);
  }
  points(put, n) { const P = this.C.player.pos, m = this.map(P); if (n < 0) return; const L = LADDERS.map(l => [Math.hypot(l[0] - m.x, l[1] - m.z), l]).sort((a, b) => a[0] - b[0])[0]; if (this.word === 'Above them' || P.y > 4600 || L[0] < 380) return; const q = this.world(L[1][0], L[1][1]); put(q.x, clamp(P.y + 150, L[1][3] + 200, 4500), q.z, L[1][5]); }
  rows() { return [['Above them', `${Math.round(this.above)} s`, Math.min(600, Math.round(this.above) * 8)], ...(this.over ? [['Rime Lead went home', 'Yes', 1200]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), down1: this.down1, above: this.above }; }
  tellTest() { return `${this.rime.filter(r => !r.dead).map(r => `${r.i}${r.on ? '*' : ''}${r.state} ${Math.round(r.e.pos.y)}m ${Math.round(r.e.hp)}hp ${Math.round(r.e.dist)}`).join(', ')} wait ${this.wait.toFixed(1)} lift ${(this.lift ?? 0).toFixed(1)}`; }
  release() { for (const r of this.rime) { if (!r.dead && r.e.alive) this.C.remove?.(r.e); } super.release(); this.rime.length = 0; }
}
