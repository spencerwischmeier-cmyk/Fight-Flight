// What runs on the line of the Highstair (act 5, RAIL): the line's own state (signals, points, shut mouths, broken pieces of the Harp) and the trains. No page in it: it runs in Node, and a mission flies the same train there.
//   import { trains, line } from './train.js';   trains(C)   puts C.spawnTrain and C.trains there (once); combat.js steps them itself
//   C.spawnTrain({ cars: ['loco', 'tender', 'ammo', ...], s, speed, dir: 1 up the Stair | -1 down, track: 0 | 1, ours, calm, name, hp })  ->  T
//     s: where its nose is, metres along the line (peaks-line.js). cars[0] is the one that goes first
//     T.s, T.speed, T.want (metres a second: what it is getting to), all of them to be written as well; T.stop(), T.go(v), T.derail(i), T.remove(); T.left() how many cars still stand on the rails, T.left('ammo') of one kind;
//     T.where() = the tunnel its nose is in, or null; T.toMouth() = metres to the end of it; T.held: it waits before something that lies on its track; T.gone: over with it (the locomotive or all that it brought is lost)
//     T.cars[i] = { kind, alive, hp, pos (in the world), s, e, inside }: e is the fight's own target while the car is in the open and within 9 km; in a tunnel nobody finds it, and e is a stand-in with the same names
//     ours: true: friends in nobody's list (as src/rides.js has them): whoever hunts one has T.cars[i].e as his prey
//   News: 'train:in' (T, tunnel id), 'train:out' (T, tunnel id), 'train:hit' (T, i) a car is lost, 'train:off' (T, i) it leaves the rails, 'train:gone' (T), 'train:held' (T), 'train:whistle' (T), 'train:end' (T) its nose is at the end of the line
import * as THREE from 'three';
import { SITES } from './weapon-data.js';
import { LINE, TUNNELS, HARP, NINE, POINTS, SIGNALS, TRACKS, tunnelAt, at } from './areas/peaks-line.js';
import { gone, heaps, PIECES } from './areas/peaks-rail-solid.js';

const MID = 32768, WORLD = 65536, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, rnd = k => (Math.random() * 2 - 1) * k;
const none = SITES.fuel, gun = SITES.gun, rack = SITES.missile;
// long, wide, high: metres (a broad line: everything on it is large). K: its numbers in the fight
export const CARS = {
  loco: { long: 30, wide: 7.2, high: 10.4, power: true, steam: true, K: { ...none, id: 'loco', name: 'Locomotive', many: 'locomotives', tag: 'ENGINE', armour: 170, score: 350, radius: 19, aim: 5.5, burn: 26, blast: 1.7, chain: 0, chainHit: 0 } },
  tender: { long: 14, wide: 6.8, high: 7.6, K: { ...none, id: 'tender', name: 'Tender', many: 'tenders', tag: 'TENDER', armour: 90, score: 100, radius: 12, aim: 4.5, burn: 14, blast: 1, chain: 0, chainHit: 0 } },
  motor: { long: 34, wide: 7.2, high: 9.8, power: true, diesel: true, K: { ...none, id: 'motor', name: 'Locomotive', many: 'locomotives', tag: 'ENGINE', armour: 190, score: 350, radius: 20, aim: 5.5, burn: 30, blast: 1.8, chain: 0, chainHit: 0 } },
  coach: { long: 34, wide: 7.0, high: 10.6, people: true, K: { ...none, id: 'coach', name: 'Coach', many: 'coaches', tag: 'PEOPLE', armour: 90, score: 0, radius: 19, aim: 6, burn: 16, blast: 0.8, chain: 0, chainHit: 0 } },
  wagon: { long: 24, wide: 7.0, high: 9.4, K: { ...none, id: 'wagon', name: 'Goods wagon', many: 'goods wagons', tag: 'GOODS', armour: 80, score: 120, radius: 15, aim: 5, burn: 18, blast: 1, chain: 0, chainHit: 0 } },
  ammo: { long: 24, wide: 7.0, high: 9.0, bang: true, K: { ...none, id: 'ammo', name: 'Ammunition wagon', many: 'ammunition wagons', tag: 'AMMO', armour: 70, score: 200, radius: 16, aim: 5, burn: 26, blast: 2.3, chain: 0, chainHit: 0 } },
  tank: { long: 24, wide: 6.6, high: 8.6, K: { ...none, id: 'tank', name: 'Tank wagon', many: 'tank wagons', tag: 'FUEL', armour: 60, score: 150, radius: 15, aim: 5, burn: 34, blast: 2, chain: 0, chainHit: 0 }, bang: true },
  flat: { long: 26, wide: 7.0, high: 7.4, K: { ...none, id: 'flat', name: 'Flat wagon', many: 'flat wagons', tag: 'LOAD', armour: 80, score: 120, radius: 15, aim: 4, burn: 14, blast: 1, chain: 0, chainHit: 0 } },
  gun: { long: 26, wide: 7.0, high: 8.6, armed: true, K: { ...gun, id: 'gunwagon', name: 'Gun wagon', many: 'gun wagons', tag: 'GUNS', armour: 100, score: 220, radius: 16, aim: 6.5, burn: 16, blast: 1.3, gunRange: 1900, gunEvery: 0.13, gunHit: 2.6, flakRange: 3000, flakEvery: 2.0, flakHit: 7 } },
  rack: { long: 26, wide: 7.0, high: 8.6, armed: true, K: { ...rack, id: 'rackwagon', name: 'Missile wagon', many: 'missile wagons', tag: 'MISSILES', armour: 100, score: 250, radius: 16, aim: 6.5, burn: 18, blast: 1.6 } },
  van: { long: 16, wide: 6.8, high: 9.0, K: { ...none, id: 'van', name: 'Brake van', many: 'brake vans', tag: 'VAN', armour: 60, score: 80, radius: 12, aim: 5, burn: 12, blast: 0.8, chain: 0, chainHit: 0 } },
};
export const GAP = 1.4, AWAY = 9000;

// ---- the line's own state: one for the game, on the page also `game.scenery.line` (and `.rail`)
export const line = {
  LINE, all: null, shown: new Map(), changed: 1,          // (changed: counted up whenever something is to be drawn anew)
  points: POINTS.map(p => { const q = LINE.place(p.s + 80, p.side * p.off, 4.4); return { ...p, set: 0, lamp: { x: q.x, y: q.y, z: q.z }, throw() { this.set = 1 - this.set; line.changed++; line.told?.('points', this); return this.set; } }; }),
  mouths: {}, blocks: [], harp: new Float64Array(PIECES).fill(-1), told: null, now: 0, trains: [],
  // every signal of the line at once: 'red', 'green', 'out', or null: each as it should be (red behind a train and before a shut mouth, else green)
  lamps(how = null) { if (this.all !== how) { this.all = how; this.changed++; } },
  signal(s, how = null) { let b = SIGNALS[0]; for (const q of SIGNALS) if (Math.abs(q.s - s) < Math.abs(b.s - s)) b = q; if (how === null) this.shown.delete(b.no); else this.shown.set(b.no, how); this.changed++; return b; },
  colour(q) { if (this.all) return this.all; const own = this.shown.get(q.no); if (own) return own; for (const T of this.trains) if (!T.gone && T.speed > 0.5 && (q.s - T.s) * T.dir < 0 && (q.s - T.s) * T.dir > -2600) return 'red'; return 'green'; },
  // rock before a tunnel's mouth: k 0 (free) to 1; end 'up' (its upper mouth, where a train that comes down goes in) or 'down'
  shut(id, k = 1, end = 'up') { if (typeof k === 'string') { end = k; k = 1; } this.mouths[`${id}:${end}`] = heaps[`${id}:${end}`] = clamp(+k, 0, 1); this.changed++; this.told?.('shut', `${id}:${end}`); },
  shutAt(id, end = 'up') { return this.mouths[`${id}:${end}`] ?? 0; },
  // something that lies on a track and stops whoever comes: { s, track (0, 1, or both if none is said), long }; take it away with unblock(b)
  block(s, track = null, long = 20) { const b = { s, track, long }; this.blocks.push(b); return b; },
  unblock(b) { const i = this.blocks.indexOf(b); if (i >= 0) this.blocks.splice(i, 1); },
  // the Harp, in twelve pieces from its east end: break(i) lets one fall (`harp[i]`: when, in seconds of line.now; under 0: it stands)
  breakHarp(i) { if (i >= 0 && i < PIECES && this.harp[i] < 0) { this.harp[i] = this.now; gone[i] = 1; this.changed++; this.told?.('harp', i); return true; } return false; },
  brokenAt(s) { if (s < HARP.from || s >= HARP.to) return false; return this.harp[Math.floor((s - HARP.from) / (HARP.to - HARP.from) * PIECES)] >= 0; },
  clear() { this.all = null; this.shown.clear(); for (const p of this.points) p.set = 0; this.mouths = {}; for (const k in heaps) delete heaps[k]; this.blocks.length = 0; this.harp.fill(-1); gone.fill(0); this.changed++; this.told?.('clear'); },
};

const _a = {}, _b = {}, _v = new THREE.Vector3(), _w = new THREE.Vector3();
const onBridge = s => s > HARP.from && s < HARP.to || s > NINE.from && s < NINE.to;
let count = 0;
export class Train {
  constructor(M, o) {
    this.M = M; this.C = M.C; this.id = ++count; this.dir = o.dir === -1 ? -1 : 1; this.track0 = this.track = o.track ?? (this.dir > 0 ? 1 : 0); this.ours = !!o.ours; this.calm = !!o.calm; this.name = o.name ?? (this.ours ? 'The train' : 'Train');
    this.gone = this.over = false; this.held = false; this.moves = []; this.age = 0; this.puffs = []; this.puffT = 0; this.lit = o.lit ?? 1; this.paint = o.paint ?? (this.ours ? 1 : 0); this.inside = null; this.crowd = o.crowd ?? 1;
    let off = 0; const nose = o.s ?? 0;
    this.cars = (o.cars ?? ['loco', 'tender', 'wagon', 'ammo', 'wagon', 'van']).map((kind, i) => {
      const c = CARS[kind] ?? (console.warn(`No car is called ${kind}`), CARS.wagon), half = c.long / 2, hp = Math.round((o.hp ?? c.K.armour) * (this.ours ? 1 : this.C.level?.armour ?? 1));
      const q = { T: this, i, kind: CARS[kind] ? kind : 'wagon', c, k: c.K, s: nose - this.dir * (off + half), off: off + half, alive: true, hp, maxHp: hp, pos: new THREE.Vector3(), vel: new THREE.Vector3(), fwd: new THREE.Vector3(), x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0, up: 1, inside: null, fall: null, bangT: 0, e: null, real: null, seed: Math.random(), hitT: -9 };
      q.own = { friend: this.ours, ship: false, site: !this.ours, car: q, name: o.name ?? c.K.name, alive: true, dead: false, home: false, pilot: true, invuln: 0, hp, maxHp: hp, hitT: 0, flared: 1, kills: 0, size: 1, target: null, k: this.ours ? { spoof: 0.35 } : c.K, pos: q.pos, vel: q.vel, fwd: q.fwd, heading: 0, base: 0, tiltX: 0, tiltZ: 0 }; q.e = q.own;
      if (this.ours) { let left = hp; Object.defineProperty(q.own, 'hp', { get: () => left, set: v => { if (v <= 0) { q.dying = true; v = 1; } left = v; }, configurable: true }); }          // (the fight would let a friend with nothing left fall out of the sky as a jet does)
      off += c.long + GAP; return q;
    });
    this.long = off - GAP; this.units = [{ a: 0, b: this.cars.length - 1, v: o.speed ?? 26, want: o.want ?? o.speed ?? 26, brake: 0 }]; this.whistleT = 2; this._lay(0);
  }
  get s() { const q = this.cars[this.units[0]?.a ?? 0]; return q.s + this.dir * q.c.long / 2; }
  set s(v) { const d = v - this.s; for (const q of this.cars) if (!q.fall) q.s += d; this._lay(0); }
  get speed() { return this.units[0]?.v ?? 0; }
  set speed(v) { if (this.units[0]) { this.units[0].v = v; this.units[0].want = v; } }
  get want() { return this.units[0]?.want ?? 0; }
  set want(v) { if (this.units[0]) this.units[0].want = v; }
  stop() { this.want = 0; } go(v = 26) { this.want = v; }
  left(kind) { let n = 0; for (const q of this.cars) if (q.alive && !q.fall && (!kind || q.kind === kind)) n++; return n; }
  where() { return tunnelAt(this.s); }
  toMouth() { const t = tunnelAt(this.s); return t ? (this.dir > 0 ? t.to - this.s : this.s - t.from) : 0; }
  // how far to the side a car is, that has gone over some points on its way: out.side, out.turn
  _side(s, out) { let a = TRACKS[this.track0]; out.turn = 0; for (const m of this.moves) { const u = clamp((s - m.s) * this.dir / 160, 0, 1); if (u <= 0) break; const d = m.b - m.a; a = m.a + d * smooth(u); if (u < 1) out.turn = d * 6 * u * (1 - u) / 160; } out.side = a; return out; }
  // each on its two bogies: so a long car cuts the corner of a curve and never stands across the rails
  _put(q) {
    const g = q.c.long * 0.34, d = this.dir, m = this._side(q.s, _w0); at(clamp(q.s + d * g, 0, LINE.length), _a); at(clamp(q.s - d * g, 0, LINE.length), _b);
    const c1 = Math.cos(_a.heading), s1 = Math.sin(_a.heading), c2 = Math.cos(_b.heading), s2 = Math.sin(_b.heading), ax = _a.x + c1 * m.side, az = _a.z - s1 * m.side, bx = _b.x + c2 * m.side, bz = _b.z - s2 * m.side, dx = ax - bx, dz = az - bz, l = Math.hypot(dx, dz) || 1;
    q.x = (ax + bx) / 2; q.z = (az + bz) / 2; q.y = (_a.y + _b.y) / 2; q.h = Math.atan2(-dx, -dz) - m.turn; q.pitch = Math.atan2(_a.y - _b.y, l); q.roll = 0;
  }
  _world(q) { const P = this.C.player?.pos; q.pos.set(q.x + MID, q.y + q.k.aim, q.z + MID); if (P) { q.pos.x += WORLD * Math.round((P.x - q.pos.x) / WORLD); q.pos.z += WORLD * Math.round((P.z - q.pos.z) / WORLD); } }
  _lay(dt) {
    for (const u of this.units) for (let i = u.a; i <= u.b; i++) { const q = this.cars[i]; if (q.fall) continue; this._put(q); this._world(q); const t = tunnelAt(q.s); q.inside = t && q.s - t.from > 20 && t.to - q.s > 20 ? t : null; q.fwd.set(-Math.sin(q.h), Math.sin(q.pitch), -Math.cos(q.h)); q.vel.copy(q.fwd).multiplyScalar(u.v); }
    for (const q of this.cars) { const e = q.e; if (e !== q.own) e.pos.copy(q.pos); e.heading = q.h; e.base = q.y; e.vel?.copy(q.vel); if (e.fwd !== q.fwd) e.fwd.copy(q.fwd); e.tiltX = Math.sin(q.h) * Math.sin(q.pitch) ; e.tiltZ = Math.cos(q.h) * Math.sin(q.pitch); }
    void dt;
  }
  // ---- in the fight and out of it
  _lend(q) {
    if (q.real || this.ours || !q.alive) return false; const C = this.C, e = C.spawnSites?.([{ kind: q.c.armed ? (q.kind === 'rack' ? 'missile' : 'gun') : 'fuel', x: q.pos.x, z: q.pos.z, heading: q.h * 57.29578, calm: this.calm }])?.[0]; if (!e) return false;
    const K = q.k; e.kind = K.id; e.k = K; e.size = K.size; e.score = K.score; e.maxHp = q.maxHp; e.hp = q.hp; e.hot = !this.calm || q.hp < q.maxHp; e.car = q; q.real = q.e = e; e.pos.copy(q.pos); return true;
  }
  _back(q) { const e = q.real; if (!e) return; q.hp = Math.max(1, e.hp); e.car = null; q.real = null; q.e = q.own; q.own.hp = q.hp; if (e.alive) this.C.remove?.(e); }
  // ---- losing cars
  // i goes: on fire where it is, and off the rails if it was moving. What came behind it runs into it, or brakes; what was before it goes on without
  lose(i) {
    const q = this.cars[i]; if (!q?.alive) return; q.alive = false; q.own.alive = false; q.hp = 0; if (!this.ours) q.own.hp = 0; const u = this._unit(i), C = this.C, v = u?.v ?? 0;
    if (this.ours) C.groundBlast?.(q.pos, q.k.blast);
    C.emit?.('train:hit', this, i);
    if (q.c.bang) { for (const d of [-1, 1]) { const o = this.cars[i + d]; if (o?.alive && !o.bangT && Math.abs(o.s - q.s) < 60) { if (o.c.bang) o.bangT = 0.38 + 0.25 * Math.random(); else this._hurt(o, 45); } } }          // (one after another)
    if (q.c.steam) for (let k = 0; k < 7; k++) C._spawn?.('foam', _v.copy(q.pos), rnd(14), 10 + 14 * Math.random(), rnd(14), 2.4 + Math.random(), 5, 26);
    if (v > 7) this.derail(i); else if (q.c.power && u) u.want = 0;
    if (!this.cars.some(c => c.c.power && c.alive && !c.fall)) { for (const w of this.units) { w.want = 0; w.dead = true; } }
    this._gone();
  }
  _hurt(q, n) { if (q.real) { this.C._hitEnemy?.(q.real, n, 'site'); } else { q.hp -= n; q.own.hp = q.hp; } }
  _unit(i) { for (const u of this.units) if (i >= u.a && i <= u.b) return u; return null; }
  derail(i, push = 0) {
    const q = this.cars[i], u = this._unit(i); if (!q || q.fall || !u) return; const v = u.v, side = push || (Math.random() < 0.5 ? -1 : 1), high = onBridge(q.s);
    q.fall = { t: 0, side, across: high ? 13 + 5 * Math.random() : 4 + 7 * Math.random(), along: v * (0.85 + 0.15 * Math.random()), vy: 0, turn: side * (0.25 + 0.5 * Math.random()) * Math.min(1, v / 20), roll: side * (1.1 + 0.7 * Math.random()), off: 0, h: q.h, down: false, high, rest: false };
    this.C.emit?.('train:off', this, i);
    const n = this.units.indexOf(u), before = i > u.a ? { ...u, b: i - 1 } : null, after = i < u.b ? { a: i + 1, b: u.b, v, want: 0, brake: 6.5, crash: v > 13 ? 0.35 : 0 } : null; if (before && !this.cars.slice(before.a, before.b + 1).some(c => c.c.power && c.alive)) { before.want = 0; before.dead = true; }
    this.units.splice(n, 1, ...[before, after].filter(Boolean)); if (after) after.piles = v > 20 ? 2 : 1; this._gone();
  }
  _gone() { if (this.gone) return; const eng = this.cars.some(c => c.c.power), alive = this.cars.some(c => c.c.power && c.alive && !c.fall), load = this.cars.some(c => !c.c.power && c.kind !== 'tender' && c.kind !== 'van'), some = this.cars.some(c => !c.c.power && c.kind !== 'tender' && c.kind !== 'van' && c.alive && !c.fall); if (eng && !alive || load && !some) { this.gone = true; this.C.emit?.('train:gone', this); } }
  _tumble(q, dt) {
    const f = q.fall, G = this.C.ground; f.t += dt; if (f.rest) return; const c = Math.cos(f.h), s = Math.sin(f.h); q.x += (c * f.side * f.across - s * f.along) * dt; q.z += (-s * f.side * f.across - c * f.along) * dt; f.off += f.across * dt;
    if (!f.over && f.high && f.off > 26) f.over = true;          // (over the edge)
    if (f.over) { f.vy -= 9.8 * dt; q.y += f.vy * dt; q.h += f.turn * dt; q.roll -= f.roll * 0.7 * dt; q.pitch += 0.12 * dt; const g = G ? G(q.x + MID, q.z + MID) : q.y - 300; if (q.y <= g) { q.y = g; f.rest = true; this._world(q); this.C.groundBlast?.(q.pos, 1.6); if (q.alive) this._end(q); } }
    else {
      f.along = Math.max(0, f.along - 8.5 * dt); f.across = Math.max(0, f.across - (f.high ? 1.5 : 4.5) * dt); q.h += f.turn * dt * Math.min(1, f.along / 10); if (Math.abs(q.roll) < 1.45) q.roll -= f.roll * dt; f.y0 ??= q.y; q.y += clamp((G && f.off > 34 ? G(q.x + MID, q.z + MID) : f.y0) - q.y, -9 * dt, 9 * dt);
      if (f.along <= 0 && f.across <= 0) { f.rest = true; if (q.alive) this._end(q); }
      if ((f.dust = (f.dust ?? 0) - dt) <= 0 && f.along > 4) { f.dust = 0.12; this._world(q); _v.copy(q.pos); _v.y = q.y + 2; this.C._spawn?.('dust', _v, rnd(8), 5, rnd(8), 3, 5, 24); }
    }
    this._world(q);
  }
  _end(q) { if (q.real) this.C._kill?.(q.real, 'site'); else if (q.alive) this.lose(q.i); }          // (lying on its side it is out of it as well)
  update(dt) {
    const C = this.C, d = this.dir; this.age += dt; const nose0 = this.s, was = this.inside;
    for (const u of this.units) {
      let want = u.want; if (u === this.units[0] && !u.dead && want > 0) want = this._ahead(want); const up = u.dead || !this.cars[u.a].c.power && u.brake ? 0 : 1.1, down = u.brake || (u.dead ? 1.6 : this.held ? 5 : 2.6);
      u.v = u.v < want ? Math.min(want, u.v + up * dt) : Math.max(want, u.v - down * dt); if (dt) for (let i = u.a; i <= u.b; i++) this.cars[i].s += d * u.v * dt;
      if (u.crash > 0 && (u.crash -= dt) <= 0 && u.piles > 0 && u.v > 9) { const p = u.piles - 1; this.derail(u.a); const w = this._unit(u.a + 1); if (w) { w.piles = p; w.crash = p > 0 ? 0.4 : 0; w.v = u.v * 0.7; } break; }
    }
    // points that are set lead it over to the other track
    const nose = this.s; if (dt && !this.gone) for (const p of line.points) { const e = d > 0 ? p.s : p.to; if ((nose0 - e) * d <= 0 && (nose - e) * d > 0 && p.set) { this.moves.push({ s: e, a: TRACKS[this.track], b: TRACKS[1 - this.track] }); this.track = 1 - this.track; } }
    for (const q of this.cars) if (q.fall) this._tumble(q, dt);
    this._lay(dt);
    // a broken piece of the Harp under a wheel
    for (const u of this.units.slice()) for (let i = u.a; i <= u.b; i++) if (!this.cars[i].fall && line.brokenAt(this.cars[i].s)) { const q = this.cars[i]; this.derail(i); if (q.fall) { q.fall.over = true; q.fall.across *= 0.3; } break; }
    const t = tunnelAt(this.s), id = t?.id ?? null; if (id !== was) { this.inside = id; if (was) C.emit?.('train:out', this, was); if (id) C.emit?.('train:in', this, id); }
    if (!this.ended && (d > 0 ? this.s >= LINE.length - 5 : this.s <= 5)) { this.ended = true; this.want = 0; this.speed = 0; C.emit?.('train:end', this); }
    for (const q of this.cars) {
      if (q.bangT > 0 && (q.bangT -= dt) <= 0 && q.alive) { if (q.real) C._kill?.(q.real, 'site'); else this.lose(q.i); }
      if (q.real) { const e = q.real; if (e.car !== q) { q.real = null; q.e = q.own; } else if (!e.alive) { q.hp = 0; if (q.alive) this.lose(q.i); } else { q.hp = e.hp; } } else if (q.alive && (q.dying || q.hp <= 0)) this.lose(q.i);
      if (this.ours && q.alive) q.hp = q.own.hp;
    }
    // smoke and steam: where the funnel was, every so often; from inside a tunnel it comes out of the mouth before the train does
    this._smoke(dt);
  }
  // what lies ahead on its own track: a block, a shut mouth. Ours sees it and stops before it; theirs runs into it
  _ahead(want) {
    const d = this.dir, s = this.s, v = this.units[0].v; let near = 1e9, hit = null;
    for (const b of line.blocks) if (b.track === null || b.track === this._trackAt(b.s)) { const g = (b.s - s) * d - b.long / 2; if (g > -40 && g < near) { near = g; hit = b; } }
    for (const t of TUNNELS) { const k = line.shutAt(t.id, d > 0 ? 'down' : 'up'); if (k > 0.35) { const g = ((d > 0 ? t.from : t.to) - s) * d - 24; if (g > -30 && g < near) { near = g; hit = t; } } }
    const was = this.held; this.held = false;
    if (hit && near < 1100) {
      if (this.ours || this.careful) { const free = Math.max(0, near - 45), most = Math.sqrt(2 * 2.2 * free); if (most < want) { want = most; if (near < 700) this.held = true; } }
      else { if (near < 95) { want = Math.min(want, 4); if (!this.squeal) { this.squeal = true; this.C.emit?.('train:whistle', this); } } if (near < 2 && v > 5) { this._crash(); want = 0; } else if (near < 6) want = 0; }
    }
    if (this.held && !was) this.C.emit?.('train:held', this); return want;
  }
  _trackAt(s) { let t = this.track; const n = this.s; for (const p of line.points) { const e = this.dir > 0 ? p.s : p.to; if ((e - n) * this.dir > 0 && (s - e) * this.dir > 0 && p.set) t = 1 - t; } return t; }
  _crash() { const u = this.units[0], q = this.cars[u.a], v = u.v; this.derail(q.i); if (q.real) this.C._kill?.(q.real, 'site'); else this.lose(q.i); const w = this._unit(q.i + 1); if (w) { w.v = v * 0.8; w.piles = 3; w.crash = 0.25; w.brake = 9; } }
  _smoke(dt) {
    const L = this.puffs; for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) > L[i].life) L.splice(i, 1);
    const q = this.cars.find(c => c.c.power && c.alive && !c.fall); if (!q) return; const v = this._unit(q.i)?.v ?? 0; if ((this.puffT -= dt) > 0) return; this.puffT = v > 1 ? clamp(11 / v, 0.32, 1.2) : 1.6;
    let x = q.x, y = q.y + q.c.high + 1, z = q.z, k = v > 1 ? 1 : 0.45; const f = q.c.long * 0.36; x -= Math.sin(q.h) * f; z -= Math.cos(q.h) * f;
    if (q.inside && this._withHim(q)) { if (L.length < 60) L.push({ x, y, z, t: 0, life: 6.5, k: 0.8, dark: 0.55, vy: 5, big: 0.75, vx: -Math.sin(q.h) * v * 0.3, vz: -Math.cos(q.h) * v * 0.3, seed: Math.random() }); return; }          // (he is in there with it: the smoke hangs under the vault)
    if (q.inside) { const g = this.dir > 0 ? q.inside.to : q.inside.from, far = Math.abs(g - q.s); if (far > 700) return; at(g + this.dir * 14, _a); x = _a.x + rnd(18); z = _a.z + rnd(18); y = _a.y + 45 + rnd(22); k = 1.8 * (1 - far / 900); this.puffT *= 0.6; }
    if (L.length < 60) L.push({ x, y, z, t: 0, life: q.c.diesel ? 7 : 15, k, dark: q.c.diesel ? 1 : 0.18, vy: q.inside ? 7 : 9, big: q.inside ? 1.9 : 1, vx: -Math.sin(q.h) * v * (q.inside ? 0.6 : 0.25), vz: -Math.cos(q.h) * v * (q.inside ? 0.6 : 0.25), seed: Math.random() });
  }
  _withHim(q) { const P = this.C.player?.pos; if (!P) return false; const b = LINE.beside(P.x - MID - WORLD * Math.round((P.x - MID) / WORLD), P.z - MID - WORLD * Math.round((P.z - MID) / WORLD), P.y, _b); return !!b && b.s > q.inside.from - 40 && b.s < q.inside.to + 40 && b.up > -10 && b.up < q.inside.h && Math.abs(b.side) < 260; }
  remove() { for (const q of this.cars) { this._back(q); q.own.alive = false; } this.over = true; const i = this.M.list.indexOf(this); if (i >= 0) this.M.list.splice(i, 1); const j = line.trains.indexOf(this); if (j >= 0) line.trains.splice(j, 1); }
}
const _w0 = { side: 0, turn: 0 };

export class Trains {
  constructor(C) { this.C = C; this.list = []; this.t = 0; }
  spawn(o = {}) { const T = new Train(this, o); this.list.push(T); line.trains.push(T); this._share(); return T; }
  clear() { for (const T of this.list.slice()) T.remove(); line.clear(); }
  // there are only so many places for ground targets in the fight: they go to the cars that are in the open and nearest to him
  _share() {
    const P = this.C.player?.pos; if (!P) return; const want = [];
    for (const T of this.list) if (!T.ours) for (const q of T.cars) { if (!q.alive) continue; const d = q.pos.distanceTo(P); if (q.inside || d > AWAY || T.hidden) { if (q.real) T._back(q); } else want.push([d, q]); }
    want.sort((a, b) => a[0] - b[0]); for (const [d, q] of want) if (!q.real && !q.T._lend(q)) { const far = want.findLast?.(w => w[1].real && w[0] > d + 1200); if (!far) break; far[1].T._back(far[1]); q.T._lend(q); }
  }
  update(dt) { line.now += dt; if (!this.list.length) return; for (const T of this.list.slice()) T.update(dt); if ((this.t -= dt) <= 0) { this.t = 0.2; this._share(); } this.look?.(this, dt); }
}
export function trains(C) { if (!C.trains) { C.trains = new Trains(C); C.spawnTrain = o => C.trains.spawn(o); } return C.trains; }
