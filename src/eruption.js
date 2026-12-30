// The mountain that can blow (act 6, Smokeholm; SMOKE, round 43): plain numbers, no page, no three.js. What is seen of it: src/eruption-look.js, which reads what stands here.
//
//   game.scenery.volcano            (AREA.scenery.volcano: the same one in Node; whoever is up calls update(dt), on the page the country itself does)
//     .blow({ at, k, wait, bombs, aim, spread, high, seed })  Old Smoke (or a place { x, z, y, r }, the world's metres) goes off in `wait` seconds (4): the ground rumbles, a white puff, then the column, lightning in its foot, a ring of shock,
//                                   rocks with tails of smoke. k: how hard (1). bombs: how many (22). aim: [[x, z], ...] places where rocks are to land, first; the rest fall spread metres (1,300 to 4,200) round it. Gives back the blow:
//                                   { t0 (this.t when it goes off), bombs: [{ x1, y1, z1 (where it lands), t0, t1 (when it leaves, when it lands), r (metres across), blast (metres round it that are not healthy), fell }], ... }
//     .fountain({ x, z, y, high, wide, secs, hue })           a fountain of lava; gives back an object: .high may change, .end()
//     .curtain({ points: [[x, z, y], ...], high, gaps })      a wall of fire along a line; .gaps: [[metres along, half the width], ...] may change every frame, .k 0..1 how high it stands, .end()
//     .jet({ x, z, wait, high, k })                           the sea goes white, swells, and a black jet with white tips goes up (600 m); gives back { x, z, t0, r } (inside r it is deadly from t0 on, for 9 s)
//     .bolt(a, b)                                             a stroke of lightning from a to b ({ x, y, z })
//     .bombAt(b, t, out)                                      where a rock is at a time;  .falling(within, x, z)   the rocks still to land within so many metres of a place, the next first
//     .inside(p)                                              0 to 1: how deep p is in a column of ash (or over a fountain): it shakes, chokes and burns him
//     .on(f)                                                  f(what, thing): 'rumble', 'puff', 'blow', 'shock' (as it reaches the player), 'land' (a rock), 'near' (one passes him), 'jet', 'swell', 'bolt'. Gives back a function that ends it
//     .mine                                                   true: what the mountain destroys counts as his (56); else nobody's
//     .safe                                                   true: it hurts nobody (a picture, a title)
//     .hot                                                    0 to 1, how much it has blown lately (light on the smoke, the ground, his wings)
//     .reset()                                                as if nothing had ever happened (each flight begins so)
// All places are the WORLD's metres (the country's middle is 32768, 32768), y over the sea.
import { WIND } from './areas/fire-sky.js';
import { game } from './game.js';

export const MID = 32768, WORLD = 65536;
export const near = d => d - WORLD * Math.round(d / WORLD);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Old Smoke's crater: its middle, the height of its lip, how wide its throat is
export const SMOKE = { x: -3800 + MID, z: -7600 + MID, y: 2060, r: 300 };
export const G = 15;                     // (metres a second each second: a little heavier than here, so that a rock is down again while he still remembers it)
export const BOMBS = 64;                 // rocks in the air at once, at most
export const SOUND = 340;

// The shape of a plume, for the picture and for whoever asks whether he is in it: smoke of an age (seconds since it left the vent) stands so high, has drifted so far, is so wide.
//   P: { high, slow (seconds: how soon it has lost its rise), wind (metres a second aloft), hold (seconds before the wind has it), r0 (half its width at the vent), grow (metres wider for each metre risen), spread (for each metre blown) }
export const riseOf = (P, age) => P.high * (1 - Math.exp(-age / P.slow));
export const driftOf = (P, age) => P.wind * (age - P.hold * (1 - Math.exp(-age / P.hold)));
export const wideOf = (P, age) => P.r0 * (0.62 + 0.38 * Math.min(1, age / 2.5)) + P.grow * riseOf(P, age) + P.spread * driftOf(P, age);
export const BLOW = { high: 6400, slow: 17, wind: 17, hold: 40, r0: 300, grow: 0.38, spread: 0.12 };
export const QUIET = { high: 1500, slow: 42, wind: 17, hold: 30, r0: 175, grow: 0.20, spread: 0.115 };

const _q = {}, BY = { name: 'Old Smoke', kills: 0, pos: { x: 0, y: 0, z: 0 } };
export class Volcano {
  constructor() { this.heightAt = () => 0; this.world = null; this.ears = []; this.vent = { ...SMOKE }; this.wind = WIND; this.quiet = 1; this.seed = 5; this.t = 0; this.reset(); }
  reset() { this.blows = []; this.bombs = []; this.fountains = []; this.curtains = []; this.jets = []; this.bolts = []; this.steams = this.steams?.filter(s => s.stays) ?? []; this.hits = []; this.hot = 0; this.version = (this.version ?? 0) + 1; this.nextBolt = 0; this.glim = null; this.cutAt = 1e9; this.cutHead = 1e9; this.calmFrom = 1e9; this.quiet = 1; this.mine = false; this.safe = false; this.burnt = 0; this.passed = 0; }
  _rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  on(f) { this.ears.push(f); return () => { this.ears = this.ears.filter(g => g !== f); }; }
  tell(what, thing) { for (const f of this.ears) f(what, thing); }

  // ---- it goes off
  blow({ at = null, k = 1, wait = 4, bombs = 22, aim = [], spread = [1300, 4200], high = null, seed = null, lasts = 48, blast = 150 } = {}) {
    if (seed != null) this.seed = Math.max(1, Math.floor(seed * 7919) % 2147483646);
    const v = at && typeof at === 'object' ? { x: at.x, z: at.z, y: at.y ?? this.heightAt(at.x, at.z), r: at.r ?? 120 } : this.vent;
    const P = { ...BLOW, high: high ?? BLOW.high * (0.55 + 0.45 * k), r0: v.r * 0.77 * Math.sqrt(k), slow: BLOW.slow };
    const B = { x: v.x, y: v.y, z: v.z, r: v.r, k, wait, t0: this.t + wait, stop: this.t + wait + lasts * (0.6 + 0.4 * k), P, bombs: [], seed: this._rnd(), puffed: false, gone: false, shocked: false };
    if (v === this.vent) { const head = this.t > this.calmFrom ? B.t0 - 1.5 - this.calmFrom : this.cutAt > 1e8 ? 1e9 : 0; if (head > 0) { this.cutHead = head; this.cutAt = B.t0 - 1.5; } this.calmFrom = B.stop + 6; }          // (its own quiet plume is cut off at the vent, drifts away, and begins again when all is over: see src/eruption-look.js)
    this.blows.push(B); if (this.blows.length > 3) this.blows.shift();
    for (let i = 0; i < bombs; i++) {
      const q = aim[i], a = this._rnd() * 6.2832, d = spread[0] + (spread[1] - spread[0]) * Math.sqrt(this._rnd()); let x = q ? q[0] : v.x + Math.cos(a) * d, z = q ? q[1] : v.z + Math.sin(a) * d;
      this.throwBomb(v, x, z, B.t0 + 0.3 + (q ? 1.2 * this._rnd() : 4.5 * this._rnd() * this._rnd() * 2), { B, blast: q?.[2] ?? blast });
    }
    this.tell('rumble', B); return B;
  }
  // One rock from a vent to a place: how it has to leave to land there, by the height of the ground it falls on. up: how steep (0.9: the tangent of its way out)
  throwBomb(v, x, z, t0, { B = null, blast = 150, r = null, fly = null } = {}) {
    if (this.bombs.length >= BOMBS) return null; const dx = near(x - v.x), dz = near(z - v.z), d = Math.max(60, Math.hypot(dx, dz)), y1 = Math.max(0, this.heightAt(x, z)), drop = y1 - v.y;
    const T = fly ?? clamp(13 + d / 420 + 5 * this._rnd(), 11, 27), b = { x0: v.x, y0: v.y, z0: v.z, vx: dx / T, vz: dz / T, vy: (drop + 0.5 * G * T * T) / T, t0, t1: t0 + T, x1: v.x + dx, y1, z1: v.z + dz, r: r ?? 9 + 13 * this._rnd() ** 2, blast, seed: this._rnd(), fell: false, gone: false, B };
    this.bombs.push(b); B?.bombs.push(b); return b;
  }
  bombAt(b, t = this.t, out = {}) { const s = clamp(t - b.t0, 0, b.t1 - b.t0); out.x = b.x0 + b.vx * s; out.y = b.y0 + b.vy * s - 0.5 * G * s * s; out.z = b.z0 + b.vz * s; return out; }
  falling(within = 1e9, x = 0, z = 0) { return this.bombs.filter(b => !b.fell && this.t > b.t0 - 1 && Math.hypot(near(b.x1 - x), near(b.z1 - z)) < within).sort((a, b) => a.t1 - b.t1); }

  // ---- fire that runs and stands
  fountain({ x, z, y = null, high = 180, wide = 30, secs = 1e9, k = 1 } = {}) { const f = { x, z, y: y ?? Math.max(0, this.heightAt(x, z)), high, wide, k, t0: this.t, t1: this.t + secs, seed: this._rnd(), end() { this.t1 = Math.min(this.t1, 0); } }; f.end = () => { f.t1 = Math.min(f.t1, this.t); }; this.fountains.push(f); this.version++; return f; }
  curtain({ points, high = 250, gaps = [], k = 0 } = {}) { const c = { points, high, gaps, k, t0: this.t, over: false, seed: this._rnd() }; c.end = () => { c.over = true; }; this.curtains.push(c); this.version++; return c; }
  // a column of steam or smoke that stands (the lava running into the sea, a chimney, a wreck of the ground): { x, z, y, high, r0, pale (0.05 black to 0.9 white), k (how much), wind }; stays: over the end of a flight too
  steam(o) { const s = { pale: 0.85, k: 1, high: 420, slow: 26, wind: 11, hold: 16, r0: 60, grow: 0.22, spread: 0.12, heat: 0, stays: false, seed: this._rnd(), t0: this.t, t1: 1e9, life: 70, ...o, y: o.y ?? Math.max(0, this.heightAt(o.x, o.z)) }; s.end = () => { s.t1 = Math.min(s.t1, this.t); }; this.steams.push(s); this.version++; return s; }
  jet({ x, z, wait = 4, high = 600, k = 1, r = 150 } = {}) { const j = { x, z, y: 0, wait, high, k, r, t0: this.t + wait, seed: this._rnd(), swelled: false, blown: false, gone: false }; this.jets.push(j); if (this.jets.length > 12) this.jets.shift(); this.tell('swell', j); return j; }
  // light inside the cloud, no bolt to be seen: { x, y, z } its middle, k how bright
  sheet(x, y, z, k = 0.5) { this.glim = { x, y, z, k, t0: this.t }; }
  bolt(a, b) { const s = { a: { ...a }, b: { ...b }, t0: this.t, seed: this._rnd() }; this.bolts.push(s); if (this.bolts.length > 4) this.bolts.shift(); this.tell('bolt', s); return s; }

  // ---- how deep in it he is
  plumeAt(P, t0, t1, x0, y0, z0, p, life = 240) {          // (0 to 1: 1 in its heart. Its middle is walked along from the vent to its head: it stands up, bends, and lies on the wind)
    const head = Math.min(life, this.t - t0), last = Math.max(0, this.t - t1); if (head <= last) return 0; const dx = near(p.x - x0), dz = near(p.z - z0), dy = p.y - y0; if (dy < -120 || dy > P.high * 1.9) return 0; const W = this.wind; let k = 0;
    for (let i = 0; i <= 22; i++) { const u = i / 22, a = last + (head - last) * u * u, d = driftOf(P, a), w = wideOf(P, a), q = Math.hypot(dx - W.x * d, dy - riseOf(P, a), dz - W.z * d) / w; if (q < 1.05) { k = Math.max(k, smooth(1.05, 0.7, q)); if (k >= 1) break; } }
    return k;
  }
  inside(p) {
    let k = 0; for (const B of this.blows) k = Math.max(k, this.plumeAt(B.P, B.t0, B.stop, B.x, B.y, B.z, p));
    for (const j of this.jets) { const s = this.t - j.t0; if (s > 0 && s < 9) k = Math.max(k, smooth(j.r * 1.25, j.r * 0.7, Math.hypot(near(p.x - j.x), near(p.z - j.z))) * (p.y < j.high * Math.min(1, s / 2.2) * 1.1 ? 1 : 0)); }
    for (const f of this.fountains) if (this.t < f.t1) k = Math.max(k, Math.hypot(near(p.x - f.x), near(p.z - f.z)) < f.wide * 1.3 && p.y < f.y + f.high * 0.95 ? 1 : 0);
    return k;
  }
  // metres of fire over the ground at a place of a curtain; 0 in its gaps and where there is none. along: metres from its beginning
  static lengths(c) { if (c.S) return c.S; const S = [0]; for (let i = 1; i < c.points.length; i++) S.push(S[i - 1] + Math.hypot(c.points[i][0] - c.points[i - 1][0], c.points[i][1] - c.points[i - 1][1])); return c.S = S; }
  wallAt(c, along) { if (c.k <= 0) return 0; let h = c.high * c.k; for (const [s, half] of c.gaps) h *= smooth(half * 0.82, half * 1.12, Math.abs(along - s)); return h; }

  // ---- what it does to whoever is there: a rock that comes down, one that meets somebody on its way, the column, a jet of the sea, a fountain
  _bites(dt) {
    const C = game.combat, P = C?.player; if (!P || this.safe || !game.started) return; const by = this.mine ? null : BY, t = this.t; let k = P.dead ? 0 : this.inside(P.pos);
    if (k > 0.35) { this.burnt += dt; if (this.burnt > 0.25) { this.burnt = 0; C._hurt(5.5 * k * C.level.hit, 'ash'); } } else this.burnt = 0;
    for (const b of this.bombs) {
      if (b.fell || t < b.t0) continue; const q = this.bombAt(b, t, _q), d = Math.hypot(near(P.pos.x - q.x), P.pos.y - q.y, near(P.pos.z - q.z)); if (d < 420 && !b.near && !P.dead) { b.near = true; this.tell('near', b); }
      if (d < b.r * 1.2 + 14 && !b.met && !P.dead) { b.met = true; C._hurt(48 * C.level.hit, 'hit'); }
      for (const e of C.enemies) if (e.alive && !e.site && !e.ship && !b.met && Math.hypot(near(e.pos.x - q.x), e.pos.y - q.y, near(e.pos.z - q.z)) < b.r * 1.2 + 16 * (e.size ?? 1)) { b.met = true; C._hitEnemy(e, 90, 'missile', by); }
    }
    if ((this.passed += dt) > 0.3 && (this.blows.length || this.jets.length)) { this.passed = 0; for (const e of C.enemies) if (e.alive && !e.site && !e.ashproof && !e.fort) { const q = this.inside(e.pos); if (q > 0.45) C._hitEnemy(e, Math.max(30, e.maxHp * 0.34), 'missile', by); } }
  }
  _lands(b) {
    const C = game.combat, P = C?.player; if (!P || this.safe || !game.started) return; const by = this.mine ? null : BY; this._v ??= P.pos.clone(); C.groundBlast?.(this._v.set(b.x1, b.y1 + 2, b.z1), 1.6, b.y1 < 1);
    const d = Math.hypot(near(P.pos.x - b.x1), P.pos.y - b.y1, near(P.pos.z - b.z1)); if (!P.dead && d < b.blast) C._hurt(62 * smooth(b.blast, b.blast * 0.35, d) * C.level.hit, 'hit');
    for (const e of C.enemies) if (e.alive && !e.fort) { const q = Math.hypot(near(e.pos.x - b.x1), (e.pos.y - b.y1) * 0.8, near(e.pos.z - b.z1)); if (q < b.blast) C._hitEnemy(e, 40 + 130 * smooth(b.blast, b.blast * 0.3, q), 'missile', by); }
  }

  update(dt) {
    if (!(dt > 0)) return; this.t += dt; this._bites(dt); const t = this.t; let hot = 0;
    for (const B of this.blows) {
      const s = t - B.t0; if (!B.puffed && s > -1.5) { B.puffed = true; this.tell('puff', B); } if (!B.gone && s >= 0) { B.gone = true; this.tell('blow', B); }
      if (s > 0) hot = Math.max(hot, B.k * Math.exp(-Math.max(0, s - 6) / 9)); else if (s > -B.wait) hot = Math.max(hot, 0.25 * (1 + s / B.wait));
      if (s > 0.8 && t < B.stop + 4 && t > this.nextBolt) { this.nextBolt = t + 0.5 + 2.2 * this._rnd(); const a = this._rnd() * 6.2832, up = 300 + this._rnd() * Math.min(1900, 170 * s), age = -B.P.slow * Math.log(1 - Math.min(0.9, up / B.P.high)), w = wideOf(B.P, age) * 0.95, d = driftOf(B.P, age), c = Math.cos(a), q = Math.sin(a), x = B.x + this.wind.x * d, z = B.z + this.wind.z * d;
        this.bolt({ x: x + c * w, y: B.y + up, z: z + q * w }, { x: x + Math.cos(a + 0.7) * w * 0.9, y: B.y + Math.max(20, up - 500 - 500 * this._rnd()), z: z + Math.sin(a + 0.7) * w * 0.9 }); }
    }
    this.hot = hot;
    for (const b of this.bombs) if (!b.fell && t >= b.t1) { b.fell = true; b.when = t; this._lands(b); this.tell('land', b); }
    for (let i = this.bombs.length - 1; i >= 0; i--) if (t > this.bombs[i].t1 + 16) { this.bombs[i].gone = true; this.bombs.splice(i, 1); }
    for (let i = this.blows.length - 1; i >= 0; i--) if (t > this.blows[i].stop + 72) this.blows.splice(i, 1);
    for (const j of this.jets) if (!j.blown && t >= j.t0) { j.blown = true; this.tell('jet', j); } for (let i = this.jets.length - 1; i >= 0; i--) if (t > this.jets[i].t0 + 34) this.jets.splice(i, 1);
    for (let i = this.fountains.length - 1; i >= 0; i--) if (t > this.fountains[i].t1 + 8) { this.fountains.splice(i, 1); this.version++; }
    for (let i = this.steams.length - 1; i >= 0; i--) if (t > this.steams[i].t1 + this.steams[i].life) { this.steams.splice(i, 1); this.version++; }
    for (let i = this.curtains.length - 1; i >= 0; i--) if (this.curtains[i].over) { this.curtains.splice(i, 1); this.version++; }
    for (let i = this.bolts.length - 1; i >= 0; i--) if (t > this.bolts[i].t0 + 1.5) this.bolts.splice(i, 1);
  }
}
export const VOLCANO = new Volcano();
