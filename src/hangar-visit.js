// What stands behind the title: the aircraft he flies, somewhere worth looking at, and somewhere else each time he comes
// (round 17). A visit has one sky and two or three pictures that take turns, half a minute each, with a short dip to dark
// between them: low over the sea at dusk, the deck at dawn, the apron after rain, the coast at noon.
//
// It draws nothing of its own: it is the flight's own aircraft put somewhere (as the take-off film puts it, with the same
// `keep` and `giveBack`), and the frame's own camera set down beside it. One sky a visit, because a change of sky is work:
// it is made ready a step a frame behind the title, and only then comes the first dip. Before that, and wherever a picture
// cannot be had (no ship yet, no airfield), the aircraft drifts along as it always did.
//
// main.js asks two things: `step(dt)` in place of the drift (true: the aircraft was moved here), and `leave(opts)` as a
// flight begins: everything goes back, and free flight starts where and under the sky it would have started without this.
import { Euler, Quaternion, Vector3 } from 'three';
import { game, on } from './game.js';
import { keep, giveBack, stance, lensFor } from './takeoff.js';
import { berth, launch } from './deck.js';

const DEG = Math.PI / 180, SHOW = 34, DIP = 0.9, HOLD = 0.5;      // seconds a picture stays up; seconds to go dark, and to come back; how long it stays dark (the first frames somewhere new are long ones)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));

// The visits, in turn; the second time round each begins with its second picture, and so on. `look`: how far round from the sun the camera looks, in degrees, at the start and at the end (0: into the sun);
// `nose`: where the aircraft points from there (0 flies away from us, 180 at us); `el`: how far above it the camera is; `part`: how much
// of the picture's width it fills; `far`: how many of its own lengths off the camera is.
// `isle`: along which island (Harrow, when it does not say), `out`: how far off its shore.
// `at`, `to`: a place and a compass way to look (0 along -z, growing to the right), in place of any open water with the sun where it is wanted: for what stands in one place only.
export const VISITS = [
  // (the front from the clear side, in its evening light. Low along the foot of the wall: slate cloud and rain at the left, where the words are, a rainbow, and the sunlit heads at the right; seen from a little under him, so that they are in the picture. Then along its face, level with the heads)
  { sky: 'front', shots: [
    { kind: 'sea', at: [36300, 35000], to: [106, 102], y: 130, v: 85, nose: 42, el: [-7, -9], part: 0.32, far: 2.6 },
    { kind: 'sea', at: [31500, 34600], to: [8, 14], y: 2300, v: 90, nose: -48, el: [1, 2.6], part: 0.30, far: 2.5 }] },
  { sky: 'dusk', shots: [
    { kind: 'sea', y: 120, v: 165, look: [21, 11], nose: 38, el: [4, 1.5], part: 0.34, far: 2.6 },
    { kind: 'deck', look: 62, side: [42, 32], part: 0.44, high: [1.5, 2.6] },
    { kind: 'coast', isle: 'Stonewake', y: 170, v: 150, look: 50, nose: 60, el: [2, 0.8], part: 0.29, far: 2.3 },
    { kind: 'coast', y: 230, v: 150, look: 60, nose: 62, el: [1, 3], part: 0.27, far: 2.3 }] },
  { sky: 'rainbow', shots: [
    { kind: 'apron', look: 5, along: [16, 5], part: 0.42, high: [1.2, 2] },
    { kind: 'coast', isle: 'Kiln Head', out: 2600, y: 150, v: 150, look: 141, nose: 58, el: [2, 0.8], part: 0.28, far: 2.3 },
    { kind: 'coast', y: 200, v: 150, look: 130, nose: 60, el: [2.5, 0.8], part: 0.28, far: 2.3 }] },
  { sky: 'dawn', shots: [
    { kind: 'deck', look: 70, side: [31, 43], part: 0.46, high: [2.4, 1.5] },
    { kind: 'coast', isle: 'Hoarfell', out: 3500, y: 260, v: 150, look: 110, nose: 60, el: [2.5, 1], part: 0.27, far: 2.3 },
    { kind: 'coast', y: 900, v: 170, look: 70, nose: 44, el: [1, 3], part: 0.28, far: 2.3 }] },
  { sky: 'noon', shots: [
    { kind: 'coast', isle: 'Lantern Atoll', out: 700, low: 30, y: 280, v: 130, look: 120, nose: 60, el: [8, 7], part: 0.3, far: 2.3 },
    { kind: 'apron', look: 90, along: [15, 2], part: 0.42, high: [1.4, 2.2] },
    { kind: 'coast', out: 3700, y: 170, v: 160, look: 115, nose: 64, el: [2.5, 1], part: 0.29, far: 2.3 },
    { kind: 'coast', isle: 'Hoarfell', y: 300, v: 160, look: 120, nose: 60, el: [1, 3], part: 0.27, far: 2.3 }] },
  { sky: 'mist', shots: [
    { kind: 'coast', y: 940, v: 150, look: 60, nose: 40, el: [2.5, 0.8], part: 0.28, far: 2.4 },
    { kind: 'sea', y: 1100, v: 165, look: [24, 40], nose: 140, el: [2, 4], part: 0.36, far: 2.6 }] },
  { sky: 'night', shots: [
    { kind: 'sea', y: 260, v: 160, look: [20, 9], nose: 42, el: [4, 2], part: 0.34, far: 2.6 },
    { kind: 'apron', look: 60, along: [15, 3], part: 0.42, high: [1.3, 2.1] },
    { kind: 'coast', isle: 'Hoarfell', out: 3000, y: 240, v: 150, look: 130, nose: 60, el: [1.5, 0.6], part: 0.27, far: 2.3 }] },
];

// Which way (a heading, as the flight counts them: 0 is -z, and it grows to the left) something lies in direction x, z.
export const wayOf = (x, z) => Math.atan2(-x, -z);
const way = (h, out) => { out.x = -Math.sin(h); out.z = -Math.cos(h); return out; };
// Of two headings to look along, the one whose angle from the sun is nearer to what is wanted.
export const nearer = (a, b, sunH, want) => (Math.abs(Math.abs(wrapPi(a - sunH)) - want * DEG) <= Math.abs(Math.abs(wrapPi(b - sunH)) - want * DEG) ? a : b);

// Open water: nothing over `low` metres on the way from (x, z) along heading h for `far` metres, nor 400 m either side of it.
export function clearWay(heightAt, x, z, h, far, low) {
  const dx = -Math.sin(h), dz = -Math.cos(h);
  for (let d = -400; d <= far; d += 200) for (const s of [-400, 0, 400]) if (heightAt(x + dx * d - dz * s, z + dz * d + dx * s) > low) return false;
  return true;
}
// Off the coast: from which side of the island one sees it with the sun `want` degrees off, and has room to fly along it.
export function offshore(heightAt, mid, sunH, want, nose, y, run, out = 2500, low = y > 600 ? y - 250 : 0.5) {
  let best = null, score = Infinity;
  for (let i = 0; i < 32; i++) {
    const a = i / 32 * 2 * Math.PI, dx = Math.cos(a), dz = Math.sin(a), look = wayOf(-dx, -dz), off = Math.abs(Math.abs(wrapPi(look - sunH)) - want * DEG);
    if (off >= score) continue;
    for (let r = Math.max(300, 0.5 * (mid.radius ?? 0)); r <= 9000; r += 300) {      // (not from the very middle: the atoll's is water, and he would fly round its centre)
      const x = mid.x + dx * r, z = mid.z + dz * r;      // (from the middle outward to the first open water)
      if (heightAt(x, z) > 0.3) continue;                    // (still land; the open sea is 0)
      // (he begins a third of the way back, so that the island is abeam early on and he does not only fly away from it)
      let at = null; for (const n of [nose, -nose]) { const h = look + n * DEG, bx = x + dx * out + Math.sin(h) * run * 0.33, bz = z + dz * out + Math.cos(h) * run * 0.33; if (!at && clearWay(heightAt, bx, bz, h, run, low)) at = { x: bx, z: bz, look, nose: n, r }; }
      if (at) { best = at; score = off + r / 60000; break; }
    }
  }
  return best;
}

// Where that is, under his nameplate: "Off Stonewake, dusk".
const WHEN = { dusk: 'dusk', rainbow: 'after the rain', dawn: 'dawn', noon: 'midday', mist: 'morning mist', night: 'night', front: 'before the storm' };
export const placeOf = (s, sky) => `${{ sea: 'Open sea', deck: 'Aboard the Morrow', apron: 'Harrow airfield' }[s.kind] ?? `${s.y > 600 ? 'High over' : 'Off'} ${s.isle ?? 'Harrow'}`}, ${WHEN[sky] ?? sky}`;
// `up()`: is something else standing where the title was (the hangar)? `veil`: the black sheet of the dips; `place`: where the place's name is put.
export function installVisit({ up = () => false, veil = null, place = null } = {}) {
  const P = game.params, asked = P?.get?.('visit'), store = game.store;
  if (asked === '0' || P?.has?.('still') || (asked == null && globalThis.navigator?.webdriver)) return null;      // (a test that drives the page has the old, quiet title unless it asks)
  const cam = { a: { x: 0, z: 0 }, x: 0, y: 0, z: 0 };
  let n = 0; try { n = Math.max(0, Math.floor(+store?.get?.('visits', '0') || 0)); store?.set?.('visits', String(n + 1)); } catch { /* the same one each time, then */ }
  if (asked != null && Number.isFinite(+asked)) n = Math.max(0, +asked - 1);
  // (the front is the title's own: every other time it is there, and the others take turns in between)
  const turn = asked != null ? n : n % 2 ? 1 + (n >> 1) % (VISITS.length - 1) + VISITS.length * Math.floor((n >> 1) / (VISITS.length - 1)) : VISITS.length * (n >> 1);
  let visit = VISITS[turn % VISITS.length], shot = Math.floor(turn / VISITS.length) % visit.shots.length - 1, now = null, kept = null, t = 0, dark = 1, phase = 'wait', wait = 0, moved = false, mySky = null, ship = false, berthed = null;
  const S = () => game.scenery, F = () => game.flight, model = () => game.jet?.model;
  const sunWay = () => { const d = game.atmo?.sunDir; return d ? wayOf(d.x, d.z) : 0; };
  const sizeOf = () => { const s = model()?.size; return { span: s?.span > 1 ? s.span : 11, length: s?.length > 1 ? s.length : 16, folds: s?.folds }; };
  const legs = () => stance(model()?.anchors?.gear);

  // ---- the pictures: each gives { x, y, z, heading, ... } to begin from, or null when it cannot be had
  const flying = (s, x, z, look, nose) => ({ s, x, y: s.y, z, look, h: look + nose * DEG, nose, v: s.v, ground: null });
  function sea(s) {
    const H = S()?.heightAt, sun = sunWay(), p = kept.pos, low = s.y > 600 ? s.y - 250 : 0.5;
    if (s.at) return { ...flying(s, s.at[0], s.at[1], -s.to[0] * DEG, -s.nose), to: (s.to[0] - s.to[1]) * DEG };
    for (const r of [0, 6000, 12000]) for (let i = 0; i < (r ? 8 : 1); i++) for (const side of [-1, 1]) {                         // (the sun on the left if it can be: his nameplate stands top right)
      const x = p.x + Math.cos(i * 0.785) * r, z = p.z + Math.sin(i * 0.785) * r, look = sun + side * s.look[0] * DEG, h = look + side * s.nose * DEG;
      if (!H || clearWay(H, x, z, h, s.v * SHOW + 1500, low)) return { ...flying(s, x, z, look, side * s.nose), to: sun + side * s.look[1] * DEG - look };
    }
    return null;
  }
  function coast(s) {
    const H = S()?.heightAt, b = S()?.base, isle = S()?.islands?.find?.(i => i.name === (s.isle ?? b?.island)) ?? b; if (!H || !isle) return null;
    const at = offshore(H, isle, sunWay(), s.look, s.nose, s.y, s.v * SHOW + 800, s.out, s.low);
    return at && { ...flying(s, at.x, at.z, at.look, at.nose), mid: isle };      // (the camera goes round him as he passes, so that the island stays behind him, a little to one side: more room ahead of him than after him)
  }
  // On the apron, clear of those that are parked there (round -80, -106 in the field's own metres), turned toward the camera, which stands with its back to the
  // sheds and looks out over the wet concrete, the runway and the sea: half the picture is sky. The vehicles' road (v -91 and v -146) goes by behind him and behind it.
  function apron(s) {
    const b = S()?.base, st = legs(); if (!b || !st) return null;
    const c = Math.cos(b.heading), q = Math.sin(b.heading), x0 = b.pos?.x ?? b.x, z0 = b.pos?.z ?? b.z, y = b.y ?? b.height ?? b.pos?.y;
    const at = (u, v, o = {}) => { o.x = x0 + u * c - v * q; o.z = z0 + u * q + v * c; return o; }, dir = (u, v) => wayOf(u * c - v * q, u * q + v * c);
    const U = -80, V = -106, me = at(U, V), a = [1, -1].map(k => dir(-k * Math.abs(s.along[0]) * 1.3, 35)), side = nearer(a[0], a[1], sunWay(), s.look) === a[0] ? 1 : -1;
    return { s, ...me, y: y + st.clear(st.sit), h: dir(-0.15 * side, -1), pitch: st.sit, ground: y, stands: true, eye: (k, o) => at(U + side * 1.3 * mix(s.along[0], s.along[1], k), V - 34, o) };
  }
  // On the Morrow's catapult, the ship lying still with the light where it is wanted: seen from the deck ahead of him, a little to port, her island behind
  function deck(s) {
    const C = game.carrier, st = legs(); if (!C?.place || !st || !game.ahead?.ready?.('ship')) return null;
    const look = sunWay() + s.look * DEG, h = look + Math.PI - 34 * DEG;                  // (he faces us, 34 degrees off)
    if (!berthed) { const at = berth(kept.pos, h, S()?.heightAt, 5000); if (!at) return null; berthed = { ...at, heading: at.heading }; }
    C.place({ x: berthed.x, z: berthed.z, heading: berthed.heading, speed: 0 }); ship = true;
    const p = launch({ ship: C, wheels: model().anchors.gear, stall: F().stallSpeed, size: model().size })?.at(0, {}); if (!p) return null;
    const ground = p.y - st.clear(p.pitch), d = Math.max(27, sizeOf().length * 0.5 + 19);
    return { s, x: p.x, y: p.y, z: p.z, h: p.heading, pitch: p.pitch, ground, stands: true, fold: p.fold ?? 0, eye: (k, o) => { const a = p.heading + mix(s.side[0], s.side[1], k) * DEG; o.x = p.x - Math.sin(a) * d; o.z = p.z - Math.cos(a) * d; return o; } };
  }
  const MAKE = { sea, coast, apron, deck };

  function cut() {                              // the next picture that can be had
    const list = visit.shots;
    if (kept === null) kept = keep(F());
    for (let i = 1; i <= list.length; i++) {
      const k = (shot + i) % list.length, s = list[k];
      let p = null; try { p = MAKE[s.kind](s); } catch (e) { console.warn('The title has no ' + s.kind, e?.message ?? e); }
      if (!p) continue;
      if (ship && s.kind !== 'deck') { game.carrier?.remove?.(); ship = false; }
      shot = k; now = p; t = 0; say(placeOf(s, visit.sky));
      const f = F(); f.shift?.set?.(0, 0, 0);
      pose(0); f.gear = p.stands ? 1 : 0; game.jet?.inputs?.gearNow?.(f.gear);
      if (game.world) game.world.reset = true;
      return true;
    }
    now = null; say(''); return false;
  }
  function pose(dt) {
    const f = F(), p = now;
    if (!p.stands) {                            // flying: a long, shallow turn toward or away from us, and the air it goes through
      const w = Math.sin(t * 0.11 + 0.6) * 0.011 * Math.sign(p.nose || 1);
      p.h += w * dt; p.x -= Math.sin(p.h) * p.v * dt; p.z -= Math.cos(p.h) * p.v * dt;
      f.pos.set(p.x, p.y + 1.6 * Math.sin(t * 0.31) + 0.5 * Math.sin(t * 0.83), p.z);
      f.heading = p.h; f.pitch = 0.028 + 0.006 * Math.sin(t * 0.31 + 1.2); f.bank = -Math.atan(w * p.v / 9.8) + 0.012 * Math.sin(t * 0.57);
    } else { f.pos.set(p.x, p.y, p.z); f.heading = p.h; f.pitch = p.pitch; f.bank = 0; }
    f._sync?.();
    f.speed = p.stands ? 0 : p.v; f.spool = p.stands ? 0 : 0.55; f.boost = 0; f.brake = 0; f.turn = 0; f.highG = 0; f.stickX = f.stickY = f.yawIn = 0;
    f.buffet = f.strain = f.sonic = f.low = f.accel = f.gSide = 0; f.g = 1; f.supersonic = f.stalled = false; f.mach = f.speed / 340; f.fold = p.fold ?? 0; f.squat = f.bar = f.hook = 0;
    f.agl = p.stands ? f.pos.y - p.ground : p.y;
    f.shift?.set?.(0, 0, 0);
  }
  // Everything back as it was before the title borrowed it (a mission places the aircraft later, as it hears that the flight has begun).
  function giveUp() {
    if (kept) { giveBack(F(), kept); kept = null; game.jet?.inputs?.gearNow?.(F().gear ?? 0); if (game.world) game.world.reset = true; }
    if (ship) { game.carrier?.remove?.(); ship = false; }
    now = null; moved = false; say(''); shot--;         // (the same picture again when the title comes back: he had not finished looking)
    if (shot < -1) shot = -1;
  }
  const say = t => { if (place && place.textContent !== t) place.textContent = t; };
  const paint = () => { if (!veil) return; const o = dark >= 1 ? 0 : 1 - dark, h = o <= 0; if (veil.hidden !== h) veil.hidden = h; if (!h) veil.style.opacity = o.toFixed(3); };

  // the sky for this visit, made ready beforehand; the ship too, when one of its pictures is on her deck
  function order() {
    const s = S(); if (!s?.setSky) return false;
    if (s.sky !== visit.sky) s.prepareSky?.(visit.sky);
    if (visit.shots.some(x => x.kind === 'deck') && game.carrier?.ahead) game.ahead?.want?.('ship', () => game.carrier.ahead());
    return true;
  }
  order();

  function step(dt) {
    moved = false;
    if (game.started || !F()?.pos) return false;
    if (up()) { if (now) giveUp(); phase = phase === 'wait' ? 'wait' : 'cut'; dark = 1; paint(); return false; }
    dt = Math.min(dt, 0.1);
    if (phase === 'wait') {                    // (the skies are worked out one after another behind the title: skiesAsked is said when the last has been asked for)
      wait += dt;
      const ready = document.body?.classList?.contains?.('ready') && (S()?.sky === visit.sky || game.skiesAsked || wait > 14);
      if (wait < 2.2 || !ready) return false;
      phase = 'out';
    }
    if (phase === 'out') { dark -= dt / DIP; if (dark <= 0) { dark = 0; phase = 'cut'; } }
    else if (phase === 'in' && t >= HOLD) { dark += dt / DIP; if (dark >= 1) { dark = 1; phase = 'show'; } }
    if (phase === 'cut') {
      const s = S(); if (s?.setSky && s.sky !== visit.sky) { s.setSky(visit.sky); }
      mySky = visit.sky;
      if (!cut()) { phase = 'off'; dark = 1; paint(); return false; }
      phase = dark >= 1 ? 'show' : 'in';
      paint(); moved = true; return true;
    }
    if (!now) return false;
    if (ship && (!game.carrier?.on || Math.abs(game.carrier.pos.x - berthed.x) + Math.abs(game.carrier.pos.z - berthed.z) > 1)) { ship = false; phase = 'cut'; return step(0.001); }      // (a mission that had her out has put her away, or a replay moved her)
    t += dt; pose(dt); moved = true;
    if (phase === 'show' && t > SHOW - DIP && visit.shots.length > 1) phase = 'out';
    paint();
    return true;
  }

  // Where the aircraft stands in the picture of the title and of the main menu (round 27: the title's words lay right across it, and the menu's rows over its nose): whole, in the room the words leave free, and as
  // large as that room lets it be. The room is read from the page when the page or the screen changes; from the one page to the other the camera goes there in half a second.
  const room = { x: 0.5, y: 0.5, w: 0.9, h: 0.6, key: '' }, to = { x: 0, y: 0, half: 0 }, at = { x: 0, y: 0, half: 0, key: '' }, D = globalThis.document, HULL = [[0, 0, -0.5], [0, 0, 0.5], [-0.5, 0, 0.17], [0.5, 0, 0.17], [-0.28, 0, 0.5], [0.28, 0, 0.5], [0, 0.16, 0.36], [0.16, 0.16, 0.42], [-0.16, 0.16, 0.42]];
  let looks = 0; const boxOf = q => { const r = D?.querySelector?.(q)?.getBoundingClientRect?.(); return r && r.height > 0 ? r : null; };
  function roomOf() {
    const front = D?.getElementById?.('front'), start = D?.getElementById?.('start'), page = front && !front.hidden && !front.classList?.contains?.('leaving') ? 'front' : start && !start.hidden ? 'start' : null; if (!page || !D.body?.classList?.contains?.('wayin')) return null;
    const W = globalThis.innerWidth || 1, H = globalThis.innerHeight || 1, key = `${page} ${W} ${H}`; if (key === room.key && ++looks % 40) return room;          // (now and then all the same: a row more, or the letters that have come)
    const wide = W > H, name = boxOf(page === 'front' ? '#front .mark' : '#start .go'), side = page === 'start' ? boxOf('#start .quiet') : null; if (!name) return null;
    const x0 = page === 'start' && wide ? name.right + 10 : W * (wide ? 0.08 : 0.03), x1 = page === 'start' && wide ? W - 8 : W - x0, y0 = page === 'front' ? H * (wide ? 0.03 : 0.12) : Math.min(H * 0.42, (boxOf('#flown')?.bottom ?? H * 0.2) + (wide ? 2 : 10)), y1 = page === 'start' && wide ? (side?.top ?? H * 0.86) - 6 : name.top - (wide ? 9 : 18);
    if (!(x1 - x0 > 60 && y1 - y0 > 40)) return null; room.x = (x0 + x1) / 2 / W; room.y = (y0 + y1) / 2 / H; room.w = (x1 - x0) / W; room.h = (y1 - y0) / H; room.key = key; return room;
  }
  const v3 = new Vector3(), q4 = new Quaternion(), euler = new Euler();
  function seat(camera, dt, shot) {
    const f = F(), r = f?.pos && camera.quaternion?.multiply && !game.started && !game.hangar?.isOpen ? roomOf() : null; if (!r) { at.key = ''; return; }
    const s = sizeOf(), th = Math.tan(camera.fov * DEG / 2), asp = camera.aspect || 1.8; camera.up.set(0, 1, 0); camera.lookAt(f.pos.x, f.pos.y, f.pos.z); q4.copy(camera.quaternion).invert();
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const h of HULL) { v3.set(h[0] * s.span, h[1] * s.length, h[2] * s.length).applyQuaternion(f.quat).add(f.pos).sub(camera.position).applyQuaternion(q4); const z = Math.max(1, -v3.z), x = v3.x / z, y = v3.y / z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    // (half the picture's height a metre out: as the room asks for; a place on the ground or on the deck keeps the lens it has if he fits in with that, for there the place is half of the picture)
    const fit = Math.max((x1 - x0) / (2 * asp * r.w * 0.94), (y1 - y0) / (2 * r.h * 0.88)), half = clamp(shot?.stands ? Math.max(th, fit) : fit, 0.05, 0.8);
    to.half = half; to.x = (x0 + x1) / 2 - (r.x - 0.5) * 2 * half * asp; to.y = (y0 + y1) / 2 - (0.5 - r.y) * 2 * half;
    const k = at.key === '' || at.shot !== (shot ?? null) || !(dt > 0) ? 1 : 1 - Math.exp(-dt * 7); at.half += (to.half - at.half) * k; at.x += (to.x - at.x) * k; at.y += (to.y - at.y) * k; at.key = r.key; at.shot = shot ?? null;
    camera.quaternion.multiply(q4.setFromEuler(euler.set(Math.atan(at.y), -Math.atan(at.x), 0, 'YXZ'))); camera.fov = 2 * Math.atan(at.half) / DEG; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }

  // the camera, set down after the game's own has been placed (`'camera'` news)
  on('camera', (camera, dt) => {
    if (!moved || !now || game.started) { if (veil && !veil.hidden) veil.hidden = true; if (!game.started && game.rig?.mode === 'orbit') seat(camera, dt, null); return; }      // (a replay seen from the title, say: the picture is not this one's)
    moved = false;
    const f = F(), p = now, s = p.s, k = clamp(t / SHOW, 0, 1), big = p.big ??= Math.max(sizeOf().span, sizeOf().length), aspect = Math.max(0.3, camera.aspect || 1.8);
    let d;
    if (p.stands) {
      p.eye(k, cam); cam.y = p.ground + mix(s.high[0], s.high[1], k);
      d = Math.hypot(cam.x - f.pos.x, cam.z - f.pos.z);
    } else {
      const a = way(p.mid ? wayOf(p.mid.x - f.pos.x, p.mid.z - f.pos.z) + Math.sign(p.nose) * 7 * DEG : p.look + (p.to ?? 0) * k, cam.a), el = mix(s.el[0], s.el[1], k) * DEG; d = big * s.far;
      cam.x = f.pos.x - a.x * d * Math.cos(el); cam.z = f.pos.z - a.z * d * Math.cos(el); cam.y = Math.max(6, f.pos.y + d * Math.sin(el));
    }
    camera.position.set(cam.x, cam.y, cam.z); camera.up.set(0, 1, 0);
    camera.lookAt(f.pos.x, f.pos.y + (p.stands ? 0.03 * big : 0), f.pos.z);
    const fov = clamp(lensFor(big, d, s.part, Math.min(aspect, 2.2)), 9, 74);
    camera.rotateX(-0.085 * fov * DEG);         // (the name stands over it and the buttons under it: he is a little above the middle)
    camera.near = p.stands ? 0.3 : 1; camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    seat(camera, dt, p);
  });

  // another sky chosen in Settings while the title is up: the visit that has it, from its first picture
  on('sky:home', name => { if (game.started) return; const v = VISITS.find(x => x.sky === name); mySky = null; if (v) { visit = v; shot = -1; berthed = null; order(); if (phase !== 'wait') { if (now) giveUp(); phase = 'cut'; } } else { if (now) giveUp(); phase = 'off'; dark = 1; paint(); } });
  // back from a flight: straight to the next picture, no dip (the whole screen has just changed)
  on('end', () => { if (phase === 'off') return; order(); if (phase !== 'wait') phase = 'cut'; dark = 1; paint(); });

  return game.visit = {
    step,
    leave(o = {}) {
      dark = 1; paint();
      const had = !!kept; if (had) giveUp();
      // (a mission and a proving flight have put up their own sky by now; everything else flies under his own)
      const s = S(), m = o.mode ?? 'free'; if (mySky && s?.sky === mySky && s.homeSky && s.homeSky !== mySky && (m === 'free' || m === 'school')) s.setSky(s.homeSky);
      mySky = null;
    },
    // (for pictures and tests: show visit v's picture s now, `at` seconds into it)
    show(v, s = 0, at = 0) { if (visit !== VISITS[v % VISITS.length]) berthed = null; visit = VISITS[v % VISITS.length]; shot = s - 1; if (now) { giveUp(); shot = s - 1; } dark = 1; phase = 'cut'; order(); if (at) { step(0.001); for (let q = 0; q < at; q += 0.05) { t += 0.05; pose(0.05); } } return now?.s ?? null; },
    get on() { return !!now; }, get fresh() { return !!now && t === 0; }, get phase() { return phase; }, get now() { return now; }, get visit() { return visit; }, get t() { return t; },
  };
}
