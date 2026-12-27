// The moment of "Wasp Season" (the third mission) that is nobody else's: the swarm has one mind, and it is their ace's. For the last twelve he comes in with
// five drones in a wedge behind him, wingtip to wingtip, and they break on Ember One all at once. While he flies, they fight. When he goes down, every drone
// in the sky forgets what it was doing and flies straight on for a quarter of a minute, rocking, with nobody at the other end: so the ace is worth
// going for first, and whoever does has a sky full of easy ones. No page in it: it runs in Node.
import * as THREE from 'three';
import { sendAt } from './mission-hunters.js';
import { pointAlong } from './foe-kinds.js';

const LOST = 15, BREAK = 2000, HOLD = 16;          // seconds they fly blind; how near him the wedge breaks (metres); and after how long it does so anyway
// (until round 23 each drone steered itself for its place, and was two hundred metres off it: six dots, and in white cloud. Now the place is what they fly, and the whole
// of it comes in over the clouds, against the blue, each on a white thread: the height with the clearest way from his eyes to it, and on beyond it)
const PLACE = [[-34, 34], [34, 34], [-68, 68], [68, 68], [0, 74]], HIGH = [450, 700, 1000, 1350, 1700], STEEP = 0.27;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export class Wasps {
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.tell = tell; this.facts = { at: -1, done: 0, total: 0, complete: false }; this.sure = null; this.t = 0; this.wedge = []; this.formT = 0; this.ace = null; this.blind = 0; this.over = !!was?.over;
    this._to = new THREE.Vector3(); this.to2 = new THREE.Vector3(); this.follow = (C, e, dt) => this._follow(e, dt); this.lead = (C, e, dt) => this._lead(e, dt); this.drift = (C, e, dt) => this._drift(e, dt); this.held = new Map();          // (each drone that is flown from here, and what it was)
  }
  _take(e, own) { if (!this.held.has(e)) this.held.set(e, e.k); const k = this.held.get(e); e.k = { ...k, own }; }
  _give(e, hold = 0.8) { const k = this.held.get(e); if (k && e.alive) { e.k = k; e.cooldown = Math.max(e.cooldown ?? 0, hold); } this.held.delete(e); }
  // the wedge: behind their ace and out to both sides
  send(g) {
    const C = this.C, a = this.ace = C.enemies.find(e => e.alive && e.kind === 'ace') ?? null;
    if (!a || this.sent) return C.spawn(g.n, { kind: g.kind, bearing: 0, distance: 6500, hold: 6 }).length;          // (he is down already, or the sky was full and these are the rest of them)
    this.sent = true;
    this.wedge = sendAt(C, g.n, g.kind, a.pos.x - a.fwd.x * 90, a.pos.y, a.pos.z - a.fwd.z * 90, a.fwd.x, a.fwd.z, 1, 40);
    this.high = this._clear(a); if (a.pos.y < C.player.pos.y + this.high) a.pos.y = C.player.pos.y + this.high; this._take(a, this.lead); this.clearT = 1;
    this.wedge.forEach((e, i) => { [e.wx, e.wz] = PLACE[i % PLACE.length]; e.hpWas = e.hp; this._place(e, e.pos); e.fwd.copy(a.fwd); e.speed = a.speed; e.vel.copy(a.vel); this._take(e, this.follow); });
    for (const e of [a, ...this.wedge]) e.thread = C.ribbons?.open(3.4, 0.7, 5.5, 0.5, 1.1, 0.3) ?? -1;
    this.formT = 0.01; return this.wedge.length;
  }
  // how far over him: the lowest from which nothing white is in the way, nor behind them for three kilometres more
  _clear(a) {
    const C = this.C, P = C.player.pos, W = C.world; if (P.y < 1300) return clamp(1250 - P.y, 250, 500); if (!W?.cloudBetween) return HIGH[1]; let best = HIGH[1], least = 1e9; const d = Math.max(1500, Math.hypot(a.pos.x - P.x, a.pos.z - P.z)), k = 1 + 3000 / d;
    for (const h of HIGH) { this.to2.set(P.x + (a.pos.x - P.x) * k, P.y + h * k, P.z + (a.pos.z - P.z) * k); const tau = W.cloudBetween(P, this.to2) + h * 0.0002; if (tau < least) { least = tau; best = h; } }
    return best;
  }
  // their ace, with the five behind him: level, over the clouds, straight at Ember One, and down on him as he comes near
  _lead(e, dt) {
    const C = this.C, P = C.player, d = e.dist = e.pos.distanceTo(P.pos); if ((this.clearT -= dt) <= 0) { this.clearT = 1.5; if (d > 3500) this.high = this._clear(e); }
    e.cooldown = Math.max(e.cooldown ?? 0, 1.2); this._to.copy(P.pos).addScaledVector(P.vel, Math.min(3, d / 1200)); this._to.y = P.pos.y + Math.min(this.high, d * STEEP); C._fly(e, this._to, e.turn * 0.55, 300, dt); C._wear(e); this._thread(e);
  }
  _place(e, out) { const a = this.ace, h = Math.hypot(a.fwd.x, a.fwd.z) || 1, x = a.fwd.x / h, z = a.fwd.z / h; return out.set(a.pos.x - a.fwd.x * e.wz - z * e.wx, a.pos.y - a.fwd.y * e.wz - e.wz * 0.06, a.pos.z - a.fwd.z * e.wz + x * e.wx); }
  _thread(e) { if (e.thread >= 0) this.C.ribbons.feed(e.thread, this.to2.copy(e.pos).addScaledVector(e.fwd, -6), this.C.now, 0.07); }
  _loose(e) { if (e.thread >= 0) this.C.ribbons.close(e.thread); e.thread = -1; }
  _follow(e, dt) {
    const C = this.C, a = this.ace; e.dist = e.pos.distanceTo(C.player.pos); if (!a?.alive) return; e.cooldown = Math.max(e.cooldown ?? 0, 0.6);
    const s = C.now * 1.3 + e.wx; this._place(e, this._to).sub(e.pos); this._to.y += Math.sin(s) * 0.9; const l = this._to.length();          // (never quite still, and a breath behind him)
    e.vel.copy(a.vel).addScaledVector(this._to, Math.min(2.4, 130 / Math.max(l, 1))); e.pos.addScaledVector(e.vel, dt); e.speed = e.vel.length(); e.fwd.lerp(a.fwd, 1 - Math.exp(-dt * 6)).normalize();
    e.bank += ((a.bank ?? 0) - e.bank) * Math.min(1, dt * 4); pointAlong(e.fwd, e.bank, e.right, e.quat); C._wear(e); this._thread(e);
  }
  // nobody at the other end: straight on, one wing and then the other
  _drift(e, dt) {
    const C = this.C; e.dist = e.pos.distanceTo(C.player.pos); e.lostT = (e.lostT ?? 0) + dt; const s = Math.sin(e.lostT * 2.3 + (e.orbit ?? 0)) * 260;
    this._to.set(e.pos.x + e.fwd.x * 1500 - e.fwd.z * s, Math.max(700, e.pos.y - 60), e.pos.z + e.fwd.z * 1500 + e.fwd.x * s); C._fly(e, this._to, e.turn * 0.5, 165, dt); C._wear(e);
  }
  update(dt, run) {
    const C = this.C; this.t += dt; if (run.over) return;
    if (this.formT) {          // the wedge, until it is near enough, or somebody has shot at it
      this.formT += dt; const a = this.ace, near = a?.alive && a.pos.distanceToSquared(C.player.pos) < BREAK * BREAK;
      if (!a?.alive || near || this.formT > HOLD || a.hp < a.maxHp * 0.98 || this.wedge.some(e => !e.alive || e.hp < e.hpWas)) { this._break(); if (a?.alive) this.tell.toast('They break, all at once', 'bad'); }
    }
    if (this.blind > 0) {
      for (const e of C.enemies) if (e.alive && e.kind === 'drone' && !this.held.has(e)) { e.lostT = 0; this._take(e, this.drift); }
      if ((this.blind -= dt) <= 0) { for (const e of [...this.held.keys()]) this._give(e, 2); this.tell.toast('They have found each other again', 'info'); }
    }
    for (const e of this.held.keys()) if (!e.alive) this.held.delete(e);
  }
  _break() { this.formT = 0; if (this.ace) { this._loose(this.ace); this._give(this.ace, 0.8); } this.wedge.forEach((e, i) => { this._loose(e); this._give(e, 0.6 + i * 0.7); }); this.wedge = []; }
  kill(e) {
    if (this.over || !(e === this.ace || (this.ace == null && e?.kind === 'ace'))) return; this.over = true; this.blind = LOST;
    this.tell.toast('He was flying them: they are blind', 'good'); this.tell.say('a3Blind', 7, 0.8, 7);
  }
  driven() {} ships() { return 0; } down() {} has() { return false; }
  owns() { return false; }
  rows() { return []; }
  mark(marks) { const was = marks.length; marks.length = 0; return was > 0; }
  keep() { return { over: this.over }; }
  release() { this._break(); for (const e of [...this.held.keys()]) this._give(e); this.wedge = []; this.ace = null; }
}
