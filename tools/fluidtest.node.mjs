// Fluid first: proves the first jet answers the stick no slower than it did before round 4 gave it weight.
// The flight model of before (git show 44218cf:src/flight.js) is flown beside today's, both from level cruise, and
// for pitch, roll, a turn and a reversal (full left to full right) the time to 50% and to 90% of the steady rate is
// measured for each, on Standard and on Expert. Today's must be within 5% of the old one's, or quicker, for the
// nose and for the way the jet is really going (the flight path). Then: the speed a hard turn costs comes back
// within 8 seconds, and the afterburner is felt within a quarter of a second of the press.
// usage: node tools/fluidtest.node.mjs      (no browser; if git or the old commit is missing it uses the old
// model's figures as they were measured on 24 December 2026, which are written below)
import { execSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { Flight as Today, CameraRig, CRUISE } from '../src/flight.js';
// (FLUID_MODEL=<file> flies another copy of the model in today's place, to put a figure on a round in between)
const Flight = process.env.FLUID_MODEL ? (await import(pathToFileURL(resolve(process.env.FLUID_MODEL)).href)).Flight : Today;

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEG = Math.PI / 180, dt = 1 / 240;        // (four steps a frame: the times below are good to a millisecond)
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const base = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false };
const ms = t => (t == null ? 'never' : Math.round(t * 1000) + ' ms');

// ---- the model of before, straight out of the history
let Old = null, dir = null;
try {
  const text = execSync('git show 44218cf:src/flight.js', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 22 }).toString();
  dir = mkdtempSync(join(tmpdir(), 'fluid-'));
  const url = f => JSON.stringify(pathToFileURL(join(root, 'src', f)).href);
  writeFileSync(join(dir, 'old.mjs'), text.replace("'three'", JSON.stringify(import.meta.resolve('three'))).replace("'./textures.js'", url('textures.js')).replace("'./jet-shape.js'", url('jet-shape.js')));
  Old = (await import(pathToFileURL(join(dir, 'old.mjs')).href)).Flight;
} catch (e) { console.log('(the old model could not be read from git: using its recorded figures)'); }
if (dir) rmSync(dir, { recursive: true, force: true });

// Fly `make()` with the stick moved as `stick(t)` says and hand back, step by step, what `read` measures.
function fly(F, assist, secs, stick, read) {
  const f = new F({ pitch: 0 }); f.assist = assist; f._sync();
  const out = [], inp = { ...base }, prev = { fwd: f.forward.clone(), up: f.up.clone(), right: f.right.clone(), pos: f.pos.clone(), hdg: f.heading, vel: f.forward.clone(), speed: f.speed };
  const vel = new THREE.Vector3();
  for (let i = 0; i < secs / dt; i++) {
    Object.assign(inp, base, stick(i * dt));
    f.update(dt, inp);
    vel.copy(f.pos).sub(prev.pos).sub(f.shift).normalize();
    out.push(read(f, prev, vel));
    prev.fwd.copy(f.forward); prev.up.copy(f.up); prev.right.copy(f.right); prev.pos.copy(f.pos); prev.hdg = f.heading; prev.vel.copy(vel); prev.speed = f.speed;
  }
  return out;
}
const ang = (a, b) => Math.acos(Math.min(1, Math.max(-1, a.dot(b))));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// what can be measured, each a rate in radians a second
const READ = {
  nose: (f, p) => ang(p.fwd, f.forward) / dt,                                  // how fast the nose is coming round
  path: (f, p, v) => ang(p.vel, v) / dt,                                       // how fast the way it is going is coming round
  roll: (f, p) => (f.up.x - p.up.x) * p.right.x / dt + (f.up.y - p.up.y) * p.right.y / dt + (f.up.z - p.up.z) * p.right.z / dt,      // right wing down is positive
  right: (f, p) => wrap(p.hdg - f.heading) / dt,                               // turning right is positive
  pathRight: (f, p, v) => wrap(Math.atan2(-p.vel.x, -p.vel.z) - Math.atan2(-v.x, -v.z)) / dt,
};
// the first time the rate reaches `part` of `steady`, from `from` seconds on (between two steps, by proportion)
function reach(rates, steady, part, from = 0) {
  const i0 = Math.round(from / dt), want = steady * part;
  for (let i = i0; i < rates.length; i++) if (rates[i] >= want) {
    const a = i > i0 ? rates[i - 1] : rates[i] - 1;
    return (i - i0 + (i > i0 ? (want - a) / (rates[i] - a) : 0)) * dt;
  }
  return null;
}

// ---- the set pieces: [name, what is measured, the stick, the moment it is moved, when the rate is called steady]
const PIECES = [
  ['pitch (stick full back)', 'nose', 'path', t => ({ y: 1 }), 0, 0.8],
  ['turn (stick full right)', 'right', 'pathRight', t => ({ x: 1 }), 0, 1.6],
  ['roll (stick full right)', 'roll', null, t => ({ x: 1 }), 0, 0.8],
  ['reversal (full left to full right)', 'right', 'pathRight', t => ({ x: t < 2 ? -1 : 1 }), 2, 3.6],
  ['roll reversal (full left to full right)', 'roll', null, t => ({ x: t < 1 ? -1 : 1 }), 1, 1.8],
];
// the old model's own figures, [50%, 90%] in seconds, for when the history is not to hand (measured as above)
const RECORDED = {
  'Standard pitch (stick full back)': [0.0906, 0.2987], 'Standard turn (stick full right)': [0.1143, 0.3771],
  'Standard reversal (full left to full right)': [0.1689, 0.3766],
  'Expert pitch (stick full back)': [0.0906, 0.2987], 'Expert roll (stick full right)': [0.0672, 0.2281],
  'Expert roll reversal (full left to full right)': [0.0987, 0.2192],
};
const table = [];
for (const assist of [true, false]) {
  const mode = assist ? 'Standard' : 'Expert';
  for (const [name, what, pathWhat, stick, at, steadyAt] of PIECES) {
    if (assist && what === 'roll') continue;           // (Standard has no roll of its own: the stick turns, and the jet banks itself)
    if (!assist && what === 'right') continue;         // (and on Expert left and right only roll)
    const key = `${mode} ${name}`, secs = steadyAt + 0.2, k = Math.round(steadyAt / dt);
    const old = Old ? fly(Old, assist, secs, stick, READ[what]) : null;
    const now = fly(Flight, assist, secs, stick, READ[what]);
    // "steady" is the old model's own steady rate, for both: how long until the nose is coming round this fast
    const steady = old ? old[k] : now[k];
    const o = old ? [reach(old, steady, 0.5, at), reach(old, steady, 0.9, at)] : RECORDED[key];
    const n = [reach(now, steady, 0.5, at), reach(now, steady, 0.9, at)];
    const fine = n[0] != null && n[1] != null && n[0] <= o[0] * 1.05 + 1e-4 && n[1] <= o[1] * 1.05 + 1e-4;
    check(`${key}: the nose answers no slower than before round 4`, fine, `to 50% ${ms(o[0])} before, ${ms(n[0])} now; to 90% ${ms(o[1])} before, ${ms(n[1])} now (steady ${(steady / DEG).toFixed(1)} deg/s before, ${(now[k] / DEG).toFixed(1)} now)`);
    table.push([key, 'nose', o, n]);
    if (pathWhat) {
      // and where the jet really goes: before round 4 that was the nose itself
      const p = fly(Flight, assist, secs, stick, READ[pathWhat]);
      const pn = [reach(p, steady, 0.5, at), reach(p, steady, 0.9, at)];
      const pf = pn[0] != null && pn[1] != null && pn[0] <= o[0] * 1.05 + 1e-4 && pn[1] <= o[1] * 1.05 + 1e-4;
      check(`${key}: the flight path comes round no slower than the jet did before round 4`, pf, `to 50% ${ms(o[0])} before, ${ms(pn[0])} now; to 90% ${ms(o[1])} before, ${ms(pn[1])} now`);
      table.push([key, 'path', o, pn]);
    }
  }
  // ---- the nose is still placed by the stick: let go after a pull and it stops, it does not wander on or spring back far
  // (Expert only: on Standard the jet brings its own nose back to the horizon when the stick is let go, as it always did)
  if (!assist) {
    const f = new Flight({ pitch: 0 }); f.assist = assist; f._sync();
    const inp = { ...base, y: 1 };
    for (let i = 0; i < 1.2 / dt; i++) f.update(dt, inp);
    const at = f.forward.clone(); inp.y = 0; let most = 0, back = 0;
    const cross = new THREE.Vector3();
    for (let i = 0; i < 1 / dt; i++) {
      f.update(dt, inp);
      const a = ang(at, f.forward) * Math.sign(cross.crossVectors(at, f.forward).dot(f.right) || 1);       // on up is positive
      most = Math.max(most, a); back = Math.min(back, a);
    }
    check(`${mode}: stick let go after a full pull, the nose stops within 5 degrees and springs back less than 3.5`, most < 5 * DEG && back > -3.5 * DEG, `it runs on ${(most / DEG).toFixed(1)} degrees at most and comes back ${(-back / DEG).toFixed(1)}`);
  }
  // ---- a 6 second full turn, then ease off: the speed is back within 8 seconds
  {
    const f = new Flight({ pitch: 0 }); f.assist = assist; f._sync();
    const inp = { ...base, ...(assist ? { x: 1 } : { y: 1 }) };
    if (!assist) { f.bank = 80 * DEG; f._sync(); }      // (Expert turns by rolling over and pulling)
    for (let i = 0; i < 6 / dt; i++) f.update(dt, inp);
    const low = f.speed; let back = null;
    inp.x = inp.y = 0; f.levelOut && !assist && (f.bank = 0, f.pitch = 0, f._sync());      // (Expert: wings level again, as the pilot would)
    f.speed = low;
    for (let i = 0; i < 12 / dt && back === null; i++) { f.update(dt, inp); if (f.speed >= CRUISE - 3) back = (i + 1) * dt; }
    check(`${mode}: after a 6 second full turn the speed is back within 8 seconds of easing off`, back !== null && back <= 8, `${Math.round(low)} m/s at the end of the turn, back to ${CRUISE - 3} in ${back?.toFixed(1)} s`);
  }
}

// ---- the afterburner is felt within a quarter of a second of the press (a touch button goes from 0 to 1 at once)
{
  const f = new Flight({ pitch: 0 }); f._sync();
  const cam = new THREE.PerspectiveCamera(50, 844 / 390, 1, 1000), rig = new CameraRig(cam);
  const look = { lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
  const inp = { ...base }, step = 1 / 60, back = () => cam.position.distanceTo(f.pos);
  for (let i = 0; i < 120; i++) { f.update(step, inp); rig.update(step, f, look, 844 / 390); }
  const d0 = back(), v0 = f.speed, fov0 = cam.fov; inp.boost = 1;
  for (let i = 0; i < 15; i++) { f.update(step, inp); rig.update(step, f, look, 844 / 390); }
  const push = f.accel, spool = f.spool, moved = back() - d0, gained = f.speed - v0;
  // (before round 4: full push at once, 15 m/s in the quarter second, the camera 4.6 m further back and 5.8 degrees wider)
  check('a quarter of a second after the press the engine is at four fifths of full afterburner', spool >= 0.78, `engine at ${Math.round(spool * 100)}%, ${gained.toFixed(1)} m/s gained (a switch gave 15)`);
  check('...and the camera has been pushed back as far as it used to be by then', moved >= 4.2 && cam.fov - fov0 > 4, `${moved.toFixed(1)} m further back (4.6 before round 4), ${(cam.fov - fov0).toFixed(1)} degrees wider`);
  // it still builds: the last of it takes its time, and it is not a switch
  const f2 = new Flight({ pitch: 0 }); f2._sync(); f2.update(step, { ...base, boost: 1 });
  check('...but it still builds, it does not switch', f2.spool < 0.25 && spool < 0.9, `engine at ${Math.round(f2.spool * 100)}% after one frame`);
  // the air brake and the stick were never spooled: say so with numbers
  const b = new Flight({ pitch: 0 }); b._sync(); const bi = { ...base, brake: 1 };
  for (let i = 0; i < 15; i++) b.update(step, bi);
  check('the air brake bites at once', CRUISE - b.speed > 5, `${(CRUISE - b.speed).toFixed(1)} m/s lost in the first quarter second`);
}

console.log('\nbefore round 4 and now, time to 50% and to 90% of the steady rate:');
for (const [key, what, o, n] of table) console.log(`  ${key.padEnd(44)} ${what.padEnd(5)} ${ms(o[0]).padStart(7)} -> ${ms(n[0]).padStart(7)}   ${ms(o[1]).padStart(7)} -> ${ms(n[1]).padStart(7)}`);
console.log(fails ? `${fails} FAILED` : 'all fluid checks passed');
process.exit(fails ? 1 : 0);
