// Checks the mission rules in plain Node: phases advance, the fail rules, the score, the rank, the saved record.
// usage: node tools/missiontest.node.mjs
import { MISSIONS } from '../src/mission-data.js';
import { MissionRun, OBJECTIVES, POINTS, SCORE, score, rank, clock, readSaved, mergeBest, listFor } from '../src/mission-logic.js';
import { VOICE } from '../src/sounds.js';

let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const byId = id => MISSIONS.find(m => m.id === id);

// A stand-in for the game: a sky that holds the enemies sent in, and a pilot who shoots one down every so often.
//   every: seconds between kills while there is something to shoot (0 = never shoots)
//   cap: the most the sky will hold; gun: every nth kill is a gun kill; hitEvery: takes a hit every so many seconds
function fly(mission, { every = 8, cap = 8, gun = 0, hitEvery = 0, limit = 1200, deadFrom = -1, deadFor = 0 } = {}) {
  const log = { spawned: 0, kinds: [], goals: [], notices: [], says: [], resupplies: 0, result: null, objectives: 0, peak: 0 };
  const sky = [];
  const facts = { alive: 0, damage: 0, losses: 0, dead: false };
  const run = new MissionRun(mission, {
    spawn(g) { const n = Math.min(g.n, cap - sky.length); for (let i = 0; i < n; i++) sky.push(g.kind ?? 'fighter'); log.spawned += n; return n; },
    notice(n) { if (n.toast) log.notices.push(n.toast); if (n.say) log.says.push(n.say); },
    objective(o) { log.objectives++; if (log.goals.at(-1) !== o.text) log.goals.push(o.text); },
    resupply() { log.resupplies++; facts.damage = Math.max(0, facts.damage - 34); },
    end(r) { log.result = r; },
  });
  const dt = 0.1;
  let sinceKill = 0, sinceHit = 0, t = 0, n = 0;
  while (!run.over && t < limit) {
    t += dt;
    facts.dead = deadFrom >= 0 && t >= deadFrom && t < deadFrom + deadFor;
    if (sky.length && every > 0 && !facts.dead && (sinceKill += dt) >= every) {
      sinceKill = 0; n++;
      run.kill(gun && n % gun === 0 ? 'gun' : 'missile', sky.shift());
    }
    if (hitEvery > 0 && (sinceHit += dt) >= hitEvery) {
      sinceHit = 0;
      facts.damage += 34;
      if (facts.damage >= 100) { facts.losses++; facts.damage = 0; }
    }
    facts.alive = sky.length; log.peak = Math.max(log.peak, sky.length);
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
    check(`${m.name}: has a name, a place, a line for the list and a briefing`, !!(m.name && m.place && m.blurb && m.brief?.length && m.expect));
    check(`${m.name}: rank scores go S > A > B > 0`, r.S > r.A && r.A > r.B && r.B > 0, JSON.stringify(r));
    check(`${m.name}: every phase has a goal that fits the readout and a known kind of objective`,
      m.phases.length >= 1 && m.phases.every(p => p.goal && p.goal.length <= 26 && p.plan && OBJECTIVES[p.objective.type]), m.phases.map(p => p.goal).join(' | '));
    const says = m.phases.flatMap(p => [p.start?.say, p.done?.say]).filter(Boolean);
    check(`${m.name}: every radio line asked for exists`, says.every(k => VOICE[k]), says.join(' '));
    const toasts = m.phases.flatMap(p => [p.start?.toast, p.done?.toast, ...(p.tips ?? []).map(t => t.toast)]).filter(Boolean);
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
  check('Mission 1: the leader is an ace and scores as one', log.kinds.length === 0 && run.killPoints === 8 * POINTS.fighter + POINTS.ace, String(run.killPoints));
  check('Mission 1: the jet is re-armed after each phase', log.resupplies === 3, String(log.resupplies));
  check('Mission 1: it opens with the start line and each later phase is called out', log.says.join(' ') === 'start wave wave', log.says.join(' '));
  check('Mission 1: takes about four to six minutes at a first-timer\'s pace', t > 120 && t < 360, `${Math.round(t)} s at one kill every 12 s`);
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
  check('no such warning in a mission with no time limit', !fly(byId('long-dusk'), { every: 0 }).log.notices.includes('One minute left'));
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

// ---- Mission 2: hold out for three minutes
{
  const m = byId('long-dusk');
  const { run, log, t } = fly(m, { every: 14 });
  check('Mission 2: holding out for three minutes wins it', log.result?.won && Math.abs(t - (180 + (m.lead ?? 2))) < 1, `${t.toFixed(1)} s ${JSON.stringify(log.result)}`);
  check('Mission 2: the sky is kept stocked, and never overfull', run.kills >= 8 && log.peak <= 6, `${run.kills} kills, peak ${log.peak}`);
  const idle = fly(m, { every: 0 });
  check('Mission 2: it can be won without firing a shot', idle.log.result?.won && idle.run.kills === 0 && idle.log.peak <= 6, `peak ${idle.log.peak}`);
  const down = fly(m, { every: 14, deadFrom: 30, deadFor: 4 });
  check('Mission 2: the clock stops while the player is down', Math.abs(down.t - t - 4) < 0.5, `${down.t.toFixed(1)} against ${t.toFixed(1)}`);
  const hurt = fly(m, { every: 14, hitEvery: 9 });
  check('Mission 2: shot down three times and it is lost', hurt.log.result?.won === false && hurt.log.result.why === 'down' && hurt.log.result.losses === m.lives + 1, JSON.stringify(hurt.log.result));
}

// ---- Mission 3: twelve kills against the clock
{
  const m = byId('clean-sweep');
  const { run, log } = fly(m, { every: 9 });
  check('Mission 3: twelve kills wins it', log.result?.won && run.kills === 12, JSON.stringify(log.result));
  check('Mission 3: exactly twelve are ever sent', log.spawned === 12, String(log.spawned));
  const slow = fly(m, { every: 40 });
  check('Mission 3: too slow and the clock beats you', slow.log.result?.won === false && slow.log.result.why === 'time', JSON.stringify(slow.log.result));
  const full = fly(m, { every: 9, cap: 2 });
  check('Mission 3: a sky that will only hold two still gets there', full.log.result?.won && full.run.kills === 12 && full.log.peak <= 2, JSON.stringify(full.log.result));
  const full1 = fly(byId('last-light'), { every: 9, cap: 1 });
  check('Mission 1: and so does Mission 1 with room for one at a time', full1.log.result?.won && full1.run.kills === 9, JSON.stringify(full1.log.result));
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
