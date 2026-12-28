// The take-off (round 7): a short film before a flight, drawn by the real game with the flight model standing
// still. The aircraft the player chose stands on its wheels at the land end of the airfield's runway, the engines
// wind up, the brakes come off, it rolls (its own thrust and weight decide how long), the nose comes up near its
// stall speed, it leaves the ground, the legs go up and it climbs away. Then the flight begins exactly where and
// how it would have without the film: everything the film touched in `flight` is put back as it was.
//
// Two halves. plan() is only numbers (the whole path worked out ahead, tools/takeofftest.node.mjs flies it in
// plain Node). Takeoff is the film itself: main.js steps it in place of flight.update(), and lets it place the
// camera. The player does not steer; any press, tap or key ends it (main.js listens and calls skip()).
//
// From the ship (round 13): `game.takeoff.from = 'carrier'`, said before the flight begins and good for that flight only,
// and the film is the catapult's instead (launch() in src/deck.js: `deck` is given to it by src/landing.js, so that nothing of
// the ship is in the way of the title). There the flight is not put back where it was: it goes on from off the ship's bow.
import * as THREE from 'three';

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// The film's own numbers. `push` is how hard the first jet is pushed down the runway (m/s each second; an
// aircraft's own thrust over its mass multiplies it); the nose starts up at `rotateAt` of the stall speed.
export const FILM = {
  stand: 2.4,            // seconds on the brakes while the engines wind up (round 13: long enough to look at him, and at whoever stands there)
  ramp: 0.6,             // seconds for the push to come on as the brakes are let go
  push: 20,
  rotateAt: 0.9,
  noseTime: 0.9,         // seconds for the nose to come up
  nose: 8 * DEG,         // how far it comes up on the runway
  liftAfter: 0.7,        // seconds from the nose starting up to the wheels leaving the ground
  gearAfter: 0.6,        // seconds in the air before the legs are sent up
  gearTime: 2.5,         // seconds the legs take to go: `gear` runs evenly from 1 to 0 (the doors and legs take their turns from that one number)
  climb: 3.1,            // seconds of film after the wheels leave the ground: it ends as the legs are home
  climbTo: 10 * DEG,     // how steeply it is climbing by the end
  inset: 60,             // metres in from the runway's land end to where it stands
  step: 1 / 120,
};

// The lens (degrees of the picture's height) that has something `m` metres across fill `part` of the picture's width at distance d.
export const lensFor = (m, d, part, aspect) => 2 * Math.atan(m / (2 * part * Math.max(0.2, aspect) * Math.max(4, d))) / DEG;

// (a wheel's place: a Vector3, { x, y, z } or [x, y, z])
const wheelsOf = list => (Array.isArray(list) ? list : []).map(p => (Array.isArray(p) ? { y: p[1], z: p[2] } : { y: p?.y, z: p?.z })).filter(p => Number.isFinite(p.y) && Number.isFinite(p.z));

// Which way along the runway the sea lies (the guide says `heading` points the other way; the ground itself is asked when it can be).
export function seaward(base, heightAt) {
  const x0 = base.pos?.x ?? base.x, z0 = base.pos?.z ?? base.z, L = base.length ?? 1000;
  let ux = -Math.cos(base.heading), uz = -Math.sin(base.heading);
  if (typeof heightAt === 'function') {
    const far = L / 2 + 250, a = heightAt(x0 + ux * far, z0 + uz * far), b = heightAt(x0 - ux * far, z0 - uz * far);
    if (Number.isFinite(a) && Number.isFinite(b) && a > b + 1) { ux = -ux; uz = -uz; }
  }
  return { ux, uz };
}
// How an aircraft sits on its wheels: `sit`, nose up or down by whatever its legs make it, and clear(pitch), the height of its middle
// above the ground with the nose `pitch` up and its lowest wheel exactly on the runway. (Null without two wheels at least.)
export function stance(wheels) {
  const W = wheelsOf(wheels);
  if (W.length < 2) return null;
  let front = W[0], back = W[0];
  for (const p of W) { if (p.z < front.z) front = p; if (p.z > back.z) back = p; }
  const sit = back.z - front.z > 0.5 ? Math.atan((front.y - back.y) / (front.z - back.z)) : 0;
  const clear = pitch => { const c = Math.cos(pitch), s = Math.sin(pitch); let low = Infinity; for (const p of W) low = Math.min(low, p.y * c - p.z * s); return -low; };
  return { sit, clear, front, back };
}

// The whole take-off, worked out before it is shown. Give it the airfield (`game.scenery.base`), the aircraft's
// thrust, mass and stall speed (m/s), where its wheels meet the ground (`model.anchors.gear`, in the aircraft's
// own coordinates: up is +y, the nose is toward -z) and, if there is one, the scenery's heightAt (to tell the
// runway's sea end from its land end). Returns null when there is nothing to take off from or on.
export function plan({ base, thrust = 1, mass = 1, stall = 90, wheels, heightAt } = {}) {
  const W = wheelsOf(wheels);
  if (!base || W.length < 2) return null;
  const x0 = base.pos?.x ?? base.x, z0 = base.pos?.z ?? base.z, y0 = base.y ?? base.height ?? base.pos?.y, L = base.length ?? 1000, hdg = base.heading;
  if (![x0, z0, y0, L, hdg].every(Number.isFinite) || L < 700) return null;
  const { ux, uz } = seaward(base, heightAt), { sit, clear, back } = stance(W);

  const F = FILM, ok = (v, d) => (Number.isFinite(v) && v > 0 ? v : d);
  const acc = F.push * clamp(ok(thrust, 1) / ok(mass, 1), 0.5, 1.6), vStall = clamp(ok(stall, 90), 50, 140), vR = F.rotateAt * vStall;
  const vRamp = acc * F.ramp / 2;                                   // the speed when the push is all there
  const brakes = F.stand, rotate = brakes + F.ramp + Math.max(0, vR - vRamp) / acc, lift = rotate + F.liftAfter, gearUp = lift + F.gearAfter, end = lift + F.climb;
  const speedAt = t => { const r = t - brakes; return r <= 0 ? 0 : r < F.ramp ? acc * r * r / (2 * F.ramp) : vRamp + acc * (r - F.ramp); };
  const climbAt = t => F.climbTo * smooth(lift, lift + 1.5, t);     // the flight path's angle above the runway
  const pitchAt = t => sit + F.nose * smooth(rotate, rotate + F.noseTime, t) + 0.6 * climbAt(t);
  // how far along and how far up, summed ahead in small steps (so any frame rate shows the same film)
  const n = Math.ceil(end / F.step) + 2, along = new Float32Array(n), up = new Float32Array(n);
  for (let i = 1; i < n; i++) {
    const tm = (i - 0.5) * F.step, v = speedAt(tm), g = climbAt(tm);
    along[i] = along[i - 1] + v * Math.cos(g) * F.step;
    up[i] = up[i - 1] + v * Math.sin(g) * F.step;
  }
  const alongAt = t => along[Math.min(n - 1, Math.round(t / F.step))], liftAt = alongAt(lift);
  if (liftAt > L - F.inset - 40) return null;                       // (it would run off the end: no film for this one)
  const sx = x0 - ux * (L / 2 - F.inset), sz = z0 - uz * (L / 2 - F.inset), heading = Math.atan2(-ux, -uz);
  // The pictures of it (look() below) and when each gives way to the next: three films that take turns. `films[2]` (round 17) is the short one for whoever loves
  // machines: down by the main wheel as the brakes come off, then a very long lens from the far end through the shaking air, then he goes over our heads. The other two begin on the brakes and then low behind
  // him as the burners light. `films[1]`: past the open door of the third shelter across the runway (u 330, its mouth at v 84: src/base-yard.js), as
  // seen from its back wall, then from the grass as he leaves the ground. `films[0]`: the whole run from the tower. Both end behind him as he climbs.
  const when = s => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (along[m] < s) a = m; else b = m; } return b * F.step; };
  const lit = brakes + 0.3, sheds = ux * Math.cos(hdg) + uz * Math.sin(hdg) < 0 ? 1 : -1, metre = t => L / 2 - F.inset - alongAt(t);      // (which side of him the hangars stand on, 1 his right; where he is in the field's own metres, from the land end)
  let door = null;
  if (L === 1000) for (const [at, from, to] of [[338.5, 352, 272], [321.5, 388, 310]]) {      // (from either corner: how much of the runway shows between the door and the one that lives there)
    const a = Math.max(when(L / 2 - F.inset - from), lit + 1.8), b = Math.min(when(L / 2 - F.inset - to), lift - 0.35, a + 1.7);
    if (b - a > Math.max(0.95, door ? door.b - door.a : 0)) door = { at, a, b, mid: (from + to) / 2 };
  }
  const up1 = door ? door.b : clamp(lift - 0.8, lit + 1.6, lift), off = lift + 1.5;
  let post = metre(up1 + 0.4 * (off - up1)); for (const u of [86, 208, 330]) if (Math.abs(post - u) < 14) post = u - 14;      // (in the grass, not on a shelter's concrete)
  const films = [
    { kinds: ['nose', 'burn', 'tower', 'away'], cuts: [lit, clamp(rotate - 1.4, lit + 2, lit + 3), lift + 0.8] },
    door ? { kinds: ['side', 'burn', 'door', 'grass', 'away'], cuts: [lit, door.a, door.b, off] } : { kinds: ['side', 'burn', 'grass', 'away'], cuts: [lit, up1, off] },
    { kinds: ['wheel', 'haze', 'under', 'away'], cuts: [brakes + 1.15, lift - 0.1, lift + 1.2] },
  ];

  return {
    ux, uz, ground: y0, heading, sit, acc, vStall, brakes, rotate, lift, gearUp, end, start: { x: sx, z: sz }, clear, films, door, post, half: L / 2, sheds, alongAt, main: -back.z,      // (main: how far ahead of his middle the main wheels stand, metres)
    // where it is and what it is doing `t` seconds into the film (written into `out`, nothing is made)
    at(t, out = {}) {
      t = clamp(t, 0, end);
      const f = t / F.step, i = Math.min(n - 2, Math.floor(f)), k = f - i;
      const s = along[i] + (along[i + 1] - along[i]) * k, h = up[i] + (up[i + 1] - up[i]) * k, pitch = pitchAt(t);
      out.t = t; out.along = s; out.up = h;
      out.x = sx + ux * s; out.z = sz + uz * s; out.y = y0 + clear(pitch) + h;
      out.pitch = pitch; out.heading = heading; out.climb = climbAt(t);
      out.speed = speedAt(t);
      out.gear = clamp(1 - (t - gearUp) / F.gearTime, 0, 1);      // (evenly, not a step: a step left the doors to the drawing's own six-second ease)
      // the engines: winding up on the brakes, then everything they have
      out.spool = t < brakes ? 0.5 * smooth(0.2, brakes, t) : 0.5 + 0.5 * smooth(brakes, brakes + 0.5, t);
      out.boost = smooth(brakes - 0.15, brakes + 0.35, t);
      out.stick = 0.55 * smooth(rotate - 0.1, rotate + 0.3, t) - 0.3 * smooth(lift + 0.4, lift + 1.4, t);      // back on the stick to lift the nose, eased off in the climb
      out.phase = t < brakes ? 'stand' : t < rotate ? 'roll' : t < lift ? 'rotate' : 'climb';
      out.done = t >= end;
      return out;
    },
  };
}

// Everything in a flight that is a number, a switch or a vector, kept and given back: the film moves the real
// flight about, and the flight that follows must be the one that would have begun without it.
export function keep(flight) {
  const s = {};
  for (const k of Object.keys(flight)) {
    const v = flight[k];
    if (typeof v === 'number' || typeof v === 'boolean') s[k] = v;
    else if (v && typeof v.clone === 'function' && typeof v.copy === 'function') s[k] = v.clone();
  }
  return s;
}
export function giveBack(flight, s) {
  for (const k in s) { const v = s[k]; if (v && typeof v === 'object') flight[k]?.copy?.(v); else flight[k] = v; }          // (a place it has let go of meanwhile stays let go of: it threw, and what came after it was not given back)
}

// Put the flight where the plan has it at this moment (the flight model itself is not run).
const pathNow = new THREE.Vector3();
export function pose(flight, P, p) {
  flight.pos.set(p.x, p.y, p.z);
  flight.heading = p.heading; flight.pitch = p.pitch; flight.bank = 0;
  flight._sync();
  const c = Math.cos(p.climb);
  flight.path.copy(pathNow.set(P.ux * c, Math.sin(p.climb), P.uz * c));
  flight.aoa = Math.max(0, p.pitch - p.climb);
  flight.speed = p.speed; flight.spool = p.spool; flight.boost = p.boost; flight.gear = p.gear;
  flight.stickX = 0; flight.stickY = p.stick; flight.yawIn = 0; flight.brake = 0; flight.turn = 0; flight.highG = 0;
  flight.g = 1; flight.gSide = 0; flight.buffet = 0; flight.strain = 0; flight.low = 0; flight.sonic = 0; flight.supersonic = false;
  flight.stalled = false; flight.mach = p.speed / 340; flight.agl = p.y - P.ground; flight.accel = p.speed > 0 ? P.acc : 0;
  flight.shift.set(0, 0, 0);
}

export class Takeoff {
  constructor() {
    this.on = false;             // true while the film is showing
    this.t = 0;                  // seconds into it
    this.shot = -1;              // which of its camera shots is up
    this.plan = null;
    this.now = {};               // where the plan has the aircraft this frame
    this.input = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, targetHold: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };      // what the sound takes for the pilot's hands
    this.onCut = null;           // called at every change of shot (the cloud picture starts afresh)
    this.onEnd = null;           // called once as the film ends, with 'end', 'skip' or 'error'
    this.onGear = null;          // called once as the legs start up (main.js plays their sound)
    this._gearSaid = false;
    this._kept = null; this._fresh = false; this._flight = null;
    this._size = { span: 11, length: 16 };
    this._ground = null;
    this.from = null;            // 'carrier': the next flight begins on the ship's catapult
    this.deck = null;            // ({ ship, wheels, stall, size }) => its plan, or null; and what moves meanwhile: onStep(film, dt)
    this.onStep = null;
    this.view = '';              // the view this picture wants the aircraft drawn for ('' : whatever it is)
    this._pads = false;          // a controller's button was down when the film began: it must be let go before it can skip
    this._at = new THREE.Vector3(); this._cam = new THREE.Vector3();
    this.take = 0;               // counts the films: they take turns (plan().films)
    this.haze = 0;               // how much the hot air over the runway shakes this picture (src/jet.js hands it to the last pass)
    this._near = -1;
  }
  // Begin, if there is an airfield and this aircraft has wheels. `o`: { flight, base, heightAt, wheels, size, fly:
  // { thrust, mass } }. Returns true when the film is on; false (and nothing changed) when it cannot be shown.
  start(o) {
    if (this.on) return true;
    try {
      const fl = o.flight;
      this.view = '';
      this.plan = o.plan ?? (o.ship ? this.deck?.({ ship: o.ship, wheels: o.wheels, stall: fl?.stallSpeed, size: o.size }) : plan({ base: o.base, thrust: fl?.tune?.thrust ?? o.fly?.thrust, mass: fl?.tune?.mass ?? o.fly?.mass, stall: fl?.stallSpeed, wheels: o.wheels, heightAt: o.heightAt }));
    } catch (e) { this.plan = null; console.error('No take-off:', e); }
    if (!this.plan || !o.flight) return false;
    this._flight = o.flight; this._ground = typeof o.heightAt === 'function' ? o.heightAt : null;
    if (o.size?.span > 1 && o.size?.length > 1) { this._size.span = o.size.span; this._size.length = o.size.length; }
    this.on = true; this._fresh = true; this._kept = null; this.t = 0; this.shot = -1; this.input.boost = 0; this._gearSaid = false;
    this._pads = true;
    if (this.plan.ship) this.plan.take = ++this.take;
    else {
      // which side to stand on: away from the hangars, so that they are behind him, unless the sun is well round on theirs and he would be a dark shape
      const P = this.plan, sun = o.sun, lit = sun ? (sun.x * -P.uz + sun.z * P.ux) * P.sheds / Math.max(0.1, Math.hypot(sun.x, sun.z)) : 0;
      this._near = lit > 0.5 ? P.sheds : -P.sheds; this._warm = sun ? smooth(0.05, 0.5, sun.y / Math.max(0.1, Math.hypot(sun.x, sun.y, sun.z))) : 0; this.take++;
    }
    return true;
  }
  // One frame of it, in place of flight.update(). The flight as it stood is kept on the first frame, not as the
  // film is asked for: whatever set the flight up as it began (a mission placing the jet) has finished by then.
  step(dt) {
    if (!this.on) return false;
    const fl = this._flight;
    try {
      if (this._fresh) { this._kept = keep(fl); this._fresh = false; this.t = 0; }
      else this.t += dt;
      const p = this.plan.at(this.t, this.now);
      pose(fl, this.plan, p);
      if (this.plan.ship) {
        fl.squat = fl.bar = p.squat; fl.fold = p.fold ?? 0; fl.accel = p.accel; fl.hook = 0; fl.buffet = p.phase === 'roll' ? 0.45 : 0;
        if (p.shot !== this.shot) { this.shot = p.shot; this.view = this.plan.view(p.shot); this.onCut?.(p.shot); }
        if (!this.plan.act) this.onStep?.(this, dt);
      }
      this.input.boost = p.boost > 0.5 ? 1 : 0;
      if (!this._gearSaid && this.t >= this.plan.gearUp) { this._gearSaid = true; try { this.onGear?.(); } catch (e) { console.error(e); } }
      if (p.done) this.finish('end');
    } catch (e) { console.error('The take-off failed:', e); this.finish('error'); }
    return true;
  }
  // No film (switched off, or the same flight begun again a moment later): from the ship the flight begins off her bow all the same.
  offBow(o) {
    try { this.deck?.({ ship: o.ship, wheels: o.wheels, stall: o.flight.stallSpeed, size: o.size })?.leave(o.flight); } catch (e) { console.error(e); }
  }
  // The camera for this frame: calm, close to the ground, as a man with a long lens would stand there, a little unsteady in the hand; what each
  // picture sees is in plan(). `u` and `v` below are the airfield's own metres (src/base.js: the hangars at -v, the sea at +v and at -u).
  look(camera, aspect = 2) {
    if (!this.on || this._fresh) return;
    if (this.plan.ship) { this.haze = 0; this.plan.look(camera, this.now, aspect); return; }
    const P = this.plan, p = this.now, t = this.t, S = this._size, cam = this._cam, at = this._at, near = this._near, film = P.films[this.take % P.films.length], C = film.cuts; this.haze = 0;
    let shot = 0; while (shot < C.length && t >= C[shot]) shot++;
    if (shot !== this.shot) { this.shot = shot; this.onCut?.(shot); }
    const kind = film.kinds[shot], k = shot ? t - C[shot - 1] : t;
    const rx = -P.uz, rz = P.ux, big = Math.max(S.span, S.length);                  // the aircraft's right, flat on the ground
    const wide = 1 / Math.min(1, aspect / 1.5);      // (a tall screen sees less to either side: the lens opens so the aircraft still fits)
    let along, side, high, fov, dy = 0, lead = 0, on = 0, shake = 0;
    if (kind === 'side') {
      // from ahead on the hangars' side, across to him, the open shelter with its lamps, the sea's sky; a slow step along him
      const far = clamp(big / 21.5, 0.72, 1.15) * (1 + 0.2 * (wide - 1));
      along = 17 * far - 0.45 * t; side = P.sheds * (15 * far - 0.15 * t); high = 0.7; dy = 1.0;
      fov = clamp(lensFor(big * 1.2, Math.hypot(along, side), 0.56, aspect), 24, 82);
    } else if (kind === 'nose') {
      // (close, and looking up a little: he stands large against the sky over the hill, not small in front of it)
      along = S.length * 0.5 + big * (0.25 + 0.12 * (wide - 1)) + 5 - 0.35 * t; side = near * (S.span * 0.5 + big * 0.12 + 2.4 - 0.25 * t); high = 0.55; dy = 1.1;
      fov = clamp(lensFor(big * 1.2, Math.hypot(along, side), 0.62, aspect), 24, 82);
    } else if (kind === 'burn') {
      // on the hangars' far side whatever the sun does: he goes away with the sheds and the tower beyond him; the ground shakes as the burners light
      along = -Math.max(S.length * 0.5 + 10, S.span * 1.35 / (2 * Math.tan(39 * DEG) * Math.max(0.2, aspect))) - 0.4 * k; side = -P.sheds * (S.span * 0.5 + 2.4); high = 0.8; dy = 0.5; lead = Math.min(9, 4 + 0.1 * p.along);
      fov = clamp(40 * wide, 40, 78) - 5 * smooth(0.2, 2.6, k); shake = 0.004 * p.boost * clamp(1.4 - (p.along - along) / 90, 0, 1);
    } else if (kind === 'wheel') {
      // on one knee beside the main wheel, a little ahead of it: the leg, the belly, the burners beyond; the brakes come off and it rolls by, close enough to touch
      along = P.main + 4.4; side = near * (4.6 + 0.06 * S.span); high = 0.62; dy = -0.75; shake = 0.006 * p.boost;
      on = P.main - 0.6 - 0.62 * p.along; fov = clamp(40 * wide, 40, 74);
    } else if (kind === 'haze') {
      // from far down the runway through a very long lens, that does not move: he comes straight on, the hills piled up behind him, everything trembling in the warm air
      along = P.alongAt(C[1]) + 165; side = near * 5.5; high = 1.7; dy = 0.35;
      const mid = along - P.alongAt(0.5 * (C[0] + C[1])); fov = clamp(lensFor(big * 1.1, mid, 0.40, aspect), 1.6, 30);
      this.haze = 0.0016 + 0.0042 * (this._warm ?? 0);
    } else if (kind === 'under') {
      // lying in the middle of the runway where he comes off it: he grows, and goes over us
      along = P.alongAt(C[2]) + 1.5 * big + 5; side = near * 1.2; high = 0.9; dy = 0; fov = clamp(26 * wide, 26, 72); shake = 0.003 * smooth(0.5, 1.3, k);
    } else if (kind === 'door') {
      // from the back wall of the shelter, over the wing of the one that lives there: he goes by outside the door
      along = P.half - FILM.inset - P.door.at; side = -P.sheds * 110.4; high = 3.4; dy = 0.4;
      fov = clamp(32 * wide, 32, 62); on = (P.half - FILM.inset - P.door.mid - p.along) * (1 - clamp(0.9 - 0.4 * aspect, 0.12, 0.72));      // (hardly turning after him: he crosses the doorway)
      shake = 0.002 * p.boost;
    } else if (kind === 'grass' || kind === 'tower') {
      along = P.half - FILM.inset;
      if (kind === 'grass') { along -= P.post; side = near === P.sheds ? P.sheds * 38 : -P.sheds * 47; high = 0.6; dy = 0.8; on = 4 - 3 * k; }      // (past him to the hangars and the tower; with the sun behind them, from their side out to the sea)
      else { along -= 62; side = P.sheds * 169.2; high = 24.6; on = 3; }      // (over the lamps on the mast before the tower)
      const reach = Math.hypot(along - p.along, side, high - p.up); fov = clamp(lensFor(kind === 'grass' ? Math.max(big, 11.5) : big, reach, kind === 'grass' ? 0.38 : 0.4, aspect), 5, 62);      // (from the grass a very small one is not followed any closer: the picture spun round)
      if (kind === 'tower') {      // first the whole apron, those who stand on it before him and he beyond them; then the lens draws in on him
        const open = (1 - smooth(0.35, 1.9, k)) * Math.max(0, Math.min(fov * (big < 12 ? 1.9 : 2.8), 42 * wide) - fov); dy -= reach * Math.tan(0.42 * open * DEG); fov += open;
      }
    } else {
      // he climbs away from us, out over the sea, his legs folding: we hardly follow, and the end of the runway stays below him
      const from = P.alongAt(C[C.length - 1]);
      along = from - (S.length * 1.2 + 42) + 0.6 * (p.along - from); side = -S.span * 0.3; high = 1.1;
      fov = clamp(25 * wide, 25, 70) - 4 * smooth(0, 1.6, k); dy = -0.4 - Math.hypot(p.along - along, p.up) * Math.tan(Math.min(0.3 * fov, 8) * DEG) * smooth(-0.8, 0.8, k);
    }
    at.set(p.x + P.ux * on + rx * lead * P.sheds * 0.35, p.y + dy, p.z + P.uz * on + rz * lead * P.sheds * 0.35);
    cam.set(P.start.x + P.ux * along + rx * side, P.ground + high, P.start.z + P.uz * along + rz * side);
    if (this._ground) { const g = this._ground(cam.x, cam.z); if (Number.isFinite(g)) cam.y = Math.max(cam.y, g + Math.min(high, 1.1)); }
    // the hand that holds it: half a hundredth of the picture, slowly; and the engines' shaking, where they are near
    const hand = cam.distanceTo(at) * Math.min(1, fov * DEG), sway = 0.0035 * hand * (Math.sin(1.3 * t + 0.7) + 0.5 * Math.sin(3.1 * t));
    at.y += hand * (0.003 * (Math.sin(1.7 * t) + 0.5 * Math.sin(2.9 * t + 1.3)) + shake * Math.sin(61 * t) * Math.sin(17 * t)); at.x += rx * sway; at.z += rz * sway;
    camera.position.copy(cam);
    camera.up.set(0, 1, 0);
    camera.lookAt(at);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }
  // Any button of any controller, pressed after being let go (the press that began the flight does not end the film).
  padPressed() {
    let down = false;
    try {
      const pads = globalThis.navigator?.getGamepads?.() ?? [];
      for (const pad of pads) if (pad) for (const b of pad.buttons) if (b?.pressed) { down = true; break; }
    } catch (e) { return false; }
    if (this._pads) { if (!down) this._pads = false; return false; }
    return down;
  }
  // A press ends it, from its very first frame (round 8; before the first frame nothing has been moved, and the
  // flight is simply left as it is). The press that began the flight never gets here: main.js listens for presses
  // as they go down, and that one went down before the film was on.
  skip() { if (this.on) this.finish('skip'); }
  // The film is over, however it ended: the flight is as it was before it, with the legs up.
  finish(why = 'end') {
    if (!this.on) return;
    this.on = false; this.shot = -1; this.haze = 0; this.input.boost = 0;
    const fl = this._flight;
    try { if (this._kept && fl) giveBack(fl, this._kept); } catch (e) { console.error(e); }
    this._kept = null;
    if (fl) fl.gear = 0;
    if (fl && this.plan?.ship && why !== 'error') try { this.plan.leave(fl, why === 'skip' ? 0 : this.plan.end); } catch (e) { console.error(e); }
    try { this.onEnd?.(why); } catch (e) { console.error(e); }
  }
}
