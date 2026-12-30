// Missions: briefings, objectives, winning and losing, the score and the debrief.
//
// The rules are in mission-logic.js (pure thinking, tested in plain Node) and the missions themselves are data in
// mission-data.js. This file is the page's side of it: the campaign screens (mission list, briefing, debrief), the
// objective readout while flying, and the wiring into the fight.
import { game, on, emit } from './game.js';
import { MISSIONS, KINDS } from './mission-data.js';
import { LINES } from './mission-lines.js';
import { MissionRun, LEVELS, SHIP, limits, leakWords, hasShips, hasSites, placeBy, levelSpot, wrap, WORLD, score, rank, ranksAt, clock, km, readSaved, mergeBest, listFor as listOf, campaign as sumUp, fit } from './mission-logic.js';

import { COURSES, ORDER, CourseRun, courseFor, fliesFor, built, isBuilt, asks, total, aims, medalFor, nextMedal, forLevel, keyFor, readProving, mergeProving } from './mission-proving.js';
import { Gates } from './mission-gates.js';
import { Hunt } from './mission-fortress.js';
import { FORT } from './fortress.js';
import { Stalk } from './mission-ironwake.js';
import { Boat, BROKEN } from './mission-longarms.js';
import { PAIR, pairLine, beat } from './mission-hardfrost.js';
import { dailyFor, dayKey, dayWords, TWISTS, readDaily, recordDay, dayOf, streakOn, payFor, weekOf } from './mission-daily.js';
import { Convoy, Line } from './mission-convoy.js';
import { EXTRAS } from './mission-needle.js';
import { JOBS } from './mission-act2.js';
import { JOBS_THREE, vary } from './mission-act3.js';
import { ACTS, actOf, bossOf, inWords, keptOpen, lastOf, lateOf, made, missionOf, nextOf, nth, numberOf, PER_ACT, rough, rowsOf as rowsBy, standingOf, story } from './acts.js';          // (the campaign: which missions, in which act, what opens what)
import { areaOf, worldOf } from './areas/areas.js';
import { behind, wantBehind, lost } from './behind.js';
import { DUELS, RIVALS, RIVAL_LINES, SPEAKERS, lineOf, talk, badgeOf } from './mission-rivals.js';
import { Watch, BEAM, sleep, wake } from './mission-low.js';
import { TAIL } from './weapon-data.js';
import { paintById } from './paint.js';
import { rivalPaint } from './rival-paints.js';
import { airframeById } from './airframes.js';       // (the table of aircraft: pure data, read for listFor)

const $ = id => document.getElementById(id);
const SAVE = 'missions';                  // our key in game.store
const WHY = { down: 'Shot down too many times', time: 'Out of time', quit: 'Left the fight', convoy: 'Every transport was lost' };
const why = r => byId(r.id)?.whys?.[r.why] ?? (r.why === 'time' && byId(r.id)?.daily ? 'Out of fuel' : r.why === 'leak' ? leakWords(byId(r.id)).why : WHY[r.why] ?? '');
const HARROW = { x: 36200, z: 28400 };    // the middle of the big island, for when the scenery has not said where its base is
// The daily sortie (src/mission-daily.js): today's, made once and kept until the list is opened on another day (a flight
// over midnight is flown, and counted, as the day's it was begun on).
const DAILY = 'daily';                    // its id, and its key in game.store
let today = null;
function daily(fresh = false) {
  const key = game.params?.get?.('day') || dayKey();          // (?day=2026-12-31: for tests and for looking ahead)
  if (!today || (fresh && !run && today.daily.key !== key)) today = dailyFor(key, game.arsenal?.kinds ?? []);
  return today;
}
const diary = () => readDaily(game.store.get(DAILY, ''));
const byId = id => (id === DAILY ? daily() : missionOf(id) ?? DUELS.find(m => m.id === id) ?? EXTRAS.find(m => m.id === id));
// The row of a mission or a duel as its own list shows it (open or not, best rank, quickest win), or undefined.
// (a code on the main menu opens all of them: src/open-all.js, Progress.open)
const openAll = () => !!game.progress?.open, listFor = (missions, saved, jet) => { const list = listOf(missions, saved, jet); if (openAll()) for (const x of list) x.unlocked = true; return list; };
const rowOf = id => rowsOf().find(x => x.id === id) ?? listFor(DUELS, saved).find(x => x.id === id) ?? extras().find(x => x.id === id);
// The campaign's rows, every act that is made, in order: src/acts.js says what opens what. (`kept`: what somebody had open before the north's five new missions came in between)
let kept = [];
const KEPT = 'campaign-kept', rowsOf = (jet = null) => rowsBy(saved, { jet, all: openAll(), kept });
// The extra missions: all of them open once the first act's last has been won.
const extras = (jet = null) => { const open = openAll() || !!saved[MISSIONS.at(-1).id]?.cleared; return listFor(EXTRAS, saved, jet).map(x => ({ ...x, unlocked: open, extra: true })); };
const speaker = k => (who => (who === 'drover' ? 'Drover One' : who === 'wing' ? 'Ember Two' : SPEAKERS[who] ?? 'Sundial'))(LINES[k]?.who);          // (who says a line, by name)
Object.assign(JOBS, JOBS_THREE);          // (what runs the third act's: src/mission-act3.js)
const num = n => Math.round(n).toLocaleString('en-US');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let ui = null, saved = {}, speed = 1;
let run = null;            // the mission being flown, or null
// A mission that was being flown when the page went away without a word (the phone threw the page out for want of memory, the picture was lost and the page began again): it is written down where the settings
// are, with its last checkpoint, as each checkpoint is made, and offered on the main menu the next time (src/left-off.js). However a flight ends by itself, the note goes with it.
const LEFT = 'left-off', LEFT_OLD = 12 * 3600e3; let noted;      // (noted: the checkpoint last written down; undefined: nothing is)
function noteLeft() { if (!run || run.over || run.checkpoint === noted) return; noted = run.checkpoint ?? null; try { game.store.set(LEFT, JSON.stringify({ id: run.mission.id, c: noted, t: Date.now() })); } catch (e) { /* no room, or something in it that can't be written: then nothing is offered */ } }
function unLeft() { if (noted === undefined) return; noted = undefined; try { game.store.set(LEFT, ''); } catch (e) { /* private mode */ } }
function leftOff() {      // what was left, if it can still be had: { id, name, part, c }
  try {
    const n = JSON.parse(game.store.get(LEFT, '') || 'null'), m = n && typeof n.id === 'string' ? byId(n.id) : null; if (!m || !(Date.now() - n.t < LEFT_OLD) || n.t > Date.now() + 6e4) return null;
    const it = n.id === DAILY ? { unlocked: true } : rowOf(n.id) ?? { unlocked: !!(m.rival || EXTRAS.includes(m)) }; if (!it.unlocked) return null;
    const c = n.c && typeof n.c === 'object' && n.c.id === n.id && Number.isInteger(n.c.phase) && n.c.phase >= 0 && n.c.tally && typeof n.c.tally === 'object' && (!m.phases || n.c.phase < m.phases.length) ? n.c : null;
    return { id: n.id, name: m.name, part: c ? c.phase + 1 : 0, c };
  } catch (e) { return null; }
}
function takeUp(yes) {      // his answer: back into it from where it stood, or let it be
  const l = yes ? leftOff() : null; try { game.store.set(LEFT, ''); } catch (e) { /* private mode */ } if (!l || game.started) return false;
  try { return start(l.id, l.c); } catch (e) { console.warn('The mission could not be taken up again:', e?.message ?? e); try { if (game.started) { quiet = true; game.end(); quiet = false; } return start(l.id); } catch (x) { quiet = false; return false; } }
}
let result = null;         // how the last one came out, for the debrief
let moment = 0;            // seconds left of "Mission accomplished" (or failed) before the debrief comes up
const EASIER = { hard: 'normal', normal: 'easy' }, lostRow = {};       // (what a lost mission offers next, and how often running each was lost)
let quiet = false;         // the sortie is being ended only to start it again: no debrief
let briefed = null;        // the mission on the briefing screen
let away = null;           // the briefing to come back to once the hangar closes ("Change aircraft")
let lap = null;            // the proving flight being flown (a CourseRun: see mission-proving.js), or null
const PROVE = 'proving';   // where the quickest proving flights are kept in game.store
let rings = null;          // the gates drawn in the world (src/mission-gates.js), made the first time a course is flown
let proved = null;         // how the last proving flight came out, for its end card
let carded = null;         // the course on the proving card
let intro = 0;             // seconds left of the words shown as a proving flight begins
let hurt = 0, hurtWas = 0; // damage taken on a course of targets so far, and the fight's own count last frame
const facts = { alive: 0, damage: 0, losses: 0, dead: false, bombers: 0, cargo: 0, convoy: null, pair: null, range: 0, targets: 0, kinds: { gun: 0, missile: 0, radar: 0, fuel: 0, dome: 0 } };
const shown = { goal: null, count: null, clock: null, score: null, leaks: null, sec: -1, kills: -1, late: false };      // what the readout says now
let goal = null;           // the place this mission is about (what its bombers or ships are making for): { x, z, reach, name, base }, or null
const bombers = [];        // the bombers on their way to it
const cargo = [];          // and the cargo ships
const tied = [];           // cargo ships counted through and left afloat at their berths: sinking one now changes nothing
const targets = [];        // the ground targets this mission has put down that still stand
const mates = [];          // the friendly aircraft this mission has sent in (the fight's own: see docs/ARSENAL.md, "Friends")
let drove = null;         // the transports of an escort (src/mission-convoy.js), or null
let hunt = null;          // the flying fortress of Mission 10 (src/mission-fortress.js), or the Ironwake (src/mission-ironwake.js), or null
let boat = null;          // the submarine of Long Arms (src/mission-longarms.js), or null
const duo = { list: [], left: 0, down: 0 };       // the two who wait over the glacier in Hard Frost (src/mission-hardfrost.js): who they are, how many still fly, how many are down
facts.pair = duo;
let job = null;            // what runs a mission of the second act (src/mission-act2.js), or null
let ship = false;          // the Morrow (`game.carrier`) is out because this mission starts or ends on her
let watch = null;          // on a low run, the radars' idea of where the jet is (src/mission-low.js), or null
const dishes = [];         // and the radars themselves: [{ e, post, x, z, live, clear }]
const plots = new Map();   // each ground target of this mission: what it was asked for as, for a checkpoint ({ kind, x, z, post, awake })
const awake = new Set();   // the posts of a low run that have been woken
let chased = 0;            // flights sent after the player on a low run
const tries = {};          // how many times running each mission has been flown without being won
let from = null;           // 'hangar' when the proving flight (or its card) was asked for from the hangar: its cards lead back there
// Does the fight bring bombers and ships to a goal by itself (the arsenal sets this from round 4)? Then the two
// things done here by hand stand aside: turning a bomber toward its goal, and the ring a cargo ship is through at.
const honours = () => game.combat?.honoursGoal === true;
const spot = {};           // (used again for each group placed by the goal)
// Places worth pointing at, for the display: the `at` of our 'mission:objective' news. The same few objects are
// used again and kept up to date every frame, so whoever keeps the list has the ships where they are now.
const softSites = {};      // and a station's guns on the ground, the same way
const softGuns = {};       // a bomber's tail gun at a share of its strength, by that share (a group's `guns`)
const marks = [], markPool = Array.from({ length: 8 }, () => ({ x: 0, y: 0, z: 0, name: '' }));
let told = null, tellT = 0;       // the objective as last sent out, and how long ago
const medals = [];         // medals earned since this sortie began, for the debrief
const line = { who: undefined, text: undefined, pri: 6, wait: 0, ttl: 9, every: 3 };       // (one set of options, used again)

// Say a radio line by its key. Ours carry their speaker and words (src/mission-lines.js), so one with no recording
// yet is still shown on screen; the older recorded ones are found by the sound itself.
function say(key, pri = 6, wait = 0, ttl = 9, every = 3) {
  if (!key) return false;
  const l = LINES[key] ?? RIVAL_LINES[key];
  line.who = l?.who; line.text = l?.text; line.pri = pri; line.wait = wait; line.ttl = ttl; line.every = every;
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
    if (g.rival) return sendRival(g);
    const c = game.combat, P = c.player;
    if (g.job) return job?.send?.(g) ?? g.n;
    if (g.pair) return sendPair(g);
    if (g.helis && goal) return sendHelis(g);
    if (g.over && goal && c.spawnHelis) return c.spawnHelis({ n: g.n, x: P.pos.x + wrap(goal.x - P.pos.x), z: P.pos.z + wrap(goal.z - P.pos.z), hold: g.hold })?.length ?? 0;          // (helicopters, over the place it is about)
    let bearing = g.bearing, distance = g.distance;
    if (g.from && goal) { fromNose(g.from, spot); bearing = spot.bearing; distance = spot.distance; }
    if (g.by === 'convoy' && drove) {                     // placed by the transports: `run` metres from the lead, `side` degrees right of the way it is going
      const L = drove.line, at = drove.lead?.pos ?? P.pos, a = (g.side ?? 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
      const dx = at.x - P.pos.x + (L.ux * cs - L.uz * sn) * g.run, dz = at.z - P.pos.z + (L.uz * cs + L.ux * sn) * g.run;
      distance = Math.max(600, Math.hypot(dx, dz));
      bearing = Math.atan2(dx * -P.fwd.z + dz * P.fwd.x, dx * P.fwd.x + dz * P.fwd.z) * 180 / Math.PI;
    } else if (g.run != null && goal) {                    // placed by the goal, not by where the player is looking
      placeBy(goal, P.pos.x, P.pos.z, P.fwd.x, P.fwd.z, g.run, g.side ?? 0, spot);
      bearing = spot.bearing; distance = spot.distance;
    }
    // a bomber in a mission with something to guard is sent to it: the fight flies it there, and says when it is through
    const opts = { bearing, distance, height: g.height, hold: g.hold, kind: g.kind ?? 'fighter' };
    if (g.route) opts.route = g.route;                   // (down the gorge, where the fight's pilots know how: src/routes.js)
    if (goal && run.lim.leaks && g.kind === 'heavy') opts.goal = { x: P.pos.x + wrap(goal.x - P.pos.x), z: P.pos.z + wrap(goal.z - P.pos.z) };
    const list = c.spawn(g.n, opts);
    for (const e of list) {
      if (g.hp && !knownKind(g.kind)) e.hp = g.hp;         // until the arsenal knows this kind, make it tougher by hand
      if (g.loose) e.pack = 0;                          // (bombers that do not fly in a box: none covers another's tail)
      if (g.guns) { const q = g.guns * (levelNow() === 'easy' ? 0.6 : 1); e.aft = softGuns[q] ??= { ...TAIL, gunHit: TAIL.gunHit * q }; }       // (gunners who hit less hard, in the first mission that has any)
      else e.aft = null;
      if (g.tough > 0 && e.maxHp > 0) e.hp = e.maxHp = Math.round(e.maxHp * g.tough);      // a leader takes more than the rest
      if (opts.goal) { bombers.push(e); if (!honours()) faceGoal(e, opts.goal); }
      if (g.by === 'convoy' && g.kind !== 'gunship') drove?.hunt(e);               // (after the transports, until the player takes it on)
    }
    if (g.kind === 'ace' && list.length) say('eAce', 3, 5, 8);        // their best has something to say
    return list.length;
  },
  // A convoy: ships in line, the first named leading, `run` metres from the goal and sailing for it.
  ships(g) {
    const c = game.combat, P = c.player;
    if (g.job) return job?.ships?.() ?? 0;
    if (g.beside) return hunt?.escorts?.() ?? 0;           // (the cruiser's own escorts, in their places beside her)
    if (!goal || !c.spawnShips) return 0;
    placeBy(goal, P.pos.x, P.pos.z, P.fwd.x, P.fwd.z, g.run ?? 9000, g.side ?? 0, spot);
    let dx = goal.x - spot.x, dz = goal.z - spot.z;
    const d = Math.hypot(dx, dz) || 1, gap = g.gap ?? 430;
    dx /= d; dz /= d;
    const x = P.pos.x + wrap(spot.x - P.pos.x), z = P.pos.z + wrap(spot.z - P.pos.z);        // (where that is in the fight's own lap of the world)
    const heading = Math.atan2(-dx, -dz) * 180 / Math.PI;
    // a fight that sails ships to a goal itself (it says 'arrive', and the ship stops there and stays a target) is
    // given a berth for each, on their own line: the first cargo ship's where the ring below would have counted it
    // (`reach` from the place), the others' ahead of and astern of that by their places in the line
    const own = honours(), first = Math.max(0, g.ships.indexOf('cargo'));
    const berth = i => { const k = Math.max(0, d - goal.reach - (i - first) * gap); return { x: x + dx * k, z: z + dz * k, reach: 220 }; };
    const list = c.spawnShips(g.ships.map((kind, i) => ({ kind, x: x - dx * i * gap, z: z - dz * i * gap, heading, speed: g.speed, goal: own ? berth(i) : undefined })));
    for (const e of list) {
      if (e.kind === 'cargo') cargo.push(e);
      else if (g.guns && e.k) e.k = softSites[`ship${g.guns}`] ??= { ...e.k, gunHit: e.k.gunHit * g.guns, flakHit: e.k.flakHit * g.guns, mslEvery: e.k.mslEvery / g.guns, mslRange: g.missiles === false ? 0 : e.k.mslRange };          // (warships that hit less hard and fire missiles less often, in the first mission that has any)
    }
    return list.length;
  },
  // Ground targets: each is stood on the nearest level ground to its place (x and z metres from the goal, along the
  // world's own x and z); one marked `beside` keeps its place next to the one before it, so what is meant to go up
  // together does.
  sites(g) {
    const c = game.combat, P = c.player, G = game.scenery?.heightAt;
    if (!goal || !c.spawnSites) return [];
    const yard = g.hideout ? hideout(g) : null;          // (the yard in the gorge, where the fight has one: its own guns and launchers take the place of ours)
    if (g.station) { const st = station(g); if (st) return st; }          // (Farwatch, where the fight has it: the same)
    if (yard) g = { sites: g.sites.filter(t => t.with) };
    const ox = P.pos.x + wrap(goal.x - P.pos.x), oz = P.pos.z + wrap(goal.z - P.pos.z);       // (the goal in the fight's own lap of the world)
    let sx = 0, sz = 0;                                    // how far the last one was moved to find its ground
    const list = g.sites.map(t => {
      const x = ox + t.x, z = oz + t.z;
      if (t.exact) sx = sz = 0;                            // (put back where it stood: see the checkpoints)
      else if (!t.beside) { const p = G ? levelSpot(G, x, z, 420, spot) : null; sx = p ? p.x - x : 0; sz = p ? p.z - z : 0; }
      return { kind: t.kind, x: x + sx, z: z + sz, heading: t.heading, calm: t.calm };
    });
    const put = c.spawnSites(list);
    put.forEach((e, i) => {
      const t = g.sites[i], q = list[i];
      targets.push(e); plots.set(e, { kind: t.kind, x: q.x - ox, z: q.z - oz, post: t.post, exact: true, beside: t.beside });
      if (!watch) return;
      if (!t.hot && !awake.has(t.post)) sleep(e);                    // (a low run: every post sleeps until its radar finds the jet, or something of it is hit)
      if (e.kind === 'radar') dishes.push({ e, post: t.post, x: 0, z: 0, live: true, clear: false });
    });
    return [...yard ?? [], ...put.map(e => e.kind)];
  },
  // Friendly aircraft from the fight's own pool: a relief flight coming in, or wingmen. (None, where the fight
  // has none to send: the mission is flown without them.)
  friends(g) {
    const c = game.combat;
    if (!c?.spawnFriends) return 0;
    // (`after`: 'ships' or 'sites' sends them at those; `spread` puts a pair wider apart: the arsenal's, used when it has them)
    const list = c.spawnFriends(g.n ?? 2, { aircraft: g.aircraft, bearing: g.bearing, distance: g.distance, height: g.height, hold: g.hold, after: g.after, spread: g.spread }) ?? [];
    for (const f of list) if (!mates.includes(f)) mates.push(f);
    return list.length;
  },
  // They turn for home, the way one that is hit hard does: the fight drops what each was after at its next look,
  // flies them off and takes them away.
  // (the arsenal's own word for it when it has one, round 7; until then, as before, each is marked for home)
  // (`quiet`, round 8: the mission says so itself, so the fight adds no notice of its own and the pilot does not call "I am hit")
  friendsHome(quiet) { const c = game.combat; for (const f of mates) if (f.alive && !f.home) { if (c?.sendHome) c.sendHome(f, quiet ? { quiet: true } : undefined); else f.home = true; } },
  // what is wanted back if the mission is taken up again from a checkpoint: the ground targets still standing (where
  // they stand), the posts that were awake, and how the transports were doing
  keep: () => ({ yard: targets.some(e => e.alive && e.kind === 'dock'), post: targets.some(e => e.alive && e.kind === 'dome'), sites: targets.filter(e => e.alive && plots.has(e) && !plots.get(e).yard).map(e => ({ ...plots.get(e) })), awake: [...awake], convoy: drove?.keep() ?? null, chased, fort: hunt?.keep() ?? null, boat: boat?.keep() ?? null, job: job?.keep() ?? null }),
  extra: () => job?.rows?.() ?? null,
  // (a low run: the last part, when everything is awake)
  wake() { for (const e of targets) wakePost(plots.get(e)?.post); },
  // the flying fortress: what this part of the mission asks of it (it sinks, it opens, it launches drones)
  fort(o) { hunt?.ask(o); if (o.sink) game.scenery?.prepareSky?.(run?.mission.phases.at(-1).sky); },          // (the sky after the storm is worked out while it sinks)
  // the sky changes over the player's head (behind the pale veil: see veil())
  sky(name) { veil(name); },
  // the weather turns while he flies, over so many seconds, with nothing jumping (src/sky-change.js; behind the veil where the scenery cannot)
  turn(name, seconds) { const c = game.scenery?.changeSky; if (!c || c(name, seconds) === false) veil(name); },
  calm() { hunt?.calm?.(); },          // (the cruiser's escorts have stopped for her crew)
  notice(n) {
    if (n.toast) game.toast(n.pad && game.controls?.pad ? n.pad : n.toast, n.kind);          // (in the words of what he has in his hands)
    if (n.say) say(n.say, n.kind === 'bad' ? 7 : 6, n.wait ?? 0, n.ttl ?? 9);
    if (run?.lim.leaks) showLeaks();
  },
  objective(o) {
    put('goal', ui.goal, o.text);
    put('count', ui.count, o.left != null ? clock(o.left) : o.far != null ? (o.far > 0 ? km(o.far) : '') : o.total ? `${o.done}/${o.total}` : '');
    told = { text: o.text, done: o.done, total: o.total, at: marks };       // at: the places worth pointing at (see mark)
    mark(); tell();
  },
  // as free flight does between waves: missiles and flares topped up, and one hit's worth of damage mended
  resupply() {
    const P = game.combat.player;
    P.ammo = Math.max(P.ammo, 60); P.flares = Math.max(P.flares, 3);          // (the daily sortie's rule has the last word: holdRule)
    if (!P.dead) P.damage = Math.max(0, P.damage - 34);
  },
  end(r) { finish(run, r); },
};

// ---- a duel: the rival himself (src/mission-rivals.js). The fight's own named ace where it has them (spawnAce); else an ace
// with the rival's armour, turn and favourite trick.
let card = 0;          // seconds his name still stands on the screen
let rival = null, rivalSaid = 0, rivalPct = -1, rivalHit = false;       // the enemy he is, how far his words have got, the armour last shown, and whether he has crowed yet
function nameDown() { card = 0; ui.banner.hidden = true; ui.banner.classList.remove('intro'); wordsUp(false); }
function sendRival(g) {
  const c = game.combat, r = g.rival, at = { bearing: g.bearing, distance: g.distance, height: g.height, hold: g.hold };
  rival = c.spawnAce?.({ ...at, name: r.name, aircraft: r.aircraft, paint: rivalPaint(r.id).base, trick: r.trick, last: r.last, style: r.style, skill: 1 + 4 * r.skill, armour: Math.round(160 * r.tough), route: r.route, voice: r.id }) ?? null;
  if (!rival) {
    rival = c.spawn(1, { ...at, kind: 'ace', trick: r.trick })[0] ?? null;
    if (rival) {       // (his own copy of an ace's numbers: more flares that fool a missile, and quicker to fire, the better he is)
      rival.hp = rival.maxHp = Math.round(rival.maxHp * r.tough); rival.turn *= r.turn;
      if (rival.k) rival.k = { ...rival.k, spoof: 0.5 + 0.35 * r.skill, flareAt: 2600, fire: (rival.k.fire ?? 0.6) * (1.1 - 0.4 * r.skill) };
    }
  }
  if (!rival) return 0;
  // (An ace holds his fire until he is well off the player's nose, and fires only at what is nearly dead ahead: in a crowd that is
  // fair, but one against one he hardly ever fired at all: two missiles in three minutes at a pilot who could not fly. A rival needs
  // less: he can lock from 30 to 55 degrees off his own nose. What makes a missile fair, its warning and its time, is the fight's and stays.)
  rival.k.placed = 0; rival.k.fireCone = (30 + 25 * r.skill) * Math.PI / 180;
  rivalSaid = 0; rivalPct = -1; rivalHit = false;
  // his name across the sky for a moment, as a proving flight's opening words are shown
  ui.banner.firstChild.textContent = r.name; ui.banner.lastChild.textContent = `${airframeById(r.aircraft)?.name ?? 'Ace'} · one against one`;
  ui.banner.classList.remove('lost'); ui.banner.classList.add('intro'); ui.banner.hidden = false; card = 3.4; wordsUp(true);
  say(lineOf(r, 'in'), 6, 1.6, 10);
  return 1;
}
// His armour on the readout, and what he has to say as it goes.
const RIVAL_SAYS = ['', 'half', 'last'];
function rivalTick(dt) {
  if (card > 0 && (card -= dt) <= 0) nameDown();
  if (!rival) return;
  const left = rival.alive ? Math.max(0, rival.hp / rival.maxHp) : 0, pct = Math.ceil(left * 100);
  if (pct !== rivalPct) { rivalPct = pct; put('count', ui.count, `${pct}%`); }
  const now = rival.alive ? talk(left, rivalSaid) : rivalSaid;
  if (now > rivalSaid) { rivalSaid = now; say(lineOf(run.mission.rival, RIVAL_SAYS[now]), 5, 0.6, 6); }
}

// The Underquay (src/hideout.js): a ship building behind gates at the dead end of the gorge, with guns on the ledges and
// launchers and a radar on the rim. The guns are awake; what is on the rim sleeps, as on any low run, until the radar finds the jet.
function hideout(g) {
  const h = game.combat.spawnHideout?.({ gorge: game.scenery?.gorge, ...g.hideout });
  if (!h?.ship) return null;
  const add = (e, post) => { targets.push(e); plots.set(e, { kind: e.kind, post, yard: true }); if (post && watch && !awake.has(post)) sleep(e); if (post && e.kind === 'radar') dishes.push({ e, post, x: 0, z: 0, live: true, clear: false }); };
  if (g.soft) h.ship.hp = h.ship.maxHp = Math.round(h.ship.maxHp * g.soft);       // (the gates stand open ten seconds: a good run, or two)
  add(h.ship, null);
  for (const { p, e } of h.posts) if (e && e !== h.ship) add(e, p.rim ? 'falls' : null);
  return h.sites.filter(Boolean).map(e => e.kind);
}

// The station at Farwatch, where the fight has one (combat.spawnStation): its parts take the place of ours. All of it is one post,
// and it sleeps until a dome finds the jet or something of it is hit.
function station(g) {
  const h = game.combat.spawnStation?.({ ...g.station });
  const all = h && [h.domes, h.sites, h.targets, h.posts, h.slots, h.parts].filter(Array.isArray).flat().map(x => x?.e ?? x).filter((e, i, l) => e?.pos && e.alive && e.site && l.indexOf(e) === i);
  if (!all?.length) return null;
  for (const e of all) {
    if (g.soft && e.kind === 'dome') e.hp = e.maxHp = Math.round(e.maxHp * g.soft);       // (two missiles each: one good pass)
    if (g.guns && e.kind === 'gun') e.k = softSites[g.guns] ??= { ...e.k, gunHit: e.k.gunHit * g.guns, flakHit: e.k.flakHit * g.guns };
    targets.push(e); plots.set(e, { kind: e.kind, post: 'farwatch', yard: true });
    if (watch && !awake.has('farwatch')) sleep(e);
    if (SEES.has(e.kind)) dishes.push({ e, post: 'farwatch', x: 0, z: 0, live: true, clear: false });
  }
  return all.map(e => e.kind);
}
const SEES = new Set(['radar', 'dome']);       // what a low run's radars are

// Where a place of the mission's is from the player's nose: { bearing, distance } for the fight's spawn().
function fromNose(at, out) {
  const P = game.combat.player, dx = wrap(goal.x + at.x - P.pos.x), dz = wrap(goal.z + at.z - P.pos.z), F = P.fwd;
  out.bearing = Math.atan2(dx * -F.z + dz * F.x, dx * F.x + dz * F.z) * 180 / Math.PI; out.distance = Math.max(2500, Math.min(12000, Math.hypot(dx, dz)));
  return out;
}
// The two over the glacier: the fight's own pair where it has them, else two plain aces.
function sendPair(g) {
  const c = game.combat, at = { ...fromNose(g.from, {}), height: g.height, hold: g.hold };
  const list = c.spawnPair?.({ ...at, ...PAIR }) ?? c.spawn(2, { ...at, kind: 'ace' });
  duo.list = list; duo.left = list.length; duo.down = 0;
  if (list.length) { say('e14Hello', 5, 5, 9); say('e14Answer', 5, 5.5, 10); }
  return g.n;          // (never asked for twice: with a full sky one of them came, and one it is)
}
// Helicopters that fly up and down a stretch of the Long Sound.
function sendHelis(g) {
  const c = game.combat, P = c.player, { path, ...o } = g.helis, way = beat(path, P.pos.x + wrap(goal.x - P.pos.x), P.pos.z + wrap(goal.z - P.pos.z));
  if (c.spawnHelis) return c.spawnHelis({ ...o, x: way[0].x, z: way[0].z, path: way })?.length ?? 0;
  return c.spawn(g.n, { kind: 'drone', ...fromNose({ x: way[0].x - goal.x, z: way[0].z - goal.z }, {}), height: 300, hold: g.hold }).length;
}
// What the pair calls out, from the fight's news of them.
function pairSays(news, e, side) { if (run && !run.over && duo.list.includes(e)) say(pairLine(news, e.ace?.name, side), news === 'alone' ? 7 : 3, news === 'alone' ? 1.2 : 0, news === 'alone' ? 8 : 3, news === 'alone' ? 3 : 24); }

function knownKind(kind) {
  const k = game.arsenal?.kinds;
  if (!k || !kind) return false;
  return Array.isArray(k) ? k.some(x => x === kind || x?.id === kind || x?.kind === kind || x?.name === kind) : kind in k;
}

// A bomber arrives pointing at the player, as every enemy does, and would spend its first quarter of a minute
// wheeling round toward its goal. Turn it that way once, as it is sent in; from then on the fight flies it.
// (The one thing left here that sets a bomber's own numbers: it can go when spawn() points a heavy at its goal.)
function faceGoal(e, to) {
  const dx = to.x - e.pos.x, dz = to.z - e.pos.z, d = Math.hypot(dx, dz);
  if (d < 1 || !e.fwd?.set || !e.vel?.copy) return;
  e.cx = dx / d; e.cz = dz / d;
  e.fwd.set(e.cx, 0, e.cz); e.vel.copy(e.fwd).multiplyScalar(e.speed ?? 200);
}

// How many bombers are still on their way. The fight flies them to the goal and takes them out itself, shot down
// or through, with the news 'kill' or 'through' (below); this only drops any that went some other way.
function fliers() {
  for (let i = bombers.length - 1; i >= 0; i--) if (!bombers[i].alive || bombers[i].kind !== 'heavy') bombers.splice(i, 1);
  return bombers.length;
}
// A bomber has reached what it was sent to.
function onThrough(e) {
  if (!run || run.over) return;
  if (boat?.owns(e)) { boat.arrived(); leaked(); return; }          // (one of the submarine's, or what stands in for it)
  const i = bombers.indexOf(e);
  if (i < 0) return;
  bombers.splice(i, 1); job?.through?.(e);
  leaked();
}
function leaked() {
  game.sound?.beep?.(196, 0.35, 0.16, 'sawtooth');
  run.leak();
  if (run && !run.over) showLeaks();
}
// The cargo ships still under way. One that comes within reach of the goal has made it: it leaves the fight and
// counts against the player.
function convoy() {
  // (when the fight brings ships in itself and says 'arrive', this ring is only a backstop, a good way further in)
  // (so is a ship that has stopped about where it was sent: it has tied up, whether or not anyone said so)
  const own = honours(), ring = own ? goal.reach * 0.75 : goal.reach, berth = goal.reach + 600;
  for (let i = cargo.length - 1; i >= 0; i--) {
    const e = cargo[i], d2 = wrap(goal.x - e.pos.x) ** 2 + wrap(goal.z - e.pos.z) ** 2;
    if (e.alive && d2 > ring * ring && !(own && e.speed < 0.5 && d2 < berth * berth)) continue;
    cargo.splice(i, 1);
    if (!e.alive) continue;                  // (sunk: the 'kill' news has dealt with it)
    if (d2 <= ring * ring) game.combat.remove?.(e); else tied.push(e);       // (one that has tied up is left where the fight put it)
    leaked();
    if (!run || run.over) break;
    mark(); tell();
  }
  return cargo.length;
}
// The fight says a ship has reached the goal it was given: a cargo ship of ours is through. What becomes of the
// ship itself (it may tie up, or be taken away) is the fight's business.
function onArrive(a, b) {
  if (!run || run.over || !goal) return;
  // (the ship is looked for in the first two details, bare or as { ship }, since the news is new this round)
  const e = [a, b, a?.ship, b?.ship].find(x => x && cargo.includes(x));
  if (!e) return;
  cargo.splice(cargo.indexOf(e), 1);
  tied.push(e);
  leaked();
  if (run && !run.over) { mark(); tell(); }
}
// The ground targets still standing, and how many of each kind (for an objective such as "the radar first").
function standing() {
  const k = facts.kinds;
  for (const x in k) k[x] = 0;
  for (let i = targets.length - 1; i >= 0; i--) {
    const e = targets[i];
    if (!e.alive || !e.site) { targets.splice(i, 1); continue; }
    k[e.kind] = (k[e.kind] ?? 0) + 1;
  }
  return targets.length;
}
// Where a phase's `to` is, metres from the goal: the ship is where she has sailed to.
const _to = { x: 0, z: 0 };
function placeOf(to) {
  const s = to.ship && ship ? game.carrier?.pos : null;
  if (!s) return to;
  _to.x = wrap(s.x - goal.x); _to.z = wrap(s.z - goal.z); return _to;
}
// The places worth pointing at just now: the cargo ships under way, and where they are going. (The display marks
// the island base and every enemy jet by itself.)
function mark() {
  let n = 0;
  const ph = run?.mission.low ? run.mission.phases[Math.max(0, run.phase)] : null;
  if (ph) {        // a low run points at the next turn of the way in, then at the place itself
    const f = game.flight?.pos, near = v => f && Math.hypot(wrap(goal.x + v.x - f.x), wrap(goal.z + v.z - f.z)) < (v.near ?? 1500);
    // (in the gorge a mark he has gone past without touching is behind him: the next that is nearer takes its place)
    if (run.mission.gorge && ph.via && f) for (let i = Math.min(via + 2, ph.via.length); i > via; i--) { const d = v => Math.hypot(wrap(goal.x + v.x - f.x), wrap(goal.z + v.z - f.z)); if (d(ph.via[i] ?? ph.to) < d(ph.via[via])) { via = i; break; } }
    while (ph.via && via < ph.via.length && near(ph.via[via])) if (ph.via[++via]?.say) say(ph.via[via].say, 5, 0.5, 8);
    const to = ph.via?.[via] ?? ph.to, k = markPool[0], was = k.name;
    if (duo.left && ph.objective.type === 'pair') { const had = marks.length; marks.length = 0; return had > 0; }       // (they are marked by the display themselves)
    const at = placeOf(to);
    k.x = goal.x + at.x; k.y = to.y ?? 60; k.z = goal.z + at.z; k.name = to.name;
    marks[0] = k;
    const other = marks.length !== 1 || was !== k.name;
    marks.length = 1;
    return other;
  }
  if (job && !job.plain) return job.mark(marks, markPool, run?.phase ?? 0);
  if (boat) {      // the submarine: where she is, or where her bubbles are; then home
    const ph3 = run.mission.phases[Math.max(0, run.phase)], k = markPool[0], was = k.name + marks.length;
    if (ph3.to) { k.x = goal.x + ph3.to.x; k.y = 60; k.z = goal.z + ph3.to.z; k.name = ph3.to.name; }
    else { k.x = boat.at.x; k.y = boat.at.y; k.z = boat.at.z; k.name = boat.at.name; }
    marks[0] = k; marks.length = 1;
    if (!ph3.to) { const q = markPool[1]; q.x = goal.x; q.y = 40; q.z = goal.z; q.name = goal.name; marks[1] = q; marks.length = 2; }
    return was !== k.name + marks.length;
  }
  if (hunt) {      // the fortress: its echo, then the ship while it is some way off, then home
    const ph2 = run.mission.phases[Math.max(0, run.phase)], k = markPool[0], was = k.name + marks.length;
    if (ph2.to && goal.base) marks.length = 0;       // (the display marks the base by itself)
    else if (ph2.to) { k.x = goal.x + ph2.to.x; k.y = ph2.to.y ?? 60; k.z = goal.z + ph2.to.z; k.name = ph2.to.name; marks[0] = k; marks.length = 1; }
    else if (hunt.state === 'down' || (hunt.state !== 'hidden' && hunt.facts.dist < 2600)) marks.length = 0;       // (close to, its own marks say where it is)
    else { k.x = hunt.at.x; k.y = hunt.at.y; k.z = hunt.at.z; k.name = hunt.at.name; marks[0] = k; marks.length = 1; }
    return was !== k.name + marks.length;
  }
  for (let i = 0; i < cargo.length && n < markPool.length - 1; i++) {
    const e = cargo[i], k = markPool[n];
    if (!e.alive) continue;
    k.x = e.pos.x; k.y = e.pos.y; k.z = e.pos.z; k.name = 'Cargo ship';
    marks[n++] = k;
  }
  if (goal && !goal.base && (cargo.length || bombers.length || targets.length)) {       // (an island with targets on it is worth finding too)
    const k = markPool[n];
    k.x = goal.x; k.y = 0; k.z = goal.z; k.name = goal.name;
    marks[n++] = k;
  }
  const changed = marks.length !== n;
  marks.length = n;
  return changed;
}
// What the hunt says as it goes (src/mission-fortress.js).
const hunted = {
  echo(sharp) { if (!run || run.over) return; if (sharp) { game.toast?.('There, in the lightning', 'good'); say('m10Flash', 6, 0.4, 6, 40); } else game.sound?.beep?.(660, 0.05, 0.05); if (mark()) tell(); },
  found() { game.toast?.('Nightwharf: coming up out of the cloud', 'bad'); },
  under() { game.toast?.('Get out from under it', 'bad'); game.sound?.beep?.(196, 0.4, 0.16, 'sawtooth'); },
};
// And what is said while the Ironwake is stalked (src/mission-ironwake.js).
const stalked = {
  seen() { if (run?.phase === 0) run.spotted(); game.sound?.beep?.(196, 0.4, 0.16, 'sawtooth'); game.toast?.('Her radar has found you', 'bad'); game.combat?.cruiser?._say?.('fwArrive', 0.3, 6); game.combat?.cruiser?._say?.('fwCapt1', 5); },
  struck() { game.toast?.('She\'s awake now', 'info'); game.combat?.cruiser?._say?.('fwCapt1', 0.8); },
  blind() { if (run?.st?.pending.some(g => g.unless === 'radar')) game.toast?.('Her radar is gone: no more fighters', 'good'); },
};
// How sure her radar is, on the same line of the readout as a low run's: the height, and a bar.
function stalkTick() {
  const y = game.flight.agl ?? game.flight.pos.y;
  mood(run.mission.phases[Math.max(0, run.phase)]?.mood ?? hunt.mood);
  if (Math.floor(hunt.m * 5) > Math.floor((shown.sure ?? 0) * 5) && !hunt.awake) { game.sound?.beep?.(520 + 420 * hunt.m, 0.06, 0.1); if ((shown.sure ?? 0) < 0.2) game.toast?.('Her radar is on you: get into the cloud', 'bad'); }
  shown.sure = hunt.m;
  radarLine(y, hunt.m, hunt.clear === true && !hunt.awake, !hunt.awake && hunt.state === 'up');
}
// What Long Arms says as it goes (src/mission-longarms.js).
const boated = {
  fire() { game.sound?.beep?.(392, 0.2, 0.12, 'sawtooth'); },
};
// (what they draw of their own comes with their briefing: src/mission-show.js. A stand-in page has no scene to put it in)
const drawn = () => (game.jet?.scene ? behind('act2') : null);
// And what a mission of the second act may do (src/mission-act2.js).
const jobbed = {
  ship: () => (ship && game.carrier?.pos ? game.carrier : null), north: m => drawn()?.putNorth?.(m) ?? null, lamps: on => game.scenery?.north?.lamps?.(on), boss: () => game.boss, hunted, hunt: h => { hunt = h; },          // (hunt: a great ship of the class's own, counted as the Nightwharf is: src/mission-longnight.js)
  raft: (at, bare) => drawn()?.putRaft(at, bare) ?? null, beams: n => drawn()?.putLamps(n) ?? null, targets: () => targets, boost: () => game.flight?.boost ?? 0, beaten: () => RIVALS.filter(r => saved[r.id]?.cleared), leaked: () => leaked(), setOff: (...a) => setOff(...a), say: (...a) => say(...a), unsay: key => game.sound?.unsay?.(key) ?? false,
  toast: (t, k) => game.toast?.(t, k), beep: (hz, s, g, shape) => game.sound?.beep?.(hz, s, g, shape), harbour: () => game.scenery?.harbour, base: () => game.scenery?.base, scenery: () => game.scenery, wrap, noLeaks: () => { ui.leakBox.hidden = true; },
  narrow: () => globalThis.innerWidth < globalThis.innerHeight, bolt: (x, y, z) => game.scenery?.storm?.strikeOn?.(x, y, z), convoy: () => drove, rival: () => rival, level: (x, z) => (game.scenery?.heightAt ? levelSpot(game.scenery.heightAt, x, z, 420, {}) : null), boom: (pos, gain, name = 'bigBoom') => game.sound?.play?.(name, { pos, gain, ref: 1800 }),
};
// The storm breaks: the page goes pale for a moment, as when a jet comes out of cloud into the sun, the sky is changed
// behind it, and the paleness lifts. (One element the browser fades by itself; nothing is drawn by us.)
let veiled = 0, clearing = null;       // seconds since it went up, and the sky to come (null: none up)
function veil(name) { clearing = name; veiled = 0; if (ui.veil) { ui.veil.hidden = false; void ui.veil.offsetWidth; ui.veil.classList.add('up'); } }
function unveil() { clearing = null; if (ui.veil) { ui.veil.classList.remove('up'); ui.veil.hidden = true; } }
function veilTick(dt) {
  const was = veiled; veiled += dt;
  if (was < 1.5 && veiled >= 1.5) { game.scenery?.setSky?.(clearing); ui.veil?.classList.remove('up'); }
  if (veiled > 5) unveil();
}
// Tell the rest of the game what the objective is and where to look (again every so often while things move).
function tell() { tellT = 0; if (told) emit('mission:objective', told); }
function showLeaks() { put('leaks', ui.leaks, `${run.leaks}/${run.lim.leaks}`); ui.leakBox.classList.toggle('late', run.leaks >= run.lim.leaks - 1); }

let via = 0;               // on a low run, the next turn of the way in (this phase's `via`)
// ---------------------------------------------------------------- a low run (src/mission-low.js)
// Wake a post: its guns and missile sites get their reach back, and its radar has done its work.
function wakePost(post) {
  if (!watch || post == null || awake.has(post)) return false;
  awake.add(post);
  for (const e of targets) if (plots.get(e)?.post === post) wake(e);
  return true;
}
// The clear line from a radar's dish to the jet (land in the way hides it).
const _dish = { x: 0, y: 0, z: 0 };
function clearLine(r) {
  const c = game.combat, e = r.e;
  _dish.x = e.pos.x; _dish.y = (e.base ?? 0) + 30; _dish.z = e.pos.z;
  return !c.landBetween?.(_dish, c.player.pos);
}
let beamT = 0;             // seconds until "in the beam" may be said again
let nearly = false, nameT = 0;       // a radar nearly had the jet; seconds until the names on the display are shared out again
// The music for the part being flown ('low', 'boss'; null: the usual), where the sound has moods. Said only when it changes.
let moodNow = null;
function mood(m) { if (m === moodNow) return; moodNow = m; game.sound?.setMood?.(m); }
function lowTick(dt) {
  const f = game.flight, P = game.combat.player, y = f.agl ?? f.pos.y;
  if (P.dead) watch.rest = Math.max(watch.rest, 10);
  for (const r of dishes) { r.live = r.e.alive && SEES.has(r.e.kind) && !awake.has(r.post); r.x = r.e.pos.x - f.pos.x; r.z = r.e.pos.z - f.pos.z; }
  for (const e of targets) if (e.hp < e.maxHp) { const p = plots.get(e)?.post; if (wakePost(p)) io.notice({ kind: 'bad', toast: 'That woke them: guns ahead' }); }
  const was = watch.m, by = watch.update(dt, y, dishes), calls = run.mission.calls ?? {};
  beamT -= dt;
  mood(run.mission.phases[Math.max(0, run.phase)]?.mood ?? (awake.size ? null : 'low'));                         // (the quiet music while nobody has found him)
  if ((nameT -= dt) <= 0) { nameT = 0.5; nameNear(); for (const e of targets) if (plots.get(e)?.beside) e.plain = true; }       // (three tanks side by side want one name)
  if (by) {
    wakePost(by.post);
    run.spotted();
    game.sound?.beep?.(196, 0.4, 0.16, 'sawtooth');
    io.notice({ kind: 'bad', toast: 'Seen: their guns are awake', say: run.mission.calls?.seen });
    const ch = run.mission.low.chase;
    if (ch && chased < (ch.most ?? 2)) { io.spawn({ ...ch, bearing: ch.bearings[chased % ch.bearings.length] }); chased++; }
  } else if (watch.in && watch.m > 0.08) {
    if (beamT <= 0) { beamT = 9; game.toast?.(watch.above ? `Radar has you: get under ${watch.b.high} m` : 'In a radar beam: get out of the ring', 'bad'); say(watch.above ? calls.high : calls.beam, 5, 0.3, 4); nearly = true; }
    if (Math.floor(watch.m * 5) > Math.floor(was * 5)) game.sound?.beep?.(520 + 420 * watch.m, 0.06, 0.1);        // (it rises as they make up their minds)
    if (watch.m > 0.45) nearly = true;
  } else if (nearly && !watch.in && watch.m < 0.3) { nearly = false; if (was > 0 && !awake.size) say(calls.missed, 4, 0.5, 5); }        // (that was close: an enemy wonders what went by)
  radarLine(y, watch.m, watch.above, dishes.some(r => r.live));
}
// Height and how sure they are, on the readout: written when the ten metres, or the twentieth, change.
function radarLine(y, sure, above, live) {
  const m = Math.round(Math.min(y, 9990) / 10) * 10, lvl = Math.round(sure * 20);
  above = above && live;          // (red only while there is a radar left to be seen by: not all the way home)
  if (m !== shown.high) { shown.high = m; ui.lowHigh.textContent = `${m} m`; }
  if (above !== shown.above) { shown.above = above; ui.low.classList.toggle('late', above); }
  if (live !== shown.live) { shown.live = live; ui.lowBar.hidden = ui.lowWord.hidden = !live; }
  if (lvl !== shown.beam) { shown.beam = lvl; if (ui.lowFill?.style) ui.lowFill.style.transform = `scaleX(${lvl / 20})`; ui.lowBar.classList.toggle('late', lvl > 11 && !job?.good); }
}
// The rings on the round radar at the foot of the display: how close each radar that is still asleep can see a jet
// flying low. (Laid out as src/arsenal.js does it for friends; nothing is drawn from the cockpit, which has its own.)
function drawBeams(hud) {
  const E = watch ? null : job?.eyes; if ((!watch && (!E || E.off)) || !run || run.over || hud.view === 'cockpit' || hud.mapUp) return;          // (eyes: who looks out over the trees in the fourth act, src/unseen.js)
  const g = hud.g, w = hud.w, h = hud.h, fl = game.flight;
  const rr = Math.min(42, h * 0.11), tall = h > w, rx = tall ? w - rr - 18 : w / 2, ry = tall ? 92 + rr : h - rr - 16;
  const fx = -Math.sin(fl.heading), fz = -Math.cos(fl.heading), reach = hud.radar?.range ?? 9000, s = rr / reach;
  let any = false;
  for (const r of E?.eyes ?? dishes) {
    if (E) { r.live = r.on; r.x1 = r.wx - fl.pos.x; r.z1 = r.wz - fl.pos.z; } const rx1 = E ? r.x1 : r.x, rz1 = E ? r.z1 : r.z, sees = E ? r.reach : watch?.b.reach ?? BEAM.reach;
    if (!r.live || Math.hypot(rx1, rz1) > reach + sees) continue;
    if (!any) { any = true; g.save(); g.beginPath(); g.arc(rx, ry, rr, 0, 7); g.clip(); }
    const x = rx + (rx1 * -fz + rz1 * fx) * s, y = ry - (rx1 * fx + rz1 * fz) * s;
    g.beginPath(); g.arc(x, y, sees * s, 0, 7);
    g.fillStyle = (E ? E.by : watch.in) === r ? 'rgba(255,92,70,.5)' : 'rgba(255,92,70,.2)'; g.fill();
    g.strokeStyle = 'rgba(255,120,90,.9)'; g.lineWidth = 1; g.stroke();
  }
  if (any) g.restore();
}

// The place this mission is about, and where the player starts from: out to sea, pointing at it. The place is the
// scenery's base when the mission names the island the base is on, or else the middle of the island named.
function place(m, back = null) {
  job?.release?.(); job = null; drove = null; watch = null; hunt = null; boat = null; rival = null; duo.list = []; duo.left = duo.down = 0; dishes.length = 0; plots.clear(); awake.clear(); chased = 0; shown.sure = 0; via = 0; beamT = 0; nearly = false;
  goal = null; bombers.length = 0; cargo.length = 0; targets.length = 0; marks.length = 0; mates.length = 0;
  if (!m.goal) return;
  const b = game.scenery?.base, isle = game.scenery?.islands?.find?.(i => i.name === m.goal.island);
  const based = !!b && Number.isFinite(b.x) && Number.isFinite(b.z) && (b.island ?? 'Harrow') === m.goal.island;
  const town = m.goal.town ? game.scenery?.towns?.find?.(t => t.name === m.goal.town.name) ?? m.goal.town : null;         // (a mission may be about the island's town)
  const at = town ?? (based ? b : isle ?? HARROW);
  goal = { x: at.x, z: at.z, reach: m.goal.reach ?? 2500, name: town ? m.goal.town.name : m.goal.island, base: based && !town };
  const f = game.flight, out = m.start?.out;
  // the ship he sets out from, or comes home to; and the film as the flight begins goes from her deck
  if (m.ship) {
    const S = m.ship;
    ship = !!game.carrier?.place; game.carrier?.place?.({ x: goal.x + S.x, z: goal.z + S.z, heading: Math.atan2(-(S.toward.x - S.x), -(S.toward.z - S.z)), speed: S.speed });
    if (ship && game.takeoff) game.takeoff.from = m.from ?? null;
  }
  if (m.low) { watch = new Watch(clearLine, levelNow(), m.low.beam); watch.rest = 3; }
  // the transports set out from the start of their line (or from where they had got to), and the player beside them
  if (m.convoy && f) {
    const was = back?.keep?.convoy ?? null, L = new Line(m.convoy, goal, was?.along ?? 0), p = L.place(0, -2300, spot);       // (well behind and a little above, so all three are in front of him as it begins)
    setOff(p.x - L.uz * 120, m.convoy.height + 160, p.z + L.ux * 120, L.ux, L.uz);
    drove = new Convoy(game.combat, f, m.convoy, goal, was);
    return;
  }
  // the fortress: out in the storm; taken up again, five kilometres off the ship and a little above it
  if (m.fort && f) {
    const k = back?.keep?.fort ?? null;
    if (k && !k.down) { const s = Math.sin(k.heading + 0.7), c = Math.cos(k.heading + 0.7); setOff(goal.x + k.x + s * 5000, Math.max(k.y + 350, 900), goal.z + k.z + c * 5000, -s, -c); }
    else { const a = m.start.at; setOff(goal.x + a.x, a.y, goal.z + a.z, a.toward.x - a.x, a.toward.z - a.z); }
    game.combat.player.pos.copy?.(f.pos);
    hunt = new Hunt(game.combat, m.fort, goal, hunted, k);
    return;
  }
  // the Ironwake: far out under the cloud; taken up again, five kilometres off her
  if (m.cruiser && f) {
    const k = back?.keep?.fort ?? null, a = m.start.at;
    if (k && !k.down) { const s = Math.sin(k.heading + 2.4), c = Math.cos(k.heading + 2.4); setOff(goal.x + k.x + s * 5000, 1300, goal.z + k.z + c * 5000, -s, -c); }
    else if (k) setOff(goal.x + m.cruiser.route[0].x, 900, goal.z + m.cruiser.route[0].z, -m.cruiser.route[0].x, -m.cruiser.route[0].z);
    else setOff(goal.x + a.x, a.y, goal.z + a.z, a.toward.x - a.x, a.toward.z - a.z);
    game.combat.player.pos.copy?.(f.pos);
    hunt = new Stalk(game.combat, m.cruiser, goal, levelNow(), stalked, k);
    return;
  }
  // somewhere of its own to start from (or to take the mission up again): metres from the goal, pointing at `toward`
  const own = back ? m.phases[back.phase].at ?? m.start?.at : m.start?.at;
  if (own && f) {
    const sun = m.rival?.sun ? game.atmo?.sunDir : null;       // (one who comes out of the sun: the jet is pointed at it)
    setOff(goal.x + own.x, own.y, goal.z + own.z, sun ? sun.x : own.toward.x - own.x, sun ? sun.z : own.toward.z - own.z);
    if (JOBS[m.id]) { game.combat.player.pos.copy?.(f.pos); job = new JOBS[m.id](game.combat, m, goal, jobbed, back?.keep?.job ?? null); game.combat.player.pos.copy?.(f.pos); }
    if (m.boat) { game.combat.player.pos.copy?.(f.pos); boat = new Boat(game.combat, m.boat, goal, boated, back?.keep?.boat ?? null); }
    return;
  }
  if (!out || !f) return;
  const ux = -0.727, uz = 0.686;                           // (the side of Harrow the title screen's flight is on)
  f.pos.set(goal.x + ux * out, 3000, goal.z + uz * out);
  f.heading = Math.atan2(ux, uz);                          // forward is back along (ux, uz); heading is atan2(-forward.x, -forward.z)
  f.levelOut();
  if (game.rig) game.rig.started = false;                  // the camera goes with it at once
  if (game.world) game.world.reset = true;
}

// Put the jet somewhere, level, pointing along (dx, dz).
function setOff(x, y, z, dx, dz) {
  const f = game.flight;
  f.pos.set(x, y, z); f.heading = Math.atan2(-dx, -dz); f.levelOut(); f.speed = Math.max(f.speed ?? 0, START_SPEED);
  if (game.rig) game.rig.started = false;
  if (game.world) game.world.reset = true;
}

// ---------------------------------------------------------------- proving flights
// Fly the proving flight of the aircraft being flown (its own course, or the built one nearest it; or the course
// named), at once: the hangar's button on an
// aircraft calls this, and so does "Fly" on the proving card. False if a sortie is under way or none is built.
function prove(kind, keep = false) {
  const k = kind ? built(kind) : fliesFor(game.progress?.airframe);
  if (game.started || !k) return false;
  hush();
  // (asked for from the hangar: it steps aside, and the cards after the flight lead back to it. `keep`: flown
  // from a card, which already knows where it was opened from)
  if (game.hangar?.isOpen) { from = 'hangar'; game.hangar.close?.(); } else if (!keep) from = null;
  away = null;
  ui.panel.hidden = true;
  game.scenery?.setSky?.(COURSES[k].sky);
  game.begin({ mode: 'proving', course: k });
  return true;
}
// The rings in the world, made when first wanted and only where there is a world to draw them in.
function ringsUp() {
  if (!rings && game.jet?.scene?.add) { rings = new Gates(); game.jet.scene.add(rings.mesh); }
  return rings;
}
const secs = t => `${(+t).toFixed(1)} s`;
const START_SPEED = 280;        // metres a second at the start of every proving flight, whatever was flown before
function beginCourse(k) {
  const f = game.flight;
  lap = new CourseRun(COURSES[built(k)], levelNow());
  const c = lap.course;
  result = null; proved = null; moment = 0; told = null; goal = null; marks.length = 0;
  // every flight of a course begins the same way: the same place, the same heading, the same speed
  if (f) { f.pos.set(c.start.x, c.start.y, c.start.z); f.heading = c.start.heading; f.levelOut(); f.speed = START_SPEED; f.boost = 0; }
  if (game.rig) game.rig.started = false;
  if (game.world) game.world.reset = true;
  shown.goal = shown.count = shown.clock = shown.score = shown.leaks = null; shown.sec = -1;
  put('goal', ui.goal, c.goal); put('clock', ui.clock, '0:00'); put('score', ui.score, '0');
  ui.leakBox.hidden = true; ui.clockLabel.textContent = 'Time';
  ui.objective.classList.remove('late'); ui.objective.hidden = false; ui.panel.hidden = true; ui.restart.hidden = false;
  if (ui.enemiesRow) ui.enemiesRow.hidden = true;
  // what the course asks, in the middle of the screen for the run-in (the clock has not started)
  ui.banner.firstChild.textContent = c.name;
  ui.banner.lastChild.textContent = `${total(c)} ${aims(c) ? 'targets' : 'gates'}${c.bank ? ' · on your side' : ''} · gold ${secs(c.medals.gold)}${c.levels && lap.level !== 'normal' ? ' on ' + levelWord(lap.level) : ''}`;
  // (set lower and smaller than the words at the end, so the first ring ahead is not hidden behind them)
  ui.banner.classList.remove('lost'); ui.banner.classList.add('intro'); ui.banner.hidden = false;
  intro = 5; wordsUp(true);
  if (f && c.gates.length) ringsUp()?.show(c, f.pos, 0);
  // a course of targets: they are stood on its island the way a mission's are, and the island is what is pointed at
  unname(); targets.length = 0; hurt = 0; hurtWas = 0; spare = null;
  if (aims(c)) goal = { x: c.at.x, z: c.at.z, reach: 0, name: c.at.name, base: false };
  if (c.sites) io.sites({ sites: c.sites });
  // (ships of a course lie at anchor where its data puts them: the fight's own ships, with no way on)
  if (c.ships) for (const e of game.combat?.spawnShips?.(c.ships.map(s => ({ kind: s.kind, x: c.at.x + s.x, z: c.at.z + s.z, heading: s.heading ?? 0, speed: 0 }))) ?? []) if (e) targets.push(e);
  lent = c.arms ? game.combat?.special?.id ?? null : null;
  if (c.arms) gunsOnly();
  if (aims(c)) nameNear();
  gate();
}
// (round 8) The names of a course's targets lay on top of each other from far off, eighteen of them on the range.
// Only the nearest three carry a name on the display, the rest a plain box, until each is within reach. (`plain`
// is read by the arsenal's display; the target that is chosen is always named.)
const NAMED_REACH = 2500;       // metres: about where a missile can be sent after it
function nameNear() {
  const P = game.flight?.pos;
  if (!P) return;
  let a = Infinity, b = Infinity, c = Infinity;       // the three shortest distances
  for (const e of targets) {
    const d = e.far = Math.hypot(wrap(e.pos.x - P.x), wrap(e.pos.z - P.z));
    if (d < a) { c = b; b = a; a = d; } else if (d < b) { c = b; b = d; } else if (d < c) c = d;
  }
  const out = Math.max(c, NAMED_REACH);
  for (const e of targets) e.plain = e.far > out;
}
// (the mark is taken off again before a target is forgotten: the fight uses its places again)
function unname() { for (const e of targets) e.plain = false; }
// (round 8) While the opening words are up, notices wait: the two share the top of the screen and one lay over the
// other. `m-words` on the page hides the notice (index.html, zone: missions); one asked for meanwhile is shown,
// from its beginning, as the words come down.
let held = false;
function wordsUp(on) {
  const d = typeof document !== 'undefined' ? document : null, t = game.ui?.toast;
  d?.body?.classList?.toggle('m-words', !!on);
  if (!on && held && t?.classList) { t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); }
  held = false;
}
function wordsDown() { intro = 0; ui.banner.hidden = true; ui.banner.classList.remove('intro'); wordsUp(false); }
const levelWord = l => LEVELS[l]?.name ?? 'this level';
// A course flown with the gun and rockets only (`arms: 'guns'`): no missiles on the rails, and the rockets brought
// up as the weapon the trigger fires, lent for the flight whether or not the player has bought them. Looked at
// every frame of the flight, so nothing that re-arms the jet on the way (being shot down, say) hands the missiles back.
let lent = null;           // the special weapon carried before such a flight, to put back after it
let spare = null;          // the missiles left on a course flown with one load (`once`)
function gunsOnly() {
  const c = game.combat, P = c?.player;
  if (!P) return;
  if (P.ammo > 0) P.ammo = 0;
  if (c.special?.id !== 'cinder') c.setSpecial?.('cinder');
  if (c.weapon !== 'special') c.setWeapon?.('special');
}
// The daily sortie's rule, held to every frame: the gun and rockets alone; no flares; one load of missiles.
function holdRule(rule) {
  const P = game.combat.player;
  if (rule === 'guns') gunsOnly();
  else if (rule === 'noflares') { if (P.flares > 0) P.flares = 0; }
  else if (rule === 'load') { spare = Math.min(spare ?? Infinity, P.ammo); if (P.ammo > spare) P.ammo = spare; }
}
// The next gate: counted on the readout, and marked for the display the way a mission marks a place.
function gate() {
  const c = lap.course, g = c.gates[lap.next];
  put('count', ui.count, `${lap.next}/${total(c)}`);
  marks.length = 0;
  if (g && !lap.over) { const k = markPool[0]; k.x = g[0]; k.y = g[1]; k.z = g[2]; k.name = `Gate ${lap.next + 1}`; marks[0] = k; }
  else if (aims(c) && !lap.over) { const k = markPool[0]; k.x = c.at.x; k.y = 0; k.z = c.at.z; k.name = c.at.name; marks[0] = k; }
  emit('mission:objective', { text: c.goal, done: lap.next, total: total(c), at: marks });
}
function courseTick(dt) {
  if (lap.over) { if ((moment -= dt) <= 0) game.end(); return; }
  const before = lap.next, f = game.flight;
  if (lap.course.arms) gunsOnly();
  // one load of missiles for the whole of such a course (`once`): being shot down does not hang new ones on the
  // rails. (The first second is the arsenal's, to arm the jet; nothing is in reach to fire at that soon.)
  if (lap.course.once) { const P = game.combat?.player; if (P) { if (spare == null || lap.time < 1 || P.ammo < spare) spare = P.ammo; else if (P.ammo > spare) P.ammo = spare; } }
  // (the opening words go at the first gate; on a course of targets, whose clock runs from the start, after their five seconds)
  if (intro > 0 && ((intro -= dt) <= 0 || (lap.started && !aims(lap.course)))) wordsDown();
  if (aims(lap.course)) nameNear();
  // (damage taken is added up as it comes: the fight starts the count again each time the jet is shot down)
  const dmg = aims(lap.course) ? game.combat?.player?.damage ?? 0 : 0;
  if (dmg > hurtWas) hurt += dmg - hurtWas;
  hurtWas = dmg;
  lap.update(dt, f.pos, f.bank ?? 0, aims(lap.course) ? aims(lap.course) - targets.length : 0, hurt);
  const sec = Math.floor(lap.time);
  if (sec !== shown.sec) { shown.sec = sec; put('clock', ui.clock, clock(sec)); }
  if (lap.next !== before) {
    // (the recorded chime `gate`, or the low buzz `gateFlat` for a gate flown too flat; where the sound has
    // neither to play, two short notes or one low one stand in)
    if (lap.flat) { if (!game.sound?.play?.('gateFlat')) game.sound?.beep?.(300, 0.16, 0.14, 'sawtooth'); game.toast?.(`Too flat: ${lap.course.penalty} seconds added`, 'bad'); }
    else if (!game.sound?.play?.('gate')) { game.sound?.beep?.(880, 0.07, 0.12); game.sound?.beep?.(1320, 0.1, 0.1); }
    if (lap.course.gates.length) rings?.show(lap.course, f.pos, lap.next);
    if (intro > 0) wordsDown();
    gate();
  } else if (rings && f.shift?.lengthSq?.() > 0) rings.show(lap.course, f.pos, lap.next);        // the world wrapped round the jet
  if (!lap.over) return;
  // over: keep the quickest time for this aircraft, say how it went, and hold the moment before the end card
  const r = lap.result, c = lap.course, flown = game.progress?.airframe, jet = flown?.id ?? null;
  // (a course that is different at each level keeps a best time for each: keyFor)
  const key = keyFor(COURSES[c.id], lap.level);
  let fresh = false, best = jet ? readProving(game.store.get(PROVE, ''))[jet]?.[key] ?? null : null;
  if (r.won && jet) { const next = mergeProving(readProving(game.store.get(PROVE, '')), jet, key, r.time); fresh = next.fresh; best = next[jet][key]; game.store.set(PROVE, JSON.stringify(next)); }
  proved = { course: c.id, ...r, fresh, best, jet, name: flown?.short ?? flown?.name ?? null };
  gate();
  rings?.hide();
  if (intro > 0) wordsDown();
  ui.banner.firstChild.textContent = r.won ? 'Course complete' : 'Out of time';
  ui.banner.lastChild.textContent = r.won ? `${c.name} · ${secs(r.time)}${r.medal ? ' · ' + r.medal : ''}${fresh ? ' · new best' : ''}` : `${r.gates} of ${total(c)} ${aims(c) ? 'targets' : 'gates'}`;
  ui.banner.classList.toggle('lost', !r.won); ui.banner.classList.remove('intro');
  ui.banner.hidden = false;
  moment = 2.6;
  game.sound?.sting?.(r.won ? 'win' : 'lose');
  say(!r.won ? 'pLate' : r.medal === 'Gold' ? 'pGold' : 'pDone', 8, 0.4, 6);       // (Sundial's word on it: shown as words until recorded)
  emit('proving:end', { course: c.id, won: r.won, time: r.time, medal: r.medal, gates: r.gates, faults: r.faults, added: r.added, jet, level: lap.level });
}

// ---- the proving card: before a flight it says what the course asks; after one, how it went
// (one sheet for both: `done` is the flight just flown, or nothing for the card before a flight)
function showProve(kind, done = null) {
  const flown = game.progress?.airframe, mine = courseFor(flown), k = kind ?? carded ? built(kind ?? carded) : fliesFor(flown);
  if (!k) return false;
  // (at the level that is set, or the one the flight just flown went by)
  const lv = done?.level ?? levelNow(), c = forLevel(COURSES[k], lv), who = flown?.short ?? flown?.name ?? null, best = flown?.id ? readProving(game.store.get(PROVE, ''))[flown.id]?.[keyFor(COURSES[k], lv)] ?? null : null;
  carded = k;
  ui.pvSub.textContent = `Proving flight${who ? ' · ' + who : ''}`;
  ui.pvName.textContent = !done ? c.name : done.won ? 'Course complete' : 'Out of time';
  ui.pvName.classList.toggle('lost', !!done && !done.won);
  ui.pvResult.hidden = !done;
  ui.pvWords.textContent = '';
  if (done) {
    // the end card: the time, the medal, this aircraft's best, and what the next medal takes
    const up = done.won ? nextMedal(c, done.time) : null;
    ui.pvTime.textContent = done.won ? done.time.toFixed(1) : '–';
    const things = aims(c) ? 'targets' : 'gates';
    ui.pvMedal.textContent = !done.won ? `${done.gates} of ${total(c)} ${things}` : done.medal ? `${done.medal} medal` : 'No medal';
    ui.pvBest.textContent = !done.won ? (best ? `${who ?? 'Best'}: ${secs(best)}` : '') : done.fresh ? `A new best${who ? ' for the ' + who : ''}` : best && best < done.time ? `${who ? who + "'s best" : 'Best'}: ${secs(best)}` : `${who ? 'The ' + who + "'s first time here" : 'A first time'}`;
    ui.pvWords.append(el('p', 'sub', c.name));
    if (done.faults) ui.pvWords.append(el('p', '', `${done.faults} ${done.faults === 1 ? 'gate' : 'gates'} flown too flat: ${done.faults * (c.penalty ?? 0)} seconds added.`));
    if (done.added > 0) ui.pvWords.append(el('p', '', `Damage taken added ${secs(done.added)}.`));
    ui.pvWords.append(el('p', '', !done.won ? `Out of time after ${done.gates} of ${total(c)} ${things}. The clock allows ${c.limit} seconds.` : up ? `${up.name} takes ${secs(up.time)}: ${secs(done.time - up.time)} to find.` : 'Gold. Nothing quicker to prove here.'));
  } else {
    ui.pvWords.append(el('p', '', c.blurb), ...asks(c).map(t => el('p', '', t)));
  }
  ui.pvNote.textContent = !who ? '' : k === mine ? `This is the ${who}'s own course: it's built for it.` : `The ${who}'s own course is the ${COURSES[mine].name}${isBuilt(mine) ? '' : ' (not built yet)'}.`;
  // a course that is different at each level says which one these medal times are for
  if (c.levels) ui.pvNote.textContent += `${ui.pvNote.textContent ? ' ' : ''}These are the medal times for ${levelWord(lv)}.`;
  ui.pvNote.hidden = !who;
  // the medal times, with the ones this aircraft holds
  ui.pvTable.textContent = '';
  for (const [name, t] of [['Gold', c.medals.gold], ['Silver', c.medals.silver], ['Bronze', c.medals.bronze]]) ui.pvTable.append(el('span', '', name), el('span', '', secs(t)), el('span', '', best != null && best <= t ? 'Earned' : ''));
  ui.pvTable.append(el('span', 'sum', who ? `${who}'s best` : 'Best'), el('span', 'sum', ''), el('span', 'sum', best != null ? secs(best) : 'None'));
  // the four courses: this aircraft's own is marked, one not built yet cannot be picked
  ui.pvPicks.textContent = '';
  for (const id of ORDER) {
    const o = COURSES[id], b = el('button', '', o.name), t = flown?.id ? readProving(game.store.get(PROVE, ''))[flown.id]?.[keyFor(COURSES[id], lv)] : null;
    b.dataset.course = id; b.disabled = !isBuilt(id); b.setAttribute('aria-pressed', String(id === k));
    b.append(el('i', id === mine ? 'mine' : '', !isBuilt(id) ? 'Not built yet' : t != null ? `${medalFor(forLevel(o, lv), t) ?? 'No medal'} · ${secs(t)}` : id === mine ? 'Its own course' : 'Not flown'));
    ui.pvPicks.append(b);
  }
  ui.pvBack.textContent = from === 'hangar' && game.hangar?.open ? 'Hangar' : done ? 'Proving flights' : 'Missions';
  ui.pvFly.textContent = done ? 'Fly again' : 'Fly';
  ui.pvFly.dataset.done = done ? '1' : '';
  open('prove', ui.pvFly);
  return true;
}
// The mission list as any one aircraft has flown it, for whoever asks (the hangar's page for an aircraft): the
// list's rows (see listFor in mission-logic.js), each with `mine`: that aircraft's own rank, quickest win and score
// on it, or null if it has not cleared it. On the list itself, `proving`: one entry for each built course with that
// aircraft's time and medal ({ id, name, own, time, medal, gold, silver, bronze }; time and medal null if not flown),
// `own`: the id of the course that is the aircraft's own, and `aircraft`: its id. Given an id or an aircraft.
function rowsFor(id) {
  const a = id && typeof id === 'object' ? id : airframeById(id) ?? null, jet = a?.id ?? (typeof id === 'string' ? id : null);
  const rows = rowsOf(jet), best = (jet && readProving(game.store.get(PROVE, ''))[jet]) || {}, own = a ? courseFor(a) : null;
  rows.aircraft = jet; rows.own = own;
  rows.proving = ORDER.filter(isBuilt).map(k => { const c = COURSES[k], t = best[k] > 0 ? best[k] : null; return { id: k, name: c.name, own: k === own, time: t, medal: t != null ? medalFor(c, t) : null, gold: c.medals.gold, silver: c.medals.silver, bronze: c.medals.bronze }; });
  return rows;
}
// The proving card, from anywhere (the mission list's row; the hangar may use it too). False while flying.
function openProving(kind) {
  if (game.started) return false;
  from = game.hangar?.isOpen ? 'hangar' : null;
  if (game.hangar?.isOpen) game.hangar.close?.();
  return showProve(kind ?? fliesFor(game.progress?.airframe));
}

function onBegin(opts) {
  if (opts?.mode === 'proving') return beginCourse(opts.course);
  if (opts?.mode !== 'mission') return;
  const m = byId(opts.mission) ?? MISSIONS[0];
  medals.length = 0; result = null; moment = 0; homing = false; told = null; tellT = 0;
  const back = opts.from?.id === m.id && opts.from.phase < m.phases.length ? opts.from : null;       // (a checkpoint to take it up from)
  tries[m.id] = (tries[m.id] ?? 0) + 1;
  place(m, back); if (JOBS[m.id] && !job) { game.combat.player.pos.copy?.(game.flight.pos); job = new JOBS[m.id](game.combat, m, goal, jobbed, back?.keep?.job ?? null); }
  run = new MissionRun(m, io, levelNow(), back);
  if (drove && !back) run.wards = drove.total;
  if (back) { say('mAgain', 6, 0.5, 6); for (const p of back.keep?.awake ?? []) awake.add(p); chased = back.keep?.chased ?? 0; if (back.keep?.yard) io.sites({ hideout: m.phases[0].groups[0].hideout, soft: m.phases[0].groups[0].soft, sites: back.keep.sites.map(t => ({ ...t, with: true })) }); else if (back.keep?.post) io.sites(m.phases[0].groups.find(g => g.station)); else if (back.keep?.sites?.length) io.sites({ sites: back.keep.sites }); }
  shown.goal = shown.count = shown.clock = shown.score = shown.leaks = null; shown.sec = shown.kills = -1; shown.high = shown.above = shown.live = shown.beam = shown.word = null;
  if (m.daily) { spare = null; lent = m.daily.rule === 'guns' ? game.combat.special?.id ?? null : null; }
  put('goal', ui.goal, 'Stand by'); put('count', ui.count, '');
  ui.leakBox.hidden = !run.lim.leaks && !drove; ui.leakBox.classList.remove('late');
  if (ui.leakLabel) ui.leakLabel.textContent = drove ? 'Transports' : leakWords(m).row;
  if (drove) showWards();
  if (ui.low) ui.low.hidden = !watch && !m.cruiser && !m.bar; { const more = (ui.low && !ui.low.hidden ? 1 : 0) + (ui.leakBox && !ui.leakBox.hidden ? 1 : 0), L = document.body?.classList; L?.toggle?.('thirdrow', more > 0); L?.toggle?.('fourthrow', more > 1); }          // (a third row at the top, or a fourth: the notices go under it, index.html)
  if (ui.lowWord) ui.lowWord.textContent = `${m.barOnly ? '' : '· '}${m.bar ?? 'Radar'}`;
  if (ui.low?.firstChild && ui.lowHigh) { ui.low.firstChild.data = m.barOnly ? '' : 'Height '; ui.lowHigh.hidden = !!m.barOnly; }          // (how high he is does not matter to every bar: the row lay across the notices)
  if (run.lim.leaks) showLeaks();
  ui.clockLabel.textContent = m.daily?.twist === 'fuel' ? 'Fuel left' : run.lim.time ? 'Time left' : 'Time';
  ui.objective.classList.remove('late'); shown.late = false;
  ui.objective.hidden = false; ui.banner.hidden = true; ui.panel.hidden = true;
  ui.restart.hidden = false;
  if (ui.enemiesRow) ui.enemiesRow.hidden = true;        // a mission's enemies are not the player's to switch off
  readout();
  emit('mission:start', { id: m.id, name: m.name });
}

const ORIGIN = { x: 0, z: 0 };
function showWards() { const n = drove.alive; put('leaks', ui.leaks, `${n}/${drove.total}`); ui.leakBox.classList.toggle('late', n <= 1); }
// A friend was shot down: one of the transports, in an escort.
function onFriendDown(f) {
  if (run && !run.over) job?.down?.(f);
  if (!run || run.over || !drove?.has(f)) return;
  run.wardDown(drove.alive, f.name);
  if (run && !run.over) showWards();
}
// Coming home (src/landing.js): a won mission whose last part was the way home offers the landing before the debrief. He lands, or
// presses Not now, or lets the button go by; the landing says so once, whichever it was, and the debrief follows.
let homing = false;
function offerLanding() {
  if (!run.result?.won || run.mission.phases.at(-1).mood !== 'home') return false;
  homing = !!game.landing?.offer?.({ why: 'mission', ...(run.mission.home === 'carrier' && ship ? { at: 'carrier' } : null), onDone: r => { if (!homing) return; homing = false; if (r?.landed && result) result.landing = r; if (run) game.end(); } });
  if (homing) { ui.banner.hidden = true; ui.objective.hidden = true; }
  return homing;
}
function onTick(dt) {
  if (lap) return courseTick(dt);
  if (!run) return;
  if (run.over) unLeft(); else noteLeft();
  if (run.over) {                       // the moment after the end: then back to the title scene and the debrief
    job?.after?.(dt, run);              // (the last bombs are still falling)
    if (!homing && (moment -= dt) <= 0 && !offerLanding()) game.end();
    return;
  }
  tellT += dt;
  dt *= speed;
  if (run.mission.daily?.rule) holdRule(run.mission.daily.rule);
  const c = game.combat, P = c.player;
  facts.alive = c.alive; facts.damage = P.damage; facts.losses = P.losses; facts.dead = P.dead;
  facts.bombers = bombers.length ? fliers() : 0;
  facts.cargo = cargo.length ? convoy() : 0;
  if (!run || run.over) return;
  facts.targets = standing();
  if (drove) { drove.update(dt); facts.convoy = drove.facts; } else facts.convoy = null;
  if (clearing) veilTick(dt);
  if (hunt) { hunt.update(dt); facts.fort = hunt.facts; } else facts.fort = null;
  if (boat) { boat.update(dt); facts.boat = boat.facts; } else facts.boat = null;
  if (job) { job.update(dt, run); facts.job = job.facts; } else facts.job = null;
  if (!run || run.over) return;
  if (goal) { const o = run.mission.phases[Math.max(0, run.phase)], at = o.objective.type === 'reach' && o.to ? placeOf(o.to) : ORIGIN; facts.range = Math.hypot(wrap(goal.x + at.x - P.pos.x), wrap(goal.z + at.z - P.pos.z)); }
  const phase = run.phase;
  run.update(dt, facts);
  if (!run) return;
  if (run.phase !== phase) { via = 0; if (run.phase === 1 && game.combat.station?.on) game.combat.station.quiet = false; if (!watch && !run.mission.cruiser) mood(run.mission.phases[run.phase]?.mood ?? null); }
  if (watch && !run.over) lowTick(dt);
  if (run?.mission.cruiser && !run.over) stalkTick();
  if (!run) return;
  if (run.mission.bar && !run.over && job) { radarLine(game.flight.agl ?? game.flight.pos.y, job.sure ?? 0, !!job.high, job.sure != null); if (job.word != null && job.word !== shown.word) { shown.word = job.word; ui.lowWord.textContent = job.word; } }          // (word: the class's own beside the bar: "Under the trees", src/unseen.js)
  if (run.mission.rival) rivalTick(dt);
  // the ships move: keep their marks where they are, and say so again now and then for anyone who took a copy
  if ((cargo.length || targets.length || marks.length || hunt || boat || job) && (mark() || tellT > 2)) tell();
  readout();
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

// The fight says what was shot down or sunk (the third detail of its 'kill' news is the enemy itself).
function onKill(left, how, e) {
  if (lap) {        // a proving flight with targets: one of its own destroyed is one off the list
    // (counted by what was destroyed, a site or a ship of the course's own, never by how or by whom)
    const j = e ? targets.indexOf(e) : -1;
    if (j >= 0) { e.plain = false; targets.splice(j, 1); }
    return;
  }
  if (!run) return;
  const kind = e?.kind ?? game.combat.lastKill?.kind ?? 'fighter';
  if (how === 'site' || e?.site) {             // a ground target: counted only if it is one this mission put down
    const j = e ? targets.indexOf(e) : -1;
    if (e && j < 0) return;
    if (watch && wakePost(plots.get(e)?.post)) io.notice({ kind: 'bad', toast: 'That woke them: guns ahead' });
    if (j >= 0) targets.splice(j, 1);
    run.kill('site', kind, how === 'friend' ? 'friend' : null);          // (what was destroyed is what counts; a friend's is worth nothing)
    if (run && !run.over && mark()) tell();
    return;
  }
  if (job?.mine?.(e)) { job.kill(e, how); return; }
  boat?.kill(e); job?.kill?.(e, how);
  if (duo.list.includes(e)) { duo.down++; duo.left--; }
  // (a cargo ship already counted through stays afloat at its berth with a real fight: it counts once, so sinking
  // it there is neither a ship sunk nor points)
  if (e && tied.includes(e)) { tied.splice(tied.indexOf(e), 1); return; }
  const list = SHIP[kind] ? cargo : bombers, i = e ? list.indexOf(e) : -1;
  if (i >= 0) list.splice(i, 1);
  run.kill(how, kind);          // (a friend's kill comes as how 'friend': one jet fewer, and nothing for the player)
  if (run.mission.rival && e === rival) say(lineOf(run.mission.rival, 'down'), 8, 0.5, 9); else if (kind === 'ace' && !duo.list.includes(e)) say('eAceDown', 3, 1.2, 6);
  if (SHIP[kind] && run && !run.over && mark()) tell();
}

// The pause menu goes over everything: our readout and the end-of-mission words step aside while it is up.
function onPause(v) {
  if (lap) { ui.objective.hidden = v; ui.banner.hidden = v || !(lap.over || intro > 0); return; }
  if (!run) return;
  ui.objective.hidden = v;
  if (homing) ui.objective.hidden = true;
  ui.banner.hidden = v || homing || !(card > 0 || (run.over && moment > 0));
}

// Back in the air after being shot down: say how many more times that can happen.
function onRespawn() {
  if (!run || run.over) return;
  // (a low run is taken up again low, over the sea, with nobody looking for ten seconds: put back at two and a half
  // thousand metres, every radar for miles would have the jet before the player could do a thing about it)
  const way = run.mission.gorge ? run.mission.phases[Math.max(0, run.phase)] : null;
  if (job?.again?.()) game.combat.player.pos.copy?.(game.flight.pos);          // (NORTH: a mission's class may have a place of its own to begin again from)
  else if (way && !way.via) {       // (a part with no marks along it has a place of its own to begin again from)
    if (way.at) { setOff(goal.x + way.at.x, way.at.y, goal.z + way.at.z, way.at.toward.x - way.at.x, way.at.toward.z - way.at.z); game.combat.player.pos.copy?.(game.flight.pos); }
    watch.rest = 8; watch.m = 0;
  } else if (way) {       // (in a gorge: over the water at the last mark passed, pointing at the next)
    const a = way.via[Math.max(0, via - 1)], b = way.via[Math.max(1, via)] ?? way.to;
    if (via > 0) { setOff(goal.x + a.x, 150, goal.z + a.z, b.x - a.x, b.z - a.z); game.combat.player.pos.copy?.(game.flight.pos); }
    watch.rest = 8; watch.m = 0;
  } else if (watch) {
    const f = game.flight, G = game.scenery?.heightAt;
    let land = 0;
    if (G) for (let i = 0; i < 12; i++) { const a = i * 0.524, d = i % 2 ? 700 : 1500; land = Math.max(land, G(f.pos.x + Math.cos(a) * d, f.pos.z + Math.sin(a) * d)); }
    if (land < 40) { f.pos.y = 130; f.levelOut(); if (game.world) game.world.reset = true; }
    watch.rest = 10; watch.m = 0;
  }
  const left = run.lim.lives - game.combat.player.losses;
  if (run.mission.rival && !rivalHit) { rivalHit = true; say(lineOf(run.mission.rival, 'hit'), 7, 1, 8); } else if (left <= 0) say('mLastLife', 7, 1.5, 8);
  game.toast(left <= 0 ? 'Last chance: stay in the air' : left === 1 ? 'You can be shot down once more' : `You can be shot down ${left} more times`, left <= 0 ? 'bad' : 'info');
}

// The mission is over, one way or another: work out the score, keep the best, tell the other parts, and (unless
// the player walked away from it) hold the moment before the debrief.
function finish(r, t) {
  const m = r.mission, s = score(m, t), rk = rank(m, s.total, t.won, t.resumed, t.level);
  const flown = game.progress?.airframe;       // what it was flown in, for the debrief and for whoever keeps count
  const day = m.daily ? recordDay(diary(), m.daily.key, { won: t.won, score: s.total, rank: rk, time: t.time, level: t.level }) : null;
  const tried = day ? day.rec.tries : tries[m.id] ?? 1;
  s.rows.push(['Tries', String(tried), 0]);       // (how many flights it has taken, this one included, since the game was opened or it was last won)
  // (nine rows are what the smallest phone on its side has room for: beyond that, what never happened need not be said)
  for (let i = s.rows.length - 1; i > 0 && s.rows.length > 9; i--) if (!s.rows[i][2] && /^(0|0%|1)$/.test(s.rows[i][1])) s.rows.splice(i, 1);
  if (s.rows.length > 9 && !s.rows[0][2] && s.rows[0][1] === '0') s.rows.shift();
  if (t.won) tries[m.id] = 0;
  result = { id: m.id, won: t.won, why: t.why, score: s.total, rows: s.rows, rank: rk, kills: t.kills, time: t.time, damage: t.damage, losses: t.losses, leaks: t.leaks, level: t.level, fresh: null, checkpoint: t.checkpoint ?? null, resumed: !!t.resumed, tries: tried, before: day ? (b => (b.won ? { cleared: true, rank: b.rank, score: b.best } : null))(dayOf(diary(), m.daily.key)) : saved[m.id] ?? null, rival: m.rival ?? null, jet: flown?.short ?? flown?.name ?? '',
    craft: flown?.id ? { id: flown.id, name: flown.short ?? flown.name ?? flown.id } : null };      // (craft: whose own record this flight goes on)
  if (day && t.why !== 'quit') { game.store.set(DAILY, JSON.stringify(day.rec)); result.fresh = { score: day.better, cleared: day.first }; result.day = { key: m.daily.key, first: day.first, streak: streakOn(day.rec, m.daily.key), bonus: 0 }; }
  if (t.won && !day) {
    const own = actOf(m.id)?.missions, was = own && sumUp(own, saved).done;
    saved = mergeBest(saved, m.id, result);
    result.fresh = saved.fresh;
    game.store.set(SAVE, JSON.stringify(saved));
    result.finale = !!own && !was && sumUp(own, saved).done;       // this win was the one that finished its act (whichever mission it was)
  }
  marks.length = 0;
  const had = game.progress?.credits, own = game.progress?.record?.owned, jets = [...own?.jets ?? []], paints = [...own?.paints ?? []];
  emit('mission:end', { id: m.id, won: t.won, daily: m.daily?.key ?? null, rival: m.rival ? m.id : null, score: s.total, rank: rk, kills: t.kills, friendKills: t.friendKills ?? 0, friendSunk: t.friendSunk ?? 0, friendWrecks: t.friendWrecks ?? 0, sunk: t.sunk, wrecked: t.wrecked, time: Math.round(t.time * 10) / 10, damage: Math.round(t.damage), losses: t.losses, leaks: t.leaks, level: t.level, quit: t.why === 'quit', jet: flown?.id ?? null, tries: tried, resumed: !!t.resumed, across: t.across ?? 0, wards: t.wards ?? 0, seen: t.seen ?? 0 });
  // what the hangar has just paid for it, if the hangar is there: what the purse has grown by (the last single payment may be a medal's)
  const paid = game.progress?.credits - had;
  result.pay = !t.won ? 0 : Number.isFinite(paid) ? Math.max(0, paid) : game.progress?.lastPay?.n ?? 0;
  if (day?.first && game.progress?.earn) { const n = payFor(day.rec.streak, m.daily?.twist); game.progress.earn(n, 'daily'); result.day.bonus = n; result.pay += n; }       // (and the day's own, once a day: more for each day running)
  if (m.rival && result.fresh?.cleared && game.progress?.earn) { game.progress.earn(m.rival.prize, 'rival'); result.pay += m.rival.prize; }       // (beaten for the first time)
  if (t.won) prizePaint(m.id);
  // what the win has put in the hangar (an aircraft or a paint that is earned, not bought: whoever hands it out), for the debrief
  if (own) { const now = game.progress.record.owned; result.gained = [...now.jets.filter(x => !jets.includes(x)).map(x => airframeById(x)?.name), ...now.paints.filter(x => !paints.includes(x)).map(x => { const n = paintById(x)?.name; return n && `the ${n} paint`; })].filter(Boolean); }
  if (result.finale) { const a = actOf(m.id), c = sumUp(a.missions, saved); emit(a.act === 1 ? 'campaign:done' : 'act:done', { act: a.act, missions: c.missions, score: c.score, time: c.time, rank: c.rank }); }
  if (card > 0) nameDown();
  if (t.why === 'quit') return;
  ui.banner.firstChild.textContent = m.rival ? (t.won ? `${m.name} is down` : `${m.name} wins`) : t.won ? 'Mission accomplished' : 'Mission failed';
  ui.banner.lastChild.textContent = t.won ? (m.rival ? `${clock(t.time)}${result.fresh?.fast ? ' · your best time' : ''}` : `${m.name} · ${num(s.total)} points`) : why(result);
  ui.banner.classList.toggle('lost', !t.won);
  ui.banner.hidden = false;
  moment = t.won ? 4.6 : 3.8;             // long enough for Sundial to say so
  game.combat.player.invuln = 60;         // nothing more can hurt the jet now
  // the music for it, and Sundial's last word: the mission's own if it has one, or "flawless" for a jet without a scratch
  if (game.sound?.sting) game.sound.sting(t.won ? 'win' : 'lose');
  else if (t.won) game.sound?.beep(880, 0.12, 0.16); else game.sound?.beep(220, 0.3, 0.16, 'sawtooth');
  say(!t.won ? 'mLose' : m.low && !t.seen && m.calls?.ghost ? m.calls.ghost : m.calls?.win ?? (t.damage < 1 && !t.losses && !m.convoy ? 'mFlawless' : 'mWin')          // (a mission's own last word before the common one: it is the story's)
    , 9, 0.4, 9);      // (nine seconds: the enemy's own last words may take seven)
  mood(null);
}

// A paint that is won, not bought, has the id of what wins it: a rival's, once he is beaten, or a mission's ('nightwharf'). It is
// handed over here. (Asked again for everything won each time the game starts: a record from before the paint was made catches up.)
function prizePaint(id) { const p = game.progress; if (paintById(id)?.won && p?.owns && !p.owns('paint', id)) p.give?.('paint', id); }

// Back on the title screen, however the sortie ended: tidy up, then the debrief if the mission was seen through.
function onEnd() {
  unLeft();
  if (lap) {       // a proving flight: no debrief and no pay, but its own end card when it was flown to the end
    const seen = lap.over && !quiet && proved;
    if (lap.course.arms) { game.combat?.setWeapon?.('standard'); if (lent) game.combat?.setSpecial?.(lent); }       // (the jet's own weapons again)
    lap = null; marks.length = 0; intro = 0; wordsUp(false); rings?.hide(); unname(); targets.length = 0; goal = null;
    ui.objective.hidden = true; ui.banner.hidden = true; ui.banner.classList.remove('intro'); ui.restart.hidden = true;
    if (ui.enemiesRow) ui.enemiesRow.hidden = false;
    if (seen) showProve(proved.course, proved);
    return;
  }
  if (!run) return;
  const r = run;
  homing = false;
  if (!r.over) finish(r, r.abandon());
  if (r.mission.daily?.rule === 'guns') { game.combat?.setWeapon?.('standard'); if (lent) game.combat?.setSpecial?.(lent); }       // (the jet's own weapons again)
  spare = null;
  run = null; bombers.length = 0; cargo.length = 0; tied.length = 0; targets.length = 0; marks.length = 0; mates.length = 0; goal = null; told = null;
  for (const e of game.combat?.enemies ?? []) if (e.aft) e.aft = null;
  mood(null); for (const e of plots.keys()) e.plain = false;
  if (ship) { game.carrier?.remove?.(); if (game.takeoff) game.takeoff.from = null; ship = false; }
  duo.list = []; duo.left = duo.down = 0;
  drove?.release(); drove = null; job?.release?.(); job = null; watch = null; hunt = null; boat = null; rival = null; unveil(); dishes.length = 0; plots.clear(); awake.clear(); if (ui.low) ui.low.hidden = true;
  ui.objective.hidden = true; ui.banner.hidden = true;
  ui.restart.hidden = true;
  if (ui.enemiesRow) ui.enemiesRow.hidden = false;
  if (quiet || !result || result.why === 'quit') return;
  showDebrief();
}

// The pause menu's Restart: the same mission again from the top.
function restart() {
  if (lap) {       // a proving flight is begun again from its start, with no card between
    const k = lap.course.id;
    quiet = true; game.end(); quiet = false;
    game.scenery?.setSky?.(COURSES[k].sky);
    game.begin({ mode: 'proving', course: k });
    return;
  }
  if (!run) return;
  const id = run.mission.id;
  quiet = true;
  game.end();
  quiet = false;
  game.scenery?.setSky?.(byId(id)?.sky);
  game.begin({ mode: 'mission', mission: id });
}

// Fly a mission by its id. False if there is no such mission, it is still locked, or a sortie is already under way.
// `back`: a checkpoint (the last debrief's) to take the mission up again from.
function skyAt(m, back) { let s = m?.sky; if (back) for (let i = 0; i < back.phase; i++) s = m.phases[i]?.turn?.[0] ?? s; return s; }       // (a mission whose weather had turned by the checkpoint)
function start(id, back = null) {
  const it = id === DAILY ? { unlocked: true } : rowOf(id);
  if (!it || !it.unlocked || game.started) return false; const late = lateOf(id); if (late) { late.then(() => start(id, back), noRest); return true; } if (!back && byId(id)?.act === 3) vary(byId(id));
  const there = game.areas?.want?.(byId(id)?.area); if (there) { there.then(() => start(id, back), () => game.toast?.('Couldn\'t get there. Try once more.', 'bad')); return true; }      // (another country, not made yet: src/areas/bring.js. Asked for as the briefing opened)
  ui.panel.hidden = true; if (byId(id)) game.sound?.clips?.land?.(byId(id).area ?? 'home');      // (its country's effects: they are here since the briefing, unless it was skipped)
  hush(); if (game.sound?.radio?.cur) game.sound._cut?.(game.sound.radio);          // (a briefing still being read out stops here: it went on over the film of the take-off)
  game.scenery?.light?.(byId(id)); game.scenery?.setSky?.(skyAt(byId(id), back));      // each mission has its own time of day (when the scenery can do it)
  game.begin({ mode: 'mission', mission: id, from: back ?? undefined });
  return true;
}

// ---------------------------------------------------------------- the campaign screens
// One of the five sheets inside #mission, over the title scene; the title's own words step aside meanwhile.
function open(view, focus) {
  game.sound?.setScene?.(view === 'debrief' || view === 'end' ? 'debrief' : 'brief');
  game.ui.start.hidden = true;
  ui.panel.hidden = false;
  ui.list.hidden = view !== 'list'; ui.brief.hidden = view !== 'brief'; ui.debrief.hidden = view !== 'debrief';
  if (ui.end) ui.end.hidden = view !== 'end';
  if (ui.acts) ui.acts.hidden = view !== 'acts';
  if (ui.prove) ui.prove.hidden = view !== 'prove';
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
    const duels = side === 'rivals' ? $(side) : null; (duels && !duels.hidden ? duels : $('campaign')).focus({ preventScroll: true });          // (the ring goes back to the button he came by; menus.js puts Rivals there)
  }, 120);
}
// From the title's Campaign button. If that same press of Cross or Enter has just started a free flight, call it back.
// Briefing lines still waiting their turn are dropped when the briefing is left.
function hush() { const q = game.sound?.radio?.queue; if (Array.isArray(q)) q.length = 0; }

function openCampaign(to) {
  side = to === 'rivals' ? 'rivals' : 'missions'; came = null;
  if (game.started) game.end();
  if (side === 'missions' && showActs()) return;
  showList();
}
// The campaign opens on its eight acts (src/menu-acts.js, `#mission-acts`), and from there on the missions of one of them. False where there is no such page: then the list has them all.
function showActs(at = null) {
  const A = game.menus?.acts; if (!A || !ui.acts) return false;
  from = null; side = 'missions'; part = null; last = 'acts'; open('acts', A.show(at)); return true;
}
// The missions of one act (its number), or the extras.
function showAct(n, back = null) { side = 'missions'; part = n === 'extras' ? 'extras' : made(+n) ? +n : null; showList(back); }
const partOf = id => (EXTRAS.some(x => x.id === id) ? 'extras' : actOf(id)?.act ?? null);

// The list has two sides: the missions, and the rivals (with the proving flights). One button turns it over.
let side = 'missions', part = null, came = null, last = 'list';          // (`part`: the act the list shows, or 'extras'; null: all of it on one list, as a page that a test drives has it. `came`: the rivals were asked for from the page of acts; `last`: which of the two he was on last, where Back from a briefing leads)
function turnList(to = side === 'missions' ? 'rivals' : 'missions') { side = to; showList(); }
function rivalRows(flown) {
  const list = listFor(DUELS, saved, flown?.id ?? null);
  for (const it of list) {
    const r = RIVALS[it.number - 1], b = el('button', 'm-row rival'), words = el('span'), best = el('span', 'best'), face = el('span', 'no face');
    b.dataset.mission = it.id; b.disabled = !it.unlocked;
    b.setAttribute('aria-label', `Rival ${it.number}, ${it.name}, ${!it.unlocked ? 'locked' : it.cleared ? `beaten, best time ${clock(it.time)}` : 'not beaten yet'}`);
    face.innerHTML = badgeOf(r, 40);
    words.append(el('span', 'name', it.name), el('span', 'line', it.unlocked ? r.who[0] : `Beat ${list[it.number - 2].name} first.`));
    if (it.cleared) best.append(el('b', '', clock(it.time)), 'Beaten'); else best.textContent = it.unlocked ? 'New' : 'Locked';
    b.append(face, words, best);
    ui.rows.append(b);
  }
  return list;
}

// The list fades out at its lower edge while there are rows below it.
function moreRows() { ui.rows.classList.toggle('more', ui.rows.scrollTop + ui.rows.clientHeight < ui.rows.scrollHeight - 6); }
function showList(back = null) {          // (`back`: the briefing just left, whose row the ring goes to)
  from = null; last = 'list';
  const rivals = side === 'rivals' && !!ui.flip, paged = !!(game.menus?.acts && ui.acts);
  if (!paged) part = null; else if (!rivals) { if (back) part = partOf(back) ?? part; part ??= nextOf(rowsOf())?.act ?? 1; }
  const flown = game.progress?.airframe, whole = rowsOf(flown?.id ?? null), list = part && !rivals ? whole.filter(x => x.act === part) : whole, more = part && part !== 'extras' ? [] : extras(flown?.id ?? null);
  ui.rows.textContent = ''; let over = ''; if (list[0]) lateOf(list[0].id)?.catch(() => { /* asked again as one of them is opened */ });          // (the rest of an act that comes late: on its way while he reads the list)
  const duels = rivals ? rivalRows(flown) : null;
  if (!rivals && !part) {       // the daily sortie stands first (on the page of acts it has a button of its own): today's rule, and today's best or that it is new
    const m = daily(true), rec = diary(), d = dayOf(rec, m.daily.key), n = streakOn(rec, m.daily.key), b = el('button', 'm-row day'), words = el('span'), best = el('span', 'best');
    b.dataset.daily = '1';
    b.setAttribute('aria-label', `Daily sortie, ${m.name}: ${TWISTS[m.daily.twist].tag}, ${m.place}. ${d.won ? `Best today ${num(d.best)}` : 'Not won yet today'}${n ? `, ${n} ${n === 1 ? 'day' : 'days'} running` : ''}`);
    words.append(el('span', 'name', 'Daily sortie'), el('span', 'line', `${TWISTS[m.daily.twist].tag}. ${m.name}, ${m.place}.`));
    if (d.won) best.append(el('b', '', d.rank), num(d.best)); else best.textContent = 'New today';
    if (n) best.append(el('i', '', `${n} ${n === 1 ? 'day' : 'days'} running`));
    b.append(el('span', 'no', String(+m.daily.key.slice(-2))), words, best);
    ui.rows.append(b);
  }
  if (!rivals) for (const it of [...list, ...more]) {
    // (a word over each part of the list, where it has more than one: the acts, and the extras)
    const head = it.extra ? 'Extras' : `Act ${inWords(it.act)}`; if (!part && head !== over) { over = head; ui.rows.append(el('p', 'm-act', head)); }
    const b = el('button', 'm-row');
    b.dataset[it.extra ? 'extra' : 'mission'] = it.id; b.disabled = !it.unlocked;          // (an extra is not one of the campaign's, so nothing that counts missions counts it)
    b.setAttribute('aria-label', `${it.extra ? 'Extra mission' : `Mission ${it.number}`}, ${it.name}, ${!it.unlocked ? 'locked' : it.rank ? `best rank ${it.rank}${it.time ? ', best time ' + clock(it.time) : ''}` : 'not flown yet'}`);
    const words = el('span');
    words.append(el('span', 'name', it.name), el('span', 'line', it.unlocked ? it.blurb : lockWords(it, whole)));
    // (an act's last mission says what waits in it)
    const boss = bossOf(it.id); if (boss) { b.classList.add('boss'); words.append(el('span', 'waits', boss.replace(/^The /, '') === it.name ? 'Boss' : `Boss: ${boss}`)); }
    const best = el('span', 'best');
    // a mission that has been cleared shows the best rank of the aircraft being flown, with its quickest win under
    // it, and the best in any aircraft beside that when another has done better (or this one has not flown it)
    const all = it.rank ? `Best ${it.rank}${it.time ? ' ' + clock(it.time) : ''}` : '', me = it.mine;
    if (!it.rank) best.textContent = it.unlocked ? 'New' : 'Locked';
    else if (!flown?.id) best.append(el('b', '', it.rank), it.time ? clock(it.time) : 'Best');
    else if (!me) best.append('New', el('i', '', all));
    else {
      best.append(el('b', '', me.rank ?? it.rank), me.time ? clock(me.time) : 'Best');
      if (me.rank !== it.rank || (it.time && me.time && it.time < me.time)) best.append(el('i', '', all));
    }
    b.append(el('span', 'no', it.extra ? `+${EXTRAS.findIndex(x => x.id === it.id) + 1}` : String(it.number)), words, best);
    ui.rows.append(b);
  }
  // after the rivals, the way to the proving flights: what this aircraft has done on its own course
  if (ui.prove && (rivals || !ui.flip)) {
    const o = COURSES[fliesFor(flown)], t = flown?.id && o ? readProving(game.store.get(PROVE, ''))[flown.id]?.[o.id] : null;
    const b = el('button', 'm-row'), words = el('span'), best = el('span', 'best');
    b.dataset.prove = '1';
    b.setAttribute('aria-label', 'Proving flights: four short courses against the clock');
    words.append(el('span', 'name', 'Proving flights'), el('span', 'line', `Short courses against the clock. ${flown?.short ?? flown?.name ?? 'Your aircraft'}: ${o.name.toLowerCase()}.`));
    // (the time is the big figure, the medal in words under it: a letter here would read as a mission's rank)
    if (t != null) best.append(el('b', '', (+t).toFixed(1)), medalFor(o, t) ?? 'No medal'); else best.textContent = 'New';
    b.append(el('span', 'no', '+'), words, best);
    ui.rows.append(b);
  }
  // a campaign that has been seen through says so, and its closing screen can be read again
  const act = part && part !== 'extras' ? ACTS[part - 1] : null, c = act ? standingOf(saved, whole)[part - 1] : sumUp(MISSIONS, saved);
  // (and whose ranks these are: each aircraft has a campaign of its own)
  const mineN = list.filter(x => x.mine && x.act === (act?.act ?? 1)).length, head = flown?.id ? `${c.done ? 'Complete · ' : ''}${flown.short ?? flown.name ?? 'This aircraft'}: ${mineN} of ${c.missions} cleared` : c.done ? `Complete · ${c.missions} missions cleared` : '';
  const sub = rivals ? `One against one · ${duels.filter(x => x.cleared).length} of ${duels.length} beaten` : part === 'extras' ? `${more.filter(x => x.cleared).length} of ${more.length} cleared` : head;
  if (ui.listSub) { ui.listSub.hidden = !sub; ui.listSub.textContent = sub; }
  if (ui.toEnd) { ui.toEnd.hidden = !(act ? c.won : c.done) || rivals || part === 'extras'; ui.toEnd.textContent = act ? 'Act report' : 'Campaign report'; ui.toEnd.dataset.act = act?.act ?? ''; }
  if (ui.listName) ui.listName.textContent = rivals ? 'Rivals' : part === 'extras' ? 'Extras' : act?.name ?? 'Campaign';
  if (ui.list?.dataset) ui.list.dataset.part = rivals ? 'rivals' : part ?? '';
  if (ui.flip) { ui.flip.textContent = !rivals ? 'Rivals' : paged ? 'Campaign' : 'Missions'; ui.flip.hidden = paged && (!rivals || !!came); }
  if (ui.close) ui.close.textContent = paged && (!rivals || came) ? 'Campaign' : 'Main menu';
  // the focus starts on the first mission not yet cleared; when every one is, on the daily sortie until it is won
  const todo = back && [...list, ...more, ...(duels ?? [])].some(x => x.id === back) ? back : rivals ? (duels.findLast(x => x.unlocked) ?? duels[0]).id : nextOf(part === 'extras' ? more : list)?.id ?? (part || dayOf(diary(), daily().daily.key).won ? (list[0] ?? more[0]).id : DAILY), first = [...ui.rows.children].find(b => (b.dataset.mission ?? b.dataset.extra ?? DAILY) === todo) ?? ui.rows.firstElementChild;
  open('list', first?.disabled ? ui.close : first); if ((act || part === 'extras') && first?.disabled) game.menus?.tellAct?.(act ? c : { act: 0, id: null, name: 'Extras', country: '', line: `${inWords(more.length)[0].toUpperCase()}${inWords(more.length).slice(1)} missions beside the story, harder than most of it.`, made: true, missions: more.length, last: ACTS[0].missions.at(-1).name });          // (an act not open yet: nothing in it to press, but what it is about)
  ui.rows.scrollTop = 0; first?.scrollIntoView?.({ block: 'nearest' }); moreRows();
}

// Why a mission is not open yet, and what opens it.
function lockWords(it, all) {
  const was = it.extra ? all.findLast(x => x.act === 1) : all[all.findIndex(x => x.id === it.id) - 1];
  return !was ? 'Not open yet.' : it.extra || was.act !== it.act ? `Win ${was.name} to open ${it.extra ? 'it' : `act ${inWords(it.act)}`}.` : `Clear mission ${was.number} to open this one.`;
}
// The places of the country a mission is in: a country's own (asked before it is made), or the home islands', kept from when they were up.
let homeIsles = null;
function islesOf(m) { if (worldOf(game.areas?.at ?? 'home') === 'home') homeIsles = game.scenery?.islands ?? homeIsles; return areaOf(m.area)?.islands ?? homeIsles ?? []; }
// One mission in few words, for the page beside the list: { id, name, place, sky, kind, blurb, rank, time, beaten, at: where on the chart }.
function about(id) {
  const m = id === DAILY ? daily().mission ?? daily() : byId(id); if (!m?.name) return null;
  const it = id === DAILY ? null : rowOf(id), isles = islesOf(m), isle = isles.find(i => i.name === (m.goal?.island ?? m.place)) ?? isles.find(i => m.place?.startsWith(i.name));
  // (in the world's metres: the place it is about, or the ship that is; `start` and the like are counted from there, and put the pin in the wrong sea)
  const g = m.goal?.town ?? isle, off = m.fort ?? m.cruiser ?? m.boat, lap = v => ((v % WORLD) + WORLD) % WORLD, at = g ? { x: lap(g.x + (off?.x ?? 0)), z: lap(g.z + (off?.z ?? 0)) } : null;
  return { id: m.id, act: it?.act ?? null, number: it?.number ?? null, area: m.area ?? 'home', name: id === DAILY ? 'Daily sortie' : m.name, place: m.place, sky: m.sky, hour: m.hour, kind: m.rival ? 'Duel' : bossOf(m.id) ? `Boss: ${bossOf(m.id)}` : KINDS[m.kind] ?? m.kind, blurb: m.daily ? m.expect : m.rival ? `${m.rival.who[0]} Flies the ${airframeById(m.rival.aircraft)?.name ?? 'same aircraft as you'}.` : m.blurb,
    rank: m.rival ? null : it?.rank ?? null, time: it?.time ? clock(it.time) : null, beaten: m.rival && it?.cleared ? clock(it.time) : null, at, takes: level => (m.rival || !m.ranks ? null : ranksAt(m, level)) };      // (takes(level): what each rank takes)
}

// The daily sortie's last seven days: a square a day, with the rank it was won with.
function week(key) {
  const rec = diary(), days = weekOf(rec, key), won = days.filter(d => d.rank).length, box = el('div', 'm-week');
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `The last seven days: ${won} won. ${streakOn(rec, key)} running, the longest ${rec.longest ?? 0}.`);
  for (const d of days) { const c = el('span', d.today ? 'today' : ''); c.append(el('i', '', d.letter), el('b', '', d.rank ?? '\u2013')); box.append(c); }
  if (rec.longest > 1) box.append(el('p', 'dim', `Longest run ${rec.longest} days`));
  return box;
}

// (a mission of an act that is not here yet, only its card: src/acts.js. It opens as soon as the rest has come)
const noRest = () => game.toast?.('Couldn\'t fetch it. Try once more.', 'bad');
function showBrief(id, again = false) {
  { const late = rowOf(id)?.unlocked ? lateOf(id) : null; if (late) { late.then(() => { if (!game.started && !run) showBrief(id, again); }, noRest); return; } }
  const m = byId(id), it = m?.daily ? { unlocked: true } : rowOf(id);
  if (!m || !it?.unlocked) return;
  if (m.act === 3) vary(m);          // (won before: another hour, other places; src/sand-again.js)
  briefed = m;
  const d = m.daily ? dayOf(diary(), m.daily.key) : null, running = d ? streakOn(diary(), m.daily.key) : 0;
  ui.brSub.textContent = `${d ? `Daily sortie · ${dayWords(m.daily.key)}` : m.extra ? 'Extra mission' : `${m.rival ? 'Rival' : 'Mission'} ${it.number}`} · ${m.place}${bossOf(m.id) ? ` · Boss: ${bossOf(m.id)}` : KINDS[m.kind] ? ' · ' + KINDS[m.kind] : ''}`;
  ui.brName.textContent = m.name;
  ui.brWords.textContent = '';
  if (m.rival) {       // a rival: the badge, who flies what, and what the clock says
    const a = airframeById(m.rival.aircraft), face = el('div', 'm-face');
    face.innerHTML = badgeOf(m.rival, 64);
    face.append(el('p', '', `Flies the ${a?.name ?? 'same aircraft as you'}.`), el('p', 'dim', it.cleared ? `Beaten in ${clock(it.time)}.` : `Beat ${m.name} for ${num(m.rival.prize)} credits and the paint.`));
    ui.brWords.append(face);
  }
  { let who = ''; for (const k of m.brief) { const by = speaker(k); if (by !== who) ui.brWords.append(el('p', 'sub', who = by)); ui.brWords.append(el('p', '', LINES[k]?.text ?? k)); } }          // (whoever speaks is named: in the second act it is not always Sundial)
  ui.brPlan.textContent = '';
  ui.brPlan.append(...m.phases.filter(p => p.plan !== false).map(p => el('li', '', p.plan ?? p.goal)));
  if (d) ui.brWords.append(el('p', 'sub', TWISTS[m.daily.twist].tag), el('p', '', m.expect), week(m.daily.key));
  ui.brExpect.textContent = d ? `The same sortie for everybody today, and a new one at midnight. ${d.won ? `Best today: ${d.rank}, ${num(d.best)} points.` : `The first win today pays ${num(payFor(running + 1, m.daily.twist))} credits.`}${running ? ` ${running} ${running === 1 ? 'day' : 'days'} running.` : ''}` : m.expect;
  // the limits are the difficulty level's: more room on Easy, less on Hard
  const lim = limits(m, levelNow());
  const times = lim.lives === 1 ? 'once' : lim.lives === 2 ? 'twice' : `${lim.lives} times`;
  const few = leakWords(m);
  ui.brLimits.textContent = `${m.asks && m.ranks ? `On ${LEVELS[lim.level].name} an S takes ${num(Math.ceil(ranksAt(m, lim.level).S))} points: ${m.asks}.` : `${LEVELS[lim.level].name}.`} ${lim.time ? `Time limit ${clock(lim.time)}. ` : ''}${lim.leaks ? `Lost if ${lim.leaks === 1 ? few.one.toLowerCase() + ' gets' : lim.leaks + ' ' + few.many + ' get'} through. ` : ''}${m.convoy ? 'Lost if every transport goes down. ' : ''}You can be shot down ${times}; once more and the ${m.rival ? 'duel' : 'mission'} is lost.`;
  // ships want rockets: say whether the player has them (they are bought in the hangar), and what to do without
  if (ui.brTip) {
    const tips = hasShips(m) && !m.cruiser;          // (the Ironwake's escorts need not be sunk: no word about sinking ships)
    const rockets = game.progress?.owns?.('weapon', 'cinder') !== false;
    ui.brTip.hidden = !tips;
    ui.brTip.textContent = !tips ? '' : rockets
      ? 'Ships: carry Cinder rockets (Swap changes the special weapon, Switch arms it). No lock: point the nose and fire from close in.'
      : 'Ships: Cinder rockets are sold in the hangar, under Loadout. Without them missiles still work: four sink a cargo ship, six a warship.';
  }
  // the aircraft being flown, and a line of advice about what suits this mission (advice: nothing is locked)
  const a = game.progress?.airframe, suited = fit(m, a);
  if (ui.brJet) { ui.brJet.hidden = !a?.name; ui.brJet.textContent = a?.name ? `Aircraft: ${a.name}${a.kind ? ' · ' + a.kind : ''}.` : ''; }
  if (ui.brSuits) {
    const own = a?.short ?? a?.name;
    ui.brSuits.hidden = !m.suits?.text;
    ui.brSuits.textContent = `${m.suits?.text ?? ''}${own && suited === 'good' ? ` Your ${own} fits.` : own && suited === 'poor' ? ` Your ${own} isn't built for it: fly with care.` : ''}`;
  }
  if (ui.change) ui.change.hidden = !game.hangar?.open;
  open('brief', $('br-next')?.hidden === false ? $('br-next') : ui.launch);
  game.scenery?.light?.(m); game.scenery?.prepareSky?.(m.sky);          // the sky is worked out while the briefing is read, so the start does not stutter
  for (const p of m.phases) if (p.turn) game.scenery?.prepareSky?.(p.turn[0], true);          // (and any it will turn to)
  // the ship he starts from and the station are built now, a step a frame, not in the first moment of the flight
  if (m.ship && game.ahead) { const S = game.combat?.station; if (game.carrier?.ahead) game.ahead.want('ship', () => game.carrier.ahead(), true); if (S?.ahead) game.ahead.want('station', () => S.ahead(), true); }
  if (m.look && game.ahead) { wantBehind('act2'); game.ahead.want('north look', function* () { while (!behind('act2') && !lost('act2')) yield 'wait'; behind('act2')?.readyNorth(m); }); }
  if ((m.rescue || m.raid || m.lamp) && game.ahead) { wantBehind('act2'); game.ahead.want(m.raid ? 'lamps' : 'raft', function* () { while (!behind('act2') && !lost('act2')) yield 'wait'; const s = behind('act2'); s?.readyRaft(); yield; if (m.raid) s?.readyLamps(m.raid.lamps.length); }); }
  if (m.act === 3 && game.ahead) { wantBehind('act3'); game.ahead.want('act3-' + m.id, function* () { while (!behind('act3') && !lost('act3')) yield 'wait'; const s = behind('act3'); if (s) yield* s.readyAct3(game.combat, m); }); }          // (src/act3-show.js)
  if (m.ahead && game.ahead) game.ahead.want('ahead-' + m.id, () => m.ahead(game.combat));          // (what a mission has to build itself while its briefing is read: a generator. src/mission-ferryman.js)
  game.sound?.expect?.(m);                    // (this mission's radio lines are fetched now)
  // Sundial reads the briefing out, once its lines have been recorded (until then the words above are all there is)
  hush(); if (game.sound?.radio?.cur) game.sound._cut?.(game.sound.radio);          // (and stops reading the one before, seen in a browser: it went on over the next)
  if (!d && !m.rival && !again) m.brief.forEach((k, i) => game.sound?.say?.(k, { pri: 5, wait: 0.5 + i * 0.1, ttl: 40, every: 1 }));
}

function showDebrief() {
  last = 'list';
  const r = result, m = byId(r.id), duel = r.rival, list = m.extra && !duel ? extras() : duel ? listFor(DUELS, saved) : rowsOf(), i = list.findIndex(x => x.id === r.id), act = actOf(r.id), after = i < 0 ? [] : list.slice(i + 1), next = (r.fresh?.cleared && after.find(x => x.unlocked && !x.cleared)) || after[0] || null;          // (won for the first time: the next still to be won, over what is behind him already)
  const day = r.day ?? null;
  ui.dbSub.textContent = `${day ? 'Daily sortie' : m.extra ? 'Extra mission' : `${duel ? 'Rival' : 'Mission'} ${duel ? i + 1 : numberOf(r.id)}`} · ${m.name}${r.jet ? ' · ' + r.jet : ''}`;       // (and the aircraft it was flown in)
  ui.dbTitle.textContent = duel ? (r.won ? `${m.name} is down` : `${m.name} wins`) : r.won ? 'Mission accomplished' : 'Mission failed';
  ui.dbTitle.classList.toggle('lost', !r.won);
  ui.dbRank.classList.toggle('lost', !r.won);
  ui.dbLetter.textContent = r.won ? r.rank : 'Lost';
  ui.dbRankLabel.textContent = r.won ? 'Rank' : why(r);
  ui.dbTotal.textContent = `${num(r.score)} points`;
  const old = r.before;
  ui.dbBest.textContent = r.won
    ? (r.fresh?.score && old?.cleared ? `New best${day ? ' for today' : ''}. It was ${num(old.score)}.` : old?.cleared ? `Your best: ${old.rank}, ${num(old.score)} points.` : day ? `${day.streak} ${day.streak === 1 ? 'day' : 'days'} running.` : 'First time cleared.')
    : (old?.cleared ? `Your best: ${old.rank}, ${num(old.score)} points.` : '');
  ui.dbNote.textContent = r.won
    ? (day ? (day.first ? 'A new sortie at midnight: win that one too and it pays more.' : r.rank === 'S' ? 'The best rank there is. A new sortie at midnight.' : `An S takes ${num(Math.ceil(ranksAt(m, r.level).S))} points.`) : r.finale || (act && r.id === lastOf(act) && r.fresh?.cleared) ? `${overWords(act)}${act.act === 1 && extras()[0].unlocked && !extras()[0].cleared ? ` ${['Four', 'Five', 'Six'][EXTRAS.length - 4] ?? EXTRAS.length} extras have opened too, ${EXTRAS[0].name} first.` : ''}` : r.resumed && !r.fresh?.cleared ? 'Flown from a checkpoint: an S takes the whole mission in one go.' : r.fresh?.cleared && next ? `${next.name} is ${m.extra ? 'next' : 'now open'}.` : r.rank === 'S' ? 'Nothing left to prove here.' : `An S takes ${num(Math.ceil(ranksAt(m, r.level).S))} points.`)
    : m.hints?.[r.why] ? m.hints[r.why]
    : m.daily?.twist === 'fuel' && r.why === 'time' ? 'Boost straight from one group to the next, and fire as soon as the box turns red.'
    : r.why === 'convoy' ? 'Meet each flight before it reaches the transports. A lock or a hit turns it on you and off them.'
      : m.low ? `Stay under ${m.low.beam?.high ?? BEAM.high} m, and out of the red rings on the radar. Land between you and a radar hides you.`
      : m.cruiser ? 'Her radar first: without it her gunners shoot wide, and no more fighters come. Turn all the time you\'re near her.'
      : m.boat && r.why === 'leak' ? 'The missile nearest the town first. Turn in behind it: it\'s slower than you, and it never turns.'
      : r.why === 'time' ? 'Boost between groups, and fire as soon as the box turns red.'
      : r.why === 'down' && hasSites(m) ? 'Come in low and keep turning: flak is set for where you\'ll be. Fuel tanks first, for what stands beside them.'
      : r.why === 'leak' ? (hasShips(m) ? 'Cargo ships first: a full burst of rockets from close in, or four missiles each.' : 'Go for the bombers before their escorts. Rockets and the gun bring them down fastest.')
        : 'Flare when a missile is close, or turn hard across it.';
  if (duel) {       // a duel is flown for the clock, and for the paint
    const was = old?.cleared ? old.fast ?? old.time : null;
    ui.dbBest.textContent = r.won ? `${clock(r.time)}. ${was == null ? 'First time beaten.' : r.time < was ? `Your best time: it was ${clock(was)}.` : `Your best time is ${clock(was)}.`}` : was == null ? '' : `Your best time is ${clock(was)}.`;
    ui.dbNote.textContent = !r.won ? duel.trait : r.fresh?.cleared ? `${next ? `${next.name} will see you now.` : 'There\'s nobody left to beat.'}` : next ? `${next.name} is next.` : 'There\'s nobody left to beat.';
  }
  // what the sortie earned: credits from the hangar's record, and any medals it handed out on the way
  const earned = [];
  if (r.pay > 0) earned.push(`${num(r.pay)} credits earned.`);
  if (r.gained?.length) earned.push(`New in the hangar: ${r.gained.join(' and ')}.`);
  if (r.landing) { const l = r.landing, m = l.marks; earned.push(`${m?.name ?? 'Landed'}: ${m ? `speed ${m.speed}, line ${m.line}, softness ${m.soft}, ` : ''}${num(l.pay ?? 0)} credits.`); }
  // (a first sortie can earn a handful at once: three are named, the rest counted)
  if (medals.length) earned.push(`${medals.length === 1 ? 'Medal' : 'Medals'} earned: ${medals.slice(0, 3).join(', ')}${medals.length > 3 ? ` and ${medals.length - 3} more` : ''}.`);
  ui.dbEarned.textContent = earned.join(' ');
  ui.dbEarned.hidden = !earned.length;
  ui.dbTable.textContent = '';
  for (const [what, count, points] of r.rows) {
    ui.dbTable.append(el('span', '', what), el('span', '', count), el('span', points < 0 ? 'neg' : '', points ? (points > 0 ? '+' : '−') + num(Math.abs(points)) : '0'));
  }
  ui.dbTable.append(el('span', 'sum', 'Score'), el('span', 'sum', ''), el('span', 'sum', num(r.score)));
  // credits in hand: the hangar is one press away
  if (ui.toHangar) ui.toHangar.hidden = !(r.pay > 0 && game.hangar?.open);
  // an act's last win leads to the act's own page (so does the win that finished it, whichever mission that was), and the page leads on to the next act
  const ended = !!act && saved[lastOf(act)]?.cleared && (r.finale || (r.id === lastOf(act) && (r.fresh?.cleared || !next || next.cleared)));
  ui.next.hidden = !(ended || (next && next.unlocked));
  ui.next.dataset.act = ended ? act.act : ''; ui.next.textContent = ended ? (act.act === ACTS.length ? 'Campaign report' : 'Act report') : duel ? 'Next rival' : 'Next mission';
  ui.next.dataset.mission = ended ? '' : next?.id ?? '';
  // lost, with a part of it already behind him: he may take it up again from there, or begin again from the start
  const back = !r.won && r.checkpoint ? r.checkpoint : null;
  if (ui.from) { ui.from.hidden = !back; ui.from.textContent = 'From the checkpoint'; }
  ui.again.textContent = back ? 'From the start' : 'Fly again';
  if (back) {
    ui.dbNote.textContent += ` The checkpoint: ${back.at ? 'the last ' + clock(m.phases[back.phase].objective.seconds - back.at) : `part ${back.phase + 1} of ${m.phases.length}`}. Flown from there, the best rank is an A.`;
    if (!ui.next.hidden) ui.next.hidden = true;            // (three buttons are enough)
  }
  // lost (twice running, or once in the campaign's first four): the same again, a level easier, one press away
  const lower = r.won || day ? null : EASIER[r.level], often = lostRow[r.id] = r.won ? 0 : (lostRow[r.id] ?? 0) + 1;
  if (ui.easier) {
    ui.easier.hidden = !(lower && game.arsenal?.setLevel && (often > 1 || (!duel && !m.extra && i < 4)));
    if (!ui.easier.hidden) { ui.easier.dataset.level = lower; ui.easier.textContent = `Fly it on ${LEVELS[lower].name}`; if (ui.toHangar) ui.toHangar.hidden = true; }          // (five buttons are enough)
  }
  const main = back && ui.from ? ui.from : r.won && !ui.next.hidden ? ui.next : ui.again;            // lost: the natural next step is to fly it again
  ui.next.classList.toggle('main', main === ui.next); ui.again.classList.toggle('main', main === ui.again); ui.from?.classList.toggle('main', main === ui.from);
  open('debrief', main);
}

// What is said as an act's last mission is won: what is over, and what opens. (One who has gone past missions that came in later is told how many of them are left.)
function overWords(a) {
  const next = ACTS[a.act], left = sumUp(a.missions, saved), n = left.missions - left.cleared, on = made(next ?? {}) ? `, and ${next.missions[0].name} opens the ${nth(next.act)}` : '';
  if (a.act === ACTS.length) return `The war's over. Go outside.${n ? ` (${n === 1 ? 'One mission' : `${inWords(n)[0].toUpperCase()}${inWords(n).slice(1)} missions`} of the last act ${n === 1 ? 'is' : 'are'} still there to fly.)` : ''}`;          // (nothing comes after the last act)
  return n ? `The last of the ${nth(a.act)} act is won${on}. ${n === 1 ? 'One mission' : `${inWords(n)[0].toUpperCase()}${inWords(n).slice(1)} missions`} of it ${n === 1 ? 'is' : 'are'} still to fly.` : `The ${nth(a.act)} act is over${on}.`;
}
// The page at the end of an act: every mission's best rank and quickest time, the totals, the act's last words, and what comes next. For an act whose last mission is won.
function showEnd(n = 1) {
  const a = ACTS[n - 1], c = a && standingOf(saved, rowsOf())[n - 1];
  if (!ui.end || !c?.won) return showList();
  const next = ACTS[n], words = a.closing.filter(k => LINES[k]), first = made(next ?? {}) ? rowsOf().find(x => x.id === next.missions[0].id) : null;
  ui.endWords.textContent = '';
  { let who = ''; for (const k of words) { const by = speaker(k), p = el('p'); if (by !== who) p.append(el('b', 'who', who = by), ' '); p.append(LINES[k].text); ui.endWords.append(p); } }
  if (ui.endSub) ui.endSub.textContent = `Ember One · act ${inWords(n)} · ${c.done ? `${inWords(c.missions)} missions` : `${c.cleared} of ${c.missions} missions`}`;
  { const h = ui.end.querySelector?.('h2'); if (h) h.textContent = n === ACTS.length ? 'Campaign complete' : c.done ? `Act ${inWords(n)} complete` : `Act ${inWords(n)} is won`; }
  if (ui.end.dataset) ui.end.dataset.act = n;
  { const p = game.menus?.actPic?.(a.id); if (p) document.body.style.setProperty('--pic-end', `url(${p})`); }          // (the country it was fought over)
  // (what comes next: the first mission of the next act still to be won, or what he left behind in this one)
  const on = c.next ?? (first && !first.cleared ? first : first && rowsOf().find(x => x.act === next.act && x.unlocked && !x.cleared)) ?? null, lead = !!(on && ui.endAct);
  if (ui.endAct) { ui.endAct.hidden = !on; ui.endAct.textContent = on && on.act !== n ? `Act ${inWords(on.act)}` : 'Next mission'; ui.endAct.dataset.mission = on?.id ?? ''; if (on) ui.endAct.dataset.say = on.name; else delete ui.endAct.dataset.say; ui.endAct.classList.toggle('main', lead); ui.endMenu?.classList.toggle('main', !lead); }
  ui.endLetter.textContent = c.rank ?? '';
  ui.endTotal.textContent = `${num(c.score)} points`;
  const letters = ['S', 'A', 'B', 'C'].filter(k => c.ranks[k]).map(k => `${c.ranks[k]} ${k}`).join(', ');
  ui.endBest.textContent = `${letters} · ${c.time < 3600 ? clock(c.time) : `${Math.floor(c.time / 3600)} h ${Math.floor(c.time / 60) % 60} min`} in all`;
  ui.endNote.textContent = (a.missions.length === PER_ACT ? `${a.boss} is down. ` : '') + (!c.done ? `${c.missions - c.cleared} of its missions ${c.missions - c.cleared === 1 ? 'is' : 'are'} still to fly.` : c.rank === 'S' ? 'An S on every mission. There\'s nothing left to prove here.'
    : 'The overall rank is your lowest.');
  // (round 7) a campaign won on Normal is offered again on Hard, where the arsenal lets the level be set
  if (ui.endHard) ui.endHard.hidden = !(c.level === 'normal' && game.arsenal?.setLevel);
  ui.endTable.textContent = '';
  for (const r of c.rows) {
    ui.endTable.append(el('span', 'no', String(r.number)), el('span', '', r.name), el('b', '', r.rank ?? '-'), el('span', '', r.time ? clock(r.time) : '-'), el('span', '', r.cleared ? num(r.score) : '-'));
  }
  // which aircraft have a whole campaign of their own behind them
  if (ui.endJets) {
    const all = c.aircraft.filter(a => a.all).map(a => a.name), top = c.aircraft[0];
    const names = all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0];
    const words = all.length ? `All ${c.missions} flown in: ${names}.` : top ? `No single aircraft has flown all ${c.missions} yet: the ${top.name} has ${top.cleared}.` : '';
    ui.endJets.textContent = words; ui.endJets.hidden = !words;
  }
  open('end', lead ? ui.endAct : ui.endMenu);
  if (n === ACTS.length) import('./goodnight.js').then(g => g.endPage(ui.end)).catch(() => {}); else for (const k of ['#end-night', '#end-witness']) ui.end.querySelector?.(k)?.remove();          // (the last act's page has his name on it, and the way back to the page he signed: goodnight.js)
  hush();
  words.forEach((k, i) => game.sound?.say?.(k, { pri: 5, wait: 0.6 + i * 0.1, ttl: 40, every: 1 }));       // (read out once recorded; the words are on the screen)
}

// "Change aircraft" on the briefing: off to the hangar's Jets tab, and back to this briefing when it closes.
function changeAircraft() {
  if (!briefed || !game.hangar?.open) return;
  away = briefed.id;
  hush();
  ui.panel.hidden = true;
  game.hangar.open({ tab: 'jets', mission: briefed });          // (the hangar says which aircraft suit it: src/hangar-suits.js)
  // (however the hangar takes the name of a tab, make sure it is the aircraft that are showing: its own tab button)
  const tab = document.querySelector?.('#hangar [data-hg-tab="jets"]');
  if (tab?.getAttribute?.('aria-pressed') === 'false') tab.click?.();
}
// (The hangar closes to the title screen. That is noticed here, at once where the page can say so and on the next
// frame otherwise, and the briefing is put back with whatever aircraft is now being flown.)
let caughtUp = false;          // paint won before there was a hangar's record to take it has been handed over (the hangar is built after us)
function backFromHangar() {
  if (!caughtUp && game.progress) { caughtUp = true; for (const id in saved) if (saved[id]?.cleared) prizePaint(id); }
  if (!away) return;
  if (game.hangar?.isOpen ?? ($('hangar') ? !$('hangar').hidden : false)) return;
  const id = away;
  away = null;
  if (!game.started) showBrief(id);
}

// ---------------------------------------------------------------- set-up
// Called once by main.js when the game has been built, before the title screen shows.
export function install() {
  saved = readSaved(game.store.get(SAVE, '')); caughtUp = false;
  { const was = game.store.get(KEPT, ''); if (was) { try { kept = JSON.parse(was); } catch { kept = []; } if (!Array.isArray(kept)) kept = []; } else { kept = keptOpen(saved); game.store.set(KEPT, JSON.stringify(kept)); } }      // (anything kept there that is no list: as if nothing were, or every list of missions would fail on it)
  speed = Math.max(1, parseFloat(game.params?.get('mspeed')) || 1);        // test rig: mission time runs faster
  if (game.params?.has?.('rough')) rough(+game.params.get('rough') || 4).catch(e => console.warn('The act in the making did not come:', e));          // (?rough in the address, ?rough=5 for the fifth act: src/acts.js)
  ui = {
    objective: $('objective'), goal: $('ob-goal'), count: $('ob-count'), clock: $('ob-clock'), clockLabel: $('ob-clock-label'), score: $('ob-score'),
    banner: $('mission-banner'), panel: $('mission'), list: $('mission-list'), brief: $('mission-brief'), debrief: $('mission-debrief'), rows: $('mission-rows'),
    brSub: $('br-sub'), brName: $('br-name'), brWords: $('br-words'), brPlan: $('br-plan'), brExpect: $('br-expect'), brLimits: $('br-limits'), launch: $('br-launch'),
    dbSub: $('db-sub'), dbTitle: $('db-title'), dbRank: $('db-rank'), dbLetter: $('db-letter'), dbRankLabel: $('db-rank-label'), dbTotal: $('db-total'), dbBest: $('db-best'),
    dbNote: $('db-note'), dbEarned: $('db-earned'), dbTable: $('db-table'), next: $('db-next'), again: $('db-again'), easier: $('db-easier'),
    leakBox: $('ob-leak-box'), leaks: $('ob-leaks'), leakLabel: $('ob-leak-label'), brTip: $('br-tip'), toHangar: $('db-hangar'),
    restart: $('restart'), enemiesRow: document.querySelector('#menu [data-enemies]')?.closest('.row') ?? null,
    brJet: $('br-jet'), brSuits: $('br-suits'), change: $('br-change'), listSub: $('list-sub'), toEnd: $('list-end'), listName: $('list-name'), flip: $('list-flip'),
    end: $('mission-end'), endWords: $('end-words'), endLetter: $('end-letter'), endTotal: $('end-total'), endBest: $('end-best'), endNote: $('end-note'),
    endTable: $('end-table'), endMenu: $('end-menu'), endJets: $('end-jets'), endHard: $('end-hard'), endSub: $('end-sub'), endAct: $('end-act'), from: $('db-from'), acts: $('mission-acts'), close: $('mission-close'),
    veil: $('m-veil'), low: $('ob-low'), lowHigh: $('ob-high'), lowWord: $('ob-beam-word'), lowBar: $('ob-beam'), lowFill: $('ob-beam-fill'),
    prove: $('mission-prove'), pvSub: $('pv-sub'), pvName: $('pv-name'), pvResult: $('pv-result'), pvTime: $('pv-time'), pvMedal: $('pv-medal'), pvBest: $('pv-best'),
    pvWords: $('pv-words'), pvNote: $('pv-note'), pvTable: $('pv-table'), pvPicks: $('pv-picks'), pvBack: $('pv-back'), pvFly: $('pv-fly'),
  };

  game.missions = {
    get list() { return rowsOf(game.progress?.airframe?.id ?? null); },       // every act that is made, in order (`act`, `number`; `mine`: the best of the aircraft being flown)
    get acts() { return standingOf(saved, rowsOf(game.progress?.airframe?.id ?? null)); },       // how each of the eight stands (src/acts.js)
    get next() { return nextOf(rowsOf()); },       // the first mission still to be won
    listAt(id) { side = byId(id)?.rival ? 'rivals' : 'missions'; if (!game.started) showList(id); },          // the list with that mission's row in the ring
    showActs, showAct, showEnd, shut: close, showRivals() { side = 'rivals'; came = 'acts'; showList(); }, get part() { return ui.list && !ui.list.hidden && !ui.panel.hidden && side === 'missions' ? part : null; },
    get left() { return leftOff(); }, takeUp,      // a mission the page went away in the middle of (src/left-off.js)
    get current() { return run ? run.mission : null; },
    get run() { return run; },             // the flight in progress (score so far, phase): for tests and other parts
    get goal() { return goal; },           // what this mission's bombers are making for ({ x, z, reach }), or null
    get bombers() { return bombers; },     // and the bombers still on their way to it
    get cargo() { return cargo; },         // the cargo ships still under way
    get marks() { return marks; },         // the places worth pointing at now: [{ x, y, z, name }] (the `at` of 'mission:objective')
    get targets() { return targets; },     // the ground targets of this mission still standing
    get convoy() { return drove; },       // the transports of an escort (src/mission-convoy.js: ships, facts, line), or null
    get hunt() { return hunt; },          // the flying fortress as the mission knows it (src/mission-fortress.js: state, facts), or null
    get pair() { return duo; },            // the two of Hard Frost: { list, left, down }
    get job() { return job; },            // what runs a mission of the second act (src/mission-act2.js), or null
    get boat() { return boat; },          // the submarine as the mission knows her (src/mission-longarms.js: facts), or null
    get watch() { return watch; }, get dishes() { return dishes; }, get awake() { return awake; },       // a low run: how sure the radars are, the radars, the posts awake
    get friends() { return mates; },       // the friendly aircraft this mission has sent in
    get campaign() { const rows = rowsOf(); return { ...sumUp(MISSIONS, saved), all: { missions: rows.length, cleared: rows.filter(x => x.cleared).length, next: nextOf(rows)?.name ?? null }, now: (a => (a ? { act: a.act, name: a.name, cleared: a.cleared, missions: a.missions } : null))(standingOf(saved, rows)[(nextOf(rows)?.act ?? 0) - 1]) }; },       // the first act's: { done, cleared, missions, score, time, ranks, rank, rows }; `all`: how the whole story stands, over every act there is; and `now`: the act his next mission is in, or null
    get extras() { return extras(game.progress?.airframe?.id ?? null); },       // the extras after the campaign, in the order of their story (src/mission-needle.js)
    get daily() { const m = daily(!run), rec = diary(); return { mission: m, key: m.daily.key, today: dayOf(rec, m.daily.key), streak: streakOn(rec, m.daily.key), longest: rec.longest ?? 0, days: rec.days ?? 0 }; },      // the daily sortie (src/mission-daily.js)
    // the rivals (src/mission-rivals.js): their list as the page shows it, how many are beaten, and the one being fought (the fight's own enemy)
    get rivals() { const list = listFor(DUELS, saved, game.progress?.airframe?.id ?? null); return { list, beaten: list.filter(x => x.cleared).length, all: list.length, foe: rival, who: run?.mission.rival ?? null }; },
    get speed() { return speed; }, set speed(v) { speed = Math.max(1, +v || 1); },       // test rig: mission time runs faster
    start, open: openCampaign,
    // for the pages of the way in (src/menus.js): what the list says of one mission beside its rows; whether an aircraft suits it; the
    // briefing that is up (`leave`: put it away, the title not coming back; `brief`: put it up again, not read out a second time)
    about, fits: (id, a) => { const m = byId(id); return m ? fit(m, a) : null; }, get briefed() { return ui.brief && !ui.brief.hidden && !ui.panel.hidden ? briefed : null; },
    leave() { hush(); const s = game.sound; if (s?.radio?.cur) s._cut?.(s.radio); ui.panel.hidden = true; }, brief: (id, again) => showBrief(id, again),
    // proving flights (src/mission-proving.js): prove(kind) flies one; `course` is the one being flown; proving says
    // which course suits the aircraft being flown and the quickest times kept
    // openProving(kind) shows the card for a course (what it asks, the medal times, this aircraft's best) with
    // "Fly" on it; `proved` is how the last one came out
    prove, openProving, get course() { return lap; }, get proved() { return proved; },
    // listFor(id): the mission list as that aircraft has flown it (`mine` on each row), with its proving times and medals
    listFor: rowsFor,
    get proving() { return { courses: COURSES, mine: courseFor(game.progress?.airframe), flies: fliesFor(game.progress?.airframe), best: readProving(game.store.get(PROVE, '')) }; },
  };

  const campaign = $('campaign');
  campaign.hidden = false;
  campaign.addEventListener('click', () => { game.sound?.click(); openCampaign(); });
  // Enter on the title screen means "Fly" to the keyboard controls; on this button it means this button
  campaign.addEventListener('keydown', e => { if (e.code === 'Enter') e.stopPropagation(); });
  ui.panel.addEventListener('click', e => { if (e.target.closest('button')) game.sound?.click(); });
  ui.rows.addEventListener('scroll', moreRows, { passive: true }); globalThis.addEventListener?.('resize', () => { if (ui.list && !ui.list.hidden) moreRows(); });
  ui.rows.addEventListener('click', e => { const b = e.target.closest('button[data-mission]'); if (b && !b.disabled) showBrief(b.dataset.mission); else if (e.target.closest('button[data-daily]')) showBrief(DAILY); else if (e.target.closest('button[data-extra]')) { const x = e.target.closest('button[data-extra]'); if (!x.disabled) showBrief(x.dataset.extra); } else if (e.target.closest('button[data-prove]')) showProve(fliesFor(game.progress?.airframe)); });
  ui.pvPicks?.addEventListener('click', e => { const b = e.target.closest('button[data-course]'); if (b && !b.disabled) showProve(b.dataset.course); });
  ui.pvBack?.addEventListener('click', () => {
    // a flight (or its card) asked for from the hangar leads back to the hangar, on its aircraft
    if (from === 'hangar' && game.hangar?.open) { from = null; hush(); ui.panel.hidden = true; game.hangar.open({ tab: 'jets' }); }
    else if (ui.pvFly.dataset.done) showProve(carded); else { side = 'rivals'; showList(); }
  });
  ui.pvFly?.addEventListener('click', () => prove(carded, true));
  // (from an act's missions back to the acts, and from the rivals to where he came from)
  $('mission-close').addEventListener('click', () => { if (game.menus?.acts && (side !== 'rivals' || came) && showActs(part)) return; close(); });
  // (a briefing opened straight from the title, by "Next: ...", goes back there: hangar.js toMissions)
  $('br-back').addEventListener('click', () => { hush(); if (game.sound?.radio?.cur) game.sound._cut?.(game.sound.radio); if (game.missions?.direct) { game.missions.direct = false; close(); return; } side = briefed?.rival ? 'rivals' : 'missions'; if ((briefed?.daily || (last === 'acts' && !briefed?.rival)) && showActs(briefed?.daily ? 'daily' : null)) return; showList(briefed?.id); });
  ui.launch.addEventListener('click', () => { if (briefed) start(briefed.id); });
  $('db-menu').addEventListener('click', close);
  ui.again.addEventListener('click', () => { if (result) start(result.id); });
  ui.easier?.addEventListener('click', () => { const id = ui.easier.dataset.level; if (!result || !game.arsenal?.setLevel?.(id)) return; start(result.id); game.toast?.(`${LEVELS[id].name} from now on: see the menu`); });
  ui.from?.addEventListener('click', () => { if (result?.checkpoint) start(result.id, result.checkpoint); });
  ui.next.addEventListener('click', () => { if (ui.next.dataset.mission) showBrief(ui.next.dataset.mission); else showEnd(+ui.next.dataset.act || 1); });
  ui.change?.addEventListener('click', changeAircraft);
  ui.toEnd?.addEventListener('click', () => showEnd(+ui.toEnd.dataset.act || 1));
  ui.flip?.addEventListener('click', () => { hush(); if (side === 'rivals' && showActs()) return; turnList(); ui.flip.focus?.({ preventScroll: true }); });
  ui.endMenu?.addEventListener('click', close);
  // "Fly it again on Hard": the level is set (and kept, as when it is set in the menu) and the list of missions opens
  ui.endHard?.addEventListener('click', () => { hush(); game.arsenal?.setLevel?.('hard'); if (game.menus?.acts) showAct(+ui.end.dataset?.act || 1); else showList(); });
  ui.endAct?.addEventListener('click', () => { hush(); if (ui.endAct.dataset.mission) showBrief(ui.endAct.dataset.mission); });
  $('end-list')?.addEventListener('click', () => { hush(); const n = +ui.end.dataset?.act || null; if (!showActs(n)) showList(); });        // (the closing words still waiting are dropped)
  const hg = $('hangar');
  if (hg && typeof MutationObserver === 'function' && hg.nodeType === 1) new MutationObserver(backFromHangar).observe(hg, { attributes: true, attributeFilter: ['hidden'] });
  on('frame', backFromHangar);
  ui.restart.addEventListener('click', restart);
  // from the debrief straight to the hangar, to spend what the sortie earned (the hangar closes back to the title)
  ui.toHangar?.addEventListener('click', () => { hush(); ui.panel.hidden = true; game.hangar?.open?.(); });

  // (round 8) a notice asked for while a proving flight's opening words are up is noted here, whoever asked for it,
  // and shown as the words come down (wordsUp)
  const tn = game.ui?.toast;
  if (tn && typeof MutationObserver === 'function' && tn.nodeType === 1) new MutationObserver(() => { if ((lap && intro > 0) || card > 0) held = true; }).observe(tn, { childList: true });

  on('begin', onBegin);
  on('tick', onTick);
  on('kill', onKill);
  on('through', onThrough);
  on('arrive', onArrive);
  on('respawn', onRespawn);
  on('friend:down', onFriendDown);
  on('driven', e => { if (run && !run.over) job?.driven?.(e); });
  // a transport under fire: its captain says so, once in a while; and when it has lost half of what it can take
  on('friend:hit', f => { if (!run || run.over || !(drove?.has(f) || job?.has?.(f)) || !f.alive || f.hp <= 0) return; const c = run.mission.calls ?? {}, half = f.hp < f.maxHp * 0.5; if (job?.shot) job.shot(); else if (half && c.hit) say(c.hit, 5, 0.3, 5, 40); else if (c.fire) say(c.fire, 4, 0.3, 4, 45); });
  // the flying fortress loses a part, or its core and with it the fight (counted then: nothing it does after matters)
  for (const ship of ['fortress', 'longnight']) {
  on(`${ship}:part`, p => { if (!run || run.over || !hunt) return; hunt.part(p.kind); run.part(FORT[p.kind]?.score ?? 0, p.by); });
  on(`${ship}:phase`, p => { if (!run || run.over || !hunt || p.phase !== 'falling') return; hunt.part('core'); run.part(FORT.core.score, p.fortress?.by ?? null); });
  }
  // the same for the Ironwake
  on('cruiser:part', p => { if (!run || run.over || !run.mission.cruiser) return; hunt.part(p.kind); run.part(game.combat.cruiser.S.kinds[p.kind]?.score ?? 0, p.by); });
  on('cruiser:phase', p => { if (!run || run.over || !run.mission.cruiser || p.phase !== 'falling') return; run.part(game.combat.cruiser.S.kinds.core.score, p.fortress?.by ?? null); });
  // and the submarine: what she does, and each of her missiles that gets through
  for (const what of ['up', 'dive', 'down']) on('sub:' + what, () => { if (run && !run.over) boat?.news(what); });
  on('sub:fire', (e, more) => { if (run && !run.over) boat?.news('fire', more); });
  on('sub:part', p => { if (!run || run.over || !boat) return; boat.part(p.part?.k?.worth); run.part(p.part?.k?.score ?? 200, p.by); });
  on('sub:phase', p => { if (!run || run.over || !boat || p.phase !== 'falling') return; boat.news('down'); run.part(BROKEN, p.fortress?.by ?? null); });
  on('pair:hunt', (e, m, side) => pairSays('hunt', e, side)); on('pair:swap', e => pairSays('swap', e)); on('pair:alone', e => pairSays('alone', e));
  on('winged:hit', () => { if (run && !run.over && boat) { boat.arrived(); leaked(); } });
  on('lightning', () => { if (run && !run.over && hunt) hunt.flash(); });
  on('hud', drawBeams);
  on('pause', onPause);
  on('end', onEnd);
  on('medal', m => { if (m?.name && medals.length < 20 && !medals.includes(m.name)) medals.push(m.name); });
  on('level:change', l => { if (run && !run.over) run.eased(levelName(l)); if (lap && !lap.over) lap.eased(levelName(l)); });
}
