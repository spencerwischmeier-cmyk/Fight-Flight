// "Nine Bells", the forty-seventh: four hundred people walk by night from the monastery up over Lantern Saddle, each with a lantern, one line of lights in the snow. Theirs come for them in gliders: no engine, no heat, no sound.
// No missile finds one, no box stands on one from afar. What there is: the bells of the monastery, one for each of the eight winds, rung by an old man with good ears for whatever comes from there; and the moon, which draws every wing on
// the snow. So he goes where it rings, looks down and not up, and has only the gun. Then the wind covers the path, the line stands still, and it is he who shows them the way: low over the posts, with his landing light. The last come on
// their ropes, behind aircraft that do have engines. When the sky is empty the ninth bell rings.
// `Bells` runs it. What is seen of it: src/bells-show.js; the lanterns are src/peaks-lanterns.js (TOWNS'), the bells the country's. No page in it: it runs in Node.
import * as THREE from 'three';
import { game } from './game.js';
import { High, at, me, foe, clamp, turned, smooth } from './peak-kit.js';
import { PATH } from './areas/peaks-things-plan.js';
import { Lanterns } from './peaks-lanterns.js';

const B = at('Nine Bells'), WIND = Math.PI / 4, way = i => [Math.sin(i * WIND), -Math.cos(i * WIND)], line = PATH.map(p => [p[0] + 9800, p[1] + 2400]), SAD = [-6000 + 9800, -4200 + 2400];
export const BELLS = {
  id: 'nine-bells', name: 'Nine Bells', place: 'Nine Bells', sky: 'lantern', hour: 'Night, snow', kind: 'night raid', act: 5, area: 'peaks',
  blurb: 'Four hundred lanterns in the snow, and wings without a sound.',
  medal: { name: 'Nine Bells', text: 'Bring four hundred people over Lantern Saddle.' },
  checkpoints: true, look: 'snow', words: { Bell: 'BELL', Post: 'POST', 'The lanterns': 'LANTERNS' },
  brief: ['a57Brief1', 'v57Brief2', 'b57Brief3'],
  expect: 'Nothing locks on a glider. Go to where the bell rings and look for a shadow on the snow. Then get behind it, slow down, and use the gun. Later the line stops: show it the way, low over the dark posts.',
  suits: { by: 'turn', text: 'One that turns well, and is steady when it is slow.' },
  lives: 4, leaks: 5, par: 290, ranks: { S: 14000, A: 12000, B: 8800, easy: { S: 10700, A: 9300, B: 7000 }, hard: { S: 16000, A: 13000, B: 9500 } },
  through: { one: 'A glider', many: 'gliders', row: 'Gliders landed', why: 'The line has turned back' },
  hints: { leak: 'When the bell rings, turn to it at once: a glider needs forty seconds to come down.', down: 'Slow down behind a glider. They cannot hurt you, but the mountain can.' },
  goal: { island: 'Nine Bells', reach: 5200 },
  start: { at: { ...B(-11350, -1720), y: 2990, toward: B(-7900, -3250) } },          // (over the ridge west of the monastery, with the whole line before him, up the snow to the saddle)
  calls: { lastLeak: 'b57Last', win: 'b57Win' },
  // the numbers of it, for each level
  night: {
    see: { easy: 2400, normal: 2000, hard: 1900 },          // metres from which he makes one out: from there it has a box, and the gun finds it
    v: { easy: 42, normal: 47, hard: 48 },                  // metres a second
    wash: { easy: 100, normal: 85, hard: 65 },               // so close past one, at speed, and the air behind him tears its canvas
    waves: { easy: [[0], [2], [6, 5], [1, 3]], normal: [[0], [2, 1], [6, 4], [7, 3]], hard: [[0], [2, 6], [4, 1], [7, 3]] },          // which winds they come from, one flight after another
    next: { easy: 44, normal: 37, hard: 36 },               // seconds at most from one flight to the next (sooner when nothing is in the air)
    near: { easy: 260, normal: 210, hard: 165 }, low: { easy: 300, normal: 240, hard: 190 },          // a post is seen by them when he goes by so near and so low
    saves: { easy: 2, normal: 3, hard: 3 },                 // how many Ember Two takes at the last moment, once one has come down
    tugs: { easy: [[2, 2], [6, 2]], normal: [[1, 3], [6, 3]], hard: [[1, 2], [6, 2]] },          // [the wind it comes from, how many it pulls]
  },
  phases: [
    {
      goal: 'Follow the lanterns', plan: 'Follow the lanterns up from the monastery', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Follow the line of lanterns', say: 'a57Go' },
      done: { toast: 'A bell is ringing' }, rest: 0,
    },
    {
      goal: 'Stop the gliders: gun only', plan: 'Go where the bell rings, and stop the gliders with the gun', mood: 'low',
      objective: { type: 'job' }, at: { ...B(-11200, -1600), y: 2950, toward: B(-7400, -3700) },
      tips: [{ at: 15.5, toast: 'Look for its shadow on the snow' }, { at: 21, say: 'v57Shadow' }],
      done: { toast: 'The bells are quiet' }, rest: 0,
    },
    {
      goal: 'Show them the path', plan: 'Fly low over the dark posts, and show them the path', mood: 'low',
      objective: { type: 'job' }, at: { ...B(-11200, -1600), y: 2900, toward: B(-7400, -3700) },
      start: { toast: 'The line has stopped' },
      done: { toast: 'They are walking again', say: 'b57Lit' }, rest: 0,
    },
    {
      goal: 'Stop the last gliders', plan: 'Shoot down their tugs before they let go, then the gliders', mood: 'boss',
      objective: { type: 'job' }, at: { ...B(-11200, -1600), y: 2950, toward: B(-7400, -3700) },
      start: { toast: 'Tugs: these can be locked', say: 'v57Tugs' },
      done: { toast: 'The sky is empty' }, rest: 0,
    },
    {
      goal: 'The ninth bell', plan: false, mood: null,
      objective: { type: 'job' }, at: { ...B(-11200, -1600), y: 2950, toward: B(-7400, -3700) },
    },
  ],
  plan: m => { const W = (i, d) => { const [x, z] = way(i); return [line[8][0] + x * d, line[8][1] + z * d]; }, N = m.night.waves.normal, half = line.slice(3, 13); void N;
    return { centre: [2300, -900], span: 11500, aims: ['0.0', '0.1|0.2', '1.0', '2.0'], lines: [
      [{ t: 0, side: 'friend', path: line, units: { shape: 'cargo', n: 1, name: 'Four hundred lanterns', at: line[2], to: line[6], h: 60 }, h: 60, draws: 5, look: { at: line[6], d: 1.0, yaw: -25, pitch: 34 } }, { t: 0.55, ...foe('bomber', 1, 'Gliders: no sound, no heat', W(0, 2600), W(0, 500), 500) }, { t: 0.7, ...foe('bomber', 1, '', W(2, 2600), W(2, 500), 500) }],
      [{ t: 0.05, ...me(half, 160), draws: 4, look: { at: SAD, d: 0.9, yaw: 30, pitch: 30 } }, { t: 0.5, side: 'goal', ring: { at: SAD, r: 420, name: 'Lantern Saddle' } }],
      [{ t: 0.05, ...foe('bomber', 1, 'Tugs, with gliders behind them', W(1, 3900), W(1, 1300), 900), look: { at: W(1, 2600), d: 1.7, yaw: 15, pitch: 30 } }, { t: 0.4, ...foe('bomber', 1, '', W(6, 3900), W(6, 1300), 900) }],
    ] }; },
  *ahead(C) { const S = yield* fetched(); if (S) yield* S.readyBells(C); },
};
let show = null, asked = false;
const want = () => { if (!asked && globalThis.document && game.jet?.scene) { asked = true; import('./bells-show.js').then(m => { show = m; }).catch(e => { asked = false; console.warn('What Nine Bells draws did not come:', e); }); } return show; };
function* fetched() { let n = 0; while (!want() && n++ < 900) yield 'wait'; return show; }

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _n = {}, _o = {}, POOL = 8, POSTS = 7, STEP = 280;
// Nothing locks on canvas
const COLD = { id: 'glider', name: 'Glider', many: 'gliders', tag: 'GLIDER', size: 1, armour: 85, radius: 25, aim: 0, burn: 0.05, blast: 0.16, chain: 0, chainHit: 0, score: 0, gunRange: 0, flakRange: 0, mslRange: 0 };

export class Bells extends High {
  constructor(...a) {
    super(...a); const w = this.was, N = this.N = this.m.night; this.see = this.pick(N.see); this.fast = this.pick(N.v); this.gliders = []; this.posts = []; this.ropes = []; this.tugs = []; this.lamp = { on: 0, at: new THREE.Vector3(), r: 60, h: 0 };
    this.down = w?.down ?? 0; this.landed = w?.landed ?? 0; this.lit = 0; this.near0 = 0; this.hurt = w?.hurt ?? 0; this.s0 = w?.s ?? null; this.held = 0; this.dealt = 0; this.sent = 0; this.shown = [w?.shown ?? 0][0]; this.tolls = []; this.gust = 0; want();
  }
  // the line: the country's own where there is one (it steps itself), else the same numbers for ourselves
  get L() {
    if (this._L) return this._L; const G = (x, z) => { this.world(x, z, 0, _v); return this.C.ground?.(_v.x, _v.z) ?? 0; }, T = this.thing('lanterns'); this.own1 = !T; const L = this._L = T ?? new Lanterns(G);
    L.start({ s: this.s0 ?? L.saddle - 1650, n: 400, gap: 4, v: 3.4 }); return L;
  }
  on(s, out = new THREE.Vector3()) { const p = this.L.at(s, _n); this.world(p.x, p.z, p.y, out); return out; }          // (a place on the path, in the world)

  // ---- one glider: from the wind it comes on down to a place on the line. Its places are kept as metres of the country, for the world is wrapped round under him
  // Ember Two flies along: he sees as little as anybody, but when one has come down he takes the next himself in the last moment (never on his account)
  _mate() { const f = this.C.spawnFriends?.(1, { bearing: 150, distance: 700, hold: 4, quiet: true })?.[0]; if (f) { f.name = 'Ember Two'; f.hp = f.maxHp = 900; f.after = 'jets'; this.mate = f; } }
  _free() { return this.gliders.find(g => !g.on) ?? (this.gliders.length < POOL ? this._new() : null); }
  _new() {
    if (!this.pool) { this.pool = this.stand(Array.from({ length: POOL }, (_, i) => ({ kind: 'fuel', as: 'glider', x: SAD[0] + 60 * i, z: SAD[1], y: 3000, k: { ...COLD, shy: (C, e) => this._cold(C, e) } }))); for (const r of this.pool) this.hide(r); } const r = this.pool[this.gliders.length]; if (!r) return null;
    const g = { on: false, r, pos: new THREE.Vector3(), h: 0, bank: 0, pitch: 0, fade: 1, tint: 1, state: '' }; this.gliders.push(g); return g;
  }
  _cold(C, e) { if (C.target === e && C.now > (this.coldT ?? 0) && (this.colds ?? 0) < 3) { this.coldT = C.now + 30; this.colds = (this.colds ?? 0) + 1; this.tell.toast('No heat to lock on: use the gun', 'info'); if (this.heard.has('b57First')) this.once('w57Gun', 5, Math.max(0.3, 9 - this.pt), 11); } return 0; }
  // a: { wind, far (metres), up (metres over where it comes down), s (where on the line), v, tow (the tug it hangs on, and how many metres behind), x, z, y (if it is somewhere already) }
  _send(o) {
    const g = this._free(); if (!g) return null; const L = this.L, s = clamp(o.s ?? L.s - 1600 * (0.15 + 0.7 * Math.random()), 200, L.length), to = L.at(s, _o), [ux, uz] = way(o.wind + 0.35 * (Math.random() - 0.5));
    const side = Math.cos(to.h) * ux - Math.sin(to.h) * uz > 0 ? 1 : -1; g.on = true; g.wind = o.wind; g.s = s; g.tx = to.x + Math.cos(to.h) * 30 * side; g.tz = to.z - Math.sin(to.h) * 30 * side; g.x0 = o.x ?? to.x + ux * o.far; g.z0 = o.z ?? to.z + uz * o.far; g.ty = this._height(g.tx, g.tz) + 2.4;
    g.y0 = o.y ?? Math.max(to.y + o.up, this._height(g.x0, g.z0) + 170); g.len = Math.max(300, Math.hypot(g.tx - g.x0, g.tz - g.z0)); g.u = 0; g.v = o.v ?? this.fast * (0.94 + 0.12 * Math.random()); g.sway = (110 + 90 * Math.random()) * Math.min(1, g.len / 2600) * (Math.random() < 0.5 ? -1 : 1); g.turns = 2 + Math.round(Math.random()); g.fade = 1; g.tint = 1; g.t = 0; g.tow = o.tow ?? null; g.state = o.tow ? 'tow' : 'air'; g.seen = false; g.toll = 0; g.fell = undefined; g.near = 1e9;
    const r = g.r, e = r.e; r.dead = false; r.hid = true; e.alive = false; e.wreck = false; e.sink = 0; e.hp = e.maxHp; e.k = r.k1 ??= e.k; this._air(g, 0); this.sent++; return g;
  }
  _height(x, z) { this.world(x, z, 0, _v); return this.land(_v.x, _v.z); }
  _air(g, dt) {
    const was = _w.copy(g.pos), dx = (g.tx - g.x0) / g.len, dz = (g.tz - g.z0) / g.len; g.u = Math.min(1, g.u + g.v * dt / g.len); const u = g.u, off = g.sway * Math.sin(u * Math.PI * g.turns) * Math.min(1, (1 - u) * 4), x = g.x0 + dx * g.len * u - dz * off, z = g.z0 + dz * g.len * u + dx * off, y = Math.max(g.y0 + (g.ty - g.y0) * u ** 1.7, this._height(x, z) + 105 * smooth(0, 0.24, 1 - u) + 2.4);          // (high for as long as it can, and then down: over the ridges, and room under it for whoever comes from behind)
    this.world(x, z, y, g.pos); if (dt > 0) { const vx = (g.pos.x - was.x) / dt, vz = (g.pos.z - was.z) / dt; if (Math.abs(vx) + Math.abs(vz) < 400) { const h = Math.atan2(-vx, -vz), turn = turned(h - g.h); g.h += turn * Math.min(1, dt * 3); g.bank += (clamp(-turn * 4.5, -0.6, 0.6) - g.bank) * Math.min(1, dt * 2); g.pitch += (clamp(Math.atan2(g.pos.y - was.y, g.v * dt), -0.4, 0.15) - g.pitch) * Math.min(1, dt * 2); } } else { g.h = Math.atan2(-dx, -dz); g.bank = 0; g.pitch = -0.1; }
  }
  // what the fight knows of it: its place, and whether he can make it out at all
  _known(g, dt) {
    const e = g.r.e, C = this.C, P = C.player, d = g.pos.distanceTo(P.pos); e.pos.copy(g.pos); e.base = g.pos.y - 3; e.heading = g.h; e.fwd.set(-Math.sin(g.h), 0, -Math.cos(g.h)); e.vel.copy(e.fwd).multiplyScalar(g.v).setY(Math.sin(g.pitch) * g.v); e.tiltX = e.tiltZ = 0; e.dist = d;
    const see = g.state === 'air' && !P.dead && d < this.see * (g.seen ? 1.25 : 1); this.hide(g.r, !see); if (see && !g.seen) { g.seen = true; if (!this.first) { this.first = true; this.tell.toast('There it is: gun only', 'good'); } }
    if (d < 260 && g.near >= 260 && dt) this._sound('gliderPass', g.pos, 0.9, 500); g.near = d;
    if (!P.dead && d < this.pick(this.N.wash) && this.C.flight.speed > 125) { if (!this.washed) { this.washed = true; this.tell.toast('Your wash tore it down', 'good'); } this._hit(g); this.hide(g.r); }
  }
  _gone(g) { g.on = false; g.state = ''; g.r.hid = true; g.r.e.alive = false; g.r.e.wreck = false; g.r.e.sink = 0; }
  // Hit: the canvas tears, it goes down in the deep snow under it. (Nobody in it is lost: Evensong says so)
  _hit(g) {
    const e = g.r.e; e.wreck = false; e.sink = 0; g.state = 'fall'; g.t = 0; g.vy = Math.min(-6, Math.sin(g.pitch) * g.v); g.fx = -Math.sin(g.h) * g.v; g.fz = -Math.cos(g.h) * g.v; const m = this.map(g.pos, _o); g.x = m.x; g.z = m.z; g.y = g.pos.y; g.roll = Math.random() < 0.5 ? -1 : 1; this.down++; this.dealt++; if (this.down === 2) this.once('v57Snow', 5, 1.2, 8);
    for (let i = 0; i < 7; i++) this.C._spawn?.('smoke', _v.copy(g.pos).add(_w.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 16)), g.fx * 0.4, -4, g.fz * 0.4, 1.8, 2.5, 9);
  }
  _fall(g, dt) {
    g.t += dt; g.vy = Math.max(-46, g.vy - 7 * dt); const k = 1 - 0.18 * dt; g.fx *= k; g.fz *= k; g.x += g.fx * dt; g.z += g.fz * dt; g.y += g.vy * dt; g.h += g.roll * 0.35 * dt; g.bank += (g.roll * 0.9 - g.bank) * dt; g.pitch += (-0.45 - g.pitch) * dt; const y = this._height(g.x, g.z); this.world(g.x, g.z, g.y, g.pos);
    if (g.y > y + 3) return; g.y = y + 1.4; g.pos.y = g.y; g.state = 'lies'; g.t = 0; g.pitch = -0.08; g.bank *= 0.35; g.tint = 0.8; this._puff(g.pos, 1.5); this._sound('snowFall', g.pos, 0.45, 900);
  }
  _puff(p, k = 1) { const A = this.air; if (A?.puff) { for (let i = 0; i < 8; i++) { const a = i * 0.785 + Math.random(), v = (9 + 8 * Math.random()) * k; A.puff(p.x, p.y + 3, p.z, Math.cos(a) * v, 5 + 7 * Math.random(), Math.sin(a) * v, 3.4 + 1.6 * Math.random(), 7 * k, 26 * k, 0.8, 1); } } else for (let i = 0; i < 6; i++) this.C._spawn?.('smoke', p, (Math.random() - 0.5) * 24, 6 + 5 * Math.random(), (Math.random() - 0.5) * 24, 2.8, 6 * k, 22 * k); }
  // Down beside the path: forty of them run into the snow with their lamps out, and the line stands for a while
  _lands(g) { g.state = 'lies'; g.t = 0; g.bank = 0.05; g.pitch = 0; g.tint = 1; this._puff(g.pos, 1); this.landed++; this.dealt++; this.held = 7; const L = this.L; if (L.out) for (let i = Math.max(0, Math.round((L.s - g.s) / L.gap) - 20), n = 0; n < 40 && i < L.n; i++, n++) L.out[i] = 1; this.hide(g.r); this.tell.toast('A glider is down beside the line', 'bad'); this.once('v57Land', 6, 0.4, 7); this.tell.leaked(); }

  // ---- the bells: a stroke every few seconds for each wind something comes from; the mark stands where it was when it rang
  _sound(name, pos, gain = 1, ref = 1500, rate = 1) { try { game.sound?.play?.(name, { pos, gain, ref, rate }); } catch { /* only a sound */ } }
  _ring(i, gain = 1) { const T = this.thing('bells'), q = T?.at?.(i); T?.ring?.(i); if (q && Number.isFinite(q.x)) this.world(q.x, q.z, q.y, _w); else this.world(-9800, -2400, 1950, _w); this._sound('monkBell', _w, gain, 5200, i === 8 ? 0.56 : 0.84 * 2 ** ((i * 3 % 8) / 12)); }          // (one stroke of the studio's; the great one is the same, slower and deeper)
  _tolls(dt) {
    const late = this.pick({ easy: 3.4, normal: 4.6, hard: 6 }); for (const g of this.gliders) { if (!g.on || g.state !== 'air' || g.seen) continue; if ((g.toll -= dt) > 0) continue; const first = !g.rung; g.toll = late; g.rung = true; this._ring(g.wind); let T = this.tolls.find(q => q.g === g); if (!T) this.tolls.push(T = { g }); const m = this.map(g.pos, {}); T.x = m.x; T.z = m.z; T.y = g.pos.y; if (first && this.C.now > (this.sayT ?? 0)) { this.sayT = this.C.now + 5; this.tell.toast(`A bell: ${this._side(g.pos)}`, 'bad'); } }
    for (let i = this.tolls.length - 1; i >= 0; i--) { const g = this.tolls[i].g; if (!g.on || g.state !== 'air' || g.seen) { this.tolls.splice(i, 1); } }
  }
  _side(p) { const F = this.C.player.fwd, P = this.C.player.pos, x = p.x - P.x, z = p.z - P.z, a = Math.atan2(x * -F.z + z * F.x, x * F.x + z * F.z) / Math.PI * 180; return Math.abs(a) < 30 ? 'ahead of you' : Math.abs(a) > 140 ? 'behind you' : a > 0 ? 'on your right' : 'on your left'; }

  // ---- rounds of his that end among them: they throw themselves down and the line stands (nobody is hurt; it costs him the row on the debrief)
  _people() {
    const C = this.C, L = this.L; if (this.t < (this.duckT ?? 0)) return; for (const t of C.tracers?.items ?? []) { if (!t.alive || t.foe || t.by) continue; const m = this.map(t.pos, _o), i = this._near(m.x, m.z); if (!i || i.d > 16 || t.pos.y > i.y + 9 || i.s > L.s || i.s < L.s - 1620) continue; this.stray = (this.stray ?? 0) + 1; }
    if ((this.stray ?? 0) >= 9) { this.stray = 0; this.duckT = this.t + 12; this.hurt++; this.held = Math.max(this.held, 5); this.once('w57People', 7, 0, 5); this.tell.toast('Those are people: watch your fire', 'bad'); }
  }
  _near(x, z) { const P = this.L.path; let b = null, bd = 400; for (let i = 0; i < P.length; i++) { const d = Math.hypot(P[i].x - x, P[i].z - z); if (d < bd) { bd = d; b = P[i]; } } if (!b) return null; _n.d = bd > 24 ? bd : Math.min(bd, 12); _n.y = b.y; _n.s = b.s; return _n; }

  // ---- the tugs: old freighters with their lamps out, straight on toward the line; the ropes are let go at three kilometres, or when he is hit
  _tug(wind, n, wait) {
    const C = this.C, L = this.L, mid = L.at(L.s - 700, {}), [ux, uz] = way(wind), far = this.pick({ easy: 8600, normal: 7800, hard: 7200 }), x = mid.x + ux * far, z = mid.z + uz * far; this.world(x, z, 0, _v); const e = C.spawn(1, { kind: 'heavy', hold: 1e9, distance: 9000, bearing: 0 })?.[0]; if (!e) return;
    e.tug = true; e.hasGoal = false; e.pal = e.second = null; const own = (C1, q, dt) => this._pull(q, dt); e.k = { ...e.k, own, fire: 0, fireRange: 0, evade: false, name: 'Tug', many: 'tugs', tag: 'TUG' }; if (this.level !== 'hard') e.hp = e.maxHp = Math.round(e.maxHp * 0.6);
    const T = { e, wind, x, z, y: Math.max(mid.y + 950, this._height(x, z) + 420), h: Math.atan2(ux, uz), v: this.pick({ easy: 88, normal: 96, hard: 108 }), n, loose: false, list: [], wait, bank: 0 }; e.pos.set(_v.x, T.y, _v.z); e.fwd.set(-ux, 0, -uz); e.speed = T.v; e.vel.copy(e.fwd).multiplyScalar(T.v); this.tugs.push(T);
    for (let i = 0; i < n; i++) { const g = this._send({ wind, x, z, y: T.y, s: L.s - 250 - 420 * i - 200 * Math.random(), tow: { T, back: 95 + 78 * i, side: (i - (n - 1) / 2) * 30 } }); if (g) T.list.push(g); }
  }
  _pull(e, dt) {
    const T = this.tugs.find(q => q.e === e), C = this.C; if (!T) return; const L = this.L, mid = L.at(L.s - 700, _o), d = Math.hypot(mid.x - T.x, mid.z - T.z);
    if (!T.loose && d < this.pick({ easy: 2700, normal: 3100, hard: 3500 })) this._loose(T); const want = T.loose ? Math.atan2(-(way(T.wind)[0]), -(way(T.wind)[1])) : Math.atan2(-(mid.x - T.x), -(mid.z - T.z)), turn = clamp(turned(want - T.h), -0.16 * dt, 0.16 * dt); T.h += turn; T.bank += (clamp(-turn / Math.max(dt, 1e-4) * 3, -0.5, 0.5) - T.bank) * Math.min(1, dt * 1.5);
    const ground = Math.max(this._height(T.x, T.z), this._height(T.x - Math.sin(T.h) * 900, T.z - Math.cos(T.h) * 900)), y = T.loose ? Math.max(T.y, ground + 500) : Math.max(mid.y + 850, ground + 330); T.y += clamp(y - T.y, -14 * dt, 16 * dt); T.v += ((T.loose ? 150 : T.v) - T.v) * dt * 0.2; T.x -= Math.sin(T.h) * T.v * dt; T.z -= Math.cos(T.h) * T.v * dt;
    this.world(T.x, T.z, T.y, e.pos); e.fwd.set(-Math.sin(T.h), 0, -Math.cos(T.h)); e.vel.copy(e.fwd).multiplyScalar(T.v); e.speed = T.v; e.bank = T.bank; e.quat.setFromEuler(EU.set(0, T.h, -T.bank)); e.right.set(Math.cos(T.h), 0, -Math.sin(T.h)); e.dist = e.pos.distanceTo(C.player.pos); if (e.hp < e.maxHp) C._wear?.(e); if (T.loose && e.dist > 9500) { T.off = true; C.remove(e); }
  }
  _loose(T) {
    T.loose = true; for (const g of T.list) if (g.on && g.state === 'tow') { const m = this.map(g.pos, _o); g.x0 = m.x; g.z0 = m.z; g.y0 = g.pos.y; g.len = Math.max(300, Math.hypot(g.tx - g.x0, g.tz - g.z0)); g.u = 0; g.state = 'air'; g.tow = null; g.v = this.fast * (0.94 + 0.14 * Math.random()); g.sway *= 0.7; }
    this.tell.toast('They have let go of the ropes', 'bad');
  }
  _towed(g, dt) {
    const T = g.tow.T, b = g.tow.back, c = Math.cos(T.h), s = Math.sin(T.h), sway = Math.sin(this.t * 0.7 + b) * 5, x = T.x + s * b + c * (g.tow.side + sway), z = T.z + c * b - s * (g.tow.side + sway); this.world(x, z, T.y + 11 + Math.sin(this.t * 0.9 + b * 0.1) * 3, g.pos); g.h = T.h; g.bank += (T.bank - Math.cos(this.t * 0.7 + b) * 0.08 - g.bank) * Math.min(1, dt * 2); g.pitch = 0.03;
    if (!T.e.alive && !T.off) { const m = this.map(g.pos, _o); void m; if (!T.cut) { T.cut = true; this.tell.toast('The tug is down, and all it pulled', 'good'); this.once('w57Rope', 6, 0.6, 7); } g.v = T.v; this._hit(g); this.roped = (this.roped ?? 0) + 1; }
  }

  // ---- the posts, and his landing light
  _lay() { const L = this.L; this.posts.length = 0; const s0 = L.s + 90; for (let i = 0; i < POSTS; i++) { const p = L.at(Math.min(L.length - 200, s0 + i * STEP), {}), k = i % 2 ? 7 : -7; this.posts.push({ s: s0 + i * STEP, mx: p.x + Math.cos(p.h) * k, mz: p.z - Math.sin(p.h) * k, my: 0, h: p.h, x: 0, y: 0, z: 0, lit: i < this.lit, k: 0 }); } }
  _place() { for (const p of this.posts) { this.world(p.mx, p.mz, 0, _v); if (!p.my) p.my = this.land(_v.x, _v.z); p.x = _v.x; p.y = p.my; p.z = _v.z; if (p.lit) p.k = Math.min(1, p.k + 0.02); } }
  _light(dt, n) {
    const Q = this.lamp, P = this.C.player, F = P.fwd, g = this.land(P.pos.x, P.pos.z), agl = P.pos.y - g, want = (n === 2 || n === 3 && this.pt < 4) && !P.dead && agl < 700 ? 1 : 0; Q.on += clamp(want - Q.on, -dt * 1.5, dt * 1.5); if (Q.on <= 0) return; const l = Math.hypot(F.x, F.z) || 1, x = F.x / l, z = F.z / l, down = clamp(-F.y + 0.34, 0.16, 0.95); let d = 40; for (; d < 1000; d += 40) { if (P.pos.y - down * d < this.land(P.pos.x + x * d, P.pos.z + z * d)) break; }
    if (this.lampD == null) this.lampD = d; this.lampD += clamp(d - this.lampD, -420 * dt, 420 * dt); Q.at.set(P.pos.x + x * this.lampD, 0, P.pos.z + z * this.lampD); Q.at.y = this.land(Q.at.x, Q.at.z); Q.r = 34 + this.lampD * 0.16; Q.h = Math.atan2(-x, -z);
  }

  begin(n) {
    this.L; if (n === 0) this.after3(0.2, () => this._above()); this.dealt = 0; this.sent = 0; if (n >= 1 && n < 4 && !this.mate?.alive) this._mate(); if (n === 1) { this.wave = 0; this.waveT = 1.2; } if (n === 2) { this._lay(); this.once('b57Stop', 7, 0.5, 10); this.after3(9.5, () => this.once('a57Light', 6, 0, 9)); this.after3(this.pick({ easy: 22, normal: 15, hard: 11 }), () => this._send({ wind: 2, far: 2500, up: 480 })); this.after3(this.pick({ easy: 48, normal: 34, hard: 27 }), () => this._send({ wind: 5, far: 2500, up: 480 })); }
    if (n === 3) { this.L.v = 5.5; const T = this.pick(this.N.tugs); T.forEach(([w, k], i) => { if (i) this.after3(17 * i, () => { this._tug(w, k); this.tell.toast('Another tug, from the other side', 'bad'); }); else this._tug(w, k); }); this.after3(24, () => { const m = this.L.at(this.L.s, {}); this.come(this.pick({ easy: 1, normal: 2, hard: 3 }), 'fighter', m.x + 9800 + 4800, m.z + 2400 - 4200, 900, { x: m.x + 9800, z: m.z + 2400 }, { hold: 9 }); this.tell.toast('Fighters with them', 'bad'); }); }
    if (n === 4) { for (const e of this.jets()) this.home(e, 0.4, -1); this.after3(1.4, () => { for (const p of this.posts) p.lit = true; this._ring(8, 1.3); this._ring8 = true; }); this.after3(3.4, () => this.once('b57Ninth', 8, 0, 9)); this.after3(6.4, () => this._ring(8, 1)); this.after3(0.9, () => this._back()); }
  }
  step(dt, n, run) {
    const f = this.facts, C = this.C, P = C.player, L = this.L; void run; if (this.own1) L.step(dt);
    // the line: covered lamps while something is nearly on it, a halt when it has been frightened, and at the first dark post
    if (this.held > 0) this.held -= dt; let close = 1e9; for (const g of this.gliders) if (g.on && g.state === 'air') close = Math.min(close, (1 - g.u) * g.len); L.dark = this.held > 0 ? 0.92 : close < 330 ? 0.7 : 0; const wall = this.posts.find(p => !p.lit); L.halt = this.held > 0 || n === 2 && !!wall && L.s > wall.s - 20; if (this.posts.length) this._place();
    for (const g of this.gliders) {
      if (!g.on) continue; if (g.state === 'air') { if (!g.r.hid && !g.r.e.alive) { this._hit(g); continue; } this._air(g, dt); if (this.landed && this.mate?.alive && (this.saved ?? 0) < this.pick(this.N.saves) && (1 - g.u) * g.len < 240 && !g.kept) { g.kept = true; this.saved = (this.saved ?? 0) + 1; this.shoot(_w.copy(g.pos).add(_v.set(180, 90, 160)), { pos: g.pos, vel: g.r.e.vel }, 0, 6); this._hit(g); this.hide(g.r); this.down--; this.tell.toast('Ember Two took that one', 'good'); continue; } if (g.u >= 1) { this._lands(g); if (run.over) return; continue; } this._known(g, dt); }
      else if (g.state === 'tow') this._towed(g, dt); else if (g.state === 'fall') this._fall(g, dt); else if (g.state === 'lies') { g.t += dt; if (g.t > 26) { g.fade = 1; this._gone(g); } }
    }
    this._tolls(dt); this._people(); this._light(dt, n); let up = 0, tow = 0; for (const g of this.gliders) if (g.on) { if (g.state === 'air') up++; if (g.state === 'tow') tow++; }
    if (n === 0) {
      this._pan(dt); const a = this.on(L.s - 700, _w), d = this.far(a); f.far = Math.max(0, d - 800); if (d < 800 && this.pt > 9 || this.pt > 42) f.complete = true;
    } else if (n === 1) {
      const W = this.pick(this.N.waves), all = W.reduce((s, w) => s + w.length, 0); this.waveT -= dt; if (this.wave < W.length && (this.waveT <= 0 || (this.wave && !up && this.waveT < this.pick(this.N.next) - 7 && this.waveT > 3 && (this.waveT = 3, false)))) { const w = W[this.wave++]; this.waveT = this.pick(this.N.next); w.forEach((i, k) => this._send({ wind: i, far: (this.wave === 1 ? 2100 : 2700) + 420 * k, up: this.wave === 1 ? 420 : 560 })); if (this.wave === 1) this.once('b57First', 7, 0.8, 9); else if (w.length > 1) this.once('b57Two', 6, 0.8, 9); }
      f.total = all; f.done = this.dealt; f.complete = this.wave >= W.length && this.dealt >= all;
    } else if (n === 2) {
      const near = this.pick(this.N.near), low = this.pick(this.N.low); if (!P.dead) for (const p of this.posts) if (!p.lit && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < near && P.pos.y - p.y < low) this._lit(p);
      if (this.pt > 60 && (this.selfT = (this.selfT ?? 0) - dt) <= 0) { this.selfT = 11; const p = this.posts.find(p => !p.lit); if (p) { p.lit = true; this.lit++; this.tell.toast('They found that one themselves', 'info'); } }
      f.total = POSTS; f.done = this.lit; f.complete = this.lit >= POSTS && !up && this.pt > this.pick({ easy: 49, normal: 35, hard: 28 }); f.far = undefined;
    } else if (n === 3) {
      const T = this.pick(this.N.tugs), all = T.reduce((s, t) => s + t[1], 0); f.total = all; f.done = this.dealt; f.complete = this.tugs.length >= T.length && !up && !tow && (this.jets().filter(e => !e.tug).length === 0 && this.pt > 26 || this.pt > 110);
    } else { f.left = undefined; L.lift = Math.min(1, this.pt / 3); f.complete = this.pt > 12.5; }
    L.shine = this.film0 || n === 4 ? 1.9 : 1.25;          // (brighter than a lantern is, for a phone in a lit room; most of all while he is shown the whole line)
    this._ropes(); show?.layBells?.(this); if (!show) want();
  }
  _lit(p) { p.lit = true; this.lit++; this.tell.beep?.(520 + 45 * this.lit, 0.1, 0.09); if (this.lit === 1) this.tell.toast('They see that one', 'good'); }
  // the first look: five seconds from high over the north side of the valley, the whole line across the picture from its last lantern to its first, on the shaded snow; nothing of the display before it. Then he has the stick, on his way to it
  _above() { const B1 = game.boss, L = this.L; if (!B1?.glimpse || this.t > 4) return; const at1 = this.on(L.s - 800), eye = this._from(0, new THREE.Vector3()); at1.y += 95; if (B1.glimpse({ s: 5.4, eye, at: at1, fov: 47 })) { this.film0 = B1.film; this.filmT = 0; } }
  _from(k, out) { if (this.tell.narrow?.()) this.world(-10350 + 420 * k, -2060 - 110 * k, 2930, out); else this.world(-9020 + 460 * k, -4030 + 25 * k, 2420 + 20 * k, out); return out; }          // (held upright: from behind its last lantern, so that it runs up the picture)
  _pan(dt) { const f = this.film0; if (!f) return; if (game.boss.film !== f) { this.film0 = null; return; } this.filmT += dt; this._from(smooth(-0.6, 6.4, this.filmT), f.eye); }
  // the last look, while the ninth bell rings: from the saddle back down the whole line, to the monastery on its rock; they lift their lanterns
  _back() { const L = this.L, B1 = game.boss, eye = this.on(L.s + 60), to = this.on(L.s - 420); if (!B1?.glimpse) return; const dx = eye.x - to.x, dz = eye.z - to.z, l = Math.hypot(dx, dz) || 1; eye.x += -dz / l * 26; eye.z += dx / l * 26; eye.y = Math.max(eye.y, this.land(eye.x, eye.z)) + 26; to.y += 6; B1.glimpse({ s: 8.4, eye, at: to, fov: 48 }); }
  _ropes() { this.ropes.length = 0; for (const T of this.tugs) if (T.e.alive && !T.loose) for (const g of T.list) if (g.on && g.state === 'tow') this.ropes.push([T.e.pos, g.pos]); }
  // what shines: the lamps on the posts, his own at his nose, the monastery's tower where it rings, and the line itself while the country has none
  glow(S, cam, now) {
    for (let i = 0; i < this.posts.length; i++) { const p = this.posts[i]; if (!p.x || p.k <= 0) continue; _v.set(p.x + 0.25, p.y + 15.4, p.z + 0.1); const d = _v.distanceTo(cam); if (d > 9000) continue; const b = p.k * (0.86 + 0.09 * Math.sin(now * 7 + i * 2.3) + 0.05 * Math.sin(now * 19 + i)); S.add(_v, Math.max(1.3, d * 0.0035) * b, 14 * b, 8.2 * b, 3 * b, 0, 0, 0); S.add(_v, Math.max(9, d * 0.012) * b, 1.5 * b, 0.8 * b, 0.26 * b, 0, 0, 0); }
    if (!this.own1 || !this._L) return; const L = this._L; for (let i = 0; i < L.n; i += 4) { const q = L.spot(i, _o); if (!q) continue; this.world(q.x, q.z, q.y, _v); const d = _v.distanceTo(cam), k = L.lit; if (d > 9000) continue; S.add(_v, Math.max(0.6, d * 0.0042), 11 * k, 6.5 * k, 2.4 * k, 0, 0, 0); if (i % 12 === 0) S.add(_v, Math.max(14, d * 0.02), 0.9 * k, 0.5 * k, 0.17 * k, 0, 0, 0); }
  }
  points(put, n) {
    if (n <= 0) { const a = this.on(this.L.s - 500, _v); put(a.x, a.y + 25, a.z, 'The lanterns'); return; }
    for (const T of this.tolls) { this.world(T.x, T.z, T.y, _v); put(_v.x, _v.y, _v.z, 'Bell'); }
    if (n === 2) { let k = 0; for (const p of this.posts) if (!p.lit && p.x && k++ < 3) put(p.x, p.y + 17, p.z, 'Post'); } if (n === 1 && !this.tolls.length && !this.gliders.some(g => g.on && g.state === 'air')) { const a = this.on(this.L.s - 700, _v); put(a.x, a.y + 25, a.z, 'The lanterns'); }
  }
  mine(e) { return this.own.some(r => r.e === e); }
  // (over the line again, along it)
  again() { const L = this.L, a = L.at(Math.max(200, L.s - 1900), {}), b = L.at(L.s, {}); this.tell.setOff(this.goal.x + a.x + 9800, Math.max(a.y, b.y) + 620, this.goal.z + a.z + 2400, b.x - a.x, b.z - a.z); return true; }
  rows() { const out = []; if (this.down) out.push(['Gliders brought down', String(this.down), this.down * 450]); if (this.lit || this.shown) out.push(['Posts shown', String(Math.max(this.lit, this.shown)), Math.max(this.lit, this.shown) * 150]); if (this._ring8) { out.push(['Lanterns over the saddle', String(400 - 40 * this.landed), (400 - 40 * this.landed) * 5]); if (!this.hurt) out.push(['Nobody on the path fired at', 'Yes', 600]); } return [...out, ...this.mercy()]; }
  keep() { return { ...super.keep(), s: this._L?.s ?? this.s0, down: this.down, landed: this.landed, shown: Math.max(this.lit, this.shown), hurt: this.hurt }; }
  tellTest() { const l = this.gliders.filter(g => g.on).map(g => `${g.state}${g.state === 'air' ? Math.round((1 - g.u) * g.len) : ''}${g.r.hid ? '' : '*'}`).join(' '); return `wave ${this.wave} ${l} landed ${this.landed} posts ${this.lit} s ${Math.round(this._L?.s ?? 0)}`; }
  release() { for (const g of this.gliders) if (g.on) this._gone(g); for (const T of this.tugs) if (T.e.alive && T.e.tug) this.C.remove?.(T.e); for (const T of this.tugs) T.e.tug = false; super.release(); this.tugs.length = 0; this.gliders.length = 0; const L = this._L; if (L) { L.dark = 0; L.shine = 1; L.halt = false; L.out?.fill?.(0); L.gone?.(); } this._L = null; show?.hideBells?.(); }
}
const EU = new THREE.Euler(0, 0, 0, 'YXZ');
