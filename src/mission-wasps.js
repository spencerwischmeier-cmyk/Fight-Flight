// The moment of "Wasp Season" (the third mission) that is nobody else's: the swarm has one mind, and it is their ace's. For the last twelve he comes in with
// five drones in a wedge behind him, wingtip to wingtip, and they break on Ember One all at once. While he flies, they fight. When he goes down, every drone
// in the sky forgets what it was doing and flies straight on for a quarter of a minute, rocking, with nobody at the other end: so the ace is worth
// going for first, and whoever does has a sky full of easy ones. No page in it: it runs in Node.
import * as THREE from 'three';
import { sendAt } from './mission-hunters.js';

const LOST = 15, BREAK = 2000, HOLD = 16;          // seconds they fly blind; how near him the wedge breaks (metres); and after how long it does so anyway
export class Wasps {
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.tell = tell; this.facts = { at: -1, done: 0, total: 0, complete: false }; this.sure = null; this.t = 0; this.wedge = []; this.formT = 0; this.ace = null; this.blind = 0; this.over = !!was?.over;
    this._to = new THREE.Vector3(); this.follow = (C, e, dt) => this._follow(e, dt); this.drift = (C, e, dt) => this._drift(e, dt); this.held = new Map();          // (each drone that is flown from here, and what it was)
  }
  _take(e, own) { if (!this.held.has(e)) this.held.set(e, e.k); const k = this.held.get(e); e.k = { ...k, own }; }
  _give(e, hold = 0.8) { const k = this.held.get(e); if (k && e.alive) { e.k = k; e.cooldown = Math.max(e.cooldown ?? 0, hold); } this.held.delete(e); }
  // the wedge: behind their ace and out to both sides
  send(g) {
    const C = this.C, a = this.ace = C.enemies.find(e => e.alive && e.kind === 'ace') ?? null;
    if (!a || this.sent) return C.spawn(g.n, { kind: g.kind, bearing: 0, distance: 6500, hold: 6 }).length;          // (he is down already, or the sky was full and these are the rest of them)
    this.sent = true;
    this.wedge = sendAt(C, g.n, g.kind, a.pos.x - a.fwd.x * 90, a.pos.y, a.pos.z - a.fwd.z * 90, a.fwd.x, a.fwd.z, 1, 40);
    this.wedge.forEach((e, i) => { const n = (i >> 1) + 1; e.wx = (i % 2 ? 1 : -1) * n * 34; e.wz = n * 40; e.hpWas = e.hp; e.pos.set(a.pos.x - a.fwd.x * e.wz - a.fwd.z * e.wx, a.pos.y + n * 5, a.pos.z - a.fwd.z * e.wz + a.fwd.x * e.wx); e.fwd.copy(a.fwd); e.speed = a.speed; this._take(e, this.follow); });
    this.formT = 0.01; return this.wedge.length;
  }
  _follow(e, dt) {
    const C = this.C, a = this.ace; e.dist = e.pos.distanceTo(C.player.pos); if (!a?.alive) return;
    const h = Math.hypot(a.fwd.x, a.fwd.z) || 1, x = a.fwd.x / h, z = a.fwd.z / h, tx = a.pos.x - x * e.wz - z * e.wx, tz = a.pos.z - z * e.wz + x * e.wx, back = (tx - e.pos.x) * x + (tz - e.pos.z) * z;
    this._to.set(tx + a.vel.x * 1.6, a.pos.y + e.wz * 0.12 + a.vel.y * 1.6, tz + a.vel.z * 1.6); C._fly(e, this._to, e.turn * 1.6, Math.min(520, Math.max(150, (a.speed || 250) + back * 0.9)), dt); C._wear(e);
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
      if (!a?.alive || near || this.formT > HOLD || a.hp < a.maxHp * 0.98 || this.wedge.some(e => !e.alive || e.hp < e.hpWas)) { this.formT = 0; this.wedge.forEach((e, i) => this._give(e, 0.6 + i * 0.7)); this.wedge = []; if (a?.alive) this.tell.toast('They break, all at once', 'bad'); }
    }
    if (this.blind > 0) {
      for (const e of C.enemies) if (e.alive && e.kind === 'drone' && !this.held.has(e)) { e.lostT = 0; this._take(e, this.drift); }
      if ((this.blind -= dt) <= 0) { for (const e of [...this.held.keys()]) this._give(e, 2); this.tell.toast('They have found each other again', 'info'); }
    }
    for (const e of this.held.keys()) if (!e.alive) this.held.delete(e);
  }
  kill(e) {
    if (this.over || !(e === this.ace || (this.ace == null && e?.kind === 'ace'))) return; this.over = true; this.blind = LOST;
    this.tell.toast('He was flying them: they are blind', 'good'); this.tell.say('a3Blind', 7, 0.8, 7);
  }
  driven() {} ships() { return 0; } down() {} has() { return false; }
  owns() { return false; }
  rows() { return []; }
  mark(marks) { const was = marks.length; marks.length = 0; return was > 0; }
  keep() { return { over: this.over }; }
  release() { for (const e of [...this.held.keys()]) this._give(e); this.wedge = []; this.ace = null; }
}
