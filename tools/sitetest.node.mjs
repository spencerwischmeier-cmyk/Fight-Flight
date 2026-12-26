// Checks round three of the arsenal in plain Node, no browser: ground targets (standing on a slope, locked, hit by
// missiles, rockets and the gun, their own guns kept from firing through land, fuel tanks taking their neighbours
// with them), convoys that keep station and steer round land, flying into a ship, the far-off jet shape, and the
// words for the hangar's upgrades. It flies the real src/combat.js with a stand-in sky and nothing drawn.
// usage: node tools/sitetest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, MSL, GUN } from '../src/combat.js';
import { SITES, SHIPS, SPECIALS, MAX_SITES, LINES, upgradeInfo, upgradeEffects } from '../src/weapon-data.js';
import { siteTriangles, FREE_SITES } from '../src/sites.js';
import { buildIslands, heightAt } from '../src/island-shape.js';
import { ENEMY_KINDS, buildEnemyShape } from '../src/enemy-shapes.js';

const DEG = Math.PI / 180, dt = 1 / 60;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
seed(7);
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

function fight() {
  const flight = new Flight({ pitch: 0 });
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0 };
  const jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() };
  const combat = new Combat({ jet, world, flight });
  const news = [];
  combat.onEvent = (name, a, b, c) => news.push([name, a, b, c]);
  combat.setEnabled(false);
  let now = 0;
  const step = (secs, each) => {
    for (let i = 0; i < Math.round(secs * 60); i++) {
      flight.update(dt, still);
      if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
      combat.update(dt, still, now);
      now += dt;
      each?.();
    }
  };
  const at = (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);      // right, up, ahead of the player
  const hdg = () => Math.atan2(-flight.forward.x, -flight.forward.z) / DEG;
  return { flight, combat, news, step, at, hdg, count: name => news.filter(n => n[0] === name).length, last: name => news.filter(n => n[0] === name).pop() };
}

// ---------------------------------------------------------------- the tables and the shapes
{
  check('four kinds of ground target, two of them armed', Object.keys(SITES).join() === 'gun,missile,radar,fuel' && SITES.gun.gunRange > 0 && SITES.gun.flakRange > SITES.gun.gunRange && SITES.missile.mslRange > 0 && !SITES.radar.gunRange && !SITES.fuel.mslRange);
  const tri = siteTriangles();
  check('site shapes are machines, and not dear ones', Object.values(tri).every(n => n > 400 && n < 1650), JSON.stringify(tri));
  const tris = ENEMY_KINDS.map(k => [k, buildEnemyShape(k, false).index.count / 3, buildEnemyShape(k, true).index.count / 3]);
  check('each kind\'s far-off shape is a fifth of the triangles or fewer', tris.every(([, full, far]) => far * 5 <= full && far > 60), tris.map(t => `${t[0]} ${t[2]} against ${t[1]}`).join(', '));
  check('upgrade words state the numbers the fight uses', upgradeInfo('armour', 2).includes('20%') && upgradeInfo('missiles', 3).includes(String(upgradeEffects({ missiles: 3 }).ammo)) && upgradeInfo('missiles', 1).includes('1 more press') && upgradeInfo('flares', 2).startsWith(String(upgradeEffects({ flares: 2 }).flareCount)) && upgradeInfo('engine', 1) === '', `${upgradeInfo('missiles', 3)} | ${upgradeInfo('armour', 2)} | ${upgradeInfo('flares', 2)}`);
  check('every radio line has a speaker and words', Object.values(LINES).every(l => ['awacs', 'jet', 'enemy', 'wing'].includes(l[0]) && l[1].length > 5));
}

// ---------------------------------------------------------------- standing on a slope; locked and hit
{
  const F = fight(), c = F.combat;
  F.flight.pos.y = 112;          // (level with the site, which stands 100 m up the slope)
  const p0 = F.flight.pos.clone(), f0 = F.flight.forward.clone().setY(0).normalize();
  // the ground rises ahead of the jet from 1,000 m on, one metre in eight, to 200 m
  c.ground = (x, z) => Math.min(200, Math.max(0, ((x - p0.x) * f0.x + (z - p0.z) * f0.z - 1000) / 8));
  const p = F.at(0, 0, 1800), [s] = c.spawnSites([{ kind: 'gun', x: p.x, z: p.z }]);
  check('a site is returned standing on the land', !!s && s.alive && s.site && s.kind === 'gun' && s.hp === SITES.gun.armour && Math.abs(s.base - c.ground(p.x, p.z)) < 3 && s.pos.y > s.base && s.base > 90, `base ${s?.base.toFixed(1)}, ground ${c.ground(p.x, p.z).toFixed(1)}`);
  check('sites are counted apart from jets and ships', c.sitesAlive === 1 && c.sites[0] === s && c.alive === 0 && c.shipsAlive === 0 && c.ships.length === 0 && c.enemies.includes(s) && s.ship === true);
  check('no more sites than there is room for', c.spawnSites(Array.from({ length: 20 }, (_, i) => ({ kind: 'radar', x: p.x + 4000 + i * 100, z: p.z }))).length === MAX_SITES - 1);
  for (const e of c.sites) if (e !== s) c.remove(e);
  F.step(0.3);
  // rockets, straight ahead into the slope the site stands on
  c.setSpecial('cinder'); c.sp.ready = 0; c.setWeapon('special');
  const hp = s.hp, spread = SPECIALS.cinder.spread;
  SPECIALS.cinder.spread = spread / 4;          // (this asks whether the slope gets in the way, not how the burst scatters at 1,700 m)
  c.fireMissile(); F.step(2.6);
  SPECIALS.cinder.spread = spread;
  check('rockets hit a site on a slope', s.hp < hp || !s.alive, `armour ${hp} -> ${s.hp}`);
}
{
  const F = fight(), c = F.combat;
  F.flight.pos.y = 400;
  const p = F.at(0, 0, 2600), [s] = c.spawnSites([{ kind: 'radar', x: p.x, z: p.z }, ]);
  F.step(1.6);
  check('the missile locks a site', c.target === s && c.locked, `lock ${c.lock.toFixed(2)}`);
  c.fireMissile(); F.step(0.3); c.fireMissile(); F.step(4);
  const k = F.last('kill');
  check("destroying a site sends 'kill' (sites left, 'site', the site)", !s.alive && !!k && k[1] === 0 && k[2] === 'site' && k[3] === s && c.lastKill.how === 'site' && c.player.score === SITES.radar.score, JSON.stringify(k?.slice(0, 3)));
  check('it burns and leaves a wreck', s.wreck && s.sink > 0);
  // the world repeats: a site (or its wreck) stays with the copy of its island nearest the jet
  const x0 = s.pos.x;
  F.flight.pos.x += 36400; F.step(0.1);          // (not far enough for the jet itself to be wrapped round)
  check('a site keeps to the copy of its place nearest the jet', Math.abs(s.pos.x - F.flight.pos.x) <= 32768 && Math.abs(Math.abs(s.pos.x - x0) - 65536) < 1, `moved ${Math.round(s.pos.x - x0)} m`);
  F.flight.pos.x -= 36400; F.step(0.1);
  F.step(SITES.radar.burn + 1);
  check('the wreck stays when the fire is out, and can be cleared away', s.wreck && s.sink === 0 && c.remove(s) && !s.wreck);
}
{
  // the gun, and a round into the ground beside it
  const F = fight(), c = F.combat;
  F.flight.pos.y = 900;
  const p = F.at(0, 0, 5000), [s] = c.spawnSites([{ kind: 'missile', x: p.x, z: p.z, calm: true }]);
  const from = s.pos.clone().add(new THREE.Vector3(300, 200, 0)), aim = s.pos.clone().sub(from).normalize(), hp = s.hp;
  for (let i = 0; i < 3; i++) { c.tracers.fire(from, aim.clone().multiplyScalar(GUN.speed)); F.step(0.1); }
  c.tracers.fire(from.clone().add(new THREE.Vector3(0, 0, 90)), aim.clone().multiplyScalar(GUN.speed));
  F.step(1);
  check('gun rounds hit a site, and one 90 m wide does not', Math.abs(s.hp - (hp - 3 * GUN.damage)) < 1e-6, `armour ${hp} -> ${s.hp}`);
}

// ---------------------------------------------------------------- their own guns, and the land
{
  const F = fight(), c = F.combat;
  F.flight.pos.y = 500;
  const p = F.at(300, 0, 1900);
  c.spawnSites([{ kind: 'gun', x: p.x, z: p.z }]);
  c.landBetween = () => true;
  F.step(5);
  const blocked = c.tracers.items.filter(t => t.alive && t.foe).length + F.count('flak') + F.count('foeGun');
  c.landBetween = () => false;
  F.flight.pos.copy(F.at(0, 0, -1300));
  F.step(7);
  check('a gun site fires tracer and flak, but not through land', blocked === 0 && F.count('foeGun') > 0 && F.count('flak') > 0, `blocked ${blocked}, bursts of fire ${F.count('foeGun')}, flak ${F.count('flak')}`);
}
{
  const F = fight(), c = F.combat;
  F.flight.pos.y = 1500;
  const p = F.at(0, 0, 4000), [m, r] = c.spawnSites([{ kind: 'missile', x: p.x, z: p.z }, { kind: 'radar', x: p.x + 300, z: p.z }]);
  F.step(9);
  check('a missile site launches at a jet that stands off', F.news.some(n => n[0] === 'launch' && !n[1].mine) && c.radars === 1);
  // fuel tanks take what stands close by with them
  const q = F.at(0, 0, 9000), [fuel, gun, far] = c.spawnSites([{ kind: 'fuel', x: q.x, z: q.z }, { kind: 'gun', x: q.x + 90, z: q.z }, { kind: 'gun', x: q.x + 400, z: q.z }]);
  c._hitEnemy(fuel, 999);
  check('fuel tanks go up and take their neighbours with them', !fuel.alive && fuel.pops > 0 && gun.hp === SITES.gun.armour - SITES.fuel.chainHit && far.hp === SITES.gun.armour, `gun beside ${gun.hp}, gun 400 m off ${far.hp}`);
}

// ---------------------------------------------------------------- ships that behave
{
  const F = fight(), c = F.combat;
  F.flight.pos.y = 3000;
  const a = F.at(0, 0, 9000), h = F.hdg() + 90, hx = -Math.sin(h * DEG), hz = -Math.cos(h * DEG);
  const [guide, esc, tail] = c.spawnShips([
    { kind: 'cargo', x: a.x, z: a.z, heading: h, speed: 8 },
    { kind: 'escort', x: a.x - hx * 300 - hz * 420, z: a.z - hz * 300 + hx * 420, heading: h, speed: 8, follow: 0 },
    { kind: 'cargo', x: a.x - hx * 600, z: a.z - hz * 600, heading: h, speed: 8, follow: 0 },
  ]);
  const err = e => { const dx = e.pos.x - guide.pos.x, dz = e.pos.z - guide.pos.z; return Math.hypot(-(dx * guide.fwd.x + dz * guide.fwd.z) - e.ax, (dz * guide.fwd.x - dx * guide.fwd.z) - e.az); };
  check('a convoy is put down in its stations', esc.lead === guide && tail.lead === guide && Math.abs(esc.ax - 300) < 2 && Math.abs(Math.abs(esc.az) - 420) < 2 && Math.abs(tail.ax - 600) < 2);
  F.flight.pos.set(a.x, 3000, a.z + 60000);          // (the jet a long way off, so nobody is fighting)
  let worst = 0;
  for (let i = 0; i < 60; i++) { F.flight.pos.set(guide.pos.x, 9000, guide.pos.z); F.step(1); worst = Math.max(worst, err(esc), err(tail)); }
  check('escorts and cargo ships hold their stations on a steady course', worst < 60, `worst ${worst.toFixed(0)} m off station in a minute`);
  guide.course += 50 * DEG;
  for (let i = 0; i < 240; i++) { F.flight.pos.set(guide.pos.x, 9000, guide.pos.z); F.step(1); }
  check('and find them again after the convoy turns', err(esc) < 120 && err(tail) < 120, `escort ${err(esc).toFixed(0)} m, cargo ${err(tail).toFixed(0)} m off after four minutes`);
  c._kill(guide);
  F.step(1);
  check('a ship whose guide is sunk sails on by itself', esc.lead === null && tail.lead === null && esc.alive);
}
{
  // an island dead ahead: the ship goes round it, never over it, and comes back to its course
  const F = fight(), c = F.combat;
  F.flight.pos.y = 9000;
  const a = F.at(0, 0, 3000), h = F.hdg(), isle = F.at(60, 0, 6200);
  c.ground = (x, z) => Math.max(0, 900 - Math.hypot(x - isle.x, z - isle.z)) * 0.2;
  const [s] = c.spawnShips([{ kind: 'escort', x: a.x, z: a.z, heading: h }]);
  let aground = 0, turned = 0;
  for (let i = 0; i < 600; i++) { F.flight.pos.set(s.pos.x, 9000, s.pos.z); F.step(1); if (c.ground(s.pos.x, s.pos.z) > 0) aground++; turned = Math.max(turned, Math.abs(s.heading - h * DEG)); }
  const past = (s.pos.x - isle.x) * -Math.sin(h * DEG) + (s.pos.z - isle.z) * -Math.cos(h * DEG);
  check('a ship steers round land and comes back to its course', aground === 0 && turned > 0.3 && past > 900 && Math.abs(s.heading - h * DEG) < 0.1, `aground ${aground} s, turned ${(turned / DEG).toFixed(0)} deg, ${past.toFixed(0)} m past the island, ${((s.heading - h * DEG) / DEG).toFixed(1)} deg off course`);
}
{
  // flying into a ship
  const F = fight(), c = F.combat;
  F.flight.pos.y = 45;
  const s = F.at(0, 0, 900), [ship] = c.spawnShips([{ kind: 'cargo', x: s.x, z: s.z, heading: F.hdg() + 90, speed: 0 }]);
  ship.hp = 1e6;
  F.step(5);
  const k = F.last('crash');
  check('flying into a ship is a crash', c.player.losses === 1 && !!k && k[2] === 'ship', JSON.stringify(k?.slice(0, 3)));
  const G = fight(), d = G.combat;
  G.flight.pos.y = 150;
  const t = G.at(0, 0, 900);
  d.spawnShips([{ kind: 'cargo', x: t.x, z: t.z, heading: G.hdg() + 90, speed: 0 }]);
  G.step(5);
  check('flying over one is not', d.player.losses === 0 && G.count('crash') === 0);
}

// ---------------------------------------------------------------- round 14: where free flight's targets stand
{
  const isl = buildIslands(), bad = FREE_SITES.filter(([, x, z, h]) => {
    let lo = h, hi = h, see = 0;
    for (let k = 0; k < 16; k++) {
      const c = Math.cos(k * Math.PI / 8), s = Math.sin(k * Math.PI / 8), q = heightAt(isl, x + c * 17, z + s * 17); lo = Math.min(lo, q); hi = Math.max(hi, q);
      let ok = true; for (let d = 60; d < 3000 && ok; d += 60) ok = heightAt(isl, x + c * d, z + s * d) < h + 8 + d * 0.0875;
      if (ok) see++;
    }
    return Math.abs(heightAt(isl, x, z) - h) > 2 || hi - lo > 5 || see < 11;
  });
  check("free flight's ground targets stand on level ground, in sight from most sides", FREE_SITES.length === 8 && !bad.length, bad.length ? 'run tools/sitespots.node.mjs: ' + JSON.stringify(bad) : '8 places');
}

// ---------------------------------------------------------------- round 7: a gun site points before it fires, as a ship's mount does
{
  const F = fight(), c = F.combat;
  F.flight.pos.y = 500;
  F.step(0.1);
  const here = F.flight.pos.clone();
  const p = F.at(0, 0, 1200), [s] = c.spawnSites([{ kind: 'gun', x: p.x, z: p.z }]);
  const wrap = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  s.hot = true; s.aimH = Math.atan2(-(F.flight.pos.x - s.pos.x), -(F.flight.pos.z - s.pos.z)) + Math.PI;          // its barrels turned right away from the jet
  s.timer = 1.4; s.gunT = 0;
  let early = 0, late = 0;
  const fire = c.tracers.fire.bind(c.tracers);
  c.tracers.fire = (...a) => { const t = fire(...a); if (t) { const offNow = wrap(Math.atan2(-(F.flight.pos.x - s.pos.x), -(F.flight.pos.z - s.pos.z)) - s.aimH); if (offNow > 0.3) early++; else late++; } return t; };
  F.step(5, () => { F.flight.pos.copy(here); });          // (the jet held where it is, 1,300 m from the site)
  check('a gun site with its barrels turned away fires no round until they have come round to the jet', early === 0 && late > 3, `${early} rounds fired off the jet, ${late} once laid`);
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
