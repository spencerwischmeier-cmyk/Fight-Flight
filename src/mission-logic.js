// Mission rules: the thinking half of a mission, with no page and no 3D in it, so it runs in plain Node for the
// tests (tools/missiontest.node.mjs). src/missions.js tells it what is happening in the fight and does what it
// asks for; src/mission-data.js holds the missions themselves and says what a mission is made of.

// points for shooting down each kind of enemy, and for everything else that moves the score
export const POINTS = { fighter: 500, drone: 300, heavy: 900, ace: 1500 };
export const SCORE = { gun: 250, clear: 2000, second: 10, damage: 4, loss: 1000 };
export const RANKS = ['S', 'A', 'B', 'C'];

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
const P = { done: 0, total: 0, complete: false, left: undefined, failed: undefined };       // one answer, used again each frame
const answer = (done, total, complete, left, failed) => { P.done = done; P.total = total; P.complete = complete; P.left = left; P.failed = failed; return P; };
export const OBJECTIVES = {
  destroyAll: (o, st) => answer(Math.min(st.kills, st.total), st.total, st.pending.length === 0 && (st.kills >= st.total || st.alive === 0)),
  destroy: (o, st) => answer(Math.min(st.kills, o.count), o.count, st.kills >= o.count),
  survive: (o, st) => answer(Math.min(o.seconds, Math.floor(st.time)), o.seconds, st.time >= o.seconds, Math.max(0, o.seconds - st.time)),
};

// One flight of one mission. `io` is how it acts on the game; every part of it is optional:
//   spawn(group)      send in a group of enemies; returns how many actually went in (the sky can be full)
//   notice(n)         n is { toast, say, kind }: a short notice on screen and/or a radio line
//   objective(o)      the objective to show has changed: { text, done, total, left }
//   resupply()        a phase is done: re-arm the jet and patch it up
//   end(result)       the mission is over: { won, why, time, kills, gunKills, killPoints, damage, losses }
export class MissionRun {
  constructor(mission, io = {}) {
    this.mission = mission; this.io = io;
    this.time = 0;                  // seconds flown
    this.phase = -1;                // which phase is being flown
    this.st = null;                 // that phase's own counts; null between phases
    this.gap = mission.lead ?? 2;   // seconds of quiet before the next phase begins
    this.kills = 0; this.gunKills = 0; this.killPoints = 0;
    this.damage = 0; this.losses = 0;
    this.over = false; this.result = null;
    this.shown = { text: '', done: 0, total: 0, left: undefined };      // the objective as last shown
    this._dmg = 0; this._warned = false;
  }

  // The score as it stands, for the readout while flying.
  get points() { return score(this.mission, this._tally(false)).total; }

  // An enemy was shot down: how ('gun' or 'missile') and what kind it was.
  kill(how = 'missile', kind = 'fighter') {
    if (this.over) return;
    this.kills++;
    if (how === 'gun') this.gunKills++;
    this.killPoints += POINTS[kind] ?? POINTS.fighter;
    if (this.st) this.st.kills++;
  }

  // Once a frame while flying. facts: { alive (enemy jets in the sky), damage (0 to 100), losses, dead }.
  update(dt, facts) {
    if (this.over) return;
    const m = this.mission;
    this.time += dt;
    // damage is added up as it is taken; a repair does not hand it back
    if (facts.damage > this._dmg) this.damage += facts.damage - this._dmg;
    this._dmg = facts.damage;
    this.losses = Math.max(this.losses, facts.losses);
    if (this.losses > (m.lives ?? 2)) return this._end(false, 'down');
    if (m.time && this.time >= m.time) return this._end(false, 'time');
    if (m.time && !this._warned && m.time - this.time <= 60) {       // a mission against the clock: say when it is nearly up
      this._warned = true;
      if (m.time > 90) this.io.notice?.({ kind: 'bad', toast: 'One minute left' });
    }

    for (let guard = 0; guard < 4; guard++) {       // (a phase with no rest hands straight on to the next)
      if (!this.st) {
        this.gap -= dt;
        if (this.gap > 0) return;
        this._begin(this.phase + 1);
      }
      const ph = m.phases[this.phase], st = this.st;
      if (!facts.dead) st.time += dt;               // a phase's own clock stops while the player is down
      this._send(dt, ph, st, facts);
      const p = OBJECTIVES[ph.objective.type](ph.objective, st, facts);
      this._show(ph.goal, p);
      if (p.failed) return this._end(false, p.failed);
      if (!p.complete) return;
      this.io.resupply?.();
      if (ph.done) this.io.notice?.({ kind: 'good', ...ph.done });
      this.st = null;
      if (this.phase >= m.phases.length - 1) return this._end(true, 'won');
      this.gap = ph.rest ?? 5;
      if (this.gap > 0) return;
      dt = 0;
    }
  }

  _begin(i) {
    const ph = this.mission.phases[i];
    this.phase = i;
    const pending = (ph.groups ?? []).map(g => ({ at: 0, ...g })).sort((a, b) => a.at - b.at);
    this.st = { time: 0, kills: 0, total: pending.reduce((n, g) => n + g.n, 0), pending, alive: 0, clear: 0, reT: ph.reinforce?.first ?? 0, reN: 0, tip: 0 };
    if (ph.start) this.io.notice?.({ kind: 'info', ...ph.start });
  }

  // Send in whatever is due: the phase's own groups on their times (or early, once the sky has been empty for a
  // moment, so nobody waits about), then top-ups while the sky is thinner than the phase wants it.
  _send(dt, ph, st, facts) {
    let alive = facts.alive;
    st.clear = alive === 0 ? st.clear + dt : 0;
    while (st.pending.length && (st.pending[0].at <= st.time || (st.clear > 1.5 && st.time > 0.1))) {
      const g = st.pending[0];
      const sent = Math.min(g.n, this.io.spawn?.(g) ?? g.n);
      alive += sent; st.clear = 0;
      if (sent < g.n) { g.n -= sent; g.at = st.time + 2; break; }       // the sky is full: the rest follow shortly
      st.pending.shift();
    }
    st.alive = alive;                 // (as it is now, this frame's arrivals counted)
    const tips = ph.tips;
    while (tips && st.tip < tips.length && tips[st.tip].at <= st.time) this.io.notice?.({ kind: 'info', ...tips[st.tip++] });
    const r = ph.reinforce;
    if (!r) return;
    st.reT -= dt;
    if (st.reT > 0 || st.pending.length) return;
    let want = (r.keep ?? 2) - alive;
    if (ph.objective.type === 'destroy') want = Math.min(want, ph.objective.count - st.kills - alive);
    if (want <= 0) return;
    const i = st.reN++, bearings = r.bearings ?? [0], kinds = r.kinds ?? [r.kind ?? 'fighter'];
    const n = Math.min(r.n ?? 1, want);
    st.alive += Math.min(n, this.io.spawn?.({ n, bearing: bearings[i % bearings.length], distance: r.distance, height: r.height, hold: r.hold, kind: kinds[i % kinds.length] }) ?? n);
    st.reT = r.every ?? 8;
  }

  _show(text, p) {
    const s = this.shown, left = p.left == null ? undefined : Math.ceil(p.left);
    if (s.text === text && s.done === p.done && s.total === p.total && s.left === left) return;
    s.text = text; s.done = p.done; s.total = p.total; s.left = left;
    this.io.objective?.(s);
  }

  _tally(won) {
    return { won, time: this.time, kills: this.kills, gunKills: this.gunKills, killPoints: this.killPoints, damage: this.damage, losses: this.losses };
  }

  _end(won, why) {
    this.over = true;
    this.result = { ...this._tally(won), why, phase: this.phase };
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
  const damage = -Math.round(t.damage) * SCORE.damage, losses = -t.losses * SCORE.loss;
  const total = Math.max(0, t.killPoints + gun + clear + quick + damage + losses);
  return {
    total,
    rows: [
      ['Enemies shot down', String(t.kills), t.killPoints],
      ['With the gun', String(t.gunKills), gun],
      ['Mission complete', t.won ? 'Yes' : 'No', clear],
      ['Time', clock(t.time), quick],
      ['Damage taken', `${Math.round(t.damage)}%`, damage],
      ['Shot down', String(t.losses), losses],
    ],
  };
}

// S, A, B or C for a mission that was won; null for one that was not.
export function rank(mission, total, won) {
  if (!won) return null;
  const r = mission.ranks ?? {};
  return total >= (r.S ?? Infinity) ? 'S' : total >= (r.A ?? Infinity) ? 'A' : total >= (r.B ?? Infinity) ? 'B' : 'C';
}

const better = (a, b) => (a && (!b || RANKS.indexOf(a) < RANKS.indexOf(b)) ? a : b);

// ---- the saved record: { [mission id]: { cleared, rank, score, time } }, best of each kept
export function readSaved(text) {
  try { const o = JSON.parse(text || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; }
}

// Fold one result into the record. Returns a new record; says through `.fresh` what was beaten.
export function mergeBest(saved, id, r) {
  const old = saved[id] ?? {}, next = { ...old };
  const fresh = { rank: false, score: false, cleared: false };
  if (r.won && !old.cleared) { next.cleared = true; fresh.cleared = true; }
  if (r.won && better(r.rank, old.rank) !== old.rank) { next.rank = r.rank; fresh.rank = true; }
  if (r.won && r.score > (old.score ?? -1)) { next.score = r.score; next.time = Math.round(r.time); fresh.score = true; }
  const out = { ...saved, [id]: next };
  Object.defineProperty(out, 'fresh', { value: fresh, enumerable: false });
  return out;
}

// Every mission as the mission list shows it: the first is always open, each of the others once the one before
// it has been cleared.
export function listFor(missions, saved) {
  return missions.map((m, i) => {
    const s = saved[m.id] ?? {}, unlocked = i === 0 || !!saved[missions[i - 1].id]?.cleared;
    return { id: m.id, name: m.name, place: m.place, blurb: m.blurb, number: i + 1, unlocked, cleared: !!s.cleared, rank: s.rank ?? null, score: s.score ?? 0 };
  });
}
