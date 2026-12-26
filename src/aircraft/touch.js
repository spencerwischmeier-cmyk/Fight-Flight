// The wheels meet the ground (the DETAIL bot's, round 14). In the air the legs hang a hand's breadth longer than they stand;
// as the wheels come down they take that up, press in and come back, the nose leg a moment after the main ones, and the
// aircraft's body sinks and rises on them. The wheels spin up, and after a hard stop at night the brakes glow dull red.
//
// src/jet.js calls update() after the pilot's inputs are eased and before the parts are turned: it writes the inputs `press`
// and `dip` (metres, up the leg), `spin` and `spinN` (radians). lean() then moves the whole aircraft by what the legs have given.
// What it goes by: the landing being flown (game.landing.run), the take-off film, or, in a replay, only hit(). In the
// flight itself, wheels up, it returns at once.
import * as THREE from 'three';
import { on, game } from '../game.js';
import { SQUAT, leanOnNose } from './hook.js';
import { FIFTH, OPENING, wheelOf } from './gear.js';

export const HANG = 0.11, DEEPEST = 0.18;              // how much longer a leg hangs than it stands, and the most it gives, in metres
const SPRING = 8, DAMP = 0.38, SHOWN = 24;             // (rad/s; and the fastest a wheel is SHOWN to turn: quicker, its holes would seem to stand or run backward)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const _p = new THREE.Vector3(), _u = new THREE.Vector3();

export class Touch {
  constructor() {
    this.main = { x: 0, v: 0 }; this.nose = { x: 0, v: 0 };      // how far each leg has given beyond where it stands, and how fast
    this.w = this.wN = 0; this.a = this.aN = 0;                  // the wheels: how fast they turn, and how far
    this.heat = 0; this.stood = null; this.busy = false; this.glow = null; this.sparked = 0;
    this.off = on('landing:wheels', (k, front) => this.hit(Math.abs(k), front));
  }
  // the wheels meet the ground: k about 1 for an ordinary landing
  hit(k = 1, front = false) {
    if (front) this.nose.v = Math.max(this.nose.v, 1.15 * k);
    else this.main.v = Math.max(this.main.v, clamp((0.75 + 0.3 * (game.landing?.on ? game.landing.run?.marks?.sink ?? 1.6 : 1.6)) * k, 0, 2.3));
    this.busy = true;
  }
  rest() {
    this.main.x = this.main.v = this.nose.x = this.nose.v = 0; this.w = this.wN = this.a = this.aN = 0; this.heat = 0; this.stood = null; this.busy = false;
    if (this.glow) this.glow.visible = false;
  }
  // `gear`: anchors.gear, `input`: the eased inputs (written to), `film`: the take-off film is on
  update(dt, flight, gear, input, film = false) {
    if (!(input.gear > 0.001) || !(gear?.length >= 3)) { if (this.busy || this.stood) this.rest(); input.press = input.dip = input.spin = input.spinN = 0; return; }
    let front = gear[0], back = gear[0];
    for (const p of gear) { if (p.z < front.z) front = p; if (p.z > back.z) back = p; }
    // how high the main wheels, and the nose wheel, would be over the ground on legs of the length they stand at
    const run = game.landing?.on ? game.landing.run : null, c = Math.cos(flight.pitch ?? 0), s = Math.sin(flight.pitch ?? 0), yM = back.y * c - back.z * s, yN = front.y * c - front.z * s;
    let h = 0;
    if (film) { if (!this.stood || game.takeoff.t < 0.05) { this.rest(); this.stood = { y: flight.pos.y + yM }; } h = Math.max(0, flight.pos.y + yM - this.stood.y); }
    else if (run) h = Math.max(0, run.h);
    const hN = Math.max(0, h + yN - yM), down = run ? run.phase !== 'air' && h < 0.02 : film ? h < 0.02 : true, out = HANG * smooth(0.9, 1, input.gear);
    this.busy = true;
    if (run?.phase === 'air' && h > 1) this.heat = 0;
    if (dt > 0) {
      const go = Math.max(0, (flight.speed ?? 0) - (run?.over ?? 0)), acc = flight.accel ?? 0;
      // braking puts the weight on the nose leg, and it comes up again as he stops; pushing away takes some off it, and engines run up against the brakes push it down
      const lean = !down || hN > 0.02 || input.squat > 0.01 || run?.deck || (film && game.takeoff.plan?.ship) ? 0 : film && go < 0.5 ? 0.055 * smooth(0.3, 1, flight.spool ?? 0) : clamp(-acc / 12, -0.5, 1) * 0.05;
      this._spring(this.main, 0, dt); this._spring(this.nose, lean, dt);
      const R = 0.36, k = 1 - Math.exp(-dt * 9), slow = Math.exp(-dt * 0.25);
      this.w = h < HANG * 0.6 && (down || run) ? this.w + (go / R - this.w) * k : this.w * slow;
      this.wN = hN < HANG * 0.6 && (down || run) ? this.wN + (go / R - this.wN) * k : this.wN * slow;
      this.a = (this.a + Math.min(this.w, SHOWN) * dt) % FIFTH; this.aN = (this.aN + Math.min(this.wN, SHOWN) * dt) % FIFTH;
      if (down && !run?.deck && flight.brake > 0.2 && acc < 0) this.heat = Math.min(1, this.heat - acc * go * dt / 2300);
      else this.heat *= Math.exp(-dt * 0.02);
    }
    input.press = Math.max(-out, this.main.x - h); input.dip = Math.max(-out, this.nose.x - hN);
    input.spin = this.a; input.spinN = this.aN;
  }
  _spring(L, to, dt) {
    for (let left = Math.min(dt, 0.25); left > 1e-6; left -= 1 / 120) {
      const d = Math.min(left, 1 / 120);
      L.v += (-SPRING * SPRING * (L.x - to) - 2 * DAMP * SPRING * L.v) * d; L.x += L.v * d;
      if (L.x > DEEPEST) { L.x = DEEPEST; L.v = Math.min(0, L.v); } else if (L.x < -HANG / 2) { L.x = -HANG / 2; L.v = Math.max(0, L.v); }
    }
  }
  // the whole aircraft, already where the flight has it, on legs that have given (and on the catapult's `squat`)
  lean(group, gear, squat = 0) {
    const k = squat + (this.nose.x - this.main.x) / SQUAT;
    if (Math.abs(k) > 0.001) leanOnNose(group, gear, k);
    if (this.main.x) group.position.sub(_u.set(0, this.main.x, 0).applyQuaternion(group.quaternion));
  }
  // The brakes, deep in the main wheels' hubs, dull red after a hard stop in the dark. One draw call, and only while they glow.
  brakes(group, model, press, dark) {
    const lit = this.heat > 0.3 ? smooth(0.3, 0.95, this.heat) * smooth(0.25, 0.7, dark) : 0;
    if (lit < 0.01) { if (this.glow) this.glow.visible = false; return; }
    if (!this.glow || this.glow.userData.of !== model) this._ring(group, model);
    if (!this.glow) return;
    if (this.glow.parent !== group) group.add(this.glow);
    this.glow.visible = true; this.glow.position.y = this.glow.userData.y + press; this.glow.rotation.x = -this.a; this.glow.material.color.setRGB(0.34 * lit, 0.026 * lit * lit, 0.004 * lit * lit);
  }
  _ring(group, model) {
    if (this.glow) { this.glow.parent?.remove(this.glow); this.glow.geometry.dispose(); this.glow.material.dispose(); this.glow = null; }
    const W = wheelOf(model.id), gear = model.anchors?.gear; if (!W || !(gear?.length >= 3)) return;
    // (seen through the openings of the hubs, turning with them: both main wheels are on one line, so one mesh on that line does for both. And a faint light on the hub round them)
    const at = gear.reduce((a, p) => (p.z > a.z ? p : a)), pos = [], col = [], idx = [], N = 15;
    for (const c of gear) if (c.z > at.z - 0.5) for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) { const n = pos.length / 3; for (const [r, half] of OPENING) { const a = k * FIFTH + half / r; pos.push(c.x + s * (W.w * 0.31 + 0.008), r * W.r * Math.cos(a), r * W.r * Math.sin(a)); const v = r < 0.4 ? 1 : 0.55; col.push(v, v, v); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
      const n = pos.length / 3;
      for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; for (const [r, v] of [[0.22, 0], [0.38, 0.07], [0.55, 0]]) { pos.push(c.x + s * (W.w * 0.31 + 0.01), Math.cos(a) * r * W.r, Math.sin(a) * r * W.r); col.push(v, v, v); } }
      for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const q = n + i * 3 + j; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = this.glow = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.name = 'hot-brakes'; m.userData.of = model; m.userData.y = at.y + W.r; m.position.z = at.z; m.frustumCulled = false; group.add(m);
  }
  // He missed the wires: the hook drags along her deck and throws sparks until he is off the end.
  sparks(dt, flight, group, model) {
    const run = game.landing?.on ? game.landing.run : null, C = game.combat, at = model.anchors?.hook;
    if (!run || run.phase !== 'bolt' || !run.touched || run.h > 0.05 || !(flight.hook > 0.5) || !at || !C?._spawn || !(dt > 0)) { this.sparked = 0; return; }
    for (this.sparked += dt * 70; this.sparked >= 1; this.sparked--) {
      _p.copy(at).applyQuaternion(group.quaternion).add(group.position);
      const k = flight.speed * (0.35 + Math.random() * 0.45);
      C._spawn('bit', _p, flight.path.x * k + (Math.random() - 0.5) * 9, 1 + Math.random() * 6, flight.path.z * k + (Math.random() - 0.5) * 9, 0.25 + Math.random() * 0.4, 0.16, 0.05);
    }
  }
}
