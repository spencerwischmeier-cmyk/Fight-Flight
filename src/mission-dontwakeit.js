// "Don't Wake It", the sixty-sixth: first light, above everything, and the one cloud over Halcyon that never moves. Jaybird's call code gets him in, engine at idle: he's a glider. Height is his money: nose down for speed, nose up to get the height back. Noise wakes what sleeps in there: every push of the
// throttle, every shot, and the light of its lamps, which go round. Six places Evensong wants a look at, and in the last there are eleven small lights in a row, each one a city. Then something of theirs makes a noise that isn't his; it wakes; the cloud comes off like a sheet; and the way out is straight down
// through its middle, with it coming down after him, and through the streets under its lamps to the bay. Found out twice he can still go on; the third time it's awake.   `Wake` runs it. The thing itself, its cloud and its lamps are src/crown-far.js (`game.scenery.crown`).   No page in it: it runs in Node.
import * as THREE from 'three';
import { game } from './game.js';
import { Halcyon, at, p2, me, clamp, smooth } from './mission-halcyon.js';
import { solid, lensAt } from './crown-shape.js';
import { readyCrown, moreCrown } from './crown-far.js';

const H = at('The Halo'), M = [-600, -2800], TOP = 2700, D = Math.PI / 180, ring = (deg, r, y) => [Math.sin(deg * D) * r, y, -Math.cos(deg * D) * r];
// The six places, metres from its middle [x, height over it, z], in the order he comes by them: once round outside, once round inside, and in to the middle
const LOOKS = [[...ring(262, 935, 175), 'v76One', 'Gallery'], [...ring(140, 930, -110), 'v76Two', 'Spires'], [...ring(8, 690, -205), 'v76Three', 'Needle'], [...ring(205.5, 540, 0), 'v76Four', 'Eye'], [...ring(290, 170, -205), 'v76Five', 'Mouth'], [...ring(60, 285, 5), 'v76Six', 'Middle']];
export const LOOKED = LOOKS;
// its lamps: where each hangs, the way it looks in the middle of its swing (degrees), how far it swings, how quick, how steep
const LAMPS = [[25, 645, -8, 205, 62, 0.34, -4], [lensAt(3) / D, 645, -8, lensAt(3) / D + 180, 58, 0.29, 6], [lensAt(7) / D, 645, -8, lensAt(7) / D + 180, 60, 0.31, -8], [200, 835, -30, 200, 66, 0.24, 2], [75, 835, -30, 75, 66, 0.27, -4]];
export const DONTWAKE = {
  id: 'dont-wake-it', name: 'Don\'t Wake It', place: 'The Halo', sky: 'highdawn', hour: 'First light', kind: 'recon', act: 7, area: 'city',
  blurb: 'There\'s one cloud up there that never moves. Go in quiet.',
  medal: { name: 'Don\'t Wake It', text: 'See what hides in the cloud over Halcyon, and get out.' },
  checkpoints: true, brief: ['v76Brief1', 'a76Brief2', 't76Brief3'],
  expect: 'Your engine\'s at idle: nose down for speed, nose up for height. The throttle, your gun and its lamps wake it. Six marks, then out through the bottom and into the streets.',
  suits: { by: 'turn', text: 'A light one that turns tight and is slow to fall out of the sky.' },
  lives: 4, par: 190, ranks: { S: 5150, A: 4400, B: 3600, easy: { S: 4150, A: 3500, B: 2800 }, hard: { S: 5250, A: 4500, B: 3700 } }, worth: {},
  whys: { woken: 'It woke up with you inside' }, hints: { woken: 'Dive to get your speed back, not the throttle. Go around its lamps.', down: 'Stay a little farther from the iron. When it wakes, go straight down and don\'t stop.' },
  bar: 'Noise', barOnly: true, words: { Gallery: 'LOOK', Spires: 'LOOK', Needle: 'LOOK', Eye: 'LOOK', Mouth: 'LOOK', Middle: 'LOOK INSIDE', Around: 'AROUND', Down: 'DOWN', 'The avenue': 'IN HERE', 'The bay': 'OUT' },
  goal: { island: 'The Halo', reach: 6000 },
  start: { at: { ...H(-600 - 5900, -2800 - 2680), y: TOP + 790, toward: H(-600 - 930, -2800 + 130) } },
  calls: { win: 'a76Win' },
  phases: [
    { goal: 'Glide into the cloud', plan: 'Glide in with your engine at idle', mood: 'low', objective: { type: 'job' }, start: { toast: 'Engine at idle: you\'re a glider', say: 'a76Go' }, done: { toast: 'You\'re in. Keep it quiet' }, rest: 0 },
    { goal: 'Six looks', plan: 'Fly past six places, and don\'t wake it', mood: 'low', objective: { type: 'job' }, at: { ...H(-600 - 2300, -2800 - 1500), y: TOP + 520, toward: H(-600 - 700, -2800 + 500) }, done: { toast: 'It\'s awake: get out of there' }, rest: 0 },
    { goal: 'Down and out', plan: 'Straight down through its middle', mood: 'boss', objective: { type: 'job' }, at: { ...H(-600 - 200, -2800 - 200), y: TOP + 420, toward: H(-600 + 300, -2800 + 300) }, done: { toast: 'Get down between the houses' }, rest: 0 },
    { goal: 'Down in the streets', plan: 'Stay under the roofs, out to the bay', mood: 'boss', objective: { type: 'job' }, at: { ...H(-1500, -2450), y: 330, toward: H(-1500, 600) }, done: { toast: 'You\'re out from under it' }, rest: 0 },
    { goal: 'Out in the open', plan: false, mood: 'city', objective: { type: 'job' }, at: { ...H(-600, -2800 + 3600), y: 1200, toward: H(-600, 5200) } },
  ],
  plan: () => ({ centre: [-1700, -700], span: 9000, aims: ['0.0', '1.0', '2.0', '2.1'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(H(...M)), r: 900, name: 'The Halo' }, look: { at: p2(H(...M)), d: 1.2, yaw: -30, pitch: 26 } }],
    [{ t: 0.05, ...me([p2(H(-600 - 3900, -2800 - 1600)), p2(H(-600 - 930, -2800 + 130)), ...[1, 2, 3, 5].map(i => p2(H(-600 + LOOKS[i][0], -2800 + LOOKS[i][2])))], 2700), draws: 4, look: { at: p2(H(...M)), d: 0.7, yaw: 40, pitch: 40 } }],
    [{ t: 0.05, side: 'goal', beacon: { at: p2(H(...M)), r: 200 }, look: { at: p2(H(...M)), d: 0.6, yaw: 120, pitch: 24 } }, { t: 0.4, ...me([p2(H(-900, -2900)), p2(H(-1500, -1900)), p2(H(-1500, -300)), p2(H(-1450, 600))], 260), draws: 3 }],
  ] }),
  *ahead(C) { if (C?.jet) yield* readyCrown(); },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3();
export class Wake extends Halcyon {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.i = w.i ?? 0; this.noise = 0; this.stirs = w.stirs ?? 0; this.clean = w.clean ?? 0; this.calmT = 0; this.word = 'Noise'; this.awake = w.phase > 1 ? 1 : 0; this.wakeT = this.awake ? 30 : -1; this.hy = TOP; this.shots = this.C.player?.ammo ?? 0; this.lampK = 1; this.loudT = 0; this.near6 = 1e9; this.hold = 0;          // (hold: seconds until the sixth place is marked: she says first where it is)
   
    this.lamps = LAMPS.map(L => ({ L, p: new THREE.Vector3(), d: new THREE.Vector3(), long: 1050, wide: 84, k: 1.6 })); this.hush.off = true; this._sky(); }
  _sky() { const O = this.thing('crown'); if (!O) return; const up = this.awake; O.auto = false; O.show = 'cloud'; O.spin = 0; O.turn = 0; O.beam = 0; O.fold = 0; O.open = 0.62; O.tear = up ? 1 : 0; O.thick = 1; O.cold = 0.75; O.full = 0.12; O.y = up ? 1700 : TOP; this.hy = O.y; }
  begin(n) {
    if (n < 2) this.after3(n ? 1 : 5, () => { try { this.tell.scenery?.()?.prepareSky?.('openmorning', true); } catch (e) { /* it comes a little later, then */ } });
    if (n < 2 && game.flight) game.flight.speed = Math.min(game.flight.speed, 172);
    if (n === 0) { this.after3(8, () => this.once('w76Pretty', 5, 0, 8)); this.after3(14, () => this.once('v76Dive', 7, 0, 9)); }
    if (n === 1) { this.once('w76Spire', 6, 4.5, 8); }
    if (n === 2) { if (this.wakeT < 0) this.wakeT = 0; this.once('a76Down', 9, 0.2, 8); this.after3(8, () => this.once('a76Out', 8, 0, 6)); }
    // (down there the air is thick: with the throttle let go he's slow enough for the streets by the time he's in them)
    if (n === 3) { if (this.wakeT < 14) this.wakeT = Math.max(this.wakeT, 8); this.once('t76Streets', 9, 0, 6); this.after3(5.5, () => this.once('w76Lights', 8, 0, 6)); this.seeks = this.pick({ easy: 2, normal: 3, hard: 4 }); this.seek = Array.from({ length: this.seeks }, (_, i) => ({ k: i * 3 + 1, p: new THREE.Vector3(), d: new THREE.Vector3(0, -1, 0), at: new THREE.Vector3().copy(this.C.player.pos).add(_v.set(260 * Math.cos(i * 2.1), 0, 260 * Math.sin(i * 2.1))), long: 2600, wide: 64, k0: 0 })); }
    if (n === 4) { this._look(); this.once('t76Look', 8, 1.2, 9); this.after3(8, () => this.once('b76Hello', 8, 0, 9)); this.after3(16.5, () => this.once('t76No', 8, 0, 9)); }
  }
  // its middle in the world, and a place by it
  at0(x, y, z, out) { this.world(M[0] + x, M[1] + z, this.hy + y, out); return out; }
  // where he looks: the light of the lamps, slow and steady
  _lamps(dt) {
    const O = this.thing('crown'), P = this.C.player.pos, t = this.t; let lit = false; const quiet = this.awake || this.calmT > 0 && this.lampK > 1.5;
    this.lampK += ((this.awake ? 0 : this.calmT > 0 ? 2.2 : 1) - this.lampK) * Math.min(1, dt * 2);
    for (const q of this.lamps) { const [w, r, y, mid, swing, quick, tilt] = q.L, a = (mid + swing * Math.sin(t * quick + w)) * D, e = (tilt + 5 * Math.sin(t * quick * 0.7 + w)) * D; this.at0(Math.sin(w * D) * r, y, -Math.cos(w * D) * r, q.p); q.d.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); q.k = 1.7 * this.lampK; if (quiet) continue; _v.subVectors(P, q.p); const s = _v.dot(q.d); if (s > 30 && s < 900 && _v.addScaledVector(q.d, -s).length() < 14 + 0.055 * s) lit = true; }
    if (O) O.lamps = this.awake && this.lampK < 0.05 ? null : this.lamps; this.inLight = lit; if (lit) this.once('w76Lamps', 8, 0, 4); return lit;
  }
  // (what the others have to say about the jars waits for "Too loud")
  // how much noise he makes: the throttle, his guns, the wind on him when he's too quick; and being seen counts as much
  _hears(dt) {
    const F = game.flight, P = this.C.player, K = this.pick({ easy: 0.30, normal: 0.44, hard: 0.60 }); if (!F || P.dead) return; const shot = Math.max(0, this.shots - (P.ammo ?? 0)); this.shots = P.ammo ?? 0; let n = 0; const push = clamp((F.spool ?? F.boost ?? 0), 0, 1); if (push > 0.12) n += K * push; if (shot) n += 0.9; if (F.speed > 255) n += 0.12 * (F.speed - 255) / 30; const lit = this._lamps(dt); if (lit) n += K * 0.95;
    this.noise = clamp(this.noise + (n > 0 ? n : -0.075) * dt, 0, 1); this.loudT = n > 0.2 ? this.loudT + dt : 0; if (this.loudT > 0.8 && this.noise > 0.45 && !lit) { if (this.once('a76Loud', 9, 0, 8) && this.sixT != null && this.sixT < 9.8) this.sixT -= 4.4; } if (this.calmT > 0) { this.calmT -= dt; this.noise = Math.min(this.noise, 0.5); }
    if (this.noise >= 1) { this.stirs++; this.noise = 0.25; this.calmT = 6; this.tell.boom?.(P.pos, 1, 'hullGroan'); game.haptics?.pulse?.(0.7, 0.3, 900); game.rig?.knock?.(0.008); if (this.stirs > 2) { this.facts.failed = 'woken'; return; } this.tell.toast(this.stirs === 1 ? 'It stirs. Hold still' : 'Once more and it\'s awake', 'bad'); if (this.stirs === 1) this.once('a76Stirs', 9, 0.4, 7); else this.once('a76Again', 9, 0.4, 7); }
  }
  // a glider: what his turns cost him is halved, or he'd pay for every look twice
  _glides(on) { const F = game.flight; if (!F) return; if (!on) { if (F.glide != null) F.glide = null; if (this.swung) { this.swung = false; F.swing = 1; } return; } const pull = Math.min(1, Math.hypot(F.stickX ?? 0, F.stickY ?? 0)), v = F.speed / 260; F.glide = this.pick({ easy: 0.7, normal: 1.0, hard: 1.3 }) - 16 * pull * pull * v * v; F.swing = this.pick({ easy: 1.6, normal: 1.45, hard: 1.3 }); this.swung = true; }
  // how it is drawn: the mist closes round him as he goes in, and tears off when it wakes
  _air(dt) {
    const O = this.thing('crown'); if (!O) return; const P = this.C.player.pos, d = Math.hypot(P.x - O.at.x, P.y - O.at.y, P.z - O.at.z); O.lens = this.awake ? 0.9 * smooth(0, 2.5, this.wakeT) : 0.02 + 0.10 * this.lampK * (this.calmT > 0 ? 3 : 1);
    if (!this.awake) { const k = smooth(1750, 1050, d); O.mist = 0.97 * k; O.dense = 1 / (1150 - 100 * k); O.tear = 0; O.y = TOP; } else { const t = this.wakeT; O.tear = smooth(0.5, 13, t); O.mist = 0.97 * smooth(1750, 1050, d) * (1 - smooth(1.5, 8, t)); O.dense = (1 - smooth(1, 9, t)) / 1050; O.cold = 0.75 + 0.7 * smooth(0, 3, t); O.fold = 0.55 * smooth(1, 7, t) * (1 - smooth(20, 30, t)); O.open = 0.62 * (1 - smooth(0, 3, t)); O.full = 0.12 + 0.3 * smooth(2, 8, t); O.y = TOP - (TOP - 1700) * smooth(4, 20, t); O.beam = 0.9 * smooth(9, 11, t); if (t > 26) { O.show = 'bare'; O.spin = 0.006; } void dt; }
    this.hy = O.y;
  }
  step(dt, n) {
    moreCrown(); const f = this.facts, P = this.C.player, F = game.flight; if (this.awake) this.wakeT += dt; this._air(dt); this._glides(n < 2 && !this.awake && !P.dead);
    if (n < 2) {
      this._hears(dt); this.sure = this.awake ? null : this.noise; if (f.failed) return; if (this.hold > 0) this.hold -= dt; const q = this.hold > 0 ? null : LOOKS[this.i]; f.total = n === 0 ? 0 : 6; f.done = Math.min(6, this.i); if (q && !P.dead) { this.at0(q[0], q[1], q[2], _w); const d = _w.distanceTo(P.pos), R = this.pick({ easy: 185, normal: 150, hard: 125 }); if (n === 0) f.far = Math.max(0, this.far(_w) - 100); if (this.i === 0 && d < 1700) this.once('v76Hello', 7, 0, 6); if (d < R) { this.i++; if (this.noise < 0.3) this.clean++; game.sound?.beep?.(660 + 60 * this.i, 0.10, 0.10); this.tell.toast(this.i < 6 ? `Got it: ${6 - this.i} to go` : 'Eleven little lights', 'good'); this.once(q[3] === 'v76Six' ? 'v76Eleven' : q[3], 8, 0.2, 9); if (this.i === 5) { this.once('v76Six', 8, 4.4, 9); this.hold = 7; this.t5 = this.t; } if (this.i === 6) this._last(); } }
      if (n === 0) { f.complete = this.i > 0 || this.far(this.at0(0, 0, 0, _v)) < 1000; } else { f.complete = !!this.awake; if (this.sixT != null) { this.sixT += dt; if (this.sixT > 7.1) this.once('w76Cities', 8, 0, 10); if (this.sixT > 9.8) this.once('e76Dock', 9, 0, 6); if (this.sixT > 16.3) this.once('a76Wakes', 9, 0, 6); if (this.sixT > 19.2) this._wakes(); } } return;
    }
    this.sure = null; const O = this.at0(0, 0, 0, _v), r = this.far(O), under = P.pos.y < this.hy - 260;
    if (n === 2) {
      f.total = 0; f.far = Math.max(0, 2300 - r); this.through ??= false; if (under && r < 800) this.through = true; if (r < 70 && under && this.wakeT > 10 && !(P.invuln > 0) && (this.burnT = (this.burnT ?? 0) - dt) <= 0) { this.burnT = 0.5; this.C._hurt?.(12, 'hit'); this.tell.toast('Out of its light', 'bad'); } f.complete = P.pos.y < 980 && under || this.wakeT > 9 && r > 2700 || this.pt > 45 && r > 1000; void F;
    } else if (n === 3) { this._seeks(dt, P); if (F && !P.dead && (F.boost ?? 0) < 0.15) { const v9 = Math.max(185, (F.stallSpeed ?? 90) * 1.5); if (F.speed > v9) F.speed = Math.max(v9, F.speed - 48 * dt); } const q = this.map(P.pos, {}); f.total = 0; f.far = Math.max(0, 150 - q.z); f.complete = q.z > 150 || Math.hypot(q.x - M[0], q.z - M[1]) > 3700; }
    else { this._seeks(dt, P, true); f.left = undefined; f.total = 0; f.complete = this.pt > 23; }
  }
  // its lamps, awake: they come down over the roofs and look for him, each a little behind where he is. Down between the houses they lose him; caught in one for long, it burns
  _seeks(dt, P, off = false) {
    const O = this.thing('crown'), L = this.seek; if (!L) return; const v = this.pick({ easy: 150, normal: 185, hard: 225 }); let lit = false; this.at0(0, 0, 0, _d);
    for (let i = 0; i < L.length; i++) { const q = L[i], a = lensAt(q.k); q.p.set(_d.x + Math.sin(a) * 640, _d.y - 30, _d.z - Math.cos(a) * 640); const wave = 190 * Math.sin(this.t * 0.8 + i * 2.1); _v.copy(P.pos).addScaledVector(P.vel, 1.1); _v.y = this.land(_v.x, _v.z); _v.x += wave; _v.z += 170 * Math.cos(this.t * 0.6 + i * 1.7); _v.sub(q.at); const l = _v.length(), covered = this.C.landBetween?.(q.p, P.pos); if (l > 1) q.at.addScaledVector(_v, Math.min(1, (covered ? 0.45 : 1) * v * dt / l)); q.d.subVectors(q.at, q.p).normalize(); q.k0 += ((off ? 0 : 0.9) - q.k0) * Math.min(1, dt * 1.6); q.kk = q.k0; _v.subVectors(P.pos, q.p); const s = _v.dot(q.d); if (!off && this.pt > 3 && s > 0 && _v.addScaledVector(q.d, -s).length() < 58 && !covered) lit = true; }
    if (O) O.lamps = L.map((q, i) => { const c = (this.cones ??= [])[i] ??= {}; c.p = q.p; c.d = q.d; c.long = q.long; c.wide = q.wide; c.k = q.k0; return c; }); if (off && L[0].k0 < 0.03 && O) O.lamps = null;
    if (lit && !P.dead && !(P.invuln > 0)) { if ((this.burnT = (this.burnT ?? 0) - dt) <= 0) { this.burnT = 0.25; this.C._hurt?.(this.pick({ easy: 1.2, normal: 2.2, hard: 3.4 }), 'gun'); if (!this.told9) { this.told9 = true; this.tell.toast('Out of its light: get down', 'bad'); } } }
  }
  _last() { this.sixT = Math.min(0, this.t - (this.t5 ?? -99) - 11.2); }          // (whoever is there before she has said all of it: the rest waits as long)
  _wakes() { if (this.awake) return; this.awake = 1; this.wakeT = 0; this.once('a76Wakes', 9, 0, 6); const P = this.C.player; this.tell.boom?.(P.pos, 1, 'crownDescends'); game.haptics?.pulse?.(1, 1, 1200); game.rig?.hit?.(0.04); try { this.tell.scenery?.()?.changeSky?.('openmorning', 12); } catch (e) { /* as it was */ } }
  // down there four million people look up: five seconds from the Rond, the thing bare over the roofs
  _look() { const G = game.boss; if (!G?.glimpse) return; const e = this.eye9 ??= new THREE.Vector3(), a = this.at9 ??= new THREE.Vector3(); this.world(860, -2050, 26, e); this.world(-420, -2800, 1130, a); try { G.glimpse({ s: 5.5, eye: e, at: a, fov: 66 }); } catch (x) { /* no page */ } }
  points(put, n) { if (n < 2) { const q = this.hold > 0 ? null : LOOKS[this.i]; if (q) { this.at0(q[0], q[1], q[2], _w); put(_w.x, _w.y, _w.z, q[4]); } else if (!this.awake) {          // (while she talks he goes on around: a mark ahead of him on the circle, the way he's flying)
      const P = this.C.player, o = this.at0(0, 0, 0, _d), x = P.pos.x - o.x, z = P.pos.z - o.z, a = Math.atan2(x, -z) + (x * P.vel.z - z * P.vel.x < 0 ? -0.95 : 0.95); this.at0(Math.sin(a) * 540, clamp(P.pos.y - this.hy, -120, 110) - 12, -Math.cos(a) * 540, _w); put(_w.x, _w.y, _w.z, 'Around'); } return; } if (n === 2) { if (!this.through) { this.at0(-260, -560, 260, _w); put(_w.x, Math.max(700, _w.y), _w.z, 'Down');          /* (beside its middle: its own light comes down there) */ } else { this.world(-1500, -2000, 260, _w); put(_w.x, _w.y, _w.z, 'The avenue'); } } else if (n === 3) { const p = this.map(this.C.player.pos, {}), in9 = Math.abs(p.x + 1500) < 230 || p.z > -700; if (in9) this.world(-1500, 500, 150, _w); else this.world(-1500, Math.min(-600, p.z + 900), 200, _w); put(_w.x, _w.y, _w.z, in9 ? 'The bay' : 'The avenue'); } }
  again() { const n = this.phase; if (n < 1) return false; if (n === 1) { this.noise = 0; this.i = Math.min(this.i, 6); this.world(M[0] - 2300, M[1] - 1500, 0, _w); this.world(M[0] - 700, M[1] + 500, 0, _d); this.tell.setOff(_w.x, TOP + 520, _w.z, _d.x - _w.x, _d.z - _w.z); } else if (n === 2) { this.wakeT = Math.min(this.wakeT, 1); this.through = false; this.world(M[0] - 200, M[1] - 200, 0, _w); this.world(M[0] + 300, M[1] + 300, 0, _d); this.tell.setOff(_w.x, TOP + 420, _w.z, _d.x - _w.x, _d.z - _w.z); } else if (n === 3) { this.world(-1500, -2450, 0, _w); this.tell.setOff(_w.x, 330, _w.z, 0, 1); } else { this.world(M[0], M[1] + 3600, 0, _w); this.tell.setOff(_w.x, 1200, _w.z, 0, 1); } return true; }
  rows() { const out = [['Places seen', String(Math.min(6, this.i)), Math.min(6, this.i) * 250]]; if (this.clean) out.push(['Without a sound', String(this.clean), this.clean * 200]); if (this.stirs) out.push(['Times it stirred', String(this.stirs), -300 * this.stirs]); return [...out, ...(this.mercy?.() ?? [])]; }
  keep() { return { ...super.keep(), phase: this.phase, i: this.i, stirs: this.stirs, clean: this.clean }; }
  tellTest() { return `look ${this.i} noise ${this.noise.toFixed(2)} stirred ${this.stirs} lit ${!!this.inLight} v ${game.flight?.speed?.toFixed(0)} up ${(this.C.player.pos.y - this.hy).toFixed(0)} off ${this.far(this.at0(0, 0, 0, _v)).toFixed(0)} wake ${this.wakeT.toFixed(0)}`; }
  hit(p, pad) { this.at0(0, 0, 0, _v); return solid(p.x - _v.x, p.y - _v.y, p.z - _v.z, pad); }
  release() { this._glides(false); super.release(); const O = this.thing('crown'); if (O) { O.auto = true; O.lamps = null; O.mist = 0; O.dense = 0; O.show = 'bare'; O.y = 1700; O.tear = 0; O.spin = 0.006; O.open = 0; O.fold = 0; O.lens = 0; O.cold = 1; O.full = 0.25; O.beam = 0.55; } }
}
