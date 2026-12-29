// "The Teeth", the thirty-fourth: Lacquer, four aces, among fifty-eight teeth of stone at noon. They know every hole, and wait behind a rock with a cold engine: no mark, no box, nothing on the radar, until he has
// gone by; then one of them comes out behind him, shoots, and is gone again among the stones. What gives them away: birds that start from a rock, a thread of smoke as an engine is lit, and their own mistakes.
// It is a hunt from both sides. Over the tops of the stones they see him (src/unseen.js); down between them they lose him, and then one of them has to come out and look for him, slowly, and with his back to him.
// The last two do it together: one flies badly, in the open, on purpose. And at the end their leader has had enough of rocks.   `Teeth` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { Reed, at, me, foe, p2, clamp, turned } from './mission-delta.js';
import { Unseen } from './unseen.js';
import { TEETH as STONES } from './areas/delta-shape.js';

const G = at('The Teeth'), LOW = [9200, -3200];
// the stones worth hiding behind: tall ones, not at the very edge: { x, z (metres from the goal), r, high }
const DENS = STONES.filter(t => t[3] > 130 && Math.hypot(t[0] - LOW[0], t[1] - LOW[1]) < 2850).map(t => ({ ...G(t[0], t[1]), r: t[2], high: t[3] }));
export const TEETH = {
  id: 'the-teeth', name: 'The Teeth', place: 'The Teeth', sky: 'overcast', kind: 'dogfight', act: 4, area: 'delta',
  blurb: 'Four aces behind fifty-eight stones, with their engines cold.',
  medal: { name: 'The Teeth', text: 'Beat Lacquer among their own stones.' },
  checkpoints: true,
  brief: ['a44Brief1', 'v44Brief2', 'a44Brief3'],
  expect: 'Over the stones they see you, and one comes out behind you. Down between the stones they lose you, and one comes out to look: he is yours. Watch the birds.',
  suits: { by: 'turn', text: 'One that turns well, and brakes: the gaps are three hundred metres wide.' },
  lives: 4, par: 260, ranks: { S: 10400, A: 9000, B: 7000, easy: { S: 8500, A: 7500, B: 5800 }, hard: { S: 13000, A: 11500, B: 8600 } },
  hints: { down: 'Go down between the stones and stay there for ten seconds. Then it is they who have to look for you.' },
  bar: 'Seen', barOnly: true,
  goal: { island: 'The Teeth', reach: 3600 },
  start: { at: { ...G(5200, -7000), y: 620, toward: G(9000, -3300) } },
  lacquer: { tough: { easy: 2, normal: 2.1, hard: 2.2 }, lead: { easy: 2.3, normal: 1.9, hard: 1.7 }, hot: { easy: 17, normal: 22, hard: 27 }, calm: { easy: 13, normal: 10, hard: 8 }, patience: { easy: 5, normal: 6, hard: 8 }, search: 24 },
  calls: { win: 'a44Win' },
  phases: [
    {
      goal: 'Two of the four', plan: 'Find the first two, or be found', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Four of them, behind the stones', say: 'a44Go' },
      tips: [{ at: 11, say: 'a44Low' }],
      done: { toast: 'Two of the four are down', say: 'v44Two' }, rest: 6,
    },
    {
      goal: 'The third', plan: 'The other two hunt together', mood: null,
      objective: { type: 'job' }, at: { ...G(5900, -5200), y: 520, toward: G(9200, -3200) },
      start: { toast: 'One of them flies in the open', say: 'l44Bait' },
      tips: [{ at: 9, say: 'v44Bait' }],
      done: { toast: 'One left' }, rest: 2,
    },
    {
      goal: 'Lacquer Lead', plan: 'And then their leader', mood: 'boss',
      objective: { type: 'job' }, at: { ...G(6600, -4600), y: 700, toward: G(9200, -3200) },
      start: { toast: 'Their leader comes out by himself', say: 'l44Lead' },
      tips: [{ at: 5, say: 'v44Lead' }],
    },
  ],
  plan: () => ({ centre: [0, 0], span: 11500, aims: ['The first two', 'The other two', 'The Teeth'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 3300, name: 'The Teeth' }, look: { at: [0, 0], d: 1.4, yaw: -20, pitch: 30 } }],
    [{ t: 0.05, ...foe('ace', 2, 'Lacquer', [1900, 900], [500, 200], 160), look: { at: [900, 300], d: 0.9, yaw: 40, pitch: 24 } }, { t: 0.5, ...foe('ace', 2, 'Lacquer', [-1200, 1800], [-300, 700], 160) }],
    [{ t: 0.1, ...me([p2(G(5200, -7000)), [-1500, -1500], [300, 200], [1600, 1400]], 240), look: { at: [-300, -300], d: 1.2, yaw: 70, pitch: 28 } }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), NAMES = ['Lacquer Two', 'Lacquer Three', 'Lacquer Four', 'Lacquer Lead'];
export class Teeth extends Reed {
  constructor(...a) {
    super(...a); this.L = this.m.lacquer; this.aces = []; this.down1 = this.was?.down1 ?? 0; this.surprised = this.was?.surprised ?? 0; this.calm = 9; this.blind = 0; this.flocks = []; this.fly = (C, e, dt) => this._own(e, dt);
    this.eyes = new Unseen(this, { words: ['Between the stones', 'Over the stones'], heads: 135, room: 15, warn: 160, reach: 4200, quick: 2.6, slow: 7, rest: 5 }); this.near6 = this._six();
  }
  // six stones, one in each direction, that birds circle over: some of them say something, and some are only birds
  _six() { const out = []; for (let i = 0; i < 6; i++) { let b = null, bd = 1e9; for (const d of DENS) { const a = Math.abs(turned(Math.atan2(d.z, d.x) - (i * Math.PI / 3 - Math.PI))) + Math.abs(Math.hypot(d.x, d.z) - 1500) / 4000; if (a < bd && !out.includes(d)) { bd = a; b = d; } } if (b) out.push(b); } return out; }
  begin(n) {
    if (!this.laid) { this.laid = true; this.thing('birds')?.over?.(this.near6.map(d => ({ x: d.x + this.mid[0], z: d.z + this.mid[1], y: this._top(d) + 45, r: d.r + 60 }))); }
    const last = n === 2 ? this.aces.find(A => !A.dead) : null; for (const A of this.aces) if (A !== last) this._away(A); this.aces.length = 0; const make = i => { const e = this.come(1, 'ace', 600 - i * 500, 300 + i * 260, 160, { x: 0, z: 0 }, { hold: 6, tough: this.pick(this.L.tough) * (i === 3 ? this.pick(this.L.lead) : 1) })[0]; if (!e) return; const k = { ...e.k, name: NAMES[i], tag: 'LACQUER', placed: i === 3 ? 0.3 : 0, fireCone: e.k.fireCone * 1.5 }, A = { e, i, k, own: { ...k, own: this.fly, evade: false, jink: 0, flareAt: 0, shy: () => 1.5 }, state: 'cold', den: null, t: 0, hp: e.hp, whole: e.hp, woke: e.hp, dead: false, eye: null }; this.aces.push(A); return A; };
    if (n === 0) { make(0); make(1); for (const A of this.aces) this._hide(A, true); } else if (n === 1) { this.bait = make(2); this.hidden = make(3); for (const A of this.aces) this._hide(A, true); this._bait(); }
    else { const A = last ?? make(3); if (last) this.aces.push(last); if (A) { if (A.gone) { this._hide(A, false); this._at(A, 0, 0, 420); } else if (!last) this._at(A, -900, 700, 460); A.e.k = A.k; A.state = 'open'; A.e.hp = A.e.maxHp; A.e.cooldown = 5; A.t = 0; this.eyes.drop(A.eye); } this.eyes.off = true; }          // (whoever is left of the two)
    this.calm = n ? 6 : 9; this.k0 = this.down1;
  }
  _top(d) { const p = this.here(d.x, d.z, 0, _w); return this.land(p.x, p.z); }
  _at(A, x, z, up) { const p = this.here(x, z, 0, _v), e = A.e, P = this.C.player.pos; e.pos.set(p.x, this.land(p.x, p.z) + up, p.z); const dx = P.x - p.x, dz = P.z - p.z, l = Math.hypot(dx, dz) || 1; e.fwd.set(dx / l, 0, dz / l); e.speed = 200; e.vel.copy(e.fwd).multiplyScalar(200); }
  // One that is behind his stone with a cold engine is not in the fight at all: no box, no lock, nothing on the radar
  _hide(A, on) { const e = A.e, C = this.C; if (on) { A.hp = e.hp; e.alive = false; e.on = false; e.spLock = 0; e.held = A; C._trailsOff?.(e); if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } if (!A.eye) A.eye = this.eyes.add({ x: 0, z: 0, h: 60, low: 520, name: 'Lacquer', say: 'Lacquer sees you' }); } else { e.alive = true; e.hp = A.hp; e.held = null; e.state = 'attack'; e.mv = ''; e.jink = 0; e.mood = null; } A.gone = on; }
  _away(A) { this.eyes.drop(A.eye); if (A.gone) { A.e.alive = false; A.e.held = null; } else if (!A.dead && A.e.alive) this.C.remove?.(A.e); }
  // Which stone he waits behind: one with the player's way going by it, not too near, and nobody else's
  _den(A, front = 0.2) {
    const P = this.C.player, q = this.here(0, 0, 0, _w), px = P.pos.x - q.x, pz = P.pos.z - q.z; let b = null, bs = -1e9; for (const d of DENS) { if (this.aces.some(o => o !== A && o.den === d)) continue; const dx = d.x - px, dz = d.z - pz, l = Math.hypot(dx, dz), on = (dx * P.fwd.x + dz * P.fwd.z) / (l || 1), s = (l < 900 ? -3 : 0) - Math.abs(l - 1700) / 900 + (on > front ? 1 : 0) + (this.near6.includes(d) ? 0.9 : 0) + Math.random() * 0.8; if (s > bs) { bs = s; b = d; } }
    A.den = b; A.state = 'cold'; A.t = 0; if (!b) return; const p = this.here(b.x, b.z, 0, _v); A.eye.x = b.x; A.eye.z = b.z; A.eye.y = this.land(p.x, p.z) + 25; A.eye.on = true;
    const i = this.near6.indexOf(b); if (i >= 0) { this.thing('birds')?.start?.(i); this.flocks.push({ x: b.x, z: b.z, y: A.eye.y + 20, t: 9 }); if ((this.toldBirds = (this.toldBirds ?? 0) + 1) < 3) this.tell.toast('Birds start from one of the stones', 'info'); this.once('v44Birds', 6, 0.4, 9); }
  }
  // Out from behind it, when he has gone by: on his tail and with a shot ready, or, if nobody knows where he is, slowly, along the tops, to look
  _out(A, how, quiet = false) {
    const d = A.den, P = this.C.player; if (!d) return; const q = this.here(d.x, d.z, 0, _w), dx = P.pos.x - q.x, dz = P.pos.z - q.z, l = Math.hypot(dx, dz) || 1, r = d.r + 95; this._hide(A, false); const e = A.e; e.pos.set(q.x - dz / l * r, 0, q.z + dx / l * r); const g = this.land(e.pos.x, e.pos.z); e.pos.y = Math.max(g + 70, Math.min(P.pos.y, g + d.high)); for (let i = 0; i < 6; i++) { _v.copy(e.pos); _v.y += i * 4; this.C._spawn?.('smoke', _v, 0, 7, 0, 3.2, 3, 13); }
    A.t = 0; A.state = how; A.eye.on = false; if (this.pt > 110 && !A.tired) { A.tired = true; e.hp *= 0.6; } A.woke = A.whole = e.hp;          // (whoever has been hunted for two minutes is easier to finish: nobody shall fly ten minutes here)
    if (how === 'hot') { e.k = A.k; e.fwd.set(dx / l, 0.05, dz / l).normalize(); e.speed = 235; e.vel.copy(e.fwd).multiplyScalar(235); e.cooldown = this.pick({ easy: 3.4, normal: 1.6, hard: 0.8 }); if (!quiet) this.tell.toast('Behind you: Lacquer', 'bad'); this.once('l44Guest', 6, 0, 7); }
    else { e.k = A.own; A.h = Math.atan2(dz, -dx); const u = P.pos.x + P.fwd.x * 700 - e.pos.x, w = P.pos.z + P.fwd.z * 700 - e.pos.z, m = Math.hypot(u, w) || 1; e.fwd.set(u / m, 0, w / m); e.speed = 130; A.to = null; this.tell.toast('They lost you: one comes to look', 'good'); this.once('v44Search', 7, 0.2, 9); }
  }
  // His own flying: looking about slowly over the tops; showing himself, badly; or slipping away among the stones
  _own(e, dt) {
    const A = this.aces.find(x => x.e === e), C = this.C, P = C.player; if (!A) return; e.dist = e.pos.distanceTo(P.pos); e.state = 'transit';
    if (A.state === 'slip') { const d = A.den, p = this.here(d.x, d.z, 0, _v); p.y = this.land(p.x + d.r + 90, p.z) + 90; C._fly(e, p, e.turn * 1.35, 320, dt); }
    else { const slow = A.state === 'bait' ? 215 : 150, c = A.state === 'bait' ? this.path : null; if (!A.to || Math.hypot(A.to.x - e.pos.x, A.to.z - e.pos.z) < 380) { if (c) { this.leg = ((this.leg ?? 0) + 1) % c.length; A.to = this.here(c[this.leg][0], c[this.leg][1]).clone(); } else { const a = Math.random() * 6.28, q = this.here(0, 0, 0, _w); A.to = new THREE.Vector3(q.x + Math.cos(a) * 1900, 0, q.z + Math.sin(a) * 1900); } } _v.copy(A.to); _v.y = Math.max(this.land(e.pos.x, e.pos.z), this.land(e.pos.x + e.fwd.x * 500, e.pos.z + e.fwd.z * 500)) + (c ? 210 : 150); C._fly(e, _v, e.turn * 0.6, slow, dt); if (c) e.bank += 0.35 * Math.sin(this.t * 2.3) * dt * 6; }
    C._wear(e);
    // (a lock, a hit or somebody close behind him: he wakes up)
    if (A.state !== 'slip' && (e.hp < e.maxHp * 0.999 && A.woke !== e.hp || C.missiles.some(m => m.alive && m.target === e))) { A.woke = e.hp; if (A.state === 'search') this.surprised++; if (A.state === 'search') this.once('l44Seen', 6, 0.3, 5); A.state = 'hot'; A.t = 4; e.k = A.k; e.cooldown = 5; }
  }
  // The bait goes round past the stone behind which the other one sits
  _bait() { const b = this.bait, h = this.hidden; if (!b || !h) return; this._den(h, -1); const d = h.den ?? DENS[0]; const l = Math.hypot(d.x, d.z) || 1, ux = -d.z / l, uz = d.x / l; this.path = [[d.x + ux * 1500, d.z + uz * 1500], [d.x * (1 + 260 / l), d.z * (1 + 260 / l)], [d.x - ux * 1500, d.z - uz * 1500], [d.x * 0.2, d.z * 0.2]]; this.leg = 0; this._hide(b, false); b.state = 'bait'; b.e.k = b.own; this.eyes.drop(b.eye); b.eye = null; this._at(b, this.path[0][0], this.path[0][1], 260); b.to = null; h.trap = true; }
  step(dt, n, run) {
    const f = this.facts, C = this.C, P = C.player; for (let i = this.flocks.length - 1; i >= 0; i--) if ((this.flocks[i].t -= dt) <= 0) this.flocks.splice(i, 1);
    const by = this.eyes.update(dt); let up = 0, cold = 0; for (const A of this.aces) if (!A.dead) { if (A.gone) cold++; else up++; }
    this.blind = this.eyes.under && !P.dead && up === 0 ? this.blind + dt : 0; if ((this.calm -= dt) < 0) this.calm = 0;
    for (const A of this.aces) {
      if (A.dead) continue; A.t += dt; const e = A.e; if (!A.gone && !e.alive) { A.dead = true; this.eyes.drop(A.eye); this.down1++; this._fell(A); continue; } if (P.dead) continue;
      if (A.gone) {
        if (A.fled && A.den) this._smokes(A, dt);
        if (!A.den || (A.state === 'cold' && A.t > 26 && !A.trap)) this._den(A); const d = A.den; if (!d) continue; const q = this.here(d.x, d.z, 0, _w), l = Math.hypot(P.pos.x - q.x, P.pos.z - q.z), going = ((P.pos.x - q.x) * P.fwd.x + (P.pos.z - q.z) * P.fwd.z) / (l || 1);
        if (A.trap) { if (l < 1500 && going > 0.1 || A.t > 45) { A.trap = false; this._out(A, 'hot'); } else if (l < 620) { A.trap = false; this._found(A); } continue; }          // (he waits for whoever follows the bait past his stone)
        if (l < d.r + 210 && up < 2) { this._found(A); up++; continue; }          // (somebody came round the stone: there he is)
        if (by && (up < 1 && this.calm <= 0 || up === 1 && this.pairs(A))) { this._out(A, 'hot'); up++; } else if (up < 1 && this.calm <= 0 && l < 2600 && going > 0.25 && this.eyes.m > 0.45) { this._out(A, 'hot'); up++; } else if (this.blind > this.pick(this.L.patience) && up < 1) { this.blind = 0; this._out(A, 'search'); up++; }
      } else if (A.state === 'hot') { const over = e.pos.y - this.eyes.edge(e.pos); A.high = over > 420 ? (A.high ?? 0) + dt : 0; const hurt = !A.fled && e.hp < e.maxHp * 0.62 && e.hp < A.whole; if ((A.t > this.pick(this.L.hot) * (1 + 0.6 * (A.slips ?? 0)) || A.high > 2.5 || hurt) && n < 2 && (hurt || e.hp > e.maxHp * 0.25))          // (they fight among the stones and nowhere else: whoever climbs away from them has them gone)
         { if (hurt) { A.fled = true; C._flares?.(e.pos, e.vel, 3); this.tell.toast('Hit: he goes behind the stones', 'good'); } A.slips = (A.slips ?? 0) + 1; A.state = 'slip'; A.t = 0; e.k = A.own; this._denFor(A); } }
      else if (A.state === 'search') { if (A.t > this.L.search) { A.state = 'slip'; A.t = 0; this._denFor(A); } else if (e.dist < 700 && this._sees(e)) { A.state = 'hot'; A.t = 0; e.k = A.k; e.cooldown = 3; } }
      else if (A.state === 'slip') { const far = e.pos.distanceTo(P.pos); if ((A.t > 5 && far > 900 && C.landBetween?.(P.pos, e.pos)) || (A.t > 15 && far > 1500) || A.t > 24) { this._hide(A, true); A.state = 'cold'; A.t = 0; A.den = null; this.calm = this.pick(this.L.calm); this.eyes.shy(this.calm); if ((this.toldGone = (this.toldGone ?? 0) + 1) < 4) this.tell.toast('Gone. Go down, and let him look', 'info');          // (time to get down between them before anybody looks for him)
        this.once('l44Gone', 5, 0.6, 6); } }
      if (!A.gone && A.t > 60 && A.state !== 'open') { A.state = 'slip'; A.t = 0; e.k = A.own; this._denFor(A); }
    }
    if (up) this.eyes.told = Math.max(this.eyes.told, C.now + 2.5);          // (while he fights one of them nobody has to tell him that he is seen)
    const want = n === 0 ? 2 : 1, got = this.down1 - this.k0; f.total = n === 0 ? 2 : 0; f.done = Math.min(want, got); f.complete = got >= want && this.pt > 1; void run; void cold; if (n === 0 && this.pt > 42 && !got) this.once('h44Rocks', 5, 0, 9);
  }
  // One who has been hit smokes behind his stone: a thread of it that stands over the top and says where he is
  _smokes(A, dt) {
    if ((A.puff = (A.puff ?? 0) - dt) > 0) return; A.puff = 0.22; const d = A.den, p = this.here(d.x, d.z, 0, _v); if (this.far(p) > 6500) return; p.y = this.land(p.x, p.z) + 6; p.x += 14; this.C._spawn?.('soot', p, 1.5, 17, 0.5, 5.5, 5, 26);
    if (!A.shown) { A.shown = true; this.flocks.push({ x: d.x, z: d.z, y: p.y + 20, t: 12, name: 'Smoke' }); this.once('v44Smoke', 6, 0.5, 8); }
  }
  // (while one of them has him busy the other comes in from behind: not at once, and never on Easy)
  pairs(A) { const o = this.aces.find(x => x !== A && !x.dead && !x.gone); return !!o && o.state === 'hot' && o.t > this.pick({ easy: 99, normal: 11, hard: 5 }); }
  _denFor(A) { const e = A.e, P = this.C.player; let b = null, bs = 1e9; const q = this.here(0, 0, 0, _w); for (const d of DENS) { if (this.aces.some(o => o !== A && o.den === d)) continue; const dx = q.x + d.x, dz = q.z + d.z, s = Math.hypot(dx - e.pos.x, dz - e.pos.z) - 0.8 * Math.hypot(dx - P.pos.x, dz - P.pos.z) + Math.random() * 500; if (s < bs) { bs = s; b = d; } } A.den = b; }
  // does this one see him: before his wings, with no stone between?
  _sees(e) { const P = this.C.player.pos, dx = P.x - e.pos.x, dz = P.z - e.pos.z, l = Math.hypot(dx, dz) || 1; return (dx * e.fwd.x + dz * e.fwd.z) / l > 0.35 && !this.C.landBetween?.(e.pos, P); }
  _found(A) { this._out(A, 'hot', true); A.e.cooldown = 7; this.surprised++; this.tell.toast('There: behind the stone', 'good'); }
  _fell(A) { if (this.phase === 0) this.once(this.down1 === 1 ? 'l44One' : 'l44Quiet', 6, 0.8, 7); }
  points(put, n) { for (const b of this.flocks) { const p = this.here(b.x, b.z); put(p.x, b.y, p.z, b.name ?? 'Birds'); } if (n < 0 || this.far(this.here(0, 0)) > 4200) { const p = this.here(0, 0); put(p.x, 260, p.z, 'The Teeth'); } }
  rows() { return [['Taken by surprise', String(this.surprised), this.surprised * 400]]; }
  keep() { return { ...super.keep(), down1: this.down1, surprised: this.surprised }; }
  tellTest() { return `${this.aces.map(A => `${NAMES[A.i].slice(8)}:${A.dead ? 'dead' : A.state}${A.gone ? '' : ' ' + Math.round(A.e.hp) + 'hp ' + Math.round(A.e.pos.distanceTo(this.C.player.pos))}`).join(', ')} over ${Math.round(this.eyes.over)} seen ${this.eyes.m.toFixed(2)} blind ${this.blind.toFixed(0)} calm ${this.calm.toFixed(0)}`; }
  release() { super.release(); for (const A of this.aces) this._away(A); this.thing('birds')?.gone?.(); }
}
