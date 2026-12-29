// The one thing an aircraft can do that no other can: its trait. This is the frame that all of them stand in; what one does is a file of its own in src/traits/, fetched only when an aircraft that has it is chosen.
//
// An aircraft says so in its own file (src/airframe-<id>.js):   trait: { id: 'still', word: 'Still', say: 'Hold: the world goes slow, your hands do not.', how: 'hold', lasts: 3.5, back: 14, hard: { back: 18 } }
// The file of what it does has the aircraft's own id, src/traits/<id>.js (and stands in FROM, below), and brings the numbers with it:   export const numbers = { lasts: 3, back: 18, easy: { back: 14 }, hard: { back: 24 } }
//   word   what the button and the readout say, nine letters at most
//   say    one line that a boy understands: the hangar's, and the hint of the first flight
//   how    'press' (a press sets it going; it runs its time), 'hold' (as long as it is held and there is some left) or 'self' (it works by itself: no button)
//   tip    (in the numbers of its own file) what the first two flights in it are told at the top of the picture: 34 letters at the most, or it runs into the readouts
//   lasts  s it works (0: it is done in the moment of the press)          back   s until it is ready again, from when it stopped (for 'hold': from empty to full)
//   whole  1 (in the numbers, for 'hold'): it can be begun only when it is full, holding it costs nothing, and what comes of it comes as it is let go: the file's stop() sees to that, and calls T.spend()
//   store  how many presses it can keep (left out, 1: each comes back in `back`)          easy, normal, hard   any of the numbers, for that level (left out: `back` a fifth shorter on Easy, a quarter longer on Hard)
// and whatever numbers the trait's own file asks for with T.num(name, fallback).
//
// The button: a click of the right stick alone, X, or the round button over Flare, which is there only in an aircraft whose trait has one. (Both sticks together still drop flares; the view is on the D-pad, up.)
// With such an aircraft X is the trait's, and J drops flares, as it does in every aircraft.
//
// A trait's file:   export default T => ({ ...any of these })
//   build()            its shapes, once, before a flight (never in one): T.scene.add(mesh), hidden          gone()   take them out again: another aircraft was chosen
//   begin()            a flight begins, or begins again          end()   it is over: leave nothing behind
//   press()            false: there was nothing for it to do, and nothing is spent (say why with T.said)          release()   the button was let go
//   tick(dt, on)       every step of the fight, on: is it at work          stop(why)   its time is up ('time'), T.finish() was called ('done'), it was let go ('let go'), or it had to ('down', 'landing', 'end')
//   kill(e, how, far)  he has brought one down          struck(damage)   he was hit          launched(m)   somebody let a missile go
//   worth(e, how)      how many times as hard his hit on that one is, 1 as ever (how: 'gun', 'missile', ...)
//   sees  unseen  reach  quick    (getters) his locks see through cloud and leaves; nobody can lock on to him; how much further, and how much sooner, his own do
//   closer  big        (getters) through what he looks now they are so many times nearer, and drawn so much larger
//   shift(v)           the world came round: move whatever places are kept          glow(S, cam, now)   lights and smoke, into the fight's own sprites (no draw of its own)          hud(hud, camera)   marks on the display
//   camera(camera, on) the camera is placed: move it or look closer (`zoom`)
//   drain              (a getter) 0 to 1: the colour goes out of the picture
//   slow               (a getter) how fast time goes, 1 as ever          fill   (a getter, for 'self') 0 to 1, the bar in the readouts
// T, which it is given, is this frame: T.game T.C (the fight) T.f (the flight) T.P (the player) T.num T.play T.said T.finish() T.gain(k) (some of the way back at once) T.on T.level T.emit
//
// It stands aside where the game teaches or measures the aircraft itself (flight school, the proving courses), while the take-off film, a landing or a boss's entrance runs, and while he is down. Nothing of it runs in a replay:
// there are no ticks there, and `end` has cleaned up. News: 'trait' (id, 'on' | 'off' | 'ready' | 'none', why).
import { airframeById } from './airframes.js';
import { again } from './again.js';
import { SFX } from './sounds.js';

// (each written out: whatever packs the game into a few files has to see them)
const FROM = {
  ts19: () => import('./traits/ts19.js'), cl29: () => import('./traits/cl29.js'), td28: () => import('./traits/td28.js'),
  hl12: () => import('./traits/hl12.js'), or66: () => import('./traits/or66.js'), lv94: () => import('./traits/lv94.js'),
  wr35: () => import('./traits/wr35.js'), ft83: () => import('./traits/ft83.js'), br83: () => import('./traits/br83.js'),
  eb70: () => import('./traits/eb70.js'), sk62: () => import('./traits/sk62.js'), th92: () => import('./traits/th92.js'),
  mw46: () => import('./traits/mw46.js'), ag83: () => import('./traits/ag83.js'), pr87: () => import('./traits/pr87.js'),
  lf66: () => import('./traits/lf66.js'), jk17: () => import('./traits/jk17.js'), el64: () => import('./traits/el64.js'),
  bk61: () => import('./traits/bk61.js'), cg66: () => import('./traits/cg66.js'), sq64: () => import('./traits/sq64.js'),
  hr61: () => import('./traits/hr61.js'), ms87: () => import('./traits/ms87.js'), qt90: () => import('./traits/qt90.js'),
};
export const TRAIT_IDS = Object.keys(FROM);
const got = new Map(), asked = new Map(), later = ms => new Promise(r => setTimeout(r, ms));
export function wantTrait(id) {
  if (!FROM[id]) return Promise.resolve(null);
  if (!asked.has(id)) asked.set(id, (async () => {
    for (let n = 0; n < 4 && !got.has(id); n++) try { got.set(id, await (n ? again(`traits/${id}.js`, n) : FROM[id]())); } catch (e) { console.warn('trait', id, e); await later(600 * 3 ** n); }
    if (!got.has(id)) asked.delete(id);          // (no signal: asked for again with the next flight)
    return got.get(id) ?? null;
  })());
  return asked.get(id);
}
// (for the tests: a trait that is no file)
export const giveTrait = (id, make, numbers) => { FROM[id] ??= () => Promise.resolve(got.get(id)); got.set(id, { default: make, numbers }); };

const NOT_IN = new Set(['school', 'proving']);          // (kinds of flying it stands aside in)
const LEVEL_BACK = { easy: 0.8, normal: 1, hard: 1.25 }, AGAIN = 0.25;          // (AGAIN: a held one that ran dry must have this much before it goes on again)
export const hasButton = row => !!row && row.how !== 'self';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class Traits {
  constructor(game, emit = () => {}) {
    this.game = game; this.emit = emit; this.row = null; this.kit = null; this.flying = false; this.on = false; this.left = 0; this.full = 1; this.wait = 0; this.down = false; this.dry = false; this.barred = true; this.used = 0; this.words = ''; this.wordsT = 0;
  }
  get C() { return this.game.combat; } get P() { return this.game.combat.player; } get f() { return this.game.flight; } get scene() { return this.game.jet?.scene ?? this.game.combat?.jet?.scene ?? null; }
  get level() { return this.C?.level?.id ?? 'normal'; }
  get now() { return this.C?.now ?? 0; }
  num(key, or = 0) { const r = this.row, v = r?.[this.level]?.[key] ?? r?.[key]; return Number.isFinite(v) ? v : or; }
  get name() { const w = this.row?.word ?? ''; return w[0] + w.slice(1).toLowerCase(); }          // (as it is said in a sentence)
  get lasts() { return this.num('lasts', 0); }
  get back() { const r = this.row, own = r?.[this.level]?.back; return Number.isFinite(own) ? own : this.num('back', 12) * (LEVEL_BACK[this.level] ?? 1); }
  get store() { return Math.max(1, Math.round(this.num('store', 1))); }
  play(name, opts) { return this.game.sound?.play?.(name, opts) ?? null; }
  said(text, kind = 'info') { this.C?.toast?.(text, kind); }
  warm(...names) { const A = this.game.sound; for (const n of names) { const f = SFX[n]?.files?.[0]; if (f) A?.clips?.warm?.('sfx', f); } }          // (sounds that must be there the moment they are wanted)
  // how far the aircraft's own moving parts for it are out (0 to 1: a drive on `trait`, docs/AIRCRAFT.md), and what it lends to the flying (Flight.lend)
  pose(k) { if (this.f) this.f.trait = k; }
  lend(m) { this.f?.lend?.(m); }
  // a place on the aircraft (metres, nose along -z) in the world, and the places its shape names for the trait (anchors.trait), or `or`
  // a shock wave, a ring that bends the light and is a little paler than what lies behind it: where (a place in the world), how wide now (m), how much (0 to 1). To be said again every frame; one at a time
  ring(pos, r, k) { const L = this.lens ??= { pos: { x: 0, y: 0, z: 0 }, r: 0, k: 0 }; L.pos.x = pos.x; L.pos.y = pos.y; L.pos.z = pos.z; L.r = r; L.k = k; }
  _bend(camera, k = 0) {
    const u = this.game.post?.final?.u, R = u?.uRing?.value; if (!R) return; R.w = 0; const L = this.lens; if (!L || !(k > 0.01) || !this.here || !camera?.matrixWorldInverse) return;
    camera.updateMatrixWorld?.(); const e = camera.matrixWorldInverse.elements, { x, y, z } = L.pos, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = -(e[2] * x + e[6] * y + e[10] * z + e[14]); L.k = 0; if (Z < 4) return;
    const P = camera.projectionMatrix.elements, wide = P[5] / P[0], m = Math.max(wide, 1); R.set(X * P[0] / Z * 0.5 * wide / m, Y * P[5] / Z * 0.5 / m, L.r * P[5] / Z * 0.5 / m, 0.028 * k); u.uRingAs.value.set(m / wide, m);
  }
  at(p, out) { const a = p.isVector3 ? out.copy(p) : out.set(p[0], p[1], p[2]); return a.applyQuaternion(this.f.quat).add(this.f.pos); }
  places(or) { const l = this.game.jet?.model?.anchors?.trait; return l?.length ? l : or; }
  get size() { return this.game.jet?.model?.size ?? { span: 12, length: 17 }; }
  jolt(k, ms = 120) { this.game.haptics?.pulse?.(k, k, ms); this.game.rig?.knock?.(0.02 * k); }

  // ---- which aircraft it is: its id and its `trait`, or null
  async wear(id, says) {
    const row = !says || !FROM[id] ? null : this.row?.id === id && this.said_ === says ? this.row : { id, ...says };
    this.said_ = says ?? null; if (!row) { this._take(); this.row = null; return null; }
    if (row !== this.row) { this._take(); this.row = row; } else if (this.kit) return this.kit;
    const file = got.get(id) ?? await wantTrait(id);
    if (this.row !== row || !file?.default) return null;          // (another was chosen meanwhile, or it never came)
    if (!this.kit) { Object.assign(row, file.numbers, says); this.kit = file.default(this); try { this.kit.build?.(); } catch (e) { console.error('The trait', id, e); this.kit = null; return null; } if (this.flying) this._start(); }          // (it came late: the flight has begun)
    return this.kit;
  }
  _take() { if (!this.kit) { this.row = null; return; } this._over('end'); this._call('end'); this._call('gone'); this._tidy(); this.kit = null; this.row = null; }
  // (what a trait gets wrong is its own: the flight goes on)
  _call(what, a, b, c) { const k = this.kit; if (typeof k?.[what] !== 'function') return undefined; try { return k[what](a, b, c); } catch (e) { if ((this.wrong = (this.wrong ?? 0) + 1) < 4) console.error(`The trait ${this.row?.id}, ${what}:`, e); return undefined; } }

  // ---- a flight
  begin(mode = 'free') { if (this.flying) this.end(); this.flying = true; this.barred = NOT_IN.has(mode); this.used = 0; this.wrong = 0; if (this.kit) this._start(); }
  _start() { this.on = this.down = this.dry = false; this.left = 0; this.full = 1; this.wait = 0; this.wordsT = 0; if (!this.barred) { this._call('begin'); this.emit('trait', this.row.id, 'ready'); } }
  end() { if (!this.flying) return; this._over('end'); if (!this.barred) this._call('end'); this._tidy(); this.flying = false; this.down = false; }
  _tidy() { this.pose(0); if (this.f) this.f.stand = 0; if (this.f?.lent) this.lend(null); }          // (whatever a trait forgot)
  // is there one here to be used at all, and may it be used now?
  get here() { return !!this.kit && this.flying && !this.barred; }
  get able() { const G = this.game; return this.here && !this.P.dead && !G.takeoff?.on && !G.landing?.on && !G.boss?.filming; }
  get button() { return this.here && hasButton(this.row); }
  // 0 to 1: the ring round the button and the bar in the readouts
  get fill() {
    if (!this.kit) return 0;
    if (this.row.how === 'self') return clamp(this.kit.fill ?? 1, 0, 1);
    if (this.row.how === 'hold') return this.full;
    return this.on ? clamp(this.left / Math.max(this.lasts, 0.01), 0, 1) : this.store > 1 && this.full >= 1 ? (this.full + 1e-6) / this.store : clamp(this.full, 0, 1);
  }
  // 'none' 'off' (not now) 'on' 'ready' 'back' (coming back), for the button and the readouts
  get state() { return !this.here ? 'none' : this.on ? 'on' : !this.able ? 'off' : this.row.how === 'self' ? this.kit.state ?? 'ready' : this.row.how === 'hold' ? (this.full >= this.least ? 'ready' : 'back') : this.full >= 1 ? 'ready' : 'back'; }
  get slow() { const s = this.on || this.kit?.slowing ? this.kit?.slow : 1; return s > 0 ? s : 1; }

  // how far the colour goes out of the picture and its edges darken (0 to 1: the last pass's own `uStrain`), for a trait that says so with a getter `drain`
  get hides() { return !!(this.here && this.kit?.hides); }          // (his own aircraft is not drawn: FADE)
  get drain() { return this.kit && this.flying ? this.kit.drain ?? 0 : 0; }

  press() {
    if (!this.button || this.down) return false;
    this.down = true;
    if (!this.able) return false;
    if (this.row.how === 'press' && this.on) { this._call('again'); return false; }          // (pressed while it works: a trait may make something of it)
    if (this.state !== 'ready') { this.game.sound?.click?.(); if (this.now >= this.wordsT) { this.wordsT = this.now + 1.2; this.said(`${this.name}: ${Math.max(1, Math.ceil(this.secs))} s`); } return false; }
    if (this._call('press') === false) return false;
    this.used++; this.dry = false;
    if (this.row.how === 'press') { this.full = Math.max(0, this.full - 1); if (this.lasts <= 0) { this.emit('trait', this.row.id, 'on'); this.emit('trait', this.row.id, 'off', 'done'); return true; } this.left = this.lasts; }
    else this.left = 0;
    this.on = true; this.emit('trait', this.row.id, 'on');
    return true;
  }
  release() { if (!this.down) return; this.down = false; this._call('release'); if (this.on && this.row?.how === 'hold') this._over('let go'); }
  get least() { return this.row?.whole ? 1 : this.dry ? AGAIN : 0.04; }
  spend(k = 1) { this.full = Math.max(0, this.full - k); }
  // seconds until it is ready
  get secs() { const want = this.row?.how === 'hold' ? this.least : 1; return Math.max(0, (want - this.full) * this.back); }
  finish() { this._over('done'); }
  gain(k) { this.full = Math.min(this.row?.how === 'press' ? this.store : 1, this.full + k); }
  _over(why) { if (!this.on) return; this.on = false; this._call('stop', why); this.left = 0; this.emit('trait', this.row?.id, 'off', why); }
  // something that ends it whatever it was doing: he is down, he lands, a film
  halt(why) { this.down = false; this._over(why); }

  // dt: the fight's own time (what is slowed is slow here too)
  tick(dt) {
    if (!this.here) return;
    const f = this.f, was = this.state; if (f?.shift?.lengthSq?.() > 0) this._call('shift', f.shift);
    if (this.on && !this.able) this._over(this.P.dead ? 'down' : 'film');
    const h = this.row.how, real = dt / this.slow;          // (his own time: a trait that slows the world is not longer for it)
    if (this.on && h === 'press') { this.left -= real; if (this.left <= 0) this._over('time'); }
    else if (this.on && h === 'hold' && this.row.whole) { this.left += real; if (this.left >= this.lasts) this._over('time'); }
    else if (this.on && h === 'hold') { this.full = Math.max(0, this.full - real / Math.max(this.lasts, 0.05)); if (this.full <= 0) { this.dry = true; this._over('time'); } }
    else if (h !== 'self') { const most = h === 'press' ? this.store : 1, n = Math.floor(this.full + 1e-9); if (this.full < most) this.full = Math.min(most, this.full + dt / Math.max(this.back, 0.1)); if (h === 'press' && Math.floor(this.full + 1e-9) > n) this.emit('trait', this.row.id, 'ready'); }
    this._call('tick', dt, this.on);
    if (h === 'hold' && was !== 'ready' && this.state === 'ready' && was !== 'on') this.emit('trait', this.row.id, 'ready');
  }
}

// ---- joined to the game (the arsenal calls it, once): the buttons, the readout, the hint of the first flight, and when to clean up.
export function installTraits(game, on, emit) {
  const T = game.traits = new Traits(game, emit), { controls, store } = game, doc = globalThis.document, $ = id => doc?.getElementById?.(id) ?? null;
  const plane = () => { const p = game.progress; return p?.flying ?? airframeById(p?.record?.selected?.jet); };
  const fit = () => { const a = plane(); T.wear(a?.id, a?.trait).catch(e => console.error('No trait:', e)); };
  if (game.combat) game.combat.trait = { glow: (S, cam, now) => { if (T.here) T._call('glow', S, cam, now); }, get sees() { return T.here && !!T.kit.sees; }, get unseen() { return T.here && !!T.kit.unseen; }, get reach() { return T.here ? T.kit.reach ?? 1 : 1; }, get quick() { return T.here ? T.kit.quick ?? 1 : 1; }, get closer() { return T.here ? T.kit.closer ?? 1 : 1; }, get big() { return T.here ? T.kit.big ?? 1 : 1; }, worth: (e, how) => (T.here && T.kit.worth ? T._call('worth', e, how) ?? 1 : 1) };
  // the round button over Flare, and the line in the readouts
  const flare = $('flare'), real = typeof doc?.createElement === 'function' && typeof flare?.after === 'function', btn = real ? doc.createElement('button') : null, line = real && $('s-sp')?.after ? doc.createElement('span') : null;
  if (btn) {
    btn.id = 'trait'; btn.hidden = true; btn.innerHTML = '<span></span><b></b>'; flare.after(btn);
    controls?.held?.(btn, 'trait');
  }
  if (line) { line.id = 's-tr'; line.hidden = true; line.innerHTML = '<span></span> <b></b><i class="rail"></i>'; $('s-sp').after(line); }
  const el = { word: btn?.firstChild, note: btn?.lastChild, name: line?.firstChild, says: line?.querySelector?.('b'), rail: line?.querySelector?.('i') }, shown = { id: null, state: '', fill: -1, n: -1, button: null };
  const NOTE = { ready: 'Ready',  on: 'On', off: '\u2013' };
  function refresh() {
    const here = T.here, id = here ? T.row.id : '', b = T.button;
    if (shown.button !== b) { shown.button = b; if (btn) btn.hidden = !b; doc?.body?.classList?.toggle?.('has-trait', b); if (controls) controls.trait = b; }
    if (shown.id !== id) { shown.id = id; shown.state = ''; shown.fill = -1; if (line) line.hidden = !here; if (here) { if (el.word) el.word.textContent = T.name; if (el.name) el.name.textContent = T.name; btn?.setAttribute?.('aria-label', `${T.name}: ${T.row.say}`); } }
    if (!here) return;
    const s = T.state, fill = Math.round(T.fill * 24) / 24, n = s === 'back' ? Math.ceil(T.secs) : T.row.how === 'press' && T.store > 1 ? Math.floor(T.full + 1e-6) : -1;
    if (shown.fill !== fill) { shown.fill = fill; el.rail?.style?.setProperty?.('--f', fill); btn?.style?.setProperty?.('--f', fill); }
    if (shown.state !== s || shown.n !== n) { shown.state = s; shown.n = n; const t = T.kit.note ?? (s === 'back' ? `${n} s` : n >= 0 ? String(n) : NOTE[s] ?? ''); if (el.says) el.says.textContent = t; if (el.note) el.note.textContent = t; if (btn) btn.dataset.state = s; if (line) line.dataset.state = s; }
    else if (T.kit.note !== undefined && T.kit.note !== shown.note) { shown.note = T.kit.note; if (el.says) el.says.textContent = shown.note; if (el.note) el.note.textContent = shown.note; }
  }
  if (controls?.on) controls.on.trait = down => { if (down === false) T.release(); else T.press(); refresh(); };
  // the hint of an aircraft's first two flights: what it does, and then with what
  let hint = 0, told = ''; try { told = store?.get?.('trait-told', '') ?? ''; } catch (e) { /* private mode */ }
  const how = () => (controls?.pad ? 'click the right stick' : doc?.body && globalThis.matchMedia?.('(pointer:coarse)')?.matches ? `the ${T.name} button` : 'press X');
  on('begin', opts => { T.begin(opts?.mode ?? 'free'); hint = 0; fit(); refresh(); });
  on('tick', dt => {
    T.tick(dt); refresh();
    if (!T.here || T.barred) return;
    const id = `${game.progress?.flying?.id ?? ''};`; if (hint < 0 || (hint === 0 && told.split(id).length > 2)) return;
    hint += dt / T.slow;
    if (hint >= 5 && hint - dt / T.slow < 5) game.toast?.(T.row.tip ?? T.row.say, 'info');
    if (hint >= 10) { if (T.button) game.toast?.(`${T.name}: ${how()}`, 'info'); told += id; store?.set?.('trait-told', told); hint = -1; }
  });
  on('trait', (id, what, why) => { if (what === 'ready' && T.used > 0) T.play('switch', { gain: 0.5, rate: 1.25 }); });
  on('kill', (left, how, e) => { if (T.here && how !== 'friend') T._call('kill', e, how); });
  on('hit', damage => { if (T.here) T._call('struck', damage); });
  on('launch', m => { if (T.here) T._call('launched', m); });
  on('end', () => { T.end(); T._bend(null); refresh(); });
  on('down', () => { T.halt('down'); refresh(); });
  on('respawn', () => { T.full = Math.max(T.full, 1); T.dry = false; refresh(); });          // (a new aircraft: it has all it had)
  on('landing:begin', () => { T.halt('landing'); refresh(); });
  on('pause', v => { if (v) T.release(); });
  on('progress:change', () => { if (!game.started) { fit(); refresh(); } });
  on('camera', camera => { if (T.kit?.camera) T._call('camera', camera, T.here); const k = T.lens?.k ?? 0; T._bend(camera, k); });
  on('hud', (hud, camera) => { if (T.here) T._call('hud', hud, camera); });
  on('level:change', () => { shown.state = ''; });
  if (game.progress) fit();
  return T;
}
