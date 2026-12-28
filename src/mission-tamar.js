// "Tamar by Night", the twenty-eighth: the town that sold him no water is to be punished. No lamp is lit in it but the fires. Bombers high from one side and helicopters low from
// the other, both at once; and in the dark nothing can be locked from further than he could throw a stone. But the town has flares: every little while somebody on the wall sends
// one up over whoever is nearest, and what hangs in its light can be seen, and locked, and shot at, for as long as it burns. So he goes where the light is.
// `Tamar` runs it; the bombers are the ordinary rules' (`leaks`). No page in it: it runs in Node.
import * as THREE from 'three';
import { Sand, at, foe, me } from './mission-sand.js';
import { Tamarisk } from './tamarisk.js';

const F = at('Fort Tamar'), p2 = q => [q.x, q.z];
const heavy = (n, t, run, side, more = {}) => ({ n, at: t, kind: 'heavy', run, side, height: 1500, hold: 5, ...more });
export const TAMARNIGHT = {
  id: 'tamar-by-night', name: 'Tamar by Night', place: 'Fort Tamar', sky: 'night', kind: 'hold-out', act: 3, area: 'desert',
  blurb: 'The town is to be punished. Its people have only flares, and you.',
  medal: { name: 'Tamar by Night', text: 'Keep Fort Tamar standing until morning.' },
  checkpoints: true,
  brief: ['a38Brief1', 't38Brief2', 'v38Brief3'],
  expect: 'In the dark nothing locks on from far off. The town sends up flares: go to the light, and what hangs in it can be locked from any distance. They come from two sides at once. The helicopters are slower, the bombers hit harder.',
  suits: { by: 'missiles', text: 'One that carries many missiles does best: the light does not last long.' },
  lives: 4, leaks: 5, ranks: { S: 16500, A: 15000, B: 12000, easy: { S: 13500, A: 12700, B: 9400 }, hard: { S: 19400, A: 16800, B: 13500 } },
  through: { one: 'An attacker', many: 'attackers', row: 'Hits on the town', why: 'Fort Tamar was hit too often' },
  hints: { leak: 'Go where the flare is. The bombers first when they are nearer than the helicopters.', down: 'Stay out of the light yourself: over it, or beside it.' },
  goal: { island: 'Fort Tamar', reach: 1500 },
  start: { at: { ...F(-13600, -8600), y: 1100, toward: F(-9000, -10200) } },
  night: { dark: 1900, light: 2700, burns: 23, every: { easy: 14, normal: 17, hard: 21 }, town: 12 },          // locked in the dark from so near (m); lit by a flare so near (m); how long one burns, how often one goes up (s); seconds a helicopter may stand over the roofs before it has hit something
  calls: { leak: ['a38Hit', 't38Hit', 'a38Hit2', 't38Hit2'], lastLeak: 'a38Last', win: 'a38Win' },
  phases: [
    {
      goal: 'Hold the town', plan: 'Stop the first of them: bombers from the east, helicopters from the south', mood: 'low',
      objective: { type: 'job' },
      groups: [heavy(2, 1, 11500, 175), { n: 2, at: 12, job: true, kind: 'heli', from: [2200, 5200], toast: 'Helicopters, low, from the south' }, { n: 2, at: 34, kind: 'fighter', bearing: 60, distance: 7000, height: 1800, hold: 9, toast: 'Two fighters' }],
      start: { toast: 'Bombers from the east, in the dark', say: 'a38Go' },
      tips: [{ at: 6, say: 't38Flare' }, { at: 15, toast: 'What is in the light can be locked' }],
      done: { toast: 'The first of them are gone', say: 'v38First' }, rest: 5,
    },
    {
      goal: 'Hold the town', plan: 'Hold it against the second, from two sides at once', mood: 'boss',
      objective: { type: 'job' }, at: { ...F(-12500, -11500), y: 1200, toward: F(-9000, -9500) },
      groups: [heavy(2, 1, 11500, 120), heavy(1, 20, 12000, -100, { toast: 'One more bomber, from the other side' }), { n: 2, at: 8, job: true, kind: 'heli', from: [-4600, 3800], toast: 'Helicopters, from the west' }, { n: 3, at: 40, kind: 'drone', bearing: 0, distance: 6500, height: 900, hold: 8, toast: 'Drones' }],
      start: { toast: 'From two sides now', say: 'v38Two' },
      tips: [{ at: 14, say: 'q38List' }],
      done: { toast: 'The second wave is gone', say: 't38Bells' }, rest: 5,
    },
    {
      goal: 'Hold the town', plan: 'Hold it against the last of them', mood: 'boss',
      objective: { type: 'job' }, at: { ...F(-12500, -11500), y: 1200, toward: F(-9000, -9500) },
      groups: [heavy(3, 1, 12500, 165), { n: 2, at: 10, job: true, kind: 'heli', from: [4200, 3600] }, { n: 2, at: 26, kind: 'fighter', bearing: -70, distance: 7000, height: 1800, hold: 8 }, { n: 1, at: 40, kind: 'ace', bearing: 100, distance: 7500, height: 2100, hold: 8, toast: 'An ace, without lamps' }],
      start: { toast: 'The last of them, and the most', say: 'a38Lasts' },
      tips: [{ at: 12, say: 't38Roof' }],
      done: { toast: 'It is quiet over Tamar' },
    },
  ],
  plan: m => { const w = (g, k = 1) => { const u = m.start.at, l = Math.hypot(u.x, u.z), a = g.side * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), x = u.x / l, z = u.z / l; return [(x * c - z * s) * g.run * k, (x * s + z * c) * g.run * k]; }, B = m.phases.map(p => p.groups.filter(g => g.kind === 'heavy')), H = m.phases.map(p => p.groups.find(g => g.job).from);
    return { centre: [600, 200], span: 25000, aims: ['Bombers|Helicopters', 'From two sides', 'The last'], lines: [
      [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 1300, name: 'Fort Tamar' }, look: { at: [0, 0], d: 1.1, yaw: -30, pitch: 30 } }, { t: 0.4, ...foe('bomber', 2, 'Bombers', w(B[0][0]), w(B[0][0], 0.2), 1500), look: { at: w(B[0][0], 0.45), d: 2, yaw: 20 } }, { t: 0.6, ...foe('heli', 2, 'Helicopters', H[0], [H[0][0] * 0.2, H[0][1] * 0.2], 120) }],
      [{ t: 0.1, side: 'goal', beacon: { at: [1500, 200], r: 2300, name: 'A flare: what is in its light can be locked' }, look: { at: [900, 0], d: 1.5, yaw: 50 } }, { t: 0.6, ...me([p2(m.start.at), [-500, -300], [2600, 300]], 1100) }],
      [{ t: 0.05, ...foe('bomber', 2, 'From two sides', w(B[1][0]), w(B[1][0], 0.2), 1500), look: { at: [0, 0], d: 2.4, yaw: -60 } }, { t: 0.2, ...foe('bomber', 1, '', w(B[1][1]), w(B[1][1], 0.2), 1500) }, { t: 0.55, ...foe('bomber', 3, 'The last', w(B[2][0]), w(B[2][0], 0.25), 1500) }],
    ] }; },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), WATCH = [[-165, -185], [-75, -185], [-165, -95], [-75, -95], [10, 30], [170, 170]];          // (the watch fires: the four towers of the old fort, the market, the pool; metres from the middle of the town)
export class Tamar extends Sand {
  constructor(...a) { super(...a); this.N = this.m.night; this.flares = []; this.next = 5; this.helis = []; this.coats = new Map(); this.fires = this.was?.fires ?? 0; this.friends = new Tamarisk(this, { n: 1, first: 1, hp: 1200 }); this.shy = (C, e, d) => this._shy(C, e, d); }
  // In the dark: near, or in the light of a flare, or not at all
  _shy(C, e, d) { if (d < this.N.dark || this.lit(e.pos)) return 1; if (C.target === e && C.now > (this.shyT ?? 0)) { this.shyT = C.now + 18; this.tell.toast('Too dark: closer, or in the light', 'info'); } return 0; }
  lit(p) { for (const f of this.flares) if (Math.hypot(p.x - f.p.x, p.z - f.p.z) < this.N.light) return true; return false; }
  _dress() { for (const e of this.C.enemies) if (e.alive && !e.ship && !e.site && e.k.shy !== this.shy) { let k = this.coats.get(e.k); if (!k) this.coats.set(e.k, k = { ...e.k, shy: this.shy }); e.k = k; } }
  send(g) { // helicopters, over the sand to the roofs
    const p = this.here(g.from[0], g.from[1], 0, _w), t = this.here(0, 0, 0, _v), list = this.C.spawnHelis?.({ n: g.n, x: p.x, z: p.z, goal: { x: t.x, z: t.z }, stay: 0, hold: 6, high: 55 }) ?? []; for (const e of list) this.helis.push({ e, over: 0 }); return list.length;
  }
  _flare() {
    // over whoever is nearest the town, on their own side of it
    let to = null, bd = 9000; const T = this.here(0, 0, 0, _v); for (const e of this.C.enemies) if (e.alive && !e.ship && !e.site) { const d = this.far(e.pos, T) * (e.kind === 'heavy' ? 0.85 : 1); if (d < bd && !this.lit(e.pos)) { bd = d; to = e; } } if (!to) return false;
    const l = this.far(to.pos, T) || 1, r = Math.min(l * 0.8, 3000), x = T.x + (to.pos.x - T.x) / l * r, z = T.z + (to.pos.z - T.z) / l * r; this.flares.push({ p: new THREE.Vector3(x, this.land(x, z) + Math.min(640, Math.max(360, to.pos.y - this.land(to.pos.x, to.pos.z) + 160)), z), t: this.N.burns, k: 0 });
    const F0 = this.C.player.fwd, P = this.C.player.pos, a = Math.atan2((x - P.x) * -F0.z + (z - P.z) * F0.x, (x - P.x) * F0.x + (z - P.z) * F0.z) * 180 / Math.PI; this.tell.toast(`A flare ${Math.abs(a) < 25 ? 'ahead' : Math.abs(a) > 145 ? 'behind you' : a > 0 ? 'on your right' : 'on your left'}`, 'good'); this.tell.beep?.(700, 0.1, 0.05); return true;
  }
  _burn(dt) {
    const C = this.C; for (let i = this.flares.length - 1; i >= 0; i--) { const f = this.flares[i]; f.p.y -= 9 * dt; f.p.x += 3 * dt; if ((f.t -= dt) <= 0) { this.flares.splice(i, 1); continue; } if ((f.k -= dt) > 0) continue; f.k = 0.07; const s = Math.max(17, this.far(f.p) * 0.0052) * (0.9 + 0.25 * Math.random()); C._spawn?.('flare', f.p, 0, -8, 0, 0.16, s, s); if (Math.random() < 0.4) C._spawn?.('smoke', f.p, 2, 6, 1, 3.2, 3, 13); }
    // (it lights the sand under it, and whatever flies there, as a blast does: src/moment.js, the last of its four places, lent for as long as one burns)
    const S = C.jet?.moment?.blasts?.[3]; if (S) { let near = null, bd = 9000; for (const f of this.flares) { const d = f.p.distanceTo(C.player.pos); if (d < bd) { bd = d; near = f; } } if (near) { S.seed = -7; S.born = C.now; S.k = 12 * Math.min(1, near.t / 3) * (0.94 + 0.06 * Math.random()); S.pos.copy(near.p); } else if (S.seed === -7) { S.seed = -1; S.born = -9; } }
    // and the houses that burn
    if (this.fires && (this.puff = (this.puff ?? 0) - dt) <= 0) { this.puff = 0.3 / Math.min(4, this.fires); const n = Math.min(5, this.fires), i = (this.nth = ((this.nth ?? 0) + 1) % n), a = i * 2.4 + 0.7; this.here(Math.cos(a) * (180 + 90 * i), Math.sin(a) * (180 + 90 * i), 0, _w); if (this.far(_w) < 11000) { _w.y = this.land(_w.x, _w.z) + 6; C._spawn?.(Math.random() < 0.6 ? 'fire' : 'soot', _w, 2, 12, 1, Math.random() < 0.6 ? 0.8 : 6, 5, 18); } }
  }
  // the flares as they are seen from ten kilometres; and the watch fires on the corners of the old fort, the town's only lamps, by which he finds it in the dark
  glow(S, cam, now) {
    for (const f of this.flares) { const d = f.p.distanceTo(cam), k = Math.min(1, f.t / 3) * (0.9 + 0.1 * Math.random()); S.add(f.p, Math.max(9, d * 0.0042), 34 * k, 30 * k, 22 * k, 0, 0, 0); S.add(f.p, Math.max(60, d * 0.016), 1.5 * k, 1.2 * k, 0.75 * k, 0, 0, 0); }
    const T = this.here(0, 0, 0, _w), x = T.x, z = T.z, g = this.g0 ??= WATCH.map(([a, b]) => this.land(x + a, z + b)), C = this.C; if (this.far(T, cam) > 14000) return;
    for (let i = 0; i < WATCH.length; i++) {
      const b = 0.8 + 0.13 * Math.sin(now * 9 + i * 2.1) + 0.07 * Math.sin(now * 23 + i); _w.set(x + WATCH[i][0], g[i] + 13, z + WATCH[i][1]); const d = _w.distanceTo(cam); if (d < 5000) C.scars.fire(S, _w.x, _w.y, _w.z, 1, 0.6, 1, 40 + i, i * 0.17, 1, cam, now, null, 2, 3);
      S.add(_w, Math.max(17, d * 0.0105) * b, 5 * b, 2 * b, 0.42 * b, 0, 0, 0); S.add(_w, Math.max(6, d * 0.0052) * b, 16 * b, 7 * b, 1.6 * b, 0, 0, 0);
    }
  }
  begin(n) { this.next = n ? 3 : 7; }
  step(dt, n, run) {
    const f = this.facts, C = this.C; this._dress(); this._burn(dt); if ((this.next -= dt) <= 0) this.next = this._flare() ? this.pick(this.N.every) : 2;
    const T = this.here(0, 0, 0, _w); let up = 0; for (const h of this.helis) if (h.e.alive) { up++; const d = this.far(h.e.pos, T); if (d < 650 && (h.over += dt) > this.N.town) { h.over = 2; this.hit(h.e.pos); this.tell.leaked(); if (run.over) return; } if (d < 900 && Math.random() < dt * 0.8) { _v.set(T.x + (Math.random() - 0.5) * 500, 0, T.z + (Math.random() - 0.5) * 500); _v.y = this.land(_v.x, _v.z) + 3; C.groundBlast?.(_v, 0.5); } }
    // (a last helicopter that he cannot get at, out of missiles in the dark: after two minutes and a half the wall has had enough of it as well)
    if (up && this.pt > 150) { const by = this.wall ??= { friend: true, name: 'The wall', kills: 0, alive: true }; if (!this.wallSaid) { this.wallSaid = true; this.tell.toast('The town shoots back as well', 'good'); } for (const h of this.helis) if (h.e.alive) { if (Math.random() < dt * 9) { _v.set(T.x + (Math.random() - 0.5) * 240, 0, T.z + (Math.random() - 0.5) * 240); _v.y = this.land(_v.x, _v.z) + 9; this.shoot(_v, h.e, 0.02, 22); } C._hitEnemy?.(h.e, 2.2 * dt, 'gun', by); } }
    let heavies = 0, all = 0; for (const e of C.enemies) if (e.alive && !e.ship && !e.site) { all++; if (e.kind === 'heavy') heavies++; }
    const Q = run.st?.pending, P = Q?.length ?? 0; let n0 = 0, wait = 0; for (const g of run.mission.phases[n].groups) n0 += g.n; if (Q) for (const g of Q) wait += g.n ?? 0; f.total = n0; f.done = Math.max(0, n0 - all - wait); f.complete = this.pt > 3 && P === 0 && heavies === 0 && up === 0 && all === 0; if (f.done >= 2) this.once('w38Light', 4, 0.5, 6);
  }
  hit(p) { this.fires++; const T = this.here(0, 0, 0, _v); _v.set(T.x + (Math.random() - 0.5) * 420, 0, T.z + (Math.random() - 0.5) * 420); _v.y = this.land(_v.x, _v.z) + 4; this.C.groundBlast?.(_v, 1.8); void p; }
  through(e) { for (let i = 0; i < 3; i++) this.after3(0.4 + i * 0.35, () => this.hit(e.pos)); this.fires -= 2; }
  points(put) { const p = this.here(0, 0, 0, _w); put(p.x, this.land(p.x, p.z) + 40, p.z, 'Fort Tamar'); for (const f of this.flares) put(f.p.x, f.p.y, f.p.z, 'Flare'); }
  keep() { return { ...super.keep(), fires: this.fires }; }
  release() { super.release(); this.friends.release(); this.flares.length = 0; }
}
