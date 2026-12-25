// Runs src/arsenal.js (the part of the arsenal the player touches) in plain Node against a stand-in page: no
// browser, so it is quick, and it catches a slip in the buttons, readout, news or flat-display marks before the
// slow Chrome test does. usage: node tools/weaponuitest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { game, on, emit } from '../src/game.js';

let fails = 0;
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

// ---- a page with just enough in it
function element(id = '') {
  const el = {
    id, hidden: true, textContent: '', dataset: {}, attrs: {}, kids: [], heard: {}, classes: new Set(),
    style: { vars: {}, setProperty(k, v) { this.vars[k] = v; } },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; },
    addEventListener(type, fn) { this.heard[type] = fn; },
    querySelector(sel) { return this.kids.find(k => k.tag === sel) ?? element(); },
    querySelectorAll() { return this.buttons ?? []; },
    get firstChild() { return this.kids[0]; }, get lastChild() { return this.kids[this.kids.length - 1]; },
    set innerHTML(html) { this.kids = [...html.matchAll(/<(\w+)/g)].map(m => Object.assign(element(), { tag: m[1] })); },
  };
  el.classList = { toggle: (c, v) => { v ? el.classes.add(c) : el.classes.delete(c); }, contains: c => el.classes.has(c) };
  return el;
}
const page = {};
for (const id of ['special', 'swap', 'missile', 's-sp', 'row-level']) page[id] = element(id);
page['row-level'].buttons = ['easy', 'normal', 'hard'].map(l => Object.assign(element(), { dataset: { level: l } }));
globalThis.document = { getElementById: id => page[id], body: element('body') };

// ---- a game with just enough in it
const flight = new Flight({ pitch: 0 });
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight });
combat.setEnabled(false);
combat.onEvent = (name, a, b) => emit(name, a, b);
const saved = new Map([['level', 'hard'], ['special', 'cinder']]), toasts = [], pressed = {};
combat.onToast = t => toasts.push(t);
let time = 0, started = false;
Object.assign(game, {
  combat, flight, toasts, params: new URLSearchParams(''),
  controls: { on: {}, pad: false, bind(el, name) { pressed[el.id] = () => this.on[name]?.(); } },
  store: { get: (k, d) => saved.get(k) ?? d, set: (k, v) => saved.set(k, v) },
  sound: { click() {}, beep() {} }, toast: t => toasts.push(t),
});
Object.defineProperties(game, { started: { get: () => started }, paused: { get: () => false }, time: { get: () => time } });
const news = [];
on('weapon:change', w => news.push(['weapon', w.id, w.selected, w.ammo]));
on('level:change', l => news.push(['level', l]));

const { install } = await import('../src/arsenal.js');
install(game);
const A = game.arsenal, row = page['row-level'].buttons, pressedLevel = () => row.filter(b => b.attrs['aria-pressed'] === 'true').map(b => b.dataset.level).join();
check('the arsenal is published', A && A.weapons.length === 5 && A.weapons.cinder.name === 'Cinder' && A.kinds.includes('heavy') && A.kinds.ace.armour === 160 && typeof A.select === 'function' && typeof A.setLevel === 'function');
check('it starts as the player left it', A.current.id === 'cinder' && A.level === 'hard' && combat.level.id === 'hard' && pressedLevel() === 'hard', `${A.current.id}, ${A.level}`);
check('the buttons, the readout line and the difficulty row are shown', !page.special.hidden && !page.swap.hidden && !page['s-sp'].hidden && !page['row-level'].hidden);
check('the readout names the weapon and its rounds', page['s-sp'].kids[0].textContent === 'Cinder' && page['s-sp'].kids[1].textContent === 36 && page.special.kids[1].textContent === 36);

row[1].heard.click();
check('the Normal button sets Normal, says so and saves it', A.level === 'normal' && combat.level.id === 'normal' && pressedLevel() === 'normal' && saved.get('level') === 'normal' && news.at(-1).join() === 'level,normal', JSON.stringify(news.at(-1)));
check('an unknown level is refused', A.setLevel('silly') === false && A.level === 'normal');

pressed.special();
check('the switch does nothing on the title screen', combat.weapon === 'standard');
started = true; combat.reset(); emit('begin', {});
const step = (secs = 1 / 60) => { for (let i = 0; i < Math.round(secs * 60); i++) { flight.update(1 / 60, still); combat.update(1 / 60, still, time); time += 1 / 60; emit('tick', 1 / 60, still, time); } };
step();
news.length = 0;
pressed.special(); step();
check('while flying it selects the special weapon', combat.weapon === 'special' && A.selected === 'special' && page.missile.textContent === 'Cinder' && document.body.classList.contains('sp-on') && page.special.attrs['aria-pressed'] === 'true' && news.at(-1).join() === 'weapon,cinder,special,36', JSON.stringify(news));
check('and says so', toasts.at(-1) === 'Cinder selected', toasts.at(-1));
pressed.swap(); pressed.swap(); pressed.swap(); step();          // (past the two of round 10)
check('Swap carries the next one and remembers it', A.current.id === 'quartet' && saved.get('special') === 'quartet' && page['s-sp'].kids[0].textContent === 'Quartet' && page.missile.dataset.sp === 'wait', page.missile.dataset.sp);
check('and says what it is, in few enough words for a narrow screen', toasts.at(-1) === 'Quartet: locks four at once' && A.weapons.every(w => `${w.name}: ${w.hint}`.length <= 30), toasts.at(-1));
step(1.2);
check('ready a moment later', page.missile.dataset.sp === 'ready' && page['s-sp'].kids[2].style.vars['--f'] === 1);
game.controls.on.pick(1); step();
check('picking by number', A.current.id === 'sunlance' && A.ammo === 6);
check('select() by name, for the hangar', A.select('cinder') === true && A.current.id === 'cinder' && A.select('nonsense') === false);
step(1.2);
news.length = 0;
combat.fireMissile(); step(0.6);
check('firing uses rounds, and the others are told', A.ammo === 30 && page.special.kids[1].textContent === 30 && news.some(n => n.join() === 'weapon,cinder,special,30'), JSON.stringify(news.slice(-2)));
combat.rounds.cinder = 6; step(3.5); combat.fireMissile(); step(1);
check('out of rounds: back to the missile by itself', combat.weapon === 'standard' && page.missile.textContent === 'Missile' && !document.body.classList.contains('sp-on') && toasts.at(-1) === 'Cinder empty', toasts.at(-1));

// the marks on the flat display: draw with every kind in view, each weapon selected, and count what was drawn
const drawn = { text: [], rects: 0, arcs: 0, paths: 0 };
const g = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { if (k === 'fillText') drawn.text.push(a[0]); if (k === 'rect') drawn.rects++; if (k === 'arc') drawn.arcs++; if (k === 'closePath') drawn.paths++; }, set: (t, k, v) => { t[k] = v; return true; } });
const hud = { g, w: 844, h: 390, _project: () => ({ x: 400, y: 200, on: true }) };
const kinds = ['fighter', 'ace', 'heavy', 'drone', 'drone'].map((kind, i) => { const e = combat.spawn(1, { kind, hold: 999 })[0]; e.on = true; e.sx = 100 + i * 60; e.sy = 150; return e; });
kinds[2].hp = 100; combat.target = kinds[4];
kinds[4].pos.copy(flight.pos).addScaledVector(flight.forward, 900);          // (inside rocket reach)
for (const id of ['quartet', 'sunlance', 'cinder']) { A.select(id); A.use('special'); kinds[0].spLock = 1; kinds[1].spLock = 0.5; emit('hud', hud, {}, time); }
check('enemy kinds are labelled (one drone, not the swarm)', ['ACE', 'HEAVY', 'DRONE'].every(t => drawn.text.filter(x => x === t).length === 3), drawn.text.join(' '));
check('the salvo draws a box on a locked jet and a ring on one being locked', drawn.rects === 1 && drawn.arcs === 1);
check('rockets get their aiming mark', drawn.paths === 1);

combat._hitPlayer(); combat._hitPlayer(); combat._hitPlayer();
let downs = 0; on('down', () => downs++);
combat.player.dead = false; combat.player.damage = 90; combat._hitPlayer();
check('"down" reaches the notice board', downs === 1);

// round two: the third detail of 'kill', ships through the arsenal, the land from the scenery, upgrades from the hangar
let killed = null; on('kill', (left, how, e) => { killed = { left, how, e }; });
const ace = combat.spawn(1, { kind: 'ace' })[0];
combat._kill(ace, 'gun');
check("'kill' reaches the notice board with the enemy as its third detail", killed && killed.e === ace && killed.how === 'gun' && killed.e.kind === 'ace');
const said = []; game.sound.say = key => said.push(key); game.sound.play = name => said.push(name);
game.scenery = { heightAt: () => 123, landBetween: () => true };
check('the fight is given the land by the scenery', combat.ground(1, 2) === 123 && combat.landBetween({}, {}) === true);
game.scenery = null;
check('and open sea without it', combat.ground(1, 2) === 0 && combat.landBetween({}, {}) === false);
const fleet = A.spawnShips([{ kind: 'escort', x: flight.pos.x, z: flight.pos.z - 3000, heading: 90 }]);
check('ships through the arsenal', fleet.length === 1 && fleet[0].kind === 'escort' && A.ships.includes('cargo') && A.ships.escort.armour === 360);
combat._kill(fleet[0]);
check('a sunk ship is news too', killed.how === 'ship' && killed.e === fleet[0]);
game.progress = { upgrades: { engine: 1, agility: 1, armour: 2, missiles: 1, flares: 3 } };
combat.reset(); emit('begin', {});
check('upgrades from the hangar are applied as flying starts', combat.player.ammo === 70 && combat.player.flares === 6 && Math.abs(A.upgrades.hit - 0.8) < 1e-9 && combat.rounds.cinder === 42, `${combat.player.ammo} missiles, ${combat.player.flares} flares, ${combat.rounds.cinder} rockets`);
// the hangar sells the specials: Swap and the number keys keep to the ones that are owned
game.progress.owns = (what, id) => what === 'weapon' && id !== 'sunlance';
A.select('quartet'); step(); pressed.swap(); step();
const skipped = A.current.id;
game.controls.on.pick(1); step();
check('Swap and the number keys skip a special that has not been bought', skipped === 'cinder' && A.current.id === 'cinder' && toasts.at(-1) === 'Sunlance: not bought yet', `${skipped}, ${A.current.id}, "${toasts.at(-1)}"`);
game.progress = null; combat.reset(); emit('begin', {});
check('no hangar, no upgrades', combat.player.ammo === 60 && combat.player.flares === 3 && combat.rounds.cinder === 36);
emit('special', 'cinder', 6); emit('special', 'sunlance', 1); emit('empty', 'cinder'); emit('crash', 50, 'sea'); emit('wave', 4); emit('ships', 3);
check('the new sounds and lines are asked for', ['rockets', 'launchBig', 'bEmpty', 'bTerrain', 'mAces', 'eAce'].every(k => said.includes(k)) && (said.includes('mShips') || said.includes('mConvoy')), said.join(' '));   // three ships are a convoy once that line is recorded
emit('end');
// round four: the aircraft itself. On 'begin' the arsenal hands game.progress.airframe to the fight, which fits it
// once and marks combat.up.airframe; the hangar's own fitting (as in hangar.js, and listening after the arsenal, as
// in the game) sees the mark and stands aside. Swap hides while only one special weapon is owned.
{
  game.progress = { upgrades: { armour: 1, missiles: 1 }, owns: () => true, airframe: { id: 'test-strike', name: 'Test', kind: 'strike', armour: 1.25, missiles: 44, special: 1.5, gun: 1.3, engines: 2 } };
  let stood = 0;
  const hangarArm = () => { const up = combat.up, a = game.progress?.airframe; if (!a || !up || up.airframe !== undefined || typeof up.hit !== 'number' || typeof up.ammo !== 'number') { stood++; return; } up.airframe = a.id; up.hit = up.hit / a.armour; up.ammo = Math.max(1, Math.round(up.ammo + a.missiles - 60)); combat.player.ammo = up.ammo; };
  const stop = on('begin', hangarArm);
  const right = () => Math.abs(A.upgrades.hit - 0.9 / 1.25) < 1e-9 && A.upgrades.ammo === 54 && combat.player.ammo === 54 && A.upgrades.airframe === 'test-strike';
  combat.reset(); emit('begin', {});
  check("the aircraft's own numbers are fitted by the fight as flying starts", right() && A.upgrades.special === 1.5 && A.upgrades.gun === 1.3 && A.upgrades.engines === 2, JSON.stringify(A.upgrades));
  check('its special weapons carry half as many again, in whole presses', combat.rounds.quartet === 32 && combat.rounds.sunlance === 11 && combat.rounds.cinder === 66, JSON.stringify(combat.rounds));
  emit('end'); combat.reset(); emit('begin', {});
  check('a second sortie is the same: fitted once each time, never on top, and the hangar stood aside', right() && stood === 2, `hangar stood aside ${stood} times`);
  stop();
  game.progress.airframe = { id: 'plain', name: 'Plain', kind: 'fighter', armour: 1, missiles: 60 };
  emit('end'); combat.reset(); emit('begin', {});
  check('an aircraft that gives no special, gun or engines counts as 1 for each', A.upgrades.special === 1 && A.upgrades.gun === 1 && A.upgrades.engines === 1 && Math.abs(A.upgrades.hit - 0.9) < 1e-9 && combat.player.ammo === 70 && combat.rounds.cinder === 42);
  game.progress.owns = (what, id) => what !== 'weapon' || id === 'quartet';
  emit('progress:change', game.progress);
  check('Swap is hidden while one special weapon is owned', page.swap.hidden === true && page.special.hidden === false);
  game.progress.owns = () => true; emit('progress:change', game.progress);
  check('and comes back when a second is bought', page.swap.hidden === false);
  said.length = 0;
  const [tank] = A.spawnSites([{ kind: 'fuel', x: 300, z: 300 }]);
  combat._kill(tank);
  check('fuel tanks going up have their own blast', said.includes('fuelBlast') && said.includes('mSiteDown'), said.join(' '));
  game.progress = null; emit('end'); combat.reset(); emit('begin', {});
  check('no hangar: no mark, and the jet as it always was', A.upgrades.airframe === undefined && combat.player.ammo === 60 && page.swap.hidden === false);
  emit('end');
}
// round three: free flight's sites on the islands, Sundial's word about them, and the words for the hangar's upgrades
{
  // (the ground is as noted at every place but the last, where the land has moved: that one is left out)
  const { FREE_SITES } = await import('../src/sites.js'), last = FREE_SITES.at(-1);
  game.scenery = { islands: [], heightAt: (x, z) => { const s = FREE_SITES.find(q => q[1] === x && q[2] === z); return s ? s[3] + (s === last ? 40 : 0) : 20; }, landBetween: () => false };
  said.length = 0;
  combat.reset(); combat.enabled = true; emit('begin', { mode: 'free' });
  const kinds = combat.sites.map(e => e.kind).sort().join(' ');
  check('free flight puts its sites where the ground is as noted, and Sundial says so', kinds === FREE_SITES.slice(0, -1).map(q => q[0]).sort().join(' ') && combat.sites.every(e => e.site && !e.hot && e.base > 100) && said.includes('mSites'), `${kinds}; said ${said.join(' ')}`);
  combat.reset(); emit('begin', { mode: 'mission' });
  check('a mission gets none of them', combat.sitesAlive === 0);
  check('the arsenal hands out site spawning and upgrade words', A.spawnSites([{ kind: 'radar', x: 0, z: 0 }]).length === 1 && A.sites.includes('fuel') && A.upgradeInfo('armour', 3).includes('30%') && typeof A.lines.mSunk[1] === 'string');
  combat.reset(); combat.enabled = false; game.scenery = null;
}

// ---------------------------------------------------------------- round 5: free flight's wingman
{
  const A = game.arsenal;
  said.length = 0;
  combat.reset(); combat.enabled = true; emit('begin', { mode: 'free' });
  check('free flight has no wingman unless asked for', A.wingman === false && combat.friendsAlive === 0);
  A.setWingman(true);
  check('switched on, one arrives, and the choice is kept', combat.friendsAlive === 1 && A.friends[0].friend === true && game.store.get('wingman', '0') === '1', A.friends.map(f => f.name).join());
  emit('end'); combat.reset(); emit('begin', { mode: 'free' });
  check('the next sortie starts with it on the wing, and it says so', combat.friendsAlive === 1 && said.includes('wJoin'), said.join());
  combat.setEnabled(true); emit('tick', 1 / 60, {}, 5);
  check('cleared away with the rest of the sky, it is back at once', combat.friendsAlive === 1);
  combat._hitFriend(A.friends[0], 999); emit('tick', 1 / 60, {}, 6);
  const gone = combat.friendsAlive;
  time += 31; emit('tick', 1 / 60, {}, time + 31);
  check('shot down, it is replaced half a minute later', gone === 0 && combat.friendsAlive === 1, `${gone} then ${combat.friendsAlive}`);
  combat.reset(); emit('begin', { mode: 'mission' });
  check('a mission gets none but those it sends itself', combat.friendsAlive === 0 && A.spawnFriends(2).length === 2 && combat.friendsAlive === 2);
  A.setWingman(false); combat.reset(); combat.enabled = false;
  check('switched off, it is forgotten', A.wingman === false && game.store.get('wingman', '1') === '0');
}

// ---------------------------------------------------------------- round 8: one sent home, and the one order button
{
  const A = game.arsenal;
  check('the order\'s controls are named: the touchpad or Create, and never one press straight after another', A.orderKeys.attack.pad === 'Touchpad or Create' && !/again/i.test(A.orderKeys.cover.pad) && A.orderKeys.attack.key === 'B' && A.orderKeys.cover.key === 'N', JSON.stringify(A.orderKeys));
  started = true; combat.reset(); emit('begin', { mode: 'mission' });
  const [a, b, d, e] = A.spawnFriends(4);
  said.length = 0;
  A.sendHome(a);
  const whole = said.filter(k => k === 'wHit').length;
  b.hp = b.maxHp * 0.4; A.sendHome(b);
  const hurt = said.filter(k => k === 'wHit').length;
  d.hp = d.maxHp * 0.4; A.sendHome(d, { quiet: true });
  const quiet = said.filter(k => k === 'wHit').length;
  combat._hitFriend(e, e.maxHp * 0.8);
  check('sent home whole, a friend does not say it is hit; hurt, it does; quietly, never; hit hard, it still does', whole === 0 && hurt === 1 && quiet === 1 && e.home && said.filter(k => k === 'wHit').length === 2, `${whole} ${hurt} ${quiet} ${said.join()}`);
  // the one button (the touch button, the touchpad or Create): no target chosen, and the display says why it covers
  combat.reset(); emit('begin', { mode: 'mission' });
  A.spawnFriends(1); combat.target = null; drawn.text.length = 0;
  const ok = game.controls.on.order(); emit('hud', hud, {}, time);
  check('the one button with no target chosen gives "Cover me", and the display says why', ok === true && combat.ordered === 'cover' && drawn.text.some(t => /COVERING YOU \(NO TARGET CHOSEN\)$/.test(t)), drawn.text.filter(t => /COVER|TARGET/.test(t)).join(' | '));
  combat.target = combat.spawn(1, { kind: 'fighter', hold: 999 })[0]; drawn.text.length = 0;
  game.controls.on.order(); emit('hud', hud, {}, time);
  const attack = combat.ordered === 'attack' && drawn.text.some(t => /: ON YOUR TARGET$/.test(t));
  drawn.text.length = 0; game.controls.on.order(); emit('hud', hud, {}, time);
  check('with a target chosen: "Attack my target", then "Cover me" and nothing more said of it', attack && combat.ordered === 'cover' && drawn.text.some(t => /: COVERING YOU$/.test(t)), drawn.text.filter(t => /COVER|TARGET/.test(t)).join(' | '));
  combat.reset(); combat.enabled = false; started = false;
}

// ---- round 9: what the player is told about a missile (src/warning.js)
{
  const { PLAYER_TARGET } = await import('../src/combat.js');
  const { FLARE_WITH, metres } = await import('../src/warning.js');
  started = true; combat.reset(); combat.setLevel('normal');
  const f = flight, say = () => { drawn.text.length = 0; emit('hud', hud, {}, time); return drawn.text.join(' | '); };
  let now = 100;
  const step = (secs, input = still) => { for (let i = 0; i < secs * 60; i++) { f.update(1 / 60, input); if (f.shift.lengthSq() > 0) combat.shift(f.shift); combat.update(1 / 60, input, now); now += 1 / 60; emit('tick', 1 / 60, input, now); } };
  step(0.1);
  check('nothing after the player: not a word', !/LOCKED|TURN|FLARES| M$/.test(say()), say());
  const [e] = combat.spawn(1, { kind: 'fighter', hold: 0 });
  e.pos.copy(f.pos).addScaledVector(f.forward, -1500); e.fwd.copy(f.forward); e.cooldown = 0;
  for (let i = 0; i < 300 && !combat.threat; i++) step(1 / 60);
  combat.now = 0.1;          // (it blinks: looked at while it is lit)
  check('somebody locking on: "LOCKED ON"', !!combat.threat && /LOCKED ON/.test(say()), say());
  for (let i = 0; i < 300 && !combat.inbound; i++) step(1 / 60);
  const first = say();
  check('the first missile: its distance, "Turn hard across it" and the flare button', combat.inbound === 1 && /\d+ M/.test(first) && first.includes(`TURN HARD ACROSS IT. FLARES: ${FLARE_WITH.key.toUpperCase()}`), first);
  const a = +first.match(/(\d+) M/)[1]; step(1); const b = +say().match(/(\d+) M/)[1];
  check('its distance falls', b < a, `${a} then ${b}`);
  combat.player.flares = 0;
  check('no flares left is said plainly', /NO FLARES/.test(say()), say());
  toasts.length = 0; combat.player.flareT = 0; combat.flare();
  check('pressing for a flare that is not there says so, and what to do instead', toasts.some(t => /No flares: turn hard/.test(t)), toasts.join());
  // two evaded, and the lesson is over for good
  const m = combat.missiles.find(x => x.alive && x.target === PLAYER_TARGET);
  m.target = null; combat._lost(m); combat._end(m);
  const shoot = () => combat._launch(f.pos.clone().addScaledVector(f.forward, -2000), f.forward, 500, PLAYER_TARGET, false);
  const two = shoot(); const second = say(); two.target = null; combat._lost(two); combat._end(two);
  shoot(); const third = say();
  check('the second missile teaches still, the third does not: two were evaded', /TURN HARD/.test(second) && !/TURN HARD|FLARES:/.test(third) && saved.get('missile-lesson') === '2,2', `${saved.get('missile-lesson')}; ${third}`);
  check('metres in hundreds far off, in twenties close', metres(2349) === 2300 && metres(655) === 660 && metres(4) === 0);
  // flares come back
  combat.reset(); step(0.1); combat.player.flares = 0; combat.player.flareAt = 0; step(41);
  check('spent flares come back, one each 20 s on Normal', combat.player.flares === 2, `${combat.player.flares} after 41 s`);
  combat.reset(); combat.enabled = false; started = false;
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
