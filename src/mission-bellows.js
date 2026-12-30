// "The Bellows", the sixtieth, the act's boss (docs/BOSSES.md): the first real shot is meant for a city four hundred kilometres off, so that it signs. He flies into the crater to stop it; the birds are gone, the smoke leans, the scaffolding falls, and what
// everybody took for a chimney gets up. What it is, how it breathes, throws and ends is src/bellows.js and the stage (src/boss.js). `Sixty` is the mission's side: the quiet before, who says what and when, who comes to help the slow, what he has left when he is
// taken up again, and the cold clean morning after, with ash coming down like snow.   No page in it: it runs in Node.
import * as THREE from 'three';
import { game, on } from './game.js';
import { Holm, at, p2, me, foe, clamp } from './mission-holm.js';
import { behind, wantBehind } from './behind.js';

const H = at('The Hearth'), M = [5600, -6200], SEEN = 11;          // (seconds that something is not right before it gets up)
export const BELLOWS = {
  id: 'the-bellows', name: 'The Bellows', place: 'The Hearth', sky: 'forge', hour: 'Night, then morning', kind: 'last battle', act: 6, area: 'fire',
  blurb: 'The thing in the crater stands up.',
  medal: { name: 'The Bellows', text: 'Stop the gun before it fires at a city.' },
  checkpoints: true, words: { 'The Hearth': 'IN HERE', 'The Bellows': 'THE BELLOWS' },
  brief: ['a70Brief1', 'v70Brief2', 't70Brief3'],
  expect: 'Guns on its cranes first. Then its four lungs: hit them when it breathes in and the plates stand up. Then it looks at you. Shoot down its throat.',
  suits: { by: 'missiles', text: 'One that carries many missiles, and climbs well.' },
  lives: 2, par: 390, ranks: { S: 11300, A: 9000, B: 5800, easy: { S: 9150, A: 7200, B: 4600 }, hard: { S: 14100, A: 11400, B: 7200 } },
  hints: { down: 'Do what the words across the picture say, right away. After every big shot it\'s out of breath, and that\'s when it\'s soft.' },
  goal: { island: 'The Hearth', reach: 2600 },
  start: { at: { ...H(4700, 700), y: 620, toward: H(5250, -4350) } },
  calls: { win: 'a70Win' },
  phases: [
    {
      goal: 'Into the crater', plan: 'Fly in through the gap in the wall, and look', mood: null,
      objective: { type: 'job' }, start: { toast: 'In through the gap in the south wall', say: 'a70Go' }, done: { toast: 'That was never a chimney' }, rest: 0,
    },
    {
      goal: 'Guns on its cranes', plan: 'Shoot the guns off its cranes', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...H(5300, -4500), y: 640, toward: H(5600, -6200) }, done: { toast: 'Its cranes are coming down' }, rest: 0,
    },
    {
      goal: 'Its lungs', plan: 'Hit its lungs when it breathes in', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...H(5300, -4500), y: 640, toward: H(5600, -6200) }, done: { toast: 'All four lungs' }, rest: 0,
    },
    {
      goal: 'Down its throat', plan: 'It looks at you: shoot down its throat', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...H(5300, -4400), y: 760, toward: H(5600, -6200) }, done: { toast: 'It can\'t let go' }, rest: 0,
    },
    {
      goal: 'Morning', plan: false, mood: null,
      objective: { type: 'job' }, at: { ...H(5300, -3900), y: 900, toward: H(5600, -6200) },
    },
  ],
  plan: () => ({ centre: [0, 300], span: 8200, aims: ['0.0', '1.0', '1.1', '2.0'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(H(...M)), r: 1600, name: 'The Hearth' }, look: { at: p2(H(5500, -5200)), d: 1.1, yaw: -16, pitch: 30 } }, { t: 0.3, ...me([p2(H(5080, -3300)), p2(H(5200, -4350)), p2(H(5400, -5000))], 560), draws: 3 }],
    [{ t: 0.05, ...foe('fort', 1, 'Guns, all the way around', p2(H(...M)), p2(H(...M)), 300), look: { at: p2(H(...M)), d: 0.7, yaw: 30, pitch: 34 } }, { t: 0.45, side: 'foe', ring: { at: p2(H(...M)), r: 420, name: 'Four lungs' } }],
    [{ t: 0.05, side: 'foe', beacon: { at: p2(H(...M)), r: 260, name: 'Its throat' }, look: { at: p2(H(...M)), d: 0.6, yaw: 120, pitch: 24 } }],
  ] }),
  *ahead(C) { wantBehind('bellows'); let n = 0; while (!behind('bellows') && n++ < 1800) yield 'wait'; if (C?.jet) yield* behind('bellows')?.bellows?.(C)?.ahead?.() ?? []; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), GUNS = ['turret', 'launcher', 'radar'], NEWS = ['breath', 'shot', 'sea', 'down', 'step', 'rises'];
let who = null; for (const k of NEWS) on(`bellows:${k}`, d => who?._news(k, d));          // (one ear for the whole game: whoever flies the sixtieth now hears it)
export class Sixty extends Holm {
  constructor(...a) { super(...a); wantBehind('bellows')?.catch?.(() => {}); const w = this.was; this.K = null; this.omen = null; this.shown = !!w; this.gone0 = new Set(w?.gone ?? []); this.parts = w?.parts ?? 0; this.pay = w?.pay ?? 0; this.dodged = w?.dodged ?? 0; this.wearT = 0; this.helpT = 0; this.theirs = new Set(); this.down1 = false; who = this; this._send(); this._far(); }
  _far() { const O = this.thing('bellows'); if (O) { O.more = 1; O.hide = false; O.wake = 0; } }
  _send() { const Q = behind('bellows'), C = this.C, w = this.was; if (!Q?.bellows || this.K) return; this.K = Q.bellows(C); if (w && w.phase !== 0 && w.up !== false) { C.spawnBellows?.({ film: false, gone: [...this.gone0] }); this.shown = true; } }
  _news(k, d) { if (this.phase < 0) return; if (k === 'down') this.down1 = true; else if (k === 'breath' && d?.full && this.phase === 2) this.once('t70Now', 6, 0, 4); else if (k === 'rises') this.heat && (this.heat.v = 0); }
  count(...kinds) { const K = this.K; let n = 0; if (K) for (const e of K.slots) if (kinds.includes(e.fort?.kind) && !K.left[e.fortI]) n++; return n; }
  begin(n) {
    this.wearT = 0; this.helpT = 0; this.helped = 0;
    if (n === 0) { this.after3(6.5, () => this.once('t70Birds', 6, 0, 8)); }
    if (n === 1) { this.after3(17, () => this.once('v70Aim', 7, 0, 14)); this.after3(this.pick({ easy: 40, normal: 58, hard: 85 }), () => this._wings()); }
    if (n === 2) { this.after3(14, () => this._wings()); this.after3(48, () => this.once('v70City', 6, 0, 9)); }
    if (n === 3) { this.after3(30, () => this.once('f70Where', 5, 0, 12)); this.after3(39, () => this.once('v70Map', 5, 0, 10)); }
    if (n === 4) { this.after3(25, () => this.once('t70Snow', 7, 0, 9)); this.after3(33, () => this.once('v70Over', 7, 0, 10)); this.C.friends?.forEach?.(f => { if (f.alive) f.after = 'jets'; }); }
  }
  // Whistler and Ember Two come when it has been going on for a while
  _wings() { if (this.winged) return; this.winged = true; const l = this.C.spawnFriends?.(2, { bearing: 170, distance: 1100, hold: 4, quiet: true }) ?? []; l.forEach((f, i) => { f.name = i ? 'Ember Two' : 'Whistler'; f.hp = f.maxHp = 700; f.after = 'jets'; }); if (l.length) { this.tell.toast('Whistler and Ember Two are with you', 'good'); this.once('i70With', 6, 0.3, 9); } this.mates = l; }
  // who is slow is helped: after a while in one step what is left of it wears thin, down to the one hit that is his
  _wear(dt, n) {
    const K = this.K, most = n === 2 ? this.pick({ easy: 45, normal: 75, hard: 130 }) : n === 3 ? this.pick({ easy: 40, normal: 70, hard: 125 }) : this.pick({ easy: 38, normal: 60, hard: 100 }); if (n < 1 || n > 3 || this.C.player.dead) return; this.wearT += dt; if (this.wearT < most) return; const k = dt * Math.min(3, 1 + (this.wearT - most) / 60);
    for (const e of K.slots) { if (K.left[e.fortI] === false) continue; const kind = e.fort?.kind, on = n === 1 ? GUNS.includes(kind) : n === 2 ? kind === 'engine' : kind === 'core'; if (!on) continue; const low = n === 3 ? 90 : n === 2 ? 60 : 40, by = n === 3 ? 9 : 4; if (e.hp > low) { e.hp = Math.max(low, e.hp - by * k); if (K.hpWas) K.hpWas[e.fortI] = Math.min(K.hpWas[e.fortI], e.hp); } }
  }
  // ...and when it goes on too long they take a gun or a lung themselves (it is not on his account)
  _mates(dt, n) {
    if (n < 1 || n > 2 || !this.winged || this.helped >= 2 || this.wearT < (n === 1 ? this.pick({ easy: 50, normal: 75, hard: 130 }) : this.pick({ easy: 60, normal: 95, hard: 160 })) || (this.helpT -= dt) > 0) return; const by = this.mates?.find(f => f.alive), K = this.K, C = this.C; if (!by) return;
    const e = K.slots.find(e => e.alive && K.left[e.fortI] !== false && e !== C.target && (n === 1 ? GUNS.includes(e.fort?.kind) : e.fort?.kind === 'engine' && !e.shut)); if (!e) return; this.helpT = 26; this.helped++; this.theirs.add(e.fortI); C._kill(e, 'missile', by); this.tell.toast(`${by.name} took that one`, 'good');
  }
  step(dt, n, run) {
    void run; if (!this.K) this._send(); this.K?.more?.(); const f = this.facts, K = this.K, P = this.C.player;
    if (n === 0) {
      this.world(M[0], M[1], 400, _v); const d = this.far(_v); f.far = Math.max(0, d - 1500); if (this.omen == null && (d < 3700 || this.pt > 34) && this.pt > 6) this.omen = 0; if (d < 2500) this._thick(dt, P, 178);
      if (this.omen != null) { this.omen += dt; const k = Math.min(1, this.omen / SEEN); if (K) K.omen?.(k); else game.boss?.omen?.(k); if (this.omen > 1.5) this.once('t70Lean', 7, 0, 7); if (this.omen > 6) this.once('w70Chimney', 7, 0, 3); if ((this.omen >= SEEN || d < 1020) && !P.dead && K) { this.shown = true; this.C.spawnBellows?.({ film: true }); f.complete = true; } }
      return;
    }
    if (!K) { f.complete = false; return; } if (!this.shown) { this.shown = true; this.C.spawnBellows?.({ film: false, gone: [...this.gone0] }); }
    for (let i = 0; i < K.slots.length; i++) if (K.left[i] === false && !this.gone0.has(i)) { this.gone0.add(i); if (!this.theirs.has(i)) { this.parts++; this.pay += K.slots[i].k?.score ?? 300; } }
    const S1 = game.boss?.b, was = this.blowOn; this.blowOn = S1 ?? null; if (was && !S1 && P.damage <= (this.dmg0 ?? 0) + 30) this.dodged++; if (S1 && !was) this.dmg0 = P.damage;
    const falling = K.phase === 'falling' || (K.phase === 'none' && this.pt > 3) || this.down1, at0 = K.step ?? 0; this._wear(dt, n); this._mates(dt, n); if (this.heat) this.heat.off = falling || !!game.boss?.film;
    if (n < 4 && !falling) this._near(dt, K, P);
    if (n === 1) { f.total = 5; f.done = Math.min(5, this.count(...GUNS)); f.complete = f.done >= 5 || at0 > 0 || falling; }
    else if (n === 2) { f.total = 4; f.done = Math.min(4, this.count('engine')); f.complete = f.done >= 4 && K.phase === 'open' || at0 > 1 || falling; }
    else if (n === 3) { f.total = 0; f.complete = falling; }
    else { f.left = undefined; const t = K.phase === 'falling' ? K.fallT : 99; if (t > 12 && !this.turned) { this.turned = true; const S = this.tell.scenery?.(); try { S?.changeSky?.('forgemorning', 11); } catch (e) { S?.setSky?.('forgemorning'); } } f.complete = this.pt > 46; }
  }
  // The hot air in the crater is thick: with the throttle left alone the jet eases off to some 360 knots, so that there is time to look at it, and the way round to it again is a short one. (Boost is boost as ever)
  _near(dt, K, P) { const F = game.flight; if (!F || !K.busy || game.boss?.film) return; _v.subVectors(K.pos, F.pos); const d = _v.length(); if (d < 3400) this._thick(dt, P, _v.dot(F.forward) < 0.35 * d ? 162 : 170); }
  _thick(dt, P, to) { const F = game.flight; if (!F || P.dead || (F.boost ?? 0) > 0.15) return; const v = Math.max(to, (F.stallSpeed ?? 90) * 1.45); if (F.speed > v) F.speed = Math.max(v, F.speed - 60 * dt); }
  points(put, n) {
    const K = this.K; if (n <= 0) { const P = this.map(this.C.player.pos, {}), inside = Math.hypot(P.x - M[0], P.z - M[1]) < 1900; const [x, z, y] = inside ? [M[0], M[1], 560] : [5230, -4350, 420]; this.world(x, z, 0, _w); put(_w.x, y, _w.z, 'The Hearth'); return; }
    if (n >= 4 || !K?.busy) return; if (!game.boss?.leading && K.pos.distanceTo(this.C.player.pos) > 2700) put(K.pos.x, K.pos.y + 520, K.pos.z, 'The Bellows');
  }
  again() { if (this.phase < 1) return false; this.world(5300, -4350, 0, _w); this.world(M[0], M[1], 0, _v); this.tell.setOff(_w.x, 760, _w.z, _v.x - _w.x, _v.z - _w.z); return true; }
  rows() { const out = []; if (this.parts) out.push(['Parts shot away', String(this.parts), this.pay]); if (this.dodged) out.push(['Out of its great blows', String(this.dodged), Math.min(8, this.dodged) * 250]); return [...out, ...(this.mercy?.() ?? [])]; }
  keep() { return { ...super.keep(), phase: this.phase, up: this.phase >= 1, gone: this.phase >= 2 ? [...this.gone0] : [], parts: this.parts, pay: this.pay, dodged: this.dodged }; }
  tellTest() { const K = this.K; return K ? `${K.phase} step ${K.step} guns ${this.count(...GUNS)} lungs ${this.count('engine')} drawn ${K.drawn?.toFixed(2)} jaw ${K.jaw?.toFixed(2)} blow ${game.boss?.b?.B?.id ?? '-'} off ${Math.round(K.dist ?? 0)}` : 'not here'; }
  release() { super.release(); if (who === this) who = null; const K = this.K; this.K = null; game.boss?.clear?.(); if (K && (K.busy || K.hulk)) K.clear?.(); K?.off?.(); const O = this.thing('bellows'); if (O) O.wake = 0; }
}
void clamp;
