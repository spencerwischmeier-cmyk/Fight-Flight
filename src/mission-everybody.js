// "Everybody", the seventy-ninth: the biggest sky of the game. A huge afternoon, and the Charter's whole air force in it from edge to edge: hundreds of them far away, a fight that goes on whether he looks or not (src/everybody-show.js, two draws), and
// round himself never more than he can count. Then the radio: everybody he has met comes in, one after another, each by his own voice. Whoever he flies past within three hundred meters sticks with him and does what only he can do: that's what is new in his
// hands. Three of their great gunships come out of the cloud, and one friend is right for each:
//   the first is all missiles     Jaybird steals them: he flies at her and lets her shoot, twice, and she's hit by her own
//   the second is all armor       the Fence: four hundred guns that shoot at the height he had three seconds ago: he flies level with her and holds it (the law of 71, turned round)
//   the third is all guns         Rime and Clinker, who used to fly for her, take her fire on themselves; he goes in and shoots her engines
// At the end the Great Gate is still shut, and Box Nine asks what time it is. A steam engine with nobody on it, on time (WORKS: scenery.ironhorse). Nobody lives under this fight today: they're in their cellars, he woke them in 78; and it's fought over the fields.
// `Everybody` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { Charterlands, CHARTER, at, me, foe, clamp, rnd, smooth, p2 } from './mission-charterlands.js';
import { rail, onRail, GATE, LEVEL } from './areas/charter-plan.js';
import { game } from './game.js';

const A = at('The Great Gate'), DEG = Math.PI / 180, UP = new THREE.Vector3(0, 1, 0);
// Where the three go round (metres of the map): over the fields before the city, never over a village. y: how high; r: how wide; v: metres a second
export const SHIPS = [
  { name: 'The Invoice', x: 100, z: 800, r: 1650, y: 1350, v: 92, a: -0.6 }, { name: 'The Overdraft', x: 1150, z: -450, r: 1350, y: 1250, v: 80, a: 1.2 }, { name: 'The Fine Print', x: 250, z: 500, r: 1700, y: 1150, v: 96, a: -1.4 },
];
// the third one's engines, in her own metres: forward, up, to the right
export const ENGINES = [[-16, -9, -42], [-16, -9, 42], [-22, -8, -74], [-22, -8, 74], [-28, -7, -106], [-28, -7, 106]], BIG = 1.6;      // (BIG: so many times as large as she's drawn: four hundred meters from tip to tip)
const ENGINE = { id: 'engine', name: 'Engine', many: 'engines', tag: 'ENGINE', site: true, ship: true, armour: 105, score: 150, size: 2, radius: 24, aim: 0, burn: 0, blast: 1.4, gunRange: 0, gunEvery: 0.13, gunHit: 2.4, gunSpeed: 820, gunSpread: 0.03, flakRange: 0, flakEvery: 0, flakHit: 0, flakNear: 0, mslMin: 0, mslRange: 0, mslEvery: 0, spoof: 0, flareAt: 0, evade: false };
const HULL = { ...ENGINE, id: 'hull', name: 'Gunship', many: 'gunships', tag: 'GUNSHIP', armour: 1e6, score: 0, radius: 74, shy: () => 0 };
const PAST = 340;          // metres that are near enough to fly past somebody
export const WHO = {
  tamarisk: { name: 'Tamarisk', n: 3, aircraft: 'tamarisk', here: 'm89Here', with: 'm89With', toast: 'Tamarisk\'s with you' },
  jaybird: { name: 'Jaybird', n: 1, aircraft: 'bk61', here: 'j89Here', with: 'j89With', toast: 'Jaybird\'s with you' },
  rime: { name: 'Rime and Clinker', n: 2, aircraft: 'gw34', other: 'th92', here: 'r89Here', with: 'r89With', toast: 'Rime and Clinker have her guns' },
};
/** the first of Stilt's boats on the Blotter, and how far it is from one to the next: the row runs toward the town */
export const LAKE = { x: 12900, z: 9000, dx: -14, dz: -40 };
const START = { x: -5200, z: 1500 };
export const EVERYBODY = {
  id: 'everybody', name: 'Everybody', place: 'The Great Gate', sky: 'bigsky', hour: 'A huge afternoon', kind: 'dogfight', act: 8, area: 'charter',
  blurb: 'Their whole air force shows up. So does everybody you know.',
  medal: { name: 'Everybody', text: 'Hold the sky over Signet, with everybody.' },
  checkpoints: true, bar: false,
  brief: ['a89Brief1', 'v89Brief2', 'a89Brief3'],
  expect: 'Too many of them to count, so don\'t. When a friend calls in, fly past them: they\'ll stick with you and do their thing. Each of the big ones has a friend who\'s right for it.',
  suits: { by: 'turn', text: 'Whatever you fly best. Plenty of missiles won\'t hurt.' },
  lives: 5, par: 330, ranks: { S: 12800, A: 9500, B: 6500, easy: { S: 11000, A: 8500, B: 5500 }, hard: { S: 15000, A: 11800, B: 7800 } },
  hints: { down: 'Fly past your friends as soon as they call in. They take a lot off your hands.', train: 'Go for whoever dives at the engine. The rest can wait.' },
  goal: { island: 'The Great Gate', reach: 12000 },
  start: { at: { ...A(START.x, START.z), y: 1500, toward: A(3000, -500) } },
  words: { Tamarisk: 'TAMARISK', Jaybird: 'JAYBIRD', 'Rime and Clinker': 'RIME + CLINKER', Gunship: 'GUNSHIP', Shoot: 'LET HER SHOOT', Higher: 'HIGHER', Lower: 'LOWER', Hold: 'HOLD IT', Closer: 'GO TO HER', Engine: 'ENGINE', 'Box Nine': 'BOX NINE', Gate: 'THE GATE' },
  calls: { win: 'a89Win' },
  phases: [
    { goal: 'Take whoever\'s in front', plan: 'Hang in there', objective: { type: 'job' }, start: { toast: 'It\'s the whole Charter', say: 'w89Go' }, rest: 1.2, mood: 'everybody' },
    { goal: 'The first gunship', plan: 'One full of missiles', objective: { type: 'job' }, at: { ...A(-3400, 2200), y: 1500, toward: A(600, -400) }, start: { toast: 'Something\'s coming out of the cloud', say: 'h89Ship' }, rest: 1.4, mood: 'everybody' },
    { goal: 'The second one', plan: 'One full of armor', objective: { type: 'job' }, at: { ...A(-2600, 1600), y: 1500, toward: A(1000, -800) }, start: { toast: 'Another one', say: 'a89Ship2' }, rest: 1.4, mood: 'everybody' },
    { goal: 'The third: six engines', plan: 'One full of guns', objective: { type: 'job' }, at: { ...A(-3600, 1800), y: 1500, toward: A(0, 0) }, start: { toast: 'And the last one', say: 'a89Ship3' }, rest: 1.4, mood: 'everybody' },
    { goal: 'Keep the track clear', plan: 'Ten past four', objective: { type: 'job' }, at: { ...A(900, 700), y: 900, toward: A(2600, -1700) }, start: { toast: 'Box Nine has a question', say: 'n89Time' }, rest: 2, mood: 'everybody' },
  ],
  plan: () => { const q = i => p2(A(SHIPS[i].x, SHIPS[i].z)); return { centre: [-3800, 900], span: 14500, aims: ['0.1', '1.0', '1.1', '1.2', '2.1'], lines: [
    [{ t: 0, ...me([p2(A(START.x, START.z)), p2(A(-900, 300))], 1500), look: { at: [-3800, 900], d: 1.35, yaw: -24, pitch: 32 } }, { t: 0.05, side: 'foe', ring: { at: p2(A(1200, -800)), r: 2600, name: 'Everybody they\'ve got' } }],
    [{ t: 0, ...foe('gunship', 1, 'All missiles', p2(A(2600, -900)), q(0), 1900), look: { at: q(0), d: 1.05, yaw: 14, pitch: 34 } }, { t: 0.34, ...foe('gunship', 1, 'All armor', p2(A(3600, 600)), q(1), 1700) }, { t: 0.66, ...foe('gunship', 1, 'All guns', p2(A(1500, 2600)), q(2), 1500) }],
    [{ t: 0, ...me([p2(A(START.x, START.z)), p2(A(-900, 300))], 1500), look: { at: [0, 0], d: 0.8, yaw: -30, pitch: 26 } }, { t: 0.2, side: 'goal', ring: { at: [0, 0], r: 420, name: 'The Great Gate' } }],
  ] }; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = {}, _o = {};
export class Everybody extends Charterlands {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.kills = w.kills ?? 0; this.met = new Set(w.met ?? []); this.ships = w.ships ?? 0; this.pals = []; this.ship = null; this.share = [1, 0.95, 0.85, 0.75, 0.55][0]; this.topT = 0; this.train = null; this.hits = 0; this.wing = null; this.fence.noFinders = true;
    if (globalThis.document?.body && !globalThis.process?.versions?.node) import('./everybody-show.js').then(m => { if (!this.released) this.show = m.everybody(this); }).catch(e => console.warn('Everybody came, and nobody saw it:', e));
  }
  // ---- the parts
  begin(n) {
    this.got = 0; this.pal = null; this.partT = 0; for (const p of this.pals) this._leave(p); this.pals.length = 0; this.fence.drop('all'); this.fence.side = 'theirs'; this.share = [1, 0.95, 0.85, 0.72, 0.5][n];
    if (!this.wing && n < 4) { this.wing = this.C.spawnFriends?.(this.level === 'easy' ? 2 : 1, { bearing: -50, distance: 240, hold: 3, quiet: true }) ?? []; this.wing.forEach((f, i) => { f.name = ['Ember Two', 'Ember Three'][i]; }); }
    if (n === 0) { this.after3(7, () => this.once('a89Many', 6, 0, 8)); this.after3(20, () => this.once('c89Hello', 5, 0, 9)); }
    if (n >= 1 && n <= 3) this._ship(n - 1);
    if (n === 1) { this.after3(9, () => this.once('a89Ship1', 7, 0, 9)); this.after3(15, () => this._calls('jaybird')); }
    if (n === 2) { this.fence.add('third'); this.fence.side = 'ours'; this.after3(7, () => this.once('f89Here', 7, 0, 10)); this.after3(14, () => { this.armed = true; this.once('f89How', 7, 0, 10); this.tell.toast('Fly level with her: the Fence fires', 'info'); }); }
    if (n === 3) { this.armed = false; this.after3(6, () => this._calls('rime')); this.after3(11, () => this.once('k89Here', 6, 0, 9)); this.after3(21, () => this.once('q89Wow', 5, 0, 12)); this.after3(46, () => this.once('b89Crops', 4, 0, 14)); }
    if (n === 4) { for (const e of this.jets()) this._off9(e, rnd(1), -1); this.after3(3.4, () => this.once('a89Time', 7, 0, 8)); this.after3(6.4, () => this.once('n89OnTime', 7, 0, 9)); this.after3(6, () => this._engine()); this.after3(25, () => this.once('e89Train', 6, 0, 8)); }
  }
  step(dt, n) {
    const f = this.facts, P = this.C.player, m = this.map(P.pos, _q); this.partT += dt; const H = this.tell.scenery?.()?.heard; if (H) H.bigFight = this.share * 0.8;
    if (this.shot) { const Q = this.shot; Q.t += dt; if (Q.film !== this.tell.boss?.()?.film) this.shot = null; else { this._eye9(Q.film.eye, Q.t, Q.side); Q.film.at3.copy(P.pos).addScaledVector(P.fwd, -10); this._beside9(dt); } }
    if (this.lakeFilm) { if (this.lakeFilm !== this.tell.boss?.()?.film) this.lakeFilm = null; else { this.lakeFilm.eye.x -= dt * 3; this.lakeFilm.eye.z -= dt * 9; this.lakeFilm.eye.y += dt * 0.6; if ((this.lakeT = (this.lakeT ?? 0) - dt) <= 0) { this.lakeT = 0.05; const i = Math.floor(Math.random() * 14), q = this.world(LAKE.x + LAKE.dx * i + (i % 2 ? 26 : -6), LAKE.z + LAKE.dz * i, 22, _v).clone(); (this.sky9 ??= { pos: new THREE.Vector3(), vel: new THREE.Vector3() }).pos.copy(this.world(LAKE.x - 700 + rnd(900), LAKE.z - 1500 + rnd(500), 1100 + rnd(500), _w)); this.shoot(q, this.sky9, 0, 20); } } }
    this._crowd(dt, n); for (const p of this.pals) this._pal(p, dt); if (this.ship) this._sails(this.ship, dt);
    if (n === 0) {
      const need = this.pick({ easy: 4, normal: 6, hard: 8 }), T = this.pal; f.total = need; f.done = Math.min(need, this.got); if (!T && (this.got >= Math.ceil(need / 2) || this.pt > 38)) this._calls('tamarisk'); f.complete = this.got >= need && this.pal?.state === 'with' && !P.dead;
      return;
    }
    if (n === 1) this._missiles(dt, m); else if (n === 2) this._level(dt, m); else if (n === 3) this._engines(dt); else this._track(dt, m);
    if (n < 4) { const S = this.ship; f.complete = !!S?.over && !P.dead; f.total = n === 1 ? 2 : n === 3 ? 4 : 100; f.done = Math.min(f.total, n === 1 ? S?.struck ?? 0 : n === 3 ? S?.out ?? 0 : Math.round((1 - (S?.hp ?? 1)) * 100)); }
  }
  // round him never more than so many: whoever goes is made up for from the far fight
  _crowd(dt, n) {
    if ((this.topT -= dt) > 0 || this.C.player.dead || this.gate9) return; this.topT = 2.2; const most = this.pick([{ easy: 5, normal: 7, hard: 9 }, { easy: 2, normal: 3, hard: 5 }, { easy: 2, normal: 4, hard: 5 }, { easy: 2, normal: 3, hard: 5 }, { easy: 0, normal: 0, hard: 2 }][n]), up = this.jets(this._j ??= []).length; if (up >= most) return;
    const P = this.C.player, m = this.map(P.pos, _o), a = Math.atan2(P.fwd.x, -P.fwd.z) + rnd(0.9), d = 3400 + 1400 * Math.random(), x = clamp(m.x + Math.sin(a) * d, -7000, 7000), z = clamp(m.z - Math.cos(a) * d, -5200, 6000); this.come(Math.min(2, most - up), Math.random() < (n ? 0.5 : 0.62) ? 'fighter' : 'drone', x - CHARTER['The Great Gate'][0], z - CHARTER['The Great Gate'][1], Math.max(500, P.pos.y - 100 + rnd(400)), P.pos.clone(), { hold: 5, gap: 120 });
  }
  // (whoever is called off by the story itself is no mercy of his)
  _off9(e, x, z) { (this.sent ??= new Set()).add(e); this.home(e, x, z); }
  driven(e) { if (this.sent?.delete(e)) this.leaving.delete(e); else super.driven(e); }
  kill(e, how) { if (this.sent?.delete(e)) this.leaving.delete(e); super.kill(e, how); if (e.site || e.ship) return; this.got = (this.got ?? 0) + 1; if (how !== 'friend') this.kills++; }

  // ---- friends. One calls in; there's a mark on him with his name; whoever he flies past is with him from then on
  _calls(id) {
    const W = WHO[id], C = this.C, P = C.player; if (this.pal?.id === id && this.pal.state !== 'gone') return; const h = Math.hypot(P.fwd.x, P.fwd.z) || 1, fx = P.fwd.x / h, fz = P.fwd.z / h, out = 2600, m = this.map(P.pos, _o); let x = m.x + fx * out, z = m.z + fz * out; x = clamp(x, -5200, 2600); z = clamp(z, -2600, 4200);
    const list = C.spawnFriends?.(W.n, { aircraft: C.friendMesh?.[W.aircraft] || W.aircraft !== 'tamarisk' ? W.aircraft : 'cj3', bearing: 0, distance: out, hold: 999, quiet: true }) ?? []; if (!list.length) { this.after3(2, () => this._calls(id)); return; }
    const p = this.pal = { id, W, list, state: 'waits', t: 0, x, z, y: clamp(P.pos.y, 900, 2000), a: Math.atan2(-fz, -fx), T: 0 }; this.pals.push(p); this.met.add(id);
    list.forEach((f, i) => { f.name = id === 'rime' ? ['Rime', 'Clinker'][i] : i ? `${W.name} ${['', 'Two', 'Three'][i]}` : W.name; f.tag = f.tagHit = null; f.hp = f.maxHp = 2500; f.after = 'none'; f.pilot = (g, dt) => this._flies(p, g, i, dt); const q = this.world(x + i * 60, z + i * 50, p.y + i * 14, _v); f.pos.copy(q); f.fwd.set(-fx, 0, -fz); f.speed = 230; f.vel.copy(f.fwd).multiplyScalar(230); C._pose?.(f); });
    if (id === 'rime') this.once(W.here, 8, 0.2, 9); else this.once(W.here, 8, 0.2, 9); this.tell.toast(`${W.name}: fly past them`, 'good'); if (id === 'tamarisk') this.after3(5, () => this.once('a89Past', 8, 0, 9));
  }
  // (he goes round where he called from; after some seconds he comes to meet whoever is slow; and once he's with him he keeps beside him)
  _flies(p, f, i, dt) {
    const C = this.C, P = C.player, s = i % 2 ? 1 : -1; f.dist = f.pos.distanceTo(P.pos); f.state = 'transit'; let v = 235;
    if (p.state === 'with') { const h = Math.hypot(P.fwd.x, P.fwd.z) || 1, fx = P.fwd.x / h, fz = P.fwd.z / h, r = i ? 95 : 62, k = i > 1 ? -1 : 1; _w.set(P.pos.x + fx * (110 + 500) - fz * s * r * k, P.pos.y + 10 + i * 8, P.pos.z + fz * (110 + 500) + fx * s * r * k); const ahead = (f.pos.x - P.pos.x) * fx + (f.pos.z - P.pos.z) * fz; v = clamp(P.speed - (ahead - 90) * 0.35, 150, 560); }
    else if (p.state === 'gone') { _w.set(f.pos.x + f.fwd.x * 3000, 2600, f.pos.z + f.fwd.z * 3000); v = 330; if (f.dist > 7000) { f.alive = false; f.pilot = null; } }
    else if (p.t > 16) { _w.copy(P.pos).addScaledVector(P.vel, 1.5); _w.y += 25; v = 300; }
    else { const q = this.world(p.x, p.z, p.y, _w), a = Math.atan2(f.pos.z - q.z, f.pos.x - q.x) + 0.5; _w.set(q.x + Math.cos(a) * 620, p.y + i * 14, q.z + Math.sin(a) * 620); }
    C._fly(f, _w, p.state === 'with' ? 1.1 : 0.55, v, dt); C._wear?.(f);
  }
  _pal(p, dt) {
    p.t += dt; const P = this.C.player, C = this.C; if (p.state === 'waits') { for (const f of p.list) if (f.alive && f.pos.distanceTo(P.pos) < PAST && !P.dead) { p.state = 'with'; p.t = 0; this.tell.toast(p.W.toast, 'good'); this.once(p.W.with, 8, 0.2, 8); this.tell.beep?.(660, 0.18, 0.12); game.haptics?.pulse?.(0.4, 0.3, 160); this._seen9(p); break; } return; }
    if (p.state !== 'with') return;
    // (Tamarisk: whoever is on his tail, or near him, is theirs)
    if (p.id === 'tamarisk' && (p.T -= dt) <= 0) { p.T = this.pick({ easy: 2.6, normal: 3.6, hard: 4.6 }); let b = null, bd = 1900; for (const e of this.jets(this._j ??= [])) { const d = e.pos.distanceTo(P.pos), back = _v.subVectors(e.pos, P.pos).dot(P.fwd) < 0 ? 0.5 : 1; if (d * back < bd) { bd = d * back; b = e; } } const f = p.list[Math.floor(Math.random() * p.list.length)]; (this.nobody ??= { friend: true, name: '', kills: 0, alive: true }).name = p.W.name; if (b && f?.alive) { for (let k = 0; k < 7; k++) this.after3(k * 0.09, () => { if (f.alive && b.alive) this.shoot(f.pos, b, 0, 10); }); this.after3(0.7, () => { if (b.alive) C._hitEnemy?.(b, b.maxHp * 0.62, 'gun', f); }); } }
  }
  // each of them has his moment: two and a half seconds from before his nose, looking back: his own aircraft, and who's beside it now
  _seen9(p) {
    const B = this.tell.boss?.(), P = this.C.player; if (!B?.glimpse || P.dead) return; const eye = this._eye9(new THREE.Vector3(), 0), to = P.pos.clone(); if (!B.glimpse({ s: 2.7, eye, at: to, fov: 56 })) return; this.shot = { film: B.film, t: 0, side: p.id === 'jaybird' ? 1 : -1 };
    const h = Math.hypot(P.fwd.x, P.fwd.z) || 1, fx = P.fwd.x / h, fz = P.fwd.z / h; p.list.forEach((f, i) => { const s = i % 2 ? 1 : -1, r = 19 + 13 * i, k = p.list.length > 1 ? s : 1; f.pos.set(P.pos.x - fx * (7 + 9 * i) - fz * k * r, P.pos.y + 2 + i * 2.5, P.pos.z - fz * (7 + 9 * i) + fx * k * r); f.fwd.set(fx, 0, fz); f.speed = P.speed; f.vel.copy(f.fwd).multiplyScalar(P.speed); this.C._pose?.(f); });
  }
  // (while it lasts they keep their places to a hair)
  _beside9(dt) { const p = this.pal, P = this.C.player; if (!p) return; const h = Math.hypot(P.fwd.x, P.fwd.z) || 1, fx = P.fwd.x / h, fz = P.fwd.z / h, t = this.shot?.t ?? 0; void dt; p.list.forEach((f, i) => { if (!f.alive) return; const s = i % 2 ? 1 : -1, r = 19 + 13 * i, k = p.list.length > 1 ? s : 1; f.pos.set(P.pos.x - fx * (7 + 9 * i) - fz * k * r, P.pos.y + 2 + i * 2.5 + 0.9 * Math.sin(t * 1.7 + i * 2), P.pos.z - fz * (7 + 9 * i) + fx * k * r); f.fwd.copy(P.fwd); f.speed = P.speed; f.vel.copy(P.vel); f.bank = 0.10 * Math.sin(t * 1.3 + i); this.C._pose?.(f); }); }
  _eye9(out, t, side = -1) { const P = this.C.player, h = Math.hypot(P.fwd.x, P.fwd.z) || 1, fx = P.fwd.x / h, fz = P.fwd.z / h, d = 34 - 3 * t, r = side * (13 + 3 * t); return out.set(P.pos.x + fx * d - fz * r, P.pos.y + 4.5 + 1.4 * t, P.pos.z + fz * d + fx * r); }
  // the lake: Stilt's boats in a row, their guns up, the town and the whole fight behind them; and Drover, who mends what's come loose
  _lake() {
    const P = this.C.player, B = this.tell.boss?.(); this.once('d89Here', 8, 0, 10); this.once('s89Boats', 8, 4.2, 12); this.lake = 0.001; if (B?.glimpse && !P.dead) { const eye = this.world(LAKE.x + 34, LAKE.z + 46, 20.5, new THREE.Vector3()), to = this.world(LAKE.x - 90, LAKE.z - 330, 62, new THREE.Vector3()); this.lakeFilm = B.glimpse({ s: 6, eye, at: to, fov: 56 }) ? B.film : null; }
    { const f = this.C.spawnFriends?.(1, { aircraft: 'transport', bearing: 0, distance: 3000, hold: 999, quiet: true })?.[0]; if (f) { f.name = 'Drover'; f.tag = f.tagHit = null; f.after = 'none'; let t = 0; const l = Math.hypot(LAKE.dx, LAKE.dz); f.pilot = (g, dt) => { t += dt; const s = -140 + 74 * t; this.world(LAKE.x + 42 + LAKE.dx / l * s, LAKE.z + LAKE.dz / l * s, 30 + 5 * t + 0.8 * t * t, g.pos); g.fwd.set(LAKE.dx / l, 0.08, LAKE.dz / l).normalize(); g.speed = 74; g.vel.copy(g.fwd).multiplyScalar(74); g.bank = 0.12 * Math.sin(t); this.C._pose?.(g); if (t > 7) { g.alive = false; g.pilot = null; } }; f.pilot(f, 0); this.drover = f; } }
    this.show?.boats?.(true); this.after3(6, () => this.show?.boats?.(false)); if (!P.dead && (P.damage > 0 || P.ammo < 60)) { P.damage = Math.max(0, P.damage - 50); P.ammo = Math.max(P.ammo, 40); P.flares = Math.max(P.flares, 3); this.after3(5.2, () => this.tell.toast('Drover patched you up', 'good')); }
  }
  _leave(p) { if (p.state === 'gone') return; p.state = 'gone'; p.t = 0; }

  // ---- the great ships. One at a time: she comes down out of the cloud, goes round over the fields, and at the end she goes down there
  _ship(i) {
    const K = SHIPS[i], S = this.ship = { i, K, t: 0, a: K.a, x: 0, y: 3200, z: 0, h: 0, bank: 0, dive: 0, hp: 1, struck: 0, out: 0, state: 'in', over: false, parts: [], salvo: this.pick({ easy: 16, normal: 12, hard: 9 }), next: 9, fallT: 0 }; this._where(S);
    const list = i === 2 ? ENGINES.map(([u, w, v], k) => ({ kind: 'gun', as: 'light', ...A(S.x, S.z), y: S.y, even: true, at: [u, w, v], k: { ...ENGINE, armour: this.pick({ easy: 80, normal: 110, hard: 150 }), radius: this.pick({ easy: 40, normal: 33, hard: 28 }), gunRange: 0, tag: 'ENGINE' }, n: k })) : [{ kind: 'gun', as: 'light', ...A(S.x, S.z), y: S.y, even: true, at: [0, 0, 0], k: HULL }];
    S.parts = this.stand(list); S.parts.forEach((r, k) => { r.at = list[k].at; if (i < 2) { r.e.shut = true; } }); this._carry(S); this.tell.boom?.(this.world(S.x, S.z, S.y, _v), 0.9, 'crownDescends');
  }
  _where(S) { const K = S.K; S.x = K.x + Math.cos(S.a) * K.r; S.z = K.z + Math.sin(S.a) * K.r; const k = smooth(0, 17, S.t); S.y = 3100 + (K.y - 3100) * k; S.h = S.a + Math.PI / 2; S.bank = 0.16 * k; S.dive = 0.10 * (1 - k); }
  // her parts go with her: u forward, w up, v to the right, in the world
  _carry(S) { const c = Math.cos(S.h), s = Math.sin(S.h), cb = Math.cos(S.bank), sb = Math.sin(S.bank); for (const r of S.parts) { const e = r.e, u = r.at[0] * BIG, w = r.at[1] * BIG, v = r.at[2] * BIG, y = w * cb - v * sb, r1 = v * cb + w * sb, p = this.world(S.x + c * u - s * r1, S.z + s * u + c * r1, 0, _v); e.pos.set(p.x, S.y + y - u * S.dive, p.z); e.base = e.pos.y; e.vel?.set?.(c * S.K.v, 0, s * S.K.v); } }
  _sails(S, dt) {
    S.t += dt; if (S.state === 'in' && S.t > 14) S.state = 'fight';
    if (S.state === 'falls') { S.fallT += dt; const k = Math.min(1, S.fallT / 9); S.vy = (S.vy ?? 0) + 11 * dt; S.x += Math.cos(S.h) * S.K.v * (1 - 0.4 * k) * dt; S.z += Math.sin(S.h) * S.K.v * (1 - 0.4 * k) * dt; S.y -= S.vy * dt; S.dive = 0.10 + 0.42 * k; S.bank += (S.roll ?? 0.05) * dt; { const w = Math.atan2(Math.sin(2.6 - S.h), Math.cos(2.6 - S.h)); S.h += clamp(w, -0.16 * dt, 0.16 * dt); }      /* (away from the town, whichever way she went) */ const g = this.land(this.world(S.x, S.z, 0, _v).x, _v.z);
      if ((S.puffT = (S.puffT ?? 0) - dt) <= 0) { S.puffT = 0.07; const p = this.world(S.x + rnd(120), S.z + rnd(120), S.y + rnd(16), _w); this.smoke(p, 4.4, 14); if (Math.random() < 0.12) this.C.explode?.(p.clone(), 2.2, 0.6); }
      if (S.y < g + 22) { S.y = g + 14; S.state = 'down'; const p = this.world(S.x, S.z, g + 12, _w).clone(); for (let i = 0; i < 7; i++) this.C.explode?.(_v.copy(p).add(_w.set(rnd(120), 10 + 20 * Math.random(), rnd(120))).clone(), 4.5, 1); this.tell.boom?.(p, 1, 'bigBoom'); this.tell.shake?.(0.6); this.C.scars?.columns?.add?.(p, 1, 1400, this.C.now); game.shake?.(0.6); S.over = true; this.ships++; this.share *= 0.9; }
      return; }
    if (S.state === 'down') return; S.a += S.K.v / S.K.r * dt; this._where(S); this._carry(S);
  }
  _falls(S) { if (S.state === 'falls' || S.state === 'down') return; S.state = 'falls'; S.fallT = 0; S.roll = rnd(0.07) + 0.03; for (const r of S.parts) { r.dead = true; r.e.wreck = false; r.e.sink = 0; if (r.e.alive) this.C.remove?.(r.e); } const p = this.world(S.x, S.z, S.y, _w).clone(); for (let i = 0; i < 5; i++) this.C.explode?.(p.clone().add(_v.set(rnd(140), rnd(20), rnd(140))), 4.2, 0.8); this.tell.boom?.(p, 1, 'bigBoom'); this.tell.toast(['That\'s one gunship', 'That\'s two', 'That\'s all three'][S.i], 'good'); const B = this.tell.boss?.(); if (B) B.slowT = 0; }
  // ---- the first: missiles, and Jaybird, who likes them
  _missiles(dt, m) {
    const S = this.ship, C = this.C, P = C.player, J = this.pal; if (!S || S.state === 'falls' || S.state === 'down') return; const d = Math.hypot(m.x - S.x, m.z - S.z, P.pos.y - S.y), withJ = J?.id === 'jaybird' && J.state === 'with'; S.d = d;
    if (S.stolen) { const L = S.stolen; L.t += dt; const pos = S.parts[0].e.pos; let any = false; for (const q of L.m) if (q.alive) { any = true; if (q.pos.distanceTo(pos) < 95) C._end?.(q); } if (!any || L.t > 5.5) { for (const q of L.m) if (q.alive) C._end?.(q); S.stolen = null; this._struck(S); } return; }
    if ((S.next -= dt) > 0 || P.dead || S.state !== 'fight' && !withJ) return; if (d > 5200) { S.next = 0.5; return; }
    // a salvo: a few that come for him; with Jaybird beside him all she has
    S.next = withJ ? 7 : S.salvo; const n = withJ ? 6 : this.pick({ easy: 1, normal: 2, hard: 2 }), out = [], c = Math.cos(S.h), s = Math.sin(S.h); for (let i = 0; i < n; i++) { const v = (i - (n - 1) / 2) * 34, p = this.world(S.x - s * v, S.z + c * v, S.y + 22, _v).clone(); _w.set(rnd(0.5), 0.9, rnd(0.5)).addScaledVector(_q9.subVectors(P.pos, p).normalize(), 0.9).normalize(); const q = C._launch?.(p, _w.clone(), 150, C.playerTarget, false); if (q) out.push(q); }
    this.tell.boom?.(this.world(S.x, S.z, S.y, _v), 0.9, 'countSalvo'); if (withJ) { this.tell.toast('There they come. Hold still', 'bad'); this.after3(1.15, () => this._steals(S, out)); }
  }
  _steals(S, out) {
    const C = this.C, f = this.pal?.list[0], e = S.parts[0].e; if (!f || S.state === 'falls') return; for (const q of out) if (q.alive) { q.target = e; q.mine = true; q.by = f; q.armAt = -1; q.due = 0; q.seek = -2; q.turn *= 3.2; q.max = Math.max(q.max ?? 0, 620); q.life = 9; q.spoof = false; } C.threat = null; S.stolen = { m: out, t: 0 }; this.tell.toast('Jaybird\'s got them. All of them', 'good'); this.tell.beep?.(880, 0.12, 0.12); const B = this.tell.boss?.(); if (B) B.slowT = 0;
  }
  _struck(S) { S.struck++; const p = this.world(S.x, S.z, S.y, _w).clone(); for (let i = 0; i < 6; i++) this.after3(i * 0.12, () => this.C.explode?.(p.clone().add(_v.set(rnd(130), rnd(18), rnd(130))), 3.4, 0.6)); this.tell.boom?.(p, 1, 'bigBoom'); S.hp = 1 - S.struck / 2; if (S.struck === 1) { this.once('j89Once', 8, 0.3, 6); S.next = 5; } else { this._falls(S); this.once('j89Twice', 8, 0.6, 8); this.after3(3.4, () => this.once('w89Own', 7, 0, 7)); this.after3(8.2, () => this._lake()); } }
  // ---- the second: armor, and the Fence. It shoots where he was three seconds ago: at her height, if he flies level with her
  _level(dt, m) {
    const S = this.ship, P = this.C.player, F = this.fence; if (!S || S.state === 'falls' || S.state === 'down') return; const d = Math.hypot(m.x - S.x, m.z - S.z), up = P.pos.y - S.y, W = this.pick({ easy: 150, normal: 115, hard: 90 }); S.d = d; const near = d < 4600, right = near && Math.abs((F.their ?? P.pos.y) - S.y) < W && Math.abs(up) < W * 1.3; this.say9 = !near ? 'Closer' : up > W * 0.7 ? 'Lower' : up < -W * 0.7 ? 'Higher' : 'Hold';
    if (this.armed && near && !P.dead) {      // (they fire all the time; whether they hit her is up to him)
      if ((this.fireT = (this.fireT ?? 0) - dt) <= 0) { this.fireT = 0.10; const y = F.their ?? P.pos.y, c = this.world(S.x + rnd(260), S.z + rnd(260), 0, _v); F.burst(c.x, right ? S.y + rnd(44) : y + rnd(50), c.z, 0.9, 4, 0.3 * Math.random(), right); if (right && Math.random() < 0.25) this.C._spawn?.('glint', _w.set(c.x, S.y + rnd(20), c.z), rnd(30), 10, rnd(30), 3, 0.8, 0.5); }
      if (right) { S.hp -= dt / this.pick({ easy: 9, normal: 12, hard: 15 }); if (!S.lit) { S.lit = true; this.tell.toast('They\'re hitting her: hold it', 'good'); this.once('f89Fire', 8, 0.2, 7); if (!this.fenceShown) { this.fenceShown = true; const B = this.tell.boss?.(), N = F.near?.f?.towers?.length ? F.near.f.towers : null; if (B?.glimpse && N) { let q = N[0], bd = 1e9; for (const w of N) { const d1 = Math.hypot(w[0] - S.x, w[1] - S.z); if (d1 < bd) { bd = d1; q = w; } } const l = Math.hypot(S.x - q[0], S.z - q[1]) || 1, ux = (S.x - q[0]) / l, uz = (S.z - q[1]) / l, g = this.land(q[0] + 32768, q[1] + 32768); B.glimpse({ s: 3, eye: this.world(q[0] - ux * 62 - uz * 26, q[1] - uz * 62 + ux * 26, g + 34, new THREE.Vector3()), at: this.world(S.x + Math.cos(S.h) * 120, S.z + Math.sin(S.h) * 120, S.y * 0.86, new THREE.Vector3()), fov: 58 }); } } } if ((S.boomT = (S.boomT ?? 0) - dt) <= 0) { S.boomT = 1.1; const p = this.world(S.x + rnd(150), S.z + rnd(150), S.y + rnd(16), _w).clone(); this.C.explode?.(p, 1.3, 0.18); this.tell.boom?.(p, 0.8, 'flakBattery'); } } else S.lit = false;
    }
    if (S.hp <= 0) { S.hp = 0; this._falls(S); this.once('f89Done', 8, 1, 9); this.after3(5.5, () => this.once('t89Hub', 5, 0, 10)); this.fence.drop('all'); this.armed = false; }
  }
  // ---- the third: guns, and the two who draw them off; four engines of the six, and she can't stay up
  _engines(dt) {
    const S = this.ship, C = this.C, P = C.player, J = this.pal; if (!S || S.state === 'falls' || S.state === 'down') return; const held = J?.id === 'rime' && J.state === 'with'; S.held = held; if (held && J.t > 75) { J.state = 'gone'; J.t = 0; this.after3(9, () => this._calls('rime')); }
    const range = held ? 0 : S.state === 'fight' ? this.pick({ easy: 1500, normal: 2100, hard: 2500 }) : 0; for (const r of S.parts) if (!r.dead) r.e.k.gunRange = range;
    this.fallen(S.parts, r => { S.out++; r.e.wreck = false; r.e.sink = 0; const p = r.e.pos.clone(); C.explode?.(p, 3.2, 0.8); this.tell.boom?.(p, 0.9, 'bigBoom'); this.tell.toast(S.out < 4 ? `Engine out. ${['', 'Three', 'Two', 'One'][S.out]} more` : 'She can\'t stay up', 'good'); (S.dead ??= []).push(r.n); }); S.hp = 1 - S.out / 4;
    // (what she fires goes at the two of them)
    if (held && (S.tracT = (S.tracT ?? 0) - dt) <= 0) { S.tracT = 0.07; const r = S.parts[Math.floor(Math.random() * S.parts.length)], f = J.list[Math.floor(Math.random() * J.list.length)]; if (f?.alive && r) this.shoot(_v.copy(r.e.pos).clone(), f, 0.05, 60); }
    if (S.dead?.length && (S.smT = (S.smT ?? 0) - dt) <= 0) { S.smT = 0.1; for (const n of S.dead) this.smoke(this._part(S, ENGINES[n], _w), 2.4, 7); }
    if (S.out >= 4) { this._falls(S); this.once('a89Done3', 8, 1.2, 10); this.after3(6.5, () => this.once('c89Door', 7, 0, 10)); void P; }
  }
  _part(S, at9, out) { const u = at9[0] * BIG, w = at9[1] * BIG, v = at9[2] * BIG, c = Math.cos(S.h), s = Math.sin(S.h), cb = Math.cos(S.bank), sb = Math.sin(S.bank), r1 = v * cb + w * sb; return this.world(S.x + c * u - s * r1, S.z + s * u + c * r1, S.y + w * cb - v * sb - u * S.dive, out); }

  // ---- ten past four. The engine runs the last two kilometers of the Gate Spur by itself; whoever dives at her has to go; then the gate
  _engine() {
    const R = rail('spur'); let to = 0, b = 1e9; R.line.forEach((p, i) => { const d = Math.hypot(p[0] - (GATE.x - 6), p[1] + 1540); if (d < b) { b = d; to = R.at[i]; } }); const run = 2350, v = 41, T = this.train = { R, s: to - run, to, v, x: 0, y: 0, z: 0, dx: 1, dz: 0, there: false, t: 0, wave: 0 }; const H = this.tell.scenery?.()?.ironhorse; if (H?.run) { T.H = H; H.run({ from: T.s, to: to + 900, speed: v }); if (H.e) H.e.v = v; } this._rolls(0);
    this.tell.boom?.(this.world(T.x, T.z, T.y, _v), 1, 'ironHorse');
  }
  _rolls(dt) { const T = this.train; T.s = Math.min(T.to + (this.gate9 ? 800 : 0), T.s + T.v * dt); if (T.H?.e?.on) { T.H.e.s = T.s; T.H.e.v = T.v; } onRail(T.R, T.s, _o); T.x = _o.x; T.y = _o.y; T.z = _o.z; T.dx = _o.dx; T.dz = _o.dz;  const p = this.world(T.x, T.z, T.y + 4, this.prey.pos); void p; this.prey.vel.set(T.dx * T.v, 0, T.dz * T.v); }
  get prey() { return this._prey ??= { alive: true, pos: new THREE.Vector3(), vel: new THREE.Vector3(), name: 'the engine', friend: true, hurt: () => {} }; }
  _track(dt, m) {
    const f = this.facts, T = this.train, C = this.C, P = C.player; if (this.gate9) { this._gate(dt); return; } if (!T) return; T.t += dt; this._rolls(dt); const left = T.to - T.s; f.far = left; void m;
    // three waves of two that dive at her out of the sun; each that gets over her unhurt costs her something
    const waves = this.pick({ easy: 2, normal: 3, hard: 3 }); if (T.wave < waves && T.t > 1 + T.wave * 15) { const k = T.wave++, a = [-2.3, 2.2, -0.9][k], n = 2; for (const e of this.come(n, 'fighter', T.x + Math.cos(a) * 3300 - CHARTER['The Great Gate'][0], T.z + Math.sin(a) * 3300 - CHARTER['The Great Gate'][1], 900, A(T.x + 400, T.z), { hold: 30, gap: 170 })) { (T.divers ??= []).push({ e, t: 0, done: false }); e.maxHp *= 0.7; e.hp = Math.min(e.hp, e.maxHp); } this.tell.toast('Two diving at the engine', 'bad'); }
    for (const q of T.divers ?? []) { if (q.done) continue; const e = q.e; q.t += dt; if (!e.alive || this.leaving.has(e)) { q.done = true; continue; } const d = e.pos.distanceTo(this.prey.pos); e.prey = this.prey; e.preyT = 1; if (d < 420 || q.t > 22) { q.done = true; if (d < 1300) { this.hits++; const p = this.prey.pos; for (let i = 0; i < 4; i++) C.explode?.(_v.set(p.x + rnd(30), T.y + 2, p.z + rnd(30)).clone(), 1.2, 0.4); this.tell.toast(this.hits < this.pick({ easy: 9, normal: 5, hard: 4 }) ? 'They hit her. She\'s still rolling' : 'She\'s off the track', 'bad'); } this._off9(e, e.fwd.x, e.fwd.z); } }
    if (this.hits >= this.pick({ easy: 9, normal: 5, hard: 4 })) { f.failed = 'train'; return; }
    if (T.to - T.s < 62 && !P.dead) this._crash();
  }
  // four seconds that take their time: the engine goes by the lens, ninety meters of bronze let go of each other, and she's through, with nobody on her
  _crash() {
    this.gate9 = 0.001; this.hitT = -1; const B = this.tell.boss?.(); for (const e of this.jets()) this._off9(e, rnd(1), -1); this.share = 0.25; this.facts.far = undefined; this.tell.boom?.(this.world(GATE.x - 40, -1540, 20, _v), 1, 'ironHorse');
    const eye = this.world(GATE.x - 118, -1529, LEVEL.city + 9, new THREE.Vector3()), to = this.world(GATE.x, -1530, LEVEL.city + 27, new THREE.Vector3()); if (!this.C.player.dead) this.film = B?.glimpse?.({ s: 7.2, eye, at: to, fov: 62 }) ? B.film : null;
  }
  _gate(dt) {
    const was = this.gate9, g = this.gate9 += dt, f = this.facts, T = this.train, at1 = s => was < s && g >= s, B = this.tell.boss?.(); f.total = 0; this._rolls(dt); const c = this.tell.scenery?.()?.charter;
    if (this.hitT < 0 && T.s >= T.to - 9) { this.hitT = 0; this.tell.boom?.(this.world(GATE.x, GATE.z, 40, _v), 1, 'gateBursts'); this.show?.bursts?.(); game.shake?.(0.8); game.haptics?.pulse?.(1, 0.8, 700); for (let i = 0; i < 34; i++) this.C._spawn?.('glint', this.world(GATE.x - 4, -1540 + rnd(22), LEVEL.city + 3 + 40 * Math.random() ** 2, _v), -8 + rnd(16), 6 + 14 * Math.random(), rnd(18), 1.6 + Math.random(), 0.9, 0.3); for (let i = 0; i < 9; i++) this.C._spawn?.('soot', this.world(GATE.x + rnd(6), -1530 + rnd(40), LEVEL.city + 2 + 8 * Math.random(), _v), 4 + rnd(5), 4, rnd(5), 3.4, 6, 20); }
    if (this.hitT >= 0) { this.hitT += dt; if (B && this.hitT < 0.42) B.slowT = 0; const k = clamp(this.hitT / 2.1, 0, 1); c?.gate?.(1 - (1 - k) ** 2.4); }
    if (this.film?.eye) { this.film.eye.x += dt * 7; this.film.eye.y += dt * 1.1; }
    if (at1(4.2)) this.once('v89Open', 8, 0, 9); if (at1(4.8)) { this.tell.toast('The gate\'s open', 'good'); this.tell.boom?.(this.C.player.pos, 0.8, 'villageCheer'); } if (g > 12 && !this.C.player.dead) { f.complete = true; T.H?.stop?.(); }
  }
  points(put, n) {
    if (n < 0) return; const S = this.ship, p = this.pal; if (p?.state === 'waits') { const f = p.list.find(q => q.alive); if (f) put(f.pos.x, f.pos.y, f.pos.z, p.W.name); return; } const on1 = S && S.state !== 'falls' && S.state !== 'down';
    if (n === 1 && on1) { const q = this.world(S.x, S.z, S.y + 62, _v); put(q.x, q.y, q.z, p?.id === 'jaybird' && p.state === 'with' ? 'Shoot' : 'Gunship'); } else if (n === 2 && on1) { const q = this.world(S.x, S.z, S.y + 62, _v); put(q.x, q.y, q.z, this.armed ? this.say9 ?? 'Closer' : 'Gunship'); }
    else if (n === 3 && on1) { let b = null, bd = 1e9; for (const r of S.parts) if (!r.dead) { const d = r.e.pos.distanceTo(this.C.player.pos); if (d < bd) { bd = d; b = r; } } if (b) put(b.e.pos.x, b.e.pos.y, b.e.pos.z, 'Engine'); } else if (n === 4 && !this.gate9 && this.train) put(this.prey.pos.x, this.prey.pos.y + 26, this.prey.pos.z, 'Box Nine'); else if (n === 4 && this.gate9) { const q = this.world(GATE.x, GATE.z, LEVEL.city + 60, _v); put(q.x, q.y, q.z, 'Gate'); }
  }
  rows() { return [...super.rows(), ['Gunships', `${this.ships} of 3`, this.ships * 900], ...(this.gate9 ? [['Box Nine, on time', this.hits ? `${this.hits} hits` : 'Not a scratch', Math.max(300, 1200 - this.hits * 300)]] : [])]; }
  keep() { return { ...super.keep(), kills: this.kills, met: [...this.met], ships: this.ships }; }
  release() { this.released = true; const c = this.tell.scenery?.()?.charter; super.release(); this.show?.release?.(); for (const p of this.pals) for (const f of p.list) { f.pilot = null; f.alive = false; } for (const f of [...this.wing ?? [], this.drover]) if (f?.alive) { f.alive = false; f.pilot = null; } this.train?.H?.stop?.(); const H = this.tell.scenery?.()?.heard; if (H) H.bigFight = 0; if (c?.gate && !this.gate9) c.gate(0); }
}
const _q9 = new THREE.Vector3(); void DEG; void UP;
