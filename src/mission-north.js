// What the five new missions of the second act share (mission-silence, -icebreaker, -candle, -ice, -cornice): the bones of a class that runs one (what
// missions.js calls: src/mission-act2.js), a place in the player's own lap of the world, white things in the air. No page in it: it runs in Node.
import * as THREE from 'three';
import { wrap } from './mission-logic.js';
import { goHome, MERCY } from './mission-hunters.js';

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const levelOf = (C, table) => (table?.[C.level?.id] != null ? C.level.id : 'normal');
const _p = new THREE.Vector3();
export class NorthJob {
  constructor(combat, m, goal, tell) {
    this.C = combat; this.m = m; this.goal = goal; this.tell = tell; this.t = 0; this.pt = 0; this.phase = -1; this.sure = null;
    this.facts = { at: -1, done: 0, total: 0, complete: false, left: undefined, far: undefined, failed: undefined };
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3();
  }
  // a place so many metres from the goal, in the player's own lap of the world, and the ground (or the water) there
  place(u, v, up = 0, out = new THREE.Vector3()) { const P = this.C.player.pos; out.x = P.x + wrap(this.goal.x + u - P.x); out.z = P.z + wrap(this.goal.z + v - P.z); out.y = Math.max(0, this.C.ground?.(out.x, out.z) ?? 0) + up; return out; }
  // (what stands for minutes is kept near him as the world goes round)
  near(p) { const P = this.C.player.pos; p.x = P.x + wrap(p.x - P.x); p.z = P.z + wrap(p.z - P.z); return p; }
  flat(p) { const P = this.C.player.pos; return Math.hypot(p.x - P.x, p.z - P.z); }
  begin(run) { const f = this.facts; f.at = run.phase; if (this.phase === run.phase) return false; this.phase = run.phase; this.pt = 0; f.complete = false; f.done = f.total = 0; f.left = f.far = f.failed = undefined; return true; }
  // What this mission has of its own to draw (`look` in its data; src/mission-north-look.js): asked for again every so often until it is there, for its script, or the north's ice, may still be on the way.
  see(dt) { if (this.view || (this.askT = (this.askT ?? 0) - dt) > 0) return this.view ?? null; this.askT = 0.5; return this.view = this.tell.north?.(this.m) ?? null; }
  // The fight at the end of a part is not to be a hunt for the last of them: after so many seconds whoever is left turns for home (it is what Evensong asks of them the whole act through). True once they do
  letGo(after, words = 'The rest of them turn for home') {
    if (this.pt < after) return false; const C = this.C, P = C.player.pos; let n = 0;
    for (const e of C.enemies) if (e.alive && !e.ship && !e.site && e.mood !== 'home' && (e.fwd?.lengthSq?.() ?? 0) > 0 && C.target !== e) { goHome(e, e.pos.x - P.x || 1, e.pos.z - P.z); this.sent = (this.sent ?? 0) + 1; n++; }
    if (n && !this.let) { this.let = true; this.tell.toast(words, 'good'); } return true;
  }
  // What he has done is to be seen, and he is on his way up and away from it: the picture goes there for a few seconds (the stage's `glimpse`, src/boss.js: any button ends it, nothing hits him meanwhile). The eye stands (dx, dz) metres from
  // `by`, `up` over the ground there, and looks at `at`, which may be moved while it runs. His aircraft flies on level: over whatever is ahead of him, or it is lifted over it.
  show(s, at, by, dx, up, dz, fov = 54) {
    const C = this.C, P = C.player, B = this.tell.boss?.(); if (!B?.glimpse || P.dead) return false; const x = by.x + dx, z = by.z + dz, d = Math.hypot(P.fwd.x, P.fwd.z) || 1; let top = 0;
    for (let i = 0; i < 9; i++) { const k = i * (P.speed * (s + 2)) / 8 / d; top = Math.max(top, C.ground?.(P.pos.x + P.fwd.x * k, P.pos.z + P.fwd.z * k) ?? 0); }
    if (!B.glimpse({ s, eye: new THREE.Vector3(x, Math.max(0, C.ground?.(x, z) ?? 0) + up, z), at, fov })) return false;
    if (P.pos.y < top + 260) this.tell.setOff(P.pos.x, top + 320, P.pos.z, P.fwd.x / d, P.fwd.z / d); return true;
  }
  gonehome() { return this.sent ? [['Let go home', String(this.sent), this.sent * MERCY]] : []; }
  // snow, steam or spray: `n` puffs at a place, thrown (vx, vy, vz) and apart by `wild`
  puff(p, n, vx, vy, vz, wild, life, s0, s1, kind = 'foam') { const C = this.C; for (let i = 0; i < n; i++) { const r = () => (Math.random() - 0.5) * 2 * wild; _p.set(p.x + r() * 0.6, p.y + Math.abs(r()) * 0.25, p.z + r() * 0.6); C._spawn?.(kind, _p, vx + r(), vy + Math.abs(r()) * 0.4, vz + r(), life * (0.75 + 0.5 * Math.random()), s0, s1 * (0.7 + 0.6 * Math.random())); } }
  // marks: `list` of [x, y, z, name]; and the way home while the part has one
  lay(marks, pool, phase, list) {
    const to = this.m.phases[phase]?.to; let was = marks.length, same = true, n = 0;
    if (to?.name) { const S = to.ship && this.tell.ship()?.pos; list = [[S ? S.x : this.goal.x + to.x, 60, S ? S.z : this.goal.z + to.z, to.name]]; }
    for (const [x, y, z, name] of list) { const k = pool[n]; if (!k) break; if (k.name !== name) same = false; k.x = x; k.y = y; k.z = z; k.name = name; marks[n++] = k; }
    marks.length = n; return was !== n || !same;
  }
  kill() {} driven() {} down() {} owns() { return false; } rows() { return []; } keep() { return {}; } release() { this.view?.remove?.(); this.view = null; }
}
