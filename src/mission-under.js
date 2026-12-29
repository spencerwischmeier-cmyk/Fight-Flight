// "Under the Edge", the thirty-second: up the Amber between the trees, from the sea to a place called Lantern Island that is on no map, to bring home three pictures of it. No gun wins this one: the camera is the weapon.
// Over the tops of the trees everybody sees him: the towers in the forest, the patrol over the river, the boat in the Sleeping Pool. Under them nobody does (src/unseen.js). Ropes hang across, and a footbridge: under
// them or over them; herons sit on one bank or the other. At the island he has to come up over the trees, put the nose on the thing, hold it still for a second, and be gone again: up for six seconds, no more.
// Then the Harbourmaster closes the river, and the way out is upstream, as far as a white wall of water. `Under` runs it; the finder and the pictures he takes are src/mouths-show.js. No page in it: it runs in Node.
import * as THREE from 'three';
import { Reed, at, river, me, foe, p2, Road, clamp, turned, DELTA } from './mission-delta.js';
import { Unseen } from './unseen.js';
import { Boats } from './mouths-boats.js';
import { CAMP } from './areas/delta-things-plan.js';

const G = at('Lantern Island'), GOAL = 'Lantern Island', xz = q => p2(G(...q));
const UP = [...river('Middle Mouth', GOAL, { from: [5000, 16800], to: [1500, 9000] }), ...river('The Amber', GOAL, { from: [1500, 9000], to: [500, -900] }).slice(1)], OUT = river('The Amber', GOAL, { from: [500, -900], to: [-4300, -9200] });
export const UNDER = {
  id: 'under-the-edge', name: 'Under the Edge', place: 'The Amber', sky: 'noon', kind: 'low run', act: 4, area: 'delta',
  blurb: 'Up the river, below the tops of the trees, with a camera.',
  medal: { name: 'Under the Edge', text: 'Bring home three pictures of Lantern Island.' },
  checkpoints: true,
  brief: ['a42Brief1', 's42Brief2', 'v42Brief3'],
  expect: 'Stay lower than the trees and nobody sees you. The bar shows how sure they are. At the island come up, point the nose at what is marked and hold it still: the camera does the rest.',
  suits: { by: 'turn', text: 'One that turns well: the river has bends, and the trees stand close.' },
  lives: 4, par: 230, ranks: { S: 8300, A: 6000, B: 4200, easy: { S: 6600, A: 4400, B: 3300 }, hard: { S: 10300, A: 7400, B: 5000 } },
  whys: { warned: 'They know. The island has been cleared' },
  hints: { warned: 'Lower. Under the tops of the trees nobody sees you, and over them everybody does.', down: 'Ease the turns, and use the brake before a bend and not in it.' },
  bar: 'Seen', barOnly: true, finds: { easy: 8, normal: 6, hard: 5 },
  goal: { island: GOAL, reach: 1600 },
  start: { at: { ...G(5550, 19300), y: 95, toward: G(5000, 16800) } },
  camera: { near: 330, far: { easy: 1700, normal: 1350, hard: 1150 }, cone: { easy: 11, normal: 8.5, hard: 7 }, hold: { easy: 0.75, normal: 0.95, hard: 1.15 }, down: 0.055, wind: 3.2 },          // (wind: seconds until the next picture can be taken)
  // metres up the river from the sea; side: which bank (over 0: the right one going up). Ropes hang `high` metres over the water, a footbridge higher
  towers: [[2300, 1, 260], [6000, -1, 230], [16100, -1, 210], [18900, 1, 200]], birds: [[4300, -1], [15000, 1], [20300, -1]], ropes: [[7300, 26], [14200, 26], [17500, 35, true]], away: { towers: [[3300, 1, 220]], ropes: [[2400, 26], [6300, 35, true]], birds: [[4700, -1]] },
  calls: { win: 'a42Win' },
  phases: [
    {
      goal: 'Up the river', plan: 'Up the river, under the trees', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Stay lower than the trees', say: 'a42Go' },
      done: { toast: 'There it is: Lantern Island', say: 'a42Camera' }, rest: 0,
    },
    {
      goal: 'Three pictures', plan: 'Come up, three pictures, down again', mood: 'low',
      objective: { type: 'job' }, at: { ...G(-2300, 700), y: 100, toward: G(500, -900) },
      tips: [{ at: 3, toast: 'Up, nose on it, hold it still, down' }],
      done: { toast: 'Three pictures: now be gone', say: 'a42Got' }, rest: 0,
    },
    {
      goal: 'Out, up the river', plan: 'Out by the upper river', mood: 'low',
      objective: { type: 'job' }, at: { ...G(1500, -1500), y: 110, toward: G(2500, -2400) },
      start: { toast: 'They are closing the river' },
      tips: [{ at: 7, say: 'h42Close' }],
    },
  ],
  plan: () => ({ centre: [-300, 6200], span: 24500, aims: ['The river', 'Lantern Island', 'The Long Veil'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 900, name: 'Not on the map' }, look: { at: [0, 0], d: 1.3, yaw: -20, pitch: 34 } }],
    [{ t: 0.05, ...me(UP.filter((_, i) => i % 5 === 0).map(q => [q[0], q[1]]), 90), draws: 7, look: { at: xz([0, 7000]), d: 2, yaw: 24, pitch: 40 } }, { t: 0.5, side: 'goal', ring: { at: xz([-600, 6200]), r: 1100, name: 'The Sleeping Pool' } }],
    [{ t: 0.1, ...foe('fighter', 2, 'A patrol', xz([-3000, 5600]), xz([-1500, 1200]), 600), look: { at: xz([-1500, 2500]), d: 1.6, yaw: 40, pitch: 34 } }, { t: 0.5, side: 'goal', ring: { at: xz([DELTA['The Long Veil'][0], DELTA['The Long Veil'][1]]), r: 900, name: 'The Long Veil' } }],
  ] }),
};

// (from which side each is to be taken: the first as he comes up the river, the others from across the island: so it is three times up and down, and round it in between)
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), SIDES = [2.6, 2.6 - 2.1, 2.6 + 2.1], ROUND = 1.25;
export class Under extends Reed {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.up = new Road(UP); this.out = new Road(OUT); this.boats = new Boats(this); this.found = w.found ?? 0; this.under = w.under ?? 0; this.torn = w.torn ?? 0; this.taken = w.taken ?? []; this.fine = w.fine ?? 0; this.most = this.pick(this.m.finds); this.found = Math.min(this.found, this.most - 2);          // (taken up again, he has one mistake left at the least)
    this.s = 0; this.frame = { on: false, k: 0, why: '', name: '', at: new THREE.Vector3() }; this.snap = null;
    this.patrol = []; this.round = (C, e, dt) => this._round(e, dt); this.ropes = []; this.spots = [['The huts', -20, -39], ['The landing', CAMP.landing.u, CAMP.landing.v + 60], ['The aircraft', CAMP.plane.u, CAMP.plane.v]].map(([name, u, v], i) => ({ name, ...xzOf(u, v), from: SIDES[i], done: this.taken.includes(name) }));
    this.eyes = new Unseen(this, {}); import('./mouths-show.js').catch(e => console.warn('The finder did not come:', e));
  }
  // a place so far along a river and so far to one side of its middle, in metres from the goal
  _beside(road, s, side, out = {}) { road.at(s, out); out.x += Math.cos(out.h) * side; out.z -= Math.sin(out.h) * side; return out; }
  // where the bank is, from the middle outward (metres)
  _bankAt(road, s, sign) { const p = {}; for (let o = 60; o < 900; o += 20) { this._beside(road, s, sign * o, p); if (this.bank(this.here(p.x, p.z, 0, _v)) < 4) return o; } return 400; }
  _lay(road, o) {
    const mid = this.mid, E = this.eyes, eyes = o.towers.map(([s, sign, inland]) => { const p = this._beside(road, s, sign * (this._bankAt(road, s, sign) + inland)); return { x: p.x, z: p.z, h: 13, name: 'A tower', say: 'A tower sees you', reach: 2500, s, tower: true }; });
    E.eyes = E.eyes.filter(e => !e.tower); for (const e of eyes) E.add(e); this.thing('watch')?.put?.(E.eyes.filter(e => e.tower).map(e => ({ x: e.x + mid[0], z: e.z + mid[1], h: Math.atan2(-(road.at(e.s).x - e.x), -(road.at(e.s).z - e.z)) })));
    E.herons = o.birds.map(([s, sign]) => { const p = this._beside(road, s, sign * (this._bankAt(road, s, sign) - 34)); return { x: p.x, z: p.z, s, side: sign, near: 150, up: false }; }); E.sat = false;
    this.ropes = !this.thing('ropes') ? [] : o.ropes.map(([s, high, bridge]) => { const a = this._beside(road, s, -(this._bankAt(road, s, -1) + 9)), b = this._beside(road, s, this._bankAt(road, s, 1) + 9), m = road.at(s), y = this.land(...(q => [q.x, q.z])(this.here(m.x, m.z, 0, _v))) + high, l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { s, a, b, y, high, sag: bridge ? 5 : 4, bridge: !!bridge, half: l / 2, ux: (b.x - a.x) / l, uz: (b.z - a.z) / l, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, was: null, done: false }; });
    this.thing('ropes')?.put?.(this.ropes.map(r => ({ ax: r.a.x + mid[0], az: r.a.z + mid[1], bx: r.b.x + mid[0], bz: r.b.z + mid[1], y: r.y, rags: !r.bridge, bridge: r.bridge })));
  }
  begin(n) {
    const f = this.facts, E = this.eyes; this.road = n === 2 ? this.out : this.up; this.k0 = 0;
    if (n < 2 && !this.laid) {
      this.laid = true; E.shy(9); this._lay(this.up, this.m); const pool = G(-300, 6150), loop = Array.from({ length: 13 }, (_, i) => [pool.x + 170 * Math.cos(i * Math.PI / 6), pool.z + 330 * Math.sin(i * Math.PI / 6)]);          // (it goes round and round on the pool's eastern half: the west is open)
      this.gun = this.boats.put([{ kind: 'gunboat', road: new Road(loop.map(([x, z]) => [x + 330, z])), s: 0, speed: 5, looked: true, theirs: true, nets: 0, lamp: 1, deep: 0.4 }])[0]; E.add({ x: 0, z: 0, boat: this.gun, name: 'The gunboat', say: 'The gunboat sees you', reach: 2200, low: 560, h: 9 });
      const list = this.come(2, 'fighter', G(-1500, 3500).x + 2500, G(-1500, 3500).z, 520, G(-1500, 6000), { hold: 999 }); for (const e of list) { e.kWas = e.k; e.k = { ...e.k, own: this.round, tag: 'PATROL' }; E.add({ e, name: 'The patrol', say: 'The patrol sees you', reach: 2300 }); } this.patrol = list;
    }
    if (n === 1) { for (const t of CAMP.towers) E.add({ x: t.x - this.mid[0], z: t.z - this.mid[1], h: 18, reach: 1800, low: 300, pace: this.pick({ easy: 0.19, normal: 0.19, hard: 0.18 }), name: 'The camp', say: 'The camp sees you', camp: true }); this.frame.on = true; this.boats.off(this.gun); for (const e of E.eyes) if (e.tower) e.on = false; }          // (at the island only the camp and the patrol look out: he has to come up three times)
    if (n === 2) {
      E.shy(9); this.frame.on = false;          // (time to get down again after the last picture)
      E.eyes = E.eyes.filter(e => !e.camp && !e.boat); this._lay(this.out, this.m.away); if (!this.patrol.some(e => e.alive && e.kWas)) this.patrol = []; const way = [5600, 4300, 3000, 1900, 3000, 4300].map(s => { const p = this.out.at(s), q = this.here(p.x, p.z); return { x: q.x, z: q.z }; });
      this.after3(4, () => { this.helis = this.C.spawnHelis?.({ n: 2, x: way[0].x, z: way[0].z, path: way, high: 48, hold: 7 }) ?? []; for (const e of this.helis) E.add({ e, name: 'A helicopter', say: 'A helicopter sees you', reach: 1500, low: 620 }); this.after3(11, () => this.once('v42Heli', 6, 0, 9)); });
    }
    f.total = n === 1 ? 3 : 0;
  }
  // The patrol goes round over the river until somebody has seen him
  _round(e, dt) { const C = this.C, i = this.patrol.indexOf(e), c = this.here(...xz([-1700, 3400]), 0, _w), a = Math.atan2(e.pos.z - c.z, e.pos.x - c.x) + 0.42, r = 2500 + i * 160; e.dist = e.pos.distanceTo(C.player.pos); e.state = 'transit'; _v.set(c.x + Math.cos(a) * r, this.land(c.x, c.z) + 560 + i * 45, c.z + Math.sin(a) * r); C._fly(e, _v, e.turn, 200, dt); C._wear(e); if (e.hp < e.maxHp) this._found({ name: 'The patrol', shot: true }); }
  _rouse() { let n = 0; for (const e of this.patrol) if (e.alive && e.kWas) { e.k = e.kWas; e.kWas = null; e.cooldown = 4 + 2 * Math.random(); n++; } this.eyes.eyes = this.eyes.eyes.filter(q => !this.patrol.includes(q.e)); return n; }
  _found(by) {
    this.found++; this.eyes.shy(12); const left = this.most - this.found; this.tell.toast(left > 0 ? `Found: ${left} more and they clear it` : 'Found once too often', 'bad'); this.once(this.found === 1 ? 'v42Seen' : this.found === 2 ? 'h42Report' : 'v42Seen2', 7, 0.4, 8); if (left <= 0) { this.facts.failed = 'warned'; return; }
    if (!this._rouse() && this.up1 !== this.phase) { this.up1 = this.phase; const P = this.C.player, q = this.map(P.pos), m = this.mid; this.come(2, 'fighter', q.x - m[0] - P.fwd.x * 5500, q.z - m[1] - P.fwd.z * 5500, 900, { x: q.x - m[0], z: q.z - m[1] }, { hold: 8 }); } void by;
  }
  // how far along the river he is: the nearest of its points not far from the last
  _along(road) { const q = this.map(this.C.player.pos, this._m ??= {}), x = q.x - this.mid[0], z = q.z - this.mid[1], L = road.pts; let b = this.k0 ?? 0, bd = 1e18; for (let i = Math.max(0, b - 10); i < Math.min(L.length, b + 26); i++) { const d = (L[i][0] - x) ** 2 + (L[i][1] - z) ** 2; if (d < bd) { bd = d; b = i; } } this.k0 = b; this.aside = Math.sqrt(bd); return road.len[b]; }
  _rope(r) {
    if (r.done) return; const q = this._m, x = q.x - this.mid[0] - r.x, z = q.z - this.mid[1] - r.z, on = x * -r.uz + z * r.ux, u = x * r.ux + z * r.uz, was = r.was; r.was = on; if (was == null || was * on > 0 || Math.abs(on - was) > 60 || Math.abs(u) > r.half) return; r.done = true; const y = this.C.player.pos.y, hang = r.y - r.sag * (1 - (u / r.half) ** 2), what = r.bridge ? 'bridge' : 'rope';
    if (Math.abs(y - hang) < (r.bridge ? 6 : 4.6)) { this.torn++; this.C._hurt?.(r.bridge ? 30 : 18, 'rope'); this.eyes.m = Math.min(0.95, this.eyes.m + 0.3); this.thing('ropes')?.cut?.(this.ropes.indexOf(r)); this.tell.toast(r.bridge ? 'Through the bridge' : 'Through the rope', 'bad'); this.once('a42Rope', 6, 0.4, 5); this.tell.boom?.(this.C.player.pos, 0.3, 'graze'); }
    else if (y < hang) { this.under++; this.tell.toast(`Under the ${what}`, 'good'); this.once('w42Under', 4, 0.5, 5); }
  }
  _see(n) {
    const by = this.eyes.update(this._dt); if (by) this._found(by); const W = this.thing('watch'); if (W?.lit) { let i = 0; for (const e of this.eyes.eyes) if (e.tower) W.lit(i++, e === this.eyes.by ? 1 : 0.3); } void n;
  }
  // Whoever hunts him loses him under the trees: his lock breaks, and he takes his time before the next (the rule of the whole river, for missiles as well)
  _lose(dt) {
    this.hid = this.eyes.under ? (this.hid ?? 0) + dt : 0; if (this.hid < 1.6) return; const C = this.C, k = this.pick({ easy: 1, normal: 0.9, hard: 0.7 }), lock = (C.fair?.lock ?? 1) + 0.8; let some = false; for (const e of C.enemies) { if (!e.alive || e.fort || e.kind !== 'fighter' || e.kWas) continue; if (e.cooldown < lock) { e.cooldown = lock; some = true; } e.cooldown += dt * k; }
    if (some && (this.toldLost = (this.toldLost ?? 0) + 1) < 3) this.tell.toast('Under the trees they lose you', 'good');
  }
  // The camera: is the thing in the middle of the picture, near enough, from high enough, with nothing before it, and held still?
  _camera(dt) {
    const K = this.m.camera, P = this.C.player, F = this.frame; let best = null, bc = -2; for (const s of this.spots) if (!s.done) { this.here(s.x, s.z, 0, s.pos ??= new THREE.Vector3()); s.pos.y = this.land(s.pos.x, s.pos.z) + 5; _v.subVectors(s.pos, P.pos); s.d = _v.length(); s.cos = _v.dot(P.fwd) / s.d; const c = s.cos - s.d / 9000 - (Math.abs(turned(Math.atan2(P.pos.z - s.pos.z, P.pos.x - s.pos.x) - s.from)) > ROUND ? 0.35 : 0); if (c > bc) { bc = c; best = s; } }
    if (!best || P.dead) { F.name = ''; F.k = 0; return; } if (F.spot !== best) { F.spot = best; F.k = 0; } F.name = best.name; F.at.copy(best.pos); const far = this.pick(K.far), cone = Math.cos(this.pick(K.cone) * Math.PI / 180), d = best.d;
    if ((this.losT = (this.losT ?? 0) - dt) <= 0) { this.losT = 0.15; _w.copy(best.pos); _w.y += 9; this.blind = !!this.C.landBetween?.(P.pos, _w); }
    const why = this.pt < (this.windT ?? 0) ? 'Winding on' : Math.abs(turned(Math.atan2(P.pos.z - best.pos.z, P.pos.x - best.pos.x) - best.from)) > ROUND ? 'From the other side' : d > far ? 'Closer' : d < K.near ? 'Too close' : this.blind || P.pos.y - best.pos.y < d * K.down ? 'Higher' : best.cos < cone ? 'Nose on it' : 'Hold it'; F.why = why; F.k = clamp(F.k + (why === 'Hold it' ? dt / this.pick(K.hold) : -dt * 0.8), 0, 1); F.tick = why === 'Hold it';
    if (F.k >= 1) { best.done = true; F.k = 0; this.windT = this.pt + K.wind; this.taken.push(best.name); const good = d < 800; if (good) this.fine++; this.snap = { n: this.taken.length, name: best.name, t: this.t, good }; this.tell.beep?.(1250, 0.05, 0.16); this.after3(0.09, () => this.tell.beep?.(820, 0.06, 0.12)); this.tell.toast(`Picture ${this.taken.length} of 3: ${best.name.toLowerCase()}`, 'good'); if (this.taken.length === 1) { this.once('a42One', 6, 0.8, 7); this.once('a42Side', 6, 6, 13); } if (this.taken.length === 2) this.once('x42Two', 7, 0.8, 8); }
  }
  step(dt, n) {
    const f = this.facts, P = this.C.player; this._dt = dt; this.boats.update(dt); for (const e of this.eyes.eyes) if (e.boat) { e.x = e.boat.x; e.z = e.boat.z; } if (P.dead) { this.eyes.update(dt); return; }
    this.s = this._along(this.road); this._see(n); this._lose(dt); if (f.failed) return; for (const r of this.ropes) this._rope(r); const s = this.s;
    if (n === 0) {
      const d = this.far(this.here(0, 0, 0, _v)); f.far = Math.max(0, Math.min(this.up.length - s, d) - 2300); f.complete = d < 2450 || s > this.up.length - 2400;
      if (s > 3000) this.once('s42Herons', 5, 0, 8); if (s > 5600) this.once('s42Rope', 6, 0, 9); if (s > 10200) this.once('s42Pool', 6, 0, 10); if (this.found && this.gun && !this.gun.e && this.far(this.gun.pos) < 2600) this.boats.arm(this.gun);
    } else if (n === 1) { this._camera(dt); f.total = 3; f.done = this.taken.length; f.complete = this.taken.length >= 3; if (this.pt > 40 && !this.taken.length) this.once('a42Up', 6, 0, 8); }
    else { f.far = Math.max(0, this.out.length - s - 300); f.complete = this.pt > 3 && s > this.out.length - 400; if (s > this.out.length - 3300) this.once('a42Fall', 7, 0, 9); }
  }
  // He is set down again where he was, over the water, between the trees
  again() { const s = clamp(this.s - 200, 100, this.road.length - 900), a = this.road.at(s), b = this.road.at(s + 420, {}), q = this.here(a.x, a.z, 0, _v); this.tell.setOff(q.x, this.land(q.x, q.z) + 62, q.z, b.x - a.x, b.z - a.z); this.eyes.shy(8); return true; }
  points(put, n) {
    if (n === 1) { for (const s of this.spots) if (!s.done) { const p = this.here(s.x, s.z); put(p.x, this.land(p.x, p.z) + 6, p.z, s.name); } return; }
    const R = this.road ?? this.up, s = this.s; let k = null; for (const r of this.ropes) if (!r.done && r.s > s - 40 && r.s < s + 1900 && (!k || r.s < k.s)) k = r; if (k) { const p = this.here(k.x, k.z); put(p.x, k.y - k.sag, p.z, k.bridge ? 'Bridge' : 'Rope'); }
    for (const h of this.eyes.herons) if (!h.up && h.s > s && h.s < s + 1500) { const p = this.here(h.x, h.z); put(p.x, this.land(p.x, p.z) + 4, p.z, 'Herons'); }
    const to = Math.min(R.length, (Math.floor((s + 700) / 1300) + 1) * 1300), q = R.at(to, {}), p = this.here(q.x, q.z); put(p.x, this.land(p.x, p.z) + 34, p.z, to >= R.length ? (n === 2 ? 'The Long Veil' : 'Lantern Island') : 'The river');
  }
  has() { return false; }
  warned() { if (!this.eyes.under && this.phase !== 1) this.once('a42Over', 6, 0, 9); }
  rows() { return [['Pictures', `${this.taken.length} of 3`, this.taken.length * 1100 + this.fine * 300], ['Found', this.found ? String(this.found) : 'Never', this.found ? (this.found === 1 ? 1000 : -400 * (this.found - 2)) : 2500], ...(this.under ? [['Under a rope or a bridge', String(this.under), this.under * 200]] : []), ...(this.torn ? [['Torn down', String(this.torn), -150 * this.torn]] : [])]; }
  keep() { return { ...super.keep(), found: this.found, under: this.under, torn: this.torn, taken: [...this.taken], fine: this.fine }; }
  tellTest() { return `s ${Math.round(this.s)}/${Math.round(this.road?.length ?? 0)} aside ${Math.round(this.aside ?? 0)} over ${Math.round(this.eyes.over)} sure ${this.eyes.m.toFixed(2)} ${this.eyes.word} found ${this.found} ${this.phase === 1 ? `${this.frame.name} ${this.frame.why} ${this.frame.k.toFixed(1)}` : ''}`; }
  release() { super.release(); this.boats.release(); this.thing('watch')?.gone?.(); this.thing('ropes')?.gone?.(); }
}
const xzOf = (u, v) => { const c = Math.cos(CAMP.a), s = Math.sin(CAMP.a); return { x: u * c - v * s + CAMP.x - DELTA[GOAL][0], z: u * s + v * c + CAMP.z - DELTA[GOAL][1] }; };
