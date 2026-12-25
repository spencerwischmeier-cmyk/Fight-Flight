// Photo mode: from the pause menu, the game stays frozen and the camera is the player's own.
//
// One finger (or the mouse) drags the camera round the aircraft; two fingers pinch to zoom and slide the view;
// the wheel zooms. With a controller the left stick orbits, the right stick slides, L2 and R2 zoom, Circle goes
// back (Cross afterburner, Square controls, Triangle sky, L1 hides the row). On a keyboard the arrows orbit, + and -
// zoom, Escape goes back. A small row changes the sky, lights the afterburner, sweeps the control surfaces and
// hides itself (a tap brings it back). The round button (D-pad up, P) takes the picture and hands it to the phone's own
// share sheet, to save or send; where there is none it is downloaded. Grid (D-pad down, G) lays thirds over the view; it
// is not in the picture. While photo mode is on the picture is drawn at its full size.
//
// Two parts: PhotoCam is the camera's arithmetic and nothing else (tools/phototest.node.mjs flies it in plain
// Node); makePhoto() joins it to the page, the jet and the sky (src/main.js calls it).
import * as THREE from 'three';

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// The lenses there are to choose from: the picture's angle from top to bottom, in degrees, and the word on the button.
// Changing lens keeps the aircraft the size it was in the picture (the camera moves in or out to do it): a wide lens
// goes close and stretches the aircraft toward the camera, a long one stands off and flattens it.
export const LENSES = [{ fov: 38, name: 'Normal' }, { fov: 62, name: 'Wide' }, { fov: 20, name: 'Long' }, { fov: 11, name: 'Far' }];
export const TILTS = [0, 10, 20, -20, -10];          // degrees the picture is leaned over, a tap of Tilt at a time

export class PhotoCam {
  constructor() {
    this.yaw = 0;               // round the aircraft, radians (0: the camera sits to the south of it, looking north)
    this.pitch = 0.15;          // above it (positive) or below
    this.dist = 30;             // metres from what it looks at
    this.px = 0; this.py = 0;   // the view slid sideways and up, metres, in the picture's own plane
    this.near = 7; this.far = 150;      // how close and how far the zoom goes (set for the aircraft's size)
    this.fov = 38;              // a longer lens than the chase camera's: the aircraft keeps its shape
    this.tilt = 0;              // the picture leaned over, radians (positive: the horizon runs up to the right)
    this._q = new THREE.Quaternion(); this._z = new THREE.Vector3(0, 0, 1);
    this._v = new THREE.Vector3(); this._t = new THREE.Vector3(); this._r = new THREE.Vector3(); this._u = new THREE.Vector3();
    this._m = new THREE.Matrix4(); this._up = new THREE.Vector3(0, 1, 0);
  }
  // Start from where a camera is now, looking at `target` (so going into photo mode does not jump). From inside
  // the cockpit, or anywhere too close, start from a three-quarter view off the nose instead: `heading` is the jet's.
  begin(camera, target, size = 1, heading = 0) {
    this.near = 7 * size; this.far = 150;
    this.fov = LENSES[0].fov; this.tilt = 0;             // every visit starts with the normal lens, held level
    const v = this._v.copy(camera.position).sub(target), d = v.length();
    this.px = this.py = 0;
    if (d < this.near) { this.yaw = heading + Math.PI + 0.7; this.pitch = 0.16; this.dist = 26 * size; return; }      // (heading + pi is dead ahead of the nose)
    this.yaw = Math.atan2(v.x, v.z); this.pitch = clamp(Math.asin(clamp(v.y / d, -1, 1)), -1.25, 1.4); this.dist = clamp(d, this.near, this.far);
  }
  // a finger dragged (pixels), or a stick held (the same, already multiplied by the time)
  orbit(dx, dy) {
    this.yaw -= dx * 0.0062; this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
    this.pitch = clamp(this.pitch + dy * 0.005, -1.25, 1.4);
  }
  // two fingers: `k` is how much further apart they are than a moment ago (1.1: a tenth further, so a tenth nearer)
  zoom(k) { if (k > 0 && Number.isFinite(k)) this.dist = clamp(this.dist / k, this.near, this.reach); }
  // how far off the camera may stand with this lens: a long lens may stand further back, for the same picture
  get reach() { return this.far * Math.tan(LENSES[0].fov * DEG / 2) / Math.tan(this.fov * DEG / 2); }
  // another lens (degrees from top to bottom of the picture): the aircraft stays the size it was
  setLens(fov) {
    if (!(fov >= 5 && fov <= 100)) return;
    const k = Math.tan(this.fov * DEG / 2) / Math.tan(fov * DEG / 2);
    this.fov = fov; this.dist = clamp(this.dist * k, this.near, this.reach);
  }
  // lean the picture over: to an angle (degrees), or by a little more (radians, for a held key or button)
  setTilt(deg) { this.tilt = clamp(deg, -45, 45) * DEG; }
  lean(d) { this.tilt = clamp(this.tilt + d, -45 * DEG, 45 * DEG); }
  // slide the view: pixels across and down the picture, on a picture `h` pixels high
  slide(dx, dy, h) {
    const m = 2 * this.dist * Math.tan(this.fov * DEG / 2) / Math.max(1, h);      // metres to a pixel, out where the aircraft is
    this.px = clamp(this.px - dx * m, -60, 60); this.py = clamp(this.py + dy * m, -40, 40);
  }
  // Put `camera` where all that says, looking at `target`. `floor`: the height the camera must stay above there
  // (the sea or the ground, with a little room), so it never goes under the water.
  place(camera, target, aspect, floor = -1e9) {
    const cp = Math.cos(this.pitch), v = this._v.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    camera.position.copy(target).addScaledVector(v, this.dist);
    this._m.lookAt(camera.position, target, this._up);
    camera.quaternion.setFromRotationMatrix(this._m);
    if (this.tilt) camera.quaternion.multiply(this._q.setFromAxisAngle(this._z, this.tilt));      // leaned about the line of sight
    this._r.set(1, 0, 0).applyQuaternion(camera.quaternion); this._u.set(0, 1, 0).applyQuaternion(camera.quaternion);
    camera.position.addScaledVector(this._r, this.px).addScaledVector(this._u, this.py);
    if (camera.position.y < floor) camera.position.y = floor;
    camera.fov = this.fov; camera.aspect = aspect; camera.near = 0.5;
    camera.updateProjectionMatrix();
  }
}

// What a picture is called: the day and the time, so two never share a name.
export const nameOf = (d = new Date()) => { const p = n => String(n).padStart(2, '0'); return `fight-flight-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.jpg`; };
// Hand a picture over: the share sheet if there is one that takes files, else a download. Says what came of it: 'shared',
// 'closed' (the player shut the sheet), 'tap' (the browser wants a fresh tap first) or 'saved'.
export async function handOver(blob, name, nav = globalThis.navigator, doc = globalThis.document) {
  let file = null;
  try { file = new File([blob], name, { type: blob.type || 'image/jpeg' }); } catch (e) { /* no files here */ }
  if (file && nav?.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file] }); return 'shared'; }
    catch (e) { if (e?.name === 'AbortError') return 'closed'; if (e?.name === 'NotAllowedError') return 'tap'; }
  }
  const a = doc.createElement('a'), url = URL.createObjectURL(blob);
  a.href = url; a.download = name; doc.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
  return 'saved';
}

// Join it to the game. `o`: { game, flight, camera, jet, rig, world, sound, canvas, menu (the pause sheet), redraw(),
// draw() (one frame, now), fine() (`on` has changed: the picture goes to its full size, or back) }.
// Returns { on, enter(), leave(), frame(dt) }; main.js draws every frame while `on` and calls frame(dt) in place
// of the flying camera.
export function makePhoto(o) {
  const { game, flight, camera, jet, rig } = o;
  const $ = id => document.getElementById(id);
  const layer = $('photo'), row = $('photo-row'), open = $('photo-open');
  const cam = new PhotoCam();
  const P = { on: false, cam, burner: false, sweep: false, t: 0, sky0: null, enter, leave, frame };
  if (!layer || !row) return P;                 // (a page without the markup: there is no photo mode, and nothing breaks)
  // What the jet's moving parts are shown: the real flight with the stick, the rudder, the brake and the engine
  // overridden. The flight model itself is never touched: the game is frozen, and it comes back exactly as it was.
  const shown = Object.create(flight);
  shown.shift = new THREE.Vector3();            // (never "the world wrapped this frame": the trails must not be moved again while frozen)
  const fingers = [{ id: -1, x: 0, y: 0 }, { id: -1, x: 0, y: 0 }];
  const held = { ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false, Equal: false, Minus: false, KeyQ: false, KeyE: false };
  let lens = 0, tiltAt = 0;                     // which of LENSES and TILTS the buttons stand at
  const word = (id, text) => { const b = $(id); if (b?.firstChild) b.firstChild.nodeValue = text; };      // (the controller hint under the word is kept)
  const setLens = i => { lens = ((i % LENSES.length) + LENSES.length) % LENSES.length; cam.setLens(LENSES[lens].fov); word('photo-lens', LENSES[lens].name + ' lens'); };
  const setTilt = i => { tiltAt = ((i % TILTS.length) + TILTS.length) % TILTS.length; cam.setTilt(TILTS[tiltAt]); press($('photo-tilt'), TILTS[tiltAt] !== 0); };
  let moved = 0, downAt = 0, was = 0;           // (was: the controller's buttons last frame, to act on a press and not a hold)
  const press = (b, on) => { if (b) b.setAttribute('aria-pressed', String(on)); };
  const skyWord = s => (s ? s[0].toUpperCase() + s.slice(1) : 'Sky');
  const side = $('photo-side'), grid = $('photo-grid'), shutter = $('photo-shot');
  const bar = show => { row.hidden = !show; if (side) side.hidden = !show; };

  function nextSky() {
    const S = game.scenery, list = S?.skies ?? [];
    if (!list.length || typeof S.setSky !== 'function') return;
    const next = list[(list.indexOf(S.sky) + 1) % list.length];
    S.setSky(next); $('photo-sky').textContent = skyWord(next);
  }
  const setBurner = v => { P.burner = v; press($('photo-burner'), v); };
  const setSweep = v => { P.sweep = v; P.t = 0; press($('photo-sweep'), v); };

  const setGrid = v => { if (grid) grid.hidden = !v; press($('photo-lines'), v); };
  // The shutter. The picture is only to be had in the same breath as it is drawn, so one is drawn here and read at once.
  let taken = null, busy = false;               // (taken: a picture made and not handed over yet)
  const says = text => { if (shutter) { shutter.setAttribute('data-says', text); shutter.setAttribute('aria-label', text || 'Take a picture'); } };
  async function shoot() {
    if (!P.on || busy || !o.canvas?.toBlob) return null;
    busy = true;
    let came = 'failed';
    try {
      if (!taken) {
        o.draw?.();
        const blob = new Promise(done => o.canvas.toBlob(done, 'image/jpeg', 0.92));
        game.sound?.click?.();
        layer.classList?.remove('snap'); void layer.offsetWidth; layer.classList?.add('snap');
        const b = await blob;
        if (b) taken = { blob: b, name: nameOf() };
      }
      if (taken) came = await handOver(taken.blob, taken.name);
    } catch (e) { console.warn('No picture:', e); }
    if (came !== 'tap') taken = null;           // (a controller's button does not count as a tap, and the share sheet needs one: the picture is kept for it)
    busy = false;
    says(came === 'tap' ? 'Tap to save' : came === 'saved' ? 'Saved' : came === 'failed' ? 'Not saved' : '');
    if (came === 'saved' || came === 'failed') setTimeout(() => { if (!busy && !taken) says(''); }, 2200);
    return came;
  }
  P.shoot = shoot;

  function enter() {
    if (P.on || !game.started || !game.paused) return;
    P.on = true; P.t = 0; setBurner(false); setSweep(false);
    cam.begin(camera, flight.pos, rig.size ?? 1, flight.heading);
    lens = 0; tiltAt = 0; word('photo-lens', LENSES[0].name + ' lens'); press($('photo-tilt'), false);
    P.sky0 = game.scenery?.sky ?? null;
    $('photo-sky').textContent = skyWord(P.sky0); $('photo-sky').hidden = !(game.scenery?.skies?.length > 1);
    o.menu.hidden = true; layer.hidden = false; bar(true);
    document.body.classList.add('photo'); setGrid(false); taken = null; says(''); o.fine?.();
    fingers[0].id = fingers[1].id = -1; was = ~0;      // (a button still held from the menu is not a press here)
  }
  // back to the pause menu (or, `quiet`, just out of the way: the game is being resumed or ended by something else)
  function leave(quiet = false) {
    if (!P.on) return;
    P.on = false;
    document.body.classList.remove('photo'); layer.hidden = true; taken = null; o.fine?.();
    if (P.sky0 && game.scenery?.sky !== P.sky0) game.scenery.setSky(P.sky0);      // the flight's own sky again
    camera.near = 1;
    // the jet's parts and flames go back to what the frozen flight really has them doing
    shown.stickX = flight.stickX; shown.stickY = flight.stickY; shown.yawIn = flight.yawIn; shown.brake = flight.brake; shown.spool = flight.spool; shown.boost = flight.boost;
    try { jet.inputs?.update?.(1, shown); jet.update?.(0.0004, shown); } catch (e) { /* a jet with no moving parts */ }
    if (!quiet) { o.menu.hidden = false; open?.focus({ preventScroll: true }); }
    o.redraw?.();
  }

  // every frame while it is on: the controller and the keys, the jet's moving parts, then the camera
  function frame(dt) {
    const pad = pick();
    if (pad) {
      const a = pad.axes, dz = v => (Math.abs(v) > 0.14 ? v : 0), b = pad.buttons;
      cam.orbit(dz(a[0] || 0) * 300 * dt, dz(a[1] || 0) * 220 * dt);
      cam.slide(-dz(a[2] || 0) * 420 * dt, -dz(a[3] || 0) * 420 * dt, innerHeight);
      cam.zoom(Math.exp(((b[7]?.value ?? 0) - (b[6]?.value ?? 0)) * 1.5 * dt));
      let now = 0;
      for (let i = 0; i < 14; i++) if (b[i]?.pressed) now |= 1 << i;
      cam.lean(((b[15]?.pressed ? 1 : 0) - (b[14]?.pressed ? 1 : 0)) * 0.6 * dt);      // D-pad left and right lean the picture
      const hit = now & ~was; was = now;
      if (hit & 2) { leave(); return; }             // Circle
      if (hit & 1) setBurner(!P.burner);            // Cross
      if (hit & 4) setSweep(!P.sweep);              // Square
      if (hit & 8) nextSky();                       // Triangle
      if (hit & 16) bar(row.hidden);                // L1
      if (hit & 32) setLens(lens + 1);              // R1
      if (hit & 1 << 12) shoot();                   // D-pad up
      if (hit & 1 << 13) setGrid(!!grid?.hidden);   // D-pad down
    }
    cam.orbit(((held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0)) * 300 * dt, ((held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0)) * 220 * dt);
    if (held.KeyQ || held.KeyE) cam.lean(((held.KeyE ? 1 : 0) - (held.KeyQ ? 1 : 0)) * 0.6 * dt);
    if (held.Equal || held.Minus) cam.zoom(Math.exp(((held.Equal ? 1 : 0) - (held.Minus ? 1 : 0)) * 1.5 * dt));
    // the jet's moving parts: swept through their travel, or as the flight left them; the engine lit or as it was
    P.t += dt;
    const s = P.sweep, t = P.t;
    shown.stickX = s ? Math.sin(t * 1.9) : flight.stickX; shown.stickY = s ? Math.sin(t * 1.3 + 1) : flight.stickY;
    shown.yawIn = s ? Math.sin(t * 0.9 + 2) : flight.yawIn; shown.brake = s ? Math.max(0, Math.sin(t * 0.6 - 0.6)) : flight.brake;
    shown.spool = P.burner ? 1 : flight.spool; shown.boost = P.burner ? 1 : flight.boost;
    jet.inputs?.update?.(dt, shown);              // (the parts ease to their places in real time...)
    if (typeof jet.time === 'number') jet.time += dt;      // (...and the flames flicker...)
    jet.update?.(0.0004, shown);                  // (...but the trails behind are left exactly as the flight drew them)
    const land = flight.ground ? flight.ground(camera.position.x, camera.position.z) : 0;
    cam.place(camera, flight.pos, o.world.width / o.world.height, land + 1.5);
  }
  function pick() {
    const pads = navigator.getGamepads?.();
    if (pads) for (let i = 0; i < pads.length; i++) if (pads[i]?.connected) return pads[i];
    return null;
  }

  // ---- fingers and the mouse (on the layer, which covers the picture; the row's buttons take their own taps)
  const slot = id => (fingers[0].id === id ? fingers[0] : fingers[1].id === id ? fingers[1] : null);
  layer.addEventListener('pointerdown', e => {
    if (e.target.closest?.('button')) return;
    const f = fingers[0].id < 0 ? fingers[0] : fingers[1].id < 0 ? fingers[1] : null;
    if (!f) return;
    f.id = e.pointerId; f.x = e.clientX; f.y = e.clientY; moved = 0; downAt = e.timeStamp;
    layer.setPointerCapture?.(e.pointerId); e.preventDefault();
  });
  layer.addEventListener('pointermove', e => {
    const f = slot(e.pointerId);
    if (!f) return;
    const g = f === fingers[0] ? fingers[1] : fingers[0], dx = e.clientX - f.x, dy = e.clientY - f.y;
    moved += Math.abs(dx) + Math.abs(dy);
    if (g.id < 0) cam.orbit(dx, dy);                              // one finger: round the aircraft
    else {                                                        // two: pinch to zoom, and the pair moved together slides the view
      const d0 = Math.hypot(f.x - g.x, f.y - g.y), d1 = Math.hypot(e.clientX - g.x, e.clientY - g.y);
      if (d0 > 8 && d1 > 8) cam.zoom(d1 / d0);
      cam.slide(dx / 2, dy / 2, innerHeight);
    }
    f.x = e.clientX; f.y = e.clientY;
  });
  const up = e => {
    const f = slot(e.pointerId);
    if (!f) return;
    f.id = -1;
    // a tap, not a drag: the row comes back if it was hidden
    if (e.type === 'pointerup' && moved < 10 && e.timeStamp - downAt < 450 && fingers[0].id < 0 && fingers[1].id < 0 && row.hidden) bar(true);
  };
  layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up);
  layer.addEventListener('wheel', e => { cam.zoom(Math.exp(-e.deltaY * 0.0015)); e.preventDefault(); }, { passive: false });
  addEventListener('keydown', e => {
    if (!P.on) return;
    if (e.code === 'Escape') { leave(); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (e.code === 'KeyL' && !e.repeat) { setLens(lens + 1); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (e.code === 'KeyP' && !e.repeat) { shoot(); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (e.code === 'KeyG' && !e.repeat) { setGrid(!!grid?.hidden); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (e.code in held) { held[e.code] = true; e.preventDefault(); }
  }, true);
  addEventListener('keyup', e => { if (e.code in held) held[e.code] = false; });
  addEventListener('blur', () => { for (const k in held) held[k] = false; });

  open?.addEventListener('click', enter);
  shutter?.addEventListener('click', shoot);
  $('photo-lines')?.addEventListener('click', () => setGrid(!!grid?.hidden));
  $('photo-back')?.addEventListener('click', () => leave());
  $('photo-sky')?.addEventListener('click', nextSky);
  $('photo-burner')?.addEventListener('click', () => setBurner(!P.burner));
  $('photo-sweep')?.addEventListener('click', () => setSweep(!P.sweep));
  $('photo-hide')?.addEventListener('click', () => bar(false));
  $('photo-lens')?.addEventListener('click', () => setLens(lens + 1));
  $('photo-tilt')?.addEventListener('click', () => setTilt(tiltAt + 1));
  P.setLens = setLens; P.setTilt = setTilt;     // (for the checks)
  return P;
}
