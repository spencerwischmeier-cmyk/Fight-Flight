// "Born at Noon", the fifty-fifth: hard blue noon over the Shallows, and the biggest ship they've got, with the last ring of the gun standing on her deck, a hundred metres across and held by chains. Four escorts and a wall of flak. In the middle of it the
// sea turns pale, and boils, and stands up: black jets as high as a mountain, where the water has gone white four seconds before; they don't care whose ship it is. The escort runs. Then an island comes up under the last ship and lifts her clean out of the
// water, with everything that pours off her: and the second half is a ship lying on a mountain top, guns still going, and the ring that has to come down.   `Born` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { Holm, at, p2, me, foe, clamp, rnd, smooth } from './mission-holm.js';

const G = at('The Shallows'), S0 = [11500, 10800], WAY = [-0.644, -0.765], SIDE = [0.765, -0.644], HEAD = Math.atan2(0.644, 0.765);          // (she steers for Hammer Quay; HEAD: the game's heading)
const U = (a, b) => G(S0[0] + WAY[0] * a + SIDE[0] * b, S0[1] + WAY[1] * a + SIDE[1] * b);          // metres along her way from the middle of the bank, and to her right hand
// (where the ring stands on her, and her guns and chain blocks: metres forward, to the side, up; src/areas/fire-ships.js has the same numbers)
const RING = { u: 28, y: 56, R: 48, r: 33 }, GUNS = [[128, 0, 20.5], [96, 18, 18.6], [96, -18, 18.6], [-24, 21, 18.6], [-24, -21, 18.6], [-72, 21, 18.6], [-72, -21, 18.6], [-150, 0, 19.5]], CHAINS = [[64, 22, 19], [64, -22, 19], [-8, 22, 19], [-8, -22, 19]];
const SAIL = 11, FROM = -1750, UP = 9.5, REST = -152;          // (metres a second; how far from the bank she begins; seconds the island takes; how far to the side of its middle she comes to lie: along the crest of its western rim)

export const BORN = {
  id: 'born-at-noon', name: 'Born at Noon', place: 'The Shallows', sky: 'noon', hour: 'Noon', kind: 'sea battle', act: 6, area: 'fire',
  blurb: 'The biggest ship they\'ve got, and an island in its way.',
  medal: { name: 'Born at Noon', text: 'Stop the ring before it gets to the gun.' },
  checkpoints: true,
  brief: ['a65Brief1', 'v65Brief2', 't65Brief3'],
  expect: 'A wall of flak: keep turning. And watch the water. Where it goes white, get out: four seconds later it goes up, a mile high.',
  suits: { by: 'strike', text: 'One that hits ships hard. Bombs and rockets are worth bringing.' },
  lives: 4, par: 260, ranks: { S: 8500, A: 6400, B: 5000, easy: { S: 6700, A: 5800, B: 4400 }, hard: { S: 8300, A: 6200, B: 3900 } },
  hints: { down: 'Never fly over white water. And don\'t come at the ships in a straight line.' },
  goal: { island: 'The Shallows', reach: 9000 },
  start: { at: { ...U(-6200, 5200), y: 900, toward: U(-1500, 0) } },
  calls: { win: 'a65Win' },
  phases: [
    {
      goal: 'Break the escort', plan: 'Break up the escort', mood: 'boss',
      objective: { type: 'job' }, start: { toast: 'Four escorts, one very big ship', say: 'a65Go' }, done: { toast: 'They\'re running' }, rest: 0.1,
    },
    {
      goal: 'Knock out her guns', plan: 'Knock out the freighter\'s guns', mood: 'boss',
      objective: { type: 'job' }, at: { ...U(-3600, 3000), y: 800, toward: U(0, 0) },
      start: { toast: 'Now her guns' }, rest: 0.1,
    },
    {
      goal: 'Watch the water', plan: false, mood: 'boss',
      objective: { type: 'job' }, at: { ...U(-1600, 2600), y: 600, toward: U(0, 0) }, rest: 0.1,
    },
    {
      goal: 'Cut the ring loose', plan: 'Cut the ring loose: four chains', mood: 'boss',
      objective: { type: 'job' }, at: { ...U(-3000, 2600), y: 700, toward: U(0, 0) },
      start: { toast: 'She\'s on a mountain, still shooting' }, done: { toast: 'There it goes!' }, rest: 0.1,
    },
    {
      goal: 'Get clear', plan: false, mood: 'boss',
      objective: { type: 'job' }, at: { ...U(-3000, 2600), y: 700, toward: U(0, 0) }, rest: 1,
    },
  ],
  plan: () => ({ centre: p2(U(-2500, 1900)), span: 14500, aims: ['0.0', '1.0', '2.0'], lines: [
    [{ t: 0, side: 'foe', units: { shape: 'cargo', n: 1, name: 'The ring', at: p2(U(FROM, 0)), to: p2(U(0, 0)), h: 0 }, path: [p2(U(FROM, 0)), p2(U(0, 0))], h: 0, look: { at: p2(U(-1200, 0)), d: 1.1, yaw: -24, pitch: 28 } }, { t: 0.45, ...me([p2(U(-6200, 5200)), p2(U(-2400, 1400)), p2(U(-600, -200))], 900) }],
    [{ t: 0.05, side: 'foe', ring: { at: p2(U(-800, 0)), r: 2600, name: 'Flak' }, look: { at: p2(U(-800, 0)), d: 1.2, yaw: 30, pitch: 34 } }],
    [{ t: 0, side: 'goal', ring: { at: p2(U(0, 0)), r: 700, name: 'Weird water' }, look: { at: p2(U(0, 0)), d: 0.9, yaw: 10, pitch: 30 } }],
  ] }),
};
void foe;

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), Q = {}, QUIET = { gunRange: 0, flakRange: 0, mslRange: 0 };
export class Born extends Holm {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.ships = []; this.guns = []; this.chains = []; this.jetsUp = []; this.sunk = w.sunk ?? 0; this.bySea = w.bySea ?? 0; this.gunsN = w.gunsN ?? 0; this.wet = w.wet ?? 0; this.hoop = w.hoop ?? 0; this.lift = 0; this.k = 0; this.ring = null;
    this.ship = { a: FROM, b: 0, v: SAIL, y: 0, heel: 0, tip: 0, hit: 0 }; this.boat = this.hoopB = null;
  }
  get S() { return this.tell.scenery?.() ?? {}; }
  // the freighter's own metres (forward, to the right hand, up) into the world, as the picture turns her
  on(u, v, y, out = new THREE.Vector3()) { const s = this.ship, c = Math.cos(s.heel), q = Math.sin(s.heel), y1 = y * c - v * q, v1 = y * q + v * c, d = Math.cos(s.tip), e = Math.sin(s.tip), u2 = u * d - y1 * e, y2 = u * e + y1 * d, p = U(s.a + u2, s.b + v1); return this.here(p.x, p.z, s.y + y2, out); }
  _born(k) { this.k = clamp(k, 0, 1); this.S.newborn?.set?.(this.k); }
  // how high the ground stands under her; without a land that grows, a hill of plain numbers
  _ground() { const p = U(this.ship.a, this.ship.b), q = this.here(p.x, p.z, 0, _v), g = this.C.ground?.(q.x, q.z); return this.S.newborn ? Math.max(0, g ?? 0) : Math.max(0, -9 + 205 * this.k); }

  _lay(n) {
    const B = this.S.boats, C = this.C, s = this.ship; if (n >= 1) { s.a = n >= 2 ? 0 : -260; s.b = n >= 2 ? REST : REST * 0.8; } if (n >= 3) { this._born(1); this._settle(1); this.lift = 1; } else this._born(0);
    try { this.boat = B?.put?.('freighter', { x: 0, z: 0, h: HEAD, v: n ? 0 : SAIL, ramp: 0 }) ?? null; this.hoopB = B?.put?.('ring', { x: 0, z: 0, h: HEAD, v: 0 }) ?? null; } catch (e) { console.warn('No freighter:', e.message); }
    if (n === 0 && !this.ships.length) { const list = [[1050, -80], [-250, 780], [-250, -780], [-1150, 90]].map(([a, b]) => { const p = U(FROM + a, b), q = this.here(p.x, p.z, 0, _v); return { kind: 'escort', x: q.x, z: q.z, heading: HEAD * 180 / Math.PI, speed: SAIL }; }); this.ships = (C.spawnShips?.(list) ?? []).map(e => { e.k = { ...e.k, name: 'Escort', flakHit: this.pick({ easy: 4, normal: 5.6, hard: 6.8 }), gunHit: this.pick({ easy: 1.6, normal: 2.2, hard: 3 }), mslEvery: this.pick({ easy: 26, normal: 19, hard: 14 }) }; e.hp = e.maxHp = Math.round(e.maxHp * this.pick({ easy: 0.62, normal: 0.78, hard: 0.95 })); return { e, hp: e.hp, state: 'sail' }; }); }
    if (n <= 1 || n >= 3) this._guns(n); if (n === 3) this._chainsUp();
  }
  _guns(n) {
    const N = this.pick({ easy: [0, 3, 4, 7], normal: [0, 1, 2, 3, 4], hard: [0, 1, 2, 3, 4, 7] }), pick = n >= 3 ? this.pick({ easy: [5], normal: [5, 6], hard: [5, 6, 7] }) : N, H = (HEAD + Math.PI) % (2 * Math.PI);
    this.guns = this.stand(pick.map(i => { const [u, v, y] = GUNS[i], p = U(this.ship.a + u, this.ship.b + v); return { kind: 'gun', x: p.x, z: p.z, y: this.ship.y + y, i, h: H, k: { name: 'Deck gun', many: 'deck guns', tag: 'DECK GUN', armour: this.pick({ easy: 60, normal: 85, hard: 110 }), gunHit: this.pick({ easy: 1.4, normal: 2, hard: 2.8 }), flakHit: this.pick({ easy: 4, normal: 5.6, hard: 6.8 }), flakEvery: 1.6, chain: 30, chainHit: 40, blast: 0.8, score: 300 } }; })); if (n === 0) for (const r of this.guns) this.hide(r);
  }
  _chainsUp() { this.chains = this.stand(CHAINS.map(([u, v, y], i) => { const p = U(this.ship.a + u, this.ship.b + v); return { kind: 'fuel', as: 'light', x: p.x, z: p.z, y: this.ship.y + y, i, k: { id: 'light', name: 'Chain', many: 'chains', tag: 'CHAIN', armour: this.pick({ easy: 80, normal: 110, hard: 150 }), score: 350, radius: 15, aim: 6, burn: 6, blast: 1.1, chain: 0, chainHit: 0 } }; })); }
  // everything that stands on her goes with her
  _ride() { for (const L of [this.guns, this.chains]) for (const r of L) { const [u, v, y] = L === this.guns ? GUNS[r.i] : CHAINS[r.i], e = r.e, p = this.on(u, v, y, _w); if (r.dead && !e.wreck) continue; e.base = p.y; e.pos.set(p.x, p.y + (e.k.aim ?? 6), p.z); } }
  _picture() {
    const s = this.ship, b = this.boat, c = this.hoopB, m = q => this.map(q, Q); if (b) { const p = m(this.on(0, 0, 0, _v)); b.x = p.x; b.z = p.z; b.h = HEAD; b.v = s.v; b.lift = s.y; b.heel = s.heel; b.tip = s.tip; b.burn = s.hit; b.ramp = this.ring?.free ? 1 : 0; }
    if (c) { if (this.ring?.free) { const r = this.ring, p = m(r.pos); c.x = p.x; c.z = p.z; c.lift = r.pos.y; c.h = HEAD; c.heel = r.turn; c.tip = r.lean; c.show = !r.gone; } else { const p = m(this.on(RING.u, 0, RING.y, _v)); c.x = p.x; c.z = p.z; c.lift = _v.y; c.h = HEAD; c.heel = s.heel; c.tip = s.tip; } }
  }

  // ---- the sea: white where it will go up, four seconds later a black jet; near him when he's low, near them more often than not
  _jet(p, high = 620, wait = this.pick({ easy: 4.8, normal: 4.2, hard: 3.6 })) { const V = this.S.volcano, j = { x: p.x, z: p.z, t: wait, r: 150, done: false }; try { j.v = V?.jet?.({ x: p.x, z: p.z, wait, high }) ?? null; } catch { j.v = null; } this.jetsUp.push(j); return j; }
  _seas(dt, n) {
    if ((this.jetT = (this.jetT ?? this.pick({ easy: 24, normal: 20, hard: 16 })) - dt) <= 0) {
      this.jetT = this.pick({ easy: 8.5, normal: 6.4, hard: 4.8 }) * (n >= 3 ? 1.7 : 1) * (0.8 + 0.4 * Math.random()); const P = this.C.player, alive = this.ships.filter(s => s.e.alive && s.state !== 'gone'), low = P.pos.y < 700, him = !P.dead && low && Math.random() < 0.5;
      let p; if (him) { const l = Math.hypot(P.vel.x, P.vel.z) || 1; p = _v.copy(P.pos).addScaledVector(P.vel, this.pick({ easy: 6, normal: 5.2, hard: 4.6 })); const e = rnd(170); p.x += -P.vel.z / l * e; p.z += P.vel.x / l * e; } else if (n === 0 && alive.length) { const e = alive[Math.floor(Math.random() * alive.length)].e, k = this.nj === 3 || this.nj === 6 || this.pt > 110 ? 40 : 330 + 260 * Math.random(), a = Math.random() * 6.283; p = _v.set(e.pos.x + e.fwd.x * SAIL * 4.5 + Math.cos(a) * k, 0, e.pos.z + e.fwd.z * SAIL * 4.5 + Math.sin(a) * k); } else { const a = Math.random() * 6.283, k = n >= 3 ? 1000 + 900 * Math.random() : 420 + 800 * Math.random(), q = U(this.ship.a + Math.cos(a) * k, Math.sin(a) * k); p = this.here(q.x, q.z, 0, _v); }
      if (this.C.ground && this.C.ground(p.x, p.z) > 0) return; this.nj = (this.nj ?? 0) + 1; this._jet(p.clone(), 520 + 260 * Math.random()); if (this.nj === 1) { this.once('t65White', 9, 0, 6); this.tell.toast('White water: get away from it', 'bad'); } else if (this.nj === 2) this.once('w65Mine', 7, 4.6, 7);
    }
    const P = this.C.player; for (const j of this.jetsUp) { j.t -= dt; if (j.t <= 0 && !j.done) { j.done = true; this.tell.boom?.(_v.set(j.x, 40, j.z), 1.1, 'bigBoom'); if (j.eat?.e.alive) { this.bySea++; j.eat.state = 'sunk'; this.C._hitEnemy?.(j.eat.e, 9999, 'missile', this.nobody ??= { friend: true, name: 'The sea', kills: 0, alive: true, pos: j.eat.e.pos }); this.once('w65Sea', 8, 0.8, 7); } if (!j.v) for (const s of this.ships) if (s.e.alive && this.far(s.e.pos, j) < 190) this.C._hitEnemy?.(s.e, 260, 'missile', this.nobody ??= { friend: true, name: 'The sea', kills: 0, alive: true, pos: s.e.pos }); }
      if (j.t < 4.6 && j.t > -0.5 && !P.dead && P.pos.y < 700 && this.far(j) < 330) this.once('t65Out', 9, 0, 4); if (!j.v && j.t < 0 && j.t > -8 && !P.dead && this.far(j) < 130 && P.pos.y < 600 * Math.min(1, -j.t / 2)) { this.wet++; this.C._hurt?.(26 * dt * 6, 'flak'); } }
    for (let i = this.jetsUp.length - 1; i >= 0; i--) if (this.jetsUp[i].t < -12) this.jetsUp.splice(i, 1);
  }
  // the wall of flak: more bursts in the sky about him than anybody aims at him
  _flak(dt, n) { const P = this.C.player; if (P.dead || n > 1 && n !== 3) return; const q = this.on(0, 0, 30, _v), d = this.far(q), on = n === 0 ? this.ships.filter(s => s.e.alive && s.state === 'sail').length : this.guns.filter(r => !r.dead && !r.hid).length; if (!on || d > 5200) return; if ((this.fk = (this.fk ?? 0) - dt) > 0) return; this.fk = 0.75 / on * (0.5 + Math.random()); const l = Math.max(1, P.vel.length()), a = 260 + 520 * Math.random(); _w.copy(P.pos).addScaledVector(P.vel, a / l); _w.x += rnd(230); _w.y = Math.max(60, _w.y + rnd(150)); _w.z += rnd(230); this.C._spawn?.('flak', _w, 0, 0, 0, 2.6, 5, 15); this.C._spawn?.('flash', _w, 0, 0, 0, 0.1, 5, 9); }

  begin(n) {
    const from = this.was?.at ?? 0; if (!this.laid) { this.laid = true; this._lay(Math.max(n, from)); } if (n < from) return;          // (taken up again, the run stands two seconds in the part before)
    if (n === 0) { this.after3(2.4, () => this.tell.boom?.(this.on(-110, 0, 40, new THREE.Vector3()), 1.2, 'freighterHorn')); this.after3(7, () => this.once('w65Flak', 6, 0, 8)); this.after3(11.5, () => this.once('f65Hello', 7, 0, 9)); }
    if (n === 1) { for (const s of this.ships) if (s.e.alive) this._flee(s); this.after3(0.6, () => { const q = this.ships.find(q => q.state === 'flee' && q.e.alive); if (!q) return; const e = q.e, j = this._jet(new THREE.Vector3(e.pos.x + e.fwd.x * 20 * 3.4, 0, e.pos.z + e.fwd.z * 20 * 3.4), 700, 3.4); j.eat = q; }); if (!this.guns.length) this._guns(1); for (const r of this.guns) this.hide(r, false); this.after3(9, () => this.once('t65Boil', 7, 0, 10)); }
    if (n === 2) this._rise(); if (n === 3) { if (!this.crater) { this.crater = true; const V = this.S.volcano, q = this.here(0, 0, 0, _v); try { V?.fountain?.({ x: q.x, z: q.z, y: 78, high: 130, wide: 26, secs: 1e4 }); V?.steam?.({ x: q.x, z: q.z, y: 90, high: 620, r0: 46, pale: 0.35 }); } catch { /* only a sight less */ } } this._born(1); this._settle(1); if (!this.chains.length) this._chainsUp(); if (!this.guns.some(r => !r.dead && !r.hid)) this._guns(3); this._ride(); this.once('w65Ship', 8, 0.4, 7); this.after3(6, () => this.once('a65Chains', 7, 0, 9)); this.after3(this.pick({ easy: 24, normal: 15, hard: 9 }), () => { const p = U(4200, 5200); this.come(this.pick({ easy: 1, normal: 2, hard: 3 }), 'fighter', p.x, p.z, 900, U(0, 0), { hold: 6 }); this.tell.toast('Fighters, from the quay', 'bad'); this.once('v65Jets', 6, 0.3, 8); }); }
    if (n === 4) this._loose();
  }
  _flee(s) { if (s.state === 'flee') return; s.state = 'flee'; s.t = 0; const e = s.e, p = _v.set(e.pos.x + (e.pos.x - this.on(0, 0, 0, _w).x) * 3 - WAY[0] * 9000, 0, e.pos.z + (e.pos.z - _w.z) * 3 - WAY[1] * 9000); e.course = Math.atan2(-(p.x - e.pos.x), -(p.z - e.pos.z)); e.cruise = 24; e.k = { ...e.k, ...QUIET }; this.leaving.add(e); }

  // ---- the island comes up: under her keel, then with her on its back; a look at it from beside his own aircraft
  _rise() {
    const P = this.C.player; this.riseT = 0; { const q = this.on(0, 0, 20, new THREE.Vector3()); this.tell.boom?.(q, 1.3, 'islandRise'); this.after3(2.6, () => this.tell.boom?.(q, 1.3, 'shipGroan')); } for (const r of this.guns) if (!r.dead) this.hide(r); this.once('t65Up', 9, 0.6, 8); for (const [i, a] of [0.3, 1.5, 2.6, 3.7, 4.8, 5.9].entries()) this.after3(0.2 + 0.55 * i, () => { const q = this.here(Math.cos(a) * 780, Math.sin(a) * 780, 0, new THREE.Vector3()); this._jet(q, 560 + 60 * i, 0.9); });
    const B = this.tell.boss?.(), F = this.C.flight; if (!B?.glimpse || P.dead || !F?._sync) return;
    // (he is put beside her, flying past her side in the sun, fourteen hundred metres off; the eye flies with him)
    const p = U(-850, REST - 1250), q = this.here(p.x, p.z, 230, _v); F.pos.copy(q); F.heading = HEAD; F.pitch = 0; F.bank = 0; F.speed = 215; F._sync(); this.at9 = this.on(0, 0, 40, new THREE.Vector3()); this.eye9 = new THREE.Vector3(); this._eye(); if (B.glimpse({ s: UP - 1.2, eye: this.eye9, at: this.at9, fov: 38 })) this.film = B;
  }
  _eye() { const P = this.C.player, dx = this.at9.x - P.pos.x, dz = this.at9.z - P.pos.z, l = Math.hypot(dx, dz) || 1, x = dx / l, z = dz / l; this.eye9.set(P.pos.x - x * 52 - z * 15, P.pos.y + 11, P.pos.z - z * 52 + x * 15); if (this.film?.film?.eye) this.film.film.eye.copy(this.eye9); }
  // how she lies as the ground takes her: flat on the water, then up with it, leaning back and over
  _settle(k) { const s = this.ship, g = this._ground(); s.v = 0; s.b = REST; s.y = Math.max(0, g + 6 * smooth(0.02, 0.2, k)); s.heel = -0.13 * smooth(0.25, 0.95, k) + 0.02 * Math.sin(k * 9) * (1 - k); s.tip = 0.13 * smooth(0.10, 0.55, k) - 0.075 * smooth(0.6, 1, k); }
  _pour(dt, k) {
    const C = this.C; if ((this.po = (this.po ?? 0) - dt) > 0) return; this.po = 0.035; for (let i = 0; i < 3; i++) { const u = -150 + 300 * Math.random(), v = (Math.random() < 0.5 ? -1 : 1) * 25; this.on(u, v, 4 - 16 * Math.random(), _w); C._spawn?.('foam', _w, rnd(6) + SIDE[0] * v * 0.3, -4, rnd(6) + SIDE[1] * v * 0.3, 2.4, 6, 26); } if (k < 0.9) { const a = Math.random() * 6.283, r = 300 + 380 * k; const q = this.here(Math.cos(a) * r, Math.sin(a) * r, 2, _w); C._spawn?.('foam', q, Math.cos(a) * 26, 16 + 20 * Math.random(), Math.sin(a) * 26, 2.6, 12, 46); }
  }

  // ---- the ring: the last chain goes, it stands a moment, tips off the deck and rolls down the mountain into the sea
  _loose() {
    const s = this.ship, p = this.on(RING.u, 0, RING.y, new THREE.Vector3()); this.ring = { free: true, pos: p, turn: s.heel, lean: s.tip, d: 0, v: 0, t: 0, y: p.y, gone: false, wet: false, side: s.heel < 0 ? -1 : 1 }; this.tell.boom?.(p, 1.2, 'chainSnap'); this.after3(1.2, () => this.tell.boom?.(this.ring.pos, 1.3, 'ringRoll')); this.once('w65Rolls', 9, 1.0, 7);
    const B = this.tell.boss?.(), P = this.C.player; if (B?.glimpse && !P.dead) { const e = U(s.a + 330, s.b + this.ring.side * 640), q = this.here(e.x, e.z, 0, new THREE.Vector3()); q.y = Math.max(60, this.land(q.x, q.z) + 46); B.glimpse({ s: 7.2, eye: q, at: this.ring.pos, fov: 46 }); }
  }
  _roll(dt) {
    const r = this.ring; if (!r || r.gone) return; r.t += dt; const S = r.side, at1 = d => { const p = U(this.ship.a + RING.u + 0.10 * d, this.ship.b + S * d); return this.here(p.x, p.z, 0, _v); }, g = d => { const p = at1(d); return Math.max(-14, this.S.newborn ? this.C.ground?.(p.x, p.z) ?? 0 : 180 - 0.32 * d); };
    if (r.t < 1.1) { r.turn += S * 0.03 * dt; return; } const d0 = r.d, slope = (g(r.d) - g(r.d + 30)) / 30; r.v = Math.min(78, r.v + (r.d < 34 ? 9 : 5 + 26 * Math.max(0, slope)) * dt * (r.wet ? -1.4 : 1)); if (r.v < 0) r.v = 0; r.d += r.v * dt; const deck = r.d < 27 ? this.ship.y + 17 : -99, floor = Math.max(g(r.d), deck) + RING.R; r.vy = (r.vy ?? 0) - 26 * dt; r.y += r.vy * dt; if (r.y < floor) { if (r.vy < -9 && !r.wet) { this.C.groundBlast?.(at1(r.d).setY(floor - RING.R + 2), 1.4, true); this.tell.boom?.(_v, 0.9, 'bigBoom'); r.vy *= -0.24; } else r.vy = Math.max(r.vy, 0); r.y = floor; }
    r.turn += S * (r.d - d0) / RING.R; r.lean *= 1 - 0.4 * dt; const p = at1(r.d); r.pos.set(p.x, r.y, p.z); if ((r.du = (r.du ?? 0) - dt) <= 0 && r.d > 30 && !r.wet) { r.du = 0.05; this.C._spawn?.('dust', _w.set(p.x + rnd(14), r.y - RING.R + 3, p.z + rnd(14)), rnd(6), 7, rnd(6), 2.8, 7, 30); }
    if (!r.wet && r.y - RING.R < 1.5 && r.d > 300) { r.wet = true; r.wt = 0; const q = r.pos; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283; this.C._spawn?.('foam', _w.set(q.x + Math.cos(a) * 30, 3, q.z + Math.sin(a) * 30), Math.cos(a) * (14 + 30 * Math.random()), 30 + 60 * Math.random(), Math.sin(a) * (14 + 30 * Math.random()), 3.4, 14, 60); } this.S.volcano?.jet?.({ x: q.x, z: q.z, wait: 0.05, high: 260, r: 60 }); this.tell.boom?.(q, 1.3, 'ringSplash'); this.once('f65Ring', 8, 1.4, 9); }
    if (r.wet) { r.wt += dt; r.y -= 0; r.sink = (r.sink ?? 0) + 7 * dt; r.pos.y = r.y - r.sink; r.lean += 0.16 * dt; if (r.wt > 9) r.gone = true; }
  }

  step(dt, n, run) {
    const f = this.facts, C = this.C, P = C.player, s = this.ship; void run;
    if (n <= 1) { if (n === 0 || s.a < -2) { s.v = clamp(-s.a * 0.09, 0, n === 0 ? SAIL : 16); if (n === 0 && s.a > -320) s.v = Math.min(s.v, 3); s.a += s.v * dt; s.b = REST * smooth(-1300, -200, s.a); } }
    this._ride(); this._picture(); if (n < (this.was?.at ?? 0)) return; this._seas(dt, n); this._flak(dt, n); this._touch(dt);
    if (n === 0) {
      let done = 0; for (const q of this.ships) { if (q.state === 'sail' && !q.e.alive) { q.state = 'sunk'; if (!q.mine) { this.bySea++; this.once('w65Sea', 7, 0.6, 7); } else this.sunk++; this.tell.toast('Escort down', 'good'); } if (q.state !== 'sail') done++; }
      if (done >= 2 && !this.ran) { this.ran = true; for (const q of this.ships) if (q.state === 'sail') this._flee(q); this.once('v65Run', 7, 1.2, 8); this.after3(3.5, () => this.tell.boom?.(this.on(-110, 0, 40, new THREE.Vector3()), 1.2, 'freighterHorn')); this.ranT = 0; } if (this.ran) this.ranT += dt; f.total = this.ships.length || 4; f.done = Math.min(f.total, done); f.complete = this.ran && this.ranT > 2.5 || !this.ships.length; if (this.pt > 27 && this.pt < 70 && !this.ran) this.once('a65Ships', 5, 0, 8); return;
    }
    if (n === 1) { const left = this.fallen(this.guns, () => { this.gunsN++; this.tell.toast('One gun less', 'good'); }); f.total = this.guns.length; f.done = this.guns.length - left; const late = this.pt > this.pick({ easy: 75, normal: 62, hard: 54 }); if (f.done === 2) this.once('t65Soon', 7, 0.2, 7); f.complete = (left === 0 || late) && this.pt > 6 && !P.dead; if (f.complete) s.a = Math.max(s.a, -40); return; }
    if (n === 2) { this.riseT += dt; const k = clamp((this.riseT - 0.6) / UP, 0, 1), e = k * k * (3 - 2 * k); s.a += (0 - s.a) * Math.min(1, dt * 1.5); this._born(e); if (this.k > 0.55 && !this.crater) { this.crater = true; const V = this.S.volcano, q = this.here(0, 0, 0, _v); try { V?.fountain?.({ x: q.x, z: q.z, y: 78, high: 130, wide: 26, secs: 1e4 }); V?.steam?.({ x: q.x, z: q.z, y: 90, high: 620, r0: 46, pale: 0.35 }); } catch { /* only a sight less */ } } this._settle(e); this._pour(dt, e); if (this.at9) { this.on(0, 0, 34, this.at9); if (this.film) this._eye(); if (this.film && !this.film.film) this.film = null; } if (this.riseT > 0.2 && !P.dead) P.invuln = Math.max(P.invuln, 0.4); if ((this.rum = (this.rum ?? 0) - dt) <= 0) { this.rum = 1.6; this.tell.boom?.(this.on(0, 0, 0, _w), 1.2, 'bigBoom'); } f.complete = this.riseT > UP + 0.9; return; }
    if (n === 3) { const left = this.fallen(this.chains, r => { if (this.chains.some(q => !q.dead && q !== r)) this.tell.boom?.(r?.e?.pos ?? this.ship9 ?? P.pos, 1.1, 'chainSnap'); this.tell.toast(['', 'Chain cut: one to go', 'Chain cut: two to go', 'Chain cut: three to go'][this.chains.filter(r => !r.dead && r.e.alive).length] || 'The last chain', 'good'); }); this.fallen(this.guns, () => this.gunsN++); f.total = this.chains.length; f.done = f.total - left; if (f.done === 2) this.once('f65No', 7, 0.3, 8); if (this.t2 == null || this.t2 > 1.6) { this.t2 = 0; if (this.pt < 26) this._pour(0.1, 1); } this.t2 += dt; f.complete = left === 0; return; }
    this._roll(dt); this.rollT = (this.rollT ?? 0) + dt; f.complete = (this.ring?.wet && this.ring.wt > 5) || this.rollT > 22;
  }
  // whoever flies into her has flown into a ship; whoever goes through the ring has something to tell
  _touch(dt) {
    const P = this.C.player, s = this.ship; if (P.dead || this.film) { this.was9 = null; return; } const m = this.on(0, 0, 0, _w), dx = P.pos.x - m.x, dz = P.pos.z - m.z; if (Math.abs(dx) + Math.abs(dz) > 600) { this.was9 = null; return; } const u = dx * WAY[0] + dz * WAY[1], v = dx * SIDE[0] + dz * SIDE[1], y = P.pos.y - s.y - u * Math.sin(s.tip), was = this.was9; this.was9 = u; void dt; if (P.invuln > 0) return;
    const r = this.ring?.free ? 1e9 : Math.hypot(v, y - RING.y); if (was != null && (was - RING.u) * (u - RING.u) <= 0 && r < RING.r) { if (r < RING.r - 5) { this.hoop++; this.tell.toast('Through the ring!', 'good'); this.once('w65Hoop', 9, 0.2, 5); } }
    if (Math.abs(u) < 163 && Math.abs(v) < 26 && y < 19 && y > -20 || Math.abs(u + 112) < 24 && Math.abs(v) < 24 && y < 44 || Math.abs(u - RING.u) < 15 && r < RING.R && r > RING.r) this.C._hurt?.(100, 'crash');
  }
  kill(e, how) { const s = this.ships.find(q => q.e === e); if (s) { s.mine = how !== 'friend'; if (s.state === 'flee') { super.kill(e, how); s.state = 'sunk'; } return; } super.kill(e, how); }
  mine(e) { return this.ships.some(q => q.e === e); }
  points(put, n) {
    for (const j of this.jetsUp) if (j.t > -3 && this.far(j) < 2600) { put(j.x, 30, j.z, 'White water'); break; }
    if (n === 1) { const p = this.on(0, 0, 60, _w); if (this.far(p) > 2600) put(p.x, p.y, p.z, 'Freighter'); }
    if (n === 3) { const r = this.chains.find(r => !r.dead); if (r && this.far(r.e.pos) > 2600) put(r.e.pos.x, r.e.pos.y, r.e.pos.z, 'The ring'); }
  }
  rows() { return [...(this.sunk ? [['Escorts sunk', String(this.sunk), this.sunk * 500]] : []), ...(this.bySea ? [['Sunk by the sea', String(this.bySea), 0]] : []), ...(this.gunsN ? [['Deck guns', String(this.gunsN), this.gunsN * 200]] : []), ...(this.phase >= 4 ? [['The ring', 'in the sea', 2500]] : []), ...(this.hoop ? [['Through the ring', this.hoop > 1 ? String(this.hoop) : '', Math.min(3, this.hoop) * 700]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), sunk: this.sunk, bySea: this.bySea, gunsN: this.gunsN, wet: this.wet, hoop: this.hoop, at: Math.min(4, this.phase + 1) }; }
  tellTest() { return `ship ${Math.round(this.ship.a)} y ${Math.round(this.ship.y)} k ${this.k.toFixed(2)} escorts ${this.ships.map(q => q.state[0] + Math.round(q.e.hp)).join(' ')} guns ${this.guns.map(r => (r.dead ? '-' : Math.round(r.e.hp))).join(' ')} chains ${this.chains.map(r => (r.dead ? '-' : Math.round(r.e.hp))).join(' ')} jets ${this.jetsUp.length} ring ${this.ring ? Math.round(this.ring.d) + '/' + Math.round(this.ring.y) : '-'}`; }
  release() { super.release(); const B = this.S.boats; for (const b of [this.boat, this.hoopB]) if (b) B?.drop?.(b); this.boat = this.hoopB = null; for (const s of this.ships) if (s.e.alive) this.C.remove?.(s.e); this.ships.length = 0; this._born(0); }
}
