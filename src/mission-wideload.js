// "Wide Load", the sixty-ninth: a white-gold morning, fog seventy meters deep on the water, and out of it stand towers, masts and bridges. The whole city's dark, and the Morrow has a power plant in her: so she goes up the river, three hundred meters of ship in four
// hundred and sixty of water. He flies ahead of her. What's in the fog he only sees by what burns, by red lamps, by the smoke that stands over it, and by the mark: it says how many seconds are left until it gets to her. Fire barges, mines, fast boats; the First Bridge
// won't open till he shoots two pins out of it; the Second has two meters less air than she's tall, and there goes the mast; then three barges on a chain. She ties up at Founders' Landing, the big cable goes in the big hole, and the Stacks light up.
// `WideLoad` runs it. She is the game's own ship (src/carrier.js, alone, without her escorts). No page in it: it runs in Node.
import * as THREE from 'three';
import { Halcyon, at, p2, me, pal, foe, clamp, rnd, smooth } from './mission-halcyon.js';
import { riverX, shore } from './areas/city-plan.js';
import { PINS } from './areas/city-works-plan.js';
import { setLeaves } from './areas/city-works-solid.js';
import { moorings } from './mooring-show.js';
import { MAST_DOWN } from './carrier-shape.js';

const G = at('Founders\' Landing'), FROM = 1950, STOP = -840, OUT = 480, END = -3000, BOW = 150;
const QUAY = (() => { let x = riverX(END); while (shore(x, END) > 0 && x > 400) x -= 1; return x; })(), BERTH = QUAY + 52;          // (the western quay's edge there; where her middle lies when she's tied up)
const way = z => (z > -400 ? 1000 : riverX(z) + (BERTH - riverX(END)) * smooth(-2300, -2880, z)), g3 = (x, z, y) => G(x, z, y);
export const ROAD = way;

export const WIDELOAD = {
  id: 'wide-load', name: 'Wide Load', place: 'The Lull', sky: 'seafog', hour: 'Morning fog', kind: 'escort', act: 7, area: 'city',
  blurb: 'A carrier, a river, and six bridges that weren\'t built for it.',
  medal: { name: 'Wide Load', text: 'Get the Morrow up the river and plug in the city.' },
  checkpoints: true, bar: 'The Morrow', barOnly: true,
  brief: ['a79Brief1', 'a79Brief2', 't79Brief3'],
  expect: 'Fly ahead of the Morrow. You can\'t see into the fog, but the marks can: each one says how many seconds until it gets to her. Shortest first, and sink it while it\'s still far out.',
  suits: { by: 'strike', text: 'One with plenty of missiles. It\'s a busy river.' },
  lives: 4, par: 330, ranks: { S: 12600, A: 10400, B: 7400, easy: { S: 9500, A: 8500, B: 6000 }, hard: { S: 13400, A: 10200, B: 6400 } },
  hints: { down: 'Stay above the fog between shots. There are bridges in it.' }, whys: {},
  goal: { island: 'Founders\' Landing', reach: 9000 },
  start: { at: { ...G(1000, 3000), y: 260, toward: G(1000, -500) } },
  ship: { ...G(1000, FROM), toward: G(1000, -500), speed: 20 },
  calls: { win: 'a79Win' },
  phases: [
    { goal: 'Clear the bay for her', plan: 'Clear the way for the Morrow', mood: 'city', objective: { type: 'job' }, start: { toast: 'Shortest time first' }, done: { toast: 'The bay\'s clear' }, rest: 0 },
    { goal: 'Shoot out the two pins', plan: 'Shoot the pins out of the First Bridge', mood: 'city', objective: { type: 'job' }, at: { ...G(1000, 1500), y: 260, toward: G(1000, -1100) }, start: { toast: 'The First Bridge is jammed' }, done: { toast: 'It\'s opening!' }, rest: 0 },
    { goal: 'Get her under the Second', plan: false, mood: 'boss', objective: { type: 'job' }, at: { ...G(1000, 300), y: 300, toward: G(960, -2200) }, rest: 0 },
    { goal: 'Break up the chain', plan: 'Three barges on a chain', mood: 'boss', objective: { type: 'job' }, at: { ...G(960, -1300), y: 300, toward: G(1100, -3500) }, start: { toast: 'Three barges, coming down on her' }, done: { toast: 'That\'s the last of them' }, rest: 0 },
    { goal: 'Bring her in', plan: false, mood: 'home', objective: { type: 'job' }, at: { ...G(1100, -1900), y: 320, toward: G(700, -3000) }, rest: 1 },
  ],
  plan: () => { const w = z => p2(G(way(z), z)); return { centre: p2(G(900, -600)), span: 8600, aims: ['0.1', '1.0', '2.0'], lines: [
    [{ t: 0, ...pal('cargo', 1, 'Morrow', w(FROM), w(300), 0), path: [w(FROM), w(300), w(-1100), w(-2200), w(END)], look: { at: p2(G(900, 300)), d: 1.2, yaw: -18, pitch: 34 } }, { t: 0.35, ...foe('cargo', 3, 'Fire barges', p2(G(1100, -300)), p2(G(1000, 900)), 0) }, { t: 0.6, ...me([p2(G(1000, 3000)), p2(G(1000, 600)), p2(G(1000, -900))], 420) }],
    [{ t: 0.05, side: 'goal', ring: { at: p2(G(1000, -1100)), r: 260, name: 'First Bridge' }, look: { at: p2(G(1000, -1100)), d: 0.6, yaw: 24, pitch: 26 } }, { t: 0.5, side: 'goal', ring: { at: p2(G(956, -2200)), r: 260, name: 'Second Bridge' } }],
    [{ t: 0.05, ...foe('cargo', 3, 'On a chain', p2(G(1103, -3500)), p2(G(930, -2700)), 0), look: { at: p2(G(800, -3000)), d: 0.7, yaw: -10, pitch: 32 } }, { t: 0.5, side: 'goal', ring: { at: p2(G(700, -3000)), r: 260, name: 'Founders\' Landing' } }],
  ] }; },
};

// what comes at her: how much of her it costs, how much it takes, how far off it can be hit, its picture, its word
const KIND = {
  barge: { cost: 24, hp: 120, boat: 'firebarge', word: 'Barge', score: 350, size: 34 }, chain: { cost: 26, hp: 170, boat: 'firebarge', word: 'Chain', score: 450, size: 34 }, mine: { cost: 13, hp: 26, boat: null, word: 'Mine', score: 200, size: 22 },
  raider: { cost: 14, hp: 70, boat: 'raider', word: 'Boat', score: 300, size: 24, gun: { gunRange: 1300, gunHit: 2, gunSpread: 0.045, flakRange: 0 } },
};
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), Q = {}, SIL = { gunRange: 0, flakRange: 0, mslRange: 0 };
export class WideLoad extends Halcyon {
  constructor(...a) {
    super(...a); this.hush.off = true; this.good = true; const w = this.was ?? {}; this.hull = w.hull ?? 100; this.sz = w.sz ?? FROM; this.sv = 20; this.leaf = w.leaf ?? 0; this.mast = w.mast ?? 0; this.things = []; this.sunk = w.sunk ?? 0; this.early = w.early ?? 0; this.hits = w.hits ?? 0; this.pins = []; this.film = 0; this.wait = 0; this.k = this.pick({ easy: 0.7, normal: 0.95, hard: 0.92 }); this.slow = this.pick({ easy: 1.35, normal: 1.12, hard: 1.15 }); this.luck = this.pick({ easy: 0.6, normal: 0.4, hard: 0.34 });
  }
  get S() { return this.tell.scenery?.() ?? {}; }

  // ---- the ship: up the middle of the river, as fast as she may
  _sail(dt) {
    const s = this.tell.ship?.(), n = this.phase; let want = n <= 0 ? (this.sz > OUT + 100 ? 20 : this._left() ? 5 : 22) : n === 1 ? 19 : n === 2 ? 21 : 15; const stop = n <= 1 && this.leaf < 0.9 ? STOP : END, left = this.sz - stop; want = Math.min(want, Math.sqrt(Math.max(0, left) * 0.9)); if (this._left() && n === 3) want = Math.min(want, Math.max(4, (this.sz + 2760) * 0.10));
    this.sv += clamp(want - this.sv, -1.6 * dt, 1.4 * dt); if (this.sv < 0.05 && left < 3) this.sv = 0; this.sz -= this.sv * dt; const x = way(this.sz), x1 = way(this.sz - 60), h = Math.atan2(-(x1 - x), 60); this.sx = x; this.sh = h;
    if (!s) return; s.alone = true; const p = this.world(x, this.sz, 0, _v); s.pos.set(p.x, 0, p.z); s.heading = this.sh; s.speed = this.sv; s._place?.(); MAST_DOWN.value = this.mast;
  }
  _ship(out, along = 0, side = 0, y = 0) { const s = Math.sin(this.sh ?? 0), c = Math.cos(this.sh ?? 0); return this.world((this.sx ?? 1000) - s * along + c * side, this.sz - c * along - s * side, y, out); }

  // ---- what comes at her. secs: until it gets to her
  _send(kind, x, z, secs) {
    const K = KIND[kind], q = this.stand([{ kind: K.gun ? 'gun' : 'fuel', as: 'afloat', ...G(x, z), y: 1, k: { name: K.word, tag: K.word.toUpperCase(), armour: Math.round(K.hp), score: 0, size: 1, radius: K.size, aim: 4, burn: 2, ...(K.gun ?? SIL) }, calm: true }])[0]; if (!q) return null;
    const T = { kind, K, r: q, x, z, x0: x, z0: z, secs: secs * (kind === 'mine' ? 1 : this.slow), t: 0, dead: false }; q.e.known = true; if (K.boat) T.b = this.S.boats?.put?.(K.boat, { x, z, h: 0, v: 6, burn: kind === 'raider' ? 0 : 1, dark: true }) ?? null; this.things.push(T); return T;
  }
  _left() { let n = 0; for (const T of this.things) if (!T.dead) n++; return n; }
  _drift(dt) {
    for (const T of this.things) {
      if (T.dead) { if (T.b) { T.b.down = Math.min(1, T.b.down + dt * 0.16); if (T.b.down >= 1) { this.S.boats?.drop?.(T.b); T.b = null; } } continue; }
      T.t += dt; const e = T.r.e, near = this.sz - BOW; if (T.kind === 'mine') T.secs = this.sv > 1 ? (near - T.z) / this.sv + T.t : T.t + 99; const left = T.left = Math.max(0, T.secs - T.t);
      if (!e.alive) { this._sinks(T); continue; }
      if (T.kind !== 'mine') { const tz = this.sz - BOW * 0.7 - this.sv * left, tx = way(tz) + (T.side ?? 0), u = Math.min(1, dt / Math.max(0.2, left)), ox = T.x, oz = T.z; T.x += (tx - T.x) * u; T.z += (tz - T.z) * u; if (T.b) { T.b.x = T.x; T.b.z = T.z; T.b.h = T.kind === 'raider' ? Math.atan2(-(T.x - ox), -(T.z - oz)) : 1.1 + 0.12 * Math.sin(this.t * 0.2 + T.x0); T.b.v = Math.hypot(T.x - ox, T.z - oz) / Math.max(dt, 1e-3); } }
      const p = this.world(T.x, T.z, 1, _v); e.base = 1; e.pos.set(p.x, 1 + (e.k.aim ?? 4), p.z); e.vel?.set?.(0, 0, 0); if (T.kind !== 'raider' && T.kind !== 'mine' && (T.sm = (T.sm ?? 0) - dt) <= 0) { T.sm = 0.35; this.smoke(_w.copy(p).setY(8), 1.1, 16); }
      // (her own guns, on what is close: now and then they get it, and he hears of it)
      if (left < 8 && T.kind !== 'mine') { const s = this._ship(_v, 60, 0, 22); if (this.t > (T.gunT ?? 0)) { T.gunT = this.t + 0.14; this.shoot(_w.copy(s), { pos: e.pos, vel: e.vel }, 0, 18); } if (left < 3.5 && !T.asked) { T.asked = true; if (Math.random() < this.luck) { this.tell.toast('The Morrow got that one', 'good'); T.dead = true; this.hide(T.r); this.C.explode?.(e.pos, 3); if (T.b) T.b.down = 0.05; continue; } } }
      if (left <= 0.05) this._strikes(T);
    }
  }
  _sinks(T) { T.dead = true; T.r.dead = true; this.sunk++; const p = this.world(T.x, T.z, 3, _w), d = Math.hypot(T.x - (this.sx ?? 1000), T.z - this.sz); this.pts = (this.pts ?? 0) + T.K.score; this.C.explode?.(p, T.kind === 'mine' ? 1.6 : 3.4); this.C._geyser?.(p, T.kind === 'mine' ? 2 : 3); if (T.kind !== 'mine') this.tell.boom?.(p.clone(), 0.8); if (d > 750) this.early++; if (d < 260) { this._hurt(5, 'That was close'); } else this.tell.toast(d > 750 ? `${T.K.word} gone, well clear of her` : `${T.K.word} gone`, 'good'); }
  _strikes(T) { T.dead = true; this.hide(T.r); this.hits++; const p = this.world(T.x, T.z, 6, _w); this.C.explode?.(p, 4.2); this._ship(_v, 60, rnd(20), 14); this.C.explode?.(_v, 3); this.C.scars?.add?.(_v, 14, 20, 1, 30); this.tell.boom?.(p.clone(), 1, 'bombHit'); if (T.b) T.b.down = 0.05; this._hurt(T.K.cost * this.k, 'The Morrow is hit'); }
  _hurt(k, word) { this.hull = Math.max(0, this.hull - k); this.tell.toast(`${word}: ${Math.round(this.hull)}%`, 'bad'); if (k > 8) this.once('a79Hit', 8, 0.3, 6); if (this.hull < 40) this.once('a79Low', 9, 0.3, 6); if (this.hull <= 0) this.facts.failed = 'The Morrow is on fire and out of the fight'; }

  // ---- the parts
  begin(n) {
    const E = this.pick({ easy: 0, normal: 1, hard: 2 }), S = this.S, go = (s, f) => this.after3(s, f); S.boats?.own?.(false); if (!this.dark) { this.dark = true; this.lit({ all: n > 3 ? 1 : 0 }); } if (this.leaf > 0.5) this._leaves(1); this.wait = 0;
    if (n === 0) { this.once('t79Barge', 8, 2.5, 8); this._send('barge', 1120, -250, 44); go(9, () => this.once('w79Fog', 5, 0, 6)); go(13, () => { for (const [x, z] of [[960, 860], [1040, 830]]) this._send('mine', x, z, 0); this.once('a79Mines', 7, 0, 7); }); go(21, () => this._send('barge', -350, 900, 38)); go(27, () => this.once('b79Hello', 6, 0, 9)); if (E) go(34, () => this._send('barge', 2500, 500, 36)); if (E > 1) go(41, () => this._send('mine', 1000, 640, 0)); }
    if (n === 1) { if (this.sz > OUT + 200) this.sz = OUT; this.once('t79First', 9, 0.3, 8); this.once('t79Pins', 8, 6.5, 9); this._pins(); go(12, () => { this._send('raider', 2700, 350, 34); this._send('raider', 2850, 120, 40); this.once('t79Raiders', 7, 0, 7); }); if (E > 1) go(30, () => this._send('barge', -500, 350, 38)); }
    if (n === 2) { if (this.sz > -500) this.sz = Math.min(this.sz, -500); this.leaf = Math.max(this.leaf, 0.9); this.jets2 = this.come(2 + (E > 1 ? 1 : 0), 'fighter', 900, 1200 - 4600, 900, { x: 200, z: 1200 }, { hold: 9, prey: null }); this.once('a79Second', 8, 5, 9); go(5, () => this._send('barge', 1000, -3050, 44)); if (E) go(17, () => this._send('raider', 1090, -3150, 34)); }
    if (n === 3) { if (this.sz > -2300) this.sz = -2300; this.mast = 1; this.once('b79Chain', 8, 0.3, 9); this.once('t79Chain', 8, 7, 8); const t = this.pick({ easy: 62, normal: 54, hard: 48 }); for (const s of [-1, 0, 1]) { const T = this._send('chain', 1105 + s * 78, -3620, t); if (T) T.side = s * 40; } }
    if (n === 4) { if (this.sz > -2760) this.sz = -2760; this.mast = 1; this.once('a79Berth', 8, 0.5, 8); }
  }
  _pins() { if (this.pins.length) return; this.pins = this.stand(PINS.map(p => ({ kind: 'fuel', as: 'afloat', ...G(p.x, p.z + 3), y: 11, k: { name: 'Pin', tag: 'PIN', armour: this.pick({ easy: 60, normal: 90, hard: 120 }), score: 0, size: 1, radius: 14, aim: 4, burn: 2, ...SIL }, calm: true }))); for (const r of this.pins) r.e.known = true; }
  _leaves(k) { this.leaf = k; if (this.S.bridges?.open) this.S.bridges.open(0, k); else setLeaves(k); }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player; this._sail(dt); this._drift(dt); this.sure = this.hull / 100; f.total = f.done = 0; if (this.torn = this.S.fog) { const T = this.torn; if (n < 4) { const wide = this.sz > 300 ? 430 : 330; T.tear?.(this.sx, this.sz, wide, 1); T.tear?.(way(this.sz - 1.25 * wide), this.sz - 1.25 * wide, 0.85 * wide, 1); T.tear?.(way(this.sz + 1.3 * wide), this.sz + 1.3 * wide, 0.65 * wide, 0.8); } else { for (const q of [-150, 0, 150]) T.tear?.(this.sx - 10, this.sz + q, 220, 1); T.tear?.(QUAY - 130, END, 200, 0.9); T.tear?.(QUAY + 190, END + 260, 160, 1); } for (const q of this.things) if (!q.dead && q.K.boat === 'firebarge') T.tear?.(q.x, q.z, 90, 0.9); if (P.pos.y < 110) { const m = this.map(P.pos, Q); T.tear?.(m.x, m.z, 120, 0.8); } }
    if (n === 0) { f.complete = this.pt > 44 && !this._left() && this.sz <= OUT + 60; f.far = undefined; return; }
    if (n === 1) {
      const up = this.fallen(this.pins, r => { const i = this.pins.indexOf(r), g = this.S.bridges?.pins?.[i]; if (g) g.gone = true; this.C.explode?.(r.e.pos, 2.2); this.tell.boom?.(r.e.pos.clone(), 1, 'columnBlown'); this.pts = (this.pts ?? 0) + 500; this.pt > 12 && this.once('t79One', 7, 0.3, 6); }); f.total = 2; f.done = 2 - up;
      if (!up) { if (!this.opens) { this.opens = true; this.world(1000, -1100, 20, _v); this.tell.boom?.(_v.clone(), 1, 'drawbridge'); this.once('t79Open', 9, 0.6, 7); } this._leaves(Math.min(1, this.leaf + dt * 0.2)); f.complete = this.leaf >= 0.95 && this._left() === 0; }
      else if (this.sz < STOP + 12) { this.wait += dt; this.once('a79Wait', 8, 0, 6); if (this.wait > 14 && !this._left()) { this.wait = 0; this._send('barge', this.pt % 2 > 1 ? -700 : 2900, 100, 34); } } return;
    }
    if (n === 2) {
      const m = this.sz - 18; if (m < -2150 && !this.mast) { this.mast = 0.01; this._snaps(); } if (this.mast > 0 && this.mast < 1) this.mast = Math.min(1, this.mast + dt * (0.35 + 1.3 * this.mast));
      const jets = this.jets2 ? this.up(this.jets2) : 0; f.total = this.jets2?.length ?? 0; f.done = f.total - jets; f.complete = this.mast >= 1 && this.sz < -2330 && !this._left() && (jets === 0 || this.pt > 95); if (f.complete && jets) for (const e of this.jets2) if (e.alive) this.home(e, 1, -1); return;
    }
    if (n === 3) { f.total = 3; f.done = this.things.filter(q => q.kind === 'chain' && q.dead).length; f.complete = this.pt > 2 && !this._left(); return; }
    // tied up: cables, light, noise
    const left = this.sz - END; f.far = left > 60 ? left : undefined; if (left < 26 && !this.plug) { this.plug = 0.001; this._plugs(); } if (this.plug) { this.plug += dt; const L = this.lights; L.least = 0.9 * smooth(4.4, 7.5, this.plug); if (this.plug > 3.4 && !this.on1) { this.on1 = true; this.tell.boom?.(this._ship(_v, 0, -50, 14).clone(), 1, 'plugIn'); L.set('stacks', 1, 4.5, [QUAY - 10, END]); this.S.landing?.live?.(1); } if (this.plug > 4.6 && !this.on2) { this.on2 = true; this.tell.boom?.(P.pos, 0.9, 'lightsOn'); L.set('glasshouse', 1, 6, [1400, -3000]); L.set('oldwater', 1, 9, [-4100, -2600]); L.set('suburbs', 1, 14, [600, -6000]); L.set('ironside', 1, 11, [5500, -1000]); this.once('t79Lights', 9, 0.6, 9); } if (this.plug > 8 && !this.on3) { this.on3 = true; this.tell.boom?.(P.pos, 0.8, 'cityCheers'); this.once('w79Cheer', 6, 2.2, 9); this.once('v79See', 7, 7.4, 10); if (this.S.roofs?.people) this.S.roofs.people.wave = 1; } }
    f.complete = (this.plug ?? 0) > 20.5;
  }
  // under the Second: sixty-two meters of air, and she's sixty-four tall
  _snaps() {
    const B = this.tell.boss?.(), P = this.C.player; this.tell.toast('There goes the mast', 'info'); this.once('t79Mast', 9, 0.9, 7); this._ship(_v, -18, 26, 62); this.tell.boom?.(_v.clone(), 1, 'mastSnaps'); for (let i = 0; i < 16; i++) this.C._spawn?.('spark', _w.set(_v.x + rnd(6), 62 + rnd(3), _v.z + rnd(3)), rnd(26), 6 * Math.random(), rnd(26), 0.9, 1, 0);
    if (B?.glimpse && !P.dead) { const e = this.world(way(-2080) + 105, -2030, 112, new THREE.Vector3()), t = this.world(way(-2200) + 22, -2196, 58, new THREE.Vector3()); if (B.glimpse({ s: 3.8, eye: e, at: t, fov: 46 }) !== false) this.film++; }
  }
  _plugs() {
    this.once('t79Plug', 9, 0, 7); const B = this.tell.boss?.(), P = this.C.player, L = this.S.landing?.sockets ?? [-48, -16, 16, 48].map(z => [QUAY - 18, 14.6, END + z]); this.wires = L.map((q, i) => { const z = END - 60 + i * 34; return [this.world(BERTH - 34, z, 13, new THREE.Vector3()), this.world(q[0], q[2], q[1], new THREE.Vector3())]; });
    if (B?.glimpse && !P.dead) { const e = this.world(QUAY + 210, END + 330, 118, new THREE.Vector3()), t = this.world(QUAY - 160, END - 40, 90, new THREE.Vector3()); if (B.glimpse({ s: 9.4, eye: e, at: t, fov: 58 }) !== false) this.film++; }
  }
  _cables() { if (typeof globalThis.innerWidth !== 'number' || !this.wires) return; if (this.cab === undefined) { this.cab = this.over9 ? null : moorings(this.C.jet, 4); this.wires.forEach(([p, q], i) => this.cab?.lay(i, p, q, 4 + i)); } this.cab?.show(clamp((this.plug ?? 0) / 3.2, 0, 1), smooth(3.4, 4.0, this.plug ?? 0), this.t); }
  update(dt, run) { super.update(dt, run); this._cables(); }

  // set down again well over her, looking up the river
  again() { if (this.phase < 0) return false; this._ship(_v, -700, 0, 0); this.tell.setOff(_v.x, 420, _v.z, 0, -1); return true; }
  points(put, n) {
    this.said = this.said ?? {}; let chain = false; const L = this.things.filter(T => !T.dead && (T.kind !== 'chain' || !chain && (chain = true))).sort((a, b) => (a.left ?? 99) - (b.left ?? 99)); for (const T of L.slice(0, 4)) { const p = this.world(T.x, T.z, 0, _w), name = `${T.kind}${this.things.indexOf(T)}`; this.said[name] = (T.left ?? 99) < 90 ? `${T.K.word} ${Math.ceil(T.left)} s`.toUpperCase() : T.K.word.toUpperCase(); put(p.x, 26, p.z, name); }
    if (n === 1) for (const [i, r] of this.pins.entries()) if (!r.dead) { this.said[`pin${i}`] = 'PIN'; put(r.e.pos.x, 24, r.e.pos.z, `pin${i}`); } if (n === 4 || !L.length && n !== 1) { this.said.Morrow = 'MORROW'; const p = this._ship(_w, 0, 26, 0); put(p.x, 74, p.z, 'Morrow'); }
  }
  mark(marks, pool, phase) { const r = super.mark(marks, pool, phase); for (const k of marks) k.word = this.said?.[k.name] ?? null; return r; }
  // red lamps on the mines, fire on the barges: seen through the fog; her own lamps, high up
  glow(S, cam, now) {
    for (const T of this.things) { if (T.dead) continue; const p = this.world(T.x, T.z, 3, _w), d = p.distanceTo(cam); if (d > 6000) continue; if (T.kind === 'mine') { if ((now * 1.4 + T.x) % 1 < 0.5) S.add(p.setY(6), Math.max(4, d * 0.007), 14, 1.2, 0.8, 0, 0, 0); } else if (T.kind === 'raider') { S.add(p.setY(6), Math.max(1.6, d * 0.004), 8, 1, 0.8, 0, 0, 0); } else { const k = 0.8 + 0.2 * Math.sin(now * 9 + T.x0); S.add(p.setY(12), Math.max(26, d * 0.012), 7 * k, 2.6 * k, 0.6 * k, 0, 0, 0); S.add(p.setY(34), Math.max(38, d * 0.016), 2.2 * k, 0.8 * k, 0.2 * k, 0, 0, 0); } }
    for (const r of this.pins) if (!r.dead && !r.hid) { const d = r.e.pos.distanceTo(cam); if (d < 5000 && (now * 1.1) % 1 < 0.6) S.add(_w.copy(r.e.pos).setY(17), Math.max(3, d * 0.0055), 12, 6, 0.8, 0, 0, 0); }
  }
  rows() { return [...(this.phase >= 4 ? [['The Morrow, in one piece', `${Math.round(this.hull)}%`, Math.round(this.hull) * 24]] : []), ...(this.sunk ? [['Cleared out of her way', String(this.sunk), this.pts ?? this.sunk * 300]] : []), ...(this.early ? [['Far enough away', String(this.early), this.early * 120]] : []), ...(!this.hits && this.phase >= 4 ? [['Not a scratch', 'Except the mast', 700]] : []), ...this.mercy()]; }
  mercy() { return []; }
  keep() { return { ...super.keep(), hull: Math.max(this.hull, 45), sz: this.sz, leaf: this.leaf > 0.5 ? 1 : 0, mast: this.mast >= 0.5 ? 1 : 0, sunk: this.sunk, early: this.early, hits: this.hits }; }
  tellTest() { return `ship z ${Math.round(this.sz)} v ${this.sv.toFixed(1)} hull ${Math.round(this.hull)} leaf ${this.leaf.toFixed(2)} mast ${this.mast.toFixed(2)} ${this.things.filter(T => !T.dead).map(T => `${T.kind}${Math.round(T.left ?? 0)}s/${Math.round(T.r.e.hp)}`).join(' ')}${this.plug ? ' plug ' + this.plug.toFixed(1) : ''}`; }
  release() { this.lights.least = 0; super.release(); this.over9 = true; this.cab?.gone(); this.cab = null; MAST_DOWN.value = 0; for (const T of this.things) if (T.b) this.S.boats?.drop?.(T.b); this.things.length = 0; this.S.boats?.own?.(true); for (const p of this.S.bridges?.pins ?? []) p.gone = false; if (this.S.bridges?.open) this.S.bridges.open(0, 0); setLeaves(0); this.S.landing?.live?.(0); if (this.S.roofs?.people) this.S.roofs.people.wave = 0.35; }
}

