// "Wake-Up Call", the seventy-eighth. The blue hour, lamps on the quays, mist on the river. Tomorrow there's a fight over Signet, and four hundred thousand people have to be in their cellars; nobody can tell them: the Charter has locked the bells, nine years
// ago. But you don't need a rope to ring a bell: past it, close, faster than sound, and it rings. That's what is new in his hands: at a tower as near as he dares and as fast as he can, then slow, turn, find the next. Seven bells, and they don't go in a row:
// it's a tune (`TUNE`). Low over the slates he's safe; higher up the searchlights of the Middle Wall have him, and then the guns. The last one, Big Margaret, weighs eleven tons: she wants him three times, each time while she's still swinging.
// Wherever a bell has rung a ring runs out over the roofs, the windows light up behind it, and some seconds later the lamps go down the stairs into the cellars (scenery.charter.wake: src/areas/charter-city.js). Then every small bell rings by itself, and it gets light.
// `WakeUp` runs it. No page in it: it runs in Node. What is seen of it (beams, the ring in the air, pigeons, the tuning mark): src/wakeup-show.js.
import * as THREE from 'three';
import { Charterlands, CHARTER, at, me, clamp, p2 } from './mission-charterlands.js';
import { BELLS, WALLS, LEVEL } from './areas/charter-plan.js';
import { game } from './game.js';

const G0 = CHARTER.Signet, A = at('Signet');
// The tune: which tower comes when (numbers in BELLS), and what he's asked for in each part. The note is the step's: bell1 to bell7
export const TUNE = [0, 3, 1, 4, 2, 5, 6], PARTS = [[0, 2], [2, 5], [5, 7]];
const KNOCKS = 3, LOW = 92,          // (LOW: metres over the streets under which the lights can't come)
   T = i => BELLS[TUNE[i]], NEAR = { easy: 125, normal: 100, hard: 80 }, OVER = 45;      // (metres from a tower's wall that are near enough; so many over its top still count)
const start = { x: -300, z: 150 }, lead = (i, back) => { const a = T(i), b = i ? T(i - 1) : start, d = Math.hypot(a.x - b.x, a.z - b.z); return { x: a.x - (a.x - b.x) / d * back, z: a.z - (a.z - b.z) / d * back }; };
export const WAKEUP = {
  id: 'wake-up-call', name: 'Wake-Up Call', place: 'Signet', sky: 'curfew', hour: 'Before sunrise', kind: 'low run', act: 8, area: 'charter',
  blurb: 'Seven bells, no ropes. You\'ll have to do it with the noise.',
  medal: { name: 'Wake-Up Call', text: 'Wake up Signet before the sun does.' },
  checkpoints: true, bar: false,
  brief: ['a88Brief1', 'v88Brief2', 'a88Brief3'],
  expect: 'Pass each marked tower close, and faster than sound: hold the burner, or dive. Slow down to turn. Stay low over the roofs and the searchlights can\'t find you.',
  suits: { by: 'fast', text: 'Something quick that turns well. Any of them can do it.' },
  lives: 4, par: 260, ranks: { S: 7300, A: 6000, B: 4200, easy: { S: 6000, A: 4900, B: 3300 }, hard: { S: 9400, A: 7900, B: 5200 } },
  hints: { late: 'Burner on the straight, brakes for the turn. You\'ve only got to be fast right at the tower.', down: 'Go past a tower with half its width between you. Low over the roofs the lights can\'t find you.' },
  goal: { island: 'Signet', reach: 9000 },
  start: { at: { ...A(start.x, start.z), y: 330, toward: A(T(0).x, T(0).z) } },
  words: { Bell: 'RING', Again: 'AGAIN' },
  calls: { win: 'v88Win' },
  phases: [
    { goal: 'Ring the first two bells', plan: 'Two bells, close and fast', objective: { type: 'job' }, start: { toast: 'Past the tower, faster than sound', say: 'v88Home' }, rest: 1, mood: 'charter' },
    { goal: 'Three more. Stay low', plan: 'Three more, under the searchlights', objective: { type: 'job' }, at: { ...A(lead(2, 3000).x, lead(2, 3000).z - 500), y: 300, toward: A(T(2).x, T(2).z) }, start: { toast: 'Searchlights: stay low', say: 'v88Light' }, rest: 1, mood: 'charter' },
    { goal: 'The Sixth, then Margaret', plan: 'The Sixth, and Big Margaret', objective: { type: 'job' }, at: { ...A(lead(5, 4200).x, lead(5, 4200).z), y: 300, toward: A(T(5).x, T(5).z) }, start: { toast: 'Two left', say: 'v88Two' }, rest: 1, mood: 'charter' },
  ],
  plan: () => { const q = i => p2(A(T(i).x, T(i).z)), way = (a, b) => TUNE.slice(a, b).map((_, k) => q(a + k)); return { centre: [0, 600], span: 13500, aims: ['1.0', '1.1', '1.2'], lines: [
    [{ t: 0, ...me([p2(A(3100, -620)), q(0)], 330), look: { at: [0, 300], d: 1.6, yaw: -20, pitch: 40 } }],
    [{ t: 0, side: 'goal', ring: { at: q(0), r: 330, name: 'First' }, look: { at: [-400, -1900], d: 1.18, yaw: 10, pitch: 38 } }, { t: 0.25, side: 'goal', ring: { at: q(1), r: 330, name: 'Then this one' } }, { t: 0.5, side: 'me', path: way(0, 5), h: 160 }],
    [{ t: 0.05, side: 'goal', ring: { at: q(6), r: 430, name: 'Big Margaret, twice' }, look: { at: [300, 2200], d: 1.1, yaw: -20, pitch: 34 } }, { t: 0.4, side: 'me', path: way(4, 7), h: 160 }],
  ] }; },
};

const _v = new THREE.Vector3(), _m = {};
export class WakeUp extends Charterlands {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.rung = Array(7).fill(false); this.at7 = Array(7).fill(-1); this.next = 0; this.sour = w.sour ?? 0; this.clean = w.clean ?? 0; this.tries = 0; this.lit = 0; this.seenT = w.seenT ?? 0; this.found = 0; this.swing = 0; this.margaret = 0; this.end = 0; this.near = 0; this.fast = 0; this.d = 1e9; this.hum = 0; this.sourT = 0; this.passed = 1e9; this.gunT = 0; this.waves = []; this.hide = 0; this.hid = !!w.hid;
    this.lights = this._lights();
    if (globalThis.document?.body && !globalThis.process?.versions?.node) import('./wakeup-show.js').then(m => { if (!this.released) this.show = m.wakeup(this); }).catch(e => console.warn('The bells ring unseen:', e));
  }
  // ---- eight searchlights on the Middle Wall's towers, the ones his way goes past
  _lights() {
    const W = WALLS[1].towers, want = [-2.55, -2.1, -1.62, -1.15, -0.62, -0.05, 0.62, 1.25]; return want.map((a, i) => { let b = W[0], bd = 9; for (const t of W) { const e = Math.abs(Math.atan2(Math.sin(Math.atan2(t.z + 2000, t.x - 9000) - a), Math.cos(Math.atan2(t.z + 2000, t.x - 9000) - a))); if (e < bd) { bd = e; b = t; } } return { x: b.x, z: b.z, y: LEVEL.city + 102, a0: a, a, e: 0.4, w: 0.16 + 0.05 * (i % 3), p: i * 1.9, on: false, has: 0 }; });
  }
  get city() { return this.tell.scenery?.()?.charter ?? game.scenery?.charter ?? null; }
  begin(n) {
    const [a, b] = PARTS[n]; this.next = a; this.clock = this.pick([{ easy: 175, normal: 135, hard: 108 }, { easy: 230, normal: 178, hard: 142 }, { easy: 235, normal: 185, hard: 150 }][n]); void b; this.margaret = 0; this.swing = 0; this.tries = 0; this.passed = 1e9;
    for (let i = 0; i < a; i++) if (!this.rung[i]) { this.rung[i] = true; this.at7[TUNE[i]] = 9000; this.city?.wake?.(TUNE[i], 9000, 4700); }      // (taken up again: whoever is awake is down in the cellar already)
    if (n === 0) { for (let i = 0; i < 7; i++) this.city?.wake?.(i, -1, 0); const c = this.city?.city; if (c) c.awake = 1; this.after3(8, () => this.once('a88How', 7, 0, 9)); this.after3(1.5, () => { if (!this.rung[0]) this.tell.toast('Hold the burner. Go close.', 'info'); }); }
    if (n === 1) { this.after3(21, () => this.once('c88Noise', 6, 0, 10)); this.after3(30, () => this.once('e88Who', 6, 0, 8)); if (this.level === 'hard') this.after3(34, () => { if (this.next >= PARTS[1][1]) return; this.guards = this.come(2, 'fighter', -4600, 2600, 700, { x: 0, z: -2600 }, { hold: 7, gap: 110 }); }); }
    if (n === 2) this.tell.scenery?.()?.prepareSky?.('firstgold'); if (n === 2) this.after3(9, () => this.once('x88Cellar', 5, 0, 9));
  }
  get tower() { return this.next < 7 && !(this.hide > 0) ? TUNE[this.next] : null; }      // (which of the seven is next)
  need() { const f = this.C.flight, top = 500 * (f?.tune?.top ?? 1) / 340; return Math.min(1, 0.90 * top) * this.pick({ easy: 0.96, normal: 1, hard: 1 }); }      // (the speed of sound; for who can hardly reach it a little less)
  // metres from his jet to a tower's wall (over its top: farther)
  _off(b, m, y) { const d = Math.max(0, Math.hypot(m.x - b.x, m.z - b.z) - b.half), up = y - (b.level + b.high); return up > 0 ? Math.hypot(d, up > OVER ? up * 3 : up) : d; }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, [a, b] = PARTS[n]; const m = this.map(P.pos, _m), mach = (C.flight?.mach ?? P.vel.length() / 340), need = this.need(), R = NEAR[this.level]; this.m9 = m;
    this._wake(dt); this._beams(dt, n, m); f.total = b - a + (n === 2 ? KNOCKS - 1 : 0); f.done = Math.min(f.total, this.next - a + (n === 2 ? this.end ? KNOCKS - 1 : this.margaret : 0));
    if (this.end) { this._dawn(dt); return; }
    if (this.hide > 0) { this._hides(dt, m); return; }
    const i = this.next, t = T(i), d = this._off(t, m, P.pos.y); this.d = d; this.near = clamp(1.12 - Math.max(0, d - R) / 900, 0, 1); if (d <= R) this.near = 1; this.fast = clamp(mach / need, 0, 1.15); this.clock -= P.dead ? 0 : dt;
    if (this.swing > 0 && (this.swing -= dt) <= 0) { this.margaret = 0; this.swing = 0; this.tell.toast('She\'s stopped swinging: start over', 'bad'); this.once('a88Stop', 7, 0, 8); }
    f.left = this.swing > 0 ? this.swing : this.clock < 50 ? Math.max(0, this.clock) : undefined; if (this.clock <= 0) { f.failed = 'late'; this.once('a88Late', 9, 0, 9); return; }
    if (P.dead) { this.passed = 1e9; return; }
    // the right one: near enough and fast enough at the same time, and it rings
    if (d <= R && mach >= need && !(this.swing > 0 && this.pt - this.markT < 3.5)) { this._ring(i, n); return; }
    // past it: what was missing?
    if (d < this.passed) { this.passed = d; if (d < 260) this.best9 = Math.max(this.best9 ?? 0, mach); } else if (this.passed < 420 && d > this.passed + 120) {
      const near1 = this.passed <= R, fast1 = (this.best9 ?? 0) >= need, high = P.pos.y > t.level + t.high + OVER; this.passed = 1e9; this.best9 = 0; if (this.pt - (this.markT ?? -9) > 4) { this.tries++; if (near1) { this.tell.toast('Close enough, but too slow', 'info'); this.once('a88Slow', 7, 0, 6); this.tell.boom?.(P.pos, 0.25, 'bellSour'); } else { this.tell.toast(high ? 'Too high: she can\'t hear you up here' : fast1 ? 'Fast enough, but too far out' : 'Closer, and faster', 'info'); if (fast1) this.once('a88Wide', 7, 0, 6); } }
    } else if (d > 900) { this.passed = 1e9; this.best9 = 0; }
    // the wrong one: a sour note, and some seconds gone
    if ((this.sourT -= dt) <= 0 && mach >= need) for (let k = i + 1; k < 7; k++) if (this._off(T(k), m, P.pos.y) < 60) { this.sourT = 7; this.sour++; this.clock -= 6; this.city?.ring?.(TUNE[k], 0.35); this.tell.boom?.(this._where(k), 0.9, 'bellSour'); this.tell.toast('Not that one yet', 'bad'); this.once('a88Wrong', 7, 0, 8); break; }
  }
  // The third bell has woken the guards as well: no more ringing until they've lost him. Down over the slates, slow, out of the light, till the bar is empty
  _hides(dt, m) {
    const f = this.facts, P = this.C.player, low = P.pos.y < LEVEL.city + LOW + 6 && this.lit < 0.1; void m; this.near = this.fast = 0; this.d = 1e9; if (low && !P.dead) this.hide -= dt; else if (!this.lowT || this.pt - this.lowT > 7) { this.lowT = this.pt; if (this.hide < this.hide0 - 0.5) this.tell.toast('Lower, right over the roofs', 'info'); }
    f.left = Math.max(0, this.hide); f.done = this.next - PARTS[1][0]; if (this.hide <= 0) { this.hide = 0; this.hid = true; f.left = undefined; this.tell.toast('They\'ve lost you. Next bell', 'good'); this.markT = this.pt; }
  }
  _where(i, y = 0) { const t = T(i); return this.world(t.x, t.z, t.level + t.high * 0.7 + y, _v); }
  _ring(i, n) {
    const P = this.C.player, t = T(i), k = TUNE[i]; this.markT = this.pt; this.passed = 1e9; this.best9 = 0; const last = i === 6, first = last && this.margaret < KNOCKS - 1;
    this.city?.ring?.(k, first ? 0.3 + 0.3 * this.margaret : 1); const p = this._where(i); this.tell.boom?.(p, 1, `bell${i + 1}`); this.tell.boom?.(P.pos, 1, 'soundBarrier'); this.tell.boom?.(p, 0.8, 'pigeonsUp'); this.waves.push({ i: k, t: 0, x: t.x, z: t.z }); this.show?.rang?.(k, P, this); if (!last || first) this._moment(k, t, P, i % 2 === 0);
    if (first) { this.margaret++; this.swing = this.pick({ easy: 48, normal: 38, hard: 29 }); this.tell.toast(this.margaret === 1 ? 'She\'s swinging: turn around, again!' : 'Higher! Once more!', 'good'); this.once('a88Twice', 8, 0.4, 8); return; }
    if (!this.tries) this.clean++; this.tries = 0; this.rung[i] = true; this.at7[k] = 0; this.next++;
    const left = PARTS[n][1] - this.next; if (i < 6) this.tell.toast(['That\'s one', 'Two', 'Three', 'Four', 'Five', 'Six. One to go'][i], 'good');
    const say = [['v88One', 'a88Turn'], ['w88Windows'], ['v88Three'], ['w88Tune', 'v88Words'], ['v88Street'], ['v88Marg'], []][i]; say.forEach((q, j) => this.once(q, 6, (i === 4 ? 6 : i === 1 ? 4 : 1.2) + j * 3.6, 12 + j * 4));
    if (last) { this.end = 0.01; this.facts.left = undefined; for (const e of this.guards ?? []) if (e.alive) this.home(e, 1, 0.4); return; }
    if (i === 2 && !this.hid) { this.hide0 = this.hide = this.pick({ easy: 9, normal: 12, hard: 15 }); this.lit = 0; this.after3(1.4, () => { this.tell.toast('They heard that. Hide: roof height', 'bad'); this.once('a88Lit', 7, 0, 7); }); }
    if (left <= 0) this.facts.complete = true;
  }
  // the moment itself: time goes slow for half a second; and every other time he sees it from beside the belfry: the bell swinging, the shell of mist, the ring, the pigeons
  _moment(k, t, P, film) {
    const B = this.tell.boss?.(); if (!B) return; B.slowT = 0; if (!film || !B.glimpse || P.dead) return; const q = this.map(P.pos, _m), l = Math.hypot(P.vel.x, P.vel.z) || 1, ux = P.vel.x / l, uz = P.vel.z / l, side = (q.x - t.x) * -uz + (q.z - t.z) * ux > 0 ? 1 : -1, b = this.city?.bellOf?.(k), w = b?.wide ?? 9, y = (b?.y ?? 100) + 5;
    const at = (a, c, h) => this.world(t.x + ux * a - uz * side * c, t.z + uz * a + ux * side * c, h, new THREE.Vector3()); B.glimpse({ s: 2.1, eye: at(t.half + 44 + w, t.half * 0.4 + 26, y), at: at(0, w * 0.6, y - 5), fov: 64 });
  }
  // the ring goes out over the roofs at the speed of sound, and the windows light up behind it; a quarter of a minute later the lamps go down
  _wake(dt) { for (let k = 0; k < 7; k++) if (this.at7[k] >= 0 && this.at7[k] < 9000) { this.at7[k] = Math.min(9000, this.at7[k] + 340 * dt); this.city?.wake?.(k, this.at7[k], k === 6 ? 1500 : 4700); } for (const w of this.waves) w.t += dt; if (this.waves.length > 3) this.waves.shift(); }
  // ---- the lights go to and fro by themselves; one that has him follows him, not as fast as he can fly. Low over the roofs he's under them
  _beams(dt, n, m) {
    const P = this.C.player, y = P.pos.y, live = n >= 1 && !this.end && !P.dead; let got = 0; const t = this.t, low = y < LEVEL.city + LOW;
    for (const L of this.lights) {
      L.on = n >= 1 || n === 0 && this.next >= 1; const dx = m.x - L.x, dz = m.z - L.z, dh = y - L.y, d = Math.hypot(dx, dz); const near9 = Math.atan2(dz, dx), hunt = this.hide > 0 ? 0.65 : 0.30, wa = L.a0 + (d < 3600 ? hunt : 0) * Math.atan2(Math.sin(near9 - L.a0), Math.cos(near9 - L.a0)) + (0.9 - hunt) * Math.sin(t * L.w * (this.hide > 0 ? 2.2 : 1.3) + L.p), we = clamp(0.16 + 0.15 * Math.sin(t * L.w * 1.7 + L.p * 2.1), 0.02, 0.5);
      const a = Math.atan2(dz, dx), e = Math.atan2(dh, d), off = Math.hypot(Math.atan2(Math.sin(a - L.a), Math.cos(a - L.a)) * Math.cos(L.e), e - L.e), sees = live && !low && d < 3400 && off < 0.075 + 30 / Math.max(d, 200); if (sees) got = 1; L.has = clamp(L.has + (sees ? dt * 2 : -dt * 0.7), 0, 1);
      const k = L.has > 0.15 ? 1 : 0, ta = k ? a : wa, te = k ? clamp(e, 0.10, 1.2) : we, v = (k ? 0.24 : 0.35) * dt; L.a += clamp(Math.atan2(Math.sin(ta - L.a), Math.cos(ta - L.a)), -v, v); L.e += clamp(te - L.e, -v, v); if (this.end) L.e = Math.max(L.e - dt * 0.1, 0.1);
    }
    this.lit = clamp(this.lit + (got ? dt : -dt * 1.4), 0, 4); if (got) this.seenT += dt; const S = this.pick({ easy: 2.6, normal: 1.9, hard: 1.4 });
    if (this.lit > 0.35 && !this.inLight) { this.inLight = true; this.tell.toast('You\'re in the light: get down', 'bad'); if (n > 1 || this.next > 2) this.once('a88Lit', 7, 0, 7); } else if (this.lit <= 0) this.inLight = false;
    if (this.lit > S && (this.gunT -= dt) <= 0) { this.gunT = 0.75; this.found++; const F = this.fence, v = P.vel, r = () => (Math.random() * 2 - 1) * 46; F.burst(P.pos.x + v.x * 0.35 + r(), P.pos.y + v.y * 0.35 + r() * 0.6, P.pos.z + v.z * 0.35 + r(), 1.1, 7, 0.05, true); this.tell.boom?.(P.pos, 0.8, 'flakNear'); if (Math.random() < 0.6) this.C._hurt?.(this.pick({ easy: 3, normal: 4.5, hard: 5 }) * this.C.level.hit * (this.C.up?.hit ?? 1), 'flak'); }
  }
  // ---- all of them, by themselves: the sky turns, the lamps are down, nobody is in the streets
  _dawn(dt) {
    const was = this.end; this.end += dt; const e = this.end, at = s => was < s && e >= s, c = this.city?.city; this.near = this.fast = 0;
    if (at(1.2)) { const S = this.tell.scenery?.(); try { S?.changeSky?.('firstgold', 12); } catch (e) { S?.setSky?.('firstgold'); } } if (at(2.4)) { this.tell.boom?.(this.C.player.pos, 1, 'bellsAll'); for (let i = 0; i < 7; i++) this.city?.ring?.(i, 1); this.tell.toast('All of them, all by themselves', 'good'); this.show?.all?.(); } if (at(3.2)) this.once('w88All', 7, 0, 9); if (at(6.4)) this.once('v88AllAnswer', 7, 0, 9);
    // (his last look at it: down a street at chimney height, while the lamps go down the stairs, then up over the roofs to the first gold on Big Margaret)
    if (at(2.6) && !this.C.player.dead) { const B = this.tell.boss?.(); this.pan = B?.glimpse?.({ s: 13.2, eye: this.world(9911, 805, 40, new THREE.Vector3()), at: this.world(10111, 1423, 24, new THREE.Vector3()), fov: 60 }) ? B.film : null;
      // (and he himself is over the roofs again, the sun behind him, the town before him, when he has it back)
      const F = this.C.flight; if (this.pan && F?._sync) { this.world(12300, 500, 300, F.pos); F.heading = 75 * Math.PI / 180; F.pitch = 0; F.bank = 0; F.speed = 190; F._sync(); } }
    if (this.pan?.eye) { const u = clamp((e - 2.6) / 13, 0, 1), go = u * u * (3 - 2 * u), up = clamp((u - 0.42) / 0.5, 0, 1), k = up * up * (3 - 2 * up); this.world(9911 + 150 * go + 60 * k, 805 + 460 * go, 38 + 128 * k, this.pan.eye); this.world(10111 + (8800 - 10111) * k, 1423 + (1600 - 1423) * k, 24 + 78 * k, this.pan.at3); }
    if (c) c.awake = clamp(1 - (e - 4) / 8, 0, 1); if (e > 15.6 && !this.C.player.dead) this.facts.complete = true;
  }
  points(put, n) { if (this.end || n < 0 || this.hide > 0) return; const i = this.next; if (i > 6) return; const t = T(i), p = this.world(t.x, t.z, 0, _v); put(p.x, t.level + t.high * 0.68, p.z, this.swing > 0 ? 'Again' : 'Bell'); }
  rows() { const free1 = Math.round(this.seenT) === 0; return [...super.rows(), ['Bells on the first pass', `${this.clean} of 7`, this.clean * 400], ...(this.sour ? [['Sour notes', String(this.sour), 0]] : [['No sour note', '', 700]]), ...(free1 ? [['Never in the light', '', 1000]] : [])]; }
  keep() { return { ...super.keep(), hid: this.hid, sour: this.sour, clean: this.clean, seenT: this.seenT }; }
  release() { this.released = true; super.release(); this.show?.release?.(); const c = this.city; for (let i = 0; i < 7; i++) c?.wake?.(i, -1, 0); if (c?.city) c.city.awake = 1; }
}
void G0;
