// What drives in the third act: lorries, tank lorries and lorries with a gun on them, theirs and ours (docs/MISSIONS.md, "Act three").
// Theirs are the fight's own ground targets (combat.spawnSites) with numbers of their own and a place that moves: boxes, locks, missiles and the gun find them with no code of
// their own. Ours are friends in nobody's list, as the Morrow is in Long Swell: whoever hunts them has one as `e.prey`. A road is a line of points; each goes along it
// at its own distance behind the first, with dust behind it, nose to the slope. Drawn by src/rides-shape.js (fetched with the briefing: src/act3-show.js): one draw call a kind, and none of it here.
// No page in it: it runs in Node.
import * as THREE from 'three';
import { SITES } from './weapon-data.js';
import { behind } from './behind.js';

const none = SITES.fuel, gun = SITES.gun;
export const RIDES = {
  lorry: { ...none, id: 'lorry', name: 'Lorry', many: 'lorries', tag: 'LORRY', armour: 55, score: 150, radius: 13, aim: 3, burn: 16, blast: 1, chain: 0, chainHit: 0 },
  tanker: { ...none, id: 'tanker', name: 'Tank lorry', many: 'tank lorries', tag: 'FUEL', armour: 45, score: 200, radius: 14, aim: 3, burn: 24, blast: 2, chain: 60, chainHit: 40 },
  guncar: { ...gun, id: 'guncar', name: 'Gun lorry', many: 'gun lorries', tag: 'GUNS', armour: 70, score: 200, radius: 13, aim: 3.4, burn: 14, blast: 1, gunRange: 1500, gunEvery: 0.15, gunHit: 2.2, flakRange: 2400, flakEvery: 2.6, flakHit: 6 },
};
const BOTH = [-1, 1], ONE = [0], wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a)), _v = new THREE.Vector3();

// A road: points in metres from the goal. at(s) gives the place `s` metres along it: { x, z, h (its heading), k (which stretch) }
export class Road {
  constructor(pts) { this.pts = pts; this.len = [0]; for (let i = 1; i < pts.length; i++) this.len.push(this.len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); this.length = this.len.at(-1); }
  at(s, out = {}) {
    const P = this.pts, L = this.len; let i = 1; while (i < P.length - 1 && s > L[i]) i++;
    const a = P[i - 1], b = P[i], l = L[i] - L[i - 1] || 1, u = (s - L[i - 1]) / l; out.x = a[0] + (b[0] - a[0]) * u; out.z = a[1] + (b[1] - a[1]) * u; out.h = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); out.k = i; return out;
  }
}

export class Rides {
  // (what a hit does to those round it: `_panic`. A lorry with `steady` keeps to its road whatever happens; `bog(r, s)` sticks one in the sand)
  constructor(J) { this.J = J; this.C = J.C; this.list = []; this.dustT = 0; this.big = 1; this.cloud = 1; }          // (big: drawn so many times as large again; cloud: how long and how wide its dust stands)
  // Theirs. what: [{ kind, road, s (metres along it, behind or ahead of its beginning), side, speed, stop (where it stops) }]; each is given a place in the fight. kinds: numbers in place of the usual ones
  theirs(what, more = {}) {
    const C = this.C, spots = what.map(w => { const p = w.road ? w.road.at(w.s ?? 0) : w, q = this.J.here(p.x, p.z); return { kind: w.kind === 'guncar' ? 'gun' : 'fuel', x: q.x, z: q.z, heading: (p.h ?? 0) * 180 / Math.PI, calm: false }; }), put = C.spawnSites?.(spots) ?? [];
    return put.map((e, i) => { const w = what[i], K = this[`_${w.kind}`] ??= { ...RIDES[w.kind], ...more, ...(more[w.kind] ?? {}) }; e.kind = K.id; e.k = K; e.size = K.size; e.score = K.score; e.hp = e.maxHp = Math.round(K.armour * C.level.armour); e.hot = true; return this._add(e, w, false); });
  }
  // Ours: { name, hp }. A friend as the fight knows one, but in nobody's list
  ours(what, hp = 100, spoof = 0.35) {
    return what.map(w => { const p = w.road ? w.road.at(w.s ?? 0) : w; this.J.here(p.x, p.z, 0, _v);
      return this._add({ friend: true, ship: false, name: w.name ?? 'Lorry', alive: true, dead: false, home: false, pilot: true, invuln: 0, hp, maxHp: hp, hitT: 0, flared: 1, kills: 0, size: 1, target: null, k: { spoof }, pos: _v.clone(), vel: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1), heading: p.h ?? 0, base: 0, tiltX: 0, tiltZ: 0 }, w, true); });
  }
  _add(e, w, ours) { const r = { e, kind: w.kind ?? 'lorry', ours, road: w.road ?? null, s: w.s ?? 0, side: w.side ?? 0, speed: w.speed ?? 20, now: w.speed ?? 20, stop: w.stop ?? Infinity, side0: w.side ?? 0, sideTo: w.side ?? 0, scare: 0, halt: false, stuck: 0, slew: 0, steady: !!w.steady, x: w.x ?? 0, z: w.z ?? 0, h: w.road ? w.road.at(w.s ?? 0).h : w.h ?? 0, was: true, out: false, seen: true, name: w.name ?? '', paint: w.paint ?? (ours ? 1 : 0), dust: 1 }; this.list.push(r); this._place(r, 0); return r; }
  // where it is: on the ground, nose and side to the slope
  _place(r, dt) {
    const J = this.J, C = this.C, e = r.e; let x = r.x, z = r.z, h = r.h;
    if (r.road) { const p = r.road.at(r.s, this._p ??= {}); h = p.h; if (dt) { const to = r.scare > 0 ? r.sideTo : r.side0, v = Math.min(11, r.now * 0.55); r.slew += (Math.max(-v, Math.min(v, (to - r.side) * 0.8)) - r.slew) * Math.min(1, dt * 2.5); r.side += r.slew * dt; } x = p.x + Math.cos(h) * r.side; z = p.z - Math.sin(h) * r.side; r.x = x; r.z = z; if (Math.abs(r.slew) > 0.3) h -= Math.atan2(r.slew, Math.max(8, r.now)); }
    r.h = dt ? wrapPi(r.h + Math.max(-1.4 * dt, Math.min(1.4 * dt, wrapPi(h - r.h)))) : h;
    J.here(x, z, 0, _v); const G = C.ground, c0 = J.land(_v.x, _v.z);
    if (G && (r.ours || C.player.pos.distanceToSquared(_v) < 25e6)) { const q = 6, sx = Math.max(-0.4, Math.min(0.4, (G(_v.x + q, _v.z) - G(_v.x - q, _v.z)) / (2 * q))), sz = Math.max(-0.4, Math.min(0.4, (G(_v.x, _v.z + q) - G(_v.x, _v.z - q)) / (2 * q))), l = Math.hypot(sx, 1, sz), u = Math.min(1, dt * 3 || 1); e.tiltX += (-sx / l - e.tiltX) * u; e.tiltZ += (-sz / l - e.tiltZ) * u; }
    e.base = c0; e.pos.set(_v.x, c0 + (r.ours ? 3 : e.k.aim ?? 3), _v.z); e.heading = r.h; e.fwd.set(-Math.sin(r.h), 0, -Math.cos(r.h)); e.vel.copy(e.fwd).multiplyScalar(r.now);
  }
  // One of them is hit. Those who can still run get out of it; out of a tank lorry the fuel burns back along the way it came, under whoever drives behind it; and those near it in the column
  // leave the road on both sides, some of them stop and are left standing, and after a while they find the road again
  _panic(r) {
    const J = this.J, e = r.e; if (!J.life) return; J.life.run(e.pos, r.kind === 'tanker' ? 2 : 4);
    if (r.kind === 'tanker') { const pts = [], w = J.C.player.pos; for (let i = 0; i <= 6; i++) { let x = r.x + Math.sin(r.h) * i * 17, z = r.z + Math.cos(r.h) * i * 17; if (r.road) { const p = r.road.at(Math.max(0, r.s - i * 17), this._p ??= {}); x = p.x + Math.cos(p.h) * r.side * (1 - i / 9); z = p.z - Math.sin(p.h) * r.side * (1 - i / 9); } const q = J.here(x, z, 0, _v); pts.push([q.x, q.z]); } void w; J.life.line(pts, 14, r.ours ? null : (x, z) => { for (const q of this.list) if (!q.ours && !q.dead && q !== r && q.e.alive && Math.hypot(q.e.pos.x - x, q.e.pos.z - z) < 13) this.C._kill?.(q.e, 'site'); }); }
    if (r.ours) return; for (const q of this.list) { if (q === r || q.ours || q.dead || q.out || !q.road || q.steady || q.scare > 0 || Math.abs(q.s - r.s) > 330) continue; const near = Math.abs(q.s - r.s) < 120; q.scare = 7 + Math.random() * 6; q.sideTo = q.side0 + (q.side0 < 0 ? -1 : 1) * (26 + Math.random() * 44); q.halt = Math.random() < (near ? 0.5 : 0.2); if (q.halt) J.life.run(q.e.pos, 3, e.pos); }
  }
  bog(r, s) { r.stuck = s; this.J.life?.run(r.e.pos, 3, r.e.pos, 5); }
  // Once a frame. lost(r): told once for each that is gone
  update(dt, lost) {
    const C = this.C; let shown = 0; const puff = (this.dustT -= dt) <= 0; if (puff) this.dustT = 0.16;
    for (const r of this.list) {
      const e = r.e, up = r.ours ? e.alive : !r.dead;
      if (!r.dead && (r.ours ? e.hp <= 0 : r.seen && !e.alive)) { r.dead = true; e.alive = false; r.now = 0; if (r.ours) { C.groundBlast?.(e.pos, 1.1); r.burn = 18; } this._panic(r); lost?.(r); }
      if (r.dead) { if (r.burn > 0 && (r.burn -= dt) > 0 && puff && r.e.pos.distanceToSquared(C.player.pos) < 64e6) { _v.copy(e.pos).setY(e.base + 3); C._spawn?.(Math.random() < 0.35 ? 'fire' : 'soot', _v, 2, 9, 1, 3.4, 4, 17); } continue; }
      if (!up) continue;
      if (r.scare > 0) r.scare -= dt; if (r.stuck > 0) { r.stuck -= dt; if (puff && e.pos.distanceToSquared(C.player.pos) < 49e6) { _v.copy(e.pos).addScaledVector(e.fwd, -5); _v.y = e.base + 1; C._spawn?.('dust', _v, -e.fwd.x * 13, 9, -e.fwd.z * 13, 2.2, 3, 13); } }
      const go = r.stuck > 0 || r.scare > 0 && r.halt ? 0 : r.scare > 0 ? r.speed * 0.8 : r.s < r.stop ? r.speed : 0; r.now += Math.max(-9 * dt, Math.min(5 * dt, go - r.now));
      if (r.drive) r.drive(r, dt); else if (r.road) r.s += r.now * dt;
      this._place(r, dt);
      // (its dust: long, low and pale, hanging where it went; what gives a column away from kilometres off)
      if (puff && r.dust > 0 && r.now > 6 && shown < 6 && (Math.random() < 0.5 * r.dust) && e.pos.distanceToSquared(C.player.pos) < 49e6) { shown++; _v.copy(e.pos).addScaledVector(e.fwd, -7); _v.y = e.base + 2.5; C._spawn?.('dust', _v, -e.fwd.x * 3 + 2, 2.6, -e.fwd.z * 3, 4.6 * this.cloud, 4, 21 * this.cloud); }
    }
    behind('act3')?.layRides(this);
  }
  // Their lamps, in the dark and in the dust: two sparks at the front of each and a red one behind; from far off one spark, which is how a column is seen at all
  glow(S, cam, now, k = 1) {
    for (const r of this.list) { const e = r.e; if (r.dead || r.out || !r.ours && !r.seen) continue; const d = e.pos.distanceTo(cam); if (d > 9000) continue; const c = Math.cos(r.h), s = Math.sin(r.h), z = Math.max(0.8, d * 0.0021), near = d < 1400;
      for (const q of near ? BOTH : ONE) { _v.set(e.pos.x + (c * q - s * 6.9) * this.big, e.base + 2.5 * this.big, e.pos.z - (c * 6.9 + s * q) * this.big); const face = Math.max(0.25, ((cam.x - _v.x) * -s + (cam.z - _v.z) * -c) / Math.max(1, d)); S.add(_v, z * (near ? 1 : 1.3), 8 * k * face, 6.2 * k * face, 3.4 * k * face, 0, 0, 0); }
      if (d < 7000) { _v.set(e.pos.x + s * 6.8 * this.big, e.base + 2.2 * this.big, e.pos.z + c * 6.8 * this.big); S.add(_v, z, 7.5 * k, 0.6 * k, 0.25 * k, 0, 0, 0); } }
    void now;
  }
  left(ours = false) { let n = 0; for (const r of this.list) if (r.ours === ours && !r.dead && !r.out) n++; return n; }
  release() { for (const r of this.list) { if (!r.ours) this.C.remove?.(r.e); else r.e.alive = false; } for (const e of this.C.enemies) if (e.prey && !e.prey.alive) e.prey = null; this.list.length = 0; behind('act3')?.hideRides(this); }
}
