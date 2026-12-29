// Seen or not seen over the edge of the trees: the one rule of flying in the Thousand Mouths (act 4), for all ten missions.
//
// The forest stands twenty-five metres high on both banks of every river, and whoever flies between its walls is under its edge: nobody sees him. Over it everybody does: a tower, a patrol, a boat's
// look-out, each as far as his eyes reach and as long as nothing stands between. Seeing takes time: a little over the edge is a warning, high over it is found out in two or three seconds; down again,
// and they lose him. Herons sit on some banks: whoever comes too close to them, low and quick, puts them up, and everybody looks that way.
//
//   this.eyes = new Unseen(this, { eyes: [{ x, z, name: 'Tower', reach: 2600 }], herons: [{ x, z }], ...EDGE's numbers })          (this: the mission's class, src/mission-delta.js, Reed; x and z in metres from the goal)
//   const by = this.eyes.update(dt)       once a frame, in `step`: the eye that has just made him out (then it begins again from nothing after `rest` seconds), or null
//   .m        how sure they are, 0 to 1: Reed shows it as the bar on the readout; .word the word beside it: "Under the trees", "Over the trees", "A tower sees you"
//   .over     metres he is over the tops of the trees there (under 0: below them); .under  true: nobody can see him from afar
//   .by       who sees him just now, or null;  .shy(seconds)  nobody looks for so long;  .off = true: the whole of it is over (no bar)
//   .add(eye), .drop(eye)    an eye may follow somebody: { e: an enemy } goes where he goes and is gone when he is; { on: false } is asleep; `low`: so near (m) it sees him under the edge as well
//   .flock(i)                puts a flock up by hand;  news to the class: `J.herons?.(i)` and `J.warned?.(eye)` (the first moment somebody has him in his eyes)
//   .add(...) with `pace`: how quickly this one makes up his mind, 1 as usual
// Sums only, no page: it runs in Node (tools/mouthsunseen.node.mjs).
import { water, height } from './areas/delta-shape.js';

//   room: so many metres over the tree tops still count as under them (nobody flies to the metre); warn: over that again so many until they see him at their quickest
//   quick, slow: seconds it takes them high over the edge, and just over it (or under it, for eyes that are near: `low`); fade: seconds until they have forgotten him; trees: how high they stand over the water
export const EDGE = { room: 20, warn: 90, quick: 2.6, slow: 9, fade: 4.5, reach: 2600, rest: 8, words: ['Under the trees', 'Over the trees'], trees: 38, near: 135, high: 80, birds: 0.34 };
const PACE = { easy: 0.7, normal: 1, hard: 1.3 }, ROOM = { easy: 10, normal: 0, hard: -6 }, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), W = {};
const lap = v => v - 65536 * Math.round(v / 65536), WAYS = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);

export class Unseen {
  constructor(J, { eyes = [], herons = [], ...o } = {}) {
    this.J = J; this.C = J.C; this.o = { ...EDGE, ...o }; this.o.room += ROOM[J.level] ?? 0; this.pace = PACE[J.level] ?? 1; this.eyes = []; this.m = 0; this.by = null; this.over = 0; this.under = true; this.word = this.o.words[0]; this.off = false; this.rest = 3; this.askT = 0; this.told = 0; this.count = 0; this.upT = 0;
    for (const e of eyes) this.add(e); this.herons = herons.map(h => ({ ...h, up: false })); this.sat = false;
  }
  add(e) { const q = { reach: this.o.reach, h: 32, low: 0, name: 'Tower', on: true, clear: false, d: 1e9, y: null, wx: 0, wz: 0, ...e }; this.eyes.push(q); return q; }
  drop(e) { const i = this.eyes.indexOf(e); if (i >= 0) this.eyes.splice(i, 1); }
  shy(s) { this.rest = Math.max(this.rest, s); this.m = 0; }
  // The tops of the trees where he is: over a river (and over the sea near the shore) what stands on its banks, over the forest the forest itself; between stones (`stones`) what stands round him on most sides
  edge(p) {
    const mid = this.J.mid ?? [0, 0], x = lap(p.x - this.J.goal.x + mid[0]), z = lap(p.z - this.J.goal.z + mid[1]), h = Math.max(0, height(x, z)), wet = water(x, z, W); let top = h; if (wet > 0 || h < 0.5) top = this.river = h + this.o.trees; else if (wet > -60) top = Math.max(h, this.river ?? 0);          // (on the bank itself: as high as beside it)
    if (this.o.stones) { const a = this._a ??= new Float32Array(8); for (let i = 0; i < 8; i++) { let m = -99; for (const d of [140, 260, 400, 560]) m = Math.max(m, height(x + WAYS[i][0] * d, z + WAYS[i][1] * d)); a[i] = m; } a.sort(); top = Math.max(top, a[8 - this.o.stones]); }      // (so many of eight sides stand higher)
    return top;
  }
  update(dt) {
    const J = this.J, C = this.C, P = C.player, o = this.o; if (this.off) return null;
    if (!this.sat) { this.sat = true; const S = J.thing?.('herons'); if (S && this.herons.length) S.sit?.(this.herons.map(h => ({ x: h.x + (J.mid?.[0] ?? 0), z: h.z + (J.mid?.[1] ?? 0) }))); }
    const ask = (this.askT -= dt) <= 0; if (ask) { this.askT = 0.2; this.top = this.edge(P.pos); } this.over = P.pos.y - (this.top ?? 0); this.under = this.over < o.room; this.upT = this.under ? 0 : this.upT + dt;
    let most = 0, by = null, near = 1e9;
    for (let i = this.eyes.length - 1; i >= 0; i--) {
      const q = this.eyes[i]; if (q.e) { if (!q.e.alive || q.e.mood === 'home') { this.eyes.splice(i, 1); continue; } q.wx = q.e.pos.x; q.wz = q.e.pos.z; q.y = q.e.pos.y; }
      else { if (q.y == null || ask) { const w = J.here(q.x, q.z, 0, C._eyeAt ??= P.pos.clone()); q.wx = w.x; q.wz = w.z; if (q.y == null) q.y = J.land(w.x, w.z) + q.h; } }
      if (!q.on) { q.clear = false; continue; } const d = q.d = Math.hypot(q.wx - P.pos.x, q.wz - P.pos.z), out = this.under ? q.low : q.reach; if (d < near) near = d;
      if (d > out) { q.clear = false; continue; } if (ask) { const a = this._from ??= P.pos.clone(); a.set(q.wx, q.y + 3, q.wz); q.clear = !C.landBetween?.(a, P.pos); } if (!q.clear) continue;
      const w = this.under ? (1 + 0.8 * (1 - d / q.low)) / o.slow : clamp(0.28 + 0.72 * (this.over - o.room) / o.warn, 0.28, 1) * (1 + 0.5 * (1 - d / q.reach)) / o.quick * (q.pace ?? 1); if (w > most) { most = w; by = q; }
    }
    this.near = near; let birds = null;
    for (let i = 0; i < this.herons.length; i++) { const h = this.herons[i]; if (h.up || P.dead) continue; const w = J.here(h.x, h.z, 0, this._h ??= P.pos.clone()); if (Math.hypot(w.x - P.pos.x, w.z - P.pos.z) < (h.r ?? o.near) && P.pos.y - Math.max(0, height(lap(P.pos.x - J.goal.x + (J.mid?.[0] ?? 0)), lap(P.pos.z - J.goal.z + (J.mid?.[1] ?? 0)))) < o.high) { this.flock(i); birds = h; } }
    if ((this.rest -= dt) > 0 || P.dead) { this.by = null; this.m = Math.max(0, this.m - dt / o.fade); if (P.dead) this.rest = Math.max(this.rest, 6); this._say(null); return null; }
    if (birds && near < o.reach * 1.6) { this.m = Math.min(0.96, this.m + o.birds); }          // (birds alone never give him away: they make everybody look)
    const was = this.by; this.by = by; if (by && !was && this.C.now > this.told) { this.told = this.C.now + 9; J.warned?.(by); this.J.tell.toast(this.under ? `${by.name}: keep clear of it` : `${by.name} sees you: get down`, 'bad'); }
    if (!by) { this.m = Math.max(0, this.m - dt / o.fade); this._say(null); return null; }
    const m0 = this.m; this.m += most * this.pace * dt; if (Math.floor(this.m * 5) > Math.floor(m0 * 5)) this.J.tell.beep?.(520 + 420 * this.m, 0.06, 0.1); this._say(by);
    if (this.m < 1) return null; this.m = 0; this.rest = o.rest; this.count++; this.by = null; J.tell.beep?.(196, 0.4, 0.16, 'sawtooth'); return by;
  }
  flock(i) { const h = this.herons[i]; if (!h || h.up) return; h.up = true; this.J.thing?.('herons')?.rise?.(i); if (!this.birdsTold) { this.birdsTold = true; this.J.tell.toast('Herons: now everybody looks', 'bad'); } this.J.herons?.(i); }
  _say(by) { this.word = by ? (by.say ?? `${by.name} sees you`) : this.o.words[this.under ? 0 : 1]; }
  release() { if (this.sat && this.herons.length) this.J.thing?.('herons')?.gone?.(); }
}
