// A harbour town as it is heard (src/place-sound.js, TOWN): flown past low, its water and its bell are heard, from the side they are on; from far off, or
// when the recordings are not there, nothing. No sound card, no browser. usage: node tools/townsoundtest.node.mjs
import { Places, TOWN, TOWN_NOW } from '../src/place-sound.js';
import { SFX } from '../src/sounds.js';
import { TOWNS, spotOf } from '../src/town.js';
let fails = 0; const check = (ok, what, more = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${more ? ' (' + more + ')' : ''}`); if (!ok) fails++; };
const t = TOWNS[0], names = ['harbourLoop', 'buoyBell'], had = names.map(n => SFX[n]);
const param = () => ({ setTargetAtTime() {}, value: 0 });
function pass(off, up, there) {
  names.forEach((n, i) => { if (there) SFX[n] ??= { gain: 1, files: [] }; else if (!had[i]) delete SFX[n]; });
  const heard = { most: 0, shots: [] }, a = { clock: 0, ear: { x: 0, y: up, z: 0, rx: 1, ry: 0, rz: 0 }, level: { effects: 1 }, radio: { cur: null }, seated: false, bus: { engine: {} }, ctx: { currentTime: 0 },
    _gain: () => ({ gain: param(), connect() {}, disconnect() {} }), _loop: (L, level) => { heard.most = Math.max(heard.most, level); }, play: (n, o) => { heard.shots.push([n, o.pos.x, o.pos.z]); return null; } };
  const P = new Places(a), s = { started: true, film: false, flight: { gear: 1, pos: a.ear, speed: 160 }, scenery: { sky: 'noon', rain: 0, towns: TOWNS.map(q => ({ name: q.name, x: q.x, z: q.z, y: q.height, inland: q.inland })) } };
  for (let k = 0; k < 40 * 60; k++) { const u = (k / 60 * 160) % 1600 - 800, p = spotOf(t, u, off); a.clock = a.ctx.currentTime = k / 60; a.ear.x = p.x; a.ear.z = p.z; P.update(1 / 60, s); if (k % 60 === 0) P.wants(() => {}, s); }
  return heard;
}
const low = pass(-200, 60, true), far = pass(-6000, 60, true), without = pass(-200, 60, false);
check(low.most > 0.1 && low.most < 1, 'the water in the harbour is heard from a jet that goes past low', `at most ${low.most.toFixed(2)}`);
const bell = low.shots.filter(q => q[0] === 'buoyBell'), at = spotOf(t, ...TOWN_NOW[0].quay);
check(bell.length > 0 && bell.every(q => Math.hypot(q[1] - at.x, q[2] - at.z) < 1), 'the bell rings off the end of the breakwater', `${bell.length} times in 40 s, ${low.shots.length} sounds in all`);
check(!far.most && !far.shots.length, 'nothing of it six kilometres out');
check(!without.shots.some(q => names.includes(q[0]) && !had[names.indexOf(q[0])]) && (had[0] || !without.most), 'and without the recordings nothing breaks', `${without.shots.length} calls of gulls`);
check(TOWN.every(q => q.quay) && TOWN_NOW.every(q => q.quay), 'everything there has a place');
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
