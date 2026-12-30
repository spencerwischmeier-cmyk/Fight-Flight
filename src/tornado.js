// The tornado of the Charterlands (act 8, SKIES, round 45), as numbers: where its foot walks, how it bends, how thick it is, its wind, and what that wind does to whoever comes near. No page in it, runs in Node. What is seen: tornado-look.js.
//   const N = new Tornado({ C, tell, level, x, z, k: 0 })      x, z: metres from the country's middle;  N.update(dt);  N.release()
//   N.to = [x, z] or null     where it's walking (18 m/s; `pace`);  N.want = 1 (0: it lets go; it takes nine seconds either way);  N.k  how much of it there is, 0 to 1;  N.thick  its thickness, times its own (1)
//   N.off(p)   metres from its axis at that height (p: a world place);   N.at(y, out)   its axis there, metres from the middle;   N.wide(y)   its radius there
//   N.touch    true: it takes hold of his flying (speed with the wind and against it, the pull, the throw), of missiles near it, of enemies who come too close
//   N.take(e)   it takes him now, wherever he is;  N.spare(e): true: not him, not yet
//   what it tells: N.on = { sling(speed), hurled(), takes(e) (it has him), taken(e) (he's gone), missile(m) }
//   N.slung    how much speed it has given him, 0 to 1 (for the display and the class);  N.near  0 to 1, how close
const MID = 32768, W = 65536, wrap = d => d - W * Math.round(d / W), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const HIGH = 1240, REACH = 2000;          // metres from the ground to the cloud; how far out it can be felt
const HOLD = 105, SAFE = 60;          // so many metres from its skin and nearer he's in its hands; and there it throws him
export class Tornado {
  constructor({ C, tell = null, level = 'normal', x = 0, z = 0, k = 0, thick = 1, seed = 0.37, pace = 18 }) {
    this.C = C; this.tell = tell; this.level = level; this.x = x; this.z = z; this.k = k; this.want = 1; this.thick = thick; this.seed = seed; this.pace = pace; this.t = seed * 40; this.to = null; this.touch = true; this.on = {}; this.near = 0; this.slung = 0; this.hurlT = 0; this.vx = this.vz = 0; this.leanX = 0; this.leanZ = 0; this.spinA = 0; this.taken = 0; this.dirX = 1; this.dirZ = 0; this.eaten = new Map(); this.d = 1e9;
  }
  ground() { return Math.max(0, this.C?.ground?.(this.x + MID, this.z + MID) ?? 0); }
  // Its axis: the foot drags behind or runs ahead of the cloud it hangs from, and waves run up it. (The same sum is in tornado-look.js: AXIS)
  at(y, out = {}) { const s = clamp(y / HIGH, 0, 1), t = this.t, p = this.seed * 6.28, b = Math.sin(Math.PI * s); out.x = this.x + this.leanX * s * s + b * (80 * Math.sin(4.6 * s - 1.15 * t + p) + 30 * Math.sin(9.7 * s - 2.3 * t)); out.z = this.z + this.leanZ * s * s + b * (80 * Math.cos(3.9 * s - 0.95 * t + p) + 30 * Math.cos(8.9 * s - 2.0 * t)); return out; }
  wide(y) { const s = clamp(y / HIGH, 0, 1); return this.thick * (0.35 + 0.65 * this.k) * (66 + 52 * s + 300 * s ** 4 + 34 * Math.exp(-s * 16) + 8 * Math.sin(12 * s - 2.4 * this.t)); }
  off(p, y = p.y - this.ground()) { const a = this.at(y, this._a ??= {}); return Math.hypot(wrap(p.x - MID) - a.x, wrap(p.z - MID) - a.z); }
  update(dt) {
    this.t += dt; this.k = clamp(this.k + clamp(this.want - this.k, -dt / 9, dt / 9), 0, 1);
    // it walks: toward where it's sent, never in a straight line
    let ax = 0, az = 0; if (this.to) { const dx = this.to[0] - this.x, dz = this.to[1] - this.z, l = Math.hypot(dx, dz); if (l > 30) { ax = dx / l * this.pace; az = dz / l * this.pace; } } const w = 9 * Math.min(1, this.pace / 18), k = Math.min(1, dt * 0.5); ax += w * Math.sin(this.t * 0.31 + this.seed * 9); az += w * Math.cos(this.t * 0.23 + this.seed * 5);
    this.vx += (ax - this.vx) * k; this.vz += (az - this.vz) * k; this.x += this.vx * dt; this.z += this.vz * dt; this.leanX = 190 * Math.sin(this.t * 0.11 + this.seed * 3) - 4 * this.vx; this.leanZ = 190 * Math.cos(this.t * 0.087 + this.seed * 7) - 4 * this.vz; this.spinA += dt * 2.2;
    if (this.touch && this.k > 0.25 && this.C) this._feel(dt); else { this.near = Math.max(0, this.near - dt); this.slung = Math.max(0, this.slung - dt * 0.5); }
  }
  // It turns against the clock, seen from above (as storms do on that half of the world): the wind's way at a place, a unit vector
  way(x, z, y, out = {}) { const a = this.at(y, this._b ??= {}), dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz) || 1; out.d = l; out.x = dz / l; out.z = -dx / l; out.inX = -dx / l; out.inZ = -dz / l; return out; }
  _feel(dt) {
    const C = this.C, f = C.flight, P = C.player, g = this.ground(), y = P.pos.y - g, q = this.way(wrap(P.pos.x - MID), wrap(P.pos.z - MID), y, this._q ??= {}), skin = q.d - this.wide(y); this.d = q.d; this.skin = skin;
    const up = smooth(HIGH + 500, HIGH - 50, y), n = up * this.k * smooth(REACH, 700, skin); this.near = n; this.dirX = q.x; this.dirZ = q.z;
    if (f && !P.dead && n > 0) {
      const v = f.path ?? f.forward, along = v.x * q.x + v.z * q.z;
      // with it he gains, against it he loses; and it draws him in, gently, so that he has to hold his circle
      const gain = along > 0.35 ? 72 * n * (along - 0.2) / 0.8 : along < -0.2 ? 30 * n * along : 0; if (gain) f.speed = clamp(f.speed + gain * dt * (f.speed > 520 && gain > 0 ? Math.max(0, (640 - f.speed) / 120) : 1), 95, 700); this.slung = clamp(this.slung + (gain > 6 ? dt * 0.28 * n + 0.02 * dt : -dt * 0.12), 0, 1);
      if (gain > 0 && this.slung > 0.6 && !this.toldSling) { this.toldSling = true; this.on.sling?.(f.speed); } if (this.slung < 0.15) this.toldSling = false;
      f.swing = 1 + 0.45 * n; if (f.strain > 0.12) f.strain = Math.max(0.12, f.strain - dt * 2);          // (its wind carries him round: he's not to go gray over it)
       this.swung = true; const pull = 20 * n * n * n; f.pos.x += (q.inX * pull + q.x * 10 * n) * dt; f.pos.z += (q.inZ * pull + q.z * 10 * n) * dt;
      const shake = smooth(320, 40, skin) * up * this.k; if (shake > 0) { f.bank += shake * 0.55 * Math.sin(this.t * 17) * dt * 6; f.heading += shake * 0.10 * Math.sin(this.t * 13.3 + 1) * dt * 3; f.buffet = Math.max(f.buffet ?? 0, shake * 0.8); } this.shake = shake;
      if (skin < SAFE && this.hurlT <= 0 && !(P.invuln > 60)) { this.hurlT = 1.25; C._hurt?.(({ easy: 16, normal: 24, hard: 30 })[this.level] ?? 24, 'gun'); P.invuln = Math.max(P.invuln ?? 0, 2.6); this.on.hurled?.(); this.tell?.boom?.(P.pos, 1, 'tornadoThrows'); }
      if (skin < HOLD && this.hurlT <= 0) f.speed = Math.max(f.speed, 220);
    } else { this.slung = Math.max(0, this.slung - dt * 0.2); if (this.swung && f) { this.swung = false; f.swing = 1; } }
    // it throws him: out and up, the nose swung round the way he goes
    if (this.hurlT > 0) { this.hurlT -= dt; if (f && !P.dead) { const s = Math.min(1, this.hurlT), ox = -q.inX * 0.75 + q.x * 0.65, oz = -q.inZ * 0.75 + q.z * 0.65; f.pos.x += -q.inX * 230 * s * dt; f.pos.z += -q.inZ * 230 * s * dt; f.pos.y += 60 * s * dt; const want = Math.atan2(-ox, -oz); let turn = want - f.heading; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); f.heading += clamp(turn, -3.2 * dt, 3.2 * dt); f.pitch += (0.18 - f.pitch) * Math.min(1, 3 * dt); f.bank += 5.5 * s * dt; f.speed = clamp(f.speed, 260, 480); } }
    // missiles lose their heads near it; whoever comes too close to it on his tail is gone
    for (const m of C.missiles ?? []) if (m.alive && !m.mine && m.target) { const d = this.off(m.pos); if (d < 1000 && m.pos.y - g < HIGH + 300) { m.target = null; m.how = 'storm'; this.on.missile?.(m); } }
    for (const e of C.enemies ?? []) if (e.alive && !e.ship && !e.site && !e.friend) {
      const ey = e.pos.y - g; let q1 = this.eaten.get(e); if (q1?.gone) { this._spiral(e, q1, dt, g); continue; } if (ey > HIGH + 80) { this.eaten.delete(e); continue; } const w = this.way(wrap(e.pos.x - MID), wrap(e.pos.z - MID), ey, this._w ??= {}), s = w.d - this.wide(ey); if (s > 560) { if (q1 && s > 800) this.eaten.delete(e); continue; }
      if (!q1) this.eaten.set(e, q1 = { t: 0, gone: 0 }); q1.t += dt * (s < 120 ? 6 : 1) * smooth(580, 260, s); const k = clamp(q1.t, 0, 1); e.pos.x += (w.inX * 60 * k + w.x * 40 * k) * dt; e.pos.z += (w.inZ * 60 * k + w.z * 40 * k) * dt; e.stormy = k;
      if (q1.t > 1.25 && !this.spare?.(e)) this.take(e);
    }
    if (this.eaten.size > 30) this.eaten.clear();
  }
  // It has him: round and round it, closer and higher, turning over and over, for some three seconds; then he's gone
  take(e) { const g = this.ground(), w = this.way(wrap(e.pos.x - MID), wrap(e.pos.z - MID), e.pos.y - g, {}), a = this.at(e.pos.y - g, {}); this.eaten.set(e, { t: 9, gone: 0.001, r: w.d, a: Math.atan2(wrap(e.pos.z - MID) - a.z, wrap(e.pos.x - MID) - a.x), k: e.k }); e.k = { ...e.k, own: () => {} }; this.on.takes?.(e); }
  _spiral(e, q, dt, g) {
    q.gone += dt; const k = clamp(q.gone / 3.1, 0, 1), y = e.pos.y - g, a = this.at(y, this._s ??= {}), r = q.r + (this.wide(y) * 0.7 - q.r) * k * k; q.a -= dt * (0.5 + 2.4 * k); const x = a.x + Math.cos(q.a) * r, z = a.z + Math.sin(q.a) * r, dx = wrap(x + MID - e.pos.x), dz = wrap(z + MID - e.pos.z); e.pos.x += dx; e.pos.z += dz; e.pos.y += dt * (30 + 60 * k); if (dt > 0) e.vel.set(dx / dt, 45, dz / dt); e.bank = (e.bank ?? 0) + dt * 5;
    if (e.quat?.multiply) { const h = dt * (1.2 + 3 * k), Q = this._Q ??= e.quat.clone(); Q.set(Math.sin(h * 0.35), 0, Math.sin(h * 0.5), Math.cos(h * 0.5)).normalize(); e.quat.multiply(Q); }
    if (q.gone > 3.1) { this.eaten.delete(e); e.k = q.k; this.taken++; this.on.taken?.(e); if (e.alive) this.C._kill?.(e, 'storm', this.by ??= { friend: true, name: 'the tornado', kills: 0, alive: true }); }
  }
  release() { this.touch = false; for (const [e, q] of this.eaten) if (q.gone && q.k) e.k = q.k; this.eaten.clear(); if (this.swung && this.C?.flight) this.C.flight.swing = 1; }
}
