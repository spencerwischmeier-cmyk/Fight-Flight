// The flight recorder: the last minute and a quarter of a flight, for the replay (src/replay.js).
//
// Twelve times a second it writes down where everything is: the player's jet, every jet and friend in the sky, the
// missiles, and once a second the ships and ground sites. All of it goes into lists of plain numbers made once, when the
// game starts, and written over and over in a ring: nothing is made in flight, and the whole of it is well under a
// megabyte (see `bytes`). What happens between two looks (an explosion, a kill, a launch) goes into a second small ring.
//
// The world wraps round under the player (flight.shift). Places are written down as if it did not: `wrap` is how far it
// has moved since the recording began, and is taken off, so a line flown across the seam is one unbroken line.
import { greatNow, stands, subNow, herNow } from './great-tape.js';          // foes: (the great ones: whichever is there)
import * as THREE from 'three';

export const RATE = 12, SECONDS = 75, N = RATE * SECONDS;
export const JETS = 20, FOES = 16;            // 16 places for enemy jets, then 4 for friends
export const SHOTS = 14;                      // missiles written down at one look, at most
export const SURFACE = 18, SLOW = SECONDS + 3, SF = 11;      // ships and sites: places, looks (one a second), numbers for each
export const EV = { boom: 1, kill: 2, breakup: 3, launch: 4, flare: 5, foeFlare: 6, flak: 7, down: 8, hit: 9, ground: 10, sea: 11, strike: 12, cut: 13, wheels: 14 };
export const HOW = { missile: 1, gun: 2, ship: 3, site: 4, friend: 5, rocket: 1, special: 1, beam: 2 };
export const PF = 13, FF = 14, EVENTS = 420, ROUNDS = 1200, RF = 7, CREWS = 24;
const Q = 32767;

export class Tape {
  constructor() {
    this.T = new Float32Array(N);
    this.P = new Float32Array(N * PF);        // x y z, attitude (4), speed, spool, g, stick x, stick y, rudder
    this.PB = new Uint8Array(N * 6);          // damage, what is so (1 down, 2 gun firing), brake, boost, rails loaded (two bytes)
    this.J = new Float32Array(N * JETS * 3); this.JQ = new Int16Array(N * JETS * 4);
    this.JB = new Uint8Array(N * JETS * 4);   // state (0 not there, 1 flying, 2 falling), kind, burner, armour left
    this.M = new Float32Array(N * SHOTS * 3); this.MD = new Int16Array(N * SHOTS * 3);
    this.MB = new Uint8Array(N * SHOTS * 2);  // which missile (its place in the pool, plus one), what is so (1 the player's side, 2 lit, 4 a bomb, then its shape)
    this.F = new Float32Array(N * FF);        // the fortress: x y z, pitch, heading, bank, phase, seconds falling, its parts still there, core open; then the submarine's own (great-tape.js)
    this.FW = new Uint8Array(N);              // or which other great one that is (great-tape.js): 1 the cruiser, 2 the submarine, 3 the airship, 4 the land-ship, 5 the Ferryman
    this.ST = new Float32Array(SLOW); this.S = new Float32Array(SLOW * SURFACE * SF); this.SB = new Uint8Array(SLOW * SURFACE * 2);
    this.H = new Float32Array(SLOW * 4);      // our own ship (src/carrier.js), once a second: there or not, where, which way
    this.ET = new Float32Array(EVENTS); this.E = new Float32Array(EVENTS * 4); this.EK = new Uint8Array(EVENTS * 2); this.ES = new Int8Array(EVENTS * 2);
    this.B = new Float32Array(N * 3); this.BB = new Uint8Array(N * 2);      // the beam: where it ends; 0 out, 1 on nothing, else whom it is on (the place in the pool, plus two), and how far through
    this.RT = new Float32Array(ROUNDS); this.R = new Float32Array(ROUNDS * RF); this.RB = new Uint8Array(ROUNDS); this.age = new Float32Array(96);      // tracer that is not the player's: when, from where, how fast, for how long; 1 the enemy's, 2 a friend's
    this.crews = Array.from({ length: CREWS }, () => ({ t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), up: new THREE.Vector3(), friend: false }));      // whoever got out
    this.kinds = []; this.shapes = [];        // the kinds seen on this flight, by number ({ kind, k, size, ... } as the fight had them)
    this.wrap = new THREE.Vector3();
    this.clear();
  }
  get bytes() { let n = 0; for (const k in this) if (ArrayBuffer.isView(this[k])) n += this[k].byteLength; return n; }
  clear() { this.holes = []; this.trap = null; this.n = 0; this.head = 0; this.sn = 0; this.shead = 0; this.en = 0; this.ehead = 0; this.time = 0; this.due = 0; this.slowDue = 0; this.kinds.length = 0; this.wrap.set(0, 0, 0); this.sky = null; this.jet = null; this.rn = 0; this.rhead = 0; this.age.fill(1e9); this.cn = 0; this.touch = 0; this.course = null; }
  // the i-th look still held, oldest first, as a place in the ring; the same for the slow looks and the events
  at(i) { return (this.head - this.n + i + N * 2) % N; }
  slowAt(i) { return (this.shead - this.sn + i + SLOW * 2) % SLOW; }
  eventAt(i) { return (this.ehead - this.en + i + EVENTS * 2) % EVENTS; }
  roundAt(i) { return (this.rhead - this.rn + i + ROUNDS * 2) % ROUNDS; }
  get length() { return this.n > 1 ? this.T[this.at(this.n - 1)] - this.T[this.at(0)] : 0; }

  _kind(e) {
    for (let i = 0; i < this.kinds.length; i++) { const k = this.kinds[i]; if (k.kind === e.kind && k.k === e.k && k.aircraft === e.aircraft && k.mesh === e.mesh && k.craft === e.craft && k.tint === e.tint) return i; }
    if (this.kinds.length > 254) return 0;
    this.kinds.push({ kind: e.kind, k: e.k, size: e.size, aircraft: e.aircraft, mesh: e.mesh, anchors: e.anchors, craft: e.craft, tint: e.tint, base: e.base ?? 0 });      // (one small thing for each kind of aircraft met, a handful a flight)
    return this.kinds.length - 1;
  }
  // every frame of a flight, after the fight has moved on
  tick(dt, flight, combat) {
    if (flight.shift.x || flight.shift.z) this.wrap.add(flight.shift);
    this.time += dt; this.due -= dt; this.slowDue -= dt;
    if (this.slowDue <= 0) { this.slowDue += 1; if (this.slowDue < 0) this.slowDue = 1; this._surface(combat); }
    this._rounds(combat);
    if (this.due > 0) return;
    this.due += 1 / RATE; if (this.due < 0) this.due = 1 / RATE;
    this._look(flight, combat);
  }
  // every round of the enemy's and of the friends' that has left a gun since the last frame (the player's own are made afresh in the replay)
  _rounds(C) {
    const L = C.tracers?.items; if (!L) return;
    for (let i = 0; i < L.length && i < 96; i++) {
      const t = L[i];
      if (!t.alive) { this.age[i] = 1e9; continue; }
      const fresh = t.age < this.age[i]; this.age[i] = t.age;
      if (!fresh || t.dim || !(t.foe || t.by)) continue;
      const k = this.rhead, o = k * RF, R = this.R; this.rhead = (k + 1) % ROUNDS; this.rn = Math.min(ROUNDS, this.rn + 1);
      this.RT[k] = this.time - t.age; this.RB[k] = t.foe ? 1 : 2;
      R[o] = t.pos.x - t.vel.x * t.age - this.wrap.x; R[o + 1] = t.pos.y - t.vel.y * t.age; R[o + 2] = t.pos.z - t.vel.z * t.age - this.wrap.z;
      R[o + 3] = t.vel.x; R[o + 4] = t.vel.y; R[o + 5] = t.vel.z; R[o + 6] = t.life + t.age;
    }
  }
  _look(f, C) {
    const i = this.head, wx = this.wrap.x, wz = this.wrap.z, P = C.player;
    this.head = (i + 1) % N; this.n = Math.min(N, this.n + 1);
    this.T[i] = this.time;
    let o = i * PF; const A = this.P, q = f.quat;
    A[o] = f.pos.x - wx; A[o + 1] = f.pos.y; A[o + 2] = f.pos.z - wz; A[o + 3] = q.x; A[o + 4] = q.y; A[o + 5] = q.z; A[o + 6] = q.w;
    A[o + 7] = f.speed; A[o + 8] = f.spool; A[o + 9] = f.g; A[o + 10] = f.stickX; A[o + 11] = f.stickY; A[o + 12] = f.yawIn;
    o = i * 6; const B = this.PB, L = P.loaded;
    let rails = 0; for (let r = 0; r < L.length && r < 16; r++) if (L[r]) rails |= 1 << r;
    B[o] = Math.min(100, P.damage); B[o + 1] = (P.dead ? 1 : 0) | (C.gunT != null && C.now - C.gunT < 0.1 ? 2 : 0) | (f.gear > 0.5 ? 4 : 0) | (f.hook > 0.5 ? 8 : 0); B[o + 2] = f.brake * 255; B[o + 3] = f.boost * 255; B[o + 4] = rails & 255; B[o + 5] = rails >> 8;
    for (let s = 0; s < JETS; s++) {
      const e = s < FOES ? C.enemies[s] : C.friends[s - FOES], b = (i * JETS + s) * 4, state = !e || e.ship ? 0 : e.alive ? 1 : e.fall > 0 ? 2 : 0;
      this.JB[b] = state;
      if (!state) continue;
      const p = (i * JETS + s) * 3;
      this.J[p] = e.pos.x - wx; this.J[p + 1] = e.pos.y; this.J[p + 2] = e.pos.z - wz;
      this.JQ[b] = e.quat.x * Q; this.JQ[b + 1] = e.quat.y * Q; this.JQ[b + 2] = e.quat.z * Q; this.JQ[b + 3] = e.quat.w * Q;
      this.JB[b + 1] = this._kind(e); this.JB[b + 2] = state === 2 ? C.ends?.code(e) ?? 0 : (e.burn || 0) * 255; this.JB[b + 3] = Math.max(0, Math.min(1, e.hp / (e.maxHp || 1))) * 255;
    }
    const Y = C.beam, y = i * 2;
    this.BB[y] = 0;
    if (Y?.left > 0) {
      const who = Y.on ? C.enemies.indexOf(Y.on) : -1;
      this.BB[y] = who >= 0 && who < 250 ? who + 2 : 1; this.BB[y + 1] = Y.on ? Math.min(1, Y.held / (C.special?.through || 1)) * 255 : 0;
      this.B[i * 3] = Y.to.x - wx; this.B[i * 3 + 1] = Y.to.y; this.B[i * 3 + 2] = Y.to.z - wz;
    }
    let n = 0;
    for (let m = 0; m < C.missiles.length && n < SHOTS; m++) {
      const x = C.missiles[m];
      if (!x.alive) continue;
      let sh = this.shapes.indexOf(x.shape); if (sh < 0) sh = this.shapes.push(x.shape) - 1;
      const p = (i * SHOTS + n) * 3, b = (i * SHOTS + n) * 2;
      this.M[p] = x.pos.x - wx; this.M[p + 1] = x.pos.y; this.M[p + 2] = x.pos.z - wz;
      this.MD[p] = x.dir.x * Q; this.MD[p + 1] = x.dir.y * Q; this.MD[p + 2] = x.dir.z * Q;
      this.MB[b] = m + 1; this.MB[b + 1] = (x.mine ? 1 : 0) | (x.lit ? 2 : 0) | (x.bomb ? 4 : 0) | (sh & 15) << 3;
      n++;
    }
    for (; n < SHOTS; n++) this.MB[(i * SHOTS + n) * 2] = 0;
    const g = i * FF, G = this.F, F = greatNow(C, this.FW, i);
    G[g + 6] = !F || F.phase === 'none' ? 0 : F.phase === 'armoured' ? 1 : F.phase === 'open' ? 2 : 3;
    if (G[g + 6]) {
      G[g] = F.pos.x - wx; G[g + 1] = F.pos.y; G[g + 2] = F.pos.z - wz; G[g + 3] = F.pitch; G[g + 4] = F.heading; G[g + 5] = F.bank; G[g + 7] = F.fallT || 0; G[g + 9] = F.open || 0;
      let bits = 0; for (let s = 0; s < F.slots.length && s < 24; s++) if (stands(F, F.slots[s])) bits += 2 ** s;      // (24 of them: what a number of this size holds exactly)
      G[g + 8] = bits; if (this.FW[i] === 2) subNow(F, G, g + 10); else if (this.FW[i] === 4) herNow(F, G, g + 10); else F.now?.(G, g + 10);
    }
  }
  _surface(C) {
    const i = this.shead;
    this.shead = (i + 1) % SLOW; this.sn = Math.min(SLOW, this.sn + 1); this.ST[i] = this.time;
    const Y = C.carrier, h = i * 4; this.H[h] = Y?.on ? 1 : 0;
    if (Y?.on) { this.H[h + 1] = Y.pos.x - this.wrap.x; this.H[h + 2] = Y.pos.z - this.wrap.z; this.H[h + 3] = Y.heading; }
    for (let s = 0; s < SURFACE; s++) {
      const e = C.enemies[FOES + s], b = (i * SURFACE + s) * 2, state = !e || !e.ship || e.fort ? 0 : (e.alive ? 1 : 0) | (e.sink > 0 ? 2 : 0) | (e.wreck ? 4 : 0);
      this.SB[b] = state;
      if (!state) continue;
      this.SB[b + 1] = this._kind(e);
      const o = (i * SURFACE + s) * SF, S = this.S;
      S[o] = e.pos.x - this.wrap.x; S[o + 1] = e.pos.y; S[o + 2] = e.pos.z - this.wrap.z; S[o + 3] = e.heading; S[o + 4] = e.speed; S[o + 5] = e.sink; S[o + 6] = e.down; S[o + 7] = e.list; S[o + 8] = e.trim; S[o + 9] = e.tiltX; S[o + 10] = e.tiltZ;
    }
  }
  // something happened: what, where (a place in the world as it is now, or null), how big, and which places in the pools
  note(type, pos, k = 1, slot = -1, other = -1, how = 0) {
    const i = this.ehead;
    this.ehead = (i + 1) % EVENTS; this.en = Math.min(EVENTS, this.en + 1);
    this.ET[i] = this.time; this.EK[i * 2] = type; this.EK[i * 2 + 1] = how; this.ES[i * 2] = slot; this.ES[i * 2 + 1] = other;
    const o = i * 4; this.E[o] = pos ? pos.x - this.wrap.x : 0; this.E[o + 1] = pos ? pos.y : 0; this.E[o + 2] = pos ? pos.z - this.wrap.z : 0; this.E[o + 3] = k;
    return i;
  }
}

// What the fight says as it goes, written down. `on` is the notice board's (src/game.js).
export function listen(tape, on, game) {
  const live = () => game.started && !game.replay?.on;
  const slotOf = e => (e?.friend ? FOES + e.slot : game.combat.enemies.indexOf(e));
  let lastBoom = -1, bomb = -1, bombT = -1;
  on('explode', (pos, k) => { if (live()) lastBoom = tape.note(EV.boom, pos, k); });
  on('kill', (left, how, e) => {
    if (!live() || !e) return;
    const C = game.combat, mine = how !== 'friend' && how !== 'crash';
    // (a ship or a site goes up with the bigger blast that belongs on the ground: the explosion just written down was that one)
    if (e.ship && !e.fort && lastBoom >= 0 && tape.ET[lastBoom] === tape.time) tape.EK[lastBoom * 2] = e.site ? EV.ground : EV.sea;
    let m = -1;
    if (mine) for (let i = 0; i < C.missiles.length; i++) { const x = C.missiles[i]; if (x.alive && x.mine && !x.by && x.target === e) { m = i; break; } }
    if (mine && m < 0 && bombT === tape.time) m = bomb;      // (a glide bomb is spent before what it hit goes up)
    tape.note(EV.kill, e.pos, e.size ?? 1, slotOf(e), m, mine ? (e.site ? HOW.site : e.ship ? HOW.ship : HOW[how] ?? 1) : HOW.friend);
  });
  for (const k of ['fortress', 'cruiser', 'sub', 'longnight', 'patience', 'ferryman', 'keeper', 'bellows', 'crown', 'count']) on(k + ':part', d => { if (live() && d?.part && !d.by) tape.note(EV.kill, d.part.pos, 1, slotOf(d.part), -1, HOW.site); });      // (a piece of the flying fortress is a kill worth seeing, though it is not counted as one)
  for (const k of ['fortress', 'cruiser', 'sub', 'longnight', 'patience', 'ferryman', 'keeper', 'bellows', 'crown', 'count']) on(k + ':phase', d => { const F = d?.fortress; if (live() && F && d.phase === 'falling' && !F.by) tape.note(EV.kill, F.pos, 1, slotOf(F.slots[F.S.core] ?? F.slots[0]), -1, HOW.site); });          // foes: (and the blow that breaks her back)
  on('breakup', (e, low) => { if (live()) tape.note(EV.breakup, e.pos, low ? 1 : 0, slotOf(e)); });
  on('launch', m => { if (live()) tape.note(EV.launch, m.pos, 1, game.combat.missiles.indexOf(m), -1, m.mine ? 1 : 0); });
  on('bomb', pos => { if (live()) { bombT = tape.time; bomb = game.combat.missiles.findIndex(x => x.pos === pos); } });
  on('eject', (who, pos) => {
    const c = live() ? game.combat.chutes?.items.find(x => x.pos === pos) : null; if (!c) return;
    const o = tape.crews[tape.cn++ % CREWS]; o.t = tape.time; o.p.copy(pos).sub(tape.wrap); o.v.copy(c.vel); o.up.copy(c.up); o.friend = !!c.friend;
  });
  // the landing (src/landing.js) is written down from the last kilometre on: before it is a cut, and so is what comes after
  on('landing:rec', (dt, first) => { if (!live()) return; if (first) { tape.note(EV.cut, null); tape.due = 0; } tape.tick(dt, game.flight, game.combat); });
  on('landing:wheels', (k, front) => { if (!live()) return; if (!front && k > 0) tape.touch = tape.time; tape.note(EV.wheels, game.flight.pos, Math.abs(k), front ? 1 : 0); });
  on('landing:wire', wire => { if (live()) tape.trap = { t: tape.time, wire: wire - 1 }; });
  on('landing:end', r => { if (live() && r?.why !== 'landed') { tape.touch = 0; tape.trap = null; tape.note(EV.cut, null); } });
  on('proving:end', d => { if (live()) tape.course = d?.course ?? null; });
  on('flare', () => { if (live()) tape.note(EV.flare, game.flight.pos); });
  on('enemyFlare', pos => { if (live()) tape.note(EV.foeFlare, pos); });
  on('flak', pos => { if (live()) tape.note(EV.flak, pos); });
  on('gunhit', pos => { if (live()) tape.note(EV.strike, pos); });
  on('down', () => { if (live()) tape.note(EV.down, game.flight.pos); });
}
