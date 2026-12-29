// "The Red Stair", the twenty-fourth: up the great canyon from its mouth to its head, below the rim, to the radar on Cairn Ridge that has seen every flight so far.
// A low run (src/mission-low.js) with walls, and somebody to follow: Tamarisk Lead flew it first thirty years ago, and goes ahead of him in her old aircraft as far as the arch,
// round every bend, telling him what comes. Past the arch he is alone, with two helicopters. The marks lie where the canyon really lies (`valley` in src/mission-sand.js).
// `Stair` runs what the rules of a low run do not. No page in it: it runs in Node.
import * as THREE from 'three';
import { Sand, at, foe, pal, me, clamp } from './mission-sand.js';
import { Tamarisk } from './tamarisk.js';

const S = at('The Red Stair'), p2 = q => [q.x, q.z];
export const STAIR = [[-9500, 6500], [-6500, 3000], [-3200, 1200], [-1200, -1800], [2200, -3000], [4200, -5800], [6800, -7600]].map(q => p2(S(...q)));          // the canyon's line, metres from the mission's goal
const ARCH = STAIR[3], HEAD = STAIR[6], RIDGE = S(-2000, -9500), TAMAR = S(-11500, -9500);
const via = STAIR.slice(0, 6).map(([x, z], i) => ({ x, z, near: 420, name: i === 0 ? 'The mouth' : i === 3 ? 'The arch' : 'The canyon' }));
export const REDSTAIR = {
  id: 'red-stair', name: 'The Red Stair', place: 'The Red Stair', sky: 'overcast', kind: 'low run', act: 3, area: 'desert',
  blurb: 'Up the canyon, under the rim, to the radar that sees everything.',
  medal: { name: 'The Red Stair', text: 'Fly the canyon to its head and blind Cairn Ridge.' },
  checkpoints: true,
  brief: ['a34Brief1', 't34Brief2', 'v34Brief3'],
  expect: 'Stay below the rim and no radar sees you. Follow the old aircraft: she knows the bends. She turns off at the arch. After that there are two helicopters, and the last bend is the tightest.',
  suits: { by: 'turn', text: 'One that turns well does best between the walls.' },
  lives: 5, par: 200, ranks: { S: 6550, A: 6000, B: 4800, easy: { S: 5250, A: 4900, B: 3800 }, hard: { S: 8150, A: 7400, B: 5600 } }, worth: { radar: 900, gun: 350, missile: 450 },
  hints: { down: 'Slow down for the bends: the brake turns you tighter. Keep Tamarisk in the middle of the picture as far as the arch.' },
  goal: { island: 'The Red Stair', reach: 2600 },
  start: { at: { ...S(-13200, 8900), y: 260, toward: S(-9500, 6500) } },
  low: { chase: { n: 2, kind: 'fighter', distance: 6000, height: 1500, hold: 9, bearings: [150, -150], most: 2 }, beam: { high: 230, reach: 1500 } },
  gorge: true,
  calls: { seen: 'a34Seen', high: 'a34High', win: 'a34Win' },
  phases: [
    {
      goal: 'Up the canyon', plan: 'Up the Red Stair, below the rim',
      objective: { type: 'reach', within: 800 }, to: { x: HEAD[0], z: HEAD[1], y: 220, name: 'The head' }, via,
      groups: [
        { sites: [{ kind: 'radar', ...S(-7317, 5336), post: 'mouth' }, { kind: 'gun', ...S(-8700, 4150), post: 'mouth' }, { kind: 'radar', ...S(-1410, 227), post: 'bend' }, { kind: 'missile', ...S(-2990, -827), post: 'bend' }, { kind: 'radar', ...S(3973, -3848), post: 'head' }, { kind: 'gun', ...S(2427, -4952), post: 'head' }, { kind: 'radar', ...RIDGE, post: 'cairn' }, { kind: 'gun', ...S(-1450, -8950), post: 'cairn' }, { kind: 'gun', ...S(-2650, -9950), post: 'cairn' }, { kind: 'missile', ...S(-2250, -8500), post: 'cairn' }] },
        { n: 2, at: 40, job: true, kind: 'heli' },
      ],
      start: { toast: 'The canyon: go in below the rim', say: 'a34Go' },
      tips: [{ at: 6, say: 't34Follow' }],
      done: { toast: 'The head of it. Left, over the top', say: 'a34Head' }, rest: 0,
    },
    {
      goal: 'Blind Cairn Ridge', plan: 'Knock out the radar on Cairn Ridge', mood: 'boss', wake: true,
      objective: { type: 'job' }, to: { x: RIDGE.x, z: RIDGE.z, y: 900, name: 'Cairn Ridge' }, at: { x: HEAD[0] + 1500, y: 900, z: HEAD[1] - 900, toward: RIDGE },
      groups: [{ n: 2, at: 4, kind: 'fighter', bearing: -60, distance: 7000, height: 2300, hold: 9 }],
      tips: [{ at: 3, toast: 'On the top: come down on it' }],
      done: { toast: 'Cairn Ridge is blind', say: 'a34Blind' }, rest: 0,
    },
    {
      goal: 'Out to Fort Tamar', plan: 'Get out over Fort Tamar', mood: 'boss', wake: true,
      objective: { type: 'reach', within: 2200, least: 23 }, to: { x: TAMAR.x, z: TAMAR.z, y: 120, name: 'Fort Tamar' }, at: { x: RIDGE.x - 900, y: 1500, z: RIDGE.z, toward: TAMAR },
      tips: [{ at: 4.5, say: 'q34Blind' }, { at: 12, say: 't34Tea' }],
    },
  ],
  plan: () => ({ centre: [-2000, 800], span: 26600, aims: ['The canyon|The arch', 'Cairn Ridge', 'Fort Tamar'], lines: [
    [{ t: 0, side: 'goal', dome: { at: p2(RIDGE), r: 5200, name: 'Cairn Ridge' }, look: { at: p2(RIDGE), d: 1.6, yaw: -20, pitch: 30 } }],
    [{ t: 0.05, ...me([p2(S(-13200, 8900)), ...STAIR], 200, {}), draws: 8, look: { at: STAIR[2], d: 2, yaw: 30, pitch: 36 } }, { t: 0.1, note: 'The canyon', at: STAIR[1], h: 700 }, { t: 0.55, side: 'goal', ring: { at: ARCH, r: 500, name: 'The arch' }, look: { at: ARCH, d: 1.1, yaw: 60, pitch: 26 } }],
    [{ t: 0.1, ...me([HEAD, p2(RIDGE), p2(TAMAR)], 900), look: { at: p2(RIDGE), d: 1.8, yaw: -40 } }, { t: 0.5, side: 'goal', ring: { at: p2(TAMAR), r: 1200, name: 'Fort Tamar' } }],
  ] }),
};
void foe; void pal; void clamp;

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), AHEAD = 620;          // (how far in front of him she keeps, m)
export class Stair extends Sand {
  constructor(...a) {
    super(...a); this.plain = true; this.line = this.valley(STAIR); this.run = [0]; for (let i = 1; i < this.line.length; i++) this.run.push(this.run[i - 1] + Math.hypot(this.line[i][0] - this.line[i - 1][0], this.line[i][1] - this.line[i - 1][1]));
    // the marks, on the canyon's own middle: the mouth, every bend, the arch
    const at0 = p => { let b = 0, bd = 1e9; this.line.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = i; } }); return b; }; this.archS = this.run[at0(ARCH)];
    const V = this.m.phases[0].via; V.length = 0; const last = this.run.at(-1); for (let s = 60; s < last - 900; s += 1150) { const p = this._at(s, [0, 0]); V.push({ x: p[0], z: p[1], y: 150, near: 430, name: s < 100 ? 'The mouth' : Math.abs(s - this.archS) < 576 ? 'The arch' : 'The canyon' }); }
    const k = V.findIndex(q => q.name === 'The arch'); if (k >= 0) { const p = this._at(this.archS, [0, 0]); V[k].x = p[0]; V[k].z = p[1]; V[k].near = 260; }
    this.lead = null; this.friends = new Tamarisk(this, { n: 1, hp: 2000 }); this.under = !!this.was?.under; this.s = 0; this.mine0 = 0;
  }
  _at(s, out) { const R = this.run, L = this.line; let i = 1; while (i < L.length - 1 && s > R[i]) i++; const u = (s - R[i - 1]) / (R[i] - R[i - 1] || 1); out[0] = L[i - 1][0] + (L[i][0] - L[i - 1][0]) * u; out[1] = L[i - 1][1] + (L[i][1] - L[i - 1][1]) * u; return out; }
  // how far up the canyon he is: the nearest of the line's points not far from the last
  _along() { const P = this.C.player.pos; let b = this.near0 ?? 0, bd = 1e12; for (let i = Math.max(0, b - 6); i < Math.min(this.line.length, b + 14); i++) { this.here(this.line[i][0], this.line[i][1], 0, _v); const d = (P.x - _v.x) ** 2 + (P.z - _v.z) ** 2; if (d < bd) { bd = d; b = i; } } this.near0 = b; this.off = Math.sqrt(bd); return this.run[b]; }
  begin(n) {
    if (n === 0) { const p = this._at(0, [0, 0]); this.friends.call(p[0] - 900, p[1] + 700, 160, { x: p[0], z: p[1] }); this.s = -400; this.v = 190; for (const f of this.friends.list) f.pilot = (x, dt) => this._show(x, dt); }
    if (n === 1) { this.friends.release(); for (const f of this.C.friends) if (f.alive && f.name === 'Tamarisk Lead') this.C.removeFriend?.(f); }
    if (n === 2) { const q = this.friends = new Tamarisk(this, { n: 3, hp: 900 }); q.call(TAMAR.x + 900, TAMAR.z + 400, 240, TAMAR); q.round(TAMAR.x, TAMAR.z, 900, 220); }
  }
  send() { // two helicopters past the arch, up and down between two bends
    const more = this.m.again ? -1100 : 0, path = [this.archS + 2600 + more, this.archS + 3600, this.archS + 4600, this.archS + 3600].map(s => { const p = this._at(s, [0, 0]), q = this.here(p[0], p[1]); return { x: q.x, z: q.z }; }); return this.C.spawnHelis?.({ n: this.m.again ? 3 : 2, x: path[0].x, z: path[0].z, path, high: 110, hold: 5 })?.length ?? 2;
  }
  // She flies the line itself: round every bend, on her wingtip, so far ahead of him; if he is late she waits, if he is quick she is flat out
  _show(f, dt) {
    const C = this.C; f.dist = f.pos.distanceTo(C.player.pos); f.state = 'transit'; f.target = null;
    if (this.gone) { _v.copy(f.pos).addScaledVector(f.fwd, 900); _v.y += 700; _v.x += f.fwd.z * -500; _v.z += f.fwd.x * 500; C._fly(f, _v, 0.5, 170, dt); C._wear(f); if (f.dist > 5000 && this.gone > 12) this.friends.home(); this.gone += dt; return; }
    const want = this.mine0 + AHEAD - this.s; this.v += clamp(clamp(150 + want * 0.22, 105, 330) - this.v, -40 * dt, 40 * dt); this.s += this.v * dt;
    const p = this._at(Math.max(0, this.s), this._p ??= [0, 0]), q = this._at(Math.max(0, this.s) + 130, this._q ??= [0, 0]); let x = p[0], z = p[1], dx = q[0] - p[0], dz = q[1] - p[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (this.s < 0) { x += dx * this.s; z += dz * this.s; }
    this.here(x, z, 0, _v); let top = 0; for (const u of [0, 120, 260]) top = Math.max(top, this.land(_v.x + dx * u, _v.z + dz * u)); this.floor = this.floor == null ? top : this.floor + clamp(top - this.floor, -30 * dt, 45 * dt); _v.y = this.floor + 85 + 6 * Math.sin(this.t * 0.8);
    _w.subVectors(_v, f.pos); const h = Math.atan2(-dx, -dz), turn = this.h0 == null ? 0 : Math.atan2(Math.sin(h - this.h0), Math.cos(h - this.h0)) / Math.max(dt, 1e-3); this.h0 = h; f.pos.copy(_v); f.fwd.set(dx, clamp(_w.y / Math.max(this.v * dt, 0.1), -0.3, 0.3), dz).normalize(); f.speed = this.v; f.vel.copy(f.fwd).multiplyScalar(this.v); f.bank += (clamp(-turn * 2.6, -1.25, 1.25) - f.bank) * Math.min(1, dt * 2.5); C._pose?.(f); C._wear(f);
  }
  step(dt, n, run) {
    const f = this.facts, P = this.C.player;
    if (n === 0) {
      const was = this.mine0; this.mine0 = this._along(); const s = this.mine0, a = this.archS; if (P.dead) return;
      if (s > a - 5200) this.once('t34Bottle', 6, 0, 7); if (s > a - 2300) this.once('t34Arch', 6, 0, 7);
      if (this.s > a + 150 && !this.gone) { this.gone = 0.01; this.once('t34Alone', 6, 1, 9); }
      if (was < a && s >= a && !this.under && this.off < 260) { const h = P.pos.y - this.land(P.pos.x, P.pos.z); if (h < 170) { this.under = true; this.tell.toast('Under the arch', 'good'); this.once('w34Arch', 5, 0.4, 5); } }
      if (s > a + 1900) this.once('v34Heli', 6, 0, 12); void run;
    } else if (n === 1) {
      const T = this.tell.targets?.() ?? [], R = this.here(RIDGE.x, RIDGE.z, 0, _v); let left = 0; for (const e of T) if (e.alive && e.kind === 'radar' && Math.hypot(e.pos.x - R.x, e.pos.z - R.z) < 1500) { left++; if (!this.hard) { this.hard = true; e.hp = e.maxHp = e.maxHp * 1.6; } }
      f.total = 1; f.done = 1 - Math.min(1, left); f.far = left ? Math.max(0, this.far(R) - 400) : 0; f.complete = this.pt > 0.5 && left === 0; if (this.pt > 4) this.once('v34See', 5, 0, 7);
    }
  }
  has(f) { return this.friends.has(f); } shot() {}
  rows() { return this.under ? [['Under the arch', 'Yes', 600]] : []; }
  keep() { return { ...super.keep(), under: this.under }; }
  release() { super.release(); this.friends.release(); }
}
