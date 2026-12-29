// "Brown Water", the thirty-first: at dawn boats leave the Thousand Mouths by five arms at once, without a flag. Some of them are fishermen. Nobody can tell from above, so he goes and looks: low and close past
// a boat the air behind him takes its awning and its nets along, and then everybody sees what lies under them. Fishermen wave (and one of them wants her awning paid); the others have guns. Who looks well needs
// no pass at all: fish is light, and what the others carry is not; and the others do not wave.
// Then the Harbourmaster has two fishing boats tied to his barge. The tug first; a moment for the knots; and then the barge, from not too near.
// `Brown` runs it, over the boats of src/mouths-boats.js. No page in it: it runs in Node.
import * as THREE from 'three';
import { Reed, at, river, foe, me, pal, p2, Road, clamp } from './mission-delta.js';
import { Boats } from './mouths-boats.js';

const D = at('The Mouths'), MIDDLE = river('Middle Mouth', 'The Mouths'), WEST = river('West Mouth', 'The Mouths'), FARWEST = river('Far West Mouth', 'The Mouths');
export const BROWN = {
  id: 'brown-water', name: 'Brown Water', place: 'The Mouths', sky: 'dawn', kind: 'hunt', act: 4, area: 'delta',
  blurb: 'Boats without a flag. Some of them are only fishermen.',
  medal: { name: 'Brown Water', text: 'Stop the gun runners of the Mouths and spare the fishermen.' },
  checkpoints: true,
  brief: ['a41Brief1', 'v41Brief2', 's41Brief3'],
  expect: 'Fly low and close past a boat: your wind takes its nets off, and you see what it is. Fishermen wave. The others shoot. Mind where your missiles land.',
  suits: { by: 'turn', text: 'One that turns well: the river is narrow, and you come round often.' },
  lives: 4, leaks: 3, par: 270, ranks: { S: 9300, A: 8300, B: 6500, easy: { S: 7900, A: 7000, B: 5500 }, hard: { S: 11800, A: 10300, B: 7800 } },
  through: { one: 'A gun runner', many: 'gun runners', row: 'Out at sea', why: 'Too many of them reached the sea' },
  whys: { fishers: 'Too many fishermen were hurt' },
  hints: { fishers: 'Look first: low and close past every boat. And no missile while a fisherman is near.', leak: 'Look at the ones nearest the sea first.', down: 'Their guns are small. Come in along the river, low, and go on past.' },
  goal: { island: 'The Mouths', reach: 5200 },
  start: { at: { ...D(5700, 19600), y: 170, toward: D(5000, 16700) } },
  look: { wide: { easy: 170, normal: 148, hard: 130 }, high: { easy: 130, normal: 114, hard: 104 }, wave: 1300 }, near: 34, spare: { easy: 4, normal: 3, hard: 2 },
  calls: { leak: 'a41Leak', lastLeak: 'a41Last', win: 'a41Win' },
  phases: [
    {
      goal: 'Look at the boats', plan: 'Go low past five boats, and see who they are', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Boats ahead: go low past each', say: 'a41Go' },
      tips: [{ at: 31, say: 'v41Deep' }],
      done: { toast: 'That arm is quiet' }, rest: 1.5,
    },
    {
      goal: 'Two arms at once', plan: 'Two more arms, to the west, both at once', mood: null,
      objective: { type: 'job' }, at: { ...D(1500, 15800), y: 420, toward: D(-3300, 15000) },
      start: { toast: 'West: five boats, two arms', say: 'a41Arms' },
      tips: [{ at: 7, say: 's41Who' }, { at: 26, say: 'h41First' }],
      done: { toast: 'Both arms are quiet' }, rest: 2,
    },
    {
      goal: 'Sink the tug', plan: 'Stop the last barge. It is not alone', mood: 'boss',
      objective: { type: 'job' }, at: { ...D(-3400, 15400), y: 320, toward: D(-2900, 13000) },
      start: { toast: 'Fishing boats, tied to a barge', say: 'h41Tie' },
      tips: [{ at: 7, say: 'v41Tied' }],
    },
  ],
  plan: () => ({ centre: [-3600, 1200], span: 17500, aims: ['The first five', 'Two arms', 'The barge'], lines: [
    [{ t: 0, side: 'goal', ring: { at: p2(D(4300, 14000)), r: 1500, name: 'Middle Mouth' }, look: { at: p2(D(3000, 13500)), d: 1.6, yaw: -20, pitch: 38 } }, { t: 0.45, ...me([p2(D(5700, 19600)), p2(D(4900, 16200)), p2(D(3800, 12600))], 150) }],
    [{ t: 0.05, side: 'foe', units: { shape: 'cargo', n: 5, name: 'No flag', at: p2(D(3700, 12500)), to: p2(D(4900, 16300)), h: 0 }, path: MIDDLE.filter((_, i) => i % 6 === 0).slice(3).map(q => [q[0], q[1]]), h: 60, look: { at: p2(D(4300, 14000)), d: 1.1, yaw: 30, pitch: 34 } }, { t: 0.5, side: 'foe', units: { shape: 'cargo', n: 4, name: 'No flag', at: p2(D(-2300, 12200)), to: p2(D(-3500, 16400)), h: 0 }, path: WEST.filter((_, i) => i % 6 === 0).slice(3).map(q => [q[0], q[1]]), h: 60, look: { at: p2(D(-4600, 14000)), d: 1.5, yaw: 0, pitch: 36 } }],
    [{ t: 0.1, side: 'friend', ring: { at: p2(D(2700, 8780)), r: 700, name: 'Stiltmarket' }, look: { at: p2(D(1500, 10500)), d: 1.5, yaw: 40 } }],
  ] }),
};
void foe; void pal;

const _v = new THREE.Vector3(), GUNS = { gunRange: 1050 };
export class Brown extends Reed {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.boats = new Boats(this); this.roads = [MIDDLE, WEST, FARWEST].map(l => new Road(l)); this.looked = w.looked ?? 0; this.hurt = w.hurt ?? 0; this.sunk = w.sunk ?? 0; this.keen = w.keen ?? 0; this.wide = this.pick(this.m.look.wide); this.tall = this.pick(this.m.look.high); this.limit = this.pick(this.m.spare);
  }
  begin(n) {
    const B = this.boats, [M, W, F] = this.roads, fast = this.pick({ easy: 0.85, normal: 0.95, hard: 0.95 }), k = (kind, road, back, side, speed, theirs, more = {}) => ({ kind, road, s: road.length - back, side, speed: speed * fast, theirs, deep: theirs ? 0.92 : 0.25, crew: 1, ...more }); B.clear();
    if (n === 0) B.put([k('fisher', M, 1750, -50, 5, false, { name: 'Stilt', first: true }), k('longboat', M, 2500, 60, 7, true), k('fisher', M, 3150, -90, 5, false), k('fisher', M, 3750, 40, 5, false), k('longboat', M, 4500, -30, 7, true)]);
    if (n === 1) B.put([k('fisher', W, 1900, 60, 6, false), k('longboat', W, 2700, -70, 9, true), k('longboat', W, 3700, 40, 9, true), k('fisher', F, 2100, -40, 5, false), k('longboat', F, 2800, 45, 8.5, true)]);
    if (n === 2) {
      const s = 6200, [tug, barge, a, b, g, q] = B.put([k('tug', W, s - 175, 0, 5.5, true, { looked: true, deep: 0.4 }), k('barge', W, s, 0, 5.5, true, { looked: true }), k('fisher', W, s + 6, 12.5, 5.5, false, { looked: true }), k('fisher', W, s - 4, -12.5, 5.5, false, { looked: true }), k('gunboat', W, s - 520, 50, 5.5, true, { looked: true, nets: 0 }), k('gunboat', W, s + 260, -50, 5.5, true, { looked: true, nets: 0 })]);
      Object.assign(this, { tug, barge, tied: [a, b], guards: [g, q], loose: -1, armed: false }); for (const x of [tug, barge, a, b, g, q]) x.known = true;
      this.after3(9, () => { this.jetsIn = true; this.come(2, 'fighter', p2(D(-9000, 9500))[0], p2(D(-9000, 9500))[1], 900, { x: W.at(W.length - s).x, z: W.at(W.length - s).z }, { hold: 9 }); this.tell.toast('Two fighters, for company', 'bad'); });
    }
    this.list = B.list; this.total = this.list.length;
  }
  // He went by low, and what lay under the nets is there for everybody to see
  _look(b) {
    b.known = b.looked = true; b.nets = 0; b.roll = 0; this.looked++; this.tell.beep?.(660, 0.08, 0.1); const C = this.C; for (let i = 0; i < 9; i++) { _v.copy(b.pos).setY(b.y + 0.6 + Math.random() * 1.4); _v.x += (Math.random() - 0.5) * 12; _v.z += (Math.random() - 0.5) * 12; C._spawn?.('foam', _v, (Math.random() - 0.5) * 12 + C.player.fwd.x * 26, 2 + 4 * Math.random(), (Math.random() - 0.5) * 12 + C.player.fwd.z * 26, 0.9, 0.8, 3.2); }
    if (b.theirs) { b.angry = 0.7; this.tell.toast('Guns under the nets', 'bad'); if (!this.first) { this.first = true; this.once('v41Guns', 7, 0.3, 13); } }
    else { b.wave = 1; this.tell.toast(b.name === 'Stilt' ? 'Fishermen. And one of them is angry' : 'Fishermen', 'good'); if (b.name === 'Stilt') this.once('s41Awning', 6, 0.8, 9); }
  }
  innocent(b, how) {
    this.hurt++; const left = this.limit - this.hurt; this.tell.toast(left > 0 ? `A fishing boat is hit: ${left} more and it is over` : 'Too many fishermen are hurt', 'bad'); this.once(this.hurt === 1 ? 's41Hurt' : 'a41Hurt', 8, 0.5, 6); if (b && !b.known) { b.known = true; } if (left <= 0) this.facts.failed = 'fishers'; void how;
  }
  step(dt, n) {
    const f = this.facts, P = this.C.player, L = this.list ?? []; this.boats.update(dt, b => { this.sunk++; if (b.kind === 'longboat' && this.sunk === 3) this.once('v41Half', 5, 1, 13); if (b === this.tug) this._cut(); if (b === this.barge) this._boom(); }); if (f.failed) return;
    let open = 0;
    for (const b of L) {
      const d = this.far(b.pos); if (!b.known && !b.dead) { if (this.boats.washed(b, this.wide, this.tall)) this._look(b); else if (!b.theirs && d < this.m.look.wave) b.wave = 1; }
      if (b.angry > 0 && !b.dead && (b.angry -= dt) <= 0 && !this.boats.arm(b)) b.angry = 0.3;
      if (b.theirs && !b.dead && !b.out && b.road && b.s >= b.road.length - 250 && n < 2) { b.out = true; b.seen = false; this.boats.off(b); this.tell.leaked(); if (f.failed) return; }
      if (!b.theirs && !b.known && !b.dead && b.road && n < 2 && b.s >= b.road.length - 250) b.known = true;          // (a fisherman who has reached the sea is one nobody need look for)
      if (b.dead || b.out || (!b.theirs && b.known)) open++;
    }
    // (when the last gun runner is done with, whoever is left only fishes: nobody has to hunt for him)
    if (n < 2 && open < this.total && !L.some(b => b.theirs && !b.dead && !b.out)) { for (const b of L) if (!b.known && !b.dead) { b.known = true; b.wave = 1; } open = this.total; this.tell.toast('The others only fish', 'good'); }
    if (n < 2) { f.total = this.total; f.done = open; f.complete = open >= this.total; if (n === 1 && this.pt > 34 && !this.helis) { this.helis = true; const way = [2600, 3600, 4700, 3600].map(s => { const p = this.roads[1].at(this.roads[1].length - s), q = this.here(p.x, p.z); return { x: q.x, z: q.z }; }); this.C.spawnHelis?.({ n: 2, x: way[2].x, z: way[2].z, path: way, high: 62, hold: 6 }); this.tell.toast('Helicopters, down the river', 'bad'); this.once('v41Heli', 5, 0.4, 8); } return; }
    // ---- the barge
    for (const g of this.guards) if (!g.e && !g.dead && this.far(g.pos) < 5200) this.boats.arm(g); if (!this.tug.e && !this.tug.dead) this.boats.arm(this.tug);
    if (this.loose >= 0 && !this.armed) { this.loose += dt; let near = 1e9; for (const b of this.tied) if (!b.dead) near = Math.min(near, Math.hypot(b.pos.x - this.barge.pos.x, b.pos.z - this.barge.pos.z)); f.left = Math.max(0, Math.ceil((112 - near) / 6)); if ((near > 105 || this.loose > 32) && this.boats.arm(this.barge)) { this.armed = true; f.left = undefined; this.tell.toast('They are clear: now the barge', 'good'); this.once('v41Clear', 7, 0, 6); } }
    f.total = 0; f.complete = this.barge.dead && this.bang > 3.4; if (this.barge.dead) this.bang = (this.bang ?? 0) + dt; void P;
  }
  // The tug is gone: the barge loses its way, and two crews find their knives
  _cut() { const f = this.facts; this.loose = 0; this.boats.safe = 3.5; for (const b of [this.barge, ...this.guards]) b.speed = 0; this.tied.forEach((b, i) => { this.after3(3 + 2.5 * i, () => { b.speed = 8; b.sideTo = i ? -150 : 150; b.drive = (x, dt) => { x.s += x.now * dt * 0.75; x.side += (i ? -1 : 1) * 2.4 * dt; }; b.wave = 1; }); }); this.tell.toast('Tug sunk. Wait for the fishermen', 'good'); this.once('s41Cut', 7, 0.5, 8); void f; }
  // What it carried goes up all at once
  _boom() {
    const C = this.C, p = this.barge.pos, q = new THREE.Vector3().copy(p); C.groundBlast?.(q.setY(p.y + 4), 3.6, true); this.tell.boom?.(q, 1); [0.25, 0.6, 1, 1.7].forEach((t, i) => this.after3(t, () => { q.set(p.x + Math.cos(i * 2) * 26, p.y + 8 + i * 6, p.z + Math.sin(i * 2) * 26); C.groundBlast?.(q, 2.6 - i * 0.3, i < 2); C.explode?.(q, 2.4); })); C.scars?.columns?.add?.(q.copy(p).setY(p.y + 2), 1, 600);
    this.boats.blast(p, 92, 100); const d = this.far(p); if (d < 260 && !C.player.dead) C._hurt?.(Math.round(34 * (1 - d / 300)), 'blast'); this.once('a41Boom', 7, 1.2, 8); this.bang = 0;
  }
  points(put, n) {
    if (n < 0) { const p = this.here(...p2(D(4900, 16400))); put(p.x, 30, p.z, 'Middle Mouth'); return; }
    if (n === 2 && this.barge) { const b = this.loose < 0 ? this.tug : this.barge; if (!b.e && !b.dead) put(b.pos.x, b.y + 12, b.pos.z, this.loose < 0 ? 'The tug' : 'Wait: fishermen'); return; }
    const L = (this.list ?? []).filter(b => !b.known && !b.dead && !b.out).sort((a, b) => this.far(a.pos) - this.far(b.pos)); for (let i = 0; i < Math.min(4, L.length); i++) put(L[i].pos.x, L[i].y + 8, L[i].pos.z, 'Boat');
  }
  rows() { return [['Fishermen hurt', this.hurt ? String(this.hurt) : 'None', this.hurt ? -500 * this.hurt : 1500], ['Boats looked at', String(this.looked), this.looked * 100], ['Boats sunk', String(this.sunk), this.sunk * 450], ...this.mercy()]; }
  keep() { return { ...super.keep(), looked: this.looked, hurt: this.hurt, sunk: this.sunk }; }
  mine(e) { return !!e.boat || ['longboat', 'gunboat', 'tug', 'barge'].includes(e.kind); }
  tellTest() { return `${(this.list ?? []).map(b => `${b.kind[0]}${b.theirs ? '!' : ''}${b.dead ? 'x' : b.out ? '>' : b.known ? 'k' : '?'}${Math.round(this.far(b.pos) / 100)}`).join(' ')}`; }
  release() { super.release(); this.boats.release(); }
}
void clamp; void GUNS;
