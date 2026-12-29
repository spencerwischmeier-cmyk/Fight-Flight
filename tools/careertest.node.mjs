// A pilot's career (src/progress-career.js) and what the record does with it: grades, their pay, what is told, an older
// save, the medals added in round 11, an aircraft that is a prize, a scheme that was won, and the run through the gorge.
// usage: node tools/careertest.node.mjs
import { GRADES, GRADE_PAY, MERIT, merit, gradeFor, standing, insignia, GorgeRun } from '../src/progress-career.js';
import { AIRFRAMES, airframeById } from '../src/airframes.js';
import { Progress, PAY, read } from '../src/progress.js';
import { MEDALS } from '../src/medals.js';
import { MISSIONS } from '../src/mission-data.js';
import { PAINTS } from '../src/paint.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
// (the prize for the last mission: the table's own if it has one, else a stand-in)
if (!AIRFRAMES.some(a => a.prize)) AIRFRAMES.push({ ...airframeById('dl9'), id: 'px99', name: 'PX-99 Test', short: 'Test', price: Infinity, prize: 'clear-nightwharf' });
const prize = AIRFRAMES.find(a => a.prize);
function rig(saved = null) {
  const box = { saved, now: 0, news: [] };
  box.p = new Progress({ load: () => box.saved, save: t => { box.saved = t; }, clock: () => box.now, announce: (name, d) => { if (name !== 'progress:change') box.news.push([name, d]); } });
  box.told = name => box.news.filter(n => n[0] === name).map(n => n[1]);
  box.fly = (secs, fn = () => {}, mode = 'free') => { box.p.begin(mode); box.now += secs; fn(box.p); box.p.end(); };
  return box;
}

// ---- the ladder
check('ten grades from cadet up, each asking more than the last by a wider step, and paying more', GRADES.length === 10 && GRADES[0].name === 'Cadet' && GRADES[0].at === 0
  && GRADES.every((g, i) => !i || (g.at > GRADES[i - 1].at && g.pay > GRADES[i - 1].pay)) && GRADES.every((g, i) => i < 2 || g.at - GRADES[i - 1].at > GRADES[i - 1].at - GRADES[i - 2].at), GRADES.map(g => `${g.name} ${g.at}`).join(', '));
check('names are short enough for the nameplate and all different', GRADES.every(g => g.name.length <= 14) && new Set(GRADES.map(g => g.name)).size === GRADES.length);
check('every grade has a badge of its own', new Set(GRADES.map((g, i) => insignia(i))).size === GRADES.length && GRADES.every((g, i) => !/NaN|undefined/.test(insignia(i))));
check('a grade is the last one whose merit is reached', gradeFor(0) === 0 && gradeFor(149) === 0 && gradeFor(150) === 1 && gradeFor(1e9) === 9);
check('an empty or damaged record is worth nothing, not a number that is not one', merit({}) === 0 && merit(null) === 0 && merit({ stats: { time: NaN, missileKills: 'x' }, missions: { a: null }, proving: { b: 'tin' } }) === 0);

// ---- a new pilot rises
{
  const b = rig();
  check('a new pilot is a cadet with nothing to be told', b.p.standing.name === 'Cadet' && b.p.standing.merit === 0 && b.p.promote() === false && b.p.news.length === 0);
  b.p.begin('free'); b.now += 60; b.p.kill(1, 'missile', 'fighter'); b.p.kill(0, 'gun', 'fighter'); b.p.clear();
  check('nothing is handed out in the middle of a flight, however much is done', b.p.standing.name === 'Cadet' && b.told('grade').length === 0 && b.p.standing.merit >= 150);
  const had = b.p.credits; b.p.end();
  check('at the end of it the cadet is a wingman: told once, paid once, saved', b.p.standing.name === 'Wingman' && b.told('grade').length === 1 && b.p.credits === had + GRADES[1].pay && JSON.parse(b.saved).grade === 1 && b.p.news.length === 1 && b.p.news[0].name === 'Wingman', `${b.p.credits - had}`);
  check('the sortie card counts what the flight earned, not the grade', b.p.lastSortie.credits === had);
  const again = rig(b.saved);
  check('starting the game again gives it neither twice nor away', again.p.promote() === false && again.p.standing.name === 'Wingman' && again.p.credits === b.p.credits && again.p.news.length === 0);
  const s = b.p.standing;
  check('how far to the next is said', s.next.name === 'Pilot' && s.togo === GRADES[2].at - s.merit && s.part >= 0 && s.part < 1, `${s.merit}, ${s.togo} to go`);
}
// ---- an older save, from before there were grades
{
  const save = JSON.stringify({ v: 4, credits: 100, stats: { missileKills: 200, gunKills: 20, sorties: 30, time: 3 * 3600, bestStreak: 12, waves: 40, cleanWaves: 9, missionsCleared: 6 },
    missions: Object.fromEntries(MISSIONS.slice(0, 6).map(m => [m.id, { cleared: 1, rank: 'A', score: 5000 }])), owned: { jets: ['sf26'] }, selected: { jet: 'sf26' } });
  const b = rig(save), was = b.p.credits;
  check('it loads with its credits as they were', was === 100 && b.p.record.grade === null);
  const rose = b.p.promote(), g = b.p.standing;
  const due = GRADES.slice(1, g.grade + 1).reduce((n, x) => n + x.pay, 0);
  check('it is given the grade its record is worth, with the pay of every grade on the way, told once', rose && g.grade >= 4 && g.grade <= 6 && b.p.credits === was + due && b.p.news.filter(n => n.grade).length === 1 && b.p.promote() === false, `${g.name}, +${due}`);
  check('a grade that is not one is put right', read('{"grade":99}').grade === null && read('{"grade":-1}').grade === null && read('{"grade":"3"}').grade === null && read('{"grade":3}').grade === 3);
}
// ---- how long it takes: the pace the prices assume (four fighters and a wave's bonus every three minutes; a mission now and then)
{
  const b = rig(); let hours = 0; const at = {};
  while (b.p.standing.next && hours < 40) {
    b.fly(3600, p => { for (let i = 0; i < 60; i++) p.kill(i % 4, 'missile', 'fighter'); const m = MISSIONS[hours]; for (let i = 0; i < 3; i++) p.missionEnd({ id: (m ?? MISSIONS[0]).id, won: true, rank: i ? 'A' : 'B', score: 4000, damage: 20 }); });
    hours++; at[b.p.standing.name] ??= hours;
  }
  check('the top takes ten to twenty hours; the first hour is good for three grades or more', hours >= 9 && hours <= 20 && rigFirst() >= 3, `${hours} hours: ${Object.entries(at).map(([n, h]) => `${n} ${h}`).join(', ')}`);
  function rigFirst() { return Math.max(...Object.entries(at).filter(([, h]) => h === 1).map(([n]) => GRADES.findIndex(g => g.name === n))); }
  check('everything the grades pay is what is counted as paid once', b.told('grade').reduce((n, g) => n + g.pay, 0) === GRADE_PAY && GRADE_PAY < 7000, `${GRADE_PAY}`);
}
// ---- the newer medals
{
  const b = rig(), has = id => !!b.p.medals[id];
  b.fly(20, p => p.kill(0, 'missile', 'jammer')); check('a jammer', has('jammer-down') && !has('gunship-down') && PAY.kind.jammer > PAY.kind.fighter);
  b.fly(20, p => p.kill(0, 'missile', 'gunship')); check('a gunship', has('gunship-down'));
  b.fly(20, p => p.missionEnd({ id: 'last-light', won: true, rank: 'B', damage: 12, losses: 0 })); const no = has('clean-mission');
  b.fly(20, p => p.missionEnd({ id: 'last-light', won: true, rank: 'B', damage: 0, losses: 1 })); const nor = has('clean-mission');
  b.fly(20, p => p.missionEnd({ id: 'last-light', won: false, rank: null, damage: 0, losses: 0 })); const lost = has('clean-mission');
  b.fly(20, p => p.missionEnd({ id: 'last-light', won: true, rank: 'B', damage: 0, losses: 0 }));
  check('a mission without a scratch: not with damage, not after being shot down, not when lost', !no && !nor && !lost && has('clean-mission'));
  b.p.daily(2); const two = has('daily-three'); b.p.daily(3); b.p.daily(1); check('three daily sorties running, and a shorter run later takes nothing back', !two && has('daily-three') && !has('daily-seven') && b.p.stats.dailyStreak === 3);
  b.p.daily(7); check('seven', has('daily-seven')); b.p.daily('lots'); check('a count that is none is left alone', b.p.stats.dailyStreak === 7);
  for (let i = 0; i < 6; i++) { b.p.missionEnd({ id: `rival-${i}`, won: true, rank: 'A', damage: 5 }); if (i === 4) check('one rival, not yet all', has('rival-one') && !has('rival-all')); }
  check('all six rivals', has('rival-all'));
  b.p.gorge(); check('the gorge', has('gorge-run') && b.p.stats.gorge === 1);
  check('medals have a name, a short mark, words, and ids of their own', MEDALS.every(m => m.name && m.mark && m.mark.length <= 4 && m.how.length <= 90) && new Set(MEDALS.map(m => m.id)).size === MEDALS.length, `${MEDALS.length} medals`);
}
// ---- an aircraft that is a prize
{
  const both = AIRFRAMES.filter(a => a.prize === prize.prize && !a.soon).map(a => a.id).sort();          // (since round 42 a boss gives an old one and a new one)
  const b = rig(); b.p.earn(1e6, 'test');
  check('it has no price and cannot be bought, whatever is in the purse', b.p.price('jet', prize.id) === null && b.p.buy('jet', prize.id) === 'prize' && !b.p.owns('jet', prize.id) && b.p.credits === 1e6);
  check('...but it can be tried', b.p.tryOut(prize.id) && b.p.airframe.id === prize.id && b.p.tryOut(null));
  b.fly(60, p => p.missionEnd({ id: 'nightwharf', won: true, rank: 'C', damage: 50 }), 'nightwharf');
  check('sinking the Nightwharf gives it, once, and says so', both.every(id => b.p.owns('jet', id)) && b.told('prize').length === both.length && both.every(id => b.p.news.some(n => n.prize === id)) && b.p.selected.jet === 'sf26', b.told('prize').length);
  const old = JSON.parse(b.saved); old.owned.jets = ['sf26'];
  const late = rig(JSON.stringify(old));
  check('a save that sank it before there was a prize has it waiting', both.every(id => late.p.owns('jet', id)) && late.p.news.filter(n => n.prize).length === both.length);
  check('and it is kept; if the visit ended before he was told, he is told in the next (round 15)', both.every(id => rig(b.saved).p.owns('jet', id)) && rig(b.saved).p.news.map(n => n.prize).sort().join() === both.join() && [...rig(b.saved).p.fresh].sort().join() === both.join());
  for (const id of both) b.p.told(id); const told = rig(b.saved).p; for (const id of both) b.p.seen(id); const seen = rig(b.saved).p;
  check('...once told, never again; new until it has been looked at', told.news.length === 0 && [...told.fresh].sort().join() === both.join() && seen.news.length === 0 && seen.fresh.length === 0 && seen.owns('jet', prize.id));
}
// ---- a paint scheme that was won
{
  const b = rig(), s = PAINTS.find(q => q.price > 0);
  check('a scheme can be handed over: owned, not worn, not counted as bought', b.p.give('paint', s.id) && b.p.owns('paint', s.id) && b.p.selected.paint !== s.id && b.p.stats.bought === 0 && !b.p.medals['new-colours']);
  check('one nobody has heard of cannot be', b.p.give('paint', 'nothing-like-it') === false);
}
// ---- the gorge, flown
{
  const line = Array.from({ length: 91 }, (_, i) => ({ x: i * 90, z: Math.sin(i / 9) * 700, width: 260, floor: 0, heading: 0 }));
  const run = (path, start = 0, end = 90) => { const g = new GorgeRun(line); let out = 0; const d = Math.sign(end - start); for (let i = start; d > 0 ? i <= end : i >= end; i += d * 0.6) { const p = line[Math.round(i)], q = path(i); out += g.step(p.x + (q.x ?? 0), q.y ?? 90, p.z + (q.z ?? 0)) ? 1 : 0; } return out; };
  check('flown low from end to end it counts, once, either way', run(() => ({})) === 1 && run(() => ({}), 90, 0) === 1);
  check('over the rim it does not', run(() => ({ y: 500 })) === 0);
  check('hopping out half way for long does not; a moment over the rim is forgiven', run(i => ({ y: i > 40 && i < 52 ? 420 : 90 })) === 0 && run(i => ({ y: i > 40 && i < 43 ? 420 : 90 })) === 1);
  check('joining it half way does not', run(() => ({}), 40, 90) === 0);
  check('nor does turning back at the middle', (() => { const g = new GorgeRun(line); let n = 0; for (const i of [...Array(46).keys(), ...[...Array(46).keys()].reverse()]) n += g.step(line[i].x, 90, line[i].z) ? 1 : 0; return n === 0; })());
}
console.log(fails ? `${fails} FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
