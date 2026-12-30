// The stage of a boss (docs/BOSSES.md): what makes the great enemy at the end of an act more than a larger one of the usual. One for all of them, `game.boss`. The ships themselves are the fight's
// (src/fortress.js and its kin); a ship that has a `stage` in its list (S.stage: a name in BOSSES below, or a table of its own) is given:
//   what comes before it is seen (`omen`), the film of its coming with its name (`raise`), a wide bar with a notch for each of its steps, a great blow with a warning and a way out (`_blow`),
//   a slowed second as a step falls, the trembling and the dark of being near it, paler air behind it so that it stands out, and an end that is felt.
// Nobody has to call anything for the bar, the steps, the blow and the end: the stage sees a ship of its own in the sky. A mission says when the world changes and when it is seen:
//   game.boss.omen(k)       every frame of the last half minute before it is seen: k 0 to 1
//   game.boss.raise({ id, name, line, music, at, film })      it is seen: film true (nine seconds the first time, three after that) or false
//   game.boss.step(n)       a step has fallen (it notices by itself; twice does no harm).      game.boss.fall()   its heart is gone (the same).      game.boss.clear()   away with all of it
//   game.boss.on, .name, .health (1 to 0), .now (which step, from 0), .steps, .filming, .slow (main.js multiplies time by it)
// News: 'boss' ('raise' | 'step' | 'blow' | 'fixed' | 'fire' | 'hit' | 'fall', the stage).
import * as THREE from 'three';
import { game, on, emit } from './game.js';
import * as MOMENT from './moment.js';
import { AIR_GLSL } from './air.js';
import { FAR_PARS } from './effects.js';
import { buildEnemyShape } from './enemy-shapes.js';

const DEG = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, rnd = (k = 1) => (Math.random() * 2 - 1) * k, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const GUARD = ['turret', 'launcher', 'radar'];

// name, line: as they stand on the card. music: the mood (src/audio.js). half: half its width, height and length, metres. steps: which parts each step is about, how many of them have to go; the last
// is its heart. tint: the air behind it, times the haze's own light. film: shots in half lengths of the ship ([right, up, back] of its middle): { s: seconds, from, to, look, fov }: the eye goes with the ship;
// still: true, the eye stands where it was as the shot began and the ship goes by; his: true, the eye is behind his own aircraft, `back` metres, through a long lens that makes the ship `fill` of the picture.
// blow: kind 'line' (one gun, one line, locked `fix` seconds before it fires) or 'side' (every gun of the keel, from bow to stern); from: where on the ship; every: seconds between two.
export const BOSSES = {
  nightwharf: {
    name: 'Nightwharf', line: 'Warship of the air. Seven hundred and thirty meters', music: 'boss', half: [367, 136, 286], tips: [[-108, -1, 21], [108, -1, 21], [0, 2, -82], [0, 31, 80], [-34, 31, 76], [34, 31, 76], [0, -16, -50]], says: [['bsStep1', 'enemy', 'My guns! He got my guns. Turn her around. Turn her around!']], steps: [{ kinds: GUARD, need: 4 }, { kinds: ['engine'], need: 3 }, { heart: true }], hatch: [0, 0, 100], tint: [1.28, 1.38, 1.55],
    film: [{ s: 3.4, still: true, from: [0.20, -0.34, -1.55], look: [0, 0, 0.1], fov: 62 }, { s: 5.4, his: true, back: 260, fill: 1.02 }], short: [{ s: 3.4, his: true, back: 260, fill: 1.02 }], station: { bow: 48, up: 40, fills: 0.58 },
    end: [{ s: 5.4, still: true, from: [1.25, 0.34, -1.45], look: [0, -0.04, 0], fov: 52 }],
    blow: { kind: 'line', from: [0, -3, -290], every: 40, first: 24, fix: 1.25, wide: 80, cone: 78, colour: [1.0, 0.55, 0.22], word: 'GET OUT OF ITS LINE', toast: 'Its great gun is gathering light', hits: ['bsHit', 'enemy', 'There. Did you feel that? That\'s what we built her for.'], misses: ['bsMiss', 'enemy', 'Missed? Nothing misses with that gun. Load it again!'], say: ['bsLine', 'awacs', 'That gun under its bow\'s charging. Get out of its line!'], after: 'It has to cool: go in now' },
  },
  longnight: {
    name: 'The Long Night', line: 'The Commodore is aboard. Eleven hundred meters', music: 'longnight', half: [130, 177, 573], tips: [[0, 6, -310], [0, 20, 310], [-92, 34, 290], [92, 34, 290], [0, 110, 290], [0, -84, -205], [0, -84, 190], [-66, 0, -80], [66, 0, -80]], steps: [{ kinds: GUARD, need: 4 }, { kinds: ['engine'], need: 3 }, { heart: true }], hatch: [0, -96, 62], tint: [1.4, 2.3, 2.1],
    film: [{ s: 4.0, still: true, from: [-0.66, -0.34, -1.02], look: [-0.06, -0.06, 0.06], fov: 62 }, { s: 5.8, his: true, back: 260, fill: 1.02 }], short: [{ s: 3.4, his: true, back: 260, fill: 1.02 }], station: { bow: 66, up: -30, fills: 0.55 },
    end: [{ s: 6.2, still: true, from: [-1.35, 0.10, -0.95], look: [0, -0.02, -0.12], fov: 54 }],
    blow: { kind: 'side', from: [0, -145, 0], every: 42, first: 26, colour: [0.55, 0.85, 1.0], word: 'CLIMB, OR DIVE UNDER HER', toast: 'Her lamps have gone out: a broadside', hits: ['bsHit2', 'commodore', 'So that\'s all you weigh.'], misses: ['bsMiss2', 'commodore', 'Faster than they told me. Load the other side.'], say: ['bsSide', 'awacs', 'All her lights are out. That\'s a broadside. Climb, or get right under her!'], after: 'They\'re loading: go in now' },
  },
};

// what is put to the table a ship brings itself, where that says nothing of it (Old Patience: src/landship.js)
const MORE = { patience: { station: { bow: 52, up: 130, fills: 0.54 }, mid: 44, loop: 'tracksLoop', end: [{ s: 6, still: true, from: [1.45, 0.42, -1.25], look: [0, 0.18, 0.1], fov: 54 }] } };

// What a step is still worth, 1 to 0: the parts it is about, the most hurt first, as many as have to go. (So every hit moves the bar.)
// a point of the world in its own metres (one that bends has its own way of telling them: src/keeper.js)
const own = (F, v) => F.toOwn ? F.toOwn(v) : v.applyMatrix4(F.inv);
const _left = [];
export function stepLeft(F, st) {
  if (st.left) return clamp(st.left(F));
  if (st.heart) { const e = F.slots[F.S.core]; return F.phase === 'falling' || F.phase === 'none' ? 0 : F.phase === 'open' && e?.maxHp ? clamp(Math.max(0, e.hp) / e.maxHp) : 1; }
  _left.length = 0; for (const e of F.slots) if (st.kinds.includes(e.fort.kind)) { const there = Array.isArray(F.left) ? F.left[e.fortI] : e.alive; _left.push(there ? (e.maxHp ? 1 - clamp(e.hp / e.maxHp) : 0) : 1); }          // (the submarine's stand though they are shut: F.left)
  _left.sort((a, b) => b - a); let gone = 0; const n = Math.min(st.need, _left.length); for (let i = 0; i < n; i++) gone += _left[i]; return n ? clamp(1 - gone / n) : 0;
}

const _q3 = new THREE.Quaternion(), _gq = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _h = new THREE.Vector3(), _hq = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
// from no further than this is a part of a boss locked: whoever can empty his rails into it from five kilometres never sees how large it is (combat.js, _targeting, reads `lockFrom`)
const LEASH = 2600, STATION = { bow: 60, up: 0, fills: 0.54 }, OFF = 0.8, HANDED = 205, NEAREST = 1150;          // (NEAREST: five and a half seconds to its side at the least. OFF: how much of `fills` it is when the stick is his: the time to look at it comes from standing further off, and not from hanging there slowly; HANDED: how fast he is then, metres a second: 398 knots)
const HATCHED = new Set(['fighter', 'ace', 'drone']), SINGLE = { gunship: 'GUNSHIP', breaker: 'ICEBREAKER' }, GREAT = ['longnight', 'fortress', 'landship', 'cruiser', 'submarine'], PEACE = 5, GAP = 7, SLOW = { k: 0.34, hold: 0.55, out: 0.55 };
const play = (name, pos, gain = 1, ref = 3000, more) => { try { return game.sound?.play?.(name, { pos, gain, ref, ...more }) ?? null; } catch (e) { return null; } };
const mood = m => { try { game.sound?.setMood?.(m); } catch (e) { /* only music */ } };
const word = (key, who, text, pri = 7, wait = 0.2) => { try { game.sound?.say?.(key, { who, text, pri, wait, ttl: 6, every: 25 }); } catch (e) { /* only words */ } };

export class Stage {
  constructor() {
    this.hands = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: true, highG: false, gun: false, targetHold: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };      // what his jet is told while the film runs: straight on and level
    this.films = true; this.seen = new Set(); this.look = null; this.dimmed = false; this.reset();
  }
  reset() {
    this.on = false; this.id = ''; this.T = null; this.F = null; this.age = 0; this.now = 0; this.film = null; this.peace = 0; this.omenK = 0; this.omenAt = -9; this.told = 0; this.b = null; this.blowIn = 20; this.gap = 0; this.slowT = 9; this.near = 0; this.under = 0; this.falling = 0; this.lookTold = false;
    this.humT = 0; this.dread = 0; this.blaze = 0; this.close = 0; this.closeT = 0; this.leading = false; this.lensS = 0; this.gz = this.gazeV = 0; this.camAt = -9; this.shown = [1, 1, 1]; this.fresh = 0; this.wave = -1; this.ended = 0; this.wallT = 0; this.fovs = 0; this.known = null; this.sent = 0; this.title = ''; this.says = -1; this.spoke = 0;
  }
  get filming() { return !!this.film; }
  get name() { return this.o?.name ?? this.T?.name ?? ''; }
  get steps() { return this.T?.steps.length ?? 0; }
  get health() { if (!this.F || !this.T) return 0; let k = 0; for (const s of this.T.steps) k += stepLeft(this.F, s); return k / this.T.steps.length; }
  get music() { return this.on ? this.T?.music : null; }
  // Is this ship's health on the wide bar? (then src/fortress.js leaves its small one out)
  shows(F) { return this.on && this.F === F; }
  // How fast time goes: a step that falls is seen slowly for a second. (By his own clock: see tick)
  get slow() { const t = this.slowT; if (t >= SLOW.hold + SLOW.out) return 1; const k = t <= SLOW.hold ? 0 : (t - SLOW.hold) / SLOW.out; return SLOW.k + (1 - SLOW.k) * k * k * (3 - 2 * k); }

  // ---------------------------------------------------------------- before it is seen
  omen(k, horn = 'bossHorn') {
    k = clamp(k); this.omenAt = game.combat?.now ?? 0; this.omenK = k; const f = game.flight; if (!f) return;
    if (this.told < 1 && k > 0.02) { this.told = 1; play(horn, null, 0.75); game.haptics?.pulse?.(0.35, 0.1, 900); emit('boss', 'omen', this); }
    if (this.told < 2 && k > 0.5) { this.told = 2; play('bossGroan', null, 0.55); game.haptics?.pulse?.(0.5, 0.15, 700); }
    if (this.told < 3 && k > 0.8) { this.told = 3; play(horn, null, 1); }
    if (k > 0.45 && !this.film) game.rig?.knock?.(0.0016 * (k - 0.45) * 2);
  }
  // ---------------------------------------------------------------- it is there
  raise(o = {}) {
    const C = game.combat, F = o.F ?? this._ship(o.id); this.reset(); if (game.hud) game.hud.great = this; this.o = o; this.id = o.id ?? F?.S.stage ?? ''; this.T = F?.S.stage && typeof F.S.stage === 'object' ? { ...MORE[this.id], ...F.S.stage } : BOSSES[this.id] ?? BOSSES[F?.S.stage] ?? BOSSES.nightwharf; this.F = F; this.on = true; if (F && this.T.loop) F.S.loop ??= this.T.loop; this.blowIn = this.T.blow?.first ?? 20; this.age = 0;
    this.lesser = !!this.T.lesser; if (F && !this.lesser) for (const e of F.slots) if (e.k) e.k.lockFrom = this.T.leash ?? LEASH; this.flee = o.film && !this.lesser ? 0 : 99; this.guns = 0; mood(this.T.music ?? 'boss');
    if (o.film && this.films && F && globalThis.document?.body?.classList && game.rig && game.started !== false && !game.replay?.on) this._begin(this.seen.has(this.id) || this.T.short && this._known() ? this.T.short ?? this.T.film : this.T.film);
    if (C && !this.film && o.film) C.toast(this.name, 'bad'); if (this.lesser && F) play('bossGroan', F.pos, 0.7, 6000, { lag: 0 });
    this.seen.add(this.id); try { game.store?.set('boss-' + this.id, '1'); } catch (e) { /* not kept */ } emit('boss', 'raise', this); return this;
  }
  _known() { try { return game.store?.get('boss-' + this.id, '0') === '1'; } catch (e) { return false; } }
  _ship(id) { const C = game.combat; let any = null; if (C) for (let i = 0; i < GREAT.length; i++) { const F = C[GREAT[i]]; if (!F?.busy || !F.S?.stage) continue; if (!id || F.S.stage === id || F.S.id === id) return F; any ??= F; } return any; }

  _begin(shots, end = false) {
    if (!shots?.length) return; const C = game.combat; this.film = { end, shots, i: -1, t: 0, at: 0, all: shots.reduce((s, q) => s + q.s, 0), eye: new THREE.Vector3(), held: true };
    for (const m of C.missiles) if (m.alive) C._end(m); C.threat = null; for (const b of C.flak) b.t = 0; game.killcam?.end?.('boss'); this.view = game.rig.mode; game.rig.mode = 'chase';          // (from the seat the panel would stand before every shot)
   
    document.body.classList.add('bossfilm'); this._card(true); if (end) return; game.haptics?.pulse?.(0.6, 0.2, 900); play(this.T.horn ?? 'bossHorn', null, 0.9);
  }
  // Something else than a boss that is worth a look (a wall of ice coming down): the eye stands at `eye` and looks at `at` (a Vector3 whoever asked moves on), for `s` seconds; his aircraft flies on level and unhurt, no
  // card; any button ends it after a second. false: not now
  glimpse({ s = 3.4, eye, at, fov = 50, hold = null } = {}) {
    if (this.film || !this.films || !eye || !at || !globalThis.document?.body?.classList || !game.rig || game.started === false || game.combat?.player.dead || game.replay?.on) return false;
    this._begin([{ s }], true); Object.assign(this.film, { glimpse: true, at3: at, fov, hold: this.F?.busy ? hold : null });          // (hold: a station, as T.station: meanwhile he is put there before the boss, and has it in front of him when it is over)
    this.film.eye.copy(eye); if (game.world) game.world.reset = true; return true;
  }
  skip() { if (this.film && this.film.t > (this.film.glimpse ? 1 : 2)) this._cut(); }
  _cut() { if (!this.film) return; const was = this.film; this.film = null; if (this.view && game.rig?.mode === 'chase') game.rig.mode = this.view; this.view = null; this.peace = PEACE; if (game.combat) game.combat.mercyT = (game.combat.now ?? 0) + PEACE + 8;          // (and for some seconds more its side throws him off instead of ending him: src/fortress.js, _touch)
    document.body?.classList.remove('bossfilm'); this._card(false); if (game.rig && !(was.t >= was.all - 0.05 && !was.end)) game.rig.started = false; if (game.world && !(was.t >= was.all - 0.05 && !was.end)) game.world.reset = true; const P = game.combat?.player; if (P) P.invuln = Math.max(P.invuln, PEACE); if (!was.end && !was.glimpse || was.hold) this._aim(); }
  // (and what he is aiming at is a part of it, the one nearest his nose of those the step is about: not a fighter somewhere behind him)
  _aim() { const C = game.combat, f = game.flight; if (!this.F?.busy || C.target?.own === this.F) return; let best = null, most = -2; for (const e of this.F.slots) if (e.alive && !e.shut && this.about(e)) { const c = _a.subVectors(e.pos, f.pos).normalize().dot(f.forward); if (c > most) { most = c; best = e; } } if (best) { C.target = best; C.lock = 0; C.locked = false; C.picked = true; } }
  _card(up) {
    const el = this.el ??= document.getElementById('boss-card'); if (!el?.children?.length) return; el.hidden = !up; el.classList.remove('named'); el.querySelector('u').hidden = true; if (!up || !this.on) return;
    el.querySelector('b').textContent = this.name; el.querySelector('i').textContent = this.T.line ?? this.o.line; el.querySelector('u').hidden = true;
  }
  // any button of the pad, a key or a touch, once whatever was down as it began has been let go
  _pressed() {
    let down = false; try { for (const p of globalThis.navigator?.getGamepads?.() ?? []) if (p) for (const b of p.buttons) if (b?.pressed) down = true; } catch (e) { /* no pads */ }
    const f = this.film; if (f.held) { if (!down) f.held = false; return false; } return down;
  }
  // (an end that goes on in several pictures, T.after, keeps to the clock of what falls)
  _filmStep(dt) {
    const f = this.film, C = game.combat, P = C.player, fl = game.flight; if (f.end && !f.glimpse && this.T?.after) dt *= this.slow; f.t += dt; P.invuln = Math.max(P.invuln, 0.5);
    if (f.t > (f.glimpse ? 1 : 2) && !f.asks) { f.asks = true; const u = this.el?.querySelector?.('u'); if (u) u.hidden = false; }
    let y = 0; if (C.ground) for (const s of [1, 2.5, 4]) if (C.ground(fl.pos.x + fl.forward.x * fl.speed * s, fl.pos.z + fl.forward.z * fl.speed * s) > fl.pos.y + fl.forward.y * fl.speed * s - 260) y = 0.6;          // (never into a hill while he looks elsewhere)
    if (f.end && this.F && fl.heading != null && f.t > 0.3) { const to = Math.atan2(fl.pos.x - this.F.pos.x, fl.pos.z - this.F.pos.z), d = Math.atan2(Math.sin(to - fl.heading), Math.cos(to - fl.heading)); fl.heading += clamp(d < 0 ? 0.6 : -0.6, -0.42 * dt, 0.42 * dt); fl._sync?.(); }          // (at its end: away from what is coming down)
    this.hands.y = y; this.hands.brake = 0; if (!f.end) C.gunHeat = Math.max(C.gunHeat ?? 0, 0.2);          // (nor does his gun go off by itself at what he is only shown)
    if (!f.end && !f.glimpse || f.hold) this._stand(fl);
    if ((!f.glimpse && !this.F?.busy) || P.dead || f.t >= f.all || (f.t > (f.glimpse ? 1 : 2) && this._pressed())) this._cut();
  }
  // Where he will be when the picture is his again: right in front of it, his nose on it, so near that it takes more than half the picture's width (`fills`), off its bow and level with the middle of it. He is held there, beside the ship as it
  // moves, for as long as the film runs: whoever ends it early is there too. T.station: { bow: degrees off its bow, up: metres over its own middle (`pos`), fills, aim: how high over `pos` his nose points (T.mid unless said) }
  _stand(fl) {
    const f = this.film, F = this.F, C = game.combat, P = C.player, S = f.hold ?? this.T.station ?? STATION; if (!F || !fl.heading && fl.heading !== 0) return;
    if (!f.spot) {
      const right = _a.set(Math.cos(F.heading), 0, -Math.sin(F.heading)).dot(_b.subVectors(P.pos, F.pos)) < 0 ? -1 : 1, W = game.world, aspect = W?.width && W?.height ? W.width / W.height : 2; let best = null;
      for (const side of [right, -right]) {
        const h = F.heading - side * S.bow * DEG, dx = -Math.sin(h), dz = -Math.cos(h), y = S.up; let lo = 0.35 * this.T.half[2], hi = 9 * this.T.half[2];
        for (let i = 0; i < 16; i++) { const D = (lo + hi) / 2; _c.set(F.pos.x + dx * D, F.pos.y + y, F.pos.z + dz * D); _e.set(0, Math.atan2(dx, dz), 0, 'YXZ'); if (this.shareFrom({ pos: _c, forward: _d.set(-dx, 0, -dz), quat: _q3.setFromEuler(_e) }, aspect, this.view === 'cockpit') > S.fills * OFF) lo = D; else hi = D; }
        const D = Math.max(lo, NEAREST); let land = 0; if (C.ground) for (let k = 0; k <= 4; k++) land = Math.max(land, C.ground(F.pos.x + dx * D * k / 4, F.pos.z + dz * D * k / 4)); if (!best || land < best.land) best = { a: -side * S.bow * DEG, D, y, land }; if (land < F.pos.y + y - 90 || F.pos.y < 1 || this.T.mid && !this.T.walls) break;
      }
      if (this.T.walls && C.landBetween) best = this._between(S, right, aspect) ?? best;
      f.spot = best; const was = f.was = P.pos.clone(), h = F.heading + best.a; _c.set(F.pos.x - Math.sin(h) * best.D, F.pos.y + best.y, F.pos.z - Math.cos(h) * best.D); for (const w of C.friends ?? []) if (w.alive && !w.ship && !w.pilot && w.pos.distanceTo(was) < 5000) { w.pos.sub(was).add(_c); w.pos.y = Math.max(w.pos.y, _c.y - 60); }          // (his wingmen with him)
    }
    const q = f.spot, h = F.heading + q.a, x = F.pos.x - Math.sin(h) * q.D, z = F.pos.z - Math.cos(h) * q.D, y = Math.max(F.pos.y + q.y, (C.ground?.(x, z) ?? 0) + 90), aim = (S.aim ?? this.T.mid ?? 0) + F.pos.y;
    fl.pos.set(x, y, z); fl.heading = Math.atan2(x - F.pos.x, z - F.pos.z); fl.pitch = clamp(Math.atan2(aim - y, q.D) + 0.03, this.T.walls ? -0.2 : -0.12, this.T.walls ? 0.22 : 0.12); fl.bank = 0; fl.speed = Math.max(HANDED, (fl.stallSpeed ?? 90) * 1.6); fl._sync?.(); P.pos.copy(fl.pos); P.vel.copy(fl.forward).multiplyScalar(fl.speed); P.fwd?.copy?.(fl.forward); F.dist = q.D;
  }
  // Between mountains the place that was meant may lie behind a ridge: of some thirty round about, the one from which most of it is seen, with free air before his nose
  _between(S, right, aspect) {
    const F = this.F, C = game.combat, T = this.T, G = C.ground, seat = this.view === 'cockpit', eye = _d.clone(), at = _d.clone(); let best = null, most = -1;
    for (const bow of [S.bow, S.bow + 20, S.bow - 16, S.bow - 28, S.bow + 42, S.bow + 66]) for (const side of [right, -right]) for (const more of [0, 130, 280]) {
      const h = F.heading - side * bow * DEG, dx = -Math.sin(h), dz = -Math.cos(h), y = S.up + more; let lo = 0.35 * T.half[2], hi = 9 * T.half[2]; for (let i = 0; i < 10; i++) { const D = (lo + hi) / 2; _c.set(F.pos.x + dx * D, F.pos.y + y, F.pos.z + dz * D); _e.set(0, Math.atan2(dx, dz), 0, 'YXZ'); if (this.shareFrom({ pos: _c, forward: _d.set(-dx, 0, -dz), quat: _q3.setFromEuler(_e) }, aspect, seat) > S.fills * OFF) lo = D; else hi = D; }
      const D = Math.max(aspect < 1 ? Math.min(lo, 1650) : lo, T.nearest ?? NEAREST); eye.set(F.pos.x + dx * D, F.pos.y + y, F.pos.z + dz * D); const free = eye.y - (G?.(eye.x, eye.z) ?? 0); let k = -1.6 * more / 280 - 0.012 * Math.abs(bow - S.bow) - (free < 130 ? 3 : 0); for (let i = 0; i < T.tips.length; i++) { F.world(T.tips[i], at, 0); at.y += 12; if (!C.landBetween(eye, at)) k += 8 / T.tips.length; } for (const u of [0.15, 0.3, 0.45, 0.6]) { const g = G?.(eye.x - dx * D * u, eye.z - dz * D * u) ?? 0; if (g > eye.y - 60) k -= 1.5; if (g > eye.y + (F.pos.y + (S.aim ?? T.mid ?? 0) - eye.y) * u - 45) k -= 1; }          // (nor may what he flies toward lie behind a rise)
      if (k > most) { most = k; best = { a: -side * bow * DEG, D, y, land: 0, sees: k }; }
    } return best;
  }
  // In the seconds after it, hands off the stick, he does not fly into the thing he was put before: his nose comes up in time. Whoever has the stick in his hand flies himself. (main.js, while `peace` runs)
  eased(input) {
    const F = this.F, f = game.flight; if (!F?.busy || !f || Math.hypot(input.x, input.y) > 0.12) return input; const o = this.own ??= {}; Object.assign(o, input); let hit = false;
    for (let t = 0.5; t < 2.7 && !hit; t += 0.3) { own(F, _a.copy(f.pos).addScaledVector(f.forward, f.speed * t).addScaledVector(F.vel, -t)); hit = F.S.solid(_a.x, _a.y, _a.z, 30 / (F.S.scale ?? 1)); }
    if (!hit && !(this.lifts > 0)) return o; this.lifts = hit ? 0.3 : this.lifts - 1 / 60; o.level = false; o.y = 0.8; return o;
  }
  // where the eye of the film is this moment
  _eye(camera, aspect) {
    if (this.film.glimpse) { const f = this.film; camera.position.copy(f.eye); camera.up.copy(UP); camera.lookAt(f.at3); camera.near = 1; camera.fov = aspect < 1 ? Math.min(84, f.fov * 1.25) : f.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return; }
    const f = this.film, F = this.F, L = this.T.half[2], W = Math.max(this.T.half[0], L); let t = f.t, i = 0; while (i < f.shots.length - 1 && t >= f.shots[i].s) t -= f.shots[i++].s; const s = f.shots[i], back0 = s.his ? Math.min(s.back, 260) : 0, k = clamp(t / s.s), cut = i !== f.i;
    const c = Math.cos(F.heading), n = Math.sin(F.heading), at = (v, out) => out.set(F.pos.x + (v[0] * c + v[2] * n) * W, F.pos.y + v[1] * W, F.pos.z + (-v[0] * n + v[2] * c) * W);
    if (cut) { f.i = i; if (game.world) game.world.reset = true; if (s.call) F.S.stage?.[s.call]?.(F); if (!f.end && (s.his || f.shots.length === 1)) { this.el?.classList.add('named'); if (f.i) { play('bossGroan', null, 0.6); game.haptics?.pulse?.(0.8, 0.3, 500); } } }
    let fov = s.fov ?? 45;
    if (s.his) {
      // (a long lens: his own aircraft before it, and all of it behind him)
      const P = game.flight.pos; _d.subVectors(F.pos, P); const d = _d.length() || 1, back = back0 * (1 + 0.16 * k); _d.divideScalar(d); _c.crossVectors(_d, UP).normalize();
            const wide = Math.abs(Math.cos(F.heading) * _d.z + Math.sin(F.heading) * _d.x), size = 2 * (L * Math.sqrt(1 - wide * wide) + this.T.half[0] * wide), span = Math.atan(size / 2 / (d + back)) * 2 / (s.fill * (1 - 0.10 * k)); fov = clamp(2 * Math.atan(Math.tan(span / 2) / Math.max(aspect, 0.8)) / DEG, 1.6, 50);
      const low = back * Math.tan(fov * DEG / 2); f.eye.copy(P).addScaledVector(_d, -back).addScaledVector(_c, -low * Math.max(aspect, 0.8) * (0.62 - 0.22 * k)); f.eye.y += low * 0.42 - back * ((this.T.mid ?? 0) + this.T.half[1] * 0.12) / (d + back); _p.copy(f.eye).addScaledVector(_d, d + back); _p.y = F.pos.y + (this.T.mid ?? 0) + this.T.half[1] * 0.12; _p.x = F.pos.x; _p.z = F.pos.z;          // (his aircraft low in the picture and a little to one side, sliding across it)
    } else if (s.own) {          // (one the ship itself knows: src/keeper.js, `shot`)
      fov = F.shot(s, k, f.eye, _p, cut) ?? fov; if (aspect < 1) fov = Math.min(84, fov * 1.25);
    } else if (s.man && F.watched?.(_p)) {
      // (one who stands in it and stays: the eye beside him, over the water, going from one place to the other)
      _a.fromArray(s.from).lerp(_b.fromArray(s.to ?? s.from), k * k * (3 - 2 * k)); f.eye.set(_p.x + (_a.x * c + _a.z * n) * W, (F.water ?? 0) + _a.y * W, _p.z + (-_a.x * n + _a.z * c) * W); f.eye.y = Math.max(f.eye.y, Math.max(0, game.combat?.ground?.(f.eye.x, f.eye.z) ?? 0) + 6); _p.y += (s.look?.[1] ?? 0) * W; if (aspect < 1) fov = Math.min(84, fov * 1.25);
    } else {
      if (!s.still) { _a.fromArray(s.from); if (s.to) _a.lerp(_b.fromArray(s.to), k * k * (3 - 2 * k)); at([_a.x, _a.y, _a.z], f.eye); } else if (cut) { at(s.from, f.eye); const G = game.combat?.ground?.(f.eye.x, f.eye.z) ?? 0; f.eye.y = Math.max(f.eye.y, Math.max(0, G) + (s.clear ?? 6)); }
      at(s.look ?? [0, 0, 0], _p); if (aspect < 1) fov = Math.min(84, fov * 1.25);
    }
    // (the last second and a half of its coming: the long lens runs in and becomes his own view, with no cut between: camera() has just put the camera where that is)
    const home = f.end ? 0 : smooth(f.all - 1.5, f.all - 0.05, f.t); if (home > 0) { _h.copy(camera.position); _hq.copy(camera.quaternion); f.homeFov = camera.fov; }
    camera.position.copy(f.eye); camera.up.copy(UP); camera.lookAt(_p); if (home > 0) { camera.position.lerp(_h, home); camera.quaternion.slerp(_hq, home); fov += (f.homeFov - fov) * home; } const sh = 0.0035 * (1 - k) * (s.still ? 1 : 0) * (game.rig?.feel ?? 1); if (sh > 0) { camera.rotation.x += Math.sin(f.t * 61) * sh; camera.rotation.y += Math.sin(f.t * 47 + 1) * sh; }
    camera.near = 1; camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }

  // What share of the picture's width it takes for an eye at `eye` that looks as `quat` does: by the ends of it (T.tips, its own metres; else the corners of `half`). tanV: the tangent of half the picture's height
  share(eye, quat, tanV, aspect) {
    const F = this.F, tips = this.T.tips, h = this.T.half; if (!F) return 0; _q.copy(quat).invert(); let lo = 9, hi = -9, low = 9, top = -9, seen = false;
    for (let i = 0; i < (tips?.length ?? 8); i++) {
      if (tips) F.world(tips[i], _a, 0); else _a.set((i & 1 ? 1 : -1) * h[0], (i & 2 ? 1 : -1) * h[1] * 0.8 + (this.T.mid ?? 0), (i & 4 ? 1 : -1) * h[2]).applyQuaternion(F.quat).add(F.pos);
      _a.sub(eye).applyQuaternion(_q); const z = Math.max(-_a.z, 20), x = _a.x / (z * tanV * aspect), y = _a.y / (z * tanV); if (_a.z >= 0) continue; seen = true; lo = Math.min(lo, x); hi = Math.max(hi, x); low = Math.min(low, y); top = Math.max(top, y);
    }
    return seen && low < 0.92 && top > -0.92 ? Math.max(0, Math.min(1, hi) - Math.max(-1, lo)) / 2 : 0;
  }
  // the same for his aircraft as it flies: about where the chase camera, or his head, is
  shareFrom(f, aspect, seat) { const k = this.lens(aspect, seat, this.F?.dist, this.F && f.pos.isVector3 ? this._facing(f) : 1), v = (seat ? 28 : 26) * DEG, tall = Math.pow(Math.max(1, 1.55 / aspect), 0.82), tan = Math.min(Math.tan(42 * DEG), Math.tan(v) * tall) / k; _p.copy(f.forward).multiplyScalar(seat ? 3 : -32 * k); _gq.copy(f.quat); if (this.gz && !seat && f.pos === game.flight?.pos) { _p.applyAxisAngle(UP, this.gz); _gq.premultiply(_q3.setFromAxisAngle(UP, this.gz)); } return this.share(_p.add(f.pos), _gq, tan, aspect); }
  // While it is near the lens is longer and the eye as much further back: his own aircraft stays as large in the picture as it was, and what is behind it grows. (From the seat there is no going back: a little longer, no more. Upright the picture
  // is a narrow one as it is.) 1: as ever
  // (T.lens [near, far]: one that comes in further the further off he is, as long as he looks at it; and out again as it leaves the picture, so that he finds it the sooner. d: metres; at: how nearly his nose is on it, -1 to 1)
  lens(aspect, seat, d = 1000, at = 1) { const L = this.T?.lens; if (!L) return seat ? 1.4 : aspect < 1 ? 1.16 : 1.4; const k = 1 + (L[0] + (L[1] - L[0]) * smooth(800, 2300, d) - 1) * (0.25 + 0.75 * smooth(0.45, 0.88, at)); return aspect < 1 && !seat ? 1 + (k - 1) * 0.42 : k; }
  // T.gaze (degrees): it stands beside him, or a little behind: the chase camera goes round his jet toward it, never further than that, slowly, and comes back as his nose does; so that something as large as this is hardly ever out of the picture. (Only the picture: his jet
  // flies as he steers it. From the seat, in a film and straight behind him: not at all)
  _gaze(f, dt) {
    const F = this.F, P = game.combat?.player; let want = 0; if (this.T?.gaze && F?.up && !this.film && !P?.dead && F.dist > 260 && F.dist < 2600 && (f.forward?.y ?? 0) < 0.86 && (f.forward?.y ?? 0) > -0.86) { const rel = turn(Math.atan2(f.pos.x - F.pos.x, f.pos.z - F.pos.z) - Math.atan2(-f.forward.x, -f.forward.z)), m = Math.abs(rel); if (m > 0.45) { const wide = Math.atan2(this.T.half[0], F.dist), C9 = game.camera, half = C9?.fov ? Math.atan(Math.tan(C9.fov * DEG / 2) * (C9.aspect || 2)) : 0.78, most = this.T.gaze * DEG, edge = m - wide - half; if (edge < most - 0.10) want = Math.sign(rel) * clamp(Math.max(edge + 0.30, m - 0.62), 0, most) * smooth(0.45, 0.8, m); } }          // (only as far as it takes to have it in the picture; where that is not to be had it stays behind his jet as ever)
    // (as long as nothing stands in his way: with a wall before him, or while he looks for himself, he sees where he is going)
    if (want || this.gz) { if ((this.gazeT = (this.gazeT ?? 0) - dt) <= 0) { this.gazeT = 0.1; this.gazeK = 1; const G = game.combat?.ground, v = f.speed ?? 200; if (G) for (const t of [0.8, 1.6, 2.4, 3.2]) if (G(f.pos.x + f.forward.x * v * t, f.pos.z + f.forward.z * v * t) > f.pos.y + f.forward.y * v * t - 45) this.gazeK = t < 2 ? 0 : 0.45; } want *= this.held ? 0 : this.gazeK ?? 1; }
    const v = this.gazeV = (this.gazeV ?? 0) + clamp((want - (this.gz ?? 0)) * 2.6 - (this.gazeV ?? 0), -4.5 * dt, 4.5 * dt); this.gz = (this.gz ?? 0) + clamp(v, -1.5, 1.5) * dt; if (!want && Math.abs(this.gz) < 0.002) this.gz = this.gazeV = 0; return this.gz;
  }
  _facing(f) { return _h.subVectors(this.F.pos, f.pos).normalize().dot(f.forward); }

  // ---------------------------------------------------------------- its steps, and its end
  step(n) {
    if (!this.on || n <= this.now) return; this.now = n; this.guideT = 0; if (this.T.guide) this.guided = game.combat?.target; if (this.film || !this.F?.up) return;
    this.slowT = 0; this.fresh = game.combat?.now ?? 0; const says = this.T.says?.[n - 1]; if (says && !this.F.silent) word(...says); const F = this.F, P = game.flight?.pos; play('bossTear', F.pos, 1, 6000, { lag: 0 }); game.haptics?.pulse?.(1, 0.6, 700); if (P) game.rig?.knock?.(0.02 * clamp(1.4 - F.dist / 6000, 0.2, 1));
    F.torn?.(n); this.blowIn = Math.max(this.blowIn, 14); this._stop(); emit('boss', 'step', this);
  }
  fall() {
    if (!this.on || this.falling) return; this._stop(); this.now = this.steps; this.falling = 1e-3; if (this.film) this._cut();
    this.slowT = 0; this._quiet(this.T.quiet ?? 6.5); game.haptics?.pulse?.(1, 1, 900); game.rig?.knock?.(0.03); emit('boss', 'fall', this);
  }
  clear() { if (game.flight?.swing) game.flight.swing = 1; this._room(false); this.one = null; if (this.film) this._cut(); this._stop(); if (this.look) for (const m of this.look.all) m.visible = false; this._dim(1); this._shade(null); if (this.on && [this.T?.music, 'boss'].includes(game.sound?.mood)) mood(null); this.reset(); }

  // ---------------------------------------------------------------- its great blow
  // One gun and its line, or every gun of the keel from bow to stern. The sound of its gathering says how long it takes (the take that was picked: 3.6 or 4.6 s).
  // (a ship may have several: T.blow.by { name: { kind, ... } }, and `nextBlow()` says which it would strike him with now. Two kinds more than the line and the side: 'flood', a wall that goes out over the ground from it, over
  // which he climbs (`safe`: metres over its water; `front(t)`: how far out it is), and 'sky', fire in the air from `low` to `high` metres over its water, under which he dives. The ship is told `fired(kind, way)` and `blown()`.)
  _next() { const B = this.T.blow; return B?.by ? B.by[this.F.nextBlow()] : B; }
  _over0() { return this.F.water ?? 0; }
  blow(o = {}) {
    if (!this.on) return false; const F = this.F, B = { ...this.T.blow, ...(this.T.blow?.by ? this._next() : null), ...o }; if (this.b || !F?.up || this.film) return false;
    const s = play('bossCharge', F.pos, 1, 9000, { lag: 0, vary: 0 }), len = s?.src?.buffer?.duration; this.b = { B, t: 0, wait: o.wait ?? F.blowWait?.(B.kind) ?? B.wait ?? clamp(len > 1 ? len : 4.6, 3.4, 5.6), stage: 'gather', dir: new THREE.Vector3(), from: new THREE.Vector3(), hit: false, side: 1, u: -1 };
    F.hush = 99; if (B.kind === 'side') { F.lampsOut = true; if (B.bell !== false) play(this.T.horn ?? 'bossHorn', F.pos, 0.8, 7000, { lag: 0 }); }
    game.combat.toast(B.toast, 'bad'); if (B.say) word(...B.say); this._aimBlow(0); emit('boss', 'blow', this); return true;
  }
  _stop() { const F = this.F; if (F) { F.hush = 0; F.lampsOut = false; } this.b = null; if (this.look) this.look.rays.count = 0; }
  _aimBlow(dt) {
    const b = this.b, F = this.F, P = game.combat.player; F.world(F.S.scale ? _a.fromArray(b.B.from).divideScalar(F.S.scale).toArray() : b.B.from, b.from, 0);
    if (b.B.kind === 'ship') { F.aims(b, dt); return; }
    if (b.B.kind === 'flood' || b.B.kind === 'sky') { b.way = Math.atan2(-(P.pos.x - F.pos.x), -(P.pos.z - F.pos.z)); return; }
    if (b.B.kind === 'side') { _a.subVectors(P.pos, F.pos); b.side = _a.dot(_b.set(Math.cos(F.heading), 0, -Math.sin(F.heading))) < 0 ? -1 : 1; return; }
    _a.copy(P.pos).addScaledVector(P.vel, 0.35).sub(b.from).normalize(); const c = Math.cos(b.B.cone * DEG), d = _a.dot(F.fwd); if (d < c) { _b.copy(_a).addScaledVector(F.fwd, -d).normalize(); _a.copy(F.fwd).multiplyScalar(c).addScaledVector(_b, Math.sqrt(1 - c * c)); }          // (it cannot be swung further round than this: behind it he is safe)
    if (!dt) b.dir.copy(_a); else b.dir.lerp(_a, 1 - Math.exp(-dt * 5)).normalize();
  }
  // can it be brought to bear on him now?
  _bears() {
    const F = this.F, B = this._next(), P = game.combat.player; if (!B || F.dist > (B.reach ?? 6500) - (B.kind === 'flood' || B.kind === 'sky' ? 500 : 0) || F.dist < (this.T.blow.by ? 330 : 500) || P.dead || (F.canBlow && !F.canBlow())) return false; if (F.bears) { const k = F.bears(B); if (k != null) return k; } if (B.kind === 'flood' || B.kind === 'sky') return true; _a.subVectors(P.pos, F.pos).normalize();
    if (B.kind === 'side') return Math.abs(_a.y) < 0.55 && Math.abs(_a.dot(F.fwd)) < 0.8; return _a.dot(F.fwd) > Math.cos((B.cone - 12) * DEG);
  }
  // where he stands in the fan of a broadside: -1 (first to be swept) to 1; his height over the plane of it, and how much of that is still in it
  _fan(p) {
    const F = this.F, L = this.T.half[2] * 0.9, s = Math.sin(F.heading), c = Math.cos(F.heading), dx = p.x - F.pos.x, dz = p.z - F.pos.z, out = Math.abs(dx * c - dz * s), along = dx * s + dz * c; let lo = -1.2, hi = 1.2;
    for (let i = 0; i < 18; i++) { const u = (lo + hi) / 2; if (u * L + out * Math.tan(u * 0.95) < along) lo = u; else hi = u; } return { u: (lo + hi) / 2, out, high: p.y - (F.pos.y + (this.b?.B ?? this.T.blow).from[1]), room: 150 + 0.15 * out };
  }
  _hit(share, why) {
    const b = this.b, C = game.combat, P = C.player; if (b.hit || P.dead) return; b.hit = true; const easy = ({ easy: 0.8, normal: 1, hard: 1.1 }[C.level?.id] ?? 1) * (C.level?.id === 'hard' ? this.F.fierce ?? 1 : 1);
    C._hurt(Math.max(1, P.damage < 62 ? Math.min(share * easy, 94 - P.damage) : share * easy), 'hit'); game.rig?.hit?.(0.05); game.haptics?.pulse?.(1, 1, 600); emit('boss', 'hit', this);          // (it never takes a jet that was sound: 60 to 80 of a hundred)
  }
  _blowStep(dt) {
    const b = this.b, F = this.F, C = game.combat, P = C.player, B = b.B; b.t += dt; F.hush = Math.max(F.hush, 0.5);
    if (b.stage === 'gather') {
      if (B.awe) this._dread(b, B, F);
      if (B.kind !== 'line' || b.t < b.wait - B.fix) this._aimBlow(dt); else { if (!b.fixed) { b.fixed = true; game.sound?.beep?.(1180, 0.08, 0.14); emit('boss', 'fixed', this); } const d = _c.copy(b.dir); this._aimBlow(0); b.dir.copy(d); }
      if (b.t >= b.wait) { b.stage = 'fire'; b.t = 0; play('bossBlast', F.pos, 1, 9000, { lag: 0 }); F.lampsOut = false; game.rig?.knock?.(0.025 * clamp(1.5 - F.dist / 7000, 0.3, 1)); game.haptics?.pulse?.(1, 0.8, B.kind === 'side' ? 3800 : 700); F.fired?.(B.kind, b.way); emit('boss', 'fire', this); }
    } else if (b.stage === 'fire') {
      if (B.kind === 'ship') { if (!F.burns(b, dt, this)) this._over(); return; }
      if (B.kind === 'line') {
        F.world(F.S.scale ? _a.fromArray(B.from).divideScalar(F.S.scale).toArray() : B.from, b.from, 0); if (b.t < 0.5) { _a.subVectors(P.pos, b.from); const s = _a.dot(b.dir); if (s > 0 && _a.addScaledVector(b.dir, -s).length() < B.wide + 0.006 * s) this._hit(B.share ?? 70); }
        if (b.t > 1.5) this._over();
      } else if (B.kind === 'flood') {          // (it is on him as its crest goes by: who is under that is in it)
        const d = Math.hypot(P.pos.x - F.pos.x, P.pos.z - F.pos.z), out = F.front(b.t); b.front = out; if (B.awe && out > d - 40) this._passes(b, F, P); if (Math.abs(d - out) < 60 && d < B.reach && P.pos.y - this._over0() < B.safe && Math.abs(turn(Math.atan2(-(P.pos.x - F.pos.x), -(P.pos.z - F.pos.z)) - b.way)) < B.arc) this._hit(B.share ?? 70);
        if (out > d + 260 || out > B.reach + 300) this._over();
      } else if (B.kind === 'sky') {
        const y = P.pos.y - this._over0(); if (b.t > 0.4 && b.t < 3.4 && y > B.low + 18 && y < B.high && F.dist < B.reach) this._hit(B.share ?? 68);
        while ((b.popT = (b.popT ?? 0) - dt) <= 0 && b.t < 3.4) { b.popT += 0.028; const f = game.flight, w = 700 * Math.random(); _a.copy(P.pos).addScaledVector(f.forward, 160 + 900 * Math.random()).add(_b.set(rnd(700), 0, rnd(700))); _a.y = this._over0() + B.low + 34 + w * w / 900; C._spawn('fire', _a, 0, -8, 0, 0.34, 30, 64); C._spawn('fire', _a, rnd(14), -16 - Math.random() * 20, rnd(14), 0.9 + Math.random() * 0.5, 22, 76); if (Math.random() < 0.6) C._spawn('smoke', _a, rnd(6), -3, rnd(6), 3.6, 24, 110); if (Math.random() < 0.3) play('flak', _a, 1, 1200); }
        if ((b.bigT = (b.bigT ?? 0.05) - dt) <= 0 && b.t < 3) { b.bigT = 0.42; _a.set(F.pos.x + rnd(1500), this._over0() + B.low + 90 + 300 * Math.random(), F.pos.z + rnd(1500)); if (F._bursts) F._bursts(_a); else C.explode(_a, 4 + Math.random() * 2); }
        if (b.t > 3.8) this._over();
      } else {
        b.u = -1.05 + 2.1 * b.t / 4; const q = this._fan(P.pos); b.q = q; if (Math.abs(q.u) < 1 && Math.abs(q.u - b.u) < 0.09 && Math.abs(q.high) < q.room && q.out > 120 && q.out < 5600) this._hit(68);
        if ((b.popT = (b.popT ?? 0) - dt) <= 0) {          // (the bursts of it walk past him, where the sweep is)
          b.popT = 0.06; const L = this.T.half[2] * 0.9, u = b.u + rnd(0.05), r = clamp(q.out + rnd(700), 300, 5200), s = Math.sin(F.heading), c = Math.cos(F.heading), z = u * L + r * Math.tan(u * 0.95); _a.set(F.pos.x + c * b.side * r + s * z, F.pos.y + B.from[1] + rnd(60 + 0.12 * r), F.pos.z - s * b.side * r + c * z);
          C._spawn('flash', _a, 0, 0, 0, 0.14, 30, 90); C._spawn('fire', _a, rnd(9), 2, rnd(9), 0.55, 14, 44); C._spawn('smoke', _a, rnd(5), 3, rnd(5), 3.4, 18, 74); if (Math.random() < 0.35) play('flak', _a, 1, 900);
          // (and at the keel the mouths themselves, fire and smoke rolling out from under her)
          _c.set(F.pos.x + c * b.side * 24 + s * u * L, F.pos.y + B.from[1], F.pos.z - s * b.side * 24 + c * u * L); _d.set(c * b.side, 0, -s * b.side).multiplyScalar(90).add(F.vel); C._spawn('glare', _c, _d.x, 0, _d.z, 0.22, 40, 90); C._spawn('fire', _c, _d.x, rnd(8), _d.z, 0.5, 16, 52); C._spawn('smoke', _c, _d.x * 0.5, 2, _d.z * 0.5, 3.2, 20, 80);
        }
        if (b.t > 4.2) this._over();
      }
    }
  }
  // Before a blow that is to be feared (B.awe): the light goes, the air trembles more and more, the music breaks off a second before it, and the ship does what only it does (F.gathers)
  _dread(b, B, F) {
    const q = clamp(b.t / b.wait), near = clamp(1.7 - F.dist / 3000, 0.35, 1); this.dread = Math.max(this.dread, smooth(0, 0.35, q)); game.rig?.knock?.((0.0008 + 0.0052 * q * q) * near); F.gathers?.(B.kind, b.t, b.wait);
    if (b.t > (b.pulse ?? 0)) { b.pulse = b.t + 0.62 - 0.42 * q; game.haptics?.pulse?.(0.2 + 0.6 * q, 0.1 + 0.4 * q, 160); } if (!b.still && b.t > b.wait - 1.1) { b.still = true; this._quiet(1.5); }
  }
  // the wall goes by under him, or over him: spray to the height he flies at, and the noise of it
  _passes(b, F, P) {
    if (b.past) return; b.past = true; const C = game.combat, f = game.flight, high = P.pos.y - this._over0(), k = clamp(1.5 - high / 700, 0.12, 1); game.rig?.hit?.(0.05 * k); game.haptics?.pulse?.(1, 1, 900 * k + 200); play('splashBig', null, 0.9 * k, 3000, { lag: 0, rate: 0.7 }); play('thunderNear', null, 0.7 * k, 3000, { lag: 0, rate: 0.62 });
    if (high < 620) for (let i = 0; i < 16; i++) { _a.copy(P.pos).addScaledVector(f.forward, 60 + 260 * Math.random()).add(_b.set(rnd(150), 0, rnd(150))); _a.y = Math.min(P.pos.y - 14, this._over0() + 150 + 130 * Math.random()); C._spawn('puff', _a, rnd(20), 34 + Math.random() * 46, rnd(20), 1.5 + Math.random(), 26, 90 + 50 * Math.random()); }
  }
  _over() { const b = this.b, F = this.F; this.b = null; this.gap = b.B.gap ?? GAP; F.hush = this.gap; F.lampsOut = false; F.blown?.(b.B.kind); this.blowIn = (this.T.blow.every + rnd(4)) * ({ easy: 1.3, normal: 1, hard: 0.85 }[game.combat.level?.id] ?? 1); game.combat.toast(F.afterWord?.() ?? b.B.after, 'good'); const says = this.guns++ < 2 ? (b.hit ? b.B.hits : b.B.misses) : null; if (says) word(...says, 6, 0.6); emit('boss', 'over', this); if (this.look) this.look.rays.count = 0; }

  // It has gone by behind him: until it is before him again he turns up to three quarters tighter than his jet does by itself (T.swing), so that a fight with something this large is one he has before his eyes
  _swing(dt, F, P) { const f = game.flight; if (!f || !this.T?.swing) return; const want = !P.dead && F.up && !this.film && F.dist > 380 && F.dist < 5500 && !F.hidden ? 1 + (this.T.swing - 1) * smooth(0.80, 0.35, this._facing(f)) * (1 + 0.45 * smooth(800, 1500, F.dist)) : 1;          // (the further off the more: what is over a kilometre behind him is soon before him again)
    f.swing = (f.swing ?? 1) + (want - (f.swing ?? 1)) * Math.min(1, dt * 3);
    // (and once in a fight, if it has been behind him and far off for some seconds: how to look at it)
    if (want > 1.6 && F.dist > 1200 && game.combat.target?.own === F) { if ((this.lostT = (this.lostT ?? 0) + dt) > 3.5 && !this.lookTold) { this.lookTold = true; game.combat.toast('Hold TARGET to look at it', 'info'); } } else this.lostT = 0; }

  // ---------------------------------------------------------------- every frame of the flight, after the fight
  tick(dt) {
    const C = game.combat, P = C?.player; if (!P) return; if (this.slowT < 9) this.slowT += dt / this.slow; const real = dt / this.slow;
    if (this.film?.glimpse) { this._filmStep(real); if (!this.on) return; } else if (!this.on && this.peace > 0) { this.peace -= dt; P.invuln = Math.max(P.invuln, Math.min(0.3, this.peace)); }
    if (!this.on) {
      const F = this._ship(); if (F && F.phase !== 'falling') { this.raise({ id: typeof F.S.stage === 'string' ? F.S.stage : '', F, film: false }); return; }
      if (this.omenK > 0 && (C.now - this.omenAt > 0.5 || C.now < this.omenAt)) this.omenK = Math.max(0, this.omenK - dt * 0.4);
      this._dim(1 - 0.30 * smooth(0, 1, this.omenK)); if (this.omenK <= 0) this.told = 0; return;
    }
    const F = this.F; this.age += dt;
    if (!F?.busy) { if (this.falling) this._after(dt); else this.clear(); return; }
    if (this.film?.glimpse) void 0; else if (this.film) this._filmStep(real); else if (this.peace > 0) { this.peace -= dt; P.invuln = Math.max(P.invuln, Math.min(0.3, this.peace)); }
    if (F.phase === 'falling' && !this.falling) this.fall();
    // how near he is to its skin, metres; under it, its shadow
    own(F, _a.copy(P.pos)).multiplyScalar(F.S.scale ?? 1); const h = this.T.half, off = F.offSkin?.(_a) ?? Math.hypot(Math.max(0, Math.abs(_a.x) - h[0]), Math.max(0, Math.abs(_a.y) - h[1]), Math.max(0, Math.abs(_a.z) - h[2])); this.off = off;          // (offSkin: a ring, with wide air in its middle, says itself how far his jet is from its iron)
    this.near += (smooth(1500, 60, off) * (F.up ? 1 : 0.5) - this.near) * Math.min(1, dt * 3);
    this._shade(F); const sun = game.world?.atmo?.sunDir ?? game.atmo?.sunDir ?? UP, dark = 1 - (MOMENT.bigAt?.(P.pos.x, P.pos.y, P.pos.z, sun) ?? (_a.y < 0 && Math.abs(_a.x) < h[0] && Math.abs(_a.z) < h[2] ? 0.3 : 1)); this.under += (dark - this.under) * Math.min(1, dt * 4);
    if (this.dread > 0 && this.b?.stage !== 'gather') this.dread = Math.max(0, this.dread - real * 0.55); const burns = this.b?.stage === 'fire' && this.b.B.kind === 'sky' && this.b.t < 3.2; this.blaze += ((burns ? 0.75 + 0.25 * Math.sin(this.b.t * 23) * Math.sin(this.b.t * 9) : 0) - this.blaze) * Math.min(1, real * (burns ? 9 : 2)); if (this.T.guard) this._guard(dt, F, P);
    this._dim((1 - 0.24 * this.under - 0.10 * this.near) * (1 - 0.36 * this.dread) + 0.9 * this.blaze);
    if (!this.film && !P.dead && this.near > 0.02) { game.rig?.knock?.(0.0034 * this.near * this.near); if ((this.humT -= real) <= 0) { this.humT = 0.22; game.haptics?.pulse?.(0.10 + 0.34 * this.near * this.near, 0.05 + 0.1 * this.near, 240); } }
    this._swing(dt, F, P); if (!(this.camAt > this.age - 0.6)) this._gaze(game.flight, dt);          // (nobody looks: a test)
    if (F.up) this._fight(dt); else if (this.falling) this._ends(dt, F);
  }
  // By night nobody sees its side in time. Where he will be in a moment is asked of its shape: under two seconds the display and the voice say so (main.js reads `close`), and in the last one the hot air that stands over it, or beside it,
  // lifts or turns his jet the shortest way that is clear. Whoever holds on is still lost.
  _guard(dt, F, P) {
    const f = game.flight; if (P.dead || !F.up || this.film || !f?.forward) { this.close = 0; return; } const K = F.S.scale ?? 1, v = Math.max(120, f.speed), hits = (dir, t, pad) => { own(F, _a.copy(f.pos).addScaledVector(dir, v * t).addScaledVector(F.vel, -t)); return F.S.solid(_a.x, _a.y, _a.z, pad / K); };
    if ((this.closeT -= dt) <= 0) {
      this.closeT = 0.05; let t = 0; if (this.off < v * 2.1) for (let q = 0.12; q <= 1.9 && !t; q += 0.12) if (hits(f.forward, q, 9)) t = q; this.close = t; this.way = 0;
      if (t && t < 1.35) { const flat = Math.hypot(f.forward.x, f.forward.z) || 1e-3; for (const a of [0.22, 0.4, 0.62, 0.9]) { for (const w of [1, 2, 3]) { const c = Math.cos(a), s = Math.sin(a), h = w === 2 ? a : -a; if (w === 1) { const u = Math.min(1.45, Math.asin(clamp(f.forward.y, -1, 1)) + a); _d.set(f.forward.x / flat * Math.cos(u), Math.sin(u), f.forward.z / flat * Math.cos(u)); } else _d.set(f.forward.x * Math.cos(h) + f.forward.z * Math.sin(h), f.forward.y, -f.forward.x * Math.sin(h) + f.forward.z * Math.cos(h)); void c; void s; let free = true; for (let q = 0.24; q <= 1.6 && free; q += 0.18) if (hits(_d, q, 14)) free = false; if (free) { this.way = w; break; } } if (this.way) break; } this.way ||= 1; }
    }
    if (this.close && this.close < 1.35 && this.way && f.heading != null) { const k = (0.5 + 1.1 * (1 - this.close / 1.35)) * dt, w = this.way === 2 ? 1 : -1; if (this.way === 1) { f.pitch = Math.min(1.3, f.pitch + 1.05 * k); f.pos.y += 75 * k; } else { f.heading += w * 1.05 * k; f.pos.x -= Math.cos(f.heading) * w * 75 * k; f.pos.z += Math.sin(f.heading) * w * 75 * k; } f._sync?.(); }
  }
  // Its own fighters come out of IT, whoever sent for them and from wherever: so that the fight stays where it is. (hatch: just outside the hangar's mouth, or under the belly.) Looked at five times a second: who is new, and far from him
  _hatch(dt) {
    const at = this.T.hatch, C = game.combat, F = this.F, seen = this.known ??= new Set(); if (!at || (this.hatchT = (this.hatchT ?? 0) - dt) > 0) return; this.hatchT = 0.2;
    for (const e of C.enemies) {
      if (!e.alive || e.ship || e.fort || e.friend) { if (seen.has(e)) seen.delete(e); continue; } if (seen.has(e)) continue; seen.add(e);
      if (this.age < 2 || e.hasGoal || e.holdCourse || e.mood || e.route || e.dist < 2500 || F.dist > 9000 || !HATCHED.has(e.kind)) continue;
      const i = this.sent = (this.sent ?? 0) + 1; F.world(at, _a, 1).add(_b.set(rnd(40), rnd(12), rnd(40))); e.pos.copy(_a); e.fwd.copy(F.fwd).multiplyScalar(at[2] > 80 ? -1 : 0.6); e.fwd.y -= at[1] < -50 ? 0.6 : 0.1; e.fwd.x += (i % 2 ? 0.35 : -0.35) * Math.cos(F.heading); e.fwd.z -= (i % 2 ? 0.35 : -0.35) * Math.sin(F.heading); e.fwd.normalize(); e.vel.copy(e.fwd).multiplyScalar(e.speed); e.dist = e.pos.distanceTo(C.player.pos);
      C._trailsOff?.(e); C._spawn('smoke', e.pos, F.vel.x * 0.5, 2, F.vel.z * 0.5, 1.6, 12, 40);
    }
  }
  // is this part one of those the step is about? (the others are left unmarked: src/marks.js)
  // Does a point of the world stand before or behind its body, as he sees it now? (One frame, one name: over the ship itself the display draws only what he is aiming at. hud.js, marks.js; the body is taken as an egg in its own half lengths.)
  over(p) {
    const F = this.F; if (!this.on || !F?.busy || !this.T || F.dist > 9000 || !this.eyeAt) return false; if (F.over) return F.over(p); const h = this.T.half, c = Math.cos(F.heading), n = Math.sin(F.heading), m = (this.T.mid ?? 0) + F.pos.y;
    const at = (v, o) => { const x = v.x - F.pos.x, z = v.z - F.pos.z; return o.set((x * c - z * n) / h[0], (v.y - m) / h[1], (x * n + z * c) / h[2]); };
    at(this.eyeAt, _a); at(p, _b).sub(_a); const d2 = _b.lengthSq(); if (d2 < 1e-9) return false; const t = -_a.dot(_b) / d2; return t > 0 && _a.addScaledVector(_b, t).lengthSq() < 1.1;
  }
  // What the display aims at by itself is what the step is about (T.guide): the moment a door opens the wheel behind it is his target, and not whatever gun stands nearer his nose. What he has chosen himself stays, and a fighter close by too
  _guide(dt) {
    if ((this.guideT = (this.guideT ?? 0) - dt) > 0) return; this.guideT = 0.2; const C = game.combat, F = this.F, t = C.target, f = game.flight; if (t && (t.own === F ? this.about(t) && !t.shut || C.picked && this.guided !== t : C.picked || t.dist < 2600 || F.dist > 4200)) return;
    let best = null, most = -9; for (const e of F.slots) if (e.alive && this.about(e)) { const c = _a.subVectors(e.pos, f.pos).normalize().dot(f.forward) - e.dist / 6000 - (e.shut ? 4 : 0); if (c > most) { most = c; best = e; } } if (!best || best === t) return; C.target = this.guided = best; C.lock = 0; C.locked = false; C.picked = true;
  }
  about(e) { const s = this.T?.steps[this.now]; return !s || (s.heart ? e.fort.kind === 'core' : s.kinds ? s.kinds.includes(e.fort.kind) : true); }
  _fight(dt) {
    this._hatch(dt);
    const F = this.F, C = game.combat; let n = 0; while (n < this.T.steps.length && stepLeft(F, this.T.steps[n]) <= 0) n++; if (this.T.guide && F.phase === 'open') n = Math.max(n, this.T.steps.findIndex(q => q.heart)); if (n > this.now) this.step(n);          // (whoever has all its doors before its guns is at its heart all the same)
   
    if (this.T.guide && !this.film) this._guide(dt); if (this.film || this.peace > 0) return; if (this.gap > 0) this.gap -= dt;
    if (this.b) { this._blowStep(dt); return; }
    if (F.hot && this.T.blow && !this.T.blow.own && (this.blowIn -= dt) <= 0) { if (this._bears()) this.blow(); else this.blowIn = 0.8; }
    // flak all about him, black and loud and never quite where he is: the nearer she thinks she has him the more of it
    if (F.hot && !(F.hush > 0) && !(F.dark > 0) && F.dist < 3600 && F.dist > 350 && !C.player.dead && !this.lesser && F.count('turret') > 0 && (this.puffT = (this.puffT ?? 0) - dt) <= 0) {
      this.puffT = (0.26 + 0.2 * Math.random()) / (1 + 0.3 * this.now); const P = C.player; _a.set(rnd(), rnd(), rnd()).normalize().multiplyScalar(130 + 190 * Math.random()).addScaledVector(P.vel, 0.9).add(P.pos); if (_a.y > 40) { C._spawn('flash', _a, 0, 0, 0, 0.09, 9, 26); C._spawn('smoke', _a, rnd(3), 2, rnd(3), 2.4, 6, 30); if (Math.random() < 0.45) play('flak', _a, 0.55, 500, { lag: 0 }); }
    }
    // walls of tracer between the blows: loud, bright, and wide of him
    if (F.hot && !(F.hush > 0) && !(F.dark > 0) && F.dist < 4200 && (this.wallT -= dt) <= 0) {
      this.wallT = (0.07 + 0.03 * Math.random()) / (1 + 0.45 * this.now);          // (thicker with every step it has lost)
      const g = F.slots[(Math.random() * F.slots.length) | 0]; if (g?.alive && g.fort.kind === 'turret') { _b.copy(C.player.pos).addScaledVector(C.player.vel, g.dist / 900).sub(g.pos).normalize(); if (_b.y * (g.fort.up || 1) > -0.15) { const w = 0.10; _b.x += rnd(w); _b.y += rnd(w); _b.z += rnd(w); _a.subVectors(C.player.pos, g.pos).normalize(); if (_b.normalize().dot(_a) < 0.9994) { const r = C.tracers.fire(_c.copy(g.pos).addScaledVector(_b, 26), _d.copy(_b).multiplyScalar(900).add(F.vel), 3.4); if (r) { r.foe = true; r.dmg = 0; } } } }
    }
  }
  // As it falls: silence for a breath, then its own sound from end to end, and the great blast's wave as it gets to him
  _ends(dt, F) {
    const was = this.falling; this.falling += dt; const P = game.combat.player;
    // (whoever has struck the heart is past it a second later, and what he has done would happen behind his back: for some seconds it is seen from beside it. Any button gives him his aircraft back)
    if (was < 0.55 && this.falling >= 0.55 && this.films && this.T.end && !P.dead && globalThis.document?.body?.classList && game.rig && game.started !== false && !game.replay?.on) { this._begin(this.T.end, true); if (this.film && this.T.after) this.film.hold = this.T.after; }
    if (was < 1.1 && this.falling >= 1.1) play('bossDeath', F.pos, 1, 12000, { lag: 0 });
    const boom = F.boomAt ?? 4; if (was < boom && this.falling >= boom) this.wave = 0;
    if (this.wave >= 0) { const f = game.flight, before = this.wave; this.wave += dt * 1100; if (before < F.dist && this.wave >= F.dist) { this.wave = -1; const k = clamp(1.5 - F.dist / 5000, 0.15, 1); game.rig?.hit?.(0.075 * k); game.haptics?.pulse?.(1, 1, 900); if (f && !game.combat.player.dead) { f.bank += (Math.random() < 0.5 ? -1 : 1) * 0.5 * k; f.pitch = clamp(f.pitch + 0.09 * k, -1.2, 1.2); } play('strikeNear', null, 0.6 * k); } }
  }
  _after(dt) { this.ended += dt; this._shade(null); this._dim(1); this.near = Math.max(0, this.near - dt); if (this.ended > 0.2) { const falling = this.falling; this.clear(); this.last = falling; } }

  // the music lets go: silence for so many seconds, whatever is asked for meanwhile
  _quiet(s) { const S = game.sound; if (!S?.bus || S.quiet && !this.quietT) return; clearTimeout(this.quietT); S.quiet = true; S.sunk = 0; S._music?.(); this.quietT = setTimeout(() => { this.quietT = null; S.quiet = false; S.sunk = 1; S._music?.(); }, s * 1000); }          // (a longer one takes the place of a shorter)
  // the light: sinks as something stands between him and the sky (Post.sunAt multiplies by it)
  _dim(k) { const p = game.post; if (!p) return; this.dimK = (this.dimK ?? 1) + (k - (this.dimK ?? 1)) * 0.08; if (Math.abs(this.dimK - 1) < 0.004 && k === 1) { if (this.dimmed) { p.dim = 1; this.dimmed = false; } this.dimK = 1; return; } this.dimmed = true; p.dim = this.dimK; }
  _shade(F) {
    if (!MOMENT.castBig) return; if (!F || F.ownShade || F.giant) { if (this.shaded) { MOMENT.castBig(null); this.shaded = false; } return; } this.shaded = true; const h = this.T.half, o = this.cast ??= { x: 0, y: 0, z: 0, dx: 0, dz: 0, long: 0, wide: 0, high: 0, round: true, k: 1 };
    o.x = F.pos.x; o.y = F.pos.y; o.z = F.pos.z; o.dx = F.fwd.x; o.dz = F.fwd.z; o.long = h[2]; o.wide = h[0]; o.high = h[1]; o.round = this.T.shape !== 'box'; MOMENT.castBig(o);
  }

  // ---------------------------------------------------------------- what is drawn of it in the world
  camera(camera, dt) {
    if (this.film?.glimpse && !this.on) this._eye(camera, camera.aspect);
    if (!this.on || !this.F?.busy) { if (this.look) for (const m of this.look.all) m.visible = false; return; }
    // (the longer lens comes on and goes slowly, over the whole fight and not with every turn)
    this.camAt = this.age; const seat = game.rig?.mode === 'cockpit', far = !this.lesser && this.F.busy && !this.falling && (this.film || this.F.dist < 7000); this.lensK = (this.lensK ?? 0) + clamp((far ? 1 : 0) - (this.lensK ?? 0), -(dt || 0) * 0.6, (dt || 0) * 0.6); if (this.film) this.lensK = 1;
    const to = this.lens(camera.aspect, seat, this.F.dist, this.T.lens && !this.film ? this._facing(game.flight) : 1); this.lensS = !this.lensS || this.film ? to : this.lensS + (to - this.lensS) * (1 - Math.exp(-(dt || 0) * 1.7)); const k = 1 + (this.lensS - 1) * smooth(0, 1, this.lensK); if (k > 1.001 && game.rig?.mode !== 'orbit') { if (!seat && game.rig?.mode !== 'nose') { const back = camera.position.distanceTo(game.flight.pos) * (k - 1); camera.position.addScaledVector(_a.set(0, 0, 1).applyQuaternion(camera.quaternion), back); } camera.fov = 2 * Math.atan(Math.tan(camera.fov * DEG / 2) / k) / DEG; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
    if (!this.film && !seat && game.rig?.mode === 'chase' && this.T.gaze && game.flight) { const g = this._gaze(game.flight, dt || 0); if (g) { const c = Math.cos(g), n = Math.sin(g), p = camera.position, o = game.flight.pos, x = p.x - o.x, z = p.z - o.z; p.x = o.x + x * c + z * n; p.z = o.z - x * n + z * c; camera.quaternion.premultiply(_q3.setFromAxisAngle(UP, g)); camera.updateMatrixWorld(); } } else this.gz = this.gazeV = 0;
    if (this.film) this._eye(camera, camera.aspect); else if (this.near > 0.01 && (game.rig?.feel ?? 1) > 0 && !seat) { camera.fov += 3 * this.near * game.rig.feel; camera.updateProjectionMatrix(); }
    (this.eyeAt ??= new THREE.Vector3()).copy(camera.position); const L = this.look ??= new Looks(); L.dt = dt || 0; L.lay(this, camera);
  }

  // ---------------------------------------------------------------- on the display
  hud(hud, camera, now) {
    const g = hud.g, C = game.combat; if (this.omenK > 0.02 && !this.on) this._echo(hud, now);
    if (!this.on) { this._single(hud, now); return; }
    const F = this.F; if (!F?.busy || !this.T || F.pos.distanceTo(C.player.pos) > 16000 || this.falling > 3) { this._room(false); return; }
    const W = hud.w, H = hud.h, tall = H > W, w = tall ? W - 48 : Math.min(330, W * 0.36), x = (W - w) / 2, y = tall ? 0 : 0; void y; this._room(true); this._bar(hud, x, this.barY(hud), w, now); this._blip(hud, F, now); this._lead(hud, camera, now); const b = this.b ?? this._theirs(F); if (b && !C.player.dead) this._mark(hud, camera, now, b);
  }
  // a ship with a great blow of its own (T.blow.own: Old Patience) says what it is doing: F.blowing { t, fixed, from, way } while it gathers, F.burnT over 0 while it burns. A plane, not a line: whoever is over it is in it too
  _theirs(F) {
    const T = this.T.blow; if (!T?.own) return null; const w = F.blowing ?? (F.burnT > 0 ? F._blow : null); if (!w?.from || !w.way) return null;
    const b = this.lent ??= { B: { kind: 'line', plane: true, wide: 80, word: 'GET OUT OF ITS LINE' }, t: 0, wait: 5, fixed: false, stage: 'gather', from: null, dir: new THREE.Vector3() }; b.B.wide = T.wide ?? 80; b.wait = T.gather ?? 5; b.t = w.t; b.fixed = w.fixed || F.burnT > 0; b.stage = F.burnT > 0 ? 'fire' : 'gather'; b.from = w.from; b.dir.copy(w.way).setY(0).normalize(); return b;
  }
  // (upright: under the radar, which hangs under the buttons; lying: at the very top)
  barY(hud) { const S = hud.radar; return hud.h > hud.w ? (S?.r ? S.y + S.r : 176) + 30 : 38; }
  // (the page makes room under it)
  _room(on) { if (this.barOn === on || typeof document === 'undefined') return; this.barOn = on; document.body?.classList?.toggle?.('bossbar', on); }
  _bar(hud, x, y, w, now) {
    const g = hud.g, F = this.F, S = this.T.steps, gap = 4, each = (w - gap * (S.length - 1)) / S.length, flash = now - this.fresh < 1.2 && Math.sin(now * 26) > 0, name = this.title ??= ''; g.save(); g.textBaseline = 'middle'; g.textAlign = 'center';
    const how = F.telling?.() ?? (F.under ? 1 : F.phase === 'open' && F.S.say.bare ? 2 : 0); if (this.says !== how || !name) { this.says = how; this.title = (typeof how === 'string' ? how : how === 1 ? `${this.name}  ${F.S.say.under}` : how === 2 ? F.S.say.bare : this.name).toUpperCase(); } const words = this.title;
    const slim = hud.w > hud.h && hud.w < 760 && words.length > 16;          // (a small phone held sideways: a long word stays clear of the heading beside it)
    g.font = slim ? "600 11px 'Saira', system-ui, sans-serif" : "600 13px 'Saira', system-ui, sans-serif"; if ('letterSpacing' in g) g.letterSpacing = slim ? '0.4px' : '2.5px'; g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(10,8,8,0.6)'; g.strokeText(words, x + w / 2, y - 11); g.fillStyle = '#fff6e6'; g.fillText(words, x + w / 2, y - 11); if ('letterSpacing' in g) g.letterSpacing = '0px';
    for (let i = 0; i < S.length; i++) {
      const a = x + i * (each + gap), k = F.up ? stepLeft(F, S[i]) : 0; this.shown[i] = Math.max(k, (this.shown[i] ?? 1) - 0.006); const live = i === this.now;
      g.fillStyle = 'rgba(12,9,9,0.62)'; g.fillRect(a - 1.5, y - 1.5, each + 3, 10); g.fillStyle = 'rgba(255,240,215,0.85)'; if (this.shown[i] > k) g.fillRect(a + each * k, y, each * (this.shown[i] - k), 7);
      g.fillStyle = flash && i === this.now - 1 ? '#ffffff' : live ? '#ff5c4d' : 'rgba(255,92,77,0.62)'; if (k > 0) g.fillRect(a, y, each * k, 7);
      if (live) { g.strokeStyle = 'rgba(255,236,205,0.9)'; g.lineWidth = 1; g.strokeRect(a - 2, y - 2, each + 4, 11); }
    }
    g.restore();
  }
  // The gunship and the icebreaker, which are one thing with one armour: their name and a bar of one piece while he has to do with them
  _single(hud, now) {
    const C = game.combat, t = C.target; if (t?.alive && SINGLE[t.kind] && !t.friend && t.dist < 7000) { if (this.one !== t) { this.one = t; this.oneShown = 1; this.oneSaid = false; } this.oneT = now; }
    const e = this.one; if (!e) { this._room(false); return; } const gone = !e.alive || !SINGLE[e.kind]; if (gone || now - this.oneT > 5 || now < this.oneT || e.dist > 9000 || C.player.dead) { if (gone && now - this.oneT < 5) this.oneT = Math.min(this.oneT, now - 4); if (now - this.oneT > 5 || !gone) { this.one = null; this._room(false); return; } }
    this._room(true); const g = hud.g, W = hud.w, tall = hud.h > W, w = tall ? W - 120 : Math.min(230, W * 0.27), x = (W - w) / 2, y = this.barY(hud), k = gone ? 0 : clamp(e.hp / Math.max(1, e.maxHp)); this.oneShown = Math.max(k, this.oneShown - 0.008); if (!this.oneSaid && k < 0.5 && !gone) { this.oneSaid = true; play('bossGroan', e.pos, 0.55, 2600, { lag: 0 }); }
    g.save(); g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = "600 12px 'Saira', system-ui, sans-serif"; if ('letterSpacing' in g) g.letterSpacing = '2px'; g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(10,8,8,0.6)'; g.strokeText(SINGLE[e.kind] ?? '', x + w / 2, y - 11); g.fillStyle = '#fff6e6'; g.fillText(SINGLE[e.kind] ?? '', x + w / 2, y - 11); if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.fillStyle = 'rgba(12,9,9,0.62)'; g.fillRect(x - 1.5, y - 1.5, w + 3, 8); if (this.oneShown > k) { g.fillStyle = 'rgba(255,240,215,0.85)'; g.fillRect(x + w * k, y, w * (this.oneShown - k), 5); } if (k > 0) { g.fillStyle = '#ff5c4d'; g.fillRect(x, y, w * k, 5); } g.restore();
  }
  // Out of the picture: a large arrow the way he has to turn, with its name and how far it is, in place of the small one of the part he is aiming at (hud.js asks `leads`)
  leads(e) { return this.leading && e.own === this.F; }
  _lead(hud, camera, now) {
    const F = this.F, C = game.combat, g = hud.g; this.leading = false; if (this.lesser || !F.up || F.asleep || C.player.dead || this.film) return; const seen = this.share(camera.position, camera.quaternion, Math.tan(camera.fov * DEG / 2), camera.aspect);
    if (seen > 0.05) { this.lostT = now; this.leadWay = 0; return; } if (now < (this.lostT ?? 0)) this.lostT = now; if (now - (this.lostT ?? 0) < 0.12) return; this.leading = true;
    // (beside him or behind him: to the left or to the right edge, the shorter way round, and it stays with that side; only what is right over him or right under him is shown so)
    const W = hud.w, H = hud.h, tall = H > W; _p.copy(F.leadAt ?? F.pos).setY((F.leadAt ?? F.pos).y + (this.T.mid ?? 0)).sub(camera.position).applyQuaternion(_q.copy(camera.quaternion).invert()); const side = _p.z > 0 || Math.abs(_p.x) > Math.abs(_p.y) * 0.8, s = this.leadWay && Math.abs(_p.x) < 0.35 * Math.hypot(_p.x, _p.z) ? this.leadWay : _p.x < 0 ? -1 : 1; if (side) this.leadWay = s;
    const x = side ? W / 2 + s * (tall ? W * 0.34 : Math.min(W * 0.215, 230)) : W / 2, touch = side && s > 0 && !tall && !hud.padded, y = side ? H * (tall ? 0.42 : touch ? 0.34 : 0.44) : _p.y > 0 ? H * 0.27 : H * (tall ? 0.62 : 0.60), a = side ? (s > 0 ? 0 : Math.PI) : _p.y > 0 ? -Math.PI / 2 : Math.PI / 2, beat = (now * 1.6) % 1, n = (F.dist / 1852).toFixed(1); if (n !== this.leadN) { this.leadN = n; this.leadSays = `${this.name.toUpperCase()}  ${n}`; }
    g.save(); g.translate(x, y); g.rotate(a); for (let i = 0; i < 3; i++) { const o = i * 15 - 15, on = 1 - Math.min(1, Math.abs(beat * 3.4 - 0.2 - i)); g.globalAlpha = 0.45 + 0.55 * on; g.beginPath(); g.moveTo(o + 14, 0); g.lineTo(o - 4, -18); g.lineTo(o - 12, -18); g.lineTo(o + 5, 0); g.lineTo(o - 12, 18); g.lineTo(o - 4, 18); g.closePath(); g.lineWidth = 3.4; g.strokeStyle = 'rgba(12,8,8,0.7)'; g.stroke(); g.fillStyle = '#ff5c4d'; g.fill(); } g.restore();
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "600 13px 'Saira', system-ui, sans-serif"; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(12,8,8,0.7)'; const half = g.measureText(this.leadSays).width / 2 + 14, tx = Math.min(touch ? W - 161 - half : W - half, Math.max(half, x)), ty = y + 33;          // (on a phone held sideways above the round buttons and beside them: how far off it is was behind one of them)
    g.strokeText(this.leadSays, tx, ty); g.fillStyle = '#ffe9d2'; g.fillText(this.leadSays, tx, ty); g.restore();
  }
  // on the round map: no dot like the others' but a hull, lying as it lies
  _blip(hud, F, now) {
    const R = hud._R; if (!R || !hud.radar?.r || hud.mapUp || hud.view === 'cockpit' || F.under) return; const p = hud._place(F.pos), g = hud.g, x = F.fwd.x * -R.fz + F.fwd.z * R.fx, y = -(F.fwd.x * R.fx + F.fwd.z * R.fz), h = this.T.half, L = Math.max(8, Math.max(h[2], h[0]) / R.range * R.rr), W = Math.max(3.4, Math.min(h[2], h[0]) / R.range * R.rr);
    g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(y, x)); g.globalAlpha = p.rim ? 0.75 : 0.95; g.beginPath(); g.moveTo(L, 0); g.lineTo(L * 0.5, W); g.lineTo(-L * 0.8, W * 0.8); g.lineTo(-L, 0); g.lineTo(-L * 0.8, -W * 0.8); g.lineTo(L * 0.5, -W); g.closePath(); g.lineWidth = 2.6; g.strokeStyle = 'rgba(12,9,9,0.7)'; g.stroke(); g.fillStyle = '#ff5c4d'; g.fill(); const k = (now * 0.6) % 1; g.globalAlpha = 0.6 * (1 - k); g.lineWidth = 1.2; g.strokeStyle = '#ff5c4d'; g.beginPath(); g.arc(0, 0, L * (0.8 + 1.3 * k), 0, 6.3); g.stroke(); g.restore();
  }
  // what is about to be fired, drawn where it will be: a lane down its line, or the slice of the sky the broadside will fill; what to do, and how long there is
  _mark(hud, camera, now, b) {
    const g = hud.g, B = b.B, F = this.F, W = hud.w, H = hud.h, left = b.stage === 'gather' ? Math.max(0, b.wait - b.t) : 0, hot = b.fixed || b.stage === 'fire', blink = Math.sin(now * (hot ? 34 : 14)) > -0.3; g.save(); g.lineJoin = 'round'; let inIt = false;
    if (B.kind === 'ship') inIt = F.marksBlow(b, g, hud, camera, hot, blink);
    else if (B.kind === 'line') {
      const P = game.combat.player.pos; _a.subVectors(P, b.from); const s = Math.max(0, _a.dot(b.dir)); _b.copy(b.from).addScaledVector(b.dir, s); if (B.plane) _b.y = P.y; inIt = _b.distanceTo(P) < B.wide + 0.006 * s && s > 0;
      _c.subVectors(_b, camera.position); if (hot && blink) { g.strokeStyle = '#ff5c4d'; g.lineWidth = 2.2; for (const k of [-1, 1]) { _d.crossVectors(b.dir, _c).normalize().multiplyScalar(k * B.wide); g.beginPath(); let pen = false; for (const f of [0.02, 0.12, 0.25, 0.4, 0.55, 0.7, 0.82, 0.92]) { const p = hud._project(_p.copy(b.from).addScaledVector(b.dir, s * f).add(_d), camera); if (p.front) { if (pen) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); pen = true; } else pen = false; } g.stroke(); } }
    } else if (B.kind === 'flood' || B.kind === 'sky') {
      // (a level in the air, all round him: under it or over it. The side that burns is red)
      const P = game.combat.player.pos, y0 = this._over0(), high = P.y - y0, sky = B.kind === 'sky', L = sky ? B.low : B.safe, d = Math.hypot(P.x - F.pos.x, P.z - F.pos.z); inIt = sky ? high > L && high < B.high && F.dist < B.reach : high < L && d < B.reach && !(b.stage === 'fire' && (b.front ?? 0) > d + 60); const X = this._band ??= new Float32Array(90), a0 = Math.atan2(-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10]);
      for (let i = 0; i <= 14; i++) for (let k = 0; k < 2; k++) { const a = a0 + (i / 7 - 1) * 1.25, R = 1500, p = hud._project(_p.set(P.x + Math.sin(a) * R, y0 + L + (k ? (sky ? 260 : -Math.min(L, 150)) : 0), P.z + Math.cos(a) * R), camera), o = (i * 2 + k) * 3; X[o] = p.x; X[o + 1] = p.y; X[o + 2] = p.front ? 1 : 0; }
      g.beginPath(); for (let i = 0; i < 14; i++) { const o = i * 6; if (X[o + 2] && X[o + 5] && X[o + 8] && X[o + 11]) { g.moveTo(X[o], X[o + 1]); g.lineTo(X[o + 3], X[o + 4]); g.lineTo(X[o + 9], X[o + 10]); g.lineTo(X[o + 6], X[o + 7]); g.closePath(); } } g.fillStyle = B.awe ? (hot ? 'rgba(255,92,77,0.05)' : 'rgba(255,92,77,0.08)') : hot ? 'rgba(255,92,77,0.17)' : 'rgba(255,92,77,0.11)'; g.fill();
      g.beginPath(); let pen = false; for (let i = 0; i <= 14; i++) { const o = i * 6; if (X[o + 2]) { if (pen) g.lineTo(X[o], X[o + 1]); else g.moveTo(X[o], X[o + 1]); pen = true; } else pen = false; } g.strokeStyle = 'rgba(12,8,8,0.5)'; g.lineWidth = 4; g.stroke(); g.strokeStyle = inIt ? '#ff5c4d' : '#ffd9a0'; g.lineWidth = 1.8; g.stroke();
    } else {
      const P = game.combat.player.pos, q = this._fan(P); inIt = Math.abs(q.u) < 1 && Math.abs(q.high) < q.room && q.out > 120; const L = this.T.half[2] * 0.9, s = Math.sin(F.heading), c = Math.cos(F.heading), r = Math.max(q.out * 0.55, 160);
      // (the slice itself a faint glow between its two edges: which side of them is safe is seen at once)
      const X = this._band ??= new Float32Array(90); for (let i = 0; i <= 14; i++) for (let k = 0; k < 2; k++) { const u = -1 + i / 7, z = u * L + r * Math.tan(u * 0.95), p = hud._project(_p.set(F.pos.x + c * b.side * r + s * z, F.pos.y + B.from[1] + (k ? 1 : -1) * (150 + 0.15 * r), F.pos.z - s * b.side * r + c * z), camera), o = (i * 2 + k) * 3; X[o] = p.x; X[o + 1] = p.y; X[o + 2] = p.front ? 1 : 0; }
      g.beginPath(); for (let i = 0; i < 14; i++) { const o = i * 6; if (X[o + 2] && X[o + 5] && X[o + 8] && X[o + 11]) { g.moveTo(X[o], X[o + 1]); g.lineTo(X[o + 3], X[o + 4]); g.lineTo(X[o + 9], X[o + 10]); g.lineTo(X[o + 6], X[o + 7]); g.closePath(); } } g.fillStyle = hot ? 'rgba(255,92,77,0.14)' : 'rgba(255,92,77,0.09)'; g.fill();
      if (blink) for (const k of [-1, 1]) { g.beginPath(); let pen = false; for (let i = 0; i <= 14; i++) { const u = -1 + i / 7, z = u * L + r * Math.tan(u * 0.95), p = hud._project(_p.set(F.pos.x + c * b.side * r + s * z, F.pos.y + B.from[1] + k * (150 + 0.15 * r), F.pos.z - s * b.side * r + c * z), camera); if (p.front) { if (pen) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); pen = true; } else pen = false; } g.strokeStyle = 'rgba(12,8,8,0.5)'; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#ff5c4d'; g.lineWidth = 1.8; g.stroke(); }
    }
    const x = W / 2, y = H * (H > W ? (B.awe ? 0.385 : 0.355) : B.awe ? 0.355 : 0.32), w = 150; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "600 17px 'Saira', system-ui, sans-serif"; const words = inIt ? B.word : B.clear ?? (b.stage === 'fire' ? 'STAY CLEAR' : 'CLEAR OF IT: STAY THERE'); g.lineWidth = 4; g.strokeStyle = 'rgba(12,8,8,0.65)';
    if (!inIt || blink) { g.strokeText(words, x, y); g.fillStyle = inIt ? '#ff5c4d' : '#ffd9a0'; g.fillText(words, x, y); }
    if (b.stage === 'gather') { g.fillStyle = 'rgba(12,8,8,0.6)'; g.fillRect(x - w / 2 - 1, y + 13, w + 2, 5); g.fillStyle = hot ? '#ff5c4d' : '#ffb45e'; const k = left / b.wait; g.fillRect(x - w / 2 * k, y + 14, w * k, 3); }
    g.restore();
  }
  // the radar's sweep stutters, and shows something too large
  _echo(hud, now) {
    const S = hud.radar; if (!S?.r || hud.mapUp || hud.view === 'cockpit') return; const g = hud.g, k = this.omenK, t = Math.floor(now * 9), r1 = Math.abs(Math.sin(t * 12.9898) * 43758.5) % 1, r2 = Math.abs(Math.sin(t * 78.233) * 12543.1) % 1; g.save(); g.beginPath(); g.arc(S.x, S.y, S.r, 0, 6.3); g.clip();
    if (r1 < 0.25 + 0.5 * k) { g.globalAlpha = 0.5 * (0.4 + 0.6 * k); g.fillStyle = '#ff5c4d'; const a = r2 * 0.7 - 0.35 - Math.PI / 2, d = S.r * (1.05 - 0.4 * k); g.beginPath(); g.ellipse(S.x + Math.cos(a) * d, S.y + Math.sin(a) * d, S.r * (0.28 + 0.34 * k), S.r * (0.12 + 0.14 * k), a + 1.57, 0, 6.3); g.fill(); }
    g.globalAlpha = 0.35 * k; g.fillStyle = '#fff6e6'; for (let i = 0; i < 5; i++) { const y = ((r1 * 7 + i * 0.37 + r2) % 1) * 2 - 1; g.fillRect(S.x - S.r, S.y + y * S.r, S.r * 2, 1.2); } g.restore();
  }
}

// ---------------------------------------------------------------- paler air behind it, and the light of its blow: two draws
const GNATS = 8, _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), RAYS = 40, WHITE = [1, 1, 1], LAMP = [0.85, 0.95, 1.1], NONE = [0, 0, 0], ALARM = [1.5, 0.42, 0.26];          // (with two of its steps gone every light on it is red)
class Looks {
  constructor() {
    const far = game.jet?.far ?? {}, quad = new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3), ix = new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1), own = { uCloudTex: { value: null }, uCloudDist: { value: null }, uVeilRes: { value: new THREE.Vector2(1, 1) }, uHaze: { value: new THREE.Vector3(0.5, 0.6, 0.7) }, uHazeB: { value: 0 }, ...far };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', quad); g.setIndex(ix);
    this.u = { ...own, uTint: { value: new THREE.Vector3(1, 1, 1) }, uThick: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) }, uFlat: { value: 0 } };
    this.air = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'pale air behind a boss', uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `uniform vec2 uSize; varying vec2 vUv; varying float vDist; void main() { vUv = position.xy; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 up = mat3(viewMatrix) * vec3(0.0, 1.0, 0.0), right = normalize(cross(up, -mv.xyz)); vDist = length(mv.xyz); mv.xyz += right * position.x * uSize.x + normalize(cross(-normalize(mv.xyz), right)) * position.y * uSize.y; gl_Position = projectionMatrix * mv; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999995); }`,
      fragmentShader: `precision highp float; uniform vec3 uTint, uHaze; uniform float uThick, uHazeB; varying vec2 vUv; varying float vDist;\n${AIR_GLSL}${FAR_PARS}\nvoid main() { float r = length(vUv), a = 1.0 - smoothstep(0.0, 1.0, r); if (a <= 0.0) discard; a = a * a * (3.0 - 2.0 * a) * uThick * (1.0 - 0.7 * cloudInFront(vDist)); gl_FragColor = vec4(uTint, a); }`, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.air.name = 'pale air behind a boss'; this.air.renderOrder = -4;
    const r = new THREE.InstancedBufferGeometry(); r.setAttribute('position', quad); r.setIndex(ix); this.a = new THREE.InstancedBufferAttribute(new Float32Array(RAYS * 4), 4).setUsage(THREE.DynamicDrawUsage); this.d = new THREE.InstancedBufferAttribute(new Float32Array(RAYS * 4), 4).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.InstancedBufferAttribute(new Float32Array(RAYS * 4), 4).setUsage(THREE.DynamicDrawUsage); r.setAttribute('aFrom', this.a); r.setAttribute('aWay', this.d); r.setAttribute('aTone', this.c); r.instanceCount = 0;
    // aFrom: where it begins, how wide; aWay: the way it goes times how long it is, how bright; aTone: its colour, and 1 for a searchlight, which opens and thins out along its way
    this.rays = new THREE.Mesh(r, new THREE.ShaderMaterial({ name: 'light of a boss', uniforms: { ...own }, transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: `attribute vec4 aFrom, aWay, aTone; varying vec2 vUv; varying float vBright, vDist; varying vec4 vTone; void main() { float k = position.y * 0.5 + 0.5; vec3 p = aFrom.xyz + aWay.xyz * k, eye = normalize(p - cameraPosition), side = normalize(cross(aWay.xyz, eye) + vec3(1e-5)); vDist = length(p - cameraPosition); vTone = aTone; p += side * position.x * max(aFrom.w * mix(1.0, 0.06 + 0.94 * k, aTone.w), vDist * 0.0011); vUv = vec2(position.x, k); vBright = aWay.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `precision highp float; varying vec2 vUv; varying float vBright, vDist; varying vec4 vTone;\n${FAR_PARS}\nvoid main() { float r = abs(vUv.x), core = exp(-r * r * 60.0), halo = pow(1.0 - r, 3.0) * 0.28, ends = smoothstep(0.0, 0.01, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y)); vec3 bolt = mix(vTone.rgb, vec3(1.0), core * 0.75) * core * 3.0 + vTone.rgb * halo, cone = vTone.rgb * pow(1.0 - r * r, 2.0) * (1.0 - vUv.y) * (1.0 - vUv.y) * (1.0 + 3.0 * exp(-vUv.y * 22.0)) * smoothstep(0.0, 0.012, vUv.y) * smoothstep(20.0, 260.0, vDist); gl_FragColor = vec4(mix(bolt, cone, vTone.w) * vBright * mix(ends, 1.0, vTone.w) * (1.0 - 0.6 * cloudInFront(vDist)), 1.0); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.rays.name = 'light of a boss'; this.rays.renderOrder = 6; // (its fighters beside it as it comes, like gnats beside a bull; they are off as the fight begins)
    this.gnats = game.combat._many(buildEnemyShape('fighter', true), GNATS); this.gnats.name = 'gnats'; this.all = [this.air, this.rays, this.gnats]; for (const m of this.all) { m.frustumCulled = false; m.visible = false; game.jet.scene.add(m); } this.rays.count = 0;
  }
  ray(i, p, d, long, wide, bright, c = WHITE, cone = 0) { if (i >= RAYS) return; this.a.setXYZW(i, p.x, p.y, p.z, wide); this.d.setXYZW(i, d.x * long, d.y * long, d.z * long, bright); this.c.setXYZW(i, c[0], c[1], c[2], cone); }
  lay(St, camera) {
    const F = St.F, T = St.T, h = T.half, cam = camera.position, d = F.pos.distanceTo(cam), u = this.u, hz = u.uHaze.value, big = Math.max(h[0], h[2]), m = this.air;
    // behind it, whichever way one looks, and wider than it: from some two kilometres on (nearer it is the sky itself that is behind it)
    const k = smooth(1400, 5000, d) * (F.phase === 'falling' ? 0.5 : 1); m.visible = k > 0.01 && !T.lesser && !F.giant; if (m.visible) { _a.subVectors(F.pos, cam).normalize(); m.position.copy(F.pos).addScaledVector(_a, big * 1.2); u.uSize.value.set(big * 3.1 + 0.05 * d, h[1] * 4.2 + big * 0.5 + 0.03 * d); const t = T.tint, storm = game.scenery?.sky === 'storm'; if (storm && (this.boltT = (this.boltT ?? 5) - (this.dt ?? 0.016)) <= 0) { this.boltT = 7 + Math.random() * 7; this.flash = 1; game.sound?.play?.('thunderFar', { gain: 0.6 }); } this.flash = Math.max(0, (this.flash ?? 0) - (this.dt ?? 0.016) * 1.5); const fl = this.flash > 0 ? this.flash * this.flash * (0.55 + 0.45 * Math.sin(this.flash * 41)) : 0, r = hz.x ?? hz.r ?? 0.5, g = hz.y ?? hz.g ?? 0.5, b = hz.z ?? hz.b ?? 0.5, l = T.glow ?? NONE; u.uTint.value.set((r * t[0] + l[0]) * (1 + 2.6 * fl), (g * t[1] + l[1]) * (1 + 2.8 * fl), (b * t[2] + l[2]) * (1 + 3.2 * fl)); u.uThick.value = (T.thick ?? 0.62) * k * (St.film ? 0.45 : 1); }
    const G = this.gnats; G.count = 0; if (St.flee < 6 && F.up) {
      if (!St.film && (F.hot || F.dist < 3000 || St.age > 20)) St.flee += this.dt; const k = St.flee, away = 90 * k + 55 * k * k, c = Math.cos(F.heading), s = Math.sin(F.heading), C = game.combat;
      for (let i = 0; i < GNATS; i++) { const e = i % 2 ? 1 : -1, r = i >> 1, x = e * (h[0] * 0.55 + 70 + 34 * r + away * 0.45), y = h[1] * 0.25 + 9 * r + 5 * Math.sin(St.age * 0.9 + i * 1.7) + away * 0.35, z = -h[2] * 0.80 + 46 * r + 6 * Math.sin(St.age * 0.7 + i) - away; _a.set(F.pos.x + x * c + z * s, F.pos.y + y, F.pos.z - x * s + z * c); _e.set(0.1 * Math.min(1, k), F.heading - e * 0.35 * Math.min(1, k), -e * (0.05 * Math.sin(St.age + i) + 0.9 * Math.min(1, k)), 'YXZ'); G.setMatrixAt(G.count++, _m.compose(_a, _q.setFromEuler(_e), _one)); G.instanceColor?.array.fill(0.8, i * 3, i * 3 + 3); }
      G.instanceMatrix.needsUpdate = true; if (G.instanceColor) G.instanceColor.needsUpdate = true; void C;
    } G.visible = G.count > 0;
    let n = 0; const b = St.b, R = this.rays;
    // its searchlights: they sweep the sky and the sea under it, slowly, each its own way; two of them look for him when he is near
    const B = F.S.beams, now = St.age; if (B && F.up && F.lit > 0.3 && d < 16000) for (let i = 0; i < B.length; i++) {
      const q = B[i], P = game.combat.player.pos, h = F.heading + (i % 2 ? 1 : -1) * (0.9 + 0.8 * Math.sin(now * 0.19 + i * 1.9)), v = -0.30 + 0.26 * Math.sin(now * 0.23 + i * 2.7); F.world(q, _a, 0); _b.set(-Math.sin(h) * Math.cos(v), Math.sin(v), -Math.cos(h) * Math.cos(v));
      if (i < 2 && F.dist < 5200 && F.hot) { _c.subVectors(P, _a).normalize(); _c.x += 0.09 * Math.sin(now * 0.9 + i); _c.y += 0.07 * Math.sin(now * 0.7 + i * 2); _b.lerp(_c.normalize(), 0.92).normalize(); }
      const face = Math.max(0, _c.subVectors(cam, _a).normalize().dot(_b)); this.ray(n++, _a, _b, T.beam ?? 2400, 88, (0.13 + 0.42 * face ** 24) * F.lit * (T.beamK ?? 1), St.now > 1 ? ALARM : T.lamp ?? LAMP, 1);
    }
    if (b) {
      const col = b.B.colour;
      if (b.B.kind === 'line') { const q = b.t / b.wait, flick = 0.8 + 0.2 * Math.sin(b.t * 71); if (b.B.awe && b.stage === 'gather') this.ray(n++, b.from, b.dir, 5200, 520 * (1 - 0.72 * smooth(0, 0.8, q)), 0.32 + 1.5 * q * q, col, 1); if (b.stage === 'gather') { this.ray(n++, b.from, b.dir, 9000, 4 + 5 * q, (0.10 + 0.5 * q * q) * (b.fixed ? 2.2 : 1) * flick, col); } else { const e = Math.max(0, 1 - b.t / 1.3); this.ray(n++, b.from, b.dir, 16000, 120 * (0.35 + 0.65 * e), 5.5 * (b.B.soft ?? 1) * e * e * flick, col); this.ray(n++, b.from, b.dir, 16000, 420 * e + 5, 0.9 * (b.B.soft ?? 1) * e * e, col); } }
      else if (b.stage === 'fire' && b.B.kind === 'side') {
        const L = h[2] * 0.9, s = Math.sin(F.heading), c = Math.cos(F.heading); for (let i = 0; i < 30; i++) {          // (each shell a streak that leaves the keel as the sweep comes by)
          const u0 = -1 + 2 * (i + 0.5) / 30, t = b.t - (u0 + 1.05) / 2.1 * 4; if (t < 0 || t > 2.6) continue; const w = u0 * 0.95, e = ((i * 7919) % 13 / 13 - 0.5) * 0.16; _b.set(c * b.side * Math.cos(w) + s * Math.sin(w), e, -s * b.side * Math.cos(w) + c * Math.sin(w)).normalize(); F.pos.y; _a.set(F.pos.x + s * u0 * L, F.pos.y + b.B.from[1], F.pos.z + c * u0 * L).addScaledVector(_b, 40 + t * 1500); this.ray(n++, _a, _b, 420, 16 + 7 * t, 5.5 * (1 - t / 2.6) ** 1.4, col); }
      }
    }
    if (F.streaks) n = F.streaks(this, n);
    R.count = n; R.visible = n > 0; R.geometry.instanceCount = n; if (n) this.a.needsUpdate = this.d.needsUpdate = this.c.needsUpdate = true;
  }
}

export const stage = game.boss ??= new Stage();
on('tick', (dt, input) => { stage.held = !!input?.targetHold; stage.tick(dt); });
on('camera', (camera, dt) => stage.camera(camera, dt));
on('hud', (hud, camera, now) => stage.hud(hud, camera, now));
on('ahead', () => { if (!stage.look && game.jet?.scene) stage.look = new Looks(); });          // (its two shaders behind the title, not in the first frame of a boss)
on('end', () => { stage.clear(); });
on('mission:start', () => { stage.clear(); });
on('pause', on => { const el = stage.el; if (stage.film && el) el.hidden = !!on; });
if (typeof document !== 'undefined') for (const e of ['pointerdown', 'keydown']) globalThis.addEventListener?.(e, () => stage.skip(), { passive: true });
