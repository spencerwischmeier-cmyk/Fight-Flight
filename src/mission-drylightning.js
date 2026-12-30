// "Dry Lightning", the fifty-eighth: night, in the ash of the mountain, no moon and no radar. Clinker is in there with him: three aces in soot black. There's nothing to see but what the lightning shows: a second as bright as day, and then
// only what he remembers. The display keeps where they WERE. He can call a flash himself: a missile shot at nothing pulls a trail up into the charge, and the lightning comes down it. And lightning takes whoever is highest: in the second part
// that's a thing to be careful of, and a thing to use. The last of them flies low over the river of fire, where one sees him black before it.      `DryLightning` runs it; src/smoke-show.js draws the marks and the charge. It runs in Node.
import * as THREE from 'three';
import { Holm, HOLM, BURN, at, p2, me, foe, clamp, rnd } from './mission-holm.js';
import { dress } from './clinker.js';
import { VOLCANO } from './eruption.js';

const D = at('First Fork');
export const DRYLIGHTNING = {
  id: 'dry-lightning', name: 'Dry Lightning', place: 'In the plume', sky: 'dryflash', hour: 'Night, in the ash', kind: 'duel', act: 6, area: 'fire',
  blurb: 'All you can see is what the lightning shows you.',
  medal: { name: 'Dry Lightning', text: 'Beat Clinker in the dark.' },
  checkpoints: true,
  brief: ['a68Brief1', 't68Brief2', 'v68Brief3'],
  expect: 'A flash shows you everything for a second: lock him then. No flash? Shoot a missile at nothing and you get one. And don\'t be the highest: that\'s who it hits.',
  suits: { by: 'turn', text: 'One that turns on a dime. You\'ve got two seconds after every flash.' },
  lives: 4, par: 280, ranks: { S: 10600, A: 8900, B: 6600, easy: { S: 8600, A: 7200, B: 5400 }, hard: { S: 13000, A: 10900, B: 8200 } },
  hints: { down: 'Stay lower than they are and let the lightning do the work. A flash you call yourself comes when you want it.', job: 'Shoot a missile without a lock: it calls the lightning. Lock while you can see them.' },
  goal: { island: 'First Fork', reach: 9000 },
  start: { at: { ...D(5600, 4600), y: 1500, toward: D(600, -2200) } },
  dark: { hold: { easy: 3.4, normal: 2.5, hard: 2.0 }, every: { easy: [4.5, 7], normal: [5, 8.5], hard: [5.5, 9] }, tough: { easy: 1.3, normal: 2.0, hard: 2.6 }, lead: { easy: 560, normal: 840, hard: 1050 }, slip: { easy: 5, normal: 8, hard: 10 }, hurt: { easy: 14, normal: 22, hard: 30 }, struck: { easy: 0.55, normal: 0.42, hard: 0.36 } },
  calls: { win: 'a68Win' },
  phases: [
    {
      goal: 'Clinker Three', plan: 'Find the first one between two flashes', mood: 'low',
      objective: { type: 'job' }, start: { toast: 'No radar. Wait for the flash', say: 'a68Go' },
      done: { toast: 'That\'s one' }, rest: 3.5,
    },
    {
      goal: 'The other two', plan: 'The other two. Stay lower than they are', mood: null,
      objective: { type: 'job' }, at: { ...D(3800, 1800), y: 1500, toward: D(-600, -3400) },
      start: { toast: 'Lightning hits whoever\'s highest', say: 't68High' },
      done: { toast: 'One left' }, rest: 3.5,
    },
    {
      goal: 'Clinker One', plan: 'And the last one, low over the fire', mood: 'boss',
      objective: { type: 'job' }, at: { ...D(3600, 3400), y: 1100, toward: D(900, -1700) },
      start: { toast: 'He\'s gone down to the lava', say: 'v68Lava' },
    },
  ],
  plan: () => ({ centre: p2(D(1100, -1000)), span: 16500, aims: ['0.0', '1.0', '2.0'], lines: [
    [{ t: 0.05, ...foe('ace', 3, 'Clinker', p2(D(-2600, -5200)), p2(D(900, -2200)), 1900), look: { at: p2(D(200, -2800)), d: 1.2, yaw: -30, pitch: 26 } }],
    [{ t: 0.05, ...me([p2(D(5600, 4600)), p2(D(2600, 600)), p2(D(600, -2200))], 1500), look: { at: p2(D(1800, -600)), d: 1.0, yaw: 24, pitch: 22 } }],
    [{ t: 0.05, side: 'goal', ring: { at: p2(D(900, -1700)), r: 700, name: 'The Red Burn' }, look: { at: p2(D(900, -1700)), d: 0.9, yaw: 60, pitch: 24 } }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), LEAD = 0;
// the way the last one goes, over and over: down the river from the foot of the Red Fall to the bay, round over the water, and up it again
const RUN = [...BURN.slice(4).map(p => [p[0], p[1]]), [2900, 3000], [2200, 3500], [1600, 2700], [2250, 1300], ...BURN.slice(4, -1).reverse().slice(1).map(p => [p[0], p[1]]), [-1500, -3900], [-1300, -3300]];
export class DryLightning extends Holm {
  constructor(...a) {
    super(...a); this.K = this.m.dark; this.V = this.thing('volcano') ?? VOLCANO; this.sheetT = 2; this.men = []; this.ghosts = []; this.charge = null; this.flashT = -99; this.nextT = 4.5; this.per = 5; this.called = this.was?.called ?? 0; this.stung = this.was?.stung ?? 0; this.gone1 = this.was?.gone1 ?? 0; this.seenShots = new Set(); this.fly = (C, e, dt) => this._run(e, dt); this.idle = 0;
    if (typeof document !== 'undefined' && !globalThis.process?.versions?.node) import('./smoke-show.js').catch(e => console.warn('The marks did not come:', e));
  }
  begin(n) {
    for (const r of this.men) if (r.e.alive && !r.dead) this.C.remove?.(r.e); this.men.length = 0; this.ghosts.length = 0; this.idle = 0; this.over = 0; this.nextT = n ? 3 : 5; this.per = this.nextT; this.warned = false;
    const P = this.map(this.C.player.pos), way = Math.atan2(HOLM['First Fork'][1] - P.z, HOLM['First Fork'][0] - P.x), put = (i, a, d, h) => { const x = P.x + Math.cos(way + a) * d, z = P.z + Math.sin(way + a) * d, e = this.come(1, 'ace', x - this.mid[0], z - this.mid[1], 0, { x: P.x - this.mid[0], z: P.z - this.mid[1] }, { hold: 6 })[0]; if (!e) return; e.pos.y = Math.max(h, this.land(e.pos.x, e.pos.z) + 500); this._make(e, i); };
    if (n === 0) { put(2, 0.25, 4200, 1900); this.after3(7, () => this.once('c68Hello', 7, 0, 8)); this.after3(15, () => { this.once('t68Fire', 7, 0, 8); this.tell.toast('No lock? Fire anyway: calls a flash', 'info'); }); }
    if (n === 1) { put(1, 0.5, 4000, 2200); put(2, -0.6, 4600, 1900); for (const r of this.men) r.who = r.i === 2 ? 0 : 1; }
    if (n === 2) { const q = RUN[1], e = this.come(1, 'ace', q[0] - this.mid[0], q[1] - this.mid[1], 0, { x: RUN[2][0] - this.mid[0], z: RUN[2][1] - this.mid[1] }, { hold: 9 })[0]; if (e) { e.pos.y = this.land(e.pos.x, e.pos.z) + 150; const r = this._make(e, LEAD); r.leg = 2; e.hp = e.maxHp = this.pick(this.K.lead); e.k = { ...e.k, own: this.fly, evade: false }; } }
  }
  _make(e, i) {
    dress(this.C, e, i, { spoof: 0.22, flareEvery: 0.5, burner: false, shy: () => 2.6 }); e.ashproof = true; e.size = 1.45; e.hp = e.maxHp = Math.round(e.maxHp * this.pick(this.K.tough)); const r = { e, i, dead: false, lit: 0, hp: e.hp, slip: 0 }; this.men.push(r); return r;
  }
  // hit: he's off into the thick of it, flat out and across, and for some seconds nobody has him; then he comes back from somewhere else
  _slips(r) {
    const e = r.e, P = this.C.player; r.slip = this.pick(this.K.slip) * (0.8 + 0.4 * Math.random()); r.lit = Math.min(r.lit, 1.2); const s = Math.random() < 0.5 ? -1 : 1, x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, l = Math.hypot(x, z) || 1; r.wx = x / l * 0.4 - z / l * s; r.wz = z / l * 0.4 + x / l * s; r.wy = rnd(350); for (const m of this.C.missiles) if (m.alive && m.mine && m.target === e) { m.target = null; m.life = Math.min(m.life, 0.7); }          // (what else was after him has lost him as well)
    r.k0 ??= e.k; e.k = { ...r.k0, own: this.gone0 ??= (C, q, dt) => this._slip(q, dt) }; if ((this.slips = (this.slips ?? 0) + 1) <= 2) this.tell.toast('He\'s off into the ash', 'info');
  }
  _slip(e, dt) {
    const r = this.men.find(x => x.e === e), C = this.C; if (!r) return; e.dist = e.pos.distanceTo(C.player.pos); r.slip -= dt; _w.set(e.pos.x + r.wx * 1500, clamp(C.player.pos.y + 150 + r.wy, this.land(e.pos.x, e.pos.z) + 450, 2600), e.pos.z + r.wz * 1500); C._fly(e, _w, e.turn * 1.3, r.slip > 3 ? 400 : 260, dt); C._wear(e); if (r.slip <= 0 || e.dist > 4600) { r.slip = 0; e.k = r.k0; r.k0 = null; e.state = 'attack'; }
  }
  // ---- the lightning
  _flash(why) {
    const C = this.C, P = C.player, V = this.V, all = this.men.filter(r => !r.dead && r.e.alive); this.flashT = this.t; const E = this.pick(this.K.every), slow = this.idle > 60 ? 0.7 : 1; this.per = this.nextT = (E[0] + (E[1] - E[0]) * Math.random()) * slow; this.warned = false;
    // whom it takes: from the second part on whoever is highest, if he is clearly that
    let top = null, h = P.dead ? -1e9 : P.pos.y, mine = !P.dead; for (const r of all) if (r.e.pos.y > h) { h = r.e.pos.y; top = r; mine = false; } const second = Math.max(...all.filter(r => r !== top).map(r => r.e.pos.y), mine || P.dead ? -1e9 : P.pos.y), clear = h - second > 45, takes = this.phase === 1 && clear && this.pt > 6 && (why !== 'called' || !mine);
    let a, b; const from = (p, up) => ({ x: p.x + rnd(500), y: p.y + up, z: p.z + rnd(500) });
    if (takes) { const p = mine ? P.pos : top.e.pos; b = { x: p.x, y: p.y, z: p.z }; a = from(p, 1500); }
    else if (why !== 'called' || !this.shotAt) {          // (behind somebody, as he sees him, and to one side: then that one stands black before the light. Now near, now far, now short, now down to the ground)
      const L = all.map(r => { const v = _u.subVectors(r.e.pos, P.pos), l = v.length() || 1; return [v.dot(P.fwd) / l - l / 9000, r, l]; }).sort((x, y) => y[0] - x[0])[0], e = L?.[1].e, on1 = e ? _u.subVectors(e.pos, P.pos).setY(0).normalize() : _u.set(P.fwd.x, 0, P.fwd.z).normalize(), more = 1300 + 2600 * Math.random(), o = e ? e.pos : P.pos, s1 = (Math.random() < 0.5 ? -1 : 1) * (350 + 900 * Math.random()), x = o.x + on1.x * more - on1.z * s1, z = o.z + on1.z * more + on1.x * s1, g = this.land(x, z), short = Math.random() < 0.35;
      a = { x: x + rnd(500), y: 3050 + 250 * Math.random(), z: z + rnd(500) }; b = short ? { x: x + rnd(1500), y: 2300 + rnd(400), z: z + rnd(1500) } : { x: x + rnd(700), y: g, z: z + rnd(700) };
    }
    else { const F = P.fwd, q = why === 'called' && this.shotAt ? this.shotAt : { x: P.pos.x + F.x * 2600 + F.z * rnd(1500), y: 0, z: P.pos.z + F.z * 2600 - F.x * rnd(1500) }; const g = this.land(q.x, q.z); a = { x: q.x + rnd(400), y: Math.max(2300, P.pos.y + 900), z: q.z + rnd(400) }; b = why === 'called' && this.shotAt ? { x: q.x, y: q.y, z: q.z } : { x: q.x, y: g, z: q.z }; }
    const s = V.bolt(a, b); if (s) s.slow = 1.9; this.shotAt = null; this.tell.boom?.(_w.set(b.x, b.y, b.z).clone(), 0.9, 'dryBolt');
    for (const r of all) this.ghosts.push({ r, x: r.e.pos.x, y: r.e.pos.y, z: r.e.pos.z, fx: r.e.fwd.x, fz: r.e.fwd.z, k: 1, t: this.t });
    if (takes && mine) { this.stung++; C._hurt?.(this.pick(this.K.hurt), 'flak'); this.tell.toast('Struck. You were the highest', 'bad'); this.heard.delete('w68Struck'); this.once('w68Struck', 7, 0.4, 5); }
    else if (takes) { this.gone1++; top.lit = 9; top.slip = Math.min(top.slip, 0.01); const hurt = Math.round(top.e.maxHp * this.pick(this.K.struck)); this.tell.toast('It hit him: he\'s burning', 'good'); C._hitEnemy(top.e, hurt, 'missile'); if (!this.heard.has('t68Him')) this.once('t68Him', 8, 0.6, 7); else this.once('c68Burn', 7, 0.6, 7); }
    if (this.phase === 0 && this.pt > 4) this.once('a68Seen', 6, 0, 3);
  }
  // ---- the last one, low along the fire
  _run(e, dt) {
    const r = this.men.find(x => x.e === e), C = this.C, P = C.player; if (!r) return; e.dist = e.pos.distanceTo(P.pos); if (r.home) { const q = this.world(-14000, -9000); q.y = 1800; C._fly(e, q, e.turn, 300, dt); C._wear(e); return; }
    const w = RUN[r.leg % RUN.length], q = this.world(w[0], w[1], 0, _w), d = this.far(q, e.pos); if (d < 420) { r.leg++; r.stuck = 0; } r.stuck = (r.stuck ?? 0) + dt; if (r.stuck > 14) { r.leg++; r.stuck = 0; } const u = clamp(520 / Math.max(520, d), 0, 1), g = Math.max(this.land(q.x, q.z), this.land(e.pos.x + e.fwd.x * 420, e.pos.z + e.fwd.z * 420)); q.x = e.pos.x + (q.x - e.pos.x) * u; q.z = e.pos.z + (q.z - e.pos.z) * u; r.beat = (r.beat ?? 0) + dt; const down = r.beat % 12 > 5.5; if (down && !r.down && (r.dips = (r.dips ?? 0) + 1) <= 2) this.tell.toast('He\'s in the hot air. Wait for him', 'info'); r.down = down; q.y = g + (down ? 118 : 225); e.low = 80;          // (down in the hot air nobody can lock on him, src/heat.js; every few seconds he has to come up out of it)
    C._fly(e, q, e.turn * 1.25, this.pick({ easy: 205, normal: 225, hard: 250 }) + (e.dist > 3600 ? -45 : 0), dt); C._wear(e);
    // now and then he throws a handful of sparks behind him and shoots over his shoulder
    if (e.dist < 1500 && !P.dead && (r.gun = (r.gun ?? 2) - dt) <= 0) { r.gun = r.gun < -0.9 ? this.pick({ easy: 3.6, normal: 2.6, hard: 1.8 }) : r.gun; if ((r.gt = (r.gt ?? 0) - dt) <= 0) { r.gt = 0.13; this.shoot(e.pos, P, 0, 24); if (Math.random() < 0.22) C._hurt?.(this.pick({ easy: 2, normal: 3, hard: 4 }), 'gun'); } }
  }
  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, V = this.V; if (!this.thing('volcano')) V.update(dt); let left = 0; const hold = this.pick(this.K.hold) * (this.idle > 70 ? 1.4 : 1), since = this.t - this.flashT; this.idle += dt;
    for (const r of this.men) {
      if (r.dead) continue; const e = r.e; if (!e.alive) { r.dead = true; e.unseen = false; this.idle = 0; this.ghosts = this.ghosts.filter(g => g.r !== r); if (n === 0) this.once('c68First', 7, 1.4, 8); continue; } left++; r.lit = Math.max(0, r.lit - dt); if (e.hp < r.hp - 1) { r.hp = e.hp; r.lit = Math.max(r.lit, 1.2); this.idle = 0; if (n < 2 && r.lit < 5) this._slips(r); }
      if (r.home) { e.unseen = false; continue; }
      const d = e.pos.distanceTo(P.pos), fire = n === 2 && d < 5200, near1 = d < (n === 0 ? 1000 : 800) && !(r.slip > 1.5); e.unseen = !(since < (r.slip > 0 ? hold * 0.55 : hold) || r.lit > 0 || fire || near1); e.dist = d;
      if (r.lit > 0 && (r.puff = (r.puff ?? 0) - dt) <= 0) { r.puff = 0.07; C._spawn?.('fire', _v.copy(e.pos), rnd(3), 2, rnd(3), 0.7, 3.5, 7); C._spawn?.('soot', _v, rnd(3), 4, rnd(3), 2.2, 4, 13); }
      if (n === 2 && e.hp <= 100 && !r.home) { r.home = true; e.hp = Math.max(e.hp, 180); for (const m of C.missiles) if (m.alive && m.target === e) { m.target = null; m.life = Math.min(m.life, 0.8); } this.home(e, -1, -0.4); e.k = { ...e.k, own: this.fly, shy: () => 0 }; this.ghosts.length = 0; this.once('c68Enough', 9, 0.3, 9); this.tell.toast('He\'s had enough. Let him go', 'good'); this.spared1 = true; this.after3(5.5, () => { this.over = 1; }); }
    }
    for (let i = this.ghosts.length - 1; i >= 0; i--) { const g = this.ghosts[i], newer = this.ghosts.some(h => h.r === g.r && h.t > g.t); g.k = Math.max(0, 1 - (this.t - g.t) / (newer ? 1.2 : 8)); if (g.k <= 0) this.ghosts.splice(i, 1); }
    for (const g of this.ghosts) if (g.r.e.unseen === false) g.k = Math.min(g.k, 0.02);          // (whom he can see needs no mark)
    // the charge: it builds up, says so three seconds before, and goes
    if (n < 2 || this.pt < 1e9) {
      this.nextT -= dt; const all = this.men.filter(r => !r.dead && !r.home), top = Math.max(-1e9, ...all.map(r => r.e.pos.y)), mine = !P.dead && P.pos.y > top + 45; this.charge = n === 1 ? { k: clamp(1 - this.nextT / this.per, 0, 1), me: mine, next: this.nextT } : null;
      if (n === 1 && mine && this.nextT < 3.2 && !this.warned && this.pt > 6) { this.warned = true; this.nextT = Math.max(this.nextT, 3); this.tell.toast('Static on the wings: get down', 'bad'); this.tell.boom?.(P.pos, 0.9, 'staticBuilds'); this.stat = (this.stat ?? 0) + 1; if (this.stat <= 2 || this.stat % 4 === 0) { this.heard.delete('t68Static'); this.once('t68Static', 9, 0, 2.5); } }
      // a missile that goes after nobody: its trail is a wire
      for (const m of C.missiles) { if (!m.alive || !m.mine) { continue; } if (this.seenShots.has(m)) continue; this.seenShots.add(m); if (m.target || since < Math.max(1.6, 0.35 * this.per)) continue; this.called++; this.wire = { m, t: 0.45 }; } if (this.seenShots.size > 60) this.seenShots.clear();
      if (this.wire && (this.wire.t -= dt) <= 0) { const m = this.wire.m; this.shotAt = m.alive ? { x: m.pos.x, y: m.pos.y, z: m.pos.z } : null; if (m.alive) m.life = Math.min(m.life, 0.2); this.wire = null; if (this.called <= 2) this.tell.toast('It came down your trail', 'good'); this._flash('called'); }
      if (this.nextT <= 0) this._flash('sky');
      if ((this.sheetT -= dt) <= 0) { this.sheetT = 1.6 + 2.6 * Math.random(); if (since > 1.6 && this.nextT > 1.2) { const A = Math.atan2(P.fwd.z, P.fwd.x) + rnd(1.3), d = 2200 + 3800 * Math.random(); V.sheet?.(P.pos.x + Math.cos(A) * d, 3300 + 500 * Math.random(), P.pos.z + Math.sin(A) * d, 0.30 + 0.35 * Math.random()); } }
    }
    if (n < 2 && this.pt > 20) for (const r of this.men) if (!r.dead && r.e.pos.distanceTo(P.pos) < 620 && r.e.fwd.dot(_u.subVectors(P.pos, r.e.pos).normalize()) > 0.75) { this.once('c68Close', 6, 0, 5); break; }
    if (n === 2) this.after2 ??= (this.once('c68Last', 7, 9, 9), true);
    const want = [1, 2, 0][n]; f.total = want > 1 ? want : 0; f.done = want > 1 ? want - left : 0; f.complete = n < 2 ? left === 0 && this.pt > 2 : !!this.over || (this.men.every(r => r.dead) && this.pt > 2);
  }
  points(put, n) {
    if (n !== 2) return; const r = this.men[0]; if (!r || r.dead || r.home || r.e.pos.distanceTo(this.C.player.pos) < 5200) return; put(r.e.pos.x, r.e.pos.y + 40, r.e.pos.z, 'Over the lava');
  }
  // the edges of their engines glow a little: only from near by does one see it
  glow(S, cam, now) { for (const r of this.men) { if (r.dead || !r.e.alive) continue; const e = r.e, d = e.pos.distanceTo(cam); if (d > (r.lit > 0 ? 9000 : 2200)) continue; const k = r.lit > 0 ? 1 : Math.min(1, (2200 - d) / 1100) * 0.55; _v.copy(e.pos).addScaledVector(e.fwd, -7); S.add(_v, Math.max(r.lit > 0 ? 3.4 : 1.1, d * (r.lit > 0 ? 0.006 : 0.0022)), 16 * k, 4.5 * k, 0.9 * k); } }
  rows() { return [...(this.gone1 ? [['Lightning on them', String(this.gone1), this.gone1 * 500]] : []), ...(this.called ? [['Flashes you called', String(this.called), Math.min(5, this.called) * 100]] : []), ...(!this.stung && this.phase > 0 ? [['Never the highest', 'Yes', 700]] : []), ...(this.spared1 ? [['Clinker One went home', 'Yes', 1200]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), called: this.called, stung: this.stung, gone1: this.gone1 }; }
  tellTest() { return `flash in ${this.nextT.toFixed(1)} ${this.men.filter(r => !r.dead).map(r => `${r.i}${r.e.unseen ? 'dark' : 'seen'} ${Math.round(r.e.pos.y)}m ${Math.round(r.e.hp)}hp ${Math.round(r.e.dist)} leg ${r.leg ?? '-'}`).join(', ')} called ${this.called} stung ${this.stung} got ${this.gone1}`; }
  release() { for (const r of this.men) { r.e.unseen = false; if (!r.dead && r.e.alive) this.C.remove?.(r.e); } super.release(); this.men.length = 0; this.ghosts.length = 0; this.charge = null; }
}
