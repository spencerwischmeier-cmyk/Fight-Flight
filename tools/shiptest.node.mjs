// Checks round two of the arsenal in plain Node, no browser: ships (spawning, sailing, being locked, hit and sunk,
// an escort's guns, flak and missiles), the land (enemy jets, missiles and gun rounds keep out of it), the crash
// rule, the hangar's upgrades, and the ways each kind of enemy flies (a heavy's goal and tail gun, a swarm that
// splits, an ace that breaks a lock). It flies the real src/combat.js with a stand-in sky and nothing drawn.
// usage: node tools/shiptest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, MSL, GUN, PLAYER_TARGET } from '../src/combat.js';
import { SPECIALS, KINDS, SHIPS, SINK, TAIL, CRASH, CONVOY, HIT, crashDamage, upgradeEffects } from '../src/weapon-data.js';
import { buildEscortGeometry, buildCargoGeometry, Fleet, MAX_SHIPS } from '../src/ships.js';

const DEG = Math.PI / 180, dt = 1 / 60;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
seed(11);
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

// A fight with nothing to draw it: clear sky, no clouds, open sea unless a test puts land in.
function fight(level = 'normal') {
  const flight = new Flight({ pitch: 0 });
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0 };
  const jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() };
  const combat = new Combat({ jet, world, flight });
  const news = [];
  combat.onEvent = (name, a, b, c) => news.push([name, name === 'launch' ? (a.mine ? 'mine' : 'theirs') : a, b, c]);
  combat.setEnabled(false);
  combat.setLevel(level);
  let now = 0;
  const step = (secs, input = still, each) => {
    for (let i = 0; i < Math.round(secs * 60); i++) {
      flight.update(dt, combat.player.dead ? still : input);
      if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
      combat.update(dt, input, now);
      now += dt;
      each?.();
    }
  };
  // a point given as right, up, ahead of the player
  const at = (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);
  const place = (kind, x, y, z) => {
    const [e] = combat.spawn(1, { kind, hold: 999 });
    e.pos.copy(at(x, y, z)); e.fwd.copy(flight.forward); e.vel.copy(e.fwd).multiplyScalar(e.speed);
    e.cx = e.fwd.x; e.cz = e.fwd.z;
    return e;
  };
  // a ship ahead of the player, sailing the same way (or the way given, in degrees)
  const ship = (kind, x, z, speed = 0, heading = Math.atan2(-flight.forward.x, -flight.forward.z) / DEG) => {
    const p = at(x, 0, z);
    return combat.spawnShips([{ kind, x: p.x, z: p.z, heading, speed }])[0];
  };
  return { flight, combat, news, step, at, place, ship, count: name => news.filter(n => n[0] === name).length, last: name => news.filter(n => n[0] === name).pop(), get now() { return now; } };
}

// ---------------------------------------------------------------- the tables
{
  check('two classes of ship, one armed and one not', SHIPS.escort.gunRange > 0 && SHIPS.escort.flakRange > SHIPS.escort.gunRange && SHIPS.escort.mslRange > SHIPS.escort.flakRange && SHIPS.cargo.gunRange === 0 && SHIPS.cargo.mslRange === 0);
  check('ship armour takes several hits', SHIPS.escort.armour / MSL.damage >= 4 && SHIPS.cargo.armour / MSL.damage >= 3 && SHIPS.cargo.speed < SHIPS.escort.speed, `escort ${SHIPS.escort.armour}, cargo ${SHIPS.cargo.armour}, a missile takes ${MSL.damage}`);
  check('one full burst of rockets sinks a cargo ship', SPECIALS.cinder.burst * SPECIALS.cinder.damage >= SHIPS.cargo.armour);
  const a = buildEscortGeometry(), b = buildCargoGeometry();
  check('ship shapes are within their budget (1,500 and 2,200 triangles) and have colours', a.index.count / 3 < 1500 && b.index.count / 3 < 2200 && !!a.attributes.color && !!b.attributes.normal, `${a.index.count / 3} and ${b.index.count / 3} triangles`);
  // the ships' paint is the standard material with two changes: haze and cloud (as the jets have), and nothing drawn under the water
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  const fleet = new Fleet({});
  fleet.mesh.escort.material.onBeforeCompile(sh);
  check('the hull below the water is not drawn', sh.fragmentShader.split('if (vFarWorld.y < 0.0) discard;').length === 2 && sh.fragmentShader.includes('varying vec3 vFarWorld;') && sh.vertexShader.includes('vFarWorld = (modelMatrix * farPos).xyz;') && fleet.meshes.length === 6);          // (two hulls, the boxes one of them loses, the escorts' gun houses and barrels, the wakes)
  check('a skim costs nothing, a hard hit armour, a dive the jet', crashDamage(0) === 0 && crashDamage(CRASH.skim - 1) === 0 && crashDamage(CRASH.skim) > 0 && crashDamage(60) > crashDamage(40) && crashDamage(60) < 100 && crashDamage(CRASH.fatal) === 100, `${crashDamage(30)} / ${crashDamage(60)} / ${crashDamage(85)} at 30 / 60 / 85 m/s`);
  const u0 = upgradeEffects(null), u3 = upgradeEffects({ engine: 3, agility: 3, armour: 3, missiles: 3, flares: 3 }), odd = upgradeEffects({ armour: 9, missiles: -2, flares: 'x' });
  check('no upgrades changes nothing', u0.hit === 1 && u0.ammo === 60 && u0.reload === 1 && u0.flareCount === 3 && u0.extra === 0);
  check('full upgrades: less damage, more missiles, quicker reload, more flares', Math.abs(u3.hit - 0.7) < 1e-9 && u3.ammo === 90 && u3.reload === 0.78 && u3.flareCount === 6 && upgradeEffects({ missiles: 1 }).reload === 0.92, JSON.stringify(u3));
  check('odd upgrade levels are held to 0..3', odd.armour === 3 && odd.missiles === 0 && odd.flares === 0);
}

// ---------------------------------------------------------------- ships: spawning, sailing, locking, sinking
{
  const F = fight(), c = F.combat;
  F.flight.pos.y = 900;
  const jets = c.spawn(2, { hold: 999 });
  const e = F.ship('escort', 0, 3600, 14), g = F.ship('cargo', 400, 3900, 8);
  check('spawnShips returns ships with alive, hp, kind and pos', e.alive && e.hp === 360 && e.kind === 'escort' && e.pos.isVector3 && g.kind === 'cargo' && g.hp === 240 && e.ship && g.ship);
  check('ships are in the list of targets but are not counted as jets', c.enemies.includes(e) && c.alive === 2 && c.shipsAlive === 2 && c.ships.length === 2);
  for (const j of jets) c._kill(j);
  const p0 = e.pos.clone();
  F.step(2);
  check('a ship sails its heading at its speed, on the water', Math.abs(e.pos.distanceTo(p0) - 28) < 1.5 && e.pos.y === SHIPS.escort.deck && e.vel.length() > 13, `${e.pos.distanceTo(p0).toFixed(1)} m in 2 s`);
  check('with the jets gone the nearest ship is the target', c.target === e || c.target === g);
  c.target = e; c.lock = 0;
  F.step(1.5);
  check('a ship can be locked', c.locked && c.target === e, `lock ${c.lock.toFixed(2)}, ${Math.round(e.dist)} m`);
  {
    // jets come before ships: one the fight chose for itself gives way to a jet, one the player chose does not
    const G = fight(), g = G.combat;
    const s1 = G.ship('cargo', 0, 3000);
    G.step(0.2);
    const auto = g.target === s1;
    const jet = G.place('fighter', 900, 300, 2500);
    G.step(0.2);
    const gave = g.target === jet;
    g._kill(jet); G.step(0.2);
    g.nextTarget();                                   // the player asks for the ship
    const j2 = G.place('fighter', 900, 300, 2500);
    G.step(0.2);
    check('a jet is targeted before a ship, unless the player chose the ship', auto && gave && g.target === s1 && g.picked, `${auto} ${gave} ${g.target?.kind}`);
  }
  // missiles until it sinks
  let fired = 0, sunkAt = 0;
  for (let i = 0; i < 40 && e.alive; i++) { if (c.locked && c.fireMissile()) fired++; F.step(0.5, still); if (F.flight.pos.distanceTo(e.pos) < 2200) F.flight.pos.addScaledVector(F.flight.forward, -1500); }
  const k = F.last('kill');
  check('several missiles sink it', !e.alive && fired >= 6 && fired <= 9, `${fired} fired, hp ${e.hp}`);
  check("sinking sends 'kill' with how 'ship' and the ship itself", !!k && k[2] === 'ship' && k[3] === e && c.lastKill.kind === 'escort' && c.lastKill.how === 'ship' && c.lastKill.score === SHIPS.escort.score);
  check('it goes down burning, then is gone', e.sink > 0 && e.sink <= SINK);
  F.step(5); const early = e.down;
  check('it lies burning on the water before it goes down', early < 3 && e.sink > SINK * 0.7 && c.enemies.includes(e), `${early.toFixed(1)} m down after 5 s`);
  F.step(SINK * 0.4);
  const mid = { down: e.down, list: Math.abs(e.list) };
  F.step(SINK);
  check('a sunk ship rolls and settles, then leaves its place free', mid.down > 0.5 && mid.list > 0.05 && e.sink === 0 && c.shipsAlive === 1, `after ${(5 + SINK * 0.4).toFixed(0)} s: ${mid.down.toFixed(1)} m down, ${(mid.list / DEG).toFixed(0)} degrees over`);
  check('the fleet is limited to its places', c.spawnShips(Array.from({ length: 9 }, (_, i) => ({ kind: 'cargo', x: i * 500, z: 90000 }))).length === MAX_SHIPS - 1 && c.shipsAlive === MAX_SHIPS);
  c.reset();
  check('reset clears the sea', c.shipsAlive === 0 && c.enemies.every(x => !x.alive && x.sink === 0));
}
{
  // rockets and the gun
  const F = fight(), c = F.combat;
  F.flight.pos.y = 60;
  const g = F.ship('cargo', 0, 1500, 0);
  c.setSpecial('cinder'); c.sp.ready = 0; c.setWeapon('special');
  F.step(0.2);
  c.fireMissile();
  F.step(3);
  check('rockets hit a ship', g.hp < 240, `hp ${g.hp} after one burst`);
  // gun rounds fired down at the deck from astern and above, and one that passes well over the masts
  // (a full burst of rockets sinks a cargo ship now that the hull is drawn, and hit, at 1.6 times the size: a fresh ship for the gun)
  const g2 = F.ship('cargo', 500, 1500, 0);
  const hp = g2.hp, from = g2.pos.clone().addScaledVector(g2.fwd, -300).setY(120), aim = g2.pos.clone().addScaledVector(g2.fwd, 40).sub(from).normalize();
  for (let i = 0; i < 3; i++) { c.tracers.fire(from, aim.clone().multiplyScalar(GUN.speed)); F.step(0.1); }
  c.tracers.fire(from.clone().setY(160), g2.fwd.clone().multiplyScalar(GUN.speed));
  F.step(1);
  check('gun rounds hit a ship anywhere along its hull, and miss over it', Math.abs(g2.hp - (hp - 3 * GUN.damage)) < 1e-6, `hp ${hp} -> ${g2.hp}`);
  check('a cargo ship does not shoot', F.count('foeGun') === 0 && F.count('flak') === 0 && !F.news.some(n => n[0] === 'launch' && n[1] === 'theirs'));
}
{
  // an escort fights back
  const F = fight(), c = F.combat;
  F.flight.pos.y = 700;
  const e = F.ship('escort', 300, 5200, 0);
  F.step(14, still, () => { if (c.player.dead) return; });
  const theirs = F.news.filter(n => n[0] === 'launch' && n[1] === 'theirs').length;
  check('an escort launches a missile at a jet that stands off', theirs >= 1, `${theirs} launched as the jet closed from 5.2 km`);
  check('it puts up flak further in', F.count('flak') >= 2, `${F.count('flak')} bursts`);
  const foe = () => c.tracers.items.filter(t => t.alive && t.foe).length;
  let most = 0;
  F.step(8, still, () => { most = Math.max(most, foe()); });
  check('and tracer in close', most >= 3 && F.count('foeGun') >= 1, `${most} rounds in the air at once, jet damage ${c.player.damage}`);
  check('its fire can hurt, but one pass does not kill a careful jet outright', c.player.losses <= 1, `damage ${c.player.damage}, losses ${c.player.losses}`);
}

// ---------------------------------------------------------------- changing level in the middle of a fight
{
  const F = fight('normal'), c = F.combat;
  const j = F.place('fighter', 0, 0, 3000), s = F.ship('escort', 0, 6000);
  j.hp = 50;
  c.setLevel('hard');
  check('a change of level re-armours what is already in the fight', j.maxHp === 120 && j.hp === 60 && s.maxHp === 432 && s.hp === 432, `fighter ${j.hp}/${j.maxHp}, escort ${s.hp}/${s.maxHp}`);
  c.setLevel('easy');
  check('and back down again', j.maxHp === 60 && j.hp === 30 && s.maxHp === 216);
}

// ---------------------------------------------------------------- news
{
  const F = fight(), c = F.combat;
  const a = F.place('ace', 0, 0, 2000), d = F.place('drone', 100, 0, 2000);
  c._kill(a, 'gun');
  let k = F.last('kill');
  check("'kill' carries the enemy as its third detail", k[1] === 1 && k[2] === 'gun' && k[3] === a && k[3].kind === 'ace');
  c._kill(d);
  check("no 'clear' news while the waves are off (a mission)", F.count('clear') === 0 && F.last('kill')[3].kind === 'drone');
  c.enabled = true; c.waveTimer = 99;
  const f = F.place('fighter', 0, 0, 2000);
  c._kill(f);
  check("'clear' is sent in free flight", F.count('clear') === 1);
}

// ---------------------------------------------------------------- the land
{
  const F = fight(), c = F.combat, f = F.flight;
  f.pos.y = 2500;
  // a ridge 700 m high across the way ahead, 3 to 5 km off
  const ahead = (x, z) => (x - f.pos.x) * f.forward.x + (z - f.pos.z) * f.forward.z;
  c.ground = (x, z) => { const a = ahead(x, z); return a > 3000 && a < 5000 ? 700 : 0; };
  const e = F.place('fighter', 0, -2200, 1500);          // 300 m above the sea, flying at the ridge
  e.state = 'extend'; e.timer = 30;                     // (running straight on)
  let low = 1e9;
  F.step(14, still, () => { if (e.alive) low = Math.min(low, e.pos.y - c.ground(e.pos.x, e.pos.z)); });
  check('an enemy jet climbs over land in its way', e.alive && low >= 59, `never closer than ${Math.round(low)} m to the ground`);
  const [h] = c.spawn(1, { kind: 'heavy', height: 100, distance: 4000, bearing: 0 });
  check('nothing arrives inside the land', h.pos.y >= c.ground(h.pos.x, h.pos.z) + 300, `${Math.round(h.pos.y)} m over ${c.ground(h.pos.x, h.pos.z)} m of ground`);
  c.reset(); F.news.length = 0;
  // a missile fired level at the ridge from below its top
  f.pos.y = 300;
  F.step(0.1);
  c.fireMissile();
  const m = c.missiles.find(x => x.alive);
  let far = 0;
  F.step(6, still, () => { if (m.alive) far = Math.max(far, ahead(m.pos.x, m.pos.z)); });
  check('a missile that meets land stops there', !m.alive && far < 3200, `it got ${Math.round(far)} m`);
  let tfar = 0;
  c.tracers.fire(f.pos.clone().addScaledVector(f.forward, 2800), f.forward.clone().multiplyScalar(GUN.speed));
  F.step(1.2, still, () => { for (const t of c.tracers.items) if (t.alive) tfar = Math.max(tfar, ahead(t.pos.x, t.pos.z)); });
  check('gun rounds stop at land', tfar < 3100, `${Math.round(tfar)} m`);
  // no lock through a hill
  c.ground = null;
  const t = F.place('fighter', 0, 0, 2500);
  c.landBetween = () => true;
  F.step(2);
  check('no lock through land', !c.locked && c.lock === 0 && c.targetLand && !c.targetHidden);
  c.landBetween = () => false;
  F.step(1.5);
  check('a lock once the way is clear', c.locked);
}

// ---------------------------------------------------------------- the crash rule
{
  const run = (vy, land = 0, slope = 0) => {
    const F = fight(), c = F.combat, f = F.flight;
    if (land || slope) c.ground = (x, z) => land + Math.max(0, ((x - f.pos.x) * f.forward.x + (z - f.pos.z) * f.forward.z)) * slope;
    f.pos.y = f.floor + land;
    c.player.vy = vy;               // how fast it was coming down as it arrived
    F.step(dt);
    return { damage: c.player.damage, dead: c.player.dead, crash: F.last('crash'), losses: c.player.losses, down: F.count('down') };
  };
  const skim = run(-12), hard = run(-55), dive = run(-140), cliff = run(0, 200, 1), slope = run(0, 100, 0.05);
  check('a gentle skim over the sea costs nothing', skim.damage === 0 && !skim.crash);
  check('a hard hit on the sea costs armour', hard.damage > 15 && hard.damage < 60 && !hard.dead && hard.crash?.[2] === 'sea', `${hard.damage} damage at ${hard.crash?.[1]} m/s`);
  check('a dive into the sea loses the jet', dive.dead && dive.losses === 1 && dive.down === 1 && dive.crash?.[1] >= CRASH.fatal);
  check('flying level into a cliff loses the jet', cliff.dead && cliff.crash?.[2] === 'land', `closing at ${cliff.crash?.[1]} m/s`);
  check('following a gentle slope costs nothing', slope.damage === 0 && !slope.crash);
}

// ---------------------------------------------------------------- upgrades
{
  const F = fight(), c = F.combat;
  c.reset();
  check('a jet with no upgrades is the jet as it was', c.player.ammo === 60 && c.player.flares === 3 && c.rounds.quartet === 16);
  c.setUpgrades({ engine: 2, agility: 1, armour: 3, missiles: 2, flares: 1 });
  check('upgrades: more missiles, special rounds and flares', c.player.ammo === 80 && c.player.flares === 4 && c.rounds.quartet === 24 && c.rounds.sunlance === 8 && c.rounds.cinder === 48, `${c.player.ammo} missiles, ${c.player.flares} flares, ${JSON.stringify(c.rounds)}`);
  c._hitPlayer();
  check('armour upgrade: a hit costs less', c.player.damage === Math.round(HIT * 0.7), `${c.player.damage} instead of ${HIT}`);
  F.step(0.1); c.fireMissile();
  check('missile upgrade: quicker reload', Math.abs(c.player.rails[0] - F.now + dt - MSL.reload * 0.85) < 0.05 || Math.abs(c.player.rails[0] - (F.now - dt) - MSL.reload * 0.85) < 0.05, `${(c.player.rails[0] - F.now).toFixed(2)} s left of ${MSL.reload}`);
  c.reset();
  check('upgrades last through a reset (a restart keeps them)', c.player.ammo === 80 && c.player.flares === 4);
  c.setUpgrades(null);
  check('and can be taken off again', c.player.ammo === 60 && c.player.flares === 3 && c.up.hit === 1);
}

// ---------------------------------------------------------------- each kind flies its own way
{
  const F = fight(), c = F.combat, f = F.flight;
  // a heavy sent to a goal goes there and is through; one with no goal is not
  const goal = F.at(2500, 0, 2500);
  const [h] = c.spawn(1, { kind: 'heavy', goal: { x: goal.x, z: goal.z }, distance: 5000, bearing: 0 });
  const [free] = c.spawn(1, { kind: 'heavy', distance: 5000, bearing: 20 });
  let through = null, t = 0;
  F.step(40, still, () => { t += dt; if (!through && F.count('through')) through = { t, news: F.last('through') }; });
  check("a heavy with a goal reaches it and sends 'through' with itself", !!through && through.news[1] === h && !h.alive && h.kind === 'heavy', through ? `after ${through.t.toFixed(0)} s` : 'never');
  check('a heavy with no goal flies on as before', free.alive && F.count('through') === 1);
  check("being through is not a kill", F.count('kill') === 0 && c.player.kills === 0);
  // a mission can take one out of the fight itself, and can stop one ever coming round
  c.target = free; const n = F.news.length;
  check('remove() takes an enemy out with no kill and no news', c.remove(free) === true && !free.alive && c.target === null && F.news.length === n && c.remove(free) === false && c.player.kills === 0);
  const [held] = c.spawn(1, { kind: 'heavy', holdCourse: true, distance: 15500, bearing: 180 }), [loose] = c.spawn(1, { kind: 'heavy', distance: 15500, bearing: 180 });
  const line = { x: held.cx, z: held.cz };
  held.cx = loose.cx = -held.cx; held.cz = loose.cz = -held.cz;          // both sent directly away from the player
  F.step(3);
  check('a heavy told to hold its course is not turned back toward the player', held.cx === -line.x && held.cz === -line.z && (loose.cx !== -line.x || loose.cz !== -line.z));
}
{
  const F = fight(), c = F.combat, f = F.flight;
  const h = F.place('heavy', 0, 0, 600);
  const foe = () => c.tracers.items.filter(t => t.alive && t.foe).length;
  let most = 0;
  F.step(4, still, () => { most = Math.max(most, foe()); h.pos.copy(F.at(0, 0, 600)); });          // (held 600 m ahead)
  check('a heavy turns its tail gun on a jet close behind', most >= 2 && F.count('foeGun') >= 1, `${most} rounds in the air at once, damage ${c.player.damage}`);
  const F2 = fight(), h2 = F2.place('heavy', 0, 0, 2500);
  F2.step(3, still, () => { h2.pos.copy(F2.at(0, 0, 2500)); });
  check('but not at one out of range', F2.count('foeGun') === 0);
}
{
  const F = fight(), c = F.combat, f = F.flight;
  const ds = c.spawn(6, { kind: 'drone', distance: 6000, bearing: 0, hold: 999 });
  const side = e => (e.pos.x - f.pos.x) * f.right.x + (e.pos.z - f.pos.z) * f.right.z;
  const spread = () => Math.max(...ds.map(side)) - Math.min(...ds.map(side));
  const s0 = spread();
  F.step(5);          // (at four seconds the swarm is only just 1.3 times as wide, give or take the dice: a second more settles it)
  const s1 = spread(), left = ds.filter(e => side(e) < -150).length, right = ds.filter(e => side(e) > 150).length;
  check('a swarm of drones splits round the player', s1 > s0 * 1.3 && left === 3 && right === 3, `${Math.round(s0)} m across at first, ${Math.round(s1)} m after 5 s; ${left} left, ${right} right`);
  const fs = fight();
  const fj = fs.combat.spawn(6, { distance: 6000, bearing: 0, hold: 999 });
  const sf = () => Math.max(...fj.map(e => (e.pos.x - fs.flight.pos.x) * fs.flight.right.x + (e.pos.z - fs.flight.pos.z) * fs.flight.right.z)) - Math.min(...fj.map(e => (e.pos.x - fs.flight.pos.x) * fs.flight.right.x + (e.pos.z - fs.flight.pos.z) * fs.flight.right.z));
  const f0 = sf(); fs.step(4);
  check('fighters do not', sf() < f0 * 1.4, `${Math.round(f0)} m, then ${Math.round(sf())} m`);
}
{
  const F = fight(), c = F.combat;
  const a = F.place('ace', 0, 0, 3000);
  c.target = a;
  let broke = 0, jinked = 0;
  F.step(10, still, () => { if (a.jink > 0) jinked++; a.cooldown = 999; });
  broke = F.count('lockBroken');
  check('an ace breaks across a lock and throws flares', jinked > 30 && F.count('enemyFlare') >= 1, `${(jinked / 60).toFixed(1)} s of breaks in 10 s, lock broken ${broke} times`);
  const F2 = fight(), b = F2.place('fighter', 0, 0, 3000);
  F2.combat.target = b;
  F2.step(6);
  check('a fighter does not', b.jink === 0 && F2.count('lockBroken') === 0);
}

{
  // an ace fires only when well placed: never while the player's nose is on it
  const F = fight(), c = F.combat, f = F.flight, v = new THREE.Vector3();
  const a = F.place('ace', 0, 0, 3000);
  const shots = [];
  let seen = 0;
  F.step(40, still, () => {
    if (a.cooldown > 1) a.cooldown = 0.2;                                  // (always ready, so only its placing holds it back)
    const n = F.news.filter(x => x[0] === 'launch' && x[1] === 'theirs').length;
    if (n > seen) { seen = n; v.subVectors(f.pos, a.pos); shots.push(+(v.dot(f.forward) / v.length()).toFixed(2)); }
    if (c.player.damage > 0) { c.player.damage = 0; }
  });
  check('an ace fires when well placed, never into the player\'s nose', shots.length >= 1 && shots.every(x => x > -0.62), `${shots.length} shots; how far off the nose it was each time (1 is dead astern): ${shots.slice(0, 6).join(', ')}`);
}

// ---------------------------------------------------------------- free flight meets a convoy
{
  const F = fight(), c = F.combat;
  c.enabled = true; c.waveTimer = 0.1;
  F.step(1);
  check('wave one has no convoy', c.wave === 1 && c.shipsAlive === 0);
  for (const e of c.enemies) if (e.alive) c._kill(e);
  F.step(7);
  const ships = c.ships;
  check('wave two brings a small convoy: an escort and two cargo ships', c.wave === 2 && ships.length === CONVOY.length && ships.filter(s => s.kind === 'cargo').length === 2 && ships.filter(s => s.kind === 'escort').length === 1 && F.count('ships') === 1, ships.map(s => `${s.kind} ${Math.round(s.dist)} m`).join(', '));
  check('the wave still counts only jets', c.alive === 4);
  const escort = ships.find(x => x.kind === 'escort'), cargo = ships.find(x => x.kind === 'cargo');
  F.step(3);
  check('a convoy left alone holds its missiles', ships.every(x => !x.hot) && !c.alarm);
  cargo.hp -= 10;
  F.step(0.2);
  check('hit one ship and the whole convoy is roused', ships.every(x => x.hot) && c.alarm);
  check('ships sent in by a mission are roused from the start', c.spawnShips([{ kind: 'escort', x: escort.pos.x + 900, z: escort.pos.z }])[0].hot === true);
}

// ---------------------------------------------------------------- round 6: an escort's gun mounts turn before they fire
{
  const F = fight(), c = F.combat, f = F.flight;
  F.step(0.1);
  // an escort sailing the player's way, 1,500 m off to the right and a little ahead: its guns start fore and aft
  const e = F.ship('escort', 1500, 600, 14, 0);
  const rest = [e.gunH?.[0], e.gunH?.[1]];
  let first = -1, n = 0, far = 0;
  const fire = c.tracers.fire.bind(c.tracers);
  c.tracers.fire = (pos, ...a) => { const t = fire(pos, ...a); if (t && first < 0) first = F.now; if (t) { n++; far = Math.max(far, Math.hypot(pos.x - e.pos.x, pos.z - e.pos.z)); } return t; };
  F.step(0.05);
  const h0 = e.gunH ? [...e.gunH] : null, want = Math.atan2(-(f.pos.x - e.pos.x), -(f.pos.z - e.pos.z)), off = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  check('an escort has two gun mounts, at rest fore and aft', !!h0 && off(h0[0] - e.heading) < 0.2 && off(h0[1] - e.heading - Math.PI) < 0.2, h0 ? h0.map(x => (x * 180 / Math.PI).toFixed(0)).join(', ') : 'none');
  check('they are well off the jet to begin with, and no round leaves until one has come round', off(want - h0[0]) > 0.5 && n === 0, `${(off(want - h0[0]) * 180 / Math.PI).toFixed(0)} degrees to turn`);
  F.step(4, still, () => { f.pos.y = 900; });
  const now = Math.atan2(-(f.pos.x - e.pos.x), -(f.pos.z - e.pos.z));
  check('both mounts turn to the jet and lift to it', off(now - e.gunH[0]) < 0.16 && off(now - e.gunH[1]) < 0.16 && e.gunV > 0.15, `${(off(now - e.gunH[0]) * 180 / Math.PI).toFixed(1)} and ${(off(now - e.gunH[1]) * 180 / Math.PI).toFixed(1)} degrees off, ${(e.gunV * 180 / Math.PI).toFixed(0)} up`);
  check('then they fire, from the ends of their barrels', n > 5 && first > 0.4 && far > 40 && far < 130, `${n} rounds, the first after ${first.toFixed(2)} s, from up to ${far.toFixed(0)} m along the hull`);
  // drawn: two houses and two barrels an escort, none for a cargo ship; gone back to rest when the jet has left
  F.ship('cargo', 1500, 1500, 8, 0);
  c.fleet.begin(); for (const s of c.enemies) if (s.ship && !s.site && s.alive) c.fleet.add(s); c.fleet.finish();          // (as the fight draws its ships)
  check('the mounts are drawn with their ship: two houses and two barrels an escort', c.fleet.mesh.house.count === 2 && c.fleet.mesh.barrel.count === 2 && c.fleet.mesh.house.visible && c.fleet.mesh.escort.count === 1 && c.fleet.mesh.cargo.count === 1);
  F.step(6, still, () => { f.pos.set(e.pos.x, 3000, e.pos.z + 20000); });
  check('with nothing in reach they go back to fore and aft', off(e.gunH[0] - e.heading) < 0.1 && off(e.gunH[1] - e.heading - Math.PI) < 0.1 && e.gunV < 0.2);
}

// ---------------------------------------------------------------- round 7: the mounts' arcs (never through the bridge or the mast)
{
  const F = fight(), c = F.combat, f = F.flight;
  F.step(0.1);
  const e = F.ship('escort', 1500, 600, 14, 0);
  const off = a => Math.atan2(Math.sin(a), Math.cos(a)), deg = a => (a * 180 / Math.PI).toFixed(0);
  let nF = 0, nA = 0, worstF = 0, worstA = 0;
  const fire = c.tracers.fire.bind(c.tracers);
  c.tracers.fire = (pos, ...a) => { const t = fire(pos, ...a); if (t) { if ((pos.x - e.pos.x) * -Math.sin(e.heading) + (pos.z - e.pos.z) * -Math.cos(e.heading) > 0) nF++; else nA++; } return t; };
  // the jet held at a bearing off the ship's bow (degrees, port positive), 1,500 m out and 700 m up
  const hold = bearing => () => { const h = e.heading + bearing * Math.PI / 180; f.pos.set(e.pos.x - Math.sin(h) * 1500, 700, e.pos.z - Math.cos(h) * 1500);
    if (e.gunH) { worstF = Math.max(worstF, Math.abs(off(e.gunH[0] - e.heading))); worstA = Math.max(worstA, Math.abs(off(e.gunH[1] - e.heading - Math.PI))); } };
  F.step(6, still, hold(180));
  check('a jet dead astern: the forward mount stops at the edge of its arc and holds its fire, the after mount fires', nF === 0 && nA > 5 && Math.abs(Math.abs(off(e.gunH[0] - e.heading)) - 2.55) < 0.05, `forward ${nF} rounds, ${deg(off(e.gunH[0] - e.heading))} degrees off the bow; aft ${nA} rounds`);
  nF = nA = 0;
  F.step(8, still, hold(0));
  check('a jet dead ahead: the after mount holds its fire, the forward mount fires', nA === 0 && nF > 5, `forward ${nF} rounds, aft ${nA}`);
  // from one quarter to the other: each mount goes round by way of its rest, never through the ship
  F.step(5, still, hold(140)); const port = off(e.gunH[0] - e.heading);
  F.step(6, still, hold(-140)); const star = off(e.gunH[0] - e.heading);
  check('from the port quarter to the starboard the forward mount comes round by the bow, and neither is ever turned through the ship', port > 2.2 && star < -2.2 && worstF <= 2.56 && worstA <= 2.56, `forward ${deg(port)} then ${deg(star)}; furthest off their rests ${deg(worstF)} and ${deg(worstA)} degrees`);
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
