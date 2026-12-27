// Checks round four's enemy aircraft and arming in plain Node, no browser: each kind drawn from its own shape at
// true size, banking with the turn, the burner, smoke when hit, the fall and the break-up, a missile's drop from
// the rail, the player's aircraft (its own numbers, fitted once; its own rails and gun), a heavy that faces its
// goal, a ship that sails to a goal and stops, and sites that tip to the slope and point their guns.
// usage: node tools/weaponfoetest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, GUN, PLAYER_TARGET } from '../src/combat.js';
import { KINDS, HIT } from '../src/weapon-data.js';
import { ENEMY_KINDS, MISSILE_KINDS } from '../src/enemy-shapes.js';
import { PIVOT, siteTriangles } from '../src/sites.js';

const DEG = Math.PI / 180, dt = 1 / 60;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
// (the fight throws dice: loaded here, so a run can be repeated exactly)
let n = 11; Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

function fight(model) {
  const flight = new Flight({ pitch: 0 });
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene(), model };
  const combat = new Combat({ jet, world, flight });
  const news = [];
  combat.onEvent = (name, a, b, c) => news.push([name, a, b, c]);
  combat.setEnabled(false);
  let now = 0;
  const camera = new THREE.PerspectiveCamera(60, 2, 1, 60000);
  const step = (secs, each, input = still) => {
    for (let i = 0; i < Math.round(secs * 60); i++) {
      flight.update(dt, combat.player.dead ? still : input);
      if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
      combat.update(dt, input, now);
      now += dt;
      each?.();
    }
  };
  // lay a frame out for drawing, as main.js does, from a camera just behind the jet
  const draw = () => { camera.position.copy(flight.pos).addScaledVector(flight.forward, -20); camera.lookAt(flight.pos); camera.updateMatrixWorld(); combat.prepare(camera); };
  const at = (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);      // right, up, ahead of the player
  // an enemy at a place given as right, up, ahead of the player, flying `turn` degrees off the player's heading, holding its fire
  const place = (kind, x, y, z, turn = 0) => {
    const [e] = combat.spawn(1, { kind, hold: 999 });
    e.pos.copy(at(x, y, z));
    e.fwd.copy(flight.forward).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn * DEG); e.vel.copy(e.fwd).multiplyScalar(e.speed);
    e.cx = e.fwd.x; e.cz = e.fwd.z;
    return e;
  };
  const local = p => p.clone().sub(flight.pos).applyQuaternion(flight.quat.clone().invert());      // a place in the world, in the jet's own metres
  draw();
  const warmed = combat.jetMeshes.every(m => m.visible && m.count === 0) && combat.shards.mesh.visible && combat.trails.mesh.visible && combat.ribbons.mesh.visible && combat.outposts.meshes.every(m => m.visible);
  for (let i = 0; i < 6; i++) draw();          // (the title screen's frames: after them an empty mesh is left out)
  if (!fight.told) { fight.told = true; check('for the first frames every mesh is in the picture, empty, so its shader is built before the fight', warmed); }
  return { flight, combat, world, news, step, draw, at, place, local, count: name => news.filter(x => x[0] === name).length, get now() { return now; } };
}
const live = list => list.filter(x => x.alive).length;

// ---------------------------------------------------------------- shapes of their own, at true size
{
  const F = fight(), c = F.combat;
  check('each kind has a close and a far-off mesh of its own, and each missile a mesh', ENEMY_KINDS.every(k => c.foeMesh[k]?.close?.isInstancedMesh && c.foeMesh[k].far.isInstancedMesh && c.foeMesh[k].close.geometry !== c.foeMesh[k].far.geometry) && MISSILE_KINDS.every(k => c.mslMesh[k]?.isInstancedMesh));
  check('their paint is in the shapes: vertex colours and no picture, one material for the far-off shapes', c.foeMesh.ace.close.material.vertexColors === true && !c.foeMesh.ace.close.material.map && c.foeMesh.ace.far.material === c.foeMesh.drone.far.material && !!c.foeMesh.heavy.close.geometry.attributes.color);
  F.place('fighter', 10, 0, 200); F.place('heavy', 0, 50, 600); F.place('drone', 0, 0, 4000); F.place('ace', 0, 100, 5000);
  F.step(0.05); F.draw();
  const M = c.foeMesh;
  check('near jets come from the close shape, far ones from the far shape, each from its own kind', M.fighter.close.count === 1 && M.heavy.close.count === 1 && M.drone.far.count === 1 && M.ace.far.count === 1 && M.fighter.far.count === 0 && M.ace.close.count === 0 && c.drawn.near === 2 && c.drawn.far === 2, JSON.stringify(c.drawn));
  const m = new THREE.Matrix4(), s = new THREE.Vector3();
  M.heavy.close.getMatrixAt(0, m); s.setFromMatrixScale(m);
  check('drawn at true size: scale one, not e.size', Math.abs(s.x - 1) < 1e-5 && Math.abs(s.y - 1) < 1e-5 && Math.abs(s.z - 1) < 1e-5, s.toArray().map(v => v.toFixed(3)).join(' '));
  check('a mesh with nothing in it is not drawn', M.drone.close.visible === false && M.fighter.close.visible === true && c.shards.mesh.visible === false && c.trails.mesh.visible === false && c.ribbons.mesh.visible === false);
  check('the far-off change comes at 750 m for a fighter and further for a heavy', c.farAt === 750 && c.farAt * KINDS.heavy.size > 1500);
  const glows = c.sprites.count;
  F.world.shared.uSunDir.value.set(0.9, 0.1, 0.4).normalize(); F.draw();
  const lights = c.sprites.count - glows;
  check('with the sun low, each jet within 5 km shows its lights', lights >= 6 && lights <= 9, `${lights} lights on three jets`);
}

// ---------------------------------------------------------------- moving like aircraft
{
  // a fighter that has to come hard about leans hard and puts its nose inside the turn; one closing from far ahead barely leans
  const F = fight(), c = F.combat;
  const hard = F.place('fighter', 900, 0, 0, 180), easy = F.place('fighter', 0, 0, 7000, 180);
  let bankHard = 0, bankEasy = 0, aoa = 0, pull = 0;
  F.step(2.5, () => { bankHard = Math.max(bankHard, Math.abs(hard.bank)); bankEasy = Math.max(bankEasy, Math.abs(easy.bank)); aoa = Math.max(aoa, hard.aoa); pull = Math.max(pull, hard.pull); });
  check('a hard turn is a steep bank, a gentle correction a shallow one', bankHard > 1.1 && bankEasy < 0.6 && bankHard <= KINDS.fighter.bank + 1e-6, `${bankHard.toFixed(2)} rad against ${bankEasy.toFixed(2)}`);
  check('pulling, its nose leads the way it is going', aoa > 0.06 && aoa <= 0.17 + 1e-9 && pull > 0.25, `${(aoa / DEG).toFixed(1)} degrees, ${pull.toFixed(2)} rad/s`);
  // roll, then pull: coming hard about, the turn builds as the wings come round; and the turn costs speed
  {
    const R = fight(), e = R.place('fighter', 900, 0, 0, 180), was = new THREE.Vector3(), v0 = e.speed;
    const turned = secs => { was.copy(e.fwd); R.step(secs); return Math.acos(Math.min(1, was.dot(e.fwd))) / (e.turn * secs); };
    const first = turned(0.25), bank0 = Math.abs(e.bank);
    R.step(0.75);
    const then = turned(0.25);
    check('it rolls into the bank before it pulls', first < 0.8 && then > first + 0.12 && then <= 1.001 && Math.abs(e.bank) > bank0, `${Math.round(first * 100)}% of its turn in the first quarter second, ${Math.round(then * 100)}% a second in`);
    R.step(2.5);
    const bled = e.speed;
    check('a hard turn costs it speed', bled < v0 - 25 && bled > 110, `${v0.toFixed(0)} m/s down to ${bled.toFixed(0)}`);
    const quick = turned(0.25);
    let slowTurn = 0;
    for (let i = 0; i < 15; i++) { e.speed = 150; was.copy(e.fwd); R.step(1 / 60); slowTurn += Math.acos(Math.min(1, was.dot(e.fwd))); }
    check('a jet that has lost its speed turns worse', slowTurn / (e.turn * 0.25) < 0.62 && slowTurn / (e.turn * 0.25) < quick, `${Math.round(slowTurn / (e.turn * 0.25) * 100)}% of its turn at 150 m/s, ${Math.round(quick * 100)}% at ${bled.toFixed(0)}`);
    const H = fight(), hv = H.place('heavy', 0, 0, 3000);
    hv.holdCourse = true; hv.cx = -hv.fwd.z; hv.cz = hv.fwd.x;
    const hv0 = hv.speed; H.step(5);
    check('a bomber is left as it was: it loses no speed coming round', Math.abs(hv.speed - hv0) < 12, `${hv0.toFixed(0)} to ${hv.speed.toFixed(0)}`);
  }
  // a heavy made to come round never leans past its own limit
  const F2 = fight(), heavy = F2.place('heavy', 0, 0, 3000);
  heavy.holdCourse = true; heavy.cx = -heavy.fwd.z; heavy.cz = heavy.fwd.x;
  let bankHeavy = 0;
  F2.step(6, () => { bankHeavy = Math.max(bankHeavy, Math.abs(heavy.bank)); });
  check('a heavy leans too, but no further than a heavy can', bankHeavy > 0.3 && bankHeavy <= KINDS.heavy.bank + 1e-6, bankHeavy.toFixed(2));
  // the burner: lit to catch up from far off, out when there is speed to lose; never on a kind that has none
  const F3 = fight(), far = F3.place('fighter', 0, 0, 7000, 180), near = F3.place('fighter', 0, 0, 1000), slow = F3.place('heavy', 400, 0, 7000, 180), small = F3.place('drone', -400, 0, 7000, 180);
  near.nervesT = 1e9;          // (the gun fires by itself at this one, and tracer makes a pilot break, burner lit: not what is asked here)
  F3.step(1.2);
  check('the burner lights when it has speed to make up, and only on kinds that have one', far.burn > 0.8 && near.burn < 0.1 && slow.burn === 0 && small.burn === 0, `${far.burn.toFixed(2)} / ${near.burn.toFixed(2)}`);
  near.burn = 0; near.pull = 0; F3.draw(); const bare = F3.combat.sprites.count; near.burn = 1; F3.draw(); const lit = F3.combat.sprites.count - bare;
  check('a lit burner close by is a glow in the pipe and a flame behind it', lit >= 3 && lit <= 5, `${lit} glows more`);
  near.pull = 0.9; F3.draw(); check('and in a hard turn there is vapour over its wings', F3.combat.sprites.count === bare + lit + 8, `${F3.combat.sprites.count - bare - lit} glows more`); near.pull = 0;
}

// ---------------------------------------------------------------- hit, shot down, breaking up
{
  const F = fight(), c = F.combat, a = F.place('fighter', 40, 0, 600), b = F.place('heavy', -300, 60, 1500);
  F.step(0.1);
  c._hitEnemy(a, 35); F.step(0.1);
  const first = a.trail;
  check('a jet that is hit drags smoke and flashes', a.trailLv === 1 && first >= 0 && c.trails.items[first].open && a.hitT > F.now - 0.2);
  c._hitEnemy(a, 30); F.step(0.1);
  check('badly hit, the smoke turns thick and black', a.trailLv === 2 && a.trail >= 0 && c.trails.items[a.trail].open && c.trails.items[a.trail].shade < 0.3);
  const left = c.alive, booms = F.count('explode');
  c.ends.force = 'roll';          // (which of the six ends: tools/weaponendtest.node.mjs has the others)
  c._hitEnemy(a, 999);
  const fallFor = a.fall, y0 = a.pos.y, vy0 = a.vel.y;          // (it may have been climbing when it was hit: it falls away from the line it was on)
  check('shot down: out of the fight at once, but it does not vanish', !a.alive && fallFor > 1 && c.alive === left - 1 && F.count('kill') === 1 && c.player.kills === 1 && a.trailLv === 3 && F.count('explode') === booms + 1, `falls for ${fallFor.toFixed(1)} s`);
  const part = Math.min(2, fallFor * 0.7); F.step(part); F.draw();
  check('it falls away rolling, and is still drawn', a.pos.y < y0 + vy0 * part - 3 && a.fall > 0 && Math.abs(a.bank) > 0.5 && c.drawn.near + c.drawn.far === c.alive + (a.hulk ? 0 : 1), `${(y0 + vy0 * part - a.pos.y).toFixed(0)} m below the line it was flying, rolled ${a.bank.toFixed(1)} rad`);
  F.step(fallFor - part + 0.1);
  const pieces = live(c.bits), parts = c.ends.hulks.flatMap(h => h.pieces).filter(p => p.alive && p.loose).length;
  check('then it breaks up: a second blast and its pieces, from the pool', a.fall === 0 && parts >= 2 && pieces >= 2 && pieces <= KINDS.fighter.pieces + 8 && F.count('explode') === booms + 2 && a.trail === -1 && F.count('breakup') === 1, `${parts} big parts, ${pieces} scraps`);          // (+ 8: after a short fall scraps from the hits before it are still in the air)
  F.draw();
  check('the pieces are one instanced mesh, and the smoke is drawn while there is some', c.shards.mesh.isInstancedMesh && c.shards.mesh.count === pieces && c.shards.mesh.visible && c.trails.mesh.visible === true);
  // a place in the pool whose jet is still falling is left alone while another is free
  c._hitEnemy(b, 9999);
  const fresh = c.spawn(1, { kind: 'drone', hold: 999 })[0];
  check('a falling jet keeps its place while there is another free', b.fall > 0 && fresh !== b && fresh.alive);
  c.spawn(16, { hold: 999 });
  check('and gives it up when there is none', c.alive === 16 && b.alive && b.fall === 0);
  for (const e of c.enemies) if (e.alive && !e.ship) c.remove(e);
  F.step(42); F.draw();
  check('pieces fall and are gone; every trail is let go', live(c.bits) === 0 && c.ends.up === 0 && c.shards.mesh.count === 0 && c.trails.items.every(r => !r.open), `${live(c.bits)} pieces, ${c.trails.items.filter(r => r.open).length} trails open`);
  check('a heavy breaks into more pieces than a drone', KINDS.heavy.pieces > KINDS.fighter.pieces && KINDS.fighter.pieces > KINDS.drone.pieces);
  F.draw();          // (a trail that has faded right out goes back to the pool as it is laid out; the frame after, nothing is left)
  check('with no smoke left in the air the smoke meshes are not drawn', c.trails.mesh.visible === false, `${c.trails.items.filter(r => r.used).length} still in use`);
  c._hurt(100);
  check('the player\'s own jet throws its pieces too when it is shot down', c.player.dead && live(c.bits) === 5 && c.bits.filter(b => b.alive).every(b => b.pos.distanceTo(F.flight.pos) < 12));
}

// ---------------------------------------------------------------- a missile drops, then lights
{
  const F = fight(), c = F.combat, f = F.flight;
  F.step(0.1);
  c.fireMissile();
  const m = c.missiles.find(x => x.alive), y0 = F.local(m.pos).y, z0 = F.local(m.pos).z;
  check('a missile leaves its rail unlit: no motor, no smoke, at the jet\'s own speed', m && !m.lit && m.ribbon === -1 && m.drop > 0.1 && Math.abs(m.speed - c.player.speed) < 1 && F.count('launch') === 1);
  F.step(0.2);
  const p = F.local(m.pos);
  check('it falls clear below the wing, keeping pace', !m.lit && p.y < y0 - 0.8 && Math.abs(p.z - z0) < 2, `${(y0 - p.y).toFixed(1)} m down, ${(p.z - z0).toFixed(1)} m along`);
  F.step(0.1);
  check('then the motor lights: smoke, and it pulls away', m.lit && m.ribbon >= 0 && m.speed > c.player.speed + 50 && F.count('light') === 1);
  const s = c._launch(F.at(0, -100, 3000), new THREE.Vector3(0, 1, 0), 140, PLAYER_TARGET, false);
  check('a missile off a launcher burns as it leaves', s.lit && s.ribbon >= 0 && s.drop === 0);
  c.setSpecial('sunlance'); c.setWeapon('special'); c.sp.ready = 0; c.fireMissile(); F.step(0.05);
  const long = c.missiles.find(x => x.alive && x.shape === 'long');
  c.setSpecial('cinder'); c.sp.ready = 0; c.fireMissile(); F.step(0.2);
  const rockets = c.missiles.filter(x => x.alive && x.shape === 'rocket');
  F.draw();
  check('each weapon is drawn from its own missile shape', !!long && rockets.length >= 2 && rockets.every(r => r.lit) && m.shape === 'short' && c.mslMesh.long.count === 1 && c.mslMesh.rocket.count === rockets.length && c.mslMesh.short.count >= 1, `${c.mslMesh.short.count} short, ${c.mslMesh.long.count} long, ${c.mslMesh.rocket.count} rockets`);
}

// ---------------------------------------------------------------- the aircraft the player flies
{
  const F = fight(), c = F.combat, P = c.player;
  const frame = { id: 'big', armour: 1.25, missiles: 40, special: 0.75, gun: 1.5, engines: 2 };
  let up = c.setUpgrades({ armour: 2, missiles: 1 }, frame);
  const fitted = () => Math.abs(c.up.hit - 0.8 / 1.25) < 1e-9 && c.up.ammo === 50 && P.ammo === 50 && c.up.special === 0.75 && c.up.gun === 1.5 && c.up.engines === 2 && c.up.airframe === 'big';
  check('the aircraft\'s armour, missiles, special, gun and engines are fitted, and marked', fitted(), JSON.stringify(up));
  check('its special weapons carry three quarters as many, in whole presses', c.rounds.quartet === 16 && c.rounds.sunlance === 5 && c.rounds.cinder === 30, JSON.stringify(c.rounds));
  // the hangar's own fitting (as in hangar.js): it must stand aside when the fight has marked the numbers
  const hangar = () => { const u = c.up; if (!u || u.airframe !== undefined || typeof u.hit !== 'number' || typeof u.ammo !== 'number') return false; u.airframe = frame.id; u.hit /= frame.armour; u.ammo = Math.max(1, Math.round(u.ammo + frame.missiles - 60)); P.ammo = u.ammo; return true; };
  check('the hangar\'s stop-gap stands aside: applied once, never twice', hangar() === false && fitted());
  c.setUpgrades({ armour: 2, missiles: 1 }, frame); c.setUpgrades({ armour: 2, missiles: 1 });
  check('fitting again starts from fresh numbers (and remembers the aircraft)', fitted() && hangar() === false);
  c._hitPlayer();
  check('a hit takes less off a better armoured aircraft', P.damage === Math.round(HIT * 0.8 / 1.25), `${P.damage} of ${HIT}`);
  const heavy = F.place('heavy', 0, 0, 300);
  F.step(1.2, null, { ...still, gun: true });
  const off = 300 - heavy.hp;
  // (a bigger gun is a slower, heavier one: each round takes off 1.5 x 1.21 as much, and they come 1.21 times as far apart)
  const each = GUN.damage * 1.5 * 1.21;
  check('its gun does half as much again, in fewer, heavier rounds', off > 0 && Math.abs(off / each - Math.round(off / each)) < 1e-6 && Math.abs(c.gunWeight - 1.21) < 1e-9 && Math.round(off / each) <= Math.ceil(1.2 / (GUN.every * 1.21)) + 1, `${off.toFixed(1)} armour off in ${(off / each).toFixed(2)} rounds`);
  up = c.setUpgrades(null, { id: 'plain' });
  check('numbers an aircraft does not give count as 1', up.hit === 1 && up.ammo === 60 && up.special === 1 && up.gun === 1 && up.engines === 1 && c.rounds.cinder === 36 && up.airframe === 'plain');
  up = c.setUpgrades(null, null);
  check('no aircraft, no mark: the hangar may fit its own', up.airframe === undefined && hangar() === true && c.up.ammo === 40);

  // its own rails and gun, when the model gives them
  const model = { anchors: { gun: [0.4, -0.3, -9], rails: [[4, -1, 0.5], [-4, -1, 0.5], [5.5, -0.9, 1], [-5.5, -0.9, 1]] } };
  const A = fight(model), ca = A.combat;
  A.step(0.1);
  const got = [0, 1, 2, 3, 4].map(() => A.local(ca._rail(3.4, -0.75, 0.6)).toArray().map(v => +v.toFixed(2)).join());
  check('missiles leave from the aircraft\'s own rails, each in turn', got.join(' | ') === '4,-1,0.5 | -4,-1,0.5 | 5.5,-0.9,1 | -5.5,-0.9,1 | 4,-1,0.5', got.join(' | '));
  ca.fireMissile();
  const mm = ca.missiles.find(x => x.alive), at = A.local(mm.pos);
  check('a fired missile starts on a rail', Math.abs(Math.abs(at.x) - 4) < 0.05 && Math.abs(at.y + 1) < 0.05, at.toArray().map(v => v.toFixed(2)).join());
  A.step(1 / 60, null, { ...still, gun: true });          // (one frame: the muzzle is a place in the world, and the jet flies on from it)
  const mz = A.local(ca.muzzle);
  check('tracer leaves from its gun', ca.firing && mz.distanceTo(new THREE.Vector3(0.4, -0.3, -9)) < 0.01, mz.toArray().map(v => v.toFixed(2)).join());
  const old = F.local(c._rail(3.4, -0.75, 0.6));
  check('with no anchors, from where the first jet\'s are', old.distanceTo(new THREE.Vector3(3.4, -0.75, 0.6)) < 1e-3);
  // anchors in a shape nobody agreed on must not break the weapons: two guns as a list fire in turn; nonsense is passed over
  model.anchors.gun = [[1.1, -0.2, -7], [-1.1, -0.2, -7]]; model.anchors.rails = [{ nope: 1 }];
  A.step(0.2, null, { ...still, gun: true });
  const side = Math.abs(A.local(ca.muzzle).x), odd = A.local(ca._rail(3.4, -0.75, 0.6));
  check('two guns given as a list fire in turn, and a rail that is not a place is passed over', Math.abs(side - 1.1) < 0.2 && odd.distanceTo(new THREE.Vector3(3.4, -0.75, 0.6)) < 1e-3, `${side.toFixed(2)}; ${odd.toArray().map(v => v.toFixed(2)).join()}`);
}

// ---------------------------------------------------------------- for the missions: a heavy's goal, a ship's goal
{
  const F = fight(), c = F.combat, P = c.player.pos;
  const goal = { x: P.x + 30000, z: P.z + 4000 };
  const [h] = c.spawn(1, { kind: 'heavy', goal, bearing: 0, distance: 6000 });
  const to = new THREE.Vector3(goal.x - h.pos.x, 0, goal.z - h.pos.z).normalize();
  check('a heavy sent with a goal arrives facing it, and the fight says it does', c.honoursGoal === true && h.fwd.dot(to) > 0.9999 && Math.abs(h.cx - to.x) < 1e-6 && h.vel.clone().normalize().dot(to) > 0.9999);
  const [plain] = c.spawn(1, { kind: 'heavy', bearing: 0, distance: 6000 });
  check('one with no goal still comes at the player', plain.fwd.dot(new THREE.Vector3().subVectors(P, plain.pos).normalize()) > 0.999);
  c.remove(h); c.remove(plain);

  // a ship given a goal sails to it, says so once, and stops there
  const start = F.at(2000, 0, 3000); start.y = 0;
  const g = { x: start.x + 900, z: start.z - 1300, reach: 300 };
  const [s, mate] = c.spawnShips([{ kind: 'cargo', x: start.x, z: start.z, heading: 0, speed: 30, goal: g }, { kind: 'cargo', x: start.x + 200, z: start.z + 400, heading: 0, speed: 30, follow: 0 }]);
  check('a ship takes a goal', s.hasGoal && s.reach === 300 && !s.arrived && !mate.hasGoal);
  let far = 0;
  F.step(120, () => { if (!s.arrived) far = Math.hypot(g.x - s.pos.x, g.z - s.pos.z); });
  const arrive = F.news.filter(x => x[0] === 'arrive');
  const rest = s.pos.clone();
  F.step(20);
  check('it sails there, and the news goes out once, with the ship', arrive.length === 1 && arrive[0][1] === s && F.count('arrive') === 1 && far < 300 + 40, `${arrive.length} news, ${far.toFixed(0)} m off when it arrived`);
  check('it slows and stops there: still afloat, no longer moving', s.alive && s.arrived && s.speed < 0.5 && s.pos.distanceTo(rest) < 2 && Math.hypot(g.x - s.pos.x, g.z - s.pos.z) < 300, `${s.speed.toFixed(2)} m/s, ${Math.hypot(g.x - s.pos.x, g.z - s.pos.z).toFixed(0)} m from the place`);
  check('the ship that follows it stops with it', mate.alive && mate.speed < 1.5, `${mate.speed.toFixed(2)} m/s`);
  c._hitEnemy(s, 9999);
  check('and it can still be sunk', !s.alive && s.sink > 0);
}

// ---------------------------------------------------------------- sites: on the slope, guns that point, a dish that turns
{
  const F = fight(), c = F.combat, f = F.flight;
  const p0 = f.pos.clone(), f0 = f.forward.clone().setY(0).normalize();
  c.ground = (x, z) => Math.min(400, Math.max(0, ((x - p0.x) * f0.x + (z - p0.z) * f0.z - 500) / 8));          // rises ahead, one metre in eight
  const p = F.at(0, 0, 1800), q = F.at(300, 0, 1800);
  const [gun, radar] = c.spawnSites([{ kind: 'gun', x: p.x, z: p.z }, { kind: 'radar', x: q.x, z: q.z }]);
  const lean = Math.hypot(gun.tiltX, gun.tiltZ), up = new THREE.Vector3(gun.tiltX, Math.sqrt(1 - lean * lean), gun.tiltZ);
  check('a site is tipped to the slope it stands on', Math.abs(lean - Math.sin(Math.atan(1 / 8))) < 0.01 && up.dot(f0) < -0.1 && Math.abs(gun.base - c.ground(p.x, p.z)) < 0.5, `leans ${(Math.asin(lean) / DEG).toFixed(1)} degrees, back down the slope`);
  c.ground = () => 60;
  const [flat] = c.spawnSites([{ kind: 'missile', x: p.x + 2000, z: p.z }]);
  check('and stands level on level ground', flat.tiltX === 0 && flat.tiltZ === 0 && flat.base === 60);
  const dish0 = radar.aimH;
  F.step(2.5);
  const to = new THREE.Vector3().subVectors(f.pos, gun.pos), flatTo = to.clone().setY(0).normalize(), aim = new THREE.Vector3(-Math.sin(gun.aimH), 0, -Math.cos(gun.aimH));
  check('a gun site\'s barrels follow the jet, round and up', aim.dot(flatTo) > 0.99 && Math.abs(gun.aimV - Math.max(0.06, Math.asin(to.y / to.length()))) < 0.05, `${(Math.acos(Math.min(1, aim.dot(flatTo))) / DEG).toFixed(1)} degrees off, raised ${(gun.aimV / DEG).toFixed(0)}`);
  check('a radar\'s dish keeps turning', Math.abs(Math.atan2(Math.sin(radar.aimH - dish0), Math.cos(radar.aimH - dish0))) > 0.5 && radar.aimV === 0.3);
  F.draw();
  const O = c.outposts;
  check('the moving parts are drawn as meshes of their own, on their pivots', O.top.gun.count === 1 && O.top.radar.count === 1 && O.top.missile.count === 1 && O.mesh.gun.count === 1 && !O.top.fuel && ['gun', 'missile', 'radar'].every(k => PIVOT[k].length === 3));
  // on the slope the gun's mount turns on the tipped slab, and its barrels still point at the jet
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    O.top.gun.getMatrixAt(0, m); m.decompose(p, q, s);
    const barrel = new THREE.Vector3(0, 0, -1).applyQuaternion(q), axle = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const want = new THREE.Vector3(-Math.sin(gun.aimH) * Math.cos(gun.aimV), Math.sin(gun.aimV), -Math.cos(gun.aimH) * Math.cos(gun.aimV));
    check('a tipped site\'s gun turns on its own slab and still points where it aims', barrel.dot(want) > 0.9995 && Math.abs(axle.dot(up)) < 0.01 && Math.abs(s.x - 1.5) < 1e-6, `${(Math.acos(Math.min(1, barrel.dot(want))) / DEG).toFixed(2)} degrees off; its axle ${(Math.asin(Math.abs(axle.dot(up))) / DEG).toFixed(2)} degrees out of the slab`);
    // one aimed below its own slab is held just above it, not pointed into it
    const was = gun.aimV; gun.aimH = Math.atan2(-f0.x, -f0.z); gun.aimV = 0.02; F.combat.outposts.begin(); F.combat.outposts.add(gun); F.combat.outposts.finish();          // (level, and up the slope: that is below the slab)
    O.top.gun.getMatrixAt(0, m); m.decompose(p, q, s);
    const low = new THREE.Vector3(0, 0, -1).applyQuaternion(q).dot(up);
    check('and its barrels never point down into the slab', low > 0.03 && low < 0.06, low.toFixed(3));
    gun.aimV = was;
    const mz = c._muzzle(gun, 14, 7.5).clone(), pivot = new THREE.Vector3(gun.pos.x, gun.base, gun.pos.z).addScaledVector(up, 7.5);
    check('its rounds leave from the tipped gun', Math.abs(mz.distanceTo(pivot) - 14) < 1e-6);
  }
  c._hitEnemy(gun, 9999); F.step(0.1); F.draw();
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), lay = O.top.gun.count === 1; if (lay) { gun.sink = Math.max(0, gun.k.burn - 3); F.draw(); O.top.gun.getMatrixAt(0, m); m.decompose(p, q, s); } check('a wrecked site has lost its gun: it lies there with its barrels down', lay && O.mesh.gun.count === 1 && new THREE.Vector3(0, 0, -1).applyQuaternion(q).y < 0.02); }
  const tris = siteTriangles();
  check('sites stay low-polygon with their moving parts counted in', Object.values(tris).every(t => t >= 400 && t <= 1650), JSON.stringify(tris));
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
