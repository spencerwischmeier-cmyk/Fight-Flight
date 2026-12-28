// "Evensong", the fifteenth and last mission of the second act: everything the Commodore has left comes for Candle Bay (Harrow until round 33) before it is light. The bombers are
// stopped; then Evensong, from Sundial's own desk, asks the pilots she has talked to every night for years to go home, and one after another they do,
// the sooner the fewer of the leaving are shot at. The Commodore's own guard never listened to her: for those come friends, among them whoever
// of the rivals he has beaten. Then the Commodore, one against one, who is told the same thing last of all. `Last` is what runs it; no page in it.
import * as THREE from 'three';
import { POINTS } from './mission-logic.js';
import { goHome, sendAt, MERCY, shotLeaving } from './mission-hunters.js';

const HIS = 1500, WAY = [-0.727, 0.686];          // points for the last of them, if he gets home; the way they come from, and go back to
export const EVENSONG = {
  id: 'evensong', name: 'Evensong', place: 'Off Candle Bay', area: 'north', sky: 'night', kind: 'last battle', act: 2,
  medal: { id: 'clear-evensong', name: 'Evensong', text: 'Talk the sky quiet over Candle Bay.' },
  blurb: 'Everything the Commodore has left is coming for Candle Bay before it is light.',
  checkpoints: true,
  brief: ['a25North', 'v25Brief2', 'a25Brief3'],
  expect: 'Stop the bombers. Then Evensong, who was their controller, talks to the pilots, and some turn for home: leave those alone, and more will follow. Shoot at one who is leaving, and nobody turns for a while.',
  suits: { by: 'armour', text: 'Tough and well armed does well here: it is a long night, and it ends with their best.' },
  lives: 5, leaks: 3, ranks: { S: 14800, A: 12500, B: 9500, easy: { S: 12600, A: 10400, B: 8000 }, hard: { S: 20000, A: 15000, B: 11000 } },
  goal: { island: 'Hoarfell', reach: 2600, town: { x: 58269, z: 12799, name: 'Candle Bay' } },
  ship: { x: -7300, z: 6700, toward: { x: -14000, z: 13000 }, speed: 6 }, home: 'carrier',
  start: { at: { x: -3200, y: 2300, z: 3000, toward: { x: -16000, z: 15100 } } },
  last: { sends: [['fighter', 3], ['fighter', 2], ['drone', 3], ['fighter', 3], ['ace', 1], ['fighter', 3], ['fighter', 2]], every: 11, most: 8, first: 13, guard: { easy: 3, normal: 4, hard: 4 }, armour: { easy: 520, normal: 640, hard: 760 }, turns: 0.24 },
  calls: { leak: 'mLeak', win: 'a25Deck' },
  phases: [
    {
      goal: 'Stop the bombers', plan: 'Stop four bombers before they reach Candle Bay', mood: 'last',
      objective: { type: 'protect' },
      groups: [{ n: 2, kind: 'heavy', loose: true, guns: 0.8, run: 17500, side: -10, height: 2700 }, { n: 2, kind: 'fighter', run: 16500, side: -6, height: 3000, hold: 12 }, { n: 2, at: 16, kind: 'heavy', loose: true, guns: 0.8, run: 18500, side: 22, height: 2700, toast: 'Two more bombers, further left' }],
      start: { toast: 'Four bombers, in from the sea', say: 'a25Go' },
      tips: [{ at: 8, say: 'w25Two' }],
      done: { toast: 'The bombers are dealt with' }, rest: 3,
    },
    {
      goal: 'Give them time to turn', plan: 'Hold on while they are talked home: let them go', turn: ['dawn', 90], mood: 'last',
      objective: { type: 'job' },
      start: { toast: 'Their fighters are here', say: 'v25Speak' },
      tips: [{ at: 15, toast: 'Some turn for home: let them go', say: 'a25Look' }, { at: 34, say: 'v25Thanks' }],
      done: { toast: 'The rest have gone home', say: 'v25Last' }, rest: 5,
    },
    {
      goal: "Beat the Commodore's guard", plan: "Beat the Commodore's guard", mood: 'last',
      objective: { type: 'job' },
      tips: [{ at: 30, toast: 'Aces break a lock: fire at once' }],
      done: { toast: 'His guard is gone' }, rest: 5,
    },
    {
      goal: 'The Commodore', plan: 'The Commodore, one against one', mood: 'boss',
      objective: { type: 'job' },
      start: { toast: 'He wants you alone', say: 'c25In' },
      tips: [{ at: 7, say: 'a25Alone' }],
      done: { }, rest: 6,
    },
    {
      goal: 'Go home', plan: 'Go home, all of you', mood: 'home',
      objective: { type: 'reach', within: 5200, least: 26 },
      to: { x: -7300, y: 120, z: 6700, name: 'Morrow', ship: true }, at: { x: 500, y: 1900, z: 9000, toward: { x: -7300, z: 6700 } },
      start: { say: 'a25Empty' }, tips: [{ at: 12, say: 'w25Home' }],
    },
  ],
};
// The rivals who come, if he has beaten them: at most two, in this order, and what each says as he arrives.
const OLD = [['rival-oldseven', 'r25Seven'], ['rival-magpie', 'r25Magpie'], ['rival-wren', 'r25Wren'], ['rival-tollgate', 'r25Toll']];

export class Last {
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.m = m; this.S = m.last; this.goal = goal; this.tell = tell; this.level = this.S.guard[combat.level?.id] ? combat.level.id : 'normal';
    this.facts = { at: -1, done: 0, total: 0, complete: false, left: undefined, far: undefined, failed: undefined }; this.t = 0; this.phase = -1; this.sure = null;
    this.wings = []; this.old = []; this.leaving = new Set(); this.spared = was?.spared ?? 0; this.unkind = was?.unkind ?? 0; this.shame = was?.shame ?? 0; this.his = was?.his ?? ''; this.sent = 0; this.here = []; this.next = 0; this.turnT = this.S.first; this.scared = 0; this.wait = 0; this.boss = null; this.said = 0;
    this._to = new THREE.Vector3(); this.aside = (f, dt) => this._aside(f, dt);
  }
  // Ember Two and Three, and later the old ones: friends as any are, only nobody is lost here
  _friends(n, more) { const list = this.C.spawnFriends?.(n, { bearing: 150, distance: 380, hold: 4, quiet: true, ...more }) ?? []; for (const f of list) { f.hp = f.maxHp = 1100; f.tag = f.tagHit = null; } return list; }
  _wings() { if (this.wings.length) return; this.wings = this._friends(2); this.wings.forEach((f, i) => { f.name = ['Ember Two', 'Ember Three'][i]; f.num = i; }); }
  _old() {
    const beaten = this.tell.beaten?.() ?? [], come = OLD.filter(([id]) => beaten.some(r => r.id === id)).slice(0, 2);
    come.forEach(([id, line], i) => { const r = beaten.find(x => x.id === id), [f] = this._friends(1, { aircraft: r.aircraft, bearing: i ? 35 : -35, distance: 3200, height: 2600 }); if (!f) return; f.name = r.name; f.num = 2 + i; this.old.push(f); this.tell.say(line, 7, 4 + i * 6, 16); });
    if (this.old.length) this.tell.toast(this.old.length > 1 ? `${this.old[0].name} and ${this.old[1].name} are with you` : `${this.old[0].name} is with you`, 'good'); else this.tell.say('a25All', 6, 4, 12);
  }
  // Out of the way while the two of them settle it: round and round, five kilometres off
  _aside(f, dt) { const C = this.C, P = C.player.pos, a = this.t * 0.06 + (f.num ?? 0) * 1.57; f.dist = f.pos.distanceTo(P); f.state = 'transit'; f.low = 400; C._fly(f, this._to.set(P.x + Math.cos(a) * 4800, 3400 + (f.num ?? 0) * 150, P.z + Math.sin(a) * 4800), f.turn, 270, dt); C._wear(f); }

  // One more flight in from the sea.
  _send() {
    const C = this.C, P = C.player.pos, [kind, n] = this.S.sends[this.sent], a = (this.sent % 3 - 1) * 0.5, c = Math.cos(a), s = Math.sin(a), ux = WAY[0] * c - WAY[1] * s, uz = WAY[1] * c + WAY[0] * s;
    const list = sendAt(C, n, kind, P.x + ux * 7600, 2300 + (this.sent % 2) * 500, P.z + uz * 7600, -ux, -uz, 6, 380); this.here.push(...list); this.sent++; this.next = this.S.every;
  }
  // Evensong's words reach one more of them: whoever is not in the thick of it, the furthest off first. Each who goes makes it easier for the next.
  _turn() {
    const C = this.C, P = C.player.pos; let best = null, bd = -1;
    for (const e of this.here) { if (!e.alive || this.leaving.has(e) || e.mood || (C.target === e && C.lock > 0.3) || C.missiles.some(x => x.alive && x.mine && x.target === e)) continue;          // (nor one he has already fired at: that would be asking him to call a missile back)
      const d = e.pos.distanceToSquared(P) * (e.hp < e.maxHp ? 0.2 : 1); if (d > bd) { bd = d; best = e; } }
    if (!best) return false; this.leaving.add(best); goHome(best, WAY[0], WAY[1]); this.gone = (this.gone ?? 0) + 1; return true;
  }
  _boss() {
    const C = this.C, at = { bearing: 0, distance: 7600, height: Math.max(2600, C.player.pos.y + 300), hold: 7 }, hp = this.S.armour[this.level];
    const e = C.spawnAce?.({ ...at, name: 'The Commodore', tag: 'COMMODORE', aircraft: 'vt70', paint: '#23262d', trick: 'over', last: 'headon', skill: 4.2, armour: hp, voice: 'commodore' }) ?? C.spawn(1, { ...at, kind: 'ace' })[0] ?? null;
    if (e && !C.spawnAce) e.hp = e.maxHp = hp; if (e?.k && !e.k.own) { e.k = { ...e.k, placed: 0, fireCone: 45 * Math.PI / 180 }; } this.boss = e;
  }

  update(dt, run) {
    const C = this.C, f = this.facts, now = run.phase; this.t += dt; f.at = now;
    if (this.phase !== now) {
      this.phase = now; f.complete = false; f.done = f.total = 0; this.wait = 0;
      if (now >= 0) this._wings(); if (now >= 1) this.tell.noLeaks?.();          // (no bombers now: their count goes from the readout)
      if (now === 2) { this._old(); const n = this.S.guard[this.level], P = C.player.pos; this.guard = [...sendAt(C, 2, 'ace', P.x + WAY[0] * 8200, 2900, P.z + WAY[1] * 8200, -WAY[0], -WAY[1], 7, 500), ...sendAt(C, n - 2, 'ace', P.x - WAY[1] * 8800, 3200, P.z + WAY[0] * 8800, WAY[1], -WAY[0], 9, 500)]; }
      if (now === 3) { this._boss(); for (const w of [...this.wings, ...this.old]) if (w.alive) w.pilot = this.aside; }
      if (now === 4) for (const w of [...this.wings, ...this.old]) if (w.alive) { w.pilot = null; w.target = null; }
    }
    this.wait += dt;
    for (const w of this.wings) if (w.alive && w.target && this.leaving.has(w.target)) { w.target = null; w.pickT = 0.8; w.cooldown = Math.max(w.cooldown, 1.5); }          // (they heard it too)
    if (now === 1) {
      const S = this.S; let up = 0; for (const e of this.here) if (e.alive && !this.leaving.has(e)) up++;
      if (this.sent < S.sends.length && ((this.next -= dt) <= 0 || (up === 0 && this.wait > 2)) && up < S.most) this._send();
      if ((this.scared -= dt) <= 0 && (this.turnT -= dt) <= 0) this.turnT = this._turn() ? Math.max(2.4, 7.5 - (this.gone ?? 0) * 0.6) : 1.5;
      f.done = this.spared; f.total = 0; f.complete = this.sent >= S.sends.length && up === 0;
    } else if (now === 2) { let left = 0; for (const e of this.guard) if (e.alive) left++; f.total = this.guard.length; f.done = f.total - left; f.complete = this.wait > 3 && left === 0; }
    else if (now === 3) {
      const e = this.boss, k = e?.alive ? e.hp / e.maxHp : 0; f.total = 10; f.done = this.his ? 10 : Math.min(10, Math.floor((1 - k) * 10));
      if (e?.alive && k < 0.55 && this.said < 1) { this.said = 1; this.tell.say('c25Half', 6, 0.4, 7); }
      if (e?.alive && k < this.S.turns && this.said < 2) { this.said = 2; this.leaving.add(e); goHome(e, WAY[0], WAY[1]); e.hold = 99; for (const x of C.missiles) if (x.alive && x.mine && x.target === e) x.target = null; C._flares?.(e.pos, e.vel, 2);          // (what was already on its way to him goes wide: whether he gets home is for Ember One to say, not for a missile fired before)
      this.tell.say('v25Come', 9, 0.3, 9); this.tell.say('c25Go', 9, 5, 14); this.tell.say('a25His', 8, 9.5, 20); this.tell.toast('He is turning for home', 'info'); }
      f.complete = this.wait > 3 && !e?.alive;
      if (f.complete && !this.his) { this.his = 'down'; this.tell.say('a25Shot', 8, 1, 9); }
    }
  }
  // somebody who was leaving has got away
  driven(e) { if (!this.leaving.delete(e)) return; if (e === this.boss) { this.his = 'home'; this.tell.say('v25Gone', 9, 0.6, 9); } else this.spared++; }
  // or has not: whoever sees that stays
  // (one of ours who got him by mistake is another matter)
  kill(e, how) { if (!this.leaving.delete(e) || e === this.boss) return; if (how !== 'friend') { this.unkind++; this.shame += POINTS[e.kind] ?? 0; } if (this.phase === 1 && how !== 'friend') { this.scared = 18; this.tell.toast('They saw that: nobody is turning now', 'bad'); this.tell.say('a25Scared', 7, 0.4, 7); } }
  owns() { return false; }
  down() {}
  rows() { return [['Let go home', String(this.spared + (this.his === 'home' ? 1 : 0)), this.spared * MERCY + (this.his === 'home' ? HIS : 0)], ...shotLeaving(this)]; }
  mark(marks, pool, phase) {
    const was = marks.length, to = this.m.phases[phase]?.to; marks.length = 0; if (!to && phase > 0) return was > 0;
    const S = to && this.tell.ship()?.pos, k = pool[0], w = to ? to.name : this.goal.name, old = k.name; k.x = to ? S?.x ?? this.goal.x + to.x : this.goal.x; k.y = 60; k.z = to ? S?.z ?? this.goal.z + to.z : this.goal.z; k.name = w; marks[0] = k; return was !== 1 || old !== w;          // (what the bombers are after, and the way home)
  }
  keep() { return { spared: this.spared, unkind: this.unkind, shame: this.shame, his: this.his }; }
  release() { for (const f of [...this.wings, ...this.old]) f.pilot = null; this.wings = []; this.old = []; this.leaving.clear(); }
}
