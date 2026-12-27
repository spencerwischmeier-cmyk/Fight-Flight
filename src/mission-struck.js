// The moment of "Nightwharf" that is nobody else's (docs/MISSIONS.md, "Moments"), and the end of the act.
//   The strike   While he is at its guns the storm finds the ship. For three seconds blue fire creeps along its masts and wings; then the lightning comes out of the cloud
//                beside it onto its tower. Every lamp on it goes out, and every gun and launcher with them, for as long as it takes them below to find the fuses: go in now.
//   The way home When the sky clears two of Drover's come up from the sea to fetch him (one he watched land on his belly, one he waited for), throw what flares they have,
//                and over Harrow, far ahead, somebody fires every signal pistol on the field.
// It never wins or loses the mission. The bolt is the storm's own (`strikeOn` in src/storm.js); `dark` and `aloft` are read by src/fortress.js. No page in it: it runs in Node.
import * as THREE from 'three';
import { Moment } from './mission-moments.js';
import { PARTS, LAMPS } from './fortress-shape.js';

export const STRUCK = { from: 26, near: 3600, wait: 48, glow: 3.4, dark: { easy: 17, normal: 14, hard: 11 }, points: 200, home: 7, slots: [[-64, 7, 150], [-128, 17, 214]] };
const rnd = k => (Math.random() * 2 - 1) * k, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = [0, 0, 0];
// where the blue fire sits: the tips, the mast, the fins, along the front of the wing and the engines' lips, on whatever stands up (the ship's own metres, and which half)
const TIPS = [[...LAMPS.top, 0], [...LAMPS.left, 0], [...LAMPS.right, 0], [...LAMPS.tail, 1], ...PARTS.filter(p => p.up > 0 && p.kind !== 'core').map(p => [p.at[0], p.at[1] + 3, p.at[2], p.half]),
  ...[[24, 2.5, -30], [42, -12.5, -36], [66, -12, -19], [80, 0.5, 0], [95, -13, -3.5]].flatMap(([x, y, z]) => [[x, y, z, 0], [-x, y, z, 0]])];
const POPS = [[6.5, 30, -9, 0], [0, 9, -40, 0], [-50, 4, 3, 0], [52, 4, 3, 0], [-20, 6, -2, 0], [0, 10, 42, 1], [0, 26, 74, 1]];

export class Struck extends Moment {
  constructor(...a) { super(...a); try { this.C._friendKind?.('transport'); } catch (e) { /* made when it is wanted */ }          // (Drover's shape, made now and not in the middle of the flight)
    if (this.state !== 'done') this.state = ''; this.n = 0; this.left = 0; this.seenT = 0; this.phase = -1; this.ours = []; this.fly = (f, dt) => this._fly(f, dt); this.glow = (S, cam, now) => this._glow(S, cam, now); }
  update(dt, run) {
    if (run.phase !== this.phase) { this.phase = run.phase; this.t = 0; } this.t += dt; if (run.over) return;
    if (run.phase === 1 || run.phase === 2 || this.state === 'dark') this._storm(dt, run); else if (run.phase === 6) this._home(dt);
  }
  // ---------------------------------------------------------------- the strike
  _storm(dt, run) {
    const C = this.C, F = C.fortress, P = C.player; if (!F?.up) { this._light(F); return; }
    if (!this.state) {          // not before he has had a look at it, and not behind his back: he is to see this
      if ((run.phase === 1 && this.t < STRUCK.from) || F.dist > STRUCK.near || F.dist < 500 || P.dead || F.count('turret') + F.count('launcher') < 2) return; this.seenT += dt;
      const ahead = _a.subVectors(F.pos, P.pos).dot(P.fwd) / Math.max(1, F.dist); if (ahead < (this.seenT > STRUCK.wait ? 0.2 : 0.84)) return;
      this.state = 'glows'; this.left = STRUCK.glow; F.aloft = this.glow; this.tell.toast('Blue fire on its masts', 'info'); this.tell.say('a10Glow', 7, 0, 3); return;
    }
    if (this.state === 'glows') { if ((this.left -= dt) <= 0) this._strike(F); return; }
    if (this.state !== 'dark') return;
    let alive = 0; for (const e of F.slots) if (e.alive) alive++; if (alive < this.alive) this.n += this.alive - alive; this.alive = alive;
    // (dark: and in the last second and a half the lamps stutter before they hold)
    this.left -= dt; F.dark = this.left > 1.6 ? 1 : Math.random() < 0.5 ? 0.95 : 0.35; if (this.left < STRUCK.dark[this.level] - 2.5) F.aloft = null;
    if (this.left <= 0) { this._light(F); this.tell.toast('Its guns are back', 'bad'); this.tell.say('a10Back', 6, 0, 4); }
  }
  _light(F) { if (F) { F.dark = 0; F.aloft = null; } if (this.state === 'glows' || this.state === 'dark') this.state = 'done'; }
  _strike(F) {
    const C = this.C, at = F.world(LAMPS.top, _a, 0); this.state = 'dark'; this.left = STRUCK.dark[this.level] ?? STRUCK.dark.normal; F.dark = 1; this.alive = 0;
    this.tell.bolt?.(at.x, at.y, at.z); for (const e of F.slots) if (e.alive) { this.alive++; e.hitT = C.now + 0.22; if (e.fort.kind === 'launcher') e.cooldown = Math.max(e.cooldown, 5); }          // (every plate of it white for a blink)
    C._spawn?.('glare', at, F.vel.x, F.vel.y, F.vel.z, 0.34, 90, 150); C._spawn?.('flash', at, F.vel.x, F.vel.y, F.vel.z, 0.12, 22, 60); C.explode?.(at, 1.3, 0.6); this.tell.boom?.(at, 1, 'strikeNear');
    // (it runs through the ship to the stern and out at the wings, and something goes at every joint)
    POPS.forEach((p, i) => F.pops.push({ at: p.slice(0, 3), half: p[3], t: 0.12 + i * 0.16 + Math.random() * 0.1, k: 0.3 + Math.random() * 0.28 })); F.bank += 0.09; F.pitch -= 0.03; F.speed *= 0.8; F.groanT = 1.2;
    this.tell.toast('Struck: its guns are dark. Go in', 'good'); this.tell.say('a10Dark', 9, 0.9, 5);
  }
  // (called by the ship as it lays out its own lamps, S.add(where, how large, red, green, blue): some fifteen points a frame for six seconds, never the same ones)
  _glow(S, cam, now) {
    const F = this.C.fortress, d = F.pos.distanceTo(cam), hot = this.state === 'glows' ? 0.25 + 0.75 * (1 - this.left / STRUCK.glow) : 0.7, z = Math.max(1.8, d * 0.0030);
    for (let i = 0; i < TIPS.length; i++) {
      const k = Math.random(); if (k > 0.35 + 0.5 * hot) continue; const T = TIPS[i], u = 0.4 + k * 1.3; _p[0] = T[0] + rnd(2.5) * hot; _p[1] = T[1] + rnd(1.5); _p[2] = T[2] + rnd(4) * hot;
      F.world(_p, _a, T[3]); S.add(_a, z * (0.7 + hot * u), 1.1 * u * hot + 0.15, 3.6 * u * hot + 0.6, 15 * u * hot + 2.6, 0, 0, 0);
      if (k < 0.4 * hot) S.add(_a, z * (i < 4 ? 11 : 7), 0.16 * hot, 0.6 * hot, 2.8 * hot, 0, 0, 0, 2);
    }
  }
  // ---------------------------------------------------------------- the way home
  _home(dt) {
    const C = this.C, P = C.player, F = C.flight;
    if (!this.came && this.t > STRUCK.home && F && !P.dead) {
      this.came = true; this.ours = C.spawnFriends?.(2, { aircraft: 'transport', bearing: -8, distance: 2400, hold: 999, quiet: true }) ?? [];
      this.ours.forEach((f, i) => { f.num = i; f.was = { k: f.k, name: f.name }; f.k = { ...f.k, burner: false, brain: 'bomber' }; f.pilot = this.fly; f.home = true; f.name = ['Drover One', 'Drover Two'][i]; f.tag = f.tagHit = null; f.after = 'none'; f.bank = 0; f.shots = 0; f.shotT = 4.6 + i * 0.4;
        const h = Math.hypot(P.fwd.x, P.fwd.z) || 1, x = P.fwd.x / h, z = P.fwd.z / h, out = 1500 + i * 150, side = -430 - i * 110; f.pos.set(P.pos.x + x * out - z * side, Math.max(140, P.pos.y - 420), P.pos.z + z * out + x * side); f.fwd.set(x, 0, z); f.speed = 150; f.vel.copy(f.fwd).multiplyScalar(150); C._pose?.(f); });
      if (this.ours.length) { this.tell.toast('Two of Drover\'s, come to fetch you', 'good'); this.tell.say('d10Home', 7, 4.5, 14); }
    }
    this._pistols(dt);
  }
  // a place ahead of his left wing, where a phone has nothing else: they let him come up to them, and then stay
  _fly(f, dt) {
    const C = this.C, P = C.player, F = C.flight, S = STRUCK.slots[f.num]; f.dist = f.pos.distanceTo(P.pos); f.state = 'transit'; f.target = null; f.low = 0;
    _a.copy(P.pos).addScaledVector(F.right, S[0] * (this.thin ? 0.5 : 1)).addScaledVector(F.forward, S[2]); _a.y += S[1] + Math.sin(C.now * 0.7 + f.num * 2) * 2.2; _a.sub(f.pos); const l = _a.length(), near = Math.max(0, 1 - l / 700);
    _b.copy(P.vel).addScaledVector(_a, Math.min(1.1, (l > 500 ? 190 : 130) / Math.max(l, 1))); f.vel.lerp(_b, 1 - Math.exp(-dt * (0.5 + 3 * near))); const v = f.vel.length(); if (v > 390) f.vel.multiplyScalar(390 / v); f.speed = f.vel.length(); f.pos.addScaledVector(f.vel, dt);
    const low = Math.max(0, C.ground?.(f.pos.x, f.pos.z) ?? 0) + 60; if (f.pos.y < low) f.pos.y = low;
    _b.copy(f.vel).normalize().lerp(F.forward, near * 0.8).normalize(); f.fwd.lerp(_b, 1 - Math.exp(-dt * 3)).normalize();
    // (alongside: a slow rock of the wings, and then the flares, one of them and the other)
    if (l < 130) f.shotT -= dt; const rock = f.shotT < 4.4 && f.shotT > 2 ? Math.sin((4.4 - f.shotT) * 5.2) * 0.3 : 0; f.bank += (F.bank * Math.PI / 180 * near * 0.7 + rock - f.bank) * Math.min(1, dt * 4);
    if (f.shotT <= 0 && f.shots < 5) { f.shots++; f.shotT = 0.55; C._flares?.(f.pos, f.vel, 2); } C._pose?.(f); C._wear(f);
  }
  // every signal pistol on the field: points of light that climb over Harrow and hang, seen from fifteen kilometres
  _pistols(dt) {
    const B = this.tell.base?.(), C = this.C, P = C.player.pos, W = this.tell.wrap; if (!B || this.t < 10 || (this.pistol = (this.pistol ?? 0) - dt) > 0) return; this.pistol = 0.38 + Math.random() * 0.4;
    const u = rnd(900), q = rnd(260), x = Math.cos(B.heading ?? 0), z = Math.sin(B.heading ?? 0); _a.set(P.x + W(B.x + x * u - z * q - P.x), (B.height ?? 20) + 20, P.z + W(B.z + z * u + x * q - P.z)); const d = _a.distanceTo(P); if (d > 24000) return;
    const s = 2 + Math.min(d, 14000) * 0.0042, p = C._spawn?.('flare', _a, rnd(22), 175 + Math.random() * 70, rnd(22), 4.6, s, s); if (p) p.puff = 99;
  }
  after(dt, run) { if (run.phase === 6 && run.result?.won !== false) { this.t += dt; this._pistols(dt); } }
  rows() { return this.n ? [['Shot away in the dark', String(this.n), this.n * STRUCK.points]] : []; }
  keep() { return { state: this.state ? 'done' : '' }; }
  release() { this._light(this.C.fortress); for (const f of this.ours) { f.pilot = null; if (f.was) { f.k = f.was.k; f.name = f.was.name; f.was = null; } } this.ours = []; }
}
