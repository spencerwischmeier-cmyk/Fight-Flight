// What went wrong on a player's own phone, where nobody sees a console: the last ten errors, each with its time, what was going on and where in the scripts, kept on the device and shown as one line under
// "Show frame rate" (Settings and the pause menu, the Picture side), so that he can read it out. Nothing is sent anywhere.
// main.js brings this file first of all: from then on it hears of everything thrown and not caught, of every console.error (a part that could not be set up, a listener that failed, a shader the chip
// would not take), of the graphics taken away, and of a page that ended without a word: a phone short of memory closes a page in front of its player without any error at all, so while the page is seen
// a mark is left every ten seconds, and taken away as the page goes; one that is found at the next start tells of it.
// `node tools/where.mjs MY7Q 3:188213` says which source and line a place in a joined file is.
import { on } from './game.js';

const KEY = 'errors', MARK = 'alive', MOST = 10, OLD = 21 * 864e5;
const p2 = n => String(n).padStart(2, '0'), MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Where in the scripts: the first two places of a stack (Safari writes name@https://.../file.js:3:188213, Chrome "at name (https://.../file.js:3:188213)"), as "hud 214:12", of a joined file "MY7Q 3:188213"
export function placesIn(stack) {
  const out = [];
  for (const m of String(stack ?? '').matchAll(/([\w.-]+)\.js(?:\?[^:\s)]*)?:(\d+)(?::(\d+))?/g)) {
    const joined = /^(.+)-([A-Z0-9]{8})$/.exec(m[1]), at = `${joined ? joined[1] === 'chunk' ? joined[2].slice(0, 4) : joined[1] : m[1]} ${m[2]}${m[3] ? ':' + m[3] : ''}`;
    if (!/^error-book /.test(at) && !out.includes(at)) out.push(at);
    if (out.length === 2) break;
  }
  return out.join(' < ');
}
const said = x => (x instanceof Error || (x && x.message) ? `${x.name && x.name !== 'Error' ? x.name + ': ' : ''}${x.message}` : typeof x === 'string' ? x : (() => { try { return String(x); } catch (e) { return 'something'; } })());

export class ErrorBook {
  // store: get(key, otherwise), set(key, words); clock: ms since 1970; place(): what is going on, in a few words
  constructor({ store, clock = () => Date.now(), place = () => '', version = '' } = {}) {
    this.store = store; this.clock = clock; this.place = place; this.version = version; this.onChange = null; this.saved = -1e9; this.dirty = false; this.marked = -1e9; this.turn = 0; this.busy = false; this.deaf = false; this.since = clock();      // (since: in front of the player's eyes since then)
    let l = null; try { l = JSON.parse(store.get(KEY, '[]')); } catch (e) { /* unreadable: a new one */ }
    this.list = (Array.isArray(l) ? l : []).filter(e => e && typeof e.m === 'string' && clock() - e.t < OLD).slice(0, MOST);      // the newest first: { t when, m what, w where, p what was going on, n how often, v which version }
  }
  // Something went wrong. (The same thing again is counted, not listed again: an error of every frame would push all the others out in a sixth of a second.)
  note(what, stack = null) {
    if (this.busy || this.deaf) return; this.busy = true;      // (what goes wrong in here must not come back here)
    try {
      const now = this.clock(), m = said(what).replace(/\s+/g, ' ').trim().slice(0, 160) || 'unknown', w = placesIn(stack ?? what?.stack), i = this.list.findIndex(e => e.m === m && e.w === w && e.v === this.version);
      const e = i >= 0 ? this.list.splice(i, 1)[0] : { m, w, n: 0, v: this.version };
      const fresh = i < 0; e.n++; e.t = now; if (fresh || now - this.saved > 2000) e.p = String(this.place() ?? '').slice(0, 60);
      this.list.unshift(e); if (this.list.length > MOST) this.list.length = MOST;
      this.dirty = true; if (fresh || now - this.saved > 2000) { this.save(); this.turn = 0; this.onChange?.(); }
    } catch (e) { /* then not this one */ }
    this.busy = false;
  }
  save() { if (!this.dirty) return; this.dirty = false; this.saved = this.clock(); this.store.set(KEY, JSON.stringify(this.list)); }
  // Ten seconds more in front of the player's eyes; `gone`: the page is put away or left, as it should be.
  beat() { const now = this.clock(); if (now - this.marked < 10000) return; this.marked = now; this.store.set(MARK, JSON.stringify([now, String(this.place() ?? '').slice(0, 60)])); }
  gone() { this.save(); if (this.marked > 0) this.store.set(MARK, ''); this.marked = -1e9; }
  // The graphics were taken away. In front of his eyes that is worth a line; from a page put aside, or one he has only just come back to, it is an iPhone's good right and no error. Whatever
  // is said after it comes of it (every shader "fails" then), and the page begins again: nothing more is written down.
  graphicsGone(hidden = false) { if (!hidden && this.clock() - this.since > 5000) this.note('the graphics were taken away'); this.deaf = true; }
  // At the start: did the last visit end without a word? Only if this one began within the minute: Safari loads a page it had to close again by itself, at once. One swiped away from among the open
  // apps ends without a word too, but he comes back to that one later, and it is no error.
  lastVisit() {
    let a = null; try { a = JSON.parse(this.store.get(MARK, '') || 'null'); } catch (e) { /* no mark, then */ } if (!a) return false; this.store.set(MARK, '');
    if (!(a[0] > 0) || this.clock() - a[0] > 45000) return false;
    const m = 'the page ended without a word (memory?)', was = this.list.find(e => e.m === m), e = was ?? { m, w: '', n: 0, v: this.version }; if (!was) this.list.unshift(e);
    e.n++; e.t = a[0]; e.p = a[1] ?? ''; this.list.sort((x, y) => y.t - x.t); if (this.list.length > MOST) this.list.length = MOST;
    this.dirty = true; this.save(); return true;
  }
  // The line he can read out: how many there are, and one of them (the newest; next() goes on to the one before)
  line() {
    const L = this.list; if (!L.length) return '';
    const i = this.turn % L.length, e = L[i], d = new Date(e.t), today = new Date(this.clock()).toDateString() === d.toDateString();
    return `${L.length} error${L.length > 1 ? 's' : ''}${L.length > 1 && i ? ` (no. ${i + 1})` : ''}: ${today ? '' : `${MONTHS[d.getMonth()]} ${d.getDate()} `}${d.getHours()}:${p2(d.getMinutes())}${e.p ? ', ' + e.p : ''}: ${e.m.slice(0, 90)}${e.w ? ` [${e.w}]` : ''}${e.n > 1 ? ` x${e.n}` : ''}`;
  }
  next() { this.turn++; this.onChange?.(); }
}

// Begin to listen. game: what is going on is read from it, as soon as there is something to read.
export function keepErrors({ store, game }) {
  const J = globalThis.__joined, clock = t => `${Math.floor(t / 60)}:${p2(Math.floor(t % 60))}`;
  const place = () => {
    if (!game.started) return game.table?.on ? 'at the table' : game.hangar?.isOpen ? 'in the hangar' : game.renderer ? 'in the menu' : 'at the start';
    const m = game.missions?.current; return `${m?.name ?? (game.mode === 'free' || !game.mode ? 'free flight' : game.mode)} ${clock(game.time ?? 0)}${game.replay?.on ? ' replay' : game.landing?.on ? ' landing' : ''}`;
  };
  const book = game.errors = new ErrorBook({ store, place, version: J?.main?.replace(/^main-|\.js$/g, '') ?? 'src' });
  addEventListener('error', e => { if ((e.message || e.error) && !/ResizeObserver loop/.test(e.message ?? '')) book.note(e.error ?? e.message, e.error?.stack ?? (e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : '')); });
  addEventListener('unhandledrejection', e => { if (!/^(AbortError|NotAllowedError)$/.test(e.reason?.name ?? '')) book.note(e.reason ?? 'a promise was broken'); });      // (a sound stopped before it had begun, a wish the phone refuses: no errors)
  const out = console.error;
  console.error = function (...a) { const err = a.find(x => x?.stack), words = a.filter(x => typeof x === 'string').join(' '); book.note(err ? `${words ? words.replace(/[:\s]+$/, '') + ': ' : ''}${said(err)}` : words || a[0], err?.stack ?? ''); return out.apply(this, a); };
  book.lastVisit();
  try { const why = localStorage.getItem('sft-fellback'); if (why) { localStorage.removeItem('sft-fellback'); book.note('the joined files did not start: ' + why); } } catch (e) { /* no store */ }      // (written by the page itself: __sources in index.html)
  const seen = () => { if (document.hidden) book.gone(); else { if (!(book.marked > 0)) book.since = book.clock(); book.beat(); } };
  document.addEventListener('visibilitychange', seen); addEventListener('pagehide', () => book.gone()); addEventListener('pageshow', seen); seen();
  let n = 0; on('frame', () => { if (++n & 63 || document.hidden) return; book.beat(); if (book.clock() - book.saved > 2000) book.save(); });      // (about once a second: a look at the clock, and a word written down every ten)
  return book;
}

// The line itself: the small words of the row "Show frame rate" (hangar-settings.js wrote them), while there is something to say. Pressing "On" again goes on to the error before.
export function showErrors(book, store = book.store, doc = document) {
  const row = doc.getElementById('row-rate'), name = row?.querySelector?.('span'); if (!name) return;
  let was = null;
  const put = () => { const l = book.line(); if (l) { was ??= name.dataset.say ?? ''; name.dataset.say = l; } else if (was !== null) name.dataset.say = was; };
let shown = store?.get('rate', '0') === '1'; for (const b of row.querySelectorAll('[data-rate]')) b.addEventListener('click', () => { if (b.dataset.rate === '1' && shown && book.list.length > 1) book.next(); shown = b.dataset.rate === '1'; });
  book.onChange = put; put();
}
