// "The Curtain", the fifty-seventh, at dusk: the Seam opens. A wall of fire five and a half kilometres long and a good two hundred metres high over the plain, with gaps in it that open, wander and shut. Rocket trucks stand behind it and fire
// over it. Through a gap, hit, back through the next one; nobody can lock through fire, neither he nor they. At the end Clinker comes, and shows how well they know it.   `Curtain` runs it. No page in it: it runs in Node.
//   A gap says that it's coming: the fire sinks and flickers there for three seconds (`warn`), then it stands open six to nine seconds, two hundred metres wide, and wanders; then it flickers and shuts (`close`). There are three, and one of them is
//   always where he can still get to: `_aim` sees where he will meet the wall and when, and puts one there if none will do. On the display each says what it is and how many seconds it has left.
import * as THREE from 'three';
import { Holm, at, p2, me, foe, clamp, smooth, rnd } from './mission-holm.js';
import { SEAM } from './areas/fire-lines.js';
import { dress } from './clinker.js';

const S = at('The Seam'), LEN = [0]; for (let i = 1; i < SEAM.length; i++) LEN.push(LEN[i - 1] + Math.hypot(SEAM[i][0] - SEAM[i - 1][0], SEAM[i][1] - SEAM[i - 1][1])); const LONG = LEN.at(-1);
export const HIGH = 400, HALF = 100, THICK = 42;          // (metres of fire over the floor of the crack; half the width of a gap; half the thickness of the wall)
const FLOOR = 12, WARN = { easy: 3.4, normal: 3, hard: 2.6 }, STAY = { easy: 9.5, normal: 7.8, hard: 6.4 }, SHUT = 1.7;
// a place on the crack, so many metres along; and what of a place in the air: how far along, how far off (over 0: on the side of the sea)
export const seamAt = (s, out = {}) => { let i = 1; while (i < LEN.length - 1 && LEN[i] < s) i++; const a = SEAM[i - 1], b = SEAM[i], l = LEN[i] - LEN[i - 1], t = (s - LEN[i - 1]) / l; out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.nx = -(b[1] - a[1]) / l; out.nz = (b[0] - a[0]) / l; return out; };
export const offSeam = (x, z, out = {}) => { let best = 1e18; for (let i = 1; i < SEAM.length; i++) { const a = SEAM[i - 1], dx = SEAM[i][0] - a[0], dz = SEAM[i][1] - a[1], l = LEN[i] - LEN[i - 1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (l * l), i === 1 ? -9 : 0, i === SEAM.length - 1 ? 9 : 1), ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, d = ex * ex + ez * ez; if (d < best) { best = d; out.s = LEN[i - 1] + l * t; out.d = Math.sqrt(d) * (dx * ez - dz * ex > 0 ? 1 : -1); } } return out; };
const A = [[-7420, -3780], [-7130, -3530], [-7560, -3480]], B = [[-8680, -1700], [-8330, -1500], [-8800, -1430]], D = [[-9320, -4760], [-8980, -4900], [-9180, -4520]];          // (each: two trucks, a gun)

export const CURTAIN = {
  id: 'the-curtain', name: 'The Curtain', place: 'The Seam', sky: 'dusk', hour: 'Dusk', kind: 'strike', act: 6, area: 'fire',
  blurb: 'A wall of fire three miles long, and the gaps in it move.',
  medal: { name: 'The Curtain', text: 'Beat Clinker at their own wall of fire.' },
  checkpoints: true,
  brief: ['a67Brief1', 't67Brief2', 'a67Brief3'],
  expect: 'Gaps open in the wall for a few seconds. The fire sinks and flickers first, and your display counts them down. Nobody can lock through the fire: not you, not them.',
  suits: { by: 'turn', text: 'A quick one that turns well: a gap stays open about eight seconds.' },
  words: { 'Gap 1': 'OPEN', 'Gap 2': 'OPEN', 'Gap 3': 'OPEN', Truck: 'ROCKETS' },
  lives: 4, par: 300, ranks: { S: 8050, A: 7300, B: 5400, easy: { S: 7000, A: 6200, B: 4500 }, hard: { S: 10000, A: 8400, B: 6000 } },
  hints: { down: 'Line up while the fire is still flickering: by the time you\'re there, the gap is open. If you\'re late, pull up and take the next one.' },
  goal: { island: 'The Seam', reach: 9000 },
  start: { at: { ...S(-9800, 3600), y: 520, toward: S(-8300, -2600) } },
  calls: { win: 'a67Win' },
  phases: [
    { goal: 'Head for the Seam', plan: 'Head for the Seam', mood: 'low', objective: { type: 'job' }, start: { toast: 'The Curtain', say: 'a67Go' }, rest: 0.1 },
    { goal: 'Go through a gap', plan: 'Get through a gap in the fire', mood: null, objective: { type: 'job' }, at: { ...S(-9400, 900), y: 420, toward: S(-8300, -2600) }, start: { toast: 'Wait for a gap, then go' }, done: { toast: 'You\'re through' }, rest: 0.1 },
    { goal: 'Take out the rockets', plan: 'Hit the two rocket trucks behind it', mood: 'boss', objective: { type: 'job' }, at: { ...S(-6300, -3900), y: 460, toward: S(-7300, -3650) }, start: { toast: 'Two trucks, on this side' }, done: { toast: 'Two trucks down', say: 'a67Back' }, rest: 0.6 },
    { goal: 'Back through the fire', plan: 'Back through, for the two on the sea side', mood: 'boss', objective: { type: 'job' }, at: { ...S(-7100, -5000), y: 460, toward: S(-8100, -2700) }, start: { toast: 'Two more, on the sea side' }, done: { toast: 'Four' }, rest: 0.6 },
    { goal: 'Through once more', plan: 'Once more through, for the last two', mood: 'boss', objective: { type: 'job' }, at: { ...S(-7900, -300), y: 460, toward: S(-8900, -3200) }, start: { toast: 'The last two are back there', say: 't67Restless' }, done: { toast: 'No more rockets' }, rest: 0.6 },
    { goal: 'Beat Clinker', plan: 'Clinker knows every gap. Beat them', mood: 'boss', objective: { type: 'job' }, at: { ...S(-9900, -5600), y: 800, toward: S(-8300, -2900) }, start: { toast: 'Clinker, out of the fire', say: 'c67Hi' }, done: { toast: 'They\'ve had enough' }, rest: 3.4 },
  ],
  plan: () => ({ centre: [0, 1300], span: 12400, aims: ['0.0', '1.0', '2.0', '1.1', '2.0', '2.1'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(S(-8250, -2800)), r: 2700, name: 'The Seam' }, look: { at: p2(S(-8250, -2600)), d: 1.4, yaw: -24, pitch: 30 } }],
    [{ t: 0.05, ...me([p2(S(-9800, 3600)), p2(S(-9100, 0)), p2(S(-8250, -2800)), p2(S(-7500, -3500))], 420), look: { at: p2(S(-8000, -2700)), d: 0.9, yaw: 12, pitch: 26 } }, { t: 0.55, ...me([p2(S(-7300, -3600)), p2(S(-7500, -2300)), p2(S(-8500, -1600))], 420) }],
    [{ t: 0, side: 'foe', ring: { at: p2(S(-9150, -4830)), r: 420, name: 'Rocket trucks' }, look: { at: p2(S(-8700, -3900)), d: 0.95, yaw: 26, pitch: 30 } }, { t: 0.4, ...foe('fighter', 3, 'Clinker', p2(S(-6900, -5600)), p2(S(-8200, -2900)), 900) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = {}, _o = {}, _s = {}, _a = {}, _b = {};
export class Curtain extends Holm {
  constructor(...a) {
    super(...a); const w = this.was; this.passes = w?.passes ?? 0; this.burns = w?.burns ?? 0; this.felled3 = w?.felled3 ?? 0; this.k = 0; this.kTo = 0; this.groups = {}; this.aces = []; this.beat = 0; this.rockets = [];
    this.gaps = [0, 1, 2].map(i => ({ i, s: LONG * (0.25 + 0.25 * i), half: 0, state: 'shut', t: 0, wait: 0.5 + i * 1.7, v: 0, stay: 7 })); this.spot = { x: 0, z: 0, r: 150, k: 0 };
    // (fire is a wall for whoever looks for him, and for him: laid over what the land hides)
    const C = this.C, was = C.landBetween; this.between0 = was; C.landBetween = this.between1 = (p, q) => (was?.(p, q) ? true : this.fireBetween(p, q));
  }
  // ---- the wall
  wallAt(s) { if (this.k <= 0 || s < 0 || s > LONG) return 0; let h = HIGH * this.k; for (const g of this.gaps) if (g.half > 1) h *= smooth(g.half * 0.82, g.half * 1.12, Math.abs(s - g.s)); return h; }
  fireBetween(p, q) {
    if (this.k < 0.3) return false; const a = this.map(p, _a), b = this.map(q, _b), da = offSeam(a.x, a.z, _s).d, db = offSeam(b.x, b.z, _s).d; if (da * db >= 0) return false;
    const t = Math.abs(da) / (Math.abs(da) + Math.abs(db)), s = offSeam(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, _s).s, y = p.y + (q.y - p.y) * t; return this.wallAt(s) + FLOOR > y;
  }
  _wall(dt) {
    const V = this.thing('volcano'); if (this.k !== this.kTo) this.k = this.k < this.kTo ? Math.min(this.kTo, this.k + dt / 5) : Math.max(this.kTo, this.k - dt / 6); this.thing('lava')?.set?.('seam', clamp(this.k * 1.15, 0, 1));
    if (V?.curtain && this.k > 0 && (!this.c || !V.curtains.includes(this.c))) { const pts = SEAM.map(([x, z]) => { const p = this.world(x, z, 0, _v); return [p.x, p.z, FLOOR]; }); this.shown = this.gaps.map(g => [g.s, 0]); this.c = V.curtain({ points: pts, high: HIGH, gaps: this.shown, k: this.k }); }
    if (this.c) { this.c.k = this.k; for (const g of this.gaps) { this.shown[g.i][0] = g.s; this.shown[g.i][1] = Math.max(0.01, g.half); } if (this.k <= 0) { this.c.end?.(); this.c = null; } } if (this.k < 0.5) return;
    const wild = this.phase >= 4 ? 1.35 : 1, T = WARN[this.level], P = this.C.player; this._aim(dt);
    for (const g of this.gaps) {
      g.t += dt; const f = 0.5 + 0.5 * Math.sin(this.t * 17 + g.i * 2) * Math.sin(this.t * 7.3 + g.i);
      if (g.state === 'shut') { g.half = 0; if (g.t > g.wait) this._place(g); }
      else if (g.state === 'warn') { g.half = 14 + 34 * f * Math.min(1, g.t / T); if (g.t >= T) { g.state = 'open'; g.t = 0; if (this.near(g) < 3500 && !P.dead) this.tell.boom?.(this.world(seamAt(g.s, _s).x, _s.z, 150, _v), 0.35, 'steamPuff'); } }
      else if (g.state === 'open') { g.half = Math.min(HALF, g.half + 130 * dt); g.s = clamp(g.s + g.v * wild * dt, 260, LONG - 260); if (g.t >= g.stay) { g.state = 'close'; g.t = 0; } }
      else { g.half = HALF * (1 - g.t / SHUT) * (0.8 + 0.2 * f); if (g.t >= SHUT) { g.state = 'shut'; g.t = 0; g.half = 0; g.wait = 0.8 + 1.8 * Math.random(); } }
    }
  }
  get long() { return LONG; } seam(s) { return seamAt(clamp(s, 0, LONG), {}); } sideOf(e) { const m = this.map(e.pos, _a); return offSeam(m.x, m.z, _b).d; }
  near(g) { const q = seamAt(g.s, _s), m = this.map(this.C.player.pos, _m); return Math.hypot(q.x - m.x, q.z - m.z); }
  left(g) { return g.state === 'open' ? g.stay - g.t : g.state === 'warn' ? WARN[this.level] - g.t + g.stay : 0; }
  // the next place for a gap: not on another, and not where the last one was
  _place(g, s = null, stay = null) {
    const o = offSeam(this.map(this.C.player.pos, _m).x, _m.z, _s).s; let q = s; for (let k = 0; q == null && k < 14; k++) { const c = clamp(o, 500, LONG - 500) + rnd(1700); if (c > 300 && c < LONG - 300 && this.gaps.every(h => h === g || h.state === 'shut' || Math.abs(h.s - c) > 620) && Math.abs(c - g.s) > 260) q = c; }
    if (q == null) { g.t = 0; g.wait = 0.6; return; } g.s = q; g.state = 'warn'; g.t = 0; g.half = 0; g.v = (Math.random() < 0.5 ? -1 : 1) * this.pick({ easy: 7, normal: 14, hard: 22 }) * (0.6 + 0.7 * Math.random()); g.stay = stay ?? STAY[this.level] * (0.85 + 0.35 * Math.random());
  }
  // Where will he meet the wall, and when? If no gap will be open near there by then, one is put there: a little to one side, so that he has to steer for it
  _aim(dt) {
    if ((this.aimT = (this.aimT ?? 0) - dt) > 0) return; this.aimT = 0.25; const P = this.C.player, m = this.map(P.pos, _m), o = offSeam(m.x, m.z, _s), d = Math.abs(o.d), q = seamAt(clamp(o.s, 0, LONG), _o), close = -(P.vel.x * q.nx + P.vel.z * q.nz) * Math.sign(o.d); this.meet = null; if (P.dead || close < 60 || d > 4200) return;
    const t = d / close, along = (P.vel.x * q.nz - P.vel.z * q.nx) * t, s = clamp(o.s + along, 330, LONG - 330); this.meet = { s, t }; const T = WARN[this.level];
    const good = g => (g.state === 'warn' || g.state === 'open') && Math.abs(g.s - s) < 130 + 0.42 * d && this.left(g) > t + 0.6 && (g.state === 'open' || T - g.t < t + 0.4); if (t < T + 0.7 || t > T + 7 || this.gaps.some(good)) return;
    const free = this.gaps.filter(g => !g.mine && (g.state === 'shut' || g.state === 'close' || Math.abs(g.s - s) > 900 + 0.5 * d)).sort((a, b) => (a.state === 'shut' ? 0 : 1) - (b.state === 'shut' ? 0 : 1) || Math.abs(b.s - s) - Math.abs(a.s - s))[0]; if (!free) return;
    const side = Math.random() < 0.5 ? -1 : 1, off = this.pick({ easy: 0.07, normal: 0.13, hard: 0.19 }) * d; let c = clamp(s + side * off, 300, LONG - 300); if (this.gaps.some(h => h !== free && h.state !== 'shut' && Math.abs(h.s - c) < 420)) c = clamp(s - side * off, 300, LONG - 300); this._place(free, c, Math.max(STAY[this.level], t - T + 3.2));
  }
  // ---- he meets it: through a gap, through the fire, or over the top, where the guns on the mountain see him
  _meets(dt) {
    const P = this.C.player, m = this.map(P.pos, _m), o = offSeam(m.x, m.z, _o), was = this.side, d = Math.abs(o.d), on = o.s > 0 && o.s < LONG, h = on ? this.wallAt(o.s) + FLOOR : 0; if (Math.abs(o.d) > 25) this.side = Math.sign(o.d); this.at = o;
    if (this.k > 0.4 && !P.dead) {
      if (d < THICK && P.pos.y < h && this.wallAt(o.s) > 60) { if (!this.burnT || this.t - this.burnT > 2.2) { this.burnT = this.t; this.burns++; this.C._hurt(this.pick({ easy: 13, normal: 20, hard: 27 }), 'ash'); this.tell.toast('Through the fire: that cost you', 'bad'); this.once('w67Hot', 7, 0.5, 6); } }
      if (was && this.side !== was) { if (on && P.pos.y < HIGH + FLOOR + 40 && !(this.t - (this.burnT ?? -9) < 2)) { this.passes++; this.tell.toast('Through!', 'good'); this._roar(); this.tell.sting?.('good'); if (this.passes === 1) this.once('t67Wow', 7, 0.4, 7); if (this.passes === 3) this.once('w67Three', 5, 0.8, 6); } this.crossed = (this.crossed ?? 0) + 1; }
      // (over it: the battery on the mountain wakes)
      const high = P.pos.y > this.land(P.pos.x, P.pos.z) + 560 && d < 4200; if (this.watch) { if (high !== !this.watch.sleeps) { this.hide(this.watch, !high); this.sleep(this.watch, !high); if (high) this.once('a67High', 8, 0, 7); } }
    }
    const q = seamAt(clamp(o.s, 0, LONG), _s), w = this.world(q.x, q.z, 0, _v); this.spot.x = w.x; this.spot.z = w.z; this.spot.k = this.k > 0.5 && (d < 130 || this.wallAt(clamp(o.s, 0, LONG)) > 80) ? 1 : 0; if (!this.heat.spots.includes(this.spot)) this.heat.spots.push(this.spot);
  }
  // (between two walls of fire: a roar, and sparks past the canopy)
  _roar() { const P = this.C.player; this.tell.boom?.(P.pos, 1, 'flareUp'); const v = P.vel, l = v.length() || 1; for (let i = 0; i < 26; i++) { _v.copy(P.pos).addScaledVector(v, (40 + 8 * i) / l); _v.x += rnd(26); _v.y += rnd(13); _v.z += rnd(26); this.C._spawn?.('fire', _v, v.x * 0.25 + rnd(14), 12 + rnd(14), v.z * 0.25 + rnd(14), 0.7 + 0.5 * Math.random(), 0.9, 0.3); } }
  // ---- the trucks
  _group(name, list) {
    if (this.groups[name]) return this.groups[name]; const truck = { name: 'Rocket truck', many: 'rocket trucks', tag: 'ROCKETS', armour: this.pick({ easy: 55, normal: 75, hard: 100 }), mslMin: 900, mslRange: 5200, mslEvery: this.pick({ easy: 16, normal: 12, hard: 9 }), score: 350, blast: 2.2 };
    const r = this.stand([...list.slice(0, 2).map(([x, z]) => ({ kind: 'missile', ...S(x, z), h: 0.6, k: truck, even: true })), ...(this.level === 'easy' ? [] : [{ kind: 'gun', ...S(...list[2]), k: { armour: 80, gunHit: 2, flakHit: 5, flakRange: 2800 } }])]); return this.groups[name] = r;
  }
  _count(name) { const G = this.groups[name] ?? []; let n = 0; for (const r of G) if (r.kind === 'missile') { if (!r.dead && !r.e.alive) { r.dead = true; this.felled3++; } if (!r.dead) n++; } return n; }
  // what they fire at the beach, over the wall: a salvo now and then, a trail of light going up and over
  _salvos(dt, name) {
    if ((this.salT = (this.salT ?? 3) - dt) <= 0) { this.salT = 5 + 3 * Math.random(); const r = (this.groups[name] ?? []).filter(r => r.kind === 'missile' && r.e.alive)[Math.random() < 0.5 ? 0 : 1]; if (r) { this.tell.boom?.(r.e.pos, 0.5, 'rockets'); for (let i = 0; i < 3; i++) this.rockets.push({ p: new THREE.Vector3(r.e.pos.x + rnd(6), r.e.pos.y + 8, r.e.pos.z + rnd(6)), v: new THREE.Vector3(-0.25 * 230 + rnd(9), 185 + rnd(9), 0.97 * 150 + rnd(9)), t: -0.35 * i, s: 0 }); } }
    for (let i = this.rockets.length - 1; i >= 0; i--) { const q = this.rockets[i]; if ((q.t += dt) < 0) continue; q.v.y -= 22 * dt; q.p.addScaledVector(q.v, dt); if ((q.s -= dt) <= 0) { q.s = 0.055; this.C._spawn?.('fire', q.p, rnd(3), rnd(3), rnd(3), 0.5, 5, 2); if (q.t < 6) this.C._spawn?.('foam', q.p, rnd(2), rnd(2), rnd(2), 2.6, 4, 12); } if (q.t > 13 || q.p.y < 5) this.rockets.splice(i, 1); }
  }

  begin(n) {
    if (n === 0) { this.thing('lava')?.reset?.(); if (!this.wing) { this.wing = this.C.spawnFriends?.(1, { bearing: -55, distance: 180, hold: 3, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } } this.after3(3.2, () => { this.kTo = 1; this.tell.boom?.(this.world(-8250, -2800, 100, _v), 1.4, 'rumbleUp'); this.once('t67Opens', 8, 0.2, 8); }); }
    else { this.kTo = 1; if (this.k < 0.6) this.k = 0.98; }
    if (n >= 1 && n <= 4 && !this.watch) { this.watch = this.stand([{ kind: 'missile', ...S(-6900, -5250), k: { name: 'Mountain battery', many: 'mountain batteries', tag: 'BATTERY', armour: 900, mslMin: 600, mslRange: 9000, mslEvery: this.pick({ easy: 9, normal: 6, hard: 4.5 }), score: 0 }, even: true }])[0]; if (this.watch) { this.sleep(this.watch); this.hide(this.watch); } }
    if (n >= 1 && n <= 2) this._group('A', A); if (n === 3) this._group('B', B); if (n === 4) this._group('D', D); if (n === 5) { if (this.watch) { this.sleep(this.watch); this.hide(this.watch); this.watch = null; } this._come(); }
    this.crossed = 0;
  }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player; this._wall(dt); this._meets(dt); this._salvos(dt, n <= 2 ? 'A' : n === 3 ? 'B' : 'D'); const d = this.at?.d ?? 9999;
    if (n === 0) { f.complete = this.pt > 7.5 && (Math.abs(d) < 4300 || this.pt > 17); return; }
    if (n === 1) { if (this.pt > 0.6) this.once('t67How', 8, 0, 8); if (this.pt > 9 && d > 0) this.once('w67You', 5, 0, 7); f.complete = d < -60 && this.pt > 1.5 && !P.dead; return; }
    if (n === 2) { const left = this._count('A'); if (this.pt > 0.3) this.once('a67Trucks', 9, 0, 9); f.total = 2; f.done = 2 - left; f.complete = left === 0; return; }
    if (n === 3) { const left = this._count('B'); f.total = 2; f.done = 2 - left; f.complete = left === 0; if (d > 60 && this.pt > 3) this.once('e67Back', 6, 0.3, 6); return; }
    if (n === 4) { const left = this._count('D'); f.total = 2; f.done = 2 - left; f.complete = left === 0; if (this.pt > 14) this.once('v67Smoke', 6, 0, 7); return; }
    this._clinker(dt);
  }

  // ---- Clinker: three in soot black. One after the other has him before him; whoever feels him on his tail dives for the wall, and it opens for him. He may follow: their gap stays open a moment longer. Or they come back out of the fire somewhere else
  _come() { if (this.aces.length) return; const c = S(-6700, -5400), list = this.come(3, 'ace', c.x, c.z, 900, S(-8600, -3300), { hold: 5, gap: 140, tough: this.pick({ easy: 1.35, normal: 1.9, hard: 2.2 }) }); this.aces = list.map((e, i) => { dress(this.C, e, i, { spoof: 0.12, flareAt: 0 }); return { e, i, full: e.maxHp, state: 'fight', t: -3 - 5 * i, tail: 0 }; }); this.after3(9, () => this.once('w67They', 6, 0, 7)); }
  _clinker(dt) {
    const f = this.facts, P = this.C.player, need = 3, max = this.pick({ easy: 80, normal: 110, hard: 130 }); let up = 0; f.total = need;
    for (const a of this.aces) {
      if (a.gone) continue; const e = a.e; if (!e.alive || e.hp < a.full * 0.42 || this.pt > max) { this._gone(a); continue; } up++; a.t += dt; const to = _v.copy(P.pos).sub(e.pos), l = to.length() || 1, behind = -(to.x * e.fwd.x + to.y * e.fwd.y + to.z * e.fwd.z) / l, on = behind > 0.75 && l < 1900 && (this.C.target === e && this.C.lock > 0.3 || l < 800); a.tail = on ? a.tail + dt : Math.max(0, a.tail - dt * 0.5);
      if (a.state === 'fight' && a.t > this.pick({ easy: 9, normal: 5, hard: 4 }) && (a.tail > 0.8 || a.t > 19)) this._dive(a);
    }
    f.done = Math.min(need, this.beat); f.complete = this.pt > 6 && (this.beat >= need || up === 0); if (f.complete && !this.bye) { this.bye = true; this.once('c67Bye', 9, 0, 7); for (const a of this.aces) if (!a.gone) this._gone(a, true); this.after3(1.5, () => { this.kTo = 0; }); }
  }
  _gone(a, sent = false) { a.gone = true; const e = a.e; if (!e.alive) { this.beat++; return; } const hurt = e.hp < a.full * 0.42; if (hurt) { this.beat++; if (!sent) this.tell.toast(['One of them has had it', 'Two of them out of it', 'All three'][Math.min(2, this.beat - 1)], 'good'); if (this.beat === 1) this.once('c67One', 7, 0.3, 7); } e.k = { ...e.k, own: undefined }; for (const q of this.C.missiles ?? []) if (q.alive && q.target === e) q.target = null; e.hp = Math.max(e.hp, a.full * 0.4); this.home(e, this.goal.x + 9000, this.goal.z - 14000); }
  // his way to the wall: where it opens for him, two seconds before he is there
  _dive(a) { const e = a.e, m = this.map(e.pos, _m), o = offSeam(m.x, m.z, _s), s = clamp(o.s + rnd(700), 420, LONG - 420), g = this.gaps.filter(g => !g.mine).sort((x, y) => (x.state === 'shut' ? 0 : 1) - (y.state === 'shut' ? 0 : 1) || this.near(y) - this.near(x))[0]; if (!g) return; a.state = 'dive'; a.t = 0; a.g = g; a.from = Math.sign(o.d) || 1; const far = Math.hypot(o.d, s - o.s) / 235; this._place(g, s, 30); g.v = 0; g.mine = a; g.t = Math.min(0, WARN[this.level] - Math.max(1.2, far - 1.5)); a.own = (C, e1, dt) => this._run(a, dt); e.k = { ...e.k, own: a.own }; if (!this.told8) { this.told8 = true; if (this.beat < 2) this.once('c67Knock', 7, 0.2, 4); this.tell.toast('He\'s diving for a gap: follow him', 'info'); } }
  _run(a, dt) {
    const e = a.e, C = this.C, g = a.g, q = seamAt(g.s, _s), side = -a.from, m = this.map(e.pos, _m), d = offSeam(m.x, m.z, _o).d; e.dist = e.pos.distanceTo(C.player.pos); let x, z, y;
    if (a.state === 'dive') { const k = Math.abs(d) > 500 ? -0.25 * Math.abs(d) : 420; x = q.x + q.nx * side * k; z = q.z + q.nz * side * k; y = 230; if (d * side > 90) { a.state = 'round'; a.t = 0; g.stay = g.t + this.pick({ easy: 6.5, normal: 5, hard: 4 }); g.mine = null; } }
    else { const u = a.t < 5 ? 2300 : 500; x = q.x + q.nx * side * u + q.nz * 900 * (a.i - 1); z = q.z + q.nz * side * u - q.nx * 900 * (a.i - 1); y = 520 + 120 * a.i; }
    const p = this.world(x, z, y, _w); p.y = Math.max(p.y, this.land(p.x, p.z) + 90); C._fly(e, p, e.turn * 1.5, 245, dt); if (a.state === 'dive' && a.t > 24) { g.mine = null; g.stay = 0; a.state = 'round'; a.t = 0; } if (a.state === 'round' && a.t > this.pick({ easy: 9, normal: 7, hard: 5.5 })) { a.state = 'fight'; a.t = 0; a.tail = 0; e.k = { ...e.k, own: undefined }; } C._wear(e);
  }
  driven(e) { if (this.aces.some(a => a.e === e)) { this.leaving.delete(e); return; } super.driven(e); }

  // ---- what the display shows: the gaps with what is left of them, when there is something behind the wall
  points(put, n) {
    const T = n === 1 ? -1 : n === 2 ? -1 : n === 3 ? 1 : n === 4 ? -1 : 0, side = this.side ?? 1, W = this.m.words; if (n <= 0) { const p = this.world(-8250, -2800, 0, _v); put(p.x, 260, p.z, 'The Seam'); return; }
    const need = n === 5 ? this.aces.some(a => !a.gone && (a.state === 'dive' || offSeam(this.map(a.e.pos, _a).x, _a.z, _s).d * side < 0)) : T !== side; if (!need || this.k < 0.5) return;
    for (const g of this.gaps) { if (g.state === 'shut' || this.near(g) > 5200) continue; const q = seamAt(g.s, _o), p = this.world(q.x, q.z, 0, _v), nm = 'Gap ' + (g.i + 1); W[nm] = g.state === 'warn' ? 'OPENING' : g.state === 'open' && !g.mine ? `OPEN ${Math.ceil(g.stay - g.t)}` : g.state === 'open' ? 'OPEN' : 'SHUT'; if (g.state === 'close') continue; put(p.x, 235, p.z, nm); }
  }
  rows() { return [['Rocket trucks', `${Math.min(6, this.felled3)} of 6`, Math.min(6, this.felled3) * 300], ['Through a gap', String(this.passes), Math.min(6, this.passes) * 200], ...(this.phase >= 5 ? [['Clinker beaten', `${this.beat} of 3`, this.beat * 500]] : []), ...(this.phase >= 4 && !this.burns ? [['Never burned', '', 600]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), passes: this.passes, burns: this.burns, felled3: this.felled3 }; }
  tellTest() { return `wall ${this.k.toFixed(1)} side ${this.side ?? 0} off ${Math.round(this.at?.d ?? 0)} gaps ${this.gaps.map(g => g.state[0] + Math.round(g.s)).join(' ')} passes ${this.passes} burns ${this.burns} aces ${this.aces.map(a => a.gone ? '-' : a.state[0] + Math.round(a.e.hp)).join(' ')}`; }
  release() { super.release(); if (this.C.landBetween === this.between1) this.C.landBetween = this.between0; this.c?.end?.(); this.c = null; this.thing('lava')?.reset?.(); for (const a of this.aces) if (a.e.alive) this.C.remove?.(a.e); this.aces.length = 0; const i = this.heat.spots.indexOf(this.spot); if (i >= 0) this.heat.spots.splice(i, 1); }
}
