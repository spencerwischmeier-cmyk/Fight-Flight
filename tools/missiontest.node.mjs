// Checks the mission rules in plain Node: phases advance, the fail rules, the score, the rank, the saved record.
// usage: node tools/missiontest.node.mjs
import { MISSIONS } from '../src/mission-data.js';
import { MissionRun, OBJECTIVES, POINTS, SCORE, LEVELS, limits, placeBy, wrap, score, rank, clock, readSaved, mergeBest, listFor } from '../src/mission-logic.js';
import { LINES, RECORDED, wanted } from '../src/mission-lines.js';
import { VOICE } from '../src/sounds.js';

let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const byId = id => MISSIONS.find(m => m.id === id);

// A stand-in for the game: a sky that holds the enemies sent in, and a pilot who shoots one down every so often.
//   every: seconds a fighter takes to shoot down (0 = never shoots); a drone takes half as long, an ace 1.6 times,
//          a bomber 2.5 times
//   cap: the most the sky will hold; gun: every nth kill is a gun kill; hitEvery: takes a hit every so many seconds
//   arrive: seconds a bomber needs to get through, once sent; level: the difficulty
const COST = { fighter: 1, drone: 0.5, ace: 1.6, heavy: 2.5 };
function fly(mission, { every = 8, cap = 8, gun = 0, hitEvery = 0, limit = 1200, deadFrom = -1, deadFor = 0, arrive = 112, level = 'normal' } = {}) {
  const log = { spawned: 0, kinds: [], goals: [], notices: [], says: [], resupplies: 0, result: null, objectives: 0, peak: 0, sent: {} };
  const sky = [];
  const facts = { alive: 0, damage: 0, losses: 0, dead: false, bombers: 0 };
  const run = new MissionRun(mission, {
    spawn(g) { const n = Math.min(g.n, cap - sky.length), kind = g.kind ?? 'fighter'; for (let i = 0; i < n; i++) sky.push({ kind, age: 0 }); log.spawned += n; log.sent[kind] = (log.sent[kind] ?? 0) + n; return n; },
    notice(n) { if (n.toast) log.notices.push(n.toast); if (n.say) log.says.push(n.say); },
    objective(o) { log.objectives++; if (log.goals.at(-1) !== o.text) log.goals.push(o.text); },
    resupply() { log.resupplies++; facts.damage = Math.max(0, facts.damage - 34); },
    end(r) { log.result = r; },
  }, level);
  const dt = 0.1;
  let sinceKill = 0, sinceHit = 0, t = 0, n = 0;
  while (!run.over && t < limit) {
    t += dt;
    facts.dead = deadFrom >= 0 && t >= deadFrom && t < deadFrom + deadFor;
    if (sky.length && every > 0 && !facts.dead && (sinceKill += dt) >= every * COST[sky[0].kind]) {
      sinceKill = 0; n++;
      run.kill(gun && n % gun === 0 ? 'gun' : 'missile', sky.shift().kind);
    }
    for (let i = sky.length - 1; i >= 0; i--) {       // bombers that have been flying long enough are through
      if (sky[i].kind === 'heavy' && (sky[i].age += dt) >= arrive) { sky.splice(i, 1); run.leak(); }
    }
    if (hitEvery > 0 && (sinceHit += dt) >= hitEvery) {
      sinceHit = 0;
      facts.damage += 34;
      if (facts.damage >= 100) { facts.losses++; facts.damage = 0; }
    }
    facts.alive = sky.length; log.peak = Math.max(log.peak, sky.length);
    facts.bombers = sky.filter(e => e.kind === 'heavy').length;
    run.update(dt, facts);
  }
  return { run, log, t };
}

// ---- the missions as written
{
  const ids = new Set(MISSIONS.map(m => m.id));
  check('there are three missions, each with its own id', MISSIONS.length >= 3 && ids.size === MISSIONS.length);
  for (const m of MISSIONS) {
    const r = m.ranks;
    check(`${m.name}: has a name, a place, a sky, a line for the list and a briefing`, !!(m.name && m.place && m.blurb && m.brief?.length && m.expect) && ['dawn', 'noon', 'dusk', 'overcast', 'night'].includes(m.sky));
    check(`${m.name}: the briefing is two or three of its own lines, Sundial's`, m.brief.length >= 2 && m.brief.length <= 3 && m.brief.every(k => LINES[k]?.who === 'awacs' && LINES[k].text.length > 20), m.brief.join(' '));
    check(`${m.name}: rank scores go S > A > B > 0`, r.S > r.A && r.A > r.B && r.B > 0, JSON.stringify(r));
    check(`${m.name}: every phase has a goal that fits the readout and a known kind of objective`,
      m.phases.length >= 1 && m.phases.every(p => p.goal && p.goal.length <= 26 && p.plan && OBJECTIVES[p.objective.type]), m.phases.map(p => p.goal).join(' | '));
    const says = [...m.phases.flatMap(p => [p.start?.say, p.done?.say, ...(p.tips ?? []).map(t => t.say), ...(p.groups ?? []).map(g => g.say)]), ...Object.values(m.calls ?? {})].filter(Boolean);
    check(`${m.name}: every radio line asked for has a recording or its words`, says.every(k => VOICE[k] || LINES[k]), says.filter(k => !VOICE[k] && !LINES[k]).join(' '));
    const own = new Set(says.filter(k => LINES[k] && k !== 'mRearm'));        // (the re-arming line is every mission's)
    check(`${m.name}: three to six lines of its own in flight`, own.size >= 3 && own.size <= 6, [...own].join(' '));
    const toasts = m.phases.flatMap(p => [p.start?.toast, p.done?.toast, ...(p.tips ?? []).map(t => t.toast), ...(p.groups ?? []).map(g => g.toast)]).filter(Boolean);
    check(`${m.name}: notices are short enough for the pill`, toasts.every(t => t.length <= 36), toasts.filter(t => t.length > 36).join(' | '));
    const kinds = m.phases.flatMap(p => [...(p.groups ?? []).map(g => g.kind ?? 'fighter'), ...(p.reinforce?.kinds ?? [])]);
    check(`${m.name}: every kind of enemy has a score`, kinds.every(k => POINTS[k] > 0), kinds.join(' '));
  }
}

// ---- Mission 1: three phases, in order, to a win
{
  const m = byId('last-light');
  const { run, log, t } = fly(m, { every: 12 });
  check('Mission 1: a steady pilot wins it', log.result?.won === true && log.result.why === 'won', JSON.stringify(log.result));
  check('Mission 1: the three objectives are shown in order', log.goals.join('|') === m.phases.map(p => p.goal).join('|'), log.goals.join('|'));
  check('Mission 1: nine enemies are sent and nine shot down', log.spawned === 9 && run.kills === 9, `${log.spawned} sent, ${run.kills} down`);
  check('Mission 1: two drones, six fighters and an ace, each scored as what it is', log.sent.drone === 2 && log.sent.fighter === 6 && log.sent.ace === 1 && run.killPoints === 2 * POINTS.drone + 6 * POINTS.fighter + POINTS.ace, `${JSON.stringify(log.sent)} ${run.killPoints}`);
  check('Mission 1: the jet is re-armed after each phase', log.resupplies === 3, String(log.resupplies));
  check('Mission 1: Sundial calls each group, the second pair and each re-arming', log.says.join(' ') === 'mScouts mRearm mRaiders m1Second mRearm mLeader', log.says.join(' '));
  check('Mission 1: takes about four to six minutes at a first-timer\'s pace', t > 100 && t < 360, `${Math.round(t)} s at one kill every 12 s`);
  check('Mission 1: never more than five enemies at once', log.peak <= 5, String(log.peak));
  const quick = fly(m, { every: 3 });
  check('Mission 1: a quick pilot is not kept waiting for the second pair', quick.t < 75, `${Math.round(quick.t)} s`);
  // the count the player sees climbs within a phase
  const seen = [];
  const r2 = new MissionRun(m, { spawn: g => g.n, objective: o => seen.push(`${o.text} ${o.done}/${o.total}`) });
  const f = { alive: 0, damage: 0, losses: 0, dead: false };
  r2.update(2.5, f); f.alive = 2; r2.update(0.1, f);
  r2.kill('missile', 'fighter'); f.alive = 1; r2.update(0.1, f);
  r2.kill('gun', 'fighter'); f.alive = 0; r2.update(0.1, f);
  check('Mission 1: the objective counts 0/2, 1/2, 2/2', seen.join(', ') === 'Shoot down the scouts 0/2, Shoot down the scouts 1/2, Shoot down the scouts 2/2', seen.join(', '));
  check('Mission 1: nothing new arrives during the rest between phases', r2.phase === 0 && r2.st === null && r2.gap > 0);
  r2.update(6.1, f);
  check('Mission 1: then the next phase begins', r2.phase === 1 && r2.st !== null);
}

// ---- fail rules
{
  const m = byId('last-light');
  const f = { alive: 2, damage: 0, losses: 0, dead: false };
  let ended = null;
  const run = new MissionRun(m, { spawn: g => g.n, end: r => { ended = r; } });
  run.update(3, f);
  f.losses = m.lives; run.update(0.1, f);
  check('shot down as often as allowed: still flying', !run.over);
  f.losses = m.lives + 1; run.update(0.1, f);
  check('shot down once more: mission failed', run.over && ended?.won === false && ended.why === 'down', JSON.stringify(ended));
  const before = run.kills; run.kill('missile', 'fighter');
  check('nothing counts after the end', run.kills === before);

  const slow = fly(m, { every: 0, limit: 2000 });
  check('out of time: mission failed', slow.log.result?.won === false && slow.log.result.why === 'time' && Math.abs(slow.t - m.time) < 0.5, JSON.stringify(slow.log.result));
  check('out of time: the player is told once, a minute before', slow.log.notices.filter(n => n === 'One minute left').length === 1, slow.log.notices.join(' | '));
  check('out of time: Sundial says so too', slow.log.says.includes('mMinute'));
  check('no such warning in a mission with no time limit', !fly(byId('harrow-watch'), { every: 0 }).log.notices.includes('One minute left'));
  const quit = new MissionRun(m, { spawn: g => g.n });
  quit.update(3, { alive: 2, damage: 0, losses: 0, dead: false }); quit.kill('missile', 'fighter');
  const q = quit.abandon();
  check('leaving early is a mission not won, with the kills so far', q.won === false && q.why === 'quit' && q.kills === 1 && quit.over);
}

// ---- score and rank
{
  const m = byId('last-light');
  const base = { won: true, time: m.par, kills: 9, gunKills: 0, killPoints: 5500, damage: 0, losses: 0 };
  const s0 = score(m, base);
  check('score: kills plus the bonus for finishing', s0.total === 5500 + SCORE.clear, String(s0.total));
  check('score: a gun kill is worth more than a missile kill', score(m, { ...base, gunKills: 1 }).total === s0.total + SCORE.gun);
  check('score: each second under par is a bonus', score(m, { ...base, time: m.par - 60 }).total === s0.total + 60 * SCORE.second);
  check('score: no bonus for being over par', score(m, { ...base, time: m.par + 60 }).total === s0.total);
  check('score: damage costs points', score(m, { ...base, damage: 68 }).total === s0.total - 68 * SCORE.damage);
  check('score: being shot down costs more', score(m, { ...base, losses: 1 }).total === s0.total - SCORE.loss);
  const lost = score(m, { ...base, won: false, time: 100 });
  check('score: a lost mission gets no finishing or time bonus', lost.total === 5500, String(lost.total));
  check('score: never below zero', score(m, { ...base, won: false, killPoints: 0, losses: 3, damage: 300 }).total === 0);
  check('score: the table adds up to the total', s0.rows.reduce((n, r) => n + r[2], 0) === s0.total && s0.rows.every(r => r.length === 3));
  check('rank: S, A, B and C by the mission\'s own scores', rank(m, m.ranks.S, true) === 'S' && rank(m, m.ranks.S - 1, true) === 'A' && rank(m, m.ranks.A - 1, true) === 'B' && rank(m, m.ranks.B - 1, true) === 'C' && rank(m, 0, true) === 'C');
  check('rank: none for a mission that was lost', rank(m, 99999, false) === null);
  for (const mm of MISSIONS) {
    const ace = fly(mm, { every: 4, gun: 3 }), rough = fly(mm, { every: 16, hitEvery: 25 });
    const sa = score(mm, ace.log.result), sr = score(mm, rough.log.result);
    const ra = rank(mm, sa.total, ace.log.result.won), rr = rank(mm, sr.total, rough.log.result.won);
    check(`${mm.name}: a sharp, clean flight earns an S`, ra === 'S', `${sa.total} -> ${ra} ${JSON.stringify(ace.log.result)}`);
    check(`${mm.name}: a rough one that still wins earns less`, !rough.log.result.won || ['A', 'B', 'C'].includes(rr), `${sr.total} -> ${rr} ${JSON.stringify(rough.log.result)}`);
    console.log(`     ${mm.name}: sharp ${sa.total} (${ra}) in ${clock(ace.t)}; rough ${sr.total} (${rr ?? 'lost: ' + rough.log.result.why}) in ${clock(rough.t)}`);
  }
  check('clock: 95 seconds reads 1:35', clock(95) === '1:35' && clock(0) === '0:00' && clock(600) === '10:00');
}

// ---- Mission 2: stop the bombers
{
  const m = byId('harrow-watch');
  const { run, log, t } = fly(m, { every: 9 });
  check('Mission 2: a steady pilot stops every bomber and wins', log.result?.won && run.leaks === 0 && log.sent.heavy === 8, `${JSON.stringify(log.result)} ${JSON.stringify(log.sent)}`);
  check('Mission 2: three waves, in order', log.goals.join('|') === m.phases.map(p => p.goal).join('|'), log.goals.join('|'));
  check('Mission 2: the win does not wait for the escorts', log.result?.kills >= 8 && log.result.kills <= 15, String(log.result?.kills));
  check('Mission 2: the sky never holds more than the fight can (16)', log.peak <= 16, String(log.peak));
  const some = fly(m, { every: 19 });
  check('Mission 2: a slower pilot lets some through and can still win', some.log.result?.won && some.run.leaks >= 1 && some.run.leaks < m.leaks, `${some.run.leaks} through ${JSON.stringify(some.log.result)}`);
  check('Mission 2: each one through is called out with the count', some.log.notices.some(n => /^A bomber got through: 1 of 4$/.test(n)) && some.log.says.includes('mLeak'), some.log.notices.join(' | '));
  check('Mission 2: and costs points', score(m, some.log.result).rows.some(r => r[0] === 'Bombers through' && r[2] === -some.run.leaks * SCORE.leak));
  const idle = fly(m, { every: 0 });
  check('Mission 2: four through and the base is lost', idle.log.result?.won === false && idle.log.result.why === 'leak' && idle.run.leaks === 4, JSON.stringify(idle.log.result));
  check('Mission 2: the last warning comes when one more would lose it', idle.log.says.filter(k => k === 'm2Last').length === 1 && idle.log.says.indexOf('m2Last') > idle.log.says.indexOf('mLeak'), idle.log.says.join(' '));
  check('Mission 2: Easy allows one more through, Hard one fewer', fly(m, { every: 0, level: 'easy' }).run.leaks === 5 && fly(m, { every: 0, level: 'hard' }).run.leaks === 3);
  // a wave is over when its bombers are all down or through, whatever the escorts are doing
  const r = new MissionRun(m, { spawn: g => g.n });
  const f = { alive: 0, damage: 0, losses: 0, dead: false, bombers: 0 };
  r.update(2.5, f); f.alive = 4; f.bombers = 2; r.update(1, f);
  check('Mission 2: the first wave is two bombers', r.phase === 0 && r.shown.total === 2 && r.shown.done === 0, JSON.stringify(r.shown));
  r.kill('missile', 'heavy'); f.alive = 3; f.bombers = 1; r.update(0.1, f);
  check('Mission 2: the count is bombers stopped, not escorts', r.shown.done === 1 && (r.kill('missile', 'fighter'), r.update(0.1, f), r.shown.done === 1));
  r.leak(); f.alive = 1; f.bombers = 0; r.update(0.1, f);
  check('Mission 2: one down and one through ends the wave', r.st === null && r.leaks === 1 && !r.over);
}

// ---- Mission 3: the swarm, a count against the clock
{
  const m = byId('wasp-season');
  const { run, log } = fly(m, { every: 12, cap: 16 });
  check('Mission 3: twenty-four kills wins it', log.result?.won && run.kills === 24, JSON.stringify(log.result));
  check('Mission 3: mostly drones, and one ace who has to go down too', log.sent.drone >= 18 && log.sent.ace === 1 && log.spawned === 24, JSON.stringify(log.sent));
  check('Mission 3: a real swarm, but never more than the fight can hold', log.peak >= 5 && log.peak <= 8, String(log.peak));
  check('Mission 3: Sundial counts it down', ['mDrones', 'm3Start', 'm3More', 'mHalf', 'mSweep', 'm3Ace'].every(k => log.says.includes(k)), log.says.join(' '));
  const slow = fly(m, { every: 40, cap: 16 });
  check('Mission 3: too slow and the clock beats you', slow.log.result?.won === false && slow.log.result.why === 'time', JSON.stringify(slow.log.result));
  check('Mission 3: seven minutes at every level, as Sundial says', limits(m, 'easy').time === 420 && limits(m, 'hard').time === 420 && /seven minutes/.test(LINES.m3Start.text) && /seven minutes/.test(LINES.m3Brief2.text));
  const full = fly(m, { every: 9, cap: 2 });
  check('Mission 3: a sky that will only hold two still gets there', full.log.result?.won && full.run.kills === 24 && full.log.peak <= 2, JSON.stringify(full.log.result));
  const full1 = fly(byId('last-light'), { every: 9, cap: 1 });
  check('Mission 1: and so does Mission 1 with room for one at a time', full1.log.result?.won && full1.run.kills === 9, JSON.stringify(full1.log.result));
}

// ---- difficulty, placing a group by the goal, and the lines
{
  const m = byId('last-light');
  check('levels: Easy gives a life more; Normal is the mission as written', limits(m, 'easy').lives === m.lives + 1 && limits(m, 'easy').time === m.time && limits(m, 'normal').lives === m.lives && limits(m, 'normal').time === m.time && limits(m, 'nonsense').level === 'normal');
  const t = { won: true, time: m.par, kills: 9, gunKills: 0, killPoints: 5100, damage: 0, losses: 0 };
  const n = score(m, { ...t, level: 'normal' }), e = score(m, { ...t, level: 'easy' }), h = score(m, { ...t, level: 'hard' });
  check('levels: Hard scores more and Easy less, with a row that says so', h.total === Math.round(n.total * LEVELS.hard.score) && e.total === Math.round(n.total * LEVELS.easy.score) && h.rows.at(-1)[0] === 'Hard difficulty' && n.rows.length === 6);
  check('levels: the table still adds up', [e, h].every(x => x.rows.reduce((a, r) => a + r[2], 0) === x.total));
  const r = new MissionRun(m, {}, 'hard');
  r.eased('easy'); r.eased('hard');
  check('levels: turning it down in the pause menu scores as the easier level', r.lim.score === LEVELS.easy.score && r._tally(true).level === 'easy' && r.lim.lives === m.lives);

  const goal = { x: 36200, z: 28400 };
  // the player 30 km out, pointing at the goal: a group 25 km out on the same line is 5 km dead ahead
  const px = goal.x - 0.6 * 30000, pz = goal.z + 0.8 * 30000;
  const a = placeBy(goal, px, pz, 0.6, -0.8, 25000, 0);
  check('placing: on the player\'s own line, between the player and the goal', Math.abs(a.distance - 5000) < 1 && Math.abs(a.bearing) < 0.01, `${a.distance} m at ${a.bearing}`);
  const b = placeBy(goal, px, pz, 0.6, -0.8, 25000, 20), c = placeBy(goal, px, pz, 0.6, -0.8, 25000, -20);
  check('placing: a side swings it round the goal, one way or the other', Math.abs(Math.hypot(b.x - goal.x, b.z - goal.z) - 25000) < 1 && b.bearing * c.bearing < 0 && Math.abs(b.distance - c.distance) < 1 && b.distance > 9000 && b.distance < 12000, `${b.distance} m at ${b.bearing}, ${c.distance} m at ${c.bearing}`);
  const far = placeBy(goal, px + 65536, pz - 65536, 0.6, -0.8, 25000, 0);
  check('placing: the same wherever the world has wrapped to', Math.abs(far.distance - 5000) < 1 && Math.abs(far.bearing) < 0.01 && wrap(65536 + 10) === 10 && wrap(-40000) === 25536);
  const behind = placeBy(goal, px, pz, -0.6, 0.8, 25000, 0);
  check('placing: behind a player who is flying away', Math.abs(Math.abs(behind.bearing) - 180) < 0.01);

  check('lines: each has a speaker and its words, and none is stage directions', Object.values(LINES).every(l => ['awacs', 'enemy'].includes(l.who) && l.text.length >= 12 && l.text.length <= 130 && !/[\[\(\*]/.test(l.text)), Object.entries(LINES).filter(([, l]) => l.text.length > 130).map(([k]) => k).join(' '));
  check('lines: the ones recorded this round keep their exact words', LINES.mScouts.text === 'Two scouts ahead of the main flight. Take them first.' && LINES.mRearm.text === 'You are re-armed. Stand by for the next group.' && LINES.mRelief.text === 'Relief flight is on station. Well held, Ember.' && LINES.mSweep.text === 'Twelve kills before the light goes. The clock is running.' && LINES.mHold.text === 'Relief flight is three minutes out. Hold the sky until then.' && LINES.mRaiders.text === 'Four raiders inbound, in pairs. Do not let them through.' && LINES.mLeader.text === 'Their leader is coming in with an escort. He is tougher than the rest.');
  check('lines: the older recorded ones the missions lean on are all there', RECORDED.every(k => VOICE[k]), RECORDED.filter(k => !VOICE[k]).join(' '));
  if (process.argv.includes('lines')) for (const [key, who, text] of wanted(Object.keys(VOICE))) console.log(`     ${key} (${who === 'awacs' ? 'Sundial' : 'enemy pilot'}): "${text}"`);
}

// ---- the saved record
{
  let saved = readSaved('');
  check('saved: nothing saved reads as an empty record', Object.keys(saved).length === 0 && Object.keys(readSaved('not json')).length === 0 && Object.keys(readSaved('[1]')).length === 0);
  let list = listFor(MISSIONS, saved);
  check('saved: only the first mission is open at the start', list[0].unlocked && !list[1].unlocked && !list[2].unlocked && list[0].rank === null);
  saved = mergeBest(saved, 'last-light', { won: false, rank: null, score: 3000, time: 200 });
  check('saved: a lost mission clears nothing', !saved['last-light'].cleared && !listFor(MISSIONS, saved)[1].unlocked);
  saved = mergeBest(saved, 'last-light', { won: true, rank: 'B', score: 7000, time: 300 });
  check('saved: a win clears it and opens the next', saved['last-light'].cleared && saved.fresh.cleared && saved.fresh.rank && listFor(MISSIONS, saved)[1].unlocked && !listFor(MISSIONS, saved)[2].unlocked);
  saved = mergeBest(saved, 'last-light', { won: true, rank: 'C', score: 5000, time: 400 });
  check('saved: a worse flight does not replace the best', saved['last-light'].rank === 'B' && saved['last-light'].score === 7000 && !saved.fresh.rank && !saved.fresh.score);
  saved = mergeBest(saved, 'last-light', { won: true, rank: 'S', score: 9500, time: 250 });
  check('saved: a better one does', saved['last-light'].rank === 'S' && saved['last-light'].score === 9500 && saved['last-light'].time === 250 && saved.fresh.rank);
  const back = readSaved(JSON.stringify(saved));
  check('saved: the record survives being written out and read back', back['last-light'].rank === 'S' && back['last-light'].cleared === true && !('fresh' in back));
  list = listFor(MISSIONS, back);
  check('saved: the list shows the best rank', list[0].rank === 'S' && list[0].cleared && list[0].score === 9500 && list[1].rank === null);
}

console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
