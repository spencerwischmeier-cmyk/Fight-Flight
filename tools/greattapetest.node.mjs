// The great cruiser and the submarine in the replay (src/great-tape.js), in plain Node: a fight with each is written down and played again; each is where it was, has what it had, comes up, goes
// down and is gone when it was.     node tools/greattapetest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { Tape, listen } from '../src/tape.js';
import { Reel } from '../src/replay.js';
import { game, on, emit } from '../src/game.js';
import { behind, wantBehind } from '../src/behind.js'; await wantBehind('act3'); await wantBehind('ferry');
let fails = 0, passed = 0, die = 1; const dt = 1 / 30, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, camera = new THREE.PerspectiveCamera(60, 2, 1, 60000);
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
Math.random = () => (die = (die * 16807) % 2147483647) / 2147483647;
const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0, 1, 0) } } }, tape = new Tape(); listen(tape, on, game);
for (const who of process.env.ONLY?.split(',') ?? ['cruiser', 'submarine', 'longnight', 'landship', 'ferryman']) {
  die = 11; const flight = new Flight({ pitch: 0 }), C = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight }); C.onEvent = (n, ...a) => emit(n, ...a); C.setEnabled(false); C.ground = () => 0;
  Object.assign(game, { flight, combat: C, started: true, replay: null }); tape.clear(); flight.pos.set(25600, 900, 38400); C.player.invuln = 1e9;
  if (who === 'longnight') { flight.pos.y = 2500; C.spawnLongNight({ x: 25900, y: 2700, z: 36200, heading: 60, radio: false, calm: true }); } if (who === 'landship') { const L = behind('act3').landship(C); L.take(); L.send({ x: 25900, z: 36200, heading: 60, calm: true }); } if (who === 'ferryman') { const X = behind('ferry').ferryman(C); X.send({ x: 25900, z: 36200, heading: 60, calm: true, asleep: true }); X.wake(); } const F = C[who], o = { x: 25900, z: 36200, heading: 60, radio: false, calm: true }; if (who === 'cruiser') C.spawnCruiser(o); else if (who === 'submarine') C.spawnSubmarine({ ...o, after: 2, target: { x: 30000, z: 20000 } });
  const truth = [], left = () => F.slots.filter(e => (F.left ? F.left[e.fortI] : F.look.life.value[e.fort.tag] > 0)).length; let hits = 0, now = 0;
  const steps = 62 / dt; for (let i = 0; i < steps; i++) {
    if (i > 14 / dt && i % 45 === 0 && F.up) { const e = F.slots.find(e => e.alive && e.fort.kind !== 'core') ?? F.slots.find(e => e.alive); if (e) { hits++; C._hitEnemy(e, 1e6, 'missile'); } }
    if (who === 'ferryman' && i % 300 === 0 && i > 32 / dt) F._breathe(6); if (F.st === 'deep' && F.stT > 4) { F.stT = 4; F.goal.copy(F.pos); } if (F.phase === 'armoured' && F.upN > 1) F.wounds = 0;          // (up again soon, and then it stays)
    if (Math.hypot(flight.pos.x - F.pos.x, flight.pos.z - F.pos.z) > 3500) { flight.pos.x += (F.pos.x - flight.pos.x) * 0.9; flight.pos.z += (F.pos.z - flight.pos.z) * 0.9; flight._sync?.(); }          // (it stays in sight)
    flight.update(dt, still); C.update(dt, still, now); now += dt; tape.tick(dt, flight, C);
    truth.push({ t: tape.time, x: F.pos.x - tape.wrap.x, y: F.pos.y, z: F.pos.z - tape.wrap.z, phase: F.phase, st: F.st, left: left(), bank: F.bank, half: F.halves[1].elements.slice(0, 15) });
  }
  check(`${who}: the fight has it hit, broken and going down`, truth.some(q => q.phase === 'falling') && hits > 3, `${hits} hits, ${truth.at(-1).phase} at the end`);
  game.started = false; const reel = new Reel({ flight, combat: C, tape, heightAt: () => 0, sound: () => {}, onCut: () => {}, onEnd: () => {} }); let broke = null, off = 0, wrong = 0, phases = 0, n = 0, fire = 0, tilt = 0, laid = 0, turns = 0, seen = new Set();
  try {
    check('   and there is something to see again', reel.start() && reel.moments.length > 0, `${reel.moments.length} moments`);
    while (reel.step(dt)) {
      reel.run(); reel.look(camera, 2); const T = truth[Math.max(0, Math.min(truth.length - 1, Math.round((reel.t - truth[0].t) / dt)))]; n++; if (F.up) { let k = -1; for (const e of F.slots) if (e.fort.kind === 'turret') { k++; if (!e.alive || !(e.pos.distanceTo(C.player.pos) < 3000)) continue; turns++; const d = C.player.pos.clone().addScaledVector(C.player.vel, e.pos.distanceTo(C.player.pos) / (e.k.gunSpeed || 900)).sub(e.pos).normalize().applyQuaternion(F.quat.clone().invert()), h = Math.atan2(-d.x * (e.fort.up < 0 ? -1 : 1), -d.z), a = Math.abs(h - F.aim[k][0]) % (2 * Math.PI); if (Math.min(a, 2 * Math.PI - a) < 0.25) laid++; } } seen.add(F.phase === 'armoured' && F.st ? F.st : F.phase);
      if (F.phase !== T.phase) { phases++; continue; } if (F.phase === 'none') continue;
      off = Math.max(off, Math.hypot(F.pos.x - reel.base.x - T.x, F.pos.y - T.y, F.pos.z - reel.base.z - T.z)); if (left() !== T.left) wrong++; tilt = Math.max(tilt, Math.abs(F.bank - T.bank)); if (F.phase === 'falling') for (const p of C.parts) if (p.alive && p.kind === 'fire') { fire++; break; }
      for (let q = 0; q < 12; q++) if (q % 4 < 3) tilt = Math.max(tilt, Math.abs(F.halves[1].elements[q] - T.half[q]));
    }
  } catch (e) { broke = e; }
  check('   it plays through', !broke && n > 1000, broke ? String(broke.stack).slice(0, 400) : `${n} frames: ${[...seen].join(' ')}`);
  check('   it was where it was, leaned as it leaned, broke when it broke', off < 6 && tilt < 0.08 && phases < 12, `${off.toFixed(1)} m, ${tilt.toFixed(3)}, ${phases} frames out of step`);
  check('   with what it had left, and what was shot away on fire', wrong < 60 && fire > 40, `${wrong} frames wrong, ${fire} of fire going down`);
  check('   its turrets follow the jet', turns > 100 && laid > turns * 0.6, `${laid} of ${turns}`);
  reel.stop('leave'); reel._wipe(); check('   and when the film is over it is gone', !F.busy && F.slots.every(e => !e.alive) && F.burning.length === 0);
}
console.log(`${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
