// The landing (src/landing.js) in plain Node: which end it comes in over (the real island), flown by a rough pilot at every
// level for the lightest and heaviest aircraft, left alone on Easy, bounced, wrecked, gone round, its marks and its pay, and that a
// flight is put back as it was.
//   node tools/landingtest.node.mjs
import * as THREE from 'three';
globalThis.document ??= { addEventListener() {}, hidden: false, getElementById: () => null, body: null };
let pads = [];
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true, writable: true });
const { Flight } = await import('../src/flight.js');
const { game, emit, on } = await import('../src/game.js');
const { AIRFRAMES } = await import('../src/airframes.js');
const { buildAircraft } = await import('../src/aircraft/index.js');
const { stance } = await import('../src/takeoff.js');
const { buildIslands, heightAt, findBase, levelPad } = await import('../src/island-shape.js');
const { layoutBase, FIELD } = await import('../src/base.js');
const { Approach, way, LAND, EASE, marksFor, flare, makeLanding } = await import('../src/landing.js');

let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };
const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// the real island, its ground levelled as the scenery does it
const islands = buildIslands(), big = islands.filter(s => s.kind !== 'north').reduce((a, b) => (!a || b.size > a.size ? b : a), null), spot = findBase(big), field = layoutBase(spot);
for (const [fu, fv, fl, fw] of FIELD.flat) { const m = field.at(fu, fv); levelPad(big, m.x - big.x, m.z - big.z, spot.heading, spot.height, fl, fw, FIELD.skirt); }
const H = (x, z) => heightAt(islands, x, z), base = { x: spot.x, y: spot.height, z: spot.z, heading: spot.heading, length: FIELD.runL * 2 };
const W = way(base, H);
check('there is a way in', !!W);
check('it comes in over the sea', H(W.x - W.dx * 1500, W.z - W.dz * 1500) < 1 && H(W.x + W.dx * 1500, W.z + W.dz * 1500) > 100);
{ let least = 1e9; for (let d = 400; d <= 4000; d += 50) least = Math.min(least, spot.height + d * Math.tan(LAND.slope) - H(W.x + W.dx * (W.aim - d), W.z + W.dz * (W.aim - d))); check('nothing stands in the way down', least > 20, least.toFixed(0)); console.log('least room under the way down', least.toFixed(0), 'm'); }
check('no way through a hill', way(base, (x, z) => { const u = (x - W.x) * W.dx + (z - W.z) * W.dz; return Math.abs(u) > 800 ? 400 : 27; }) === null);
check('no runway, no landing', way(null) === null && way({ x: 0, y: 0, z: 0, heading: 0, length: 300 }) === null);

// a pilot who does what the signs say, a little late, with nothing but a stick and two triggers
const fly = (A, dt, skill = 1, most = 120) => {
  const seen = []; let sx = 0, sy = 0;
  while (A.phase !== 'done' && A.phase !== 'crash' && A.t < most) {
    const to = clamp(-A.v / 380 - (A.wind ? A.wind / A.spd : 0), -0.25, 0.25), x = clamp((to - A.psi) * 5 - A.bank * 0.9, -1, 1);
    const want = A.h < 13 ? flare(A.h) : -LAND.slope - clamp(A.off * 1.2, -3, 4) * DEG, y = clamp((want - A.gam) * 16, -1, 1);
    sx += (x * skill - sx) * Math.min(1, dt * 5); sy += (y * skill - sy) * Math.min(1, dt * 5);
    const n = A.step(dt, sx, sy, A.spd < A.ref - 6 ? 0.3 : 0, A.spd > A.ref + 5 ? 0.6 : 0);
    if (n) seen.push(n); if (n === 'late') A.goRound();
  }
  return seen;
};
const st = Object.fromEntries(AIRFRAMES.map(a => [a.id, stance(buildAircraft(a.id).anchors.gear)]));
check('every aircraft has wheels to land on', Object.values(st).every(Boolean));
const stalls = AIRFRAMES.map(a => 90 * (a.fly?.stall ?? 1));
for (const a of AIRFRAMES) for (const level of ['easy', 'normal', 'hard']) {
  const stall = 90 * (a.fly?.stall ?? 1), A = new Approach({ way: W, stance: st[a.id], level, stall, heightAt: H, side: 1 }), seen = fly(A, 1 / 60);
  check(`${a.id} ${level}: down, by the signs`, A.phase === 'done' && A.gos === 0, `${A.phase} ${A.why} ${seen}`);
  check(`${a.id} ${level}: worth having`, A.marks?.total >= 100, JSON.stringify(A.marks));
  check(`${a.id} ${level}: takes a minute or so`, A.t > 45 && A.t < 90, A.t.toFixed(0));
  check(`${a.id} ${level}: stops on the runway`, A.u < 470 && Math.abs(A.v) < 20, `${A.u.toFixed(0)} ${A.v.toFixed(0)}`);
  check(`${a.id} ${level}: three rings`, seen.filter(n => n === 'ring').length === 3, String(seen));
  if (a === AIRFRAMES[0] && A.marks) console.log(level, `${A.t.toFixed(0)} s, touched at ${A.touchU.toFixed(0)} m, sink ${A.marks.sink.toFixed(1)}, off line ${A.marks.side.toFixed(1)}, speed ${A.marks.off.toFixed(0)}: ${A.marks.name} ${A.marks.total}`);
}
// nobody at the stick
for (const level of ['easy', 'normal', 'hard']) for (const side of [1, -1]) {
  const A = new Approach({ way: W, stance: st[AIRFRAMES[0].id], level, stall: 90, heightAt: H, side }), seen = [];
  for (let i = 0; i < 60 * 100 && A.phase !== 'done' && A.phase !== 'crash'; i++) { const n = A.step(1 / 60); if (n) seen.push(n); if (n === 'late' || n === 'bounce') break; }
  if (level === 'easy') check('Easy: it comes down by itself', A.phase === 'done' && A.marks.total >= 110, `${A.phase} ${seen} ${JSON.stringify(A.marks)}`);
  else check(`${level}: it does not`, A.phase !== 'done', A.phase);
  console.log(`hands off, ${level}: ${A.phase} ${A.marks?.total ?? ''} ${seen.at(-1)}`);
}
// the same at 30 and 120 frames a second
{ const r = [30, 60, 120].map(f => { const A = new Approach({ way: W, stance: st[AIRFRAMES[0].id], level: 'normal', stall: 90, heightAt: H }); fly(A, 1 / f); return A; });
  check('the frame rate does not matter much', Math.abs(r[0].marks.total - r[2].marks.total) < 25 && Math.abs(r[0].touchU - r[2].touchU) < 90, r.map(A => `${A.marks.total} at ${A.touchU.toFixed(0)}`).join(', ')); }
// the wheels are never under the runway, the turn is never a jump
{ const A = new Approach({ way: W, stance: st[AIRFRAMES[0].id], level: 'normal', stall: 90, heightAt: H }), f = new Flight(), was = new THREE.Vector3(); let low = 0, jump = 0, spin = 0, pq = null;
  let sy = 0;
  for (let i = 0; i < 6000 && A.phase !== 'done'; i++) { const to = clamp(-A.v / 380, -0.25, 0.25), want = A.h < 13 ? flare(A.h) : -LAND.slope - clamp(A.off, -3, 4) * DEG; sy += (clamp((want - A.gam) * 16, -1, 1) - sy) * 0.1;
    A.step(1 / 60, clamp((to - A.psi) * 5 - A.bank, -1, 1), sy, 0, A.spd > A.ref + 5 ? 0.6 : 0); A.pose(f);
    if (i) { jump = Math.max(jump, Math.abs(f.pos.distanceTo(was) - A.spd / 60)); spin = Math.max(spin, f.quat.angleTo(pq)); } was.copy(f.pos); pq = f.quat.clone(); low = Math.min(low, A.h); }
  check('never under the runway', low >= 0, low); check('no jumps', jump < 0.6, jump.toFixed(2)); check('no snaps in how it stands', spin < 2.2 * DEG, (spin / DEG).toFixed(2));
  check('all its wheels are on the ground at the end', Math.abs(A.pitch - A.stance.sit) < 0.01 && Math.abs(f.bank) < 0.01); }
// put down badly
const drop = (o, level = 'normal') => { const A = new Approach({ way: W, stance: st[AIRFRAMES[0].id], level, stall: 90, heightAt: H }); Object.assign(A, { u: W.aim, v: 0, h: 2, psi: 0, bank: 0, spd: A.ref }, o); let n = ''; for (let i = 0; i < 400 && !['bounce', 'touch', 'crash', 'late'].includes(n); i++) n = A.step(1 / 60, 0, 0); return { A, n }; };
check('a hard one bounces', drop({ gam: -6 * DEG }).n === 'bounce'); check('a very hard one is a wreck', drop({ gam: -11 * DEG, spd: 130, h: 8 }).n === 'crash');
check('Easy forgives more', drop({ gam: -6 * DEG }, 'easy').n === 'touch');
check('in the sea', (d => d.n === 'crash' && d.A.why === 'sea')(drop({ u: W.aim - 1500, h: -20 }))); check('on the grass it does not stay down', drop({ v: 60 }).n === 'bounce');
check('on a wing tip', drop({ bank: 60 * DEG, h: 0.2, gam: -5 * DEG }).n === 'crash'); check('too far along', drop({ u: 140, h: 40, gam: 0 }).n === 'late');
{ const E = EASE.normal, best = marksFor({ off: 2, side: 1, sink: 1.2, E }); check('a perfect one is 150, and called clean', best.total === 150 && best.name === 'Clean landing'); check('second tries cost', marksFor({ off: 2, side: 1, sink: 1.2, E, gos: 1, bounces: 1 }).total === 120); check('any landing is worth something', marksFor({ off: 40, side: 21, sink: 7, E, gos: 9 }).total === 20); }

// ---- the game's side, with a stand-in for the rest: offered, taken, landed, paid, put back
const flight = new Flight({ pos: [30000, 2000, 30000] }), model = buildAircraft(AIRFRAMES[0].id); let paid = 0, ended = 0;
const V = () => new THREE.Vector3(), spawned = [];
const combat = { player: { dead: false, invuln: 0 }, missiles: [], level: { id: 'normal' }, now: 0, alive: 0, waveTimer: 6, enabled: true, reset() { this.wiped = (this.wiped ?? 0) + 1; }, _spawn(...a) { spawned.push(a[0]); }, groundBlast(p, k, sea) { this.blast = { p: p.clone(), sea }; } };
Object.assign(game, { flight, combat, started: true, paused: false, mode: 'free', scenery: { base, heightAt: H }, toast() {}, progress: { earn: n => { paid += n; } }, end() { ended++; this.started = false; emit('end'); } });
const controls = { on: { missile() { controls.fired = (controls.fired ?? 0) + 1; } }, pad: true };
const rig = { mode: 'cockpit', started: true }, seenFrom = new Set();
const L = makeLanding({ game, flight, camera: new THREE.PerspectiveCamera(), jet: { model, scene: new THREE.Scene(), inputs: { gearNow(g) { this.g = g; } } }, combat, world: {}, sound: {}, controls, rig });
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false }, run = (secs, hands = still, frames = 60) => { for (let i = 0; i < secs * frames && L.on; i++) L.step(1 / frames, typeof hands === 'function' ? hands(L.run) : hands); };
const pilot = A => ({ ...still, x: clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1), y: clamp(((A.h < 13 ? flare(A.h) : -LAND.slope - clamp(A.off, -3, 4) * DEG) - A.gam) * 12, -1, 1), brake: A.spd > A.ref + 5 ? 0.6 : 0 });
const before = { pos: flight.pos.clone(), speed: flight.speed, heading: flight.heading };
emit('clear'); check('offered when a wave is done', L.offered?.why === 'free' && combat.waveTimer >= 8);
emit('wave'); check('and gone when the next one comes', !L.offered);
emit('clear'); emit('tick', 0.1, still); for (let i = 0; i < 30; i++) emit('tick', 1 / 60, { ...still, targetHold: true });
check('Triangle held takes it', L.on && !L.offered); controls.on.missile(); check('the missile button does nothing', !controls.fired);
check('wheels down, 4 km out', flight.gear === 1 && Math.abs(Math.hypot(flight.pos.x - W.x, flight.pos.z - W.z) - 4350) < 60, Math.hypot(flight.pos.x - W.x, flight.pos.z - W.z).toFixed(0));
const cam = new THREE.PerspectiveCamera(); const inSight = [9, 0], half = model.size.length / 2, across = asp => { for (const z of [-half, half]) { const p = new THREE.Vector3(0, 0, z).applyQuaternion(flight.quat).add(flight.pos).project(cam); inSight[1] = Math.max(inSight[1], Math.abs(p.x)); } };
run(100, A => { for (const asp of [2.16, 0.46]) { cam.aspect = asp; cam.updateProjectionMatrix(); L.look(cam, asp); cam.updateMatrixWorld(); if (A.phase === 'roll' && A.since > 0.1) across(asp); } seenFrom.add(A.phase + ' ' + rig.mode); return pilot(A); });
check('nose and tail are both in the picture on the runway, whichever way the phone is held', inSight[1] > 0.3 && inSight[1] < 1, inSight[1].toFixed(2));
check('his own view on the way in, from outside on the runway, and his own again', ['air cockpit', 'roll chase'].every(k => seenFrom.has(k)) && !seenFrom.has('roll cockpit') && rig.mode === 'cockpit', [...seenFrom].join(', ')); check('landed and paid', !L.on && L.result?.landed && paid === L.result.pay && paid >= 100, JSON.stringify(L.result)); check('smoke off the wheels', spawned.length > 10 && spawned.every(k => k === 'puff'));
check('the flight is over, and put back first', ended === 1 && flight.pos.equals(before.pos) && flight.gear === 0 && flight.speed === before.speed); check('the fight was not wiped', !combat.wiped);
// a mission: told however it comes out
game.started = true; game.mode = 'mission'; let told = [];
const ask = () => L.offer({ why: 'mission', onDone: r => told.push(r.why) });
check('a mission can ask', ask() && told.length === 0); for (let i = 0; i < 11 * 30; i++) emit('tick', 1 / 30, still); check('no answer is an answer', told.join() === 'no' && !L.offered);
ask(); L.begin(); check('what is left of the fight is cleared', combat.wiped === 1); run(100, pilot); check('landed: told once, and the game is not ended for it', told.join() === 'no,landed' && ended === 1, told.join());
ask(); L.begin(); run(100, A => ({ ...still, y: -1 })); check('wrecked: told, no pay, not dead after', told.at(-1) === 'crash' && !combat.player.dead && combat.blast?.sea === true && L.result === null, told.join());
ask(); L.begin(); run(20, pilot); const was = L.run.u; L.round(); check('round again', L.run.gos === 1 && L.run.u < was && L.on); L.leave(); check('left', told.at(-1) === 'left' && !L.on);
ask(); L.begin(); run(5, pilot); emit('end'); check('ended from the pause menu', !L.on && flight.gear === 0 && flight.pos.equals(before.pos) && told.length === 4, told.join());
game.started = false; check('nothing on the title', L.offer({}) === false);
game.started = true; game.scenery = { base: null }; check('nothing without an airfield', L.offer({ onDone: () => told.push('x') }) === false && told.length === 4);
console.log(`${passes} PASS, ${fails} FAIL`);
process.exit(fails ? 1 : 0);
