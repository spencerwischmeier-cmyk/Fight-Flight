// The Fences (act 8, SKIES, round 45): three belts of flak round the capital, and their one law: **a Fence shoots at the height he had three seconds ago** (Easy four, Hard two and a half) and a little ahead of him. Whoever flies
// level has the bursts walk in on him; whoever climbs and dives sees them burst where he was. Under 90 m over the ground the barrels can't come down to him, over 4,500 m the shells don't reach. Each stretch of three kilometers has two
// rangefinder towers: without both it's blind for good and its barrels droop. The numbers and the law; no page in it, runs in Node. What is seen of the bursts: fence-look.js; the towers and guns: areas/charter-fences.js; on the
// display: fence-show.js.   docs/CHARTER-MISSIONS.md, "The Fences"
//
// Every class that is a `Charterlands` has one: `this.fence`. A mission's data:   fence: { stretches: 'first' | 'second' | 'third' | 'all' | [13, 14, 'third'], level: 1 (how thick the sky is; 0.5 to 2), side: 'theirs' | 'ours', hold: true (they aim and don't shoot) }
// By itself it does everything (bursts, hits, the rangefinders as targets, the words). What a class may use:
//   add(stretches), drop(stretches)   which stretches are awake (ids of FENCES in src/areas/charter-plan.js, or a belt's name)
//   quiet(stretches)                  they're done for good: no shot any more, barrels down (a surrender, the order from above)
//   finders(stretches)                [{ id, x, z (metres from the middle), pos, e (the target, while it is stood up), dead }];  blind(id): has it lost both?   left(stretches): how many rangefinders are still up
//   side = 'ours'                     it shoots at the enemy instead: at whoever is at the height HE had three seconds ago (they follow him, so: lead them up and down through it)
//   hold = true                       barrels turn after him, nobody shoots
//   their, aim, seen, near, hits      the height they have of him; 0 to 1 how well they have him; is anybody shooting at him; the nearest stretch awake; how often he was hit
//   burst(x, y, z, size, secs)        one more burst wherever the class wants it (world metres; harmless)
//   heights = [y, ...]                heights worth showing on his strip (world metres); look = { x, y, z }: the barrels turn there; strength(e): what one burst of ours takes of a man's armor (0.24); wary: ours scratch him too if he stays in them
//   and the class's own ears:  fenceBlind(id), fenceHit(n), finderDown(f), fenceKill(e), fenceOwn(): called if they are there
import { FENCES } from './areas/charter-plan.js';
const MID = 32768, W = 65536, wrap = d => d - W * Math.round(d / W), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), rnd = k => (Math.random() * 2 - 1) * k;
const NAMES = { first: 0, second: 1, third: 2 };
export const LAW = {
  lag: { easy: 4, normal: 3, hard: 2.5 }, low: 90, high: 4500, reach: 3000,          // seconds old; metres over the ground under which they can't; metres; how far from its middle a stretch still has him
  walk: { easy: 7, normal: 5, hard: 3.6 }, loose: 1.1, band: 52,          // seconds of level flight until they have him; seconds until they've lost him again; metres his height may differ from theirs
  near: 62, bite: { easy: 4.2, normal: 4.4, hard: 3.9 }, every: 0.72,          // metres a burst scratches from; the most of it (times the level's own); seconds between two that are meant for him, once they have him
};
export const pickOf = w => { const out = new Set(); for (const q of Array.isArray(w) ? w : [w]) if (q === 'all') FENCES.forEach(f => out.add(f.id)); else if (q in NAMES) FENCES.forEach(f => f.belt === NAMES[q] && out.add(f.id)); else if (q != null && FENCES[q]) out.add(+q); return [...out]; };
const FINDER = { id: 'radar', name: 'Rangefinder', many: 'rangefinders', tag: 'RANGEFINDER', armour: 90, radius: 20, aim: 0, size: 1.4, score: 250, blast: 1.6, gunRange: 0, flakRange: 0, mslRange: 0 };
export const POOL = 250;

export class Fence {
  constructor(job, data) {
    this.J = job; this.C = job.C; this.on = false; this.side = data?.side ?? 'theirs'; this.hold = !!data?.hold; this.level = data?.level ?? 1; this.awake = new Map(); this.dark = new Set(); this.kept = new Map();
    this.pool = null; this.k = 0; this.t = 0; this.tall = []; this.their = null; this.aim = -0.6; this.seen = false; this.near = null; this.hits = 0; this.fired = 0; this.felled = 0; this.told = {}; this.nobody = { friend: true, name: 'the Fence', kills: 0, alive: true };
    if (data) this.add(data.stretches ?? 'all');
  }
  // ---- which are awake
  _begin() { if (this.on) return; this.on = true; this.C.fence = this; this.pool = Array.from({ length: POOL }, () => ({ x: 0, y: 0, z: 0, at: 1e9, size: 1, seed: 0, last: 16, for: 0, hot: false })); }
  add(w) { this._begin(); for (const id of pickOf(w)) if (!this.dark.has(id) && !this.awake.has(id)) { const f = FENCES[id]; this.awake.set(id, { id, f, t: Math.random(), far: 1e9, up: 0 }); } return this; }
  drop(w) { for (const id of pickOf(w)) this.awake.delete(id); return this; }
  quiet(w) { for (const id of pickOf(w)) { this.dark.add(id); this.awake.delete(id); } return this; }
  finders(w) { return pickOf(w).flatMap(id => this._find(id)); }
  left(w) { let n = 0; for (const q of this.finders(w)) if (!q.dead) n++; return n; }
  blind(id) { return this.dark.has(id) || this._find(id).every(q => q.dead); }
  _find(id) { let L = this.kept.get(id); if (!L) { const G = this.C.ground; L = FENCES[id].finders.map(([x, z], i) => ({ id, i, x, z, dead: false, e: null, pos: { x: x + MID, y: Math.max(0, G?.(x + MID, z + MID) ?? 0) + 46, z: z + MID } })); this.kept.set(id, L); } return L; }
  // ---- the bursts
  burst(x, y, z, size = 1, last = 9 + 10 * Math.random(), after = 0, hot = false) { if (!this.pool) this._begin(); const b = this.pool[this.k = (this.k + 1) % POOL]; b.x = x; b.y = y; b.z = z; b.at = this.t + after; b.size = size; b.seed = Math.random(); b.last = last; b.for = 0; b.hot = hot; b.told = false; return b; }
  // his height so many seconds ago
  ago(s) { const L = this.tall, n = L.length; if (!n) return this.C.player.pos.y; const i = Math.max(0, n - 1 - s * 10), a = Math.floor(i), b = Math.min(n - 1, a + 1); return L[a] + (L[b] - L[a]) * (i - a); }
  over(p) { return p.y - Math.max(0, this.C.ground?.(p.x, p.z) ?? 0); }
  update(dt, live = true) {
    if (!this.on) return; this.t += dt; const C = this.C, P = C.player, L = LAW, lv = this.J.level ?? 'normal', lag = L.lag[lv];
    if ((this.tT = (this.tT ?? 0) - dt) <= 0) { this.tT += 0.1; this.tall.push(P.pos.y); if (this.tall.length > 50) this.tall.shift(); }
    this.their = this.ago(lag); let best = null, bd = 1e9; const x = wrap(P.pos.x - MID), z = wrap(P.pos.z - MID), up = this.over(P.pos);
    for (const s of this.awake.values()) { s.far = Math.hypot(s.f.x - x, s.f.z - z); if (s.far < bd) { bd = s.far; best = s; } }
    this.near = best; this.dist = bd; this._stand(x, z);
    const can = live && !P.dead && up > L.low && P.pos.y < L.high, ours = this.side === 'ours'; let guns = 0; for (const s of this.awake.values()) if (s.far < L.reach + 400 && !this.blind(s.id)) guns++;
    this.guns = guns; this.low = up <= L.low; const was = this.seen; this.seen = guns > 0 && can && !ours && !this.hold && !(P.invuln > 60);
    if (this.seen) {
      if (!was) { this.aim = Math.min(this.aim, -0.55); this.J.fenceOpens?.(best); if (!this.told.on) { this.told.on = 1; this.J.tell?.boom?.(null, 0.8, 'flakBattery'); } }
      const level = Math.abs(P.pos.y - this.their) < L.band; this.aim = clamp(this.aim + (level ? dt / L.walk[lv] : -dt / L.loose), -0.6, 1); this._shoot(dt, P, lag, up);
    } else { this.aim = Math.max(-0.6, this.aim - dt / L.loose); if (ours && live) this._ours(dt, lag); else if (guns && live && !this.hold && this.low && (this.overT = (this.overT ?? 0) - dt) <= 0) { this.overT = 0.35 + Math.random() * 0.4; const g = P.pos.y - up; this._round(P.pos.x + P.vel.x * 1.2 + rnd(420), g + 190 + Math.random() * 160, P.pos.z + P.vel.z * 1.2 + rnd(420)); } }
    // whoever goes off
    for (const b of this.pool) if (!b.told && b.at <= this.t) { b.told = true; if (this.t - b.at < 0.3) this._off(b); }
    if (this.low !== this.wasLow) { this.wasLow = this.low; if (this.low && guns && this.told.level && !this.told.low) { this.told.low = 1; this.J.tell?.toast?.('They can\'t shoot this low', 'info'); } }
    if (this.aim > 0.35 && this.seen && this.t - (this.told.level ?? -99) > 25 && (this.told.levels ?? 0) < 4) { this.told.level = this.t; this.told.levels = (this.told.levels ?? 0) + 1; this.J.tell?.toast?.(this.told.levels === 1 ? 'Climb or dive: they have your height' : 'Change your height', 'bad'); }
  }
  _round(x, y, z, size = 0.85 + 0.5 * Math.random(), after = 0, hot = false) { this.fired++; return this.burst(x, y, z, size, 7 + 12 * Math.random(), after, hot); }
  // At him: a few that are meant for him, and many that only fill the sky at the height they have of him
  _shoot(dt, P, lag, up) {
    const g = P.pos.y - up, k = Math.max(0, this.aim), v = P.vel;
    if ((this.meantT = (this.meantT ?? 0.8) - dt) <= 0) {
      this.meantT = LAW.every * (0.8 + 0.4 * Math.random()) * (1.5 - 0.5 * k) / Math.sqrt(this.level); const tof = 0.55, wide = 330 * (1 - k) ** 1.5 + 34, y = Math.max(g + LAW.low + 40, this.ago(lag - tof) + rnd(12 + 50 * (1 - k)));
      const b = this._round(P.pos.x + v.x * tof + rnd(wide), y, P.pos.z + v.z * tof + rnd(wide), 1.15 + 0.3 * Math.random(), tof, true); b.for = 1;
    }
    if ((this.fillT = (this.fillT ?? 0) - dt) <= 0) {
      this.fillT = (0.045 + 0.05 * Math.random()) / this.level; const front = Math.random() < 0.8, far = front ? 420 + 3300 * Math.random() ** 1.3 : 260 + 900 * Math.random(), a = Math.atan2(v.x, v.z) + (front ? rnd(0.85) : rnd(3.1)), tof = 0.5 + 0.5 * Math.random();          // (most of them out ahead, where he sees them: beside him they're gone in a wink)
      this._round(P.pos.x + v.x * tof + Math.sin(a) * far, Math.max(g + 170, this.ago(lag - tof) + rnd(50 + far * 0.09)), P.pos.z + v.z * tof + Math.cos(a) * far, 0.9 + 0.5 * Math.random() + far / 4200, tof);
    }
  }
  // For him (the joke turned round): at the height he had three seconds ago, about whoever of theirs is there
  _ours(dt, lag) {
    const C = this.C, reach = LAW.reach + 600; let any = null; if (!this.guns) return;
    if ((this.ourT = (this.ourT ?? 0) - dt) > 0) return; this.ourT = 0.065 / this.level; const y = this.ago(lag); let n = 0;
    for (const e of C.enemies) if (e.alive && !e.site && !e.ship && !e.friend && !this.spare?.(e)) { const x = wrap(e.pos.x - MID), z = wrap(e.pos.z - MID); let in1 = false; for (const s of this.awake.values()) if (Math.hypot(s.f.x - x, s.f.z - z) < reach) { in1 = true; break; } if (!in1) continue; if (Math.abs(e.pos.y - y) < 150 && Math.random() * ++n < 1) any = e; }
    // (who sits in his own flak gets some of it: `wary`, and only a little)
    { const P = C.player, same = Math.abs(P.pos.y - y) < 45 && this.over(P.pos) > LAW.low && any && !P.dead; this.ownT = same ? (this.ownT ?? 0) + 0.11 / this.level : Math.max(0, (this.ownT ?? 0) - 0.3); if (this.wary && this.ownT > 2.6) { this.ownT = 1.0; const v = P.vel; this._round(P.pos.x + v.x * 0.3 + rnd(40), y + rnd(20), P.pos.z + v.z * 0.3 + rnd(40), 1.1, 0.3, true); C._hurt?.(3 * C.level.hit, 'flak'); this.J.fenceOwn?.(); } }
    if (any && Math.random() < 0.6) { const tof = 0.4, b = this._round(any.pos.x + any.vel.x * tof + rnd(70), y + rnd(30), any.pos.z + any.vel.z * tof + rnd(70), 1.2, tof, true); b.for = 2; b.e = any; }
    else { const P = C.player, a = Math.atan2(P.vel.x, P.vel.z) + rnd(1.1), far = 420 + 2300 * Math.random(), e = any && Math.random() < 0.5 ? any : null; this._round((e ? e.pos : P.pos).x + (e ? rnd(420) : Math.sin(a) * far), Math.max(this.ago(lag) + rnd(45), P.pos.y - this.over(P.pos) + 150), (e ? e.pos : P.pos).z + (e ? rnd(420) : Math.cos(a) * far), 1.05 + 0.5 * Math.random(), 0.5); }
  }
  // It goes off: a thump that comes later, a scratch if it was near
  _off(b) {
    const C = this.C, P = C.player, d = Math.hypot(wrap(b.x - P.pos.x), b.y - P.pos.y, wrap(b.z - P.pos.z)), S = this.J.tell, lv = this.J.level ?? 'normal'; this.last = b; b.d = d;
    if (this.ear) this.ear(b, d);
    if (b.for === 2) { for (const e of C.enemies) if (e.alive && !e.site && !e.ship && Math.hypot(wrap(b.x - e.pos.x), b.y - e.pos.y, wrap(b.z - e.pos.z)) < 95) { const hp = e.hp; C._hitEnemy?.(e, e.maxHp * (this.strength?.(e) ?? 0.24), 'flak', this.nobody); if (hp > 0 && !e.alive) this.J.fenceKill?.(e); } return; }
    if (d < 170 && this.seen) this.rattle = Math.max(this.rattle ?? 0, 1 - d / 170);
    if (b.for !== 1 || this.side === 'ours' || P.dead || d >= LAW.near) return; void S;
    this.hits++; this.hurtT = this.t; C._hurt(LAW.bite[lv] * (1 - 0.35 * d / LAW.near) * C.level.hit * (C.up?.hit ?? 1), 'flak'); this.J.fenceHit?.(this.hits);
  }
  // The rangefinders of the nearest stretches awake are targets of the fight (it has room for twelve on the ground: eight are these)
  _stand(x, z) {
    if ((this.standT = (this.standT ?? 0) - 1) > 0) return; this.standT = 12; const C = this.C; if (!C.spawnSites || this.side === 'ours' || this.noFinders) { for (const L of this.kept.values()) for (const q of L) if (q.e && !q.dead) { C.remove?.(q.e); q.e = null; } return; }
    const want = []; for (const s of this.awake.values()) if (s.far < 9000 && !this.blind(s.id)) want.push(s); want.sort((a, b) => a.far - b.far); const keep = new Set(want.slice(0, 4).map(s => s.id)); let up = 0;
    for (const [id, L] of this.kept) for (const q of L) { if (!q.e || q.dead) continue; if (!q.e.alive) { q.dead = true; this.felled++; q.e.wreck = false; q.e.sink = 0; this._felled(q); continue; } if (!keep.has(id) && Math.hypot(q.x - x, q.z - z) > 10500) { C.remove(q.e); q.e = null; continue; } up++; }
    for (const id of keep) for (const q of this._find(id)) if (!q.dead && !q.e && up < 8) {
      const g = Math.max(0, C.ground?.(q.x + MID, q.z + MID) ?? 0), near = d => d + W * Math.round((C.player.pos.x - d) / W), nz = d => d + W * Math.round((C.player.pos.z - d) / W), e = C.spawnSites([{ kind: 'radar', x: near(q.x + MID), z: nz(q.z + MID), heading: 0, calm: true }])[0]; if (!e) break; up++;
      const base = e.k; e.k = { ...base, ...FINDER, aim: 46 }; e.kind = 'finder'; e.size = FINDER.size; e.score = FINDER.score; e.hp = e.maxHp = Math.round(FINDER.armour * C.level.armour); e.tiltX = e.tiltZ = 0; e.base = g; e.pos.y = g + 46; q.pos.y = g + 46; q.e = e;
    }
  }
  _felled(q) {
    this.J.finderDown?.(q); const other = this._find(q.id).some(o => !o.dead); this.J.tell?.boom?.(q.pos, 1, 'fenceDown');
    if (!other) { this.awake.delete(q.id); this.dark.add(q.id); this.J.tell?.toast?.('That stretch is blind', 'good'); this.J.fenceBlind?.(q.id); } else if (!this.told.one) { this.told.one = 1; this.J.tell?.toast?.('One eye out. One to go.', 'info'); }
  }
  // what a checkpoint keeps, and how it is taken up again
  keep() { return { dark: [...this.dark], dead: [...this.kept.values()].flat().filter(q => q.dead).map(q => [q.id, q.i]) }; }
  take(k) { if (!k) return; for (const id of k.dark ?? []) { this.dark.add(id); this.awake.delete(id); for (const q of this._find(id)) q.dead = true; } for (const [id, i] of k.dead ?? []) this._find(id)[i].dead = true; }
  release() { if (!this.on) return; for (const L of this.kept.values()) for (const q of L) if (q.e) { q.e.wreck = false; if (q.e.alive) this.C.remove?.(q.e); q.e = null; } this.awake.clear(); this.on = false; if (this.C.fence === this) this.C.fence = null; }
}
