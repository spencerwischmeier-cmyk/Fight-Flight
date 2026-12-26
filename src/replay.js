// The replay: the end of the flight just flown, seen again from outside, with cameras that cut by themselves.
//
// src/tape.js writes the flight down as it is flown. This plays it back once the flight is over: the same aircraft, the
// same fight and the same drawing code, moved about like puppets (nothing thinks, nothing can be hit, nobody is told).
// `Reel` is the playing back and the cameras, and runs in plain Node (tools/replaytest.node.mjs); makeReplay() joins it to
// the page: the buttons that start it, the bar along the bottom, a tap for the next camera.
//
// main.js, while `game.replay.on`: step(dt) in place of the flight model (it moves the jet), run() once the world and
// the jet have moved (it moves everything else), and look(camera, aspect) once the flying camera is placed.
import * as THREE from 'three';
import { game, on } from './game.js';
import { WORLD } from './textures.js';
import { keep, giveBack } from './takeoff.js';
import { Tape, listen, RATE, N, JETS, FOES, SHOTS, SURFACE, SF, PF, FF, RF, EV, HOW } from './tape.js';
import { wheelSmoke, tyreTrail, lookFrom } from './landing.js';
import { deckWay, besideWires, aboard, OFFICERS } from './deck.js';
import { Gates } from './mission-gates.js';
import { COURSES } from './mission-proving.js';
import { shipThen, greatThen } from './foe-marks.js';          // foes: (holes, where and when they were struck)

const DEG = Math.PI / 180, IQ = 1 / 32767;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion();
const _aim = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), NEVER = { on: false }, FELL = { friend: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), quat: new THREE.Quaternion() };
export const LEAST = 6;                       // seconds of flight there must be before there is anything worth showing
export const VIEWS = { low: 'Low behind', fly: 'Fly-by', side: 'Alongside', lead: 'From ahead', missile: 'Missile', target: 'Target', wreck: 'Going down', edge: 'Runway' };
const TURN = ['fly', 'low', 'side', 'lead'];  // the plain views, in the order they come round
const BEFORE = 5, BY = [2.8], BY_SHIP = [-1.1, 1.9, 4.4];                   // the runway's edge: seconds before the wheels touch that the camera goes there, and after them until it moves on along it
const PLAIN = { fly: 4.6, low: 6, side: 5, lead: 5 };      // seconds each is held

// A place between two looks, on a smooth line through the looks before and after as well: arr[o1..] to arr[o2..], o0 and
// o3 the ones either side; t0..t3 when they were; t now. Writes the place into `out` and the speed there into `vel`.
function between(arr, o0, o1, o2, o3, t0, t1, t2, t3, t, out, vel) {
  const h = Math.max(1e-4, t2 - t1), u = clamp((t - t1) / h, 0, 1), u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const d00 = (6 * u2 - 6 * u) / h, d10 = 3 * u2 - 4 * u + 1, d11 = 3 * u2 - 2 * u;
  const a = 1 / Math.max(1e-4, t2 - t0), b = 1 / Math.max(1e-4, t3 - t1);
  for (let k = 0; k < 3; k++) {
    const p1 = arr[o1 + k], p2 = arr[o2 + k], m1 = o0 === o1 ? (p2 - p1) / h : (p2 - arr[o0 + k]) * a, m2 = o3 === o2 ? (p2 - p1) / h : (arr[o3 + k] - p1) * b;
    out.setComponent(k, h00 * p1 + h10 * h * m1 + h01 * p2 + h11 * h * m2);
    vel.setComponent(k, d00 * (p1 - p2) + d10 * m1 + d11 * m2);
  }
}
const far2 = (arr, a, b) => { const x = arr[a] - arr[b], y = arr[a + 1] - arr[b + 1], z = arr[a + 2] - arr[b + 2]; return x * x + y * y + z * z; };

export class Reel {
  // o: { flight, combat, jet (may be missing), tape, heightAt, cloudy(a, b) (how much cloud between two places: over 1 hides
  // what is there), sound(name, ...), onCut(), onEnd(why) }
  constructor(o) {
    this.o = o; this.tape = o.tape; this.on = false;
    this.t = 0; this.rate = 1; this.dt = 0;   // where in the recording (its own clock); how fast it runs; the last step, slow motion counted
    this.view = 'low'; this.until = 0; this.held = false; this.turn = 0; this.age = 0;
    this.moments = [];                        // what is worth cutting to: { t, launch, slot, missile, at, mine }
    this.base = new THREE.Vector3(); this.cam = new THREE.Vector3(); this.mark = new THREE.Vector3(); this.markV = new THREE.Vector3(); this.swing = new THREE.Vector3();
    this.jets = Array.from({ length: JETS }, () => ({ kind: -1, vel: new THREE.Vector3() }));
    this.gone = new Float32Array(64); this.gunNext = 0; this.gunHeat = 0; this.moment = null; this.fov = 45;
  }
  get can() { return this.tape.length >= LEAST; }
  get from() { return this.tape.T[this.tape.at(0)]; }
  get to() { return this.tape.T[this.tape.at(this.tape.n - 1)]; }

  start() {
    const { combat: C, flight } = this.o;
    if (this.on || !this.can) return false;
    this.kept = keep(flight); this.said = C.onEvent; this.toast = C.onToast;
    C.reset();
    C.onToast = null;
    C.onEvent = (name, a, b) => { if (name === 'explode') this.o.sound?.('explode', a, b); };      // (a puppet's explosion is heard; nobody else is told of it: no score, no medals, no radio)
    this._find(); this._gates(); this.way = null;
    this.on = true; this.t = this.from + 0.3; this.turn = 0; this.rate = 1; this.held = false;
    this._seek(this.t);
    return true;
  }
  stop(why = 'end') {
    if (!this.on) return;
    this.on = false;
    const { combat: C, flight } = this.o;
    this.o.sound?.('gunStop');
    C.onEvent = this.said; C.onToast = this.toast;
    if (why !== 'begin') { C.reset(); giveBack(flight, this.kept); flight.shift.set(0, 0, 0); }
    this.kept = null; flight.bay = 0; this._wheels(0); this.rings?.hide();
    this._clearTrails();
    this.o.onEnd?.(why);
  }
  _clearTrails() {
    const j = this.o.jet;
    if (j?.trails) for (const t of j.trails) t.count = 0;
    for (const k of ['contrail', 'smoke', 'spray', 'furrow']) if (j?.[k]) j[k].count = 0;
  }
  // the moments: every kill of the player's, and the player going down
  _find() {
    const T = this.tape, list = this.moments; list.length = 0;
    for (let i = 0; i < T.en; i++) {
      const e = T.eventAt(i), type = T.EK[e * 2], how = T.EK[e * 2 + 1], t = T.ET[e];
      if (t < this.from + 0.5) continue;
      if (type === EV.down) list.push({ t, launch: 0, slot: -1, missile: -1, how: 0 });
      if (type !== EV.kill || how === HOW.friend) continue;
      const slot = T.ES[e * 2], missile = T.ES[e * 2 + 1];
      let launch = 0;
      if (missile >= 0) for (let j = i; j >= 0; j--) { const l = T.eventAt(j); if (T.EK[l * 2] === EV.launch && T.ES[l * 2] === missile) { launch = T.ET[l]; break; } }
      // (several in one go, a salvo or a chain of fuel tanks, are one moment: the first)
      const last = list[list.length - 1];
      if (last && t - last.t < 1.2) continue;
      list.push({ t, launch, slot, missile: launch ? missile : -1, how, bomb: launch > 0 && this._isBomb(missile, t), x: T.E[e * 4], y: T.E[e * 4 + 1], z: T.E[e * 4 + 2] });
    }
  }
  _isBomb(slot, t) {
    const T = this.tape; let k = T.n - 1; while (k > 0 && T.T[T.at(k)] > t - 0.1) k--;
    for (let j = 0, b = T.at(k) * SHOTS * 2; j < SHOTS; j++) if (T.MB[b + j * 2] === slot + 1) return !!(T.MB[b + j * 2 + 1] & 4);
    return false;
  }
  // go to a time: the sky is cleared and the three seconds before it are run through unseen, so its smoke is there
  _seek(t) {
    const C = this.o.combat;
    this._wipe();
    const say = this.o.sound; this.o.sound = null;
    this.t = clamp(t - 3, this.from, this.to); this.i = 0; this.ev = 0; this.base.set(0, 0, 0); this.moved = false;
    const T = this.tape;
    while (this.ev < T.en && T.ET[T.eventAt(this.ev)] <= this.t) this.ev++;
    this.rd = 0; while (this.rd < T.rn && T.RT[T.roundAt(this.rd)] <= this.t) this.rd++;
    this._flight(0); this.o.flight.shift.set(0, 0, 0); this.jumped = false;
    this._adrift();
    while (this.t < t - 1e-3) { this.dt = Math.min(1 / 24, t - this.t); this.t += this.dt; this._flight(this.dt); if (this.o.flight.shift.lengthSq() > 0) C.shift(this.o.flight.shift); this.run(); }
    this.o.sound = say; this.o.flight.shift.set(0, 0, 0);
    this._clearTrails();
    this._pick();
    this.o.onCut?.(this.view);
  }
  _wipe() {
    const C = this.o.combat;
    for (const e of C.enemies) if (e.alive || e.fall > 0 || e.sink > 0 || e.wreck) C._clear(e);
    for (const f of C.friends) C._clearFriend(f);
    for (const m of C.missiles) if (m.alive) C._end(m);
    for (const p of C.parts) p.alive = false;
    for (const R of [C.ribbons, C.trails]) for (const r of R.items) { r.open = false; r.len = 0; }
    for (const t of C.tracers.items) t.alive = false;
    C._sweep(); C.playerWreck = null; C.gunT = null; C.fortress.phase = 'none';
    for (const j of this.jets) j.kind = -1;
    this.gone.fill(-1);
  }
  // the next thing worth seeing after now (a little before it), or the end
  next() {
    if (!this.on) return;
    const m = this.moments.find(x => x.t - 3 > this.t + 0.5);
    this.held = false; this.rate = 1;
    const land = this.tape.touch;
    if (m) this._seek(Math.max(this.t, m.t - 3.2)); else if (land && land - BEFORE > this.t + 0.5) this._seek(land - BEFORE); else this.stop('end');
  }

  // ---------------------------------------------------------------- one frame
  step(dt) {
    if (!this.on) return false;
    const want = this._pace();
    this.rate += (want - this.rate) * (1 - Math.exp(-dt * 9));
    this.dt = dt * this.rate; this.age += dt;
    this.t += this.dt;
    if (this.t >= this.to) { this.stop('end'); return false; }
    this._flight(this.dt);
    return true;
  }
  // slow for the last of a missile's flight and slower still as the target breaks up
  _pace() {
    const m = this.moment;
    if (this.view === 'missile' && m && m.t - this.t < 0.5) return 0.55;
    if (this.view === 'target' && m && this.t - m.t < 0.7) return 0.32;
    return this.view === 'target' ? 0.7 : 1;
  }
  // the player's own aircraft, as it was
  _flight(dt) {
    const T = this.tape, f = this.o.flight, C = this.o.combat, last = T.n - 1;
    while (this.i < last - 1 && T.T[T.at(this.i + 1)] <= this.t) this.i++;
    const i1 = T.at(this.i), i2 = T.at(this.i + 1), i0 = T.at(Math.max(0, this.i - 1)), i3 = T.at(Math.min(last, this.i + 2)), P = T.P;
    const t1 = T.T[i1], t2 = T.T[i2], u = this.u = clamp((this.t - t1) / Math.max(1e-4, t2 - t1), 0, 1);
    this.i0 = i0; this.i1 = i1; this.i2 = i2; this.i3 = i3;
    const jump = (a, b) => far2(P, a * PF, b * PF) > (900 * Math.abs(T.T[a] - T.T[b]) + 60) ** 2;      // (put back in the sky after being shot down: not a line to be flown)
    const snap = this.snap = jump(i1, i2), o1 = i1 * PF, o2 = i2 * PF;
    if (snap) { f.pos.set(P[o1], P[o1 + 1], P[o1 + 2]); _b.set(0, 0, 0); }
    else between(P, (jump(i0, i1) ? i1 : i0) * PF, o1, o2, (jump(i2, i3) ? i2 : i3) * PF, T.T[jump(i0, i1) ? i1 : i0], t1, t2, T.T[jump(i2, i3) ? i2 : i3], this.t, f.pos, _b);
    f.quat.set(P[o1 + 3], P[o1 + 4], P[o1 + 5], P[o1 + 6]);
    if (!snap) f.quat.slerp(_q.set(P[o2 + 3], P[o2 + 4], P[o2 + 5], P[o2 + 6]), u); else f.pos.addScaledVector(_c.set(0, 0, -1).applyQuaternion(f.quat), P[o1 + 7] * (this.t - t1));      // (on along its nose for that last twelfth of a second)
    // back into the wrapped world: which copy of it the jet is over
    const bx = -Math.floor(f.pos.x / WORLD) * WORLD, bz = -Math.floor(f.pos.z / WORLD) * WORLD;
    f.shift.set(this.moved ? bx - this.base.x : 0, 0, this.moved ? bz - this.base.z : 0); this.moved = true;
    this.base.set(bx, 0, bz);
    f.pos.x += bx; f.pos.z += bz;
    if (f.shift.lengthSq() > 0) { this.cam.add(f.shift); this.mark.add(f.shift); }
    f._read();
    const mix = k => P[o1 + k] + (P[o2 + k] - P[o1 + k]) * u, B = T.PB, b1 = i1 * 6, b2 = i2 * 6;
    f.speed = mix(7); f.spool = mix(8); f.g = mix(9); f.stickX = mix(10); f.stickY = mix(11); f.yawIn = mix(12);
    f.brake = (B[b1 + 2] + (B[b2 + 2] - B[b1 + 2]) * u) / 255; f.boost = (B[b1 + 3] + (B[b2 + 3] - B[b1 + 3]) * u) / 255;
    if (_b.lengthSq() > 100) f.path.copy(_b).normalize(); else f.path.copy(f.forward);
    f.mach = f.speed / (340 - 0.0041 * f.pos.y); f.supersonic = f.mach >= 1;
    f.sonic = 0; f.gear = B[(snap ? b1 : b2) + 1] & 4 ? 1 : 0; this._wheels(f.gear); f.gSide = 0; f.aoa = 0; f.strain = 0; f.buffet = 0; f.turn = 0; f.highG = 0; f.low = 0; f.stalled = false; f.accel = 0;
    const p = C.player, L = p.loaded, rails = B[b1 + 4] | B[b1 + 5] << 8;
    p.damage = B[b1]; p.dead = !!(B[b1 + 1] & 1); p.speed = f.speed; p.vel.copy(f.path).multiplyScalar(f.speed);
    for (let r = 0; r < L.length; r++) L[r] = !!(rails & 1 << r);
    f.hook = B[b1 + 1] & 8 ? 1 : 0;
    f.bay = this._bays(rails) ? 1 : 0;
    this.firing = !!(B[b1 + 1] & 2) && !p.dead;
  }
  // The recording knows what is about to leave: a bay opens for a missile half a second before it goes, not as it does.
  _bays(rails) {
    const R = this.o.jet?.model?.anchors?.rails, T = this.tape;
    if (!R) return false;
    if (this.hatch === undefined || this.hatchOf !== R) { this.hatchOf = R; this.hatch = 0; for (let r = 0; r < R.length && r < 16; r++) if (R[r]?.bay) this.hatch |= 1 << r; }
    if (!this.hatch) return false;
    let soon = rails;
    for (let k = this.i + 1; k < T.n && T.T[T.at(k)] <= this.t + 0.55; k++) { const b = T.at(k) * 6, now = T.PB[b + 4] | T.PB[b + 5] << 8; if (soon & ~now & this.hatch) return true; soon = now; }
    return false;
  }
  // everything else, moved to where it was
  run() {
    const C = this.o.combat, dt = this.dt;
    C.now += dt;
    this._events(); this._tyres(dt);
    this._jets(dt); this._missiles(); this._surface(dt); this._fort(); this._boat();
    this._guns(dt); this._rounds(); this._beam(dt); this._crews(); this._course();
    C.tracers.update(dt); C._debris(dt); C._particles(dt); C.chutes?.update(C, dt);
    if (this.jumped && !this.snap) { this.jumped = false; this._clearTrails(); this.moment = null; this.until = this.t; }
    if (this.t >= this.until || (this.view === 'missile' && !this._shot())) this._pick(true);
  }
  // for a moment after they touch the runway the tyres burn on, as they did when he landed (landing.js)
  _tyres(dt) {
    const since = this.t - this.tape.touch, w = this.o.jet?.model?.anchors?.gear; if (!this.tape.touch || this.tape.trap || !(since >= 0 && since < 0.45) || !w?.length) return;
    this.burn = (this.burn ?? 0) + dt; if (this.burn > 0.034) { this.burn = 0; tyreTrail(this.o.combat, this.o.flight, w, 1 - since / 0.45); }
  }
  _events() {
    const T = this.tape, C = this.o.combat, say = this.o.sound;
    for (; this.ev < T.en; this.ev++) {
      const e = T.eventAt(this.ev), type = T.EK[e * 2], o = e * 4, k = T.E[o + 3], slot = T.ES[e * 2];
      if (T.ET[e] > this.t) break;
      _a.set(T.E[o], T.E[o + 1], T.E[o + 2]).add(this.base);
      if (type === EV.boom || type === EV.ground || type === EV.sea) {
        if (type === EV.boom) C.explode(_a, k); else C.groundBlast(_a, k, type === EV.sea);
        // (the missile that did it is spent: it is not carried on to the next look)
        for (let m = 0; m < C.missiles.length; m++) { const x = C.missiles[m]; if (x.alive && x.pos.distanceToSquared(_a) < 14400) this.gone[m] = this.t; }
      } else if (type === EV.breakup) {
        const j = this._pool(slot);
        if (j?.k) { j.alive = false; j.fall = 0; C.ends?.again(j, k > 0);          // (arsenal: its wings, nose and tail go on)
          for (let n = 0; n < (j.k.pieces ?? 5) - 1; n++) C._throw(j, n, k > 0); C._trailsOff(j); this.gone[32 + slot] = this.t; }
      } else if (type === EV.kill) { const j = slot < FOES || slot >= 0 && T.EK[e * 2 + 1] === HOW.friend ? this._pool(slot) : null; if (j?.k && slot < FOES && (j.k.pieces ?? 0) > 0) C._throw(j, j.k.pieces - 1, false); }
      else if (type === EV.launch) say?.('launch', _a, T.EK[e * 2 + 1]);
      else if (type === EV.flare) { C._flares(C.player.pos, C.player.vel, 4); say?.('flare', C.player.pos); }
      else if (type === EV.foeFlare) { let j = null, d = 9e4; for (const x of C.enemies) if (x.alive && !x.ship) { const q = x.pos.distanceToSquared(_a); if (q < d) { d = q; j = x; } } if (j) C._flares(j.pos, j.vel, 3); }
      else if (type === EV.flak) { C._spawn('flash', _a, 0, 0, 0, 0.09, 7, 15); for (let n = 0; n < 4; n++) C._spawn('flak', _a, (Math.random() - 0.5) * 24, Math.random() * 14, (Math.random() - 0.5) * 24, 2.4 + Math.random(), 9, 27); }
      else if (type === EV.strike) C._strike(_a, 1);
      else if (type === EV.cut) this.jumped = true;
      else if (type === EV.wheels) { const w = this.o.jet?.model?.anchors?.gear; if (w?.length) { wheelSmoke(C, this.o.flight, w, T.EK[e * 2 + 1] === 1, k); this.o.jet.touch?.hit(k, T.EK[e * 2 + 1] === 1); } say?.('tyres', this.o.flight.pos); }
      else if (type === EV.down) {
        const w = C.playerWreck = C._spawn('wreck', C.player.pos, C.player.vel.x * 0.75, C.player.vel.y * 0.75, C.player.vel.z * 0.75, 6, 9, 9);
        if (w) w.ribbon = C.ribbons.open(4.5, 1.5, 11, 0.6, 0.3);
        C.mine.quat = this.o.flight.quat;
        for (let n = 0; n < 5; n++) C._throw(C.mine, n, false);
      }
    }
  }
  // the other guns: every round as it left them
  _rounds() {
    const T = this.tape, C = this.o.combat, R = T.R;
    for (; this.rd < T.rn; this.rd++) {
      const k = T.roundAt(this.rd), o = k * RF, late = this.t - T.RT[k];
      if (late < 0) break;
      if (late > 0.5) continue;
      const t = C.tracers.fire(_a.set(R[o], R[o + 1], R[o + 2]).add(this.base), _b.set(R[o + 3], R[o + 4], R[o + 5]), R[o + 6]);
      if (t) { t.foe = T.RB[k] === 1; t.by = t.foe ? null : C.friends[0]; t.pos.addScaledVector(_b, late); t.age = late; }
    }
    // (one that reached the jet stopped there; and into the land it stops as well)
    const at = C.player.pos, g = this.o.heightAt;
    for (const t of C.tracers.items) if (t.alive && t.foe && (t.pos.distanceToSquared(at) < 100 || (g && t.pos.y < 400 && t.pos.y < g(t.pos.x, t.pos.z)))) t.alive = false;
  }
  // the beam: from under the nose to what it was on
  _beam(dt) {
    const T = this.tape, C = this.o.combat, B = C.beam, y = this.i1 * 2, who = T.BB[y];
    if (!B) return;
    if (!who) { if (B.left > 0) { B.left = 0; B.on = null; } return; }
    if (B.left <= 0) this.o.sound?.('beam');
    const W = C.special?.through ?? 0, e = who > 1 ? C.enemies[who - 2] : null, live = e && (e.alive || e.fall > 0);
    B.left = 1; B.on = live && W ? e : null; B.held = T.BB[y + 1] / 255 * W; B.heat = 0;
    B.from.set(0, -1.1, -5).applyQuaternion(this.o.flight.quat).add(C.player.pos);
    if (live) B.to.copy(e.pos);
    else {
      const o = this.i1 * 3, p = this.i2 * 3, u = T.BB[this.i2 * 2] === 1 && who === 1 ? this.u : 0, E = T.B;
      B.to.set(E[o] + (E[p] - E[o]) * u, E[o + 1] + (E[p + 1] - E[o + 1]) * u, E[o + 2] + (E[p + 2] - E[o + 2]) * u).add(this.base);
    }
    if (who > 1 && (this.spark = (this.spark ?? 0) - dt) <= 0) {
      this.spark = 0.1; const v = live ? e.vel : _b.set(0, 0, 0), k = () => (Math.random() - 0.5) * 90;
      C._spawn('spark', B.to, v.x + k(), v.y + k() + 15, v.z + k(), 0.3, 3, 0.8); C._spawn('puff', B.to, v.x * 0.6, v.y * 0.6 + 8, v.z * 0.6, 0.8, 2, 11);
    }
  }
  // whoever got out: out of the aircraft at the same moment, and from there they fall and drift as anybody does
  _out(o) {
    const L = this.o.combat.chutes; if (!L) return;
    const c = L.send(FELL, 0); c.from = null; c.wait = 0; c.age = 0; c.friend = o.friend; c.pos.copy(o.p).add(this.base); c.vel.copy(o.v); c.up.copy(o.up);
  }
  _crews() { const T = this.tape; for (const o of T.crews) if (o.t > 0 && o.t <= this.t && o.t > this.t - this.dt - 1e-4 && T.cn) this._out(o); }
  // (gone to a time: those already hanging in the sky by then are carried on to where they had got to)
  _adrift() {
    const T = this.tape, C = this.o.combat, L = C.chutes; if (!L || !T.cn) return;
    const say = this.o.sound; this.o.sound = null;
    for (let t = Math.max(this.from, this.t - 45); t < this.t; t += 0.1) { for (const o of T.crews) if (o.t > t && o.t <= t + 0.1 && o.t <= this.t) this._out(o); L.update(C, Math.min(0.1, this.t - t)); }
    for (const p of C.parts) p.alive = false;
    this.o.sound = say;
  }
  // the wheels, at once: a cut hides it
  _wheels(on) { if (on !== (this.gear ?? 0)) { this.gear = on; this.o.jet?.inputs?.gearNow?.(on); } }
  // a proving flight's gates: when each was flown, from where the jet was; one flown before the recording begins is gone
  _gates() {
    const T = this.tape, c = T.course ? COURSES[T.course] : null; this.gates = null; this.rings?.hide();
    if (!c?.gates?.length || !this.o.jet?.scene) return;
    const near = 1.25 * c.radius, lap = d => d - WORLD * Math.round(d / WORLD), at = c.gates.map(() => -1); let from = 0, first = -1;
    for (let g = 0; g < c.gates.length; g++) for (let i = from; i < T.n; i++) {
      const o = T.at(i) * PF, q = c.gates[g];
      if (Math.hypot(lap(T.P[o] - q[0]), T.P[o + 1] - q[1], lap(T.P[o + 2] - q[2])) < near) { at[g] = T.T[T.at(i)]; from = i; if (first < 0) first = g; break; }
    }
    for (let g = 0; g < at.length; g++) if (at[g] < 0 && g > first) at[g] = 1e9;
    if (!this.rings) { this.rings = new Gates(); this.o.jet.scene.add(this.rings.mesh); }
    this.gates = { c, at, next: -1 };
  }
  _course() {
    const G = this.gates; if (!G) return;
    let n = 0; while (n < G.at.length && G.at[n] <= this.t) n++;
    if (n !== G.next || this.o.flight.shift.lengthSq() > 0) { if (n > G.next && G.next >= 0) this.o.sound?.('gate'); G.next = n; this.rings.show(G.c, this.o.flight.pos, n); }
  }
  _pool(slot) { const C = this.o.combat; return slot < 0 ? null : slot < FOES ? C.enemies[slot] : C.friends[slot - FOES]; }
  _jets(dt) {
    const T = this.tape, C = this.o.combat, { i0, i1, i2, i3, u } = this, J = T.J, B = T.JB, Q = T.JQ, t1 = T.T[i1], t2 = T.T[i2];
    for (let s = 0; s < JETS; s++) {
      const e = this._pool(s), b1 = (i1 * JETS + s) * 4, b2 = (i2 * JETS + s) * 4, mem = this.jets[s];
      let state = B[b1];
      if (this.gone[32 + s] >= t1 - 0.1) state = 0;          // (it broke up a moment ago: not drawn again whole until the next look says so)
      if (!state) { if (e.alive || e.fall > 0 || mem.kind >= 0) { e.alive = false; e.fall = 0; C._trailsOff(e); mem.kind = -1; } continue; }
      const kind = B[b1 + 1], K = T.kinds[kind];
      if (!K) continue;
      if (mem.kind !== kind) {
        C._trailsOff(e); mem.kind = kind;
        e.kind = K.kind; e.k = K.k; e.size = K.size; e.maxHp = 1; e.hitT = 0; e.orbit = s; e.jammed = false; e.sway = null; if (K.aircraft) { e.aircraft = K.aircraft; e.mesh = K.mesh; e.anchors = K.anchors; e.flashT = 0; } e.craft = K.craft ?? null; e.tint = K.tint ?? null; if (!e.craft && !K.aircraft) e.anchors = null;          // (foes: an enemy in one of the player's own kinds of aircraft)
      }
      const o1 = (i1 * JETS + s) * 3, o2 = (i2 * JETS + s) * 3, span = Math.max(1e-3, t2 - t1), lim = (1100 * span + 60) ** 2;
      const same = B[b2] && B[b2 + 1] === kind && far2(J, o1, o2) < lim;
      if (same) {
        const b0 = (i0 * JETS + s) * 4, b3 = (i3 * JETS + s) * 4, o0 = (i0 * JETS + s) * 3, o3 = (i3 * JETS + s) * 3;
        const a = i0 !== i1 && B[b0] && B[b0 + 1] === kind && far2(J, o0, o1) < lim, z = i3 !== i2 && B[b3] && B[b3 + 1] === kind && far2(J, o2, o3) < lim;
        between(J, a ? o0 : o1, o1, o2, z ? o3 : o2, a ? T.T[i0] : t1, t1, t2, z ? T.T[i3] : t2, this.t, e.pos, _b);
        e.quat.set(Q[b1] * IQ, Q[b1 + 1] * IQ, Q[b1 + 2] * IQ, Q[b1 + 3] * IQ).slerp(_q.set(Q[b2] * IQ, Q[b2 + 1] * IQ, Q[b2 + 2] * IQ, Q[b2 + 3] * IQ), u).normalize();
        if (dt > 0) { const v = mem.vel.length() || 1, w = _b.length() || 1; e.pull += (clamp(Math.acos(clamp(mem.vel.dot(_b) / (v * w), -1, 1)) / dt / 0.45, 0, 1) - e.pull) * Math.min(1, dt * 6); }
        mem.vel.copy(_b);
      } else { e.pos.set(J[o1], J[o1 + 1], J[o1 + 2]).addScaledVector(mem.vel, this.t - t1); e.quat.set(Q[b1] * IQ, Q[b1 + 1] * IQ, Q[b1 + 2] * IQ, Q[b1 + 3] * IQ).normalize(); }
      e.pos.add(this.base); e.vel.copy(mem.vel); e.speed = mem.vel.length();
      e.fwd.set(0, 0, -1).applyQuaternion(e.quat); e.burn = B[b1 + 2] / 255; e.hp = B[b1 + 3] / 255; e.dist = e.pos.distanceTo(this.lens ?? C.player.pos);
      if (state === 1) { e.alive = true; e.fall = 0; C._wear(e); }
      else {
        e.alive = false; e.fall = 1; e.burn = 0; C.ends?.mirror(e, B[b1 + 2]);          // (arsenal: which end it came to)
        if (e.trailLv !== 3) { C._trailsOff(e); const w = clamp(e.size, 0.6, 1.8); e.trail = C.trails.open(3.2, 1.1 * w, 13 * w, 0.8, 0.2); e.trailLv = 3; }
        C.trails.feed(e.trail, e.pos, C.now, 0.05);
      }
    }
  }
  _missiles() {
    const T = this.tape, C = this.o.combat, { i1, i2, u } = this, M = T.M, D = T.MD, B = T.MB, t1 = T.T[i1], span = Math.max(1e-3, T.T[i2] - t1);
    this.seen = (this.seen ?? 0) + 1;
    for (let n = 0; n < SHOTS; n++) {
      const b = (i1 * SHOTS + n) * 2, slot = B[b] - 1;
      if (slot < 0) break;
      const m = C.missiles[slot], bits = B[b + 1], o = (i1 * SHOTS + n) * 3;
      if (this.gone[slot] >= t1 - 0.02) continue;
      let k = -1;
      for (let j = 0; j < SHOTS; j++) { const s = B[(i2 * SHOTS + j) * 2]; if (!s) break; if (s - 1 === slot) { k = (i2 * SHOTS + j) * 3; break; } }
      if (k >= 0 && far2(M, o, k) > (1500 * span + 60) ** 2) k = -1;
      if (!m.alive) { m.alive = true; m.lit = false; m.ribbon = -1; m.target = null; m.drop = 0; m.age = 1; m.speed = 700; }
      m.seen = this.seen; m.mine = !!(bits & 1); m.bomb = bits & 4 ? NEVER : null; m.shape = T.shapes[bits >> 3 & 15] ?? 'short';
      _a.set(D[o] * IQ, D[o + 1] * IQ, D[o + 2] * IQ);
      if (k >= 0) {
        // (along its own nose at both ends: a missile goes where it points)
        _b.set(D[k] * IQ, D[k + 1] * IQ, D[k + 2] * IQ);
        const d = Math.sqrt(far2(M, o, k)), u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = (u3 - 2 * u2 + u) * d, h2 = 3 * u2 - 2 * u3, h3 = (u3 - u2) * d;
        m.pos.set(h0 * M[o] + h1 * _a.x + h2 * M[k] + h3 * _b.x, h0 * M[o + 1] + h1 * _a.y + h2 * M[k + 1] + h3 * _b.y, h0 * M[o + 2] + h1 * _a.z + h2 * M[k + 2] + h3 * _b.z);
        m.speed = d / span; m.dir.copy(_a).lerp(_b, u).normalize();
      } else { m.dir.copy(_a).normalize(); m.pos.set(M[o], M[o + 1], M[o + 2]).addScaledVector(m.dir, m.speed * (this.t - t1)); }
      m.pos.add(this.base);
      if (bits & 2 && !m.lit) { m.lit = true; m.ribbon = m.bomb ? C.ribbons.open(6, 0.12, 1.4, 0.3, 1.05) : C.ribbons.open(5, 0.35, m.mine ? 2.6 : 3.4, 0.6); }
      if (m.ribbon >= 0) C.ribbons.feed(m.ribbon, m.pos, C.now, 0.052);
    }
    for (const m of C.missiles) if (m.alive && m.seen !== this.seen) C._end(m);
  }
  // ships and ground sites, from the looks taken once a second
  // our own ship, where she was; and the wire running out behind the hook. (Her `age` is kept up: a new flight clears her away.)
  _boat() {
    const T = this.tape, Y = this.o.combat.carrier; if (!Y || !T.sn) return;
    let n = 0; while (n < T.sn - 1 && T.ST[T.slowAt(n + 1)] <= this.t) n++;
    const i = T.slowAt(n), j = T.slowAt(Math.min(T.sn - 1, n + 1)), a = i * 4, b = j * 4, H = T.H;
    if (!H[a]) { if (Y.on) { Y.remove(); this.way = null; } return; }
    const k = H[b] ? clamp((this.t - T.ST[i]) / Math.max(1e-3, T.ST[j] - T.ST[i]), 0, 1) : 0, x = H[a + 1] + (H[b + 1] - H[a + 1]) * k + this.base.x, z = H[a + 2] + (H[b + 2] - H[a + 2]) * k + this.base.z;
    if (!Y.on) { Y.place({ x, z, heading: H[a + 3], speed: 9 }); this.way = null; }
    Y.pos.x = x; Y.pos.z = z; Y.heading = H[a + 3]; Y._place?.(); Y.age = 1;
    if (!T.trap) return;
    const S = this.o.jet?.model; this.way ??= deckWay(Y, S?.anchors?.hook?.z ?? 0.4 * (S?.size?.length > 1 ? S.size.length : 16));
    const on = this.t > T.trap.t && this.t < T.trap.t + 3.9, f = this.o.flight;
    Y.hold?.(on ? T.trap.wire : -1, on ? _a.copy(f.pos).addScaledVector(f.forward, -this.way.hook).setY(this.way.y + 0.14) : undefined);
  }
  _surface(dt) {
    const T = this.tape, C = this.o.combat;
    if (!T.sn) return;
    let n = 0; while (n < T.sn - 1 && T.ST[T.slowAt(n + 1)] <= this.t) n++;
    const i = T.slowAt(n), j = T.slowAt(Math.min(T.sn - 1, n + 1)), u = i === j ? 0 : clamp((this.t - T.ST[i]) / Math.max(1e-3, T.ST[j] - T.ST[i]), 0, 1), S = T.S;
    for (let s = 0; s < SURFACE; s++) {
      const e = C.enemies[FOES + s], b = (i * SURFACE + s) * 2, state = T.SB[b];
      if (!state) { if (e.alive || e.sink > 0 || e.wreck) C._clear(e); continue; }
      const K = T.kinds[T.SB[b + 1]], o = (i * SURFACE + s) * SF, p = (j * SURFACE + s) * SF, v = T.SB[(j * SURFACE + s) * 2] ? u : 0, at = k => S[o + k] + (S[p + k] - S[o + k]) * v;
      if (!K) continue;
      e.kind = K.kind; e.k = K.k; e.size = K.size; e.base = K.base; e.pops = 0; e.hp = e.maxHp = 1;
      const now = v ? T.SB[(j * SURFACE + s) * 2] : state, dying = now & 6 && u > 0.5 ? now : state;      // (hit between two looks: it changes half way)
      e.alive = !!(dying & 1); e.wreck = !!(dying & 4); e.sink = dying & 2 ? Math.max(0.01, at(5)) : 0;
      if (e.sink > 0 && dt > 0) { if (e.site) C._burning(e, dt); else C._sinking(e, dt); }
      const turn = Math.atan2(Math.sin(S[p + 3] - S[o + 3]), Math.cos(S[p + 3] - S[o + 3]));
      e.pos.set(at(0), at(1), at(2)).add(this.base); e.heading = S[o + 3] + turn * v; e.speed = at(4); e.down = at(6); e.list = at(7); e.trim = at(8); e.tiltX = S[o + 9]; e.tiltZ = S[o + 10];
      e.fwd.set(-Math.sin(e.heading), 0, -Math.cos(e.heading)); e.vel.copy(e.fwd).multiplyScalar(e.speed); if (!e.site) shipThen(T, e, FOES + s, this.t);          // foes
    }
  }
  _fort() {
    const T = this.tape, F = this.o.combat.fortress, G = T.F, a = this.i1 * FF, b = this.i2 * FF, phase = G[a + 6];
    if (!F) return;
    if (!phase) { if (F.phase !== 'none') { F.phase = 'none'; for (const e of F.slots) e.alive = false; } return; }
    const v = G[b + 6] ? this.u : 0, at = k => G[a + k] + (G[b + k] - G[a + k]) * v;
    F.phase = phase === 1 ? 'armoured' : phase === 2 ? 'open' : 'falling';
    F.pos.set(at(0), at(1), at(2)).add(this.base); F.pitch = at(3); F.heading = G[a + 4] + Math.atan2(Math.sin(G[b + 4] - G[a + 4]), Math.cos(G[b + 4] - G[a + 4])) * v; F.bank = at(5); F.fallT = at(7); F.open = at(9);
    F._place(); F.route.length = 0; greatThen(T, F, this.t);          // foes
    const life = F.look?.life?.value;
    for (let s = 0; s < F.slots.length; s++) { const e = F.slots[s], on = !!(Math.floor(G[a + 8] / 2 ** s) & 1); e.alive = on; e.hp = e.maxHp = 1; if (life && s < life.length) life[s] = on || s === F.slots.length - 1 ? 1 : 0; F._ride(e); }
  }
  // the player's gun: rounds along the nose, or at whatever it was laid on
  _guns(dt) {
    const C = this.o.combat, P = C.player;
    if (!this.firing) { if (this.gunNext) { this.gunNext = 0; this.o.sound?.('gunStop'); } return; }
    if (C.now >= this.gunNext) { this.gunNext = C.now + 0.72; this.o.sound?.('gun'); }
    const big = C.up?.gun ?? 1, slow = clamp(1 + (big - 1) * 0.42, 0.8, 1.5);
    if ((this.gunHeat -= dt) > 0) return;
    this.gunHeat = slow / 18;
    let aim = null;
    for (let s = 0; s < FOES; s++) {
      const e = C.enemies[s], d = e.alive ? e.pos.distanceTo(P.pos) : 1e9;
      if (d > 1100) continue;
      _c.subVectors(e.pos, P.pos).addScaledVector(e.vel, d / 1050).addScaledVector(P.vel, -d / 1050).normalize();
      if (_c.dot(P.fwd) > 0.9984) { aim = _aim.copy(_c); break; }
    }
    C._round(aim, 0, big, slow);
  }

  // ---------------------------------------------------------------- the cameras
  _shot() { const m = this.moment ? this.o.combat.missiles[this.moment.missile] : null; return m?.alive ? m : null; }
  _missileUp() { for (const m of this.o.combat.missiles) if (m.alive && m.mine && m.lit) return m; return null; }
  _murk(a, b) { return this.o.cloudy?.(a, b) ?? 0; }
  // how long before a kill the camera goes to the missile (0: not at all; one that ends in a cloud shows nothing but cloud)
  _eye(m) { const s = m.missile >= 0 && !m.blind ? clamp(m.t - m.launch - 0.5, 0, m.bomb ? 3.4 : 1.7) : 0; return s > 0.5 ? s : 0; }
  // which view comes next, and for how long. A kill is told in three: the missile's eye, the target breaking up, then on.
  _pick(cut = false) {
    const t = this.t, was = this.view, next = this.moments.find(m => m.t + 2.2 > t) ?? null;
    let view = null, until = 0;
    const land = this.tape.touch;          // (the landing: the runway's edge from five seconds before the wheels touch, then on along it to the end)
    if (land && t >= land - BEFORE - 0.02) { this.moment = null; this._cut('edge', land + ((this.tape.trap ? BY_SHIP : BY).find(by => t < land + by - 0.05) ?? 1e6)); if (cut) this.o.onCut?.('edge'); return was; }
    if (next) {
      const to = next.t - t, eye = this._eye(next), m = eye && to > 0.03 && to <= eye + 0.05 ? this.o.combat.missiles[next.missile] : null;
      if (m?.alive && this._murk(m.pos, _a.set(next.x, next.y, next.z).add(this.base)) > 1.1) next.blind = true;
      if (next.slot < 0) { if (to < 0.05) { view = 'wreck'; until = next.t + 3; } }
      else if (to <= 0.03 || m?.alive && !next.blind && to < 0.5) { view = 'target'; until = next.t + 2.2; }      // (foes, round 18: with less than half a second to go the camera does not get on the missile, only to be thrown off again)
      else if (m?.alive && !next.blind) { view = 'missile'; until = next.t; }
    }
    if (!view) {
      view = TURN[this.turn++ % TURN.length]; until = t + PLAIN[view];
      if (land && land - BEFORE < until) until = land - BEFORE;
      if (next) {
        const eye = this._eye(next), cutAt = next.slot < 0 || !eye ? next.t : next.t - eye;
        if (cut && cutAt > t && cutAt - t < 0.6 && this.age > 0.5) { this.until = cutAt; return was; }      // (what is on now stays on for that last half second)
        if (cutAt > t && until > cutAt - 1.2) until = cutAt;          // (hold on until the moment rather than cut twice in a second)
        if (cutAt - t < 3 && next.how === HOW.gun) view = 'low';      // (a gun kill is seen from behind the gun)
      }
    }
    this.moment = view === 'missile' || view === 'target' || view === 'wreck' ? next : null;
    this._cut(view, Math.max(until, t + 0.05));
    if (cut) this.o.onCut?.(view);
    return was;
  }
  // the player taps: the next view there is just now, held for a while; then the cameras cut by themselves again
  change() {
    if (!this.on) return this.view;
    const list = ['low', 'fly', 'side', 'lead'];
    const m = this._missileUp(); if (m) list.push('missile');
    if (this.tape.touch && this.t > this.tape.touch - 9) list.push('edge');
    const v = list[(list.indexOf(this.view) + 1) % list.length];
    this.moment = v === 'missile' ? { t: 1e9, missile: this.o.combat.missiles.indexOf(m), slot: 0 } : null;
    this._cut(v, this.t + 8);
    this.o.onCut?.(v);
    return v;
  }
  _cut(view, until) {
    const f = this.o.flight, S = this.o.jet?.model?.size, big = clamp((S?.length ?? 16) / 16, 0.8, 2);
    this.view = view; this.until = until; this.age = 0; this.big = big; this.fresh = true;
    if (view === 'fly') {
      // where the jet will be in a while, off to one side and a little under or over its line
      this._ahead(1.7, _a);
      const first = this.turn & 2 ? 1 : -1;
      _b.crossVectors(f.path, UP); if (_b.lengthSq() < 0.05) _b.copy(f.right); _b.normalize();
      let best = 1e9;
      for (let n = 0; n < 2; n++) {          // (the side with less cloud in the way)
        const side = n ? -first : first;
        _c.copy(_a).addScaledVector(_b, side * 24 * big); _c.y += side > 0 ? -7 : 5; this._raise(_c, 4);
        const murk = this._murk(_c, f.pos); if (murk < best - 0.2) { best = murk; this.cam.copy(_c); }
      }
    } else if (view === 'edge') {
      // beside the runway, a little further on than where the wheels touch; after that, further on than wherever it is
      // (on the ship: the port edge of her deck, a little on from the wires; then close ahead of where the wire stops him)
      const T = this.tape.touch, ship = this.tape.trap ? this.way : null, here = this.t < T + (ship ? BY_SHIP[1] : BY[0]) - 0.1;
      this._ahead(here ? T - this.t : 2.4, _a); this._ahead(here ? T - this.t - 0.5 : 1.9, _b); _c.subVectors(_a, _b).setY(0); if (_c.lengthSq() < 1) _c.copy(f.path).setY(0); _c.normalize();
      if (ship) {
        ship.follow(); if (!here) this._ahead(7, _a);
        if (this.t < T + BY_SHIP[0] - 0.1) { aboard(ship.ship, ...OFFICERS, this.cam); return; }      // (first past the landing officers, up the slope he comes down)
        if (this.t > T + BY_SHIP[2] - 0.1) { aboard(ship.ship, 12, 20.7, 30, this.cam); return; }      // (and last from the foot of her island)
        const touch = (_a.x - ship.x) * ship.dx + (_a.z - ship.z) * ship.dz, u = here ? besideWires(ship, touch) - touch : (S?.length ?? 16) * 0.5 + (this.aspect < 1 ? 18 : 13), v = here ? -(ship.wide + 5) : -6;
        this.cam.set(_a.x + ship.dx * u + ship.rx * v, ship.y + 1.9, _a.z + ship.dz * u + ship.rz * v);
        return;
      }
      const side = lookFrom(game.scenery?.base, _c.x, _c.z, this.o.sun?.());
      this.cam.copy(_a).addScaledVector(_c, here ? 38 : 6); const off = side * (this.aspect < 1 ? 44 : 27); this.cam.x += -_c.z * off; this.cam.z += _c.x * off;
      this.cam.y = (this.o.heightAt?.(this.cam.x, this.cam.z) ?? 0) + 1.3;
    } else if (view === 'target') {
      const e = this.moment.slot < 0 ? null : this.o.combat.enemies[this.moment.slot], site = e && e.ship;
      const s = e?.fort ? 9 : site ? 5 : clamp(e?.size ?? 1, 0.8, 3);
      if (e && (e.alive || e.fall > 0 || e.sink > 0 || e.wreck)) { this.mark.copy(e.pos); this.markV.copy(e.vel); } else { this.mark.set(this.moment.x, this.moment.y, this.moment.z).add(this.base); this.markV.set(0, 0, 0); }
      // from the side the missile did not come from, ahead of it and a little above
      _b.copy(this.markV); if (_b.lengthSq() < 1) _b.subVectors(this.mark, f.pos); _b.y = 0; _b.normalize();
      _c.crossVectors(_b, UP);
      const side = _a.subVectors(f.pos, this.mark).dot(_c) > 0 ? 1 : -1;
      // (four places to stand; the one with the least cloud between, the first of them if there is none)
      let best = 1e9;
      const lay = new THREE.Vector3();
      for (let n = 0; n < 4; n++) {
        lay.copy(this.mark).addScaledVector(_b, (n < 2 ? 34 : -10) * s).addScaledVector(_c, (n & 1 ? -side : side) * 46 * s); lay.y += (n < 2 ? 10 : 24) * s; this._raise(lay, 6);
        const murk = this._murk(lay, this.mark); if (murk < best - 0.2) { best = murk; this.cam.copy(lay); }
      }
    }
  }
  // where the player's jet will be `s` seconds on (the recording knows)
  _ahead(s, out) {
    const T = this.tape, want = this.t + s; let k = this.i;
    while (k < T.n - 1 && T.T[T.at(k)] < want) k++;
    const o = T.at(k) * PF; return out.set(T.P[o], T.P[o + 1], T.P[o + 2]).add(this.base);
  }
  _raise(p, by) { const g = this.o.heightAt?.(p.x, p.z) ?? 0; if (p.y < g + by) p.y = g + by; }

  look(camera, aspect = 2) {
    if (!this.on) return;
    this.aspect = aspect;
    const f = this.o.flight, C = this.o.combat, k = this.big ?? 1, t = this.age, tall = aspect < 1 ? 1.5 : 1;
    let fov = 45, lean = 0;
    const at = _a, eye = _b;
    let view = this.view;
    if (C.player.dead && view !== 'target' && view !== 'missile') view = 'wreck';
    const m = view === 'missile' ? this._shot() : null;
    if (view === 'missile' && !m) view = 'low';
    if (view === 'missile') {
      // just over its nose, looking where it looks; the picture trembles a little
      if (m.bomb) { eye.copy(m.pos).addScaledVector(m.dir, -8.5).addScaledVector(UP, 2.6); this._raise(eye, 3); } else eye.copy(m.pos).addScaledVector(m.dir, 2.4).addScaledVector(UP, 0.5);      // (a glide bomb is watched from just behind: it is slow, and worth seeing)
      at.copy(eye).addScaledVector(m.dir, 100);
      const e = this.moment && this.moment.t < 1e9 ? C.enemies[this.moment.slot] : null;          // (and turned most of the way to what it is after)
      if (e && (e.alive || e.fall > 0)) { _c.subVectors(e.pos, eye); if (_c.dot(m.dir) > 1) at.lerp(_c.normalize().multiplyScalar(100).add(eye), 0.7); }
      at.x += Math.sin(t * 61) * 0.35; at.y += Math.sin(t * 53 + 1) * 0.35; fov = 52;
    } else if (view === 'target') {
      const e = this.moment ? C.enemies[this.moment.slot] : null;
      if (e && (e.alive || e.fall > 0)) { this.mark.copy(e.pos); this.markV.copy(e.vel); }
      else { this.mark.addScaledVector(this.markV, this.dt * 0.55); this.markV.y -= 6 * this.dt; }
      this.cam.addScaledVector(this.markV, this.dt * 0.72); this._raise(this.cam, 5);      // (it is left behind slowly: the wreck draws away)
      eye.copy(this.cam); at.copy(this.mark); fov = 38;
    } else if (view === 'wreck') {
      const w = C.playerWreck?.alive ? C.playerWreck : null;
      at.copy(w ? w.pos : f.pos);
      if (this.fresh) { _c.copy(f.path).setY(0).normalize(); this.cam.copy(at).addScaledVector(_c, 60); this.cam.x += _c.z * 55; this.cam.z -= _c.x * 55; this.cam.y += 14; }
      if (w) this.cam.addScaledVector(w.vel, this.dt * 0.8);
      this._raise(this.cam, 5); eye.copy(this.cam); fov = 50;
    } else if (view === 'edge') {
      eye.copy(this.cam); at.copy(f.pos); at.y -= 0.3;
      const men = this.tape.trap && this.t < this.tape.touch + BY_SHIP[0] - 0.1; if (men) at.y -= eye.distanceTo(at) * 0.05;      // (the landing officers stay in the picture, below him: a wider lens)
      fov = clamp(2 * Math.atan(Math.max(9.5, 12 / aspect) * k / Math.max(10, eye.distanceTo(at))) / DEG, men ? 17 : 5, 76) / tall;      // (upright, wide enough for all of it from nose to tail)
    } else if (view === 'fly') {
      eye.copy(this.cam); at.copy(f.pos);
      // a long lens as it comes, a wide one as it goes by: it is about the same size in the picture for most of the way
      const d = Math.max(8, eye.distanceTo(at)); fov = clamp(2 * Math.atan(14 * k / d) / DEG, 4.5, 62);
      if (t > 2 && d > 900 && !this.held) this.until = Math.min(this.until, this.t);
    } else {
      // hung on the jet's own line of flight, level with the world and leaning a little into its turn
      _c.crossVectors(f.path, UP); if (_c.lengthSq() < 0.02) _c.copy(f.right); _c.normalize();
      if (this.fresh) this.swing.copy(f.path); else this.swing.lerp(f.path, 1 - Math.exp(-this.dt * 5)).normalize();
      const p = this.swing, side = this.turn & 2 ? 1 : -1;
      if (view === 'low') { eye.copy(f.pos).addScaledVector(p, -23 * k); eye.y -= 5.5 * k; at.copy(f.pos).addScaledVector(p, 26); at.y += 3; fov = 56; lean = -f.bank * 0.22; }
      else if (view === 'side') { eye.copy(f.pos).addScaledVector(_c, side * 21 * k).addScaledVector(p, (6 - t * 1.6) * k); eye.y += 2.5 * k; at.copy(f.pos).addScaledVector(p, -2); fov = 42; }
      else { eye.copy(f.pos).addScaledVector(p, (24 + t * 1.2) * k).addScaledVector(_c, side * (9 + t) * k); eye.y += 3.5 * k; at.copy(f.pos).addScaledVector(p, -8); fov = 42; }
      this._raise(eye, 3);
    }
    this.fresh = false;
    camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(at);
    if (lean) camera.quaternion.multiply(_r.setFromAxisAngle(_c.set(0, 0, 1), clamp(Math.abs(f.bank) > 1.6 ? 0 : lean, -0.35, 0.35)));
    camera.fov = clamp(fov * tall, 6, 80); camera.aspect = aspect; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    this.lens = (this.lens ?? new THREE.Vector3()).copy(eye);
  }
}

// Join it to the page. `o`: { game, flight, camera, jet, combat, world, sound }. Returns the Reel (null-safe for main.js:
// `on`, `dt`, step, run), with `tape`, `play()` and `leave()`.
export function makeReplay(o) {
  const { combat, sound, world } = o, $ = id => (typeof document === 'undefined' ? null : document.getElementById(id));
  const layer = $('replay'), bar = $('rp-bar'), word = $('rp-view'), clock = $('rp-clock'), starts = [$('db-replay'), $('pv-replay'), $('so-replay')].filter(Boolean), proved = $('pv-replay'), pvCard = $('mission-prove');
  const tape = new Tape();
  let sky0 = null, shown = 0, wasDown = true, downAt = 0;
  const put = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  const hear = (name, a, b) => {
    if (name === 'explode') sound.event('explode', a, b);
    else if (name === 'launch') sound.play('launch', { pos: a, gain: 0.9, ref: b ? 500 : 900 });
    else if (name === 'flare') sound.play('flare', { pos: a, gain: 0.8, ref: 350 });
    else if (name === 'gun') { if (sound.gun) sound.gun.voice = sound.play('gun', { gain: 0.8, vary: 0.03 }); }
    else if (name === 'beam') sound.play('beamStart', { gain: 0.8 });
    else if (name === 'gate') sound.play('gate');
    else if (name === 'tyres') sound.play('tyres', { pos: a, ref: 300 });
    else if (name === 'gunStop' && sound.gun?.voice) sound._gunStop?.();
  };
  const reel = new Reel({
    flight: o.flight, combat, jet: o.jet, tape, heightAt: (x, z) => game.scenery?.heightAt?.(x, z) ?? 0, cloudy: (a, b) => world.cloudBetween?.(a, b) ?? 0, sun: () => game.atmo?.sunDir, sound: hear,
    onCut: v => { world.reset = true; put(word, v === 'edge' && tape.trap ? 'Deck' : VIEWS[v] ?? ''); },
    onEnd: why => {
      world.reset = true;
      document.body.classList.remove('replay'); if (layer) layer.hidden = true;
      if (sky0 && why !== 'begin' && game.scenery?.sky !== sky0) game.scenery.setSky(sky0);
      sky0 = null;
    },
  });
  // (anything that goes wrong in it ends the replay, not the game: main.js calls these two every frame)
  for (const k of ['step', 'run']) { const fn = reel[k]; reel[k] = dt => { try { return fn.call(reel, dt); } catch (e) { console.error('The replay failed:', e); reel.stop('error'); return false; } }; }
  const offer = v => { for (const b of starts) b.hidden = !v || (b === proved && !tape.course); };
  reel.play = () => {
    if (game.started || reel.on || !reel.can) return false;
    const S = game.scenery; sky0 = S?.sky ?? null;
    try {
      if (tape.sky && S?.setSky && S.sky !== tape.sky) S.setSky(tape.sky);
      if (!reel.start()) return false;
    } catch (e) { console.error('No replay:', e); reel.stop('error'); offer(false); return false; }
    document.body.classList.add('replay'); if (layer) layer.hidden = false;
    marks(); $('rp-cam')?.focus({ preventScroll: true });
    return true;
  };
  // a small mark on the bar for every moment there is to go to
  function marks() {
    if (!bar) return;
    for (const m of [...bar.querySelectorAll('b')]) m.remove();
    for (const m of [...reel.moments, ...(tape.touch ? [{ t: tape.touch }] : [])]) { const b = document.createElement('b'); b.style.left = `${(100 * (m.t - reel.from) / (reel.to - reel.from)).toFixed(1)}%`; bar.append(b); }
  }
  listen(tape, on, game);
  on('begin', () => { reel.stop('begin'); tape.clear(); offer(false); });
  on('tick', dt => { tape.tick(dt, o.flight, combat); if (tape.sky !== game.scenery?.sky) tape.sky = game.scenery?.sky ?? null; });
  on('end', () => offer(reel.can));
  // main.js has placed its own camera: the replay's goes in its place
  on('camera', camera => { if (reel.on) try { reel.look(camera, world.width / world.height); } catch (e) { console.error('The replay failed:', e); reel.stop('error'); } });
  on('frame', dt => {
    // Triangle on a controller starts it from the free-flight card, which the title screen's buttons cannot reach
    const so = starts[starts.length - 1];
    if (proved && !proved.hidden && !reel.on && pvCard?.hidden) proved.hidden = true;      // (the card of a flight just flown, not the next time it is opened)
    if (!reel.on && !game.started && so && !so.hidden && so.offsetParent) {
      let down = false; try { for (const p of navigator.getGamepads?.() ?? []) if (p?.connected) { down = !!p.buttons[3]?.pressed; break; } } catch (e) { /* no controllers here */ }
      if (down && !wasDown) reel.play();
      wasDown = down;
    } else wasDown = true;
    if (!reel.on || (shown += dt) < 0.1) return;
    shown = 0;
    const left = Math.max(0, Math.ceil(reel.to - reel.t));
    put(clock, `0:${String(left % 60).padStart(2, '0')}`.replace(/^0/, String(Math.floor(left / 60))));
    bar?.style.setProperty('--p', ((reel.t - reel.from) / (reel.to - reel.from)).toFixed(3));
  });
  for (const b of starts) b.addEventListener('click', e => { e.stopPropagation(); reel.play(); });
  $('rp-back')?.addEventListener('click', () => reel.stop('leave'));
  $('rp-cam')?.addEventListener('click', () => reel.change());
  $('rp-next')?.addEventListener('click', () => reel.next());
  layer?.addEventListener('pointerdown', e => { downAt = e.target.closest?.('button') ? 0 : e.timeStamp; });
  layer?.addEventListener('pointerup', e => { if (downAt && e.timeStamp - downAt < 500) reel.change(); downAt = 0; });
  return reel;
}
