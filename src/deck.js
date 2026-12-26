// The ship (round 13): off her deck by the catapult, and back aboard onto a wire. The Morrow herself is src/carrier.js
// (`game.carrier`); this file is only what an aircraft does on her. docs/REPLAY.md, "The ship", has the numbers.
//
// The way in is the landing's own (src/approach.js) with other numbers, shorter and steeper, and another end: no
// easing off over the deck, a wire caught (_roll), or missed and round again (_bolt). The catapult is a plan like the one
// in src/takeoff.js: the whole path worked out from the clock alone, so any frame rate shows the same film.
// Neither makes anything of the ship itself, and both follow her if she moves.
import * as THREE from 'three';
import { stance, lensFor } from './takeoff.js';
import { Approach } from './approach.js';

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Her deck in her own metres (bow -z, starboard +x), the same numbers as DECK in src/carrier-shape.js; `ship.deck` wins if there is one.
export const MORROW = { y: 19, run: { x0: 6, z0: 146, x1: -26.94, z1: -62 }, runHalfWidth: 13, cat: { x: 9, z: -44, end: { x: 9, z: -146 } }, wires: [104, 92, 80, 68], length: 300 };
export const SHIP = {
  out: 2800, again: 1900,        // metres before the aiming point that he begins at, and begins again at
  slope: 3.9 * DEG, from: 90, ref: 0.86, near: 170, flat: true, wide: 13,
  rings: [1800, 1050, 480], ringR: [46, 34, 22],
  stop: 92,                      // metres from the wire to standing still
  look: 3.6,                     // seconds from standing still to the end of it: the hook goes up and the deck crew come
  pay: 150,                      // the same as on land: a third each for speed, line and which wire
};
// What each wire is worth: the third is the one to aim at.
const WIRE = [0.5, 0.8, 1, 0.75];
// (as EASE on land; ramp: how far below the deck, in metres, he may come over the stern and get away with it)
export const SHIP_EASE = {
  easy: { line: 1, help: 1, cushion: 0, fast: 0, slow: 8, side: 45, hard: 9.5, crash: 15, ramp: 7, grace: 14, wind: 0, rough: 0 },
  normal: { line: 0.35, help: 0.4, cushion: 0, fast: 3, slow: 12, side: 75, high: 10, hard: 8.5, crash: 13, ramp: 3.5, grace: 3, wind: 0, rough: 0.35 },
  hard: { line: 0, help: 0, cushion: 0, fast: 8, slow: 16, side: 130, high: -16, hard: 7.5, crash: 11, ramp: 1.2, grace: 0, wind: 2, rough: 0.8 },
};
export const deckOf = ship => ({ ...MORROW, ...(ship?.deck ?? {}) });

// Her landing deck as a runway: the same shape as way() in src/landing.js gives, and follow() brings it along with her.
export function deckWay(ship, hook = 6.5) {
  if (!ship?.on || !ship.pos || !Number.isFinite(ship.heading)) return null;
  const D = deckOf(ship), R = D.run, lx = R.x1 - R.x0, lz = R.z1 - R.z0, L = Math.hypot(lx, lz), k = L / Math.abs(lz);
  const W = {
    ship, half: L / 2, hook, wide: D.runHalfWidth ?? 13, lip: (D.length / 2 - R.z0) * k, wires: D.wires.map(z => (R.z0 - z) * k),      // (along the run from where it starts, over the stern)
    x: 0, y: 0, z: 0, dx: 0, dz: 0, rx: 0, rz: 0, heading: 0, aim: 0,
    follow() {
      const h = ship.heading, fx = -Math.sin(h), fz = -Math.cos(h), sx = -fz, sz = fx, mx = (R.x0 + R.x1) / 2, mz = (R.z0 + R.z1) / 2;
      W.x = ship.pos.x + sx * mx - fx * mz; W.z = ship.pos.z + sz * mx - fz * mz; W.y = (ship.pos.y || 0) + D.y;
      W.dx = (sx * lx - fx * lz) / L; W.dz = (sz * lx - fz * lz) / L; W.rx = -W.dz; W.rz = W.dx; W.heading = Math.atan2(-W.dx, -W.dz);
      return W;
    },
  };
  W.aim = (W.wires[1] + W.wires[2]) / 2 + hook - W.half;      // (so that the hook meets the deck between the second wire and the third)
  return W.follow();
}

export function wireMarks({ off, side, wire, E, sink, gos = 0 }) {
  const third = SHIP.pay / 3, part = (x, full, none) => Math.round(third * clamp((none - x) / (none - full), 0, 1));
  const speed = part(Math.abs(off), 5, 22), line = part(Math.abs(side), 2, 11), soft = Math.round(third * WIRE[wire] * (sink > E.hard ? 0.6 : 1)), less = 15 * Math.min(4, gos);
  const total = clamp(speed + line + soft - less, 20, SHIP.pay), k = total / SHIP.pay;
  return { speed, line, soft, less, total, wire: wire + 1, name: k >= 0.86 ? 'Clean trap' : k >= 0.6 ? 'Good trap' : k >= 0.35 ? 'Aboard safely' : 'Rough trap', sink, off, side };
}

export class DeckApproach extends Approach {
  constructor(o) { super(o, SHIP, SHIP_EASE); this.deck = true; this.over = clamp(o.way.ship.speed || 0, 0, 16); }
  begin(side, out) { super.begin(side, out); this.h += (this.E.high ?? 0) * (side < 0 ? -1 : 1); this.hook = 1; this.squat = 0; this.wire = -1; this.caught = 0; this.stopped = 0; this.back = 0; this.fold = 0; }
  // how far along the run his wheels are, from its beginning at the stern
  get along() { return this.u + this.way.half; }
  _meet(was) {
    const W = this.way, E = this.E, a = this.along, side = Math.abs(this.v);
    // over the stern below the deck: a little too low and the wheels just catch the edge; far too low is the end of it
    if (a > -W.lip && was + W.half <= -W.lip && this.h < 0 && side < 34) { if (this.h < -E.ramp) return this._crash('ramp'); this.h = 0; }
    if (a <= -W.lip || a > 2 * W.half + 40 || side > 30) {
      if (a > 90 && a < 146 && this.v > 30 && this.v < 50 && this.h < 42) return this._crash('hard');      // (her island)
      if (this.h > -W.y) return a > 2 * W.half + 40 ? this._bolt('over') : '';
      this.h = -W.y; return this._crash('sea');
    }
    if (this.h <= 0) {
      this.h = 0;
      const s = this.sink, n = W.wires.length - 1, at = a - W.hook;
      const wire = at > W.wires[n] && at <= W.wires[n] + E.grace ? n : W.wires.findIndex(w => w >= at);      // (a little too long still gets the last one)
      if (s > E.crash || Math.abs(this.bank) > 28 * DEG) return this._crash('hard');
      if (wire < 0 || side > W.wide - 1 || Math.abs(this.psi) > 14 * DEG) return this._bolt(wire < 0 ? 'long' : 'wide');
      this.wire = wire; this._touch(s);
      return 'touch';
    }
    return a > W.wires[W.wires.length - 1] + W.hook + 40 ? this._bolt('over') : '';
  }
  _touch(s) {
    super._touch(s);
    this.marks = wireMarks({ off: this.spd - this.ref, side: this.v, wire: this.wire, E: this.E, sink: s, gos: this.gos });
  }
  // missed: everything the engines have, off the end of the deck, and round again
  _bolt(why) { this.phase = 'bolt'; this.said = why; this.since = 0; this.touched = this.h <= 0; if (this.touched) this.gam = 0; return 'bolter'; }
  step(dt, x = 0, y = 0, boost = 0, brake = 0, yaw = 0) {
    if (this.phase !== 'bolt') return super.step(dt, x, y, boost, brake, yaw);
    this.t += dt; this.since += dt;
    const t = this.since, before = this.spd, off = this.h > 0.3 || this.along > 2 * this.way.half;
    this.push += (1 - this.push) * ease(dt, 5); this.brake *= 1 - ease(dt, 6); this.cx *= 1 - ease(dt, 4); this.cy += ((off ? 0.4 : 0.2) - this.cy) * ease(dt, 4);
    this.spd += 15 * smooth(0, 0.5, t) * dt; this.acc = (this.spd - before) / dt;
    if (off) { this.left ??= t; this.gam += ((t - this.left < 0.45 && this.touched ? -1.8 : 8) * DEG - this.gam) * ease(dt, 1.8); } else { this.left = undefined; this.gam = 0; }
    this.psi *= 1 - ease(dt, 1.5); this.bank *= 1 - ease(dt, 3);
    const go = this.spd - this.over;
    this.u += go * Math.cos(this.gam) * dt; this.v += go * Math.sin(this.psi) * dt; this.h = Math.max(off ? -9 : 0, this.h + go * Math.sin(this.gam) * dt);
    this.pitch += (Math.max(this.stance.sit + 4 * DEG, this.gam + 7 * DEG) - this.pitch) * ease(dt, 3);
    return t > 4.2 ? 'late' : '';
  }
  // the wire: he runs on until the hook has it, then it stops him in SHIP.stop metres, gives a little, and lets go
  _roll(dt) {
    const t = this.since, W = this.way, before = this.spd;
    let go = this.spd - this.over, news = '';
    if (!this.caught) { if (this.along - W.hook >= W.wires[this.wire]) { this.caught = t; this.catchGo = go; news = 'wire'; } }
    else if (!this.stopped) {
      go = Math.max(0, go - this.catchGo * this.catchGo / (2 * (SHIP.stop - 4)) * smooth(0, 0.16, t - this.caught) * dt);
      if (!go) { this.stopped = t; news = 'stopped'; }
    }
    this.spd = go + this.over; this.acc = (this.spd - before) / dt;
    this.push += ((this.stopped ? 0 : 0.7) - this.push) * ease(dt, 5); this.brake = 0; this.cx *= 1 - ease(dt, 4);
    this.v += Math.sin(this.psi) * go * dt; this.u += go * dt; this.h = 0;
    if (this.stopped) { const b = 1.7 * smooth(0.1, 1.5, t - this.stopped); this.u -= b - this.back; this.back = b; this.hook = 1 - smooth(0.9, 1.7, t - this.stopped); this.fold = smooth(0.8, 2.4, t - this.stopped); }          // (and his outer wings fold, if they do: `flight.fold`)
    this.psi *= 1 - ease(dt, 3); this.bank *= 1 - ease(dt, 8);
    this.squat = this.caught ? smooth(0, 0.35, t - this.caught) * (this.stopped ? 1 - smooth(0, 0.4, t - this.stopped) : 1) : 0;
    this.pitch = this.touchPitch + (this.stance.sit - this.touchPitch) * smooth(0.05, 0.5, t);
    if (!news && !this.nose && t > 0.45) { this.nose = true; news = 'nose'; }
    if (this.stopped && t > this.stopped + SHIP.look) { this.phase = 'done'; return 'done'; }
    return news;
  }
  pose(f) {
    super.pose(f);
    if (this.phase === 'bolt') { f.spool = Math.max(0.3, this.push); f.boost = smooth(0.35, 0.8, this.push); f.stickY = this.cy; }
    else if (this.phase === 'roll' || this.phase === 'done') { f.spool = 0.2 + 0.7 * this.push; f.boost = 0; f.buffet = this.caught && !this.stopped ? 0.5 : 0; }
    f.hook = this.hook; f.squat = this.squat; f.fold = this.fold; f.agl = this.h + this.way.y;
    return f;
  }
}

// ---- the picture on deck once he is aboard
const AT = new THREE.Vector3(), P = new THREE.Vector3();
const spot = (W, u, v, h, out) => out.set(W.x + W.dx * u + W.rx * v, W.y + h, W.z + W.dz * u + W.rz * v);
// How far on along the run the first of them stands: a little past where he comes down, but short of the aircraft parked at her port edge.
export const besideWires = (W, u) => Math.min(u + 24, 88 - W.half);
// A place in the ship's own metres (x to starboard, y above the sea, z toward the stern), where she is now.
export function aboard(ship, x, y, z, out) { const fx = -Math.sin(ship.heading), fz = -Math.cos(ship.heading); return out.set(ship.pos.x - fz * x - fx * z, (ship.pos.y || 0) + y, ship.pos.z + fx * x - fz * z); }
// Behind the landing officers on their platform by the wires, over the screen that keeps the wind off them, looking up the slope past them as he comes in (the replay uses it).
export const OFFICERS = [-33.6, 22.3, 82];
// The deck trembles under a camera that stands on it (`ship.close.shake`, 0 to 1): 1.2 cm and 0.15 degrees at the most, in his seat; k: how much of it.
function tremble(ship, camera, t, k = 1) {
  const s = (ship.close?.shake || 0) * k; if (!(s > 0.01)) return;
  camera.position.y += 0.012 * s * Math.sin(t * 131); camera.rotateX(0.0026 * s * Math.sin(t * 97 + 1)); camera.rotateZ(0.0016 * s * Math.sin(t * 113)); camera.updateMatrixWorld();
}
// From the port edge of the deck as he comes in over the wires, then from close ahead as the wire stops him, then from the foot of
// her island as he stands there and the crew run in. Returns which of the three.
export function trapLook(A, f, camera, aspect, size, lens = 1) {
  if (A.stopped && A.since > A.stopped + 0.9) {
    aboard(A.way.ship, 12, 20.7, 30, camera.position); AT.copy(f.pos); AT.y += 1;
    return aim(camera, lensFor(Math.max(size.length, size.span) * 1.2, camera.position.distanceTo(AT), 0.42, aspect), 3);
  }
  const W = A.way, late = A.caught && A.since > A.caught + 1.35, wire = W.wires[Math.max(0, A.wire)] - W.half;
  let fov;
  AT.copy(f.pos);
  if (!late) {
    const up = aspect < 1; spot(W, besideWires(W, A.touchU), -(W.wide + (up ? 17 : 5)), up ? 3 : 1.9, camera.position); AT.y -= 0.5;      // (upright it stands further off, so that he is whole as he goes by)
    fov = clamp(2 * Math.atan(size.length * Math.max(0.6, 0.85 / aspect) / Math.max(10, camera.position.distanceTo(AT))) / DEG, 16, 80);
  } else {
    const stop = wire + W.hook + SHIP.stop, t = A.since - A.caught - 1.35;
    spot(W, stop + size.length * 0.5 + 9 + 5 * lens + 0.5 * t, -5.5 - 0.5 * t, 1.6, camera.position); AT.y -= 0.7; AT.addScaledVector(f.path, -2); fov = clamp(35 * lens, 30, 78);
  }
  aim(camera, fov, 0); tremble(W.ship, camera, A.since, 0.5);
  return late ? 2 : 1;
}
function aim(camera, fov, n) {
  camera.up.set(0, 1, 0); camera.lookAt(AT);
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
  return n;
}
// The wire he has caught runs out behind him in a V (the ship draws it: `ship.hold`), until the hook lets it go.
export function holdWire(A) {
  const ship = A.way.ship, on = A.caught > 0 && A.hook > 0.35 && (A.phase === 'roll' || A.phase === 'done');
  ship.hold?.(on ? A.wire : -1, on ? spot(A.way, A.u - A.way.hook, A.v, 0.14, P) : undefined);
}

// ---- the catapult
export const CAT = {
  down: 0.35, tight: 0.85,       // the shuttle takes up the slack: the nose goes down
  burn: 1.5,                     // the burner lights
  nod: 2.3,                      // the nose dips the rest of the way: he is ready
  go: 2.95, stroke: 2.15,        // and off he goes, two seconds down the deck
  climb: 3.4,                    // seconds of film after the bow
  nose: 9 * DEG, sink: 2.6 * DEG, up: 9 * DEG,
  step: 1 / 120,
};
// (round 16: an aircraft whose outer wings fold, `size.folds`, is found with them on their way down: all of it a little later for him)
const SPREAD = 2.3;
export function launch({ ship, wheels, stall = 90, size } = {}) {
  const st = stance(wheels);
  if (!st || !ship?.on || !ship.pos || !Number.isFinite(ship.heading)) return null;
  const lead = size?.folds ? SPREAD : 0, foldAt = t => (lead ? 1 - smooth(-0.7, lead - 0.1, t) : 0), C = lead ? { ...CAT, ...Object.fromEntries(['down', 'tight', 'burn', 'nod', 'go'].map(k => [k, CAT[k] + lead])) } : CAT;
  const D = deckOf(ship), len = Math.hypot(D.cat.end.x - D.cat.x, D.cat.end.z - D.cat.z), acc = 2 * len / (C.stroke * C.stroke), v1 = acc * C.stroke;
  const over = C.go + C.stroke, end = over + C.climb, gearUp = over + 1.2;
  const speedAt = t => (t < C.go ? 0 : t < over ? acc * (t - C.go) : v1 + 15 * (t - over));
  const climbAt = t => -C.sink * smooth(over, over + 0.45, t) * (1 - smooth(over + 0.5, over + 1.2, t)) + C.up * smooth(over + 0.7, over + 2.4, t);
  const squatAt = t => (0.72 * smooth(C.down, C.tight, t) + 0.28 * smooth(C.nod, C.nod + 0.25, t)) * (1 - smooth(over - 0.02, over + 0.16, t));      // (`flight.squat`: src/jet.js leans the aircraft on its shortened nose leg)
  const pitchAt = t => st.sit + C.nose * smooth(over + 0.02, over + 1, t) + 0.5 * Math.max(0, climbAt(t));
  const n = Math.ceil((end - over) / C.step) + 2, along = new Float32Array(n), up = new Float32Array(n);
  along[0] = len;
  for (let i = 1; i < n; i++) { const tm = over + (i - 0.5) * C.step, v = speedAt(tm), g = climbAt(tm); along[i] = along[i - 1] + v * Math.cos(g) * C.step; up[i] = up[i - 1] + v * Math.sin(g) * C.step; }
  const L = { span: 11, length: 16, ...size }, big = Math.max(L.span, L.length), bow = D.length / 2 - Math.abs(D.cat.z);      // (metres from where he stands to the bow)
  // when each of the four pictures gives way to the next: the nose and the crew, from beside as the burner lights and he goes, his seat, away
  const cuts = [1.75 + lead, C.go + 0.6, over + 0.3], ahead = along[Math.min(n - 1, Math.round((end - over) / C.step))] + 75;
  const plan = {
    ship, end, over, gearUp, go: C.go, bow, len, vEnd: speedAt(end), sit: st.sit, clear: st.clear, ux: 0, uz: 0, ground: 0, heading: 0, acc, start: { x: 0, z: 0 }, cuts, take: 1,
    follow() {
      const h = ship.heading, fx = -Math.sin(h), fz = -Math.cos(h);
      plan.ux = fx; plan.uz = fz; plan.heading = h; plan.ground = (ship.pos.y || 0) + D.y;
      plan.start.x = ship.pos.x - fz * D.cat.x - fx * D.cat.z; plan.start.z = ship.pos.z + fx * D.cat.x - fz * D.cat.z;
    },
    at(t, out = {}) {
      t = clamp(t, 0, end); plan.follow();
      let s = 0, h = 0;
      if (t >= over) { const f = (t - over) / C.step, i = Math.min(n - 2, Math.floor(f)), k = f - i; s = along[i] + (along[i + 1] - along[i]) * k; h = up[i] + (up[i + 1] - up[i]) * k; }
      else if (t > C.go) s = acc * (t - C.go) * (t - C.go) / 2;
      out.t = t; out.along = s; out.up = h; out.pitch = pitchAt(t); out.heading = plan.heading; out.climb = climbAt(t); out.speed = speedAt(t);
      out.x = plan.start.x + plan.ux * s; out.z = plan.start.z + plan.uz * s; out.y = plan.ground + st.clear(out.pitch) + h;
      out.squat = squatAt(t); out.fold = foldAt(t); out.gear = clamp(1 - (t - gearUp) / 2.5, 0, 1);
      out.spool = 0.35 + 0.65 * smooth(0.3, C.burn + 0.4, t); out.boost = smooth(C.burn, C.burn + 0.45, t);
      out.accel = t >= C.go && t < over ? acc : t >= over ? 15 : 0;
      out.stick = 0.4 * smooth(over, over + 0.4, t) - 0.25 * smooth(over + 1, over + 2, t);
      out.phase = t < C.go ? 'stand' : t < over ? 'roll' : 'climb'; out.done = t >= end;
      out.shot = t < cuts[0] ? 0 : t < cuts[1] ? 1 : t < cuts[2] ? 2 : 3;
      return out;
    },
    // which view the aircraft is drawn for in this picture (his own seat, or from outside)
    view: shot => (shot === 2 ? 'cockpit' : 'chase'),
    look(camera, p, aspect = 2) {
      if (p.shot === 2) { tremble(ship, camera, p.t); return; }      // (his own head: the game's usual camera)
      let a, side, high, fov;
      AT.set(p.x, p.y, p.z);
      if (p.shot === 0) {                        // low on the deck ahead of him, a little to port: her island behind, drifting slowly in
        a = L.length * 0.5 + big * (0.25 + 0.12 * (1 / Math.min(1, aspect / 1.5) - 1)) + 5 - 0.4 * p.t; side = -(L.span * 0.5 + big * 0.12 + 2.4 - 0.25 * p.t); high = 0.7; AT.y += 0.9; fov = clamp(lensFor(big * 1.2, Math.hypot(a, side), 0.62, aspect), 24, 82);
      } else if (p.shot === 1) {                 // beside and a little behind, where the man who sends him off kneels: the burner, and away down the deck
        const k = p.t - cuts[0], d = Math.max(L.span * 0.5 + 9, big * 1.15 / (2 * Math.tan(36 * DEG) * Math.max(0.2, aspect)));
        a = -L.length * 0.2 - 0.3 * k; side = -Math.min(d, 34); high = 0.85; AT.y += 0.9; fov = clamp(lensFor(big * 1.05, Math.hypot(p.along - a, side), 0.55, aspect), 14, 78);
      } else if (plan.take % 2) {                // from low over the sea far ahead: he comes at us off the bow, she stands behind him
        a = ahead; side = -38; high = -6; fov = clamp(lensFor(big, Math.hypot(a - p.along, side), 0.4, aspect), 5, 50);
      } else {                                   // or from the deck by the bow, looking after him: he sinks past the edge, and climbs away
        a = bow - 14; side = -14; high = 1.3; fov = clamp(lensFor(big, Math.hypot(a - p.along, side), 0.3, aspect), 15, 60);
      }
      const rx = -plan.uz, rz = plan.ux;
      camera.position.set(plan.start.x + plan.ux * a + rx * side, plan.ground + high, plan.start.z + plan.uz * a + rz * side);
      aim(camera, fov, 0); if (p.shot < 2) tremble(ship, camera, p.t, 0.5);
    },
    // The flight goes on from here (played out, skipped, or no film at all): off the bow and climbing, fast enough to fight.
    leave(f, t = end) {
      const p = plan.at(Math.max(t, over + 1.6), {});
      f.pos.set(p.x, Math.max(p.y, plan.ground + 25), p.z); f.heading = p.heading; f.pitch = C.up; f.bank = 0; f._sync();
      f.path.copy(f.forward); f.speed = Math.max(p.speed, 1.6 * (stall || 90)); f.spool = 1; f.gear = 0; f.hook = 0; f.squat = f.bar = f.fold = 0;
    },
  };
  plan.follow();
  return plan;
}

// Where she can lie for a free flight: about `ahead` metres on, over deep water with room behind her to come in and room ahead of her to leave.
export function berth(from, heading, heightAt, ahead = 6000) {
  const wet = (x, z) => { const g = heightAt?.(x, z); return !(g > 0.5); };
  for (const far of [ahead, ahead * 1.6, ahead * 2.4]) for (let i = 0; i < 24; i++) {
    const h = heading + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 15 * DEG, x = from.x - Math.sin(h) * far, z = from.z - Math.cos(h) * far;
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.57, -1.57, 3.14]) {
      const c = h + turn; let ok = true;
      for (let d = -3600; d <= 4200 && ok; d += 200) ok = wet(x - Math.sin(c) * d, z - Math.cos(c) * d) && (Math.abs(d) > 1200 || wet(x - Math.sin(c) * d + Math.cos(c) * 400, z - Math.cos(c) * d - Math.sin(c) * 400) && wet(x - Math.sin(c) * d - Math.cos(c) * 400, z - Math.cos(c) * d + Math.sin(c) * 400));
      if (ok) return { x, z, heading: Math.atan2(Math.sin(c), Math.cos(c)) };
    }
  }
  return null;
}
