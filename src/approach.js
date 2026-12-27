// The way in as numbers (moved out of src/landing.js in round 13, unchanged for the airfield): how the jet flies slowly with
// its wheels down, what happens as it meets the ground, and the marks. src/landing.js puts it in the game, src/deck.js
// gives it a ship to land on; tools/landingtest.node.mjs and tools/decktest.node.mjs fly it in plain Node.
const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const WALK = 8;            // metres a second at which the brakes let it roll on
export const LAND = {
  out: 4000,             // metres before the aiming point that the cut puts him at
  aim: 150,              // metres in from the runway's sea end: where the rings and the sign lead to
  slope: 3.2 * DEG,      // the way down
  from: 102,             // metres a second as it begins: it settles to the landing speed in a few seconds
  ref: 0.88,             // the landing speed, in stall speeds (wheels and flaps down it flies slower than in a fight)
  rings: [2700, 1650, 800], ringR: [62, 50, 38],      // how far before the aiming point the rings stand, and how big
  late: 0.6,             // past this much of the runway without having touched it is too far along: round again
  pay: 150,              // for a perfect one: a third each for speed, line and softness
};
// How forgiving it is. line, help: how much the jet finds the middle line, and the way down, by itself while the stick is let go;
// cushion: how much the air under the wings softens the last metres; fast: how much too fast it flies if left alone;
// soft, hard, crash (metres a second downward): full marks under the first, a bounce over the second, a wreck over the third.
export const EASE = {
  easy: { line: 1, help: 1, cushion: 1, fast: 0, slow: 8, side: 70, soft: 2.4, hard: 7.5, crash: 14, wind: 0, rough: 0 },
  normal: { line: 0, help: 0.15, cushion: 0.4, fast: 4, slow: 14, side: 130, soft: 2, hard: 5.6, crash: 10.5, wind: 0, rough: 0.5 },
  hard: { line: 0, help: 0, cushion: 0.12, fast: 11, slow: 20, side: 230, soft: 1.6, hard: 4.6, crash: 8.5, wind: 3, rough: 1 },
};

// How the last metres are best flown: the way down is bent level little by little under 13 m, to about 1.2 degrees at the wheels.
export const flare = h => -(1.2 + 2 * clamp((h - 1) / 12, 0, 1)) * DEG;

// The landing in numbers. Places are along the runway from its middle (u, the way it is landed on), across it (v, to the
// right) and above it (h, the lowest wheel over the runway's own height).
export class Approach {
  constructor(o, geo = LAND, ease = EASE) {
    this.geo = geo; this.over = 0;                 // (the numbers of the place; and how fast the ground itself goes on ahead: a ship's speed)
    this.way = o.way; this.stance = o.stance; this.E = ease[o.level] ?? ease.normal; this.ground = o.heightAt ?? null;
    this.ref = geo.ref * clamp(o.stall || 90, 60, 130);
    this.half = geo.wide ?? 22;                    // half the runway's width
    this.gos = 0; this.bounces = 0; this.t = 0;    // (t: seconds since the landing began, every time round counted)
    this.begin(o.side ?? 1);
  }
  // 4 km out, a little to one side and pointing a little off
  begin(side = 1, out = this.geo.out) {
    const E = this.E, G = this.geo;
    this.u = this.way.aim - out; this.v = side * E.side * out / G.out; this.h = out * Math.tan(G.slope);
    this.psi = -side * E.line * 1.5 * DEG;                 // turned to the right of the runway's own way
    this.gam = -G.slope; this.bank = 0; this.spd = G.from; this.cy = 0; this.cx = 0;
    this.since = 0; this.phase = 'air'; this.why = ''; this.sink = 0; this.marks = null; this.said = '';
    this.wind = E.wind * side; this.brake = 0; this.push = 0; this.pitch = this.gam + 6 * DEG; this.ring = 0; while (G.rings[this.ring] > out) this.ring++; this.nose = false; this.acc = 0;
  }
  goRound() { this.gos++; this.bounces = 0; this.begin(this.gos % 2 ? -1 : 1, this.geo.again); }
  get dist() { return this.way.aim - this.u; }    // metres still to go to the aiming point
  // how far off the way down: degrees, above it positive
  get off() { const d = this.dist, high = this.h - d * Math.tan(this.geo.slope); return Math.atan2(high, Math.max(d, this.geo.near ?? 420)) / DEG; }
  // One step. x and y are the stick (right, and back for nose up), 0 to 1 for throttle and brake, yaw -1 to 1.
  // Returns what happened: '', 'ring', 'bounce', 'touch', 'nose', 'late', 'crash' or 'done'.
  step(dt, x = 0, y = 0, boost = 0, brake = 0, yaw = 0) {
    this.t += dt; this.since += dt;
    if (this.phase === 'roll') return this._roll(dt);
    if (this.phase !== 'air') return '';
    const E = this.E, G = this.geo, W = this.way, low = clamp(1 - Math.max(0, this.h) / 15, 0, 1), was = this.u, before = this.spd;
    this.cx += (x - this.cx) * ease(dt, 7); this.cy += (y - this.cy) * ease(dt, 7);
    this.brake += (brake - this.brake) * ease(dt, 6); this.push += (boost - this.push) * ease(dt, 3);
    // speed: left alone it settles near the landing speed; going down gives a little and climbing takes it
    const want = this.ref + E.fast * (1 - this.brake) + 45 * this.push - E.slow * this.brake;
    this.spd = clamp(this.spd + (clamp((want - this.spd) * 0.42, -8 - 3 * this.brake, 12) - 3 * (this.gam + G.slope)) * dt, 40, 170);
    // turning: the stick banks it, and the bank brings the nose round. Let go, the help leans it toward the middle line
    const free = E.line * (1 - Math.min(1, Math.abs(x) * 1.4)), to = clamp(-this.v / 420, -0.21, 0.21);
    let lean = this.cx * 34 * DEG + free * clamp((to - this.psi) * 2.6, -0.42, 0.42);
    if (E.rough) lean += E.rough * DEG * (1.1 * Math.sin(this.t * 1.9) + 0.9 * Math.sin(this.t * 3.1 + 1)) * (1 - low * 0.6);
    lean *= 1 - 0.6 * low;                        // (the wings are kept off the ground)
    this.bank += (lean - this.bank) * ease(dt, 3.6);
    this.psi += (9.81 * 2 * Math.tan(this.bank) / this.spd + yaw * 3 * DEG) * dt;
    // up and down: the stick bends the way down, and it stays where it is put
    const held = 1 - Math.min(1, Math.abs(y) * 1.4);
    this.gam += this.cy * 6.5 * DEG * dt;
    if (E.help) {
      const down = -G.slope - clamp(this.off * 1.9, -3, 5) * DEG;
      this.gam += ((this.h > 13 || G.flat ? down : flare(this.h)) - this.gam) * ease(dt, 1.5 * E.help) * held;
    }
    if (low > 0 && !G.flat) { const soft = flare(this.h); if (this.gam < soft) this.gam += (soft - this.gam) * ease(dt, 3.4 * E.cushion * low); }
    const slow = this.ref * 0.9 - this.spd; if (slow > 0) this.gam -= slow * 0.012 * dt;      // too slow, and it sinks
    this.gam = clamp(this.gam, -11 * DEG, 9 * DEG);
    const go = this.spd - this.over, c = Math.cos(this.gam) * go * dt;
    this.u += c * Math.cos(this.psi); this.v += c * Math.sin(this.psi) + this.wind * dt; this.h += Math.sin(this.gam) * go * dt;
    this.sink = -Math.sin(this.gam) * go;
    this.acc = (this.spd - before) / dt;
    const nose = clamp(this.gam + clamp(6.5 + (this.ref - this.spd) * 0.26, 2, 12) * DEG, -8 * DEG, Math.min(11 * DEG, (this.stance.tail ?? 1) + 0.5 * DEG * clamp(this.h - 1.5, 0, 22)));      // (close to the ground no higher than its tail has room for)
    this.pitch += (nose - this.pitch) * ease(dt, 6);
    // through a ring?
    let news = '';
    const next = G.rings[this.ring];
    if (next !== undefined && this.dist <= next) { const up = this.h - next * Math.tan(G.slope); if (Math.hypot(this.v, up) < G.ringR[this.ring]) news = 'ring'; this.ring++; }
    return this._meet(was) || news;
  }
  // the ground
  _meet(was) {
    const E = this.E, W = this.way;
    const pad = Math.abs(this.u) < W.half + 170 && Math.abs(this.v) < 190;
    let floor = 0;
    if (!pad && this.ground) floor = Math.max(0, this.ground(W.x + W.dx * this.u + W.rx * this.v, W.z + W.dz * this.u + W.rz * this.v)) - W.y;
    else if (!pad) floor = -W.y;
    if (this.h <= floor) {
      this.h = floor;
      if (!pad) return this._crash(floor <= -W.y + 0.5 ? 'sea' : 'hill');
      const s = this.sink, paved = Math.abs(this.v) < this.half - 1 && this.u > -W.half - 8 && this.u < W.half;
      if (s > E.crash || Math.abs(this.bank) > 28 * DEG) return this._crash('hard');
      if (!paved && s > E.hard) return this._crash('grass');
      if (!paved || s > E.hard || Math.abs(this.psi) > 16 * DEG || this.spd > this.ref + 38) {      // it does not stay down: up again, and he may set it down once more or go round
        this.bounces++; this.said = paved ? 'bounce' : 'grass';
        this.gam = clamp(0.35 * s, 1.6, 3.2) / this.spd; this.h += 0.05; this.cy = 0;
        return 'bounce';
      }
      this._touch(s);
      return 'touch';
    }
    if (this.u > (2 * LAND.late - 1) * W.half && this.u >= was) { this.said = 'late'; return 'late'; }
    return '';
  }
  _crash(why) { this.phase = 'crash'; this.why = why; this.since = 0; return 'crash'; }
  _touch(s) {
    this.phase = 'roll'; this.since = 0; this.touchSpeed = this.spd; this.touchPitch = this.pitch; this.touchU = this.u; this.gam = 0; this.sink = 0;
    this.marks = marksFor({ off: this.spd - this.ref, side: this.v, sink: s, E: this.E, gos: this.gos, bounces: this.bounces });
  }
  // how far it still rolls until it is down to a walk
  toWalk() { const v = this.spd, a = Math.max(9, v * v / (2 * Math.max(40, this.way.half - 50 - this.u))); return Math.max(0, (v * v - WALK * WALK) / (2 * a)); }
  // the roll-out: nobody steers. The nose stays up for a moment, comes down, and the brakes stop it before the end.
  _roll(dt) {
    const t = this.since, left = Math.max(40, this.way.half - 50 - this.u), before = this.spd;
    const a = t < 0.7 ? 3 : Math.max(9, this.spd * this.spd / (2 * left));
    this.spd = Math.max(WALK, this.spd - a * smooth(0, 0.5, t) * dt); this.slow = this.spd > WALK ? 0 : (this.slow ?? 0) + dt;
    this.brake += ((t > 0.5 ? 1 : 0) - this.brake) * ease(dt, 4); this.push = 0; this.cx *= 1 - ease(dt, 4);
    this.acc = (this.spd - before) / dt;
    this.v += Math.sin(this.psi) * this.spd * dt; this.u += this.spd * dt; this.h = 0;
    this.psi *= 1 - ease(dt, 2.5); this.bank *= 1 - ease(dt, 6);
    const k = smooth(0.8, 2.3, t), sit = this.stance.sit;
    this.pitch = this.touchPitch + (sit - this.touchPitch) * k;
    if (!this.nose && t > 2.15) { this.nose = true; return 'nose'; }
    if (this.slow > 1.6 || t > 15) { this.phase = 'done'; return 'done'; }
    return '';
  }
  // where the aircraft's middle is and how it stands, into `f` (a Flight)
  pose(f) {
    this.way.follow?.();                          // (a ship goes on her way meanwhile)
    const W = this.way, c = Math.cos(this.gam), s = Math.sin(this.psi), k = Math.cos(this.psi);
    f.pos.set(W.x + W.dx * this.u + W.rx * this.v, W.y + this.h + this.stance.clear(this.pitch), W.z + W.dz * this.u + W.rz * this.v);
    f.heading = W.heading - this.psi; f.pitch = this.pitch; f.bank = this.bank;
    f._sync();
    f.path.set((W.dx * k + W.rx * s) * c, Math.sin(this.gam), (W.dz * k + W.rz * s) * c);
    f.aoa = Math.max(0, this.pitch - this.gam); f.speed = this.spd; f.mach = this.spd / 340; f.accel = this.acc;
    f.spool = this.phase === 'air' ? 0.22 + 0.6 * this.push : 0; f.boost = this.push > 0.75 ? (this.push - 0.75) * 4 : 0;
    f.gear = 1; f.brake = this.brake; f.stickX = this.cx; f.stickY = this.phase === 'air' ? this.cy : 0.3 * smooth(2, 0, this.since); f.yawIn = 0;
    f.turn = 0; f.highG = 0; f.g = 1 + this.cy * 0.5; f.gSide = 0; f.strain = 0; f.low = 0; f.sonic = 0; f.supersonic = false; f.stalled = false;
    f.buffet = this.phase === 'roll' ? 0.35 * smooth(0, 60, this.spd) : 0.5 * smooth(this.ref * 0.94, this.ref * 0.84, this.spd);
    f.agl = this.h + 3; f.shift.set(0, 0, 0);
    return f;
  }
}

// The marks: up to LAND.pay, a third each for the speed, the line and the softness, less 15 for every time round and every bounce.
export function marksFor({ off, side, sink, E, gos = 0, bounces = 0 }) {
  const third = LAND.pay / 3, part = (x, full, none) => Math.round(third * clamp((none - x) / (none - full), 0, 1));
  const speed = part(Math.abs(off), 5, 24), line = part(Math.abs(side), 4, 19), soft = part(sink, E.soft, E.hard + 0.3), less = 15 * Math.min(4, gos + bounces);
  const total = clamp(speed + line + soft - less, 20, LAND.pay), clean = total >= 0.86 * LAND.pay;
  return { speed, line, soft, less, total, name: clean ? 'Clean landing' : total >= 0.6 * LAND.pay ? 'Good landing' : total >= 0.35 * LAND.pay ? 'Down safely' : 'Rough landing', sink, off, side };
}
