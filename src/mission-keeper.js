// "The Stairkeeper", the fiftieth, the act's boss (docs/BOSSES.md): a fortress on all four rails, with a gun as long as the train, comes down over the pass for the dams and the towns, on time, the Stationmaster herself at the regulator.
// What it is, how it fights, drives and ends is KEEPER's: src/keeper.js and the stage (src/boss.js). `Keeper50` is the mission's side: the quiet before (the line is empty, the rails begin to sing, the snow comes off the mountains by itself,
// every lamp goes red), who says what and when, what is at stake below (each great shell that goes down the valley at the towns is counted), who comes to help the slow, what he has left when he is taken up again, and the morning after.
// No page in it: it runs in Node.
import * as THREE from 'three';
import { game, on } from './game.js';
import { High, at, me, foe, p2, clamp } from './peak-kit.js';
import { behind, wantBehind } from './behind.js';

const H = at('The Harp'), SEEN = 21;          // (seconds that something is not right before it is seen)
const LINE = [[4400, -15800], [3000, -12200], [900, -10600], [1500, -9300], [2400, -8000], [900, -5400], [-300, -3300], [-900, -3000]].map(([x, z]) => p2(H(x, z)));
export const KEEPER = {
  id: 'the-stairkeeper', name: 'The Stairkeeper', place: 'The Stair', sky: 'redsnow', hour: 'Dusk, after the storm', kind: 'last battle', act: 5, area: 'peaks',
  blurb: 'A fortress on four rails comes down the mountain, on time.',
  medal: { name: 'The Stairkeeper', text: 'Stop the Stairkeeper above the towns.' },
  checkpoints: true, look: 'snow', words: { 'High Halt': 'HIGH HALT', 'The Stairkeeper': 'THE STAIRKEEPER', 'The lower mouth': 'IT COMES OUT HERE' },
  brief: ['a60Brief1', 'b60Brief2', 'v60Brief3'],
  expect: 'It comes over the pass, goes down through the Bore, and stops on the Harp to fire. Take the guns off its roofs, then the engines between its carriages, then the great gun. When it fires at the mountain above you, get out from under.',
  suits: { by: 'missiles', text: 'One that carries many missiles, and climbs well.' },
  lives: 7, leaks: 6, par: 400, ranks: { S: 9500, A: 7500, B: 4800, easy: { S: 7800, A: 6200, B: 4000 }, hard: { S: 11500, A: 9000, B: 5800 } },
  through: { one: 'A great shell', many: 'great shells', row: 'Shells', why: 'The towns were hit' },
  hints: { leak: 'On the Harp every hit on the great gun delays its next shell. Leave the small guns alone.', down: 'Watch for the words across the picture. The mountain comes down where the gun points.' },
  goal: { island: 'The Harp', reach: 2600 },
  start: { at: { ...H(1700, -4300), y: 2550, toward: H(2900, -12200) } },
  calls: { lastLeak: 'a60Near', win: 'a60Win' },
  phases: [
    {
      goal: 'Up to High Halt', plan: 'Fly up the line to High Halt, and look', mood: null,
      objective: { type: 'job' },
      start: { toast: 'Up the valley, to High Halt', say: 'a60Go' },
      done: { toast: 'It is on time' }, rest: 0,
    },
    {
      goal: 'Guns on its roofs', plan: 'Shoot the guns off its roofs', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...H(900, -8800), y: 3050, toward: H(3000, -12200) },
      done: { toast: 'Its roofs are silent' }, rest: 0,
    },
    {
      goal: 'The engines', plan: 'Hit the engines between its carriages when they blow off steam', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...H(1300, -4600), y: 2450, toward: H(2400, -8000) },
      done: { toast: 'It has stopped' }, rest: 0,
    },
    {
      goal: 'The great gun', plan: 'Hit the great gun when its breech opens', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...H(700, 400), y: 2150, toward: H(-900, -3000) },
      done: { toast: 'The gun is silent' }, rest: 0,
    },
    {
      goal: 'Morning', plan: false, mood: null, turn: ['firstlight', 11],
      objective: { type: 'job' }, at: { ...H(700, 400), y: 2150, toward: H(-900, -3000) },
    },
  ],
  plan: () => ({ centre: [1800, -5400], span: 21500, aims: ['0.0', '0.2', '1.0', '2.0'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(H(3000, -12200)), r: 620, name: 'High Halt' }, look: { at: p2(H(3000, -12200)), d: 0.9, yaw: -20, pitch: 30 } }, { t: 0.2, ...me([p2(H(1700, -4300)), p2(H(2400, -8000)), p2(H(2900, -11400))], 700), draws: 3 }, { t: 0.29, ...foe('fort', 1, 'The Stairkeeper', LINE[0], LINE[1], 60), path: LINE.slice(0, 3), draws: 5 }],
    [{ t: 0.05, ...foe('fort', 1, 'Through the Bore', LINE[2], LINE[4], 60), path: LINE.slice(2, 7), draws: 6, look: { at: LINE[4], d: 1.0, yaw: 25, pitch: 32 } }],
    [{ t: 0.05, side: 'goal', ring: { at: [0, 0], r: 900, name: 'The Harp' }, look: { at: [0, 0], d: 1.0, yaw: -30, pitch: 28 } }, { t: 0.1, ...me([p2(H(1700, -4300)), LINE[1], LINE[0]], 3400), draws: 2.5 }, { t: 0.4, side: 'foe', beacon: { at: p2(H(-1300, 800)), r: 2300, name: 'The towns, in its reach' } }],
  ] }),
  *ahead(C) { wantBehind('keeper'); let n = 0; while (!behind('keeper') && n++ < 1800) yield 'wait'; if (C?.jet) yield* behind('keeper')?.keeper?.(C)?.ahead?.() ?? []; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), ROOFS = ['turret', 'launcher', 'radar'], NEWS = ['bore', 'harp', 'shell', 'down', 'step'];
let who = null; for (const k of NEWS) on(`keeper:${k}`, d => who?._news(k, d));          // (one ear for the whole game: whoever flies the fiftieth now hears it)
export class Keeper50 extends High {
  constructor(...a) { super(...a); wantBehind('keeper')?.catch?.(() => {}); const w = this.was; this.K = null; this.omen = null; this.shown = !!w; this.gone0 = new Set(w?.gone ?? []); this.parts = w?.parts ?? 0; this.pay = w?.pay ?? 0; this.dodged = w?.dodged ?? 0; this.shells = w?.shells ?? 0; this.wearT = 0; this.helpT = 0; this.theirs = new Set(); this.down1 = false; who = this; this._send(); }
  _send() {
    const Q = behind('keeper'), C = this.C, w = this.was; if (!Q?.keeper || this.K) return; const K = this.K = Q.keeper(C); K.take?.();
    if (w) { C.spawnKeeper?.({ film: false, at: w.where ?? 'harp', gone: [...this.gone0] }); this.shown = true; }
  }
  _news(k, d) {
    if (this.phase < 1) return; if (k === 'bore') { if (d?.in ?? d) this.once('b60Bore', 7, 0.4, 12); else this.once('b60Out', 8, 0, 5); }
    else if (k === 'shell') { this.shells++; this.tell.leaked(); this.once('v60Shell', 7, 0.8, 8); }
    else if (k === 'down') { this.down1 = true; }
  }
  count(...kinds) { const K = this.K; let n = 0; if (K) for (const e of K.slots) if (kinds.includes(e.fort?.kind) && !K.left[e.fortI]) n++; return n; }
  total(...kinds) { const K = this.K; let n = 0; if (K) for (const e of K.slots) if (kinds.includes(e.fort?.kind)) n++; return n; }
  begin(n) {
    this.wearT = 0; this.helpT = 0; this.helped = 0; if (n === 1) { this.after3(12, () => this.once('w60Street', 6, 0, 5)); this.after3(this.pick({ easy: 38, normal: 52, hard: 78 }), () => this._wings()); } if (n === 2) this.after3(12, () => this._wings()); if (n === 3) { this.after3(28, () => this.once('v60Harp', 4, 0, 14)); this.after3(48, () => this.once('v60Leave', 7, 0, 18)); }
    if (n === 4) { this.after3(7.5, () => this.once('b60Clocks', 7, 0, 9)); this.after3(17.2, () => this._look()); this.after3(27.5, () => this.once('b60Board', 7, 0, 8)); }
  }
  // Whistler and Ember Two come when it has been going on for a while
  _wings(late = false) { if (this.winged) return; this.winged = true; const l = this.C.spawnFriends?.(2, { bearing: 150, distance: 900, hold: 4, quiet: true }) ?? []; l.forEach((f, i) => { f.name = i ? 'Ember Two' : 'Whistler'; f.hp = f.maxHp = 700; f.after = 'jets'; }); if (l.length && !late) { this.tell.toast('Whistler and Ember Two are with you', 'good'); this.once('i60With', 6, 0.3, 9); } this.mates = l; }
  // who is slow is helped: after a while in one step what is left of it wears thin, down to the one hit that is his
  _wear(dt, n) {
    const K = this.K, most = n === 2 ? this.pick({ easy: 22, normal: 34, hard: 60 }) : n === 3 ? this.pick({ easy: 25, normal: 36, hard: 70 }) : this.pick({ easy: 30, normal: 42, hard: 70 }); if (n < 1 || n > 3 || this.C.player.dead) return; this.wearT += dt; if (this.wearT < most) return; const k = dt * Math.min(3, 1 + (this.wearT - most) / 60);
    for (const e of K.slots) { if (K.left[e.fortI] === false) continue; const kind = e.fort?.kind, on = n === 1 ? ROOFS.includes(kind) : n === 2 ? kind === 'engine' : kind === 'core'; if (!on) continue; const low = n === 3 ? 90 : 40, by = n === 3 ? 11 : 4; if (e.hp > low) { e.hp = Math.max(low, e.hp - by * k); if (K.hpWas) K.hpWas[e.fortI] = Math.min(K.hpWas[e.fortI], e.hp); } }
  }
  // ...and they do not only look on: when it goes on too long they take a gun or an engine themselves (it is not on his account)
  _mates(dt, n) {
    if (n < 1 || n > 2 || !this.winged || this.helped >= 2 || this.wearT < (n === 1 ? this.pick({ easy: 40, normal: 55, hard: 90 }) : this.pick({ easy: 45, normal: 65, hard: 110 })) || (this.helpT -= dt) > 0) return; const by = this.mates?.find(f => f.alive), K = this.K, C = this.C; if (!by) return;
    const e = K.slots.find(e => e.alive && K.left[e.fortI] !== false && e !== C.target && (n === 1 ? ['turret', 'radar'] : ['engine']).includes(e.fort?.kind)); if (!e) return; this.helpT = 24; this.helped++; this.theirs.add(e.fortI); C._kill(e, 'missile', by); this.tell.toast(`${by.name} took that one`, 'good');
  }
  step(dt, n, run) {
    void run; if (!this.K) this._send(); const f = this.facts, K = this.K, P = this.C.player;
    if (n === 0) {
      this.world(3000, -12200, 2400, _v); const d = this.far(_v); f.far = Math.max(0, d - 1200); if (this.omen == null && (d < 5600 || this.pt > 16) && this.pt > 8) this.omen = 0;
      if (this.omen != null) { this.omen += dt; const k = Math.min(1, this.omen / SEEN); K?.omen?.(k); game.boss?.omen?.(k); if (this.omen > 1.5) this.once('b60Rails', 7, 0, 7); if (this.omen > 9) this.once('i60Snow', 6, 0, 6); if (this.omen > 14.5) this.once('b60Red', 7, 0, 6); if (this.omen >= SEEN && !P.dead && K) { this.shown = true; this.C.spawnKeeper?.({ film: true, at: 'north' }); f.complete = true; } }
      return;
    }
    if (!K) { f.complete = false; return; } if (!this.shown) { this.shown = true; this.C.spawnKeeper?.({ film: false, at: 'north' }); }
    for (let i = 0; i < K.slots.length; i++) if (K.left[i] === false && !this.gone0.has(i)) { this.gone0.add(i); if (!this.theirs.has(i)) { this.parts++; this.pay += K.slots[i].k?.score ?? 300; } }
    const S1 = game.boss?.b, was = this.blowOn; this.blowOn = S1 ?? null; if (was && !S1 && P.damage <= (this.dmg0 ?? 0) + 30) this.dodged++; if (S1 && !was) this.dmg0 = P.damage;
    const falling = K.phase === 'falling' || (K.phase === 'none' && this.pt > 3) || this.down1, at0 = K.step ?? (K.phase === 'open' ? 2 : 0); this._wear(dt, n); this._mates(dt, n);
    if (n < 4 && !falling) this._near(dt, K, P);
    if (n === 1) { f.total = K.need?.[0] ?? 6; f.done = Math.min(f.total, this.count(...ROOFS)); f.complete = f.done >= f.total || at0 > 0 || falling; }
    else if (n === 2) { f.total = K.need?.[1] ?? 4; f.done = Math.min(f.total, this.count('engine')); f.complete = f.done >= f.total || at0 > 1 || falling; }
    else if (n === 3) { f.total = 0; f.complete = falling; }
    else { f.left = undefined; f.complete = this.pt > 34; }
  }
  // It is out of his sight and more than 1,200 m off (nearer than that a slow jet is a mark for its guns), and he does nothing about his speed: the jet eases off by itself (from 505 knots to some
  // 410), so that the way back to it is a short one. (Throttle, air brake and the turn are his as ever; what turns tighter is the boss's own `swing`.)
  // (The word on how to look at it is the boss's: src/boss.js.)
  _near(dt, K, P) {
    const F = game.flight; if (!F || P.dead || !K.busy || K.hidden || game.boss?.film) return; _v.subVectors(K.pos, F.pos); const d = _v.length(), off = _v.dot(F.forward) < 0.35 * d;
    if (off && d > 1200 && d < 3200 && (F.boost ?? 0) < 0.15 && F.speed > 208) F.speed = Math.max(208, F.speed - 58 * dt);
  }
  // the morning after: the first light on the pass, and the one lit window of signal box nine. (Asked again until the film of the end is over)
  _look() {
    const B = game.boss; if (!B?.glimpse || this.looked || this.pt > 27) return; const H = this.thing('halt'), b = H?.box ?? { x: 3145, z: -12258 }, at1 = this.world(b.x, b.z, 0, new THREE.Vector3()), eye = this.world(b.x - 34, b.z + 52, 0, new THREE.Vector3()); at1.y = (b.y ?? this.land(at1.x, at1.z) + 6) + 1; eye.y = Math.max(this.land(eye.x, eye.z) + 6, at1.y + 5);
    if (B.glimpse({ s: 7.5, eye, at: at1, fov: 46 })) { this.looked = true; this.thing('halt')?.light?.(1); this.once('b60Board', 8, 0.6, 10); } else this.after3(0.5, () => this._look());
  }
  points(put, n) {
    const K = this.K; if (n <= 0) { this.world(3000, -12200, 0, _w); put(_w.x, this.land(_w.x, _w.z) + 60, _w.z, 'High Halt'); return; } if (n >= 4 || !K?.busy) return; if (K.hidden && K.leadAt) { put(K.leadAt.x, K.leadAt.y + 90, K.leadAt.z, 'The lower mouth'); return; } if (!game.boss?.leading && K.pos.distanceTo(this.C.player.pos) > 2600) put(K.pos.x, K.pos.y + 160, K.pos.z, 'The Stairkeeper');
  }
  again() { const K = this.K; if (!K?.busy || this.phase < 1) return false; const back = K.behind?.() ?? null, h = K.heading ?? 0, x = back?.x ?? K.pos.x + Math.sin(h + 0.5) * 2400, z = back?.z ?? K.pos.z + Math.cos(h + 0.5) * 2400, y = Math.max(this.land(x, z) + 260, K.pos.y + 500); this.tell.setOff(x, y, z, K.pos.x - x, K.pos.z - z); return true; }
  rows() { const out = []; if (this.parts) out.push(['Parts shot away', String(this.parts), this.pay]); if (this.dodged) out.push(['Out of its great blows', String(this.dodged), Math.min(6, this.dodged) * 250]); if (this.down1 && !this.shells) out.push(['Not one shell on the valley', 'Yes', 1500]); return [...out, ...this.mercy()]; }
  keep() { const K = this.K; return { ...super.keep(), where: this.phase >= 3 ? 'harp' : this.phase === 2 ? K?.where ?? 'north' : 'north', gone: [...this.gone0], parts: this.parts, pay: this.pay, dodged: this.dodged, shells: this.shells }; }
  tellTest() { const K = this.K; return K ? `${K.phase} ${K.where ?? ''} s ${Math.round(K.s ?? 0)} step ${K.step ?? '-'} roofs ${this.count(...ROOFS)} engines ${this.count('engine')} blow ${game.boss?.b?.B?.kind ?? '-'} shells ${this.shells} off ${Math.round(K.dist ?? 0)}` : 'not here'; }
  release() { super.release(); if (who === this) who = null; const K = this.K; this.K = null; game.boss?.clear?.(); if (K && (K.busy || K.hulk)) K.clear?.(); K?.off?.(); }
}
void clamp; void me;
