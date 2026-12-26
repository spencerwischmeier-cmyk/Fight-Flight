// The holes in the replay (src/foe-marks.js): written with their time, shown when their time has come, and a new ship in an old one's place is whole.
import { Tape } from '../src/tape.js';
import { game } from '../src/game.js';
import { noteShip, noteGreat, shipThen, greatThen } from '../src/foe-marks.js';
let bad = 0; const check = (n, ok) => { console.log(ok ? 'PASS' : 'FAIL', n); if (!ok) bad++; };
const T = new Tape(), e = { hitA: 0, hitB: 0 }, C = { enemies: [null, e] }, W = Array.from({ length: 6 }, () => ({ x: 0, y: 0, z: 0, w: 0, set(x, y, z, w) { Object.assign(this, { x, y, z, w }); return this; } })), F = { look: { life: { wounds: { value: W } } } };
game.replay = { tape: T, on: false };
T.time = 5; noteShip(C, e); T.time = 10; e.hitA = 230; noteShip(C, e); T.time = 20; e.hitB = 230; e.hitA = -190; noteShip(C, e); T.time = 40; e.hitA = e.hitB = 0; noteShip(C, e);
T.time = 41; noteGreat(F, 0, { x: 1, y: 2, z: 3, w: 4 }); T.time = 50; noteGreat(F, 0, { x: 1, y: 2, z: 3, w: 6 }); noteGreat(F, 1, { x: 9, y: 2, z: 3, w: 4 });
const then = t => { const p = {}; shipThen(T, p, 1, t); return `${p.hitA},${p.hitB}`; };
check('whole before she is hit', then(9) === '0,0'); check('one hole, then two', then(12) === '230,0' && then(21) === '-190,230'); check('a new ship in her place is whole', then(45) === '0,0');
const shows = t => { greatThen(T, F, t); return W.slice(0, 2).map(w => w.w).join(); };
check('the great ship: none, one, wider and another', shows(30) === '0,0' && shows(42) === '4,0' && shows(60) === '6,4' && shows(30) === '0,0');
game.replay.on = true; const n = T.holes.length; noteShip(C, e); check('nothing is written while the film runs', T.holes.length === n);
T.clear(); check('a new flight begins with none', T.holes.length === 0);
process.exit(bad ? 1 : 0);
