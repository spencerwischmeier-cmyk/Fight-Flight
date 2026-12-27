// Menus by controller and keyboard.
//
// Whenever a panel is up (the title screen, the pause menu, a briefing, the hangar...) the D-pad, the left stick and
// the arrow keys move a ring among its buttons, to the nearest one that way. Cross or Enter presses the button in
// the ring; Circle or Escape goes back. While flying with no panel up this does nothing, and reads no controller.
//
// What counts as a panel: a <section> directly inside <body> that is showing and either fills the screen or, away
// from the flying (on the title screen, in the hangar), has a button in it. Anything directly inside <body> marked
// data-panel counts too. When several are up the top one gets the controller: the highest z-index, then the latest
// in the page. (A small <section> that shows during the flight is a readout, not a menu, and is left alone.)
// What a panel can say about itself, in its markup:
//   focus a button when the panel opens (button.focus()): the ring starts there, and follows the focus if it is moved
//   data-first on a button   otherwise the ring starts there (or on the first button that is not the back button)
//   data-back on a button    Circle and Escape press it
//   data-rows on a block     rows of unlike length in it: up and down always find the next row, however far along its nearest button is
//   data-strip on a block    a row of which one is chosen (aria-pressed="true"): coming into it from outside, the ring lands on that one
//   data-up, data-down       (a selector, on a button or a block round it) where up and down lead when no button stands straight that way
//   data-quick on the panel  Cross presses the first button straight away, even before the ring is out (the title screen)
// Buttons that are hidden, disabled or aria-disabled="true" are passed over. The ring is the class "navfocus".

const HOLD = 0.42, REPEAT = 0.13;        // seconds a direction is held before it repeats, then between repeats
const PUSH = 0.6, LET_GO = 0.35;         // how far the stick must go to count as a direction, and come back to end it
const CROSS = 1, CIRCLE = 2, UP = 4, DOWN = 8, LEFT = 16, RIGHT = 32, WAYS = UP | DOWN | LEFT | RIGHT;
const BUTTONS = 'button, [role="button"], a[href], input, select';

// Which box is nearest to box number `from`, going the way (dx, dy) points: (1,0) right, (0,-1) up and so on?
// boxes are { x, y, w, h } with y running down the screen. Returns its number, or -1 if there is nothing that way.
// A box straight ahead (overlapping ours across the way) beats a closer one off to the side.
// `any`: however far round to the side it is, as long as it lies wholly that way (see data-rows).
export function nearest(boxes, from, dx, dy, any = false) {
  const a = boxes[from];
  if (!a) return -1;
  const ax = a.x + a.w / 2, ay = a.y + a.h / 2;
  let best = -1, bestScore = Infinity;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (i === from || !b) continue;
    const cx = b.x + b.w / 2 - ax, cy = b.y + b.h / 2 - ay;
    const ahead = cx * dx + cy * dy, aside = Math.abs(cx * dy) + Math.abs(cy * dx);      // centre to centre
    if (ahead < 1) continue;                                   // level with us, or behind
    // edge to edge: the gap ahead, and how far out of line it sits (0 when the two overlap across the way)
    const gap = dx ? (dx > 0 ? b.x - (a.x + a.w) : a.x - (b.x + b.w)) : (dy > 0 ? b.y - (a.y + a.h) : a.y - (b.y + b.h));
    const off = dx ? Math.max(0, b.y - (a.y + a.h), a.y - (b.y + b.h)) : Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w));
    if (off > 0 && (any ? gap < 0 : aside > ahead * 1.2)) continue;              // too far round to the side to be "that way"
    const score = (off > 0 ? 1e6 : 0) + Math.max(0, gap) + off * 2.5 + aside * 0.01;      // (in line always comes first)
    if (score < bestScore) { bestScore = score; best = i; }
  }
  return best;
}

// The same up or down inside a block of rows (data-rows): what is straight ahead in it, else the next row's nearest
// button, and only then something outside it. `inside(i)`: is box i in the block?
export function inRows(boxes, from, dy, inside) {
  const i = nearest(boxes, from, 0, dy);
  if (i >= 0 && inside(i)) return i;
  const k = nearest(boxes.map((b, n) => (inside(n) ? b : null)), from, 0, dy, true);
  return k >= 0 ? k : i;
}

// Does box number `i` stand straight above or below box `from`? (Where it does not, a way that the page names itself comes first: data-up, data-down.)
export const straight = (boxes, from, i) => { const a = boxes[from], b = boxes[i]; return !!a && !!b && a.x < b.x + b.w && b.x < a.x + a.w; };

// Can this button be pressed right now?
function usable(el) {
  return !!el && el.isConnected && !el.disabled && el.getAttribute('aria-disabled') !== 'true' && el.getClientRects().length > 0;
}

function hasButton(panel) {
  for (const el of panel.querySelectorAll(BUTTONS)) if (usable(el)) return true;
  return false;
}

// Bring a button into view inside a panel that scrolls (the pause menu on a phone held upright).
// (scrollIntoView would do it, but it can also drag the whole page sideways, and the page cannot be dragged back.)
function reveal(el, panel) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) {
      const r = el.getBoundingClientRect(), b = p.getBoundingClientRect();
      // (round 7: upright, the pause menu's buttons stay at the foot of the screen while its rows scroll under them:
      // a row is in view only above that block, so the ring never rests on a row hidden behind the buttons)
      let foot = b.bottom;
      for (const s of p.querySelectorAll?.('.btns') ?? []) if (!s.contains(el) && getComputedStyle(s).position === 'sticky') foot = Math.min(foot, s.getBoundingClientRect().top);
      if (r.top < b.top + 10) p.scrollTop -= b.top + 10 - r.top;
      else if (r.bottom > foot - 10) p.scrollTop += r.bottom - (foot - 10);
    }
    if (p === panel) break;
  }
}

export class PadNav {
  // first(panel): the button the ring should start on, or null for the panel's own choice.
  // back(panel): go back from this panel and return true, or return false to leave it to the panel's data-back button.
  // moved(): the ring went to another button (for a sound).
  constructor({ first, back, moved } = {}) {
    this.first = first; this.back = back; this.moved = moved;
    this.panel = null;          // the panel that has the controller, or null while flying
    this.focus = null;          // the button in the ring
    this.show = false;          // is the ring out? Only once a controller or the keyboard is used; a touch puts it away
    this.held = false;          // a button pressed in a menu is still down, so the flying must not act on it too
    this._last = new WeakMap(); // panel -> the button the ring was on when it was last up
    this._fits = new WeakMap(); // section -> does it fill the screen (looked at twice a second at most)
    this._clock = 0;
    this._prev = 0; this._fresh = false;          // what was down last frame; a new panel starts with "all of it"
    this._way = 0; this._wait = 0; this._stick = 0;
    this._els = []; this._boxes = [];
    addEventListener('keydown', e => this._key(e), true);          // ahead of the flying keys, so a menu can keep a key to itself
    // a part of the game that moves the browser's focus to one of its buttons moves the ring with it
    addEventListener('focusin', e => {
      const el = e.target;
      if (this.show && this.panel && el !== this.focus && el instanceof Element && this.panel.contains(el) && el.matches(BUTTONS) && usable(el)) this._ring(el);
    });
    for (const type of ['pointerdown', 'touchstart']) addEventListener(type, () => this._touched(), { capture: true, passive: true });
  }

  // True while a menu has the controller: the flying should not fire, change view and so on.
  get busy() { return this.panel !== null || this.held; }

  // Start a panel afresh next time: the ring goes to its first button, not to where it was.
  forget(panel) { if (panel) this._last.delete(panel); }

  // Call once a frame, before the flying controls are read.
  update(dt) {
    this._clock += dt;
    const panel = this._top();
    if (panel !== this.panel) this._enter(panel);
    if (!panel && !this.held) return;                           // flying: nothing to do
    // the screen inside the panel changed and took the ringed button with it: start again on the new one
    if (panel && this.show && !usable(this.focus)) this._ring(this._start());
    let down = 0, pad = null;
    try {
      const list = navigator.getGamepads ? navigator.getGamepads() : [];
      for (let i = 0; i < list.length; i++) if (list[i] && list[i].connected) { pad = list[i]; break; }
    } catch (e) { /* blocked inside some embedded viewers */ }
    if (pad) {
      const b = pad.buttons, on = i => !!(b[i] && b[i].pressed);
      if (on(0)) down |= CROSS;
      if (on(1)) down |= CIRCLE;
      if (on(12)) down |= UP;
      if (on(13)) down |= DOWN;
      if (on(14)) down |= LEFT;
      if (on(15)) down |= RIGHT;
      // the left stick: one push is one step (and repeats if held); it must come back to the middle before the next
      const x = pad.axes[0] || 0, y = pad.axes[1] || 0, far = Math.max(Math.abs(x), Math.abs(y));
      if (far < LET_GO) this._stick = 0;
      else if (!this._stick && far > PUSH) this._stick = Math.abs(x) > Math.abs(y) ? (x > 0 ? RIGHT : LEFT) : (y > 0 ? DOWN : UP);
      down |= this._stick;
    }
    if (this._fresh) { this._fresh = false; this._prev = down; }      // held over from the flying, or from the last panel: not a new press
    const pressed = down & ~this._prev;
    this._prev = down;
    if (!(down & (CROSS | CIRCLE))) this.held = false;
    if (!panel) return;                                         // only waiting for the button to be let go
    if (pressed & WAYS) {
      this._way = pressed & UP ? UP : pressed & DOWN ? DOWN : pressed & LEFT ? LEFT : RIGHT;
      this._wait = HOLD;
      this._go(this._way);
    } else if (this._way && (down & this._way)) {
      this._wait -= dt;
      if (this._wait <= 0) { this._wait = REPEAT; this._go(this._way); }
    } else this._way = 0;
    if (pressed & CROSS) { this.held = true; this._press(); }
    else if (pressed & CIRCLE) { this.held = true; this._back(); }
  }

  // The panel on top, or null.
  // (asked every frame, flying or not: which parts of the page could be a panel is looked up twice a second, and in
  // between only those few are asked whether they are hidden, so in flight, with every one hidden, it is next to nothing)
  _top() {
    if (!this._could || this._clock - this._couldAt > 0.5) {
      this._could = []; this._couldAt = this._clock;
      const kids = document.body.children;
      for (let i = 0; i < kids.length; i++) if (kids[i].tagName === 'SECTION' || kids[i].hasAttribute('data-panel')) this._could.push(kids[i]);
    }
    const list = this._could;
    let top = null, topZ = -Infinity, W = 0, H = 0, flying = false;
    for (let i = 0; i < list.length; i++) {
      const el = list[i];
      if (el.hidden) continue;
      if (!W) { W = innerWidth; H = innerHeight; flying = document.body.classList.contains('flying'); }
      let f = this._fits.get(el);
      if (!f) this._fits.set(el, f = { at: -1, ok: false, z: 0 });
      if (f.at < 0 || this._clock - f.at > 0.5 || f.w !== W || f.h !== H || f.flying !== flying) {
        const r = el.getBoundingClientRect();
        f.at = this._clock; f.w = W; f.h = H; f.flying = flying;
        f.ok = r.width > 0 && (el.hasAttribute('data-panel') || (r.width >= W * 0.8 && r.height >= H * 0.8) || (!flying && hasButton(el)));
        f.z = parseInt(getComputedStyle(el).zIndex, 10) || 0;
      }
      if (f.ok && f.z >= topZ) { top = el; topZ = f.z; }
    }
    return top;
  }

  _enter(panel) {
    if (this.focus) this.focus.classList.remove('navfocus');
    this.focus = null; this.panel = panel;
    this._way = 0; this._fresh = true;
    if (panel && this.show) this._ring(this._start());
  }

  // Where the ring starts in this panel.
  _start() {
    const p = this.panel;
    if (!p) return null;
    const act = document.activeElement;          // the panel's own choice: it focused a button as it opened
    if (act && act !== document.body && p.contains(act) && act.matches(BUTTONS) && usable(act)) return act;
    const last = this._last.get(p);
    if (usable(last) && p.contains(last)) return last;
    const asked = this.first?.(p);
    if (usable(asked)) return asked;
    let fallback = null;
    for (const el of p.querySelectorAll(BUTTONS)) {
      if (!usable(el)) continue;
      if (el.hasAttribute('data-first')) return el;
      if (!fallback || (fallback.hasAttribute('data-back') && !el.hasAttribute('data-back'))) fallback = el;
    }
    return fallback;
  }

  _ring(el) {
    if (this.focus && this.focus !== el) this.focus.classList.remove('navfocus');
    this.focus = el;
    if (!el) return;
    el.classList.add('navfocus');
    if (this.panel) this._last.set(this.panel, el);
    try { el.focus({ preventScroll: true }); reveal(el, this.panel); } catch (e) { /* not something that takes the focus */ }
  }

  // Bring the ring out if it is not. Returns true if it was out already, on a button that can still be pressed.
  _wake() {
    const was = this.show && usable(this.focus) && this.panel.contains(this.focus);
    this.show = true;
    if (!was) this._ring(this._start());
    return was;
  }

  _go(way) {
    if (!this.panel || !this._wake()) return;                   // the first push only brings the ring out
    // (along a strip left and right go to its next and its last one, whatever stands nearer above or below; past its ends on to the rest)
    const along = way === LEFT || way === RIGHT ? this.focus.closest?.('[data-strip]') : null;
    if (along) {
      const row = [...along.querySelectorAll(BUTTONS)].filter(b => !b.disabled && !b.hidden), next = row[row.indexOf(this.focus) + (way === RIGHT ? 1 : -1)];
      if (next) { this._ring(next); this.moved?.(); return; }
    }
    const els = this._els, boxes = this._boxes;
    els.length = 0; boxes.length = 0;
    let from = -1;
    for (const el of this.panel.querySelectorAll(BUTTONS)) {
      if (!usable(el)) continue;
      const r = el.getBoundingClientRect();
      if (el === this.focus) from = els.length;
      els.push(el); boxes.push({ x: r.left, y: r.top, w: r.width, h: r.height });
    }
    const dy = way === DOWN ? 1 : way === UP ? -1 : 0, rows = dy ? this.focus.closest?.('[data-rows]') : null;
    let i = rows ? inRows(boxes, from, dy, n => rows.contains(els[n])) : nearest(boxes, from, way === RIGHT ? 1 : way === LEFT ? -1 : 0, dy);
    const name = dy > 0 ? 'data-down' : 'data-up', to = dy && !straight(boxes, from, i) ? this.focus.closest?.(`[${name}]`)?.getAttribute(name) : null;
    if (to) { const k = els.findIndex(b => b.matches(to)); if (k >= 0) i = k; }
    const strip = i >= 0 ? els[i].closest?.('[data-strip]') : null, on = strip && !strip.contains(this.focus) ? strip.querySelector('[aria-pressed="true"]') : null;
    if (i >= 0) { this._ring(usable(on) ? on : els[i]); this.moved?.(); }
    els.length = 0;
  }

  _press() {
    if (!this.panel) return;
    const quick = this.panel.hasAttribute('data-quick');
    if (!this._wake() && !quick) return;                        // the first press only brings the ring out, except on the title screen
    this.focus?.click();
  }

  _back() {
    const p = this.panel;
    if (!p) return false;
    if (this.back?.(p)) return true;
    for (const el of p.querySelectorAll('[data-back]')) if (usable(el)) { el.click(); return true; }
    return false;
  }

  _key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const c = e.code;
    const way = c === 'ArrowUp' ? UP : c === 'ArrowDown' ? DOWN : c === 'ArrowLeft' ? LEFT : c === 'ArrowRight' ? RIGHT : 0;
    if (!way && c !== 'Enter' && c !== 'NumpadEnter' && c !== 'Escape') return;
    const panel = this._top();
    if (panel !== this.panel) this._enter(panel);
    if (!panel) return;                                         // flying: the key is the game's
    if (way) this._go(way);
    else if (c === 'Escape') {
      if (e.repeat || !this._back()) return;                    // nothing to go back to: leave it for the pause key
      e.stopPropagation();                                      // gone back: Escape must not also pause
    } else if (!e.repeat) this._press();
    e.preventDefault();          // (Enter would otherwise press whatever the browser has focused, a second time)
    e.stopPropagation();         // the ring used the key: the flying keys and a part's own key handler must not act on it too
  }

  // A finger or the mouse is in use: put the ring away until the controller or keyboard is used again.
  _touched() {
    if (!this.show) return;
    this.show = false;
    if (this.focus) this.focus.classList.remove('navfocus');
    this.focus = null;
  }
}
