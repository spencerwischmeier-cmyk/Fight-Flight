// Coming home (round 12): the landing, flown by the player. Always his own choice: when the sky is clear a button
// says "Land"; pressed, a cut brings him to 4 km out over the sea, in line with the runway, wheels down. Three rings
// stand on the way in, a sign says too high or too low and too fast or too slow, he flies it down, the wheels meet
// the runway, and the roll-out is seen from beside. docs/REPLAY.md, "The landing", has the numbers and the calls.
//
// Two halves, as in src/takeoff.js. Approach is only numbers: how the jet flies slowly with its wheels down, what
// happens as it meets the ground, and the marks (tools/landingtest.node.mjs flies it in plain Node). makeLanding is
// the game's side: the offer, the button, the display, the cameras. main.js steps it in place of flight.update(); the fight
// stands still meanwhile, and everything it touched in `flight` is put back afterwards (keep / giveBack).
import * as THREE from 'three';
import { on, emit } from './game.js';
import { seaward, stance, keep, giveBack } from './takeoff.js';
import { Gates } from './mission-gates.js';
import { coverStep } from './wingman.js';

const DEG = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const LAND = {
  out: 4000,             // metres before the aiming point that the cut puts him at
  aim: 150,              // metres in from the runway's sea end: where the rings and the sign lead to
  slope: 3.2 * DEG,      // the way down
  from: 102,             // metres a second as it begins: it settles to the landing speed in a few seconds
  ref: 0.88,             // the landing speed, in stall speeds (wheels and flaps down it flies slower than in a fight)
  rings: [2700, 1650, 800], ringR: [62, 50, 38],      // how far before the aiming point the rings stand, and how big
  late: 0.6,             // past this much of the runway without having touched it is too far along: round again
  pay: 150,              // for a perfect one: a third each for speed, line and softness
};
// How forgiving it is. line, help: how much the jet finds the middle line, and the way down, by itself while the stick is let go;
// cushion: how much the air under the wings softens the last metres; fast: how much too fast it flies if left alone;
// soft, hard, crash (metres a second downward): full marks under the first, a bounce over the second, a wreck over the third.
export const EASE = {
  easy: { line: 1, help: 1, cushion: 1, fast: 0, slow: 8, side: 70, soft: 2.4, hard: 7.5, crash: 14, wind: 0, rough: 0 },
  normal: { line: 0, help: 0.15, cushion: 0.4, fast: 4, slow: 14, side: 130, soft: 2, hard: 5.6, crash: 10.5, wind: 0, rough: 0.5 },
  hard: { line: 0, help: 0, cushion: 0.12, fast: 11, slow: 20, side: 230, soft: 1.6, hard: 4.6, crash: 8.5, wind: 3, rough: 1 },
};

// How the last metres are best flown: the way down is bent level little by little under 13 m, to about 1.2 degrees at the wheels.
export const flare = h => -(1.2 + 2 * clamp((h - 1) / 12, 0, 1)) * DEG;

// Which end to come in over, or null when there is no runway or no clear way down to it. The end toward the sea is
// asked first; a way down is clear when the ground keeps 20 m and more under it, and a little to either side.
export function way(base, heightAt) {
  if (!base) return null;
  const x0 = base.pos?.x ?? base.x, z0 = base.pos?.z ?? base.z, y0 = base.y ?? base.height ?? base.pos?.y, L = base.length ?? 1000;
  if (![x0, z0, y0, L, base.heading].every(Number.isFinite) || L < 700) return null;
  const s = seaward(base, heightAt);
  for (const k of [1, -1]) {
    const dx = -s.ux * k, dz = -s.uz * k, W = { x: x0, z: z0, y: y0, half: L / 2, dx, dz, rx: -dz, rz: dx, heading: Math.atan2(-dx, -dz), aim: LAND.aim - L / 2 };
    let clear = true;
    if (typeof heightAt === 'function') for (let d = 400; d <= LAND.out && clear; d += 100) for (let v = -60; v <= 60; v += 60) {
      const u = W.aim - d, g = heightAt(x0 + dx * u + W.rx * v, z0 + dz * u + W.rz * v);
      if (g > 1 && g > y0 + d * Math.tan(LAND.slope) - 14 - d * 0.015) clear = false;
    }
    if (clear) return W;
  }
  return null;
}

// The landing in numbers. Places are along the runway from its middle (u, the way it is landed on), across it (v, to the
// right) and above it (h, the lowest wheel over the runway's own height).
export class Approach {
  constructor(o) {
    this.way = o.way; this.stance = o.stance; this.E = EASE[o.level] ?? EASE.normal; this.ground = o.heightAt ?? null;
    this.ref = LAND.ref * clamp(o.stall || 90, 60, 130);
    this.half = 22;                               // half the runway's width
    this.gos = 0; this.bounces = 0; this.t = 0;    // (t: seconds since the landing began, every time round counted)
    this.begin(o.side ?? 1);
  }
  // 4 km out, a little to one side and pointing a little off
  begin(side = 1) {
    const E = this.E;
    this.u = this.way.aim - LAND.out; this.v = side * E.side; this.h = LAND.out * Math.tan(LAND.slope);
    this.psi = -side * E.line * 1.5 * DEG;                 // turned to the right of the runway's own way
    this.gam = -LAND.slope; this.bank = 0; this.spd = LAND.from; this.cy = 0; this.cx = 0;
    this.since = 0; this.phase = 'air'; this.why = ''; this.sink = 0; this.marks = null; this.said = '';
    this.wind = E.wind * side; this.brake = 0; this.push = 0; this.pitch = this.gam + 6 * DEG; this.ring = 0; this.nose = false; this.acc = 0;
  }
  goRound() { this.gos++; this.bounces = 0; this.begin(this.gos % 2 ? -1 : 1); }
  get dist() { return this.way.aim - this.u; }    // metres still to go to the aiming point
  // how far off the way down: degrees, above it positive
  get off() { const d = this.dist, high = this.h - d * Math.tan(LAND.slope); return Math.atan2(high, Math.max(d, 420)) / DEG; }
  // One step. x and y are the stick (right, and back for nose up), 0 to 1 for throttle and brake, yaw -1 to 1.
  // Returns what happened: '', 'ring', 'bounce', 'touch', 'nose', 'late', 'crash' or 'done'.
  step(dt, x = 0, y = 0, boost = 0, brake = 0, yaw = 0) {
    this.t += dt; this.since += dt;
    if (this.phase === 'roll') return this._roll(dt);
    if (this.phase !== 'air') return '';
    const E = this.E, W = this.way, low = clamp(1 - this.h / 15, 0, 1), was = this.u, before = this.spd;
    this.cx += (x - this.cx) * ease(dt, 7); this.cy += (y - this.cy) * ease(dt, 7);
    this.brake += (brake - this.brake) * ease(dt, 6); this.push += (boost - this.push) * ease(dt, 3);
    // speed: left alone it settles near the landing speed; going down gives a little and climbing takes it
    const want = this.ref + E.fast * (1 - this.brake) + 45 * this.push - E.slow * this.brake;
    this.spd = clamp(this.spd + (clamp((want - this.spd) * 0.42, -8 - 3 * this.brake, 12) - 3 * (this.gam + LAND.slope)) * dt, 40, 170);
    // turning: the stick banks it, and the bank brings the nose round. Let go, the help leans it toward the middle line
    const free = E.line * (1 - Math.min(1, Math.abs(x) * 1.4)), to = clamp(-this.v / 420, -0.21, 0.21);
    let lean = this.cx * 34 * DEG + free * clamp((to - this.psi) * 2.6, -0.42, 0.42);
    if (E.rough) lean += E.rough * DEG * (1.1 * Math.sin(this.t * 1.9) + 0.9 * Math.sin(this.t * 3.1 + 1)) * (1 - low * 0.6);
    lean *= 1 - 0.6 * low;                        // (the wings are kept off the ground)
    this.bank += (lean - this.bank) * ease(dt, 3.6);
    this.psi += (9.81 * 2 * Math.tan(this.bank) / this.spd + yaw * 3 * DEG) * dt;
    // up and down: the stick bends the way down, and it stays where it is put
    const held = 1 - Math.min(1, Math.abs(y) * 1.4);
    this.gam += this.cy * 6.5 * DEG * dt;
    if (E.help) {
      const down = -LAND.slope - clamp(this.off * 1.9, -3, 5) * DEG;
      this.gam += ((this.h > 13 ? down : flare(this.h)) - this.gam) * ease(dt, 1.5 * E.help) * held;
    }
    if (low > 0) { const soft = flare(this.h); if (this.gam < soft) this.gam += (soft - this.gam) * ease(dt, 3.4 * E.cushion * low); }
    const slow = this.ref * 0.9 - this.spd; if (slow > 0) this.gam -= slow * 0.012 * dt;      // too slow, and it sinks
    this.gam = clamp(this.gam, -11 * DEG, 9 * DEG);
    const c = Math.cos(this.gam) * this.spd * dt;
    this.u += c * Math.cos(this.psi); this.v += c * Math.sin(this.psi) + this.wind * dt; this.h += Math.sin(this.gam) * this.spd * dt;
    this.sink = -Math.sin(this.gam) * this.spd;
    this.acc = (this.spd - before) / dt;
    const nose = clamp(this.gam + clamp(6.5 + (this.ref - this.spd) * 0.26, 2, 12) * DEG, -8 * DEG, 11 * DEG);
    this.pitch += (nose - this.pitch) * ease(dt, 6);
    // through a ring?
    let news = '';
    const next = LAND.rings[this.ring];
    if (next !== undefined && this.dist <= next) { const up = this.h - next * Math.tan(LAND.slope); if (Math.hypot(this.v, up) < LAND.ringR[this.ring]) news = 'ring'; this.ring++; }
    // the ground
    const pad = Math.abs(this.u) < W.half + 170 && Math.abs(this.v) < 190;
    let floor = 0;
    if (!pad && this.ground) floor = Math.max(0, this.ground(W.x + W.dx * this.u + W.rx * this.v, W.z + W.dz * this.u + W.rz * this.v)) - W.y;
    else if (!pad) floor = -W.y;
    if (this.h <= floor) {
      this.h = floor;
      if (!pad) return this._crash(floor <= -W.y + 0.5 ? 'sea' : 'hill');
      const s = this.sink, paved = Math.abs(this.v) < this.half - 1 && this.u > -W.half - 8 && this.u < W.half;
      if (s > E.crash || Math.abs(this.bank) > 28 * DEG) return this._crash('hard');
      if (!paved && s > E.hard) return this._crash('grass');
      if (!paved || s > E.hard || Math.abs(this.psi) > 16 * DEG || this.spd > this.ref + 38) {      // it does not stay down: up again, and he may set it down once more or go round
        this.bounces++; this.said = paved ? 'bounce' : 'grass';
        this.gam = clamp(0.35 * s, 1.6, 3.2) / this.spd; this.h += 0.05; this.cy = 0;
        return 'bounce';
      }
      this._touch(s);
      return 'touch';
    }
    if (this.u > (2 * LAND.late - 1) * W.half && this.u >= was) { this.said = 'late'; return 'late'; }
    return news;
  }
  _crash(why) { this.phase = 'crash'; this.why = why; this.since = 0; return 'crash'; }
  _touch(s) {
    this.phase = 'roll'; this.since = 0; this.touchSpeed = this.spd; this.touchPitch = this.pitch; this.touchU = this.u; this.gam = 0; this.sink = 0;
    this.marks = marksFor({ off: this.spd - this.ref, side: this.v, sink: s, E: this.E, gos: this.gos, bounces: this.bounces });
  }
  // the roll-out: nobody steers. The nose stays up for a moment, comes down, and the brakes stop it before the end.
  _roll(dt) {
    const t = this.since, left = Math.max(40, this.way.half - 50 - this.u), before = this.spd;
    const a = t < 0.7 ? 3 : Math.max(9, this.spd * this.spd / (2 * left));
    this.spd = Math.max(0, this.spd - a * smooth(0, 0.5, t) * dt);
    this.brake += ((t > 0.5 ? 1 : 0) - this.brake) * ease(dt, 4); this.push = 0; this.cx *= 1 - ease(dt, 4);
    this.acc = (this.spd - before) / dt;
    this.v += Math.sin(this.psi) * this.spd * dt; this.u += this.spd * dt; this.h = 0;
    this.psi *= 1 - ease(dt, 2.5); this.bank *= 1 - ease(dt, 6);
    const k = smooth(0.8, 2.3, t), sit = this.stance.sit;
    this.pitch = this.touchPitch + (sit - this.touchPitch) * k;
    if (!this.nose && t > 2.15) { this.nose = true; return 'nose'; }
    if (this.spd < 9 || t > 14) { this.phase = 'done'; return 'done'; }
    return '';
  }
  // where the aircraft's middle is and how it stands, into `f` (a Flight)
  pose(f) {
    const W = this.way, c = Math.cos(this.gam), s = Math.sin(this.psi), k = Math.cos(this.psi);
    f.pos.set(W.x + W.dx * this.u + W.rx * this.v, W.y + this.h + this.stance.clear(this.pitch), W.z + W.dz * this.u + W.rz * this.v);
    f.heading = W.heading - this.psi; f.pitch = this.pitch; f.bank = this.bank;
    f._sync();
    f.path.set((W.dx * k + W.rx * s) * c, Math.sin(this.gam), (W.dz * k + W.rz * s) * c);
    f.aoa = Math.max(0, this.pitch - this.gam); f.speed = this.spd; f.mach = this.spd / 340; f.accel = this.acc;
    f.spool = this.phase === 'air' ? 0.22 + 0.6 * this.push : 0; f.boost = this.push > 0.75 ? (this.push - 0.75) * 4 : 0;
    f.gear = 1; f.brake = this.brake; f.stickX = this.cx; f.stickY = this.phase === 'air' ? this.cy : 0.3 * smooth(2, 0, this.since); f.yawIn = 0;
    f.turn = 0; f.highG = 0; f.g = 1 + this.cy * 0.5; f.gSide = 0; f.strain = 0; f.low = 0; f.sonic = 0; f.supersonic = false; f.stalled = false;
    f.buffet = this.phase === 'roll' ? 0.35 * smooth(0, 60, this.spd) : 0.5 * smooth(this.ref * 0.94, this.ref * 0.84, this.spd);
    f.agl = this.h + 3; f.shift.set(0, 0, 0);
    return f;
  }
}

// The marks: up to LAND.pay, a third each for the speed, the line and the softness, less 15 for every time round and every bounce.
export function marksFor({ off, side, sink, E, gos = 0, bounces = 0 }) {
  const third = LAND.pay / 3, part = (x, full, none) => Math.round(third * clamp((none - x) / (none - full), 0, 1));
  const speed = part(Math.abs(off), 5, 24), line = part(Math.abs(side), 4, 19), soft = part(sink, E.soft, E.hard + 0.3), less = 15 * Math.min(4, gos + bounces);
  const total = clamp(speed + line + soft - less, 20, LAND.pay), clean = total >= 0.86 * LAND.pay;
  return { speed, line, soft, less, total, name: clean ? 'Clean landing' : total >= 0.6 * LAND.pay ? 'Good landing' : total >= 0.35 * LAND.pay ? 'Down safely' : 'Rough landing', sink, off, side };
}

// White smoke off the wheels as they spin up: the main wheels, or (front) the one under the nose. (The replay uses it too.)
export function wheelSmoke(C, f, wheels, front, k = 1) {
  let z = Infinity; for (const w of wheels) z = Math.min(z, w.z ?? w[2]);
  for (const w of wheels) {
    const wz = w.z ?? w[2]; if ((wz < z + 0.8) !== front) continue;
    P.set(w.x ?? w[0], w.y ?? w[1], wz).applyQuaternion(f.quat).add(f.pos);
    for (let i = 0; i < (front ? 3 : 7); i++) C._spawn?.('puff', P, f.path.x * f.speed * (0.1 + 0.09 * i) + (Math.random() - 0.5) * 5, 1 + Math.random() * 2.5, f.path.z * f.speed * (0.1 + 0.09 * i) + (Math.random() - 0.5) * 5, 1.1 + Math.random() * 0.8, 0.6 * k, (3.4 + Math.random() * 2.4) * k);
  }
}

const RINGS = class extends Gates { size(course, g) { return [g[3], g[3]]; } };
const ACROSS = new THREE.Vector3(), HERE = new THREE.Vector3(), AT = new THREE.Vector3(), P = new THREE.Vector3();
const INK = '#f6ecda', AMBER = '#ffb45e', RED = '#ff5c4d', FONT = '600 11px "Saira", system-ui, sans-serif', BIG = '600 14px "Saira", system-ui, sans-serif';

// Join it to the page. `o`: { game, flight, camera, jet, combat, world, sound, haptics }. Returns what main.js steps (`on`,
// step(dt, input), `input` for the sound) and what the missions call: offer({ why, onDone, seconds }) and `can`.
export function makeLanding(o) {
  const { game, flight, combat, jet, world, sound } = o, $ = id => (typeof document === 'undefined' ? null : document.getElementById(id)), body = () => globalThis.document?.body;
  const ui = { land: $('land'), go: $('land-go'), sub: $('land-sub'), no: $('land-no'), bar: $('land-bar'), round: $('land-round'), skip: $('land-skip'), card: $('land-card'), head: $('land-head'), pay: $('land-pay'), rows: $('land-rows') };
  const put = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  const L = {
    on: false,                 // true from the cut to the end of the roll-out: main.js steps this in place of the flight model
    offered: null,             // what is on offer: { why, onDone, left }
    run: null,                 // the Approach being flown
    result: null,              // how the last one came out
    input: { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, targetHold: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 },      // the pilot's hands, for the sound
  };
  let kept = null, done = null, why = '', rings = null, hold = 0, holdNo = 0, over = 0, shot = 0, near = 0, looked = 0, size = { span: 11, length: 16 }, padWas = true, inked = false, tip = '', armed = false, fence = null, taped = false, wheels = [], wayNow = null, wayOf = null;
  const S = () => game.scenery;
  const ways = () => { const b = S()?.base ?? null; if (b !== wayOf) { wayOf = b; wayNow = way(b, S()?.heightAt); } return wayNow; };
  Object.defineProperty(L, 'can', { get: () => !!(game.started && !L.on && !game.takeoff?.on && !game.replay?.on && !combat.player.dead && jet.model?.anchors?.gear?.length > 1 && ways()) });

  // ---- the offer
  // { why: 'mission' or 'free', onDone(result), seconds }. True when the button is up (and then onDone is called once, whatever
  // he does: he lands, wrecks it, presses Not now, or lets `seconds` go by); false, and nothing called, when there is no landing to be had.
  L.offer = (w = {}) => {
    if (!L.can) return false;
    const mission = w.why !== 'free';
    L.offered = { why: mission ? 'mission' : 'free', onDone: w.onDone ?? null, left: w.seconds ?? (mission ? 10 : Infinity) };
    hold = holdNo = 0; armed = false;
    if (ui.no) ui.no.hidden = !mission;
    if (ui.land) ui.land.hidden = false;
    return true;
  };
  // taken away again (a new wave, the end of the flight); a mission that asked is told
  L.withdraw = (w = 'gone') => {
    const f = L.offered; if (!f) return;
    L.offered = null; if (ui.land) ui.land.hidden = true;
    if (w !== 'end') try { f.onDone?.({ landed: false, why: w, pay: 0, marks: null }); } catch (e) { console.error(e); }
  };
  const hands = () => { const pad = o.controls?.pad, keys = !pad && typeof matchMedia === 'function' && !matchMedia('(pointer:coarse)').matches; return pad ? 'pad' : keys ? 'keys' : 'touch'; };

  // ---- begin, and end
  L.begin = () => {
    const f = L.offered, W = L.can && ways();
    if (!W) { L.withdraw('none'); return false; }
    try {
      const st = stance(jet.model.anchors.gear);
      if (!st) return false;
      done = f?.onDone ?? null; why = f?.why ?? 'free';
      L.offered = null; if (ui.land) ui.land.hidden = true;
      size = jet.model.size?.span > 1 ? jet.model.size : size; wheels = jet.model.anchors.gear;
      kept = keep(flight);
      if (why === 'mission') combat.reset();      // (the mission is over and its marks are given: whatever is left in the sky is left behind)
      else { for (const m of combat.missiles) if (m.alive) combat._end?.(m); }
      L.run = new Approach({ way: W, stance: st, level: combat.level?.id, stall: flight.stallSpeed, heightAt: S()?.heightAt, side: Math.random() < 0.5 ? 1 : -1 });
      L.on = true; L.result = null; over = 0; shot = 0; tip = ''; taped = false; hold = holdNo = 0; armed = false; padWas = true;
      stand();
      L.run.pose(flight);
      jet.inputs?.gearNow?.(1);
      if (why === 'free') fence ??= shut();
      body()?.classList.add('landing');
      if (ui.bar) ui.bar.hidden = false; if (ui.card) ui.card.hidden = true;
      cut();
      sound.setMood?.('home');
      sound.say?.('landClear', { who: 'awacs', text: 'Ember One, the runway is yours. Bring it in.', pri: 1, ttl: 3, every: 20 });
      emit('landing:begin', { why });
      return true;
    } catch (e) { console.error('No landing:', e); stop('error'); return false; }
  };
  // the outside cameras draw the whole aircraft: whatever view he flies in is put away for them, and given back
  let view = null;
  const outside = () => { if (o.rig && o.rig.mode !== 'chase') { view ??= o.rig.mode; o.rig.mode = 'chase'; } };
  const cut = () => { world.reset = true; if (o.rig) o.rig.started = false; L.cuts = (L.cuts ?? 0) + 1; };
  // the three rings, on the way down
  function stand() {
    const A = L.run, W = A.way;
    if (!rings && jet.scene) { rings = new RINGS(); jet.scene.add(rings.mesh); }
    if (!rings) return;
    const gates = LAND.rings.map((d, i) => { const u = W.aim - d; return [W.x + W.dx * u, W.y + d * Math.tan(LAND.slope) + 2, W.z + W.dz * u, LAND.ringR[i]]; });
    L.course = { gates, start: { x: W.x + W.dx * (W.aim - LAND.out), y: 0, z: W.z + W.dz * (W.aim - LAND.out) }, radius: 60 };
    rings.show(L.course, flight.pos, 0);
  }
  // the weapons' buttons do nothing on the way in (whoever added them)
  function shut() {
    const C = o.controls; if (!C?.on) return true;
    for (const k of ['missile', 'flare', 'target', 'weapon', 'swap', 'pick', 'attack', 'cover', 'order']) { const fn = C.on[k]; if (typeof fn === 'function') C.on[k] = (a, b) => { if (!L.on) fn(a, b); }; }
    return true;
  }
  function stop(w) {
    if (!L.on && !kept) return;
    const A = L.run, fn = done, ok = w === 'landed';
    L.on = false; done = null;
    rings?.hide();
    try { if (kept) giveBack(flight, kept); } catch (e) { console.error(e); }
    if (view && o.rig) o.rig.mode = view; view = null;
    kept = null; flight.gear = 0; jet.inputs?.gearNow?.(0); flight.shift.set(0, 0, 0);
    combat.player.dead = false;
    body()?.classList.remove('landing', 'rolling');
    if (ui.bar) ui.bar.hidden = true; if (ui.card) ui.card.hidden = true;
    sound.setMood?.(null);
    cut();
    const r = L.result ?? { landed: false, why: w, pay: 0, marks: null, rounds: A?.gos ?? 0 };
    emit('landing:end', r);
    if (w === 'end') return;                     // (the flight was ended from the pause menu: whoever asked has been told by that)
    if (why === 'free' && ok) { try { fn?.(r); } catch (e) { console.error(e); } game.end?.(); return; }
    if (why === 'free') { combat.waveTimer = Math.max(combat.waveTimer ?? 0, 4); combat.player.invuln = Math.max(combat.player.invuln, 4); game.toast?.(w === 'crash' ? 'That one does not count. Back in the sky' : 'Back in the sky', 'info'); }
    try { fn?.(r); } catch (e) { console.error(e); }
  }
  L.stop = stop;
  L.round = () => { if (!L.on || L.run.phase !== 'air') return; L.run.goRound(); taped = false; stand(); tip = 'Round again'; L.run.pose(flight); cut(); game.toast?.('Going round again', 'info'); };
  L.leave = () => { if (L.on && L.run.phase === 'air') stop('left'); };

  // ---- one frame, in place of flight.update()
  L.step = (dt, input) => {
    if (!L.on) return false;
    try {
      const A = L.run, I = L.input;
      combat.now += dt; combat.tracers?.update(dt); combat._debris?.(dt); combat._particles?.(dt);
      coverStep(combat, dt, L.run);          // (the wingman overhead: wingman.js)
      I.boost = input.boost; I.brake = input.brake; I.x = input.x; I.y = input.y;
      if (A.phase === 'air') buttons(dt, input);
      if (!L.on) return true;
      const news = A.step(dt, input.x, input.y * (flight.invert ? -1 : 1), input.boost, input.brake, input.yaw);
      A.pose(flight);
      const rec = A.phase !== 'crash' && (A.phase !== 'air' || (A.dist < 950 && A.dist > -900));      // (the last kilometre and the roll-out are written down for the replay: not all of it, or there would be no room for the fight)
      if (rec) emit('landing:rec', dt, !taped);
      taped = rec;
      if (news) told(news);
      if (A.phase === 'crash') { if (A.since > 2.6) stop('crash'); A.since += dt; }
      else if (A.phase === 'done') { over += dt; if (over > 1.6) stop('landed'); }
      if (A.phase === 'roll' || A.phase === 'done') { if (A.since > 1.8 && pressed()) stop('landed'); }
    } catch (e) { console.error('The landing failed:', e); stop('error'); }
    return true;
  };
  // Triangle held goes round again, Circle held leaves it (a press alone does nothing: both are fighting buttons)
  function buttons(dt, input) {
    let circle = false;
    try { for (const p of globalThis.navigator?.getGamepads?.() ?? []) if (p?.connected) { circle = !!p.buttons[1]?.pressed; break; } } catch (e) { /* no controllers here */ }
    if (!input.targetHold && !circle) armed = true;      // (the hold that asked for the landing must be let go first)
    hold = armed && input.targetHold ? hold + dt : 0; holdNo = armed && circle ? holdNo + dt : 0;
    if (hold > 0.4) { hold = 0; armed = false; L.round(); } else if (holdNo > 0.7) { holdNo = 0; L.leave(); }
  }
  function pressed() {
    let down = false;
    try { for (const p of globalThis.navigator?.getGamepads?.() ?? []) if (p) for (const b of p.buttons) if (b?.pressed) { down = true; break; } } catch (e) { return false; }
    const was = padWas; padWas = down;
    return down && !was;
  }
  // the side of the runway the sun is on: what the camera sees from there is lit
  const sunny = () => { const s = game.atmo?.sunDir, W = L.run.way; return s && s.x * W.rx + s.z * W.rz < 0 ? -1 : 1; };
  const tyres = (hard = 1) => {
    if (!sound.play?.('tyres', { pos: flight.pos, gain: 0.7 + 0.3 * hard, ref: 300 })) { sound.beep?.(1500, 0.1, 0.05 * hard, 'sawtooth', 0, 0.55); sound.beep?.(1900, 0.08, 0.035 * hard, 'sawtooth', 0.04, 0.6); sound.beep?.(74, 0.2, 0.22 * hard, 'sine', 0, 0.6); }
  };
  const smoke = (front, k = 1) => wheelSmoke(combat, flight, wheels, front, k);
  // a word from the tower once the nose is down
  const home = m => { const fine = m?.total >= 0.6 * LAND.pay; sound.say?.(fine ? 'landHome' : 'landDown', { who: 'awacs', text: fine ? 'Welcome home, Ember One.' : 'You are down, Ember One. That will do.', pri: 1, ttl: 2, every: 20 }); };
  function told(news) {
    const A = L.run;
    if (news === 'ring') { sound.play?.('gate'); rings?.show(L.course, flight.pos, A.ring); }
    else if (news === 'bounce') { tyres(1); smoke(false, 1.2); emit('landing:wheels', -1.2, false); o.haptics?.pulse?.(0.8, 0.5, 160); tip = A.said === 'grass' ? 'That was the grass' : 'Too hard. Try again'; }
    else if (news === 'late') { L.round(); tip = 'Too far along. Round again'; }
    else if (news === 'nose') { home(A.marks); tyres(0.5); smoke(true, 0.7); emit('landing:wheels', 0.7, true); o.haptics?.pulse?.(0.25, 0.2, 90); }
    else if (news === 'touch') {
      const m = A.marks; tyres(1); smoke(false); emit('landing:wheels', 1, false); o.haptics?.pulse?.(0.25 + 0.09 * m.sink, 0.35, 140);
      const pay = m.total;
      L.result = { landed: true, why: 'landed', pay, marks: m, rounds: A.gos, bounces: A.bounces, mode: why };
      game.progress?.earn?.(pay, 'landing');
      rings?.hide(); body()?.classList.add('rolling'); if (ui.bar) ui.bar.hidden = true;
      shot = 1; near = sunny(); outside(); cut();
      if (ui.card) {
        put(ui.head, m.name); put(ui.pay, `+${pay}`);
        put(ui.rows, `Speed ${m.speed} · Line ${m.line} · Softness ${m.soft}${m.less ? ` · Second tries −${m.less}` : ''}`);
        ui.card.hidden = false;
      }
      sound.play?.('card'); emit('landing:touch', L.result);
    } else if (news === 'crash') {
      const sea = A.why === 'sea';
      combat.player.dead = true; combat.groundBlast?.(HERE.copy(flight.pos), 1.1, sea);
      rings?.hide(); if (ui.bar) ui.bar.hidden = true;
      o.haptics?.pulse?.(1, 1, 500); shot = 9; near = 1; outside(); cut();
      game.toast?.(why === 'mission' ? 'The jet is lost. The mission still counts' : 'That was the jet', 'bad');
    }
  }

  // ---- the cameras. On the way in it is the player's own view; from the touch on, the runway's edge.
  L.look = (camera, aspect = 2) => {
    if (!L.on || !shot) return;
    outside();
    const A = L.run, W = A.way, f = flight, tall = clamp(1 / Math.min(1, aspect / 1.5), 1, 1.9);
    const spot = (u, v, h) => camera.position.set(W.x + W.dx * u + W.rx * v, W.y + h, W.z + W.dz * u + W.rz * v);
    let fov = 40;
    if (shot === 9) { spot(A.u - 85, A.v + 38, Math.max(A.h, 0) + 17); AT.copy(HERE); fov = 52; }
    else if (shot === 1 && A.since < 3.3) {
      // beside the wheels, keeping most of its pace: the smoke, and the nose coming down
      // (upright it stands further off, so that the aircraft is whole from nose to tail)
      const t = A.since, side = Math.max(size.span * 0.5 + size.length * 0.75 + 5, size.length * 1.6 / (2 * Math.tan(Math.min(82, 36 * tall) * DEG / 2) * aspect));
      spot(A.u + size.length * (0.75 - 0.38 * t), A.v * 0.4 + near * side, 1.5); AT.copy(f.pos); AT.y -= 0.7; fov = 36;
      looked = 0;
    } else {
      // then from a fixed place at the runway's edge, a long lens as it comes up and rolls by
      if (!looked) { looked = A.u + Math.min(170, Math.max(60, A.spd * 2.1)); cut(); }
      spot(looked, near * (aspect < 1 ? 44 : 27), 2.1); AT.copy(f.pos); AT.y -= 0.3;
      fov = clamp(2 * Math.atan(size.length * Math.max(0.52, 0.7 / aspect) / Math.max(12, camera.position.distanceTo(AT))) / DEG, 9, 78) / tall;
    }
    camera.up.set(0, 1, 0); camera.lookAt(AT);
    fov = clamp(fov * tall, 6, 82);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  };

  // ---- the display on the way in, drawn in place of the fight's: the runway, two signs, and a word when one is needed
  L.draw = (hud, camera) => {
    const A = L.run, g = hud.g, W = A.way;
    hud.clear();
    if (A.phase !== 'air' || body()?.classList.contains('clean')) return;
    hud.inked = true; hud.halo = false; hud.edge = true;
    g.setTransform(hud.dpr, 0, 0, hud.dpr, 0, 0); g.lineWidth = 1.5; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = hud.w, h = hud.h, tall = h > w, d = A.dist;
    // the runway's outline, and how far off it is
    const at = (u, v, out) => { P.set(W.x + W.dx * u + W.rx * v, W.y, W.z + W.dz * u + W.rz * v); const p = hud._project(P, camera); out.x = p.x; out.y = p.y; return p.front; };
    if (d > 260) {
      const a = at(-W.half, -A.half, C0), b = at(-W.half, A.half, C1), c = at(W.half, A.half, C2), e = at(W.half, -A.half, C3);
      if (a && b && c && e) {
        g.globalAlpha = 0.85; g.strokeStyle = AMBER; g.beginPath(); g.moveTo(C0.x, C0.y); g.lineTo(C1.x, C1.y); g.lineTo(C2.x, C2.y); g.lineTo(C3.x, C3.y); g.closePath(); hud._stroke();
        g.globalAlpha = 1; g.font = FONT; g.fillStyle = INK; if (C2.y > 30 && C2.y < h * 0.8) hud._text(`${(d / 1000).toFixed(1)} km`, (C2.x + C3.x) / 2, Math.min(C2.y, C3.y) - 24);
      }
    }
    // where it is going
    HERE.copy(flight.pos).addScaledVector(flight.path, 4000); const p = hud._project(HERE, camera);
    if (p.on) hud._bird(p.x, p.y, 0.95, INK);
    // the two signs: height on the right, speed on the left
    const cy = h * (tall ? 0.36 : 0.44), dx = tall ? w * 0.38 : Math.min(152, w * 0.2), off = A.off, fast = A.spd - A.ref;
    const high = A.h > 14 && d > 0;
    if (high) sign(hud, w / 2 + dx, cy, clamp(off / 1.6, -1, 1), off > 0.55 ? 'Too high' : off < -0.55 ? 'Too low' : 'On the path', Math.abs(off) <= 0.55, 1);
    sign(hud, w / 2 - dx, cy, clamp(fast / 26, -1, 1), fast > 7 ? 'Too fast' : fast < -7 ? 'Too slow' : 'Good speed', Math.abs(fast) <= 7, -1);
    // one line of help
    const say = A.h < 16 && d < 420 ? (A.gam < flare(A.h) - 0.5 * DEG ? 'Ease the nose up' : 'Hold it there') : A.since < 6 ? tip || 'Fly through the rings' : fast < -12 ? 'More throttle' : off < -1.5 ? 'Nose up a little' : off > 1.7 ? 'Nose down a little' : '';
    if (say) { g.font = BIG; g.fillStyle = AMBER; hud._text(say, w / 2, h * (tall ? 0.6 : 0.7)); }
  };
  // five marks one over the other and a pointer beside them: in the middle is right
  function sign(hud, x, y, k, word, good, side) {
    const g = hud.g, H = 40;
    g.strokeStyle = INK; g.globalAlpha = 0.8; g.beginPath();
    for (let i = -2; i <= 2; i++) { const l = i ? 5 : 10; g.moveTo(x - l, y + i * H / 2); g.lineTo(x + l, y + i * H / 2); }
    hud._stroke(); g.globalAlpha = 1;
    const col = good ? INK : Math.abs(k) >= 1 ? RED : AMBER, py = y - k * H, q = x - side * 15;
    g.fillStyle = col; g.strokeStyle = 'rgba(8,12,18,0.5)'; g.beginPath(); g.moveTo(q, py - 6); g.lineTo(q + side * 10, py); g.lineTo(q, py + 6); g.closePath(); g.stroke(); g.fill();
    g.font = FONT; hud._text(word, x, y + H + 15);
  }

  // ---- the page and the news
  const hush = e => { e.preventDefault?.(); e.stopPropagation?.(); };
  ui.go?.addEventListener('click', e => { hush(e); sound.click?.(); L.begin(); });
  ui.no?.addEventListener('click', e => { hush(e); sound.click?.(); L.withdraw('no'); });
  ui.round?.addEventListener('click', e => { hush(e); L.round(); });
  ui.skip?.addEventListener('click', e => { hush(e); sound.click?.(); L.leave(); });
  globalThis.addEventListener?.('keydown', e => {
    if (e.repeat || game.paused) return;
    if (e.code === 'KeyL') { if (L.on) L.round(); else if (L.offered) L.begin(); }
    else if (e.code === 'KeyK') { if (L.on) L.leave(); else if (L.offered?.why === 'mission') L.withdraw('no'); }
    if (L.on && L.run.phase !== 'air' && L.run.since > 1.8 && L.run.phase !== 'crash') stop('landed');
  });
  globalThis.addEventListener?.('pointerdown', e => { if (L.on && !game.paused && (L.run.phase === 'roll' || L.run.phase === 'done') && L.run.since > 1.8 && !e.target?.closest?.('.tools')) stop('landed'); });
  // free flight: offered when a wave is done, and near the airfield whenever nobody else is up
  on('clear', () => { if (game.mode === 'free' && !L.offered && L.offer({ why: 'free' })) combat.waveTimer = Math.max(combat.waveTimer ?? 0, 8); });
  on('wave', () => { if (L.offered?.why === 'free') L.withdraw('gone'); });
  let clock = 0;
  on('tick', (dt, input) => {
    const f = L.offered;
    if ((clock += dt) > 1) {
      clock = 0;
      const W = !f && game.mode === 'free' && combat.alive === 0 ? ways() : null;
      if (W && flight.pos.y < 2600 && Math.hypot(flight.pos.x - W.x, flight.pos.z - W.z) < 8000 && !combat.enabled) { L.offer({ why: 'free' }); if (L.offered) L.offered.near = true; }
      else if (f?.near && Math.hypot(flight.pos.x - wayNow.x, flight.pos.z - wayNow.z) > 9500) L.withdraw('gone');
    }
    if (!f) return;
    if (combat.player.dead) { L.withdraw('gone'); return; }
    if (f.why === 'free' && !f.near && combat.alive > 0) { L.withdraw('gone'); return; }
    const u = hands(); put(ui.sub, u === 'pad' ? 'Hold Triangle' : u === 'keys' ? 'L key' : f.why === 'free' ? 'Ends the flight' : 'Fly it home'); if (f.why === 'mission') put(ui.no, u === 'pad' ? 'Not now · hold Circle' : 'Not now');
    // (held for a good half second: Triangle is also the look at a target, and there is none now)
    let circle = false;
    if (f.why === 'mission') try { for (const p of globalThis.navigator?.getGamepads?.() ?? []) if (p?.connected) { circle = !!p.buttons[1]?.pressed; break; } } catch (e) { /* no controllers here */ }
    if (!input?.targetHold && !circle) armed = true;
    hold = armed && input?.targetHold ? hold + dt : 0; holdNo = armed && circle ? holdNo + dt : 0;
    if (hold > 0.35) { hold = 0; armed = false; L.begin(); return; }
    if (holdNo > 0.6 || (f.left -= dt) <= 0) L.withdraw('no');
  });
  on('begin', () => { L.withdraw('end'); });
  on('end', () => { L.withdraw('end'); if (L.on || kept) stop('end'); });
  on('camera', camera => { if (L.on) try { L.look(camera, world.width / world.height); } catch (e) { console.error(e); stop('error'); } });
  on('frame', () => { if (L.on) { try { L.draw(o.hud, o.camera); } catch (e) { console.error(e); } inked = true; } else if (inked) { inked = false; if (!game.started) o.hud?.clear(); } });
  return L;
}
const C0 = { x: 0, y: 0 }, C1 = { x: 0, y: 0 }, C2 = { x: 0, y: 0 }, C3 = { x: 0, y: 0 };
