// Mission rules: the thinking half of a mission, with no page and no 3D in it, so it runs in plain Node for the
// tests (tools/missiontest.node.mjs). src/missions.js tells it what is happening in the fight and does what it
// asks for; src/mission-data.js holds the missions themselves and says what a mission is made of.

// points for shooting down each kind of enemy, and for everything else that moves the score
export const POINTS = { fighter: 500, drone: 300, heavy: 900, ace: 1500, jammer: 800, gunship: 1200, winged: 400, heli: 400, lifter: 500, skimmer: 1400, cargo: 700, escort: 1500 };
export const SHIP = { cargo: true, escort: true };       // the kinds that are sunk, not shot down
// Ground targets are scored apart from jets and ships (a missile site is not a missile kill): by what they are.
export const TARGETS = { gun: 600, missile: 700, radar: 500, fuel: 400 };
// (ward: each transport brought across, in an escort; seen: each time a radar gets a good look at the jet on a low
// run, and unseen: the bonus for reaching the target without that happening once; being seen costs no more than twice,
// or a first winner who flew all of it a little too high would go home with nothing)
export const SCORE = { gun: 250, clear: 2000, second: 10, damage: 4, loss: 1000, leak: 750, ward: 1200, seen: 800, unseen: 1500, spared: 0.6, least: 1000 };       // (least: what a mission that was won is worth whatever it cost: a slow pilot won White Water and Low Tide for nothing at all. spared: the share of their points that jets are worth which were never called in, in Heavy Weather)
// The words for whatever must not get through in a mission: bombers unless the mission says otherwise (`through`).
const BOMBERS = { one: 'A bomber', many: 'bombers', row: 'Bombers through', why: 'Too many bombers got through' };
export const leakWords = mission => mission?.through ?? BOMBERS;
// Does this mission send ships in?
export const hasShips = mission => !!mission?.phases?.some(p => p.groups?.some(g => g.ships));
// Does it put targets on the ground?
export const hasSites = mission => !!mission?.phases?.some(p => p.groups?.some(g => g.sites));
export const RANKS = ['S', 'A', 'B', 'C'];

// What the difficulty level (the arsenal's Easy, Normal, Hard) does to a mission, on top of what it does to the
// enemy: the score is multiplied; lives and the bombers that may get through are added to. (Time allowed could be
// multiplied too, but every level has the same clock for now, because Sundial says the minutes out loud.)
export const LEVELS = {
  easy: { name: 'Easy', score: 0.8, time: 1, lives: 1, leaks: 1 },
  normal: { name: 'Normal', score: 1, time: 1, lives: 0, leaks: 0 },
  hard: { name: 'Hard', score: 1.25, time: 1, lives: 0, leaks: -1 },
};
// A mission's own limits at a level: { level, lives, time (0: none), leaks (0: nothing to guard), score }.
export function limits(mission, level) {
  const id = LEVELS[level] ? level : 'normal', L = LEVELS[id];
  return {
    level: id, score: L.score,
    lives: mission.lives === 0 ? 0 : (mission.lives ?? 2) + L.lives,       // (one life is one life, on Easy too)
    time: mission.time ? Math.round(mission.time * L.time) : 0,
    leaks: mission.leaks ? Math.max(1, mission.leaks + L.leaks) : 0,
  };
}

// The world repeats every 65,536 m: the short way from one place to another along one axis.
export const WORLD = 65536;
export const wrap = d => d - WORLD * Math.round(d / WORLD);

// Where to ask the fight for a group that is placed by the goal: `run` metres from the goal, `side` degrees round
// it from the line that runs from the goal out through the player. Answers as the fight wants it: a bearing
// (degrees right of the player's nose) and a distance from the player. `out` is filled in and returned.
export function placeBy(goal, px, pz, fx, fz, run, side, out = {}) {
  let ux = wrap(px - goal.x), uz = wrap(pz - goal.z);
  const d = Math.hypot(ux, uz);
  if (d < 1) { ux = 0; uz = 1; } else { ux /= d; uz /= d; }
  const a = side * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const wx = goal.x + (ux * c - uz * s) * run, wz = goal.z + (ux * s + uz * c) * run;       // the place itself
  const dx = wrap(wx - px), dz = wrap(wz - pz), f = Math.hypot(fx, fz) || 1;
  const ahead = (dx * fx + dz * fz) / f, right = (dx * -fz + dz * fx) / f;
  out.x = wx; out.z = wz;
  out.distance = Math.max(600, Math.hypot(dx, dz));
  out.bearing = Math.atan2(right, ahead) * 180 / Math.PI;
  return out;
}

// 95 seconds -> "1:35"
export function clock(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// The kinds of objective a phase can have. Each looks at how the phase is going and says how far along it is:
//   done, total   the count the player sees ("3 / 4"); seconds for a timed one
//   left          for a timed one, the seconds still to go (shown as a clock instead of a count)
//   complete      the phase is finished
//   failed        a reason, if this objective has lost the mission (a friend was shot down, say)
// To add a kind ('protect' a friend, 'targets' on the ground or at sea), add an entry here. It is called as
// (the objective's data, the phase's counts, facts): `facts` is whatever src/missions.js reads from the game each
// frame, so it can carry the friend's health or the targets left.
//   far           for a place to reach or to get away from, the metres still to go (shown in kilometres)
const P = { done: 0, total: 0, complete: false, left: undefined, failed: undefined, far: undefined };       // one answer, used again each frame
const answer = (done, total, complete, left, failed, far) => { P.done = done; P.total = total; P.complete = complete; P.left = left; P.failed = failed; P.far = far; return P; };
export const OBJECTIVES = {
  destroyAll: (o, st) => answer(Math.min(st.kills, st.total), st.total, st.pending.length === 0 && (st.kills >= st.total || st.alive === 0)),
  destroy: (o, st) => answer(Math.min(st.kills, o.count), o.count, st.kills >= o.count),
  // one against one: over when he is down (or gone). No count: missions.js shows his armour instead
  duel: (o, st) => answer(0, 0, st.pending.length === 0 && !st.fresh && (st.kills >= st.total || st.alive === 0)),
  survive: (o, st) => answer(Math.min(o.seconds, Math.floor(st.time)), o.seconds, st.time >= o.seconds, Math.max(0, o.seconds - st.time)),
  // every bomber this phase sends has been dealt with: shot down, or through to what it was after (the count of
  // those through, and losing the mission by it, belong to the whole flight: see leak() below)
  // (facts.bombers is how many are still on their way; it was counted before this frame's arrivals, so a frame
  // that sent some in is never the one that finishes)
  protect: (o, st, f) => answer(Math.min(st.stopped, st.heavies), st.heavies, !st.fresh && st.pending.length === 0 && (f?.bombers ?? 0) === 0),
  // every cargo ship this phase sends has been dealt with: sunk, or through to where it was going (facts.cargo is
  // how many are still under way; the escorts are the player's to sink or to leave, and jets still to come do not
  // hold the end up: a pilot quick enough never meets them)
  sink: (o, st, f) => answer(Math.min(st.sunk, st.cargo), st.cargo, !st.fresh && !st.pending.some(g => g.ships) && (f?.cargo ?? 0) === 0),
  // every ground target the mission has put down so far is destroyed; or, with `kind`, every one of that kind
  // ("the radar first"). The count is the whole mission's, not the phase's, so a target knocked out early still
  // shows. facts.targets is how many still stand and facts.kinds how many of each kind; jets do not hold the end up.
  targets: (o, st, f, run) => {
    const placing = st.fresh || st.pending.some(g => g.sites);
    if (o.kind) {       // (`or`: another kind that takes its place where there is one)
      const kind = o.or && run?.placed?.[o.or] ? o.or : o.kind, all = run?.placed?.[kind] ?? 0, left = f?.kinds?.[kind] ?? 0;
      return answer(Math.max(0, all - left), all, !placing && left === 0);
    }
    const all = run?.sites ?? 0;
    return answer(Math.min(run?.wrecked ?? 0, all), all, !placing && (f?.targets ?? 0) === 0);
  },
  // see the transports along their way: this phase is over when the convoy has come `to` of it (1: all the way
  // across). facts.convoy is { alive, total, along, length, speed }; with none left the mission is lost. The clock
  // shown is the time until they are across, however many phases that takes.
  escort: (o, st, f) => {
    const c = f?.convoy;
    if (!c) return answer(0, 0, false);
    return answer(c.alive, c.total, c.alive > 0 && c.along >= (o.to ?? 1) * c.length, Math.max(0, (c.length - c.along) / c.speed), c.alive > 0 ? undefined : 'convoy');
  },
  // come within `within` metres of the mission's place, or get `beyond` metres away from it. facts.range is how
  // far off the jet is over the ground; the readout counts the kilometres down.
  reach: (o, st, f) => answer(0, 0, !f?.dead && st.time >= (o.least ?? 0) && (f?.range ?? Infinity) <= o.within, undefined, undefined, Math.max(0, (f?.range ?? 0) - o.within)),
  // the flying fortress (src/mission-fortress.js; facts.fort is what it says of itself). find: it has been found in the
  // cloud (what is shown is how far off its echo is). parts: so many of these `kinds` are gone, over the whole
  // mission and whoever did it. drop: it has sunk under `below` metres. core: its core is gone (tenths of it shot away
  // are counted). clear: it is in the sea, and the player is in the air (the seconds shown are its fall's).
  find: (o, st, f) => answer(0, 0, !!f?.fort && f.fort.state !== 'hidden', undefined, undefined, f?.fort?.echo ?? 0),
  parts: (o, st, f) => { let n = 0; for (const k of o.kinds) n += f?.fort?.gone[k] ?? 0; return answer(Math.min(n, o.count), o.count, n >= o.count || broken(f)); },
  drop: (o, st, f) => answer(0, 0, !!f?.fort && (broken(f) || f.fort.high <= o.below), undefined, undefined, Math.max(0, (f?.fort?.high ?? 0) - o.below)),
  // the cruiser (src/mission-ironwake.js). close: come within so many metres of her. strip: her magazine lies open
  // (the count is what her parts are worth: the engine room is worth two)
  close: (o, st, f) => answer(0, 0, !!f?.fort && !f.dead && (f.fort.dist <= o.within || f.fort.open), undefined, undefined, Math.max(0, (f?.fort?.dist ?? Infinity) - o.within)),
  strip: (o, st, f) => answer(Math.min(f?.fort?.worn ?? 0, f?.fort?.opens ?? 5), f?.fort?.opens ?? 5, !!f?.fort && (!!f.fort.open || broken(f))),
  // the submarine (src/mission-longarms.js; facts.boat is what it says of itself). salvo: the first of her missiles have all
  // been dealt with, shot down or through. boat: she is on the bottom, and nothing of hers is still in the air.
  salvo: (o, st, f) => answer(Math.min(f?.boat?.stopped ?? 0, f?.boat?.first ?? 0), f?.boat?.first ?? 0, !!f?.boat && (f.boat.down || f.boat.done)),
  boat: (o, st, f) => answer(f?.boat?.gone ?? 0, f?.boat?.parts ?? 0, !!f?.boat && f.boat.down && f.boat.flying === 0),
  // the two who wait over the glacier (src/mission-hardfrost.js): both are down. (Counted by who they are, not by how many jets fell.)
  pair: (o, st, f) => answer(f?.pair?.down ?? 0, (f?.pair?.down ?? 0) + (f?.pair?.left ?? 2) || 2, !st.fresh && st.pending.length === 0 && (f?.pair?.left ?? 1) === 0),
  core: (o, st, f) => answer(f?.fort ? Math.min(10, Math.floor((1 - f.fort.core) * 10)) : 0, 10, !!f?.fort && broken(f)),
  clear: (o, st, f) => answer(0, 0, f?.fort?.state === 'down' && !f.dead, f?.fort?.left ?? 0),
  // a part that somebody else runs (src/mission-act2.js, JOBS): facts.job says how it is going
  // (`at`: the part it speaks of: as one part gives way to the next it has not looked at the new one yet)
  job: (o, st, f, run) => { const j = f?.job; return j && j.at === run?.phase ? answer(j.done ?? 0, j.total ?? 0, !!j.complete && !f.dead, j.left, j.failed, j.far) : answer(0, 0, false); },
  escape: (o, st, f) => answer(0, 0, !f?.dead && (f?.range ?? 0) >= o.beyond, undefined, undefined, Math.max(0, o.beyond - (f?.range ?? 0))),
};
// Metres still to go as the readout says it: whole tenths under three kilometres, halves further off.
export const km = m => `${(m < 3000 ? Math.ceil(m / 100) / 10 : Math.round(m / 500) / 2).toFixed(1)} km`;

// (`parts` on a phase's friends: they come once so many of each kind of part are gone)
const enough = (want, gone) => { if (!gone) return false; for (const k in want) if (!(gone[k] >= want[k])) return false; return true; };
const broken = f => f?.fort?.state === 'falling' || f?.fort?.state === 'down';
// Parts that keep to the times they give for sending enemies in, though the sky be empty: something else sets their pace.
const PACED = { survive: true, escort: true, find: true, parts: true, drop: true, core: true, clear: true, close: true, strip: true, salvo: true, boat: true, job: true };
const TALLIED = ['spared', 'sparePoints', 'parts', 'partPoints', 'friendParts', 'time', 'kills', 'gunKills', 'killPoints', 'friendKills', 'friendSunk', 'friendWrecks', 'sunk', 'shipPoints', 'wrecked', 'sitePoints', 'damage', 'losses', 'leaks', 'wards', 'wardsLost', 'seen', 'unseen'];
// One flight of one mission. `io` is how it acts on the game; every part of it is optional:
//   spawn(group)      send in a group of enemies; returns how many actually went in (the sky can be full)
//   ships(group)      put a group's ships on the sea ({ ships: [kinds], run, side, speed })
//   sites(group)      put a group's ground targets on the land ({ sites: [{ kind, x, z }] }); returns the kinds
//                     that were placed (or nothing, when every one was)
//   notice(n)         n is { toast, say, kind }: a short notice on screen and/or a radio line
//   objective(o)      the objective to show has changed: { text, done, total, left }
//   friends(f)        send in a phase's friendly aircraft ({ n, bearing, distance, height, hold }); returns how many came
//   friendsHome()     the friends this mission sent turn for home
//   resupply()        a phase is done: re-arm the jet and patch it up
//   extra()           rows of the mission's own for the score: [[what, how many, points], ...]
//   keep()            whatever the page wants back if the mission is taken up again from here (see `checkpoint`)
//   end(result)       the mission is over: { won, why, time, kills, gunKills, killPoints, damage, losses }
//
// Checkpoints (round 9). A mission marked `checkpoints: true` notes how things stood as each phase after the first
// began (and, inside a long phase, at each of its `checks`, in seconds): `run.checkpoint`. Hand that to a new run
// (`from`) and it takes the mission up there: the score, the time and the damage so far come with it, and the
// lives are given afresh. Such a flight says `resumed`, and cannot be ranked S.
export class MissionRun {
  constructor(mission, io = {}, level = 'normal', from = null) {
    this.mission = mission; this.io = io;
    this.lim = limits(mission, level);   // lives, time and leaks allowed at this difficulty
    this.leaks = 0;                 // bombers that got through
    this.time = 0;                  // seconds flown
    this.phase = -1;                // which phase is being flown
    this.st = null;                 // that phase's own counts; null between phases
    this.gap = mission.lead ?? 2;   // seconds of quiet before the next phase begins
    this.kills = 0; this.gunKills = 0; this.killPoints = 0;
    this.friendKills = 0;           // jets a friendly aircraft shot down: off the count of jets left, never the player's
    this.friendSunk = 0; this.friendWrecks = 0;       // ships sunk and sites wrecked by friends: counted, and worth nothing
    this.sunk = 0; this.shipPoints = 0;     // ships are counted apart from jets
    this.sites = 0; this.placed = {};       // ground targets put down so far, in all and of each kind
    this.wrecked = 0; this.sitePoints = 0;  // and those destroyed
    this.parts = 0; this.partPoints = 0; this.friendParts = 0;       // pieces of the flying fortress shot away: the player's, their points, and a friend's
    this.spared = 0; this.sparePoints = 0;  // jets that never came because whoever would have called them in was gone
    this.damage = 0; this.losses = 0;
    this.wards = 0; this.wardsLost = 0;     // the transports of an escort: how many set out, and how many were shot down
    this.seen = 0; this.unseen = false;     // a low run: times a radar got a good look at the jet, and whether the target was reached without one
    this.over = false; this.result = null;
    this.shown = { text: '', done: 0, total: 0, left: undefined, far: undefined };      // the objective as last shown
    this._dmg = 0; this._warned = false;
    this.checkpoint = null; this.resumed = false; this._lossesWere = 0; this._from = null;
    if (from) {
      const t = from.tally;
      for (const k of TALLIED) if (t[k] != null) this[k] = t[k];
      this.sites = t.sites; this.placed = { ...t.placed };
      this.checkpoint = from; this.resumed = true; this._lossesWere = this.losses; this._from = from;
      this.phase = from.phase - 1;
    }
  }

  // How things stand, for taking the mission up again from here.
  _mark(at = 0) {
    if (!this.mission.checkpoints || (this.phase === 0 && !at)) return;
    const tally = { sites: this.sites, placed: { ...this.placed } };
    for (const k of TALLIED) tally[k] = this[k];
    this.checkpoint = { id: this.mission.id, phase: this.phase, at, tally, keep: this.io.keep?.() ?? null };
  }

  // One of the transports being escorted was shot down. (The last of them ends the mission: see OBJECTIVES.escort.)
  wardDown(left, name = 'A transport') {
    if (this.over) return;
    this.wardsLost++;
    if (left > 0) this.io.notice?.({ kind: 'bad', toast: `${name} is down: ${left} left`, say: this.mission.calls?.ward });
  }

  // A part of the flying fortress was shot away. (What the objective counts is the ship's own tally: facts.fort.gone.)
  part(points, by = null) {
    if (this.over) return;
    if (by) { this.friendParts++; this._share(); } else { this.parts++; this.partPoints += points; }
  }

  // A radar has had a good look at the jet.
  spotted() { if (!this.over) this.seen++; }

  // The score as it stands, for the readout while flying.
  get points() { return score(this.mission, this._tally(false)).total; }

  // An enemy was shot down: how ('gun' or 'missile') and what kind it was.
  // A ship that was sunk comes here too, as kind 'cargo' or 'escort'; a ground target as how 'site', with its kind.
  // (`by` is 'friend' when a friendly aircraft did it. What was destroyed is what is counted: a ship a friend sinks
  // is a ship sunk and a site a friend wrecks is a site wrecked, off the objective's count, and worth nothing to the
  // player: no points, and nothing toward the rank.)
  kill(how = 'missile', kind = 'fighter', by = how === 'friend' ? 'friend' : null) {
    if (this.over) return;
    const friend = by === 'friend';
    if (how === 'site' || SHIP[kind]) {
      if (how === 'site') { this.wrecked++; if (friend) this.friendWrecks++; else this.sitePoints += this.mission.worth?.[kind] ?? TARGETS[kind] ?? TARGETS.gun; }
      else {
        this.sunk++; if (friend) this.friendSunk++; else this.shipPoints += POINTS[kind];
        if (this.st && kind === 'cargo') this.st.sunk++;
      }
      if (friend) this._share();
      return;
    }
    // a friend's kill is one jet fewer for the phase and nothing more: not a kill of the player's, no points, and
    // nothing toward the rank. Wingmen who have had their share (`most` between them) are sent home: the rest
    // are the player's to shoot down.
    if (how === 'friend') {
      const st = this.st, fr = st ? this.mission.phases[this.phase]?.friends : null;
      this.friendKills++;
      if (st) { st.kills++; if (kind === 'heavy') st.stopped++; }
      this._share();
      return;
    }
    this.kills++;
    if (how === 'gun') this.gunKills++;
    this.killPoints += POINTS[kind] ?? POINTS.fighter;
    if (this.st) { this.st.kills++; if (kind === 'heavy') this.st.stopped++; }
  }

  // One more for the phase's friends. When they have had their share (`most` between them) they are sent home.
  // (The mission's words for it come two seconds later, round 8: seen in a browser, the fight's own "sunk" notice
  // follows the kill at once and took their place before anyone could read them.)
  _share() {
    const st = this.st, fr = st ? this.mission.phases[this.phase]?.friends : null;
    if (st && fr?.most && ++st.mates >= fr.most && !st.home) { st.home = true; this.io.friendsHome?.(!!fr.gone); if (fr.gone) this._later = { t: 2, n: { kind: 'info', ...fr.gone } }; }       // (quietly when the mission has words of its own for it)
  }

  // A bomber reached what the player is guarding (or a cargo ship got where it was going). Too many and the
  // mission is lost.
  leak() {
    if (this.over) return;
    this.leaks++;
    if (this.st) this.st.through++;
    const max = this.lim.leaks, calls = this.mission.calls ?? {}, one = leakWords(this.mission).one;
    if (max && this.leaks >= max) return this._end(false, 'leak');
    const last = max && this.leaks === max - 1;
    this.io.notice?.({ kind: 'bad', toast: `${one} ${this.mission.through?.did ?? 'got through'}${max ? `: ${this.leaks} of ${max}` : ''}`, say: (last && calls.lastLeak) || (Array.isArray(calls.leak) ? calls.leak[(this.leaks - 1) % calls.leak.length] : calls.leak || 'mLeak') });       // (a list is said in turn; null: nothing this time)
  }

  // The difficulty was changed in the pause menu: the score goes by the easiest level the mission was flown at.
  eased(level) {
    const l = limits(this.mission, level);
    if (l.score < this.lim.score) { this.lim.score = l.score; this.lim.level = l.level; }
  }

  // Once a frame while flying. facts: { alive (enemy jets in the sky), damage (0 to 100), losses, dead, and for a
  // mission with something to guard, bombers (how many are still on their way to it) }.
  update(dt, facts) {
    if (this.over) return;
    const m = this.mission;
    this.time += dt;
    if (this._later && (this._later.t -= dt) <= 0) { const n = this._later.n; this._later = null; this.io.notice?.(n); }
    // damage is added up as it is taken; a repair does not hand it back
    if (facts.damage > this._dmg) this.damage += facts.damage - this._dmg;
    this._dmg = facts.damage;
    this.losses = Math.max(this.losses, this._lossesWere + facts.losses);      // (a mission taken up from a checkpoint has its lives again: only this flight's count against them)
    const lim = this.lim;
    if (facts.losses > lim.lives) return this._end(false, 'down');
    if (lim.time && this.time >= lim.time) return this._end(false, 'time');
    if (lim.time && !this._warned && lim.time - this.time <= 60) {       // a mission against the clock: say when it is nearly up
      this._warned = true;
      if (lim.time > 90) this.io.notice?.({ kind: 'bad', toast: 'One minute left', say: 'mMinute' });
    }

    for (let guard = 0; guard < 4; guard++) {       // (a phase with no rest hands straight on to the next)
      if (!this.st) {
        this.gap -= dt;
        if (this.gap > 0) return;
        this._begin(this.phase + 1);
      }
      const ph = m.phases[this.phase], st = this.st, was = st.time;
      if (!facts.dead) st.time += dt;               // a phase's own clock stops while the player is down
      if (ph.checks) for (const t of ph.checks) if (was < t && st.time >= t) this._mark(t);
      this._send(dt, ph, st, facts);
      const p = OBJECTIVES[ph.objective.type](ph.objective, st, facts, this);
      if ((ph.objective.type === 'reach' || ph.objective.type === 'close') && p.complete && !this.seen) this.unseen = true;
      this._show(ph.goal, p);
      if (p.failed) return this._end(false, p.failed);
      if (!p.complete) return;
      this.io.resupply?.();
      if (ph.done) this.io.notice?.({ kind: 'good', ...ph.done, ...(facts?.job?.said ? { say: null } : null) });      // (said: the job has spoken the part's last words itself, so the plain call would only make the next part's first words wait)
      this.st = null;
      if (this.phase >= m.phases.length - 1) return this._end(true, 'won');
      if (ph.friends && !st.home && !ph.friends.stay) this.io.friendsHome?.();       // wingmen are a phase's own: they leave as it ends, unless told to `stay`
      this.gap = ph.rest ?? 5;
      if (this.gap > 0) return;
      dt = 0;
    }
  }

  _begin(i) {
    const ph = this.mission.phases[i];
    this.phase = i;
    const pending = (ph.groups ?? []).map(g => ({ at: 0, n: 0, ...g })).sort((a, b) => a.at - b.at);       // (a group of ships has no jets: n is 0)
    this.st = {
      time: 0, kills: 0, total: pending.reduce((n, g) => n + g.n, 0), pending, alive: 0, clear: 0, reT: ph.reinforce?.first ?? 0, reN: 0, tip: 0,
      heavies: pending.reduce((n, g) => n + (g.kind === 'heavy' ? g.n : 0), 0), stopped: 0, through: 0, fresh: false,       // for 'protect'
      cargo: pending.reduce((n, g) => n + (g.ships ? g.ships.filter(k => k === 'cargo').length : 0), 0), sunk: 0,             // for 'sink'
      friends: false, mates: 0, home: false,       // the phase's friendly aircraft: sent yet, their kills, sent home
    };
    // taken up again part of the way through a long phase: what was sent before then is not sent again, and the
    // top-ups start at once
    const at = this._from?.phase === i ? this._from.at : 0, st = this.st;
    this._from = null;
    if (at > 0) {
      st.time = at; st.pending = st.pending.filter(g => g.at >= at); st.reT = 2;
      st.total = st.pending.reduce((n, g) => n + g.n, 0);
      while (ph.tips && st.tip < ph.tips.length && ph.tips[st.tip].at <= at) st.tip++;
      this.io.notice?.({ kind: 'info', toast: ph.back ?? ph.goal });
      return;
    }
    if (ph.wake) this.io.wake?.();
    if (ph.fort) this.io.fort?.(ph.fort);
    if (ph.sky) this.io.sky?.(ph.sky);
    if (ph.turn) this.io.turn?.(ph.turn[0], ph.turn[1]);
    if (ph.calm) this.io.calm?.();
    if (!this.resumed || this.checkpoint?.phase !== i) this._mark();
    if (ph.start) this.io.notice?.({ kind: 'info', ...ph.start });
  }

  // Send in whatever is due: the phase's own groups on their times (or early, once the sky has been empty for a
  // moment, so nobody waits about; a phase that is held for a set time keeps to its times), then top-ups while the
  // sky is thinner than the phase wants it.
  _send(dt, ph, st, facts) {
    let alive = facts.alive;
    const early = !PACED[ph.objective.type];      // (the transports set the pace of an escort)
    st.fresh = false;
    st.clear = alive === 0 ? st.clear + dt : 0;
    // (`unless`: a part of the ship that would have called them in. With it gone they never come, and that is worth something too)
    for (let i = st.pending.length - 1; i >= 0; i--) {
      const g = st.pending[i];
      if (!g.unless || !(facts.fort?.gone[g.unless] > 0)) continue;
      st.total -= g.n; st.pending.splice(i, 1); this.spared += g.n; this.sparePoints += Math.round(g.n * (POINTS[g.kind] ?? POINTS.fighter) * SCORE.spared);
    }
    // (what is meant to come together, within half a second, comes together when it comes early too: until round 22 the ace of Wasp Season came alone into a clear sky, and his wedge eighteen seconds after him)
    while (st.pending.length && (st.pending[0].at <= Math.max(st.time, st.along ?? 0) || (early && st.clear > 1.5 && st.time > 0.1))) {
      const g = st.pending[0]; if (g.at > st.time) st.along = g.at + 0.5;
      if (g.sites) {                    // ground targets are built where the mission says
        const put = this.io.sites?.(g), kinds = Array.isArray(put) ? put : g.sites.map(t => t.kind);
        for (const k of kinds) { this.sites++; this.placed[k] = (this.placed[k] ?? 0) + 1; }
        st.fresh = true;
        if (g.toast || g.say) this.io.notice?.({ kind: 'info', toast: g.toast, say: g.say });
        st.pending.shift();
        continue;
      }
      if (g.ships) {                    // ships go on the sea, not in the sky
        this.io.ships?.(g); st.fresh = true;
        if (g.toast || g.say) this.io.notice?.({ kind: 'info', toast: g.toast, say: g.say });
        st.pending.shift();
        continue;
      }
      const sent = Math.min(g.n, this.io.spawn?.(g) ?? g.n);
      alive += sent; st.clear = 0; st.fresh = true;
      if (sent > 0 && !g.told && (g.toast || g.say)) { g.told = true; this.io.notice?.({ kind: 'info', toast: g.toast, say: g.say }); }
      if (sent < g.n) { g.n -= sent; g.at = st.time + 2; break; }       // the sky is full: the rest follow shortly
      st.pending.shift();
    }
    st.alive = alive;                 // (as it is now, this frame's arrivals counted)
    const tips = ph.tips;
    while (tips && st.tip < tips.length && tips[st.tip].at <= st.time) this.io.notice?.({ kind: 'info', ...tips[st.tip++] });
    // friendly aircraft, sent once: a relief flight that arrives, or wingmen for this phase (see `friends` in
    // mission-data.js). They are told of only if some came: a fight with none to send says nothing.
    const fr = ph.friends;
    if (fr && !st.friends && st.time >= (fr.at ?? 0) && (!fr.parts || enough(fr.parts, facts.fort?.gone))) {
      st.friends = true;
      if ((this.io.friends?.(fr) ?? 0) > 0 && (fr.toast || fr.say)) this.io.notice?.({ kind: 'good', toast: fr.toast, say: fr.say });
    }
    const r = ph.reinforce;
    if (!r) return;
    st.reT -= dt;
    if (st.reT > 0) return;
    let want = (r.keep ?? 2) - alive;
    // the last phase of a count sends exactly as many as are needed, so the last kill leaves an empty sky; earlier
    // phases keep the sky stocked and hand on whatever is left
    if (ph.objective.type === 'destroy' && this.phase >= this.mission.phases.length - 1) {
      let waiting = 0;
      for (let i = 0; i < st.pending.length; i++) waiting += st.pending[i].n;
      want = Math.min(want, ph.objective.count - st.kills - alive - waiting);
    }
    if (want <= 0) return;
    const i = st.reN++, bearings = r.bearings ?? [0], kinds = r.kinds ?? [r.kind ?? 'fighter'], sides = r.sides ?? [0];
    const n = Math.min(r.n ?? 1, want);
    // (a top-up can be placed by the goal as a group can: `run` metres from it, on each of `sides` in turn)
    st.alive += Math.min(n, this.io.spawn?.({ n, bearing: bearings[i % bearings.length], distance: r.distance, height: r.height, hold: r.hold, kind: kinds[i % kinds.length], run: r.run, side: sides[i % sides.length] }) ?? n);
    st.reT = r.every ?? 8;
  }

  _show(text, p) {
    const s = this.shown, left = p.left == null ? undefined : Math.ceil(p.left), far = p.far == null ? undefined : p.far < 3000 ? Math.ceil(p.far / 100) * 100 : Math.round(p.far / 500) * 500;
    if (s.text === text && s.done === p.done && s.total === p.total && s.left === left && s.far === far) return;
    s.text = text; s.done = p.done; s.total = p.total; s.left = left; s.far = far;
    this.io.objective?.(s);
  }

  _tally(won) {
    return { won, extra: this.io.extra?.() ?? null, spared: this.spared, sparePoints: this.sparePoints, time: this.time, kills: this.kills, friendKills: this.friendKills, friendSunk: this.friendSunk, friendWrecks: this.friendWrecks, gunKills: this.gunKills, killPoints: this.killPoints, sunk: this.sunk, shipPoints: this.shipPoints, wrecked: this.wrecked, sitePoints: this.sitePoints, damage: this.damage, losses: this.losses, leaks: this.leaks, level: this.lim.level, wards: this.wards, wardsLost: this.wardsLost, across: won ? this.wards - this.wardsLost : 0, seen: this.seen, unseen: this.unseen, parts: this.parts, partPoints: this.partPoints, friendParts: this.friendParts, resumed: this.resumed };
  }

  _end(won, why) {
    this.over = true;
    this.result = { ...this._tally(won), why, phase: this.phase, checkpoint: won ? null : this.checkpoint };
    this.io.end?.(this.result);
  }

  // Leaving before the end (the pause menu's Main menu or Restart): the tally so far, as a mission not won.
  abandon() {
    if (this.over) return this.result;
    this.over = true;
    return this.result = { ...this._tally(false), why: 'quit', phase: this.phase };
  }
}

// The score for a finished (or abandoned) mission: a total, and the rows of the debrief's table as
// [what, how many, points].
export function score(mission, t) {
  const gun = t.gunKills * SCORE.gun;
  const clear = t.won ? SCORE.clear : 0;
  const quick = t.won && mission.par ? Math.max(0, Math.round(mission.par - t.time)) * SCORE.second : 0;
  const damage = -Math.round(t.damage) * SCORE.damage, losses = -t.losses * SCORE.loss, leaks = -(t.leaks ?? 0) * SCORE.leak;
  const ships = t.shipPoints ?? 0, sites = t.sitePoints ?? 0;
  const across = (t.across ?? 0) * SCORE.ward, low = !!(mission.low || mission.cruiser), seen = low ? -Math.min(t.seen ?? 0, 2) * SCORE.seen : 0, unseen = low && t.unseen ? SCORE.unseen : 0;
  const extra = (t.extra ?? []).reduce((n, r) => n + r[2], 0);       // (whatever the mission counts for itself)
  const raw = t.killPoints + extra + ships + sites + (t.partPoints ?? 0) + (t.sparePoints ?? 0) + gun + clear + quick + across + seen + unseen + damage + losses + leaks, sub = Math.max(t.won ? SCORE.least : 0, raw);
  const L = LEVELS[t.level] ?? LEVELS.normal, total = Math.round(sub * L.score);
  const rows = [
    ['Enemies shot down', String(t.kills), t.killPoints],
    ['With the gun', String(t.gunKills), gun],
    ['Mission complete', t.won ? 'Yes' : 'No', clear],
    ['Time', clock(t.time), quick],
    ['Damage taken', `${Math.round(t.damage)}%`, damage],
    ['Shot down', String(t.losses), losses],
  ];
  if (ships || hasShips(mission)) rows.splice(1, 0, ['Ships sunk', String(t.sunk ?? 0), ships]);
  if (sites || hasSites(mission)) rows.splice(1, 0, ['Targets destroyed', String(t.wrecked ?? 0), sites]);
  if (t.friendKills) rows.splice(1, 0, ['Shot down by friends', String(t.friendKills), 0]);       // (said, and worth nothing)
  if (t.friendSunk) rows.splice(1, 0, ['Sunk by friends', String(t.friendSunk), 0]);
  if (t.friendWrecks) rows.splice(1, 0, ['Destroyed by friends', String(t.friendWrecks), 0]);
  if (mission.convoy) rows.splice(1, 0, ['Transports across', `${t.across ?? 0} of ${t.wards || mission.convoy.n}`, across]);
  if (low) rows.splice(1, 0, ['Seen by radar', t.seen ? `${t.seen} ${t.seen === 1 ? 'time' : 'times'}` : t.unseen ? 'Never' : 'No', seen + unseen]);
  if (t.friendParts) rows.splice(1, 0, ['Parts shot away by friends', String(t.friendParts), 0]);
  if (t.spared) rows.splice(1, 0, ['Jets never called in', String(t.spared), t.sparePoints]);
  if (mission.fort || mission.cruiser || mission.boat || mission.night) rows.splice(1, 0, ['Parts shot away', String(t.parts ?? 0), t.partPoints ?? 0]);
  if (t.extra?.length) rows.splice(1, 0, ...t.extra);
  if (mission.leaks) rows.push([leakWords(mission).row, String(t.leaks ?? 0), leaks]);
  if (t.won && sub > raw) rows.push(['Won all the same', 'Yes', sub - raw]);
  if (L.score !== 1) rows.push([`${L.name} difficulty`, `x${L.score}`, total - sub]);
  return { total, rows };
}

// S, A, B or C for a mission that was won; null for one that was not. One taken up again from a checkpoint
// (`resumed`) is an A at best: an S is the whole of it in one go.
export function rank(mission, total, won, resumed = false, level = 'normal') {
  if (!won) return null;
  const r = ranksAt(mission, level);
  return !resumed && total >= (r.S ?? Infinity) ? 'S' : total >= (r.A ?? Infinity) ? 'A' : total >= (r.B ?? Infinity) ? 'B' : 'C';
}
// What each rank takes at a level: the mission's own numbers for it, or Normal's by the level's share of the score.
export function ranksAt(mission, level = 'normal') {
  const r = mission.ranks ?? {}, k = LEVELS[level]?.score ?? 1;
  return level === 'normal' || !LEVELS[level] ? r : r[level] ?? { S: r.S * k, A: r.A * k, B: r.B * k };
}

const better = (a, b) => (a && (!b || RANKS.indexOf(a) < RANKS.indexOf(b)) ? a : b);

// ---- the saved record: { [mission id]: { cleared, rank, score, time } }, best of each kept
export function readSaved(text) {
  try { const o = JSON.parse(text || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; }
}

const HARDER = { easy: 0, normal: 1, hard: 2 };
// Fold one result into the record. Returns a new record; says through `.fresh` what was beaten.
export function mergeBest(saved, id, r) {
  const old = saved[id] ?? {}, next = { ...old };
  const fresh = { rank: false, score: false, cleared: false, fast: false };
  if (r.won && !old.cleared) { next.cleared = true; fresh.cleared = true; }
  // the hardest level it has been won at (round 7: the campaign's report offers Hard to a campaign won on Normal)
  if (r.won && HARDER[r.level] != null && HARDER[r.level] > (HARDER[old.level] ?? -1)) next.level = r.level;
  if (r.won && better(r.rank, old.rank) !== old.rank) { next.rank = r.rank; fresh.rank = true; }
  if (r.won && r.score > (old.score ?? -1)) { next.score = r.score; next.time = Math.round(r.time); fresh.score = true; }
  // the quickest win is kept apart from the best score: they need not be the same flight
  if (r.won && Number.isFinite(r.time) && r.time < (old.fast ?? Infinity)) { next.fast = Math.round(r.time); fresh.fast = old.fast != null; }
  // each aircraft keeps a record of its own beside the overall one (r.craft is { id, name }): its best rank, its
  // best score and its quickest win, under `by` and the aircraft's id, with its name so a list needs no other table
  const j = r.craft?.id;
  if (r.won && j) {
    const was = old.by?.[j] ?? {}, mine = { ...was, name: r.craft.name ?? was.name ?? j, rank: better(r.rank, was.rank) ?? null };
    if (r.score > (was.score ?? -1)) mine.score = r.score;
    if (Number.isFinite(r.time) && r.time < (was.fast ?? Infinity)) mine.fast = Math.round(r.time);
    next.by = { ...old.by, [j]: mine };
  }
  const out = { ...saved, [id]: next };
  Object.defineProperty(out, 'fresh', { value: fresh, enumerable: false });
  return out;
}

// Every mission as the mission list shows it: the first is always open, each of the others once the one before
// it has been cleared.
// `jet` is the id of the aircraft being flown, when that is known: each row then also says what that aircraft has
// done there (`mine`: { rank, time, score }, or null when it has not cleared the mission). A mission cleared
// before aircraft were noted counts for every aircraft: its overall best stands in.
export function listFor(missions, saved, jet = null) {
  return missions.map((m, i) => {
    const s = saved[m.id] ?? {}, unlocked = i === 0 || !!saved[missions[i - 1].id]?.cleared;
    const time = s.cleared ? s.fast ?? s.time ?? null : null, own = jet ? s.by?.[jet] : null, noted = !!s.by && Object.keys(s.by).length > 0;
    const mine = !s.cleared || !jet ? null : own ? { rank: own.rank ?? null, time: own.fast ?? null, score: own.score ?? 0 } : noted ? null : { rank: s.rank ?? null, time, score: s.score ?? 0 };
    // (time: the quickest win in seconds, or for a record kept before that was noted, the time of the best score)
    return { id: m.id, name: m.name, place: m.place, blurb: m.blurb, number: i + 1, unlocked, cleared: !!s.cleared, rank: s.rank ?? null, score: s.score ?? 0, time, mine };
  });
}

// The whole campaign as the closing screen and the mission list show it: is it done, and what was the best of
// each mission. `time` adds up the quickest wins, `score` the best scores; `ranks` counts each letter.
export function campaign(missions, saved) {
  const rows = listFor(missions, saved), ranks = { S: 0, A: 0, B: 0, C: 0 };
  let cleared = 0, total = 0, time = 0;
  for (const r of rows) {
    if (!r.cleared) continue;
    cleared++; total += r.score; time += r.time ?? 0;
    if (r.rank in ranks) ranks[r.rank]++;
  }
  // the letter for the whole of it: the worst rank of them all (an S across the board is the only S)
  const worst = cleared === rows.length ? [...RANKS].reverse().find(k => ranks[k] > 0) ?? null : null;
  // the level the whole campaign has been won at: the easiest of its missions' hardest wins (a win kept before
  // levels were noted counts as Normal's, the level the game starts on); null until every mission is cleared
  const lv = missions.map(m => (HARDER[saved[m.id]?.level] != null ? saved[m.id].level : 'normal')), level = cleared !== rows.length || !rows.length ? null : lv.includes('easy') ? 'easy' : lv.every(l => l === 'hard') ? 'hard' : 'normal';
  // each aircraft's own campaign: how many missions it has cleared (one cleared before aircraft were noted counts
  // for all of them), and whether that is every one. The furthest along comes first.
  const crafts = new Map();
  let loose = 0;
  for (const m of missions) {
    const s = saved[m.id];
    if (!s?.cleared) continue;
    if (!s.by || !Object.keys(s.by).length) { loose++; continue; }
    for (const id in s.by) { const e = crafts.get(id) ?? { id, name: id, cleared: 0 }; e.cleared++; e.name = s.by[id].name ?? e.name; crafts.set(id, e); }
  }
  const aircraft = [...crafts.values()].map(e => ({ id: e.id, name: e.name, cleared: e.cleared + loose, all: e.cleared + loose === missions.length }))
    .sort((a, b) => b.cleared - a.cleared || String(a.name).localeCompare(String(b.name)));
  return { done: rows.length > 0 && cleared === rows.length, cleared, missions: rows.length, score: total, time, ranks, rank: worst, level, rows, aircraft };
}

// Does the aircraft being flown suit a mission? The mission says what it leans on (`suits.by`: 'armour', 'turn',
// 'speed' or 'missiles'); the aircraft's own numbers answer, measured against the first jet's (1 each, 60
// missiles). 'good', 'poor' or null (nothing to say, or not enough known). Advice only: nothing is ever locked.
export function fit(mission, airframe) {
  const by = mission?.suits?.by, a = airframe;
  if (!by || !a) return null;
  const v = by === 'armour' ? a.armour : by === 'turn' ? a.fly?.turn : by === 'speed' ? a.fly?.top : by === 'missiles' ? (a.missiles ?? NaN) / 60 : NaN;
  if (!Number.isFinite(v)) return null;
  return v >= 1.07 ? 'good' : v <= 0.93 ? 'poor' : null;
}

// A spot of fairly level land near (x, z), for standing a ground target on: looked for at fixed points going out
// round it, so it is the same every time. G is the scenery's heightAt. Null when there is none within `reach`
// metres. `out` is filled in and returned.
export function levelSpot(G, x, z, reach = 420, out = {}) {
  for (let n = 0; n < 60; n++) {
    const a = n * 2.4, r = Math.sqrt(n / 60) * reach, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = G(px, pz);
    if (h > 6 && Math.abs(G(px + 25, pz) - h) < 5 && Math.abs(G(px - 25, pz) - h) < 5 && Math.abs(G(px, pz + 25) - h) < 5 && Math.abs(G(px, pz - 25) - h) < 5) { out.x = px; out.z = pz; out.h = h; return out; }
  }
  return null;
}
