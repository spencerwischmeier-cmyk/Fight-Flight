// "Junk Mail", the seventy-third: a bright, windy October afternoon, and he drops paper. Evensong wrote it: one page, where the money went. Four towns and an air base; the wind takes it, so he has to let go far enough up the wind that it comes down on the roofs and not in the pond.
// A ring on the ground shows where it would land if he let go now: over the town it turns green. Then a cloud of white sheets opens in front of him, drifts, spreads and settles, and people run out into the fields with their arms up. Their fighters come for the cans; and halfway through
// the wind turns right around. The last can goes over the wall of Parade Field, and when their own mechanics have read it, most of what stands there doesn't start.
// `JunkMail` runs it. No page in it: it runs in Node. The paper, the people: src/mail-show.js (job.mail, job.crowds); the ring lies in the ground: src/areas/charter-signs.js. The missile button lets go of a can (combat.drops), unless an enemy is locked.
import * as THREE from 'three';
import { Charterlands, at, me, foe, clamp, WIND } from './mission-charterlands.js';
import { PARADE } from './areas/charter-plan.js';

const HERE = 'Upper Debt', O = at(HERE), B = (x, z, y) => ({ ...O(x, z), y }), M = p => { const q = O(p[0], p[1]); return [q.x, q.z]; };
const APRON = [PARADE.x - Math.sin(PARADE.a) * 165, PARADE.z + Math.cos(PARADE.a) * 165];
// where the mail goes: metres of the map, r: how far from the middle it still counts, wide: how far the paper spreads
export const TOWNS = [{ name: 'Little Debt', x: -6800, z: 3200, r: 330, wide: 170 }, { name: 'Upper Debt', x: -3200, z: 6600, r: 350, wide: 180 }, { name: 'Lower Debt', x: -600, z: 9800, r: 370, wide: 185 }, { name: 'Tuppence', x: 4200, z: 10800, r: 330, wide: 200, halves: [[3760, 10710], [4640, 10890]] }, { name: 'Parade Field', x: APRON[0], z: APRON[1], r: 430, wide: 210, base: true }];
export const FALL = 25, BLOW = 2.6, OPENS = 0.8, AHEAD = 2.7;          // metres a second the paper comes down; how much of the wind it takes with it (times WIND); seconds until the can opens; how many seconds before him that is (it's thrown ahead, so that he sees it open and flies through it)
const SIX = [5, 6, 7, 8, 9, 10], WHICH = [0, 1, -1, 2, 3, 4, -2], AWAKE = 'third', EAST = [9.5, 3.2], TURNED = [-8.2, -6.4];
const LEG = (n, x, z, y) => ({ ...B(x, z, y), toward: O(TOWNS[n].x, TOWNS[n].z) });
export const JUNKMAIL = {
  id: 'junk-mail', name: 'Junk Mail', place: 'The Columns', sky: 'breezy', hour: 'A windy afternoon', kind: 'low run', act: 8, area: 'charter',
  blurb: 'One page, four towns, one air base, and a lot of wind.',
  medal: { name: 'Junk Mail', text: 'Get the paper to four towns and their own air base.' },
  checkpoints: true, bar: false,
  brief: ['a83Brief1', 'v83Brief2', 'a83Brief3'],
  expect: 'The ring on the ground shows where your paper comes down. Fly so that it slides over the town. When it turns green, press the missile button. Lower means less wind. You\'ve got a few cans to spare.',
  suits: { by: 'turn', text: 'Anything. The wind does half the work.' },
  lives: 4, par: 280, ranks: { S: 9000, A: 7600, B: 5400, easy: { S: 7600, A: 6300, B: 4500 }, hard: { S: 11400, A: 9400, B: 6800 } },
  hints: { down: 'Take care of the fighters first. Then the mail.', fail: 'Wait for the ring to turn green. Then let go.' },
  goal: { island: HERE, reach: 14000 },
  start: { at: LEG(0, -14300, 6300, 460) },
  words: { Town: 'MAIL HERE', Next: 'NEXT TOWN', Paper: 'LANDS HERE' }, calls: { win: 'a83Win' },
  phases: [
    { goal: 'Mail for Little Debt', plan: 'Drop the paper up the wind', objective: { type: 'job' }, start: { toast: 'Ring on the town, then press Missile' }, rest: 0.1, mood: 'low' },
    { goal: 'Mail for Upper Debt', plan: false, objective: { type: 'job' }, at: LEG(1, -6100, 4000, 420), start: { say: 'b83Upper' }, rest: 0.1, mood: 'low' },
    { goal: 'Clear the fighters first', plan: 'Their fighters go for the cans', objective: { type: 'job' }, at: LEG(2, -3000, 7100, 700), start: { say: 'x83Jets', toast: 'Fighters: they want the cans' }, rest: 0.3, mood: 'fight' },
    { goal: 'Mail for Lower Debt', plan: 'Halfway through, the wind turns', objective: { type: 'job' }, at: LEG(2, -2700, 7200, 420), start: { say: 'a83Gust', toast: 'The wind\'s turning around' }, rest: 0.1, mood: 'low' },
    { goal: 'Mail for Tuppence', plan: false, objective: { type: 'job' }, at: LEG(3, 600, 10100, 420), start: { say: 'b83Tuppence' }, rest: 0.1, mood: 'low' },
    { goal: 'Mail for their mechanics', plan: 'The last one goes to their air base', objective: { type: 'job' }, at: LEG(4, 4600, 9600, 420), start: { say: 'a83Parade', toast: 'Last one: Parade Field' }, rest: 0.1, mood: 'fight' },
    { goal: 'Listen to that', plan: false, objective: { type: 'job' }, at: LEG(4, 4600, 9600, 700), rest: 1.5, mood: 'low' },
  ],
  plan: () => ({ centre: M([-1600, 7000]), span: 16500, aims: ['1.0', '2.2', '2.0', '2.1'], lines: [
    [{ t: 0, ...me([M([-9400, 4700]), M([-6800, 3200]), M([-3200, 6600])], 420), look: { at: M([-6200, 4900]), d: 1.12, yaw: -20, pitch: 32 } }],
    [...TOWNS.slice(0, 4).map((t, i) => ({ t: 0.05 + 0.16 * i, side: 'goal', ring: { at: M([t.x, t.z]), r: t.r + 120, name: t.name }, ...(i ? {} : { look: { at: M([-1500, 7600]), d: 0.9, yaw: 14, pitch: 36 } }) })), { t: 0.6, ...me([M([-6800, 3200]), M([-3200, 6600]), M([-600, 9800]), M([4200, 10800])], 420) }],
    [{ t: 0.05, ...me([M([-3200, 6600]), M([-600, 9800])], 420) }, { t: 0.3, side: 'foe', ring: { at: M(APRON), r: 620, name: 'Parade Field' } }, { t: 0.45, ...foe('fighter', 2, 'After the cans', M([3800, 6400]), M([-1800, 8200]), 1300), look: { at: M([600, 8200]), d: 0.85, yaw: 22, pitch: 32 } }, { t: 0.75, ...me([M([4200, 10800]), M(APRON)], 200) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = {};
export class JunkMail extends Charterlands {
  constructor(...a) {
    super(...a); const w = this.was ?? {}, all = this.pick({ easy: 14, normal: 11, hard: 9 }); this.cans = w.cans ?? all; this.good = w.good ?? []; this.wasted = w.wasted ?? 0; this.mail = []; this.crowds = []; this.jets2 = []; this.land1 = { x: 0, z: 0, d: 1e9, T: 0, ok: false, on: false }; this.wait = 0; this.done9 = null; this.best = 1e9; this.fence.noFinders = true;
    this.C.drops = () => this._press(); WIND.set(...(w.turned ? TURNED : EAST), 0); this.turned = !!w.turned;
    if (globalThis.document?.body && !globalThis.process?.versions?.node) import('./mail-show.js').then(m => { if (!this.gone) this.show = m.hang?.(this); }).catch(e => console.warn('The paper did not come:', e));
  }
  // (Tuppence is too big for one can: first this side of the square, then the other)
  town(n = this.phase) { const i = WHICH[n], t = i >= 0 ? TOWNS[i] : null; if (t?.halves) { const h = t.halves[this.half ?? 0], q = this.halfT ??= { ...t }; q.x = h[0]; q.z = h[1]; q.of = t; return q; } return t; }
  begin(n) {
    this.done9 = null; this.best = 1e9; this.wait = 0; this.told = false; this.half = 0; if (n !== 4) this.halfT = null;
    if (n === 0) { this.wing = this.C.spawnFriends?.(1, { bearing: 60, distance: 170, hold: 14, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } this.after3(3, () => this.once('a83Ring', 8, 0, 6)); this.after3(10, () => this.once('w83Upwind', 5, 0, 5)); this.after3(17, () => this.once('b83Hello', 7, 0, 6)); }
    if (n === 2) { const k = this.pick({ easy: 2, normal: 3, hard: 4 }), p = O(1700, 8900); this.jets2 = this.come(k, 'fighter', p.x, p.z, 900, null, { hold: 5, gap: 140, tough: this.pick({ easy: 0.5, normal: 0.65, hard: 0.9 }) }); this.after3(6, () => this.once('w83Cans', 5, 0, 6)); }
    if (n >= 3 && !this.turned) { this.turned = true; WIND.set(...TURNED, 4); } if (n === 3) { this.after3(6.5, () => this.once('b83Hat', 6, 0, 6)); this.after3(14, () => this.once('b83Lower', 6, 0, 6)); }
    this._row(n < 6 ? [] : [0, 1]); if (n === 5) { this.fence.add?.(AWAKE); this.after3(7, () => this.once('a83Flak', 8, 0, 7)); this.after3(13, () => this.once('w83Nuts', 7, 0, 7)); this.after3(9, () => { const p = O(6400, 6300), k = this.pick({ easy: 1, normal: 2, hard: 2 }); this.jets2.push(...this.come(k, 'fighter', p.x, p.z, 260, null, { hold: 4, gap: 160, tough: this.pick({ easy: 0.45, normal: 0.55, hard: 0.85 }) })); this._row([0, 1]); this.tell.toast('Two of them got off the ground', 'warn'); }); }
    if (n === 6) { for (const e of this.jets2) if (e.alive && !this.leaving.has(e)) this.home(e, 1, 0.3); this.fence.quiet?.(AWAKE); this.after3(0.6, () => this.once('e83Pay', 8, 0, 6)); this.after3(5.5, () => { this.once('a83Start', 8, 0, 7); this._apron(); }); this.after3(11.5, () => this.once('v83Mechanics', 6, 0, 5)); this.after3(15.5, () => this.once('b83Bye', 7, 0, 6)); }
  }
  // where it would come down if he let go now
  _aim(m) {
    const P = this.C.player, L = this.land1, f = P.fwd, l = Math.hypot(f.x, f.z) || 1, go = Math.min(P.speed, 420) * AHEAD, x0 = m.x + f.x / l * go, z0 = m.z + f.z / l * go, p = this.world(x0, z0, 0, _v), g = this.land(p.x, p.z), T = clamp((P.pos.y - g) / FALL, 3, 34);
    L.x0 = x0; L.z0 = z0; L.y0 = P.pos.y; L.T = T; L.wx = WIND.x * BLOW; L.wz = WIND.z * BLOW; L.x = x0 + L.wx * T; L.z = z0 + L.wz * T; return L;
  }
  _more() { return this.pick({ easy: 130, normal: 60, hard: 10 }); }
  _press() {
    const t = this.town(), C = this.C; if (!t || this.done9 || C.player.dead || !this.land1.on) return false; if (C.locked && C.target?.alive && !C.target.site) return false; if (this.wait > 0 || this.cans <= 0) return true;
    this.cans--; this.wait = 1.6; const P9 = C.player, L = this.land1, ok = L.ok, q = clamp(1 - L.d / (t.r + this._more()), 0, 1), p = this.world(L.x0, L.z0, 0, _w), g = this.world(L.x, L.z, 0, _v), c = { x: p.x, y: Math.max(L.y0 + clamp(P9.vel.y, -120, 60) * 1.6 + 8, this.land(p.x, p.z) + 30), z: p.z, t: -OPENS, T: L.T, wx: L.wx, wz: L.wz, gy: this.land(g.x, g.z), wide: t.wide, ok, town: t.of ?? t, n: this.phase, told: false }; this.mail.push(c); if (this.mail.length > 6) this.mail.shift(); this.tell.beep?.(ok ? 880 : 330, 0.1, 0.2);
    if (ok) { this.good.push(Math.round(q * 100)); const more = t.halves && this.half < t.halves.length - 1; c.half = more; if (more) { this.half++; this.told = false; L.ok = false; this.tell.toast('Now the other side of the square', 'good'); } else { this.done9 = { t: 0, q }; this.tell.toast(q > 0.72 ? 'Right on the roofs' : 'On its way', 'good'); } if (this.phase === 0) this.once('v83First', 8, 1.4, 6); }
    else { this.wasted++; this.tell.toast(this.cans > 0 ? `Missed. ${this.cans} ${this.cans === 1 ? 'can' : 'cans'} left` : 'Missed. That was the last can', 'bad'); this.once(this.phase === 0 ? 'b83Pond' : 'a83Again', 7, 1.5, 6); if (this.wasted === 2) this.once('a83Again', 6, 2, 6); }
    return true;
  }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, m = this.map(P.pos, _q), t = this.town(n), L = this.land1, S = this.thing('charter'); this.wait -= dt; if (globalThis.process?.versions?.node) WIND.update(dt);      // (on the page charter-air.js moves it)
    for (const c of this.mail) { const was = c.t; c.t += dt; if (was < 0 && c.t >= 0) this.tell.boom?.(_v.set(c.x, c.y, c.z), 0.9, 'paperBurst'); if (!c.told && c.t > Math.max(1.5, c.T * 0.80 - 1.2)) { c.told = true; if (c.ok) this._read(c); } } this.mail = this.mail.filter(c => c.t < c.T + 45);
    for (const c of this.crowds) c.t += dt; const H = this.tell.scenery?.()?.heard; if (H) { let k = 0; for (const c of this.mail) if (c.t > 0 && c.t < c.T) k = Math.max(k, 1 - Math.hypot(c.x + c.wx * c.t - P.pos.x, c.z + c.wz * c.t - P.pos.z) / 900); H.paper = clamp(k, 0, 1); }
    L.on = !!t && !this.done9 && !P.dead; if (!L.on) { S?.ring?.(0, 0, 0, 0); this.ringOn = false; }
    if (t) {
      if (t.halves) { f.total = 2; f.done = this.done9 ? 2 : this.half; } const d0 = Math.hypot(t.x - m.x, t.z - m.z); f.left = undefined; f.far = Math.max(0, d0 - t.r);
      if (L.on) {
        this._aim(m); L.d = Math.hypot(L.x - t.x, L.z - t.z); const was = L.ok; L.ok = L.d < t.r + this._more(); S?.ring?.(L.x, L.z, t.wide + 40, L.ok ? 1.6 : 1); this.ringOn = true;
        if (L.ok && !was) { this.tell.beep?.(990, 0.07, 0.22); if (!this.told) { this.told = true; this.tell.toast('Green: let it go now', 'good'); } this.best = 1e9; }
        // (on Easy it goes by itself at the best moment; elsewhere whoever has the ring right over the middle and does nothing is told once more)
        if (L.ok) { this.best = Math.min(this.best, L.d); if (this.level === 'easy' && L.d < t.r * 0.75 && L.d > this.best + 6) this._press(); }
        if (this.cans <= 0 && !this.mail.some(c => c.ok && c.n === n) && this.wait < -3 && !f.failed) f.failed = 'Out of mail';
      }
      if (this.done9) { const D = this.done9; D.t += dt; f.complete = D.t > Math.min(20, L.T * 0.8 + (n === 0 ? 6.5 : 4.5)); f.far = undefined; }
      if (n === 5 && this.fence.dist < 3300) void 0; return;
    }
    if (n === 2) { let up = 0; for (const e of this.jets2) if (e.alive && !this.leaving.has(e)) up++; f.total = this.jets2.length; f.done = f.total - up; if (up && this.pt > this.pick({ easy: 45, normal: 70, hard: 95 })) { for (const e of this.jets2) if (e.alive && !this.leaving.has(e)) this.home(e, 1, 0.2); this.tell.toast('They\'ve had enough', 'good'); } f.complete = up === 0 && this.pt > 4; if (f.complete) this.once('a83Clear', 7, 0.2, 5); return; }
    f.left = Math.max(0, 20 - this.pt); f.complete = this.pt > 20;
  }
  // the six that stand on Parade Field for him (WORKS: scenery.parade has fourteen places; SIX of them): those that got away are gone from their places. null: all as it was
  _row(gone) { const R = this.thing('parade'); if (R?.show) for (let i = 0; i < (R.row?.length ?? 14); i++) R.show(i, !gone || SIX.includes(i) && !gone.includes(SIX.indexOf(i))); }
  // one short look at what has come down: sheets on the roofs, people with their arms up. Not while anybody is after him; any button ends it (src/boss.js, glimpse)
  _look(t, s) { const G = this.tell.boss?.(); if (!G?.glimpse || this.C.player.dead || G.film) return; for (const e of this.C.enemies) if (e.alive && !e.site && !e.friend && !this.leaving.has(e) && this.far(e.pos) < 5000) return; const c = this.world(t.x, t.z, 0, _v).clone(), y = this.land(c.x, c.z), a = Math.atan2(WIND.z, WIND.x) + 2.5, d = 250 + t.r * 0.25, eye = new THREE.Vector3(c.x + Math.cos(a) * d, y + 88, c.z + Math.sin(a) * d); eye.y = Math.max(eye.y, this.land(eye.x, eye.z) + 60); G.glimpse({ s, eye, at: new THREE.Vector3(c.x, y + 22, c.z), fov: 56 }); }
  // the payoff: their own row of six. Two places are empty, four aircraft stand there under the paper, and the mechanics read
  _apron() {
    const G = this.tell.boss?.(), R = this.thing('parade')?.row; if (!G?.glimpse || !R?.length || this.C.player.dead || G.film) return; const one = R[SIX[4]], mid = this.world(one.x, one.z, 0, new THREE.Vector3()), y = this.land(mid.x, mid.z), c = Math.cos(PARADE.a), n = Math.sin(PARADE.a), spot = (u, v, h) => new THREE.Vector3(mid.x + c * u - n * v, y + h, mid.z + n * u + c * v);
    this.crowds.push({ x: mid.x, z: mid.z, y, r: 52, t: 4.2, base: true }); if (this.crowds.length > 3) this.crowds.shift(); G.glimpse({ s: 3.8, eye: spot(104, -50, 15), at: spot(-40, 10, 2), fov: 44 });
  }
  // it's come down where people live: out they run
  _read(c) {
    const t = c.town, p = this.world(t.x, t.z, 0, _v); const i = TOWNS.indexOf(t); this.crowds.push({ x: p.x, z: p.z, y: this.land(p.x, p.z), r: t.r, t: 0, base: !!t.base }); if (this.crowds.length > 3) this.crowds.shift();
    if (t.base) { this.after3(1.2, () => this._look(t, 2.6)); return; } if (!c.half) this.after3(1.6, () => this._look(t, i === 0 ? 3.4 : 2.6)); this.tell.boom?.(p, 1, 'villageCheer'); if (i === 0) this.once('b83Read', 8, 0.3, 7); if (i === 1) this.once('v83Bells', 7, 0.3, 7); if (i === 3) this.once('v83Quiet', 6, 0.3, 6);
  }
  points(put, n) {
    const t = this.town(Math.max(0, n)); if (!t || n < 0) return; if (this.done9) { const k = this.town(n + 1) ?? (n === 1 ? TOWNS[2] : null); if (k) { const p = this.world(k.x, k.z, 0, _v); put(p.x, this.land(p.x, p.z) + 30, p.z, 'Next'); } return; } const p = this.world(t.x, t.z, 0, _v); put(p.x, this.land(p.x, p.z) + 30, p.z, 'Town'); if (this.ringOn && this.land1.d < 2600 && !this.land1.ok) { const L = this.land1, q = this.world(L.x, L.z, 0, _v); put(q.x, this.land(q.x, q.z) + 4, q.z, 'Paper'); }
  }
  rows() { const k = this.good.length, s = this.good.reduce((a, b) => a + b, 0), best = this.good.filter(q => q > 72).length; return [['Delivered', `${k} of 6`, k * 400], ...(k ? [['On target', `${Math.round(s / k)}%`, Math.round(s * 3.4)]] : []), ...(best ? [['Right on the roofs', String(best), best * 150]] : []), ...(this.wasted ? [['In the pond', String(this.wasted), this.wasted * -150]] : k === 6 ? [['Nothing wasted', 'Yes', 600]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), cans: Math.max(this.cans, this.pick({ easy: 7, normal: 5, hard: 3 })), good: [...this.good], wasted: this.wasted, turned: this.turned }; }
  tellTest() { const L = this.land1, m = this.map(this.C.player.pos, {}); return `at ${Math.round(m.x)} ${Math.round(m.z)}, ring ${Math.round(L.x)} ${Math.round(L.z)} off ${Math.round(L.d)}, cans ${this.cans}, good ${this.good.join(' ')}, wind ${WIND.x.toFixed(1)} ${WIND.z.toFixed(1)}`; }
  release() { this.gone = true; this._row(null); if (this.C.drops) this.C.drops = null; this.thing('charter')?.ring?.(0, 0, 0, 0); const H = this.tell.scenery?.()?.heard; if (H) H.paper = 0; WIND.at(this.m.sky); this.show?.gone?.(); this.show = null; super.release(); }
}
