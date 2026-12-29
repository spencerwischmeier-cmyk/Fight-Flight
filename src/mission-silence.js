// "White Silence", the thirteenth mission: somewhere on the glacier and the plateau beside it three listening posts of theirs sit under nets and snow and hear
// everything that flies. Nothing marks them. What gives them away is their stove (a dark thread of smoke, straight up, a few seconds at a time; what the
// wind lifts off a ridge goes sideways, is white, and is only snow) and what the snow does: whoever goes over one low blows it off the nets. They hear him as he looks
// for them, and each time they are sure they call one of the two patrols that go round up there. `Silence` is all of it. No page in it: it runs in Node.
import * as THREE from 'three';
import { NorthJob, clamp, levelOf } from './mission-north.js';
import { sendAt } from './mission-hunters.js';

export const SILENCE = {
  id: 'white-silence', name: 'White Silence', place: 'The glacier', area: 'north', sky: 'overcast', kind: 'hunt', act: 2,
  // its own hour (src/scenery.js, `light`): falling snow with the day behind it, white above and white below
  light: { overcast: { snows: 1, tint: [0.90, 0.93, 0.98], lift: 2.3, sunTint: [0.12, 0.12, 0.125], veilTint: [0.94, 0.96, 1.0], landAmb: 1.25, air: 1.25 } }, hour: 'Falling snow',
  medal: { id: 'clear-white-silence', name: 'White Silence', text: 'Find and destroy the three listening posts under the snow.' },
  blurb: 'Three listening posts are hidden under the snow. Find them by their smoke.',
  checkpoints: true,
  brief: ['a26Brief1', 'v26Brief2', 'a26Brief3'],
  expect: 'Look for smoke that goes straight up: snow off a ridge blows sideways. Fly low over it and the snow comes off. Then come round and destroy it. They hear you: slow is quiet, a burner is loud.',
  suits: { by: 'turn', text: 'One that turns well does best: low over the ice, and round again.' },
  lives: 6, par: 270, ranks: { S: 8600, A: 7000, B: 4200, easy: { S: 7900, A: 6900, B: 5000 }, hard: { S: 11000, A: 8800, B: 4800 } },
  hints: { down: 'Slow and dry they hardly hear you. In the open over the ice, turn toward a patrol and not away from it.' },
  bar: 'Heard', look: 'snow',
  goal: { island: 'Hoarfell', reach: 2600 },
  ship: { x: -9200, z: -6400, toward: { x: -2000, z: -2600 }, speed: 6 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: -8400, y: 190, z: -5980, toward: { x: -2000, z: -2600 } } },
  // where a post may lie (three of the six do; over the others the wind lifts snow); how near and how low he must go over it; how well they hear; the patrols' rounds
  hunt: {
    spots: [[2000, -2380], [80, -2540], [-2800, -1020], [-3440, -2460], [1360, -1340], [-3520, -460]], posts: 3, near: { easy: 560, normal: 460, hard: 410 }, low: { easy: 430, normal: 360, hard: 280 },
    thin: { easy: 0.35, normal: 0.42, hard: 0.5 }, tells: { easy: [40, 25], normal: [60, 35], hard: [95, 55] }, ears: { easy: 0.10, normal: 0.14, hard: 0.18 }, reach: 3600, rounds: [[1300, -1900, 2300], [-2700, -1500, 2300]], eyes: 1500,
  },
  calls: { win: 'a26Win' },
  phases: [
    {
      goal: 'Find the listening posts', plan: 'Find the three posts under the snow, and destroy them', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Look for smoke going straight up', say: 'a26Go' },
      tips: [{ at: 14, say: 'v26Breath' }, { at: 24, toast: 'Go low over it: the snow comes off' }, { at: 70, toast: 'No burner near them: they hear it' }],
      done: { toast: 'That was the last of the three', say: 'a26Quiet' }, rest: 3,
    },
    {
      goal: 'Beat the patrols', plan: 'Then the patrols, who know where you\'re now', mood: 'boss',
      objective: { type: 'job' },
      at: { x: -4200, y: 1500, z: -3400, toward: { x: 1300, z: -1900 } },
      start: { toast: 'Both patrols have turned to you', say: 'e26Blind', wait: 5.5 },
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
    this.nearly = H.near[L]; this.lowly = H.low[L]; this.ears = H.ears[L]; this.m1 = 0; this.called = was?.called ?? 0; this.gone = was ? H.posts : 0; this.first = was?.first ?? 0; this.sent = was?.sent ?? 0; this.rounds = [];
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
    const C = this.C; q.found = true; const W = this.see(0)?.falls; if (W) W.breath(q.at.x, q.at.y, q.at.z, 44); else this.puff(q.at, 24, 0, 11, 0, 24, 3.6, 7, 30);
    if (!q.real) { this.tell.toast('Only the wind. Smoke goes straight up', 'info'); return; }
    if (!this.first) { this.first = this.t; this.tell.say('a26There', 7, 0.2, 11); }
    const e = C.spawnSites?.([{ kind: 'radar', x: q.at.x, z: q.at.z, calm: true }])?.[0] ?? null; this.tell.toast('There, under the snow: destroy it', 'good');
    if (e) { e.k = this._post ??= { ...e.k, name: 'Listening post', many: 'listening posts', tag: 'POST' }; e.tint = [1.6, 1.65, 1.75]; e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * this.H.thin[this.level])); q.e = e;          /* (a hut under a net: whoever has found it has done the work) */ q.cry = 9; } else q.done = true;
  }
  _posts(dt) {
    const C = this.C, P = C.player; let loud = 0, n = 0;
    for (const q of this.posts) {
      if (q.real && this.view?.falls) { this.near(q.at); const on = !q.found && (this.t + q.beat) % 9 < 6; q.smoke = clamp((q.smoke ?? 0) + (on ? dt * 0.7 : -dt * 0.5), q.found ? 0 : 0.35, 1); this.view.falls.thread(q.n ??= this.threads = (this.threads ?? -1) + 1, q.at.x, q.at.y + 2, q.at.z, 330, this.flat(q.at) < 9000 ? q.smoke : 0); }          // (one thread of it, that grows thin and thick again as the stove is fed)
      if (q.done || (q.found && !q.real)) { if (q.done && q.real) n++; continue; }
      this.near(q.at); const d = this.flat(q.at), over = P.pos.y - q.at.y;
      if (q.e) { if (!q.e.alive) { q.done = true; n++; this.puff(q.at, 10, 0, 16, 0, 16, 3, 8, 30); const all = this.posts.filter(x => x.done && x.real).length; if (all < this.H.posts) this.tell.say(all === 1 ? 'a26One' : 'a26Two', 6, 2.2, 8); continue; } if ((q.cry -= dt) <= 0) { q.cry = 1e9; this._hear('It\'s calling for help: a patrol is coming'); } }
      else if (!P.dead && d < this.nearly * (q.shown ? 1.5 : 1) && over < this.lowly * (q.shown ? 1.4 : 1)) this._uncover(q);
      // its smoke, five seconds in nine; and the wind over the other places, which goes sideways
      if (!q.found && d < 6000 && (q.puffT -= dt) <= 0 && !(q.real && this.view?.falls)) {
        // (a thread a hundred and ninety metres high, thin at the foot and wide at the top; and a scarf as long, lying on the wind)
        if (q.real) { const on = (this.t + q.beat) % 9 < 5, u = q.high = ((q.high ?? 0) + 0.618) % 1; q.puffT = 0.07; if (on) { this._a.copy(q.at); this._a.y += 4 + 186 * u; this._a.x += 14 * u * u; const p = this.C._spawn?.('soot', this._a, 1.4 * u, 7, 0.8 * u, 4, 6 + 7 * u, 11 + 15 * u); if (p) p.age = 0.75; } }          // (soot that has burnt out: dark against the snow)
        else if (this.view?.falls && !q.real) { const u = q.high = ((q.high ?? 0) + 0.618) % 1; q.puffT = 0.24; this.view.falls.puff(q.at.x + 90 * u, q.at.y + 5 + 12 * u, q.at.z + 45 * u, 34, 2 + 3 * u, 16, 5, 9, 30 + 16 * u, 0.62, 0.16); }
        else { const u = q.high = ((q.high ?? 0) + 0.618) % 1; q.puffT = 0.09; this._a.copy(q.at); this._a.x += 190 * u; this._a.z += 90 * u; this._a.y += 8 + 30 * u; this.puff(this._a, 1, 26, 2, 12, 5 + 6 * u, 3, 14 + 12 * u, 34 + 26 * u); }
      }
      // (something he can see from where he is gets a mark, whichever it is: what it is he has to see for himself)
      if (!q.spied && !P.dead && d < 3200 && ((q.at.x - P.pos.x) * P.fwd.x + (q.at.z - P.pos.z) * P.fwd.z) > 0.6 * d && !C.landBetween?.(P.pos, this._b.copy(q.at).setY(q.at.y + 60))) q.spied = true;
      if (q.real && d < this.H.reach && !P.dead) loud = Math.max(loud, 1 - d / this.H.reach);
    }
    // (whoever has found nothing for a while is shown the nearest of them by Evensong: the first after `tells[0]` seconds, each further one so long after the last was found)
    if (n !== this.had) { this.had = n; this.quietT = 0; } this.quietT = (this.quietT ?? 0) + (this.posts.some(q => q.e?.alive) ? 0 : dt); const T = this.H.tells[this.level];
    if (this.quietT > (n || this.told ? T[1] : T[0])) { let best = null, bd = 1e12; for (const q of this.posts) if (q.real && !q.found && !q.shown) { const d = this.flat(q.at); if (d < bd) { bd = d; best = q; } } this.quietT = 0; if (best) { best.shown = best.spied = true; this.tell.toast(this.told ? 'Evensong has marked another' : 'Evensong has marked one: look there', 'good'); if (!this.told) this.tell.say('v26Mark', 6, 0.5, 8); this.told = true; } }
    const noise = clamp((P.speed - 200) / 220, 0, 0.7) + 0.7 * clamp(this.tell.boost?.() ?? 0, 0, 1);
    this.m1 = clamp(this.m1 + (loud > 0 && noise > 0.05 ? loud * noise * this.ears * 2 : -0.05) * dt, 0, 1); this.sure = this.rounds.some(R => !R.awake) ? this.m1 : null;          // (with both patrols on him already it no longer matters what they hear)
    if (this.m1 >= 1) { this.m1 = 0.3; if (this._hear('They heard that: a patrol is coming')) { this.called++; if (this.called === 1) this.tell.say('a26Heard', 6, 0.3, 6); } }
    this.facts.total = this.H.posts; this.facts.done = n; this.facts.complete = n >= this.H.posts;
  }
  // (true: somebody was there to be called)
  _hear(words) { let best = null, bd = 1e12; for (const R of this.rounds) if (!R.awake && R.list.some(e => e.alive)) { const d = this.flat(R.c); if (d < bd) { bd = d; best = R; } } if (best) { this._rouse(best, words); this.tell.beep(196, 0.4, 0.14, 'sawtooth'); } return !!best; }

  update(dt, run) {
    const f = this.facts, now = run.phase; this.t += dt; this.pt += dt;
    if (this.begin(run)) {
      if (now === 0 && !this.rounds.length) this._patrols();
      if (now >= 1) { this.sure = null; for (const R of this.rounds) this._rouse(R, null); }
      if (now === 1) { const up = this.rounds.flatMap(R => R.list).filter(e => e.alive).length, a = this.place(2600, -5200), c = this.place(0, -2000); this.last = sendAt(this.C, 1, 'ace', a.x, 1900, a.z, c.x - a.x, c.z - a.z, 7); if (up < 2) this.last.push(...sendAt(this.C, 2, 'fighter', a.x + 700, 1700, a.z - 600, c.x - a.x, c.z - a.z, 7)); }
    }
    this.see(dt); if (now === 0) this._posts(dt);
    else if (now === 1) { this.letGo(85); let n = 0; const all = [...new Set([...this.rounds.flatMap(R => R.list), ...(this.last ?? [])])]; for (const e of all) if (e.alive && e.mood !== 'home') n++; f.total = all.length; f.done = all.length - n; f.complete = this.pt > 3 && n === 0; }
  }
  rows() { return [['Listening posts', `${this.phase >= 1 || this.gone ? this.H.posts : this.facts.done} of ${this.H.posts}`, (this.phase >= 1 || this.gone ? this.H.posts : this.facts.done) * 700], ['They heard you', this.called ? `${this.called} ${this.called === 1 ? 'time' : 'times'}` : 'Never', Math.max(0, 1500 - this.called * 750)], ...this.gonehome()]; }
  mark(marks, pool, phase) {
    if (phase > 0) return this.lay(marks, pool, phase, []); const l = this.posts.filter(q => (q.e ? q.e.alive : q.spied && !q.found)).map(q => [q.at.x, q.at.y + 20, q.at.z, q.e ? 'Post' : q.shown ? 'Smoke' : 'Something']);
    if (!l.length && !this.near1) { const c = this.place(-700, -1600, 420, this._mid ??= new THREE.Vector3()); if (this.flat(c) < 3600) this.near1 = true; else l.push([c.x, c.y, c.z, 'Search here']); }          // (first of all: which way?)
    return this.lay(marks, pool, phase, l);
  }
  keep() { return { called: this.called, first: this.first, sent: this.sent ?? 0 }; }
  release() { super.release(); for (const R of this.rounds) this._rouse(R, null); this.rounds.length = 0; }
}
