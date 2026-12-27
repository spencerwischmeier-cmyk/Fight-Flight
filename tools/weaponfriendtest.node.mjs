// Checks round five's friends, rails and gun in plain Node, no browser: friendly aircraft drawn from the flyable
// aircraft's far-off shapes, flying formation, picking targets, firing real missiles and guns, hit by the enemy
// (never by the player), driven home and shot down; the news each rail sends; the gun's tracer, flash and heat.
// usage: node tools/weaponfriendtest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, GUN, MSL } from '../src/combat.js';
import { HIT } from '../src/weapon-data.js';

const DEG = Math.PI / 180, dt = 1 / 60;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
// (the fight throws dice: loaded here, so a run can be repeated exactly)
let n = 23; Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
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
  const draw = () => { camera.position.copy(flight.pos).addScaledVector(flight.forward, -20); camera.lookAt(flight.pos); camera.updateMatrixWorld(); combat.prepare(camera); };
  const at = (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);      // right, up, ahead of the player
  const place = (kind, x, y, z, turn = 0) => {
    const [e] = combat.spawn(1, { kind, hold: 999 });
    e.pos.copy(at(x, y, z));
    e.fwd.copy(flight.forward).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn * DEG); e.vel.copy(e.fwd).multiplyScalar(e.speed);
    e.cx = e.fwd.x; e.cz = e.fwd.z;
    return e;
  };
  const local = p => p.clone().sub(flight.pos).applyQuaternion(flight.quat.clone().invert());
  for (let i = 0; i < 7; i++) draw();
  return { flight, combat, world, news, step, draw, at, place, local, count: name => news.filter(x => x[0] === name).length, of: name => news.filter(x => x[0] === name), get now() { return now; } };
}

// ---------------------------------------------------------------- a wingman: drawn, in formation
{
  const F = fight(), c = F.combat;
  F.step(0.2);
  const [w] = c.spawnFriends(1);
  check('a friend is sent: it is its own thing, never one of the enemy', !!w && w.friend === true && w.alive && w.name === 'Ember Two' && !c.enemies.includes(w) && c.alive === 0 && c.friendsAlive === 1 && F.count('friends') === 1);
  const K = c.friendMesh[w.aircraft];
  check('drawn from the flyable aircraft\'s far-off shape, in one mesh a kind', K && K.mesh.isInstancedMesh && K.triangles > 100 && K.triangles < 2500 && K.mesh.geometry.attributes.color && c.jetMeshes.includes(K.mesh), `${w.aircraft}: ${K?.triangles} triangles`);
  F.step(0.1); F.draw();
  check('it is in the picture', K.mesh.count === 1 && K.mesh.visible);
  F.step(8);
  const l = F.local(w.pos);
  check('with nothing to fight it keeps station on the player\'s wing', Math.abs(l.x - w.wingX) < 40 && Math.abs(l.z - w.wingZ) < 60 && Math.abs(l.y) < 40 && Math.abs(w.speed - c.player.speed) < 25, `${l.x.toFixed(0)} m right, ${l.z.toFixed(0)} m behind, ${l.y.toFixed(0)} m up; ${w.speed.toFixed(0)} against ${c.player.speed.toFixed(0)} m/s`);
  // the player turns: it comes round with them, banked
  let bank = 0;
  F.step(6, () => { bank = Math.max(bank, Math.abs(w.bank)); }, { ...still, x: 0.6, y: 0.5 });
  F.step(6);
  const far = w.pos.distanceTo(c.player.pos);
  check('it comes round with the player, banked for the turn', bank > 0.3 && far < 900, `banked ${(bank / DEG).toFixed(0)} degrees, ${far.toFixed(0)} m off afterwards`);
  // the player's own fire does nothing to it
  const hp = w.hp, mine = c.player.kills;
  w.pos.copy(F.at(0, 0, 300)); w.fwd.copy(F.flight.forward); w.vel.copy(w.fwd).multiplyScalar(w.speed);
  F.step(1.5, () => { w.pos.copy(F.at(0, 0, 300)); }, { ...still, gun: true });
  c.fireMissile(); F.step(2, () => { w.pos.copy(F.at(0, 0, 300)); });
  check('the player\'s gun and missiles pass it by', w.hp === hp && w.alive && c.player.kills === mine);
  c.removeFriend(w); F.draw();
  check('removed: gone from the sky and the picture', !w.alive && K.mesh.count === 0 && c.friendsAlive === 0);
  const kinds = ['vg31', 'fs17', 'bw52', 'aj8', 'cj3', 'tb12'].map(id => c._friendKind(id));
  check('the six new aircraft each have a friendly shape of their own, 500 to 900 triangles', kinds.every((K, i) => K && K.id === ['vg31', 'fs17', 'bw52', 'aj8', 'cj3', 'tb12'][i] && K.triangles >= 500 && K.triangles <= 900 && K.anchors.nozzles.length >= 1 && K.anchors.wingtips.length === 2), kinds.map(K => `${K?.id} ${K?.triangles}`).join(', '));
  const heavy = ['dl9', 'st44'].map(id => c._friendKind(id));
  check('no friend is drawn with more than 3,000 triangles (one with no far-off shape yet flies as the first jet)', heavy.every(K => K && K.triangles <= 3000) && Object.values(c.friendMesh).every(K => !K || K.triangles <= 3000), heavy.map(K => `${K?.id} ${K?.triangles}`).join(', '));
  const all = c.spawnFriends(6, { aircraft: 'no-such-aircraft' });
  check('four at most; an aircraft that cannot be built is flown as the first jet', all.length === 4 && all.every(f => f.alive && f.mesh) && new Set(all.map(f => f.name)).size === 4, all.map(f => f.name + ' ' + f.aircraft).join(', '));
}

// ---------------------------------------------------------------- a friend fights
{
  const F = fight(), c = F.combat;
  F.step(0.2);
  const [w] = c.spawnFriends(1, { hold: 0 });
  const e = F.place('fighter', 150, 0, 2400);
  const hp0 = e.hp;
  let shots = 0, rounds = 0;
  F.step(14, () => { shots = Math.max(shots, c.missiles.filter(m => m.alive && m.by === w).length); rounds += c.tracers.items.filter(t => t.alive && t.by === w && t.age < dt * 1.5).length; });
  check('it picks an enemy for itself and fires a real missile at it', F.count('friend:launch') >= 1 && shots >= 1 && (w.target === e || !e.alive), `${F.count('friend:launch')} launched; enemy armour ${e.hp} of ${hp0}`);
  check('the player hears no launch warning and no "Miss" for it', F.count('launch') === 0 && F.count('miss') === 0 && F.count('evaded') === 0);
  // finish it by the friend's hand
  const kills = c.player.kills, score = c.player.score;
  if (e.alive) c._hitEnemy(e, 999, 'missile', w);
  const k = F.of('kill').at(-1), fk = F.of('friend:kill').at(-1);
  check('its kill is its own: the news says so, and the player\'s count and score stay', !e.alive && k && k[2] === 'friend' && k[3] === e && fk && fk[1] === w && fk[2] === e && w.kills === 1 && c.player.kills === kills && c.player.score === score && c.lastKill.how === 'friend');
}

// ---------------------------------------------------------------- the enemy goes for a friend
{
  const F = fight(), c = F.combat;
  F.step(0.2);
  const [w] = c.spawnFriends(1, { bearing: 0, distance: 1300, hold: 999 });
  const [e] = c.spawn(1, { kind: 'fighter', bearing: 0, distance: 4200, hold: 0.5 });
  e.cooldown = 1;          // (ready to fire as soon as it is placed: the dice are not asked how long it waits)
  // (round 7: who it goes for is shared out by weights and the dice, so the share is counted first, and then the
  // dice are taken out of it: it is held on the friend to see that it fires at what it has chosen)
  let took = 0;
  for (let i = 0; i < 400; i++) if (c._prey(e, e.pos.distanceTo(c.player.pos)) === w) took++;
  check('an enemy jet shares its attention: a friend nearer to it and in front of it is taken some of the time, not always', took > 60 && took < 300, `${took} of 400`);
  w.pos.copy(e.pos).addScaledVector(e.fwd, -6000);          // the same friend far behind the enemy's tail
  let far = 0;
  for (let i = 0; i < 400; i++) if (c._prey(e, e.pos.distanceTo(c.player.pos)) === w) far++;
  check('one far behind it is taken much less often', far < took * 0.6, `${far} of 400 against ${took}`);
  w.pos.copy(c.player.pos).addScaledVector(c.player.fwd, 1300);
  let after = 0, prey = false;
  F.step(12, () => { e.prey = w; e.preyT = 9; after = Math.max(after, c._after(w)); prey ||= e.prey === w; });
  check('an enemy jet that takes a friend for its target fires at it, and not at the player', prey && after >= 1 && c.inbound === 0 && F.count('launch') === 0, `${after} after the friend, ${c.inbound} after the player`);
  for (const m of c.missiles) if (m.alive) c._end(m);
  w.hp = w.maxHp;
  const dmg = c.player.damage, hits = F.count('friend:hit');
  c._hitFriend(w, HIT);
  check('a hit takes armour off the friend, not the player', w.hp === w.maxHp - HIT && c.player.damage === dmg && F.count('friend:hit') === hits + 1);
  F.step(0.2);
  c._hitFriend(w, HIT); c._hitFriend(w, HIT); F.step(0.2);
  check('hit hard, it turns for home (and smokes black)', w.alive && w.home && F.count('friend:home') === 1 && w.trailLv >= 2 && w.target === null);
  const d0 = w.pos.distanceTo(c.player.pos);
  for (let i = 0; i < 36 && w.alive && w.pos.distanceTo(c.player.pos) < d0 + 700; i++) F.step(0.5);      // (not so long that he is home and out of it. Which way home lies, against the player's own way, is the dice's: at first they may fly side by side)
  check('it leaves the fight', w.pos.distanceTo(c.player.pos) > d0 + 600, `${d0.toFixed(0)} m, then ${w.pos.distanceTo(c.player.pos).toFixed(0)} m`);
  c._hitFriend(w, 999);
  check('shot down: the news, and it falls as any jet does', !w.alive && w.fall > 0 && F.count('friend:down') === 1 && F.count('down') === 0);
  F.step(23); F.draw();          // (it may burn all the way down: src/ends.js)
  check('it breaks up and is gone', w.fall === 0 && F.count('breakup') >= 1 && c.friendMesh[w.aircraft].mesh.count === 0);
  c.spawnFriends(2); c.reset();
  check('reset clears the friends away', c.friendsAlive === 0);
}

// ---------------------------------------------------------------- a whole fight with a wingman
{
  const F = fight(), c = F.combat;
  c.setEnabled(true); c.convoys = false;
  F.step(0.2);
  let w = c.spawnFriends(1)[0], bad = 0, sent = 1, far = 0, launches = 0, at = 0;
  const heard = c.onEvent;
  c.onEvent = (name, a, b, x) => { if (name === 'friend:launch') { if (a.by) launches++; else at++; } heard(name, a, b, x); };
  const pilot = { ...still };
  F.step(240, () => {
    // (the player flies a wide lazy turn and never fires: whatever is shot down is the wingman's)
    pilot.x = Math.sin(F.now * 0.2) * 0.5; pilot.y = 0.15;
    for (const f of c.friends) if (f.alive && !(Number.isFinite(f.pos.x + f.pos.y + f.pos.z + f.speed + f.bank) && f.pos.y > 30)) bad++;
    if (w.alive && !w.home) far = Math.max(far, w.dist);
    if (c.friendsAlive === 0 && F.now % 20 < dt) { w = c.spawnFriends(1, { bearing: 170, distance: 2600 })[0]; sent++; }
  }, pilot);
  const fk = F.count('friend:kill');
  check('four minutes of free flight with a wingman: it fights, and nothing goes wrong', bad === 0 && launches >= 3 && fk >= 1 && c.player.kills === 0 && c.wave >= 1, `${launches} missiles fired, ${fk} kills, ${at} missiles sent after it, ${F.count('friend:home')} sent home, ${F.count('friend:down')} shot down, ${sent} wingmen in all, wave ${c.wave}, player hit ${c.player.damage}% lost ${c.player.losses}, furthest ${far.toFixed(0)} m`);
}

// ---------------------------------------------------------------- aces in pairs
{
  const F = fight(), c = F.combat;
  F.step(0.2);
  const [a, b, d] = c.spawn(3, { kind: 'ace', bearing: 0, distance: 2600, hold: 6 });
  const [f1] = c.spawn(2, { kind: 'fighter', bearing: 40, distance: 5000, hold: 99 });
  check('aces sent together are partners, two by two; fighters are not', a.mate === b && b.mate === a && d.mate === null && !f1.mate);
  // the player locks one: its partner, dead ahead (where an ace alone holds its fire), comes in and fires
  a.pos.copy(F.at(0, 0, 2400)); b.pos.copy(F.at(300, 0, 2400)); d.pos.copy(F.at(-9000, 0, 9000));
  for (const e of [a, b]) { e.fwd.copy(F.flight.forward).negate(); e.vel.copy(e.fwd).multiplyScalar(e.speed); e.jinkT = 99; }
  const cool = b.cooldown;
  c.target = a; c.picked = true; c.lock = 0.6;
  let covered = 0;
  F.step(3, () => { c.target = a; c.lock = Math.max(c.lock, 0.6); c.locked = false; if (c.inbound > 0) covered++; });
  check('with the player locking one, its partner covers it: ready twice as soon, and it fires from dead ahead', b.cooldown < cool - 5 || covered > 0, `partner's wait ${cool.toFixed(1)} s, now ${b.cooldown.toFixed(1)} s; ${c.inbound} missiles inbound`);
  c._hitEnemy(a, 999);
  F.step(0.5);
  check('one shot down: the other fights on alone', !a.alive && b.alive && c.alive >= 1);
}

// ---------------------------------------------------------------- rails
{
  const rails = [[3.4, -0.7, 0.6], [-3.4, -0.7, 0.6], [2.2, -0.7, 0.9], [-2.2, -0.7, 0.9]];
  const F = fight({ anchors: { rails, gun: [0.6, 0.1, -7] } }), c = F.combat, P = c.player;
  F.step(0.2);
  check('every rail starts loaded', P.loaded.length === 4 && P.loaded.every(Boolean), JSON.stringify(P.loaded));
  c.fireMissile(); F.step(0.05);
  const r = F.of('rail');
  check('a missile leaving sends the rail and the kind, and that rail is empty', r.length === 1 && r[0][1] === 0 && r[0][2] === 'standard' && P.loaded[0] === false && P.loaded[1] === true);
  c.fireMissile(); F.step(MSL.reload + 0.3);
  check('rails are loaded again when their time is up, with the news', P.loaded.every(Boolean) && F.count('rail:load') >= 2 && F.of('rail')[1][1] === 1);
  P.ammo = 2; F.step(0.05);
  check('never more loaded rails than missiles left', P.loaded.filter(Boolean).length === 2, JSON.stringify(P.loaded));
  P.ammo = 60; c.setSpecial('cinder'); c.setWeapon('special'); F.step(1.2);
  const before = F.count('rail'); c.fireMissile(); F.step(0.6);
  check('rockets say which rail and their own name, and take no missile off it', F.count('rail') === before + 6 && F.of('rail').at(-1)[2] === 'cinder' && P.loaded.every(Boolean));
}

// ---------------------------------------------------------------- the gun
{
  const F = fight({ anchors: { rails: [], gun: [0.6, 0.1, -7] } }), c = F.combat;
  F.step(0.2);
  let fired = 0, seen = 0, flash = 0;
  F.step(1, () => { for (const t of c.tracers.items) if (t.alive && !t.foe && t.age < dt * 1.5) { fired++; if (!t.dim) seen++; } F.draw(); flash += c.gunFlash; }, { ...still, gun: true });
  check('one round in three is a tracer', fired >= 15 && seen === Math.floor(fired / 3), `${fired} rounds, ${seen} tracers`);
  check('the muzzle flashes at the aircraft\'s own gun', flash >= fired && flash < 60 && Math.abs(c.gunAt.x - 0.6) < 1e-6 && Math.abs(c.gunAt.z + 7) < 1e-6, `lit in ${flash} frames of 60`);
  const warm1 = c.gunWarm;
  F.step(2, null, { ...still, gun: true });
  const warm3 = c.gunWarm;
  F.step(4);
  check('a long burst heats the barrel, and it cools afterwards', warm1 > 0.2 && warm3 > 0.9 && c.gunWarm < 0.05, `${warm1.toFixed(2)} after 1 s, ${warm3.toFixed(2)} after 3 s, ${c.gunWarm.toFixed(2)} 4 s later`);
  // where rounds strike
  const e = F.place('heavy', 0, 0, 300);
  let sparks = 0;
  F.step(0.8, () => { sparks = Math.max(sparks, c.parts.filter(p => p.alive && p.kind === 'glint').length); }, { ...still, gun: true });
  check('rounds that strike throw sparks and a flash', e.hp < e.maxHp && sparks >= 3 && F.count('gunhit') >= 1, `${sparks} sparks at once`);
  // a bigger gun: slower and heavier
  c.setUpgrades(null, { id: 'aj8', gun: 1.6 });
  let big = 0;
  F.step(2, () => { for (const t of c.tracers.items) if (t.alive && !t.foe && t.age < dt * 1.5) big++; }, { ...still, gun: true });
  const lone = c.tracers.items.find(t => t.alive && !t.foe);
  check('a bigger gun fires slower, heavier rounds (the same armour a second as its number says)', Math.abs(c.gunWeight - 1.252) < 1e-9 && Math.abs(big / (fired * 2) - 1 / 1.252) < 0.06 && lone && lone.fat === 1.5 && Math.abs(lone.dmg - GUN.damage * 1.6 * 1.252) < 1e-6, `${big} rounds in 2 s against ${fired * 2}; ${lone?.dmg.toFixed(1)} a round against ${GUN.damage}`);
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
