// "Cutgrass", the thirty-third: an airstrip under nets that nobody has ever found from above, in warm rain. It opens its nets when one of theirs comes home; so one of theirs has to show the way. He follows a
// transport over the forest: not too near, not in front of its wings, and not lost in the rain. Every so often it leans over and looks behind it: then he goes down on to the trees until it has looked.
// It lands, the nets are drawn back, and for forty seconds everything that was hidden lies open. Then they close; but whoever wants to take off against him has to have them open again.
// `Grass` runs it; the strip, its nets and what stands beside it are RIVER's (src/areas/delta-things-camp.js), the numbers in delta-things-plan.js. No page in it: it runs in Node.
import * as THREE from 'three';
import { Reed, at, me, foe, p2, Road, clamp, turned } from './mission-delta.js';
import { STRIP } from './areas/delta-things-plan.js';
import { SITES } from './weapon-data.js';

const G = at('Cutgrass'), xz = (x, z) => p2(G(x, z)), end = q => xz(q.x, q.z), spot = (u, v) => { const c = Math.cos(STRIP.a), s = Math.sin(STRIP.a); return xz(STRIP.x + u * c - v * s, STRIP.z + u * s + v * c); };
// the way it comes: over the forest from the west, round by the East Mouth, and in from the south
const WAY = [xz(-4900, 6700), xz(-1500, 9900), xz(2200, 11600), xz(5600, 9600), xz(8000, 6500), xz(10600, 7100), xz(12200, 9500), xz(13500, 9300), spot(2500, 0), spot(760, 0)];
export const CUTGRASS = {
  id: 'cutgrass', name: 'Cutgrass', place: 'Cutgrass', sky: 'rain', hour: 'Warm rain', kind: 'chase', act: 4, area: 'delta',
  blurb: 'An airstrip that opens its nets for forty seconds.',
  medal: { name: 'Cutgrass', text: 'Find the strip under the nets, and burn what is there.' },
  checkpoints: true,
  brief: ['a43Brief1', 'v43Brief2', 's43Brief3'],
  expect: 'Stay well behind the transport and do not shoot at it. When it leans over it looks back: go down on to the trees. It shows you the strip. Hit what lies under the nets while they are open.',
  suits: { by: 'missiles', text: 'One with many missiles: a dozen things lie there, and the nets do not stay open.' },
  lives: 4, par: 270, ranks: { S: 9000, A: 8000, B: 6400, easy: { S: 7300, A: 6500, B: 5200 }, hard: { S: 10800, A: 9200, B: 7000 } }, worth: {},
  whys: { guide: 'The transport never got there', warned: 'It saw you, and turned back for good' },
  hints: { guide: 'It has to land. Keep your missiles for what it shows you.', warned: 'Farther back, a little to one side, and down on the trees whenever it leans over.', down: 'Between two openings of the nets see to the fighters.' },
  bar: 'It has not seen you', barOnly: true,
  goal: { island: 'Cutgrass', reach: 2600 },
  start: { at: { x: WAY[0][0] - 2100, y: 330, z: WAY[0][1] + 700, toward: { x: WAY[0][0], z: WAY[0][1] } } },
  guide: { speed: 218, high: 300, near: { easy: 520, normal: 640, hard: 760 }, far: 3300, low: { easy: 245, normal: 210, hard: 180 }, every: [13, 19], look: 5.6, sees: { easy: 3.6, normal: 2.9, hard: 2.6 }, turns: { easy: 4, normal: 3, hard: 3 } },
  nets: { first: { easy: 46, normal: 44, hard: 36 }, again: { easy: 32, normal: 29, hard: 25 }, wait: { easy: 13, normal: 15, hard: 17 }, need: { easy: 9, normal: 9, hard: 9 }, burn: 6 },
  calls: { win: 'a43Win' },
  phases: [
    {
      goal: 'Follow the transport', plan: 'Follow the transport, and do not be seen', mood: 'low',
      objective: { type: 'job' },
      start: { toast: 'Stay behind it. Do not shoot', say: 'a43Go' },
      tips: [{ at: 7, say: 'v43Look' }],
      done: { toast: 'The nets are opening', say: 'a43Open' }, rest: 0,
    },
    {
      goal: 'Hit it while it is open', plan: 'Hit what lies under the nets', mood: 'boss',
      objective: { type: 'job' }, at: { ...G(14100, 8900), y: 420, toward: G(12600, 5200) },
      done: { toast: 'The nets are closing' }, rest: 0,
    },
    {
      goal: 'They have to open again', plan: 'Whoever takes off has to open them again', mood: 'boss',
      objective: { type: 'job' }, at: { ...G(9900, 7300), y: 700, toward: G(12600, 5200) },
      start: { toast: 'Closed. Wait for them to come out', say: 'v43Out' },
    },
  ],
  plan: () => ({ centre: [-5200, 2300], span: 22500, aims: ['The transport', 'Under the nets', 'Whoever comes out'], lines: [
    [{ t: 0, side: 'goal', ring: { at: [0, 0], r: 1500, name: 'Somewhere here' }, look: { at: [0, 0], d: 1.5, yaw: -20, pitch: 36 } }],
    [{ t: 0.05, ...foe('transport', 1, 'The transport', WAY[0], WAY[1], 320, {}), path: WAY, draws: 6, look: { at: xz(3000, 8800), d: 2, yaw: 26, pitch: 38 } }],
    [{ t: 0.1, ...me([[WAY[0][0] - 2100, WAY[0][1] + 700], WAY[0], WAY[1], WAY[2]], 320), look: { at: xz(-1500, 9500), d: 1.5, yaw: 50 } }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), HANGAR = { ...SITES.fuel, id: 'hangar', name: 'Hangar', many: 'hangars', tag: 'HANGAR', armour: 110, score: 300, radius: 24, aim: 6, burn: 26, blast: 2, chain: 0, chainHit: 0 }, FUEL = { ...SITES.fuel, chain: 95, chainHit: 60 };
export class Grass extends Reed {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.K = this.m.guide; this.N = this.m.nets; this.need = this.pick(this.N.need); this.road = new Road(WAY); this.s = 0; this.seen = 0; this.turnsLeft = this.pick(this.K.turns) - (w.spotted ?? 0); this.spotted = w.spotted ?? 0; this.look = 0; this.lookT = 11; this.open = 0; this.hit = w.hit ?? 0; this.gone = w.gone ?? []; this.left0 = 0; this.fly = (C, e, dt) => this._fly(e, dt); this.roll = (C, e, dt) => this._roll(e, dt); this.word = 'It has not seen you'; this.sorties = 0; this.up1 = [];
  }
  begin(n, run) {
    if (n === 1 && run?._from?.phase === 2 && !this.sites) return;          // (taken up again at the third part: the second is not begun for that one moment, or its nets would lie open)
    if (n === 0) this._send(0); if (n === 1) { if (!this.guide?.alive) this._send(this.road.length - 3000); this._put(); this._open(this.pick(this.N.first)); this.once('h43Close', 5, 24, 40); }
    if (n === 2) { this._put(); this.wait = 9; }
    this.sure = n === 0 ? 0 : null;
  }
  _send(s) {
    const p = this.road.at(s), e = this.come(1, 'heavy', p.x, p.z, this.K.high, { x: this.road.at(s + 500, {}).x, z: this.road.at(s + 500, {}).z }, { hold: 999 })[0]; if (!e) return; this.s = s; this.guide = e; e.k = this._k ??= { ...e.k, name: 'The transport', tag: 'TRANSPORT', own: this.fly, evade: false, flareAt: 0, shy: (C, x) => { if (this.phase > 0) return 1; if (C.target === x && C.now > (this.shyT ?? 9) && (this.shyN = (this.shyN ?? 0) + 1) < 3) { this.shyT = C.now + 30; this.tell.toast('Not that one: it shows you the way', 'info'); } return 0; } };
    e.truce = this.phase < 1; e.hp = e.maxHp = 190; e.h = p.h; e.stage = 'way'; e.speed = this.K.speed; e.score = 0;
  }
  // What it does: along its way over the forest; leaning over to look behind it; down on to the strip, along it, and still
  _fly(e, dt) {
    const C = this.C, P = C.player, K = this.K; e.dist = e.pos.distanceTo(P.pos); e.state = 'transit'; const last = this.road.length; let p = this.road.at(Math.min(last, this.s + 1), this._p ??= {}), v = K.speed;
    if (e.stage === 'way') {
      this.s += K.speed * (this.circle > 0 ? 0 : 1) * dt; if (this.circle > 0) { this.circle -= dt; e.h += dt * 0.62; v = K.speed * 0.8; _v.set(-Math.sin(e.h) * v, 0, -Math.cos(e.h) * v); e.pos.addScaledVector(_v, dt); e.bank += (-0.7 - e.bank) * Math.min(1, dt * 2); e.fwd.set(-Math.sin(e.h), 0, -Math.cos(e.h)); e.vel.copy(_v); C._pose?.(e); C._wear?.(e); if (this.circle <= 0) this.join = 6; return; }
      this.here(p.x, p.z, 0, _v); const down = clamp((last - this.s) / 2600, 0, 1), g = this.land(_v.x, _v.z), g2 = this.land(_v.x + e.fwd.x * 500, _v.z + e.fwd.z * 500); this.floor = this.floor == null ? Math.max(g, g2) : this.floor + clamp(Math.max(g, g2) - this.floor, -14 * dt, 22 * dt); _v.y = down < 1 ? this.strip() + 8 + (this.floor + K.high - this.strip()) * down * down * (3 - 2 * down) : this.floor + K.high;
      const turn = turned(p.h - e.h); e.h += clamp(turn, -0.32 * dt, 0.32 * dt); const lag = this.join > 0 ? (this.join -= dt, 1.4) : 9; _w.copy(_v).sub(e.pos); if (_w.lengthSq() > 9e4 || lag < 9) e.pos.addScaledVector(_w, Math.min(1, dt * lag * 0.35)); else e.pos.copy(_v); e.fwd.set(-Math.sin(e.h), down < 1 && down > 0.05 ? -0.07 : 0, -Math.cos(e.h)).normalize(); e.vel.copy(e.fwd).multiplyScalar(v);
      const lean = this.look > 0 ? 0.62 * Math.sin((K.look - this.look) / K.look * Math.PI * 2) : 0; e.bank += (clamp(-turn * 2, -0.6, 0.6) + lean - e.bank) * Math.min(1, dt * 3.5); C._pose?.(e); C._wear?.(e); if (this.s >= last) { e.stage = 'roll'; e.v = 120; }
    } else if (e.stage === 'roll') {
      e.v = Math.max(0, e.v - 11 * dt); const u = Math.min(760, 760 - (this.ran = (this.ran ?? 0) + e.v * dt)), q = spot(u, 0); this.here(q[0], q[1], 0, _v); _v.y = this.land(_v.x, _v.z) + 5; e.pos.copy(_v); e.h = STRIP.h + Math.PI; e.fwd.set(-Math.sin(e.h), 0, -Math.cos(e.h)); e.vel.copy(e.fwd).multiplyScalar(e.v); e.speed = e.v; e.bank *= 0.9; C._pose?.(e); if (e.v <= 0) { e.stage = 'still'; e.truce = false; }
    } else { e.speed = 0; e.vel.set(0, 0, 0); C._pose?.(e); }
  }
  strip() { const q = this.here(0, 0, 0, _w); return this.y0 ??= this.land(q.x, q.z); }
  // Does it see him? Too near; before its wings; or behind it, when it leans over to look, unless he is down on the trees
  _watched(dt) {
    const e = this.guide, P = this.C.player, K = this.K; if (!e?.alive || P.dead || this.circle > 0) { this.seen = Math.max(0, this.seen - dt / 5); return; }
    const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1, ahead = (dx * e.fwd.x + dz * e.fwd.z) / d, up = P.pos.y - this.land(P.pos.x, P.pos.z); let w = 0, why = '';
    if (d < this.pick(K.near)) { w = 1.1; why = 'Too near'; if (!(this.peace > 0) && this.seen > 0.2) this.once('a43Near', 7, 0, 5); } else if (ahead > 0.1 && d < 2600) { w = 0.9; why = 'Not in front of it'; } else if (this.look > 0 && this.look < K.look - 1.9 && d < K.far && up > this.pick(K.low)) { w = 1; why = 'It sees you: get down'; }
    if ((this.peace = (this.peace ?? 6) - dt) > 0) { w = 0; why = ''; } if (w) this.seen += dt * w / this.pick(K.sees); else this.seen = Math.max(0, this.seen - dt / 6); this.word = why || (this.look > 0 ? 'It looks back' : d > K.far ? 'You are losing it' : 'It has not seen you'); this.high = !!why;
    if ((this.lookT -= dt) <= 0 && this.look <= 0 && this.s < this.road.length - 4200) { this.look = K.look; this.lookT = K.every[0] + Math.random() * (K.every[1] - K.every[0]); if ((this.looks = (this.looks ?? 0) + 1) <= 3) this.tell.toast('It leans over: down to the trees', 'bad'); this.tell.beep?.(430, 0.12, 0.12); } if (this.look > 0) this.look -= dt;
    if (d > K.far) { if (!this.lostT) { this.lostT = 1; this.once('v43Lost', 5, 0, 8); } } else this.lostT = 0;
    if (this.seen < 1) return; this.seen = 0; this.spotted++; this.turnsLeft--; if (this.turnsLeft <= 0) { this.facts.failed = 'warned'; return; } this.circle = 9; this.peace = 19; this.look = 0; this.lookT = 21; this.tell.toast('It saw something: it goes round once', 'bad'); this.once('v43Saw', 7, 0.3, 8);
  }
  // ---- the strip
  _put() {
    if (this.sites?.length) return; const S = STRIP, list = [...S.fuel.map(p => ['fuel', p, FUEL]), ...S.hangars.slice(0, 5).map(p => ['fuel', p, HANGAR]), ...S.guns.slice(1, 4).map(p => ['gun', p, SITES.gun])], put = this.C.spawnSites?.(list.map(([kind, p]) => { const q = this.here(...end(p)); return { kind, x: q.x, z: q.z, heading: STRIP.h * 180 / Math.PI, calm: false }; })) ?? [];
    this.sites = put.map((e, i) => { const K = list[i][2]; e.k = K; e.kind = K.id; e.hp = e.maxHp = Math.round(K.armour * (this.C.level.armour ?? 1)); e.score = K.score; const s = { e, i, K, dead: this.gone.includes(i), hp: e.hp, out: false }; if (s.dead) this.C.remove?.(e); return s; }); this.total = this.sites.length; for (const s of this.sites) this._hide(s, true);
  }
  _hide(s, on) { if (s.dead || s.out === on) return; const C = this.C, e = s.e; s.out = on; if (on) { s.hp = e.hp; e.alive = false; e.on = false; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } } else { e.alive = true; e.hp = s.hp; e.hot = true; } }
  _open(secs) { this.open = Math.max(this.open, secs); this.thing('cutgrass')?.open?.(1); this.thing('cutgrass')?.lamps?.(1); this.bare = 0; }
  // They come out: two at a time along the strip from its northern end, and are fighters like any other as soon as they are off the ground
  _scramble() {
    this.sorties++; const p = spot(-700, 0), q = spot(700, 0), list = this.come(2, 'fighter', p[0], p[1], 6, { x: q[0], z: q[1] }, { hold: 6 }); list.forEach((e, i) => { e.kWas = e.k; e.k = { ...e.k, own: this.roll }; e.run = -60 - i * 210; e.v = 6; e.lane = i ? 7 : -7; this.up1.push(e); this._roll(e, 0); });
    this.tell.toast(this.sorties === 1 ? 'Nets open: fighters coming out' : 'Nets open again', 'good'); if (this.sorties === 1) this.once('a43Again', 6, 0.4, 7);
  }
  _roll(e, dt) {
    const C = this.C; e.dist = e.pos.distanceTo(C.player.pos); e.state = 'transit'; if (e.run >= 0) e.v = Math.min(210, e.v + 34 * dt); e.run += Math.max(e.v, 12) * dt; const u = Math.max(0, e.run) - 700, p = spot(u, e.lane), up = Math.max(0, e.run - 780); this.here(p[0], p[1], 0, _v); _v.y = this.strip() + 3.5 + up * up * 0.0003; e.vel.copy(_v).sub(e.pos).multiplyScalar(dt ? 1 / dt : 0); if (!dt) e.vel.set(0, 0, 0); e.pos.copy(_v); const h = STRIP.h; e.fwd.set(-Math.sin(h), Math.min(0.3, up * 0.0006), -Math.cos(h)).normalize(); if (e.fwd.x * Math.cos(STRIP.a) + e.fwd.z * Math.sin(STRIP.a) < 0) { e.fwd.x *= -1; e.fwd.z *= -1; } e.speed = Math.max(60, e.v); e.bank = 0; C._pose?.(e); C._wear?.(e);
    if (e.run > 1700) { e.k = e.kWas; e.kWas = null; e.vel.copy(e.fwd).multiplyScalar(e.speed); e.cooldown = 4 + 3 * Math.random(); }
  }
  step(dt, n) {
    const f = this.facts, e = this.guide;
    if (n === 0) {
      if (!e) { f.failed = 'guide'; return; } if (!e.alive) { f.failed = 'guide'; return; } this._watched(dt); this.sure = clamp(this.seen, 0, 1); if (f.failed) return; f.far = Math.max(0, this.road.length - this.s - 3000); f.complete = this.s > this.road.length - 3000; if (this.s > this.road.length * 0.45) this.once('s43Rain', 5, 0, 9); if (this.s > this.road.length - 6500) this.once('v43Field', 6, 0, 8); return;
    }
    this.word = null; this.high = false; const T = this.sites ?? []; let done = this.gone.length; for (const s of T) if (!s.dead && !s.out && !s.e.alive) { s.dead = true; this.gone.push(s.i); this.hit++; done++; if (this.hit === 3) this.once('h43Dry', 6, 0.6, 9); if (this.hit === this.N.burn) this._burn(); }
    if (e && !e.alive && !this.gotGuide) { this.gotGuide = true; this.tell.toast('The transport as well', 'good'); }
    const burnt = this.gone.length >= this.N.burn; this.bare = (this.bare ?? 0) + dt; if (this.open > 0 || burnt) { this.open -= dt; if (this.bare > 2.2) for (const s of T) this._hide(s, false); } else if (!this.shut) { this.shut = true; for (const s of T) this._hide(s, true); this.thing('cutgrass')?.open?.(0); this.thing('cutgrass')?.lamps?.(0); } if (this.open > 0) this.shut = false;
    const jets = this.up1.filter(x => x.alive).length; f.total = this.need; f.done = Math.min(this.need, done); const enough = done >= this.need;
    if (n === 1) { f.left = this.open > 0 ? this.open : 0; f.complete = this.open <= 0 && !burnt || enough || (burnt && this.open <= 0); if (this.open < 12 && this.open > 0) this.once('a43Soon', 6, 0, 5); return; }
    f.left = !burnt && this.open > 0 ? this.open : undefined; if (enough && !this.sorties) this.wait = Math.min(this.wait, 4);          // (whoever has burnt it all at the first opening still meets the two who get out of it)
    if ((!enough && this.open <= 0 || !this.sorties && enough) && this.sorties < 4 && (this.wait -= dt) <= 0) { this.wait = this.pick(this.N.wait); if (jets < this.pick({ easy: 2, normal: 2, hard: 1 })) this._scramble(); else { this.sorties++; this.tell.toast('Nets open: one wants to land', 'good'); } this._open(this.pick(this.N.again)); }          // (never more than three of them in the air)
    if (!enough && this.sorties >= 4 && this.open <= 0 && !burnt) this._open(20);          // (nobody is left waiting before shut nets)
    f.complete = enough && this.sorties > 0 && !this.up1.some(x => x.alive) && this.pt > 2; if (enough && jets) this.once('a43Sky', 6, 0.4, 7);
  }
  // The nets themselves burn: there is nothing left to draw over it
  _burn() { this.thing('cutgrass')?.open?.(1); const F = this.thing('fires'); this.fires = [-420, -120, 210, 520].map(u => { const p = spot(u, u % 40 ? 26 : -26), f = F?.put?.({ x: p[0] + this.mid[0], z: p[1] + this.mid[1], y: this.strip() + 4, wide: 34, high: 24, smoke: 1 }) ?? null; if (f) f.k = 1; const q = this.here(p[0], p[1], 0, _v); q.y = this.strip() + 3; this.C.scars?.columns?.add?.(q, 0.7, 500); return f; }); this.tell.toast('The nets are burning: they stay open', 'good'); this.once('w43Burn', 6, 0.5, 7); }
  points(put, n) { const e = this.guide; if (n <= 0) { if (e?.alive && this.far(e.pos) > 2200) put(e.pos.x, e.pos.y, e.pos.z, 'The transport'); return; } const p = this.here(0, 0); if (this.far(p) > 1500 || this.shut) put(p.x, this.strip() + 20, p.z, 'Cutgrass'); }
  rows() { return [['Not seen on the way', this.spotted ? `${this.spotted} times seen` : 'Never seen', this.spotted ? Math.max(0, 600 - 300 * this.spotted) : 1500], ['Under the nets', `${this.gone.length} of ${this.total ?? 11}`, this.gone.length * 380], ...(this.gotGuide ? [['The transport', 'Burnt', 400]] : [])]; }
  mine(e) { return e === this.guide; }
  keep() { return { ...super.keep(), spotted: this.spotted, hit: this.hit, gone: [...this.gone] }; }
  tellTest() { const e = this.guide; return `way ${Math.round(this.s)}/${Math.round(this.road.length)} guide ${e?.alive ? Math.round(e.pos.distanceTo(this.C.player.pos)) : '-'} ${e?.stage} ${this.word} ${this.seen.toFixed(2)} open ${Math.round(this.open)} hit ${this.gone.length} sorties ${this.sorties}`; }
  release() { super.release(); for (const s of this.sites ?? []) if (!s.dead) { s.e.alive = true; this.C.remove?.(s.e); } if (this.guide?.alive) this.C.remove?.(this.guide); const S = this.thing('cutgrass'), F = this.thing('fires'); S?.open?.(0); S?.lamps?.(0); for (const f of this.fires ?? []) if (f) F?.drop?.(f); }
}
