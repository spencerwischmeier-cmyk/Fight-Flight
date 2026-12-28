// "Following Sea", the thirteenth mission: a chase in a storm after somebody who must not be shot, nor lost, nor know it. A courier leaves the sea
// off Kiln Head with the Commodore's orders and flies the long way round: under the north cliffs of Hoarfell, down its west coast, up the Long Sound past the windows of
// Candle Bay and over the pass at its head, to a place on the far side that nobody of ours has ever seen. Whoever follows keeps his distance, and every half minute, when it looks round, is in cloud, or
// low on the water, or far enough back. Then he is seen after all, by everybody, and may stop being polite.
// The courier is a friend of the fight's own, flown from here (nothing can lock on to it, and his gun does not fire at it by itself).
// `Follow` is all of it: the way it goes, what it knows, the two who join it for a while. No page in it: it runs in Node.
import * as THREE from 'three';
import { wrap } from './mission-logic.js';
import { goHome, sendAt } from './mission-hunters.js';
import { sleep, wake } from './mission-low.js';
import { NORTH, HAVEN } from './north.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// The way it goes, metres from the middle of Hoarfell, and how high: [x, z, height]
const LINE = [[24000, -22500, 620], [10500, -11500, 520], [3500, -6500, 300], [-1500, -5600, 170], [-7000, -4200, 300], [-8000, 0, 700], [-7400, 3300, 480], [-6000, 4900, 300],          // (the sea, the north cliffs, the west coast, round the icebergs)
  [-4200, 3350, 240], [-2050, 2420, 215], [-560, 1290, 205], [900, -190, 230], [2150, -960, 420], [3500, -950, 780], [4900, -650, 430], [HAVEN.x + 200, HAVEN.z, 160]];          // (up the Long Sound, over the pass at its head, and down to the harbour on the other side)
// the same in the world's metres
export const WAY = LINE.map(([x, z, y]) => [NORTH.x + x, NORTH.z + z, y]);
const PASSED = [0, 3, 6], WALLS = 8, LAST = WAY.length - 1;          // the point it makes for as the second and the third part end; from this one on there are walls beside it
// What lies at the end of it: ships at anchor under the cliff, where no chart has any
const ANCHORAGE = [['cargo', -700, -900, 20], ['cargo', -750, 0, -15], ['escort', -250, 900, 70], ['escort', 300, -1500, 110]].map(([k, u, v, h]) => [k, NORTH.x + HAVEN.x + u, NORTH.z + HAVEN.z + v, h]);
const at = i => ({ x: LINE[i][0], z: LINE[i][1] }), SHIP = { x: 9500, z: 13500 };
const NEAR = 800, WELL = 2200, FAR = 3200, GONE = 5600, LOOKS = 3600;          // metres: nearer than this is crowding it; staying with it well, and only just; out of touch; and how far it can see behind it
const LOOK = 5;          // seconds it goes on looking round
const DOUBT = 13, HEED = 3.5, UNSEEN = 600;          // seconds into the last leg at which it is said to turn back for a look; seconds from the word to the turn; points for letting it go over him unseen

export const FOLLOWING = {
  id: 'following-sea', name: 'Following Sea', place: 'Round Hoarfell', area: 'north', sky: 'storm', kind: 'chase', act: 2,
  medal: { id: 'clear-following-sea', name: 'Following Sea', text: 'Follow the courier to where it lands.' },
  blurb: 'A courier is flying into the storm. Follow it to where it lands, unseen.',
  checkpoints: true,
  brief: ['a23Brief1', 'v23Brief2', 'a23Brief3'],
  expect: 'Stay 800 to 3,200 metres behind it, the nearer the better. When it rocks its wings it is looking round: be in cloud, low on the water, or further back. The bar is how sure it is that somebody is there.',
  suits: { by: 'turn', text: 'Any aircraft will do that can fly slowly and turn well: this is not a race.' },
  lives: 4, ranks: { S: 10600, A: 9200, B: 6800, easy: { S: 8370, A: 7300, B: 5600 }, hard: { S: 10800, A: 9600, B: 7200 } },
  whys: { gone: 'The courier got away in the storm', seen: 'The courier knew it was being followed' },
  hints: { gone: 'The figure beside the goal is how far off it is. Boost while it flies straight, and fall back again before it looks round.', seen: 'Fall back a little when the notice comes, or get into the cloud: what it cannot see it forgets again.' },
  way: WAY, bar: 'It suspects',
  goal: { island: 'Hoarfell', reach: 2600 },
  ship: { ...SHIP, toward: { x: 9500, z: 0 }, speed: 6 }, home: 'carrier',
  start: { at: { x: at(0).x + 6290, y: 900, z: at(0).z - 1770, toward: at(0) } },
  follow: { speed: 268, looks: { easy: 30, normal: 25, hard: 21 }, warn: { easy: 3.4, normal: 2.6, hard: 1.8 }, chances: { easy: 3, normal: 2, hard: 3 }, keen: { easy: 0.7, normal: 1, hard: 1.3 } },
  calls: { win: 'a23Found' },
  phases: [
    {
      goal: 'Come up behind it', plan: 'Get behind the courier, 800 m off',
      objective: { type: 'job' }, mood: 'low',
      start: { toast: 'The courier is ahead, going west', say: 'a23Off' },
      tips: [{ at: 9, say: 'a23Rules' }],
      done: { toast: 'Behind it. Now stay there' }, rest: 0,
    },
    {
      goal: 'Stay behind it', plan: 'Follow it to the north coast', mood: 'low',
      objective: { type: 'job' },
      tips: [{ at: 4, toast: 'Wings rocking: it looks round' }, { at: 24, say: 'v23Boy' }],
      done: { say: 'a23Round' }, rest: 0,
    },
    {
      goal: 'Stay behind it', plan: 'Follow it round Hoarfell: let two fighters pass', mood: 'low',
      objective: { type: 'job' },
      tips: [{ at: 21, say: 'c23Behind' }, { at: 27, say: 'v23Nobody' }],
      done: { say: 'a23Lied' }, rest: 0,
    },
    {
      goal: 'See where it lands', plan: 'Up the Long Sound, and see where it lands', mood: 'low',
      objective: { type: 'job' },
      tips: [{ at: 5, say: 'v23After' }],
      done: { toast: 'Ships at anchor, under the cliff', say: 'a23There' }, rest: 9,          // (nobody shoots until she has said what she sees)
    },
    {
      goal: 'Get out of there', plan: 'Beat whoever comes after you', mood: 'boss',
      objective: { type: 'destroyAll' },
      at: { x: at(LAST).x + 1500, y: 900, z: at(LAST).z - 4500, toward: at(LAST) },
      groups: [
        { n: 2, at: 1, kind: 'fighter', bearing: 20, distance: 6000, height: 900, hold: 7 }, { n: 2, at: 26, kind: 'fighter', bearing: -110, distance: 7000, height: 1500, hold: 6, toast: 'Two more, from the left' },
        { n: 1, at: 52, kind: 'ace', bearing: 160, distance: 7500, height: 2000, hold: 6, toast: 'An ace, behind you' },
      ],
      start: { toast: 'They have seen you now', say: 'a23Polite' },
      done: { toast: 'Nobody left behind you' }, rest: 4,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 6000, least: 15 }, mood: 'home',
      to: { ...SHIP, y: 120, name: 'Morrow', ship: true }, turn: ['overcast', 30],
      at: { x: 9000, y: 1300, z: 3000, toward: SHIP },
      tips: [{ at: 3, say: 'a23Home' }],
    },
  ],
};
const FROM = [0, 1, 3, 6];          // the point of its way each part begins at, when it is taken up again

export class Follow {
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.m = m; this.S = m.follow; this.goal = goal; this.tell = tell;
    const L = this.level = this.S.looks[combat.level?.id] ? combat.level.id : 'normal';
    this.facts = { at: -1, done: 0, total: 0, complete: false, left: undefined, far: undefined, failed: undefined };
    this.leg = was ? Math.max(1, was.leg) : 1; this.m1 = 0; this.sure = 0; this.look = 0; this.next = this.S.looks[L] * 0.7; this.lost = 0; this.close = 0; this.t = 0; this.phase = -1;
    this.kept = was?.kept ?? 0; this.all = was?.all ?? 0; this.noticed = was?.noticed ?? 0; this.pair = []; this.fly = (f, dt) => this._fly(f, dt); this.own = (C, e, dt) => this._escort(e, dt);
    this.back = 0; this.backT = 0; this.unseen = !!was?.unseen; this.waited = 0; this.home0 = { x: 0, z: 0 };          // (its look behind: 0 not yet, 1 said, 2 turning and coming back, 3 turning round again, 4 done)
    this._to = new THREE.Vector3(); this.at = { x: 0, y: 0, z: 0, name: 'Courier' }; this.range = 9e9; this.gone = !!was?.landed; this.fired = 0; this.ammo = -1;
    if (!this.gone) this._courier(was);
    if (was && this.courier) { const f = this.courier, a = this._place(this.leg), h = Math.atan2(-(a.x - f.pos.x), -(a.z - f.pos.z)); tell.setOff(f.pos.x + Math.sin(h) * 1900, Math.max(f.pos.y, 500), f.pos.z + Math.cos(h) * 1900, -Math.sin(h), -Math.cos(h)); }
  }
  // a point of its way, in the player's own lap of the world
  _place(i) { const P = this.C.player.pos, w = WAY[Math.min(i, WAY.length - 1)]; this._w ??= { x: 0, y: 0, z: 0 }; this._w.x = P.x + wrap(w[0] - P.x); this._w.y = w[2]; this._w.z = P.z + wrap(w[1] - P.z); return this._w; }
  _courier(was) {
    const C = this.C, f = C.spawnFriends?.(1, { aircraft: 'cj3', bearing: 0, distance: 3000, hold: 999, quiet: true })?.[0]; if (!f) return;
    this._was = { k: f.k, name: f.name };
    f.pilot = this.fly; f.name = 'Courier'; f.tag = f.tagHit = 'COURIER'; f.home = true;          // (home: on its way somewhere, so nobody of theirs goes for it)
    f.after = 'none'; f.hp = f.maxHp = 1e6; f.turn = 0.34; f.bank = 0;
    const i = this.leg - 1, a = this._place(i), x = a.x, y = a.y, z = a.z, b = this._place(this.leg), d = Math.hypot(b.x - x, b.z - z);
    f.pos.set(x, y, z); f.fwd.set((b.x - x) / d, 0, (b.z - z) / d); f.speed = this.S.speed; f.vel.copy(f.fwd).multiplyScalar(f.speed); C._pose?.(f); this.courier = f;
  }
  _fly(f, dt) {
    const C = this.C, a = this._place(this.leg), S = this.S; f.dist = f.pos.distanceTo(C.player.pos); f.state = 'transit'; f.low = 110;
    const dx = a.x - f.pos.x, dz = a.z - f.pos.z, d = Math.hypot(dx, dz) || 1;
    if (this.back === 2 || this.back === 3) return this._doubt(f, a.y, dx / d, dz / d, dt);
    const walls = this.leg >= WALLS; if (d < (walls ? 520 : 900) && this.leg < LAST) { this.leg++; if (this.leg === WALLS + 1) this.tell.say('a23Sound', 5, 0.5, 8); }
    // straight on, wandering a little; and when it looks round it swings from side to side, wings well over
    const t = this.look > 0 ? Math.sin((LOOK - this.look) * 2.1) * (walls ? 260 : 1500) : Math.sin(this.t * 0.31) * (walls ? 40 : 160), ahead = Math.min(d, walls ? 1100 : 2400);
    this._to.set(f.pos.x + dx / d * ahead - dz / d * t, a.y, f.pos.z + dz / d * ahead + dx / d * t);
    C._fly(f, this._to, f.turn, S.speed + (this.look > 0 ? -25 : 18 * Math.sin(this.t * 0.13)), dt);
    // its one white light, at the tail
    if ((this.lamp = (this.lamp ?? 0) - dt) <= 0 && f.dist < 6000) { this.lamp = 1.1; this._to.copy(f.pos).addScaledVector(f.fwd, -8); C._spawn?.('flash', this._to, f.vel.x, f.vel.y, f.vel.z, 0.3, 0.6, 1.2); }          // (white, as she says, and a few points of the picture however far off: a glare is a fire's orange)
  }
  // It does not quite believe that nobody is there: it turns right round and flies back the way it came, one light ahead of it, to see. Whoever is low on
  // the water, or in the cloud, it goes over. Then round again, and on. (Told a good three seconds before it turns, and it takes five to turn.)
  _doubt(f, y, ux, uz, dt) {
    const C = this.C, P = C.player.pos; this.backT += dt; let wx = ux, wz = uz, high = y;
    if (this.back === 2) {          // (to where somebody two kilometres behind it would be, and straight on over him)
      const h = this.home0, x = h.x - ux * 2600 - f.pos.x, z = h.z - uz * 2600 - f.pos.z, l = Math.hypot(x, z) || 1; high = 300;
      if (!this.facing) { wx = x / l; wz = z / l; if (f.fwd.x * wx + f.fwd.z * wz > 0.97 || this.backT > 9) { this.facing = this.backT; this.tell.say('c23Look', 6, 0, 5); } }
      else { const q = Math.hypot(f.fwd.x, f.fwd.z) || 1; wx = f.fwd.x / q; wz = f.fwd.z / q; }
      if (this.facing && ((P.x - f.pos.x) * f.fwd.x + (P.z - f.pos.z) * f.fwd.z < -700 || this.backT - this.facing > 7)) { this.back = 3; this.tell.toast('It turns away again: in behind it', 'good'); }
    } else if (f.fwd.x * ux + f.fwd.z * uz > 0.94) {
      this.back = 4; this.look = 0; this.next = this.S.looks[this.level]; this.told = false; this.waited = 14;
      if (!this.caught) { this.unseen = true; this.tell.say('v23Fly', 6, 0.6, 7); }
    }
    // (round on the level: asked to go straight behind itself it would go over the top)
    if (f.fwd.x * wx + f.fwd.z * wz < 0.25) { const h = Math.hypot(f.fwd.x, f.fwd.z) || 1, a = f.fwd.x / h, b = f.fwd.z / h; this.side ??= a * wz - b * wx < 0 ? -1 : 1; const s = this.side; wx = a * 0.4 - b * s; wz = b * 0.4 + a * s; } else this.side = undefined;
    C._fly(f, this._to.set(f.pos.x + wx * 2400, high, f.pos.z + wz * 2400), 0.62, 215, dt);          // (a light aircraft, and in a hurry to know)
    if ((this.lamp = (this.lamp ?? 0) - dt) <= 0 && f.dist < 7000) { this.lamp = 0.08; this._to.copy(f.pos).addScaledVector(f.fwd, 6.5); C._spawn?.('flash', this._to, f.vel.x, f.vel.y, f.vel.z, 0.16, 1.6, 2.4); }          // (its landing light, on)
  }
  // The two who come and fly beside it for a while: they do not fire while they know of nobody.
  _escort(e, dt) {
    const C = this.C, f = this.courier, s = e.wingSide ?? 1; e.dist = e.pos.distanceTo(C.player.pos); if (!f) return;
    this._to.copy(f.pos).addScaledVector(f.vel, 3.2); this._to.x += -f.fwd.z * s * 170; this._to.z += f.fwd.x * s * 170; this._to.y += 60;
    const back = (f.pos.x - e.pos.x) * f.fwd.x + (f.pos.z - e.pos.z) * f.fwd.z; C._fly(e, this._to, e.turn, clamp(f.speed + back * 0.12, 170, 430), dt); C._wear(e);
  }
  _join() {
    const C = this.C, f = this.courier; if (!f) return; const x = f.pos.x - f.fwd.z * 5200 + f.fwd.x * 2500, z = f.pos.z + f.fwd.x * 5200 + f.fwd.z * 2500;
    this.pair = sendAt(C, 2, 'fighter', x, 900, z, f.pos.x - x, f.pos.z - z, 99, 200); this.pair.forEach((e, i) => { e.wingSide = i ? 1 : -1; e.kWas = e.k; e.k = { ...e.k, own: this.own }; e.hpWas = e.hp; }); this.joined = this.t;
    if (this.pair.length) { this.tell.toast('Two fighters: let them look, and go', 'bad'); this.tell.say('a23Two', 6, 0.3, 7); }
  }
  _alarm() { for (const e of this.pair) if (e.alive && e.kWas) { e.k = e.kWas; e.kWas = null; e.cooldown = 4; } this.pair.length = 0; }          // (now they are fighters like any other)

  update(dt, run) {
    const C = this.C, f = this.facts, P = C.player, c = this.courier; this.t += dt; f.at = run.phase;
    if (this.phase !== run.phase) { this.phase = run.phase; f.complete = false; f.failed = undefined; if (run.phase === 2 && !this.joined) this.wait = 9; if (run.phase === 3 || (run.phase > 3 && !this.moored)) { this.moored = true; this._harbour(); } if (run.phase >= 4) { this._land(); for (const e of this.guards ?? []) if (e.alive) wake(e); this.guards = null; } }
    if (run.phase > 3 || !c) { this.sure = null; return; }
    if (this.wait > 0 && (this.wait -= dt) <= 0) this._join();
    const r = this.range = Math.hypot(c.pos.x - P.pos.x, c.pos.z - P.pos.z), S = this.S, high = P.pos.y;
    f.far = r; this.at.x = c.pos.x; this.at.y = c.pos.y; this.at.z = c.pos.z;
    const doubt = this.back > 0 && this.back < 4; if (run.phase === 3 && !this.back && (this.last = (this.last ?? 0) + dt) > DOUBT) { this.back = 1; this.backT = 0; this.next = 99; this.look = 0; this.tell.toast('It turns back: down on the water', 'bad'); this.tell.beep(880, 0.07, 0.1); this.tell.beep(880, 0.07, 0.1); this.tell.say('a23Back', 8, 0, 4); }
    if (this.back === 1 && (this.backT += dt) > HEED) { this.back = 2; this.backT = 0; this.home0.x = c.pos.x; this.home0.z = c.pos.z; }
    if (run.phase >= 1 && !P.dead && !doubt && (this.waited -= dt) <= 0) { this.all += dt; if (r > NEAR && r < FAR) this.kept += r < WELL ? dt : dt / 2; }
    // --- what it knows. It looks round every so often, and says so a moment before (his notice: the first rock of its wings)
    if ((this.next -= dt) <= 0) { this.next = S.looks[this.level] * (0.85 + 0.3 * Math.random()); this.look = LOOK; this.told = false; }
    if (!this.told && this.next < S.warn[this.level] && run.phase >= 1) { this.told = true; if (r < LOOKS + 500) { this.tell.toast('It is about to look round', 'bad'); this.tell.beep(880, 0.07, 0.1); } }
    let up = 0;
    const seen = !P.dead && !(this.t < 6) && !C.hidden?.(c.pos, P.pos);
    // (the lower on the water he is, the harder to pick out of it)
    if (this.look > 0) { this.look -= dt; if (seen && r < LOOKS) up += 0.15 * (1 - (r - NEAR) / 3600) * clamp((high - 60) / 350, 0.3, 1); }
    if (this.back === 2 || this.back === 3) {          // (it looks ahead of itself now, and hard: under ninety metres he is part of the sea)
      const on = ((P.pos.x - c.pos.x) * c.fwd.x + (P.pos.z - c.pos.z) * c.fwd.z) / Math.max(r, 1);
      if (seen && on > 0.2 && r < 4200) up += 0.55 * (1 - r / 6000) * clamp((high - 80) / 260, 0.04, 1);
    } else if (seen && r < NEAR && !(this.waited > 0 && high < 200)) { up += 0.24 * (1.6 - r / NEAR); if ((this.close -= dt) <= 0) { this.close = 5; this.tell.toast('Too close: fall back', 'bad'); } }
    for (const e of this.pair) if (e.alive && seen && e.pos.distanceToSquared(P.pos) < 1500 * 1500) up += 0.12;
    // (firing anything behind it is heard, or seen)
    const shots = P.ammo + (C.rounds?.[C.special?.id] ?? 0); if (this.ammo >= 0 && shots < this.ammo && r < 6000) this.m1 += 0.45; this.ammo = shots;
    this.m1 = clamp(this.m1 + (up > 0 ? up * S.keen[this.level] : -0.027) * dt, 0, 1); this.sure = this.m1;
    for (const e of this.pair) if (!e.alive || e.hp < e.hpWas) { this.m1 = 1; break; }          // (shooting at its company is no way to go unnoticed)
    if (this.m1 >= 1) {
      if (doubt) this.caught = true;
      this.noticed++; run.spotted?.(); this.m1 = 0.35; this._alarm();
      if (this.noticed > S.chances[this.level]) { f.failed = 'seen'; return; }
      this.tell.beep(196, 0.4, 0.16, 'sawtooth'); this.tell.toast(`It saw something: ${this.noticed} of ${S.chances[this.level] + 1}`, 'bad'); this.tell.say(this.noticed === 1 ? 'c23What' : 'a23Again', 7, 0.3, 7); this.look = 0;
    }
    // --- out of touch
    this.lost = r > GONE && run.phase >= 1 && !doubt && this.waited <= 0 ? this.lost + dt : Math.max(0, this.lost - dt * 2);
    if (this.lost > 2 && !this.far) { this.far = true; this.tell.toast('You are losing it: catch up', 'bad'); this.tell.say('a23Losing', 7, 0, 6); } else if (this.lost <= 0) this.far = false;
    if (this.lost > 16 || (run.phase === 0 && this.t > 75)) { f.failed = 'gone'; return; }
    // the two leave again after a while
    if (this.pair.length && this.t - this.joined > 40) { for (const e of this.pair) if (e.alive) { e.k = e.kWas ?? e.k; e.kWas = null; goHome(e, -c.fwd.z, c.fwd.x); } this.pair.length = 0; this.tell.toast('The two are leaving', 'good'); }
    f.complete = run.phase === 0 ? r < 2900 : run.phase === 1 ? this.leg >= PASSED[1] : run.phase === 2 ? this.leg >= PASSED[2] && !this.pair.length : this.leg >= LAST && Math.hypot(c.pos.x - this._place(LAST).x, c.pos.z - this._place(LAST).z) < 1500;
  }
  _harbour() {
    const C = this.C, P = C.player.pos, list = C.spawnShips?.(ANCHORAGE.map(([kind, x, z, heading]) => ({ kind, x: P.x + wrap(x - P.x), z: P.z + wrap(z - P.z), heading, speed: 0, calm: true }))) ?? [];
    for (const e of list) if (e.kind === 'escort') e.k = this._soft ??= { ...e.k, gunHit: e.k.gunHit * 0.5, flakHit: e.k.flakHit * 0.5, mslRange: 0 };          // (caught at anchor: guns, and nobody at the missiles)
    // (and nobody at the guns either, until it is said that they have seen him: he has a moment to look at the place)
    this.guards = list.filter(e => e.kind === 'escort'); if (this.phase < 4) for (const e of this.guards) sleep(e);
  }
  // down behind the cliff, and out of the fight
  _land() { this._alarm(); const f = this.courier; if (f) { this._back(f); this.C.removeFriend?.(f); } this.courier = null; this.gone = true; }
  _back(f) { f.pilot = null; f.home = false; f.name = this._was.name; f.tag = f.tagHit = null; }
  // (shot down, or into a wall of the Sound: put back two kilometres behind it, over the way it came)
  again() {
    const f = this.courier; if (!f || this.leg < WALLS || this.phase > 3) return false; const a = this._place(this.leg - 1), x = a.x, z = a.z, d = Math.hypot(f.pos.x - x, f.pos.z - z) || 1, b = this._place(this.leg - 2);
    const h = Math.max(f.pos.y, 260) + 120; if (d > 1500) this.tell.setOff(x, h, z, f.pos.x - x, f.pos.z - z); else this.tell.setOff(b.x, h, b.z, x - b.x, z - b.z); this.lost = 0; return true;
  }
  kill() {} driven() {}
  owns() { return false; }
  rows() { const pct = this.all > 0 ? Math.round(this.kept / this.all * 100) : 0; return [['Stayed with it', `${pct}%`, pct * 30], ['It saw something', this.noticed ? `${this.noticed} ${this.noticed === 1 ? 'time' : 'times'}` : 'Never', this.noticed ? -this.noticed * 700 : this.all > 0 ? 1500 : 0], ...(this.back > 3 ? [['It turned back to look', this.unseen ? 'Saw only weather' : 'Saw you', this.unseen ? UNSEEN : 0]] : [])]; }
  mark(marks, pool, phase) {
    const to = this.m.phases[phase]?.to, k = pool[0], was = k.name + marks.length; if (phase === 4) { marks.length = 0; return was !== k.name + 0; }
    const S = to && this.tell.ship()?.pos; k.x = to ? S?.x ?? this.goal.x + to.x : this.at.x; k.y = to ? 60 : this.at.y; k.z = to ? S?.z ?? this.goal.z + to.z : this.at.z; k.name = to ? to.name : 'Courier'; marks[0] = k; marks.length = 1;
    return was !== k.name + marks.length;
  }
  keep() { return { leg: this.phase >= 4 ? WAY.length : Math.max(this.leg, (FROM[this.phase] ?? 0) + 1), kept: this.kept, all: this.all, noticed: Math.max(0, this.noticed - 1), landed: this.phase >= 4 }; }
  release() { this._alarm(); if (this.courier && this._was) this._back(this.courier); this.courier = null; }
}
