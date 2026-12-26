// What the replay left out until round 12, in plain Node: a ship's tracer, the beam, the glide bomb watched to its end, the crews under
// their parachutes, the bay doors, a proving flight's gates, and the landing with the camera at the runway's edge. Each is flown for
// real with the recorder running, then played back and held against what happened.
// usage: node tools/replaymoretest.node.mjs
import * as THREE from 'three';
globalThis.document ??= { addEventListener() {}, hidden: false, getElementById: () => null, body: null };
const { Flight } = await import('../src/flight.js');
const { Combat } = await import('../src/combat.js');
const { game, on, emit } = await import('../src/game.js');
const { Tape, listen } = await import('../src/tape.js');
const { Reel } = await import('../src/replay.js');
const { makeLanding } = await import('../src/landing.js');
const { buildAircraft } = await import('../src/aircraft/index.js');
const { AIRFRAMES } = await import('../src/airframes.js');
const { COURSES } = await import('../src/mission-proving.js');

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, targetHold: false }, DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const camera = new THREE.PerspectiveCamera(); camera.updateMatrixWorld();
const model = buildAircraft(AIRFRAMES[0].id), jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene(), model, inputs: { g: 0, gearNow(g) { this.g = g; } }, weapon() {} };
const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0, 1, 0) } }, width: 844, height: 390 };
const tape = new Tape(); listen(tape, on, game);
function rig(at) {
  const flight = new Flight({ pitch: 0, pos: at }), combat = new Combat({ jet, world, flight });
  combat.onEvent = (n, a, b, c) => emit(n, a, b, c); combat.setEnabled(false); tape.clear();
  Object.assign(game, { flight, combat, started: true, paused: false, mode: 'free', replay: null, toast() {} });
  return { flight, combat };
}
const reelOf = (o, more = {}) => new Reel({ ...o, jet, tape, heightAt: () => 0, sound: () => {}, onCut: () => {}, onEnd: () => {}, ...more });
const alive = C => C.tracers.items.filter(t => t.alive && !t.dim && (t.foe || t.by));

// ---- a ship's guns and the beam
{
  seed(3);
  const { flight, combat } = rig([25600, 700, 38400]), truth = [], beams = []; let now = 0;
  combat.spawnShips([{ kind: 'escort', x: flight.pos.x + 500, z: flight.pos.z - 2600, heading: 40, speed: 9 }]);
  const [e] = combat.spawn(1, { kind: 'heavy', distance: 5200, bearing: 0, hold: 99 });
  combat.setSpecial('noonfire'); combat.setWeapon('special');
  let lit = 0, out = null;
  for (let i = 0; i < 34 * 60; i++) {
    const inp = { ...still }, t = e.alive ? e : null; combat.player.damage = 0; combat.player.invuln = 0;
    if (i === 1000) { const c = combat.chutes.send({ pos: flight.pos.clone().add(new THREE.Vector3(80, 60, -400)), vel: new THREE.Vector3(60, 0, -90), quat: new THREE.Quaternion(), fall: 0, k: { pieces: 6 }, size: 1, kind: 'fighter' }, 0); out = c; }
    if (t) { const v = t.pos.clone().sub(flight.pos), d = v.length(); inp.x = clamp(Math.atan2(v.dot(flight.right), v.dot(flight.forward)) * 3, -1, 1); inp.y = clamp(Math.asin(clamp(v.dot(flight.up) / d, -1, 1)) * 3, -1, 1); if (d < 3000 && !lit && Math.abs(inp.x) + Math.abs(inp.y) < 0.3) lit = combat.fireSpecial() ? tape.time : 0; }
    flight.update(dt, inp); combat.update(dt, inp, now); now += dt; tape.tick(dt, flight, combat);
    truth.push({ t: tape.time, n: alive(combat).length, p: alive(combat)[0]?.pos.clone(), beam: combat.beam.left > 0, to: combat.beam.to.clone(), on: !!combat.beam.on, chute: out?.alive && !out.from ? out.pos.clone() : null });
  }
  const fired = truth.reduce((n, x) => Math.max(n, x.n), 0), burned = truth.filter(x => x.beam).length;
  check('a ship fired and the beam burned', fired > 2 && burned > 20 && tape.rn > 10, `${tape.rn} rounds, ${burned} frames of beam`);
  game.started = false;
  const reel = reelOf({ flight, combat }); reel.start();
  let wrong = 0, frames = 0, beamWrong = 0, beamOff = 0, near = 0, chute = 0, hung = 0;
  while (reel.step(dt)) {
    reel.run(); reel.look(camera, 2); frames++;
    const T = truth[clamp(Math.round((reel.t - truth[0].t) / dt), 0, truth.length - 1)], L = alive(combat);
    if (Math.abs(L.length - T.n) > 3) wrong++;
    if (T.p && L.some(t => t.pos.distanceTo(T.p) < 25)) near++; else if (!T.p) near++;
    if (combat.beam.left > 0 !== T.beam) beamWrong++; else if (T.beam && T.on) beamOff += combat.beam.to.distanceTo(T.to) > 12 ? 1 : 0;
    const c = combat.chutes.items.find(c => c.alive); if (T.chute && c) { hung++; chute = Math.max(chute, c.pos.distanceTo(T.chute)); }
  }
  check('their tracer flies again', wrong < frames * 0.06 && near > frames * 0.9, `${wrong} of ${frames} frames wrong`);
  check('the beam burns when it did, on whom it did', beamWrong < 24 && beamOff < 16, `${beamWrong} frames wrong, ${beamOff} on the wrong place`);
  check('the crew hang where they hung', hung > 300 && chute < 12, `${hung} frames, ${chute.toFixed(1)} m`);
  reel.start(); const c0 = truth.at(-60); reel._seek(c0.t); const c = combat.chutes.items.find(c => c.alive);
  check('gone to a later time, they are there as well', !!c && c.pos.distanceTo(c0.chute) < 25, c ? c.pos.distanceTo(c0.chute).toFixed(1) + ' m' : 'nobody'); reel.stop();
}
// ---- the glide bomb, and the doors
{
  seed(9);
  const { flight, combat } = rig([25600, 1800, 38400]); let now = 0, away = 0;
  combat.spawnShips([{ kind: 'cargo', x: flight.pos.x, z: flight.pos.z - 9500, heading: 20, speed: 5 }]); flight.heading = 0; flight._sync();
  combat.setSpecial('millstone'); combat.setWeapon('special');
  for (let i = 0; i < 50 * 60; i++) {
    if (!away && combat.drop.target && i > 400 && combat.fireSpecial()) away = tape.time;
    flight.update(dt, still); combat.update(dt, still, now); now += dt; tape.tick(dt, flight, combat);
  }
  game.started = false;
  const reel = reelOf({ flight, combat }), views = {}; reel.start(); const m = reel.moments[0];
  check('the bomb is known for what it is', away > 0 && !!m?.bomb && m.missile >= 0, JSON.stringify(m));
  let behind = 0; while (reel.step(dt)) { reel.run(); reel.look(camera, 2); views[reel.view] = (views[reel.view] ?? 0) + 1; if (reel.view === 'missile') behind = Math.max(behind, camera.position.distanceTo(reel._shot()?.pos ?? camera.position)); }
  check('and watched from behind to its end', views.missile > 120 && behind < 14, JSON.stringify(views));
  // doors: a rail said to be inside
  const R = model.anchors.rails.map(r => ({ bay: false })); R[2] = { bay: true }; jet.model = { ...model, anchors: { ...model.anchors, rails: R } };
  for (let k = 0; k < tape.n; k++) { const b = tape.at(k) * 6; tape.PB[b + 4] = tape.T[tape.at(k)] < tape.T[tape.at(0)] + 20 ? 4 : 0; }
  const doors = reelOf({ flight, combat }); doors.hatch = undefined; doors.start(); let first = 0, last = 0, t0 = doors.from + 20;
  while (doors.step(dt) && doors.t < t0 + 3) { doors.run(); if (flight.bay) { first ||= doors.t; last = doors.t; } }
  check('the doors open half a second before it goes', first && Math.abs(t0 - first - 0.5) < 0.12 && last < t0 + 0.12, `${(t0 - first).toFixed(2)} s before`); doors.stop(); check('and are shut after', flight.bay === 0); jet.model = model;
}
// ---- a proving flight
{
  const id = 'dash', c = COURSES[id], { flight, combat } = rig([c.start?.x ?? 15000, 700, c.start?.z ?? 47000]); let now = 0, next = 0;
  for (let i = 0; i < 90 * 60 && next < c.gates.length; i++) {
    const g = c.gates[next], v = new THREE.Vector3(...g).sub(flight.pos), inp = { ...still, boost: 1, x: clamp(Math.atan2(v.dot(flight.right), v.dot(flight.forward)) * 4, -1, 1), y: clamp(Math.asin(clamp(v.dot(flight.up) / v.length(), -1, 1)) * 4, -1, 1) };
    flight.update(dt, inp); combat.update(dt, inp, now); now += dt; tape.tick(dt, flight, combat); if (v.length() < c.radius) next++;
  }
  emit('proving:end', { course: id }); game.started = false;
  const reel = reelOf({ flight, combat }), seen = new Set(); check('a proving flight can be seen again', next === c.gates.length && reel.start());
  let max = 0; while (reel.step(dt)) { reel.run(); if (reel.gates) { seen.add(reel.gates.next); max = Math.max(max, reel.rings.mesh.count); } }
  check('with its gates, each gone as it is flown', max === c.gates.length && seen.size >= c.gates.length && !reel.rings.mesh.visible, [...seen].join(' '));
}
// ---- the landing
{
  seed(4);
  const { flight, combat } = rig([25600, 2400, 38400]); let now = 0, ended = 0;
  const base = { x: 38000, y: 27, z: 31280, heading: 0.6, length: 1000 }, H = (x, z) => { const u = (x - base.x) * Math.cos(base.heading) + (z - base.z) * Math.sin(base.heading); return u < -700 || u > 4000 ? 0 : 27; };
  Object.assign(game, { scenery: { base, heightAt: H }, progress: null, end() { ended++; game.started = false; emit('end'); } });
  const fly = secs => { for (let i = 0; i < secs * 60; i++) { flight.update(dt, still); combat.update(dt, still, now); now += dt; emit('test'); tape.tick(dt, flight, combat); } };
  const L = makeLanding({ game, flight, camera, jet, combat, world, sound: {}, controls: { on: {}, pad: true } });
  const pilot = A => ({ ...still, x: clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1), y: clamp(((A.h < 13 ? -(1.2 + 2 * clamp((A.h - 1) / 12, 0, 1)) * DEG : -3.2 * DEG - clamp(A.off, -3, 4) * DEG) - A.gam) * 12, -1, 1), brake: A.spd > A.ref + 5 ? 0.6 : 0 });
  fly(30); L.offer({ why: 'free' }); L.begin();
  const truth = []; let touch = null;
  for (let i = 0; i < 9000 && L.on; i++) { L.step(dt, pilot(L.run)); if (L.on) truth.push({ t: tape.time, p: flight.pos.clone(), h: L.run.h }); if (!touch && L.run.phase === 'roll') touch = flight.pos.clone(); }
  check('landed', L.result?.landed && ended === 1 && tape.touch > 30, `${tape.time.toFixed(0)} s recorded`); check('the fight keeps most of the recording', tape.time < 56, tape.time.toFixed(0));
  const reel = reelOf({ flight, combat }, { heightAt: H, sun: () => new THREE.Vector3(1, 1, 0) }), views = []; reel.start();
  let off = 0, gear = 0, under = 1e9, edge = 0, broke = null, close = 1e9;
  try { while (reel.step(dt)) { reel.run(); reel.look(camera, 2); if (views.at(-1) !== reel.view) views.push(reel.view); if (reel.t > truth.at(-1).t - 20) { const T = truth.findLast(x => Math.abs(x.t - reel.t) < 0.012); if (T) off = Math.max(off, T.p.distanceTo(flight.pos)); } if (flight.gear) gear++; if (reel.view === 'edge') { edge++; close = Math.min(close, camera.position.distanceTo(flight.pos)); under = Math.min(under, camera.position.y - H(camera.position.x, camera.position.z)); } } } catch (e) { broke = e; }
  check('it plays to the end, the last of it from the runway', !broke && views.at(-1) === 'edge' && edge > 700, broke ? String(broke.stack).slice(0, 300) : views.join(' '));
  check('where it was flown, wheels down', off < 2.5 && gear > 900, `${off.toFixed(2)} m, ${gear} frames`); check('the camera stands on the ground beside the runway', under > 1 && close > 18 && close < 45, `${under.toFixed(1)} m up, ${close.toFixed(0)} m at the nearest`);
  // how much of the picture the jet fills from there, held sideways and upright (its own length seen across the picture, or its span head on)
  for (const [name, aspect] of [['sideways', 2.16], ['upright', 0.46]]) {
    reel.start(); reel.look(camera, aspect); reel._seek(tape.touch - 3); let small = 9, large = 0, centre = 0;
    while (reel.step(dt)) { reel.run(); reel.look(camera, aspect); if (reel.view !== 'edge') continue; let lo = 9, hi = -9; for (const z of [-model.size.length / 2, model.size.length / 2]) for (const x of [-model.size.span / 2, model.size.span / 2]) { const p = new THREE.Vector3(x, 0, z).applyQuaternion(flight.quat).add(flight.pos).project(camera); lo = Math.min(lo, p.x); hi = Math.max(hi, p.x); } small = Math.min(small, (hi - lo) / 2); large = Math.max(large, (hi - lo) / 2); centre = Math.max(centre, Math.abs(lo + hi) / 2); }
    check(`well in the picture, ${name}`, small > 0.08 && large < 0.98 && centre < 0.12, `${(small * 100).toFixed(0)} to ${(large * 100).toFixed(0)} % of its width`);
  }
  { const spawn = combat._spawn, hadW = jet.model?.anchors?.gear?.length; let burn = 0, late = 0; reel.start(); reel._seek(tape.touch - 0.5);      // (the tyres burn on for half a moment after the touch, as in the landing itself)
    combat._spawn = function (k, ...a) { if (k === 'puff' && reel.t > tape.touch + 0.06) { if (reel.t < tape.touch + 0.5) burn++; else late++; } return spawn.call(this, k, ...a); };
    while (reel.step(dt) && reel.t < tape.touch + 0.9) reel.run(); delete combat._spawn; if (combat._spawn !== spawn) combat._spawn = spawn; reel.stop(); check('two trails off the tyres after the touch, then no more', burn >= 12 && burn < 40 && late === 0, `${burn} puffs, then ${late}, ${hadW} wheels`); }
  check('and everything is put back', flight.gear === 0 && jet.inputs.g === 0 && !reel.on);
  reel.start(); reel.next(); check('Next goes to the runway', Math.abs(reel.t - (tape.touch - 5)) < 0.2 && reel.view === 'edge', `${(tape.touch - reel.t).toFixed(1)} s before`); reel.stop();
}
console.log(fails ? `${fails} FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
