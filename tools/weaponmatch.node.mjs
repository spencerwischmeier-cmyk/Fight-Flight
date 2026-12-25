// Which weapon for what: the gun, the standard missile and the five specials, each alone, flown by the stand-in pilot against
// each kind of enemy (one of it; four fighters; six drones; ships and a gun site) in plain Node, and the table printed:
// seconds from the first sight of it to the last of it gone (the middle of several tries), and presses of the button.
// A dash: never in 90 seconds. (helis: two slim ones and a carrier, low over the sea; winged x3: three of them crossing ahead, a dash if one gets through;
// station: gun, missiles and radar on one hill; submarine, cruiser: when they are not done for in 90 seconds, how much of them is gone.) Read a row to see who wins against that enemy, a column to see what a weapon is for.
// usage: node tools/weaponmatch.node.mjs [levels, "easy,normal,hard"] [tries] [weapons] [enemies]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, GUN, PLAYER_TARGET } from '../src/combat.js';
import { SPECIALS } from '../src/weapon-data.js';
const dt = 1 / 60, MOST = 90, gunRange = GUN.range;
let n = 5; const seed = k => { n = k * 7919; };
Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const levels = (process.argv[2] || 'normal').split(','), tries = +(process.argv[3] ?? 5);
export const WEAPONS = ['gun', 'missile', ...Object.keys(SPECIALS)], ENEMIES = ['fighter', 'ace', 'heavy', 'drone', 'jammer', 'gunship', 'fighter x4', 'drone x6', 'cargo', 'escort', 'site', 'helis', 'winged x3', 'submarine', 'cruiser', 'station'];
const weapons = process.argv[4]?.split(',') ?? WEAPONS, enemies = process.argv[5]?.split(',') ?? ENEMIES;
const v = new THREE.Vector3();
function run(level, weapon, enemy, dice) {
  seed(dice);
  const flight = new Flight({ pitch: 0 }), surface = ['cargo', 'escort', 'site', 'submarine', 'cruiser', 'station'].includes(enemy), low0 = enemy === 'helis' || enemy === 'winged x3';
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const c = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight }), P = c.player, W = SPECIALS[weapon];
  GUN.range = weapon === 'gun' ? gunRange : 0;
  c.setLevel(level); c.setEnabled(false); c.convoys = false; flight.pos.y = surface ? 1300 : low0 ? 900 : 3000;
  let presses = 0, now = 0, hits = 0;
  let through = false, sunk = false; c.onEvent = name => { if (name === 'hit') hits++; else if (name === 'winged:hit') through = true; else if (name === 'sub:down' || name === 'cruiser:down') sunk = true; };
  const ahead = (far, aside = 0) => ({ x: flight.pos.x + flight.forward.x * far - flight.forward.z * aside, z: flight.pos.z + flight.forward.z * far + flight.forward.x * aside }), great = enemy === 'submarine' ? c.submarine : enemy === 'cruiser' ? c.cruiser : null;
  if (W) { c.setSpecial(weapon); c.setWeapon('special'); }
  if (enemy === 'site') { c.ground = () => 40; c.spawnSites([{ kind: 'gun', x: flight.pos.x + flight.forward.x * 6500 + 300, z: flight.pos.z + flight.forward.z * 6500 }]); }
  else if (enemy === 'station') { c.ground = () => 40; c.spawnSites(['gun', 'missile', 'radar'].map((kind, i) => ({ kind, ...ahead(6500 + i * 170, 250 - i * 220) }))); }
  else if (enemy === 'submarine') great.send({ after: 0.1, salvos: 2, radio: false, ...ahead(7000, 400), heading: 50, target: ahead(30000) });
  else if (enemy === 'cruiser') great.send({ radio: false, ...ahead(7000, 400), heading: 50 });
  else if (enemy === 'helis') c.spawnHelis({ n: 2, lifters: 1, ...ahead(6500, 200) });
  else if (enemy === 'winged x3') for (let i = 0; i < 3; i++) c.spawnWinged({ ...ahead(5500 + i * 260, -3000 - i * 500), y: 50 }, ahead(5500, 10000));
  else if (surface) c.spawnShips([{ kind: enemy, x: flight.pos.x + flight.forward.x * 7000 + 400, z: flight.pos.z + flight.forward.z * 7000, heading: 50 }]);
  else { const [kind, k] = enemy.split(' x'); c.spawn(+(k ?? 1), { kind, distance: 6500, bearing: (dice % 5 - 2) * 9 }); }
  const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
  let secs = 0;
  while (secs < MOST && !through && !sunk && (great || c.enemies.some(e => e.alive))) {
    const t = c.target; inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false; P.damage = 0;          // (it is weapons that are weighed here, not armour)
    if (t) {
      v.copy(t.pos).sub(flight.pos); if (t.ship) v.y += weapon === 'millstone' ? 900 : 60; const d = v.length();
      if (weapon === 'gun' || weapon === 'cinder') v.addScaledVector(t.vel, d / (weapon === 'gun' ? GUN.speed + flight.speed : 1000)).addScaledVector(flight.forward, 0);          // (aimed off, as a player does)
      const ex = Math.atan2(v.dot(flight.right), v.dot(flight.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(flight.up) / Math.max(v.length(), 1))));
      inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
      if (d > 2600 && Math.abs(ex) < 0.5) inp.boost = 1;
      if (d < 900 && Math.abs(ex) > 0.6) inp.brake = 1;
      const off = Math.hypot(ex, ey), was = P.ammo + (W ? c.rounds[weapon] : 0);
      inp.gun = weapon === 'gun' && d < 1000 && off < 0.08;
      let go = false;
      if (weapon === 'missile' || weapon === 'sunlance') go = c.locked; else if (weapon === 'quartet') go = c.sp.locks > 0 && (c.sp.locks >= Math.min(4, c.alive + (surface ? 1 : 0)) || (c.lockedT = (c.lockedT ?? 0) + dt) > 1.2);
      else if (weapon === 'cinder') go = d < 1500 && off < 0.05; else if (weapon === 'millstone') go = !!c.drop.target; else if (weapon === 'noonfire') go = !!c.beam.near;
      if (go && c.fireMissile()) { presses++; c.lockedT = 0; }
      if (c.targetJammed) c.nextTarget();
      if (W && c.rounds[weapon] < W.burst) c.rounds[weapon] = W.carried; if (W && c.weapon !== 'special') c.setWeapon('special'); P.ammo = 60;
      void was;
    }
    const low = surface || low0 ? 130 : 500;
    if (flight.pos.y < low && flight.forward.y < 0.1) { inp.y = flight.up.y > 0 ? 1 : -1; inp.x = 0; }
    if (c.inbound > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < 1100) { P.flares = 3; c.flare(); break; }
    flight.update(dt, inp); if (flight.shift.lengthSq() > 0) c.shift(flight.shift); c.update(dt, inp, now); now += dt; secs += dt;
  }
  return { secs, presses, done: secs < MOST && !through, gone: great && !sunk ? 1 - great.health : 0, left: great ? 0 : c.enemies.filter(e => e.alive).length };
}
const mid = a => a.sort((x, y) => x - y)[a.length >> 1];
for (const level of levels) {
  console.log(`\n${level}: seconds to the kill (presses)\n${''.padEnd(12)}${weapons.map(w => w.padStart(12)).join('')}`);
  for (const enemy of enemies) {
    const row = weapons.map(w => {
      if (w === 'millstone' && !['cargo', 'escort', 'site', 'submarine', 'cruiser', 'station'].includes(enemy)) return '.'.padStart(12);
      const R = Array.from({ length: tries }, (_, i) => run(level, w, enemy, 31 + i * 17)), won = R.filter(r => r.done).length;
      return (won * 2 <= tries ? (R[0].gone > 0 ? `${(mid(R.map(r => r.gone)) * 100).toFixed(0)}% (${mid(R.map(r => r.presses))})` : `-  ${mid(R.map(r => r.left))} left`) : `${mid(R.map(r => r.secs)).toFixed(0)} (${mid(R.map(r => r.presses))})`).padStart(12);
    });
    console.log(enemy.padEnd(12) + row.join(''));
  }
}
