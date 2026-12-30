// "Follow My Lights", the fifty-fourth: noon over Greyling, and it's black as night. Ash comes down like dirty snow; nine hundred people who once said no to money have to go now, in three flying boats that can't see a thing. So they
// follow his lamps, wherever he goes: he picks the way between the walls of ash, from one lantern on the water to the next (Greyling's fishermen went out ahead and lie in the gaps), not too fast, or they lose him; not through the thick of it, or
// their engines choke. Theirs come for the lamps too: while he's off after them the boats hold their heading, but only so long. Then the lightning puts out the third one's instruments, and he goes into the ash to find her by her flares. And at
// the end they come out of the black wall into a blue noon, all at once.   `FollowLights` runs it. No page in it: it runs in Node.
import * as THREE from 'three';
import { Holm, at, p2, me, pal, foe, clamp, rnd, smooth } from './mission-holm.js';

const G = at('Greyling');
// The country of this mission: metres across the walls (c, to the south-south-east) and along them, the way the wind goes (w), from where the boats lie before the mole. Every wall lies along the wind and has one gap
const H0 = [-12042, 13107], W = [0.929, -0.370], C1 = [0.370, 0.929];
export const cw = (c, w) => [H0[0] + C1[0] * c + W[0] * w, H0[1] + C1[1] * c + W[1] * w];
export const GAPS = [[1800, 350], [4400, 3300], [6400, 3900], [8300, 7300], [10100, 7900]];          // the gap of each wall
const OUT = [12800, 9100], WALL = { long: 4300, high: 900, wide: 520 }, LID = [640, 860];          // the lid: over it there's nothing but ash
const NAMES = ['Drover One', 'Drover Two', 'Drover Three'], BACK = [430, 760, 1090];
const g2 = ([x, z]) => G(x, z), gap = (i, y) => { const [x, z] = cw(...GAPS[i]); return G(x, z, y); };

export const FOLLOWLIGHTS = {
  id: 'follow-my-lights', name: 'Follow My Lights', place: 'Greyling', sky: 'ashfall', hour: 'Noon, black as night', kind: 'escort', act: 6, area: 'fire',
  blurb: 'Three flying boats that can\'t see a thing, and your lights.',
  medal: { name: 'Follow My Lights', text: 'Lead Greyling\'s people out of the ash.' },
  checkpoints: true,
  brief: ['a64Brief1', 'd64Brief2', 'a64Brief3'],
  expect: 'Stay in front of the flying boats and don\'t rush. There\'s a lantern in every gap. If you leave them, they\'ll hold their heading for a few seconds. After that they\'re blind.',
  suits: { by: 'turn', text: 'One that likes to go slow. They\'re not in a hurry.' },
  lives: 4, par: 250, ranks: { S: 9200, A: 7800, B: 5600, easy: { S: 7000, A: 6000, B: 4400 }, hard: { S: 10200, A: 8600, B: 6200 } },
  hints: { down: 'Stay out of the thick ash, and under two thousand feet.', boats: 'Ease off. If they lose your lights, turn around and get back in front of them.' },
  whys: { boats: 'Too many of the flying boats went down' },
  goal: { island: 'Greyling', reach: 9000 },
  start: { at: { ...G(-13250, 8300), y: 640, toward: G(-12000, 13600) } },
  ship: { ...g2(cw(12300, 10900)), toward: g2(cw(13800, 14000)), speed: 5 },
  bear: { easy: 760, normal: 740, hard: 640 },          // (what a flying boat takes)
  calls: { win: 'd64Win' },
  phases: [
    {
      goal: 'Get in front of them', plan: 'Get in front of the flying boats with your lights on', mood: 'ashes',
      objective: { type: 'job' }, start: { toast: 'They follow your lights', say: 'a64Go' }, done: { toast: 'They see you. Nice and easy' }, rest: 0.1,
    },
    {
      goal: 'Lead them through the gaps', plan: 'Lead them from lantern to lantern, not too fast', mood: 'ashes',
      objective: { type: 'job' }, at: { ...gap(0, 260), toward: gap(1) },
      done: { toast: 'Two walls behind you' }, rest: 0.1,
    },
    {
      goal: 'Keep them off the boats', plan: 'Keep the fighters off them, and don\'t leave them alone for long', mood: 'boss',
      objective: { type: 'job' }, at: { ...gap(1, 280), toward: gap(2) },
      start: { toast: 'Fighters: they\'re after the lights' }, done: { toast: 'That\'s all of them' }, rest: 0.1,
    },
    {
      goal: 'Find Drover Three', plan: 'Find the one that got lost: look for her flares', mood: 'low',
      objective: { type: 'job' }, at: { ...gap(2, 280), toward: gap(3) },
      done: { toast: 'Three again' }, rest: 0.1,
    },
    {
      goal: 'Get them out of here', plan: 'Lead them out into the light', mood: 'ashes',
      objective: { type: 'job' }, at: { ...gap(3, 280), toward: gap(4) },
      start: { toast: 'Two more walls' }, rest: 0,
    },
    {
      goal: 'Out into the light', plan: false, mood: 'home', sky: 'noon',
      objective: { type: 'job' }, at: { ...G(...cw(10500, 8000), 260), toward: g2(cw(...OUT)) }, rest: 1.5,
    },
  ],
  plan: () => ({ centre: p2(g2(cw(6300, 5600))), span: 19500, aims: ['0.0', '0.1', '1.0', '1.1', '2.0'], lines: [
    [{ t: 0, side: 'friend', ring: { at: p2(G(-12155, 12703)), r: 700, name: 'Greyling' }, look: { at: p2(G(-12155, 12703)), d: 1.0, yaw: -18, pitch: 30 } }, { t: 0.4, ...pal('transport', 3, 'Drover', p2(g2(cw(0, 0))), p2(gap(0)), 500) }],
    [{ t: 0, ...me([p2(g2(cw(0, 0))), ...GAPS.map((q, i) => p2(gap(i))), p2(g2(cw(...OUT)))], 500), look: { at: p2(g2(cw(5200, 3600))), d: 1.7, yaw: 10, pitch: 40 } }, { t: 0.5, side: 'foe', ring: { at: p2(g2(cw(5300, 4300))), r: 900, name: 'Ash' } }],
    [{ t: 0.1, ...foe('fighter', 2, 'After the lights', p2(g2(cw(4400, 9000))), p2(gap(2)), 1500), look: { at: p2(gap(2)), d: 1.3, yaw: 30, pitch: 32 } }, { t: 0.6, side: 'goal', ring: { at: p2(g2(cw(12300, 10900))), r: 700, name: 'Out' } }],
  ] }),
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _a = new THREE.Vector3(), Q = {}, Q2 = {};
export class FollowLights extends Holm {
  constructor(...a) {
    super(...a); const w = this.was ?? {}; this.heat.off = true; this.N = { sight: this.pick({ easy: 1950, normal: 1600, hard: 1350 }), hold: this.pick({ easy: 14, normal: 12, hard: 9 }), fast: this.pick({ easy: 262, normal: 246, hard: 236 }), gap: this.pick({ easy: 640, normal: 560, hard: 480 }) };
    this.gone = w.gone ?? [false, false, false]; this.times = w.times ?? 0; this.boats = []; this.way = []; this.next = w.next ?? 0; this.held = 0; this.blindT = 0; this.banks = []; this.bolts = []; this.lampK = 1; this.took = w.took ?? 0; this.foes = []; this.pilot = (f, dt) => this._fly(f, dt); this.C._friendKind?.('transport');
  }
  get S() { return this.tell.scenery?.() ?? {}; }

  // ---- the ash: ten banks along the wind, two to a wall, a gap between them; and the lid over all of it
  _walls() {
    const A = this.S.ashes, half = this.N.gap; A?.ask?.(true); this.lines = [];
    for (const [i, [c, w]] of GAPS.entries()) for (const s of [-1, 1]) { const w0 = s < 0 ? w - half - WALL.long : w + half, [x, z] = cw(c, w0); this.lines.push({ c, a: w0, b: w0 + WALL.long, i }); if (A) { const p = this.world(x, z, 0, _v); this.banks.push(A.bank({ x: p.x, z: p.z, y: 0, ...WALL, k: 1, pale: 0.12 + 0.03 * (i % 2) })); } }
    this.S.ashWalls?.put?.(this.lines.map(l => { const [x, z] = cw(l.c, l.a); return { x, z, long: l.b - l.a }; }), W, { high: 2100, wide: 470 });
  }
  // how thick it is at a place of the map, 0 to 1, by plain numbers (the picture's banks have the same lines)
  ash(m, y) {
    const dx = m.x - H0[0], dz = m.z - H0[1], c = dx * C1[0] + dz * C1[1], w = dx * W[0] + dz * W[1]; let k = this.lit ? 0 : smooth(LID[0], LID[1], y); if (this.lit && this.lit.t > 6) return k;
    for (const l of this.lines ?? []) { if (w < l.a - 60 || w > l.b) continue; k = Math.max(k, smooth(330, 190, Math.abs(c - l.c)) * smooth(l.a - 60, l.a + 160, w) * smooth(l.b, l.b - 300, w) * smooth(980, 820, y)); } return k;
  }
  _lanterns(on) { const B = this.S.greyling; if (!B?.boats) return; if (!on) { B.lanterns?.(0); B.mole?.(0); B.people?.(1); for (const b of B.boats) Object.assign(b, B.home?.(b.i) ?? {}); return; } B.lanterns?.(1); B.mole?.(1); B.wave?.(1); B.people?.(0.5); GAPS.forEach(([c, w], i) => { for (const [k, s] of [[2 * i, -1], [2 * i + 1, 1]]) { const b = B.boats[k]; if (!b) continue; const [x, z] = cw(c + 40 * s, w + s * (k === 8 ? 0 : 150)); b.x = x; b.z = z; b.h = 0.4 + 1.3 * k; } }); }

  // ---- the three of them
  _call(n) {
    const C = this.C; for (let i = 0; i < 3; i++) {
      if (this.gone[i]) { this.boats.push(null); continue; } const f = C.spawnFriends?.(1, { aircraft: 'transport', bearing: 0, distance: 1200, hold: 999, quiet: true })?.[0]; if (!f) { this.boats.push(null); continue; }
      const b = { i, f, was: { k: f.k, name: f.name }, state: n ? 'follow' : 'moored', s: 0, k: 0, v: n ? 190 : 0, ash: 0, off: 0, t: 0, lamp: 1, foam: 0 }; this.boats.push(b); f.k = { ...f.k, burner: false, brain: 'bomber', roll: 0.8, bank: 0.55 }; f.pilot = this.pilot; f.duck = b; f.name = NAMES[i]; f.tag = f.tagHit = null; f.after = 'none'; f.hp = f.maxHp = this.pick(this.m.bear) * (this.level === 'easy' ? 1 : 1); f.turn = 0.21; f.flareT = 0; f.flared = 0; f.bank = 0;
      if (!n) { const [x, z] = cw(620 - 260 * i, 60 * (i - 1)); this._set(b, x, z, 4.9, C1[0], C1[1]); }
    }
    if (n) { const m = this.map(this.C.player.pos, {}), [x1, z1] = [m.x, m.z], [x0, z0] = n === 1 ? cw(200, 100) : cw(...GAPS[n - 2]), l = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / l, uz = (z1 - z0) / l; let r = 0; this.way = [{ x: x1 - ux * 1500, z: z1 - uz * 1500, y: 260, s: 0 }, { x: x1, z: z1, y: 260, s: 1500 }]; for (const b of this.boats) if (b) { const s = 1500 - BACK[r++]; b.s = s; b.k = 0; this._set(b, x1 - ux * (1500 - s), z1 - uz * (1500 - s), 240 + 14 * b.i, ux, uz); } }
  }
  _set(b, x, z, y, dx, dz) { const f = b.f; this.world(x, z, y, f.pos); f.fwd.set(dx, 0, dz); f.speed = b.v; f.vel.copy(f.fwd).multiplyScalar(b.v); this.C._pose?.(f); }
  // those that still fly and can be led, in their order behind him
  _line() { const l = this._ln ??= []; l.length = 0; for (const b of this.boats) if (b && b.state !== 'down' && b.state !== 'stray') l.push(b); return l; }
  get lead() { return this._line()[0] ?? null; }
  _fly(f, dt) {
    const b = f.duck, C = this.C, P = C.player; if (!b) return; b.t += dt; f.dist = f.pos.distanceTo(P.pos); f.state = 'transit'; f.low = 60; const m = this.map(f.pos, Q);
    // flares when a missile is close
    let near = 1e9; for (const q of C.missiles) if (q.alive && q.target === f) near = Math.min(near, q.pos.distanceTo(f.pos)); if (near > 2400) f.flared = 0; else if ((f.flareT -= dt) <= 0 && near < 1300) { f.flareT = 2.2; f.flared++; C._flares?.(f.pos, f.vel, 1); }
    // whoever has had enough goes down on the water, and the fishermen are there
    if (f.hp < f.maxHp * 0.12 && b.state !== 'down') { b.state = 'down'; b.t = 0; f.hp = f.maxHp; this.gone[b.i] = true; this.tell.toast(`${f.name} is down on the water`, 'bad'); this.once('d64Down', 8, 0.4, 8); }
    if (b.state === 'moored' || b.state === 'run' || b.state === 'down' && f.pos.y < 40) { this._water(b, f, dt); return; }
    if (b.state === 'down') { C._fly(f, _a.set(f.pos.x + f.fwd.x * 900, 8, f.pos.z + f.fwd.z * 900), 0.12, 110, dt); f.pos.y = Math.max(5, f.pos.y - 14 * dt); C._pose?.(f); return; }
    // the ash: it eats their engines
    const a = this.ash(m, f.pos.y); b.ash = a > 0.35 ? b.ash + dt : Math.max(0, b.ash - 0.7 * dt); if (b.ash > 2.5 && !this.wait) { f.hp -= f.maxHp * this.pick({ easy: 0.009, normal: 0.013, hard: 0.019 }) * a * dt; if ((b.sm = (b.sm ?? 0) - dt) <= 0) { b.sm = 0.25; this.smoke(_w.copy(f.pos), 0.6, 2); } if (b.state !== 'stray' && (this.phase > 1 || this.pt > 19)) this.once('d64Ash', 7, 0, 7); }
    let v = 190, to = _a;
    if (b.state === 'up') { const [x, z] = cw(3000, 60 * (b.i - 1)); this.world(x, z, 230 + 16 * b.i, to); v = clamp(b.t * 9 + 70, 70, 180); if (b.t > 14 && !this.seen) v = 150; }
    else if (b.state === 'stray') { const o = this.lost, q = b.t * 0.10; this.world(o.x + Math.cos(q) * 520, o.z + Math.sin(q) * 420, 330 + 40 * Math.sin(b.t * 0.3), to); v = b.t < 16 ? 250 : 150; f.hp = Math.max(f.hp, f.maxHp * 0.25); }
    else if (this.held > 0 || this.blind) {
      if (b === this._ln?.[0] || !this._ln?.[0]) { if (this.wait) { const q = b.t * 0.16 + b.i, o = this.calm; this.world(o.x + Math.cos(q) * 720, o.z + Math.sin(q) * 420, 260 + 20 * b.i, to); v = 160; } else if (this.blind) { const q = (b.q = (b.q ?? Math.atan2(f.fwd.z, f.fwd.x)) + 0.16 * dt); to.set(f.pos.x + Math.cos(q) * 900, 250, f.pos.z + Math.sin(q) * 900); v = 150; } else { b.q = Math.atan2(this.head?.z ?? f.fwd.z, this.head?.x ?? f.fwd.x); to.set(f.pos.x + Math.cos(b.q) * 1200, 250, f.pos.z + Math.sin(b.q) * 1200); v = 172; } }
      else { const p = this._ln[Math.max(0, this._ln.indexOf(b) - 1)].f; to.copy(p.pos).addScaledVector(p.fwd, -260); to.y = 250 + 14 * b.i; v = clamp(p.speed + (f.pos.distanceTo(p.pos) - 330) * 0.12, 120, 235); }
    } else {
      // down the way he came: each keeps so far behind him along it
      const L = this.way, n = L.length; while (b.k < n - 2 && this._past(L[b.k], L[b.k + 1], m) > 1) b.k++; const p = L[b.k], q = L[Math.min(n - 1, b.k + 1)], u = clamp(this._past(p, q, m), 0, 1); b.s = p.s + (q.s - p.s) * u; b.off = Math.hypot(p.x + (q.x - p.x) * u - m.x, p.z + (q.z - p.z) * u - m.z);
      const rank = Math.max(0, this._line().indexOf(b)), want = this.head1 - (this.near ? 150 + 125 * rank : BACK[rank]), P1 = P.vel.length(); v = clamp(P1 + (want - b.s) * 0.11, 130, this.N.fast * (a > 0.4 ? 0.85 : 1)); this._on(b.s + 240 + f.speed * 0.9, Q2); this.world(Q2.x, Q2.z, clamp(Q2.y, 130, 430) + 10 * b.i, to); if (b.off > 430 && b.i) this.once('d64Wide', 5, 0, 7);
    }
    b.v = v; C._fly(f, to, f.turn * (b.state === 'follow' ? 1.35 : 1), v, dt); C._wear(f);
  }
  _past(p, q, m) { const dx = q.x - p.x, dz = q.z - p.z; return ((m.x - p.x) * dx + (m.z - p.z) * dz) / (dx * dx + dz * dz || 1); }
  _on(s, out) { const L = this.way; let i = L.length - 1; while (i > 1 && L[i - 1].s > s) i--; const p = L[i - 1] ?? L[0], q = L[i] ?? p, u = clamp((s - p.s) / (q.s - p.s || 1), 0, 1); out.x = p.x + (q.x - p.x) * u; out.z = p.z + (q.z - p.z) * u; out.y = p.y + (q.y - p.y) * u; return out; }
  // on the water: at anchor, the run, off it; and whoever had to go down there, sitting still
  _water(b, f, dt) {
    const C = this.C, was = f.pos.y; f.fwd.y = 0; f.fwd.normalize(); let y = 4.9;
    if (b.state === 'run') { b.v = Math.min(96, b.v + 7.2 * dt); if (b.v > 74) { b.up = (b.up ?? 0) + dt; y = 4.9 + 5 * b.up * b.up; if (y > 42) { b.state = 'up'; b.t = 0; } } } else if (b.state === 'down') { b.v = Math.max(0, (b.v ?? 90) - 9 * dt); y = Math.max(4.9, f.pos.y - 12 * dt); } else b.v = 0;
    f.pos.x += f.fwd.x * b.v * dt; f.pos.z += f.fwd.z * b.v * dt; f.pos.y = y + (b.v < 60 ? 0.35 * Math.sin(this.t * 1.1 + b.i) : 0); f.speed = b.v; f.vel.copy(f.fwd).multiplyScalar(b.v); f.fwd.y = clamp((f.pos.y - was) / Math.max(b.v * dt, 0.05), -0.1, 0.18) + (y < 14 && b.v > 30 ? 0.05 : 0); f.fwd.normalize(); f.bank = 0; C._pose?.(f);
    if (y < 8 && b.v > 9 && (b.foam -= dt) <= 0) { b.foam = 0.07; const k = Math.min(1, b.v / 60); for (const s of [-1, 1]) { _w.set(f.pos.x - f.fwd.x * 2 - f.fwd.z * s * 4.6, 0.8, f.pos.z - f.fwd.z * 2 + f.fwd.x * s * 4.6); C._spawn?.('foam', _w, f.vel.x * 0.25 - f.fwd.z * s * 9 * k, 4 * k, f.vel.z * 0.25 + f.fwd.x * s * 9 * k, 1.5 + k, 2, 6 + 9 * k); } }
  }

  // ---- the lamps: how far they see them, what happens when they don't
  _trail() { const m = this.map(this.C.player.pos, Q2), L = this.way, l = L.at(-1), y = this.C.player.pos.y; if (!l) { L.push({ x: m.x, z: m.z, y, s: 0 }); this.head1 = 0; return; } const d = Math.hypot(m.x - l.x, m.z - l.z); this.head1 = l.s + d; if (d > 55) { L.push({ x: m.x, z: m.z, y, s: l.s + d }); if (L.length > 420) { L.splice(0, 60); for (const b of this.boats) if (b) b.k = Math.max(0, b.k - 60); } } }
  _again() { const l = this._line(), m = this.map(this.C.player.pos, {}); const pts = [...l].reverse().map(b => { const q = this.map(b.f.pos, {}); return { b, x: q.x, z: q.z, y: 250 }; }); this.way.length = 0; let s = 0, was = null; for (const p of [...pts, { x: m.x, z: m.z, y: this.C.player.pos.y }]) { if (was) s += Math.hypot(p.x - was.x, p.z - was.z); this.way.push({ x: p.x, z: p.z, y: p.y, s }); if (p.b) { p.b.k = Math.max(0, this.way.length - 1); p.b.s = s; } was = p; } this.head1 = s; }
  _lamps(dt) {
    const b = this.lead, P = this.C.player; if (!b || this.lit) return; const f = b.f, dx = P.pos.x - f.pos.x, dz = P.pos.z - f.pos.z, d = Math.hypot(dx, dz), front = (dx * f.fwd.x + dz * f.fwd.z) / (d || 1), sees = !P.dead && d < this.N.sight * (this.held > 0 ? 0.92 : 1) && (front > -0.25 || d < 620);
    if (sees && !this.blind) { if (this.held > 0) { this.held = 0; this._again(); this.once('d64Again', 7, 0, 4); } this.away = 0; return; }
    if (sees && this.blind) { if (front > 0 && d < 1050 || d < 420) { this.blind = false; this.held = 0; for (const q of this._line()) q.q = undefined; this._again(); this.tell.toast('They\'ve got you again', 'good'); this.once('d64There', 7, 0, 7); } return; }
    if (P.dead) return; if (this.held <= 0 && !this.blind) { this.away = (this.away ?? 0) + dt; if (this.away < 0.5) return; this.held = this.N.hold; this.times++; const s = this.way.at(-1), r = this.way.at(-4) ?? this.way[0]; void s; void r; const l = Math.hypot(f.fwd.x, f.fwd.z) || 1; this.head = { x: f.fwd.x / l, z: f.fwd.z / l }; if (this.guide) { const m = this.map(f.pos, {}), gx = this.guide[0] - m.x, gz = this.guide[1] - m.z, q = Math.hypot(gx, gz) || 1; if ((gx * f.fwd.x + gz * f.fwd.z) / q > 0.2) this.head = { x: gx / q, z: gz / q }; } this.tell.toast('They lost you: holding their heading', 'bad'); this.tell.say(this.phase === 2 ? 'd64Hold' : 'd64Lost', 6, 0, 5); return; }
    if (this.held > 0 && (this.held -= dt) <= 0) { this.held = 0; this.blind = true; this.blindT = 0; this.tell.toast('They\'re blind: get in front of them', 'bad'); this.tell.say('d64Blind', 8, 0, 6); }
    if (this.blind) { this.blindT += dt; if (this.blindT > 14) for (const q of this._line()) q.f.hp -= q.f.maxHp * 0.009 * dt; }
  }

  // ---- lightning: somewhere in the walls all the time; and now and then on the way ahead, four seconds after the air begins to crackle there
  _sparks(dt) {
    if (this.lit) return; if ((this.boltT = (this.boltT ?? 5) - dt) <= 0) { this.boltT = 3.2 + 4 * Math.random(); const i = Math.min(4, Math.max(0, this.next + (Math.random() < 0.4 ? 1 : 0))), [c, w] = GAPS[i], s = Math.random() < 0.5 ? -1 : 1, q = cw(c + rnd(160), w + s * (900 + 1500 * Math.random())); this._bolt(q, 0.6); }
    for (const b of this.bolts) { if (b.done) continue; b.t -= dt; if (b.t > 0) { if ((b.sp = (b.sp ?? 0) - dt) <= 0) { b.sp = 0.16; const p = this.world(b.x + rnd(60), b.z + rnd(60), 120 + 500 * Math.random(), _v); this.C._spawn?.('spark', p, rnd(20), 10, rnd(20), 0.7, 1.6, 0.4); } continue; } b.done = true; const p = this._bolt([b.x, b.z], 1); const P = this.C.player, d = this.far(p); if (d < 230 && !P.dead && P.pos.y < 900) { this.C._hurt?.(this.pick({ easy: 14, normal: 22, hard: 30 }), 'lightning'); this.tell.toast('Hit by lightning', 'bad'); } for (const q of this._line()) if (this.far(q.f.pos, p) < 200) q.f.hp -= q.f.maxHp * 0.2; }
  }
  _strike(c, w, t = 4.2) { const [x, z] = cw(c, w); this.bolts.push({ x, z, t, done: false }); this.once('a64Bolt', 7, 0, 6); }
  _bolt([x, z], loud) { const p = this.world(x, z, 0, new THREE.Vector3()), V = this.S.volcano; V?.bolt?.({ x: p.x + rnd(260), y: 1350, z: p.z + rnd(260) }, { x: p.x, y: 0, z: p.z }); if (!V?.bolt) this.tell.bolt?.(p.x, 0, p.z); { const d = this.far(p); this.tell.boom?.(p, d < 900 ? 1 : 0.8 * loud, d < 900 ? 'thunderClose' : d < 3000 ? 'thunderNear' : 'thunderFar'); } this.S.ashWalls?.flash?.(x, z, 0.6 + 0.6 * loud); return p; }

  begin(n, run) {
    void run; if (!this.lines) { this._walls(); this._lanterns(true); } const from = this.was?.at ?? 0; if (!this.boats.length) this._call(Math.max(n, from)); if (n < from) return;          // (taken up again, the run stands two seconds in the part before)
    if (n === 0) { this.after3(2.2, () => this._go(0)); this.after3(4.4, () => this._go(1)); this.after3(6.8, () => this._go(2)); this.after3(5, () => this.once('d64Up', 6, 0, 8)); this.after3(2.6, () => { const [x, z] = cw(560, 0); this.tell.boom?.(this.world(x, z, 25, new THREE.Vector3()), 1, 'gullsUp'); }); }
    if (n === 1) { this.after3(4.6, () => this.once('a64Lantern', 8, 0, 9)); this.after3(11.5, () => this.once('d64Kid', 8, 0, 9)); this.after3(17, () => this._strike(3750, 2500)); }
    if (n === 2) { this.after3(1, () => this._foes(this.pick({ easy: 1, normal: 2, hard: 2 }), 5200, 9400)); this.after3(this.pick({ easy: 26, normal: 20, hard: 15 }), () => this._foes(this.pick({ easy: 1, normal: 1, hard: 2 }), 7200, -200)); this.sent = 0; }
    if (n === 3) this.after3(2.8, () => this._stray()); if (n === 5) this._light(); if (n === 4) { this.S.prepareSky?.('noon'); this.after3(4, () => this.once('t64Quiet', 7, 0, 9)); this.after3(12, () => this._strike(9150, 7650)); }
  }
  _go(i) { const b = this.boats[i]; if (b?.state === 'moored') { b.state = 'run'; b.t = 0; b.v = 0; } }
  _foes(n, c, w) { this.sent = (this.sent ?? 0) + 1; const [x, z] = cw(c, w), l = this._line(), prey = l[l.length - 1]?.f ?? null, p = l[0] ? this.map(l[0].f.pos, {}) : { x, z }, a = G(x, z), b = G(p.x, p.z), list = this.come(n, 'fighter', a.x, a.z, 420, b, { hold: 6, prey }); for (const e of list) { e.low = 90; this.foes.push(e); } this.tell.toast(n > 1 ? 'Two of them, for the lights' : 'Another one, for the lights', 'bad'); this.once('v64Lights', 7, 0.3, 9); }
  // the third one is hit by lightning: no lamps, no compass; she goes off down the wind, into the thick of it, and fires a flare when she can
  _stray() {
    this.strayed = true; const b = this.boats[2]?.state !== 'down' && !this.gone[2] ? this.boats[2] : this._line().at(-1); if (!b || this._line().length < 2) { this.found = true; return; } const m = this.map(b.f.pos, {}); this._bolt([m.x + 60, m.z], 1); this.tell.toast('Lightning! Drover Three is gone', 'bad'); const [x, z] = cw(8040, 4700); this.lost = { x, z }; b.state = 'stray'; b.t = 0; b.lamp = 0; b.f.hp = Math.max(b.f.hp, b.f.maxHp * 0.7); this.strayB = b; this.flareT = 2.5; this.flare = null; this.left = this.pick({ easy: 95, normal: 78, hard: 64 }); this.once('d64Third', 8, 0.5, 8); this.after3(7, () => this.once('a64Flare', 7, 0, 9));
    // the others wait: round and round where they are
    { const l = this._line()[0]; let c = 7000, w = 4600; if (l) { const q = this.map(l.f.pos, {}), dx = q.x - H0[0], dz = q.z - H0[1], c1 = dx * C1[0] + dz * C1[1], g = GAPS.reduce((a, b) => (Math.abs(b[0] - c1) < Math.abs(a[0] - c1) ? b : a)); c = c1 > g[0] ? g[0] + 1000 : g[0] - 1000; w = dx * W[0] + dz * W[1]; } const [x, z] = cw(c, w); this.calm = { x, z }; }          // (between two walls, where the air is clear)
    this.wait = true; this.blind = true; this.held = 0; this.blindT = -200;
  }
  _find(dt) {
    if (!this.strayed) { this.facts.left = undefined; return; }
    const b = this.strayB, f = this.facts, P = this.C.player; if (!b || this.found) { f.complete = true; return; } f.left = Math.max(0, this.left -= dt);
    if (b.state === 'stray') {
      if ((this.flareT -= dt) <= 0) { this.flareT = 3.6; this.flare = b.f.pos.clone(); this.C._flares?.(b.f.pos, b.f.vel, 1); this.flareAt = this.t; this.tell.boom?.(this.flare, 1.2, 'flareUp'); }
      const dx = P.pos.x - b.f.pos.x, dz = P.pos.z - b.f.pos.z, d = Math.hypot(dx, dz), front = (dx * b.f.fwd.x + dz * b.f.fwd.z) / (d || 1); b.f.lost = b.t > 1.5; if (!P.dead && b.t > 15 && (d < 420 || d < 900 && front > 0.1)) { b.state = 'follow'; b.f.lost = false; b.lamp = 1; this.way.length = 0; const m = this.map(b.f.pos, {}); this.way.push({ x: m.x, z: m.z, y: 280, s: 0 }); b.k = 0; b.s = 0; this._trail(); this.solo = b; this.took++; this.tell.toast('She sees you. Take her back', 'good'); this.once('d64Found', 8, 0, 8); this.left += 45; }
    } else if (this.solo) {
      const o = this.boats.find(q => q && q !== b && q.state === 'follow'), q = o?.f.pos ?? P.pos, d = this.far(b.f.pos, q), e = this.far(P.pos, b.f.pos); if (e > 2100 && !P.dead) { b.state = 'stray'; b.t = 0; const m = this.map(b.f.pos, {}); this.lost = { x: m.x, z: m.z }; this.solo = null; this.flareT = 1; this.tell.toast('She lost you again', 'bad'); }
      else if (d < 1150 || !o) { this.found = true; this.solo = null; this.wait = this.blind = false; this.held = 0; for (const x of this.boats) if (x) x.q = undefined; this._again(); this.once('d64Three', 7, 0.2, 8); }
    }
    if (this.left <= 0 && !this.found) { b.f.hp = 0; b.f.lost = false; b.state = 'follow'; this.solo = null; this.found = true; this.wait = this.blind = false; this._again(); }
  }

  step(dt, n) {
    const f = this.facts, C = this.C, P = C.player, m = this.map(P.pos, _q), c = (m.x - H0[0]) * C1[0] + (m.z - H0[1]) * C1[1], w = (m.x - H0[0]) * W[0] + (m.z - H0[1]) * W[1]; this._trail(); this.at1 = [c, w]; if (this.S.ashes && !this.lit) this.S.ashes.over = smooth(LID[0], LID[1], P.pos.y);
    const on = this.boats.filter(b => b && b.state !== 'down').length; f.total = 3; f.done = on; f.failed = 3 - on >= this.pick({ easy: 3, normal: 2, hard: 2 }) ? 'boats' : undefined; if (P.pos.y > 610 && this.pt > 2) this.once('a64High', 6, 0, 7);
    if (n < (this.was?.at ?? 0)) return;
    // (the lamp in the next gap: that is where he goes, and where they hold to when he leaves them)
    const g = GAPS[Math.min(this.next, 4)]; this.guide = this.next < 5 ? cw(...g) : cw(...OUT); if (n > 0 && this.next < 5 && c > g[0] + 120 && Math.abs(w - g[1]) < 1500) { this.next++; if (this.next < 5) this.tell.toast(['', 'First gap', 'Second gap', 'Third gap', 'Fourth gap'][this.next], 'good'); }
    if (n === 0) {
      const up = this.boats.filter(b => b?.state === 'up'), b = up[0]; if (b && !this.seen) { const dx = P.pos.x - b.f.pos.x, dz = P.pos.z - b.f.pos.z, d = Math.hypot(dx, dz), front = (dx * b.f.fwd.x + dz * b.f.fwd.z) / (d || 1); f.far = Math.max(0, d - 200); if (!P.dead && d < 1250 && front > 0.15 && P.pos.y < 700 && b.t > 2 && up.length >= 2) { this.seen = true; for (const q of up) q.state = 'follow'; this._again(); this.once('d64See', 8, 0, 8); } } else if (!this.seen) f.far = undefined; f.complete = !!this.seen; if (this.pt > 34) this.once('a64Front', 6, 0, 8); return;
    }
    if (this.seen) for (const b of this.boats) if (b?.state === 'up') { b.state = 'follow'; b.k = 0; }
    this._sparks(dt); if (this.pt > 5 && !this.blind && P.vel.length() > 330) this.once('d64Slow', 6, 0, 7); if (!this.wait) this._lamps(dt); f.left = this.held > 0 ? this.held : undefined;
    if (n === 1) { f.complete = this.next >= 2 && !this.blind; return; }
    if (n === 2) { const left = this.up(this.foes); f.complete = this.next >= 3 && this.sent >= 2 && left === 0 && !this.blind || this.pt > 100 && this.next >= 3; if (left && this.next >= 3 && this.pt > 60) for (const e of this.foes) if (e.alive && !e.sent) { e.sent = true; this.home(e, 1, -0.4); } if (left === 0 && this.sent >= 2) this.once('w64Clear', 5, 0.2, 7); return; }
    if (n === 3) { this._find(dt); return; }
    if (n === 4) { f.complete = (c > GAPS[4][0] + 260 || this.next > 4 && c > GAPS[4][0] + 150) && !this.blind; return; }
    // out: behind a white moment the sun is there; then a look back at the wall they came out of
    if (!this.lit) return; this.lit.t += dt; if (this.lit.t > 1.5 && !this.lit.air) { this.lit.air = true; if (this.S.ashes) { this.S.ashes.over = 0; this.S.ashes.ask(false); } for (const q of this.banks) q.k = 0; }
    if (this.lit.t > 2.5 && !this.lit.shown) { this.lit.shown = true; this._look(); const h = this.tell.ship?.()?.pos; if (h) this.tell.boom?.(h.clone?.() ?? h, 1, 'shipHorn'); } if (this.S.ashWalls) { this.S.ashWalls.clear9 = 0.16; if (this.lit.t > 1.5) this.S.ashWalls.day = true; } f.complete = this.lit.t > 13;
  }
  _light() { this.lit = { t: 0 }; this.held = 0; this.blind = this.wait = false; this.once('d64Sun', 9, 2.6, 9); this.after3(9, () => this.once('a64Morrow', 6, 0, 8)); for (const e of this.foes) if (e.alive) this.home(e, 1, -1); }
  _look() {
    // (the eye flies before him and looks back: his aircraft, the three behind him, and all of the black wall)
    const B = this.tell.boss?.(), P = this.C.player; if (P.dead) return; const l = Math.hypot(P.fwd.x, P.fwd.z) || 1, x = P.fwd.x / l, z = P.fwd.z / l, L = this._line(); L.forEach((b, i) => { const back = 150 + 125 * i, side = [46, -62, 30][i]; b.v = 235; const f = b.f; f.pos.set(P.pos.x - x * back - z * side, P.pos.y + 10 + 9 * i, P.pos.z - z * back + x * side); f.fwd.set(x, 0, z); f.speed = 235; f.vel.set(x * 235, 0, z * 235); f.bank = 0; this.C._pose?.(f); }); this._again(); this.near = true;
    if (!B?.glimpse) return; this.eye9 = new THREE.Vector3(); this.eyeAt = new THREE.Vector3(); this._eye(); if (B.glimpse({ s: 5, eye: this.eye9, at: this.eyeAt, fov: 40 })) this.film = B;
  }
  _eye() { const P = this.C.player, l = Math.hypot(P.fwd.x, P.fwd.z) || 1, x = P.fwd.x / l, z = P.fwd.z / l; this.eye9.set(P.pos.x + x * 46 - z * 13, P.pos.y - 5, P.pos.z + z * 46 + x * 13); this.eyeAt.set(P.pos.x - x * 120 + z * 10, P.pos.y + 13, P.pos.z - z * 120 - x * 10); if (this.film?.film?.eye) this.film.film.eye.copy(this.eye9); }
  // the beams: two before him, one before each of theirs (only where there is a picture: src/follow-lamps.js)
  _beams() {
    if (typeof globalThis.innerWidth !== 'number') return; if (this.beams === undefined) { this.beams = null; import('./follow-lamps.js').then(m => { if (!this.over9) this.beams = m.headLamps(this.C.jet, 5); }, e => console.warn('No beams:', e.message)); } const L = this.beams; if (!L) return;
    const P = this.C.player, k = this.lit ? Math.max(0, 1 - this.lit.t / 1.5) : 1; L.start(); if (!P.dead) for (const s of [-1, 1]) L.put(P.pos, P.fwd, 3, s * 2.4, -0.4, 620, 52); for (const b of this.boats) if (b && b.lamp && b.f && b.state !== 'down') L.put(b.f.pos, b.f.fwd, 13, 0, -0.5, 240, 26, 0.08); L.end(this.beamK * k);
  }
  get beamK() { return 0.9; }
  update(dt, run) { super.update(dt, run); this._beams(); if (this.film) { this._eye(); if (!this.film.film) this.film = null; } }

  points(put, n) {
    const P = this.C.player, b = this.lead;
    if (n <= 0) { if (b) { _w.copy(b.f.pos).addScaledVector(b.f.fwd, 450); put(_w.x, Math.max(60, b.f.pos.y + 30), _w.z, 'In front'); } return; }
    if (n === 3 && this.strayed && !this.found) { if (this.strayB?.state === 'stray') { if (this.flare) put(this.flare.x, this.flare.y, this.flare.z, 'Flare'); } else { const o = this.boats.find(q => q && q !== this.strayB && q.state === 'follow'); if (o) put(o.f.pos.x, o.f.pos.y, o.f.pos.z, 'The others'); } return; }
    if (this.blind && b) { _w.copy(b.f.pos).addScaledVector(b.f.fwd, 350); put(_w.x, _w.y + 20, _w.z, 'In front'); return; }
    if (this.lit) { const s = this.tell.ship?.()?.pos; if (s) put(s.x, 40, s.z, 'Morrow'); return; }
    if (this.next < 5) { const p = this.world(...cw(...GAPS[this.next]), 0, _w); put(p.x, 90, p.z, 'Lantern'); } else { const p = this.world(...cw(...OUT), 0, _w); put(p.x, 160, p.z, 'Out'); } for (const q of this.bolts) if (!q.done) { const p = this.world(q.x, q.z, 0, _w); put(p.x, 260, p.z, 'Lightning'); break; } void P;
  }
  // his lamps and theirs: he shows them two white ones and a red beacon, they have one in the nose and one at each wing
  glow(S, cam, now) {
    const P = this.C.player, dark = this.lit ? Math.max(0, 1 - this.lit.t / 3) : 1; if (dark <= 0) return; const lamp = (p, d0, r, g, b, k = 1) => { const d = p.distanceTo(cam); if (d > 7000) return; S.add(p, Math.max(d0, d * 0.0056), r * dark * k, g * dark * k, b * dark * k, 0, 0, 0); };
    for (const q of this.boats) if (q && q.lamp && q.f) { const f = q.f, sx = -f.fwd.z, sz = f.fwd.x; lamp(_w.copy(f.pos).addScaledVector(f.fwd, 13), 1.6, 11, 9.5, 7); for (const s of [-1, 1]) lamp(_w.set(f.pos.x + sx * s * 17, f.pos.y + 1.5, f.pos.z + sz * s * 17), 1.0, s > 0 ? 0.6 : 8, s > 0 ? 7 : 0.6, 0.8); if ((now * 1.1 + q.i * 0.3) % 1 < 0.12) lamp(_w.copy(f.pos).setY(f.pos.y + 5), 1.8, 12, 1.2, 0.7); }
    // the fishermen's lanterns, one on either side of the next two gaps: seen long before the gap is
    if (!this.lit) for (let i = this.next; i < Math.min(5, this.next + 2); i++) for (const e of [-1, 1]) { const [c, w] = GAPS[i], [x, z] = cw(c + 40 * e, w + e * 150), p = this.world(x, z, 8, _w), d = p.distanceTo(cam), k = (i === this.next ? 1 : 0.4) * (0.85 + 0.15 * Math.sin(now * 5 + i * 2 + e)); if (d < 6500) S.add(p, Math.max(3.2, d * 0.0062), 15 * dark * k, 7.2 * dark * k, 2.2 * dark * k, 0, 0, 0); }
    if (this.flare && this.strayB?.state === 'stray') { const u = this.t - this.flareAt; if (u < 3.2) { _w.copy(this.flare).setY(this.flare.y + 60 * u - 14 * u * u + 30); lamp(_w, 5, 20, 5, 2.2, Math.min(1, u * 5) * smooth(3.2, 2.2, u)); } }
    if (!P.dead) { const F = P.fwd; if ((now * 1.4) % 1 < 0.14) lamp(_w.copy(P.pos).addScaledVector(F, -6).setY(P.pos.y + 2.4), 0.45, 6, 5.0, 3.6); }
  }
  kill(e, how) { super.kill(e, how); const i = this.foes.indexOf(e); if (i >= 0) this.foes.splice(i, 1); }
  rows() { const on = this.boats.filter(b => b && b.state !== 'down').length; return [...(this.lit ? [['Flying boats out', `${on} of 3`, on * 1500]] : []), ...(!this.lit ? [] : this.times ? [['Lost sight of you', String(this.times), -Math.min(5, this.times) * 120]] : [['Never lost sight of you', '', 900]]), ...(this.took ? [['Found Drover Three', '', 600]] : []), ...this.mercy()]; }
  keep() { return { ...super.keep(), gone: [...this.gone], times: this.times, next: this.next, took: this.took, at: Math.min(5, this.phase + 1) }; }
  tellTest() { return `next ${this.next} c ${Math.round(this.at1?.[0] ?? 0)} w ${Math.round(this.at1?.[1] ?? 0)} held ${this.held.toFixed(1)}${this.blind ? ' BLIND' : ''} ${this.boats.map(b => (b ? `${b.state}${Math.round(b.f.hp)}/${Math.round(b.f.dist)}${b.ash > 0 ? 'ash' + b.ash.toFixed(1) : ''}` : '-')).join(' ')}`; }
  release() { super.release(); this.over9 = true; this.beams?.gone(); this.beams = null; this._lanterns(false); this.S.ashWalls?.clear?.(); this.S.ashes?.ask?.(false); this.banks.length = 0; for (const b of this.boats) if (b?.f) { const f = b.f; f.pilot = null; f.duck = null; f.lost = false; f.k = b.was.k; f.name = b.was.name; f.tag = f.tagHit = null; } this.boats.length = 0; }
}
const _q = {};
