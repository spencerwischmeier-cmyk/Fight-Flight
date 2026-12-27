// The moment of "Midnight Hold" that is nobody else's: a light comes in from the sea, on fire. It is Drover One (whom he meets again in the eighth mission),
// with one engine burning and no wheels, and two of theirs behind him. He has nowhere to land but the field that is being held. Kept whole, he comes down the
// slope over the water and slides along the runway on his belly in a stream of sparks. Lost, the crew gets out and the hold goes on: it is points and a
// story, never the mission. He is a friend of the fight's own, flown from here (as src/mission-drover.js flies him on to the water). No page in it.
import * as THREE from 'three';
import { Hunters, sendAt } from './mission-hunters.js';
import { sparks } from './hits.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const LIMP = {
  at: 54, out: 12200, speed: 142, armour: { easy: 240, normal: 180, hard: 165 }, whole: 0.3,          // (a hit costs him about thirty: left alone he is gone within sight of the field. whole: how much of him is left as he comes: little enough that he burns)
  hunters: { easy: 1, normal: 2, hard: 2 }, behind: 9, points: 900,
};
const TOUCH = -430, BELLY = 2.6, SLIDE = 8.4;          // where on the runway he comes down (metres from its middle, the sea end first); how high he sits on his belly; how hard that slows him
const ROAD = [[14, 7, 34], [52, 4.2, 38], [81, 5.6, 46], [152, 7.4, 52], [238, 5, 56]];          // (how far along his slide each fire is left, how large, how long it burns)
// How high he is over the runway with s metres still to go to where he touches: steep far out, then a slope of three degrees
export const slope = s => (s <= 0 ? 0 : s < 3600 ? s * 0.052 + 2 * (1 - Math.exp(-s / 90)) : 189 + (s - 3600) * 0.088);

export class Limp {
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.goal = goal; this.tell = tell; this.level = LIMP.armour[combat.level?.id] ? combat.level.id : 'normal'; this.sure = null;
    this.facts = { at: -1, done: 0, total: 0, complete: false }; this.t = was?.t ?? 0; this.state = was?.state ?? ''; this.v = LIMP.speed; this.s = was?.s ?? -LIMP.out; this.hp = was?.hp ?? 1; this.f = null; this.hunters = new Hunters(combat); this.told = 0; this.fires = 0; this.rest = false; this.sentTwo = !!was?.two;
    try { combat._friendKind?.('transport'); } catch (e) { /* made when it is wanted */ }          // (his shape, made now and not in the middle of the flight)
    this._a = new THREE.Vector3(); this.fly = (f, dt) => this._fly(f, dt);
    const B = tell.base?.(); this.B = { x: B?.x ?? goal.x, z: B?.z ?? goal.z, y: B?.height ?? 27, ax: Math.cos(B?.heading ?? 0), az: Math.sin(B?.heading ?? 0) };
  }
  // the runway's own place in the player's lap of the world
  _here(u, out) { const B = this.B, P = this.C.player.pos, W = this.tell.wrap; out.set(P.x + W(B.x + B.ax * u - P.x), 0, P.z + W(B.z + B.az * u - P.z)); return out; }
  _come() {
    const C = this.C, B = this.B, f = C.spawnFriends?.(1, { aircraft: 'transport', bearing: 0, distance: 3000, hold: 999, quiet: true })?.[0]; if (!f) { this.state = 'none'; return; }
    this._was = { k: f.k, name: f.name }; f.k = { ...f.k, burner: false, brain: 'bomber' }; f.pilot = this.fly; f.name = 'Drover One'; f.tag = f.tagHit = null; f.after = 'none'; f.turn = 0.09; f.flareT = 0; f.bank = 0;
    f.maxHp = LIMP.armour[this.level] / LIMP.whole; f.hp = f.maxHp * LIMP.whole * this.hp;
    this._here(TOUCH + this.s, f.pos); f.pos.y = B.y + BELLY + slope(-this.s); f.fwd.set(B.ax, 0, B.az); f.speed = this.v; f.vel.copy(f.fwd).multiplyScalar(this.v); C._pose?.(f);
    this.f = f; this.state = 'in';
  }
  _fly(f, dt) {
    const C = this.C, B = this.B; f.dist = f.pos.distanceTo(C.player.pos); f.state = 'transit'; f.low = 0; this.w = (this.w ?? 0) + dt; const t = this.w;
    let near = 1e9; for (const x of C.missiles) if (x.alive && x.target === f) near = Math.min(near, x.pos.distanceTo(f.pos));
    if (near > 2400) f.flared = 0; else if ((f.flareT -= dt) <= 0 && near < 1300) { f.flareT = 5; f.flared++; C._flares?.(f.pos, f.vel, 1); }
    const air = this.s < 0, was = f.pos.y;
    if (!air) this.v = Math.max(0, this.v - SLIDE * dt * (0.6 + 0.4 * Math.min(1, this.v / 60))); else if (this.s > -2600) this.v = Math.max(78, this.v - 3.4 * dt);
    this.s += this.v * dt; this._here(TOUCH + this.s, this._a);
    // (one engine pulls and one does not: he comes down the slope crabwise, a wing low, and is caught every few seconds)
    const k = clamp(-this.s / 900, 0, 1), side = Math.sin(t * 0.43) * 26 * k, y = B.y + BELLY + slope(-this.s) + Math.sin(t * 0.9) * 5 * k;
    f.pos.set(this._a.x - B.az * side, y, this._a.z + B.ax * side); f.speed = this.v;
    const slew = air ? 0.05 * k + Math.sin(t * 0.43 + 1.2) * 0.03 * k : (this.turn = (this.turn ?? 0) + this.v * 0.00055 * dt * 6 * (this.v > 2 ? 1 : 0)), c = Math.cos(slew), n = Math.sin(slew);
    f.fwd.set(B.ax * c - B.az * n, air ? clamp((y - was) / Math.max(this.v * dt, 0.05), -0.12, 0.1) + 0.05 * (1 - k) : 0, B.az * c + B.ax * n).normalize(); f.vel.set(B.ax * this.v, air ? (y - was) / Math.max(dt, 1e-3) : 0, B.az * this.v); f.bank = air ? (0.09 + Math.sin(t * 0.7) * 0.06) * k : 0.05; C._pose(f);
    if ((this.lamp = (this.lamp ?? 0) - dt) <= 0) {
      this.lamp = air ? 0.09 : 0.05;
      if (air) {          // (the engine, burning: close to it flame streaming back and its light on the wing; from far off a spark that never gets smaller than a few points of the picture)
        this._a.copy(f.pos).addScaledVector(f.fwd, -3); this._a.x -= f.fwd.z * 6; this._a.z += f.fwd.x * 6; const r = Math.random();
        // (seen in the browser: the flash alone was a pinprick at 1,500 m. The fire is drawn as large as it has to be to be seen, a two hundredth of the way to him)
        if (f.dist > 2200) { const w = f.dist * 0.0055; C._spawn?.('fire', this._a, f.vel.x, f.vel.y + 2, f.vel.z, 0.26, w * (0.6 + r * 0.6), w * 1.5); if ((this.beat = !this.beat)) C._spawn?.('flash', this._a, f.vel.x, f.vel.y, f.vel.z, 0.22, 4 + r * 4, 9); }
        else { C._spawn?.('fire', this._a, f.vel.x * 0.72 - f.fwd.z * (r - 0.5) * 6, f.vel.y + 1, f.vel.z * 0.72 + f.fwd.x * (r - 0.5) * 6, 0.42, 1.3 + r, 4.4); if ((this.beat = !this.beat)) C._spawn?.('glare', this._a, f.vel.x, f.vel.y, f.vel.z, 0.2, 8 + r * 4, 13); }
      }
      else if (this.v > 3 && f.dist < 9000) {          // (sparks out from under him to both sides, larger the further off they are looked at from, and a white light under his belly that jumps)
        const far = 1.7 + Math.min(4, f.dist / 600), hard = Math.min(1, this.v / 45);
        for (const q of [-1, 1]) { this._a.set(f.pos.x - f.fwd.z * q * 2.4 - f.fwd.x * 6, B.y + 0.5, f.pos.z + f.fwd.x * q * 2.4 - f.fwd.z * 6); sparks(C, this._a, { x: f.vel.x * 0.4 - f.fwd.z * q * 9 * hard, y: 4 + 7 * hard, z: f.vel.z * 0.4 + f.fwd.x * q * 9 * hard }, 6, 13 + this.v * 0.16, far); }
        this._a.set(f.pos.x - f.fwd.x * 7, B.y + 1, f.pos.z - f.fwd.z * 7); if ((this.beat = !this.beat)) C._spawn?.('glare', this._a, f.vel.x * 0.8, 0, f.vel.z * 0.8, 0.13, (9 + Math.random() * 13) * (0.4 + 0.6 * hard), 15);
      }
    }
    if (!air) this._road(f);
    C._wear(f); this.hp = f.alive ? f.hp / (f.maxHp * LIMP.whole) : 0;
    if (!air && this.state === 'in') {
      this.state = 'down'; f.home = true; this._loose(); this.tell.toast('Drover One is on the runway', 'good'); this.tell.say('d5Down', 6, 1.2, 9);          // (home: nobody goes for him now)
    }
  }
  // What runs out of him burns where it falls: a road of small fires down the runway behind him, and a larger one under the dead engine where he comes to rest, with the
  // smoke of it lit from below (src/scars.js: they stand by themselves, and light what is round them). Nobody stays in it: he is down, and they are out of it.
  _road(f) {
    const C = this.C, B = this.B; if (f.dist > 9000 || !C.scars) return;
    if (this.v > 4 && this.fires < ROAD.length && this.s > ROAD[this.fires][0]) { const [, size, life] = ROAD[this.fires++], k = Math.sin(this.fires * 2.4) * 2.6; C.scars.add(this._a.set(f.pos.x - f.fwd.x * 13 - f.fwd.z * k, B.y, f.pos.z - f.fwd.z * 13 + f.fwd.x * k), B.y, size, 0.5, life); }
    else if (this.v <= 4 && !this.rest) { this.rest = true; C.scars.add(this._a.set(f.pos.x - f.fwd.x * 5 + f.fwd.z * 9, B.y, f.pos.z - f.fwd.z * 5 - f.fwd.x * 9), B.y, 10, 0.9, 80); this.tell.boom?.(this._a, 0.4); }
  }
  // whoever was after him is a fighter like any other again
  _loose() { for (const h of this.hunters.list) if (h.e.alive && h.e.prey) { h.e.prey = null; h.e.preyT = 0; } this.hunters.list.length = 0; }
  _two() {
    const n = LIMP.hunters[this.level], f = this.f, B = this.B; this.sentTwo = true; if (!f?.alive) return;
    const x = f.pos.x - B.ax * 3900 - B.az * 1300, z = f.pos.z - B.az * 3900 + B.ax * 1300; for (const e of sendAt(this.C, n, 'fighter', x, f.pos.y + 500, z, f.pos.x - x, f.pos.z - z, 2, 300)) this.hunters.add(e, f);
  }
  update(dt, run) {
    if (run.phase !== 0 || run.over) return; this.t += dt;
    if ((!this.state && this.t > LIMP.at) || (this.state === 'in' && !this.f)) { const fresh = !this.state; this._come(); if (fresh && this.f) { this.tell.toast('A light, from the sea: one of ours', 'info'); this.tell.say('d5Call', 6, 0.5, 10); this.tell.say('a5Drover', 6, 8, 14); } }
    if (this.state === 'in' && !this.sentTwo && this.t > LIMP.at + LIMP.behind) this._two();
    this.hunters.update(dt); for (const h of this.hunters.list) if (h.roused <= 0 && h.e.prey) h.e.cooldown -= dt * 0.8;          // (they want him, and he cannot turn: only somebody on their own tails takes their minds off it)
  }
  down(f) { if (f !== this.f || this.state !== 'in') return; this.state = 'lost'; this._loose(); this.tell.say('a5Lost', 6, 1.5, 9); }
  shot() { if (this.state === 'in' && this.told < 1 && this.tell.say('d8Fire', 4, 0.3, 4, 30)) this.told++; }
  has(f) { return !!f && f === this.f; }
  kill() {} driven() {} send() { return 0; } ships() { return 0; }
  owns() { return false; }
  rows() { const S = this.state; return S === 'down' ? [['Drover One', 'Down safely', LIMP.points]] : S === 'lost' ? [['Drover One', 'Shot down', 0]] : []; }
  mark(marks, pool) { const was = marks.length, f = this.f; if (this.state === 'in' && f?.alive) { const k = pool[0]; k.x = f.pos.x; k.y = f.pos.y; k.z = f.pos.z; k.name = 'Drover One'; marks[0] = k; marks.length = 1; } else marks.length = 0; return was !== marks.length; }
  keep() { return { t: this.t, state: this.state, s: this.s, hp: this.hp, two: this.sentTwo && !this.hunters.list.length }; }
  release() { const f = this.f; if (f && this._was) { f.pilot = null; f.home = false; f.k = this._was.k; f.name = this._was.name; } this.f = null; this.hunters.list.length = 0; }
}
