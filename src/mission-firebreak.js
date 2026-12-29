// "Firebreak", the thirty-ninth: they burn the forest to burn what is in it, and the wind is toward Hundred Steps, where eight hundred people have climbed the temple. Drover has three flying boats. They scoop water out of the river, two loads
// each, and drop it on a line before the temple; but in the smoke they cannot see the line. So he flies it for them, low along the slope before the fire: where he has been a flare burns, and there the water falls. Eight pieces of line, and
// a fire that comes over the ridge at eight different paces. And whoever wants the forest to burn sends fighters after the flying boats.
// `Firebreak` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { at, p2, me, foe, clamp } from './mission-delta.js';
import { Veil, smooth } from './veil-kit.js';
import { behind, wantBehind } from './behind.js';
import { levelAt } from './areas/delta-shape.js';

const T = at('Hundred Steps'), LINE = -8450 + 9300, N = 8, STEP = 300, SEG = Array.from({ length: N }, (_, i) => ({ x: LINE + 40 * Math.sin(i * 1.7), z: (i - (N - 1) / 2) * STEP }));          // the line to be laid: metres from the temple; eight pieces from north to south
const FIRST = -6800 + 9300, FOOT = 190;          // where the fire stands as he comes, and where it is at the temple's foot
const SCOOP = [[-3420, 2900], [-3345, 3560]].map(q => p2(T(...q)));          // the reach of the Amber they scoop from
export const FIREBREAK = {
  id: 'firebreak', name: 'Firebreak', place: 'Hundred Steps', sky: 'dusk', kind: 'defence', act: 4, area: 'delta',
  blurb: 'The forest burns, and eight hundred people are on the temple.',
  medal: { name: 'Firebreak', text: 'Hold the fire before Hundred Steps.' },
  checkpoints: true, look: 'snow', words: { Now: 'NOW', Next: 'NEXT', 'Hundred Steps': 'TEMPLE' },
  brief: ['a49Brief1', 'd49Brief2', 'i49Brief3'],
  expect: 'Fly low over the marks on the line, before the fire gets there. Where you have been a flare burns for a minute, and Drover drops his water on it. Without a flare half of it falls beside. Take the pieces called Now and Next first, and keep the fighters off the flying boats.',
  suits: { by: 'turn', text: 'One that turns well: up and down one slope, again and again.' },
  lives: 4, leaks: 3, par: 330, ranks: { S: 13400, A: 11000, B: 8000, easy: { S: 10700, A: 9000, B: 6400 }, hard: { S: 16500, A: 12500, B: 9000 } },
  through: { one: 'The fire', many: 'fires', row: 'Fire at the steps', why: 'The fire reached the temple' }, whys: { drover: 'All three flying boats were lost' },
  hints: { leak: 'Mark the places the fire is nearest to: they are called "Now". One pass along the line can mark three.', drover: 'Look at the flying boats between two passes: the fighters come for them from the river side.', down: 'Do not go down into the flames: the line lies before them.' },
  goal: { island: 'Hundred Steps', reach: 1300 },
  start: { at: { ...T(900, 7300), y: 420, toward: T(-3200, 5200) } },
  calls: { leak: ['a49Steps', 'd49Steps'], lastLeak: 'a49Last', win: 'a49Win' },
  phases: [
    {
      goal: 'To Hundred Steps', plan: 'Go with Drover to Hundred Steps', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'After the flying boats, to the west', say: 'd49Go' },
      done: { toast: 'There is the fire', say: 'a49Fire' }, rest: 0,
    },
    {
      goal: 'Lay the line', plan: 'Mark the line, piece by piece, for the water', mood: 'boss',
      objective: { type: 'job' }, at: { ...T(-6600, 6300), y: 520, toward: T(-8400, 5100) },
      groups: [{ n: 2, at: 34, job: true, kind: 'fighter', toast: 'Fighters, after the flying boats' }, { n: 1, at: 92, kind: 'heavy', run: 11500, side: 60, height: 1300, hold: 6, toast: 'A bomber, for the temple itself' }, { n: 2, at: 128, job: true, kind: 'fighter', toast: 'Two more, out of the smoke' }],
      start: { toast: 'Fly low over the marks', say: 'd49Mark' },
      done: { toast: 'The line is closed', say: 'd49Closed' }, rest: 2,
    },
    {
      goal: 'Clear the sky', plan: 'Meet whoever lit it', mood: 'boss',
      objective: { type: 'destroyAll' }, at: { ...T(-8600, 6400), y: 900, toward: T(-6000, 4200) },
      groups: [{ n: 2, at: 1, kind: 'fighter', bearing: 25, distance: 6500, height: 1700, hold: 8 }, { n: 1, at: 8, kind: 'ace', bearing: -40, distance: 7000, height: 2100, hold: 8, toast: 'An ace, against the fire' }],
      start: { toast: 'Now those who lit it', say: 'i49Lit' },
      done: { toast: 'The sky is clear' },
    },
  ],
  plan: () => ({ centre: [3600, 300], span: 14500, aims: ['Hundred Steps', 'The line', 'Who lit it'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 420, name: 'Hundred Steps' }, look: { at: [300, 0], d: 0.9, yaw: -20, pitch: 30 } }, { t: 0.4, note: 'The fire', at: [FIRST - 500, 0], h: 400, storm: { at: [FIRST, 0], r: 1300, up: 0.05 } }],
    [{ t: 0.05, side: 'friend', units: { shape: 'cargo', n: 3, name: 'Drover', at: SCOOP[1], to: [SEG[2].x, SEG[2].z], h: 200 }, path: [SCOOP[1], [3200, 900], [SEG[2].x, SEG[2].z]], h: 260, draws: 5, look: { at: [2600, 0], d: 1.3, yaw: 25, pitch: 32 } }],
    [{ t: 0.05, ...me([p2(T(900, 7300)), [2600, 1900], [LINE, 1300], [LINE, -1300]], 260), draws: 4, look: { at: [LINE, 0], d: 0.8, yaw: -40, pitch: 34 } }, { t: 0.55, ...foe('fighter', 2, 'After Drover', p2(T(-5200, -2500)), [2600, -300], 900) }],
  ] }),
};

const BURNS = { easy: 75, normal: 55, hard: 34 };          // (seconds a flare burns: all eight in one pass, and a long wait after it, was no mission)
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), NAMES = ['Drover One', 'Drover Two', 'Drover Three'];
export class Firebreak extends Veil {
  constructor(...a) {
    super(...a); const w = this.was, pace = this.pick({ easy: 0.86, normal: 1, hard: 1.46 }); this.segs = SEG.map((s, i) => ({ ...s, i, wet: w?.wet?.[i] ?? 0, mark: 0, x0: FIRST - 80 * Math.abs(i - 3.5) + 120 * Math.sin(i * 2.9), fx: 0, k: 1, out: false, through: false, at: false, fires: null }));
    // each piece of the front has a pace of its own: the first is at the line after some two minutes, the last after four and a half
    const order = [3, 5, 1, 6, 2, 4, 0, 7], when = this.segs.map(s => 105 + 24 * order.indexOf(s.i)); this.segs.forEach((s, i) => { s.fx = s.x0; s.v = (s.x0 - s.x) / when[i] * pace; if (s.wet >= 1) { s.out = true; s.k = 0; } }); this.laid = w?.laid ?? 0; this.boats = []; this.lost = w?.lost ?? 0; this.marked = w?.marked ?? 0; this.hot = 0; this.sleeper = null; this.steps = w?.steps ?? 0; this.dusk = 0; wantBehind('ferry')?.catch?.(() => {}); this.puffs = 0;
  }
  spot(s, up = 0, out = new THREE.Vector3()) { this.here(s.x, s.z, 0, out); out.y = this.land(out.x, out.z) + up; return out; }
  begin(n) {
    if (!this.lit) { this.lit = true; this.thing('temple')?.people?.(1); this.thing('temple')?.lamps?.(1); this._light(); for (const [x, z, k] of [[FIRST + 420, -700, 0.9], [FIRST + 700, 250, 1.1], [FIRST + 380, 900, 0.8], [FIRST + 1100, -200, 1]]) { this.here(x, z, 0, _v); _v.y = this.land(_v.x, _v.z) + 2; this.C.scars?.columns?.add?.(_v, k, 1500, this.C.now - 160); } } if (!this.boats.length) this._boats(n); if (n >= 2) for (const b of this.boats) b.home = true; void n;
  }
  // ---- the fire: eight pieces of front, each some six flames wide, that walk to the line and die on it where it is wet
  _light() { const F = this.thing('fires'); if (!F) return; for (const s of this.segs) if (!s.out && !s.fires) s.fires = Array.from({ length: 7 }, (_, k) => { const z = s.z + (k - 3) * STEP / 7, q = this.map(this.here(s.fx, z, 0, _v), {}); const f = F.put({ x: q.x, z: q.z, y: this.land(_v.x, _v.z) - 6, wide: 34 + 10 * (k % 3), high: 38 + 16 * ((k * 5) % 3), smoke: k % 3 === 1 ? 3 : 0 }); f.k = 1; return { f, k, dz: z, back: ((k * 7) % 5) * 7 }; }); }
  // where the front stands at a flame: one line from piece to piece, not eight steps
  _x(s, k) { const u = (k - 3) / 7, o = this.segs[s.i + Math.sign(u)]; return s.fx + (o && !o.out && u ? (o.fx - s.fx) * Math.abs(u) : 0); }
  _front(dt) {
    const F = this.thing('fires'), run = this.phase === 1; if (F && !this.segs.some(s => s.fires)) this._light(); let near = 1e9;
    for (const s of this.segs) {
      if (s.out) { if (s.k > 0) { s.k = Math.max(0, s.k - dt / 5); if (s.fires) for (const q of s.fires) q.f.k = s.k; this._steam(s, dt, 0.5); } continue; }
      if (s.wet >= 1 && this.far(this.spot(s, 0, _w)) < 3800) this._mist(s, dt);          // (what is laid steams, low between the trees: one sees which pieces are done)
      if (run) s.fx -= s.v * dt * (s.through ? 1.25 : 1); else if (this.phase === 0) s.fx -= s.v * dt * 0.3;
      if (!s.through && s.fx <= s.x + 25) { if (s.wet >= 1) { s.out = true; this.once('d49Holds', 5, 0.3, 8); continue; } s.through = true; this.tell.toast('The fire is through the line', 'bad'); this.once('a49Through', 7, 0, 8); }
      if (s.through && s.wet >= 1) { s.out = true; this.tell.toast('It is out again', 'good'); continue; }
      if (!s.at && s.fx <= FOOT + 60) { s.at = true; s.fx = FOOT; s.v = 0; this.steps++; s.out = true; s.k = 1.2; this.tell.leaked(); if (this.facts.failed) return; }
      if (!s.wet && !s.through) near = Math.min(near, s.fx - s.x);
      if (s.fires && (s.move = (s.move ?? 0) - dt) <= 0) { s.move = 0.12; for (const q of s.fires) { const m = this.map(this.here(this._x(s, q.k) + q.back, q.dz, 0, _v), {}); q.f.x = m.x; q.f.z = m.z; q.f.y = this.land(_v.x, _v.z) - 6; q.f.k = 1; } }
      else if (!F && (s.st = (s.st ?? 0) - dt) <= 0) { s.st = 0.35; this.here(s.fx, s.z + (Math.random() - 0.5) * STEP, 0, _v); _v.y = this.land(_v.x, _v.z) + 6; if (this.far(_v) < 5000) this.smoke(_v, 2); }
    }
    this.near = near;
    // into the flames himself: it is hot down there; and through the smoke he sees little
    const P = this.C.player; if (P.dead) return; this.here(0, 0, 0, _w); const x = P.pos.x - _w.x, z = P.pos.z - _w.z, s = this.segs[Math.round(z / STEP + (N - 1) / 2)], h = P.pos.y - this.land(P.pos.x, P.pos.z);
    if (s && !s.out && Math.abs(x - s.fx - 40) < 90 && h < 62) { if ((this.hot -= dt) <= 0) { this.hot = 0.7; this.C._hurt?.(this.pick({ easy: 3, normal: 5, hard: 7 }), 'fire'); this.tell.toast('Too hot: not into the flames', 'bad'); } }
    if (s && !s.out && x > s.fx - 160 && x < s.fx + 700 && h < 520 && (this.puffT = (this.puffT ?? 0) - dt) <= 0) { this.puffT = 0.09; _v.copy(P.pos).addScaledVector(P.fwd, 90 + 160 * Math.random()); _v.x += (Math.random() - 0.5) * 90; _v.z += (Math.random() - 0.5) * 90; _v.y += (Math.random() - 0.5) * 50; this.C._spawn?.(Math.random() < 0.12 ? 'ember' : 'soot', _v, 9, 8, 4, 1.5, 16, 42); }
  }
  _mist(s, dt) { if ((s.mT = (s.mT ?? 0) - dt) > 0) return; s.mT = 0.5; this.here(s.x + (Math.random() - 0.5) * 50, s.z + (Math.random() - 0.5) * STEP, 0, _v); _v.y = this.land(_v.x, _v.z) + 5; const A = this.air; if (A) A.puff(_v.x, _v.y, _v.z, 5, 5 + 3 * Math.random(), 2, 7, 12, 50, 0.6, 0.3); else this.C._spawn?.('smoke', _v, 3, 6, 1, 4, 8, 26); }
  _steam(s, dt, k) { if ((s.sT = (s.sT ?? 0) - dt) > 0) return; s.sT = 0.16; this.here(s.fx + (Math.random() - 0.5) * 60, s.z + (Math.random() - 0.5) * STEP, 0, _v); _v.y = this.land(_v.x, _v.z) + 6; const A = this.air; if (A) A.puff(_v.x, _v.y, _v.z, 9, 14 + 8 * Math.random(), 3, 6, 14, 60 * k + 24, 0.8, 0.4); else this.C._spawn?.('smoke', _v, 4, 12, 2, 3, 8, 30); }

  // ---- he marks: low over a piece that is still dry
  _marks(dt) {
    const P = this.C.player; for (const s of this.segs) {
      if (s.mark > 0) { if (s.wet >= 1 || s.out) { s.mark = 0; continue; } if ((s.burn -= dt) <= 0 && !this.boats.some(b => b.to === s && b.f.alive && b.f.pos.distanceTo(this.spot(s, 0, _w)) < 2600)) { s.mark = 0; if (this.t > (this.outT ?? 0)) { this.outT = this.t + 14; this.tell.toast('A flare has burnt out: mark it again', 'bad'); } continue; } if ((s.bt = (s.bt ?? 0) - dt) <= 0) { s.bt = 0.08; this.spot(s, 16, _v); this.C._spawn?.('flare', _v, 0, 5, 0, 0.18, 22 + 7 * Math.random(), 25); if (Math.random() < 0.34) this.C._spawn?.('smoke', _v, 5, 17, 2, 5, 5, 30); }          // (its light and its smoke stand over the trees: seen from the other end of the line)
        continue; }
      if (s.wet >= 1 || s.out || P.dead) continue; this.spot(s, 0, _v); const dx = P.pos.x - _v.x, dz = P.pos.z - _v.z; if (Math.abs(dx) < 175 && Math.abs(dz) < STEP * 0.55 && P.pos.y - _v.y < 300) { s.mark = this.marked = this.marked + 1; s.burn = this.pick(BURNS); this.tell.toast('Marked', 'good'); this.tell.beep?.(880, 0.07, 0.08); if (this.marked === 1) this.once('d49See', 6, 0.2, 7); }
    }
  }
  // which piece the next water goes to: the ones he has marked, the most urgent first; or else, half of it beside, whichever the fire is nearest to
  _next(b) { let best = null, bs = 1e9; for (const s of this.segs) { if (s.wet >= 1 || s.out && !s.at || s.at || this.boats.some(o => o !== b && o.to === s && o.f.alive)) continue; const k = (s.fx - s.x) / Math.max(s.v, 0.1) - (s.mark ? 400 : 0) - (s.through ? 200 : 0); if (k < bs) { bs = k; best = s; } } return best; }

  // ---- three flying boats: scoop, over the ridge, two loads, and back
  _boats(n) {
    const C = this.C, list = C.spawnFriends?.(3 - this.lost, { aircraft: 'transport', bearing: 0, distance: 1500, hold: 999, quiet: true }) ?? [];
    list.forEach((f, i) => { f.name = NAMES[i]; f.tag = f.tagHit = null; f.after = 'none'; f.k = { ...f.k, burner: false, brain: 'bomber', roll: 0.8, bank: 0.7 }; f.hp = f.maxHp = this.pick({ easy: 620, normal: 480, hard: 330 }); f.turn = 0.3; f.flareT = 0; f.flared = 0; const b = { f, i, load: i === 0 ? 2 : 0, stage: i === 0 ? 'full' : 'back', to: null, s: 0, home: false, was: f.k }; f.pilot = (x, dt) => this._fly(b, dt);
      const p = n > 0 ? [2600 + 900 * i, 700 + 300 * i] : i === 0 ? [4400, 300] : [6200 + 700 * i, 1100]; this.here(p[0], p[1], 0, f.pos); f.pos.y = this.land(f.pos.x, f.pos.z) + 190; f.fwd.set(-1, 0, -0.2).normalize(); f.speed = 105; f.vel.copy(f.fwd).multiplyScalar(105); C._pose?.(f); this.boats.push(b); }); this.river = levelAt(SCOOP[0][0] - 9300, SCOOP[0][1] + 4200);
  }
  _fly(b, dt) {
    const C = this.C, f = b.f, P = C.player; f.dist = f.pos.distanceTo(P.pos); f.state = 'transit'; f.target = null; f.low = 60;
    let near = 1e9; for (const m of C.missiles) if (m.alive && m.target === f) near = Math.min(near, m.pos.distanceTo(f.pos)); if (near > 2400) f.flared = 0; else if ((f.flareT -= dt) <= 0 && near < 1300) { f.flareT = 2; f.flared++; C._flares?.(f.pos, f.vel, 1); }
    const go = (x, z, up, v, abs = false) => { this.here(x, z, 0, _v); const dx = _v.x - f.pos.x, dz = _v.z - f.pos.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, 700); let top = 0; if (!abs) for (const u of [0, 0.3, 0.6, 1, 1.5]) top = Math.max(top, this.land(f.pos.x + dx / d * s * u, f.pos.z + dz / d * s * u)); _w.set(f.pos.x + dx / d * s, abs ? up : top + up, f.pos.z + dz / d * s); C._fly(f, _w, 0.42, v, dt); C._wear(f); return d; };
    if (b.home) { go(9000, 2600, 420, 150); return; }
    const A = SCOOP[0], B = SCOOP[1], ux = (B[0] - A[0]), uz = (B[1] - A[1]), l = Math.hypot(ux, uz);
    if (b.stage === 'back') { const d = go(A[0] - ux / l * 900, A[1] - uz / l * 900, 130, 160); if (d < 330) b.stage = 'line'; }
    else if (b.stage === 'line') { this.here(A[0], A[1], 0, _w); const d = Math.hypot(_w.x - f.pos.x, _w.z - f.pos.z); go(A[0], A[1], this.river + 8 + d * 0.13, 105, true); if (d < 130) { b.stage = 'scoop'; b.s = 0; b.y0 = f.pos.y; b.x0 = f.pos.x - _w.x; b.z0 = f.pos.z - _w.z; } }
    else if (b.stage === 'scoop') { // (by hand along the water: white from both floats)
      b.s += 88 * dt; const k = smooth(0, 160, b.s); this.here(A[0] + ux / l * b.s, A[1] + uz / l * b.s, 0, _v); f.pos.set(_v.x + b.x0 * (1 - k), b.y0 + (this.river + 4.6 - b.y0) * k, _v.z + b.z0 * (1 - k)); f.fwd.set(ux / l, k < 1 ? -0.04 : 0.02, uz / l).normalize(); f.speed = 88; f.vel.copy(f.fwd).multiplyScalar(88); f.bank *= 0.9; C._pose?.(f); C._wear(f);
      if (k >= 1 && (b.sp = (b.sp ?? 0) - dt) <= 0) { b.sp = 0.05; for (const s of [-1, 1]) { _v.set(f.pos.x - uz / l * 4.6 * s, this.river + 0.8, f.pos.z + ux / l * 4.6 * s); C._spawn?.('foam', _v, ux / l * 20 - uz / l * s * 12, 8, uz / l * 20 + ux / l * s * 12, 1.6, 3, 15); } } if (b.s > l) { b.stage = 'full'; b.load = 2; if (b.i === 0) this.once('d49Full', 4, 0, 9); }
    } else if (b.stage === 'full') {
      if (!b.to || b.to.wet >= 1 || b.to.at) b.to = this._next(b); const s = b.to; if (!s) { go(LINE + 900 + 300 * b.i, 0, 420, 115); return; } const d = go(s.x, s.z, 95, d9(f, s, this) < 900 ? 100 : 158); if (d < 150) this._drop(b, s);
    }
    if (b.pours > 0) { b.pours -= dt; const Q = this.air; for (let i = 0; i < 2; i++) { _v.copy(f.pos).addScaledVector(f.fwd, -6 * i); _v.y -= 3; if (Q && (b.q = (b.q ?? 0) + 1) % 3 === 0) Q.puff(_v.x, _v.y, _v.z, f.vel.x * 0.55, -14, f.vel.z * 0.55, 2.6, 5, 26, 1, 0.5, 1); else C._spawn?.('foam', _v, f.vel.x * 0.6 + (Math.random() - 0.5) * 9, -16, f.vel.z * 0.6 + (Math.random() - 0.5) * 9, 1.8, 4, 17); } }
  }
  _drop(b, s) {
    b.pours = 1.7; b.load--; const whole = !!s.mark; this.after3(1.6, () => { const was = s.wet; s.wet = Math.min(1, s.wet + (whole ? 1 : 0.5)); if (s.wet >= 1 && was < 1) { this.laid++; s.mark = 0; this.tell.toast(`The line: ${this.laid} of ${N}`, 'good'); if (this.laid === 4) this.once('v49Half', 5, 0.4, 9); } else if (s.wet < 1) { this.tell.toast('Half of it fell beside: mark it', 'bad'); this.once('d49Blind', 6, 0.2, 8); } this._steam(s, 1, 1); }); b.to = null; if (b.load <= 0) b.stage = 'back';
  }

  // (somebody who sees only smoke for a while is shown the way again)
  send() { const n = this.level === 'hard' ? 3 : 2, q = T(-5400, -1800), D = this.boats.filter(b => b.f.alive && !b.home), prey = D[Math.floor(Math.random() * D.length)]?.f ?? null; const l = this.come(n, 'fighter', q.x + 1500 * Math.random(), q.z, 700, { x: LINE + 2200, z: 0 }, { hold: 7, prey }); this.once('v49Come', 6, 0, 8); return l.length; }
  through() { this.steps++; this.once('a49Bomb', 6, 0, 6); for (let i = 0; i < 4; i++) this.after3(0.3 * i, () => { this.here((Math.random() - 0.5) * 160, 120 + 60 * Math.random(), 0, _v); _v.y = this.land(_v.x, _v.z) + 4; this.C.groundBlast?.(_v, 1.5); }); }
  // the island too many: asleep in the Pool as he sets out (the Ferryman's own file: src/ferryman.js)
  _sleeper() {
    if (this.sleeper || this.phase !== 0 || this.noSleeper) return; const Q = behind('ferry'), C = this.C; if (!Q?.ferryman) return; try { const F = Q.ferryman(C), p = this.world(Q.BED.x, Q.BED.z, 0, _v); this.sleeper = F.send({ x: p.x, z: p.z, heading: Q.BED.heading, route: [], asleep: true, speed: 0, radio: false }); } catch (e) { this.noSleeper = true; console.warn('The island did not come:', e); }
  }
  step(dt, n, run) {
    const f = this.facts, P = this.C.player; this._sleeper(); this._front(dt); if (f.failed) return; this._marks(dt); let up = 0; for (const b of this.boats) if (b.f.alive) up++; else if (!b.gone) { b.gone = true; this.lost++; this.once('d49Lost', 7, 0, 8); }
    if (n === 0) { const d = this.far(this.here(LINE + 900, 700, 0, _v)); f.far = Math.max(0, d - 1500); f.complete = this.pt > 2 && d < 1500; if (this.pt > 5) this.once('v49Island', 5, 0, 12); }
    else if (n === 1) {
      if (this.sleeper && this.far(this.sleeper.pos) > 7000) { this.sleeper.clear?.(); this.sleeper = null; }
      f.total = N; f.done = this.laid; const open = this.segs.filter(s => s.wet < 1 && !s.at).length; f.complete = open === 0; if (up === 0) { f.failed = 'drover'; return; }
      if (this.near < 260 && this.pt > 20) this.once('i49Near', 6, 0, 8); if (this.pt > 60) this.once('a49People', 4, 0, 14);
    } void run; void P;
  }
  points(put, n) {
    if (n === 0) { this.here(LINE, 0, 0, _v); put(_v.x, this.land(_v.x, _v.z) + 120, _v.z, 'Hundred Steps'); const b = this.boats.find(b => b.f.alive); if (b) put(b.f.pos.x, b.f.pos.y + 8, b.f.pos.z, b.f.name); return; }
    if (n === 1) { const L = this.segs.filter(s => s.wet < 1 && !s.at && !s.mark).sort((a, b) => (a.fx - a.x) / a.v - (b.fx - b.x) / b.v); L.slice(0, 5).forEach((s, i) => { this.spot(s, 40, _v); put(_v.x, _v.y, _v.z, s.through || (s.fx - s.x) / Math.max(s.v, 0.1) < 40 ? 'Now' : i === 0 ? 'Next' : 'The line'); }); for (const b of this.boats) if (b.f.alive && b.f.hp < b.f.maxHp * 0.7) put(b.f.pos.x, b.f.pos.y + 8, b.f.pos.z, b.f.name); }
  }
  has(f) { return this.boats.some(b => b.f === f); } shot() { this.once('d49Hit', 6, 0, 7); }
  down(f) { if (this.has(f) && !this.boats.some(b => b.f.alive)) this.facts.failed = this.phase === 1 ? 'drover' : undefined; }
  rows() { const out = []; if (this.laid) out.push(['The line', `${this.laid} of ${N}`, this.laid * 350]); if (this.phase >= 1) out.push(['Flying boats left', `${3 - Math.min(3, this.lost)} of 3`, (3 - Math.min(3, this.lost)) * 500]); if (this.laid === N && !this.steps) out.push(['No fire at the steps', 'Yes', 1200]); return [...out, ...this.mercy()]; }
  keep() { return { ...super.keep(), wet: this.segs.map(s => (s.at ? 0 : s.wet)), laid: this.laid, lost: this.lost, marked: this.marked, steps: this.steps }; }
  tellTest() { return `laid ${this.laid} marks ${this.segs.map(s => (s.at ? 'X' : s.wet >= 1 ? 'w' : s.through ? 'T' : s.mark ? 'm' : '.')).join('')} fire ${this.segs.map(s => Math.round((s.fx - s.x) / 10)).join(',')} boats ${this.boats.map(b => (b.f.alive ? `${b.stage}${b.load}:${Math.round(b.f.hp)}` : 'x')).join(' ')}`; }
  release() { super.release(); for (const b of this.boats) { if (b.f.pilot) b.f.pilot = null; } this.boats.length = 0; this.thing('fires')?.clear?.(); this.thing('temple')?.people?.(0); if (this.sleeper) { this.sleeper.clear?.(); this.sleeper = null; } }
}
const d9 = (f, s, J) => { J.here(s.x, s.z, 0, _v); return Math.hypot(_v.x - f.pos.x, _v.z - f.pos.z); };
void clamp;
