// Checks the arsenal in plain Node, no browser: the tables in src/weapon-data.js, then the real fight code
// (src/combat.js) flown with a stand-in sky and no drawing: kinds of enemy, difficulty, each special weapon, and
// whole fights at each level with the same simple pilot tools/sim.mjs uses.
// usage: node tools/weapontest.node.mjs [seconds of fight per level, default 240]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, MSL, EMSL, GUN, PLAYER_TARGET } from '../src/combat.js';
import { SPECIALS, KINDS, LEVELS, HIT, WAVE_MAX, armourOf, hitDamage, hitsToKill, waveMix, waveSize, waveWords } from '../src/weapon-data.js';

const DEG = Math.PI / 180, dt = 1 / 60;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
// The fight throws dice (who flares, who fires when). Here they are loaded, so a run can be repeated exactly.
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
seed(7);
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

// A fight with nothing to draw it: clear sky, no clouds.
function fight(level = 'normal') {
  const flight = new Flight({ pitch: 0 });
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0 };
  const jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() };
  const combat = new Combat({ jet, world, flight });
  const news = [];
  combat.onEvent = (name, a, b) => news.push([name, name === 'launch' ? (a.mine ? 'mine' : 'theirs') : a, b]);      // (missiles are reused: note whose it was now)
  combat.setEnabled(false);
  combat.setLevel(level);
  let now = 0;
  const step = (secs, input = still, each) => {
    for (let i = 0; i < secs * 60; i++) {
      flight.update(dt, combat.player.dead ? still : input);
      if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
      combat.update(dt, input, now);
      now += dt;
      each?.();
    }
  };
  // put an enemy at a place given as right, up, ahead of the player, flying the same way and holding its fire
  const place = (kind, x, y, z) => {
    const [e] = combat.spawn(1, { kind, hold: 999 });
    e.pos.set(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);
    e.fwd.copy(flight.forward); e.vel.copy(e.fwd).multiplyScalar(e.speed);
    e.cx = e.fwd.x; e.cz = e.fwd.z;          // (a heavy's line)
    return e;
  };
  return { flight, combat, news, step, place, count: name => news.filter(n => n[0] === name).length, get now() { return now; } };
}

// ---------------------------------------------------------------- the tables
{
  const names = Object.values(SPECIALS).map(w => w.name);
  check('five special weapons, each with a name of its own', names.length === 5 && new Set(names).size === 5, names.join(', '));
  check('one of each way of locking', ['multi', 'single', 'none'].every(l => Object.values(SPECIALS).some(w => w.lock === l)));
  for (const w of Object.values(SPECIALS)) check(`${w.name}: range, damage, reload and rounds are set`, w.range > 0 && w.damage > 0 && w.reload > 0 && w.carried > 0 && w.carried % w.burst === 0, `${w.range} m, ${w.damage} damage, ${w.reload} s, ${w.carried} carried`);
  check('the salvo locks four', SPECIALS.quartet.targets === 4);
  check('the long-range missile outreaches the standard one and hits harder', SPECIALS.sunlance.range > MSL.range * 1.5 && SPECIALS.sunlance.damage > MSL.damage && SPECIALS.sunlance.turn < MSL.turn);
  check('a full burst of rockets does more than any missile', SPECIALS.cinder.burst * SPECIALS.cinder.damage > SPECIALS.sunlance.damage * 2 && SPECIALS.cinder.range < MSL.range);

  check('four kinds of enemy', ['fighter', 'ace', 'heavy', 'drone'].every(k => KINDS[k] && KINDS[k].id === k));
  const f = KINDS.fighter;
  check('the fighter is the jet as it was', f.armour === 100 && f.speed === 1 && f.turn === 1 && f.size === 1 && f.fire === 1 && f.hold === 1 && f.fireRange === 3800 && Math.abs(f.fireCone - 15 * DEG) < 1e-9 && f.flareAt === 1500 && f.flareEvery === 0.35 && f.spoof === 0.3 && f.tint.every(c => c === 1));
  check('the ace is tougher, quicker, fires sooner, flares more and is worth more', KINDS.ace.armour > f.armour && KINDS.ace.speed > 1 && KINDS.ace.turn > 1 && KINDS.ace.fire < 1 && KINDS.ace.spoof > f.spoof && KINDS.ace.score > f.score);
  check('the heavy is big, slow and armoured', KINDS.heavy.size > 1.5 && KINDS.heavy.speed < 1 && KINDS.heavy.armour >= 3 * f.armour);
  check('the drone is small and weak', KINDS.drone.size < 0.7 && KINDS.drone.armour <= MSL.damage / 2);

  const n = LEVELS.normal;
  check('Normal changes nothing', n.missile === 1 && n.fire === 1 && n.inbound === 2 && n.hit === 1 && n.armour === 1 && hitDamage('normal') === 34 && HIT === 34 && armourOf('fighter', 'normal') === 100);
  check('Easy is kinder everywhere, Hard is harsher everywhere', ['missile', 'inbound', 'hit', 'armour'].every(k => LEVELS.easy[k] < n[k] && LEVELS.hard[k] > n[k]) && LEVELS.easy.fire > 1 && LEVELS.hard.fire < 1);
  check('hits to shoot the player down', Math.ceil(100 / hitDamage('easy')) === 5 && Math.ceil(100 / hitDamage('normal')) === 3 && Math.ceil(100 / hitDamage('hard')) === 2, `${hitDamage('easy')} / ${hitDamage('normal')} / ${hitDamage('hard')} damage a hit`);
  check('missiles to bring down a fighter', hitsToKill(MSL.damage, 'fighter', 'easy') === 1 && hitsToKill(MSL.damage, 'fighter', 'normal') === 2 && hitsToKill(MSL.damage, 'fighter', 'hard') === 2);
  const table = Object.keys(KINDS).map(k => `${k} ${['easy', 'normal', 'hard'].map(l => armourOf(k, l)).join('/')}`).join(', ');
  console.log('   armour, easy/normal/hard:', table);

  check('waves one and two are fighters only, as before', [1, 2].every(w => waveMix(w).length === 1 && waveMix(w)[0][0] === 'fighter' && waveSize(w) === 2 + w));
  let mixed = true, fits = true, seen = new Set();
  for (let w = 3; w <= 14; w++) {
    const mix = waveMix(w);
    if (mix.length < 2 || mix[0][0] !== 'fighter' || mix.some(g => g[1] < 1 || !Number.isInteger(g[1]) || !KINDS[g[0]])) mixed = false;
    if (waveSize(w) > 12) fits = false;
    for (const g of mix) seen.add(g[0]);
  }
  check('from the third wave on, every wave mixes kinds', mixed, [3, 4, 5, 6, 7, 8].map(w => `${w}: ${waveMix(w).map(g => g[1] + ' ' + g[0]).join(' + ')}`).join('; '));
  check('a mixed wave is announced in words', waveWords(5) === '4 fighters, 1 heavy, 2 drones' && waveWords(4) === '4 fighters, 1 ace', waveWords(7));
  check('every kind turns up, and no wave outgrows the pool', seen.size === 6 && fits && WAVE_MAX === 7);
}

// ---------------------------------------------------------------- kinds of enemy in the fight
{
  const F = fight('normal'), c = F.combat;
  const fighters = c.spawn(3);
  check('spawn(3) sends three fighters, numbers as before', fighters.length === 3 && fighters.every(e => e.kind === 'fighter' && e.hp === 100 && e.speed === 285 && e.size === 1 && e.turn >= 21 * DEG && e.turn <= 28 * DEG));
  const [ace] = c.spawn(1, { kind: 'ace' }), [heavy] = c.spawn(1, { kind: 'heavy' }), drones = c.spawn(6, { kind: 'drone' });
  check('spawn honours kind', ace.kind === 'ace' && ace.hp === 160 && heavy.kind === 'heavy' && heavy.hp === 300 && heavy.size > 1.5 && drones.length === 6 && drones.every(d => d.kind === 'drone' && d.hp === 30), `alive ${c.alive}`);
  check('an ace is quicker and turns harder', ace.speed > 285 && ace.turn > 28 * DEG * 1.2 * 0.75);
  check('an unknown kind is a fighter', c.spawn(1, { kind: 'zeppelin' })[0].kind === 'fighter');
  check('the pool holds a swarm', c.spawn(20, { kind: 'drone' }).length === 16 - 12 && c.alive === 16);
  c.reset();
  check('reset clears the sky', c.alive === 0 && c.enemies.every(e => e.kind === 'fighter'));
  // a heavy keeps to its line and does not shoot; a fighter comes round after the player
  const h = F.place('heavy', 0, 0, 3000); h.cooldown = 0;
  h.fwd.set(1, 0, 0).applyQuaternion(F.flight.quat); h.cx = h.fwd.x; h.cz = h.fwd.z;
  const line = h.fwd.clone();
  F.step(12);
  check('a heavy holds its course and its fire', h.alive && h.fwd.dot(line) > 0.9 && F.count('launch') === 0, `still ${(Math.acos(Math.min(1, h.fwd.dot(line))) / DEG).toFixed(0)} degrees off its line, ${Math.round(h.speed)} m/s`);
}
for (const [level, hp] of [['easy', 60], ['normal', 100], ['hard', 120]]) {
  const F = fight(level), c = F.combat;
  const [e] = c.spawn(1);
  c._hitPlayer();
  check(`${level}: fighter armour ${hp}, a hit costs the player ${hitDamage(level)}`, e.hp === hp && c.player.damage === hitDamage(level));
  const m = c._launch(e.pos, e.fwd, 300, PLAYER_TARGET, false);
  check(`${level}: enemy missiles turn at ${(m.turn / DEG).toFixed(0)} degrees a second`, Math.abs(m.turn - EMSL.turn * LEVELS[level].missile) < 1e-9);
}
{
  const F = fight('normal'), c = F.combat;
  c._hitPlayer(); c._hitPlayer();
  check('two hits on Normal: hurt, not down', !c.player.dead && F.count('down') === 0 && c.player.damage === 68);
  c._hitPlayer();
  check('the third sends the "down" news once', c.player.dead && F.count('down') === 1 && F.news.find(n => n[0] === 'down')[1] === 1);
}

// ---------------------------------------------------------------- the special weapons
{
  // Quartet: four drones ahead, one press, four missiles
  const F = fight('normal'), c = F.combat;
  const drones = [-300, -100, 100, 300].map(x => F.place('drone', x, 40, 2600));
  F.step(1.2);
  check('the standard missile locks one target only', c.locked && c.sp.locks === 0);
  c.setSpecial('quartet'); c.setWeapon('special'); c.sp.ready = 0;
  check('changing weapon starts the lock again', !c.locked);
  F.step(SPECIALS.quartet.time + 0.3);
  check('Quartet locks all four', c.sp.locks === 4 && drones.every(d => d.spLock >= 1), `locks ${c.sp.locks}, news ${F.count('multilock')}`);
  check('the fire control fires the selected weapon', c.fireMissile() === true && c.player.ammo === 60);
  F.step(0.5);
  const mine = c.missiles.filter(m => m.alive && m.mine);
  check('one missile for each locked jet', mine.length === 4 && new Set(mine.map(m => m.target)).size === 4 && mine.every(m => m.dmg === SPECIALS.quartet.damage), `rounds left ${c.rounds.quartet}`);
  check('four rounds used, and it must reload', c.rounds.quartet === 12 && c.fireSpecial() === false);
  F.step(5);
  check('the swarm is gone', drones.every(d => !d.alive) && c.player.kills === 4 && c.lastKill.kind === 'drone' && c.lastKill.score === 40, `kills ${c.player.kills}`);
  check('and each kill adds what it was worth to the score', c.player.score === 160, `score ${c.player.score}`);
  F.step(1);
  check('reloaded after six seconds; nothing locked, nothing fired', c.now >= c.sp.ready && c.fireSpecial() === false && c.rounds.quartet === 12);
}
{
  // Sunlance: a single jet 8 km out
  const F = fight('normal'), c = F.combat;
  const e = F.place('fighter', 0, 0, 8000);
  e.k = { ...KINDS.fighter, evade: false, flareAt: 0 };        // (this one does not dodge: the test is of the missile, not of luck)
  F.step(2.5);
  check('8 km is out of the standard missile\'s reach', !c.locked);
  c.setSpecial('sunlance'); c.setWeapon('special'); c.sp.ready = 0;
  F.step(SPECIALS.sunlance.time + 0.2);
  check('Sunlance locks it', c.locked);
  c.fireMissile(); F.step(0.1);
  const m = c.missiles.find(x => x.alive && x.mine);
  check('one fast missile on its way', !!m && m.target === e && m.max === 1500 && c.rounds.sunlance === 5);
  let t = 0; F.step(9, still, () => { if (e.alive) t += dt; });
  check('and one hit is enough for a fighter', !e.alive && c.lastKill.kind === 'fighter', `after ${t.toFixed(1)} s`);
}
{
  // Cinder: a burst of rockets into a heavy ahead (kept outside gun range, so the rockets do all the work)
  const F = fight('normal'), c = F.combat;
  const h = F.place('heavy', 0, 0, 1500);
  h.orbit = 0;          // (a heavy weaves, from wherever the dice start it: this one starts its weave on the line)
  c.setSpecial('cinder'); c.setWeapon('special'); c.sp.ready = 0;
  F.step(1);
  check('rockets do not lock', !c.locked && c.lock === 0);
  check('they fire without one', c.fireMissile() === true);
  F.step(0.6);
  check('six rockets leave on one press', c.rounds.cinder === 30, `rockets in the air ${c.missiles.filter(m => m.alive && m.prox > 0).length}`);
  F.step(2.4);
  check('most of the burst hits a heavy 1,500 m ahead', h.hp <= 300 - SPECIALS.cinder.damage * 4, `armour left ${h.hp} of 300, now ${Math.round(h.pos.distanceTo(F.flight.pos))} m off`);
  F.step(0.6);
  h.pos.set(0, 0, -1300).applyQuaternion(F.flight.quat).add(F.flight.pos);          // (its weave has carried it off the nose: back in front)
  c.fireMissile(); F.step(3);
  check('a second burst finishes it', !h.alive && c.lastKill.how === 'rocket' && c.lastKill.kind === 'heavy' && c.lastKill.score === 250, `rounds left ${c.rounds.cinder}`);
  // straight ahead means straight ahead: a jet well off the nose is not touched
  const F2 = fight('normal'), c2 = F2.combat, wide = F2.place('fighter', 260, 0, 900);
  c2.setSpecial('cinder'); c2.setWeapon('special'); c2.sp.ready = 0;
  c2.fireMissile(); F2.step(1.6);          // (long enough for the burst to go by; much longer and the jet may turn back across the gun)
  check('a jet 16 degrees off the nose is missed', wide.alive && wide.hp === 100, `armour ${wide.hp}`);
  c2.reset();
  check('a new sortie starts on the standard missile, fully armed', c2.weapon === 'standard' && c2.rounds.cinder === 36 && c2.special.id === 'cinder');
}

// ---------------------------------------------------------------- whole fights, with the stand-in pilot
function sortie(level, secs, special = null, dice = 1) {
  seed(dice);
  const F = fight(level), c = F.combat, f = F.flight, inp = { ...still };
  c.enabled = true; c.waveTimer = 0.1;
  if (special) c.setSpecial(special);
  const v = new THREE.Vector3();
  const taken = { hit: 0 };
  const pilot = () => {
    const t = c.target;
    inp.x = 0; inp.y = 0; inp.boost = 0; inp.brake = 0;
    if (t) {
      // steer by where the target sits from the cockpit: off to the right, push right; above the nose, pull
      v.copy(t.pos).sub(f.pos);
      const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / Math.max(d, 1))));
      inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
      if (d > 2600 && Math.abs(ex) < 0.5) inp.boost = 1;
      if (d < 900 && Math.abs(ex) > 0.6) inp.brake = 1;
      if (special) {
        // use the special weapon when it suits, the standard missile otherwise
        const W = c.special, ready = c.now >= c.sp.ready && c.rounds[W.id] > 0 && c.sp.burst === 0;
        let ahead = 0;          // jets the salvo could go after right now
        if (W.lock === 'multi') for (const e of c.enemies) if (e.alive && e.dist < W.range && v.copy(e.pos).sub(f.pos).normalize().dot(f.forward) > Math.cos(W.cone)) ahead++;
        const suits = W.lock === 'beam' ? d < 2400 && Math.abs(ex) < 0.15 : W.lock === 'none' ? d < 1300 && Math.abs(ex) < 0.2 : W.lock === 'single' ? d > 3500 : ahead >= 2;
        c.setWeapon(ready && suits ? 'special' : 'standard');
        if (c.weapon === 'special' && (W.lock === 'beam' ? !!c.beam.near : W.lock === 'none' ? Math.hypot(ex, ey) < 0.05 : W.lock === 'multi' ? c.sp.locks >= 2 : c.locked)) c.fireMissile();
      }
      if (c.weapon === 'standard' && c.locked) c.fireMissile();
    }
    if (f.pos.y < 500 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
    if (c.inbound > 0 && c.player.flares > 0) {
      for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
    }
  };
  for (let i = 0; i < secs * 60; i++) { pilot(); F.step(dt, inp); }
  return { level, special, kills: c.player.kills, losses: c.player.losses, wave: c.wave, hits: F.count('hit'), enemyShots: F.news.filter(n => n[0] === 'launch' && n[1] === 'theirs').length, specialShots: F.count('special'),
    left: c.alive, ships: c.shipsAlive, target: c.target ? `${c.target.kind} ${Math.round(c.target.dist)} m` : 'none', missiles: c.player.ammo, height: Math.round(f.pos.y) };          // (how it stood at the end, for when a sortie goes badly)
}
{
  const secs = +(process.argv[2] ?? 240), runs = 3;
  const total = {};
  for (const level of ['easy', 'normal', 'hard']) {
    const sum = { kills: 0, losses: 0, wave: 0, hits: 0, enemyShots: 0 };
    for (let k = 0; k < runs; k++) { const r = sortie(level, secs, null, k + 1); for (const key in sum) sum[key] += r[key]; }
    total[level] = sum;
    console.log(`   ${level}: ${runs} sorties of ${secs} s: ${JSON.stringify(sum)}`);
  }
  const n = total.normal;
  check('Normal: the stand-in pilot wins its fights', n.kills >= 8 * runs && n.kills > n.losses * 4 && n.wave >= 3 * runs, `${n.kills} kills for ${n.losses} losses, ${(n.wave / runs).toFixed(1)} waves a sortie`);
  check('Easy is easier than Hard', total.easy.kills > total.hard.kills && total.easy.hits * hitDamage('easy') < total.hard.hits * hitDamage('hard'), `kills ${total.easy.kills} / ${n.kills} / ${total.hard.kills}, damage taken ${total.easy.hits * hitDamage('easy')} / ${n.hits * 34} / ${total.hard.hits * hitDamage('hard')}`);
  for (const id of Object.keys(SPECIALS)) {
    if (SPECIALS[id].lock === 'ground') continue;          // (the bomb is no good against jets: tools/weaponnewtest.node.mjs)
    const r = sortie('normal', secs, id);
    check(`Normal with ${SPECIALS[id].name}: used, and the fight is still won`, r.specialShots > 0 && r.kills > r.losses * 3 && r.kills >= 8, JSON.stringify(r));
  }
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
