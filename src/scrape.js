// Rock is hard. The gorge's walls and arches hold the jet off (gorge.js, keepOut); this says what touching them costs: a brush
// a few points of armour and a shower of sparks, the more the straighter and faster it was, a long grind some more for
// every second, and rock met head on the jet. Plain numbers, no graphics: tools/scrapetest.node.mjs flies it in Node.
import { SITE, archAt } from './gorge.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const near = (d, W = 65536) => d - W * Math.round(d / W);

// headOn: this straight into the rock (0.6 is 37 degrees off the wall) and faster than `fatal` m/s toward it ends the jet, if there is
// rock and nothing else in front of it (already sliding along the wall, it takes `rubbing`: 49 degrees). brush + knock x (m/s toward the rock): what a first touch costs. grind: armour a second at
// 260 m/s. rest: seconds clear of the rock before the next touch counts as a new one.
export const ROCK = { leaves: 9, headOn: 0.6,          // (leaves: what a touch of trees costs at the most, src/river-run.js: `rub.soft`)
  rubbing: 0.75, fatal: 90, brush: 2, knock: 0.15, most: 30, grind: 7, rest: 0.45 };

// Is (x, y, z), in world metres, inside the ground or an arch?
export function solidAt(ground, x, y, z, room = 0) {
  return ground(x, z) + room > y || !!archAt(near(x - SITE.x), y, near(z - SITE.z), room);
}

const RING = []; for (let i = 0; i < 16; i++) RING.push(Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8));

export class Scrape {
  constructor() { this.clear = 9; this.owed = 0; this.cost = 0; this.closing = 0; this.into = 0; this.time = 0; this.until = 0; this.grace = 0; }

  // The fight has a rule of its own for meeting the ground (combat.js, _surface), which takes any wall for a hillside flown into.
  // Between the walls, and for two seconds after (a jet that is climbing out over the rim), this file is the judge instead.
  judge(inside, now) { if (inside) this.until = now + 2; else if (this.until > now + 2) this.until = 0; return now < this.until; }

  // Once a frame, with flight.rub as flight.js left it. Gives back '' (nothing), 'touch' (just met the rock), 'grind' (still
  // along it) or 'crash'; `cost` is the armour to take off now (whole points: a grind saves its fractions up).
  step(dt, flight, ground) {
    const r = flight.rub;
    this.cost = 0;
    if (!r?.on) { this.clear += dt; return ''; }
    const fresh = this.clear > ROCK.rest, v = flight.speed, headOn = r.easy ? 0.88 : ROCK.headOn;      // (easy: a house's wall, src/areas/city-solid.js: only square into it is the end)
    // (half a second's grace after a brush at a slant: the wall is turning the nose along itself just then)
    if (fresh || r.into >= headOn) this.into = this._into(r, ground); else this.into = r.into;
    this.clear = 0; this.closing = v * this.into;
    if ((fresh || this.time >= this.grace) && this.into >= (fresh ? headOn : Math.max(headOn, ROCK.rubbing)) && this.closing >= ROCK.fatal && !r.soft && this._rockAhead(r, ground)) { this.cost = 100; return 'crash'; }
    if (fresh) { this.time = 0; this.owed = 0; this.grace = this.into < headOn ? 0.5 : 0; this.cost = Math.min(r.soft ? ROCK.leaves : ROCK.most, ROCK.brush + ROCK.knock * this.closing) * (r.easy ? 0.6 : 1); return 'touch'; }
    this.time += dt;
    this.owed += ROCK.grind * dt * clamp(v / 260, 0.4, 2);
    if (this.owed >= 3) { this.cost = 3; this.owed -= 3; }
    return 'grind';
  }
  // How straight in, by the lie of the wall and not of the one boulder that was met: where there is rock in a ring round the jet.
  _into(r, ground) {
    if (Math.abs(r.y) > 0.5) return r.into;                 // (the underside or the back of an arch)
    let x = 0, z = 0;
    for (let i = 0; i < 16; i++) { const c = RING[i * 2], s = RING[i * 2 + 1]; if (solidAt(ground, r.at.x + c * 60, r.at.y, r.at.z + s * 60)) { x += c; z += s; } }
    const l = Math.hypot(x, z);
    return l < 0.5 ? r.into : clamp((r.way.x * x + r.way.z * z) / l, 0, 1);
  }
  // (a bump on the wall or the edge of an arch is not head on: the way the jet was going has to lead on into the rock)
  _rockAhead(r, ground) {
    for (let d = 30; d <= 70; d += 20) if (!solidAt(ground, r.at.x + r.way.x * d, r.at.y + r.way.y * d, r.at.z + r.way.z * d)) return false;
    return true;
  }
}

// ---- the ground warning between the walls. Looking three seconds straight ahead there would see rock at every bend, so
// inside the gorge it looks one second along the way the jet is really going, bend and all.
const HIGH = 300, SIDE = 240;                               // below this height, and this near the water's edge: between the walls
export function between(gorge, p) {
  if (!gorge || p.y > HIGH) return false;
  const at = gorge.site ?? SITE;                             // (the Long Sound in the north is asked about in the same way: src/north.js)
  if (Math.abs(near(p.x - at.x)) > 4400 || Math.abs(near(p.z - at.z)) > 5200) return false;
  if (among(gorge, p)) return true;
  for (let i = 0; i < gorge.arms.length; i++) if (among(gorge.arms[i].line, p)) return true;
  return false;
}
function among(line, p) {
  for (let i = 0; i < line.length; i++) { const q = line[i], x = near(p.x - q.x), z = near(p.z - q.z), w = q.width / 2 + SIDE; if (x * x + z * z < w * w) return true; }
  return false;
}
// `turn`: how fast the way the jet is going swings round (radians a second, seen from above)
export function rockSoon(flight, ground, turn) {
  const p = flight.pos, w = flight.path, v = flight.speed;
  let x = p.x, y = p.y, z = p.z, hx = w.x, hz = w.z;
  const c = Math.cos(turn * 0.2), s = Math.sin(turn * 0.2);
  for (let i = 0; i < 5; i++) {
    const nx = hx * c - hz * s; hz = hx * s + hz * c; hx = nx;
    x += hx * v * 0.2; y += w.y * v * 0.2; z += hz * v * 0.2;
    if (solidAt(ground, x, y, z, 14)) return true;
  }
  return false;
}
