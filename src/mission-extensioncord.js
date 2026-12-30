// "The Extension Cord", the sixty-fourth: evening, pouring rain. The Broker has turned Mercy Hill off: four hundred beds, and batteries for five minutes. There is a power barge, and there is cable, five kilometres of it on every reel. "You're kidding. An extension cord?"
// So he pulls it: hooks the end off a reel, low, and drags it over the roofs of the dark old town from mast to mast behind him. It hangs, it swings wide in the turns, it lies down on the roofs where he is too low, and slips off if he tears at it. Three runs: the barge to the
// Old Lady, the Old Lady to the water tower, the water tower up round the hill to the hospital's roof; and each time he plugs it in, the lights come on row by row. From the second on small drones come to saw it through.
// `Cord` runs it. No page in it: it runs in Node. The cable is a chain of points in plain numbers (`Rope`); what is seen of it is src/cord-show.js (job.rope, job.masts, job.cord).
import * as THREE from 'three';
import { Halcyon, at, me, foe, clamp, rnd, smooth } from './mission-halcyon.js';
import { over as houses } from './areas/city-solid.js';

const O = at('Mercy Hill'), M = p => { const q = O(p[0], p[1]); return [q.x, q.z]; }, B = (x, z, y) => ({ ...O(x, z), y });
// The three runs, metres of the map: the reel he takes the end from, the masts on the way (the last one is the socket), what lights up there
export const RUNS = [
  { from: [-2150, 640], masts: [[-3250, 420], [-4300, -330], [-5250, -1250], [-6200, -2130]], socket: 'The Old Lady', lights: ['oldwater'], sec: 9 },
  { from: [-6200, -2130], masts: [[-5520, -3150], [-4760, -4150], [-4180, -5250], [-4260, -6460]], socket: 'The water tower', lights: ['suburbs'], sec: 12 },
  { from: [-4260, -6460], masts: [[-4640, -7700], [-5300, -8900], [-6500, -9180], [-7420, -8450], [-6480, -7690]], socket: 'Mercy General', lights: ['mercy'], sec: 10 },
];
export const TALL = 105;          // metres a mast stands over the ground
export const CORD = {
  id: 'extension-cord', name: 'The Extension Cord', place: 'Mercy Hill', sky: 'downpour', hour: 'Evening, pouring rain', kind: 'low run', act: 7, area: 'city',
  blurb: 'Four hundred beds, five minutes of battery, and a very long cable.',
  medal: { name: 'The Extension Cord', text: 'Get the lights back on at Mercy General.' },
  checkpoints: true, bar: false,
  brief: ['a74Brief1', 't74Brief2', 'a74Brief3'],
  expect: 'You pull a cable across town. Fly low past the reel to hook it, then from mast to mast. No boost while you\'re towing, or it slips off. Too low, and it snags. At the last mast it plugs itself in.',
  suits: { by: 'turn', text: 'Anything that\'s happy at low speed.' },
  lives: 4, par: 270, ranks: { S: 8200, A: 6900, B: 5000, easy: { S: 7200, A: 6000, B: 4300 }, hard: { S: 9800, A: 8400, B: 6000 } },
  hints: { down: 'No boost while you\'re towing. Just steer from mast to mast.' },
  goal: { island: 'Mercy Hill', reach: 12000 },
  start: { at: { ...B(900, 1900, 260), toward: O(-2150, 640) } },
  words: { Reel: 'HOOK IT', Mast: 'MAST', Socket: 'PLUG IN', End: 'PICK IT UP', Saw: 'SAW' }, calls: { win: 'a74Win', limit: 'a74Dark' },
  phases: [
    { goal: 'Pull it to the Old Lady', plan: 'From the barge to the Old Lady', objective: { type: 'job' }, start: { toast: 'Hook the cable, low over the barge', say: 'a74Barge' }, rest: 0.1, mood: 'low' },
    { goal: 'Pull it to the water tower', plan: 'From there to the water tower', objective: { type: 'job' }, at: { ...B(-6900, -900, 320), toward: O(-6200, -2130) }, start: { toast: 'Next reel: on the cathedral', say: 't74Second' }, rest: 0.1, mood: 'low' },
    { goal: 'Pull it up to the hospital', plan: 'Around the hill, up to the hospital', objective: { type: 'job' }, at: { ...B(-3700, -5200, 320), toward: O(-4260, -6460) }, start: { toast: 'Last reel. Then the hill', say: 'a74Third' }, rest: 2.2, mood: 'fight' },
  ],
  plan: () => ({ centre: M([-4300, -4300]), span: 14500, aims: ['1.0', '1.1', '1.2'], lines: RUNS.map((r, i) => [
    { t: 0, ...me([M(r.from), ...r.masts.map(M)], 260), look: { at: M(r.masts[1]), d: 0.75, yaw: -18 + 16 * i, pitch: 34 } }, { t: 0.6, side: 'goal', ring: { at: M(r.masts.at(-1)), r: i === 2 ? 420 : 300, name: r.socket } },
    ...(i ? [{ t: 0.35, ...foe('drone', 4, 'Saws', M(r.masts[2]).map((v, k) => v + (k ? -900 : 1300)), M(r.masts[1]), 420) }] : [])]) }),
};

// ---- the cable: from the last thing that holds it to his tail a chain of points that fall, drag in the air and lie down on roofs; behind that the spans that hang from mast to mast and don't move any more
export const LINKS = 26, SPAN = 9;
export class Rope {
  constructor(ground) { this.ground = ground; this.p = new Float32Array(LINKS * 3); this.q = new Float32Array(LINKS * 3); this.hung = []; this.on = false; this.live = 0; this.glow = 0; this.low = 1e9; this.lies = 0; this.t = 0; }
  // (all in metres of the map) hooked: from the reel at a to his tail at b
  hook(a, b) { this.on = true; this.a = [...a]; const P = this.p; for (let i = 0; i < LINKS; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = this.q[i * 3 + k] = a[k] + (b[k] - a[k]) * i / (LINKS - 1); }
  // it runs over a mast's fork now: what lay before it hangs there for good, and the chain begins anew from here
  over(m) { const a = this.a, d = Math.hypot(m[0] - a[0], m[2] - a[2]), sag = Math.min(46, 8 + d * 0.030), s = []; for (let i = 0; i <= SPAN; i++) { const t = i / SPAN, x = a[0] + (m[0] - a[0]) * t, z = a[2] + (m[2] - a[2]) * t, y = Math.max(a[1] + (m[1] - a[1]) * t - sag * 4 * t * (1 - t), this.ground(x, z) + 1.5); s.push(x, y, z); } this.hung.push(s);
    const P = this.p, e = [P[(LINKS - 1) * 3], P[(LINKS - 1) * 3 + 1], P[(LINKS - 1) * 3 + 2]]; this.a = [...m]; const w = [...P]; for (let i = 0; i < LINKS; i++) { const t = i / (LINKS - 1), j = Math.min(LINKS - 1, Math.round((0.35 + 0.65 * t) * (LINKS - 1))); for (let k = 0; k < 3; k++) { const v = (m[k] + (e[k] - m[k]) * t) * (1 - t * 0.5) + w[j * 3 + k] * t * 0.5; P[i * 3 + k] = v; this.q[i * 3 + k] = v; } } }
  // it has slipped off: the free end goes down where it is, back to the last thing that holds it
  drop() { this.on = false; this.fallT = 0; }
  end() { return this.a; }
  step(dt, tail) {
    this.t += dt; if (!this.on) { if (this.fallT != null && this.fallT < 6) { this.fallT += dt; this._run(dt, null); } return; } this._run(dt, tail);
  }
  _run(dt, tail) {
    const P = this.p, Q = this.q, n = LINKS, L = (n - 1) * 3, h = Math.min(dt, 1 / 30), damp = Math.pow(0.42, h); for (let i = 1; i < n - (tail ? 1 : 0); i++) { const o = i * 3; for (let k = 0; k < 3; k++) { const v = (P[o + k] - Q[o + k]) * damp; Q[o + k] = P[o + k]; P[o + k] += v; } P[o + 1] -= 26 * h * h; }
    P[0] = this.a[0]; P[1] = this.a[1]; P[2] = this.a[2]; if (tail) { P[L] = tail[0]; P[L + 1] = tail[1]; P[L + 2] = tail[2]; const d = Math.hypot(tail[0] - P[0], tail[1] - P[1], tail[2] - P[2]); this.rest = Math.max(4, d * 1.035 / (n - 1)); }
    // (the reel pays out as he goes: it is always a little longer than the way to him, and hangs)
    const r = this.rest ?? 20; for (let it = 0; it < 7; it++) for (let i = 1; i < n; i++) { const a = (i - 1) * 3, b = i * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3; if (d <= r) continue; const wa = i === 1 ? 0 : 1, wb = tail && i === n - 1 ? 0 : 1, w = wa + wb; if (!w) continue; const f = (d - r) / d / w; P[a] += dx * f * wa; P[a + 1] += dy * f * wa; P[a + 2] += dz * f * wa; P[b] -= dx * f * wb; P[b + 1] -= dy * f * wb; P[b + 2] -= dz * f * wb; }
    this.n1 = ((this.n1 ?? 0) + 1) % 3; let low = 1e9, lies = 0; for (let i = 1; i < n - 1; i++) { const o = i * 3; if (i % 3 === this.n1 || !this.g) { this.g ??= new Float32Array(n); this.g[i] = this.ground(P[o], P[o + 2]); } const y = this.g[i] + 1.2, c = P[o + 1] - y; if (c < low) low = c; if (c < 0.4) { P[o + 1] = Math.max(P[o + 1], y); Q[o] += (P[o] - Q[o]) * 0.5; Q[o + 2] += (P[o + 2] - Q[o + 2]) * 0.5; lies++; } } this.low = low; this.lies = lies / (n - 2);
  }
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = {}, TAME = new Map();
export class Cord extends Halcyon {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.hush.reach = 2600; this.masts = []; this.run1 = -1; this.next = 0; this.state = 'reel'; this.pull = 0; this.snag = 0; this.lostN = w.lostN ?? 0; this.clean = w.clean ?? 0; this.cut = w.cut ?? 0; this.saws = []; this.sawn = w.sawn ?? 0; this.battery = w.battery ?? this.pick({ easy: 420, normal: 350, hard: 330 }); this.full = this.pick({ easy: 420, normal: 350, hard: 330 });
    this.rope = new Rope((x, z) => { const p = this.world(x, z, 0, _v), g = this.land(p.x, p.z); return Math.max(g, houses(x, z, -1)); }); this.old = []; this.cord = { on: false, pull: 0, low: 0, battery: 1, warn: '' };
    if (globalThis.document?.body && !globalThis.process?.versions?.node) import('./cord-show.js').then(m => { if (!this.gone) this.show = m.hang?.(this); }).catch(e => console.warn('The cable did not come:', e));
  }
  _top(x, z, up = TALL) { const p = this.world(x, z, 0, _v), g = this.land(p.x, p.z); return Math.max(g + up, houses(x, z, -1) + 22); }
  begin(n) {
    if (!this.dimmed) { this.dimmed = true; this.lit({ mercy: 0, oldwater: n > 0 ? 1 : 0, suburbs: n > 1 ? 1 : 0 }); }
    if (n === 0 && !this.wing) { this.wing = this.C.spawnFriends?.(1, { bearing: 48, distance: 170, hold: 12, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } this.after3(6.5, () => this.once('w74Kidding', 7, 0, 6)); }
    // (what the runs before have laid hangs there, whether he laid it in this flight or before a checkpoint)
    for (let k = this.old.length; k < n; k++) { const R = RUNS[k], r = new Rope(this.rope.ground), f = R.from; r.a = [f[0], this._top(f[0], f[1], k ? TALL : 26), f[1]]; for (const m of R.masts) r.over([m[0], this._top(m[0], m[1]), m[1]]); r.live = 1; this.old.push({ hung: r.hung, live: 1 }); }
    const R = RUNS[n]; this.run1 = n; this.stateT = this.mastT = 0; this.toldSaw = false; for (const s of this.saws) if (!s.done && s.e.alive) this.C.remove?.(s.e); this.saws.length = 0; this.sawing = null; this.sawsLeft = 0; this.masts = R.masts.map(([x, z], i) => ({ x, z, y: this._top(x, z), i, got: false, last: i === R.masts.length - 1 })); this.reel = { x: R.from[0], z: R.from[1], y: this._top(R.from[0], R.from[1], n ? TALL : 26) }; this.next = 0; this.state = 'reel'; this.rope.hung = []; this.rope.live = 0; this.rope.on = false; this.rope.fallT = null; this.pull = this.snag = 0; this.fell = false; this.wave = 0;
    if (n === 1) this.after3(27, () => this.once('b74Hello', 6, 0, 6)); if (n === 2) { this.after3(9, () => this.once('v74Beds', 6, 0, 7)); }
  }
  // his tail, metres of the map: the hook hangs some way under it
  _tail(m) { const P = this.C.player, f = P.fwd; return [m.x - f.x * 7, P.pos.y - f.y * 7 - 0.9, m.z - f.z * 7]; }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, m = this.map(P.pos, _q), S = this.cord, K = this.masts, tow = this.state === 'tow'; void n;
    if (!P.dead && !this.done9) { this.battery = Math.max(0, this.battery - dt); f.left = this.battery; if (this.battery < this.full * 0.5) this.once('t74Half', 6, 0, 7); if (this.battery < 45) this.once('t74Last', 8, 0, 7); if (this.battery <= 0 && !f.complete) { f.failed = 'The batteries ran out'; this.once('a74Dark', 9, 0, 6); } }
    S.on = true; S.battery = this.battery / this.full; S.tow = tow; if (P.dead) { if (tow) this._slip(false); return; }
    const near = q => Math.hypot(q.x - m.x, q.z - m.z);
    if (this.state === 'reel' || this.state === 'end') {
      const q = this.state === 'reel' ? this.reel : { x: this.rope.end()[0], y: this.rope.end()[1], z: this.rope.end()[2] }, d = near(q), hi = P.pos.y - q.y, more = clamp((this.stateT - 14) * 9, 0, 260), w = this.pick({ easy: 210, normal: 170, hard: 140 }) + more, h = this.pick({ easy: 280, normal: 230, hard: 190 }) + more * 0.5;      // (whoever circles round it without getting it finds it easier by and by)
      if (d < w && hi < h) { this.rope.hook([q.x, q.y, q.z], this._tail(m)); this.state = 'tow'; this.stateT = 0; this.mastT = 0; this.pull = 0; this.tell.boom?.(P.pos, 0.8, 'plugIn'); this.tell.toast(this.fell ? 'Got it again' : 'Hooked: no boost now', 'good'); this.once(['t74Hook', 't74Hook2', 't74Hook3'][this.run1], 7, 0.3, 7); this.towT = 0; }
      else if (d < w * 1.6 && hi >= h) { this.once('t74Low', 6, 0, 4); if ((this.sayT ?? -9) < this.t - 6) { this.sayT = this.t; this.tell.toast('Lower: it\'s right under you', 'warn'); } }
    } else if (tow) this._tow(dt, P, m, K);
    this.rope.step(dt, this.state === 'tow' ? this._tail(m) : null); this._saws(dt, m);
    if (this.film) { if (this.tell.boss?.()?.film !== this.film) this.film = null; else { this.filmT += dt; const k = this.filmT; this.eyeV.x -= 14 * dt; this.eyeV.y -= 5 * dt; void k; this.film.eye?.copy?.(this.eyeV); } }
    this.stateT = (this.stateT ?? 0) + dt; if (this.state === 'plug') { if (!this.sawsLeft) { this.state = 'in'; if (this.run1 === 2) this.done9 = true; } else { this.once('t74Switch', 8, 0.3, 7); if (!this.toldSaw) { this.toldSaw = true; this.tell.toast('Clear the saws off the cable', 'warn'); } } }
    // (plugged in: the glow runs along the cable, and the quarter wakes from there)
    if (this.state === 'in') { this.rope.live = Math.min(1, this.rope.live + dt / 2.2); if (this.rope.live >= 1 && !this.wave) { this.wave = 1; const R = RUNS[this.run1], k = K.at(-1); for (const q of R.lights) this.lights.set(q, 1, R.sec, [k.x, k.z]); this.tell.boom?.(this.world(k.x, k.z, 60, _v), 1, 'lightsOn'); this.once(['t74Lights', 't74Lights2', 't74Lights3'][this.run1], 8, 0.8, 8); this.waveT = this.t; if (this.run1 !== 1) this.after3(0.7, () => this._film(k)); if (this.run1 < 2) { const more = this.pick({ easy: 45, normal: 35, hard: 25 }); this.battery = Math.min(this.full, this.battery + more); this.tell.toast(`${more} more seconds for Mercy`, 'good'); } } if (this.wave) f.complete = this.t - this.waveT > (this.run1 === 2 ? 11 : 3.2); }
    S.pull = this.pull; S.low = this.snag; S.warn = tow ? (this.pull > 0.55 ? 'TOO FAST' : this.snag > 0.4 ? 'TOO LOW' : '') : '';
  }
  // the lights come on: he sees it for some seconds from where one sees it best, from before the hill or over the old town, and the wave runs toward the eye. (Any press ends it; src/boss.js, `glimpse`)
  _film(k) {
    const B = this.tell.boss?.(); if (!B?.glimpse || this.C.player.dead) return; const last = this.run1 === 2, e = last ? [k.x + 1050, k.z + 1250, 420] : [k.x + 1500, k.z + 1500, 330], a = last ? [k.x - 60, k.z - 120, 190] : [k.x - 300, k.z - 200, 0];
    const eye = this.world(e[0], e[1], 0, new THREE.Vector3()), to = this.world(a[0], a[1], 0, new THREE.Vector3()); eye.y = Math.max(e[2], this.rope.ground(e[0], e[1]) + 90); to.y = a[2]; this.eyeV = eye; this.eyeA = to; if (B.glimpse({ s: last ? 6.4 : 4.6, eye, at: to, fov: last ? 46 : 52 })) { this.film = B.film; this.filmT = 0; }
  }
  _tow(dt, P, m, K) {
    this.towT += dt; const F = this.C.flight, v = P.speed, q = K[this.next], held = F?.boost ?? 0, turn = F ? Math.max(0, Math.abs(F.g ?? 1) - 6.2) * 0.10 : 0;
    // it drags: he's slowed to some 350 knots by himself, and only a boost gets him over it
    const to = Math.max(168, (F?.stallSpeed ?? 90) * 1.4); if (F && held < 0.15 && F.speed > to) F.speed = Math.max(to, F.speed - 75 * dt);
    // (whoever dives on the hook has little room under him: the cable holds his tail down, and that lifts his nose before the roofs)
    if (F?._turnWorld && F.forward.y < -0.04 && F.flat > 0.05 && P.pos.y - this.rope.ground(m.x, m.z) + F.forward.y * v * 2.8 < 90) { F._turnWorld(F._level, Math.min(0.6 * dt, -F.pitch)); F._read(); }
    if (this.towT < 2) return;
    const ok = this.pick({ easy: 236, normal: 218, hard: 208 }), most = ok + 55, want = clamp((v - ok) / (most - ok), 0, 1.3) + turn; this.pull += (want - this.pull) * Math.min(1, dt * 1.6); if (this.pull > 0.5 && !this.toldFast) { this.toldFast = true; this.tell.toast('Easy: it\'s slipping', 'warn'); this.once('t74Fast', 7, 0, 5); } if (this.pull > 0.98) { this._slip(true); return; }
    // too low: it lies on the roofs, catches on chimneys, and that costs him speed until he climbs
    const over = P.pos.y - this.rope.ground(m.x, m.z), low = over < this.pick({ easy: 48, normal: 56, hard: 64 }); this.snag = clamp(this.snag + (low ? dt / 1.6 : -dt / 0.9), 0, 1); if (this.snag > 0.45 && !this.toldLow) { this.toldLow = true; this.tell.toast('Too low: it\'s catching on the roofs', 'warn'); this.once('t74Snag', 7, 0, 5); } if (this.snag >= 1) { if (F) F.speed = Math.max(to * 0.72, F.speed - 60 * dt); if ((this.jerkT = (this.jerkT ?? 0) - dt) <= 0) { this.jerkT = 1.1; this.tell.boom?.(P.pos, 0.5, 'wallScrape'); this.C.shake?.(0.25); } }
    // the next mast: near enough, and it runs over its fork
    if (!q) return; this.mastT += dt; const more = clamp((this.mastT - 20) * 9, 0, 240), d = Math.hypot(q.x - m.x, q.z - m.z), wide = more + (q.last ? this.pick({ easy: 230, normal: 190, hard: 160 })   : this.pick({ easy: 260, normal: 220, hard: 180 })), high = P.pos.y - q.y; if (d < wide && high > -70 && high < 260 + more) {
      q.got = true; this.mastT = 0; this.rope.over([q.x, q.y, q.z]); this.next++; if (d < 80) this.clean++; this.tell.beep?.(660 + 110 * this.next, 0.08, 0.15);
      if (q.last) { this.state = 'plug'; this.stateT = 0; this.rope.on = false; this.rope.fallT = null; this.rope.p.fill(0); this.pull = this.snag = 0; this.tell.boom?.(this.world(q.x, q.z, q.y, _v), 1, 'plugIn'); this.tell.toast('Plugged in!', 'good'); } else { this.tell.toast(d < 80 ? 'Right over the fork' : 'It\'s on the mast', 'good'); if (this.run1 && this.next === 1) this._send(); }
    }
    // (past it without it: the next one takes it as well, unless that is the socket)
    else if (!q.last && K[this.next + 1]) { const w = K[this.next + 1]; if (Math.hypot(w.x - m.x, w.z - m.z) < wide * 0.9 && !w.last) this.next++; }
  }
  // it slips off: the end lies at the last mast that has it, and there he takes it up again
  _slip(told) { this.lostN++; this.state = 'end'; this.stateT = 0; this.fell = true; this.rope.drop(); this.pull = 0; if (told) { this.tell.boom?.(this.C.player.pos, 0.9, 'cableSnaps'); this.tell.toast('It slipped off. Pick up the end', 'bad'); this.once('t74Slipped', 8, 0.2, 7); } }
  // four small drones with saws: past him and at the cable. Whoever gets there needs ten seconds to be through; it's cut at the last mast then
  _send() {
    let k0 = 0; const last = this.run1 === 2, N = this.pick(last ? { easy: 2, normal: 3, hard: 3 } : { easy: 1, normal: 2, hard: 2 }), a = this.masts[Math.min(this.masts.length - 1, this.next + 1)], b = this.masts[Math.max(0, this.next - 1)], dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1, p = O(a.x + dx / l * 1500, a.z + dz / l * 1500); const list = this.come(N, 'drone', p.x, p.z, 330, O(b.x, b.z), { hold: 60, gap: 130, tough: 0.5 }); for (const e of list) { let k = TAME.get(e.k); if (!k) TAME.set(e.k, k = { ...e.k, gunRange: 0, mslRange: 0, fireCone: 0 }); e.k = k; e.calm = true; this.saws.push({ e, at: 0, k: k0++, u: Math.random(), done: false, sits: false }); } this.once('w74Saws', 8, 0.2, 6); this.tell.toast('Saws, straight ahead', 'warn');
  }
  _saws(dt, m) {
    // (each has a piece of the cable of his own, flies there, sits down on it and saws so that sparks fly: they light him up, and whoever is lit can be locked on, dark or not)
    void m; const H = this.rope.hung, busy = this.state !== 'reel' && this.state !== 'in', long = this.pick({ easy: 46, normal: 36, hard: 27 }); let work = null, wd = 1e9, left = 0;
    for (const s of this.saws) { const e = s.e; if (s.done) continue; if (!e.alive) { s.done = true; this.cut++; this.once('t74Sawn', 5, 0.3, 5); continue; } if (s.home) continue; left++;
      e.hold = 9; const h = busy ? H[Math.min(H.length - 1, s.k)] : null, i = Math.floor((0.35 + 0.3 * s.u) * SPAN) * 3; let x, y, z; if (h) { x = h[i]; y = h[i + 1] + 3; z = h[i + 2]; } else { const a = this.rope.end(), t = this.t * 0.5 + s.u * 6.283; x = a[0] + Math.cos(t) * 160; z = a[2] + Math.sin(t) * 160; y = a[1] + 70; }
      const w = this.world(x, z, y, _v), own = s.p ??= e.pos.clone(), d = own.distanceTo(w), v = this.pick({ easy: 120, normal: 140, hard: 165 }); e.low = 4; s.on = !!h && (d < 30 || !!s.on && d < 160);      // (it flies its own way there, whatever the fight's pilot in it wants: that one held it off the ground, and over the hill it never sat down)
      if (s.on) { own.copy(w); e.pos.copy(w); e.vel?.setLength?.(1); } else { const k = Math.min(1, dt * v / Math.max(d, 1)); _w.subVectors(w, own); own.addScaledVector(_w, k); own.y = Math.max(own.y, this.land(own.x, own.z) + 25); e.pos.copy(own); e.vel?.copy?.(_w).setLength?.(v); }
      s.sits = s.on; e.shone = s.sits ? 1 : 0.4; const pd = e.pos.distanceTo(this.C.player.pos); if (h && pd < wd) { wd = pd; work = s; }
      if (s.sits) { s.at += dt; if (s.at > 1.2) this.once('t74Sawing', 8, 0, 5); if (s.at > 1.2 && !this.said1) { this.said1 = true; this.tell.toast('It\'s sawing: turn around, shoot it off', 'bad'); } if (s.at > long) { s.home = true; s.sits = false; e.shone = 0; this.home(e, 0.3, -1); this.sawn++; this._sawn(Math.min(H.length - 1, s.k)); return; } } }
    this.sawing = work; this.sawsLeft = left; const mate = this.wing?.pos && this.level !== 'hard'; if (work?.sits && work.at > long * 0.4 && mate && (this.mine9 ?? 0) < (this.level === 'easy' ? 3 : 1)) { this.mine9 = (this.mine9 ?? 0) + 1; this.once('w74Mine', 7, 0, 5); const e = work.e; this.after3(2.2, () => { if (e.alive) this.C._kill?.(e, 'missile', this.wing); }); }
  }
  // it's through: from there on it lies in the street, and the end is at the mast before
  _sawn(j) {
    const H = this.rope.hung, h = H[j]; if (!h) return; H.length = j; this.rope.a = [h[0], h[1], h[2]]; this.next = j; for (const k of this.masts) if (k.i >= j) k.got = false; this.lostN++; this.state = 'end'; this.stateT = 0; this.fell = true; this.rope.on = false; this.rope.fallT = 9; this.pull = 0; this.tell.boom?.(this.world(h[0], h[2], h[1], _v), 0.9, 'cableSnaps'); this.tell.toast('They cut it. Pick up the end', 'bad'); this.once('t74Slipped', 7, 0.4, 7);
  }
  points(put) {
    if (!this.reel) return; const k = this.masts[this.next]; if (this.state === 'reel') { const r = this.world(this.reel.x, this.reel.z, 0, _v); put(r.x, this.reel.y + 60, r.z, 'Reel'); } else if (this.state === 'end') { const a = this.rope.end(), r = this.world(a[0], a[2], 0, _v); put(r.x, a[1] + 40, r.z, 'End'); }
    else if (k && this.state === 'tow') { const r = this.world(k.x, k.z, 0, _v); put(r.x, k.y + 55, r.z, k.last ? 'Socket' : 'Mast'); }
    const w = this.sawing; if (w && (w.sits || this.state === 'plug')) put(w.e.pos.x, w.e.pos.y, w.e.pos.z, 'Saw');
  }
  rows() { const n = this.run1 + (this.state === 'in' ? 1 : 0); return [['Plugged in', `${Math.min(3, n)} of 3`, Math.min(3, n) * 900], ...(this.clean ? [['Right over the fork', String(this.clean), this.clean * 120]] : []), ...(this.cut ? [['Saws stopped', String(this.cut), this.cut * 150]] : []), ...(this.battery > 0 ? [['Battery left', `${Math.round(this.battery)} s`, Math.round(this.battery * 6)]] : []), ...(this.lostN === 0 && n >= 3 ? [['Never let go', 'Yes', 700]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), battery: Math.max(this.battery, this.pick({ easy: 200, normal: 150, hard: 115 })), lostN: this.lostN, clean: this.clean, cut: this.cut, sawn: this.sawn }; }
  driven(e) { if (this.saws.some(s => s.e === e)) { this.leaving.delete(e); return; } super.driven(e); }
  tellTest() { const m = this.map(this.C.player.pos, {}), k = this.masts[this.next]; return `${this.state} run ${this.run1} mast ${this.next} ${k ? Math.round(Math.hypot(k.x - m.x, k.z - m.z)) : '-'} m, pull ${this.pull.toFixed(2)} snag ${this.snag.toFixed(2)} lies ${this.rope.lies.toFixed(2)} bat ${Math.round(this.battery)} lost ${this.lostN} saws ${this.saws.filter(s => !s.done).length} at ${Math.round(m.x)} ${Math.round(m.z)}`; }
  release() { this.gone = true; this.show?.gone?.(); this.show = null; super.release(); for (const s of this.saws) if (s.e.alive) this.C.remove?.(s.e); this.saws.length = 0; }
}
void rnd; void smooth;
