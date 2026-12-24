// Checks the pilot's saved record (src/progress.js) with no browser: earning, spending, paint, medals, bad saves.
// usage: node tools/progresstest.node.mjs
import { Progress, read, fresh, PAY, VERSION, KEY } from '../src/progress.js';
import { PAINTS, FREE_PAINTS, paintById } from '../src/paint.js';
import { MEDALS } from '../src/medals.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

// a stand-in for the device: one saved string, a clock we move by hand, and a list of the news sent
function rig(saved = null) {
  const box = { saved, now: 0, news: [], saves: 0 };
  box.p = new Progress({
    load: () => box.saved, save: t => { box.saved = t; box.saves++; }, clock: () => box.now,
    announce: (name, detail) => box.news.push([name, detail]),
  });
  box.medals = () => box.news.filter(n => n[0] === 'medal').map(n => n[1].id);
  return box;
}

// ---- a new pilot
{
  const r = rig();
  check('a new pilot starts with nothing', r.p.credits === 0 && r.p.kills === 0 && Object.keys(r.p.medals).length === 0);
  check('the free paints are owned from the start', FREE_PAINTS.length === 2 && FREE_PAINTS.every(id => r.p.owns('paint', id)), FREE_PAINTS.join(' '));
  check('the plain grey is on the jet', r.p.selected.paint === 'grey' && r.p.selected.jet === r.p.owned.jets[0]);
  check('five schemes, three to buy', PAINTS.length === 5 && PAINTS.filter(p => p.price > 0).length === 3);
  check('every scheme has a name, a price and three swatch colours', PAINTS.every(p => p.name && p.price >= 0 && p.swatch.length === 3 && p.about));
  const sound = f => Array.isArray(f.on) && f.on.length > 0 && f.on.every(w => ['top', 'bottom', 'fin'].includes(w)) && /^#|^rgb/.test(f.col) && f.pts.length >= 3 && f.pts.every(q => q.length === 2 && q.every(Number.isFinite));
  check('every shape a scheme paints is a sound one', PAINTS.every(p => (p.shapes ?? []).every(sound)) && PAINTS.filter(p => p.plain).length === 1 && PAINTS[0].plain === true);
  check('about ten medals, each with a name and a plain condition', MEDALS.length >= 9 && MEDALS.length <= 12 && MEDALS.every(m => m.id && m.name && m.how && m.mark && typeof m.test === 'function'));
  check('medal and paint ids are all different', new Set(MEDALS.map(m => m.id)).size === MEDALS.length && new Set(PAINTS.map(p => p.id)).size === PAINTS.length);
  check('nothing is saved until something happens', r.saves === 0 && r.saved === null);
}

// ---- earning in a fight
{
  const r = rig();
  r.p.begin(); r.p.wave();
  r.now = 30; r.p.kill(2, 'missile');
  check('a missile kill pays', r.p.credits === PAY.missile && r.p.stats.missileKills === 1, `credits ${r.p.credits}`);
  check('the first kill earns a medal and says so', r.p.medals['first-kill'] === 1 && r.medals().includes('first-kill'));
  check('the record is saved as it changes', r.saves >= 1 && JSON.parse(r.saved).credits === PAY.missile && JSON.parse(r.saved).v === VERSION);
  check('everyone is told the record changed', r.news.some(n => n[0] === 'progress:change' && n[1] === r.p.record));
  r.p.kill(1, 'gun');
  check('a gun kill pays more and is counted apart', r.p.credits === PAY.missile + PAY.gun && r.p.stats.gunKills === 1 && r.p.medals['gun-kill'] === 1);
  r.p.kill(0, 'missile'); r.p.clear();
  check('a wave cleared without a hit pays and earns its medal', r.p.stats.cleanWaves === 1 && r.p.medals['clean-wave'] === 1 && r.p.credits === 2 * PAY.missile + PAY.gun + PAY.clear);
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
  check('a mission cleared pays by rank', pay === PAY.mission + PAY.rank.B && r.p.credits === pay && r.p.medals['mission-one'] === 1);
  check('the best rank and score are kept', r.p.missions.m1.rank === 'B' && r.p.missions.m1.score === 4200 && r.p.bestRank === 'B');
  r.p.missionEnd({ id: 'm1', won: true, score: 9000, rank: 'S', kills: 6, time: 150, damage: 0, losses: 0 });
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
  check('unknown medals and paints are dropped', bad.medals['first-kill'] === 1 && !('no-such-medal' in bad.medals) && bad.owned.paints.join() === 'grey,storm,night');
  check('a chosen paint that is not owned falls back to grey', bad.selected.paint === 'grey' && bad.selected.jet === bad.owned.jets[0]);
  const half = read('{"credits": 750.9, "owned": null, "selected": "x", "stats": [], "medals": "many"}');
  check('half a record keeps what it can', half.credits === 750 && half.owned.paints.join() === 'grey,storm' && half.selected.paint === 'grey');
  const thrower = new Progress({ load: () => { throw new Error('storage is off'); }, save: () => { throw new Error('storage is full'); } });
  thrower.begin(); thrower.kill(0, 'gun');
  check('storage that throws does not stop the game', thrower.credits === PAY.gun);
  // a save from before a medal existed gets the medal quietly
  const old = fresh(); old.stats.missileKills = 12;
  const o = rig(JSON.stringify(old));
  check('an older save is given the medals it already deserves, quietly', o.p.medals['first-kill'] === 1 && o.p.medals['ten-kills'] === 1 && o.medals().length === 0);
  check('the storage key is our own', KEY === 'pilot');
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
