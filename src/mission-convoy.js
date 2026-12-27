// The transports of an escort mission: friendly aircraft with somewhere to be and nothing to shoot with.
//
// They are the fight's own friends (combat.spawnFriends: drawn, hit, smoking and shot down as any friend is), flown
// from here instead of by the fight: `f.pilot` is this file's, and combat.js hands the step over to it. They keep a
// loose V along a straight line from `from` to `to` (metres from the mission's place), throw flares when a missile
// is close, and turn for nobody. The enemy flights a mission sends `after: 'convoy'` go for the nearest of them until
// the player takes them on.
import { wrap } from './mission-logic.js';

export const NAMES = ['Drover One', 'Drover Two', 'Drover Three', 'Drover Four'];
const SIDE = [0, -330, 330, -660], BACK = [0, 190, 190, 380];        // each one's place: metres to the right of the line, and behind the lead
const LOOK = 2600;               // how far ahead along the line each steers for
export const ROUSED = 16;        // seconds an enemy flight leaves the transports alone once the player has a lock on it or has hit it

export const BOLD = 40;          // and seconds left alone after which it fires twice as often

// Where along its line the convoy is, and where each of it belongs: sums only, so it can be tested in Node.
export class Line {
  // data: { from: { x, z }, to: { x, z }, speed, height }; goal: where the mission is, in world metres
  constructor(data, goal, along = 0) {
    this.x = goal.x + data.from.x; this.z = goal.z + data.from.z;
    const dx = data.to.x - data.from.x, dz = data.to.z - data.from.z;
    this.length = Math.hypot(dx, dz); this.ux = dx / this.length; this.uz = dz / this.length;
    this.speed = data.speed; this.height = data.height; this.along = along;
  }
  // the place of number i, `ahead` metres further on (into out)
  place(i, ahead, out) {
    const s = this.along - BACK[i] + ahead;
    out.x = this.x + this.ux * s - this.uz * SIDE[i]; out.z = this.z + this.uz * s + this.ux * SIDE[i]; out.y = this.height + (i % 2 ? 40 : i ? -40 : 0);
    return out;
  }
}

export class Convoy {
  // was: how it stood at a checkpoint ({ along, hp: [armour left, or 0] }), to set out again from there
  constructor(combat, flight, data, goal, was = null) {
    this.combat = combat; this.flight = flight; this.data = data;
    this.line = new Line(data, goal, was?.along ?? 0);
    this.ships = [];             // the friends, in their order (one that was shot down stays in the list)
    this.total = data.n; this.hunters = [];
    this.facts = { alive: 0, total: data.n, along: 0, length: this.line.length, speed: data.speed };
    this._at = { x: 0, y: 0, z: 0 };
    // (`easy`: a little less on Easy, where the enemy fires so seldom that some would get across with nobody there)
    const most = combat.level?.id === 'easy' ? data.easy ?? data.armour : data.armour;
    const pilot = (f, dt) => this._fly(f, dt), L = this.line, P = flight.pos;
    for (let i = 0; i < data.n; i++) {
      if (was && !(was.hp[i] > 0)) { this.ships.push(null); continue; }
      const f = combat.spawnFriends?.(1, { aircraft: data.aircraft, bearing: 0, distance: 1200, hold: 999 })?.[0];
      if (!f) { this.ships.push(null); continue; }
      this._was ??= { k: f.k, names: new Map() };
      this._was.names.set(f, f.name);
      // (a heavy's way of flying: no burner, slow to roll, and it does not bleed its speed off in a turn)
      f.k = { ...f.k, burner: false, brain: 'bomber', roll: 0.7, bank: 0.55 };
      f.pilot = pilot; f.number = i; f.name = NAMES[i]; f.tag = f.tagHit = null; f.after = 'none';
      f.maxHp = most; f.hp = was ? Math.max(was.hp[i], most * 0.6) : most;       // (from a checkpoint: patched up a little, so it is not lost to the first hit)
      f.turn = 0.09; f.flareT = 0; f.lagging = f.sinking = 0;
      L.place(i, 0, this._at);
      f.pos.set(P.x + wrap(this._at.x - P.x), this._at.y, P.z + wrap(this._at.z - P.z));
      f.fwd.set(L.ux, 0, L.uz); f.speed = L.speed; f.vel.copy(f.fwd).multiplyScalar(L.speed); f.bank = 0;
      f.quat.setFromAxisAngle({ x: 0, y: 1, z: 0 }, Math.atan2(-L.ux, -L.uz));
      this.ships.push(f);
    }
  }
  get alive() { let n = 0; for (const f of this.ships) if (f?.alive && f.pilot) n++; return n; }
  // the one in front of those still flying, or null
  get lead() { return this.ships.find(f => f?.alive && f.pilot) ?? null; }
  has(f) { return !!f && this.ships.includes(f); }

  // One transport for one step (called by the fight in place of its own way with a friend).
  _fly(f, dt) {
    const c = this.combat, P = c.player, g = this._at, L = this.line;
    f.dist = f.pos.distanceTo(P.pos); f.state = 'transit'; f.low = 400;
    const late = f.lagging ?? 0;          // (one that has lost an engine: so far behind its place, and so far under it. src/mission-moments.js)
    L.place(f.number, -late, g);
    const lag = wrap(g.x - f.pos.x) * L.ux + wrap(g.z - f.pos.z) * L.uz;        // how far behind its place it is
    L.place(f.number, LOOK - late, g); g.y -= f.sinking ?? 0;
    this._goal ??= f.pos.clone();
    this._goal.set(f.pos.x + wrap(g.x - f.pos.x), g.y, f.pos.z + wrap(g.z - f.pos.z));
    // flares when a missile is close behind: they work on it as a fighter's do
    let near = 1e9;
    for (const m of c.missiles) if (m.alive && m.target === f) near = Math.min(near, m.pos.distanceTo(f.pos));
    if (near > 2400) f.flared = 0;
    else if ((f.flareT -= dt) <= 0 && near < 1300) { f.flareT = 2.2; f.flared++; c._flares?.(f.pos, f.vel, 1); }
    c._fly(f, this._goal, f.turn, Math.max(120, Math.min(L.speed + 60, L.speed + lag * 0.08)), dt);
    c._wear(f);
  }

  // Once a frame: the line moves on, and each enemy flight sent after the transports is kept on them, until the
  // player takes it on (a lock building on it, or a hit): then it turns on the player for a while.
  update(dt) {
    const L = this.line, F = this.facts, c = this.combat;
    L.along = Math.min(L.length, L.along + L.speed * dt);
    F.alive = this.alive; F.along = L.along;
    for (let i = this.hunters.length - 1; i >= 0; i--) {
      const h = this.hunters[i], e = h.e;
      if (!e.alive || e.hp > h.hp) { this.hunters.splice(i, 1); continue; }        // (gone, or its place in the fight given to another)
      if (e.hp < h.hp || (c.target === e && c.lock > 0.5)) { h.hp = e.hp; h.roused = ROUSED; h.free = 0; if (e.prey) { e.prey = null; e.preyT = 0; } }
      if ((h.roused -= dt) > 0) continue;
      let best = null, bd = Infinity;
      if (h.f?.alive && h.f.pilot) best = h.f; else for (const f of this.ships) if (f?.alive && f.pilot) { const d = f.pos.distanceToSquared(e.pos); if (d < bd) { bd = d; best = f; } }
      if (best) { e.prey = best; e.preyT = 1; }
      // (one that nobody has troubled for a while settles down to it and fires twice as often: an escort is never won
      // by leaving the transports to their luck)
      if ((h.free += dt) > BOLD) e.cooldown -= dt;
    }
  }
  hunt(e, f = null) { this.hunters.push({ e, f, hp: e.hp, roused: 0, free: 0 }); }          // (f: after this one, and nobody else while he flies)

  // How it stands, for a checkpoint.
  keep() { return { along: this.line.along, hp: this.ships.map(f => (f?.alive && f.pilot ? Math.max(1, f.hp) : 0)) }; }
  // The mission is over with: the fight's friends are handed back as they were found.
  release() {
    for (const f of this.ships) if (f) { f.pilot = null; f.k = this._was.k; f.name = this._was.names.get(f); f.tag = f.tagHit = null; }
    this.ships.length = 0; this.hunters.length = 0;
  }
}
