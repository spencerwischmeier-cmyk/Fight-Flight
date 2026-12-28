// Checks the mission rules in plain Node: phases advance, the fail rules, the score, the rank, the saved record.
// usage: node tools/missiontest.node.mjs
import { MISSIONS, KINDS } from '../src/mission-data.js';
import { ACT_TWO } from '../src/mission-act2.js';
import { missionKind, MISSION_KINDS } from '../src/medals.js';
import { ranksAt, MissionRun, OBJECTIVES, POINTS, TARGETS, SCORE, LEVELS, SHIP, limits, leakWords, hasShips, hasSites, placeBy, levelSpot, wrap, score, rank, clock, readSaved, mergeBest, listFor, campaign, fit } from '../src/mission-logic.js';
import { buildIslands, heightAt } from '../src/island-shape.js';
import { LINES, RECORDED, CLOSING, wanted } from '../src/mission-lines.js';
import { VOICE } from '../src/sounds.js';

let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const byId = id => MISSIONS.find(m => m.id === id);

// A stand-in for the game: a sky that holds the enemies sent in, and a pilot who shoots one down every so often.
//   every: seconds a fighter takes to shoot down (0 = never shoots); a drone takes half as long, an ace 1.6 times,
//          a bomber 2.5 times
//   cap: the most the sky will hold; gun: every nth kill is a gun kill; hitEvery: takes a hit every so many seconds
//   arrive: seconds a bomber needs to get through, once sent; level: the difficulty
//   ships on the sea: once the sky is empty the pilot sinks the cargo ships one by one, and then the warships if
//   `escorts` is set; dock: seconds a cargo ship needs to get where it is going
//   targets on the ground: once the sky is empty the pilot destroys them one by one, the radar first unless
//   `radarLast` is set; a fuel tank takes the next thing in the list with it when `chain` is set
const COST = { fighter: 1, drone: 0.5, ace: 1.6, heavy: 2.5, jammer: 1.6, gunship: 3, cargo: 2, escort: 3, gun: 1, missile: 1, radar: 0.8, fuel: 0.6 };
function fly(mission, { every = 8, cap = 8, gun = 0, hitEvery = 0, limit = 1200, deadFrom = -1, deadFor = 0, arrive = 112, dock = 370, escorts = false, level = 'normal', radarLast = false, chain = false } = {}) {
  const land = [];
  const log = { spawned: 0, kinds: [], goals: [], notices: [], says: [], resupplies: 0, result: null, objectives: 0, peak: 0, sent: {}, first: {}, sides: new Set(), afloat: 0 };
  const sky = [], sea = [];
  const facts = { alive: 0, damage: 0, losses: 0, dead: false, bombers: 0, cargo: 0, targets: 0, kinds: {} };
  // (an escort's transports move on at their own pace and nobody shoots at them here; a low run is flown at 330 m/s)
  if (mission.convoy) { const c = mission.convoy; facts.convoy = { alive: c.n, total: c.n, along: 0, length: Math.hypot(c.to.x - c.from.x, c.to.z - c.from.z), speed: c.speed }; }
  if (mission.low) facts.range = 33000;
  // (the flying fortress: found after forty seconds, a part of it shot away every so often, sinking and falling at its own pace)
  const fort = mission.fort ? { state: 'hidden', echo: 12000, dist: 12000, high: mission.fort.y, core: 1, left: 20, gone: { turret: 0, launcher: 0, radar: 0, engine: 0, core: 0 } } : null;
  let sincePart = 0;
  if (fort) { facts.fort = fort; facts.range = 19000; }
  let t = 0;
  const run = new MissionRun(mission, {
    spawn(g) {
      const n = Math.min(g.n, cap - sky.length), kind = g.kind ?? 'fighter';
      for (let i = 0; i < n; i++) sky.push({ kind, age: 0 });
      log.spawned += n; log.sent[kind] = (log.sent[kind] ?? 0) + n; log.first[kind] ??= t;
      if (g.run != null) log.sides.add(g.side);
      return n;
    },
    sites(g) { for (const t of g.sites) { land.push({ kind: t.kind }); log.sent[t.kind] = (log.sent[t.kind] ?? 0) + 1; } return g.sites.map(t => t.kind); },
    ships(g) { for (const kind of g.ships) { sea.push({ kind, age: 0 }); log.sent[kind] = (log.sent[kind] ?? 0) + 1; } log.afloat = Math.max(log.afloat, sea.length); return g.ships.length; },
    notice(n) { if (n.toast) log.notices.push(n.toast); if (n.say) log.says.push(n.say); },
    objective(o) { log.objectives++; if (log.goals.at(-1) !== o.text) log.goals.push(o.text); (log.shown ??= []).push(`${o.text} ${o.done}/${o.total}`); },
    resupply() { log.resupplies++; facts.damage = Math.max(0, facts.damage - 34); },
    end(r) { log.result = r; },
  }, level);
  const dt = 0.1;
  let sinceKill = 0, sinceHit = 0, n = 0;
  while (!run.over && t < limit) {
    t += dt;
    facts.dead = deadFrom >= 0 && t >= deadFrom && t < deadFrom + deadFor;
    if (sky.length && every > 0 && !facts.dead && (sinceKill += dt) >= every * COST[sky[0].kind]) {
      sinceKill = 0; n++;
      run.kill(gun && n % gun === 0 ? 'gun' : 'missile', sky.shift().kind);
    } else if (!sky.length && every > 0 && !facts.dead) {
      const w = escorts ? sea.findIndex(e => e.kind === 'escort') : -1, j = w >= 0 ? w : sea.findIndex(e => e.kind === 'cargo');       // (warships first, for a pilot who wants them)
      if (j >= 0 && (sinceKill += dt) >= every * COST[sea[j].kind]) { sinceKill = 0; run.kill('ship', sea.splice(j, 1)[0].kind); }
      else if (j < 0 && land.length) {       // then what stands on the ground
        const r = land.findIndex(e => e.kind === 'radar'), others = land.findIndex(e => e.kind !== 'radar');
        const i = radarLast ? (others >= 0 ? others : r) : (r >= 0 ? r : 0);
        if ((sinceKill += dt) >= every * COST[land[i].kind]) {
          sinceKill = 0;
          const e = land.splice(i, 1)[0];
          run.kill('site', e.kind);
          if (chain && e.kind === 'fuel' && land.length) run.kill('site', land.splice(Math.min(i, land.length - 1), 1)[0].kind);
        }
      }
    }
    facts.targets = land.length;
    for (const k in TARGETS) facts.kinds[k] = land.filter(e => e.kind === k).length;
    for (let i = sea.length - 1; i >= 0; i--) {       // cargo ships that have been sailing long enough have got there
      if (sea[i].kind === 'cargo' && (sea[i].age += dt) >= dock) { sea.splice(i, 1); run.leak(); }
    }
    facts.cargo = sea.filter(e => e.kind === 'cargo').length;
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
    if (facts.convoy) { run.wards = facts.convoy.total; facts.convoy.along += facts.convoy.speed * dt; }
    if (mission.low) facts.range = Math.max(0, facts.range + (run.phase === 2 ? 330 : -330) * dt);
    if (fort) {
      const o = run.st && mission.phases[run.phase].objective;
      if (fort.state === 'hidden' && t > 40) fort.state = 'up';
      if ((o?.type === 'parts' || o?.type === 'drop') && (sincePart += dt) > every * 1.5) { sincePart = 0; const k = o.kinds?.[0] ?? 'launcher'; fort.gone[k]++; run.part(k === 'engine' ? 300 : 200); }
      if (o?.type === 'drop') fort.high -= 20 * dt;
      if (o?.type === 'core' && (fort.core -= dt / (every * 6)) <= 0 && fort.state === 'up') { fort.state = 'falling'; run.part(1500); }
      if (fort.state === 'falling' && (fort.left -= dt) <= 0) fort.state = 'down';
      if (o?.type === 'reach') facts.range -= 400 * dt;
    }
    run.update(dt, facts);
  }
  return { run, log, t };
}

// ---- the missions as written
{
  const ids = new Set(MISSIONS.map(m => m.id));
  check('there are ten missions, each with its own id', MISSIONS.length === 10 && ids.size === MISSIONS.length);
  check('the sixth is a strike at dawn and the last is flown at dusk, where the first was', MISSIONS[5].sky === 'dawn' && hasSites(MISSIONS[5]) && MISSIONS[6].sky === 'dusk' && MISSIONS[6].place === MISSIONS[0].place);
  check('the five skies: dusk, overcast, noon, then ships at noon or under cloud, then night', MISSIONS.map(m => m.sky).slice(0, 3).join(' ') === 'dusk overcast noon' && ['noon', 'overcast'].includes(MISSIONS[3].sky) && MISSIONS[4].sky === 'night');
  for (const m of [...MISSIONS, ...ACT_TWO]) {
    const r = m.ranks;
    check(`${m.name}: has a name, a place, a sky, a line for the list and a briefing`, !!(m.name && m.place && m.blurb && m.brief?.length && m.expect) && ['dawn', 'noon', 'dusk', 'overcast', 'night', 'storm', 'mist', 'front', 'rainbow'].includes(m.sky));
    check(`${m.name}: the briefing is two or three of its own lines, Sundial's (or Drover's, in the second act)`, m.brief.length >= 2 && m.brief.length <= 3 && m.brief.every(k => (LINES[k]?.who === 'awacs' || (m.act && ['drover', 'evensong'].includes(LINES[k]?.who))) && LINES[k].text.length > 20), m.brief.join(' '));
    check(`${m.name}: rank scores go S > A > B > 0`, r.S > r.A && r.A > r.B && r.B > 0, JSON.stringify(r));
    check(`${m.name}: every phase has a goal that fits the readout and a known kind of objective`,
      m.phases.length >= 1 && m.phases.every(p => p.goal && p.goal.length <= 26 && (p.plan || p.plan === false) && OBJECTIVES[p.objective.type]), m.phases.map(p => p.goal).join(' | '));
    const says = [...m.phases.flatMap(p => [p.start?.say, p.done?.say, ...(p.tips ?? []).map(t => t.say), ...(p.groups ?? []).map(g => g.say)]), ...Object.values(m.calls ?? {}).flat()].filter(Boolean);
    check(`${m.name}: every radio line asked for has a recording or its words`, says.every(k => VOICE[k] || LINES[k]), says.filter(k => !VOICE[k] && !LINES[k]).join(' '));
    const own = new Set(says.filter(k => LINES[k] && k !== 'mRearm'));        // (the re-arming line is every mission's)
    check(`${m.name}: three to twelve lines of its own in flight`, own.size >= 3 && own.size <= (m.night ? 26 : m.act ? 16 : 12)          /* (the boss of an act has a good deal to say, and to be said about) */, [...own].join(' '));
    const toasts = m.phases.flatMap(p => [p.start?.toast, p.done?.toast, ...(p.tips ?? []).flatMap(t => [t.toast, t.pad]), ...(p.groups ?? []).map(g => g.toast)]).filter(Boolean);
    check(`${m.name}: notices are short enough for the pill`, toasts.every(t => t.length <= 36), toasts.filter(t => t.length > 36).join(' | '));
    const kinds = m.phases.flatMap(p => [...(p.groups ?? []).flatMap(g => g.sites ? [] : g.ships ?? [g.kind ?? 'fighter']), ...(p.reinforce?.kinds ?? [])]);
    const built = m.phases.flatMap(p => (p.groups ?? []).flatMap(g => (g.sites ?? []).map(t => t.kind)));
    check(`${m.name}: every kind of enemy has a score`, kinds.every(k => POINTS[k] > 0) && built.every(k => TARGETS[k] > 0), [...kinds, ...built].join(' '));
    check(`${m.name}: no more ground targets than the fight can hold (12), and they have an island to stand on`, built.length <= 12 && (!built.length || !!m.goal?.island), String(built.length));
    check(`${m.name}: a line of advice about the aircraft to bring, and what the mission leans on`, m.suits?.text?.length > 20 && m.suits.text.length <= 100 && ['armour', 'turn', 'speed', 'missiles'].includes(m.suits.by) && !/must|only|locked|cannot/i.test(m.suits.text), m.suits?.text);
    const afloat = m.phases.reduce((n, p) => n + (p.groups ?? []).reduce((k, g) => k + (g.ships?.length ?? 0), 0), 0);
    check(`${m.name}: no more ships than the fight can hold (6), and a mission with ships has somewhere for them to go`, afloat <= 6 && (!afloat || (m.goal && m.leaks > 0 && m.through?.row)), String(afloat));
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
  { const w = score(m, { ...base, losses: 9, damage: 900 }), sum = x => x.rows.reduce((n, r) => n + r[2], 0), l = score(m, { ...base, won: false, losses: 9, damage: 900 }); check('score: a win is worth something whatever it cost, and the table adds up to it', w.total === SCORE.least && sum(w) === w.total && l.total === 0 && !l.rows.some(r => r[0] === 'Won all the same'), JSON.stringify([w.total, sum(w), l.total])); }
  check('score: damage costs points', score(m, { ...base, damage: 68 }).total === s0.total - 68 * SCORE.damage);
  check('score: being shot down costs more', score(m, { ...base, losses: 1 }).total === s0.total - SCORE.loss);
  const lost = score(m, { ...base, won: false, time: 100 });
  check('score: a lost mission gets no finishing or time bonus', lost.total === 5500, String(lost.total));
  check('score: never below zero', score(m, { ...base, won: false, killPoints: 0, losses: 3, damage: 300 }).total === 0);
  check('score: the table adds up to the total', s0.rows.reduce((n, r) => n + r[2], 0) === s0.total && s0.rows.every(r => r.length === 3));
  check('rank: S, A, B and C by the mission\'s own scores', rank(m, m.ranks.S, true) === 'S' && rank(m, m.ranks.S - 1, true) === 'A' && rank(m, m.ranks.A - 1, true) === 'B' && rank(m, m.ranks.B - 1, true) === 'C' && rank(m, 0, true) === 'C');
  check('rank: Easy and Hard have numbers of their own, and a mission without them uses Normal\'s by the level\'s share', MISSIONS.every(x => ['normal', 'easy', 'hard'].every(l => { const q = ranksAt(x, l); return q.S > q.A && q.A > q.B && q.B > 0; }) && x.ranks.easy.S < x.ranks.S && x.ranks.hard.S >= x.ranks.S * 0.99) && ranksAt({ ranks: { S: 1000, A: 800, B: 400 } }, 'hard').S === 1250 && rank(m, m.ranks.easy.S, true, false, 'easy') === 'S' && rank(m, m.ranks.easy.S, true) !== 'S');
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
  check('Mission 3: a real swarm, but never more than the fight can hold', log.peak >= 5 && log.peak <= 10, String(log.peak));
  check('Mission 3: Sundial counts it down', ['mDrones', 'm3Start', 'm3More', 'mHalf', 'a3Twelve', 'm3Ace'].every(k => log.says.includes(k)), log.says.join(' '));
  const slow = fly(m, { every: 40, cap: 16 });
  check('Mission 3: too slow and the clock beats you', slow.log.result?.won === false && slow.log.result.why === 'time', JSON.stringify(slow.log.result));
  check('Mission 3: seven minutes at every level, as Sundial says', limits(m, 'easy').time === 420 && limits(m, 'hard').time === 420 && /seven minutes/.test(LINES.m3Start.text) && /seven minutes/.test(LINES.m3Brief2.text));
  const full = fly(m, { every: 9, cap: 2 });
  check('Mission 3: a sky that will only hold two still gets there', full.log.result?.won && full.run.kills === 24 && full.log.peak <= 2, JSON.stringify(full.log.result));
  const full1 = fly(byId('last-light'), { every: 9, cap: 1 });
  check('Mission 1: and so does Mission 1 with room for one at a time', full1.log.result?.won && full1.run.kills === 9, JSON.stringify(full1.log.result));
}

// ---- Mission 4: the convoys
{
  const m = byId('salt-road');
  const { run, log } = fly(m, { every: 9 });
  check('Mission 4: a steady pilot sinks all four cargo ships and wins', log.result?.won && run.sunk === 4 && run.leaks === 0 && log.sent.cargo === 4 && log.sent.escort === 2, `${JSON.stringify(log.result)} ${JSON.stringify(log.sent)}`);
  check('Mission 4: two convoys, in order', log.goals.join('|') === m.phases.map(p => p.goal).join('|'), log.goals.join('|'));
  check('Mission 4: ships are counted apart from jets, each kind at its own worth', run.kills === 5 && run.shipPoints === 4 * POINTS.cargo && run.killPoints === 4 * POINTS.fighter + POINTS.ace && SHIP.cargo && SHIP.escort && !SHIP.heavy, `${run.kills} jets, ${run.shipPoints} ship points`);
  const s = score(m, log.result);
  check('Mission 4: the debrief has a row for ships sunk, and the table adds up', s.rows[1][0] === 'Ships sunk' && s.rows[1][1] === '4' && s.rows[1][2] === 4 * POINTS.cargo && s.rows.reduce((a, r) => a + r[2], 0) === s.total, JSON.stringify(s.rows));
  check('Mission 4: other missions have no such row', !score(byId('last-light'), fly(byId('last-light')).log.result).rows.some(r => r[0] === 'Ships sunk') && hasShips(m) && !hasShips(byId('harrow-watch')));
  const all = fly(m, { every: 9, escorts: true });
  check('Mission 4: the warships are worth sinking but need not be', all.run.sunk >= 5 && score(m, all.log.result).total > s.total - 400 && all.run.shipPoints >= run.shipPoints + POINTS.escort, `${all.run.sunk} sunk, ${score(m, all.log.result).total} against ${s.total}`);
  check('Mission 4: Sundial names the ships, the rockets and the second convoy', ['mShips', 'm4Rockets', 'm4Second'].every(k => log.says.includes(k)), log.says.join(' '));
  const idle = fly(m, { every: 0 });
  check('Mission 4: two cargo ships through and it is lost', idle.log.result?.won === false && idle.log.result.why === 'leak' && idle.run.leaks === 2, JSON.stringify(idle.log.result));
  check('Mission 4: a ship through is called a ship, with the count', idle.log.notices.includes('A cargo ship got through: 1 of 2') && idle.log.says.includes('m4Last') && leakWords(m).row === 'Ships through' && leakWords(byId('harrow-watch')).row === 'Bombers through', idle.log.notices.join(' | '));
  check('Mission 4: Easy allows one more through, Hard none at all', fly(m, { every: 0, level: 'easy' }).run.leaks === 3 && fly(m, { every: 0, level: 'hard' }).run.leaks === 1 && fly(m, { every: 0, level: 'easy' }).log.says.includes('m4Leak'));
  const lostRow = score(m, idle.log.result).rows.find(r => r[0] === 'Ships through');
  check('Mission 4: and each one through costs points', lostRow?.[2] === -2 * SCORE.leak, JSON.stringify(lostRow));
  // a convoy is dealt with when its cargo ships are sunk or through, whatever the warship and the fighters are doing
  const r = new MissionRun(m, { spawn: g => g.n, ships: g => g.ships.length });
  const f = { alive: 0, damage: 0, losses: 0, dead: false, cargo: 0 };
  r.update(2.5, f); f.alive = 2; f.cargo = 2; r.update(1, f);
  check('Mission 4: the first convoy is two cargo ships to sink', r.phase === 0 && r.shown.total === 2 && r.shown.done === 0, JSON.stringify(r.shown));
  r.kill('ship', 'escort'); r.update(0.1, f);
  check('Mission 4: a warship sunk scores but is not the objective', r.shown.done === 0 && r.sunk === 1 && r.shipPoints === POINTS.escort && r.kills === 0);
  r.kill('ship', 'cargo'); f.cargo = 1; r.update(0.1, f);
  r.leak(); f.cargo = 0; r.update(0.1, f);
  check('Mission 4: one sunk and one through ends the convoy', r.st === null && r.leaks === 1 && r.sunk === 2 && !r.over, `${r.leaks} ${r.sunk}`);
}

// ---- Mission 5: the hold
{
  const m = byId('midnight-hold');
  const { run, log, t } = fly(m, { every: 9, cap: 16 });
  check('Mission 5: three minutes held is a win, whatever is still in the sky', log.result?.won && Math.abs(t - 182) < 1.5 && run.kills >= 10, `${JSON.stringify(log.result)} at ${Math.round(t)} s`);
  check('Mission 5: it opens with the relief three minutes out and ends with it on station', log.says[0] === 'mHold' && m.calls.win === 'mRelief' && /three minutes/.test(LINES.mHold.text) && m.phases[0].objective.seconds === 180, log.says.join(' '));
  check('Mission 5: fighters, drones and one ace, who comes for the last minute', log.sent.fighter >= 4 && log.sent.drone >= 5 && log.sent.ace === 1 && Math.abs(log.first.ace - 122) < 1.5, `${JSON.stringify(log.sent)} ace at ${log.first.ace}`);
  const quick = fly(m, { every: 2, cap: 16 });
  check('Mission 5: a quick pilot does not bring the ace in early or end it sooner', Math.abs(quick.log.first.ace - 122) < 1.5 && Math.abs(quick.t - 182) < 1.5 && quick.run.kills > run.kills, `ace at ${quick.log.first.ace}, over at ${Math.round(quick.t)}`);
  check('Mission 5: they come from all round the base', log.sides.size >= 5, [...log.sides].join(' '));
  check('Mission 5: the sky stays busy but within what the fight holds', log.peak >= 4 && log.peak <= 9, String(log.peak));
  const none = fly(m, { every: 0, cap: 16 });
  check('Mission 5: a pilot who only stays alive still wins, for less', none.log.result?.won && score(m, none.log.result).total < score(m, log.result).total && rank(m, score(m, none.log.result).total, true) === 'C', JSON.stringify(none.log.result));
  const down = fly(m, { every: 9, cap: 16, hitEvery: 3 });
  check('Mission 5: shot down four times and the base is lost', down.log.result?.won === false && down.log.result.why === 'down', JSON.stringify(down.log.result));
  const seen = [];
  const r = new MissionRun(m, { spawn: g => g.n, objective: o => seen.push(o.left) });
  const f = { alive: 2, damage: 0, losses: 0, dead: false };
  r.update(2.5, f); r.update(1, f); r.update(1, f);
  check('Mission 5: the readout counts the three minutes down', seen[0] >= 177 && seen[0] <= 180 && seen.at(-1) < seen[0] && seen.every(x => x != null), seen.join(' '));
  f.dead = true; const before = r.st.time; r.update(5, f);
  check('Mission 5: the clock does not run while the player is down', r.st.time === before);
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

  check('lines: each has a speaker and its words, and none is stage directions', Object.values(LINES).every(l => ['awacs', 'enemy', 'drover', 'wing', 'flint', 'tinder', 'evensong', 'courier', 'commodore', 'magpie', 'wren', 'oldseven', 'tollgate', 'tamarisk', 'quartermaster'].includes(l.who) && l.text.length >= 12 && l.text.length <= 130 && !/[\[\(\*]/.test(l.text)), Object.entries(LINES).filter(([, l]) => l.text.length > 130).map(([k]) => k).join(' '));
  check('lines: the ones recorded this round keep their exact words', LINES.mScouts.text === 'Two scouts ahead of the main flight. Take them first.' && LINES.mRearm.text === 'You are re-armed. Stand by for the next group.' && LINES.mRelief.text === 'Relief flight is on station. Well held, Ember.' && LINES.mSweep.text === 'Twelve kills before the light goes. The clock is running.' && LINES.mHold.text === 'Relief flight is three minutes out. Hold the sky until then.' && LINES.mRaiders.text === 'Four raiders inbound, in pairs. Do not let them through.' && LINES.mLeader.text === 'Their leader is coming in with an escort. He is tougher than the rest.');
  check('lines: the older recorded ones the missions lean on are all there', RECORDED.every(k => VOICE[k]), RECORDED.filter(k => !VOICE[k]).join(' '));
  if (process.argv.includes('lines')) for (const [key, who, text] of wanted(Object.keys(VOICE))) console.log(`     ${key} (${who === 'awacs' ? 'Sundial' : 'enemy pilot'}): "${text}"`);
}

// ---- Mission 6: the strike
{
  const m = byId('cold-morning');
  const { run, log } = fly(m, { every: 9 });
  const sites = m.phases[0].groups.find(g => g.sites).sites, worth = sites.reduce((n, t) => n + TARGETS[t.kind], 0);
  check('Mission 6: a steady pilot destroys all eight targets and wins', log.result?.won && run.wrecked === 8 && run.sites === 8 && log.sent.radar === 1 && log.sent.gun === 3 && log.sent.missile === 2 && log.sent.fuel === 2, JSON.stringify(log.result));
  check('Mission 6: the radar first, then the rest', log.goals.join('|') === 'Knock out the radar|Destroy the targets', log.goals.join('|'));
  check('Mission 6: the readout counts the radar, then every target', log.shown.includes('Knock out the radar 0/1') && log.shown.includes('Destroy the targets 1/8') && log.shown.includes('Destroy the targets 7/8'), log.shown.join(', '));
  check('Mission 6: targets are scored apart from jets, each kind at its own worth', run.sitePoints === worth && run.killPoints === 4 * POINTS.fighter + POINTS.jammer && run.kills === 5, `${run.sitePoints} ${run.killPoints}`);
  const s = score(m, log.result);
  check('Mission 6: the debrief has a row for targets destroyed, and the table adds up', s.rows[1][0] === 'Targets destroyed' && s.rows[1][1] === '8' && s.rows[1][2] === worth && s.rows.reduce((n, r) => n + r[2], 0) === s.total, JSON.stringify(s.rows));
  check('Mission 6: other missions have no such row', !score(byId('salt-road'), fly(byId('salt-road')).log.result).rows.some(r => r[0] === 'Targets destroyed') && !hasSites(byId('salt-road')));
  check('Mission 6: Sundial names the sites, the ground fire, the radar, the targets and the fuel', ['mSites', 'mGround', 'm6Radar', 'mTargets', 'm6Fuel'].every(k => log.says.includes(k)) && m.calls.win === 'm6Win', log.says.join(' '));
  check('Mission 6: the recorded lines it uses keep their exact words', ['mSites', 'mGround', 'mTargets'].every(k => VOICE[k]?.lines?.length === 1 && VOICE[k].lines[0][0] === LINES[k].text), ['mSites', 'mGround', 'mTargets'].filter(k => VOICE[k]?.lines?.[0]?.[0] !== LINES[k].text).join(' '));
  // a pilot who leaves the radar till last still sees every target counted
  const late = fly(m, { every: 9, radarLast: true });
  check('Mission 6: the radar left till last still ends it, with every target counted', late.log.result?.won && late.run.wrecked === 8 && late.log.shown.at(-1) === 'Destroy the targets 8/8' && late.log.shown.filter(x => x.startsWith('Knock out the radar')).every(x => x.endsWith('0/1') || x.endsWith('1/1')), late.log.shown.join(', '));
  const boom = fly(m, { every: 9, chain: true });
  check('Mission 6: a fuel tank that takes its neighbour counts both', boom.log.result?.won && boom.run.wrecked === 8 && boom.t < fly(m, { every: 9 }).t, `${boom.run.wrecked} in ${Math.round(boom.t)} s`);
  const none = fly(m, { every: 0, limit: 300 });
  check('Mission 6: nothing destroyed, nothing won: it waits for the pilot', !none.run.over && none.run.phase === 0 && none.log.shown.at(-1) === 'Knock out the radar 0/1');
  const down = fly(m, { every: 60, hitEvery: 3 });
  check('Mission 6: five lives, one more than the air fights, and shot down a sixth time it is lost', m.lives === 5 && down.log.result?.won === false && down.log.result.why === 'down', JSON.stringify(down.log.result));
  // step by step: the frame that builds the targets is never the one that finishes
  const r = new MissionRun(m, { sites: g => g.sites.map(t => t.kind) }), f = { alive: 0, damage: 0, losses: 0, dead: false, targets: 0, kinds: {} };
  for (let t = 0; t < 5 && r.sites === 0; t += 0.1) r.update(0.1, f);       // (the count of those standing is always a frame behind the building)
  check('Mission 6: the targets are built as it starts, and an empty count that frame does not end it', r.phase === 0 && r.sites === 8 && r.st !== null && !r.over && r.shown.total === 1, JSON.stringify(r.shown));
  f.targets = 8; f.kinds = { radar: 1, gun: 3, missile: 2, fuel: 2 };
  r.update(0.1, f); r.kill('site', 'gun'); f.targets = 7; f.kinds.gun = 2; r.update(0.1, f);
  check('Mission 6: a gun site destroyed first is not the radar', r.phase === 0 && r.shown.done === 0 && r.wrecked === 1);
  r.kill('site', 'radar'); f.targets = 6; f.kinds.radar = 0; r.update(0.1, f);
  check('Mission 6: with the radar down the count is every target so far: 2/8', r.phase === 1 && r.shown.text === 'Destroy the targets' && r.shown.done === 2 && r.shown.total === 8, JSON.stringify(r.shown));

  // the real island: every target finds level ground near where the mission asks for it
  const isl = buildIslands(), G = (x, z) => heightAt(isl, x, z), isle = isl.find(i => i.name === m.goal.island);
  const put = [];
  let sx = 0, sz = 0;
  for (const t of sites) {
    const x = isle.x + t.x, z = isle.z + t.z;
    if (!t.beside) { const p = levelSpot(G, x, z); sx = p ? p.x - x : NaN; sz = p ? p.z - z : NaN; }
    put.push({ kind: t.kind, x: x + sx, z: z + sz, moved: Math.hypot(sx, sz), h: G(x + sx, z + sz) });
  }
  check('Mission 6: on the real Stonewake every target stands on dry, level ground near its place', !!isle && put.every(p => p.h > 20 && p.moved < 200), put.map(p => `${p.kind} ${Math.round(p.h)} m, moved ${Math.round(p.moved)}`).join('; '));
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), fuel = put.filter(p => p.kind === 'fuel');
  const close = put.filter(p => p.kind !== 'fuel' && fuel.every(q => far(p, q) < 130));
  check('Mission 6: the two fuel tanks stand within a blast of each other and of one gun site, and of nothing else', fuel.length === 2 && far(fuel[0], fuel[1]) < 130 && close.length === 1 && close[0].kind === 'gun' && put.filter(p => p.kind !== 'fuel' && !close.includes(p)).every(p => fuel.every(q => far(p, q) > 200)), `${Math.round(far(fuel[0], fuel[1]))} m apart`);
  check('Mission 6: the radar is on the summit, the highest of them', put.find(p => p.kind === 'radar').h >= Math.max(...put.map(p => p.h)) - 1 && put.find(p => p.kind === 'radar').h > 380);
  check('levelSpot: no level land out at sea', levelSpot(G, isle.x + 6000, isle.z + 6000) === null);
}

// ---- Mission 7: the last one
{
  const m = byId('long-shadows');
  const { run, log, t } = fly(m, { every: 9 });
  check('Mission 7: a steady pilot beats all six aces and the two fighters and wins', log.result?.won && run.kills === 8 && log.sent.ace === 6 && log.sent.fighter === 2 && log.spawned === 8 && run.killPoints === 6 * POINTS.ace + 2 * POINTS.fighter, JSON.stringify(log.result));
  check('Mission 7: three aces, then their leader', log.goals.join('|') === 'Beat the three aces|Beat their leader', log.goals.join('|'));
  check('Mission 7: the aces come one after another for a pilot who keeps up', fly(m, { every: 9, limit: 44 }).log.peak === 1 && log.peak >= 2 && log.peak <= 5, String(log.peak));          // (their leader comes alone first, for a salute)
  const slow = fly(m, { every: 60, limit: 98 });
  check('Mission 7: a slow pilot has the next ace arrive before the last is down', slow.log.peak === 2 || slow.log.peak === 3, String(slow.log.peak));
  check('Mission 7: the leader is tougher than the rest and brings two ace wingmen, with two fighters to follow', m.phases[1].groups[0].tough > 1 && m.phases[1].groups[0].n === 1 && m.phases[1].groups.filter(g => g.kind === 'ace').reduce((n, g) => n + g.n, 0) === 3 && m.phases[1].groups.filter(g => g.kind === 'fighter' && g.at > 0).reduce((n, g) => n + g.n, 0) === 2);
  check('Mission 7: Sundial calls the aces and the leader, the leader speaks, and the win has its own line', ['mAces', 'm7Half', 'a7Cold', 'a7Two'].every(k => log.says.includes(k)) && m.calls.win === 'm7Win' && LINES.e7Leader.who === 'enemy', log.says.join(' '));
  check('Mission 7: re-armed and patched up before the leader', log.resupplies === 2 && m.phases[0].rest >= 6);
  check('Mission 7: no clock and nothing to guard: only being shot down loses it', !m.time && !m.leaks && !m.goal && fly(m, { every: 60, hitEvery: 3 }).log.result?.why === 'down');
  check('Mission 7: takes a steady pilot about a minute and a half to three', t > 60 && t < 200, `${Math.round(t)} s`);
}

// ---- the campaign as a whole, and the aircraft
{
  let saved = {};
  const none = campaign(MISSIONS, saved);
  check('campaign: nothing flown is nothing done', !none.done && none.cleared === 0 && none.missions === MISSIONS.length && none.rank === null && none.rows.length === MISSIONS.length);
  const L = MISSIONS.length - 1;       // (all but the last)
  MISSIONS.slice(0, L).forEach((m, i) => { saved = mergeBest(saved, m.id, { won: true, rank: 'A', score: 8000 + i, time: 200 + i }); });
  const six = campaign(MISSIONS, saved);
  check('campaign: all but one is not done', !six.done && six.cleared === L && six.rank === null && six.rows[L].unlocked && !six.rows[L].cleared);
  saved = mergeBest(saved, MISSIONS[L].id, { won: true, rank: 'B', score: 9000, time: 301.2 });
  const all = campaign(MISSIONS, saved);
  check('campaign: the last one finishes it', all.done && all.cleared === L + 1);
  check('campaign: totals are the best scores and the quickest times added up', all.score === 8000 * L + L * (L - 1) / 2 + 9000 && all.time === 200 * L + L * (L - 1) / 2 + 301, `${all.score} ${all.time}`);
  check('campaign: ranks are counted, and the overall rank is the lowest', all.ranks.A === L && all.ranks.B === 1 && all.ranks.S === 0 && all.rank === 'B', JSON.stringify(all.ranks));
  let best = {};
  for (const m of MISSIONS) best = mergeBest(best, m.id, { won: true, rank: 'S', score: 12000, time: 180 });
  check('campaign: an S on every mission is the only overall S', campaign(MISSIONS, best).rank === 'S' && campaign(MISSIONS, mergeBest(best, 'last-light', { won: true, rank: 'C', score: 1, time: 999 })).rank === 'S');
  check('campaign: Sundial has closing words', CLOSING.length >= 2 && CLOSING.every(k => LINES[k]?.who === 'awacs' && LINES[k].text.length > 30));

  const strike = byId('cold-morning'), last = byId('long-shadows');
  const first = { id: 'a', name: 'First', kind: 'All-rounder', armour: 1, missiles: 60, fly: { top: 1, thrust: 1, turn: 1, roll: 1 } };
  check('aircraft: the first jet is neither good nor bad anywhere', MISSIONS.every(m => fit(m, first) === null));
  check('aircraft: a tough one suits the strike and a light one does not', fit(strike, { ...first, armour: 1.3 }) === 'good' && fit(strike, { ...first, armour: 0.8 }) === 'poor');
  check('aircraft: a nimble one suits the last mission; a fast one the bombers; a well-stocked one the swarm', fit(last, { ...first, fly: { ...first.fly, turn: 1.2 } }) === 'good' && fit(byId('harrow-watch'), { ...first, fly: { ...first.fly, top: 1.15 } }) === 'good' && fit(byId('wasp-season'), { ...first, missiles: 80 }) === 'good' && fit(byId('wasp-season'), { ...first, missiles: 40 }) === 'poor');
  check('aircraft: nothing known about it, nothing said', fit(strike, null) === null && fit(strike, { name: 'X' }) === null && fit({ suits: null }, first) === null);
}

// ---- the saved record
{
  let saved = readSaved('');
  check('saved: nothing saved reads as an empty record', Object.keys(saved).length === 0 && Object.keys(readSaved('not json')).length === 0 && Object.keys(readSaved('[1]')).length === 0);
  let list = listFor(MISSIONS, saved);
  check('saved: only the first mission is open at the start', list[0].unlocked && list.slice(1).every(x => !x.unlocked) && list[0].rank === null && list[0].time === null);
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
  check('saved: and the quickest win, which need not be the best score', back['last-light'].fast === 250 && list[0].time === 250 && list[1].time === null, JSON.stringify(back['last-light']));
  const quicker = mergeBest(back, 'last-light', { won: true, rank: 'B', score: 7100, time: 181.4 });
  check('saved: a quicker win with a lower score keeps the score and takes the time', quicker['last-light'].fast === 181 && quicker['last-light'].score === 9500 && quicker.fresh.fast && !quicker.fresh.score && listFor(MISSIONS, quicker)[0].time === 181);
  check('saved: a record from before times were kept shows the time of its best score', listFor(MISSIONS, { 'last-light': { cleared: true, rank: 'A', score: 8000, time: 222 } })[0].time === 222 && listFor(MISSIONS, { 'last-light': { cleared: true, rank: 'A', score: 8000 } })[0].time === null);
}

// ---- a campaign for each aircraft: its own best rank and quickest time beside the overall best
{
  const A = { id: 'a1', name: 'First' }, B = { id: 'b2', name: 'Second' }, m1 = MISSIONS[0].id;
  let saved = mergeBest({}, m1, { won: true, rank: 'B', score: 7000, time: 300, craft: A });
  saved = mergeBest(saved, m1, { won: true, rank: 'S', score: 9500, time: 250, craft: B });
  saved = mergeBest(saved, m1, { won: true, rank: 'C', score: 5000, time: 200, craft: A });
  const rec = saved[m1];
  check('aircraft: each keeps its own best rank, best score and quickest win', rec.by.a1.rank === 'B' && rec.by.a1.score === 7000 && rec.by.a1.fast === 200 && rec.by.b2.rank === 'S' && rec.by.b2.fast === 250 && rec.by.a1.name === 'First', JSON.stringify(rec.by));
  check('aircraft: the overall record is still the best of all of them', rec.rank === 'S' && rec.score === 9500 && rec.fast === 200 && rec.cleared === true);
  check('aircraft: a lost flight, or one with no aircraft known, goes on no aircraft\'s record', !mergeBest({}, m1, { won: false, rank: null, score: 1, time: 9, craft: A })[m1].by && !mergeBest({}, m1, { won: true, rank: 'A', score: 8000, time: 99 })[m1].by);
  const forA = listFor(MISSIONS, saved, 'a1')[0], forB = listFor(MISSIONS, saved, 'b2')[0], forC = listFor(MISSIONS, saved, 'c3')[0], plain = listFor(MISSIONS, saved)[0];
  check('aircraft: the list gives the flown aircraft\'s own best beside the overall best', forA.mine.rank === 'B' && forA.mine.time === 200 && forA.rank === 'S' && forB.mine.rank === 'S' && forB.mine.time === 250 && forB.time === 200, JSON.stringify([forA.mine, forB.mine]));
  check('aircraft: one that has not flown a mission has nothing there, and the overall best still shows', forC.mine === null && forC.rank === 'S' && forC.cleared && plain.mine === null && plain.rank === 'S');
  const old = { [m1]: { cleared: true, rank: 'A', score: 8000, time: 222 } };
  check('aircraft: a mission cleared before aircraft were noted counts for every aircraft', listFor(MISSIONS, old, 'c3')[0].mine?.rank === 'A' && listFor(MISSIONS, old, 'c3')[0].mine.time === 222);
  check('aircraft: the record with its aircraft survives being written out and read back', readSaved(JSON.stringify(saved))[m1].by.b2.rank === 'S');
  // whole campaigns: A flies all nine, B only the first; the two missions cleared long ago count for both
  let all = { [MISSIONS[1].id]: { cleared: true, rank: 'B', score: 6000, time: 200 }, [MISSIONS[2].id]: { cleared: true, rank: 'B', score: 6000, time: 200 } };
  for (const m of MISSIONS) if (!all[m.id]) all = mergeBest(all, m.id, { won: true, rank: 'A', score: 8000, time: 180, craft: A });
  all = mergeBest(all, m1, { won: true, rank: 'A', score: 8100, time: 170, craft: B });
  const c = campaign(MISSIONS, all);
  check('aircraft: the campaign says which aircraft have finished every mission, the furthest along first', c.done && c.aircraft.length === 2 && c.aircraft[0].id === 'a1' && c.aircraft[0].all && c.aircraft[0].cleared === MISSIONS.length && c.aircraft[1].id === 'b2' && !c.aircraft[1].all && c.aircraft[1].cleared === 3 && c.aircraft[1].name === 'Second', JSON.stringify(c.aircraft));
  check('aircraft: with no aircraft noted anywhere there is nothing to say', campaign(MISSIONS, old).aircraft.length === 0);
}

// ---- the page: every element src/missions.js asks for by id is there, inside the missions zone or on the title
{
  const { readFileSync } = await import('node:fs');
  const code = readFileSync(new URL('../src/missions.js', import.meta.url), 'utf8'), page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const asked = [...new Set([...code.matchAll(/\$\('([\w-]+)'\)/g)].map(x => x[1]))], missing = asked.filter(id => !page.includes(`id="${id}"`));
  check('page: every element the missions code asks for exists', asked.length > 40 && missing.length === 0, missing.join(' '));
  const zone = page.slice(page.indexOf('zone: missions'), page.indexOf('end of zone: missions'));
  check('page: the closing screen, the aircraft line and the report button are in the missions zone', ['mission-end', 'end-table', 'end-menu', 'end-list', 'br-jet', 'br-suits', 'br-change', 'list-sub', 'list-end'].every(id => zone.includes(`id="${id}"`)));
  check('page: every button of the campaign screens is tall enough for a thumb by its class', [...zone.matchAll(/<button class="([^"]*)" id="([\w-]+)"/g)].every(x => /\bwide\b/.test(x[1])), [...zone.matchAll(/<button class="([^"]*)" id="([\w-]+)"/g)].filter(x => !/\bwide\b/.test(x[1])).map(x => x[2]).join(' '));
}

// ---- friends: what they shoot down comes off the jets left and is never the player's
{
  const m = { id: 't-friends', name: 'T', lives: 2, par: 100, ranks: { S: 9000, A: 6000, B: 3000 }, lead: 0, phases: [
    { goal: 'First', objective: { type: 'destroyAll' }, groups: [{ n: 2, kind: 'fighter' }], rest: 0 },
    { goal: 'Second', objective: { type: 'destroyAll' }, groups: [{ n: 4, kind: 'ace' }], friends: { n: 2, at: 1, most: 2, toast: 'With you', say: 'wJoin', gone: { toast: 'Going home' } } },
  ] };
  const facts = { alive: 0, damage: 0, losses: 0, dead: false, bombers: 0, cargo: 0, targets: 0, kinds: {} };
  const fly = (who, none = false) => {
    const log = { sent: [], home: 0, notes: [], shown: [], result: null };
    const run = new MissionRun(m, { spawn: g => { facts.alive += g.n; return g.n; }, friends: f => { log.sent.push([f.n, run.phase, Math.round(run.st.time)]); return none ? 0 : f.n; }, friendsHome: () => log.home++, notice: n => log.notes.push(n.toast), objective: o => log.shown.push(`${o.text} ${o.done}/${o.total}`), end: r => { log.result = r; } });
    facts.alive = 0;
    let n = 0;
    for (let t = 0; t < 200 && !run.over; t += 0.5) {
      run.update(0.5, facts);
      if (run.over) break;
      // one jet goes down every two seconds: `who` says whose kill each is ('me' or 'friend'), or nothing more happens
      if (facts.alive > 0 && t % 2 === 0) { const by = who(run, n); if (by) { n++; facts.alive--; run.kill(by === 'me' ? 'missile' : 'friend', run.phase ? 'ace' : 'fighter'); } }
    }
    return { run, log, r: run.result ?? run.abandon() };
  };
  const mine = fly(() => 'me'), shared = fly((run, n) => (run.phase && n < 4 ? 'friend' : 'me')), left = fly(run => (run.phase ? (run.st.mates < 2 ? 'friend' : null) : 'me')), alone = fly(() => 'me', true);
  const sm = score(m, mine.r), ss = score(m, shared.r);
  check('friends: they are sent once, in their own phase, at their time, and said to have come', mine.log.sent.length === 1 && mine.log.sent[0].join() === '2,1,1' && mine.log.notes.includes('With you') && mine.r.won && mine.r.friendKills === 0, JSON.stringify(mine.log));
  check('friends: a fight with none to send says nothing of them, and the mission is flown without', alone.r.won && alone.log.sent.length === 1 && !alone.log.notes.includes('With you'));
  check('friends: a friend\'s kill is one jet fewer for the phase', shared.r.won && shared.r.friendKills === 2 && shared.r.kills === 4 && shared.log.shown.includes('Second 2/4') && shared.log.shown.includes('Second 4/4'), JSON.stringify(shared.log.shown));
  check('friends: and never the player\'s: no kill, no points, nothing toward the rank', shared.r.killPoints === 2 * 500 + 2 * 1500 && mine.r.killPoints === 2 * 500 + 4 * 1500 && sm.total - ss.total >= 3000 && rank(m, ss.total, true) !== rank(m, sm.total, true), `${sm.total} (${rank(m, sm.total, true)}) against ${ss.total} (${rank(m, ss.total, true)})`);
  check('friends: the debrief says what they shot down, worth nothing', ss.rows.some(x => x[0] === 'Shot down by friends' && x[1] === '2' && x[2] === 0) && ss.rows[0][1] === '4' && !sm.rows.some(x => x[0] === 'Shot down by friends'));
  check('friends: after their share they are sent home, once, with a word', shared.log.home === 1 && shared.log.notes.includes('Going home'), JSON.stringify(shared.log));
  check('friends: a pilot who leaves the rest to them does not win: they go home and the jets left are still there', left.r.won === false && left.r.why === 'quit' && left.r.friendKills === 2 && left.log.home === 1 && left.r.kills === 2, JSON.stringify(left.r));
  const real = MISSIONS.filter(x => x.phases.some(p => p.friends));
  check('friends: the missions that have them: the hold\'s relief flight in its last minute, and wingmen only after the three aces', real.map(x => x.id).join() === 'salt-road,midnight-hold,long-shadows,nightwharf' && real[1].phases[0].friends.at >= 150 && real[1].phases[0].friends.distance > 1500 && !real[2].phases[0].friends && real[2].phases[1].friends.most === 2 && real[2].phases[1].friends.distance < 1500, real.map(x => x.id).join());
  {
    // (round 7) the hardest level each mission has been won at is kept, and the campaign's own level is the easiest of those
    const win = lv => ({ won: true, rank: 'B', score: 5000, time: 100, level: lv });
    let rec = {};
    for (const m of MISSIONS) rec = mergeBest(rec, m.id, win('normal'));
    const onNormal = campaign(MISSIONS, rec).level, old = campaign(MISSIONS, Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))).level;
    rec = mergeBest(rec, MISSIONS[0].id, win('hard')); rec = mergeBest(rec, MISSIONS[0].id, win('easy'));
    const mixed = campaign(MISSIONS, rec).level, kept1 = rec[MISSIONS[0].id].level;
    for (const m of MISSIONS) rec = mergeBest(rec, m.id, win('hard'));
    let easy = {}; for (const m of MISSIONS) easy = mergeBest(easy, m.id, win('easy'));
    check('campaign: won on Normal it says so (so Hard can be offered), a record kept before levels were noted counts as Normal, and Hard or Easy throughout say that', onNormal === 'normal' && old === 'normal' && kept1 === 'hard' && mixed === 'normal' && campaign(MISSIONS, rec).level === 'hard' && campaign(MISSIONS, easy).level === 'easy' && campaign(MISSIONS, {}).level === null, JSON.stringify({ onNormal, old, kept1, mixed }));
  }
  // (round 7) friends sent at ships go home after one sinking, in a phase with two cargo ships to sink and more to come after it
  const sr = real[0].phases[0], cargoOf = ph => ph.groups.flatMap(g => g.ships ?? []).filter(k => k === 'cargo').length;
  check('friends: the pair sent at Salt Road\'s first convoy may sink one ship, fewer than its cargo ships, and no pair goes with the second', sr.friends.after === 'ships' && sr.friends.most === 1 && sr.friends.most < cargoOf(sr) && !real[0].phases[1].friends && cargoOf(real[0].phases[1]) >= 2, JSON.stringify(sr.friends));
  {
    // what was destroyed is what is counted, never how: a friend's sinking is a ship sunk, worth nothing
    const io = { spawn() { return 0; }, convoy() { return 2; }, friendsHome() { io.home = (io.home ?? 0) + 1; }, notice() {}, objective() {} };
    const run = new MissionRun(MISSIONS.find(x => x.id === 'salt-road'), io, LEVELS.normal);
    for (let i = 0; i < 300 && !run.st; i++) run.update(0.1, { alive: 2, damage: 0, losses: 0, dead: false, bombers: 0 });       // (to the first convoy)
    run.kill('friend', 'cargo'); run.kill('missile', 'cargo'); run.kill('site', 'gun', 'friend'); run.kill('site', 'gun');
    check('friends: a ship a friend sinks is a ship sunk and a site a friend wrecks a site wrecked, with points only for the player\'s own; the pair goes home after its one', run.sunk === 2 && run.friendSunk === 1 && run.shipPoints === 700 && run.wrecked === 2 && run.friendWrecks === 1 && run.sitePoints === 600 && run.friendKills === 0 && run.kills === 0 && io.home === 1, JSON.stringify({ sunk: run.sunk, fs: run.friendSunk, sp: run.shipPoints, w: run.wrecked, fw: run.friendWrecks, tp: run.sitePoints, home: io.home }));
  }
  check('friends: wingmen are never given enough of a share to clear a phase by themselves', MISSIONS.every(x => x.phases.every(p => !p.friends || p.objective.type === 'survive' || p.objective.type === 'sink' || p.objective.type === 'targets' || p.objective.type === 'reach' || (p.objective.type === 'parts' && p.friends.most + 2 <= p.objective.count) || (p.friends.most > 0 && p.friends.most + 2 < (p.groups ?? []).reduce((n, g) => n + (g.n ?? 0), 0)))));
}

// ---- every mission says what kind it is, and the hangar's medals read the same
{
  const want = { 'last-light': 'dogfight', 'harrow-watch': 'defence', 'wasp-season': 'dogfight', 'salt-road': 'strike', 'midnight-hold': 'hold-out', 'cold-morning': 'strike', 'long-shadows': 'dogfight', 'slow-freight': 'escort', 'low-tide': 'low run', nightwharf: 'hunt' };
  check('kind: every mission says its kind in its data, one of KINDS, with a word for the briefing', MISSIONS.every(m => m.kind === want[m.id] && KINDS[m.kind]), MISSIONS.map(m => `${m.id}:${m.kind}`).join(' '));
  check('kind: the hangar\'s medals read that kind (the strike on ground targets is a strike, not a dogfight)', MISSIONS.every(m => missionKind(m) === m.kind) && missionKind(MISSIONS.find(m => m.id === 'cold-morning')) === 'strike' && MISSION_KINDS.length === 7, MISSIONS.map(m => missionKind(m)).join(' '));
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
