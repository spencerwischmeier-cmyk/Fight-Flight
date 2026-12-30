// "Front Door", the seventy-first, and the first sight of the Charterlands: over the forest at dawn, down a shining river, and on the horizon, in the one beam of sun, the Plinth. "That's the address." Then the First Fence wakes up and the whole sky goes black with bursts.
// He learns its law with his own hands: they shoot at the height he had three seconds ago. The display fills with snow, and there's an arrow mown into a meadow. It points down a road through the woods, low, where no gun can reach; and at the end of that stand the Fence's eyes, seen from
// the inside. Six rangefinders, and it goes quiet from end to end. In a field somebody has laid out a doormat.
// `FrontDoor` runs it. No page in it: it runs in Node. The flak is src/fence.js; the signs lie in the ground (src/areas/charter-signs.js); the geese: src/frontdoor-show.js (job.geese).
import * as THREE from 'three';
import { Charterlands, at, me, foe, clamp } from './mission-charterlands.js';
import { COMMON, RIDE, FENCES, PLINTH } from './areas/charter-plan.js';

const HERE = 'The Margin', O = at(HERE), B = (x, z, y) => ({ ...O(x, z), y }), M = p => { const q = O(p[0], p[1]); return [q.x, q.z]; };
export const BEND = [-12700, -5000], EXIT = [-9850, 1250], MAT = [-7950, 1750];          // the river's bend under the first guns; where the Long Ride comes out; the doormat
export const EYES = [12, 13, 11];          // the stretches whose rangefinders he takes (FENCES in areas/charter-plan.js), the one before the Ride first
export const FRONTDOOR = {
  id: 'front-door', name: 'Front Door', place: 'The Margin', sky: 'frontdoor', hour: 'Dawn, mist', kind: 'low run', act: 8, area: 'charter',
  blurb: 'That\'s the address. There\'s a lot of flak on the doorstep.',
  medal: { name: 'Front Door', text: 'Get through the First Fence and shut it off.' },
  checkpoints: true, bar: false,
  brief: ['a81Brief1', 'v81Brief2', 'a81Brief3'],
  expect: 'They shoot at the height you had three seconds ago: so climb, dive, climb. Below 90 meters they can\'t hit you at all. When your display goes, look at the ground: somebody\'s showing you the way in.',
  suits: { by: 'turn', text: 'Anything that climbs and dives in a hurry.' },
  lives: 4, par: 270, ranks: { S: 8600, A: 7200, B: 5000, easy: { S: 6900, A: 5700, B: 4000 }, hard: { S: 10200, A: 8600, B: 6200 } },
  hints: { down: 'Don\'t fly level. Climb, dive, climb, or get down over the treetops.' },
  goal: { island: HERE, reach: 14000 }, fence: { stretches: 'first', level: 1 },
  start: { at: { ...B(-19300, -7750, 520), toward: O(9000, -2000) } },
  words: { Bend: 'THE RIVER', Clearing: 'THIS WAY', Fence: 'THIS WAY', Arrow: 'THE ARROW', Ride: 'THIS WAY', Mat: 'DOWN THERE' }, calls: { win: 'a81Win' },
  phases: [
    { goal: 'Follow the river in', plan: 'Down the river, over the woods', objective: { type: 'job' }, rest: 0.1, mood: 'low' },
    { goal: 'Shake off their aim', plan: 'South along the Fence, up and down', objective: { type: 'job' }, at: { ...B(-13500, -5300, 620), toward: O(COMMON.x, COMMON.z) }, start: { toast: 'Climb, dive, climb: never level', say: 'a81Open' }, rest: 0.1, mood: 'fight' },
    { goal: 'Do what the field says', plan: 'Low, through the gap in the woods', objective: { type: 'job' }, at: { ...B(-13400, -500, 420), toward: O(COMMON.x, COMMON.z) }, start: { toast: 'Display\'s jammed: use your eyes', say: 'a81Snow' }, rest: 0.1, mood: 'low' },
    { goal: 'Take out the rangefinders', plan: 'Blind it from the inside', objective: { type: 'job' }, at: { ...B(-10700, 1310, 260), toward: O(...MAT) }, start: { toast: 'Two eyes to a stretch. Take them all', say: 'a81Finder' }, rest: 0.1, mood: 'fight' },
    { goal: 'Go see who mowed that', plan: false, objective: { type: 'job' }, at: { ...B(-10200, 700, 420), toward: O(...MAT) }, rest: 2, mood: 'low' },
  ],
  plan: () => ({ centre: M([-12900, -1900]), span: 16500, aims: ['1.0', '1.1', '1.2', '2.0'], lines: [
    [{ t: 0, side: 'goal', ring: { at: M([-9500, -2000]), r: 1500, name: 'The First Fence' }, look: { at: M([-11500, -2500]), d: 1.15, yaw: -24, pitch: 26 } }],
    [{ t: 0, ...me([M([-18700, -7350]), M([-16500, -7000]), M(BEND)], 700), look: { at: M([-14500, -5200]), d: 0.8, yaw: -30, pitch: 34 } }, { t: 0.35, ...me([M(BEND), M([-12500, -1800]), M([COMMON.x, COMMON.z])], 900) }, { t: 0.72, ...me([M([COMMON.x, COMMON.z]), M(EXIT)], 120) }],
    [...EYES.flatMap(i => FENCES[i].finders).map((p, i) => ({ t: 0.06 + 0.1 * i, side: 'foe', ring: { at: M(p), r: 260, name: i === 0 ? 'Rangefinders' : '' } })), { t: 0.6, ...me([M(EXIT), M([-9100, 200]), M([-9550, -2700])], 160), look: { at: M([-9400, 300]), d: 0.7, yaw: 18, pitch: 38 } }, { t: 0.8, ...foe('fighter', 2, 'Two of theirs', M([-6000, -1500]), M([-8800, 300]), 1200) }],
  ] }),
};

const _v = new THREE.Vector3(), _q = {}, DODGES = 4;
export class FrontDoor extends Charterlands {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.fence.take?.(w.fence); this.shook = w.shook ?? 0; this.low = w.low ?? 0; this.inRide = w.inRide ?? 0; this.blind = w.blind ?? 0; this.jets2 = []; this.sent = false; this.stage = 0; this.hot = false; this.dodged = 0;
    this.eyes = this.level === 'easy' ? EYES.slice(0, 2) : EYES; this.geese = { on: false, x: -16760, z: -7190, y: 632, t: 0 };
    if (globalThis.document?.body && !globalThis.process?.versions?.node) import('./frontdoor-show.js').then(m => { if (!this.gone) this.show = m.hang?.(this); }).catch(e => console.warn('The geese did not come:', e));
  }
  _signs(on = true) { const S = this.thing('charter'); if (!S?.sign) return false; for (const n of ['arrow', 'sheets', 'welcome']) S.sign(n, on); return true; }
  begin(n) {
    this.fence.noFinders = n !== 3;          // (nobody needs a box round them before he's inside, nor after)
    if (n === 3) for (const f of FENCES) if (f.belt === 0 && !this.eyes.includes(f.id)) this.fence.drop?.(f.id);          // (the stretches north and south have lost him)
    if (n === 0) { this.geese.on = true; this.wing = this.C.spawnFriends?.(1, { bearing: 60, distance: 170, hold: 16, quiet: true })?.[0] ?? {}; if (this.wing.pos) { this.wing.name = 'Ember Two'; this.wing.tag = this.wing.tagHit = null; } this.after3(4.5, () => { if (this.once('a81Address', 7, 0, 6) !== false) this._there(); }); this.after3(9.5, () => this.once('w81Wow', 5, 0, 5)); this.after3(15.6, () => this.once('v81Geese', 5, 0, 4)); }
    if (n === 1) { this.dodged = 0; this.after3(8.2, () => this.once('v81Law', 8, 0, 9)); this.after3(15, () => this.once('w81Flight', 5, 0, 5)); this.after3(21, () => this.once('v81Low', 6, 0, 6)); }
    if (n === 2) this.sawT = 0;
    if (n === 3) { this.stage = 0; this.after3(4.9, () => this.once('v81Eyes', 7, 0, 7)); this.after3(25, () => this.once('w81Sheets', 6, 0, 9)); this.after3(31, () => this.once('x81Night', 5, 0, 8)); }
    if (n === 4) { this.fence.quiet?.('first'); this.once('v81Quiet', 8, 0.4, 6); this.after3(6, () => this.once('a81In', 7, 0, 7)); }
  }
  // the first bursts go off a long way ahead of him, where he can see them come: they've heard him, they haven't seen him
  _far(dt, m) { if ((this.farT = (this.farT ?? 0) - dt) > 0 || m.x < -17200) return; const P = this.C.player, k = clamp((m.x + 17200) / 3600, 0, 1), f = P.fwd, l = Math.hypot(f.x, f.z) || 1, d = 3300 - 1300 * k + 900 * Math.random(), s = (Math.random() - 0.5) * 2600; this.farT = 0.85 - 0.6 * k; this.fence.burst?.(P.pos.x + f.x / l * d - f.z / l * s, Math.max(P.pos.y, 300) + (Math.random() - 0.4) * 420, P.pos.z + f.z / l * d + f.x / l * s, 1 + 0.5 * Math.random()); }
  // "That's the address": one short look down a long lens past his own aircraft, at what stands on the horizon in the only light there is. Any button ends it (src/boss.js, glimpse)
  _there() {
    const G = this.tell.boss?.(), P = this.C.player; if (this.saw || !G?.glimpse || P.dead || G.film) return; this.saw = true; const to = this.world(PLINTH.x, PLINTH.z, 330, new THREE.Vector3()), x = to.x - P.pos.x, z = to.z - P.pos.z, l = Math.hypot(x, z) || 1;
    G.glimpse({ s: 3.2, eye: new THREE.Vector3(P.pos.x - x / l * 90 - z / l * 9, P.pos.y + 13, P.pos.z - z / l * 90 + x / l * 9), at: to.setY(420), fov: 7.5 });
  }
  // shaken off: they had his height and lost it again, or he has kept them guessing for six seconds under fire
  _shakes(dt) { const F = this.fence; let got = false; if (F.aim > 0.30 && F.seen) { this.hot = true; this.safe = 0; } else if (this.hot && F.aim < 0.02) { this.hot = false; got = true; } else if (F.seen && !this.hot && (this.safe = (this.safe ?? 0) + dt) > 6) got = true; if (!got) return; this.safe = 0; this.shook++; if (this.phase === 1 && this.dodged < DODGES) { this.dodged++; this.tell.beep?.(760, 0.08, 0.16); this.tell.toast(['That\'s it: they\'ve lost you', 'Lost you again', 'Now you\'ve got it', 'They\'re shooting at clouds'][this.dodged - 1], 'good'); } }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, m = this.map(P.pos, _q), up = P.pos.y - this.land(P.pos.x, P.pos.z); if (!this.signed) this.signed = this._signs(); if (P.dead) return; const near = p => Math.hypot(p[0] - m.x, p[1] - m.z);
    this.geese.t += dt; this._shakes(dt); if (up < 95 && this.fence.dist < 3400) this.low += dt;
    if (n === 0) { this._far(dt, m); const d = near(BEND); f.far = Math.max(0, d - 900); f.complete = d < 900 || m.x > BEND[0] - 700 || (this.fence.dist < 3300 && this.pt > 8); return; }
    if (n === 1) { f.total = DODGES; f.done = this.dodged; f.complete = this.dodged >= DODGES || this.pt > 75; if (up < 90 && this.fence.guns > 0 && (this.duckT = (this.duckT ?? 0) + dt) > 7 && !this.toldUp) { this.toldUp = true; this.tell.toast('They can\'t reach you down here. Go up and tease them', 'info'); } return; }
    if (n === 2) {
      const d = near([COMMON.x, COMMON.z]), ux = RIDE.x1 - RIDE.x0, uz = RIDE.z1 - RIDE.z0, l = Math.hypot(ux, uz), s = ((m.x - RIDE.x0) * ux + (m.z - RIDE.z0) * uz) / l, side = Math.abs((m.z - RIDE.z0) * ux - (m.x - RIDE.x0) * uz) / l;
      if (this.stage === 0 && (d < 520 || (s > 100 && side < 500))) { this.stage = 1; this.helpT = 0; this.tell.toast('Follow the arrow, and stay low', 'good'); }
      if (d < 2300 && this.pt > 4.6 || this.pt > 16) { const was = this.sawT; this.sawT += dt; if (was === 0) this.once('w81Arrow', 9, 0, 7); if (this.sawT > 4.3) this.once('a81Mowed', 7, 0, 7); if (this.sawT > 8.8 && this.stage === 1) this.once('v81Ride', 7, 0, 6); if (this.sawT > 13.4) this.once('x81Night', 5, 0, 5); }
      this.helpT = (this.helpT ?? 0) + dt; if (this.stage === 1 && s > 0 && s < l && side < 130 && up < 95) { this.inRide += dt; }
      f.complete = (m.x > EXIT[0] - 150 && this.stage > 0) || m.x > -9300 || this.fence.left?.(this.eyes) < this.eyes.length * 2; return;
    }
    if (n === 3) {
      const all = this.eyes.length * 2, left = this.fence.left?.(this.eyes) ?? 0; f.total = all; f.done = all - left;
      if (f.done >= 2) this.blindT = (this.blindT ?? 0) + dt; if (!this.sent && (this.blindT > 5 || this.pt > 34) && left > 1) { this.sent = true; const p = O(-6100, 200), k = this.pick({ easy: 1, normal: 2, hard: 2 }); this.jets2 = this.come(k, 'fighter', p.x, p.z, 700, null, { hold: 5, gap: 130, tough: this.pick({ easy: 0.5, normal: 0.6, hard: 0.9 }) }); this.once('x81Jets', 8, 0.5, 9); this.tell.toast(k > 1 ? 'Two fighters from the east' : 'A fighter from the east', 'warn'); }
      f.complete = left === 0; return;
    }
    for (const e of this.jets2) if (e.alive && !this.leaving.has(e)) this.home(e, 1, 0.1);
    const d = near(MAT); f.far = Math.max(0, d - 500); if (this.pt > 11.5) this.once('b81Crops', 8, 0, 6); if (this.pt > 17) this.once('b81Mat', 7, 0, 8); if (d < 700 && !this.seenMat) { this.seenMat = true; this.tell.toast('WELCOME', 'good'); } if (this.pt > 24) this.once('b81Barley', 7, 0, 8); f.complete = this.pt > 29 && (d < 900 || this.seenMat || this.pt > 38);
  }
  fenceBlind(id) { if (!this.eyes.includes(id)) return; this.blind++; const left = this.eyes.filter(i => !this.fence.blind(i)).length; if (left === this.eyes.length - 1) { this.once('a81Blind', 8, 1.2, 12); this.after3(8, () => this.once('e81Corn', 6, 0, 12)); } else if (left === 1) this.once('a81Last', 8, 1.2, 10); }
  points(put, n) {
    const mk = (p, name, y) => { const q = this.world(p[0], p[1], 0, _v); put(q.x, this.land(q.x, q.z) + (y ?? 40), q.z, name); }; if (n <= 0) { mk(BEND, 'Bend', 60); return; } if (n === 1) { const m = this.map(this.C.player.pos, _q); if (m.z > -900) this.north = true; else if (m.z < -4000) this.north = false; if (!this.north) mk([COMMON.x, COMMON.z], 'Clearing', 420); else mk([-12400, -3200], 'Fence', 420); return; }
    // (the display's gone: the field shows him the way. Whoever hasn't seen it after a while gets a mark all the same)
    if (n === 2) { if (this.stage === 0) { if (this.pt > 7) mk([COMMON.x, COMMON.z], 'Arrow', 30); } else if (this.helpT > 5) mk(EXIT, 'Ride', 40); return; }
    if (n === 3) { for (const q of this.fence.finders?.(this.eyes) ?? []) if (!q.dead) put(q.pos.x + 65536 * Math.round((this.C.player.pos.x - q.pos.x) / 65536), q.pos.y, q.pos.z + 65536 * Math.round((this.C.player.pos.z - q.pos.z) / 65536), 'Eye'); return; }
    mk(MAT, 'Mat', 30);
  }
  rows() { const got = this.eyes.length * 2 - (this.fence.left?.(this.eyes) ?? 0); return [['Rangefinders', `${got} of ${this.eyes.length * 2}`, got * 250], ...(this.shook ? [['Shook them off', String(this.shook), Math.min(8, this.shook) * 150]] : []), ...(this.inRide > 4 ? [['Low down the Long Ride', 'Yes', 500]] : []), ...(this.fence.hits < 6 && this.phase >= 3 ? [['Hardly a scratch', 'Yes', 700]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), fence: this.fence.keep?.(), shook: this.shook, low: this.low, inRide: this.inRide, blind: this.blind }; }
  tellTest() { const m = this.map(this.C.player.pos, {}); return `at ${Math.round(m.x)} ${Math.round(m.z)}, shook ${this.shook}, hits ${this.fence.hits}, aim ${this.fence.aim?.toFixed(2)}, low ${this.low.toFixed(0)}, ride ${this.inRide.toFixed(0)}, eyes left ${this.fence.left?.(this.eyes)}`; }
  release() { this.gone = true; this.geese.on = false; this._signs(false); this.show?.gone?.(); this.show = null; super.release(); }
}
