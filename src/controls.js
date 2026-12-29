// Touch, controller and keyboard input, merged into one state the flight code reads.
// One-off actions (fire a missile, drop flares, next target, change view) arrive as callbacks.
// The arsenal adds three of its own: on.weapon (switch between the missile and the special weapon), on.swap
// (carry the next special weapon) and on.pick(n) (carry special weapon n, counted from 0); and two orders for a
// wingman: on.attack ("Attack my target": the B key), on.cover ("Cover me": the N key) and on.order (the next of
// the two: the controller's touchpad click or its Create button, and the one small button the arsenal puts on a
// touch screen).
// And one from the aircraft itself: on.trait(true) as its button goes down, on.trait(false) as it is let go, while `trait`
// is set (src/traits.js: the right stick's click, X, the round button over Flare).
// (Until round 7 the left stick's click was "Attack my target". A hard push on the stick clicks it, so the order
// went out unasked in a hard turn: it is off the sticks for good. Every other button was taken, so Create, which
// a thumb must leave the stick to reach, gives the order the touch button would: attack, then cover. Round 8: on
// an iPhone a double press of Create takes a screenshot and a long press records the screen, so the touchpad's
// click gives the order too, and a second press within ORDER_WAIT of the first is ignored: the two orders are
// never a double press.)

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const STICK_RADIUS = 66;          // how far the thumb travels for full stick, in CSS pixels
const HOLD = 0.3;                 // seconds: a shorter press of the target control picks the next one, a longer one looks at the target
const R3_WAIT = 0.05;             // seconds a click of the right stick waits for the left one's (both together drop flares)
const ORDER_WAIT = 0.6;           // seconds after an order from the controller in which another press gives none

// A stick's dead zone and response curve, worked on how far it is pushed rather than on each axis: it answers
// the same in every direction, and a diagonal push reaches full deflection. With `aid`, a push that is very
// nearly straight up-down or left-right is tidied onto that line, so a loop or a level turn stays clean.
// The answer is left in `out` (one shared object: read it before the next call).
const out = { x: 0, y: 0 };
function stick(x, y, dead, power, aid = 0) {
  const len = Math.hypot(x, y);
  if (len <= dead) { out.x = out.y = 0; return out; }
  const m = Math.pow(Math.min(1, (len - dead) / (1 - dead)), power) / len;
  x *= m; y *= m;
  if (aid) {
    const ax = Math.abs(x), ay = Math.abs(y), dx = aid * ay, dy = aid * ax;
    x = ax > dx ? Math.sign(x) * (ax - dx) / (1 - dx) : 0;
    y = ay > dy ? Math.sign(y) * (ay - dy) / (1 - dy) : 0;
  }
  out.x = x; out.y = y;
  return out;
}

// THE HAND, A MOMENT AHEAD (round 23). A thumb needs a tenth of a second and more for its way on the glass, and the jet answered where the thumb was, not where it was plainly going: one degree of bank after a
// tenth of a second by touch, five by the controller, seventeen by a key (tools/firsttenth.node.mjs). Now a quick movement counts for a little more than it has come yet: how fast the stick is moving, `ahead`
// seconds on. A slow one, a tremble or a thumb held still is under SLOW and changes nothing, so aiming is as it was; it stops as the thumb stops; and on the way back it can only bring the stick to its middle,
// never past it. `m`: { x, y, vx, vy }, what is remembered between frames. The answer is left in `lead`.
const SLOW = 1.3, FARTHEST = 0.45, lead = { x: 0, y: 0 };          // (of the stick's whole travel a second; the most it may add)
export const AHEAD = { touch: 0.055, pad: 0.03 };
function ahead(m, x, y, secs, dt) {
  const k = dt > 0 ? 1 / Math.max(dt, 0.008) : 0; m.vx += ((x - m.x) * k - m.vx) * 0.6; m.vy += ((y - m.y) * k - m.vy) * 0.6; m.x = x; m.y = y;
  const v = Math.hypot(m.vx, m.vy), add = v > SLOW ? Math.min(FARTHEST, (v - SLOW) * secs) / v : 0;
  lead.x = x + m.vx * add; lead.y = y + m.vy * add;
  if (lead.x * x < 0) lead.x = 0; if (lead.y * y < 0) lead.y = 0;
  return lead;
}
const way0 = () => ({ x: 0, y: 0, vx: 0, vy: 0 }), still = m => { m.x = m.y = m.vx = m.vy = 0; };

export class Controls {
  constructor({ surface, stick, knob, boost, brake, missile, flare, target, on = {} }) {
    this.state = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, targetHold: false, missileHold: 0, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
    this.on = on;
    this.pad = false; this.trait = false;
    this.padName = '';
    this._t = { stickId: null, ox: 0, oy: 0, x: 0, y: 0, lookId: null, lx: 0, ly: 0, dx: 0, dy: 0 };
    this._way = way0(); this._padWay = way0();      // (ahead)
    this._taps = new Map();
    this._btn = { boost: 0, brake: 0 };
    this._keys = new Set();
    this._prev = {};
    this._fireDown = false;
    this._look = -1;                    // how long the Target button on the screen has been held, or -1
    this._hold = 0; this._flareBoth = false; this._orderT = 0;
    this._stick = stick; this._knob = knob;

    const t = this._t;
    surface.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this._setPad(false);
      this._taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
      const r = surface.getBoundingClientRect();
      if (e.clientX - r.left < r.width * 0.5 && t.stickId === null) {
        t.stickId = e.pointerId; t.ox = e.clientX; t.oy = e.clientY; t.x = t.y = 0;
        this._drawStick(true);
      } else if (t.lookId === null) {
        t.lookId = e.pointerId; t.lx = e.clientX; t.ly = e.clientY;
      } else return;
      try { surface.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      e.preventDefault();
    });
    surface.addEventListener('pointermove', e => {
      const tap = this._taps.get(e.pointerId);          // (once it has moved it is no tap, even if it comes back to where it began)
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) >= 12) this._taps.delete(e.pointerId);
      if (e.pointerId === t.stickId) {
        let dx = e.clientX - t.ox, dy = e.clientY - t.oy;
        const len = Math.hypot(dx, dy);
        if (len > STICK_RADIUS) {            // the stick follows a thumb that slides past its edge
          t.ox += dx * (1 - STICK_RADIUS / len); t.oy += dy * (1 - STICK_RADIUS / len);
          dx = e.clientX - t.ox; dy = e.clientY - t.oy;
        }
        t.x = dx / STICK_RADIUS; t.y = dy / STICK_RADIUS;
        this._drawStick(true);
      } else if (e.pointerId === t.lookId) {
        t.dx += e.clientX - t.lx; t.dy += e.clientY - t.ly; t.lx = e.clientX; t.ly = e.clientY;
      }
    });
    const release = e => {
      // a quick touch that did not move is a tap: used to pick a target
      const tap = this._taps.get(e.pointerId);
      this._taps.delete(e.pointerId);
      // (timed by when the finger moved, not when the page got round to hearing about it, so a slow frame cannot eat a tap)
      if (tap && e.type === 'pointerup' && e.timeStamp - tap.t < 450 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12) this.on.tap?.(e.clientX, e.clientY);
      if (e.pointerId === t.stickId) { t.stickId = null; t.x = t.y = 0; this._drawStick(false); }
      if (e.pointerId === t.lookId) t.lookId = null;
    };
    surface.addEventListener('pointerup', release);
    surface.addEventListener('pointercancel', release);
    surface.addEventListener('contextmenu', e => e.preventDefault());

    const hold = (el, key) => {
      el.addEventListener('pointerdown', e => {
        this._btn[key] = 1; el.classList.add('on'); this._setPad(false);
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
        e.preventDefault();
      });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        el.addEventListener(ev, () => { this._btn[key] = 0; el.classList.remove('on'); });
      }
      el.addEventListener('contextmenu', e => e.preventDefault());
    };
    const press = this._press = (el, fn) => {
      if (!el) return;
      el.addEventListener('pointerdown', e => {
        this._setPad(false); el.classList.add('on'); fn();
        setTimeout(() => el.classList.remove('on'), 140);
        e.preventDefault();
      });
      el.addEventListener('contextmenu', e => e.preventDefault());
    };
    hold(boost, 'boost'); hold(brake, 'brake');
    // Missile: fires as it is touched; kept down, the view goes with the missile (state.missileHold, seconds: src/killcam.js)
    press(missile, () => { this._fireDown = true; this.on.missile?.(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) missile?.addEventListener?.(ev, () => { this._fireDown = false; });
    press(flare, () => this.on.flare?.());
    // Target, as Triangle is on the controller (round 20): a quick touch picks the next one, holding it looks at the target for as long as it is held
    if (target) {
      const let_ = pick => { if (this._look < 0) return; const quick = this._look <= HOLD; this._look = -1; target.classList.remove('on'); if (pick && quick) this.on.target?.(); };
      target.addEventListener('pointerdown', e => {
        this._setPad(false); this._look = 0; target.classList.add('on');
        try { target.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
        e.preventDefault();
      });
      target.addEventListener('pointerup', () => let_(true));
      for (const ev of ['pointercancel', 'lostpointercapture']) target.addEventListener(ev, () => let_(false));
      target.addEventListener('contextmenu', e => e.preventDefault());
    }

    addEventListener('keydown', e => {
      if (e.target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (e.repeat) return;
      this._keys.add(e.code);
      if (e.code === 'KeyC') this.on.camera?.();
      if (e.code === 'KeyH') this.on.hud?.();
      if (e.code === 'KeyP' || e.code === 'Escape') this.on.pause?.();
      if (e.code === 'Enter') this.on.start?.();
      if (e.code === 'KeyF') this.on.missile?.();
      if (e.code === 'KeyJ' || (e.code === 'KeyX' && !this.trait)) this.on.flare?.();          // (X is the trait's, in an aircraft whose trait has a button: src/traits.js)
      if (e.code === 'KeyX' && this.trait) this.on.trait?.(true);
      if (e.code === 'KeyT' || e.code === 'Tab') this.on.target?.();
      if (e.code === 'KeyR') this.on.weapon?.();
      if (e.code === 'KeyZ') this.on.swap?.();
      if (e.code === 'KeyB') this.on.attack?.();
      if (e.code === 'KeyN') this.on.cover?.();
      if (/^Digit[1-9]$/.test(e.code)) this.on.pick?.(+e.code.slice(5) - 1);
      if (/^Arrow|Space|Tab/.test(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => { this._keys.delete(e.code); if (e.code === 'KeyX' && this.trait) this.on.trait?.(false); });
    addEventListener('blur', () => { this._keys.clear(); if (this.trait) this.on.trait?.(false); this._btn.boost = this._btn.brake = 0; this._look = -1; this._fireDown = false; });
  }

  // Make an on-screen button fire one of the on.<name> actions when it is pressed, the way Missile and Flare do.
  bind(el, name) { this._press(el, () => this.on[name]?.()); }

  // The same for one that also wants to know when it is let go (a trait: src/traits.js): on[name](true), and on[name](false).
  held(el, name) {
    if (!el) return;
    let id = null;
    el.addEventListener('pointerdown', e => {
      this._setPad(false); if (id !== null) return; id = e.pointerId; el.classList.add('on'); this.on[name]?.(true);
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
      e.preventDefault();
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, e => { if (id === null || e.pointerId !== id) return; id = null; el.classList.remove('on'); this.on[name]?.(false); });
    el.addEventListener('contextmenu', e => e.preventDefault());
  }

  _setPad(v) {
    if (this.pad === v) return;
    this.pad = v;
    this.on.pad?.(v);
  }

  _drawStick(show) {
    const t = this._t, s = this._stick;
    s.hidden = !show;
    if (!show) return;
    s.style.transform = `translate(${t.ox}px, ${t.oy}px)`;
    this._knob.style.transform = `translate(${t.x * STICK_RADIUS}px, ${t.y * STICK_RADIUS}px)`;
  }

  // Call once a frame.
  poll(dt = 0.016) {
    const s = this.state, t = this._t, k = this._keys;
    if (t.stickId === null) { still(this._way ??= way0()); out.x = out.y = 0; } else { ahead(this._way ??= way0(), t.x, t.y, AHEAD.touch, dt); stick(lead.x, lead.y, 0.045, 1.2, 0.14); }
    let x = out.x, y = out.y;
    let yaw = 0, boost = this._btn.boost, brake = this._btn.brake, lx = 0, ly = 0, gun = k.has('KeyG'), hold = false, fire = false;
    let level = k.has('KeyQ') && k.has('KeyE');             // both yaw controls together: level the jet out

    if (k.has('ArrowLeft') || k.has('KeyA')) x -= 1;
    if (k.has('ArrowRight') || k.has('KeyD')) x += 1;
    if (k.has('ArrowDown') || k.has('KeyS')) y += 1;
    if (k.has('ArrowUp') || k.has('KeyW')) y -= 1;
    if (k.has('KeyQ')) yaw -= 1;
    if (k.has('KeyE')) yaw += 1;
    if (k.has('ShiftLeft') || k.has('ShiftRight')) boost = 1;
    if (k.has('Space')) brake = 1;

    let gp = null;
    try {
      const list = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const g of list) if (g && g.connected) { gp = g; break; }
    } catch (err) { /* blocked inside some embedded viewers */ }
    if (gp) {
      const val = i => (gp.buttons[i] ? gp.buttons[i].value : 0);
      const down = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
      ahead(this._padWay ??= way0(), gp.axes[0] ?? 0, gp.axes[1] ?? 0, AHEAD.pad, dt); stick(lead.x, lead.y, 0.08, 1.4, 0.14);          // (0.1 and 1.3 until round 22: a hand that shakes a little holds the nose on a far jet a tenth longer so, tools/sticktest.node.mjs)
      const gx = out.x, gy = out.y;
      stick(gp.axes[2] ?? 0, gp.axes[3] ?? 0, 0.12, 1.5);
      const rx = out.x, ry = out.y;
      if (gx || gy || rx || ry || gp.buttons.some(b => b.pressed)) { this.padName = gp.id; this._setPad(true); }
      if (this.pad) {
        x += gx; y += gy; lx = rx; ly = ry;
        yaw += (down(5) ? 1 : 0) - (down(4) ? 1 : 0);        // R1 / L1
        if (down(5) && down(4)) level = true;
        boost = Math.max(boost, val(7)); brake = Math.max(brake, val(6));   // R2 / L2
        gun = gun || down(0);                                 // cross
      }
      const edge = (i, fn) => { const d = down(i); if (d && !this._prev[i]) fn?.(); this._prev[i] = d; };
      edge(0, this.on.start);       // cross also leaves the title screen
      edge(1, this.on.missile);     // circle (held: the view goes with the missile)
      fire = down(1);
      edge(2, this.on.flare);       // square
      edge(12, this.on.camera);     // d-pad up
      // d-pad down: a press shows or hides the readouts (on letting go); held, it is the big map while it is held (src/bigmap.js)
      if (down(13)) { const was = this._map ?? 0; this._map = was + dt; if (was <= 0.25 && this._map > 0.25) this.on.map?.(true); }
      else { if (this._map > 0.25) this.on.map?.(false); else if (this._map > 0) this.on.hud?.(); this._map = 0; }
      edge(9, this.on.pause);       // options
      edge(15, this.on.weapon);     // d-pad right: missile or special weapon
      edge(14, this.on.swap);       // d-pad left: carry the next special weapon
      // the touchpad's click (button 17, where the controller reports it) or create: an order for the wingman,
      // "Attack my target" and then "Cover me". One press, one order: a press that follows another within
      // ORDER_WAIT gives none (a double press of Create is the phone's own screenshot).
      if (this._orderT > 0) this._orderT -= dt;
      const ord = down(17) || down(8);
      if (ord && !this._prev.order && !(this._orderT > 0)) { this._orderT = ORDER_WAIT; this.on.order?.(); }
      this._prev.order = ord;
      // (the left stick's click by itself does nothing: a hard push on the stick clicks it)
      // both sticks clicked together also drops flares
      const both = down(10) && down(11);
      if (both && !this._flareBoth) this.on.flare?.();
      this._flareBoth = both;
      // the right stick clicked by itself is the aircraft's trait, where it has one with a button (src/traits.js): a twentieth of a second after the click, so that the click of both sticks is not
      // mistaken for it, and until it is let go. In any other aircraft it changes the view, as the D-pad does (on letting go)
      const r3 = down(11), l3 = down(10);
      if (this.trait || this._r3On) {
        if (r3 && l3 && !this._r3On) this._r3 = 'both';
        else if (r3 && this._r3 !== 'both' && !this._r3On) { this._r3 = 'alone'; this._r3T = (this._r3T ?? 0) + dt; if (this._r3T >= R3_WAIT) { this._r3On = true; this.on.trait?.(true); } }
        if (!r3) { if (this._r3 === 'alone' && !this._r3On) { this.on.trait?.(true); this._r3On = true; } if (this._r3On) this.on.trait?.(false); this._r3 = null; this._r3On = false; this._r3T = 0; }
      }
      else if (r3) { this._r3 = this._r3 === 'both' || l3 ? 'both' : 'alone'; }
      else { if (this._r3 === 'alone') this.on.camera?.(); this._r3 = null; this._r3T = 0; }
      // triangle: a quick press picks the next target, holding it turns the camera to look at the target
      if (down(3)) { this._hold += dt; hold = this._hold > HOLD; }
      else { if (this._hold > 0 && this._hold <= HOLD) this.on.target?.(); this._hold = 0; }
    }

    s.x = clamp(x, -1, 1); s.y = clamp(y, -1, 1); s.yaw = level ? 0 : clamp(yaw, -1, 1); s.level = level;
    s.boost = clamp(boost, 0, 1); s.brake = clamp(brake, 0, 1);
    // High-G turn: throttle and brake held together. One thumb cannot hold two buttons, so with touch
    // it is Brake held while the stick is well over (the game this follows offers the same choice).
    const thumb = t.stickId !== null ? Math.hypot(t.x, t.y) : 0;
    s.highG = (s.boost > 0.5 && s.brake > 0.5) || (this._btn.brake > 0 && thumb > 0.55);
    if (this._look >= 0) this._look += dt;
    s.missileHold = this._fireDown || k.has('KeyF') || fire ? (s.missileHold ?? 0) + dt : 0;
    s.gun = gun; s.targetHold = hold || k.has('KeyV') || this._look > HOLD;
    s.lookX = lx; s.lookY = ly;
    s.lookActive = t.lookId !== null; s.lookDX = t.dx; s.lookDY = t.dy;
    t.dx = t.dy = 0;
    return s;
  }
}
