// The Hush (act 7): where a quarter of Halcyon has gone dark (src/city-light.js), low over it nobody can lock on anybody, radar and marks fade but for what is within a gun's reach, and the radio crackles.
// Every class of the seventh act that is a `Halcyon` (src/mission-halcyon.js) has one, `this.hush`, and need do nothing. The first form: it knows whether he is in it.
export const HUSH = { high: 900 };
export class Hush {
  constructor(J) { this.J = J; this.C = J.C; this.k = 0; this.on = false; this.off = false; this.askT = 0; }
  update() {}
  release() {}
}
