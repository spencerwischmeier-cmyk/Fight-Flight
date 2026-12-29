// "Sea Fire", the thirty-fifth: a night with no moon, and barges that go down to the sea with their lamps out. But the water is warm, and warm water glows where it is stirred: the deeper a barge lies the brighter it
// burns behind her. Only the wakes show them. To lock one he needs light, or has to be close; the only lamps he has are his own flares.
// In the second row one wake is thin: that barge lies high. It is no ammunition; it is forty people under a deck, towed between the others on purpose.
// And then Drover has to come down on black water to fetch them: so somebody draws him a line on it. Low, straight and fast over the sea a jet stirs it like a boat, and it burns behind him for a minute.
// `Fire` runs it; the light on the water is src/mouths-show.js (`gleam`), the wakes RIVER's. No page in it: it runs in Node.
import * as THREE from 'three';
import { Reed, at, me, foe, p2, Road, clamp } from './mission-delta.js';
import { Boats } from './mouths-boats.js';
import { FlyingBoat } from './mission-drover.js';

const G = at('The Mouths'), xz = (x, z) => p2(G(x, z)), ROW = [xz(11500, 16700), xz(10700, 18300), xz(7600, 19300), xz(2600, 19900), xz(-2400, 20200)];
export const SEAFIRE = {
  id: 'sea-fire', name: 'Sea Fire', place: 'The Mouths', sky: 'moonless', hour: 'Night, no moon', kind: 'night raid', act: 4, area: 'delta',
  blurb: 'No moon and no lamps. The water shows them.',
  medal: { name: 'Sea Fire', text: 'Bring forty people home by the light of the wakes.' },
  checkpoints: true,
  brief: ['a45Brief1', 's45Brief2', 'a45Brief3'],
  expect: 'Look for the light behind the barges: the deeper they lie, the brighter it burns. It is too dark to lock from afar. Your flares are lamps: drop one on the way in, and you have twenty seconds of light.',
  suits: { by: 'armour', text: 'One that can take a hit: over the water there is nothing to hide behind.' },
  lives: 4, par: 270, ranks: { S: 8600, A: 7500, B: 4800, easy: { S: 7000, A: 6200, B: 4800 }, hard: { S: 10300, A: 8800, B: 5500 } },
  whys: { people: 'There were people on that barge' },
  hints: { people: 'Look at the wake first. The one that hardly glows carries no ammunition.', down: 'They shoot at what they see. When your flare has burnt out, so has theirs.' },
  bar: 'The line', barOnly: true, near: 60,
  goal: { island: 'The Mouths', reach: 6000 },
  start: { at: { ...G(8500, 24700), y: 390, toward: G(8900, 18750) } },          // (from the open sea in the south: the row lies across his way, and its wakes are long lines and not points)
  dark: { near: { easy: 1500, normal: 1250, hard: 1000 }, light: 2300, burns: { easy: 32, normal: 27, hard: 22 } },
  line: { long: 1500, cells: 14, wide: { easy: 190, normal: 155, hard: 120 }, high: { easy: 130, normal: 105, hard: 82 }, fades: { easy: 160, normal: 135, hard: 105 } },
  calls: { win: 'a45Win' },
  phases: [
    {
      goal: 'Find the wakes', plan: 'Find the barges by their wakes, and sink them', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Look for light on the water', say: 'a45Go' },
      tips: [{ at: 7, say: 's45Burns' }, { at: 22, toast: 'Too dark to lock? Drop a flare' }],
      done: { toast: 'The first row is gone', say: 'a45First' }, rest: 3.5,
    },
    {
      goal: 'The second row', plan: 'Three more. Look before you fire', mood: null,
      objective: { type: 'job' }, at: { ...G(9500, 22600), y: 400, toward: G(10000, 18450) },
      start: { toast: 'Three wakes: two deep, one thin', say: 'a45Row' },
      tips: [{ at: 6, say: 's45Thin' }, { at: 15, say: 'v45People' }],
      done: { toast: 'Only the people are left' }, rest: 1.5,
    },
    {
      goal: 'Draw Drover a line', plan: 'Show Drover where the water is', mood: null,
      objective: { type: 'job' }, at: { ...G(8800, 20300), y: 260, toward: G(9000, 18900) },
      start: { toast: 'Low and straight, mark to mark', say: 'd45Line' },
    },
  ],
  plan: () => ({ centre: [550, 5450], span: 15500, aims: ['0.1|0.0', '1.0', '2.0'], lines: [
    [{ t: 0, side: 'goal', ring: { at: xz(11200, 16600), r: 1300, name: 'East Mouth' }, look: { at: xz(10000, 17500), d: 1.5, yaw: -20, pitch: 34 } }, { t: 0.45, side: 'foe', units: { shape: 'cargo', n: 4, name: 'No lamps', at: ROW[1], to: ROW[2], h: 0 }, path: ROW, h: 60, draws: 6 }],
    [{ t: 0.1, note: 'It burns behind them', at: ROW[2], h: 900, storm: { kind: 'glow', at: ROW[2], r: 3000, along: ROW.slice(0, 3).map(p => [p[0] - ROW[2][0], p[1] - ROW[2][1]]) }, look: { at: xz(8800, 18900), d: 1.1, yaw: 40, pitch: 30 } }],
    [{ t: 0.1, ...me([xz(4600, 21300), xz(8000, 19800), xz(10400, 18600)], 500), look: { at: xz(8000, 19600), d: 1.4, yaw: 60 } }],
  ] }),
};
void foe;

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), TRAIL = 160;
export class Fire extends Reed {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.boats = new Boats(this); this.road = new Road(ROW); this.D = this.m.dark; this.N = this.m.line; this.lights = []; this.sunk = w.sunk ?? 0; this.holed = w.holed ?? 0; this.flareNo = this.C.player.flareNo ?? 0; this.near1 = this.pick(this.D.near);
    // his own light on the water: a ring of places { x, z, when, how bright }, written here and drawn by src/mouths-show.js
    this.gleam = { pts: new Float32Array(TRAIL * 4), n: TRAIL, head: 0, x: 0, z: 0, on: false, last: this.pick(this.N.fades) * 0.45 }; this.boats.stir = 1; import('./mouths-show.js').catch(e => console.warn('The light on the water did not come:', e));
  }
  begin(n) {
    const B = this.boats, r = this.road; this.thing('boats')?.seafire?.(1.5); this.sure = null; const k = (kind, s, side = 0, deep = 0.95, more = {}) => ({ kind, road: r, s, side, speed: 5, now: 5, theirs: true, looked: true, deep, nets: 0, lamp: 0, crew: 0, ...(kind === 'barge' ? { armour: this.pick({ easy: 0.4, normal: 0.5, hard: 0.8 }) } : {}), ...more });          // (full of ammunition: one that sits is enough, but on Hard)
    if (n === 0) { B.clear(); this.list = B.put([k('tug', 3700, 0, 0.45), k('barge', 3500), k('barge', 3290), k('barge', 3080), k('gunboat', 3620, 170, 0.35), k('gunboat', 3130, -170, 0.35)]); this.want = this.list.slice(1, 4); }
    if (n === 1) { B.clear(); this.list = B.put([k('tug', 2700, 0, 0.45), k('barge', 2480), k('barge', 2230, 0, 0.12, { crew: 1, people: true, theirs: false, armour: 1.25 }), k('barge', 1980), k('gunboat', 2380, -190, 0.35), k('gunboat', 2050, 190, 0.35)]); this.want = [this.list[1], this.list[3]]; this.people = this.list[2]; this.list[2].people = true; }
    if (n === 2) {
      if (!this.people || this.people.dead) { B.clear(); this.people = B.put([k('barge', 2700, 0, 0.12, { crew: 1, theirs: false })])[0]; this.people.people = true; } for (const b of this.boats.list) if (b !== this.people && !b.dead) { this.boats.off(b); b.speed = 9; }          // (whoever of theirs is left makes off in the dark)
      this.boats.off(this.people); this.list = [this.people]; this.people.speed = 0; this.people.wave = 1; this._strip(); this.after3(this.pick({ easy: 40, normal: 28, hard: 18 }), () => this._gunners());
    }
    for (const b of this.list) if (b !== this.people || n === 1) { B.arm(b); if (b.people && b.e) { b.e.k = this._pk ??= { ...b.e.k, shy: (C, e) => { this._not(); return 0.5; } }; } b.known = false; }
    for (const b of this.list) B.dark(b, true);          // (all of them are given their places in the fight first: one in the dark would lose his to the next)
  }
  // Which way Drover comes in, and the line that he needs: from the open sea in the south up to the barge
  _strip() {
    const p = this.people, u = [0, -1], L = this.N.long; this.spot = new THREE.Vector3(); this.run1 = u; this.sx = p.x + 75; this.sz = p.z + 60; this.cells = new Float32Array(this.N.cells); this.boat = null; this.lit1 = false; void L; this.here(this.sx, this.sz, 0, this.spot);
  }
  _gunners() { const p = this.people, spots = [[p.x + 2300, p.z - 1500], [p.x - 2500, p.z - 900]], L = this.boats.put(spots.map(([x, z]) => ({ kind: 'gunboat', x, z, h: Math.atan2(-(p.x - x), -(p.z - z)), speed: this.pick({ easy: 8, normal: 10, hard: 13 }), theirs: true, looked: true, deep: 0.4, lamp: 1, nets: 0, guns: { gunRange: this.pick({ easy: 1000, normal: 1150, hard: 1350 }) } }))); for (const b of L) { this.boats.arm(b); b.lampOn = true; b.known = true; } this.gunners = L; this.tell.toast('Two gunboats, lamps on', 'bad'); this.once('v45Hunt', 7, 0, 9); }
  _not() { if (this.C.target?.boat?.people && this.C.now > (this.notT ?? 0)) { this.notT = this.C.now + 9; this.tell.toast('Not that one: look at its wake', 'bad'); this.once('a45Not', 8, 0, 5); } }
  innocent(b) { if (b.people) this.facts.failed = 'people'; }
  lit(p) { for (const f of this.lights) if (Math.hypot(p.x - f.p.x, p.z - f.p.z) < this.D.light) return true; return false; }
  _lamps(dt) {
    const C = this.C, P = C.player; if ((P.flareNo ?? 0) !== this.flareNo) { this.flareNo = P.flareNo ?? 0; if (!P.dead) { this.lights.push({ p: P.pos.clone(), t: this.pick(this.D.burns), k: 0 }); if (this.phase < 2 && (this.list ?? []).some(b => !b.dead && this.lit(b.pos))) this.once('v45Lit', 6, 0.6, 13); } }
    let near = null, bd = 7000; for (let i = this.lights.length - 1; i >= 0; i--) { const f = this.lights[i]; f.p.y = Math.max(110, f.p.y - 9 * dt); if ((f.t -= dt) <= 0) { this.lights.splice(i, 1); continue; } const d = f.p.distanceTo(P.pos); if (d < bd) { bd = d; near = f; } if ((f.k -= dt) > 0) continue; f.k = 0.07; const s = 11 + 3 * Math.random(); C._spawn?.('flare', f.p, 0, -8, 0, 0.16, s, s); if (Math.random() < 0.35) C._spawn?.('smoke', f.p, 2, 5, 1, 3, 3, 12); }
    const S = C.jet?.moment?.blasts?.[3]; if (S) { if (near) { S.seed = -7; S.born = C.now; S.k = 15 * Math.min(1, near.t / 2.5) * (0.94 + 0.06 * Math.random()); S.pos.copy(near.p); } else if (S.seed === -7) { S.seed = -1; S.born = -9; } }
  }
  // The sea burns behind him as well when he is low over it
  _stir() {
    const P = this.C.player, T = this.gleam, low = !P.dead && P.pos.y < 95 && this.land(P.pos.x, P.pos.z) <= 0.5; if (!low) { T.on = false; return; } const d = Math.hypot(P.pos.x - T.x, P.pos.z - T.z); if (T.on && d < 72) return; const o = T.head * 4; T.pts[o] = P.pos.x; T.pts[o + 1] = P.pos.z; T.pts[o + 2] = this.C.now; T.pts[o + 3] = T.on && d < 400 ? clamp((95 - P.pos.y) / 45, 0, 1) : 0; T.head = (T.head + 1) % T.n; T.x = P.pos.x; T.z = P.pos.z; T.on = true;
  }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player; this._lamps(dt); this._stir(); this.boats.update(dt, b => this._lost(b)); if (f.failed) return;
    for (const b of this.list ?? []) {
      if (b.dead || !b.e && !b.people) continue; const d = this.far(b.pos), seen = !P.dead && (d < this.near1 || this.lit(b.pos) || b.lampOn), kept = C.missiles.some(m => m.alive && m.mine && m.target === b.e); if (b.e) { if (seen) b.seenT = 2.4; else b.seenT = (b.seenT ?? 0) - dt; if (b.seenT > 0 || kept) this.boats.dark(b, false); else this.boats.dark(b, true); }
      if (!b.known && !P.dead && (d < 1900 || (d < 3300 && this.pt > 12)) && P.pos.y > 60) { b.known = true; if (!this.told) { this.told = true; if (!this.lights.length && this.phase < 2) this.once('a45Flare', 6, 1.5, 12); } } if (b.people) { b.wave = seen ? 1 : 0; if (b.e && !b.dark) { if (b.hpWas != null && b.e.hp < b.hpWas - 25) { this.holed++; this.tell.toast('You have hit the people', 'bad'); this.once('a45Hole', 8, 0.2, 6); } b.hpWas = b.e.hp; } }
    }
    if (n < 2) { f.total = this.want.length; f.done = this.want.filter(b => b.dead).length; f.complete = f.done >= f.total && this.pt > 1; if (n === 0 && this.pt > 30) this.once('h45Quiet', 5, 0, 9); return; }
    this._line(dt, f);
  }
  _lost(b) {
    this.sunk++; const C = this.C, p = b.pos, q = _v.copy(p); if (b.people) { this.facts.failed = 'people'; return; } if (b.kind !== 'barge') { if (b.kind === 'tug') for (const x of this.list) if (x.road && !x.dead && x.kind === 'barge') { x.speed = 1.2; } return; }
    C.groundBlast?.(q.setY(p.y + 4), 3.2, true); this.tell.boom?.(q, 1); const at = p.clone(); [0.3, 0.8, 1.5].forEach((t, i) => this.after3(t, () => { _w.set(at.x + Math.cos(i * 2) * 24, at.y + 8 + i * 6, at.z + Math.sin(i * 2) * 24); C.groundBlast?.(_w, 2.3 - i * 0.3, i < 1); C.explode?.(_w, 2); })); this.boats.blast(at, 105, 100); const d = this.far(at); if (d < 230 && !C.player.dead) C._hurt?.(Math.round(30 * (1 - d / 280)), 'blast'); if (this.sunk < 4) this.once('w45Boom', 5, 1, 12);
  }
  // ---- the line for Drover: fourteen places on the water, each bright while it still burns from his passing
  _line(dt, f) {
    const N = this.N, P = this.C.player, p = this.people, u = this.run1, L = N.long, c = this.cells; if (p.dead) { f.failed = 'people'; return; } this.here(this.sx, this.sz, 0, this.spot); const dx = P.pos.x - this.spot.x, dz = P.pos.z - this.spot.z, on = -(dx * u[0] + dz * u[1]) - 60, side = Math.abs(dx * -u[1] + dz * u[0]);
    if (!P.dead && P.pos.y < this.pick(N.high) && side < this.pick(N.wide) && on > -40 && on < L + 40) { const i = clamp(Math.floor(on / L * c.length), 0, c.length - 1); c[i] = 1; } let lit = 0; for (let i = 0; i < c.length; i++) { c[i] = Math.max(0, c[i] - dt / this.pick(N.fades)); if (c[i] > 0.12) lit++; } const part = lit / c.length; this.sure = part; this.good = true; const by = on > -40 && on < L + 40 && !P.dead; this.word = by && side < 260 && P.pos.y >= this.pick(N.high) ? 'Lower' : by && side < 260 && side >= this.pick(N.wide) ? 'Too far to the side' : part > 0.9 ? 'He can see it' : part > 0.35 ? 'The line' : 'No line yet';
    for (const h of this.gunners ?? []) if (!h.dead) { const d = Math.hypot(h.pos.x - p.pos.x, h.pos.z - p.pos.z); h.speed = d < 620 ? 0 : h.speed; if (d < 900) { this.beat = (this.beat ?? 0) + dt; if ((this.shootT = (this.shootT ?? 0) - dt) <= 0) { this.shootT = 0.22; this.shoot(_v.copy(h.pos).setY(h.y + 5), { pos: _w.copy(p.pos).setY(p.y + 2), vel: p.vel }, 0, 24); } if (this.beat > 9) this.once('v45Beat', 8, 0, 6); if (this.beat > this.pick({ easy: 95, normal: 70, hard: 45 })) { this.boats.sink(p, 1.2); f.failed = 'people'; return; } } }
    if (part >= 0.78 && !this.boat) { this.boat = new FlyingBoat(this.C, { spot: this.spot, run: u, load: 15, away: { x: -0.4, z: 1 }, armour: 900 }, w => this._drover(w)); this.boat.call(); if (this.boat.f) { this.boat.f.pos.x += u[0] * 1700; this.boat.f.pos.z += u[1] * 1700; } this.tell.toast('Drover sees the line: he comes in', 'good'); this.once('d45Pretty', 7, 0, 8); }
    const B = this.boat; if (!B?.f) { f.done = Math.round(part * 100); f.total = 0; f.complete = false; return; } if (!B.alive) { f.failed = 'people'; return; }
    if (B.stage === 'in' && B.s > -5200 && part < 0.55) this.once('d45Again', 7, 0, 8);
    if (B.stage === 'in' && B.s > -2500 && B.s < -1600 && part < 0.5 && !(this.rounds > 2)) { this.rounds = (this.rounds ?? 0) + 1; this.tell.toast('He has lost the line: he goes round', 'bad'); if (!this.once('d45Round', 7, 0, 7)) this.tell.say('d45Round', 6, 0, 6); const g = B.f; g.pos.set(this.spot.x - u[0] * 5600, 420, this.spot.z - u[1] * 5600); B.stage = 'in'; }
    f.left = B.stage === 'in' || B.stage === 'sat' ? Math.max(0, B.left() - 28) : 0; f.complete = this.aboard === true;
  }
  // Down once, he begins again low, out at sea, with the line before him
  again() { if (this.phase !== 2 || !this.spot) return false; const u = this.run1, L = this.N.long + 2600; this.tell.setOff(this.spot.x - u[0] * L, 140, this.spot.z - u[1] * L, u[0], u[1]); return true; }
  _drover(w) { if (w === 'down') { this.tell.toast('Drover is down on your line', 'good'); this.once('d45Down', 7, 0.5, 8); } if (w === 'half') this.once('v45Sing', 6, 0, 9); if (w === 'load') this.aboard = true; }
  points(put, n) {
    if (n < 0) { const p = this.here(...xz(9300, 18900)); put(p.x, 40, p.z, 'Somewhere here'); return; }
    if (n === 2 && this.spot) { const u = this.run1, a = this.spot, L = this.N.long, c = this.cells, first = c?.findLastIndex?.(x => x < 0.12) ?? 0; put(a.x - u[0] * (L + 60), 8, a.z - u[1] * (L + 60), 'Line: from here'); put(a.x - u[0] * 60, 8, a.z - u[1] * 60, 'Line: to here'); void first; return; }
    let some = false; for (const b of this.list ?? []) if (b.kind === 'barge' && !b.dead && b.known && (b.dark || !b.e)) { some = true; put(b.pos.x, 5, b.pos.z, b.people ? 'Thin wake' : 'Bright wake'); } if (!some && !(this.list ?? []).some(b => b.known && b.kind === 'barge')) { const b = this.want?.[0]; if (b && this.pt > 9) put(b.pos.x + 300, 40, b.pos.z + 200, 'Somewhere here'); }
  }
  has(f) { return this.boat?.f === f; } shot() {}
  rows() { return [['Boats sunk', String(this.sunk), this.sunk * 550], ['The people', this.aboard ? 'All forty aboard' : 'Still out there', this.aboard ? 2800 : 0], ...(this.holed ? [['Their barge hit', String(this.holed), -500 * this.holed]] : [])]; }
  keep() { return { ...super.keep(), sunk: this.sunk, holed: this.holed }; }
  tellTest() { return `${(this.list ?? []).map(b => `${b.kind[0]}${b.people ? 'P' : ''}${b.dead ? 'x' : b.dark ? '.' : '!'}${Math.round(this.far(b.pos) / 100)}`).join(' ')} lights ${this.lights.length} ${this.spot && this.phase === 2 ? `along ${Math.round(-((this.C.player.pos.x - this.spot.x) * this.run1[0] + (this.C.player.pos.z - this.spot.z) * this.run1[1]))} side ${Math.round((this.C.player.pos.x - this.spot.x) * -this.run1[1] + (this.C.player.pos.z - this.spot.z) * this.run1[0])} up ${Math.round(this.C.player.pos.y)}` : ''} ${this.cells ? 'line ' + Array.from(this.cells, x => (x > 0.12 ? '#' : '.')).join('') : ''} ${this.boat ? `drover ${this.boat.stage} ${Math.round(this.boat.s)}` : ''} hunters ${(this.gunners ?? []).map(h => (h.dead ? 'x' : Math.round(Math.hypot(h.pos.x - this.people.pos.x, h.pos.z - this.people.pos.z)))).join(' ')}`; }
  release() { super.release(); this.boats.release(); this.boat?.release(); this.lights.length = 0; const S = this.C.jet?.moment?.blasts?.[3]; if (S?.seed === -7) { S.seed = -1; S.born = -9; } }
}
