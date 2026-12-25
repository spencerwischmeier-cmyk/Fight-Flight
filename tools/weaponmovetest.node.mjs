// Checks round ten's enemies in plain Node, no browser: the jammer (what it hides, whom it runs behind), the gunship
// (its armour, its guns' blind side, what it hunts), the moves the fighters and aces fly (src/pilots.js), and that all
// this does not make fights drag on.
// usage: node tools/weaponmovetest.node.mjs            the checks
//        node tools/weaponmovetest.node.mjs time [src] only how long waves take, with the game in `src` (another copy, to compare)
import * as THREE from 'three';
const SRC = process.argv[2] === 'time' && process.argv[3] ? process.argv[3] : new URL('../src', import.meta.url).pathname;
const { Flight } = await import(`${SRC}/flight.js`);
const { Combat, PLAYER_TARGET } = await import(`${SRC}/combat.js`);
const { KINDS, SPECIALS } = await import(`${SRC}/weapon-data.js`);
const DEG = Math.PI / 180, dt = 1 / 60;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
let n = 5; const seed = k => { n = k * 7919; };
Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

function fight(level = 'normal') {
  const flight = new Flight({ pitch: 0 });
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
  const news = [], toasts = [];
  combat.onEvent = (name, a, b) => news.push([name, a, b]);
  combat.onToast = t => toasts.push(t);
  combat.setLevel(level); combat.setEnabled(false);
  let now = 0;
  const camera = new THREE.PerspectiveCamera(60, 2, 1, 60000);
  const step = (secs, each, input = still) => {
    for (let i = 0; i < Math.round(secs * 60); i++) {
      flight.update(dt, combat.player.dead ? still : input);
      if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
      combat.update(dt, input, now); now += dt; each?.();
    }
  };
  const draw = () => { camera.position.copy(flight.pos).addScaledVector(flight.forward, -20); camera.lookAt(flight.pos); camera.updateMatrixWorld(); combat.prepare(camera); };
  const at = (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);
  // an enemy at right, up, ahead of the player, flying `turn` degrees off the player's heading
  const place = (kind, x, y, z, turn = 0, opts = {}) => {
    const [e] = combat.spawn(1, { kind, hold: 999, ...opts });
    e.pos.copy(at(x, y, z)); e.fwd.set(0, 0, -1).applyQuaternion(flight.quat).applyAxisAngle(new THREE.Vector3(0, 1, 0), -turn * DEG).normalize();
    e.vel.copy(e.fwd).multiplyScalar(e.speed); e.quat.setFromUnitVectors(new THREE.Vector3(0, 0, -1), e.fwd);
    return e;
  };
  return { flight, combat, news, toasts, step, draw, at, place, get now() { return now; } };
}

// A stand-in pilot for whole fights: it flies at its target, shoots when locked, flares and breaks when shot at.
const v = new THREE.Vector3();
function pilot(F, inp) {
  const c = F.combat, f = F.flight, t = c.target;
  inp.x = 0; inp.y = 0; inp.boost = 0; inp.brake = 0; inp.gun = false;
  if (t) {
    v.copy(t.pos).sub(f.pos);
    const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / Math.max(d, 1))));
    inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
    if (d > 2600 && Math.abs(ex) < 0.5) inp.boost = 1;
    if (d < 900 && Math.abs(ex) > 0.6) inp.brake = 1;
    inp.gun = d < 1000 && Math.hypot(ex, ey) < 0.12;
    if (c.locked) c.fireMissile();
    if (c.targetJammed) c.nextTarget();
  }
  if (f.pos.y < 500 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
  if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
}
// How long that pilot takes to clear one wave of a given make-up (seconds; 240 if it never does), and the hits taken.
function wave(level, mix, dice) {
  seed(dice);
  const F = fight(level), c = F.combat, inp = { ...still };
  let secs = 0, hits = 0;
  for (const [kind, k] of mix) c.spawn(k, { kind });
  while (c.alive > 0 && secs < 240) { pilot(F, inp); F.step(dt, null, inp); secs += dt; }
  hits = F.news.filter(x => x[0] === 'hit').length;
  return { secs, hits, lost: c.player.losses, moves: F.news.filter(x => x[0] === 'enemyMove').map(x => x[2]) };
}
const MIXES = [[['fighter', 4]], [['fighter', 5]], [['fighter', 4], ['ace', 1]], [['ace', 2], ['fighter', 2]]];
function times(level, runs = 8) {
  let secs = 0, hits = 0, lost = 0, k = 0; const moves = {};
  for (const mix of MIXES) for (let i = 0; i < runs; i++) { const r = wave(level, mix, 100 + i * 13 + k); secs += r.secs; hits += r.hits; lost += r.lost; k++; for (const m of r.moves) moves[m] = (moves[m] ?? 0) + 1; }
  return { level, secs: secs / k, hits: hits / k, lost, moves };
}
if (process.argv[2] === 'time') { for (const l of ['easy', 'normal', 'hard']) { const r = times(l, 12); console.log(l, r.secs.toFixed(1), 's a wave,', r.hits.toFixed(2), 'hits a wave, lost', r.lost, JSON.stringify(r.moves)); } process.exit(0); }

// ---------------------------------------------------------------- the jammer
for (const level of ['easy', 'normal', 'hard']) {
  seed(3);
  const F = fight(level), c = F.combat, see = { easy: 2000, normal: 1500, hard: 1200 }[level];
  const hid = F.place('fighter', 0, 0, 2900), jam = F.place('jammer', 300, 60, 3900);
  F.step(0.3); c.target = hid; c.lock = 0;
  let locked = false;
  const hold = () => { hid.pos.copy(F.at(0, 0, 2900)); hid.vel.copy(F.combat.player.vel); jam.pos.copy(F.at(300, 60, 3900)); jam.vel.copy(F.combat.player.vel); if (c.locked) locked = true; };
  F.step(3, hold);
  check(`${level}: a jet beside a jammer cannot be locked from 2,900 m, and the fight says so`, !locked && c.targetJammed && hid.jammed && c.jammer === jam && F.news.some(x => x[0] === 'jam' && x[1] === jam));
  c.nextTarget();
  F.step(1.6, hold);
  check(`${level}: the next target is the jammer, and it can be locked from 3,900 m`, c.target === jam && c.locked);
  c.target = hid; c.lock = 0; c.locked = false; locked = false;
  F.step(1.6, () => { hold(); hid.pos.copy(F.at(0, 0, see - 200)); });
  check(`${level}: inside ${see} m the hidden jet can be locked`, locked);
  c._kill(jam); F.news.length = 0; locked = false; c.lock = 0; c.locked = false;
  F.step(1.6, () => { hid.pos.copy(F.at(0, 0, 2900)); if (c.locked) locked = true; });
  check(`${level}: with the jammer down it can be locked again`, locked && !hid.jammed && c.jammer === null);
}
{
  // Quartet is blinded by it too
  const F = fight(), c = F.combat, a = F.place('fighter', -200, 0, 2600), b = F.place('fighter', 200, 0, 2600), j = F.place('jammer', 0, 0, 6500);
  c.setSpecial('quartet'); c.setWeapon('special');
  const hold = () => { a.pos.copy(F.at(-200, 0, 2600)); b.pos.copy(F.at(200, 0, 2600)); j.pos.copy(F.at(0, 0, 6500)); };
  F.step(1.5, hold);
  check('the four-at-once lock is blinded as well', a.spLock === 0 && b.spLock === 0);
  { const T = fight(), t = T.combat, fs = [0, 1, 2].map(i => T.place('fighter', i * 300, 0, 3000)), jj = T.place('jammer', 0, 0, 5000); T.step(0.4); t.target = fs[0]; T.step(0.05); const seen = new Set(); for (let i = 0; i < 5; i++) { t.nextTarget(); seen.add(t.target); T.step(0.05); } check('and pressing on from the jammer goes through all the others', seen.has(jj) && fs.every(f => seen.has(f)), `${seen.size} seen`); }
  // it keeps its friends between itself and the player
  let good = 0, all = 0;
  for (let k = 0; k < 6; k++) {
    seed(40 + k);
    const G = fight(), g = G.combat; g.spawn(4, { kind: 'fighter', hold: 999 }); const [jm] = g.spawn(1, { kind: 'jammer' });
    G.step(20, () => { if (!jm.alive) return; let d = 0, m = 0; for (const e of g.enemies) if (e.alive && e !== jm) { d += e.dist; m++; } if (m) { all++; if (jm.dist > d / m) good++; } });
  }
  check('it stays behind its escorts', good > all * 0.85, `${Math.round(good / all * 100)}% of the time further off than they are`);
  // alone it runs, and can be caught
  seed(9);
  const H = fight(), h = H.combat; h.spawn(1, { kind: 'jammer', distance: 5000 }); const inp = { ...still }; let t = 0;
  while (h.alive && t < 120) { pilot(H, inp); H.step(dt, null, inp); t += dt; }
  check('alone it runs, and is caught', !h.alive, `${t.toFixed(0)} s`);
}
// ---------------------------------------------------------------- the gunship
{
  const hit = (up) => { const F = fight(), c = F.combat, g = F.place('gunship', 0, 0, 800); g.quat.identity(); const was = g.hp; c._hitEnemy(g, 100 * c._side(g, new THREE.Vector3(0, up, -1).normalize())); return [was - g.hp, F.toasts.join()]; };
  const below = hit(0.7), level = hit(0), above = hit(-0.7);
  check('its belly is armour, its back is thin', below[0] === 30 && level[0] === 100 && above[0] === 170 && /above/.test(below[1]), `${below[0]} ${level[0]} ${above[0]}`);
  // who gets shot at: from the side and a little above, tracer and flak; from right on top, nothing
  const fire = (x, y, z) => {
    seed(2); const F = fight(), c = F.combat, g = F.place('gunship', 0, 0, 0); let flak = 0;
    const real = c._burst.bind(c); c._burst = b => { flak++; real(b); };
    let rounds = 0; const fr = c._foeRound.bind(c); c._foeRound = (...a) => { rounds++; fr(...a); };
    F.step(8, () => { g.pos.copy(F.flight.pos).sub(new THREE.Vector3(x, y, z)); g.fwd.set(0, 0, -1); g.quat.identity(); });
    return [rounds, flak];
  };
  const side = fire(1200, 350, 0), top = fire(200, 1300, 200), under = fire(300, -900, 0);
  check('it fires to the sides and upward', side[0] > 15 && side[1] >= 2, side.join(' '));
  check('and not at what is right on top of it, nor right under it', top[0] === 0 && top[1] === 0 && under[0] === 0, `${top} / ${under}`);
  // and left to fly as it likes: a jet that goes round it at a mile, a little higher, is fired at a good part of the time
  { seed(12); const F = fight(), c = F.combat, [g] = c.spawn(1, { kind: 'gunship', distance: 3000 }); let rounds = 0, flak = 0; const fr = c._foeRound.bind(c); c._foeRound = (...a) => { rounds++; fr(...a); }; const b = c._burst.bind(c); c._burst = q => { flak++; b(q); };
    F.flight.pos.y = 900; F.step(60, () => { c.player.damage = 0; const a = F.now / 60 * 9; F.flight.pos.set(g.pos.x + Math.cos(a) * 1400, g.pos.y + 300, g.pos.z + Math.sin(a) * 1400); });
    check('flying free it fires at a jet going round it', rounds > 100 && flak > 10, `${rounds} rounds and ${flak} bursts in a minute`); }
  // it flies low, and round what it is sent to
  seed(4);
  const F = fight(), c = F.combat, there = F.at(4000, 0, 9000), [g] = c.spawn(1, { kind: 'gunship', distance: 6000, goal: { x: there.x, z: there.z } });
  let near = 0, high = 0, k = 0;
  F.step(70, () => { k++; if (k > 45 * 60) { near = Math.max(near, Math.hypot(g.pos.x - g.gx, g.pos.z - g.gz)); high = Math.max(high, g.pos.y); } });
  check('sent to a place it circles it, low', near < 2200 && high < 1000 && g.alive, `at most ${Math.round(near)} m from it, ${Math.round(high)} m up`);
  // a mission's own thing (a ship, a site) is hunted and hurt
  seed(6);
  const M = fight(), m = M.combat; let took = 0;
  const ship = { pos: M.at(0, -2500, 6000), alive: true, hurt: d => { took += d; if (took > 60) ship.alive = false; } }; ship.pos.y = 20;
  const [gs] = m.spawn(1, { kind: 'gunship', distance: 7000, hunt: [ship] });
  M.flight.pos.y = 6500; m.player.invuln = 1e9;
  M.step(100);
  check('it hunts what a mission gives it, and hurts it', took > 60, `${took.toFixed(0)} taken`);
  M.step(3);
  check('and when that is gone, it looks for something else', gs.prey === m.player);
  // a wave with each can be cleared
  for (const kind of ['jammer', 'gunship']) { let worst = 0, sum = 0; for (let i = 0; i < 4; i++) { const r = wave('normal', [['fighter', 4], [kind, 1]], 20 + i); worst = Math.max(worst, r.secs); sum += r.secs; } check(`a wave with a ${kind} can be won`, worst < 200, `${(sum / 4).toFixed(0)} s on average, ${worst.toFixed(0)} at most`); }
}
// ---------------------------------------------------------------- the moves
{
  const { PILOTS, LASTS, MOVES, choose } = await import(`${SRC}/pilots.js`);
  const s = o => ({ dist: 1500, off: 0, nose: 0, same: 0, closing: 0, locked: false, hurt: 1, speed: 285, high: 2500, friend: null, ...o }), hard = PILOTS.hard.know, e = { trick: '' };
  check('each move has its reason', choose(e, s({ locked: true, nose: 0.95 }), hard) === 'break' && choose(e, s({ locked: true, nose: 0.95, friend: {} }), hard) === 'drag' && choose(e, s({ nose: 0.9, same: 0.8, dist: 800 }), hard) === 'scissors'
    && choose(e, s({ speed: 170 }), hard) === 'dive' && choose(e, s({ off: 0.8, closing: 90 }), hard) === 'yoyo' && choose(e, s({}), hard) === '' && choose({ trick: 'cut' }, s({ nose: 0.9, dist: 900 }), hard) === 'cut');
  check('easy pilots know two moves, hard ones all, and easy ones wait longest', PILOTS.easy.know.length === 2 && PILOTS.hard.know.length === 6 && PILOTS.easy.wait[0] > PILOTS.normal.wait[0] && PILOTS.normal.wait[0] > PILOTS.hard.wait[0]);
  // one flown: scissors, the player close behind: he slides past, or at least closes a good deal
  for (const move of MOVES) {
    seed(8);
    const F = fight('hard'), c = F.combat, f = F.place(TRICK(move) ? 'ace' : 'fighter', 0, 40, 700, 0, TRICK(move) ? { trick: move } : {}), mate = F.place('fighter', 2500, 0, 2500);
    const { begin } = await import(`${SRC}/pilots.js`);
    begin(f, move, F.combat.player.pos.clone().sub(f.pos)); f.mvMate = mate; f.pos.y += 1500; f.speed = 280; f.gx = f.pos.x + 1500; f.gz = f.pos.z - 1500; f.hideY = f.pos.y;          // (the cloud: ahead and to one side)
    const cloud = f.pos.clone().set(f.gx, f.hideY, f.gz); let near = 1e9;
    const y0 = f.pos.y; let top = 0, low = 0, slow = 1e9, far = 0, bad = false, twist = 0;
    const from = f.pos.clone(), was = f.fwd.clone();
    F.step(LASTS[move], () => { near = Math.min(near, f.pos.distanceTo(cloud)); top = Math.max(top, f.pos.y - y0); low = Math.min(low, f.pos.y - y0); slow = Math.min(slow, f.speed); far = Math.max(far, f.fwd.angleTo(was)); twist = Math.max(twist, Math.abs(f.twist)); if (!Number.isFinite(f.pos.x + f.quat.x)) bad = true; });
    const seen = { break: far > 0.9, scissors: slow < 215 && far > 0.35, dive: low < -350, yoyo: top > 80, drag: f.pos.distanceTo(mate.pos) < 3300, over: top > 300 && far > 1, cut: slow < 200, roll: twist > 5, cloud: near < 330 && f.pos.distanceTo(cloud) > 700 }[move];
    check(`${move}: seen for what it is`, seen && !bad, `up ${Math.round(top)} down ${Math.round(-low)} slowest ${Math.round(slow)} turned ${Math.round(far / DEG)} deg`);
  }
  function TRICK(m) { return m === 'over' || m === 'cut' || m === 'roll'; }
  // aces: a trick each, the same all fight; two in three different
  const F = fight(), aces = F.combat.spawn(3, { kind: 'ace' });
  check('three aces have three tricks', new Set(aces.map(a => a.trick)).size === 3, aces.map(a => a.trick).join(' '));
  // the pair: with the leader ahead, the second comes round behind
  let behind = 0, tries = 0;
  for (let i = 0; i < 10; i++) { seed(60 + i); const P = fight('normal'), c = P.combat; const [a, b] = c.spawn(2, { kind: 'fighter', hold: 999 }); let two = false; P.step(40, () => { const w = e => e.pos.clone().sub(P.flight.pos).normalize().dot(P.flight.forward); if (w(a) * w(b) < -0.1) two = true; }); tries++; if (two) behind++; }
  check('a pair gets one ahead and one behind', behind >= 8, `${behind} of ${tries}`);
  const r = {}; for (const l of ['easy', 'normal', 'hard']) r[l] = times(l, 5);
  const count = o => Object.values(o.moves).reduce((a, b) => a + b, 0);
  check('waves take no longer than a quarter more than before (45 s for this pilot on Normal, 36 on Easy, 48 on Hard)', r.normal.secs < 45 * 1.25 && r.easy.secs < 36 * 1.25 && r.hard.secs < 48 * 1.25, ['easy', 'normal', 'hard'].map(l => `${l} ${r[l].secs.toFixed(0)} s, ${(count(r[l]) / 20).toFixed(1)} moves`).join('; '));
  check('on Easy they fly fewest', count(r.easy) < count(r.normal) && count(r.normal) < count(r.hard) * 1.15);
}
console.log(fails ? `${fails} checks FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
