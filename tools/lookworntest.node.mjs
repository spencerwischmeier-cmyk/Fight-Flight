// What a flight leaves on the paint (src/jet-worn.js): salt low over the sea, oil with time, frost in the north, rain that washes;
// soot that comes only with its hole and changes sides with it; the badges all drawn. Plain Node, a second.
import * as THREE from 'three';
import { Worn, coldAt, SALTED, OILY, WORN, WORN_LEAN } from '../src/jet-worn.js';
import { Hurt, STAGE_AT } from '../src/jet-hurt.js';
import { hurtStage } from '../src/aircraft/hurt.js';
import { BADGES, drawBadge } from '../src/paint-patterns.js';
import { NORTH } from '../src/north.js';
let good = 0, bad = 0; const check = (n, ok, x = '') => { ok ? good++ : bad++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : x); };
const fly = (w, seconds, o) => { for (let t = 0; t < seconds; t += 1 / 30) w.update(1 / 30, o); return w; }, now = w => w.worn.value.toArray();

const high = fly(new Worn(), 300, { low: 3000 }), deck = fly(new Worn(), 300, { low: 35 }), land = fly(new Worn(), 300, { low: 35, sea: false });
check('salt comes low over the sea, not high up', high.salt === 0 && deck.salt > 0.95, [high.salt, deck.salt]);
check('over land it is dust, and less', land.salt > 0.1 && land.salt < 0.6 * deck.salt, land.salt);
check('an oil film comes with the hours', Math.abs(high.oil - 300 / OILY) < 0.01 && fly(high, OILY, {}).oil === 1);
check('rain washes the salt off, not the oil', (fly(deck, 40, { low: 3000, rain: 1 }), deck.salt === 0 && deck.oil > 0.3), deck.salt);
check('the shader reads the same numbers', now(deck)[1] === 0 && now(high)[2] === 1);
high.wash(); check('the hangar washes it', high.salt + high.oil + high.frost === 0 && now(high).slice(1).every(v => v === 0));
const still = new Worn().set({ salt: 0.5, oil: 2 }); still.update(1, { low: 30 }); still.update(0, { low: 30 }); check('a still picture stays as it was set', still.salt === 0.5 && still.oil === 1);
const ice = fly(new Worn(), 120, { cold: 1 }), cloudy = fly(new Worn(), 20, { cold: 1, cloud: 1 }), clear = fly(new Worn(), 20, { cold: 1 });
check('frost grows in the cold, faster in cloud', ice.frost > 0.7 && ice.frost < 0.8 && cloudy.frost > clear.frost * 1.5, [ice.frost, cloudy.frost, clear.frost]);
check('and goes in the warm, or with the heat of great speed', fly(ice, 20, { cold: 0 }).frost === 0 && fly(cloudy, 20, { cold: 1, mach: 1.5 }).frost === 0);
check('cold over Hoarfell, not at home', coldAt(NORTH, NORTH.x, NORTH.z) === 1 && coldAt(NORTH, 25600, 38400) === 0 && coldAt(null, 0, 0) === 0);
check('the threads of water never jump', (() => { const w = new Worn(); let worst = 0, last = 0; for (let i = 0; i < 900; i++) { w.update(1 / 60, {}); const x = w.worn.value.x, d = (x - last + 1) % 1; worst = Math.max(worst, d); last = x; } return worst < 0.03; })());
check('dry and clean it asks four questions and reads nothing', !WORN.includes('texture2D') && WORN_LEAN.split('texture2D').length === 3 && WORN_LEAN.indexOf('if (uSoak') < WORN_LEAN.indexOf('texture2D') && WORN_LEAN.trimEnd().endsWith('  }\n}'));

// soot and holes: the same numbers, and the same side
const U = new Hurt(); U.fit([1, 2, 3].map(stage => ({ at: [stage, 0, 0], r: 0.3, stage })));
let same = true; for (let d = 0; d <= 100; d++) { U.show(0, 1); U.show(d / 100, 1); const open = U.wounds.value.slice(0, 3).filter(w => w.w > 0.01).length; if (open !== hurtStage(d)) same = false; }
check('soot at every damage where there is a hole, and nowhere else', same && STAGE_AT.length === 4);
U.show(1, 1, -1); check('hit from the left, it burns on the left', U.wounds.value[0].x === -1 && U.wounds.value[2].x === -3); U.show(1, 1, 1); check('and back on the right for the next', U.wounds.value[1].x === 2);

// the badges: each draws something, inside its box
for (const id of BADGES.slice(1)) {
  const at = []; let fills = 0; const put = (...p) => { for (let i = 0; i < p.length; i += 2) at.push([p[i], p[i + 1]]); };
  const g = { save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, closePath() {}, moveTo: put, lineTo: put, bezierCurveTo: put, quadraticCurveTo: put, arc(x, y, r) { put(x - r, y - r, x + r, y + r); }, fill() { fills++; }, stroke() { fills++; } };
  drawBadge(g, id, 0, 0, 1, '#fff'); check('badge ' + id, fills > 0 && at.length > 3 && at.every(p => p.every(v => Number.isFinite(v) && Math.abs(v) < 1.13)), at.find(p => !p.every(v => Math.abs(v) < 1.13)));
}
console.log(`look worn: ${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
