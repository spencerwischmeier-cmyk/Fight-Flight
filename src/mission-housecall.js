// "House Call", the fifty-second, and the lightest of the act: only flying. Tremor, who watches the mountain, wants its temperature. Five thermometers, five holes in the ground, each with a way in of its own: a wide old
// crater; a slot he flies along; a chimney that spits steam in puffs, low over its mouth between two of them; one under an arch; and Old Smoke itself. Down over the rim, let go (it lets go by itself where it's deep enough), and out again. Between the fourth and
// the fifth Clinker comes up out of the smoke to see who's there. The fifth makes the mountain cough: he has five seconds to be somewhere else. And all five thermometers go up and down together, every nine seconds, like breath.
// `HouseCall` runs it. No page in it: it runs in Node. The five little thermometers on the display: src/holm-show.js (job.tubes).
import * as THREE from 'three';
import { Holm, HOLM, at, p2, me, clamp, rnd, smooth } from './mission-holm.js';
import { dress } from './clinker.js';

const O5 = at('Old Smoke');
// where each is (metres of the map), how wide its mouth is, how near its middle he has to be (r), and how deep: `down`, so much of the way from the rim to the floor; hot: what the thermometer says, 0 to 1 of its tube
export const HOLES = [
  { name: 'The Thumb', x: -6400, z: -6600, mouth: 300, r: 230, over: 16, hot: 0.12, word: 'OLD CRATER' },
  { name: 'The slot', x: -8250, z: -2800, mouth: 110, r: 74, down: 0.2, hot: 0.55, word: 'SLOT', line: [[-9100, -3370], [-7300, -2190]] },
  { name: 'The Kettle', x: -4700, z: -500, mouth: 130, r: 110, over: 62, hot: 0.66, word: 'KETTLE' },
  { name: 'The arch', x: -2300, z: 3300, mouth: 60, r: 70, under: 78, hot: 0.42, word: 'ARCH' },
  { name: 'Old Smoke', x: -3800, z: -7600, mouth: 400, r: 300, down: 0.05, hot: 0.95, word: 'OLD SMOKE' },
];
const PUFF = { on: 3.2, off: 5.2 };          // the Kettle: seconds of steam, and seconds of none
const [T, S, K, A, M] = HOLES, W = h => ({ ...O5(h.x, h.z) });
const fly = (goal, plan, h, at0, say, more = {}) => ({ goal, plan, objective: { type: 'job' }, at: at0, start: { toast: `Next: ${h.name.replace('The ', 'the ')}`, say }, rest: 0.1, ...more });
export const HOUSECALL = {
  id: 'house-call', name: 'House Call', place: 'Five holes in the ground', sky: 'steam', hour: 'A clear morning', kind: 'low run', act: 6, area: 'fire',
  blurb: 'Five thermometers, five holes in the ground. The last one coughs.',
  medal: { name: 'House Call', text: 'Take the mountain\'s temperature.' },
  checkpoints: true, bar: false,
  brief: ['t62Brief1', 'a62Brief2', 't62Brief3'],
  expect: 'Hardly any shooting. Dive into each hole, and the thermometer drops by itself when you\'re deep enough. Then up and out, over the rim. The last one\'s a volcano.',
  suits: { by: 'turn', text: 'One that turns tight: it goes down, and then it goes up again.' },
  lives: 4, par: 260, ranks: { S: 8100, A: 7400, B: 5800, easy: { S: 7000, A: 6300, B: 4800 }, hard: { S: 10000, A: 9000, B: 6600 } },
  hints: { down: 'Slow down before you go in, and pull up as soon as the thermometer\'s gone.' },
  goal: { island: 'Old Smoke', reach: 9000 },
  start: { at: { ...O5(-12300, -10200), y: 1750, toward: O5(T.x, T.z) } },
  words: Object.fromEntries(HOLES.map(h => [h.name, h.word])),
  calls: { win: 'a62Win' },
  phases: [
    { goal: 'Dive into the old crater', plan: 'Drop one into the old crater', objective: { type: 'job' }, start: { toast: 'Into the crater, and out again', say: 't62Go' }, rest: 0.1, mood: 'low' },
    fly('Along the slot, below its edge', 'Fly down the slot, below its edge', S, { ...O5(-10900, -4500), y: 420, toward: O5(S.x, S.z) }, 't62Slot'),
    fly('Low over the Kettle, no steam', 'Low over the Kettle, between two puffs', K, { ...O5(-6900, -1900), y: 620, toward: O5(K.x, K.z) }, 't62Kettle'),
    fly('Through the arch, from the west', 'Through the arch on the beach', A, { ...O5(-5600, 2900), y: 260, toward: O5(A.x, A.z) }, 't62Arch'),
    { goal: 'Shake off Clinker', plan: 'See who comes out of the smoke', objective: { type: 'job' }, at: { ...O5(-2300, 700), y: 1100, toward: O5(M.x, M.z) }, start: { toast: 'Three jets, out of the smoke', say: 'v62Smoke' }, rest: 0.1, mood: 'boss' },
    fly('Down into Old Smoke', 'Drop the last one into Old Smoke', M, { ...O5(-3000, -2600), y: 2500, toward: O5(M.x, M.z) }, 't62Old', { mood: 'low' }),
    { goal: 'Get out of there!', plan: 'Get out from under it', objective: { type: 'job' }, at: { ...O5(-3800, -5200), y: 2700, toward: O5(-3800, 3000) }, start: { toast: 'She\'s going to cough: get out' }, rest: 2, mood: 'boss' },
  ],
  plan: () => ({ centre: [-2200, 3200], span: 17000, aims: ['1.0', '1.1', '1.2', '1.3', 'Clinker', '2.0', '2.0'], lines: [
    [{ t: 0, ...me([p2(O5(-12300, -10200)), p2(W(T))], 1500), look: { at: p2(W(T)), d: 1.2, yaw: -30, pitch: 26 } }],
    [{ t: 0, side: 'goal', ring: { at: p2(W(T)), r: 420, name: 'Old crater' }, look: { at: p2(O5(-6000, -2800)), d: 1.3, yaw: 10, pitch: 36 } }, { t: 0.18, side: 'goal', ring: { at: p2(W(S)), r: 420, name: 'Slot' } }, { t: 0.36, side: 'goal', ring: { at: p2(W(K)), r: 420, name: 'Kettle' } }, { t: 0.54, side: 'goal', ring: { at: p2(W(A)), r: 420, name: 'Arch' } }],
    [{ t: 0.05, side: 'goal', ring: { at: p2(W(M)), r: 900, name: 'Old Smoke' }, look: { at: p2(W(M)), d: 0.95, yaw: -28, pitch: 24 } }, { t: 0.5, side: 'foe', units: { shape: 'fighter', n: 3, name: 'Clinker', at: p2(O5(-1200, -7800)), to: p2(O5(-2600, -4600)), h: 2300 }, path: [p2(O5(-1200, -7800)), p2(O5(-2600, -4600))], h: 2300 }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = {};
const HOLE = [0, 1, 2, 3, -1, 4, -1];          // which hole each part is about
export class HouseCall extends Holm {
  constructor(...a) { super(...a); this.H = HOLES.map((h, i) => ({ ...h, i, in: false, deep: 0, seen: false })); for (const i of this.was?.done ?? []) this.H[i].in = true; this.probes = []; this.deepN = this.was?.deepN ?? 0; this.spit = 0; this.clean = this.was?.clean ?? 0; this.aces = []; this.tubes = this.H.map(h => ({ name: h.name, k: 0, to: h.in ? h.hot : 0 })); this.kettle = 0; this.heat.told = 1;          // (nobody's after him here: the heat needs no words)
    if (globalThis.document?.body && !globalThis.process?.versions?.node) import('./holm-show.js').catch(e => console.warn('The thermometers did not come:', e)); }
  // how the hole lies, asked of the land once: its floor and its rim
  _lie(h) {
    if (h.seen) return h; h.seen = true; const G = (x, z) => { const p = this.world(x, z, 0, _v); return this.C.ground?.(p.x, p.z) ?? 0; }; h.floor = Math.max(0, G(h.x, h.z)); if (h.under) { h.rim = h.under; h.go = h.under; return h; }          // (the arch)
    let sum = 0, low = 1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; let top = 0; for (const k of [1, 1.15, 1.35]) top = Math.max(top, G(h.x + Math.cos(a) * h.mouth * k, h.z + Math.sin(a) * h.mouth * k)); sum += top; low = Math.min(low, top); }
    if (h.line) { const [p, q] = h.line, l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l; low = Math.min(G(h.x + nx * 170, h.z + nz * 170), G(h.x - nx * 170, h.z - nz * 170)); sum = low * 12; }
    h.rim = Math.max(h.floor + 40, Math.min(sum / 12, low + 60)); h.go = Math.max(h.floor + 64, h.rim - (h.rim - h.floor) * h.down); if (h.over) h.go = h.rim + h.over; return h;          // (over: low over its mouth is enough, for a chimney nobody would get out of again, and for the first of them. And nobody flies lower than some 45 m over the ground)
  }
  begin(n) {
    if (n === 0 && !this.wing) { this.wing = this.C.spawnFriends?.(1, { bearing: -58, distance: 200, hold: 3, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } }
    if (n === 0) { this.after3(9.5, () => this.once('t62Hut', 5, 0, 6)); this.rolled = [0, 0]; } if (n === 2) this.after3(8.5, () => this.once('w62Watch', 4, 0, 5)); if (n === 5) this.after3(9, () => this.once('w62Know', 4, 0, 5));
    if (n === 4) this._clinker(); if (n === 6) { this._cough(); const H = this.thing('perch'); if (H) H.drum = 9; }
  }
  // is he in it, and deep enough?
  _in(h) {
    const P = this.C.player, m = this.map(P.pos, _q); if (P.dead) return null; let d; if (h.line) { const [p, q] = h.line, dx = q[0] - p[0], dz = q[1] - p[1], u = clamp(((m.x - p[0]) * dx + (m.z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.hypot(m.x - p[0] - dx * u, m.z - p[1] - dz * u); } else d = Math.hypot(m.x - h.x, m.z - h.z);
    h.d = d; return d < h.r && P.pos.y < h.go ? d : null;
  }
  _drop(h) {
    const P = this.C.player, C = this.C; h.in = true; h.deep = clamp((h.go - P.pos.y) / Math.max(20, h.go - h.floor), 0, 1); const good = h.d < h.r * 0.4; if (good) this.deepN++; this.tubes[h.i].to = h.hot; this.tubes[h.i].at = this.t; this.liftT = h.i === 4 ? 2.6 : 1.9;
    const p = C._spawn?.('flare', _v.copy(P.pos).addScaledVector(P.fwd, -3), P.vel.x * 0.55, Math.min(-12, P.vel.y * 0.5) - 10, P.vel.z * 0.55, 2.6, 0.9, 1.6); void p; this.tell.boom?.(P.pos, 0.8, 'probeDrop'); this.tell.beep?.(1480, 0.07, 0.14); this.tell.toast(good ? 'Right down the middle' : 'It\'s in', 'good');
  }
  step(dt, n, run) {
    const f = this.facts, C = this.C, P = C.player; void run; this._steam(dt);
    // (hot air comes up out of every hole: for a moment after the drop it carries him, so that whoever dives a little steeply gets out as well)
    if (this.liftT > 0 && !P.dead) { this.liftT -= dt; const up = P.pos.y - this.land(P.pos.x, P.pos.z); if (C.flight) C.flight.pos.y += (this.H[4].in ? 105 : 78) * smooth(0, 0.5, this.liftT) * smooth(330, 120, up) * dt; }
    for (const q of this.tubes) q.k += (q.to - q.k) * Math.min(1, dt * 0.9); this.all = this.H.every(h => h.in);
    // (she asks him to rock his wings: over to one side and over to the other, and she sees it)
    if (n === 0 && this.heard.has('t62Hut') && !this.waved && C.flight) { const r = C.flight.right.y; if (r > 0.5) this.rolled[0] = this.t; if (r < -0.5) this.rolled[1] = this.t; if (this.rolled[0] && this.rolled[1] && Math.abs(this.rolled[0] - this.rolled[1]) < 5) { this.waved = true; this.once('t62Waved', 7, 0.3, 6); this.tell.toast('She saw that', 'good'); } }
    const i = HOLE[n]; if (i >= 0) {
      const h = this._lie(this.H[i]); if (!h.in) {
        const d = this._in(h); if (d != null) {
          if (i === 2 && this.kettle > 0.35) { if ((this.spitT ?? -9) < this.t - 5) { this.spitT = this.t; this.spit++; this.tell.toast('The steam blew it out: once more', 'bad'); this.once('t62Spit', 7, 0.3, 6); C.flight.pos.y += 0; C._hurt?.(this.pick({ easy: 4, normal: 7, hard: 11 }), 'heat'); } }
          else { this._drop(h); if (i === 2 && !this.spit) this.clean = 1; this.once(['t62Thumb', 't62Slot2', 't62In3', 't62In4', 't62In5'][i], 8, 0.4, 8); }
        } else if (i === 2) { const far = Math.hypot((h.x - this.map(P.pos, _q).x), h.z - _q.z); if (far < 1500 && this.kettle > 0.5) this.once('t62Wait', 7, 0, 3); }
      }
      f.complete = h.in && !P.dead && (i === 4 || P.pos.y > h.rim + 25 || h.d > h.mouth * 1.6 || this.pt > 200); if (h.in && i === 4) f.complete = this.t - this.tubes[4].at > 1.1; return;
    }
    if (n === 4) { this._aces(); return; }
    const m = this.map(P.pos, _q), d = Math.hypot(m.x - M.x, m.z - M.z); this.outD = d; f.left = this.gone ? undefined : Math.max(0, this.when - this.t);
    if (!this.gone && this.t >= this.when) { this.gone = true; this.tell.boom?.(this.world(M.x, M.z, 2000, _v), 1, 'eruption'); if (d < 430 && !P.dead) { C._hurt?.(this.pick({ easy: 25, normal: 45, hard: 65 }), 'hit'); this.tell.toast('She got you', 'bad'); } else { this.clear = true; } this.once('t62Cough', 8, 1.0, 8); if (d >= 430 && !P.dead) this.after3(1.3, () => this._look()); this.after3(6.5, () => this.once('t62Pull', 7, 0, 10)); this.after3(12, () => this.once('v62Pumps', 7, 0, 9)); }
    if (this.film) { if (this.tell.boss?.()?.film !== this.film) this.film = null; else this._eye(this.t - this.when); }
    f.complete = !!this.gone && !P.dead && this.t - this.when > 16.5 && d > 1500;
  }
  // The cough is behind him: for five seconds he sees it all the same, from before his own nose, himself in front of it. (Any press ends it; src/boss.js, `glimpse`)
  _look() { const B = this.tell.boss?.(); if (!B?.glimpse) return; this.eyeV = new THREE.Vector3(); this.eyeA = new THREE.Vector3(); this._eye(0); if (B.glimpse({ s: 5.6, eye: this.eyeV, at: this.eyeA, fov: 46 })) this.film = B.film; }
  _eye(t) { const p = this.C.player.pos, m = this.world(M.x, M.z, 2100, _w), dx = p.x - m.x, dz = p.z - m.z, l = Math.hypot(dx, dz) || 1, far = 34 + 4 * t; this.eyeV.set(p.x + dx / l * far - dz / l * 9, p.y + 5 - t, p.z + dz / l * far + dx / l * 9); this.eyeA.set(m.x, m.y + 350 + 150 * Math.min(7, t), m.z); this.film?.eye.copy(this.eyeV); }
  // The Kettle: puffs, all the while; white and quick, a dome that climbs out of its mouth
  _steam(dt) {
    const h = this.H[2], u = this.t % (PUFF.on + PUFF.off); this.kettle = u < PUFF.on ? smooth(0, 0.5, u) * smooth(PUFF.on, PUFF.on - 0.7, u) : 0; const V = this.thing('volcano');
    // (SMOKE's steam, a column for each puff: it stops at the mouth and what is in the air rises on and goes)
    if (V?.steam) { const nth = Math.floor(this.t / (PUFF.on + PUFF.off)); if (u < PUFF.on - 0.5 && this.puffN !== nth && this.phase <= 3) { this.puffN = nth; this._lie(h); const p = this.world(h.x, h.z, h.rim - 40, _w); this.puff = V.steam({ x: p.x, z: p.z, y: p.y, high: 380, slow: 5, r0: 74, grow: 0.30, spread: 0.2, wind: 8, hold: 9, pale: 0.95, life: 11 }); this.tell.boom?.(p, 1, 'steamPuff'); } else if (u >= PUFF.on - 0.4 && this.puff) { this.puff.end?.(); this.puff = null; } return; }
    if (this.kettle > 0.1 && this.C.player.pos.y < 4000 && (this.stT = (this.stT ?? 0) - dt) <= 0) { this.stT = 0.09; this._lie(h); const p = this.world(h.x + rnd(38), h.z + rnd(38), h.rim - 60, _w); if (p.distanceToSquared(this.C.player.pos) < 6.4e7) this.C._spawn?.('foam', p, 7 + rnd(6), 46 * this.kettle + 10 * Math.random(), -3 + rnd(6), 3.4, 18, 74); }
  }
  // Clinker: up out of the plume, all three; nobody dies of it. Hit hard enough, each goes back into the smoke, laughing; and after a while they've seen what they came for
  _clinker() {
    if (this.aces.length) return; const c = O5(-1500, -7000), N = 3, list = this.come(N, 'ace', c.x, c.z, 900, O5(-2300, -500), { hold: 5, gap: 130, tough: this.pick({ easy: 0.95, normal: 1.25, hard: 1.5 }) }); this.aces = list.map((e, i) => { dress(this.C, e, i, { spoof: 0.15, flareAt: 0 }); return { e, i, full: e.maxHp }; });
    this.after3(4.5, () => this.once('c62Who', 7, 0, 7));
  }
  _aces() {
    const f = this.facts, max = this.pick({ easy: 60, normal: 75, hard: 90 }); let up = 0; f.total = this.aces.length;
    for (const a of this.aces) { if (a.gone) continue; if (!a.e.alive) { a.gone = true; this.felled = (this.felled ?? 0) + 1; continue; } if (a.e.hp < a.full * 0.62 || this.pt > max) { a.gone = true; a.hurt = a.e.hp < a.full * 0.62; for (const q of this.C.missiles ?? []) if (q.alive && q.target === a.e) q.target = null; a.e.hp = Math.max(a.e.hp, a.full * 0.4); this.home(a.e, 0.4, -1); if (a.hurt) this.beat = (this.beat ?? 0) + 1; if (!this.told5) { this.told5 = true; this.tell.toast('Back into the smoke', 'good'); } continue; } up++; }
    f.done = f.total - up; f.complete = this.pt > 6 && up === 0; if (f.complete) this.once('c62Bye', 8, 0, 6);
  }
  _cough() {
    if (this.when) return; const w = this.pick({ easy: 6.5, normal: 5.5, hard: 4.8 }); this.when = this.t + w; this.gone = false; const V = this.thing('volcano'); try { V?.blow?.({ k: 0.75, wait: w, bombs: 16 }); } catch (e) { console.warn('It did not cough:', e); } this.tell.boom?.(this.world(M.x, M.z, 1900, _v), 1, 'rumbleUp'); this.tell.toast('Out! Out! Out!', 'bad');
  }
  points(put, n) {
    const i = HOLE[Math.max(0, n)]; if (i >= 0) { const h = this._lie(this.H[i]); if (h.in) return;
      if (i === 3) { const m = this.map(this.C.player.pos, _q), e = Math.abs(m.x - h.x), s = m.x > h.x + 800 ? 1 : -1; if (Math.abs(m.z - h.z) > 60 + 0.32 * e || e < 260 && Math.abs(m.z - h.z) > 90) { const g = this.world(h.x + s * 1500, h.z, 0, _v); this.m.words.Line = 'LINE UP'; put(g.x, 90, g.z, 'Line'); return; } }          // (the arch is flown through from the west or the east: first out to where it stands open before him)
      const p = this.world(h.x, h.z, 0, _v); this.m.words[h.name] = i === 2 ? (this.kettle > 0.2 ? 'WAIT' : 'NOW') : h.word; put(p.x, h.under ? h.under * 0.5 : Math.max(h.floor + 25, h.go - 30), p.z, h.name); }
    else if (n === 6 && !this.gone) { const p = this.world(-3400, -3200, 0, _v); put(p.x, 2200, p.z, 'Out'); }
  }
  driven(e) { if (this.aces.some(a => a.e === e)) { this.leaving.delete(e); return; } super.driven(e); }          // (Clinker's going home is counted by us)
  rows() { const k = this.H.filter(h => h.in).length; return [['Thermometers', `${k} of 5`, k * 600], ...(this.deepN ? [['Down the middle', String(this.deepN), this.deepN * 150]] : []), ...(this.waved ? [['Waved back', 'Yes', 150]] : []), ...(this.clean ? [['Between two puffs', 'Yes', 300]] : []), ...(this.beat ? [['Clinker sent home', String(this.beat), this.beat * 400]] : []), ...(this.clear ? [['Out from under it', 'Yes', 700]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), done: this.H.filter(h => h.in).map(h => h.i), deepN: this.deepN, clean: this.clean }; }
  tellTest() { const n = HOLE[Math.max(0, this.phase)], h = n >= 0 ? this.H[n] : null; return `${h ? `${h.name} ${Math.round(h.d ?? 0)} m off, rim ${Math.round(h.rim ?? 0)} go ${Math.round(h.go ?? 0)} floor ${Math.round(h.floor ?? 0)}` : ''} in ${this.H.filter(h => h.in).length} kettle ${this.kettle.toFixed(1)} aces ${this.aces.filter(a => !a.gone).length}`; }
  release() { super.release(); for (const a of this.aces) if (a.e.alive) this.C.remove?.(a.e); this.aces.length = 0; this.puff?.end?.(); this.puff = null; const H = this.thing('perch'); if (H) H.drum = 1; }
}
void HOLM;
