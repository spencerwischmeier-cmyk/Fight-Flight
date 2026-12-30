// "Founders' Night", the sixty-third: a warm night, a million people on the waterfront, eight barges of fireworks in the bay, and black drones in among the rockets. The radar sees nothing but sparks. There's a beat to the show, and on
// every beat a great one opens: for two seconds everybody who flies before it is a black shape, and can be locked. The drones want the barges dark. The crowd thinks he's part of it: a hit in the light of a burst counts double.
// Then the finale, the best the city ever had, and there's a bomber in it.      `Founders` runs it; the shells are src/fireworks.js (game.scenery.fireworks). It runs in Node.
import * as THREE from 'three';
import { Halcyon, at, p2, me, foe, clamp, rnd } from './mission-halcyon.js';
import { Fireworks, BARGES, RED, GOLD, GREEN, BLUE, VIOLET, WHITE, ROSE, AMBER, CYAN } from './fireworks.js';

const B = at('Halcyon Bay');
export const FOUNDERS = {
  id: 'founders-night', name: 'Founders\' Night', place: 'Halcyon Bay', sky: 'festival', hour: 'A warm night', kind: 'defence', act: 7, area: 'city',
  blurb: 'A million people, eight barges of fireworks, and something black in between.',
  medal: { name: 'Founders\' Night', text: 'Keep the show going till the last rocket.' },
  checkpoints: true,
  brief: ['a73Brief1', 'v73Brief2', 't73Brief3'],
  expect: 'Radar can\'t see them. Wait for the big bursts: for two seconds they\'re black shapes, and you can lock.',
  suits: { by: 'turn', text: 'A quick one. You get two seconds a burst.' },
  lives: 4, par: 260, ranks: { S: 14600, A: 12800, B: 10000, easy: { S: 12200, A: 10900, B: 8600 }, hard: { S: 16900, A: 14600, B: 11400 } },
  hints: { down: 'Stay out over the bay and keep turning. Two of them are pilots, not drones.', job: 'Whoever dives for a barge can be seen all the way down. Go for him first.' },
  whys: { show: 'Too many barges went dark', dark: 'The waterfront went dark' },
  words: { Barge: 'SAVE IT' },
  goal: { island: 'Halcyon Bay', reach: 9000 },
  start: { at: { ...B(-1500, 7600), y: 760, toward: B(-600, 1500) } },
  show: { every: { easy: 4.6, normal: 5.2, hard: 5.8 }, hold: { easy: 3.4, normal: 2.7, hard: 2.2 }, dives: { easy: 15, normal: 11, hard: 8.5 }, loses: { easy: 6, normal: 5, hard: 4 }, near: { easy: 1000, normal: 800, hard: 650 }, bomber: { easy: 400, normal: 540, hard: 760 }, speed: { easy: 78, normal: 84, hard: 94 } },
  calls: { win: 'a73Win' },
  phases: [
    {
      goal: 'Spot the drones', plan: 'Wait for a big one, and shoot what\'s black before it', mood: 'low',
      objective: { type: 'job' }, start: { toast: 'Radar\'s useless. Use your eyes', say: 'a73Go' },
      done: { toast: 'That\'s three. The crowd loves it' }, rest: 3,
    },
    {
      goal: 'Keep the barges lit', plan: 'They\'re after the barges. Whoever dives, stop him', mood: 'city',
      objective: { type: 'job' }, at: { ...B(-2600, 4200), y: 700, toward: B(-600, 1500) },
      start: { toast: 'They want the barges dark', say: 'b73Hello' },
      done: { toast: 'Sky\'s clear. You think' }, rest: 4,
    },
    {
      goal: 'The bomber in the finale', plan: 'And in the finale there\'s a bomber', mood: 'boss',
      objective: { type: 'job' }, at: { ...B(1500, 2900), y: 480, toward: B(-3600, 2000) },
      start: { toast: 'Here comes the finale', say: 't73Finale' },
    },
  ],
  plan: () => ({ centre: p2(B(-600, 2300)), span: 11500, aims: ['0.0', '1.0', '2.0'], lines: [
    [{ t: 0.05, side: 'goal', ring: { at: p2(B(-500, 1900)), r: 3300, name: 'Eight barges' }, look: { at: p2(B(-500, 1900)), d: 1.2, yaw: -24, pitch: 28 } }],
    [{ t: 0.05, ...foe('drone', 6, 'Black drones', p2(B(3200, 4600)), p2(B(400, 1900)), 420), look: { at: p2(B(600, 2300)), d: 0.95, yaw: 20, pitch: 22 } }],
    [{ t: 0.05, ...me([p2(B(-1500, 7000)), p2(B(-1400, 3400)), p2(B(-300, 1500))], 700), look: { at: p2(B(-600, 2600)), d: 1.1, yaw: 40, pitch: 26 } }],
  ] }),
};
// the bomber's way (metres from the country's middle): in from the west, along all eight barges behind the rockets, and round to the power lines at the river's mouth
const WAY = [[-7000, 3500], [-3600, 2150], [900, 2050], [1250, -700]];
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), COAT = [0.10, 0.10, 0.115];
const PAIRS = [[RED, GOLD], [BLUE, WHITE], [GREEN, GOLD], [VIOLET, ROSE], [CYAN, WHITE], [ROSE, GOLD], [AMBER, RED], [GOLD, WHITE], [BLUE, ROSE], [GREEN, VIOLET]], SMALL = ['peony', 'ring', 'crackle', 'palm', 'chrys', 'strobe', 'peony', 'mine'], one = L => L[Math.floor(Math.random() * L.length)];
export class Founders extends Halcyon {
  constructor(...a) {
    super(...a); const w = this.was; this.K = this.m.show; this.F = this.thing('fireworks') ?? new Fireworks(); this.mineF = !this.thing('fireworks'); this.F.clear(); this.hush.off = true; this.men = []; this.litHits = w?.litHits ?? 0; this.hits = w?.hits ?? 0; this.flashT = -99; this.beat = 5; this.smallT = 1; this.count = 0; this.dive1 = 14;
    this.barges = BARGES.map(([x, z], i) => ({ i, x, z, lit: !(w?.out ?? []).includes(i) })); this.fly = (C, e, dt) => this._drone(e, dt); this.owl = (C, e, dt) => this._bomber(e, dt); this.off1 = this.F.on((what, s) => { if (what === 'burst' && s.tag === 'beat') this._opens(s); }); this._lamps();
    { const S = this.thing('boats'); if (S?.put) this.hulls = this.barges.map(b => S.put('barge', { x: b.x, z: b.z, h: Math.PI / 2, v: 0 })); }
  }
  _lamps() { this.barges.forEach((b, i) => { const h = this.hulls?.[i]; if (h) h.dark = !b.lit; }); }
  begin(n) {
    for (const r of this.men) if (r.e.alive && !r.dead) this.C.remove?.(r.e); this.men.length = 0; this.over = 0; this.idle = 0; this.beat = n === 2 ? 3 : 4; this.sent = 0; this.wave = 0; this.waveT = n === 1 ? 1 : 0; this.dive1 = n === 0 ? 26 : 19;
    if (n === 0) { this.after3(2.5, () => { for (let i = 0; i < 3; i++) this._send(i); }); this.after3(5.2, () => this.once('t73Hello', 7, 0, 6)); this.after3(10.5, () => { this.once('a73Big', 7, 0, 6); this.tell.toast('The big ones show you everybody', 'info'); }); this.after3(24, () => this.once('t73Beat', 6, 0, 7)); }
    if (n === 1) { this.after3(9.5, () => this.once('t73Him', 7, 0, 7)); this.after3(47, () => this.once('w73Hotdog', 5, 0, 5)); }
    if (n === 2) { this._finale(); this.after3(8, () => this.once('v73Bomber', 8, 0, 8)); this.after3(15.5, () => this.once('a73Foil', 8, 0, 8)); this.after3(5, () => this._owl()); this.after3(23, () => { const b = this.big; if (b && !b.dead && b.e.alive && b.e.hp > b.e.maxHp * 0.6) this.once('b73Offer', 6, 0, 4); }); this.after3(9, () => { this._send(6, true); this._send(7, true); }); }
  }
  // one more of them, out of the dark over the water: a drone, or (`flown`) a jet as black as they are
  _send(i, flown = false) {
    const a = (i * 2.4 + Math.random() * 0.8) % 3.4 - 0.2, x = -500 + Math.cos(a) * 4300, z = 1900 + Math.sin(a) * 2900, g = this.mid, e = this.come(1, flown ? 'fighter' : 'drone', x - g[0], z - g[1], 190 + 40 * (i % 4), { x: -400 - g[0], z: 1900 - g[1] }, { hold: flown ? 9 : 99 })[0]; if (!e) return null;
    e.tint = COAT; const r = { e, i, flown, dead: false, state: 'roam', t: 0, a: Math.random() * 6.28, turn: Math.random() < 0.5 ? -1 : 1, up: 130 + 150 * Math.random(), lit: 0, hp: e.hp }; if (!flown) { e.k = { ...e.k, own: this.fly, name: 'Black drone', tag: 'DRONE' }; e.size = 0.9; e.hp = e.maxHp = Math.round(e.maxHp * 1.5); } else e.k = { ...e.k, name: 'Black jet' };
    this.men.push(r); return r;
  }
  _drone(e, dt) {
    const r = this.men.find(x => x.e === e && !x.dead), C = this.C; if (!r) return; e.dist = e.pos.distanceTo(C.player.pos); r.t += dt;
    if (r.state === 'dive') { const b = r.barge, q = this.world(b.x, b.z, 8, _w), d = q.distanceTo(e.pos); e.low = 6; if (!b.lit) { r.state = 'roam'; r.barge = null; return; } const u = clamp(d / 900, 0, 1); q.y = 6 + 300 * u * u; C._fly(e, q, e.turn * 1.5, 150, dt); C._wear(e); if (d < 95 || (d < 260 && e.pos.y < 40)) this._douse(b, r); return; }
    // (in and out among the shells, round a middle that wanders from barge to barge)
    r.a += r.turn * dt * 0.16; const c = this.barges[(r.i * 3 + Math.floor(r.t / 9)) % 8], R = 700 + 350 * Math.sin(r.t * 0.23 + r.i), q = this.world(c.x * 0.8 + Math.cos(r.a) * R, c.z - 450 + Math.sin(r.a) * R * 0.8, r.up + 50 * Math.sin(r.t * 0.7 + r.i * 2), _w); e.low = 70; C._fly(e, q, e.turn, this.pick({ easy: 150, normal: 172, hard: 190 }), dt); C._wear(e);
  }
  // a barge goes dark: a flash, a splash, and eight people in the water who are mostly angry
  _douse(b, r) {
    b.lit = false; this._lamps(); r.dead = true; r.crashed = true; const C = this.C, p = this.world(b.x, b.z, 10, _v).clone(); C.explode?.(p, 1.6); C.remove?.(r.e); this.tell.boom?.(p, 0.8, 'lightsOut'); const left = this.barges.filter(q => q.lit).length; this.tell.toast(`A barge is out. ${left} left`, 'bad'); if (left === 4) this.once('t73Half', 8, 0.8, 8); else { this.once('t73Barge', 8, 0.8, 8); }
  }
  // ---- the show
  // where the next great one goes: behind whoever he looks at, as he'll see him when it opens
  _great() {
    const F = this.F, P = this.C.player, climb = 1.9, L = this.men.filter(r => !r.dead && r.e.alive && r.state !== 'dive').map(r => { const v = _u.subVectors(r.e.pos, P.pos), l = v.length() || 1; return [v.dot(P.fwd) / l - l / 7000 + (r.big ? 1 : 0), r]; }).sort((a, b) => b[0] - a[0])[0]?.[1], q = _v;
    if (L) { q.copy(L.e.pos).addScaledVector(L.e.vel, climb + 0.4); _u.set(q.x - P.pos.x - P.vel.x * climb, 0, q.z - P.pos.z - P.vel.z * climb).normalize(); q.addScaledVector(_u, 380); q.y += 30; } else { const c = one(this.barges); this.world(c.x, c.z, 430, q); }
    const m = this.map(q), from = this.barges.filter(b => b.lit).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]; if (!from) return; const [c1, c2] = PAIRS[this.count++ % PAIRS.length], w = this.world(from.x, from.z, 0, _w);
    F.shell({ x: w.x, z: w.z, y: 5, dx: clamp(q.x - w.x, -1500, 1500), dz: clamp(q.z - w.z, -1500, 1500), high: clamp(q.y, 260, 900), climb, kind: this.phase === 2 && this.count % 3 === 0 ? 'willow' : this.count % 4 === 3 ? 'peony' : 'chrys', c1, c2, r: 470, great: true, tag: 'beat' });
  }
  _opens(s) { this.flashT = this.t; this.lastAt = s; if (this.phase === 0 && this.men.length && this.pt > 16) this.once('w73There', 7, 0.5, 4); }
  // one that opens round him: ahead, a little to one side, out of the nearest barge
  _round() { const P = this.C.player, L = this.barges.filter(b => b.lit); if (!L.length || P.dead) return; const s = Math.random() < 0.5 ? -1 : 1, climb = 1.5, q = _v.copy(P.pos).addScaledVector(P.vel, climb + 0.2).addScaledVector(P.fwd, 420); q.x += -P.fwd.z * s * (130 + 160 * Math.random()); q.z += P.fwd.x * s * (130 + 160 * Math.random()); const m = this.map(q); if (m.z < -250 || m.z > 3300) return; const b = L.sort((a, c) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(c.x - m.x, c.z - m.z))[0], w = this.world(b.x, b.z, 0, _w), [c1, c2] = one(PAIRS); this.F.shell({ x: w.x, z: w.z, y: 5, dx: clamp(q.x - w.x, -900, 900), dz: clamp(q.z - w.z, -900, 900), high: clamp(q.y + rnd(60), 170, 640), climb, kind: one(['chrys', 'willow', 'crackle', 'peony']), c1, c2, r: 230 }); }
  _small(climb = 1.7) { const L = this.barges.filter(b => b.lit); if (!L.length) return; const b = one(L), w = this.world(b.x, b.z, 0, _w), [c1, c2] = one(PAIRS), kind = one(SMALL); this.F.shell({ x: w.x, z: w.z, y: 5, dx: rnd(160), dz: rnd(120), high: 260 + 330 * Math.random(), climb, kind, c1, c2, r: kind === 'palm' ? 340 : 240 + 110 * Math.random() }); }
  _finale() { this.F.clear(); this.beat = 2.6; }
  // the bomber: black, enormous, and in no hurry; from the west past the barges to the power lines on the waterfront
  _owl() {
    const g = this.mid, e = this.come(1, 'heavy', WAY[0][0] - g[0], WAY[0][1] - g[1], 430, { x: WAY[1][0] - g[0], z: WAY[1][1] - g[1] }, { hold: 99 })[0]; if (!e) return; e.tint = COAT; e.hp = e.maxHp = this.pick(this.K.bomber); e.size = 3.0; e.k = { ...e.k, own: this.owl, name: 'The bomber', tag: 'BOMBER', evade: false }; this.men.push(this.big = { e, big: true, dead: false, state: 'in', t: 0, lit: 0, hp: e.hp, leg: 1 });
  }
  _bomber(e, dt) { const C = this.C, r = this.big, w = WAY[r.leg], q = this.world(w[0], w[1], 430, _w), d = Math.hypot(q.x - e.pos.x, q.z - e.pos.z); if (d < 520 && r.leg < WAY.length - 1) r.leg++; e.dist = e.pos.distanceTo(C.player.pos); e.low = 200; r.t += dt; C._fly(e, q, 0.2, this.pick(this.K.speed), dt); C._wear(e); }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, F = this.F, K = this.K, hold = this.pick(K.hold), since = this.t - this.flashT, all = n === 0 ? 3 : 11; if (this.mineF) F.update(dt); this.idle += dt;
    // the beat, and what plays between two beats
    if ((this.beat -= dt) <= 0 && !this.won) { this.beat = this.pick(K.every) * (n === 2 ? 0.55 : 1) * (this.idle > 45 ? 0.8 : 1); this._great(); } if ((this.smallT -= dt) <= 0) { this.smallT = n === 2 ? 0.42 + 0.25 * Math.random() : 0.7 + 0.5 * Math.random(); this._small(); } if (F.open < 3 && (this.thinT = (this.thinT ?? 0) - dt) <= 0) { this.thinT = 0.5; this._small(1.1); } if ((this.roundT = (this.roundT ?? 5) - dt) <= 0) { this.roundT = 3.2 + 3 * Math.random(); this._round(); }
    F.crowd = 1; F.cheer = Math.max(0, (F.cheer ?? 0) - dt / 6);
    { const H = this.thing('heard'); if (H) H.hold = { crowd: clamp(1.2 - Math.max(0, this.map(P.pos, this._q9 ??= {}).z + 200) / 4200, 0.15, 0.9) }; }
    let left = 0; const near = this.pick(K.near) * (this.idle > 45 ? 1.6 : 1);
    for (const r of this.men) {
      if (r.dead) continue; const e = r.e; if (!e.alive) { r.dead = true; e.unseen = false; this._got(r, since < hold + 0.4); continue; } left++; if (e.hp < r.hp - 1) { r.hp = e.hp; r.lit = 2.5; this.idle = Math.min(this.idle, 10); } r.lit -= dt; const d = e.pos.distanceTo(P.pos);
      e.unseen = !(since < hold && d < 6500 || r.lit > 0 || d < (r.big ? Math.max(near, 1900) : near) || r.state === 'dive'); if (r.lit > 0 && r.big && (r.puff = (r.puff ?? 0) - dt) <= 0) { r.puff = 0.08; this.smoke(e.pos, 1.4); }
    }
    // from time to time one of them has had enough of flying about, and goes for a barge
    if (n < 2 && (this.dive1 -= dt) <= 0 && !this.men.some(r => !r.dead && r.state === 'dive')) { const r = this.men.filter(q => !q.dead && !q.flown && q.t > 8).sort((a, b) => b.t - a.t)[0], b = r && this.barges.filter(q => q.lit).sort((a, c) => this._to(a, r) - this._to(c, r))[1]; if (r && b) { r.state = 'dive'; r.barge = b; this.dive1 = this.pick(K.dives); this.tell.toast('He\'s going for a barge. Stop him', 'bad'); this.heard.delete('a73Dive'); if ((this.dived = (this.dived ?? 0) + 1) <= 2) this.once('a73Dive', 9, 0, 3); } else this.dive1 = 2; }
    if (n === 1) { const up = left; if (this.sent < all && (this.waveT -= dt) <= 0 && up < this.pick({ easy: 3, normal: 4, hard: 5 })) { this.sent++; const flown = this.sent === 6 || this.sent === 7; this._send(this.sent, flown); if (this.sent === 7) this.once('x73Flown', 9, 0.5, 9); this.waveT = this.sent % 3 ? 1.5 : 6; } left += all - this.sent; }
    const lit = this.barges.filter(b => b.lit).length; if (n < 2) { f.total = all; f.done = n === 0 ? Math.min(3, this.men.filter(r => r.dead).length) : all - left; if (n === 0 && this.men.length && this.men.every(r => r.crashed)) this._send(this.men.length); f.complete = this.pt > 4 && left === 0 && (n === 0 ? this.men.length > 2 : this.sent >= all); }
    if (8 - lit >= this.pick(K.loses)) f.failed = 'show';
    if (n === 2) {
      const r = this.big; f.total = 0; if (r && !r.dead) { const m = this.map(r.e.pos); let way = m.z + 400; if (r.leg < WAY.length - 1) { way = Math.hypot(WAY[r.leg][0] - m.x, WAY[r.leg][1] - m.z); for (let i = r.leg + 1; i < WAY.length; i++) way += Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]); way -= 300; } f.far = Math.max(0, way); if (this.pt > 12 && !r.e.unseen) this.once('w73Wing', 8, 0, 6); if (r.e.hp < r.e.maxHp * 0.5) this.once('a73Half', 9, 0, 4); if (way < 2400) this.once('a73Close', 9, 0, 5); if (way < 0) { this.lights.set('stacks', 0, 7, [m.x, -300]); this.lights.set('oldwater', 0, 9, [m.x, -300]); this.tell.boom?.(r.e.pos, 1, 'lightsOut'); f.failed = 'dark'; } }
      if (this.won) { this.won += dt; if ((this.lastT -= dt) <= 0 && this.won < 7.5) { this.lastT = 0.2; this._last(); } f.complete = this.won > 9.5; }
    }
  }
  _to(b, r) { const q = this.world(b.x, b.z, 0, _u); return this.far(q, r.e.pos); }
  _got(r, light) {
    if (r.crashed) return; this.hits++; this.idle = 0; if (light) this.litHits++; this.F.cheer = light ? 1 : 0.6; const P = this.C.player.pos; this.tell.boom?.(P, light ? 0.9 : 0.45, light ? 'cityCheers' : 'crowdCheer'); if (r.state === 'dive') { this.saves = (this.saves ?? 0) + 1; this.once('t73Save', 7, 0.8, 7); } if (light && this.litHits <= 2) this.tell.toast('In the light: that counts double', 'good');
    if (this.hits === 1) this.once('t73Cheer', 7, 1.2, 8); else if (this.hits === 3) this.once('w73Clap', 5, 1.0, 3);
    if (r.big) { this.won = 0.01; this.lastT = 0.4; this.lightBomber = light; for (const q of this.men) if (!q.dead && q !== r) { q.dead = true; if (q.e.alive) this.home(q.e, 9000, 9000); } this.tell.boom?.(P, 1, 'finale'); this.after3(1.0, () => this._watch()); this.once('t73Down', 9, 3.4, 9); }
  }
  // the end of it, as the people on the waterfront see it
  _last() { const L = this.barges.filter(b => b.lit && Math.abs(b.x + 900) < 2100), b = one(L.length ? L : this.barges); const w = this.world(b.x, b.z, 0, _w), [c1, c2] = one(PAIRS), big = Math.random() < 0.5; this.F.shell({ x: w.x, z: w.z, y: 5, dx: rnd(260), dz: rnd(160), high: 470 + 560 * Math.random(), climb: 1.35, kind: big ? one(['willow', 'chrys', 'palm']) : one(['mine', 'crackle', 'peony', 'strobe']), c1: big && Math.random() < 0.4 ? GOLD : c1, c2, r: big ? 480 : 300, great: big }); }
  _watch() { const g = this.tell.boss?.(); if (!g?.glimpse || this.C.player.dead) return; const eye = this.world(-1150, -330, 46).clone(), to = this.world(-850, 2000, 600).clone(); g.glimpse({ s: 6.2, eye, at: to, fov: 58 }); }
  points(put, n) {
    for (const r of this.men) if (!r.dead && r.state === 'dive' && r.barge) { const q = this.world(r.barge.x, r.barge.z, 40, _v); put(q.x, q.y, q.z, 'Barge'); }
    if (n === 0 && this.pt < 14) { const q = this.world(-500, 1900, 300, _v); put(q.x, q.y, q.z, 'The show'); }
    if (n === 2 && this.big && !this.big.dead && this.t - this.flashT < 4) { const p = this.big.e.pos; put(p.x, p.y + 60, p.z, 'Bomber'); }
  }
  // the lamps of the barges that are still lit; and the little lights on a drone that dives
  glow(S, cam) {
    for (const b of this.barges) { if (!b.lit) continue; const q = this.world(b.x, b.z, 9, _v), d = q.distanceTo(cam); if (d > 9000) continue; for (const o of [-16, 0, 16]) { _w.set(q.x + o, 8, q.z); S.add(_w, Math.max(1.3, d * 0.0016), 5, 3.2, 1.6); } }
    for (const r of this.men) if (!r.dead && r.state === 'dive') { _v.copy(r.e.pos).addScaledVector(r.e.fwd, -4); S.add(_v, Math.max(1.6, r.e.pos.distanceTo(cam) * 0.003), 14, 2.0, 0.8); }
  }
  rows() { const lit = this.barges.filter(b => b.lit).length; return [...(this.litHits ? [['Hits in the light', String(this.litHits), this.litHits * 300]] : []), ['Barges still lit', `${lit} of 8`, lit * 250], ...(this.lightBomber ? [['The bomber, in the light', 'Yes', 800]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), litHits: this.litHits, hits: this.hits, out: this.barges.filter(b => !b.lit).map(b => b.i) }; }
  tellTest() { return `beat ${this.beat.toFixed(1)} lit ${this.barges.filter(b => b.lit).length} sent ${this.sent} ${this.men.filter(r => !r.dead).map(r => `${r.big ? 'BIG' : r.flown ? 'jet' : 'dr'}${r.e.unseen ? '-' : '+'}${r.state[0]} ${Math.round(r.e.pos.y)}m ${Math.round(r.e.hp)}hp ${Math.round(r.e.dist)}`).join(', ')} light ${this.litHits}/${this.hits}`; }
  release() { this.off1?.(); for (const r of this.men) { r.e.unseen = false; if (!r.dead && r.e.alive) this.C.remove?.(r.e); } { const S = this.thing('boats'); for (const h of this.hulls ?? []) { h.show = false; S?.drop?.(h); } const H = this.thing('heard'); if (H) H.hold = null; } this.F.crowd = this.F.cheer = 0; if (this.mineF) this.F.clear(); super.release(); this.men.length = 0; }
}

