// What the music ought to be doing, by how the fight goes (round 13). Plain numbers and no sound: src/audio.js carries it out, always on
// a bar of the piece that is playing (src/music-map.js), and tools/conductortest.node.mjs checks it.
//
//   'fight'  as it was made
//   'rest'   nobody near for a while: the same piece, further off and quieter
//   'still'  a wave is down and the piece has had its say: it ends, a few seconds of wind and engine, and the next piece begins from its
//            own beginning as the next wave comes (its first bars build up while they are on their way)
//   'lift'   the last of a wave, or the last minute of a mission: a little brighter and fuller
export const NEAR = 5200, FAR = 7000;      // metres: a fight begins, and it is over
// Seconds: with nobody near before it rests, and the longest rest (a long way to fly is not flown to half a tune); the longest silence; what makes a
// piece "heard"; after how long a new fight gets a new piece; and how long a wave on its way may take before it counts as nobody near.
const COOL = 14, REST = 60, STILL = 16, HEARD = 45, WORN = 75, COMING = 25;

export class Conductor {
  constructor() { this.reset(); }
  // a new flight
  reset() { this.now = 'fight'; this.calm = 0; this.hot = false; this.down = 0; this.many = 0; this.quietT = 0; this.cleared = false; this.next = false; }
  event(name, a, b) {
    if (name === 'wave') { this.many = 0; this.down = 0; this.wave = true; }
    else if (name === 'kill' && b !== 'ship') { this.down++; this.many = a; }
    else if (name === 'clear') this.cleared = true;
  }
  // One look at the fight, a few times a second. near: metres to the nearest enemy that is awake; busy: a missile in the air, the gun, a hit;
  // left: enemies alive; minute: a mission's last one; heard: seconds the piece has been playing; more: there is another of its kind;
  // own: a mood that keeps its piece whatever happens (a duel). Gives what to do: null, or the new state. `next` says a new piece is due.
  look(dt, { near, busy, left, minute, heard, more, own }) {
    const was = this.now, wave = this.wave; this.wave = false; this.next = false;
    // (what is still in the air when the last of them has gone down is not a fight)
    this.hot = (busy && (left > 0 || near < FAR)) || near < (this.hot ? FAR : NEAR);
    this.calm = this.hot ? 0 : this.calm + dt;
    let to = was;
    if (own) to = minute ? 'lift' : 'fight';
    else if (was === 'still') {
      this.quietT += dt;
      if (wave || this.hot || this.quietT > STILL) { to = 'fight'; this.next = true; this.calm = wave ? -COMING : 0; }
    } else if (minute) to = 'lift';
    else if (this.cleared) { to = more && heard > HEARD ? 'still' : 'rest'; this.quietT = 0; this.calm = COOL; }
    else if (this.hot) {
      to = left === 1 && this.down >= 2 ? 'lift' : 'fight';
      if (was === 'rest' && more && heard > WORN) this.next = true;
    } else if (this.calm > COOL) to = this.calm > COOL + REST ? 'fight' : 'rest';
    this.cleared = false;
    this.now = to;
    return to !== was || this.next ? to : null;
  }
}
