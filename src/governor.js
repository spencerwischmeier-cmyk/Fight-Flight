// The governor: keeps the game at the screen's own pace by giving up looks a little at a time, cheapest first.
//
// It is told how long each frame took (from one frame's start to the next) and answers with a step on a ladder. Step 0
// is everything; each step down costs the graphics chip less. It goes down at once when frames come late, and up again
// only after a quiet spell; a step up that turned out too much is not tried again for a good while, and longer each
// time, so it does not see-saw. Where it settled is remembered for the next flight.
//
// The screen's pace. A phone draws 60 times a second (some 120; in Low Power Mode an iPhone gives a web page 30 and no
// more, however little is asked of it). A frame can only ever be shown on one of the screen's beats, so a page that
// needs 17 ms on a 60 a second screen gets 33: the governor cannot see how near the edge it is, only fall over it.
// Hence the trial steps up, and hence `pace`: in Low Power Mode 33 ms is as good as it gets, and shrinking the picture
// to chase 60 would only make it ugly. It learns the pace from frames in which nothing was drawn (idle: the pause
// menu, the first moments of loading), or by finding that half the work did not shorten the frames at all.
//
// No page, no three.js: plain sums, checked in Node by tools/governortest.node.mjs. main.js puts the steps to work.

// Every rung: `size` of the picture each way (1: as sharp as the setting allows), the clouds (`cloudScale`, `steps`,
// `lightSteps`, `lightHold`, `stride`: see world.js), `shadowEvery` how many frames one drawing of the shadows serves, and `cost`, the
// chip's work beside step 0, counted (tools/pixelcost.mjs, RUNG=0 to 8; round 18): the mean of a fight among clouds and of flying low over land.
// Among the clouds step 1 gives back 12 % and step 2 18, low over the land 3 to 4: there the ground is three quarters of a frame, and only the picture's size (step 3 on) helps (so there it goes to 3 at once: LOW_STEP).
// What goes first (round 18, every step drawn beside step 0: docs/SPEED.md): the clouds' own picture coarser, 1/16 and then 1/25 of the points, is hardly seen and is the largest saving there is;
// (round 30: `cloudRays`: the rays of one frame lie further apart than the points of the picture they are gathered in, and fall elsewhere every frame: CLOUD_ACCUM_FRAG. Four to nine sixteenths of the march, and as sharp)
// longer strides (from step 3 on) smooth the lumps away and save little by then. NEVER the five looks at the light: four or three saved one in a hundred and turned the whole inside of a cloud at dusk from mauve to orange, at every step up or down.
// `spare` (round 13): how much of the small things is given up, 0 to 3, first of all: `world.spare`, and whoever draws
// them asks there. The last wisps of old smoke and how much of it may lie over itself (combat.js), the shreds of cloud (cloud-wake.js),
// how many trees and up to what height the near ones (trees.js), how often the passing of time is worked out (sky-hours.js).
export const LADDER = [
  { size: 1, cloudScale: 3, cloudRays: 4, steps: 80, lightSteps: 5, lightHold: 0, stride: 1, shadowEvery: 1, spare: 0, cost: 1 },
  { size: 1, cloudScale: 4, cloudRays: 5, steps: 80, lightSteps: 5, lightHold: 1, stride: 1, shadowEvery: 2, spare: 1, cost: 0.94 },
  { size: 1, cloudScale: 5, cloudRays: 6, steps: 80, lightSteps: 5, lightHold: 1, stride: 1, shadowEvery: 2, spare: 2, cost: 0.91 },
  { size: 0.91, cloudScale: 5, cloudRays: 6, steps: 72, lightSteps: 5, lightHold: 1, stride: 1.15, shadowEvery: 2, spare: 2, cost: 0.75 },
  { size: 0.82, cloudScale: 5, cloudRays: 6, steps: 64, lightSteps: 5, lightHold: 1, stride: 1.3, shadowEvery: 2, spare: 2, cost: 0.61 },
  { size: 0.74, cloudScale: 5, cloudRays: 6, steps: 58, lightSteps: 5, lightHold: 1, stride: 1.45, shadowEvery: 2, spare: 3, cost: 0.49 },
  { size: 0.66, cloudScale: 5, cloudRays: 6, steps: 52, lightSteps: 5, lightHold: 1, stride: 1.6, shadowEvery: 3, spare: 3, cost: 0.39 },
  { size: 0.58, cloudScale: 5, cloudRays: 6, steps: 46, lightSteps: 5, lightHold: 1, stride: 1.8, shadowEvery: 3, spare: 3, cost: 0.3 },
  { size: 0.5, cloudScale: 5, cloudRays: 6, steps: 42, lightSteps: 5, lightHold: 1, stride: 2, shadowEvery: 3, spare: 3, cost: 0.22 },
];
// One rung above the top (step -1, round 15): everything of step 0 drawn half as fine again, for a phone with room to spare. An iPhone's screen has three points to
// each of the page's, we draw two: at this step nearly two and a half. It cannot be seen beforehand whether there is room, so it is tried once, after a good while
// without one late frame at step 0; where it fails, or fails later as the phone warms, it is left for ten minutes, and after the third time on this
// phone for good (until "Picture" is chosen anew). Never in Low Power Mode. A phone that draws at full looks with little to spare never notices more than one short try.
export const SHARPER = { ...LADDER[0], size: 1.22, cloudScale: 4, cloudRays: 5, cost: 1.37 };      // (clouds are soft: theirs stays about as fine as at step 0, and a tenth of the frame is saved)
export const rung = k => (k < 0 ? SHARPER : LADDER[k]);
const SHARP_QUIET = 25000, SHARP_TRIES = 3;
// Half as many points again are half as much heat again, and a hot phone is slowed by its maker until frames come late (round 17). So the sharper step is a treat, not a habit: after
// SHARP_REST of it the picture goes back to step 0 at the next moment nobody is flying (the title, the hangar), after SHARP_MOST in any case, and it is not tried again until it has rested as long.
const SHARP_REST = 8 * 60000, SHARP_MOST = 15 * 60000;
// Low over the land the ground is four fifths of a frame and steps 1 and 2 save next to nothing of it: late there, it goes to the first smaller picture at once, not by way of two that do not help.
const LOW_STEP = 3;
// And each of the two, up high and low over the land, keeps the step it was found to need (round 21): coming down it goes there at once, not after one to two seconds of late frames each time, and
// going up again it is back at the finer one a moment later, where it used to climb a step every five seconds. (ms on one side before it counts as being there: down is soon; up may be a hop over a ridge, and every change of the picture's size is seen)
const DOWN = 200, UP = 3000;
// Where each choice of "Picture" may move, and where it begins when nothing is remembered. "Best looking" gives way
// too, but only so far: a picture that cannot be played helps nobody.
export const RANGES = { auto: { top: -1, low: 8, start: 2 }, best: { top: -1, low: 5, start: 0 }, smooth: { top: 4, low: 8, start: 4 } };

const WINDOW = 24, WINDOW_MS = 400;          // a judgement is made on this many frames, or on this long when they are few
const SETTLE = 8, SETTLE_MS = 350;           // frames not counted after a change (the change itself takes a moment), or this long when they are few
const TRIAL_WINDOW = 10;                     // a step up is judged sooner: if it is too much it should not be seen for long
const QUIET = 5000, QUIET_MAX = 20000;       // ms without a late frame before a step up is tried; after a failed one, longer
const TRIAL = 4000;                          // a step up that brings late frames within this long has failed
const BLOCK = 30000, BLOCK_MAX = 600000;     // and is then left alone this long, three times longer at each failure

export class Governor {
  // (ladder, ranges, name: another one's own steps, where they may move, and under what name they are kept: the briefing table's, src/briefing-pace.js)
  constructor({ mode = 'auto', get = null, set = null, ladder = LADDER, ranges = RANGES, name = 'gov' } = {}) {
    this.ladder = ladder; this.ranges = ranges; this.name = name;
    this.get = get; this.set = set;          // the device's memory, if there is any: get(key) and set(key, value)
    this.pace = 1000 / 60;                   // ms between frames that count as "on time"
    this.sure = false;                       // the pace was measured on empty frames, not guessed
    this.fails = new Array(this.ladder.length + 1).fill(0); this.shut = new Array(this.ladder.length + 1).fill(0);      // (the last of each: step -1)
    this.sharpFails = Math.max(0, parseInt(this.get?.(this.name + '-sharp') ?? '0', 10) || 0);
    this.ms = new Float64Array(WINDOW); this.n = 0; this.sum = 0; this.skip = 30; this.skipMs = 0;
    this.i = new Float64Array(24); this.in = 0;
    this.clock = 0; this.quiet = 0; this.wait = QUIET; this.trial = 0; this.lateN = 0; this.since = 0;
    this.from = 0; this.fromMs = 0; this.clean = 0;         // where the present slide down began, and how long frames were then
    this.flat = null; this.cool = 0;
    this.hot = null;                         // found to be held to 30 by the phone itself, in flight: the step it had then. No finer until 60 comes back: there half the frames are half the heat, and 60 is only seen to be back by a picture that can be drawn in time
    this.changes = 0; this.sharpFor = 0;      // (ms at the sharper step, less the rest since)
    this.setMode(mode);
  }

  setMode(mode) {
    this.mode = this.ranges[mode] ? mode : 'auto'; this.range = this.ranges[this.mode];
    let kept = parseInt(this.get?.(this.name + '-' + this.mode) ?? '', 10);
    if (Number.isFinite(kept) && kept < 0 && this.sharpFails >= SHARP_TRIES) kept = 0;
    this.step = Number.isFinite(kept) ? Math.min(this.range.low, Math.max(this.range.top, kept)) : this.range.start;
    this.saved = this.step; this.fromMs = 0; this.quiet = 0; this.trial = 0; this.wait = Number.isFinite(kept) ? QUIET * 2.5 : QUIET;      // (it settled there for a reason: no hurry to try more)
    const land = parseInt(this.get?.(this.name + '-land-' + this.mode) ?? '', 10); this.land = Number.isFinite(land) ? land : null; this.high = null; this.isLow = false; this.side = 0; this.held = this.step;      // (land, high: the steps found for the two)
    this.fails.fill(0); this.shut.fill(0); this.there = [this.fails.slice(), this.shut.slice()]; this._again();
  }
  // He has come down over the land, or gone up from it: to the step that side was left at. (Too fine after all: it gives way as ever. Too coarse: it tries the finer ones as ever.)
  _cross(low) {
    this.isLow = low; this.side = 0; [this.fails, this.shut, this.there] = [this.there[0], this.there[1], [this.fails, this.shut]];      // (what failed down there says nothing of up here)
    if (low) { this.high = Math.max(0, this.held); this.trial = 0; return this.land != null && this.land > this.step && this._go(this.land); }
    const was = this.land; this.land = this.held; this.trial = 0; if (this.land !== was) this.set?.(this.name + '-land-' + this.mode, String(this.land));
    if (this.high == null || this.high >= this.step || !this._go(this.high)) return false;
    this.trial = TRIAL; return true;
  }
  get now() { return this.step < 0 ? SHARPER : this.ladder[this.step]; }
  // chosen by hand: what failed on this phone before may be tried again
  forgive() { this.sharpFails = 0; this.set?.(this.name + '-sharp', '0'); }
  _i(k) { return k < 0 ? this.ladder.length : k; }
  _sharpFailed() { this.shut[this.ladder.length] = this.clock + BLOCK_MAX; this.set?.(this.name + '-sharp', String(++this.sharpFails)); if (this.get?.(this.name + '-' + this.mode) === '-1') { this.saved = 0; this.set?.(this.name + '-' + this.mode, '0'); } }

  _again() { this.n = 0; this.sum = 0; this.lateN = 0; this.skip = Math.max(this.skip, SETTLE); this.skipMs = 0; }
  _go(step) {
    step = Math.min(this.range.low, Math.max(this.range.top, step));
    if (step === this.step) return false;
    this.step = step; this.changes++; this.quiet = 0; this.clean = 0; this.since = 0; this._again();
    return true;
  }
  // Something that is not flying is on (a menu, a film's cut, a long stall): what is being timed starts afresh.
  pause(frames = 20) { this.skip = frames; this.flat = null; this._again(); }

  // A frame in which nothing was drawn: how often the screen comes round when nothing holds it up.
  idle(ms) {
    if (ms > 60 || ms < 3) { this.in = 0; return; }
    this.i[this.in++] = ms;
    if (this.in < this.i.length) return;
    this.in = 0;
    this._pace(this.i.slice().sort());
  }
  // (at start-up there is only time for a few)
  idleList(list) { if (list.length >= 5) this._pace(Float64Array.from(list).sort()); }
  _pace(sorted) {
    const mid = sorted[sorted.length >> 1];
    const was = this.sure && this.pace < 20;
    this.pace = mid > 27 && mid < 40 ? 1000 / 30 : 1000 / 60; this.sure = true; if (was === this.pace > 20) this._again();      // (known to have changed: what is half timed belongs to the old one)
    if (this.pace < 20) this.hot = null; else if (was) this.hot = Math.max(0, this.fromMs > 0 ? this.from : this.step);      // (it was 60 when the game began: it has grown hot, or its battery is being saved)      // (a faster screen is held to 60 too: an even 60 beats an uneven 90)
  }

  // A frame of flying took `ms`. True when the step has changed.
  // `flying`: false on the title and in the hangar, whose pictures cost less: the sharpest step is only ever tried where it has to hold
  // `low`: low over land
  frame(ms, flying = true, low = false) {
    this.clock += ms; this.since += ms;
    this.sharpFor = Math.max(0, this.sharpFor + (this.step < 0 ? ms : -ms));
    if (this.step < 0 && this.sharpFor > (flying ? SHARP_MOST : SHARP_REST)) { this.shut[this.ladder.length] = this.clock + this.sharpFor; this.trial = 0; return this._go(0); }
    if (low === this.isLow) { this.side = 0; this.held = this.trial > 0 ? this.step + 1 : this.step; } else this.side += ms;      // (held: what he had as he left this side)
    if (this.side > (low ? DOWN : UP) && this._cross(low)) return true;
    if (this.skip > 0) { this.skip--; if ((this.skipMs += ms) > SETTLE_MS) this.skip = 0; return false; }
    if (this.saved !== this.step && this.since > 8000 && !low) { this.saved = this.step; this.set?.(this.name + '-' + this.mode, String(this.step)); }
    this.ms[this.n++] = ms; this.sum += ms;
    if (this.n < (this.trial > 0 ? TRIAL_WINDOW : WINDOW) && !(this.sum >= WINDOW_MS && this.n >= 8)) return false;
    // one long frame in a window is a stall (something being got ready), not the pace: it is left out
    const n = this.n, a = this.ms; let worst = 0, late = 0;
    for (let i = 0; i < n; i++) if (a[i] > worst) worst = a[i];
    const mean = (this.sum - worst) / (n - 1); let spread = 0;
    for (let i = 0; i < n; i++) if (a[i] > this.pace * 1.4) late++;
    for (let i = 0, left = false; i < n; i++) { if (!left && a[i] === worst) { left = true; continue; } spread = Math.max(spread, Math.abs(a[i] - mean)); }
    if (late > 0) late--;
    const took = this.sum, load = mean / this.pace;
    this.n = 0; this.sum = 0; this.mean = mean;

    // (guessed Low Power Mode, but here is a faster frame: it was not, or it has been turned off)
    if (this.pace > 20 && mean < 26) { this.pace = 1000 / 60; this.fromMs = 0; this.hot = null; return false; }

    // (a page held to every second beat is late by 33 ms, never by 17: frames of 50 ms are a 60 a second screen's, and this phone is slow, not held)
    if (this.hot != null) { let odd = 0; for (let i = 0; i < n; i++) if (a[i] > 43 && a[i] < 57) odd++; if (odd > 1) { this.pace = 1000 / 60; this.hot = null; this.cool = this.clock + 4 * BLOCK; } }
    const flat = mean > 31 && mean < 36 && spread < 3; if (!flat) this.flat = null; else this.flat ??= this.now.cost;      // (flat: what the chip was asked for when the frames began to be all of 33 ms)

    this.lateN = late / n > 0.09 ? this.lateN + 1 : Math.max(0, this.lateN - 0.34);
    if (load > 1.22 || this.lateN >= 3) {
      if (this.trial > 0) {                   // a step up that did not hold: back, and not again for a while
        const k = this.step; if (k < 0) { this.trial = 0; this.wait = QUIET; this._sharpFailed(); return this._go(0); }
        this.fails[k]++; this.shut[k] = this.clock + Math.min(BLOCK_MAX, BLOCK * 3 ** (this.fails[k] - 1));
        this.wait = Math.min(QUIET_MAX, this.wait * 1.6); this.trial = 0;
        return this._go(k + 1);
      }
      if (this.step < 0) this._sharpFailed();
      if (!(this.fromMs > 0)) { this.from = this.step; this.fromMs = mean; }
      // half the work and not a moment quicker, every frame the same 33 ms: it is the screen that is slow. Until round 22 this was only asked on a phone whose pace had not been measured at the start;
      // but an iPhone that grows hot in the middle of a flight gives a page every second beat from then on, and the picture went down to its coarsest step for nothing and stayed there.
      const gave = this.now.cost / (this.flat ?? 1e-9), least = this.step === this.range.low;
      if (this.pace < 20 && flat && this.clock > this.cool && (this.sure ? gave < 0.34 || least && gave < 0.6 : gave < 0.5 || least)) {
        this.pace = 1000 / 30; const back = Math.max(0, this.from); this.fromMs = 0; if (this.sure) this.hot = back;
        return this._go(back);
      }
      return this._go(Math.max(this.step + (load > 2.4 ? 3 : load > 1.55 ? 2 : 1), low && this.step < LOW_STEP ? LOW_STEP : 0));
    }
    this.quiet = late / n <= 0.05 ? this.quiet + took : 0;
    this.clean = late === 0 && flying ? this.clean + took : 0;
    if (this.quiet > 1500) this.fromMs = 0;
    if (this.trial > 0 && (this.trial -= took) <= 0) { if (this.step >= 0) this.fails[this.step] = 0; this.wait = QUIET; }
    if (this.quiet < this.wait || this.trial > 0) return false;
    const up = this.step - 1;
    if (up < this.range.top || this.shut[this._i(up)] > this.clock || this.hot != null && up < this.hot) return false;
    if (up < 0 && (this.clean < SHARP_QUIET || this.pace > 20 || this.sharpFails >= SHARP_TRIES)) return false;
    if (this._go(up)) { this.trial = TRIAL; return true; }
    return false;
  }
}

// The clock the flying runs on. Frames are shown on the screen's even beats, but the times the browser reports for them
// are whole milliseconds and wander by one or two: moved by those, everything trembles a little at speed. A frame that
// lasted near enough one, two or three beats is taken to have lasted just that, and what that leaves over is paid back
// a sliver at a time, so the clock never drifts from the real one.
export class Beat {
  constructor() { this.owed = 0; this.beat = 1000 / 60; }
  smooth(ms) {
    let best = ms;
    for (let k = 1; k <= 3; k++) if (Math.abs(ms - k * this.beat) < 1.8) { best = k * this.beat; break; }
    if (best === ms) for (const b of [1000 / 120, 1000 / 90]) if (Math.abs(ms - b) < 1.2) { best = b; break; }
    this.owed += ms - best;
    const pay = Math.max(-0.25, Math.min(0.25, this.owed * 0.1));
    this.owed = Math.max(-20, Math.min(20, this.owed - pay));
    return best + pay;
  }
}

// A screen that comes round 100 times a second or more (some phones: 120) would show a picture that takes 10 ms for one beat and the next for two:
// that trembles, though the average is high. There every second beat is drawn on, or whichever is nearest to 60 a second, evenly, and
// the chip rests in between. The screen's beat is the middle one of the last so many calls; on any other screen every call is drawn on, as ever.
export class Pacer {
  constructor() { this.gaps = new Float64Array(31); this.n = 0; this.last = -1; this.drawn = -1e9; this.beat = 1000 / 60; this.every = 1; this.sum = 0; this.sorted = new Float64Array(31); }
  // called at every beat: is this one to be drawn on?
  due(now) {
    const gap = now - this.last; this.last = now;
    if (gap > 0 && gap < 60) {
      this.gaps[this.n++] = gap; this.sum += gap;
      if (this.n === this.gaps.length) {
        const mean = this.sum / this.n; this.n = 0; this.sum = 0; this.sorted.set(this.gaps); this.sorted.sort(); this.beat = this.sorted[15];
        // (a 60 one under load may be told of its frames 26 and 7 ms apart by turns: the middle one can be the 7, but not the mean.
        // And busy frames swallow beats: seen from here the screen is then a 60 one, every call is drawn on, and that is even too)
        this.every = this.beat < 10.4 && mean < 12 ? Math.max(1, Math.round(1000 / 60 / this.beat)) : 1;
      }
    }
    if (this.every > 1 && now - this.drawn < (this.every - 0.5) * this.beat && now > this.drawn) return false;
    this.drawn = now;
    return true;
  }
}
