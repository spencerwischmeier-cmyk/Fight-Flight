// "Evensong", the last mission of the second act: everything the Commodore has left comes for Candle Bay before it is light. The bombers are
// stopped; then Evensong, from Sundial's own desk, asks the pilots she has talked to every night for years to go home, and one after another they do,
// the sooner the fewer of the leaving are shot at. Then the sky is empty, and the stars behind the northern lights go out in a row: the Commodore comes himself, in the Long Night
// (src/mission-longnight.js), with the last of his guard; friends come too, among them whoever of the rivals he has beaten. Her gun decks, her engines, her heart; and
// Evensong, who tries to talk him down to the last, reads him the heading that takes what is left of her clear of the town. `Last` is what runs it; no page in it.
import * as THREE from 'three';
import { POINTS } from './mission-logic.js';
import { goHome, sendAt, MERCY, shotLeaving } from './mission-hunters.js';
import { LongNight } from './mission-longnight.js';

const WAY = [-0.727, 0.686];          // the way they come from, and go back to
export const EVENSONG = {
  id: 'evensong', name: 'Evensong', place: 'Off Candle Bay', area: 'north', sky: 'night', kind: 'last battle', act: 2,
  // its own hour: the great red northern lights, once in ten years, and the moon low and large over the sea they come in from
  light: { night: { lights: 1.35, red: 1, el: 8.5, az: 227, E0: 1.7, disc: 9, discSize: [0.0235, 0.0252], tint: [1.75, 1.92, 2.5], stars: 1.0, veilK: 0.12 } }, hour: 'Red northern lights',
  medal: { id: 'clear-evensong', name: 'Evensong', text: 'Bring down the Long Night over Candle Bay.' },
  blurb: 'Everything the Commodore has left is coming for Candle Bay before it is light.',
  checkpoints: true,
  brief: ['a25North', 'v25Brief2', 'a25Brief3'],
  expect: 'Stop the bombers. Then Evensong, who was their controller, talks to the pilots, and some turn for home: leave those alone, and more will follow. Shoot at one who is leaving, and nobody turns for a while. What the Commodore has kept for himself, nobody knows.',
  suits: { by: 'armour', text: 'Tough and well armed does well here: it is a long night, and it ends with their best.' },
  lives: 7, leaks: 3, ranks: { S: 13500, A: 11300, B: 8000, easy: { S: 12500, A: 10300, B: 7500 }, hard: { S: 17000, A: 13700, B: 8500 } },
  goal: { island: 'Hoarfell', reach: 2600, town: { x: 58269, z: 12799, name: 'Candle Bay' } },
  ship: { x: 1500, z: 9500, toward: { x: -4000, z: 9500 }, speed: 3 }, home: 'carrier',
  start: { at: { x: -3200, y: 2300, z: 3000, toward: { x: -16000, z: 15100 } } },
  last: { sends: [['fighter', 3], ['drone', 3], ['fighter', 2], ['ace', 1], ['fighter', 3], ['fighter', 2]], every: 9, most: 8, first: 10, omen: 24, guard: { easy: 1, normal: 2, hard: 3 } },
  // the Long Night: where she comes from and how high, where she turns (metres from the town, over open sea), how low she comes, how much of the usual armour each kind of part has
  boss: { id: 'longnight', name: 'The Long Night', line: 'The Commodore is aboard', music: 'boss' },
  night: { name: 'The Long Night', x: -8600, z: 7600, high: 4300, y: 2700, deep: 1500, dive: 34, speed: 62, seen: 1e9, soft: { turret: 0.55, launcher: 0.5, radar: 0.6, engine: 0.45, core: 0.5 }, route: [{ x: -5600, z: 4900 }, { x: -4300, z: 7600 }, { x: -6800, z: 9600 }, { x: -8800, z: 6900 }] },
  calls: { leak: 'mLeak', win: 'a25Deck' },
  phases: [
    {
      goal: 'Stop the bombers', plan: 'Stop four bombers before they reach Candle Bay', mood: 'last',
      objective: { type: 'protect' },
      groups: [{ n: 2, kind: 'heavy', loose: true, guns: 0.8, run: 15500, side: -10, height: 2700 }, { n: 2, kind: 'fighter', run: 14500, side: -6, height: 3000, hold: 12 }, { n: 2, at: 8, kind: 'heavy', loose: true, guns: 0.8, run: 15500, side: 22, height: 2700, toast: 'Two more bombers, further left' }],
      start: { toast: 'Four bombers, in from the sea', say: 'a25Go' },
      tips: [{ at: 8, say: 'w25Two' }],
      done: { toast: 'The bombers are dealt with' }, rest: 2,
    },
    {
      goal: 'Give them time to turn', plan: 'Hold on while they are talked home: let them go', mood: 'last',
      objective: { type: 'job' },
      start: { toast: 'Their fighters are here', say: 'v25Speak' },
      tips: [{ at: 13, toast: 'Some turn for home: let them go', say: 'a25Look' }, { at: 30, say: 'v25Thanks' }],
      done: { toast: 'The rest have gone home', say: 'v25Last' }, rest: 0,
    },
    {
      goal: 'Wait for the Commodore', plan: 'Then whatever the Commodore has left', mood: 'north',
      objective: { type: 'job' },
      tips: [{ at: 7, say: 'w25Stars' }, { at: 13, say: 'a25What' }, { at: 18.5, say: 'v25Night' }],
      rest: 0,
    },
    {
      goal: 'Take out her gun decks', plan: false, mood: 'boss', boss: true,
      objective: { type: 'parts', kinds: ['turret', 'launcher', 'radar'], count: 4 },
      start: { say: 'c25In', wait: 1.5 },
      tips: [{ at: 5, toast: 'The guns under her keel first' }, { at: 23, say: 'a25Decks' }, { at: 34, toast: 'Tap a part of her to pick it', pad: 'Triangle picks the next part' }],
      done: { toast: 'Her gun decks are burning: re-armed', say: 'c25Half' }, rest: 0,
    },
    {
      goal: 'Take out her engines', plan: false, mood: 'boss', boss: true,
      objective: { type: 'parts', kinds: ['engine'], count: 3 },
      fort: { drones: 2 },
      groups: [{ n: 2, at: 30, kind: 'fighter', bearing: 150, distance: 7000, height: 2600, hold: 7, toast: 'Two who would not go home' }],
      start: { say: 'a25Engines', wait: 9.5 },
      tips: [{ at: 24, toast: 'Come at the engines from behind' }],
      done: { toast: 'She cannot hold her height: re-armed', say: 'v25Come' }, rest: 0,
    },
    {
      goal: 'Bring her down', plan: false, mood: 'boss', boss: true,
      objective: { type: 'core' },
      fort: { open: true, sink: true, drones: 0 },
      start: { say: 'c25No', wait: 6 },
      tips: [{ at: 15, say: 'a25Heart' }],
      rest: 0,
    },
    {
      goal: 'Get clear of her', plan: false, mood: 'boss',
      objective: { type: 'clear' }, turn: ['dawn', 40],
      start: { say: 'a25Fall' }, tips: [{ at: 4.5, say: 'c25Go' }, { at: 9.5, say: 'v25Heading' }],
      done: { toast: 'The Long Night is down' }, rest: 3,
    },
    {
      goal: 'Back to the Morrow', plan: 'Then back to the Morrow, all of you', mood: 'home',
      objective: { type: 'reach', within: 6000, least: 33 },
      to: { x: 1500, y: 120, z: 9500, name: 'Morrow', ship: true }, at: { x: -5000, y: 1900, z: 3500, toward: { x: 1500, z: 9500 } },
      start: { say: 'v25Sea' }, tips: [{ at: 8, say: 'a25Papers' }, { at: 17, say: 'a25Empty' }, { at: 25.5, say: 'w25Home' }],
    },
  ],
};
// The rivals who come, if he has beaten them: at most two, in this order, and what each says as he arrives.
const OLD = [['rival-oldseven', 'r25Seven'], ['rival-magpie', 'r25Magpie'], ['rival-wren', 'r25Wren'], ['rival-tollgate', 'r25Toll']];

export class Last {
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.m = m; this.S = m.last; this.goal = goal; this.tell = tell; this.level = this.S.guard[combat.level?.id] ? combat.level.id : 'normal';
    this.facts = { at: -1, done: 0, total: 0, complete: false, left: undefined, far: undefined, failed: undefined }; this.t = 0; this.phase = -1; this.sure = null;
    this.wings = []; this.old = []; this.leaving = new Set(); this.spared = was?.spared ?? 0; this.unkind = was?.unkind ?? 0; this.shame = was?.shame ?? 0; this.night = null; this.sent = 0; this.here = []; this.next = 0; this.turnT = this.S.first; this.scared = 0; this.wait = 0; this.said = 0; this.guard = [];
    this._to = new THREE.Vector3(); this._at = new THREE.Vector3();
    // (taken up again in the middle of the fight with her: she is where she was, and he is five kilometres off her)
    if (was?.night && !was.night.down) {
      const k = was.night, s = Math.sin(k.heading + 0.7), c = Math.cos(k.heading + 0.7); this._night(k); this._old();
      tell.setOff(goal.x + k.x + s * 5000, Math.max(k.y + 350, 900), goal.z + k.z + c * 5000, -s, -c);
    }
  }
  // She comes; or she is put back as she was. missions.js counts her parts as it counts the Nightwharf's (`tell.hunt`).
  _night(was = null) { this.night = new LongNight(this.C, this.m.night, this.goal, this.tell.hunted ?? {}, was); this.tell.hunt?.(this.night); }
  // Ember Two and Three, and later the old ones: friends as any are, only nobody is lost here
  _friends(n, more) { const list = this.C.spawnFriends?.(n, { bearing: 150, distance: 380, hold: 4, quiet: true, ...more }) ?? []; for (const f of list) { f.hp = f.maxHp = 1100; f.tag = f.tagHit = null; } return list; }
  _wings() { if (this.wings.length) return; this.wings = this._friends(2); this.wings.forEach((f, i) => { f.name = ['Ember Two', 'Ember Three'][i]; f.num = i; }); }
  _old() {
    const beaten = this.tell.beaten?.() ?? [], come = OLD.filter(([id]) => beaten.some(r => r.id === id)).slice(0, 2);
    come.forEach(([id, line], i) => { const r = beaten.find(x => x.id === id), [f] = this._friends(1, { aircraft: r.aircraft, bearing: i ? 35 : -35, distance: 3200, height: 2600 }); if (!f) return; f.name = r.name; f.num = 2 + i; this.old.push(f); this.tell.say(line, 7, 9.5 + i * 6.5, 24); });
    if (this.old.length) this.tell.toast(this.old.length > 1 ? `${this.old[0].name} and ${this.old[1].name} are with you` : `${this.old[0].name} is with you`, 'good'); else this.tell.say('a25All', 6, 10, 20);
  }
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
  // The world changes before she is seen: whoever of theirs is still up goes, the lamps of a ship too large come and go behind the lights, something hums. (What the stage of a boss does with it: src/boss.js, `omen`.)
  _omen(dt) {
    const C = this.C, T = this.S.omen, k = Math.min(1, this.wait / T), B = this.tell.boss?.(); B?.omen?.(k); if (C.player.dead) return;
    for (const e of C.enemies) if (e.alive && !e.ship && !this.leaving.has(e)) { this.leaving.add(e); goHome(e, WAY[0], WAY[1]); }
    if ((this.hum = (this.hum ?? 5) - dt) <= 0) { this.hum = 4.6 - 2.4 * k; this.tell.beep(41 + 6 * k, 1.5, 0.10 + 0.12 * k, 'sawtooth'); }
    if (this.wait >= T && !this.night) {
      this._night(); const F = this.night.F; this._at.copy(F.pos); B?.raise?.({ ...this.m.boss, at: this._at, film: true }); if (!B?.raise) this.tell.toast('The Long Night', 'bad'); this.tell.boom?.(this._at, 1, 'bossHorn');
      const n = this.S.guard[this.level], x = F.pos.x, z = F.pos.z; this.guard = sendAt(C, n, 'ace', x - WAY[1] * 300, F.pos.y - 200, z + WAY[0] * 300, -WAY[0], -WAY[1], 14, 420); this._old();
    }
  }

  update(dt, run) {
    const C = this.C, f = this.facts, now = run.phase; this.t += dt; f.at = now;
    if (this.phase !== now) {
      this.phase = now; f.complete = false; f.done = f.total = 0; this.wait = 0;
      if (now >= 0) this._wings(); if (now >= 1) this.tell.noLeaks?.();          // (no bombers now: their count goes from the readout)
      if (now === 4 || now === 5) this.tell.boss?.()?.step?.(now - 3);
      if (now === 6) { this.tell.boss?.()?.fall?.(); for (const e of C.enemies) if (e.alive && !e.ship && e.mood !== 'home') goHome(e, WAY[0], WAY[1]); }
    }
    this.wait += dt;
    for (const w of this.wings) if (w.alive && w.target && this.leaving.has(w.target)) { w.target = null; w.pickT = 0.8; w.cooldown = Math.max(w.cooldown, 1.5); }          // (they heard it too)
    if (now === 1) {
      const S = this.S; let up = 0; for (const e of this.here) if (e.alive && !this.leaving.has(e)) up++;
      if (this.sent < S.sends.length && ((this.next -= dt) <= 0 || (up === 0 && this.wait > 2)) && up < S.most) this._send();
      if ((this.scared -= dt) <= 0 && (this.turnT -= dt) <= 0) this.turnT = this._turn() ? Math.max(2.4, 7.5 - (this.gone ?? 0) * 0.6) : 1.5;
      f.done = this.spared; f.total = 0; f.complete = this.sent >= S.sends.length && up === 0;
    } else if (now === 2) { this._omen(dt); f.complete = !!this.night; }
    else if (now > 2 && now < 6) this._wear(dt, this.m.phases[now].objective);
  }
  // A step of her that takes him long is not all his own work: Ember Two and Three go in as well, and what is left of it is worn thinner and thinner until one more hit from him is enough. (Whoever is quick never sees it)
  _wear(dt, o) {
    const from = this.level === 'hard' ? 110 : 75, F = this.night?.F; if (this.wait < from || !F?.slots) return; const kinds = o.kinds ?? ['core']; let any = false;
    for (const e of F.slots) if (e.alive && kinds.includes(e.fort.kind) && e.hp > e.maxHp * 0.14) { e.hp = Math.max(e.maxHp * 0.14, e.hp - e.maxHp * 0.011 * dt); any = true; }
    if (any && this.wore !== this.phase) { this.wore = this.phase; this.tell.toast('Ember Two and Three are on her too', 'good'); if (!this.helpSaid) { this.helpSaid = true; this.tell.say('w25Help', 5, 0.5, 9); } }
  }
  // somebody who was leaving has got away
  driven(e) { if (!this.leaving.delete(e)) return; this.spared++; }
  // or has not: whoever sees that stays
  // (one of ours who got him by mistake is another matter)
  kill(e, how) { if (!this.leaving.delete(e)) return; if (how !== 'friend') { this.unkind++; this.shame += POINTS[e.kind] ?? 0; } if (this.phase === 1 && how !== 'friend') { this.scared = 18; this.tell.toast('They saw that: nobody is turning now', 'bad'); this.tell.say('a25Scared', 7, 0.4, 7); } }
  owns() { return false; }
  down() {}
  rows() { return [['Let go home', String(this.spared), this.spared * MERCY], ...shotLeaving(this)]; }
  mark(marks, pool, phase) {
    const was = marks.length, to = this.m.phases[phase]?.to, N = this.night, far = N && N.state === 'up' && N.facts.dist > 2600; marks.length = 0; if (!to && phase > 0 && !far) return was > 0;          // (close to, her own marks say where she is)
    if (!to && far) { const k = pool[0], old = k.name; k.x = N.at.x; k.y = N.at.y; k.z = N.at.z; k.name = N.at.name; marks[0] = k; return was !== 1 || old !== k.name; }
    const S = to && this.tell.ship()?.pos, k = pool[0], w = to ? to.name : this.goal.name, old = k.name; k.x = to ? S?.x ?? this.goal.x + to.x : this.goal.x; k.y = 60; k.z = to ? S?.z ?? this.goal.z + to.z : this.goal.z; k.name = w; marks[0] = k; return was !== 1 || old !== w;          // (what the bombers are after, and the way home)
  }
  keep() { return { spared: this.spared, unkind: this.unkind, shame: this.shame, night: this.night?.keep() ?? null }; }
  release() { for (const f of [...this.wings, ...this.old]) f.pilot = null; this.wings = []; this.old = []; this.leaving.clear(); this.tell.boss?.()?.clear?.(); }
}
