// "Ninewells", the twenty-second: the oil field is to be taken away from the Charter and not broken, because the wells are Tamarisk's. Its guns stand between the derricks:
// what goes off near one sets it alight, whoever fired it, and that well burns until the act is over. Then the Quartermaster writes the field off, and sends lorries round to burn
// what is left: small, quick, and never far from what must not be hit. Then Tamarisk come to count their wells, and somebody has to keep the sky over them.
// `Wells` runs it. No page in it: it runs in Node.
import { Sand, at, foe, pal, me, sites, clamp } from './mission-sand.js';
import { Tamarisk } from './tamarisk.js';
import { Rides, Road } from './rides.js';
import * as THREE from 'three';

const W = at('Ninewells'), RING = 900, D = Math.PI / 180;
export const WELLS = Array.from({ length: 9 }, (_, i) => [Math.round(RING * Math.sin(40 * i * D)), Math.round(-RING * Math.cos(40 * i * D))]);          // the nine derricks, metres from the middle of the field
const spot = (a, r) => ({ x: Math.round(r * Math.sin(a * D)), z: Math.round(-r * Math.cos(a * D)) });          // (a: degrees round from north, as the wells are numbered)
const START = W(-14200, 15600);
export const NINEWELLS = {
  id: 'ninewells', name: 'Ninewells', place: 'Ninewells', sky: 'noon', kind: 'strike', act: 3, area: 'desert',
  blurb: 'Take the oil field, and do not break it.',
  medal: { name: 'Nine Wells', text: 'Take Ninewells from the Charter.' },
  checkpoints: true,
  brief: ['a32Brief1', 't32Brief2', 'v32Brief3'],
  expect: 'Their guns stand between nine derricks. A missile that goes off beside a derrick sets it on fire. Close to a well, use the gun, or come in along the ring and not across it.',
  suits: { by: 'turn', text: 'One that turns well does best: in between the derricks and out again.' },
  lives: 4, par: 270, ranks: { S: 16400, A: 15200, B: 13000, easy: { S: 13500, A: 12900, B: 10500 }, hard: { S: 18500, A: 16700, B: 14000 } }, worth: { fuel: 0 },
  whys: { wells: 'Too many wells are burning' },
  hints: { wells: 'A missile bursts wide. Beside a derrick use the gun, or wait until the lorry is between two of them.', down: 'Come in low between two derricks: the guns on the far side cannot see you.' },
  goal: { island: 'Ninewells', reach: 2600 },
  start: { at: { x: -6900, y: 330, z: 1500, toward: { x: 0, z: 0 } } },
  wells: { burn: { easy: 7, normal: 6, hard: 5 }, each: 350, near: 80, fire: 11 },
  calls: { win: 'a32Win' },
  phases: [
    {
      goal: 'The guns, not the wells', plan: 'Take out the guns and the radar, and leave the wells standing',
      objective: { type: 'job' },
      groups: [
        { sites: [{ kind: 'gun', ...spot(20, 900) }, { kind: 'gun', ...spot(100, 900) }, { kind: 'gun', ...spot(180, 900) }, { kind: 'gun', ...spot(260, 900) }, { kind: 'missile', ...spot(140, 880) }, { kind: 'missile', ...spot(300, 880) }, { kind: 'radar', x: 0, z: 0 }] },
        { n: 2, at: 26, kind: 'fighter', bearing: 40, distance: 7500, height: 1800, hold: 8, toast: 'Two fighters, high' },
      ],
      start: { toast: 'Nine derricks: leave them standing', say: 'a32Go' },
      tips: [{ at: 8, toast: 'Near a derrick, use the gun' }, { at: 14, say: 't32Mine' }],
      done: { toast: 'The guns are out', say: 'v32Off' }, rest: 6,
    },
    {
      goal: 'Stop the lorries', plan: 'Stop the lorries that come to burn the wells', mood: 'boss',
      objective: { type: 'job' }, at: { x: -5200, y: 900, z: 800, toward: { x: 0, z: 0 } },
      start: { toast: 'Lorries, with charges, for the wells', say: 'q32Burn' },
      tips: [{ at: 6.5, say: 'a32Lorries' }],
      done: { say: 'a32Stopped' }, rest: 4,
    },
    {
      goal: 'Keep the sky for Tamarisk', plan: 'Keep the sky while Tamarisk count their wells', mood: null,
      objective: { type: 'job' }, at: { x: -5200, y: 1400, z: 800, toward: { x: 0, z: 0 } },
      start: { toast: 'Tamarisk are over the field', say: 't32Count' },
      done: { toast: 'The field is theirs' },
    },
  ],
  plan: m => ({ centre: [-900, 200], span: 19000, aims: ['Guns between them|Radar', 'Lorries', 'Tamarisk'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 1050, name: 'Ninewells' }, look: { at: [0, 0], d: 0.9, yaw: -25, pitch: 34 } }, { t: 0.45, side: 'foe', sites: sites(m, ['gun', 'missile']), name: 'Guns between them' }, { t: 0.65, side: 'goal', sites: sites(m, ['radar']), name: 'Radar' }, { t: 0.8, ...me([[-9600, 1500], [-3500, 700], [-700, 100]], 600), look: { at: [-3000, 500], d: 1.6, yaw: 20 } }],
    [{ t: 0.1, ...pal('fighter', 3, 'Tamarisk', [-5000, -5200], [-300, -500], 500), look: { at: [-1500, -1500], d: 1.5, yaw: 40 } }],
    [{ t: 0.1, ...foe('cargo', 2, 'Lorries', [4300, 900], [1000, 200], 0), look: { at: [1500, 200], d: 1.2, yaw: -60, pitch: 30 } }, { t: 0.5, ...foe('fighter', 4, 'Fighters', [6500, -4200], [900, -700], 2200) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3();
export class Wells extends Sand {
  constructor(...a) {
    super(...a); const B = this.m.wells, burnt = this.was?.burnt ?? []; this.B = B; this.limit = this.pick(B.burn); this.wells = WELLS.map(([x, z], i) => ({ i, x, z, hp: 100, burns: burnt.includes(i), pos: new THREE.Vector3() })); this.told = burnt.length;
    this.rides = new Rides(this); this.friends = new Tamarisk(this, { hp: this.pick({ easy: 520, normal: 420, hard: 340 }) }); this.stopped = this.was?.stopped ?? 0; this.sent = 0; this.crews = []; this.air = Array.from({ length: this.C.missiles.length }, () => ({ on: false, p: new THREE.Vector3() }));
  }
  get burning() { let n = 0; for (const w of this.wells) if (w.burns) n++; return n; }
  _place(w) { this.here(w.x, w.z, 0, w.pos); w.pos.y = w.y ??= this.land(w.pos.x, w.pos.z); return w.pos; }
  // A blast at p: does it take a derrick with it?
  _blast(p, reach, hit) { for (const w of this.wells) { if (w.burns) continue; const q = w.pos; if (Math.hypot(p.x - q.x, p.z - q.z) < reach && p.y - q.y < 75) this._hurt(w, hit); } }
  _hurt(w, n, by = '') {
    if (w.burns || (w.hp -= n) > 0) return; w.burns = true; const C = this.C; _v.copy(w.pos).setY(w.pos.y + 12); C.groundBlast?.(_v, 2.4); C.explode?.(_v, 2);
    const left = 9 - this.burning; this.tell.toast(`A well is burning: ${left} left`, 'bad'); this.tell.boom?.(_v, 1); this.tell.say(by === 'crew' ? 'a32Fired' : ['t32One', 't32Two', 't32Three'][Math.min(2, this.told++)], 7, 0.5, 6);
    if (this.burning >= this.limit) this.facts.failed = 'wells';
  }
  // The player's own missiles as they end, and his rounds as they pass: near a derrick they count, whatever they were meant for
  _watch() {
    const C = this.C, M = C.missiles; if (this.far(this.wells[0].pos) > 9000) return;
    for (let i = 0; i < M.length; i++) { const m = M[i], a = this.air[i]; if (!a) break; if (m.alive && m.mine) { a.on = true; a.p.copy(m.pos); } else if (a.on) { a.on = false; if (!m.alive) this._blast(a.p, this.B.near, 100); } }
    for (const t of C.tracers?.items ?? []) { if (!t.alive || t.foe || t.by || t.pos.y - this.wells[0].pos.y > 60) continue; for (const w of this.wells) if (!w.burns && Math.abs(t.pos.x - w.pos.x) < 9 && Math.abs(t.pos.z - w.pos.z) < 9) { this._hurt(w, 7); break; } }
  }
  // Before he fires at one that stands under a derrick: a word, while there is time for the gun
  _warn(dt) { const C = this.C, e = C.target; if ((this.warnT = (this.warnT ?? 0) - dt) > 0 || !e?.site || !C.locked || C.player.dead) return; for (const w of this.wells) if (!w.burns && Math.hypot(w.pos.x - e.pos.x, w.pos.z - e.pos.z) < this.B.near + 12) { this.warnT = 14; this.tell.toast('A derrick beside it: use the gun', 'bad'); return; } }
  // A well alight: a tall flame at its head and a column that stands over the field for the rest of the mission (src/columns.js, src/scars.js)
  _fires(dt) {
    if ((this.puff = (this.puff ?? 0) - dt) > 0) return; const n = this.burning; if (!n) return; this.puff = Math.max(0.045, 0.1 / n); let k = (this.nth = (this.nth ?? 0) + 1) % n; const C = this.C;
    for (const w of this.wells) if (w.burns && k-- === 0) {
      if (!w.smoke) { w.smoke = true; w.since = C.now; _v.copy(w.pos).setY(w.pos.y + 2); C.scars?.add?.(_v, w.pos.y, 16, 0.7, 900); }
      if (this.far(w.pos) > 9000) return; _v.copy(w.pos).setY(w.pos.y + 3 + Math.random() * 26); C._spawn?.('fire', _v, 2.5, 46 + Math.random() * 16, 1.5, 1.05, 8, 30); if (Math.random() < 0.12) { _v.y = w.pos.y + 24; C._spawn?.('glare', _v, 0, 20, 0, 0.5, 50, 80); } return;
    }
  }
  glow(S, cam, now) {
    const C = this.C, W = C.ribbons?.wind, p = this._f ??= new THREE.Vector3(); if (!W) return;
    for (const w of this.wells) if (w.burns && w.since != null) { const up = Math.min(1, (now - w.since) / 3); p.copy(w.pos); p.y += 10; C.scars.place(S, p, 4.6 * up, 3.4, 1, w.i * 0.137 + 0.05, now - w.since + 34, 1e6, 70, 980, 24, 190, W.x, W.z, w.pos.y, cam, now); const d = p.distanceTo(cam), b = 0.85 + 0.15 * Math.sin(now * 13 + w.i * 2); p.y += 26; S.add(p, Math.max(26, d * 0.006) * up, 9 * b, 3.4 * b, 0.7 * b, 0, 0, 0); }
  }
  // Two lorries at a time, each for a well that still stands: along the ring's outside to the last, then in
  _crew() {
    const free = this.wells.filter(w => !w.burns && !this.crews.some(r => !r.dead && r.well === w)); if (!free.length) return; const two = [];
    for (let k = 0; k < 2 && free.length; k++) { const w = free.splice((Math.random() * free.length) | 0, 1)[0], u = Math.hypot(w.x, w.z), out = 3.4, x = w.x * out, z = w.z * out; two.push({ kind: 'lorry', road: new Road([[x, z], [w.x * (1 + 26 / u), w.z * (1 + 26 / u)]]), speed: this.pick({ easy: 21, normal: 24, hard: 28 }), stop: RING * (out - 1) - 26, well: w, steady: true }); }
    this.rides.theirs(two).forEach((r, i) => { r.well = two[i].well; r.lit = 0; this.crews.push(r); }); this.sent++;
  }
  begin(n) {
    const f = this.facts;
    if (n === 1) { this.next = 0.5; this.crews.length = 0; this.sent = 0; }
    if (n === 2) {
      const p = W(-8000, 6200); this.friends.call(p.x, p.z, 260, { x: 0, z: 0 }); this.friends.round(0, 0, 1000, 230); this.flights = [[2, 'fighter', 6200, -3500, 5], [2, 'fighter', -3200, 6900, 24], [1, 'ace', 7000, 2200, 46]]; this.came = []; this.once('v32Hunt', 6, 6, 10);
    }
    void f;
  }
  step(dt, n) {
    const f = this.facts; for (const w of this.wells) this._place(w); this._watch(); this._fires(dt); if (f.failed) return; this._warn(dt);
    this.rides.update(dt, r => { if (r.well) { this.stopped++; if (this.stopped === 2) this.once('v32Count', 5, 0.5, 6); } });
    if (n === 0) { const T = this.tell.targets?.() ?? []; f.total = 7; if (this.pt > 0.5) { f.done = 7 - T.length; f.complete = T.length === 0; } if (f.done >= 3) this.once('q32Loss', 5, 1, 8); }
    else if (n === 1) {
      if (this.sent < 3 && (this.next -= dt) <= 0) { this._crew(); this.next = 21; if (this.sent === 2) this.tell.toast('Two more lorries, another side', 'bad'); }
      let live = 0; for (const r of this.crews) { if (r.dead || r.done) continue; live++; if (r.s >= r.stop - 4 && (r.lit += dt) > this.B.fire) { r.done = true; r.out = true; this._hurt(r.well, 200, 'crew'); r.stop = Infinity; r.speed = 0; this.C._kill?.(r.e, 'site', { kills: 0, name: 'The charge' }); } else if (r.lit > 0 && !r.told) { r.told = true; this.tell.toast('They are laying a charge: stop them', 'bad'); } }
      f.total = 6; f.done = this.crews.length - live; f.complete = this.sent >= 3 && live === 0;
    } else {
      for (let i = this.flights.length - 1; i >= 0; i--) if (this.pt > this.flights[i][4]) { const [c, kind, x, z] = this.flights.splice(i, 1)[0]; this.came.push(...this.come(c, kind, x, z, 1500, { x: 0, z: 0 }, { hold: 7, prey: this.friends.list[i % 3]?.alive ? this.friends.list[i % 3] : this.friends.lead })); this.tell.toast(kind === 'ace' ? 'An ace, for Tamarisk' : 'Two fighters, for Tamarisk', 'bad'); }
      f.total = 5; const left = this.up(this.came); f.done = this.came.length - left; f.complete = !this.flights.length && left === 0; if (f.complete) this.tell.note?.('sands-wells', this.wells.filter(w => w.burns).map(w => w.i).join());          // (what burns stands over the desert for the rest of the act: Sand._smoke)
      if (f.done >= 2) this.once(this.burning ? 't32Tally' : 't32Nine', 6, 1, 9);
    }
  }
  has(f) { return this.friends.has(f); } shot() { this.once('t32Hit', 6, 0.3, 5); }
  down(f) { if (this.friends.has(f)) this.once('t32Down', 7, 0.5, 8); }
  rows() { const n = 9 - this.burning, c = this.phase >= 2 ? this.friends.alive : 0; return [['Wells standing', `${n} of 9`, n * this.B.each], ['Lorries stopped', String(this.stopped), this.stopped * 250], ...(this.phase >= 2 ? [['Tamarisk still flying', `${c} of 3`, c * 300]] : [])]; }
  points(put, n) {
    if (n <= 0) { const p = this.here(0, 0); put(p.x, this.land(p.x, p.z) + 40, p.z, 'Ninewells'); }
    else if (n === 1) { for (const r of this.crews) if (!r.dead && !r.done) put(r.e.pos.x, r.e.base + 14, r.e.pos.z, r.lit > 0 ? 'Laying a charge' : 'Lorry'); }
    else { const L = this.friends.lead; if (L) put(L.pos.x, L.pos.y, L.pos.z, 'Tamarisk'); }
  }
  keep() { return { ...super.keep(), burnt: this.wells.filter(w => w.burns).map(w => w.i), stopped: this.stopped }; }
  release() { super.release(); this.rides.release(); this.friends.release(); }
}
void START; void clamp; void _w;
