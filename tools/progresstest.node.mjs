// Checks the pilot's saved record (src/progress.js) with no browser: earning, spending, paint, medals, bad saves.
// usage: node tools/progresstest.node.mjs
import { GRADE_PAY } from '../src/progress-career.js';
import { Progress, read, fresh, PAY, VERSION, KEY, oncePay } from '../src/progress.js';
import { PAINTS, FREE_PAINTS, paintById } from '../src/paint.js';
import { MEDALS } from '../src/medals.js';
import { UPGRADES, MAX_LEVEL, PRICES, upgradePrice, effect, weaponPrice, WEAPON_PRICES, FIGHT } from '../src/upgrades.js';
import { ENGINE, AGILITY, BOOST } from '../src/flight.js';
import { AIRFRAMES, FIRST_JET, airframeById, bars, JET_IDS, SHOP, PACE, minutesFor, handling, carries } from '../src/airframes.js';
import { MISSION_KINDS, missionKind, kindsWon } from '../src/medals.js';
import { MISSIONS } from '../src/mission-data.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

// a stand-in for the device: one saved string, a clock we move by hand, and a list of the news sent
function rig(saved = null) {
  const box = { saved, now: 0, news: [], saves: 0 };
  box.p = new Progress({
    load: () => box.saved, save: t => { box.saved = t; box.saves++; }, clock: () => box.now,
    announce: (name, detail) => box.news.push([name, detail]),
  });
  box.rose = () => box.news.filter(n => n[0] === 'grade').reduce((n, g) => n + g[1].pay, 0);      // (round 11: what the grades given out so far have paid, at the end of a flight)
  box.medals = () => box.news.filter(n => n[0] === 'medal').map(n => n[1].id);
  return box;
}

// ---- a new pilot
{
  const r = rig();
  check('a new pilot starts with nothing', r.p.credits === 0 && r.p.kills === 0 && Object.keys(r.p.medals).length === 0);
  check('the free paints are owned from the start', FREE_PAINTS.length === 6 && FREE_PAINTS.every(id => r.p.owns('paint', id)), FREE_PAINTS.join(' '));
  check('the factory coat is on the jet', r.p.selected.paint === 'grey' && r.p.selected.jet === r.p.owned.jets[0]);
  check('fifteen schemes: the factory coat and two more free, eight to buy, one to win, three of your own', PAINTS.length === 15 && PAINTS.filter(p => p.price > 0).length === 8 && PAINTS.filter(p => p.won).length === 1 && r.p.buy('paint', 'nightwharf') === 'unknown' && r.p.price('paint', 'nightwharf') === null);
  check('every scheme has a name, a price and three swatch colours', PAINTS.every(p => p.name && p.price >= 0 && p.swatch.length === 3 && p.about));
  const sound = f => Array.isArray(f.on) && f.on.length > 0 && f.on.every(w => ['top', 'bottom', 'fin'].includes(w)) && /^#|^rgb/.test(f.col) && f.pts.length >= 3 && f.pts.every(q => q.length === 2 && q.every(Number.isFinite));
  check('every shape a scheme paints is a sound one', PAINTS.every(p => (p.shapes ?? []).every(sound)) && PAINTS.filter(p => p.plain).length === 1 && PAINTS[0].factory === true && PAINTS[1].plain === true);
  check('every medal has a name and a plain condition, and none is listed twice', MEDALS.length >= 15 && new Set(MEDALS.map(m => m.id)).size === MEDALS.length && MEDALS.every(m => m.id && m.name && m.how && m.mark && typeof m.test === 'function'));
  check('medal and paint ids are all different', new Set(MEDALS.map(m => m.id)).size === MEDALS.length && new Set(PAINTS.map(p => p.id)).size === PAINTS.length);
  check('nothing is saved until something happens', r.saves === 0 && r.saved === null);
}

// ---- earning in a fight
{
  const r = rig();
  r.p.begin(); r.p.wave();
  r.now = 30; r.p.kill(2, 'missile');
  check('a missile kill pays (and the first sortie in an aircraft pays its bonus once it has lasted ten seconds)', r.p.credits === PAY.missile + PAY.firstFlight && r.p.stats.missileKills === 1, `credits ${r.p.credits}`);
  check('the first kill earns a medal and says so', r.p.medals['first-kill'] === 1 && r.medals().includes('first-kill'));
  check('the record is saved as it changes', r.saves >= 1 && JSON.parse(r.saved).credits === PAY.missile + PAY.firstFlight && JSON.parse(r.saved).v === VERSION);
  check('everyone is told the record changed', r.news.some(n => n[0] === 'progress:change' && n[1] === r.p.record));
  r.p.kill(1, 'gun');
  check('a gun kill pays more and is counted apart', r.p.credits === PAY.missile + PAY.gun + PAY.firstFlight && r.p.stats.gunKills === 1 && r.p.medals['gun-kill'] === 1);
  r.p.kill(0, 'missile'); r.p.clear();
  check('a wave cleared without a hit pays and earns its medal', r.p.stats.cleanWaves === 1 && r.p.medals['clean-wave'] === 1 && r.p.credits === 2 * PAY.missile + PAY.gun + PAY.clear + PAY.firstFlight);
  check('a sortie counts once it has lasted ten seconds', r.p.stats.sorties === 1);
  r.p.wave(); r.p.hit(34); r.p.kill(0, 'missile'); r.p.clear();
  check('a wave cleared after a hit is not a clean one', r.p.stats.cleanWaves === 1 && r.p.stats.waves === 2 && r.p.stats.hits === 1);
  r.p.kill(3, 'missile');
  check('five kills in one life earns its medal', r.p.stats.bestStreak === 5 && r.p.medals.streak === 1);
  r.p.hit(100);
  check('being shot down is counted', r.p.stats.shotDown === 1);
  r.p.respawn(); r.p.kill(1, 'missile');
  check('and the run of kills starts again', r.p.stats.bestStreak === 5 && r.p.kills === 6);
  r.now = 95; r.p.end();
  check('time flown is added up', Math.abs(r.p.stats.time - 95) < 1e-6, `time ${r.p.stats.time}`);
  r.now = 400; r.p.end();
  check('time on the title screen is not flying time', Math.abs(r.p.stats.time - 95) < 1e-6);
  const before = r.medals().length;
  r.p.begin(); r.now = 402; r.p.end();
  check('a two-second false start is not a sortie', r.p.stats.sorties === 1);
  r.p.kill(0, 'missile');
  check('a medal is announced only once', r.medals().length === before && new Set(r.medals()).size === r.medals().length);
}

// ---- ten sorties, fifty kills
{
  const r = rig();
  for (let i = 0; i < 10; i++) { r.p.begin(); r.now += 20; r.p.end(); r.now += 5; }
  check('ten sorties earns its medal', r.p.stats.sorties === 10 && r.p.medals.regular === 1, `sorties ${r.p.stats.sorties}`);
  r.p.begin();
  for (let i = 0; i < 50; i++) r.p.kill(1, i % 5 ? 'missile' : 'gun');
  check('ten and fifty kills earn their medals', r.p.medals['ten-kills'] === 1 && r.p.medals['fifty-kills'] === 1 && r.p.kills === 50);
}

// ---- missions
{
  const r = rig();
  r.p.begin();
  let pay = r.p.missionEnd({ id: 'm1', won: false, score: 300, rank: null, kills: 2, time: 80, damage: 100, losses: 3 });
  check('a lost mission pays nothing but is counted', pay === 0 && r.p.credits === 0 && r.p.stats.missionsFlown === 1 && r.p.stats.missionsCleared === 0 && !r.p.medals['mission-one']);
  pay = r.p.missionEnd({ id: 'm1', won: true, score: 4200, rank: 'B', kills: 6, time: 200, damage: 34, losses: 0 });
  check('a mission cleared pays by rank, and its first win pays a bonus', pay === PAY.mission + PAY.rank.B + PAY.firstWin && r.p.credits === pay && r.p.lastPay.n === pay && r.p.medals['mission-one'] === 1);
  check('the best rank and score are kept', r.p.missions.m1.rank === 'B' && r.p.missions.m1.score === 4200 && r.p.bestRank === 'B');
  pay = r.p.missionEnd({ id: 'm1', won: true, score: 9000, rank: 'S', kills: 6, time: 150, damage: 0, losses: 0 });
  check('the bonus is paid once a mission, not again on the second win', pay === PAY.mission + PAY.rank.S);
  check('an S rank earns its medal', r.p.missions.m1.rank === 'S' && r.p.medals['s-rank'] === 1 && r.p.bestRank === 'S');
  r.p.missionEnd({ id: 'm1', won: true, score: 100, rank: 'C', kills: 6, time: 400, damage: 68, losses: 1 });
  check('a worse run does not lower the best', r.p.missions.m1.rank === 'S' && r.p.missions.m1.score === 9000 && r.p.missions.m1.cleared === 3);
  r.p.missionEnd(null); r.p.missionEnd({ won: true }); r.p.missionEnd({ id: '__proto__', won: true, rank: 'A' });
  check('odd mission news does no harm', r.p.stats.missionsCleared === 5 && Object.keys(r.p.missions).length === 1 && ({}).rank === undefined);
}

// ---- spending and paint
{
  const r = rig();
  check('cannot spend what is not there', r.p.spend(50) === false && r.p.credits === 0);
  r.p.earn(2000, 'test');
  check('earn adds, spend takes', r.p.spend(400) === true && r.p.credits === 1600);
  check('nonsense amounts change nothing', r.p.earn(-50) === 0 && r.p.earn(NaN) === 0 && r.p.earn('9') === 0 && r.p.spend(-50) === true && r.p.credits === 1600);
  check('a scheme not owned cannot be chosen', r.p.select('paint', 'night') === false && r.p.selected.paint === 'grey');
  check('too dear: not bought', r.p.buy('paint', 'display') === 'short' && !r.p.owns('paint', 'display') && r.p.credits === 1600);
  check('buying takes the price and puts the paint on', r.p.buy('paint', 'night') === 'ok' && r.p.credits === 1600 - paintById('night').price && r.p.selected.paint === 'night' && r.p.owns('paint', 'night'));
  check('buying earns its medal', r.p.medals['new-colours'] === 1 && r.medals().includes('new-colours'));
  check('cannot buy twice, or buy what does not exist', r.p.buy('paint', 'night') === 'owned' && r.p.buy('paint', 'tartan') === 'unknown' && r.p.buy('jet', 'night') === 'unknown' && r.p.credits === 100);
  check('a free scheme can be chosen', r.p.select('paint', 'storm') === true && r.p.selected.paint === 'storm');
  // the next start-up reads the same record back
  const again = rig(r.saved);
  check('the record comes back after a restart', again.p.credits === 100 && again.p.selected.paint === 'storm' && again.p.owns('paint', 'night') && again.p.medals['new-colours'] === 1 && again.p.stats.bought === 1);
  check('reading a record back announces nothing', again.news.length === 0 && again.saves === 0);
  again.p.wipe();
  check('wiping starts again', again.p.credits === 0 && !again.p.owns('paint', 'night') && again.p.selected.paint === 'grey');
}

// ---- damaged saves
{
  const plain = JSON.stringify(fresh());
  for (const [name, text] of [['nothing', null], ['an empty string', ''], ['not JSON', '{"credits": 12'], ['a number', '42'], ['a list', '[1,2]'], ['null', 'null'], ['a string', '"hello"']]) {
    check(`a save that is ${name} gives a fresh record`, JSON.stringify(read(text)) === plain);
  }
  const bad = read(JSON.stringify({
    v: 99, credits: -500, stats: { missileKills: 'lots', gunKills: 3.7, time: 1e999, sorties: null, extra: 5 },
    missions: { m1: { cleared: 2, rank: 'Z', score: 'x' }, m2: 7, m3: { cleared: 1, rank: 'A', score: 1200.9 } },
    medals: { 'first-kill': true, 'no-such-medal': 1 }, owned: { paints: ['night', 'tartan', 5, 'night'], jets: 'all' },
    selected: { paint: 'display', jet: 'rocket' },
  }));
  check('bad numbers are put back to nought', bad.credits === 0 && bad.stats.missileKills === 0 && bad.stats.gunKills === 3 && bad.stats.time === 0 && bad.stats.sorties === 0 && !('extra' in bad.stats));
  check('bad missions are dropped or mended', bad.missions.m1.rank === null && bad.missions.m1.score === 0 && !('m2' in bad.missions) && bad.missions.m3.rank === 'A' && bad.missions.m3.score === 1200);
  check('unknown medals and paints are dropped', bad.medals['first-kill'] === 1 && !('no-such-medal' in bad.medals) && bad.owned.paints.join() === 'grey,plain,storm,own1,own2,own3,night');
  check('a chosen paint that is not owned falls back to grey', bad.selected.paint === 'grey' && bad.selected.jet === bad.owned.jets[0]);
  const half = read('{"credits": 750.9, "owned": null, "selected": "x", "stats": [], "medals": "many"}');
  check('half a record keeps what it can', half.credits === 750 && half.owned.paints.join() === 'grey,plain,storm,own1,own2,own3' && half.selected.paint === 'grey');
  const thrower = new Progress({ load: () => { throw new Error('storage is off'); }, save: () => { throw new Error('storage is full'); } });
  thrower.begin(); thrower.kill(0, 'gun');
  check('storage that throws does not stop the game', thrower.credits === PAY.gun);
  // a save from before a medal existed gets the medal quietly
  const old = fresh(); old.stats.missileKills = 12;
  const o = rig(JSON.stringify(old));
  check('an older save is given the medals it already deserves, quietly', o.p.medals['first-kill'] === 1 && o.p.medals['ten-kills'] === 1 && o.medals().length === 0);
  check('the storage key is our own', KEY === 'pilot');
}

// ---- upgrades: five lines, three levels each, bought one level at a time
{
  const r = rig(), p = r.p, lines = ['engine', 'agility', 'armour', 'missiles', 'flares'];
  check('five upgrade lines, all at level 0 on a new jet', UPGRADES.map(u => u.id).join() === lines.join() && lines.every(id => p.upgrades[id] === 0) && Object.keys(p.upgrades).length === 5);
  check('every line has a name and says what it is for', UPGRADES.every(u => u.name && u.about && u.about.length < 80));
  check('three levels, each dearer than the last', MAX_LEVEL === 3 && PRICES.length === 3 && PRICES[0] < PRICES[1] && PRICES[1] < PRICES[2] && upgradePrice(0) === null && upgradePrice(4) === null && upgradePrice(1) === PRICES[0]);
  check('no credits: nothing is bought', p.buy('upgrade', 'engine') === 'short' && p.upgrades.engine === 0 && p.credits === 0 && r.saves === 0);
  p.earn(PRICES[0] - 1, 'test');
  check('one credit short is still short', p.buy('upgrade', 'engine') === 'short' && p.upgrades.engine === 0 && p.credits === PRICES[0] - 1);
  p.earn(1, 'test');
  check('the price says what the next level costs', p.price('upgrade', 'engine') === PRICES[0] && p.price('upgrade', 'wings') === null && p.price('paint', 'night') === paintById('night').price && p.price('paint', 'grey') === null);
  check('with the credits, level 1 is bought and paid for', p.buy('upgrade', 'engine') === 'ok' && p.upgrades.engine === 1 && p.credits === 0 && p.stats.spent === PRICES[0] && p.price('upgrade', 'engine') === PRICES[1]);
  check('the level is saved, and everyone is told', JSON.parse(r.saved).upgrades.engine === 1 && r.news.at(-1)[0] === 'progress:change');
  check('buying an upgrade is not buying paint', p.stats.bought === 0 && !p.medals['new-colours']);
  check('a line that does not exist cannot be bought', p.buy('upgrade', 'wings') === 'unknown' && p.buy('upgrade', '__proto__') === 'unknown' && p.buy('upgrade', 'constructor') === 'unknown' && p.buy('upgrade') === 'unknown');
  p.earn(100000, 'test');
  check('levels go up one at a time to 3, then stop', p.buy('upgrade', 'engine') === 'ok' && p.buy('upgrade', 'engine') === 'ok' && p.upgrades.engine === 3 && p.buy('upgrade', 'engine') === 'max' && p.upgrades.engine === 3 && p.price('upgrade', 'engine') === null);
  check('the three levels cost what the list says', p.stats.spent === PRICES[0] + PRICES[1] + PRICES[2] && p.credits === 100000 - PRICES[1] - PRICES[2]);
  for (const id of lines) while (p.buy('upgrade', id) === 'ok');
  check('every line can be taken to the top', lines.every(id => p.upgrades[id] === 3) && p.stats.spent === 5 * (PRICES[0] + PRICES[1] + PRICES[2]));
  const again = rig(r.saved);
  check('the levels come back after a restart', lines.every(id => again.p.upgrades[id] === 3) && again.p.credits === p.credits && again.p.stats.spent === p.stats.spent);
  again.p.wipe();
  check('wiping puts every line back to 0', lines.every(id => again.p.upgrades[id] === 0));
  // what the hangar says each level does: plain words with the numbers, different at every level
  const fly = { ENGINE, AGILITY, BOOST };
  const said = lines.map(id => [0, 1, 2, 3].map(l => effect(id, l, fly)));
  check('every level of every line is described, each differently', said.every(w => w.every(t => t && /[0-9]|Standard/.test(t)) && new Set(w).size === 4), said.map(w => w[3]).join(' | '));
  check('the engine words match the flying', effect('engine', 0, fly) === 'Top speed 972' && effect('engine', 3, fly) === `Top speed ${Math.round(BOOST * ENGINE.top[3] * 1.944).toLocaleString('en-US')}, speeds up 45% quicker`, effect('engine', 3, fly));
  check('each list of numbers has a level 0 that changes nothing', [ENGINE.top, ENGINE.thrust, AGILITY.turn, AGILITY.roll].every(l => l.length === 4 && l[0] === 1 && l[3] > l[2] && l[2] > l[1] && l[1] > 1)
    && FIGHT.armour.less[0] === 0 && FIGHT.missiles.carried[0] === 60 && FIGHT.missiles.quicker[0] === 0 && FIGHT.flares.carried[0] === 3);
}

// ---- special weapons: the first is free, the rest are bought, and one is carried
{
  const r = rig(), p = r.p;
  check('a new pilot owns no special weapon until the hangar hands over the free one', p.owned.weapons.length === 0 && p.selected.weapon === null && !p.owns('weapon', 'quartet'));
  check('the free one is handed over once', p.give('weapon', 'quartet') === true && p.give('weapon', 'quartet') === true && p.owned.weapons.join() === 'quartet' && p.credits === 0 && r.saves === 1);
  check('and can be carried', p.select('weapon', 'quartet') === true && p.selected.weapon === 'quartet' && JSON.parse(r.saved).selected.weapon === 'quartet');
  check('the first weapon in the list is free, the rest cost more each', weaponPrice(0) === 0 && weaponPrice(1) > 0 && weaponPrice(2) > weaponPrice(1) && weaponPrice(9) === WEAPON_PRICES.at(-1) && weaponPrice(-3) === 0);
  check('one not owned cannot be carried', p.select('weapon', 'sunlance') === false && p.selected.weapon === 'quartet');
  check('no credits: not bought', p.buy('weapon', 'sunlance', 2000) === 'short' && !p.owns('weapon', 'sunlance'));
  p.earn(2500, 'test');
  check('bought with the credits, and carried at once', p.buy('weapon', 'sunlance', 2000) === 'ok' && p.owns('weapon', 'sunlance') && p.selected.weapon === 'sunlance' && p.credits === 500 && p.stats.spent === 2000);
  check('cannot be bought twice, or without a sound price or name', p.buy('weapon', 'sunlance', 2000) === 'owned' && p.buy('weapon', 'cinder') === 'unknown' && p.buy('weapon', 'cinder', -5) === 'unknown' && p.buy('weapon', 'cinder', NaN) === 'unknown'
    && p.buy('weapon', '', 0) === 'unknown' && p.buy('weapon', '__proto__', 0) === 'unknown' && p.buy('weapon', 7, 0) === 'unknown' && p.credits === 500);
  check('the other can be carried again', p.select('weapon', 'quartet') === true && p.selected.weapon === 'quartet');
  const again = rig(r.saved);
  check('weapons owned and the one carried come back after a restart', again.p.owned.weapons.join() === 'quartet,sunlance' && again.p.selected.weapon === 'quartet');
}

// ---- the sortie: what one flight came to (for the card on the title screen)
{
  const r = rig(), p = r.p;
  check('no sortie to speak of before the first flight', p.lastSortie === null);
  p.begin(); p.wave(); r.now = 20; p.kill(1, 'missile'); p.kill(0, 'gun'); p.clear(); r.now = 61.5; p.end();
  const s = p.lastSortie;
  check('a free flight is added up: kills, time, credits', s.mode === 'free' && s.kills === 2 && Math.abs(s.time - 61.5) < 1e-9 && s.credits === PAY.missile + PAY.gun + PAY.clear + PAY.firstFlight && s.first === true && s.shotDown === 0, JSON.stringify(s));
  check('with the medals earned on it, by name', ['First kill', 'Close work', 'Untouched'].every(n => s.medals.includes(n)) && s.medals.length === 3, s.medals.join(', '));
  r.now = 100; p.begin('mission'); r.now = 130; p.kill(0, 'missile'); p.hit(100); r.now = 140; p.end();
  const m = p.lastSortie;
  check('the next flight starts its own count, and says what kind it was', m.mode === 'mission' && m.kills === 1 && Math.abs(m.time - 40) < 1e-9 && m.credits === PAY.missile && m.shotDown === 1 && m.medals.length === 0, JSON.stringify(m));
  p.end();
  check('ending twice changes nothing', p.lastSortie === m);
  // the tenth sortie earns its medal as it ends: that belongs on the card too
  const t = rig(JSON.stringify({ ...fresh(), stats: { ...fresh().stats, sorties: 9 } }));
  t.p.begin(); t.now = 4; t.p.end();
  check('a false start of a few seconds is no sortie', t.p.stats.sorties === 9 && t.p.lastSortie.time === 4 && t.p.lastSortie.medals.length === 0);
  t.p.begin(); t.now = 30; t.p.end();
  check('a medal earned as the flight ends is on its card', t.p.stats.sorties === 10 && t.p.lastSortie.medals.join() === 'Regular');
}

// ---- a mission left by the pause menu is not a defeat
{
  const r = rig(), p = r.p;
  p.begin('mission');
  check('a mission that was quit pays nothing and is not counted as flown', p.missionEnd({ id: 'last-light', won: false, quit: true, score: 0, rank: null }) === 0 && p.stats.missionsFlown === 0 && p.stats.missionsCleared === 0 && r.saves === 0);
  check('a mission lost is counted as flown', p.missionEnd({ id: 'last-light', won: false, score: 300, rank: null }) === 0 && p.stats.missionsFlown === 1 && p.stats.missionsCleared === 0);
  check('a mission won pays, whatever else it says', p.missionEnd({ id: 'last-light', won: true, quit: false, score: 4200, rank: 'A' }) === PAY.mission + PAY.rank.A + PAY.firstWin && p.missions['last-light'].rank === 'A' && p.medals['mission-one'] === 1);
}

// ---- old and damaged saves, now that there are upgrades
{
  // exactly what last round's game wrote: version 1, no upgrades, no weapons, no 'spent'
  const v1 = '{"v":1,"credits":900,"stats":{"missileKills":7,"gunKills":2,"sorties":3,"time":412.5,"shotDown":1,"hits":4,"waves":2,"cleanWaves":1,"bestStreak":5,"missionsFlown":0,"missionsCleared":0,"bought":1,"earned":2400},'
    + '"missions":{},"medals":{"first-kill":1,"gun-kill":1,"streak":1,"clean-wave":1,"new-colours":1},"owned":{"jets":["sf26"],"paints":["grey","storm","night"]},"selected":{"jet":"sf26","paint":"night"}}';
  const o = rig(v1), p = o.p;
  check('a save from last round still loads: credits, kills, medals and paint', p.credits === 900 && p.kills === 9 && p.stats.time === 412.5 && p.medals.streak === 1 && p.owns('paint', 'night') && p.selected.paint === 'night');
  check('...and is given the new parts at their starting values', Object.values(p.upgrades).join() === '0,0,0,0,0' && p.owned.weapons.length === 0 && p.selected.weapon === null && p.stats.spent === 0 && o.saves === 0 && o.news.length === 0);
  check('...and can buy an upgrade, which is then saved as the new version', p.buy('upgrade', 'agility') === 'ok' && JSON.parse(o.saved).v === VERSION && VERSION === 4 && JSON.parse(o.saved).upgrades.agility === 1 && JSON.parse(o.saved).credits === 900 - PRICES[0]);
  const bad = read(JSON.stringify({
    credits: 5000, upgrades: { engine: 7, agility: -2, armour: 'max', missiles: 2.9, flares: null, wings: 3, __proto__: { engine: 3 } },
    owned: { weapons: ['quartet', 'quartet', 5, null, 'DROP TABLE', 'x'.repeat(60), '__proto__', 'cinder'] }, selected: { weapon: 'sunlance' },
  }));
  check('damaged upgrade levels are put back in range', bad.upgrades.engine === 3 && bad.upgrades.agility === 0 && bad.upgrades.armour === 0 && bad.upgrades.missiles === 2 && bad.upgrades.flares === 0 && !('wings' in bad.upgrades) && Object.keys(bad.upgrades).length === 5, JSON.stringify(bad.upgrades));
  check('damaged weapon lists keep only what looks like a weapon, once', bad.owned.weapons.join() === 'quartet,cinder' && bad.selected.weapon === null, bad.owned.weapons.join());
  for (const [name, d] of [['a list for upgrades', { upgrades: [3, 3, 3] }], ['a number for upgrades', { upgrades: 3 }], ['text for weapons', { owned: { weapons: 'all' } }], ['a weapon chosen but none owned', { selected: { weapon: 'quartet' } }]]) {
    const g = read(JSON.stringify({ credits: 10, ...d }));
    check(`a save with ${name} gives the starting values, and keeps the rest`, g.credits === 10 && Object.values(g.upgrades).join() === '0,0,0,0,0' && g.owned.weapons.length === 0 && g.selected.weapon === null);
  }
  const many = read(JSON.stringify({ owned: { weapons: Array.from({ length: 500 }, (_, i) => 'w' + i) } }));
  check('a save with hundreds of weapons is cut short', many.owned.weapons.length <= 24);
}

// ---- a kill pays by what was shot down
{
  const r = rig(), p = r.p; p.begin();
  const paid = (how, kind) => { const c = p.credits; p.kill(0, how, kind); return p.credits - c; };
  check('a fighter pays what a kill always paid, by missile or by gun', paid('missile', 'fighter') === PAY.missile && paid('gun', 'fighter') === PAY.gun && paid('missile') === PAY.missile && paid('gun') === PAY.gun);
  check('a drone pays less, an ace and a heavy more, a warship most', paid('missile', 'drone') === 40 && paid('rocket', 'heavy') === 250 && paid('missile', 'ace') === 300 && paid('ship', 'escort') === 400 && paid('ship', 'cargo') === 200 && paid('gun', 'drone') === 90);
  check('a kind nobody has heard of pays as a fighter', paid('missile', 'balloon') === PAY.missile && paid('missile', 'constructor') === PAY.missile && paid('missile', 7) === PAY.missile && paid('missile', null) === PAY.missile);
  check('every kill is counted, whatever it was', p.kills === 14 && p.stats.gunKills === 3);
}

// ---- prices and earnings make sense together
{
  const sortie = 8 * PAY.missile + 2 * PAY.clear;                      // an ordinary free flight: eight kills, two waves cleared
  const all = 5 * PRICES.reduce((a, b) => a + b, 0) + PAINTS.reduce((a, q) => a + q.price, 0) + WEAPON_PRICES.slice(0, 3).reduce((a, b) => a + b, 0) + AIRFRAMES.reduce((a, j) => a + (j.prize ? 0 : j.price), 0);      // (an aircraft that is a prize is not in the shop)
  check('a first upgrade after one or two sorties', PRICES[0] <= 2 * sortie && PRICES[0] >= sortie * 0.5, `level 1 costs ${PRICES[0]}, a sortie pays about ${sortie}`);
  // (round 4: what it all costs against what flying pays; docs/HANGAR.md "What it all costs" says the same in words)
  const hour = PACE.perMinute * 60, toBuy = SHOP.filter(a => a.price > 0 && !a.prize), jets = toBuy.reduce((a, j) => a + j.price, 0);
  // (round 6: everything that is paid once in a pilot's life is taken off: the first win of each mission, the first
  // sortie in each aircraft, the campaign's medal)
  // (the acts after the first are left out here: what they pay comes on top, for whoever has them)
  const stars = MEDALS.filter(m => /^act-/.test(m.id)).reduce((n, m) => n + m.pay, 0), third = AIRFRAMES.filter(a => a.trait).length, once = oncePay(MISSIONS.length) - stars - third * PAY.firstFlight;          // (nor what flying the third lot for the first time pays: they come with the acts: round 42)
  const campaignPay = MEDALS.find(m => m.id === 'campaign').pay;
  check('what is paid once is counted whole: first wins, first flights, the campaign star and the grades', once === GRADE_PAY + MISSIONS.length * PAY.firstWin + (AIRFRAMES.length - third) * PAY.firstFlight + campaignPay && once >= hour * 0.5 && once <= hour * 2.2,
    `${once} credits: ${MISSIONS.length * PAY.firstWin} of first wins, ${(AIRFRAMES.length - third) * PAY.firstFlight} of first flights, ${campaignPay} for the campaign, ${GRADE_PAY} for the grades; ${(once / hour * 60).toFixed(0)} minutes of flying`);
  check('flying is taken to pay about 12,000 credits an hour', hour === 12000);
  check('the cheapest aircraft comes inside twenty minutes, even at three quarters of that pay', minutesFor(toBuy[0].price) / 0.75 <= 20, `${toBuy[0].name}: ${toBuy[0].price} credits, ${minutesFor(toBuy[0].price).toFixed(1)} minutes`);
  // (the first mission sends two drones, six fighters and an ace; a wave in free flight is four fighters)
  const firstMission = PAY.mission + PAY.rank.C + PAY.firstWin + 2 * PAY.kind.drone + 6 * PAY.kind.fighter + PAY.kind.ace, wave = 4 * PAY.missile + PAY.clear;
  check("a new pilot's first mission, won with the lowest rank, and one wave in free flight buy it", firstMission + wave >= toBuy[0].price, `${firstMission} + ${wave} against ${toBuy[0].price}`);
  check('no aircraft costs more than an hour of flying, and each costs more than the one before', toBuy.every(a => a.price <= hour) && toBuy.every((a, i) => !i || a.price > toBuy[i - 1].price), toBuy.map(a => `${a.id} ${a.price}`).join(', '));
  const each = (all - once) / hour / toBuy.length * 60, alone = (jets - once) / hour / toBuy.length * 60;
  check('a new aircraft about every hour for a pilot who buys the whole shop as they go, sooner for one who buys nothing else', each >= 50 && each <= 70 && alone >= 25 && alone <= each, `every ${each.toFixed(0)} minutes with the whole shop, every ${alone.toFixed(0)} with aircraft alone`);
  check('the whole shop is a long game but not an endless one', (all - once) / hour >= 6 && (all - once) / hour <= 9.5, `${all} credits in all (aircraft ${jets}), less ${once} paid once: about ${((all - once) / hour).toFixed(1)} hours`);
}

// ---- jets: three to fly, one table of numbers, bought and chosen on the record
{
  const o = rig(), p = o.p;
  check('three jets or more, the first free and owned from the start', AIRFRAMES.length >= 3 && AIRFRAMES[0].id === FIRST_JET && AIRFRAMES[0].price === 0 && p.owns('jet', FIRST_JET) && p.selected.jet === FIRST_JET && p.owned.jets.length === 1);
  const one = AIRFRAMES[0];
  check("the first jet's numbers are all exactly 1, and 60 missiles", Object.values(one.fly).every(v => v === 1) && Object.keys(one.fly).join() === 'top,thrust,turn,roll' && one.armour === 1 && one.missiles === 60);
  check('every jet has a name, a price, words and all six numbers', AIRFRAMES.every(a => a.name && a.short && a.about && a.about.length < 90 && a.serial && a.price >= 0 && ['top', 'thrust', 'turn', 'roll'].every(k => a.fly[k] >= 0.5 && a.fly[k] <= 2) && a.armour > 0.4 && a.missiles >= 20));
  const d = airframeById('dl9'), s = airframeById('st44');
  check('the delta turns and rolls hardest, carries least and takes fewest hits', d.fly.turn > 1 && d.fly.roll > 1 && d.fly.turn > s.fly.turn && d.missiles < 60 && d.armour < 1);
  check('the striker is fastest, carries most, is toughest and turns widest', s.fly.top > 1 && s.fly.top > d.fly.top && s.missiles > 60 && s.armour > 1 && s.fly.turn < 1 && s.fly.roll < 1);
  check('the bars run from 0 to 100, five a jet, the first jet half way', AIRFRAMES.every(a => bars(a).length === 5 && bars(a).every(([l, v]) => l && v >= 0 && v <= 100)) && bars(one).every(([, v]) => v === 50));
  check('the fight is told the first jet to begin with', p.airframe.id === FIRST_JET && p.airframe.name === one.name && p.airframe.armour === 1 && p.airframe.missiles === 60 && p.airframe.special === 1 && p.airframe.gun === 1 && p.airframe.engines === 2);
  check('a jet that is not owned cannot be chosen, and its price is asked', p.select('jet', 'dl9') === false && p.price('jet', 'dl9') === d.price && p.price('jet', FIRST_JET) === null && p.price('jet', 'nope') === null);
  p.earn(d.price - 1, 'test');
  check('one credit short buys no jet', p.buy('jet', 'dl9') === 'short' && !p.owns('jet', 'dl9') && p.credits === d.price - 1);
  p.earn(1, 'test');
  check('with the credits it is bought, flown and paid for', p.buy('jet', 'dl9') === 'ok' && p.owns('jet', 'dl9') && p.selected.jet === 'dl9' && p.credits === 0 && p.stats.spent === d.price);
  check('...and the fight is told its numbers', p.airframe.id === 'dl9' && p.airframe.armour === d.armour && p.airframe.missiles === d.missiles && p.airframe.name === d.name);
  check('it cannot be bought twice, and an unknown jet not at all', p.buy('jet', 'dl9') === 'owned' && p.buy('jet', 'mystery') === 'unknown');
  check('the first jet can be chosen again', p.select('jet', FIRST_JET) && p.selected.jet === FIRST_JET && p.airframe.id === FIRST_JET);
  p.select('jet', 'dl9');
  const again = rig(o.saved).p;
  check('the jets owned and the one flown are saved', again.owns('jet', 'dl9') && again.selected.jet === 'dl9' && !again.owns('jet', 'st44') && JSON.parse(o.saved).v === VERSION);
  const old = rig('{"v":2,"credits":50,"owned":{"jets":["sf26"],"paints":["grey","storm"],"weapons":[]},"selected":{"jet":"sf26","paint":"grey","weapon":null}}').p;
  check('a save from before there were more jets loads with the first jet', old.selected.jet === FIRST_JET && old.owned.jets.join() === FIRST_JET && old.credits === 50);
  const bent = rig('{"v":3,"owned":{"jets":["st44","st44",7,"f-99",null]},"selected":{"jet":"f-99"}}').p;
  check('damaged jet data keeps what is sound', bent.owned.jets.join() === `${FIRST_JET},st44` && bent.selected.jet === FIRST_JET);
  const stolen = rig('{"v":3,"owned":{"jets":["sf26"]},"selected":{"jet":"st44"}}').p;
  check('a jet chosen but not owned goes back to the first', stolen.selected.jet === FIRST_JET);
}
// ---- the new medals: a first upgrade, every jet, each mission
{
  const o = rig(), p = o.p, has = id => !!p.medals[id];
  check('the medal for every jet knows every jet', MEDALS.find(m => m.id === 'all-jets').how && JET_IDS.length === AIRFRAMES.length && JET_IDS.slice(0, 3).join() === 'sf26,dl9,st44');
  check('a medal for clearing each mission there is', MISSIONS.length >= 3 && MISSIONS.every(m => MEDALS.some(x => x.id === `clear-${m.id}` && x.name === m.name)), MISSIONS.map(m => m.id).join(' '));
  p.earn(20000, 'test');
  check('no new medal before anything is done', !has('first-upgrade') && !has('all-jets') && !has('clear-last-light'));
  p.buy('upgrade', 'flares');
  check('the first upgrade earns its medal', has('first-upgrade') && o.medals().includes('first-upgrade'));
  p.buy('jet', 'dl9');
  check('two jets are not every jet', !has('all-jets'));
  p.buy('jet', 'st44');
  check('three jets are not every jet either, now there are more', AIRFRAMES.length === 3 || !has('all-jets'));
  p.earn(400000, 'test'); for (const j of AIRFRAMES) if (!p.owns('jet', j.id)) p.buy('jet', j.id);
  check('owning every jet earns its medal', has('all-jets') && o.medals().includes('all-jets'));
  p.begin('harrow-watch'); p.missionEnd({ id: 'harrow-watch', won: false, rank: null }); p.end();
  check('a mission lost earns nothing', !has('clear-harrow-watch'));
  p.begin('harrow-watch'); p.missionEnd({ id: 'harrow-watch', won: true, rank: 'B', score: 900 }); p.end();
  check('each mission cleared earns its own medal', has('clear-harrow-watch') && !has('clear-last-light') && !has('clear-wasp-season') && has('mission-one'));
  p.missionEnd({ id: 'last-light', won: true, rank: 'C' }); p.missionEnd({ id: 'wasp-season', won: true, rank: 'A' });
  check('...all three in the end', has('clear-last-light') && has('clear-wasp-season'));
  const words = effect('missiles', 2, { ENGINE, AGILITY, BOOST });
  check('the missiles upgrade says it adds a press of each special', /2 more presses of each special/.test(words) && /1 more press of each special/.test(effect('missiles', 1, { ENGINE, AGILITY, BOOST })) && !/special/.test(effect('missiles', 0, { ENGINE, AGILITY, BOOST })), words);
  check('...and counts the missiles of the jet flown', /^64 carried/.test(effect('missiles', 2, { ENGINE, AGILITY, BOOST, missiles: 44 })) && /^80 carried/.test(words));
}

// ---- round 4: trying an aircraft before buying it, and the new medals
{
  const o = rig(), p = o.p;
  check('trying an aircraft that is not owned makes it the one flown, and saves nothing about it', p.tryOut('vg31') === true && p.trial === 'vg31' && p.airframe.id === 'vg31' && p.flying.id === 'vg31' && p.selected.jet === FIRST_JET && !p.owns('jet', 'vg31') && (o.saved === null || !/vg31/.test(o.saved)));
  check('...and the rest of the game is told', o.news.some(n => n[0] === 'progress:change'));
  p.begin('free'); o.now += 30; p.kill(0, 'missile', 'fighter'); p.end();
  check('credits earned on a test flight are kept, and the card knows it was one', p.credits === PAY.missile + PAY.firstFlight && p.lastSortie.trial === true && p.lastSortie.first === true && p.lastSortie.jet === 'vg31' && p.lastSortie.credits === PAY.missile + PAY.firstFlight);
  check('handing it back puts the pilot in their own aircraft again', p.tryOut(null) === true && p.trial === null && p.airframe.id === FIRST_JET);
  check('an aircraft that does not exist cannot be tried', p.tryOut('f-99') === false && p.trial === null);
  p.earn(SHOP[1].price, 'test'); p.buy('jet', SHOP[1].id); p.select('jet', FIRST_JET);
  check('trying one that is owned simply chooses it', p.tryOut(SHOP[1].id) === true && p.trial === null && p.selected.jet === SHOP[1].id);
  check('a test flight is never saved: a restart is in the chosen aircraft', (p.tryOut('bw52'), rig(o.saved).p.airframe.id) === SHOP[1].id && rig(o.saved).p.trial === null);
  p.tryOut(null);
  // medals for owning three, six and all
  const m = rig(), q = m.p;
  q.earn(400000, 'test');
  const bought = [];
  for (const a of SHOP.filter(j => !j.prize)) { if (a.price > 0) q.buy('jet', a.id); bought.push([q.owned.jets.length, !!q.medals['three-jets'], !!q.medals['six-jets'], !!q.medals['all-jets']].join()); }
  check('medals for owning three aircraft, six, and all of them', bought[1] === '2,false,false,false' && bought[2] === '3,true,false,false' && bought[4] === '5,true,false,false' && bought[5] === '6,true,true,false'
    && bought.at(-2) === `${bought.length - 1},true,true,false` && bought.at(-1) === `${bought.length},true,true,true`, bought.join(' | '));
  // one for winning a mission of every kind
  check('every mission has a kind, in plain words', MISSIONS.every(x => typeof missionKind(x) === 'string' && missionKind(x)) && MISSION_KINDS.length >= 2 && MISSION_KINDS.length <= MISSIONS.length, MISSIONS.map(x => `${x.id}: ${missionKind(x)}`).join(', '));
  const firsts = MISSION_KINDS.map(k => MISSIONS.find(x => missionKind(x) === k));
  firsts.slice(0, -1).forEach(x => q.missionEnd({ id: x.id, won: true, rank: 'C', score: 1 }));
  const before = !!q.medals['every-kind'], won = kindsWon(q.record).length;
  q.missionEnd({ id: firsts.at(-1).id, won: false, rank: null, score: 0 });
  const lost = !!q.medals['every-kind'];
  q.missionEnd({ id: firsts.at(-1).id, won: true, rank: 'C', score: 1 });
  check('a medal for winning a mission of every kind: not before the last kind is won, and not for losing it', !before && won === MISSION_KINDS.length - 1 && !lost && q.medals['every-kind'] === 1 && m.medals().includes('every-kind'), `kinds: ${MISSION_KINDS.join(', ')}`);
  check('every medal has a name, a mark of four characters at most and words for how it is won', MEDALS.every(x => x.id && x.name && x.how && x.mark && [...x.mark].length <= 4) && new Set(MEDALS.map(x => x.id)).size === MEDALS.length);
  // the words the hangar shows in place of more bars
  check('every aircraft says how it handles and what it carries, in a few words', AIRFRAMES.every(a => handling(a).length >= 1 && handling(a).length <= 3 && carries(a).length >= 1 && carries(a)[0] === `${a.missiles} missiles`));
  check('the first jet is even-handed and carries the standard load', handling(AIRFRAMES[0]).join() === 'Even-handed' && carries(AIRFRAMES[0]).join() === '60 missiles');
  check('the words are true to the numbers', handling(airframeById('aj8')).includes('Heavy') && handling(airframeById('tb12')).includes('Light') && handling(airframeById('bw52')).includes('Holds speed in a turn') && handling(airframeById('fs17')).includes('Loses speed in a turn')
    && carries(airframeById('aj8')).includes('gun +60%') && carries(airframeById('bw52')).includes('specials +65%') && carries(airframeById('cj3')).includes('one engine'));
  check('every aircraft says what it is in 70 characters at most (two lines in the hangar)', AIRFRAMES.every(a => a.about.length <= 70 && a.kind && a.kind.length <= 26), AIRFRAMES.filter(a => a.about.length > 70).map(a => a.id).join());
}

// ---- round 5: a record for each aircraft, a bonus for a first flight in each, the campaign's medal and its pay
{
  const { trade, rounds } = await import('../src/airframes.js');
  const { CAMPAIGN_PAY } = await import('../src/medals.js');
  const o = rig(), p = o.p;
  check('an aircraft never flown has an empty record', p.flownIn('dl9').sorties === 0 && p.flownIn('dl9').time === 0 && p.seats === 0 && JSON.stringify(p.record.jets) === '{}');
  p.begin('free'); o.now += 5; p.kill(3, 'missile', 'fighter'); p.end();
  check('a false start of five seconds is no sortie and pays no bonus, but its kill and time are the aircraft\'s', p.flownIn(FIRST_JET).sorties === 0 && p.flownIn(FIRST_JET).kills === 1 && Math.abs(p.flownIn(FIRST_JET).time - 5) < 1e-9 && p.credits === PAY.kind.fighter && p.lastSortie.first === false);
  p.begin('free'); o.now += 40; p.kill(2, 'gun', 'fighter'); o.now += 20; p.end();
  const one = p.flownIn(FIRST_JET);
  check('a sortie is added to the aircraft it was flown in: sorties, kills, time', one.sorties === 1 && one.kills === 2 && Math.abs(one.time - 65) < 1e-9 && p.seats === 1, JSON.stringify(one));
  check('the first sortie in an aircraft pays its bonus, says so, and the card knows', p.credits === 2 * PAY.kind.fighter + PAY.gunExtra + PAY.firstFlight && p.lastSortie.first === true && o.news.filter(n => n[0] === 'first-flight').length === 1 && o.news.find(n => n[0] === 'first-flight')[1].id === FIRST_JET);
  const had = p.credits, up = o.rose();
  p.begin('free'); o.now += 30; p.end();
  check('...once: the second sortie in it pays nothing more', p.credits === had && p.flownIn(FIRST_JET).sorties === 2 && p.lastSortie.first === false && o.news.filter(n => n[0] === 'first-flight').length === 1);
  p.tryOut('tb12'); p.begin('free'); o.now += 30; p.kill(1, 'missile', 'drone'); p.end(); p.tryOut(null);
  check('a test flight counts in that aircraft\'s record and pays its first-flight bonus', p.flownIn('tb12').sorties === 1 && p.flownIn('tb12').kills === 1 && p.credits === had + PAY.kind.drone + PAY.firstFlight + o.rose() - up && p.flownIn(FIRST_JET).sorties === 2 && p.seats === 2 && !p.owns('jet', 'tb12'));
  const again = rig(o.saved).p;
  check('each aircraft\'s record is saved and read back', again.flownIn('tb12').sorties === 1 && again.flownIn(FIRST_JET).kills === 2 && Math.abs(again.flownIn(FIRST_JET).time - 95) < 1e-9 && again.seats === 2);
  check('the totals are the sum of the aircraft', p.kills === AIRFRAMES.reduce((n, a) => n + p.flownIn(a.id).kills, 0) && Math.abs(p.stats.time - AIRFRAMES.reduce((n, a) => n + p.flownIn(a.id).time, 0)) < 1e-9);
  const old = rig('{"v":3,"credits":70,"stats":{"sorties":12},"owned":{"jets":["sf26","dl9"]},"selected":{"jet":"dl9"}}').p;
  check('a save from before aircraft kept a record loads, with every aircraft at nothing', old.credits === 70 && old.stats.sorties === 12 && old.selected.jet === 'dl9' && old.seats === 0 && old.flownIn('dl9').sorties === 0);
  const sole = rig('{"v":3,"credits":5,"stats":{"sorties":12,"missileKills":30,"gunKills":4,"time":3600.5},"owned":{"jets":["sf26"]}}'), so = sole.p;
  check('...but a pilot who has only ever had the first jet finds all of it in that jet\'s record, and no first-flight bonus waiting there', so.flownIn(FIRST_JET).sorties === 12 && so.flownIn(FIRST_JET).kills === 34 && so.flownIn(FIRST_JET).time === 3600.5 && so.seats === 1
    && (so.begin('free'), sole.now += 60, so.end(), so.credits - sole.rose()) === 5 && so.flownIn(FIRST_JET).sorties === 13);
  const bent = rig('{"v":4,"jets":{"dl9":{"sorties":"many","kills":-4,"time":12.5},"f-99":{"sorties":3},"__proto__":{"sorties":9},"tb12":7}}').p;
  check('a damaged aircraft record keeps what is sound', bent.flownIn('dl9').sorties === 0 && bent.flownIn('dl9').kills === 0 && bent.flownIn('dl9').time === 12.5 && bent.record.jets['f-99'] === undefined && bent.flownIn('tb12').sorties === 0 && ({}).sorties === undefined);
  // a sortie in every aircraft
  const e = rig(), q = e.p;
  q.earn(400000, 'test');
  for (const a of SHOP) { if (a.price > 0) q.buy('jet', a.id); }
  const seats = [];
  for (const a of SHOP) { q.tryOut(a.id); q.begin('free'); e.now += 20; q.end(); seats.push(!!q.medals['every-seat']); }
  check('a medal for a sortie in every aircraft, not before the last', seats.slice(0, -1).every(x => !x) && seats.at(-1) === true && q.seats === AIRFRAMES.length && q.stats.earned === 400000 + AIRFRAMES.length * PAY.firstFlight + e.rose());
  // the campaign
  const c = rig(), w = c.p;
  MISSIONS.slice(0, -1).forEach(x => w.missionEnd({ id: x.id, won: true, rank: 'C', score: 1 }));
  const before = !!w.medals.campaign, cash = w.credits;
  w.missionEnd({ id: MISSIONS.at(-1).id, won: false, rank: null, score: 0 });
  const lost = !!w.medals.campaign;
  w.missionEnd({ id: MISSIONS.at(-1).id, won: true, rank: 'C', score: 1 });
  const win = PAY.mission + PAY.rank.C + PAY.firstWin;
  check('finishing the campaign earns its medal and its pay: not before the last mission, not for losing it', !before && !lost && w.medals.campaign === 1 && w.credits === cash + win + CAMPAIGN_PAY && c.news.some(n => n[0] === 'medal' && n[1].id === 'campaign' && n[1].pay === CAMPAIGN_PAY), `${w.credits - cash}`);
  const then = w.credits;
  w.missionEnd({ id: MISSIONS.at(-1).id, won: true, rank: 'S', score: 9 });
  check('...and pays once: winning the last mission again pays only the mission', w.credits === then + PAY.mission + PAY.rank.S && rig(c.saved).p.credits === w.credits);
  const done = JSON.parse(c.saved); delete done.medals.campaign; done.credits = 10;
  const vet = rig(JSON.stringify(done));
  check('a pilot who had already finished the campaign is given the medal and the pay on loading', vet.p.medals.campaign === 1 && vet.p.credits === 10 + CAMPAIGN_PAY && !vet.medals().includes('campaign'));
  check('the campaign pays enough to matter and not enough to buy the hangar', CAMPAIGN_PAY >= SHOP[1].price && CAMPAIGN_PAY <= SHOP.filter(a => !a.prize).at(-1).price && MEDALS.every(x => !(x.pay > 0) || x.id === 'campaign' || /^act-\d$/.test(x.id) && x.pay <= CAMPAIGN_PAY));
  // one aircraft against another, in words
  const A = id => airframeById(id);
  check('the trade says nothing of an aircraft against itself, and something of every other', AIRFRAMES.every(a => trade(a, a) === '' && AIRFRAMES.every(b => a === b || (trade(a, b).length > 4 && trade(a, b).length <= 60 && trade(a, b).split(', ').length <= 3))), AIRFRAMES.map(a => trade(a, AIRFRAMES[0])).join(' | '));
  check('the trade is true: the interceptor is faster and turns wider, the attack jet slower and tougher', /^Faster/.test(trade(A('vg31'), A('sf26'))) && /turns wider/.test(trade(A('vg31'), A('sf26'))) && /^Slower/.test(trade(A('aj8'), A('sf26'))) && /takes more hits/.test(trade(A('aj8'), A('sf26')))
    && /turns tighter/i.test(trade(A('fs17'), A('sf26'))) && /rolls quicker/i.test(trade(A('tb12'), A('sf26'))) && /carries more/i.test(trade(A('bw52'), A('sf26'))), `${trade(A('vg31'), A('sf26'))} | ${trade(A('aj8'), A('sf26'))}`);
  check('...and turned round it says the opposite', /^Slower/.test(trade(A('sf26'), A('vg31'))) && /turns tighter/.test(trade(A('sf26'), A('vg31'))) && /takes fewer hits/.test(trade(A('sf26'), A('aj8'))));
  // the rounds of a special really carried: whole salvos, as the fight rounds them
  check('special rounds come in whole salvos', rounds(A('sf26'), { carried: 16, burst: 4 }) === 16 && rounds(A('bw52'), { carried: 16, burst: 4 }) === 28 && rounds(A('bw52'), { carried: 6, burst: 1 }) === 10 && rounds(A('cj3'), { carried: 36, burst: 6 }) === 24 && rounds(A('sf26'), {}) === null);
}
// ---- round 6: a friend's kill is not the player's; the medals for gold on the proving flights
{
  const r = rig(), p = r.p;
  p.begin('free'); r.now = 30;
  p.kill(3, 'friend', 'fighter'); p.kill(2, 'friend', 'ace');
  check("a friend's kill pays nothing and counts nothing", p.credits === 0 && p.kills === 0 && p.stats.missileKills === 0 && p.stats.gunKills === 0 && p.stats.bestStreak === 0 && p.stats.earned === 0 && !p.medals['first-kill'] && r.saves === 0);
  p.kill(1, 'missile', 'fighter');
  check('...and the next kill of his own counts as his first', p.kills === 1 && p.stats.bestStreak === 1 && p.medals['first-kill'] === 1 && p.credits === PAY.kind.fighter + PAY.firstFlight && p.flownIn('sf26').kills === 1, `${p.credits}`);
  p.kill(0, 'friend', 'fighter'); p.end();
  check('the sortie card counts only his own', p.lastSortie.kills === 1 && p.lastSortie.credits === PAY.kind.fighter + PAY.firstFlight && p.flownIn('sf26').kills === 1);
}
{
  const { PROVING, medalById, provingWords, heavyNames } = await import('../src/medals.js'), { courseFor } = await import('../src/mission-proving.js');
  const r = rig(), p = r.p;
  check('there are proving courses to hold gold on', PROVING.length >= 2 && PROVING.every(c => typeof c === 'string'), PROVING.join());
  check('a proving flight with no medal, or a course that is no course, changes nothing', !p.proved(PROVING[0], null) && !p.proved(PROVING[0], 'Tin') && !p.proved('__proto__', 'Gold') && !p.proved(7, 'Gold') && Object.keys(p.record.proving).length === 0 && r.saves === 0);
  check('bronze is kept, and no medal comes of it', p.proved(PROVING[0], 'Bronze') && p.record.proving[PROVING[0]] === 'bronze' && !p.medals['proving-gold']);
  check('gold on one course earns "Gold run"', p.proved(PROVING[0], 'Gold') && p.medals['proving-gold'] === 1 && !p.medals['proving-all'] && r.medals().includes('proving-gold'));
  check('a worse flight afterwards takes nothing away', !p.proved(PROVING[0], 'Silver') && p.record.proving[PROVING[0]] === 'gold');
  for (const c of PROVING.slice(1, -1)) p.proved(c, 'gold');
  check('gold on all but one is not yet every course', !p.medals['proving-all'] || PROVING.length === 1);
  p.proved(PROVING.at(-1), 'Silver');
  check('...nor is silver on the last', !p.medals['proving-all']);
  p.proved(PROVING.at(-1), 'Gold');
  check('gold on every course earns "Proving ground"', p.medals['proving-all'] === 1 && r.medals().includes('proving-all'));
  // (round 8) what the medal asks for, in words that are true: how many courses, and that the range needs a heavy aircraft
  {
    const how = medalById('proving-all').how, heavy = heavyNames();
    check('"Proving ground" says how many courses there are and that the range needs a heavy aircraft, in words short enough for two lines', PROVING.length === 4 && PROVING.includes('range') && how === 'Gold on all four proving flights. The range needs a heavy aircraft.'
      && how === provingWords() && `Proving ground. ${how} Not yet.`.length <= 92, how);
    check('...and the heavy aircraft are there to be had: the ones that carry the most and take the most, whose own course the range is', heavy.length >= 2 && AIRFRAMES.filter(a => (a.armour + a.missiles / 60) / 2 > 1.15).every(a => heavy.includes(a.short)) && heavy.join() === AIRFRAMES.filter(a => courseFor(a) === 'range').map(a => a.short).join(), heavy.join());
  }
  check('neither pays: the credits are untouched', p.credits === 0);
  const again = rig(r.saved).p;
  check('the medals of the courses are in the save and come back', PROVING.every(c => again.record.proving[c] === 'gold') && again.medals['proving-all'] === 1);
  const odd = read(JSON.stringify({ v: 4, proving: { dash: 'gold', slalom: 'platinum', 'Bad Id': 'gold', roll: 3 } }));
  check('a damaged list of proving medals keeps only what is sound', odd.proving.dash === 'gold' && Object.keys(odd.proving).length === 1, JSON.stringify(odd.proving));
  check('a save from before proving medals starts with none', Object.keys(read(JSON.stringify({ v: 4, credits: 5 })).proving).length === 0 && Object.keys(fresh().proving).length === 0);
}
// ---- round 7: pay by the mission's news as it is now: `kills` are the pilot's own, `friendKills` the friends'
{
  const sortie = friends => {
    const r = rig();
    r.p.begin('m1'); r.now += 120;
    for (let i = 0; i < 3; i++) r.p.kill(1, i ? 'missile' : 'gun', 'fighter');      // the pilot's own three
    for (let i = 0; i < friends; i++) r.p.kill(1, 'friend', 'fighter');             // what the wingmen shot down
    const pay = r.p.missionEnd({ id: 'm1', won: true, score: 4000, rank: 'A', kills: 3, friendKills: friends, time: 120, damage: 0, losses: 0 });
    r.p.end();
    return { pay, credits: r.p.credits - r.rose(), kills: r.p.kills, sortie: r.p.lastSortie, jet: r.p.flownIn(r.p.flying.id).kills, streak: r.p.stats.bestStreak };
  };
  const alone = sortie(0), led = sortie(5);
  const own = 3 * PAY.kind.fighter + PAY.gunExtra, mission = PAY.mission + PAY.rank.A + PAY.firstWin;
  check('a mission pays its own sum, whatever the friends shot down', alone.pay === mission && led.pay === mission, JSON.stringify([alone.pay, led.pay]));
  check('the sortie pays the pilot\'s three kills, the mission and a first flight: five friends\' kills add nothing',
    alone.credits === own + mission + PAY.firstFlight && led.credits === alone.credits, JSON.stringify([alone.credits, led.credits, own, mission]));
  check('kills are counted by the news\'s own `kills`: three in the record, the sortie, the aircraft and the streak',
    led.kills === 3 && led.sortie.kills === 3 && led.jet === 3 && led.streak === 3 && alone.kills === 3, JSON.stringify(led));
  const r = rig();
  r.p.begin('m1');
  const odd = r.p.missionEnd({ id: 'm1', won: true, rank: 'C', kills: 0, friendKills: 40 });
  check('a mission the friends won alone pays the mission and nothing a kill', odd === PAY.mission + PAY.rank.C + PAY.firstWin && r.p.kills === 0 && r.p.credits === odd, `${odd} ${r.p.credits}`);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
