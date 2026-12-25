// The ship in plain Node (src/deck.js): every aircraft flown aboard by a rough pilot at every level, left alone on Easy, too high,
// too low, off the line, a bolter and round again; the wire's stop; the catapult's path at any frame rate; the game's side of both.
//   node tools/decktest.node.mjs
import * as THREE from 'three';
globalThis.document ??= { addEventListener() {}, hidden: false, getElementById: () => null, body: null };
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [] }, configurable: true, writable: true });
const { Flight } = await import('../src/flight.js');
const { game, emit, on } = await import('../src/game.js');
const { AIRFRAMES } = await import('../src/airframes.js');
const { buildAircraft } = await import('../src/aircraft/index.js');
const { stance, Takeoff, keep } = await import('../src/takeoff.js');
const { buildIslands, heightAt } = await import('../src/island-shape.js');
const { SHIP, SHIP_EASE, CAT, MORROW, DeckApproach, Wire, deckWay, launch, trapLook, berth, wireMarks } = await import('../src/deck.js');
const { makeLanding } = await import('../src/landing.js');

let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };
const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const shape = await import('../src/carrier-shape.js').catch(() => null);
if (shape?.DECK) check('the deck is the ship\'s own', ['y', 'length', 'wires', 'run', 'cat'].every(k => JSON.stringify(shape.DECK[k], (_, v) => (typeof v === 'number' ? Math.round(v * 10) : v)) === JSON.stringify(MORROW[k], (_, v) => (typeof v === 'number' ? Math.round(v * 10) : v))), JSON.stringify(shape.DECK).slice(0, 300)); else console.log('(no src/carrier-shape.js yet: her measures are not compared)');
const ship = { on: true, pos: new THREE.Vector3(5000, 0, -3000), heading: 0.7, speed: 10 };
const W = deckWay(ship);
{ // the run in the world: from the stern to the angle's end, 9 degrees to port of the way she goes
  const h = ship.heading, f = [-Math.sin(h), -Math.cos(h)], r = [-f[1], f[0]], at = (x, z) => [ship.pos.x + r[0] * x - f[0] * z, ship.pos.z + r[1] * x - f[1] * z];
  const a = at(MORROW.run.x0, MORROW.run.z0), b = at(MORROW.run.x1, MORROW.run.z1);
  check('the run starts and ends where hers does', Math.hypot(W.x - W.dx * W.half - a[0], W.z - W.dz * W.half - a[1]) < 0.01 && Math.hypot(W.x + W.dx * W.half - b[0], W.z + W.dz * W.half - b[1]) < 0.01);
  check('nine degrees to port', Math.abs(W.heading - ship.heading - 9 * DEG) < 0.002, (W.heading - ship.heading) / DEG);
  check('no ship, no way', deckWay(null) === null && deckWay({ on: false }) === null);
}
const fly = (A, dt, o = {}) => {
  const seen = []; let sx = 0, sy = 0; const skill = o.skill ?? 1;
  while (A.phase !== 'done' && A.phase !== 'crash' && A.t < (o.most ?? 200)) {
    const to = clamp(-A.v / (o.line ?? 300) - (A.wind ? A.wind / A.spd : 0), -0.25, 0.25), x = clamp((to - A.psi) * 5 - A.bank * 0.9, -1, 1);
    const want = -SHIP.slope - clamp(A.off * 1.2, -3, 4) * DEG, y = clamp((want - A.gam) * 16, -1, 1);
    sx += (x * skill - sx) * Math.min(1, dt * (o.quick ?? 5)); sy += (y * skill - sy) * Math.min(1, dt * (o.quick ?? 5));
    const n = A.step(dt, sx, sy, A.spd < A.ref - 6 ? 0.3 : 0, A.spd > A.ref + 5 ? 0.6 : 0);
    o.each?.(A, n);
    if (n) seen.push(n); if (n === 'late') { if (o.once) break; A.goRound(); }
  }
  return seen;
};
const models = Object.fromEntries(AIRFRAMES.map(a => [a.id, buildAircraft(a.id)]));
const st = Object.fromEntries(AIRFRAMES.map(a => [a.id, stance(models[a.id].anchors.gear)])), wires = {};
for (const level of ['easy', 'normal', 'hard']) { wires[level] = [0, 0, 0, 0, 0]; for (const a of AIRFRAMES) for (const side of [1, -1]) {
  const stall = 90 * (a.fly?.stall ?? 1), A = new DeckApproach({ way: W, stance: st[a.id], level, stall, side }), seen = fly(A, 1 / 60);
  check(`${a.id} ${level}: aboard, by the signs`, A.phase === 'done' && A.gos <= 1, `${A.phase} ${A.why} ${A.gos} ${seen}`);
  check(`${a.id} ${level}: worth having`, A.marks?.total >= 85, JSON.stringify(A.marks));
  check(`${a.id} ${level}: a minute at the most`, A.t > 30 && A.t < (A.gos ? 100 : 75), A.t.toFixed(0));
  check(`${a.id} ${level}: stops on the deck`, A.along < 2 * W.half - 8 && Math.abs(A.v) < 12, `${A.along.toFixed(0)} ${A.v.toFixed(0)}`);
  wires[level][A.gos ? 4 : A.wire]++;
  if (a === AIRFRAMES[0] && side === 1 && A.marks) console.log(level, `${A.t.toFixed(0)} s, wire ${A.wire + 1}, sink ${A.marks.sink.toFixed(1)}, off line ${A.marks.side.toFixed(1)}, speed ${A.marks.off.toFixed(0)}: ${A.marks.name} ${A.marks.total}`);
} }
console.log('wires 1 2 3 4, and those who went round:', JSON.stringify(wires));
// a person: sees the signs a third of a second late, only does something when a sign is off its mark, pushes the stick about half way, and never holds it quite still
const person = (level, seed) => {
  let r = seed * 7919 % 233280; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280 - 0.5;
  const A = new DeckApproach({ way: W, stance: st[AIRFRAMES[0].id], level, stall: 90, side: seed % 2 ? 1 : -1 }), late = []; let sx = 0, sy = 0, b = 0, p = 0, wx = 0, wy = 0;
  while (A.phase !== 'done' && A.phase !== 'crash' && A.t < 220) {
    late.push([A.off, A.v, A.psi, A.gam, A.spd - A.ref, A.dist]); const [off, v, psi, gam, fast, d] = late[Math.max(0, late.length - 11)];
    const goal = clamp(-v / 260, -0.16, 0.16) - psi, up = -SHIP.slope - clamp(off, -2, 3) * DEG - gam;
    const x = Math.abs(goal) < (d < 500 ? 0.012 : 0.02) ? 0 : clamp(Math.sign(goal) * (0.25 + 2.4 * Math.abs(goal)), -0.7, 0.7) + rnd() * 0.2, y = Math.abs(off) < 0.5 && Math.abs(up) < 0.8 * DEG ? 0 : clamp(up * 9, -0.6, 0.6) + rnd() * 0.2;
    wx += rnd() * 0.16 - wx * 0.04; wy += rnd() * 0.16 - wy * 0.04;      // (and a thumb that wanders)
    sx += (x - sx) * 0.25; sy += (y - sy) * 0.25; b = fast > 7 ? 0.7 : 0; p = fast < -7 ? 0.4 : 0;
    if (A.step(1 / 30, clamp(sx + wx, -1, 1), clamp(sy + wy, -1, 1), p, b) === 'late') { A.goRound(); late.length = 0; }
  }
  return A;
};
for (const level of ['easy', 'normal', 'hard']) {
  const all = Array.from({ length: 60 }, (_, i) => person(level, i + 1)), first = all.filter(A => A.phase === 'done' && !A.gos), lost = all.filter(A => A.phase === 'crash'), mean = all.reduce((a, A) => a + (A.marks?.total ?? 0), 0) / all.length;
  console.log(`people, ${level}: aboard the first time ${first.length} of 60, wrecked ${lost.length} (${[...new Set(lost.map(A => A.why))]}), wires ${[0, 1, 2, 3].map(w => first.filter(A => A.wire === w).length).join(' ')}, marks ${mean.toFixed(0)}`);
  check(`${level}: people mostly get aboard`, first.length >= { easy: 58, normal: 44, hard: 28 }[level] && lost.length <= { easy: 0, normal: 1, hard: 6 }[level]);
}
for (const side of [1, -1]) { const A = new DeckApproach({ way: W, stance: st[AIRFRAMES[0].id], level: 'easy', stall: 90, side }); while (A.t < 90 && A.phase !== 'done' && A.phase !== 'crash') A.step(1 / 60); check('Easy: aboard by itself', A.phase === 'done' && A.gos === 0 && A.marks.total >= 110, `${A.phase} ${JSON.stringify(A.marks)}`); }
// missed: too high goes over and round again by itself, off the line too; far too low is the end of it, a little too low is not
const put = (o, level = 'normal') => { const A = new DeckApproach({ way: W, stance: st[AIRFRAMES[0].id], level, stall: 90 }), seen = []; Object.assign(A, { u: W.aim - 300, v: 0, h: 300 * Math.tan(SHIP.slope), psi: 0, bank: 0, spd: A.ref, gam: -SHIP.slope }, o); let low = 0, end = -1; for (let i = 0; i < 900 && !['late', 'crash', 'done'].includes(seen.at(-1)); i++) { const n = A.step(1 / 60); if (n) seen.push(n); if (A.phase === 'bolt') { if (end < 0 && A.along > 2 * W.half) end = A.spd; low = Math.min(low, A.h); } } return { A, seen: seen.filter(n => n !== 'ring').join(), low, end }; };
{ const r = put({ h: 60, gam: -2 * DEG }); check('over the top: round again by itself', r.seen === 'bolter,late' && r.A.said === 'over', r.seen); }
{ const r = put({ u: W.wires[3] + W.hook - W.half + 2 - 30, h: 2.4 }, 'hard'); check('past the last wire: a bolter, off the angle and up', r.seen === 'bolter,late' && r.A.said === 'long' && r.low > -8 && r.A.h > 10 && r.end > r.A.ref, `${r.seen} ${r.A.said} ${r.low.toFixed(1)} ${r.A.h.toFixed(1)}`); }
{ const r = put({ v: 20, u: W.aim - 40, h: 3 }); check('off the line: a bolter', r.seen.startsWith('bolter') && r.A.said === 'wide', r.seen); }
{ const r = put({ h: 4, gam: -4 * DEG }); check('far too low: the stern', r.seen === 'crash' && r.A.why === 'ramp', r.seen + r.A.why); }
{ const r = put({ u: -W.half - W.lip - 6, h: -1, gam: -1 * DEG }); check('a little too low: the first wire', r.seen.startsWith('touch') && r.A.wire === 0, r.seen); }
{ const r = put({ u: W.aim - 900, h: 5, gam: -5 * DEG }, 'hard'); check('the sea', r.A.why === 'sea', r.A.why); }
check('a very hard one', put({ u: W.aim - 20, h: 6, spd: 110, gam: -11 * DEG }).A.why === 'hard'); check('a wing down', put({ u: W.aim - 4, h: 0.1, bank: 60 * DEG }).A.why === 'hard');
check('marks', wireMarks({ off: 2, side: 1, wire: 2, E: SHIP_EASE.normal, sink: 4.5 }).total === 150 && wireMarks({ off: 2, side: 1, wire: 0, E: SHIP_EASE.normal, sink: 4.5 }).total === 125 && wireMarks({ off: 30, side: 12, wire: 0, E: SHIP_EASE.normal, sink: 12, gos: 4 }).total === 20);
// the wire's stop, and how it is drawn: no jumps, on its wheels, the same at any frame rate
{ const r = [30, 60, 120].map(f => { const A = new DeckApproach({ way: W, stance: st[AIRFRAMES[0].id], level: 'easy', stall: 90 }), J = new Flight(), was = new THREE.Vector3(); let caught = 0, stop = 0, jump = 0, G = 0, k = 0, hook = 1; fly(A, 1 / f, { each: (A, n) => { A.pose(J); if (n === 'wire') caught = A.along; if (n === 'stopped') stop = A.since - A.caught; if (k++ && A.phase !== 'air') { jump = Math.max(jump, was.distanceTo(J.pos) * f - A.spd); G = Math.min(G, A.acc / 9.81); } was.copy(J.pos); hook = J.hook; } }); return { d: A.along - caught, stop, jump, G, wire: A.wire, hook, pitch: A.pitch - A.stance.sit }; });
  console.log('the stop:', r.map(x => `${x.d.toFixed(0)} m in ${x.stop.toFixed(1)} s, ${x.G.toFixed(1)} g`).join('; '));
  check('stopped in about a hundred metres', r.every(x => x.d > 75 && x.d < 105 && x.stop > 2 && x.stop < 4)); check('and no jumps', r.every(x => x.jump < 4 && x.G > -3.5), JSON.stringify(r)); check('the hook let go, all wheels down', r.every(x => x.hook === 0 && Math.abs(x.pitch) < 0.002)); }
// the pictures: the aircraft is whole in both, held either way, and the camera is over the deck and not in her island
{ let worst = 0, most = 1, ok = true; for (const a of AIRFRAMES) for (const asp of [2.16, 0.46]) { const cam = new THREE.PerspectiveCamera(50, asp, 0.5, 9000), m = models[a.id], half = m.size.length / 2, J = new Flight(), A = new DeckApproach({ way: W, stance: st[a.id], level: 'easy', stall: 90 * (a.fly?.stall ?? 1) }); let k = 0; const p = new THREE.Vector3();
  fly(A, 1 / 30, { each: A => { if (A.phase !== 'roll' && A.phase !== 'done' || k++ % 6) return; A.pose(J); cam.aspect = asp; const shot = trapLook(A, J, cam, asp, m.size, clamp(1 / Math.min(1, asp / 1.5), 1, 1.9)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (shot === 2 && A.stopped) { let e = 0; for (const z of [-half, half]) { p.set(0, 0, z).applyQuaternion(J.quat).add(J.pos).project(cam); e = Math.max(e, Math.abs(p.x), Math.abs(p.y)); if (p.z > 1) ok = false; } worst = Math.max(worst, e); most = Math.min(most, e); } if (cam.position.y < W.y + 1) ok = false; } }); }
  check('nose and tail both in the picture as he stops', ok && worst < 1 && most > 0.03, `${most.toFixed(2)} to ${worst.toFixed(2)}`); }

// nothing stands where the camera does: her own works, and the aircraft parked on her
if (shape?.solid) { const p = new THREE.Vector3(), cam = new THREE.PerspectiveCamera(), h = ship.heading, bad = [], clear = what => { const dx = cam.position.x - ship.pos.x, dz = cam.position.z - ship.pos.z, x = dx * Math.cos(h) - dz * Math.sin(h), z = dx * Math.sin(h) + dz * Math.cos(h); if (shape.solid(x, cam.position.y, z, 0.6)) bad.push(`${what}: solid`); for (const q of shape.PARKED) if (Math.hypot(q[0] - x, q[1] - z) < 11) bad.push(`${what}: ${Math.hypot(q[0] - x, q[1] - z).toFixed(0)} m from one parked`); };
  for (let wire = 0; wire < 4; wire++) for (const asp of [2.16, 0.46]) { const A = new DeckApproach({ way: W, stance: st[AIRFRAMES[0].id], level: 'easy', stall: 90 }), J = new Flight(); Object.assign(A, { u: W.wires[wire] + W.hook - W.half - 6, v: 3, h: 0.1, gam: -SHIP.slope, spd: A.ref }); while (A.phase !== 'done') { A.step(1 / 30); A.pose(J); if (A.phase === 'roll') { trapLook(A, J, cam, asp, models[AIRFRAMES[0].id].size, asp < 1 ? 1.9 : 1); clear(`wire ${wire + 1} at ${A.since.toFixed(1)}`); } } }
  const P = launch({ ship, wheels: models[AIRFRAMES[0].id].anchors.gear, size: models[AIRFRAMES[0].id].size }), q = {}; for (P.take = 1; P.take < 3; P.take++) for (let t = 0; t < P.end; t += 0.1) { P.at(t, q); if (q.shot !== 2) { P.look(cam, q, 2.16); clear(`catapult ${t.toFixed(1)}`); } }
  check('nothing stands where the camera does', !bad.length, [...new Set(bad)].slice(0, 6).join('; ')); }

// ---- the catapult: for every aircraft, on the deck until the bow, a small sink, then up; the same film at any frame rate
for (const a of AIRFRAMES) { const P = launch({ ship, wheels: models[a.id].anchors.gear, stall: 90 * (a.fly?.stall ?? 1), size: models[a.id].size }), p = {}; let low = 0, last = null, jump = 0, wheel = 1e9;
  for (let t = 0; t <= P.end + 0.01; t += 1 / 60) { P.at(t, p); low = Math.min(low, p.up); if (last) jump = Math.max(jump, Math.abs(Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) * 60 - p.speed)); if (p.phase !== 'climb') wheel = Math.min(wheel, Math.abs(p.y - P.ground - P.clear(p.pitch))); last = { ...p }; }
  check(`${a.id}: a small sink off the bow and away`, low < -0.5 && low > -5 && p.up > 8, `${low.toFixed(1)} ${p.up.toFixed(1)}`); check(`${a.id}: no jumps`, jump < 3, jump.toFixed(1)); check(`${a.id}: on its wheels until then`, wheel < 1e-6); check(`${a.id}: fast enough`, P.vEnd > 100 && P.at(P.over, {}).speed > 85);
  if (a === AIRFRAMES[0]) console.log(`catapult: ${CAT.stroke} s, ${P.at(P.over, {}).speed.toFixed(0)} m/s at the end, sinks ${(-low).toFixed(1)} m, ${P.end.toFixed(1)} s in all`); }
{ const P = launch({ ship, wheels: models[AIRFRAMES[0].id].anchors.gear, size: models[AIRFRAMES[0].id].size }), p = P.at(0, {}), h = ship.heading, dx = p.x - ship.pos.x, dz = p.z - ship.pos.z, x = dx * Math.cos(h) - dz * Math.sin(h), z = dx * Math.sin(h) + dz * Math.cos(h);
  check('stands where the catapult is', Math.abs(x - MORROW.cat.x) < 0.01 && Math.abs(z - MORROW.cat.z) < 0.01, `${x} ${z}`); check('no wheels or no ship, no catapult', launch({ ship, wheels: [] }) === null && launch({ ship: null, wheels: models[AIRFRAMES[0].id].anchors.gear }) === null);
  const cam = new THREE.PerspectiveCamera(50, 2, 0.5, 9000), q = new THREE.Vector3(); let out = 0; const w = [9, 0, 9, 0], cut = new Set(); for (const { id } of AIRFRAMES) { const L = models[id].size, P = launch({ ship, wheels: models[id].anchors.gear, size: L }); for (P.take = 1; P.take < 3; P.take++) for (const asp of [2.16, 0.46]) for (let t = 0; t < P.end; t += 0.1) { P.at(t, p); if (p.shot === 2) continue; cam.aspect = asp; P.look(cam, p, asp); cam.updateProjectionMatrix(); q.set(p.x, p.y, p.z).project(cam); if (Math.abs(q.x) > 0.7 || Math.abs(q.y) > 0.7 || q.z > 1) out++; let x0 = 9, x1 = -9; for (const [f, s] of [[0.5, 0], [-0.5, 0], [-0.25, 0.5], [-0.25, -0.5]]) { q.set(p.x + P.ux * f * L.length - P.uz * s * L.span, p.y, p.z + P.uz * f * L.length + P.ux * s * L.span).project(cam); if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1) { out++; cut.add(`${id} ${asp} ${p.shot} ${P.take}`); } x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); } const k = p.shot === 3 ? 2 : 0; w[k] = Math.min(w[k], (x1 - x0) / 2); w[k + 1] = Math.max(w[k + 1], (x1 - x0) / 2); } } if (cut.size) console.log('cut off:', [...cut].join(', ')); console.log('catapult, how much of the width he fills: on deck', w.slice(0, 2).map(v => v.toFixed(2)).join('-'), 'away', w.slice(2).map(v => v.toFixed(2)).join('-')); check('the aircraft is in the picture', out === 0, out); }

// ---- the game's side: free flight that begins on her, the catapult and on from her bow, the wave done, and aboard again
const islands = buildIslands(), H = (x, z) => heightAt(islands, x, z);
const flight = new Flight({ pos: [2000, 2200, 9000] }), model = models[AIRFRAMES[0].id], held = []; let paid = 0, ended = 0;
const boat = { on: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), heading: 0, speed: 0, place(o) { this.pos.set(o.x, 0, o.z); this.heading = o.heading; this.speed = o.speed; this.on = true; return this; }, remove() { this.on = false; }, hold(k) { if (held.at(-1) !== k) held.push(k); } };
const film = new Takeoff(), store = new Map([['carrier', '1']]);
const combat = { player: { dead: false, invuln: 0 }, missiles: [], level: { id: 'normal' }, now: 0, alive: 0, waveTimer: 6, enabled: true, reset() {}, _spawn() {}, groundBlast() {} };
Object.assign(game, { flight, combat, started: true, paused: false, mode: 'free', params: store, takeoff: film, carrier: boat, scenery: { base: null, heightAt: H }, toast() {}, progress: { earn: n => { paid += n; } }, end() { ended++; this.started = false; emit('end'); } });
const rig = { mode: 'cockpit', started: true }, said = [], L = makeLanding({ game, flight, camera: new THREE.PerspectiveCamera(), jet: { model, scene: new THREE.Scene(), inputs: { gearNow() {} } }, combat, world: {}, sound: { play: n => { said.push(n); return true; }, say: k => said.push(k) }, controls: { on: {} }, rig });
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false };
emit('begin', {});
check('she is out there, and the flight begins on her', boat.on && film.from === 'carrier' && Math.hypot(boat.pos.x - 2000, boat.pos.z - 9000) > 5000); check('over the sea, with room before and behind', [-3000, 0, 3000].every(d => H(boat.pos.x - Math.sin(boat.heading) * d, boat.pos.z - Math.cos(boat.heading) * d) < 0.6));
{ const views = []; film.onCut = () => views.push(film.view); check('the film is the catapult\'s', film.start({ flight, ship: boat, base: null, wheels: model.anchors.gear, size: model.size }) && film.plan.ship === boat);
  for (let i = 0; i < 700 && film.on; i++) film.step(1 / 60);
  check('from the deck, from the seat, from outside', views.join() === 'chase,chase,cockpit,chase', views.join()); check('heard', said.includes('deckClunk') && said.includes('catapult'));
  const d = Math.hypot(flight.pos.x - boat.pos.x, flight.pos.z - boat.pos.z); check('and the flight goes on from her bow', !film.on && d > 200 && d < 900 && flight.pos.y > 25 && flight.speed > 135 && flight.gear === 0 && flight.squat === 0 && flight.forward.y > 0.1, `${d.toFixed(0)} ${flight.pos.y.toFixed(0)} ${flight.speed}`); }
{ const kept = keep(flight); film.start({ flight, ship: boat, wheels: model.anchors.gear, size: model.size }); film.step(1 / 60); film.step(1 / 60); film.skip(); const d = Math.hypot(flight.pos.x - boat.pos.x, flight.pos.z - boat.pos.z); check('skipped: off the bow at once', !film.on && d > 150 && d < 700 && flight.speed > 135, d); film.offBow({ flight, ship: boat, wheels: model.anchors.gear }); check('and with no film at all', flight.pos.y > 25); }
const before = flight.pos.clone(); emit('clear'); check('the wave is done: her deck is offered, she is nearer', L.offered?.at === 'carrier'); L.begin(); check('hook down, wheels down', L.on && L.run.deck && flight.hook === 1 && flight.gear === 1);
const pilot = A => ({ ...still, x: clamp((clamp(-A.v / 300, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1), y: clamp((-SHIP.slope - clamp(A.off, -3, 4) * DEG - A.gam) * 12, -1, 1), brake: A.spd > A.ref + 5 ? 0.6 : 0 });
for (let i = 0; i < 6000 && L.on; i++) L.step(1 / 60, pilot(L.run));
check('aboard, paid, and the flight is over', !L.on && L.result?.landed && L.result.at === 'carrier' && paid === L.result.pay && ended === 1, JSON.stringify(L.result)); check('the wire ran out and was let go', held.includes(L.result?.marks?.wire - 1) && held.at(-1) === -1, held.join());
check('everything put back', flight.pos.equals(before) && flight.hook === 0 && flight.squat === 0 && rig.mode === 'cockpit'); check('heard: the wire and a welcome', said.includes('trap') && said.includes('trapHome') && said.includes('trapClear'));
game.started = true; game.mode = 'mission'; const told = []; check('a mission that asks for the airfield does not get the ship', L.offer({ why: 'mission', onDone: r => told.push(r.why) }) === false); check('and one that asks for her does', L.offer({ why: 'mission', at: 'carrier', onDone: r => told.push(r.why) }));
L.begin(); L.run.u = W.aim; L.run.h = 40; let gone = 0; for (let i = 0; i < 600 && !L.run.gos; i++) { L.step(1 / 60, still); gone = Math.max(gone, L.run.h); } check('over the top: round again, in his own view', L.on && L.run.gos === 1 && L.run.phase === 'air' && said.includes('trapMissed'));
L.leave(); check('left, and told', told.join() === 'left' && !L.on); boat.on = false; check('no ship, no offer', L.offer({ why: 'mission', at: 'carrier' }) === false);
console.log(`${passes} PASS, ${fails} FAIL`);
process.exit(fails ? 1 : 0);
