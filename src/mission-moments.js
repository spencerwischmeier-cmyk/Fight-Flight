// A moment of its own for seven more missions of the first act (docs/MISSIONS.md, "Moments"): short, seen, spoken, and never what wins or loses the mission.
//   First     Last Light: Ember Two and Three are on his wings as it begins, out of fuel, and leave him the evening
//   Field     Harrow Watch: the field's own guns, and what a bomber that gets through does to it
//   Thorn     Long Shadows: before their leader fights, he comes up beside Ember One with his guns cold, to see who it is
//   Rail      Cold Morning: a big missile is raised on the slope; burn it on its rail, or chase it, or let Harrow have it
//   Powder    Salt Road: the second convoy has an ammunition ship in the middle of it, and it goes up a few seconds after it is sunk
//   Lamp      Low Tide: a lamp on the water marks the way between the beams
//   Straggler Slow Freight: Drover Two loses an engine, drops back alone, and throws his load over the side to get up again
//   Day       the daily sortie, on a day of 'Two of ours'
// Each is a mission's class as src/mission-act2.js describes them (JOBS), beside the mission's ordinary rules. `plain: true`: the marks are the mission's own.
// No page in it: it runs in Node.
import * as THREE from 'three';
import { sendAt, Hunters } from './mission-hunters.js';
import { sendWinged, WINGED } from './winged.js';
import { pointAlong } from './foe-kinds.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), rnd = k => (Math.random() * 2 - 1) * k;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
export class Moment {
  constructor(combat, m, goal, tell, was = null) { this.C = combat; this.goal = goal; this.tell = tell; this.plain = true; this.sure = null; this.facts = { at: -1, done: 0, total: 0, complete: false }; this.state = was?.state ?? ''; this.level = combat.level?.id ?? 'normal'; this.t = 0; this.thin = !!tell.narrow?.(); }          // (thin: a phone held upright: who comes alongside sits further ahead and nearer in, or he is outside the picture)
  // (metres from the goal, in the player's own lap of the world)
  _at(x, y, z, out) { const P = this.C.player.pos, W = this.tell.wrap; return out.set(P.x + W(this.goal.x + x - P.x), y, P.z + W(this.goal.z + z - P.z)); }
  mine() { return false; }          // (is this one the class's own, which the rules need not count? Its end is told to `kill` alone)
  update() {} kill() {} driven() {} down() {} send() { return 0; } ships() { return 0; } has() { return false; } owns() { return false; } mark() { return false; } rows() { return []; }
  keep() { return { state: this.state }; }
  release() {}
}

// ---------------------------------------------------------------- Last Light
// The first thing anybody sees of the campaign: two of ours, one off each wing, in the last of the sun. Seven seconds, a word, and first one and then the other rolls
// away and climbs for home on his burner. They fire at nothing and nothing is counted.
export const FIRST = { slots: [[-33, -2, 45], [37, 2, 36]], stay: 7.4, apart: 0.7, away: 9 };
export class First extends Moment {
  constructor(...a) { super(...a); this.ours = []; this.fly = (f, dt) => this._fly(f, dt); }
  _place(i, out) { const F = this.C.flight, S = FIRST.slots[i], n = this.thin; return out.copy(this.C.player.pos).addScaledVector(F.right, S[0] * (n ? 0.55 : 1)).addScaledVector(F.up, S[1] + (n ? 5 : 0)).addScaledVector(F.forward, S[2] * (n ? 1.9 : 1)); }
  update(dt, run) {
    if (run.over || run.phase > 0 || this.state === 'gone' || !this.C.flight) return;
    if (!this.state) {
      this.state = 'with'; this.ours = this.C.spawnFriends?.(2, { bearing: 0, distance: 300, hold: 999, quiet: true }) ?? []; const P = this.C.player;
      this.ours.forEach((f, i) => { f.num = i; f.pilot = this.fly; f.name = ['Ember Two', 'Ember Three'][i]; this._place(i, f.pos); f.fwd.copy(P.fwd); f.vel.copy(P.vel); f.speed = P.speed || P.vel.length(); f.bank = 0; f.off = new THREE.Vector3(); this.C._pose?.(f); });
      return;
    }
    if (run.phase === 0) { const was = this.t; this.t += dt; if (was < 4.6 && this.t >= 4.6 && this.ours.length) this.tell.say('w1Home', 6, 0, 5); }
    if (this.t > FIRST.stay + FIRST.away) this.release();
  }
  _fly(f, dt) {
    const C = this.C, P = C.player, F = C.flight, i = f.num, t = this.t - FIRST.stay - i * FIRST.apart; f.dist = f.pos.distanceTo(P.pos); f.state = 'transit'; f.target = null;
    if (t < 0) {          // in his place: never quite still, and a breath behind whatever Ember One does
      this._place(i, _a); const s = this.t * 1.1 + i * 2.1; _b.copy(_a).addScaledVector(F.up, Math.sin(s) * 0.8).addScaledVector(F.right, Math.sin(s * 0.63 + 1) * 1.1).sub(f.pos); const l = _b.length();
      f.vel.copy(P.vel).addScaledVector(_b, Math.min(2.6, 120 / Math.max(l, 1))); f.pos.addScaledVector(f.vel, dt); f.speed = f.vel.length(); f.fwd.lerp(F.forward, 1 - Math.exp(-dt * 7)).normalize(); f.bank += (F.bank * Math.PI / 180 - f.bank) * Math.min(1, dt * 4.5); C._pose?.(f); C._wear(f); return;
    }
    const q = i ? 1 : -1; _a.copy(f.fwd).setY(0).normalize(); _b.set(f.pos.x + _a.x * 900 - _a.z * q * 1500, f.pos.y + 620, f.pos.z + _a.z * 900 + _a.x * q * 1500); C._fly(f, _b, (f.turn || 0.5) * 1.3, Math.min(470, f.speed + 140), dt); C._wear(f);
  }
  release() { for (const f of this.ours) if (f.alive) { f.pilot = null; f.home = true; f.target = null; } this.ours = []; this.state = 'gone'; }
}

// ---------------------------------------------------------------- Harrow Watch, and the daily sortie's bombers
// Until round 22 a bomber that got through was a number: it vanished over the field and nothing fell. Now the field sees it coming (its own guns, black bursts round it from
// five kilometres out: a help, never a rescue), and what it came to do is seen: a stick of bombs along its way across the grass, and three fires that go on burning.
export const FIELD = { reach: 5600, near: 12000, every: 0.42, bite: 3.2, bombs: 9, fall: 2.4, gap: 0.22, step: 125, beside: 380, fires: 6 };
export class Field extends Moment {
  constructor(combat, m, goal, tell, was) { super(combat, m, goal, tell, was); this.sticks = []; this.fires = (was?.fires ?? []).map(f => [...f]); this.by = { friend: true, name: 'Harrow', kills: 0, alive: true }; this.look = 0; this.aimed = null; this.n = 0; }
  _base(out) { const B = this.tell.base?.(), P = this.C.player.pos, W = this.tell.wrap; return out.set(P.x + W((B?.x ?? this.goal.x) - P.x), Math.max(0, B?.height ?? 0), P.z + W((B?.z ?? this.goal.z) - P.z)); }
  through(e) { const h = Math.hypot(e.fwd.x, e.fwd.z) || 1; this.sticks.push({ x: e.fwd.x / h, z: e.fwd.z / h, i: 0, t: FIELD.fall, side: this.sticks.length % 2 ? 1 : -1 }); }
  update(dt, run) {
    const C = this.C, base = this._base(_a), far = base.distanceToSquared(C.player.pos) > FIELD.near * FIELD.near;
    for (const s of this.sticks) if (s.i < FIELD.bombs && (s.t -= dt) <= 0) {
      s.t = FIELD.gap; const u = (s.i++ - FIELD.bombs / 2) * FIELD.step, x = base.x + s.x * u - s.z * s.side * FIELD.beside + rnd(26), z = base.z + s.z * u + s.x * s.side * FIELD.beside + rnd(26), y = C.ground?.(x, z) ?? base.y;
      _b.set(x, Math.max(0, y) + 4, z); if (!far) C.groundBlast?.(_b, 1.15, !(y > 0)); if (s.i % 3 === 2 && y > 0 && this.fires.length < FIELD.fires) this.fires.push([x - base.x, y, z - base.z]);
    }
    if (far) return;
    if (this.fires.length && (this.puff = (this.puff ?? 0) - dt) <= 0) { this.puff = 0.55 / this.fires.length; const f = this.fires[this.turn = ((this.turn ?? 0) + 1) % this.fires.length]; _b.set(base.x + f[0], f[1] + 3, base.z + f[2]); C._spawn?.('soot', _b, 4, 13 + Math.random() * 4, 2, 9, 7, 40); if (this.turn === 0) C._spawn?.('fire', _b, 0, 3, 0, 0.5, 4, 8); }
    if (run.over) return;
    // the field's own guns: at whichever comes nearest
    if ((this.look -= dt) <= 0) { this.look = 0.5; let bd = FIELD.reach * FIELD.reach; this.aimed = null; for (const e of C.enemies) if (e.alive && e.kind === 'heavy' && !e.friend) { const d = e.pos.distanceToSquared(base); if (d < bd) { bd = d; this.aimed = e; } } }
    const e = this.aimed; if (!e?.alive) return; if (!this.state) { this.state = 'told'; this.tell.say('a2Field', 5, 0.5, 8); }
    if ((this.shot = (this.shot ?? 0) - dt) > 0) return; this.shot = FIELD.every * (0.7 + Math.random() * 0.6);
    // (a burst in the sky near it, black, with a spark in it; one in four is near enough to be felt)
    const close = Math.random() < 0.25; _b.copy(e.pos).addScaledVector(e.vel, 0.12); _b.x += rnd(close ? 34 : 130); _b.y += rnd(close ? 24 : 80); _b.z += rnd(close ? 34 : 130); C._spawn?.('flash', _b, 0, 0, 0, 0.1, 5, 12); C._spawn?.('soot', _b, 3, -1, 2, 5.5, 7, 23);
    if (close && e.hp > e.maxHp * 0.12) { e.hp -= FIELD.bite; e.hitT = C.now + 0.1; }          // (never the last of it: that is for whoever flies)
    if (C.tracers?.fire && this.n++ % 2 === 0) for (let i = 0; i < 3; i++) { const q = this.n * 2.1 + i * 2.4, w = _c.set(base.x + Math.cos(q) * 420, base.y + 8, base.z + Math.sin(q) * 420), l = w.distanceTo(e.pos), r = C.tracers.fire(w, new THREE.Vector3().subVectors(e.pos, w).addScaledVector(e.vel, l / 1000).multiplyScalar(1000 / l).add(_b.set(rnd(26), rnd(26), rnd(26))), Math.min(3.4, l / 1000)); if (r) { r.by = this.by; r.foe = false; r.dmg = 0; r.dim = i !== 0; } }
  }
  after(dt, run) { this.update(dt, run); }
  keep() { return { state: this.state, fires: this.fires }; }
}

// ---------------------------------------------------------------- Long Shadows
// He flies the same way as Ember One and lets himself be caught up: seen all the way, ahead and a little to the left, until he sits off the left wing. A nod of
// the wings, six seconds, and he rolls away, and then the fight begins. Shot at, he goes at once, and there is nothing to be had for it.
// (off the left wing since round 23: on a phone the right half of the picture is thumbs and buttons, and there he sat behind them)
// In a cloud nobody would see him: while there is white round Ember One, or on the next three seconds of his way, he keeps ahead of him, at the nearest height where the way
// is clear, and whoever follows him comes out of it. Seventeen seconds of that at the most (`lead`): then he comes alongside wherever they are.
export const SALUTE = { ahead: 1900, side: -330, up: 60, slot: [-33, 5, 42], close: 95, hold: 6.5, wait: 30, away: 4.2, points: 700, lead: 17 };
const LEAD = 420, OUT = [80, -120, 200, 340, -260, 500, -420, 700];          // how far ahead of him he keeps, and the heights over and under him that he tries
export class Thorn extends Moment {
  constructor(...a) { super(...a); this.state = this.state === 'took' ? 'took' : ''; this.e = null; this.fly = (C, e, dt) => this._fly(e, dt); }
  send(g) {
    const C = this.C, P = C.player, h = Math.hypot(P.fwd.x, P.fwd.z) || 1, x = P.fwd.x / h, z = P.fwd.z / h, S = SALUTE, calm = !P.dead && C.flight;
    const e = (calm ? sendAt(C, 1, g.kind, P.pos.x + x * S.ahead - z * S.side, P.pos.y + S.up, P.pos.z + z * S.ahead + x * S.side, x, z, 40) : C.spawn(1, { kind: g.kind, bearing: 0, distance: 8500, hold: 8 }))[0]; if (!e) return 0;
    if (g.tough) e.hp = e.maxHp = Math.round(e.maxHp * g.tough);
    this.e = e; this.k = e.k; this.hp = e.hp; this.t = 0; this.held = 0; this.state = calm ? 'come' : 'none'; if (!calm) return 1; e.truce = true;
    e.k = { ...e.k, own: this.fly }; e.speed = 200; e.vel.set(x, 0, z).multiplyScalar(200); return 1;
  }
  _off(shot) {          // he has seen enough: over on his back and away, and in a few seconds he is their leader again
    if (this.state !== 'come' && this.state !== 'beside') return; const took = !shot && this.state === 'beside';
    this.state = 'away'; this.took = took; this.t = 0; this.spin = 0; if (this.e) this.e.truce = false;
    if (took) { this.tell.toast(`He's seen enough. Guns are free`, 'good'); this.tell.say('e7Bow', 7, 0.2, 6); } else if (shot) { this.tell.toast('So much for that: he breaks away', 'bad'); this.tell.say('e7Shot', 7, 0.2, 6); }
  }
  // null: nothing white round him nor on his way; or else the height, nearest his own, from which the way on is clear
  _out() {
    const W = this.C.world, P = this.C.player, p = P.pos; if (!W?.cloudBetween) return null;
    if (W.cloudBetween(p, _b.copy(P.vel).multiplyScalar(3.2).add(p)) < 0.6 && !(W.cloudAt(p.x, p.y, p.z) > 0.05)) return null;
    const h = Math.hypot(P.fwd.x, P.fwd.z) || 1, x = P.fwd.x / h, z = P.fwd.z / h; let best = p.y + 80, least = 1e9;
    for (const up of OUT) { const y = p.y + up; if (y < 500) continue; _c.set(p.x + x * LEAD, y, p.z + z * LEAD); const tau = W.cloudBetween(_c, _b.set(p.x + x * 1900, y, p.z + z * 1900)) + Math.abs(up) * 0.0008; if (tau < least) { least = tau; best = y; } }
    return best;
  }
  _fly(e, dt) {
    const C = this.C, F = C.flight, P = C.player, S = SALUTE; this.t += dt; e.dist = e.pos.distanceTo(P.pos); e.cooldown = Math.max(e.cooldown ?? 0, 2.5); e.state = 'transit';
    if (this.state === 'away') {
      const s = this.t; this.spin -= dt * (s < 0.9 ? 7 : 0); _a.copy(e.fwd).setY(0).normalize(); _b.set(e.pos.x + _a.x * 1400 + _a.z * 1700, e.pos.y + 520, e.pos.z + _a.z * 1400 - _a.x * 1700);
      C._fly(e, _b, e.turn * 1.25, Math.min(460, e.speed + 160), dt); if (s < 0.9) pointAlong(e.fwd, this.spin, e.right, e.quat); C._wear(e);
      if (s > S.away) { e.k = this.k; e.cooldown = 1.5; this.state = this.took ? 'took' : 'shot'; }
      return;
    }
    // the place off the left wing; he closes on it as fast as he has far to go, in the player's own turn: whoever turns hard is waited for, not cut across
    if (this.state === 'come' && (this.lookT = (this.lookT ?? 0) - dt) <= 0) { this.lookT = 0.4; this.out = this.t < S.lead ? this._out() : null; if (this.out !== null && !this.told && this.t > 6.5) { this.told = true; this.tell.toast('Follow him out of the cloud', 'info'); } }
    const n = this.thin; if (this.state === 'come' && this.out != null) _a.copy(P.fwd).setY(0).normalize().multiplyScalar(LEAD).add(P.pos).setY(Math.max(this.out, 300)); else _a.copy(P.pos).addScaledVector(F.right, S.slot[0] * (n ? 0.6 : 1)).addScaledVector(F.forward, S.slot[2] * (n ? 2 : 1)).addScaledVector(F.up, S.slot[1] + (n ? 3 : 0));
    // (how that place itself moves: a wing man on the outside of a turn has further to go than the one he sits beside)
    const W = this.slotV ??= P.vel.clone(), w = this.slotAt ??= _a.clone(); if (this.state === 'come' && this.out != null) w.copy(_a).addScaledVector(P.vel, -dt);          // (the place ahead goes as he does, however it jumps)
    const far = w.distanceToSquared(_a) > 90 * 90; if (dt > 0 && !far) { _b.subVectors(_a, w).multiplyScalar(1 / dt); W.lerp(_b, 1 - Math.exp(-dt * 9)); } w.copy(_a); _a.sub(e.pos);
    const l = _a.length(), close = clamp(1 - (l - 60) / 240, 0, 1), v = Math.min(155, l * (0.62 + close * 0.9)), q = 1 - Math.exp(-dt * (1.8 + close * 10)); _a.multiplyScalar(v / (l || 1)).add(W);
    e.vel.lerp(_a, q); e.speed = clamp(e.vel.length(), 95, 640); e.vel.setLength(e.speed); e.pos.addScaledVector(e.vel, dt);
    const low = Math.max(0, C.ground?.(e.pos.x, e.pos.z) ?? 0) + 30; if (e.pos.y < low) e.pos.y = low;
    const near = clamp(1 - (l - 40) / 420, 0, 1); _b.copy(e.vel).normalize().lerp(F.forward, near).normalize(); e.fwd.lerp(_b, 1 - Math.exp(-dt * 6)).normalize();
    const nod = this.state === 'beside' && this.held < 1.9 ? Math.sin(this.held * 6.6) * 0.42 * Math.min(1, (1.9 - this.held) * 3) : 0;
    e.bank += (F.bank * Math.PI / 180 * near - e.bank) * Math.min(1, dt * 5); pointAlong(e.fwd, e.bank + nod, e.right, e.quat); C._wear(e);
    if (this.state === 'come' && l < S.close && this.out == null) { this.state = 'beside'; this.held = 0; this.tell.say('e7Leader', 7, 0.4, 6); }
    else if (this.state === 'beside') { if (l < S.close * 3) this.held += dt; if (this.held > S.hold) this._off(false); }
  }
  update(dt, run) {
    const e = this.e; if (!e || run.over) return;
    if (this.state === 'come' || this.state === 'beside') { if (!e.alive) { this.state = 'shot'; e.truce = false; } else if (e.hp < this.hp - 0.5) this._off(true); else if (this.C.player.dead || (this.state === 'come' && this.t > SALUTE.wait) || this.t > SALUTE.wait + 14) this._off(false); }
    else if (this.state === 'away' && !e.alive) this.state = this.took ? 'took' : 'shot';
  }
  rows() { const s = this.state === 'away' ? (this.took ? 'took' : 'shot') : this.state; return s === 'took' ? [['Flew beside their leader', 'Yes', SALUTE.points]] : []; }
  release() { if (this.e) this.e.truce = false; if (this.e?.alive && this.k && this.e.k?.own === this.fly) this.e.k = this.k; this.e = null; }
}

// ---------------------------------------------------------------- Cold Morning
// A winged missile (src/winged.js) on a rail: it comes up slowly out of the scrub in its own white breath, and the seconds are counted out loud. A hit on it there
// takes whatever stands near with it. Once it has gone it flies low over the sea for Harrow, and can be caught for half a minute.
export const RAIL = { x: 140, z: 620, at: 13, raise: 12, count: { easy: 62, normal: 50, hard: 44 }, armour: 70, blast: 400, burnt: 700, caught: 300, idle: 300, far: 8500 };
export class Rail extends Moment {
  constructor(...a) { super(...a); if (this.state === 'up') this.state = ''; this.rail = (C, e, dt) => this._stand(e, dt); this.left = RAIL.count[this.level] ?? RAIL.count.normal; this.told = 99; this.n = 0; }
  mine(e) { return !!e && (e === this.e || e === this.car); }          // (its points are the row on the debrief)
  _raise() {
    const C = this.C, p = this.tell.level?.(this.goal.x + RAIL.x, this.goal.z + RAIL.z) ?? null, x = (p?.x ?? this.goal.x + RAIL.x) - this.goal.x, z = (p?.z ?? this.goal.z + RAIL.z) - this.goal.z;
    this.spot = [x, Math.max(0, C.ground?.(this.goal.x + x, this.goal.z + z) ?? p?.h ?? 0), z]; this._at(...this.spot, _a);
    const B = this.tell.base?.(), W = this.tell.wrap, tx = _a.x + W((B?.x ?? this.goal.x + 30000) - _a.x), tz = _a.z + W((B?.z ?? this.goal.z) - _a.z), d = Math.hypot(tx - _a.x, tz - _a.z) || 1;
    this.hx = (tx - _a.x) / d; this.hz = (tz - _a.z) / d; const e = sendWinged(C, _a, _b.set(this.hx, 0.1, this.hz), { x: tx, z: tz }); if (!e) { this.state = 'none'; return; }
    this.e = e; this.k = e.k; e.k = { ...e.k, own: this.rail, name: 'Big missile', tag: 'ROCKET' }; e.hp = e.maxHp = RAIL.armour; e.speed = 0; e.vel.set(0, 0, 0); this.state = 'up'; this.t = 0;
    // (it stands on a launcher like those of the missile sites, one that has nothing else to fire: whichever of the two is hit, both go)
    const R = this.car = C.spawnSites?.([{ kind: 'missile', x: _a.x, z: _a.z, heading: Math.atan2(-this.hx, -this.hz) * 180 / Math.PI, calm: true }])?.[0] ?? null; if (R) R.k = { ...R.k, name: 'Launcher', tag: 'RAIL', mslRange: 0 };
    this.tell.toast('A big missile is going up: burn it', 'bad'); this.tell.say('a6Rail', 7, 0.3, 9);
  }
  _stand(e, dt) {
    const C = this.C, k = clamp(this.t / RAIL.raise, 0, 1), up = 0.06 + 1.06 * k * k * (3 - 2 * k), c = Math.cos(up); this._at(...this.spot, _a);
    e.fwd.set(this.hx * c, Math.sin(up), this.hz * c); e.pos.copy(_a).addScaledVector(e.fwd, 7); e.pos.y += 4; e.vel.set(0, 0, 0); e.speed = 0; e.bank = 0; e.dist = e.pos.distanceTo(C.player.pos); pointAlong(e.fwd, 0, e.right, e.quat);
    // (its breath: white, rolling off the rail and down the slope; more of it as the time comes. It is what is seen from five kilometres)
    if ((this.puff = (this.puff ?? 0) - dt) <= 0) {
      const late = this.left < 9; this.puff = late ? 0.11 : 0.26; _b.copy(_a); _b.y += 5; C._spawn?.('foam', _b, rnd(late ? 16 : 6) + 5, late ? 5 : 9 + Math.random() * 5, rnd(late ? 16 : 6) + 2, 4.5 + Math.random() * 2, late ? 6 : 4, late ? 26 : 19);
      if (late && (this.beat = !this.beat)) { _b.y += 3; C._spawn?.('flash', _b, 0, 0, 0, 0.16, 3, 9); }
    }
  }
  _go() {
    const e = this.e, C = this.C; this.state = 'flown'; this.t = 0; e.k = { ...this.k, name: 'Big missile', tag: 'ROCKET' }; e.wing = { t: 0, to: null, y: 0, near: false, puff: 0, left: 1e9 }; e.speed = 26; e.vel.copy(e.fwd).multiplyScalar(26); e.pos.addScaledVector(e.fwd, 14);
    this._at(...this.spot, _a); _a.y += 5; for (let i = 0; i < 12; i++) { const a = i * 0.524; C._spawn?.('foam', _a, Math.cos(a) * (26 + rnd(8)), 5 + Math.random() * 5, Math.sin(a) * (26 + rnd(8)), 5 + Math.random() * 2, 8, 34); } C._spawn?.('glare', _a, 0, 8, 0, 1.1, 24, 50); this.tell.boom?.(_a, 0.7);
    this.tell.toast('It\'s away: catch it', 'bad'); this.tell.say('a6Away', 7, 0.2, 7);
  }
  update(dt, run) {
    if (run.over || run.phase < 1) return; this.t += dt; const e = this.e, C = this.C;
    if (!this.state) { if (this.t > RAIL.at) this._raise(); return; }
    if (this.state === 'up') {
      if (!e.alive || (this.car && !this.car.alive)) { if (e.alive) C._hitEnemy(e, 1e4); this._burn(); return; }
      this.left -= dt; const s = Math.ceil(this.left);
      if (s !== this.told) { this.told = s; if (s === 30 || s === 15) this.tell.toast(`${s} seconds, and it goes`, 'bad'); if (s <= 8 && s > 0) this.tell.beep(s < 4 ? 880 : 660, 0.05, 0.05); }
      if (this.left <= 0) this._go();
    } else if (this.state === 'flown') {
      if (!e.alive) { this.state = 'caught'; this.tell.say('a6Caught', 6, 0.6, 7); return; }
      this._at(...this.spot, _a); if (this.t > 12 && Math.hypot(e.pos.x - _a.x, e.pos.z - _a.z) > RAIL.far) { this.state = 'gone'; C.remove(e); this.e = null; this.tell.toast('It\'s gone, for Harrow', 'info'); this.tell.say('a6Gone', 6, 0.4, 9); }
    }
  }
  // burnt where it stood: a tank full of what it flies on goes up with it, and so does what stands by
  _burn() {
    this.state = 'burnt'; const C = this.C; this._at(...this.spot, _a); _a.y += 6; C.groundBlast?.(_a, 3); this.tell.boom?.(_a, 1); let n = 0; if (this.car?.alive) C._hitEnemy?.(this.car, 1e4);
    for (const o of [...this.tell.targets()]) if (o.alive && Math.hypot(o.pos.x - _a.x, o.pos.z - _a.z) < RAIL.blast) { C._hitEnemy?.(o, 150); if (!o.alive) n++; }
    this.n = n; this.tell.toast(n ? `Burned, and ${n === 1 ? 'one target' : `${n} targets`} with it` : 'Burned on its rail', 'good'); this.tell.say('a6Burnt', 7, 0.5, 7);
  }
  rows() { const S = this.state, R = RAIL; return S === 'burnt' ? [['Big missile', 'Burned on its rail', R.burnt]] : S === 'caught' ? [['Big missile', 'Caught in the air', R.caught]] : S === 'up' ? [['Big missile', 'Never flew', R.idle]] : S === 'flown' || S === 'gone' ? [['Big missile', 'Got away', 0]] : []; }
  release() { const e = this.e; if (e?.alive && (e.kind === 'winged' || e.k?.id === WINGED.id)) { e.k = this.k; this.C.remove?.(e); } this.e = null; }
}

// ---------------------------------------------------------------- Salt Road
// The cargo ship in the middle of the second convoy rides low. Sunk, it burns for four seconds and then goes up, and takes three quarters of whatever sails within
// six hundred metres: their warship, and the ship behind. And of him, if he is still there to look.
export const POWDER = { at: 9, burn: 4.2, reach: 640, far: 950, bite: 0.78, him: 46, points: 250 };
export class Powder extends Moment {
  constructor(...a) { super(...a); if (this.state !== 'gone') this.state = ''; this.n = 0; }
  update(dt, run) {
    if (run.over || run.phase < 1 || this.state === 'gone') return; const C = this.C; this.t += dt;
    if (!this.state) {
      if (this.t < 1) return; let bd = 1e12; this.e = null;          // (the one next to a warship: the first convoy's may still be about, miles off)
      for (const e of C.enemies) if (e.alive && e.ship && e.kind === 'cargo') { let d = 1e11; for (const o of C.enemies) if (o.alive && o.kind === 'escort') d = Math.min(d, e.pos.distanceToSquared(o.pos)); if (d < bd) { bd = d; this.e = e; } }
      if (!this.e) { if (this.t > 4) this.state = 'gone'; return; }
      this.state = 'sails'; this.e.k = { ...this.e.k, name: 'Ammunition ship', many: 'ammunition ships', tag: 'AMMO' }; this.place = this.e.pos.clone();
    }
    const e = this.e;
    if (this.state === 'sails') {
      if (!this.told && this.t > POWDER.at) { this.told = true; this.tell.toast('The middle one carries ammunition', 'info'); this.tell.say('a4Powder', 6, 0, 10); }
      if (e.alive) { this.place.copy(e.pos); return; }
      this.state = 'burns'; this.t = 0; this.pop = 0.3; this.tell.toast('It\'s burning: get well clear', 'bad'); this.tell.say('a4Clear', 8, 0.1, 3); return;
    }
    if (e && e.sink > 0) this.place.copy(e.pos);          // (it goes with the world as it is moved along)
    if (this.state === 'burns') {
      if ((this.pop -= dt) <= 0) { this.pop = 0.28 + Math.random() * 0.35; _a.copy(this.place); _a.x += rnd(50); _a.z += rnd(50); _a.y = 16 + Math.random() * 14; C.explode?.(_a, 0.4 + Math.random() * 0.3, 0.3); }
      if (this.t > POWDER.burn) this._blow();
    } else if (this.state === 'blown') {          // (what is left of it goes on going off)
      if (this.more > 0 && (this.pop -= dt) <= 0) { this.more--; this.pop = 0.22 + Math.random() * 0.3; _a.copy(this.place); _a.x += rnd(130); _a.z += rnd(130); _a.y = 8; C.groundBlast?.(_a, 1 + Math.random() * 0.9, true); }
      if (this.more <= 0) this.state = 'gone';
    }
  }
  _blow() {
    const C = this.C, p = _b.copy(this.place), P = C.player; p.y = 16; this.state = 'blown'; this.more = 6; this.pop = 0.25;
    C.groundBlast?.(p, 4.2, true); this.tell.boom?.(p, 1);
    for (let i = 0; i < 16; i++) { const a = i * 0.3927; C._spawn?.('foam', p, Math.cos(a) * 170, 3, Math.sin(a) * 170, 2.6, 16, 62); }          // (the ring that runs out over the water)
    for (const o of [...C.enemies]) {
      if (!o.alive || o.site || o === this.e) continue; const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (d > (o.ship ? POWDER.reach : 420) || (!o.ship && o.pos.y > 700)) continue;
      C._hitEnemy?.(o, o.ship ? o.maxHp * POWDER.bite : 90); if (!o.alive) this.n++;
    }
    const d = P.pos.distanceTo(p); if (d < POWDER.far) { const D = 100 - P.damage; C._hurt?.(Math.min(D - 1, POWDER.him * (1.15 - d / POWDER.far) * (C.level?.hit ?? 1)), 'flak'); }          // (never the whole of him)
    if (d > POWDER.far) this.tell.say('a4Boom', 6, 1.6, 8);
  }
  rows() { return this.n ? [['Sunk by the ammunition ship', String(this.n), this.n * POWDER.points]] : []; }
  release() { this.e = null; }
}

// ---------------------------------------------------------------- Low Tide
// Between the two platforms out at sea, where the beams leave a gap, somebody of ours has sat in a rubber boat since midnight with a lamp: Drover's second pilot. The lamp
// is the way through, seen from five kilometres on a grey sea; right over him, low, is worth something. (The boat and its dye are Small Light's, src/mission-raft.js.)
export const LAMP = { x: 0, z: -8700, seen: 5200, over: 260, high: 135, points: 400 };
export class Lamp extends Moment {
  constructor(...a) { super(...a); if (this.state !== 'over') this.state = ''; this.boat = null; this.beat = 0; this.ask = 0; }
  update(dt, run) {
    if (run.over || run.phase > 0) { if (this.boat && run.phase > 0) this.release(); return; }
    const C = this.C, P = C.player, p = this._at(LAMP.x, 0.4, LAMP.z, _a), d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); this.t += dt;
    if (!this.boat && (this.ask -= dt) <= 0) { this.ask = 1; this.boat = this.tell.raft?.(p) ?? null; } this.boat?.place(p, this.t);
    // two flashes and a breath; from far off as large as it must be to be seen, a two hundredth of the way to it
    // (photographed in round 23: from a mile and a half there was nothing. It is a flare's white point now, with a halo, lit two thirds of the time)
    if ((this.beat -= dt) <= 0) { this.two = !this.two; this.beat = this.two ? 0.46 : 0.94; if (d < 9000) { const k = 0.7 + d * 0.016; _b.set(p.x, 2.4 + k * 0.4, p.z); const f = C._spawn?.('flare', _b, 0, 3, 0, 0.44, k, k); if (f) f.puff = 9; } }
    if (!this.told && d < LAMP.seen) { this.told = true; this.tell.toast('A lamp on the water: fly over it, low', 'info'); this.tell.say('d9Lamp', 5, 0.2, 7); }
    if (this.state !== 'over' && !P.dead && d < LAMP.over && P.pos.y < LAMP.high) {
      this.state = 'over'; this.tell.toast('Right over him', 'good'); this.tell.say('d9Over', 5, 1.4, 9);
      for (let i = 0; i < 9; i++) { const a = i * 0.7; _b.set(p.x + Math.cos(a) * 7, 0.8, p.z + Math.sin(a) * 7); C._spawn?.('foam', _b, P.vel.x * 0.06 + Math.cos(a) * 9, 4, P.vel.z * 0.06 + Math.sin(a) * 9, 1.6, 2, 9); }          // (and he is wet)
    }
  }
  rows() { return this.state === 'over' ? [['Flew over the lamp', 'Yes', LAMP.points]] : []; }
  release() { this.boat?.remove?.(); this.boat = null; }
}

// ---------------------------------------------------------------- Slow Freight
// Drover Two loses an engine in the second third of the way: he smokes, sinks out of the line and falls a mile behind, where one jet cannot cover him and the
// others too. After half a minute his load goes over the side under three parachutes, and he climbs back into his place.
export const STRAGGLE = { at: 13, back: 1750, down: 620, slow: 40, dump: 34, up: 34, hunters: { easy: 1, normal: 2, hard: 2 }, points: 700 };
export class Straggler extends Moment {
  constructor(...a) { super(...a); if (this.state === 'out') this.state = ''; this.load = 0; }
  update(dt, run) {
    if (run.over || run.phase < 1) return; const D = this.tell.convoy?.(), C = this.C; if (!D) return; this.t += dt;
    if (!this.state) {
      if (this.t < STRAGGLE.at || run.phase !== 1) return; const f = this.f = D.ships[1]?.alive && D.ships[1].pilot ? D.ships[1] : D.ships[2]; if (!f?.alive || !f.pilot || D.alive < 2) { this.state = 'none'; return; }
      this.state = 'out'; this.t = 0; f.lagging = 0; f.sinking = 0; C.explode?.(_a.copy(f.pos).addScaledVector(f.fwd, 2), 0.45, 0.4);
      this.tell.toast(`${f.name} has lost an engine`, 'bad'); this.tell.say('d8Engine', 7, 0.3, 9); return;
    }
    const f = this.f; if (this.state !== 'out' || !f) return;
    if (!f.alive || !f.pilot) { this.state = 'lost'; return; }
    if (!this.sent && this.t > 7) {          // two of theirs who have seen it
      this.sent = true; const L = D.line, n = STRAGGLE.hunters[this.level] ?? 2, x = f.pos.x - L.ux * 5200 - L.uz * 3600, z = f.pos.z - L.uz * 5200 + L.ux * 3600;
      for (const e of sendAt(C, n, 'fighter', x, f.pos.y + 700, z, f.pos.x - x, f.pos.z - z, 3, 300)) D.hunt(e, f);
      this.tell.toast('Two fighters have seen him', 'bad');
    }
    if (this.t < STRAGGLE.dump) { f.lagging = Math.min(STRAGGLE.back, (f.lagging ?? 0) + STRAGGLE.slow * 1.5 * dt); f.sinking = STRAGGLE.down * Math.min(1, this.t / 26); }
    else {
      if (this.load < 3 && this.t > STRAGGLE.dump + this.load * 0.8) {          // over the side
        this.load++; const c = C.chutes?.send?.({ pos: _a.copy(f.pos).addScaledVector(f.fwd, -14).clone(), vel: f.vel.clone().multiplyScalar(0.8), quat: f.quat.clone(), friend: true, kind: 'load', fall: 0 }, 0); if (c) { c.from = null; c.up.set(0, 1, 0); c.age = 0.6; c.vel.y -= 14; }          // (pushed out over the ramp, not thrown from a seat)
        if (this.load === 1) { this.tell.toast('His load goes over the side', 'info'); this.tell.say('d8Load', 5, 0.5, 12); }
      }
      f.lagging = Math.max(0, f.lagging - STRAGGLE.up * dt); f.sinking = Math.max(0, f.sinking - 22 * dt);
    }
    // the dead engine: a rope of dark smoke, thinning once he is lighter
    if ((this.puff = (this.puff ?? 0) - dt) <= 0) { const late = this.t > STRAGGLE.dump + 8; this.puff = late ? 0.5 : 0.16; _a.copy(f.pos).addScaledVector(f.fwd, -4); _a.x -= f.fwd.z * 7; _a.z += f.fwd.x * 7; C._spawn?.('soot', _a, f.vel.x * 0.1, 1, f.vel.z * 0.1, late ? 3 : 5.5, 2.4, late ? 9 : 17); if (!late && (this.beat = !this.beat) && f.dist < 6000) C._spawn?.('flash', _a, f.vel.x, f.vel.y, f.vel.z, 0.14, 2, 5); }
    if (this.load === 3 && f.lagging < 60) { this.state = 'back'; f.lagging = f.sinking = 0; this.tell.toast(`${f.name} is back in his place`, 'good'); this.tell.say('d8Back', 6, 0.3, 8); }
  }
  rows() { return this.state === 'back' || (this.state === 'out' && this.f?.alive) ? [['The one who fell behind', 'Brought back', STRAGGLE.points]] : this.state === 'lost' ? [['The one who fell behind', 'Lost', 0]] : []; }
  release() { const f = this.f; if (f) f.lagging = f.sinking = 0; this.f = null; }
}

// ---------------------------------------------------------------- the daily sortie: two of ours, with fighters on their tails (as free flight's call: src/calls.js)
// They cross his nose from one side to the other. Whoever gets the two off them has them with him for three quarters of a minute; what they shoot down is worth nothing to him.
export const PAIR = { points: 350, stay: 45, share: 0.45 };
export class Day extends Moment {
  constructor(combat, m, goal, tell, was) { super(combat, m, goal, tell, was); this.field = m.daily?.job === 'bombers' ? new Field(combat, m, goal, tell, was) : null; this.state = ''; this.ours = []; this.hunters = new Hunters(this.C); this.foes = []; }
  send(g) {
    const C = this.C, P = C.player, h = Math.hypot(P.fwd.x, P.fwd.z) || 1, ax = P.fwd.x / h, az = P.fwd.z / h, s = Math.random() < 0.5 ? -1 : 1, cx = -az * s, cz = ax * s, x = P.pos.x + ax * 1900 + cx * 620, z = P.pos.z + az * 1900 + cz * 620, l = Math.hypot(ax * 0.6 - cx * 0.8, az * 0.6 - cz * 0.8), hx = (ax * 0.6 - cx * 0.8) / l, hz = (az * 0.6 - cz * 0.8) / l;
    const y = Math.max(P.pos.y + 60, (C.ground?.(x, z) ?? 0) + 500); this.ours = C.spawnFriends?.(2, { distance: 1900, hold: 14, quiet: true }) ?? [];
    this.ours.forEach((f, i) => { f.pos.set(x + ax * 190 * i - hx * 150 * i, y + 30 * i, z + az * 190 * i - hz * 150 * i); f.fwd.set(hx, 0, hz); f.speed = 270; f.vel.copy(f.fwd).multiplyScalar(270); f.head = Math.atan2(hz, hx); f.formed = false; f.away = true; }); if (this.ours[1]) this.ours[1].hp *= 0.62;          // (one has been hit already: his smoke says who is in trouble)
    this.foes = sendAt(C, g.n, g.kind, x - hx * 640, y + 60, z - hz * 640, hx, hz, 7, 200); this.foes.forEach((e, i) => { e.speed = 285; const f = this.ours[i % Math.max(1, this.ours.length)]; if (f) this.hunters.add(e, f); });
    this.state = 'chased'; this.t = 0; this.tell.say('cPair', 6, 0.4, 8); return this.foes.length;
  }
  through(e) { this.field?.through(e); }
  after(dt, run) { this.field?.after(dt, run); }
  update(dt, run) {
    this.field?.update(dt, run); if (!this.state || run.over) return; this.t += dt; const left = this.ours.filter(f => f.alive && !f.home);
    if (this.state === 'chased') {
      this.hunters.update(dt); if (this.t < 60) for (const f of left) { f.cooldown = Math.max(f.cooldown, 2); f.gunT = Math.max(f.gunT ?? 0, 0.5); }          // (they have their hands full: it is his to do)
      if (this.foes.every(e => !e.alive)) { this.state = 'free'; this.t = 0; this.n = this.ours.filter(f => f.alive).length; if (left.length) this.tell.say('cPairOk', 6, 0.6, 8); }
      else if (!this.ours.some(f => f.alive)) { this.state = 'lost'; this.n = 0; this.hunters.list.length = 0; for (const e of this.foes) if (e.alive) { e.prey = null; e.preyT = 0; } }
    } else if (this.state === 'free') {
      for (const f of left) f.cooldown += dt * (1 - PAIR.share); if (this.t > PAIR.stay) { this.state = 'gone'; for (const f of left) { f.home = true; f.target = null; } if (left.length) this.tell.toast('The two of them are heading home', 'info'); }
    }
  }
  rows() { return this.state ? [['Two of ours', this.n ? `${this.n} safe` : this.state === 'chased' ? '-' : 'Lost', (this.n ?? 0) * PAIR.points]] : []; }
  release() { this.ours = []; this.foes = []; this.hunters.list.length = 0; }
}
