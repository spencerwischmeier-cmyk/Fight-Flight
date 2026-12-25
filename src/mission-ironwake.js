// "Heavy Weather", the last of the extras: the cruiser Ironwake at sea with two escorts and fighters over her, and a storm
// that comes in while she is hunted, hides whoever keeps to its cloud, and clears when she is gone.
// The ship, her guns and her sinking are the fight's (src/cruiser.js, docs/MODELS-ENEMY.md); `Stalk` below is the mission's
// side of her: whether her radar has found the jet yet, the escorts beside her, and how she stood at a checkpoint. It answers
// to the same names as `Hunt` (src/mission-fortress.js), so src/missions.js treats the two alike. No page in it: it runs in Node.
import { wrap } from './mission-logic.js';
import { sleep, wake } from './mission-low.js';

export const IRONWAKE = {
  id: 'ironwake', name: 'Heavy Weather', place: 'The open sea', sky: 'overcast', kind: 'hunt', extra: true,
  blurb: 'Third: their last ship sails tonight, under a storm.',
  why: 'With the yard and its boat gone, one ship is left: the cruiser Ironwake, making for Harrow under a storm.',
  checkpoints: true,
  brief: ['m13Brief1', 'm13Brief2'],
  expect: 'Cloud hides you from her radar: give the storm half a minute to close in. Unseen, the first pass is free. After that, choose: her radar first and no more fighters come, or two turrets first and Ember Two comes in.',
  suits: { by: 'missiles', text: 'An aircraft with plenty of missiles does well: she has eight parts to break.' },
  lives: 4, par: 330, ranks: { S: 9500, A: 8000, B: 5500 },
  goal: { island: 'Harrow', reach: 2600 },
  start: { at: { x: -2000, y: 620, z: -31000, toward: { x: 14000, z: -18000 } } },
  // the ship, metres from the goal: where she is, her lap, how far her radar sees; the escorts' places beside her (right, ahead)
  cruiser: { x: 14000, z: -18000, speed: 15, route: [{ x: 9000, z: -11500 }, { x: 15500, z: -8500 }, { x: 19000, z: -15000 }], sees: 9500, wakes: 900, escorts: [[-1500, 700], [1500, 300]], soft: { turret: 0.7, launcher: 0.7, radar: 0.8, engine: 0.65, core: 0.5 }, opens: { easy: 4, normal: 4, hard: 5 } },
  calls: { win: 'm13Win' },
  phases: [
    {
      goal: 'Close with the Ironwake', plan: 'Get close to her, in the cloud or over it',
      objective: { type: 'close', within: 2700 },
      turn: ['storm', 40],
      groups: [
        { ships: ['escort', 'escort'], beside: true },
        { n: 2, at: 14, bearing: 12, distance: 7500, height: 2700, hold: 8, kind: 'fighter', toast: 'Two fighters, up above the cloud' },
      ],
      start: { toast: 'Climb: cloud hides you from her radar', say: 'm13Storm' },
      tips: [{ at: 6, toast: 'Let the storm close in before you do' }, { at: 34, toast: 'The storm is in: go' }],
      rest: 0,
    },
    {
      goal: 'Break her open', plan: 'Her radar or her turrets first: break her open',
      objective: { type: 'strip' },
      // (while her radar stands it calls in fighters; with it gone, those still to come never do)
      groups: [
        { n: 2, at: 45, bearing: 60, distance: 7000, height: 1500, hold: 7, kind: 'fighter', unless: 'radar', toast: 'Her radar has called in two fighters' },
        { n: 1, at: 85, bearing: -70, distance: 7500, height: 1600, hold: 6, kind: 'ace', unless: 'radar', toast: 'An ace, on her radar\'s word' },
        { n: 2, at: 130, bearing: 130, distance: 7000, height: 1500, hold: 6, kind: 'fighter', unless: 'radar', toast: 'Two more. Her radar is still up' },
      ],
      friends: { parts: { turret: 2 }, n: 1, bearing: 28, distance: 320, hold: 3, after: 'sites', most: 2, toast: 'Two turrets gone: Ember Two is with you', say: 'w13Two',
        gone: { toast: 'Ember Two is out of missiles', say: 'w10Dry' } },
      start: { toast: 'Radar gone: no more fighters' },
      tips: [{ at: 5, toast: 'Two turrets gone: Ember Two comes in' }, { at: 24, toast: 'Tap a part of her to pick it' }],
      done: { }, rest: 0,
    },
    {
      goal: 'Sink her', plan: 'Put one down her open magazine',
      objective: { type: 'core' },
      tips: [{ at: 12, toast: 'Come down on the magazine from above' }],
      done: { }, rest: 5,
    },
    {
      goal: 'Fly home', plan: 'Fly home, out of the storm',
      objective: { type: 'reach', within: 9500, least: 30 },
      to: { x: 0, z: 0, name: 'Harrow' },
      turn: ['rainbow', 30], mood: 'home', calm: true,
      friends: { n: 2, at: 6, bearing: 24, distance: 260, hold: 30, toast: 'Ember Two and Three, on your wing' },
      start: { toast: 'Her escorts have stopped for her crew', say: 'm13Stop' },
      tips: [{ at: 14, toast: 'The rain is ending', say: 'm13Light' }],
    },
  ],
};

export const WORTH = { engine: 2 };                 // (the engine room counts double toward breaking her open: src/cruiser.js)
const SINKS = 24;                                   // seconds she takes to go under
const LOOK = 0.25;                                  // seconds between two looks for a clear line
const LEVEL = { easy: 0.7, normal: 1, hard: 1.35 }; // how quick her radar crew is
export const CLUTTER = { high: 70, reach: 3200 };   // under this height the waves hide a jet, until it is this near (metres)

export class Stalk {
  // tell: { seen(), struck(), blind() }, all optional; was: what keep() gave
  constructor(combat, spec, goal, level = 'normal', tell = {}, was = null) {
    this.C = combat; this.F = combat.cruiser; this.spec = spec; this.level = level; this.goal = goal; this.tell = tell; this.rate = LEVEL[level] ?? 1;
    this.state = 'up'; this.m = 0; this.seen = false; this.awake = false; this.lookT = 0; this.open = false;       // m: how sure her radar is of the jet, 0 to 1
    this.ships = [];
    this.at = { x: 0, y: 40, z: 0, name: 'Ironwake' };
    this.gone = { turret: 0, launcher: 0, radar: 0, engine: 0, core: 0 };
    this.facts = { state: 'up', dist: Infinity, echo: Infinity, high: 0, core: 1, left: SINKS, gone: this.gone, worn: 0, opens: 5, open: false };
    if (was?.down) { this.state = 'down'; this.facts.state = 'down'; return; }
    this._send(was);
  }
  get mood() { return this.state === 'up' && !this.awake ? 'low' : 'boss'; }

  _near(p, axis) { const P = this.C.player.pos; return P[axis] + wrap(p - P[axis]); }       // (in the player's own lap of the world)
  _send(k) {
    const s = this.spec, G = this.goal, X = this._near(G.x + (k?.x ?? s.x), 'x'), Z = this._near(G.z + (k?.z ?? s.z), 'z'), at = p => ({ x: X + wrap(G.x + p.x - X), z: Z + wrap(G.z + p.z - Z) });
    const first = at(s.route[k?.leg ?? 0] ?? s.route[0]);
    const F = this.F = this.C.spawnCruiser({ x: X, z: Z, speed: s.speed, route: s.route.map(at), heading: k ? k.heading * 180 / Math.PI : Math.atan2(-(first.x - X), -(first.z - Z)) * 180 / Math.PI, calm: true, radio: false, opens: s.opens?.[this.level] });
    this.facts.opens = F.opens ?? 5; F.wakes = s.wakes;
    for (const e of F.slots) { const q = s.soft?.[e.fort.kind]; if (q && e.maxHp) e.hp = e.maxHp = Math.round(e.maxHp * q); }
    if (!k) return;
    // taken up again: what was shot away is gone, and she knows he is there
    F.leg = Math.min(k.leg, F.route.length - 1);
    F.slots.forEach((e, i) => {
      if (e.fort.kind === 'core') return;
      if (k.hp[i] > 0) { e.hp = k.hp[i]; return; }
      e.alive = false; e.on = false; e.hp = 0; F.look.life.value[e.fort.tag] = 0;
      F.burning.push({ at: e.fort.nozzle ?? e.fort.at, half: e.fort.half, since: -20 });
    });
    Object.assign(this.gone, k.gone); this._worn();
    this.escorts(k.ships);
    F.said = 2; F.silent = false; this.seen = k.seen; this._rouse();
    if (k.open) F.unfold?.();
  }
  // Her escorts, in their places beside her, holding her course. `which`: the numbers of those still afloat (all, unless said).
  escorts(which = this.spec.escorts.map((_, i) => i)) {
    const F = this.F, s = Math.sin(F.heading), c = Math.cos(F.heading), h = F.heading * 180 / Math.PI;
    const put = this.C.spawnShips?.(which.map(i => { const [r, a] = this.spec.escorts[i]; return { kind: 'escort', x: F.pos.x + c * r - s * a, z: F.pos.z - s * r - c * a, heading: h, speed: this.spec.speed, calm: true }; })) ?? [];
    put.forEach((e, j) => this.ships.push({ e, i: which[j] }));
    if (this.awake) this._rouse();
    return put.length;
  }
  // She is awake. (Her escorts fire their long missiles from here on only on Hard: elsewhere they hold them until he hits one or comes close.)
  _rouse() { this.awake = true; this.F.hot = true; if (this.level === 'hard') for (const q of this.ships) if (q.e.alive) q.e.hot = true; }
  // It is over for them: they stop where they are and hold their fire. (Their own numbers are put back by calm(false).)
  calm(on = true) { for (const q of this.ships) if (q.e.alive || !on) { if (on) { sleep(q.e); q.e.cruise = q.e.speed = 0; } else wake(q.e); } }

  part(kind) {
    if (!(kind in this.gone)) return;
    this.gone[kind]++; this._worn();
    if (kind === 'radar') this.tell.blind?.();
  }
  _worn() { let n = 0; for (const k in this.gone) if (k !== 'core') n += this.gone[k] * (WORTH[k] ?? 1); this.facts.worn = n; }
  ask() {}
  flash() { return false; }

  // How sure her radar is of the jet. Cloud between them hides it, and so do the waves when it is low and not yet near.
  _look(dt) {
    const F = this.F, P = this.C.player, d = F.dist, far = this.spec.sees;
    if ((this.lookT -= dt) <= 0) {
      this.lookT = LOOK;
      this.clear = d < far && !P.dead && F.count('radar') > 0 && !(P.pos.y < CLUTTER.high && d > CLUTTER.reach) && (this.C.world.cloudBetween?.(F.pos, P.pos) ?? 0) < 0.9;
    }
    if (!this.clear) { this.m = Math.max(0, this.m - dt / 6); return false; }
    this.m += dt * this.rate / (2.2 + 4 * d / far);
    return this.m >= 1;
  }
  update(dt) {
    const P = this.C.player, F = this.F, f = this.facts;
    if (this.state === 'up') {
      if (F.phase === 'falling') { this.state = 'falling'; this.gone.core = 1; }
      else if (!F.busy) this.state = 'down';
      else if (!this.awake) {
        if (this._look(dt)) { this.seen = true; this.m = 1; F.silent = false; this._rouse(); this.tell.seen?.(); }
        else if (F.hot) { this.m = 1; F.silent = false; this._rouse(); this.tell.struck?.(); }        // (hit, or the jet all but over her deck)
      }
    }
    if (this.state === 'falling') { f.left = Math.max(0, SINKS - (F.fallT ?? 0)); if (!F.busy) this.state = 'down'; }
    if (this.state !== 'down') {
      this.at.x = F.pos.x; this.at.z = F.pos.z;
      const core = F.slots.find(e => e.fort.kind === 'core');
      f.dist = f.echo = Math.hypot(F.pos.x - P.pos.x, F.pos.z - P.pos.z);          // (over the sea: from over the cloud she is as near as she looks on the radar)
      f.open = F.phase === 'open' || F.phase === 'falling';
      f.core = F.phase === 'open' && core.maxHp ? Math.max(0, core.hp) / core.maxHp : F.phase === 'falling' ? 0 : 1;
    }
    f.state = this.state;
  }
  keep() {
    if (this.state !== 'up') return { down: true };
    const F = this.F;
    return { x: wrap(F.pos.x - this.goal.x), y: 700, z: wrap(F.pos.z - this.goal.z), heading: F.heading, leg: F.leg, hp: F.slots.map(e => (e.alive ? e.hp : 0)), gone: { ...this.gone }, seen: this.seen, open: F.phase === 'open', ships: this.ships.filter(q => q.e.alive).map(q => q.i) };
  }
}
