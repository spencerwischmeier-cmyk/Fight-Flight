// What the ten missions of the third act share (src/mission-act3.js has the list; docs/MISSIONS.md, "Act three", the story): where the places of the desert are,
// and `Sand`, what every class of theirs begins from: a part's own clock, places in the player's lap of the world, marks, words said once, the friends.
// No page in it: it runs in Node.
import * as THREE from 'three';
import { wrap } from './mission-logic.js';
import { Hunters, sendAt, goHome, MERCY, shotLeaving } from './mission-hunters.js';
import { POINTS } from './mission-logic.js';
import { Life } from './sand-life.js';

// Metres from the middle of the country, x to the east and z to the south (docs/AREAS.md, "The desert, laid out")
export const DESERT = {
  'Dustwater Roads': [-17500, 16500], 'Kettle Point': [-13500, 13800], Ninewells: [-3000, 12500], 'The Red Stair': [-1500, -500], 'Fort Tamar': [-11500, -9500],
  'The Organ': [4000, -14500], 'The Long Dunes': [13500, -9500], 'The Saltglass': [11000, 7500], 'Cairn Ridge': [-2000, -9500],
};
// A mission's data has its places in metres from its goal: this takes them from the map as it is written.  at('Ninewells')(x, z, y)
export const at = name => { const [gx, gz] = DESERT[name]; return (x, z, y) => (y == null ? { x: x - gx, z: z - gz } : { x: x - gx, y, z: z - gz }); };
export const O = [0, 0], DEG = Math.PI / 180;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), rnd = (k = 1) => (Math.random() * 2 - 1) * k, turned = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---- short ways to write a table's plan (src/briefing-plan.js says what a cue is): `m.plan` gives the same as an entry of PLANS there
export const foe = (shape, n, name, a, b, h = 2600, more = {}) => ({ side: 'foe', units: { shape, n, name, at: a, to: b, h, lead: more.lead, with: more.with }, path: [a, b], h, ...more });
export const pal = (shape, n, name, a, b, h = 900, more = {}) => ({ side: 'friend', units: { shape, n, name, at: a, to: b, h }, path: [a, b], h, ...more });
export const me = (path, h = 1200, more = {}) => ({ side: 'me', units: { shape: 'me', n: 1, name: 'Ember One', at: path[0], to: path[1], h }, path, h, ...more });
export const pt = q => [q.x, q.z];
export const sites = (m, kinds) => m.phases.flatMap(p => (p.groups ?? []).flatMap(g => g.sites ?? [])).filter(s => kinds.includes(s.kind)).map(s => [s.kind, s.x, s.z]);

const _p = new THREE.Vector3(), _q = new THREE.Vector3();
export class Sand {
  // (what each argument is: src/mission-act2.js, JOBS)
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.m = m; this.goal = goal; this.tell = tell; this.was = was; this.level = ['easy', 'normal', 'hard'].includes(combat.level?.id) ? combat.level.id : 'normal';
    this.facts = { at: -1, done: 0, total: 0, complete: false, left: undefined, far: undefined, failed: undefined };
    this.t = 0; this.pt = 0; this.phase = -1; this.sure = null; this.heard = new Set(was?.heard ?? []); this.hunters = new Hunters(combat);
    this.leaving = new Set(); this.spared = was?.spared ?? 0; this.unkind = was?.unkind ?? 0; this.shame = was?.shame ?? 0; this.timers = [];
  }
  // what lives on the ground: men who run, fuel that burns along a line (src/sand-life.js); made when it is first wanted
  get life() { return this._life ??= new Life(this); }
  // A gun or a tank of the mission's goes up: whoever stood by it runs, and out of a tank it burns along the ground to whatever stands next to it
  _posts() {
    const S = this._seen ??= new Set(), P = this.C.player.pos;
    for (const e of this.C.enemies) { if (!e.site || e.friend || e.k?.id === 'lorry' || e.k?.id === 'tanker' || e.k?.id === 'guncar') continue; if (e.alive) S.add(e); else if (S.delete(e) && e.pos.distanceToSquared(P) < 3.6e7) { this.life.run(e.pos, e.kind === 'radar' ? 3 : 5); if (e.kind === 'fuel') this._spill(e); } }
  }
  _spill(e) { let to = null, bd = 260; for (const q of this.C.enemies) if (q !== e && q.site && q.alive) { const d = this.far(q.pos, e.pos); if (d < bd) { bd = d; to = q; } } const a = Math.random() * 6.283, x = to ? to.pos.x : e.pos.x + Math.cos(a) * 95, z = to ? to.pos.z : e.pos.z + Math.sin(a) * 95, n = 6, pts = []; for (let i = 0; i <= n; i++) { const u = i / n, w = Math.sin(u * 9 + a) * 7 * Math.sin(u * Math.PI); pts.push([e.pos.x + (x - e.pos.x) * u - (z - e.pos.z) / bd * w, e.pos.z + (z - e.pos.z) * u + (x - e.pos.x) / bd * w]); } this.life.line(pts, 15); }
  pick(o) { return o[this.level] ?? o.normal; }          // (a number for each level)
  // metres from the goal, in the player's own lap of the world
  here(x, z, y = 0, out = new THREE.Vector3()) { const P = this.C.player.pos; return out.set(P.x + wrap(this.goal.x + x - P.x), y, P.z + wrap(this.goal.z + z - P.z)); }
  land(x, z) { return Math.max(0, this.C.ground?.(x, z) ?? 0); }
  far(p, q = this.C.player.pos) { return Math.hypot(p.x - q.x, p.z - q.z); }
  once(key, pri = 6, wait = 0, ttl = 8) { if (!key || this.heard.has(key)) return false; this.heard.add(key); this.tell.say(key, pri, wait, ttl); return true; }
  after3(s, fn) { this.timers.push({ t: s, fn }); }          // (a thing to be done so many seconds from now; forgotten when the part ends)
  // Send `n` of a kind in from a place (metres from the goal, h over the land there) toward another, or toward whoever they are after
  come(n, kind, x, z, h, to, { hold = 8, gap = 60, prey = null, tough = 0 } = {}) {
    const p = this.here(x, z, 0, _p); p.y = this.land(p.x, p.z) + h; const q = to?.isVector3 ? to : this.here(to?.x ?? 0, to?.z ?? 0, 0, _q);
    const list = sendAt(this.C, n, kind, p.x, p.y, p.z, q.x - p.x, q.z - p.z, hold, gap);
    for (const e of list) { if (tough) e.hp = e.maxHp = Math.round(e.maxHp * tough); if (prey) this.hunters.add(e, prey); }
    return list;
  }
  // A round of somebody's at somebody else, to be seen and not to hit: from `from` at M, so far behind it (seconds) and so wide (m)
  shoot(from, M, late = 0, wide = 14) {
    const C = this.C; if (!C.tracers?.fire) return; const l = Math.max(150, M.pos.distanceTo(from)); _p.copy(M.pos).addScaledVector(M.vel, l / 880 - late).sub(from); _p.x += rnd(wide); _p.y += rnd(wide * 0.6); _p.z += rnd(wide); _p.normalize().multiplyScalar(880); _q.copy(from);
    const r = C.tracers.fire(_q, _p, Math.min(3, l / 880 + 0.25)); if (r) { r.by = this.nobody ??= { friend: true, name: '', kills: 0, alive: true }; r.foe = false; r.dmg = 0; r.dim = Math.random() < 0.6; }
  }
  // The middle of the lowest ground across a line of points (metres from the goal): a canyon is followed as it lies, not as the map says. Gives points every `step` metres
  valley(pts, step = 160, wide = 460) {
    const out = []; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, l = Math.hypot(dx, dz), n = Math.round(l / step); for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push([ax + dx * k / n, az + dz * k / n]); }
    if (!this.C.ground) return out; const H = (x, z) => this.C.ground(this.goal.x + x, this.goal.z + z);
    const mid = out.map(([x, z], i) => { const a = out[Math.max(0, i - 2)], b = out[Math.min(out.length - 1, i + 2)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, hs = []; let best = 0; for (let o = -wide; o <= wide; o += 46) hs.push([o, H(x + nx * o, z + nz * o)]); for (let j = 0; j < hs.length; j++) if (hs[j][1] < hs[best][1]) best = j; let lo = best, hi = best; const top = hs[best][1] + 70; while (lo > 0 && hs[lo - 1][1] < top) lo--; while (hi < hs.length - 1 && hs[hi + 1][1] < top) hi++; const o = (hs[lo][0] + hs[hi][0]) / 2; return [x + nx * o, z + nz * o]; });
    for (let r = 0; r < 3; r++) for (let i = 1; i < mid.length - 1; i++) { mid[i][0] = (mid[i - 1][0] + 2 * mid[i][0] + mid[i + 1][0]) / 4; mid[i][1] = (mid[i - 1][1] + 2 * mid[i][1] + mid[i + 1][1]) / 4; }
    return mid;
  }
  home(e, x, z) { this.leaving.add(e); goHome(e, x, z); }
  jets(out = []) { out.length = 0; for (const e of this.C.enemies) if (e.alive && !e.ship && !e.site && !this.leaving.has(e)) out.push(e); return out; }
  up(list) { let n = 0; for (const e of list) if (e.alive) n++; return n; }

  // The wells that were lost at Ninewells burn on: columns on the horizon of every mission after it
  _smoke() { this.smoked = true; if (this.m.id === 'ninewells' || this.m.id === 'landfall') return; const [x, z] = DESERT.Ninewells; for (const i of String(this.tell.noted?.('sands-wells') || '').split(',').filter(Boolean).slice(0, 3)) { const a = +i * 40 * DEG, p = this.here(x - DESERT[this.m.goal.island][0] + 900 * Math.sin(a), z - DESERT[this.m.goal.island][1] - 900 * Math.cos(a)); p.y = this.land(p.x, p.z) + 2; this.C.scars?.columns?.add?.(p, 0.85, 1500, this.C.now - 200); } }
  update(dt, run) {
    this.t += dt; this._shine ??= (S, cam, now) => this.glow(S, cam, now); if (this.C.scars && this.C.scars.also !== this._shine) this.C.scars.also = this._shine; if (!this.smoked && this.t > 1) this._smoke(); const f = this.facts; f.at = run.phase;
    if (run.phase !== this.phase) { this.phase = run.phase; this.pt = 0; this.timers.length = 0; f.complete = false; f.left = f.far = undefined; f.done = f.total = 0; if (run.phase >= 0) this.begin(run.phase, run); }
    if (run.phase < 0 || run.over) return;
    if (!this.C.player.dead) this.pt += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) if ((this.timers[i].t -= dt) <= 0) this.timers.splice(i, 1)[0].fn();
    this.step(dt, run.phase, run); this.hunters.update(dt); if ((this._postT = (this._postT ?? 0) - dt) <= 0) { this._postT = 0.2; this._posts(); } this._life?.update(dt);
  }
  begin() {} step() {}
  // what of it burns or shines, a frame at a time, with the fight's own fires and lamps (S: the sprites; cam: the eye; src/scars.js, `also`)
  glow() {}
  // points(put, phase): what is worth pointing at now: put(x, y, z, name) with places in the world
  mark(marks, pool, phase) {
    let n = 0, news = false; const was = marks.length;
    const to = this.m.phases[Math.max(0, phase)]?.to, put = (x, y, z, name) => { if (n >= pool.length) return; const k = pool[n]; if (k.name !== name) news = true; k.x = x; k.y = y; k.z = z; k.name = name; marks[n++] = k; };
    if (to) { const S = to.ship ? this.tell.ship()?.pos : null; put(S ? S.x : this.goal.x + to.x, to.y ?? 60, S ? S.z : this.goal.z + to.z, to.name); } else this.points(put, this.phase);          // (its own idea of the part: as one gives way to the next it has not begun the new one yet)
    marks.length = n; return news || was !== n;
  }
  points() {}
  mine() { return false; } send() { return 0; } ships() { return 0; } has() { return false; } owns() { return false; } down() {} through() {}
  driven(e) { if (this.leaving.delete(e)) this.spared++; }
  kill(e, how) { if (this.leaving.delete(e) && how !== 'friend') { this.unkind++; this.shame += POINTS[e.kind] ?? 0; } }
  mercy() { return [...(this.spared || this.unkind ? [['Let go home', String(this.spared), this.spared * MERCY]] : []), ...shotLeaving(this)]; }
  rows() { return this.mercy(); }
  keep() { return { heard: [...this.heard], spared: this.spared, unkind: this.unkind, shame: this.shame }; }
  release() { this._life?.release(); if (this._shine && this.C.scars?.also === this._shine) this.C.scars.also = null; }
}
