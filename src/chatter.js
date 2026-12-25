// The people on the radio, between the things that matter. This part watches the flight and the news of the fight and
// asks for a word now and then: the first one down, three in a row, low on missiles, a long chase, a near miss, wave-top
// flying, the gorge, a storm, coming home hurt. The words are in src/chatter-lines.js.
// Three rules: never over anything (it waits for a quiet radio, and its lines are the least urgent there are, so any
// real call cuts in); never the same line twice in ten minutes; and with the radio set to "Less" only the few that tell
// the player something, over a minute apart. No page, no sound chip in here: tools/chattertest.node.mjs runs it alone.
import { CHATTER } from './chatter-lines.js';

const AGAIN = 600;                             // seconds before a line may be heard again
const GAP = { full: 14, less: 75 };            // seconds between one word of chatter and the next
const QUIET = 1.3;                             // seconds of silence on the radio before anyone starts one
// In a hot fight the radio is never silent. So for these a word of the small talk is said in place of the plain call
// ("Bandit down"), never on top of it: the call's own kind, and the topics that can stand for it, best first.
const INSTEAD = { kill: ['three', 'streak', 'first'], evade: ['near'] };
const LOOK = 0.25;                             // how often it looks

export class Chatter {
  // has(key): is the line recorded?  say(key, who, words): say it, true if it will be.  level(): 'full' or 'less'
  constructor({ has, say, level, random = Math.random }) {
    Object.assign(this, { has, say, level, random });
    this.said = new Map(); this.clock = 0; this.lookAt = 0; this.lastAt = -1e9;
    this.wishes = [];                          // { topic, at, until }: what someone would say if there were room
    this.reset();
  }
  reset() {                                    // a new sortie
    this.kills = 0; this.clean = 0; this.recent = [0, 0]; this.wishes.length = 0; this.once = {};
    this.ammo = null; this.damage = 0; this.chaseT = 0; this.chased = null; this.lowT = 0; this.stormT = 0; this.gorgeT = 0; this.idleT = 0; this.fought = false;
  }
  ask(topic, wait = 3, ttl = 6, chance = 1) {
    if (chance < 1 && this.random() > chance) return;
    if (this.wishes.some(w => w.topic === topic)) return;
    if (this.wishes.length > 4) this.wishes.shift();
    this.wishes.push({ topic, at: this.clock + wait, until: this.clock + wait + ttl });
  }
  onceAsk(topic, wait, ttl) { if (!this.once[topic]) { this.once[topic] = true; this.ask(topic, wait, ttl); } }

  // the news of the fight, as src/audio.js gets it
  event(name, a, b, c) {
    switch (name) {
      case 'kill':                             // a: how many are left, b: how, c: which
        if (b === 'friend') { this.ask('share', 5, 6, 0.4); break; }
        if (b === 'ship' || c?.ship || c?.site) break;
        this.kills++; this.clean++; this.fought = true;
        if (this.kills === 1) this.onceAsk('first', 3, 6);
        else if (this.recent[1] && this.clock - this.recent[1] < 50) { this.ask('three', 3, 6); this.recent[0] = this.recent[1] = -1e9; }
        this.recent[1] = this.recent[0]; this.recent[0] = this.clock;
        if (this.clean === 5) this.ask('streak', 4, 8);
        if (this.escorting) this.ask('escort', 4, 8, 0.6);
        if (a === 1) this.ask('alone', 9, 12, 0.7);
        break;
      case 'hit':                              // a: the damage so far
        this.clean = 0; this.damage = a;
        if (a >= 60 && a < 100) { this.ask('hurt', 7, 14); this.ask('blood', 3, 4, 0.5); }
        break;
      case 'evaded': if (this.nearAt > this.clock - 2) this.ask('near', 2.5, 4); break;
      case 'clear': if (this.fought) { this.wishes.length = 0; this.ask(this.damage >= 45 ? 'home' : 'quiet', 6, 10); } break;
      case 'skim': this.onceAsk('skim', 1.6, 4); break;
      case 'respawn': this.damage = 0; this.clean = 0; break;
    }
  }

  // Every frame. `s` is what the sound part is given ({ flight, combat, scenery, started, film }), `air` how the radio
  // is: { quiet: seconds since anyone last spoke or 0 while someone does, alarm: a missile is coming in }
  update(dt, s, air) {
    this.clock += dt;
    if (s.started !== this.flying) { this.flying = s.started; this.reset(); }
    if (!s.started || this.clock < this.lookAt) return;
    this.lookAt = this.clock + LOOK;
    const f = s.flight, cb = s.combat, P = cb.player ?? {}, W = s.scenery;
    if (P.dead || s.film) { this.wishes.length = 0; return; }
    let wing = false, drover = false, foes = 0;
    if (cb.friends) for (const x of cb.friends) if (x.alive) { if (x.aircraft === 'transport') drover = true; else wing = true; }
    for (const e of cb.enemies) if (e.alive) foes++;
    this.escorting = drover; this.wing = wing; this.foes = foes;
    if (typeof P.damage === 'number') this.damage = P.damage;
    if (f.sonic > 0 || (f.supersonic && !this.fast)) this.onceAsk('mach', 1.8, 5);
    this.fast = !!f.supersonic;
    // missiles running out
    if (typeof P.ammo === 'number') { const was = this.ammo; this.ammo = P.ammo; if (was != null && was > P.ammo) { if (P.ammo === 0) this.ask('dry', 1.5, 6); else if (was > 8 && P.ammo <= 8) this.ask('light', 2, 10); } }
    // the same one, in front and near, for twenty seconds and more
    const T = cb.target;
    if (T && T.alive !== false && !T.ship && !T.site && T.pos && T === this.chased && Math.hypot(T.pos.x - f.pos.x, T.pos.y - f.pos.y, T.pos.z - f.pos.z) < 2200) { this.chaseT += LOOK; if (this.chaseT > 22) { this.chaseT = -60; this.ask('chase', 0, 4); } } else if (T !== this.chased) this.chaseT = 0;
    this.chased = T;
    // a missile right past the canopy
    for (const m of cb.missiles) if (m.alive && !m.mine && m.target?.isPlayer && Math.hypot(m.pos.x - f.pos.x, m.pos.y - f.pos.y, m.pos.z - f.pos.z) < 260) this.nearAt = this.clock;
    // places and weather
    const rock = this._gorge(W?.gorge, f.pos);
    this.gorgeT = rock ? this.gorgeT + LOOK : 0; if (this.gorgeT > 2.5) this.onceAsk('gorge', 0, 8);
    this.lowT = !rock && (f.low ?? 0) > 0.6 && !air.hidden ? this.lowT + LOOK : 0; if (this.lowT > 6) this.onceAsk('low', 0, 5);
    this.stormT = (W?.rain ?? 0) > 0.4 ? this.stormT + LOOK : 0; if (this.stormT > 12) this.onceAsk('storm', 0, 12);
    if (drover) this.onceAsk('escort', 25, 30);
    this.idleT = foes || air.quiet < 1 ? 0 : this.idleT + LOOK; if (this.idleT > 50) { this.onceAsk('idle', 0, 5); this.idleT = -200; }

    // is there room, and who has something to say?
    if (!this.wishes.length) return;
    for (let i = this.wishes.length - 1; i >= 0; i--) if (this.wishes[i].until < this.clock) this.wishes.splice(i, 1);
    const level = this.level();
    if (air.quiet < QUIET || air.alarm || f.stalled || this.clock - this.lastAt < GAP[level === 'less' ? 'less' : 'full']) return;
    for (let i = 0; i < this.wishes.length; i++) {
      const w = this.wishes[i], topic = CHATTER[w.topic];
      if (w.at > this.clock) continue;
      this.wishes.splice(i--, 1);
      if (!topic || (level === 'less' && !topic.less)) continue;
      const line = this._pick(topic.lines, wing, drover, foes);
      if (line && this.say(line[0], line[1], line[2])) { this.said.set(line[0], this.clock); this.lastAt = this.clock; return; }
    }
  }

  // A line to say in place of a plain call of this kind, or null: src/audio.js asks as it is about to make the call.
  instead(kind) {
    const less = this.level() === 'less';
    if (this.clock - this.lastAt < GAP[less ? 'less' : 'full']) return null;
    for (const name of INSTEAD[kind] ?? []) {
      const i = this.wishes.findIndex(w => w.topic === name);
      if (i < 0 || (less && !CHATTER[name].less)) continue;
      const line = this._pick(CHATTER[name].lines, this.wing, this.escorting, this.foes);
      if (!line) continue;
      this.wishes.splice(i, 1); this.said.set(line[0], this.clock); this.lastAt = this.clock;
      return line;
    }
    return null;
  }

  // one of the lines that may be said now: recorded, not heard for ten minutes, and its speaker is there
  _pick(lines, wing, drover, foes) {
    const n = lines.length, from = Math.floor(this.random() * n);
    for (let i = 0; i < n; i++) {
      const l = lines[(from + i) % n], who = l[1];
      if ((who === 'wing' && !wing) || (who === 'drover' && !drover) || (who === 'enemy' && !foes)) continue;
      if (this.clock - (this.said.get(l[0]) ?? -1e9) < AGAIN || !this.has(l[0])) continue;
      return l;
    }
    return null;
  }

  // between the walls of the gorge (its middle line is a list of points: src/gorge.js, publish)
  _gorge(G, p) {
    if (!G?.length || p.y > (G[0].floor ?? 0) + 420) return false;
    for (let i = 0; i < G.length; i++) { const g = G[i], dx = p.x - g.x, dz = p.z - g.z, r = Math.max(180, g.width ?? 0); if (dx * dx + dz * dz < r * r) return p.y < (g.floor ?? 0) + 350; }
    return false;
  }
}
