// The Stairkeeper in the fight, the fifth act's boss (docs/BOSSES.md): twelve hundred metres of train that come down the Highstair, over the pass, through the mountain and on to the Harp, where it stands and fires until one of the two is gone.
// It is one of the great ships (src/fortress.js has the guns, the locks and what touches it) and takes the Nightwharf's place in the fight while it is there, as the Ferryman does (`take`, `off`). Its shape: src/keeper-shape.js; how it is
// drawn: src/keeper-look.js; what comes down the mountain: src/keeper-slide.js; its bar, its film, its great blows: src/boss.js, out of the table STAGE below; the line it runs on: src/areas/peaks-line.js.
//
//   it bends     each of its thirteen carriages stands on the rails by itself: `halves[i]` is where carriage i is, `toOwn(p)` tells a point of the world in its own metres (as if it stood on a straight line)
//   `s`          where its nose is on the line, metres from Stairfoot's buffers. It comes DOWN: s grows smaller. Out of the north tunnel (43,300), over High Halt, into the Great Bore (35,801), out of it (32,657), to the Harp (nose at 20,694)
//   1  the guns on its roofs, two launchers, two range-finders: six of the ten
//   2  the four engines between the carriages. After every great blow they have to let off steam: their iron wings open, and only then can they be hit. (Two of them open for a moment between the blows)
//   3  nothing drives it and nothing holds it: it runs down to the Harp and stops there by its brakes. Now there is only the gun. When it has fired its breech opens, and what comes up out of it is the line's own clock, by which every
//      clock and every fuse on the train goes: brass wheels ten times as high as a man round a white fire. That is its heart
//   the end      all its clocks stop. One breath; then the Harp goes, arch by arch from its nose to its tail, the carriages with it; and the gun tips over, puts its mouth into the valley and stays standing there
// Its great blows: `mountain` (the great shell strikes the wall over him: out from under it, or over it), `side` (the broadside: climb, dive, or get before or behind it), `plough` (steam and snow, for whoever is before its bow), `sky` (for whoever
// stays high: down into the valley). On the Harp it also fires down the valley at the towns: 'keeper:shell'.
// News: 'keeper', 'keeper:part', 'keeper:phase', 'keeper:step' ({ step }), 'keeper:bore' ({ in }), 'keeper:vents' ({ open }), 'keeper:run', 'keeper:harp', 'keeper:shell' ({ n }), 'keeper:down'.
import * as THREE from 'three';
import { game } from './game.js';
import { SFX } from './sounds.js';
import { Fortress, BIG } from './fortress.js';
import { SCALE, NAME, PARTS, CORE, CARS, ENGINES, GUNCARS, GUN, MUZZLE, HALF, DECK, HEADS, LAMPS, CHIMNEYS, carOf, solid, gunSolid } from './keeper-shape.js';
import { KeeperMeshes } from './keeper-look.js';
import { Band, Flash } from './keeper-warn.js';
import { Slide, mountain, sheds, cloud, breathOf, clearSlides, readySlides } from './keeper-slide.js';
import { LINE, TUNNELS, BORE, HARP, tunnelAt, beside, place } from './areas/peaks-line.js';
export { mountain } from './keeper-slide.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, ease = t => t * t * (3 - 2 * t), wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, x) => ease(clamp((x - a) / (b - a)));
const hear = (name, pos, gain = 1, ref = 4000, more) => { try { return game.sound?.play?.(name, { pos, gain, ref, ...more }) ?? null; } catch (e) { return null; } }, NOW = { lag: 0 }, has = name => !!SFX[name]?.files?.length,
  // its own sounds as soon as they are there (others till then), and of them only those of the step it is in: all at once are more than a phone may hold ready
  SOUNDS = { omen: ['railsSing', 'keeperHorn', 'keeperTrain', 'rockFall'], 0: ['keeperTrain', 'keeperGun', 'keeperSlide', 'keeperHorn', 'rockFall', 'hullGroan'], 1: ['keeperTrain', 'keeperVents', 'keeperBrakes', 'keeperGun', 'keeperSlide', 'keeperHorn', 'rockFall', 'hullGroan'], 2: ['keeperGun', 'keeperClock', 'keeperBrakes', 'clocksStop', 'keeperSlide', 'rockFall'] },
  warmAll = (step = 0) => { const S = game.sound?.clips; if (S?.warm) for (const n of SOUNDS[step] ?? SOUNDS[0]) for (const f of SFX[n]?.files ?? []) S.warm('sfx', f); };
const LONG = 2 * HALF * SCALE, NORTH = TUNNELS.find(t => t.id === 'north'), FULL = LONG - 8;
export const STOP = Math.round((HARP.from + HARP.to) / 2 - FULL / 2), FROM = { film: NORTH.from + 130, north: 39750, bore: BORE.from + 420, glen: BORE.from - 1500, harp: STOP };          // (where its nose is as it begins)
export const GAP = 13, FALLS = 17, SPEED = { open: 54, bore: 92, hidden: 175, glen: 84, run: 105 }, TOWN = 4.2;          // seconds its vents (or its breech) stand open after a blow; its end; metres a second
const part = (k, id, o) => ({ ...BIG[k], id: 'keeper-' + id, worth: 0, ...o });
export const KINDS = {
  turret: part('turret', 'turret', { name: 'Battery', many: 'batteries', tag: 'BATTERY', armour: 104, radius: 24, blast: 2.6, gunHit: 2.4, flakHit: 6, gunSpread: 0.045 }), launcher: part('launcher', 'launcher', { armour: 112, radius: 25 }),
  radar: part('radar', 'tower', { name: 'Range-finder', many: 'range-finders', tag: 'RANGE-FINDER', armour: 96, score: 300, radius: 24, blast: 2.2 }),
  engine: part('engine', 'engine', { name: 'Engine', many: 'engines', tag: 'ENGINE', armour: 140, score: 600, radius: 38, blast: 4.2 }),
  core: part('core', 'clock', { name: 'Clock', many: 'clocks', tag: 'ITS CLOCK', armour: 780, score: 2500, radius: 33, blast: 3.4 }),
};
const SHUT = { engine: { ...KINDS.engine, tag: 'ENGINE, SHUT' }, core: { ...KINDS.core, tag: 'BREECH' } };
// what is said about it and by it: [who, the words, how]. (tools/keeperlines.mjs writes them out for the voices)
export const KEEPER_LINES = {
  skHow: ['awacs', 'Batteries on the roofs, front and rear. Take those first, Ember One.', 'quick, level'], skUnder: ['awacs', 'Its guns cannot look down. Stay below the rails when you cross it.', 'level'],
  skShell: ['awacs', 'The gun is going up. It wants the mountain over your head. Get out from under!', 'urgent'], skSide: ['awacs', 'Broadside, all along it! Climb, or drop below the rails!', 'urgent'], skPlough: ['awacs', 'You are right in front of the plough. Get off the line!', 'urgent'], skSky: ['awacs', 'It is firing straight up. Get down into the valley, now!', 'urgent'],
  skVents: ['awacs', 'Its engines have to let off steam. When those wings open, hit them!', 'quick, pleased'], skRun: ['awacs', 'All four engines are out. Nothing is holding it. It is running for the Harp!', 'alarmed'], skOpen: ['awacs', 'The breech is opening. Ember One, is that a clock?', 'slow, astonished'], skClock: ['evensong', 'Every clock on that train takes its time from this one. So does every fuse.', 'quiet'],
  skFall: ['awacs', 'The Harp is going! Get clear of it, get clear!', 'shouting'], skWing: ['wing', 'It just keeps coming out of that tunnel.', 'awed, quiet'], skWing2: ['wing', 'Look at the gun. It is still standing.', 'quiet'],
  skCapt0: ['stationmaster', 'The Stairkeeper, for all stations to the coast, is now arriving. Stand clear of the line.', 'announcing, proud'], skCapt1: ['stationmaster', 'The front batteries are withdrawn from service. The train runs to time.', 'announcing, cool'], skTwo: ['stationmaster', 'Two engines are cancelled. We apologise to nobody.', 'announcing, sharp'],
  skHarp: ['stationmaster', 'This train terminates here. The gun does not.', 'announcing, quiet'], skHands: ['stationmaster', 'Take your hands off my clock!', 'sharp, for the first time not announcing'], skCapt3: ['stationmaster', 'What time is it? Somebody tell me what time it is.', 'small, lost'],
  skHit1: ['stationmaster', 'Falling rock on the line. It was announced.', 'dry'], skMiss1: ['stationmaster', 'You are early. Nobody is early on my line.', 'annoyed'], skHit2: ['stationmaster', 'Passengers are asked not to stand beside the train.', 'dry'], skMiss2: ['stationmaster', 'Second battery, you are eleven seconds late.', 'cold'],
  skHit3: ['stationmaster', 'The line is kept clear. It always is.', 'satisfied'], skMiss3: ['stationmaster', 'Off the rails again. As you like.', 'cool'], skTown: ['stationmaster', 'The next shell is for Stairfoot, calling at Underledge.', 'announcing, cool'],
};
const GUNS = ['turret', 'launcher', 'radar'], HOT = [1.0, 0.46, 0.16], own = (z0, z1, y, x, n, c) => [[x, y, z0], [x, y, z1], n, c];
const STAGE = {
  name: NAME, line: 'Twelve hundred metres. On time', music: 'stairkeeper', half: [38, 106, HALF * SCALE], mid: 46, tint: [1.45, 1.30, 1.32], shape: 'box', walls: true, nearest: 1080, swing: 1.75, loop: 'tracksLoop', horn: SFX.keeperHorn ? 'keeperHorn' : undefined, hatch: [0, 34, 150], leash: 2600, lens: [1.5, 2.2], guard: true, guide: true, quiet: 11, beam: 1500, beamK: 0.5, lamp: [1.1, 0.92, 0.66],
  tips: [[0, 0, -HALF], [0, 44, -209], [0, 0, 236], [0, 28, 200], [0, 40, -136], [14, 0, 0], [-14, 0, 0], [0, 33, 80]],
  steps: [{ kinds: GUNS, need: 6 }, { kinds: ['engine'], need: 4 }, { heart: true }], says: [['skCapt1', 'stationmaster', KEEPER_LINES.skCapt1[1]]],
  film: [{ s: 5.6, own: 'mouth', fov: 58 }, { s: 3.0, own: 'whole', fov: 58 }, { s: 3.7, his: true, back: 260, fill: 0.98 }], short: [{ s: 3.4, his: true, back: 260, fill: 0.98 }], station: { bow: 50, up: 90, fills: 0.62 },
  end: [{ s: 2.5, own: 'clocks', fov: 46 }, { s: 6.0, own: 'arches', fov: 62 }, { s: 4.4, own: 'stands', fov: 50 }], after: { bow: 84, up: 170, fills: 0.5, aim: 40 },
  blow: { every: 21, first: 17, gap: 8,
    by: {
      mountain: { kind: 'ship', id: 'mountain', from: [0, 70, 150], awe: true, share: 62, wait: 5.4, word: 'OUT FROM UNDER THE WALL', clear: 'CLEAR OF IT: STAY OUT', toast: 'The great gun is rising', say: ['skShell', 'awacs', KEEPER_LINES.skShell[1]], hits: ['skHit1', 'stationmaster', KEEPER_LINES.skHit1[1]], misses: ['skMiss1', 'stationmaster', KEEPER_LINES.skMiss1[1]] },
      side: { kind: 'side', awe: true, from: [0, 38, 0], reach: 3600, wait: 4.8, colour: [1.0, 0.62, 0.26], bell: true, word: 'CLIMB, OR DIVE BELOW THE RAILS', clear: 'CLEAR OF IT: STAY THERE', toast: 'All its lamps are out: a broadside', say: ['skSide', 'awacs', KEEPER_LINES.skSide[1]], hits: ['skHit2', 'stationmaster', KEEPER_LINES.skHit2[1]], misses: ['skMiss2', 'stationmaster', KEEPER_LINES.skMiss2[1]] },
      plough: { kind: 'ship', id: 'plough', from: [0, 20, -600], awe: true, share: 58, wait: 4.6, word: 'GET OUT OF ITS WAY', clear: 'OUT OF ITS WAY', toast: 'The plough is blowing off steam', say: ['skPlough', 'awacs', KEEPER_LINES.skPlough[1]], hits: ['skHit3', 'stationmaster', KEEPER_LINES.skHit3[1]], misses: ['skMiss3', 'stationmaster', KEEPER_LINES.skMiss3[1]] },
      sky: { kind: 'sky', awe: true, share: 45, low: 660, high: 3200, reach: 3800, from: [0, 100, 0], word: 'DIVE: DOWN INTO THE VALLEY', clear: 'YOU ARE UNDER IT: STAY LOW', toast: 'It is firing straight up', say: ['skSky', 'awacs', KEEPER_LINES.skSky[1]], hits: ['skHit3', 'stationmaster', KEEPER_LINES.skHit3[1]], misses: ['skMiss1', 'stationmaster', KEEPER_LINES.skMiss1[1]] },
    } },
};
for (const b of Object.values(STAGE.blow.by)) b.after = 'It has to let off steam: go in now';
export const KEEPER = {
  name: NAME, news: 'keeper', stage: null, scale: SCALE, parts: PARTS, core: CORE, kinds: KINDS, lines: KEEPER_LINES, solid, opens: 1e9, guns: { easy: 1, normal: 2, hard: 3 }, pay: 1700, reach: 270 * SCALE, muzzle: [11.6 * SCALE, 1.35 * SCALE], falls: FALLS,
  say: { found: `${NAME}: take it apart`, open: 'Only its gun is left', falls: 'The Harp is breaking', down: `${NAME} is stopped`, bare: 'HIT ITS CLOCK' }, make: (far, many) => new KeeperMeshes(far, many),
  slabs: [0.05, 0.052, 0.055], slab: (i, n) => { const s = i % 2 ? 1 : -1; return n === 1 ? [s * 15, 10 + 14 * Math.random(), i < 7 ? -170 + i * 6 : 130 + (i - 7) * 14] : [s * 15, 8 + 12 * Math.random(), -100 + i * 15]; },
  // its lamps from far off: along both running boards, white; the roofs' edges, warm; its tail red
  rows: [1, -1].flatMap(s => [own(-222, 232, 5.6, s * 15.2, 23, [5.2, 3.4, 1.5])]).concat([[[-7, 10, 235], [7, 10, 235], 2, [12, 1.2, 0.6]]]), beams: [[-7.4, 17.6, -227], [7.4, 17.6, -227], [0, 21.6, -227]],
};
const TURRETS = PARTS.map((p, i) => i).filter(i => PARTS[i].kind === 'turret'), FIRES = PARTS.map((p, i) => i).filter(i => PARTS[i].kind === 'engine'), MID = carOf(0), BREECH = carOf(GUN[2]);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _p = {}, _r = {}, _bs = {};
// when each arch of the Harp goes, seconds after its heart; there are twelve of them, the one at its nose first
const ARCH = i => 2.7 + 0.60 * i, AT = CARS.map(c => { const s = STOP + (c.z0 + HALF) * SCALE; return ARCH(clamp(Math.floor((s - HARP.from) / ((HARP.to - HARP.from) / 12)), 0, 11)) + 0.12; }), TIPS = AT[BREECH] - 1.1;

export class Stairkeeper extends Fortress {
  constructor(combat) {
    const slots = combat.enemies.slice(-PARTS.length), was = slots.map(e => ({ fort: e.fort, own: e.own, fortI: e.fortI, box: e.box, plain: e.plain })), S = { ...KEEPER }; super(combat, combat.jet.far, (s, n) => combat._many(s, n), slots, S); slots.forEach((e, i) => Object.assign(e, was[i])); this.was = was;
    this.halves = CARS.map(() => new THREE.Matrix4()); this.invs = CARS.map(() => new THREE.Matrix4()); this.mids = CARS.map(() => new THREE.Vector3()); this.quats = CARS.map(() => new THREE.Quaternion()); this.turn = CARS.map(() => 0); this.o = new THREE.Vector3(32768, 0, 32768); this.floors = CARS.map(() => null);
    S.solid = (x, y, z, pad = 0) => solid(x, y, z, pad) || this._gunHit(x, y, z, pad);
    this.s = FROM.north; this.left = PARTS.map(() => true); this.wings = [0, 0, 0, 0]; this.gunNow = [0, 0, 0]; this.gunWant = [0, 0]; this.lift = 0; this.jaws = 0; this.wheels = [0, 0, 0]; this.towers = [0, 1]; this.hpWas = PARTS.map(() => 0); this.shown = false; this.gunFell = new THREE.Matrix4(); this.gunFrom = new THREE.Matrix4(); this.leadAt = null; this.mouth = new THREE.Vector3(); this.now0 = 0; this.shells = 0; this.shell = { t: -1, a: new THREE.Vector3(), b: new THREE.Vector3(), life: 1 }; this.step = 0; this.omenT = 0; this.stars = Array.from({ length: 10 }, () => ({ t: -1, a: new THREE.Vector3(), b: new THREE.Vector3() }));
    this.pose = { near: true, aim: this.aim.map(() => [0, 0]), gun: this.gunNow, lift: 0, jaws: 0, wings: this.wings, roll: 0, wheels: this.wheels, towers: this.towers, fallen: null };
  }
  // Made while its briefing is read: the shapes, the snow's picture, and the shaders are ordered, or the film of its coming would wait for them on its first frame
  *ahead() {
    warmAll('omen'); yield* this.look.ahead(); yield; readySlides(); const C = this.C, R = game.renderer, W = game.world, scene = C.jet?.scene; if (this.ordered || !R?.compile || !W?.hdr || !game.camera || !scene?.add || !globalThis.document) return; this.ordered = true; if (!this.shown) { this.shown = true; scene.add(...this.meshes); this.look.hide(); }
    for (const o of [this.look.hull, this.look.wing, Band.ready(), Flash.ready()].filter(Boolean)) { yield; const was = R.getRenderTarget?.() ?? null; try { R.setRenderTarget(W.hdr); R.compile(o, game.camera, scene); } catch (e) { /* then at its first draw */ } finally { R.setRenderTarget(was); } }
  }
  _say(key, wait = 0.5, pri = 5) { if (key === 'fwOpen' && !this.seenIt) return; const k = 'sk' + key.slice(2), l = this.S.lines[k]; if (!l || this.silent || (l[0] === 'wing' && !(this.C.friendsUp > 0))) return; try { game.sound?.say?.(k, { who: l[0], text: l[1], pri, wait, ttl: 7, every: 60 }); } catch (e) { /* only words */ } }
  // Into the Nightwharf's place, and out of it again
  take() {
    const C = this.C; if (C.fortress === this) return; C.fortress.clear(); this.lent = C.fortress; this.slots.forEach((e, i) => { e.fort = this.S.parts[i]; e.own = this; e.fortI = i; e.box = 6500; e.plain = true; }); C.fortress = this;
    if (!this.shown && C.jet?.scene) { this.shown = true; C.jet.scene.add(...this.meshes); }
  }
  off() { const C = this.C; if (C.fortress !== this) return; this.look.hide(); C.fortress = this.lent; this.slots.forEach((e, i) => { e.shut = false; Object.assign(e, this.was[i]); }); }
  // Where the country's middle is in the world he flies in just now (it goes round every 65,536 m)
  _origin() { const P = this.C.player.pos; LINE.at(this.s + LONG / 2, _p); const w = v => 65536 * Math.round(v / 65536); this.o.set(32768 + w(P.x - 32768 - _p.x), 0, 32768 + w(P.z - 32768 - _p.z)); }
  // o: at: 'north' (out of the tunnel beyond the pass), 'bore' (it is about to come out of the Bore), 'glen', 'harp' (it stands there); or s: where its nose is; gone: the numbers of the parts that are gone already (a checkpoint); speed; radio: false
  send(o = {}) {
    if (this.broke) { try { game.scenery?.harp?.whole?.(); } catch (e) { /* only stone */ } this.broke = 0; } this.look.build(); this.take(); this.s = o.s ?? FROM[o.at ?? 'north'] ?? FROM.north; this.standing = this.s <= STOP + 1; this._origin(); LINE.at(this.s, _p); this.sending = true; this.S.stage = null; this.S.name = NAME; this.left.fill(true); this.floors.fill(null); this.pose.fallen = null; this.phase = 'none'; super.send({ speed: SPEED.open, loop: false, ...o, radio: false, x: _p.x + this.o.x, z: _p.z + this.o.z, y: 5000, heading: 0, route: [], opens: Infinity }); this.sending = false; this.silent = o.radio === false;
    this.top = o.speed ?? SPEED.open; this.speed = this.standing ? 0 : this.top; this.hot = !o.calm; this.wings.fill(0); this.gunNow.fill(0); this.gunWant.fill(0); this.lift = this.jaws = 0; this.gap = 0; this.town = 0; this.shells = 0; this.townAt = -99; this.step = 0; this.blowN = 1; this.skies = 0; this.breathT = 0; this.spit = 0; this.ran = false; this.ran0 = 0; this.seenIt = this.cried = false; this.flash = 0; this.runT = -1; this.shell.t = -1; for (const q of this.stars) q.t = -1; this.lastBlow = ''; this.leadAt = null; this.was0 = this.where; this.plan = null; this.told = 0; this.stopped = 0; this.gathering = false; this.roll = 0; this.blowT = 0; this.water = 0; this._time();
    for (const i of o.gone ?? []) { const e = this.slots[i]; e.alive = false; this.left[i] = false; this.look.life.value[e.fort.tag] = 0; this.burning.push({ at: e.fort.nozzle ?? e.fort.at, half: e.fort.half, since: -99 }); }
    this._place(); for (const e of this.slots) { e.shut = false; this._ride(e); this.hpWas[e.fortI] = e.hp; } this._open(); this.dist = this.pos.distanceTo(this.C.player.pos); try { game.scenery?.line?.lamps?.('red'); } catch (e) { /* only lamps */ } if (FIRES.every(i => !this.left[i])) { this.s = STOP; this.standing = true; this.speed = 0; this._place(); this.unfold(); } return this;
  }
  clear() { if (this.sing) this._sings(0, 0.2); const was = this.busy || this.hulk; super.clear(); this.leadAt = null; this.shell.t = -1; Band.hide(); Flash.t = 9; Flash.show(0); if (was && !this.sending) { clearSlides(); try { game.scenery?.line?.lamps?.(null); if (this.broke) game.scenery?.harp?.whole?.(); } catch (e) { /* only lamps */ } this.broke = 0; } if (!this.sending) this.off(); }
  shift(v) { this.o.x += v.x; this.o.z += v.z; if (this.hulk || this.phase === 'falling') { this.gunFrom.elements[12] += v.x; this.gunFrom.elements[14] += v.z; for (const f of this.floors) if (f) { f.x += v.x; f.z += v.z; } } for (const q of [this.shell, ...this.stars]) { q.a.add(v); q.b.add(v); } if (this.busy) { this.pos.add(v); this._place(); for (const e of this.slots) this._ride(e); } else if (this.hulk) this._place(); }
  // Onto the stage: the film of its coming (or none: from a checkpoint), its name, the wide bar
  show(film = true) { this._sings(0, 0.6); this.singT = 0; this.S.stage = STAGE; this.tagUp = null; if (film) { this.s = FROM.film; this.speed = 128; this._place(); } game.boss?.raise?.({ id: 'keeper', F: this, film }); if (film) { if (!game.boss?.film) { this.s = FROM.north; this.speed = this.top; this._place(); } this._say('fwCapt0', 5.2, 7); this._say('fwWing', 3.0, 6); } this.told = 0; return this; }
  // The half minute before it (0 to 1, asked every frame): snow comes off the walls, near him and nearer the mouth it will come out of; every lamp of the line goes red; steam and a low light stand in the tunnel
  omen(k) {
    game.boss?.omen?.(k, STAGE.horn); const C = this.C, now = C.now ?? 0; if (k > 0.05 && !(this.redT > now - 2 && this.redT <= now)) { this.redT = now; warmAll('omen'); try { game.scenery?.line?.lamps?.('red'); } catch (e) { /* only lamps */ } } if (now < this.omenT && this.omenT - now < 3) return; this.omenT = now + 1.5 - 1.05 * k; if (!this.busy) this._origin();
    if (k > 0.1) {          // (the rails: one long sound that rises with it, and is gone as it comes out)
      if (now > (this.singT ?? 0) || now < (this.singT ?? 0) - 30) { this.singT = now + 18.5; this.sing = hear('railsSing', null, 1, 4000, NOW); this.singG = this.sing?.gain?.gain?.value ?? 0; try { this.sing.gain.gain.value = this.singG * 0.1; } catch (e) { /* only a sound */ } }
      this._sings(0.12 + 1.0 * k * k, 0.5);
    }
    const P = C.player.pos, w = C.player.fwd, a = Math.atan2(w?.x ?? 0, w?.z ?? -1) + rnd(0.75), r = 700 + 1500 * Math.random(); if (k > 0.12) for (let i = 0; i < 1 + k; i++) sheds(P.x + Math.sin(a + i * 0.4) * r, P.z + Math.cos(a + i * 0.4) * r, 1.3 + 1.2 * k);          // (before him, where he sees it)
    place(NORTH.from, 0, 0, _p); if (k > 0.3) { const x = _p.x + this.o.x, z = _p.z + this.o.z; sheds(x + rnd(420), z + rnd(420), 0.7 + k); const h = _p.heading; cloud(x + rnd(40), _p.y + 30 + rnd(20), z + rnd(40), -Math.sin(h + Math.PI) * (30 + 60 * k), 9, -Math.cos(h + Math.PI) * (30 + 60 * k), 5, 26, 90 + 60 * k, 0.5 + 0.4 * k, 0.6); }
  }
  _sings(k, soft) { try { const g = this.sing?.gain?.gain; if (!g) return; g.setTargetAtTime(this.singG * k, this.sing.gain.context.currentTime, soft); if (!k) this.sing = null; } catch (e) { this.sing = null; } }
  // Its portrait, and where he is when the stick is his: it has come out from between the walls of the pass, and the place he sees it from is looked for there (from inside the cutting there is none). The same if he presses the film away
  _handed(f) { const G = game.boss, was = G.film, q = { spot: null }; f.placed = true; this.s = FROM.north; this._place(); G.film = q; try { G._stand(game.flight); } catch (e) { /* no flight: a test */ } finally { G.film = was; } f.spot = q.spot; if (game.world) game.world.reset = true; if (game.rig) game.rig.started = false; }
  // ---- its own time: the right one, as long as it runs
  _time() { const d = new Date(); this.now0 = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() - this.age; }
  count(kind) { if (kind === 'engine') { let n = 0; for (const i of FIRES) if (this.left?.[i]) n++; return n; } return super.count(kind); }
  get health() { if (!this.up) return 0; let have = 0, all = 0; for (const e of this.slots) { all += e.maxHp; have += this.left[e.fortI] ? Math.max(0, e.hp) : 0; } return have / all; }
  // where it is on its way: 'north' (this side of the Bore), 'bore' (its nose is in it), 'glen' (out of it, on its way down), 'harp'
  get where() { return this.standing ? 'harp' : this.s > BORE.to ? 'north' : this.s > BORE.from ? 'bore' : 'glen'; }
  // is all of it in the mountain, and he is not in there with it?
  get hidden() { return this.up && !this.standing && !this.with && this.s > BORE.from + 6 && this.s + FULL < BORE.to - 6; }
  // which of its parts can be hit: a gun while its carriage is in the open (or he is in the tunnel behind it); an engine while its wings stand open; its clock when it has come up out of the breech
  _open() {
    for (const e of this.slots) {
      const i = e.fortI, k = e.fort.kind; if (!this.left[i]) { e.alive = false; continue; } const t = this.with || this.standing ? null : tunnelAt(this.s + (e.fort.at[2] + HALF) * SCALE);
      const free = k === 'engine' ? this.wings[FIRES.indexOf(i)] > 0.3 || (e.alive && !e.shut && this._chased(e)) : k === 'core' ? this.phase === 'open' && (this.lift > 0.55 || (e.alive && !e.shut && this._chased(e))) : true;
      // (shut it can be hit all the same, for a third: there is always something to do, and what strikes the breech on the Harp makes them fire the sooner)
      const can = this.phase !== 'falling' && !t && (free || (k === 'engine' ? this.phase === 'armoured' && this.step === 1 : k === 'core' && this.standing && this.phase === 'open')); if (can && e.shut === free) { e.shut = !free; e.k = (free ? KINDS : SHUT)[k]; }
      if (can === e.alive) continue; e.alive = can; if (can) { this._ride(e); this.hpWas[i] = e.hp; e.seeT = 0; } else { const C = this.C; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } }
    }
  }
  // (asked by the fight as it is hit: src/combat.js) what gets through
  takes(e, damage) {
    if (!e.shut) return damage; const C = this.C, B = game.boss; if (e.fort.kind === 'core' && B?.F === this && !B.b && !(this.town > 0) && this.gap <= 0) B.blowIn = Math.max(0.6, B.blowIn - 1.2 * Math.min(1, damage / 30));
    if ((this.shutT ?? -99) < C.now - 30 || this.shutT > C.now) { this.shutT = C.now; C.toast('Shut: only a third gets through', 'info'); } return damage * 0.33;
  }
  _chased(e) { for (const m of this.C.missiles) if (m.alive && m.target === e && m.pos.distanceToSquared(e.pos) < 4e6) return true; return false; }

  // ---------------------------------------------------------------- where it stands: every carriage by itself on the rails
  _place() {
    const falling = this.phase === 'falling' || this.hulk, t = falling ? this.fallT : 0;
    for (let i = 0; i < CARS.length; i++) {
      const c = CARS[i], l = (c.z1 - c.z0) * SCALE, m = this.s + (c.mid + HALF) * SCALE; LINE.at(m - 0.36 * l, _p); LINE.at(m + 0.36 * l, _r); const dx = _p.x - _r.x, dy = _p.y - _r.y, dz = _p.z - _r.z, h = Math.atan2(-dx, -dz), p = Math.atan2(dy, Math.hypot(dx, dz)), M = this.mids[i].set((_p.x + _r.x) / 2 + this.o.x, (_p.y + _r.y) / 2, (_p.z + _r.z) / 2 + this.o.z); this.turn[i] = h; let roll = 0, pitch = p, yaw = h;
      if (falling) { const f = this._fallen(i, t, M); pitch += f.pitch; roll = f.roll; yaw += f.yaw; } else if (this.speed > 4) { roll = 0.004 * Math.sin(this.age * 2.3 + i * 1.7); M.y += 0.25 * Math.sin(this.age * 5.1 + i * 2.1) * clamp(this.speed / 60); }
      const Q = this.quats[i].setFromEuler(_e.set(pitch, yaw, roll)), H = this.halves[i].compose(M, Q, this.size); _a.set(0, 0, -c.mid * SCALE).applyQuaternion(Q); H.elements[12] += _a.x; H.elements[13] += _a.y; H.elements[14] += _a.z; this.invs[i].copy(H).invert();
    }
    this.body.copy(this.halves[MID]); this.inv.copy(this.invs[MID]); if (!falling) { this.quat.copy(this.quats[MID]); this.heading = this.turn[MID]; this.fwd.set(0, 0, -1).applyQuaternion(this.quat); this.pos.setFromMatrixPosition(this.body); this.water = this.pos.y; }
    const G = this.gunNow, lift = this.lift; this.look.aimed(this.halves[BREECH], G, lift);
  }
  world(at, out) { return out.set(at[0], at[1], at[2]).applyMatrix4(this.halves[carOf(at[2])]); }
  _nearCar(p) { let best = MID, d = 1e18; for (let i = 0; i < CARS.length; i++) { const k = this.mids[i].distanceToSquared(p); if (k < d) { d = k; best = i; } } return best; }
  toOwn(v) { return v.applyMatrix4(this.invs[this._nearCar(v)]); }
  own(v) { return this.toOwn(v); }
  _gunHit(x, y, z, pad) { const [h, v] = this.gunNow; x -= GUN[0]; y -= GUN[1]; z -= GUN[2]; if (Math.abs(x) > 90 || z > 40 || z < -160) return false; const c = Math.cos(h), s = Math.sin(h), x1 = x * c - z * s, z1 = x * s + z * c, a = Math.cos(v), b = Math.sin(v); return gunSolid(x1, y * a + z1 * b, z1 * a - y * b, pad); }
  _ride(e) { const p = e.fort, i = p.half; if (p.kind === 'core') e.pos.setFromMatrixPosition(this.look.heartAt); else this.world(p.at, e.pos); _t.set(0, 0, -1).applyQuaternion(this.quats[i]); e.fwd.copy(_t); e.quat.copy(this.quats[i]); e.vel.copy(_t).multiplyScalar(this.phase === 'falling' ? 0 : this.speed); e.dist = e.pos.distanceTo(this.C.player.pos); }
  // what touches it: asked in the carriage that is nearest
  _touch() { const i = this._nearCar(this.C.player.pos); this.inv.copy(this.invs[i]); super._touch(); this.inv.copy(this.invs[MID]); }
  stops(t) { if (!this.up || t.pos.distanceToSquared(this.pos) > this.S.reach ** 2) return false; const i = this._nearCar(t.pos); if (this.mids[i].distanceToSquared(t.pos) > 62500 && !(this.gunNow[1] > 0.1)) return false; this.inv.copy(this.invs[i]); this.body.copy(this.halves[i]); const r = super.stops(t); this.inv.copy(this.invs[MID]); this.body.copy(this.halves[MID]); return r; }
  _rockets() { const C = this.C; for (const m of C.missiles) { if (!m.alive || !(m.prox > 0) || m.pos.distanceToSquared(this.pos) > this.S.reach ** 2) continue; this.toOwn(_d.copy(m.pos)); if (this.S.solid(_d.x, _d.y, _d.z, 1)) { C.explode(m.pos, 0.5); C._end(m); } } }
  _shoo(dt) { for (const f of this.C.friends) { if (!f.alive || f.pos.distanceToSquared(this.pos) > (290 * this.scale) ** 2) continue; this.toOwn(_d.copy(f.pos).addScaledVector(f.vel, 0.4)); if (this.S.solid(_d.x, _d.y, _d.z, 10)) f.pos.y += 110 * dt; } }

  // ---------------------------------------------------------------- how it runs
  _fly(dt) {
    const n = this.s, tail = n + FULL; let want = this.top; if (this.film0 > 0) want = this.speed; else if (this.standing) want = 0; else if (n <= BORE.from) want = this.ran ? SPEED.run : SPEED.glen; else if (n < BORE.to) want = this.hidden ? SPEED.hidden : n < BORE.from + 700 || this.with ? SPEED.bore : SPEED.bore + 10;
    if (n < BORE.from) { const d = n - STOP; if (d < want * want / 13) want = Math.min(want, Math.sqrt(13 * Math.max(d, 0)) + 1.5); }
    this.speed += clamp(want - this.speed, -26 * dt, 14 * dt); this.s = Math.max(STOP, n - this.speed * dt); this.roll = (this.roll + this.speed * dt / (4.2 * SCALE)) % (Math.PI * 2); this.vel.copy(this.fwd).multiplyScalar(this.speed);
    if (n > BORE.to && this.s <= BORE.to) { this.C.emit('keeper:bore', { in: true }); this._horn(1); } if (n > BORE.from && this.s <= BORE.from) { this.C.emit('keeper:bore', { in: false }); this._horn(1); hear('bossTear', this.pos, 0.6, 6000, NOW); } if (n > BORE.from + 900 && this.s <= BORE.from + 900) this._horn(0.7);
    if (!this.standing && this.s <= STOP + 0.5) { this.s = STOP; this.standing = true; this.speed = 0; hear('hullGroan', this.pos, 1, 6000, NOW); this.C.emit('keeper:harp', this); }
    // he is in the tunnel with it?
    const P = this.C.player.pos, q = beside(P.x - this.o.x, P.z - this.o.z, P.y, _bs); this.with = !!q && Math.abs(q.side) < 75 && q.up > -5 && q.up < 128 && !!tunnelAt(q.s) && q.s > BORE.from && q.s < BORE.to; void tail;
  }
  _horn(k) { hear(has('keeperHorn') ? 'keeperHorn' : 'bossHorn', this.dist < 9000 ? this.pos : null, k, 8000, NOW); }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    if (!this.busy) return; const G = game.boss, blow = G?.F === this ? G.b : null; this.gathering = blow?.stage === 'gather'; if (this.gap > 0 && (this.gap -= dt) <= 0) this.C.emit('keeper:vents', { open: false }); this.film0 = G?.F === this && G.film && !G.film.glimpse && !G.film.end ? 1 : 0; if (this.up && (this.hidden || this.ran && !this.standing)) this.hush = Math.max(this.hush, 0.25);
    { const f = this.film0 ? G.film : null; if (f) { this.filmF = f; if (!f.placed) { let at = 0; for (const q of f.shots ?? []) { if (q.his) break; at += q.s; } if (f.t >= at) this._handed(f); } } else if (this.filmF) { if (!this.filmF.placed && G?.F === this && !this.C.player.dead) this._handed(this.filmF); this.filmF = null; } }
    if (this.film0) this.said = -1; else if (this.said === -1) this.said = 0;          // (what to do about it is said when he has the stick, not while it still stands in the tunnel)
    super.update(dt); if (this.phase === 'none') return; if ((this.warmT = (this.warmT ?? 0) - dt) <= 0) { this.warmT = 2; warmAll(this.step); } this._shots(dt); this.shows(dt); this._warns(dt); if (!this.up) return; this._run(dt); this._open(); this._towns(dt);
    // (what strikes its open vents, or its clock, while it lets off steam after a blow does half as much again)
    for (const e of this.slots) { const i = e.fortI; if (!e.alive) continue; if (this.gap > 0 && e.fort.kind === 'engine' && e.hp < this.hpWas[i]) { e.hp -= (this.hpWas[i] - e.hp) * 0.5; if (e.hp <= 0) { this.C._kill(e, 'missile'); continue; } } this.hpWas[i] = e.hp; }
    const n = this.phase === 'open' ? 2 : G?.F === this ? Math.min(1, G.now) : 0; if (n > this.step) { this.step = n; if (n === 1) { this._say('fwVents', 5, 7); this.breathT = 11; } this.C.emit('keeper:step', { step: n }); }
    if (n === 2 && !this.seenIt && this.lift > 0.5) { this.seenIt = true; this._say('fwOpen', 0.1, 7); this._say('fwClock', 5.5, 6); } if (n === 2 && !this.cried && this.slots[CORE].hp < this.slots[CORE].maxHp * 0.5) { this.cried = true; this._say('fwHands', 0.2, 7); }
    this.leadAt = null; if (this.hidden) { place(BORE.from - 60, 0, 40, _p); this.leadAt = this.mouth.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); } this._steams(dt);
  }
  // Wings, wheels, gun, breech, clock: how they stand now (the replay asks for the same)
  shows(dt) {
    const G = game.boss, up = this.up, replay = !!game.replay?.on, K = this.look.keep.value, t = this.age;
    if (!replay) {
      this.breathT = (this.breathT ?? 0) + dt; const u = this.breathT % 13, pair = Math.floor(this.breathT / 13) % 2, breath = this.step === 1 && !this.gathering && !(this.gap > 0) && !G?.b && u < 7.5;
      for (let i = 0; i < 4; i++) { const there = this.left[FIRES[i]], want = this.phase !== 'armoured' ? 0 : there && (this.gap > 0.6 || breath && (i & 1) === pair) ? 1 : 0; this.wings[i] += clamp(want - this.wings[i], -dt / 1.5, dt / 0.7); }
      // the gun: up for a blow, straight before it for the towns, down again when it has fired; its breech opens when it lies
      const b = G?.F === this ? G.b : null, W = this.gunWant, N = this.gunNow; W[0] = W[1] = 0; if (this.town > 0) { W[1] = 0.60; } else if (b?.B.id === 'mountain' && (b.stage === 'gather' || b.t < 0.5) && b.slide) { this.world(GUN, _a); _b.set(...b.slide.P[0]).sub(_a); const d = Math.hypot(_b.x, _b.z); W[0] = clamp(wrapPi(Math.atan2(-_b.x, -_b.z) - this.turn[BREECH]), -0.62, 0.62); W[1] = clamp(Math.atan2(_b.y, d) + 0.16, 0.34, 0.80); } else if (b?.B.kind === 'sky') W[1] = 0.98;
      const rise = W[1] > 0.05 ? 0.30 : 0.26; N[1] += clamp(W[1] - N[1], -rise * dt, rise * dt); if (N[1] < 0.20) W[0] = 0; N[0] += clamp(W[0] - N[0], -0.30 * dt, 0.30 * dt); N[2] += (0 - N[2]) * Math.min(1, dt * 1.6);
      const open = this.phase === 'open' && this.gap > 0.4 && N[1] < 0.06 && !(this.town > 0); this.jaws += clamp((open || this.lift > 0.05 ? 1 : 0) - this.jaws, -dt / 1.1, dt / 1.0); this.lift += clamp((open && this.jaws > 0.55 ? 1 : 0) - this.lift, -dt / 1.2, dt / 1.5);
    }
    this.S.loop = this.lift > 0.3 && has('keeperClock') ? 'keeperClock' : has('keeperTrain') ? 'keeperTrain' : 'tracksLoop';
    for (let i = 0; i < 3; i++) this.wheels[i] = (this.wheels[i] + dt * [0.9, -1.22, 0][i]) % (Math.PI * 2); this.wheels[2] = 0.8 * Math.sin(t * 5.2); for (let i = 0; i < 2; i++) this.towers[i] = (this.towers[i] + dt * (0.35 + 0.1 * i)) % (Math.PI * 2);
    const S = this.pose; S.lift = this.lift; S.jaws = this.jaws; S.roll = this.roll; const sec = up ? this.now0 + this.age : this.now0 + this.stopped; K.x = (sec / 43200) % 1; K.y = Math.floor(sec / 20) / 180 % 1; K.w += ((this.gap > 0 && this.phase === 'armoured' ? 2.0 : 1.05 + 0.15 * Math.sin(t * 1.3)) - K.w) * Math.min(1, dt * 2); if (up) K.z = 1;
  }
  // Steam from the vents that stand open, smoke at the mouth of the Bore before it comes, the snow the plough throws to both sides
  _steams(dt) {
    const C = this.C; if ((this.steamT = (this.steamT ?? 0) - dt) <= 0) { this.steamT = 0.09; for (let i = 0; i < 4; i++) if (this.wings[i] > 0.4 && this.left[FIRES[i]] && this.dist < 7000) { const c = ENGINES[i]; this.world([rnd(3), 21.5, c.mid + rnd(8)], _c); C._spawn('puff', _c, rnd(9) + this.vel.x * 0.5, 46 + 26 * Math.random(), rnd(9) + this.vel.z * 0.5, 1.5 + 0.6 * Math.random(), 9, 44); } }
    if (this.s < BORE.from + 2300 && this.s > BORE.from - 150 && (this.mouthT = (this.mouthT ?? 0) - dt) <= 0) { const k = clamp(1 - (this.s - BORE.from) / 2300); this.mouthT = 0.42 - 0.3 * k; place(BORE.from - 10, rnd(40), 30 + rnd(24), _p); const h = _p.heading + Math.PI, v = 18 + 70 * k; cloud(_p.x + this.o.x, _p.y, _p.z + this.o.z, -Math.sin(h) * v, 10 + 14 * Math.random(), -Math.cos(h) * v, 5 + 3 * Math.random(), 24 + 16 * k, 80 + 70 * k, 0.55 + 0.4 * k, 0.5); if (k > 0.55 && Math.random() < 0.3) sheds(_p.x + this.o.x + rnd(300), _p.z + this.o.z + rnd(300), 1); }
    if (this.speed > 20 && this.dist < 6500 && !tunnelAt(this.s) && (this.snowT = (this.snowT ?? 0) - dt) <= 0) { this.snowT = 0.055; const k = clamp(this.speed / 80); for (const s of [1, -1]) { this.world([s * 9, 6, -HALF + 2], _c); const h = this.turn[0], r = 40 + 34 * Math.random(); C._spawn('puff', _c, Math.cos(h) * s * r * k - Math.sin(h) * this.speed * 0.8, 24 + 22 * Math.random(), -Math.sin(h) * s * r * k - Math.cos(h) * this.speed * 0.8, 1.7 + 0.7 * Math.random(), 14, 62 + 30 * Math.random()); } }
  }
  telling() { if (this.hidden) return 'In the mountain: wait below'; if (this.phase === 'armoured' && this.step === 1) { for (const i of FIRES) if (this.slots[i].alive && !this.slots[i].shut) return 'Vents open: hit the engines'; return 'Vents shut: wait for its blow'; } if (this.phase === 'open') return this.slots[CORE].alive && !this.slots[CORE].shut ? 'Breech open: hit the clock' : 'Breech shut: wait for the gun'; return null; }
  afterWord() { return this.phase === 'open' ? 'It has fired: its breech opens now' : this.step < 1 ? 'Its batteries are silent: go in now' : null; }

  // ---------------------------------------------------------------- its great blows (what is the same for all: src/boss.js)
  canBlow() { return !this.hidden && !(this.gap > 0) && !(this.town > 0) && !this.ran0 && this.s < NORTH.from - 1200 && this.lift < 0.1 && !(this.s < BORE.to + 200 && this.s > BORE.from - 1100 && !this.with ); }
  _rel() { const P = this.C.player.pos, q = this._rl ??= new THREE.Vector3(); return this.toOwn(q.copy(P)); }
  _before(q) { const a = (-HALF - q.z) * SCALE; return a > 60 && a < 1700 && Math.abs(q.x) * SCALE < 150 + 0.42 * a && q.y * SCALE > -90 && q.y * SCALE < 210 + 0.24 * a; }
  nextBlow() {
    const q = this._rel(), P = this.C.player, high = q.y * SCALE; if (high > 900 && this.lastBlow !== 'sky' && this.skies < this.blowN / 3) return 'sky'; if (!this.standing && this._before(q)) return 'plough'; const beside = Math.abs(q.z) < HALF * 1.1 && high > -80; if (this.lastBlow === 'mountain' && beside) return 'side';
    this.plan = Slide.above(this.C, P.pos, _u.copy(P.vel).multiplyScalar(1.5)); return this.plan ? 'mountain' : 'side';
  }
  blowWait(kind) { return kind === 'sky' ? clamp((this._rel().y * SCALE - 420) / 95, 5.4, 9.5) : null; }
  bears(B) { return B.id === 'plough' ? this._before(this._rel()) : B.id === 'mountain' ? !!this.plan && this.dist < 5200 : null; }
  // while it gathers: which wall is to come down. It follows him until a second and a half before
  aims(b) {
    const P = this.C.player; if (b.B.id !== 'mountain') return; const left = b.wait - b.t; if (b.slide && (left < 1.5 || this.C.now < (b.asked ?? 0))) { if (left < 1.5 && !b.fixed) { b.fixed = true; b.slide.cracks(); game.sound?.beep?.(1180, 0.08, 0.14); } return; } b.asked = this.C.now + 0.3; const at = Slide.above(this.C, P.pos, _u.copy(P.vel).multiplyScalar(clamp(left * 0.5 + 1.1, 1.5, 3.2))) ?? (b.slide ? null : this.plan); if (at) Band.slide(b.slide = new Slide(this.C, at[0], at[2], { wide: 440 }));
  }
  // The way it will take lies on the land (src/keeper-warn.js), and the wall itself begins to move
  _warns(dt) {
    const G = game.boss, b = G?.F === this && !G.film && !this.C.player.dead ? G.b : null, id = b?.B.id; let k = 0, hot = 0, from = -200;
    if (id === 'mountain' && b.stage === 'gather' && b.slide) { k = 1; hot = b.fixed ? 1 : 0; b.slide.stirs(clamp(b.t / b.wait), dt); } else if (id === 'mountain' && b.fall && !b.fall.done) { k = 0.8; hot = 1; from = b.fall.front - 60; }
    else if (id === 'plough' && (b.stage === 'gather' || b.t < 2.6)) { k = 1; hot = b.stage !== 'gather' || b.wait - b.t < 1.5 ? 1 : 0; from = b.stage === 'gather' ? -200 : b.front ?? 0; this.world([0, 4, -HALF], _a); Band.sheet(_a, this.turn[0], (x, z) => Math.max(0, this.C.ground?.(x, z) ?? 0)); }
    Band.show(k, hot, from, dt); Flash.show(dt);
  }
  gathers(kind, t, wait) {
    const b = game.boss?.b, C = this.C; if (b?.B.id === 'plough') { this.spit = clamp(t / wait); if ((this.spitT = (this.spitT ?? 0) - 1 / 60) <= 0) { this.spitT = 0.07; for (const s of [1, -1]) { this.world([s * 12, 9, -HALF + 8], _c); C._spawn('puff', _c, s * Math.cos(this.turn[0]) * 50, 16, -s * Math.sin(this.turn[0]) * 50, 1.2, 10, 40 + 50 * this.spit); } } }
    if (b && b.t < 0.05) { hear('hullGroan', this.pos, 0.9, 6000, NOW); if (b.B.id === 'mountain' || kind === 'sky') hear('bossGroan', this.pos, 0.8, 6000, NOW); }
  }
  fired(kind) {
    const b = game.boss.b, C = this.C; this.lastBlow = b.B.id ?? kind; this.blowN++; if (kind === 'sky') this.skies++; if (b.B.id === 'mountain') { this._mouthBlast(); this.look.aimed(this.halves[BREECH], this.gunNow, this.lift); const q = this.shell; q.t = 0; q.a.set(0, 0, -MUZZLE).applyMatrix4(this.look.gunAt); q.b.set(...b.slide.P[0]); q.life = clamp(q.a.distanceTo(q.b) / 2600, 0.35, 1.1); b.fall = mountain(q.b.x, q.b.z, { C, wide: 440, wait: q.life, hit: k => { const G = game.boss, P = C.player; if (G?.b) G._hit(k); else if (!P.dead && !(P.invuln > 0)) C._hurt(Math.min(k, Math.max(1, 94 - P.damage)), 'hit'); }, share: b.B.share }); }
    if (kind === 'sky') { this._mouthBlast(); for (const [i, q] of this.stars.entries()) { q.t = -0.04 * i; q.a.set(0, 0, -MUZZLE).applyMatrix4(this.look.gunAt); const P = C.player; q.b.set(P.pos.x + P.vel.x * 0.8 + rnd(900), this.water + 520 + 420 * Math.random(), P.pos.z + P.vel.z * 0.8 + rnd(900)); } }
    if (b.B.id === 'plough') { hear('bossBlast', this.pos, 0.7, 5000, NOW); hear('splashBig', this.pos, 1, 5000, { lag: 0, rate: 0.6 }); }
  }
  // a gun as long as this one: fire, a ring of smoke, and every roof loses its snow
  _mouthBlast() {
    const C = this.C, g = this.look.gunAt, near = clamp(1.7 - this.dist / 3000, 0.35, 1); this.gunNow[2] = 9; this.flash = 1; this.stoppedEar = 1; if (game.boss) game.boss.blaze = Math.max(game.boss.blaze ?? 0, 2.4 * near); game.haptics?.pulse?.(1, 1, 1100); game.rig?.hit?.(0.05 * near); _c.set(0, 0, -MUZZLE - 4).applyMatrix4(g); _d.set(0, 0, -1).transformDirection(g); Flash.at(_c, 340 + 160 * near); C._spawn('flash', _c, 0, 0, 0, 0.25, 26, 70); for (let i = 0; i < 7; i++) C._spawn('fire', _c, _d.x * (60 + 130 * Math.random()) + rnd(26), _d.y * (60 + 130 * Math.random()) + rnd(26), _d.z * (60 + 130 * Math.random()) + rnd(26), 0.45 + 0.35 * Math.random(), 20, 58);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; _a.set(Math.cos(a), Math.sin(a), 0).transformDirection(g); C._spawn('smoke', _c, _a.x * 55 + _d.x * 40, _a.y * 55 + _d.y * 40, _a.z * 55 + _d.z * 40, 4.2, 40, 170); } for (let i = 0; i < 14; i++) { this.world([(i % 2 ? 1 : -1) * (8 + 6 * Math.random()), 26, -120 + i * 17], _c); C._spawn('puff', _c, rnd(12), 9, rnd(12), 2.4, 14, 60); }
    if (!hear('keeperGun', this.pos, 1.6, 12000, NOW)) { hear('bossBlast', this.pos, 1.5, 12000, { lag: 0, rate: 0.72 }); hear('bigBoom', this.pos, 1.6, 12000, { lag: 0, rate: 0.55 }); hear('thunderNear', this.pos, 1.1, 12000, { lag: 0, rate: 0.62 }); } game.rig?.knock?.(0.02 * clamp(1.6 - this.dist / 3500, 0.2, 1));
  }
  // how long a blow of its own goes on, and what it does meanwhile: true while it does
  burns(b, dt, St) {
    const P = this.C.player; if (b.B.id === 'mountain') { const f = b.fall; if (!f) return false; if (f.struck || f.done) return b.t < 1.5; const q = f.along(P.pos.x, P.pos.z); return b.t < 8 && f.front < Math.min(q.s + 500, f.long + 150); }
    // the plough: a wall of steam and snow that goes out before it along the line, some fourteen hundred metres
    const out = 520 * b.t, h = this.turn[0], C = this.C; b.front = out; if ((b.puffT = (b.puffT ?? 0) - dt) <= 0 && b.t < 2.4) { b.puffT = 0.045; { this.world([rnd(8), 6 + 8 * Math.random(), -HALF - 1], _c); const a = h + rnd(0.2), v = 380 + 240 * Math.random(); C._spawn('puff', _c, -Math.sin(a) * v, 26 + rnd(24), -Math.cos(a) * v, 1.7 + 0.5 * Math.random(), 24, 110); } const a = h + rnd(0.36), v = 340 + 330 * Math.random(); this.world([rnd(10), 14 + 10 * Math.random(), -HALF - 6], _c); cloud(_c.x, _c.y, _c.z, -Math.sin(a) * v, 34 + 26 * Math.random(), -Math.cos(a) * v, 3.4 + 1.6 * Math.random(), 34, 150 + 60 * Math.random(), 1, 0.55); }
    const q = this._rel(), a = (-HALF - q.z) * SCALE; if (a < out && b.t < 3.2 && this._before(q)) St._hit(b.B.share); return b.t < 3.3;
  }
  // on the display: only the way out. (Where it comes down lies on the land: _warns). true: he is in it
  marksBlow(b, g, hud, camera, hot, blink) {
    const P = this.C.player.pos, W = hud.w, H = hud.h, m = camera.matrixWorld.elements, rx = m[0], rz = m[2]; let inIt = false, side = 0, up = false;          // (rx, rz: the camera's right hand)
    if (b.B.id === 'mountain') { const S = b.fall ?? b.slide; if (!S) return false; inIt = b.fall ? !b.fall.done && b.fall.within(P) : S.within(P); const q = S.along(P.x, P.z); S.at(q.s, _a); S._dirs(q.s); const off = (P.x - _a.x) * -S.dz + (P.z - _a.z) * S.dx, way = off >= 0 ? 1 : -1; side = (-S.dz * rx + S.dx * rz) * way; up = P.y > q.y + 60; }
    else { const h = this.turn[0], q = this._rel(); inIt = this._before(q); side = (Math.cos(h) * rx - Math.sin(h) * rz) * (q.x >= 0 ? 1 : -1); up = q.y > 50; }
    // (which way out: one large arrow, to the side that is nearer, or up)
    if (inIt && blink) { const a = up || Math.abs(side) < 0.3 ? -Math.PI / 2 : side > 0 ? 0 : Math.PI, x = W / 2 + Math.cos(a) * 118, y = H * (H > W ? 0.46 : 0.5) + Math.sin(a) * 70; g.save(); g.translate(x, y); g.rotate(a); for (let i = 0; i < 2; i++) { const o = i * 17 - 8; g.beginPath(); g.moveTo(o + 16, 0); g.lineTo(o - 5, -22); g.lineTo(o - 14, -22); g.lineTo(o + 6, 0); g.lineTo(o - 14, 22); g.lineTo(o - 5, 22); g.closePath(); g.lineWidth = 3.4; g.strokeStyle = 'rgba(12,8,8,0.7)'; g.stroke(); g.fillStyle = '#ffd9a0'; g.fill(); } g.restore(); } return inIt;
  }
  blown() { this.spit = 0; this._vents(); }
  _vents(s = GAP) { this.gap = s; if (this.phase === 'open' && game.boss?.F === this) game.boss.blowIn = Math.min(game.boss.blowIn, s + 2.5); this.breathT = 13 * Math.ceil(((this.breathT ?? 0) + s) / 13) - s - 2.5; hear(has('keeperVents') ? 'keeperVents' : 'hullGroan', this.pos, 0.8, 4000); if (this.phase === 'open') hear('bossGroan', this.pos, 0.5, 5000); this.C.emit('keeper:vents', { open: true }); }
  // On the Harp it does not only fight him: when its vents have shut it fires down the valley, at the towns
  _towns(dt) {
    if (!this.standing || game.boss?.film) return; if (this.town > 0) { const was = this.town; this.town -= dt; if (this.town <= 0) { this.shells++; this._mouthBlast(); const q = this.shell; q.t = 0; q.a.set(0, 0, -MUZZLE).applyMatrix4(this.look.gunAt); _d.set(0, 0, -1).transformDirection(this.look.gunAt); q.b.copy(q.a).addScaledVector(_d, 9000); q.life = 2.6; this.fell = 5; this._vents(this.phase === 'open' ? GAP : 9); this.C.emit('keeper:shell', { n: this.shells }); } else if (was > TOWN - 0.1 && this.town <= TOWN - 0.1 && this.shells === 0) this._say('fwTown', 0.2, 6); return; }
    if (this.fell > 0 && (this.fell -= dt) <= 0) { hear('thunderFar', null, 0.8, 9000, { rate: 0.7 }); } const b = game.boss?.b, turnOf = this.lastBlow !== 'town'; if (b || this.gap > 0 || !turnOf) return; if (this.lastBlow === '' && (this.stoodT = (this.stoodT ?? 0) + dt) < 7) return; if (this.shells >= 3 && this.age - this.townAt < 36 && this.age >= this.townAt) return; this.lastBlow = 'town'; this.townAt = this.age; this.town = TOWN;          // (after the third it takes its time over the next: whoever is slow loses the valley no sooner for it)
  }

  // ---------------------------------------------------------------- losing what it is made of
  lose(e, how, by = null) {
    const i = e.fortI, k = e.fort.kind, C = this.C; this.left[i] = false; super.lose(e, how, by); if (this.phase === 'falling') return; if (k === 'radar') hear('hullGroan', e.pos, 0.7, 3000);
    if (k === 'engine') { hear('bossGroan', this.pos, 0.8, 5000); hear('splashBig', e.pos, 0.8, 3000, { rate: 0.7 }); for (let n = 0; n < 12; n++) { C._spawn('fire', _c.copy(e.pos).add(_a.set(rnd(16), rnd(14), rnd(22))), rnd(40), 20 + 50 * Math.random(), rnd(40), 1.3 + Math.random(), 20, 70); C._spawn('puff', _c, rnd(50), 40 + 50 * Math.random(), rnd(50), 2.2, 20, 110); } const left = this.count('engine'); if (left === 2) this._say('fwTwo', 1.2, 6); if (!left) this.ran0 = 1.6; }
  }
  torn(n) { const had = this.pops.length; super.torn(n); for (let i = had; i < this.pops.length; i++) this.pops[i].half = carOf(this.pops[i].at[2]); for (const q of this.pops) q.half = carOf(q.at[2]); }
  // All four engines are gone, and nothing holds it any more: it runs, sparks under every wheel, and stops on the Harp by its brakes (a film; whoever sees none is put before it all the same, or it would be ten kilometres off)
  _run(dt) {
    if (this.ran0 > 0 && (this.ran0 -= dt) <= 0) { this.ran0 = 0; this._runs(); } if (this.runT < 0) return; const was = this.runT, t = this.runT += dt;
    if (this.speed > 8 && (this.sparkT = (this.sparkT ?? 0) - dt) <= 0) { this.sparkT = 0.03; for (let i = 0; i < 3; i++) { const z = rnd(225), s = Math.random() < 0.5 ? 1 : -1; this.world([s * 14, 0.8, z], _c); this.C._spawn('bit', _c, rnd(16) - this.vel.x * 0.2, 9 + 16 * Math.random(), rnd(16) - this.vel.z * 0.2, 0.9, 2.0, 0.5); if (i === 0) this.C._spawn('fire', _c, 0, 6, 0, 0.35, 5, 16); } }
    if (was < 3.3 && t >= 3.3) { this.s = STOP + 330; this.speed = 92; this._place(); const f = game.boss?.film; if (f?.glimpse) f.spot = null; if (game.world) game.world.reset = true; if (has('keeperBrakes')) hear('keeperBrakes', this.pos, 1.2, 7000, NOW); else { hear('bossTear', this.pos, 0.9, 7000, NOW); hear('hullGroan', this.pos, 1, 7000, NOW); } } if (t > 8.6) this.runT = -1;
  }
  _runs() {
    const G = game.boss; this.ran = true; this.runT = this.standing ? -1 : 0; this.C.emit('keeper:run', this); this._say('fwRun', 0.3, 7); this.unfold(); if (this.standing) { this._say('fwHarp', 4, 6); return; }
    const eye = this.look1 ??= new THREE.Vector3(), at = this.look2 ??= new THREE.Vector3(), hold = { bow: 48, up: -125, fills: 0.62, aim: 70 };          // (from under it: a hundred and twenty metres below the rails, and it stands over him)
    if (tunnelAt(this.s) || this.s > BORE.from) this.s = BORE.from - 900; this.speed = SPEED.run; this._place(); this._runEye(0, eye, at);
    if (G?.glimpse?.({ s: 8.2, eye, at, fov: 60, hold })) { this.watch = true; this._say('fwHarp', 5.2, 7); return; }
    // (no film: he is put before it on the Harp)
    this.s = STOP; this.standing = true; this.speed = 0; this.runT = -1; this._place(); this.C.emit('keeper:harp', this); if (G?.F === this && game.flight && !G.film) { const f = G.film = { hold, eye: new THREE.Vector3(), shots: [], end: true, glimpse: true }; try { G._stand(game.flight); } finally { G.film = null; void f; } } this._say('fwHarp', 5, 6);
  }
  _runEye(t, eye, at) {
    if (t < 3.3) { if (this.s0 == null) { this.s0 = this.s; this.spot = this._views([-360, -200], [70, 110, 170, 260], [22, 60, 120], -190); } const s = this.s0 + this.spot[0]; place(s, this.spot[1], this.spot[2], _p); eye.set(_p.x + this.o.x, Math.max(_p.y, (this.C.ground?.(_p.x + this.o.x, _p.z + this.o.z) ?? 0) + 12), _p.z + this.o.z); this.world([0, 18, clamp((s - this.s) / SCALE - HALF + 46, -215, 200)], at); }
    else { this.s0 = null; const u = ease(clamp((t - 3.3) / 4.9)); place(STOP - 210 + 60 * u, this._low(STOP) * (330 - 90 * u), 150 + 70 * u, _p); eye.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); this.world([0, 26, -120 + 130 * u], at); }
  }
  // on which side of the line is the valley there? (1: the right hand going up)
  _low(s) { const G = this.C.ground; if (!G) return 1; place(s, 240, 0, _p); const a = G(_p.x + this.o.x, _p.z + this.o.z) ?? 0; place(s, -240, 0, _p); return a <= (G(_p.x + this.o.x, _p.z + this.o.z) ?? 0) ? 1 : -1; }
  unfold() { if (this.phase !== 'armoured') return; super.unfold(); const e = this.slots[CORE]; e.alive = false; if (this.C.target === e) { this.C.target = null; this.C.lock = 0; this.C.locked = false; } this.gap = 0; this.town = 0; this.lastBlow = this.standing ? 'side' : ''; this.stoodT = 4; this.told = 1; }

  // ---------------------------------------------------------------- its films (src/boss.js asks for the eye and where it looks)
  shot(q, k, eye, at, cut) {
    const G = this.C.ground, over = (p, m) => { p.y = Math.max(p.y, (G?.(p.x, p.z) ?? 0) + m); };
    if (q.own === 'mouth') { if (cut) { this.s = FROM.film; this.speed = 128; this._place(); this.side0 = this._low(NORTH.from - 420); } place(NORTH.from - 400, this.side0 * 55, 11, _p); eye.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); over(eye, 5); place(NORTH.from - 60 - 90 * ease(k), this.side0 * 6, 50 + 8 * k, _p); at.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); return 60; }
    if (q.own === 'whole') { if (cut) { this.s = 40450; this.speed = 96; this._place(); this.spot = this._views([80, 420, 800], [260, 420, 620], [90, 170, 280]); } this._from(this.spot, k * -60, eye); over(eye, 30); this.world([0, 18, this.spot[0] < 300 ? -40 : 20], at); return 66; }
    if (q.own === 'clocks') { this.world([46 - 5 * k, 33, GUNCARS[4].z0 - 4], eye); this.world([10, 24 + 3 * k, GUNCARS[4].z0 + 13], at); return q.fov; }
    const s = this._low(STOP) , mid = STOP + FULL / 2; if (q.own === 'arches') { if (cut) this.side0 = s; place(mid - 260, this.side0 * 640, -150, _p); eye.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); over(eye, 40); place(mid - 200 + 420 * k, 0, -40 - 60 * k, _p); at.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); return q.fov; }
    if (cut) this.side0 = s; if (cut) this._air(); place(STOP + (GUN[2] + HALF) * SCALE - 330, this.side0 * (640 - 90 * k), 170 + 20 * k, _p); eye.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); over(eye, 45); place(STOP + (GUN[2] + HALF - 8) * SCALE, 0, -30, _p);          // (out of the white it stands, black, over everything that fell)
    at.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); return q.fov;
  }

  // of the places beside the line (metres before its nose are under 0, to the side, over the rails) the one from which most of it is seen; `only`: which part of it counts (its own z)
  _views(along, aside, over, only = null) {
    const C = this.C; let best = [along[0], aside[0], over[0]], most = -1; const eye = _u; for (const a of along) for (const b of aside) for (const s of [1, -1]) for (const y of over) { place(this.s + a, s * b, y, _p); eye.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); const g = C.ground?.(eye.x, eye.z) ?? 0; if (g > eye.y - 8) continue; let k = -0.0006 * b - 0.0012 * y; for (const z of only != null ? [only - 30, only, only + 40] : [-215, -140, -60, 20, 80, 150, 215]) { this.world([0, 26, z], _t); if (!C.landBetween?.(eye, _t)) k++; } if (k > most) { most = k; best = [a, s * b, y]; } } return best;
  }
  _from(q, da, eye) { place(this.s + q[0] + da, q[1], q[2], _p); return eye.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); }

  // ---------------------------------------------------------------- its end
  _break(how, by) { super._break(how, by); hear('clocksStop', this.pos, 1.2, 9000, NOW); this.nextBoom = 1e9; this.boomAt = 2.7; this.stopped = this.age; this.gap = 0; this.town = 0; this.burst = 0; this.broke = 0; this.floors.fill(null); this.hitB = CARS.map(() => false); if (!this.standing) { this.s = STOP; this.standing = true; } this.speed = 0; this._place(); this.look.aimed(this.halves[BREECH], this.gunNow, this.lift); this.gunFrom.copy(this.look.gunAt); }
  // Where carriage i has got to, t seconds after its heart: it stands until the arch under its nose goes, then nose first into the valley, and lies there. (All of it follows from t, so that the replay needs nothing more.) M: its middle, moved here
  _fallen(i, t, M) {
    const f = this._f ??= { pitch: 0, roll: 0, yaw: 0 }, w = t - AT[i]; f.pitch = f.roll = f.yaw = 0; if (w <= 0) { if (t > 2.4) { f.roll = 0.006 * Math.sin(t * 23 + i); } return f; }
    const r = Math.sin(i * 12.9898) * 43758.5453, k = r - Math.floor(r), q = this.floors[i] ??= { y: this._bottom(M.x + (k - 0.5) * 60, M.z), x: 0, z: 0 }, deep = M.y - q.y, land = Math.sqrt(deep / 6.4), u = Math.min(w, land), down = 6.4 * u * u, a = clamp(u / land), lie = smooth(0, 0.9, w - land); const s = k < 0.5 ? -1 : 1;
    f.pitch = -(0.95 + 0.35 * k) * Math.pow(a, 1.5) * (1 - lie) + (k - 0.5) * 0.36 * lie; f.roll = s * (0.55 * a * a) * (1 - lie) + s * (0.35 + 0.9 * k) * lie; f.yaw = s * 0.35 * a * a; const h = this.turn[i], side = s * 34 * a * a; M.x += Math.cos(h) * side - Math.sin(h) * 26 * a; M.z += -Math.sin(h) * side - Math.cos(h) * 26 * a; M.y -= down; M.y += 14 * (1 - lie) * smooth(0.9, 1, a) + 7 * lie; return f;
  }
  _bottom(x, z) { return Math.min(this.water - 120, Math.max(this.water - 330, this.C.ground?.(x, z, 0) ?? this.water - 300)); }
  _falling(dt) {
    const C = this.C, t = this.fallT += dt, L = this.look, H = game.scenery?.harp; this._place(); const was = t - dt;
    L.lights.value = t < 1.5 ? (Math.random() < 0.55 ? 1 : 0.2) * (1 - t / 1.7) : 0; this.lit = 0; L.keep.value.z = t < 0.9 ? 1.25 : Math.max(0, 1 - (t - 0.9) / 1.4) * (Math.random() < 0.8 ? 1 : 0.4);          // (the clocks are the last that is lit)
    if (was < 0.05) { _c.setFromMatrixPosition(L.heartAt); C._spawn('flash', _c, 0, 0, 0, 0.4, 90, 300); for (let i = 0; i < 40; i++) C._spawn('bit', _c, rnd(60), 10 + 60 * Math.random(), rnd(60), 2.6 + Math.random() * 1.6, 2.6, 0.8); for (let i = 0; i < 8; i++) C._spawn('fire', _c, rnd(30), 10 + 20 * Math.random(), rnd(30), 1.2, 24, 80); }
    // the arches, one after another; dust and snow out of each
    for (let i = this.broke; i < 12 && t > ARCH(i); i++) { this.broke = i + 1; try { H?.break?.(i); } catch (e) { /* only stone */ } place(HARP.from + (i + 0.5) * (HARP.to - HARP.from) / 12, 0, -30, _p); _c.set(_p.x + this.o.x, _p.y, _p.z + this.o.z); C.explode(_c, i % 3 ? 1.6 : 3.2); for (let k = 0; k < 5; k++) { cloud(_c.x + rnd(60), _c.y - 40 * k, _c.z + rnd(60), rnd(22), -30 - 20 * Math.random(), rnd(22), 5 + 3 * Math.random(), 40, 130, 0.8, 0.5); } hear('bigBoom', _c, 0.9 + 0.04 * i, 6000, { rate: 0.6 + 0.02 * i }); hear('bossTear', _c, 0.5, 5000, { rate: 0.8 + 0.3 * Math.random() }); game.rig?.knock?.(0.012); game.haptics?.pulse?.(0.8, 0.5, 260); }
    // each carriage as it strikes the bottom
    for (let i = 0; i < CARS.length; i++) { const f = this.floors[i]; if (!f || this.hitB[i]) continue; const land = Math.sqrt((LINE.at(this.s, _p).y - f.y) / 6.4); if (t - AT[i] < land) { if (Math.random() < dt * 5) { _c.copy(this.mids[i]).y += 20; C._spawn('fire', _c, rnd(9), 20, rnd(9), 0.9, 20, 60); C._spawn('smoke', _c, rnd(9), 24, rnd(9), 3, 24, 100); } continue; } this.hitB[i] = true; _c.copy(this.mids[i]); C.explode(_c, CARS[i].kind === 'E' ? 5.5 : 2); this._air(); for (let k = 0; k < 6; k++) cloud(_c.x + rnd(50), _c.y + 10, _c.z + rnd(50), rnd(70), 26 + 40 * Math.random(), rnd(70), 9 + 6 * Math.random(), 60, 190, 0.95, 0.5); hear('bigBoom', _c, 1.2, 7000, { rate: 0.5 + 0.3 * Math.random() }); C.scars?.add?.(_c, f.y, 40, 1, 900); game.rig?.knock?.(0.016); }
    if (was < TIPS + 4.3 && t >= TIPS + 4.3) { _c.set(0, 0, -MUZZLE).applyMatrix4(this._gunFalls(t)); C.explode(_c, 10); for (let k = 0; k < 12; k++) cloud(_c.x + rnd(40), _c.y + 20, _c.z + rnd(40), rnd(80), 30 + 50 * Math.random(), rnd(80), 12 + 6 * Math.random(), 60, 210, 0.95, 0.5); hear('bossDeath', _c, 0.7, 9000, NOW); game.rig?.hit?.(0.05); }
    this.pose.fallen = this._gunFalls(t); this._burn(dt); this.burning.length = Math.min(this.burning.length, 6); if (t < FALLS) return; this._air(); this.hulk = true; this._over();
  }
  // the gun: what it lay on goes from under it, its mouth sinks, faster and faster, and strikes the floor of the valley; so it stays, four hundred metres of it, leaning a little
  _gunFalls(t) {
    const w = t - TIPS, k = w <= 0 ? 0 : Math.min(1, w / 4.3), a = -1.40 * k * k * (1.35 - 0.35 * k), sink = 30 * smooth(0.2, 1, k); _m.makeRotationX(a - (this.gunNow[1] || 0) * smooth(0, 0.4, k)); this.gunFell.copy(this.gunFrom).multiply(_m); this.gunFell.elements[13] -= sink; return this.gunFell;
  }

  // ---- the replay (src/great-tape.js): where its nose is; the gun; wings and clock; whether it stands
  now(G, o) { const N = this.gunNow; G[o] = this.s; G[o + 1] = Math.round((N[0] + 1) * 100) * 4 + clamp(N[1], 0, 3); let d = Math.round(this.lift * 15); for (let i = 3; i >= 0; i--) d = d * 16 + Math.round(this.wings[i] * 15); G[o + 2] = d; G[o + 3] = this.standing ? 1 : 0; }
  then(G, a, b, v) {Band.hide(); 
    const mix = k => G[a + k] + (G[b + k] - G[a + k]) * v; this.S.name = NAME; this.s = Math.abs(G[b] - G[a]) < 200 ? mix(0) : G[a]; const g = G[a + 1], h = Math.floor(g / 4); this.gunNow[0] = h / 100 - 1; this.gunNow[1] = g - h * 4; let d = Math.round(G[a + 2]); for (let i = 0; i < 4; i++) { this.wings[i] = (d % 16) / 15; d = Math.floor(d / 16); } this.lift = d / 15; this.jaws = this.lift > 0.01 ? 1 : 0; this.standing = G[a + 3] > 0.5; this.gap = 0; this.film0 = 0; const x = this.pos.x, z = this.pos.z; LINE.at(this.s + LONG / 2, _p); this.o.set(x - _p.x, 0, z - _p.z);          // (`pos` is on the tape: where the country lay in the world then comes of it)
    { const H = game.scenery?.harp; let n = 0; if (this.phase === 'falling') while (n < 12 && this.fallT > ARCH(n)) n++; if (n < (this.broke ?? 0)) { try { H?.whole?.(); } catch (e) { /* only stone */ } this.broke = 0; } while ((this.broke ?? 0) < n) { try { H?.break?.(this.broke ?? 0); } catch (e) { /* only stone */ } this.broke = (this.broke ?? 0) + 1; } }          // (the viaduct stands again as the film begins, and goes with it)
    if (this.phase !== 'falling') { this.pose.fallen = null; this.floors.fill(null); this.fell0 = false; } else { this._place(); if (!this.fell0) { this.fell0 = true; this.water = LINE.at(this.s, _p).y; const t = this.fallT; this.fallT = 0; this._place(); this.look.aimed(this.halves[BREECH], this.gunNow, this.lift); this.gunFrom.copy(this.look.gunAt); this.fallT = t; } this.pose.fallen = this._gunFalls(this.fallT); }
  }

  // ---------------------------------------------------------------- drawing
  // (the streaks of its shells: boss.js lays them with its own light)
  _shots(dt) { if (this.flash > 0) this.flash = Math.max(0, this.flash - dt / 0.75); const q = this.shell; if (q.t >= 0 && (q.t += dt) > q.life) q.t = -1; for (const s of this.stars) { if (s.t < -0.9) continue; s.t += dt; if (s.t > 0.75) { s.t = -1; if (game.boss?.b?.B.kind === 'sky') this._bursts(s.b); } } }
  _bursts(p) { const C = this.C; hear('bigBoom', p, 0.6, 2600, { rate: 0.9 + 0.3 * Math.random() }); game.rig?.knock?.(0.012 * clamp(1.4 - p.distanceTo(C.player.pos) / 1500, 0.1, 1)); for (let i = 0; i < 8; i++) C._spawn('fire', _b.copy(p).add(_d.set(rnd(46), rnd(34), rnd(46))), rnd(30), -14 - 26 * Math.random(), rnd(30), 1.1 + Math.random() * 0.9, 34, 120); for (let i = 0; i < 3; i++) C._spawn('smoke', _b.copy(p).add(_d.set(rnd(50), rnd(20), rnd(50))), rnd(8), -4, rnd(8), 5, 60, 210); }
  streaks(St, n) { if (this.flash > 0.02) { const g = this.look.gunAt, k = this.flash; _a.set(0, 0, -MUZZLE).applyMatrix4(g); _b.set(0, 0, -1).transformDirection(g); St.ray(n++, _a, _b, 1500, 560, 7 * k, HOT, 1); St.ray(n++, _a, _b, 2600, 60 + 80 * k, 7 * k * k, HOT); } const lay = (q, life, w) => { const u = clamp(q.t / life); _a.lerpVectors(q.a, q.b, u); _b.subVectors(q.b, q.a).normalize(); const l = Math.min(420, _a.distanceTo(q.a)); St.ray(n++, _d.copy(_a).addScaledVector(_b, -l), _b, l, w, 6, HOT); }; if (this.shell.t >= 0) lay(this.shell, this.shell.life, 20); for (const q of this.stars) if (q.t >= 0) lay(q, 0.75, 9); return n; }
  draw(camera) {
    if (!this.busy && !this.hulk) { this.look.hide(); return; } this.out += ((this.lampsOut ? 1 : 0) - this.out) * 0.12; if (this.up) this.look.lights.value = this.lit = 1 - this.out; else if (this.hulk) { this.look.lights.value = 0; this.look.keep.value.z = 0; }
    if (this.watch) { const f = game.boss?.film; if (!f?.glimpse) { this.watch = null; if (this.up && !this.standing) { this.s = STOP; this.speed = 0; this.runT = -1; } } else this._runEye(Math.max(0, this.runT), f.eye, f.at3); }          // (whoever cuts it short finds it standing)
    const S = this.pose, cam = camera.position; let d = 1e9; for (const m of this.mids) d = Math.min(d, m.distanceToSquared(cam)); S.near = d < 2300 ** 2; for (let i = 0; i < TURRETS.length; i++) { const c = PARTS[TURRETS[i]].half; S.aim[i][0] = this.aim[i][0] + this.heading - this.turn[c]; S.aim[i][1] = this.aim[i][1]; }
    if (this.hidden && d > 3000 ** 2) { this.look.hide(); return; } if (!S.fallen) this.look.aimed(this.halves[BREECH], this.gunNow, this.lift); this.look.draw(this.halves, this.pos, S);
  }
  glow(S, cam, now) {
    if (!this.busy) return; this.aloft?.(S, cam, now); const d = this.pos.distanceTo(cam), C = this.C, up = this.up, V = this.vel; if (this.hidden) return; const W = C.ribbons?.wind;
    if (W) for (let i = this.burning.length - 1, n = 0; i >= 0 && n < 4; i--) { const b = this.burning[i], t = this.age - b.since, hot = t < 14 ? 1 : 0.55; if (!this.standing && tunnelAt(this.s + (b.at[2] + HALF) * SCALE)) continue; n++; C.scars.place(S, this.world(b.at, _a), 8, 0, hot, (b.at[0] * 0.013 + b.at[2] * 0.007 + 9) % 1, t, 1e6, 26, 40, 18, hot === 1 ? 110 : 80, W.x - V.x * 0.7, W.z - V.z * 0.7, this.water - 300, cam, now, 40); }
    if (this.flash > 0.02) { const k = this.flash; _a.set(0, 0, -MUZZLE - 8).applyMatrix4(this.look.gunAt); S.add(_a, 120 + 80 * (1 - k), 16 * k, 9 * k, 4 * k, 0, 0, 0);          // (its wide light is Flash, src/keeper-warn.js: as a disc of its own the rock cut it off along a line)
    }
    if (!up) return; const B = C.scars?.bodies; if (B && W) for (let i = 0; i < 4; i++) if (this.left[FIRES[i]]) { const q = CHIMNEYS[i * 2]; if (!this.standing && tunnelAt(this.s + (q[2] + HALF) * SCALE)) continue; this.world([0, q[1] + 1, q[2]], _a); B.add(S, _a.x, _a.y, _a.z, 0.17 * i, this.age + 60, 1e6, 46, 420, 13, 105, 0.10, 0, 0, 0.92, W.x - V.x * 0.75, W.z - V.z * 0.75, this.water - 300); }
    // what glows through its open wings; the fire in its clock; its three lamps, which are the first that is seen of it
    for (let i = 0; i < 4; i++) { const k = this.wings[i] * (this.left[FIRES[i]] ? 1 : 0); if (k < 0.05) continue; const f = 0.85 + 0.15 * Math.sin(now * 9 + i * 2); this.world([0, 22, ENGINES[i].mid], _a); S.add(_a, Math.max(62 * k, d * 0.004), 3.4 * k * f, 0.9 * k * f, 0.15 * k * f, 0, 0, 0); }
    if (this.lift > 0.1) { const k = this.lift * (0.86 + 0.14 * Math.sin(now * 5.2)); _a.setFromMatrixPosition(this.look.heartAt); { const near = smooth(500, 2200, d); S.add(_a, Math.max(40 * k, d * 0.005), 3.4 * k * (0.35 + 0.65 * near), 2.1 * k * (0.35 + 0.65 * near), 0.8 * k * (0.35 + 0.65 * near), 0, 0, 0); S.add(_a, Math.max(120 * k, d * 0.016), 0.5 * k * (0.5 + near), 0.27 * k * (0.5 + near), 0.09 * k * (0.5 + near), 0, 0, 0); } }
    if (this.lit > 0.2) { _b.set(0, 0, -1).applyQuaternion(this.quats[0]); for (let i = 0; i < 3; i++) { this.world(HEADS[i], _a); if (this.s > NORTH.from + 260 && !this.film0) continue; const face = clamp(_c.subVectors(cam, _a).normalize().dot(_b) * 1.4 + 0.1), k = this.lit * face, z = (i ? 1 : 1.35) * Math.max(9, d * 0.0042); if (k > 0.02) { S.add(_a, z, 13 * k, 10.5 * k, 6.6 * k, 0, 0, 0); S.add(_a, z * 4.5, 1.1 * k, 0.85 * k, 0.5 * k, 0, 0, 0); } } }
    if (this.lit > 0.3) { this._rows(S, cam, now, d); if (!game.boss?.film) this._wanted(S, cam, now, d); this.world(LAMPS.top, _a); S.add(_a, Math.max(6, d * 0.002), 9 * (0.5 + 0.5 * Math.sin(now * 2.1)), 1.0, 0.6, 0, 0, 0); }
  }
}
void DECK; void breathOf; void mountain;
// One of them for the whole game, made when it is first wanted: `keeper(C)` -> it, and `C.spawnKeeper({ at, film, gone })`: there, and on the stage
export const keeper = C => { C.keeper ??= new Stairkeeper(C); C.spawnKeeper ??= (o = {}) => { const F = C.keeper.send(o); F.show(!!o.film); return F; }; return C.keeper; };
