// Fight Flight: start-up, the frame loop, and the page's buttons and readouts.
import * as THREE from 'three';
import { Atmosphere } from './atmosphere.js';
import { World } from './world.js';
import { noiseAhead } from './textures.js';
import { Post } from './post.js';
import { Flight, CameraRig, CAMERA_MODES, sizeScale, FIRST_SIZE } from './flight.js';
import { hullTop } from './weapon-data.js';
import { Sound } from './audio.js';
import { Shell, Keeping, ART, wanted } from './shell.js';
import { PadNav } from './padnav.js';
import { Haptics } from './haptics.js';
import { offlineList } from './sound-store.js';
import { game, emit, on } from './game.js';
import { Takeoff } from './takeoff.js';
import { Governor, Beat, Pacer, SHARPER, rung } from './governor.js';
import { WarmBits, shapeless } from './warm-bits.js';
import { wantBehind } from './behind.js';
import { SendAhead } from './send-ahead.js';
import { shortStep, SHORT } from './shade-shape.js';
import { shortWalk } from './walk.js';
import { Spent } from './spent.js';
import { HallOnly } from './hall-only.js';
import { fewWords } from './few-words.js';
import { keepErrors, showErrors } from './error-book.js';
import { HowItRan, showRan } from './how-it-ran.js';
import { WordNet } from './word-net.js';
import { firstCorner, installPhone } from './phone.js';

window.__main = true;                            // (the joined files are here and can be read: index.html would go to the sources otherwise)

// Everything else. It is asked for at the same moment as the scripts above (index.html lists them all, these after those), but the
// game does not wait for it to begin: the sky and the clouds are made while it comes, and boot() waits for it where the
// first of it is needed. (tools/preload.mjs and tools/join.mjs read this list: keep each one as plain as these.)
let makePhoto, makeReplay, makeKillCam, makeLanding, Controls, Jet, Combat, MSL, EMSL, PLAYER_TARGET, Hud, between, rockSoon, friendAhead, transportAhead, bringsWith, openBook, paintFor, scenery, arsenal, missions, hangar, installMenus;
let ahead = null;                                // work done a step a frame while nobody is flying (src/ahead.js)
let rock = null;                                 // what touching the gorge's walls costs (src/scrape.js)
let aimer = null;                                // the touch of help with the gun close up (src/aim.js)
const rest = Promise.all([
  import('./jet.js'), import('./combat.js'), import('./hud.js'), import('./controls.js'), import('./scenery.js'), import('./arsenal.js'),
  import('./ahead.js'), import('./scrape.js'), import('./photo.js'), import('./aim.js'),
  import('./replay.js'), import('./killcam.js'), import('./paint-own.js'), import('./landing.js'),
]).then(([j, c, h, k, s, a, w, r, p, i, e, q, o, z]) => {
  ({ Jet } = j); ({ Combat, MSL, EMSL, PLAYER_TARGET } = c); ({ Hud } = h); ({ Controls } = k); ({ friendAhead, transportAhead, bringsWith } = w); ({ between, rockSoon } = r); ({ makePhoto } = p); ({ makeReplay } = e); ({ makeKillCam } = q); ({ makeLanding } = z);
  scenery = s.install; arsenal = a.install; ({ openBook, paintFor } = o);
  ahead = new w.Ahead(); rock = new r.Scrape(); aimer = new i.Aim();
  if (!STILL) game.ahead = ahead;                  // (the test rig has no frames of its own: there everything is built when it is asked for)
});
// And what the title can stand there without for a moment: the missions and the hangar. A tap on it before they are up is kept (see boot).
// (The menus with them, since round 20: at the top of this file they brought the twenty aircraft's numbers before the first picture, 23 scripts.)
const late = Promise.all([import('./missions.js'), import('./hangar.js'), import('./menus.js')]).then(([m, g, n]) => { missions = m.install; hangar = g.install; installMenus = n.installMenus; });
late.catch(e => { window.__sources?.(e); });
// The shape of the pilot's own aircraft, and no other: the rest are fetched as they are wanted (src/aircraft/shapes.js).
const shapeSoon = import('./aircraft/shapes.js').then(m => (STILL || params.has('shapes') ? Promise.all([m.allShapes(), wantBehind('parked'), wantBehind('great')]) : m.wantShape(chosen('jet'))));      // (all of them for the test rig, which puts one on and takes its picture there and then; or ?shapes)
shapeSoon.catch(() => {});
rest.catch(() => {});                            // (one that cannot be fetched is boot()'s to tell of, when it gets there)

const params = new URLSearchParams(location.search);
const num = (k, d) => { const v = parseFloat(params.get(k)); return Number.isFinite(v) ? v : d; };      // (a mistyped option falls back to the usual value)
const STILL = params.has('still');            // test rig: draw single frames on request, no loop
const PERF = params.has('perf');              // ?perf=1: show where a frame's time goes (see tally() below)
const $ = id => document.getElementById(id);
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
const DEG = Math.PI / 180;

const store = {
  get(k, d) { try { return localStorage.getItem('sft-' + k) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('sft-' + k, v); } catch (e) { /* private mode */ } },
};

const book = keepErrors({ store, game });      // (what goes wrong on his phone, kept for him to read out: the pause menu, under "Show frame rate")
// Sound may only start from a tap, a click or a key press, so the first of any of those wakes it.
const sound = new Sound({ store });
for (const type of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(type, () => sound.unlock(), { capture: true, passive: true });
const shell = new Shell({ onChange: () => appButtons() });
const haptics = new Haptics({ store });        // controller rumble, where the browser offers it (src/haptics.js)

const ui = {
  status: $('status'), start: $('start'), fly: $('fly'), menu: $('menu'), radio: $('radio'),
  spd: $('spd'), alt: $('alt'), hdg: $('hdg'), mach: $('mach'), gee: $('gee'), fps: $('fps'), stat: $('stat'), toast: $('toast'), flash: $('flash'), missile: $('missile'),
  msl: $('s-msl'), flr: $('s-flr'), dmg: $('s-dmg'), kills: $('s-kills'), rails: [$('rail0'), $('rail1')],
  help: $('help'), perf: $('perf'), film: $('film-skip'),
};
let lost = false;                           // the graphics have been taken away (see below)
let failTimer = 0;
const fail = msg => {
  ui.status.textContent = msg; ui.status.hidden = false; ui.status.classList.add('bad');
  // once the game is up and running, a slip in one corner of it should not sit over the picture for ever
  clearTimeout(failTimer);
  if (!lost && document.body.classList.contains('ready')) failTimer = setTimeout(() => { if (!lost) ui.status.hidden = true; }, 8000);
};
// Once the game is up, a tap puts an error message away (it sits in the middle of the picture otherwise).
ui.status.addEventListener('click', () => { if (lost) location.reload(); else if (document.body.classList.contains('ready')) ui.status.hidden = true; });
addEventListener('error', e => /ResizeObserver loop/.test(e.message ?? '') || fail('Something went wrong: ' + (e.message || 'unknown error')));
addEventListener('unhandledrejection', e => fail('Something went wrong: ' + (e.reason?.message || e.reason || 'unknown error')));

const canvas = $('view');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
} catch (e) {
  fail('This needs WebGL 2 graphics, which this browser didn\'t provide.');
  throw e;
}
renderer.autoClear = false; firstCorner(renderer.getContext());
let net = game.net = new WordNet({ store, version: book.version, byHand: params.has('allwords'), note: w => book.note(w) });      // (does this phone's chip take it so? If not, all is said in full from the next start on: src/word-net.js)
net.before(renderer.getContext()); let words = null; if (!net.full) try { words = fewWords(renderer, net.lists && !params.has('manylists')); } catch (e) { console.warn('the few words', e); net.threw(e, 'start'); }
game.words = net.words = words; if (words) words.inTurns = () => [...(world?.accum?.length ? [world.accum.map(t => t.texture)] : []), ...(jet?.probeWas ? [[jet.probeRT.texture, jet.probeWas.texture]] : [])];      // (nothing said twice to the chip: src/few-words.js)
if (PERF) renderer.info.autoReset = false;      // count a whole frame's drawing, not just its last pass
renderer.toneMapping = THREE.NoToneMapping;
if (!renderer.extensions.has('EXT_color_buffer_half_float') && !renderer.extensions.has('EXT_color_buffer_float')) {
  fail('This device can\'t draw the bright-range picture this scene needs.');
}


// ---- the picture can be taken away: the phone ran short of graphics memory, or put the page aside for a while.
// Say so plainly and stop drawing. When the picture comes back the page starts again, because the sky and clouds
// are worked out on the graphics chip at start-up and went with the old picture. (Settings are kept on the device.)
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();                       // (without this the browser never hands the picture back)
  lost = true; book.graphicsGone(document.hidden);
  if (started && !paused) setPaused(true);
  fail('The picture was lost. Bringing it back…');
  // (an iPhone that took it while the page was put aside often never says that it may be had again: four seconds in front of the player's eyes are enough waiting)
  const wait = () => { if (!lost) return; if (document.hidden) { document.addEventListener('visibilitychange', () => setTimeout(wait, 1500), { once: true }); return; } startAgain(); };
  setTimeout(wait, 4000);
});
canvas.addEventListener('webglcontextrestored', () => startAgain());
function startAgain() {
  let tried = 0;
  try { tried = +sessionStorage.getItem('sft-restart') || 0; } catch (e) { /* private mode */ }
  if (Date.now() - tried < 20000) { fail('The picture was lost. Tap here to start again.'); return; }      // just tried: do not go round in circles
  try { sessionStorage.setItem('sft-restart', String(Date.now())); } catch (e) { /* private mode */ }
  location.reload();
}

const camera = new THREE.PerspectiveCamera(52, 16 / 9, 1, 45000);
let atmo, world, post, flight, rig, controls, jet, combat, hud;
// Picture: 'auto' (the governor finds what this phone can hold: src/governor.js), 'best' or 'smooth'. Until round 9 the
// game wrote 'best' down for everybody at start-up, chosen or not, so only an old 'smooth' is taken as a choice.
const QUALITIES = ['auto', 'best', 'smooth'];
let quality = params.get('q') ?? store.get('picture', store.get('quality', '') === 'smooth' ? 'smooth' : 'auto');
if (!QUALITIES.includes(quality)) quality = 'auto';
const gov = new Governor({ mode: quality, get: k => store.get(k, null), set: (k, v) => store.set(k, v) }), beat = new Beat(), pacer = new Pacer();
let governing = !STILL && params.get('gov') !== '0';      // ?gov=0: stay at the first step (to measure against); ?gov=5: stay at step 5
if (/^(-1|[1-9])$/.test(params.get('gov') ?? '')) { gov.step = Math.min(8, +params.get('gov')); governing = false; }
else if (!governing) gov.step = gov.range.start === 2 ? 0 : gov.range.start;
let simTime = 0, frameNo = 0, started = false, paused = false, hudOn = true;
let mode = 'free', enemiesOn = true;      // what kind of flying this is, and whether free flight has enemy jets

// Menus by controller and keyboard (padnav.js). The title screen starts on Campaign when there is one, the pause
// menu on Resume; Circle or Escape in the pause menu resumes.
const nav = new PadNav({
  first: p => (p === ui.start ? p.querySelector('#go-first:not([hidden])') ?? ($('campaign').hidden ? ui.fly : $('campaign')) : p === ui.menu ? $('resume') : null),
  back: p => { if (p !== ui.menu) return false; uiTick('ui-back'); if (settingsUp) setSettings(false); else setPaused(false); return true; },
  moved: () => uiTick('ui-move'),
});
// The ring's own two soft ticks (heard in the pause menu too: see sound.ui).
function uiTick(name) { sound.ui(name); touchedAt = last; }

function resize() {
  const cssW = canvas.clientWidth || innerWidth, cssH = canvas.clientHeight || innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let w = cssW * dpr, h = cssH * dpr;
  // no more points than this, then the governor's step (step -1, and a photograph, are finer than two to the page's one: never finer than the screen)
  const k = Math.min(Math.sqrt(Math.min(1, 1.55e6 / (w * h))) * (photo?.on ? SHARPER.size : sizeOf()), Math.max(1, (devicePixelRatio || 1) / dpr));
  w = Math.max(64, Math.round(w * k)); h = Math.max(64, Math.round(h * k));
  setSize(w, h);
  hud.resize();
}
// Put the governor's step to work. All but the picture's size changes with a few numbers, between one frame and the
// next; a new size makes new pictures to draw into, so it waits for the start of a frame (resizeSoon).
let sizeNow = 0;
const sizeOf = () => (table?.on && table.pace ? table.pace.size : gov.now.size);      // (the briefing table has a governor of its own: src/briefing-pace.js)
function takeStep(now = false) {
  const s = gov.now;
  world.setCost(s);
  shade.every = s.shadowEvery;
  if (sizeOf() !== sizeNow) { sizeNow = sizeOf(); if (now) resize(); else resizeSoon = true; }
}

function setSize(w, h) {
  const bare = !!table?.on; if (world.width === w && world.height === h && (bare || !world.owes)) return;
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  world.resize(w, h, bare);
  post.resize(w, h);
}

let hallOnly = null;
function draw() {
  // a long hard pull tells on the pilot: the edges of the picture darken and the colour drains (the last pass does
  // it, with one number; nothing extra is drawn). Clear on the title screen and for a jet that has been shot down.
  const strain = post.final.u.uStrain;
  if (strain) strain.value = (started || STILL) && !combat.player.dead && !photo?.on ? Math.max(flight.strain * rig.feel * greying, 0.62 * rig.calm, game.traits?.drain ?? 0) : 0;          // (calm: a snap turn from the seat, src/flight.js: a smaller window on a world that goes by too fast to look at)
       // (less of it, or none, by the "Shake and darkening" setting; none with "Darkening under G" off)
  const shut = (hallOnly ??= game.hallOnly = new HallOnly(jet.scene, jet, world.backdrop)).shut(camera);      // (in the hangar's hall: only it and the aircraft)
  words?.turn(); world.render(camera, simTime, frameNo);
  combat.prepare(camera);
  shadows(); if (shut) hallOnly.hide();
  if (photo?.on) jet.render(renderer, camera, world, !combat.player.dead, false);      // (photo mode: always from outside)
  else jet.render(renderer, camera, world, rig.mode !== 'nose' && !combat.player.dead && !(game.traits?.hides && rig.mode !== 'cockpit'), rig.mode === 'cockpit');
  if (shut) hallOnly.show();
  // the scene is drawn: how far off each point was is of no more use, and saying so saves a phone writing it out
  const gl = renderer.getContext();
  if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.FRAMEBUFFER, DEPTH_ONLY);
  post.render(world.hdr, simTime);
  frameNo++;
}
game.draw = draw;                             // (sky-fade.js: one more frame of what is on screen, to melt from)
let table = null;                             // the table the campaign's missions are briefed over, once the main menu is up
const DEPTH_ONLY = [0x8D00];                  // gl.DEPTH_ATTACHMENT
// The order solid things are drawn in: the aircraft and all that hides what is behind it; then the sky and sea, which
// are only worked out where nothing has been drawn; then what is counted as solid but laid over the sea (the islands'
// shallows: anything with a blending of its own). Within each, three.js's own order.
const rank = i => (i.object === world.backdrop ? 1 : i.material.blending > THREE.NormalBlending ? 2 : 0);
function solidFirst(a, b) {
  return a.groupOrder - b.groupOrder || rank(a) - rank(b) || a.renderOrder - b.renderOrder || a.material.id - b.material.id || (a.materialVariant ?? 0) - (b.materialVariant ?? 0) || a.z - b.z || a.id - b.id;
}

// What the sun's shadows are drawn into. Only the depth is ever looked at, but a picture has to be there beside it, and three.js would make
// one of four bytes a point that the chip clears and writes out with every shadow: this is of one byte (1 MB, not 4). The rest is as three.js makes it.
function shadowPicture(size) {
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const d = rt.depthTexture = new THREE.DepthTexture(size.x, size.y, THREE.UnsignedShortType);      // (round 31: 16 bits, not 24 in four bytes: steps of 1.2 mm over the 76 m it looks at, where 46 mm of slack are given anyway. 2 MB less to put away with each)
  d.name = 'sun.shadowMap'; d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
  // (...and nobody draws into the picture beside it: told so once, the chip neither wipes it nor puts it away. three.js says which pictures are drawn into only when that changes)
  const gl = renderer.getContext(); if (gl.drawBuffers) { renderer.setRenderTarget(rt); gl.drawBuffers([gl.NONE]); renderer.setRenderTarget(null); }
  return rt;
}

// ---- shadows, drawn every second or third frame when the governor asks. The shadows of the aircraft on itself are
// all there are; between two frames the sun and the moving parts hardly move, but the aircraft does, by metres, so the
// kept shadows ride with it: where a point falls in them is worked out from where that point of the aircraft was when
// they were drawn. From the nose, with no aircraft in the picture, they are not drawn at all.
const shade = { every: 1, n: 0, was: new THREE.Matrix4(), then: new THREE.Matrix4(), now: new THREE.Matrix4(), bare: false, sum: NaN };
game.shade = shade; shade.short = SHORT;      // (for the checks)
// (in the hangar it stands still under lamps that stand still: drawn again when something on it stirs, and every eighth frame whatever happens (a hood, other stores). It was a sixth of the triangles
// of the page where an aircraft is chosen, the dearest of the game, each frame. LOOK, round 22)
const lampAt = new THREE.Vector3(), lampTurn = new THREE.Quaternion();
function stirs() {
  const n = jet.inputs?.now, p = lampAt.copy(jet.sun.position).sub(jet.sun.target.position).applyQuaternion(lampTurn.copy(jet.group.quaternion).invert()); let k = p.x + p.y * 3.1 + p.z * 7.7, i = 1;      // (the lamp as the aircraft sees it: the two turn together)
  for (const key in n) k += n[key] * (i += 1.37);
  const still = Math.abs(k - shade.sum) < 2e-3; shade.sum = k; return !still;
}
// (round 29: at the finest step they were drawn every single frame. While the aircraft has turned by less than half a degree since the last drawing, the sun stands to it as it did and one drawing serves two frames, as at the next steps)
function steady() {
  if (shade.every > 1 || shade.n > 1) return false;
  const a = shade.then.elements, b = shade.now.elements; return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] + a[8] * b[8] + a[9] * b[9] + a[10] * b[10] > 2.99993;
}
function shadows() {
  const S = jet.sun.shadow, g = jet.group, map = renderer.shadowMap, bare = rig.mode === 'nose' && !photo?.on;
  g.updateMatrix(); shade.now.copy(g.matrix);
  shortStep(jet, STILL ? 1e9 : started && !paused ? 0.7 : 2);      // (what throws it: src/shade-shape.js)
  const seat = rig.mode === 'cockpit' && !photo?.on;
  shade.n++;
  const due = (jet.studio ? stirs() || shade.n >= 8 : shade.n >= shade.every && !steady()) || STILL || photo?.on || !S.map || seat !== shade.seat || bare !== shade.bare || jet.model !== shade.model;
  if (due && !(bare && shade.bare)) {
    map.autoUpdate = true; shade.n = 0; shade.seat = seat; shade.bare = bare; shade.model = jet.model; shade.fresh = true;
    shade.then.copy(shade.now);
    return;
  }
  if (shade.fresh) { shade.was.copy(S.matrix); shade.fresh = false; }      // (S.matrix is as the last drawing left it)
  map.autoUpdate = false; map.needsUpdate = false;
  S.matrix.copy(shade.then).multiply(shade.now.invert()).premultiply(shade.was);
}

// ---- nothing hitches in flight. A shader is only built the first time something that wears it is drawn, and a
// texture only sent to the chip then: so the first missile, flame, explosion or look round the cockpit of a flight
// each cost one long frame. The warm-up draws one frame, out of sight, with everything the game's one scene holds
// made visible and nothing left out for being off the picture: every shader (the shadows' too) and every texture
// is ready before take-off. It runs once behind the title screen, and again as a flight begins if the scene has
// gained or lost anything since, always just before a true frame is drawn over it, so it is never seen.
// ?nowarm=1 turns it off, to measure against. game.warm says what the last one did.
// Round 16: there are some 125 shaders now, 48 when this was first written, and that one frame waited for every one of them in turn. So behind the title they are
// ordered first, a few a frame (`order`), the browser builds them beside the game, and the frame with everything in it is drawn when they are done (or after
// four seconds). Whoever presses Fly before that has the one long frame, for what is still missing. ?noorder=1: all in the one frame, as it was.
const NOORDER = params.has('noorder');
let ordering = null;                          // { list, i, wait }: what wears a shader not yet ordered, how far along, and the frames spent waiting for the last ones
function order() {                            // true while there is something to wait for
  if (NOORDER || NOWARM || (started && !holding) || lost || !jet.scene) return false;
  if (!ordering) {
    ordering = { list: [], i: 0, wait: 0 }; const seen = new Set(), only = fresh; fresh = null;
    jet.scene.traverse(o => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material || shapeless(o) || (only && !only.has(o))) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {      // (one of each kind: what else there is wears the same shader)
        const k = `${m.id} ${o.isInstancedMesh ? 1 : 0}${o.instanceColor ? 1 : 0}${o.receiveShadow ? 1 : 0} ${Object.keys(o.geometry?.attributes ?? {}).join()}`;
        if (!seen.has(k)) { seen.add(k); ordering.list.push(o); break; }
      }
    });
  }
  const O = ordering, t = performance.now(), calm = !!table?.on && !holding; gov.pause(20); table?.pace?.pause();          // (these frames say nothing of what the chip can do)
  // (while a briefing is looked at: one at every third picture. A country's forty at once were half a second of the great foe's coming up at fifteen pictures a second. Round 41)
  if (calm && O.i < O.list.length && (O.turn = (O.turn ?? 0) + 1) % 3) return true;
  if (O.i < O.list.length) {
    renderer.setRenderTarget(world.hdr);      // (what it is drawn into is part of what a shader is built for)
    try { do renderer.compile(O.list[O.i++], camera, jet.scene); while (!calm && O.i < O.list.length && performance.now() - t < 3); } catch (e) { console.warn('shaders ahead', e); O.i = O.list.length; }
    renderer.setRenderTarget(null);
    return true;
  }
  if (++O.wait < 240 && renderer.info.programs?.some(p => p.isReady && !p.isReady())) return true;
  game.ordered = { of: O.list.length, waited: O.wait, programs: renderer.info.programs?.length ?? 0 }; ordering = null;
  return false;
}
// The first picture of all: some fifty shaders stand in it, and drawn as it came it waited for each in its turn, with the start's words frozen on the screen. They are ordered too, those of the
// full-screen passes (the clouds' is the longest of all) while the other scripts are still coming, those of the scene just before the title goes up, and it goes up once they are built
// (or after three seconds; at once where a browser cannot say, as it was). Round 19.
function orderPasses(...list) { if (!NOORDER) for (const p of list) if (p?.scene) try { renderer.compile(p.scene, p.camera); } catch (e) { console.warn('shaders ahead', e); } }
function orderFirst() {                       // (nothing, or a promise while there is something to wait for)
  if (NOORDER || lost) return null;
  const seen = new Set(), t = performance.now(), firsts = []; let n = 0;
  jet.cockpit?.hang?.(jet.scene, false);      // (the seat's lamp: it joins the scene as it is first drawn, and every shader is built for a count of lamps)
  combat.prepare(camera);                     // (what of the fight is to be seen: as in draw(), where it is done again)
  renderer.setRenderTarget(world.hdr);
  try {
    jet.scene.traverseVisible(o => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material || shapeless(o)) return;      // (shapeless: its shape is still to come, and a shader for a shape of nothing is another shader: Harrow's, the longest of all, was built twice)
      const k = `${[].concat(o.material).map(m => m.id)} ${o.isInstancedMesh ? 1 : 0}${o.instanceColor ? 1 : 0}${o.receiveShadow ? 1 : 0} ${Object.keys(o.geometry?.attributes ?? {}).join()}`;
      if (!seen.has(k)) { seen.add(k); n++; renderer.compile(o, camera, jet.scene); firsts.push(o); }
    });
  } catch (e) { console.warn('shaders ahead', e); } finally { renderer.setRenderTarget(null); }
  const F = game.orderedFirst = { of: n, waited: 0, programs: renderer.info.programs?.length ?? 0, ms: 0 }, busy = () => performance.now() - t < 3000 && !lost && renderer.info.programs?.some(p => p.isReady && !p.isReady());
  // (round 23: and each is drawn once, by itself, as soon as its own shader is built, three a frame while others still are, then seven: what an iPhone builds at a first draw, src/warm-bits.js, was all of it in the title's first picture)
  const built = o => [].concat(o.material).every(m => { const p = renderer.properties.get(m).currentProgram; return !p?.isReady || p.isReady(); });
  const some = most => { for (let i = 0; i < firsts.length && most > 0;) if (built(firsts[i])) { bits.alone(firsts.splice(i, 1)[0]); F.drawn = (F.drawn ?? 0) + 1; most--; } else i++; };
  const most = () => { const P = renderer.info.programs ?? []; let n = 0; for (const p of P) if (!p.isReady || p.isReady()) n++; return n > P.length * 0.6; };      // (round 43: not before most of them are there. A thing drawn by itself may want one more shader, and on a slow chip that one stands behind forty others: twelve seconds in one frame)
  return NOWARM && !busy() ? null : (async () => { do { F.waited++; if (!NOWARM && !lost && most()) some(busy() ? 3 : 7); await nextFrame(); } while (busy() || !NOWARM && !lost && firsts.length && most() && performance.now() - t < 3300); F.ms = Math.round(performance.now() - t); })();
}
const NOWARM = params.has('nowarm');
const spent = game.spent = new Spent(renderer, { scene: () => jet.scene, keep: () => [world.shapeData, world.weather?.texture.image.data, world.noise?.image.data], skip: () => [jet.group, ...combat.jetMeshes ?? []] });      // (what the chip has and nobody reads again is let go of: src/spent.js)
const pictures = game.pictures = new SendAhead(renderer, { traverse: f => jet.scene?.traverse(f) });      // the pictures go to the chip a few a frame, before that one heavy frame and after it
let allOrdered = false;
function preparing() {                        // the shaders first, then the pictures (which ones, some shaders only say once they are built): true while there is something of either
  if (!allOrdered && !ordering) { emit('ahead'); fresh = null; }
  if (!allOrdered && order()) return true;
  if (!allOrdered) { allOrdered = true; pictures.wait = 0; }
  if (pictures.step()) return true;
  bits.most = holding ? 6 : 2; if (!away() && bits.step()) return true;      // (and then each thing is drawn once, a few a frame: src/warm-bits.js)
  allOrdered = false; return false;
}
// Whoever presses Fly while the shaders are still being built (the first seconds after the title) used to stand before one frozen frame, seconds long, with all that was missing in it. Now the title's last picture
// stays, a line says so with a bar that moves, the browser goes on building them beside the game, and the flight begins from its first moment when they are there: six seconds at the most. (Round 20.
// `game.held`: how long the last one was, in frames and milliseconds. ?noorder=1: as it was.)
// A chip that is slow to build shaders (round 43: a tablet stood 26 seconds before its title): after those three seconds the title goes up all the same, over the still picture that has been there since the page came,
// and everything in it can be pressed; the world behind it is only drawn once its shaders are there (VEIL ms at the most). Whoever presses Fly before that waits with the bar, as ever, and not before a frozen page.
const VEIL = 60000; let veil = null;          // { list, t, n, up }: the programs waited for
function veiled() {
  if (!veil) return false;
  if (lost || performance.now() - veil.t > VEIL) veil.up = true;
  else if (!veil.up && veil.n++ % 4 === 0) { while (veil.list.length && veil.list.at(-1).isReady()) veil.list.pop(); veil.up = !veil.list.length; }
  if (!veil.up) return true;
  game.veiled = Math.round(performance.now() - veil.t); veil = null; world.reset = true; gov.pause(60); firstAway(); return false;
}
function firstAway() { const f = $('first'); if (f) { f.classList.add('gone'); setTimeout(() => f.remove(), 1100); } }      // (the still that stood here since the page came: index.html)
let holding = null;                           // { t, n }: since when, and how many frames
function holdOn() {
  const warm = game.warm && !ordering && !newcomers; if (STILL || NOORDER || NOWARM || lost || (warm && !game.scenery?.fieldShort)) return;
  holding = { t: performance.now(), n: 0, ready: warm ? 0 : -1, made: false, again: false, done: 0, slow: 0, was: performance.now() }; document.body.classList.add('holding'); ui.status.textContent = 'Getting ready'; ui.status.hidden = false;
}
function hold() {                             // true while the flight waits
  // (the airfield he takes off from is made meanwhile, src/scenery.js, and what it wears is ordered in a second go when it is there. For that he never waits more than five seconds after the shaders were ready, `H.ready`, nor eight in all: a phone of this year is done in one, and a slow one had the rest of it as hitches while it took off)
  // (round 43, a slow chip: the time in which it still builds shaders beside the page is not counted, three quarters of a minute of it at the most: rather the bar for as long as it takes than a frozen picture for as long)
  const H = holding, t = performance.now(), P = renderer.info.programs; if (H.slow < 45000 && !lost && bits.behind() > 3) { H.slow += t - H.was; if (H.ready >= 0) H.ready += t - H.was; } H.was = t;
  const end = H.slow + (H.ready < 0 ? 6000 : Math.min(8000, H.ready - H.slow + 5000)); H.n++; let more = false;
  if (!lost && t - H.t < end) {
    if (H.ready < 0 || H.again) { do more = preparing(); while (more && ordering && ordering.i < ordering.list.length && performance.now() - t < 14); if (!more) { H.again = false; if (H.ready < 0) H.ready = t - H.t; } }
    if (game.scenery?.fieldSoon?.(24)) more = H.made = true; else if (H.made && !more) { H.made = false; more = H.again = true; }
  }
  if (veiled()) more = true;                  // (the title's own are not all there yet: then nor are the flight's)
  if (more) {
    let ready = 0; for (const p of P) if (!p.isReady || p.isReady()) ready++;
    ui.status.style.setProperty('--done', (H.done = Math.max(H.done, Math.min(0.96, 0.4 * (ordering ? ordering.i / Math.max(1, ordering.list.length) : 1) + 0.6 * ready / Math.max(1, P.length)))).toFixed(2));
    return true;
  }
  ordering = null; allOrdered = newcomers = false; holding = null; document.body.classList.remove('holding'); ui.status.hidden = true;
  game.held = { frames: H.n, ms: Math.round(performance.now() - H.t) }; warmSoon = 1; gov.pause(40); return false;
}
let warmSoon = 12;                            // frames until the next warm-up (0: none due); the first, a moment after the title appears
const warmed = new WeakSet();                 // what the scene holds that has been drawn once
const away = () => !!(jet.studio || game.hangar?.isOpen);      // (in the hangar other lamps burn, and a shader is built for a count of them: nothing of the flight is ordered or drawn ahead there)
const bits = game.bits = new WarmBits(renderer, { scene: () => jet.scene, camera, target: () => world.hdr, done: warmed, shadow() { shade.n = 99; shade.bare = false; } });
// The skies. Changing to a sky nobody has asked for yet works its clouds, the hills' shadows and its table of colours
// out on the spot: a stall of a second or more (round 5's longest frames). So every sky is asked for ahead, one sky
// at a time, behind the title and behind the pause menu and never while flying: the scenery then does the work a
// step a frame (game.scenery.prepareSky), and a change of sky in a mission, from the pause menu or in photo mode
// finds it done. ?nowarm=1 turns this off too, to measure against. game.skiesAsked: every sky has been asked for.
// (The first frame drawn under a new sky was long too: its reflections were made with shaders built afresh for each
// sky. They are kept now, src/jet.js, so there is nothing left to warm: `tools/speedtest.chrome.mjs stalls` counts them.)
let skyNext = 0, skyWait = 40;                // which sky is asked for next, and the frames until then (the first, a moment after the title's own warm-up)
function skiesAhead() {
  const S = game.scenery, list = S?.skies;
  if (NOWARM || !list || !S.prepareSky || (started && !paused) || skyNext >= list.length || --skyWait > 0) return;
  try { S.prepareSky(list[skyNext]); } catch (e) { console.warn('sky ahead', e); }
  skyNext++; skyWait = 14;                    // (a sky is about nine steps, one a frame: its clouds, each island's shadows, its colours)
  if (skyNext >= list.length) game.skiesAsked = true;
}
function warmUp() {
  if (NOWARM || lost) return;
  const t = performance.now(), had = renderer.info.programs?.length ?? 0, before = bits.drawn;
  // (a flight that begins with nothing new in the scene has nothing left to build. Behind the title all of it has gone by in pieces; what a flight brings with it at its very beginning is drawn here in one go, by itself)
  let come = 0; jet.scene.traverse(o => { if (!warmed.has(o) && o.material && !shapeless(o)) come++; });
  if (!come && game.warm) { game.warm.skipped = (game.warm.skipped ?? 0) + 1; return; }
  bits.most = 1e9; bits.list = null; for (let i = 0; i < 400 && bits.step(); i++);      // (a list half done is made anew, with what has come since)
  const now = renderer.info.programs?.length ?? 0, ms = Math.round(performance.now() - t);
  game.warm = { ms, built: now - had, programs: now, runs: (game.warm?.runs ?? 0) + 1, things: bits.drawn, frames: bits.frames, late: bits.drawn - before, first: game.warm?.first ?? { ms, built: now - had } };
}

// What comes into the scene behind the title or a briefing (a friend's shape, the cruiser, the parked aircraft) used to be warmed as the flight began: its shaders in the first
// frame of it, one after another. Now the same is done there and then, once whatever is being built is finished and has stood for two seconds; the flight then finds nothing left to do.
// (Its shaders do not wait that long: they are ordered within a second of its coming, or whoever presses Fly in the first quarter of a minute meets them in the first frame.)
let recount = 60, counted = -1, rewarmed = 0, newcomers = false, fresh = null;      // (fresh: who has come since, for `order`; null: everybody)
const known = new WeakSet();                  // (round 21: by who they are, not by how many. A mission's own things came as another's had gone, were no more than before, and met the first frame of the flight unordered)
function warmAgain() {
  const gone = away();
  if (newcomers && !gone) { bits.most = 2; newcomers = order() || pictures.list.length > 0 || bits.step(); return; }
  if (--recount > 0 || replay?.on) return; recount = 60;
  if (allHere && !gone) { const come = new Set(); jet.scene.traverse(o => { if (known.has(o) || shapeless(o)) return; known.add(o); if (o.material && !warmed.has(o)) come.add(o); }); if (come.size) { fresh = come; ordering = null; newcomers = true; return; } }
  if (ahead.jobs.length || jet.job || gone || !allHere) { counted = -1; return; }
  emit('ahead');
  let n = 0; jet.scene.traverse(o => { if (!warmed.has(o) && o.material && !shapeless(o)) n++; });
  if (n > 0 && n === counted && rewarmed < 30) { rewarmed++; warmSoon = 2; recount = 200; counted = -1; } else counted = n;      // (it was four times between two flights at the most while it was one heavy frame; in pieces it costs next to nothing)
}

// The table of the briefings is a scene of its own. Its shaders are ordered by itself, one a frame from the moment it is there (src/briefing-table.js); once they are built its pieces are drawn once too.
let tableBits = null, tableWait = 0;
function warmTable() {
  if (!table?.scene || table.on || tableWait < 0 || newcomers || ordering || warmSoon > 0 || ++tableWait < 90) return;
  if (!tableBits && renderer.info.programs?.some(p => p.isReady && !p.isReady())) return;
  tableBits ??= new WarmBits(renderer, { scene: () => table.scene, camera: table.cam, target: () => world.hdr, done: new WeakSet() });
  if (!tableBits.step()) tableWait = -1;
}

// Changing the picture's size wipes it, so a change asked for mid-frame waits for the start of the next
// frame, just before drawing. (Done straight away, it showed as one blank frame.)
let resizeSoon = false;

// ---- how fast it is going. The governor hears of every frame and says when to take another step; the readout (the
// Settings row "Show frame rate") is written once a second: frames a second, the longest frame of that second, the
// picture's size and the governor's step. The same numbers are on game.pace, whether shown or not.
const perf = { acc: 0, n: 0, worst: 0, fps: 60 };
// ...and of the whole flight, for the pause menu's heading, where there is time to read it (and to tell us): how many frames were late, and which step it mostly flew at.
const sortie = { n: 0, late: 0, by: new Float64Array(10), w: 0, h: 0 };
const stepName = k => (k < 0 ? 'sharpest' : 'step ' + k);
function sortieSaid() {
  if (sortie.n < 300) return '';
  const most = sortie.by.indexOf(Math.max(...sortie.by)) - 1;
  return `${started ? '' : 'Last flight: '}${(100 - 100 * sortie.late / sortie.n).toFixed(1).replace(/\.0$/, '')}% on time \u00b7 ${stepName(most)} \u00b7 ${world.width}\u00d7${world.height}${gov.pace > 20 ? ' \u00b7 phone held at 30' : ''}`;
}
let rateOn = store.get('rate', '0') === '1' || params.get('rate') === '1';
const ran = game.ran = new HowItRan({ store, place: () => {
  const m = game.missions?.current; return { name: m?.name ?? (mode === 'free' ? 'free flight' : mode), how: film.on ? 'take-off' : landing?.on ? 'landing' : replay?.on ? 'replay' : combat.player.dead ? 'shot down' : lowDown() ? 'low over land' : '' };
} }), sayRan = showRan(ran, game, () => rateOn);
game.pace = { fps: 0, worst: 0, w: 0, h: 0, step: 0, aim: 60, changes: 0 };
function watch(ms, drew, own = 0) {
  if (!drew) { gov.idle(ms); perf.acc = perf.n = perf.worst = 0; return; }      // (paused: nothing was drawn, so this is the screen's own pace)
  if (paused) { perf.acc = perf.n = perf.worst = 0; return; }
  if (jet.job) gov.pause(10);                   // (a set of sheets is being painted, a little a frame, in the hangar: that is not the picture's cost)
  gov.beat = game.screenBeat = pacer.beat; if (governing && gov.frame(ms, started, started && lowDown(), own)) takeStep();
  perf.acc += ms; perf.n++; if (ms > perf.worst) perf.worst = ms;
  if (started && ms < 8000) ran.frame(ms, gov.pace, gov.step, own);      // (how the flight ran, for the line under "Show frame rate": src/how-it-ran.js)
  if (started && ms < 1000) { sortie.n++; sortie.by[gov.step + 1] += ms; if (ms > gov.pace * 1.4) sortie.late++; }
  if (perf.acc < 1000) return;
  const P = game.pace;
  P.fps = perf.fps = perf.n * 1000 / perf.acc; P.worst = Math.round(perf.worst); P.w = world.width; P.h = world.height; P.step = gov.step; P.aim = Math.round(1000 / gov.pace); P.changes = gov.changes;
  perf.acc = perf.n = perf.worst = 0;
  if (rateOn) put(ui.fps, `${Math.round(P.fps)} fps · longest ${P.worst} ms · ${P.w}×${P.h} · ${stepName(P.step)}${P.aim < 60 ? ' · aim ' + P.aim : ''}`);
}
function setRate(v) { rateOn = v; put($('rate-said'), v ? sortieSaid() : ''); sayRan(started); ui.fps.hidden = !v; store.set('rate', v ? '1' : '0'); pressed('rate', x => (x === '1') === v); }

// A readout is only written when it has changed: writing the same words again still costs the browser a layout.
// (Into the word that stands there, not a new one in its place: a new one is a change of the page's build, which every `:has` in its styles is asked about again.)
const put = (el, v) => { v = String(v); const t = el.firstChild; if (t?.nodeType === 3 && !t.nextSibling) { if (t.data !== v) t.data = v; } else if (el.textContent !== v) el.textContent = v; };
const thousands = n => (Math.abs(n) < 1000 ? String(n) : `${n < 0 ? '-' : ''}${Math.floor(Math.abs(n) / 1000)},${String(Math.abs(n) % 1000).padStart(3, '0')}`);      // (as toLocaleString('en-US') writes it, which makes itself a whole new writer of numbers every time in Safari)
const railShown = ['', ''];
function readouts() {
  const P = combat.player;
  put(ui.spd, Math.round(flight.speed * (1 - (flight.stand || 0)) * 1.944));
  put(ui.alt, thousands(Math.round(flight.pos.y * 3.281 / 10) * 10));
  put(ui.hdg, String(Math.round(((-flight.heading / DEG) % 360 + 360) % 360)).padStart(3, '0'));
  // Mach under the speed and G under the height: small, and amber while the pull is hard enough to tell on the pilot
  if (ui.mach) put(ui.mach, 'M ' + flight.mach.toFixed(2));
  if (ui.gee) { put(ui.gee, 'G ' + (Math.abs(flight.g) < 0.05 ? 0 : flight.g).toFixed(1)); ui.gee.classList.toggle('hard', flight.g > 6.5); }
  put(ui.msl, P.ammo); put(ui.flr, P.flares); put(ui.dmg, P.damage + '%'); put(ui.kills, P.kills);
  ui.stat.classList.toggle('hurt', P.damage >= 60);
  let ready = 0;
  for (let i = 0; i < 2; i++) {             // the two missile rails refill one after the other
    const f = P.ammo > 0 ? Math.min(1, Math.max(0, 1 - (P.rails[i] - simTime) / MSL.reload)) : 0, s = f.toFixed(2);
    if (railShown[i] !== s) { railShown[i] = s; ui.rails[i].style.setProperty('--f', s); }
    if (f >= 1) ready++;
  }
  if (ui.missile.dataset.ready !== String(ready)) ui.missile.dataset.ready = ready;
  document.body.classList.toggle('locked', combat.locked);
}

// Where the camera should turn to, if anywhere: the wreck when shot down, the target while its button is held.
function lookAt(input) {
  const w = combat.playerWreck;
  if (combat.player.dead && w && w.alive) return w.pos;
  return input.targetHold && combat.target ? combat.target.pos : null;
}

// ---- ?perf=1: where a frame's time goes. Script time is split into flying and fighting (with the parts' own
// work), sending the picture to the graphics chip, and the flat display; the chip's own time is not in it.
const cost = { n: 0, sim: 0, draw: 0, hud: 0, all: 0, worst: 0, calls: 0, tris: 0, shown: null };
// The longest frame of the last five seconds (from one frame's start to the next, so the chip's time and a stall
// are in it): a hitch shows here though the frame rate hardly moves. Kept as the worst of each of five seconds.
// `top` is the five longest frames since take-off with the second each came at (game.perf.top), for the checks.
const long = { b: [0, 0, 0, 0, 0], i: 0, t: 0, last: 0, top: [], flightAt: Infinity };
function longest(now) {
  const L = long, gap = L.last ? now - L.last : 0;
  L.last = now;
  if (paused || !started) return;             // (the pause menu and the title are not the flight)
  L.t += gap;
  if (L.t >= 1000) { L.t = 0; L.i = (L.i + 1) % 5; L.b[L.i] = 0; }
  if (gap > L.b[L.i]) L.b[L.i] = gap;
  if (now >= L.flightAt && (L.top.length < 5 || gap > L.top[L.top.length - 1][0])) { L.top.push([Math.round(gap), +((now - L.flightAt) / 1000).toFixed(1)]); L.top.sort((x, y) => y[0] - x[0]); if (L.top.length > 5) L.top.length = 5; }
}
function tally(t0, t1, t2, t3, t4) {
  const c = cost, info = renderer.info.render;
  c.n++; c.sim += t1 - t0; c.draw += t2 - t1; c.hud += t3 - t2; c.all += t4 - t0; c.worst = Math.max(c.worst, t4 - t0);
  c.calls = t2 > t1 ? info.calls : 0; c.tris = t2 > t1 ? info.triangles : 0;      // (nothing is drawn while paused)
  if (c.n < 30) return;
  const k = 1 / c.n, f = v => (v * k).toFixed(2);
  const lf = Math.round(Math.max(long.b[0], long.b[1], long.b[2], long.b[3], long.b[4]));
  c.shown = { fps: Math.round(perf.fps), w: world.width, h: world.height, script: +f(c.all), worst: +c.worst.toFixed(2), fly: +f(c.sim), draw: +f(c.draw), display: +f(c.hud), calls: c.calls, triangles: c.tris, paused, longest: lf, top: long.top };
  put(ui.perf, `${c.shown.fps} fps  ${world.width}x${world.height}${paused ? '  paused' : ''}\nscript ${f(c.all)} ms (worst ${c.worst.toFixed(1)})\n  fly ${f(c.sim)}  draw ${f(c.draw)}  display ${f(c.hud)}\n${c.calls} draws  ${(c.tris / 1000).toFixed(1)}k triangles\nlongest frame, last 5 s: ${lf} ms`);
  c.n = 0; c.sim = c.draw = c.hud = c.all = c.worst = 0;
}

// What the flying does to the pilot beyond the picture: a jolt through Mach 1, a kick as the afterburner lights,
// and the controller's rumble (afterburner, gun, buffet, skimming the sea).
const felt = { flight: null, firing: false, dead: false };
let wasBurning = false, firstSize = null;
function feel(dt) {
  if (flight.sonic > 0) { rig.knock(0.02); haptics.pulse(1, 0.7, 260); }
  const burning = flight.boost > 0.5;
  if (burning && !wasBurning) { rig.knock(0.007); haptics.pulse(0.55, 0.4, 200); }
  wasBurning = burning;
  felt.flight = flight; felt.dead = combat.player.dead;
  felt.firing = combat.gunT != null && combat.now - combat.gunT < 0.09;
  if (felt.firing) rig.knock(0.0009);           // the gun is a tremble while it fires; each round that strikes is a knock (src/hurt-show.js)
  passing();
  haptics.update(dt, felt);
}
// Against the gorge's walls (src/scrape.js has the rules): sparks off the wing tip on the rock's side and dust off the rock, a
// shake, a grinding, and what it costs.
const tip = new THREE.Vector3();
let sparkIn = 0, grindIn = 0;
function scraping(dt) {
  sparkIn -= dt; grindIn -= dt;
  const what = game.scenery?.heightAt && !combat.player.dead ? rock.step(dt, flight, game.scenery.tops ?? game.scenery.heightAt) : '';      // (tops: a city's houses with it, src/areas/city-solid.js)
  if (!what && !(rock.clear < 0.2 && !combat.player.dead)) return;      // (the wall is not flat: between one bump and the next the sparks go on)
  if (what === 'crash') { combat.emit('crash', Math.round(rock.closing), 'land'); combat._hurt(100, 'crash'); return; }
  const r = flight.rub, first = what === 'touch', hard = Math.min(1, 0.35 + rock.closing / 160);
  if (first) { rig.hit(0.012 + 0.02 * hard); haptics.pulse(0.6 + 0.4 * hard, 0.8, 220); } else { rig.knock(0.007); haptics.pulse(0.45, 0.7, 100); }
  if (sparkIn <= 0) {
    sparkIn = 0.03;
    // thin streaks thrown back and off the rock (not the fight's round sparks: beside the camera those are glowing balls)
    const w = flight.right, side = r.x * w.x + r.y * w.y + r.z * w.z > 0 ? -1 : 1, half = (jet.model?.size?.span ?? 13) / 2, v = flight.speed, d = flight.path, any = n => (Math.random() - 0.5) * n;
    tip.copy(flight.pos).addScaledVector(w, side * half);
    if (first) combat._spawn('flash', tip, d.x * v, d.y * v, d.z * v, 0.07, 0.5, 2.2);
    for (let i = first ? 9 : 2; i > 0; i--) {
      const k = v * (0.62 + Math.random() * 0.24), off = 4 + Math.random() * 16;
      combat._spawn('bit', tip, d.x * k + r.x * off + any(16), d.y * k + any(20) + 5, d.z * k + r.z * off + any(16), 0.2 + Math.random() * 0.35, 0.16, 0.06);
    }
    tip.x -= r.x * 2; tip.y -= r.y * 2; tip.z -= r.z * 2;
    combat._spawn('dust', tip, d.x * v * 0.35 + r.x * 5, 3, d.z * v * 0.35 + r.z * 5, 0.7, 1.2, 5.5);
  }
  // (until there is a recording of rock on metal, the rattle of rounds on the skin stands in)
  if (grindIn <= 0 || first) grindIn = sound.play('scrape', { gain: 0.5 + 0.5 * hard }) ? 0.55 : (sound.play('graze', { gain: 0.7 + 0.3 * hard }), 0.13);
  if (rock.cost) combat._hurt(rock.cost * combat.level.hit * combat.up.hit, 'rock');
}
// An enemy's missile going by close: on the frame it stops coming nearer the view swings after it, once.
function passing() {
  const list = combat.missiles, p = flight.pos;
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (!m.alive || m.mine) continue;
    const x = m.pos.x - p.x, y = m.pos.y - p.y, z = m.pos.z - p.z, d = Math.sqrt(x * x + y * y + z * z);
    if (m.age > 0.3 && m.feltD >= 0 && m.feltD < 260 && d > m.feltD) {
      const e = camera.matrixWorld.elements, side = (x * e[0] + y * e[1] + z * e[2]) / (d || 1), near = 1 - m.feltD / 320;
      if (!combat.player.dead) { rig.pass(side < 0 ? Math.min(side, -0.4) : Math.max(side, 0.4), near); haptics.pulse(0.3 * near, 0.6 * near, 160); }
      m.feltD = -1;                             // (once a missile)
    } else if (m.age <= 0.3) m.feltD = 1e9;
    else if (m.feltD >= 0) m.feltD = d;
  }
}
// The smaller knocks of a fight, through the camera and the controller: a missile leaving the rail, flares going,
// the belly kissing the sea, and anything blowing up close by (the nearer and the bigger, the harder).
function knock(name, a, b) {
  if (name === 'launch') { if (a?.mine) { rig.knock(0.005); haptics.pulse(0.35, 0.5, 120); } }
  else if (name === 'flare') haptics.pulse(0.15, 0.4, 80);
  else if (name === 'skim') { rig.knock(0.02); haptics.pulse(0.8, 0.6, 200); }
  else if (name === 'explode' && a) {
    const d = Math.hypot(a.x - flight.pos.x, a.y - flight.pos.y, a.z - flight.pos.z);
    if (d < 700) { const k = (1 - d / 700) * (1 - d / 700) * Math.min(1.5, b ?? 1); rig.knock(0.024 * k); haptics.pulse(0.9 * k, 0.6 * k, 220); }
  }
}
// The aircraft on screen changed (or the pilot's record did): seat the pilot's eye where this one's cockpit is,
// and give the engine this aircraft's voice.
// the head-up glass the flight display is drawn on, or, in a cockpit with no glass, a gunsight ring across the view
function seatToHud() {
  hud.pane = jet.cockpit?.pane ?? null; hud.paneAt = jet.cockpit?.group?.position ?? null; hud.sight = !!jet.cockpit?.sight;
  hud.paneEye = jet.eye ?? null;      // (the flight display is fitted to the plate as this eye sees it: src/hud.js fit())
}
// (for the checks and for a look by hand: put up any cockpit of the docs/AIRCRAFT.md kind, or null for the first
// jet's; called with nothing, the aircraft's own goes back)
game.setSeat = seat => { if (seat === undefined) return fitAircraft(); jet.cockpit?.setSeat?.(seat, jet.eye ?? null); seatToHud(); };
const railDepth = new THREE.MeshDepthMaterial();
function fitAircraft() {
  const eye = jet.eye ?? null;
  // (what hangs on the rails is drawn many times at once, the aircraft once: sharing one shadow material, as three.js
  // has them do, made it look the shader up again for each of them, every frame)
  jet.group.traverse(o => { if (o.isInstancedMesh && o.castShadow && !o.customDepthMaterial) o.customDepthMaterial = railDepth; });
  rig.eye = eye;
  // (round 6: its own cockpit when it brings one, src/aircraft/cockpits.js; else the first jet's, carried to this eye)
  if (jet.cockpit?.fit) jet.cockpit.fit(jet.airframe ?? jet.airframeId ?? null, eye); else jet.cockpit?.setEye?.(eye);
  seatToHud();
  // the chase camera sits back by the aircraft's size (the first jet's own size is measured when it is the one on screen)
  const size = jet.model?.size ?? null;
  if (size && size.span > 1 && size.length > 1 && (jet.airframe ?? jet.airframeId) === 'sf26') firstSize = { span: size.span, length: size.length };
  rig.size = sizeScale(size, firstSize ?? FIRST_SIZE); if (flight) flight.span = size?.span > 1 ? size.span : FIRST_SIZE.span;
  // (a cockpit with no head-up glass is the early jet's: it gets the early turbojet's recorded engine)
  sound.setEngine(game.progress?.airframe ?? null, jet.cockpit?.sight ? { old: true } : undefined);
}

let wasGoing = 0, wasAt = 0;                      // which way the jet was going when last looked at, and when
// Low over land, or flying at a hillside: looked for ten times a second, a few seconds along the way the jet is going.
// Is the ground most of the picture? (for the governor: land near below, asked for four times a second)
let lowIs = false, lowIn = 0;
function lowDown() {
  if (--lowIn <= 0) { lowIn = 15; const p = flight.pos, g = p.y < 4200 ? game.scenery?.heightAt?.(p.x, p.z) ?? 0 : 0; lowIs = g > 1 && p.y - g < 450; }
  return lowIs;
}
function lowOverLand() {
  const ground = game.scenery?.tops ?? game.scenery?.heightAt;
  if (!ground || combat.player.dead) return false;
  const p = flight.pos, f = flight.forward, v = flight.speed; if (game.scenery.cave?.ahead?.(p, f)) return false;          // (falling water one flies through is no hillside: src/areas/delta-cave.js)
  // between the gorge's walls three seconds straight ahead is always rock: one second along the bend is what counts there
  const h = Math.atan2(flight.path.z, flight.path.x), swung = Math.atan2(Math.sin(h - wasGoing), Math.cos(h - wasGoing)), gone = simTime - wasAt;
  wasGoing = h; wasAt = simTime;
  const walls = between(game.scenery.gorge, p) || between(game.scenery.north?.sound, p) || !!game.scenery.walled?.(p);      // (walled: another country's canyons, src/areas/)
  flight.rocky = rock.judge(walls, simTime);
  if (walls) return rockSoon(flight, ground, gone > 0.05 && gone < 0.5 ? swung / gone : 0);
  const here = ground(p.x, p.z);
  if (here > 1 && p.y - here < 90 && f.y < 0.08) return true;
  for (let t = 1; t <= 3; t++) {
    const g = ground(p.x + f.x * v * t, p.z + f.z * v * t);
    if (g > 1 && p.y + f.y * v * t - g < 50) return true;
  }
  return false;
}
// Where the island base is, for the display, when the scenery has one.
const basePos = { x: 0, y: 0, z: 0 };
function baseMark() {
  const b = game.scenery?.base;
  const x = b?.pos?.x ?? b?.x, z = b?.pos?.z ?? b?.z;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  basePos.x = x; basePos.z = z; basePos.y = b.pos?.y ?? b.y ?? b.height ?? game.scenery.heightAt?.(x, z) ?? 0;
  return basePos;
}
// The base is marked in free flight, and on a mission only when the mission's goal is the base itself.
const showBase = () => mode === 'free' || !!game.missions?.goal?.base;
// A small picture of each island's shape, for the radar (made once: the land does not change).
function landMaps() {
  const S = game.scenery;
  if (!S?.islands?.length || !S.heightAt) return null;
  if (S.area) { const m = S.area.chart?.(); return m ? [m] : null; }      // (another country is up: one picture of all of it, src/areas/bring.js)
  return S.islands.map(isl => {
    const n = 28, c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d'), img = g.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const h = S.heightAt(isl.x + ((i + 0.5) / n * 2 - 1) * isl.radius, isl.z + ((j + 0.5) / n * 2 - 1) * isl.radius), o = (j * n + i) * 4;
      if (h > 1) { img.data[o] = 168; img.data[o + 1] = 186; img.data[o + 2] = 140; img.data[o + 3] = h > 150 ? 215 : 150; }
    }
    g.putImageData(img, 0, 0);
    return { x: isl.x, z: isl.z, radius: isl.radius, map: c };
  });
}

// "How to fly" names the wingman's two orders. Which buttons give them is the arsenal's to say (they moved in round
// 7): game.arsenal.orderHelp may be { touch, pad, keys }, a sentence each, or game.arsenal.orderNames { attack: {
// pad, keys }, cover: { pad, keys } }, the names of the controls. With neither, the page's own words stand, and
// they name no button.
function wingHelp() {
  const A = game.arsenal, H = A?.orderHelp, N = A?.orderNames ?? A?.orderKeys;      // (the arsenal gives `orderKeys`, with `key` for the keyboard: the lead, at the round 7 merge)
  for (const dd of ui.help.querySelectorAll('[data-wing]')) {
    const tab = dd.dataset.wing, k = tab === 'keys' && N?.attack?.keys === undefined ? 'key' : tab, a = N?.attack?.[k], c = N?.cover?.[k];
    const words = typeof H?.[tab] === 'string' && H[tab] ? H[tab] : typeof a === 'string' && typeof c === 'string' && a && c ? `With a wingman: ${a} for Attack my target, ${c} for Cover me.` : null;
    if (words && dd.textContent !== words) dd.textContent = words;
  }
}
// ---- the take-off film (src/takeoff.js). On unless the Settings row says Off; never under ?still; and off when a
// test drives the page (navigator.webdriver) unless the address says ?takeoff=1, so no browser check is slowed.
// (a real low pass: near a ship the jet is kept as high as it always was; over open water it may go lower, src/flight.js)
const crowded = (list, x, z) => { let up = 0; if (list) for (let i = 0; i < list.length; i++) { const e = list[i]; if (e.alive && e.ship && !e.site) up = Math.max(up, hullTop(e, x, z, 3) + 4); } return up > 4 ? up : 0; };      // (over a hull, or half a second before one: as high as it stands. Beside it he goes as low as over any water; it was 40 m within 700 m of a ship)
const film = new Takeoff();
game.takeoff = film;
const TAKEOFF = params.get('takeoff');
let takeoffOn = store.get('takeoff', '1') !== '0', viewKept = null;
film.ship = store.get('takeoff', '1') === '2';                   // replay: free flight begins on the ship (src/landing.js puts her out there) end replay
const filmWanted = () => !STILL && TAKEOFF !== '0' && (TAKEOFF === '1' || (takeoffOn && !navigator.webdriver));
function setTakeoff(v) { takeoffOn = v !== '0'; film.ship = v === '2'; store.set('takeoff', v); pressed('takeoff', x => x === v); }      // '1' the airfield, '2' the ship, '0' none
// As a flight begins: the aircraft goes to the runway and the film's camera takes over. With no airfield, no
// wheels or any error it simply does not start, and the flight begins as it always has.
let ending = false, titled = false;                                              // (the film that is on is an act's title: the take-off is still to come)
let endedAt = -1e9;                                              // when the last flight was cleared away (end())
function startFilm(then = false) {
  // acts: an act's first mission begins with the act's name over its country (src/act-film.js); the take-off, where there is one, comes after it
  const title = then || STILL || performance.now() - endedAt < 300 ? null : game.actFilm?.(mode);
  if (title && film.start({ flight, plan: title, size: jet.model?.size })) { titled = true; viewKept = rig.mode; rig.mode = 'chase'; document.body.classList.add('film'); ui.film.hidden = false; sound.sting('act'); return; }
  // replay: from the ship's catapult when the flight says so (game.takeoff.from, for this flight only) and she is there
  // (a mission taken up again half way begins somewhere else, with her far behind: then it is no start of hers, and no film)
  const from = film.from, ship = from === 'carrier' && game.carrier?.on && (mode === 'free' || flight.pos.distanceTo(game.carrier.pos) < 4000) ? game.carrier : null; film.from = null;
  if (from === 'carrier' && !ship && mode !== 'free') return;
  if (ship && (!filmWanted() || performance.now() - endedAt < 300)) film.offBow({ flight, ship, wheels: jet.model?.anchors?.gear, size: jet.model?.size });      // end replay
  if (!filmWanted()) return;
  // (only as a flight first begins: the pause menu's Restart ends the flight and begins it again in one breath,
  // and the same take-off a second time is only a wait)
  if (performance.now() - endedAt < 300) return;
  try {
    const S = game.scenery, wheels = jet.model?.anchors?.gear;
    if (!(S?.base || ship) || !wheels?.length) return;
    if (!film.start({ flight, ship, base: S?.base, heightAt: S?.heightAt, wheels, size: jet.model?.size, sun: game.atmo?.sunDir })) return;
    viewKept = rig.mode; rig.mode = 'chase';                    // (from outside, whatever view the flight will open in)
    document.body.classList.add('film');
    ui.film.hidden = false;
    sound.sting('takeoff');                                      // (nothing plays until there is one in src/sounds.js)
    // (a line of its own when it has been recorded; until then the words alone, and only when the radio is free)
    if (ship) sound.say('catClear', { who: 'awacs', text: 'Ember One, you\'re on the catapult. All clear ahead.', pri: 1, ttl: 2, every: 30 });      // replay: end replay
    else if (mode === 'free') sound.say('toClear', { who: 'awacs', text: 'Ember One, runway\'s yours. Cleared for takeoff.', pri: 1, ttl: 2, every: 30 });
  } catch (e) { console.error('No take-off:', e); film.finish('error'); }
}
film.onCut = () => { world.reset = true; if (film.view) { rig.mode = film.view; rig.started = false; } };      // a camera cut: start the cloud picture afresh (and, on the catapult, the seat or outside)
// The film is over (played out, skipped or failed): the flight has been put back as it was; cut to it.
film.onEnd = why => {
  if (why !== 'end') sound.endSting();                          // (played out, its music runs on over the first seconds of the flight)
  if (viewKept) rig.mode = viewKept;
  viewKept = null;
  rig.started = false;                                          // the camera is placed afresh, not swung over from the runway
  world.reset = true;
  document.body.classList.remove('film');
  ui.film.hidden = true;
  if (titled) { titled = false; if (started && !ending) startFilm(true); }
};
film.onGear = () => { sound.play?.('gearUp'); };                 // the legs start up: their whine, and two thumps as they come home
const skipFilm = e => { if (film.on && !e?.repeat) film.skip(); };      // (a key held down since before the film is not a press)

let last = 0, hudClock = 0, pauseDraws = 0;      // pauseDraws: frames still to draw while paused (see tick)
let aheadIn = 200;                               // frames until the friends' shapes are asked for (the skies first)
// The friends' shapes are asked for behind the title, the hangar and the briefing: the player's own kind (a wingman
// flies what the player flies), and on a briefing the transport too (the one other kind a mission brings).
function workAhead() {
  if (started || lost || replay?.on) return;
  if (!NOWARM && --aheadIn <= 0 && !game.hangar?.isOpen && !jet.job) {
    aheadIn = 45;
    const id = jet.airframeId; if (id) ahead.want('friend:' + id, () => friendAhead(id, combat, jet));
    if ((film.ship || params.get('carrier') === '1') && game.carrier?.ahead) ahead.want('ship', () => game.carrier.ahead());      // replay: (free flight will begin on her: built behind the title) end replay
    for (const b of combat.borrowed ?? []) ahead.want('friend:' + b, () => friendAhead(b, combat, jet));      // (foes: what a pair of the other side may fly in free flight)
    if (sound.scene === 'brief') ahead.want('friend:bw52', () => friendAhead('bw52', combat, jet));
  }
  if (!table?.laying) ahead.step(covered || !!table?.on);      // (while a briefing's own ground is being laid, a third of a second, it has the frame's time to itself: the two together were 12 ms of each)
}
// As a mission is briefed (the sound is told of it then, to fetch its lines) what it brings is built behind the words, a step a frame: a rival's own aircraft, the
// cruiser, the submarine, the mountain base. As they arrived they took 13 to 25 ms of a frame of the flight.
function bringAhead(mission) {
  if (NOWARM || !combat || !mission || typeof mission !== 'object') return;
  const { aircraft, big, convoy } = bringsWith(mission);
  for (const id of aircraft) ahead.want('friend:' + id, () => friendAhead(id, combat, jet), true);
  if (convoy) ahead.want('friend:transport', () => transportAhead(combat), true);
  for (const k of big) { const e = combat[k], look = e?.look; if (e && !look?.built) ahead.want(k, () => (e.ahead ? e.ahead() : look.ahead()), true); }
}
let replay = null;                               // replay: the flight just flown, seen again (src/replay.js) end replay
let killcam = null;                              // replay: a glimpse from the missile's eye (src/killcam.js) end replay
let landing = null;                              // replay: the landing (src/landing.js) end replay
let photo = null;                                // photo mode (src/photo.js): the game frozen, the camera the player's own
const heard = { flight: null, combat: null, camera, view: '', started: false, input: null, dead: false, film: false, scenery: null, place: '' };      // what the sound needs to know each frame
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, targetHold: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
const idle = { ...still };
// A page of the way in that lies over the whole picture, opaque (the list of missions, free flight's own, the pilot's, the debrief with its picture: src/menus.js). Until round 20 the world was drawn behind them sixty times a second for nobody, and a
// phone in the hand grew warm over a list. Nothing moves and nothing is drawn while one is up; what is being got ready (skies, shaders, shapes) goes on, and has the chip to itself.
const pages = [['mission-list', 'mission'], ['mission-acts', 'mission'], ...(document.querySelector('#db-pic') ? [['mission-debrief', 'mission'], ['mission-end', 'mission'], ['mission-prove', 'mission']] : []), ['free'], ['pilot'], ['after'], ['hn-pic', 'honours']].map(p => p.map($)).filter(p => p.every(Boolean));      // (each with what it stands in; a new opaque page belongs here)
let covered = false;
// Something in the moving of things went wrong. It used to end the frame there and then, before anything was drawn: had it come again in the next, the picture stood still for good. Now the frame is drawn all the
// same (he flies on, and can pause and leave); the error goes its usual way (the line on the screen, the error book), once a second; and if two seconds long nothing has gone right he is told what to do.
let slips = 0, misdrawn = 0;
function slip(e) {
  if (slips++ % 60 === 0) setTimeout(() => { throw e; });
  if (slips === 120 && started) setTimeout(() => fail('This flight has come to a stop. Pause, then Restart or Main menu.'), 50);
}
const underPage = () => { if (started || replay?.on) return false; for (const p of pages) if (!p[0].hidden && !p[1]?.hidden) return true; return false; };
let worked = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden || lost) { last = now; return; }
  if (!pacer.due(now)) return;                    // (a 120 a second screen: every second beat, evenly)
  const took = now - last;                        // ms since the last frame began
  const dt = Math.min(0.05, Math.max(0.001, beat.smooth(took) / 1000)) * (started && !paused ? (killcam?.slow ?? 1) * (game.traits?.slow ?? 1) * (game.shave?.slow ?? 1) * (game.boss?.slow ?? 1) : 1);          // (slow only for the end of a missile he rides behind)
  last = now; const began = performance.now(), busy = worked; worked = 0;      // (busy: ms the last frame's own script took)
  const t0 = PERF ? performance.now() : 0;
  if (PERF) longest(now);
  if (holding && hold()) return;                  // (Fly was pressed before the shaders were there: nothing of the flight moves until they are)
  if (table && !STILL && (sizeOf() !== sizeNow || world.owes && !table.on)) { sizeNow = sizeOf(); resizeSoon = true; }
  if (resizeSoon) { resizeSoon = false; resize(); pauseDraws = 24; }     // (a new size wipes the picture: draw it again even if paused, long enough for the clouds to settle)
  if (!STILL && net) try { netStep(took); } catch (e) { net = null; console.warn('the net', e); }
  nav.update(dt);                                 // the menus get the controller first...
  let input = controls.poll(dt);
  if (nav.panel) input = still;                   // ...and while one is up the jet gets no orders from it
  else if (nav.held) input.gun = false;           // (Cross, still down from pressing a menu button, is not the gun)
  if (game.boss?.filming) input = game.boss.hands; else if (game.boss?.peace > 0) input = game.boss.eased(input); else if (killcam?.on) input = killcam.hands;         // replay: (the jet flies itself level while the picture is elsewhere) end replay
  const down = started && combat.player.dead, wasCovered = covered; covered = underPage(); game.hid = covered || !!table?.on || away();      // (`hid`: nothing of the world is in the picture)
  if (wasCovered && !covered) world.reset = true;            // (seen again: the cloud picture starts afresh)
  if (!paused) try {
    if (film.on && film.padPressed()) film.skip();          // (any button of a controller ends the take-off film)
    flight.carry = null;
    const filming = film.on || !!landing?.on;              // the take-off film (src/takeoff.js): the flight model stands still, the film moves the aircraft
    if (landing?.on) landing.step(dt, input);              // replay: the landing flies the jet itself (src/landing.js) end replay
    else if (filming) { input = still; film.step(dt); }
    else if (down) flight.update(dt, still);               // shot down: the controls go dead until the jet is back
    else if (started) { flight.gust = game.scenery?.gust ?? null; flight.air = game.scenery?.air ?? null; aimer.step(dt, flight, combat.enemies, combat.level.id, input.level); flight.update(dt, input); }
    else if (replay?.step(dt));                            // replay: the recording moves the jet end replay
    else if (covered || table?.on);                        // (nothing behind a page or the briefing's table moves either: it is found where it was left)
    else if (game.visit?.step(dt)) { if (game.visit.fresh) gov.pause(30); }      // (what stands behind the title: src/hangar-visit.js; the first frames of a new place are long ones)
    else { idle.x = 0.1 * Math.sin(simTime * 0.13); flight.update(dt, idle); }   // drifting along behind the title
    if (flight.shift.lengthSq() > 0) {          // the world wrapped: bring last frame's camera and the fight along
      world.prev.uPrevPos.value.add(flight.shift);
      combat.shift(flight.shift);
    }
    jet.update(replay?.on ? replay.dt : dt, flight);
    if (replay?.on) replay.run();                          // replay: and everything else in the sky end replay
    // (while the film runs nothing of the flight to come moves on: no fight, no mission clock, no knocks)
    if (started && !filming) { combat.update(dt, input, simTime); emit('tick', dt, input, simTime); }
    // (buffet near the stall and in a hard turn is the camera's own business now: it reads flight.buffet)
    if (started && !down && !filming) { scraping(dt); feel(dt); }
    if (rig.mode === 'cockpit') jet.cockpit.update(flight, combat);                          // the panel's screens
    heard.flight = flight; heard.combat = combat; heard.view = rig.mode; heard.started = started; heard.input = filming ? (film.on ? film : landing).input : started ? input : idle; heard.film = filming; heard.scenery = game.scenery; heard.bay = jet.inputs?.want.bay ?? 0; heard.ride = killcam?.riding && !killcam.hit ? killcam.slow : 0; heard.place = started ? '' : table?.on ? 'table' : covered ? 'page' : game.menus?.picking ? 'choose' : '';
    sound.update(dt, heard);
    simTime += dt; slips = 0;
  } catch (e) { slip(e); }
  sound.rouse(now);
  // Paused, nothing moves: the picture already on the screen is the right one, so it is left alone (drawing the
  // whole scene again every frame behind the pause menu only made heat). A couple of frames are still drawn as
  // the pause begins, and after anything that changes the picture: its size, its quality.
  // (and while he waits for a country with Launch pressed, src/areas/bring.js: the last picture stays, a line says so, and the time goes into the making)
  const still_ = paused && pauseDraws <= 0 && !photo?.on || !started && !!game.areas?.hurry || veiled();      // (photo mode draws every frame: the camera is being moved)
  if (paused && pauseDraws > 0) pauseDraws--;
  const t1 = PERF ? performance.now() : 0;
  let t2 = t1, t3 = t1;
  if (!still_) {
    if (warmSoon > 0 && (started || !away())) { if ((warmSoon > 1 || started || !preparing()) && --warmSoon === 0) warmUp(); }      // (drawn over by the true frame below, in this same turn: never seen)
    else if (!NOWARM && !lost) { pictures.warm = true; pictures.step(started); if (!started) { warmAgain(); warmTable(); if (game.warm) spent.step(); } }      // (what has come since: src/send-ahead.js)
    skiesAhead();
    if (PERF) renderer.info.reset();
    if (photo?.on) photo.frame(dt);           // the player's own camera, round a frozen aircraft
    else {
      rig.update(paused ? 0.0001 : dt, flight, started ? input : idle, world.width / world.height, started ? lookAt(input) : null);
      if (film.on) film.look(camera, world.width / world.height);      // (the film's own camera, in place of the rig's)
      emit('camera', camera, dt, rig);        // the camera is placed for this frame: a part may still move it before the picture is drawn
    }
    if (covered && !table?.telling) table?.ready(); else if (table?.ready()) { gov.pause(20); table.draw(dt, took, busy); } else try { draw(); misdrawn = 0; } catch (e) { if (++misdrawn === 3) net?.threw(e); throw e; }      // (a campaign briefing: the hologram table in the world's place, src/briefing-table.js)
    if (PERF) t2 = performance.now();
    hud.view = rig.mode;
    if (started && hudOn && !photo?.on && !film.on && !killcam?.on && !landing?.on && !game.boss?.filming) { hud.draw(combat, camera, flight, simTime, rig.mode === 'cockpit'); emit('hud', hud, camera, simTime); } else { hud.clear(); if (started && hudOn && killcam?.riding) killcam.show(hud, camera, simTime); }
    if (PERF) t3 = performance.now();
  }
  emit('frame', dt);
  workAhead();
  watch(took, !still_ && (!covered || !!table?.telling), busy);
  hudClock += dt;
  if (hudClock > 0.1) {
    hudClock = 0; noteMusic();
    if (started) readouts();      // (the readouts are out of sight on the title screen)
    if (started && !paused && !film.on && !landing?.on) {
      const low = game.boss?.close > 0 || !game.boss?.b?.B.awe && !game.missions?.job?.lowOk && lowOverLand();          // (a boss's own side; and not while other words say what to do: down to the trees, up over the water)
      if (low) sound.say('bTerrain', { pri: 7, every: 4, ttl: 1 });
      hud.terrain = low;
      hud.base = showBase() ? baseMark() : null;
    }
  }
  if (PERF) tally(t0, t1, t2, t3, performance.now());
  worked = performance.now() - began;
}

// ---- buttons
function toast(text, kind = 'info') {
  const t = ui.toast;
  t.textContent = text; t.dataset.kind = kind;
  t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
}
// The sky for free flight: one button that steps through the skies the scenery offers. The row is hidden when
// the scenery cannot do it, and on a mission (a mission's sky is its own).
const skyName = s => (s ? s[0].toUpperCase() + s.slice(1) : '');
let homeSky = null;                            // the last one chosen here, in case the scenery does not say which it holds
function skyRow() {
  const S = game.scenery, can = !!(S && typeof S.setHomeSky === 'function' && S.skies?.length);
  $('row-sky').hidden = !can || (started && mode !== 'free');
  if (can) $('sky-next').textContent = skyName(S.homeSky ?? homeSky ?? S.sky ?? S.skies[0]);
}
function nextSky() {
  const S = game.scenery, list = S?.skies ?? [];
  if (!list.length || typeof S.setHomeSky !== 'function') return;
  const next = list[(list.indexOf(S.homeSky ?? homeSky ?? S.sky ?? list[0]) + 1) % list.length];
  S.setHomeSky(next); homeSky = next;
  $('sky-next').textContent = skyName(next);
  pauseDraws = 24;                             // (show the new sky behind the pause menu)
}
// The same sheet as the pause menu, opened from the title screen: sound, controls and difficulty before flying.
// It has no Resume, Restart or Main menu: its one way out is Back.
let settingsUp = false;
function setSettings(v) {
  if (started || settingsUp === v) return;
  settingsUp = v; if (v && rateOn) { put($('rate-said'), sortieSaid()); sayRan(false); }
  ui.menu.classList.toggle('settings', v);
  $('menu-title').textContent = v ? 'Settings' : 'Paused';
  $('resume').textContent = v ? 'Back' : 'Resume';
  ui.menu.hidden = !v; ui.start.hidden = v;          // (the page's styles hide Restart, Main menu and How to fly for .settings)
  if (v) { appButtons(); $('row-enemies').hidden = false; skyRow(); nav.forget(ui.menu); $('resume').focus({ preventScroll: true }); }
  else $('settings-open').focus({ preventScroll: true });
}
function setPaused(v) {
  if (v && !started) return;                 // there is nothing to pause on the title screen
  if (!v) photo?.leave(true);                // (resumed from photo mode by the controller's pause button)
  paused = v; gov.pause();
  if (v) { ran.save(); if (rateOn) { put($('rate-said'), sortieSaid()); sayRan(true); } }
  ui.menu.hidden = !v;
  sound.setPaused(v);
  if (v) appButtons();
  if (v) haptics.stop();
  if (v) $('row-enemies').hidden = mode !== 'free';      // (a mission's enemies are its own business: the switch would do nothing)
  if (v) skyRow();
  if (v) { nav.forget(ui.menu); $('resume').focus({ preventScroll: true }); }      // the ring starts on Resume every time
  if (v) { pauseDraws = 2; keeping.next(); } else ui.help.hidden = true;
  emit('pause', v);
}
// The net under the few words (src/word-net.js) asks the chip now and then whether it has refused anything: at the beginning of a frame, when the last one is most likely done with.
const netSees = { flying: false, paused: false, calm: false, table: false, hangar: false, warm: false, title: false, first: false, front: false }; let touchedAt = 0;
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { touchedAt = last; }, { capture: true, passive: true });
function netStep(ms) {
  const s = netSees, b = document.body.classList; s.flying = started; s.paused = paused; s.calm = film.on || combat.alive === 0; s.table = !!table?.on; s.hangar = away(); s.warm = !!game.warm && !newcomers;
  if (net.due) { s.title = !started && allHere && !ui.start.hidden; s.first = b.contains('fronted'); s.front = !covered && !s.table && !s.hangar && !settingsUp && ui.help.hidden && !replay?.on && !game.menus?.picking && last - touchedAt > 3000; }
  net.step(Math.min(ms, 100) / 1000, renderer.getContext(), s, renderer);
}
// Leave the title screen and fly. opts.mode is 'free' (waves of enemy jets, for ever) unless a part of the game
// starts something else, a mission say, and looks after the enemies itself.
function begin(opts = {}) {
  if (started) return;
  setSettings(false);                        // (a flight started from somewhere else while the settings were up)
  game.visit?.leave(opts);                   // (the aircraft back from wherever it stood behind the title)
  started = true;
  mode = opts.mode ?? 'free';
  gov.pause(40);
  if (mode === 'free') { hud.goal = false; hud.marks = null; }      // (a mission says what its objective is, sometimes just before it begins)
  hud.terrain = false; ui.help.hidden = true;
  wasBurning = false; fitAircraft();
  sortie.n = sortie.late = 0; sortie.by.fill(0); ran.begin();
  ahead?.trim(1, jet.airframeId);            // (the hangar's other aircraft: 3.5 MB each)
  combat.reset();
  combat.enabled = mode === 'free' && enemiesOn;
  ui.start.hidden = true;
  document.body.classList.add('flying');
  rig.mode = CAMERA_MODES.includes(store.get('view', 'chase')) ? store.get('view', 'chase') : 'chase';     // the view used last time
  world.reset = true;
  long.top.length = 0; long.flightAt = performance.now() + 400;      // (?perf=1: the long frames of this flight, not of the take-off itself)
  warmSoon = 1; rewarmed = 0; holdOn();      // everything this flight can show is built before its first frame is seen
  sound.setScene('fight');
  shell.keepAwake(true);
  if (shell.wantsFullscreenOnStart) shell.enterFullscreen();
  // started from a controller, with no tap yet: the browser will not let sound begin until there is one
  setTimeout(() => { if (sound.locked && sound.state !== 'none') toast('Tap the screen for sound'); }, 1500);
  emit('begin', opts);
  startFilm();
}
// Back to the title screen: the fight is cleared away and the jet drifts along behind the menu again.
function end() {
  if (!started) return;
  if (holding) { holding = null; document.body.classList.remove('holding'); ui.status.hidden = true; }
  photo?.leave(true);
  ending = true; film.finish('skip'); ending = false;
  endedAt = performance.now();
  ran.save();
  store.set('flown', '1');
  started = false; paused = false; mode = 'free';
  saveEverything();
  ui.menu.hidden = true; ui.help.hidden = true;
  hud.goal = false; hud.terrain = false; hud.marks = null;
  haptics.stop();
  combat.reset();
  flight.pos.y = Math.max(flight.pos.y, 2400);
  flight.levelOut();
  rig.mode = 'orbit'; rig.orbit = 2.45;
  world.reset = true;
  document.body.classList.remove('flying', 'used', 'locked');
  ui.start.hidden = false;
  ui.radio.hidden = true;
  readouts();                                // so nothing from the last flight shows when the next one starts
  sound.setPaused(false); sound.hush(); sound.setScene('title');
  shell.keepAwake(false);
  emit('end');
}
function nextCamera() {
  if (!started) return;
  rig.next();
  sound.click();
  world.reset = true;          // a camera cut: start the cloud picture afresh
  store.set('view', rig.mode);
  toast({ chase: 'Chase view', close: 'Close view', cockpit: 'Cockpit view', nose: 'Nose view', orbit: 'Circling view' }[rig.mode]);
}
function toggleHud() { hudOn = !hudOn; document.body.classList.toggle('clean', !hudOn); sound.click(); }
const pressed = (attr, on) => { for (const b of document.querySelectorAll(`[data-${attr}]`)) b.setAttribute('aria-pressed', String(on(b.dataset[attr]))); };
function setQuality(q, chosen = true) {
  quality = q; if (chosen) store.set('picture', q);
  world.setQuality(q === 'smooth' ? 'smooth' : 'best');      // (how finely the islands are drawn: not a thing to change in flight)
  if (chosen) { gov.forgive(); gov.setMode(q); }
  takeStep(!last);                                       // (before the first frame there is nothing on screen to wipe)
  pauseDraws = 24;                                       // (changed from the pause menu: show the new picture)
  pressed('quality', v => v === q);
}
function setAssist(v) { flight.assist = v; store.set('assist', v ? '1' : '0'); pressed('assist', x => (x === '1') === v); }
function setInvert(v) { flight.invert = v; store.set('invert', v ? '1' : '0'); pressed('invert', x => (x === '1') === v); }
function setEnemies(v) {
  enemiesOn = v; store.set('enemies', v ? '1' : '0'); pressed('enemies', x => (x === '1') === v);
  if (mode === 'free') combat.setEnabled(v);          // a mission's enemies are its own business
}
function setMusic(v) { sound.setMusic(v); pressed('music', x => +x === v); }
function setEffects(v) { sound.setEffects(v); pressed('effects', x => (x === '1') === v); }
function setVoices(v) { sound.setVoices(v); pressed('voices', x => x === sound.voicesAre); }
// "Shake and darkening": how much of the buffet, rattle, knocks, head movement and darkening under G to show.
// Off leaves the picture as steady as it was before any of them existed.
const COMFORT = { full: 1, shake: 1, less: 0.5, off: 0 };
// ("Shake", round 5: all of the camera's movement, and the picture never greys or darkens under G)
let greying = 1;
function setComfort(v) {
  if (!(v in COMFORT)) v = 'full';
  rig.feel = COMFORT[v]; greying = v === 'shake' ? 0 : 1; store.set('comfort', v);
  pressed('comfort', x => x === v);
  pauseDraws = 2;                              // (changed from the pause menu: the darkening behind it follows)
}
function setRumble(v) { haptics.set(v); pressed('rumble', x => (x === '1') === v); if (v) haptics.pulse(0.5, 0.5, 180); }      // (a short buzz says it is on)

// The Install and Full screen buttons show only where they can do something.
function appButtons() {
  const way = shell.installWay;
  $('install').hidden = !way; $('install2').hidden = !way;
  const rumble = $('row-rumble');
  if (rumble) rumble.hidden = !haptics.can;            // only with a controller that can rumble plugged in
  const fs = $('fullscreen');
  fs.hidden = !shell.canFullscreen;
  fs.textContent = shell.fullscreenElement ? 'Leave full screen' : 'Full screen';
}

// The loading words and the bar under them (index.html fills two thirds of it as the scripts arrive; the rest is these steps, 0 to 1).
function step(words, done) { ui.status.textContent = words; window.__steps = done; window.__bar?.(); }
// The aircraft the pilot flies, from the saved record (src/progress.js), before the hangar has read it: so that it is the first and only
// one built and painted at start-up (and its paint, 'paint'). Anything odd gives the first jet, and the hangar puts it right.
const chosen = what => { try { return JSON.parse(store.get('pilot', '{}'))?.selected?.[what] ?? null; } catch (e) { return null; } };
async function boot() {
  step('Painting the sky…', 0.05);
  await nextFrame(); await nextFrame();
  if (governing && !navigator.webdriver) {      // the screen's own pace, from a few frames with nothing in them (30 a second: Low Power Mode)
    const beats = []; let was = await new Promise(r => requestAnimationFrame(r));
    for (let i = 0; i < 7; i++) { const t = await new Promise(r => requestAnimationFrame(r)); beats.push(t - was); was = t; }
    gov.idleList(beats.sort((a, b) => a - b).slice(0, 5));      // (the quickest: scripts still arriving may hold up the others, and in Low Power Mode none is quick)
  }
  if (!NOORDER) noiseAhead(renderer);
  atmo = new Atmosphere({ sunElevationDeg: num('sunel', 1.4), sunAzimuthDeg: num('sunaz', 20), mieScale: num('mie', 1.6), msStrength: num('ms', 1.5) });
  step('Growing the clouds…', 0.2);
  await nextFrame();
  world = new World(renderer, atmo, { quality, store, shapeSize: num('shape', 128), clouds: params.get('clouds') !== '0' });
  const clear = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1);     // "full sun, clear air", until the jet says otherwise
  clear.needsUpdate = true;
  post = new Post(renderer, { exposure: num('exp', 0.5), tone: num('tone', 0), bloom: num('bloom', 0.075), grain: num('grain', 0.028), probe: clear, noise: world.noise, table: params.get('table') !== '0' });
  orderPasses(world.cloudPass, world.accumPass, world.shake, post.down, post.up, post.final, post.table?.pass);
  step('Rolling out the jets…', 0.45);
  await rest;                    // (the other scripts: on any but a slow connection they have long been here)
  await shapeSoon;
  await nextFrame();
  flight = new Flight();
  flight.crowded = (x, z) => Math.max(crowded(combat?.enemies, x, z), crowded(combat?.friends, x, z));
  jet = new Jet(renderer, world, atmo, chosen('jet')); shortWalk(jet.scene); shortWalk(jet.group);      // (src/walk.js: what is hidden is not asked where it is)
  jet.sun.shadow.map = shadowPicture(jet.sun.shadow.mapSize); renderer.initRenderTarget?.(jet.sun.shadow.map);      // (compared in round 13: the same picture, to within what two drawings of one picture differ by. Put on the chip at once: the first thing drawn that throws no shadow found none there, and the chip refused the draw, GL_INVALID_OPERATION: round 30)
  jet.scene.add(world.makeBackdrop());          // the sky and the sea, drawn with the scene and behind it (src/world.js)
  orderPasses(jet.probe, { scene: world.backdrop, camera });
  renderer.setOpaqueSort(solidFirst);
  post.final.u.uProbe.value = jet.probeRT.texture;
  combat = new Combat({ jet, world, flight });
  combat.onToast = toast;
  const tellSound = sound.expect; sound.expect = function (m) { tellSound.call(this, m); try { bringAhead(m); } catch (e) { console.warn('ahead', e); } };      // (missions.js says it as it puts a briefing up)
  // A hit shakes the camera and flashes the edge of the screen red. The fight says when (not for every round of
  // a burst); its 'hit' news, sent straight after, says whether it was only a graze, which gets a smaller one.
  let hitDue = false;
  combat.onHit = () => { hitDue = true; };
  combat.onEvent = (name, a, b, c) => {
    if (name === 'hit' && hitDue) {
      hitDue = false;
      rig.hit(c === true ? 0.012 : 0.03);
      if (c === true) haptics.pulse(0.3, 0.5, 90); else haptics.pulse(1, 1, 320);
      ui.flash.classList.remove('show'); ui.flash.classList.toggle('graze', c === true); void ui.flash.offsetWidth; ui.flash.classList.add('show');
    }
    else if (started && !combat.player.dead) knock(name, a, b);
    sound.event(name, a, b, c); emit(name, a, b, c);
  };
  sound.onSubtitle = (who, name, words) => {          // the radio's words, on screen while they are spoken
    const r = ui.radio;
    r.hidden = !who;
    if (who) { r.dataset.who = who; r.firstChild.textContent = name; r.lastChild.textContent = words; }
  };
  hud = new Hud($('hudc'));
  rig = new CameraRig(camera);
  rig.mode = 'orbit';
  rig.orbit = 2.45;             // open on the jet's sunlit front quarter

  // the fight's buttons only work while flying: not paused, and not while a menu has the controller (Circle
  // is "go back" there, the D-pad moves the ring)
  const live = fn => () => { if (started && !paused && !nav.busy) fn(); };
  controls = new Controls({
    surface: $('touch'), stick: $('stick'), knob: $('knob'), boost: $('boost'), brake: $('brake'),
    missile: ui.missile, flare: $('flare'), target: $('target'),
    on: {
      camera: live(nextCamera), hud: live(toggleHud),
      // (Cross and Enter on the title screen press the button in the ring: see padnav.js)
      pause: () => { if (started) setPaused(!paused); },
      pad: v => document.body.classList.toggle('pad', v),
      missile: live(() => combat.fireMissile()),
      flare: live(() => combat.flare()),
      target: live(() => combat.nextTarget()),
      tap: (x, y) => { if (started && !paused && !nav.panel) { const r = canvas.getBoundingClientRect(); combat.selectAt(x - r.left, y - r.top); } },
    },
  });
  ui.fly.addEventListener('click', () => begin());
  $('touch').addEventListener('pointerdown', () => { if (started) document.body.classList.add('used'); });
  $('btn-cam').addEventListener('click', nextCamera);
  $('btn-hud').addEventListener('click', toggleHud);
  $('btn-menu').addEventListener('click', () => setPaused(true));
  $('resume').addEventListener('click', () => { if (settingsUp) setSettings(false); else setPaused(false); });
  $('settings-open').addEventListener('click', () => { sound.click(); setSettings(true); });
  $('sky-next').addEventListener('click', nextSky);
  $('quit').addEventListener('click', () => end());
  for (const b of document.querySelectorAll('[data-quality]')) b.addEventListener('click', () => setQuality(b.dataset.quality));
  for (const b of document.querySelectorAll('[data-assist]')) b.addEventListener('click', () => setAssist(b.dataset.assist === '1'));
  for (const b of document.querySelectorAll('[data-invert]')) b.addEventListener('click', () => setInvert(b.dataset.invert === '1'));
  for (const b of document.querySelectorAll('[data-enemies]')) b.addEventListener('click', () => setEnemies(b.dataset.enemies === '1'));
  for (const b of document.querySelectorAll('[data-music]')) b.addEventListener('click', () => setMusic(+b.dataset.music));
  for (const b of document.querySelectorAll('[data-effects]')) b.addEventListener('click', () => setEffects(b.dataset.effects === '1'));
  for (const b of document.querySelectorAll('[data-voices]')) b.addEventListener('click', () => setVoices(b.dataset.voices));
  for (const b of document.querySelectorAll('[data-rumble]')) b.addEventListener('click', () => setRumble(b.dataset.rumble === '1'));
  for (const b of document.querySelectorAll('[data-takeoff]')) b.addEventListener('click', () => { setTakeoff(b.dataset.takeoff); sound.click(); });
  setTakeoff(!takeoffOn ? '0' : film.ship ? '2' : '1');
  for (const b of document.querySelectorAll('[data-rate]')) b.addEventListener('click', () => setRate(b.dataset.rate === '1'));
  setRate(rateOn);
  // any tap, press or key ends the take-off film, from its first frame (the tap that began the flight went down before the film was on)
  window.addEventListener('pointerdown', skipFilm, true);
  window.addEventListener('keydown', skipFilm, true);
  for (const b of document.querySelectorAll('[data-comfort]')) b.addEventListener('click', () => setComfort(b.dataset.comfort));
  ui.menu.addEventListener('click', e => { if (e.target.closest('button')) sound.click(); });
  $('fullscreen').addEventListener('click', () => shell.toggleFullscreen());
  const steps = () => { $('howto').hidden = false; };
  $('install').addEventListener('click', () => shell.install(steps));
  $('install2').addEventListener('click', () => shell.install(steps));
  $('howto-ok').addEventListener('click', () => { $('howto').hidden = true; });
  // How to fly: one list each for touch, controller and keys. It opens on the one in use.
  let helpFrom = null;
  const helpTab = tab => {
    for (const b of ui.help.querySelectorAll('[data-help]')) b.setAttribute('aria-pressed', String(b.dataset.help === tab));
    for (const l of ui.help.querySelectorAll('[data-help-list]')) l.hidden = l.dataset.helpList !== tab;
    wingHelp();
  };
  const openHelp = from => {
    helpFrom = from;
    helpTab(document.body.classList.contains('pad') ? 'pad' : nav.show || !matchMedia('(pointer:coarse)').matches ? 'keys' : 'touch');
    ui.help.hidden = false;
    nav.forget(ui.help); $('help-back').focus({ preventScroll: true });
    if (!from.closest('#menu')) sound.click();      // (the pause menu clicks for its own buttons)
  };
  $('help-open').addEventListener('click', e => openHelp(e.currentTarget));
  $('help-open2').addEventListener('click', e => openHelp(e.currentTarget));
  for (const b of ui.help.querySelectorAll('[data-help]')) b.addEventListener('click', () => { helpTab(b.dataset.help); sound.click(); });
  $('help-back').addEventListener('click', () => { ui.help.hidden = true; sound.click(); if (helpFrom && !helpFrom.hidden) helpFrom.focus({ preventScroll: true }); });
  // Leaving the game (another app, a call, the screen locking) or losing the controller pauses the flight,
  // so nobody comes back to a jet that flew on without them.
  document.addEventListener('visibilitychange', () => { if (document.hidden && started && !paused) setPaused(true); });
  addEventListener('gamepaddisconnected', () => { if (started && !paused && controls.pad) setPaused(true); });
  appButtons();
  setQuality(quality, false);
  setAssist(store.get('assist', '1') === '1');
  setInvert(store.get('invert', '0') === '1');
  setEnemies(params.get('enemies') !== '0' && store.get('enemies', '1') === '1');
  setMusic(sound.level.music); setEffects(sound.level.effects); setVoices(sound.voicesAre);
  pressed('rumble', x => (x === '1') === haptics.on);
  setComfort(store.get('comfort', 'full'));

  // the rest of the game: each part is handed the shared objects and sets itself up (see game.js)
  Object.assign(game, { renderer, camera, canvas, atmo, world, post, flight, rig, controls, jet, combat, hud, sound, shell, nav, haptics, store, params, ui, toast, begin, end, setPaused });
  Object.defineProperties(game, { started: { get: () => started }, paused: { get: () => paused }, mode: { get: () => mode }, time: { get: () => simTime } });
  game.photo = photo = makePhoto({ game, flight, camera, jet, rig, world, menu: ui.menu, redraw: () => { pauseDraws = 24; }, canvas, draw,
    fine: () => { resizeSoon = true; } });      // replay: (a photo is taken from a full-size picture: see resize) end replay
  step('Arming…', 0.75);
  game.replay = replay = makeReplay({ game, flight, camera, jet, combat, world, sound });      // replay: end replay
  game.killcam = killcam = makeKillCam({ game, flight, combat, rig, world });                  // replay: end replay
  game.landing = landing = makeLanding({ game, flight, camera, jet, combat, world, sound, haptics, rig, controls, hud });      // replay: end replay
  // the display points at what a mission is asking for, and its radar shows the land
  // (`at` is a list of places the objective is about, { x, y, z } each: the display marks them)
  on('mission:objective', o => { hud.goal = !!(o && o.text); hud.marks = o && Array.isArray(o.at) && o.at.length ? o.at : null; });
  on('mission:end', () => { hud.goal = false; hud.marks = null; });
  on('scenery:ready', () => { hud.land = landMaps(); }); on('area:change', () => { hud.land = landMaps(); world.reset = true; });
  // another aircraft on screen, or another one chosen: the pilot's eye and the engine's voice follow
  on('airframe', fitAircraft);
  on('progress:change', fitAircraft);
  if (PERF) { ui.perf.hidden = false; Object.defineProperty(game, 'perf', { get: () => cost.shown }); }
  const mine = new Set(Object.keys(controls.on));
  const setUp = async (name, part) => { try { await part(game); } catch (e) { console.error(`Could not set up the ${name}:`, e); } };
  await setUp('scenery', scenery); await setUp('arsenal', arsenal);
  hud.land ??= landMaps();
  if (!STILL) {
    // the title, at once, with the pilot's own aircraft on it; the missions and the hangar are set up behind it
    fitAircraft();
    await showTitle(() => { try { openBook(store); jet.setPaint(paintFor(chosen('paint'), jet.airframeId)); } catch (e) { console.warn('the paint waits for the hangar', e); } });
    await nextFrame(); await nextFrame();
  }
  await late.catch(e => console.error('The missions and the hangar did not come:', e));      // (then there is free flight, and nothing else)
  if (!STILL) await setUp('great enemies', async () => { const m = await wantBehind('great'); await nextFrame(); combat.greatFoes(m); await nextFrame(); });      // (in time for the title's warm-up, which builds their shaders)
  await setUp('missions', missions); await setUp('hangar', hangar);
  if (!STILL) await setUp('menus', () => { game.nav = nav; game.menus = installMenus({ enemies: () => enemiesOn, takeoff: () => (!takeoffOn ? '0' : film.ship ? '2' : '1') }); });
  // Buttons a part added for the flying (controls.on.<name>) keep quiet while a menu has the controller or the
  // game is paused, like the fight's own: the D-pad moves the ring in a menu, it must not also change weapon.
  for (const k of Object.keys(controls.on)) {
    const fn = controls.on[k];
    if (!mine.has(k) && typeof fn === 'function') controls.on[k] = (a, b) => { if (!paused && !nav.busy) fn(a, b); };
  }

  if (params.has('area')) await setUp('country', () => game.areas?.go(params.get('area')));      // (?area=desert: begins there, src/areas/)
  fitAircraft(); showErrors(book); installPhone({ game, sound, surface: $('touch'), pads: document.querySelector('.pads') });
  if (STILL) { installTestHook(); return; }
  for (const [id, part] of [['campaign', game.missions], ['hangar-open', game.hangar]]) if (!part) $(id).hidden = true;      // (one that could not be set up has no button)
  ui.start.classList.remove('soon');
  document.body.classList.add('ready');
  if (game.menus?.live) setTimeout(() => import('./briefing-table.js').then(m => { game.table = table = m.installTable({ renderer, world, post, gov, governing }); }).catch(e => console.error('No table for the briefings:', e)), 900);
  allHere = true; warmSoon = 12; skyWait = 40; gov.pause(40);
  const tapped = early; early = null; tapped?.click(); if (window.__early) { window.__early = false; game.menus?.front?.leave?.(); }      // (the title was tapped while it still said Loading: index.html)
  // Keep a copy of the game on the device, so it starts with no signal. The scripts at once; the sounds as they are
  // used (sw.js keeps what passes through it); and the rest of the sounds and the music, thirty megabytes, only once a
  // flight has been flown, so that somebody having a first look on a phone's data is not sent all of it.
  if (!params.has('nosw')) {
    // (every joined file too, also those nobody has asked for yet, the other aircraft's shapes and the table: they are here when they are wanted, whatever goes live meanwhile)
    shell.saveForOffline(['manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', ...(window.__joined?.files ?? []).map(f => 'game/' + f[0])]).then(ok => { if (ok && store.get('flown', '0') === '1') saveEverything(); });
  }
}
// The title screen goes up: the first picture, and the frames begin. Until the last two parts are set up (`allHere`, and
// `body.ready`) its buttons are pale, and a press on one is kept and carried out when they are.
let allHere = false, early = null;
async function showTitle(paint) {
  ui.start.addEventListener('click', e => { if (allHere) return; e.stopPropagation(); e.preventDefault(); const b = e.target.closest?.('button'); if (b) early = b; }, true);
  ui.start.classList.add('soon');
  if (wanted(params)) { $('front').hidden = false; document.body.classList.add('fronted'); }      // (the title over the main menu, until the first tap: src/menus.js)
  $('campaign').hidden = $('hangar-open').hidden = false;
  warmSoon = 0; gov.pause(60);
  wantBehind('great'); wantBehind('parked');  // (what comes behind the title: src/behind.js)
  resize();
  new ResizeObserver(() => { resizeSoon = true; }).observe(canvas);
  addEventListener('orientationchange', () => setTimeout(() => { resizeSoon = true; }, 250));
  flight.update(0.016, idle);
  jet.update(0.016, flight);
  rig.update(0.016, flight, idle, world.width / world.height);
  // (his aircraft is painted while the browser builds the shaders that have just been ordered, beside the game: painted first, as until round 29, those had to wait for the paint and the title for both)
  const building = orderFirst(); renderer.getContext().flush(); paint?.(); if (building) await building;
  const slow = !lost && !NOORDER ? (renderer.info.programs ?? []).filter(p => p.isReady && !p.isReady()) : [];
  if (slow.length > 2) { veil = { list: slow, t: performance.now(), n: 0, up: false }; $('first')?.classList.add('under'); } else { draw(); firstAway(); }
  ui.status.hidden = true;
  ui.start.hidden = false;
  sound.setScene('title'); sound.first(); game.upAfter = performance.now();
  window.__game = game;         // for poking at from the console
  last = performance.now();
  requestAnimationFrame(tick);
}
// What the saved copy keeps of the sound (offlineList in sound-store.js): 13 MB after the first flight, the photographs (2 MB, ART in shell.js), then 8 more, then each track of music once it has
// been heard. (All 60 MB were asked for at once until round 13, most of it music nobody had come to yet.) Only between flights: see Keeping, shell.js.
const heardMusic = new Set();
const keeping = new Keeping({ send: files => shell.keepAlso(files), busy: () => started && !paused });
navigator.serviceWorker?.addEventListener?.('message', e => { if (e.data?.type === 'kept' && e.data.few) keeping.answered(e.data); });
function saveEverything() {
  if (params.has('nosw') || (navigator.connection?.saveData && !shell.standalone)) return;      // (not when the phone asks sites to spare its data, unless the game is installed)
  const o = offlineList();
  keeping.add([...o.now, ...ART, ...o.later, ...heardMusic]);
}
// (which tracks have been heard: looked at with the readouts, ten times a second, and only two words are compared)
let songA = '', songB = '';
function noteMusic() {
  keeping.next();                               // (nothing, unless a lot is due: an answer that never came, or a connection that was gone)
  const a = sound.deck?.fight.el.src, b = sound.deck?.calm.el.src;
  if (a && a !== songA) { songA = a; heardMusic.add(a.slice(a.indexOf('audio/'))); }
  if (b && b !== songB) { songB = b; heardMusic.add(b.slice(b.indexOf('audio/'))); }
}
game.saveEverything = saveEverything;

// Test rig: place the jet, camera and a staged fight exactly, draw frames, and stop.
function installTestHook() {
  ui.status.hidden = true;
  const local = (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);   // right, up, ahead
  window.__flight = {
    atmo, world, post, camera, renderer, flight, rig, controls, combat, sound, game,
    still(o = {}) {
      const s = performance.now();
      document.body.classList.toggle('ready', !!o.ui);
      document.body.classList.toggle('flying', !!o.ui);
      ui.start.hidden = !o.startPanel;
      setSize(o.w ?? 960, o.h ?? 540);
      hud.resize();
      if (o.q && o.q !== world.qualityName) { world.setQuality(o.q); }
      if (o.rung != null) world.setCost(rung(o.rung));          // (a step of the governor's, but for the picture's size: w and h)
      if (o.exp != null) post.final.u.uExposure.value = o.exp;
      if (o.tone != null) post.final.u.uTone.value = o.tone;
      if (o.bloom != null) post.final.u.uBloomStrength.value = o.bloom;
      flight.pos.set(...(o.pos ?? [25600, 3000, 38400]));
      flight.heading = (o.hdg ?? -20) * DEG; flight.pitch = (o.pitch ?? 0) * DEG; flight.bank = (o.bank ?? 0) * DEG;
      flight.boost = o.boost ?? 0; flight.speed = o.speed ?? 260; flight.turn = o.turn ?? 0;
      if (o.gear != null) { flight.gear = o.gear; jet.inputs?.gearNow?.(o.gear); }
      flight._sync();
      // (for pictures of the flight display and of the pilot under G: slide the flight path off the nose by `aoa`
      // degrees, set the G and how far a long pull has told on the pilot)
      if (o.aoa) flight.path.copy(flight.forward).applyAxisAngle(flight.right, -o.aoa * DEG);
      flight.g = o.g ?? flight.g; flight.strain = o.strain ?? 0; flight.buffet = o.buffet ?? 0;
      flight.mach = flight.speed / (340 - 0.0041 * flight.pos.y); flight.supersonic = flight.mach >= 1;
      // ...and everything else the aircraft's moving parts and flames follow, so a staged picture can show an
      // aircraft in afterburner (`boost: 1`: the engine is taken to be spooled up to match unless `spool` says
      // otherwise), braking (`brake: 1`), with rudder on (`yaw`), or with the stick held (`x`, `y`)
      flight.spool = o.spool ?? flight.boost; flight.brake = o.brake ?? 0; flight.yawIn = o.yaw ?? 0;
      flight.stickX = o.x ?? 0; flight.stickY = o.y ?? 0; flight.gSide = o.gSide ?? 0; flight.aoa = (o.aoa ?? 0) * DEG;
      rig.mode = o.cam ?? 'chase';
      rig.debugDist = o.dist ?? 0; rig.debugHeight = o.height;
      rig.started = false; rig.lookYaw = (o.lookYaw ?? 0) * DEG; rig.lookPitch = (o.lookPitch ?? 0) * DEG; rig.orbit = o.orbit ?? 0;
      simTime = o.t ?? 10;
      // stage a fight: positions are given as right, up, ahead of the player
      combat.setEnabled(false); combat.enabled = !!o.waves; combat.waveTimer = 0.1;
      const P = combat.player;
      Object.assign(P, { damage: o.damage ?? 0, dead: false, invuln: 0, ammo: 60, flares: 3, flareT: 0, kills: 0, losses: 0 }); P.rails[0] = P.rails[1] = 0;
      combat.wave = 0; rock.clear = 9;
      for (const p of combat.parts) p.alive = false;
      (o.enemies ?? []).forEach((d, i) => {
        const e = combat.enemies[i];
        Object.assign(e, { alive: true, hp: d[6] ?? 100, state: d[4] ?? 'attack', speed: 285, bank: 0, turn: 0.42, cooldown: d[5] ?? 99, timer: d[4] === 'extend' ? 30 : 3, orbit: i, flared: 0, flareT: 0, smokeT: 0 });
        e.pos.copy(local(d[0], d[1], d[2]));
        e.fwd.copy(flight.forward).applyAxisAngle(new THREE.Vector3(0, 1, 0), (d[3] ?? 0) * DEG);
        e.vel.copy(e.fwd).multiplyScalar(e.speed);
      });
      if (o.enemies) { combat.target = combat.enemies[o.target ?? 0]; combat.lock = o.lock ?? 0; combat.locked = (o.lock ?? 0) >= 1; }
      const inp = { ...still, x: o.x ?? 0, y: o.y ?? 0, yaw: o.yaw ?? 0, boost: o.boostIn ?? 0, brake: o.brake ?? 0, highG: !!o.highG, level: !!o.level, gun: !!o.gun };
      if (o.assist != null) flight.assist = !!o.assist;
      flight.stalled = false; flight.highG = 0;
      const log = [], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
      if (o.emsl) { if (o.emsl.turn) EMSL.turn = o.emsl.turn * DEG; if (o.emsl.seek) EMSL.seek = o.emsl.seek * DEG; if (o.emsl.speed) EMSL.speed = o.emsl.speed; if (o.emsl.dodge != null) EMSL.dodge = o.emsl.dodge; }
      combat.onToast = (text, kind) => { if (o.log) log.push(`${(simTime - (o.t ?? 10)).toFixed(1)} ${text}`); };
      const launch = Combat.prototype._launch;
      combat._launch = function (pos, dir, speed, target, mine) {
        if (o.log && !mine) log.push(`${(simTime - (o.t ?? 10)).toFixed(1)} enemy fires from ${Math.round(pos.distanceTo(flight.pos))} m`);
        return launch.call(this, pos, dir, speed, target, mine);
      };
      const pilot = () => {
        const t = combat.target;
        inp.x = 0; inp.y = 0; inp.boost = 0; inp.brake = 0;
        if (t) {
          // steer by where the target sits from the cockpit: off to the right, push right; above the nose, pull
          const v = t.pos.clone().sub(flight.pos), d = v.length();
          const ex = Math.atan2(v.dot(flight.right), v.dot(flight.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(flight.up) / Math.max(d, 1))));
          inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
          if (d > 2600 && Math.abs(ex) < 0.5) inp.boost = 1;
          if (d < 900 && Math.abs(ex) > 0.6) inp.brake = 1;
          if (combat.locked) combat.fireMissile();
        }
        if (flight.pos.y < 500 && flight.forward.y < 0.1) { inp.y = flight.up.y > 0 ? 1 : -1; inp.x = 0; }
        if (o.pilot === 'break') {          // no flares: turn hard across any missile that gets close
          for (const m of combat.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < (o.breakAt ?? 1500)) {
            const side = (m.pos.x - flight.pos.x) * flight.forward.z - (m.pos.z - flight.pos.z) * flight.forward.x;
            inp.x = side > 0 ? 1 : -1; inp.y = 0.25; inp.boost = 0; break;
          }
        } else if (o.pilot !== 'noflare' && combat.inbound > 0 && combat.player.flares > 0) {
          for (const m of combat.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < 1100) { combat.flare(); break; }
        }
      };
      const step = (drawIt, i) => {
        if (o.pilot) pilot();
        flight.rocky = between(game.scenery?.gorge, flight.pos) || between(game.scenery?.north?.sound, flight.pos) || !!game.scenery?.walled?.(flight.pos);
        flight.update(1 / 60, combat.player.dead ? still : inp);
        if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
        jet.update(1 / 60, flight);
        if (o.fire && i === (o.fireAt ?? 0)) combat.fireMissile();
        if (o.incoming && i === 0) combat._launch(local(o.incoming[0], o.incoming[1], o.incoming[2]), flight.forward.clone().multiplyScalar(o.incoming[3] ?? -1), 500, PLAYER_TARGET, false);
        if (o.flare && i === o.flare) combat.flare();
        if (o.explode && i === (o.explodeAt ?? 0)) combat.explode(local(...o.explode), 1.3);
        combat.update(1 / 60, inp, simTime);
        scraping(1 / 60);
        simTime += 1 / 60;
        rig.update(1 / 60, flight, idle, world.width / world.height, lookAt(inp));
        if (rig.mode === 'cockpit') jet.cockpit.update(flight, combat);
        if (drawIt) { frameNo = i; draw(); }
      };
      world.reset = true;
      const skip = o.skip ?? 0, frames = o.frames ?? 1;
      if (o.advance) {
        for (let i = 0; i < skip; i++) step(false, i);
        for (let i = 0; i < frames; i++) step(true, skip + i);
      } else {
        for (let i = 0; i < frames; i++) {
          jet.update(o.dt ?? 0.016, flight);
          rig.update(0.0001, flight, { ...idle, lookActive: true }, world.width / world.height);
          emit('camera', camera, 0, rig);     // (as the real loop does: the hangar turns the camera so the aircraft shows beside its panel)
          if (rig.mode === 'cockpit') jet.cockpit.update(flight, combat);
          frameNo = (o.frame ?? 0) + i;
          draw();
        }
      }
      hud.goal = !!o.goal; hud.terrain = o.terrain ?? lowOverLand(); hud.base = o.base ? { x: o.base[0], y: o.base[1], z: o.base[2] } : baseMark();
      hud.view = rig.mode;
      hud.marks = o.marks ? o.marks.map(m => ({ x: m[0], y: m[1], z: m[2] })) : null;          // (marks: [[x, y, z], ...] places a mission points at)
      // (ships: which staged enemies the display should take for ships, for this one drawing of it)
      const asShips = (o.ships ?? []).map(i => combat.enemies[i]).filter(e => e && !e.ship);
      for (const e of asShips) e.ship = true;
      if (o.kinds) o.kinds.forEach((k, i) => { if (combat.enemies[i]) combat.enemies[i].kind = k; });
      if (o.ui) { hud.draw(combat, camera, flight, simTime, rig.mode === 'cockpit'); emit('hud', hud, camera, simTime); readouts(); } else hud.clear();
      for (const e of asShips) e.ship = false;
      renderer.getContext().finish();
      combat.onToast = toast; delete combat._launch;
      return { ms: performance.now() - s, nose: Math.round(flight.pitch / DEG), upY: +flight.up.y.toFixed(2), alt: Math.round(flight.pos.y), v: Math.round(flight.speed), stalled: flight.stalled, kills: P.kills, losses: P.losses, damage: P.damage, ammo: P.ammo, wave: combat.wave, alive: combat.alive, lock: +combat.lock.toFixed(2), locked: combat.locked, inbound: combat.inbound, ...(o.log ? { log } : {}) };
    },
  };
  window.__ready = true;
}

boot().catch(e => { console.error(e); if (net?.threw(e, 'start')) return; if (!window.__joined) fail('Couldn\'t start: ' + (e?.message || e)); else window.__sources(e).then(going => { if (!going) fail('Couldn\'t start: ' + (e?.message || e)); }); });      // (the joined files may be at fault: then it starts again from the sources, once)
