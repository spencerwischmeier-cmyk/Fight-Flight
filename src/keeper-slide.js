// A mountainside that comes down: what the Stairkeeper's great shell does to whoever flies under a wall (and to the line, in "The Last Train Down"). It finds its own way by the ground's heights: up from where he is to where the shell strikes,
// and down from there into the valley and out over its floor. Rock first, then the snow: a front that runs down it at 170 m/s, a wall of white over it, and an air full of snow for half a minute after.
//   mountain(x, z, { from: [x, y, z] (where the shell came from), wide: 300, wait: 0 (seconds until it strikes), hurts: true })          x, z: the world's metres of where it strikes. -> a Slide: { t, front (metres run), long, done, over(x, z), within(p) }
//   Slide.above(C, p) -> the place on the wall over p that a shell would have to strike for all of it to come down on him, or null where there is no wall
// The clouds are those of the north (src/north-white.js), drawn by the same two draws. No page is needed: in Node it runs and hurts, and nothing is drawn.
import * as THREE from 'three';
import { game, on } from './game.js';
import { readyFalls, drawFalls, hideFalls } from './north-white.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, STEP = 40, EYE = 45, _c = new THREE.Vector3();
export const HIGH = 190, POURS = 0.55;          // metres over it: whoever is higher is safe. (Over a cliff it does not follow the rock: it pours out and comes down no steeper than this)
const live = []; let shown = false;
const falls = () => { const F = game.jet?.scene?.add && globalThis.document ? readyFalls() : null; if (F) F.live ||= 1; return F; };          // (live: it counts only what its own slides throw, and would go to sleep over ours)
const hear = (name, pos, gain = 1, ref = 5000, more) => { try { return game.sound?.play?.(name, { pos, gain, ref, lag: 0, ...more }) ?? null; } catch (e) { return null; } };
// which way it goes down there, and how steeply: [east, south, metres for each metre]
const lean = (G, x, z, o) => { const a = (G(x - EYE, z) - G(x + EYE, z)) / (2 * EYE), b = (G(x, z - EYE) - G(x, z + EYE)) / (2 * EYE), l = Math.hypot(a, b) || 1e-6; o[0] = a / l; o[1] = b / l; o[2] = l; return o; }, _o = [0, 0, 0];

export class Slide {
  constructor(C, x, z, o = {}) {
    this.C = C; this.G = (a, b) => Math.max(0, C.ground?.(a, b) ?? 0); this.wide = (o.wide ?? 300) / 2; this.t = -(o.wait ?? 0); this.front = 0; this.hurts = o.hurts !== false; this.hit = o.hit ?? null; this.struck = false; this.done = false; this.n = 0; this.from = o.from ?? null; this.share = o.share ?? 64;
    // down the wall the way a ball would go, but with some of the way it already has; over the floor of the valley it runs on until it has lost what it brought
    const P = this.P = [[x, this.G(x, z), z]]; let dx = 0, dz = 0, v = 0; for (let i = 0; i < 60; i++) { const p = P[i]; lean(this.G, p[0], p[2], _o); const k = i ? clamp(_o[2] * 0.7, 0.04, 0.34) : 1; dx += (_o[0] - dx) * k; dz += (_o[1] - dz) * k; const l = Math.hypot(dx, dz) || 1, nx = p[0] + dx / l * STEP, nz = p[2] + dz / l * STEP, y = this.G(nx, nz); v = Math.min(300, v + (p[1] - y) - 9); if (v < 0 && i > 5) break; P.push([nx, y, nz]); }
    for (let n = 0; n < 6; n++) for (let i = 1; i < P.length - 1; i++) for (const q of [0, 2]) P[i][q] = 0.25 * P[i - 1][q] + 0.5 * P[i][q] + 0.25 * P[i + 1][q]; for (const p of P) p[1] = this.G(p[0], p[2]);          // (no sharper bends than so much snow can make)
    this.D = P.map((_, i) => { const a = P[Math.max(0, i - 7)], b = P[Math.min(P.length - 1, i + 7)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; });          // (which way it goes on the whole, at each step)
    this.long = (P.length - 1) * STEP; let top = P[0][1] + 40; for (const p of P) { top = Math.max(p[1] + 40, top - POURS * STEP); p.push(top); }          // (the fourth: how high the snow is there)
  }
  // Up the wall from under him to where it would have to be struck: at least 160 m over him, at most a kilometre away
  static above(C, p, lead = null) {
    const G = (a, b) => Math.max(0, C.ground?.(a, b) ?? 0); let x = p.x + (lead?.x ?? 0), z = p.z + (lead?.z ?? 0), best = null; const y0 = p.y;
    for (let r = 0; r < 26; r++) { lean(G, x, z, _o); if (_o[2] < 0.10) { let a0 = -1, h0 = G(x, z) + 30; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, h = G(x + Math.sin(a) * 240, z + Math.cos(a) * 240); if (h > h0) { h0 = h; a0 = a; } } if (a0 < 0) break; x += Math.sin(a0) * 60; z += Math.cos(a0) * 60; } else { x -= _o[0] * STEP; z -= _o[1] * STEP; } const y = G(x, z); if (Math.hypot(x - p.x, z - p.z) > 1200) break; if (y > y0 + 160 && _o[2] > 0.25) best = [x, y, z]; if (y > y0 + 420) break; }
    return best;
  }
  // where a point is on its way: how far along (metres) and how far to the side; the ground of the way there
  along(x, z, o = this._a ??= { s: 0, side: 0, y: 0 }) { let d0 = 1e18; const P = this.P; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], ux = b[0] - a[0], uz = b[2] - a[2], k = clamp(((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz)), dx = x - a[0] - ux * k, dz = z - a[2] - uz * k, d = dx * dx + dz * dz; if (d < d0) { d0 = d; o.s = (i + k) * STEP; o.y = a[3] + (b[3] - a[3]) * k; } } o.side = Math.sqrt(d0); return o; }
  half(s) { return this.wide * (0.62 + 0.55 * clamp(s / 900)); }
  over(x, z) { const q = this.along(x, z); return q.side < this.half(q.s); }
  // is this place in it, or in what is still to come down?
  within(p) { const q = this.along(p.x, p.z); return !this.done && q.side < this.half(q.s) && p.y < q.y + HIGH && q.s > this.front - 420; }
  step(dt) {
    if (this.done) return; const was = this.t, t = this.t += dt, C = this.C; if (t < 0) return; const F = falls(), P = this.P;
    if (was <= 0) {          // it strikes: a flash on the wall, a black flower of rock, and the crack that comes a breath later
      this.at(0, _c); _c.y += 20; C.explode?.(_c, 9); C._spawn?.('flash', _c, 0, 0, 0, 0.35, 90, 320); for (let i = 0; i < 16; i++) C._spawn?.('smoke', _c, rnd(46), 20 + 50 * Math.random(), rnd(46), 4 + 2 * Math.random(), 40, 190); for (let i = 0; i < 5; i++) C._spawn?.('fire', _c, rnd(40), 30 * Math.random(), rnd(40), 1.4, 50, 150);
      if (!hear('keeperSlide', _c, 1.4, 8000)) { hear('bigBoom', _c, 1.4, 7000, { rate: 0.7 }); hear('thunderNear', _c, 1, 6000, { rate: 0.6 }); } game.rig?.knock?.(0.02 * clamp(1.6 - _c.distanceTo(C.player.pos) / 2500, 0.15, 1)); game.haptics?.pulse?.(1, 0.6, 700);
      if (F) { this._dirs(0); for (let i = 0; i < 30; i++) F.block(_c.x + rnd(this.wide * 0.8), _c.y + 30 * Math.random(), _c.z + rnd(this.wide * 0.8), this.dx * (20 + 26 * Math.random()) + rnd(16), 8 * Math.random(), this.dz * (20 + 26 * Math.random()) + rnd(16), 6 + 17 * Math.random() ** 2); }
    }
    const v = Math.min(175, 70 + 60 * t); this.front = Math.min(this.long + 200, this.front + v * dt); const f = Math.min(this.front, this.long);
    // the front: heads of it thrown on down the wall one after another, each left behind by the next
    if (F) while (this.n * 27 < f && this.front < this.long + 1) { const s = this.n++ * 27, k = clamp(s / 700); this._dirs(s); this.at(s, _c); const w = this.half(s); for (let i = 0; i < 3; i++) { const u = rnd(w * 0.85), x = _c.x - this.dz * u, z = _c.z + this.dx * u, y = this.G(x, z), top = this.topAt(s); F.puff(x, i === 0 ? top - 10 + 30 * Math.random() : y + 18 + 24 * k + Math.random() * Math.max(0, top - y - 40), z, this.dx * v * 0.62, -v * 0.62 * Math.max(0, this.fall) * 0.9 + 6, this.dz * v * 0.62, 5.4 + 3.4 * Math.random(), 46 + 14 * k, 118 + 60 * k + 30 * Math.random(), 1, 0.62); } if (this.n % 7 === 0) hear('thunderFar', _c, 0.8, 4000, { rate: 0.55 + 0.2 * Math.random() }); }
    if (F && !this.stood && f >= this.long) { this.stood = true; this._dirs(this.long); this.at(this.long, _c); for (let i = 0; i < 16; i++) { const a = (i / 15 - 0.5) * 2.6, c = Math.cos(a), s = Math.sin(a), u = 40 + 50 * Math.random(); F.puff(_c.x + rnd(this.wide), this.G(_c.x, _c.z) + 24, _c.z + rnd(this.wide), (this.dx * c - this.dz * s) * u, 14 + 12 * Math.random(), (this.dz * c + this.dx * s) * u, 13 + 8 * Math.random(), 60, 190 + 60 * Math.random(), 0.9, 0.36); } }
    // whoever is in it as the front goes by
    const p = C.player; if (this.hurts && !this.struck && p && !p.dead) { const q = this.along(p.pos.x, p.pos.z); if (q.side < this.half(q.s) && q.s < this.front && q.s > this.front - 330 && p.pos.y < q.y + HIGH) { this.struck = true; game.rig?.hit?.(0.06); hear('strikeNear', null, 1); if (this.hit) this.hit(this.share); else if (!(p.invuln > 0)) C._hurt(this.share, 'hit'); } }
    if (this.front >= this.long + 200) this.done = true;
  }
  // Before it is struck the wall tells it itself: dust off its upper edge and the first stones, more and more of them (k: 0 to 1 of the time that is left has gone)
  stirs(k, dt) {
    if ((this.stirT = (this.stirT ?? 0) - dt) > 0) return; this.stirT = 0.17 - 0.11 * k; const F = falls(); if (!F) return; shown = true; const s = Math.random() * 90, u = rnd(this.half(0) * 0.85); this._dirs(s); this.at(s, _c); const x = _c.x - this.dz * u, z = _c.z + this.dx * u, y = this.G(x, z), d = clamp(this.fall, 0.2, 1.5), v = 16 + 30 * k;
    F.puff(x, y + 6, z, this.dx * v, -v * d * 0.8 + 5, this.dz * v, 2.6 + 1.6 * Math.random(), 9 + 8 * k, 34 + 42 * k, 0.75, 0.35); if (Math.random() < 0.3 + 0.6 * k) F.block(x, y + 5, z, this.dx * v * 1.2 + rnd(7), 5 * Math.random(), this.dz * v * 1.2 + rnd(7), 2.5 + 7 * k * Math.random());
  }
  // ... and then the snow tears all along the top, from the middle to both sides
  cracks() {
    if (this.torn) return; this.torn = true; const F = falls(); this.at(0, _c); if (!hear('rockFall', _c, 1.3, 6000)) hear('thunderNear', _c, 0.6, 5000, { rate: 1.3 }); if (!F) return; shown = true; this._dirs(0); const w = this.half(0);
    for (let i = 0; i < 15; i++) { const u = (i / 14 * 2 - 1) * w, x = _c.x - this.dz * u, z = _c.z + this.dx * u, y = this.G(x, z); F.puff(x, y + 8, z, this.dx * 20, 13 + 7 * Math.random(), this.dz * 20, 3.4 + Math.random(), 13, 62 + 26 * Math.random(), 1, 0.7); if (i % 2) F.block(x, y + 6, z, this.dx * 18 + rnd(8), 9 * Math.random(), this.dz * 18 + rnd(8), 5 + 8 * Math.random()); }
  }
  at(s, out) { const i = Math.min(this.P.length - 2, Math.floor(s / STEP)), k = clamp(s / STEP - i), a = this.P[i], b = this.P[i + 1]; return out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); }
  topAt(s) { const i = Math.min(this.P.length - 2, Math.floor(s / STEP)), k = clamp(s / STEP - i); return this.P[i][3] + (this.P[i + 1][3] - this.P[i][3]) * k; }
  _dirs(s) { const i = Math.min(this.P.length - 2, Math.floor(s / STEP)), a = this.P[i], b = this.P[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; this.dx = this.D[i][0]; this.dz = this.D[i][1]; this.fall = (a[1] - b[1]) / l; }
  shift(v) { for (const p of this.P) { p[0] += v.x; p[1] += v.y; p[2] += v.z; p[3] += v.y; } }
}
export function mountain(x, z, o = {}) { const C = o.C ?? game.combat, s = new Slide(C, x, z, o); live.push(s); shown = true; return s; }
export const slides = live, readySlides = () => { if (game.jet?.scene?.add && globalThis.document) readyFalls(); };          // (its picture is fetched as a briefing is read, or the first snow would fall unseen)
export const clearSlides = () => { live.length = 0; if (shown && globalThis.document) hideFalls(); shown = false; };
// (a little snow that lets go by itself, off a wall near (x, z): what comes before it is seen)
export function sheds(x, z, k = 1) { const G = game.combat?.ground, F = G && falls(); if (!F) return; shown = true; for (let i = 0; i < 8; i++) { lean((a, b) => Math.max(0, G(a, b) ?? 0), x, z, _o); if (_o[2] > 0.55) break; const a = i * 2.4, r = 60 + 45 * i; x += Math.sin(a) * r; z += Math.cos(a) * r; } if (_o[2] < 0.35) return; const y = G(x, z), dx = _o[0], dz = _o[1];          // (it looks round for a place that is steep enough)
  for (let i = 0; i < 5; i++) { const u = rnd(70 * k); F.puff(x - dz * u, y + 14, z + dx * u, dx * (34 + 20 * i), -(30 + 16 * i) * _o[2], dz * (34 + 20 * i), 4.5 + 3 * Math.random(), 18 * k, (56 + 34 * Math.random()) * k, 0.9, 0.42); } }
export const breathOf = (x, y, z, r) => { const F = falls(); if (F) { shown = true; F.breath(x, y, z, r); } };
export const cloud = (...a) => { const F = falls(); if (F) { shown = true; F.puff(...a); } };
on('tick', dt => { for (let i = live.length - 1; i >= 0; i--) { live[i].step(dt); if (live[i].done) live.splice(i, 1); } });
on('frame', () => { if (shown) drawFalls(); });
on('mission:start', clearSlides); on('end', clearSlides);
