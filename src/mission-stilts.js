// "Stiltmarket", the thirty-sixth: the town has talked, and carriers come through the rain with drums of fire under them. What he hits falls down, and what falls on roofs of leaf burns them as well as any drum: so he meets them out over the
// forest, or chases them off the roofs and hits them over the water. The rain puts out what burns, if it is given half a minute. Then the boats go out by all five ways at once; and then the rain stops.
// `Stilts` runs it: the thirty places where the town can burn (src/areas/delta-things-plan.js has them), the carriers, the boats full of people. No page in it: it runs in Node.
import * as THREE from 'three';
import { at, p2, me, foe, clamp, Road } from './mission-delta.js';
import { Veil } from './veil-kit.js';
import { Boats } from './mouths-boats.js';
import { MARKET } from './areas/delta-things-plan.js';

const S = at('Stiltmarket'), m2 = q => p2(S(q[0], q[1]));
const ROOFS = { x0: MARKET.west - 40 - 2700, x1: MARKET.east + 40 - 2700, z0: 8780 - 8780 - 10, z1: MARKET.edge + 25 - 8780 };          // where what falls falls on roofs, metres from the goal
const FROM = { east: S(7300, 6500), west: S(-1900, 9300), south: S(3600, 13400), north: S(4700, 4300) };
export const STILTMARKET = {
  id: 'stiltmarket', name: 'Stiltmarket', place: 'Stiltmarket', sky: 'storm', kind: 'defence', act: 4, area: 'delta',
  blurb: 'The town has talked, and helicopters come to burn it.',
  medal: { name: 'Stiltmarket', text: 'Keep the Stiltmarket from burning down.' },
  checkpoints: true,
  brief: ['a46Brief1', 's46Brief2', 'v46Brief3'],
  expect: 'The fat ones carry the fire. Hit them over the forest or over the water: what falls on the roofs sets them alight. One that is over the town already turns away if you fly close past it. The rain puts out what burns, if you give it time.',
  suits: { by: 'turn', text: 'One that turns well, and is at home low down and slow.' },
  lives: 4, leaks: 10, par: 320, ranks: { S: 17600, A: 14500, B: 10500, easy: { S: 14400, A: 11800, B: 8600 }, hard: { S: 19600, A: 15500, B: 9500 } },
  through: { one: 'A row of huts', many: 'rows of huts', row: 'Rows of huts burned', why: 'The market burned down' }, whys: { boats: 'Too many boats were lost' },
  hints: { leak: 'Go out to meet them: they come from far off and they are slow. Over the roofs, fly close past one and it breaks away over the water.', boats: 'The gun boats lie in the ways out. They can be hit from a long way off.', down: 'The slim helicopters shoot, the fat ones do not. Take the slim ones from the side.' },
  bar: 'Fire', barOnly: true, words: { Stiltmarket: 'MARKET' },
  goal: { island: 'Stiltmarket', reach: 1500 },
  start: { at: { ...S(300, 5200), y: 520, toward: S(2700, 8000) } },
  fire: { drops: 5, every: { easy: 6, normal: 5.2, hard: 4.4 }, rain: 19, ash: { easy: 46, normal: 37, hard: 28 } },          // drums to a carrier, seconds between them; seconds of rain that put out a row; seconds of burning that finish one
  calls: { leak: ['s46Row', 'a46Row', 's46Row2'], lastLeak: 's46Last', win: 'a46Win' },
  phases: [
    {
      goal: 'Stop the fire carriers', plan: 'Stop the fire carriers before they reach the roofs', mood: 'boss',
      objective: { type: 'job' },
      groups: [{ n: 3, at: 1, job: true, kind: 'lifter', from: 'east' }, { n: 2, at: 6, job: true, kind: 'heli', from: 'east' }],
      start: { toast: 'Fire carriers, from the east', say: 'a46Go' },
      tips: [{ at: 7, say: 's46Fall' }, { at: 13, toast: 'Not over the roofs' }],
      done: { toast: 'The first of them are gone', say: 's46First' }, rest: 2,
    },
    {
      goal: 'Boats away', plan: 'Cover the boats: they go out by every way at once', mood: 'boss',
      objective: { type: 'job' }, at: { ...S(2100, 6800), y: 520, toward: S(2700, 9000) },
      groups: [{ n: 2, at: 14, job: true, kind: 'lifter', from: 'west', toast: 'Fire carriers, from the west' }, { n: 2, at: 44, job: true, kind: 'lifter', from: 'south', toast: 'And from the south' }, { n: 2, at: 58, job: true, kind: 'heli', from: 'south' }],
      start: { toast: 'The boats: ten, by five ways', say: 's46Boats' },
      done: { toast: 'The boats are away', say: 's46Away' }, rest: 2,
    },
    {
      goal: 'No more rain', plan: 'Stop the last of them, when there is no rain to help', mood: 'boss', turn: ['rainbow', 22],
      objective: { type: 'job' }, at: { ...S(2100, 6800), y: 620, toward: S(3200, 5200) },
      groups: [{ n: 3, at: 11, job: true, kind: 'lifter', from: 'north' }, { n: 2, at: 14, job: true, kind: 'heli', from: 'north' }, { n: 1, at: 24, kind: 'ace', bearing: 60, distance: 7000, height: 750, hold: 8, toast: 'An ace, out of the last of the rain' }],
      start: { toast: 'The rain stops. Now it will burn', say: 'v46Rain' },
      done: { toast: 'The market stands' },
    },
  ],
  plan: () => ({ centre: [600, -300], span: 13500, aims: ['Fire carriers', 'Ten boats', 'No more rain'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 130], r: 620, name: 'Stiltmarket' }, look: { at: [0, 0], d: 0.8, yaw: -20, pitch: 30 } }, { t: 0.45, ...foe('heli', 3, 'Fire carriers', p2(FROM.east), [700, 0], 120), look: { at: [2200, -900], d: 1.4, yaw: 20 } }],
    [{ t: 0.05, ...me([p2(S(300, 5200)), p2(S(4600, 7300)), p2(S(6300, 6700))], 420), draws: 4, look: { at: [2200, -1200], d: 1.3, yaw: 40 } }],
    MARKET.out.map((w, i) => ({ t: 0.05 + i * 0.1, side: 'friend', units: { shape: 'cargo', n: 1, name: i ? '' : 'Boats full of people', at: m2(w[0]), to: m2(w[Math.min(w.length - 1, 5)]), h: 0 }, path: w.map(m2), h: 20, draws: 4, ...(i ? {} : { look: { at: [0, 300], d: 0.9, yaw: -35, pitch: 40 } }) })),
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), AWAY = 950;          // (so far from its pier a boat is among the trees)
const SHIPS = ['ferry', 'longboat', 'fisher', 'longboat', 'ferry'];
export class Stilts extends Veil {
  constructor(...a) {
    super(...a); const w = this.was; this.F = this.m.fire; this.places = MARKET.fires.map((p, i) => ({ ...S(p.x, p.z), b: 0, t: 0, gone: !!w?.gone?.includes(i), f: null, i })); this.rain = 1; this.carriers = []; this.boats = new Boats(this); this.boats.J.m.near ??= 45; this.out = w?.out ?? 0; this.lost = w?.lost ?? 0; this.saved = w?.saved ?? 0; this.over = 0; this.sunk = 0; this.sure = 0; this.fellOn = w?.fellOn ?? 0; this.stopped = w?.stopped ?? 0; this.ways = MARKET.out.map(o => new Road(o.map(m2))); this.here(0, 0, 0, _v); this.wx = _v.x; this.wz = _v.z;
  }
  market() { return this.thing('market'); }
  roofs(p) { const x = p.x - this.wx, z = p.z - this.wz; return x > ROOFS.x0 && x < ROOFS.x1 && z > ROOFS.z0 && z < ROOFS.z1; }
  begin(n) {
    this.here(0, 0, 0, _v); this.wx = _v.x; this.wz = _v.z; this.market()?.people?.(n === 1 ? 1 : 0.7); this.thing('boats')?.own?.(false); if (n === 1) this._boats(); if (n === 2) this.rainTo = 0;
  }
  // ---- the carriers: over the town's quarters in turn, a drum at a time
  send(g) {
    const F0 = FROM[g.from], p = this.here(F0.x, F0.z, 0, _v), order = [0, 1, 2, 3].sort(() => Math.random() - 0.5), path = [...order, order[0]].slice(0, 4).map(k => { const c = this.here(-360 + k * 245, k & 1 ? 70 : 165, 0, new THREE.Vector3()); return { x: c.x, z: c.z }; });
    const fire = g.kind === 'lifter', l = this.C.spawnHelis?.({ n: fire ? 0 : g.n, lifters: fire ? g.n : 0, x: p.x, z: p.z, path, high: fire ? 58 : 85, hold: 6, armed: fire ? false : undefined }) ?? []; for (const e of l) e.goesHome = false;          // (they are used again from flight to flight)
   
    if (fire) for (const e of l) { e.k = this._k ??= { ...e.k, name: 'Fire carrier', many: 'fire carriers', tag: 'FIRE', armour: 90, score: 300 }; e.hp = e.maxHp = Math.round(90 * this.C.level.armour); this.carriers.push({ e, drops: this.F.drops, t: 1.5, shy: 0, path: e.wing?.path ?? null, x: 0, z: 0, over: false }); } else this.guards = [...(this.guards ?? []), ...l]; return l.length;
  }
  _fly(q, dt) {
    const e = q.e, C = this.C, P = C.player; if (!e.alive) { if (!q.down) { q.down = true; if (q.left) return; this.stopped++; if (this.roofs(q)) { this.fellOn++; this.tell.toast('It fell on the roofs', 'bad'); this.once('s46Roofs', 6, 0.3, 8); for (let i = 0; i < 2; i++) this.after3(0.9 + i * 0.5, () => this.light(q.x + (Math.random() - 0.5) * 90, q.z + (Math.random() - 0.5) * 60, 0.75)); } else if (this.over++ === 0) this.once('s46Good', 5, 0.8, 8); } return; }
    q.x = e.pos.x + e.vel.x * 1.1; q.z = e.pos.z + e.vel.z * 1.1; const w = e.wing, on = q.over = this.roofs(e.pos), d = e.pos.distanceTo(P.pos);
    if (q.home) { if (this.far(e.pos, this.here(0, 0, 0, _w)) > 4200) { q.left = q.down = true; C.remove?.(e); } return; }
    // he comes close past it: it breaks away, out over the water or the trees, and is a while coming back
    if (q.shy > 0) { if ((q.shy -= dt) <= 0 && w) { e.hasGoal = false; w.path = q.path; } } else if (on && d < 210 && !P.dead && w) { q.shy = 11; const s = e.pos.z - this.wz > 90 ? 1 : -1; w.path = null; e.hasGoal = true; e.gx = e.pos.x + (Math.random() - 0.5) * 900; e.gz = e.pos.z + s * 2300; e.vel.z += s * 22; this.tell.toast('It breaks away: now', 'good'); this.once('w46Close', 5, 0, 8); }
    if (on && q.shy <= 0 && (q.t -= dt) <= 0) { q.t = this.pick(this.F.every); q.drops--; const x = e.pos.x, z = e.pos.z; C._spawn?.('fire', _v.copy(e.pos).setY(e.pos.y - 6), e.vel.x, -18, e.vel.z, 1.6, 3, 5); this.after3(1.7, () => this.light(x, z, 0.6)); if (q.drops <= 0) { q.home = true; if (w) { w.path = null; e.hasGoal = true; const F1 = FROM[Math.random() < 0.5 ? 'south' : 'east'], h = this.here(F1.x * 1.5, F1.z * 1.5, 0, _w); e.gx = h.x; e.gz = h.z; } } }
  }
  // fire at a place in the world: the row nearest to it
  light(x, z, k) { let b = null, bd = 150 * 150; for (const p of this.places) { if (p.gone) continue; const d = (p.x + this.wx - x) ** 2 + (p.z + this.wz - z) ** 2; if (d < bd) { bd = d; b = p; } } _v.set(x, 0, z); _v.y = this.land(x, z) + 4; this.C.groundBlast?.(_v, 0.9); if (!b) return false; if (b.b < 0.02) this.lit = (this.lit ?? 0) + 1; b.b = Math.min(1, Math.max(b.b, k)); return true; }
  _burn(dt) {
    const C = this.C, T = this.thing('fires'); this.rain += clamp((this.rainTo ?? 1) - this.rain, -dt / 14, dt / 14); let all = 0;
    const near = this.carriers.some(q => q.e.alive && !q.home && q.over && q.shy <= 0), calm = !this.carriers.some(q => q.e.alive && !q.home && !q.down), dry = 1 + 0.6 * (1 - this.rain);          // (calm: with nobody over them any more the people put it out themselves, rain or no rain; dry: and without the rain they have had time to wet their roofs)
    for (const p of this.places) {
      if (p.b > 0) {
        p.b = clamp(p.b + dt * (p.gone ? -0.1 : near ? 0.03 : calm ? -Math.max(this.rain / this.F.rain, 1 / 24) : 0.035 * (1 - this.rain) - this.rain / this.F.rain), 0, 1); p.t += dt * p.b; all += p.gone ? 0 : p.b;
        if (!p.gone && p.b > 0.95 && (p.sp = (p.sp ?? 9) - dt) <= 0) { p.sp = 13; const o = this.places.find(q => !q.gone && q.b < 0.1 && Math.hypot(q.x - p.x, q.z - p.z) < 105); if (o) o.b = 0.35; }          // (from roof to roof)
        if (!p.gone && p.t > this.pick(this.F.ash) * dry) { p.gone = true; this.tell.leaked(); if (this.facts.failed) return; }
        if (!T && (p.st = (p.st ?? 0) - dt) <= 0) { p.st = 0.5 - 0.3 * p.b; _v.set(p.x + this.wx + (Math.random() - 0.5) * 24, 0, p.z + this.wz + (Math.random() - 0.5) * 24); _v.y = this.land(_v.x, _v.z) + 6; if (this.far(_v) < 6000) this.smoke(_v, 0.7 + p.b); }
      }
      if (T) { if (p.b > 0.01 && !p.f) { const q = this.map(this.here(p.x, p.z, 0, _v), {}); p.f = T.put({ x: q.x, z: q.z, wide: 26, high: 19, smoke: 1 }); } if (p.f) p.f.k = p.b; }
    }
    this.sure = clamp(all / 8, 0, 1); this.word = all > 0.05 ? 'Burning' : 'No fire'; if (all > 1.5) this.once('v46Wait', 5, 0, 9); void C;
  }

  // ---- ten boats, by five ways; two gun boats in the ways
  _boats() {
    const when = i => 2 + (i % 5) * 5 + (i > 4 ? 26 : 0); this.fleet = Array.from({ length: 10 }, (_, i) => ({ t: when(i), i })); this.guns = [[0, 1500], [3, 1700], ...(this.level === 'hard' ? [[2, 1700]] : [])].map(([w, s], i) => ({ w, s, t: 16 + i * 26 }));
  }
  _sail(dt) {
    const B = this.boats; for (let i = this.fleet.length - 1; i >= 0; i--) if (this.pt > this.fleet[i].t) { const q = this.fleet.splice(i, 1)[0]; B.put([{ kind: SHIPS[(q.i * 2 + (q.i > 4 ? 1 : 0)) % 5], road: this.ways[q.i % 5], s: 0, side: q.i > 4 ? 6 : -4, speed: 11.5, now: 2, theirs: false, looked: true, crew: 3, nets: 0, deep: 0.7, lamp: 1, name: 'boat' }]); }
    for (let i = this.guns.length - 1; i >= 0; i--) if (this.pt > this.guns[i].t) { const g = this.guns.splice(i, 1)[0], b = B.put([{ kind: 'gunboat', road: this.ways[g.w], s: Math.min(g.s, this.ways[g.w].length - 40), side: 0, speed: 0, theirs: true, nets: 0, lamp: 1, armour: 0.8 }])[0]; b.guard = true; b.drive = (q, dt2) => { q.now = 6; q.s = Math.max(700, q.s - 6 * dt2); q.h += 0; }; B.arm(b); this.tell.toast('A gun boat lies in the way', 'bad'); this.once('v46Gun', 6, 0.2, 8); }
    B.update(dt, () => { this.sunk++; this.once('s46Clear', 5, 0.6, 9); });
    for (const b of B.list) {
      if (b.guard) { if (b.dead) continue; let t = null, bd = 760; for (const o of B.list) if (!o.guard && !o.dead && !o.out) { const d = o.pos.distanceTo(b.pos); if (d < bd) { bd = d; t = o; } } if (t) { if ((b.ft = (b.ft ?? 0) - dt) <= 0) { b.ft = 0.15; _v.copy(b.pos).setY(b.pos.y + 6); t.size = 1; this.shoot(_v, t, 0.05, 16); } B.hurt(t, dt * this.pick({ easy: 1.3, normal: 2.0, hard: 2.4 }), 'foe'); } continue; }
      if (!b.dead && !b.out && b.s > AWAY) { b.out = true; b.seen = false; this.saved++; }
    }
  }
  innocent(b, how) { this.lost++; if (how !== 'foe') this.unkind++; this.tell.toast(how === 'foe' ? 'A boat is lost' : 'That was a boat full of people', 'bad'); this.once(how === 'foe' ? 's46Lost' : 'a46Yours', 7, 0, 7); if (this.lost > this.pick({ easy: 4, normal: 3, hard: 3 })) this.facts.failed = 'boats'; }

  step(dt, n, run) {
    const f = this.facts; this.here(0, 0, 0, _v); this.wx = _v.x; this.wz = _v.z; for (const q of this.carriers) this._fly(q, dt); this._burn(dt); this._gone(); if (f.failed) return;
    if (n >= 1 && this.pt > (n === 1 ? 105 : 90) && (n === 2 || this.saved + this.lost >= 10) && !(run.st?.pending?.length)) { let some = false; for (const q of this.carriers) if (!q.down && !q.home && !q.over && !(q.shy > 0)) { some = q.home = true; const w = q.e.wing, F1 = FROM.north, h = this.here(F1.x * 1.5, F1.z * 1.5, 0, _w); if (w) w.path = null; q.e.hasGoal = true; q.e.gx = h.x; q.e.gz = h.z; } if (some) this.tell.toast('The last carriers turn back', 'good'); }          // (whoever circles out over the forest for ever does not keep a part from ending)
    let left = 0; for (const q of this.carriers) if (!q.down && !(q.home && n >= 1)) left++; let wait = 0; for (const g of run.st?.pending ?? []) wait += g.n ?? 0;
    if (n === 1) { this._sail(dt); f.total = 10; f.done = this.saved; f.complete = this.pt > 5 && this.saved + this.lost >= 10 && !left; if (this.saved >= 5) this.once('s46Half', 5, 0, 9); if (this.pt > 150 && !left) f.complete = this.saved + this.lost >= 9; if (f.complete && this.pt < 200) { let burns = 0; for (const p of this.places) if (!p.gone) burns += p.b; if (burns > 0.4) f.complete = false; }          /* (the rain has the last word on what burns: it stops with the next part) */ }
    else { let guards = 0; for (const e of this.guards ?? []) if (e.alive && !e.goesHome) guards++; if (guards && !left && !wait) { if (this.stopped && (this.idleT = (this.idleT ?? 0) + dt) > 25) { this._sendHome(); guards = 0; } } else this.idleT = 0; const all = this.m.phases[n].groups.reduce((s, g) => s + g.n, 0), up = left + wait + guards + (n === 2 ? this.jets(this._j ??= []).filter(e => !e.wing).length : 0); f.total = all; f.done = Math.max(0, all - up); f.complete = this.pt > 4 && !wait && !left && !guards && (n < 2 || up === 0); }
  }
  // the slim ones, with nothing left to guard: they do not stay for ever, they turn round and are not counted any more
  _sendHome() { this.tell.toast('The helicopters turn for home', 'good'); for (const e of this.guards) { if (!e.alive || e.goesHome) continue; e.goesHome = true; const w = e.wing, F1 = FROM.north, h = this.here(F1.x * 1.5, F1.z * 1.5, 0, _w); if (w) w.path = null; e.hasGoal = true; e.gx = h.x; e.gz = h.z; } }
  _gone() { for (const e of this.guards ?? []) if (e.goesHome && e.alive && this.far(e.pos, this.here(0, 0, 0, _w)) > 4200) this.C.remove?.(e); }
  mine(e) { return !!e?.boat; }
  points(put, n) {
    for (const q of this.carriers) if (!q.down && !q.home) put(q.e.pos.x, q.e.pos.y + 8, q.e.pos.z, 'Fire');
    if (n === 1) for (const b of this.boats.list) if (b.guard && !b.dead) put(b.pos.x, b.pos.y + 10, b.pos.z, 'Gun boat');
    this.here(0, 120, 0, _v); put(_v.x, this.land(_v.x, _v.z) + 30, _v.z, 'Stiltmarket');
  }
  rows() { const rowsLeft = this.places.filter(p => !p.gone).length, out = [['Rows of huts standing', `${rowsLeft} of 30`, rowsLeft * 60]]; if (this.saved) out.push(['Boats away', `${this.saved} of 10`, this.saved * 200]); if (this.sunk) out.push(['Gun boats', String(this.sunk), this.sunk * 300]); if (this.stopped && !this.fellOn) out.push(['None fell on the roofs', 'Yes', 800]); return [...out, ...this.mercy()]; }
  keep() { return { ...super.keep(), gone: this.places.filter(p => p.gone).map(p => p.i), saved: this.saved, lost: this.lost, stopped: this.stopped, fellOn: this.fellOn }; }
  tellTest() { return `burning ${this.places.reduce((s, p) => s + p.b, 0).toFixed(1)} gone ${this.places.filter(p => p.gone).length} carriers ${this.carriers.filter(q => !q.down).length} fell ${this.fellOn} saved ${this.saved} lost ${this.lost} rain ${this.rain.toFixed(1)}`; }
  release() { super.release(); this.boats.release(); this.thing('fires')?.clear?.(); this.thing('boats')?.own?.(true); this.market()?.people?.(0); }
}
