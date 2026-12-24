// Checks round six's and seven's wingman work in plain Node, no browser: the gun's rate whatever the frame rate, the wingman's
// place where the player can see it, following low, orders (attack my target, cover me), friends sent after ships
// and ground targets, the enemy's guns and flak turned on a friend, and how much of the fight a wingman takes
// (four-minute free flights with the stand-in pilot: about one kill to the player's three).
// usage: node tools/weaponwingtest.node.mjs [tune]     (tune: more flights, and the numbers of each)
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, GUN, PLAYER_TARGET } from '../src/combat.js';
import { SHIPS, TAIL } from '../src/weapon-data.js';

const DEG = Math.PI / 180;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
seed(23);
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

function fight(model, dt = 1 / 60) {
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
    for (let i = 0; i < Math.round(secs / dt); i++) {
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

// ---------------------------------------------------------------- the gun's rate is counted in time, not frames
{
  const rate = (fps, gun) => {
    const F = fight(undefined, 1 / fps), c = F.combat; let n = 0;
    if (gun) c.setUpgrades(null, { id: 'aj8', armour: 1, missiles: 60, special: 1, gun, engines: 2 });
    const fire = c.tracers.fire.bind(c.tracers); c.tracers.fire = (...a) => { n++; return fire(...a); };
    F.step(0.5); n = 0;
    F.step(4, null, { ...still, gun: true });
    return n / 4;
  };
  const r = [30, 60, 120, 144].map(f => rate(f)), slow = rate(10), big = [30, 60, 120].map(f => rate(f, 1.6));
  check('the gun fires 18 rounds a second at 30, 60, 120 and 144 frames a second', r.every(x => Math.abs(x - 18) <= 0.3), r.map(x => x.toFixed(2)).join(', '));
  check('and still 18 at ten frames a second (two rounds leave in one frame)', Math.abs(slow - 18) <= 0.5, slow.toFixed(2));
  check('a bigger gun is slower in proportion at every frame rate (the AJ-8: 14.4 a second)', big.every(x => Math.abs(x - 18 / 1.252) <= 0.3), big.map(x => x.toFixed(2)).join(', '));
  // two rounds owed in one frame fly spaced out, not on top of each other
  const F = fight(undefined, 0.1), c = F.combat;
  F.step(0.3); F.step(0.1, null, { ...still, gun: true });
  const live = c.tracers.items.filter(t => t.alive);
  check('rounds that leave in the same frame are spaced along their flight', live.length >= 2 && live[0].pos.distanceTo(live[1].pos) > 30, `${live.length} rounds, ${live.length >= 2 ? live[0].pos.distanceTo(live[1].pos).toFixed(0) : '-'} m apart`);
}

// ---------------------------------------------------------------- where the wingman flies: in sight, and low with the player
{
  const F = fight(), c = F.combat;
  F.step(0.2);
  const [w] = c.spawnFriends(1);
  F.step(12);
  const p = F.local(w.pos);
  check('on station the wingman is ahead and to the right, where the chase camera sees it', p.x > 25 && p.x < 60 && -p.z > 35 && -p.z < 95 && Math.abs(p.y) < 20, `${p.x.toFixed(0)} m right, ${(-p.z).toFixed(0)} m ahead, ${p.y.toFixed(0)} m up`);
  // seen from 24 m behind and 6 m above the player, it is inside a 100-degree picture and not behind the jet
  const ang = Math.atan2(p.x, -p.z + 24) / DEG;
  check('that is 15 to 35 degrees off the middle of the picture', ang > 15 && ang < 35, `${ang.toFixed(0)} degrees`);
  const [w2] = c.spawnFriends(1);
  F.step(16);
  const q = F.local(w2.pos);
  check('a second one takes the other side', q.x < -25 && -q.z > 35, `${q.x.toFixed(0)} m right, ${(-q.z).toFixed(0)} m ahead`);
  c.removeFriend(w2);
  // the player goes down to 100 m over the sea and holds it
  let low = 1e9, bad = 0;
  F.flight.pos.y = 100; F.flight.pitch = 0; F.flight._sync?.();
  F.step(25, () => { F.flight.pos.y = Math.min(F.flight.pos.y, 110); if (F.now > 15) low = Math.min(low, w.pos.y); if (w.pos.y < 45) bad++; });
  const s = F.local(w.pos);
  check('it follows the player down low over the sea and keeps its place', w.alive && w.pos.y < 200 && bad === 0 && Math.abs(s.x - 42) < 40 && Math.abs(-s.z - 64) < 60, `at ${w.pos.y.toFixed(0)} m (player ${F.flight.pos.y.toFixed(0)}), lowest ${low.toFixed(0)}, ${s.x.toFixed(0)} right ${(-s.z).toFixed(0)} ahead`);
}

// ---------------------------------------------------------------- orders
{
  const F = fight(), c = F.combat;
  F.step(0.2);
  const [w] = c.spawnFriends(1, { hold: 1 });
  check('no order with no target chosen', c.order('attack') === false && c.ordered === null);
  const a = F.place('fighter', -300, 0, 2600), b = F.place('fighter', 2500, 100, 3000);
  F.step(0.5);
  c.target = a; c.picked = true;
  check('"Attack my target" is taken, and the news says which', c.order('attack') === true && c.ordered === 'attack' && F.of('order').at(-1)?.[1] === 'attack' && F.of('order').at(-1)?.[2] === a);
  F.step(2.5);
  check('the wingman goes for the player\'s target, though it would not have chosen it', w.target === a, `${w.target === a ? 'the target' : w.target === b ? 'the other' : 'none'}`);
  let done = false;
  F.step(40, () => { if (!a.alive && !done) done = true; });
  check('it fires at it, and with it down it is its own master again', !a.alive ? c.ordered === null && F.count('order:done') === 1 : F.count('friend:launch') >= 1, `${F.count('friend:launch')} missiles, target ${a.alive ? 'alive ' + Math.round(a.hp) : 'down'}, order ${c.ordered}`);
  // cover me: only whoever is behind the player
  for (const e of c.enemies) if (e.alive) c.remove(e);
  const ahead = F.place('fighter', 200, 0, 2500), behind = F.place('fighter', 150, 50, -1800);
  check('"Cover me" is taken', c.order('cover') === true && c.ordered === 'cover');
  F.step(2.5);
  check('covering, it goes for the jet behind the player and leaves the one ahead', w.target === behind, w.target === ahead ? 'the one ahead' : w.target ? 'the one behind' : 'none');
  // (it had turned right round after the one behind: it comes back on at full burner. The jet ahead is kept ahead.)
  c.remove(behind); F.step(55, () => { ahead.pos.copy(F.at(200, 0, 2500)); });
  const p = F.local(w.pos);
  check('with nobody behind it comes back to the wing and holds there (the jet ahead is the player\'s)', w.target === null && Math.hypot(p.x - 42, -p.z - 64) < 400 && ahead.alive, `${p.x.toFixed(0)} right ${(-p.z).toFixed(0)} ahead`);
  check('an order of nothing frees it', c.order(null) === true && c.ordered === null);
  F.step(3);
  check('and it picks for itself again', w.target === ahead);
}

// ---------------------------------------------------------------- friends sent after ships and ground targets
{
  const F = fight(), c = F.combat, f = F.flight;
  F.step(0.2);
  const hd = Math.atan2(-f.forward.x, -f.forward.z) / DEG, p = F.at(400, 0, 5200);
  const [cargo] = c.spawnShips([{ kind: 'cargo', x: p.x, z: p.z, heading: hd + 90 }]);
  const jet = F.place('fighter', -2000, 0, 2500);
  const [w] = c.spawnFriends(1, { after: 'ships', hold: 1 });
  F.step(3);
  check('sent after ships, a friend goes for the ship and not the jet', w.after === 'ships' && w.target === cargo, w.target?.kind);
  c.remove(jet);
  let low = 1e9;
  F.step(150, () => { if (w.alive) low = Math.min(low, w.pos.y); });
  const kill = F.of('kill').find(k => k[3] === cargo);
  check('it sinks it with its missiles and never dives at the sea', !cargo.alive && low > 150 && w.kills === 1, `ship ${cargo.alive ? Math.round(cargo.hp) + ' armour left' : 'sunk'}, lowest ${low.toFixed(0)} m, ${F.count('friend:launch')} missiles`);
  check('the sinking is the friend\'s: \'kill\' says \'friend\', the player\'s count and score stand', !!kill && kill[2] === 'friend' && c.player.kills === 0 && c.player.score === 0 && F.count('friend:kill') === 1, kill ? `kill ${kill[1]} ${kill[2]}` : 'no kill news');
  // a ground target
  const F2 = fight(), c2 = F2.combat; F2.step(0.2);
  const q = F2.at(-300, 0, 4800);
  const [site] = c2.spawnSites([{ kind: 'radar', x: q.x, z: q.z }]);
  const [w2] = c2.spawnFriends(1, { after: 'sites', hold: 1 });
  F2.step(120);
  check('sent after sites, it wrecks a ground target', !site.alive && w2.kills === 1 && c2.player.kills === 0 && F2.of('kill').some(k => k[2] === 'friend' && k[3] === site), `site ${site.alive ? Math.round(site.hp) : 'destroyed'}, ${F2.count('friend:launch')} missiles`);
  const [w3] = c2.spawnFriends(1, {});
  check('a friend sent with no `after` is after jets, as before', w3.after === 'jets');
}

// ---------------------------------------------------------------- the enemy's guns and flak turn on a friend
{
  const F = fight(), c = F.combat, f = F.flight;
  F.step(0.2);
  const hd = Math.atan2(-f.forward.x, -f.forward.z) / DEG, p = F.at(0, 0, 9000);
  const [esc] = c.spawnShips([{ kind: 'escort', x: p.x, z: p.z, heading: hd + 90, calm: true }]);
  const [w] = c.spawnFriends(1, { after: 'ships', hold: 999 });          // (it makes its runs at the ship and never fires)
  // the player is kept far outside the ship's guns; the friend flies its runs over it
  let foe = 0, marked = 0;
  const fire = c.tracers.fire.bind(c.tracers); c.tracers.fire = (...a) => { const t = fire(...a); foe++; return t; };
  const away = () => { f.pos.set(esc.pos.x, 3000, esc.pos.z + 12000); if (esc.mark === w) marked++; };
  away(); F.step(30, away);
  check('a calm escort holds its guns and flak at a friend until it is roused', foe === 0 && F.count('flak') === 0, `${foe} rounds, ${F.count('flak')} bursts, friend ${Math.round(w.pos.distanceTo(esc.pos))} m off`);
  esc.hp -= 10; foe = 0;
  F.step(90, away);
  check('roused, it puts tracer and flak up at a friend in range (the player is 12 km off)', foe > 20 && F.count('flak') >= 3 && marked > 60, `${foe} rounds, ${F.count('flak')} bursts`);
  check('and they hurt it, and not the player', (w.hp < w.maxHp || !w.alive) && F.count('friend:hit') > 0 && c.player.damage === 0, `${Math.round(w.hp)} of ${w.maxHp}, ${F.count('friend:hit')} hits, ${w.alive ? (w.home ? 'gone home' : 'still there') : 'down or gone'}`);
  // a bomber's tail gun
  const F2 = fight(), c2 = F2.combat; F2.step(0.2);
  const heavy = F2.place('heavy', 0, 0, 6000);
  const [w2] = c2.spawnFriends(1, { hold: 999 });
  let n = 0; const fire2 = c2.tracers.fire.bind(c2.tracers); c2.tracers.fire = (...a) => { const t = fire2(...a); if (t) n++; return t; };
  F2.step(6, () => { w2.pos.copy(heavy.pos).addScaledVector(heavy.fwd, -600); w2.vel.copy(heavy.vel); });
  check('a heavy\'s tail gun fires at a friend close behind it', n > 5 && n < 400, `${n} rounds`);
  // the friend's own gun shows a flash
  const F3 = fight(), c3 = F3.combat; F3.step(0.2);
  const e = F3.place('fighter', 40, 0, 500);
  const [w3] = c3.spawnFriends(1, { hold: 999 });
  let flashed = 0, own = 0;
  F3.step(8, () => { if (w3.flashT > F3.now) flashed++; });
  for (const t of c3.tracers.items) if (t.alive && t.by === w3) own++;
  F3.draw();
  check('a friend\'s gun shows a flash at its muzzle with its rounds', flashed > 3, `${flashed} frames with a flash, enemy ${e.alive ? Math.round(e.hp) : 'down'}`);
}

// ---------------------------------------------------------------- the orders' controls: a controller and the keyboard
{
  const heard = new Map();
  globalThis.addEventListener = (type, fn) => { if (!heard.has(type)) heard.set(type, []); heard.get(type).push(fn); };
  globalThis.HTMLElement = class {};
  const pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true, writable: true });
  const el = () => ({ hidden: true, style: {}, classList: { add() {}, remove() {}, toggle() {} }, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 844, height: 390 }), addEventListener() {} });
  const { Controls } = await import('../src/controls.js');
  const got = [];
  const C = new Controls({ surface: el(), stick: el(), knob: el(), boost: el(), brake: el(), missile: el(), flare: el(), target: el(),
    on: { attack: () => got.push('attack'), cover: () => got.push('cover'), order: () => got.push('order'), flare: () => got.push('flare'), camera: () => got.push('camera') } });
  const press = (i, v) => { pad.buttons[i].pressed = v; pad.buttons[i].value = v ? 1 : 0; }, frame = () => C.poll(1 / 60);
  // (round 7: a hard push on the left stick clicks it, so its click gives no order any more)
  press(10, true); frame(); frame(); press(10, false); frame(); frame();
  pad.axes[0] = 1; pad.axes[1] = -1; press(10, true); frame(); frame(); press(10, false); frame(); pad.axes[0] = pad.axes[1] = 0; frame();
  check('the left stick clicked by itself, or in a hard push, gives no order', got.length === 0, got.join());
  got.length = 0; press(8, true); frame(); frame(); press(8, false); frame();
  check('the Create button asks for the next order, once a press', got.join() === 'order', got.join());
  // (round 8: on an iPhone a double press of Create is the phone's own screenshot, so a second press within 0.6 s
  // of the first gives no order; and the touchpad's click, button 17, gives the order as Create does)
  press(8, true); frame(); press(8, false); frame();
  check('a second press straight after the first gives no order', got.join() === 'order', got.join());
  for (let i = 0; i < 40; i++) frame();
  press(17, true); frame(); frame(); press(17, false); frame();
  check('the touchpad\'s click gives the order too, once a press', got.join() === 'order,order', got.join());
  for (let i = 0; i < 12; i++) frame();
  press(8, true); frame(); press(8, false); frame();
  check('Create a quarter of a second after the touchpad gives none either', got.join() === 'order,order', got.join());
  for (let i = 0; i < 30; i++) frame();
  press(8, true); frame(); press(8, false); frame();
  check('and 0.6 s after the first press of the two, a press is an order again', got.join() === 'order,order,order', got.join());
  for (let i = 0; i < 40; i++) frame();
  got.length = 0; press(10, true); frame(); press(11, true); frame(); frame(); press(11, false); frame(); press(10, false); frame(); frame();
  check('both sticks clicked together are still the flares, and no order or change of view', got.join() === 'flare', got.join());
  got.length = 0; press(11, true); frame(); press(11, false); frame();
  check('the right stick alone is still the view', got.join() === 'camera', got.join());
  got.length = 0;
  for (const code of ['KeyB', 'KeyN']) for (const fn of heard.get('keydown') ?? []) fn({ type: 'keydown', code, repeat: false, target: null, preventDefault() {} });
  check('B and N on the keyboard give the two orders', got.join() === 'attack,cover', got.join());
}

// ---------------------------------------------------------------- round 7: the gun's damage a second, kept
{
  // every mission was tuned while the gun fired 15 rounds of ten a second at 60 frames: 150 armour a second
  const off = (fps, gun) => {
    const F = fight(undefined, 1 / fps), c = F.combat;
    if (gun) c.setUpgrades(null, { id: 'aj8', armour: 1, missiles: 60, special: 1, gun, engines: 2 });
    const e = F.place('heavy', 0, 0, 300); e.hp = e.maxHp = 1e6;
    const hold = () => { e.pos.copy(F.at(0, 0, 300)); e.vel.copy(F.flight.forward).multiplyScalar(F.flight.speed); e.fwd.copy(F.flight.forward); };
    F.step(1.5, hold, { ...still, gun: true });
    const from = e.hp; F.step(4, hold, { ...still, gun: true });
    return (from - e.hp) / 4;
  };
  const a = [30, 60, 120].map(f => off(f)), b = off(60, 1.6);
  check('one round takes 15/18 of the old ten, so 18 a second take what 15 did', Math.abs(GUN.damage - 10 * 15 / 18) < 1e-9 && Math.abs(GUN.damage / GUN.every - 150) < 1e-6, `${GUN.damage.toFixed(3)} a round, ${(GUN.damage / GUN.every).toFixed(1)} a second`);
  check('fired into a target at 30, 60 and 120 frames a second the gun takes 150 armour a second off it', a.every(x => Math.abs(x - 150) <= 6), a.map(x => x.toFixed(1)).join(', '));
  check('the big gun (1.6) takes 1.6 times that, as it did: 240 a second', Math.abs(b - 240) <= 10, b.toFixed(1));
}

// ---------------------------------------------------------------- round 7: a place on the wing that holds
{
  const F = fight(), c = F.combat;
  F.step(0.2);
  const [w] = c.spawnFriends(1);
  F.step(8);
  // the player turns hard for fifteen seconds, then loops
  // (its place is laid off the player's heading over the ground, whatever the bank: 42 m right, 64 m ahead, 5 m up)
  const spot = new THREE.Vector3(), place = () => { const f = F.flight.forward, h = Math.hypot(f.x, f.z) || 1; return spot.set(F.flight.pos.x + (-f.z * 42 + f.x * 64) / h, F.flight.pos.y + 5, F.flight.pos.z + (f.x * 42 + f.z * 64) / h).distanceTo(w.pos); };
  let worst = 0, sum = 0, n = 0, out = 0, low = 1e9, lean = 0, most = 0;
  const wr = new THREE.Vector3(), pr = new THREE.Vector3();
  F.step(15, () => {
    const d = place(); worst = Math.max(worst, d); sum += d; n++; if (!w.formed) out++;
    wr.set(1, 0, 0).applyQuaternion(w.quat); pr.set(1, 0, 0).applyQuaternion(F.flight.quat);
    lean += wr.distanceTo(pr); most = Math.max(most, Math.abs(pr.y));
  }, { ...still, x: 1, y: -0.55 });
  check('through fifteen seconds of the player\'s hard turn the wingman stays in its place', w.formed && out === 0 && worst < 200 && sum / n < 80, `worst ${worst.toFixed(0)} m off its place, ${(sum / n).toFixed(0)} m on average, ${out} steps out of formation`);
  check('and its wings follow the player\'s: banked over with it, not flying level', most > 0.6 && lean / n < 0.25, `the player banked to ${most.toFixed(2)}; its wing ${(lean / n).toFixed(2)} off the player's on average`);
  worst = 0; out = 0;
  F.step(3, null, still);
  F.step(14, () => { const d = w.pos.distanceTo(F.flight.pos); worst = Math.max(worst, d); if (!w.formed) out++; low = Math.min(low, w.pos.y); }, { ...still, y: -1, boost: 1 });
  check('it goes round a loop with the player, never far off and never into the sea', worst < 420 && low > 40 && w.alive, `at most ${worst.toFixed(0)} m from the player, ${out} steps out of formation, lowest ${low.toFixed(0)} m`);
  F.step(10);
  const back = F.count('friend:back');
  const e = F.place('fighter', 300, 0, 3000);
  F.step(4);
  check('an enemy comes: it leaves its place for the fight', w.target === e && !w.formed);
  c._hitEnemy(e, 999, 'missile', null);
  F.step(25);
  check('with the fight over it is back on the wing, and says so once', w.formed && place() < 120 && F.count('friend:back') === back + 1, `${place().toFixed(0)} m off its place, 'friend:back' ${F.count('friend:back') - back} times`);
}

// ---------------------------------------------------------------- round 7: flak, a missile, and going home when told
{
  const F = fight(), c = F.combat;
  F.step(0.2);
  const two = c.spawnFriends(2, { hold: 999 });
  const gap = two[0].pos.distanceTo(two[1].pos);
  check('a pair is put down 160 m apart across and well back, not on top of each other', gap > 180 && gap < 220, `${gap.toFixed(0)} m`);
  c.removeFriend();
  const wide = c.spawnFriends(2, { hold: 999, spread: 400, distance: 5000 });
  check('spread says how far apart', Math.abs(wide[0].pos.distanceTo(wide[1].pos) - 400 * Math.hypot(1, 0.7)) < 5, `${wide[0].pos.distanceTo(wide[1].pos).toFixed(0)} m`);
  let least = 1e9;
  F.step(6, () => { least = Math.min(least, wide[0].pos.distanceTo(wide[1].pos)); });
  check('and coming in from far off they stay apart', least > 250, `never nearer than ${least.toFixed(0)} m`);
  c.removeFriend();
  const [w, v] = c.spawnFriends(2, { hold: 999 });
  F.step(3);
  // a flak burst close by: it breaks away, and says so once
  const b = c.flak.find(x => x.t <= 0);
  b.t = 0.02; b.hit = 0; b.near = 55; b.pos.copy(w.pos).addScaledVector(w.fwd, 100);
  const before = w.fwd.clone();
  F.step(2.5);
  const turned = before.angleTo(w.fwd) / DEG, said = F.of('friend:break').filter(x => x[1] === w && x[2] === 'flak').length;
  check('a flak burst close by and it breaks away, turning hard, and says so once', said === 1 && turned > 25 && w.state === 'evade', `turned ${turned.toFixed(0)} degrees, said ${said} times`);
  // a missile after it: the same, by its own name
  const m = c._launch(F.at(0, 0, -1800), F.flight.forward, 600, v, false, true);
  F.step(1.5);
  check('a missile after a friend: it breaks, and says so once', !!m && F.of('friend:break').filter(x => x[1] === v && x[2] === 'missile').length === 1);
  // sent home: the same news as one hit hard, and it goes
  const homes = F.count('friend:home');
  check('sendHome(friend) sends that one home with the news of one hit hard', c.sendHome(v) === 1 && v.home && !w.home && F.count('friend:home') === homes + 1 && F.of('friend:home').at(-1)[1] === v && F.of('friend:home').at(-1)[2] === 'sent');
  check('sendHome(\'all\') sends the rest, and quietly when asked', c.sendHome('all', { quiet: true }) === 1 && w.home && F.of('friend:home').at(-1)[2] === 'quiet' && c.sendHome('all') === 0);
  let gone = 0;
  F.step(60, () => { gone = F.count('friend:gone'); });
  check('they leave the fight and are gone', gone === 2 && c.friendsAlive === 0, `${gone} gone`);
}

// ---------------------------------------------------------------- how much of the fight a wingman takes
function sortie(dice, secs, wingman) {
  seed(dice);
  const F = fight(), c = F.combat, f = F.flight, inp = { ...still }, v = new THREE.Vector3();
  c.enabled = true; c.waveTimer = 0.1;
  let back = 0, sent = 0, bad = 0, fired = 0;
  const heard = c.onEvent; c.onEvent = (name, a, b, x) => { if (name === 'friend:launch' && a?.by) fired++; heard(name, a, b, x); };
  const pilot = () => {
    const t = c.target;
    inp.x = 0; inp.y = 0; inp.boost = 0; inp.brake = 0;
    if (t) {
      v.copy(t.pos).sub(f.pos);
      const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / Math.max(d, 1))));
      inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
      if (d > 2600 && Math.abs(ex) < 0.5) inp.boost = 1;
      if (d < 900 && Math.abs(ex) > 0.6) inp.brake = 1;
      if (c.locked) c.fireMissile();
    }
    if (f.pos.y < 500 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
    if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
    // the wingman, as the arsenal keeps one: there from the start, and a new one half a minute after one is lost
    if (wingman && c.friendsAlive === 0 && F.now >= back) { if (sent && !back) back = F.now + 30; else { c.spawnFriends(1, sent ? { bearing: 170, distance: 2600 } : {}); sent++; back = 0; } }
    for (const w of c.friends) if (w.alive && !(Number.isFinite(w.pos.x + w.pos.y + w.pos.z + w.speed) && w.pos.y > 30)) bad++;
  };
  F.step(secs, pilot, inp);
  return { mine: c.player.kills, theirs: F.count('friend:kill'), losses: c.player.losses, wave: c.wave, home: F.count('friend:home'), down: F.count('friend:down'), sent, bad, fired };
}
{
  const tune = process.argv[2] === 'tune', runs = 8, sum = { mine: 0, theirs: 0, losses: 0, wave: 0, home: 0, down: 0, sent: 0, bad: 0, fired: 0 }, alone = { mine: 0, losses: 0, wave: 0 };
  for (let k = 1; k <= runs; k++) {
    const r = sortie(k, 240, true), a = sortie(k, 240, false);
    if (tune) console.log(`   flight ${k}: with ${JSON.stringify(r)}  alone ${JSON.stringify({ mine: a.mine, losses: a.losses, wave: a.wave })}`);
    for (const key in sum) sum[key] += r[key];
    for (const key in alone) alone[key] += a[key];
  }
  const share = sum.theirs / Math.max(1, sum.mine + sum.theirs);
  console.log(`   ${runs} four-minute flights with a wingman: ${JSON.stringify(sum)}; the same flights alone: ${JSON.stringify(alone)}`);
  check('a wingman takes about one kill to the player\'s three (15% to 35% of the kills)', share >= 0.15 && share <= 0.35, `${sum.theirs} to ${sum.mine}: ${(share * 100).toFixed(0)}%`);
  check('it is worth having: the flight shoots down a tenth more and gets as far, and nothing goes wrong', sum.mine + sum.theirs >= alone.mine * 1.1 && sum.wave >= alone.wave && sum.bad === 0 && sum.fired >= runs * 3, `${sum.mine + sum.theirs} kills with, ${alone.mine} alone; waves ${sum.wave} and ${alone.wave}; losses ${sum.losses} and ${alone.losses}; ${sum.fired} missiles fired; sent home ${sum.home}, shot down ${sum.down}`);
}

console.log(fails ? `${fails} checks FAILED` : 'all wingman checks passed');
process.exit(fails ? 1 : 0);
