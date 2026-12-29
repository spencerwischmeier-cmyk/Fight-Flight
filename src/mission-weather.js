// "Above the Weather", the forty-first, and the first sight of the Highstair: peaks out of a sea of cloud in the first light, and nothing else for ten seconds. Then their interceptors come up through the cloud like fish: the
// white swells along a line, one of them breaks out of it, stands in the sun for ten seconds, falls over and is gone again. Nobody can hunt them: he has to read the cloud and be there when one comes up.
// Then the one hole in it, over the Door: down through it, past two who are coming up, into a valley where it is still night and the lamps are lit; and low along the railway to Stairfoot, whose guns look up at the hole, for
// that is where he ought to come from.   `Weather` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { High, at, p2, me, foe, clamp, rnd } from './peak-kit.js';
import { FOOT, spotAt } from './areas/peaks-things-plan.js';

const D = at('The Door'), SEA = 1600;          // (the top of the cloud, metres over the sea: src/areas/peaks-sky.js)
const foot = (u, v) => { const p = spotAt(FOOT, u, v); return D(p.x, p.z); };
const RAILS = [[1400, 8000], [500, 9400], [-300, 11000], [-800, 12600], [-1500, 14200], [-1900, 15500]];
export const WEATHER = {
  id: 'above-the-weather', name: 'Above the Weather', place: 'The Highstair', sky: 'firstlight', hour: 'First light', kind: 'dogfight', act: 5, area: 'peaks', look: 'snow',
  blurb: 'Peaks out of a sea of cloud, and something coming up through it.',
  medal: { name: 'Above the Weather', text: 'Go down through the hole in the cloud.' },
  checkpoints: true,
  brief: ['a51Brief1', 'v51Brief2', 'a51Brief3'],
  expect: 'Watch the cloud: where it swells, one of them comes up, for ten seconds. Then down through the hole, and low along the railway: the guns in the yard look up.',
  suits: { by: 'speed', text: 'One that is quick with a lock: they are out of the cloud for ten seconds.' },
  lives: 4, par: 270, ranks: { S: 8600, A: 7200, B: 5300, easy: { S: 6400, A: 5700, B: 4300 }, hard: { S: 10300, A: 8800, B: 6200 } },
  hints: { down: 'In the yard come in low between the walls, take the nearest gun, and go on past.' },
  goal: { island: 'The Door', reach: 9000 },
  start: { at: { ...D(-1500, 18600), y: 1930, toward: D(1400, 3000) } },
  fish: { easy: 4, normal: 5, hard: 6 },
  calls: { win: 'a51Win' },
  phases: [
    {
      goal: 'Catch them as they leap', plan: 'Shoot them as they come up through the cloud', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'The Highstair', say: 'a51Go' },
      done: { toast: 'Nobody left in the cloud' }, rest: 1,
    },
    {
      goal: 'Down through the hole', plan: 'Go down through the hole over the Door', mood: null,
      objective: { type: 'job' }, at: { ...D(-900, 13800), y: 2250, toward: D(1400, 8000) },
      start: { toast: 'Down: the hole over the Door', say: 'a51Hole' },
      done: { toast: 'Under the weather' }, rest: 0.5,
    },
    {
      goal: 'The guns at Stairfoot', plan: 'Low along the railway to the guns in the yard', mood: 'boss',
      objective: { type: 'job' }, at: { ...D(1100, 7000), y: 900, toward: D(300, 10200) },
      start: { toast: 'South along the railway, low' },
      tips: [{ at: 4, say: 'a51Valley' }],
    },
  ],
  plan: () => ({ centre: [-1200, 3200], span: 17000, aims: ['1.0', '2.0', '2.1'], lines: [
    [{ t: 0, ...me([p2(D(-1500, 18600)), p2(D(-600, 13500)), p2(D(1000, 9000))], 2350), look: { at: p2(D(-600, 13000)), d: 1.7, yaw: -10, pitch: 24 } }],
    [{ t: 0.05, ...foe('fighter', 5, 'Under the cloud', p2(D(700, 11600)), p2(D(-900, 13800)), 1900), look: { at: p2(D(-100, 12500)), d: 1.1, yaw: 35, pitch: 22 } }],
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 900, name: 'The Door' }, look: { at: p2(D(400, 10500)), d: 1.4, yaw: -30, pitch: 32 } }, { t: 0.5, side: 'goal', ring: { at: p2(D(-1950, 15600)), r: 900, name: 'Stairfoot' } }, { t: 0.55, ...me(RAILS.map(([x, z]) => p2(D(x, z))), 700) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), SWELL = 2.6, FALL = 41, JUMP = 212;
export class Weather extends High {
  constructor(...a) { super(...a); this.fish = []; this.leapt = this.was?.leapt ?? 0; this.guns = this.was?.guns ?? 0; this.fly = (C, e, dt) => this._leap(e, dt); this.next = 0; this.wet = 0; }
  // ---- what comes up through the cloud
  begin(n) {
    const C = this.C; this.tell.scenery?.()?.air?.told?.add?.('lift').add('thin'); if (n === 0) {          // (the wind says its word in 43)
      const many = this.pick(this.m.fish), q = this.map(C.player.pos), list = this.come(many, 'fighter', q.x - this.mid[0], q.z - this.mid[1] - 2600, 400, { x: 0, z: 0 }, { hold: 5 });
      this.fish = list.map((e, i) => ({ e, i, k: { ...e.k, name: 'Interceptor', own: this.fly, evade: false, flareAt: 0, spoof: 0 }, state: 'under', t: 0, leaps: 0, x: 0, z: 0, dead: false })); for (const f of this.fish) { f.e.k = f.k; this._under(f); }
      this.next = 11; this.total = this.fish.length;
      if (!this.wing) { this.wing = C.spawnFriends?.(1, { bearing: -62, distance: 210, hold: 3, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } }
    }
    if (n === 1) { const c = D(1400, 8000); this.pair = []; this.after3(this.pick({ easy: 9, normal: 6, hard: 5 }), () => { this.pair = this.come(2, 'fighter', c.x, c.z - 500, 160, { x: c.x - 900, z: c.z + 3200 }, { hold: 5, gap: 110 }); for (const e of this.pair) { e.fwd.set(-0.18, 0.72, 0.66).normalize(); e.speed = 230; e.vel.copy(e.fwd).multiplyScalar(230); } this.once('v51Two', 7, 0.2, 8); this.tell.toast('Two more, up through the hole', 'bad'); }); }
    if (n === 2) this._yard();
  }
  _under(f) { const e = f.e, C = this.C; e.alive = false; e.on = false; e.spLock = 0; C._trailsOff?.(e); if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } f.state = 'under'; f.t = 0; }
  // how high the cloud stands there (it has swells in it), as the picture has it
  _top(x, z) { const W = this.C.world; for (let y = 1900; y > 1380; y -= 24) if (W?.cloudAt?.(x, y, z) > 0.05) return y; return SEA; }
  // Where he will be in a moment, and the cloud before him: there it swells
  _swell(f) {
    const P = this.C.player, h = Math.hypot(P.fwd.x, P.fwd.z) || 1, ux = P.fwd.x / h, uz = P.fwd.z / h, n = this.leapt, against = n > 2 && Math.random() < this.pick({ easy: 0.2, normal: 0.4, hard: 0.55 }), ahead = P.speed * SWELL + clamp((P.pos.y - SEA) * 3.2, 1150, 2400) + 250 * Math.random() + (against ? 1300 : 0), side = (against ? 260 : 380) * (Math.random() < 0.5 ? -1 : 1) * (0.5 + 0.5 * Math.random());
    f.x = P.pos.x + ux * ahead - uz * side; f.z = P.pos.z + uz * ahead + ux * side; const turn = (against ? Math.PI : 0) + (against ? 0.12 : 0.55) * -Math.sign(side) * (0.3 + 0.7 * Math.random()), c = Math.cos(turn), s = Math.sin(turn); f.dx = ux * c - uz * s; f.dz = uz * c + ux * s; f.top = this._top(f.x, f.z); f.against = against; f.state = 'swell'; f.t = 0; f.shot = false;
  }
  _white(x, y, z, vx, vy, vz, life, r0, r1, thick = 1) { const A = this.air; if (A?.puff) { const p = A.puff(x, y, z, vx, vy, vz, life, r0, r1, thick, 0.8, 0.16); p.lit = p.want = 1; }          // (of the sea's own colour: that has the sun, whatever stands between)
    else this.C._spawn?.('foam', _u.set(x, y, z), vx, vy, vz, life, r0 * 0.7, r1); }
  _burst(f, up) { const n = up ? 15 : 8; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), k = 10 + 16 * Math.random(); this._white(f.e.pos.x + Math.cos(a) * 16, f.top + 6, f.e.pos.z + Math.sin(a) * 16, Math.cos(a) * k + f.dx * (up ? 34 : 12), (up ? 40 + 62 * (i % 3) / 2 : 26) + 22 * Math.random(), Math.sin(a) * k + f.dz * (up ? 34 : 12), 4 + Math.random() * 2, up ? 26 : 22, up ? 130 : 96, 0.8); } this.tell.boom?.(f.e.pos, up ? 0.35 : 0.2, 'cloudBurst'); }
  _rise(f) {
    const e = f.e, C = this.C; e.alive = true; e.state = 'attack'; e.mv = ''; e.jink = 0; e.mood = null; e.k = f.k; e.pos.set(f.x, f.top - 30, f.z); e.vel.set(f.dx * 205, JUMP, f.dz * 205); e.fwd.copy(e.vel).normalize(); e.speed = e.vel.length(); e.bank = 0; e.burn = 1; e.cooldown = 0.6; f.state = 'out'; f.t = 0; f.leaps++; this.leapt++; f.side = Math.random() < 0.5 ? 1 : -1; C._pose?.(e); this._burst(f, true);
    if (this.leapt === 1) this.once('w51Jump', 6, 0.9, 6);
  }
  // Its own flying: a leap and nothing else; or, when it has had enough of the cloud, up in the light like everybody
  _leap(e, dt) {
    const f = this.fish.find(x => x.e === e), C = this.C, P = C.player; if (!f) return; e.dist = e.pos.distanceTo(P.pos); f.t += dt;
    if (f.state === 'stay') { const h = Math.hypot(P.fwd.x, P.fwd.z) || 1, s = Math.sin(this.t * 0.35 + f.i * 2) * 650; _v.set(P.pos.x + P.fwd.x / h * 1900 - P.fwd.z / h * s, SEA + 420 + 160 * Math.sin(this.t * 0.5 + f.i), P.pos.z + P.fwd.z / h * 1900 + P.fwd.x / h * s); C._fly(e, _v, e.turn * 0.8, 225, dt); C._wear(e); return; }
    e.vel.y -= FALL * dt; e.pos.addScaledVector(e.vel, dt); _v.copy(e.vel).normalize(); e.fwd.lerp(_v, 1 - Math.exp(-6 * dt)).normalize(); e.speed = e.vel.length(); e.burn = e.vel.y > 0 ? 1 : 0.3; e.bank = f.side * clamp(f.t - 2.2, 0, 3.1) * 0.9; e.pull = 0.5; C._pose?.(e); C._wear(e);
    // (it may shoot at whoever is before it, by the same rules as everybody: first a lock, then the missile)
    e.cooldown -= dt; const to = _w.subVectors(P.pos, e.pos), c = to.dot(e.fwd) / Math.max(1, e.dist), good = !P.dead && P.invuln <= 0 && e.dist > 800 && e.dist < 3600 && c > 0.72 && f.t > 1.2 && !f.shot;
    if (C._ask?.(e, e.dist, to, good, good, dt) && e.cooldown <= 0) { f.shot = true; e.fired = true; C.threat = null; e.cooldown = 6; C._offRail(C._launch(_u.copy(e.pos).addScaledVector(e.fwd, 9), e.fwd, e.speed + 40, C.playerTarget, false)); }
    if (e.vel.y < 0 && e.pos.y < f.top - 40) { f.dx = e.vel.x / 205; f.dz = e.vel.z / 205; f.top = this._top(e.pos.x, e.pos.z); this._burst(f, false); this._under(f); this.next = Math.max(this.next, 1.4); }
  }
  _fish(dt) {
    const f0 = this.facts, C = this.C, P = C.player; let left = 0, busy = 0; if (!P.dead) this.next -= dt;
    for (const f of this.fish) {
      if (f.dead) continue; const e = f.e;
      if ((f.state === 'out' || f.state === 'stay') && !e.alive) { f.dead = true; this.next = Math.min(this.next, 3); continue; } left++;
      if (f.state !== 'under') busy++;
      if (f.state === 'swell') {          // a line of the cloud lifts, and runs to where he will come out
        f.t += dt; const u = Math.min(1, f.t / SWELL), back = (1 - u) * 760; if ((f.puff = (f.puff ?? 0) - dt) <= 0) { f.puff = 0.1; const x = f.x - f.dx * back, z = f.z - f.dz * back; this._white(x + rnd(12), f.top + 2 + 14 * u, z + rnd(12), f.dx * 18, 9 + 18 * u, f.dz * 18, 3, 26 + 16 * u, 66 + 44 * u, 0.72); }
        if (f.t >= SWELL) { if (P.dead || P.pos.y < SEA - 100) this._under(f); else this._rise(f); }
      }
    }
    const got = this.total - left, most = this.pt < 32 && !got ? 1 : got >= this.pick({ easy: 3, normal: 2, hard: 1 }) ? 3 : 2; f0.total = this.total; f0.done = got; f0.complete = left === 0 && this.pt > 4;
    if (this.next <= 0 && busy < most && left > busy && P.pos.y > SEA + 40) {
      const f = this.fish.filter(x => !x.dead && x.state === 'under').sort((a, b) => a.leaps - b.leaps)[0]; if (f) { if (f.leaps >= this.pick({ easy: 3, normal: 4, hard: 5 }) || this.pt > 150) { this._swell(f); f.stay = true; } else this._swell(f); this.next = most > 1 && busy + 1 < most ? 0.9 : 4.2; if (this.leapt === 1) this.once('v51Fish', 7, 0.2, 9); if (most === 3) this.once('v51Three', 5, 0.6, 9); }
    }
    for (const f of this.fish) if (f.stay && f.state === 'out' && f.t > 4.2 && f.e.alive) { f.state = 'stay'; f.stay = false; if (!this.tired) { this.tired = true; this.tell.toast('One of them stays up', 'good'); } }
    if (this.pt > 4.8) this.once('w51View', 5, 0, 5);
    this._mind(dt);
  }
  // (in the cloud there is nothing to be seen, and mountains)
  _mind(dt) { const P = this.C.player, h = this.map(P.pos), hole = Math.hypot(h.x - 1400, h.z - 8000) < 1500; this.wet = !P.dead && !hole && P.pos.y < SEA - 60 ? this.wet + dt : 0; if (this.wet > 1.2 && (this.told9 ?? -99) < this.t - 12) { this.told9 = this.t; this.tell.toast('Up again: there is rock in the cloud', 'bad'); this.once('a51Under', 8, 0, 5); } }
  // ---- the yard: guns on the terraces and among the tracks, and a train that is just being made up
  _yard() {
    if (this.posts) return; const G = FOOT.guns.map(([u, v]) => foot(u, v)), pick = this.pick({ easy: [1, 4], normal: [0, 1, 4], hard: [0, 1, 4] });
    this.posts = this.stand([...pick.map(i => ({ kind: 'gun', ...G[i] })), { kind: 'missile', ...foot(-255, 330) }, { kind: 'missile', ...foot(165, 330) }]); this.cars = this.stand([0, 1, 2, 3].map(i => ({ kind: 'fuel', ...foot(-190 + i * 92, 262), k: { name: 'Ammunition train', tag: 'TRAIN', chain: 125, blast: 3, armour: 70 }, even: true })));
    for (const r of this.posts) this.sleep(r); this.awake = 0; this.seen = 0;
  }
  _look(dt) {
    const P = this.C.player, c = this.here(...p2(foot(0, 200)), 0, _v), d = this.far(c), up = P.pos.y - this.land(P.pos.x, P.pos.z), low = up < this.pick({ easy: 520, normal: 420, hard: 360 });
    if (this.awake) return; this.seen = !P.dead && d < 6800 && (!low || d < 1500) ? this.seen + dt : Math.max(0, this.seen - dt * 0.5);
    if (this.seen > (low ? 0.3 : 2.2) || this.posts.some(r => r.dead || r.e.hp < r.e.maxHp) || this.cars.some(r => r.dead)) { this.awake = this.t; this.low = low; for (const r of this.posts) this.after3(low ? 1.5 + 2.5 * Math.random() : 0.2 + Math.random(), () => this.sleep(r, false)); this.tell.toast(low ? 'They looked up. You came from below' : 'They see you: down along the railway', low ? 'good' : 'bad'); this.once(low ? 'e51Where' : 'v51See', 7, 0.3, 7); }
  }
  step(dt, n) {
    const f = this.facts, P = this.C.player; if (n === 0) { this._fish(dt); return; }
    if (n === 1) { const q = this.map(P.pos), h = this.land(P.pos.x, P.pos.z); f.total = 0; f.complete = !P.dead && P.pos.y < 1230 && P.pos.y - h < 900; if (P.pos.y < SEA - 100 && Math.hypot(q.x - 1400, q.z - 8000) < 1700) this.once('w51Down', 6, 0, 6); else this._mind(dt); return; }
    this._look(dt); const left = this.fallen(this.posts, () => { this.guns++; }), wag = this.fallen(this.cars, () => { this.boxes = (this.boxes ?? 0) + 1; if (this.boxes === 1) this.once('w51Chain', 7, 1.1, 6); });
    f.total = this.posts.length; f.done = f.total - left; f.complete = left === 0; if (left <= 1 && this.once('v51Phone', 6, 1.6, 9)) this.tell.boom?.(this.here(...p2(foot(40, 180)), FOOT.y + 6, _v), 1, 'oldPhone'); if (this.awake && this.t - this.awake > 14 && wag === 4) this.once('a51Train', 6, 0, 9);
  }
  points(put, n) {
    if (n <= 0) { for (const f of this.fish) if (f.state === 'swell') put(f.x, f.top + 30, f.z, 'Coming up'); return; }
    if (n === 1) { const p = this.here(0, 0); put(p.x, SEA - 40, p.z, 'The hole'); return; }
    const c = this.here(...p2(foot(0, 200))); if (this.far(c) > 3400) { const m = this.map(this.C.player.pos); for (const [x, z] of RAILS) if (z > m.z + 700) { const p = this.world(x, z); put(p.x, this.land(p.x, p.z) + 120, p.z, 'The railway'); break; } put(c.x, FOOT.y + 60, c.z, 'Stairfoot'); }
  }
  rows() { return [['Guns in the yard', String(this.guns), this.guns * 350], ...(this.boxes ? [['The train', `${this.boxes} wagons`, this.boxes * 200]] : []), ...(this.low ? [['Came from below', 'Yes', 600]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), leapt: this.leapt, guns: this.guns }; }
  tellTest() { return `${this.fish.filter(f => !f.dead).map(f => `${f.state}${f.leaps}`).join(' ')} leapt ${this.leapt} awake ${Math.round(this.awake ?? 0)} low ${!!this.low}`; }
  release() { super.release(); for (const f of this.fish) if (!f.dead && f.e.alive) this.C.remove?.(f.e); this.fish.length = 0; }
}
