// "Class Reunion", the seventy-sixth: the Comptroller has gone through the files. Five old acquaintances, the ones who got away from him since the first act, one after another and then two at once, over silver mist, before a moon as big as a barn. No tricks of the ground: only flying.
// Each has his coat and one habit, and the habit is the lesson: who shoots early runs, so catch him as he runs; who hides in the mist has to come up; who flies slow turns inside everybody, so go past and come back; who climbs comes down again; who never stops turning always turns left.
// The last two stop shooting. They fly beside him for a while, and then they turn round. That's how he gets a wing (79).   No page in it: it runs in Node.
import * as THREE from 'three';
import { game, on } from './game.js';
import { Charterlands, at, p2, me, foe } from './mission-charterlands.js';
import { aceStep } from './duels.js';
import { pointAlong } from './foe-kinds.js';

const F = at('The Flats'), MOON = [0.788, 0.616], G0 = [-2750, 15250], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), toMoon = d => F(G0[0] + MOON[0] * d, G0[1] + MOON[1] * d);          // (MOON: which way it stands, SKIES' harvestmoon)
export const CLASSREUNION = {
  id: 'class-reunion', name: 'Class Reunion', place: 'Over the mist', sky: 'harvestmoon', hour: 'Night, a huge moon', kind: 'duel', act: 8, area: 'charter',
  blurb: 'Five old friends. Two of them aren\'t mad anymore.',
  medal: { name: 'Class Reunion', text: 'Beat five old friends, and keep two of them.' },
  checkpoints: true, brief: ['a86Brief1', 'v86Brief2', 'b86Brief3'],
  expect: 'One runs, one hides, one\'s slow, one climbs, one never stops turning. Watch what they do first. They always do it again.',
  suits: { by: 'turn', text: 'The one you like to dogfight in.' },
  lives: 3, par: 300, ranks: { S: 10300, A: 9300, B: 7600, easy: { S: 8700, A: 8000, B: 6600 }, hard: { S: 11900, A: 11000, B: 9200 } },
  hints: { down: 'Don\'t chase them the way they want. Watch what each one does, and wait for the other half of it.' },
  goal: { island: 'The Flats', reach: 6000 },
  start: { at: { ...toMoon(-5600), y: 1500, toward: toMoon(3000) } },
  calls: { win: 'a86Win' },
  phases: [
    { goal: 'Magpie', plan: 'Magpie shoots early and runs', mood: 'duel', objective: { type: 'job' }, start: { toast: 'Five old friends', say: 'a86Go' }, done: { toast: 'One down' }, rest: 1.5 },
    { goal: 'Wren', plan: 'Wren hides in the mist', mood: 'duel', objective: { type: 'job' }, at: { ...toMoon(-4600), y: 1300, toward: toMoon(3000) }, done: { toast: 'Two down' }, rest: 1.5 },
    { goal: 'Lamplighter', plan: 'Lamplighter flies slow', mood: 'duel', objective: { type: 'job' }, at: { ...toMoon(-4600), y: 1600, toward: toMoon(3000) }, done: { toast: 'Three down' }, rest: 2 },
    { goal: 'Rime and Clinker', plan: 'Rime climbs, Clinker turns: both at once', mood: 'duel', objective: { type: 'job' }, at: { ...toMoon(-4600), y: 1900, toward: toMoon(3000) }, done: { toast: 'They\'ve stopped shooting' }, rest: 0 },
    { goal: 'Beside you', plan: false, mood: null, objective: { type: 'job' }, at: { ...toMoon(-3000), y: 1900, toward: toMoon(4000) } },
  ],
  plan: () => { const o = p2(toMoon(-4500)), m = p2(toMoon(2600)), a = p2(toMoon(-900)); return { centre: [0, 0], span: 9800, aims: ['0.1', '1.0', '1.1', '2.0|2.1'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 2600, name: 'The Flats' }, look: { at: [0, 0], d: 1.1, yaw: -24, pitch: 30 } }, { t: 0.15, ...foe('ace', 1, 'Magpie', m, a, 1800, { jet: 'cj3' }) }, { t: 0.35, ...me([o, a], 1500), draws: 3 }],
    [{ t: 0.05, ...foe('ace', 1, 'Wren', [m[0] + 900, m[1] - 1500], a, 300, { jet: 'tb12' }) }, { t: 0.45, ...foe('ace', 1, 'Lamplighter', [m[0] - 1300, m[1] + 900], a, 1500, { jet: 'fs17' }) }],
    [{ t: 0.05, ...foe('ace', 1, 'Rime', [m[0], m[1] - 2400], a, 3000, { jet: 'gw34' }) }, { t: 0.4, ...foe('ace', 1, 'Clinker', [m[0] - 2200, m[1]], a, 1700, { jet: 'bw52' }) }],
  ] }; },
};
// who: name, his aircraft, his paint, his tricks; k: numbers over the ace's own; the rest is his habit, below
const WHO = {
  magpie: { name: 'Magpie', aircraft: 'cj3', paint: '#1d2127', trick: 'over', last: 'curtain', skill: 2.4, armour: 330, flares: 4, height: 260 },
  wren: { name: 'Wren', aircraft: 'tb12', paint: '#7a6148', trick: 'roll', last: 'headon', skill: 2.8, armour: 290, flares: 3, height: -500 },
  lamplighter: { name: 'Lamplighter', aircraft: 'fs17', paint: '#1b2740', trick: 'cut', last: 'headon', skill: 3.0, armour: 350, flares: 4, style: 'stop', height: 60 },
  rime: { name: 'Rime', aircraft: 'gw34', paint: '#dfe8ee', trick: 'over', last: 'curtain', skill: 3.0, armour: 290, flares: 3, height: 900, side: -14 },
  clinker: { name: 'Clinker', aircraft: 'th92', paint: '#1c1a19', trick: 'cut', last: 'headon', skill: 2.8, armour: 290, flares: 3, height: 0, side: 14 },
};
const TURNS = ['magpie', 'wren', 'lamplighter', 'rime'], MIST = 150, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _g = new THREE.Vector3(), _v = new THREE.Vector3();          // (MIST: metres over the ground under which nothing locks)

export class Reunion extends Charterlands {
  constructor(...a) {
    super(...a); const w = this.was; this.beaten = w?.beaten ?? 0; this.pay = w?.pay ?? 0; this.q = {}; this.flies = (C, e, dt) => this._own(e, dt); this.cold = 0; this.shotAt = false;
    // (what is down in the mist can't be locked by anybody: neither Wren, nor he himself)
    const low = p => p.y - this.land(p.x, p.z) < MIST; this.mist = { on: false, off: false, marks: true, k: 0, over: e => e.reunion === 'wren' && low(e.pos), hides: (x, y) => this.phase === 1 && (low(x) || low(y)), hushed() {}, show: () => false }; this.C.hush = this.mist;
  }
  // toward the middle of the Flats, the more the farther out he is: so that five fights stay where nobody lives (out: a unit step, times how strongly: 0 within four kilometers)
  _home(p, out) { const h = this.here(0, 0, 0, out); out.set(h.x - p.x, 0, h.z - p.z); const l = out.length() || 1; return out.multiplyScalar(clamp((l - 4000) / 4000) / l); }
  // one of them comes, out of the moon if there's room, else from where the middle is
  _comes(id, more = {}) {
    const C = this.C, W = WHO[id], P = C.player.pos, L = this.pick({ easy: 0.72, normal: 1, hard: 1.12 }), e = C.spawnAce?.({ name: W.name, tag: W.name, aircraft: W.aircraft, paint: W.paint, trick: W.trick, last: W.last, style: W.style, skill: clamp(W.skill * this.pick({ easy: 0.8, normal: 1, hard: 1.2 }), 1, 5), armour: Math.round(W.armour * L), flares: Math.max(1, Math.round(W.flares * this.pick({ easy: 0.6, normal: 0.9, hard: 1.2 }))), voice: id, hold: more.hold ?? 4, bearing: this._from(W.side ?? 0), distance: more.distance ?? 6200, height: Math.max(this.land(P.x, P.z) + 700, P.y + W.height) }); if (!e) return null;
    e.reunion = id; e.leaves = false; e.fired = false; const S = this.q[id] = { e, id, t: 0, st: 'free', n: 0, k: e.k }; if (id === 'magpie') Object.assign(e.k, { fireRange: 6400, fireCone: 0.9, placed: 0, name: 'Magpie' }); if (id === 'lamplighter') { e.k.speed *= 0.60; e.k.jink = 1.1; e.turn *= 1.38; e.speed *= 0.7; } if (id === 'clinker') e.k.fire *= 1.35; if (id === 'rime') e.k.fire *= 1.3; return S;
  }
  _from(side) { const P = this.C.player, h = this._home(P.pos, _v); if (h.lengthSq() < 0.02) return side; return Math.atan2(h.x * -P.fwd.z + h.z * P.fwd.x, h.x * P.fwd.x + h.z * P.fwd.z) * 180 / Math.PI + side; }
  begin(n, run) { if (run?.resumed && n < (run.checkpoint?.phase ?? n)) return;          // (taken up again: for its first two seconds it's still in the part before)
    if (n > 0) this.beaten = Math.max(this.beaten, Math.min(n, 3)); this.wearT = 0;
    if (n === 0) { this.after3(4.5, () => this.once('c86File', 7, 0, 9)); this.after3(12, () => { if (!this.q.magpie) { this._comes('magpie', { hold: 2 }); this.once('g86In', 8, 0.4, 9); } }); }
    if (n === 1) this.after3(1.2, () => { this._comes('wren'); this.once('y86In', 8, 0.3, 9); this.once('a86Wren', 7, 6.5, 12); });
    if (n === 2) this.after3(1.2, () => { this._comes('lamplighter'); this.once('l86In', 8, 0.3, 9); this.once('a86Lamp', 7, 6.5, 12); });
    if (n === 3) this.after3(1.0, () => { this._comes('rime', { hold: 5 }); this._comes('clinker', { hold: 9 }); this.once('r86In', 8, 0.2, 9); this.once('k86In', 8, 3.6, 12); this.once('a86Two', 7, 10.5, 14); });
    if (n === 4) this._beside();
  }
  // ---- how each of them flies. S.st: 'free' he fights like any ace of his skill (the fight's own); else this file flies him
  _set(S, st) { const e = S.e; if (S.st === st) return; S.st = st; S.t = 0; e.mv = ''; e.twist = 0; e.jink = 0; if (st === 'free') { if (e.k.own) delete e.k.own; e.state = 'attack'; e.low = null; } else { e.k.own = this.flies; if (this.C.threat?.by === e) this.C.threat = null; } }
  _habits(dt) {
    const P = this.C.player; for (const id in this.q) { const S = this.q[id], e = S.e; if (!e.alive || S.cold) continue; S.t += dt; const d = e.pos.distanceTo(P.pos), b = _a.subVectors(P.pos, e.pos).normalize().dot(e.fwd), mine = -_a.dot(P.fwd);          // (b: 1, he looks at him; mine: 1, he looks at them)
      if (id === 'magpie') { if (S.st === 'free' && e.fired) { e.fired = false; S.n++; this._set(S, 'runs'); this.tell.toast('He\'s shot and he runs: catch him', 'good'); if (S.n === 1) { this.once('g86Run', 8, 0.1, 5); this.once('a86Magpie', 7, 3.0, 9); } } else if (S.st === 'runs' && S.t > this.pick({ easy: 12, normal: 10, hard: 8 })) { this._set(S, 'free'); e.cooldown = 3; e.fired = false; } }
      if (id === 'wren') { if (S.st === 'free' && S.t > (S.n ? this.pick({ easy: 13, normal: 11, hard: 9.5 }) : 7)) { this._set(S, 'mist'); S.w = Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z); S.side = Math.random() < 0.5 ? -1 : 1; S.n++; this.tell.toast('She\'s in the mist: nothing locks', 'info'); if (S.n === 2) this.once('y86Hide', 6, 0.4, 6); } else if (S.st === 'mist' && S.t > this.pick({ easy: 8, normal: 10, hard: 11 }) && d > 700) { this._set(S, 'pops'); this.tell.toast('There she is: up out of the mist', 'good'); } else if (S.st === 'pops' && (S.t > 2.6 || e.pos.y - this.land(e.pos.x, e.pos.z) > 620)) { this._set(S, 'free'); e.cooldown = Math.max(2.2, e.cooldown); } }
      if (id === 'rime') { if (S.st === 'free' && S.t > (mine > 0.6 && d < 2200 ? 5 : 15)) { this._set(S, 'climbs'); S.n++; if (this.pt > 17) this.once('r86Up', 6, 0.3, 5); this.tell.toast('Rime\'s climbing into the moon', 'info'); } else if (S.st === 'climbs' && (S.t > 13 || S.t > 2 && (e.pos.x - P.pos.x) * MOON[0] + (e.pos.z - P.pos.z) * MOON[1] > 2700)) { this._set(S, 'drops'); } else if (S.st === 'drops' && (S.t > 7 || d < 900 || e.pos.y < P.pos.y + 150)) { this._set(S, 'free'); e.cooldown = Math.min(e.cooldown, 2.4); } }
      if (id === 'clinker') { if (S.st === 'free' && S.t > 6.5) { this._set(S, 'turns'); S.n++; if (this.pt > 17) this.once('k86Turn', 6, 0.3, 6); } else if (S.st === 'turns' && S.t > 11) this._set(S, 'free'); }
      void b;
    }
  }
  _own(e, dt) {
    const C = this.C, P = C.player, S = this.q[e.reunion]; if (!S) return; if (S.cold) { this._sits(S, dt); return; } const d = e.dist = e.pos.distanceTo(P.pos); if (e.ace) aceStep(C, e, dt, d); if (!e.alive) return; const st = S.st, land = this.land(e.pos.x, e.pos.z); let want = 300, rate = e.turn;
    if (st === 'runs') { const l = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) || 1, w = Math.sin(S.t * 0.8) * 0.5; _g.set(e.pos.x + (e.pos.x - P.pos.x) / l * 2600, clamp(e.pos.y, land + 700, land + 1900) + 160 * Math.sin(S.t * 0.6), e.pos.z + (e.pos.z - P.pos.z) / l * 2600); _g.x -= (e.pos.z - P.pos.z) / l * 900 * w; _g.z += (e.pos.x - P.pos.x) / l * 900 * w; want = this.pick({ easy: 205, normal: 225, hard: 245 }); rate *= 0.8; }          // (flat out, straight, not a flare: his weak moment)
    else if (st === 'mist') { S.w += S.side * dt * 0.16; const R = 1500; _g.set(P.pos.x + Math.sin(S.w) * R, 0, P.pos.z + Math.cos(S.w) * R); _g.y = this.land(_g.x, _g.z) + 95; if (e.pos.y - land > 260) _g.y = Math.min(_g.y, e.pos.y - 500); else _g.y = Math.max(_g.y, land + 85); e.low = 55; want = 235; rate *= 1.1; if (e.pos.y - land < 190 && (S.puff = (S.puff ?? 0) - dt) <= 0) { S.puff = 0.07; _b.copy(e.pos).addScaledVector(e.fwd, -14); _b.y = Math.min(_b.y, land + 96); C._spawn?.('puff', _b, e.right.x * 7 * (S.pf = -(S.pf ?? 1)), 9, e.right.z * 7 * S.pf, 5.5, 12, 74); } }          // (she leaves a wake in it)
    else if (st === 'pops') { _g.copy(P.pos).sub(e.pos).setY(0).normalize().multiplyScalar(1000).add(e.pos); _g.y = e.pos.y + 1100; want = 330; rate *= 1.4; }
    else if (st === 'climbs') { _g.set(P.pos.x + MOON[0] * 3300, P.pos.y + 560, P.pos.z + MOON[1] * 3300); want = 360; rate *= 1.3; }          // (up and into the moon, whichever way that is from him)
    else if (st === 'drops') { _g.copy(P.pos).addScaledVector(P.vel, 0.6); want = 380; rate *= 1.35; }
    else { const h = Math.atan2(e.fwd.x, e.fwd.z) + 1.25; _g.set(e.pos.x + Math.sin(h) * 700 + (P.pos.x - e.pos.x) * 0.10, clamp(P.pos.y + 60, land + 500, 5000), e.pos.z + Math.cos(h) * 700 + (P.pos.z - e.pos.z) * 0.10); want = 235; rate *= 1.05; }          // (round and round, always to the left)
    const hm = this._home(e.pos, _v); if (st !== 'pops' && st !== 'drops' && st !== 'climbs') { _g.x += hm.x * 2400; _g.z += hm.z * 2400; } C._fly(e, _g, rate, want, dt); C._wear?.(e);
  }
  // ---- they've had enough: guns cold, and then beside him
  _stops(S) {
    if (S.cold) return; const e = S.e, C = this.C; S.cold = true; S.t = 0; this.cold++; e.truce = true; e.k.own = this.flies; e.k.fire = 0; e.ace && (e.ace.clear = 0); S.hp = e.hp = Math.max(e.hp, e.maxHp * 0.3); if (C.threat?.by === e) C.threat = null; for (const m of C.missiles) if (m.alive && (m.target === e || m.by === e)) C._end?.(m); if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } this.pay += 1400;
    if (this.cold === 1) { this.tell.toast(`${WHO[S.id].name} has stopped shooting`, 'good'); this.once(S.id === 'rime' ? 'r86Stop' : 'k86Stop', 8, 0.3, 7); }
  }
  // the place off his wing, in his own turn (after Thorn in src/mission-moments.js)
  _sits(S, dt) {
    const C = this.C, e = S.e, f = C.flight, P = C.player; S.t += dt; e.dist = e.pos.distanceTo(P.pos); e.cooldown = 9; e.truce = true; if (!f) return; const side = S.id === 'rime' ? -1 : 1, tall = (game.camera?.aspect ?? 2) < 1, off = this.phase < 4 ? 95 : tall ? 17 : 31, back = this.phase < 4 ? 60 : tall ? -26 : -13;          // (on a phone held upright they fly ahead of him, or they'd be out of the picture)
   
    if (S.gone) { const w = Math.min(1, S.t / 1.4); _a.copy(S.way); _g.set(e.pos.x + _a.x * 2000, e.pos.y + 250, e.pos.z + _a.z * 2000); C._fly(e, _g, e.turn * 1.2, 340, dt); void w; return; }
    _a.copy(P.pos).addScaledVector(f.right, side * off).addScaledVector(f.forward, -back).addScaledVector(f.up, 5); const low = this.land(_a.x, _a.z) + 30; _a.y = Math.max(_a.y, low); const W = S.v ??= P.vel.clone(), w = S.at ??= _a.clone(); if (dt > 0 && w.distanceToSquared(_a) < 8100) { _b.subVectors(_a, w).multiplyScalar(1 / dt); W.lerp(_b, 1 - Math.exp(-dt * 9)); } w.copy(_a); _a.sub(e.pos); const l = _a.length(), close = clamp(1 - (l - 60) / 240), v = Math.min(240, l * (0.5 + close * 0.9)); _a.multiplyScalar(v / (l || 1)).add(W);
    e.vel.lerp(_a, 1 - Math.exp(-dt * (1.8 + close * 10))); e.speed = clamp(e.vel.length(), 95, 640); e.vel.setLength(e.speed); e.pos.addScaledVector(e.vel, dt); const near = clamp(1 - (l - 40) / 420); _b.copy(e.vel).normalize().lerp(f.forward, near).normalize(); e.fwd.lerp(_b, 1 - Math.exp(-dt * 6)).normalize(); const nod = S.nodT > 0 ? Math.sin(S.nodT * 6.6) * 0.42 * Math.min(1, S.nodT * 2) : 0; if (S.nodT > 0) S.nodT -= dt; e.bank += ((f.bank ?? 0) * Math.PI / 180 * near - e.bank) * Math.min(1, dt * 5); pointAlong(e.fwd, e.bank + nod, e.right, e.quat); C._wear?.(e); S.near = l;
  }
  _beside() {
    for (const id of ['rime', 'clinker']) if (this.q[id]?.e.alive) this._stops(this.q[id]); else { const S = this._comes(id, { distance: 900, hold: 99 }); if (S) { S.e.pos.copy(this.C.player.pos).addScaledVector(this.C.player.fwd, -400); S.e.pos.x += id === 'rime' ? -260 : 260; S.e.vel.copy(this.C.player.vel); this._stops(S); } } for (const id of ['rime', 'clinker']) if (this.q[id]) { this.q[id].t = 0; const e = this.q[id].e; e.hp = Math.max(e.hp, e.maxHp * 0.9); }          // (they have put themselves in order: nothing burns on them while they talk)
   
    this.after3(1.0, () => this.once('a86Stop', 8, 0, 7)); this.after3(6.5, () => { this.once('k86Why', 8, 0, 9); const S = this.q.clinker; if (S) S.nodT = 1.9; }); this.after3(10.2, () => this.once('w86Same', 8, 0, 9)); this.after3(13.4, () => this.once('k86Nothing', 8, 0, 9)); this.after3(18, () => { this.once('r86City', 8, 0, 9); const S = this.q.rime; if (S) S.nodT = 1.9; }); this.after3(24.5, () => this.once('k86Later', 8, 0, 9)); this.after3(27.3, () => { for (const id of ['rime', 'clinker']) if (this.q[id]) this.q[id].nodT = 1.9; });          // (and at the last both of them, together)
  }
  _wear(dt) { if (this.C.player.dead) return; this.wearT += dt; const most = this.pick({ easy: 45, normal: 62, hard: 95 }); if (this.wearT < most) return; for (const id in this.q) { const S = this.q[id], e = S.e; if (!e.alive || S.cold) continue; const next = [1, 0.62, 0.27, 0][e.ace?.phase ?? 3] * e.maxHp, floor = Math.max(45, next + 2); if (e.hp > floor) e.hp = Math.max(floor, e.hp - (id === 'rime' || id === 'clinker' ? 3 : 4) * dt); if (this.wearT > most + 30 && e.ace && e.ace.flares > 1) e.ace.flares = 1; } }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player; this._habits(dt); this._wear(dt); f.total = 0;
    if (n < 3) { const S = this.q[TURNS[n]]; if (S && !S.e.alive && !S.out) { S.out = true; S.e = { alive: false, hp: 0, maxHp: 1, pos: S.e.pos.clone(), reunion: null }; this.beaten++; this.once(['g86Down', 'y86Down', 'l86Down'][n], 9, 0.5, 8); if (n === 2) this.once('w86Easy', 5, 5.0, 12); } f.complete = !!S?.out && (S.done = (S.done ?? 0) + dt) > (n === 2 ? 7.2 : 2.2); return; }
    if (n === 3) {
      const R = this.q.rime, K = this.q.clinker; f.total = 2; f.done = this.cold; if (!R || !K) { f.complete = false; return; } for (const S of [R, K]) if (!S.cold && (S.e.alive ? S.e.hp < S.e.maxHp * 0.46 : false)) this._stops(S);
      for (const S of [R, K]) if (!S.e.alive && !S.lost) { S.lost = true; S.e = { alive: false, hp: 0, maxHp: 1, pos: S.e.pos.clone(), reunion: null }; S.cold = true; this.cold++; }          // (shot down all the same: he's got out, and he's beside him in the next part)
      if (this.cold === 1 && (this.lone = (this.lone ?? 0) + dt) > this.pick({ easy: 14, normal: 24, hard: 60 })) for (const S of [R, K]) if (!S.cold) this._stops(S); this._keepCold(); f.complete = this.cold >= 2 && (this.coldT = (this.coldT ?? 0) + dt) > 1.6; return;
    }
    this._level(dt); this._keepCold(); if (this.pt > 29 && !this.went) { this.went = true; for (const id of ['rime', 'clinker']) { const S = this.q[id]; if (!S) continue; S.gone = true; S.t = 0; S.way = new THREE.Vector3(id === 'rime' ? -0.45 : 0.45, 0, 0).applyQuaternion(C.flight?.quat ?? S.e.quat).addScaledVector(P.fwd, -1).setY(0).normalize(); } this.tell.toast('They\'re turning around', 'good'); this.once('v86Count', 7, 2.0, 9); } f.complete = this.pt > 38;
  }
  // (while they talk he's held level, softly: whoever steers, steers; and the eye goes back a little, so that all three are in the picture)
  _level(dt) { const F = this.C.flight, I = stick; talk = this; this.eyeK = clamp((this.eyeK ?? 0) + (this.pt < 31 ? dt : -dt) / 2.5); if (!F || F.pitch == null) return; const still = !(Math.abs(I?.x ?? 0) > 0.15 || Math.abs(I?.y ?? 0) > 0.15); if (!still) return; const low = this.land(F.pos.x, F.pos.z) + 500; F.pitch += clamp((F.pos.y < low ? 0.12 : 0) - F.pitch, -0.35 * dt, 0.35 * dt); if (F.speed > 215 && !(F.boost > 0.2)) F.speed = Math.max(215, F.speed - 30 * dt); }
  // (nobody aims at them any more, and nothing he does by mistake hurts them)
  _keepCold() { const C = this.C; for (const id of ['rime', 'clinker']) { const S = this.q[id]; if (!S?.cold || !S.e.alive) continue; if (S.e.hp < S.hp - 0.5) { S.e.hp = S.hp; if (!this.shotAt) { this.shotAt = true; this.tell.toast('They\'ve stopped. Hold your fire', 'bad'); } } S.e.on = false; S.e.unseen = true; if (C.target === S.e) { C.target = null; C.lock = 0; C.locked = false; } } }
  // his lamp: Lamplighter's, white, lit so that he's seen
  glow(S, cam, now) { this._sheet(cam, now); const L = this.q?.lamplighter?.e; if (L?.alive) { _v.copy(L.pos).addScaledVector(L.fwd, 7); const d = _v.distanceTo(cam); S.add(_v, Math.max(2.6, d * 0.0042), 9, 8.4, 6.6, 0, 0, 0); } }
  // the mist on the ground, from edge to edge (src/mist-sheet.js), fetched the first time it's wanted
  _sheet(cam, now) { if (this.sheet) { this.sheet.lay(cam, 62, 1, now ?? this.t); return; } if (this.asked || !globalThis.document || !game.jet?.scene) return; this.asked = true; import('./mist-sheet.js').then(m => { if (this.over9) return; const far = game.jet.far; far.uGrit ??= { value: game.world?.noise ?? null }; this.sheet = new m.MistSheet(far); game.jet.scene.add(this.sheet.mesh); }).catch(() => {}); }
  points(put, n) { const S = n < 3 ? this.q[TURNS[n]] : null; if (n === 0 && !S) { const p = this.here(MOON[0] * 2500, MOON[1] * 2500, 0, _v); put(p.x, this.land(p.x, p.z) + 1500, p.z, 'The moon'); } }
  again() { const p = this.here(-MOON[0] * 4600, -MOON[1] * 4600, 0, _v); this.tell.setOff(p.x, 1600, p.z, MOON[0], MOON[1]); return true; }
  rows() { const out = []; const n = Math.min(3, this.beaten); void n; if (this.cold) out.push(['Let two of them be', String(Math.min(2, this.cold)), this.pay]); return [...out, ...(this.mercy?.() ?? [])]; }
  keep() { return { ...super.keep?.(), beaten: this.beaten, pay: this.phase >= 4 ? this.pay : 0 }; }
  tellTest() { return Object.values(this.q).map(S => `${S.id} ${S.e.alive ? Math.round(S.e.hp) + '/' + S.e.maxHp : 'out'} ${S.st}${S.cold ? ' cold' : ''} ${Math.round(S.e.dist ?? 0)}`).join(', ') || 'nobody yet'; }
  release() { super.release(); this.over9 = true; if (talk === this) talk = null; this.sheet?.gone(); this.sheet = null; if (this.C.hush === this.mist) this.C.hush = null; for (const id in this.q) { const e = this.q[id].e; if (e.reunion === id) { e.reunion = null; e.truce = false; e.unseen = false; if (e.k?.own === this.flies) delete e.k.own; if (e.alive) this.C.remove?.(e); } } this.q = {}; }
}
let talk = null, stick = null; on('tick', (dt, input) => { stick = input; }); const _z = new THREE.Vector3(); on('camera', camera => { const k = talk?.eyeK; if (!k || !camera || game.missions?.job !== talk || game.rig?.mode === 'cockpit' || game.rig?.mode === 'nose') return; _z.set(0, 0, 1).applyQuaternion(camera.quaternion); camera.position.addScaledVector(_z, 9 * k * k * (3 - 2 * k)); camera.position.y += 1.5 * k; camera.updateMatrixWorld?.(); });
