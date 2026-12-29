// "The Quartermaster", the twenty-ninth: the field on the Saltglass, from the last of the light into the night. First its guns. Then everything he has
// counted he spends: his reserve, flight after flight off the salt, and he says each time how many are left; when it is half gone he stops their pay, and Evensong reads them the
// order, and one after another they turn for home. At the end he offers a bargain on the radio and leaves, in the one aircraft that must not be shot down: it carries the books.
// So his guards go, and not he; and when nobody is left to sign for him, three old aircraft come up beside him and show him the way to Fort Tamar.
// `Books` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { Sand, at, foe, pal, me, sites, clamp, turned } from './mission-sand.js';
import { Tamarisk } from './tamarisk.js';

const S = at('The Saltglass'), p2 = q => [q.x, q.z], RUN = [S(9000, 3700), S(13000, 3700)];          // the runway, drawn with tar on the salt
export const QUARTERMASTER = {
  id: 'the-quartermaster', name: 'The Quartermaster', place: 'The Saltglass', sky: 'dusk', kind: 'last battle', act: 3, area: 'desert',
  blurb: 'He has counted everything. Now he spends it.',
  medal: { name: 'The Quartermaster', text: 'Take the Saltglass, and the books with it.' },
  checkpoints: true,
  brief: ['a40Brief1', 'v40Brief2', 'a40Brief4'],
  expect: 'The guns of the field, then his whole reserve in small flights. Halfway they stop being paid: whoever turns for home, let him go. Last he leaves with the books on board. Shoot down his guards and not his aircraft: the gun goes where you point it.',
  suits: { by: 'missiles', text: 'One that carries many missiles does well. It is the longest fight of the act.' },
  lives: 5, par: 360, ranks: { S: 21200, A: 19800, B: 16500, easy: { S: 17300, A: 15800, B: 13000 }, hard: { S: 26000, A: 22800, B: 18000 } },
  whys: { books: 'The books burned with him', gone: 'The Quartermaster got away with the books' },
  hints: { books: 'Break off when his aircraft is behind the one you shoot at. Missiles go only where the lock is.', gone: 'The guards first, the ones nearest to him: with nobody left he turns by himself.', down: 'Whoever flies away is no danger. Look for the ones who come.' },
  goal: { island: 'The Saltglass', reach: 4500 },
  start: { at: { ...S(3600, 8200), y: 800, toward: S(10800, 3600) } },
  reserve: { easy: 12, normal: 14, hard: 17 }, books: { hp: { easy: 260, normal: 200, hard: 150 }, speed: 165, gone: 19000 },
  calls: { win: 'a40Win' },
  phases: [
    {
      goal: 'Break the field\'s guns', plan: 'Break the guns round his field', mood: null,
      objective: { type: 'job' },
      groups: [{ sites: [{ kind: 'gun', ...S(9500, 4150) }, { kind: 'gun', ...S(12500, 4150) }, { kind: 'gun', ...S(11000, 2950) }, { kind: 'missile', ...S(10200, 4600) }, { kind: 'missile', ...S(12900, 3300) }, { kind: 'radar', ...S(11000, 4500) }, { kind: 'fuel', ...S(9900, 3000) }, { kind: 'fuel', ...S(9990, 3000), beside: true }] }],
      friends: { n: 2, at: 6, bearing: 150, distance: 500, hold: 6, most: 2, toast: 'Ember Two and Three are with you', say: 'w40Two' },
      start: { toast: 'The field, and what guards it', say: 'a40Go' },
      tips: [{ at: 12, say: 'q40Welcome' }, { at: 26, say: 't40Shirts' }],
      done: { toast: 'The field has no guns', say: 'q40Spend' }, rest: 3,
    },
    {
      goal: 'His whole reserve', plan: 'Meet his whole reserve, and let go whoever turns for home', mood: 'boss', turn: ['night', 110],
      objective: { type: 'job' }, at: { ...S(7000, 6200), y: 1200, toward: S(11000, 3700) },
      tips: [{ at: 7, toast: 'He is counting them for you' }],
      done: { toast: 'His reserve is spent', say: 'v40Empty' }, rest: 3,
    },
    {
      goal: 'His guards, not him', plan: 'His guards, and not him: he carries the books', mood: 'boss',
      objective: { type: 'job' }, at: { ...S(8000, 6000), y: 1200, toward: S(12000, 3700) },
      start: { toast: 'He takes off, with the books', say: 'q40Offer' },
      tips: [{ at: 14.5, say: 'v40Books' }, { at: 11, toast: 'Spare the one marked BOOKS' }],
      done: { toast: 'Nobody is left to sign for him', say: 't40Good' }, rest: 0,
    },
    {
      goal: 'See him down', plan: false, mood: 'home',
      objective: { type: 'job' },
      tips: [{ at: 7.5, say: 'q40Form' }],
    },
  ],
  plan: m => ({ centre: [-600, -2200], span: 18000, aims: ['Guns', 'His reserve', 'The books|His guards'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, -3900], r: 2100, name: 'His field' }, look: { at: [0, -3800], d: 1.2, yaw: -25 } }, { t: 0.5, side: 'foe', sites: sites(m, ['gun', 'missile', 'radar']), name: 'Guns' }],
    [{ t: 0.05, ...foe('fighter', 3, 'His reserve', p2(RUN[0]), [-3500, -900], 1300), look: { at: [-1500, -2500], d: 1.7, yaw: 30 } }, { t: 0.2, ...foe('fighter', 3, '', p2(RUN[1]), [2800, 900], 1500) }],
    [{ t: 0.05, ...foe('transport', 1, 'The books', p2(RUN[0]), [5200, -5200], 700, {}), look: { at: [1500, -4200], d: 1.4, yaw: 50 } }, { t: 0.3, ...foe('ace', 2, 'His guards', [600, -4600], [4800, -5600], 1100) }, { t: 0.6, ...me([p2(S(3600, 8200)), [-2500, -1500], [2500, -4300]], 1200) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), HORN = p2(S(10600, 9400)), WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export class Books extends Sand {
  constructor(...a) { super(...a); this.all = this.pick(this.m.reserve); this.B = this.m.books; this.book = null; this.guards = []; this.friends = new Tamarisk(this, { hp: 1500 }); this.fly = (C, e, dt) => this._carry(e, dt); this.whole = 1; }
  begin(n) {
    if (n === 1) { this.sent = 0; this.fell = 0; this.next = 0.5; this.told = -1; this.unpaid = false; this.word = 5; this.gone0 = this.spared; }
    if (n === 2) this._leave();
    if (n === 3) { if (!this.book?.alive) this._leave(); const e = this.book; this.friends.call(e.pos.x - this.goal.x - e.fwd.x * 900, e.pos.z - this.goal.z - e.fwd.z * 900, 300, { x: e.pos.x - this.goal.x, z: e.pos.z - this.goal.z }); this.friends.list.forEach(f => { f.pilot = (x, dt) => this._beside(x, dt); f.off ??= new THREE.Vector3(); }); this.turnHim = true; }
  }
  // Two or three at a time off the runway, from whichever end is further from him
  _flight() {
    const C = this.C, n = Math.min(this.all - this.sent, this.sent % 5 === 2 ? 3 : 2), P = C.player.pos, a = this.here(RUN[0].x, RUN[0].z), b = this.here(RUN[1].x, RUN[1].z), end = this.far(a) > this.far(b) ? 0 : 1, r = RUN[end], q = RUN[1 - end], kind = (this.m.again ? this.sent < 3 : this.sent > this.all - 4) ? 'ace' : this.sent % 4 === 3 ? 'drone' : 'fighter';          // (flown again: his best first)
    const list = this.come(kind === 'ace' ? 1 : n, kind, r.x, r.z, 45, q, { hold: 8, gap: 36 }); if (!list.length) return false; this.sent += list.length; for (const e of list) { _v.copy(e.pos); _v.y = this.land(_v.x, _v.z) + 3; for (let i = 0; i < 4; i++) C._spawn?.('dust', _v, -e.fwd.x * 14 + (Math.random() - 0.5) * 9, 6, -e.fwd.z * 14, 3.5, 6, 34); } void P; return true;
  }
  _reserve(dt) {
    const f = this.facts, up = this.jets(this._j ??= []), left = this.all - this.sent, busy = this.level === 'easy' ? 3 : this.level === 'hard' ? 5 : 4;
    if (left > 0 && (this.next -= dt) <= 0) { if (up.length < busy && this._flight()) { this.next = 11; const n = this.all - this.sent; if (n !== this.told) { this.told = n; this.tell.toast(n ? `The Quartermaster: ${WORDS[n] ?? n} left` : 'The Quartermaster: that was the last', 'info'); } if (this.sent >= 5) this.once('q40Nine', 5, 0, 7); } else this.next = 1.5; }
    if (!this.unpaid && this.sent >= this.all * 0.5) { this.unpaid = true; this.once('q40Pay', 7, 0, 8); this.after3(7, () => this.once('v40Speak', 7, 0, 9)); }
    // she reads them the order: the one who is furthest from him, and has nobody's lock on him, thinks it over and goes
    if (this.unpaid && this.pt > 20 && (this.word -= dt) <= 0) { this.word = Math.max(4.5, 8 - 0.6 * (this.spared + this.leaving.size)); let to = null, bd = 1400; for (const e of up) if (e !== this.C.target && e.k.brain === 'dogfight' && e.dist > bd) { bd = e.dist; to = e; } if (to) { const P = this.C.player.pos; this.home(to, to.pos.x - P.x, to.pos.z - P.z); this.tell.toast('One turns for home: let him go', 'good'); this.once('e40Go', 6, 7, 16); } }
    f.total = this.all; f.done = clamp(this.sent - up.length, 0, this.all); f.complete = this.sent >= this.all && up.length === 0;
  }
  // The aircraft with the books: it takes off, goes round once while he talks, and then makes for the east
  _leave() {
    const p = RUN[0], q = RUN[1], e = this.C.spawn(1, { kind: 'heavy', bearing: 0, distance: 6000, hold: 999 })[0]; if (!e) return; const s = this.here(p.x, p.z), g = this.land(s.x, s.z); e.pos.set(s.x, g + 30, s.z); e.fwd.set(Math.sign(q.x - p.x), 0, 0); e.k = this._k ??= { ...e.k, name: 'The books', many: 'the books', tag: 'BOOKS', own: this.fly, shy: (C, x) => { if (C.target === x && C.now > (this.shyT ?? 0)) { this.shyT = C.now + 12; this.tell.toast('Not that one: it carries the books', 'bad'); } return 0; }, score: 0, flareAt: 0 }; e.score = 0; e.hp = e.maxHp = this.pick(this.B.hp) * (this.was?.whole ?? 1); e.h = Math.atan2(-e.fwd.x, -e.fwd.z); e.speed = 80; this.book = e; this.turnHim = false;
    if (this.phase === 2) { const list = [...this.come(2, 'ace', p.x + 800, p.z - 700, 500, q, { hold: 9, gap: 260 }), ...this.come(2, 'fighter', p.x - 900, p.z + 500, 400, q, { hold: 10 })]; this.guards = list; }
  }
  _carry(e, dt) {
    const C = this.C, P = C.player; e.dist = e.pos.distanceTo(P.pos); const O = this.here(0, -1500, 0, _w), home = this.turnHim, away = this.pt > 75 && this.phase === 2; let h;
    if (home) { const T = this.here(...p2(S(-11500, -9500)), 0, _w); h = Math.atan2(-(T.x - e.pos.x), -(T.z - e.pos.z)); } else if (away) h = Math.atan2(-1, 0.25); else { const a = Math.atan2(e.pos.z - O.z, e.pos.x - O.x) + 0.5; h = Math.atan2(-(O.x + Math.cos(a) * 3300 - e.pos.x), -(O.z + Math.sin(a) * 3300 - e.pos.z)); }
    const t = clamp(turned(h - e.h) * 0.8, -0.16, 0.16); e.h += t * dt; const v = e.speed = Math.min(this.B.speed, e.speed + 9 * dt), y = this.land(e.pos.x, e.pos.z) + (home ? 620 : 700), c = clamp((y - e.pos.y) * 0.3, -14, 16); e.fwd.set(-Math.sin(e.h), c / v, -Math.cos(e.h)).normalize(); e.vel.copy(e.fwd).multiplyScalar(v); e.pos.addScaledVector(e.vel, dt); e.bank += (-t * 2.4 - e.bank) * Math.min(1, dt * 2); C._pose?.(e); C._wear?.(e);
  }
  // Three old aircraft, one before him and one off each wing
  _beside(f, dt) {
    const C = this.C, e = this.book, i = f.num; f.dist = f.pos.distanceTo(C.player.pos); f.state = 'transit'; f.target = null; if (!e?.alive) { this.friends._fly(f, dt); return; }
    const s = [[0, 12, 110], [-62, 4, 18], [62, 4, 8]][i] ?? [0, 0, 0], c = Math.cos(e.h), q = Math.sin(e.h); _v.set(e.pos.x + c * s[0] - q * s[2], e.pos.y + s[1] + 2 * Math.sin(this.t + i * 2), e.pos.z - q * s[0] - c * s[2]).sub(f.pos); const l = _v.length(); f.vel.copy(e.vel).addScaledVector(_v, Math.min(1.1, 85 / Math.max(l, 1))); f.pos.addScaledVector(f.vel, dt); f.speed = f.vel.length(); f.fwd.lerp(e.fwd, 1 - Math.exp(-dt * 2)).normalize(); f.bank += (e.bank - f.bank) * Math.min(1, dt * 2); C._pose?.(f); C._wear?.(f);
  }
  step(dt, n) {
    const f = this.facts, e = this.book;
    if (n === 0) { const T = this.tell.targets?.() ?? []; f.total = 8; if (this.pt > 0.5) { f.done = 8 - T.length; f.complete = !T.length; } if (f.done >= 4) this.once('t40Late', 6, 0, 9); return; }
    if (n === 1) { this._reserve(dt); if (this.spared - this.gone0 >= 2) this.once('a40Quiet', 5, 0.5, 8); return; }
    if (!e?.alive) { f.failed = 'books'; return; } this.whole = Math.max(0, e.hp / e.maxHp); if (e.hp < e.maxHp * 0.55) this.once('q40Careful', 7, 0, 6);
    if (n === 2) { const up = this.up(this.guards); f.total = this.guards.length; f.done = f.total - up; f.complete = this.pt > 2 && up === 0; const O = this.here(0, 0, 0, _w), d = this.far(e.pos, O); if (this.pt > 40) f.far = undefined; if (this.pt > 75) { this.once('v40Going', 7, 0, 6); if (d > this.B.gone) f.failed = 'gone'; } if (f.done >= 2) this.once('q40Two', 5, 0.5, 7); }
    else {
      // (what he has set moving: a horn from the far end of the salt, and smoke that was not there: the next mission)
      if (this.pt > 7 && !this.horn) { this.horn = true; const p = this.here(...HORN, 0, _w); p.y = this.land(p.x, p.z) + 40; this.C.scars?.columns?.add?.(p, 1.3, 400, this.C.now - 45); this.tell.boom?.(p, 1.3, 'bossHorn'); } if (this.pt > 13.5 && !this.horned) { this.horned = true; this.tell.toast('A horn, far out on the salt', 'info'); this.tell.boom?.(this.here(...HORN, 60, _w), 1.5, 'bossHorn'); }
      if (this.pt > 11.5) this.once('t40Tea', 6, 0, 8); f.complete = this.pt > 19; }
  }
  has(f) { return this.friends.has(f); } shot() {}
  points(put, n) { if (n <= 0) { const p = this.here(0, -3800); put(p.x, 60, p.z, 'His field'); } else if (n >= 2 && this.book?.alive) put(this.book.pos.x, this.book.pos.y + 30, this.book.pos.z, 'The books'); }
  rows() { return [...this.mercy(), ...(this.phase >= 2 ? [['The books', `${Math.round(this.whole * 100)}% whole`, Math.round(this.whole * 1500)]] : [])]; }
  keep() { return { ...super.keep(), whole: this.whole }; }
  release() { super.release(); if (this.book?.alive) this.C.remove?.(this.book); this.friends.release(); }
}
