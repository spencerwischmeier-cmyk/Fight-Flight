// The ship with everything real around her but the page: the fight (src/combat.js) and her own self (src/carrier.js), the catapult, a
// little flight, the trap, a mission's trap (the fight wiped, the ship not), and the replay of it with her in it and the wire out.
//   node tools/deckgametest.node.mjs
import * as THREE from 'three';
globalThis.document = { addEventListener() {}, hidden: false, getElementById: () => null, body: { classList: { add() {}, remove() {}, contains: () => false } } };
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [] }, configurable: true, writable: true });
const { Flight } = await import('../src/flight.js'), { Combat } = await import('../src/combat.js'), { game, emit } = await import('../src/game.js');
const { AIRFRAMES } = await import('../src/airframes.js'), { buildAircraft } = await import('../src/aircraft/index.js'), { Takeoff } = await import('../src/takeoff.js');
const { makeLanding } = await import('../src/landing.js'), { makeReplay } = await import('../src/replay.js'), { SHIP } = await import('../src/deck.js');
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, targetHold: false };
const flight = new Flight({ pos: [30000, 2200, 31000] }), model = buildAircraft(AIRFRAMES[0].id), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0, 1, 0) } }, width: 844, height: 390 };
const jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene(), model, inputs: { gearNow() {} } };
const combat = new Combat({ jet, world, flight }); combat.onEvent = (n, a, b, c) => emit(n, a, b, c); combat.setEnabled(false);
if (!game.carrier && !combat.carrier) { console.log('no ship yet (src/carrier.js): nothing to try'); process.exit(0); }
const film = new Takeoff(), camera = new THREE.PerspectiveCamera(50, 2.16, 0.3, 60000), sound = { event() {}, play: () => true, say() {} }; let now = 0, ended = 0;
Object.assign(game, { flight, combat, jet, started: true, paused: false, mode: 'free', params: new Map([['carrier', '1']]), takeoff: film, toast() {}, progress: { earn() {} }, end() { ended++; combat.reset(); this.started = false; emit('end'); } });
const R = game.replay = makeReplay({ game, flight, camera, jet, combat, world, sound }), L = game.landing = makeLanding({ game, flight, camera, jet, combat, world, sound, controls: { on: {} }, rig: { mode: 'chase' } });
const ship = game.carrier, fly = secs => { for (let i = 0; i < secs * 60; i++) { flight.update(dt, still); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift); combat.update(dt, still, now); now += dt; emit('tick', dt, still); } };
const pilot = A => ({ ...still, x: clamp((clamp(-A.v / 300, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1), y: clamp((-SHIP.slope - clamp(A.off, -3, 4) * DEG - A.gam) * 12, -1, 1), brake: A.spd > A.ref + 5 ? 0.6 : 0 });
combat.reset(); emit('begin', {});
check('she is there as the flight begins', ship.on && film.from === 'carrier');
check('the film starts', film.start({ flight, ship, wheels: model.anchors.gear, size: model.size })); for (let i = 0; i < 700 && film.on; i++) film.step(dt);
const d0 = flight.pos.distanceTo(ship.pos); fly(12);
check('off her bow and away, unhurt', d0 < 900 && flight.pos.distanceTo(ship.pos) > 1200 && !combat.player.dead && !combat.player.damage, `${d0.toFixed(0)} ${flight.pos.distanceTo(ship.pos).toFixed(0)} hurt ${combat.player.damage}`);
const was = ship.pos.clone(); let out = 0, deck = 0;
check('her deck is offered', L.offer({ why: 'free' }) && L.offered.at === 'carrier'); L.begin();
for (let i = 0; i < 6000 && L.on; i++) { L.step(dt, pilot(L.run)); if (ship.held >= 0) { out++; deck = ship.deckAt(flight.pos.x, flight.pos.z); } }
check('aboard, and the wire was out behind him', L.result?.landed && L.result.at === 'carrier' && out > 120 && deck === 19 && ship.held === -1, `${out} ${deck} ${L.result?.marks?.name}`); check('she lay still meanwhile', ship.pos.distanceTo(was) < 0.01); check('she goes when the flight does', ended === 1 && !ship.on);
// again, with her in it
check('the replay plays', R.play()); let there = 0, wire = 0, all = 0, near = 1e9, edge = 0, hook = 0; const p = new THREE.Vector3();
for (let i = 0; i < 9000 && R.on; i++) { if (!R.step(dt)) break; R.run(); emit('camera', camera); all++; if (ship.on) there++; if (ship.held >= 0) { wire++; near = Math.min(near, ship.hook.y - 19); } if (flight.hook) hook++; if (R.view === 'edge') { edge++; ship.toShip(camera.position, p); if (p.y < 19.5 || p.y > 60 || Math.abs(p.x) > 70 || Math.abs(p.z) > 170) edge = -1e6; } }
check('she is there all through it', there === all && all > 600, `${there} of ${all}`); check('the hook is down, the wire is out', wire > 100 && hook > 300 && near > 0 && near < 1, `${wire} ${hook}`); check('seen from her deck', edge > 300, edge); check('and gone after it', !ship.on && !R.on);
// a mission: the fight is wiped for the landing, she is not
game.started = true; game.mode = 'mission'; combat.reset(); emit('begin', {}); check('(a mission puts her there itself)', !ship.on); ship.place({ x: flight.pos.x + 4000, z: flight.pos.z, heading: 1, speed: 9 }); fly(2);
const told = []; check('a mission asks for her', L.offer({ why: 'mission', at: 'carrier', onDone: r => told.push(r) })); L.begin(); check('she outlives the wiping of the fight', L.on && ship.on); for (let i = 0; i < 6000 && L.on; i++) L.step(dt, pilot(L.run)); check('told of it', told.length === 1 && told[0].marks.wire >= 1);
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
