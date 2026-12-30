// "Timber", the sixty-seventh. Gray noon, low cloud, wind. One Charter Place holds the Crown's great cable, and it has to come down, and it has to come down that way: into the bay. A woodcutter's job: the notch on the side where it should fall (the two
// columns on the bay side), then the back cut; and the wind leans on it from the west. A plumb line on the display and a stripe on the ground say which way it leans and where it would fall: green over the water, red over the street. In the back cut he reads
// it: the column on the side it leans AWAY from goes first; the wrong one twists it toward the street, and then the other has to go quickly, and all is well again. The tower is empty, and that is said twice. It falls as a film of ten seconds with him in it,
// and the wave it makes comes up the river behind him: he outruns it, or climbs over it. `Timber` runs it. No page in it: it runs in Node. What is to be seen of it: src/tower-timber.js; the tower itself leans in the houses' own shader (src/areas/city-towers.js, `fell`).
import * as THREE from 'three';
import { Halcyon, at, p2, me, foe, clamp, rnd, smooth } from './mission-halcyon.js';
import { CHARTER } from './areas/city-houses.js';
import { riverX } from './areas/city-plan.js';
import { coldBursts } from './cold-burst.js';

const A = at('One Charter Place'), H = CHARTER.w / 2, CUT = 101;          // (CUT: how high the hinge is, metres over the sea)
// its four corners; s: 1 on the bay side
export const CORNERS = [{ name: 'southwest', x: -1, z: 1, bay: true }, { name: 'southeast', x: 1, z: 1, bay: true }, { name: 'northwest', x: -1, z: -1 }, { name: 'northeast', x: 1, z: -1 }];
// (nothing burns on it and nothing smokes: it's a tree that is felled, not a house on fire)
const PANEL = { id: 'panel', name: 'Panel', many: 'panels', tag: 'PANEL', site: true, ship: true, armour: 70, score: 0, size: 1.4, radius: 21, aim: 0, burn: 0, blast: 0.35, gunRange: 0, gunEvery: 0, gunHit: 0, gunSpeed: 0, gunSpread: 0, flakRange: 0, flakEvery: 0, flakHit: 0, flakNear: 0, mslMin: 0, mslRange: 0, mslEvery: 0, spoof: 0, flareAt: 0, evade: false }, COLUMN = { ...PANEL, id: 'column', name: 'Column', many: 'columns', tag: 'COLUMN', armour: 190, radius: 19, blast: 0.5 };
const LEDGES = [{ kind: 'gun', x: 2034, z: -789, y: 441 }, { kind: 'missile', x: 2072, z: -789, y: 441 }, { kind: 'gun', x: 2024, z: -760, y: 631 }, { kind: 'gun', x: 2024, z: -732, y: 631 }];
export const TIMBER = {
  id: 'timber', name: 'Timber', place: 'One Charter Place', sky: 'leaden', hour: 'Gray noon', kind: 'strike', act: 7, area: 'city',
  blurb: 'Seven hundred meters of tower, and it has to fall that way.',
  medal: { name: 'Timber', text: 'Lay One Charter Place down in the bay.' },
  checkpoints: true, bar: false,
  brief: ['a77Brief1', 'v77Brief2', 't77Brief3'],
  expect: 'Think like a lumberjack. First the notch, on the side you want it to fall. Then the back cut. Watch the plumb line: green is water, red is street. When it goes, there\'s gonna be a wave.',
  suits: { by: 'ground', text: 'One that hits hard and stays put while it aims.' },
  lives: 4, par: 270, ranks: { S: 9000, A: 7600, B: 5000, easy: { S: 7750, A: 6500, B: 4400 }, hard: { S: 11000, A: 9000, B: 6000 } },
  hints: { down: 'Come in low over the water. The bay side\'s wide open.' },
  goal: { island: 'One Charter Place', reach: 9000 },
  start: { at: { ...A(700, 4700), y: 520, toward: A(CHARTER.x, CHARTER.z) } },
  words: { Ledge: 'LEDGE GUN', Notch: 'NOTCH', First: 'THIS ONE FIRST', Back: 'BACK CUT', Now: 'NOW THIS ONE', River: 'UP THE RIVER' },
  calls: { win: 'a77Win' },
  phases: [
    { goal: 'Clear the ledge guns', plan: 'Clear its ledges first', objective: { type: 'job' }, start: { toast: 'Guns on the ledges', say: 'a77Go' }, rest: 1, mood: 'city' },
    { goal: 'The notch: the bay side', plan: 'Then the notch, on the bay side', objective: { type: 'job' }, at: { ...A(1700, 1500), y: 300, toward: A(CHARTER.x, CHARTER.z) }, start: { toast: 'The two columns on the bay side', say: 'a77Notch' }, rest: 0.6, mood: 'city' },
    { goal: 'Now the back cut', plan: 'And the back cut', objective: { type: 'job' }, at: { ...A(300, 700), y: 340, toward: A(CHARTER.x, CHARTER.z) }, start: { toast: 'Watch which way it leans' }, rest: 0.1, mood: 'boss' },
    { goal: 'Outrun the wave!', plan: 'Then get out of there', objective: { type: 'job' }, at: { ...A(1000, 300), y: 300, toward: A(1000, -4000) }, start: { toast: 'It\'s going!' }, rest: 2, mood: 'boss' },
  ],
  plan: () => ({ centre: [-600, 900], span: 11600, aims: ['1.0', '1.1', '1.0', '2.0'], lines: [
    [{ t: 0, ...me([p2(A(700, 4700)), [-60, 500]], 500), look: { at: [0, 0], d: 0.75, yaw: -26, pitch: 28 } }],
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 260, name: 'One Charter Place' }, look: { at: [0, 200], d: 0.55, yaw: 20, pitch: 34 } }, { t: 0.4, side: 'goal', ring: { at: [0, 520], r: 330, name: 'That way' } }],
    [{ t: 0, side: 'goal', ring: { at: p2(A(1400, -4400)), r: 380, name: 'Up the river' }, look: { at: p2(A(1100, -2400)), d: 0.9, yaw: -18, pitch: 34 } }, { t: 0.2, ...me([p2(A(1000, -500)), p2(A(1400, -4200))], 200) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = {};
export class Timber extends Halcyon {
  constructor(...a) {
    super(...a); this.warm = coldBursts(this); const w = this.was ?? {}; this.K = CORNERS.map((c, i) => ({ ...c, i, panel: null, column: null, out: false })); this.L = { x: 0, z: 0 }; this.wind = 0; this.wrong = w.wrong ?? 0; this.clean = w.clean ?? 0; this.near = w.near ?? 0; this.fall = null; this.wave = null; this.guns = [];
    if (w.notch) { for (const c of this.K) if (c.bay) c.out = true; this.L.z = 0.8; } if (w.down) { for (const c of this.K) c.out = true; this.L.z = 1; }
    this.lean(); const O = this.thing('crown'); if (O && this.phase < 0) { O.show = 'bare'; O.y = 1700; }
    if (globalThis.document?.body && !globalThis.process?.versions?.node) import('./tower-timber.js').then(m => { if (!this.released) this.show = m.timber(this); }).catch(e => console.warn('Nothing to see of the cut:', e));
  }
  begin(n) {
    const C = this.C; if (n === 0 && !this.wing) { this.wing = C.spawnFriends?.(1, { bearing: 60, distance: 230, hold: 3, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } }
    if (n === 0) {
      this.guns = this.stand(LEDGES.map((g, i) => ({ k: { burn: 0, blast: 0.7 }, kind: g.kind, ...A(g.x, g.z), y: g.y, i }))); this.after3(8, () => this.once('t77Empty', 6, 0, 8)); this.after3(20, () => this.once('v77Empty', 5, 0, 8)); this.after3(28, () => this.once('b77Hello', 7, 0, 12));
      if (this.level !== 'easy') this.after3(24, () => { this.come(this.level === 'hard' ? 3 : 2, 'fighter', 5200, -1800, 900, { x: 0, z: 600 }, { hold: 7, gap: 90 }); this.once('a77Jets', 6, 0, 6); });
    }
    if (n === 1) { this._cutters(this.K.filter(c => c.bay && !c.out)); this.after3(10, () => this.once('a77Panel', 6, 0, 7)); this.after3(19, () => this.once('b77Offer', 6, 0, 6)); }
    if (n === 2) {
      this.wind = 0; this.gust = 0; this.once('t77Back', 7, 0.8, 12); this._cutters(this.K.filter(c => !c.bay && !c.out)); this.after3(4.5, () => this.once('v77Wind', 7, 0, 14)); this.after3(11, () => { if (this.K.filter(c => c.out).length < 3) this.once('a77Plumb', 7, 0, 12); }); this.after3(24, () => this.once('w77Axe', 4, 0, 3));
      if (this.level !== 'easy') this.after3(16, () => this.come(2, this.level === 'hard' ? 'fighter' : 'drone', -2600, 2600, 700, { x: 0, z: 0 }, { hold: 6, gap: 80 }));
    }
    if (n === 3) { for (const c of this.K) c.out = true; if (this.fall) return; this.L.x = 0; this.L.z = 1; this._goes(); }
  }
  // the panels of these corners, and the columns behind them (asleep till the panel is off)
  _cutters(list) {
    if (list[0]?.panel) return; const hp = this.pick({ easy: 0.7, normal: 1, hard: 1.25 }), spots = c => ({ ...A(CHARTER.x + c.x * (H + 3), CHARTER.z + c.z * (H + 3)), y: CUT - 4 });
    const put = this.stand(list.flatMap(c => [{ kind: 'fuel', as: 'light', ...spots(c), even: true, k: { ...PANEL, armour: Math.round(PANEL.armour * hp) } }, { kind: 'fuel', as: 'light', ...spots(c), even: true, k: { ...COLUMN, armour: Math.round(COLUMN.armour * hp) } }]));
    list.forEach((c, i) => { c.panel = put[i * 2]; c.column = put[i * 2 + 1]; this.hide(c.column); });
  }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player; this._lean(dt, n); this._show();
    if (n === 0) { const left = this.fallen(this.guns, () => this.tell.toast('Ledge clear', 'good')); f.total = this.guns.length; f.done = f.total - left; f.complete = f.total > 0 && left === 0 && !P.dead; return; }
    if (n === 1 || n === 2) {
      const mine = this.K.filter(c => !!c.bay === (n === 1)); let left = 0; for (const c of mine) { if (c.out) continue; left++; if (c.panel && !c.panel.dead && !c.panel.e.alive) { c.panel.dead = true; this.hide(c.column, false); this.tell.boom?.(c.panel.e.pos, 0.9, 'glassBursts'); this.tell.toast('Panel\'s off. There\'s the column', 'good'); this._chips(c, 10); } if (c.panel?.dead && c.column && !c.column.dead && !c.column.hid && !c.column.e.alive) { c.column.dead = true; this._snap(c, n); left--; } }
      f.total = 2; f.done = 2 - left;
      if (n === 2 && this.twist > 0) { this.twist -= dt; f.left = Math.max(0, this.twist); if (this.twist <= 0 && left > 0) { f.failed = 'street'; this.once('t77Street', 9, 0, 6); } } else f.left = undefined;
      if (n === 1) f.complete = left === 0 && !P.dead && this.pt > 2; else if (left === 0 && !P.dead) { this.went ??= this.t; f.complete = this.t - this.went > 1.6; if (this.t - this.went > 0.2) this.once('w77Timber', 9, 0, 5); } return;
    }
    this._falling(dt);
  }
  _chips(c, n) { const e = c.panel.e; for (let i = 0; i < n; i++) this.C._spawn?.(i % 2 ? 'spark' : 'glint', e.pos, c.x * 14 + rnd(16), 8 + rnd(14), c.z * 14 + rnd(16), 2, 0.9, 0.3); }
  _snap(c, n) {
    c.out = true; this.tell.boom?.(c.column.e.pos, 1, 'columnBlown'); this.tell.boom?.(c.column.e.pos, 0.9, 'towerGroan'); this._chips(c, 16); this.groan = 1; const out = this.K.filter(k => k.out).length;
    if (n === 1) { if (out === 1) { this.tell.toast('One column gone', 'good'); this.once('t77One', 6, 0.8, 7); } else { this.tell.toast('That\'s the notch', 'good'); this.once('a77Leans', 8, 0.3, 7); } return; }
    if (out === 4) { this.twist = 0; this.tell.toast('There it goes!', 'good'); return; }
    // the first of the back cut: it ought to be the one on the side it leans away from
    const good = c.x * (this.wind || 1) < 0; if (good) { this.clean++; this.tell.toast('Good: it\'s straight over the water', 'good'); this.once('t77Good', 7, 0.5, 13); }
    else { this.wrong++; this.twist = this.pick({ easy: 70, normal: 50, hard: 30 }); this.tell.toast('Twisting! Cut the other one!', 'bad'); this.once('a77Twist', 9, 0.3, 6); this.once('t77Twist', 6, 5, 6); }
  }
  // which way it leans, as a share of what makes it go: x to the east, z to the bay
  _lean(dt, n) {
    if (this.fall) return; let x = 0, z = 0; for (const c of this.K) if (c.out) { x += c.x * 0.42; z += c.z * 0.42; }
    if (n === 2) { this.wind += (0.34 - this.wind) * Math.min(1, dt * 0.35); x += this.wind * (1 + 0.16 * Math.sin(this.t * 0.9)); } if (this.K.every(c => c.out)) { x = 0.08; z = 1.3; }
    this.L.x += (x - this.L.x) * Math.min(1, dt * 0.8); this.L.z += (z - this.L.z) * Math.min(1, dt * 0.8); this.groan = Math.max(0, (this.groan ?? 0) - dt * 0.4);
    if ((this.groanT = (this.groanT ?? 9) - dt) <= 0 && Math.hypot(this.L.x, this.L.z) > 0.5 && n > 0) { this.groanT = 9 + 5 * Math.random(); this.groan = 0.7; const p = this.here(0, 0, 300, _v); this.tell.boom?.(p, 0.7, Math.random() < 0.4 ? 'cableSnaps' : 'towerGroan'); for (let i = 0; i < 10; i++) { const q = this.here(rnd(40), 42 + rnd(5), 0, _w); q.y = 260 + 300 * Math.random(); this.C._spawn?.('glint', q, rnd(5), -8, 6 + rnd(5), 5, 1.6, 1.0); } }
  }
  // how it would lie: the share of its length that would be on water
  water() { const l = Math.hypot(this.L.x, this.L.z); if (l < 0.05) return 0; let k = 0; for (let i = 0; i < 6; i++) { const d = 230 + 80 * i, p = this.here(this.L.x / l * d, this.L.z / l * d, 0, _w); if ((this.C.ground?.(p.x, p.z) ?? 0) <= 0.5) k++; } return k / 6; }
  lean() { return { x: this.L.x, z: this.L.z, k: Math.min(1, Math.hypot(this.L.x, this.L.z)) }; }
  _show() {
    const T = this.thing('city')?.houses; if (!T?.fell) return; const l = Math.hypot(this.L.x, this.L.z); if (this.gone) return; const F = this.fall, sink = F ? smooth(0.30, 1.45, F.a) : 0, a = F ? F.a : Math.min(0.052, 0.030 * l) + 0.004 * (this.groan ?? 0) * Math.sin(this.t * 17); const dx = l > 0.02 ? this.L.x / l : 0, dz = l > 0.02 ? this.L.z / l : 1; T.fell(dx, dz, a, [CHARTER.x + dx * H, CUT - 88 * sink - (F?.hit ? 9 * (F.t - F.hit) : 0), CHARTER.z + dz * H], 1 - 0.93 * sink);
  }
  // ---- it goes: ten seconds, with him in the picture (from the southwest, low over the bay; he flies through between the eye and the tower), and he comes out of it over the river's mouth, the wave behind him
  _goes() {
    const C = this.C, P = C.player, fl = C.flight, l = Math.hypot(this.L.x, this.L.z) || 1; const dx = clamp(this.L.x / l, -0.3, 0.3); this.L.x = dx; this.L.z = Math.sqrt(1 - dx * dx); this.fall = { t: 0, a: 0.05, w: 0.055, hit: 0 }; this.C.landBetween && 0;
    for (const e of C.enemies) if (e.alive && !e.site && !e.ship && !this.leaving.has(e)) this.home(e, 1, 1);
    for (const r of this.own) { if (r.e.alive) this.hide(r); r.e.sink = 0; r.e.wreck = false; r.e.base = -300; r.e.pos.y = -300; }          // (what stood on its ledges goes with it)
    if (fl && !P.dead) { const p = this.here(...Object.values(A(1700, 1240)), 0, _v), h = 0.21; fl.pos.set(p.x, 84, p.z); fl.heading = h; fl.pitch = 0.02; fl.bank = 0; fl.speed = Math.max(205, (fl.stallSpeed ?? 90) * 1.7); fl._sync?.(); P.pos.copy(fl.pos); P.vel.copy(fl.forward).multiplyScalar(fl.speed); P.fwd?.copy?.(fl.forward); }
    this.tell.boom?.(this.here(0, 0, 300, _v), 1, 'towerFalls'); this.once('t77Down', 9, 0.6, 6);
    const M = this.tell.boss?.(); if (M?.glimpse) { this.eyeV = new THREE.Vector3(); this.eyeA = new THREE.Vector3(); this._eye(0); if (M.glimpse({ s: 10.2, eye: this.eyeV, at: this.eyeA, fov: 62 })) this.film = M.film; }
  }
  _eye(t) { const q = this.here(...Object.values(A(1575 + 4 * t, 110 + 10 * t)), 0, _w); this.eyeV.set(q.x, 33 + 3 * t, q.z); const k = smooth(2.5, 9, t), h = smooth(4.6, 9, t), p = this.here(0, 40 + 330 * k, 0, _v); this.eyeA.set(p.x, 385 - 285 * h, p.z); this.film?.eye?.copy?.(this.eyeV); this.film?.at3?.copy?.(this.eyeA); }
  _falling(dt) {
    const F = this.fall, f = this.facts, C = this.C, P = C.player; if (!F) return; F.t += dt;
    if (!F.hit) { F.w += 0.16 * Math.sin(F.a) * (0.55 + 1.5 * F.a) * dt; F.a += F.w * dt; if (F.a >= 1.563) { F.a = 1.563; F.hit = F.t; this.tell.boom?.(this.here(0, 420, 0, _v), 1, 'riverWave'); this._splash(); this.wave = { t: 0, u: -440 }; } }
    else if (!this.gone && F.t - F.hit > 7) { this.gone = true; this.thing('city')?.houses?.charter?.(false); }
    if (this.film) { if (this.tell.boss?.()?.film !== this.film) this.film = null; else this._eye(F.t); }
    if (F.t > 3.4) this.once('v77Cable', 8, 0, 4); if (F.hit && F.t > Math.max(F.hit + 1, 9.2)) this.once('w77Behind', 9, 0, 5);          // (the cable while he watches; the wave as he has the stick again)
    // the wave: from quay to quay, up the river from the bay. u: how far up its crest is (metres north of the river's mouth)
    const D = this.wave; if (!D) { f.complete = false; return; }
    D.t += dt; const v = this.pick({ easy: 135, normal: 175, hard: 210 }); D.u = -440 + 6200 * (1 - Math.exp(-v * D.t / 6200)); const H9 = this.thing('heard'), m = this.map(P.pos, _q), mine = -560 - m.z; D.behind = mine - D.u; if (H9) H9.dustWall = clamp(1.15 - D.behind / 900, 0, 1);
    if (!this.film && !P.dead) {
      // (low over the water it catches whoever is slower; whoever climbs is out of its way)
      const in1 = D.behind < 20 && D.behind > -190 && P.pos.y < 58 && Math.abs(m.x - 1100) < 900; if (in1 && (this.duT = (this.duT ?? 0) - dt) <= 0) { this.duT = 0.9; C._hurt?.(this.pick({ easy: 6, normal: 10, hard: 15 }), 'gun'); this.tell.toast('It\'s on you: up, or faster!', 'bad'); this.caught = (this.caught ?? 0) + 1; }
      if (D.behind < 420 && P.pos.y < 200) this.once('t77Dust', 8, 0, 5); if (mine > 900) this.once('t77Bridges', 7, 0, 12);
    }
    f.far = Math.max(0, 6200 - mine); f.complete = !this.film && !P.dead && (mine > 6200 || D.t > 38);          // (twelve seconds of river at full burner, twenty without)
  }
  _splash(n = 26) { const C = this.C; for (let i = 0; i < n; i++) { const d = 210 + 440 * Math.random(), p = this.here(this.L.x * d + rnd(60), this.L.z * d + rnd(20), 2, _w); C._spawn?.('spout', p, rnd(12), 60 + 50 * Math.random(), rnd(12), 3.2, 12, 62); if (i % 3 === 0) C._spawn?.('foam', p, rnd(30), 30 + 20 * Math.random(), rnd(30), 4, 20, 90); } }
  points(put, n) {
    if (n <= 0) { let b = null, bd = 1e9; for (const g of this.guns) if (!g.dead) { const d = g.e.pos.distanceTo(this.C.player.pos); if (d < bd) { bd = d; b = g; } } if (b) put(b.e.pos.x, b.e.pos.y, b.e.pos.z, 'Ledge'); return; }
    if (n === 1 || n === 2) { const l = this.K.filter(c => !!c.bay === (n === 1) && !c.out && c.panel); let pick = l; if (n === 2 && l.length === 2) { const far = l.filter(c => c.x < 0); pick = this.pt > this.pick({ easy: 6, normal: 14, hard: 26 }) ? far : l; } for (const c of pick) { const e = c.panel.e.pos; put(e.x, e.y, e.z, n === 1 ? 'Notch' : l.length === 1 ? 'Now' : pick.length === 1 ? 'First' : 'Back'); } return; }
    if (n === 3 && !this.film) { const z = Math.max(-6800, Math.min(-3000, this.map(this.C.player.pos, _q).z - 1500)), p = this.world(riverX(z), z, 0, _v); put(p.x, 170, p.z, 'River'); }
  }
  rows() { const g = this.guns.filter(r => r.dead).length, c = this.K.filter(c => c.out).length; return [...(g ? [['Ledge guns', `${g} of 4`, g * 250]] : []), ['Columns', `${c} of 4`, c * 550], ...(this.clean ? [['Read the plumb line', 'Yes', 900]] : []), ...(this.fall ? [['Down in the bay', 'Yes', 1500]] : []), ...(this.wave && !this.caught ? [['Dry feet', 'Yes', 800]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), wrong: this.wrong, clean: this.clean, near: this.near, notch: this.phase >= 2, down: this.phase >= 3 }; }
  tellTest() { return `lean ${this.L.x.toFixed(2)} ${this.L.z.toFixed(2)} water ${this.water().toFixed(1)} out ${this.K.filter(c => c.out).map(c => c.name).join(',')} twist ${(this.twist ?? 0).toFixed(0)} fall ${this.fall ? this.fall.a.toFixed(2) : '-'} wave ${this.wave ? Math.round(this.wave.behind) : '-'}`; }
  release() { this.released = true; this.warm?.(); super.release(); const h = this.thing('heard'); if (h) h.dustWall = 0; this.show?.gone?.(); this.show = null; }
}
void foe;
