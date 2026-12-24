// Missions: briefings, objectives, winning and losing, the score and the debrief.
//
// The rules are in mission-logic.js (pure thinking, tested in plain Node) and the missions themselves are data in
// mission-data.js. This file is the page's side of it: the campaign screens (mission list, briefing, debrief), the
// objective readout while flying, and the wiring into the fight.
import { game, on, emit } from './game.js';
import { MISSIONS } from './mission-data.js';
import { MissionRun, score, rank, clock, readSaved, mergeBest, listFor } from './mission-logic.js';

const $ = id => document.getElementById(id);
const SAVE = 'missions';                  // our key in game.store
const WHY = { down: 'Shot down too many times', time: 'Out of time', quit: 'Left the fight' };
const byId = id => MISSIONS.find(m => m.id === id);
const num = n => Math.round(n).toLocaleString('en-US');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let ui = null, saved = {}, speed = 1;
let run = null;            // the mission being flown, or null
let result = null;         // how the last one came out, for the debrief
let moment = 0;            // seconds left of "Mission accomplished" (or failed) before the debrief comes up
let quiet = false;         // the sortie is being ended only to start it again: no debrief
let briefed = null;        // the mission on the briefing screen
const flown = [];          // the enemy jets this mission has sent in, to know what kind each kill was
const facts = { alive: 0, damage: 0, losses: 0, dead: false };
const shown = { goal: null, count: null, clock: null, score: null, sec: -1, kills: -1, late: false };      // what the readout says now

// Write to the page only when the words have changed.
function put(key, node, text) { if (shown[key] !== text) { shown[key] = text; node.textContent = text; } }

// ---------------------------------------------------------------- flying a mission
// What the rules ask of the game (see MissionRun in mission-logic.js).
const io = {
  spawn(g) {
    const list = game.combat.spawn(g.n, { bearing: g.bearing, distance: g.distance, height: g.height, hold: g.hold, kind: g.kind ?? 'fighter' });
    for (const e of list) {
      if (g.hp && !knownKind(g.kind)) e.hp = g.hp;         // until the arsenal knows this kind, make it tougher by hand
      flown.push(e);
    }
    return list.length;
  },
  notice(n) {
    if (n.toast) game.toast(n.toast, n.kind);
    if (n.say) game.sound?.say(n.say, { pri: 6, every: 3, ttl: 6 });
  },
  objective(o) {
    put('goal', ui.goal, o.text);
    put('count', ui.count, o.left != null ? clock(o.left) : o.total ? `${o.done}/${o.total}` : '');
    emit('mission:objective', { text: o.text, done: o.done, total: o.total });
  },
  // as free flight does between waves: missiles and flares topped up, and one hit's worth of damage mended
  resupply() {
    const P = game.combat.player;
    P.ammo = Math.max(P.ammo, 60); P.flares = Math.max(P.flares, 3);
    if (!P.dead) P.damage = Math.max(0, P.damage - 34);
  },
  end(r) { finish(run, r); },
};

function knownKind(kind) {
  const k = game.arsenal?.kinds;
  if (!k || !kind) return false;
  return Array.isArray(k) ? k.some(x => x === kind || x?.id === kind || x?.kind === kind || x?.name === kind) : kind in k;
}

function onBegin(opts) {
  if (opts?.mode !== 'mission') return;
  const m = byId(opts.mission) ?? MISSIONS[0];
  flown.length = 0; result = null; moment = 0;
  run = new MissionRun(m, io);
  shown.goal = shown.count = shown.clock = shown.score = null; shown.sec = shown.kills = -1;
  put('goal', ui.goal, 'Stand by'); put('count', ui.count, '');
  ui.clockLabel.textContent = m.time ? 'Time left' : 'Time';
  ui.objective.classList.remove('late'); shown.late = false;
  ui.objective.hidden = false; ui.banner.hidden = true; ui.panel.hidden = true;
  ui.restart.hidden = false;
  if (ui.enemiesRow) ui.enemiesRow.hidden = true;        // a mission's enemies are not the player's to switch off
  readout();
  emit('mission:start', { id: m.id, name: m.name });
}

function onTick(dt) {
  if (!run) return;
  if (run.over) {                       // the moment after the end: then back to the title scene and the debrief
    if ((moment -= dt) <= 0) game.end();
    return;
  }
  dt *= speed;
  const c = game.combat, P = c.player;
  facts.alive = c.alive; facts.damage = P.damage; facts.losses = P.losses; facts.dead = P.dead;
  run.update(dt, facts);
  if (run) readout();
}

// The clock and the score, written when the second changes.
function readout() {
  const m = run.mission, left = m.time ? Math.max(0, m.time - run.time) : null, sec = Math.round(left ?? run.time);
  if (sec === shown.sec && run.kills === shown.kills) return;
  shown.sec = sec; shown.kills = run.kills;
  put('clock', ui.clock, clock(sec));
  put('score', ui.score, num(run.points));
  const late = left != null && left <= 30;
  if (late !== shown.late) { shown.late = late; ui.objective.classList.toggle('late', late); }
}

function onKill(left, how) {
  if (!run) return;
  let kind = game.combat.lastKill?.kind ?? 'fighter';        // (the arsenal notes what was just shot down, when it is there)
  for (let i = 0; i < flown.length; i++) {
    if (!flown[i].alive) { kind = flown[i].kind ?? kind; flown.splice(i, 1); break; }
  }
  run.kill(how, kind);
}

// The pause menu goes over everything: our readout and the end-of-mission words step aside while it is up.
function onPause(v) {
  if (!run) return;
  ui.objective.hidden = v;
  ui.banner.hidden = v || !run.over || moment <= 0;
}

// Back in the air after being shot down: say how many more times that can happen.
function onRespawn() {
  if (!run || run.over) return;
  const left = (run.mission.lives ?? 2) - game.combat.player.losses;
  game.toast(left <= 0 ? 'Last chance: stay in the air' : left === 1 ? 'You can be shot down once more' : `You can be shot down ${left} more times`, left <= 0 ? 'bad' : 'info');
}

// The mission is over, one way or another: work out the score, keep the best, tell the other parts, and (unless
// the player walked away from it) hold the moment before the debrief.
function finish(r, t) {
  const m = r.mission, s = score(m, t), rk = rank(m, s.total, t.won);
  result = { id: m.id, won: t.won, why: t.why, score: s.total, rows: s.rows, rank: rk, kills: t.kills, time: t.time, damage: t.damage, losses: t.losses, fresh: null, before: saved[m.id] ?? null };
  if (t.won) {
    saved = mergeBest(saved, m.id, result);
    result.fresh = saved.fresh;
    game.store.set(SAVE, JSON.stringify(saved));
  }
  emit('mission:end', { id: m.id, won: t.won, score: s.total, rank: rk, kills: t.kills, time: Math.round(t.time * 10) / 10, damage: Math.round(t.damage), losses: t.losses, quit: t.why === 'quit' });
  result.pay = t.won ? game.progress?.lastPay?.n ?? 0 : 0;       // what the hangar has just paid for it, if the hangar is there
  if (t.why === 'quit') return;
  ui.banner.firstChild.textContent = t.won ? 'Mission accomplished' : 'Mission failed';
  ui.banner.lastChild.textContent = t.won ? `${m.name} · ${num(s.total)} points` : WHY[t.why] ?? '';
  ui.banner.classList.toggle('lost', !t.won);
  ui.banner.hidden = false;
  moment = t.won ? 3.6 : 3.0;
  game.combat.player.invuln = 60;         // nothing more can hurt the jet now
  if (t.won) game.sound?.beep(880, 0.12, 0.16); else game.sound?.beep(220, 0.3, 0.16, 'sawtooth');
}

// Back on the title screen, however the sortie ended: tidy up, then the debrief if the mission was seen through.
function onEnd() {
  if (!run) return;
  const r = run;
  if (!r.over) finish(r, r.abandon());
  run = null; flown.length = 0;
  ui.objective.hidden = true; ui.banner.hidden = true;
  ui.restart.hidden = true;
  if (ui.enemiesRow) ui.enemiesRow.hidden = false;
  if (quiet || !result || result.why === 'quit') return;
  showDebrief();
}

// The pause menu's Restart: the same mission again from the top.
function restart() {
  if (!run) return;
  const id = run.mission.id;
  quiet = true;
  game.end();
  quiet = false;
  game.begin({ mode: 'mission', mission: id });
}

// Fly a mission by its id. False if there is no such mission, it is still locked, or a sortie is already under way.
function start(id) {
  const it = listFor(MISSIONS, saved).find(x => x.id === id);
  if (!it || !it.unlocked || game.started) return false;
  ui.panel.hidden = true;
  game.begin({ mode: 'mission', mission: id });
  return true;
}

// ---------------------------------------------------------------- the campaign screens
// One of the three sheets inside #mission, over the title scene; the title's own words step aside meanwhile.
function open(view, focus) {
  game.ui.start.hidden = true;
  ui.panel.hidden = false;
  ui.list.hidden = view !== 'list'; ui.brief.hidden = view !== 'brief'; ui.debrief.hidden = view !== 'debrief';
  ui.panel.scrollTop = 0;
  focus?.focus({ preventScroll: true });
}
// (The title's words come back a moment later, not at once: the Cross or Enter that pressed our button also means
// "Fly" to the controls while the title is showing, and must not start a flight on its way past.)
function close() {
  ui.panel.hidden = true;
  setTimeout(() => {
    if (game.started || !ui.panel.hidden) return;
    game.ui.start.hidden = false;
    $('campaign').focus({ preventScroll: true });
  }, 120);
}
// From the title's Campaign button. If that same press of Cross or Enter has just started a free flight, call it back.
function openCampaign() {
  if (game.started) game.end();
  showList();
}

function showList() {
  const list = listFor(MISSIONS, saved);
  ui.rows.textContent = '';
  for (const it of list) {
    const b = el('button', 'm-row');
    b.dataset.mission = it.id; b.disabled = !it.unlocked;
    b.setAttribute('aria-label', `Mission ${it.number}, ${it.name}, ${!it.unlocked ? 'locked' : it.rank ? 'best rank ' + it.rank : 'not flown yet'}`);
    const words = el('span');
    words.append(el('span', 'name', it.name), el('span', 'line', it.unlocked ? it.blurb : `Clear mission ${it.number - 1} to open this one.`));
    const best = el('span', 'best');
    if (it.rank) best.append(el('b', '', it.rank), 'Best'); else best.textContent = it.unlocked ? 'New' : 'Locked';
    b.append(el('span', 'no', String(it.number)), words, best);
    ui.rows.append(b);
  }
  // the focus starts on the first mission not yet cleared (or the first of all, when every one is)
  const first = [...ui.rows.children].find((b, i) => list[i].unlocked && !list[i].cleared) ?? ui.rows.firstElementChild;
  open('list', first);
}

function showBrief(id) {
  const m = byId(id), it = listFor(MISSIONS, saved).find(x => x.id === id);
  if (!m || !it?.unlocked) return;
  briefed = m;
  ui.brSub.textContent = `Mission ${it.number} · ${m.place}`;
  ui.brName.textContent = m.name;
  ui.brWords.textContent = '';
  ui.brWords.append(el('p', 'sub', 'Sundial'), ...m.brief.map(t => el('p', '', t)));
  ui.brPlan.textContent = '';
  ui.brPlan.append(...m.phases.map(p => el('li', '', p.plan ?? p.goal)));
  ui.brExpect.textContent = m.expect;
  const times = m.lives === 1 ? 'once' : m.lives === 2 ? 'twice' : `${m.lives} times`;
  ui.brLimits.textContent = `${m.time ? `Time limit ${clock(m.time)}. ` : ''}You can be shot down ${times}; once more and the mission is lost.`;
  open('brief', ui.launch);
}

function showDebrief() {
  const r = result, m = byId(r.id), list = listFor(MISSIONS, saved), i = list.findIndex(x => x.id === r.id), next = list[i + 1];
  ui.dbSub.textContent = `Mission ${i + 1} · ${m.name}`;
  ui.dbTitle.textContent = r.won ? 'Mission accomplished' : 'Mission failed';
  ui.dbTitle.classList.toggle('lost', !r.won);
  ui.dbRank.classList.toggle('lost', !r.won);
  ui.dbLetter.textContent = r.won ? r.rank : 'Lost';
  ui.dbRankLabel.textContent = r.won ? 'Rank' : WHY[r.why] ?? '';
  ui.dbTotal.textContent = `${num(r.score)} points`;
  const old = r.before;
  ui.dbBest.textContent = r.won
    ? (r.fresh?.score && old?.cleared ? `New best. It was ${num(old.score)}.` : old?.cleared ? `Your best: ${old.rank}, ${num(old.score)} points.` : 'First time cleared.')
    : (old?.cleared ? `Your best: ${old.rank}, ${num(old.score)} points.` : '');
  ui.dbNote.textContent = r.won
    ? (r.fresh?.cleared && next ? `${next.name} is now open.` : r.rank === 'S' ? 'Nothing left to prove here.' : `An S takes ${num(m.ranks.S)} points.`)
    : r.why === 'time' ? 'Boost between groups, and fire as soon as the box turns red.' : 'Flare when a missile is close, or turn hard across it.';
  if (r.pay > 0) ui.dbNote.textContent += ` ${num(r.pay)} credits earned.`;
  ui.dbTable.textContent = '';
  for (const [what, count, points] of r.rows) {
    ui.dbTable.append(el('span', '', what), el('span', '', count), el('span', points < 0 ? 'neg' : '', points ? (points > 0 ? '+' : '−') + num(Math.abs(points)) : '0'));
  }
  ui.dbTable.append(el('span', 'sum', 'Score'), el('span', 'sum', ''), el('span', 'sum', num(r.score)));
  ui.next.hidden = !(next && next.unlocked);
  ui.next.dataset.mission = next?.id ?? '';
  const main = r.won && !ui.next.hidden ? ui.next : ui.again;            // lost: the natural next step is to fly it again
  ui.next.classList.toggle('main', main === ui.next); ui.again.classList.toggle('main', main === ui.again);
  open('debrief', main);
}

// ---------------------------------------------------------------- set-up
// Called once by main.js when the game has been built, before the title screen shows.
export function install() {
  saved = readSaved(game.store.get(SAVE, ''));
  speed = Math.max(1, parseFloat(game.params?.get('mspeed')) || 1);        // test rig: mission time runs faster
  ui = {
    objective: $('objective'), goal: $('ob-goal'), count: $('ob-count'), clock: $('ob-clock'), clockLabel: $('ob-clock-label'), score: $('ob-score'),
    banner: $('mission-banner'), panel: $('mission'), list: $('mission-list'), brief: $('mission-brief'), debrief: $('mission-debrief'), rows: $('mission-rows'),
    brSub: $('br-sub'), brName: $('br-name'), brWords: $('br-words'), brPlan: $('br-plan'), brExpect: $('br-expect'), brLimits: $('br-limits'), launch: $('br-launch'),
    dbSub: $('db-sub'), dbTitle: $('db-title'), dbRank: $('db-rank'), dbLetter: $('db-letter'), dbRankLabel: $('db-rank-label'), dbTotal: $('db-total'), dbBest: $('db-best'),
    dbNote: $('db-note'), dbTable: $('db-table'), next: $('db-next'), again: $('db-again'),
    restart: $('restart'), enemiesRow: document.querySelector('#menu [data-enemies]')?.closest('.row') ?? null,
  };

  game.missions = {
    get list() { return listFor(MISSIONS, saved); },
    get current() { return run ? run.mission : null; },
    get run() { return run; },             // the flight in progress (score so far, phase): for tests and other parts
    get speed() { return speed; }, set speed(v) { speed = Math.max(1, +v || 1); },       // test rig: mission time runs faster
    start, open: openCampaign,
  };

  const campaign = $('campaign');
  campaign.hidden = false;
  campaign.addEventListener('click', () => { game.sound?.click(); openCampaign(); });
  // Enter on the title screen means "Fly" to the keyboard controls; on this button it means this button
  campaign.addEventListener('keydown', e => { if (e.code === 'Enter') e.stopPropagation(); });
  ui.panel.addEventListener('click', e => { if (e.target.closest('button')) game.sound?.click(); });
  ui.rows.addEventListener('click', e => { const b = e.target.closest('button[data-mission]'); if (b && !b.disabled) showBrief(b.dataset.mission); });
  $('mission-close').addEventListener('click', close);
  $('br-back').addEventListener('click', showList);
  ui.launch.addEventListener('click', () => { if (briefed) start(briefed.id); });
  $('db-menu').addEventListener('click', close);
  ui.again.addEventListener('click', () => { if (result) start(result.id); });
  ui.next.addEventListener('click', () => { if (ui.next.dataset.mission) showBrief(ui.next.dataset.mission); });
  ui.restart.addEventListener('click', restart);

  on('begin', onBegin);
  on('tick', onTick);
  on('kill', onKill);
  on('respawn', onRespawn);
  on('pause', onPause);
  on('end', onEnd);
}
