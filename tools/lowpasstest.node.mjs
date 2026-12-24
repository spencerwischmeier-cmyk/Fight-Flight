// A real low pass (round 7), in plain Node: over open water the jet can come down to 15 m and never lower; over
// land, with land near and near a ship the floor is the 40 m it always was; the floor never jumps over the sea;
// the camera outside the jet never goes under the water or into the ground.
//   node tools/lowpasstest.node.mjs
import * as THREE from 'three';
globalThis.document ??= { addEventListener() {}, hidden: false };
const { Flight, CameraRig, SEA_FLOOR, LAND_FLOOR } = await import('../src/flight.js');
const { AIRFRAMES } = await import('../src/airframes.js');

let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const dt = 1 / 60, DEG = Math.PI / 180;
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
// an island like the game's: a cone 4 km across and 600 m high, 6 km ahead of the start; the sea everywhere else
const isle = { x: 25600, z: 32000, r: 2000, h: 600 };
const island = (x, z) => Math.max(0, isle.h * (1 - Math.hypot(x - isle.x, z - isle.z) / isle.r));
const mk = (o = {}, ground) => { const f = new Flight({ pos: o.pos ?? [25600, 300, 38400], hdg: o.hdg ?? 0, pitch: o.pitch ?? 0 }); if (o.fly) f.setAirframe(o.fly); if (ground) f.ground = ground; return f; };

check('the numbers: 15 m over open water, 40 m over land', SEA_FLOOR === 15 && LAND_FLOOR === 40);
// ---- open water: pushed down, it settles at 15 m and stays there
{
  const f = mk({}, () => 0); let low = Infinity;
  for (let i = 0; i < 60 * 20; i++) { f.update(dt, { ...still, y: -0.5 }); low = Math.min(low, f.pos.y); }
  check('over open water the jet comes down to 15 m and no lower', Math.abs(low - 15) < 1e-6 && Math.abs(f.pos.y - 15) < 1e-6 && f.floor === 15, `lowest ${low.toFixed(3)} m, now ${f.pos.y.toFixed(2)}`);
  const g = mk({}); let low2 = Infinity;      // (no scenery at all: all of it is sea)
  for (let i = 0; i < 60 * 20; i++) { g.update(dt, { ...still, y: -0.5 }); low2 = Math.min(low2, g.pos.y); }
  check('...the same with no scenery', Math.abs(low2 - 15) < 1e-6);
  // a dive straight in still meets a floor that is at least the sea's, and the floor only walks down
  const d = mk({ pos: [25600, 2500, 38400], pitch: -80 }, () => 0); d.assist = false; let low3 = Infinity, jump = 0, last = d.floor;
  for (let i = 0; i < 60 * 30; i++) { d.update(dt, { ...still, boost: 1 }); low3 = Math.min(low3, d.pos.y); if (d.agl < 120) jump = Math.max(jump, Math.abs(d.floor - last)); last = d.floor; }      // (high up the floor is simply the old one again)
  check('a dive into the sea is caught, never under 15 m; the floor moves at a walk', low3 >= 15 - 1e-6 && low3 < 41 && jump <= 40 * dt + 1e-9, `lowest ${low3.toFixed(1)} m, biggest step ${jump.toFixed(2)} m`);
}
// ---- land: exactly the old floor
{
  const plateau = () => 120, f = mk({ pos: [25600, 500, 38400] }, plateau); let low = Infinity;
  for (let i = 0; i < 60 * 20; i++) { f.update(dt, { ...still, y: -0.5 }); low = Math.min(low, f.pos.y); }
  check('over land the floor is 40 m above the ground, as before', Math.abs(low - 160) < 1e-6 && f.floor === 40, `lowest ${low.toFixed(2)} m`);
}
// ---- toward an island at the sea floor: lifted to 40 m before the shore, never under either floor
{
  const f = mk({ pos: [25600, 15, 38400], hdg: 0 }, island); let bad = 0, atShore = null, jump = 0, last = 15, wet = 0;
  f.floor = 15;
  for (let i = 0; i < 60 * 40; i++) {
    f.update(dt, { ...still, y: -0.3 });
    const g = island(f.pos.x, f.pos.z);
    if (g > 0.5 ? f.pos.y < g + 40 - 1e-6 : f.pos.y < 15 - 1e-6) bad++;
    if (g <= 0.5) { jump = Math.max(jump, Math.abs(f.floor - last)); wet++; }
    if (g > 0.5 && atShore == null) atShore = f.pos.y;
    last = f.floor;
  }
  check('flying at an island from the sea: never under 15 m over water or 40 m over land', bad === 0 && wet > 300, `${bad} bad frames`);
  check('...it is already at 40 m as it crosses the shore, lifted at a walk', atShore != null && atShore >= 40 - 1e-6 && jump <= 40 * dt + 1e-9, `${atShore?.toFixed(1)} m at the shore, biggest step ${jump.toFixed(2)} m`);
  // along the shore, land off one wing: the floor stays at 40
  const s = mk({ pos: [isle.x + isle.r + 200, 300, isle.z + 3000], hdg: 0 }, island); let low = Infinity;
  for (let i = 0; i < 60 * 14; i++) { s.update(dt, { ...still, y: -0.5 }); if (Math.abs(s.pos.z - isle.z) < 400) low = Math.min(low, s.pos.y); }
  check('past an island 200 m off the wing the floor is 40 m', low >= 40 - 1e-6 && low < 41, `lowest alongside ${low.toFixed(1)} m`);
}
// ---- near a ship
{
  const f = mk({}, () => 0); f.crowded = () => true; let low = Infinity;
  for (let i = 0; i < 60 * 20; i++) { f.update(dt, { ...still, y: -0.5 }); low = Math.min(low, f.pos.y); }
  check('near a ship the floor stays at 40 m', Math.abs(low - 40) < 1e-6, `lowest ${low.toFixed(2)} m`);
  f.crowded = () => false;
  for (let i = 0; i < 60 * 6; i++) f.update(dt, { ...still, y: -0.5 });
  check('...and clear of it the jet may go down again', Math.abs(f.pos.y - 15) < 1e-6);
}
// ---- every aircraft, random stick, low over the sea and the island: never under either floor
{
  let bad = 0, frames = 0, lowest = Infinity;
  for (const a of AIRFRAMES) for (const assist of [true, false]) {
    const f = mk({ pos: [25600 + 3000 * (rnd() - 0.5), 200, 36000], fly: a.fly }, island); f.assist = assist;
    let inp = { ...still };
    for (let i = 0; i < 60 * 60; i++) {
      if (i % 40 === 0) inp = { ...still, x: rnd() * 2 - 1, y: rnd() * 1.6 - 1.1, yaw: Math.round(rnd() * 2 - 1), boost: rnd() < 0.4 ? 1 : 0, brake: rnd() < 0.2 ? 1 : 0, highG: rnd() < 0.15 };
      f.update(dt, inp); frames++;
      const g = island(f.pos.x, f.pos.z);
      if (!Number.isFinite(f.pos.y) || (g > 0.5 ? f.pos.y < g + 40 - 1e-6 : f.pos.y < 15 - 1e-6)) bad++;
      if (g <= 0.5) lowest = Math.min(lowest, f.pos.y);
    }
  }
  check('a minute of random stick held low in every aircraft, both ways of flying: never under 15 m over water or 40 m over land', bad === 0 && lowest < 15.01, `${bad} bad of ${frames} frames, lowest over water ${lowest.toFixed(2)} m`);
}
// ---- the camera outside: never under the water or in the ground, even with the nose right up at 15 m
{
  let low = Infinity, lowLand = Infinity, high = 0;
  for (const mode of ['chase', 'close']) for (const pitch of [0, 30, 60, 85, -20]) for (const bank of [0, 80, 180]) {
    const f = mk({ pos: [25600, 15, 38400] }, island), cam = new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000), rig = new CameraRig(cam);
    rig.mode = mode; f.pitch = pitch * DEG; f.bank = bank * DEG; f._sync();
    for (let i = 0; i < 90; i++) rig.update(dt, f, still, 844 / 390);
    low = Math.min(low, cam.position.y);
    // and over the island's slope, 40 m above it
    f.pos.set(isle.x, 0, isle.z + 1200); f.pos.y = island(f.pos.x, f.pos.z) + 40; f._sync(); rig.started = false;
    for (let i = 0; i < 90; i++) rig.update(dt, f, still, 844 / 390);
    lowLand = Math.min(lowLand, cam.position.y - island(cam.position.x, cam.position.z));
    // high up nothing is changed: the camera is where the rig always put it
    if (pitch === 0 && bank === 0) { f.pos.set(25600, 3000, 38400); f._sync(); rig.started = false; for (let i = 0; i < 90; i++) rig.update(dt, f, still, 844 / 390); high = cam.position.y - 3000; }
  }
  check('the camera outside the jet is never under 3 m over the water, whatever the jet is doing at 15 m', low >= 3 - 1e-6, `lowest ${low.toFixed(2)} m`);
  check('...nor in the ground over land', lowLand >= 3 - 1e-6, `lowest ${lowLand.toFixed(2)} m above it`);
  check('...and at height it sits where it always did', high > 3 && high < 9, `${high.toFixed(2)} m above the jet`);
}
{ // (round 8) the cockpit voice's "altitude" goes by the floor in force
  const { lowCall } = await import('../src/flight.js');
  check('"altitude" over land: under 110 m as it always was, level or not', lowCall(109, 40, 0) && lowCall(60, 40, 0) && !lowCall(111, 40, 0) && !lowCall(111, 40, 30));
  check('...and not on a level low pass over open water, at 15 m or at 100', !lowCall(15, 15, 0) && !lowCall(25, 15, 1) && !lowCall(100, 15, 0) && !lowCall(100, 15, 20));
  check('...but still said over open water when low and sinking', lowCall(35, 15, 6) && !lowCall(45, 15, 6));
}
console.log(`${passes} PASS, ${fails} FAIL`);
process.exit(fails ? 1 : 0);
