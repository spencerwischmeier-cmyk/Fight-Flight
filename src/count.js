// The Countinghouse in the fight, the last act's boss (docs/BOSSES.md): what the capital's great square turns out to be the roof of. For nine missions it's a rock of masonry in the middle of Signet. Then its windows go out from left to right, the paving opens along its ruled lines, and it stands up, and goes on standing up.
// It is one of the great ships (src/fortress.js has the locks and what touches it) and takes the Nightwharf's place in the fight while it is there (`take`, `off`). Its shape: src/count-shape.js; how it is drawn: src/count-look.js; where it sits the act long: src/areas/charter-plinth.js (the same meshes); its bar, its film,
// its great blows: src/boss.js, out of STAGE below. Its small slip of paper on the display and its words: src/count-says.js.
//
//   1  Closing time. It sits. The four gun towers on its roof (`turret`), the flak of its walls; the great blow: `salvo`: all barrels come round, a line lies in the air, and five seconds later everything on that line is gone
//   2  It walks: out of the capital along the river, over the Great Gate, onto the plain (`WAY`), and never touches a house. In every knee a governor of brass behind a shutter that slides up while that leg is in the air (`engine`, six). The great blow: `total`: it stops, the bell in its belly strikes five, four, three, two, one,
//      the drawer shoots out of it and a wall of air runs along the ground: up over it, or behind a leg
//   3  The books. It kneels in the stubble, its front opens like a ledger and he flies in: a gallery of number wheels with beads that cross his way, and at its end a hall with a pair of scales 200 m high (`core`): three pins (`pin`)
//   the end     every wheel runs backward, the roof opens, he goes out between the spires as they lean apart; every wheel in its front comes to nought, one after another; it sits down in the field like somebody old. One gun still looks at him (`trains`)
// combat.spawnCount({ film: true | false, part: 1 | 2 | 3 (a checkpoint: how it is found), gone: [numbers of PARTS that are gone], calm: true }) after `behind('count').count(C)`. News: 'count', 'count:part', 'count:phase', 'count:step' ({ step }), 'count:stands', 'count:foot' ({ k }), 'count:blow' ({ id }), 'count:kneels', 'count:in', 'count:out', 'count:pin' ({ left }),
// 'count:zero' ({ k }), 'count:sits', 'count:down'.
import * as THREE from 'three';
import { game, on } from './game.js';
import { SFX } from './sounds.js';
import { Fortress, BIG } from './fortress.js';
import { NAME, PARTS, CORE, KNEE1, HIPS, GAUGE, HIP, TOP, HALF, LIFT, KNEEL, SPIRE, TOWERS, PIVOT, HALL, HALLMID, GATE, REACH, BELL, PALACE, solid, inDoor, inHall, halfAt, beadAt, pinAt, pose, poseHall, wallAt } from './count-shape.js';
import { theCount, wantCount, readyCount, middleAt, tallOf, plinthStands, BASE, HEADING } from './areas/charter-plinth.js';
import { COUNT_LINES, figures, slip } from './count-says.js';

const DEG = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, ease = t => t * t * (3 - 2 * t), wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, x) => ease(clamp((x - a) / (b - a))), lerp = (a, b, t) => a + (b - a) * t, toward = (a, b, s) => a + clamp(b - a, -s, s);
const NOW = { lag: 0 }, has = n => !!SFX[n]?.files?.length, hear = (name, pos, gain = 1, ref = 5000, more) => { try { return game.sound?.play?.(name, { pos, gain, ref, ...more }) ?? null; } catch (e) { return null; } }, cry = (a, b, pos, gain, ref = 8000, more = NOW) => has(a) ? hear(a, pos, gain, ref, more) : b ? hear(b, pos, gain, ref, more) : null;
const SOUNDS = [['countSalvo', 'countStands', 'countWheels', 'countTape'], ['countStep', 'countBell', 'countDrawer', 'countBeads', 'countWheels', 'countTape', 'countKneels'], ['countBeads', 'countWheels', 'countZero', 'countKneels', 'countLeaf', 'countDoor']], warmAll = k => { const S = game.sound?.clips; if (S?.warm) for (const n of SOUNDS[k] ?? []) for (const f of SFX[n]?.files ?? []) S.warm('sfx', f); };

// The way it walks: dead straight, west along the river, over the Great Gate and out onto the plain; metres along it. HALFSTEP: how far the house goes while one half of its legs is in the air
export const WAY = [-0.99282, 0.11962], HALFSTEP = 290, SWING = 4, OUTSIDE = 5400, LASTSTEP = 6380, WALL = [4080, 4320];          // (OUTSIDE: as soon as it is that far it may kneel; LASTSTEP: further it does not go; WALL: where its feet have to clear the Outer Wall)
export const RISE = 12.8, KNEELS = 5.2, FALLS = 19.5, PINS = 3, SALVO = { r: 85, wait: 5.2 }, TOTAL = { wait: 6.2, v: 400, reach: 3600, high: d => 90 + 470 * clamp(1 - d / 4300) };          // (seconds until it stands and walks, until it kneels, of its end; the salvo's line is so wide; the wave: metres a second, how far, how high it is at that distance)
const part = (k, id, o) => ({ ...BIG[k], id: 'count-' + id, worth: 0, gunRange: 0, flakRange: 0, mslRange: 0, mslMin: 0, ...o });
export const KINDS = {
  turret: part('turret', 'tower', { name: 'Gun tower', many: 'gun towers', tag: 'GUN TOWER', armour: 300, score: 600, radius: 48, blast: 3, gunRange: 2300, gunEvery: 0.17, gunHit: 3, gunSpread: 0.040, flakRange: 4300, flakEvery: 3.6, flakHit: 8, flakNear: 62 }),
  engine: part('engine', 'knee', { name: 'Knee', many: 'knees', tag: 'KNEE', armour: 160, score: 600, radius: 56, blast: 2.6 }),
  core: part('core', 'pin', { name: 'The Balance', many: 'pins', tag: 'PIN', armour: 540, score: 3000, radius: 34, blast: 1.2 }),
};
const SHUT = { turret: KINDS.turret, engine: { ...KINDS.engine, tag: 'KNEE, SHUT' }, core: KINDS.core };
const L = COUNT_LINES, line = k => [k, L[k][0], L[k][1]];
const STAND = [[HALF, 0, HALF], [-HALF, 0, HALF], [HALF, 0, -HALF], [-HALF, 0, -HALF], [0, TOP + SPIRE - 30, PALACE.z], [GAUGE, -LIFT, -300], [-GAUGE, -LIFT, -300], [GAUGE, -LIFT, 420], [-GAUGE, -LIFT, 420]], SIT = STAND.map(p => p[1] < 0 ? [p[0] * 1.6, 0, p[2] * 1.6] : p);
const STAGE = {
  name: NAME, line: 'It would like to go over the numbers', music: 'count', half: [760, 700, 760], mid: 60, tint: [1.45, 1.2, 1.0], thick: 0.5, glow: [0.02, 0.012, 0.005], shape: 'box', nearest: 1500, swing: 1.8, gaze: 46, guide: true, guard: true, lens: [1.0, 1.24], horn: 'countBell', quiet: 6, leash: 3000,
  tips: SIT, steps: [{ kinds: ['turret'], need: 4 }, { kinds: ['engine'], need: 6 }, { heart: true }], says: [null, line('ctBooks')],
  film: [{ s: 2.9, own: 'dark', fov: 50 }, { s: 2.8, own: 'page', fov: 58 }, { s: 7.0, own: 'stands', fov: 66 }, { s: 4.3, own: 'foot', fov: 62 }, { s: 3.4, own: 'belly', fov: 70 }, { s: 3.4, own: 'speck', fov: 60 }], short: [{ s: 5.6, own: 'stands', fov: 66 }], station: { bow: 14, up: -300, fills: 0.62, aim: 60 },
  end: [{ s: 2.7, own: 'inside', fov: 66 }, { s: 3.4, own: 'out', fov: 62 }, { s: 11.6, own: 'zero', fov: 50 }],
  blow: { every: 21, first: 15, gap: 8,
    by: {
      salvo: { kind: 'ship', id: 'salvo', from: [0, PIVOT, 0], awe: true, share: 60, wait: SALVO.wait, word: 'GET OUT OF THAT LINE', clear: 'OUT OF THE LINE: STAY OUT', toast: 'All its barrels are coming around', say: line('ctSalvo'), hits: line('ctHit1'), misses: line('ctMiss1') },
      total: { kind: 'ship', id: 'total', from: [0, 0, 0], awe: true, share: 62, wait: TOTAL.wait, word: 'CLIMB, OR GET BEHIND A LEG', clear: 'YOU\'RE CLEAR: STAY THERE', toast: 'It\'s stopping. It\'s counting down', say: line('ctTotal'), hits: line('ctHit2'), misses: line('ctMiss2') },
    } },
};
STAGE.blow.by.salvo.after = 'They\'re loading: go now'; STAGE.blow.by.total.after = 'The drawer\'s stuck: go for its knees';
export const COUNT = {
  name: NAME, news: 'count', stage: null, scale: 1, loop: 'countTick', parts: PARTS, core: CORE, kinds: KINDS, lines: COUNT_LINES, solid, opens: 1e9, guns: { easy: 1, normal: 2, hard: 3 }, pay: 3000, reach: 1500, muzzle: [118, 15], falls: FALLS,
  say: { found: `${NAME}: take it apart`, open: 'It opened its front: fly in', falls: 'Every wheel is running back', down: `${NAME} is done`, bare: 'FLY IN: SHOOT THE PINS' }, make: (far, many, C) => new Look(far, C), rows: null, beams: null,
};
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _1 = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), _o = { x: 0, y: 0, z: 0, what: '' };
let hid = null;          // (the country, while he is inside it: hidden for one picture at a time)
const unhide = () => { if (hid) { hid.visible = true; hid = null; } }; on('tick', unhide); on('camera', unhide);

// (what src/fortress.js asks of a ship's look; the meshes themselves are shared with the Plinth: src/areas/charter-plinth.js)
class Look {
  constructor(far, C) { this.far = far; this.C = C; this.life = { value: new Float32Array(18).fill(1) }; this.lights = { value: 1 }; }
  get all() { return []; } hide() { theCount()?.hide(); } build() { if (globalThis.document) { const W = wantCount(); if (W) for (const _ of W.L.ahead()) void _; } }
}

// Where foot k stands when the house has walked `w` metres: its place along the way, how far through its swing (0 to 1; -1: it stands), written into o. All of it follows from w: half of the legs are in the air while the house goes HALFSTEP, then the other half
const GROUP = [0, 1, 1, 0, 0, 1], ORDER = [0, 0, 1, 1, 2, 2];          // (which half; the three of a half go one shortly after the other)
export function footAt(k, w, o) {
  const H = HALFSTEP, q = w / H + GROUP[k], n = Math.floor(q), f = q - n, m = n % 2 === 0; const land = c => c <= 0 ? 0 : (c * 2 - 1 - GROUP[k]) * H + H / 2, c = Math.floor(n / 2); if (!m) { o.s = land(c + 1); o.u = -1; return o; }
  const u = clamp((f - 0.13 * ORDER[k]) / 0.70), a = land(c), b = land(c + 1); o.u = u <= 0 || u >= 1 ? -1 : u; o.s = lerp(a, b, ease(u)); return o;
}

export class Countinghouse extends Fortress {
  constructor(combat) {
    const slots = combat.enemies.slice(-PARTS.length), was = slots.map(e => ({ fort: e.fort, own: e.own, fortI: e.fortI, box: e.box, plain: e.plain })), S = { ...COUNT }; super(combat, combat.jet?.far, (s, n) => combat._many?.(s, n), slots, S); this.fierce = 1.0; this.farOff = 34; this.lastsFor = 19; this.ownShade = false;
    slots.forEach((e, i) => Object.assign(e, was[i])); this.was = was; this.base = new THREE.Vector3(); this.left = PARTS.map(() => true); this.foot9 = { s: 0, u: -1 }; this.away = { salvo: [0, 1, 2, 3].map(() => ({ from: new THREE.Vector3(), dir: new THREE.Vector3(), on: false })) }; this.spot = new THREE.Vector3(); this.ip = new THREE.Vector3(); this.pinP = new THREE.Vector3();
    this.st = { lift: 0, feet: HIPS.map(([x, z]) => new THREE.Vector3(Math.sign(x) * GAUGE, 0, z)), knees: HIPS.map(() => new THREE.Vector3()), tilt: new Float32Array(6), slide: new Float32Array(6), gov: new Float32Array(6), yaw: [0, 0, 0, 0], pitch: [0.3, 0.3, 0.3, 0.3], leaf: 0, drawer: 0, bell: 0, fold: 0, tilt9: 0 };
    this.wheel = new Float32Array(8); this.wheelTo = new Float32Array(8); this.gx = [0, 0, 0, 0]; this.gs = [1, 1, 1, 1]; this.gl = [0, 0, 0, 0]; this.bead = new Float32Array(9); this.beadTo = new Float32Array(9); S.solid = (x, y, z, pad = 0) => this.inn ? inHall(x, y, z, this.gx, _o, this.st) < pad : solid(x, y, z, pad, this.st); this.leadAt = null; this.reset();
  }
  reset() {
    this.mode = 'sits'; this.w = 0; this.v = 0; this.free = [0, 0, 0, 0, 0, 0]; this.pinWas = -1; this.pinLong = 0; this.kneeWas = -1; this.kneeLong = 0; this.riseT = 0; this.kneelT = 0; this.halt = 0; this.step = 0; this.gap = 0; this.gapFull = 1; this.lastBlow = ''; this.blowN = 0; this.gather = 0; this.inn = false; this.beat = 0; this.pin = 0; this.pinN = 0; this.beam = 0.36; this.drawerK = 0; this.drawerT = 99; this.waveR = -1; this.bellT = 99; this.line = -1; this.wake = 0; this.angry = 0; this.recoil = 0; this.count9 = 0; this.shutT = -99; this.missT = 0; this.spin = 0; this.spinV = 1; this.gy = BASE;
    this.dustT = 0; this.flockT = -1; this.flockKind = -1; this.waterT = -1; this.tapeOut = 0; this.tapeTo = 0; this.figT = 2; this.figI = 0; this.trains = false; this.trainK = 0; this.stirred = false; this.film0 = false; this.shot9 = ''; this.zeroed = 0; this.door = 0; this.outT = 0; this.wheel0 = null; this.lampsUp = 0; this.leaving = false; this.afterT = null; this.gunsTo = false; this.doorOn = false; this.printed = false; this.figs = null; this.said3 = 0; slip.clear(); this.slammed = 0; this.regard = null; this.told2 = false;
    const s = this.st; s.lift = 0; s.leaf = s.drawer = s.bell = s.fold = 0; s.slide.fill(0); this.left.fill(true); this.wheel.fill(0); this.wheelTo.fill(0); this.bead.fill(0); this.beadTo.fill(0);
  }
  // Made while its briefing is read: its shapes, its inside, and its shaders are ordered
  *ahead() { warmAll(0); yield* readyCount(true); }
  more() { if (this.madeAll || !globalThis.document) return; const g = this.rest9 ??= this.ahead(); if (g.next().done) { this.rest9 = null; this.madeAll = !!theCount()?.L.hallBuilt; } }
  _say(key, wait = 0.5, pri = 5) { const l = this.S.lines[key]; if (!l || this.silent || (l[0] === 'wing' && !(this.C.friendsUp > 0))) return; try { game.sound?.say?.(key, { who: l[0], text: l[1], pri, wait, ttl: 8, every: 60 }); } catch (e) { /* only words */ } }
  // Into the Nightwharf's place, and out of it again
  take() { const C = this.C; if (C.fortress === this) return; C.fortress.clear(); this.lent = C.fortress; this.slots.forEach((e, i) => { e.fort = this.S.parts[i]; e.own = this; e.fortI = i; e.box = 7000; e.plain = true; }); C.fortress = this; const W = theCount() ?? wantCount(); if (W) W.held = this; plinthStands(false); }
  off() { shine(0); const C = this.C, W = theCount(); unhide(); if (W?.held === this) { W.held = null; W.hide(); W.L.mend(); } plinthStands(true); if (C.fortress !== this) return; C.fortress = this.lent; this.slots.forEach((e, i) => { e.shut = false; Object.assign(e, this.was[i]); e.wide = 1; }); }
  due() { return false; }
  // o: part: 1 it sits, 2 it stands at the island's edge, 3 it kneels in the field; gone: the numbers of the parts that are gone already (a checkpoint); calm; radio: false
  send(o = {}) {
    this.look.build(); this.take(); this.reset(); const P = this.C.player.pos, n = o.part ?? 1; middleAt(P, _a); this.base.copy(_a); this.sending = true; Fortress.prototype.send.call(this, { x: _a.x, z: _a.z, y: _a.y, heading: 90, speed: 0, radio: false, calm: o.calm, loop: false }); this.sending = false; this.silent = o.radio === false; this.calm = !!o.calm; this.hot = !o.calm; this.said = 9; this.heading = HEADING;
    const gone = new Set(o.gone ?? []); if (n > 1) for (let i = 0; i < 4; i++) gone.add(i); if (n > 2) for (let i = 0; i < 6; i++) gone.add(KNEE1 + i); for (const i of gone) { const e = this.slots[i]; if (!e || i === CORE) continue; e.alive = false; this.left[i] = false; this.look.life.value[e.fort.tag] = 0; }
    if (n === 2) { this.mode = 'walks'; this.riseT = RISE; this.w = HALFSTEP * 4; this.st.lift = LIFT; this.step = 1; this.stirred = true; } else if (n === 3) { this.mode = 'kneels'; this.kneelT = KNEELS - 0.03; this.w = this.wEnd = HALFSTEP * Math.ceil(OUTSIDE / HALFSTEP); this.st.lift = KNEEL; this.st.leaf = 1; this.step = 2; this.stirred = true; }
    this.STAGE = { ...STAGE, tips: n > 1 ? STAND : SIT }; this.gy = this._under(this.w); this._stand(this.w); this.pos.set(this.base.x + WAY[0] * this.w, this.gy + this.st.lift, this.base.z + WAY[1] * this.w); this._place(); this._pose(0); for (const e of this.slots) this._ride(e); this.dist = this.pos.distanceTo(P); return this;
  }
  clear() { const was = this.busy || this.hulk; super.clear(); this.leadAt = null; unhide(); if (was) { const H = game.scenery?.heard; if (H) H.countTick = H.countFast = H.countHall = 0; if (game.flight) game.flight.swing = 1; } if (!this.sending) { this.hulk = false; this.reset(); this.off(); } }
  shift(v) { super.shift(v); this.base.add(v); this.spot.add(v); for (const q of this.away.salvo) q.from.add(v); if (this.hulk && !this.busy) { this.pos.add(v); this._place(); } }
  // ---------------------------------------------------------------- onto the stage. film: true: it has only its towers left to lose, and it stands up
  show(film = false) {
    this.S.stage = this.STAGE ?? STAGE; const G = game.boss; if (film) { this.S.stage.tips = STAND; this._stirs(); } G?.raise?.({ id: this.mode === 'sits' ? 'plinth' : 'count', F: this, film, name: this.mode === 'sits' ? 'The Plinth' : NAME }); if (film && G?.film && G.film.all < 9) this.riseT = 7.6; if (film && !G?.film) { this.riseT = Math.max(this.riseT, 3.5); this._handed(); } return this;
  }
  _handed() { const G = game.boss; if (!G || !game.flight || G.film) return; G.film = { eye: new THREE.Vector3(), shots: [], spot: null }; try { G._stand(game.flight); } catch (e) { /* no flight: a test */ } finally { G.film = null; } }
  omen(k) { game.boss?.omen?.(k, 'bossGroan'); if (k > 0.05) warmAll(0); }
  count(kind) { let n = 0; for (const e of this.slots) if (e.fort.kind === kind && this.left[e.fortI]) n++; return n; }
  get health() { if (!this.up) return 0; let have = 0, all = 0; for (const e of this.slots) { all += e.maxHp; have += this.left[e.fortI] ? (e.fortI === CORE && this.phase === 'armoured' ? e.maxHp : Math.max(0, e.hp)) : 0; } return all ? have / all : 0; }
  get open() { return 0; } set open(v) { /* no leaves of that sort */ }

  // ---------------------------------------------------------------- where it stands
  _groundAt(x, z) { return Math.max(0, this.C.ground?.(x, z) ?? BASE); }
  // how high the country is under it when it has walked w: the middle of what its feet stand on
  _under(w) { const x = this.base.x + WAY[0] * w, z = this.base.z + WAY[1] * w; if (w < 60) return BASE; let s = 0; for (const [a, b] of [[0, 0], [-300, GAUGE], [-300, -GAUGE], [420, GAUGE], [420, -GAUGE]]) s += this._groundAt(x + a, z + b); return s / 5; }
  _fly(dt) {
    const s = this.st; if (this.mode === 'stirs') {
      const t0 = this.riseT, t = this.riseT += dt; this.line = t < 0.4 ? -1 : 36000 * smooth(0.4, 2.7, t); this.wake = smooth(2.7, 4.2, t) * (1 - smooth(9, 12.6, t)); s.lift = LIFT * (0.47 * smooth(4.0, 8.0, t) + 0.53 * smooth(8.5, 12.6, t));
      const at = q => t0 < q && t >= q; if (at(0.2)) { this.flockT = 0; this.flockKind = 0; cry('pigeonsUp', null, this.pos, 0.8, 6000); } if (at(0.45)) cry('countWheels', 'lightsOut', this.pos, 0.9, 9000); if (at(2.8)) cry('countStands', 'hullGroan', this.pos, 1.5, 14000); if (at(4.0) || at(8.5)) game.rig?.knock?.(0.02); if (at(4.4)) this.waterT = 0; if (at(12.5)) { cry('countStep', 'bigBoom', this.pos, 1.2, 9000); game.rig?.knock?.(0.018); } this._dusts(dt, t > 2.7 && t < 11);
      if (t >= RISE) { this.mode = 'walks'; this.v = 0; this.C.emit('count:stands', this); if (this.film0) this.v = 30; }
    } else if (this.mode === 'walks') {
      // (a step takes the time it takes; the Total stops it on both halves of its legs)
      const H = HALFSTEP, vMax = H / SWING * (1 - 0.05 * (6 - this.count('engine'))) * (this.leaving ? 1.35 : 1), end = Math.ceil((this.w - 1) / H) * H, stop = this.halt > 0 || (this.leaving && this.w >= OUTSIDE - H) || this.w >= LASTSTEP; const q0 = Math.floor(this.w / H + 1e-6); let v = vMax; if (stop) v = Math.min(vMax, Math.max(0, (end - this.w) * 1.1 + 5)); this.v = toward(this.v, v, 40 * dt); const was = this.w; this.w = stop ? Math.min(end, this.w + this.v * dt) : this.w + this.v * dt; if (stop && this.w >= end) this.v = 0; void q0; this._steps9(was, this.w);
      if (this.leaving && this.v === 0 && this.w >= OUTSIDE - H - 1 && !this.regard) this._kneels();
    } else if (this.mode === 'kneels') { this.kneelT += dt; const t = this.kneelT; s.lift = lerp(LIFT, KNEEL, smooth(0.2, 3.6, t) ** 1.3); if (t - dt < 3.3 && t >= 3.3) { cry('countKneels', 'bigBoom', this.pos, 1.5, 12000); game.rig?.knock?.(0.03); this._ring(80); } s.leaf = Math.max(s.leaf, smooth(3.4, KNEELS, t)); this._dusts(dt, t < 5); if (t - dt < KNEELS && t >= KNEELS && this.phase === 'armoured') this.unfold(); }
    const g = this._under(this.w); this.gy += (g - this.gy) * Math.min(1, dt * 0.6); const y = this._stand(this.w) + s.lift; this.vel.set(WAY[0] * this.v, dt > 0 ? clamp((y - this.pos.y) / dt, -150, 150) : 0, WAY[1] * this.v); this.pos.set(this.base.x + WAY[0] * this.w, y, this.base.z + WAY[1] * this.w); this.speed = this.v; this.heading = HEADING;
  }
  // (it dips a little as each half of its legs takes the weight)
  _stand(w) { const f = w / HALFSTEP - Math.floor(w / HALFSTEP); this.dip = this.mode === 'walks' ? -9 * Math.exp(-Math.pow((f - 0.05) * 9, 2)) - 5 * Math.sin(Math.PI * f) : 0; if (!w) { this.pos.copy(this.base).setY(this.gy + this.st.lift); } return this.gy + this.dip; }
  // which feet have come down between two places of the way
  _steps9(a, b) { const H = HALFSTEP; for (let k = 0; k < 6; k++) { const x = (w) => w / H + GROUP[k] - 0.13 * ORDER[k] - 0.70, i = Math.floor(x(a) / 2), j = Math.floor(x(b) / 2); if (j > i && x(b) > 0) this._treads(k); } }
  _treads(k) {
    footAt(k, this.w, this.foot9); this._footWorld(k, this.foot9.s, _c); cry('countStep', 'bombHit', _c, 1.15, 3600, { lag: undefined }); const d = _c.distanceTo(this.C.player.pos), near = clamp(1.6 - d / 1900); game.rig?.knock?.(0.026 * near); if (near > 0.1) game.haptics?.pulse?.(near, 0.5, 260); this._ringAt(_c, 12); if (d < 3600) for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, v = 60 + 110 * Math.random(); _d.set(_c.x + Math.sin(a) * 74, _c.y + 6, _c.z + Math.cos(a) * 74); this.C._spawn('ember', _d, Math.sin(a) * v, 30 + 70 * Math.random(), Math.cos(a) * v, 1.6 + Math.random() * 1.6, 3.4, 1.4); } this.C.emit('count:foot', { k, at: _c });
  }
  _ringAt(p, n) { const C = this.C; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(0.3), s = 60 + 40 * Math.random(); _d.set(p.x + Math.sin(a) * 95, p.y + 5, p.z + Math.cos(a) * 95); C._spawn(i % 2 ? 'smoke' : 'puff', _d, Math.sin(a) * s, 8 + 14 * Math.random(), Math.cos(a) * s, 3.6, 34, 150); } }
  _ring(n) { const C = this.C; C && this._air(); for (let i = 0; i < Math.min(n, 40); i++) { const a = i / Math.min(n, 40) * 6.283, s = 50 + 60 * Math.random(); _d.set(this.pos.x + Math.sin(a) * 900, this.gy + 10, this.pos.z + Math.cos(a) * 900); C._spawn(i % 2 ? 'smoke' : 'puff', _d, Math.sin(a) * s, 14 + 20 * Math.random(), Math.cos(a) * s, 5.5, 80, 320); } }
  _dusts(dt, on) { if (!on || (this.dustT -= dt) > 0) return; this.dustT = 0.05; const s = Math.floor(Math.random() * 4), u = (Math.floor(Math.random() * 13) - 6) * 110 + rnd(10), o = HALF + 20; this.world(s === 0 ? [u, 12, -o] : s === 1 ? [o, 12, u] : s === 2 ? [u, 12, o] : [-o, 12, u], _c); this.C._spawn(Math.random() < 0.5 ? 'smoke' : 'puff', _c, rnd(18), -10 + rnd(8), rnd(18), 5, 44, 210); }
  _footWorld(k, s, out) { const [hx, hz] = HIPS[k], x = Math.sign(hx) * GAUGE; out.set(this.base.x + hz + WAY[0] * s, 0, this.base.z - x + WAY[1] * s); out.y = this.w < 60 && this.mode !== 'kneels' ? BASE : this._groundAt(out.x, out.z); return out; }
  _place() { this.quat.setFromAxisAngle(Y, this.heading); this.fwd.set(-1, 0, 0); this.body.compose(this.pos, this.quat, _1); this.inv.copy(this.body).invert(); this.halves[0].copy(this.body); this.halves[1].copy(this.body); }
  world(at, out) { return out.set(at[0], at[1], at[2]).applyMatrix4(this.body); }
  // legs, shutters, guns, bell, drawer
  _pose(dt) {
    const s = this.st, live = this.up && !this.film0; s.t = this.age;
    for (let k = 0; k < 6; k++) {
      const F = s.feet[k], f = footAt(k, this.mode === 'sits' || this.mode === 'stirs' ? 0 : this.w, this.foot9); this._footWorld(k, f.s, _c); let up = 0; if (f.u >= 0) { up = Math.sin(Math.PI * f.u) ** 0.8; const wall = f.s - HIPS[k][1]; _c.y += 165 * up; void wall; } s.tilt[k] = f.u >= 0 ? -0.34 * Math.sin(2 * Math.PI * f.u) * (f.u < 0.5 ? 1 : 0.55) : 0; F.copy(_c).applyMatrix4(this.inv); if (this.mode === 'kneels') { const kk = smooth(0.2, 3.4, this.kneelT); F.z += (k < 2 ? 120 : k < 4 ? 60 : -40) * kk; }
      const i = KNEE1 + k; if (f.u > 0.02 && f.u < 0.94) this.free[k] = STAYS; else if (this.free[k] > 0) this.free[k] -= dt;          // (it stays open a while after the leg is down)
      const want = !this.left[i] ? 0.62 : live && this.mode === 'walks' && (this.free[k] > 0 || this.w >= LASTSTEP || (this.drawerK > 0.5 || this.gap > 0.6 && this.drawerT < 40) && ORDER[k] !== 1) ? 1 : 0; s.slide[k] = toward(s.slide[k], want, dt * (want ? 3.4 : 2.2)); s.gov[k] = (s.gov[k] + dt * (this.left[i] ? 3 + 7 * s.slide[k] : 0)) % 6.2832;
    }
    let j = -1; for (let k = 0; k < 4; k++) { const a = this.aim[k]; if (this.gunsTo && this.left[k]) { this.world([TOWERS[k][0], PIVOT, TOWERS[k][1]], _a); _b.subVectors(this.spot, _a).normalize().applyQuaternion(_q.copy(this.quat).invert()); a[0] = wrapPi(a[0] + clamp(wrapPi(Math.atan2(-_b.x, -_b.z) - a[0]), -1.3 * dt, 1.3 * dt)); a[1] = toward(a[1], Math.asin(clamp(_b.y, -1, 1)), 0.9 * dt); } if (!this.left[k] && !(this.trains && k === this.trainK)) a[1] = toward(a[1], -0.12, 0.2 * dt); s.yaw[k] = a[0]; s.pitch[k] = clamp(a[1], -0.14, 1.35); void j; }
    this.recoil = Math.max(0, this.recoil - dt * 0.6); s.bell = this.bellT < 14 ? 0.34 * Math.cos(this.bellT * 2.4) * Math.exp(-this.bellT * 0.22) : 0; this.bellT += dt; s.drawer = this.drawerK; pose(this.bones9, s);
  }
  get bones9() { return theCount()?.L.bones ?? (this.ownBones ??= Array.from({ length: 48 }, () => new THREE.Matrix4())); }
  _ride(e) { const i = e.fortI, s = this.st; if (i < 4) this.world([TOWERS[i][0], PIVOT + 4, TOWERS[i][1]], e.pos); else if (i < CORE) e.pos.copy(s.knees[i - KNEE1]).applyMatrix4(this.body); else e.pos.copy(pinAt(this.pin, this.beam, _v)).applyMatrix4(this.body); e.vel.copy(this.vel); e.fwd.copy(this.fwd); e.quat.copy(this.quat); e.dist = e.pos.distanceTo(this.C.player.pos); }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    if (!this.busy) return; const G = game.boss, film = G?.F === this && !!G.film && !G.film.end && !G.film.glimpse; if (this.film0 && !film && this.mode === 'stirs' && this.riseT < RISE) { this.riseT = RISE - 0.05; this.st.lift = LIFT; this.line = -1; }          // (whoever ends the film has it standing before him)
    this.film0 = film; this.tick9(dt); this.beat += dt; this.spin += dt * this.spinV; if (this.phase === 'falling') { super.update(dt); return; }
    this.more(); const b = G?.F === this ? G.b : null; this.gather = toward(this.gather, b?.stage === 'gather' ? 1 : 0, dt * 2.4); if (this.gap > 0) this.gap -= dt; this.drawerT += dt; if (this.drawerT > 5.5) this.drawerK = toward(this.drawerK, 0, dt * 0.16); this.angry = toward(this.angry, clamp((10 - this.count('turret') - this.count('engine')) / 10 + 0.3 * this.gather), dt * 0.3);
    super.update(dt); if (!this.up) return; this._pose(dt); this._open(); for (const e of this.slots) { this._ride(e); if (!this.left[e.fortI]) e.alive = false; } this._inside(dt); this._figures(dt); this._heard();
    const n = this.phase === 'open' ? 2 : !this.count('turret') ? 1 : 0; if (n > this.step) { this.step = n; this.C.emit('count:step', { step: n }); } if (this.step === 1 && !this.stirred && this.afterT == null) this.afterT = 2.6; if (this.afterT != null && !this.stirred && (this.afterT -= dt) <= 0) this.show(true); if (this.step === 1 && this.mode === 'walks' && !this.count('engine') && !this.leaving) { this.leaving = true; this.halt = 0; if (game.boss?.b) game.boss._stop(); this._say(this.w < OUTSIDE - 900 ? 'ctLimps' : 'ctKneels', 0.6, 7); }
    // (a minute without a knee: the lock takes them from further round, so that the heaviest aircraft isn't out there all evening)
    if (this.mode === 'walks') { const k9 = this.count('engine'); if (k9 !== this.kneeWas) { this.kneeWas = k9; this.kneeLong = 0; } this.kneeLong += dt; const w = 1 + 1.5 * smooth(45, 100, this.kneeLong); for (let i = KNEE1; i < CORE; i++) this.slots[i].wide = w; }
    if ((this.warmT = (this.warmT ?? 0) - dt) <= 0) { this.warmT = 2.5; warmAll(this.step); }
  }
  _stirs() { for (const p of this.C.parts ?? []) if (p.alive && p.kind === 'bit') p.alive = false; this.stirred = true; this.mode = 'stirs'; this.riseT = 0; this.gap = this.gapFull = 6; this._say('ctStands0', 1.2, 8); this._say('ctStands1', 7.0, 8); }
  _kneels() {
    this.mode = 'kneels'; this.kneelT = 0; this.wEnd = this.w; this.C.emit('count:kneels', this); const G = game.boss, P = this.C.player, eye = this.look1 ??= new THREE.Vector3(), at = this.look2 ??= new THREE.Vector3(); this.regard = 'kneel'; this.regardT = 0; this._regardEye(eye, at); if (G?.glimpse && !G.film && !P.dead) G.glimpse({ s: 6.4, eye, at, fov: 56, hold: { bow: 0, up: 30, fills: 0.34, aim: 0 } });
  }
  _regardEye(eye, at) { const t = this.regardT ?? 0, k = ease(clamp(t / 6.2)); if (this.regard === 'kneel') { this._from(lerp(-620, -90, k), lerp(150, 200, k), lerp(-1750, -1500, k), eye); eye.y = Math.max(eye.y, this._groundAt(eye.x, eye.z) + 40); at.set(this.pos.x, lerp(this.pos.y * 0.6 + 200, this.gy + 210, smooth(0, 3.4, t)), this.pos.z); } }
  // a place in its own directions, its height over the ground it stands on
  _from(x, y, z, out) { return out.set(this.pos.x + z, this.gy + y, this.pos.z - x); }
  _heard() { const H = game.scenery?.heard; if (!H) return; const near = clamp(1.25 - this.dist / 4200); H.countHall = toward(H.countHall ?? 0, this.inn ? 1 : 0, 0.03); H.countFast = toward(H.countFast ?? 0, this.inn ? 0.35 : near * (this.count9 > 0 ? 1 : 0.55 * this.angry), 0.03); H.countTick = this.mode === 'sits' && !this.stirred ? clamp(1.5 - this.dist / 4200) : 0; }

  // ---------------------------------------------------------------- its figures: his own, out of his own save. They stand in its front, come out of its side on paper, and on the display as a slip
  _figures(dt) {
    if (this.count9 > 0) this.count9 -= dt; for (let i = 0; i < 8; i++) { const d = this.wheelTo[i] - this.wheel[i], v = Math.max(0.6, Math.abs(d) * 2.2); this.wheel[i] = toward(this.wheel[i], this.wheelTo[i], v * dt); if (Math.abs(d) < 0.004) this.wheel[i] = this.wheelTo[i]; } for (let r = 0; r < 9; r++) this.bead[r] = toward(this.bead[r], this.beadTo[r], dt * 0.55); this.tapeOut = toward(this.tapeOut, this.tapeTo, dt * 46);
    if (!this.stirred || this.mode === 'stirs' && this.riseT < 11 || this.phase === 'open' && this.inn) return; if (this.halt > 0) return; if ((this.figT -= dt) > 0) return; this.figT = 8.5 - 2.5 * this.angry; const list = this.figs ??= figures(), f = list[this.figI++ % list.length]; this.shows9(f.n); this.count9 = 2.2; if (this.figI === 1) this._say('ctFile', 0.6, 6); else if (this.figI === 4 && this.w < 4300) this._say('ctCareful', 0.4, 5); this.tapeTo = Math.min(430, 70 + 62 * this.figI); if (this.figI <= list.length) slip.print(f); cry('countWheels', 'keyClicks', this.pos, 0.8, 5000); for (let r = 0; r < 9; r++) this.beadTo[r] = Math.random() < 0.5 ? 0 : Math.random() < 0.5 ? 1 : 0.5; cry('countBeads', null, this.pos, 0.8, 4000);
  }
  // a number into its wheels, right-hand side first; each wheel makes at least one turn
  shows9(n) { let q = Math.max(0, Math.round(n)); for (let i = 7; i >= 0; i--) { const d = q % 10; q = Math.floor(q / 10); const now = this.wheelTo[i], m = ((d - now) % 10 + 10) % 10; this.wheelTo[i] = now + m + (i > 2 ? 10 : 0); } }

  // ---------------------------------------------------------------- inside
  _inside(dt) {
    if (this.phase === 'open') { const c = this.slots[CORE], one = c.maxHp / PINS; while (this.pinN < PINS - 1 && c.hp <= one * (PINS - 1 - this.pinN) + 0.6) { pinAt(this.pin, this.beam, _v); _c.copy(_v).applyMatrix4(this.body); this.pinN++; this.pin = this.pinN; this.beam += this.pinN === 1 ? 0.05 : -0.09; cry('chainSnap', 'steelBreaks', _c, 1.4, 1600); cry('countBell', null, _c, 0.7, 3000); game.rig?.knock?.(0.02); for (let i = 0; i < 8; i++) this.C._spawn('bit', _c, rnd(40), rnd(30), rnd(40), 2, 2, 1); this.C.toast(`Pin out: ${PINS - this.pinN} left`, 'good'); this.C.emit('count:pin', { left: PINS - this.pinN }); this._say(this.pinN === 1 ? 'ctPin1' : 'ctPin2', 0.7, 7); } }
    const P = this.C.player, p = this.ip.copy(P.pos).applyMatrix4(this.inv), F = game.flight; if (this.phase !== 'open') { this.inn = false; return; } this.missT += dt;
    if (!this.inn) { if (p.z > -HALF - 10 && p.z < HALL.z1 && inDoor(p.x, p.y, p.z, 4) && !P.dead) { this.inn = true; if (game.boss) game.boss.lookTold = true; this.C.emit('count:in', this); this.missT = 0; if (!this.told2) { this.told2 = true; this._say('ctInside', 0.8, 7); } } } else if (p.z < -HALF - 14 || p.y > HALL.dome + 40) { this.inn = false; this.C.emit('count:out', this); }
    if (!this.inn) { this._beads(dt); this.slots[CORE].wide = 1; } if (!this.inn || !F || P.dead) return;
    // (the air in there is thick: it slows him, and lets him turn tighter; the ceiling and the floor lean on him before he is there)
    // (the same for every aircraft: nobody stalls in there, and the heaviest dart turns as well as the nimblest)
    const v = Math.max(p.z < HALL.z1 ? 138 : 122, Math.min(132, (F.stallSpeed ?? 90) * 1.12)); if (F.speed > v && !((F.boost ?? 0) > 0.5)) F.speed = Math.max(v, F.speed - 75 * dt); else if (F.speed < v - 6) F.speed += 50 * dt; if (F.stalled) F.stalled = false;
    { const T = F.tune, st = T?.stall ?? 1, a = Math.max(0.3, (0.22 + 0.78 * smooth(60 * st, 150 * st, F.speed)) * (T?.turn ?? 1)); F.swing = Math.max(F.swing ?? 1, clamp(1.95 / a, 2.0, 5.2)); }
    // (who stays long on one pin gets it from ever further round: nobody can be stuck in here. And what he fires in the hall turns in the hall)
    const core = this.slots[CORE]; if (this.pinWas !== this.pinN) { this.pinWas = this.pinN; this.pinLong = 0; } this.pinLong += dt; core.wide = 1 + 2.4 * smooth(25, 55, this.pinLong); for (const m of this.C.missiles ?? []) if (m.alive && m.mine && m.target === core) { m.turn = Math.max(m.turn ?? 0, 5.5); m.seek = -1; }
    this._beads(dt, p);
    // gates of beads: they slam from side to side, he hears them
    for (let g = 0; g < GATE.length; g++) { const u = ((this.beat / 3.2 - g * 0.5) % 1 + 1) % 1; if (u < (this.uG?.[g] ?? 0) && Math.abs(p.z - GATE[g].z) < 420) { this.world([0, 120, GATE[g].z], _a); cry('countBeads', 'steelBreaks', _a, 0.8, 900, { lag: undefined }); } (this.uG ??= [0, 0, 0, 0])[g] = u; }
  }
  // The beads keep time; but they wait for whoever is on his way: from 340 m before a row its free side is his side, and the green frame says so. (Hard: they wait for nobody, and the frame says which side will be free when he's there)
  _beads(dt, p = null) {
    const hard = this.C.level?.id === 'hard', v = Math.max(60, game.flight?.speed ?? 140); for (let g = 0; g < 4; g++) {
      let to = beadAt(g, this.beat); const d = p ? GATE[g].z - p.z : 1e9; if (this.inn && p && d < 340 && d > -40) { if (hard) this.gs[g] = -Math.sign(beadAt(g, this.beat + Math.max(0, d) / v)) || 1; else { if (!this.gl[g]) this.gl[g] = Math.abs(p.x) > 30 ? Math.sign(p.x) : -Math.sign(this.gx[g]) || 1; if (d > 170 && Math.abs(p.x) > 60) this.gl[g] = Math.sign(p.x); to = -this.gl[g]; this.gs[g] = this.gl[g]; } } else { this.gl[g] = 0; this.gs[g] = -Math.sign(to) || 1; } this.gx[g] = hard ? to : toward(this.gx[g], to, dt * 3.2);
    }
  }
  // What he touches in there: along a wall it costs a scrape and he is turned the way it runs; straight into the pillar is the end
  _touchIn() {
    const C = this.C, P = C.player, F = game.flight, p = this.ip.copy(P.pos).applyMatrix4(this.inv), d = inHall(p.x, p.y, p.z, this.gx, _o, this.st); if (P.dead || P.invuln > 0) return; if (d > 26) return; _a.set(_o.x, _o.y, _o.z).normalize(); _b.copy(_a).applyQuaternion(this.quat); const into = -_b.dot(P.fwd ?? F?.forward ?? _b), push = clamp((26 - d) / 26, 0, 1.6);
    if (F && F.heading != null) { const k = push; F.pos.addScaledVector(_b, k * 2.2); if (Math.abs(_o.y) < 0.6) { const h = Math.atan2(-F.forward.x, -F.forward.z), nx = _b.x, nz = _b.z, tx = -nz, tz = nx, s = F.forward.x * tx + F.forward.z * tz >= 0 ? 1 : -1, to = Math.atan2(-(tx * s + nx * 0.22), -(tz * s + nz * 0.22)); if (into > 0.02) F.heading += clamp(wrapPi(to - h), -0.075 * (0.5 + k), 0.075 * (0.5 + k)); } if (into > 0 && Math.abs(_b.y) > 0.4) F.pitch = clamp(F.pitch + 0.035 * Math.sign(_b.y) * (0.5 + k), -0.6, 0.6); F._sync?.(); P.pos.copy(F.pos); }
    if (d > 7 || C.now < this.hurtT) return; const hard = into > 0.86 && _o.what === 'balance' && C.level?.id !== 'easy' && d < 1; this.hurtT = C.now + 0.9; C.emit('crash', Math.round(P.speed), 'ship'); C._strike?.(P.pos, 2, P.vel); if (hard) { C._hurt(100, 'crash'); return; } C._hurt(Math.min((_o.what === 'bead' ? 16 : 11) * C.up.hit * (C.level?.id === 'easy' ? 0.6 : 1), Math.max(1, 96 - P.damage)), 'crash'); game.rig?.hit?.(0.03); if (_o.what === 'bead') C.toast('Bead. Wait for the gap', 'bad');
  }
  _touch() {
    if (this.inn) { this._touchIn(); this.last.set(1e6, 0, 0); return; } const C = this.C, P = C.player; _b.copy(P.pos).applyMatrix4(this.inv);
    // (under it the air leans on him: the nearer its underside, the less he can climb, until he's out from under it)
    { const F = game.flight; if (F?.pitch != null && this.st.lift > 300 && !P.dead && Math.abs(_b.x) < HALF - 5 && Math.abs(_b.z) < HALF - 5 && _b.y > -230 && _b.y < 100) { const k = smooth(-230, -50, _b.y), most = lerp(1.1, -0.04, k); if (F.pitch > most) { F.pitch = Math.max(most, F.pitch - 0.055); F._sync?.(); } } } const was = this.last, n = Math.min(6, Math.ceil(was.distanceTo(_b) / 3)); let what = 0; const near = Math.abs(_b.x) < 900 && Math.abs(_b.z) < 1150 && _b.y > -720 && _b.y < TOP + SPIRE + 10;
    if (near && was.distanceToSquared(_b) < 200 ** 2 && !P.dead && !(P.invuln > 0)) for (let i = 1; i <= n && what < 2; i++) { _t.lerpVectors(was, _b, i / n); if (solid(_t.x, _t.y, _t.z, 0.3, this.st)) what = 2; else if (solid(_t.x, _t.y, _t.z, 3, this.st)) what = 1; } was.copy(_b); if (!what) return;
    // (along a leg, along a wall: a scrape, and he's off it. Straight into it: the end)
    const F = game.flight; _u.copy(P.fwd ?? F?.forward).applyQuaternion(_q.copy(this.quat).invert()); let out = null; for (const e of [6, 16, 34]) { for (const [x, y, z] of WAYS9) if (!solid(_b.x + x * e, _b.y + y * e, _b.z + z * e, 3, this.st)) { out = [x, y, z, e]; break; } if (out) break; } const head = out ? -(out[0] * _u.x + out[1] * _u.y + out[2] * _u.z) : 1; const roof = this.st.lift > 300 && _b.y < 130 && Math.abs(_b.x) < HALF && Math.abs(_b.z) < HALF; if (what === 2 && (C.now < (C.mercyT ?? 0) || head < 0.72 || roof)) what = 1;          // (roof: he has come up under it: it's a ceiling, and he's sent down from it)
    if (roof && F && F.pitch > -0.08) { F.pitch = Math.max(-0.16, F.pitch - 0.30); F.pos.y -= 9; F._sync?.(); P.pos.copy(F.pos); }
    if (what === 2) { C.emit('crash', Math.round(P.speed), 'ship'); C._hurt(100, 'crash'); return; } if (F && out) { _c.set(out[0], out[1], out[2]).applyQuaternion(this.quat); F.pos.addScaledVector(_c, 4 + out[3] * 0.5); if (F.heading != null && Math.abs(out[1]) < 0.5) { const h = Math.atan2(-F.forward.x, -F.forward.z), s = F.forward.x * -_c.z + F.forward.z * _c.x >= 0 ? 1 : -1; F.heading += clamp(wrapPi(Math.atan2(_c.z * s - _c.x * 0.4, -_c.x * s - _c.z * 0.4) - h), -0.2, 0.2); } else if (F.pitch != null) F.pitch = clamp(F.pitch + 0.1 * out[1], -1, 1); F._sync?.(); P.pos.copy(F.pos); }
    if (C.now >= this.hurtT) { this.hurtT = C.now + 0.9; C.emit('crash', Math.round(P.speed), 'ship'); C._strike(P.pos, 2, P.vel); C._hurt((roof ? 7 : 20) * C.up.hit, 'crash'); }
  }

  // ---------------------------------------------------------------- which of it can be hit for all it is worth
  _open() { for (const e of this.slots) { if (!this.left[e.fortI]) { e.alive = false; continue; } if (!e.alive || e.fort.kind !== 'engine') continue; const free = this.st.slide[e.fortI - KNEE1] > 0.5; if (e.shut === free || e.k === KINDS.engine && !free) { e.shut = !free; e.k = free ? KINDS.engine : SHUT.engine; if (!e.k.lockFrom) e.k.lockFrom = STAGE.leash; } } if (this.step === 0) for (let i = 0; i < 6; i++) { const e = this.slots[KNEE1 + i]; if (this.left[KNEE1 + i]) { e.alive = false; if (this.C.target === e) this.C.target = null; } } else if (this.step === 1) for (let i = 0; i < 6; i++) { const e = this.slots[KNEE1 + i]; if (this.left[KNEE1 + i] && this.mode === 'walks') e.alive = true; else if (this.mode !== 'walks') e.alive = false; } }
  takes(e, damage) {
    if (this.film0 || e.fort.kind === 'engine' && this.mode !== 'walks') return 0; const i = e.fortI; if (i === CORE) { this.missT = 0; if (!this.inn) return 0; const one = e.maxHp / PINS, floor = one * (PINS - 1 - this.pinN); if (e.hp - damage < floor + 0.5 && this.pinN < PINS - 1) damage = Math.max(0, e.hp - floor); return damage; }          // (one pin at a time)
    if (!e.shut) return damage * (this.gap > 0 && i >= KNEE1 ? 1.25 : 1); if (i >= KNEE1 && (this.shutT < this.C.now - 20 || this.shutT > this.C.now)) { this.shutT = this.C.now; this.C.toast('It\'s shut: hit a leg while it swings', 'info'); } return damage * 0.3;
  }
  telling() { if (this.phase === 'armoured' && this.mode === 'walks') return this.halt > 0 ? null : this.leaving ? 'It\'s going down. Give it room' : 'Its knees: hit the leg that swings'; if (this.phase === 'open') return !this.inn ? 'It\'s open: fly in' : this.ip.z < HALL.z1 ? 'Straight on, between the beads' : this.missT > 12 ? 'Ease off, turn, line up the pin' : `Shoot the pins: ${PINS - this.pinN} left`; return null; }
  offSkin(p) { if (this.inn) return 900; const up = this.st.lift > 1, a = Math.hypot(Math.max(0, Math.abs(p.x) - HALF), Math.max(0, -p.y - 100, p.y - TOP), Math.max(0, Math.abs(p.z) - HALF)), b = up ? Math.hypot(Math.max(0, Math.abs(p.x) - 500), Math.max(0, Math.abs(p.z) - 700)) : 1e9; return Math.min(a, b + (p.y < -100 ? 0 : 1e4)) * 1.4; }
  over(p) { void p; return false; }
  // What a round strikes
  stops(t) {
    if (!this.up || t.pos.distanceToSquared(this.pos) > this.S.reach ** 2) return false; _a.copy(t.prev).applyMatrix4(this.inv); _b.copy(t.pos).applyMatrix4(this.inv); const n = Math.max(1, Math.ceil(_a.distanceTo(_b) / 8));
    for (let i = 1; i <= n; i++) {
      _t.lerpVectors(_a, _b, i / n); if (this.inn) { const pin = pinAt(this.pin, this.beam, _v); if (!t.by && _t.distanceToSquared(pin) < 40 ** 2) { _c.copy(_t).applyMatrix4(this.body); this.C._strike(_c, t.fat || 1, this.vel); return this.slots[CORE]; } }
      if (!this.S.solid(_t.x, _t.y, _t.z, 0)) continue; _c.copy(_t).applyMatrix4(this.body); this.C._strike(_c, t.fat || 1, this.vel); if (t.by || this.inn) return true;
      for (let k = 0; k < 6; k++) { const e = this.slots[KNEE1 + k]; if (e.alive && this.st.knees[k].distanceToSquared(_t) < 96 ** 2) return e; } for (let k = 0; k < 4; k++) { const e = this.slots[k]; if (e.alive && _t.y > TOP + 20 && Math.hypot(_t.x - TOWERS[k][0], _t.z - TOWERS[k][1]) < 92) return e; } return true;
    } return false;
  }
  _shoo(dt) { for (const f of this.C.friends) { if (!f.alive || f.pos.distanceToSquared(this.pos) > 2.6e6) continue; _t.copy(f.pos).addScaledVector(f.vel, 0.9).applyMatrix4(this.inv); if (solid(_t.x, _t.y, _t.z, 40, this.st)) f.pos.y += (_t.y > -60 ? 130 : -90) * dt; } }

  // ---------------------------------------------------------------- its great blows (what is the same for all: src/boss.js)
  canBlow() { return !this.calm && !(this.gap > 0) && (this.mode === 'sits' && this.count('turret') > 0 && !this.stirred || this.mode === 'walks' && !this.leaving && this.count('engine') > 0 && this.w > HALFSTEP * 3); }
  nextBlow() { return this.mode === 'sits' ? 'salvo' : 'total'; }
  blowWait() { return null; }
  bears(q) { return this.dist < (q.id === 'salvo' ? 5200 : TOTAL.reach - 500); }
  aims(b, dt) {
    const P = this.C.player, id = b.B.id, left = b.wait - b.t; if (id === 'salvo') {
      this.gunsTo = true; if (left > 1.35 || !b.t) { _a.copy(P.pos).addScaledVector(P.vel, 1.5); if (!b.t) this.spot.copy(_a); else this.spot.lerp(_a, Math.min(1, (dt || 0.016) * 2.6)); } else if (!b.fixed) { b.fixed = true; game.sound?.beep?.(1180, 0.08, 0.14); }
      this.away.salvo.forEach((q, k) => { q.on = this.left[k]; this.world([TOWERS[k][0], PIVOT, TOWERS[k][1]], q.from); q.dir.subVectors(this.spot, q.from).normalize(); });
    } else {          // (it stops, and the bell in its belly strikes five times)
      this.halt = 1; const n = Math.min(5, Math.floor(b.t / (b.wait - 1.0) * 5) + 1); if (n !== (b.struck ?? 0) && b.t > 0) { b.struck = n; this.bellT = 0; cry('countBell', 'bossHorn', this.world(BELL, _a), 1.3, 9000, { lag: 0, rate: 1 }); game.rig?.knock?.(0.008); slip.strike(6 - n); this.wheelTo.fill(0); for (let i = 0; i < 8; i++) this.wheelTo[i] = Math.ceil(this.wheel[i] / 10) * 10 + (6 - n); }
    }
  }
  gathers(kind, t, wait) { void kind; void wait; const b = game.boss?.b; if (!b || b.cried || t > 0.05) return; b.cried = true; if (b.B.id === 'salvo') cry('barrelsTurn', 'bossCharge', this.pos, 1.0, 7000); }
  fired() {
    const b = game.boss.b, id = b.B.id; this.lastBlow = id; this.blowN++; this.C.emit('count:blow', { id }); if (id === 'salvo') {
      cry('countSalvo', 'bigBoom', this.pos, 1.6, 14000); this.recoil = 1; game.boss.blaze = Math.max(game.boss.blaze ?? 0, 0.6); this._air(); for (const q of this.away.salvo) { if (!q.on) continue; for (let i = 0; i < 6; i++) { _c.copy(q.from).addScaledVector(q.dir, 120 + 26 * i); this.C._spawn('fire', _c, q.dir.x * 90 + rnd(16), q.dir.y * 90 + rnd(16), q.dir.z * 90 + rnd(16), 0.7, 26, 90); this.C._spawn('smoke', _c, q.dir.x * 40 + rnd(10), 8, q.dir.z * 40 + rnd(10), 4, 30, 150); } }
      for (let i = 0; i < 7; i++) this.C.explode(_c.copy(this.spot).add(_d.set(rnd(150), rnd(90), rnd(150))), 3 + Math.random() * 2);
    } else { this.drawerT = 0; this.waveR = 320; cry('countDrawer', 'bigBoom', this.pos, 1.5, 12000); game.rig?.knock?.(0.03 * clamp(1.6 - this.dist / 3000)); slip.strike(0); }
  }
  // how long a blow of its own goes on, and what it does meanwhile: true while it does
  burns(b, dt, St) {
    const P = this.C.player; if (b.B.id === 'salvo') { if (b.t < 0.45) for (const q of this.away.salvo) if (q.on) { _a.subVectors(P.pos, q.from); const s = _a.dot(q.dir); if (s > 60 && _a.addScaledVector(q.dir, -s).length() < SALVO.r + 0.004 * s) { St._hit(b.B.share); break; } } return b.t < 1.3; }
    this.drawerK = Math.min(1, this.drawerK + dt * 3.6); const was = this.waveR; this.waveR += TOTAL.v * dt; const d = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z); if (was < d && this.waveR >= d && !P.dead && !(P.invuln > 0)) { b.past9 = true; if (!this._covered()) { St._hit(b.B.share); const F = game.flight; if (F?.pitch != null) { F.pitch = clamp(F.pitch + 0.25, -1, 1); F._sync?.(); } } else { game.rig?.hit?.(0.02); hear('strikeNear', null, 0.5); } } if ((this.dustT -= dt) <= 0) { this.dustT = 0.03; const a = Math.random() * 6.283; _c.set(this.pos.x + Math.sin(a) * this.waveR, 0, this.pos.z + Math.cos(a) * this.waveR); _c.y = this._groundAt(_c.x, _c.z) + 12; if (_c.distanceToSquared(P.pos) < 6e6) this.C._spawn('dust', _c, Math.sin(a) * 120, 30, Math.cos(a) * 120, 1.8, 30, 130); }
    if (this.waveR > TOTAL.reach) { this.waveR = -1; return false; } return b.t < 10;
  }
  // is he over it, or is there a leg between him and the middle of it?
  _covered(ahead = 0) { const P = this.C.player, p = _t.copy(P.pos); if (ahead) p.addScaledVector(P.vel, ahead); const dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz); if (d < 560 && p.y < this.pos.y || p.y - this._groundAt(p.x, p.z) > TOTAL.high(d)) return true; for (const K of this.st.feet) { _u.copy(K).applyMatrix4(this.body); const fx = _u.x - this.pos.x, fz = _u.z - this.pos.z, s = (fx * dx + fz * dz) / (d || 1); if (s < 100 || s > d - 10 || d - s > 900) continue; if (Math.abs(fx * dz - fz * dx) / (d || 1) < 92) return true; } return false; }
  blown() { this.gunsTo = false; this.halt = 0; this.gap = this.gapFull = 8; this.waveR = -1; for (const q of this.away.salvo) q.on = false; }
  // on the display: is he in it?
  marksBlow(b) {
    const P = this.C.player; if (b.B.id === 'salvo') { for (const q of this.away.salvo) if (q.on) { _a.copy(P.pos).addScaledVector(P.vel, Math.max(0, Math.min(1.35, b.wait - b.t))).sub(q.from); const s = _a.dot(q.dir); if (s > 60 && _a.addScaledVector(q.dir, -s).length() < SALVO.r + 55 + 0.004 * s) return true; } return false; }
    return !b.past9 && !this._covered();
  }
  afterWord() { return this.mode === 'sits' ? STAGE.blow.by.salvo.after : STAGE.blow.by.total.after; }

  // ---------------------------------------------------------------- losing what it is made of
  lose(e, how, by = null) {
    if (this.hulk && !this.busy) return;
    const i = e.fortI, k = e.fort.kind, C = this.C; this.left[i] = false; e.shut = false; super.lose(e, how, by); if (this.phase === 'falling') return; if (k !== 'turret') this.burning.length = Math.min(this.burning.length, 4 - this.count('turret')); this.pops.length = 0;
    if (k === 'turret') { cry('bossTear', 'bigBoom', e.pos, 1.2, 6000); const n = this.count('turret'); this._say(n === 3 ? 'ctTower1' : n === 1 ? 'ctTower3' : 'none', 0.9, 5); }
    if (k === 'engine') { cry('steelBreaks', 'bossTear', e.pos, 1.4, 6000); cry('steamBurst', null, e.pos, 1.0, 4000); game.rig?.knock?.(0.02 * clamp(1.6 - e.dist / 1500)); for (let q = 0; q < 12; q++) { C._spawn('bit', e.pos, rnd(90), rnd(60), rnd(90), 2.6, 4, 2); C._spawn('puff', e.pos, rnd(30), 20 + rnd(20), rnd(30), 3, 20, 110); } const n = this.count('engine'); this._say(n === 5 ? 'ctKnee1' : n === 3 ? 'ctKnee3' : n === 1 ? 'ctKnee5' : 'none', 0.9, 5); }
  }
  torn() { /* no plates come off it: it stands up instead */ }
  unfold() { if (this.phase !== 'armoured') return; super.unfold(); const e = this.slots[CORE]; e.shut = false; this.step = 2; this.pin = 0; this.pinN = 0; this.gap = 0; this.missT = 0; if (game.boss?.F === this) game.boss.blowIn = 1e9; }

  // ---------------------------------------------------------------- its films (src/boss.js asks for the eye and where it looks)
  shot(q, k, eye, at, cut) {
    const e = ease(k), over = m => { eye.y = Math.max(eye.y, this._groundAt(eye.x, eye.z) + m); }, W = (x, y, z, o) => this._from(x, y, z, o); void cut; this.shot9 = q.own;
    if (q.own === 'dark') { W(lerp(-760, -660, e), lerp(250, 215, e), lerp(-1290, -1180, e), eye); W(lerp(60, -60, e), lerp(230, 170, e), -420, at); return 56; }          // (its front: the windows go out, row under row, like a page being read)
    if (q.own === 'page') { W(lerp(-300, -220, e), 262 + 16 * e, lerp(-560, -500, e), eye); W(60, 300, lerp(140, 200, e), at); eye.y += this.st.lift; at.y += this.st.lift; return 60; }          // (down on the square, along its ruled lines, as they open; the palace over it)
    if (q.own === 'stands') { W(lerp(-470, -590, e), 40, lerp(-1190, -1330, e), eye); over(20); W(0, Math.max(150, this.st.lift + 130 + 60 * e), -200, at); return lerp(66, 80, e); }          // (from the river's bank: up, and up, and past the edge of the picture)
    if (q.own === 'foot') { this._footWorld(0, HALFSTEP * 1.5, _d); eye.set(_d.x - 210, 0, _d.z + 150 - 20 * e); eye.y = this._groundAt(eye.x, eye.z) + 26; at.copy(this.st.feet[0]).applyMatrix4(this.body); at.y += lerp(150, 70, e); at.lerp(_d.setY(_d.y + 60), 0.35 * e); return lerp(62, 70, e); }          // (a foot, as large as a church, comes down before the lens)
    if (q.own === 'belly') { if (cut) (this.bellyAt ??= new THREE.Vector3()).set(this.pos.x - 560, 0, this.pos.z + 60); eye.copy(this.bellyAt); eye.y = this._groundAt(eye.x, eye.z) + 60; at.copy(this.pos); at.x += lerp(-120, 330, e); at.y += lerp(-40, -100, e); return 74; }          // (and what hangs under it goes over the lens: rods, beads, a bell)
    if (q.own === 'speck') { const P = this.C.player.pos; _a.subVectors(this.pos, P).setY(0); const d = _a.length() || 1; _a.divideScalar(d); eye.copy(P).addScaledVector(_a, -120 + 34 * e); eye.x += _a.z * 26 * (1 - e); eye.z -= _a.x * 26 * (1 - e); eye.y -= 4 - 8 * e; over(20); at.copy(this.pos); at.y -= 40; return 60; }
    if (q.own === 'inside') { _a.set(lerp(-250, -200, e), lerp(60, 90, e), lerp(60, 40, e)).applyMatrix4(this.body); eye.copy(_a); _a.set(0, lerp(190, 370, e), HALLMID[1]).applyMatrix4(this.body); at.copy(_a); return 70; }
    if (q.own === 'out') { _a.set(lerp(-330, -300, e), lerp(720, 790, e), lerp(-60, -100, e)).applyMatrix4(this.body); eye.copy(_a); const J = game.flight?.pos; _a.set(0, lerp(440, 640, e), HALLMID[1] - 60).applyMatrix4(this.body); at.copy(_a); if (J) at.lerp(J, 0.30 + 0.34 * e); return lerp(60, 50, e); }          // (he comes up out of the light between its spires)
    W(lerp(-150, 30, e), lerp(185, 120, e), lerp(-1650, -1480, e), eye); over(30); W(0, lerp(215, 190, e) + (this.st.lift - KNEEL) * 0.7, -500, at); return lerp(50, 60, e);
  }

  // ---------------------------------------------------------------- its end
  _break(how, by) { super._break(how, by); { const v = this.look.life.value; for (let i = 0; i < v.length; i++) if (v[i] > 1) v[i] = 1; } this.nextBoom = 1e9; this.boomAt = 1e9; this.pops.length = 0; this.burning.length = 0; this.gap = 0; this.pinN = PINS; this.spinV = -7; this.beam0 = this.beam; this.C.emit('count:pin', { left: 0 }); cry('countWheels', 'bossTear', this.pos, 1.4, 12000); this._say('ctFalls', 0.8, 9); this.fromP = game.flight ? game.flight.pos.clone() : null; const list = this.figs ?? figures(); this.shows9(list.at(-1)?.n ?? 0); for (let i = 0; i < 8; i++) this.wheel[i] = this.wheelTo[i] = 1 + ((this.wheelTo[i] % 10 + 10) % 10 || 9 - i); }
  // All of it follows from t: the beam swings level, eleven lamps rise; 2.6 the roof stands open and he is out of it; 6.8 every wheel of its front comes to nought, one after another; 10.8 silence; 12.4 it sits down; 16.6 it sits
  _dies(t) {
    const s = this.st; this.beam = lerp(this.beam0 ?? 0.36, 0.0, smooth(0, 1.6, t)) + 0.10 * Math.sin(t * 3.0) * Math.exp(-t * 0.9); s.fold = smooth(1.1, 4.4, t) * (1 - smooth(6.0, 7.0, t)); this.lampsUp = 330 * smooth(0.5, 5.0, t); s.leaf = t < 5.8 ? 1 : 0; s.lift = KNEEL * (1 - smooth(12.2, 16.4, t) ** 1.2) - 6 * smooth(15, 16.6, t); this.pos.y = this.gy + s.lift - 3 * Math.exp(-Math.pow((t - 16.5) * 2.5, 2));
    for (let i = 0; i < 8; i++) { const a = 7.2 + 0.44 * i, from = this.wheel0?.[i] ?? 9; this.wheel[i] = t < a ? from + (t > 6 ? 2.6 * Math.max(0, a - t) : 0) : from * (1 - smooth(a, a + 0.9, t)); }
  }
  _falling(dt) {
    const C = this.C, was = this.fallT, t = this.fallT += dt, F = game.flight, at = s => was < s && t >= s; if (!this.wheel0) this.wheel0 = Array.from(this.wheel, (v, i) => ((Math.round(v) % 10) + 10) % 10 || 8 - i % 5); this.spinV = -7 * (1 - smooth(8, 11, t)); this._dies(t); this.vel.set(0, 0, 0); this._place(); this._pose(dt); this.look.lights.value = 1;
    // (he goes out through the roof, whatever he was doing: the film shows it)
    if (F && this.fromP && !C.player.dead && t < 6.7) {
      const way = (t, o) => { const M = HALLMID[1]; if (t < 3) { const k = ease(clamp(t / 3)); _u.copy(this.fromP); _a.set(0, 290, M).applyMatrix4(this.body); return o.copy(_u).lerp(_a, k * 0.98); } const q = clamp((t - 3) / 3.6), r = 1 - q; _a.set(0, 290, M).multiplyScalar(r * r); _a.x += 2 * q * r * 0 - q * q * 420; _a.y += 2 * q * r * 780 + q * q * 1200; _a.z += 2 * q * r * (M - 20) - q * q * 560; return o.copy(_a).applyMatrix4(this.body); };
      way(t, _d); way(t + 0.05, _t).sub(_d); F.pos.copy(_d); if (_t.lengthSq() > 1e-4 && F.heading != null) { _t.normalize(); F.heading = Math.atan2(-_t.x, -_t.z); F.pitch = clamp(Math.asin(clamp(_t.y, -1, 1)), -1.3, 1.3); F.bank = 0; } F.speed = 190; F._sync?.(); C.player.pos.copy(F.pos); C.player.invuln = Math.max(C.player.invuln, 1); if (at(4.0)) { this.flockT = 0; this.flockKind = 1; hear('sonicBoom', null, 0.6); } }
    if (at(3.25)) this.inn = false; if (game.boss?.film && t > 6.7 && !game.boss.film.hold) game.boss.film.hold = { bow: 6, up: 240, fills: 0.42, aim: 120 };
    if (at(6.9)) cry('countZero', 'countWheels', this.pos, 1.5, 14000); for (let i = 0; i < 8; i++) if (at(8.0 + 0.44 * i)) { C.emit('count:zero', { k: i }); game.haptics?.pulse?.(0.5, 0.5, 90); } if (at(12.2)) cry('countKneels', 'hullGroan', this.pos, 1.1, 12000); if (at(16.2)) { game.rig?.knock?.(0.02); this._ring(40); C.emit('count:sits', this); this.flockT = 0; this.flockKind = 2; cry('countLeaf', 'paperBurst', this.pos, 1.0, 6000); } if (t > 12.6 && t < 16.8) this._dusts(dt, true);
    if (t < FALLS) return; this.hulk = true; this._over();
  }
  // Afterwards: one gun still looks at him (lastGun(true)), until he has held his fire (lastGun(false): it sinks) or not (`gunGone()`). It's no target: nothing locks on it, and his gun doesn't go off by itself at it. gunAt(out): where it is
  lastGun(on = true) { this.trains = !!on; if (on) { this.look.life.value[1 + this.trainK] = 1; } }
  gunAt(out) { return this.world([TOWERS[this.trainK][0], PIVOT + 4, TOWERS[this.trainK][1]], out); }
  gunGone() { this.trains = false; this.look.life.value[1 + this.trainK] = 0; this.gunAt(_a); this.C.explode(_a, 3); cry('bigBoom', 'bombHit', _a, 1, 6000); }
  // its door at the foot of its front: where it is, in the world (it stands on the ground there)
  doorAt(out) { this._from(0, 0, -HALF - 13, out); out.y = this._groundAt(out.x, out.z); return out; }
  // (the seconds after its end: called by whoever flies the mission, every frame)
  rests(dt) { if (!this.hulk) return; this.tick9(dt); this.age += dt; this.beat += dt; if (this.doorOn) this.door = toward(this.door, 1, dt * 0.45); if (this.trains) { const k = this.trainK, a = this.aim[k]; this.world([TOWERS[k][0], PIVOT, TOWERS[k][1]], _a); _b.subVectors(this.C.player.pos, _a).normalize().applyQuaternion(_q.copy(this.quat).invert()); a[0] = wrapPi(a[0] + clamp(wrapPi(Math.atan2(-_b.x, -_b.z) - a[0]), -0.7 * dt, 0.7 * dt)); a[1] = toward(a[1], Math.asin(clamp(_b.y, -1, 1)), 0.4 * dt); } this._place(); this._pose(dt); }

  // ---- the replay (src/great-tape.js): how far it has walked and how it goes; how high it stands; what is open; its figures. The end follows from fallT
  now(G, o) { G[o] = Math.round(this.w) + 10000 * ['sits', 'stirs', 'walks', 'kneels'].indexOf(this.mode); G[o + 1] = Math.round(this.st.lift) + 1000 * Math.round(this.st.leaf * 20) + 100000 * Math.round(this.drawerK * 20); let n = 0; for (let i = 0; i < 8; i++) n = n * 10 + ((Math.round(this.wheel[i]) % 10) + 10) % 10; G[o + 2] = n % 1e6; G[o + 3] = (this.inn ? 1 : 0) + 2 * this.pinN + 8 * Math.round(clamp(this.waveR, 0, 4000)); }
  then(G, a, b, v, dt) { this.S.name = NAME; const m = Math.floor(G[a] / 10000), w0 = G[a] - 10000 * m, m1 = Math.floor(G[b] / 10000), w1 = G[b] - 10000 * m1; this.mode = ['sits', 'stirs', 'walks', 'kneels'][m] ?? 'sits'; this.w = m1 === m ? lerp(w0, w1, v) : w0; let q = Math.round(G[a + 1]); const dr = Math.floor(q / 100000); q -= dr * 100000; const lf = Math.floor(q / 1000); q -= lf * 1000; const q1 = Math.round(G[b + 1]) % 1000; this.st.lift = lerp(q, q1, v); this.st.leaf = lf / 20; this.drawerK = dr / 20; let n = Math.round(G[a + 2]); for (let i = 7; i >= 0; i--) { this.wheelTo[i] = this.wheel[i] = n % 10; n = Math.floor(n / 10); } const x = Math.round(G[a + 3]); this.inn = !!(x & 1); this.pinN = (x >> 1) & 3; this.waveR = x >> 3 || -1; this.kneelT = this.mode === 'kneels' ? 9 : 0; this.riseT = 9; this.film0 = false; this.stirred = this.mode !== 'sits'; if (this.phase === 'falling') { this.st.leaf = 1; this._dies(this.fallT); } void dt; }
  filmed(eye, at) { if (this.phase !== 'falling' || !(this.fallT > 0)) return null; let t = this.fallT; for (const q of STAGE.end) { if (t < q.s || q.own === 'zero') return this.shot(q, clamp(t / q.s), eye, at, false); t -= q.s; } return null; }
  shows(dt) { if (!game.replay?.on) return; middleAt(this.pos, _a); this.base.copy(_a); this.gy = this._under(this.w); this.beat += dt; this._beads(dt || 0); this._place(); this._pose(dt || 0); }

  // ---------------------------------------------------------------- drawing
  // (the salvo's line in the air: a thin red one from each barrel, brighter until it goes)
  streaks(St, n) { const b = game.boss?.b; if (b?.B.id === 'salvo') { const q = b.stage === 'gather' ? clamp(b.t / b.wait) : 0, hot = b.stage === 'fire' ? clamp(1 - b.t / 0.5) : 0; for (const s of this.away.salvo) { if (!s.on) continue; St.ray(n++, _c.copy(s.from).addScaledVector(s.dir, 120), s.dir, 5200, hot ? 46 : 5 + 9 * q, hot ? 2.4 * hot : (0.06 + 0.5 * q * q) * (b.fixed ? 1.0 + 0.4 * Math.sin(b.t * 40) : 1), hot ? HOTC : REDC, 1); } } return n; }
  draw(camera) {
    const W = theCount(); if (!this.busy && !this.hulk) return; this.hidden = false; if (this.regard) { const f = game.boss?.film; this.regardT += 1 / 60; if (!f?.glimpse) this.regard = null; else this._regardEye(f.eye, f.at3); } if (!W) return; if (W.held !== this) { if (W.held) return; W.held = this; } if (!W.flock) W.more?.();
    const M = W.L, cam = camera.position, d = cam.distanceTo(this.pos), F = this.phase === 'falling', now = this.age % 4000, s = this.st, dead = this.hulk, film = game.boss?.film; for (let i = 0; i < 18; i++) M.life.value[i] = this.look.life.value[i];
    const push = clamp(this.mode === 'stirs' ? smooth(9.0, 12, this.riseT) : this.mode === 'sits' ? 0 : 1), storm = 1 - (game.world?.atmo?.day ?? 0.4); void storm; const dim = this.mode === 'sits' ? 1.0 : 1.15; M.lit.value.set(F ? dim * (1 - 0.8 * smooth(7, 12, this.fallT)) : dead ? 0.30 : this.mode === 'stirs' && this.line > 0 && this.riseT > 11 ? dim * smooth(11, 12.6, this.riseT) : dim, this.mode === 'stirs' && this.riseT < 11 ? this.line : -1, 1e6, now); M.wake.value.set(this.wake + (F ? 0.4 * smooth(0, 1, this.fallT) * (1 - smooth(6, 8, this.fallT)) : 0), 0.55 + 0.45 * this.gather, F ? 1 - 0.7 * smooth(9, 14, this.fallT) : dead ? 0.3 : 1, 1); M.out.value.set(push, s.leaf > 0.02 || this.mode === 'kneels' && this.kneelT > 2.6 || F || dead ? 1 : 0, now, F ? this.lampsUp ?? 0 : 0); M.thin.value = this.film0 || F ? 0.34 : 0.5; M.spin.value = this.spin % 9973; M.pin.value = F ? 9 : this.pin; for (let i = 0; i < 8; i++) M.wheel.value[i] = ((this.wheel[i] % 10) + 10) % 10; for (let r = 0; r < 9; r++) M.bead.value[r >> 2].setComponent(r & 3, this.bead[r]);
    for (let g = 0; g < 4; g++) { M.gate.value.setComponent(g, this.gx[g] * REACH); M.side.value.setComponent(g, this.gs[g]); } const eyeIn = _v.copy(cam).applyMatrix4(this.inv), seesHall = s.leaf > 0.03 && (F || !dead) && !(F && this.shot9 !== 'inside' && film?.end); const camIn = seesHall && (this.inn || film?.end && this.shot9 === 'inside') && eyeIn.z > -HALF + 60 && eyeIn.y > 0 && eyeIn.y < HALL.dome + 60; if (seesHall) poseHall(M.hallBones, { tilt: this.beam, fold: s.fold, drop: 0 });
    // (from inside nothing of the country is seen but through its door: hidden while the door is behind him)
    let out = true; if (camIn) { _a.set(0, 0, -1).applyQuaternion(camera.quaternion).applyQuaternion(_q.copy(this.quat).invert()); out = _a.z < 0.25 || s.fold > 0.03; const g = game.areas?.up?.group ?? game.areas?.up?.land?.group; if (!out && g?.visible) { hid = g; hid.visible = false; } }
    // (its lamps are light enough to see him by: on his aircraft, and on whoever flies near it)
    { const P = game.combat?.player?.pos, far = P ? P.distanceTo(this.pos) : 9e9, o = P ? _v.copy(P).applyMatrix4(this.inv) : null, under = o && s.lift > 200 ? smooth(840, 640, Math.max(Math.abs(o.x), Math.abs(o.z))) * smooth(40, -30, o.y) : 0; shine((dead ? 0 : F ? 0.5 : 1) * smooth(3600, 900, far) * (this.film0 ? 0.6 : 1) * (1 - under) + 0.45 * under); }          // (and under it its shadow: the sun is gone, and most of this; he still has to see his own aircraft)
    const seen = M.seen(camera, _a.copy(this.pos).setY(this.pos.y + 20), 1400); if (!seen) M.hide(); else M.draw(this.body, d < 4200 || this.film0 || F, s.lift <= 1, camIn ? 2 : seesHall && d < 3600 && eyeIn.z < 0 ? 1 : 0); const pixel = 2 * Math.tan((camera.fov ?? 50) * Math.PI / 360) / tallOf(), light = this._light();
    // (paper like snow in there; birds out of its joints as it stands up; its pages over the plain at the end)
    if (W.flock) { if (camIn) W.flock.lay(1, cam, [210, 120, 260], this.beat, F ? 1 : 0.55, now, [0.95 * 0.8, 0.86 * 0.8, 0.62 * 0.8], pixel, 1); else if (this.flockT >= 0 && this.flockKind === 0 && this.flockT < 42) W.flock.lay(0, _a.copy(this.pos).setY(this.gy + 60), [560, 240, 14, 7], this.flockT, 0.36, now, [0.05, 0.045, 0.045], pixel); else if (this.flockT >= 0 && this.flockKind === 1 && F) W.flock.lay(1, _a.set(0, 700, 300).applyMatrix4(this.body), [240, 420, 240], this.beat, 1, now, light.map(v => v * 0.9), pixel); else if (this.flockKind === 2 && this.flockT < 66) W.flock.lay(2, this._from(0, 4, -HALF - 40, _a), [WAY[0] * 0 - 1, 0, 0.12, 900], this.flockT, 1, now, light, pixel); else W.flock.hide(); }
    if (W.water) { if (this.waterT >= 0 && this.waterT < 58 && !camIn && s.lift > 60) W.water.lay(3, _a.copy(this.pos), [HALF - 4, 0, 0], this.waterT, 1 - 0.92 * smooth(12, 58, this.waterT), now, grayOf(light, 0.9), pixel, 0, this.gy); else W.water.hide(); }
    if (W.wave) { if (this.waveR > 0 && !camIn) W.wave.lay(_a.copy(this.pos), this.waveR, this.gy - 20, this.gy + TOTAL.high(this.waveR) * 0.94, 0.86 * smooth(320, 420, this.waveR) * (1 - smooth(TOTAL.reach - 700, TOTAL.reach, this.waveR)), now, light.map((v, i) => v * [0.52, 0.42, 0.30][i])); else W.wave.hide(); }
    if (W.porch) { if (this.door > 0 && d < 3000) W.porch.lay(_m.compose(this.doorAt(_a), this.quat, _1), this.door, now, light); else W.porch.hide(); }
    if (W.tape) { if (this.tapeOut > 2 && !camIn && d < 5200) { if (!this.printed && W.tape.canvas) { this.printed = true; W.tape.print((this.figs ??= figures()).map(f => [f.word, f.text, f.big]), 'EMBER ONE'); } _m.makeTranslation(-wallAt(150) + 4, 150, 60).premultiply(this.body); W.tape.lay(_m, this.tapeOut, now, light); } else W.tape.hide(); }
  }
  // the light on paper and dust: what the sky gives (src/atmosphere.js has told the smoke)
  _light() { const f = theCount()?.far, S = f?.uSmokeSun?.value, A = f?.uSmokeSky?.value, o = this.light9 ??= [0.5, 0.45, 0.4]; if (S && A) { o[0] = 0.62 * S.x + 1.0 * A.x; o[1] = 0.62 * S.y + 1.0 * A.y; o[2] = 0.62 * S.z + 1.0 * A.z; const m = Math.max(0.12, ...o); if (m > 1.2) for (let i = 0; i < 3; i++) o[i] *= 1.2 / m; } return o; }
  // (what has a clock of its own while it is drawn: with the fight's time)
  tick9(dt) { if (this.flockT >= 0) this.flockT += dt; if (this.waterT >= 0) this.waterT += dt; }
  glow(S, cam, now) {
    if (!this.busy && !this.trains) return; const d = this.pos.distanceTo(cam), lens = clamp((game.camera?.fov ?? 55) / 55, 0.2, 1); if (this.inn) { if (this.up && !game.boss?.film) { const e = this.slots[CORE], k = 0.5 + 0.5 * Math.sin(now * 5), dd = e.pos.distanceTo(cam); _b.subVectors(cam, e.pos).normalize(); S.add(_a.copy(e.pos).addScaledVector(_b, 26), Math.max(9, dd * 0.02), 9 * k + 3, 1.6 * k + 0.5, 0.4, 0, 0, 0); } for (let j = 0; j < 11; j++) { const r = j < 3 ? 12 : 31, a = j < 3 ? j / 3 * 6.283 : (j - 3) / 8 * 6.283, c = Math.cos(this.beam), s = Math.sin(this.beam); S.add(_a.set(-132 * c + Math.sin(a) * r, 192 + 132 * s - 84 + (this.lampsUp ?? 0) * (0.6 + 0.4 * ((j * 0.37) % 1)), HALLMID[1] + Math.cos(a) * r).applyMatrix4(this.body), 11, 1.3, 0.75, 0.32, 0, 0, 0); } return; }
    // lamps at people's height along its square and its galleries: how large it is, is told by how small they are
    if (d < 7000) for (let i = 0; i < 28; i++) { const u = -540 + 40 * (i % 14) * 2 + (i > 13 ? 40 : 0), z = Math.max(1.6, d * 0.0011 * lens), b = 0.8; S.add(this.world(i % 2 ? [u, TOP + 6, -ROOF9] : [i > 13 ? ROOF9 : -ROOF9, TOP + 6, u], _a), z, 4 * b, 2.3 * b, 0.9 * b, 0, 0, 0); }
    // (its light on the smoke round it: over the square, under its belly, before its front)
    if (!this.film0 && d < 9000) for (const [x, y, z, w, b] of HALOS) { const k = b * (y < 0 ? smooth(150, 500, this.st.lift) : 1) * smooth(0, 700, _a.copy(this.world([x, y, z], _a)).distanceTo(cam) - w * 0.45) * (1 + 0.8 * this.gather); if (k > 0.01) S.add(_a, w, 1.0 * k, 0.60 * k, 0.30 * k, 0, 0, 0); }
    { const beat = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(now * 1.4)) ** 3; S.add(this.world([0, TOP + SPIRE + 4, PALACE.z], _a), Math.max(4, d * 0.0024 * lens), 11 * beat, 2.0 * beat, 0.8 * beat, 0, 0, 0); }
    if (this.recoil > 0.86) for (const q of this.away.salvo) if (q.on) S.add(_a.copy(q.from).addScaledVector(q.dir, 130), 170, 9, 5, 2, 0, 0, 0); if (!this.up) return;
    // (the smoke of its towers: one body from each)
    for (const b of this.burning) { const V = this.C.ribbons?.wind, t = this.age - b.since; if (V) this.C.scars?.place?.(S, this.world(b.at, _a), 5, 0, t < 14 ? 1 : 0.6, (b.at[0] * 0.013 + b.at[2] * 0.007 + 9) % 1, t, 1e6, 26, 46, 20, 110, V.x - this.vel.x * 0.7, V.z - this.vel.z * 0.7, -1e4, cam, now, 60); } if (!game.boss?.film) this._wanted(S, cam, now, d);
  }
  _wanted(S, cam, now) { const G = game.boss; if (!G?.shows?.(this)) return; const k = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 2.6)), n = G.now, lens = clamp((game.camera?.fov ?? 55) / 55, 0.2, 1); for (const e of this.slots) if (e.alive && !e.shut && (n === 0 ? e.fortI < 4 : n === 1 && e.fortI >= KNEE1 && e.fortI < CORE)) { const d = e.pos.distanceTo(cam); if (d > 7000) continue; _b.subVectors(cam, e.pos).normalize(); S.add(_a.copy(e.pos).addScaledVector(_b, 74), Math.max(8, d * 0.0062 * lens), 15 * k, 1.5 * k, 0.8 * k, 0, 0, 0); } }
}
const _g9 = [0, 0, 0], grayOf = (l, k) => { const m = (l[0] + l[1] + l[2]) / 3; _g9[0] = k * (0.35 * l[0] + 0.65 * m * 0.94); _g9[1] = k * (0.35 * l[1] + 0.65 * m); _g9[2] = k * (0.35 * l[2] + 0.65 * m * 1.08); return _g9; };
let env0 = 0, env1 = 0; const shine = k => { const S = game.jet?.scene; if (!S || game.jet.studio) return; if (Math.abs(k) > 0.004) { if (S.environmentIntensity !== env1) env0 = S.environmentIntensity; env1 = S.environmentIntensity = env0 * (1 + 2.0 * k); } else if (env1) { if (S.environmentIntensity === env1) S.environmentIntensity = env0; env1 = 0; } };
const HALOS = [[0, 330, 0, 900, 0.07], [0, 160, -1000, 620, 0.09], [0, -90, 0, 1100, 0.08]], STAYS = 4.5, ROOF9 = 578, HOTC = [1.6, 0.9, 0.4], REDC = [1.5, 0.22, 0.10], WAYS9 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.7, 0, 0.7], [-0.7, 0, 0.7], [0.7, 0, -0.7], [-0.7, 0, -0.7], [0, 1, 0], [0, -1, 0]];
void DEG; void HIP; void halfAt;
// One of them for the whole game, made when it is first wanted: `count(C)` -> it, and `C.spawnCount({ film, part, gone })`: there, and on the stage
export const count = C => { C.countinghouse ??= new Countinghouse(C); C.spawnCount ??= (o = {}) => { const F = C.countinghouse.send(o); F.show(!!o.film); return F; }; return C.countinghouse; };
export { unhide };
