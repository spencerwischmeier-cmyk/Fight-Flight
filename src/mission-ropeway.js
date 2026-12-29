// "The Ropeway", the forty-eighth: the shells of the great gun come over the mountain from Ironside to the yard under Underledge, in buckets as big as houses, on a rope nine kilometres long. Under the rope sit the guns that guard it, under concrete:
// nothing of his goes through that roof. What hangs over it does. So the falling bucket is the weapon: he takes it off the rope when it is where he wants it to fall. The first is easy. The next two have the ropemen's huts beside them, one short of the
// guns and one past them. Then the Stationmaster lets the rope run faster and sends the long shell across, on two grips, with what is left of Rime beside it: the fore grip whenever he can, the after one over their own yard.
// `Ropeway48` runs it; the rope itself, its buckets and how they fall are TOWNS' (src/peaks-ropeway.js), what is drawn here and nowhere else is src/bore-look.js. No page in it: it runs in Node.
import * as THREE from 'three';
import { Deep, at, p2, me, foe, clamp } from './bore-kit.js';
import { Ropeway } from './peaks-ropeway.js';

const K = at('Ironside'), FROM = K(-10540, 3140), RIDGE = K(-6000, 2600), YARD = K(-1905, 905);
// Under the rope: where the guns sit (x on the map: the rope is nowhere twice over the same one), and the ropemen's huts beside two of them
const BUNKERS = [{ x: -8500 }, { x: -7100, hut: -7430 }, { x: -4150, hut: -3800 }];
const SHOT = { easy: 175, normal: 150, hard: 125 }, SPARE = 120, LEAD = 1.3, FIRST = 3000, AGAIN = 1600;          // (metres round where a bucket lands in which a roof is broken, a hut is hit; seconds between "now" and his missile being there)
export const ROPEWAY = {
  id: 'the-ropeway', name: 'The Ropeway', place: 'Ironside to Underledge', sky: 'haze', kind: 'strike', act: 5, area: 'peaks',
  blurb: 'What hangs over their guns will fall, if somebody cuts the rope.',
  medal: { name: 'The Ropeway', text: 'Drop the long shell on the yard it was meant for.' },
  checkpoints: true,
  brief: ['a58Brief1', 'b58Brief2', 'v58Brief3'],
  expect: 'Their guns sit under concrete, right under the rope. Shoot the bucket over them, not the guns. The mark on the bucket says NOW when it will fall on them. Keep the falling ones away from the ropemen\'s huts.',
  suits: { by: 'turn', text: 'One that turns well comes round again before the next bucket does.' },
  lives: 4, par: 270, ranks: { S: 10000, A: 8600, B: 6000, easy: { S: 7750, A: 7000, B: 4600 }, hard: { S: 13500, A: 10500, B: 6500 } },
  whys: { huts: 'The ropemen\'s huts were hit twice', shells: 'Too many of the long shells reached the yard' },
  hints: { huts: 'The mark says WAIT while a hut is in the way. Let it pass over, and fire at NOW.', shells: 'Shoot the front grip early. Then stay with it, and take the other one over the yard.', down: 'Their guns only see one side of the ridge. Go round behind it while you wait.' },
  bar: 'To the yard', barOnly: true, look: 'snow',
  words: { 'A bucket': 'WAIT', 'Now': 'NOW', 'Under concrete': 'GUNS', 'The front grip': 'FRONT GRIP', 'The last grip': 'WAIT', 'Their yard': 'YARD' },
  goal: { island: 'Ironside', reach: 12000 },
  start: { at: { ...K(-10960, 3310), y: 1470, toward: K(-9400, 3130) } },          // (over the works at Ironside, right behind the rope's lower house and a little higher, the rope on his left hand: it goes up before him to the ridge, a string of beads)
  calls: { win: 'a58Win' },
  phases: [
    {
      goal: 'Drop a bucket on the guns', plan: 'Drop a bucket on the guns above Ironside', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Guns under concrete, under the rope', say: 'a58Go' },
      tips: [{ at: 8, toast: 'Shoot the bucket when it says NOW' }],
      done: { toast: 'One bucket, one battery', say: 'w58First' }, rest: 1.5,
    },
    {
      goal: 'Two more. Mind the huts', plan: 'Two more batteries. Mind the ropemen\'s huts', mood: 'boss',
      objective: { type: 'job' }, at: { ...K(-9700, 2960), y: 1830, toward: K(-7900, 2740) },
      start: { toast: 'Two batteries, one after the other', say: 'b58Huts' },
      done: { toast: 'The rope has no guns left' }, rest: 1.5,
    },
    {
      goal: 'The long shell', plan: 'Drop the long shell on their own yard', mood: 'boss',
      objective: { type: 'job' }, at: { ...K(-7300, 2660), y: 2480, toward: K(-5400, 2380) },
      start: { toast: 'The long shell, on two grips', say: 't58Long' },
      done: { toast: 'On platform two', say: 'a58Yard' }, rest: 0,
    },
    {
      goal: 'Away from the rope', plan: false, mood: null,
      objective: { type: 'job' }, at: { ...K(-3600, 2900), y: 2500, toward: K(-3000, 6500) },
    },
  ],
  plan: () => ({ centre: [4600, -1100], span: 15000, aims: ['0.1', '1.1', '2.0'], lines: [
    [{ t: 0, side: 'foe', path: [p2(FROM), p2(RIDGE), p2(YARD)], h: 150, draws: 5, units: { shape: 'cargo', n: 14, name: 'The ropeway', at: p2(FROM), to: p2(RIDGE), h: 150, loop: 40, reach: 1 }, from: 0.42, look: { at: p2(K(-7600, 2800)), d: 1.4, yaw: -30, pitch: 30 } }, { t: 0.4, side: 'goal', ring: { at: p2(K(-8500, 2909)), r: 260, name: 'Guns under concrete' } }],
    [{ t: 0.1, note: 'The ropemen\'s huts', at: p2(K(-7430, 2770)), h: 1900, look: { at: p2(K(-6000, 2600)), d: 1.2, yaw: 20, pitch: 30 } }, { t: 0.5, side: 'goal', ring: { at: p2(K(-4150, 1833)), r: 260, name: 'And here' } }],
    [{ t: 0.05, side: 'goal', ring: { at: p2(YARD), r: 320, name: 'Their yard' }, look: { at: p2(K(-2600, 1200)), d: 1.2, yaw: 40, pitch: 30 } }, { t: 0.5, ...foe('fighter', 2, 'Rime', p2(K(-1500, 700)), p2(K(-3600, 1600)), 1700) }, { t: 0.7, ...me([p2(K(-6200, 4600)), p2(K(-4200, 2300)), p2(YARD)], 1900) }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), Q = {}, GRIP = { id: 'grip', name: 'Bucket', many: 'buckets', tag: 'BUCKET', armour: 1000, score: 0, radius: 15, aim: 0, burn: 0, blast: 0.6, chain: 0, chainHit: 0 }, WAITS = { ...GRIP, tag: 'WAIT' }, READY = { ...GRIP, tag: 'NOW' };          // (the word on its box: the mark is not drawn over the box of the one he has chosen)
export class Ropeway48 extends Deep {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.gone3 = w.gone3 ?? []; this.used = w.used ?? 0; this.burnt = w.burnt ?? 0; this.wide = this.pick(SHOT); this.through1 = w.through1 ?? 0; this.sent1 = w.sent1 ?? 0; this.snapped = !!w.snapped; this.falls = []; this.held = []; this.bunkers = []; this.huts = []; this.grips = []; this.helis = []; this.look = null;
    this.mineRope = null; this._rope(); this.passT = 0;
  }
  // The rope: the country's own on the page, one of ours where there is no page (then it is ours to move)
  _rope() { const R = this.thing('ropeway'); if (R && R !== this.R) { this.R = R; this.mineRope = null; this._read(); } else if (!this.R) { this.R = this.mineRope = new Ropeway((x, z) => this.C.ground?.(this.world(x, z, 0, _u).x, _u.z) ?? 0); this._read(); } return this.R; }
  _read() { const R = this.R; this.at0 = {}; this.sAt0 = x => { let lo = 0, hi = R.length; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (R.at(m, Q).x < x) lo = m; else hi = m; } return (lo + hi) / 2; }; this.sAt = x => this.at0[x] ??= this.sAt0(x); this.told0 = R.told; R.told = (b, what) => { this.told0?.(b, what); if (what === 'land') this._land(b.x, b.y, b.z, 1, b); }; if (!this.snapped) { R.whole(); R.speed = 26; } }
  _laid() { if (this.laid) return; this.laid = true; const list = BUNKERS.map((b, i) => ({ ...b, i })).filter(b => !this.gone3.includes(b.i)), spot = x => { const p = this.R.at(this.sAt(x), Q); return { x: p.x - this.mid[0], z: p.z - this.mid[1] }; };
    this.bunkers = this.stand(list.map(b => ({ kind: 'gun', ...spot(b.x), i: b.i, sx: b.x, k: { armour: 400, name: 'Battery', radius: 26, gunRange: 1900, gunHit: this.pick({ easy: 1.5, normal: 2, hard: 2.5 }), flakRange: 2600, flakEvery: 2.6, flakHit: 5, blast: 2.4, shy: () => 0 } }))); for (const r of this.bunkers) { r.e.safe = true; r.e.maxHp = r.e.hp = 400; this.sleep(r); }
    this.huts = list.filter(b => b.hut).map(b => ({ i: b.i, ...spot(b.hut), sx: b.hut, dead: false, p: new THREE.Vector3() })); for (const h of this.huts) { this.here(h.x, h.z, 0, h.p); h.p.y = this.land(h.p.x, h.p.z); }
    this.grips = this.stand(Array.from({ length: 3 }, () => ({ kind: 'fuel', as: 'grip', x: list[0]?.x ?? 0, z: 0, y: 900, even: true, k: { ...GRIP } }))); for (const g of this.grips) { g.b = null; this.hide(g); }
    this.look = this.tell.scenery?.() && this._look(); }
  _look() { import('./bore-look.js').then(L => { if (!this.over1) { this.look = L.ropeLook(this); } }, e => console.warn('The guns under the rope did not come:', e)); return null; }
  begin(n) {
    this.pt0 = 0; this.eased = 0; this._laid(); this.todo = [];
    if (n === 0) this._wake([0]);
    if (n === 1) { this.up2 = false; this.todo = [{ t: 7, f: () => { this._near(2, 'Two helicopters, at the rope'); } }]; }
    if (n === 2) { for (const r of this.bunkers) this.hide(r, true); this.long = null; this._send(); }
    if (n === 3) this._snap();
  }
  _helis(a, b) { const p = this.here(a.x, a.z, 0, _w), q = this.here(b.x, b.z, 0, _v); return this.C.spawnHelis?.({ n: 2, x: p.x, z: p.z, path: [{ x: p.x, z: p.z }, { x: q.x, z: q.z }], high: 160, hold: 8 }) ?? []; }
  // helicopters, low over the battery that is next: what comes for him here stays by the rope
  _near(n, words) { const r = this._next(); if (!r) return; const q = this.sAt(r.sx), p = this.R.at(Math.min(this.R.length, q + 900), Q), w = this.world(p.x - p.dz * 160, p.z + p.dx * 160, 0, _w), l = this.C.spawnHelis?.({ n: this.level === 'easy' ? 1 : n, x: w.x, z: w.z, around: r.e, ring: 330, high: 85, hold: this.pick({ easy: 9, normal: 7, hard: 5 }) }) ?? []; this.helis.push(...l); this.tell.toast(words, 'bad'); }
  // the battery he is at: they come one after another, up the rope and down the other side
  _next() { let b = null; for (const r of this.bunkers) if (!r.dead && (!b || r.i < b.i)) b = r; return b; }
  // What fell on what is seen: from beside the rope, the bucket on its way down and the roof under it
  _show(b, r) { const B = this.tell.boss?.(), C = this.C; if (!B?.glimpse) return; const E = r.e.pos, q = this.R.at(this.sAt(r.sx), Q), eye = new THREE.Vector3(E.x - q.dz * 270 - q.dx * 60, 0, E.z + q.dx * 270 - q.dz * 60); eye.y = Math.max(this.land(eye.x, eye.z) + 34, E.y + 46); this.eyeAt = new THREE.Vector3().copy(E); this.film = { b, r }; this._aim(); B.glimpse({ s: 5.2, eye, at: this.eyeAt, fov: 46 }); void C; }
  _aim() { const f = this.film; if (!f) return; const E = f.r.e.pos, y = f.b.on ? f.b.y : E.y; this.eyeAt.set(E.x, E.y + clamp((y - E.y) * 0.42, 8, 90), E.z); }
  _wake(list) { for (const r of this.bunkers) if (list.includes(r.i)) this.sleep(r, false); this.on1 = list; }
  // How far a bucket goes on while it falls, and where it comes down if it is let go so many seconds from now
  _drop(s, v, wait = LEAD) { const R = this.R, p = R.at(clamp(s + v * wait, 0, R.length), Q), g = this.land(this.world(p.x, p.z, 0, _u).x, _u.z), t = Math.sqrt(Math.max(1, p.y - 17 - g) / 4.9); return s + v * (wait + t); }
  // What a bucket falling at `s` along the rope would do: 'guns', 'hut' or null
  // (whoever has been at one battery for long is let off a little: metres more)
  _ease() { return Math.min(130, Math.max(0, this.pt - (this.eased ?? 0) - 25) * 2.2); }
  _under(s) { const more = this._ease(); for (const h of this.huts) if (!h.dead && Math.abs(this.sAt(h.sx) - s) < SPARE + 25) return 'hut'; for (const r of this.bunkers) if (!r.dead && !r.sleeps && Math.abs(this.sAt(r.sx) - s) < this.wide + more - 25) return 'guns'; return null; }
  // the next bucket on its way to each battery that is awake: it gets a place in the fight, and a mark
  _hang() {
    const R = this.R, want = [], one = this._next(); for (const r of this.bunkers) if (!r.dead) { this.hide(r, r !== one); if (r === one) this.sleep(r, false); } for (const r of this.bunkers) { if (r.dead || r !== one) continue; const at1 = this.sAt(r.sx); let best = null, bd = 1e9; for (const b of R.buckets) { if (!b.on || b.side || b.falling) continue; const d = at1 + this.wide - this._drop(b.s, R.speed); if (d > (this.grips.some(g => g.b === b) ? -110 : 0) && d < 1300 && d < bd) { bd = d; best = b; } }  /* (the one he has chosen stays his a while longer: what he has sent after it does not turn to the next) */ if (best) want.push({ b: best, r }); }
    for (const g of this.grips) if (g.b && !want.some(w => w.b === g.b)) { this.hide(g); g.b = null; } for (const w of want) { let g = this.grips.find(g => g.b === w.b); if (!g) { g = this.grips.find(g => !g.b); if (!g) continue; g.b = w.b; this.hide(g, false); for (const m of this.C.missiles ?? []) if (m.alive && m.target === g.e) m.target = null; g.e.hp = g.e.maxHp = 1000; } g.r = w.r; }
    for (const g of this.grips) { const b = g.b; if (!b) continue; const e = g.e, p = this.world(b.x, b.z, b.y, _v); e.vel.set((p.x - e.pos.x) * 0, 0, 0); e.pos.set(p.x, b.y + 3, p.z); e.base = b.y - 14; e.size = 1; const was = g.now; if ((g.fallT = (g.fallT ?? 0) - 1 / 60) <= 0 || g.fb !== b) { g.fallT = 0.12; g.fb = b; g.fall = this.sAt0(R.fallAt(b.i, this._qf ??= {}).x) - b.s; } g.what = this._under(b.s + g.fall + R.now * LEAD); g.now = g.what === 'guns'; e.truce = !g.now; e.k = g.now ? READY : WAITS; if (g.now && !was) { this.tell.beep?.(880, 0.16, 0.13); if (this.t > 7) this.once('a58Now', 7, 0, 5); } if (e.hp < 980) this._cut(g); }
  }
  _cut(g) { const b = g.b, R = this.R; this.used++; b.aim = g.r; const good = g.r && this._under(this.sAt0(R.fallAt(b.i, this._qf ??= {}).x)) === 'guns'; g.b = null; this.hide(g); R.cut(b.i); if (good) this._show(b, b.aim); this.tell.boom?.(this.world(b.x, b.z, b.y, _v), 0.9, 'ropeCut'); }
  // It is down: three tons of powder, on whatever stands there. k: how much of it
  _land(x, y, z, k, b = null) {
    const p = this.world(x, z, 0, _w), C = this.C; p.y = this.land(p.x, p.z) + 4; C.groundBlast?.(p, 2.6 * k); this.tell.boom?.(p, 1, 'fuelBlast'); this.tell.boom?.(p, 0.8, 'bucketDown'); C.scars?.columns?.add?.(_v.copy(p), 0.7, 240, C.now); this.air?.breath?.(p.x, p.y, p.z, 60 * k); if (this.phase > 2) return;
    let what = false; const reach = (this.wide + this._ease()) * (k > 1 ? 1.4 : 1);          /* (whoever has been at it for long is let off a little) */
    for (const r of this.bunkers) if (!r.dead && r.e.pos.distanceTo(p) < reach + 14) { r.e.safe = false; r.e.k = { ...r.e.k, name: 'Battery' }; C._kill(r.e, 'missile'); r.dead = true; this.gone3.push(r.i); this.eased = this.pt; what = true; if (this.phase === 1 && !this.up2) { this.up2 = true; if (this.pt < 100) this.after3(6, () => { this._near(2, 'Two more, up from the yard'); this.once('w58Up', 5, 0.4, 7); }); } }
    for (const h of this.huts) if (!h.dead && this.far(h.p, p) < SPARE) { h.dead = true; this.burnt++; what = true; this.tell.toast('The ropemen\'s hut is hit', 'bad'); if (this.burnt === 1) this.once('b58Hut', 8, 0.4, 8); if (this.burnt >= 2 && this.level !== 'easy') this.facts.failed = 'huts'; }
    if (!what && b?.aim && !b.aim.dead) { const d = Math.hypot(b.aim.e.pos.x - p.x, b.aim.e.pos.z - p.z), q = this.R.at(this.sAt(b.aim.sx), Q); this.tell.toast((b.x - q.x) * (b.dx ?? 1) < 0 ? 'Too soon. The next one is coming' : 'Too late. The next one is coming', 'bad'); void d; this.once('w58Miss', 5, 0.5, 6); this.wide = Math.min(230, this.wide + 14); }
  }

  // ---- the long shell: 34 metres of it, on two grips, down the last of the rope to the yard
  _send() {
    const R = this.R; R.speed = this.pick({ easy: 30, normal: 34, hard: 38 }); this.sent1++; const s0 = this.sAt(-5000); this.long = { s: Math.max(s0, R.length - 30 - (this.sent1 > 1 ? AGAIN : FIRST)), s0: Math.max(s0, R.length - 30 - FIRST), v: R.speed, front: true, back: true, tip: 0, y: 0, fall: null, t: 0 }; this.tell.beep?.(330, 0.4, 0.12);
    for (const g of this.grips) { this.hide(g); g.b = null; } const [f, b] = this.grips; for (const g of [f, b]) { this.hide(g, false); g.e.hp = g.e.maxHp = 1000; g.e.truce = false; g.long = true; } f.e.k = { ...GRIP, name: 'Front grip', tag: 'FRONT GRIP' }; b.e.k = WAITS; this.gripF = f; this.gripB = b; b.e.safe = true;
    if (this.sent1 === 1) { this.after3(9, () => this._rime()); this.shown = 0; } else this.once('t58Again', 6, 0, 8);
  }
  // The last grip gives, but not at once: it goes on, hanging by a thread, and comes down where it was meant for (after a miss: he need not hit the moment any more, only the grip)
  _slips(L) { L.slips = true; this.hide(this.gripB); this.tell.boom?.(this.gripB.e.pos, 0.8, 'debris'); for (let i = 0; i < 8; i++) this.C._spawn?.('spark', this.gripB.e.pos, 20 * (Math.random() - 0.5), 4 + 10 * Math.random(), 20 * (Math.random() - 0.5), 0.7, 0.8, 0.2); }
  _rime() { const p = K(-1500, 700), n = this.pick({ easy: 1, normal: 1, hard: 2 }); this.rime = this.come(n, 'ace', p.x, p.z, 700, K(-4300, 1900), { hold: 7, tough: this.pick({ easy: 0.5, normal: 0.65, hard: 0.8 }) }); for (const e of this.rime) e.low = 70; for (const e of this.rime) e.name = 'Rime'; this.tell.toast('Rime, what is left of it', 'bad'); this.once('r58Back', 7, 0.4, 8); }
  _run(dt) {
    const L = this.long, R = this.R, f = this.gripF, b = this.gripB, end = R.length - 30; if (!L) return; L.t += dt;
    if (L.fall) { const q = L.fall; q.v += 9.8 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y -= q.v * dt; L.tip = Math.min(1.45, L.tip + dt * 0.5); const p = this.world(q.x, q.z, 0, _v), g = this.land(p.x, p.z); if (q.y <= g + 6) { this.long = null; const e = R.at(end, Q), yard = Math.hypot(q.x - e.x, q.z - e.z) < this.pick({ easy: 470, normal: 410, hard: 350 }); this._land(q.x, g, q.z, 1.7); if (yard) { this.yard = true; this.at1 = p.clone().setY(g); } else { this.tell.toast('Short of the yard. They send another', 'bad'); this.once('w58Short', 6, 0.6, 7); this.after3(this.pick({ easy: 9, normal: 7, hard: 5 }), () => this._send()); } } this._pose(L); return; }
    { const slow = clamp((end - 160 - L.s) / 620, 0, 1); L.v = R.speed * (L.slips ? 1 : this.sent1 > 1 ? 0.32 + 0.58 * slow : 0.42 + 0.58 * slow); } L.s += L.v * dt; L.tip += ((L.front ? 0 : 1.15 + 0.1 * Math.sin(L.t * 2.1)) - L.tip) * Math.min(1, dt * 2.2); this.sure = clamp((L.s - L.s0) / (end - L.s0), 0, 1);
    const p = R.at(L.s, Q); L.x = p.x; L.y = p.y; L.z = p.z; L.h = p.h ?? 0; const a = R.at(Math.min(R.length, L.s + 13), this._qa ??= {}), c = R.at(Math.max(0, L.s - 13), this._qc ??= {});
    if (L.front) { this.world(a.x, a.z, a.y - 2, f.e.pos); f.e.base = f.e.pos.y - 14; if (f.e.hp < 980) { L.front = false; this.hide(f); b.e.safe = false; b.e.hp = b.e.maxHp; this.tell.toast('It hangs by one grip', 'good'); this.tell.boom?.(f.e.pos, 0.8, 'debris'); this.once('w58Hangs', 7, 0.3, 6); if (this.sent1 > this.pick({ easy: 2, normal: 2, hard: 1 })) this._slips(L);          /* (on Hard there is no third) */ } }
    this.world(c.x, c.z, c.y - 2, b.e.pos); b.e.base = b.e.pos.y - 14; if (L.front) b.e.hp = b.e.maxHp;
    if (this.shown === 0) { this.shown = 1; const B = this.tell.boss?.(); if (B?.glimpse) { const h = L.h, w = this.world(L.x, L.z, L.y - 14, _v), eye = new THREE.Vector3(w.x - Math.sin(h) * 105 + Math.cos(h) * 74, w.y + 16, w.z - Math.cos(h) * 105 - Math.sin(h) * 74); eye.y = Math.max(eye.y, this.land(eye.x, eye.z) + 14); this.eyeAt = w.clone(); this.follow = true; B.glimpse({ s: 3.8, eye, at: this.eyeAt, fov: 50 }); } } if (this.follow && this.pt < 5) this.world(L.x, L.z, L.y - 16, this.eyeAt);
    const land = this._drop(L.s, L.v), was = L.now; L.now = !L.front && land > end - this.pick({ easy: 420, normal: 360, hard: 300 }) * (this.sent1 > 1 ? 2 : 1); b.e.truce = !L.now; if (!L.front) b.e.k = L.now ? READY : WAITS; if (L.slips) L.now = false; if (L.now && !was) { this.tell.beep?.(980, 0.25, 0.15); this.tell.toast('Over the yard: now', 'good'); }
    if (!L.front && (L.bare = (L.bare ?? 0) + dt) < 2.5) b.e.hp = b.e.maxHp; if (!L.front && !L.slips && b.e.hp < 980 && land < end - 300) this._slips(L);
    if (L.slips ? land > end - 200 : !L.front && b.e.hp < 980) { const v = L.v; this.hide(b); L.fall = { x: p.x, y: p.y - 14, z: p.z, v: 0, vx: (a.x - c.x) / 26 * v, vz: (a.z - c.z) / 26 * v }; this.tell.boom?.(b.e.pos, 0.9, 'debris'); this._pose(L); return; }
    if (L.s >= end) { this.long = null; this.hide(f); this.hide(b); this.through1++; this.sure = null; if (this.through1 >= this.pick({ easy: 4, normal: 3, hard: 2 })) { this.facts.failed = 'shells'; return; } this.tell.toast('One is in their yard. Not another', 'bad'); this.once('t58In', 7, 0.3, 8); this.after3(4, () => this._send()); return; }
    this._pose(L);
  }
  _pose(L) { this.look?.shell?.(L); }

  // ---- the end: the rope tears under all that, and everything on it comes down, one after another, back up the mountain
  _snap() { if (this.snapped) return; this.snapped = true; const R = this.R; R.snap(R.length - 200); for (const g of this.grips) this.hide(g); this.tell.boom?.(this.C.player.pos, 1, 'glacierFall'); this.sure = null; for (const e of this.C.enemies) if (e.alive && !e.site && !e.ship) this.home(e, e.pos.x - this.C.player.pos.x || 1, e.pos.z - this.C.player.pos.z);
    const y = this.here(YARD.x, YARD.z, 0, _v), B = this.tell.boss?.(); if (B?.glimpse && this.at1) { const eye = this.here(YARD.x + 900, YARD.z + 700, 0, new THREE.Vector3()); eye.y = Math.max(this.land(eye.x, eye.z) + 90, this.land(y.x, y.z) + 330); B.glimpse({ s: 5, eye, at: this.at1.clone().setY(this.at1.y + 130), fov: 56 }); }
    let k = 0; for (let s = R.length - 200; s > R.length - 5200; s -= 620) { const p = R.at(s, {}); this.after3(0.7 + 0.55 * k++, () => { const q = this.world(p.x, p.z, 0, _v); q.y = this.land(q.x, q.z) + 3; this.C.groundBlast?.(q, 1.5 + Math.random()); this.tell.boom?.(q, 0.6, 'boomFar'); }); } }

  step(dt, n) {
    const f = this.facts, R = this._rope(); if (this.mineRope) R.step?.(dt);
    for (let i = this.todo.length - 1; i >= 0; i--) if (this.pt > this.todo[i].t) this.todo.splice(i, 1)[0].f();
    for (const r of this.bunkers) if (!r.dead) { r.e.hp = r.e.maxHp; }
    if (n < 2) {
      if (this.pt - this.eased > 30) for (const e of this.helis) if (e.alive) e.hp = Math.min(e.hp, e.maxHp * 0.2);          // (whoever is long at one battery: the helicopters over it fall at the next hit)
      this._hang(); const mineB = this.bunkers.filter(r => (n === 0 ? r.i === 0 : r.i > 0)); let left = 0; for (const r of mineB) if (!r.dead) left++; f.total = n === 0 ? 1 : 2; f.done = f.total - left; f.complete = this.pt > 2 && !left;
      if (n === 0 && this.pt > 16) this.once('v58Roof', 5, 0, 8); if (n === 0 && this.pt > 45) this.once('b58Next', 5, 0, 8); this._aim(); if (n === 1 && this.pt > 14) this.once('t58Trade', 5, 0, 9); if (n === 1 && f.done === 1) this.once('v58Count', 5, 1.2, 8);
    } else if (n === 2) { this._run(dt); f.total = 1; f.done = this.yard ? 1 : 0; f.complete = !!this.yard; if (this.pt > 12) this.once('b58Grips', 7, 0, 7); if (this.long && this.long.front && this.pt > 26) this.once('w58Front', 6, 0, 6); if (this.rime && this.up(this.rime) === 0) this.once('r58Out', 6, 0.5, 8); }
    else { f.left = Math.max(0, 16 - this.pt); f.complete = this.pt > 16; if (this.pt > 4.5) this.once('b58Quiet', 6, 0, 8); if (this.pt > 10) this.once('t58Late', 5, 0, 8); }
    if (!this.look && this.tell.scenery?.()?.ropeway && (this.lookT = (this.lookT ?? 0) - dt) <= 0) { this.lookT = 2; this._look(); } this.look?.step?.(dt);
  }
  // a lamp under every bucket, seen from five kilometres: red, and white under the one that would fall on them now; and the huts' windows
  glow(S1, cam) {
    const now = this.grips.find(g => g.b && g.now)?.b; for (const b of this.R.buckets) { if (!b.on || b.falling && b.y < 0) continue; this.world(b.x, b.z, b.y - 9, _u); const d = _u.distanceTo(cam); if (d > 6000) continue; const z = Math.max(1.8, d * 0.0052), on = b === now; if (on) { S1.add(_u, z * 3.2, 1.6, 2.2, 1.5, 0, 0, 0); S1.add(_u, z * 1.2, 22, 30, 21, 0, 0, 0); } else if (!b.side) { S1.add(_u, z * 2.4, 1.5, 0.05, 0.03, 0, 0, 0); S1.add(_u, z, 17, 1.0, 0.5, 0, 0, 0); } }
    for (const h of this.huts) if (!h.dead) { _u.copy(h.p); _u.y += 9; const d = _u.distanceTo(cam); if (d < 4000) S1.add(_u, Math.max(2.4, d * 0.0045), 9, 5.4, 2, 0, 0, 0); }
  }
  points(put, n) {
    // (two at the most: the one bucket that matters now, and what lies under it)
    if (n < 2) { const r = this._next(); for (const g of this.grips) if (g.b && !this.boxed(g.e)) { put(g.e.pos.x, g.e.pos.y, g.e.pos.z, g.now ? 'Now' : 'A bucket'); break; } if (r) put(r.e.pos.x, r.e.pos.y + 14, r.e.pos.z, 'Under concrete'); return; }
    if (n === 2) { const L = this.long; if (L && !L.fall && !L.slips) { const g = L.front ? this.gripF : this.gripB; if (!this.boxed(g.e)) put(g.e.pos.x, g.e.pos.y, g.e.pos.z, L.front ? 'The front grip' : L.now ? 'Now' : 'The last grip'); } const y = this.here(YARD.x, YARD.z, 0, _w); put(y.x, this.land(y.x, y.z) + 20, y.z, 'Their yard'); }
  }
  mine(e) { return this.own.some(r => r.e === e); }
  rows() { const out = []; if (this.gone3.length) out.push(['Batteries under the rope', String(this.gone3.length), this.gone3.length * 700]); if (this.yard || this.snapped) out.push(['The long shell', 'In their yard', 1500]); const over = this.used - this.gone3.length; if (this.snapped && over <= 2) out.push(['Buckets used', String(this.used), 900 - 300 * Math.max(0, over)]); if (this.huts.length || this.burnt) out.push(['The ropemen', this.burnt ? `${this.burnt} hut${this.burnt > 1 ? 's' : ''} hit` : 'Safe', this.burnt ? -900 * this.burnt : 600]); return [...out, ...this.mercy()]; }
  keep() { return { ...super.keep(), gone3: [...this.gone3], used: this.used, burnt: this.burnt, through1: 0, sent1: 0, snapped: this.snapped }; }
  again() { const p = this.m.phases[Math.max(0, this.phase)]?.at; if (!p) return false; this.tell.setOff(this.goal.x + p.x, p.y, this.goal.z + p.z, p.toward.x - p.x, p.toward.z - p.z); return true; }
  tellTest() { const L = this.long, g = this.grips?.find(g => g.b); return `${L ? `long s ${Math.round(L.s)} of ${Math.round(this.R.length)} ${L.front ? 'two' : 'one'} ${L.now ? 'NOW' : ''}` : g ? `bucket ${Math.round(g.b.s)} ${g.what ?? '-'}` : ''} used ${this.used}`; }
  release() { for (const r of this.own) r.e.truce = false; super.release(); this.over1 = true; const R = this.R; if (R) { R.told = this.told0 ?? null; R.speed = R.fast; if (this.snapped || this.used) R.whole(); } this.look?.remove?.(); this.look = null; }
}
