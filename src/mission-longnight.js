// The Long Night, the Commodore's airship and the boss of the second act (docs/BOSSES.md), as the last mission of that act sees her (src/mission-last.js): sent in when he has
// nobody left, down out of the northern lights; her gun decks, then her engines, then what she is; her fall, off the coast and clear of the town; and how she stood, for a checkpoint.
// The ship herself is the fight's (`combat.longnight`, a sister of the Nightwharf's class in src/fortress.js); until she is there the Nightwharf stands in for her. The sums are the Hunt's
// (src/mission-fortress.js): this only says which ship, where she comes from and that she is never hidden. No page in it: it runs in Node.
import { wrap } from './mission-logic.js';
import { Hunt } from './mission-fortress.js';

export class LongNight extends Hunt {
  constructor(combat, spec, goal, tell = {}, was = null) {
    super(combat, spec, goal, tell, was); this.at.name = spec.name; if (!was) { this._send(this.x, this.z, spec.high); this.at.x = this.F.pos.x; this.at.y = this.F.pos.y; this.at.z = this.F.pos.z; }
  }
  _send(x, z, y) {
    const C = this.C, s = this.spec, own = !!C.spawnLongNight, F = this.F = own ? C.longnight : C.fortress, X = this._near(x, 'x'), Z = this._near(z, 'z'); this.core = F.slots.find(e => e.fort.kind === 'core');
    (own ? C.spawnLongNight.bind(C) : C.spawnFortress.bind(C))({ x: X, z: Z, y, calm: true, opens: Infinity, dive: s.dive, speed: s.speed, radio: false,
      route: s.route.map(p => ({ x: X + wrap(this.goal.x + p.x - X), z: Z + wrap(this.goal.z + p.z - Z), y: s.y })), heading: Math.atan2(-wrap(this.goal.x + s.route[0].x - X), -wrap(this.goal.z + s.route[0].z - Z)) * 180 / Math.PI });
    F.height = s.y; this.state = 'up'; this._soften();          // (she sinks to where she means to fight)
  }
  _back(k) { super._back(k); this.at.name = this.spec.name; }
  flash() { return false; }          // (no lightning looks for her)
}
