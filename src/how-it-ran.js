// How the last flight ran, in one line made for a screenshot: how long it was, frames a second, how many came late, its three worst moments with what was going on, how far the picture was
// made smaller, and whether the phone held it at 30. Shown under the row "Show frame rate" (Settings and the pause menu, Picture) while that is on, and only counted then. Nothing leaves the phone.
// "Last flight: Salt Road, 6:12 · 59.6 a second · 0.4% late · longest 84 ms at 3:34 (blast), 51 ms at 0:02 (take-off), 44 ms at 5:01 (lightning) · step 1 to 3"
import { on } from './game.js';

const KEY = 'ran', p2 = n => String(n).padStart(2, '0'), clock = t => `${Math.floor(t / 60)}:${p2(Math.floor(t % 60))}`;
// what can be the reason for a long frame, by its name on the notice board (game.js): the last one of these in the third of a second before it is named
const WHY = {
  launch: 'missile away', special: 'special weapon', hit: 'a hit', kill: 'blast', 'friend:kill': 'blast', splash: 'splash', crash: 'crash', bomb: 'bomb', beam: 'beam', wave: 'new enemies', enemyFlare: 'their flares', respawn: 'new aircraft', friends: 'friends arrive',
  lightning: 'lightning', 'sky:change': 'change of sky', ships: 'ships', ride: 'missile camera', 'ride:end': 'missile camera', 'mission:start': 'mission begins', 'mission:end': 'mission ends', 'mission:objective': 'new objective', 'landing:begin': 'landing', 'landing:touch': 'touchdown', 'landing:wire': 'the wire', begin: 'start',
};
const NEAR = 330, APART = 3000, MOST = 3;

export class HowItRan {
  // store: get(key, otherwise), set(key, words); now: ms; place(): { name, t, how }: which flight, how far into it, and what kind of moment ("take-off", "landing", "low over land")
  constructor({ store, now = () => performance.now(), place = () => ({ name: '', t: 0, how: '' }) } = {}) {
    this.store = store; this.now = now; this.place = place; this.why = ''; this.at = -1e9; this.saved = 0; this.old = null; this.clear();
    try { const o = JSON.parse(store?.get(KEY, 'null') ?? 'null'); if (o && o.n > 0 && Array.isArray(o.top)) this.old = o; } catch (e) { /* unreadable: none, then */ }
  }
  clear() { this.name = ''; this.n = 0; this.ms = 0; this.late = 0; this.low = 9; this.high = -9; this.held = 0; this.top = []; }
  begin() { this.clear(); this.saved = this.now(); }
  // something happened: it is the likely reason if this frame, or one of the next, is a long one
  say(what) { this.why = what; this.at = this.now(); }
  // a frame of flying took so many ms; pace: ms between frames that count as on time; step: the governor's
  frame(ms, pace, step) {
    if (this.n++ === 90) this.name = this.place()?.name ?? ''; this.ms += ms; if (step < this.low) this.low = step; if (step > this.high) this.high = step; if (pace > 20) this.held += ms;
    if (ms <= pace * 1.4) return; this.late++;
    const T = this.top, least = T.length < MOST ? 0 : T[T.length - 1].ms; if (ms <= least) return;
    // (one moment is told once, by its longest frame, though half a dozen may have been late in it)
    const now = this.now(), same = T.find(e => now - e.at < APART); if (same) { if (ms > same.ms) { Object.assign(same, this._moment(ms), { at: now }); T.sort((a, b) => b.ms - a.ms); } return; }
    T.push({ ...this._moment(ms), at: now }); T.sort((a, b) => b.ms - a.ms); if (T.length > MOST) T.length = MOST;
  }
  _moment(ms) { const p = this.place() ?? {}; return { ms: Math.round(ms), t: Math.round(p.t ?? 0), why: this.now() - this.at < NEAR + ms ? this.why : p.how || '' }; }
  // kept on the phone, so that it is still there if the page is closed: as the flight is paused or over
  save() { if (this.n < 300) return; const { name, n, ms, late, low, high, held } = this; this.old = { name, n, ms: Math.round(ms), late, low, high, held: Math.round(held), top: this.top.map(({ ms, t, why }) => ({ ms, t, why })) }; this.store?.set(KEY, JSON.stringify(this.old)); }
  line(flying = false) {
    const o = flying && this.n >= 300 ? this : this.old; if (!o || !(o.ms > 0)) return '';
    const pct = 100 * o.late / o.n, step = k => (k < 0 ? 'sharpest' : k), worst = o.top.map(e => `${e.ms}\u00a0ms\u00a0at\u00a0${clock(e.t)}${e.why ? ` (${e.why.replaceAll(' ', '\u00a0')})` : ''}`).join(', ');
    return [`${o === this ? 'This flight' : 'Last flight'}: ${o.name ? o.name + ', ' : ''}${clock(o.ms / 1000)}`, `${(o.n * 1000 / o.ms).toFixed(1)} a second`, `${pct > 0 && pct < 0.1 ? 'under 0.1' : pct.toFixed(1).replace(/\.0$/, '')}% late`, worst && `longest ${worst}`,
      `picture step ${o.low === o.high ? step(o.low) : `${step(o.low)} to ${step(o.high)}`}`, o.held > 1000 && `held at 30 for ${clock(o.held / 1000)}`].filter(Boolean).join(' \u00b7 ');
  }
}

// Three words more at its end, about the phone itself: how long the title took to come, whether the painter works beside the game (src/painter.js: known once the hangar has been open, and remembered), how much the script holds
// where the browser says so (Safari does not), and what the chip is called.
export function phoneWords(game, { store = game.store, perf = globalThis.performance, painter = game.painter } = {}) {
  const out = []; if (game.upAfter > 0) out.push(`title after ${(game.upAfter / 1000).toFixed(1)}\u00a0s`);
  if (painter && painter.sure !== null) store?.set?.('ran-paint', painter.sure ? '1' : '0'); const how = store?.get?.('ran-paint', ''); if (how) out.push(how === '1' ? 'paint beside' : 'paint in the page');
  const held = perf?.memory?.usedJSHeapSize; if (held > 0) out.push(`script ${Math.round(held / 1048576)}\u00a0MB`);
  try { const gl = game.renderer?.getContext?.(), x = gl?.getExtension?.('WEBGL_debug_renderer_info'), name = gl?.getParameter?.(x?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER); if (typeof name === 'string' && name) out.push(name.replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 60)); } catch (e) { /* it has no name */ }
  return out.join(' \u00b7 ');
}

// The line on its place under the row "Show frame rate"; it is there only while there is something to say.
export function showRan(ran, game, isOn, doc = globalThis.document) {
  for (const [name, why] of Object.entries(WHY)) on(name, () => { if (isOn()) ran.say(why); });
  let el = null;
  return flying => {
    const line = isOn() ? ran.line(flying) : '', words = isOn() ? [line, phoneWords(game)].filter(Boolean).join(' \u00b7 ') : ''; if (!words && !el) return;
    if (!el) { const row = doc.getElementById('row-rate'); if (!row?.after) return; el = doc.createElement('p'); el.id = 'rate-ran'; row.after(el); }
    if (el.textContent !== words) el.textContent = words; el.hidden = !words;
  };
}
