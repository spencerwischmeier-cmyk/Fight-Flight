// "Landfall", the twenty-first mission and the first over the desert: off the Morrow's deck in the first light, the sky over the shore, then the guns on the jetties of
// Kettle Point. Halfway through somebody nobody has met turns up in three aircraft older than he is, and flies round and round over the guns with every lamp on: whoever is
// looking up at Tamarisk is not looking at him. That is the mission's own trick: while she is over them the gunners fire at her, and he goes in.
// `Landfall` runs it. No page in it: it runs in Node.
import { Sand, at, foe, pal, me, pt, sites } from './mission-sand.js';
import { Tamarisk } from './tamarisk.js';
import { sleep, wake } from './mission-low.js';

const K = at('Kettle Point'), SHIP = K(-20400, 19300), LAND = K(-14300, 14300);
export const LANDFALL = {
  id: 'landfall', name: 'Landfall', place: 'Kettle Point', sky: 'dawn', kind: 'strike', act: 3, area: 'desert',
  blurb: 'The Charter\'s oil goes out by this harbour. Open the door.',
  medal: { name: 'Landfall', text: 'Silence the guns of Kettle Point.' },
  checkpoints: true,
  brief: ['a31Brief1', 'v31Brief2', 'a31Brief3'],
  expect: 'Drones and four fighters over the shore, then nine targets round the harbour. When the old aircraft come, watch the guns: while they fire at Tamarisk they do not fire at you.',
  suits: { by: 'missiles', text: 'One that carries many missiles does well: there is much to hit and little time to turn.' },
  lives: 4, par: 240, ranks: { S: 15500, A: 13800, B: 11000, easy: { S: 12400, A: 11000, B: 8800 }, hard: { S: 19000, A: 16500, B: 12500 } },
  hints: { down: 'Wait until the guns turn to Tamarisk, then go in. She is over them for a quarter of a minute at a time.' },
  goal: { island: 'Kettle Point', reach: 2600 },
  ship: { ...SHIP, toward: LAND, speed: 6 }, from: 'carrier', home: 'carrier',
  start: { at: { ...SHIP, y: 190, toward: LAND } },
  calls: { win: 'a31Win' },
  phases: [
    {
      goal: 'Clear the sky over the shore', plan: 'Clear the sky over the shore', mood: 'dawn',
      objective: { type: 'destroyAll' },
      groups: [{ n: 3, kind: 'drone', run: 2600, side: 12, height: 900, hold: 9 }, { n: 2, at: 15, kind: 'fighter', run: 5200, side: 150, height: 2000, hold: 8, toast: 'Two fighters, from inland' }, { n: 2, at: 36, kind: 'fighter', run: 6000, side: -140, height: 2300, hold: 8, toast: 'Two more, on the right', say: 'v31Two' }],
      start: { toast: 'Drones over the harbour', say: 'a31Go' },
      tips: [{ at: 9, say: 'v31Count' }, { at: 24, say: 'q31One' }],
      done: { toast: 'The sky is clear. The guns are not', say: 'a31Sky' }, rest: 3,
    },
    {
      goal: 'Silence the harbour guns', plan: 'Silence the guns round the harbour', mood: null,
      objective: { type: 'targets' }, at: { ...K(-18600, 17800), y: 900, toward: { x: 0, z: 0 } },
      groups: [
        { sites: [{ kind: 'gun', ...K(-14300, 14100) }, { kind: 'gun', ...K(-13500, 14900) }, { kind: 'gun', ...K(-14500, 13000) }, { kind: 'gun', ...K(-12500, 14500) }, { kind: 'missile', ...K(-12600, 13500) }, { kind: 'missile', ...K(-13900, 12500) }, { kind: 'radar', ...K(-12700, 12500) }, { kind: 'fuel', ...K(-13300, 13400) }, { kind: 'fuel', ...K(-13210, 13400), beside: true }] },
      ],
      tips: [{ at: 6, toast: 'The radar helps their missile sites: take it early' }],
      done: { toast: 'Kettle Point has stopped shooting', say: 'a31Guns' }, rest: 3,
    },
    {
      goal: 'Hold the shore', plan: 'Hold the shore against what comes from the Saltglass', mood: 'boss',
      objective: { type: 'destroyAll' }, at: { ...K(-16500, 16200), y: 1400, toward: { x: 0, z: 0 } },
      groups: [{ n: 2, at: 1, kind: 'fighter', run: 7500, side: 178, height: 2200, hold: 8 }, { n: 1, at: 16, kind: 'ace', run: 8000, side: 160, height: 2600, hold: 8, toast: 'An ace, with the light behind him' }, { n: 2, at: 22, kind: 'fighter', run: 8000, side: -165, height: 1800, hold: 9 }],
      start: { toast: 'Five from the Saltglass', say: 'v31Five' },
      tips: [{ at: 13, say: 't31Stay' }, { at: 34, say: 'q31Six' }],
      done: { toast: 'The shore is ours', say: 'a31Shore' }, rest: 2,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow', mood: 'home',
      objective: { type: 'reach', within: 5000, least: 14 }, at: { ...K(-14500, 14500), y: 1400, toward: SHIP },
      to: { ...SHIP, y: 120, name: 'Morrow', ship: true },
      tips: [{ at: 4, say: 't31Name' }, { at: 12, say: 'a31Home' }],
    },
  ],
  plan: m => {
    const S = pt(SHIP), t = q => { const p = K(...q); return [p.x, p.z]; };
    return { centre: [-1600, 1300], span: 26000, aims: ['Drones|Fighters', 'Guns on the shore|Radar', 'From the Saltglass', 'The Morrow'], lines: [
      [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 1700, name: 'Kettle Point' }, look: { at: [0, 0], d: 1.2, yaw: -30, pitch: 28 } }, { t: 0.4, ...pal('cargo', 1, 'The Morrow', S, [S[0] * 0.8, S[1] * 0.8], 0), look: { at: [-3500, 2800], d: 1.8, yaw: 20 } }, { t: 0.6, ...me([S, [S[0] * 0.5, S[1] * 0.5], [-900, 700]], 700) }],
      [{ t: 0.05, ...foe('drone', 3, 'Drones', [2600, -1800], [-1800, 1500], 900) }, { t: 0.3, ...foe('fighter', 4, 'Fighters', [6000, -4200], [500, -300], 2200), look: { at: [1500, -1200], d: 1.9, yaw: 40 } }, { t: 0.6, side: 'foe', sites: sites(m, ['gun', 'missile']), name: 'Guns on the shore', look: { at: [0, 0], d: 0.9, yaw: 60, pitch: 32 } }, { t: 0.75, side: 'goal', sites: sites(m, ['radar', 'fuel']), name: 'Radar' }],
      [{ t: 0.1, ...foe('ace', 1, 'From the Saltglass', t([-3000, 11500]), t([-11800, 13400]), 2600, { with: 2 }), look: { at: [3200, -800], d: 2.1, yaw: -50 } }],
    ] };
  },
};

const OVER = 1450;          // so near the middle of the harbour, she is what they look at (m)
export class Landfall extends Sand {
  constructor(...a) { super(...a); this.plain = true; this.friends = new Tamarisk(this, { hp: 1500 }); this.drawn = null; this.hits = this.was?.hits ?? 0; this.passes = 0; this.wreckedWas = 0; }
  begin(n, run) {
    this.wreckedWas = run.wrecked;
    if (n === 1) this.after3(this.was ? 4 : 15, () => this._come());
    if (n === 2) { this._look(false); if (!this.friends.list.length) this._come(true); this.friends.round(-600, 300, 1500, 420); }
    if (n === 3) this.friends.round(0, 0, 1100, 260);
  }
  // Three old aircraft out of the inland dawn, straight over the guns
  _come(quiet = false) {
    const p = K(-7600, 8600), q = K(-13700, 13900); this.friends.call(p.x, p.z, 190, q); if (quiet) return;
    // (in over the jetties, out over the water, round, and in again from another side)
    this.friends.along([[...[K(-13700, 13900)].map(v => v.x), 150, K(-13700, 13900).z], [-2600, 150, 1500], [-2100, 160, -2000], [250, 140, 100], [2300, 170, 1400], [600, 160, 2500], [-150, 140, -100], [1700, 170, -2300]]);
    this.tell.toast('Three aircraft, low, from inland', 'info'); this.once('a31Who', 7, 0.3, 9); this.once('t31Hello', 7, 5, 14);
  }
  // Whose turn it is to be shot at: theirs, while the first of them is over the harbour
  _look(on) {
    if (on === this.drawn) return; this.drawn = on; const T = this.tell.targets?.() ?? [], lead = this.friends.lead; for (const e of T) if (e.alive && e.k.gunRange + e.k.mslRange > 0 || e.k.awake) (on ? sleep : wake)(e);
    if (on && lead) { this.passes++; if (this.passes <= 3 || this.passes % 2) this.tell.toast('They are all firing at Tamarisk: go in now', 'good'); if (this.passes === 1) this.once('t31Lamps', 6, 0.6, 7); else if (this.passes === 3) this.once('w31Mad', 5, 0.5, 6); } else if (!on && this.passes) this.tell.toast('She is past: they are looking for you again', 'info');
  }
  step(dt, n, run) {
    if (n !== 1) return; const L = this.friends.lead, C = this.C;
    if (run.wrecked > this.wreckedWas) { if (this.drawn) this.hits += run.wrecked - this.wreckedWas; this.wreckedWas = run.wrecked; }
    if (!L) return; const mid = this.here(0, 0), d = this.far(L.pos, mid), over = d < OVER + (this.drawn ? 250 : 0) && L.pos.y - this.land(L.pos.x, L.pos.z) < 500;
    this._look(over);
    // (what they fire at her: tracer from whichever gun is next, behind her, always a little behind her)
    if (over && (this.shot = (this.shot ?? 0) - dt) <= 0) { this.shot = 0.09; const G = (this.tell.targets?.() ?? []).filter(e => e.alive && e.kind === 'gun'), e = G[(this.turn = ((this.turn ?? 0) + (Math.random() < 0.12 ? 1 : 0))) % (G.length || 1)]; if (e && C.tracers?.fire) this._round(e, L); }
  }
  _round(e, L) {
    const C = this.C, v = this._v ??= L.vel.clone(), p = this._q ??= L.pos.clone(), l = Math.max(200, L.pos.distanceTo(e.pos)), late = 0.5 + Math.random() * 0.5; p.copy(e.pos); p.y += 6;
    v.copy(L.pos).addScaledVector(L.vel, l / 880 - late).sub(p); v.x += (Math.random() - 0.5) * 40; v.y += (Math.random() - 0.5) * 40; v.z += (Math.random() - 0.5) * 40; v.normalize().multiplyScalar(880);
    const r = C.tracers.fire(p, v, Math.min(3, l / 880 + 0.6)); if (r) { r.by = this.by ??= { friend: true, name: 'Tamarisk', kills: 0, alive: true }; r.foe = false; r.dmg = 0; r.dim = Math.random() < 0.5; }
    if (Math.random() < 0.06) { p.copy(L.pos).addScaledVector(L.vel, -late); p.y += (Math.random() - 0.3) * 60; C._spawn?.('flash', p, 0, 0, 0, 0.1, 5, 12); C._spawn?.('soot', p, 2, 0, 2, 5, 6, 22); }
  }
  has(f) { return this.friends.has(f); } shot() {}
  rows() { return this.hits ? [['While they looked up', String(this.hits), this.hits * 200]] : []; }
  keep() { return { ...super.keep(), hits: this.hits }; }
  release() { this._look(false); this.friends.release(); }
}
