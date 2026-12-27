// Friends who fly hurt, call for help and watch over a landing (src/wingman.js), and the enemy's guns kept fair (src/gunfire.js), in plain Node.
import * as THREE from 'three';
import { setup, step, seed, pilot } from './pilotwatch.node.mjs';
import { coverBegins, coverStep, coverEnds } from '../src/wingman.js';
import { gunsWide, layFlak, newGunfire, GUNFIRE } from '../src/gunfire.js';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const dt = 1 / 60;

{ // hurt: how far round he comes in four seconds, and how fast, whole and at each stage
  const turn = hp => { seed(5); const F = setup('normal', [20000, 3000, 20000]), c = F.combat; const f = c.spawnFriends(1, { aircraft: 'sf26' })[0]; f.hp = f.maxHp * hp; f.home = false; let a = 0, w = f.fwd.clone(), v = 0;
    const g = new THREE.Vector3(); for (let i = 0; i < 240; i++) { c.now += dt; f.wound = 0; c._friend(f, 0); g.copy(f.pos); g.x += f.fwd.z * -3000; g.z += f.fwd.x * 3000; const r = c._friend; a += w.angleTo(f.fwd); w.copy(f.fwd); f.target = null; f.awayX = f.awayY = f.awayZ = 0; const q = FL(c, f, f.turn, 340); c._fly(f, g, q.rate, q.want, dt); v = f.speed; } return [a, v]; };
  const { flies } = await import('../src/wounded.js'), FL = flies;
  const whole = turn(1), black = turn(0.5), fire = turn(0.27);
  check('a hurt friend turns wider and flies slower, the more the worse', black[0] < whole[0] * 0.92 && fire[0] < black[0] * 0.92 && fire[1] < whole[1] - 20, [whole, black, fire].map(x => x.map(y => y.toFixed(2)).join('/')).join('  '));
}
{ // he says so once, stays near the player, and goes home as before
  seed(8); const F = setup('normal', [20000, 3000, 20000]), c = F.combat, f = c.spawnFriends(1, { aircraft: 'sf26' })[0]; step(F);
  c._hitFriend(f, 30); step(F); const one = c.news.filter(n => n[0] === 'friend:hurt').length; c._hitFriend(f, 40); step(F); step(F);
  check('badly hurt he says so, once', one === 0 && c.news.filter(n => n[0] === 'friend:hurt').length === 1 && f.wound === 2 && !f.home);
  const [far] = c.spawn(1, { kind: 'fighter', distance: 6000, bearing: 0 }); check('and takes on only what is near the player', c._friendPick(f) === null); far.pos.copy(c.player.pos).addScaledVector(c.player.fwd, 2500); check('(this near, he does)', c._friendPick(f) === far);
  c._hitFriend(f, 40); check('under a third he goes home', f.home);
}
{ // calls for help, and a player who turns to whoever is called
  let calls = 0, thanks = 0, secs = 0, stuck = 0;
  for (let k = 0; k < 26; k++) {
    seed(300 + k * 7); const F = setup(k % 2 ? 'easy' : 'normal', [20000, 3200, 20000]), c = F.combat; c._friendKind('sf26'); seed(900 + k); c.spawnFriends(k % 3 ? 1 : 2, { aircraft: 'sf26' }); seed(950 + k); c.spawn(5, { kind: 'fighter' });          // (dice thrown afresh: every mesh and paint made takes some for its name, and one more of them was another fight)
    for (let i = 0; i < 90 * 60 && c.alive > 0; i++) {
      const H = c.help; if (H.f && c.target !== H.e) { c.target = H.e; c.lock = 0; c.locked = false; c.picked = true; }
      pilot(F, k < 20 ? 'fight' : 'cruise'); if (c.player.damage > 60) c.player.damage = 0; step(F); secs += dt; if (H.f && !/^ON EMBER/.test(H.e.k.tag)) stuck++;
    }
    calls += c.news.filter(n => n[0] === 'friend:help').length; thanks += c.news.filter(n => n[0] === 'friend:thanks').length;
    for (const e of c.enemies) if (e.alive && !e.ship && c.help.e !== e && /^ON /.test(e.k.tag)) stuck++;
  }
  check('friends call for help now and then, not all the time', calls >= 2 && calls / (secs / 60) < 2, `${calls} calls in ${(secs / 60).toFixed(1)} minutes`);
  check('a player who turns to him gets him off', thanks >= 1, `${thanks} thanks`);
  check('the words on the box come off again', stuck === 0, `${stuck}`);
  // the player hits the one who chases him
  seed(3); const F = setup('normal', [20000, 3200, 20000]), c = F.combat, f = c.spawnFriends(1, { aircraft: 'sf26' })[0], [e] = c.spawn(1, { kind: 'fighter' }); step(F);
  const behind = () => { e.pos.copy(f.pos).addScaledVector(f.fwd, -900); e.fwd.copy(f.fwd); e.vel.copy(f.vel); e.prey = f; e.preyT = 9; e.mv = ''; };
  for (let i = 0; i < 200 && !c.help.f; i++) { behind(); step(F); }
  const was = c.help.f === f && e.k.tag === 'ON EMBER TWO'; c.target = e; c._hitEnemy(e, 10); for (let i = 0; i < 40; i++) step(F);
  check('shot at by the player he leaves the friend and turns on the player, and is thanked for', was && e.prey === null && !c.help.f && c.news.some(n => n[0] === 'friend:thanks') && e.k.tag !== 'ON EMBER TWO');
}
{ // overhead while the player lands
  seed(4); const F = setup('normal', [20000, 260, 20000]), c = F.combat, P = c.player, f = c.spawnFriends(1, { aircraft: 'sf26' })[0]; step(F);
  const W = { dx: 0, dz: -1, x: 20000, y: 30, z: 16000 }, A = { way: W, phase: 'air' };
  F.flight.pos.set(20000, 200, 19500); coverBegins(c, 'free'); let near = 1e9, low = 1e9, ahead = 0, n = 0;
  for (let i = 0; i < 40 * 60; i++) { c.now += dt; F.flight.pos.z -= 78 * dt; F.flight.pos.y = Math.max(34, 200 - i * 0.07); coverStep(c, dt, A); near = Math.min(near, f.pos.distanceTo(P.pos)); low = Math.min(low, f.pos.y); n++; if (f.pos.z < P.pos.z - 200) ahead++; }
  check('he circles ahead and above while the player comes in, never close', near > 130 && low > 120 && ahead / n > 0.55, `nearest ${near | 0} m, lowest ${low | 0} m, ahead ${Math.round(ahead / n * 100)}%`);
  A.phase = 'roll'; let by = 1e9, side = 0, top = 0, when = 0; let v = 78; for (let i = 0; i < 14 * 60; i++) { c.now += dt; v = Math.max(0, v - 6 * dt); F.flight.pos.z -= v * dt; coverStep(c, dt, A); const d = f.pos.distanceTo(P.pos); if (d < by) { by = d; when = i / 60; side = f.pos.y; } top = Math.max(top, f.pos.y); }
  check('and when the wheels are down comes over low and climbs away', by > 60 && by < 190 && when > 2 && when < 9 && side < 140 && top > 600, `past at ${by | 0} m after ${when.toFixed(1)} s, up to ${top | 0} m`);
  coverEnds(c); check('then he is back on the wing', f.pos.distanceTo(P.pos) < 300 && f.alive);
  c.reset(); check('a mission that had a friend a minute ago gets him back for it, and he is gone after', !!coverBegins(c, 'mission') && c.friendsAlive === 1 && !c.news.slice(-1).some(x => x[0] === 'friends') && (coverEnds(c), c.friendsAlive === 0));
}
{ // the guns: walked on, and no more than he can bear, from six guns at once at two hundred metres
  for (const lv of ['easy', 'normal', 'hard']) {
    let worst = 0, first = 0, worst30 = 0; const G = GUNFIRE[lv];
    for (let k = 0; k < 12; k++) {
      seed(50 + k); const F = setup(lv, [20000, 3000, 20000]), c = F.combat, P = c.player; c.setUpgrades?.(null); F.now = c.now = 20; const from = new THREE.Vector3(), log = [];
      for (let i = 0; i < 1800; i++) { const was = P.damage; from.copy(P.pos).addScaledVector(P.fwd, 250); from.y += 20; if (i % 6 === 0) for (let g = 0; g < 4; g++) c._foeRound(from, { gunSpeed: 850, gunRange: 1200, gunHit: 3, gunSpread: 0.03 }); step(F); log.push(P.damage - was); if (P.damage > 90) { P.damage = 0; c.gunfire.was = 0; } }
      let s = 0; for (let i = 0; i < log.length; i++) { s += Math.max(0, log[i]) - Math.max(0, log[i - 360] ?? 0); worst = Math.max(worst, s); if (i === 59) first = Math.max(first, s); } worst30 = Math.max(worst30, s);
    }
    check(`${lv}: forty rounds a second from 250 m: the first second is a warning, six seconds never take everything`, first <= G.most * 1.3 && worst <= (lv === 'hard' ? 80 : 52), `first second ${first}, worst six seconds ${worst}`);
  }
}
{ // on his last fifth the guns go wider still, but not on Hard
  const wide = (lv, hurt) => { const S = { ...newGunfire(), last: 9.9, seen: 9.9, was: hurt, told: 0 }; return gunsWide({ gunfire: S, level: { id: lv, hit: 1 }, now: 10, player: { damage: hurt }, toast() {}, emit() {} }, { gunSpread: 0.02, gunHit: 3 }, 600); };
  check('nearly gone, he is not finished by a stray round', wide('easy', 85) > 3 * wide('easy', 40) && wide('normal', 85) > 2 * wide('normal', 40) && wide('hard', 85) > 1.2 * wide('hard', 40) && wide('hard', 85) / wide('hard', 40) < wide('normal', 85) / wide('normal', 40), ['easy', 'normal', 'hard'].map(l => (wide(l, 85) / wide(l, 40)).toFixed(1)).join(' '));
}
{ // (without the account: 60, 123 and 191 in six seconds) flak, under the same account: the first bursts are seen and not felt, a battery of eight cannot take him apart, and it does not finish him
  for (const lv of ['easy', 'normal', 'hard']) {
    let worst = 0, first = 0, all = 0; const k = { flakHit: 8, flakNear: 55, flakEvery: 1.1 }, L = { easy: 1.5, normal: 1, hard: 0.7 }[lv];
    for (let r = 0; r < 10; r++) {
      seed(70 + r); const F = setup(lv, [20000, 3000, 20000]), c = F.combat, P = c.player; c.setUpgrades?.(null); F.now = c.now = 20; const log = [];
      for (let i = 0; i < 2400; i++) { const was = P.damage; if (i % Math.round(66 * L / 8) === 0) { const b = c.flak.find(x => x.t <= 0); if (b) layFlak(c, b, P, k, 900, 71); } step(F); log.push(Math.max(0, P.damage - was)); if (P.damage > 78) { P.damage = 0; c.gunfire.was = 0; } }
      let s = 0; for (let i = 0; i < log.length; i++) { s += log[i] - (log[i - 360] ?? 0); worst = Math.max(worst, s); all += log[i]; if (i === 90) first = Math.max(first, s); }
    }
    check(`${lv}: eight guns' flak at a jet that never turns: a warning first, and never everything in six seconds`, first <= 8 && worst <= { easy: 34, normal: 50, hard: 80 }[lv] && all > 60, `first second and a half ${first}, worst six seconds ${worst}, ${Math.round(all / 400 * 60)} a minute`);
  }
  const hits = (lv, hurt) => { seed(5); let n = 0; const b = { pos: new THREE.Vector3() }, P = { damage: hurt, pos: new THREE.Vector3(0, 900, 0), vel: new THREE.Vector3() }, C = { gunfire: { ...newGunfire(), burst: 9.9, seen: 9.9, was: hurt }, level: { id: lv, hit: 1 }, now: 10, player: P, toast() {}, emit() {} }; for (let i = 0; i < 400; i++) { C.gunfire.up = 0; layFlak(C, b, P, { flakHit: 8, flakNear: 55 }, 900, 71); if (b.pos.distanceTo(P.pos) < 54.9) n++; } return n; };
  check('on his last fifth flak keeps its distance on Easy, and mostly on Normal; a little on Hard', hits('easy', 85) === 0 && hits('normal', 85) < hits('normal', 40) * 0.6 && hits('hard', 85) < hits('hard', 40) && hits('hard', 85) > hits('normal', 85), ['easy', 'normal', 'hard'].map(l => `${hits(l, 40)} to ${hits(l, 85)}`).join(', '));
}
{ // the ninth wave of free flight: a pair with names, and two fighters
  const { duoDue } = await import('../src/pairs.js');
  seed(9); const F = setup('normal', [3000, 3000, 3000]), c = F.combat; c.enabled = true; c.wave = 8; c.waveTimer = 0; step(F);
  const E = c.enemies.filter(e => e.alive && !e.ship), A = E.filter(e => e.ace), w = c.news.find(n => n[0] === 'wave');
  check('wave nine: two named aces who are each other\'s partner, and two fighters', c.wave === 9 && A.length === 2 && A[0].mate === A[1] && A[1].mate === A[0] && E.filter(e => e.kind === 'fighter').length === 2 && w?.[2] === E.length, c.toasts?.at(-1));
  check('and none of it before the ninth, or on a great ship\'s wave', [...Array(60).keys()].filter(duoDue).every(n => n >= 9 && (n % 10 !== 0) && (n % 13 !== 0)) && !duoDue(6));
  let hunts = 0; for (let i = 0; i < 100 * 60 && c.alive; i++) { pilot(F, 'fight'); c.player.damage = 0; c.waveTimer = 99; step(F); }
  hunts = c.news.filter(n => n[0] === 'pair:hunt').length; check('they work together', hunts > 0, `${hunts} times one came in from the side`);
}
console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
