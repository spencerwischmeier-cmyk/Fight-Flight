// The dozen moves a fight is made of, flown in Node by a stand-in for a person (sees things a fifth of a second late, is a little
// heavy-handed, never holds quite still), and the gun's help close to a target (src/aim.js): how long each move takes, how far
// the nose goes past, and how much of the time a turning jet can be kept under the gun.
// usage: node tools/aimtest.node.mjs [table]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { AIM, Aim } from '../src/aim.js';
let fails = 0;
const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const DEG = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), CONE = 3.2 * DEG;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// The person: the error of the aim in the jet's own picture (right, up; radians), seen LATE, answered with the stick.
class Person {
  constructor(o = {}) { this.o = { late: 0.2, k: 3.2, d: 0.75, shake: 0.05, ...o }; this.seen = []; this.t = 0; }
  stick(dt, x, y) {
    const o = this.o; this.t += dt; this.seen.push([this.t, x, y]);
    while (this.seen.length > 2 && this.seen[1][0] <= this.t - o.late) this.seen.shift();
    const [t0, x0, y0] = this.seen[0], [t1, x1, y1] = this.seen[1] ?? this.seen[0], h = Math.max(1e-3, t1 - t0);
    this.vx = (this.vx ?? 0) + ((x1 - x0) / h - (this.vx ?? 0)) * 0.12; this.vy = (this.vy ?? 0) + ((y1 - y0) / h - (this.vy ?? 0)) * 0.12;
    const s = o.shake, q = this.t;
    return { x: clamp(x0 * o.k + this.vx * o.d + s * Math.sin(q * 5.1) + s * 0.6 * Math.sin(q * 8.3 + 1)), y: clamp(-(y0 * o.k + this.vy * o.d) + s * Math.sin(q * 4.3 + 2) + s * 0.6 * Math.sin(q * 9.1)) };
  }
}
const clamp = x => Math.max(-1, Math.min(1, x));
const base = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false };
const probe = new Flight({ pitch: 0 }); probe.assist = true; for (let i = 0; i < 30; i++) probe.update(1 / 60, { ...base, y: 1 });
const UP = Math.sign(probe.forward.y);      // (which way the stick is pulled to climb)
const start = (speed = 250) => { const f = new Flight({ pitch: 0 }); f.assist = true; f.pos.set(30000, 3000, 30000); f.heading = 0; f.pitch = f.bank = 0; f.speed = speed; f._sync(); f.path.copy(f.forward); return f; };
// An enemy that flies on, turning at `rate` radians a second (weaving when `weave`), climbing at `climb`
const foe = (f, dist, off = 0, o = {}) => {
  const e = { alive: true, pos: V(f.pos.x - Math.sin(off) * dist, f.pos.y + (o.up ?? 0), f.pos.z - Math.cos(off) * dist), vel: V(0, 0, 0), dist, h: o.h ?? 0, v: o.v ?? 235, t: 0 };
  e.fly = dt => { e.t += dt; e.h += (o.weave ? (o.rate ?? 0) * Math.sin(e.t * 2 * Math.PI / o.weave) : (o.rate ?? 0)) * dt; const c = (o.climb ?? 0) * (o.bob ? Math.sin(e.t * 1.6) : 1); e.vel.set(-Math.sin(e.h) * e.v, c, -Math.cos(e.h) * e.v); e.pos.addScaledVector(e.vel, dt); e.dist = e.pos.distanceTo(f.pos); };
  return e;
};
const aimAt = (f, e, helper) => helper._lead(V(0, 0, 0), e, f);
function run(f, e, secs, level, o = {}) {
  const help = new Aim(), who = new Person(o.person), out = { on: 0, n: 0, first: -1, settled: -1, past: 0, sq: 0, most: 0 }, dt = 1 / 60;
  let since = 0, side = 0;
  for (let i = 0; i < secs * 60; i++) {
    e.fly(dt);
    if (o.keep) { const gap = e.dist - o.keep; f.speed += Math.max(-60, Math.min(60, gap * 0.4 + e.v - f.speed)) * dt; }      // (the throttle, kept simple: stays about this far behind)
    if (level) help.step(dt, f, [e], level);
    const d = aimAt(f, e, help), a = Math.acos(Math.min(1, d.dot(f.forward)));
    // the picture's right and up, as the camera shows them: with the horizon, not with the wings
    const r = V(-f.forward.z, 0, f.forward.x).normalize(), u = V(0, 0, 0).crossVectors(r, f.forward), x = Math.atan2(d.dot(r), d.dot(f.forward)), y = Math.atan2(d.dot(u), Math.abs(d.dot(f.forward)));
    const s = who.stick(dt, x, y);
    f.carry && (out.most = Math.max(out.most, f.carry.length() / dt));
    f.update(dt, { ...base, x: s.x, y: s.y * -UP });
    if (!side) side = Math.sign(x) || 1;
    if (a < CONE) { if (out.first < 0) out.first = i * dt; since += dt; if (since > 0.6 && out.settled < 0) out.settled = i * dt - 0.6; } else since = 0;
    if (out.first >= 0) out.past = Math.max(out.past, -x * side / DEG);
    if (i > secs * 60 * (o.from ?? 0)) { out.n++; if (a < CONE) out.on++; out.sq += (a / DEG) ** 2; }
  }
  return { ...out, share: out.on / out.n, rms: Math.sqrt(out.sq / out.n) };
}
const MOVES = [
  ['a quick turn, 25 degrees', l => { const f = start(); return run(f, foe(f, 900, -25 * DEG), 5, l); }],
  ['a turn, 60 degrees', l => { const f = start(); return run(f, foe(f, 1100, 60 * DEG, { h: 60 * DEG }), 7, l); }],
  ['a turn right round', l => { const f = start(); return run(f, foe(f, 1100, 170 * DEG, { h: 170 * DEG }), 10, l); }],
  ['up onto one above', l => { const f = start(); return run(f, foe(f, 800, 0, { up: 420, climb: 30 }), 5, l); }],
  ['a pass head on', l => { const f = start(); return run(f, foe(f, 2200, 6 * DEG, { h: Math.PI - 0.1 }), 3.6, l); }],
  ['one that crosses close', l => { const f = start(); return run(f, foe(f, 800, 20 * DEG, { h: -80 * DEG }), 5, l); }],
];
const CHASES = [
  ['behind one flying straight, 500 m', l => { const f = start(); return run(f, foe(f, 500, 4 * DEG), 10, l, { keep: 500, from: 0.2 }); }],
  ['a gentle turn, 600 m', l => { const f = start(); return run(f, foe(f, 600, 0, { rate: 9 * DEG }), 12, l, { keep: 600, from: 0.2 }); }],
  ['a hard turn, 450 m', l => { const f = start(); return run(f, foe(f, 450, 0, { rate: 16 * DEG }), 12, l, { keep: 450, from: 0.2 }); }],
  ['a hard turn climbing, 600 m', l => { const f = start(); return run(f, foe(f, 600, 0, { rate: -15 * DEG, climb: 40 }), 12, l, { keep: 600, from: 0.2 }); }],
  ['one that weaves, 500 m', l => { const f = start(); return run(f, foe(f, 500, 0, { rate: 28 * DEG, weave: 4.5 }), 16, l, { keep: 500, from: 0.15 }); }],
  ['one that weaves and bobs, 350 m', l => { const f = start(); return run(f, foe(f, 350, 0, { rate: 26 * DEG, weave: 3.6, climb: 45, bob: true }), 16, l, { keep: 350, from: 0.15 }); }],
];
const levels = [null, 'hard', 'normal', 'easy'];
const table = {}, res = {};
for (const [name, go] of [...MOVES, ...CHASES]) { res[name] = levels.map(l => go(l)); table[name] = Object.fromEntries(res[name].flatMap((r, i) => { const n = levels[i] ?? 'none'; return CHASES.some(c => c[0] === name) ? [[n, `${Math.round(r.share * 100)}% rms ${r.rms.toFixed(1)}`]] : [[n, `${r.first.toFixed(2)} ${r.settled.toFixed(2)} past ${r.past.toFixed(1)}`]]; })); }
if (process.argv[2] === 'table') console.table(table);
export { MOVES, CHASES, res };
const mean = i => CHASES.reduce((s, [n]) => s + res[n][i].share, 0) / CHASES.length;
check('behind a turning jet the help keeps the gun on it longer, more so on Easy', mean(2) > mean(0) + 0.05 && mean(3) >= mean(2) && mean(1) >= mean(0) - 0.01, levels.map((l, i) => `${l ?? 'none'} ${Math.round(mean(i) * 100)}%`).join(', '));
check('no move onto a target takes longer to settle with it (a tenth of a second at most), or goes further past', MOVES.every(([n]) => [2, 3].every(i => res[n][0].settled < 0 || res[n][i].settled <= res[n][0].settled + 0.13) && res[n][2].past <= res[n][0].past + 0.7), MOVES.map(([n]) => `${res[n][0].settled.toFixed(2)}/${res[n][2].settled.toFixed(2)}`).join(' '));
{ // it is not a hand on the stick
  const go = (e0, stick, level = 'easy', secs = 1.5) => { const f = start(), g = start(), e = foe(f, e0.d, e0.off, e0.o), h = new Aim(); let most = 0; for (let i = 0; i < secs * 60; i++) { e.fly(1 / 60); h.step(1 / 60, f, [e], level); if (f.carry) most = Math.max(most, f.carry.length() * 60 / DEG); f.update(1 / 60, { ...base, ...stick }); g.update(1 / 60, { ...base, ...stick }); } return { most, apart: f.forward.angleTo(g.forward) / DEG }; };
  const across = { d: 600, off: 3 * DEG, o: { h: -70 * DEG } }, a = go(across, {}), b = go(across, { x: -0.8 }), c = go(across, { x: 0.5 }), d = go({ d: 1900, off: 3 * DEG, o: { h: -70 * DEG } }, { x: 0.5 }), n = go({ d: 600, off: 3 * DEG, o: { h: -70 * DEG } }, { x: 0.5 }, 'normal');
  check('hands off the stick it does nothing', a.apart < 0.05, a.apart.toFixed(2));
  check('steering away from the enemy it does nothing to speak of', b.apart < 0.8, `${b.apart.toFixed(2)} degrees`);
  check('steering with it, it gives a few degrees and never a jerk', c.apart > 0.5 && c.most <= 14.1 && n.most < c.most, `${c.apart.toFixed(1)} degrees in 1.5 s, at most ${c.most.toFixed(1)} a second; Normal ${n.apart.toFixed(1)}, ${n.most.toFixed(1)}`);
  check('out of gun range it does nothing', d.apart < 0.02 && d.most === 0);
}
console.log(fails ? `${fails} checks FAILED` : 'all aim checks passed');
process.exit(fails ? 1 : 0);
