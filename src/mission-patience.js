// "Old Patience", the thirtieth and last over the desert, and the act's boss (docs/BOSSES.md): the Charter's land-ship, a town on sixteen tracks, crosses the Saltglass toward Fort
// Tamar at a walking pace. The Quartermaster set her moving before he left, and nobody aboard knows how to stop her. She is taken apart from outside inward (src/landship.js has her and
// all her numbers): the guns and the cranes that hang her armour up again; the plates before her two engine houses, and the engines; the furnace, whose doors open only while her main gun
// cools. The clock is her own: where the salt ends she has the town under that gun. Every engine lost makes her slower, so whoever hurts her buys time.
// `Patience` runs it. No page in it: it runs in Node.
import { Sand, at, foe, me, clamp } from './mission-sand.js';
import { Rides } from './rides.js';
import { Tamarisk } from './tamarisk.js';
import { OLD } from './landship.js';
import { behind } from './behind.js';
import { game } from './game.js';
import { wrap } from './mission-logic.js';

const S = at('The Saltglass'), p2 = q => [q.x, q.z], FROM = S(10600, 9400), TO = S(7600, 5400), START = S(4300, 12470), SEEN = 9;          // (SEEN: seconds until he knows what that hill is: src/boss.js, omen and raise)
export const OLDPATIENCE = {
  id: 'old-patience', name: 'Old Patience', place: 'The Saltglass', sky: 'dawn', kind: 'hunt', act: 3, area: 'desert', boss: 'old-patience',
  blurb: 'A town on tracks is walking to Fort Tamar, and nobody can stop it.',
  medal: { name: 'Old Patience', text: 'Stop the land-ship before she is over the salt.' },
  checkpoints: true,
  brief: ['a39Brief1', 't39Brief2', 'v39Brief3'],
  expect: 'She is a thousand metres long. First her guns and the two cranes, then the plates and the engine houses behind them, last the furnace. Her main gun gathers light for five seconds: be out of its line, or behind her. While it cools she is weak.',
  suits: { by: 'missiles', text: 'One that carries many missiles, or heavy ones: she takes a great deal of it.' },
  lives: 4, par: 330, ranks: { S: 13500, A: 12400, B: 9600, easy: { S: 11700, A: 10000, B: 7800 }, hard: { S: 17000, A: 14800, B: 11500 } },
  whys: { town: 'She is over the salt: the town is under her gun' },
  hints: { town: 'Strike while her main gun cools: everything does more then. And both plates of the same engine house, not one of each.', down: 'The line on the ground shows where the main gun will burn. Cross it early, or be behind her.' },
  goal: { island: 'The Saltglass', reach: 4000 },
  start: { at: { ...START, y: 300, toward: FROM } },          // (low, with the sun coming up a little to the right of her, 82 degrees at this hour: she stands black against the light, her whole side to him, going left)
  walk: { from: FROM, to: TO, speed: { easy: 5.8, normal: 6.4, hard: 7.2 } },
  calls: { win: 'a39Win' },
  phases: [
    {
      goal: 'Her guns and cranes', plan: 'Silence her guns, and break the cranes that hang up her armour', mood: 'boss', boss: true,
      objective: { type: 'job' },
      groups: [{ n: 2, at: 55, kind: 'fighter', bearing: 80, distance: 7000, height: 1800, hold: 9, toast: 'Two fighters, off her deck' }],
      start: { toast: 'That is not a hill', say: 'a39Go' },
      tips: [{ at: 21, say: 'e39Way' }],
      done: { toast: 'Her guns are silent', say: 'v39Cranes' }, rest: 0,
    },
    {
      goal: 'Her engine houses', plan: 'Tear off her plates, and stop both engines behind them', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...S(5400, 5600), y: 1100, toward: FROM },
      groups: [{ n: 3, at: 25, kind: 'drone', bearing: 0, distance: 6500, height: 1000, hold: 8, toast: 'Drones, off her deck' }, { n: 2, at: 80, kind: 'fighter', bearing: -80, distance: 7000, height: 1800, hold: 9 }],
      tips: [{ at: 5, toast: 'Both plates of one house, then in' }, { at: 12, say: 'q39Hour' }, { at: 25, say: 't39Kitchen' }],
      done: { toast: 'Both engines are out. She goes on', say: 'a39Open' }, rest: 0,
    },
    {
      goal: 'Her furnace', plan: 'Into the furnace, while its doors stand open', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...S(5800, 5900), y: 1100, toward: FROM },
      tips: [{ at: 1.5, toast: 'She gathers for one more blow' }, { at: 12, toast: 'Between the chimneys, from above' }, { at: 14, say: 'e39Stop' }],
      done: { toast: 'The salt is breaking under her' }, rest: 0,
    },
    {
      goal: 'Get clear of her', plan: false, mood: null,
      objective: { type: 'job' },
      start: { say: 't39Salt' },
    },
  ],
  plan: () => ({ centre: [-1700, -1400], span: 16500, aims: ['Old Patience', 'Plates and engines', 'The furnace'], lines: [
    [{ t: 0.25, ...foe('warship', 1, 'Old Patience', p2(FROM), p2(TO), 0), draws: 8, look: { at: p2(FROM), d: 0.9, yaw: -30, pitch: 24 } }, { t: 0.55, side: 'goal', ring: { at: p2(TO), r: 500, name: 'Where the salt ends' }, look: { at: p2(TO), d: 1.4, yaw: 10 } }],
    [{ t: 0.05, note: 'Guns and cranes', at: [p2(FROM)[0] + 250, p2(FROM)[1] - 250], h: 700, look: { at: p2(FROM), d: 0.8, yaw: 50 } }, { t: 0.4, note: 'Plates and engines', at: [p2(FROM)[0] - 250, p2(FROM)[1] + 300], h: 1100 }, { t: 0.7, note: 'The furnace', at: p2(FROM), h: 1600 }],
    [{ t: 0.1, ...me([p2(START), p2(S(8900, 8000)), p2(FROM)], 900), look: { at: p2(S(8200, 6000)), d: 1.4, yaw: 60 } }],
  ] }),
};

export class Patience extends Sand {
  constructor(...a) { super(...a); const was = this.was; this.L = null; this.to = { x: this.m.walk.to.x, z: this.m.walk.to.z }; this.parts = was?.parts ?? 0; this.pay = was?.pay ?? 0; this.dodged = was?.dodged ?? 0; this.short = was?.short; this.said = 0; this.stage = ''; this.shown = false; this.fight = was?.fight ?? 0; this.rides = new Rides(this); this.friends = new Tamarisk(this, { hp: 2400 }); this.beetles = []; this._send(); }
  // (she comes with the act's other pictures, src/act3-show.js: here since the briefing, or else as soon as it is)
  _send() {
    const Q = behind('act3'), C = this.C, W = this.m.walk, was = this.was; if (!Q) return; const L = this.L = Q.landship(C); L.take(); const from = was?.at ? this.here(was.at[0], was.at[1]) : this.here(W.from.x, W.from.z), to = this.here(W.to.x, W.to.z);
    L.send({ x: from.x, z: from.z, heading: Math.atan2(-(to.x - from.x), -(to.z - from.z)) * 180 / Math.PI, route: [{ x: to.x, z: to.z }], speed: this.pick(W.speed), gone: was?.gone ?? [], calm: !was }); this.spoken = L.mended; this.stood = L.slots.map((e, i) => this._up(i)); this.first = [0, 1, 2, 3, 6, 7]; if (!was) this._yard();
  }
  // What she leaves behind her and what runs beside her, for the eye to measure her by: the sheds of her own yard, which stand in her way, and her lorries
  _yard() {
    const L = this.L, h = L.heading, K = OLD.scale, F = [-Math.sin(h), -Math.cos(h)], R = [Math.cos(h), -Math.sin(h)], put = (s, x, k = 1) => this.life.shed(L.pos.x + F[0] * s + R[0] * x, L.pos.z + F[1] * s + R[1] * x, h, k);
    for (let i = 0; i < 4; i++) for (const x of [-78, -26, 26, 78]) put(190 * K + 80 + i * 92 + (x === 26 ? 12 : 0), x); put(620, 172); put(300, -196);
    const G = this.goal; this.beetles = this.rides.ours([[-120, 92], [-40, -96], [60, 88], [150, -90], [205, 40], [230, -34]].map(([a, b], i) => ({ x: L.pos.x - G.x + F[0] * a * K + R[0] * b * K, z: L.pos.z - G.z + F[1] * a * K + R[1] * b * K, h, kind: i % 3 === 1 ? 'guncar' : 'lorry', paint: 0, speed: L.speed })), 1e6); this.beetles.forEach((r, i) => { const [a, b] = [[-120, 92], [-40, -96], [60, 88], [150, -90], [205, 40], [230, -34]][i]; r.a = -a * K; r.b = b * K; r.dust = 0.8; r.drive = (q, dt) => this._beside(q, dt, i); });
  }
  _beside(r, dt, i) {
    const L = this.L, t = this.t; if (this.flee) { r.now += (24 - r.now) * Math.min(1, dt); r.speed = 24; const h = L.heading - Math.sign(r.b) * (1.1 + 0.2 * (i % 3)); r.h += Math.atan2(Math.sin(h - r.h), Math.cos(h - r.h)) * Math.min(1, dt * 1.2); r.x -= Math.sin(r.h) * r.now * dt; r.z -= Math.cos(r.h) * r.now * dt; if (this.t - this.flee > 60) r.out = true; return; }
    const a = r.a + 16 * Math.sin(t * 0.17 + i * 2), b = r.b + 9 * Math.sin(t * 0.23 + i), s = Math.sin(L.heading), c = Math.cos(L.heading), G = this.goal; r.now = r.speed = Math.max(8, L.speed); r.x = wrap(L.pos.x - G.x) - s * a + c * b; r.z = wrap(L.pos.z - G.z) - c * a - s * b; r.h = L.heading - 0.12 * Math.cos(t * 0.23 + i);
  }
  // Tamarisk: when he has been at it for a while, or stands before the engines, three old aircraft come and fly round and round her with every lamp on. While her guns look up at them he has
  // peace, and each time they let something fall
  _old(dt) {
    const L = this.L, T = this.friends; if (!T.list.length) { if (!L.up || this.fight < (this.L.step > 0 ? 80 : 115)) return; const a = L.heading + 2.2, p = [L.pos.x - this.goal.x - Math.sin(a) * 3600, L.pos.z - this.goal.z - Math.cos(a) * 3600]; T.call(p[0], p[1], 340, { x: L.pos.x - this.goal.x, z: L.pos.z - this.goal.z }); this.turnT = 0; this.tell.toast('Three old aircraft, from Fort Tamar', 'good'); this.once('t39Come', 7, 0.3, 9); return; }
    const x = wrap(L.pos.x - this.goal.x), z = wrap(L.pos.z - this.goal.z); if (!T.ring) T.round(x, z, 760, 400); T.ring.x = x; T.ring.z = z; const f = T.lead, near = f && L.up && this.far(f.pos, L.pos) < 1600; if (!near) { L.looks = false; return; }
    const was = L.looks; this.turnT += dt; const k = this.turnT % 22; L.looks = k < 12;
    if (L.looks && !was) { this.fell = false; if ((this.rounds = (this.rounds ?? 0) + 1) <= 3) this.tell.toast('Her guns look up at Tamarisk: go in', 'good'); }
    if (!L.looks) return; if ((this.gunT = (this.gunT ?? 0) - dt) <= 0) { this.gunT = 0.1; const S = L.slots, e = S[(this.gunN = ((this.gunN ?? 0) + (Math.random() < 0.15 ? 1 : 0)) % 4)]; this._g ??= f.pos.clone(); this._g.copy(e.pos); this._g.y += 14; this.shoot(this._g, f, 0.5 + Math.random() * 0.5, 44); }
    if (k > 6 && !this.fell) { this.fell = true; let to = null; const late = e => this.fight > 200 && e.fort.kind !== 'engine' && e.fort.kind !== 'core'; for (const e of L.slots) if (e.alive && e.fort.kind !== 'launcher' && e.fort.kind !== 'radar' && (e.hp > e.maxHp * 0.3 || late(e)) && (!to || e.hp / e.maxHp < to.hp / to.maxHp)) to = e; if (to) { const C = this.C; for (let i = 0; i < 3; i++) this.after3(0.2 * i, () => { this._g.copy(to.pos); this._g.x += (Math.random() - 0.5) * 34; this._g.z += (Math.random() - 0.5) * 34; C.explode?.(this._g, 1.5); }); C._hitEnemy?.(to, Math.min(late(to) ? 1e9 : to.hp - to.maxHp * 0.12, to.maxHp * this.pick({ easy: 0.6, normal: 0.5, hard: 0.35 })) / L.worn, 'missile', f);          // (what falls off her falls to him; only when it has taken long do they finish a gun or a plate themselves)
      this.once('t39Kettle', 5, 0.6, 7); } }
  }
  _left() { const p = this.L.pos; return Math.hypot(wrap(p.x - this.goal.x - this.to.x), wrap(p.z - this.goal.z - this.to.z)); }
  // does part i still stand? (an engine behind its plates and a furnace behind its doors do, though they cannot be hit)
  _up(i) { const L = this.L, e = L.slots[i], k = e.fort.kind; return e.alive || k === 'engine' && !L.lostE.has(i) || k === 'core' && L.up; }
  step(dt, n) {
    if (!this.L) { this._send(); if (!this.L) return; } const f = this.facts, L = this.L;
    // the horn, the radar that shows something too large; then the film of her, and her name
    if (!this.shown) {
      if (n > 0 || this.was) { this.shown = true; L.show(false); } else if (this.pt < SEEN) { if (!L.veiled) L.veil(true); game.boss?.omen?.(this.pt / SEEN); f.total = 6; f.done = 0; f.complete = false; f.left = this._left() / Math.max(1.5, L.speed); return; } else { this.shown = true; L.show(true); }
    }
    // the longer he is at it the more she feels what strikes her (nobody is told: it is only that nobody should be at her for ten minutes)
    if (L.up) { this.fight += dt; L.worn = 1 + clamp((this.fight - this.pick({ easy: 70, normal: 90, hard: 130 })) / 75, 0, 4); } this._old(dt);
    // her yard under her, and her lorries: they run as soon as something of her falls
    if (this._life?.sheds.length) { const s = Math.sin(L.heading), c = Math.cos(L.heading); for (const q of this._life.sheds) if (!q.fell && Math.abs((q.x - L.pos.x) * c - (q.z - L.pos.z) * s) < 45 * OLD.scale && -(q.x - L.pos.x) * s - (q.z - L.pos.z) * c < 190 * OLD.scale + 18) { this.life.crush(q); this.life.run(q, 5, L.pos, 40); this.tell.boom?.(q, 0.6); } }
    if (!this.flee && this.parts > 0) { this.flee = this.t; for (const r of this.beetles) this.life.run(r.e.pos, 1, L.pos); } this.rides.update(dt);
    // (as the film lets go of him she fills half his picture: for five seconds she cannot shoot him and he cannot fly into her)
    if (this.filmed && !game.boss?.filming) { this.filmed = false; const P = this.C.player; P.invuln = Math.max(P.invuln, 5); } else if (game.boss?.filming && L.up) this.filmed = true;
    // what he has shot away, as it goes
    for (let i = 0; i < L.slots.length; i++) { const up = L.busy && L.phase !== 'falling' && this._up(i); if (this.stood[i] && !up) { const k = L.slots[i].fort.kind; if (L.phase !== 'falling' || k === 'core') { this.parts++; this.pay += L.slots[i].k.score; if (k !== 'core') this._gone(k); } } this.stood[i] = up; }
    if (L.mended !== this.spoken) { this.spoken = L.mended; if (!this.once('t39Again', 6, 0.4, 6)) this.once('a39Cranes', 5, 0.4, 6); }
    if (L.phase === 'falling') this.short ??= this._left(); this._blow(); const left = this._left(), pace = Math.max(1.5, L.speed); if (n < 3 && L.up) { f.left = left / pace; if (left < 100) { f.failed = 'town'; return; } if (left < 1000) this.once('v39Near', 7, 0, 7); }
    if (n === 0) { let gone = 0; for (const i of this.first) if (!L.slots[i].alive) gone++; f.total = 6; f.done = gone; f.complete = this.pt > 0.5 && gone === 6; if (gone >= 1) this.once('v39Tea', 4, 2, 9); }
    else if (n === 1) { f.total = 2; f.done = L.lostE.size; f.complete = f.done === 2 || !L.up; }
    else if (n === 2) { f.total = 0; f.complete = L.phase === 'falling' || !L.busy; }
    else { f.left = undefined; f.complete = this.pt > 16 || !L.busy; }
  }
  // the great blow, in words: what comes, that it stands still, and that she is weak now
  _blow() {
    const L = this.L, b = L.blowing, s = !L.up ? '' : b ? (b.fixed ? 'fixed' : 'gather') : L.burnT > 0 ? 'fire' : L.gap > 0 ? 'gap' : ''; if (s === this.stage) return; const was = this.stage; this.stage = s;
    if (s === 'gather') { this.tell.toast('Her main gun: out of its line!', 'bad'); this.tell.beep?.(160, 0.9, 0.2, 'sawtooth'); if (!this.once('a39Gun', 8, 0, 4) && ++this.said % 2) this.tell.say('a39Gun2', 7, 0, 3, 40); }
    else if (s === 'fixed') this.tell.beep?.(210, 0.35, 0.2, 'sawtooth');
    else if (s === 'gap' && was === 'fire') { const hit = L._blow.hit; if (!hit) this.dodged++; this.tell.toast(hit ? 'It cools now: strike back' : 'It cools: strike now', 'good'); if (hit) this.once('a39Burn', 7, 0.4, 5); else this.once('v39Cool', 7, 0.3, 3); }
    else if (s === '' && was === 'gap' && L.up) this.tell.toast('Her guns are awake again', 'info');
  }
  _gone(kind) { if (kind === 'plate') this.once('w39Plate', 4, 0.3, 5); else if (kind === 'engine') { if (this.L.lostE.size === 1) this.once('v39Slow', 6, 0.8, 7); else this.once('q39Engines', 5, 6, 9); } else if (kind === 'radar') this.once('v39Bridge', 5, 0.6, 7); else if (kind === 'crane') this.once('t39Crane', 5, 0.5, 6); }
  glow(S, cam, now) { this.rides.glow(S, cam, now, 0.7); }
  points(put, n) {
    const L = this.L; if (!L?.busy || !this.shown) return; const near = L.pos.distanceTo(this.C.player.pos) < 3800; if (!near) put(L.pos.x, L.pos.y + 270, L.pos.z, 'Old Patience');
    if (n < 3 && this._left() < 2200) { const q = this.here(this.to.x, this.to.z); put(q.x, this.land(q.x, q.z) + 20, q.z, 'The edge of the salt'); }
  }
  // (what counts most is how soon she stands: every metre she did not walk; and three great blows let past, no more, or waiting for them would pay)
  rows() { return [['Parts shot away', String(this.parts), this.pay], ...(this.dodged ? [['Out of the great gun\'s line', String(this.dodged), Math.min(this.dodged, 3) * 200]] : []), ...(this.short ? [['Stopped short of the town', `${(this.short / 1000).toFixed(1)} km`, Math.round(this.short * 0.08) * 10]] : [])]; }
  has(f) { return this.friends.has(f); } shot() {}
  keep() { const L = this.L; if (!L) return this.was; return { ...super.keep(), at: [L.pos.x - this.goal.x, L.pos.z - this.goal.z], gone: L.lost, parts: this.parts, pay: this.pay, dodged: this.dodged, short: this.short, fight: this.fight }; }
  tellTest() { const L = this.L; return L ? `| core ${Math.round(L.slots[14].hp)} doors ${L.doors.toFixed(1)} gap ${L.gap.toFixed(0)} blowT ${L.blowT.toFixed(0)} off ${Math.round(L.dist)}` : ''; }
  release() { super.release(); this.rides.release(); this.friends.release(); if (this.L) { this.L.looks = false; this.L.off(); } }
}
