// "The Bore", the forty-fourth: under the Elder lies the works where the great gun is being fitted, and there is no way in but the railway's. So he goes up the line low behind the noon goods train, as if he belonged to it, and in after it: three thousand
// metres of tunnel, a hundred and fifty wide, lamps that run past, half way a hall, and in it something under tarpaulins that nobody has a word for. Three cranes hang in the vault and hold its barrel. He takes what he can on the way up; outside, over the pass,
// they are waiting for him; and when he comes back in from the top somebody has put the lamps out, and a locomotive is coming up toward him in the dark with a light on. When the last crane lets go, the barrel comes down, the powder train
// takes fire behind him, and at the lower mouth a gate of steel is on its way down over a strip of daylight.
// `Bore44` runs it. The tunnel is LAND's to fly in (src/areas/peaks-bore.js: `bore`, `help`) and RAIL's to look at (`game.scenery.line.bore`); the cranes and the gate are src/bore-look.js. No page in it: it runs in Node.
import * as THREE from 'three';
import { Deep, at, p2, me, foe, clamp, rnd } from './bore-kit.js';
import { trains, line } from './train.js';
import { LINE, BORE } from './areas/peaks-line.js';
import { bore } from './areas/peaks-bore.js';

const L = BORE.from, U = BORE.to, HALL = BORE.hall, G0 = [2400, -8000], spot = (s, side = 0, up = 0) => { const p = LINE.place(s, side, up, {}); return { x: p.x - G0[0], z: p.z - G0[1], y: p.y, h: p.heading }; }, K = at('The Great Bore'), over = (q, up) => ({ x: q.x, z: q.z, y: q.y + up });
const CRANES = [{ s: HALL.from - 60, side: -26, up: 98 }, { s: HALL.from + 330, side: 24, up: 100 }, { s: HALL.from + 170, side: 6, up: 96, last: true }];          // (in the vault, so that they are seen along the tunnel; `last`: the one that carries the weight, out of his reach until the others have gone)
const START = L - 5650, RUN = L - 3150, TOP = spot(U + 900, 100, 700), DOWN = K(2950, -6150), SKYWARD = LINE.at(U, {}).heading;          // (where he begins and where the goods train is then)
export const BORE44 = {
  id: 'the-bore', name: 'The Bore', place: 'Under the Elder', sky: 'sleet', kind: 'low run', act: 5, area: 'peaks',
  blurb: 'The only way in is the railway\'s.',
  medal: { name: 'The Bore', text: 'Fly through the mountain, and back again in the dark.' },
  checkpoints: true,
  brief: ['a54Brief1', 'b54Brief2', 'v54Brief3'],
  expect: 'Stay low behind the goods train, and follow it into the mountain. The walls keep you off: fly for the lamps, and shoot the cranes in the roof. Then turn round over the pass and come back in from the top.',
  suits: { by: 'turn', text: 'One that turns well is back at the mouth sooner. In the tunnel all of them are alike.' },
  lives: 5, par: 230, ranks: { S: 9500, A: 8000, B: 6000, easy: { S: 7800, A: 6800, B: 5000 }, hard: { S: 11000, A: 9000, B: 6400 } },
  hints: { down: 'Slow down before the mouth, and stay in the middle. A wall costs you a little, not the flight.' },
  bar: 'Seen', barOnly: true, look: 'snow', words: { 'The goods train': 'TRAIN', 'Into the mountain': 'IN HERE', 'Crane': 'CRANE', 'The last crane': 'LAST CRANE', Out: 'OUT' }, goal: { island: 'The Great Bore', reach: 6000 },
  start: { at: { ...over(spot(START, -30), 150), toward: spot(START + 900, -30) } },
  calls: { win: 'a54Win' },
  phases: [
    {
      goal: 'Behind the goods train', plan: 'Up the line, low, behind the goods train', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Low, behind the train', say: 'b54Go' },
      tips: [{ at: 6, toast: 'Stay under 250 m over the rails' }, { at: 25, toast: 'Swing wide to the right, then in' }],
      done: { toast: 'It is in. After it', say: 'w54In' }, rest: 0,
    },
    {
      goal: 'Into the mountain', plan: 'In after it, and through the mountain', mood: 'low',
      objective: { type: 'job' }, at: { x: DOWN.x, z: DOWN.z, y: 2050, toward: spot(L, 0) },
      start: { toast: 'Into the lower mouth, not too fast' },
      done: { toast: 'You are in the Bore' }, rest: 0,
    },
    {
      goal: 'The cranes', plan: 'Shoot down the cranes in the vault', mood: 'boss',
      objective: { type: 'job' }, at: { x: DOWN.x, z: DOWN.z, y: 2050, toward: spot(L, 0) },
      start: { toast: 'Cranes in the roof, ahead', say: 'a54Cranes' },
      done: { toast: 'Out, over the pass', say: 'v54Word' }, rest: 0,
    },
    {
      goal: 'Two are waiting', plan: 'Deal with those who wait over the pass', mood: 'boss',
      objective: { type: 'job' }, at: { x: TOP.x, z: TOP.z, y: TOP.y, toward: spot(U + 4200, 0) },
      done: { toast: 'Now back in, from the top', say: 'b54Back' }, rest: 0,
    },
    {
      goal: 'In again, from the top', plan: 'Back in from the top, and the last crane', mood: 'boss',
      objective: { type: 'job' }, at: { x: spot(U + 1700, 0).x, z: spot(U + 1700, 0).z, y: spot(U + 1700, 0).y + 330, toward: spot(U, 0) },
      done: { toast: 'It hangs by one chain. Once more', say: 'v54Chain' }, rest: 0,
    },
    {
      goal: 'The last chain', plan: 'Once more, and the last chain', mood: 'boss',
      objective: { type: 'job' }, at: { x: DOWN.x, z: DOWN.z, y: 2050, toward: spot(L, 0) },
      done: { toast: 'It is coming down. Get out', say: 'a54Out' }, rest: 0,
    },
    {
      goal: 'Out, under the gate', plan: 'Out, before the gate is down', mood: 'boss',
      objective: { type: 'job' }, at: { x: DOWN.x, z: DOWN.z, y: 1900, toward: { x: DOWN.x + 600, z: DOWN.z + 2400 } },
      done: { toast: 'Out, in the sleet', say: 'w54There' }, rest: 0,
    },
    {
      goal: 'Away from the mountain', plan: false, mood: null,
      objective: { type: 'job' }, at: { x: DOWN.x, z: DOWN.z, y: 1900, toward: { x: DOWN.x + 600, z: DOWN.z + 2400 } },
    },
  ],
  plan: () => { const way = []; for (let i = 0; i <= 9; i++) way.push(p2(spot(START + (L - START) * i / 9))); const inside = []; for (let i = 0; i <= 5; i++) inside.push(p2(spot(L + (U - L) * i / 5))); return { centre: [-900, 700], span: 11500, aims: ['0.0', '0.1', '1.0', '2.0', '2.1', '1.0', '1.0'], lines: [
    [{ t: 0, side: 'foe', units: { shape: 'cargo', n: 1, name: 'The goods train', at: way[4], to: way[7], h: 0 }, path: way.slice(4), h: 40, draws: 6, look: { at: way[5], d: 1.1, yaw: -30, pitch: 28 } }, { t: 0.4, side: 'goal', ring: { at: p2(spot(L)), r: 260, name: 'The lower mouth' } }],
    [{ t: 0.05, side: 'goal', ring: { at: p2(spot(HALL.from + 200, 100)), r: 340, name: 'The works' }, look: { at: p2(spot(HALL.from + 200)), d: 0.9, yaw: 10, pitch: 40 } }, { t: 0.4, ...me([way[2], way[6], ...inside], 300), draws: 5 }],
    [{ t: 0.05, ...foe('fighter', 2, 'Over the pass', [-3300, -4300], p2(spot(U + 900, 200)), 1500) }, { t: 0.4, ...me([p2(spot(U + 900, 200)), p2(spot(U)), ...inside.slice().reverse(), [600, 2600]], 500), draws: 5, look: { at: p2(spot(U)), d: 1.0, yaw: 170, pitch: 34 } }],
  ] }; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), Q = {}, CRANE = { id: 'crane', name: 'Crane', many: 'cranes', tag: 'CRANE', armour: 1000, score: 0, radius: 19, aim: 0, burn: 0, blast: 0.4, chain: 0, chainHit: 0 };
export class Bore44 extends Deep {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.gone = w.gone ?? []; this.passes = w.passes ?? 0; this.ghost = w.ghost ?? true; this.fell = !!w.fell; this.half = !!w.half; this.out1 = !!w.out; this.seen = 0; this.cranes = []; this.sites = []; this.inS = false; this.gate = 0; this.gateOn = false; this.col = null; this.look = null; this.drop = 0; trains(this.C).clear(); bore.help = false; bore.shut = {};
    this.goods = null; this.lamps(1); this.tun()?.whole?.();
  }
  tun() { return this.thing('line')?.bore ?? null; }
  lamps(k, a, b) { const T = this.tun(); if (!T) return; T.lamps(k); if (a != null) T.dark(a, b); else T.dark(); }
  place(s, side, up, out = _v) { const p = LINE.place(s, side, up, Q); return this.world(p.x, p.z, p.y, out); }
  begin(n) {
    this.tries = 0; if (!this.laid) { this.laid = true; this._look(); }
    if (n === 0) { this.goods = this.C.spawnTrain({ cars: ['motor', 'wagon', 'wagon', 'flat', 'wagon', 'ammo', 'ammo', 'van'], s: RUN, speed: 84, dir: 1, track: 1, calm: true, name: 'The noon goods train' }); for (const q of this.goods.cars) { q.k = { ...q.k, shy: () => 0 }; if (q.real) q.real.k = q.k; } this._pits();          // (no missile locks on the wagon he hides behind)
      }
    if (n >= 1 && n <= 5) { bore.help = true; if (!this.cranes.length) this._cranes(); } if (n > 5) bore.help = false; if (n > 0 && !this.goods) this.goods1 = true;
    if (n === 3) { const p = K(-5200, -13000); this.wait = this.come(this.level === 'easy' ? 1 : 2, 'fighter', p.x, p.z, 420, over(spot(U + 700, 0), 300), { hold: this.pick({ easy: 9, normal: 6, hard: 4 }) }); for (const e of this.wait) e.low = 90; this.tell.toast('Two of them, over the pass', 'bad'); }
    if (n === 4) this._dark();
    if (n === 5) { this.came?.remove?.(); this.came = null; this.lamps(1); this.tun()?.red?.(1); this.tun()?.sparks?.(1.6); for (const r of this.sites) r.sleeps = false; }
    if (n === 6) this._let();
    if (n === 7 && !this.out1) this._shutUp();
  }
  _look() { if (this.tell.scenery?.()?.line && globalThis.document?.body?.classList?.contains) import('./bore-look.js').then(l => { if (!this.over1) this.look = l.tunnelLook?.(this) ?? null; }, e => console.warn('The cranes did not come:', e)); }
  // two gun places beside the lower mouth, asleep until somebody has seen him
  _pits() { const a = spot(L - 190, 150), b = spot(L - 520, -95), k = { armour: 70, gunHit: this.pick({ easy: 1.3, normal: 1.8, hard: 2.4 }), flakHit: 5, flakEvery: 2.6 }; this.sites = [{ kind: 'gun', x: a.x, z: a.z, k, r: null, dead: false, sleeps: true }, { kind: 'gun', x: b.x, z: b.z, k, r: null, dead: false, sleeps: true }]; }
  _guns() { // (whoever is in the mountain has nothing to do with them: no box through the rock)
    for (const q of this.sites) { if (q.dead) continue; if (q.r && !q.r.e.alive) { q.dead = true; this.shots = (this.shots ?? 0) + 1; continue; } const want = !bore.inside; if (want && !q.r) { q.r = this.raise({ kind: q.kind, x: q.x, z: q.z, k: q.k }); if (q.r && q.hp) q.r.e.hp = q.hp; } else if (!want && q.r) { q.hp = q.r.e.hp; this.lower(q.r); q.r = null; } if (q.r) this.sleep(q.r, q.sleeps); }
    for (const T of [this.goods, this.came]) if (T) T.hidden = bore.inside;
  }
  // (a crane has a place in the fight only while he is in the tunnel and near it)
  _cranes() { this.cranes = CRANES.map((c, i) => ({ ...c, i, up1: c.up, r: null, dead: false, fall: 0 })).filter(c => !this.gone.includes(c.i)); }
  _crane(c, want) {
    if (!want) { if (c.r) { this.lower(c.r); c.r = null; } return; } if (!c.r) { const q = spot(c.s, c.side, c.up); c.r = this.raise({ kind: 'fuel', as: 'crane', x: q.x, z: q.z, y: q.y, even: true, k: c.last ? { ...CRANE, name: 'The last crane', tag: 'LAST CRANE' } : CRANE }); if (!c.r) return; }
    if (c.r.e.hp < 985) this._hit(c);
  }
  // The lamps go out before him, and a locomotive comes up out of the dark
  _dark() { this.lamps(0.10); this.tun()?.sparks?.(1.6); this.goods?.remove?.(); this.goods = null; this.came = null; }
  _meet() { this.came = this.C.spawnTrain({ cars: ['motor', 'gun', 'ammo', 'ammo', 'wagon', 'ammo', 'van'], s: L + 380, speed: 46, dir: 1, track: 0, calm: true, name: 'A train' }); this.tell.toast('A light, coming toward you', 'bad'); this.tell.boom?.(this.came.cars[0].pos, 0.9, 'shipHorn'); this.once('w54Light', 7, 0.2, 5); }
  _hit(r) { if (r.last && !this.half) { this.half = true; this.lower(r.r); r.r = null; this.tell.boom?.(this.place(r.s, r.side, r.up1), 1, 'hullGroan'); for (let i = 0; i < 14; i++) this.C._spawn?.('spark', _v, rnd(30), 10 * Math.random(), rnd(30), 1.3, 1.2, 0.2); this.tell.toast('A chain goes. It hangs by the other', 'good'); return; } r.dead = true; r.fall = 0.01; this.gone.push(r.i); this.lower(r.r); r.r = null; this.tell.boom?.(this.place(r.s, r.side, r.up1), 0.9, 'debris'); for (let i = 0; i < 14; i++) this.C._spawn?.('spark', _v, rnd(30), 10 * Math.random(), rnd(30), 1.1, 1.1, 0.2); this.tell.toast(r.last ? 'The last crane lets go' : `A crane is down: ${3 - this.gone.length} left`, 'good'); }

  // ---- the end of it: the barrel comes down, the powder burns behind him, and the gate at the mouth he is making for
  _let() { this.fell = true; const T = this.tun(); T?.red?.(1); this.lamps(1); T?.red?.(1); this.tell.boom?.(this.C.player.pos, 1, 'glacierFall'); this.mouth = this._ahead(); this.gateOn = true; this.gate = 0; this.col = bore.inside ? { s: bore.s - 420 * this.mouth.way, t: 0 } : null; this.once('b54Gate', 7, 1.6, 6); }
  _ahead() { const F = this.C.player.fwd, p = LINE.at(bore.inside ? bore.s : L, Q), up = F.x * -Math.sin(p.heading) + F.z * -Math.cos(p.heading) > 0; return up ? { s: U, way: 1 } : { s: L, way: -1 }; }
  _chase(dt) {
    const c = this.col, C = this.C, P = C.player; if (!c || !bore.inside) return; c.t += dt; const w = this.mouth.way, gap = (bore.s - c.s) * w, v = C.flight?.speed ?? 200; c.s += w * clamp(v * (gap > 340 ? 1.15 : gap > 170 ? 1.0 : 0.92), 130, this.pick({ easy: 200, normal: 220, hard: 240 })) * dt; this.gap = gap;
    if ((c.d = (c.d ?? 0) - dt) <= 0) { c.d = 0.09; this.place(c.s + w * 260 * Math.random(), rnd(52), 8 + 60 * Math.random(), _w); C._spawn?.(Math.random() < 0.6 ? 'fire' : 'soot', _w, rnd(8), 6, rnd(8), 1.6, 12, 44); if (Math.random() < 0.22) { this.place(c.s + w * 60, rnd(30), 8, _w); C.groundBlast?.(_w, 1.6); this.tell.boom?.(_w, 0.7, 'fuelBlast'); } }
    if (gap < 60 && !P.dead && (this.hurtT = (this.hurtT ?? 0) - dt) <= 0) { this.hurtT = 0.5; C._hurt?.(this.pick({ easy: 3, normal: 5, hard: 7 }), 'fire'); this.once('w54Behind', 6, 0, 4); }
  }
  // the gate comes down as fast as he is slow, and sticks before it is shut: a strip of daylight 44 metres high is left for whoever comes late
  _gate(dt) { if (!this.gateOn) return; const far = bore.inside ? Math.abs(bore.s - this.mouth.s) : 0, v = Math.max(120, this.C.flight?.speed ?? 200), left = far / v; this.gate = Math.min(GATE, this.gate + dt * clamp((GATE - this.gate) / Math.max(0.5, left + 0.35), 0, 0.4)); }
  get open() { return BORE.h * (1 - this.gate); }          // (metres of daylight under it)
  _shutUp() { // it is over: the mountain coughs
    this.out1 = true; this.gate = 1; bore.shut = { bore: true }; const m = this.mouth ?? { s: L, way: -1 }; this.coughT = 13; this.place(m.s + m.way * 20, 0, 40, _v); this.at1 = _v.clone(); this.tell.boom?.(_v, 1, 'glacierFall'); this.C.groundBlast?.(_v, 4); this.C.scars?.columns?.add?.(_w.copy(_v), 0.9, 900, this.C.now);
    const B = this.tell.boss?.(); if (B?.glimpse && m.s === L) { const e = spot(L - 620, 330, 120), eye = this.here(e.x, e.z, e.y, new THREE.Vector3()), at2 = this.place(L, 0, 60, new THREE.Vector3()); B.glimpse({ s: 4.2, eye, at: at2, fov: 52 }); }
  }
  _cough(dt) { if (!(this.coughT > 0) || !this.at1) return; this.coughT -= dt; if ((this.cT = (this.cT ?? 0) - dt) > 0) return; const u = 1 - this.coughT / 13, m = this.mouth ?? { s: L, way: -1 }, p = LINE.at(m.s, Q), w = m.way, dx = -Math.sin(p.heading) * w, dz = -Math.cos(p.heading) * w; this.cT = 0.08 + 0.3 * u; this.place(m.s + w * 15, rnd(60), 10 + 80 * Math.random(), _v); this.C._spawn?.(Math.random() < 0.45 * (1 - u) ? 'fire' : 'soot', _v, dx * 70 * (1 - 0.7 * u), 10, dz * 70 * (1 - 0.7 * u), 5, 16, 80); this.air?.puff?.(_v.x, _v.y, _v.z, dx * 60 * (1 - u), 8, dz * 60 * (1 - u), 6, 18, 90, 1, 0.55); }

  // stones and dust out of the vault, before him
  _shake(dt) { if (!bore.inside || (this.sT = (this.sT ?? 0) - dt) > 0) return; this.sT = 0.16; const k = this.C.player.fwd, p = LINE.at(bore.s, Q), w = k.x * -Math.sin(p.heading) + k.z * -Math.cos(p.heading) > 0 ? 1 : -1, s = bore.s + w * (160 + 420 * Math.random()); if (s < L + 20 || s > U - 20) return; this.place(s, rnd(58), 104, _w); this.C._spawn?.('dust', _w, 0, -26, 0, 2.4, 3, 18); if (Math.random() < 0.4) this.C._spawn?.('clod', _w, rnd(5), -8, rnd(5), 3, 1.6, 1.4); }
  // where he is: in it, out of it, which end he came out of
  _where(n) {
    const P = this.C.player, in1 = bore.inside && bore.id === 'bore' && bore.in > 25; if (P.dead) { this.inS = in1; return; }
    if (in1 && !this.inS) { this.inS = true; this.passes++; this.tell.boom?.(P.pos, 0.5, 'gustFront'); }
    if (!in1 && this.inS && !bore.inside) { this.inS = false; this.end = Math.abs(LINE.near(this.map(P.pos, Q).x, Q.z) - U) < 900 ? U : L; if (n === 4 || n === 5) this.tries = (this.tries ?? 0) + 1; if (n === 4 && !this.half || n === 5) this.tell.toast('Round, and in again', 'bad'); }
  }
  // seen: over the edge of the line, or beside it, or before the train
  _eyes(dt) {
    const P = this.C.player, q = this.map(P.pos, this._mq ??= {}), b = LINE.beside(q.x, q.z, P.pos.y, this._mb ??= {}), high = !b || b.up > 260, ahead = b && this.goods && b.s > this.goods.s + 250, v = high ? (b && b.up < 420 ? 0.10 : 0.17) : ahead ? 0.16 : -0.13; this.high = high;
    this.seen = clamp(this.seen + v * this.pick({ easy: 0.7, normal: 1, hard: 1.35 }) * dt, 0, 1); this.sure = this.seen; if (this.seen > 0.55 && v > 0 && !this.warned) { this.warned = true; this.tell.toast(ahead ? 'Stay behind the train' : 'Too high: down to the train', 'bad'); this.tell.beep?.(620, 0.2, 0.12); } if (this.seen < 0.2) this.warned = false;
    if (this.seen >= 1 && this.ghost) { this.ghost = false; for (const r of this.sites) r.sleeps = false; this.tell.toast('They have seen you: guns at the mouth', 'bad'); this.once('v54Seen', 6, 0.3, 7); }
  }
  again() { // shot down: in it he begins again before the mouth he came in by; outside where the part begins
    const n = this.phase; if (n < 1) return false; const p = n === 6 ? null : this.m.phases[n].at; this.inS = false; bore.inside = false; if (!p) { const o = this.mouth?.s === U ? this.m.phases[3].at : this.m.phases[7].at; this.tell.setOff(this.goal.x + o.x, o.y, this.goal.z + o.z, o.toward.x - o.x, o.toward.z - o.z); this.saved = true; return true; } this.tell.setOff(this.goal.x + p.x, p.y, this.goal.z + p.z, p.toward.x - p.x, p.toward.z - p.z); return true;
  }

  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player; this._where(n); if (n === 0) this._eyes(dt); else this.sure = null; if (!this.sites.length && n > 0) this._pits(); this._guns();
    // nothing of the inside is known outside; the last crane is only to be had when he comes back
    const see = bore.inside && bore.id === 'bore' && n >= 1 && n <= 5; for (const c of this.cranes) if (!c.dead) this._crane(c, see && (!c.last || (n === 4 ? !this.half : n === 5)) && Math.abs(bore.s - c.s) < 1500);
    for (const r of this.cranes) if (r.fall > 0 && !r.down) { r.v = (r.v ?? 0) + 9.8 * dt; r.fall += r.v * dt; if (r.fall > r.up1 - 6) { r.down = true; this.place(r.s, r.side, 5, _v); C.groundBlast?.(_v, r.last ? 3 : 1.4); this.tell.boom?.(_v, r.last ? 1 : 0.8, r.last ? 'bigBoom' : 'debris'); } }
    if (this.goods && n < 2) for (const q of this.goods.cars) { if (q.e) q.e.truce = true; if (n === 0 && !q.alive && this.seen < 1) this.seen = 1; }          // (his gun does not go off by itself at the wagon he hides behind; whoever shoots it is seen)
    if (n === 0) { const T = this.goods, d = T ? P.pos.distanceTo(T.cars.at(-1).pos) : 0; f.far = T ? Math.max(0, L - T.s) : 0; f.complete = !T || T.s > L + 40; if (this.pt > 8) this.once('b54Noon', 5, 0, 8); if (this.pt > 18) this.once('w54Slow', 5, 0, 7); void d; }
    else if (n === 1) { this.place(L, 0, 0, _v); f.far = Math.max(0, this.far(_v)); f.complete = this.inS && Math.min(bore.s - L, U - bore.s) > 130; if (this.pt > 30 && !this.inS) this.once('b54Middle', 5, 0, 8); }
    else if (n === 2) { f.total = 2; f.done = Math.min(2, this.gone.filter(i => !CRANES[i].last).length); if (this.inS && bore.s > HALL.from - 250) this.once('w54What', 7, 0, 5); f.complete = !this.inS && this.passes > 0 && this.pt > 1.5; }
    else if (n === 3) { let up = 0; for (const e of this.wait ?? []) if (e.alive && !this.leaving.has(e)) up++; f.left = Math.max(0, 55 - this.pt); f.total = this.wait?.length ?? 0; f.done = f.total - up; f.complete = this.pt > 5 && (!up || this.pt > 55); if (this.pt > 9) this.once('t54Lamps', 6, 0, 9); if (f.complete) for (const e of this.wait ?? []) if (e.alive) this.home(e, e.pos.x - P.pos.x || 1, e.pos.z - P.pos.z); }
    else if (n === 4) {
      f.total = 3; f.done = this.gone.length; if (this.inS && !this.came && bore.s < U - 160) { this._meet(); this.once('w54Dark', 6, 1.4, 5); } if (this.came && !this.came.gone && this.came.s > U + 260) { this.came.remove(); this.came = null; if (this.inS) this.came = null; }
      f.complete = !!this.half && !this.inS; if (this.half) f.done = 2; if (this.tries >= 2 && this.inS && !this.half && Math.abs(bore.s - CRANES[2].s) < 260) { const r = this.cranes.find(r => r.last); if (r && !r.dead) this._hit(r); }          // (nobody goes round for ever: from the third time on it gives way by itself)
      if (this.pt > 40 && !this.inS && !this.half) this.once('b54Again', 5, 0, 8);
    } else if (n === 5) { f.total = 1; f.done = this.gone.includes(2) ? 1 : 0; f.complete = f.done > 0; this._shake(dt); if (this.tries >= 2 && this.inS && Math.abs(bore.s - CRANES[2].s) < 260 && !f.complete) { const r = this.cranes.find(r => r.last); if (r && !r.dead) this._hit(r); } if (this.inS && bore.in > 300) this.once('w54Red', 6, 0, 6); }
    else if (n === 6) { this._gate(dt); this._chase(dt); f.far = bore.inside ? Math.abs(bore.s - this.mouth.s) : 0; f.complete = this.pt > 1 && !bore.inside && !P.dead; if (this.saved) f.complete = !P.dead; if (bore.inside && bore.in < 12 && !this.under) { this.under = true; if (bore.up > this.open + 6 && !P.dead) { C._hurt?.(this.pick({ easy: 10, normal: 18, hard: 26 }), 'gate'); this.tell.toast('That was the gate', 'bad'); } else { this.clean = true; this.tell.boom?.(P.pos, 1, 'towerFall'); } } }
    else { f.left = Math.max(0, 14 - this.pt); f.complete = this.pt > 14; this._cough(dt); if (this.pt > 5) this.once('b54Shook', 6, 0, 8); if (this.pt > 9.5) this.once('t54Delay', 5, 0, 8); }
    this.look?.step?.(dt);
  }
  points(put, n) {
    if (n === 0) { const T = this.goods; if (T) { if (T.s < L - 700) { const p = T.cars.at(-1).pos; put(p.x, p.y + 14, p.z, 'The goods train'); } else { this.place(L, 0, 60, _v); put(_v.x, _v.y, _v.z, 'Into the mountain'); } } return; }
    if (n === 3 || n === 7) return; const way = this.C.player.fwd;
    if (bore.inside) { for (const r of this.cranes) if (r.r && !this.boxed(r.r.e)) put(r.r.e.pos.x, r.r.e.pos.y, r.r.e.pos.z, r.last ? 'The last crane' : 'Crane'); const p = LINE.at(bore.s, Q), k = way.x * -Math.sin(p.heading) + way.z * -Math.cos(p.heading) > 0 ? 1 : -1, end = k > 0 ? U : L; if (n === 6 || Math.abs(end - bore.s) < 1300) { const s = Math.abs(end - bore.s) < 620 ? end + k * 40 : bore.s + k * 620; this.place(s, 0, n === 6 ? 24 : 56, _v); put(_v.x, _v.y, _v.z, 'Out'); } return; }
    if (n === 1 || n === 2 || n === 4 || n === 5) { const s = n < 4 || n === 5 && !this.tries ? L : this.end === L || this._south() ? L : U; this.place(s, 0, 60, _v); put(_v.x, _v.y, _v.z, 'Into the mountain'); }
  }
  _south() { if (this.end != null) return this.end === L; const P = this.C.player.pos; this.place(L, 0, 0, _w); const a = this.far(_w, P); this.place(U, 0, 0, _w); return a < this.far(_w, P); }
  glow(S1, cam) { for (const r of this.cranes) { if (r.down || !bore.inside) continue; this.place(r.s, r.side, r.up1 - (r.fall ?? 0) - 3, _w); const d = _w.distanceTo(cam); if (d > 1700) continue; S1.add(_w, Math.max(2.2, d * 0.006), r.last ? 24 : 16, r.last ? 9 : 14, r.last ? 3 : 9, 0, 0, 0); if (Math.random() < 0.02) this.C._spawn?.('spark', _w, rnd(9), -4, rnd(9), 0.9, 0.9, 0.2); } }
  mine(e) { return this.own.some(r => r.e === e); }
  rows() { const out = []; if (this.gone.length) out.push(['Cranes', String(this.gone.length), this.gone.length * 700]); if (this.fell && this.phase > 6) { out.push(['The barrel', 'On the floor', 1500]); if (this.passes <= 3) out.push(['Times through the mountain', String(this.passes), 1000]); if (this.clean) out.push(['Under the gate', 'Clean', 500]); } if (this.ghost && this.phase > 0) out.push(['Seen on the way up', 'No', 700]); return [...out, ...this.mercy()]; }
  keep() { return { ...super.keep(), gone: [...this.gone], passes: this.passes, ghost: this.ghost, half: !!this.half, fell: this.fell, out: this.out1 }; }
  tellTest() { return `bore ${bore.inside ? `s ${Math.round(bore.s - L)} side ${Math.round(bore.side)} up ${Math.round(bore.up)}` : '-'} passes ${this.passes} gone ${this.gone.join('')} seen ${this.seen.toFixed(2)} gate ${this.open.toFixed(0)} gap ${Math.round(this.gap ?? 0)} [${this.C.enemies.filter(e => e.site && e.alive).map(e => e.kind + (e.car ? '*' : '') + (e.friend ? 'f' : '')).join(' ')}]`; }
  release() { super.release(); this.over1 = true; trains(this.C).clear(); bore.help = false; bore.shut = {}; this.tun()?.whole?.(); this.look?.remove?.(); this.look = null; }
}
const GATE = 1 - 44 / BORE.h;
void SKYWARD; void line;
