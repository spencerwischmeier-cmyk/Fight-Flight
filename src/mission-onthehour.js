// "On the Hour", the fifty-sixth: bombers in armor that his missiles hardly scratch, on their way to our boats on Black Strand, and a mountain that goes off like a clock. He's the bait: whoever flies across their noses has a red light on
// him at once and all of them after him; he takes them up over Old Smoke, is there with them when the clock runs out, and gets out from under it himself. Three rounds: two that are easy to fool; three from two sides and fighters with them;
// four at once, and the third time she blows early.      `OnTheHour` runs it. The clock and the rocks on the display: src/smoke-show.js. No page in it: it runs in Node.
import * as THREE from 'three';
import { Holm, HOLM, at, p2, me, foe, clamp, rnd, smooth } from './mission-holm.js';
import { VOLCANO } from './eruption.js';

const D = at('Old Smoke'), VENT = HOLM['Old Smoke'], STRAND = HOLM['Black Strand'];
export const ONTHEHOUR = {
  id: 'on-the-hour', name: 'On the Hour', place: 'Old Smoke', sky: 'sulfur', hour: 'Afternoon, yellow haze', kind: 'defence', act: 6, area: 'fire',
  blurb: 'Bombers in armor, and a mountain that goes off like a clock.',
  medal: { name: 'On the Hour', text: 'Let Old Smoke take care of the bombers.' },
  checkpoints: true,
  brief: ['a66Brief1', 't66Brief2', 'a66Brief3'],
  expect: 'Fly across a bomber\'s nose: red light, he\'s after you. Take him over the crater, be there when the clock hits zero, and get out. Watch for falling rocks.',
  suits: { by: 'speed', text: 'A fast one: you\'ve got to be out from under it before it comes down.' },
  lives: 4, par: 290, ranks: { S: 16500, A: 14000, B: 10500, easy: { S: 13800, A: 11600, B: 8800 }, hard: { S: 19500, A: 16500, B: 12500 } },
  hints: { down: 'Don\'t sit over the crater. Cross it with ten seconds on the clock and keep going: they\'re a few seconds behind you.', job: 'Get close in front of a bomber and he\'ll drop everything to follow you. Then fly to the mountain.' },
  words: { 'Old Smoke': '' },
  goal: { island: 'Old Smoke', reach: 9000 },
  start: { at: { ...D(-8300, 3600), y: 1700, toward: D(-8200, -6000) } },
  clock: { first: { easy: 74, normal: 64, hard: 57 }, again: { easy: 44, normal: 40, hard: 38 }, early: { easy: 19, normal: 15, hard: 13 }, wide: { easy: 1900, normal: 1600, hard: 1350 }, armour: { easy: 1100, normal: 1500, hard: 1900 }, boats: { easy: 7, normal: 6, hard: 5 } },
  calls: { win: 'a66Win' },
  phases: [
    {
      goal: 'Two for the mountain', plan: 'Get two bombers to follow you over the crater', mood: 'low',
      objective: { type: 'job' }, start: { toast: 'Fly across their noses', say: 'a66Go' },
      done: { toast: 'Two down, and you hardly fired' }, rest: 4,
    },
    {
      goal: 'Three from two sides', plan: 'Then three, from two sides, with fighters', mood: null,
      objective: { type: 'job' }, at: { ...D(-6500, 1500), y: 1900, toward: D(-7600, -8000) },
      start: { toast: 'Three more, from two sides', say: 'v66Three' },
      done: { toast: 'The mountain got all three' }, rest: 4,
    },
    {
      goal: 'The last four', plan: 'And then four at once, before the mountain is ready', mood: 'boss',
      objective: { type: 'job' }, at: { ...D(-2600, 1800), y: 2100, toward: D(-1500, -14000) },
      start: { toast: 'Four of them, in line', say: 'v66Four' },
      done: { toast: 'All four. Look at that' }, rest: 5,
    },
  ],
  plan: () => ({ centre: p2(D(-5200, -5200)), span: 21000, aims: ['2.0|2.1', '0.0', '1.0'], lines: [
    [{ t: 0.05, ...foe('bomber', 3, 'Bombers', p2(D(-8600, -13500)), p2(D(...STRAND)), 1900), look: { at: p2(D(-7600, -4500)), d: 1.5, yaw: -24, pitch: 34 } }, { t: 0.3, side: 'friend', ring: { at: p2(D(...STRAND)), r: 900, name: 'Our boats' } }],
    [{ t: 0.05, side: 'goal', ring: { at: [0, 0], r: 1500, name: 'Old Smoke' }, look: { at: [0, 0], d: 1.1, yaw: 20, pitch: 26 } }],
    [{ t: 0.05, ...me([p2(D(-8300, 3600)), p2(D(-8400, -4200)), [0, 0], p2(D(400, -2200))], 2900), look: { at: p2(D(-4200, -5600)), d: 1.2, yaw: 40, pitch: 24 } }, { t: 0.45, ...foe('bomber', 2, 'Right behind you', p2(D(-8600, -7200)), [0, 0], 2800) }],
  ] }),
};

// where each of them comes from and by which way it goes to the boats: [x, z, height] of the map
const WAYS = [
  [[[-9200, -11800, 1900], [-9300, -5200, 1800], [-7600, 900, 900]], [[-8300, -12600, 2050], [-8500, -5000, 1900], [-6300, 1000, 900]]],
  [[[-10800, -11000, 2000], [-9600, -5000, 1900], [-7600, 900, 900]], [[-10000, -12000, 2150], [-8900, -5200, 1950], [-7000, 900, 900]], [[4200, -12800, 2300], [600, -5600, 2000], [-5600, 1100, 900]]],
  [[[-1500, -14800, 2600], [-200, -9800, 2550], [-1200, -3600, 1900], [-7200, 900, 900]], [[-900, -15500, 2700], [200, -10200, 2650], [-900, -3600, 2000], [-6700, 900, 900]], [[-2300, -15400, 2550], [-7600, -10200, 2500], [-8800, -4200, 1900], [-7500, 900, 900]], [[-1500, -16300, 2800], [-7000, -10800, 2600], [-8300, -4200, 2000], [-6200, 900, 900]]],
];
const GUN = { gunHit: 2, gunSpeed: 720, gunRange: 1500, gunSpread: 0.032, gunEvery: 0.18 };
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
export class OnTheHour extends Holm {
  constructor(...a) {
    super(...a); this.K = this.m.clock; this.V = this.thing('volcano') ?? VOLCANO; this.V.mine = true; this.big = []; this.fly = (C, e, dt) => this._own(e, dt); this.took = this.was?.took ?? 0; this.boats = this.was?.boats ?? this.pick(this.K.boats); this.boats0 = this.pick(this.K.boats); this.next = 99; this.of = 60; this.dial = null; this.closest = this.was?.closest ?? 1e9; this.word = null;
    this.ear = this.V.on((what, b) => { if (what === 'blow' && b.ours) this._blew(b); }); if (typeof document !== 'undefined' && !globalThis.process?.versions?.node) import('./smoke-show.js').catch(e => console.warn('The clock did not come:', e));
  }
  begin(n) {
    for (const b of this.big) if (b.e.alive && !b.dead) this.C.remove?.(b.e); this.big.length = 0; this.count = 0; this.blows = 0; this.jumped = false; this.said = new Set(); this.over = 0;
    this.next = this.pick(this.K.first) + (n === 2 ? 8 : n === 1 ? 6 : 0); this.of = Math.ceil(this.next / 10) * 10; this.asked = false; const L = WAYS[n];
    L.forEach((w, i) => { const s = w[0], q = w[1], r = this.map(this.C.player.pos, {}); void r; const e = this.come(1, 'heavy', s[0] - this.mid[0], s[1] - this.mid[1], 0, { x: q[0] - this.mid[0], z: q[1] - this.mid[1] }, { hold: 999 })[0]; if (!e) return; e.pos.y = s[2]; this._make(e, w, i); });
    if (n === 1) this.after3(16, () => { const P = this.map(this.C.player.pos); this.come(2, 'fighter', P.x - this.mid[0] - 3000, P.z - this.mid[1] - 5200, 900, { x: P.x - this.mid[0], z: P.z - this.mid[1] }, { hold: 9 }); this.tell.toast('Two fighters with them', 'bad'); this.once('w66Fighters', 6, 0.2, 8); });
    if (n === 2) this.after3(24, () => { const P = this.map(this.C.player.pos); this.come(this.pick({ easy: 1, normal: 2, hard: 2 }), 'fighter', P.x - this.mid[0] + 3600, P.z - this.mid[1] + 4200, 900, { x: P.x - this.mid[0], z: P.z - this.mid[1] }, { hold: 9 }); });
  }
  _make(e, way, i) {
    e.hp = e.maxHp = this.pick(this.K.armour); e.k = { ...e.k, name: 'Armored bomber', tag: 'ARMOR', own: this.fly, evade: false, flareAt: 0, spoof: 0, armour: e.maxHp, turn: 0.8 }; e.tint = [0.16, 0.17, 0.19];
    const b = { e, i, way, leg: 1, state: 'route', seen: 0, lost: 0, hp: e.hp, dead: false, gunT: 0, burst: 0, lamp: 0, off: [rnd(1), rnd(1)], v: 0 }; this.big.push(b); return b;
  }
  // ---- how one of them flies: along his way to the boats, until somebody shows himself before his nose
  _own(e, dt) {
    const b = this.big.find(x => x.e === e), C = this.C, P = C.player; if (!b) return; const to = _v.subVectors(P.pos, e.pos), d = e.dist = to.length(), ahead = to.dot(e.fwd) / Math.max(1, d); let want = 150, turn = e.turn * 1.0; b.lamp += ((b.state === 'bait' ? 1 : 0) - b.lamp) * Math.min(1, dt * 5);
    if (b.state === 'route') {
      const w = b.way[b.leg], q = this.world(w[0], w[1], w[2], _w); if (this.far(q, e.pos) < 700) { if (b.leg < b.way.length - 1) b.leg++; else return this._bombs(b); } want = this.pt < 14 ? 175 : 152;
      const shows = !P.dead && ((d < 2100 && ahead > 0.25) || d < 750); b.seen = shows ? b.seen + dt : Math.max(0, b.seen - dt); if (e.hp < b.hp - 1) { b.hp = e.hp; b.seen = 9; }
      C._fly(e, q, turn, want, dt); if (b.seen > 0.45) this._takes(b);
    } else {          // after him
      const n = this.big.filter(x => x !== b && x.state === 'bait' && !x.dead && x.i < b.i).length, back = 620 + 170 * n, side = (b.i % 2 ? 1 : -1) * (90 + 60 * n); _w.copy(P.pos).addScaledVector(P.vel ?? P.fwd, clamp(d / 900, 0, 1.6)); _w.x += -P.fwd.z * side; _w.z += P.fwd.x * side; _w.y = Math.max(_w.y - 30 + 25 * n, this.land(e.pos.x, e.pos.z) + 260);
      want = clamp((P.vel?.length?.() ?? 260) + (d - back) * 0.10, 150, 345); C._fly(e, _w, turn * 2.1, want, dt); b.hp = e.hp;
      b.lost = d > 4300 || P.dead ? b.lost + dt : 0; if (b.lost > 4) { b.state = 'route'; b.seen = -1.5; this.tell.toast('He lost you. Show yourself again', 'bad'); }
      this._guns(b, e, d, ahead, dt);
    }
    C._wear(e);
  }
  _guns(b, e, d, ahead, dt) {          // (his nose guns: short bursts, wide; to be felt behind one and not to be died of)
    const C = this.C, P = C.player; if (P.dead || P.invuln > 0 || d > 1350 || ahead < 0.93) { b.burst = Math.min(b.burst, 0.6); return; } b.burst -= dt; if (b.burst < -this.pick({ easy: 5, normal: 4, hard: 2.8 })) b.burst = 0.8;
    if (b.burst > 0 && (b.gunT -= dt) <= 0) { b.gunT = GUN.gunEvery; C._foeRound?.(_w.copy(e.pos).addScaledVector(e.fwd, 14), GUN); }
  }
  _takes(b) {
    b.state = 'bait'; b.lost = 0; this.baits = (this.baits ?? 0) + 1; const n = this.big.filter(x => !x.dead && x.state === 'bait').length, all = this.big.filter(x => !x.dead).length; this.tell.beep?.(620, 0.09, 0.14); this.tell.beep?.(930, 0.09, 0.14);
    this.tell.toast(n === all && all > 1 ? 'They\'re all on you. To the mountain' : 'Red light: he\'s on you', 'good'); if (this.baits === 1) this.once('t66Bait', 7, 0.4, 6); else if (n === all && all > 1) this.once('w66All', 6, 0.3, 6);
  }
  // over the boats: what he carries comes down on them
  _bombs(b) {
    if (b.dropped) { const q = this.world(-16000, 6000, 1500, _w); this.C._fly(b.e, q, b.e.turn, 190, 0.016); if (this.far(b.e.pos) > 9000) { b.dead = true; this.C.remove?.(b.e); } return; }
    b.dropped = true; b.way = [...b.way, [-17000, 7000, 1600]]; b.leg = b.way.length - 1; const k = this.pick({ easy: 1, normal: 2, hard: 2 }); this.boats = Math.max(0, this.boats - k); for (let i = 0; i < 7; i++) this.after3(1.2 + i * 0.28, () => { const q = this.world(STRAND[0] - 700 + i * 210 + rnd(60), STRAND[1] + 330 + rnd(90), 1, _w); this.C.groundBlast?.(q, 1.4, true); });
    this.tell.toast(this.boats ? `Boats hit: ${this.boats} left` : 'The boats are gone', 'bad'); this.once('a66Boats', 8, 0.5, 8); if (!this.boats) this.facts.failed = 'leak';
  }
  // ---- the clock
  _clock(dt) {
    const V = this.V; if (this.over) { this.dial = null; return; } this.next -= dt; const n = this.next, S = this.said;
    if (this.phase === 2 && !this.jumped && this.blows === 0 && n < this.pick({ easy: 36, normal: 32, hard: 31 })) { this.jumped = true; this.next = this.pick(this.K.early); this.early = 1.6; this.tell.toast('She\'s early!', 'bad'); this.once('t66Early', 10, 0, 6); this.tell.boom?.(this.world(VENT[0], VENT[1], VENT[2], _w).clone(), 0.9, 'drumScratch'); S.add(30).add(20).add(10); }
    this.early = Math.max(0, (this.early ?? 0) - dt); const say = (at1, key) => { if (n <= at1 && !S.has(at1)) { S.add(at1); if (n > at1 - 1.5 && key) { this.heard.delete(key); this.once(key, 8, 0, 1.6); } } }; { say(30, this.blows ? null : 't66Thirty'); say(20, null); say(10, 't66Ten'); say(3.4, this.blows < 2 ? 't66Now' : null); }
    if (n <= 3 && n > 0 && Math.floor(n) !== Math.floor(n + dt)) this.tell.beep?.(880, 0.07, 0.16);
    if (n <= 4 && !this.asked) {
      this.asked = true; const aim = []; for (const b of this.big) if (!b.dead && this.far(b.e.pos, this.world(VENT[0], VENT[1], 0, _w)) > 2600 && aim.length < 3) { const q = b.e.pos, v = b.e.vel; aim.push([q.x + v.x * 27, q.z + v.z * 27, 260]); }
      const B = V.blow({ wait: Math.max(0.1, n), bombs: this.pick({ easy: 14, normal: 20, hard: 26 }), aim, k: this.phase === 2 ? 1.25 : 1 }); B.ours = this;
    }
    if (n <= 0) { this.next = this.pick(this.K.again); this.of = this.next; this.asked = false; { const seen = S.has('film') && this.blows > 0; S.clear(); if (seen) S.add('film'); } }
    const Q = this.world(VENT[0], VENT[1], 0, _w); this.dial = { left: Math.max(0, this.next), of: this.of, word: this.early > 0 ? 'EARLY' : 'OLD SMOKE', near: this.far(Q) };
  }
  _blew(B) {
    if (B.ours !== this || this.phase < 0) return; this.blows++; if (globalThis.process?.env?.BLOWS) console.log(`  BLOW part ${this.phase + 1} no ${this.blows} at ${this.t.toFixed(0)}: ${this.big.filter(b => !b.dead).map(b => `${b.state} ${Math.round(this.far(b.e.pos, this.world(VENT[0], VENT[1], 0, _v)))}`).join(', ')}, he ${Math.round(this.far(this.world(VENT[0], VENT[1], 0, _v)))}`); const Q = this.world(VENT[0], VENT[1], VENT[2], _w).clone(), wide = this.pick(this.K.wide), C = this.C, P = C.player, dp = this.far(Q), got = []; let n = 0;
    if (!P.dead) { if (dp < 5000) this.closest = Math.min(this.closest, dp); if (dp < 520 && P.pos.y < VENT[2] + 2600) { C._hurt?.(this.pick({ easy: 20, normal: 30, hard: 40 }), 'ash'); this.tell.toast('Too close. Get out of the column', 'bad'); } }
    for (const b of this.big) { if (b.dead || !b.e.alive) continue; const d = this.far(b.e.pos, Q); if (d > wide || b.e.pos.y > VENT[2] + 3300) continue; const late = 0.6 + d / 1400 + 0.34 * n + 0.15 * Math.random(); n++; got.push(b.e.pos); b.doomed = true; this.after3(late, () => { if (!b.e.alive) return; b.taken = true; C._hitEnemy(b.e, 1e6, 'missile'); }); }
    if (n && !this.said.has('film')) { this.said.add('film'); this._show(Q, got); }
    this.lastGot = n; if (n) { this.took += n; this.after3(1.2, () => { this.tell.toast(n === 1 ? 'The mountain got him' : `The mountain got ${n} of them`, 'good'); }); this.once(this.phase === 0 ? 't66Got' : this.phase === 2 ? 'w66Look' : 't66More', 8, 2.4, 8); } else { const some = this.big.some(b => !b.dead && b.state === 'bait'); this.after3(1.5, () => this.tell.toast(some ? 'Not close enough. She\'ll go again' : 'Nobody was there. Bait them first', 'info')); this.heard.delete('t66Missed'); this.once('t66Missed', 7, 2.4, 8); }
  }
  // four seconds from beside the mountain: what he brought there, and what came up under it. He flies on by himself meanwhile, and nothing can happen to him
  _show(Q, got) {
    const B = this.tell.boss?.(); if (!B?.glimpse || this.C.player.dead) return; const m = new THREE.Vector3(), v = new THREE.Vector3(); let k = 0; for (const b of this.big) if (b.doomed && !b.dead && b.e.alive) { m.add(b.e.pos); v.add(b.e.vel); k++; } if (!k) return; m.multiplyScalar(1 / k); v.multiplyScalar(1 / k); void got;
    // (beside the nearest of them and a little past it, so that they come toward the picture and the mountain stands behind them)
    let x = m.x - Q.x, z = m.z - Q.z; const l = Math.hypot(x, z) || 1; x /= l; z /= l; const P = this.C.player.pos, s = -z * (P.x - Q.x) + x * (P.z - Q.z) > 0 ? -1 : 1, eye = new THREE.Vector3(m.x + v.x * 1.1 + x * 430 - z * s * 250, 0, m.z + v.z * 1.1 + z * 430 + x * s * 250); eye.y = Math.max(this.land(eye.x, eye.z) + 90, m.y - 70);
    this.film = { t: 0, at: new THREE.Vector3(), Q, m, v }; this._aims(); if (!B.glimpse({ s: 4.4, eye, at: this.film.at, fov: 56 })) this.film = null;
  }
  _aims() { const F = this.film, u = Math.min(F.t, 1.6), k = 0.86 * smooth(3.5, 1.5, F.t); F.at.set(F.Q.x + (F.m.x + F.v.x * u - F.Q.x) * k, VENT[2] + 250 + 420 * smooth(0.4, 4.4, F.t), F.Q.z + (F.m.z + F.v.z * u - F.Q.z) * k); F.at.y += (F.m.y - F.at.y) * k; }
  step(dt, n) {
    if (this.film) { const F = this.film; F.t += dt; this._aims(); if (F.t > 5) this.film = null; }
    const f = this.facts, all = WAYS[n].length; this.V.mine = true; if (!this.thing('volcano')) this.V.update(dt); this._clock(dt); let left = 0; for (const b of this.big) { if (b.dead) continue; if (!b.e.alive) { b.dead = true; this.count++; if (!b.taken && !b.doomed) this.shot = (this.shot ?? 0) + 1; continue; } if (b.dropped && this.far(b.e.pos) > 7000) { b.dead = true; this.C.remove?.(b.e); this.count++; continue; } if (!b.dropped) left++; }
    f.total = all; f.done = all - left; const baited = this.big.filter(b => !b.dead && b.state === 'bait').length; this.baited = baited;
    if (!this.told1 && this.C.player.fired && this.big.some(b => !b.dead && b.e.hp < b.e.maxHp - 1)) { this.told1 = true; this.tell.toast('That hardly scratched him', 'info'); this.once('w66Scratch', 6, 0.3, 7); }
    if (!this.told1 && this.big.some(b => !b.dead && b.e.hp < b.e.maxHp - 1)) { this.told1 = true; this.tell.toast('That hardly scratched him', 'info'); this.once('w66Scratch', 6, 0.3, 7); }
    if (this.pt > 26 && !baited && left && n === 0) this.once('a66Nose', 6, 0, 8);
    if (left === 0 && this.pt > 2) { this.over += dt; f.complete = this.over > 3.2; }
  }
  points(put, n) {
    if (n < 0) return; const P = this.C.player.pos, open = this.big.filter(b => !b.dead && b.state === 'route' && !b.dropped).sort((a, b) => this.far(a.e.pos) - this.far(b.e.pos))[0], Q = this.world(VENT[0], VENT[1], 0, _w);
    if (this.baited) put(Q.x, Math.max(VENT[2] + 520, Math.min(P.y, 3200)), Q.z, 'Old Smoke'); if (open && (!this.baited || this.next > 22 || this.far(open.e.pos) < 2600)) put(open.e.pos.x, open.e.pos.y + 60, open.e.pos.z, 'Show yourself');
    if (!this.baited && !open) put(Q.x, VENT[2] + 520, Q.z, 'Old Smoke');
  }
  mark(marks, pool, phase) { const r = super.mark(marks, pool, phase); for (const k of marks) if (k.name === 'Old Smoke' && this.dial) k.word = `0:${String(Math.ceil(this.dial.left)).padStart(2, '0')}`; else if (k.name === 'Show yourself') k.word = 'SHOW YOURSELF'; return r; }
  // the light on them: white when they haven't seen him, red and blinking once they have
  glow(S, cam, now) {
    for (const b of this.big) { if (b.dead || !b.e.alive) continue; const e = b.e, d = e.pos.distanceTo(cam); if (d > 9000) continue; const on = b.lamp > 0.5 ? 0.55 + 0.45 * Math.sign(Math.sin(now * 9 + b.i)) : 0.5, k = 0.35 + b.lamp * on; _v.copy(e.pos).addScaledVector(e.fwd, 9); _v.y += 3.6; const s = Math.max(b.lamp > 0.5 ? 2.6 : 1.3, d * (b.lamp > 0.5 ? 0.0085 : 0.004)); S.add(_v, s, 22 * k, (b.lamp > 0.5 ? 1.2 : 20) * k, (b.lamp > 0.5 ? 0.6 : 18) * k); }
  }
  rows() { return [['By the mountain', String(this.took), this.took * 700], ['Boats afloat', `${this.boats} of ${this.boats0}`, this.boats * 250], ...(this.closest < 1500 ? [['Cut it close', `${Math.round(this.closest)} m`, Math.round((1500 - this.closest) * 0.5)]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), took: this.took, boats: this.boats, closest: this.closest }; }
  tellTest() { return `clock ${this.next.toFixed(0)} boats ${this.boats} ${this.big.filter(b => !b.dead).map(b => `${b.i}${b.state}${b.leg} ${Math.round(b.e.pos.y)}m ${Math.round(b.e.dist)} v${Math.round(b.e.speed)}`).join(', ')}`; }
  release() { this.ear?.(); this.V.mine = false; for (const b of this.big) if (!b.dead && b.e.alive) this.C.remove?.(b.e); super.release(); this.big.length = 0; this.dial = null; void smooth; }
}
