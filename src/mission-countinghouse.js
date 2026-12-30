// "The Countinghouse", the eightieth, the last of all, and the act's boss (docs/BOSSES.md). A storm evening, one red strip under the clouds, the city dark and empty, everybody's lamps far round about. What it is, how it stands up, walks, counts and ends is src/count.js and the stage (src/boss.js).
// `Eighty` is the mission's side: who says what and when, who comes, what he has left when he is taken up again, and the quiet after: one gun still looks at him, and this time the thing to do is nothing.   No page in it: it runs in Node.
import * as THREE from 'three';
import { game, on } from './game.js';
import { Charterlands, CHARTER, at, p2, me, foe } from './mission-charterlands.js';
import { behind, wantBehind } from './behind.js';

const H = at('The Plinth'), M = CHARTER['The Plinth'], FIELD = [3500, -1340], NEAR = 5600, HOLD = 6.5;          // (FIELD: about where it kneels and stays; NEAR: from here on it has seen him; HOLD: seconds of not shooting)
export const COUNTINGHOUSE = {
  id: 'the-countinghouse', name: 'The Countinghouse', place: 'Ledger Square', sky: 'laststorm', hour: 'Dusk, a storm', kind: 'last battle', act: 8, area: 'charter',
  blurb: 'She\'d like to go over the numbers with you. In person.',
  medal: { name: 'The Countinghouse', text: 'Stop the counting.' },
  checkpoints: true, words: { 'The Plinth': 'THE PLINTH', 'The Countinghouse': 'THE COUNTINGHOUSE', 'One gun': 'HOLD YOUR FIRE' },
  brief: ['a90Brief1', 'v90Brief2', 'b90Brief3'],
  expect: 'Four gun towers on its corners first. Get out of the line when they all turn. What comes after that, nobody knows. She kept the plans.',
  suits: { by: 'turn', text: 'One that turns tight and has a good gun.' },
  lives: 3, par: 400, ranks: { S: 13800, A: 11000, B: 7400, easy: { S: 11300, A: 9000, B: 5800 }, hard: { S: 17000, A: 13500, B: 9500 } },
  hints: { down: 'Do what the words across the picture say, right away. You can climb over everything it does.' },
  goal: { island: 'The Plinth', reach: 2600 },
  start: { at: { ...H(1200, -300), y: 900, toward: H(M[0], M[1]) } },
  calls: { win: 'a90Win' },
  phases: [
    { goal: 'Closing time', plan: 'Fly up the river to the Plinth', mood: 'charter', objective: { type: 'job' }, start: { toast: 'It\'s the last one', say: 'a90Go' }, done: { toast: 'It\'s seen you' }, rest: 0 },
    { goal: 'Gun towers', plan: 'Take out its four gun towers', mood: 'count', boss: true, objective: { type: 'job' }, at: { ...H(5200, -1900), y: 700, toward: H(M[0], M[1]) }, done: { toast: 'All four are down' }, rest: 0 },
    { goal: 'Its knees', plan: 'It gets up. Go for its knees', mood: 'count', boss: true, objective: { type: 'job' }, at: { ...H(4300, -1000), y: 620, toward: H(M[0], M[1]) }, done: { toast: 'It opened its front' }, rest: 0 },
    { goal: 'The books', plan: 'Fly in and shoot the pins', mood: 'count', boss: true, objective: { type: 'job' }, at: { ...H(600, -1000), y: 260, toward: H(...FIELD) }, done: { toast: 'It\'s stopped counting' }, rest: 0 },
    { goal: 'Hold your fire', plan: false, mood: null, objective: { type: 'job' }, at: { ...H(300, -950), y: 420, toward: H(...FIELD) } },
  ],
  plan: () => ({ centre: [-3600, 500], span: 11800, aims: ['0.0', '1.0', '1.1', '2.0'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(H(M[0], M[1])), r: 900, name: 'The Plinth' }, look: { at: p2(H(6400, -1700)), d: 1.0, yaw: -24, pitch: 32 } }, { t: 0.3, ...me([p2(H(1200, -300)), p2(H(4850, -1500)), p2(H(7800, -1850))], 800), draws: 3 }],
    [{ t: 0.05, ...foe('fort', 1, 'The Plinth', p2(H(M[0], M[1])), p2(H(...FIELD)), 60), look: { at: p2(H(6000, -1650)), d: 0.85, yaw: 30, pitch: 30 } }, { t: 0.5, side: 'foe', ring: { at: p2(H(5600, -1590)), r: 420, name: 'Its knees' } }],
    [{ t: 0.05, side: 'foe', beacon: { at: p2(H(...FIELD)), r: 200 }, look: { at: p2(H(...FIELD)), d: 0.6, yaw: 120, pitch: 26 } }],
  ] }),
  *ahead(C) { wantBehind('count'); let n = 0; while (!behind('count') && n++ < 1800) yield 'wait'; if (C?.jet) yield* behind('count')?.count?.(C)?.ahead?.() ?? []; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), NEWS = ['stands', 'step', 'blow', 'kneels', 'in', 'pin', 'zero', 'sits', 'down'];
// (the first time it's won: the page everybody signs, and the good night. It lies over the page with the points: src/goodnight.js)
let first = false; on('mission:end', d => { if (d?.id !== 'the-countinghouse' || !d.won || !first || !globalThis.document) return; first = false; setTimeout(() => { if (!game.missions?.run) import('./goodnight.js').then(m => m.play()).catch(() => {}); }, 4700); });
let who = null; for (const k of NEWS) on(`count:${k}`, d => who?._news(k, d));          // (one ear for the whole game: whoever flies the eightieth now hears it)
export class Eighty extends Charterlands {
  constructor(...a) {
    super(...a); wantBehind('count')?.catch?.(() => {}); const w = this.was; this.K = null; this.omen = null; this.shown = false; this.gone0 = new Set(w?.gone ?? []); this.parts = w?.parts ?? 0; this.pay = w?.pay ?? 0; this.dodged = w?.dodged ?? 0; this.held = w?.held ?? null; this.wearT = 0; this.helpT = 0; this.theirs = new Set(); this.down1 = false; this.pins = 0; this.upT = null; who = this; first = !game.progress?.record?.missions?.['the-countinghouse']?.cleared; this._send();
  }
  _send() { const Q = behind('count'); if (!Q?.count || this.K) return; this.K = Q.count(this.C); }
  _news(k, d) { if (this.phase < 0) return; if (k === 'down') this.down1 = true; else if (k === 'stands') this.upT = 0; else if (k === 'pin') this.pins++; else if (k === 'zero' && d?.k === 0) this._gold(); else if (k === 'kneels') this._ready(); }
  // (the evening after it is worked out a little a frame while he fights: it has to be there the moment the last wheel stops)
  _ready() { if (this.ready9) return; this.ready9 = true; try { this.tell.scenery?.()?.prepareSky?.('goldenend', true); } catch (e) { /* it comes a little later, then */ } }
  _gold() { if (this.turned) return; this.turned = true; const S = this.tell.scenery?.(); try { S?.changeSky?.('goldenend', 13); } catch (e) { S?.setSky?.('goldenend'); } }
  gone(kind) { const K = this.K; let n = 0; if (K) for (const e of K.slots) if (e.fort?.kind === kind && !K.left[e.fortI]) n++; return n; }
  begin(n) {
    this.wearT = 0; this.helpT = 0; this.helped = 0;
    if (n === 0) { this.after3(6.5, () => this.once('c90Hi', 7, 0, 9)); this.after3(14, () => this.once('b90Lamps', 6, 0, 9)); }
    if (n === 1) { this.after3(8, () => this.once('f90Empty', 5, 0, 14)); this.after3(this.pick({ easy: 24, normal: 32, hard: 44 }), () => this._two()); this.after3(40, () => this.once('c90Cost', 5, 0, 16)); }
    if (n === 2) { this.after3(this.pick({ easy: 999, normal: 52, hard: 42 }), () => this._jets(this.pick({ easy: 1, normal: 2, hard: 2 }))); this.after3(this.pick({ easy: 30, normal: 44, hard: 70 }), () => this._two()); this.after3(41, () => this.once('v90Pipes', 6, 0, 16)); this.after3(66, () => this.once('d90Hill', 5, 0, 16)); }
    if (n === 3) { this._ready(); this.after3(26, () => this.once('c90Penny', 6, 0, 12)); }
    if (n === 4) { this.C.friends?.forEach?.(f => { if (f.alive) f.after = 'jets'; }); }
  }
  _jets(n) { if (this.C.player.dead || this.K?.phase !== 'armoured' || this.jets().length > 1) return; this.come(n, 'fighter', 4200, 2600, 900, this.C.player.pos, { hold: 9 }); this.once('a90Jets', 6, 0.6, 14); }
  _two() { if (this.winged || this.K?.phase === 'open') return; this.winged = true; const l = this.C.spawnFriends?.(1, { bearing: 170, distance: 1100, hold: 4, quiet: true }) ?? []; l.forEach(f => { f.name = 'Ember Two'; f.hp = f.maxHp = 800; f.after = 'jets'; }); if (l.length) { this.tell.toast('Ember Two is here', 'good'); this.once('w90Two', 6, 0.3, 9); } this.mates = [...(this.mates ?? []), ...l]; }
  // who is slow is helped: after a while in one step what is left of it wears thin, down to the one hit that is his
  _wear(dt, n) {
    const K = this.K, most = n === 1 ? this.pick({ easy: 45, normal: 80, hard: 140 }) : n === 2 ? this.pick({ easy: 50, normal: 85, hard: 150 }) : this.pick({ easy: 25, normal: 45, hard: 90 }); if (n < 1 || n > 3 || this.C.player.dead || game.boss?.film || n === 2 && K.mode !== 'walks') return; this.wearT += dt; if (this.wearT < most) return; const k = dt * Math.min(3, 1 + (this.wearT - most) / 60), kind = n === 1 ? 'turret' : n === 2 ? 'engine' : 'core';
    for (const e of K.slots) if (K.left[e.fortI] && e.fort?.kind === kind) { if (n < 3) { if (e.hp > 40) e.hp = Math.max(40, e.hp - 5 * k); } else { const one = e.maxHp / 3, low = one * (2 - K.pinN) + 30; if (e.hp > low) e.hp = Math.max(low, e.hp - 9 * k); } }
  }
  // ...and when it goes on too long Ember Two takes one himself (it is not on his account)
  _mates(dt, n) {
    if (n < 1 || n > 2 || !this.winged || this.helped >= 2 || this.wearT < (n === 1 ? this.pick({ easy: 60, normal: 95, hard: 170 }) : this.pick({ easy: 60, normal: 100, hard: 170 })) || (this.helpT -= dt) > 0) return; const by = this.mates?.find(f => f.alive), K = this.K, C = this.C; if (!by) return;
    const e = K.slots.find(e => e.alive && K.left[e.fortI] && !e.shut && e !== C.target && e.fort?.kind === (n === 1 ? 'turret' : 'engine')); if (!e) return; this.helpT = 26; this.helped++; this.theirs.add(e.fortI); C._kill(e, 'missile', by); this.tell.toast(`${by.name} took that one`, 'good');
  }
  step(dt, n, run) {
    if (!this.K) this._send(); this.K?.more?.(); const f = this.facts, K = this.K, P = this.C.player;
    if (n === 0 && !run?.resumed) {
      if (this.shown) { f.complete = true; return; } this.world(M[0], M[1], 300, _v); const d = this.far(_v); f.far = Math.max(0, d - NEAR); if (this.omen == null && d < NEAR + 2600) this.omen = 0; if (this.omen != null) { this.omen += dt; const k = Math.min(1, this.omen / 11); K ? K.omen?.(k * 0.75) : game.boss?.omen?.(k * 0.75); }
      if (!P.dead && K && (d < NEAR || this.pt > 34)) { this.shown = true; this.C.spawnCount?.({ part: 1 }); f.complete = true; } return;
    }
    if (!K) { f.complete = false; return; } if (n === 0 && this.shown) { f.complete = true; return; } if (!this.shown) {          // (taken up again: it is found as that part needs it. For its first two seconds such a flight is still in the part before: src/mission-logic.js)
      const to = run?.resumed ? Math.max(n, run.checkpoint?.phase ?? n) : n; this.shown = true; if (to > 1) for (let i = 0; i < 4; i++) this.gone0.add(i); if (to > 2) for (let i = 4; i < 10; i++) this.gone0.add(i); if (to >= 4) { this.down1 = true; this._gold(); } this.C.spawnCount?.({ part: Math.min(3, to), gone: [...this.gone0] }); if (to >= 4) this._sat(); this.upT = to >= 2 ? 0 : null; }
    for (let i = 0; i < K.slots.length; i++) if (K.left[i] === false && !this.gone0.has(i)) { this.gone0.add(i); if (!this.theirs.has(i)) { this.parts++; this.pay += K.slots[i].k?.score ?? 300; } }
    const S1 = game.boss?.b, was = this.blowOn; this.blowOn = S1 ?? null; if (was && !S1 && P.damage <= (this.dmg0 ?? 0) + 12) this.dodged++; if (S1 && !was) this.dmg0 = P.damage;
    const falling = K.phase === 'falling' || this.down1, at0 = K.step ?? 0; this._wear(dt, n); this._mates(dt, n); if (n < 4 && !falling) this._near(dt, K, P); if (this.upT != null) this.upT += dt;
    if (n === 1) { f.total = 4; f.done = Math.min(4, this.gone('turret')); f.complete = f.done >= 4 && K.stirred || at0 > 1 || falling; }
    else if (n === 2) { f.total = 6; f.done = Math.min(6, this.gone('engine')); f.complete = K.phase === 'open' || falling; }
    else if (n === 3) { f.total = 3; f.done = Math.min(3, K.pinN ?? 0); f.complete = falling; }
    else this._after80(dt, f, K, P);
  }
  // (taken up in the quiet after it: it sits there already)
  _sat() { const K = this.K; K.phase = 'none'; K.hulk = true; K.st.lift = -6; K.st.leaf = 0; K.gy = K._under(K.w); K.pos.y = K.gy - 6; K.step = 2; K._place(); K._pose(0); game.boss?.clear?.(); }
  // It sits in the field. One gun still looks at him: whoever does nothing now has won
  _after80(dt, f, K, P) {
    f.total = 0; f.left = undefined; if (!K.hulk) { this.end0 = null; return; } K.rests(dt); const u = this.u9 = (this.u9 ?? 0) + dt, C = this.C; if (!this.turned) this._gold();
    if (this.held == null) {
      if (!this.gunOn && u > 0.8) { this.gunOn = true; this.holdT = 0; this.ammo0 = P.ammo; K.lastGun(true); this.once('a90Gun', 9, 0, 5); this.tell.toast('One gun\'s still on you. Don\'t shoot', 'bad'); } if (!this.gunOn) return; f.left = Math.max(0, HOLD - this.holdT); if (!P.dead) this.holdT += dt;
      K.gunAt(_v); _w.subVectors(_v, P.pos); const d = _w.length(), nose = d > 1 ? _w.dot(P.fwd ?? game.flight?.forward ?? _w) / d : 0, fires = this.holdT > 1.2 && (C.firing && nose > 0.965 && d < 2600 || P.ammo < this.ammo0 && nose > 0.8); this.ammo0 = P.ammo; if (fires) { this.held = false; K.gunGone(); this.once('a90Had', 9, 0.8, 6); this.after9 = u; } else if (this.holdT >= HOLD) { this.held = true; K.lastGun(false); this.tell.toast('It\'s putting it down', 'good'); this.after9 = u; } return;
    }
    const v = u - (this.after9 ??= u); f.left = undefined; if (v > (this.held ? 1.8 : 3.4) && !this.doorT) { this.doorT = 1e-3; K.doorOn = true; this._look(K); this.once('c90Never', 9, 2.6, 9); } if (this.doorT) this.doorT += dt; const q = this.doorT ?? 0; if (this.eye9) this._doorEye(K, q);
    for (const [s, k] of [[11.5, 'v90Knew'], [17, 'f90Paid'], [22.5, 'b90Quiet']]) if (q > s && !this.heard.has(k)) { this.once(k, 7, 0, 12); break; } f.complete = q > 28;
  }
  // a door opens at the foot of it, a small light, somebody small sits down on the steps
  _look(K) { const G = game.boss, P = this.C.player; this.eye9 = new THREE.Vector3(); this.at9 = new THREE.Vector3(); this._doorEye(K, 0); if (!G?.glimpse || P.dead) return; G.glimpse({ s: 8.6, eye: this.eye9, at: this.at9, fov: 28 }); }
  _doorEye(K, q) { const k = Math.min(1, q / 8.6), e = k * k * (3 - 2 * k), D = K.doorAt(_v); this.eye9.set(D.x - 34 + 22.5 * e, D.y + 4.6 - 2.5 * e, D.z + 8 - 5.6 * e); this.eye9.y = Math.max(this.eye9.y, this.land(this.eye9.x, this.eye9.z) + 1.6); this.at9.set(D.x, D.y + 2.9 - 1.1 * e, D.z - 0.3 * e); }
  // Round it the air is thick: with the throttle left alone the jet eases off, so that there is time to look. (Boost is boost as ever)
  _near(dt, K, P) { const F = game.flight; if (!F || !K.busy || game.boss?.film || P.dead || K.inn || (F.boost ?? 0) > 0.15) return; if (K.dist > 5200) return; const v = Math.max(K.phase === 'open' ? 165 : 182, (F.stallSpeed ?? 90) * 1.4); if (F.speed > v) F.speed = Math.max(v, F.speed - 55 * dt); }
  points(put, n) {
    const K = this.K; if (n <= 0) { this.world(M[0], M[1], 0, _w); put(_w.x, 420, _w.z, 'The Plinth'); return; } if (n >= 4) { if (this.gunOn && this.held == null && K) { K.gunAt(_w); put(_w.x, _w.y, _w.z, 'One gun'); } return; } if (!K?.busy) return; if (n === 3 && !K.inn && K.phase === 'open') { K.world([0, 116, -740], _w); put(_w.x, _w.y, _w.z, 'The Countinghouse'); return; } if (!game.boss?.leading && K.pos.distanceTo(this.C.player.pos) > 6000) put(K.pos.x, K.pos.y + 100, K.pos.z, n === 1 ? 'The Plinth' : 'The Countinghouse');
  }
  again() { const n = this.phase, K = this.K; if (n < 1) return false; if (n === 1) { this.world(5200, -1900, 0, _w); this.world(M[0], M[1], 0, _v); } else if (n >= 3) { this.world(500, -1050, 0, _w); this.world(...FIELD, 0, _v); } else { this.world(M[0], M[1], 0, _v); if (K?.busy) _v.copy(K.pos); _w.set(_v.x - 2600, 0, _v.z + 1500); } this.tell.setOff(_w.x, n === 3 ? 260 : 700, _w.z, _v.x - _w.x, _v.z - _w.z); return true; }
  rows() { const out = []; if (this.parts) out.push(['Towers and knees', String(this.parts), this.pay]); if (this.dodged) out.push(['Out of its great blows', String(this.dodged), Math.min(8, this.dodged) * 250]); if (this.held) out.push(['Held your fire', 'yes', 1500]); return [...out, ...(this.mercy?.() ?? [])]; }
  keep() { return { ...super.keep(), phase: this.phase, gone: [...this.gone0], parts: this.parts, pay: this.pay, dodged: this.dodged, held: this.held }; }
  tellTest() { const K = this.K; return K ? `${K.phase} ${K.mode} w ${Math.round(K.w)} towers ${this.gone('turret')} knees ${this.gone('engine')} pins ${K.pinN} in ${K.inn} lift ${K.st.lift.toFixed(0)} blow ${game.boss?.b?.B?.id ?? '-'} off ${Math.round(K.dist ?? 0)}` : 'not here'; }
  release() { super.release(); if (who === this) who = null; const K = this.K; this.K = null; game.boss?.clear?.(); if (K && (K.busy || K.hulk)) K.clear?.(); K?.off?.(); }
}
