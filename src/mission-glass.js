// "Salt and Glass", the twenty-fifth: four aces over the white of the salt lake at noon, and the heat makes two aircraft out of one. Down in the shimmer every one of them
// has a double beside him, box and all. The false one makes no shadow and pulls no dust, no lock comes on it, and close to it is gone; high up over the heat there are no
// doubles. So he looks before he shoots, or brings them up out of it. `Glass` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { Sand, at, foe, me, clamp, rnd } from './mission-sand.js';
import { KINDS } from './weapon-data.js';

const S = at('The Saltglass'), p2 = q => [q.x, q.z];
export const SALTGLASS = {
  id: 'salt-and-glass', name: 'Salt and Glass', place: 'The Saltglass', sky: 'noon', kind: 'dogfight', act: 3, area: 'desert',
  blurb: 'Four aces over the salt. The heat shows you eight.',
  medal: { name: 'Salt and Glass', text: 'Beat the four Auditors over the salt.' },
  checkpoints: true,
  brief: ['a35Brief1', 'v35Brief2', 't35Brief3'],
  expect: 'Low over the salt the heat doubles what flies there. The false one gives no tone and pulls no dust, and it\'s gone when you come close. High up, over the heat, there\'s only one of each.',
  suits: { by: 'turn', text: 'One that turns well: these four are the best the Charter has bought.' },
  lives: 4, par: 240, ranks: { S: 11500, A: 11000, B: 9200, easy: { S: 9200, A: 8700, B: 7300 }, hard: { S: 14000, A: 13400, B: 11300 } },
  hints: { down: 'Climb over the heat, above 900 meters, and they have to come up to you, one of each.' },
  goal: { island: 'The Saltglass', reach: 4000 },
  start: { at: { ...S(3000, 9000), y: 650, toward: S(11000, 7500) } },
  heat: { high: 850, near: 620, off: [260, 380], back: 6 },          // how high over the salt the air shimmers; how near a double is gone; how far beside its original it stands; and seconds until one that was shot at is there again
  calls: { win: 'a35Win2' },
  phases: [
    {
      goal: 'Beat the first two', plan: 'Beat the first two Auditors', mood: null,
      objective: { type: 'job' },
      start: { toast: 'Four marks: two of them are heat', say: 'a35Go' },
      tips: [{ at: 7, say: 'v35Tone' }, { at: 19, toast: 'No dust under it, no tone: only heat' }],
      done: { toast: 'Two of the four are down', say: 'v35Two' }, rest: 4,
    },
    {
      goal: 'Beat the other two', plan: 'Beat the other two, with two doubles each', mood: 'boss',
      objective: { type: 'job' }, at: { ...S(6500, 9500), y: 900, toward: S(12500, 6000) },
      start: { toast: 'Six marks now', say: 'q35Two' },
      tips: [{ at: 11, say: 't35Up' }],
      done: { toast: 'All four are down' }, rest: 4,
    },
    {
      goal: 'The one who signs', plan: 'Beat the one who signs for them: one of him, and four of heat', mood: 'boss',
      objective: { type: 'job' }, at: { ...S(7000, 9000), y: 900, toward: S(12500, 6000) },
      start: { toast: 'Five marks, and one of him', say: 'q35Chief' },
      tips: [{ at: 9, toast: 'Only one of the five pulls dust' }],
      done: { toast: 'The books of the Auditors are closed' },
    },
  ],
  plan: () => ({ centre: [-600, 300], span: 17000, aims: ['Two of them', 'Two more', 'The one who signs'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 4600, name: 'The Saltglass' }, look: { at: [0, 0], d: 1.5, yaw: -25 } }, { t: 0.45, ...foe('ace', 2, 'Two of them', [5200, -2600], [600, -300], 900) }],
    [{ t: 0.05, ...foe('ace', 2, 'And two that aren\'t', [5600, -1500], [1000, 800], 900), look: { at: [2500, -900], d: 1.2, yaw: 30, pitch: 24 } }, { t: 0.5, ...foe('ace', 2, 'Two more', [1500, -6500], [200, -1200], 1000) }],
    [{ t: 0.1, ...me([p2(S(3000, 9000)), [-3000, 600], [-600, -200]], 1400), look: { at: [-2500, 300], d: 1.6, yaw: 60 } }, { t: 0.55, ...foe('ace', 1, 'The one who signs', [6200, 2600], [1800, 700], 1000) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3();
export class Glass extends Sand {
  constructor(...a) { super(...a); this.H = this.m.heat; this.real = []; this.ghosts = []; this.fooled = this.was?.fooled ?? 0; this.ace = null; this.fly = (C, e, dt) => this._drift(e, dt); }
  begin(n) {
    this._clear(); if (n === 2) { this._chief(); return; } const from = n ? [[1500, -6200], [-2600, 5600]] : [[5600, -2400], [5200, 2300]]; if (this.m.again) for (const q of from) { q[0] *= n ? 1 : -0.9; q[1] = -q[1]; }
    from.forEach(([x, z], i) => { const e = this.come(1, 'ace', x, z, 420, { x: 0, z: 0 }, { hold: 8 + 3 * i, tough: n ? 2 : 1.7 })[0]; if (!e) return; e.k = this[`_k${n * 2 + i}`] ??= { ...e.k, name: `Auditor ${['One', 'Two', 'Three', 'Four'][n * 2 + i]}`, tag: 'AUDITOR' }; e.low = 110; this.real.push(e); for (let g = 0; g <= n; g++) this._double(e, g ? -1 : 1, g); });
  }
  // The last of them comes by himself, five abreast: two of heat to either side of him, and he slides along the row
  _chief() { const e = this.come(1, 'ace', 5600, 1800 * (this.m.again ? -1 : 1), 380, { x: 0, z: 0 }, { hold: 9, tough: 3.4 })[0]; if (!e) return; e.k = this._kc ??= { ...e.k, name: 'The Auditor', tag: 'AUDITOR' }; e.low = 110; this.real.push(e); for (const s of [-2, -1, 1, 2]) this._double(e, s, Math.abs(s)); }
  // A double: an enemy to the eye and to the display, and nothing to anything else
  _double(of, side, i) { const e = this.C.spawn(1, { kind: 'ace', bearing: 0, distance: 9000, hold: 999 })[0]; if (!e) return; e.ghost = true; e.score = 0; e.k = this._ghost ??= { ...KINDS.ace, name: 'Auditor', tag: 'AUDITOR', own: this.fly, shy: (C, g) => this._deaf(C, g), evade: false, flareAt: 0, spoof: 0, fire: 0, burner: false }; e.hp = e.maxHp = 1e6; this.ghosts.push({ e, of, side, i, gone: 0, k: 0, seed: Math.random() * 9 }); }
  _deaf(C, e) { if (C.target === e && C.now > (this.deafT ?? 0)) { this.deafT = C.now + 11; this.tell.toast('No tone: that one is only heat', 'info'); this.once('v35Heat', 6, 0.2, 6); } return 0; }
  // beside its original, as the picture in a warm window stands beside the thing: never quite still
  _drift(e, dt) { const g = this.ghosts.find(x => x.e === e); if (!g) return; const r = g.of, P = this.C.player.pos, t = this.t + g.seed; _v.subVectors(r.pos, P); const l = Math.hypot(_v.x, _v.z) || 1, o = g.side * (this.H.off[0] + (this.H.off[1] - this.H.off[0]) * (0.5 + 0.5 * Math.sin(t * 0.31))) * (this.m.again ? 1.35 : 1); e.pos.set(r.pos.x - _v.z / l * o + rnd(1.6), Math.max(this.land(r.pos.x, r.pos.z) + 30, r.pos.y - 26 + 14 * Math.sin(t * 0.7) + rnd(2.4)), r.pos.z + _v.x / l * o + rnd(1.6)); e.vel.copy(r.vel); e.fwd.copy(r.fwd); e.bank = r.bank; e.speed = r.speed; e.dist = e.pos.distanceTo(P); this.C._pose?.(e); void dt; }
  _show(g, on) { const e = g.e, C = this.C; if (e.alive === on) return; e.alive = on; if (on) { this._drift(e, 0); e.hp = 1e6; } else { C._trailsOff?.(e); e.on = false; e.spLock = 0; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } } }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player; let low = 0;
    for (const g of this.ghosts) {
      const r = g.of, e = g.e; if (g.dead) continue; if (!r.alive) { this._show(g, false); g.dead = true; e.ghost = false; continue; }
      if (e.alive && e.hp < 1e6) { this.fooled++; g.gone = this.H.back; this._show(g, false); this.tell.toast('Through it: that one was only heat', 'bad'); this.once('w35Miss', 5, 0.3, 5); continue; }
      if ((g.gone -= dt) > 0) continue; const up = r.pos.y - this.land(r.pos.x, r.pos.z), me = P.pos.y - this.land(P.pos.x, P.pos.z), H = this.H; g.k = clamp(g.k + (up < H.high && me < H.high * 1.5 && !P.dead && r.pos.distanceTo(P.pos) > H.near ? dt : -dt * 4), 0, 1); this._show(g, g.k > 0.5); if (e.alive) low++;
    }
    // the true ones pull the salt up behind them when they are down on it
    if ((this.dustT = (this.dustT ?? 0) - dt) <= 0) { this.dustT = 0.09; for (const e of this.real) if (e.alive && e.pos.distanceToSquared(P.pos) < 36e6) { const g = this.land(e.pos.x, e.pos.z), h = e.pos.y - g; if (h < 420) { _w.copy(e.pos).addScaledVector(e.vel, -0.12).setY(g + 3); C._spawn?.('dust', _w, e.vel.x * 0.06, 5, e.vel.z * 0.06, 2.6, 5, 20 + 16 * (1 - h / 420)); } } }
    const left = this.up(this.real); f.total = n === 2 ? 1 : 2; f.done = this.real.length - left; if (n === 2 && this.real[0]?.hp < this.real[0]?.maxHp * 0.55) this.once('v35Chief', 5, 0.4, 7); f.complete = this.pt > 1 && left === 0;
    if (n === 0 && this.pt > 16 && low === 0) this.once('a35High', 5, 0, 6); if (n === 1 && f.done === 1) this.once('q35One', 6, 1.2, 8); if (n === 0 && f.done === 1) this.once('v35One', 5, 2.4, 8);
  }
  _clear() { for (const g of this.ghosts) { g.e.ghost = false; if (g.e.alive) this.C.remove?.(g.e); } this.ghosts.length = 0; this.real.length = 0; }
  points(put) { const p = this.here(0, 0); if (this.phase < 0) put(p.x, 60, p.z, 'The Saltglass'); }
  rows() { return [['Shot at the heat', this.fooled ? String(this.fooled) : 'Never', Math.max(0, 1000 - 250 * this.fooled)]]; }
  keep() { return { ...super.keep(), fooled: this.fooled }; }
  release() { super.release(); this._clear(); }
}
