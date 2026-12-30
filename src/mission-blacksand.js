// "Black Sand", the fifty-first, and the first sight of Smokeholm: a black island at dawn, red rivers in the smoke, steam where they meet the sea, and something behind the ridge that's far too big. Then the batteries on
// Black Strand: they lock on to whatever flies over the water or the sand, and the one place they can't see him is low over the fire. He runs from one tongue of lava to the next, warm, warmer, off again, and takes the
// batteries from behind, where they have no concrete. (It teaches the heat, src/heat.js, and nobody has to read anything.) Then our boats land, the last two batteries wake up, and theirs have learned it from him: they hide
// over the lava too, and come out to shoot.   `BlackSand` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { Holm, TONGUES, SHORE, at, p2, me, pal, clamp, rnd, smooth } from './mission-holm.js';

const B = at('Black Strand');
// the batteries, west to east (WORKS built their rings: src/areas/fire-things-plan.js, BATTERIES): the middle four first, the two at the ends when the boats come
const RINGS = [[-10150, 620], [-8900, 700], [-7650, 1010], [-6400, 1330], [-5150, 1760], [-3900, 2180]], SEAWARD = [-0.24, 0.97], FIRST = [4, 3, 2, 1], LAST = [0, 5];
// where the sand begins, coming in from the sea
const sand = x => { let i = 1; while (i < SHORE.length - 1 && x > SHORE[i][0]) i++; const a = SHORE[i - 1], b = SHORE[i]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1) + 90; };
// a point of a tongue, so far (metres) down it from its head to the surf
const DOWN = TONGUES.map(L => [...L].reverse()), LONG = DOWN.map(L => L.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - L[i][0], p[1] - L[i][1]), 0));
const along = (k, s, out = {}) => { const L = DOWN[k]; let i = 1; s = Math.max(0, s); for (; i < L.length - 1; i++) { const l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (s < l) break; s -= l; } const a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = Math.min(1.6, s / l); out.x = a[0] + (b[0] - a[0]) * u; out.z = a[1] + (b[1] - a[1]) * u; return out; };

export const BLACKSAND = {
  id: 'black-sand', name: 'Black Sand', place: 'Black Strand', sky: 'ember', hour: 'Dawn', kind: 'strike', act: 6, area: 'fire',
  blurb: 'The only place they can\'t see you is low over the lava.',
  medal: { name: 'Black Sand', text: 'Get the boats onto the black beach.' },
  checkpoints: true,
  brief: ['a61Brief1', 'v61Brief2', 'a61Brief3'],
  expect: 'Batteries that lock on to anything over the sea. Low over the lava they can\'t see you, but you heat up: jump from one patch of lava to the next, and cool off in between.',
  suits: { by: 'turn', text: 'One that turns well: it\'s low, it\'s hot, and there\'s a battery every mile.' },
  lives: 4, par: 270, ranks: { S: 8800, A: 7500, B: 5200, easy: { S: 6700, A: 6100, B: 4600 }, hard: { S: 10800, A: 8800, B: 5800 } },
  hints: { down: 'Stay under five hundred feet and over the red. When your wings get hot, pull off for a few seconds.', boats: 'The batteries at both ends of the beach shoot at the boats. Take those first.' },
  whys: { boats: 'Too many boats were lost' },
  goal: { island: 'Black Strand', reach: 9000 },
  start: { at: { ...B(5500, 5700), y: 380, toward: B(2000, -360) } },
  boats: 6, bear: { easy: 5, normal: 4, hard: 4 },          // (so many hits a boat takes)
  calls: { win: 'a61Win' },
  phases: [
    {
      goal: 'Head for the island', plan: 'Take a look at Smokeholm', mood: 'low',
      objective: { type: 'job' }, start: { toast: 'Smokeholm', say: 'a61Go' }, rest: 0.1,
    },
    {
      goal: 'Get low over the lava', plan: 'Get low over the lava, where they can\'t lock on', mood: null,
      objective: { type: 'job' }, at: { ...B(2600, 3700), y: 320, toward: B(-4540, 2280) },
      start: { toast: 'Batteries: down, over the lava', say: 'a61Lock' }, done: { toast: 'They can\'t see you in there' }, rest: 0.1,
    },
    {
      goal: 'Take out the batteries', plan: 'Take out four batteries from the lava side', mood: 'boss',
      objective: { type: 'job' }, at: { ...B(-4300, 5200), y: 260, toward: B(-4540, 2280) },
      start: { toast: 'From behind: no concrete there' }, done: { toast: 'The beach is quiet', say: 'a61Boats' }, rest: 1,
    },
    {
      goal: 'Cover the boats', plan: 'Cover the boats until they\'re on the sand', mood: 'boss',
      objective: { type: 'job' }, at: { ...B(-3000, 6200), y: 500, toward: B(-4700, 1800) },
      start: { toast: 'Six boats, coming in' }, done: { toast: 'They\'re on the sand' }, rest: 2.5,
    },
  ],
  plan: () => ({ centre: [3600, 900], span: 18500, aims: ['0.0', '1.0', '2.0', '2.1'], lines: [
    [{ t: 0, ...me([p2(B(5500, 5700)), p2(B(3300, 3300)), p2(B(-1000, 3700)), p2(B(-4540, 2280))], 700), look: { at: p2(B(0, 2200)), d: 1.5, yaw: -12, pitch: 26 } }],
    [{ t: 0.05, side: 'goal', ring: { at: p2(B(-4450, 1500)), r: 700, name: 'Lava' }, look: { at: p2(B(-6000, 1500)), d: 1.1, yaw: 24, pitch: 30 } }, { t: 0.4, ...me([p2(B(-4540, 2280)), p2(B(-4080, 480)), p2(B(-5380, 200)), p2(B(-5770, 1960))], 260) }],
    [{ t: 0, side: 'foe', ring: { at: p2(B(-7000, 1200)), r: 2300, name: 'Batteries' }, look: { at: p2(B(-6800, 1800)), d: 1.3, yaw: -20, pitch: 34 } }, { t: 0.5, ...pal('cargo', 2, 'Our boats', p2(B(-4700, 5200)), p2(B(-4700, 2700)), 0) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = {};
export class BlackSand extends Holm {
  constructor(...a) { super(...a); const w = this.was; this.quiet = w?.quiet ?? 0; this.lostN = w?.lostN ?? 0; this.ashore = 0; this.boats = []; this.jets2 = []; this.shaken = w?.shaken ?? 0; this.safe = 0; this.fly = (C, e, dt) => this._own(e, dt); this.shells = []; }
  begin(n) {
    if (n === 0 && !this.wing) { this.wing = this.C.spawnFriends?.(1, { bearing: -58, distance: 190, hold: 3, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } }
    if (n >= 1 && n <= 2 && !this.posts) { this.posts = this._rings(FIRST); if (n === 1) for (const r of this.posts) if (r.kind === 'gun') this.sleep(r); else { r.e.hot = true; r.e.cooldown = 1 + 3 * r.ring % 5; } }          // (they're awake: the first missile is what sends him down over the lava)
    if (n === 2) { for (const r of this.posts) this.sleep(r, false); this.after3(6, () => this.once('v61Back', 7, 0, 9)); }
    if (n === 3) { this.ends = this._rings(LAST); for (const r of this.ends) this.sleep(r); this._land(); }
  }
  // one battery: a launcher in the middle of its ring and a gun beside it; what's in the launcher takes the gun along
  _rings(list) {
    const S = [Math.cos(0.24), Math.sin(0.24)]; return this.stand(list.flatMap(i => { const [x, z] = RINGS[i], a = B(x, z), b = B(x + S[0] * 44, z + S[1] * 44); return [{ kind: 'missile', ...a, h: Math.PI - 0.24, ring: i, k: { name: 'Coast battery', many: 'batteries', tag: 'BATTERY', armour: 88, chain: 75, chainHit: 400, blast: 2.2, mslMin: 900, mslRange: 6400, mslEvery: this.pick({ easy: 22, normal: 21, hard: 27 }), score: 350 } }, { kind: 'gun', ...b, h: Math.PI - 0.24, ring: i, k: { armour: 80, gunRange: this.pick({ easy: 1200, normal: 1350, hard: 1400 }), gunHit: this.pick({ easy: 1.8, normal: 1.5, hard: 0.75 }), flakRange: 2500, flakEvery: 2.3, flakHit: this.pick({ easy: 5, normal: 4, hard: 2 }) } }]; }));
  }
  // Their concrete faces the sea: from there a launcher takes two and a half times as much
  _concrete(list) {
    const P = this.C.player.pos; for (const r of list) { if (r.dead || r.kind !== 'missile') continue; const e = r.e, front = (P.x - e.pos.x) * SEAWARD[0] + (P.z - e.pos.z) * SEAWARD[1] > 60; r.full ??= e.maxHp; const top = Math.round(r.full * (front ? 2.5 : 1));
      if (e.hp < (r.hp ?? e.hp) - 1 && front && !this.told7) { this.told7 = true; this.tell.toast('Concrete: hit it from the lava side', 'bad'); } if (e.maxHp !== top) { e.hp = Math.max(1, e.hp * top / e.maxHp); e.maxHp = top; } r.hp = e.hp; }
  }
  hidden(on) { if (on && !this.C.player.dead) { this.once('a61Why', 6, this.shaken || this.C.inbound ? 5 : 1.4, 9); if (this.phase >= 2) this.once('e61Where', 5, 5, 8); } }
  burning() { this.once('a61Cook', 7, 0, 5); }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, H = this.heat, m = this.map(P.pos, _q);
    if (n === 0) { if (this.pt > 4.2) this.once('w61What', 6, 0, 7); if (this.pt > 7.4) this.once('a61Chart', 6, 0, 7); if (this.pt > 10.5) this.once('v61She', 5, 0, 7); f.complete = this.pt > 13.5 || m.x < 1500; return; }
    if (n === 1) {
      // a missile after him that loses him over the lava: that is the lesson. Whoever is quick needs none
      const now = C.inbound; if (H.hid && (this.was1 ?? 0) > now) { this.shaken++; this.once('w61Blind', 8, 0.3, 5); } this.was1 = H.hid || now > (this.was1 ?? 0) ? now : this.was1; this.safe = H.hid ? this.safe + dt : this.safe; this._concrete(this.posts); const left = this._count(this.posts);
      f.complete = !P.dead && this.safe > 2.6 && this.pt > 5 || left < FIRST.length; if (this.pt > 5.5) this.once('f61Hello', 4, 0, 6); if (this.pt > 34 && !H.hid) this.once('a61Low', 6, 0, 8); return;
    }
    if (n === 2) {
      this._concrete(this.posts); const left = this._count(this.posts); f.total = FIRST.length; f.done = f.total - left; f.complete = left === 0;
      if (f.done >= 2) { this.once('w61Two', 6, 0.8, 7); if (!this.up2) { this.up2 = true; this.after3(this.pick({ easy: 14, normal: 7, hard: 3 }), () => { this.come(2, 'fighter', ...Object.values(B(-1500, -2600)), 500, { x: 0, z: 0 }, { hold: 6 }); this.tell.toast('Two fighters, from the Works', 'bad'); this.once('v61Up', 7, 0.3, 8); }); } } return;
    }
    this._sea(dt); this._concrete(this.ends); const left = this._count(this.ends), out = this.boats.filter(b => b.state === 'lost').length, dry = this.boats.filter(b => b.state === 'sand').length; this.ashore = dry; this.lostN = out;
    f.total = this.boats.length; f.done = dry; f.failed = out > this.boats.length / 2 ? 'boats' : undefined; f.complete = dry > 0 && dry + out === this.boats.length; void left;
  }
  _count(list) { const was = this.quiet; let left = 0; for (const r of list) { if (r.kind !== 'missile') { if (!r.dead && !r.e.alive) r.dead = true; continue; } if (!r.dead && !r.e.alive) { r.dead = true; this.quiet++; if (this.heat.hid || this.heat.outT < 4) this.fromFire = (this.fromFire ?? 0) + 1; } if (!r.dead) left++; } if (this.quiet > was) this.tell.toast(left ? `Battery down: ${left} to go` : 'All of them', 'good'); return left; }

  // ---- the landing: six boats in two lines, the last two batteries that drop shells among them, and jets that hide over the lava
  _land() {
    if (this.boats.length) return; const N = this.m.boats, S = this.thing('boats'), quick = this.pick({ easy: 24, normal: 21, hard: 20 });
    // (two lots of three: between the two eastern tongues of lava, and east of the last; the rocks of the Stokers lie west of them)
    const edge = x => { let z = sand(x); for (let k = 0; k < 40; k++) { const p = this.world(x, z, 0, _v); if ((this.C.ground?.(p.x, p.z) ?? 0) > 0.6) break; z -= 14; } return z + 20; }; S?.seafire?.(0);
    for (let i = 0; i < N; i++) { const x = [-5420, -5180, -4930, -4180, -3880, -3580][i] + rnd(14), end = edge(x), z = end + 2150 + (i % 2) * 190 + rnd(30), b = { i, x, z, y: 1, h: 0, v: quick, end, hp: this.pick(this.m.bear), state: 'sea', t: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(0, 0, -quick), alive: true, name: 'Landing boat' }; try { b.pic = S?.put?.('landing', { x, z, h: 0, v: quick, deep: 0.5, crew: 1, burn: 0, down: 0, ramp: 0 }) ?? null; } catch { b.pic = null; } this.boats.push(b); }
    this.after3(4, () => this.once('w61Six', 6, 0, 8)); this.after3(this.pick({ easy: 26, normal: 18, hard: 12 }), () => { this._wake(1); this.once('a61Ends', 8, 0.2, 8); this.tell.toast('Two more batteries, at both ends', 'bad'); }); this.after3(this.pick({ easy: 44, normal: 30, hard: 20 }), () => this._wake(0));
    this.after3(this.pick({ easy: 12, normal: 8, hard: 5 }), () => this._hiders(this.pick({ easy: 1, normal: 2, hard: 2 }))); this.after3(this.pick({ easy: 62, normal: 52, hard: 44 }), () => this._hiders(this.pick({ easy: 1, normal: 1, hard: 2 })));
  }
  _wake(k) { for (const r of this.ends) if (r.ring === LAST[k]) this.sleep(r, false); (this.shoots ??= {})[LAST[k]] = 2.5; }
  _hiders(n) { const q = along(0, 0), c = B(q.x, q.z - 900), list = this.come(n, 'fighter', c.x, c.z, 140, B(q.x, q.z), { hold: 6 }); list.forEach((e, i) => { e.k = { ...e.k, name: 'Lava jumper', own: this.fly, evade: false }; this.jets2.push({ e, k: i + 1, s: 0, state: 'back', t: 0, gunT: 0 }); }); this.once('v61Hide', 7, 6, 9); }
  // Their own way of flying: down a tongue of lava, low, where nobody can lock on them; out over the boats with their guns; and round to the head of the next one
  _own(e, dt) {
    const r = this.jets2.find(x => x.e === e), C = this.C; if (!r) return; r.t += dt; e.dist = e.pos.distanceTo(C.player.pos); const here = this.land(e.pos.x, e.pos.z);
    if (r.state === 'lava') {
      r.s += 200 * dt; const q = along(r.k, r.s + 420, _q), p = this.world(q.x, q.z, 0, _v), a = along(r.k, r.s, {}), w = this.world(a.x, a.z, 0, _w); p.y = Math.max(this.land(p.x, p.z), here) + 80; const off = Math.hypot(w.x - e.pos.x, w.z - e.pos.z); if (off > 500) r.s -= 200 * dt; C._fly(e, p, e.turn * 1.6, off > 500 ? 240 : 200, dt);
      if (r.s > LONG[r.k] - 150) { r.b = this.boats.filter(b => b.state === 'sea').sort((a, c) => a.pos.distanceToSquared(e.pos) - c.pos.distanceToSquared(e.pos))[0]; this._to(r, r.b ? 'out' : 'back'); }
    } else if (r.state === 'out') {
      const b = r.b, d = Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z); _v.copy(b.pos).setY(Math.max(65, d * 0.12)); C._fly(e, _v, e.turn * 1.4, 215, dt); const c = (b.pos.x - e.pos.x) * e.fwd.x + (b.pos.z - e.pos.z) * e.fwd.z;
      if (d < 1150 && c > 0.9 * d) { if ((r.gunT -= dt) <= 0) { r.gunT = 0.11; this.shoot(_w.copy(e.pos).addScaledVector(e.fwd, 9), b, 0.02, 10); } r.on = (r.on ?? 0) + dt; if (r.on > 1.5 && !r.hit) { r.hit = true; this._hurtBoat(b, 1); } }
      if (d < 260 || b.state !== 'sea' || r.t > 14) { r.k = (r.k + 1 + Math.floor(Math.random() * 3)) % DOWN.length; this._to(r, 'back'); }
    } else {          // round over the black sand to the head of the next tongue: here he's in the open
      const q = along(r.k, 0, _q), m = this.map(e.pos, {}), d = Math.hypot(q.x - m.x, q.z - m.z), p = this.world(q.x, q.z - (d > 900 ? 500 : 0), 0, _v); p.y = Math.max(this.land(p.x, p.z), here) + (d > 1500 ? 330 : 130); C._fly(e, p, e.turn * 1.6, 225, dt); if (d < 520) { this._to(r, 'lava'); r.s = 0; }
    }
    C._wear(e);
  }
  _to(r, state) { r.state = state; r.t = 0; r.on = 0; r.hit = false; }
  _hurtBoat(b, n) {
    if (b.state !== 'sea') return; b.hp -= n; b.fire = 1; if (b.hp > 0) { this.once('a61Hit', 6, 0.3, 6); if (b.hp === 1) this.tell.toast('A boat can\'t take much more', 'bad'); return; }
    b.state = 'lost'; b.alive = false; b.t = 0; this.C.groundBlast?.(_v.copy(b.pos).setY(2), 1.1, true); this.tell.toast('A boat is gone', 'bad'); this.once('w61Lost', 7, 0.6, 6);
  }
  _sea(dt) {
    const C = this.C;
    for (const b of this.boats) {
      b.t += dt; if (b.state === 'sea') { b.z -= b.v * dt; if (b.z <= b.end) { b.z = b.end; b.state = 'sand'; b.t = 0; b.v = 0; this.world(b.x, b.z, 3, _v); if (!this.first) { this.first = true; this.once('a61Ashore', 7, 1.2, 8); } b.men = 3; } }
      if (b.state === 'sand' && b.men > 0 && b.t > 1 + (3 - b.men) * 1.1) { b.men--; const p = this.world(b.x + rnd(3), b.z - 22, 0, _v), q = this.world(b.x, b.z + 10, 0, _w); this.life.run(p, 4, q, 4); }
      const w = this.world(b.x, b.z, 2, _w); b.pos.copy(w); b.vel.set(0, 0, -b.v); if (b.fire > 0) { b.fire -= dt * 0.12; if ((b.sm = (b.sm ?? 0) - dt) <= 0) { b.sm = 0.3; this.smoke(_v.copy(b.pos).setY(5), 0.9, 7); } }
      if (b.pic) { b.pic.x = b.x; b.pic.z = b.z; b.pic.v = b.v; b.pic.burn = b.state === 'lost' ? 1 : clamp(b.fire ?? 0, 0, 0.8); b.pic.down = b.state === 'lost' ? smooth(3, 16, b.t) : 0; b.pic.ramp = b.state === 'sand' ? smooth(0.2, 1.4, b.t) : 0; }
      else if (b.state === 'sea' && (b.w = (b.w ?? 0) - dt) <= 0) { b.w = 0.35; C._spawn?.('foam', _v.copy(b.pos).setY(1), 0, 1, 3, 2.2, 3, 9); }
    }
    // the shells: four seconds in the air, and a white column where they come down; every third or so among the boats
    for (const i of LAST) { if (this.shoots?.[i] == null) continue; const r = this.ends.find(r => r.ring === i && r.kind === 'missile'); if (!r || r.dead) { this.shoots[i] = null; continue; } if ((this.shoots[i] -= dt) <= 0) { this.shoots[i] = this.pick({ easy: 9, normal: 7, hard: 5.4 }); const b = this.boats.filter(b => b.state === 'sea').sort(() => Math.random() - 0.5)[0]; if (b) { this.shells.push({ b, t: 3.6, hit: Math.random() < this.pick({ easy: 0.3, normal: 0.42, hard: 0.45 }), dx: rnd(1) }); C._spawn?.('flash', _v.copy(r.e.pos).setY(r.e.pos.y + 8), 0, 0, 0, 0.12, 5, 12); this.tell.boom?.(r.e.pos, 0.35); } } }
    for (let i = this.shells.length - 1; i >= 0; i--) { const s = this.shells[i]; if ((s.t -= dt) > 0) continue; this.shells.splice(i, 1); const wide = s.hit ? 14 : 45 + 40 * Math.random(); _v.copy(s.b.pos); _v.x += Math.sign(s.dx) * wide; _v.z += rnd(wide * 0.6); C.groundBlast?.(_v, 0.9, true); if (s.hit) this._hurtBoat(s.b, 1); }
    if (this.jets2.some(r => !r.e.alive)) this.once('w61Got', 5, 0.6, 5); if (this.pt > 52 && this.boats.some(b => b.state === 'sea')) this.once('x61Half', 5, 0, 8); if (this.pt > 74 && this.boats.some(b => b.state === 'sea')) this.once('f61Boats', 4, 0, 8);
    if (this.jets2.some(r => r.e.alive && r.state === 'lava' && C.target === r.e && C.targetHot)) this.once('w61Gun', 6, 0, 7);
  }
  points(put, n) {
    if (n <= 0) { if (this.pt < 9) return; const p = this.world(-4540, 2280); put(p.x, 40, p.z, 'Black Strand'); return; }
    const P = this.map(this.C.player.pos, _q);
    if (n === 1) { if (this.heat.hid) return; const L = TONGUES.slice(0, 3).map(f => f[0]), q = L.sort((a, b) => Math.hypot(a[0] - P.x, a[1] - P.z) - Math.hypot(b[0] - P.x, b[1] - P.z))[0], p = this.world(...q); put(p.x, this.land(p.x, p.z) + 60, p.z, 'Lava'); return; }
    if (n === 3) for (const b of this.boats) if (b.state === 'sea' && (b.fire ?? 0) > 0.55) { put(b.pos.x, 14, b.pos.z, 'Boat'); break; }
  }
  rows() { return [['Batteries', String(this.quiet), this.quiet * 250], ...(this.fromFire ? [['Out of the lava', String(this.fromFire), this.fromFire * 200]] : []), ...(this.phase >= 3 || this.ashore ? [['Boats on the sand', `${this.ashore} of ${this.m.boats}`, this.ashore * 400]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), quiet: this.quiet, shaken: this.shaken }; }
  tellTest() { return `heat ${this.heat.k.toFixed(2)}${this.heat.hid ? ' hid' : ''} boats ${this.boats.map(b => b.state[0] + b.hp).join(' ')} jets ${this.jets2.filter(r => r.e.alive).map(r => r.state).join(' ')} shaken ${this.shaken}`; }
  release() { super.release(); const S = this.thing('boats'); for (const b of this.boats) if (b.pic) S?.drop?.(b.pic); this.boats.length = 0; for (const r of this.jets2) if (r.e.alive) this.C.remove?.(r.e); this.jets2.length = 0; }
}
