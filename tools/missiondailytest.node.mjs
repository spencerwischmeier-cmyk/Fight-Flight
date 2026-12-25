// The daily sortie's maker and its record, in plain Node (no fight: tools/missionranks.node.mjs flies them, `normal 1 daily:14`).
// usage: node tools/missiondailytest.node.mjs
import { dailyFor, dayKey, dayNumber, dayWords, TWISTS, readDaily, recordDay, dayOf, streakOn, payFor, weekOf } from '../src/mission-daily.js';
import { OBJECTIVES, MissionRun, limits, ranksAt, score } from '../src/mission-logic.js';
import { KINDS } from '../src/mission-data.js';
import { SKIES } from '../src/sky.js';
import { buildIslands, heightAt } from '../src/island-shape.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const days = Array.from({ length: 400 }, (_, i) => dayKey(new Date(2026, 11, 25 + i, 12))), all = days.map(k => dailyFor(k));

check('the date is written the player\'s own way, and counted in days', dayKey(new Date(2026, 11, 25, 23, 59)) === '2026-12-25' && dayNumber('2027-01-01') - dayNumber('2026-12-31') === 1 && dayNumber('2028-03-01') - dayNumber('2028-02-28') === 2 && dayWords('2026-12-25') === 'Friday 25 December', dayWords('2026-12-25'));
const real = Math.random; Math.random = () => { throw new Error('dice'); };
check('the same day gives the same sortie, whatever else is going on', JSON.stringify(dailyFor('2027-02-03')) === JSON.stringify(dailyFor('2027-02-03')));
Math.random = real;
check('and one day is not the next', new Set(all.map(m => JSON.stringify([m.name, m.sky, m.phases]))).size > 390);
for (const [what, of] of [['job', m => m.daily.job], ['rule', m => m.daily.twist], ['sky', m => m.sky]]) {
  const n = {}; for (const m of all) n[of(m)] = (n[of(m)] ?? 0) + 1;
  check(`every ${what} comes round, none much more than the others`, Object.keys(n).length >= 5 && Math.max(...Object.values(n)) < 400 * 0.34 && Math.min(...Object.values(n)) > 400 * 0.06, JSON.stringify(n));
}
check('each is a whole mission: a known kind, sky, objective, ranks in order, short words', all.every(m => m.id === 'daily' && KINDS[m.kind] && (m.sky === 'dusk' || SKIES[m.sky]) && m.phases.every(p => OBJECTIVES[p.objective.type] && p.goal.length <= 26 && p.plan.length <= 60 && (p.start?.toast ?? '').length <= 36) && m.brief[0].length < 110 && m.expect.length < 110
  && ['easy', 'normal', 'hard'].every(l => { const r = ranksAt(m, l); return r.S > r.A && r.A > r.B && r.B > 0; }) && m.phases.every(p => p.groups.every(g => !g.toast || g.toast.length <= 36))));
check('one life is one life at every level', ['easy', 'normal', 'hard'].every(l => all.filter(m => m.daily.twist === 'once').every(m => limits(m, l).lives === 0)));
check('low fuel is a clock, and never on a hold', all.every(m => (m.daily.twist === 'fuel') === (m.time > 0) && !(m.daily.twist === 'fuel' && m.daily.job === 'hold')));
check('a jammer only where the fight has one', all.every(m => m.daily.twist !== 'jammer') && days.some(k => { const m = dailyFor(k, ['fighter', 'jammer']); return m.daily.twist === 'jammer' && m.phases[0].groups.some(g => g.kind === 'jammer'); }));
{
  const isles = buildIslands(), low = [];
  for (const m of all) for (const p of m.phases) for (const g of p.groups) for (const t of g.sites ?? []) { const i = isles.find(x => x.name === m.goal.island); if (heightAt(isles, i.x + t.x, i.z + t.z) < 4) low.push(`${m.goal.island} ${t.kind} ${t.x},${t.z}`); }
  check('every ground target has land under it', low.length === 0, [...new Set(low)].join(' | '));
}
{
  // a whole one through the rules, with nobody shooting back
  const m = all.find(x => x.daily.job === 'sweep'), facts = { alive: 0, damage: 0, losses: 0, dead: false, bombers: 0, cargo: 0, targets: 0, kinds: {} };
  const run = new MissionRun(m, { spawn(g) { facts.alive += g.n; (run.q ??= []).push(...Array(g.n).fill(g.kind)); return g.n; } });
  for (let t = 0; t < 400 && !run.over; t += 0.5) { if (run.q?.length) { run.kill('missile', run.q.shift()); facts.alive--; } run.update(0.5, facts); }
  check('flown clean and quick it is worth an S', run.result?.won && score(m, run.result).total >= m.ranks.S, `${run.result && score(m, run.result).total} of ${m.ranks.S}`);
}
{
  let rec = readDaily(''), r;
  const win = (day, points, rank = 'A') => (r = recordDay(rec, day, { won: true, score: points, rank, time: 100.4, level: 'normal' }), rec = readDaily(JSON.stringify(r.rec)), r);
  check('nothing flown is nothing kept', streakOn(rec, '2026-12-25') === 0 && !dayOf(rec, '2026-12-25').won && readDaily('nonsense').day === undefined);
  r = recordDay(rec, '2026-12-25', { won: false, score: 500 }); rec = r.rec;
  check('a loss is a try and no more', rec.tries === 1 && !r.first && !r.better && streakOn(rec, '2026-12-25') === 0 && dayOf(rec, '2026-12-25').best === 0);
  win('2026-12-25', 5000);
  check('the first win of a day starts a run and is the best', r.first && r.better && streakOn(rec, '2026-12-25') === 1 && rec.tries === 2 && dayOf(rec, '2026-12-25').best === 5000);
  win('2026-12-25', 4000, 'S'); check('a poorer one the same day changes neither', !r.first && !r.better && rec.streak === 1 && dayOf(rec, '2026-12-25').rank === 'A');
  check('the next morning the run still stands, and the day is new', streakOn(rec, '2026-12-26') === 1 && dayOf(rec, '2026-12-26').best === 0 && !dayOf(rec, '2026-12-26').won);
  recordDay(rec, '2026-12-26', { won: false, score: 0 });
  win('2026-12-26', 100); check('won again the next day: two running, though the score is lower', rec.streak === 2 && dayOf(rec, '2026-12-26').best === 100);
  check('a day missed ends it, and the longest is kept', streakOn(rec, '2026-12-28') === 0 && win('2026-12-28', 1) && rec.streak === 1 && rec.longest === 2 && rec.days === 3);
  win('2026-12-31', 1); win('2027-01-01', 1); check('over the new year', rec.streak === 2);
  check('a clock set back does not keep a run going', streakOn(rec, '2026-12-20') === 0);
  const W = weekOf(rec, '2027-01-02');
  check('the card: seven days, today last, each day won with its rank', W.length === 7 && W[6].today && W[6].key === '2027-01-02' && W.map(d => d.rank ? 1 : 0).join('') === '0100110' && W[5].letter === 'Fr' && W[5].rank === 'A', JSON.stringify(W));
  check('and only a week of days is kept, whatever was there before', rec.log.length === 4 && weekOf({ day: '2026-12-25', won: true, rank: 'S', best: 9 }, '2026-12-26')[5].rank === 'S' && weekOf({}, '2026-12-26').every(d => !d.rank) && weekOf({ log: 'x' }, '2026-12-26').length === 7);
  check('the pay grows for a week and no more', payFor(1) === 400 && payFor(2) === 500 && payFor(7) === 1000 && payFor(40) === 1000);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
