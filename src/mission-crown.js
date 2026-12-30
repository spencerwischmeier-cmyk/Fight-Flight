// "The Crown", the seventieth, the act's boss (docs/BOSSES.md). Nobody signed. Dusk, the whole city lit as never before, on purpose; the wind stops, dogs bark, and what has hung up there since the first mission comes down until its spires stand over the roofs. What it is, how it drinks, looks,
// strikes and ends is src/crown.js and the stage (src/boss.js). `Seventy` is the mission's side: the quiet before, who says what and when (Dispatch tells him the way to each Needle), who comes over the roofs, who comes to help the slow (Jaybird: "We don't work for free. ...Okay. Once."), what he
// has left when he is taken up again, and the morning after.   No page in it: it runs in Node.
import * as THREE from 'three';
import { game, on } from './game.js';
import { Halcyon, HALCYON, at, p2, me, foe } from './mission-halcyon.js';
import { behind, wantBehind } from './behind.js';

const H = at('The Halo'), M = [-600, -2800], SEEN = 11, SITE = [[-1500, -4500, 't80Court'], [2300, -3300, 't80Crescent'], [590, -3000, 't80Landing'], [-1500, -1500, 't80Clock'], [-4500, -1300, 't80Old'], [-3000, -3000, 't80Penny']];          // (SEEN: seconds that something is not right before it comes down)
export const THECROWN = {
  id: 'the-crown', name: 'The Crown', place: 'Over the Stacks', sky: 'crownnight', hour: 'Dusk, then night', kind: 'last battle', act: 7, area: 'city',
  blurb: 'Nobody signed. So it comes down.',
  medal: { name: 'The Crown', text: 'Give eleven cities their light back, and keep the twelfth.' },
  checkpoints: true, words: { 'The Stacks': 'IN HERE', 'The Crown': 'THE CROWN' },
  brief: ['a80Brief1', 'v80Brief2', 't80Brief3'],
  expect: 'Six Needles stand in the streets: it\'s dark there and nothing locks, so shoot their claws with your gun. Then its lenses, while they shine. Then shoot the lids off its jars.',
  suits: { by: 'turn', text: 'One that turns tight between houses and has a good gun.' },
  lives: 3, par: 400, ranks: { S: 11400, A: 9200, B: 6200, easy: { S: 9600, A: 7800, B: 4900 }, hard: { S: 12600, A: 10600, B: 7700 } },
  hints: { down: 'Do what the words across the picture say, right away. Down in the streets most of it can\'t touch you.' },
  goal: { island: 'The Halo', reach: 2600 },
  start: { at: { ...H(-1500, 4600), y: 760, toward: H(-1100, -2800) } },
  calls: { win: 'a80Win' },
  phases: [
    { goal: 'Over the city', plan: 'Fly in over the bay, and look up', mood: 'city', objective: { type: 'job' }, start: { toast: 'In over the Stacks', say: 't80Go' }, done: { toast: 'It\'s here' }, rest: 0 },
    { goal: 'Needles', plan: 'Cut its six Needles loose', mood: 'boss', boss: true, objective: { type: 'job' }, at: { ...H(-1900, -500), y: 760, toward: H(...M) }, done: { toast: 'All six are off: it opens its hand' }, rest: 0 },
    { goal: 'Its lenses', plan: 'Shoot out its lenses while they shine', mood: 'boss', boss: true, objective: { type: 'job' }, at: { ...H(-1900, -900), y: 860, toward: H(...M) }, done: { toast: 'It can\'t see you anymore' }, rest: 0 },
    { goal: 'The lids', plan: 'Shoot the lids off the eleven jars', mood: 'boss', boss: true, objective: { type: 'job' }, at: { ...H(-1900, -900), y: 1120, toward: H(...M) }, done: { toast: 'Everything went dark' }, rest: 0 },
    { goal: 'Sunrise', plan: false, mood: null, objective: { type: 'job' }, at: { ...H(-3600, 900), y: 640, toward: H(-500, 1900) } },
  ],
  plan: () => ({ centre: [-300, 900], span: 9800, aims: ['0.0', '1.0', '1.1', '2.0'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(H(...M)), r: 1500, name: 'The Stacks' }, look: { at: p2(H(-900, -1800)), d: 1.1, yaw: -16, pitch: 32 } }, { t: 0.3, ...me([p2(H(-1500, 2300)), p2(H(-1500, 600)), p2(H(-1500, -900))], 700), draws: 3 }],
    [{ t: 0.05, ...foe('fort', 1, 'The Crown', p2(H(...M)), p2(H(...M)), 1000), look: { at: p2(H(...M)), d: 0.75, yaw: 30, pitch: 34 } }, ...SITE.map(([x, z], i) => ({ t: 0.3 + 0.08 * i, side: 'foe', ring: { at: p2(H(x, z)), r: 260 } }))],
    [{ t: 0.05, side: 'foe', beacon: { at: p2(H(...M)), r: 200 }, look: { at: p2(H(...M)), d: 0.55, yaw: 120, pitch: 26 } }],
  ] }),
  *ahead(C) { wantBehind('crown'); let n = 0; while (!behind('crown') && n++ < 1800) yield 'wait'; if (C?.jet) yield* behind('crown')?.crown?.(C)?.ahead?.() ?? []; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), NEWS = ['loose', 'foot', 'lid', 'jars', 'drowns', 'down', 'caught'];
let who = null; for (const k of NEWS) on(`crown:${k}`, d => who?._news(k, d));          // (one ear for the whole game: whoever flies the seventieth now hears it)
export class Seventy extends Halcyon {
  constructor(...a) { super(...a); wantBehind('crown')?.catch?.(() => {}); const w = this.was; this.K = null; this.omen = null; this.shown = false; this.gone0 = new Set(w?.gone ?? []); this.parts = w?.parts ?? 0; this.pay = w?.pay ?? 0; this.dodged = w?.dodged ?? 0; this.lids = 0; this.wearT = 0; this.helpT = 0; this.theirs = new Set(); this.down1 = false; this.told = null; this.hush.high = 700; who = this; this._send(); this._far(); }
  _far() { const O = this.thing('crown'); if (O) { O.auto = false; O.show = 'bare'; O.y = 1700; O.beam = 0.55; O.spin = 0.006; O.fold = O.open = 0; O.mist = 0; O.dense = 0; O.tear = 0; O.cold = 1; O.full = 0.25; } }
  _send() { const Q = behind('crown'), C = this.C, w = this.was; if (!Q?.crown || this.K) return; this.K = Q.crown(C); this.K.lights9 = this.lights; void C; void w; }
  _news(k, d) { if (this.phase < 0) return; if (k === 'down') this.down1 = true; else if (k === 'loose') { if (d?.left === 4) this.once('v80Hungry', 6, 3.5, 9); if (!this.theirs.has(d?.k)) this.tell.toast(`${d.name}: lights are back`, 'good'); } else if (k === 'lid') this.lids++; else if (k === 'jars' && !this.turned0) this.turned0 = true; }
  count(kind) { const K = this.K; let n = 0; if (K) for (const e of K.slots) if (e.fort?.kind === kind && !K.left[e.fortI]) n++; return n; }
  begin(n) {
    this.wearT = 0; this.helpT = 0; this.helped = 0;
    if (n === 0) { this.after3(7.5, () => this.once('b80Last', 7, 0, 9)); }
    if (n === 1) { this.after3(this.pick({ easy: 46, normal: 36, hard: 34 }), () => this._roofs(this.pick({ easy: 1, normal: 2, hard: 2 }))); this.after3(this.pick({ easy: 999, normal: 100, hard: 92 }), () => this._roofs(this.pick({ easy: 1, normal: 1, hard: 2 }))); this.after3(this.pick({ easy: 40, normal: 56, hard: 64 }), () => this._two()); this.after3(66, () => this.once('t80Speed', 5, 0, 16)); }
    if (n === 1 || n === 3) this.after3(n > 1 ? 1 : 30, () => { try { this.tell.scenery?.()?.prepareSky?.('crownmorning', true); } catch (e) { /* it comes a little later, then */ } });          // (the sunrise is worked out a little a frame while he fights: it has to be there the moment the ring goes into the bay)
    if (n === 2) { this.after3(19, () => this.once('x80Inside', 6, 0, 9)); this.after3(this.pick({ easy: 20, normal: 34, hard: 60 }), () => this._two()); this.after3(this.pick({ easy: 999, normal: 40, hard: 24 }), () => this._roofs(2)); }
    if (n === 3) { this.after3(15, () => this.once('v80Labels', 6, 0, 9)); this.after3(this.pick({ easy: 22, normal: 27, hard: 34 }), () => this._jaybird()); this.after3(58, () => this.once('v80Twelfth', 6, 0, 12)); this.after3(74, () => this.once('t80Roofs', 6, 0, 12)); }
    if (n === 4) { this.C.friends?.forEach?.(f => { if (f.alive) f.after = 'jets'; }); }
  }
  // theirs, over the roofs: they can lock whoever is above them, and nobody in the streets
  _roofs(n) { if (this.C.player.dead || this.K?.phase === 'falling' || this.jets().length > 2) return; const P = this.map(this.C.player.pos, {}), s = P.x > M[0] ? -1 : 1; this.come(n, 'fighter', M[0] + s * 3600 - HALCYON['The Halo'][0], M[1] + 2600 - HALCYON['The Halo'][1], 1250, this.C.player.pos, { hold: 9 }); this.once('a80Jets', 6, 0.6, 14); }
  // Ember Two comes when it has been going on for a while
  _two() { if (this.winged) return; this.winged = true; const l = this.C.spawnFriends?.(1, { bearing: 170, distance: 1100, hold: 4, quiet: true }) ?? []; l.forEach(f => { f.name = 'Ember Two'; f.hp = f.maxHp = 700; f.after = 'jets'; }); if (l.length) { this.tell.toast('Ember Two is here', 'good'); this.once('w80Two', 6, 0.3, 9); } this.mates = [...(this.mates ?? []), ...l]; }
  // ...and in the counting room, out of nowhere, two mirror-bright jets
  _jaybird() { if (this.jay || this.C.player.dead) return; const l = this.C.spawnFriends?.(2, { bearing: 200, distance: 1000, hold: 4, quiet: true }) ?? []; if (!l.length) return; this.jay = l; l.forEach((f, i) => { f.name = i ? 'Jaybird\'s brother' : 'Jaybird'; f.hp = f.maxHp = 900; f.after = 'jets'; }); this.jayT = 0; this.tell.toast('Two bright jets: Jaybird', 'good'); this.once('j80Hi', 8, 0.2, 14); this.once('w80Ask', 8, 4.4, 14); this.once('j80Free', 8, 7.0, 14); this.once('j80Once', 8, 9.6, 14); }          // (these four belong together: they wait rather than get lost)
  // she takes lids as well: one after a while whatever he does, more if he is slow (the last three are his)
  _pops(dt) { const K = this.K; if (!this.jay || K.phase !== 'open') return; this.jayT += dt; if (this.jayT < this.pick({ easy: 16, normal: 22, hard: 34 }) || K.lids > 7 || K.st.open < 0.5) return; const by = this.jay.find(f => f.alive); if (!by) return; this.jayT = this.pick({ easy: 4, normal: 2, hard: 0 }); const c = K.slots.at(-1), one = c.maxHp / 11; c.hp = Math.max(one * 3.05, c.hp - one); this.once('j80Pop', 6, 0.4, 8); this.tell.toast('Jaybird got a lid', 'good'); }
  // who is slow is helped: after a while in one step what is left of it wears thin, down to the one hit that is his
  _wear(dt, n) {
    const K = this.K, most = n === 1 ? this.pick({ easy: 55, normal: 95, hard: 160 }) : n === 2 ? this.pick({ easy: 45, normal: 80, hard: 140 }) : this.pick({ easy: 45, normal: 80, hard: 140 }); if (n < 1 || n > 3 || this.C.player.dead) return; this.wearT += dt; if (this.wearT < most) return; const k = dt * Math.min(3, 1 + (this.wearT - most) / 60), kind = n === 1 ? 'launcher' : n === 2 ? 'engine' : 'core';
    for (const e of K.slots) if (K.left[e.fortI] && e.fort?.kind === kind) { const low = n === 3 && this.wearT < most + 40 ? 110 : 36, by = n === 3 ? 8 : 3.4; if (e.hp > low && (n < 3 || K.phase === 'open')) e.hp = Math.max(low, e.hp - by * k); }
  }
  // (who goes round and round in there and never gets his nose on it: after a good while a friend takes the last lid. Not on Hard)
  _last(n) { const K = this.K; if (n !== 3 || K.phase !== 'open' || K.st.open < 0.6 || this.C.player.dead || this.wearT < this.pick({ easy: 125, normal: 200, hard: 1e9 })) return; const by = this.jay?.find(f => f.alive) ?? this.mates?.find(f => f.alive), e = K.slots.at(-1); if (!by || e.hp > 120) return; this.C._kill(e, 'missile', by); this.tell.toast(`${by.name} got the last lid`, 'good'); }
  // ...and when it goes on too long Ember Two takes one himself (it is not on his account)
  _mates(dt, n) {
    if (n < 1 || n > 2 || !this.winged || this.helped >= 2 || this.wearT < (n === 1 ? this.pick({ easy: 70, normal: 110, hard: 190 }) : this.pick({ easy: 60, normal: 95, hard: 160 })) || (this.helpT -= dt) > 0) return; const by = this.mates?.find(f => f.alive), K = this.K, C = this.C; if (!by) return;
    const e = K.slots.find(e => e.alive && K.left[e.fortI] && !e.shut && e !== C.target && e.fort?.kind === (n === 1 ? 'launcher' : 'engine')); if (!e) return; this.helpT = 28; this.helped++; this.theirs.add(e.fortI); C._kill(e, 'missile', by); this.tell.toast(`${by.name} took that one`, 'good');
  }
  step(dt, n, run) {
    if (!this.K) this._send(); this.K?.more?.(); const f = this.facts, K = this.K, P = this.C.player;
    if (n === 0) {
      this.world(M[0], M[1], 900, _v); const d = this.far(_v); f.far = Math.max(0, d - 1700); if (this.omen == null && (d < 5200 || this.pt > 24) && this.pt > 13.5) this.omen = 0;
      if (this.omen != null) { this.omen += dt; const k = Math.min(1, this.omen / SEEN); if (K) K.omen?.(k); else game.boss?.omen?.(k); if (this.omen > 2) this.once('w80Still', 7, 0, 6); if (this.omen > 5.5) this.once('t80Dogs', 7, 0, 7); if (this.omen > 9) this.once('a80Down', 8, 0, 5); if ((this.omen >= SEEN || d < 900) && !P.dead && K) { this.shown = true; this.C.spawnCrown?.({ film: true }); f.complete = true; } }
      return;
    }
    if (!K) { f.complete = false; return; } if (!this.shown) {          // (taken up again: it hangs there, as much of it gone as that part needs)
      const to = run?.resumed ? Math.max(n, run.checkpoint?.phase ?? n) : n;          // (for its first two seconds such a flight is still in the part before: src/mission-logic.js)
      this.shown = true; if (to > 1) for (let i = 0; i < 6; i++) this.gone0.add(i); if (to > 2) for (let i = 6; this.gone0.size < 12; i++) this.gone0.add(i); if (to < 4) this.C.spawnCrown?.({ film: false, gone: [...this.gone0] }); else { this.down1 = true; const O = this.thing('crown'); if (O) O.show = 'none'; } }
    for (let i = 0; i < K.slots.length; i++) if (K.left[i] === false && !this.gone0.has(i)) { this.gone0.add(i); if (!this.theirs.has(i)) { this.parts++; this.pay += K.slots[i].k?.score ?? 300; } }
    const S1 = game.boss?.b, was = this.blowOn; this.blowOn = S1 ?? null; if (was && !S1 && P.damage <= (this.dmg0 ?? 0) + 12) this.dodged++; if (S1 && !was) this.dmg0 = P.damage;
    const falling = K.phase === 'falling' || (K.phase === 'none' && this.pt > 3) || this.down1, at0 = K.step ?? 0; this._wear(dt, n); this._mates(dt, n); if (n === 3) { this._pops(dt); this._last(n); } if (n < 4 && !falling) this._near(dt, K, P);
    if (n === 1) {
      f.total = 6; f.done = Math.min(6, this.count('launcher')); f.complete = f.done >= 6 || at0 > 0 || falling;
      // (Dispatch says the way to the one he goes for, once for each)
      const t = this.C.target, e = t?.own === K && t.fortI < 6 ? t : null; this.wayQ = (this.wayQ ?? 8) - (game.boss?.film ? 0 : dt); if (e !== this.told) { if (this.wayK && this.tell.unsay?.(this.wayK)) this.heard.delete(this.wayK); this.wayK = null; this.told = e; this.wayT = 1.2; } if (e && (this.wayT -= dt) < 0 && this.wayQ < 0 && e.dist > 700 && !this.heard.has(SITE[e.fortI][2])) { this.wayQ = 7.5; this.once(this.wayK = SITE[e.fortI][2], 7, 0, 8); }          // (wayK: the way to a place he has turned from since is not told late, behind other talk: it is taken back, and told when he turns to it again. wayQ: not before the first words are said, nor two of them on each other's heels)
    } else if (n === 2) { f.total = 6; f.done = Math.min(6, this.count('engine')); f.complete = f.done >= 6 && K.phase === 'open' || at0 > 1 && K.phase === 'open' || falling; }
    else if (n === 3) { f.total = 11; f.done = Math.min(11, K.lids ?? 0); f.complete = falling; }
    else this._morning(dt, f, K);
  }
  // it is over: the sky turns while it goes down into the bay, and they all have something to say
  _morning(dt, f, K) {
    void dt; f.left = undefined; f.total = 0; const t = K.phase === 'falling' ? K.fallT : 99; if (t > 7 && !this.turned) { this.turned = true; const S = this.tell.scenery?.(); try { S?.changeSky?.('crownmorning', 10); } catch (e) { S?.setSky?.('crownmorning'); } }
    if (K.phase === 'falling' || this.pt < 1) { this.end0 = this.pt; return; } const u = this.pt - (this.end0 ?? 0); for (const [s, k] of [[1.5, 't80Street'], [7, 'b80Dark'], [13.5, 't80Ferry'], [18.5, 'v80Wall'], [25, 'a80Whose'], [28, 'v80Theirs'], [33.5, 'j80Bill'], [38.5, 't80Tickets']]) if (u > s && !this.heard.has(k)) { if (k !== 'j80Bill' || this.jay) this.once(k, 7, 0, 12); break; }
    f.complete = u > 44;
  }
  // Round it the air is thick: with the throttle left alone the jet eases off, so that there is time to look, and streets are wide enough. (Boost is boost as ever)
  _near(dt, K, P) { const F = game.flight; if (!F || !K.busy || game.boss?.film || P.dead || (F.boost ?? 0) > 0.15) return; if (K.dist > 5200) return; const g = P.pos.y - this.land(P.pos.x, P.pos.z), v = Math.max(g < 420 ? 172 : 182, (F.stallSpeed ?? 90) * 1.45); if (F.speed > v) F.speed = Math.max(v, F.speed - 55 * dt); }
  points(put, n) {
    const K = this.K; if (n <= 0) { this.world(M[0], M[1], 0, _w); put(_w.x, 700, _w.z, 'The Stacks'); return; } if (n >= 4 || !K?.busy) return; if (!game.boss?.leading && K.pos.distanceTo(this.C.player.pos) > 4200) put(K.pos.x, K.pos.y, K.pos.z, 'The Crown');
  }
  again() { if (this.phase < 1) return false; if (this.phase === 4) { this.world(-3600, 900, 0, _w); this.world(-500, 1900, 0, _v); } else { this.world(-1900, -500, 0, _w); this.world(M[0], M[1], 0, _v); } this.tell.setOff(_w.x, this.phase === 3 ? 1120 : 760, _w.z, _v.x - _w.x, _v.z - _w.z); return true; }
  rows() { const out = []; if (this.parts) out.push(['Needles and lenses', String(this.parts), this.pay]); if (this.dodged) out.push(['Out of its great blows', String(this.dodged), Math.min(8, this.dodged) * 250]); return [...out, ...(this.mercy?.() ?? [])]; }
  keep() { return { ...super.keep(), phase: this.phase, up: this.phase >= 1, gone: this.phase >= 2 ? [...this.gone0] : this.phase === 1 ? [...this.gone0] : [], parts: this.parts, pay: this.pay, dodged: this.dodged }; }
  tellTest() { const K = this.K; return K ? `${K.phase} step ${K.step} needles ${this.count('launcher')} lenses ${this.count('engine')} lids ${K.lids} open ${K.st?.open?.toFixed(2)} high ${K.pos.y.toFixed(0)} blow ${game.boss?.b?.B?.id ?? '-'} off ${Math.round(K.dist ?? 0)}` : 'not here'; }
  release() { super.release(); if (who === this) who = null; const K = this.K; this.K = null; game.boss?.clear?.(); if (K && (K.busy || K.hulk)) K.clear?.(); K?.off?.(); const O = this.thing('crown'); if (O) { O.auto = true; O.beam = 0.55; } }
}
