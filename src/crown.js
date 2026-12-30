// The Crown in the fight, the seventh act's boss (docs/BOSSES.md): a ring of black spires a mile wide that hangs over Halcyon and drinks its light. It makes no sound. It is the ceiling of everything he does down there.
// It is one of the great ships (src/fortress.js has the locks and what touches it) and takes the Nightwharf's place in the fight while it is there (`take`, `off`). Its shape: src/crown-shape.js; how it is drawn: src/crown-look.js; its light: src/crown-light.js; what hangs over
// the city the whole act: src/crown-far.js (the same meshes); its bar, its film, its great blows: src/boss.js, out of STAGE below.
//
//   1  six Needles come down on cables into six squares and streets (SITES) and draw the light out of the houses round them: a quarter goes dark from the Needle's foot outward (scenery.city.lights.patch), the Hush lies over it, no lock there: the gun, down the avenue, at
//      its claws. Hit, it lets go and whips up, and the light comes back
//   2  its spires fold out like a hand, the ring turns; ten lenses along its inner side look for him, four at a time, with beams of cold light. While one shines it can be hit for all it is worth; dark, a quarter. Six of the ten
//   3  the Counting Room opens like an eye: twelve jars in a round, eleven full: eleven cities. He shoots the lids off, not the lights. And the whole ring begins to sit down on the roofs
//   the end      everything goes dark, all of it, city and ring; one breath; then the jars, one after another; the light comes down like slow snow and where it lands windows come on, from the middle out to the hills; the Crown, empty, slides out over the bay, tips, goes
//                in edge first and stands there like a gate, and the sun comes up through it. It never falls on the city
// Its great blows: `hush` (a ring of dark runs out over the roofs: a house between, or over the band; whoever it catches has no lamp, no display and no engine for four seconds), `beam` (straight down out of its mouth, and it wanders after him: keep moving, or round a corner), `fall`
// (spires let go: out of the rings on the street).
// combat.spawnCrown({ film: true | false, gone: [numbers of PARTS that are gone] (a checkpoint), calm: true (no blows, no beams) }) after `behind('crown').crown(C)`. News: 'crown', 'crown:part', 'crown:phase', 'crown:step' ({ step }), 'crown:foot' ({ k, name }: a Needle has set its foot), 'crown:loose' ({ k, name, left }),
// 'crown:lid' ({ left }), 'crown:caught' (the Hush has him), 'crown:jars', 'crown:drowns', 'crown:down'.
import * as THREE from 'three';
import { game } from './game.js';
import { SFX } from './sounds.js';
import { Fortress, BIG } from './fortress.js';
import { NAME, PARTS, CORE, FIRST_LENS, NEEDLES, LENSES, JARS, SPIRES, SPIRE, NEEDLE, MIDR, HOME, BARE, LOW, LEAST, BONES, B, spireAt, lensAt, jarAt, HARP, JARR, solid, pose, makeBones } from './crown-shape.js';
import { theCrown, wantCrown, readyCrown, middleAt, cityUnder, tallOf } from './crown-far.js';
import { CrownMeshes } from './crown-look.js';
import { LANDS } from './crown-light.js';

const DEG = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, ease = t => t * t * (3 - 2 * t), wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, x) => ease(clamp((x - a) / (b - a))), lerp = (a, b, t) => a + (b - a) * t;
const NOW = { lag: 0 }, has = n => !!SFX[n]?.files?.length, hear = (name, pos, gain = 1, ref = 5000, more) => { try { return game.sound?.play?.(name, { pos, gain, ref, ...more }) ?? null; } catch (e) { return null; } }, cry = (a, b, pos, gain, ref = 8000, more = NOW) => has(a) ? hear(a, pos, gain, ref, more) : b ? hear(b, pos, gain, ref, more) : null;
const SOUNDS = { rise: ['crownDescends', 'lightsOut'], 0: ['needleOff', 'lightsOn', 'hushWave', 'beamOn'], 1: ['hushWave', 'beamOn', 'spireFalls', 'glassBursts'], 2: ['beamOn', 'hushWave', 'spireFalls', 'jarBreaks', 'lightSnow', 'crownDrowns', 'lightsOut', 'cityCheers'] };
const warmAll = k => { const S = game.sound?.clips; if (S?.warm) for (const n of SOUNDS[k] ?? SOUNDS[0]) for (const f of SFX[n]?.files ?? []) S.warm('sfx', f); };
// Where the Needles set their feet (metres from the country's middle), what a man of the town calls the place, and how far round it goes dark
export const SITES = [
  { x: -1500, z: -4500, name: 'Court Square', r: 1150 }, { x: 2300, z: -3300, name: 'the Crescent', r: 1500 }, { x: 590, z: -3000, name: 'Founders\' Landing', r: 950 },
  { x: -1500, z: -1500, name: 'Clock Square', r: 1150 }, { x: -4500, z: -1300, name: 'Oldwater', r: 1700 }, { x: -3000, z: -3000, name: 'Penny Square', r: 1150 },
];
// where a spire that lets go may come down: squares, the river, the park, the bay; nowhere else
const OPEN = [[-3000, -1500], [-1500, -1500], [0, -1500], [-3000, -3000], [-1130, -3000], [0, -3000], [-3000, -4500], [-1500, -4500], [0, -4500], [960, -1800], [930, -2600], [1080, -3300], [1330, -4100], [-600, 100], [-1900, 200], [900, 300], [-1700, -7000], [-600, -6500], [-3000, 100], [2100, 200]];
export const LOOKS = 6, FALLS = 25, JARS_GO = 1.9, HUSH_V = 330, HUSHED = 4.0, BEAM = { r: 60, secs: 6.5, reach: 1450 }, FALL_R = 120;          // (how many lenses have to go; seconds; seconds after the end begins till the first jar goes; metres a second; seconds without anything; the beam's half width, how long, how far from under the middle; how far from a spire's foot it takes him)
const part = (k, id, o) => ({ ...BIG[k], id: 'crown-' + id, worth: 0, gunRange: 0, flakRange: 0, mslRange: 0, mslMin: 0, ...o });
export const KINDS = {
  launcher: part('launcher', 'needle', { name: 'Needle', many: 'Needles', tag: 'NEEDLE', armour: 165, score: 500, radius: 38, blast: 2.2 }),
  engine: part('engine', 'lens', { name: 'Lens', many: 'lenses', tag: 'LENS', armour: 112, score: 450, radius: 34, blast: 3 }),
  core: part('core', 'lids', { name: 'Counting Room', many: 'rooms', tag: 'THE LIDS', armour: 820, score: 3000, radius: 84, blast: 2 }),
};
const SHUT = { launcher: { ...KINDS.launcher, tag: 'NEEDLE, COMING DOWN' }, engine: { ...KINDS.engine, tag: 'LENS, DARK' }, core: { ...KINDS.core, tag: 'IT\'S SHUT' } };
// what is said about it and by it: [who, the words, how] (tools/crownlines.mjs writes them out for the voices)
export const CROWN_LINES = {
  cnHow: ['dispatch', 'Six needles in my streets, hon. Go down the avenue and shoot \'em in the claws.', 'dry, quick, sure'], cnGuns: ['awacs', 'No lock down there, it\'s all dark. Use your gun, Ember One.', 'quick, level'],
  cnHush: ['awacs', 'Something dark\'s coming across the roofs! Get a building between you and it!', 'urgent'], cnBeam: ['awacs', 'It\'s shining straight down! Keep moving, get around a corner!', 'urgent'], cnFall: ['dispatch', 'It\'s dropping spires! Stay out of those rings, hon!', 'sharp, loud'],
  cnCaught: ['wing', 'One? One, you\'re dark. Say something!', 'scared'], cnBack: ['wing', 'There you are. Don\'t do that.', 'relieved'],
  cnFirst: ['dispatch', 'There go the lights. No, wait. They\'re coming back! Look at that!', 'surprised, moved'], cnHalf: ['dispatch', 'Three down. I got people leaning out of windows, cheering.', 'warm, proud'], cnLast: ['dispatch', 'That\'s all six. Town\'s lit. Now it looks mad.', 'dry'],
  cnTurn: ['evensong', 'It\'s opening its hand. Those lenses are looking for you. Hit one while it shines, Ember One.', 'quiet, quick, sure'], cnLens: ['wing', 'You blinded one! It didn\'t like that.', 'thrilled'], cnFour: ['awacs', 'Four lenses out. It\'s half blind.', 'dry, tense'],
  cnRoom: ['evensong', 'Eleven jars. Those are cities, Ember One. Shoot the lids. Not the lights.', 'very quiet, shaken'], cnSits: ['dispatch', 'It\'s coming down on my roofs. Whatever you\'re gonna do, do it quicker.', 'tight, controlled'],
  cnCapt0: ['broker', 'Good evening, Halcyon. Nobody signed. That\'s fine. We\'ll just take it, then.', 'velvet, smiling'], cnCapt1: ['broker', 'Those were only the straws, friend. Let\'s have a look at you.', 'velvet, a little less smiling'], cnCapt2: ['broker', 'Now, that\'s private. That\'s other people\'s property. Let\'s talk!', 'the smile slipping'],
  cnHit1: ['broker', 'See? It\'s so much quieter with the lights off.', 'gentle, pleased'], cnMiss1: ['broker', 'You\'re a hard man to do something nice for.', 'velvet, amused'], cnHit2: ['broker', 'We can stop anytime you like. Just say the number.', 'velvet'], cnMiss2: ['broker', 'You know, everybody signs in the end.', 'velvet, tired'],
  cnHands: ['broker', 'Don\'t. Don\'t! Do you know what those are worth?', 'shouting, lost his smile'], cnFalls: ['awacs', 'Everything just went out. Everything. Ember One?', 'very quiet'], cnSnow: ['dispatch', '...Oh. Oh, look at that.', 'barely a voice'],
};
const STAGE = {
  name: NAME, line: 'A mile across. It never makes a sound', music: 'crown', half: [800, 280, 800], mid: 0, tint: [1.5, 1.3, 1.7], thick: 0.55, glow: [0.010, 0.012, 0.022], shape: 'round', nearest: 1500, swing: 1.9, gaze: 48, guide: true, guard: true, lens: [1.0, 1.22], horn: 'crownDescends', quiet: 9,
  tips: [[800, 0, 0], [-800, 0, 0], [0, 0, 800], [0, 0, -800], [566, 0, 566], [-566, 0, 566], [566, 0, -566], [-566, 0, -566], [0, 350, 0], [0, -150, 0]],
  steps: [{ kinds: ['launcher'], need: NEEDLES }, { kinds: ['engine'], need: LOOKS }, { heart: true }], says: [['cnCapt1', 'broker', CROWN_LINES.cnCapt1[1]], ['cnCapt2', 'broker', CROWN_LINES.cnCapt2[1]]],
  film: [{ s: 3.8, own: 'dusk', fov: 60 }, { s: 6.6, own: 'comes', fov: 66 }, { s: 3.8, own: 'speck', fov: 60 }], short: [{ s: 4.4, own: 'comes', fov: 66 }], station: { bow: 215, up: -190, fills: 0.56, aim: 10 },
  end: [{ s: 5.2, own: 'dark', fov: 58 }, { s: 7.4, own: 'snow', fov: 62 }, { s: 10.4, own: 'gate', fov: 52 }], after: { bow: 90, up: 420, fills: 0.40, aim: 0 },
  blow: { every: 23, first: 17, gap: 8,
    by: {
      hush: { kind: 'ship', id: 'hush', from: [0, -148, 0], awe: true, share: 16, wait: 5.0, word: 'GET A BUILDING BETWEEN', clear: 'COVERED: STAY THERE', toast: 'All its lamps just went out', say: ['cnHush', 'awacs', CROWN_LINES.cnHush[1]], hits: ['cnHit1', 'broker', CROWN_LINES.cnHit1[1]], misses: ['cnMiss1', 'broker', CROWN_LINES.cnMiss1[1]] },
      beam: { kind: 'ship', id: 'beam', from: [0, -148, 0], awe: true, share: 56, wait: 4.8, word: 'KEEP MOVING: IT FOLLOWS YOU', clear: 'CLEAR OF IT: KEEP GOING', toast: 'Its mouth is lighting up', say: ['cnBeam', 'awacs', CROWN_LINES.cnBeam[1]], hits: ['cnHit2', 'broker', CROWN_LINES.cnHit2[1]], misses: ['cnMiss2', 'broker', CROWN_LINES.cnMiss2[1]] },
      fall: { kind: 'ship', id: 'fall', from: [0, 0, 0], awe: true, share: 52, wait: 4.8, word: 'OUT OF THE RINGS', clear: 'CLEAR OF THE RINGS', toast: 'It\'s letting go of its spires', say: ['cnFall', 'dispatch', CROWN_LINES.cnFall[1]], hits: ['cnHit2', 'broker', CROWN_LINES.cnHit2[1]], misses: ['cnMiss1', 'broker', CROWN_LINES.cnMiss1[1]] },
    } },
};
for (const b of Object.values(STAGE.blow.by)) b.after = 'It has to catch its breath: go now';
export const CROWN = {
  name: NAME, news: 'crown', stage: null, scale: 1, loop: 'crownLoop', parts: PARTS, core: CORE, kinds: KINDS, lines: CROWN_LINES, solid, opens: 1e9, guns: { easy: 0, normal: 0, hard: 0 }, pay: 2400, reach: 1130, muzzle: [42, 4.2], falls: FALLS,
  say: { found: `${NAME}: take it apart`, open: 'The Counting Room is open', falls: 'Everything\'s gone dark', down: `${NAME} is gone`, bare: 'SHOOT THE LIDS OFF' }, make: (far, many, C) => new Look(far, C), rows: null, beams: null,
};
const LENS = { easy: { held: 1.6, on: 3, secs: 6.5, turn: 0.12, dmg: 0.5 }, normal: { held: 2.0, on: 4, secs: 6.5, turn: 0.15, dmg: 0.6 }, hard: { held: 2.4, on: 4, secs: 6.0, turn: 0.19, dmg: 1.0 } }, WARM = 1.5;          // (how many shine at once, for how long, how quick they turn after him, what they take every quarter of a second, after how many seconds on him one blinks; seconds from the first glimmer till they hurt)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _1 = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), COLD = [0.55, 0.78, 1.1], SEEK = [0.72, 0.88, 1.1], NEEDLE_L = [0, -NEEDLE.joint, 0], VIAL = [0, -126, 0];

// (what src/fortress.js asks of a ship's look; the meshes themselves are shared with what hangs over the city: src/crown-far.js)
class Look {
  constructor(far, C) { this.far = far; this.C = C; this.life = { value: new Float32Array(18).fill(1) }; this.lights = { value: 1 }; }
  get L() { const W = theCrown() ?? wantCrown(); if (W) { W.L.life.value = this.life.value; return W.L; } return this.own ??= new CrownMeshes(this.far ?? {}); }
  get all() { return []; } hide() { theCrown()?.hide(); } *ahead() { yield* this.L.ahead(); } build() { if (globalThis.document) { this.L.build(); theCrown()?.more(); } }
}

export class Crown extends Fortress {
  constructor(combat) {
    const slots = combat.enemies.slice(-PARTS.length), was = slots.map(e => ({ fort: e.fort, own: e.own, fortI: e.fortI, box: e.box, plain: e.plain })), S = { ...CROWN }; super(combat, combat.jet?.far, (s, n) => combat._many?.(s, n), slots, S); this.fierce = 1.0; this.farOff = 30; this.lastsFor = 24; this.ownShade = true;
    slots.forEach((e, i) => Object.assign(e, was[i])); this.was = was; this.base = new THREE.Vector3(); this.bones = makeBones(); this.inverse = makeBones(); this.left = PARTS.map(() => true);
    this.N = Array.from({ length: NEEDLES }, () => ({ go: 0, u: 0, t: 0, drunk: 0, wob: 0, at: new THREE.Vector3(), tip: new THREE.Vector3(0, -1, 0), on: null })); this.E = Array.from({ length: LENSES }, () => ({ on: 0, t: -1, held: 0, to: new THREE.Vector3(0, -1, 0) })); this.J = Array.from({ length: JARS }, () => ({ k: 1, off: -1 }));
    this.S9 = Array.from({ length: 3 }, () => ({ i: -1, t: -1, x: 0, z: 0, y: 0, m: new THREE.Matrix4(), from: new THREE.Vector3(), q0: new THREE.Quaternion(), stuck: false, hit: false }));
    this.st = { fold: 0, open: 0, t: 0, needles: this.N.map(() => null), off: new Array(SPIRES).fill(null) }; this.foot = new THREE.Vector3(); this.mouth = new THREE.Vector3(); this.room = new THREE.Vector3(); this.axis = new THREE.Vector3(0, 0, 1);
    S.solid = (x, y, z, pad = 0) => solid(x, y, z, pad, this.inverse, this.st); this.leadAt = null; this.step = 0; this.reset();
  }
  reset() {
    this.spin = 0; this.turn = this.turn ?? 0; this.sit = 0; this.drop = 0; this.gap = 0; this.lean = 0; this.slide = 0; this.full = 0.15; this.flash = 0; this.dim = 1; this.gather = 0; this.lastBlow = ''; this.blowN = 0; this.told1 = false; this.cried = false; this.shutT = -99; this.blackT = 0; this.lids = 0; this.beamK = 0; this.waveR = -1; this.lookIn = 0; this.eyeT = 0; this.missT = 0; this.lensT = 2; this.seenIt = false; this.snapT = 0; this.hurtB = 0;
    this.st.fold = this.st.open = 0; this.left.fill(true); for (const n of this.N) { n.go = 0; n.u = n.drunk = n.wob = n.t = 0; } for (const e of this.E) { e.on = 0; e.t = -1; } this.J.forEach((j, k) => { j.k = k < JARS - 1 ? 1 : 0; j.off = -1; }); for (const s of this.S9) { s.i = -1; s.stuck = false; } this.st.off.fill(null); this.st.needles.fill(null);
  }
  // Made while its briefing is read: its shapes, and its shaders are ordered, or the film of its coming would wait for them on its first frame
  *ahead() {
    warmAll('rise'); yield* readyCrown();
  }
  // (whoever was quicker than the briefing: what isn't made yet is made in flight, a step a frame)
  more() { if (this.madeAll || !globalThis.document) return; const g = this.rest9 ??= this.ahead(); if (g.next().done) { this.rest9 = null; this.madeAll = !!theCrown()?.L.near; } }
  _say(key, wait = 0.5, pri = 5) { const l = this.S.lines[key]; if (!l || this.silent || (l[0] === 'wing' && !(this.C.friendsUp > 0))) return; try { game.sound?.say?.(key, { who: l[0], text: l[1], pri, wait, ttl: 7, every: 60 }); } catch (e) { /* only words */ } }
  // Into the Nightwharf's place, and out of it again
  take() { const C = this.C; if (C.fortress === this) return; C.fortress.clear(); this.lent = C.fortress; this.slots.forEach((e, i) => { e.fort = this.S.parts[i]; e.own = this; e.fortI = i; e.box = 6500; e.plain = true; }); C.fortress = this; const W = theCrown() ?? wantCrown(); if (W) W.held = this; }
  off() { const C = this.C, W = theCrown(); if (W?.held === this) { W.held = null; W.hide(); W.L.mend(); } if (C.fortress !== this) return; C.fortress = this.lent; this.slots.forEach((e, i) => { e.shut = false; Object.assign(e, this.was[i]); }); this._black(false); }
  due() { return false; }
  // o: gone: the numbers of the parts that are gone already (a checkpoint); calm; radio: false
  send(o = {}) {
    this.look.build(); this.take(); this.reset(); const P = this.C.player.pos, O = game.scenery?.crown; middleAt(P, LOW, _a); this.base.set(_a.x - HOME[0], 0, _a.z - HOME[1]); this.turn = o.turn ?? 0; this.sending = true; Fortress.prototype.send.call(this, { x: _a.x, z: _a.z, y: LOW, heading: 0, speed: 0, radio: false, calm: o.calm, loop: false }); this.sending = false; this.silent = o.radio === false; this.pos.copy(_a); this.water = 12;
    this.calm = !!o.calm; this.hot = !o.calm; this.said = 9; if (O) this.show0 = O.show; if (theCrown()) theCrown().L.mend(); for (const e of this.slots) e.shut = true;
    for (const i of o.gone ?? []) { const e = this.slots[i]; if (!e || i === CORE) continue; e.alive = false; this.left[i] = false; this.look.life.value[e.fort.tag] = 0; } const L = this._lights(); if (L) { for (const p of L.patch) p.k = 0; L.ring.k = 0; L.back.r = 0; L.all = 1; }
    this._place(); this._pose(); for (const e of this.slots) this._ride(e); this.step = 0; this.dist = this.pos.distanceTo(P); this.needlesFrom = o.film ? 1e9 : 0.5; return this;
  }
  clear() { const was = this.busy || this.hulk; super.clear(); this.leadAt = null; this._black(false); if (was) { const L = this._lights(); if (L) { for (const p of L.patch) p.k = 0; L.ring.k = 0; L.back.r = 0; L.all = 1; } const H = game.scenery?.heard; if (H) H.crown = H.needle = 0; } if (!this.sending) { this.hulk = false; this.reset(); this.off(); } }
  shift(v) { super.shift(v); this.base.add(v); this.foot.add(v); for (const s of this.S9) s.from.add(v); }
  _lights() { return game.scenery?.city?.lights ?? game.missions?.job?.lights ?? this.lights9 ?? null; }
  _w(x, z, y, out) { return out.set(this.base.x + x, y, this.base.z + z); }
  _ground(x, z) { return Math.max(0, this.C.ground?.(x, z) ?? 0); }
  // Onto the stage: the film of its coming (or none: from a checkpoint), its name, the wide bar
  show(film = true) {
    this.S.stage = STAGE; if (film) { this.drop = BARE - LOW; this.pos.y = BARE; this._place(); } const G = game.boss; G?.raise?.({ id: 'crown', F: this, film }); if (film && !G?.film) { this.drop = 0; this.pos.y = LOW; this._place(); this._handed(); } if (!film || !G?.film) this.needlesFrom = 0.4;
    if (film) { cry('crownDescends', 'bossHorn', this.pos, 1.1, 9000); this._say('cnCapt0', 4.2, 8); } if (this.count('launcher')) this._say('cnHow', film && G?.film ? 14.6 : 2, 6); return this;
  }
  // The half minute before it, 0 to 1: the air goes still, the light sinks
  omen(k) { game.boss?.omen?.(k, has('crownDescends') ? 'bossGroan' : 'bossGroan'); if (k > 0.05) warmAll('rise'); const O = game.scenery?.crown; if (O) { O.y = lerp(BARE, BARE - 60, ease(clamp(k))); O.beam = 0.55 * (1 - k); O.full = 0.25 + 0.3 * k; } }
  _handed() { const G = game.boss; if (!G || !game.flight || G.film) return; G.film = { eye: new THREE.Vector3(), shots: [], spot: null }; try { G._stand(game.flight); } catch (e) { /* no flight: a test */ } finally { G.film = null; } }
  count(kind) { let n = 0; for (const e of this.slots) if (e.fort.kind === kind && this.left[e.fortI]) n++; return n; }
  get health() { if (!this.up) return 0; let have = 0, all = 0; for (const e of this.slots) { all += e.maxHp; have += this.left[e.fortI] ? (e.fortI === CORE && this.phase === 'armoured' ? e.maxHp : Math.max(0, e.hp)) : 0; } return all ? have / all : 0; }
  get open() { return 0; } set open(v) { /* no leaves of that sort */ }

  // ---------------------------------------------------------------- where it hangs
  _fly(dt) { this.turn = wrapPi(this.turn + this.spin * dt); this.heading = this.turn; this.vel.set(0, 0, 0); this.speed = 0; const y = LOW + this.drop - (LOW - LEAST) * this.sit; this.vel.y = dt > 0 ? clamp((y - this.pos.y) / dt, -120, 60) : 0; this.pos.y = y; }
  _place() { this.quat.setFromAxisAngle(Y, this.turn); if (this.lean) this.quat.premultiply(_q.setFromAxisAngle(this.axis, this.lean)); this.fwd.set(0, 0, -1); this.body.compose(this.pos, this.quat, _1); this.inv.copy(this.body).invert(); this.halves[0].copy(this.body); this.halves[1].copy(this.body); this.mouth.set(0, -148, 0).applyMatrix4(this.body); this.room.copy(this.pos); }
  world(at, out) { return out.set(at[0], at[1], at[2]).applyMatrix4(this.body); }
  _pose() { const s = this.st; s.t = this.age ?? 0; for (let k = 0; k < NEEDLES; k++) s.needles[k] = this.N[k].u > 0 ? this.N[k] : null; for (const q of this.S9) if (q.i >= 0) s.off[q.i] = q.m; pose(this.bones, s); for (let i = 0; i < BONES; i++) this.inverse[i].copy(this.bones[i]).invert(); }
  _ride(e) { const i = e.fortI; if (i < NEEDLES) e.pos.set(...NEEDLE_L).applyMatrix4(this.bones[B.needle + i]).applyMatrix4(this.body); else if (i === CORE) e.pos.copy(this.room); else this.world(e.fort.at, e.pos); e.vel.copy(this.vel); e.fwd.copy(this.fwd); e.quat.copy(this.quat); e.dist = e.pos.distanceTo(this.C.player.pos); }

  _fight() { /* it has no guns: it's the light it wants, and it looks for him with that */ }

  // ---------------------------------------------------------------- the Needles
  // one of them: 0 at home, 1 coming down, 2 it holds on and drinks, 3 it has let go and whips up
  _needles(dt) {
    const L = this._lights(); let drunk = 0; this.needlesFrom -= dt;
    for (let k = 0; k < NEEDLES; k++) {
      const n = this.N[k], q = SITES[k], alive = this.left[k]; if (n.go === 0 && alive && this.step === 0 && this.needlesFrom < -0.9 * k && this.phase === 'armoured' && !this.film0) { n.go = 1; n.t = 0; }
      if (n.go) {
        n.t += dt; if (n.go === 1) { n.u = Math.min(1, n.u + dt / 7.5); if (n.u >= 1) { n.go = 2; n.t = 0; this.C.emit('crown:foot', { k, name: q.name }); this._w(q.x, q.z, 16, _c); cry('bombHit', 'strikeNear', _c, 0.7, 2600); for (let i = 0; i < 10; i++) this.C._spawn('dust', _c, rnd(60), 10 + 20 * Math.random(), rnd(60), 3, 20, 90); } }
        else if (n.go === 2) n.drunk = Math.min(1, n.drunk + dt / 16); else { n.u = Math.max(0, n.u - dt / 4.2 * (0.35 + 1.2 * n.u)); n.drunk = Math.max(0, n.drunk - dt / 3.2); n.wob = Math.max(0, n.wob - dt / 4); if (n.u < 0.004) { n.u = 0; n.go = 0; n.gone = true; } }
        if (n.u > 0) {          // (first out over the roofs, then straight down between the houses)
          const w = spireAt(k * 4), h = ease(clamp(n.u / 0.62)), v = ease(clamp((n.u - 0.40) / 0.60)); _a.set(Math.sin(w) * MIDR, NEEDLE.hang, -Math.cos(w) * MIDR).applyMatrix4(this.body); this._w(q.x, q.z, 0, _b); const y1 = this._ground(_b.x, _b.z) + NEEDLE.long - 2; _c.set(lerp(_a.x, _b.x, h), lerp(_a.y, y1, v), lerp(_a.z, _b.z, h)); n.world ??= new THREE.Vector3(); n.world.copy(_c);
          n.at.copy(_c).applyMatrix4(this.inv); const s = n.go === 3 ? 0.42 * n.wob : 0.05 * Math.sin(Math.PI * h); n.tip.set(s * Math.sin(n.t * 6.1 + k), -1, s * Math.cos(n.t * 5.3 + k)).normalize().applyQuaternion(_q.copy(this.quat).invert());
        }
      }
      drunk += n.drunk; if (L?.patch) { const p = L.patch[k]; p.x = q.x; p.z = q.z; p.r = 60 + (q.r + 200) * Math.sqrt(n.drunk); p.k = n.drunk > 0.002 ? Math.min(1, n.drunk * 9) : 0; }
    }
    const want = 0.15 + 0.85 * clamp(drunk / 4) * (this.step === 0 ? 1 : 0) + (this.step > 0 ? 0.4 : 0); this.full += (want - this.full) * Math.min(1, dt * 0.7);
  }

  // ---------------------------------------------------------------- the lenses
  _lenses(dt) {
    const C = this.C, P = C.player, K = LENS[C.level?.id] ?? LENS.normal, live = this.step >= 1 && this.up && !this.calm && !this.film0 && !P.dead, b = game.boss?.b, quiet = !live || this.gather > 0.1 || this.gap > this.gapFull - 1.5 || this.st.fold < 0.8; let inIt = false;
    if ((this.lensT -= dt) <= 0 && !quiet) {          // (the next ones: those that can see him best, not the ones that have just shone)
      this.lensT = K.secs + 1.2; const L = this.pick9 ??= []; L.length = 0; for (let k = 0; k < LENSES; k++) if (this.left[FIRST_LENS + k] && this.E[k].t < 0) { const e = this.slots[FIRST_LENS + k]; e.want9 = Math.random() * 0.8 + (k === this.lastLens ? -1 : 0) - 0.0002 * e.dist + (C.landBetween?.(e.pos, P.pos) ? -0.5 : 0); L.push(k); } L.sort((x, y) => this.slots[FIRST_LENS + y].want9 - this.slots[FIRST_LENS + x].want9); const n = Math.max(2, K.on - (this.step === 2 ? 1 : 0)); for (let i = 0; i < Math.min(n, L.length); i++) { const q = this.E[L[i]]; q.t = 1e-4; q.held = 0; q.to.subVectors(P.pos, this.slots[FIRST_LENS + L[i]].pos).normalize(); q.to.x += rnd(0.25); q.to.y += rnd(0.12); q.to.z += rnd(0.25); q.to.normalize(); this.lastLens = L[i]; } if (L.length) cry('beamOn', 'beamStart', this.pos, 0.5, 5000);
    }
    for (let k = 0; k < LENSES; k++) {
      const q = this.E[k], e = this.slots[FIRST_LENS + k]; if (!this.left[FIRST_LENS + k]) { q.on = 0; q.t = -1; continue; } if (q.t >= 0) { q.t += dt; if (q.t > K.secs || !live || b && this.gather > 0.3) q.t = -1; } const want = q.t < 0 ? 0 : q.t < WARM ? 0.30 * q.t / WARM : 1; q.on += clamp(want - q.on, -2.2 * dt, 1.6 * dt); if (q.t < 0) continue;
      _a.subVectors(P.pos, e.pos).normalize(); const dot = clamp(q.to.dot(_a), -1, 1), off = Math.acos(dot); if (off > 1e-3) { const s = Math.min(1, K.turn * dt / off); q.to.lerp(_a, s).normalize(); }
      if (q.t > WARM && !(P.invuln > 0) && !P.dead) { _b.subVectors(P.pos, e.pos); const s = _b.dot(q.to), d = _b.addScaledVector(q.to, -s).length(); if (s > 20 && s < 1700 && d < 24 + 0.022 * s && !C.landBetween?.(e.pos, P.pos)) { inIt = true; if ((q.held += dt) > K.held) q.t = K.secs; } }          // (it has looked its fill: it blinks, and he's rid of it)
    }
    this.lit9 = inIt; if (inIt && (this.hurtB -= dt) <= 0) { this.hurtB = 0.25; C._hurt(K.dmg, 'gun'); if (!this.told1) { this.told1 = true; C.toast('Out of its light!', 'bad'); } } else if (!inIt) this.hurtB = Math.min(this.hurtB, 0.1);
  }

  // ---------------------------------------------------------------- the Counting Room
  _room(dt) {
    const c = this.slots[CORE]; if (this.phase !== 'open') { this.st.open += clamp((this.lookIn > 0 ? 0.25 : 0) - this.st.open, -0.4 * dt, 0.4 * dt); return; } this.eyeT += dt; this.missT = (this.missT ?? 0) + dt; const u = this.eyeT % 15, want = this.gather > 0.4 ? 0.12 : this.gap > 0 || u < 11 ? 1 : 0.12; this.st.open += clamp(want - this.st.open, -0.55 * dt, 0.75 * dt); this.sit = Math.min(1, this.sit + dt / 170);
    const n = Math.min(JARS - 1, Math.floor((1 - Math.max(0, c.hp) / Math.max(1, c.maxHp)) * (JARS - 1) + 1e-6)); while (this.lids < n) { this.lids++; let best = -1, near = 1e9; for (let k = 0; k < JARS - 1; k++) if (this.J[k].off < 0) { const d = this._jar(k, _a).distanceToSquared(this.C.player.pos); if (d < near) { near = d; best = k; } } if (best < 0) break; const j = this.J[best]; j.off = 0; this._jar(best, _a); cry('glassBursts', 'steelBreaks', _a, 0.9, 3500); this.flash = Math.max(this.flash, 0.5); for (let i = 0; i < 7; i++) this.C._spawn('bit', _a, rnd(70), 60 + rnd(50), rnd(70), 2.4, 3, 1); this.C.emit('crown:lid', { left: JARS - 1 - this.lids }); this.C.toast(this.lids < JARS - 1 ? `Lid off: ${JARS - 1 - this.lids} left` : 'That\'s all of them', 'good'); }
    if (!this.cried && c.hp < c.maxHp * 0.5) { this.cried = true; this._say('cnHands', 0.2, 7); } if (!this.sat && this.sit > 0.10) { this.sat = true; this._say('cnSits', 0.5, 6); this.C.toast('It\'s sitting down on the roofs', 'bad'); }
  }
  _jar(k, out) { const w = jarAt(k); return out.set(Math.sin(w) * JARR, 0, -Math.cos(w) * JARR).applyMatrix4(this.body); }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    if (!this.busy) return; const G = game.boss, blow = G?.F === this ? G.b : null, film = G?.F === this && !!G.film && !G.film.end && !G.film.glimpse; if (this.film0 && !film) { this.drop = 0; this.needlesFrom = 0.2; } this.film0 = film; if (this.phase === 'falling') { this._black(false); super.update(dt); return; }
    this.more(); if (film) this._comes(dt); const S = this.step, f = this.st.fold; this.st.fold = clamp(f + (S >= 1 ? dt / 3.6 : -dt)); this.spin += ((S >= 1 ? (S === 2 ? 0.030 : 0.046) : 0) - this.spin) * Math.min(1, dt * 0.5); if (this.gap > 0) this.gap -= dt; const g9 = blow && blow.stage === 'gather' ? clamp(blow.t / blow.wait) : 0; this.gather += ((g9 > 0 ? 1 : 0) - this.gather) * Math.min(1, dt * 2.4); this.flash = Math.max(0, this.flash - dt / 0.9);
    super.update(dt); if (!this.up) return; this._needles(dt); this._pose(); this._lenses(dt); this._room(dt); this._spires(dt); this._strings(dt); this._open(); for (const e of this.slots) { this._ride(e); if (!this.left[e.fortI]) e.alive = false; } for (const j of this.J) if (j.off >= 0) j.off += dt;
    if (this.blackT > 0) { this.blackT -= dt; if (this.blackT <= 0) { this._black(false); this._say('cnBack', 0.3, 5); } else if (game.flight) game.flight.choke = 0; } if ((this.warmT = (this.warmT ?? 0) - dt) <= 0) { this.warmT = 2.5; warmAll(this.step); }
    const n = this.phase === 'open' ? 2 : !this.count('launcher') ? (this.count('engine') <= LENSES - LOOKS ? 2 : 1) : 0; if (n > this.step) this._steps(n); if (this.lookIn > 0 && this.phase === 'armoured' && (this.lookIn -= dt) <= 0) this.unfold(); this._heard();
  }
  _steps(n) { this.step = n; this.C.emit('crown:step', { step: n }); if (n === 1) { this.gap = this.gapFull = 5; this.lensT = 5.5; cry('ringGrinds', 'hullGroan', this.pos, 1.1, 9000); this._say('cnTurn', 5.2, 7); } if (n === 2 && this.phase === 'armoured') this.lookIn = 2.4; }
  _heard() { const H = game.scenery?.heard; if (!H) return; H.crown = clamp(1.2 - this.dist / 3200) * (0.25 + 9 * Math.abs(this.spin)); let d = 1e9; for (let k = 0; k < NEEDLES; k++) if (this.N[k].go === 2) d = Math.min(d, this.slots[k].dist); H.needle = clamp(1.15 - d / 1300); }
  _comes(dt) { const G = game.boss, t = G.film.t, all = G.film.all; this.drop = (BARE - LOW) * (1 - smooth(all < 6 ? 0 : 2.4, all < 6 ? 3.6 : 10.0, t)); void dt; }
  // which of it can be hit for all it is worth
  exposed(e) { const i = e.fortI; if (i < NEEDLES) return this.N[i].go === 2 || this.N[i].go === 1 && this.N[i].u > 0.9; if (i === CORE) return this.st.open > 0.45; return this.step >= 1 && this.E[i - FIRST_LENS].on > 0.25; }
  _open() { for (const e of this.slots) { if (!this.left[e.fortI]) { e.alive = false; continue; } if (!e.alive) continue; const free = this.exposed(e) || this._chased(e) && !e.shut; if (e.shut === free || e.k === KINDS[e.fort.kind] && !free) { e.shut = !free; e.k = (free ? KINDS : SHUT)[e.fort.kind]; const m = KINDS.launcher.lockFrom ?? KINDS.engine.lockFrom; if (!e.k.lockFrom && m) e.k.lockFrom = m; } } }
  takes(e, damage) { if (this.film0) return 0; if (e.fortI === CORE) this.missT = 0; if (!e.shut) return damage * (this.gap > 0 && e.fortI >= NEEDLES ? 1.3 : 1); if (this.shutT < this.C.now - 20 || this.shutT > this.C.now) { this.shutT = this.C.now; this.C.toast(e.fortI === CORE ? 'It\'s shut: wait till it opens' : e.fortI < NEEDLES ? 'Wait till it\'s down' : 'Hit them while they shine', 'info'); } return damage * (e.fortI < NEEDLES ? 0.4 : 0.25); }
  _chased(e) { for (const m of this.C.missiles) if (m.alive && m.target === e && m.pos.distanceToSquared(e.pos) < 4e6) return true; return false; }
  telling() { if (this.phase === 'armoured' && this.step === 1) return this.E.some(q => q.on > 0.5) ? 'Hit the one that shines' : 'Wait: a lens will shine'; if (this.phase === 'open') return this.missT > 16 && this.dist < 800 ? 'Fly out, then back in' : this.st.open > 0.45 ? 'Shoot the lids off' : 'Shut: it opens in a bit'; return null; }          // (missT: seconds since he last hit the room: whoever circles right beside it never gets his nose on it)
  afterWord() { return this.phase === 'open' ? 'It\'s wide open: go in now' : this.step === 1 ? 'It has to catch its breath: go now' : 'Clear for a bit: go get a Needle'; }
  // how far a point (its own metres) is from its skin: what trembles near it does so near the ring, not in the wide air inside it (src/boss.js)
  offSkin(p) { const r = Math.hypot(p.x, p.z), a = Math.hypot(Math.max(0, r - 800, 650 - r), Math.max(0, Math.abs(p.y) - 58)), b = Math.hypot(Math.max(0, r - 90), Math.max(0, Math.abs(p.y) - 120)); return Math.min(a, b) * 2.2; }
  over() { return false; }          // (one sees through it: marks are drawn as ever)
  // What a round strikes
  stops(t) {
    if (!this.up) return false; const far = t.pos.distanceToSquared(this.pos) > this.S.reach ** 2; if (far && !this.N.some(n => n.u > 0)) return false; if (far) { let by = false; for (let k = 0; k < NEEDLES && !by; k++) by = this.N[k].u > 0 && this.N[k].world && t.pos.distanceToSquared(_d.copy(this.N[k].world).setY(this.N[k].world.y - 125)) < 340 ** 2; if (!by) return false; }
    _a.copy(t.prev).applyMatrix4(this.inv); _b.copy(t.pos).applyMatrix4(this.inv); const n = Math.max(1, Math.ceil(_a.distanceTo(_b) / 7));
    for (let i = 1; i <= n; i++) {
      _t.lerpVectors(_a, _b, i / n); if (!this.S.solid(_t.x, _t.y, _t.z, 0)) continue; _c.copy(_t).applyMatrix4(this.body); this.C._strike(_c, t.fat || 1, this.vel); if (t.by) return true;
      for (let k = 0; k < NEEDLES; k++) { const e = this.slots[k]; if (e.alive && this.N[k].u > 0 && e.pos.distanceToSquared(_c) < 62 ** 2) return e; } if (this.phase === 'open' && Math.hypot(_t.x, _t.z) < 112 && Math.abs(_t.y) < 105) return this.slots[CORE]; for (let k = 0; k < LENSES; k++) { const e = this.slots[FIRST_LENS + k]; if (e.alive && e.pos.distanceToSquared(_c) < 40 ** 2) return e; } return true;
    } return false;
  }
  _shoo(dt) { for (const f of this.C.friends) { if (!f.alive || f.pos.distanceToSquared(this.pos) > 1.7e6) continue; _t.copy(f.pos).addScaledVector(f.vel, 0.8).applyMatrix4(this.inv); if (this.S.solid(_t.x, _t.y, _t.z, 30)) f.pos.y += (f.pos.y > this.pos.y ? 130 : -110) * dt; } }
  // Its shape reaches further than any ship's: a Needle stands three kilometres from its middle
  _touch() {
    const C = this.C, P = C.player; _b.copy(P.pos).applyMatrix4(this.inv); const was = this.last, n = Math.min(6, Math.ceil(was.distanceTo(_b) / 3)); let what = 0, near = _b.lengthSq() < 1180 ** 2; if (!near) for (const q of this.N) if (q.u > 0 && Math.hypot(_b.x - q.at.x, _b.z - q.at.z) < 60) near = true;
    if (near && was.distanceToSquared(_b) < 200 ** 2 && !P.dead && !(P.invuln > 0)) for (let i = 1; i <= n && what < 2; i++) { _t.lerpVectors(was, _b, i / n); if (this.S.solid(_t.x, _t.y, _t.z, 0.3)) what = 2; else if (this.S.solid(_t.x, _t.y, _t.z, 2.4)) what = 1; } was.copy(_b);
    // (a thorn, a claw, the thin end of a spire: a scrape. The band, and the room, straight on: the end)
    if (what === 2 && (C.now < (C.mercyT ?? 0) || this._thin(_b))) what = 1; if (what === 2) { C.emit('crash', Math.round(P.speed), 'ship'); C._hurt(100, 'crash'); } else if (what === 1 && C.now >= this.hurtT) { this.hurtT = C.now + 0.9; C.emit('crash', Math.round(P.speed), 'ship'); C._strike(P.pos, 2, P.vel); C._hurt(22 * C.up.hit, 'crash'); }
  }
  _thin(p) { const r = Math.hypot(p.x, p.z); return !(r > 645 && r < 805 && Math.abs(p.y) < 60) && !(r < 110 && Math.abs(p.y) < 150); }
  // the harp: whoever flies through a string hears it, feels it, and it's gone
  _strings(dt) {
    const P = this.C.player, W = theCrown(); if ((this.snapT -= dt) > 0 || P.dead || P.invuln > 0) return; _b.copy(P.pos).applyMatrix4(this.inv); const r = Math.hypot(_b.x, _b.z); if (r > 645 || r < 90 || Math.abs(_b.y) > 80) return; const u = (655 - r) / (655 - 74); for (const up of [1, -1]) { const y = lerp(34, 66, u) * up; if (Math.abs(_b.y - y) > 7) continue; const w = Math.atan2(_b.x, -_b.z), at = w - up * 0.42 * u * (74 / Math.max(74, r)) * 1.0, i = ((Math.round(at / (Math.PI * 2) * HARP - 0.5) % HARP) + HARP) % HARP; if ((i % 2 ? 1 : -1) !== up) continue; const da = Math.abs(wrapPi((i + 0.5) / HARP * Math.PI * 2 - at)) * r; if (da > 9) continue; if (W && !W.L.snap(i, (this.age % 4000))) continue; this.snapT = 0.7; cry('cableSnaps', 'chainSnap', P.pos, 0.8, 1500); game.rig?.hit?.(0.02); game.haptics?.pulse?.(0.6, 0.8, 160); this.C._hurt(4, 'gun'); return; }
  }

  // ---------------------------------------------------------------- its great blows (what is the same for all: src/boss.js)
  canBlow() { return !this.calm && !(this.gap > 0) && !(this.lookIn > 0) && (this.step > 0 || this.N.some(n => n.go === 2)); }
  _aboveIt(p = this.C.player.pos) { return p.y > this.pos.y + 45; }
  nextBlow() { const P = this.C.player.pos, L = this.lastBlow, r = Math.hypot(P.x - this.pos.x, P.z - this.pos.z), order = this.step === 0 ? ['hush', 'beam'] : ['fall', 'hush', 'beam'], o = order[this.blowN % order.length]; if (o === 'beam' && r > BEAM.reach + 500) return 'hush'; if (o === 'fall' && P.y > 900) return 'beam'; void L; return o; }
  blowWait() { return null; }
  bears(q) { const P = this.C.player.pos, r = Math.hypot(P.x - this.pos.x, P.z - this.pos.z); if (this._aboveIt()) return false; return q.id === 'hush' ? r < 3600 : q.id === 'beam' ? r < BEAM.reach + 500 : r < 3000; }
  // is there a house between him and the middle of it? (the wave runs over the roofs: it comes from as high as he flies, or from the band's own foot)
  _covered() { const P = this.C.player.pos; if (this._aboveIt(P)) return true; _u.set(this.pos.x, Math.min(this.pos.y - 70, Math.max(P.y + 40, 260)), this.pos.z); _t.subVectors(P, _u); const d = _t.length(); if (d > 900) _u.copy(P).addScaledVector(_t, -900 / d); return !!this.C.landBetween?.(_u, P); }
  aims(b) {
    const P = this.C.player, id = b.B.id, left = b.wait - b.t; if (id === 'beam') { if (!b.t) this.foot.set(this.pos.x, this._ground(this.pos.x, this.pos.z), this.pos.z); } else if (id === 'fall' && !b.set) { b.set = true; this._letGo(); } if (left < 1.1 && !b.fixed) { b.fixed = true; game.sound?.beep?.(1180, 0.08, 0.14); }
    void P;
  }
  gathers(kind, t, wait) { const b = game.boss?.b; if (!b) return; if (b.t < 0.05 && !b.cried) { b.cried = true; if (b.B.id === 'hush') cry('lightsOut', 'bossGroan', this.pos, 0.9, 7000); else if (b.B.id === 'beam') cry('beamOn', 'bossCharge', this.pos, 0.9, 7000); else cry('spireFalls', 'hullGroan', this.pos, 0.9, 7000); } if (b.B.id === 'beam') this.beamK = 0.10 * clamp(t / wait) ** 2; }
  fired() { const b = game.boss.b, id = b.B.id; this.lastBlow = id; this.blowN++; this.C.emit('crown:blow', { id }); if (id === 'hush') { this.waveR = 40; cry('hushWave', 'bossBlast', this.pos, 1.3, 12000); } else if (id === 'beam') { this.beamK = 1; game.boss.blaze = Math.max(game.boss.blaze ?? 0, 0.5); cry('beamOn', 'beamStart', this.foot, 1.2, 6000); } }
  // three spires let go: each over an open place near where he will be
  _letGo() {
    const P = this.C.player, t = 6; _d.copy(P.pos).addScaledVector(P.vel, t * 0.7); const L = OPEN.map(([x, z]) => ({ x, z, d: Math.hypot(this.base.x + x - _d.x, this.base.z + z - _d.z) })).sort((a, b) => a.d - b.d); let n = 0;
    for (const q of L) { if (n >= 3 || q.d > 2600) break; const s = this.S9[n]; let best = -1, near = 1e9; for (let i = 1; i < SPIRES; i++) { if (i % 4 === 0 || this.st.off[i]) continue; const w = spireAt(i), c = _a.set(Math.sin(w) * MIDR, 0, -Math.cos(w) * MIDR).applyMatrix4(this.body), d = Math.hypot(c.x - this.base.x - q.x, c.z - this.base.z - q.z); if (d < near) { near = d; best = i; } } if (best < 0) break; if (s.i >= 0) this.st.off[s.i] = null; s.i = -1;
      _m.multiplyMatrices(this.body, this.bones[B.spire + best]); _m.decompose(s.from, s.q0, _t); s.i = best; s.t = -(4.8 - 0.5) - 0 + 0; s.x = q.x; s.z = q.z; s.stuck = false; s.hit = false; s.secs = 3.4 + 0.55 * n; this._w(q.x, q.z, 0, _b); s.y = this._ground(_b.x, _b.z); this.st.off[best] = s.m; s.m.copy(this.bones[B.spire + best]); n++; }
    for (; n < 3; n++) { const s = this.S9[n]; if (s.i >= 0) this.st.off[s.i] = null; s.i = -1; s.stuck = false; }
  }
  _spires(dt) {
    for (const s of this.S9) {
      if (s.i < 0) continue; const S = SPIRE[s.i]; if (!s.stuck) s.t += dt; const u = clamp(s.t / s.secs), H = S.down * 0.72; this._w(s.x, s.z, s.y + H, _b); if (s.t < 0) { _c.copy(s.from); _c.x += rnd(1.6); _c.z += rnd(1.6); _c.y += this.vel.y * dt; _m.compose(_c, s.q0, _1); } else { const v = u * u; _c.set(lerp(s.from.x, _b.x, lerp(u, v, 0.35)), lerp(s.from.y, _b.y, v), lerp(s.from.z, _b.z, lerp(u, v, 0.35))); _q.copy(s.q0).slerp(_e2q(s), ease(clamp(u * 1.5))); _m.compose(_c, _q, _1); }
      s.m.multiplyMatrices(this.inv, _m); if (s.stuck) continue; const P = this.C.player;
      if (s.t > 0 && !s.hit && !P.dead) { const dx = P.pos.x - _c.x, dz = P.pos.z - _c.z, dy = P.pos.y - _c.y; if (Math.hypot(dx, dz) < 46 && dy > -S.down - 10 && dy < S.up) { s.hit = true; this._strikes(52); } }
      if (u >= 1) { s.stuck = true; _c.setY(s.y + 6); cry('bombHit', 'bigBoom', _c, 1.2, 5000); game.rig?.knock?.(0.02 * clamp(1.6 - P.pos.distanceTo(_c) / 1500)); for (let i = 0; i < 18; i++) this.C._spawn('dust', _c, rnd(110), 30 + 70 * Math.random(), rnd(110), 4, 40, 190); if (s.y <= 0.5) for (let i = 0; i < 14; i++) this.C._spawn('puff', _c, rnd(30), 70 + 90 * Math.random(), rnd(30), 3, 30, 130); if (!s.hit && !P.dead && Math.hypot(P.pos.x - _c.x, P.pos.z - _c.z) < FALL_R && P.pos.y < s.y + 260) { s.hit = true; this._strikes(44); } }
    }
  }
  _strikes(k) { const G = game.boss, P = this.C.player; if (P.dead || P.invuln > 0) return; if (G?.F === this && G.b) { G._hit(k); return; } this.C._hurt(Math.min(k * ({ easy: 0.8, normal: 1, hard: 1.1 }[this.C.level?.id] ?? 1), Math.max(1, 94 - P.damage)), 'hit'); game.rig?.hit?.(0.05); }
  // the Hush has him: no lamp, no display, no engine
  _black(on) {
    if (on) { this.blackT = HUSHED; this.C.emit('crown:caught', this); cry('lightsOut', 'engineCough', null, 1, 3000); this._say('cnCaught', 1.2, 8); game.haptics?.pulse?.(1, 0.2, 500); } else if (this.blackT !== 0 || this.blind) { this.blackT = 0; if (game.flight) game.flight.choke = 1; }
    const c = game.hud?.c?.style; if (c && !!this.blind !== !!on) c.visibility = on ? 'hidden' : ''; this.blind = !!on; if (globalThis.document?.body?.classList) document.body.classList.toggle('blackout', !!on);
  }
  // how long a blow of its own goes on, and what it does meanwhile: true while it does
  burns(b, dt, St) {
    const C = this.C, P = C.player, id = b.B.id, L = this._lights();
    if (id === 'hush') { const was = this.waveR; this.waveR += HUSH_V * (1 + 0.25 * b.t) * dt; const d = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z); if (L?.ring) { L.ring.x = this.pos.x - this.base.x; L.ring.z = this.pos.z - this.base.z; L.ring.r = this.waveR; L.ring.wide = 420; L.ring.k = 0.97 * smooth(3900, 3000, this.waveR); } if (was < d && this.waveR >= d && !P.dead && !(P.invuln > 0) && !b.hit) { b.past9 = true; if (!this._covered()) { St._hit(b.B.share); this._black(true); } } if (this.waveR > 3900) { this.waveR = -1; if (L?.ring) L.ring.k = 0; return false; } return b.t < 12; }
    if (id === 'beam') { const v = { easy: 135, normal: 158, hard: 185 }[C.level?.id] ?? 158; const k = clamp((this.mouth.y - this.foot.y) / Math.max(60, this.mouth.y - P.pos.y), 1, 5); _a.set(this.mouth.x + (P.pos.x - this.mouth.x) * k - this.foot.x, 0, this.mouth.z + (P.pos.z - this.mouth.z) * k - this.foot.z); const d = _a.length();          /* (so that its line goes through him, not over his head) */ if (d > 1) this.foot.addScaledVector(_a.divideScalar(d), Math.min(d, v * Math.min(k, 2.6) * dt * smooth(0, 1.2, b.t))); _b.set(this.foot.x - this.pos.x, 0, this.foot.z - this.pos.z); const r = _b.length(); if (r > BEAM.reach) { _b.multiplyScalar(BEAM.reach / r); this.foot.x = this.pos.x + _b.x; this.foot.z = this.pos.z + _b.z; } this.foot.y = this._ground(this.foot.x, this.foot.z); this.beamK = clamp((BEAM.secs - b.t) * 2) * clamp(b.t * 5); if (this._inBeam(P.pos, BEAM.r)) St._hit(b.B.share); if ((this.sparkT = (this.sparkT ?? 0) - dt) <= 0) { this.sparkT = 0.12; _c.copy(this.foot).setY(this.foot.y + 6); C._spawn('dust', _c, rnd(40), 40, rnd(40), 2, 20, 80); } return b.t < BEAM.secs; }
    return this.S9.some(s => s.i >= 0 && !s.stuck) && b.t < 8;
  }
  _inBeam(p, r, ahead = 0) { if (p.y > this.mouth.y) return false; _t.subVectors(this.foot, this.mouth); const L = _t.length(); _t.divideScalar(L || 1); _u.copy(p); if (ahead) _u.addScaledVector(this.C.player.vel, ahead); _u.sub(this.mouth); const s = _u.dot(_t); return s > 0 && _u.addScaledVector(_t, -s).length() < r + 8; }
  blown() { this.gap = this.gapFull = 8; this.eyeT = 0; this.beamK = 0; this.waveR = -1; const L = this._lights(); if (L?.ring) L.ring.k = 0; }
  // on the display: only the way out, and where the spires come down. true: he is in it
  marksBlow(b, g, hud, camera) {
    const P = this.C.player, W = hud.w, H = hud.h, id = b.B.id; if (id === 'hush') { if (this.age - (this.covT ?? -9) > 0.15 || this.age < this.covT) { this.covT = this.age; this.cov = this._covered(); } return !b.past9 && !this.cov; }
    if (id === 'beam') { if (this._aboveIt()) return false; if (b.stage === 'gather') return Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) < 700; return this._inBeam(P.pos, 260); }
    let inIt = false; for (const s of this.S9) { if (s.i < 0 || s.stuck) continue; this._w(s.x, s.z, s.y + 14, _c); const me = Math.hypot(P.pos.x - _c.x, P.pos.z - _c.z) < FALL_R + 50 && P.pos.y < 900; inIt ||= me; g.beginPath(); let n = 0; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.2832; _a.set(_c.x + Math.sin(a) * FALL_R, _c.y, _c.z + Math.cos(a) * FALL_R).project(camera); if (_a.z > 1 || Math.abs(_a.x) > 3 || Math.abs(_a.y) > 3) { n = 0; continue; } const x = (_a.x * 0.5 + 0.5) * W, y = (0.5 - _a.y * 0.5) * H; if (n++) g.lineTo(x, y); else g.moveTo(x, y); } g.strokeStyle = 'rgba(8,10,16,0.6)'; g.lineWidth = 5; g.stroke(); g.strokeStyle = s.t > 0 ? '#ff5a36' : '#ffb27a'; g.lineWidth = 2.2; g.stroke(); } return inIt;
  }

  // ---------------------------------------------------------------- losing what it is made of
  lose(e, how, by = null) {
    const i = e.fortI, k = e.fort.kind, C = this.C; this.left[i] = false; e.shut = false; super.lose(e, how, by); this.burning.length = 0; if (this.phase === 'falling') return;
    if (i < NEEDLES) { const n = this.N[i]; n.go = n.u > 0 ? 3 : 0; n.t = 0; n.wob = 1; this._w(SITES[i].x, SITES[i].z, 60, _c); cry('needleOff', 'chainSnap', _c, 1.3, 5000); cry('lightsOn', null, _c, 0.9, 5000); game.rig?.knock?.(0.012); const left = this.count('launcher'); C.emit('crown:loose', { k: i, name: SITES[i].name, left }); this._say(left === 5 ? 'cnFirst' : left === 3 ? 'cnHalf' : left === 0 ? 'cnLast' : 'none', 1.2, 6); this.pops.length = Math.min(this.pops.length, 0); return; }
    if (k === 'engine') { cry('glassBursts', 'bossTear', e.pos, 1.3, 6000); this.flash = 1; const left = this.count('engine'); if (left > LENSES - LOOKS) C.toast(`Lens out: ${left - LENSES + LOOKS} to go`, 'good'); this._say(left === LENSES - 1 ? 'cnLens' : left === LENSES - 4 ? 'cnFour' : 'none', 1.0, 5); for (let q = 0; q < 12; q++) C._spawn('bit', e.pos, rnd(90), rnd(60), rnd(90), 2.6, 3, 1); }
  }
  torn() { /* no plates come off it: it opens its hand instead */ }
  // Six lenses gone: the Counting Room opens
  unfold() { if (this.phase !== 'armoured') return; super.unfold(); const e = this.slots[CORE]; e.shut = true; e.k = SHUT.core; this.gap = 0; this.lookIn = 0; this.eyeT = 0; this.step = 2; for (let k = 0; k < LENSES; k++) if (this.E[k].t >= 0) this.E[k].t = -1; cry('jawsOpen', 'hullGroan', this.pos, 1.1, 9000); if (!this.seenIt) { this.seenIt = true; this._say('cnRoom', 2.6, 8); this._regards(); } if (game.boss?.F === this) game.boss.blowIn = Math.max(game.boss.blowIn, 14); }
  // (the moment it opens is shown: five seconds, the eye going in under the band until eleven cities stand before it)
  _regards() { const G = game.boss, P = this.C.player; if (!G?.glimpse || G.film || P.dead) return; this.regardT = 0; const eye = this.look1 ??= new THREE.Vector3(), at = this.look2 ??= new THREE.Vector3(); this._regardEye(eye, at); if (G.glimpse({ s: 6.0, eye, at, fov: 50, hold: { bow: 215, up: 60, fills: 0.62, aim: 0 } })) this.regard = true; }
  _regardEye(eye, at) { const k = ease(clamp((this.regardT ?? 0) / 5.6)), P = this.C.player.pos, a = Math.atan2(P.x - this.pos.x, P.z - this.pos.z) + 0.5 - 0.5 * k, r = lerp(560, 165, k); eye.set(this.pos.x + Math.sin(a) * r, this.pos.y + lerp(130, 14, k), this.pos.z + Math.cos(a) * r); at.copy(this.pos); at.y -= 6; }

  // ---------------------------------------------------------------- its films (src/boss.js asks for the eye and where it looks)
  shot(q, k, eye, at, cut) {
    const e = ease(k), over = m => { eye.y = Math.max(eye.y, this._ground(eye.x, eye.z) + m); }, W = (x, z, y) => this._w(x, z, y, _d); void cut;
    if (q.own === 'dusk') { eye.copy(W(-1500 + 14, lerp(-560, -760, k), 74)); over(30); at.copy(W(lerp(-1420, -1100, e), -2800, lerp(420, 1180, e))); return 62; }          // (low in Founders' Avenue, everything lit, and the eye goes up)
    if (q.own === 'comes') { eye.copy(W(lerp(-1360, -960, e), lerp(-1120, -2120, e), lerp(610, 690, k))); over(60); at.set(this.pos.x + lerp(-120, 60, e), this.pos.y, this.pos.z - lerp(0, 160, e)); return lerp(66, 80, e); }          // (from the roofs, straight up: it closes over the picture)
    if (q.own === 'speck') { const P = this.C.player.pos; _a.subVectors(this.pos, P).setY(0); const d = _a.length() || 1; _a.divideScalar(d); eye.copy(P).addScaledVector(_a, -120 + 34 * e); eye.x += _a.z * 26 * (1 - e); eye.z -= _a.x * 26 * (1 - e); eye.y -= 4 - 8 * e; over(20); at.copy(this.pos); at.y -= 40; return 60; }
    const M = _b.set(this.base.x + HOME[0], 0, this.base.z + HOME[1]);
    if (q.own === 'dark') { eye.set(M.x - 300 + 60 * k, 700 + 10 * k, M.z + 520 - 60 * e); at.set(this.pos.x, this.pos.y + 20 + 40 * e, this.pos.z); return 62; }
    if (q.own === 'snow') { eye.copy(W(lerp(-1900, -2100, k), lerp(700, 1300, e), lerp(520, 900, e))); at.copy(W(-900, -4200, lerp(500, 190, e))); return 62; }
    eye.copy(W(lerp(-4100, -4500, k), lerp(1560, 1700, k), lerp(110, 190, e))); over(24); at.copy(this.pos); at.y = Math.max(260, lerp(this.pos.y, 330, 0.55)); return lerp(50, 44, e);          // (from the bay's west side: it stands there like a gate, and behind it the day begins)
  }

  // ---------------------------------------------------------------- its end
  _break(how, by) { super._break(how, by); { const v = this.look.life.value; for (let i = 0; i < v.length; i++) if (v[i] > 1) v[i] = 1; } this.nextBoom = 1e9; this.boomAt = 1e9; this.pops.length = 0; this.burning.length = 0; this.gap = 0; this.fell0 = { open: this.st.open, y: this.pos.y, turn: this.turn, spin: this.spin }; for (const e of this.E) { e.on = 0; e.t = -1; } this.beamK = 0; this.waveR = -1; cry('lightsOut', 'bossTear', this.pos, 1.4, 12000); this._say('cnFalls', 1.0, 9); for (const n of this.N) if (n.go) { n.go = 3; n.wob = 0.3; } }
  // All of it follows from t: 0 everything out; 1.9 the first jar, then one every third of a second; the light lands from 5 on; 6 it slides, 14 it is over the bay and tips, 22 it stands
  _dies(t) {
    const f = this.fell0 ??= { open: 1, y: LOW, turn: 0, spin: 0 }, u = smooth(5.6, 15.5, t), v = smooth(12.6, 22.5, t); this.st.open = lerp(f.open, 1, smooth(0, 1.4, t)); this.st.fold = 1 - 0.6 * smooth(6, 14, t); this.dim = t < JARS_GO ? 0 : 0; this.slide = u; this.pos.x = this.base.x + lerp(HOME[0], -500, u); this.pos.z = this.base.z + lerp(HOME[1], 1900, u); this.pos.y = lerp(f.y + 130 * smooth(4, 9, t) - 90 * smooth(10, 14, t), 300, v ** 1.15); this.lean = -0.12 * smooth(5, 9, t) * (1 - smooth(11, 13, t)) - 1.44 * v; this.turn = f.turn + f.spin * Math.min(t, 6) * 0.6; this.heading = this.turn;
    for (let k = 0; k < JARS - 1; k++) { const g = t - JARS_GO - 0.30 * k; const j = this.J[k]; if (g > 0 && j.off < 0) j.off = 0; j.k = g <= 0 ? 1 - 0.95 * clamp(t * 4) : 1.25 * Math.exp(-g * 1.6) + 3.5 * Math.exp(-Math.pow((g - 0.12) * 6, 2)); }
  }
  _falling(dt) {
    const C = this.C, was = this.fallT, t = this.fallT += dt, L = this._lights(), at = s => was < s && t >= s; this._dies(t); this._place(); for (const q of this.J) if (q.off >= 0) q.off += dt; this._needles(dt); this._spires(dt); this._pose(); this.look.lights.value = Math.max(0, 1 - t / 0.35);
    if (L) { for (const p of L.patch ?? []) p.k = 0; if (L.ring) L.ring.k = 0; L.all = t < 0.5 ? 1 - t / 0.5 : 0; if (L.back) { L.back.x = HOME[0]; L.back.z = HOME[1]; const r = Math.max(0, (t - JARS_GO - 3.4) * 620) * (1 + 0.05 * Math.max(0, t - 8)); L.back.r = r; if (r > 14000) { L.all = 1; L.back.r = 0; } } }
    for (let k = 0; k < JARS - 1; k++) if (at(JARS_GO + 0.30 * k)) { this._jar(k, _a); if (k % 2 === 0) cry('jarBreaks', 'glassBursts', _a, 1.1, 9000); if (game.boss) game.boss.blaze = Math.max(game.boss.blaze ?? 0, 0.28 + 0.03 * k); game.haptics?.pulse?.(0.4, 0.4, 160); }
    if (at(JARS_GO + 0.2)) this.C.emit('crown:jars', this); if (at(JARS_GO + 3.0)) { cry('lightSnow', 'lightsOn', null, 1, 9000); this._say('cnSnow', 0.4, 9); } if (at(8.5)) cry('cityCheers', 'crowdCheer', null, 0.7, 9000); if (at(6.0)) cry('towerGroan', 'hullGroan', this.pos, 1.2, 12000);
    if (at(16.6)) { cry('crownDrowns', 'splashBig', this.pos, 1.5, 14000); this._air(); game.rig?.knock?.(0.02); C.emit('crown:drowns', this); }
    if (t > 16.4 && t < 23.5 && (this.seaT = (this.seaT ?? 0) - dt) <= 0) { this.seaT = 0.045; _c.set(this.pos.x + rnd(150), 6, this.pos.z + rnd(560)); C._spawn('puff', _c, rnd(24), 50 + 80 * Math.random(), rnd(24), 3, 50, 210); }
    if (t < FALLS) return; this.hulk = true; this._over();
  }

  // ---- the replay (src/great-tape.js): how it is turned and how low it sits; the spread of its hand, the eye, the lids; the beam and its foot; which lenses shine and which Needles are down. The end follows from fallT
  now(G, o) { G[o] = Math.round(wrapPi(this.turn) * 1000) + 10000 * Math.round(this.sit * 100); G[o + 1] = Math.round(this.st.fold * 50) + 128 * Math.round(this.st.open * 50) + 16384 * this.lids; let b = 0; for (let k = 0; k < LENSES; k++) if (this.E[k].on > 0.5) b += 2 ** k; G[o + 2] = b; let n = 0; for (let k = 0; k < NEEDLES; k++) n += Math.round(this.N[k].u * 7) * 8 ** k; G[o + 3] = n; }
  then(G, a, b, v, dt) { this.S.name = NAME; const s = Math.round(G[a] / 10000), w = (G[a] - 10000 * s) / 1000; this.turn = w; this.sit = s / 100; let q = Math.round(G[a + 1]); const l = Math.floor(q / 16384); q -= l * 16384; const o = Math.floor(q / 128); this.st.open += (o / 50 - this.st.open) * Math.min(1, dt * 6 || 1); this.st.fold = (q - o * 128) / 50; this.lids = l; for (let k = 0; k < JARS - 1; k++) this.J[k].off = k < l ? Math.max(5, this.J[k].off) : -1; const on = Math.round(G[a + 2]); for (let k = 0; k < LENSES; k++) this.E[k].on += ((Math.floor(on / 2 ** k) & 1) - this.E[k].on) * Math.min(1, dt * 5 || 1); let n = Math.round(G[a + 3]); for (let k = 0; k < NEEDLES; k++) { const u = (Math.floor(n / 8 ** k) % 8) / 7, N = this.N[k]; N.u += (u - N.u) * Math.min(1, dt * 4 || 1); if (N.u < 0.01) N.u = 0; N.go = u > 0 ? 2 : 0; } this.film0 = false; if (this.phase === 'falling') { this.fell0 ??= { open: 1, y: LOW - (LOW - LEAST) * this.sit, turn: w, spin: 0 }; this._dies(this.fallT); } void b; void v; }
  // (its end is looked at from where its film stood, and the sun comes up in the replay as well)
  filmed(eye, at) { if (this.phase !== 'falling' || !(this.fallT > 0)) return null; let t = this.fallT; for (const q of STAGE.end) { if (t < q.s || q.own === 'gate') return this.shot(q, clamp(t / q.s), eye, at, false); t -= q.s; } return null; }
  _dawn() { const S = game.scenery, on = this.phase === 'falling' && this.fallT > 7; if (on && !this.dawn9 && S?.sky === 'crownnight') { this.dawn9 = true; S.changeSky?.('crownmorning', 10); } else if (this.dawn9 && !on && this.phase !== 'none') { this.dawn9 = false; S?.setSky?.('crownnight'); } }
  shows(dt) { if (!game.replay?.on) { this.dawn9 = false; return; } this._dawn(); middleAt(this.pos, 0, _a); this.base.set(_a.x - HOME[0], 0, _a.z - HOME[1]); this.needlesFrom = 1e9; const step = this.step; this._needles(0); this.step = step; this._place(); this._pose(); void dt; }

  // ---------------------------------------------------------------- drawing
  // (the light it throws, laid with the stage's own rays: its lenses' beams)
  streaks(St, n) { for (let k = 0; k < LENSES; k++) { const q = this.E[k]; if (q.on < 0.03) continue; const p = this.slots[FIRST_LENS + k].pos; { const e = this.eye9 ??= new THREE.Vector3(); _b.subVectors(e, p); const s = clamp(_b.dot(q.to), 0, 2300), off = _b.addScaledVector(q.to, -s).length(), by = 0.30 + 0.70 * smooth(30, 200, off); St.ray(n++, p, q.to, 2300, lerp(10, 46, smooth(0.3, 0.9, q.on)), (0.08 + 0.62 * q.on * q.on) * by, SEEK, 1); }          /* (whoever is in it is dazzled, not blind) */; } return n; }
  draw(camera) {
    (this.eye9 ??= new THREE.Vector3()).copy(camera.position); const W = theCrown(); if (!this.busy && !this.hulk) return; this.hidden = false; if (this.regard) { const f = game.boss?.film; this.regardT += 1 / 60; if (!f?.glimpse) this.regard = false; else this._regardEye(f.eye, f.at3); } if (!W) return; if (W.held !== this) { if (W.held) return; W.held = this; } const L = W.L, cam = camera.position, d = cam.distanceTo(this.pos), F = this.phase === 'falling', dead = this.hulk, now = this.age % 4000, U = L.uniforms; void U;
    if (dead) { this.fallT = (this.fallT ?? FALLS) + 1 / 60; const t = this.fallT; this._dies(FALLS); this.fallT = t; this._place(); this._pose(); } const out = F || dead ? 1 - Math.max(0, 1 - (this.fallT ?? 99) / 0.35) : 0, gone = dead ? 1 : 0;
    this.out += ((this.gather > 0.4 && game.boss?.b?.B.id === 'hush' ? 1 : 0) - this.out) * 0.10; const cold = (1 - 0.92 * this.out) * (1 - out) * 1.0; L.glow.value.set(cold, this.full * (1 - out), clamp(this.beamK * 2 + 0.25 * this.gather) * (1 - out), now); L.heart.value.set(dead ? 0 : 0.25 + 0.75 * this.J.reduce((s, j) => s + Math.min(1.6, j.k), 0) / JARS, this.phase === 'open' ? 0.5 + 0.5 * Math.sin(now * 3.1) : 0, 1, 0);
    L.city.value.set(0.7 * cityUnder(this._lights()), 1, 0, 0); L.mist.value.w = 0; L.thin.value = this.film0 || F ? 0.28 : 0.42; for (let k = 0; k < LENSES; k++) L.lens.value[k] = this.E[k].on * (1 - out); for (let k = 0; k < JARS; k++) L.jar.value[k].set(dead ? 0 : this.J[k].k, this.J[k].off); for (let k = 0; k < NEEDLES; k++) { L.pull.value[k] = this.N[k].go === 2 ? 0.25 + 0.75 * this.N[k].drunk : 0; L.head.value[k].w = this.N[k].go === 3 ? 0.2 : smooth(0, 0.5, this.N[k].u); }
    for (let i = 0; i < BONES; i++) L.bones[i].copy(this.bones[i]); const seen = L.seen(camera, this.pos, 1200) || this.N.some(n => n.u > 0.2); { const o = L.loose ??= new Array(12).fill(false); o.fill(false); for (const q of this.S9) if (q.i >= 0) o[q.i >> 1] = true; } if (!seen) L.hide(); else L.draw(this.body, d < 2700 || this.film0 || this.N.some(n => n.u > 0.5 && n.world && n.world.distanceToSquared(cam) < 1.2e6), camera, tallOf()); W.halo.hide(); W.dome?.hide(); const pixel = L.pixel.value; L.seen9 = gone;
    if (this.beamK > 0.005 || !F && !dead && this.up && !this.film0 && game.boss?.b?.B.id !== 'beam') { const b9 = Math.max(this.beamK, 0); if (b9 > 0.005) W.beam.lay(this.mouth, this.foot, this.beamK > 0.2 ? BEAM.r : 9, this.beamK > 0.2 ? 1.5 * this.beamK : 4 * this.beamK, now); else W.beam.hide(); } else if (this.film0) W.beam.lay(this.mouth, _c.copy(this.pos).setY(12), 60, 0.55, now); else W.beam.hide();
    if (W.threads) { const T = W.threads.u; for (let k = 0; k < NEEDLES; k++) { const n = this.N[k], q = SITES[k], s = T.uSite.value[k]; if (n.go === 2 && n.world) { this._w(q.x, q.z, 0, _a); s.set(_a.x, n.world.y - NEEDLE.long, _a.z, 0.30 + 0.70 * n.drunk); T.uTop.value[k].set(...VIAL).applyMatrix4(this.bones[B.needle + k]).applyMatrix4(this.body); } else s.w = 0; } W.threads.lay(now, pixel, camera); }
    if (W.hush) { if (this.waveR > 0) W.hush.lay(this.pos, this.waveR, 0, this.pos.y - 40, clamp(this.waveR / 200) * smooth(3900, 2900, this.waveR), now); else W.hush.hide(); }
    if (W.fallen) { const t = (F || dead ? this.fallT : 0) - JARS_GO; if ((F || dead) && t > 0 && t < 75) { this._w(HOME[0], HOME[1], 0, _a); this._w(HOME[0], HOME[1], (this.fell0?.y ?? LOW), _b); W.fallen.lay(_b, _a, t, smooth(3.4, 6, t) * (1 - smooth(45, 70, t)), 1, now, pixel); } else W.fallen.hide(); }
  }
  glow(S, cam, now) {
    if (!this.busy) return; const d = this.pos.distanceTo(cam), up = this.up, lens = clamp((game.camera?.fov ?? 55) / 55, 0.2, 1), lit = (1 - this.out) * (up ? 1 : 0);
    // its lenses' own light, as the eye meets it; what stands in the room; a lamp on the tip of every tall spire
    for (let k = 0; k < LENSES; k++) { const q = this.E[k]; if (q.on < 0.05) continue; const p = this.slots[FIRST_LENS + k].pos, face = Math.max(0, _a.subVectors(cam, p).normalize().dot(q.to)); S.add(p, Math.max(30, p.distanceTo(cam) * 0.010) * (0.6 + 1.6 * face ** 12), 2.4 * q.on * (0.4 + 3 * face ** 12), 3.0 * q.on * (0.4 + 3 * face ** 12), 3.9 * q.on * (0.4 + 3 * face ** 12), 0, 0, 0); }
    { const o = this.phase === 'falling' ? 0.5 * this.J.reduce((s, j) => s + j.k, 0) / 6 : 0.9 * this.st.open; if (o > 0.02) S.add(this.room, 230, 1.0 * o, 0.56 * o, 0.22 * o, 0, 0, 0); } if (!up) return;
    for (let k = 0; k < NEEDLES; k++) { const n = this.N[k]; if (n.go !== 2) continue; _a.set(...VIAL).applyMatrix4(this.bones[B.needle + k]).applyMatrix4(this.body); const q = 0.5 + 0.5 * n.drunk; S.add(_a, 62, 1.9 * q, 1.0 * q, 0.38 * q, 0, 0, 0); }
    const z = Math.max(3.4, d * 0.0017 * lens); for (let i = 0; i < SPIRES; i += 2) { const T = SPIRE[i], beat = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.8 - i * 0.52)) ** 3; if (this.st.off[i]) continue; S.add(_a.set(0, T.up + 2, 0).applyMatrix4(this.bones[B.spire + i]).applyMatrix4(this.body), z, 3.2 * beat * lit, 5.0 * beat * lit, 7.5 * beat * lit, 0, 0, 0); }
    if (!game.boss?.film) this._wanted(S, cam, now, d);
  }
  _wanted(S, cam, now) { const G = game.boss; if (!G?.shows?.(this)) return; const k = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 2.6)), n = G.now, lens = clamp((game.camera?.fov ?? 55) / 55, 0.2, 1); for (const e of this.slots) if (e.alive && !e.shut && (n === 0 ? e.fortI < NEEDLES : n === 1 && e.fortI >= FIRST_LENS && e.fortI < CORE)) { const d = e.pos.distanceTo(cam); if (d > 7000) continue; _b.subVectors(cam, e.pos).normalize(); S.add(_a.copy(e.pos).addScaledVector(_b, 40), Math.max(7, d * 0.006 * lens), 15 * k, 1.5 * k, 0.8 * k, 0, 0, 0); } }
}
// (how a spire stands once it has come down: straight, whichever way it leaned before)
const _q9 = new THREE.Quaternion(); function _e2q(s) { _e.set(0.05 * Math.sin(s.i * 3), spireAt(s.i), 0.05 * Math.cos(s.i * 5)); return _q9.setFromEuler(_e); }
void DEG; void COLD; void lensAt; void LANDS;
// One of them for the whole game, made when it is first wanted: `crown(C)` -> it, and `C.spawnCrown({ film, gone })`: there, and on the stage
export const crown = C => { C.crown ??= new Crown(C); C.spawnCrown ??= (o = {}) => { const F = C.crown.send(o); F.show(!!o.film); return F; }; return C.crown; };
