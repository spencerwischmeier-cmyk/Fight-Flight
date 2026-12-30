// How the last flight ran, a few lines made for a screenshot: how long it was, frames a second, how many came late, its three worst moments with what was going on, how far the picture was
// made cheaper, and whether the phone held it at 30; under them, smaller, what only we want to know of the phone (phoneWords). Shown under the row "Show frame rate" (Settings and the pause menu, Picture)
// while that is on. Counted always (fifty billionths of a second a frame), so that he who turns it on after a flight finds that flight there. Nothing leaves the phone.
// "Last flight: Salt Road, 6:12 · 59.6 frames a second · 0.4% of them late" / "Longest hitches: 84 ms at 3:34 (blast), 51 ms at 0:02 (take-off), 44 ms at 5:01 (lightning) · picture 1 to 3 steps simpler" / "For the makers: ..."
import { on } from './game.js';

const KEY = 'ran', p2 = n => String(n).padStart(2, '0'), clock = t => `${Math.floor(t / 60)}:${p2(Math.floor(t % 60))}`;
// what can be the reason for a long frame, by its name on the notice board (game.js): the last one of these in the third of a second before it is named
const WHY = {
  launch: 'missile away', special: 'special weapon', hit: 'a hit', kill: 'blast', 'friend:kill': 'blast', splash: 'splash', crash: 'crash', bomb: 'bomb', beam: 'beam', wave: 'new enemies', enemyFlare: 'their flares', respawn: 'new aircraft', friends: 'friends arrive',
  lightning: 'lightning', 'sky:change': 'change of sky', ships: 'ships', ride: 'missile camera', 'ride:end': 'missile camera', 'mission:start': 'mission begins', 'mission:end': 'mission ends', 'mission:objective': 'new objective', 'landing:begin': 'landing', 'landing:touch': 'touchdown', 'landing:wire': 'the wire', begin: 'start',
};
const NEAR = 330, APART = 3000, MOST = 3, LEFT = 'left';

export class HowItRan {
  // store: get(key, otherwise), set(key, words); now: ms; place(): { name, how }: which flight, and what kind of moment ("take-off", "landing", "low over land")
  constructor({ store, now = () => performance.now(), place = () => ({ name: '', how: '' }) } = {}) {
    this.store = store; this.now = now; this.place = place; this.why = ''; this.at = -1e9; this.saved = 0; this.old = null; this.clear();
    try { const o = JSON.parse(store?.get(KEY, 'null') ?? 'null'); if (o && o.n > 0 && Array.isArray(o.top)) this.old = o; } catch (e) { /* unreadable: none, then */ }
  }
  clear() { this.name = ''; this.n = 0; this.ms = 0; this.late = 0; this.low = 9; this.high = -9; this.held = 0; this.own = 0; this.ownN = 0; this.ownLate = 0; this.top = []; }
  begin() { this.clear(); this.saved = this.now(); }
  // something happened: it is the likely reason if this frame, or one of the next, is a long one
  say(what) { this.why = what; this.at = this.now(); }
  // a frame of flying took so many ms; pace: ms between frames that count as on time; step: the governor's
  // own: ms the script itself had of the frame (what is left was the chip's, or the browser's)
  frame(ms, pace, step, own = 0) {
    if (ms > 400 && this.why === LEFT && this.now() - this.at < NEAR + ms) return;      // (the phone's own things lay over the game for a moment, which stops it without hiding it: neither flown nor late)
    if (this.n++ === 90) this.name = this.place()?.name ?? ''; this.ms += ms; if (step < this.low) this.low = step; if (step > this.high) this.high = step; if (pace > 20) this.held += ms;
    if (own > 0 && own < 60) { this.own += own; this.ownN++; } if (ms <= pace * 1.4) return; this.late++; if (own > pace * 0.7) this.ownLate++;
    const T = this.top, least = T.length < MOST ? 0 : T[T.length - 1].ms; if (ms <= least) return;
    // (one moment is told once, by its longest frame, though half a dozen may have been late in it)
    const now = this.now(), same = T.find(e => now - e.at < APART); if (same) { if (ms > same.ms) { Object.assign(same, this._moment(ms), { at: now }); T.sort((a, b) => b.ms - a.ms); } return; }
    T.push({ ...this._moment(ms), at: now }); T.sort((a, b) => b.ms - a.ms); if (T.length > MOST) T.length = MOST;
  }
  _moment(ms) { const p = this.place() ?? {}; return { ms: Math.round(ms), t: Math.floor((this.ms - ms) / 1000 + 0.05), why: this.now() - this.at < NEAR + ms ? this.why : p.how || '' }; }
  // kept on the phone, so that it is still there if the page is closed: as the flight is paused or over
  save() { if (this.n < 300) return; const { name, n, ms, late, low, high, held } = this; this.old = { name, n, ms: Math.round(ms), late, low, high, held: Math.round(held), own: this.ownMs(), ownLate: this.ownLate, top: this.top.map(({ ms, t, why }) => ({ ms, t, why })) }; this.store?.set(KEY, JSON.stringify(this.old)); }
  // the script's own share of a frame, ms with one figure after the point
  ownMs() { return this.ownN ? Math.round(10 * this.own / this.ownN) / 10 : 0; }
  // its two lines: the flight and how fast it ran; its worst moments and what was done against them
  parts(flying = false) {
    const o = flying && this.n >= 300 ? this : this.old; if (!o || !(o.ms > 0)) return [];
    const pct = 100 * o.late / o.n, worst = o.top.map(e => `${e.ms}\u00a0ms\u00a0at\u00a0${clock(e.t)}${e.why ? ` (${e.why.replaceAll(' ', '\u00a0').replaceAll('-', '\u2060-\u2060')})` : ''}`).join(', ');
    return [[`${o === this ? 'This flight' : 'Last flight'}: ${o.name ? o.name + ', ' : ''}${clock(o.ms / 1000)}`, `${(o.n * 1000 / o.ms).toFixed(1)}\u00a0frames a\u00a0second`, `${pct > 0 && pct < 0.1 ? 'under 0.1' : pct.toFixed(1).replace(/\.0$/, '')}%\u00a0of\u00a0them\u00a0late`],
      [worst && `Longest hitch${o.top.length > 1 ? 'es' : ''}: ${worst}`, `${worst ? 'picture' : 'Picture'} ${stepsSaid(o.low, o.high)}`, o.held > 1000 && `held to\u00a030 by the phone for\u00a0${clock(o.held / 1000)}`]].map(l => l.filter(Boolean).join(' \u00b7 '));
  }
  line(flying = false) { return this.parts(flying).join(' \u00b7 '); }
}
// The governor's steps in words: -1 is sharper than it need be, 0 as it should be, 1 to 8 a little cheaper each (src/governor.js)
const stepsSaid = (a, b) => (b <= 0 ? (a === b ? (b < 0 ? 'sharpest' : 'sharp') : 'sharp to sharpest') : `${a === b ? '' : a < 0 ? 'sharpest to ' : a === 0 ? 'sharp to ' : `${a} to `}${b}\u00a0step${b > 1 ? 's' : ''} simpler`);

// Under them, smaller, what only we want to know of the phone: how large the picture is, how long the title took to come, whether the painter works beside the game (src/painter.js: known once the hangar has been open, and remembered),
// how many bytes the chip gives a point of the picture (world.light: textures.js), whether it is spoken to in few words (src/few-words.js), how much the script holds where the browser says so (Safari does not), and
// what the chip is called.
export function phoneWords(game, { store = game.store, perf = globalThis.performance, painter = game.painter } = {}) {
  const out = [], w = game.world; if (w) { if (w.width > 0) out.push(`${w.width}\u00d7${w.height}`); out.push(`light\u00a0${w.light ? 4 : 8}`); }
  if (game.net?.say) out.push(game.net.say()); else if ('words' in game) out.push(game.words && !game.words.off ? 'short words' : 'all words');
  if (painter && painter.sure !== null) store?.set?.('ran-paint', painter.sure ? '1' : '0'); const how = store?.get?.('ran-paint', ''); if (how) out.push(how === '1' ? 'painter beside' : 'painter in the page');
  { const r = game.ran, o = r?.n >= 300 ? { ms: r.ownMs(), late: r.late, own: r.ownLate } : r?.old ? { ms: r.old.own, late: r.old.late, own: r.old.ownLate } : null; if (o?.ms > 0) out.push(`script\u00a0${o.ms}\u00a0ms${o.late > 20 ? `, ${Math.round(100 * o.own / o.late)}%\u00a0of\u00a0late` : ''}`); if (game.screenBeat > 0) out.push(`screen\u00a0${Math.round(1000 / game.screenBeat)}`); }
  if (game.upAfter > 0) out.push(`title in ${(game.upAfter / 1000).toFixed(1)}\u00a0s`);
  const held = perf?.memory?.usedJSHeapSize; if (held > 0) out.push(`memory ${Math.round(held / 1048576)}\u00a0MB`);
  try { const gl = game.renderer?.getContext?.(), x = gl?.getExtension?.('WEBGL_debug_renderer_info'), name = gl?.getParameter?.(x?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER); if (typeof name === 'string' && name) out.push(name.replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 60)); } catch (e) { /* it has no name */ }
  return out.length ? `For the makers: ${out.join(' \u00b7 ')}` : '';
}

// The lines on their place under the row "Show frame rate"; they are there only while there is something to say.
export function showRan(ran, game, isOn, doc = globalThis.document) {
  for (const [name, why] of Object.entries(WHY)) on(name, () => ran.say(why));
  for (const k of ['blur', 'focus']) globalThis.addEventListener?.(k, () => ran.say(LEFT));
  let el = null;
  return flying => {
    const lines = isOn() ? [...ran.parts(flying), phoneWords(game)] : [], is = lines.some(Boolean); if (!is && !el) return;
    if (!el) { const row = doc.getElementById('row-rate'); if (!row?.after) return; el = doc.createElement('p'); el.id = 'rate-ran'; el.append(...[0, 1, 2].map(() => doc.createElement('span'))); row.after(el); }
    if (lines.length === 1) lines.unshift('', ''); [...el.children].forEach((e, i) => { const t = lines[i] ?? ''; if (e.textContent !== t) e.textContent = t; }); el.hidden = !is;
  };
}
