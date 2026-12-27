// What the hands feel: controller rumble, where the browser offers it.
//
// A controller with rumble motors shows up in the Gamepad API with a `vibrationActuator` (a strong, slow motor and
// a weak, quick one). Most phones' browsers do not offer it, and plenty of controllers have none: everything here
// fails silently, and the game plays the same without it. Nothing is asked of the player but one switch in the
// settings sheet (kept on the device as 'rumble').
//
//   update(dt, s)   every frame while flying: s = { flight, firing, dead }. The afterburner is a steady low rumble,
//                   the gun a quick buzz, buffet (near the stall, in a high-G turn) a shake, skimming the sea and
//                   the air brake at speed a rattle.
//   pulse(strong, weak, ms)   a one-off knock: a hit, the afterburner lighting, going through Mach 1.
//   stop()          quiet at once (paused, shot down, back on the title screen).
const clamp01 = x => Math.min(1, Math.max(0, x));
const quiet = () => {};        // a rumble that could not be played is nobody's problem

export class Haptics {
  constructor({ store } = {}) {
    this.store = store;
    this.on = (store?.get('rumble', '1') ?? '1') === '1';
    this.clock = 0; this.next = 0;
    this.kickS = 0; this.kickW = 0; this.kickT = 0;      // a knock still being felt: how hard on each motor, and for how much longer
    this.live = false;                                   // a rumble was sent that has not been told to stop yet
    this.sent = 0;                                       // how many effects have been sent (for the checks)
    this.last = { strong: 0, weak: 0 };                  // the last one (for the checks)
    this._fx = { startDelay: 0, duration: 140, weakMagnitude: 0, strongMagnitude: 0 };     // one object, used again each time
  }

  // The first connected controller that can rumble, or null.
  _pad() {
    let list;
    try { list = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : null; } catch (e) { return null; }
    if (!list) return null;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p && p.connected !== false && (p.vibrationActuator || p.hapticActuators?.length)) return p;
    }
    return null;
  }
  // Whether there is anything here to rumble: the settings sheet shows its switch only then.
  get can() { return !!this._pad(); }

  set(on) { this.on = !!on; this.store?.set('rumble', this.on ? '1' : '0'); if (!this.on) this.stop(); }

  _send(strong, weak, ms) {
    const p = this._pad();
    if (!p) return false;
    strong = clamp01(strong); weak = clamp01(weak);
    this.sent++; this.last.strong = strong; this.last.weak = weak; this.live = strong > 0 || weak > 0;
    try {
      const a = p.vibrationActuator;
      if (a?.playEffect) {
        const fx = this._fx;
        fx.duration = ms; fx.strongMagnitude = strong; fx.weakMagnitude = weak;
        a.playEffect(a.type === 'dual-rumble' || !a.type ? 'dual-rumble' : a.type, fx)?.catch?.(quiet);
      } else p.hapticActuators?.[0]?.pulse?.(Math.max(strong, weak), ms)?.catch?.(quiet);      // (an older shape of the same thing)
    } catch (e) { /* this controller, or this browser, will not: carry on without */ }
    return true;
  }

  // A one-off knock. It is felt at once, and kept up through the steady rumble for as long as it lasts.
  pulse(strong, weak = strong, ms = 160) {
    if (!this.on) return;
    const s = Math.max(this.kickS, strong), w = Math.max(this.kickW, weak);
    if (!this._send(s, w, ms)) return;                    // nothing here to rumble: nothing to keep up either
    this.kickS = s; this.kickW = w; this.kickT = Math.max(this.kickT, ms / 1000);
    this.next = this.clock + Math.min(0.09, ms / 1000);
  }

  update(dt, s) {
    this.clock += dt;
    if (this.kickT > 0 && (this.kickT -= dt) <= 0) { this.kickS = 0; this.kickW = 0; }
    if (!this.on || this.clock < this.next) return;
    this.next = this.clock + 0.09;                        // ten or so short overlapping effects a second make one steady rumble
    const f = s.flight;
    let strong = this.kickS, weak = this.kickW;
    if (f && !s.dead) {
      // (the burner is felt as it lights, and after two seconds is only just there: he holds it most of a fight, and under a steady hum the small taps that mean something are not felt)
      this.burnT = (f.boost ?? 0) > 0.4 ? (this.burnT ?? 0) + 0.09 : 0;
      const burn = (f.spool ?? f.boost ?? 0) * (f.boost ?? 0) * (1 - 0.62 * clamp01((this.burnT - 1.2) / 1.4)), buffet = f.buffet ?? 0, low = f.low ?? 0;
      const drag = (f.brake ?? 0) * Math.min(1, (f.speed ?? 0) / 500);      // the air brake out in the airflow
      strong = Math.max(strong, 0.16 * burn, 0.55 * buffet, s.firing ? 0.3 : 0);
      weak = Math.max(weak, 0.22 * burn, 0.35 * buffet, 0.3 * low, 0.3 * drag, s.firing ? 0.7 : 0);
    }
    if (strong > 0.02 || weak > 0.02) this._send(strong, weak, 140);
    else if (this.live) this.stop();
  }

  stop() {
    this.kickS = this.kickW = this.kickT = 0;
    if (!this.live) return;
    this.live = false;
    try {
      const a = this._pad()?.vibrationActuator;
      if (a?.reset) a.reset()?.catch?.(quiet); else if (a?.playEffect) { const fx = this._fx; fx.duration = 1; fx.strongMagnitude = 0; fx.weakMagnitude = 0; a.playEffect('dual-rumble', fx)?.catch?.(quiet); }
    } catch (e) { /* nothing to stop */ }
  }
}
