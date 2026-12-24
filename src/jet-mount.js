// Mounting an aircraft: turns the model buildAircraft() gives (src/aircraft/index.js, docs/AIRCRAFT.md) into
// meshes, with every moving piece on its hinge, and works out from the flight model how far each piece is turned.
// Nothing here knows an aircraft by name, and nothing here needs a page: tools/lookjointest.node.mjs runs it in Node.
import * as THREE from 'three';
import { poseOf } from './aircraft/index.js';

// which pieces throw and catch the jet's own shadow: [throws, catches]. Anything not listed is treated like skin.
const SHADOW = {
  canopy: [false, false],           // glass: the sun comes through it into the cockpit
  dark: [false, false], bores: [false, false], lights: [false, false],
  pilot: [false, true], seat: [false, true],
};

// Build the meshes. `materials` is { skin, dark, canopy, nozzles, bores, frame, pilot, seat, lights } (anything a
// model names that is not in it is drawn like skin); `glow` is the material of the lit back wall of each jet pipe.
// Gives { group, mesh: { name: Mesh }, discs: [Mesh], movers: [{ name, mesh, axis }] }.
export function mountAircraft(model, materials, glow) {
  const group = new THREE.Group(), mesh = {}, discs = [], movers = [];
  const pick = kind => materials[kind] ?? materials.skin;
  const add = (name, geo, kind) => {
    const m = new THREE.Mesh(geo, pick(kind)), s = SHADOW[kind] ?? [true, true];
    m.name = name; m.castShadow = s[0]; m.receiveShadow = s[1];
    group.add(m);
    return m;
  };
  for (const [name, geo] of Object.entries(model.parts ?? {})) {
    if (!geo?.isBufferGeometry) continue;
    mesh[name] = add(name, geo, model.materials?.[name] ?? name);
  }
  for (const [i, geo] of (model.discs ?? []).entries()) {
    const m = new THREE.Mesh(geo, glow ?? pick('dark'));
    m.name = 'disc' + i; group.add(m); discs.push(m);
  }
  const made = {};
  for (const mv of model.movers ?? []) {
    if (!mv?.geo?.isBufferGeometry) continue;
    const m = add(mv.name, mv.geo, mv.material ?? 'skin');
    if (mv.origin) m.position.copy(mv.origin);
    made[mv.name] = m;
    movers.push({ name: mv.name, mesh: m, axis: mv.axis ?? new THREE.Vector3(1, 0, 0) });
  }
  // a mover on a mover (a flap on a swinging wing) hangs from its parent: its origin is measured from the parent's hinge
  for (const mv of model.movers ?? []) if (mv?.parent && made[mv.parent] && made[mv.name] && mv.parent !== mv.name) made[mv.parent].add(made[mv.name]);
  return { group, mesh, discs, movers };
}

const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// The top speed the sweep and the flaps are measured against (flight.js: 525 m/s, times what the airframe makes of it)
export const topSpeedOf = flight => flight.topSpeed ?? 525 * (flight.tune?.top ?? 1);

// How long each input takes to get where it is going, in seconds. The stick's surfaces are quick; the air brake,
// the flaps and above all a swing wing are heavy things on jacks, and the nozzle's petals follow the engine.
const TIME = { pitch: 0.07, roll: 0.07, yaw: 0.09, thrust: 0.35, brake: 0.55, flap: 0.9, sweep: 1.7 };

// What the pilot and the air are doing, as the inputs that turn the moving parts, eased so nothing snaps.
export class Inputs {
  constructor() {
    this.now = { pitch: 0, roll: 0, yaw: 0, sweep: 0, brake: 0, flap: 0, thrust: 0 };
    this.vel = { pitch: 0, roll: 0, yaw: 0, sweep: 0, brake: 0, flap: 0, thrust: 0 };
    this.want = { pitch: 0, roll: 0, yaw: 0, sweep: 0, brake: 0, flap: 0, thrust: 0 };
    this.fresh = true;                 // the next update jumps straight to where things should be
  }
  // where everything should be for this flight model, before any easing
  target(flight) {
    const w = this.want, k = (flight.speed ?? 0) / topSpeedOf(flight);
    w.pitch = flight.stickY ?? 0; w.roll = flight.stickX ?? 0; w.yaw = flight.yawIn ?? 0;
    w.brake = clamp01(flight.brake ?? 0); w.thrust = clamp01(flight.spool ?? flight.boost ?? 0);      // (spool: the engine's own power, where the flight model gives it)
    w.sweep = smooth(0.45, 0.8, k);                 // wings spread when slow, swept right back at speed
    w.flap = 1 - smooth(0.30, 0.42, k);             // flaps and slats out for slow flight only
    return w;
  }
  // move on by dt seconds; returns the eased inputs (the same object every time)
  update(dt, flight) {
    const w = this.target(flight), x = this.now, v = this.vel;
    if (this.fresh || !(dt > 0) || dt > 0.25) {
      for (const k in x) { x[k] = w[k]; v[k] = 0; }
      this.fresh = false;
      return x;
    }
    for (const k in x) {
      // a spring with no bounce: it starts gently, ends gently, and never overshoots
      const om = 2 / TIME[k], h = om * dt, e = 1 / (1 + h + 0.48 * h * h + 0.235 * h * h * h);
      const d = x[k] - w[k], t = (v[k] + om * d) * dt;
      v[k] = (v[k] - om * t) * e; x[k] = w[k] + (d + t) * e;
    }
    return x;
  }
}

// Turn every mover for the inputs given. `pose` is reused: { name: angle }.
export function poseMovers(model, movers, input, pose) {
  poseOf(model, input, pose);
  for (const m of movers) m.mesh.quaternion.setFromAxisAngle(m.axis, pose[m.name] ?? 0);
  return pose;
}
