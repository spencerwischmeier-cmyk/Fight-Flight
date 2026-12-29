// "Icebreaker", the fifteenth mission: six ships of theirs come along the north coast through the drift ice, and only the first of them can break it. Behind her
// lies a lane of open water, and in it, one behind another, the other five. Stop her and the ice closes round the rest by itself: whoever fires at the
// five wastes his time. She is thick in front, and thin behind, where the five are: the way to her stern is over all their guns. `Icebreaker` runs it.
// (The ship and the lane she leaves are the fight's own: src/hideout-breaker.js.) No page in it: it runs in Node.
import { NorthJob, levelOf } from './mission-north.js';
import { sendAt } from './mission-hunters.js';
import { sleep } from './mission-low.js';

export const ICEBREAKER = {
  id: 'icebreaker', name: 'Icebreaker', place: 'The north ice', area: 'north', sky: 'dusk', kind: 'sea battle', act: 2,
  // its own hour: noon in midwinter, the sun a red coin on the edge of the ice, and the ships black before it
  light: { dusk: { el: 3.4, az: 206, E0: 15, dust: 0.55, dustTo: [1.22, 0.90, 1.04], sat: 1.08, tint: [1.03, 0.98, 1.02], sunTint: [1.06, 0.92, 0.86], caps: [0, 0], ice: 1, veilK: 0.34, veilTint: [1.08, 0.92, 0.92], landAmb: 1.2, cloud: { kind: 'sheet', family: 1, rags: 0.9, lift: 3000, dense: 0.42, fill: 0.2, billow: 0.5, clear: 0.60, whole: 0.92, cover: 0.6, thick: [0.06, 0.10] } } }, hour: 'Midwinter sun',
  medal: { id: 'clear-icebreaker', name: 'Icebreaker', text: 'Stop the ship that opens the ice for the other five.' },
  blurb: 'One ship opens the ice for five others. Stop her, and the ice does the rest.',
  checkpoints: true,
  brief: ['a27Brief1', 'a27Brief2', 'v27Brief3'],
  expect: 'Only the icebreaker matters: with her gone the ice closes round the others. Her bow is thick, her stern is not. The five behind her have the guns.',
  suits: { by: 'missiles', text: 'One that carries a lot does well: she takes a great deal of stopping.' },
  lives: 4, par: 240, ranks: { S: 10700, A: 9400, B: 6300, easy: { S: 8700, A: 8000, B: 6500 }, hard: { S: 13100, A: 10300, B: 6500 } },
  look: 'pack',
  whys: { through: 'The icebreaker reached open water' },
  hints: { through: 'Leave the five alone. Come at her from behind: a hit on her stern counts twice.', down: 'Come in low along the ice from the side, and turn away over her and not over the five.' },
  goal: { island: 'Hoarfell', reach: 2600 },
  ship: { x: -5200, z: -26000, toward: { x: -4000, z: -14500 }, speed: 6 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: -5120, y: 190, z: -25250, toward: { x: -4000, z: -14500 } } },
  // the column: where she is as it begins and the way she goes (metres from the goal), how far the ice still goes on before her; her armour, over a common icebreaker's
  ice: { at: { x: -6200, z: -14800 }, way: [0.985, -0.17], speed: 13, gap: 430, five: ['cargo', 'escort', 'cargo', 'escort', 'cargo'], left: { easy: 5600, normal: 5000, hard: 4300 }, armour: { easy: 1.7, normal: 2, hard: 3 }, calm: { easy: 1.7, normal: 1.9, hard: 2.2 }, shut: 8 },
  calls: { win: 'a27Win' },
  phases: [
    {
      goal: 'Stop the icebreaker', plan: 'Stop the icebreaker before she reaches open water',
      objective: { type: 'job' }, mood: 'last',
      groups: [{ ships: [], job: true }, { n: 2, at: 18, kind: 'fighter', bearing: 35, distance: 7000, height: 1500, hold: 7, toast: 'Two fighters, over the ships' }, { n: 2, at: 80, kind: 'fighter', bearing: -70, distance: 7500, height: 1500, hold: 7 }],
      start: { toast: 'The first ship. Only the first', say: 'a27Go' },
      tips: [{ at: 12, say: 'a27Stern' }, { at: 34, toast: 'A hit on her stern counts twice' }, { at: 52, say: 'v27Crew' }],
      done: { toast: 'She has stopped: the ice is closing', say: 'a27Stopped' }, rest: 0,
    },
    {
      goal: 'Hold while the ice closes', plan: 'Hold on while the ice closes round the rest', mood: 'boss',
      objective: { type: 'job' },
      at: { x: -4600, y: 1300, z: -19000, toward: { x: -4000, z: -14500 } },
      groups: [{ n: 2, at: 4, kind: 'fighter', bearing: 25, distance: 6500, height: 1700, hold: 6, toast: 'Fighters, too late to help her' }, { n: 2, at: 20, kind: 'fighter', bearing: -110, distance: 7000, height: 1500, hold: 6 }, { n: 1, at: 34, kind: 'ace', bearing: 150, distance: 7500, height: 2000, hold: 6, toast: 'An ace, behind you' }],
      tips: [{ at: 9, say: 'e27Walk' }],
      done: { toast: 'All five are fast in the ice', say: 'v27Tea' }, rest: 3,
    },
    {
      goal: 'Back to the Morrow', plan: 'Back to the Morrow',
      objective: { type: 'reach', within: 6000, least: 13 }, mood: 'home',
      to: { x: -5200, y: 120, z: -26000, name: 'Morrow', ship: true }, at: { x: -4500, y: 1300, z: -18000, toward: { x: -5200, z: -26000 } },
      tips: [{ at: 5, say: 'a27Home' }],
    },
  ],
};

export class Icebreaker extends NorthJob {
  constructor(combat, m, goal, tell, was = null) {
    super(combat, m, goal, tell); this.I = m.ice; this.level = levelOf(combat, this.I.left); this.five = []; this.lead = null; this.hp = 0; this.stern = was?.stern ?? 0; this.sent = was?.sent ?? 0; this.held = 0; this.back = !!was; this.shutT = this.I.shut;
    combat.breakers?.ready?.();
  }
  // She, and the five in her lane.
  ships() {
    const C = this.C, I = this.I, [ux, uz] = I.way, on = this.back ? 1600 : 0, h = Math.atan2(-ux, -uz) * 180 / Math.PI, p = s => { const q = this.place(I.at.x + ux * s, I.at.z + uz * s); return { x: q.x, z: q.z }; }, speed = this.back ? 0 : I.speed;
    const list = C.spawnShips?.([...(this.back ? [] : [{ kind: 'breaker', ...p(0), heading: h, speed }]), ...I.five.map((kind, i) => ({ kind, ...p(on - I.gap * (i + 1.2)), heading: h, speed, calm: true, ...(this.back ? {} : { follow: 0 }) }))]) ?? [];
    const calm = I.calm[this.level];
    for (const e of list) {
      e.fast = false;          // (the ships are used again from flight to flight: one that was fast in the ice the last time is not now)
      if (e.kind === 'breaker') { e.k = this._breaker ??= { ...e.k, speed: I.speed }; e.hp = e.maxHp = Math.round(e.maxHp * I.armour[this.level]); this.hp = e.hp; this.lead = e; }
      else { e.k = this[e.kind === 'escort' ? '_guard' : '_ship'] ??= { ...e.k, speed: Math.max(e.k.speed, I.speed * 1.1), ...(e.kind === 'escort' ? { gunHit: e.k.gunHit * 0.6, flakHit: e.k.flakHit * 0.6, mslEvery: e.k.mslEvery * calm } : {}) }; this.five.push(e); }
    }
    this.sailed = 0; return list.length;
  }
  // The ice closes round them one after another, the last of them first; and whoever is fast in it stops shooting: there is nobody at the guns, they are all looking over the side.
  _close(dt) {
    if ((this.shutT -= dt) > 0) return; const e = [...this.five].reverse().find(x => x.alive && !x.fast); if (!e) return;
    this.shutT = this.I.shut; e.fast = true; e.lead = null; e.cruise = e.speed = 0; sleep(e); this.held++; this.tell.toast(this.held === 1 ? 'The last of them is fast in the ice' : `${this.held} of them are fast in the ice`, 'good');
    const W = this.view?.falls; if (W) for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, a = (Math.random() - 0.5) * 150, x = e.pos.x + e.fwd.x * a - e.fwd.z * s * 13, z = e.pos.z + e.fwd.z * a + e.fwd.x * s * 13; W.block(x, 2, z, -e.fwd.z * s * 3, 7 + 5 * Math.random(), e.fwd.x * s * 3, 3 + 5 * Math.random()); if (i < 6) W.puff(x, 4, z, -e.fwd.z * s * 5, 4, e.fwd.x * s * 5, 4, 7, 24, 0.75, 0.7); }
    else { this._a.copy(e.pos).setY(3); this.puff(this._a, 12, 0, 5, 0, 40, 2.6, 6, 22); }
  }
  // The ice goes to pieces at her bow: slabs of it stand up on either side and fall back into the lane, and a white breath goes up as she rides on to the next
  _bow(dt, L) {
    const W = this.view?.falls; if (!W || (this.bowT = (this.bowT ?? 0) - dt) > 0 || L.dist > 5000) return; this.bowT = 0.42; const s = Math.random() < 0.5 ? -1 : 1, x = L.pos.x + L.fwd.x * 62, z = L.pos.z + L.fwd.z * 62, sx = -L.fwd.z * s, sz = L.fwd.x * s;
    for (let i = 0; i < 2; i++) W.block(x + sx * 9, 2.5, z + sz * 9, sx * (4 + 5 * Math.random()) + L.vel.x, 5 + 5 * Math.random(), sz * (4 + 5 * Math.random()) + L.vel.z, 3 + 5 * Math.random()); W.puff(x + sx * 6, 4, z + sz * 6, sx * 6, 5, sz * 6, 3.2, 5, 17, 0.8, 0.8);
  }
  update(dt, run) {
    const C = this.C, f = this.facts, now = run.phase; this.t += dt; this.pt += dt;
    if (this.begin(run)) { if (now === 1 && this.back && !this.five.length) this.ships(); if (now >= 1) for (const e of this.five) if (e.alive && !e.fast) { e.lead = null; e.cruise = 0; } if (now === 2) for (const e of this.five) if (e.alive && !e.fast) { e.fast = true; sleep(e); this.held++; } }
    const L = this.lead;
    // (the ice before her, the lane behind her: it is as long as the five need, and closes from its far end when nobody opens it)
    if (this.five.length && now < 3) { const [ux, uz] = this.I.way, all = this.I.gap * 6.4, on = this.sailed ?? 0; this.wide = (this.wide ?? all) - (now >= 1 ? dt * 62 : 0); const h = this.end ??= this.place(this.I.at.x + ux * 1600, this.I.at.z + uz * 1600); if (L?.alive) h.copy(L.pos); else this.near(h); this._f ??= { x: ux, z: uz }; this.see(dt)?.lay(this.I.at.x + ux * 1800, this.I.at.z + uz * 1800, h, this._f, Math.max(0, this.wide)); }
    if (now === 0) {
      if (!L) return; this.sailed += L.alive ? L.speed * dt : 0; f.far = Math.max(0, this.I.left[this.level] - this.sailed);
      // (hit from behind, it goes in where the plates are thin: as much again)
      if (L.alive && L.hp < this.hp) {
        const P = C.player.pos, dx = P.x - L.pos.x, dz = P.z - L.pos.z, behind = (dx * L.fwd.x + dz * L.fwd.z) / (Math.hypot(dx, dz) || 1) < -0.3, was = this.hp - L.hp;
        // (and what has been hit again and again gives way: from a minute and a half on her plates are sprung, and every hit goes deeper)
        if (this.pt > 90) { C._hitEnemy(L, was * Math.min(1.6, (this.pt - 90) / 60), 'missile'); if (!this.sprung) { this.sprung = true; this.tell.toast('Her plates are sprung: every hit goes deeper now', 'good'); this.tell.say('a27Sprung', 6, 0.6, 8); } if (!L.alive) { this.hp = 0; return; } }
        if (behind) { this.stern++; C._hitEnemy(L, was, 'missile'); if (this.stern === 1) this.tell.toast('In at the stern: that counts twice', 'good'); } else if (!this.told) { this.told = true; this.tell.toast('Her sides are thick. Come from behind', 'info'); }
      }
      if (L.alive) L.cruise = this.I.speed * (0.4 + 0.6 * L.hp / L.maxHp);          // (hurt, she pushes less: every hit is time won)
      if (L.alive) this._bow(dt, L);
      this.hp = L.hp; f.complete = !L.alive; if (!f.complete && f.far <= 0) f.failed = 'through';
      if (L.alive && f.far < 1300 && !this.late) { this.late = true; this.tell.say('a27Late', 7, 0, 6); }
    } else if (now === 1) {
      this._close(dt); this.letGo(60); let up = 0; for (const e of C.enemies) if (e.alive && !e.ship && e.mood !== 'home') up++;
      const afloat = this.five.filter(e => e.alive); f.total = this.five.length; f.done = this.held; f.complete = this.pt > 36 && afloat.every(e => e.fast) && up === 0;
    }
  }
  rows() { const n = this.five.filter(e => e.alive && e.fast).length || (this.phase > 1 ? this.held : 0); return [['Left in the ice', String(n), n * 400], ['Hits on her stern', String(this.stern), Math.min(this.stern, 8) * 100], ...this.gonehome()]; }
  mark(marks, pool, phase) { const L = this.lead; return this.lay(marks, pool, phase, phase <= 0 && L?.alive ? [[L.pos.x, 40, L.pos.z, 'Icebreaker']] : []); }
  keep() { return { stern: this.stern, sent: this.sent ?? 0 }; }
}
