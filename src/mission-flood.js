// "The Flood", the forty-sixth: one charge lay where nobody could see it, and the Third Step goes all the same. A wall of water runs down the Ladder, and he flies before it. While the dam still weeps he wakes Overwater, low over the roofs with the
// burner lit; then it breaks before his eyes, and from there on it is behind him all the time: he opens the sluices of the lower two by shooting down their counterweights, so that their lakes have room for it; and in the gorge five lorries stand
// before the Charter's barriers. A mistake costs him his lead and the wave grows; it does not cost him the mission, unless it takes the lorries.
// `Flood46` runs it. No page in it: it runs in Node. The water as numbers and as it is seen: src/flood.js; walls, weights, lakes: src/areas/peaks-dams*.js.
import * as THREE from 'three';
import { game } from './game.js';
import { High, at, p2, me, clamp, Road, smooth } from './peak-kit.js';
import { damOf, outOf, weightAt, floodLine } from './areas/peaks-dams-plan.js';
import { WAYS } from './areas/peaks-roads.js';
import { Flood } from './flood.js';
import { Rides } from './rides.js';
import { wantBehind } from './behind.js';
import { SFX } from './sounds.js';

const S = at('Second Step'), q2 = (x, z) => p2(S(x, z)), W2 = [0, 1, 2].map(i => weightAt(damOf(2), i)), W1 = [0, 1, 2].map(i => weightAt(damOf(1), i));
export const HOMES = [[8790, -300], [9010, -120], [8850, 60]];          // (the three quarters of Overwater he has to be heard over)
const ROAD = [...WAYS.ladder].reverse();          // the gorge road as it lies on the land (peaks-roads.js: TOWNS'), from Dynamo Hall down
export const FLOOD = {
  id: 'the-flood', name: 'The Flood', place: 'The Ladder', sky: 'cloudburst', hour: 'Dusk, rain', kind: 'rescue', act: 5, area: 'peaks',
  blurb: 'The Third Step breaks, and he flies before the water.',
  medal: { name: 'The Flood', text: 'Bring the lorries out before the water.' },
  checkpoints: true, bar: 'Water', barOnly: true, words: { 'The water': 'WATER', Counterweight: 'WEIGHT', Overwater: 'WAKE THEM', 'Dynamo Hall': 'WAKE THEM', Barrier: 'BARRIER', Helicopter: 'HELI', 'The lorries': 'LORRIES' },
  brief: ['a56Brief1', 'v56Brief2', 'a56Brief3'],
  expect: 'Low over the roofs of Overwater with the burner lit, until they wake. Then it breaks, and you fly. At each of the lower dams shoot down the three red counterweights: open gates make the wave smaller. In the gorge clear the barriers for the lorries.',
  suits: { by: 'speed', text: 'One that is fast, and carries many missiles.' },
  lives: 4, leaks: 3, par: 320, ranks: { S: 11300, A: 9700, B: 7000, easy: { S: 8300, A: 7200, B: 5000 }, hard: { S: 13000, A: 11200, B: 8000 } },
  through: { one: 'A lorry', many: 'lorries', did: 'is lost', row: 'Lorries lost', why: 'The water took the lorries' },
  hints: { leak: 'The lorries stop at every barrier. Go ahead of them and have the next one open before they come to it.', down: 'The water is as high as a church tower and throws its spray higher. Keep a kilometre before it, or stay above it.' },
  goal: { island: 'Second Step', reach: 3000 },
  start: { at: { ...S(9440, 3900), y: 1540, toward: S(8960, 0) } },
  calls: { leak: ['d56Lost', null], win: 'a56Win' },
  phases: [
    {
      goal: 'Wake Overwater', plan: 'Wake Overwater, low over the roofs, with the burner', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Low over the roofs, burner lit', say: 'a56Go' },
      done: { toast: 'The Third Step is gone', kind: 'bad', say: 'a56Gone' }, rest: 0,
    },
    {
      goal: 'Open the Second Step', plan: 'Shoot down the counterweights of the Second Step', mood: 'boss',
      objective: { type: 'job' }, at: { ...S(9100, 1500), y: 1560, toward: S(9560, 4000) },
      start: { toast: 'Fly! The water is behind you' },
      tips: [{ at: 7, toast: 'The red weights on the next dam' }],
      done: { toast: 'It is over the Second Step', say: 'a56Over2' }, rest: 0,
    },
    {
      goal: 'Open the First Step', plan: 'The same at the First Step, under fire', mood: 'boss',
      objective: { type: 'job' }, at: { ...S(9760, 6300), y: 1380, toward: S(8800, 8500) },
      start: { toast: 'Three more weights on the last dam' },
      done: { toast: 'It is over the First Step', say: 'a56Over1' }, rest: 0,
    },
    {
      goal: 'Clear the gorge road', plan: 'Break the barriers before the lorries', mood: 'boss',
      objective: { type: 'job' }, at: { ...S(7900, 11500), y: 1180, toward: S(7000, 12900) },
      start: { toast: 'Break the barriers for the lorries', say: 'd56Road' },
      done: { toast: 'The lorries are out of the gorge' },
    },
  ],
  plan: () => ({ centre: [-3000, 5600], span: 23500, aims: ['0.0', '1.0', '1.1', '2.0'], lines: [
    [{ t: 0, side: 'goal', ring: { at: q2(8900, -120), r: 420, name: 'Overwater' }, look: { at: q2(8980, -700), d: 0.62, yaw: 0, pitch: 46 } }, { t: 0.15, ...me([q2(9440, 3900), q2(8900, 100)], 1400) }, { t: 0.5, note: 'The water', at: q2(9050, -900), h: 80, storm: { kind: 'surge', at: q2(9050, -900), r: 3000, along: COMES.map(p => [p[0] - 9050, p[1] + 900]) } }],
    [{ t: 0, side: 'goal', ring: { at: q2(9600, 4600), r: 380, name: 'Second Step' }, look: { at: q2(9560, 4700), d: 0.62, yaw: -7, pitch: 46 } }, { t: 0.5, side: 'goal', ring: { at: q2(8400, 10200), r: 380, name: 'First Step' } }],
    [{ t: 0, side: 'friend', units: { shape: 'cargo', n: 5, name: 'The lorries', at: q2(6700, 13400), to: q2(6100, 14300), h: 30 }, path: ROAD.filter((p, i) => i % 16 === 0 && i > 40 && i < 170).map(p => q2(...p)), h: 30, look: { at: q2(5600, 14600), d: 1.2, yaw: 60, pitch: 32 } }],
  ] }),
};

// (which way the water will come, for the table: from the Third Step down through both lakes)
const COMES = [[9230, -1650], [9050, -600], [8980, 300], [9000, 1200], [9180, 2300], [9400, 3200], [9560, 4000], [9600, 4500], [9660, 4900], [9790, 5800], [9640, 6700], [9300, 7500], [8800, 8500], [8480, 9500], [8420, 10140], [8330, 10500], [8050, 11100], [7600, 11900], [6900, 13000]];
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), BREAK = { easy: 62, normal: 50, hard: 42 }, REACH = { 1: { easy: 104, normal: 86, hard: 74 }, 2: { easy: 96, normal: 80, hard: 68 } }, BARS = [3390, 4290, 5190, 6040], OUT = 6690, FROM = 2760, OPEN = 1.5;          // (seconds: until it breaks by itself; until the water is at the next wall. Metres along the gorge road: the barriers, where the lorries are out, where the first of them starts; how much faster they drive once nothing bars the road)
export class Flood46 extends High {
  constructor(...a) {
    super(...a); const w = this.was; this.awake = w?.awake ?? [0, 0, 0]; this.gates = w?.gates ?? [0, 0, 0, 0, 0, 0]; this.hall = w?.hall ?? 0; this.saved = w?.saved ?? 0; this.wet = w?.wet ?? 0; this.weights = []; this.lorries = []; this.bars = []; this.helis = []; this.sent = 0; this.sure = null; this.word = null; this.high = false; this.groan = 4; this.puffT = 0; this.cap = null;
    this.water = null; this.road = new Road(ROAD.map(p => q2(...p))); this.rides = new Rides(this); this.rides.cloud = 0; wantBehind('act3')?.catch?.(() => {});
  }
  get dams() { return this.thing('dams'); }
  // the line it runs along: the country's own if there is a page, else worked out here
  line() { return this.dams?.line ?? floodLine((x, z) => { const p = this.world(x, z, 0, _v); return this.land(p.x, p.z); }); }
  // (taken up again from a checkpoint, the part before it is told once more for a moment, while everybody gets ready: that one is over)
  begin(n, run) {
    this.idle = !!run?.resumed && !run.st; if (this.idle) return; const F = this.water ??= new Flood(this.line()), D = this.dams, L = F.L; this.line0 = L; if (!this.heard0) { this.heard0 = true; const sc = this.tell.scenery?.(); if (sc && !sc.heard && Object.isExtensible(sc)) sc.heard = {}; }
    if (n > 0 && !F.on) { D?.breach?.(); if (D) { D.since = Math.max(D.since, 12); D.sink(3, 118, 90); } F.start([0, 900, L.dam[2] + 260, L.dam[1] + 160][n], [0, 84, 60, 52][n]); F.much = 1; this.gates.forEach((g, i) => { if (g && i < 3 * (n - 1)) { D?.weight(i); } }); }          // (taken up again: it has long been gone)
    // (he has seen it go; and as the picture is his again he is a kilometre before it, his nose down the valley)
    if (n === 1 && this.gone || n > 1 && this.shown9) { this.shown9 = false; const q = F.at(F.s + [0, 980, 1500, 1500][n], {}), p = this.world(q.x, q.z, 0, _v); this.tell.setOff?.(p.x, q.y + 215, p.z, q.dx, q.dz); }
    if (n === 0) D?.reset?.(); if (n === 1) this._weigh(W2, 0); if (n === 2) this._weigh(W1, 3); if (n === 3) this._gorge(); if (n > 0) F.want = this._pace(n);
  }
  // ---- how fast it comes: so that it is at the next wall in so many seconds; faster when nothing is left to be done before it
  _pace(n) { const F = this.water, L = F.L, to = n === 1 ? L.dam[2] : L.dam[1]; return clamp((to - F.s) / Math.max(4, this.pick(REACH[n] ?? REACH[2]) - this.pt), 48, 190); }
  _run(dt, n) {
    const F = this.water, P = this.C.player, L = F.L; if (!F.on) return; const m = this.map(P.pos), q = F.near(m.x, m.z, this._q ??= {}); this.lead = q.s - F.s; this._behind(P);
    if (n === 1 || n === 2) { const done = this.weights.every(r => r.dead), to = n === 1 ? L.dam[2] : L.dam[1]; F.want = this._pace(n); if (done) F.want = Math.max(F.want, 150); if (F.s > to - 900) F.want = Math.max(F.want, 95); F.to = n === 1 ? 86 - 24 * clamp(F.s / 6000, 0, 1) : 64 - 4 * this._open(0); }
    if (n === 3) { const last = this._last(), far = last == null ? 2500 : last - F.s, v = this.pick({ easy: 50, normal: 58, hard: 68 }) - 1.6 * this._open(3); F.want = far > 2400 ? v * 1.8 : far > 1100 ? v * 1.25 : far < 420 && this.lorries.some(r => !r.dead && !r.safe && r.now > 28) ? 33 : far < 800 ? v * this.pick({ easy: 0.45, normal: 0.55, hard: 0.8 }) : v; if (last != null && this.bars.length && this.bars.every(b => b.open)) F.want = clamp(OPEN * this.pick({ easy: 34, normal: 36, hard: 38 }) + (far - this.pick({ easy: 650, normal: 480, hard: 380 })) * 0.07, 24, 112); if (this.pinned && far < 700) F.want = Math.min(F.want, this.pick({ easy: 20, normal: 23, hard: 27 })); if (this.out) F.want = 120; F.to = 72 - 4 * this._open(3) - 2 * this._open(0) - 30 * clamp((F.s - 19300) / 2600, 0, 1); }
    // (the road is open: it comes up behind the last of them and stays there, close, all the way to the gorge's mouth)
    if (P.dead) F.want *= 0.35; if (game.boss?.film) F.want = Math.min(F.want, 78); F.update(dt); if (this.dams) { this.dams.flooded = F.s > L.dam[2] + 700 ? 3 : F.s > 3300 ? 2 : 1; this.dams.flood?.show(F); this.dams.wetTo?.(F); } this._feel(dt, m, q);
  }
  // how far it is behind him, in seconds as it runs, all the time beside a bar that fills as it comes: `sure`, `word`
  _behind(P) {
    const F = this.water, v = Math.max(45, F.v), t = this.lead / v, tell = t > 99 ? 99 : Math.max(0, Math.round(t)); this.sure = P.dead ? 0 : clamp(1 - t / 45, 0.02, 1); this.high = t < 9; const w = this.lead < -60 ? 'Over the water' : `Water ${tell} s`; if (w !== this.word) this.word = w; if (t < 6 && this.lead > -60 && (this.warnT ?? -9) < this.t - 7) { this.warnT = this.t; this.tell.beep?.(620, 0.12, 0.1); this.tell.beep?.(620, 0.12, 0.1); }
  }
  _open(i) { return this.gates[i] + this.gates[i + 1] + this.gates[i + 2]; }
  // ---- what he feels of it: its thunder, the trembling, the wind and the leaves before it; and what it does to whoever it reaches
  _feel(dt, m, q) {
    const F = this.water, C = this.C, P = C.player, f = F.at(F.s, this._a ??= {}), crest = f.y + F.high, d = Math.hypot(Math.max(0, Math.abs(this.lead) - 30), Math.max(0, P.pos.y - crest)), k = clamp(1 - d / 5200, 0, 1); this.near = d;
    const H = this.tell.scenery?.()?.heard; if (H) H.flood = k * k * 0.95 + 0.05; if (k > 0.55 && (this.shakeT = (this.shakeT ?? 0) - dt) <= 0) { this.shakeT = 0.5; game.rig?.hit?.(0.055 * (k - 0.5) * (P.pos.y < crest + 160 ? 1 : 0.4)); }
    if (!P.dead && d < 1500 && this.lead > -200 && (this.puffT -= dt) <= 0) { this.puffT = 0.07; _v.copy(P.pos).addScaledVector(P.fwd, 60 + 120 * Math.random()); _v.x += (Math.random() - 0.5) * 80; _v.y += (Math.random() - 0.5) * 36; _v.z += (Math.random() - 0.5) * 80; C._spawn?.('foam', _v, f.dx * (F.v + 20), 3, f.dz * (F.v + 20), 0.8, 0.5, 1.6); }
    if (P.dead || P.invuln > 0) return; const top = F.top(m.x, m.z); if (P.pos.y > top + 3) return; if ((this.hitT ?? -9) > this.t - 1.1) return;
    this.hitT = this.t; this.wet++; C._hurt?.(this.pick({ easy: 22, normal: 34, hard: 46 }), 'water'); game.rig?.hit?.(0.12); this.tell.toast('Out of the water! Climb!', 'bad'); this.once('w56Look', 5, 0.4, 6); const fl = game.flight; if (fl?.pos) { fl.pos.y = Math.max(fl.pos.y, top + 26); if (fl.vel) fl.vel.y = Math.max(fl.vel.y, 60); } for (let i = 0; i < 12; i++) { _v.copy(P.pos); C._spawn?.('foam', _v, (Math.random() - 0.5) * 60, 30 * Math.random(), (Math.random() - 0.5) * 60, 1.2, 3, 16); }
  }
  // ---- before it breaks: the wall groans, water comes through it; he wakes the three quarters
  _wake(dt) {
    const f = this.facts, P = this.C.player, D = this.dams, t = this.pt, T0 = this.pick(BREAK), k = clamp(t / T0, 0, 1); if (this.goneT == null) D?.crack?.(0.1 + 0.6 * k); f.total = 3; let n = 0;
    HOMES.forEach(([x, z], i) => {
      if (this.awake[i]) { n++; return; } const p = this.world(x, z, 0, _v), up = P.pos.y - this.land(p.x, p.z), d = this.far(p); if (P.dead || d > 250 || up > 240) return; const loud = (this.tell.boost?.() ?? 0) > 0.25 || up < 85; if (!loud) { if ((this.loudT ?? -9) < this.t - 6) { this.loudT = this.t; this.tell.toast('Louder: light the burner', 'bad'); } return; }
      this.awake[i] = 1; n++; this.tell.beep?.(880, 0.08, 0.08); this.tell.toast(n < 3 ? 'Lights go on down there' : 'Overwater is awake', 'good'); this.thing('overwater')?.lamps?.(0.4 + 0.6 * n / 3); if (n === 1) this.once('d56First', 5, 0.3, 7); if (n === 3) { this.once('d56Awake', 6, 0.2, 7); if (SFX.valleySiren) this.tell.boom?.(this.world(8900, 60, 1310, _w), 0.7, 'valleySiren'); }
    }); f.done = n; f.left = Math.max(0, T0 - t);
    if ((this.groan -= dt) <= 0) { this.groan = 7 - 4 * k; const p = this.world(9200, -1800, 1440, _w); if (SFX.damGroan) this.tell.boom?.(p, 0.5 + 0.5 * k, 'damGroan'); if (this.far(p) < 3000) game.rig?.hit?.(0.02 + 0.03 * k); }
    if (t > 11) this.once('w56Weep', 5, 0, 8); if (t > T0 - 6 || this.allT != null && t > this.allT + 3) this.once('v56Stop', 7, 0, 5); if (n < 2 && t > T0 * 0.5) this.once('a56Lower', 5, 0, 6);
    // it goes: the picture is taken from below, close before the wall. For a second and a half there is nothing but cracks and thin water; then all of it comes
    if (this.goneT == null && (t >= T0 || n === 3 && t > (this.allT ??= t) + 7)) { this.goneT = t; this.film9 = game.boss?.glimpse?.({ s: 8.2, eye: this.world(9106, -1330, 1352, new THREE.Vector3()), at: this.world(9190, -1800, 1432, new THREE.Vector3()), fov: 47 }) ?? false; D?.crack?.(1); const p = this.world(9200, -1800, 1420, _w); this.tell.boom?.(p, 1, SFX.damGroan ? 'damGroan' : 'bigBoom'); }
    if (this.goneT != null && !this.gone && t > this.goneT + 1.6) { this.gone = true; D?.breach?.(); const p = this.world(9200, -1800, 1420, _w); this.tell.boom?.(p, 1, SFX.damBreak ? 'damBreak' : 'bigBoom'); game.rig?.hit?.(0.11); }
    if (this.gone && !this.water.on && t > this.goneT + 2.7) { this.water.start(24, 84); this.water.want = this.water.v = 46; }
    if (this.goneT != null) { this.water.want = 58; const e = this.film9 && game.boss?.film?.eye; if (e) { const k = smooth(2.2, 8.2, t - this.goneT); this.world(9106 - 36 * k, -1330 + 330 * k, 1352 + 100 * k, e); } f.complete = this.water.on && (this.film9 ? !game.boss?.film || t > this.goneT + 10 : t > this.goneT + 5); f.left = undefined; }
  }
  // (low over the houses with the burner lit he has a wall of 220 metres before him, seven seconds on: whoever still flies at it is lifted over its crest, gently)
  _over(dt) {
    const P = this.C.player, f = this.C.flight ?? game.flight, m = this.map(P.pos); if (P.dead || !f?._turnWorld || m.z < -1850 || m.z > 100 || Math.abs(m.x - 9150) > 520 || P.pos.y > 1590) return; const w = f.forward; if (w.z > -0.25) return; const d = Math.max(60, m.z + 1800), t = d / Math.max(80, f.speed * -w.z); if (t > 5.2) return;
    const l = Math.hypot(w.x, w.z) || 1, want = Math.min(0.85, Math.atan2(1600 - P.pos.y, d)), have = Math.asin(clamp(w.y, -1, 1)); if (have >= want) return; _w.set(-w.z / l, 0, w.x / l); f._turnWorld(_w, Math.min(1.15 * dt, want - have)); f._read?.();
  }
  // ---- the counterweights: two chains, forty tons, and under each gate a river
  _weigh(list, i0) {
    this.i0 = i0; this.weights = this.stand(list.map((w, i) => ({ kind: 'fuel', as: 'weight', i: i0 + i, ...S(w.x, w.z), y: w.y, even: true, k: { id: 'weight', name: 'Counterweight', many: 'counterweights', tag: 'WEIGHT', armour: this.pick({ easy: 46, normal: 64, hard: 86 }), radius: 14, size: 1.25, aim: 0, burn: 0, blast: 0.5, chain: 0, score: 0 } })));
    if (i0) { this.guns = this.stand([[8040, 10560], [8700, 10520]].map(([x, z]) => ({ kind: 'gun', ...S(x, z), k: { armour: 80, gunHit: 2, gunRange: 1700, flakHit: 5, flakEvery: 2.2, flakRange: 3000 } }))); }
  }
  _sluices(dt, n) {
    const f = this.facts, F = this.water, L = F.L, to = n === 1 ? L.dam[2] : L.dam[1], dam = n === 1 ? 2 : 1; const left = this.fallen(this.weights, r => { this.gates[r.i] = 1; this.dams?.weight(r.i); const p = _v.copy(r.e.pos); if (SFX.weightFall) this.tell.boom?.(p, 1, 'weightFall'); this.after3(2.2, () => { if (SFX.sluiceOpen) this.tell.boom?.(p, 1, 'sluiceOpen'); }); const k = this._open(this.i0); this.dams?.sink(dam, 9 * k, 14); this.tell.toast(k < 3 ? `A gate is open: ${k} of 3` : 'All three gates are open', 'good'); if (k === 1) this.once(n === 1 ? 'a56Room' : 'a56Room2', 6, 0.5, 8); if (k === 3) this.once(n === 1 ? 'a56Hurry' : 'w56Hurry', 5, 0.4, 8); });
    f.total = 3; f.done = 3 - left; f.left = Math.max(0, (to - F.s) / Math.max(40, F.v)); if (n === 1 && this.pt > 9) this.once('a56Second', 7, 0, 7); if (n === 2 && this.pt > 4) this.once('d56Lake', 6, 0, 9);
    if (n === 2) { if (!this.boat && F.s > L.dam[2] + 500) this._drover(); if (this.pt > 22) this.once('v56Tell', 5, 0, 8); if (F.s > to - 1900 && this.guns) { this.once('v56Believe', 6, 0, 8); for (const g of this.guns) if (!g.dead) this.sleep(g); } this._hall(); }
    if (F.s > to - 60 && !this.passed) { this.passed = true; const k = this._open(this.i0); this.dams?.over(dam, 1.05 - 0.17 * k); this.dams?.sink(dam, 0, 5); const p = this.world(damOf(dam).x, damOf(dam).z, damOf(dam).crest, _v); this.tell.boom?.(p, 0.9, SFX.sluiceOpen ? 'sluiceOpen' : 'bigBoom'); if (this.far(p) < 2500) game.rig?.hit?.(0.05); for (const r of this.weights) if (!r.dead) { r.dead = true; if (r.e.alive) this.C.remove?.(r.e); } }
    // (he sees it come over the wall, from below, for as long as he likes; and has it behind him again, his nose to what is next)
    if (this.passed && !this.shown9) { this.shown9 = true; const D = damOf(dam), a = outOf(D, dam === 2 ? 190 : -150, 640), b = outOf(D, 0, 60); this.film9 = game.boss?.glimpse?.({ s: 4.4, eye: this.world(a[0], a[1], D.foot + 74, new THREE.Vector3()), at: this.world(b[0], b[1], D.crest - 52, new THREE.Vector3()), fov: 52 }) ?? false; }
    f.complete = this.passed && (this.film9 ? !game.boss?.film || F.s > to + 900 : F.s > to + 150); if (f.complete) { this.passed = false; for (const g of this.guns ?? []) if (!g.dead) { g.dead = true; if (g.e.alive) this.C.remove?.(g.e); } this.guns = null; } void dt;
  }
  // (the power house below the last wall has a night shift)
  _hall() { if (this.hall) return; const P = this.C.player, p = this.world(8200, 10900, 0, _v), up = P.pos.y - this.land(p.x, p.z); if (!P.dead && this.far(p) < 230 && up < 230 && ((this.tell.boost?.() ?? 0) > 0.25 || up < 110)) { this.hall = 1; this.tell.toast('The night shift is running', 'good'); this.once('d56Hall', 5, 0.3, 7); } }
  // ---- Drover off the last lake, in front of the water, with sixty people
  _drover() {
    const f = this.C.spawnFriends?.(1, { aircraft: 'transport', bearing: 0, distance: 1500, hold: 999, quiet: true })?.[0]; this.boat = { f, s: 9150, v: 6, y: 4 }; if (!f) return; f.name = 'Drover One'; f.tag = f.tagHit = null; f.after = 'none'; f.hp = f.maxHp = 9999; f.k = { ...f.k, burner: false }; f.pilot = (x, dt) => this._lift(dt);
  }
  _lift(dt) {
    const B = this.boat, f = B.f, F = this.water, C = this.C, lead = B.s - F.s; B.v += clamp((lead < 1300 ? 118 : 74) - B.v, -8 * dt, 6.5 * dt); B.s += B.v * dt; if (B.v > 58) B.y += Math.min(26, (B.v - 58) * 1.1) * dt; if (B.s > F.L.long - 1200) { f.pilot = null; C.remove?.(f); this.boat = { gone: true }; return; }
    const q = F.at(B.s, this._b ??= {}), a = F.at(B.s + 120, this._c ??= {}), p = this.world(q.x, q.z, 0, _w); B.w = B.w == null ? 1030 : B.w + clamp(Math.max(q.y, B.s < F.L.dam[1] ? 1030 : 0) - B.w, -24 * dt, 40 * dt); f.pos.set(p.x, Math.max(B.w + B.y, B.s > F.L.dam[1] - 500 && B.s < F.L.dam[1] + 200 ? 1095 : 0), p.z); f.fwd.set(a.x - q.x, B.y > 5 ? 8 : 0, a.z - q.z).normalize(); f.speed = B.v; f.vel.copy(f.fwd).multiplyScalar(B.v); f.bank *= 0.95; f.dist = f.pos.distanceTo(C.player.pos); f.state = 'transit'; f.target = null; C._pose?.(f);
    if (B.y < 5.5 && (B.sp = (B.sp ?? 0) - dt) <= 0) { B.sp = 0.05; for (const s of [-1, 1]) { _v.set(f.pos.x - f.fwd.z * 4.6 * s, B.w + 0.8, f.pos.z + f.fwd.x * 4.6 * s); C._spawn?.('foam', _v, -f.fwd.x * 6 - f.fwd.z * s * 12, 7, -f.fwd.z * 6 + f.fwd.x * s * 12, 1.4, 2.5, 13); } }
  }
  // ---- the gorge: five lorries, three barriers, and the water that comes round every bend behind them
  _gorge() {
    this.lorries = this.rides.ours(Array.from({ length: 5 }, (_, i) => ({ kind: 'lorry', road: this.road, s: FROM - i * 42 + 260, speed: this.pick({ easy: 34, normal: 36, hard: 38 }), side: 0, name: 'Lorry', steady: true, paint: 1 })), 400); for (const r of this.lorries) { r.dust = 0; r.drive = (q, dt) => { q.s += q.now * dt; }; }
    // a barrier: a gun lorry across the road, and a pole beside it. What it is held by is the lorry
    const n = this.pick({ easy: [1, 1, 1, 1], normal: [1, 1, 1, 2], hard: [1, 2, 1, 2] }); this.bars = BARS.map((s, i) => ({ s, i, open: false, cars: this.rides.theirs(Array.from({ length: n[i] }, (_, j) => ({ kind: 'guncar', road: this.road, s: s + 14 + j * 16, side: j ? 9 : 0, speed: 0, steady: true })), { guncar: { name: 'Barrier', tag: 'BARRIER', armour: this.pick({ easy: 34, normal: 46, hard: 70 }), gunRange: 1300, gunHit: 1.6, flakRange: 0, size: 1.1 } }) })); for (const b of this.bars) for (const c of b.cars) { c.dust = 0; c.h0 = 1.25; } this.helis = []; this.sent = 0;
    const pts = []; for (let s = OUT + 300; s >= BARS[0]; s -= 100) { const q = this.road.at(s, {}), p = this.here(q.x, q.z, 0, _v); pts.push({ x: p.x, z: p.z }); } this.beat = { arms: [{ line: pts }] };
  }
  // the Charter's helicopters, once he is quick with the barriers: up the gorge from its mouth, between its walls. While one of them is over the lorries these creep; it costs them their lead, and never a lorry by itself
  _wasps() {
    const at = [2, this.bars.length][this.sent], n = this.pick({ easy: [0, 1], normal: [1, 1], hard: [1, 2] })[this.sent]; if (at != null && (this.opened ?? 0) >= at && !this.out) { this.sent++; if (n) { this.helis.push(...(this.C.spawnHelis?.({ n, path: 'gorge', gorge: this.beat, high: 95, hold: this.pick({ easy: 9, normal: 6, hard: 4 }) }) ?? [])); this.tell.toast(n > 1 ? 'Helicopters, for the lorries' : 'A helicopter, for the lorries', 'bad'); } }
    const F = this.water; let near = false; for (const e of this.helis) { if (!e.alive) continue; const m = this.map(e.pos), q = F.near(m.x, m.z, this._h ??= {}); if (this.out || F.s > q.s - 20 && e.pos.y < F.top(m.x, m.z) + 12) { if (this.out) { this.C.remove?.(e); continue; } for (let i = 0; i < 8; i++) this.C._spawn?.('foam', e.pos, (Math.random() - 0.5) * 40, 24 * Math.random(), (Math.random() - 0.5) * 40, 1.6, 4, 20); this.C._kill?.(e, 'water'); continue; } for (const r of this.lorries) if (!r.dead && !r.safe && Math.hypot(r.e.pos.x - e.pos.x, r.e.pos.z - e.pos.z) < 650) near = true; }
    if (near && !this.pinned) { this.pinned = true; if ((this.pinT ?? -9) < this.t - 14) { this.pinT = this.t; this.tell.toast('They creep: it is over them', 'bad'); } } else if (!near) this.pinned = false; const v = this.pinned ? 0.65 : this.bars.every(b => b.open) ? OPEN : 1; for (const r of this.lorries) r.speed = (r.v0 ??= r.speed) * v;
  }
  // metres along the water's line of the last lorry on the road (null: none is left there)
  _last() { let s = null; for (const r of this.lorries) if (!r.dead && !r.safe) { const m = this.map(r.e.pos), q = this.water.near(m.x, m.z, this._l ??= {}); s = s == null ? q.s : Math.min(s, q.s); } return s; }
  _lorries(dt) {
    const f = this.facts, F = this.water; this._wasps(); this.rides.update(dt, r => { if (r.ours) this._lost(r); }); let up = 0, on = 0;
    for (const b of this.bars) if (!b.open && b.cars.every(c => c.dead || !c.e.alive)) { b.open = true; this.opened = (this.opened ?? 0) + 1; this.tell.toast(this.bars.every(q => q.open) ? 'The road is clear' : 'The barrier is broken', 'good'); this.once('a56Bar', 6, 0.2, 7); }
    let ahead = Infinity; for (const r of this.lorries) { if (r.dead) continue; const bar = this.bars.find(b => !b.open && b.s > r.s - 4); r.stop = Math.min(bar ? bar.s - 18 : Infinity, ahead - 30) - r.now * r.now / 18; ahead = r.s; if (r.safe) { up++; continue; } if (r.s > OUT) { r.safe = true; r.stop = Infinity; up++; this.saved = up; continue; } on++; const m = this.map(r.e.pos), w = F.near(m.x, m.z, this._l ??= {}), top = F.at(w.s, this._t ??= {}).y + F.high * 0.6; if (F.s > w.s + 25) { r.dead = true; r.e.alive = false; r.now = 0; r.e.pos.y -= 400; r.e.base -= 400; for (let i = 0; i < 8; i++) this.C._spawn?.('foam', _v.set(r.e.pos.x, top, r.e.pos.z), (Math.random() - 0.5) * 30, 20, (Math.random() - 0.5) * 30, 1.6, 4, 20); this._lost(r); if (f.failed) return; } }
    if (this.lorries.some(r => !r.dead && !r.safe && r.now < 1) && this.pt > 6) this.once('e56Bar', 5, 0, 8); const last = this._last(); if (last != null && last - F.s < 900 && this.pt > 12) this.once('w56Close', 6, 0, 8); f.total = 5; f.done = up; if (!on && !this.out) { this.out = this.pt; if (up) this.once('d56Safe', 7, 0.4, 8); const l = this.lorries.find(q => q.safe && !q.dead) ?? null, q = l && this.map(l.e.pos); if (q) this.after3(1.6, () => { const a = F.at(F.s + 760, {}), w = F.at(F.s + 90, {}); this.film9 = game.boss?.glimpse?.({ s: 5.5, eye: this.world(a.x + a.dz * 190, a.z - a.dx * 190, a.y + 105, new THREE.Vector3()), at: this.world(w.x, w.z, w.y + 24, new THREE.Vector3()), fov: 46 }); }); }
    f.complete = !!this.out && this.pt > this.out + 9; if (last != null) f.far = Math.max(0, last - F.s); else f.far = undefined;
  }
  _lost(r) { r.dead = true; this.tell.leaked(); }
  step(dt, n) {
    if (this.idle) return; if (n === 0) { this._over(dt); this._wake(dt); if (this.gone) this._run(dt, 0); return; } this._run(dt, n); if (n === 1 || n === 2) this._sluices(dt, n); else this._lorries(dt); const F = this.water, V = this.thing('overwater'); if (V?.flood && F.s > 900 && F.s < 2600) V.flood(clamp((F.s - 1150) / 700, 0, 1)); else if (V?.flood && F.s >= 2600 && !this.under) { this.under = true; V.flood(1); }
  }
  points(put, n) {
    if (this.idle) return; const F = this.water; if (n === 0) { const c = this.world(8900, -120, 0, _v); if (this.far(c) > 1200 && !this.awake.some(a => a)) { put(c.x, this.land(c.x, c.z) + 60, c.z, 'Overwater'); return; } HOMES.forEach(([x, z], i) => { if (this.awake[i]) return; const p = this.world(x, z, 0, _v); put(p.x, this.land(p.x, p.z) + 40, p.z, 'Overwater'); }); if (!this.gone) return; }
    if (F?.on) { const q = F.at(F.s, this._m ??= {}), p = this.world(q.x, q.z, 0, _v); put(p.x, q.y + F.high * 0.9, p.z, 'The water'); }
    if (n === 1 || n === 2) { const r = this.weights.find(r => !r.dead); if (r && this.far(r.e.pos) > 2600) put(r.e.pos.x, r.e.pos.y + 20, r.e.pos.z, 'Counterweight'); } if (n === 2 && !this.hall) { const p = this.world(8200, 10900, 0, _v); if (this.far(p) < (this.weights.every(r => r.dead) ? 4500 : 1300)) put(p.x, this.land(p.x, p.z) + 50, p.z, 'Dynamo Hall'); }
    if (n === 3) { const b = this.bars.find(b => !b.open); if (b) { const c = b.cars.find(c => !c.dead && c.e.alive) ?? b.cars[0]; if (this.far(c.e.pos) > 2200) put(c.e.pos.x, c.e.pos.y + 8, c.e.pos.z, 'Barrier'); } const h = b ? null : this.helis.find(e => e.alive); if (h && this.far(h.pos) > 2600) put(h.pos.x, h.pos.y + 10, h.pos.z, 'Helicopter'); const r = this.lorries.find(r => !r.dead && !r.safe); if (r && !b && !h) put(r.e.pos.x, r.e.pos.y + 14, r.e.pos.z, 'The lorries'); }
  }
  glow(G, cam, now) { this.rides.glow(G, cam, now, 0.9); }
  has(e) { return this.boat?.f === e || this.lorries.some(r => r.e === e); } shot() {}
  rows() { const n = this.awake.reduce((a, b) => a + b, 0), g = this.gates.reduce((a, b) => a + b, 0), out = [['Overwater woken', `${n} of 3`, n * 400]]; if (this.phase >= 1) out.push(['Gates opened', `${g} of 6`, g * 500]); if (this.hall) out.push(['The night shift got out', 'Yes', 500]); if (this.phase >= 3) out.push(['Lorries through', `${this.saved} of 5`, this.saved * 500]); if (this.phase >= 3 && !this.wet) out.push(['Dry feet', 'Yes', 800]); return [...out, ...this.mercy()]; }
  keep() { return { ...super.keep(), phase: this.phase, awake: [...this.awake], gates: [...this.gates], hall: this.hall, saved: 0, wet: this.wet }; }
  tellTest() { const F = this.water; return `water ${Math.round(F?.s ?? 0)} v ${Math.round(F?.v ?? 0)} high ${Math.round(F?.high ?? 0)} lead ${Math.round(this.lead ?? 0)} awake ${this.awake.join('')} gates ${this.gates.join('')} lorries ${this.lorries.map(r => (r.dead ? 'x' : r.safe ? 'S' : Math.round(r.s / 10))).join(',')} bars ${this.bars.map(b => (b.open ? '.' : 'I')).join('')} wet ${this.wet}`; }
  release() { super.release(); this.dams?.flood?.show(null); this.dams?.reset(); this.thing('overwater')?.flood?.(0); const H = this.tell.scenery?.()?.heard; if (H) H.flood = 0; if (this.boat?.f) { this.boat.f.pilot = null; this.C.remove?.(this.boat.f); } for (const r of this.rides.list) if (!r.ours && r.e.alive) this.C.remove?.(r.e); this.rides.release?.(); this.lorries.length = 0; }
}
