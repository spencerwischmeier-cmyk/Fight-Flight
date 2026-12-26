// A small stand-in for the page, made from the hangar's own markup in index.html, so that the real hangar (src/hangar.js)
// can be worked in plain Node by the game's real menu navigation (src/padnav.js): the D-pad, Cross and Circle. It knows
// where every button stands, roughly as the page's styles lay them out: rows, grids, a list that scrolls, the foot of the
// panel at its foot. It draws nothing: how the hangar looks is hangartest.chrome.mjs's.
// usage: import { gamepad, BUTTON, setScreen, screens } from './hangarpage.mjs', before anything of the game's that touches the page
// (tools/hangarbuytest.node.mjs shows how)
import fs from 'node:fs';

const VOID = /^(br|img|input|hr|meta|link)$/;
let laid = null;                               // where things stand, worked out again only after something has changed
const touch = () => { laid = null; };
export class Element {
  constructor(tag = 'div') { this.tagName = tag.toUpperCase(); this.attrs = new Map(); this.kids = []; this.parentElement = null; this.on = {}; this.own = ''; this.roll = 0; const v = {}; this.style = { setProperty(k, x) { v[k] = x; }, getPropertyValue: k => v[k] ?? '' }; const el = this;
    this.dataset = new Proxy({}, { get: (_, k) => (typeof k === 'string' ? el.attrs.get('data-' + dash(k)) : undefined), set: (_, k, x) => (el.attrs.set('data-' + dash(k), String(x)), true), has: (_, k) => el.attrs.has('data-' + dash(k)) });
    this.classList = { contains: c => el.classes().includes(c), add: c => { if (!el.classes().includes(c)) el.className = [...el.classes(), c].join(' '); }, remove: c => { el.className = el.classes().filter(x => x !== c).join(' '); }, toggle: (c, on) => el.classList[(on ?? !el.classList.contains(c)) ? 'add' : 'remove'](c) }; }
  get scrollTop() { return this.roll; } set scrollTop(v) { this.roll = Math.max(0, v); touch(); }
  get scrollLeft() { return this.slide ?? 0; } set scrollLeft(v) { this.slide = v; touch(); }
  get id() { return this.attrs.get('id') ?? ''; } set id(v) { this.attrs.set('id', v); }
  get className() { return this.attrs.get('class') ?? ''; } set className(v) { this.attrs.set('class', v); }
  classes() { return this.className.split(/\s+/).filter(Boolean); }
  get hidden() { return this.attrs.has('hidden'); } set hidden(v) { if (!!v === this.hidden) return; touch(); if (v) this.attrs.set('hidden', ''); else this.attrs.delete('hidden'); for (const w of watchers) if (w.el === this) w.fn(); }
  get disabled() { return this.attrs.has('disabled'); } set disabled(v) { if (v) this.attrs.set('disabled', ''); else this.attrs.delete('disabled'); }
  get children() { return this.kids; } get firstChild() { return this.kids[0] ?? null; } get lastChild() { return this.kids.at(-1) ?? null; }
  get textContent() { return this.own + this.kids.map(k => k.textContent).join(''); } set textContent(t) { if (this.kids.length) { this.kids = []; touch(); } this.own = String(t); }
  set innerHTML(h) { touch(); this.kids = []; this.own = ''; parse(h, this); }
  get isConnected() { for (let p = this; p; p = p.parentElement) if (p === document.body) return true; return false; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); } getAttribute(k) { return this.attrs.get(k) ?? null; } hasAttribute(k) { return this.attrs.has(k); } removeAttribute(k) { this.attrs.delete(k); }
  append(...k) { for (const x of k) this.appendChild(x); } appendChild(k) { touch(); k.remove(); k.parentElement = this; this.kids.push(k); return k; }
  insertBefore(k, b) { touch(); k.remove(); k.parentElement = this; const i = this.kids.indexOf(b); this.kids.splice(i < 0 ? this.kids.length : i, 0, k); return k; }
  remove() { touch(); const p = this.parentElement; if (p) p.kids.splice(p.kids.indexOf(this), 1); this.parentElement = null; }
  replaceChildren(...k) { for (const x of [...this.kids]) x.remove(); this.own = ''; this.append(...k); }
  addEventListener(n, fn) { (this.on[n] ??= []).push(fn); }
  dispatch(name, up = true, more = {}) { const e = { target: this, preventDefault() {}, stopPropagation() { this.stopped = true; }, code: '', ...more }; for (let p = this; p; p = up ? p.parentElement : null) { for (const fn of p.on[name] ?? []) fn(e); if (e.stopped) return; } if (up) for (const fn of win[name] ?? []) fn(e); }
  click() { if (!this.disabled) this.dispatch('click'); }
  focus() { if (document.activeElement === this) return; document.activeElement = this; this.dispatch('focus', false); this.dispatch('focusin'); }
  contains(o) { for (let p = o; p; p = p.parentElement) if (p === this) return true; return false; }
  closest(s) { for (let p = this; p; p = p.parentElement) if (p.matches(s)) return p; return null; }
  matches(s) { let ways = read.get(s); if (!ways) read.set(s, ways = s.split(',').map(chain)); for (const w of ways) if (fits(this, w)) return true; return false; }
  querySelectorAll(s) { const out = []; const go = e => { for (const k of e.kids) { if (k.matches(s)) out.push(k); go(k); } }; go(this); return out; }
  querySelector(s) { return this.querySelectorAll(s)[0] ?? null; }
  get shows() { for (let p = this; p; p = p.parentElement) if (p.hidden) return false; return this.isConnected; }
  getClientRects() { return this.shows ? [{}] : []; }
  getBoundingClientRect() { const r = (this.shows && lay().get(this)) || { x: 0, y: 0, w: 0, h: 0 }; return { left: r.x, top: r.y, right: r.x + r.w, bottom: r.y + r.h, width: r.w, height: r.h }; }
  get clientHeight() { return this.getBoundingClientRect().height; } get scrollHeight() { return lay().get(this)?.full ?? this.clientHeight; } get clientWidth() { return this.getBoundingClientRect().width; } get offsetWidth() { return this.clientWidth; }
  scrollIntoView() { for (let p = this.parentElement; p; p = p.parentElement) if (p.matches(SCROLLS)) { const r = this.getBoundingClientRect(), b = p.getBoundingClientRect(); if (r.top < b.top) p.scrollTop -= b.top - r.top; else if (r.bottom > b.bottom) p.scrollTop += r.bottom - b.bottom; return; } }
  setPointerCapture() {}
}
const dash = k => k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
const SCROLLS = '.hg-medals';
// (a selector is read once and kept: the walks ask the same few some millions of times)
const read = new Map();
const chain = one => one.trim().split(/\s+/).map(s => [...s.matchAll(/([.#]?)([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)].map(m => (m[3] ? { attr: m[3], is: m[4] } : m[1] === '#' ? { attr: 'id', is: m[2] } : m[1] === '.' ? { cls: m[2] } : { tag: m[2].toUpperCase() })));
const one = (e, wants) => { for (const w of wants) if (w.attr ? (w.is === undefined ? !e.attrs.has(w.attr) : e.attrs.get(w.attr) !== w.is) : w.cls ? !(e.className && e.classes().includes(w.cls)) : e.tagName !== w.tag) return false; return true; };
function fits(el, parts) {
  let i = parts.length - 1;
  if (!one(el, parts[i])) return false;
  let p = el.parentElement;
  while (--i >= 0) { while (p && !one(p, parts[i])) p = p.parentElement; if (!p) return false; p = p.parentElement; }
  return true;
}
function parse(html, into) {
  let at = into;
  for (const m of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/g)) {
    if (m[4] !== undefined) { if (m[4].trim() && at !== into) at.own += m[4]; continue; }
    if (m[1]) { at = at.parentElement ?? into; continue; }
    const e = new Element(m[2]);
    for (const a of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) e.attrs.set(a[1], a[2] ?? '');
    e.parentElement = at; at.kids.push(e);
    if (!VOID.test(m[2])) at = e;
  }
}

// ---- the window and the document
const win = {}, watchers = [];
globalThis.addEventListener = (n, fn) => { (win[n] ??= []).push(fn); };
globalThis.MutationObserver = class { constructor(fn) { this.fn = fn; } observe(el) { watchers.push({ el, fn: this.fn }); } };
globalThis.Element = globalThis.HTMLElement = Element;
globalThis.getComputedStyle = el => ({ overflowY: el.matches(SCROLLS) ? 'auto' : 'visible', zIndex: '0', position: 'static' });
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};      // (notices and fades: nothing here waits for them)
const body = new Element('body');
globalThis.document = { hidden: false, activeElement: null, body, addEventListener() {}, createElement: t => new Element(t),
  getElementById: id => body.querySelector('#' + id) ?? spare(id), querySelector: s => body.querySelector(s) };
const spares = new Map(), spare = id => { if (!spares.has(id)) { const e = new Element(); e.id = id; e.hidden = true; spares.set(id, e); } return spares.get(id); };      // (what lies outside the hangar's zone)
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), zone = html.slice(html.indexOf('zone: hangar (src'), html.indexOf('end of zone: hangar'));
parse('<section id="start"><button id="campaign">Campaign</button><button id="fly">Free flight</button><button id="hangar-open" hidden>Hangar</button></section>', body);
parse(zone.slice(zone.indexOf('<section id="hangar"'), zone.lastIndexOf('<!--')), body);

// ---- where things stand. The three screens: the panel's inside, and "Look closer".
const SCREENS = {
  'a phone on its side (844 x 390)': { W: 844, H: 390, x: 510, y: 24, w: 306, h: 340, list: 96, look: [16, 330] },
  'a small phone on its side (667 x 375)': { W: 667, H: 375, x: 356, y: 24, w: 283, h: 325, list: 96, look: [16, 315] },
  'a phone held upright (390 x 844)': { W: 390, H: 844, x: 28, y: 420, w: 334, h: 396, list: 112, look: [246, 14] },
};
let S = null;
export const screens = Object.keys(SCREENS);
export function setScreen(name) { touch(); S = SCREENS[name]; globalThis.innerWidth = S.W; globalThis.innerHeight = S.H; }
setScreen(screens[0]);
function lay() {
  if (laid) return laid;
  const at = new Map(), seen = e => e.kids.filter(k => !k.hidden);
  const put = (e, x, y, w, h) => { at.set(e, { x, y, w, h }); return h; };
  // how high a thing is when nobody says: buttons 44 (48 for a tile), words by the line
  const tall = e => (e.tagName === 'BUTTON' ? (e.closest('.hg-swatches, .hg-tiles') ? 48 : 44) : e.matches('.hg-about') ? 46 : e.matches('.hg-two, .seg, .hg-seats, .hg-kinds') ? 44 : e.matches('.hg-strip') ? 66 : e.matches('.hg-swatches, .hg-tiles') ? Math.ceil(seen(e).length / cols(e)) * 54 - 6 : e.matches('dl') ? 110 : e.tagName === 'P' ? 17 : 0);
  const cols = e => (e.matches('.hg-weapons') ? 3 : e.matches('.hg-swatches') ? 6 : 5);      // (six swatches to a row: paint-shop.js says so)
  const flex = e => e.matches('.hg-body, .hg-detail, .hg-medals, .hg-spread, .hg-rows');
  const place = (e, x, y, w, h) => {
    put(e, x, y, w, h);
    const k = seen(e);
    if (e.matches('.hg-two, .seg')) { const g = e.matches('.seg') ? 0 : 8, each = (w - g * (k.length - 1)) / k.length; k.forEach((b, i) => put(b, x + i * (each + g), y, each, h)); return; }
    if (e.matches('.hg-seats')) { const each = e.matches('.hg-groups') ? 58 : 88; k.forEach((b, i) => put(b, x + i * (each + 6), y, each, h)); return; }
    if (e.matches('.hg-swatches, .hg-tiles')) { const n = cols(e), each = (w - 6 * (n - 1)) / n; k.forEach((b, i) => put(b, x + (i % n) * (each + 6), y + Math.floor(i / n) * 54, each, 48)); return; }
    if (e.matches('.hg-kinds')) { const each = (w - 6 * (k.length - 1)) / k.length; k.forEach((b, i) => put(b, x + i * (each + 6), y, each, h)); return; }
    // (the strip of aircraft: it slides sideways, and what is past its ends still has a place on the page)
    if (e.matches('.hg-strip')) { e.slide = Math.max(0, Math.min(e.scrollLeft || 0, k.length * 75 - 5 + 13 * k.filter((b, i) => i && b.hasAttribute('data-first')).length - w)); let xx = x - e.scrollLeft; k.forEach((b, i) => { if (i && b.hasAttribute('data-first')) xx += 13; b.offsetLeft = xx + (e.scrollLeft || 0) - x; put(b, xx, y, 70, 66); xx += 75; }); return; }
    if (e.matches(SCROLLS)) { const row = 50; k.forEach((b, i) => put(b, x, y + i * row - e.scrollTop, w, row - 4)); at.get(e).full = k.length * row - 4; return; }
    if (e.tagName === 'BUTTON' || e.matches('p, dl, .hg-detail, .hg-spread, .hg-rows')) return;
    // a column: the one that gives (a tab's body, the list in it) takes what the others leave
    const gap = 8, fixed = k.filter(c => !flex(c)).reduce((n, c) => n + tall(c), 0) + gap * Math.max(0, k.length - 1);
    let yy = y;
    for (const c of k) { const ch = flex(c) ? Math.max(0, h - fixed) : tall(c); place(c, x, yy, w, ch); yy += ch + gap; }
  };
  for (const s of body.kids) if (!s.hidden) put(s, 0, 0, S.W, S.H);
  const h = body.querySelector('#hangar'), sheet = h.querySelector('.sheet');
  if (!h.hidden) { if (!sheet.hidden) place(sheet, S.x, S.y, S.w, S.h); put(h.querySelector('#hg-look'), ...S.look, 128, 44); }
  else body.querySelectorAll('#start button').forEach((b, i) => put(b, 300, 200 + i * 50, 200, 44));
  return (laid = at);
}

// ---- the controller: press('down'), press('cross')... one press and let go, as the game's loop would see it
export const BUTTON = { cross: 0, circle: 1, l1: 4, r1: 5, up: 12, down: 13, left: 14, right: 15 };
export const gamepad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [gamepad] } });
