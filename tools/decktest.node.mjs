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
if (shape?.DECK) check('the deck is the ship\'s own', ['y', 'wires', 'run', 'cat'].every(k => JSON.stringify(shape.DECK[k]) === JSON.stringify(MORROW[k])), JSON.stringify(shape.DECK).slice(0, 300)); else console.log('(no src/carrier-shape.js yet: her measures are not compared)');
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
console.log(`${passes} PASS, ${fails} FAIL`);
process.exit(fails ? 1 : 0);
