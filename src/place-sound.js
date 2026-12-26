// The places of take-off and landing, as they sound close by: the airfield (its sheds, a generator, a truck, the tower's loudspeaker) and the
// ship's deck (wind over steel, the island's fans, the bow wave, the crew). `audio.js` makes one Places and calls update() every frame; it looks
// ten times a second, and only within a mile and a half of a field or a ship. Each standing sound has its own place: it is louder, clearer and
// to one side as one comes near. Its three sound nodes are made as it is first heard and let go once the place is behind.
// Every recording is looked for by name in src/sounds.js: one that is not there yet gives way to its stand-in, or to nothing (docs/SOUND.md, "Places").
import { game } from './game.js';
import { SFX } from './sounds.js';
import { HELI_AT } from './carrier-heli.js';
let CREW = {}; import('./base-crew.js').then(m => { CREW = m; }, () => {});      // (which way the vehicles drive: not waited for, or the title would wait for the whole yard)

const WORLD = 65536, near = d => d - WORLD * Math.floor((d + WORLD / 2) / WORLD), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const REACH = 2400;                 // metres from the middle of the place within which it is listened to
const GROUND = 26;                         // metres a second of the ear's own way at which a place begins to be lost in the wind (it is gone at five times that)

// Standing sounds: what, its stand-in ([name, how much of it, pitch]), where, how far off it is gone (metres), how loud, pitch.
// On the field `of` is a kind of thing in scenery.base.parts (the nearest one is heard), `up` metres above the ground; `uv` a spot in the field's own metres.
// On the ship `at` is in her own space: starboard, up, astern. `all`: everywhere on the place, from no side.
export const FIELD = [
  { name: 'fieldDay', all: true, when: 'day', gone: 1500, loud: 1 },
  { name: 'fieldDusk', all: true, when: 'night', gone: 1500, loud: 1 },
  { name: 'shedLoop', or: ['hangarLoop', 1.6, 1], of: 'hangar', up: 5, gone: 420, loud: 1 },
  { name: 'generatorLoop', of: 'hut', up: 1.5, gone: 520, loud: 1 },
  { name: 'pumpLoop', of: 'tank', up: 1.5, gone: 380, loud: 0.8 },
  { name: 'generatorLoop', uv: [71, -113], up: 1, gone: 300, loud: 0.8, rate: 1.16 },         // (the two start carts among the parked aircraft)
  { name: 'generatorLoop', uv: [-204, -130], up: 1, gone: 300, loud: 0.8, rate: 1.09 },
];
// What drives there (base-crew.js, DRIVING: the same path at the same time of the world, so the sound sits on the vehicle): what each sounds like.
const DRIVES = { bowser: ['truckLoop', 1, 0.96], pickup: ['tugLoop', 0.8, 1.12], van: ['tugLoop', 0.8, 1.22] };
export const SHIP = [
  { name: 'deckWind', or: ['coldWind', 0.36, 1.06], all: true, gone: 420, loud: 1 },
  { name: 'islandLoop', or: ['hangarLoop', 1, 0.9], at: [26, 30, 30], gone: 360, loud: 1 },
  { name: 'bowWash', or: ['sprayLoop', 0.32, 0.84], at: [0, 2, -140], gone: 420, loud: 1 },
  { name: 'tugLoop', at: [22, 20, 60], gone: 220, loud: 0.8 },
  { name: 'heliFar', at: HELI_AT, gone: 900, loud: 0.9 },
];
// Now and then, one at a time: what, its stand-in, where, how far it carries (`ref`, as in play), how loud, how often against its fellows.
export const FIELD_NOW = [
  { name: 'tannoy', of: 'tower', up: 14, ref: 420, loud: 1, share: 2 },
  { name: 'crewShout', of: 'hangar', up: 2, ref: 160, loud: 1, share: 3 },
  { name: 'toolDrop', or: ['deckClunk', 0.32, 1.45], of: 'hangar', up: 2, ref: 170, loud: 1, share: 3 },
  { name: 'truckBy', of: 'tank', up: 1, ref: 200, loud: 1, share: 2 },
  { name: 'flagRope', of: 'tower', up: 8, ref: 130, loud: 0.8, share: 2 },
  { name: 'farJet', or: ['flybyHeavy', 0.5, 0.8], far: 1500, up: 500, ref: 600, loud: 1, share: 1 },
  { name: 'gullsNear', uv: [-392, 62], up: 6, ref: 160, loud: 1, share: 1 },                  // (the flock on the grass at the sea end)
];
export const SHIP_NOW = [
  { name: 'deckTannoy', at: [26, 34, 20], ref: 260, loud: 1, share: 2 },
  { name: 'deckShout', at: [-6, 21, 10], ref: 120, loud: 1, share: 3 },
  { name: 'chainDrag', or: ['deckClunk', 0.3, 1.25], at: [20, 20, 70], ref: 120, loud: 1, share: 3 },
  { name: 'gullsNear', or: ['gulls', 1, 1], at: [-30, 30, 150], ref: 260, loud: 1, share: 1 },
];
// In a harbour town (scenery.towns) `quay` is a spot in its own metres: along the shore, and inland from the middle of the waterfront.
export const TOWN = [
  { name: 'harbourLoop', quay: [-40, -60], up: 3, gone: 1100, loud: 1 },
];
export const TOWN_NOW = [
  { name: 'buoyBell', quay: [150, -470], up: 2, ref: 420, loud: 1, share: 3 },                // (off the end of the breakwater)
  { name: 'gullsNear', or: ['gulls', 1, 1], quay: [-90, -45], up: 14, ref: 260, loud: 1, share: 2 },      // (over the fish market)
  { name: 'gullsNear', or: ['gulls', 1, 1], quay: [60, -150], up: 20, ref: 260, loud: 0.9, share: 1 },
];
const STANDS = { field: FIELD, ship: SHIP, town: TOWN };
// Whatever has words in it (and the ship's own long horn) waits until the radio is silent, or is left out: two voices at once are none.
const WAITS = { tannoy: 3, deckTannoy: 3, tannoyGo: 0.6, tannoyHome: 7, shipHorn: 7 };       // (seconds it can wait)
// What answers something that happens: [what, its stand-in, seconds after, where (as above)]. In the last: `cut`: only so many seconds of it;
// `slow`: not before the jet is down to that speed (metres a second).
export const ANSWERS = {
  town: { start: [], home: [] },             // (nobody answers there)
  field: { start: [['tannoyGo', null, 0.2, { of: 'tower', up: 14, ref: 520 }]], home: [['tannoyHome', null, 2.4, { of: 'tower', up: 14, ref: 520 }], ['crewCheer', null, 3.2, { of: 'hangar', up: 2, ref: 260, slow: 14 }]] },
  ship: {
    // (the shuttle has the nose leg: the crew call it, and two short blasts of the horn warn the deck before his burner lights, 1.15 s after it: CAT in deck.js)
    hooked: [['deckShout', null, 0.05, { at: [4, 20.5, -40], ref: 160 }], ['deckHorn', null, 0.5, { at: [26, 40, 20], ref: 260, cut: 0.34 }], ['deckHorn', null, 0.98, { at: [26, 40, 20], ref: 260, cut: 0.42 }]],
    shot: [['catSteam', null, 1.9, { at: [9, 19.5, -120], ref: 260 }], ['catTrack', null, 2.4, { at: [9, 19.5, -40], ref: 260 }]], // (the piston stops in its water, and steam comes up through the slot)
    wire: [['wireBack', ['deckClunk', 0.5, 0.8], 3.2, { at: [-8, 19.5, 84], ref: 200 }]],       // (the wire lets go and is hauled in along the deck)
    home: [['deckCheer', null, 2.2, { at: [14, 20.5, 20], ref: 220 }], ['shipHorn', null, 4.5, { at: [26, 50, 30], ref: 700 }]],
  },
};
// which name to play for one of these: its own when there is a recording of it, else the stand-in's
const real = q => (SFX[q.name] ? q.name : q.or && SFX[q.or[0]] ? q.or[0] : null);

export class Places {
  constructor(audio) {
    this.a = audio; this.here = null; this.k = 0; this.lookAt = 0; this.nextAt = 0; this.next = null; this.last = '';
    this.voices = new Map();                 // name -> { L, src } while a place is near
    this.sources = [];                       // what others have set here to be heard: from()
    this.todo = []; this.p = { x: 0, y: 0, z: 0 }; this.mid = { x: 0, y: 0, z: 0 }; this.was = { x: 0, y: 0, z: 0, at: -1 }; this.still = 0; this.filming = false; this.mine = false;
    this.rides = null; this.spot = { u: 0, v: 0, h: 0 }; this.back = null; this.hot = 0;
  }

  // For whoever builds something that hums and moves: `const s = game.sound.places.from('truckLoop', pos, { gone: 300, loud: 1, rate: 1 })`.
  // `pos` is looked at as it changes; s.loud and s.rate may be moved; s.off() when it has gone. Silent until there is a recording of that name.
  from(name, pos, o = {}) {
    const q = { name, or: o.or, pos, gone: o.gone ?? 300, loud: o.loud ?? 1, rate: o.rate ?? 1, off: () => { const i = this.sources.indexOf(q); if (i >= 0) this.sources.splice(i, 1); } };
    if (this.sources.length > 11) this.sources.shift();
    this.sources.push(q); return q;
  }

  // where one of these is, into this.p, beside the ear (the world goes round); false when there is no such thing here
  _where(q, E) {
    const p = this.p, H = this.here;
    if (q.pos) { p.x = q.pos.x; p.y = q.pos.y; p.z = q.pos.z; }
    else if (q.all) { p.x = this.mid.x; p.y = E.y; p.z = this.mid.z; }
    else if (q.far) { const a = this.a.clock * 0.7; p.x = E.x + Math.cos(a) * q.far; p.z = E.z + Math.sin(a) * q.far; p.y = this.mid.y + q.up; return true; }
    else if (q.at) {
      const e = H.ship?.body?.elements; if (!e) return false;
      const [x, y, z] = q.at; p.x = e[0] * x + e[4] * y + e[8] * z + e[12]; p.y = e[1] * x + e[5] * y + e[9] * z + e[13]; p.z = e[2] * x + e[6] * y + e[10] * z + e[14];
    } else if (q.uv) { const B = H.base; if (!B) return false; const c = Math.cos(B.heading), n = Math.sin(B.heading), [u, v] = q.uv; p.x = B.x + c * u - n * v; p.z = B.z + n * u + c * v; p.y = this.mid.y + q.up; }
    else if (q.quay) { const B = H.base; if (B?.inland == null) return false; const c = Math.sin(B.inland), n = -Math.cos(B.inland), [u, v] = q.quay; p.x = B.x + c * u - n * v; p.z = B.z + n * u + c * v; p.y = this.mid.y + q.up; }
    else {
      let best = null, d = 1e12;
      if (H.base?.parts) for (const t of H.base.parts) if (t.kind === q.of) { const dx = near(t.x - E.x), dz = near(t.z - E.z), r = dx * dx + dz * dz; if (r < d) { d = r; best = t; } }
      if (!best) return false;
      p.x = best.x; p.z = best.z; p.y = best.y - (best.h ?? 0) / 2 + q.up;
    }
    p.x = E.x + near(p.x - E.x); p.z = E.z + near(p.z - E.z);
    return true;
  }

  // Which place is near, if any: the ship before the field.
  _find(s, E) {
    const Y = game.carrier ?? s.combat?.carrier, B = s.scenery?.base, m = this.mid;
    if (Y?.on && Y.pos) { const dx = near(Y.pos.x - E.x), dz = near(Y.pos.z - E.z); if (dx * dx + dz * dz < REACH * REACH) { m.x = Y.pos.x; m.y = (Y.pos.y || 0) + 19; m.z = Y.pos.z; return this._be('ship', Y, null); } }
    if (B?.parts) { const dx = near(B.x - E.x), dz = near(B.z - E.z); if (dx * dx + dz * dz < REACH * REACH) { m.x = B.x; m.y = B.height ?? B.y ?? 0; m.z = B.z; return this._be('field', null, B); } }
    for (const T of s.scenery?.towns ?? []) { const dx = near(T.x - E.x), dz = near(T.z - E.z); if (dx * dx + dz * dz < REACH * REACH) { m.x = T.x; m.y = T.y; m.z = T.z; return this._be('town', null, T); } }
    return null;
  }
  _be(kind, ship, base) { const H = this.H ??= {}; if (H.kind !== kind) { this.nextAt = this.a.clock + 1.5; this.next = null; } H.kind = kind; H.ship = ship; H.base = base; return H; }

  // What is to be made ready while there is time (audio.js asks once a second): only what comes next. (All of a place at once would push
  // each other out of the store, src/sound-store.js; the standing sounds ask for themselves as they come within hearing.)
  wants(want, s) {
    const H = this.here; if (!H) return;
    const A = ANSWERS[H.kind], ship = H.kind === 'ship', down = (s.flight.gear ?? 0) > 0.05, soon = what => { for (const [n, or] of A[what]) { if (SFX[n]) want(n); else if (or) want(or[0]); } };
    if (s.film && game.takeoff?.on) { if (ship) { want('catapult', 'deckClunk'); soon('hooked'); soon('shot'); } else soon('start'); }
    else if (down) { soon('home'); if (ship) soon('wire'); }
    if (this.next) want(real(this.next) ?? this.next.name);
  }

  // something happened here: 'start' (the film begins), 'home' (down and stopped), 'hooked', 'shot', 'wire'
  tell(what) {
    const H = this.here ?? this.H; if (!H) return;
    for (const [name, or, after, q] of ANSWERS[H.kind]?.[what] ?? []) if (this.todo.length < 6) this.todo.push({ name, or, at: this.a.clock + after, q });
  }

  update(dt, s) {
    const a = this.a, t = a.clock;
    if (s.film && !this.filming && this.here && game.takeoff?.on) this.tell('start');
    if (this.here || this.lookAt > t - 1) this.filming = !!s.film && !!this.here;
    if (this.todo.length) for (let i = this.todo.length - 1; i >= 0; i--) if (t >= this.todo[i].at) {
      const w = this.todo[i], late = t - w.at; if (late < (WAITS[w.name] ?? 0) && a.radio.cur) continue;
      if (w.q.slow && s.flight.speed > w.q.slow) { if (late > 40) this.todo.splice(i, 1); continue; }
      this.todo.splice(i, 1); if (!(WAITS[w.name] && a.radio.cur)) this._shot({ ...w.q, name: w.name, or: w.or, loud: 1 }, 1);
    }
    if (t < this.lookAt) return;
    this.lookAt = t + 0.1;
    // (how fast the ear itself goes: a camera standing by the runway hears the field while the jet tears past it. A cut of the film is no speed)
    const E = a.ear, w = this.was, gap = t - w.at, v = gap > 0 && gap < 0.5 ? Math.hypot(E.x - w.x, E.y - w.y, E.z - w.z) / gap : 0;
    w.x = E.x; w.y = E.y; w.z = E.z; w.at = t;
    if (v < 900) this.still += (clamp(1.25 - v / (GROUND * 5), 0, 1) - this.still) * 0.25;
    const H = this.here = this._find(s, E), on = s.started && a.level.effects ? 1 : 0;
    this._echo(s, E, gap);
    if (!H && !this.sources.length) { this._leave(t); return; }
    const W = s.scenery, dark = (W?.sky === 'night' || W?.sky === 'dusk') ? 'night' : 'day', rain = clamp(W?.rain ?? 0, 0, 1), k = on * (H?.kind === 'town' ? Math.max(this.still, 0.4) : this.still) * (a.seated ? 0.7 : 1);      // (a harbour is only ever flown past: a little of it comes through the wind)
    if (H) for (const q of STANDS[H.kind]) this._stand(q, q.when && q.when !== dark ? 0 : k * (q.all && H.kind === 'field' ? 1 - 0.8 * rain : 1), E);
    if (H?.kind === 'field') this._drive(k, E);
    for (const q of this.sources) this._stand(q, k, E);
    this._leave(t);
    // now and then something happens, when one is close and slow enough to hear it
    if (H && t >= this.nextAt) {
      this.nextAt = t + 2.5 + Math.random() * 5;
      const close = k > (H.kind === 'town' ? 0.25 : 0.5) && Math.hypot(near(this.mid.x - E.x), near(this.mid.z - E.z)) < 1100 && E.y - this.mid.y < 260;
      if (close && this.next && WAITS[this.next.name] && a.radio.cur) { this.nextAt = t + 1; return; }      // (somebody is on the radio: in a moment)
      if (close && this.next) this._shot(this.next, k);
      this.next = close ? this._pick(H.kind === 'ship' ? SHIP_NOW : H.kind === 'town' ? TOWN_NOW : FIELD_NOW) : null;      // (chosen one ahead, so that it is ready)
    }
  }
  // One of them, by its share, and never the same twice running.
  _pick(list) {
    let all = 0; for (const q of list) if (q.name !== this.last && real(q)) all += q.share;
    let r = Math.random() * all;
    for (const q of list) if (q.name !== this.last && real(q) && (r -= q.share) <= 0) { this.last = q.name; return q; }
    this.last = ''; return null;
  }
  _shot(q, k) {
    const n = real(q), a = this.a; if (!n || !this.here || !this._where(q, a.ear)) return;
    const or = n === q.name ? null : q.or;
    if (a.radio.cur) k *= 0.6;                                   // (nothing out there comes between him and the radio)
    this.mine = true; const r = a.play(n, { pos: this.p, gain: (q.loud ?? 1) * k * (or ? or[1] : 1), ref: q.ref ?? 200, rate: or?.[2] ?? 1, vary: or ? 0.12 : 0.03, lag: q.cut ? 0 : undefined }); this.mine = false;
    if (q.cut && r?.gain) { const t = a.ctx.currentTime + q.cut; r.gain.gain.setTargetAtTime(0, t, 0.025); try { r.src.stop(t + 0.25); } catch (e) { /* not begun yet: it is heard whole */ } }
  }

  // The lorries and the aircraft that taxies, where they are at this moment.
  _drive(k, E) {
    const B = this.here.base, L = this.rides ??= [
      ...(CREW.pathOf ? CREW.DRIVING.filter(d => d[3] && DRIVES[d[0]]).map(([what, speed, from, corners]) => ({ name: DRIVES[what][0], gone: 240, loud: DRIVES[what][1], rate: DRIVES[what][2], pos: { x: 0, y: 0, z: 0 }, speed, from, path: CREW.pathOf(corners, 9) })) : []),
      ...(CREW.taxi ? [{ name: '', gone: 330, loud: 1, rate: 0.8, pos: { x: 0, y: 0, z: 0 }, taxi: true }] : [])];
    const c = Math.cos(B.heading), n = Math.sin(B.heading), t = game.time ?? 0, O = this.spot;
    for (const q of L) {
      if (q.taxi) { q.name = this.a.loops?.outside?.name ?? ''; CREW.taxi(t, O); } else q.path.at(q.from + q.speed * t, O);      // (it borrows the player's own engine, which is held ready anyway, at an idle's pitch)
      q.pos.x = B.x + c * O.u - n * O.v; q.pos.z = B.z + n * O.u + c * O.v; q.pos.y = this.mid.y + 1.5; this._stand(q, k * (q.taxi ? TAXI : 1), E);
    }
  }

  // The jet's own roar thrown back by the sheds: later by the way there and back (a second, from the runway), dull, from their side. It is heard
  // as the burner lights, as it goes out and as the jet goes over. Five sound nodes, there only while a hot engine is near the sheds.
  _echo(s, E, gap) {
    const a = this.a, c = a.ctx, f = s.flight, H = this.here; let X = this.back, level = 0, late = 0, side = 0;
    this.hot = Math.max(f.spool ?? f.boost ?? 0, this.hot - clamp(gap, 0, 0.5) * 0.4);
    if (H?.kind === 'field' && a.color?.all && c?.createDelay && c.createStereoPanner && !a.seated && a.level.effects && s.started && !s.dead) {
      let best = null, d = 1e12; for (const t of H.base.parts) if (t.kind === 'hangar') { const r = Math.hypot(near(t.x - f.pos.x), near(t.z - f.pos.z)); if (r < d) { d = r; best = t; } }
      if (best) {
        const x = near(best.x - E.x), z = near(best.z - E.z), y = best.y - E.y, on = Math.hypot(x, y, z), way = Math.hypot(d, best.y - f.pos.y) + on, more = way - Math.hypot(near(f.pos.x - E.x), f.pos.y - E.y, near(f.pos.z - E.z));
        late = clamp(more / 340, 0.04, 2.4); const hot = Math.max(this.hot, 0.35); level = ECHO * hot * hot * clamp(1.25 - way / 1500, 0, 1) / (1 + way / 500); side = clamp((x * E.rx + y * E.ry + z * E.rz) / Math.max(on, 14), -1, 1) * 0.8;
      }
    }
    if (!X) {
      if (level < 0.02) return;
      X = this.back = { in: a._gain(1), d: c.createDelay(2.5), cut: a._filter('lowpass', 1900, 0.4), out: a._gain(0), side: c.createStereoPanner(), late, quiet: 0 };
      X.in.channelCount = 1; X.in.channelCountMode = 'explicit'; X.d.delayTime.value = late;
      a.color.all.connect(X.in); X.in.connect(X.d); X.d.connect(X.cut); X.cut.connect(X.out); X.out.connect(X.side); X.side.connect(a.bus.engine);
    }
    const t = c.currentTime;
    if (level < 0.005) { this._still(gap); return; }
    X.quiet = 0;
    // (another camera: silent for a moment, and on from there; what glides between two places would whistle)
    if (Math.abs(late - X.late) > 0.2) { X.late = late; X.cutting = true; X.out.gain.setTargetAtTime(0, t, 0.015); return; }
    if (X.cutting) { X.cutting = false; X.d.delayTime.cancelScheduledValues(t); X.d.delayTime.setValueAtTime(late, t); } else X.d.delayTime.setTargetAtTime(late, t, 0.1);
    X.late = late; X.out.gain.setTargetAtTime(level, t, 0.06); X.side.pan.setTargetAtTime(side, t, 0.1);
  }

  // no echo any more: silent, and a second and a half later its nodes go
  _still(gap) {
    const X = this.back, a = this.a; if (!X) return; X.out.gain.setTargetAtTime(0, a.ctx.currentTime, 0.15); if ((X.quiet += gap) < 1.5) return;
    try { a.color.all.disconnect(X.in); } catch (e) { /* gone already */ }
    for (const k of ['in', 'd', 'cut', 'out', 'side']) X[k].disconnect(); this.back = null;
  }
  // behind the title, in the hangar, on the debrief: what is still sounding fades out (nobody calls update() there)
  rest() {
    if (!this.voices.size && !this.back) return; const t = this.a.clock; if (t < this.lookAt) return;
    this.lookAt = t + 0.1; this.was.at = -1; this._leave(t); this._still(0.1);
  }

  // One standing sound, looked at ten times a second.
  _stand(q, k, E) {
    const a = this.a, n = real(q); if (!n || !a.ctx) return;
    let level = 0, side = 0, cut = 16000;
    if (k > 0 && this._where(q, E)) {
      const p = this.p, dx = p.x - E.x, dy = q.all ? Math.max(0, E.y - this.mid.y - 30) : p.y - E.y, dz = p.z - E.z, d = Math.hypot(dx, dy, dz), c = clamp(1 - d / q.gone, 0, 1);
      if (q.all) level = k * clamp(1.6 - 1.6 * d / q.gone, 0, 1);
      else { level = k * c * c; side = d > 1 ? clamp((dx * E.rx + dy * E.ry + dz * E.rz) / Math.max(d, 14), -1, 1) * 0.8 : 0; cut = 900 + 13000 * c * c; }
    }
    level *= (q.loud ?? 1) * (n === q.name ? 1 : q.or[1]);
    let V = this.voices.get(q); const t = a.ctx.currentTime;
    if (!V) { if (level < 0.01) return; V = { L: this._line(n), seen: 0 }; this.voices.set(q, V); }
    V.seen = a.clock; V.L.name = n;
    if (V.L.side) { V.L.side.pan.setTargetAtTime(side, t, 0.08); V.L.dull.frequency.setTargetAtTime(cut, t, 0.12); }
    a._loop(V.L, level < 0.01 ? 0 : level, (q.rate ?? 1) * (n === q.name ? 1 : q.or[2]), t);
  }
  _line(name) {
    const a = this.a, L = { name, out: a._gain(0), cur: null, level: 0, heardAt: -9, trim: PLACE[name] ?? 1 };
    if (a.ctx.createStereoPanner) { L.dull = a._filter('lowpass', 9000, 0.5); L.side = a.ctx.createStereoPanner(); L.out.connect(L.dull); L.dull.connect(L.side); L.side.connect(a.bus.engine); } else L.out.connect(a.bus.engine);
    return L;
  }
  // What is not here any more fades, and a second and a half later its nodes are let go.
  _leave(now) {
    const a = this.a, t = a.ctx?.currentTime;
    if (this.voices.size) for (const [q, V] of this.voices) {
      if (V.seen === now) continue;
      a._loop(V.L, 0, 1, t);
      if (now - V.seen > 1.5 && !V.L.cur) { for (const n of [V.L.out, V.L.dull, V.L.side]) try { n?.disconnect(); } catch (e) { /* gone already */ } this.voices.delete(q); }
    }
  }
  // the flight is over, or another begins
  clear() { this.todo.length = 0; this.nextAt = this.a.clock + 2; this.filming = false; }
}
const ECHO = 1.2, TAXI = 0.4;                // how loud the sheds throw it back; how loud the aircraft that taxies
// the recordings against each other, as they are heard here (over the gain in sounds.js)
const PLACE = { hangarLoop: 1, coldWind: 1, sprayLoop: 1, deckWind: 0.34, islandLoop: 0.42, bowWash: 0.6, tugLoop: 0.5, truckLoop: 1, fieldDay: 0.75, fieldDusk: 1.05, shedLoop: 1.4, generatorLoop: 0.95, pumpLoop: 1.2 };
