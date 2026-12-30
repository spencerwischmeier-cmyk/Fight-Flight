// "Window Cleaners", the sixty-second. Hard blue noon, glass. Iron climbers as big as a bus, on eight legs, walk up the walls of twelve towers; whoever gets to the roof plants a needle there. A missile can't tell one from the glass it hangs on: the gun, and
// their backs are armor: from under them, straight up the wall at full burner, over the edge and down the next. That's what is new in his hands, and he's helped with it (`_ride`: near a wall the nose is drawn along it). Three walls, four walls that shoot back,
// five in the Stacks; and in the last part a thing of sixty metres climbs the Spire: four joints to be shot out, each lets it slide, and when it shakes itself the glass comes down on whoever is under it (told three seconds ahead). Nothing falls on a street:
// a dead climber just hangs there. `Cleaners` runs it. No page in it: it runs in Node. How they look: src/tower-climbers.js.
import * as THREE from 'three';
import { Halcyon, HALCYON, at, p2, me, clamp, rnd, smooth } from './mission-halcyon.js';
import { towers, SPIRE } from './areas/city-houses.js';
import { topAt } from './areas/city-solid.js';
import { coldBursts } from './cold-burst.js';

const G0 = HALCYON['The Glasshouse'], A = at('The Glasshouse');
// ---- the walls they climb: a high sheer face of glass with a free street before it, picked from the towers as they stand. { x, z: the middle of the face, nx, nz: out of it, top, half: half its width }
let picked = null;
function face(t, nx, nz) {
  let s = 0; for (let d = 14; d < 64; d += 0.5) if (topAt(t.x + nx * d, t.z + nz * d) > 125) s = d; if (s < 14) return null; s += 0.5;
  const top = topAt(t.x + nx * (s - 2.5), t.z + nz * (s - 2.5)); if (top < 145 || top > 520 || t.h - top > 34) return null; const x = t.x + nx * s, z = t.z + nz * s; let half = 0; for (let e = 4; e < 60; e += 2) { if (topAt(x - nx * 2.5 - nz * e, z - nz * 2.5 + nx * e) < top - 2 || topAt(x - nx * 2.5 + nz * e, z - nz * 2.5 - nx * e) < top - 2) break; half = e; } if (half < 14) return null;
  let free = 0; for (let d = 26; d < 1700; d += 24) { let hit = false; for (const e of [-34, 0, 34]) if (topAt(x + nx * d - nz * e, z + nz * d + nx * e) > (d < 300 ? 60 : 34 + d * 0.06)) hit = true; if (hit) break; free = d; } return free < 400 ? null : { x, z, nx, nz, top, half, free };
}
export function pickWalls() {
  const all = []; for (const t of towers().tall) { if (!(t.h > 150) || t.front === 'spire' || t.front === 'black' || Math.min(Math.hypot(t.x - 2500, t.z + 2700) - 1300, Math.hypot(t.x - 4000, t.z + 3900) - 1500, Math.hypot(t.x + 700, t.z + 1500) - 1700) > 60 || ['stone', 'brick', 'concrete', 'balconies'].includes(t.front)) continue; for (let k = 0; k < 4; k++) { const a = t.a + k * Math.PI / 2, f = face(t, Math.round(Math.cos(a) * 1e6) / 1e6, Math.round(Math.sin(a) * 1e6) / 1e6); if (f) all.push({ ...f, glass: ['glass', 'mirror', 'fins', 'ribbon', 'bronze'].includes(t.front) }); } }
  const out = [], take = (n, x, z, far, apart) => { for (let i = 0; i < n; i++) { let b = null, bs = 1e9; for (const f of all) { const d = Math.hypot(f.x - x, f.z - z); if (d > far || out.some(o => Math.hypot(o.x - f.x, o.z - f.z) < apart)) continue; const s = 0.6 * d - 1.6 * f.free - 0.8 * Math.min(f.top, 400) + (f.glass ? 0 : 900); if (s < bs) { bs = s; b = f; } } if (b) out.push(b); } };
  take(3, 2500, -2700, 1300, 230); take(4, 4000, -3900, 1500, 260); take(5, -700, -1300, 1700, 330); return out;
}
// (what pickWalls finds takes a fifth of a second, on a phone more, and the briefing opens with it: so it's written down here. Change the city, and tools/citysolid.node.mjs says no: write the new ones down)
const WALLS = [[3145.1799, -2823.3377, 0.4715, -0.8819, 343.0307, 32, 1682, 1], [2098.9702, -2852.0072, -0.9455, 0.3256, 343.0794, 36, 1538, 1], [2643.1313, -2768.2343, -0.8182, 0.5749, 272.7035, 36, 1298, 1], [4601.4259, -3725.3538, -0.9427, 0.3337, 229.8187, 38, 1682, 1], [3834.9795, -4718.2965, -0.2932, 0.956, 382.1296, 54, 1682, 1], [5229.9554, -3312.7827, 1, -0.007, 379.9672, 26, 1682, 1], [4031.8051, -5252.8386, 0.3078, -0.9514, 312.9074, 46, 1682, 1], [-1002.4696, -563.1905, 0, 1, 173.3985, 20, 1682, 1], [-1340.4798, -1243.4429, 0, -1, 238.8704, 22, 458, 1], [161.2922, -2704.6629, 0, -1, 211.7131, 44, 842, 1], [-138.7165, -1720.5279, 0, 1, 271.3296, 28, 434, 1], [-1184.7977, -2789.5266, -1, 0, 430.858, 20, 650, 1]];
export const walls = () => picked ??= WALLS.map(([x, z, nx, nz, top, half, free, glass]) => ({ x, z, nx, nz, top, half, free, glass: !!glass }));
const WAVES = [[0, 3], [3, 7], [7, 12]], RING = 592;          // (which walls are whose; how high on the Spire its needle would go in)
const CLIMBER = { id: 'climber', name: 'Climber', many: 'climbers', tag: 'CLIMBER', site: true, ship: true, armour: 95, score: 0, size: 1.6, radius: 18, aim: 0, burn: 0, blast: 0.4, gunRange: 0, gunEvery: 0.16, gunHit: 2, gunSpeed: 760, gunSpread: 0.045, flakRange: 0, flakEvery: 0, flakHit: 0, flakNear: 0, mslMin: 0, mslRange: 0, mslEvery: 0, spoof: 0, flareAt: 0, evade: false, shy: () => 0, belly: 0.45, back: 1, armorSays: 'Armored back: shoot from underneath' };
const JOINT = { ...CLIMBER, id: 'joint', name: 'Joint', many: 'joints', tag: 'JOINT', armour: 150, radius: 15, belly: 0.75, armorSays: null, gunHit: 2 };
const S0 = A(SPIRE.x, SPIRE.z);
export const CLEANERS = {
  id: 'window-cleaners', name: 'Window Cleaners', place: 'The Glasshouse', sky: 'noon', hour: 'Noon', kind: 'strike', act: 7, area: 'city',
  blurb: 'Iron spiders as big as a bus, and the only way up is straight up.',
  medal: { name: 'Window Cleaners', text: 'Get the climbers off the glass.' },
  checkpoints: true, bar: false,
  brief: ['a72Brief1', 'v72Brief2', 't72Brief3'],
  expect: 'Guns only: a missile can\'t tell them from the glass. Their backs are armored, so get underneath, go straight up the wall, and over the top.',
  suits: { by: 'gun', text: 'One with a good gun that climbs like a rocket.' },
  lives: 4, par: 300, ranks: { S: 8800, A: 7400, B: 4600, easy: { S: 7600, A: 6000, B: 3800 }, hard: { S: 10200, A: 8800, B: 5800 } },
  hints: { down: 'Slow down before you turn, and pull up in good time. The wall helps you once you\'re climbing.' },
  goal: { island: 'The Glasshouse', reach: 9000 },
  start: { at: { ...A(1500, 1500), y: 420, toward: A(2500, -2700) } },
  words: { Climber: 'CLIMBER', Planting: 'PLANTING', Joint: 'JOINT', Glass: 'GLASS' },
  calls: { win: 'a72Win' },
  phases: [
    { goal: 'Climbers off the glass!', plan: 'Three on the Crescent', objective: { type: 'job' }, start: { toast: 'Three climbers on the Crescent', say: 't72Go' }, rest: 1.2, mood: 'city' },
    { goal: 'Four more, armed this time', plan: 'Four more that shoot back', objective: { type: 'job' }, at: { ...A(2900, -1300), y: 380, toward: A(3900, -3600) }, start: { toast: 'Four more, and they\'ve got guns', say: 'a72Four' }, rest: 1.2, mood: 'city' },
    { goal: 'Five in the Stacks', plan: 'Five in the Stacks', objective: { type: 'job' }, at: { ...A(700, -1500), y: 420, toward: A(-400, -2700) }, start: { toast: 'Five more, across the river', say: 't72Five' }, rest: 1.2, mood: 'city' },
    { goal: 'Get it off the Spire', plan: 'And whatever that is on the Spire', objective: { type: 'job' }, at: { ...A(-1500, -1000), y: 330, toward: S0 }, start: { toast: 'Sixty meters of it, on the Spire', say: 't72Big' }, rest: 2, mood: 'boss' },
  ],
  plan: () => { const W = walls(), q = i => { const w = W[i]; return p2(A(w.x, w.z)); }; return { centre: [-1500, 900], span: 11500, aims: ['1.0', '1.1', '1.2', '2.0'], lines: [
    [{ t: 0, ...me([p2(A(1500, 1500)), q(0)], 500), look: { at: q(0), d: 1.0, yaw: -24, pitch: 30 } }],
    [{ t: 0, side: 'goal', ring: { at: q(0), r: 420, name: 'Climbers' }, look: { at: p2(A(2600, -3200)), d: 1.05, yaw: 12, pitch: 38 } }, { t: 0.33, side: 'goal', ring: { at: q(4), r: 420, name: 'Four more' } }, { t: 0.62, side: 'goal', ring: { at: q(8), r: 420, name: 'And five' } }],
    [{ t: 0.08, side: 'goal', ring: { at: p2(S0), r: 380, name: 'The Spire' }, look: { at: p2(S0), d: 0.9, yaw: -30, pitch: 26 } }],
  ] }; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _a = new THREE.Vector3(), _n = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), _q = {};
export class Cleaners extends Halcyon {
  constructor(...a) {
    super(...a); this.warm = coldBursts(this); const w = this.was ?? {}; this.W = walls(); this.climbers = []; this.killed = w.killed ?? 0; this.lost = w.lost ?? 0; this.under = w.under ?? 0; this.climbs = w.climbs ?? 0; this.joints = []; this.big = null; this.rideT = 0; this.glass = null; this.done12 = new Set(w.done12 ?? []); this.hung = w.hung ?? [];
    if (globalThis.document?.body && !globalThis.process?.versions?.node) import('./tower-climbers.js').then(m => { if (!this.released) this.show = m.climbers(this); }).catch(e => console.warn('The climbers did not come:', e));
  }
  // ---- the climbers of a part
  begin(n) {
    if (n === 0 && !this.wing) { this.wing = this.C.spawnFriends?.(1, { bearing: -52, distance: 220, hold: 3, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } }
    if (n < 3) {
      const [a, b] = WAVES[n], secs = this.pick([{ easy: 150, normal: 118, hard: 96 }, { easy: 170, normal: 132, hard: 108 }, { easy: 195, normal: 150, hard: 122 }][n]), list = [];
      for (let i = a; i < b; i++) { const w = this.W[i]; if (!w) continue; const y0 = 42 + 46 * ((i * 7) % 5) / 4 + (i - a) * 12, y1 = w.top - 4; list.push({ w, i, y: y0, y1, v: (y1 - y0) / (secs * (0.80 + 0.20 * ((i * 3) % 4) / 3)) }); }
      const put = this.stand(list.map(c => ({ kind: 'gun', as: 'light', ...this._at(c, 4), y: c.y, even: true, k: { ...CLIMBER, armour: this.pick({ easy: 42, normal: 60, hard: 80 }), radius: this.pick({ easy: 25, normal: 20, hard: 17 }), gunRange: n ? 1250 : 0 } })));
      put.forEach((r, k) => { const c = { ...list[k], r, s: rnd(0.35) * list[k].w.half, state: 'climb', dead: 0, walked: 0, from: list[k].y, top: 0, turnTo: 0, guns: n > 0 }; r.c = c; r.e.quat?.setFromUnitVectors?.(UP, _n.set(-c.w.nx, 0, -c.w.nz)); this.climbers.push(c); this._place(c); });
      this.wingT = this.pick({ easy: 16, normal: 25, hard: 42 });
      if (n === 0) { this.after3(6, () => this.once('a72Under', 7, 0, 9)); this.after3(13, () => this.once('a72Lock', 6, 0, 12)); this.after3(34, () => this.once('b72Hello', 5, 0, 8)); }
      if (n === 1) { this.after3(12, () => this.once('t72Order', 4, 0, 8)); this.after3(40, () => this.once('v72Needle', 5, 0, 8)); }
      if (n === 2) { this.after3(9, () => this.once('w72Dizzy', 4, 0, 14)); if (this.level !== 'easy') this.after3(26, () => { this.come(this.level === 'hard' ? 3 : 2, 'drone', 1200, 1900, 900, { x: -4200, z: 200 }, { hold: 6, gap: 90 }); this.once('a72Drones', 7, 0, 6); }); }
    } else this._bigOne();
  }
  _at(c, out) { const w = c.w, s = c.s ?? 0; return A(w.x + w.nx * out - w.nz * s, w.z + w.nz * out + w.nx * s); }
  _place(c) { const e = c.r.e, q = this._at(c, 5.5), p = this.here(q.x, q.z, 0, _v); e.pos.set(p.x, c.y, p.z); e.base = c.y; }
  // the thing on the Spire: up its south side; four joints, one for each pair of legs; two of them have a gun
  _bigOne() {
    if (this.big) return; const w = this.was?.big, B = this.big = { y: w ?? 150, v: this.pick({ easy: 1.5, normal: 2.05, hard: 2.6 }), slide: 0, walked: 0, dead: 0, shake: this.pick({ easy: 17, normal: 14, hard: 11 }), next: 15, a: 0 };
    const put = this.stand([[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, u], i) => ({ kind: 'gun', as: 'light', x: S0.x + s * 14, z: S0.z + 60, y: B.y + 30 * u, even: true, i, k: { ...JOINT, armour: this.pick({ easy: 75, normal: 105, hard: 145 }), radius: this.pick({ easy: 21, normal: 17, hard: 14 }), gunRange: u > 0 ? 1500 : 0 } })));
    put.forEach((r, i) => { r.i = i; r.sx = [-1, 1, -1, 1][i]; r.sy = [1, 1, -1, -1][i]; r.e.quat?.setFromUnitVectors?.(UP, _n.set(0, 0, -1)); this.joints.push(r); }); this._bigPlace();
    this.after3(8, () => this.once('a72Joints', 7, 0, 7)); this.after3(26, () => this.once('b72Offer', 5, 0, 9)); this.after3(60, () => this.once('t72Tourists', 4, 0, 8));
  }
  _bigPlace() { const B = this.big; for (const r of this.joints) { if (r.dead) continue; const R = this._radius(B.y + r.sy * 15), p = this.here(S0.x + r.sx * 15, S0.z + R + 9, 0, _v); r.e.pos.set(p.x, B.y + r.sy * 15, p.z); r.e.base = r.e.pos.y; } }
  _radius(y) { return y < 311 ? 45 : y < 501 ? 38 : 30; }

  step(dt, n, run) {
    const f = this.facts, C = this.C, P = C.player; void run; this._ride(dt); this._heard();
    if (n < 3) {
      let up = 0, all = 0, soon = 1e9; for (const c of this.climbers) { if (c.i < WAVES[n][0] || c.i >= WAVES[n][1]) continue; all++; this._climb(c, dt); if (c.state === 'climb' || c.state === 'plant') { up++; soon = Math.min(soon, (c.y1 - c.y) / c.v + (c.state === 'plant' ? 9 - c.top : 9)); } }
      f.total = all; f.done = all - up; f.left = up && soon < 45 ? soon : undefined; if (this.lost > this.pick({ easy: 7, normal: 5, hard: 4 })) f.failed = 'needles';
      // (Ember Two works on the far side of the block: one every so often, whichever is farthest from him)
      if (up > 1 && (this.wingT -= dt) <= 0 && !P.dead) { let b = null, bd = 500; for (const c of this.climbers) if (c.state === 'climb' && c.i >= WAVES[n][0]) { const d = c.r.e.pos.distanceTo(P.pos); if (d > bd) { bd = d; b = c; } } if (b) { this.wingT = this.pick({ easy: 14, normal: 19, hard: 32 }); this.byWing = b; b.r.e.alive = false; b.r.e.sink = 0; b.r.e.wreck = false; this._hang(b); if (this.wing?.pos) { this.wing.kills = (this.wing.kills ?? 0) + 1; } this.tell.toast('Ember Two got one', 'info'); this.once('w72Mine', 5, 0.4, 6); } }
      let jets = 0; if (n === 2) for (const e of C.enemies) if (e.alive && !e.site && !e.ship && !this.leaving.has(e)) { jets++; if (!up) this.home(e, 1, 0.6); } f.complete = all > 0 && up === 0 && !P.dead; return;
    }
    this._big(dt);
  }
  _climb(c, dt) {
    const C = this.C, P = C.player, e = c.r.e;
    if (c.state === 'dead') { c.dead = Math.min(1, c.dead + dt * 0.8); if (c.smoke > 0 && (c.smT = (c.smT ?? 0) - dt) <= 0) { c.smT = 0.22; c.smoke -= 0.22; const q = this._at(c, 8), p = this.here(q.x, q.z, 0, _v); p.y = c.y + 2; C._spawn?.('soot', p, 2 + rnd(1), 7, 1, 3, 3, 13); } return; }
    if (c.state === 'gone') return;
    if (!e.alive) { this._hang(c); return; }
    if (c.state === 'climb') {
      const was = c.y; c.y = Math.min(c.y1, c.y + c.v * dt); c.walked += c.y - was; this._place(c);
      // (its gun looks out from its back: whoever is under it, or over it, or close to the wall, is out of its sight)
      if (c.guns) { const m = this.map(P.pos, _q), out = (m.x - c.w.x) * c.w.nx + (m.z - c.w.z) * c.w.nz, d = Math.hypot(out, P.pos.y - c.y, 1); e.k.gunRange = out / d > 0.5 && out > 70 ? 1250 : 0; }
      if (c.y >= c.y1) { c.state = 'plant'; c.top = 0; this.once('a72Top', 7, 0, 5); this.tell.toast('One\'s at the top: ten seconds', 'bad'); }
    } else {
      c.top += dt; const k = smooth(0, 3, c.top); const w = c.w, q = A(w.x + w.nx * (5.5 - 16 * k) - w.nz * c.s, w.z + w.nz * (5.5 - 16 * k) + w.nx * c.s), p = this.here(q.x, q.z, 0, _v); e.pos.set(p.x, c.y + 11 * k, p.z); e.base = e.pos.y; e.k.gunRange = 0; e.k.belly = 1;
      if (c.top > 10) { c.state = 'gone'; this.lost++; this.hide(c.r); this.tell.toast('A needle\'s in', 'bad'); this.once('v72In', 8, 0, 7); this.tell.boom?.(e.pos, 0.8, 'glassBursts'); }
    }
  }
  _hang(c) {
    const P = this.C.player; c.state = 'dead'; c.dead = 0; c.smoke = 7; c.r.dead = true; const his = this.byWing !== c; if (his) this.killed++; else this.winged = (this.winged ?? 0) + 1; this.done12.add(c.i); this.hung.push([c.i, Math.round(c.y), Math.round(c.s)]); const steep = his && P.fwd.y > 0.55; if (steep) this.under++;
    this.tell.boom?.(c.r.e.pos, 1, 'crawlerFalls'); for (let i = 0; i < 9; i++) this.C._spawn?.('glint', c.r.e.pos, c.w.nx * 16 + rnd(18), 6 + rnd(12), c.w.nz * 16 + rnd(18), 2.4, 0.7, 0.4);
    if (steep) this.tell.toast(this.under === 1 ? 'Straight up the wall!' : 'Straight up!', 'good'); if (his && this.killed === 1) { this.after3(1.6, () => this.once('t72First', 7, 0, 7)); this.after3(7.5, () => this.once('a72Leave', 6, 0, 7)); } else if (his && this.killed === 4) this.once('w72Up', 5, 0.6, 6); else if (his && this.killed === 6) this.once('t72Desk', 4, 8, 16); else if (his && this.killed === 8) this.once('e72Run', 5, 0.8, 6);
  }
  // Up a wall: within a hundred and thirty metres of the face of a climber that lives (or of the Spire), climbing, the nose is drawn along it, some thirty-five metres off the glass; and flying straight at it with the stick pulled, he's helped up in time
  _ride(dt) {
    const f = this.C.flight, P = this.C.player; if (!f?._turnWorld || P.dead) return; const m = this.map(P.pos, _q), y = P.pos.y; let nx = 0, nz = 0, out = 1e9, top = 0;
    if (this.big && !this.big.over) { const dx = m.x - SPIRE.x, dz = m.z - SPIRE.z, d = Math.hypot(dx, dz) || 1; out = d - this._radius(y); nx = dx / d; nz = dz / d; top = 600; }
    else for (const c of this.climbers) { if (c.state !== 'climb') continue; const w = c.w, dx = m.x - w.x, dz = m.z - w.z, o = dx * w.nx + dz * w.nz, s = Math.abs(dz * w.nx - dx * w.nz); if (o > -5 && o < out && s < w.half + 40) { out = o; nx = w.nx; nz = w.nz; top = w.top; } }
    if (out > 330 || y > top + 30) { this.rideT = Math.max(0, this.rideT - dt); return; }
    const F = f.forward, into = -(F.x * nx + F.z * nz); let turn = 0; _n.set(nx, 0, nz);
    if (F.y > 0.42 && out < 130) { const want = clamp((36 - out) / 150, -0.30, 0.42), have = -into; turn = clamp((want - have) * 1.5, -0.55, 0.95); _a.crossVectors(F, _n); this.rideT += dt; if (this.rideT > 1.5 && !this.rides) { this.rides = true; this.climbs++; } }
    else if (into > 0.30 && (out - 34) / Math.max(60, f.speed * into) < 1.05 - 0.45 * F.y) { turn = 1.75; _a.crossVectors(F, UP); this.rideT = Math.max(0, this.rideT - dt); this.rides = false; }      // (a second before the glass the nose comes up by itself: nobody flies into the wall he's shooting at)
    else { this.rideT = Math.max(0, this.rideT - dt); this.rides = false; }
    const l = _a.length(); if (turn && l > 0.05) { f._turnWorld(_a.multiplyScalar(1 / l), turn * dt); f._read?.(); }
  }
  _big(dt) {
    const B = this.big, f = this.facts, C = this.C, P = C.player; if (!B) return; f.total = 4; let left = 0;
    for (const r of this.joints) { if (r.dead) continue; if (r.e.alive) { left++; continue; } r.dead = true; r.at = this.t; B.slide = Math.max(B.slide, 0) + this.pick({ easy: 95, normal: 75, hard: 55 }); this.tell.boom?.(r.e.pos, 1, 'crawlerFalls'); this.tell.boom?.(r.e.pos, 0.8, 'wallScrape'); for (let i = 0; i < 12; i++) C._spawn?.(i % 2 ? 'spark' : 'glint', r.e.pos, rnd(26), 8 + rnd(16), 14 + rnd(20), 2, 0.8, 0.3); const n = this.joints.filter(q => q.dead).length; if (n < 4) { this.tell.toast(n === 1 ? 'It\'s slipping!' : 'It slips again', 'good'); this.once(['', 'w72Slip', 'e72Grip', 't72One'][n], 7, 0.5, 6); } else this._slides(); }
    f.done = 4 - left; f.left = undefined;
    if (B.over) { B.t += dt; const k = clamp(B.t / 6.4, 0, 1), y0 = B.y0; B.y = y0 + (34 - y0) * k * k * (3 - 2 * k) ** 0.6; if (B.t < 6.2 && (B.spT = (B.spT ?? 0) - dt) <= 0) { B.spT = 0.05; const p = this.here(S0.x + rnd(16), S0.z + this._radius(B.y) + 2, 0, _v); p.y = B.y + 26; C._spawn?.('spark', p, rnd(14), 22, 12, 1.1, 1.1, 0.2); } if (this.film) { this._eye(B.t); if (this.tell.boss?.()?.film !== this.film) this.film = null; } if (B.t > 6.6 && !B.said) { B.said = true; this.tell.boom?.(this.here(S0.x, S0.z + 45, 40, _v), 1, 'crawlerFalls'); this.once('t72Ten', 9, 0.4, 8); } f.complete = B.t > 9.5 && !P.dead; return; }
    if (B.slide > 0) { const d = Math.min(B.slide, 46 * dt * (1 + B.slide / 60)); B.slide -= d; B.y = Math.max(74, B.y - d); if ((B.spT = (B.spT ?? 0) - dt) <= 0) { B.spT = 0.06; const p = this.here(S0.x + rnd(15), S0.z + this._radius(B.y) + 2, 0, _v); p.y = B.y + 24; C._spawn?.('spark', p, rnd(12), 16, 10, 0.9, 1, 0.2); } }
    else { B.y += B.v * dt; B.walked += B.v * dt; if (B.y > 330 && !B.half) { B.half = true; this.once('v72Half', 7, 0, 7); } if (B.y > 500 && !B.near) { B.near = true; this.once('a72Near', 8, 0, 6); this.tell.toast('It\'s almost at the ring', 'bad'); } if (B.y >= RING) f.failed = 'spire'; if (this.pt > 200) B.v *= 1 - 0.15 * dt; }
    f.left = B.y > 440 && !(B.slide > 0) ? (RING - B.y) / Math.max(0.3, B.v) : undefined; this._bigPlace();
    // it shakes itself: the glass comes off the wall under it. Three seconds ahead it is told, and the mark says where
    if ((B.next -= dt) <= 0 && !this.glass && !(B.slide > 0)) { this.glass = { t: 0, y: B.y - 20 }; this.tell.boom?.(this.here(S0.x, S0.z + 50, B.y, _v), 0.9, 'towerGroan'); this.tell.toast('Glass! Get out from under it', 'bad'); this.once('t72Glass', 8, 0, 4); }
    const g = this.glass; if (g) {
      g.t += dt; if (g.t > 3 && !g.fell) { g.fell = true; this.tell.boom?.(this.here(S0.x, S0.z + 50, g.y, _v), 1, 'glassBursts'); } if (g.t > 3 && g.t < 5.4) for (let i = 0; i < 2; i++) { const p = this.here(S0.x + rnd(42), S0.z + 48 + Math.random() * 46, 0, _v); p.y = g.y - 10 * Math.random(); C._spawn?.('glint', p, rnd(6), -26, 6 + rnd(6), 4, 1.7, 1.1); }
      if (g.t > 3.1 && g.t < 5.6 && !g.hit && !P.dead) { const m = this.map(P.pos, _q), dx = m.x - SPIRE.x, dz = m.z - SPIRE.z, d = Math.hypot(dx, dz), y = P.pos.y; if (d < 145 && dz > d * 0.35 && y < g.y && y > g.y - 120 - 95 * (g.t - 3)) { g.hit = true; C._hurt?.(this.pick({ easy: 9, normal: 15, hard: 22 }), 'gun'); this.tell.toast('Glass all over you', 'bad'); } }
      if (g.t > 6) { this.glass = null; B.next = B.shake; }
    }
  }
  // the fourth joint: all the way down the Spire, screeching, and it stops a few meters over the fountain. A film of six seconds with him in the picture
  _slides() {
    const B = this.big, P = this.C.player; B.over = true; B.t = 0; B.y0 = B.y; this.glass = null; this.tell.toast('There it goes!', 'good'); this.once('w72Look', 9, 0.3, 6); this.tell.boom?.(this.here(S0.x, S0.z + 45, B.y, _v), 1, 'wallScrape'); void P;
    const M = this.tell.boss?.(); if (M?.glimpse) { this.eyeV = new THREE.Vector3(); this.eyeA = new THREE.Vector3(); this._eye(0); if (M.glimpse({ s: 6.6, eye: this.eyeV, at: this.eyeA, fov: 52 })) this.film = M.film; }
  }
  _eye(t) { const B = this.big, q = this.here(S0.x + 118 - 7 * t, S0.z + 205 - 6 * t, 0, _w); this.eyeV.set(q.x, Math.max(58, B.y0 * 0.42 + 40 - 9 * t), q.z); const p = this.here(S0.x, S0.z + 45, 0, _v); this.eyeA.set(p.x, B.y + 8, p.z); this.film?.eye?.copy?.(this.eyeV); this.film?.at3?.copy?.(this.eyeA); }
  _heard() { const H = this.thing('heard'); if (!H) return; let d = 1e9; const P = this.C.player.pos; for (const c of this.climbers) if (c.state === 'climb') d = Math.min(d, c.r.e.pos.distanceTo(P)); if (this.big && !(this.big.t > 6)) for (const r of this.joints) if (!r.dead) d = Math.min(d, r.e.pos.distanceTo(P) * 0.45); H.crawler = clamp(1.1 - d / 700, 0, 1); }
  points(put, n) {
    if (n < 3) { const P = this.C.player.pos, l = this.climbers.filter(c => c.i >= WAVES[Math.max(0, n)][0] && c.i < WAVES[Math.max(0, n)][1] && (c.state === 'climb' || c.state === 'plant')).sort((a, b) => (a.state === 'plant' ? 0 : a.r.e.pos.distanceTo(P)) - (b.state === 'plant' ? 0 : b.r.e.pos.distanceTo(P))); let n1 = 0; for (const c of l) if (c.state === 'plant' || n1++ === 0) put(c.r.e.pos.x, c.r.e.pos.y, c.r.e.pos.z, c.state === 'plant' ? 'Planting' : 'Climber'); return; }          // (the others have the fight's own boxes)
    if (this.glass && this.glass.t < 5) { const p = this.here(S0.x, S0.z + 60, 0, _v); put(p.x, Math.max(60, this.glass.y - 60), p.z, 'Glass'); } let b = null, bd = 1e9; for (const r of this.joints) if (!r.dead) { const d = r.e.pos.distanceTo(this.C.player.pos); if (d < bd) { bd = d; b = r; } } if (b) put(b.e.pos.x, b.e.pos.y, b.e.pos.z, 'Joint');
  }
  owns(e) { return this.climbers.some(c => c.r.e === e) || this.joints.some(r => r.e === e); }
  rows() { const J = this.joints.filter(r => r.dead).length; return [['Climbers', String(this.killed), this.killed * 340], ...(this.under ? [['Straight up the wall', String(this.under), this.under * 110]] : []), ...(this.lost ? [['Needles planted', String(this.lost), 0]] : [['No needle planted', 'Yes', 900]]), ...(J ? [['Joints', `${J} of 4`, J * 350]] : []), ...(this.big?.over ? [['Off the Spire', 'Yes', 800]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), killed: this.killed, lost: this.lost, under: this.under, climbs: this.climbs, done12: [...this.done12], hung: this.hung, big: this.phase === 3 && this.big ? Math.min(this.big.y, 260) : undefined }; }
  tellTest() { return `up ${this.climbers.filter(c => c.state === 'climb').length} killed ${this.killed} lost ${this.lost} under ${this.under} joints ${this.joints.filter(r => !r.dead).length} big ${Math.round(this.big?.y ?? 0)}`; }
  release() { this.released = true; this.warm?.(); super.release(); const H = this.thing('heard'); if (H) H.crawler = 0; this.show?.gone?.(); this.show = null; }
}
void G0; void Z;
