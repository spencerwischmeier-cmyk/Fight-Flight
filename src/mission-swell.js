// "Long Swell", the eleventh mission and the first of the second act: a sea battle at dawn, off Hoarfell (off Gull Rocks until round 33). Their fleet has come out for the Morrow
// (`game.carrier`). Three tenders, sixteen kilometres off, send up flights off catapults for as long as they float, and every flight makes for
// her: he can stay and meet them, or go for the tenders and leave the Morrow to Ember Two and Three. With all three gone the rest are
// told to go home, and go (whoever is let go counts for something); three who will not listen come for Ember Two. Then the deck again.
// The fight has no carrier to shoot at, so the Morrow is a friend it cannot see (`deck` below): enemy jets hunt her and their missiles find
// her as they would a wingman, and each hit is counted here. No page in it: it runs in Node.
import * as THREE from 'three';
import { wrap, POINTS } from './mission-logic.js';
import { Hunters, goHome, sendAt, MERCY, shotLeaving } from './mission-hunters.js';

const SOLID = 1e6;                // the Morrow's own armour, put back after every hit: what counts is how many there were

export const SWELL = {
  id: 'long-swell', name: 'Long Swell', place: 'Off the Long Sound', area: 'north', sky: 'dawn', kind: 'sea battle', act: 2,
  medal: { id: 'clear-long-swell', name: 'Long Swell', text: 'Sink the three tenders, and keep the Morrow afloat.' },
  blurb: 'Their fleet is after our carrier. Sink the three ships that launch its jets.',
  checkpoints: true,
  brief: ['a21Fleet', 'a21Brief2', 'a21Brief3'],
  expect: 'Flights leave the three tenders one after another, and every one makes for the Morrow. Stay and meet them, or go and sink the tenders: Ember Two and Three hold what they can.',
  suits: { by: 'speed', text: 'A fast one does well: it\'s a long way to the tenders, and back.' },
  lives: 5, par: 330, leaks: 6, ranks: { S: 13200, A: 11300, B: 6300, easy: { S: 10800, A: 9200, B: 5800 }, hard: { S: 16500, A: 12500, B: 7500 } },
  through: { one: 'A missile', many: 'missiles', row: 'Hits on the Morrow', why: 'The Morrow was hit too often' },
  hints: { leak: 'With each tender gone the flights come more slowly. A lock or a hit turns an attacker on you, and off the Morrow.' },
  goal: { island: 'Hoarfell', reach: 500, town: { x: 50980, z: 17980, name: 'Morrow' } },          // (nine kilometres off the mouth of the Long Sound; the tenders to the north of her, with the white coast on his right all the way there)
  ship: { x: 0, z: 0, toward: { x: -600, z: -15000 }, speed: 7 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: -36, y: 190, z: -900, toward: { x: -600, z: -15000 } } },          // (just off her bow)
  // the tenders and the warships with them, metres from the goal; how often one of them sends a flight up, and what is in it
  battle: {
    tenders: [{ x: 2300, z: -16200 }, { x: -700, z: -15300 }, { x: -3500, z: -16400 }], warships: [{ x: 900, z: -14400 }, { x: -2300, z: -14600 }], speed: 11,
    calm: { easy: 1.6, normal: 2, hard: 2.6 },          // (how much more seldom than others the warships fire: on Hard nine in ten of the missiles that struck a slow pilot were theirs)
    first: 3, every: { easy: 45, normal: 36, hard: 38 }, most: 9, all: { easy: 8, normal: 10, hard: 11 }, decoys: { easy: 0.5, normal: 0.42, hard: 0.47 }, wings: { easy: 1, normal: 0.85, hard: 0.85 },          // (all: how many flights they have in them; decoys: the share of missiles her own put off, before she is hit; wings: how often Ember Two and Three may fire, 1 as any friend does: they are to hold the flights up, not to stop them)
    alone: { after: 100, over: 130, decoys: 0.4 },          // (whoever does nothing for her: after so many seconds, growing over so many more, her decoys are worth this share of what they were; and by then her two wingmen have nothing left to fire)
    flights: [['fighter', 2], ['drone', 3], ['fighter', 2], ['fighter', 3], ['drone', 4]],
  },
  calls: { leak: ['a21Hit', null, 'a21Hit2', null], lastLeak: 'a21Last', win: 'a21Win' },
  phases: [
    {
      goal: 'Sink the tenders', plan: 'Sink the three tenders before the Morrow is hit too often', mood: 'dawn',
      objective: { type: 'job' },
      groups: [
        { ships: [], job: true },          // (the tenders and their warships: `ships()` below)
        { n: 2, at: 1, kind: 'fighter', run: 12500, side: 0, height: 2200, hold: 9 },          // (their own guard, over the tenders)
      ],
      start: { toast: 'First flight: bound for the Morrow', say: 'a21Go' },
      tips: [{ at: 8, say: 'w21Stay' }, { at: 17, say: 'v21All' }, { at: 26, toast: 'Tenders: four missiles, or rockets' }, { at: 50, toast: 'A lock or a hit draws them onto you' }],
      done: { toast: 'All three gone: they turn back', say: 'a21All' }, rest: 9,
    },
    {
      goal: 'Shoot down the three', plan: 'Beat whoever doesn\'t go home', mood: 'boss',
      objective: { type: 'job' },
      at: { x: -900, y: 1300, z: -3500, toward: { x: -600, z: -15000 } },
      start: { toast: 'Three aren\'t going home', say: 'a21Three' },
      tips: [{ at: 24, toast: 'Aces break a lock: fire at once' }],
      done: { toast: 'Only the sea is left', say: 'a21Quiet' }, rest: 4,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 6000, least: 13 }, mood: 'home',
      at: { x: -900, y: 1300, z: -9500, toward: { x: 0, z: 0 } },
      to: { x: 0, y: 120, z: 0, name: 'Morrow', ship: true },
      tips: [{ at: 7, say: 'a21Home' }],
    },
  ],
};

export class Swell {
  // tell: { ship() (the Morrow, or null), leaked(), say(key, ...), toast(text, kind) }; was: how it stood at a checkpoint
  constructor(combat, m, goal, tell, was = null) {
    this.C = combat; this.m = m; this.B = m.battle; this.goal = goal; this.tell = tell;
    const L = this.level = this.B.every[combat.level?.id] ? combat.level.id : 'normal';
    this.every = this.B.every[L]; this.next = this.B.first; this.sent = 0; this.t = 0; this.smoke = 0; this.hits = was?.hits ?? 0; this.spared = was?.spared ?? 0; this.unkind = was?.unkind ?? 0; this.shame = was?.shame ?? 0;
    this.facts = { at: -1, done: 0, total: 3, complete: false, left: undefined, far: undefined, failed: undefined };
    this.tenders = []; this.wings = []; this.three = []; this.leaving = new Set(); this.hunters = new Hunters(combat); this.phase = -1; this.struck = false; this.wait = 0; this.alone = 0; this.worth = 1; this.hull = 0;
    const F = tell.ship()?.fwd;
    // the Morrow as the fight sees her: a friend that is in nobody's list. Her decoys work as a jet's flares do.
    this.deck = { friend: true, ship: false, name: 'Morrow', alive: true, dead: false, home: false, pilot: true, invuln: 0, hp: SOLID, maxHp: SOLID, hitT: 0, flared: 1, kills: 0, size: 3, target: null,
      k: { spoof: this.B.decoys[L] }, pos: new THREE.Vector3(), vel: new THREE.Vector3(), fwd: new THREE.Vector3(F?.x ?? -1, 0, F?.z ?? 0) };
    this._screen();
    this._sail(0); this._at = new THREE.Vector3(); this._way = new THREE.Vector3();
    this._orbit = (f, dt) => this._circle(f, dt);
  }
  // where she is: with no ship in the game, a place that sails as she would
  _sail(dt) {
    const s = this.tell.ship(), d = this.deck, S = this.m.ship, P = this.C.player.pos;
    this.run = (this.run ?? 0) + S.speed * dt;
    const ux = S.toward.x - S.x, uz = S.toward.z - S.z, l = Math.hypot(ux, uz) || 1;
    if (s?.on !== false && s?.pos) d.pos.set(s.pos.x, 26, s.pos.z);
    else d.pos.set(P.x + wrap(this.goal.x + S.x + ux / l * this.run - P.x), 26, P.z + wrap(this.goal.z + S.z + uz / l * this.run - P.z));
    d.fwd.set(ux / l, 0, uz / l); d.vel.copy(d.fwd).multiplyScalar(S.speed);
  }
  // The tenders and the warships are put on the sea, making for the Morrow.
  ships() {
    const C = this.C, B = this.B, P = C.player.pos, X = x => P.x + wrap(this.goal.x + x - P.x), Z = z => P.z + wrap(this.goal.z + z - P.z), to = s => Math.atan2(X(s.x) - X(0), Z(s.z) - Z(0)) * 180 / Math.PI;
    const list = C.spawnShips?.([...B.tenders.map(s => ({ kind: 'cargo', x: X(s.x), z: Z(s.z), heading: to(s), speed: B.speed })), ...B.warships.map(s => ({ kind: 'escort', x: X(s.x), z: Z(s.z), heading: to(s), speed: B.speed, calm: true }))]) ?? [];
    for (const e of list) {
      if (e.kind === 'cargo') { e.k = this._tender ??= { ...e.k, name: 'Tender', many: 'tenders', tag: 'TENDER' }; this.tenders.push(e); }
      else e.k = this._warship ??= { ...e.k, gunHit: e.k.gunHit * 0.6, flakHit: e.k.flakHit * 0.6, mslEvery: e.k.mslEvery * this.B.calm[this.level] };          // (they are there to be reckoned with, not to be the whole of it)
    }
    return list.length;
  }
  get afloat() { let n = 0; for (const e of this.tenders) if (e.alive) n++; return n; }

  // One flight off the catapults of whichever tender is next.
  _launch() {
    const C = this.C, up = this.tenders.filter(e => e.alive), T = up[this.sent % up.length]; if (!T || (this.sent >= this.B.all[this.level] && !(this.worth < 0.6))) return;          // (they have so many flights in them; but not for somebody who is only waiting for that)
   
    let n = 0; for (const e of C.enemies) if (e.alive && !e.ship) n++;
    if (n >= this.B.most) { this.next = 6; return; }
    const [kind, many] = this.B.flights[this.sent % this.B.flights.length], D = this.deck.pos, first = this.sent === 0;
    // (the first flight was up before he was: it is met half way)
    const k = first ? 0.42 : 0, x = T.pos.x + (D.x - T.pos.x) * k, z = T.pos.z + (D.z - T.pos.z) * k;
    const list = sendAt(C, many, kind, x, first ? 900 : 60, z, D.x - x, D.z - z, first ? 10 : 7);
    for (const e of list) this.hunters.add(e, this.deck);
    if (!list.length) { this.next = 6; return; }
    if (!first) { this._at.copy(T.pos).setY(34); C._spawn?.('glare', this._at, 0, 0, 0, 0.35, 20, 34); for (let i = 0; i < 4; i++) C._spawn?.('foam', this._at, T.fwd.x * (20 + 14 * i), 3, T.fwd.z * (20 + 14 * i), 2.4, 7, 26); }          // (the catapult's flash and its steam)
    if (this.sent === 1) this.tell.say('a21More', 5, 0.3, 7);
    this.sent++; this.next = this.every * [2.2, 1.3, 1][Math.min(up.length, 3) - 1] * Math.min(1, 0.4 + this.worth);
  }

  // Ember Two and Three stay over the Morrow: with somebody to fight near her they fight as any friend does; else they go round her.
  _wings(dt) {
    const C = this.C, D = this.deck.pos;
    if (!this.wings.length && !this.asked) {
      this.asked = true;
      const list = C.spawnFriends?.(2, { bearing: 160, distance: 420, hold: 4, quiet: true }) ?? [];
      list.forEach((f, i) => { f.name = ['Ember Two', 'Ember Three'][i]; f.tag = f.tagHit = null; f.hp = f.maxHp = 1200; this.wings.push(f); f.num = i; });          // (nobody is lost here but by the story)
    }
    // (looked at four times a second: what each goes for is kept for two)
    const look = (this.look = (this.look ?? 0) - dt) <= 0; if (look) this.look = 0.25;
    for (const f of this.wings) {
      if (!f.alive || f.home) continue;
      if (!f.pilot && f.target?.alive) f.cooldown += dt * (1 - this.B.wings[this.level]);
      if (!look) continue;
      let best = null, bd = 6500 * 6500;
      for (const h of this.hunters.list) { const e = h.e; if (!e.alive || this.wings.some(o => o !== f && o.alive && o.target === e)) continue; const d = e.pos.distanceToSquared(D); if (d < bd) { bd = d; best = e; } }
      if (best && this.worth > this.B.alone.decoys + 0.01) { f.pilot = null; f.target = best; f.pickT = 2; f.order = null; }
      else f.pilot = this._orbit;
    }
  }
  _circle(f, dt) {
    const C = this.C, D = this.deck.pos, a = this.t * 0.11 + f.num * Math.PI;
    f.dist = f.pos.distanceTo(C.player.pos); f.state = 'transit'; f.low = 400;
    C._fly(f, this._way.set(D.x + Math.cos(a) * 2300, 1500 + f.num * 250, D.z + Math.sin(a) * 2300), f.turn, 250, dt); C._wear(f);
  }

  // Her own guns: bursts of tracer at whoever has come nearest, from the side of her that faces them. (Only while he is near enough to see it: a stand of
  // hers that nobody watches is in the decoys.) What they bring down is hers, as a wingman's is his.
  _guns(dt) {
    const C = this.C, D = this.deck; if (!C.tracers?.fire || (this.gunT = (this.gunT ?? 0) - dt) > 0) return;
    this.gunT = 0.1; if (D.pos.distanceToSquared(C.player.pos) > 64e6) return;
    if ((this.rounds = (this.rounds ?? 0) - 1) <= 0) {          // (a burst is done: a breath, and who is next)
      this.rounds = 14; this.gunT = 0.9; this.aimed = null; let bd = 2300 * 2300; for (const h of this.hunters.list) { const d = h.e.alive ? h.e.pos.distanceToSquared(D.pos) : 1e12; if (d < bd) { bd = d; this.aimed = h.e; } }
      return;
    }
    const e = this.aimed; if (!e?.alive) return;
    const w = this._way.subVectors(e.pos, D.pos), l = w.length(), t = l / 1050; if (l < 200) return;
    const from = this._at.copy(D.pos).addScaledVector(w, 75 / l); from.y = Math.max(from.y, 34); w.addScaledVector(e.vel, t).multiplyScalar(1 / l); w.x += (Math.random() - 0.5) * 0.035; w.y += (Math.random() - 0.5) * 0.035; w.z += (Math.random() - 0.5) * 0.035;
    const r = C.tracers.fire(from, w.normalize().multiplyScalar(1050), 2.4); if (r) { r.by = D; r.foe = false; r.dim = this.rounds % 3 !== 0; }
  }

  // the three who stay: they come for Ember Two, and he does not get away
  _three() {
    const C = this.C, D = this.deck.pos, a = Math.atan2(-this.deck.fwd.x, -this.deck.fwd.z) + 0.9, two = this.wings[0];
    const at = [D.x - Math.sin(a) * -6500, 2600, D.z - Math.cos(a) * -6500];
    this.three = sendAt(C, 3, 'ace', ...at, D.x - at[0], D.z - at[2], 6, 420);
    if (two?.alive) for (const e of this.three) this.hunters.add(e, two); else this.struck = true;
    this.wait = 0;
  }

  update(dt, run) {
    const C = this.C, D = this.deck, f = this.facts, now = Math.max(0, run.phase);
    this.t += dt; this._sail(dt);
    if (D.hp < SOLID) { D.hp = SOLID; this.hits++; this._hit(); this.tell.leaked(); if (run.over) return; }
    f.at = run.phase;
    if (this.phase !== run.phase) { this.phase = run.phase; if (run.phase === 1) this._three(); }
    if (run.phase <= 1) this._wings(dt);
    this.hunters.update(dt);
    if (now === 0) {
      this._guns(dt); if (run.phase === 0) this._alone(dt);
      if (run.phase === 0 && this.tenders.length && (this.next -= dt) <= 0) this._launch();
      f.total = this.tenders.length || 3; f.done = f.total - (this.tenders.length ? this.afloat : 3); f.complete = this.tenders.length > 0 && !this.afloat;
      if (f.complete) this._turnBack();
    } else if (now === 1) {
      this.wait += dt;
      const two = this.wings[0];
      if (!this.struck) { let near = 1e9; if (two?.alive) for (const e of this.three) if (e.alive) near = Math.min(near, e.pos.distanceTo(two.pos)); if (!two?.alive || near < 1500 || this.wait > 13) this._twoIsHit(two); }
      let left = 0; for (const e of this.three) if (e.alive) left++;
      f.total = this.three.length; f.done = f.total - left; f.complete = this.wait > 3 && left === 0 && this.struck;
    }
    // hit three times, she smokes
    if (this.hits > 2 && (this.smoke -= dt) <= 0 && D.pos.distanceToSquared(C.player.pos) < 144e6) { this.smoke = 0.3; this._at.copy(D.pos).addScaledVector(D.fwd, -40); this._at.y = 42; C._spawn?.('soot', this._at, 5, 13, 3, 9, 7, 34); }
  }
  // Every hit makes her harder to hit again: from the third she lays smoke, and says so. (Without it a slow pilot lost her four times in five, however he flew.)
  _screen() { this.deck.k.spoof = Math.min(0.88, this.B.decoys[this.level] + 0.11 * this.hits) * this.worth; }
  // How long it is since he did anything for her (a hit on a ship, an enemy shot down, a lock on somebody). Nobody who plays comes near `after`: the way to the tenders is
  // a minute. Whoever only looks on finds that two wingmen cannot do it alone: they run dry, her decoys run out, and she is gone in some five minutes.
  _alone(dt) {
    const C = this.C, A = this.B.alone; let hull = 0; for (const e of C.enemies) if (e.ship && e.alive) hull += e.hp;
    if (hull < this.hull) this.alone = 0; else this.alone = Math.max(0, this.alone + (C.target?.alive && C.lock > 0.5 ? -8 * dt : dt));
    this.hull = hull; const was = this.worth; this.worth = 1 - (1 - A.decoys) * Math.min(1, Math.max(0, (this.alone - A.after) / A.over));
    if (this.worth !== was) this._screen();
    if (this.alone > A.after + 15 && !this.asked2) { this.asked2 = true; this.tell.toast('Ember Two: we can\'t hold them alone', 'bad'); }
  }
  _hit() { const C = this.C; this._screen(); if (this.hits === 3) this.tell.toast('The Morrow lays smoke: harder to hit', 'info'); this._at.copy(this.deck.pos).addScaledVector(this.deck.fwd, (this.hits * 37) % 120 - 60); this._at.y = 24; C.groundBlast?.(this._at, 0.9, true); }
  _twoIsHit(two) {
    this.struck = true;
    for (const h of this.hunters.list) h.roused = 1e9;          // (and now they want the player)
    for (const e of this.three) { e.prey = null; e.preyT = 0; }
    if (!two?.alive) return;
    two.pilot = null; this.C._hitFriend?.(two, 1e5);
    this.tell.say('w21Hit', 8, 0.4, 8); this.tell.say('a21Down', 7, 9, 14);
    const three = this.wings[1]; if (three?.alive) { three.pilot = null; three.target = null; }          // (Ember Three fights on, on his own)
  }
  // The tenders are gone: Evensong tells whoever is left to go home, and they do.
  _turnBack() {
    if (this.turned) return; this.turned = true;
    const D = this.deck.pos;
    for (const h of [...this.hunters.list]) if (h.e.alive) { this.leaving.add(h.e); goHome(h.e, h.e.pos.x - D.x || 1, h.e.pos.z - D.z); }
    this.hunters.list.length = 0;
    this.tell.say('v21Home', 7, 5.5, 14);
  }
  driven(e) { if (this.leaving.delete(e)) this.spared++; }          // (one of those has got away)
  kill(e, how) { if (how !== 'friend') this.alone = 0; if (this.leaving.delete(e) && how !== 'friend') { this.unkind++; this.shame += POINTS[e.kind] ?? 0; } }
  owns() { return false; }
  down() {}
  // Points of its own on the debrief: [what, how many, points].
  rows() { return [['Let go home', String(this.spared), this.spared * MERCY], ...shotLeaving(this)]; }
  // The places worth pointing at: the tenders, and the Morrow.
  mark(marks, pool, phase) {
    let n = 0; const was = marks.length;
    for (let i = 0; i <= this.tenders.length; i++) {
      const e = this.tenders[i], p = e ? e.pos : this.deck.pos; if (e && (phase > 0 || !e.alive)) continue;
      const k = pool[n]; k.x = p.x; k.y = e ? 30 : 60; k.z = p.z; k.name = e ? 'Tender' : 'Morrow'; marks[n++] = k;
    }
    marks.length = n;
    return was !== n;
  }
  keep() { return { hits: this.hits, spared: this.spared, unkind: this.unkind, shame: this.shame }; }
  release() { for (const f of this.wings) f.pilot = null; this.wings.length = 0; this.deck.alive = false; for (const e of this.C.enemies) if (e.prey === this.deck) e.prey = null; }
}
