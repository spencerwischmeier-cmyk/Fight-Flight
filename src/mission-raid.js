// "Lights Out", the fourteenth mission: a night raid on the harbour the courier showed the way to, under the east wall of Hoarfell (Cleftmoor until round 33). Gunners there can
// hit only what a lamp is on, so there are two ways to fly it: in the dark, slow and dry (a burner is a lamp too), or fast through the beams. The
// power house on the beach feeds four of the six lamps; two hulls lie on the slip; then somebody has to be fetched off the mole.
// `Raid` below is what runs it: the lamps (src/searchlight.js, as the hideout and the cruiser have them), the gunners who sleep while he is in the
// dark, and Drover One (src/mission-drover.js). src/mission-lamps.js draws the beams. No page in it: it runs in Node.
import * as THREE from 'three';
import { wrap } from './mission-logic.js';
import { Hunters, sendAt } from './mission-hunters.js';
import { FlyingBoat } from './mission-drover.js';
import { Searchlights } from './searchlight.js';
import { sleep, wake } from './mission-low.js';

const MOLE = [-1050, 1900], POWER = [-2200, 1920];          // metres from the goal: where Drover sits down, and the power house on the beach
export const LIGHTSOUT = {
  id: 'lights-out', name: 'Lights Out', place: 'Under Hoarfell', area: 'north', sky: 'night', kind: 'night raid', act: 2,
  // its own hour: a night with no moon, no stars and no northern lights: cloud over all of it, snow coming down through the beams
  light: { night: { stars: 0, lights: 0, mie: 0.7, ms: 1.0, snows: 0.22, disc: 0, veilK: 0.9, veilTint: [0.9, 0.95, 1.05], landAmb: 3.8, air: 0.45, cloudAmb: 1.0, cloudSun: 0.7, tint: [1.45, 1.9, 2.7], caps: [0.6, 0.3], cloud: { kind: 'deck', lift: 250, dense: 1, fill: 0.34, ragged: 0.045, billow: 1, drift: 7, clear: 0.15, whole: 0.45, cover: 0.97, thick: [0.08, 0.20] } } }, hour: 'Night, snow',
  medal: { id: 'clear-lights-out', name: 'Lights Out', text: 'Put out the lamps and break the two hulls.' },
  blurb: 'Two hulls lie in the hidden harbour. They must never float.',
  checkpoints: true,
  brief: ['a24Brief1', 'v24Brief2', 'a24Brief3'],
  expect: 'Their gunners can hit only what a lamp is on. Fast is loud and a burner is loudest, and the lamps turn to it: go in slowly, out of the beams. The power house first, and four lamps of six go out.',
  suits: { by: 'turn', text: 'One that turns well does best: out of a beam, and round again close in.' },
  lives: 5, ranks: { S: 13000, A: 11300, B: 8500, easy: { S: 10900, A: 9600, B: 7500 }, hard: { S: 16500, A: 13200, B: 9300 } }, worth: { fuel: 500, gun: 350, missile: 450 },
  whys: { drover: 'Drover One was shot down' },
  hints: { drover: 'Meet each flight before it reaches Drover One. A lock or a hit turns it on you.', down: 'In a beam, turn hard across it and go low. Without the power house there are only the two ships\' lamps left.' },
  bar: 'Lit',
  goal: { island: 'Hoarfell', reach: 500, town: { x: 1414, z: 10280, name: 'The harbour' } },
  ship: { x: 5200, z: 13500, toward: { x: 0, z: 1500 }, speed: 6 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: 4850, y: 190, z: 12700, toward: { x: 0, z: 1500 } } },
  raid: {
    // the lamps: where each stands, how high over what is under it, which way it looks at rest (degrees, 0 toward -z, 90 toward -x), and what feeds it: the power house, or a warship (its number)
    lamps: [{ x: -2150, z: 1990, up: 9, h: -100, by: 'power' }, { x: -1952, z: -610, up: 10, h: -80, by: 'power' }, { x: -2300, z: -1050, up: 9, h: -70, v: -0.16, by: 'power' }, { x: -2130, z: 640, up: 9, h: -95, v: -0.2, by: 'power' }, { ship: 0, up: 34, h: -140 }, { ship: 1, up: 34, h: -40 }],
    warships: [{ x: -150, z: 1150, heading: 80 }, { x: 250, z: -1350, heading: 110 }], hulls: [{ x: -1450, z: -330, heading: 88 }, { x: -1250, z: 120, heading: 95 }],
    mole: MOLE, run: [0.27, -0.963], armour: { easy: 560, normal: 460, hard: 380 }, load: 30, clear: 5500,
  },
  calls: { win: 'a24Win' },
  phases: [
    {
      goal: 'Put out the lights', plan: 'Go in dark, and hit the power house on the beach', mood: 'low',
      objective: { type: 'job' },
      groups: [
        { ships: [], job: true },
        { sites: [{ kind: 'fuel', x: POWER[0], z: POWER[1] }, { kind: 'gun', x: -2080, z: 2060, beside: true }, { kind: 'gun', x: -1960, z: -600 }, { kind: 'gun', x: -2300, z: -1100 }, { kind: 'missile', x: -2060, z: 800 }] },
      ],
      start: { toast: 'No burner near the harbour', say: 'a24Go' },
      tips: [{ at: 16, toast: 'Stay out of the beams' }],
      done: { toast: 'Power house gone: four lamps are out', say: 'a24Dark' }, rest: 0,
    },
    {
      goal: 'Break the two hulls', plan: 'Sink the two hulls on the slip',
      objective: { type: 'job' },
      groups: [{ n: 2, at: 14, kind: 'fighter', bearing: 60, distance: 6500, height: 1600, hold: 8, toast: 'Two fighters are up' }],
      tips: [{ at: 5, toast: 'The hulls: missiles, or rockets' }],
      done: { toast: 'Both hulls are burning', say: 'a24Hulls' }, rest: 2,
    },
    {
      goal: 'Cover Drover One', plan: 'Cover Drover One while he waits at the pier',
      objective: { type: 'job' }, mood: 'boss',
      groups: [{ n: 2, at: 12, job: true, kind: 'fighter', from: 60, run: 7500, toast: 'Two fighters, from the sea' }, { n: 3, at: 48, job: true, kind: 'drone', from: 110, run: 6500, toast: 'Drones, low on the water' }, { n: 2, at: 78, job: true, kind: 'fighter', from: 175, run: 7500, toast: 'Two more, from behind him' }],
      start: { toast: 'Drover One is coming in', say: 'v24Found' },
      tips: [{ at: 6.5, say: 'd24In' }],
      done: { toast: 'Drover One is off the water', say: 'a24Hello' }, rest: 0,
    },
    {
      goal: 'Get out to sea', plan: 'Get out: all of them are awake now',
      objective: { type: 'job' }, mood: 'boss',
      groups: [{ n: 1, at: 3, kind: 'ace', bearing: 25, distance: 7500, height: 1700, hold: 7 }, { n: 2, at: 7, job: true, kind: 'fighter', from: -120, run: 6500, toast: 'Two fighters, after Drover' }],
      tips: [{ at: 4.5, say: 'v24Hello' }, { at: 11, say: 'c24Lost' }],
      done: { toast: 'They are clear', say: 'a24Out' }, rest: 0,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 6000, least: 14 }, mood: 'home',
      to: { x: 5200, y: 120, z: 13500, name: 'Morrow', ship: true }, at: { x: 1500, y: 900, z: 5000, toward: { x: 5200, z: 13500 } },
      tips: [{ at: 6, say: 'a24Home' }],
    },
  ],
};

const DEG = Math.PI / 180, _d = new THREE.Vector3();
// In the dark there is nothing to lock on to until he is close: that is what brings him in under the lamps. (k.shy: how fast a lock builds, by the distance; src/heli.js has the other use of it)
const CLOSE = 2200;
function shy(C, e, dist) { if (dist < CLOSE) return 1; if (C.target === e && dist < CLOSE * 1.5 && C.now > (C.shyT ?? 0)) { C.shyT = C.now + 25; C.toast?.('Too dark to lock from here: closer', 'info'); } return 0; }
const turned = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// The harbour's lamps: bigger than the hideout's, and worked by people with ears. Each sweeps, leans toward where he can be heard (fast is loud, a burner
// loudest, slow is hardly there), and one that comes across him stays with him as long as it can turn with him.
const REACH = 1900, EDGE = 0.08, HOLD = 0.32, HEARD = 2800;
class Lamps extends Searchlights {
  step(i, at, h, v, dt, loud = 0) {
    const L = this.lamps[i], P = this.C.player; if (L.out) { L.on = L.near = false; return; }
    _d.subVectors(P.pos, at); const d = _d.length(), wh = Math.atan2(-_d.x, -_d.z), wv = Math.asin(clamp(_d.y / Math.max(d, 1), -1, 1)), a = Math.abs(turned(wh - L.h)) * Math.cos(wv), b = Math.abs(wv - L.v), up = !P.dead && d < REACH && !this.C.landBetween?.(at, P.pos);
    const k = d < HEARD && !P.dead ? loud * (1 - 0.6 * d / HEARD) : 0;
    L.near = up && a < HOLD && b < HOLD; L.on = up && a < EDGE && b < EDGE; if (!L.near) { h += turned(wh - h) * k; v += (wv - v) * k; }
    L.h = turned(L.h + clamp(turned((L.near ? wh : h) - L.h), -this.slew * dt, this.slew * dt)); L.v += clamp((L.near ? wv : v) - L.v, -0.7 * this.slew * dt, 0.7 * this.slew * dt);
  }
}
export class Raid {
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.m = m; this.R = m.raid; this.goal = goal; this.tell = tell; const R = this.R, L = R.armour[combat.level?.id] ? combat.level.id : 'normal';
    this.facts = { at: -1, done: 0, total: 0, complete: false, left: undefined, far: undefined, failed: undefined }; this.t = 0; this.phase = -1; this.sure = 0; this.inLight = was?.inLight ?? 0; this.lit = 0; this.dark = !!was?.dark; this.hpWas = was?.hp ?? 1;
    this.warships = []; this.hulls = []; this.asleep = null; this.wasHulls = was?.hulls ?? null; this.hunters = new Hunters(combat); this.lights = new Lamps(combat, R.lamps.length, 0.52); this.lights.begin();
    this.lampAt = R.lamps.map(() => new THREE.Vector3()); this.mole = new THREE.Vector3(goal.x + R.mole[0], 0, goal.z + R.mole[1]); this._here(this.mole);
    this.boat = new FlyingBoat(combat, { spot: this.mole, run: R.run, load: R.load, armour: R.armour[L], away: { x: m.ship.x - R.mole[0], z: m.ship.z - R.mole[1] } }, what => { if (what === 'down') tell.say('d24Down', 7, 0.6, 8); else if (what === 'load') tell.say('d24Aboard', 7, 0, 7); });
    this.beams = tell.beams?.(R.lamps.length) ?? null; this.floats = tell.raft?.(this.mole, true) ?? null;
    if (this.dark) { tell.harbour?.()?.power?.(false); for (let i = 0; i < R.lamps.length; i++) if (R.lamps[i].by === 'power') this.lights.lamps[i].out = true; }          // (the quay's own lamps and lit doors too: src/harbour.js)
    if (was) { const s = m.phases[2].at ?? { x: 2200, y: 700, z: 4200 }; tell.setOff(goal.x + s.x, s.y, goal.z + s.z, -s.x + R.mole[0], -s.z + R.mole[1]); }
    this.fresh = !was;
  }
  _here(p) { const P = this.C.player.pos; p.x = P.x + wrap(p.x - P.x); p.z = P.z + wrap(p.z - P.z); return p; }
  get drover() { return this.boat.f; }
  // The two warships and the two hulls. (Asked for by the first part; and again, for whatever was still afloat, when the mission is taken up later.)
  ships() {
    const C = this.C, R = this.R, P = C.player.pos, W = s => ({ x: P.x + wrap(this.goal.x + s.x - P.x), z: P.z + wrap(this.goal.z + s.z - P.z), heading: s.heading, speed: 0, calm: true }), left = this.wasHulls ?? 2;
    const list = C.spawnShips?.([...R.warships.map(s => ({ kind: 'escort', ...W(s) })), ...R.hulls.slice(0, left).map(s => ({ kind: 'cargo', ...W(s) }))]) ?? [];
    for (const e of list) if (e.kind === 'cargo') { e.k = this._hull ??= { ...e.k, name: 'Hull', many: 'hulls', tag: 'HULL', shy }; this.hulls.push(e); } else { e.k = this._guard ??= { ...e.k, gunSpread: e.k.gunSpread * 0.8, mslEvery: e.k.mslEvery * 1.4 }; this.warships.push(e); }
    this.moored = true; return list.length;
  }
  // The lamps, once a frame: where each stands, where it looks, whether it has found him. And the gunners: awake while he is lit, and for a moment after.
  _lamps(dt) {
    const C = this.C, R = this.R, P = C.player, L = this.lights, G = C.ground; L.burning = true;
    const loud = clamp((P.speed - 190) / 260, 0, 0.6) + 0.5 * clamp(this.tell.boost?.() ?? 0, 0, 1);
    const flash = (this.shine = (this.shine ?? 0) - dt) <= 0; if (flash) this.shine = 0.2;
    for (let i = 0; i < R.lamps.length; i++) {
      const l = R.lamps[i], at = this.lampAt[i], S = l.ship != null ? this.warships[l.ship] : null;
      if (l.ship != null) { if (!S?.alive) { if (this.moored) L.lamps[i].out = true; continue; } at.copy(S.pos); at.y = l.up; }
      else { at.set(this.goal.x + l.x, 0, this.goal.z + l.z); this._here(at); if (!this.high) this.high = []; at.y = (this.high[i] ??= Math.max(0, G?.(at.x, at.z) ?? 0)) + l.up; }
      const h = l.h * DEG + Math.sin(this.t * 0.23 + i * 1.7) * 0.85, v = (l.v ?? 0.1) + Math.sin(this.t * 0.31 + i * 2.3) * 0.1;
      L.step(i, at, h, v, dt, loud);
      if (flash && !L.lamps[i].out && _d.subVectors(P.pos, at).lengthSq() < 49e6) C._spawn?.('flash', at, 0, 0, 0, 0.34, 1.6, 2.2);          // (the lamp itself, a point of light from any side)
      if (!L.lamps[i].out && _d.subVectors(P.pos, at).lengthSq() < 9e6) for (const t of C.tracers?.items ?? []) if (t.alive && !t.foe && !t.by) L.struck(i, at, t);
    }
    const had = L.caught; L.end(dt); if (L.caught && !had && this.phase < 3 && !(this.saidT > this.t)) { this.saidT = this.t + (this.litN = (this.litN ?? 0) + 1) * 30; this.tell.say('a24Lit', 6, 0, 4); }
    if (L.caught) { this.inLight += dt; this.lit = 3; } else this.lit = Math.max(0, this.lit - dt);
    this.sure = this.lit / 3;
    const asleep = this.lit <= 0; if (asleep !== this.asleep || (this.doze = (this.doze ?? 0) - dt) <= 0) { this.asleep = asleep; this.doze = 1; for (const e of this.warships) if (e.alive) (asleep ? sleep : wake)(e); for (const e of this.tell.targets?.() ?? []) if (e.alive) (asleep ? sleep : wake)(e); }
    this.beams?.lay(this.lampAt, L.lamps, L.caught);
  }
  send(g) {
    const a = g.from * DEG, [ux, uz] = this.R.run, c = Math.cos(a), s = Math.sin(a), M = this.mole, x = M.x + (ux * c - uz * s) * g.run, z = M.z + (uz * c + ux * s) * g.run, D = this.drover;
    const list = sendAt(this.C, g.n, g.kind, x, g.kind === 'drone' ? 500 : 1500, z, M.x - x, M.z - z, 6, 300); if (D) for (const e of list) this.hunters.add(e, D); return list.length;
  }
  // (the guns on the shore shoot straighter than most: they have only to follow a beam)
  _power() { let n = 0; for (const e of this.tell.targets?.() ?? []) if (e.alive && e.kind === 'gun' && !this.asleep && !e.k.sure) { const k = e.k.awake ?? e.k; e.k = this._gun ??= { ...k, sure: true, gunSpread: k.gunSpread * 0.7, flakEvery: k.flakEvery * 0.75, flakHit: k.flakHit * 1.25 }; } else if (e.alive && e.kind === 'fuel') { n++; if (e.k.tag !== 'POWER') { e.k = { ...(e.k.awake ?? e.k), name: 'Power house', many: 'power houses', tag: 'POWER', shy }; } } return n; }

  update(dt, run) {
    const C = this.C, f = this.facts, now = run.phase; this.t += dt; f.at = now; this._here(this.mole);
    if (this.phase !== now) {
      this.phase = now; f.complete = false; f.left = f.far = undefined;
      if (now >= 1 && !this.moored) this.ships();
      if (now === 2) { this.boat.call(); if (!this.drover) f.complete = true; } else if (now === 3 && !this.drover) this.boat.call(true, this.hpWas);
    }
    if (now < 4) this._lamps(dt); else { this.sure = null; this.beams?.hide(); }
    if (!this.beams && (this.ask = (this.ask ?? 1) - dt) <= 0) { this.ask = 1; this.beams = this.tell.beams?.(this.R.lamps.length) ?? null; this.floats ??= this.tell.raft?.(this.mole, true) ?? null; }          // (begun without its briefing: the script may still be on its way)
    if (this.floats && now >= 2) this.floats.carry(this.drover);
    this.hunters.update(dt);
    const d = this.drover; if (d) { this.hpWas = d.alive ? d.hp / d.maxHp : this.hpWas; if (!d.alive && now < 4) { f.failed = 'drover'; return; } }
    if (now === 0) {
      const n = this._power(); if (n) this.seen = true; if (!this.minded && this.fresh && _d.subVectors(this.mole, C.player.pos).setY(0).lengthSq() < 3900 * 3900) { this.minded = true; this.tell.say('v24Mind', 6, 0, 6); }          // (said as he comes in under it, however long that took him)
      f.complete = !!this.seen && n === 0;
      if (f.complete && !this.dark) { this.dark = true; this.tell.harbour?.()?.power?.(false); for (let i = 0; i < this.R.lamps.length; i++) if (this.R.lamps[i].by === 'power') { this.lights.lamps[i].out = true; this.lights.lamps[i].on = this.lights.lamps[i].near = false; } }
    } else if (now === 1) { let n = 0; for (const e of this.hulls) if (e.alive) n++; f.total = 2; f.done = 2 - n; f.complete = n === 0; }
    else if (now === 2) { if (d) { f.left = this.boat.left(); f.complete = this.boat.stage === 'up' || this.boat.stage === 'gone'; } }
    else if (now === 3) { const off = d ? Math.hypot(d.pos.x - this.mole.x, d.pos.z - this.mole.z) : 9e9; f.far = Math.max(0, this.R.clear - off); f.complete = off > this.R.clear; }
  }
  kill() {} driven() {}
  // Drover is hit: he says so, twice at most
  shot() { if ((this.told ?? 0) < 2 && this.tell.say('d24Fire', 4, 0.3, 4, 40)) this.told = (this.told ?? 0) + 1; }
  owns() { return false; }
  has(f) { return !!f && f === this.drover; }
  rows() { const s = Math.round(this.inLight), kept = this.drover || this.phase > 3 ? Math.round(this.hpWas * 100) : 0; return [['In the light', s ? `${s} s` : 'Never', Math.max(0, 2000 - s * 60)], ['Drover One', kept ? `${kept}% whole` : '-', kept * 15]]; }
  mark(marks, pool, phase) {
    let n = 0; const was = marks.length, name = pool[0].name, to = this.m.phases[phase]?.to, put = (x, y, z, w) => { const k = pool[n]; k.x = x; k.y = y; k.z = z; k.name = w; marks[n++] = k; };
    if (to) { const S = this.tell.ship()?.pos; put(S ? S.x : this.goal.x + to.x, 60, S ? S.z : this.goal.z + to.z, to.name); }
    else if (phase <= 0) put(this.goal.x + POWER[0], 20, this.goal.z + POWER[1], 'Power house');
    else if (phase === 1) { for (const e of this.hulls) if (e.alive) put(e.pos.x, 30, e.pos.z, 'Hull'); }
    else if (phase === 2) put(this.mole.x, 20, this.mole.z, 'The mole');
    marks.length = n; return was !== n || (n > 0 && name !== pool[0].name);
  }
  keep() { let n = 0; for (const e of this.hulls) if (e.alive) n++; return { dark: this.dark, hulls: this.moored ? n : 2, hp: this.hpWas, inLight: this.inLight }; }
  release() { this.tell.harbour?.()?.power?.(true); this.boat.release(); this.floats?.remove?.(); this.beams?.hide(); this.lights.burning = false; if (this.lights.caught) this.C.emit?.('light', false); this.warships.length = this.hulls.length = 0; }
}
