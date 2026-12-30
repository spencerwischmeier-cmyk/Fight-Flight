// "Falling Weather", the fifty-ninth: an ash sunset, the sun a red coin, and the big gun behind the ridge tries itself out, on the Morrow. Lumps of molten rock as big as houses come over from the Hearth, slow, tumbling, each with a mile of smoke behind it. He
// breaks one up, it comes apart in three, and one of the three is still coming (it is marked; the others make fountains in the sea). Half way he looks over the rim, while it loads: now he sees what it is, and it looks back, and fires over his head; that one he has
// to run down from behind, all the way home. The last is no rock but a hill, with five cracks that glow, and it comes apart one crack at a time.   `Falling` runs it. The rocks: src/bellows-fire.js (`lumps`). No page in it: it runs in Node.
import * as THREE from 'three';
import { game } from './game.js';
import { Holm, at, p2, me, clamp, rnd, smooth } from './mission-holm.js';
import { behind, wantBehind } from './behind.js';
import { lumps } from './bellows-fire.js';

const S = at('Hissing Bay'), SHIP = [2700, 9300], GUN = [5600, -6200], RIM = [5450, -3650], T = 62;          // (the Morrow; the Bellows; where one looks over the wall; seconds a rock takes from the one to the other)
const MOUTH = [5400, 860, -5700], ROCK = { id: 'rock', name: 'Rock', many: 'rocks', tag: 'ROCK', aim: 0, burn: 0.05, blast: 0.2, chain: 0, chainHit: 0, gunRange: 0, flakRange: 0, mslRange: 0, size: 2 }, POOL = 9, HILL = 215;
export const FALLING = {
  id: 'falling-weather', name: 'Falling Weather', place: 'Over the Morrow', sky: 'ashglow', hour: 'Sunset, through ash', kind: 'defence', act: 6, area: 'fire',
  blurb: 'Rocks as big as houses, and all of them are meant for the Morrow.',
  medal: { name: 'Falling Weather', text: 'Keep the rocks off the Morrow.' },
  checkpoints: true, words: { 'Rock': 'ROCK', 'This one hits': 'THIS ONE HITS', 'The rim': 'LOOK IN HERE', 'The big one': 'THE BIG ONE' },
  brief: ['a69Brief1', 'v69Brief2', 'a69Brief3'],
  expect: 'Meet each rock early and shoot it till it breaks. One piece keeps coming: it\'s marked. Get that one too. The rest just fall in the sea.',
  suits: { by: 'missiles', text: 'Something quick, with plenty of missiles.' },
  ship: { ...S(...SHIP), toward: S(-600, 11200), speed: 7 },
  lives: 5, leaks: 6, par: 330, ranks: { S: 10800, A: 8400, B: 5200, easy: { S: 8400, A: 6600, B: 4200 }, hard: { S: 13200, A: 10200, B: 6400 } },
  through: { one: 'A rock', many: 'rocks', row: 'Rocks', why: 'The Morrow was hit too often' },
  hints: { leak: 'Meet them far out, over the land. Then there\'s time for the piece that\'s left.', down: 'Don\'t fly into the smoke right behind a rock. Come at it from the side.' },
  goal: { island: 'Hissing Bay', reach: 16000 },
  start: { at: { ...S(2500, 7600), y: 900, toward: S(4600, -2500) } },
  calls: { lastLeak: 'a69Hit2', win: 'a69Win' },
  phases: [
    { goal: 'Break them up', plan: 'Break up the rocks before they land', mood: null, objective: { type: 'job' }, start: { toast: 'A rock as big as a house', say: 'a69Go' }, done: { toast: 'They\'re loading. Go look' }, rest: 0 },
    { goal: 'Look over the rim', plan: 'Look over the rim while it loads', mood: null, objective: { type: 'job' }, at: { ...S(3600, 3600), y: 900, toward: S(5450, -3650) }, start: { say: 'a69Rim' }, rest: 0 },
    { goal: 'Run it down', plan: false, mood: 'boss', objective: { type: 'job' }, at: { ...S(4900, -1500), y: 1100, toward: S(2700, 9300) }, start: { toast: 'After it! Run it down' }, done: { toast: 'Got it. Here come the rest' }, rest: 0 },
    { goal: 'Keep them off her', plan: 'Keep the rest off the Morrow', mood: 'boss', objective: { type: 'job' }, at: { ...S(3000, 6800), y: 900, toward: S(4600, -2500) }, start: { say: 'a69Guns' }, rest: 0 },
    { goal: 'The big one', plan: 'Break the last one, crack by crack', mood: 'boss', objective: { type: 'job' }, at: { ...S(3000, 6400), y: 1100, toward: S(4600, -2500) }, start: { toast: 'That one\'s a hill' }, done: { toast: 'It\'s raining gravel' }, rest: 0 },
    { goal: 'Stand clear', plan: false, mood: null, objective: { type: 'job' }, at: { ...S(3000, 6400), y: 1100, toward: S(4600, -2500) }, rest: 0 },
  ],
  plan: () => ({ centre: p2(S(4200, 1800)), span: 19500, aims: ['0.0', '1.0', '2.0', '2.1'], lines: [
    [{ t: 0, side: 'foe', path: [p2(S(...GUN)), p2(S(4300, 1500)), p2(S(...SHIP))], h: 1500, units: { shape: 'missile', n: 1, name: 'A rock', at: p2(S(...GUN)), to: p2(S(...SHIP)), h: 1500 }, look: { at: p2(S(3600, 4000)), d: 1.2, yaw: -22, pitch: 28 } }],
    [{ t: 0.1, side: 'goal', ring: { at: p2(S(...GUN)), r: 1600, name: 'The Hearth' }, look: { at: p2(S(5000, -4000)), d: 0.9, yaw: 16, pitch: 30 } }, { t: 0.3, ...me([p2(S(3600, 3600)), p2(S(...RIM))], 950) }],
    [{ t: 0, side: 'mine', ring: { at: p2(S(...SHIP)), r: 900, name: 'The Morrow' }, look: { at: p2(S(2700, 8000)), d: 1.1, yaw: -30, pitch: 26 } }, { t: 0.4, side: 'foe', path: [p2(S(...GUN)), p2(S(...SHIP))], h: 2200, units: { shape: 'missile', n: 3, name: 'More of them', at: p2(S(...GUN)), to: p2(S(...SHIP)), h: 2200 } }],
  ] }),
  *ahead(C) { wantBehind('bellows'); let n = 0; while (!behind('bellows') && n++ < 1800) yield 'wait'; if (C?.jet) yield* behind('bellows')?.bellows?.(C)?.ahead?.() ?? []; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export class Falling extends Holm {
  constructor(...a) { super(...a); wantBehind('bellows')?.catch?.(() => {}); game.smokeSun = 0.42;          // (a blood-red sun paints smoke salmon: it has less of it here)
    const w = this.was ?? {}; this.L = lumps(this.C); this.L.clear(); this.rocks = []; this.pool = null; this.broken = w.broken ?? 0; this.early = w.early ?? 0; this.hits = w.hits ?? 0; this.cracksN = w.cracksN ?? 0; this.big = null; this.look0 = false; const O = this.thing('bellows'); if (O) { O.more = 0.8; O.hide = false; O.wake = 0; O.aim = { h: 2.97, t: 0.72 }; } this.O = O; }
  // ---- places of the fight's list lent to the rocks: { kind: a site without a picture }
  _slot() {
    if (!this.pool) { this.pool = this.stand(Array.from({ length: POOL }, (_, i) => ({ kind: 'fuel', as: 'rock', x: 60 * i, z: 0, y: 3000, even: true, k: { ...ROCK, armour: 100, radius: 40, score: 0 } }))); for (const r of this.pool) { r.use = null; this.hide(r); } } const r = this.pool.find(r => !r.use); if (!r) return null; r.dead = false; r.hid = true; const e = r.e; e.alive = false; e.wreck = false; e.sink = 0; return r;
  }
  _free(r) { if (!r) return; r.use = null; r.hid = true; r.dead = false; const e = r.e; e.alive = false; e.wreck = false; e.sink = 0; if (this.C.target === e) { this.C.target = null; this.C.lock = 0; this.C.locked = false; } }
  _ship(out, late = 0) { const c = this.tell.ship?.(); if (c?.pos) { out.copy(c.pos); if (c.vel) out.addScaledVector(c.vel, late); } else this.world(...SHIP, 0, out); out.y = 24; return out; }
  // One out of the gun: o: { flown: seconds it has been in the air already, size, hp, aside: metres it comes down beside her, high }
  _rock(o = {}) {
    const r = this._slot(); if (!r) return null; const secs = o.secs ?? this.pick({ easy: T * 1.15, normal: T, hard: T * 0.97 }); this._ship(_v, secs - (o.flown ?? 0)); if (o.from) _w.copy(o.from); else this.world(MOUTH[0], MOUTH[2], MOUTH[1], _w); const size = o.size ?? 58, q = this.L.throw({ from: _w, to: _v, secs, size, high: o.high ?? 1150, hot: 1, fell: () => this._lands(R) }); if (!q) { this._free(r); return null; }
    q.age = o.flown ?? 0; const R = { q, r, big: true, size, t: 0, hp: 0 }; r.use = R; const e = r.e; e.hp = e.maxHp = Math.round((o.hp ?? this.pick({ easy: 95, normal: 130, hard: 165 })) ); e.k = { ...ROCK, armour: e.maxHp, radius: size * 0.95, score: 0 }; this.rocks.push(R); this.thrown = (this.thrown ?? 0) + 1; return R;
  }
  _piece(from, size, secs, to) { const r = this._slot(), q = this.L.throw({ from, to, secs, size, high: from.y * 0.10, hot: 1.25, fell: () => this._lands(R) }); if (!q || !r) return null; const R = { q, r, big: false, size, t: 0 }; r.use = R; const e = r.e; e.hp = e.maxHp = this.pick({ easy: 38, normal: 52, hard: 70 }); e.k = { ...ROCK, name: 'Piece', tag: 'PIECE', armour: e.maxHp, radius: Math.max(30, size * 1.4), score: 0 }; this.rocks.push(R); return R; }
  // It has come apart: one of the three goes on to the ship, the others fall in the sea on the way there
  _breaks(R) {
    const q = R.q, left = Math.max(3.5, q.secs - q.age); this.broken++; if (left > T * 0.42) this.early++; this.L.break(q); this._free(R.r); this.rocks.splice(this.rocks.indexOf(R), 1); this._sound('lumpBreaks', q.pos, 1.2);
    this._ship(_v, left); _w.subVectors(_v, q.pos).setY(0).normalize(); const near = left < 9; for (const s of [-1, 1]) { _u.copy(q.pos).lerp(_v, 0.35 + 0.35 * Math.random()).addScaledVector(new THREE.Vector3(-_w.z, 0, _w.x), s * (420 + 500 * Math.random())); _u.y = Math.max(0, this.C.ground?.(_u.x, _u.z) ?? 0); this.L.throw({ from: q.pos, to: _u, secs: Math.max(5, left * 0.55) + 2 * Math.random(), size: R.size * (0.40 + 0.12 * Math.random()), high: 60, hot: 1.1 }); }
    const p = this._piece(q.pos, R.size * 0.46, left + (near ? 2.5 : 1), _v.clone()); if (p) { this.tell.toast('One piece is still coming', 'bad'); if (!this.heard.has('a69Piece')) this.once('a69Piece', 7, 0.3, 6); }
  }
  _gone(R, how = true) { if (how) { this.L.break(R.q, 0.8); this.smashed = (this.smashed ?? 0) + 1; } this._free(R.r); const i = this.rocks.indexOf(R); if (i >= 0) this.rocks.splice(i, 1); }
  // on her deck, or right beside her
  _lands(R) {
    const q = R.q, i = this.rocks.indexOf(R); if (i < 0) return true; this.rocks.splice(i, 1); this._free(R.r); if (this.C.player.dead && this.phase < 0) return true; const p = this._ship(_v), C = this.C; for (let k = 0; k < (R.big ? this.pick({ easy: 3, normal: 3, hard: 2 }) : 1); k++) this.tell.leaked(); this.hits++; C.explode?.(_w.copy(p).setY(26), R.big ? 6 : 3.4); for (let k = 0; k < 3; k++) C._geyser?.(_w.set(p.x + rnd(90), 3, p.z + rnd(120)), 3 + 3 * Math.random()); C.scars?.add?.(_w.copy(p).setY(20), 16, 22, 1, 40); this._sound('bombHit', p, 1.4); game.rig?.knock?.(0.02);
    this.tell.toast(R.big ? 'A whole rock hit the Morrow' : 'The Morrow is hit', 'bad'); this.once('a69Hit', 8, 0.3, 6); void q; return false;
  }
  _sound(name, pos, gain = 1) { try { game.sound?.play?.(name, { pos, gain, ref: 5000 }); } catch { /* only a sound */ } }
  up() { return this.rocks.length; }
  // the gun on the horizon: a glow that climbs, a flash, and then for a long time only a spark that rises
  _fires(o) { const R = this._rock(o); if (!R) return null; const O = this.O; if (O) { O.flash = 1; O.climb = 1; } this._sound('eruptionFar', R.q.from, 0.9); return R; }

  begin(n) {
    this.sendT = []; const O = this.O, E = this.pick({ easy: 1, normal: 0, hard: -1 }); if (O) O.wake = n < 2 ? 0.35 : 1; if (n === 1) for (const R of [...this.rocks]) { R.q.alive = false; this._gone(R, false); } this.done0 = 0; this.n0 = n;
    const at3 = (s, f) => this.after3(s, f); if (n === 0) { this.need = 3; this._fires({ flown: T * 0.50 }); at3(6.4, () => this.once('w69Look', 7, 0, 4)); at3(15 + 5 * E, () => this._fires({ flown: 12 })); at3(31 + 7 * E, () => { this._fires({ flown: 13 }); this.once('v69Notes', 5, 1.5, 8); }); }
    if (n === 1) { this.look0 = false; }
    if (n === 2) { if (!this.chase0) { this.chase0 = true; const R = this._fires({ flown: this.was?.phase === 2 ? 6 : 1.5, secs: this.pick({ easy: 78, normal: 72, hard: 66 }), high: 900, size: 66, hp: this.pick({ easy: 110, normal: 150, hard: 190 }) }); this.chased = R; } this.once('a69Chase', 8, 0.2, 6); }
    if (n === 3) { this.need = this.pick({ easy: 3, normal: 4, hard: 5 }); const list = this.pick({ easy: [[0, 12], [19, 9], [40, 9]], normal: [[0, 13], [15, 9], [31, 9], [37, 6]], hard: [[0, 16], [10, 12], [23, 10], [28, 9], [42, 9]] }); this.queue = list; this.sent = list.length; this.nextT = 0; }
    if (n === 4) { this.once('f69Big', 7, 0, 6); at3(5.5, () => this.once('w69Hill', 7, 0, 6)); at3(10.5, () => this.once('a69Cracks', 8, 0, 7)); this._hill(); }
    if (n === 5) { at3(7.5, () => this.once('f69End', 7, 0, 9)); }
  }
  // the last one: a hill four hundred and thirty metres across that turns as it comes, five cracks in it
  _hill() {
    const secs = this.pick({ easy: 118, normal: 104, hard: 99 }); this.world(4900, -1500, 3000, _w); this._ship(_v, secs); const q = this.L.throw({ from: _w, to: _v, secs, size: HILL, high: 0, hot: 0.55, fell: () => { this._doom(); return true; } }); if (!q) return; q.axis.set(0.12, 1, 0.05).normalize(); q.rate = 0.24; q.turn.identity(); this._sound('eruptionFar', _w, 1.2); if (this.O) this.O.flash = 1.4;
    const B = this.big = { q, cracks: [], n: 5 }; for (let i = 0; i < 5; i++) { const r = this._slot(); if (!r) break; const a = i / 5 * 6.283 + 0.4, y = [0.1, 0.45, -0.35, 0.3, -0.12][i], c = Math.sqrt(1 - y * y), K = { r, dir: new THREE.Vector3(Math.sin(a) * c, y, Math.cos(a) * c), pos: new THREE.Vector3(), dead: false, i }; r.use = K; const e = r.e; e.hp = e.maxHp = this.pick({ easy: 70, normal: 100, hard: 130 }); e.k = { ...ROCK, name: 'Crack', many: 'cracks', tag: 'CRACK', armour: e.maxHp, radius: 66, score: 0 }; B.cracks.push(K); }
  }
  _doom() { if (this.big) this.big.done = true; const p = this._ship(_v), C = this.C; for (let i = 0; i < 8; i++) C.explode?.(_w.set(p.x + rnd(160), 30, p.z + rnd(160)), 5); for (let i = 0; i < 6; i++) this.tell.leaked(); this.facts.failed = 'The Morrow is gone'; }
  _hillStep(dt) {
    const B = this.big, C = this.C, P = C.player; if (!B || B.done) return; const q = B.q; let left = 0; const near = q.pos.distanceTo(P.pos); if (near < q.size * 1.12 + 6 && !P.dead && !(P.invuln > 0) && this.t > (this.bumpT ?? 0)) { this.bumpT = this.t + 1.6; C._hurt?.(this.pick({ easy: 26, normal: 36, hard: 48 }), 'hit'); this.tell.toast('Too close to it', 'bad'); game.rig?.hit?.(0.06); const F = game.flight; if (F?.pos) { _u.subVectors(F.pos, q.pos).normalize(); F.pos.addScaledVector(_u, 60); F.pitch = clamp((F.pitch ?? 0) + 0.35, -1.2, 1.2); F._sync?.(); } }
    for (const K of B.cracks) {
      if (K.dead) continue; const e = K.r.e; K.pos.copy(K.dir).applyQuaternion(q.turn).multiplyScalar(q.size * 0.98).add(q.pos); if (!K.r.hid && !e.alive) { K.dead = true; this.cracksN++; this._calves(K); this._free(K.r); continue; } left++;
      e.pos.copy(K.pos); e.base = K.pos.y - 3; e.vel.copy(q.vel); e.dist = K.pos.distanceTo(P.pos); e.tiltX = e.tiltZ = 0; _u.subVectors(P.pos, q.pos).normalize(); _v.copy(K.dir).applyQuaternion(q.turn); this.hide(K.r, !(_u.dot(_v) > -0.12 && near < 8500 && this.pt > 1.5));
      if (this.t > (this.helpT ?? 0) && this._ship(_w).distanceTo(q.pos) < 5200) { this.helpT = this.t + 0.3; this.shoot(_w, { pos: K.pos, vel: q.vel }, 0, 30); if (e.alive) { e.hp -= this.pick({ easy: 3.4, normal: 2.2, hard: 0.9 }); if (e.hp < 10) e.hp = 10; } }
    }
    // (at the very end her guns split one by themselves, now and then: whoever has been at it all this time does not lose her for the last crack)
    const rem = q.secs - q.age; if (left && rem < this.pick({ easy: 32, normal: 22, hard: 10 }) && this.t > (this.finT ?? 0) && this.cracksN > 1) { this.finT = this.t + this.pick({ easy: 5, normal: 6, hard: 8 }); const K = B.cracks.find(K => !K.dead && K.r.e !== C.target) ?? B.cracks.find(K => !K.dead); if (K) { K.dead = true; left--; this.left5 = left + 1; this._calves(K); this._free(K.r); } }
    this.left5 = left; q.hot = 0.55 + 0.16 * (5 - left); if (left === 2) this.once('a69Half', 8, 0.2, 5); if (!left) this._bursts(B);
  }
  _calves(K) { const q = this.big.q, C = this.C; C.explode?.(K.pos, 4.5); this._sound('lumpBreaks', K.pos, 1.2); this.tell.toast(this.left5 > 2 ? `A crack split: ${this.left5 - 1} left` : 'One more', 'good'); _v.copy(K.dir).applyQuaternion(q.turn); _v.y = Math.min(_v.y, 0.1); for (let i = 0; i < 2; i++) { _u.copy(K.pos).addScaledVector(_v, 700 + 500 * Math.random()).add(_w.set(rnd(260), 0, rnd(260))); _u.y = Math.max(0, C.ground?.(_u.x, _u.z) ?? 0); this.L.throw({ from: K.pos, to: _u, secs: 6 + 3 * Math.random(), size: 40 + 26 * Math.random(), high: 90, hot: 1.2 }); } }
  _bursts(B) {
    B.done = true; const q = B.q, C = this.C, p = q.pos.clone(); q.fell = null; this.L.break(q, 1.4); if (game.boss) game.boss.blaze = Math.max(game.boss.blaze ?? 0, 1.4); for (let i = 0; i < 6; i++) C.explode?.(_w.copy(p).add(_u.set(rnd(110), rnd(90), rnd(110))), 6); game.rig?.hit?.(0.04); game.haptics?.pulse?.(1, 1, 900); const ship = this._ship(new THREE.Vector3()); let fall = p.clone(); if (fall.distanceTo(ship) > 4200) fall.lerp(ship, 0.5);
    for (let i = 0; i < 15; i++) { const a = i * 2.399, r = 320 + 90 * i; _u.set(ship.x + Math.sin(a) * r, 0, ship.z + Math.cos(a) * r); if (_u.distanceTo(ship) < 300) continue; _u.y = Math.max(0, C.ground?.(_u.x, _u.z) ?? 0); this.L.throw({ from: _w.copy(p).add(_v.set(rnd(80), rnd(60), rnd(80))), to: _u, secs: 5.5 + 4.5 * Math.random(), size: 20 + 42 * Math.random() ** 2, high: 120 + 200 * Math.random(), hot: 1.3 }); }
    this.facts.complete = true; this.burst = { p, ship };
  }
  // ---- every frame
  _step(dt) {
    const C = this.C, P = C.player; this.L.update(dt); for (let i = this.rocks.length - 1; i >= 0; i--) {
      const R = this.rocks[i], q = R.q, r = R.r, e = r.e; R.t += dt; if (!q.alive) { this._free(r); this.rocks.splice(i, 1); continue; } if (!r.hid && !e.alive) { if (R.big) this._breaks(R); else this._gone(R); if (!R.big) this.done0++; continue; }
      e.pos.copy(q.pos); e.base = q.pos.y - 3; e.vel.copy(q.vel); e.heading = Math.atan2(-q.vel.x, -q.vel.z); e.tiltX = e.tiltZ = 0; e.dist = q.pos.distanceTo(P.pos); this.hide(r, !(e.dist < 8600 && R.t > (R.big ? 0.3 : 0.55))); const d = e.dist; if (d < q.size * 1.05 + 5 && !P.dead && !(P.invuln > 0) && this.t > (this.bumpT ?? 0)) { this.bumpT = this.t + 2; C._hurt?.(this.pick({ easy: 30, normal: 42, hard: 55 }), 'hit'); this.tell.toast('Too close to it', 'bad'); game.rig?.hit?.(0.05); } if (d < 420 && !R.passed) { R.passed = true; this._sound('lumpLoop', q.pos, 0.9); }
      // (her own guns, on what is close to her: they wear it thin and leave the last hit to him)
      if (!R.big && !R.asked && this.phase !== 1 && this._ship(_w).distanceTo(q.pos) < 1500) { R.asked = true; if (Math.random() < this.pick({ easy: 0.75, normal: 0.45, hard: 0.15 })) R.theirs = 0.7 + 0.8 * Math.random(); } if (R.theirs > 0 && (R.theirs -= dt) <= 0) { this.tell.toast('The Morrow got that one', 'good'); this._gone(R); this.smashed--; this.done0++; continue; }
      const s = this._ship(_w); if (this.phase !== 1 && s.distanceTo(q.pos) < this.pick({ easy: 4200, normal: 3200, hard: 2500 }) && this.t > (R.gunT ?? 0)) { R.gunT = this.t + 0.16; this.shoot(_u.copy(s).setY(22), { pos: q.pos, vel: q.vel }, 0, 16); if (e.alive) { e.hp = Math.max(R.big ? 26 : this.pick({ easy: 3, normal: 8, hard: 16 }), e.hp - this.pick({ easy: 2.4, normal: 1.5, hard: 0.8 })); e.hitT = C.now + 0.05; } }
    }
  }
  step(dt, n, run) {
    void run; const f = this.facts, P = this.C.player; this._step(dt); if (n === 4) this._hillStep(dt); const O = this.O; if (O) { O.flash = Math.max(0, (O.flash ?? 0) - dt * 0.7); O.climb = Math.max(0, (O.climb ?? 0) - dt * 0.4); }
    if (n === 0) { f.total = 3; f.done = Math.min(3, (this.thrown ?? 0) - this.up()); f.complete = (this.thrown ?? 0) >= 3 && !this.up(); if (this.smashed && this.pt > 18 && !this.heard.has('w69Splash')) this.once('w69Splash', 5, 2.4, 6); return; }
    if (n === 1) {
      this.world(...RIM, 0, _v); const d = this.far(_v); f.far = Math.max(0, d - 700); if (O && this.look0) O.wake = 1; if (!this.look0 && (d < 1150 || this.pt > 95) && !P.dead) { this.look0 = true; this.lookT = 0; this._looks(); this.once('w69Breathe', 8, 0.8, 6); this.after3(3.2, () => this.once('f69Hello', 8, 0, 7)); this.after3(8.4, () => this.once('v69Draw', 8, 0, 5)); }
      if (this.look0) { this.lookT += dt; if (O) O.gather = smooth(7.0, 10.6, this.lookT); if (this.lookT > 10.8) { if (O) O.gather = 0; f.complete = true; } } return;
    }
    if (n === 2) { f.total = 0; f.complete = !this.up() && this.pt > 2; return; }
    if (n === 3) {          // (the next one comes when its time has come and he has a hand free for it: who is slow has never more in the air than he can look after)
      if (this.queue?.length && this.pt >= Math.max(this.queue[0][0], this.nextT) && this.up() < this.pick({ easy: 1, normal: 2, hard: this.hits > 3 ? 1 : 2 })) { const [, fl] = this.queue.shift(); this.nextT = this.pt + 4; this._fires({ flown: fl }); }
      f.total = this.sent; f.done = Math.max(0, Math.min(this.sent, (this.thrown ?? 0) - (this.t3 ??= (this.thrown ?? 0) - 1) - this.up())); f.complete = !this.queue?.length && !this.up() && this.pt > 6; return; }
    if (n === 4) { f.total = 5; f.done = 5 - (this.left5 ?? 5); if (!this.big && this.pt > 2) this._hill(); return; }
    if (this.burst && !this.seen) { this.seen = true; const b = this.burst, eye = b.ship.clone().add(_v.set(-150, 26, 250)), a = b.p.clone().lerp(b.ship, 0.25); a.y = Math.max(a.y * 0.8, 260); game.boss?.glimpse?.({ s: 6.2, eye, at: a, fov: 62 }); } f.complete = this.pt > 15;
  }
  // over the rim, whole, for the first time: the eye stands on the crater's edge behind his jet; then it breathes in, and looks at him
  _looks() { const B = game.boss; if (!B?.glimpse) return; const P = this.C.player.pos; this.world(GUN[0], GUN[1], 560, _w); _u.subVectors(P, _w).setY(0).normalize(); const eye = _w.clone().addScaledVector(_u, 1840); eye.addScaledVector(new THREE.Vector3(-_u.z, 0, _u.x), 160); eye.y = Math.max(840, this.land(eye.x, eye.z) + 60); B.glimpse({ s: 6.4, eye, at: _w.clone(), fov: 50 }); }
  points(put, n) {
    if (n === 1 && !this.look0) { this.world(...RIM, 0, _w); put(_w.x, this.land(_w.x, _w.z) + 180, _w.z, 'The rim'); return; } if (n === 4 && this.big && !this.big.done) { const q = this.big.q.pos; if (!this.C.target?.alive) put(q.x, q.y, q.z, 'The big one'); return; }
    const L = [...this.rocks].sort((a, b) => (a.q.secs - a.q.age) - (b.q.secs - b.q.age)); for (const R of L.slice(0, 3)) if (this.C.target !== R.r.e) put(R.q.pos.x, R.q.pos.y, R.q.pos.z, R.big ? 'Rock' : 'This one hits');
  }
  glow(Sp, cam, now) { this.L.glow(Sp, cam, now); this.L.draw(cam); const B = this.big; if (B && !B.done) for (const K of B.cracks) if (!K.dead) { const k = 0.7 + 0.3 * Math.sin(now * 5 + K.i), d = K.pos.distanceTo(cam); _v.subVectors(cam, K.pos).normalize(); Sp.add(_w.copy(K.pos).addScaledVector(_v, 40), Math.max(58, d * 0.009), 5 * k, 1.9 * k, 0.45 * k, 0, 0, 0); } if (this.phase === 5 || this.phase === 4) return; }
  again() { const n = this.phase; if (n < 0) return false; this._ship(_v); this.tell.setOff(_v.x + 200, 900, _v.z - 1500, 0.1, -1); return true; }
  rows() { const out = []; if (this.broken) out.push(['Rocks broken', String(this.broken), this.broken * 350]); if (this.smashed) out.push(['Pieces stopped', String(this.smashed), this.smashed * 250]); if (this.early) out.push(['Broken far out', String(this.early), this.early * 200]); if (this.cracksN) out.push(['Cracks', String(this.cracksN), this.cracksN * 200]); if (!this.hits) out.push(['Not a scratch on the Morrow', 'Yes', 1200]); return out; }
  keep() { return { ...super.keep(), phase: this.phase, broken: this.broken, early: this.early, hits: this.hits, cracksN: this.cracksN }; }
  tellTest() { return `rocks ${this.rocks.map(R => `${R.big ? 'R' : 'p'}${Math.round(R.q.secs - R.q.age)}s ${R.r.e.hp.toFixed(0)}hp ${Math.round(R.r.e.dist)}m`).join(' ')} thrown ${this.thrown ?? 0} hits ${this.hits} cracks ${this.left5 ?? '-'}`; }
  release() { game.smokeSun = undefined; this.L.clear(); for (const r of this.pool ?? []) { r.e.alive = false; r.e.wreck = false; r.e.sink = 0; } super.release(); const O = this.O; if (O) { O.wake = 0; O.gather = O.flash = O.climb = 0; O.aim = null; } }
}
void UP; void clamp; void MOUTH;
