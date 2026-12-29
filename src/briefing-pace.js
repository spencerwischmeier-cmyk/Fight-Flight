// The briefing table's own governor: it keeps the table at the screen's pace on a phone that could not draw all of it, by giving up a little at a time what is missed least, and gives it back when there is room.
// The sums are the flight's (src/governor.js: the time between frames, trial steps up, a phone held to thirty by itself); the steps are the table's own. First the points of the picture, never the page's words (those are
// the browser's own letters over it); then the glow is worked out anew only for every second picture; then what the glass mirrors, the beams and the dust in them; then the waves lie plain. Never the room: a table in a black hole
// is what it was before round 40.
// Kept under a name of its own, so the next briefing begins where the last one settled; a phone that has never shown the table begins at what the flight has found out about it.
// No page, no three.js: plain sums, checked by tools/tableleantest.node.mjs. main.js gives the picture its size (`size`), briefing-table.js does the rest (`spare`, `glow`).
import { Governor, LADDER } from './governor.js';

// (cost: the chip's work beside step 0, counted with tools/tablecount.chrome.mjs: 160 to 500 sums a point for the table, 420 to 1,250 before round 41; some 150 more for the glow and the last pass)
export const STEPS = [
  { size: 1, glow: 1, spare: 0, cost: 1 },
  { size: 0.9, glow: 1, spare: 0, cost: 0.81 },
  { size: 0.8, glow: 1, spare: 0, cost: 0.64 },
  { size: 0.72, glow: 1, spare: 0, cost: 0.52 },
  { size: 0.72, glow: 2, spare: 1, cost: 0.48 },
  { size: 0.64, glow: 2, spare: 2, cost: 0.36 },
  { size: 0.57, glow: 2, spare: 3, cost: 0.27 },
  { size: 0.5, glow: 2, spare: 3, cost: 0.21 },
];
export const MODES = { auto: { top: 0, low: 7, start: 0 }, best: { top: 0, low: 4, start: 0 }, smooth: { top: 2, low: 7, start: 2 } };      // (the setting "Picture")
const FLIGHT = 1500, TABLE = 550, BUSY = 9, STUMBLE = 850;          // (sums a point of a picture of the flight, and of the table, at step 0; ms of script in a frame from which on its length says nothing of the chip)

export class TablePace {
  // flight: the flight's own governor, if there is one; still: nothing is ever given up (the checks' pictures)
  constructor({ get = null, set = null, flight = null, still = false } = {}) {
    this.get = get; this.flight = flight; this.still = still; this.told = 0; this.run = 0;
    this.gov = new Governor({ get, set, ladder: STEPS, ranges: MODES, name: 'table', mode: this._mode() }); if (get?.('table-' + this.gov.mode) == null) this._guess();
  }
  _mode() { const m = this.get?.('picture'); return MODES[m] ? m : 'auto'; }
  // never seen here before: the first step whose sums this phone is known to manage sixty times a second
  _guess() { const g = this.flight; if (!g || !(g.step > 0)) return; const most = LADDER[g.step].cost * FLIGHT; let k = STEPS.findIndex(s => s.cost * TABLE <= most); if (k < 0) k = STEPS.length - 1; const r = this.gov.range; this.gov.step = this.gov.saved = this.gov.held = Math.min(r.low, Math.max(r.top, k)); }
  // a briefing begins (its first frames are the page's own work)
  open() { const m = this._mode(), f = this.flight; if (m !== this.gov.mode) this.gov.setMode(m); this.gov.pause(5); this.gov.wait = Math.max(this.gov.wait, 12000);      // (a finer step is tried late: a try that fails is a third of a second of late frames, and a briefing is short)
    if (f?.sure && !this.gov.sure) { this.gov.pace = f.pace; this.gov.sure = true; } }
  // A frame took `ms`, and `work` of them went into the page's own script: one that was long because something was laid out says nothing of the chip. True: another step.
  // Nor does a stumble: a new thing's first drawing, a picture sent to the chip, half a second of it now and then. Late frames count from when they have gone on for nearly a second (at once while a finer step is on trial).
  frame(ms, work = 0) {
    if (this.still || !(ms > 0) || ms > 400) return false; if (work > BUSY && ms < work + 24 && this.told++ < 180) return false; this.told = 0;
    const g = this.gov, late = ms > g.pace * 1.4; this.run = late ? this.run + ms : Math.max(0, this.run - ms * 0.5); if (late && this.run > STUMBLE) this.sure = true; else if (this.run === 0) this.sure = false;
    if (late && !this.sure && !(g.trial > 0)) return false;
    // (far too long: at once to the step that the time asks for, not one after another. A frame lasts whole beats, so it is a third less than it seems; and one of two beats may lack a millisecond only: there step by step)
    const was = g.step, up = g.trial > 0, now = g.frame(ms, false, false); if (now && !up && g.step > was && g.pace < 20 && g.mean > g.pace * 2.2) { const most = STEPS[was].cost * g.pace / g.mean * 1.3; let k = STEPS.findIndex(s => s.cost <= most); if (k < 0) k = STEPS.length - 1; if (k > g.step) g.step = Math.min(g.range.low, k); }
    return now;
  }
  pause(frames = 12) { this.run = 0; this.gov.pause(frames); }          // (others' work is on the chip just now)
  get step() { return this.still ? 0 : this.gov.step; }
  get now() { return STEPS[this.step]; }
  get size() { return this.now.size; }
  get spare() { return this.now.spare; }
  get glow() { return this.now.glow; }
}
