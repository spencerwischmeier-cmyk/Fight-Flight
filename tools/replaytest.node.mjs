// The replay in plain Node: a real fight is flown with the recorder running (src/tape.js), then played back
// (src/replay.js) and held against what really happened. Nothing is drawn.
// usage: node tools/replaytest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { game, on, emit } from '../src/game.js';
import { Tape, listen, N, EV } from '../src/tape.js';
import { Reel, LEAST } from '../src/replay.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const real = Math.random;
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

function rig(at) {
  const flight = new Flight({ pitch: 0, pos: at });
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0, 1, 0) } } };
  const jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() };
  const combat = new Combat({ jet, world, flight });
  const tape = new Tape();
  Object.assign(game, { flight, combat, started: true, replay: null });
  let told = 0;
  combat.onEvent = (name, a, b, c) => { told++; emit(name, a, b, c); };
  combat.setEnabled(false);
  listen(tape, on, game);
  return { flight, combat, tape, world, told: () => told };
}
// the simple pilot of the other tests: point at the target, fire when locked
function pilot(flight, combat, inp) {
  const t = combat.target;
  Object.assign(inp, still);
  if (!t) return;
  const v = t.pos.clone().sub(flight.pos), d = v.length(), ex = Math.atan2(v.dot(flight.right), v.dot(flight.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(flight.up) / Math.max(d, 1))));
  inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
  if (combat.locked) combat.fireMissile();
}

seed(11);
const R = rig([51150, 2500, 300]);              // (close to the seam of the wrapped world, so the flight crosses it)
seed(11);          // (again, now that all is built: three.js takes four of these for the name of every mesh, and one mesh more was another fight)
const { flight, combat, tape } = R, truth = [], inp = { ...still };
combat.spawn(3, { kind: 'fighter', distance: 3500 });
combat.spawnShips([{ kind: 'cargo', x: flight.pos.x, z: flight.pos.z - 9000, heading: 40, speed: 9 }]);
let now = 0, wraps = 0; const took = [];
const wrap = new THREE.Vector3();
for (let i = 0; i < 95 * 60; i++) {
  if (combat.alive === 0 && i % 240 === 0) combat.spawn(2, { kind: i % 480 ? 'fighter' : 'ace', distance: 3500 });
  pilot(flight, combat, inp);
  if (combat.target && i % 900 < 60) inp.gun = true;
  flight.update(dt, combat.player.dead ? still : inp);
  if (flight.shift.lengthSq() > 0) { combat.shift(flight.shift); wrap.add(flight.shift); wraps++; }
  combat.update(dt, inp, now); now += dt;
  const s = performance.now(); tape.tick(dt, flight, combat); if (i > 600) took.push(performance.now() - s);
  truth.push({ t: tape.time, dead: combat.player.dead, p: flight.pos.clone().sub(wrap), q: flight.quat.clone(), e: combat.enemies.slice(0, 16).map(e => (e.alive ? e.pos.clone().sub(wrap) : null)), m: combat.missiles.map(m => (m.alive ? m.pos.clone().sub(wrap) : null)) });
}
game.started = false;
const kills = combat.player.kills;
check('the ring holds the last minute and a quarter', tape.n === N && Math.abs(tape.length - 75) < 0.5, `${tape.length.toFixed(1)} s of 95 flown`);
check('under a megabyte, all of it made at the start', tape.bytes < 1e6, `${Math.round(tape.bytes / 1024)} KB`);
check('the flight crossed the seam of the world and shot things down', wraps > 0 && kills > 2, `${wraps} wraps, ${kills} kills`);

// ---- play it back
const cuts = [], at = [], heard = {};
const reel = new Reel({ flight, combat, tape, heightAt: () => 0, sound: n => { heard[n] = (heard[n] ?? 0) + 1; }, onCut: v => { cuts.push(v); at.push(frames); }, onEnd: why => { ended = why; } });
let ended = null, frames = 0;
const before = { pos: flight.pos.clone(), told: R.told(), kills };
const said = combat.onEvent;
check('there is a replay to be had', reel.can && reel.start());
check('it knows the moments worth seeing', reel.moments.length >= 1, reel.moments.map(m => `${(m.t - reel.from).toFixed(0)}s${m.missile >= 0 ? ' missile' : ''}`).join(', '));
const camera = new THREE.PerspectiveCamera();
camera.updateMatrixWorld();
let off = 0, offE = 0, offM = 0, turnOff = 0, n = 0, nE = 0, nM = 0, blind = 0, bad = 0, cost = 0, views = {}, shot = [];
const w = new THREE.Vector3(), basis = new THREE.Vector3();
while (reel.on && frames < 60 * 200) {
  const s = performance.now();
  if (!reel.step(dt)) break;
  if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
  reel.run(); reel.look(camera, 844 / 390);
  cost += performance.now() - s; frames++;
  views[reel.view] = (views[reel.view] ?? 0) + 1;
  // held against the truth at the same moment
  let k = Math.round((reel.t - truth[0].t) / dt); k = Math.max(0, Math.min(truth.length - 1, k));
  const T = truth[k], late = reel.t - T.t; basis.copy(reel.base);
  if (!T.dead && !truth[Math.max(0, k - 12)].dead && !truth[Math.min(truth.length - 1, k + 12)].dead) { w.copy(T.p).add(basis).addScaledVector(flight.path, flight.speed * late); off = Math.max(off, w.distanceTo(flight.pos)); turnOff = Math.max(turnOff, T.q.angleTo(flight.quat)); n++; }
  T.e.forEach((p, i) => { const e = combat.enemies[i]; if (p && e.alive) { w.copy(p).add(basis).addScaledVector(e.vel, late); offE = Math.max(offE, w.distanceTo(e.pos)); nE++; } });
  T.m.forEach((p, i) => { const m = combat.missiles[i]; if (p && m.alive) { w.copy(p).add(basis).addScaledVector(m.dir, m.speed * late); const d = w.distanceTo(m.pos); if (d < 400) offM = Math.max(offM, d); else bad++; nM++; } });
  if (![...camera.position, ...camera.quaternion, camera.fov].every(Number.isFinite)) blind++;
  if (reel.view === 'missile' || reel.view === 'target') shot.push(camera.position.distanceTo(reel.view === 'missile' ? (reel._shot()?.pos ?? camera.position) : reel.mark));
}
check('the jet flies the line it flew', n > 1000 && off < 2, `worst ${off.toFixed(2)} m, ${(turnOff * 57.3).toFixed(1)} degrees`);
check('so do the enemy jets', nE > 1000 && offE < 12, `worst ${offE.toFixed(1)} m over ${nE}`);
check('and the missiles', nM > 200 && bad / nM < 0.01 && offM < 60, `worst ${offM.toFixed(0)} m over ${nM}, ${bad} astray`);
check('the camera is always somewhere', blind === 0);
check('it is seen from behind, going by, beside, from the missile and close to the target', ['low', 'fly', 'side', 'missile', 'target'].every(v => views[v] > 20), JSON.stringify(views));
check('no cut comes within half a second of the last', cuts.length > 5 && at.every((x, i) => i < 2 || x - at[i - 1] >= 30), `${cuts.length} cuts in ${(frames / 60).toFixed(0)} s: ${cuts.slice(0, 14).join(' ')}`);
check('nobody is told of what the puppets do', R.told() === before.told, `${R.told() - before.told}`);
check('it is heard', heard.explode > 0 && heard.launch > 0, JSON.stringify(heard));
check('at the end it lets go: the flight, the sky and the news as they were', ended === 'end' && combat.onEvent === said && flight.pos.distanceTo(before.pos) < 1 && combat.enemies.every(e => !e.alive) && combat.missiles.every(m => !m.alive));
console.log(`cost: ${(cost / frames).toFixed(3)} ms a frame played back; recording: ${(took.reduce((a, b) => a + b, 0) / took.length).toFixed(4)} ms a frame, 999 in a thousand under ${took.sort((a, b) => a - b)[Math.floor(took.length * 0.999)].toFixed(2)} ms`);

// ---- the buttons: next moment, another camera, leaving
reel.start();
const t0 = reel.t; reel.next();
check('Next goes to just before a kill', reel.on && reel.t > t0 && reel.moments.some(m => m.t - reel.t > 1 && m.t - reel.t < 4), `${(reel.t - t0).toFixed(1)} s on`);
const seen = new Set(); for (let i = 0; i < 5; i++) seen.add(reel.change());
check('a tap changes the camera', seen.size >= 4, [...seen].join(' '));
reel.stop('leave');
check('leaving gives everything back', ended === 'leave' && !reel.on && combat.onEvent === said);

// ---- the fortress, ships and sites, friends and a player shot down: all of them come back where they were
{
  seed(5);
  const R = rig([25600, 2400, 38400]), { flight, combat, tape } = R, truth = [];
  combat.spawnFortress({ calm: true, radio: false }); combat.spawnFriends(1, {});
  const [ship] = combat.spawnShips([{ kind: 'cargo', x: flight.pos.x + 600, z: flight.pos.z - 3000, heading: 40, speed: 9 }]);
  combat.spawnSites([{ kind: 'fuel', x: flight.pos.x - 500, z: flight.pos.z - 3000, heading: 0, calm: true }]);
  let now = 0;
  for (let i = 0; i < 40 * 60; i++) {
    if (i === 900) combat._kill(ship, 'missile');
    if (i === 1200) combat._kill(combat.sites[0], 'missile');
    if (i === 1500) { const e = combat.fortress.slots.find(e => e.alive && e.fort.kind === 'engine'); combat._kill(e, 'missile'); }
    if (i === 2000) { combat.player.invuln = 0; combat._hurt(500); }
    combat.player.invuln = i < 1990 ? 9 : 0;
    flight.update(dt, still); combat.update(dt, still, now); now += dt; tape.tick(dt, flight, combat);
    truth.push({ t: tape.time, f: combat.fortress.pos.clone(), n: combat.fortress.slots.filter(e => e.alive).length, w: combat.friends[0].alive ? combat.friends[0].pos.clone() : null, s: ship.pos.clone(), sink: ship.sink > 0, dead: combat.player.dead });
  }
  game.started = false;
  let broke = null; const views = new Set();
  const reel = new Reel({ flight, combat, tape, heightAt: () => 0, sound: () => {}, onCut: v => views.add(v), onEnd: () => {} });
  check('four moments: a ship, a site, a part of the fortress, and the player going down', reel.start() && reel.moments.length === 4, reel.moments.map(m => m.how).join(' '));
  let offF = 0, offW = 0, offS = 0, parts = 0, sunk = 0, down = 0;
  try {
    while (reel.step(dt)) {
      reel.run(); reel.look(camera, 2); if (reel.view === 'wreck' || combat.playerWreck?.alive) down++;
      const T = truth[Math.max(0, Math.min(truth.length - 1, Math.round((reel.t - truth[0].t) / dt)))];
      offF = Math.max(offF, T.f.distanceTo(combat.fortress.pos)); offS = Math.max(offS, T.s.distanceTo(ship.pos)); if (combat.fortress.slots.filter(e => e.alive).length !== T.n) parts++;
      if (T.w && combat.friends[0].alive) offW = Math.max(offW, T.w.distanceTo(combat.friends[0].pos)); if (T.sink === ship.sink > 0) sunk++;
    }
  } catch (e) { broke = e; }
  check('it plays through', !broke, broke ? String(broke.stack).slice(0, 300) : [...views].join(' '));
  check('the fortress, the friend and the ship where they were', offF < 4 && offW < 12 && offS < 25, `${offF.toFixed(1)} m, ${offW.toFixed(1)} m, ${offS.toFixed(1)} m`);
  check('what was lost is lost when it was', parts < 30 && sunk > 2000 && down > 60, `${parts} frames wrong of 2400, ${down} of the wreck`);
}
tape.clear();
check('with nothing recorded there is no replay', !reel.can && !reel.start(), `least ${LEAST} s`);

// ---- joined to the game with no page: it starts, and a fault in it ends the replay and nothing else
{
  const { makeReplay } = await import('../src/replay.js');
  globalThis.document = { getElementById: () => null, body: { classList: { add() {}, remove() {} } } };
  Object.assign(game, { started: true });
  const R = makeReplay({ game, flight, camera, jet: null, combat, world: { reset: false, width: 844, height: 390 }, sound: { event() {}, play() {} } });
  game.replay = R; emit('begin', {});
  for (let i = 0; i < 600; i++) { flight.update(dt, still); combat.update(dt, still, now); now += dt; emit('tick', dt); }
  check('not while still flying', !R.play());
  game.started = false; emit('end');
  check('once the flight is over it plays', R.play() && R.on && R.step(dt) === true);
  R._jets = () => { throw new Error('made to fail'); };
  const log = console.error; console.error = () => {}; R.step(dt); R.run(); console.error = log;
  check('a fault in it ends the replay, not the game', !R.on && combat.onEvent === said && R.step(dt) === false);
  game.replay = null;
}

// ---- recording makes nothing: a minute of looks at a quiet sky
{
  game.started = true;
  // (the engine itself leaves some 600 KB in whichever minute it is still turning the recorder into fast code, now one, now another: the least of
  // thirty minutes is the recorder's own. Round 14: this was why the check failed on one run and not on the next; the recorder leaves nothing.)
  let kb = Infinity;
  for (let m = 0; m < 30 && kb >= 40; m++) {
    await new Promise(r => setTimeout(r, 30));      // (and it needs a moment to itself to hand the fast code over)
    const h0 = process.memoryUsage().heapUsed;
    for (let i = 0; i < 60 * 60; i++) tape.tick(dt, flight, combat);
    const left = (process.memoryUsage().heapUsed - h0) / 1024; if (left >= 0) kb = Math.min(kb, left);      // (under 0: the engine swept in the middle of it)
  }
  check('a minute of recording leaves no litter to speak of', kb < 40, `${kb.toFixed(0)} KB`);
}
console.log(fails ? `${fails} FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
