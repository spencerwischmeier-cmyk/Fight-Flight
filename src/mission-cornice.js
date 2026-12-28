// "The Cornice", the nineteenth mission, at noon under the west wall of Hoarfell. One road leads along the shelf at its foot, from the north cove past the village of Thole, and
// three batteries dug in under the overhanging rock command every metre of it. Nothing reaches them there. But a winter of snow hangs over the edge of the wall eight
// hundred metres above: hit, it breaks off and goes down, and whatever lies under it is gone. Four lips of snow; under one of them is not a battery but the village.
// `Cornice` runs it: the lips (surface things the fight can lock, without a picture of their own), the snow on its way down, the lorries on the road. No page in it: it runs in Node.
import * as THREE from 'three';
import { NorthJob, clamp, levelOf } from './mission-north.js';
import { Hunters, sendAt } from './mission-hunters.js';
import { ROAD } from './north.js';

const SOLID = 1e6;
export const CORNICE = {
  id: 'the-cornice', name: 'The Cornice', place: 'Thole', area: 'north', sky: 'noon', kind: 'strike', act: 2,
  // its own hour: a clear winter noon, the low sun full on the wall, ice in the high air (a ring round the sun)
  light: { noon: { el: 23, az: 238, E0: 16, ice: 1, air: 0.75, veilK: 0.30, sunTint: [1.04, 1.0, 0.94] } }, hour: 'Clear winter noon',
  medal: { id: 'clear-the-cornice', name: 'The Cornice', text: 'Bring the snow down on the three batteries.' },
  blurb: 'Guns under the rock command the only road. The snow above them is the way to reach them.',
  checkpoints: true,
  brief: ['a30Brief1', 'v30Brief2', 'a30Brief3'],
  expect: 'The rock covers the guns from everything. The snow on the edge of the wall above them does not hold: hit it, and it buries what is under it. One lip hangs over the village. Leave that one.',
  suits: { by: 'missiles', text: 'Any aircraft will do that can climb: the snow lies eight hundred metres up.' },
  lives: 4, par: 250, leaks: 5, ranks: { S: 12000, A: 10000, B: 7400, easy: { S: 9700, A: 9300, B: 8000 }, hard: { S: 14400, A: 11500, B: 6800 } },
  look: 'wall',
  through: { one: 'A lorry', did: 'is lost', many: 'lorries', row: 'Lorries lost', why: 'Too many of the lorries were lost' },
  whys: { village: 'The snow came down on the village' },
  hints: { leak: 'The battery nearest the lorries first: the northern one, then south along the wall.', village: 'The lip over Thole cannot be locked. Look at what lies under a lip before you use the gun on it.' },
  goal: { island: 'Hoarfell', reach: 2600 },
  ship: { x: -13000, z: -1500, toward: { x: -13000, z: -9000 }, speed: 6 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: -12900, y: 190, z: -2300, toward: { x: -12600, z: -9000 } } },
  // the lips on the edge of the wall and what lies under each (metres from the goal); the road; the lorries: how many, how fast, when they set out, how far it is to the plain, how often a battery fires at them and how often it hits
  wall: {
    lips: [{ top: [-2600, -2700], foot: [-3270, -2570], name: 'The north battery' }, { top: [-2540, -2360], foot: [-3110, -2270], name: 'The middle battery' }, { top: [-2540, -2040], foot: [-3110, -2000], name: 'The south battery' }, { top: [-2490, -1720], foot: [-3205, -1700], name: 'Thole', village: true }],
    road: ROAD, lorries: 8, out: 2800, gap: 60, speed: 12, halt: 14, sets: { easy: 46, normal: 30, hard: 22 }, reach: 620, every: { easy: 13, normal: 8, hard: 7 }, hits: { easy: 0.35, normal: 0.55, hard: 0.6 }, armour: { easy: 115, normal: 115, hard: 92 },
  },
  calls: { leak: ['d30Lorry', null, 'a30Lost', null], win: 'a30Win' },
  phases: [
    {
      goal: 'Bring down the snow', plan: 'Bring the snow down on the three batteries', mood: 'last',
      objective: { type: 'job' },
      start: { toast: 'The snow on the edge, not the guns', say: 'a30Go' },
      tips: [{ at: 11, say: 'v30Rock' }, { at: 22, toast: 'One lip hangs over the village' }, { at: 46, say: 'd30Off' }],
      done: { toast: 'The road is open', say: 'd30Open' }, rest: 2,
    },
    {
      goal: 'See the lorries through', plan: 'Then keep their aircraft off the lorries', mood: 'boss',
      objective: { type: 'job' },
      at: { x: -5200, y: 1200, z: -1500, toward: { x: -3300, z: -1500 } },
      groups: [{ n: 3, at: 3, job: true, kind: 'fighter', from: [-6500, -9000], toast: 'Two fighters, for the lorries' }, { n: 4, at: 28, job: true, kind: 'drone', from: [-10500, 1500], toast: 'Drones, low from the sea' }, { n: 2, at: 62, job: true, kind: 'fighter', from: [-9500, -6500], toast: 'Two more, for the lorries' }, { n: 1, at: 40, kind: 'ace', bearing: 150, distance: 7500, height: 1900, hold: 7, toast: 'An ace, over the wall' }],
      tips: [{ at: 8, say: 'v30Told' }],
      done: { toast: 'The lorries are through', say: 'd30Through' }, rest: 3,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 6000, least: 13 }, mood: 'home',
      to: { x: -13000, y: 120, z: -1500, name: 'Morrow', ship: true }, at: { x: -5500, y: 1200, z: -500, toward: { x: -13000, z: -1500 } },
      tips: [{ at: 4, say: 'a30Home' }],
    },
  ],
};

// a place so many metres along a line of points: [x, z, ux, uz]
export function along(line, s, out = [0, 0, 0, 0]) {
  for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [p, q] = line[i], L = Math.hypot(p - a, q - b); if (s <= L || i === line.length - 1) { const k = clamp(s / L, 0, 1); out[0] = a + (p - a) * k; out[1] = b + (q - b) * k; out[2] = (p - a) / L; out[3] = (q - b) / L; return out; } s -= L; }
  return out;
}
export const lengthOf = line => line.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);
// The lip over the village is nothing to lock on to.
function never(C, e, dist) { if (C.target === e && dist < 5000 && C.now > (C.neverT ?? 0)) { C.neverT = C.now + 12; C.toast?.('Not that one: the village lies under it', 'bad'); } return 0; }
function covered(C, e, dist) { if (C.target === e && dist < 5000 && C.now > (C.coverT ?? 0)) { C.coverT = C.now + 14; C.toast?.('The rock covers them: hit the snow above', 'info'); } return 0; }

export class Cornice extends NorthJob {
  constructor(combat, m, goal, tell, was = null) {
    super(combat, m, goal, tell); const W = this.W = m.wall; this.level = levelOf(combat, W.every); this.hunters = new Hunters(combat); this.open = !!was; this._w = [0, 0, 0, 0]; this.whole = W.out;
    this.lips = W.lips.map((l, i) => ({ i, l, top: this.place(...l.top, 0), foot: this.place(...l.foot, 0), e: null, gun: null, down: 0, fireT: 2 + i * 1.7 }));
    const n = was?.lorries ?? W.lorries, s0 = was?.s ?? 0;
    this.lorries = Array.from({ length: n }, (_, i) => ({ i, s: s0 - i * W.gap, alive: true, f: { friend: true, ship: false, name: 'A lorry', alive: true, dead: false, home: false, pilot: true, invuln: 0, hp: SOLID, maxHp: SOLID, hitT: 0, flared: 1, kills: 0, size: 1.4, target: null, k: { spoof: 0.55 }, pos: new THREE.Vector3(), vel: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, 1) } }));
    this.lost = W.lorries - n; this._drive(0);
  }
  _stand() {
    this.stood = true; const C = this.C, W = this.W;
    const G = C.spawnSites?.(this.lips.filter(q => !q.l.village).map(q => ({ kind: 'gun', x: q.foot.x, z: q.foot.z, heading: 90 }))) ?? []; let i = 0;
    for (const q of this.lips) if (!q.l.village) { const e = q.gun = G[i++] ?? null; if (e) { e.k = this._gun ??= { ...e.k, name: 'Battery', many: 'batteries', tag: 'UNDER ROCK', shy: covered, gunHit: e.k.gunHit * 0.6, flakHit: e.k.flakHit * 0.7, burn: 0, blast: 0.1 }; e.hp = e.maxHp = SOLID; } }
    const S = C.spawnSites?.(this.lips.map(q => ({ kind: 'fuel', x: q.top.x, z: q.top.z, calm: true }))) ?? [];
    S.forEach((e, k) => { const q = this.lips[k], v = q.l.village; e.kind = 'snow'; e.k = this[v ? '_kept' : '_snow'] ??= { ...e.k, id: 'snow', name: v ? 'Snow over Thole' : 'Snow', many: 'lips of snow', tag: v ? 'THOLE BELOW' : 'SNOW', burn: 0, chain: 0, blast: 0, radius: 40, aim: 10, score: 0, ...(v && { shy: never }) }; e.hp = e.maxHp = Math.round(W.armour[this.level] * (v ? 2 : 1) * (C.level?.armour ?? 1)); q.e = e; });
  }
  // It has gone: the front of it runs down the wall in six seconds, and stands at the bottom as a white cloud for as long again.
  _slide(q, dt) {
    const C = this.C, was = q.down; q.down += dt / 6; this.near(q.top); this.near(q.foot); if (was >= 1.9) return; const W = this.see(0)?.falls;
    if (was < 0.22 && q.down >= 0.22 && this.buried !== 1) { this.eyeOn = q; this._look ??= new THREE.Vector3(); this._look.copy(q.top); this.show(5.2, this._look, q.foot, -640, 120, 430, 58); }          // (the first of them and the last: he is past the edge and climbing by then)
    if (this.eyeOn === q) { const u = clamp((q.down - 0.1) / 0.95, 0, 1); this._look.lerpVectors(q.top, q.foot, 0.30 + 0.62 * u); }
    const k = Math.min(1, q.down) ** 1.5, x = q.top.x + (q.foot.x - 90 - q.top.x) * k, z = q.top.z + (q.foot.z - q.top.z) * k, y = Math.max(0, C.ground?.(x, z) ?? 0);
    if (W) { if (was < 0.01) W.slide(q.top.x - 30, q.top.z, q.foot.x - 60, q.foot.z, 190, 5.7); } else if ((q.puffT = (q.puffT ?? 0) - dt) <= 0 && this.flat(q.foot) < 9000) { q.puffT = 0.1; const done = q.down > 1; for (let i = done ? 1 : 0; i < 2; i++) { const s = (Math.random() - 0.5) * (170 - 40 * k), b = -30 * Math.random(); this._a.set(x + b, y + 14, z + s); this.puff(this._a, 1, done ? -13 : -30, done ? 6 : 3, 0, 8, done ? 5 : 3.6, 26 + 18 * k, 90 + 50 * k); } }
    if (was < 0.94 && q.down >= 0.94) this._bury(q);
  }
  _bury(q) {
    const C = this.C; this.tell.boom?.(q.foot, 0.8);
    if (q.l.village) { this.facts.failed = 'village'; return; }
    const e = q.gun; if (e?.alive) { e.alive = false; e.wreck = false; e.sink = 0; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } }
    q.buried = true; const n = this.buried; this.tell.toast(n < 3 ? `Buried: ${q.l.name.toLowerCase()}` : 'All three are under the snow', 'good'); if (n < 3) this.tell.say(n === 1 ? 'a30One' : 'v30Two', 6, 0.3, 6);
  }
  get buried() { let n = 0; for (const q of this.lips) if (q.buried) n++; return n; }
  _drive(dt) {
    this.halt = (this.halt ?? 0) - dt; const W = this.W, go = (this.phase >= 1 || this.t > W.sets[this.level]) && !(this.phase > 1); let lead = null;
    for (const L of this.lorries) {
      if (!L.alive) continue;
      // (they keep their distance; and stop short of a battery that is still shooting only when Easy says so: they are cold, and in a hurry)
      const v = go && !(this.halt > 0) ? W.speed * (this.open ? 1.5 : 1) : 0; L.v = (L.v ?? 0) + (v - (L.v ?? 0)) * Math.min(1, dt * 0.8); L.s += L.v * dt; lead ??= L;
      const w = along(W.road, Math.max(0, L.s), this._w), p = this.place(w[0], w[1], 1.5, L.f.pos), back = Math.min(0, L.s); p.x += w[2] * back; p.z += w[3] * back; if (back) p.y = Math.max(0, this.C.ground?.(p.x, p.z) ?? 0) + 1.5;
      L.f.fwd.set(w[2], 0, w[3]); L.f.vel.copy(L.f.fwd).multiplyScalar(L.v);
    }
    this.head = lead; this.see(dt)?.lay(this.lorries, this.lips);
  }
  _lose(L) { L.alive = L.f.alive = false; this.lost++; if (!(this.halt > 0) && this.phase === 0) { this.halt = this.W.halt; this.tell.toast('The lorries have stopped: they wait for you', 'info'); if (this.lost === 2) this.tell.say('d30Wait', 5, 0.8, 9); }          /* (whoever has seen the one before him go up does not drive on at once) */ const C = this.C; this._a.copy(L.f.pos); C.groundBlast?.(this._a, 0.7); C.scars?.add?.(this._a, 0, 20, 0.6, 14); this.tell.leaked(); }
  // The batteries at the road: a shell every so often at whoever is nearest under them.
  _shell(dt) {
    const C = this.C, W = this.W, under = this.t > W.sets[this.level] && !(this.halt > 0);          // (nobody shells lorries that stand behind the drifts by the cove)
    for (const q of this.lips) {
      const e = q.gun; if (!e?.alive) continue; if (e.hp < e.maxHp) { e.hp = e.maxHp; if (!(this.coverT > this.t)) { this.coverT = this.t + 10; this.tell.toast('The rock covers them: hit the snow above', 'info'); } }
      let best = null, bd = W.reach; for (const L of this.lorries) if (under && L.alive && L.s > -20) { const d = Math.hypot(L.f.pos.x - q.foot.x, L.f.pos.z - q.foot.z); if (d < bd) { bd = d; best = L; } }
      if (!best || (q.fireT -= dt) > 0) continue; q.fireT = W.every[this.level] * (0.8 + 0.4 * Math.random());
      this._a.copy(q.foot).setY(q.foot.y + 8); C._spawn?.('flash', this._a, 0, 0, 0, 0.1, 6, 14);
      if (Math.random() < W.hits[this.level]) this._lose(best); else { this._a.copy(best.f.pos); this._a.x += (Math.random() - 0.5) * 60; this._a.z += 18 + Math.random() * 30; C.groundBlast?.(this._a, 0.4); }
    }
  }
  send(g) {
    const at = this.place(...g.from), H = this.head?.f ?? this.lorries[0].f, list = sendAt(this.C, g.n, g.kind, at.x, g.kind === 'drone' ? 500 : 1500, at.z, H.pos.x - at.x, H.pos.z - at.z, 6, 260); list.forEach((e, i) => { const up = this.lorries.filter(L => L.alive); this.hunters.add(e, (up[i % Math.max(1, up.length)] ?? this.lorries[0]).f); }); return list.length;
  }
  update(dt, run) {
    const f = this.facts, now = run.phase; this.t += dt; this.pt += dt;
    if (this.begin(run)) { if (now === 0 && !this.stood) this._stand(); if (now >= 1) { this.open = true; for (const q of this.lips) { if (q.e?.alive) { q.e.alive = false; q.e.wreck = false; } if (!q.l.village) q.buried = true; } } }
    if (now < 0 || now > 1) return;
    for (const q of this.lips) { if (q.e && !q.e.alive && !q.down && now === 0) { q.down = 0.001; q.e.wreck = false; q.e.sink = 0; this._a.copy(q.top).setY(q.top.y + 14); if (!this.see(0)?.falls) this.puff(this._a, 16, -14, 6, 0, 30, 3.6, 10, 40); this.tell.boom?.(q.top, 1, 'snowFall'); this.tell.boom?.(q.top, 0.5); } if (q.down) this._slide(q, dt); }
    this._drive(dt); if (now === 0) this._shell(dt); if (run.over || f.failed) return;
    for (const L of this.lorries) if (L.alive && L.f.hp < SOLID) { L.f.hp = SOLID; this._lose(L); if (run.over) return; }
    for (const h of this.hunters.list) if (!h.prey.alive && this.head) h.prey = this.head.f;
    this.hunters.update(dt);
    if (now === 0) { f.total = 3; f.done = this.buried; f.complete = f.done >= 3; if (!f.complete && this.head && this.head.s > this.whole - 200) f.complete = true; }
    else { const H = this.head; f.far = H ? Math.max(0, this.whole - H.s) : 0; f.complete = !H || f.far <= 0; }
  }
  rows() { const n = this.lorries.filter(L => L.alive).length; return [['Lorries through', `${n} of ${this.W.lorries}`, n * 350], ['Batteries buried', String(this.buried), this.buried * 600]]; }
  mark(marks, pool, phase) { return this.lay(marks, pool, phase, phase <= 0 ? this.lips.filter(q => !q.down && !q.l.village && q.gun?.alive).map(q => [q.top.x, q.top.y + 20, q.top.z, 'Snow'])          /* (nothing on the fourth: a mark on it said "here too", and it is the one to leave) */ : this.head ? [[this.head.f.pos.x, this.head.f.pos.y + 20, this.head.f.pos.z, 'Lorries']] : []); }
  keep() { return { lorries: this.lorries.filter(L => L.alive).length, s: Math.max(0, this.head?.s ?? 0) }; }
  release() { super.release(); for (const q of this.lips) for (const e of [q.e, q.gun]) if (e?.alive) { e.alive = false; e.wreck = false; } for (const L of this.lorries) L.f.alive = false; for (const e of this.C.enemies) if (e.prey && this.lorries.some(L => L.f === e.prey)) e.prey = null; }
}
