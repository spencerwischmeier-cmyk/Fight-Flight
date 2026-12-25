// The hangar's joining code (src/hangar.js) in plain Node: the real saved record, the real flying (src/flight.js)
// and the real fight (src/combat.js) behind a stand-in page. It checks that the jet chosen reaches the flying
// (its own numbers, upgrades on top), the jet on screen, and the fight (armour and missiles, fitted as a sortie
// starts), and that the first jet is left exactly as it always was.
// usage: node tools/hangarjointest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { AIRFRAMES, airframeById } from '../src/airframes.js';

// a stand-in page: every element takes whatever is done to it and shows nothing
const el = () => ({ hidden: false, disabled: false, textContent: '', innerHTML: '', dataset: {}, style: { setProperty() {}, getPropertyValue() { return ''; } }, classList: { toggle() {}, add() {}, remove() {} },
  firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], addEventListener() {}, append() {}, appendChild() {}, focus() {}, setAttribute() {}, getAttribute() { return null; },
  getClientRects() { return []; }, getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }, closest() { return null; }, querySelector() { return el(); }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { hidden: false, getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el(), addEventListener() {} };
globalThis.addEventListener = () => {};
globalThis.MutationObserver = class { observe() {} };
globalThis.innerWidth = 844; globalThis.innerHeight = 390;
const { game, on, emit } = await import('../src/game.js');
const { install } = await import('../src/hangar.js');

const { PAY } = await import('../src/progress.js');
const PAY_FIGHTER = PAY.kind.fighter;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

const flight = new Flight({ pitch: 0 });
const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c);
combat.setEnabled(false);
const kept = new Map(), shown = [], notices = [];
Object.assign(game, {
  flight, combat, world, rig: { orbit: 0, mode: 'orbit' }, camera: new THREE.PerspectiveCamera(), ui: { start: el(), toast: el() }, params: new URLSearchParams(''), started: false, time: 0,
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  jet: { airframeId: 'sf26', paintId: 'grey', setPaint(s) { this.paintId = s.id; }, setAirframe(id, scheme) { this.airframeId = id; shown.push(id); if (scheme) this.paintId = scheme.id; } },
  toast(text) { notices.push(text); }, sound: { say() { return true; }, play() {}, setScene() {}, beep() {}, click() {} },
  begin(opts) { game.started = true; combat.reset(); emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
// the arsenal part installs before the hangar, and sets the fight's upgrade numbers as a sortie starts
on('begin', () => combat.setUpgrades(game.progress?.upgrades ?? null));
install();
const p = game.progress, tune = () => ({ ...flight.tune });
const sortie = () => { game.begin({ mode: 'free' }); const r = { hit: combat.up.hit, ammo: combat.up.ammo, loaded: combat.player.ammo, by: combat.up.airframe, reload: combat.up.reload, flares: combat.player.flares }; game.end(); return r; };

// ---- the first jet: nothing changes
{
  check('a new pilot flies the first jet, and the fight is told so', p.selected.jet === 'sf26' && p.airframe.id === 'sf26' && p.airframe.armour === 1 && p.airframe.missiles === 60 && game.jet.airframeId === 'sf26');
  check("the first jet's flying numbers are all exactly 1 (and it has no steering jets)", Object.entries(tune()).every(([k, v]) => v === (k === 'vector' ? 0 : 1)), JSON.stringify(tune()));
  const s = sortie();
  check('the first jet fights exactly as before: full damage, 60 missiles', s.hit === 1 && s.ammo === 60 && s.loaded === 60 && s.by === 'sf26', JSON.stringify(s));
}
// ---- the delta
{
  const d = airframeById('dl9');
  p.earn(40000, 'test');
  check('buying the delta makes it the jet flown', p.buy('jet', 'dl9') === 'ok' && p.selected.jet === 'dl9' && p.airframe.id === 'dl9');
  check('its numbers go into the flying at once', flight.tune.top === d.fly.top && flight.tune.thrust === d.fly.thrust && flight.tune.turn === d.fly.turn && flight.tune.roll === d.fly.roll, JSON.stringify(tune()));
  let s = sortie();
  check('in the fight it takes more from each hit and carries 44 missiles', Math.abs(s.hit - 1 / 0.8) < 1e-12 && s.ammo === 44 && s.loaded === 44 && s.by === 'dl9', JSON.stringify(s));
  check('the right jet is on screen when flying starts', game.jet.airframeId === 'dl9');
  s = sortie();
  check('a second sortie is not fitted twice', Math.abs(s.hit - 1.25) < 1e-12 && s.ammo === 44, JSON.stringify(s));
  p.buy('upgrade', 'missiles'); p.buy('upgrade', 'missiles'); p.buy('upgrade', 'armour'); p.buy('upgrade', 'agility');
  s = sortie();
  check('upgrades apply on top: 64 missiles, armour level 1 over the lighter airframe, a tighter turn', s.ammo === 64 && s.loaded === 64 && Math.abs(s.hit - 0.9 / 0.8) < 1e-12 && s.reload < 1 && Math.abs(flight.tune.turn - 1.05 * d.fly.turn) < 1e-12, JSON.stringify({ ...s, turn: flight.tune.turn }));
  // a hit really costs more: the same missile strike on each jet
  const cost = id => { p.select('jet', id); game.begin({ mode: 'free' }); combat.player.invuln = 0; combat._hitPlayer(); const dmg = combat.player.damage; game.end(); return dmg; };
  p.buy('jet', 'st44');
  const [a, b, c] = ['dl9', 'sf26', 'st44'].map(cost);
  check('one hit costs the delta most and the striker least', a > b && b > c && c > 0, `${a.toFixed(1)} > ${b.toFixed(1)} > ${c.toFixed(1)} damage`);
}
// ---- the striker
{
  const k = airframeById('st44');
  p.select('jet', 'st44');
  const s = sortie();
  check('the striker carries 84 missiles (104 with the upgrade at level 2) and shrugs off more', s.ammo === 104 && s.loaded === 104 && Math.abs(s.hit - 0.9 / 1.3) < 1e-12 && s.by === 'st44', JSON.stringify(s));
  check('...and is fastest, with the wide turn', flight.tune.top === k.fly.top && Math.abs(flight.tune.turn - 1.05 * k.fly.turn) < 1e-12);
  p.earn(400000, 'test'); for (const j of AIRFRAMES) if (!p.owns('jet', j.id)) p.buy('jet', j.id);      // (however many jets the table holds)
  p.select('jet', 'st44');
  check('a record with every jet has the medal for it', !!p.medals['all-jets'] && !!p.medals['first-upgrade']);
}
// ---- back to the first jet, and a fight that fits the airframe itself
{
  p.select('jet', 'sf26');
  let s = sortie();
  check('back in the first jet the airframe changes nothing', Math.abs(s.hit - 0.9) < 1e-12 && s.ammo === 80 && flight.tune.top === 1 && Math.abs(flight.tune.turn - 1.05) < 1e-12, JSON.stringify(s));
  p.select('jet', 'dl9');
  const stop = on('begin', () => {});      // (keeps the order of listeners as it is)
  const setUp = combat.setUpgrades.bind(combat);
  combat.setUpgrades = u => { const up = setUp(u); up.airframe = 'dl9'; up.ammo = 50; return up; };      // as if the fight had read game.progress.airframe itself
  s = sortie();
  check('when the fight marks that it has fitted the airframe, the hangar stands aside', s.ammo === 50 && Math.abs(s.hit - 0.9) < 1e-12, JSON.stringify(s));
  combat.setUpgrades = setUp; stop();
  const again = JSON.parse(kept.get('pilot'));
  check('the jets and the one flown are in the save', again.v === 4 && again.owned.jets.slice(0, 3).join() === 'sf26,dl9,st44' && again.owned.jets.length === AIRFRAMES.filter(a => !a.prize).length && again.selected.jet === 'dl9');
  check('every jet in the table can be flown', AIRFRAMES.every(a => p.tryOut(a.id) && flight.tune.top === a.fly.top * 1 && p.airframe.missiles === a.missiles));
  p.tryOut(null);
}
// ---- round 6: a friend's kill, through the real fight: it is the friend's, and the mission still sees one jet fewer
{
  if (game.started) game.end();
  p.select('jet', 'sf26');
  game.begin({ mode: 'free' }); game.time += 30;
  const heard = [], stop = on('kill', (left, how) => heard.push(`${how}:${left}`));
  const foes = combat.spawn(2, { kind: 'fighter', distance: 3000 });
  const friend = combat.spawnFriends?.(1, {})?.[0] ?? { kills: 0, name: 'Ember Two', friend: true };
  emit('hit', 1);                                 // (anything that makes the record count the sortie, so the kills below are the only pay)
  const was = { credits: p.credits, kills: p.kills, own: p.flownIn('sf26').kills, missile: p.stats.missileKills, mine: combat.player.kills };
  combat._kill(foes[0], 'missile', friend);
  check("the real fight sends a friend's kill as 'friend', with one enemy fewer left", heard.length === 1 && heard[0] === 'friend:1' && friend.kills === 1 && combat.player.kills === was.mine, heard.join());
  check('...and the record is paid nothing and counts nothing for it', p.credits === was.credits && p.kills === was.kills && p.stats.missileKills === was.missile && p.flownIn('sf26').kills === was.own, `${p.credits - was.credits} credits, ${p.kills - was.kills} kills`);
  combat._kill(foes[1], 'missile');
  check("the player's own kill straight after pays and counts", heard[1] === 'missile:0' && p.kills === was.kills + 1 && p.credits >= was.credits + PAY_FIGHTER && p.flownIn('sf26').kills === was.own + 1, `${heard.join()} +${p.credits - was.credits}`);
  stop(); game.end();
}
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
