// The hunt for the Nightwharf (Mission 10): the mission's side of the flying fortress. The ship itself, its guns and its
// fall are the fight's (src/fortress.js, docs/MODELS-ENEMY.md); this keeps it hidden in the storm until it is found,
// tells it when to sink and when to open, makes its fall something to get out from under, and puts it back as it was
// when the mission is taken up again from a checkpoint. No page in it, so it runs in Node.
//
// spec (the mission's `fort`), in metres from the mission's goal along the world's own x and z:
//   x, z         where it is as the mission begins; route: [{ x, z }, ...] flown round and round once it has been found
//   y, deep      the height it flies at in the open air, and the height it sinks to when its engines are gone; dive: how fast (m/s)
//   soft         a share of the usual armour for a kind of part ({ engine, core })
//   seen         how near the jet has to come for the ship to be found
import { wrap } from './mission-logic.js';
import { game } from './game.js';

const ECHO = 5;              // seconds between two echoes on the radar
const CLEAR = 6;             // seconds an echo stays good after a flash has shown the ship
const FLASH = 15000;         // a flash shows it from this far off (metres)
const UNDER = 430;           // this near its middle over the ground, and below it, is under it (metres)
const FALLS = 20;            // seconds the fall takes (src/fortress.js, FALL; a ship may say `falls` for itself)

export class Hunt {
  // tell: { found(), echo(sharp), fell() }, all optional
  constructor(combat, spec, goal, tell = {}, was = null) {
    this.C = combat; this.F = combat.fortress; this.spec = spec; this.goal = goal; this.tell = tell;
    this.core = this.F.slots.find(e => e.fort.kind === 'core');
    this.state = 'hidden';                   // 'hidden', 'up', 'falling', 'down'
    this.x = goal.x + spec.x; this.z = goal.z + spec.z; this.y = spec.y;       // where it is while it is only an echo
    this.echoT = 0; this.sharp = 0; this.turn = 1.3; this.hurtT = 0; this.warned = false; this.under = false;
    this.at = { x: this.x, y: 1500, z: this.z, name: 'Echo' };                 // the place the display points at
    this.gone = { turret: 0, launcher: 0, radar: 0, engine: 0, core: 0 };      // parts shot away, whoever did it
    this.facts = { state: this.state, dist: Infinity, echo: Infinity, high: 0, core: 1, left: FALLS, gone: this.gone };
    if (was) this._back(was);
  }

  // a place in the player's own lap of the world (it repeats, and the jet is carried back across it as it flies)
  _near(p, axis) { const P = this.C.player.pos; return P[axis] + wrap(p - P[axis]); }
  _send(x, z, y) {
    const s = this.spec, X = this._near(x, 'x'), Z = this._near(z, 'z');
    this.F = this.C.spawnFortress({ x: X, z: Z, y, calm: true, opens: Infinity, dive: s.dive, speed: s.speed,
      route: s.route.map(p => ({ x: X + wrap(this.goal.x + p.x - X), z: Z + wrap(this.goal.z + p.z - Z), y: s.y })),
      heading: Math.atan2(-wrap(this.goal.x + s.route[0].x - X), -wrap(this.goal.z + s.route[0].z - Z)) * 180 / Math.PI });
    this.state = 'up';
    this._soften();
  }
  // (`soft`: its engines and its core stand a little less here than in free flight: this fight has more parts to it)
  _soften() { for (const e of this.F.slots) { e.bright = false; const k = this.spec.soft?.[e.fort.kind]; if (k && e.maxHp) e.hp = e.maxHp = Math.round(e.k.armour * this.C.level.armour * k); } }
  // Found: the real ship, coming up out of the cloud where its echo was.
  _find() {
    this._send(this.x, this.z, 1760);          // (its tower just clear of the cloud, and rising)
    this.at.name = 'Nightwharf'; game.boss?.raise?.({ id: 'nightwharf', F: this.F, film: true });
    this.tell.found?.();
  }

  // A flash near enough lights the cloud round it: for a few seconds the echo is the ship itself.
  flash() {
    if (this.state !== 'hidden' || this.facts.dist > FLASH) return false;
    this.sharp = CLEAR; this.echoT = 0;
    this.tell.echo?.(true);
    return true;
  }

  // (its core burns bright enough to lock through the cloud: a jet turning at this speed is carried up into it, and the
  // last of the ship should not be a wait for a clear line. `bright` is taken off again when the ship is sent in afresh.)
  // What a part of the mission asks of it: { sink: true } it can no longer hold its height; { open: true } the core is
  // bared; { drones: n } how many pairs of drones it may launch.
  ask(o) {
    const F = this.F;
    if (o.drones != null) { this.pairs = o.drones; F.drones = o.drones > 0; F.droneT = 16; this.droneT = 16; }
    if (o.sink) { F.height = this.spec.deep; for (const p of F.route) p.y = this.spec.deep; }
    if (o.open && F.up) { F.unfold?.(); const e = this.core; e.bright = true; if (this.spec.soft?.core) e.hp = e.maxHp = Math.round(e.maxHp * this.spec.soft.core); }
  }

  // A part was shot away (the news 'fortress:part'), or the core was (its 'falling').
  part(kind) { if (kind in this.gone) this.gone[kind]++; }

  update(dt) {
    const P = this.C.player, f = this.facts, F = this.F;
    if (this.state === 'hidden') {
      // it steams slowly round in the cloud; the echo of it wanders, less the nearer the jet is, and not at all just
      // after a flash
      const dx = wrap(this.x - P.pos.x), dz = wrap(this.z - P.pos.z), d = Math.hypot(dx, dz);
      f.dist = d;
      this.sharp = Math.max(0, this.sharp - dt);
      if ((this.echoT -= dt) <= 0) {
        this.echoT = ECHO; this.turn += 2.4;
        const off = this.sharp > 0 ? 0 : Math.min(3600, Math.max(0, d - 2500) * 0.3);
        this.at.x = this._near(this.x, 'x') + Math.cos(this.turn) * off; this.at.z = this._near(this.z, 'z') + Math.sin(this.turn) * off;
        this.tell.echo?.(false);
      }
      f.echo = Math.hypot(wrap(this.at.x - P.pos.x), wrap(this.at.z - P.pos.z));
      const near = this.sharp > 0 ? this.spec.seen * 1.35 : this.spec.seen; if (d < near + 4200 && !P.dead) game.boss?.omen?.((near + 4200 - d) / 4200);          // (the world changes before it is seen)
      if (d < near && !P.dead) this._find();
    } else if (this.state === 'up') {
      if (F.phase === 'falling') { this.state = 'falling'; this.warned = this.under = false; }
      else if (!F.busy) this.state = 'down';               // (cleared away by something else: nothing is left to wait for)
    } else if (this.state === 'falling') {
      const FALLS = F.S.falls ?? 20; f.left = Math.max(0, FALLS - (F.fallT ?? 0));
      const over = Math.hypot(F.pos.x - P.pos.x, F.pos.z - P.pos.z), d = F.pos.y - P.pos.y;
      // under it (or in the sea it throws up): once in a while, and never the whole of a jet, and not in the first seconds, so there is a way out
      this.under = !P.dead && d > -20 && over < 700;
      if (this.under && !this.warned) { this.warned = true; this.tell.under?.(); }
      this.hurtT -= dt;
      if (this.hurtT <= 0 && f.left < FALLS - 3.5 && !P.dead && !(P.invuln > 0) && ((over < UNDER && d > -60 && d < 160) || (f.left < 0.4 && over < 420 && P.pos.y < 420))) { this.hurtT = 4; this.C._hurt?.(60, 'crash'); }
      if (!F.busy) { this.state = 'down'; this.tell.fell?.(); }
    }
    if (F.drones) { if (F.droneT > this.droneT && this.C.alive && --this.pairs <= 0) F.drones = false; this.droneT = F.droneT; }       // (a pair has gone: the fight's own clock for them jumps back)
    if (this.state === 'up' || this.state === 'falling') {
      this.at.x = F.pos.x; this.at.y = F.pos.y; this.at.z = F.pos.z;
      const core = this.core;
      f.dist = f.echo = F.dist; f.high = F.pos.y;
      f.core = F.phase === 'open' && core.maxHp ? Math.max(0, core.hp) / core.maxHp : F.phase === 'falling' ? 0 : 1;
    }
    f.state = this.state;
  }

  // ---- checkpoints: where it was, which way it was going, and what is left of every part
  keep() {
    if (this.state !== 'up') return this.state === 'hidden' ? null : { down: true };
    const F = this.F;
    return { x: wrap(F.pos.x - this.goal.x), y: F.pos.y, z: wrap(F.pos.z - this.goal.z), heading: F.heading, leg: F.leg, hp: F.slots.map(e => (e.alive ? e.hp : 0)), gone: { ...this.gone } };
  }
  _back(k) {
    if (k.down) { this.state = 'down'; return; }
    this._send(this.goal.x + k.x, this.goal.z + k.z, k.y);
    const F = this.F;
    this.at.name = 'Nightwharf';
    F.heading = k.heading; F.leg = Math.min(k.leg, F.route.length - 1); F.calm = false; F.hot = true;
    F.slots.forEach((e, i) => {
      if (e.fort.kind === 'core') return;                  // (the core is bared again by the part of the mission that bares it)
      if (k.hp[i] > 0) { e.hp = k.hp[i]; return; }
      e.alive = false; e.on = false; e.hp = 0; F.look.life.value[e.fort.tag] = 0;
      F.burning.push({ at: e.fort.kind === 'engine' ? e.fort.nozzle : e.fort.at, half: e.fort.half, since: -20 });
    });
    Object.assign(this.gone, k.gone);
    F.said = 2;                                            // (he has been told how to go about it already)
  }
}
