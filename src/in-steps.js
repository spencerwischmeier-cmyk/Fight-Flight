// Something that is made in steps (a generator that stops for breath), and whoever carries it: all of it at once, or for so many milliseconds a frame (BEAT, round 30).
// The villages, the hidden harbour and the old viaduct are made so, behind the title or as he comes near, each a frame of 10 to 30 ms before.
export const whole = it => { let r; do r = it.next(); while (!r.done); return r.value; };
export const some = (it, ms) => { const t = performance.now(); let r; do r = it.next(); while (!r.done && performance.now() - t < ms); return r.done; };      // (true once it is done)
// for a class with a generator `making()`: build() ends it here and now, work(ms) goes on with it; `built` is its own to set
export const inSteps = C => {
  C.prototype.build = function () { if (this.built) return; whole(this._making ??= this.making()); this._making = null; };
  C.prototype.work = function (ms) { if (!this.built && some(this._making ??= this.making(), ms)) this._making = null; return !!this.built; };
};
