// "The Last Train Down", the forty-ninth: a storm on the pass, night into morning. The railwaymen have stopped work, taken a locomotive, and bring six hundred people down from High Halt. The line is theirs all the way: every lamp before the train is red,
// and a train stops at a red lamp. So he shoots the lamps out, one after another, before the train is there. Theirs come for it on rotors and on wings; at the lower mouth of the Great Bore they have pushed tank wagons on to the rails, and he has as long as the
// train is in the mountain to clear them. Then the snow comes off the walls: something is coming down the line behind it, with three lamps as high as a church, and whatever their searchlights hold it shoots at from ten kilometres.
// A lamp left burning costs time, and time is what lies between the two. The last coach is on the Harp by eleven seconds.
// `LastTrain` runs it; the train is src/bore-train.js on RAIL's line, the mountainside KEEPER's (src/keeper-slide.js), what is drawn here and nowhere else src/bore-look.js. No page in it: it runs in Node.
import * as THREE from 'three';
import { Deep, at, p2, me, foe, clamp, rnd } from './bore-kit.js';
import { Cars } from './bore-train.js';
import { LINE, BORE, HARP } from './areas/peaks-line.js';

const K0 = [-900, -3000], K = at('The Harp'), spot = (s, side = 0) => { const p = LINE.at(s, {}), c = Math.cos(p.heading), n = Math.sin(p.heading); return { x: p.x + c * side - K0[0], z: p.z - n * side - K0[1], y: p.y, h: p.heading }; };          // (metres from the goal, `side` metres to the right of whoever goes up the line)
const HALT = 39689, UPPER = BORE.to, LOWER = BORE.from, NORTH = HARP.to, SOUTH = HARP.from, TURN = 27400;          // (places along the line; TURN: where the searchlights begin, in the hanging glen behind the Harp)
// The lamps before the train, in the order he meets them: RAIL's signals. It stands before the first of them when he comes.
const LAMPS = [39390, 37651, 35911, 30488, 28428, 26369, 24309, 22250].map(s => ({ s, part: s > UPPER ? 0 : s > TURN ? 2 : 3 }));
const start = spot(HALT + 1100, 60), look0 = spot(39390, 0), mouth = spot(LOWER - 900, 500), mouth1 = spot(LOWER, 0), wall1 = spot(LOWER - 700, 700), wall2 = spot(LOWER - 3300, 0), wall3 = spot(TURN + 900, 500), harp0 = spot(TURN - 1500, 0), harp1 = spot((NORTH + SOUTH) / 2, 0);
const over = (q, up) => ({ x: q.x, z: q.z, y: q.y + up });
export const LASTTRAIN = {
  id: 'last-train-down', name: 'The Last Train Down', place: 'High Halt to the Harp', sky: 'blizzard', kind: 'escort', act: 5, area: 'peaks',
  blurb: 'Six hundred people, one locomotive, and every lamp is red.',
  medal: { name: 'The Last Train Down', text: 'Bring six hundred people down from High Halt.' },
  checkpoints: true,
  brief: ['a59Brief1', 'b59Brief2', 'v59Brief3'],
  expect: 'A train stops at a red lamp. Shoot the lamps out before it is there, one after another. Keep their aircraft off it. When the great one comes down the line behind it, every stop is time it does not have.',
  suits: { by: 'speed', text: 'A fast one is at the next lamp sooner, and back at the train as well.' },
  lives: 4, ranks: { S: 9000, A: 7600, B: 5600, easy: { S: 7600, A: 6400, B: 4600 }, hard: { S: 10400, A: 8600, B: 6000 } },
  whys: { train: 'The train was lost', caught: 'What came behind has caught the train' },
  hints: { train: 'Their aircraft come from the front: meet them before they are over it. Put the searchlights out first.', caught: 'Fly ahead of the train, not beside it. A lamp that is out before it comes costs nothing.', down: 'The walls are near in the snow. Stay over the line: it has lamps.' },
  bar: 'Behind it', barOnly: true, look: 'snow',
  words: { 'Red lamp': 'RED LAMP', 'Tank wagons': 'ON THE RAILS', 'Searchlight': 'LIGHT', 'The train': 'TRAIN', 'Fly past the windows': 'WINDOWS' },
  goal: { island: 'The Harp', reach: 12000 },
  start: { at: { ...over(start, 330), toward: look0 } },
  train: { hp: { easy: 1500, normal: 1200, hard: 1000 }, v: 66, dark: 82, coaches: 8, see: { easy: 2900, normal: 2500, hard: 2200 } },
  calls: { win: 'b59Win' },
  phases: [
    {
      goal: 'Put out the red lamps', plan: 'Put out the red lamps before the train', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Red lamps: the train will stop', say: 'b59Go' },
      tips: [{ at: 7, toast: 'Shoot the red lamp out' }],
      done: { toast: 'It is in the mountain. Be there first', say: 'b59In' }, rest: 0,
    },
    {
      goal: 'Clear the lower mouth', plan: 'Clear the rails where it comes out', mood: 'boss',
      objective: { type: 'job' }, at: { ...over(spot(UPPER + 300, -500), 700), toward: mouth1 },
      start: { toast: 'Tank wagons stand on the rails' },
      done: { toast: 'It is out, and it is quick', say: 'w59Out' }, rest: 0,
    },
    {
      goal: 'Lamps, down the wall', plan: 'Lamp after lamp, down the wall', mood: 'boss',
      objective: { type: 'job' }, at: { ...over(wall1, 500), toward: wall2 },
      start: { toast: 'All the lamps have gone red', say: 't59Red' },
      rest: 0,
    },
    {
      goal: 'Out with the searchlights', plan: 'Put out the searchlights that hold it', mood: 'boss',
      objective: { type: 'job' }, at: { ...over(wall3, 600), toward: harp0 },
      start: { toast: 'It shoots at what the lights hold', say: 'v59Lights' },
      rest: 0,
    },
    {
      goal: 'Over the Harp', plan: false, mood: 'boss',
      objective: { type: 'job' }, at: { ...over(spot(NORTH + 500, 700), 500), toward: harp1 },
      done: { toast: 'By eleven seconds', say: 'b59Eleven' }, rest: 0,
    },
    {
      goal: 'Fly past the windows', plan: 'And fly past the windows', mood: null,
      objective: { type: 'job' }, at: { ...over(spot(NORTH + 500, 700), 500), toward: harp1 },
    },
  ],
  plan: () => { const way = []; for (let i = 0; i <= 14; i++) way.push(p2(spot(HALT - (HALT - SOUTH) * i / 14))); return { centre: [900, -4200], span: 15500, aims: ['0.1', '1.0', '1.1', '2.1', '0.2'], lines: [
    [{ t: 0, side: 'friend', units: { shape: 'cargo', n: 1, name: 'The last train', at: way[0], to: way[2], h: 0 }, path: way, h: 120, draws: 8, look: { at: way[2], d: 1.2, yaw: -20, pitch: 34 } }, { t: 0.4, side: 'foe', ring: { at: p2(spot(LAMPS[0].s)), r: 220, name: 'Red lamps' } }, { t: 0.75, side: 'goal', ring: { at: p2(harp1), r: 700, name: 'The Harp' }, look: { at: way[9], d: 1.6, yaw: 0, pitch: 40 } }],
    [{ t: 0.05, side: 'foe', ring: { at: p2(mouth1), r: 300, name: 'The lower mouth' }, look: { at: p2(mouth1), d: 1.1, yaw: 30, pitch: 30 } }, { t: 0.45, ...me([way[0], way[4], p2(mouth1), way[9]], 1100) }],
    [{ t: 0.1, note: 'Behind it', at: way[0], h: 900, look: { at: way[4], d: 1.6, yaw: 160, pitch: 30 } }, { t: 0.5, ...foe('fighter', 2, 'For the train', [6500, -9000], p2(wall2), 2000) }],
  ] }; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), Q = {}, RED = { id: 'lamp', name: 'Lamp', many: 'lamps', tag: 'RED LAMP', armour: 1000, score: 0, radius: 13, aim: 0, burn: 0, blast: 0.2, chain: 0, chainHit: 0 };
const START = [HALT, UPPER - 200, LOWER - 260, TURN - 40, NORTH + 420, NORTH + 200];          // (where its front is when a part is taken up again)
const PUSH = LOWER - 1650, FAR = 2400;          // (metres behind the last coach: never further, or nobody would see its lamps)
const LIGHTS = [[26200, 620], [24600, -640], [23000, 560]];          // (searchlights: where along the line, metres to the side)
export class LastTrain extends Deep {
  constructor(...a) {
    super(...a); const w = this.was ?? {}, B = this.m.train; this.B = B; this.late = w.late ?? 0; this.out = w.out ?? 0; this.early = w.early ?? 0; this.lampS = LAMPS.map(l => ({ ...l, red: false, out: false, r: null })); this.wagons = []; this.guns = []; this.lights = []; this.helis = []; this.shells = []; this.gap = w.gap ?? FAR; this.great = null; this.look = null;
    const n = w.at ?? 0; this.T = new Cars(this, { s: START[n], dir: -1, v: n ? B.v : 0, kinds: ['loco', 'tender', ...Array(B.coaches).fill('coach')], ours: true, hp: this.pick(B.hp), name: 'The last train' }); this.T.want = n ? B.v : 0; if (w.hp) { this.T.hp = Math.max(w.hp, this.T.maxHp * 0.5); this._coaches(true); } this.T.onHurt = () => this._coaches();
    for (const l of this.lampS) if (l.part < n || l.s > START[n]) l.out = true;
  }
  get coaches() { return Math.ceil(this.T.hp / this.T.maxHp * this.B.coaches - 1e-6); }
  _coaches(quiet = false) { const n = this.coaches, T = this.T; if (n === this.co) return; const was = this.co ?? this.B.coaches; this.co = n; T.cars.forEach((c, i) => { if (i >= 2) c.lit = i - 2 < n; }); if (quiet || n >= was || n <= 0) return; this.tell.toast(n === 1 ? 'One coach still has its lamps' : `A coach is dark: ${n} left`, 'bad'); const c = T.cars[2 + n]; if (c) { this.world(c.x, c.z, c.y + 5, _v); this.C.groundBlast?.(_v, 0.5); } this.once(n > 4 ? 'b59Hit' : 'w59Hit', 7, 0.3, 6); }
  begin(n) {
    if (!this.laid) { this.laid = true; this._look(); import('./keeper-slide.js').then(m => { this.mountain = m.mountain; }, () => {}); this.stock = this.stand(Array.from({ length: 3 }, () => ({ kind: 'fuel', as: 'lamp', x: 0, z: 0, y: 900, even: true, k: { ...RED } }))); for (const r of this.stock) { r.l = null; this.hide(r); } }
    this.todo = []; this.sure = null; const lv = this.level;
    if (n === 0) { this.T.want = this.B.v; this.after3(2.5, () => this.tell.boom?.(this.T.pos, 0.9, 'trainFar')); this.todo.push({ t: 26, f: () => this._helis(HALT - 2600, 900, lv === 'easy' ? 1 : 2) }); }
    if (n === 1) this._block();
    if (n === 2) { this.todo.push({ t: 5, f: () => this._jets(lv === 'hard' ? 3 : 2, 'fighter', LOWER - 2600, 5200) }, { t: 34, f: () => this._helis(TURN + 1500, -900, 2) }); }
    if (n === 3) { this._searchlights(); this.todo.push({ t: 24, f: () => this._jets(2, lv === 'easy' ? 'drone' : 'fighter', NORTH - 300, 5600) }); }
    if (n === 4) { this._wash(); }
    if (n === 5) { this._wash(); this.T.want = 24; this.great = null; this.tell.scenery?.()?.changeSky?.(this.m.after ?? 'overcast', 22); }
  }
  _look() { if (this.tell.scenery?.() && globalThis.document?.body?.classList?.contains) import('./bore-look.js').then(L => { if (!this.over1) this.look = L.lineLook?.(this) ?? null; }, () => {}); }
  _wash() { for (const e of this.C.enemies) if (e.alive && !e.site && !e.ship) this.home(e, e.pos.x - this.T.pos.x || 1, e.pos.z - this.T.pos.z); for (const r of this.lights) if (!r.dead) this.hide(r); this.beams?.hide?.(); }
  _helis(s, side, n) { const q = spot(s, side), p = this.here(q.x, q.z, 0, _w), list = this.C.spawnHelis?.({ n, x: p.x, z: p.z, around: this.T.aims[1], ring: 330, hold: 6, high: 70 }) ?? []; for (const e of list) this.helis.push({ e, bite: 2 }); this.tell.toast(n > 1 ? 'Helicopters, for the train' : 'A helicopter, for the train', 'bad'); this.once('w59Heli', 5, 0.3, 6); }
  _jets(n, kind, s, far) { const q = spot(s, 0), h = LINE.at(s, Q).heading; const x = q.x - Math.sin(h + Math.PI) * far, z = q.z - Math.cos(h + Math.PI) * far; const l = this.come(n, kind, x, z, 900, { x: q.x, z: q.z }, { hold: 6, prey: this.T.aims[(Math.random() * 3) | 0] }); this.tell.toast(kind === 'drone' ? 'Drones, for the train' : 'Fighters, up the valley', 'bad'); this.once('v59Jets', 5, 0.4, 7); return l; }
  // the lower mouth: two tank wagons on the rails, a gun on each side
  _block() {
    const a = spot(LOWER - 150), b = spot(LOWER - 185), g = spot(LOWER - 330, 90), h = spot(LOWER - 420, -90), W = { id: 'wagon', name: 'Tank wagon', many: 'tank wagons', tag: 'WAGON', armour: 70, score: 200, radius: 17, aim: 5, burn: 9, blast: 1.8, chain: 0, chainHit: 0 }, G = { armour: 80, gunHit: this.pick({ easy: 1.6, normal: 2.2, hard: 2.8 }), flakHit: 5, flakEvery: 2.4 };
    this.wagons = this.stand([{ kind: 'fuel', as: 'wagon', x: a.x, z: a.z, y: a.y, h: a.h, k: W }, { kind: 'fuel', as: 'wagon', x: b.x, z: b.z, y: b.y, h: b.h, k: W }]); this.guns = this.stand([{ kind: 'gun', x: g.x, z: g.z, k: G }, { kind: 'gun', x: h.x, z: h.z, k: G }]); this.blocked = true; this.once('v59Block', 6, 1.5, 9);
    const P = this.stand([{ kind: 'fuel', as: 'wagon', x: g.x, z: g.z, y: LINE.at(PUSH, {}).y, k: { ...W, name: 'Shunting engine', tag: 'ENGINE', armour: 95 } }])[0]; P.s = PUSH; this.push = P; this.hide(P);
  }
  // ...and an engine with two more, up the line from below, while the train is still in the mountain
  _push(dt) { const P = this.push; if (!P || P.dead) return; if (P.hid) { if (this.pt < 15 || (this.pt < 30 && this.blocked)) return; this.hide(P, false); this.tell.toast('An engine, with two more of them', 'bad'); this.once('b59Push', 6, 0.3, 7); } P.v = P.s < LOWER - 210 ? 27 : 0; P.s = Math.min(LOWER - 210, P.s + P.v * dt); const q = LINE.at(P.s, Q), e = P.e; this.world(q.x, q.z, q.y + 6, e.pos); e.base = q.y; e.heading = q.heading; e.fwd.set(-Math.sin(q.heading), 0, -Math.cos(q.heading)); e.vel.copy(e.fwd).multiplyScalar(P.v); }
  _searchlights() {
    this.lights = this.stand(LIGHTS.map(([s, side], i) => { const q = spot(s, side), p = this.here(q.x, q.z, 0, _v), g = this.land(p.x, p.z); return { kind: 'radar', as: 'light', i, x: q.x, z: q.z, y: Math.max(g, 0) + 4, k: { id: 'light', name: 'Searchlight', many: 'searchlights', tag: 'LIGHT', armour: 45, score: 300, radius: 18, aim: 9, burn: 8, blast: 0.9 } }; }));
    this.beamAt = this.lights.map(r => r.e.pos.clone()); this.beam = this.lights.map(() => ({ h: 0, v: 0, out: false })); this.beams = this.tell.beams?.(3) ?? null;
  }
  // ---- the lamps: the next three red ones before the train have a place in the fight
  _lamps(dt, n) {
    const T = this.T, see = this.pick(this.B.see); for (const l of this.lampS) if (!l.red && !l.out && l.part <= n && T.s > l.s && T.s - l.s < see) { l.red = true; this.signal(l.s, 'red'); if (this.t > 2) { this.tell.beep?.(620, 0.2, 0.12); this.tell.toast('The next lamp goes red', 'bad'); } }          // (the Stationmaster's people throw them before it, one after another)
    const want = this.lampS.filter(l => l.red && l.part <= n && l.s < T.s).sort((a, b) => b.s - a.s).slice(0, 3);
    for (const r of this.stock) { if (r.l && !want.includes(r.l)) { r.l.r = null; r.l = null; this.hide(r); } }
    for (const l of want) { if (!l.r) { const r = this.stock.find(r => !r.l); if (!r) continue; r.l = l; l.r = r; this.hide(r, false); r.e.hp = r.e.maxHp = 1000; } const q = LINE.at(l.s, Q), c = Math.cos(q.heading), s = Math.sin(q.heading), e = l.r.e; this.world(q.x + c * 15, q.z - s * 15, q.y + 11, e.pos); l.up ??= Math.max(0, this.land(e.pos.x, e.pos.z) - q.y); e.pos.y += l.up; e.base = q.y + l.up; if (e.hp < 985) this._clear(l); }
    // where it has to stand: before the nearest red lamp, or the wagons
    let stop = null; for (const l of this.lampS) if (l.red && l.s < T.s && (stop == null || l.s > stop)) stop = l.s; if (this.blocked && (stop == null || LOWER - 60 > stop)) stop = LOWER + 30; T.stop = stop == null ? null : stop + 45;
    const stands = T.stop != null && T.v < 6 && T.want > 0 && Math.abs(T.s - T.stop) < 60; if (stands && !this.stood) { this.tell.toast(this.blocked && n === 1 ? 'The train waits in the mountain' : 'Red lamp: the train stands still', 'bad'); this.once(n < 2 ? 'b59Stands' : 'w59Stands', 6, 0, 6); } this.stood = stands; if (T.want > 0 && n < 4) this.late += Math.max(0, 1 - T.v / this.B.v) * dt;
  }
  signal(s, how) { this.thing('line')?.signal?.(s, how); }
  _clear(l) { const r = l.r; l.red = false; l.out = true; this.signal(l.s, 'out'); this.out++; if ((this.T.s - l.s) > 600) this.early++; _v.copy(r.e.pos); for (let i = 0; i < 12; i++) this.C._spawn?.('spark', _v, rnd(26), 6 + 20 * Math.random(), rnd(26), 0.7, 0.8, 0.2); this.tell.boom?.(_v, 0.8, 'lampStrike'); this.tell.beep?.(1180, 0.12, 0.12); r.l = null; l.r = null; this.hide(r); this.tell.toast('The lamp is out: line clear', 'good'); if (this.out === 1) this.once('b59First', 6, 0.4, 7); }

  // ---- what comes behind it: three lamps in the snow, and a gun that shoots at whatever is lit
  _behind(dt, n) {
    if (n < 2 || n > 4) { this.sure = null; return; } const T = this.T; if (!this.great) { this.great = { s: T.tail + this.gap, v: 0, t: 0, fire: 11 }; this.tell.boom?.(T.pos, 1, 'glacierFall'); } const G = this.great; G.t += dt;
    const go = this.pick({ easy: 50, normal: 56, hard: 60 }); G.s -= go * dt; this.gap = G.s - T.tail; if (this.gap > FAR) { this.gap = FAR; G.s = T.tail + FAR; } this.sure = n === 4 ? null : clamp(1 - (this.gap - 200) / (FAR - 200), 0, 1);
    if (this.gap < 900 && n < 4) this.once('w59Close', 7, 0, 5); if (this.gap < 200 && n < 4) { this.facts.failed = 'caught'; return; }
    if (n === 2) { if (this.pt > 9) this.once('v59What', 6, 0, 9); if (this.pt > 22) this.once('t59Behind', 6, 0, 9); if ((this.snowT = (this.snowT ?? 3) - dt) <= 0) { this.snowT = 6 + 5 * Math.random(); this._snowfall(); } return; }
    if (n !== 3) return; let lit = 0; for (const r of this.lights) if (!r.dead && r.on1) lit++; if ((G.fire -= dt) <= 0) { G.fire = this.pick({ easy: 13, normal: 10.5, hard: 8.5 }); this._shell(lit); }
  }
  // snow that the shaking brings off the walls beside the line
  _snowfall() { const A = this.air, s = this.T.s - rnd(900), side = (Math.random() < 0.5 ? -1 : 1) * (420 + 300 * Math.random()), a = spot(s, side * 1.7), b = spot(s, side * 0.7), p = this.here(a.x, a.z, 0, _v), q = this.here(b.x, b.z, 0, _w); if (this.far(p) > 6000) return; A?.slide?.(p.x, p.z, q.x, q.z, 150, 5.5); this.tell.boom?.(p, 0.8, 'snowFall'); }
  _shell(lit) { const T = this.T, G = this.great, hit = lit > 0, from = LINE.at(G.s, Q), c = T.cars[2 + ((Math.random() * this.B.coaches) | 0)], ahead = T.v * 4.2; const p = LINE.at(T.s - T.dir * c.off + T.dir * ahead, {}), w = hit ? 26 + 30 * Math.random() : 210 + 160 * Math.random(), a = Math.random() * 6.28; this.shells.push({ t: 0, long: 4.2, hit, ax: from.x, ay: from.y + 60, az: from.z, bx: p.x + Math.cos(a) * w, by: p.y, bz: p.z + Math.sin(a) * w, id: T.s }); this.tell.boom?.(this.world(from.x, from.z, from.y, _v), 1, 'bigBoom'); if (hit) this.tell.beep?.(300, 0.35, 0.1); }
  _shells(dt) {
    for (let i = this.shells.length - 1; i >= 0; i--) { const q = this.shells[i]; q.t += dt; const u = Math.min(1, q.t / q.long); q.x = q.ax + (q.bx - q.ax) * u; q.z = q.az + (q.bz - q.az) * u; q.y = q.ay + (q.by - q.ay) * u + 900 * 4 * u * (1 - u); if (u < 1) continue; this.shells.splice(i, 1); const p = this.world(q.bx, q.bz, 0, _v); p.y = this.land(p.x, p.z) + 4; if (Math.abs(p.y - q.by) < 60 && q.hit) p.y = q.by; this.C.groundBlast?.(p, 3); this.tell.boom?.(p, 1, 'fuelBlast'); this.air?.breath?.(p.x, p.y, p.z, 90); this.C.hurtNear?.(p, 90);
      if (this.far(p) < 170 && Math.abs(this.C.player.pos.y - p.y) < 170 && !this.C.player.dead) this.C._hurt?.(18, 'shell'); if (q.hit && this.phase < 4) { this.T.hurt(this.T.maxHp * this.pick({ easy: 0.06, normal: 0.09, hard: 0.11 })); this.once('b59Shell', 6, 0.5, 6); } }
  }
  // The searchlights: each looks for the train, and holds it while it can see it
  _beams(dt) {
    const T = this.T; this.lights.forEach((r, i) => { const L = this.beam[i], e = r.e; if (r.dead || r.hid) { L.out = true; r.on1 = false; return; } const c = T.cars[3 + i * 2] ?? T.cars[2]; this.world(c.x, c.z, c.y + 4, _v); const dx = _v.x - e.pos.x, dy = _v.y - e.pos.y, dz = _v.z - e.pos.z, d = Math.hypot(dx, dz), near = d < 2700; const h = near ? Math.atan2(-dx, -dz) : e.heading + Math.sin(this.t * 0.5 + i) * 0.7, v = near ? Math.atan2(dy, d) : -0.1, dh = Math.atan2(Math.sin(h - L.h), Math.cos(h - L.h)); L.h += clamp(dh, -0.5 * dt, 0.5 * dt); L.v += clamp(v - L.v, -0.4 * dt, 0.4 * dt); r.on1 = near && Math.abs(dh) < 0.09; this.beamAt[i].copy(e.pos).y += 3; });
    this.beams ??= this.tell.beams?.(3) ?? null; this.beams?.lay?.(this.beamAt, this.beam, this.lights.some(r => r.on1));
  }

  step(dt, n) {
    const f = this.facts, T = this.T, C = this.C;
    for (let i = this.todo.length - 1; i >= 0; i--) if (this.pt > this.todo[i].t) this.todo.splice(i, 1)[0].f();
    this._lamps(dt, n); T.hid = T.s < UPPER - 60 && T.tail > LOWER + 60 && T.s > LOWER + 60; if (n < 4) T.want = T.s < UPPER && T.s > LOWER + 700 ? this.B.dark : this.B.v; T.update(dt); this._behind(dt, n); this._shells(dt); if (n === 3) this._beams(dt);
    // the helicopters' guns, at whatever of it they are over
    for (const h of this.helis) if (h.e.alive && h.e.mood !== 'home' && !T.hid && (h.bite -= dt) <= 0) { h.bite = 1.4; const a = T.aims[(Math.random() * 3) | 0], d = a.pos.distanceTo(h.e.pos); if (d < 900) { T.hurt(this.pick({ easy: 7, normal: 10, hard: 13 }) * (C.player.dead ? 0.3 : 1)); this.shoot(h.e.pos, a, 0, 9); _w.copy(a.pos); _w.x += rnd(14); _w.z += rnd(14); C._spawn?.('spark', _w, rnd(12), 9, rnd(12), 0.5, 0.7, 0.2); } }
    if (T.hp <= 0) { this.world(T.cars[2].x, T.cars[2].z, T.cars[2].y + 5, _v); C.groundBlast?.(_v, 2.2); f.failed = 'train'; return; }
    f.total = this.B.coaches; f.done = this.coaches;
    if (n === 0) { f.far = Math.max(0, T.s - UPPER); f.complete = T.s < UPPER - 120; if (this.pt > 16) this.once('w59People', 4, 0, 8); if (this.pt > 34) this.once('b59Winters', 4, 0, 9); }
    else if (n === 1) { const left = this.fallen(this.wagons, () => { this.tell.boom?.(_v, 0.8, 'fuelBlast'); }); this.fallen(this.guns); this._push(dt); const more = this.push && !this.push.dead ? (this.fallen([this.push], () => { this.tell.boom?.(_v, 0.9, 'fuelBlast'); }), !this.push.dead) : false; this.blocked = left > 0 || more && !this.push.hid; f.total = this.wagons.length + 1; f.done = f.total - left - (more ? 1 : 0); f.complete = !left && !more && T.s < LOWER - 220; if (!left && !more) { this.once('w59Clear', 6, 0.4, 6); } if (this.pt > 20) this.once('b59Bore', 4, 0, 9); }
    else if (n === 2) { f.far = Math.max(0, T.s - TURN); f.complete = T.s < TURN; }
    else if (n === 3) { const left = this.fallen(this.lights, () => { this.tell.boom?.(_v, 0.7, 'lampStrike'); }); if (this.lights.length && !left) this.once('v59Dark', 6, 0.4, 8); f.far = Math.max(0, T.s - NORTH); f.complete = T.s < NORTH - 20; }
    else if (n === 4) { f.far = Math.max(0, T.tail - NORTH); if (!this.fell && T.tail < NORTH - 30) this._fall(); f.complete = !!this.fell && this.pt > 4 && T.s < NORTH - 900; }
    else { T.want = 26; const near = !C.player.dead && C.player.pos.distanceTo(T.aims[1].pos) < 300; if (near && !this.waved) { this.waved = true; this.tell.toast('Six hundred hands', 'good'); this.tell.boom?.(T.pos, 0.9, 'shipHorn'); this.once('w59Hands', 7, 0, 8); } if (this.pt > 5) this.once('b59Book', 6, 0, 10); f.left = Math.max(0, 26 - this.pt); f.complete = this.pt > (this.waved ? 15 : 26); }
    this.look?.step?.(dt);
  }
  // The first great shell that is meant to hit: the wall over the line comes down, and the last coach is out on the Harp
  _fall() {
    this.fell = true; const q = spot(NORTH + 210, 260), p = this.here(q.x, q.z, 0, new THREE.Vector3()), G = LINE.at(this.great?.s ?? NORTH + 3000, {}), L = this.here(spot(NORTH + 120).x, spot(NORTH + 120).z, 0, new THREE.Vector3()); p.y = this.land(p.x, p.z); this.tell.boom?.(p, 1, 'glacierFall');
    if (this.mountain) { const o = this.world(G.x, G.z, G.y + 60, new THREE.Vector3()); this.mountain(p.x, p.z, { from: [o.x, o.y, o.z], wide: 300, wait: 0, hurts: true }); } else { this.C.groundBlast?.(p, 5); this.air?.slide?.(p.x, p.z, L.x, L.z, 260, 5); for (let i = 0; i < 6; i++) this.after3(1 + i * 0.5, () => { _v.set(L.x + rnd(130), 0, L.z + rnd(130)); _v.y = this.land(_v.x, _v.z) + 4; this.C.groundBlast?.(_v, 1.4); }); }
    const B = this.tell.boss?.(); if (B?.glimpse) { const e = spot(NORTH - 760, -330), eye = this.here(e.x, e.z, e.y + 90, new THREE.Vector3()), m = spot(NORTH - 40), at1 = this.here(m.x, m.z, m.y + 40, new THREE.Vector3()); B.glimpse({ s: 6.5, eye, at: at1, fov: 48 }); }
  }
  glow(S1, cam) {
    this.T.glow(S1, cam); const blink = 0.75 + 0.25 * Math.sin(this.t * 7); for (const l of this.lampS) { if (l.s > this.T.s + 400) continue; const q = LINE.at(l.s, Q), c = Math.cos(q.heading), s = Math.sin(q.heading); this.world(q.x + c * 15, q.z - s * 15, q.y + 11 + (l.up ?? 0), _u); const d = _u.distanceTo(cam); if (d > 9000 || !l.red) continue; const z = Math.max(2.6, d * 0.0062); S1.add(_u, z, 26 * blink, 1.6, 0.9, 0, 0, 0); S1.add(_u, z * 0.4, 30, 16, 12, 0, 0, 0); }
    if (this.great && this.phase < 5) { const q = LINE.at(this.great.s, Q); if (this.great.s < UPPER - 40 && this.great.s > LOWER) { /* in the mountain */ } else for (const [x, y] of [[-26, 38], [26, 38], [0, 84]]) { const c = Math.cos(q.heading), s = Math.sin(q.heading); this.world(q.x + c * x, q.z - s * x, q.y + y, _u); const d = _u.distanceTo(cam); S1.add(_u, Math.max(9, d * 0.007), 30, 27, 21, 0, 0, 0); } }
    for (const q of this.shells) if (q.x != null) { this.world(q.x, q.z, q.y, _u); const d = _u.distanceTo(cam); S1.add(_u, Math.max(6, d * 0.006), 34, 17, 6, 0, 0, 0); }
    for (const r of this.lights) if (!r.dead && !r.hid) { _u.copy(r.e.pos).y += 3; const d = _u.distanceTo(cam); S1.add(_u, Math.max(4, d * 0.005), 24, 25, 28, 0, 0, 0); }
  }
  points(put, n) {
    for (const r of this.stock ?? []) if (r.l) put(r.e.pos.x, r.e.pos.y, r.e.pos.z, 'Red lamp'); if (n === 1) for (const r of this.wagons) if (!r.dead) { put(r.e.pos.x, r.e.pos.y, r.e.pos.z, 'Tank wagons'); break; } if (n === 1 && this.push && !this.push.dead && !this.push.hid) put(this.push.e.pos.x, this.push.e.pos.y, this.push.e.pos.z, 'Tank wagons'); if (n === 3) for (const r of this.lights) if (!r.dead) put(r.e.pos.x, r.e.pos.y, r.e.pos.z, 'Searchlight');
    const p = this.T.pos; if (!this.T.hid) put(p.x, p.y + 16, p.z, n === 5 && !this.waved ? 'Fly past the windows' : 'The train');
  }
  has(f) { return this.T.aims.includes(f); } shot() { if (this.phase < 4) this.once('w59Fire', 5, 0, 6); }
  mine(e) { return this.own.some(r => r.e === e); }
  rows() { const n = Math.max(0, this.coaches), out = [['Coaches with their lamps lit', `${n} of ${this.B.coaches}`, n * 350]]; if (this.out) out.push(['Red lamps put out', String(this.out), this.out * 150]); const l = Math.round(this.late); if (this.fell) out.push(['Time lost at red lamps', `${l} s`, Math.max(0, 1500 - 25 * l)]); if (this.waved) out.push(['Flown past the windows', 'Yes', 500]); return [...out, ...this.mercy()]; }
  keep() { return { ...super.keep(), at: Math.max(0, this.phase), hp: this.T.hp, late: this.late, out: this.out, early: this.early, gap: clamp(this.gap, 1500, FAR) }; }
  again() { const p = this.m.phases[Math.max(0, this.phase)], s = this.T.s; if (this.phase < 0) return false; const q = spot(Math.min(LINE.length - 10, s + 500), 0), t = spot(s - 900, 0), g = this.here(q.x, q.z, 0, _v); void p; this.tell.setOff(g.x, Math.max(q.y + 520, this.land(g.x, g.z) + 300), g.z, t.x - q.x, t.z - q.z); return true; }
  tellTest() { const T = this.T; return `train ${Math.round(T.s)} v ${Math.round(T.v)} hp ${Math.round(T.hp)} stop ${T.stop == null ? '-' : Math.round(T.stop)} gap ${Math.round(this.gap)} late ${Math.round(this.late)}`; }
  release() { super.release(); this.over1 = true; this.T.remove(); this.beams?.hide?.(); this.look?.remove?.(); this.look = null; }
}
