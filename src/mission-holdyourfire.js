// "Hold Your Fire", the seventy-seventh: a white morning, the first frost, not a breath of wind. Four hundred guns of the Third Fence and a voice: "Give me one reason." The reason: he flies through the middle of it, five miles, slow, level,
// wheels down, lights on, and doesn't touch the trigger, while every barrel turns with him. Somebody down there's nervous. Two of the Comptroller's shoot at him, miss, and hang in front of his nose. If he holds it, the barrels go up and turn
// the other way round, and the law he learned in 71 is his: the Fence shoots at the height HE had three seconds ago. First he shows it the bombers' height; then her guard follows him, and he leads them up and down through it.
// `HoldFire` runs it; the guns are src/fence.js. It runs in Node.
import * as THREE from 'three';
import { Charterlands, at, p2, me, foe, clamp, rnd, smooth } from './mission-charterlands.js';
import { FENCES } from './areas/charter-plan.js';
import { LANE } from './areas/charter-avenue.js';

const R = at('Carry'), LONG = LANE.z0 - LANE.z1, OURS = FENCES.filter(f => f.belt === 2 && f.x < 3500).map(f => f.id), HERS = { x: 1000, z: -2000 }, MILE = LONG / 5;
export const HOLDFIRE = {
  id: 'hold-your-fire', name: 'Hold Your Fire', place: 'The Third Fence', sky: 'firstfrost', hour: 'Morning, first frost', kind: 'low run', act: 8, area: 'charter',
  blurb: 'Four hundred guns, five miles, wheels down. Don\'t touch the trigger.',
  medal: { name: 'Hold Your Fire', text: 'Give the Third Fence one good reason.' },
  checkpoints: true,
  brief: ['a87Brief1', 'v87Brief2', 'f87Brief3'],
  expect: 'Stay on the line, keep it slow and level, and don\'t shoot. No matter what. After that, the guns shoot at the height you flew three seconds ago.',
  suits: { by: 'turn', text: 'One you like flying slow. And calm hands.' },
  lives: 3, par: 240, ranks: { S: 10100, A: 9000, B: 6600, easy: { S: 6850, A: 6100, B: 4600 }, hard: { S: 13300, A: 11600, B: 8600 } },
  hints: { trust: 'Straight up the line, about 70 meters over the ground, just over the towers. Hands off the trigger, even with one right in front of you.', bombed: 'Fly at the bombers\' height, over the guns. The guns copy you.', down: 'Don\'t sit in your own flak. Climb, dive, climb.' },
  whys: { trust: 'She stopped trusting you', bombed: 'The bombers got to the guns' },
  goal: { island: 'Carry', reach: 14000 },
  start: { at: { ...R(LANE.x, 7000), y: 260, toward: R(LANE.x, 3000) } },
  fence: { stretches: OURS, hold: true, level: 1.15 },
  calls: { win: 'a87Win' },
  phases: [
    {
      goal: 'Slow, level, don\'t shoot', plan: 'Five miles between the towers of the Third Fence. Slow, level, wheels down. Don\'t shoot', mood: 'mist',
      objective: { type: 'job' }, start: { toast: 'Wheels down. Hands off the trigger', say: 'f87Slow' }, done: { toast: 'She believes you' }, rest: 0.5,
    },
    {
      goal: 'Show the guns a height', plan: 'Now the guns are yours: they shoot at the height you fly. Show them the bombers\'', mood: 'fight',
      objective: { type: 'job' }, at: { ...R(LANE.x, -3300), y: 700, toward: R(6000, -3300) }, start: {}, done: { toast: 'No more bombers' }, rest: 1.5,
    },
    {
      goal: 'Lead them through the flak', plan: 'Her guard follows you anywhere. Take them up and down through it', mood: 'fight',
      objective: { type: 'job' }, at: { ...R(LANE.x, -2000), y: 900, toward: R(LANE.x, -6000) }, start: { toast: 'Up and down. They\'ll follow you', say: 'v87Guard' },
    },
  ],
  plan: () => ({ centre: p2(R(2600, -1200)), span: 15000, aims: ['0.0', '1.0', '2.0'], lines: [
    [{ t: 0.05, side: 'goal', ring: { at: p2(R(LANE.x, -900)), r: 1700, name: 'Third Fence' }, look: { at: p2(R(LANE.x, -900)), d: 1.0, yaw: -24, pitch: 26 } }],
    [{ t: 0.05, ...foe('heavy', 3, 'Bombers', p2(R(9000, -3600)), p2(R(2200, -2200)), 1000), look: { at: p2(R(4200, -2600)), d: 0.95, yaw: 22, pitch: 22 } }],
    [{ t: 0.05, ...me([p2(R(LANE.x, 5200)), p2(R(LANE.x, 1500)), p2(R(LANE.x, LANE.z1))], 100), look: { at: p2(R(LANE.x, 1200)), d: 1.0, yaw: 64, pitch: 20 } }],
  ] }),
};
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), HEIGHTS = [900, 420, 1350, 700];
export class HoldFire extends Charterlands {
  constructor(...a) {
    super(...a); const w = this.was; this.trust = w?.trust ?? 100; this.worst = w?.worst ?? 100; this.byFence = w?.byFence ?? 0; this.lost = w?.lost ?? 0; this.men = []; this.gear = 0; this.mile = 0; this.ammo = null; this.badT = {}; this.fence.noFinders = true;
    this.pester = (C, e, dt) => this._pester(e, dt); this.bomb = (C, e, dt) => this._bomber(e, dt); this.show();
  }
  show() { if (!this.showed && globalThis.document?.body && !globalThis.process?.versions?.node) { this.showed = true; import('./holdfire-show.js').catch(e => console.warn('The bar of trust did not come:', e.message)); } }
  get flight() { return this.C.flight; }
  begin(n) {
    for (const r of this.men) if (!r.dead && r.e.alive) this.C.remove?.(r.e); this.men.length = 0; this.sent = 0; this.waveT = 0; this.idle = 0; const F = this.fence;
    if (n === 0) { F.hold = true; F.side = 'theirs'; this.gear = 0; }
    if (n > 0) { F.hold = false; F.side = 'ours'; F.wary = n === 2; F.strength = e => (e.kind === 'heavy' ? 0.12 : this.pick({ easy: 0.20, normal: 0.15, hard: 0.075 })); this.up = 1; }
    // (her last word on it, then the order, and four hundred guns go up and round: ten seconds of it before the first bomber is near)
    if (n === 1) { const late = this.done0 ? 8.6 : 0.6; this.after3(late, () => this.once('f87Up', 10, 0, 8)); F.look = null; this.after3(late + 1.2, () => { F.look = { x: 9000, y: 2400, z: -2600 }; this.tell.boom?.(this.C.player.pos, 1, 'barrelsTurn'); }); this.after3(late + 10, () => { F.look = null; }); this.after3(late + 6.2, () => this.once('f87Bomb', 9, 0, 9)); this.after3(late + 12.5, () => this.once('a87Same', 8, 0, 9)); }
    if (n === 2) { F.look = null; this.after3(6, () => this.once('f87Follow', 8, 0, 9)); }
  }
  step(dt, n) { if (n === 0) this._lane(dt); else if (n === 1) this._bombers(dt); else this._guard(dt); if (this.flight && this.up) { this.gear = Math.max(0, this.gear - dt / 2.6); this.flight.gear = this.gear; } }
  // ---- five miles
  _lane(dt) {
    const f = this.facts, C = this.C, P = C.player, F = this.flight, q = this.map(P.pos, this._q ??= {}), s = LANE.z0 - q.z, on = s > -500; this.s = s; f.far = Math.max(0, LONG - s); f.total = 0;
    if (P.dead) return;
    // the wheels come down by themselves, and with them it's slow: he has only to leave it alone
    if (F && s > -2300) { this.gear = Math.min(1, this.gear + dt / 2.6); F.gear = this.gear; if (!this.down1 && this.gear > 0.1) { this.down1 = true; this.tell.boom?.(P.pos, 0.8, 'gearDown'); } const want = 146 + 120 * (F.boost ?? 0) - 26 * (F.brake ?? 0); F.speed += clamp(want - F.speed, -46 * dt, 40 * dt); }
    // what shakes her trust, and how fast it goes; it grows back while he does nothing wrong
    const up = this.fence.over(P.pos), off = Math.abs(q.x - LANE.x), v = F?.path ?? P.fwd, turned = Math.acos(clamp(-(v?.z ?? -1) / Math.max(0.01, Math.hypot(v?.x ?? 0, v?.z ?? -1)), -1, 1)) * 57.3, k = this.pick({ easy: 0.6, normal: 1, hard: 1.6 });
    let bad = '', cost = 0; if (on) { if ((F?.speed ?? 140) > 200) { bad = 'fast'; cost = 9; } if (up > 175 || up < 34) { bad = 'high'; cost = Math.max(cost, up > 500 ? 14 : 7); } if (off > 340) { bad = 'off'; cost = Math.max(cost, off > 800 ? 16 : 8); } if (turned > 38) { bad = 'away'; cost = Math.max(cost, turned > 80 ? 18 : 10); } }
    const shot = Math.max(0, (this.ammo ?? P.ammo) - P.ammo) || (C.missiles?.some?.(m => m.mine && m.alive && !this.seenM?.has(m)) ? 1 : 0); this.ammo = P.ammo; if (shot) { this.seenM ??= new Set(); for (const m of C.missiles) if (m.mine && m.alive) this.seenM.add(m); }
    if (s > -2300) { if (shot) { this._shake(40 * k); this.shotT = this.t; } else if (C.firing) { this._shake(26 * k * dt * 2); if (!(this.t - (this.gunSaid ?? -9) < 4)) { this.gunSaid = this.t; } this.shotT = this.t; } }
    if (this.t - (this.shotT ?? -9) < 1.2) bad = 'shot'; this.badFor = cost ? Math.min(6, (this.badFor ?? 0) + dt) : Math.max(0, (this.badFor ?? 0) - 2 * dt);          // (a slip costs little: it's staying wrong that costs; and the first mile is for finding out how)
    if (cost) this._shake(cost * k * dt * Math.min(1, 0.3 + this.badFor / 6) * (s < MILE * 0.7 ? 0.55 : 1)); else if (bad !== 'shot') this.trust = Math.min(100, this.trust + 2.2 * dt); this.bad = bad;
    if (bad) this._warn(bad);
    // a voice that counts, and what else there is on the way
    if (this.trust > 0) {
      const m = Math.floor(s / MILE); if (m > this.mile && m < 5) { this.mile = m; this.once(['', 'f87One', 'f87Two', 'f87Three', 'f87Four'][m], 7, 0, 7); }
      if (s > 0.42 * MILE && !this.w1) { this.w1 = true; this.once('a87Hands', 6, 0, 7); }
      if (s > 1.45 * MILE && !this.w2) { this.w2 = true; for (const [t, d, x] of [[0, 330, -130], [0.35, 420, 150]]) this.after3(t, () => { const p = this.world(q.x + x, q.z - d, 0, _v); this.fence.burst(p.x, P.pos.y + 10, p.z, 1.25, 16); this.tell.boom?.(p, 1, 'flakNear'); }); this.after3(1.3, () => this.once('f87Walter', 9, 0, 7)); }
      if (s > 2.25 * MILE && !this.w3) { this.w3 = true; this._send(1); this._send(-1); this.after3(1.0, () => this.once('w87Shot', 9, 0, 6)); this.after3(6.5, () => this.once('c87Hi', 7, 0, 8)); this.after3(15, () => this.once('e87Come', 7, 0, 7)); }
      if (s > 4.35 * MILE && !this.w4) { this.w4 = true; this.once('c87Order', 9, 0, 7); this.after3(5.2, () => this.once('f87August', 10, 0, 8)); }
    }
    for (const r of this.men) if (!r.dead && !r.e.alive) { r.dead = true; this._shake(30 * k); }
    if (s > LONG && !this.done0 && this.trust > 0) { this.done0 = true; this.once('f87Five', 10, 0, 8); for (const r of this.men) if (!r.dead) { r.state = 'home'; r.t = 0; } } f.complete = !!this.done0 && s > LONG + 260;
    // it's gone: four hundred guns, and he's in the middle
    if (this.trust <= 0 && !this.over1) { this.over1 = this.t; this.fence.hold = false; this.fence.aim = 0.3; this.once('f87Lost', 10, 0, 6); this.tell.toast('She doesn\'t trust you anymore', 'bad'); } if (this.over1 && this.t - this.over1 > 4.5) f.failed = 'trust';
  }
  _shake(n) { const was = this.trust; if (this.done0) return; this.trust = Math.max(0, this.trust - n); this.worst = Math.min(this.worst, this.trust); if (was > 40 && this.trust <= 40) { this.tell.toast('She\'s losing her patience', 'bad'); this.tell.beep?.(300, 0.25, 0.12); } }
  _warn(why) { const T = this.badT; if (this.t - (T.last ?? -9) < 5.5 || this.t - (T[why] ?? -99) < 9) return; T.last = T[why] = this.t; this.tell.toast({ fast: 'Too fast', high: 'Stay level, 230 feet up', off: 'Back to the line', away: 'Straight ahead', shot: 'Don\'t shoot!' }[why], 'bad'); this.once({ fast: 'f87Fast', high: 'f87High', off: 'f87Away', away: 'f87Away', shot: 'f87Trig' }[why], 9, 0, 4); }
  // two of the Comptroller's: they come across his way and shoot past him, and then one hangs in front of his nose and waits to be shot at
  _send(side) {
    const q = this.map(this.C.player.pos, {}), g = this.mid, e = this.come(1, 'fighter', q.x + side * 2300 - g[0], q.z - 2500 - g[1], 330, { x: q.x - g[0], z: q.z - g[1] }, { hold: 99 })[0]; if (!e) return; e.truce = true; e.k = { ...e.k, own: this.pester, name: 'Her pilot', tag: 'DON\'T SHOOT' }; e.pos.y = this.C.player.pos.y + 90; this.men.push({ e, side, dead: false, state: 'in', t: 0, gun: 0.4 });
  }
  _pester(e, dt) {
    const r = this.men.find(x => x.e === e && !x.dead), C = this.C, P = C.player, F = this.flight; if (!r) return; e.dist = e.pos.distanceTo(P.pos); e.low = 60; r.t += dt; const f = F?.path ?? P.fwd, fx = f.x, fz = f.z;
    if (r.state === 'in') { _w.set(P.pos.x + fx * 260 - r.side * 90 * fz, P.pos.y + 45, P.pos.z + fz * 260 + r.side * 90 * fx); C._fly(e, _w, e.turn * 1.3, 230, dt); if (e.dist < 1900 && e.dist > 260 && (r.gun -= dt) <= 0) { r.gun = 0.10; this._past(e); } if (e.dist < 260 || r.t > 13) { r.state = 'round'; r.t = 0; } }
    // round behind him and past, one on each side; the one on the right settles in front of him and stays there for seven seconds
    else if (r.state === 'round') { _w.set(P.pos.x - fx * 500 - r.side * 420 * fz, P.pos.y + 60, P.pos.z - fz * 500 + r.side * 420 * fx); C._fly(e, _w, e.turn * 1.6, 260, dt); if (r.t > 4.5) { r.state = 'by'; r.t = 0; } }
    else if (r.state === 'by') { const far = r.side > 0 ? 330 : 520, wide = r.side > 0 ? 12 : 150; _w.set(P.pos.x + fx * (far + 340) - r.side * wide * fz, P.pos.y + (r.side > 0 ? 16 : 30), P.pos.z + fz * (far + 340) + r.side * wide * fx); const ahead = (e.pos.x - P.pos.x) * fx + (e.pos.z - P.pos.z) * fz, v = (F?.speed ?? 146); C._fly(e, _w, e.turn * 1.5, clamp(v + (far - ahead) * 0.55, 100, 320), dt); if (r.t > 17) { r.state = 'home'; r.t = 0; } }
    else { _w.set(P.pos.x + (r.side > 0 ? 1 : 0.5) * 6000, 1300, P.pos.z - r.side * 2500); C._fly(e, _w, e.turn, 300, dt); if (r.t > 9 || e.dist > 5000) { r.dead = true; C.remove?.(e); return; } }
    C._wear(e);
  }
  // rounds that go past him, close enough to be heard
  _past(e) { const T = this.C.tracers, P = this.C.player; if (!T?.fire) return; _v.copy(e.pos).addScaledVector(e.fwd, 14); const l = Math.max(1, _v.distanceTo(P.pos)), a = Math.random() * 6.28, m = 22 + 18 * Math.random(); _w.copy(P.pos).addScaledVector(P.vel, l / 880); _w.x += Math.cos(a) * m; _w.y += Math.sin(a) * m * 0.8 + 4; _w.z += Math.sin(a * 1.7) * m; _w.sub(_v).normalize().multiplyScalar(880); const t = T.fire(_v, _w, Math.min(2.2, l / 880 + 0.4)); if (t) { t.foe = true; t.by = null; t.dmg = 0.01; t.dim = false; } }
  // ---- the bombers: he shows the guns their height
  _bombers(dt) {
    const f = this.facts, all = this.pick({ easy: 3, normal: 4, hard: 5 }), each = this.pick({ easy: 1, normal: 2, hard: 2 }), F = this.fence, may = this.pick({ easy: 3, normal: 3, hard: 1 });
    if (this.pt > 7 && this.sent < all && (this.waveT -= dt) <= 0) { const i = this.sent++; this.waveT = this.pick({ easy: 21, normal: 16, hard: 11 }); for (let k = 0; k < each; k++) this._bomberIn(i, k); if (i === 1) this.after3(3, () => this.once('f87Other', 7, 0, 7)); }
    let left = 0; F.heights = this.h9 ??= []; F.heights.length = 0; for (const r of this.men) { if (r.dead) continue; if (!r.e.alive) { r.dead = true; this.idle = 0; continue; } left++; F.heights.push(r.e.pos.y); }
    f.total = all * each; f.done = Math.max(0, this.sent * each - left - this.through1()); f.complete = this.sent >= all && left === 0; if (this.lost > may) f.failed = 'bombed';
  }
  through1() { return this.lost; }
  _bomberIn(i, k) {
    const h = HEIGHTS[i % 4], z = [-3300, 200, -5200, -1400][i % 4] + k * 160, g = this.mid, e = this.come(1, 'heavy', (i ? 9600 : 7600) + k * 260 - g[0], z - g[1], h, { x: HERS.x - g[0], z: z - g[1] }, { hold: 99 })[0]; if (!e) return; e.k = { ...e.k, own: this.bomb, name: 'Bomber', tag: 'BOMBER' }; e.hp = e.maxHp = Math.round(e.maxHp * 1.6); this.men.push({ e, i, h: h + this.land(e.pos.x, e.pos.z), z, dead: false, bomber: true });
  }
  _bomber(e, dt) {
    const r = this.men.find(x => x.e === e && !x.dead), C = this.C; if (!r) return; e.dist = e.pos.distanceTo(C.player.pos); const p = this.world(HERS.x - 1500, r.z, r.h, _w), q = this.map(e.pos, this._e ??= {}); C._fly(e, p, e.turn, this.pick({ easy: 150, normal: 165, hard: 205 }), dt); C._wear(e);
    if (q.x < HERS.x + 600 && !r.dropped) { r.dropped = true; this.lost++; for (let i = 0; i < 4; i++) this.after3(1.6 + i * 0.28, () => { const x = q.x - 90 * i, w = this.world(HERS.x + 250 - 130 * i, r.z + rnd(40), 0, _v); void x; w.y = this.land(w.x, w.z) + 4; C.groundBlast?.(w, 2.2); }); this.once('f87Coffee', 9, 2.8, 7); this.tell.toast('Bombs on the guns', 'bad'); }
    if (q.x < HERS.x - 900) { r.dead = true; C.remove?.(e); }
  }
  // ---- her guard: they follow him; he keeps out of his own flak
  _guard(dt) {
    const f = this.facts, all = this.pick({ easy: 6, normal: 8, hard: 11 }), most = this.pick({ easy: 3, normal: 4, hard: 6 }), P = this.C.player; let left = 0; this.idle += dt; this.fence.heights = null;
    for (const r of this.men) { if (r.dead) continue; const e = r.e; if (!e.alive) { r.dead = true; this.idle = 0; continue; } if (r.home) { r.t += dt; if (e.dist > 6000 || r.t > 14) { r.dead = true; this.C.remove?.(e); } continue; } left++; }
    if (this.pt > 2 && this.sent < all && left < most && (this.waveT -= dt) <= 0) { this.waveT = this.sent < most - 1 ? 0.6 : 5; const k = this.sent++, g = this.mid, a = 0.35 * (k % 4 - 1.5), e = this.come(1, k % this.pick({ easy: 4, normal: 3, hard: 2 }) === 1 ? 'ace' : 'fighter', 6200 + 260 * (k % 3) - g[0], -2000 + 3400 * a - g[1], 1000 + 90 * (k % 3), { x: 1500 - g[0], z: -2000 - g[1] }, { hold: 5 })[0]; if (e) { e.tint = [0.42, 0.40, 0.36]; e.k = { ...e.k, name: 'Guard', tag: 'GUARD' }; e.hp = e.maxHp = Math.round(e.maxHp * this.pick({ easy: 1.3, normal: 1.7, hard: 1.9 })); this.men.push({ e, dead: false, t: 0 }); left++; } }
    // nobody falls for a good while (he's far off, or he can't shake them): the Fence takes one by itself
    if (this.idle > this.pick({ easy: 24, normal: 34, hard: 60 }) && left) { const r = this.men.find(x => !x.dead && !x.home && x.e.alive); if (r) { this.idle = 0; const p = r.e.pos; for (let i = 0; i < 4; i++) this.fence.burst(p.x + rnd(60), p.y + rnd(40), p.z + rnd(60), 1.2, 12, 0.1 * i); this.C._hitEnemy?.(r.e, r.e.maxHp * 2, 'flak', this.fence.nobody); this.fenceKill(r.e); } }
    if (this.sent >= all && left <= 2 && left > 0 && !this.fled) { this.fled = true; for (const r of this.men) if (!r.dead && r.e.alive) { r.home = true; r.t = 0; this.home(r.e, 14000 - this.mid[0], -6000 - this.mid[1]); } this.tell.toast('That\'s enough for them. Let them go', 'good'); this.once('e87Ours', 8, 0.2, 7); left = 0; }
    if (this.byFence >= 2 && this.pt > 16) this.once('c87File', 7, 0, 8); if (this.heard.has('c87File') && !this.f9) { this.f9 = true; this.after3(5, () => this.once('f87File', 8, 0, 8)); }
    f.total = all; f.done = Math.max(0, this.sent - left); f.complete = this.sent >= all && left === 0; void P;
  }
  // what the Fence tells
  fenceKill() { this.byFence++; this.idle = 0; if (this.phase === 1 && this.byFence === 1) this.once('f87Black', 8, 0.6, 8); if (this.phase === 2 && this.byFence >= 1) this.once('w87Flak', 7, 0.8, 8); }
  fenceOwn() { this.once('f87Mine', 9, 0, 4); }
  points(put, n) { if (n === 0) { const q = this.map(this.C.player.pos, {}), z = Math.max(LANE.z1, Math.min(q.z - 2600, LANE.z0)), p = this.world(LANE.x, z, 0, _v); put(p.x, this.land(p.x, p.z) + 70, p.z, z > LANE.z1 + 10 ? 'Fly the line' : 'The end of it'); } else if (this.fence.dist > 2600) { const p = this.world(LANE.x, -2000, 0, _v); put(p.x, this.land(p.x, p.z) + 700, p.z, 'Your guns'); } }
  rows() { return [['Trust left', `${Math.round(this.worst)}%`, Math.round(this.worst) * 30], ...(this.byFence ? [['Brought down by the Fence', String(this.byFence), this.byFence * 260]] : []), ['Bombs on the guns', String(this.lost), Math.max(0, 3 - this.lost) * 350], ...this.mercy()]; }
  keep() { return { ...super.keep(), trust: this.trust, worst: this.worst, byFence: this.byFence, lost: this.lost }; }
  tellTest() { return `trust ${Math.round(this.trust)} ${this.bad ?? ''} s ${Math.round(this.s ?? 0)} their ${Math.round(this.fence.their ?? 0)} by ${this.byFence} lost ${this.lost} ${this.men.filter(r => !r.dead).map(r => `${r.state ?? r.e.kind} ${Math.round(r.e.pos.y)}m ${Math.round(r.e.hp)}hp ${Math.round(r.e.dist)}`).join(', ')}`; }
  release() { if (this.flight) this.flight.gear = 0; for (const r of this.men) { r.e.truce = false; if (!r.dead && r.e.alive) this.C.remove?.(r.e); } super.release(); this.men.length = 0; }
}
