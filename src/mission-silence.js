// "White Silence", the thirteenth mission: somewhere on the glacier and the plateau beside it three listening posts of theirs sit under nets and snow and hear
// everything that flies. Nothing marks them. What gives them away is their own breath (a thread of steam, straight up, a few seconds at a time; what the
// wind lifts off a ridge goes sideways and is only snow) and what the snow does: whoever goes over one low blows it off the nets. They hear him as he looks
// for them, and each time they are sure they call one of the two patrols that go round up there. `Silence` is all of it. No page in it: it runs in Node.
import * as THREE from 'three';
import { NorthJob, clamp, levelOf } from './mission-north.js';
import { sendAt } from './mission-hunters.js';

export const SILENCE = {
  id: 'white-silence', name: 'White Silence', place: 'The glacier', area: 'north', sky: 'overcast', kind: 'hunt', act: 2,
  medal: { id: 'clear-white-silence', name: 'White Silence', text: 'Find and destroy the three listening posts under the snow.' },
  blurb: 'Three listening posts are hidden under the snow. Find them by their steam.',
  checkpoints: true,
  brief: ['a26Brief1', 'v26Brief2', 'a26Brief3'],
  expect: 'Look for steam that goes straight up: snow off a ridge blows sideways. Fly low over it and the snow comes off. Then come round and destroy it. They hear you: slow is quiet, a burner is loud.',
  suits: { by: 'turn', text: 'One that turns well does best: low over the ice, and round again.' },
  lives: 4, par: 270, ranks: { S: 11000, A: 9000, B: 6500 },
  hints: { down: 'Slow and dry they hardly hear you. In the open over the ice, turn toward a patrol and not away from it.' },
  bar: 'Heard',
  goal: { island: 'Hoarfell', reach: 2600 },
  ship: { x: -9200, z: -6400, toward: { x: -2000, z: -2600 }, speed: 6 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: -8400, y: 190, z: -5980, toward: { x: -2000, z: -2600 } } },
  // where a post may lie (three of the six do; over the others the wind lifts snow); how near and how low he must go over it; how well they hear; the patrols' rounds
  hunt: {
    spots: [[2000, -2380], [80, -2540], [-2800, -1020], [-3440, -2460], [160, -940], [2240, 340]], posts: 3, near: { easy: 480, normal: 400, hard: 340 }, low: { easy: 380, normal: 320, hard: 270 },
    ears: { easy: 0.10, normal: 0.14, hard: 0.18 }, reach: 3600, rounds: [[1300, -1900, 2300], [-2700, -1500, 2300]], eyes: 1500,
  },
  calls: { win: 'a26Win' },
  phases: [
    {
      goal: 'Find the listening posts', plan: 'Find the three posts under the snow, and destroy them', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Look for steam going straight up', say: 'a26Go' },
      tips: [{ at: 14, say: 'v26Breath' }, { at: 24, toast: 'Go low over it: the snow comes off' }, { at: 70, toast: 'No burner near them: they hear it' }],
      done: { toast: 'That was the last of the three', say: 'a26Quiet' }, rest: 3,
    },
    {
      goal: 'Beat the patrols', plan: 'Then the patrols, who know where you are now', mood: 'boss',
      objective: { type: 'job' },
      at: { x: -4200, y: 1500, z: -3400, toward: { x: 1300, z: -1900 } },
      start: { toast: 'Both patrols have turned to you', say: 'e26Blind' },
      tips: [{ at: 14, say: 'v26Tern' }],
      done: { toast: 'The sky is quiet' }, rest: 3,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 6000, least: 12 }, mood: 'home',
      to: { x: -9200, y: 120, z: -6400, name: 'Morrow', ship: true }, at: { x: -1500, y: 1500, z: -3400, toward: { x: -9200, z: -6400 } },
      tips: [{ at: 4, say: 'a26Home' }],
    },
  ],
};

export class Silence extends NorthJob {
  constructor(combat, m, goal, tell, was = null) {
    super(combat, m, goal, tell); const H = this.H = m.hunt, L = this.level = levelOf(combat, H.near);
    this.nearly = H.near[L]; this.lowly = H.low[L]; this.ears = H.ears[L]; this.m1 = 0; this.called = was?.called ?? 0; this.gone = was ? H.posts : 0; this.first = was?.first ?? 0; this.rounds = [];
    const list = H.spots.map((q, i) => i); if (!was) for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    // (a post: { at, real, found, e: what stands there once the snow is off }; one that is not real is only the wind)
    this.posts = was ? [] : list.map((i, k) => ({ at: this.place(...H.spots[i], 3), real: k < H.posts, found: false, e: null, done: false, beat: i * 1.9, puffT: 0 }));
    this.own = (C, e, dt) => this._round(e, dt); this.sure = 0;
  }
  // The two patrols go round and round until somebody calls them, or they see him.
  _patrols() {
    const C = this.C; this.H.rounds.forEach(([x, z, r], i) => {
      const c = this.place(x, z), list = sendAt(C, 2, 'fighter', c.x + r, 1550, c.z, 0, 1, 6, 160), at = { c, r, i, list, awake: false };
      for (const e of list) { e.beatOf = at; e.kWas = e.k; e.k = { ...e.k, own: this.own }; } this.rounds.push(at);
    });
  }
  _round(e, dt) {
    const C = this.C, R = e.beatOf, P = C.player; if (!R) return; this.near(R.c); e.dist = e.pos.distanceTo(P.pos); e.state = 'transit';
    const a = Math.atan2(e.pos.z - R.c.z, e.pos.x - R.c.x) + 0.42, s = R.list.indexOf(e); this._a.set(R.c.x + Math.cos(a) * (R.r + s * 170), 1500 + s * 50, R.c.z + Math.sin(a) * (R.r + s * 170));
    C._fly(e, this._a, e.turn, 205, dt); C._wear(e);
    if (!P.dead && e.dist < this.H.eyes && this.t > 8 && !C.hidden?.(e.pos, P.pos)) this._rouse(R, 'A patrol has seen you'); else if (e.hp < e.maxHp) this._rouse(R, null);
  }
  _rouse(R, words) {
    if (!R || R.awake) return false; R.awake = true;
    for (const e of R.list) if (e.kWas) { if (e.beatOf === R) e.k = e.kWas; e.kWas = null; e.beatOf = null; e.cooldown = 3 + Math.random() * 2; }
    if (words && R.list.some(e => e.alive)) this.tell.toast(words, 'bad'); return true;
  }
  // The snow comes off: a great white breath, and there it stands.
  _uncover(q) {
    const C = this.C; q.found = true; this.puff(q.at, 24, 0, 11, 0, 24, 3.6, 7, 30);
    if (!q.real) { this.tell.toast('Only the wind. Look for steam that stands', 'info'); return; }
    if (!this.first) { this.first = this.t; this.tell.say('a26There', 7, 0.2, 6); }
    const e = C.spawnSites?.([{ kind: 'radar', x: q.at.x, z: q.at.z, calm: true }])?.[0] ?? null; this.tell.toast('There, under the snow: destroy it', 'good');
    if (e) { e.k = this._post ??= { ...e.k, name: 'Listening post', many: 'listening posts', tag: 'POST' }; e.tint = [1.6, 1.65, 1.75]; q.e = e; q.cry = 9; } else q.done = true;
  }
  _posts(dt) {
    const C = this.C, P = C.player; let loud = 0, n = 0;
    for (const q of this.posts) {
      if (q.done || (q.found && !q.real)) { if (q.done && q.real) n++; continue; }
      this.near(q.at); const d = this.flat(q.at), over = P.pos.y - q.at.y;
      if (q.e) { if (!q.e.alive) { q.done = true; n++; this.puff(q.at, 10, 0, 16, 0, 16, 3, 8, 30); if (n < this.H.posts) this.tell.say(n === 1 ? 'a26One' : 'a26Two', 6, 0.4, 6); continue; } if ((q.cry -= dt) <= 0) { q.cry = 1e9; this._hear('It is calling for help: a patrol is coming'); } }
      else if (!P.dead && d < this.nearly && over < this.lowly) this._uncover(q);
      // its breath, four seconds in nine; and the wind over the other places, which goes sideways
      if (!q.found && d < 9000 && (q.puffT -= dt) <= 0) {
        if (q.real) { const on = (this.t + q.beat) % 9 < 4.6; q.puffT = on ? 0.3 : 0.15; if (on) this.puff(q.at, 1, 1.2, 13, 0.6, 1, 6.5, 3, 20, 'smoke'); }
        else { q.puffT = 0.34; this.puff(q.at, 1, 19, 1.5, 9, 5, 3.4, 6, 26); }
      }
      if (q.real && d < this.H.reach && !P.dead) loud = Math.max(loud, 1 - d / this.H.reach);
    }
    const noise = clamp((P.speed - 200) / 220, 0, 0.7) + 0.7 * clamp(this.tell.boost?.() ?? 0, 0, 1);
    this.m1 = clamp(this.m1 + (loud > 0 && noise > 0.05 ? loud * noise * this.ears * 2 : -0.05) * dt, 0, 1); this.sure = this.m1;
    if (this.m1 >= 1) { this.m1 = 0.3; this.called++; this._hear('They heard that: a patrol is coming'); if (this.called === 1) this.tell.say('a26Heard', 6, 0.3, 6); }
    this.facts.total = this.H.posts; this.facts.done = n; this.facts.complete = n >= this.H.posts;
  }
  _hear(words) { let best = null, bd = 1e12; for (const R of this.rounds) if (!R.awake && R.list.some(e => e.alive)) { const d = this.flat(R.c); if (d < bd) { bd = d; best = R; } } if (best) { this._rouse(best, words); this.tell.beep(196, 0.4, 0.14, 'sawtooth'); } }

  update(dt, run) {
    const f = this.facts, now = run.phase; this.t += dt; this.pt += dt;
    if (this.begin(run)) {
      if (now === 0 && !this.rounds.length) this._patrols();
      if (now >= 1) { this.sure = null; for (const R of this.rounds) this._rouse(R, null); }
      if (now === 1) { const up = this.rounds.flatMap(R => R.list).filter(e => e.alive).length, a = this.place(2600, -5200), c = this.place(0, -2000); this.last = sendAt(this.C, 1, 'ace', a.x, 1900, a.z, c.x - a.x, c.z - a.z, 7); if (up < 2) this.last.push(...sendAt(this.C, 2, 'fighter', a.x + 700, 1700, a.z - 600, c.x - a.x, c.z - a.z, 7)); }
    }
    if (now === 0) this._posts(dt);
    else if (now === 1) { let n = 0; const all = [...new Set([...this.rounds.flatMap(R => R.list), ...(this.last ?? [])])]; for (const e of all) if (e.alive && e.mood !== 'home') n++; f.total = all.length; f.done = all.length - n; f.complete = this.pt > 3 && n === 0; }
  }
  rows() { return [['Listening posts', `${this.phase >= 1 || this.gone ? this.H.posts : this.facts.done} of ${this.H.posts}`, (this.phase >= 1 || this.gone ? this.H.posts : this.facts.done) * 700], ['They heard you', this.called ? `${this.called} ${this.called === 1 ? 'time' : 'times'}` : 'Never', Math.max(0, 1500 - this.called * 500)]]; }
  mark(marks, pool, phase) { return this.lay(marks, pool, phase, phase <= 0 ? this.posts.filter(q => q.e?.alive).map(q => [q.at.x, q.at.y + 20, q.at.z, 'Post']) : []); }
  keep() { return { called: this.called, first: this.first }; }
  release() { for (const R of this.rounds) this._rouse(R, null); this.rounds.length = 0; }
}
