// "The Ferryman", the fortieth, the act's boss (docs/BOSSES.md): the island too many in the Sleeping Pool gets up, with everything the Charter has hidden in this country, and goes down the Amber toward the Stiltmarket, where they have
// just swept up. What he is, how he fights and how he ends is src/ferryman.js and the stage (src/boss.js); `Ferryman40` is the mission's side: the island that lies too still, what he has left when he is taken up again, his own way to the
// first bridge, who comes to help the slow, and the first daylight. No page in it: it runs in Node.
import * as THREE from 'three';
import { game } from './game.js';
import { at, p2, me, foe, DELTA, river } from './mission-delta.js';
import { Veil } from './veil-kit.js';
import { behind, wantBehind } from './behind.js';

const S = at('The Sleeping Pool'), SEEN = 9, BRIDGE = [2484, 9042], ENGINES = 4, UP = river('The Amber', 'The Sleeping Pool', { from: [-3000, 2500], to: [-600, 6200] });          // (seconds that something is not right before it gets up)
export const FERRYMAN = {
  id: 'the-ferryman', name: 'The Ferryman', place: 'The Sleeping Pool', sky: 'deluge', hour: 'Night, rain', kind: 'last battle', act: 4, area: 'delta',
  blurb: 'One island in the Sleeping Pool was never on the map.',
  medal: { name: 'The Ferryman', text: 'Stop the Ferryman before the Stiltmarket.' },
  checkpoints: true,
  brief: ['a50Brief1', 'h50Brief2', 's50Brief3'],
  expect: 'It throws the river at whoever is low: climb. It burns the sky over whoever is high: dive to the trees. After each of these its doors stand open for a few seconds, and that is when you go in.',
  suits: { by: 'missiles', text: 'One that carries many missiles, and is not afraid of the ground.' },
  lives: 5, par: 420, ranks: { S: 13300, A: 11500, B: 8800, easy: { S: 11900, A: 10500, B: 8000 }, hard: { S: 15600, A: 12800, B: 9000 } }, whys: { town: 'The Ferryman reached the Stiltmarket' },
  hints: { town: 'The cranes push it along: every crane and every paddle house gone makes it slower.', down: 'Watch for the words across the picture: climb for the water, dive for the fire in the sky.' },
  goal: { island: 'The Sleeping Pool', reach: 2600 },
  start: { at: { x: UP[1][0], z: UP[1][1], y: 104, toward: { x: UP[4][0], z: UP[4][1] } } },          // (low over the water, between the trees: down there one hears the frogs, and hears it when they stop)
  words: { 'The Sleeping Pool': 'ISLAND', 'The island': 'ISLAND', Stiltmarket: 'THE MARKET' },
  calls: { win: 'a50Win' },
  phases: [
    {
      goal: 'One island too many', plan: 'Look at the island that is on no map', mood: null,
      objective: { type: 'job' },
      start: { toast: 'Down the river, to the Pool', say: 'a50Go' },
      done: { toast: 'That is no island' }, rest: 0,
    },
    {
      goal: 'Guns and cranes', plan: 'Shoot away its guns and its cranes', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...S(-2700, 4300), y: 560, toward: S(-600, 6200) },
      done: { toast: 'It opens its doors to breathe' }, rest: 0,
    },
    {
      goal: 'The paddle houses', plan: 'Hit the four paddle houses while the doors are open', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...S(-2300, 4900), y: 560, toward: S(-300, 6600) },
      tips: [{ at: 4, toast: 'The doors open after its great blow' }],
      done: { toast: 'All its wheels stand still' }, rest: 0,
    },
    {
      goal: 'Put out the lamp', plan: 'Put out the lamp', mood: 'boss', boss: true,
      objective: { type: 'job' }, at: { ...S(-1900, 5400), y: 620, toward: S(0, 6900) },
      done: { toast: 'The lamp is out' }, rest: 0,
    },
    {
      goal: 'Daylight', plan: false, mood: null, turn: ['dawn', 11],
      objective: { type: 'job' }, at: { ...S(-1900, 5400), y: 620, toward: S(0, 6900) },
      tips: [{ at: 17.4, say: 's50Stands' }, { at: 26, say: 'h50Wet' }],
    },
  ],
  plan: () => ({ centre: [1100, 900], span: 9500, aims: ['One island too many', 'Guns and cranes', 'Paddle houses', 'What it was built round'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 620, name: 'The Sleeping Pool' }, look: { at: [0, 0], d: 0.8, yaw: -30, pitch: 26 } }, { t: 0.4, note: 'One island too many', at: [0, 0], h: 500 }],
    [{ t: 0.05, ...foe('warship', 1, '', [0, 0], [900, 1000], 0), draws: 6, look: { at: [700, 900], d: 1.0, yaw: 25, pitch: 30 } }],
    [{ t: 0.05, side: 'goal', ring: { at: p2(S(2700, 8900)), r: 560, name: 'Stiltmarket' }, look: { at: p2(S(2000, 8300)), d: 1.0, yaw: -20, pitch: 30 } }, { t: 0.45, ...me([p2(S(-3000, 2500)), p2(S(-1700, 4600)), [0, 0]], 420), draws: 4 }],
  ] }),
  // (built behind the briefing, a step at a time: missions.js)
  *ahead(C) { wantBehind('ferry'); while (!behind('ferry')) yield 'wait'; if (C?.jet) yield* behind('ferry').ferryman(C).ahead(); },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3();
export class Ferryman40 extends Veil {
  static UP = UP;
  constructor(...a) { super(...a); wantBehind('ferry')?.catch?.(() => {}); this.F = null; this.shown = false; this.parts = this.was?.parts ?? 0; this.pay = this.was?.pay ?? 0; this.dodged = this.was?.dodged ?? 0; this.short = this.was?.short; this.gone0 = new Set(this.was?.gone ?? []); this.wearT = 0; this.helpT = 0; this.theirs = new Set(); this._send(); }
  _send() {
    const Q = behind('ferry'), C = this.C, w = this.was; if (!Q || this.F) return; const F = this.F = Q.ferryman(C), mid = DELTA['The Sleeping Pool'], P = (x, z) => { const p = this.world(x, z, 0, _v); return { x: p.x, z: p.z }; }; void mid;
    const from = w?.at ? P(w.at[0], w.at[1]) : P(Q.BED.x, Q.BED.z), route = Q.WAY.slice(w?.leg ?? 0).map(p => P(p.x, p.z));
    F.send({ x: from.x, z: from.z, heading: w?.heading ?? Q.BED.heading, route, asleep: !w, speed: this.pick({ easy: 5.2, normal: 6, hard: 6.8 }), gone: [...this.gone0] }); this.way = Q.WAY; this.leg0 = w?.leg ?? 0; if (w) { this.shown = true; F.show(false); } this.up0 = F.left ? [...F.left] : [];
  }
  // metres it still has to go, along the river to the first bridge
  _left() { const F = this.F, W = this.way, q = this.map(F.pos, this._m ??= {}); let i = Math.min(W.length - 1, this.leg0 + F.leg), d = Math.hypot(W[i].x - q.x, W[i].z - q.z); for (; i < W.length - 1; i++) d += Math.hypot(W[i + 1].x - W[i].x, W[i + 1].z - W[i].z); return d; }
  count(...kinds) { const F = this.F; let n = 0; for (const e of F.slots) if (kinds.includes(e.fort.kind) && !F.left[e.fortI]) n++; return n; }
  begin(n) {
    this.wearT = 0; this.helpT = 0; this.helped = 0; const G = this.guards ??= []; if (n === 2) { this.after3(26, () => this._wings()); this.after3(48, () => { const q = S(3400, 9600); G.push(...this.come(this.pick({ easy: 1, normal: 2, hard: 2 }), 'fighter', q.x, q.z, 800, { x: 0, z: 0 }, { hold: 8 })); this.tell.toast('Fighters, up the river', 'bad'); }); }
    if (n === 3) this.after3(9, () => this._leave()); if (n === 4) { this.after3(9, () => this._morning()); this.after3(17.6, () => this._look()); this.after3(6, () => { this.winged = false; for (const f of this.mates ?? []) if (f.alive) { f.home = false; this.winged = true; } if (!this.winged) this._wings(true); }); }
    if (n === 1) this.after3(this.pick({ easy: 40, normal: 55, hard: 80 }), () => this._wings());
  }
  // Whistler and Ember Two come when it has been going on for a while
  _wings(late = false) { if (this.winged) return; this.winged = true; const l = this.C.spawnFriends?.(2, { bearing: 140, distance: 900, hold: 4, quiet: true }) ?? []; l.forEach((f, i) => { f.name = i ? 'Ember Two' : 'Whistler'; f.hp = f.maxHp = 700; f.after = 'jets'; }); if (l.length && !late) { this.tell.toast('Whistler and Ember Two are with you', 'good'); this.once('i50With', 6, 0.3, 9); } this.mates = l; }
  // Its people go, in every boat it has, as the thing they built round begins to stand up. And in the first light the town comes up the river to see him: nothing to do but look on
  _leave() { const D = this.thing('boats'), F = this.F; if (!D?.put || !F?.busy) return; const s = Math.sin(F.heading), c = Math.cos(F.heading); D.own?.(false); this.away = Array.from({ length: 8 }, (_, i) => { const k = i % 2 ? 1 : -1, u = -260 + 170 * (i >> 1), q = this.map(_v.set(F.pos.x - s * u + c * k * 190, 0, F.pos.z - c * u - s * k * 190), {}), h = F.heading - k * 1.25; return { b: D.put('longboat', { x: q.x, z: q.z, h, v: 11, deep: 0.8, lamp: 1, nets: 0, crew: 3 }), h, k }; }).filter(q => q.b); }
  _morning() {
    const D = this.thing('boats'), F = this.F; if (!F) return; this._place9(); const V = this.view9; this.thing('herons')?.rise?.(0); if (!D?.put || !V) return; D.own?.(false);
    // (between the eye and him, on the water, all of them on their way to him)
    const dx = V.x - V.mx, dz = V.z - V.mz, l = Math.hypot(dx, dz); this.town = []; for (let i = 0; i < 12; i++) for (const s of [((i * 7) % 5 - 2) * 0.17, ((i * 3) % 5 - 2) * 0.10, 0.02]) {
      const u = 0.36 + 0.049 * i, x = V.mx + dx * u + dz / l * l * s * u, z = V.mz + dz * u - dx / l * l * s * u; if (this.bank(this.world(x, z, 0, _v)) < 14) continue;
      const h = Math.atan2(-(V.mx - x), -(V.mz - z)); this.town.push({ b: D.put(['fisher', 'longboat', 'dugout', 'ferry'][i % 4], { x, z, h, v: 7, deep: 0.4, lamp: 1, nets: 0, crew: 3 }), h, stop: 118 + 26 * (i % 4) }); break;
    } this.town = this.town.filter(q => q.b);
  }
  // Where he is looked at from in the first light: low over the water, the sunrise behind him, and not along the wreck (metres of the country)
  _place9() {
    const F = this.F, m = F.pose?.man?.elements, s = Math.sin(F.heading), c = Math.cos(F.heading), q = this.map(m ? _v.set(m[12], 0, m[14]) : _v.set(F.pos.x + s * 220, 0, F.pos.z + c * 220), {}), mx = q.x, mz = q.z; let best = null, bs = -1e9;
    for (let i = 0; i < 40; i++) for (const R of [400, 470, 550]) {
      const a = i * Math.PI / 20, ux = Math.sin(a), uz = Math.cos(a), x = mx + ux * R, z = mz + uz * R, w = this.bank(this.world(x, z, 0, _v)), sun = -(ux * 0.978 - uz * 0.208), along = -(ux * s + uz * c); let dry = 0; for (const u of [0.5, 0.75]) if (this.bank(this.world(mx + ux * R * u, mz + uz * R * u, 0, _v)) < 10) dry++;
      const k = -Math.abs(sun - 0.8) * 1.4 - Math.max(0, Math.abs(along) - 0.45) * (along > 0 ? 2 : 1) - dry * 0.5 - (w > 24 ? 0 : 0.9 + 0.004 * Math.min(200, -w + 24)) - Math.abs(R - 470) * 0.0006; if (k > bs) { bs = k; best = { x, z, mx, mz, wet: w > 24 }; }
    }
    this.view9 = best;
  }
  _look() {
    const V = this.view9, F = this.F, B = game.boss; if (!V || !B?.glimpse || !F) return; const eye = this.world(V.x, V.z, 0, new THREE.Vector3()), at = this.world(V.mx, V.mz, 0, new THREE.Vector3()); eye.y = V.wet ? F.water + 17 : Math.max(F.water, this.land(eye.x, eye.z)) + 60; at.y = F.water + 88;
    if (B.glimpse({ s: 7.6, eye, at, fov: 46 })) { this.crane = B.film; }
  }
  _boats(dt, n) {
    for (const q of this.away ?? []) { const b = q.b; if (!b) continue; const p = this.world(b.x, b.z, 0, _v), w = this.bank(p); if (w > 26) { b.x -= Math.sin(q.h) * 11 * dt; b.z -= Math.cos(q.h) * 11 * dt; } else b.v = 0; }
    for (const q of this.town ?? []) { const b = q.b, m = this.map(this.F.pos, this._mm ??= {}), d = Math.hypot(b.x - m.x, b.z - m.z), v = d > q.stop ? 7 : 0; b.v = v; b.x -= Math.sin(q.h) * v * dt; b.z -= Math.cos(q.h) * v * dt; if (!v) b.wave = 1; } void n;
  }
  // who is slow is helped: after a while in one step what is left of it wears thin, down to the one hit that is his
  _wear(dt, n) {
    const F = this.F, most = n === 2 ? this.pick({ easy: 25, normal: 32, hard: 60 }) : n === 3 ? this.pick({ easy: 25, normal: 32, hard: 55 }) : this.pick({ easy: 35, normal: 48, hard: 80 }); if (n < 1 || n > 3 || this.C.player.dead) return; this.wearT += dt; if (this.wearT < most) return; const k = dt * Math.min(3, 1 + (this.wearT - most) / 60);
    if (n === 1 || n === 2) { for (const e of F.slots) if (e.alive && F.left[e.fortI] && e.hp > 40 && (n === 1 ? ['turret', 'launcher', 'radar'] : ['engine']).includes(e.fort.kind)) e.hp = Math.max(40, e.hp - 4 * k); } else { const e = F.slots[F.S.core]; if (e?.alive && e.hp > 90) e.hp = Math.max(90, e.hp - 11 * k); }
    // (and the doors of its paddle houses do not wait for its great blow any more)
    if (n === 2 && F.phase === 'armoured' && this.wearT > most + 20 && F.gap <= 0 && !game.boss?.b && (this.ventT = (this.ventT ?? 0) - dt) <= 0) { this.ventT = 28; F._breathe?.(); this.tell.toast('Its doors are open: go in now', 'good'); }
    for (const e of F.slots) F.hpWas[e.fortI] = Math.min(F.hpWas[e.fortI], e.hp);
  }
  // ...and Whistler and Ember Two do not only look on: when it goes on too long they take a gun or a wheel themselves (it is not on his account)
  _mates(dt, n) {
    if (n < 1 || n > 2 || !this.winged || this.helped >= (n === 1 ? 2 : 1) || this.wearT < (n === 1 ? this.pick({ easy: 45, normal: 60, hard: 95 }) : this.pick({ easy: 55, normal: 75, hard: 110 })) || (this.helpT -= dt) > 0) return; const by = this.mates?.find(f => f.alive), F = this.F, C = this.C; if (!by) return;
    const e = F.slots.find(e => e.alive && F.left[e.fortI] && e !== C.target && (n === 1 ? ['turret', 'radar'] : ['engine']).includes(e.fort.kind)); if (!e) return; this.helpT = 24; this.helped++; this.theirs.add(e.fortI); C._kill(e, 'missile', by); this.tell.toast(`${by.name} took that one`, 'good');
  }
  // He comes low, and it is an island with trees on it: whoever flies at it is lifted over them, gently (the hand of the falls, src/areas/delta-cave.js)
  _over(dt) {
    const F = this.F, P = this.C.player, f = this.C.flight, d = this.far(F.pos); if (!F.asleep || P.dead || d > 1500 || !f?._turnWorld) return; const w = f.forward, top = F.water + 175, l = Math.hypot(w.x, w.z) || 1; if (P.pos.y > top || (w.x * (F.pos.x - P.pos.x) + w.z * (F.pos.z - P.pos.z)) / Math.max(d, 1) < 0.35) return;
    const want = Math.min(0.5, Math.atan2(top - P.pos.y, Math.max(160, d - 620))), have = Math.asin(Math.max(-1, Math.min(1, w.y))); if (have >= want) return; _w.set(-w.z / l, 0, w.x / l); f._turnWorld(_w, Math.min(0.75 * dt, want - have)); f._read?.();
  }
  // the bells of the market, over the water, from the first moment they hear him: louder the nearer he is
  _bells(dt, left) { if (left > 2700 || (this.bellT = (this.bellT ?? 0) - dt) > 0) return; this.bellT = 1.9 + 1.5 * Math.random(); const q = this.world(BRIDGE[0] + 260 * (Math.random() - 0.5), BRIDGE[1], 0, _w); q.y = 60; try { game.sound?.play?.('buoyBell', { pos: q, gain: 0.5 + 0.7 * (1 - Math.max(0, left) / 2700), ref: 2600, rate: 0.8 + 0.5 * Math.random() }); } catch { /* only a sound */ } }
  step(dt, n, run) {
    if (!this.F) { this._send(); if (!this.F) { this.facts.complete = false; return; } } const f = this.facts, F = this.F, P = this.C.player; void run;
    if (!this.shown) {      // the island: it lies too still; then the omen, and it gets up
      const d = this.far(F.pos); if (this.omen == null && (d < 2100 || this.pt > 32) && this.pt > 5) this.omen = 0; this._over(dt); if (this.pt > 6) this.once('v50Still', 5, 0, 9); f.far = Math.max(0, d - 600);
      if (this.omen != null) { this.omen += dt; game.boss?.omen?.(Math.min(1, this.omen / SEEN)); if (this.omen > 3) { this.once('i50Frogs', 6, 0, 6); const st = F.look?.state?.value; if (st && F.asleep) st.x = -230 + 95 * Math.min(1, (this.omen - 3) / 5); }          /* (a window at its bow, and another: somebody is at home) */ if (this.omen >= SEEN && !P.dead) { this.shown = true; F.show(true); f.complete = true; } } if (n === 0) return;
    }
    if (n === 0) { f.complete = true; return; }
    for (let i = 0; i < F.slots.length; i++) if (F.left[i] === false && !this.gone0.has(i)) { this.gone0.add(i); if (!this.theirs.has(i)) { this.parts++; this.pay += F.slots[i].k?.score ?? 300; } const k = F.slots[i].fort.kind; if (k === 'radar') this.once('v50Crane', 5, 0.8, 7); if (k === 'engine') this.once('i50Wheel', 5, 0.8, 7); }
    const S1 = game.boss?.b, was = this.blowOn; this.blowOn = S1 ?? null; if (was && !S1 && P.damage <= (this.dmg0 ?? 0) + 30) this.dodged++; if (S1 && !was) this.dmg0 = P.damage;
    const falling = F.phase === 'falling' || F.phase === 'none'; if (falling) this.short ??= this._left(); else if (F.risen || this.pt > 20) { const left = this._left(); f.left = left / Math.max(1.2, F.speed); if (F.arrived || left < 60) { f.failed = 'town'; return; } if (left < 2500) this.once('s50Bells', 5, 0, 9); if (n < 3) this._bells(dt, left); if (left < 1300) this.once('s50Near', 7, 0, 8); }
    this._boats(dt, n); this._wear(dt, n); this._mates(dt, n); const guns = this.count('turret', 'launcher', 'radar'), houses = this.count('engine');
    if (n === 1) { f.total = 6; f.done = Math.min(6, guns); f.complete = guns >= 6 || houses >= ENGINES || falling; }
    else if (n === 2) { f.total = ENGINES; f.done = houses; f.complete = houses >= ENGINES || F.phase === 'open' || falling; }
    else if (n === 3) { f.total = 0; f.left = undefined; f.complete = falling; if (this.pt > 7) this.once('s50Him', 6, 0, 10); if (this.pt > 17) this.once('v50Leave', 5, 0, 10); }          // (its wheels stand still: no clock any more)
    else { f.left = undefined; f.complete = this.pt > 35; const c = this.crane; if (c) { if (game.boss?.film !== c) this.crane = null; else { c.eye.y += 2.4 * dt; c.eye.addScaledVector(_w.subVectors(c.at3, c.eye).setY(0).normalize(), 5 * dt); } } }
  }
  points(put, n) {
    const F = this.F; if (!F?.busy && !F?.hulk) return; if (n <= 0) { put(F.pos.x, F.water + 185, F.pos.z, this.omen != null ? 'The island' : 'The Sleeping Pool'); return; } if (n >= 4) return;
    if (F.pos.distanceTo(this.C.player.pos) > 2600) put(F.pos.x, F.water + 170, F.pos.z, 'The Ferryman'); const q = this.world(BRIDGE[0], BRIDGE[1], 0, _v); put(q.x, 70, q.z, 'Stiltmarket');
  }
  // (over the river behind it, high enough for its water and low enough for its fire)
  again() { const F = this.F; if (!F || this.phase < 1) return false; const s = Math.sin(F.heading), c = Math.cos(F.heading), x = F.pos.x + s * 2300, z = F.pos.z + c * 2300; this.tell.setOff(x, F.water + 330, z, -s, -c); return true; }
  rows() { const out = []; if (this.parts) out.push(['Parts shot away', String(this.parts), this.pay]); if (this.dodged) out.push(['Out of its great blows', String(this.dodged), Math.min(6, this.dodged) * 250]); if (this.short) out.push(['Stopped short of the bridge', `${(this.short / 1000).toFixed(1)} km`, Math.round(this.short * 0.12) * 10]); return [...out, ...this.mercy()]; }
  keep() { const F = this.F; if (!F) return this.was; const q = this.map(F.pos, {}); return { ...super.keep(), at: [q.x, q.z], heading: F.heading * 180 / Math.PI, leg: Math.min(this.way.length - 1, this.leg0 + F.leg), gone: [...this.gone0], parts: this.parts, pay: this.pay, dodged: this.dodged, short: this.short }; }
  tellTest() { const F = this.F; return F ? `${F.phase} rise ${F.rise.toFixed(1)} guns ${this.count('turret', 'launcher', 'radar')} houses ${this.count('engine')} gap ${F.gap.toFixed(0)} blow ${game.boss?.b?.B.kind ?? '-'} lamp ${Math.round(F.slots[F.S.core].hp)} left ${Math.round(this._left())} off ${Math.round(F.dist)}` : 'not here'; }
  release() { super.release(); const D = this.thing('boats'); for (const q of [...(this.away ?? []), ...(this.town ?? [])]) D?.drop?.(q.b); if (this.away || this.town) D?.own?.(true); this.away = this.town = null; const F = this.F; this.F = null; game.boss?.clear?.(); if (F && (F.busy || F.hulk)) F.clear(); F?.off?.(); }
}
