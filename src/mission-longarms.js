// "Long Arms", the second of the extras: a submarine that got away from the yard behind the falls comes up in the morning
// mist and sends slow winged missiles at Harrow Quay. Catch those before they arrive, then the boat itself.
// The boat is the fight's (`combat.spawnSubmarine({ target, salvos, after, radio })`, news 'sub:up', 'sub:fire', 'sub:dive', 'sub:down',
// 'winged:near', 'winged:hit', 'winged:down', enemies of kind 'winged'). `Boat` below counts what she sends and what became of it, and
// stands in for her where the fight has none: a warship lying still, and bombers for missiles. No page in it: it runs in Node.
import { wrap } from './mission-logic.js';

export const BROKEN = 1000;      // points for breaking her back, on top of her parts

export const LONGARMS = {
  id: 'long-arms', name: 'Long Arms', place: 'Harrow Quay', sky: 'mist', kind: 'defence', extra: true,
  blurb: 'Second: a boat got away from the yard, and Harrow Quay is in its reach.',
  why: 'The yard behind the falls had one boat ready. It slipped out the night before you came, and now it is off Harrow Quay.',
  checkpoints: true,
  brief: ['m12Brief1', 'm12Brief2'],
  expect: 'Her missiles fly low, straight and slower than you: turn in behind them. Then go for the boat while she is up. When she dives, watch for bubbles.',
  suits: { by: 'speed', text: 'A fast one does well: the missiles have a head start.' },
  lives: 3, par: 360, leaks: 4, ranks: { S: 10500, A: 9700, B: 7000, easy: { S: 7900, A: 7300, B: 6500 }, hard: { S: 14200, A: 12000, B: 8500 } },
  through: { one: 'A missile', many: 'missiles', row: 'Missiles through', why: 'Too many missiles reached Harrow Quay' },
  goal: { island: 'Harrow', reach: 500, town: { x: 34149, z: 30523, name: 'Harrow Quay' } },
  start: { at: { x: 300, y: 700, z: 2200, toward: { x: 0, z: 15000 } } },
  boat: { x: 0, z: 15000, salvos: 3, after: 7 },          // metres from the goal; how many times she fires; seconds until she is up
  calls: { leak: 'm12Leak', win: 'm12Win' },
  phases: [
    {
      goal: 'Stop the missiles', plan: 'Shoot down her missiles before they reach Harrow Quay',
      objective: { type: 'salvo' },
      start: { toast: 'Watch the water ahead' },
      tips: [{ at: 14, toast: 'They fly low, straight for the town' }, { at: 30, toast: 'Let them pass, then turn in behind' }],
      done: { toast: 'All dealt with. Now the boat', say: 'm12Boat' }, rest: 0,
    },
    {
      goal: 'Sink the Hollowtide', plan: 'Sink the submarine: open wells, tower, stern',
      objective: { type: 'boat' }, mood: 'boss',
      groups: [
        { n: 2, at: 12, bearing: 50, distance: 6500, height: 1200, hold: 8, kind: 'fighter', toast: 'Two fighters, come to cover the boat' },
        { n: 2, at: 70, bearing: -60, distance: 7000, height: 1400, hold: 7, kind: 'fighter', toast: 'Two more fighters' },
      ],
      tips: [{ at: 8, toast: 'Follow the bubbles: she comes up to fire' }, { at: 30, toast: 'Her open wells count for most' }],
      done: { }, rest: 4,
    },
    {
      goal: 'Fly home', plan: 'Fly home to Harrow',
      objective: { type: 'reach', within: 6500, least: 14 },
      to: { x: 2751, z: -2823, name: 'Harrow' }, mood: 'home',
    },
  ],
};

export class Boat {
  // tell: { up(), dive(), fire(), near() }, all optional
  constructor(combat, spec, goal, tell = {}, was = null) {
    this.C = combat; this.spec = spec; this.goal = goal; this.tell = tell; this.kind = combat.spawnSubmarine ? 'winged' : 'heavy';
    this.x = goal.x + (was?.x ?? spec.x); this.z = goal.z + (was?.z ?? spec.z);
    this.up = false; this.load = 0; this.sub = null; this.own = null; this.t = 0; this.next = 0; this.shot = 0; this.through = 0; this.said = 0;
    this.at = { x: this.x, y: 20, z: this.z, name: 'Submarine' };
    this.facts = { first: 3, sent: 0, stopped: 0, flying: 0, fired: 0, quiet: 0, down: !!was?.down, gone: 0, parts: 0, dist: Infinity };
    if (was?.down) return;
    const X = this._near('x'), Z = this._near('z'), after = was ? 2 : spec.after;
    if (combat.spawnSubmarine) this.sub = combat.spawnSubmarine({ x: X, z: Z, target: { x: this._goal('x'), z: this._goal('z'), name: 'Harrow Quay' }, salvos: spec.salvos, after });
    if (this.sub) { this.facts.first = this.sub.each ?? 3; this.facts.parts = this.sub.opens ?? 8; }
    else this.next = after;
  }
  _near(a) { const P = this.C.player.pos; return P[a] + wrap(this[a] - P[a]); }       // (in the player's own lap of the world)
  _goal(a) { const P = this.C.player.pos; return P[a] + wrap(this.goal[a] - P[a]); }
  // The stand-in's clock: up she comes, and then a flight of three every so often.
  _standIn(dt) {
    const C = this.C, f = this.facts;
    if ((this.next -= dt) > 0 || (this.own && !this.own.alive) || f.fired >= this.spec.salvos) return;
    const P = C.player.pos, x = this._near('x'), z = this._near('z');
    if (!this.own) { this.own = C.spawnShips?.([{ kind: 'escort', x, z, heading: 60, speed: 0, calm: true }])?.[0] ?? null; this.news('up'); this.next = 2; if (!this.own) this.news('down'); return; }
    const dx = x - P.x, dz = z - P.z, F = C.player.fwd;
    const list = C.spawn(3, { kind: 'heavy', bearing: Math.atan2(dx * -F.z + dz * F.x, dx * F.x + dz * F.z) * 180 / Math.PI, distance: Math.max(600, Math.hypot(dx, dz)), height: 300, goal: { x: this._goal('x'), z: this._goal('z') } });
    if (list.length) this.news('fire');
    this.next = 50;
  }
  // The fight's news of her ('sub:up' and so on), or the stand-in's own.
  news(what, more = 0) {
    const f = this.facts;
    if (what === 'up') { this.up = true; this.tell.up?.(); }
    else if (what === 'dive') { this.up = false; this.tell.dive?.(); }
    else if (what === 'fire') { f.fired++; f.quiet = 0; this.load = more ?? 0; this.tell.fire?.(); }          // (more: how many of this salvo are still to come)
    else if (what === 'down') { this.up = false; f.down = true; f.gone = f.parts; }
  }
  // what of her can be shot at now (her parts, or the ship that stands in for her)
  targets() { if (this.facts.down) return []; const s = this.sub; return s ? (s.parts ?? s.slots ?? []).filter(e => e.alive) : this.own?.alive ? [this.own] : []; }
  part(worth = 1) { this.facts.gone = Math.min(this.facts.parts, this.facts.gone + (worth ?? 1)); }
  owns(e) { return e?.kind === this.kind; }
  kill(e) { if (this.owns(e)) this.shot++; else if (e && e === this.own) this.news('down'); }
  arrived() { this.through++; }
  update(dt) {
    const f = this.facts, C = this.C, P = C.player.pos;
    this.t += dt;
    if (!C.spawnSubmarine && !f.down) this._standIn(dt);
    let n = 0;
    for (const e of C.enemies) if (e.alive && e.kind === this.kind) n++;
    f.flying = n; f.stopped = this.shot; f.sent = Math.max(f.sent, this.shot + this.through + n);
    f.quiet = n || !f.sent ? 0 : f.quiet + dt; f.done = f.fired > 0 && n === 0 && f.quiet > (this.load > 0 ? 20 : 1.5);       // (done: the salvo is dealt with; one she never finished is not waited for)
    const s = this.sub?.pos ?? this.own?.pos;
    if (s && !f.down) { this.at.x = s.x; this.at.z = s.z; this.at.name = this.up ? 'Hollowtide' : 'Bubbles'; }
    f.dist = Math.hypot(wrap(this.at.x - P.x), wrap(this.at.z - P.z));
  }
  keep() { return { down: this.facts.down, x: wrap(this.at.x - this.goal.x), z: wrap(this.at.z - this.goal.z) }; }
}
