// "Three Steps", the forty-fifth: the three dams of the Ladder light the Charter's factories, and four villages lie below them; the Charter would sooner blow them up than lose them. At dawn, with mist on the lakes, the charges on the crests go
// off one after another, and he hears the clock. Quiet, exact work with the gun alone: in over the water, level with the crest, for whatever misses there flies on over the valley, and whatever is aimed down goes into the wall. The First Step: only
// the boxes. The Second: whoever fires them sits in a launch on the lake, in the mist, and shows a lamp before each one. The Third: he hangs in a helicopter close before the wall. Then two bombers for the wall itself, and missiles at last.
// `Steps` runs it. No page in it: it runs in Node. Where the walls and boxes are: src/areas/peaks-dams-plan.js; what is seen of them: src/areas/peaks-dams.js.
import * as THREE from 'three';
import { High, at, p2, me, foe, clamp } from './peak-kit.js';
import { damOf, onDam, outOf, arcOf, thickAt, chargesOf, damTop, LAKES } from './areas/peaks-dams-plan.js';
import { SFX } from './sounds.js';

const T = at('Third Step'), on = (n, u, v, d = 0) => { const q = onDam(damOf(n), u, v, d); return T(q[0], q[2], q[1]); }, ORDER = [1, 2, 3];
export const STEPS = {
  id: 'three-steps', name: 'Three Steps', place: 'The Ladder', sky: 'lakemist', hour: 'Dawn', kind: 'defence', act: 5, area: 'peaks',
  blurb: 'Three dams, a clock, and nothing but the gun.',
  medal: { name: 'Three Steps', text: 'Keep the three dams standing.' },
  checkpoints: true, words: { Next: 'NEXT', 'Firing post': 'POST', 'A lamp on the water': 'LAMP' },
  brief: ['a55Brief1', 'v55Brief2', 'a55Brief3'],
  expect: 'The gun alone. Come in low over the lake, level with the top of the wall, and shoot the box called Next: what misses flies on over the valley. Never aim down at a wall. The numbers count down to the next charge.',
  suits: { by: 'gun', text: 'One with a good gun, and steady when it\'s slow.' },
  lives: 4, leaks: 6, par: 330, ranks: { S: 11600, A: 9600, B: 6800, easy: { S: 9200, A: 7600, B: 5400 }, hard: { S: 15000, A: 12200, B: 8800 } },
  through: { one: 'The wall', many: 'blows', did: 'has taken a blow', row: 'Blows to the walls', why: 'A wall gave way' },
  hints: { leak: 'Fly in from the lake side, not from the valley, and level with the crest. One box in each run is enough. At the Second Step look for the lamp on the lake: without him nothing goes off any more.', down: 'Climb out over the valley after each run, and turn above the walls.' },
  goal: { island: 'Third Step', reach: 900 },
  start: { at: { ...T(6640, 13780), y: 1300, toward: T(8330, 10500) } },
  calls: { leak: [null], lastLeak: 'a55Last', win: 'a55Win' },
  phases: [
    {
      goal: 'First Step: the charges', plan: 'Shoot the charges off the First Step, with the gun', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Over the wall, back over the lake', say: 'a55Go' },
      tips: [{ at: 14, toast: 'Gun only. Level with the crest' }],
      done: { toast: 'The First Step stands', say: 'a55One' }, rest: 0,
    },
    {
      goal: 'Second Step: the launch', plan: 'Find who fires them on the second lake', mood: 'low',
      objective: { type: 'job' }, at: { ...T(9730, 7000), y: 1420, toward: T(9610, 5000) },
      groups: [{ n: 2, at: 46, kind: 'fighter', bearing: 20, distance: 6500, height: 500, hold: 8, toast: 'Two fighters, over the ridge' }],
      start: { toast: 'He\'s on the lake: look for a lamp', say: 'v55Boat' },
      done: { toast: 'The Second Step stands', say: 'a55Two' }, rest: 0,
    },
    {
      goal: 'Third Step: along the wall', plan: 'The helicopter before the Third Step: along the wall, not at it', mood: 'boss',
      objective: { type: 'job' }, at: { ...T(9080, 1600), y: 1640, toward: T(9180, -1500) },
      groups: [{ n: 2, at: 34, kind: 'fighter', bearing: -30, distance: 6500, height: 500, hold: 8, toast: 'Two more fighters' }],
      start: { toast: 'Along the wall, never at it', say: 'v55Wasp' },
      done: { toast: 'The Third Step stands', say: 'a55Three' }, rest: 1,
    },
    {
      goal: 'Stop the bombers', plan: 'Stop two bombers over the lake', mood: 'boss',
      objective: { type: 'job' }, at: { ...T(9300, -2600), y: 1900, toward: T(9850, -8000) },
      start: { toast: 'Missiles are free again', say: 'a55Free' },
    },
  ],
  plan: () => ({ centre: [-250, 6200], span: 19500, aims: ['0.0', '1.0', '1.2|2.0', '2.1'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(T(8420, 10150)), r: 420, name: 'First Step' }, look: { at: p2(T(8420, 10100)), d: 0.62, yaw: -25, pitch: 44 } }, { t: 0.2, ...me([p2(T(6640, 13780)), p2(T(8380, 10500)), p2(T(8900, 8600)), p2(T(8420, 10100))], 1100) }],
    [{ t: 0, side: 'goal', ring: { at: p2(T(9600, 4550)), r: 420, name: 'Second Step' }, look: { at: p2(T(9560, 4300)), d: 0.62, yaw: -6, pitch: 46 } }, { t: 0.35, side: 'foe', units: { shape: 'cargo', n: 1, name: 'A launch, in the mist', at: p2(T(9450, 3300)), to: p2(T(9500, 3900)), h: 10, still: 1 } }, { t: 0.6, side: 'goal', ring: { at: p2(T(9200, -1840)), r: 460, name: 'Third Step' } }],
    [{ t: 0, ...foe('heli', 1, 'Before the wall', p2(T(8990, -1700)), p2(T(9400, -1700)), 1470), look: { at: p2(T(9200, -1700)), d: 0.62, yaw: 0, pitch: 44 } }, { t: 0.5, ...foe('heavy', 2, 'For the wall', p2(T(9780, -5000)), p2(T(9250, -2200)), 2500) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const MANY = { easy: [4, 3, 3], normal: [5, 4, 4], hard: [6, 5, 5] }, FIRST = { easy: [70, 62, 62], normal: [58, 50, 50], hard: [48, 40, 40] }, EVERY = { easy: 38, normal: 28, hard: 21 };          // (charges on each wall; seconds to the first; and from one to the next)
export class Steps extends High {
  constructor(...a) { super(...a); const w = this.was; this.taken = w?.taken ?? 0; this.off = w?.off ?? 0; this.scratch = w?.scratch ?? 0; this.boxes = []; this.rounds = 0; this.tick = 0; this.boat = null; this.wasp = null; this.fly = (C, e, dt) => this._hang(e, dt); this.posts = w?.posts ?? 0; this.big = []; this.clean = w?.clean ?? true; }
  get dams() { return this.thing('dams'); }
  crest(n, u, v, d = 0, out = new THREE.Vector3()) { const q = on(n, u, v, d); return this.here(q.x, q.z, q.y, out); }
  // (taken up again from a checkpoint, the part before it is told once more for a moment: that one is over)
  begin(n, run) {
    this.idle = !!run?.resumed && !run.st; if (this.idle) return; if (n < 3) this.lay(ORDER[n], n); if (n === 1) this._launch(); if (n === 2) this._wasp(); if (n === 3) this._bombers();
  }
  // ---- the charges: a box each on the crest, no missile takes it (`shy`)
  lay(n, k) {
    const D = damOf(n), L = chargesOf(D, this.pick(MANY)[k]), t0 = this.pick(FIRST)[k], every = this.pick(EVERY); for (const b of this.boxes) if (b.r.e.alive) this.C.remove?.(b.r.e);
    const put = this.stand(L.map(q => ({ kind: 'fuel', as: 'charge', ...T(q.x, q.z), y: q.y, even: true, k: { id: 'charge', name: 'Charge', many: 'charges', tag: 'CHARGE', armour: this.pick({ easy: 14, normal: 20, hard: 28 }), radius: 9, size: 0.7, aim: 0, burn: 0, blast: 0, chain: 0, score: 0, shy: () => 0 } })));
    // (they go off from the one bank to the other, so that he knows which comes next)
    this.boxes = L.map((q, i) => ({ ...q, i, r: put[i], t: t0 + every * i, state: 'set' })); for (const b of this.boxes) this.dams?.charge(n, b.k, true); this.n = n; this.said5 = false;
  }
  _boxes(dt) {
    let next = null, left = 0; for (const b of this.boxes) {
      if (b.state !== 'set') continue; if (!b.r.e.alive) { this._took(b); continue; } if (this.pt >= b.t && !this.C.player.dead) { this._blow(b); if (this.facts.failed) return; continue; } left++; if (!next || b.t < next.t) next = b;
    }
    this.next = next; const s = next ? next.t - this.pt : null; this.facts.left = s ?? undefined; if (!next) return left;
    // the clock: a dry tick every second, two in the last ten, and a high one in the last three
    this.tick -= dt; if (this.tick <= 0 && !this.C.player.dead) { this.tick = s < 3 ? 0.25 : s < 10 ? 0.5 : 1; this._tick(s); } return left;
  }
  _tick(s) { if (SFX.bombClock && s >= 3) this.tell.boom?.(this.C.player.pos, s < 10 ? 0.75 : 0.45, 'bombClock'); else this.tell.beep?.(s < 3 ? 1760 : s < 10 ? 1320 : 1100, 0.025, s < 10 ? 0.09 : 0.05, 'square'); }
  _took(b) {
    b.state = 'out'; b.r.dead = true; this.taken++; this.dams?.charge(this.n, b.k, false); const p = b.r.e.pos; for (let i = 0; i < 7; i++) this.C._spawn?.('spark', p, (Math.random() - 0.5) * 40, 10 + 20 * Math.random(), (Math.random() - 0.5) * 40, 0.9, 1.6, 0.4); this.smoke(p, 0.6, 5); if (this.taken === 1) this.once('a55First', 6, 0.3, 7); }
  _blow(b) {
    b.state = 'off'; this.off++; this.dams?.charge(this.n, b.k, false); const p = _v.copy(b.r.e.pos); if (b.r.e.alive) { b.r.dead = true; this.C.remove?.(b.r.e); } p.y -= 5; this.C.groundBlast?.(p, 2.6); this.C.explode?.(p, 1.6); this.tell.boom?.(p, 1, SFX.crestBlast ? 'crestBlast' : 'bigBoom');
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283; _w.set(p.x + Math.cos(a) * 6, p.y + 3, p.z + Math.sin(a) * 6); this.C._spawn?.(i % 3 ? 'smoke' : 'soot', _w, Math.cos(a) * 16, 14 + 26 * Math.random(), Math.sin(a) * 16, 3.4, 6, 34); }
    this.scar(p); this.once('w55Blast', 6, 0.8, 7); this.tell.leaked(); }
  scar(p) { this.C.scars?.columns?.add?.(_w.copy(p), 0.45, 80, this.C.now); }
  // ---- nothing may hit the walls: every round and every missile of his that ends in one
  _walls() {
    const C = this.C, D = damOf(this.phase === 3 ? 3 : this.n ?? 1), P = C.player, m = this.map(P.pos); if (Math.abs(m.x - D.x) > 2600 || Math.abs(m.z - D.z) > 2600) return;
    for (const t of C.tracers?.items ?? []) { if (!t.alive || t.foe || t.by || t.pos.y > D.crest - 2) continue; const q = this.map(t.pos), top = damTop(q.x, q.z); if (!top || t.pos.y > top - 2.5) continue; t.alive = false; this._struck(1, t.pos); }
    for (const w of C.missiles ?? []) { if (!w.alive || !w.mine || w.pos.y > D.crest) continue; const q = this.map(w.pos), top = damTop(q.x, q.z); if (top && w.pos.y < top - 2) { w.alive = false; C.groundBlast?.(w.pos, 1); this._struck(99, w.pos); } }
  }
  _struck(k, p) {
    if (this.phase > 3) return; this.rounds += k; if ((this.chipT ?? 0) < this.t) { this.chipT = this.t + 0.05; this.C._spawn?.('smoke', p, 0, 3, 0, 1.2, 2, 9); } const most = this.pick({ easy: 36, normal: 24, hard: 15 });
    if (this.rounds >= most * 0.34 && (this.warnT ?? 0) < this.t) { this.warnT = this.t + 9; this.tell.toast('Not at the wall!', 'bad'); this.once('a55Wall', 7, 0, 6); } if (this.rounds >= most) { this.rounds = 0; this.scratch++; this.clean = false; this.tell.leaked(); }
  }
  // ---- the launch on the second lake, in the mist: it lies still, moves on after each charge, and shows a lamp six seconds before the next
  _launch() {
    const D = damOf(2), L = LAKES.find(l => l.n === 2), way = [[9300, 3800], [9620, 3500], [9420, 2950], [9180, 3250], [9350, 2600], [9050, 2350]]; this.way = way; this.boat = { x: way[0][0], z: way[0][1], h: 0.6, to: 0, lamp: 0, seen: false, y: L.level }; const q = T(this.boat.x, this.boat.z);
    this.boat.r = this.stand([{ kind: 'fuel', as: 'launch', ...q, y: L.level, even: true, k: { id: 'launch', name: 'Firing post', many: 'launches', tag: 'POST', armour: this.pick({ easy: 34, normal: 46, hard: 60 }), radius: 12, size: 0.9, aim: 2.5, burn: 8, blast: 1.2, chain: 0, score: 0, shy: () => 0 } }])[0]; void D;
  }
  _row(dt) {
    const B = this.boat; if (!B || B.r.dead) return; const e = B.r.e; if (!e.alive) { B.r.dead = true; this.posts++; this.dams?.boat(); this.tell.toast('The firing post is gone', 'good'); this.once('a55Boat', 7, 0, 8); this.facts.said = true;      /* (at once, and in place of the plain call: with the post gone the part is over, and three lines in a row made the next part's first words 12 s late) */ for (const b of this.boxes) if (b.state === 'set') { b.state = 'still'; } return; }
    const w = this.way[B.to % this.way.length], dx = w[0] - B.x, dz = w[1] - B.z, d = Math.hypot(dx, dz), s = this.next ? this.next.t - this.pt : 99; if (d > 14) { const v = Math.min(13, d * 0.25) * (B.seen ? 1.4 : 1); B.x += dx / d * v * dt; B.z += dz / d * v * dt; const a = Math.atan2(dx, dz); B.h += clamp(Math.atan2(Math.sin(a - B.h), Math.cos(a - B.h)), -0.5 * dt, 0.5 * dt); } if (this.offWas !== this.off) { if (this.offWas != null) B.to++; this.offWas = this.off; }
    this.world(B.x, B.z, B.y + 2.5, e.pos); e.base = B.y; e.gx = e.pos.x; this.dams?.boat(B.x, B.y, B.z, B.h); const near = this.far(e.pos); B.lamp = s < 6 || B.seen ? 1 : 0; if (!B.seen && (near < 1500 || B.lamp && near < 6500 || this.off - (this.off0 ??= this.off) > 0)) { B.seen = true; this.tell.toast(near < 1500 ? 'There: a launch on the water' : 'A lamp, on the lake', 'good'); this.once('e55Boat', 6, 1.2, 7); } if (this.pt > 24) this.once('v55Lamp', 6, 0, 9);
  }
  // ---- the helicopter before the third wall: along it and back, sixty metres down, as near to it as its rotor lets it
  _wasp() {
    const p = this.crest(3, -150, 60, 40, _v), e = this.C.spawnHelis?.({ n: 1, x: p.x, z: p.z, hold: 99, armed: false })?.[0]; if (!e) return; e.k = { ...e.k, name: 'Firing post', tag: 'POST', armour: 60, own: this.fly, shy: () => 0, flareAt: 0, evade: false }; e.hp = e.maxHp = this.pick({ easy: 34, normal: 46, hard: 62 }); this.wasp = { e, u: -150, way: 1, d: 46, dead: false }; e.pos.copy(p);
  }
  _hang(e, dt) {
    const W = this.wasp, D = damOf(3), P = this.C.player; if (!W) return; const scare = e.pos.distanceTo(P.pos) < 700, v = (scare ? 30 : 17) * this.pick({ easy: 0.8, normal: 1, hard: 1.2 }); W.u += W.way * v * dt; if (Math.abs(W.u) > D.half * 0.74) { W.way = -Math.sign(W.u); W.u = clamp(W.u, -D.half * 0.74, D.half * 0.74); } W.d = 44 + 22 * Math.sin(this.t * 0.33);
    const q = outOf(D, W.u, arcOf(D, W.u) + thickAt(D, W.d) + 26), p = this.world(q[0], q[1], D.crest - W.d, _v), n = outOf(D, W.u + W.way * 20, arcOf(D, W.u + W.way * 20) + thickAt(D, W.d) + 26); e.vel.set((n[0] - q[0]) / 20 * v, 0, (n[1] - q[1]) / 20 * v); e.pos.copy(p); e.speed = v; e.dist = p.distanceTo(P.pos); const h = Math.atan2(-e.vel.x, -e.vel.z); W.h = W.h == null ? h : W.h + clamp(Math.atan2(Math.sin(h - W.h), Math.cos(h - W.h)), -1.4 * dt, 1.4 * dt); e.fwd.set(-Math.sin(W.h), 0, -Math.cos(W.h)); e.quat.setFromEuler(_e.set(-0.08, W.h, 0)); this.C._wear?.(e); if (e.wing) { e.wing.land = 0; }
  }
  _bee() { const W = this.wasp; if (!W || W.dead) return; if (!W.e.alive) { W.dead = true; this.posts++; this.tell.toast('The last firing post is gone', 'good'); this.once('w55Bee', 6, 0.5, 7); for (const b of this.boxes) if (b.state === 'set') b.state = 'still'; } }
  // ---- two bombers, down out of the glacier's valley, for the wall itself
  _bombers() { const n = this.pick({ easy: 2, normal: 2, hard: 3 }), g = { x: 0, z: 0 }; this.big = this.come(n, 'heavy', 650, -11800, 650, g, { hold: 6, gap: 170 }); this.come(this.pick({ easy: 0, normal: 1, hard: 2 }), 'fighter', 900, -12600, 900, g, { hold: 8 }); for (const e of this.big) { e.k = { ...e.k, own: (C, x, dt) => this._bomb(x, dt) }; e.i = this.big.indexOf(e); e.hp = e.maxHp = Math.round(e.maxHp * this.pick({ easy: 0.7, normal: 0.85, hard: 1 })); } this.once('v55Bombers', 7, 2.5, 9); }
  _bomb(e, dt) { const C = this.C, p = this.here(e.i * 60 - 60, 40, 0, _v), d = this.far(p, e.pos), to = _w.set(p.x, Math.max(1530 + 90 + Math.min(900, Math.max(0, d - 700) * 0.12), this.land(e.pos.x + e.fwd.x * 900, e.pos.z + e.fwd.z * 900) + 260), p.z); e.dist = e.pos.distanceTo(C.player.pos); e.state = 'transit'; C._fly(e, to, 0.34, this.pick({ easy: 104, normal: 118, hard: 132 }), dt); C._wear(e); if (d < 330 && !e.gone9) { e.gone9 = true; this._drop(e); } }
  _drop(e) { for (let i = 0; i < 3; i++) this.after3(0.9 + i * 0.35, () => { this.crest(3, (i - 1) * 40, 8, 0, _v); this.C.groundBlast?.(_v, 2.4); this.C.explode?.(_v, 1.5); if (!i) this.tell.boom?.(_v, 1, SFX.crestBlast ? 'crestBlast' : 'bigBoom'); }); this.after3(1.2, () => { this.tell.leaked(); if (!this.facts.failed) this.tell.leaked(); }); this.home(e, 9000, 9000); e.k = { ...e.k, own: undefined }; }
  // the lamps of the boxes and the one on the lake: the next charge's beats with the clock
  glow(S, cam, now) {
    for (const b of this.boxes) { if (b.state !== 'set' && b.state !== 'still') continue; const nx = b === this.next, s = nx ? b.t - this.pt : 99, on = b.state === 'still' ? 0.12 : nx ? ((now * (s < 10 ? 2 : 1)) % 1 < 0.45 ? 1 : 0.15) : 0.4, p = _v.copy(b.r.e.pos), d = p.distanceTo(cam); p.y += 3; if (d > 7000) continue; S.add(p, Math.max(1.1, d * 0.0026) * (nx ? 1.6 : 1), 9 * on, 0.9 * on, 0.4 * on, 0, 0, 0); }
    const B = this.boat; if (B && !B.r.dead && B.lamp) { const p = _v.copy(B.r.e.pos), d = p.distanceTo(cam); p.y += 7; S.add(p, Math.max(1.6, d * 0.0042), 11, 8.6, 4.4, 0, 0, 0); }
  }
  step(dt, n) {
    if (this.idle) return; const f = this.facts, P = this.C.player; this._walls(); if (f.failed) return;
    if (n < 3) {
      const left = this._boxes(dt); if (f.failed) return; if (n === 1) this._row(dt); if (n === 2) { f.said = false; this._bee(); } f.total = this.boxes.length; f.done = this.boxes.filter(b => b.state !== 'set').length; const live = this.boxes.some(b => b.state === 'set'); f.complete = !live && this.pt > 1; if (!live) f.left = undefined;
      if (n === 0 && this.pt > 9) this.once('v55Clock', 5, 0, 10); if (n === 1 && this.pt > 50) this.once('w55Jets', 4, 0, 9); if (n === 2 && this.pt > 13) this.once('a55Along', 6, 0, 8); if (n === 2 && this.wasp && !this.wasp.dead && this.wasp.e.dist < 900) this.once('e55Heli', 5, 0, 6); if (n === 0 && this.off === 0 && this.taken >= 2) this.once('w55Neat', 4, 0, 8); void left; void P;
    } else { const up = this.up(this.big.filter(e => !this.leaving.has(e))); f.total = this.big.length; f.done = this.big.length - up; f.complete = up === 0 && this.pt > 4 && this.timers.length === 0; const near = Math.min(...this.big.filter(e => e.alive && !this.leaving.has(e)).map(e => this.far(e.pos, this.here(0, 0, 0, _w))), 1e9); f.far = near < 1e8 ? near : undefined; }
  }
  points(put, n) {
    if (this.idle) return; if (n > 2) { for (const e of this.big) if (e.alive && !this.leaving.has(e)) put(e.pos.x, e.pos.y, e.pos.z, 'Bomber'); return; } const X = this.next; if (X) put(X.r.e.pos.x, X.r.e.pos.y + 2, X.r.e.pos.z, 'Next');
    const B = this.boat, W = this.wasp; if (n === 1 && B && !B.r.dead && B.seen) put(B.r.e.pos.x, B.r.e.pos.y + 6, B.r.e.pos.z, 'Firing post'); if (n === 2 && W && !W.dead) put(W.e.pos.x, W.e.pos.y, W.e.pos.z, 'Firing post');
  }
  has(e) { return this.big.includes(e) || this.wasp?.e === e; }
  rows() { const out = [['Charges shot off', String(this.taken), this.taken * 350]]; if (this.posts) out.push(['Firing posts', `${this.posts} of 2`, this.posts * 900]); if (this.phase >= 2 && this.clean) out.push(['Not a scratch on the walls', 'Yes', 1500]); return [...out, ...this.mercy()]; }
  keep() { return { ...super.keep(), taken: this.taken, off: this.off, scratch: this.scratch, posts: this.posts, clean: this.clean }; }
  tellTest() { const s = this.next ? Math.round(this.next.t - this.pt) : '-'; return `boxes ${this.boxes.map(b => ({ set: 'o', out: '.', off: 'X', still: '-' })[b.state]).join('')} next ${s} took ${this.taken} off ${this.off} rounds ${this.rounds} scratch ${this.scratch}${this.boat ? ` boat ${this.boat.seen} ${Math.round(this.boat.r.e.hp)}` : ''}${this.wasp ? ` wasp ${Math.round(this.wasp.e.hp)}` : ''} big ${this.big.map(e => (e.alive ? Math.round(this.far(e.pos, this.here(0, 0, 0, _w))) : 'x')).join(',')}`; }
  release() { super.release(); this.dams?.reset(); if (this.wasp?.e.alive) this.C.remove?.(this.wasp.e); for (const e of this.big) if (e.alive) this.C.remove?.(e); this.boxes.length = 0; }
}
