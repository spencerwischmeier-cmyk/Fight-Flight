// "The Organ", the twenty-seventh: forty pillars of red rock at dawn, and a courier of the Quartermaster's who knows the way between them. He carries the payroll: who is paid,
// and for what. He cannot be locked for long, because there is always a pillar in between; whoever climbs over the stones to wait for him has his two guards on him. Hurt enough
// he throws the bag out and is let go. Then Tamarisk Lead sets her old aircraft down among the pillars to fetch it, and for three quarters of a minute she cannot move.
// `Organ` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { Sand, at, foe, me, clamp, turned } from './mission-sand.js';
import { Tamarisk } from './tamarisk.js';

const G = at('The Organ'), p2 = q => [q.x, q.z];
export const THEORGAN = {
  id: 'the-organ', name: 'The Organ', place: 'The Organ', sky: 'dawn', kind: 'chase', act: 3, area: 'desert',
  blurb: 'A courier who knows the way between the pillars. You don\'t.',
  medal: { name: 'The Organ', text: 'Catch the courier among the pillars.' },
  checkpoints: true,
  brief: ['a37Brief1', 'v37Brief2', 't37Brief3'],
  expect: 'He flies low between the pillars and goes round and round. Don\'t follow every turn: cut across, and meet him as he comes out behind a stone. Hit hard enough he throws the bag out. Then cover Tamarisk while she\'s on the ground.',
  suits: { by: 'turn', text: 'One that turns well, and brakes: there\'s no straight way anywhere.' },
  lives: 5, par: 240, ranks: { S: 11400, A: 9500, B: 6500, easy: { S: 9200, A: 8300, B: 6400 }, hard: { S: 14200, A: 11200, B: 7200 } },
  whys: { gone: 'The courier got away', tamarisk: 'Tamarisk Lead was shot down on the ground' },
  hints: { gone: 'Don\'t sit behind him. Cut the corner, and be there first: he goes round the same way.', tamarisk: 'Whoever is nearest to her first. A lock on it turns it on you.', down: 'Use the brake among the pillars, and look where the gap is, not where the rock is.' },
  goal: { island: 'The Organ', reach: 3500 },
  start: { at: { ...G(-1700, -14950), y: 560, toward: G(4000, -14500) } },
  courier: { stays: { easy: 270, normal: 225, hard: 180 }, armour: { easy: 480, normal: 620, hard: 760 }, speed: 238, ring: 1500, high: 95, gives: 0.34, sits: 42, hp: { easy: 720, normal: 560, hard: 440 } },
  calls: { win: 'a37Win' },
  phases: [
    {
      goal: 'Catch the courier', plan: 'Catch the courier among the pillars', mood: 'boss',
      objective: { type: 'job' },
      groups: [{ n: 2, at: 20, kind: 'fighter', bearing: 60, distance: 6500, height: 1900, hold: 9, toast: 'His two guards, over the pillars' }],
      start: { toast: 'There he goes, between the pillars', say: 'a37Go' },
      tips: [{ at: 8, say: 't37Left' }, { at: 25, toast: 'Don\'t follow him round: cut across' }],
      done: { toast: 'The bag is out. Let him go', say: 'v37Bag', wait: 2.6 }, rest: 8,
    },
    {
      goal: 'Cover Tamarisk', plan: 'Cover Tamarisk while she fetches the bag', mood: null,
      objective: { type: 'job' }, at: { ...G(1200, -13800), y: 900, toward: G(4000, -14500) },
      start: { toast: 'Tamarisk is going down for the bag', say: 't37Down' },
      done: { toast: 'She\'s up, with the bag', say: 't37Up' }, rest: 1,
    },
    {
      goal: 'Clear the sky', plan: 'Clear the sky for her way home',
      objective: { type: 'job' }, at: { ...G(1500, -13500), y: 1300, toward: G(4000, -14500) },
      groups: [{ n: 1, at: 1, kind: 'ace', bearing: 30, distance: 7000, height: 2200, hold: 7, toast: 'One more, and he\'s good' }, { n: 2, at: 14, kind: 'fighter', bearing: -70, distance: 7000, height: 1700, hold: 8 }],
      done: { toast: 'She\'s on her way home' },
    },
  ],
  plan: () => ({ centre: [0, 100], span: 13000, aims: ['The courier', 'The bag', 'The bag'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 2600, name: 'The Organ' }, look: { at: [0, 0], d: 1.4, yaw: -20, pitch: 32 } }],
    [{ t: 0.05, side: 'foe', units: { shape: 'fighter', n: 1, name: 'The courier', at: [1500, 0], to: [1000, 1100], h: 250, round: 1 }, path: Array.from({ length: 22 }, (_, i) => [Math.cos(i / 22 * 6.283) * (1500 + 300 * Math.sin(i * 2)), Math.sin(i / 22 * 6.283) * (1500 + 300 * Math.sin(i * 2))]), h: 250, look: { at: [0, 0], d: 1.05, yaw: 40, pitch: 36 } }, { t: 0.6, ...foe('fighter', 2, 'His guards', [2600, -3600], [600, -900], 1900) }],
    [{ t: 0.1, ...me([p2(G(-600, -14900)), [-1900, 200], [900, -900]], 400) }, { t: 0.5, side: 'goal', ring: { at: [200, 200], r: 260, name: 'The bag' }, look: { at: [200, 200], d: 0.9, yaw: 70 } }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), LOOK = [260, 520, 860], TURNS = [0, 0.22, -0.22, 0.45, -0.45, 0.72, -0.72, 1.05, -1.05];
export class Organ extends Sand {
  constructor(...a) { super(...a); this.K = this.m.courier; this.e = null; this.friends = new Tamarisk(this, { n: 1, hp: this.pick(this.K.hp) }); this.bag = null; this.fly = (C, e, dt) => this._run(e, dt); this.gave = !!this.was?.gave; this.hand = 1; }
  begin(n) {
    const C = this.C, K = this.K;
    if (n === 0) {
      const p = G(2600, -14100), e = this.e = this.come(1, 'ace', p.x, p.z, 160, { x: 0, z: 1400 }, { hold: 999 })[0]; if (!e) return; if (this.m.again) this.hand = -1; e.k = this._k ??= { ...e.k, name: 'The courier', tag: 'COURIER', own: this.fly, shy: (C, x, d) => this._shy(C, x, d), evade: false, flareAt: 1100, flareEvery: 1.1, spoof: 0.6 }; e.hp = e.maxHp = this.pick(K.armour); e.h = Math.atan2(-e.fwd.x, -e.fwd.z); this.a0 = null;
    } else if (n === 1) {
      const b = this.bag ?? this.here(200, 200); this.spot = { x: b.x - this.goal.x, z: b.z - this.goal.z }; this._flat(this.spot); this.friends.call(this.spot.x - 2600, this.spot.z + 1700, 260, this.spot); this.sat = 0; this.stage = 'in'; for (const f of this.friends.list) f.pilot = (x, dt) => this._land(x, dt); this.flights = [[2, 'fighter', 5600, -3200, 8], [3, 'drone', -5200, 2600, 26], [2, 'fighter', -1800, -6400, 44]]; this.came = [];
    }
  }
  // Among the stones there is little to lock on to from far off: near, or not at all
  _shy(C, e, d) { if (d < 600) return 0.6; if (d < 1300) return 0.35; if (C.target === e && d < 3500 && C.now > (this.shyT ?? 0)) { this.shyT = C.now + 20; this.tell.toast('Lost among the stones: get closer', 'info'); } return 0; }
  // the most level spot near there, for whoever has to come down on it
  _flat(p) { let best = null, bd = 1e9; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 40 * Math.sqrt(i), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, q = this.here(x, z, 0, _v), h = this.land(q.x, q.z); let s = 0; for (const [dx, dz] of [[90, 0], [-90, 0], [0, 90], [0, -90]]) s = Math.max(s, Math.abs(this.land(q.x + dx, q.z + dz) - h)); if (s + r * 0.01 < bd) { bd = s + r * 0.01; best = [x, z]; } } if (best) { p.x = best[0]; p.z = best[1]; } }
  // Between the stones: he looks along nine ways and takes the lowest that goes about where he wants to: round the middle, now wide, now close
  _run(e, dt) {
    const C = this.C, P = C.player, K = this.K, O = this.here(0, 0, 0, _w), a = Math.atan2(e.pos.z - O.z, e.pos.x - O.x) + 0.6 * this.hand, r = K.ring * (0.95 + 0.42 * Math.sin(this.t * 0.17)), gone = this.leaves; e.dist = e.pos.distanceTo(P.pos);
    if ((e.lookT = (e.lookT ?? 0) - dt) <= 0) {
      e.lookT = 0.12; const near = !P.dead && e.dist < 1500 && !gone; if (near && (this.swap = (this.swap ?? 8) - 0.12) <= 0) { this.swap = 6 + Math.random() * 6; this.hand = -this.hand; }          // (with somebody close behind him he does not go round one way for long)
      const want = gone ? Math.atan2(-this.out.x, -this.out.z) : Math.atan2(-(O.x + Math.cos(a) * r - e.pos.x), -(O.z + Math.sin(a) * r - e.pos.z)) + (near ? 0.75 * Math.sin(this.t * 1.35) : 0); let best = 0, bc = 1e9; const floor = this.land(e.pos.x, e.pos.z);
      for (const q of TURNS) { const h = e.h + q, sx = -Math.sin(h), sz = -Math.cos(h); let top = 0; for (const s of LOOK) { const g = this.land(e.pos.x + sx * s, e.pos.z + sz * s); top = Math.max(top, (g - floor) * (s < 600 ? 1 : 0.6)); } let hug = 0; if (near) for (const o of [130, -130]) if (this.land(e.pos.x + sx * 330 - sz * o, e.pos.z + sz * 330 + sx * o) - floor > 70) hug = 0.85;          // (close round a stone rather than wide of it: what is behind it cannot be locked)
        const c = Math.max(0, top - 25) * 0.05 + Math.abs(turned(want - h)) * 1.4 + Math.abs(q) * 0.35 - hug; if (c < bc) { bc = c; best = q; } }
      e.turnTo = e.h + best; let top = 0; for (const s of [0, 160, 340]) top = Math.max(top, this.land(e.pos.x - Math.sin(e.h) * s, e.pos.z - Math.cos(e.h) * s)); e.floor2 = top;
    }
    const d = turned((e.turnTo ?? e.h) - e.h), rate = clamp(d * 3.2, -1.05, 1.05); e.h += rate * dt; const v = K.speed * (gone ? 1.18 : 1) * (e.hp < e.maxHp * 0.6 ? 0.92 : 1), y = (e.floor2 ?? 0) + (gone ? 260 : K.high + 25 * Math.sin(this.t * 0.6)), climb = clamp((y - e.pos.y) * 1.1, -70, 95);
    e.fwd.set(-Math.sin(e.h), climb / v, -Math.cos(e.h)).normalize(); e.speed = v; e.vel.copy(e.fwd).multiplyScalar(v); e.pos.addScaledVector(e.vel, dt); e.bank += (clamp(-rate * 1.45, -1.35, 1.35) - e.bank) * Math.min(1, dt * 4); C._pose?.(e); C._wear?.(e);
    // (a flare for a missile that has come close; he has only so many)
    e.flareT = (e.flareT ?? 0) - dt; if (e.flareT <= 0) for (const m of C.missiles) if (m.alive && m.target === e && m.pos.distanceToSquared(e.pos) < 1.2e6) { e.flareT = 2.2; C._flares?.(e.pos, e.vel, 1); break; }
  }
  // She comes in over the stones, sits down in a cloud of her own dust, waits, and goes
  _land(f, dt) {
    const C = this.C, s = this.here(this.spot.x, this.spot.z, 0, _w), g = this.land(s.x, s.z), d = Math.hypot(s.x - f.pos.x, s.z - f.pos.z); f.dist = f.pos.distanceTo(C.player.pos); f.state = 'transit'; f.target = null; f.low = 0;
    if (this.stage === 'in' || this.stage === 'up') {
      const up = this.stage === 'up'; let dx = s.x - f.pos.x, dz = s.z - f.pos.z, y; if (up) { dx = f.fwd.x; dz = f.fwd.z; } const l = Math.hypot(dx, dz) || 1; this.v = up ? Math.min(150, (this.v ?? 0) + 14 * dt) : clamp(d * 0.09 + 34, 40, 140); let top = 0; for (const u of [0, 200, 450]) top = Math.max(top, this.land(f.pos.x + dx / l * u, f.pos.z + dz / l * u)); y = up ? (this.v < 62 ? g + 3 : top + 170) : Math.max(g + 3 + Math.max(0, d - 90) * 0.09, d > 700 ? top + 50 : 0);
      const h = Math.atan2(-dx, -dz), h0 = Math.atan2(-f.fwd.x, -f.fwd.z), t = clamp(turned(h - h0) * 1.6, -0.9, 0.9), h1 = h0 + t * dt, c = clamp((y - f.pos.y) * 0.9, -22, 26); f.fwd.set(-Math.sin(h1), clamp(c / Math.max(this.v, 30), -0.3, 0.35), -Math.cos(h1)).normalize(); f.speed = this.v; f.vel.set(-Math.sin(h1) * this.v, c, -Math.cos(h1) * this.v); f.pos.addScaledVector(f.vel, dt); f.pos.y = Math.max(f.pos.y, this.land(f.pos.x, f.pos.z) + 2.6); f.bank += (-t * 0.8 - f.bank) * Math.min(1, dt * 3); C._pose?.(f); C._wear?.(f);
      if (!up && d < 45) { this.stage = 'sat'; this.once('t37Sat', 6, 0.5, 7); } if (up && f.pos.y > g + 40) this.stage = 'gone';
      if (d < 260 && f.pos.y < g + 14 && Math.random() < dt * 12) { _v.copy(f.pos).setY(g + 2); C._spawn?.('dust', _v, -f.fwd.x * 8, 4, -f.fwd.z * 8, 3.4, 5, 24); }
    } else if (this.stage === 'sat') { this.v = Math.max(0, this.v - 20 * dt); f.pos.addScaledVector(f.fwd.setY(0).normalize(), this.v * dt); f.pos.y = this.land(f.pos.x, f.pos.z) + 2.4; f.vel.copy(f.fwd).multiplyScalar(this.v); f.speed = this.v; f.bank *= 0.9; C._pose?.(f); this.sat += dt; if (this.sat > this.K.sits) { this.stage = 'up'; } }
    else { this.friends.round(0, 0, 1700, 420); }
  }
  step(dt, n, run) {
    const f = this.facts, e = this.e;
    if (n === 0) {
      if (this.bagged) { f.complete = true; return; } if (!e?.alive) { if (e && !this.bagged) { this.bagged = true; this.bag = e.pos.clone(); this.shot0 = true; } f.complete = this.pt > 1; return; }
      const left = this.pick(this.K.stays) - this.pt; f.left = Math.max(0, left); if (left < 45) this.once('v37Soon', 6, 0, 7); if (e.hp < e.maxHp * 0.7) this.once('q37Bill', 5, 0.4, 7);
      if (e.hp <= e.maxHp * this.K.gives) { this.gave = true; this.bagged = true; this.bag = e.pos.clone(); this.tell.toast('The courier: enough! Take it!', 'good'); this.once('c37Take', 7, 0, 5); this._drop(e); this.leaves = true; const O = this.here(0, 0, 0, _w); this.out = { x: e.pos.x - O.x || 1, z: e.pos.z - O.z || 1 }; this.home(e, this.out.x, this.out.z); e.k = { ...e.k, own: null }; f.complete = true; return; }
      if (left <= 0 && !this.leaves) { this.leaves = true; this.out = { x: 0.6, z: 0.8 }; this.tell.toast('He\'s leaving the pillars', 'bad'); } if (this.leaves && e.pos.distanceTo(this.C.player.pos) > 5200 || left < -40) f.failed = 'gone';
    } else if (n === 1) {
      const L = this.friends.list[0]; if (!L?.alive) { f.failed = 'tamarisk'; return; }
      for (let i = this.flights.length - 1; i >= 0; i--) if (this.pt > this.flights[i][4]) { const [c, kind, x, z] = this.flights.splice(i, 1)[0]; this.came.push(...this.come(c, kind, x, z, 1300, this.spot, { hold: 6, prey: L })); this.tell.toast(kind === 'drone' ? 'Drones, for Tamarisk' : 'Two fighters, for Tamarisk', 'bad'); }
      if (this.stage === 'in') f.left = undefined; else f.left = Math.max(0, this.K.sits - this.sat); if (this.sat > 20) this.once('t37Knot', 5, 0, 7); f.complete = this.stage === 'gone' || this.stage === 'up' && this.v > 90;
    } else { const up = this.jets(this._j ??= []).length; let more = 0; if (run.st) for (const g of run.st.pending) more += g.n; this.most = Math.max(this.most ?? 0, up + more); f.total = this.most; f.done = this.most - up - more; f.complete = this.pt > 3 && !up && !more; }
  }
  _drop(e) { const C = this.C; for (let i = 0; i < 5; i++) { _v.copy(e.pos); C._spawn?.('glint', _v, (Math.random() - 0.5) * 30, 6, (Math.random() - 0.5) * 30, 1.6, 0.8, 0.8); } }
  tellTest() { const e = this.e; return e ? `courier ${Math.round(e.hp)} at ${Math.round(e.pos.distanceTo(this.C.player.pos))} m, ${Math.round(e.pos.y - this.land(e.pos.x, e.pos.z))} up` : ''; }
  has(f) { return this.friends.has(f); } shot() { this.once('t37Hit', 6, 0.2, 5); }
  points(put, n) { if (n <= 0) { const e = this.e; if (e?.alive && e.pos.distanceTo(this.C.player.pos) > 1500) put(e.pos.x, e.pos.y, e.pos.z, 'The courier'); else { const p = this.here(0, 0); if (!e?.alive) put(p.x, 200, p.z, 'The Organ'); } } else if (n === 1) { const p = this.here(this.spot.x, this.spot.z); put(p.x, this.land(p.x, p.z) + 20, p.z, this.stage === 'sat' ? 'Tamarisk Lead' : 'The bag'); } }
  rows() { const L = this.friends.list[0]; return [...(this.gave ? [['The courier', 'Let go', 800]] : []), ...(this.phase >= 1 && L ? [['Tamarisk Lead', `${Math.round(Math.max(0, L.hp / L.maxHp) * 100)}% whole`, Math.round(Math.max(0, L.hp / L.maxHp) * 1500)]] : []), ...this.mercy().filter(r => r[0] !== 'Let go home')]; }
  keep() { const b = this.bag; return { ...super.keep(), gave: this.gave }; void b; }
  release() { super.release(); if (this.e?.alive && this.e.k?.own === this.fly) this.C.remove?.(this.e); this.friends.release(); }
}
