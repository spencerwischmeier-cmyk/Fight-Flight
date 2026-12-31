// How the jet flies, and how the camera follows it.
//
// The handling follows Ace Combat 7. Its two control schemes are both here:
//   Standard - stick left/right turns the jet, which banks itself and levels out when the stick is let go;
//   Expert   - stick left/right only rolls, and you turn by rolling over and pulling.
// In both, stick back/forward pitches about the wings with no limit, so holding it back flies a full loop.
// Also as in that game: R2/L2 are throttle and air brake, L1/R1 yaw, L1+R1 together level the jet out,
// both throttle controls held in a turn make a high-G turn (tighter, but it eats speed), and letting the
// speed fall too far stalls the jet: the nose drops until it has flying speed again.
//
// The jet has weight. It does not snap to what the stick asks: its turning builds up and fades away over a
// fraction of a second, and the helpers (banking into a turn, levelling out) ease in and out rather than
// switching on and off.
//
// And it has energy (docs/FEEL.md has every number). The engine spools up rather than switching on. A hard turn
// scrubs speed off, and without the throttle it comes back slowly. The jet does not go exactly where its nose
// points: the flight path follows the nose a moment behind, so in a hard pull the nose leads and the jet slides
// a little before it bites. A heavier aircraft does all of this more slowly. None of it takes the controls away:
// the stick still places the nose, loops still go right round.
import * as THREE from 'three';
import { WORLD } from './textures.js';
import { reach } from './reach.js';
export { reach };
// (the first jet's own eye, as jet-shape.js has it: written out here so that the title does not wait for that aircraft's 36 KB; smoothtest compares)
const EYE = new THREE.Vector3(0, 0.84, -5.15);

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Past 9 G (and below -2) the figure climbs at well under half the rate: the hardest high-G turn at top speed reads
// about 10, as an airframe pulled past its limit would, not 12; pushing right over reads -3.6, not -5.
const knee = g => (g > 9 ? 9 + (g - 9) * 0.4 : g < -2 ? -2 + (g + 2) * 0.5 : g);

// speeds, metres per second
export const CRUISE = 260;      // throttle left alone
export const BOOST = 500;       // throttle held
export const STALL = 90;        // below this the wings stop flying
const BRAKE_TO = 100, V_MIN = 55, V_MAX = 525;      // the air brake alone stops just short of a stall in level flight
// what moves the speed, metres per second each second
// (COAST: with the throttle let go the jet keeps its speed for a while; the air brake is what stops it quickly.
// TURN_DRAG: a hard turn held at cruise settles near 190 m/s, about where the jet turns best.)
const THRUST = 60, IDLE = 12, AIR_BRAKE = 52, COAST = 26, TURN_DRAG = 22, HIGH_G_DRAG = 58, GRAVITY = 9.81 * 1.9;
const SPOOL_UP = 2.4, SPOOL_DOWN = 3.2;            // how fast the engine winds up and down, per second (a light jet's; heavier is slower)
const SLIDE = 8;                                   // how far the path trails the nose in a turn (the rate of turn over this), and how fast it catches up with anything else, per second, at speed
// Fluid, not sluggish (round 5). Two things keep the weight from being felt as delay.
// LEAD: the nose answers the stick ahead of the turn. As the pull builds, the nose is swung on by the angle the
// flight path will trail it by (rate / SLIDE), and it gives that angle back as the stick is eased. So the nose
// moves at once, the path comes round as promptly as the nose itself did before round 4, and the slide is still
// there to see: a real aircraft does the same (the nose comes up, the wing bites, then the path bends).
// KICK: the afterburner lights with a kick. The engine still winds up, but four fifths of the push is there a
// quarter of a second after the press; it is the last fifth that takes its time.
const LEAD = 1, LEAD_RATE = 14, KICK = 4;
// G, as the display and the pilot's body have it. This is an arcade jet: it turns about three times as hard as a
// real one could, so the true figure would read 20. G_FEEL scales it to what the same manoeuvre reads in a real
// cockpit: about 6 in a full pull at cruise, 9 in a high-G turn.
const G_FEEL = 0.33;
// how fast the nose can be moved
const PITCH_RATE = 54 * DEG, ROLL_RATE = 200 * DEG, YAW_RATE = 13 * DEG, BANK = 70 * DEG;
const FLOOR = 40, CEILING = 9300;
// How low he may go (flight.floor): metres of his jet's middle over what is under it. The floor in force moves between one place's and the next's at a walk, so the jet is lifted over a wood before it gets there and
// is never thrown upward. Above LOW_LOOK nothing is asked. FLOOR is the most it ever is.
// (Dec 30: "I need to be able to get closer to objects before it registers as me hitting the object." It was 40 m over all land and anywhere near a ship, 15 over the sea, 14 over a river. The jet's belly is two
// metres under its middle. Now: as low as bare ground allows, and over what stands there (trees, houses, a ship's hull right under or before him: flight.stands, flight.crowded) as high as that is, never more than FLOOR.)
export const SEA_FLOOR = 8, LAND_FLOOR = 12, RIVER_FLOOR = 9;
// Does the cockpit voice say "altitude"? (round 8: by the floor in force.) Over land, under 110 m, as it always
// was. On a low pass over open water the floor is 15 m and flying level just above it is what the pilot means to
// do: there it is only said under 41 m and still sinking. `y` and `floor` in metres, `sink` in m/s downward.
export const lowCall = (y, floor = LAND_FLOOR, sink = 0) => y < 2.75 * floor && (floor >= FLOOR - 1 || sink > 2);
const SHORE = 0.5, LOW_LOOK = 130, FLOOR_UP = 55, FLOOR_DOWN = 14;      // (metres; the last two metres a second)
// The camera outside the jet never goes under the water or into the ground: below CAM_KNEE metres above it the
// camera is eased up, and it is never lower than CAM_LOW.
const CAM_LOW = 3, CAM_KNEE = 11;
// How quickly the jet answers the stick, per second (bigger is snappier): about 1/ANSWER seconds to get most of
// the way there. It is a little quicker to stop a movement than to start one, so the nose can still be placed.
// (round 10: pitch 7.5 to 8.5, turn 6 to 7.5; and in Standard the wings go over ahead of the turn, `bank`, where they
// used to trail it: the roll into a turn is what the eye reads as "it heard me". LEAN: how briskly they get there.)
const ANSWER = { pitch: 8.5, turn: 7.5, roll: 11, yaw: 5, bank: 13, stop: 1.35 };
const LEAN = 6.2;
// A storm's gusts (flight.gust, set by main.js from the scenery: k 0 to 1 and the way it pushes) carry the jet
// along and rock it. Felt, never fought: the rocking always comes back to nothing by itself, the nose moves less than
// half a degree, and the push is a sideways drift that leaves the heading alone.
// THE SNAP TURN (round 20). Under 400 knots, throttle and brake squeezed together with the stick hard over make the wings let
// go: for a second the nose whips round the way the stick points while the jet slides on the way it was going, and then the
// path comes after it. It turns the jet about in half the time of the hardest turn there is, and costs most of its speed.
// It is always asked for: the two controls have to come together below that speed (going into it from a high-G turn that
// has slowed down does nothing), with the stick well over within `ask` seconds of it. Nobody stalls out of one: for `free` seconds
// after it the engines hold the jet up. Jet pipes that steer (tune.vector) throw it further round.
export const SNAP = {
  below: 205.8, soon: 14, stick: 0.7, ask: 0.5,   // m/s (400 knots), and how much too early it may be asked for; how far over the stick has to be; s
  last: 1.05, rate: 104 * DEG, jets: 46 * DEG,   // s at the most; how fast the nose goes on top of its usual turn, and with jets that steer it
  most: 112 * DEG, drift: 0.72,                  // how far the nose may get from the way the jet is going; how much of its grip on the air the path loses meanwhile
  scrub: 74, low: 1.08,                          // speed lost, m/s each second; never below this times the stall speed
  high: 110,                                     // m over the sea or the land at the least: lower, and between the gorge's walls, the path is what has to turn, and it is a high-G turn as ever
  free: 2.6, again: 3.5, g: 4.2,                 // s without a stall after it; s before the next; what it adds to the G on the display
};
const GUST = { push: 16, roll: 3.4 * DEG, pitch: 0.42 * DEG, yaw: 0.3 * DEG };

// ---- UPGRADES. The engine and agility lines bought in the hangar (src/upgrades.js) change these numbers and
// nothing else in the flying. Each list runs from level 0 to level 3, and level 0 multiplies by exactly 1, so a
// jet with no upgrades flies precisely as it always has (tools/flighttest.mjs checks both ends).
export const ENGINE = {
  top: [1, 1.04, 1.08, 1.12],          // top speed with the throttle held
  thrust: [1, 1.15, 1.3, 1.45],        // how hard the engine pushes to get there
};
export const AGILITY = {
  turn: [1, 1.05, 1.1, 1.15],          // how fast the nose comes round, up and down and in a turn
  roll: [1, 1.08, 1.16, 1.24],         // how fast it rolls (Expert), and how briskly it banks into a turn (Standard)
};
const level = n => (Number.isInteger(n) && n > 0 ? Math.min(n, 3) : 0);

// The jet turns tightest at middling speed: wide when fast, mushy near the stall.
// (st: the airframe's stall number; a jet that must be kept fast goes mushy sooner)
// (jets: the share of the steering its jet pipes do, 0 on an ordinary aircraft. They push whatever the speed, so what the
// wings lose near the stall they give back, up to four fifths of it.)
function agility(v, st = 1, jets = 0) {
  let slow = 0.22 + 0.78 * smooth(60 * st, 150 * st, v);
  slow += (1 - slow) * 0.8 * jets;
  const fast = Math.pow(Math.min(1, 185 / Math.max(v, 185)), 0.72);
  return slow * fast;
}

export class Flight {
  constructor(start = {}) {
    this.pos = new THREE.Vector3(...(start.pos ?? [25600, 3000, 38400]));
    this.quat = new THREE.Quaternion();
    this.forward = new THREE.Vector3(0, 0, -1);
    this.up = new THREE.Vector3(0, 1, 0);
    this.right = new THREE.Vector3(1, 0, 0);
    // read off the attitude every frame, for the display and for anything that needs "which way is level"
    this.heading = (start.hdg ?? -20) * DEG;     // turning right makes this smaller
    this.pitch = (start.pitch ?? 1) * DEG;       // nose above the horizon is positive
    this.bank = 0;                               // right wing down is positive; 180 degrees is upside down
    this.speed = CRUISE;
    this.assist = true;                          // true: Standard controls, false: Expert
    this.invert = false;
    this.stalled = false; this.stallTime = 0;
    this.highG = 0;                              // 0..1, eased
    this.snap = 0;                               // the snap turn, 0..1, eased (see SNAP): for the camera, the display, the hands
    this.snapping = false;                       // ...the nose is being thrown round just now
    this.snaps = 0;                              // how many there have been
    this._sn = { t: 0, ask: 0, was: false, free: 0, rest: 0, held: false };      // seconds into it, left to ask for it in, both controls held last time, no stall yet, before the next; still held since the last one
    this.boost = 0;                              // 0..1, eased, for flames and camera
    this.turn = 0;                               // how hard the jet is being pulled around, 0 to about 1.3
    this.stickX = 0; this.stickY = 0;            // eased copies of the stick, for control surfaces
    this.cx = 0; this.cy = 0; this.cyaw = 0;     // what the jet is really doing about the stick: these follow it a moment behind
    this.cb = 0;                                 // the bank being asked for: quicker than the turn itself (Standard)
    this.gust = null;                            // the storm's wind, or null (see GUST)
    this.air = null;                             // the air of high mountains, or null (src/high-air.js): wind over the ridges, and wider turns high up
    this.rockT = 0; this.rock = [0, 0, 0];       // how far a gust has the jet rocked just now: roll, pitch, yaw (radians)
    this.leadP = 0; this.leadT = 0;              // how far the nose has been swung ahead of the turn, up and round (radians; see LEAD)
    this.shift = new THREE.Vector3();            // set when the world wraps, so trails can follow
    // what the jet is touching this step, when flight.walls held it off sheer rock (src/scrape.js reads it): the way out of the
    // rock (a unit vector), how straight into it the jet was going (0 along it, 1 head on), and where and which way that was
    this.wet = null;                             // (x, z): is that a river's water, between its trees? (src/river-run.js; null: there are none)
    this.rocky = false;                          // between the gorge's walls (main.js looks ten times a second)
    this.span = 13.4;                            // from wing tip to wing tip, metres, of the aircraft he flies (main.js)
    this.stands = null;                          // (x, z, ground): how high he has to stay over the ground there for the trees and houses on it, 0 for bare ground (src/scenery.js, src/areas/bring.js)
    this.rub = { on: false, x: 0, y: 0, z: 0, into: 0, at: new THREE.Vector3(), way: new THREE.Vector3() };
    // ---- for the moving parts, the eye, the ear and the hands (docs/FEEL.md): all read only, worked out every frame
    this.path = new THREE.Vector3(0, 0, -1);     // the way the jet is really going: it follows the nose a moment behind
    this.yawIn = 0;                              // the rudder, eased, -1 to 1
    this.brake = 0;                              // the air brake, eased, 0 to 1
    this.spool = 0;                              // the engine, 0 (cruise power) to 1 (full afterburner): it builds, it does not switch
    this.g = 1;                                  // G through the seat: 1 flying level, about 6 in a full pull, 9 or 10 in a high-G turn, below 0 pushing over
    this.gSide = 0;                              // G sideways, toward the right wing (a flat turn presses the pilot aside)
    this.mach = 0.78;                            // speed against the speed of sound at this height
    this.sonic = 0;                              // 1 on the one frame the jet goes up through Mach 1, -1 coming back down, else 0
    this.supersonic = false;
    this.aoa = 0;                                // radians between the nose and the flight path (the slide)
    this.buffet = 0;                             // 0 to 1: the airframe shaking, near the stall or in a very hard turn
    this.strain = 0;                             // 0 to 1: what a long hard pull has done to the pilot (the picture darkens with it)
    this.accel = 0;                              // metres per second each second along the flight path, eased (thrust pushes the pilot back)
    this.low = 0;                                // 0 to 1: skimming the surface at speed
    this.agl = 3000;                             // metres above the sea or the ground underneath
    this.floor = LAND_FLOOR;                     // how low the jet may go just now, in metres above the sea or the ground underneath (see SEA_FLOOR)
    this.gear = 0;                               // the undercarriage: 0 up, 1 down (only the take-off film, src/takeoff.js, puts it down; the drawing eases it)
    this.stallSpeed = STALL;                     // this airframe's own stall speed
    this.tune = { top: 1, thrust: 1, turn: 1, roll: 1, mass: 1, stall: 1, grip: 1, vector: 0, lag: 1, drag: 1 };      // what the airframe and the upgrades multiply between them (see ENGINE and AGILITY above)
    this.frame = { top: 1, thrust: 1, turn: 1, roll: 1, mass: 1, stall: 1, grip: 1, vector: 0 };     // the airframe's own share of that (src/airframes.js); all 1 for the first jet
    this._lv = [0, 0];                                        // the engine and agility upgrade levels
    this._e = new THREE.Euler(0, 0, 0, 'YXZ');
    this._dq = new THREE.Quaternion();
    this._level = new THREE.Vector3(1, 0, 0);    // the level direction off the right wing
    this._axis = new THREE.Vector3(0, 1, 0);
    this._t = new THREE.Vector3();
    this._sync();
  }

  // Set the attitude from heading, pitch and bank (the start, a respawn, the test rig).
  // How low the jet may go this frame, here and where it will be in the next three quarters of a second: LAND_FLOOR over bare land, SEA_FLOOR over the water, more over what stands there. It never jumps: it is lifted over a wood or a
  // ship before it gets there, and never thrown upward.
  _floorNow(dt, land) {
    if (this.agl > LOW_LOOK) return this.floor = LAND_FLOOR;        // high up: nothing to ask
    if (this.wet?.(this.pos.x, this.pos.z)) return this.floor += clamp((this.ski || RIVER_FLOOR) - this.floor, -FLOOR_DOWN * dt, FLOOR_UP * dt);      // over a river of another country: lower than the trees on its banks stand (src/river-run.js)
    const x = this.pos.x, z = this.pos.z, g = this.ground, p = this.path, v = this.speed * 0.72; let want = this._needs(x, z, land);
    for (let k = 1; k <= 3; k++) { const x1 = x + p.x * v * k / 3, z1 = z + p.z * v * k / 3; want = Math.max(want, this._needs(x1, z1, g ? g(x1, z1) : 0)); }
    if (this.crowded && !this.ski && land <= SHORE) for (let k = 1; k <= 10; k++) want = Math.max(want, this._hull(x + p.x * v * k / 10, z + p.z * v * k / 10));      // (a hull lies across his way no wider than a street)
    return this.floor += clamp(want - this.floor, -FLOOR_DOWN * dt, FLOOR_UP * dt);
  }
  // ...at one place. (On its ski, src/traits/sk62.js, it rides on the open water and passes between ships)
  _needs(x, z, land) {
    if (land > SHORE) return Math.min(FLOOR, Math.max(LAND_FLOOR, this.stands?.(x, z, land) || 0));
    if (this.ski) return this.ski;
    return SEA_FLOOR;
  }
  _hull(x, z) { const c = this.crowded(x, z); return c ? Math.min(FLOOR, c === true ? FLOOR : c) : 0; }

  _sync() {
    this._e.set(this.pitch, this.heading, -this.bank, 'YXZ');
    this.quat.setFromEuler(this._e);
    this._read();
    this.path.copy(this.forward);                // placed afresh: going where it points, nothing left of the last manoeuvre
    this.g = this.up.y; this.gSide = 0; this.aoa = 0; this.strain = 0; this.sonic = 0;
    this.leadP = this.leadT = 0; this.cb = this.cx;
    this.snap = 0; this.snapping = false; this._sn.free = this._sn.ask = 0;
    this.rock[0] = this.rock[1] = this.rock[2] = 0;
  }

  // The wind of a storm: carried along by it, and rocked. The rocking is the difference between where the gust has the
  // jet now and where it had it last frame, so it is the same at any frame rate and adds up to nothing.
  _blow(dt, w) {
    const k = this.stalled ? 0 : clamp(w.k || 0, 0, 1), was = this.rock;
    if (k < 0.01 && !was[0] && !was[1] && !was[2]) return;
    this.rockT += dt;
    const t = this.rockT, a = k * k * (3 - 2 * k), e = ease(dt, 7);
    const dr = (GUST.roll * a * (0.62 * Math.sin(t * 2.3) + 0.38 * Math.sin(t * 5.1 + 1.3)) - was[0]) * e;
    const dp = (GUST.pitch * a * (0.6 * Math.sin(t * 3.1 + 0.7) + 0.4 * Math.sin(t * 6.7)) - was[1]) * e;
    const dy = (GUST.yaw * a * Math.sin(t * 1.9 + 2.1) - was[2]) * e;
    was[0] += dr; was[1] += dp; was[2] += dy;
    if (k < 0.01 && Math.abs(was[0]) + Math.abs(was[1]) + Math.abs(was[2]) < 1e-5) was[0] = was[1] = was[2] = 0;
    this._turnBody(dp, dy, dr);
    this._read();
    this.pos.x += (w.x || 0) * GUST.push * a * dt; this.pos.z += (w.z || 0) * GUST.push * a * dt;
  }

  // Fit the jet's upgrades: { engine, agility }, each a level from 0 to 3. Anything else counts as level 0.
  setUpgrades(levels) {
    this._lv[0] = level(levels?.engine); this._lv[1] = level(levels?.agility);
    this._retune();
  }
  // Fit the airframe's character: { top, thrust, turn, roll }, each a multiplier (the `fly` numbers in
  // src/airframes.js). The upgrades still apply on top. Anything missing or silly counts as 1, the first jet's.
  // Three more it may give, each against the first jet's 1 (docs/FEEL.md says exactly what each does):
  //   mass   heavier answers the stick a beat later, slides further, and gains and loses speed more slowly (0.8 to 1.3)
  //   stall  the speed below which it will not hold its nose up (0.8 flies slower safely, 1.15 must be kept fast)
  //   grip   how well it keeps its speed in a hard turn (1.2 loses a fifth less, 0.8 a fifth more)
  // and one only an aircraft whose jet pipes steer it gives (0 on any other):
  //   vector   0 to 1: how much of the steering they do. Three fifths of it is there with the throttle shut, all of it open;
  //            and flying slowly its nose swings far ahead of the way it is going, and comes back as the stick is eased
  setAirframe(fly) {
    const f = this.frame, ok = (v, a = 0.5, b = 2) => (typeof v === 'number' && v >= a && v <= b ? v : 1);
    f.top = ok(fly?.top); f.thrust = ok(fly?.thrust); f.turn = ok(fly?.turn); f.roll = ok(fly?.roll);
    f.mass = ok(fly?.mass, 0.6, 1.6); f.stall = ok(fly?.stall, 0.6, 1.4); f.grip = ok(fly?.grip, 0.5, 1.5);
    f.vector = typeof fly?.vector === 'number' && fly.vector >= 0 && fly.vector <= 1 ? fly.vector : 0;
    this._retune();
  }
  // What an aircraft's trait lends it for as long as it works (src/traits.js), on top of all that: { top, thrust, turn, roll, drag, stall }, each a multiplier; nothing, or {}, takes it back.
  lend(m) { const x = this.lent ??= {}; for (const k of ['top', 'thrust', 'turn', 'roll', 'drag', 'stall']) x[k] = m?.[k] > 0 ? m[k] : 1; this._retune(); }
  _retune() {
    const e = this._lv[0], a = this._lv[1], t = this.tune, f = this.frame, x = this.lent;
    t.top = ENGINE.top[e] * f.top; t.thrust = ENGINE.thrust[e] * f.thrust; t.turn = AGILITY.turn[a] * f.turn; t.roll = AGILITY.roll[a] * f.roll;
    t.mass = f.mass; t.stall = f.stall; t.grip = f.grip; t.vector = f.vector;
    t.lag = Math.pow(f.mass, 1.8);               // how much later the airframe answers the stick (1.3 takes about 1.6 times as long)
    t.drag = 2 - f.grip;                         // what a hard turn costs in speed
    if (x) { t.top *= x.top; t.thrust *= x.thrust; t.turn *= x.turn; t.roll *= x.roll; t.drag *= x.drag; t.stall *= x.stall; }
    this.stallSpeed = STALL * t.stall;
  }

  // Back to straight and level on the same heading.
  levelOut() {
    this.pitch = 0; this.bank = 0; this.stalled = false; this.stallTime = 0; this.highG = 0;
    this.cx = this.cy = this.cyaw = this.cb = 0;
    this.buffet = 0; this.accel = 0;
    this.speed = Math.max(this.speed, CRUISE);
    this._sync();
  }

  // Is the jet slow enough, and rested, for a snap turn? (the display says so)
  get snapReady() { return !this.snapping && !this.rocky && this.agl > SNAP.high && !this.stalled && this._sn.rest <= 0 && this.speed < SNAP.below; }
  // The snap turn's own clock, once a step: whether it begins, goes on or is over. `hard`: how far the stick is over, the way that turns the jet
  _snapStep(dt, both, hard, off) {
    const S = this._sn;
    S.rest = Math.max(0, S.rest - dt); S.free = Math.max(0, S.free - dt); S.ask = Math.max(0, S.ask - dt);
    if (both && !S.was && this.speed < SNAP.below + SNAP.soon) S.ask = SNAP.ask;
    S.was = both; if (!both) S.held = false;
    if (!this.snapping) {
      if (S.ask > 0 && both && hard > SNAP.stick && S.rest <= 0 && this.speed < SNAP.below && !off && !this.rocky && this.agl > SNAP.high) { this.snapping = S.held = true; this.snaps++; S.t = S.ask = 0; S.free = SNAP.last + SNAP.free; }
    } else if ((S.t += dt) > SNAP.last || off || (S.t > 0.25 && (!both || hard < 0.35))) { this.snapping = false; S.rest = SNAP.again; S.free = Math.min(S.free, SNAP.free); }
    this.snap += ((this.snapping ? 1 : 0) - this.snap) * ease(dt, this.snapping ? 13 : 5);
    if (this.snap < 1e-4) this.snap = 0;
  }

  // Work out forward/up/right and the heading, pitch and bank from the attitude.
  _read() {
    const f = this.forward.set(0, 0, -1).applyQuaternion(this.quat);
    const u = this.up.set(0, 1, 0).applyQuaternion(this.quat);
    this.right.set(1, 0, 0).applyQuaternion(this.quat);
    const h = Math.hypot(f.x, f.z);              // 1 flying level, 0 pointing straight up or down
    this.flat = h;
    this.pitch = Math.asin(clamp(f.y, -1, 1));
    if (h > 0.15) this.heading = Math.atan2(-f.x, -f.z);      // pointing straight up has no heading: keep the last one
    if (h > 1e-4) {
      const l = this._level.set(-f.z / h, 0, f.x / h);       // level, off to the right of the nose
      // "up" for a jet with level wings on this heading is l x f; the bank is how far the real up leans from it
      const ux = l.y * f.z - l.z * f.y, uy = l.z * f.x - l.x * f.z, uz = l.x * f.y - l.y * f.x;
      this.bank = Math.atan2(u.dot(l), u.x * ux + u.y * uy + u.z * uz);
    }
  }

  _turnWorld(axis, angle) { this.quat.premultiply(this._dq.setFromAxisAngle(axis, angle)); }
  _turnBody(pitch, yaw, roll) {                // nose up, nose left, right wing down
    this._e.set(pitch, yaw, -roll, 'XYZ');
    this.quat.multiply(this._dq.setFromEuler(this._e));
  }

  update(dt, input) {
    this.dt = dt; let sx = input.x, sy = input.y * (this.invert ? -1 : 1);
    const len = Math.hypot(sx, sy);
    if (len > 1) { sx /= len; sy /= len; }
    const pull = Math.min(1, len), yaw = input.yaw ?? 0, level = !!input.level;
    const brakeIn = input.brake ?? 0;
    this.stickX += (sx - this.stickX) * ease(dt, 9);
    this.stickY += (sy - this.stickY) * ease(dt, 9);
    this.yawIn += (yaw - this.yawIn) * ease(dt, 9);
    this.brake += (brakeIn - this.brake) * ease(dt, 7);
    const v = this.speed, tune = this.tune;      // (tune: the airframe and the upgrades; every number in it is 1 on the first jet with none)
    const heavy = 1 / tune.lag, mass = tune.mass, stallV = this.stallSpeed;
    // the jet's answer builds toward what the stick asks, and dies away when it is let go (a heavy one takes longer over both)
    const follow = (now, want, k) => now + (want - now) * ease(dt, (Math.abs(want) < Math.abs(now) || want * now < 0 ? k * ANSWER.stop : k) * heavy);
    const cx = this.cx = follow(this.cx, sx, this.assist ? ANSWER.turn : ANSWER.roll);
    const cy = this.cy = follow(this.cy, sy, ANSWER.pitch);
    const cyaw = this.cyaw = follow(this.cyaw, yaw, ANSWER.yaw);
    const cb = this.cb = follow(this.cb, sx, ANSWER.bank);

    // ---- speed
    this._snapStep(dt, !!input.highG, this.assist ? pull : Math.abs(sy), this.stalled || level);
    const snap = this.snap;
    const wantHighG = !!input.highG && pull > 0.3 && !this.stalled && !level && (this.snapping || !this._sn.held);      // (both controls still held as a snap turn ends: throttle, not a high-G turn into a stall)
    this.highG += ((wantHighG ? 1 : 0) - this.highG) * ease(dt, 8);
    // the engine winds up to what the throttle asks and down again: thrust builds, it does not switch
    const push = this.stalled || this.snapping ? 1 : wantHighG ? 0 : input.boost;      // (the engines spool up by themselves in a stall, and to throw the nose round: out of it they push at once)
    // (it lights with a kick: the further the engine is behind the throttle, the faster it comes up)
    this.spool += (push - this.spool) * ease(dt, (push > this.spool ? SPOOL_UP * (1 + KICK * (push - this.spool)) : SPOOL_DOWN) / mass);
    let acc;
    if (this.snapping) acc = v > stallV * SNAP.low ? -SNAP.scrub : 0;
    else if (wantHighG) {
      // a high-G turn trades speed for turn: no thrust to speak of, and a lot of drag
      acc = -HIGH_G_DRAG * tune.drag * pull * pull * Math.min(1.2, v / CRUISE);
    } else {
      const cruise = this.pace ?? CRUISE; let target = cruise + input.boost * (BOOST * tune.top - cruise) - brakeIn * (this.pace ? cruise - Math.max(stallV + 5, cruise - 24) : CRUISE - BRAKE_TO * tune.stall);      // (pace: beside something fast he flies at its speed with the throttle let go: src/mission-loosechange.js)
      if (this.stalled) target = Math.max(target, CRUISE);
      if (this.glide != null && !this.stalled && input.boost < 0.1) target = Math.min(target, v - this.glide / 1.2);      // (glide: engine at idle, he's a glider: so many metres a second slower every second, and height is what he pays with: src/mission-dontwakeit.js)
      // (let go of the throttle and the jet coasts down; the air brake is what stops it)
      acc = clamp((target - v) * 1.2, -(this.pace && input.boost < 0.1 ? 62 : COAST + (AIR_BRAKE - COAST) * brakeIn), IDLE + (THRUST * tune.thrust * (this.choke ?? 1) - IDLE) * this.spool);      // (choke: ash in the engine, src/ash.js)
      acc -= TURN_DRAG * tune.drag * pull * pull * (v / CRUISE) * (v / CRUISE);     // hard turning scrubs speed off
      if (this._sn.free > 0 && v < stallV + 45) acc = Math.max(acc, 14);            // (out of a snap turn the engines hold it up)
    }
    acc /= mass;                                                    // a heavy aircraft gains and loses speed more slowly...
    acc -= this.path.y * GRAVITY;                                   // ...but climbing costs every jet the same, and diving gives it back
    this.speed = clamp(v + acc * dt, V_MIN, V_MAX * tune.top);
    this.accel += ((this.speed - v) / dt - this.accel) * ease(dt, 5);
    // a stall lasts until there is real flying speed again, and at least a second
    if (!this.stalled && this.speed < stallV && !(this._sn.free > 0)) { this.stalled = true; this.stallTime = 0; }
    else if (this.stalled && (this.stallTime += dt) > 1 && this.speed > stallV + 45) this.stalled = false;
    this.boost += (input.boost * (wantHighG ? 0.4 : 1) - this.boost) * ease(dt, 3.5);

    // ---- attitude
    const jets = tune.vector * (0.6 + 0.4 * this.spool);      // (what its pipes give, on an aircraft they steer: more with the throttle open)
    const rate = PITCH_RATE * agility(this.speed, tune.stall, jets) * (1 + 0.45 * this.highG) * (this.stalled ? 0.3 + 0.5 * jets : 1) * tune.turn * (this.air ? this.air.turn : 1) * (this.swing ?? 1);          // (swing: a boss that has gone by behind him lends him a tighter turn, src/boss.js)
    const f = this.forward, l = this._level, flat = this.flat;
    const horizon = smooth(0.12, 0.45, flat);      // how far the horizon can be trusted to say which way is level
    const p = this.path;
    const slip = p.dot(f);
    if (slip < 0.5 && !(this._sn.free > 0)) p.copy(f);                // (set somewhere else entirely, by a respawn say: no slide across the sky, and no G from the jump)
    const ox = p.x, oy = p.y, oz = p.z;
    // (the snap turn: what the stick asks turns the nose far more and the path far less. Past `most` off its path the nose goes no further)
    const throwing = snap > 0 ? snap * (SNAP.rate + SNAP.jets * tune.vector) * Math.sqrt(tune.turn) * (this.snapping ? 1 : snap * snap) * smooth(Math.cos(SNAP.most), Math.cos(SNAP.most * 0.72), slip) : 0;
    const nose = rate + throwing, bend = rate * (1 - SNAP.drift * snap);
    // The nose leads: it is swung ahead by the angle the path will trail it by at this rate of turn, and comes back
    // by the same angle as the turn is eased (so over a whole manoeuvre the nose ends exactly where it always did).
    // (jets that steer swing it much further when slow: the nose is pointed, and the jet slides on behind it)
    const swing = 1 + 1.6 * jets * (1 - smooth(120, 230, this.speed));
    const trail = swing * LEAD * mass / (SLIDE * (0.45 + 0.55 * smooth(stallV, 220, this.speed)));      // seconds the path runs behind the nose
    const le = ease(dt, LEAD_RATE * heavy / swing);
    const dP = level ? -this.leadP : (cy * rate * trail - this.leadP) * le;
    const dT = level || !this.assist ? -this.leadT : (cx * rate * 0.95 * trail - this.leadT) * le;
    this.leadP += dP; this.leadT += dT;
    if (level) {
      // both yaw buttons: roll the right way up and bring the nose to the horizon
      if (flat > 0.1) {
        this._turnWorld(f, clamp(-this.bank * 4, -ROLL_RATE, ROLL_RATE) * horizon * dt);
        this._turnWorld(l, clamp(-this.pitch * 2.5, -rate, rate) * dt);
      } else this._turnBody(-Math.sign(f.y) * rate * dt, 0, 0);
    } else if (this.assist) {
      // Standard. Left/right turns flat round the sky while the jet is the right way up. As it nears vertical,
      // or goes onto its back, the turn follows the jet instead, so the nose always goes the way the stick points.
      const upright = this.up.y, g = clamp(upright * 4, -1, 1);
      this._axis.copy(this.up).multiplyScalar(1 - Math.abs(g)); this._axis.y += g; this._axis.normalize();
      this._turnWorld(this._axis, -cx * nose * 0.95 * dt - dT);
      // (the way the jet is going is carried round by exactly what the stick asks, as the nose itself was before
      // round 4: only the lead is the nose's alone)
      p.applyAxisAngle(this._axis, -cx * bend * 0.95 * dt).applyAxisAngle(this.right, cy * bend * dt).applyAxisAngle(this.up, -cyaw * YAW_RATE * dt);
      // Back/forward pitches about the wings, with no limit: hold it and the jet goes right over the top.
      this._turnBody(cy * nose * dt + dP, -cyaw * YAW_RATE * dt, 0);
      this._read();
      if (this.flat > 1e-3) {
        // Bank into the turn, and level the wings when the stick is centred. While the jet is on its back and
        // still being pulled round (the far side of a loop), leave the roll alone, or it could never finish one.
        // That hand-over fades with how far over the jet is and how hard the stick is held, so nothing jumps.
        const onBack = smooth(0.1, -0.15, this.up.y), pulling = smooth(0.1, 0.3, Math.abs(sy));
        const help = 1 - onBack * pulling;
        if (help > 0) this._turnWorld(this.forward, clamp(wrap(cb * BANK + this.rock[0] - this.bank) * LEAN, -260 * DEG, 260 * DEG) * horizon * help * dt * tune.roll);
        // and let the nose settle back to the horizon as the stick is let go
        const rest = (1 - smooth(0.04, 0.16, Math.abs(sy))) * smooth(0.1, 0.3, this.up.y);
        if (rest > 0) this._turnWorld(this._level, -this.pitch * ease(dt, 0.4 * rest) * horizon);
      }
    } else {
      // Expert. Left/right rolls, back/forward pitches, the shoulder buttons yaw. Nothing rights itself.
      p.applyAxisAngle(this.right, cy * bend * dt).applyAxisAngle(this.up, -cyaw * YAW_RATE * dt);
      this._turnBody(cy * nose * dt + dP, -cyaw * YAW_RATE * dt, cx * ROLL_RATE * (this.stalled ? 0.4 : 1) * dt * tune.roll);
    }
    // (the gun's help close to a target: a small turn of the nose and of the way it is going together, src/aim.js)
    if (this.carry && !level && !this.stalled) {
      const a = this.carry.length();
      if (a > 0) { this._axis.copy(this.carry).multiplyScalar(1 / a); this._turnWorld(this._axis, a); p.applyAxisAngle(this._axis, a); }
    }
    this._read();
    if (this.gust) this._blow(dt, this.gust);
    if (this.air) this.air.move(this, dt);

    // stalled: the nose falls toward the sea until there is flying speed again
    if (this.stalled && this.pitch > -72 * DEG) {
      if (this.flat > 0.02) this._turnWorld(this._level, -42 * DEG * dt);
      else this._turnBody(-42 * DEG * dt, 0, 0);
      this._read();
    }

    this.turn += (Math.min(1.3, pull * (1 + 0.3 * this.highG)) - this.turn) * ease(dt, 4);

    // ---- where it goes. The nose leads the flight path by the lead; what the stick did not ask for the path chases:
    // quickly at speed, lazily near the stall (the jet mushes), and later the heavier the aircraft.
    // What the stick asked has already carried the path round (above). Whatever else moved the nose (the stall,
    // the helpers, the ground) it catches up with here, toward where the nose would be without its lead.
    const t = this._t.copy(f).multiplyScalar(Math.cos(this.leadP)).addScaledVector(this.up, -Math.sin(this.leadP));
    if (this.leadT) t.applyAxisAngle(this._axis, this.leadT);
    p.lerp(t, ease(dt, SLIDE * (0.45 + 0.55 * smooth(stallV, 220, this.speed)) / mass * (1 - 0.9 * snap))).normalize();
    this.pos.addScaledVector(p, this.speed * dt * (1 - (this.stand ?? 0)));          // (stand: 0 to 1, how far it hangs in the air on its fans: src/traits/lf66.js)
    this.aoa = Math.acos(clamp(p.dot(f), -1, 1));
    // G: how hard the path is being bent, with gravity's share, along the jet's own up and out along its right wing
    const k = this.speed * G_FEEL / (9.81 * dt), nx = (p.x - ox) * k, ny = (p.y - oy) * k + 1, nz = (p.z - oz) * k, u = this.up, r = this.right;
    const eg = ease(dt, 7);
    this.g += (knee(clamp(nx * u.x + ny * u.y + nz * u.z + SNAP.g * snap, -6, 14)) - this.g) * eg;
    this.gSide += (clamp(nx * r.x + ny * r.y + nz * r.z, -6, 6) - this.gSide) * eg;
    // Mach, and the moment of going through it (with a little room each way, so hovering at Mach 1 is one boom, not ten)
    this.mach = this.speed / (340 - 0.0041 * this.pos.y);
    this.sonic = 0;
    if (!this.supersonic && this.mach >= 1) { this.supersonic = true; this.sonic = 1; }
    else if (this.supersonic && this.mach < 0.96) { this.supersonic = false; this.sonic = -1; }
    // the airframe shakes close to the stall, in a high-G turn and when the pull goes past about 7 G
    const shake = Math.max(this.stalled ? 1 : 0.7 * smooth(stallV + 38, stallV + 4, this.speed), 0.6 * this.highG, 0.85 * snap, 0.55 * smooth(6.8, 9.5, this.g), this.gust ? 0.4 * smooth(0.25, 1, this.gust.k || 0) : 0, this.air ? 0.22 * this.air.k : 0);
    this.buffet += (shake - this.buffet) * ease(dt, 6);
    // and a long hard pull tells on the pilot: it builds over a couple of seconds above about 6.5 G and clears quicker
    // (about four seconds of a full pull at top speed, two and a half of a high-G turn; a full pull at cruise never gets there)
    // How far it goes depends on how hard the pull is: a turn held at 7 or 8 G greys the picture part of the way and
    // stays there; only 8.5 G and more closes it right in. Ease the pull and it clears to whatever the new G allows.
    const over = smooth(6.6, 9.6, this.g), most = over > 0.05 ? Math.min(1, over * 1.6) : 0;
    if (this.strain < most) this.strain = Math.min(most, this.strain + over * 0.42 * dt);
    else this.strain = Math.max(most, this.strain - 0.9 * dt);

    // keep out of the sea, and off the land: the scenery sets flight.ground = (x, z) => metres of ground above the sea
    if (this.walls) this._rub(this.rub);         // (sheer rock and arches hold the jet off sideways: src/gorge.js)
    const land = this.ground ? this.ground(this.pos.x, this.pos.z) : 0;
    this.agl = this.pos.y - land;
    this.low = smooth(170, 55, this.agl) * smooth(170, 400, this.speed);
    const floor = this._floorNow(dt, land);
    if (this.pos.y < floor + land) {
      // (between sheer walls the rock may lift the jet no faster than a climb: what is left over, once it is nine metres, is a wall to
      // flight.walls, which holds the jet off sideways. Lifted all the way at once it rode up the face and over the rim)
      const lift = floor + land - this.pos.y;
      this.pos.y += this.rocky && lift < 9 ? Math.min(lift, 60 * dt) : lift;
      // ground rising ahead lifts the nose with it, so the jet climbs a slope rather than ploughing into it
      let rise = this.ground ? Math.max(0, this.ground(this.pos.x + this.forward.x * 120, this.pos.z + this.forward.z * 120) - land) / 120 : 0;
      if (this.rocky) rise = Math.min(rise, 0.22);       // (between sheer walls it is held off sideways: it is not to be stood on its tail and carried over the rim)
      if (this.forward.y < 0.03 + rise) {
        if (this.flat > 0.02) this._turnWorld(this._level, (0.04 + Math.atan(rise) - this.pitch) * ease(dt, 8));
        else this._turnBody(3 * PITCH_RATE * dt, 0, 0);
        this._read();
      }
    }
    // ...and below the thin air, where the nose is eased back down
    if (this.pos.y > CEILING - 300 && this.forward.y > 0 && this.flat > 0.02) {
      this._turnWorld(this._level, -this.pitch * ease(dt, 3 * smooth(CEILING - 300, CEILING, this.pos.y)));
      this._read();
    }
    if (this.pos.y > CEILING) this.pos.y = CEILING;
    this.quat.normalize();

    // the world repeats; step back across the seam so numbers stay small
    this.shift.set(0, 0, 0);
    if (this.pos.x < 0) this.shift.x = WORLD; else if (this.pos.x >= WORLD) this.shift.x = -WORLD;
    if (this.pos.z < 0) this.shift.z = WORLD; else if (this.pos.z >= WORLD) this.shift.z = -WORLD;
    this.pos.add(this.shift);
  }

  // The walls know the jet as a point with room under it, and a sheer face can be five metres from that point: half a wing deep.
  // So feel all round for rock at the jet's own height, a wing and a little more away, and step off from it.
  _elbow() {
    const P = this.pos, g = this.ground, W = reach(this) + 2.5; let moved = false;
    for (let n = 0; n < 6; n++) {
      let x = 0, z = 0;
      for (let i = 0; i < 8; i++) { const c = Math.cos(i * Math.PI / 4) * W, s = Math.sin(i * Math.PI / 4) * W; if (g(P.x + c, P.z + s) > P.y - 3) { x -= c; z -= s; } }
      const l = Math.hypot(x, z);
      if (l < 1) return moved;
      P.x += x / l * 2.5; P.z += z / l * 2.5; moved = true;
    }
    return moved;
  }

  // Ask the rock to hold the jet off, and note what it did: moved the jet means touching.
  _rub(r) {
    const P = this.pos;
    r.at.copy(P); r.way.copy(this.path);
    r.on = !!this.walls(this);
    if (this.rocky && this.ground && this._elbow()) r.on = true;
    if (!r.on) return;
    const x = P.x - r.at.x, y = P.y - r.at.y, z = P.z - r.at.z, l = Math.hypot(x, y, z);
    if (l < 1e-3) { r.on = false; return; }
    r.x = x / l; r.y = y / l; r.z = z / l;
    r.into = Math.max(0, -(r.way.x * r.x + r.way.y * r.y + r.way.z * r.z));
  }
}

export const SEAT = { rate: 8, most: 11 };          // the view from the seat in a snap turn: how closely it follows the nose at first (a second), and about how far behind it is at the most (degrees)
export const CAMERA_MODES = ['chase', 'close', 'cockpit', 'nose', 'orbit'];

// How far back the chase camera sits for an aircraft of this size, against the first jet's: 1 for the first jet
// itself (exactly), less for a smaller aircraft and more for a bigger one. `size` and `first` are { span, length }
// in metres (game.jet.model.size); anything missing or silly gives 1. Three quarters of the difference is taken up
// by the camera, so a small aircraft still looks a little smaller in the picture and a big one a little bigger.
export function sizeScale(size, first) {
  const ok = v => typeof v === 'number' && v > 1 && v < 200;
  if (!size || !first || !ok(size.span) || !ok(size.length) || !ok(first.span) || !ok(first.length)) return 1;
  const k = Math.sqrt((size.span / first.span) * (size.length / first.length));
  const f = 1 + (k - 1) * 0.75;
  return clamp(f < 0.7 ? f - (0.7 - f) * 0.3 : f, 0.5, 1.5);          // (round 16: the smallest, the Sundew, was lost in the picture: a little nearer still)
}
// The first jet's own size, for when it has not been seen on screen to measure (src/jet-shape.js: nose to tail, tip to tip).
export const FIRST_SIZE = { span: 13.4, length: 18.7, height: 4.6 };

// The jet is not nailed to the middle of the picture (round 10): in a turn or a pull it slides toward where it is going,
// by this many metres for each unit of the angle the camera is behind it (about a twentieth of the picture in a hard turn),
// and floats back as the turn is eased.
const LOOK_MOST = 460 * DEG;      // the quickest the view goes round when it turns to the target and back, a second
const DRIFT = { x: 26, y: 10, most: 4.2, rate: 5 };
// MAKING WAY (round 23, calmer since round 24). In a whole fight nothing on the display covers the enemy as much as the player's own jet: 15% of the time the chosen target was behind it (tools/hudcover.node.mjs). As the
// target comes to lie behind the jet (`quarry`, set by src/warning.js), the jet moves aside in the picture, down for one behind its upper half and up for one behind its lower, and comes back when he has gone by.
// The view itself does not turn. Worked out from where the jet would be without it, so it cannot chase itself. wide, high: half the jet as it is seen from behind, metres; most: as far as it goes;
// near, far: degrees off the nose: never for one he is aiming at (none inside `near`), all of it from `far` on; pull: how briskly it goes and comes back (a spring that does not ring, so it starts and stops softly and
// a target that jumps from one jet to another does not jerk it); fast: never quicker than this, metres a second. The side is kept until it has come back: it used to change over behind a target near the middle, and
// swung across the picture and back three times a minute (tools/waydoubt.node.mjs).
export const WAY = { wide: 9, high: 2.9, most: 1.8, near: 3, far: 7, pull: 7, fast: 12 };

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'chase';
    this.q = new THREE.Quaternion();
    this.lookYaw = 0; this.lookPitch = 0;
    this.lookIn = 0; this.lookBack = -1;      // looking at the target: how far it has got under way (0 to 1); and coming back from it (0 to 1; -1 not)
    this.orbit = 0;
    this.shake = 0;
    this.started = false;
    this._q = new THREE.Quaternion(); this._qa = new THREE.Quaternion();
    this._v = new THREE.Vector3(); this._up = new THREE.Vector3(); this._t = new THREE.Vector3();
    this._e = new THREE.Euler(0, 0, 0, 'YXZ');
    this._m = new THREE.Matrix4();
    this.time = 0;
    this.eye = null;            // where the pilot's eye is in the aircraft on screen (main.js sets it from game.jet.eye); the first jet's when null
    this.quarry = null; this.way = 0; this.wayV = 0; this.wayTo = 0;      // (see WAY)
    this.driftX = 0; this.driftY = 0;    // how far the jet has slid across the picture, metres (see DRIFT)
    this.calm = 0; this.swing = 0; this.swingT = 9; this.swingX = 0;      // the swing as a missile goes by (see pass)
    this.kick = 0; this.kickV = 0;      // degrees the view is wider just now, from a kill (see punch)
    this.surge = 0;             // -1 to 1, eased: thrown forward under braking, pressed back under thrust
    this.headX = 0; this.headY = 0;      // the pilot's head, pressed aside and down by G (metres, in the seat)
    // How much of what this round added the player wants to see (the "Shake and darkening" setting): 1 all of it,
    // 0.5 half, 0 none. At 0 the camera is exactly the one from before: back 29 m and 8 more with the throttle, 50
    // degrees and 10 more, following the jet at the same rate whatever the G, no buffet, no rattle, no knocks but a
    // hit's own, and the pilot's head still in the seat. (main.js scales the darkening by the same number.)
    this.feel = 1;
    this.size = 1;              // how far back to sit for this aircraft's size, against the first jet's (main.js sets it; see sizeScale below)
  }

  next() {
    const i = CAMERA_MODES.indexOf(this.mode);
    this.mode = CAMERA_MODES[(i + 1) % CAMERA_MODES.length];
    return this.mode;
  }

  // a knock, from a hit or a near miss
  hit(amount) { this.shake = Math.max(this.shake, amount); }
  // a knock that is part of the feel of flying (the gun, a missile leaving, something blowing up near by): less of
  // it, or none, when the player has asked for less
  knock(amount) { if (this.feel > 0) this.hit(amount * this.feel); }

  // A kill of the player's own: the view draws in a touch and comes back out, once (under a third of a second; `k` 0 to 1)
  punch(k) { if (this.feel > 0) this.kickV = -66 * Math.min(1, k); }

  // A missile going by close: the view swings after it once, smoothly, and comes back (no rattle). `side` is how far to
  // the right of the picture it went by (-1 to 1), `near` 0 to 1 how close.
  pass(side, near) { if (this.feel > 0) { this.swingT = 0; this.swing = near * this.feel; this.swingX = clamp(side, -1, 1); } }

  // How far the jet should stand aside for the target just now, metres up the picture (under 0: down).
  _makeWay(flight, dist, height, size) {
    const T = this.quarry, home = Math.abs(this.way) < 0.3; if (home) this.wayTo = 0; if (!T || !(this.feel > 0)) return 0;
    const c = this._v.subVectors(T, flight.pos), off = Math.acos(clamp(c.dot(this._t.set(0, 0, -1).applyQuaternion(flight.quat)) / (c.length() || 1), -1, 1)) / DEG, aside = smooth(WAY.near, WAY.far, off); if (aside <= 0) return 0;
    c.applyQuaternion(this._qa.copy(this._q).invert()); const z = dist - c.z; if (z < 160) return 0;          // (behind, or nearer than the jet is long: nothing to hide)
    const dx = (c.x / z - this.driftX / dist) * dist, dy = ((c.y - height) / z - (this.driftY - height) / dist) * dist, room = 9 / z * dist + 0.35, wide = WAY.wide * size + room, high = WAY.high * size + room;          // (metres, where the jet is)
    const across = 1 - smooth(wide * 0.7, wide * 1.2, Math.abs(dx)); if (across <= 0 || Math.abs(dy) > high) return 0;
    if (!this.wayTo) this.wayTo = dy > -0.2 * high ? -1 : 1;
    const need = high + this.wayTo * dy, most = WAY.most * size;          // (what it takes to uncover him on that side; past the middle it would take ever more: then it goes home instead of after him)
    return this.wayTo * Math.min(need, most) * (1 - smooth(high * 1.1, high * 1.7, need)) * across * aside;
  }

  // toward where it should stand: a spring that does not ring, in short steps, so it is the same at twenty pictures a second
  _slide(dt, to) {
    const w = WAY.pull, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) { this.wayV = clamp(this.wayV + (w * w * (to - this.way) - 2 * w * this.wayV) * h, -WAY.fast, WAY.fast); this.way += this.wayV * h; }
    if (to === 0 && Math.abs(this.way) < 0.004 && Math.abs(this.wayV) < 0.02) this.way = this.wayV = 0;
  }

  update(dt, flight, input, aspect, lookTarget = null) {
    const cam = this.camera;
    this.time += dt;
    this.shake *= Math.exp(-dt * 4.5);
    if (this.kickV !== 0 || this.kick !== 0) {      // (a spring that does not ring: in at once, back in a third of a second)
      const w = 15, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
      for (let i = 0; i < n; i++) { this.kickV += (-w * w * this.kick - 2 * w * this.kickV) * h; this.kick += this.kickV * h; }
      if (Math.abs(this.kick) < 0.004 && Math.abs(this.kickV) < 0.1) this.kick = this.kickV = 0;
    }
    if (!this.started) { this.q.copy(flight.quat); this.started = true; this.driftX = this.driftY = this.way = this.wayV = this.wayTo = 0; this.swingT = 9; }
    // follow the jet's attitude a beat late, so it moves on screen when it turns
    // (from the pilot's seat the view keeps up almost at once: a little lag reads as the pilot's head catching up)
    const seat = this.mode === 'cockpit';
    // what the flying is doing to whoever is watching (all of it may be missing on a stand-in flight model)
    const G = flight.g ?? 1, buffet = (flight.buffet ?? 0) * this.feel, low = (flight.low ?? 0) * this.feel;
    const push = clamp((flight.accel ?? 0) / 55, -1, 1);
    this.surge += (push - this.surge) * ease(dt, push > this.surge && push > 0 ? 6 : 2.6);      // (the kick of the afterburner is seen at once; it settles, and braking comes on, as before)
    // (the harder the pull, the further the chase camera is left behind: the jet swings across the picture)
    // (...and a heavy aircraft is followed a little more lazily than a light one: it reads as weight)
    const full = (1 - 0.3 * smooth(2.5, 9, Math.abs(G))) / Math.sqrt(flight.tune?.mass ?? 1), feel = this.feel;
    // (in a snap turn it hangs back further still, so the jet is seen swinging broadside, and is with it again as the nose comes to rest)
    const lazy = (feel === 1 ? full : 1 - feel * (1 - full)) * (1 - 0.42 * feel * (flight.snap ?? 0));
    // (and from the seat, or the nose, a snap turn is the world going by at 250 degrees a second: that is what makes people ill. A pilot's head gives, a dozen degrees and softly;
    // more, and there is nothing to see but the panel (looked at in the real page). What helps beyond that is a smaller window on it: main.js darkens the edges by `calm`, for
    // everybody, whatever the shake is set to, and the seat shakes a third as much)
    const inside = seat || this.mode === 'nose', sn = inside ? flight.snap ?? 0 : 0;
    this.calm += ((sn > 0.05 ? 1 : 0) - this.calm) * ease(dt, sn > 0.05 ? 9 : 3.5); if (this.calm < 0.01) this.calm = 0;
    if (inside && this.calm > 0) {
      const off = this.q.angleTo(flight.quat) / (SEAT.most * DEG), rate = 26 + (SEAT.rate * (1 + 3 * off * off) - 26) * this.calm;
      this.q.slerp(flight.quat, ease(dt, Math.min(60, rate)));
    } else this.q.slerp(flight.quat, ease(dt, seat ? 26 : this.mode === 'nose' ? 14 : 4.6 * lazy));

    // where the jet points in the picture as the camera sees it, and so which way it slides
    this._v.set(0, 0, -1).applyQuaternion(flight.quat).applyQuaternion(this._qa.copy(this.q).invert());
    const slide = ease(dt, DRIFT.rate);
    this.driftX += (clamp(this._v.x * DRIFT.x, -DRIFT.most, DRIFT.most) * feel - this.driftX) * slide;
    this.driftY += (clamp(this._v.y * DRIFT.y, -DRIFT.most, DRIFT.most) * 0.8 * feel - this.driftY) * slide;

    // looking around: sticks set a target, a finger drag adds to it, and it drifts home when let go
    // (a turn of the head: it gathers way over a quarter of a second, goes round no faster than LOOK_MOST and settles; and comes back the same way, sooner
    // than from a look round by hand, for the nose is what he needs next. Until round 20 the first frame of it went round at 1,200 degrees a second)
    if (!lookTarget) { this.lookIn = 0; if (this.lookBack >= 0 && (input.lookActive || Math.abs(input.lookX) > 0.02 || Math.abs(input.lookY) > 0.02 || Math.abs(this.lookYaw) + Math.abs(this.lookPitch) < 0.01)) this.lookBack = -1; }
    if (lookTarget) {
      // swing round so the target sits beyond the jet
      this.lookBack = 0; this.lookIn = Math.min(1, this.lookIn + dt / 0.28);
      this._v.subVectors(lookTarget, flight.pos).normalize().applyQuaternion(this._qa.copy(this.q).invert());
      const dy = Math.atan2(-this._v.x, -this._v.z) - this.lookYaw;
      const k = ease(dt, 8 * this.lookIn * this.lookIn), most = LOOK_MOST * dt;
      this.lookYaw += clamp(Math.atan2(Math.sin(dy), Math.cos(dy)) * k, -most, most);
      this.lookYaw = Math.atan2(Math.sin(this.lookYaw), Math.cos(this.lookYaw));
      this.lookPitch += (clamp(-Math.asin(clamp(this._v.y, -1, 1)), -60 * DEG, 70 * DEG) - this.lookPitch) * k;
    } else if (this.lookBack >= 0) {
      this.lookBack = Math.min(1, this.lookBack + dt / 0.25);
      const k = ease(dt, 4.6 * this.lookBack * this.lookBack), most = LOOK_MOST * dt;
      this.lookYaw -= clamp(this.lookYaw * k, -most, most); this.lookPitch -= clamp(this.lookPitch * k, -most, most);
    } else if (input.lookActive) {
      this.lookYaw = clamp(this.lookYaw + input.lookDX * 0.28 * DEG, -170 * DEG, 170 * DEG);
      this.lookPitch = clamp(this.lookPitch + input.lookDY * 0.22 * DEG, -55 * DEG, 70 * DEG);
    } else if (Math.abs(input.lookX) > 0.02 || Math.abs(input.lookY) > 0.02) {
      this.lookYaw += (input.lookX * -165 * DEG - this.lookYaw) * ease(dt, 6);
      this.lookPitch += (input.lookY * 55 * DEG - this.lookPitch) * ease(dt, 6);
    } else {
      this.lookYaw -= this.lookYaw * ease(dt, 2.2);
      this.lookPitch -= this.lookPitch * ease(dt, 2.2);
    }

    // pushed back and widened under thrust, pulled in under braking
    // (with the feel turned down the kick fades out, and the throttle alone moves the camera as it used to)
    const boost = flight.boost, surge = this.surge * feel, size = this.size;
    let dist = (29 + (8 - 2 * feel) * boost + 4.5 * surge) * size, height = 5.4 * size, ahead = 26, fovH = 1;
    if (this.mode === 'close') { dist = (19 + (4 - feel) * boost + 2.8 * surge) * size; height = 3.4 * size; ahead = 30; }
    if (feel > 0) dist *= 1 - 0.12 * feel * (flight.highG ?? 0);      // (closer in for a high-G turn: the jet fills more of the picture as it digs in, and lets go again)
    let yaw = this.lookYaw, pitch = this.lookPitch;
    if (this.mode === 'orbit') {
      this.orbit += dt * 0.16;
      yaw += this.orbit; pitch += 0.06 + 0.16 * Math.sin(this.orbit * 0.6);
      dist = 34 * size; height = 2; ahead = 0;
    }

    if (seat) pitch += 4.5 * DEG;               // sitting, the eyes rest a little below the nose: the panel shows under the view ahead
    if (seat) {
      // G presses the pilot's head down into the seat (and lifts it, pushing over), and a flat turn leans it aside
      this.headY += (clamp(-(G - 1) * 0.011, -0.085, 0.03) * this.feel - this.headY) * ease(dt, 6);
      this.headX += (clamp(-(flight.gSide ?? 0) * 0.022, -0.05, 0.05) * this.feel - this.headX) * ease(dt, 6);
      pitch += clamp((G - 1) * 0.35, -1.2, 2.6) * DEG * this.feel;      // ...and the chin comes down with it
    }
    if (this.debugDist) { dist = this.debugDist; height = this.debugHeight ?? height; ahead = 0; }
    this._e.set(-pitch, yaw, 0, 'YXZ');
    // (the hangar's showroom stands the aircraft level whatever the flight was doing when it was left, banked or
    // half-way round a loop: the camera then circles in the frame the hangar gives, `orbitFrame`, so it goes round the
    // aircraft from side to side and never over the top of it)
    this._q.copy(this.mode === 'orbit' && this.orbitFrame ? this.orbitFrame : this.q).multiply(this._qa.setFromEuler(this._e));
    this._up.set(0, 1, 0).applyQuaternion(this._q);

    if (seat || this.mode === 'nose') this.way = this.wayV = this.wayTo = 0;          // (nothing slides there, and nothing is left of it on coming back out)
    if (seat) {
      const eye = this.eye ?? EYE;              // the seat moves with the jet exactly; the head in it gives a little
      cam.position.set(eye.x + this.headX, eye.y + this.headY, eye.z + 0.035 * surge).applyQuaternion(flight.quat).add(flight.pos);
      cam.quaternion.copy(this._q);
    } else if (this.mode === 'nose') {
      cam.position.copy(flight.pos).addScaledVector(this._up, 1.2);
      cam.quaternion.copy(this._q);
    } else {
      // (looking round, or circling, the jet is what is looked at: it stays in the middle)
      const lookBack = Math.min(1, Math.abs(yaw) / (60 * DEG)), loose = this.mode === 'orbit' || this.debugDist ? 0 : (1 - lookBack) * size;
      this._slide(dt, loose > 0.7 * size ? this._makeWay(flight, dist, height, size) : 0);
      const slideX = this.driftX * loose, slideY = (this.driftY + this.way) * loose;
      this._v.set(-slideX, height - slideY, dist).applyQuaternion(this._q);
      cam.position.copy(flight.pos).add(this._v);
      // never under the water or in the ground (the jet may be 15 m over the sea with its nose up): eased up as it nears. (Ground above the jet is a cliff beside it: that does not lift the camera to its top)
      if (cam.position.y < 400) {
        const under = flight.ground ? Math.max(0, Math.min(flight.pos.y - 12, flight.ground(cam.position.x, cam.position.z))) : 0, h = cam.position.y - under;
        if (h < CAM_KNEE) cam.position.y = under + CAM_LOW + (CAM_KNEE - CAM_LOW) * Math.exp((h - CAM_KNEE) / (CAM_KNEE - CAM_LOW));
      }
      flight.eye?.(cam.position, flight.pos);      // (never in a house: src/areas/city-solid.js)
      // aim a little ahead of the jet so it sits in the lower part of the frame
      this._t.set(-slideX, -slideY, -ahead * (1 - lookBack)).applyQuaternion(this._q).add(flight.pos);
      flight.view?.(cam.position, this._t, this._up, dt);      // (a mission's own way of looking at it: src/mission-loosechange.js)
      this._m.lookAt(cam.position, this._t, this._up);
      cam.quaternion.setFromRotationMatrix(this._m);
    }

    // a touch of buffet at speed, more near the stall and in a very hard turn, and a quick rattle skimming the surface
    const sh = (0.0018 * boost * this.feel + this.shake + 0.006 * buffet) * (this.mode === 'nose' || seat ? 0.5 * (1 - 0.7 * this.calm) : 1);
    const rattle = 0.0026 * low * (this.mode === 'orbit' ? 0 : 1);
    if (sh > 0 || rattle > 0) {
      const t = this.time * 43, t2 = this.time * 97;
      this._e.set(Math.sin(t * 1.3) * sh + Math.sin(t2 * 1.17) * rattle, Math.sin(t * 1.71 + 1.3) * sh + Math.sin(t2 * 0.83 + 0.7) * rattle * 0.5, Math.sin(t * 0.93 + 2.1) * sh * 0.6, 'XYZ');
      cam.quaternion.multiply(this._qa.setFromEuler(this._e));
    }

    // (up in a fifth of a second and gone in one: a head turned after something, not a shake)
    if (this.swingT < 1.4) {
      this.swingT += dt;
      const t = this.swingT * 9, k = this.swing * t * t * 0.25 * Math.exp(2 - t) * (this.mode === 'orbit' ? 0 : 1);
      this._e.set(0.3 * DEG * k, -2.4 * DEG * k * this.swingX, -2.6 * DEG * k * this.swingX, 'XYZ');
      cam.quaternion.multiply(this._qa.setFromEuler(this._e));
    }

    // wide on a wide screen, and wider still when boosting (widest in the first kick of it); braking narrows it;
    // a tall screen keeps a sensible width
    const base = (seat ? 56 + 3 * boost + 1.5 * surge : 50 + (10 - 2 * feel) * boost + 3.5 * surge + 2.2 * feel * smooth(300, 500, flight.speed ?? 0) + 4 * feel * (flight.snap ?? 0) + this.kick * feel) * DEG;      // (and a little by the speed itself, so a dive with the throttle shut widens too)
    cam.near = seat ? 0.08 : 1;                  // close enough to see the panel in front of the pilot
    const fit = Math.max(1, 1.55 / aspect);
    const fov = Math.min(84 * DEG, 2 * Math.atan(Math.tan(base / 2) * Math.pow(fit, 0.82)));
    cam.fov = fov / DEG * fovH;
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
  }
}
