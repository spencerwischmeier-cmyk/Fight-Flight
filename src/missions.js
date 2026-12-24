// Missions: briefings, objectives, winning and losing, the score and the debrief.
//
// The rules are in mission-logic.js (pure thinking, tested in plain Node) and the missions themselves are data in
// mission-data.js. This file is the page's side of it: the campaign screens (mission list, briefing, debrief), the
// objective readout while flying, and the wiring into the fight.
import { game, on, emit } from './game.js';
import { MISSIONS } from './mission-data.js';
import { LINES } from './mission-lines.js';
import { MissionRun, LEVELS, limits, placeBy, wrap, score, rank, clock, readSaved, mergeBest, listFor } from './mission-logic.js';

const $ = id => document.getElementById(id);
const SAVE = 'missions';                  // our key in game.store
const WHY = { down: 'Shot down too many times', time: 'Out of time', quit: 'Left the fight', leak: 'Too many bombers got through' };
const HARROW = { x: 36200, z: 28400 };    // the middle of the big island, for when the scenery has not said where its base is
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
const facts = { alive: 0, damage: 0, losses: 0, dead: false, bombers: 0 };
const shown = { goal: null, count: null, clock: null, score: null, leaks: null, sec: -1, kills: -1, late: false };      // what the readout says now
let goal = null;           // what the bombers are making for in this mission: { x, z, reach }, or null
let flyT = 0;              // seconds this mission has been flown, by the fight's clock
const bombers = [];        // the bombers on their way to it
const spot = {};           // (used again for each group placed by the goal)
const medals = [];         // medals earned since this sortie began, for the debrief
const line = { who: undefined, text: undefined, pri: 6, wait: 0, ttl: 9, every: 3 };       // (one set of options, used again)

// Say a radio line by its key. Ours carry their speaker and words (src/mission-lines.js), so one with no recording
// yet is still shown on screen; the older recorded ones are found by the sound itself.
function say(key, pri = 6, wait = 0, ttl = 9) {
  const l = LINES[key];
  line.who = l?.who; line.text = l?.text; line.pri = pri; line.wait = wait; line.ttl = ttl;
  return game.sound?.say?.(key, line) ?? false;
}
// The difficulty level the arsenal is set to, by name.
const levelName = l => (typeof l === 'string' ? l : l?.id) ?? 'normal';
const levelNow = () => levelName(game.arsenal?.level);

// Write to the page only when the words have changed.
function put(key, node, text) { if (shown[key] !== text) { shown[key] = text; node.textContent = text; } }

// ---------------------------------------------------------------- flying a mission
// What the rules ask of the game (see MissionRun in mission-logic.js).
const io = {
  spawn(g) {
    const c = game.combat, P = c.player;
    let bearing = g.bearing, distance = g.distance;
    if (g.run != null && goal) {                           // placed by the goal, not by where the player is looking
      placeBy(goal, P.pos.x, P.pos.z, P.fwd.x, P.fwd.z, g.run, g.side ?? 0, spot);
      bearing = spot.bearing; distance = spot.distance;
    }
    const list = c.spawn(g.n, { bearing, distance, height: g.height, hold: g.hold, kind: g.kind ?? 'fighter' });
    for (const e of list) {
      if (g.hp && !knownKind(g.kind)) e.hp = g.hp;         // until the arsenal knows this kind, make it tougher by hand
      flown.push(e);
      if (goal && e.kind === 'heavy') { bombers.push(e); e.mDue = flyT + (g.run ?? 27000) / 110; aim(e, true); }
    }
    if (g.kind === 'ace' && list.length) say('eAce', 3, 5, 8);        // their best has something to say
    return list.length;
  },
  notice(n) {
    if (n.toast) game.toast(n.toast, n.kind);
    if (n.say) say(n.say, n.kind === 'bad' ? 7 : 6);
    if (run?.lim.leaks) showLeaks();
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

// Point a bomber at the goal: the fight flies a heavy along the line (cx, cz). One just sent in is turned onto
// that line at once, so it does not begin by flying at the player. And the fight turns any bomber more than 15 km
// from the player back toward the player, so out there the bomber is held on its line by hand: it is going to the
// island wherever the player has got to.
function aim(e, now) {
  const dx = wrap(goal.x - e.pos.x), dz = wrap(goal.z - e.pos.z), d = Math.hypot(dx, dz) || 1;
  e.cx = dx / d; e.cz = dz / d;
  if (!e.fwd || !e.vel) return d;
  const P = game.combat.player.pos, far = (P.x - e.pos.x) ** 2 + (P.z - e.pos.z) ** 2 > 14500 * 14500;
  if (now || far) { e.fwd.set(e.cx, 0, e.cz); e.vel.copy(e.fwd).multiplyScalar(e.speed ?? 200); }
  return d;
}

// Keep the bombers on their way, and see which have arrived. One shot down has already been taken off the list
// (onKill); one that is gone for any other reason near the goal has got through as well.
function fliers() {
  for (let i = bombers.length - 1; i >= 0; i--) {
    const e = bombers[i], gone = !e.alive || e.kind !== 'heavy';
    let d = gone ? wrap(goal.x - e.pos.x) ** 2 + wrap(goal.z - e.pos.z) ** 2 < (goal.reach * 2) ** 2 ? 0 : Infinity : aim(e);
    if (!gone && flyT > e.mDue) d = 0;                    // (a backstop: no bomber is in the air for ever)
    if (!gone && d > goal.reach) continue;
    bombers.splice(i, 1);
    if (d > goal.reach) continue;
    if (!gone) leave(e);
    game.sound?.beep?.(196, 0.35, 0.16, 'sawtooth');
    run.leak();
    showLeaks();
    if (!run || run.over) break;
  }
  return bombers.length;
}
// Take a bomber that has arrived out of the fight: it has done what it came to do.
function leave(e) {
  const c = game.combat, i = flown.indexOf(e);
  if (i >= 0) flown.splice(i, 1);
  if (c.target === e) { c.target = null; c.lock = 0; c.locked = false; }
  if (c._clear) c._clear(e); else e.alive = false;
}
function showLeaks() { put('leaks', ui.leaks, `${run.leaks}/${run.lim.leaks}`); ui.leakBox.classList.toggle('late', run.leaks >= run.lim.leaks - 1); }

// Where this mission's bombers are going, and where the player starts from: out to sea, pointing at the island.
function place(m) {
  goal = null; bombers.length = 0;
  if (!m.goal) return;
  const b = game.scenery?.base, isle = game.scenery?.islands?.find?.(i => i.name === m.goal.island);
  const at = b && Number.isFinite(b.x) && Number.isFinite(b.z) ? b : isle ?? HARROW;
  goal = { x: at.x, z: at.z, reach: m.goal.reach ?? 2500 };
  const f = game.flight, out = m.start?.out;
  if (!out || !f) return;
  const ux = -0.727, uz = 0.686;                           // (the side of Harrow the title screen's flight is on)
  f.pos.set(goal.x + ux * out, 3000, goal.z + uz * out);
  f.heading = Math.atan2(ux, uz);                          // forward is back along (ux, uz); heading is atan2(-forward.x, -forward.z)
  f.levelOut();
  if (game.rig) game.rig.started = false;                  // the camera goes with it at once
  if (game.world) game.world.reset = true;
}

function onBegin(opts) {
  if (opts?.mode !== 'mission') return;
  const m = byId(opts.mission) ?? MISSIONS[0];
  flown.length = 0; medals.length = 0; result = null; moment = 0; flyT = 0;
  place(m);
  run = new MissionRun(m, io, levelNow());
  shown.goal = shown.count = shown.clock = shown.score = shown.leaks = null; shown.sec = shown.kills = -1;
  put('goal', ui.goal, 'Stand by'); put('count', ui.count, '');
  ui.leakBox.hidden = !run.lim.leaks; ui.leakBox.classList.remove('late');
  if (run.lim.leaks) showLeaks();
  ui.clockLabel.textContent = run.lim.time ? 'Time left' : 'Time';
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
  flyT += dt;
  dt *= speed;
  const c = game.combat, P = c.player;
  facts.alive = c.alive; facts.damage = P.damage; facts.losses = P.losses; facts.dead = P.dead;
  facts.bombers = goal ? fliers() : 0;
  if (!run || run.over) return;
  run.update(dt, facts);
  if (run) readout();
}

// The clock and the score, written when the second changes.
function readout() {
  const limit = run.lim.time, left = limit ? Math.max(0, limit - run.time) : null, sec = Math.round(left ?? run.time);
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
    if (flown[i].alive) continue;
    const e = flown[i], b = bombers.indexOf(e);
    kind = e.kind ?? kind; flown.splice(i, 1);
    if (b >= 0) bombers.splice(b, 1);
    break;
  }
  run.kill(how, kind);
  if (kind === 'ace') say('eAceDown', 3, 1.2, 6);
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
  const left = run.lim.lives - game.combat.player.losses;
  if (left <= 0) say('mLastLife', 7, 1.5, 8);
  game.toast(left <= 0 ? 'Last chance: stay in the air' : left === 1 ? 'You can be shot down once more' : `You can be shot down ${left} more times`, left <= 0 ? 'bad' : 'info');
}

// The mission is over, one way or another: work out the score, keep the best, tell the other parts, and (unless
// the player walked away from it) hold the moment before the debrief.
function finish(r, t) {
  const m = r.mission, s = score(m, t), rk = rank(m, s.total, t.won);
  result = { id: m.id, won: t.won, why: t.why, score: s.total, rows: s.rows, rank: rk, kills: t.kills, time: t.time, damage: t.damage, losses: t.losses, leaks: t.leaks, level: t.level, fresh: null, before: saved[m.id] ?? null };
  if (t.won) {
    saved = mergeBest(saved, m.id, result);
    result.fresh = saved.fresh;
    game.store.set(SAVE, JSON.stringify(saved));
  }
  emit('mission:end', { id: m.id, won: t.won, score: s.total, rank: rk, kills: t.kills, time: Math.round(t.time * 10) / 10, damage: Math.round(t.damage), losses: t.losses, leaks: t.leaks, level: t.level, quit: t.why === 'quit' });
  result.pay = t.won ? game.progress?.lastPay?.n ?? 0 : 0;       // what the hangar has just paid for it, if the hangar is there
  if (t.why === 'quit') return;
  ui.banner.firstChild.textContent = t.won ? 'Mission accomplished' : 'Mission failed';
  ui.banner.lastChild.textContent = t.won ? `${m.name} · ${num(s.total)} points` : WHY[t.why] ?? '';
  ui.banner.classList.toggle('lost', !t.won);
  ui.banner.hidden = false;
  moment = t.won ? 4.6 : 3.8;             // long enough for Sundial to say so
  game.combat.player.invuln = 60;         // nothing more can hurt the jet now
  // the music for it, and Sundial's last word: the mission's own if it has one, or "flawless" for a jet without a scratch
  if (game.sound?.sting) game.sound.sting(t.won ? 'win' : 'lose');
  else if (t.won) game.sound?.beep(880, 0.12, 0.16); else game.sound?.beep(220, 0.3, 0.16, 'sawtooth');
  say(!t.won ? 'mLose' : t.damage < 1 && !t.losses ? 'mFlawless' : m.calls?.win ?? 'mWin', 9, 0.4, 6);
}

// Back on the title screen, however the sortie ended: tidy up, then the debrief if the mission was seen through.
function onEnd() {
  if (!run) return;
  const r = run;
  if (!r.over) finish(r, r.abandon());
  run = null; flown.length = 0; bombers.length = 0; goal = null;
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
  game.scenery?.setSky?.(byId(id)?.sky);
  game.begin({ mode: 'mission', mission: id });
}

// Fly a mission by its id. False if there is no such mission, it is still locked, or a sortie is already under way.
function start(id) {
  const it = listFor(MISSIONS, saved).find(x => x.id === id);
  if (!it || !it.unlocked || game.started) return false;
  ui.panel.hidden = true;
  hush();
  game.scenery?.setSky?.(byId(id)?.sky);      // each mission has its own time of day (when the scenery can do it)
  game.begin({ mode: 'mission', mission: id });
  return true;
}

// ---------------------------------------------------------------- the campaign screens
// One of the three sheets inside #mission, over the title scene; the title's own words step aside meanwhile.
function open(view, focus) {
  game.sound?.setScene?.(view === 'debrief' ? 'debrief' : 'brief');
  game.ui.start.hidden = true;
  ui.panel.hidden = false;
  ui.list.hidden = view !== 'list'; ui.brief.hidden = view !== 'brief'; ui.debrief.hidden = view !== 'debrief';
  ui.panel.scrollTop = 0;
  focus?.focus({ preventScroll: true });
}
// (The title's words come back a moment later, not at once: the Cross or Enter that pressed our button also means
// "Fly" to the controls while the title is showing, and must not start a flight on its way past.)
function close() {
  hush();
  game.sound?.setScene?.('title');
  ui.panel.hidden = true;
  setTimeout(() => {
    if (game.started || !ui.panel.hidden) return;
    game.ui.start.hidden = false;
    $('campaign').focus({ preventScroll: true });
  }, 120);
}
// From the title's Campaign button. If that same press of Cross or Enter has just started a free flight, call it back.
// Briefing lines still waiting their turn are dropped when the briefing is left.
function hush() { const q = game.sound?.radio?.queue; if (Array.isArray(q)) q.length = 0; }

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
  ui.brWords.append(el('p', 'sub', 'Sundial'), ...m.brief.map(k => el('p', '', LINES[k]?.text ?? k)));
  ui.brPlan.textContent = '';
  ui.brPlan.append(...m.phases.map(p => el('li', '', p.plan ?? p.goal)));
  ui.brExpect.textContent = m.expect;
  // the limits are the difficulty level's: more room on Easy, less on Hard
  const lim = limits(m, levelNow());
  const times = lim.lives === 1 ? 'once' : lim.lives === 2 ? 'twice' : `${lim.lives} times`;
  ui.brLimits.textContent = `${LEVELS[lim.level].name}. ${lim.time ? `Time limit ${clock(lim.time)}. ` : ''}${lim.leaks ? `Lost if ${lim.leaks} bombers get through. ` : ''}You can be shot down ${times}; once more and the mission is lost.`;
  open('brief', ui.launch);
  // Sundial reads the briefing out, once its lines have been recorded (until then the words above are all there is)
  hush();
  m.brief.forEach((k, i) => game.sound?.say?.(k, { pri: 5, wait: 0.5 + i * 0.1, ttl: 40, every: 1 }));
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
    : r.why === 'time' ? 'Boost between groups, and fire as soon as the box turns red.'
      : r.why === 'leak' ? 'Go for the bombers before their escorts. Rockets and the gun bring them down fastest.' : 'Flare when a missile is close, or turn hard across it.';
  // what the sortie earned: credits from the hangar's record, and any medals it handed out on the way
  const earned = [];
  if (r.pay > 0) earned.push(`${num(r.pay)} credits earned.`);
  // (a first sortie can earn a handful at once: three are named, the rest counted)
  if (medals.length) earned.push(`${medals.length === 1 ? 'Medal' : 'Medals'} earned: ${medals.slice(0, 3).join(', ')}${medals.length > 3 ? ` and ${medals.length - 3} more` : ''}.`);
  ui.dbEarned.textContent = earned.join(' ');
  ui.dbEarned.hidden = !earned.length;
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
    dbNote: $('db-note'), dbEarned: $('db-earned'), dbTable: $('db-table'), next: $('db-next'), again: $('db-again'),
    leakBox: $('ob-leak-box'), leaks: $('ob-leaks'),
    restart: $('restart'), enemiesRow: document.querySelector('#menu [data-enemies]')?.closest('.row') ?? null,
  };

  game.missions = {
    get list() { return listFor(MISSIONS, saved); },
    get current() { return run ? run.mission : null; },
    get run() { return run; },             // the flight in progress (score so far, phase): for tests and other parts
    get goal() { return goal; },           // what this mission's bombers are making for ({ x, z, reach }), or null
    get bombers() { return bombers; },     // and the bombers still on their way to it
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
  on('medal', m => { if (m?.name && medals.length < 20 && !medals.includes(m.name)) medals.push(m.name); });
  on('level:change', l => { if (run && !run.over) run.eased(levelName(l)); });
}
