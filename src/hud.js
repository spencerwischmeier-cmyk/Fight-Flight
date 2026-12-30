// The parts of the display that track things in the world: target boxes, lock ring, missile warnings, radar,
// and the flight display (a pitch ladder about the horizon and a marker on where the jet is really going).
import * as THREE from 'three';
import { MSL, GUN, PLAYER_TARGET } from './combat.js';
import { WORLD } from './textures.js';
import { AMBER, EDGE, HALO, DIM, WORD, LINE, inkFor, wordAt, lineOf } from './glare.js';          // (these change with the light behind the display)

const INK = '#f6ecda', RED = '#ff5c4d';
const NM = 1852, CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const LAND = 'rgba(168,186,140,0.5)';
const DEG = Math.PI / 180;
const SIGHT = '#ffcf7a';     // the gunsight ring of a cockpit with no head-up glass
const BLUE = '#7fc4ff';      // friends
const CORNERS4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const GLASS = '#a8ffc8';     // what is written on the cockpit's head-up glass: a bright green that holds against a noon sky and glows at night
const SITE_MARKS = { gun: 'gun', missile: 'missile', radar: 'radar', fuel: 'fuel' };      // the radar's mark for each kind of ground site
const STEPS = [3, 6, 12];     // the radar's three ranges, nautical miles to its rim
const FAR_SITE = 9000;       // a ground site further off than this gets no box unless it is the chosen target (a dozen boxes on one island hid the island)
const BACK = 'rgba(8,12,18,0.5)';     // behind the glass's boxed figures
const RUNG = Array.from({ length: 91 }, (_, i) => String(i));      // the ladder's numbers, made once
const MILES = Array.from({ length: 400 }, (_, i) => (i / 10).toFixed(1));      // a distance as the display writes it, made once
const miles = m => MILES[Math.min(399, Math.round(m / NM * 10))];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// the nearest copy of something, in a world that repeats every WORLD metres
const lap = d => d - WORLD * Math.round(d / WORLD);

export class Hud {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.w = 1; this.h = 1; this.dpr = 1; this.inked = true;
    this._v = new THREE.Vector3(); this._f = new THREE.Vector3(); this._r = new THREE.Vector3();
    this._p = { x: 0, y: 0, on: false, front: false, cx: 0, cy: 0 };
    // What main.js tells the display about the rest of the game (all of it may be missing):
    this.goal = false;        // a mission objective is on: every jet left gets an off-screen arrow, not only the chosen one
    this.base = null;         // { x, y, z } the island base, when the scenery has one
    this.land = null;         // [{ x, z, radius, map }] the islands, each with a small picture of its shape for the radar
    this.terrain = false;     // low over land, or flying at a hillside
    this.marks = null;        // [{ x, y, z }] places the mission is pointing at (from the 'mission:objective' news)
    this._near = [0, 0, 0, 0, 0];        // the nearest few enemies out of sight: only those get a small arrow
    this.arrows = 0;          // how many small arrows the last frame drew (for the checks)
    this.view = 'chase';      // which camera view is up (main.js says): the ladder is full in the cockpit, sparse in the chase views
    this.ladder = true;       // the flight display can be turned off
    this.rungs = 0;           // how many rungs the last frame drew, and whether the flight-path marker was shown (for the checks)
    this.fpm = false;
    this._a = { x: 0, y: 0 };
    // The cockpit's head-up glass (main.js gives these from src/cockpit.js): its four corners in the aircraft's own
    // coordinates, and how far the whole cockpit has been carried for another aircraft's eye. From the pilot's seat
    // the flight display is drawn on that plate and nowhere else. `onGlass = false` puts it back across the picture.
    this.pane = null; this.paneAt = null; this.onGlass = true;
    this.paneEye = null;      // the pilot's eye in the aircraft's own coordinates (main.js): how wide and how high the plate is from there
    this._fitP = undefined; this._fitEye = undefined; this._kx = 1; this._ky = 1;
    this.sight = false;       // a cockpit with no head-up glass (an early jet): from the seat, a gunsight ring and nothing else
    this.ring = false;        // whether the last frame drew that ring (for the checks)
    this.drawsFriends = true; // friendly aircraft are marked here (blue ring and name, hollow blue radar mark): the arsenal's stand-ins step aside
    this.friendMarks = 0;     // how many friends the last frame ringed in the view, and marked on the radar (for the checks)
    this.friendBlips = 0;
    this.glass = false;       // whether the last frame drew the flight display on the glass (for the checks)
    this._c = [0, 0, 0, 0, 0, 0, 0, 0]; this._plate = [0, 0, 0, 0];      // the glass's corners on the screen, and the box about them
    this._lock = null; this._lockAt = 0;      // (whom the lock is on, and since when)
    this._tv = [NaN, NaN]; this._ts = ['', '']; this._fs = 0; this._font = '';
    this.glare = null;        // how bright it is behind the words (src/glare.js), and where the page's own words are (src/plates.js)
    this._six = { e: null, t: 0, at: 0, far: '', word: '' };      // who has settled behind the player, and for how long (see _onYou)
    this._behind = { m: null, word: '', x: 0, y: 0 };      // the nearest missile, and the word beside its arc with its place
    this.lesson = 0; this._wp = [0, 0, 0, 0];
    this.places = null; this.plates = []; this._g = { x: 0, y: 0, ok: true, moved: false };
    this.used = new Float32Array(240); this.usedN = 0;      // the places already written on this frame, so a lesser word is never laid over another (room)
    this.seen = 0;            // how many enemies the last frame found in the picture: with few, every box has its distance
    this.size = 1;            // how large the words are: 1, or 1.2 (src/hud-size.js)
    this.tight = 0;           // a missile is close: all but the chosen target steps back (see _warnings)
    this.word = '';           // what stands in the one place for warnings this frame: 'MISSILE', 'PULL UP'... (src/warning.js reads it)
    this.under = this.over = 0; this._asked = -1e9;      // (_margins)
    this.radar = { x: 0, y: 0, r: 42, range: 9000 };      // where the radar is and how far it reaches now: whoever draws on it asks here
    this._R = { x: 0, y: 0, rim: false, rx: 0, ry: 0, rr: 0, range: 1, fx: 0, fz: 0, px: 0, py: 0, pz: 0, k: 1, big: false };          // the plan being drawn: its middle, size and reach, and where the last place fell on it
    this.gorge = null;
    this.boss = { x: 0, y: 0, w: 110 };                   // where a big enemy's health goes (src/fortress.js): clear of the goal at the top
    this._gv = NaN; this._gs = ''; this._mv = NaN; this._ms = ''; this._hv = NaN; this._hs = '';      // G, Mach and heading as last written on the glass
  }

  // The flight display on the head-up glass, from the pilot's seat: the pitch ladder, the flight-path marker and a
  // speed tape (left, knots) and a height tape (right, feet), cut off at the edges of the plate as a real one's
  // picture is. Everything on it is placed by its direction, as far off as the sky, not by where the glass is: so
  // when G presses the pilot's head down the plate slides in the view and the ladder stays on the world.
  // Returns false when the glass is not in front of the pilot at all (looking back over a shoulder).
  _glass(camera, flight, game) {
    const g = this.g, P = this.pane, at = this.paneAt, c = this._c;
    if (this._fitP !== P || this._fitEye !== this.paneEye) this.fit(P, at, this.paneEye);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 4; i++) {
      this._f.copy(P[i]); if (at) this._f.add(at);
      const p = this._project(this._f.applyQuaternion(flight.quat).add(flight.pos), camera);
      if (!(this._v.z < -0.05)) return false;
      c[i * 2] = p.x; c[i * 2 + 1] = p.y;
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    const gw = Math.hypot(c[2] - c[0], c[3] - c[1]), box = this._plate;
    box[0] = x0; box[1] = y0; box[2] = x1; box[3] = y1;
    if (gw < 40 || x1 < 0 || x0 > this.w || y1 < 0 || y0 > this.h) return true;      // too small to read, or out of the picture
    g.save();
    g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[2], c[3]); g.lineTo(c[4], c[5]); g.lineTo(c[6], c[7]); g.closePath(); g.clip();
    const fs = Math.max(9, Math.min(16, Math.round(gw * 0.073)));      // (14 px on a phone held sideways: the plate is about 190 px wide there)
    if (fs !== this._fs) { this._fs = fs; this._font = `600 ${fs}px "Saira", system-ui, sans-serif`; }
    g.font = this._font; this.halo = true;
    this._ladder(camera, flight, true, gw);
    g.strokeStyle = GLASS; g.fillStyle = GLASS;
    // the flight-path marker, held at the edge of the plate (and fainter) when the jet is going somewhere off it
    const n = this._project(this._f.copy(flight.pos).addScaledVector(flight.forward, 1500), camera), nx = n.x, ny = n.y;
    const m = this._project(this._f.copy(flight.pos).addScaledVector(flight.path ?? flight.forward, 1500), camera);
    const apart = Math.hypot(m.x - nx, m.y - ny);
    if (m.front && apart > 5) {
      const mx = Math.min(x1 - 7, Math.max(x0 + 7, m.x)), my = Math.min(y1 - 6, Math.max(y0 + 6, m.y));
      this._bird(mx, my, smooth(5, 13, apart) * (mx !== m.x || my !== m.y ? 0.55 : 1), GLASS);
    }
    // G under the speed and Mach under the height, as words (written afresh only when they change)
    const gv = Math.round((flight.g ?? 1) * 10), mv = Math.round((flight.mach ?? 0) * 100);
    if (gv !== this._gv) { this._gv = gv; this._gs = 'G ' + (gv / 10).toFixed(1); }
    if (mv !== this._mv) { this._mv = mv; this._ms = 'M ' + (mv / 100).toFixed(2); }
    this._tape(camera, flight, -1, Math.round(flight.speed * (1 - (flight.stand || 0)) * 1.944), 10, gw, this._gs);
    this._tape(camera, flight, 1, Math.round(flight.pos.y * 3.281 / 10) * 10, 100, gw, flight.mach === undefined ? '' : this._ms);
    this._heading(camera, flight, gw);
    this._aim(camera, flight, game, gw);
    // the nose marker, in the glass's own green (the cream one is not drawn from the seat)
    if (n.front) {
      g.strokeStyle = GLASS; g.lineWidth = 1.5; g.beginPath(); g.arc(nx, ny, 6, 0, 7);
      g.moveTo(nx - 14, ny); g.lineTo(nx - 6, ny); g.moveTo(nx + 6, ny); g.lineTo(nx + 14, ny); g.moveTo(nx, ny - 6); g.lineTo(nx, ny - 11); this._stroke();
    }
    g.restore(); this.halo = false;
    g.font = '600 11px "Saira", system-ui, sans-serif'; g.lineWidth = 1.5;
    this.glass = true;
    return true;
  }

  // The chosen target and the gun on the glass, in its own green and cut off at the plate's edge like the rest: a box
  // with the distance under it, an arc that fills round it as the lock is made, a diamond in it once it is (and LOCK over
  // it); and inside gun range the pipper: a ring with a dot where the rounds will be when they get there, set ahead of
  // the target, with an arc on it that runs down as the range closes. Put the target's box in the ring and fire.
  _aim(camera, flight, game, gw) {
    const t = game?.target, g = this.g;
    if (!t || !t.alive) return;
    const d = t.pos.distanceTo(flight.pos), s = Math.max(11, gw * 0.066), p = this._project(t.pos, camera);
    g.strokeStyle = GLASS; g.fillStyle = GLASS;
    if (p.front) {
      const x = p.x, y = p.y;
      g.lineWidth = game.locked ? 2.2 : 1.5; this._rect(x - s, y - s, s * 2, s * 2);
      if (game.targetHidden || game.targetHot || game.targetDark) this._text(game.targetHot ? 'LAVA' : game.targetDark ? 'DARK' : 'CLOUD', x, y - s - 9);
      else if (game.locked) {
        g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.closePath(); this._stroke();
        this._text('LOCK', x, y - s - 9);
      } else if (game.lock > 0) { g.beginPath(); g.arc(x, y, s * 1.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.lock); this._stroke(); }
      // (its distance goes under it, or over it or to one side where the height's or the speed's own box is in the way)
      const top = y - s - (game.locked || game.targetHidden ? 22 : 9);
      if (this.room(x, y + s + 9, 26, 12)) this._text(miles(d), x, y + s + 9); else if (this.room(x, top, 26, 12)) this._text(miles(d), x, top); else this._text(miles(d), x - s - 16, y);
    }
    if (d < GUN.range) {
      const q = this._project(this._f.copy(t.vel).sub(game.player.vel).multiplyScalar(d / GUN.speed).add(t.pos), camera);
      if (!q.front) return;
      const R = Math.max(13, gw * 0.085);
      g.lineWidth = 1.2; g.beginPath(); g.arc(q.x, q.y, R, 0, 7); this._stroke();
      g.lineWidth = 3; g.beginPath(); g.arc(q.x, q.y, R - 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * d / GUN.range); this._stroke();
      g.beginPath(); g.arc(q.x, q.y, 2.2, 0, 7); g.fill();
      this.pipper = true;
    }
  }

  // How this plate compares with the one the display was laid out for (the first jet's: 14.7 degrees to either side
  // of the nose at its foot, its top 13.2 degrees up). A narrower plate brings the two tapes in toward the nose and
  // a lower one brings the heading down by the same share, so the plate's edge cuts nothing in any cockpit (round
  // 8: four of the nine cut the tapes' boxes or the heading). Worked out once for each plate, not every frame.
  fit(P, at, eye) {
    this._fitP = P; this._fitEye = eye; this._kx = 1; this._ky = 1;
    if (!P || !eye) return;
    let half = 9, top = 9;
    for (let i = 0; i < 4; i++) {
      const x = P[i].x + (at ? at.x : 0) - eye.x, y = P[i].y + (at ? at.y : 0) - eye.y, z = P[i].z + (at ? at.z : 0) - eye.z;
      if (!(z < -0.05)) return;
      half = Math.min(half, Math.abs(Math.atan2(x, -z)));
      if (i > 1) top = Math.min(top, Math.atan2(y, Math.hypot(x, z)));
    }
    this._kx = Math.min(1, Math.max(0.55, half / (14.7 * DEG))); this._ky = Math.min(1, Math.max(0.55, top / (13.15 * DEG)));
  }

  // One tape on the glass: a boxed number with a short scale beside it that runs past as the number changes.
  // It sits a few degrees to one side of the nose, in the aircraft's own frame and as far off as the sky.
  // (`under`: a word written small beneath the box: G under the speed, Mach under the height)
  _tape(camera, flight, side, value, unit, gw, under = '') {
    const az = (side < 0 ? -9.2 : 8.9) * DEG * this._kx, el = -0.8 * DEG, ce = Math.cos(el);      // (brought in on a narrow plate: fit())
    this._f.set(Math.sin(az) * ce, Math.sin(el), -Math.cos(az) * ce).applyQuaternion(flight.quat).multiplyScalar(3000).add(camera.position);
    const p = this._project(this._f, camera);
    if (!p.front) return;
    // (the height can run to five figures, the speed to four: the boxes are as wide as those need)
    const g = this.g, x = p.x, y = p.y, bw = gw * (side < 0 ? 0.19 : 0.245), bh = gw * 0.1, sp = gw * 0.055, i0 = side < 0 ? 0 : 1;
    const frac = (((value % unit) + unit) % unit) / unit, tx = x - side * (bw / 2 + 1.5);
    // a dark backing under the box and its scale: the number reads against a noon sky, and a rung of the ladder
    // passing behind does not tangle with it
    g.fillStyle = BACK; g.fillRect(x - bw / 2 - 1, y - bh / 2 - 1, bw + 2, bh + 2); g.fillRect(side < 0 ? tx - 0.5 : tx - 3.5, y - 3.2 * sp, 4, 6.4 * sp);
    this.claim(x, y + bh * 0.6, bw + 6, bh * 2.4);
    g.fillStyle = GLASS;
    g.lineWidth = 1; g.beginPath();
    for (let i = -3; i <= 3; i++) { const ty = y + (i + frac) * sp; g.moveTo(tx, ty); g.lineTo(tx - side * 3, ty); }
    this._stroke();
    g.lineWidth = 1.2; this._rect(x - bw / 2, y - bh / 2, bw, bh);
    if (this._tv[i0] !== value) { this._tv[i0] = value; this._ts[i0] = String(value); }
    this._text(this._ts[i0], x, y + 0.5);
    if (under) this._text(under, x, y + bh * 1.25);
  }

  // The heading on the glass: a boxed number near the top of the plate, and a scale under it with a tick every five
  // degrees that runs past as the jet turns (turning right the number rises, so the scale runs to the left).
  _heading(camera, flight, gw) {
    const el = 9.3 * DEG * this._ky;      // (lower on a low plate: fit())
    this._f.set(0, Math.sin(el), -Math.cos(el)).applyQuaternion(flight.quat).multiplyScalar(3000).add(camera.position);
    const p = this._project(this._f, camera);
    if (!p.front) return;
    const g = this.g, x = p.x, y = p.y, bw = gw * 0.16, bh = gw * 0.1, sp = gw * 0.07;
    const deg = ((-(flight.heading ?? 0) / DEG) % 360 + 360) % 360, value = Math.round(deg) % 360, frac = (deg % 5) / 5;
    this.claim(x, y + 4, bw + 6, bh + 14);
    g.fillStyle = BACK; g.fillRect(x - bw / 2 - 1, y - bh / 2 - 1, bw + 2, bh + 2); g.fillRect(x - 3.2 * sp, y + bh / 2 + 1, 6.4 * sp, 6);
    g.fillStyle = GLASS; g.lineWidth = 1; g.beginPath();
    for (let i = -3; i <= 4; i++) { const tx = x + (i - frac) * sp; if (Math.abs(tx - x) <= 3.1 * sp) { g.moveTo(tx, y + bh / 2 + 2); g.lineTo(tx, y + bh / 2 + 6); } }
    this._stroke();
    g.lineWidth = 1.2; this._rect(x - bw / 2, y - bh / 2, bw, bh);
    if (this._hv !== value) { this._hv = value; this._hs = String(value).padStart(3, '0'); }
    this._text(this._hs, x, y + 0.5);
  }

  // The flight-path marker: a solid dot with wings and a fin (the nose marker is the open ring).
  _bird(x, y, alpha, ink) {
    const g = this.g;
    g.globalAlpha = alpha;
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1.5; g.beginPath();
    g.moveTo(x - 12, y); g.lineTo(x - 4, y); g.moveTo(x + 4, y); g.lineTo(x + 12, y); g.moveTo(x, y - 4); g.lineTo(x, y - 9); this._stroke();
    g.beginPath(); g.arc(x, y, 4, 0, 7); g.strokeStyle = EDGE; g.lineWidth = 1; g.stroke(); g.fill(); g.lineWidth = 1.5;
    g.globalAlpha = 1;
    this.fpm = true; this._a.x = x; this._a.y = y;
  }

  // The pitch ladder: a line for the horizon and a rung every few degrees above and below it, as far off as the
  // sky itself and along the jet's own heading, so it rolls and slides just as the real horizon does. From the
  // pilot's seat it is the full ladder: a numbered rung every ten degrees and a short one between; in the chase
  // views only the horizon and the two rungs either side of it, short and faint, so it never crowds the target boxes.
  // (gw: the width of the head-up glass on the screen, when the ladder is being drawn on it: everything is sized to
  // the plate, the numbers sit in the gap in the middle of each rung, and the plate's own edge is the only limit)
  _ladder(camera, flight, seat, gw = 0) {
    const g = this.g, hdg = flight.heading ?? 0, hx = -Math.sin(hdg), hz = -Math.cos(hdg), cam = camera.position;
    const glass = gw > 0, here = (flight.pitch ?? 0) / DEG, step = seat ? 5 : 10, span = glass ? 10 : seat ? 13 : 12;
    const gap = glass ? gw * 0.075 : seat ? 30 : 36, len = glass ? gw * 0.17 : seat ? 66 : 58, a0 = this._a;
    const floor = glass ? 1e9 : seat ? this.h * 0.6 : this.h;      // (from the seat the instrument panel fills the bottom of the picture: no rungs drawn across it)
    this.rungs = 0;
    g.strokeStyle = glass ? GLASS : DIM; g.fillStyle = glass ? GLASS : DIM; g.lineWidth = glass ? 1.2 : 1;
    const alpha = glass ? 1 : seat ? 0.85 : 0.5, parts = glass ? 2 : 3;
    for (let a = Math.ceil((here - span) / step) * step; a <= here + span; a += step) {
      if (a > 85 || a < -85) continue;
      const e = a * DEG, ce = Math.cos(e), se = Math.sin(e);
      // the middle of the rung, and a point a little along it to the right: between them they give its tilt on screen
      let p = this._project(this._f.set(cam.x + hx * ce * 4000, cam.y + se * 4000, cam.z + hz * ce * 4000), camera);
      if (!p.front || p.y > floor) continue;
      a0.x = p.x; a0.y = p.y;
      p = this._project(this._f.set(cam.x + (hx * ce - hz * 0.02) * 4000, cam.y + se * 4000, cam.z + (hz * ce + hx * 0.02) * 4000), camera);
      if (!p.front) continue;
      const tilt = Math.atan2(p.y - a0.y, p.x - a0.x), level = a === 0, half = a % 10 !== 0;      // (half: the short rung between two numbered ones)
      const L = level ? (glass ? len : len * 1.7) : half ? gap + (len - gap) * 0.45 : glass ? len * 0.86 : len, tick = a > 0 ? 5 : -5;
      g.save(); g.translate(a0.x, a0.y); g.rotate(tilt);
      g.globalAlpha = alpha * (level ? 1 : half ? 0.6 : 0.8);
      g.beginPath();
      if (a < 0 && !half) {
        // below the horizon the rungs are broken lines, as on a real head-up display
        for (let sgn = -1; sgn <= 1; sgn += 2) for (let k = 0; k < parts; k++) { const x0 = gap + (L - gap) * k / parts, x1 = x0 + (L - gap) / parts - (glass ? 2.5 : 5); g.moveTo(sgn * x0, 0); g.lineTo(sgn * x1, 0); }
      } else { g.moveTo(-L, 0); g.lineTo(-gap, 0); g.moveTo(gap, 0); g.lineTo(L, 0); }
      if (!level && !half && !glass) { g.moveTo(-L, 0); g.lineTo(-L, tick); g.moveTo(L, 0); g.lineTo(L, tick); }      // the ends point at the horizon
      if (glass && level) g.lineWidth = 1.8;
      this._stroke();
      if (glass) { g.lineWidth = 1.2; if (!level && !half) this._text(RUNG[Math.abs(a)], 0, 0.5); }
      else if (seat && !level && !half) { const n = RUNG[Math.abs(a)]; this._text(n, -L - 11, 0); this._text(n, L + 11, 0); }
      g.restore();
      this.rungs++;
    }
    g.globalAlpha = 1; g.lineWidth = 1.5;
  }

  // An arrow near the screen's edge pointing at something out of sight, with a word or a distance beside it.
  // (On an oval a little inside the edge, so it keeps clear of the corners, where the thumbs and buttons are.)
  _edge(p, label) {
    const g = this.g, W = this.w, H = this.h, a = Math.atan2(-p.cy, p.cx);
    // (the oval is drawn in from the sides on a wide screen, and from top and bottom on a tall one: that is where
    // the readouts and the buttons are; on a wide screen the radar sits at the bottom in the middle)
    const x = W / 2 + Math.cos(a) * Math.min(W / 2 - 52, W * 0.33);
    let y = H / 2 + Math.sin(a) * (H > W ? Math.max(90, H / 2 - 215) : H / 2 - 50);
    if (W >= H && Math.abs(x - W / 2) < 76) y = Math.min(y, H - 136);
    if (W >= H && x < 270) y = Math.max(y, 150);
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(12, 0); g.lineTo(-6, -8); g.lineTo(-6, 8); g.closePath(); this._stroke(); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1;
    g.restore();
    this._text(label, x - Math.cos(a) * 26, y - Math.sin(a) * 20);
  }

  lap(d) { return lap(d); }

  // The chosen one's words when its box is behind the page's own: beside the nearest clear edge of them.
  _aside(far, lock, x, y, s) {
    const g = this.g, q = this.give(x, y, 30, 8, lock ? 21 : 8);
    if (!q.ok) return;
    g.globalAlpha = 1; this._text(far, q.x, q.y); if (lock) this._text(lock, q.x, q.y + 13);
  }

  // Is there room for a word `w` by `h` about (x, y)? If so it is taken, and `true`. The chosen target, a missile and a
  // kill take theirs first (claim); a word with no room is left out, for a far jet's distance is worth less than a clear picture.
  room(x, y, w, h) {
    if (this.size > 1) { w *= this.size; h *= this.size; }          // (Display size: Large, src/hud-size.js)
    if (!this.free(x, y, w, h)) return false;
    this.claim(x, y, w, h);
    return true;
  }
  free(x, y, w, h) {
    const b = this.used, x0 = x - w / 2, y0 = y - h / 2, x1 = x0 + w, y1 = y0 + h;
    for (let i = 0; i < this.usedN; i += 4) if (x0 < b[i + 2] && x1 > b[i] && y0 < b[i + 3] && y1 > b[i + 1]) return false;
    return true;
  }
  // Does a box about (x, y) lie on the page's own words? (w, h: half its width and height)
  faint(x, y, w, h) {
    const L = this.plates;
    for (let i = 0; i < L.length; i++) { const p = L[i]; if (x + w > p[0] && x - w < p[2] && y + h > p[1] && y - h < p[3]) return true; }
    return false;
  }
  // A place for a mark that would lie on them: the same place if it is clear, else the nearest that is, straight up, down or to
  // a side and still in the picture. `t` and `b`: how far the mark reaches above and below its point, `w` to either side.
  give(x, y, w, t, b) {
    const G = this._g, L = this.plates, cy = y + (b - t) / 2, hh = (t + b) / 2;
    G.x = x; G.y = y; G.ok = true; G.moved = false;
    if (!this.faint(x, cy, w, hh)) return G;
    let best = 170;
    G.ok = false; G.moved = true;
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      for (let k = 0; k < 4; k++) {
        const nx = k === 0 ? p[0] - w - 1 : k === 1 ? p[2] + w + 1 : x, ny = k === 2 ? p[1] - hh - 1 : k === 3 ? p[3] + hh + 1 : cy, d = Math.abs(nx - x) + Math.abs(ny - cy);
        if (d >= best || nx < w || nx > this.w - w || ny < hh || ny > this.h - hh || this.thumbs(nx, ny) || this.faint(nx, ny, w, hh)) continue;
        best = d; G.x = nx; G.y = ny - (b - t) / 2; G.ok = true;
      }
    }
    return G;
  }
  claim(x, y, w, h) {
    const b = this.used, i = this.usedN;
    if (i + 4 > b.length) return;
    b[i] = x - w / 2; b[i + 1] = y - h / 2; b[i + 2] = x + w / 2; b[i + 3] = y + h / 2; this.usedN = i + 4;
  }

  resize() {
    const w = this.c.clientWidth || innerWidth, h = this.c.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (w === this.w && h === this.h && dpr === this.dpr) return;          // nothing changed: keep the canvas as it is
    this.dpr = dpr; this.w = w; this.h = h;
    this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
  }

  // How far the phone's own bars push the page's buttons in, past the margins the places here were set for: upright the radar hangs under the three buttons at the top, whatever they
  // hang from. Asked of the page every two seconds (it costs a look at two boxes), for a phone says its margins when it likes.
  _margins(now) {
    if (now < this._asked + 2 && now >= this._asked) return; this._asked = now;
    const box = q => globalThis.document?.querySelector?.(q)?.getBoundingClientRect?.(), top = box('.tools'), foot = box('.pads');
    this.under = top?.height > 0 ? Math.max(0, top.top - 14) : 0; this.over = foot?.height > 0 ? Math.max(0, this.h - foot.bottom - 16) : 0;
  }

  // Where a point in the world falls on the screen, and which way it lies if it is off it.
  _project(pos, camera) {
    const v = this._v.copy(pos).applyMatrix4(camera.matrixWorldInverse), P = camera.projectionMatrix.elements, p = this._p;
    p.cx = v.x; p.cy = v.y; p.front = v.z < -1;
    const k = 1 / Math.max(-v.z, 1e-3), nx = v.x * P[0] * k, ny = v.y * P[5] * k;
    p.x = (nx * 0.5 + 0.5) * this.w; p.y = (0.5 - ny * 0.5) * this.h;
    p.on = p.front && Math.abs(nx) < 1 && Math.abs(ny) < 1;
    return p;
  }

  // Which way round the ring a thing out of the picture lies, for the place just handed to _project: ahead and above is the top,
  // left the left, below the foot; and behind is the foot too, so what comes from dead astern does not flicker from side to side
  // (a missile's arc, and whoever is locking on: src/warning.js). Which of the two at the foot it is, a word beside it says.
  _way(p) { return Math.atan2(-(p.cy - Math.max(0, this._v.z)), p.cx); }
  _wayWord(p) {
    const z = this._v.z, side = Math.abs(p.cx), foot = p.cy - Math.max(0, z) < 0;
    if (side > Math.abs(p.cy - Math.max(0, z)) * 1.2) return '';          // (at a side: the side says it)
    return !foot ? 'ABOVE' : z > 0 && z > -p.cy ? 'BEHIND' : 'BELOW';
  }
  // Somebody has settled behind the player with his nose on him (round 20): two thin amber chevrons on that ring, the way he is, and how far off. It comes
  // before the lock does: the moment to break, brake or snap round. Not while a warning is up, nor for the chosen target (his own arrow is there).
  _onYou(game, camera, flight, now, seat) {
    const S = this._six, dt = Math.min(0.1, Math.max(0, now - S.at)), g = this.g, q = flight.pos, f = flight.forward; S.at = now;
    let who = null, near = 2000;
    if (!game.player.dead && !this.word && f) for (let i = 0, E = game.enemies, n = E.length; i < n; i++) {
      const e = E[i]; if (!e.alive || e.ship || e === game.target || !e.fwd || !e.k?.burner) continue;
      const x = e.pos.x - q.x, y = e.pos.y - q.y, z = e.pos.z - q.z, d = Math.sqrt(x * x + y * y + z * z);
      if (d < near && x * f.x + y * f.y + z * f.z < -0.5 * d && x * e.fwd.x + y * e.fwd.y + z * e.fwd.z < -0.9 * d) { near = d; who = e; }
    }
    if (who && who !== S.e) { S.e = who; S.t = Math.min(S.t, 0.3); }
    S.t = who ? Math.min(1, S.t + dt) : Math.max(0, S.t - dt * 2.5);
    if (S.t < 0.5 || !S.e?.alive) return;
    const p = this._project(S.e.pos, camera); if (p.on) return;
    const a = this._way(p), R = Math.min(this.w, this.h) * 0.4, x = this.w / 2 + Math.cos(a) * R, y = this.h / 2 - this._lift(a, R, seat) + Math.sin(a) * R;
    g.save(); g.globalAlpha = Math.min(1, (S.t - 0.5) * 4); g.strokeStyle = g.fillStyle = AMBER;
    g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 2; k++) { const o = k * 7; g.moveTo(-10 + o, -8); g.lineTo(-2 + o, 0); g.lineTo(-10 + o, 8); } this._stroke(); g.restore();
    g.lineWidth = 1.5; const wx = x - Math.cos(a) * 26, wy = y - Math.sin(a) * 20;
    const far = miles(S.e.pos.distanceTo(q)); if (far !== S.far) { S.far = far; S.word = 'ON YOU ' + far; }          // (made only when it changes)
    if (this.room(wx, wy, 70, 13)) this._text(S.word, wx, wy);
    g.restore();
  }
  // How far the foot of that ring is lifted, so that it passes over the radar and not under it (wide screens, outside views).
  // Upright it is the radio's words at the foot that it stays above.
  _lift(a, R, seat) {
    const S = this.radar, s = Math.sin(a);
    if (this.h > this.w && s > 0.45) {
      const foot = this.h / 2 + R + 10, x = this.w / 2;
      for (let i = 0; i < this.plates.length; i++) { const p = this.plates[i]; if (p[0] < x && p[2] > x && p[1] > this.h / 2 + R * 0.6 && p[1] < foot) return (foot - p[1]) * smooth(0.45, 0.95, s); }
    }
    return seat || this.h > this.w || s <= 0 ? 0 : Math.max(0, this.h / 2 + R - (S.y - S.r - 14)) * smooth(0.45, 0.95, s);
  }

  // Wiping an already empty canvas still makes the browser lay the whole screen out again, so it is only
  // wiped when something has been drawn on it (on the title screen and with the readouts hidden, nothing has).
  clear() {
    if (!this.inked) return;
    this.inked = false;
    this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.c.width, this.c.height);
  }

  // While the view rides behind a missile (src/killcam.js) there is one thing to look at: brackets that close on the jet it is after, how far, how long,
  // and at the end what came of it. r: { pos, dist, secs, name, word, since, tip, land }
  ride(r, camera, now) {
    const g = this.g, W = this.w, H = this.h; inkFor(this.glare ? this.glare.look(camera, now) : 0); this.clear(); this.inked = true;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.lineWidth = 1.5; g.lineJoin = 'miter'; g.textAlign = 'center'; g.textBaseline = 'middle'; this.edge = true;
    const p = this._project(r.pos, camera), big = '600 22px "Saira", system-ui, sans-serif', small = '600 11px "Saira", system-ui, sans-serif';
    if (r.word) {          // (what came of it: for as long as the view stays)
      const x = p.on ? Math.min(W - 90, Math.max(90, p.x)) : W / 2, y = Math.max(60, (p.on ? Math.min(H - 60, p.y) : H / 2) - 54 - 12 * Math.min(1, r.since * 2));
      g.fillStyle = r.word === 'MISSED' ? INK : AMBER; g.font = big; g.globalAlpha = Math.min(1, r.since * 9); this._text(r.word, x, y); g.globalAlpha = 1; return;
    }
    if (p.on) {
      const k = 1 - smooth(120, 2600, r.dist), half = 46 - 24 * k + Math.min(60, 900 / Math.max(r.dist, 10)), a = 9 + 3 * k;          // (they close in as it nears, and open again round a jet that fills the picture)
      g.strokeStyle = g.fillStyle = r.dist < 700 ? RED : AMBER; g.lineWidth = 2; g.beginPath();
      for (let i = 0; i < 4; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, x = p.x + sx * half, y = p.y + sy * half; g.moveTo(x - sx * a, y); g.lineTo(x, y); g.lineTo(x, y - sy * a); }
      this._stroke(); g.lineWidth = 1.5; g.font = small;
      if (r.name) this._text(r.name, p.x, p.y - half - 11);
      this._text((r.dist / NM).toFixed(1), p.x, p.y + half + 12);
    }
    // how long: where the eye is already, low in the middle, and a line that runs out with it
    const y = H - Math.max(46, H * 0.13), full = Math.min(120, W * 0.2);
    g.fillStyle = g.strokeStyle = INK; g.font = big; if (r.secs < 30) this._text(r.secs.toFixed(1), W / 2, y);
    g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 - full * r.left, y + 17); g.lineTo(W / 2 + full * r.left, y + 17); this._stroke(); g.lineWidth = 1.5;
    if (r.tip) { g.font = small; g.globalAlpha = 0.85; this._text(r.tip, W / 2, y + 30); g.globalAlpha = 1; }
  }

  // Lines and words get a thin dark edge so they stay readable over bright sky and glitter.
  // (A blurred canvas shadow would do the same, but it is slow on phones.)
  _stroke() {
    const g = this.g, c = g.strokeStyle, w = g.lineWidth;
    if (this.edge && !this.halo) { lineOf(g, c, w); return; }
    if (this.edge) { g.strokeStyle = HALO; g.lineWidth = w + LINE + 2; g.stroke(); g.strokeStyle = c; g.lineWidth = w; }
    g.stroke();
  }
  _rect(x, y, w, h) { const g = this.g; g.beginPath(); g.rect(x, y, w, h); this._stroke(); }
  _text(t, x, y) {
    const g = this.g, c = g.strokeStyle, w = g.lineWidth;
    if (!this.halo) wordAt(g, t, x, y);
    else { g.strokeStyle = HALO; g.lineWidth = WORD + 1.6; g.lineJoin = 'round'; g.strokeText(t, x, y); g.lineJoin = 'miter'; g.strokeStyle = c; g.fillText(t, x, y); }
    g.strokeStyle = c; g.lineWidth = w;
  }

  // One place for warnings, high in the middle, over the targets and not across them (above the glass, from the seat),
  // and one warning in it at a time: the ground first, then a missile, then a stall. (The lock on the player is
  // src/warning.js's own, and gives way to all of them.) The notices at the top step aside while it is in use.
  _warnings(game, camera, flight, tall, seat, sill, now = 0) {
    const P = game.player;
    this.warnY = Math.round(this.h * (tall ? 0.295 : seat ? 0.195 : 0.215));
    let near = 1e9;
    const M = this._behind; M.m = null; M.word = '';
    for (const m of game.missiles) if (m.alive && m.target === PLAYER_TARGET) { const d = m.pos.distanceTo(flight.pos); if (d < near) { near = d; M.m = m; } }
    this.near = near;
    // (a missile close by: for that second and a half there is one thing to do, so everything that is not that, or the chosen target, steps back: the other boxes and
    // the friends go faint and lose their words. `tight`, 0 to 1, eased; whoever else writes on the display asks it too)
    const dt = Math.min(0.1, Math.max(0, now - (this._tightAt ?? now))); this._tightAt = now;
    this.tight += ((!P.dead && near < 2100 ? 1 : 0) - this.tight) * (1 - Math.exp(-dt * (near < 2100 ? 14 : 4))); if (this.tight < 0.02) this.tight = 0;
    const sink = -flight.forward.y * flight.speed;
    this.word = P.dead ? '' : this.terrain ? 'TERRAIN' : sink > 25 && (flight.pos.y - (flight.floor ?? 40)) / sink < 2.8 ? 'PULL UP' : near < 1e9 ? 'MISSILE' : flight.stalled ? 'STALL' : '';
    // (and it is one of the places marks give way to, as wide as the words now under it: warning.js says in `lesson`)
    const half = Math.max(95, near < 1e9 ? this.lesson : 0), wp = this._wp, i = this.plates.indexOf(wp);
    if (this.word) { this.claim(this.w / 2, this.warnY + 6, half * 2, 34); wp[0] = this.w / 2 - half; wp[1] = this.warnY - 11; wp[2] = this.w / 2 + half; wp[3] = this.warnY + (near < 1e9 ? 28 : 11); if (i < 0) this.plates.push(wp); }
    else if (i >= 0) this.plates.splice(i, 1);
    // (the word beside the nearest missile's arc has its place before any name or distance: inside the arc, or to the right of
    // the chevron where the warning itself is in the way)
    if (!M.m || P.dead) return;
    const p = this._project(M.m.pos, camera);
    if (p.on && !(seat && p.y > sill)) return;
    const word = this._wayWord(p), a = this._way(p), R = Math.min(this.w, this.h) * 0.4, my = this.h / 2 - this._lift(a, R, seat);
    if (!word) return;
    M.x = this.w / 2 + Math.cos(a) * (R - 36 - 22 * Math.abs(Math.cos(a))); M.y = my + Math.sin(a) * (R - 36);
    if (!this.room(M.x, M.y, 46, 12)) { M.x += 42; M.y = my + Math.sin(a) * (R - 13); if (!this.room(M.x, M.y, 46, 12)) return; }
    M.word = word;
  }

  // How bright it is behind the words, told to the page: its own words get the same edge (index.html).
  lit() {
    const lit = this.glare ? this.glare.level : 0, B = globalThis.document?.body;
    if (this._lit !== lit && B?.dataset) { this._lit = lit; B.dataset.glare = lit; }
  }

  // Is this place under the thumb's buttons? (They are away while a controller is in use: main.js puts `pad` on the page.)
  thumbs(x, y) { return !this.padded && x > this.w - 270 && y > this.h - (this.h > this.w ? 210 : 226); }

  // From the seat: how far down the picture the world is seen before the instrument panel begins (a level line under the
  // glass's foot). Looking off to the side there is no panel to speak of, and everything is boxed.
  sill() { return this.glass ? this._plate[3] + this.h * 0.03 : 1e9; }
  onPlate(x, y) { const b = this._plate; return x > b[0] && x < b[2] && y > b[1] && y < b[3]; }

  draw(game, camera, flight, now, seat = false) {
    const g = this.g, W = this.w, H = this.h, P = game.player;
    inkFor(this.glare ? this.glare.look(camera, now) : 0); this.places?.look(now);
    this.clear();
    this.inked = true;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.lineWidth = 1.5; g.lineJoin = 'miter'; g.textAlign = 'center'; g.textBaseline = 'middle'; this.edge = true;
    g.font = '600 11px "Saira", system-ui, sans-serif';

    // the flight display, under everything else: the ladder first
    const view = seat ? 'cockpit' : this.view;
    const sill0 = seat ? this.sill() : 1e9;          // (as the last frame had it: the glass is not drawn yet)
    this.fpm = false; this.rungs = 0; this.glass = false; this.pipper = false; this.halo = false; this.usedN = 0;
    this._warnings(game, camera, flight, H > W, seat, sill0, now);
    for (let i = 0; i < this.plates.length; i++) { const p = this.plates[i]; this.claim((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, p[2] - p[0], p[3] - p[1]); }
    // (from the seat it is on the head-up glass, when main.js has said where the glass is; null: not that way)
    const plate = !P.dead && seat && this.ladder && this.onGlass && this.pane && flight.quat ? this._glass(camera, flight, game) : null;
    const sight = seat && this.sight && !this.pane;      // no glass in this cockpit: speed and height are on its dials
    this.ring = false;
    if (plate === null && !sight && !P.dead && this.ladder && view !== 'orbit' && !this.scoped) this._ladder(camera, flight, seat);          // (scoped: he looks through a gun's own eye, src/traits/ms87.js: its cross and nothing before it)

    // where the nose is pointing
    if (!P.dead) {
      const b = this._project(this._f.copy(flight.pos).addScaledVector(flight.forward, 1500), camera);
      const nx = b.x, ny = b.y, non = b.on;
      if (b.on && sight) {
        // the gunsight: a ring 2 degrees across the nose with a pip in the middle and four ticks, in a reflector's amber
        const R = Math.max(18, H * 0.105);
        g.strokeStyle = SIGHT; g.fillStyle = SIGHT; g.lineWidth = 1.6;
        g.beginPath(); g.arc(b.x, b.y, R, 0, 7);
        for (let k = 0; k < 4; k++) { const cx = CORNERS4[k][0], cy = CORNERS4[k][1]; g.moveTo(b.x + cx * R, b.y + cy * R); g.lineTo(b.x + cx * (R + 9), b.y + cy * (R + 9)); }
        this._stroke();
        g.beginPath(); g.arc(b.x, b.y, 2, 0, 7); g.fill();
        g.lineWidth = 1.5; this.ring = true;
      } else if (b.on && !this.glass && !this.scoped) {
        g.strokeStyle = DIM; g.lineWidth = 1.25; g.beginPath(); g.arc(b.x, b.y, 6, 0, 7);
        g.moveTo(b.x - 13, b.y); g.lineTo(b.x - 6, b.y); g.moveTo(b.x + 6, b.y); g.lineTo(b.x + 13, b.y); g.moveTo(b.x, b.y - 6); g.lineTo(b.x, b.y - 11); this._stroke(); g.lineWidth = 1.5;
      }
      // ...and where the jet is really going: in a hard pull the nose leads, and this marker slides out from under
      // the nose marker to show the slip (flying straight the two sit together, so only one is drawn)
      if (flight.path && this.ladder && view !== 'orbit' && plate === null && !sight && !this.scoped) {
        const m = this._project(this._f.copy(flight.pos).addScaledVector(flight.path, 1500), camera);
        const apart = Math.hypot(m.x - nx, m.y - ny);
        // (a solid dot with wings and a fin, so it is never taken for the open ring of the nose marker)
        if (m.on && non && apart > 5) this._bird(m.x, m.y, smooth(5, 13, apart), INK);
      }
    }

    // On a mission the small arrows go to the nearest few out of sight (jets, ships and ground sites alike):
    // an arrow for every drone of a swarm would bury the picture. `cut` is how far the last of those few is.
    let cut = 0;
    this.arrows = 0;
    if (this.goal) {
      const n = this._near;
      n.fill(Infinity);
      for (const e of game.enemies) {
        if (!e.alive || e.unseen || e === game.target || this._project(e.pos, camera).on) continue;
        const far = e.pos.distanceTo(flight.pos);
        if (e.site && (far > FAR_SITE || e.fort)) continue;          // (a far-off site gets neither a box nor an arrow)
        let d = far * far;          // (worked out the same way as below, so the last of the few is never a hair outside its own limit)
        for (let i = 0; i < n.length; i++) if (d < n[i]) { const t = n[i]; n[i] = d; d = t; }
      }
      cut = n[n.length - 1];
    }

    // a box on every enemy jet, ship and ground site; the chosen one gets the lock ring. The chosen one is drawn first,
    // so its words have their place; the others are smaller the further off they are, and lose their distance when the
    // picture is full or there is no room for it. From the seat nothing is boxed through the instrument panel.
    const few = this.seen <= 4, tgt = game.target, sill = seat ? this.sill() : 1e9;
    let seen = 0; if (!game.locked) this._lock = null;
    for (let i = -1, n = game.enemies.length; i < n; i++) {
      const e = i < 0 ? tgt : game.enemies[i];
      if (!e || (i >= 0 && e === tgt)) continue;
      e.on = false;
      if (!e.alive || e.unseen) continue;
      const p = this._project(e.pos, camera), isT = e === tgt, locked = isT && game.locked;
      const dist = e.pos.distanceTo(flight.pos);
      if (e.site && !isT && dist > FAR_SITE) continue;   // a ground site a long way off: the radar and the mission's own marker are enough
      if (p.on && p.y > sill) p.on = false;
      e.sx = p.x; e.sy = p.y; e.on = p.on; if (this.scoped) { if (p.on) seen++; continue; }
      if (e.fort && !isT) { e.on = p.on && dist < e.box; continue; }          // (a part of the Nightwharf: src/fortress.js marks it, more quietly)
      if (p.on && !isT && this.great?.over?.(e.pos)) { seen++; e.on = false; continue; }          // (before a boss's own body: nothing but what he is aiming at)
      const onGlass = this.glass && isT && this.onPlate(p.x, p.y);          // (the glass has its own box for the chosen one: _aim)
      const col = locked ? RED : isT ? AMBER : INK, veiled = isT && (game.targetHidden || game.targetHot || game.targetDark);
      if (p.on) {
        seen++;
        if (onGlass) { this.claim(p.x, p.y, 40, 56); continue; }
        const s = isT ? 15 : 10 - 5 * smooth(1500, 7000, dist), t = s * (isT ? 0.45 : 0.55);
        if (isT) this.claim(p.x, p.y, 38, 62);
        else if (this.glass && this.onPlate(p.x, p.y)) g.globalAlpha = 0.6;
        else g.globalAlpha = 1 - 0.3 * smooth(2500, 7000, dist);
        if (!isT) g.globalAlpha *= 1 - 0.55 * this.tight;
        const under = this.plates.length > 0 && this.faint(p.x, p.y, s, s);          // (behind the page's own words: a ghost of a box, and its words to one side)
        if (under) g.globalAlpha *= isT ? 0.6 : 0.3;
        g.strokeStyle = col; g.fillStyle = col; g.lineWidth = isT ? 1.7 : 1.1; g.beginPath();
        for (let c = 0; c < 4; c++) {
          const sx = CORNERS[c][0], sy = CORNERS[c][1];
          g.moveTo(p.x + sx * s, p.y + sy * (s - t)); g.lineTo(p.x + sx * s, p.y + sy * s); g.lineTo(p.x + sx * (s - t), p.y + sy * s);
        }
        this._stroke(); g.lineWidth = 1.5;
        if (under) { if (isT) this._aside(miles(dist), locked ? 'LOCK' : '', p.x, p.y, s); }
        else if (isT || ((few || dist < 3000) && this.tight < 0.5 && !(this.glass && this.onPlate(p.x, p.y)) && this.room(p.x, p.y + s + 9, 24, 13))) this._text(miles(dist), p.x, p.y + s + 9);
        g.globalAlpha = 1;
        if (under) { /* (its ring would lie on the words too) */ }
        else if (veiled) { g.globalAlpha = 0.75; this._text(game.targetHot ? 'LAVA' : game.targetDark ? 'DARK' : 'CLOUD', p.x, this.faint(p.x, p.y - s - 9, 18, 6) ? p.y + s + 22 : p.y - s - 9); g.globalAlpha = 1; }      // no lock through cloud
        else if (isT) {
          if (locked) {
            // (the lock falls shut: the ring's place gives way to a square that runs in on him in a sixth of a second, and a tick at the middle of each side)
            const q = this._lock === e ? smooth(0, 0.16, now - this._lockAt) : 0, r = s + 9 - 14 * q; if (this._lock !== e) { this._lock = e; this._lockAt = now; }
            g.lineWidth = 2.6 - 1.2 * q; g.beginPath(); g.rect(p.x - r, p.y - r, r * 2, r * 2);
            for (let k = 0; k < 4; k++) { const cx = CORNERS4[k][0], cy = CORNERS4[k][1]; g.moveTo(p.x + cx * (s + 5), p.y + cy * (s + 5)); g.lineTo(p.x + cx * (s - 1), p.y + cy * (s - 1)); }
            this._stroke(); g.lineWidth = 1.5;
            this._text('LOCK', p.x, this.faint(p.x, p.y - s - 9, 14, 6) ? p.y + s + 22 : p.y - s - 9);          // (under the distance where the warning's words are over the box)
          } else if (game.lock > 0) {
            g.lineWidth = 1; g.globalAlpha = 0.4; g.beginPath(); g.arc(p.x, p.y, s + 8, 0, 7); g.stroke(); g.globalAlpha = 1;          // (the whole way round, faint, and on it how far the lock has come)
            g.lineWidth = 2.2; g.beginPath(); g.arc(p.x, p.y, s + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.lock); this._stroke(); g.lineWidth = 1.5;
          } else if (dist < (game.aim?.range ?? MSL.range) * (game.up?.eyes ?? 1)) {
            g.lineWidth = 1.1; g.globalAlpha = 0.6; g.beginPath(); g.arc(p.x, p.y, s + 8, 0, 7); this._stroke(); g.globalAlpha = 1; g.lineWidth = 1.5;
          }
        }
      } else if (!this.great?.leads?.(e) && (isT || (this.goal && dist * dist <= cut))) {          // (a boss out of the picture has one large arrow of its own: boss.js)
        // off screen: an arrow on a ring round the middle, pointing the way to turn. On a mission the nearest few
        // get one too, smaller and fainter than the chosen target's, so the last of a group is never lost.
        if (!isT) this.arrows++;
        const a = Math.atan2(-p.cy, p.cx), k = Math.min(W, H) * 0.29;
        const x = W / 2 + Math.cos(a) * k, y = H / 2 - this._lift(a, k, seat) + Math.sin(a) * k;          // (over the radar, not on it)
        g.save(); g.translate(x, y); g.rotate(a);
        if (!isT) { g.scale(0.6, 0.6); g.globalAlpha = 0.75 * (1 - 0.7 * this.tight); }
        g.fillStyle = EDGE; g.beginPath(); g.moveTo(16, 0); g.lineTo(-9, -10.5); g.lineTo(-4, 0); g.lineTo(-9, 10.5); g.closePath(); g.fill();
        g.fillStyle = col; g.beginPath(); g.moveTo(13, 0); g.lineTo(-7, -8); g.lineTo(-2, 0); g.lineTo(-7, 8); g.closePath(); g.fill();
        g.restore();
        if (isT) { g.fillStyle = col; this._text(miles(dist), x - Math.cos(a) * 24, y - Math.sin(a) * 24); }
      }
    }
    this.seen = seen;

    // friends (the fight keeps them apart from the enemies, so they are never boxed, chosen or locked): a blue ring
    // with the name under it. One flying close alongside needs no mark: the ring would only hide it.
    const FR = game.friends;
    this.friendMarks = 0;
    if (FR) for (let i = 0; i < FR.length; i++) {
      const f = FR[i];
      f.on = false;
      if (!f.alive || f.lost) continue;          // (lost: nobody knows where it is, src/mission-followlights.js)
      const p = this._project(f.pos, camera);
      if (!p.on) continue;
      f.on = true; f.sx = p.x; f.sy = p.y;
      if (!((f.dist ?? f.pos.distanceTo(flight.pos)) > 130) || this.great?.over?.(f.pos)) continue;
      g.strokeStyle = BLUE; g.fillStyle = BLUE;
      if (this.faint(p.x, p.y, 9, 9)) { g.globalAlpha = 0.35; g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); this._stroke(); g.globalAlpha = 1; this.friendMarks++; continue; }
      g.globalAlpha = 1 - 0.5 * this.tight; g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); this._stroke(); g.globalAlpha = 1;
      // (the words are made once for each friend, not every frame)
      if (this.tight < 0.5 && (f.home || this.room(p.x, p.y + 18, 58, 13))) this._text(f.home ? (f.tagHit ??= `${f.name ?? 'Friend'} (hit)`.toUpperCase()) : (f.tag ??= String(f.name ?? 'Friend').toUpperCase()), p.x, p.y + 18);
      this.friendMarks++;
    }

    // the island base: a marker on it, or an arrow the way to it when it is out of sight
    const B = this.base;
    if (B && !P.dead && !this.scoped) {
      const bx = flight.pos.x + lap(B.x - flight.pos.x), bz = flight.pos.z + lap(B.z - flight.pos.z);
      const p = this._project(this._f.set(bx, B.y, bz), camera), d = Math.hypot(bx - flight.pos.x, bz - flight.pos.z);
      g.strokeStyle = AMBER; g.fillStyle = AMBER;
      if (!this.goal && d > 12000) { /* free flight, and a long way off: the radar is enough */ }
      else if (p.on && this.thumbs(p.x, p.y)) { /* under a button: the radar has it */ }
      else if (this.great?.on && this.great.F?.dist < 4500) { /* close to a boss: the radar has it */ }
      else if (p.on) {
        const q = this.give(p.x, p.y, 30, 35, -8);
        if (q.ok) {
          g.beginPath(); g.moveTo(q.x, q.y - 20); g.lineTo(q.x - 6, q.y - 9); g.lineTo(q.x + 6, q.y - 9); g.closePath(); this._stroke();
          this._text('BASE ' + (d / NM).toFixed(1), q.x, q.y - 28); this.claim(q.x, q.y - 21, 60, 27);
        }
      } else {
        const a = Math.atan2(-p.cy, p.cx), k = Math.min(W, H) * 0.37;
        const q = this.give(W / 2 + Math.cos(a) * k, H / 2 + Math.sin(a) * k, 12, 12, 12), x = q.x, y = q.y;
        g.save(); g.translate(x, y); g.rotate(a);
        g.beginPath(); g.moveTo(11, 0); g.lineTo(-6, -7); g.lineTo(-6, 7); g.closePath(); this._stroke();
        g.restore();
        this._text('BASE', x - Math.cos(a) * 26, y - Math.sin(a) * 26);
      }
    }

    // places the mission points at: a diamond on each with how far it is, or an arrow at the screen's edge
    const M = game.hush?.on && !game.hush.marks ? null : this.marks;
    if (M && !P.dead) {
      g.strokeStyle = AMBER; g.fillStyle = AMBER;
      for (let i = 0; i < M.length; i++) {
        const m = M[i], my = m.y ?? 0, mx = flight.pos.x + lap(m.x - flight.pos.x), mz = flight.pos.z + lap(m.z - flight.pos.z);
        const p = this._project(this._f.set(mx, my, mz), camera), far = (Math.hypot(mx - flight.pos.x, my - flight.pos.y, mz - flight.pos.z) / NM).toFixed(1);
        if (p.on && this.great?.over?.(this._f)) continue;
        if (p.on) {
          const q = this.give(p.x, p.y, 14, 28, 12);
          if (!q.ok) continue;
          g.beginPath(); g.moveTo(q.x, q.y - 12); g.lineTo(q.x + 8, q.y); g.lineTo(q.x, q.y + 12); g.lineTo(q.x - 8, q.y); g.closePath(); this._stroke();
          g.beginPath(); g.arc(q.x, q.y, 1.6, 0, 7); g.fill();
          if (m.word && m.held > 0) { g.globalAlpha = 0.25 + 0.6 * Math.min(1, m.held); g.beginPath(); g.moveTo(q.x, q.y - 12); g.lineTo(q.x + 8, q.y); g.lineTo(q.x, q.y + 12); g.lineTo(q.x - 8, q.y); g.closePath(); g.fill(); g.globalAlpha = 1; }          // (the one he is turning to fills up)
          this._text(m.word ? `${m.word} ${far}` : far, m.word ? Math.min(W - 42, Math.max(42, q.x)) : q.x, q.y - 21); this.claim(q.x, q.y - 8, m.word ? 74 : 26, 40);          // (word: what it is, for a call of free flight: calls.js)
        } else this._edge(p, m.word ?? far);
      }
    }

    // inside gun range: a ring to put the nose marker on, set ahead of the target so the rounds meet it
    const tg = game.target;
    if (tg && tg.alive && !P.dead && !tg.truce && !this.scoped) {
      const d = tg.pos.distanceTo(flight.pos);
      if (d < GUN.range) {
        const tof = d / GUN.speed;
        const p = this._project(this._f.copy(tg.vel).sub(P.vel).multiplyScalar(tof).add(tg.pos), camera);
        if (p.on && !(this.glass && this.onPlate(p.x, p.y))) {          // (on the glass it is the pipper: _aim)
          g.strokeStyle = g.fillStyle = game.firing ? INK : AMBER;
          g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); this._stroke();
          g.beginPath(); g.arc(p.x, p.y, 1.6, 0, 7); g.fill();
          if (!tg.fort || !this.great?.shows?.(tg.own)) this._text('GUN', p.x + (tg.on && tg.sx > p.x && p.x > 46 ? -26 : 26), p.y);
        }
      }
    }

    const MB = this._behind;
    // missiles coming for the player: a marker on each in the picture, with a ring that closes on it as it comes; for one
    // out of it a chevron on the ring round the middle, with an arc that grows from a sliver to a wide red band. So how
    // near it is and which way to break are seen, not read; the words are in the one place for warnings (_warnings).
    for (const m of game.missiles) {
      if (!m.alive || m.target !== PLAYER_TARGET) continue;
      const d = m.pos.distanceTo(flight.pos), p = this._project(m.pos, camera), k = 1 - smooth(500, 3200, d);          // (k: 0 far off, 1 on us)
      g.strokeStyle = RED; g.fillStyle = RED;
      if (p.on && !(seat && p.y > sill)) {          // (from the seat, one down behind the instrument panel is out of the picture too)
        g.lineWidth = 2; g.beginPath(); g.moveTo(p.x, p.y - 9); g.lineTo(p.x + 9, p.y); g.lineTo(p.x, p.y + 9); g.lineTo(p.x - 9, p.y); g.closePath(); this._stroke();
        g.beginPath(); g.arc(p.x, p.y, 40 - 26 * k, 0, 7); this._stroke(); g.lineWidth = 1.5;
      } else {
        const a = this._way(p), R = Math.min(W, H) * 0.4, half = 0.12 + 0.3 * k, my = H / 2 - this._lift(a, R, seat);
        // (a thin line, and on it a blade that is widest the way it comes from and thicker the nearer it is)
        g.lineWidth = 1.6; g.beginPath(); g.arc(W / 2, my, R, a - half - 0.07, a + half + 0.07); this._stroke();
        const deep = 2 * (R + 1 - 4 - 3.5 * k) - (R + 1) * Math.cos(half); g.beginPath(); g.arc(W / 2, my, R + 1, a - half, a + half); g.quadraticCurveTo(W / 2 + Math.cos(a) * deep, my + Math.sin(a) * deep, W / 2 + Math.cos(a - half) * (R + 1), my + Math.sin(a - half) * (R + 1)); g.fill();
        g.save(); g.translate(W / 2 + Math.cos(a) * (R - 13 - 2 * k), my + Math.sin(a) * (R - 13 - 2 * k)); g.rotate(a);
        g.lineWidth = 2.2; g.beginPath(); g.moveTo(-6, -11); g.lineTo(5, 0); g.lineTo(-6, 11); this._stroke(); g.lineWidth = 1.5;
        g.restore();
        if (m === MB.m && MB.word) this._text(MB.word, MB.x, MB.y);
      }
    }
    this._onYou(game, camera, flight, now, seat);
    // badly hit: a red bar down either side of the picture, longer the worse it is, breathing slowly (faster near the end)
    if (P.damage >= 60 && !P.dead) {
      const half = H * (0.08 + 0.24 * Math.min(1, (P.damage - 60) / 40));
      g.strokeStyle = RED; g.lineWidth = 4; g.globalAlpha = 0.55 + 0.35 * Math.sin(now * (P.damage >= 85 ? 9 : 4));
      g.beginPath(); g.moveTo(5, H / 2 - half); g.lineTo(5, H / 2 + half); g.moveTo(W - 5, H / 2 - half); g.lineTo(W - 5, H / 2 + half); g.stroke();
      g.globalAlpha = 1; g.lineWidth = 1.5;
    }
    // the word itself, in the one place, blinking; or, when nothing is wrong, that a high-G turn is being pulled
    if (this.word) {
      const fast = this.word === 'MISSILE' ? this.near < 900 : true;
      if (Math.sin(now * (fast ? 30 : 17)) > -0.4) { g.fillStyle = RED; g.font = '600 16px "Saira", system-ui, sans-serif'; this._text(this.word, W / 2 - (this.word === 'MISSILE' ? 32 : 0), this.warnY); g.font = '600 11px "Saira", system-ui, sans-serif'; }
    } else if (!P.dead && (flight.snap ?? 0) > 0.3 && !this.glass) { g.fillStyle = AMBER; this._text('SNAP TURN', W / 2, this.warnY); }
    else if (!P.dead && flight.highG > 0.5 && !this.glass) { g.fillStyle = AMBER; this._text('HIGH-G', W / 2, this.warnY); }

    this._page(P, seat && this.ladder && this.onGlass && !!this.pane, !!this.word || !!this.mapUp);
    this.friendBlips = 0;
    const S = this.radar, tall = H > W, rr = Math.min(42, H * 0.11); if (tall) this._margins(now);
    S.r = rr; S.x = tall ? W - rr - 18 : W / 2; S.y = tall ? 92 + this.under + rr : H - rr - 16;
    // a big enemy's health: at the foot beside the radar on a wide screen, above the thumbs on a tall one (src/fortress.js)
    this.boss.w = tall ? 150 : 112; this.boss.x = tall ? W / 2 - 75 : S.x - rr - 16 - this.boss.w; this.boss.y = tall ? (seat ? H * 0.608 : H - 296 - this.over) : H - 26;          // (from the seat upright: on the coaming, over the screens)
    this._reach(game, flight, now);
    if (!seat && !this.mapUp && !this.scoped && !this.noPlan) this._plan(game, flight, now, S.x, S.y, rr, S.range, false);              // from the pilot's seat, the left-hand screen is the radar
  }

  // What the display asks of the page, written only when it changes: how full the damage bar is, whether speed and height
  // are up on the glass (then the page's own are put away), and that the notices at the top wait for a warning.
  _page(P, glass, warn) {
    const D = typeof document === 'undefined' ? null : document;
    if (!D?.body?.classList) return;
    this.padded = !!D.body.classList.contains?.('pad');
    const hull = Math.min(1, (P.damage ?? 0) / 100);
    if (this._hull !== hull) { this._hull = hull; D.getElementById('s-hull')?.style?.setProperty?.('--f', hull.toFixed(2)); }
    if (this._up !== glass) { this._up = glass; D.body.classList.toggle('on-glass', glass); }
    this.lit();
    if (this._wait !== warn) { this._wait = warn; D.body.classList.toggle('warned', warn); }
  }

  // How far the radar reaches: three steps (nautical miles to the rim), by how fast the jet is going (half a minute of
  // flight ahead) and how far off the nearest enemy is. In close, the fight fills it; with nobody near it looks far out.
  // It waits before it steps in, so it does not hunt between two, and it slides from one to the next.
  _reach(game, flight, now) {
    const S = this.radar;
    let near = 1e9;
    for (const e of game.enemies) if (e.alive) near = Math.min(near, Math.hypot(lap(e.pos.x - flight.pos.x), lap(e.pos.z - flight.pos.z)));
    let need = Math.max(near < 1e9 ? Math.min(near * 1.25, STEPS[2] * NM) : STEPS[1] * NM * 0.8, flight.speed * 18);
    const t = game.target;          // (and the chosen one is always on it)
    if (t && t.alive) need = Math.max(need, Math.min(STEPS[2] * NM, Math.hypot(lap(t.pos.x - flight.pos.x), lap(t.pos.z - flight.pos.z)) * 1.08));
    let i = need > STEPS[1] * NM ? 2 : need > STEPS[0] * NM ? 1 : 0;
    if (S.step === undefined) { S.step = i; S.range = STEPS[i] * NM; S.at = now; }
    if (i > S.step || (i < S.step && need < STEPS[i] * NM * 0.85)) { if (i > S.step || now - S.at > 2) { S.step = i; S.at = now; } } else if (i === S.step) S.at = now;
    const dt = Math.min(0.1, Math.max(0, now - (S.t ?? now)));
    S.t = now; S.range += (STEPS[S.step] * NM - S.range) * Math.min(1, dt * 5);
  }

  // The picture from above, nose up: the radar, and the same thing large (src/bigmap.js) with words on it.
  _plan(game, flight, now, rx, ry, rr, range, big) {
    const g = this.g, R = this._R, B = this.base, M = this.marks, FR = game.friends;
    R.rx = rx; R.ry = ry; R.rr = rr; R.range = range; R.big = big; R.k = big ? 1.7 : 1;
    R.fx = -Math.sin(flight.heading); R.fz = -Math.cos(flight.heading); R.px = flight.pos.x; R.py = flight.pos.y; R.pz = flight.pos.z;
    this.edge = false;
    g.fillStyle = big ? 'rgba(10,15,22,0.82)' : 'rgba(9,13,19,0.62)'; g.strokeStyle = 'rgba(246,236,218,0.46)'; g.lineWidth = big ? 1.5 : 1.2;      // (dark enough that the blips read over the sun's road on the sea)
    g.beginPath(); g.arc(rx, ry, rr, 0, 7); g.fill(); g.stroke();
    g.globalAlpha = big ? 0.3 : 0.2; g.beginPath();
    for (let k = big ? 3 : 1, i = 1; i <= k; i++) { const q = rr * i / (k + 1); g.moveTo(rx + q, ry); g.arc(rx, ry, q, 0, 7); }
    g.stroke(); g.globalAlpha = 1;
    // land: each island's own shape, turned with the radar (drawn under the own-jet mark and the blips)
    const L = this.land;
    if (L && L.length) {
      g.save(); g.beginPath(); g.arc(rx, ry, rr - 1, 0, 7); g.clip();
      for (let i = 0; i < L.length; i++) {
        const s = L[i], dx = lap(s.x - R.px), dz = lap(s.z - R.pz);
        if (dx * dx + dz * dz > (range + s.radius * 1.5) * (range + s.radius * 1.5)) continue;
        const x = (dx * -R.fz + dz * R.fx) / range, y = -(dx * R.fx + dz * R.fz) / range, k = s.radius / range * rr;
        g.save(); g.translate(rx + x * rr, ry + y * rr); g.rotate(flight.heading);
        if (s.map) g.drawImage(s.map, -k, -k, k * 2, k * 2);
        else { g.fillStyle = LAND; g.beginPath(); g.arc(0, 0, k * 0.7, 0, 7); g.fill(); }
        g.restore();
      }
      if (big) this._gorge(rx, ry, rr, range);
      g.restore();
    }
    // the player's own jet
    const o = big ? 1.5 : 1;
    g.fillStyle = INK; g.beginPath(); g.moveTo(rx, ry - 5 * o); g.lineTo(rx + 4 * o, ry + 4 * o); g.lineTo(rx, ry + 2 * o); g.lineTo(rx - 4 * o, ry + 4 * o); g.closePath(); g.fill();
    if (B) this._blip(B, AMBER, 2.2, false, 'base');
    if (M) for (let i = 0; i < M.length; i++) this._blip(M[i], AMBER, 2.2, false, 'mark');
    for (const e of game.enemies) {
      if (!e.alive || e.unseen || (e.fort && e !== game.target && e !== game.fortress?.mark && e !== game.cruiser?.mark && e !== game.submarine?.mark)) continue;
      const isT = e === game.target;
      this._blip(e.pos, isT ? (game.locked ? RED : AMBER) : INK, 2.4, isT, e.site ? (SITE_MARKS[e.kind] ?? 'site') : e.ship ? 'ship' : e.kind, e);
    }
    // friends: a hollow blue ring (an enemy is a solid blip, so the two never read alike)
    if (FR) for (let i = 0; i < FR.length; i++) {
      const f = FR[i];
      if (!f.alive || f.lost) continue;
      this._place(f.pos);
      g.strokeStyle = BLUE; g.lineWidth = 1.5; g.beginPath(); g.arc(R.x, R.y, 3.2 * (big ? 1.4 : 1), 0, 7); g.stroke();
      this.friendBlips++;
    }
    // missiles coming for the player: a red dart along its own way, blinking, over everything else
    if (Math.sin(now * 20) > -0.3) for (const m of game.missiles) if (m.alive && m.target === PLAYER_TARGET) this._blip(m.pos, RED, 1.9, false, 'incoming', m);
    // how far the rim is, in nautical miles
    if (!big) { const n = STEPS[this.radar.step ?? 1]; g.fillStyle = INK; g.globalAlpha = 0.85; g.font = '600 11px "Saira", system-ui, sans-serif'; this._text(RUNG[n], rx + rr * 0.78, ry + rr * 0.78); g.font = '600 11px "Saira", system-ui, sans-serif'; g.globalAlpha = 1; }
    g.lineWidth = 1.5; this.edge = true;
  }

  // Where a place falls on the plan being drawn (this._R x and y); beyond its rim it is held just inside it.
  _place(pos) {
    const R = this._R, dx = lap(pos.x - R.px), dz = lap(pos.z - R.pz);
    let x = (dx * -R.fz + dz * R.fx) / R.range, y = -(dx * R.fx + dz * R.fz) / R.range;
    const l = Math.hypot(x, y);
    R.rim = l > 0.94;
    if (R.rim) { x *= 0.94 / l; y *= 0.94 / l; }
    R.x = R.rx + x * R.rr; R.y = R.ry + y * R.rr;
    return R;
  }

  // A blip, told apart by its shape: a jet is a small dart that points the way it is flying, an ace a diamond, a heavy
  // or a gunship a square, a drone a speck, a ship a long bar, a ground site a cross (or its own mark), a place the
  // mission points at a hollow diamond, the base a triangle. A short stem up or down says that a jet is well above
  // the player or below. Anything beyond the radar's range sits faint on its rim, so a wave arriving from 20 km still
  // shows which way to turn.
  _blip(pos, col, size, ring, kind, e = null) {
    const g = this.g, R = this._place(pos), bx = R.x, by = R.y;
    size *= R.k;
    if (R.rim) g.globalAlpha = 0.55;
    g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath();
    let hollow = false;
    if (kind === 'ace') { const d = size + 1.6; g.moveTo(bx, by - d); g.lineTo(bx + d, by); g.lineTo(bx, by + d); g.lineTo(bx - d, by); g.closePath(); }
    else if (kind === 'heavy' || kind === 'gunship' || kind === 'skimmer') g.rect(bx - size - 0.8, by - size - 0.8, size * 2 + 1.6, size * 2 + 1.6);
    else if (kind === 'base') { const d = size + 1.5; g.moveTo(bx, by - d); g.lineTo(bx + d, by + d); g.lineTo(bx - d, by + d); g.closePath(); }
    else if (kind === 'ship') g.rect(bx - size - 2.6, by - size * 0.55, size * 2 + 5.2, size * 1.1);
    else if (kind === 'site' || kind === 'gun') { const d = size + 1.6, t = size * 0.45; g.rect(bx - d, by - t, d * 2, t * 2); g.rect(bx - t, by - d, t * 2, d * 2); }
    // the other ground sites, each its own outline: a missile battery an arrowhead, a radar a ring with a dot, a fuel
    // store a hollow square
    else if (kind === 'missile') { const d = size + 1.8; g.moveTo(bx, by - d - 0.6); g.lineTo(bx + d, by + d); g.lineTo(bx, by + d * 0.35); g.lineTo(bx - d, by + d); g.closePath(); }
    else if (kind === 'radar') { g.arc(bx, by, size + 1.8, 0, 7); g.stroke(); g.beginPath(); g.arc(bx, by, 1, 0, 7); }
    else if (kind === 'fuel') { const d = size + 1.8; g.rect(bx - d, by - d, d * 2, d * 2); hollow = true; }
    else if (kind === 'mark') { const d = size + 2.2; g.moveTo(bx, by - d); g.lineTo(bx + d, by); g.lineTo(bx, by + d); g.lineTo(bx - d, by); g.closePath(); hollow = true; }
    else if (kind === 'drone' || R.rim || !e?.vel) g.arc(bx, by, kind === 'drone' ? size * 0.62 : size, 0, 7);
    else {
      // which way it is flying, as the plan is turned
      const vx = e.vel.x * -R.fz + e.vel.z * R.fx, vy = -(e.vel.x * R.fx + e.vel.z * R.fz), l = Math.hypot(vx, vy) || 1, c = vx / l, s = vy / l;
      const n = size * 1.75, w = size * (kind === 'incoming' ? 0.7 : 1.15), t = size * 1.15;
      g.moveTo(bx + c * n, by + s * n); g.lineTo(bx - c * t - s * w, by - s * t + c * w);
      if (kind !== 'incoming') g.lineTo(bx - c * t * 0.4, by - s * t * 0.4);
      g.lineTo(bx - c * t + s * w, by - s * t - c * w); g.closePath();
    }
    if (hollow) g.stroke(); else g.fill();
    if (e && !e.ship && !R.rim && kind !== 'incoming') {
      const up = pos.y - R.py;
      if (Math.abs(up) > 450) { const q = up > 0 ? -1 : 1; g.beginPath(); g.moveTo(bx, by + q * (size + 1)); g.lineTo(bx, by + q * (size + 5)); g.stroke(); }
    }
    if (ring) { g.lineWidth = 1.5; g.beginPath(); g.arc(bx, by, size + 3.5, 0, 7); g.stroke(); }
    g.lineWidth = 1.5; g.globalAlpha = 1;
  }

  // The gorge, as a line along its floor (the big map only; `gorge` is game.scenery.gorge, handed over by src/bigmap.js).
  _gorge(rx, ry, rr, range) {
    const G = this.gorge, g = this.g, R = this._R;
    if (!G || !G.length) return;
    g.strokeStyle = 'rgba(255,214,150,0.9)'; g.lineWidth = 1.6; g.beginPath();
    for (let i = 0; i < G.length; i += 3) {
      const dx = lap(G[i].x - R.px), dz = lap(G[i].z - R.pz), x = rx + (dx * -R.fz + dz * R.fx) / range * rr, y = ry - (dx * R.fx + dz * R.fz) / range * rr;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
  }
}
