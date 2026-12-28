// The countries without a page (src/areas/): the heights, the rim, the bands the threads make, the hills' shadows, and going from one to another.   node tools/areastest.node.mjs
import { AREAS, areaOf, installAreas, worldOf } from '../src/areas/areas.js';
import { Heights, MID, WORLD, curve } from '../src/areas/heights.js';
import { makeRows, bandLists, shadeRows, EDGE_STEP } from '../src/areas/making.js';
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
let seed = 7; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647, spot = (r = 20000) => (dice() * 2 - 1) * r;

check('eight countries, one an act', AREAS.length === 8 && AREAS.every((a, i) => a.act === i + 1 && a.id && a.name && a.line));
check('home is asked elsewhere, and what is not made yet is null', areaOf('home') === null && areaOf('delta') === null && worldOf('north') === 'home');
for (const A of AREAS.filter(a => a.land).map(a => a.land)) {
  const say = w => `${A.id}: ${w}`, it = areaOf(A.id), H = it.heights, n = H.n;
  // asked one by one (as a mission's stand-ins do), before anything is made
  const pts = Array.from({ length: 3000 }, () => [spot(), spot()]), t0 = performance.now(), lazy = pts.map(([x, z]) => H.at(x, z)); console.log(`     ${A.id}: 3,000 heights out of the blue ${Math.round(performance.now() - t0)} ms`);
  check(say('a point of the grid has the height the country gives it'), Array.from({ length: 500 }, () => [Math.round(spot(H.half - 660) / A.cell) * A.cell, Math.round(spot(H.half - 660) / A.cell) * A.cell]).every(([x, z]) => Math.abs(H.at(x, z) - A.height(x, z)) <= H.step * 0.51));
  check(say('nothing goes out of its range'), pts.every(([x, z]) => { const h = A.height(x, z); return h > H.lo && h < H.lo + 65535 * H.step; }));
  // in bands, as the threads make them
  const whole = new Heights(A), L = bandLists(n, n); for (const _ of makeRows(whole, 0, n, L)); whole.whole = true; whole.rim();
  check(say('the whole grid says what the single questions said'), pts.every(([x, z], i) => Math.abs(whole.at(x, z) - lazy[i]) < 1e-9));
  { const j0 = 700, j1 = 964, B = new Heights(A), b = bandLists(n, j1 - j0); for (const _ of makeRows(B, j0, j1, b)); const same = (a, w, from) => { for (let i = 0; i < a.length; i++) if (a[i] !== w[from + i]) return false; return true; };
    check(say('a band made by itself is the same as in the whole'), same(b.lean, L.lean, j0 * n * 2) && same(b.ground, L.ground, j0 * n) && same(b.open, L.open, (j0 >> 1) * (n >> 1)) && same(b.grows, L.grows, (j0 >> 1) * (n >> 1))); }
  { const G = whole.near, bad = []; for (let k = 0; k < 4000; k++) { const i = 2 + Math.floor(dice() * (n - 5)), j = 2 + Math.floor(dice() * (n - 5)), o = j * n + i, c = [G[o], G[o + 1], G[o + n], G[o + n + 1]], h = (whole.at((i + dice()) * A.cell - whole.half, (j + dice()) * A.cell - whole.half) - whole.lo) / whole.step; if (Math.max(Math.abs((i + 1) * A.cell - whole.half), Math.abs((j + 1) * A.cell - whole.half)) < whole.half - 700 && (h < Math.min(...c) - 0.01 || h > Math.max(...c) + 0.01)) bad.push(h); } check(say('between four points it never swings past them'), !bad.length, String(bad.length)); }
  // the rim: no step where the country ends, none where the world begins again
  let most = 0, seam = 0; for (let k = 0; k < 60; k++) { const a = spot(); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let was = null; for (let d = whole.half - 1500; d < whole.half + 1500; d += 5) { const h = whole.at(x ? x * d : a, z ? z * d : a); if (was !== null) most = Math.max(most, Math.abs(h - was)); was = h; } seam = Math.max(seam, Math.abs(whole.at(x ? MID - 0.5 : a, z ? MID - 0.5 : a) - whole.at(x ? MID + 0.5 : a, z ? MID + 0.5 : a))); } }
  check(say('no wall at its edge'), most < 12, `steepest 5 m: ${most.toFixed(1)} m`); check(say('and no step where the world begins again'), seam < 1.5, `${seam.toFixed(2)} m`);
  { const far = []; for (let k = 0; k < 4000; k++) { const x = spot(MID), z = spot(MID); if (Math.max(Math.abs(x), Math.abs(z)) > whole.half + 3000) far.push(whole.at(x, z)); } console.log(`     ${A.id}: past its edge ${far.length} looks, ${Math.min(...far).toFixed(0)} to ${Math.max(...far).toFixed(0)} m, ${(far.filter(h => h > 0).length / far.length * 100).toFixed(0)} % land`); }
  // the hills' shadows against a walk toward the sun, point by point
  for (const [az, el] of [[20, 1.4], [51, 48], [200, 9], [284, 30]]) {
    const x = Math.sin(az / 57.2958), z = -Math.cos(az / 57.2958), tan = Math.tan(el / 57.2958), edge = new Uint8Array(n * n); for (const _ of shadeRows(whole, x, z, tan, edge)); let wrong = 0, many = 0;
    for (let k = 0; k < 1500; k++) { const i = 60 + Math.floor(dice() * (n - 120)), j = 60 + Math.floor(dice() * (n - 120)), px = i * A.cell - whole.half, pz = j * A.cell - whole.half, h = Math.max(whole.at(px, pz), 0), said = (edge[j * n + i] - 128) * EDGE_STEP; if (Math.abs(said) < 6) continue; let least = 1e9; for (let d = A.cell; d < 1300 / tan && Math.max(Math.abs(px + x * d), Math.abs(pz + z * d)) < whole.half - 700; d += A.cell * 0.5) least = Math.min(least, h + d * tan - whole.at(px + x * d, pz + z * d)); many++; if (least > 6 !== said > 0 && Math.abs(least) > 6) wrong++; }
    check(say(`the shadows of a sun ${el} degrees up lie where they belong`), wrong / many < 0.03, `${wrong} of ${many} points wrong`);
  }
  check(say('its places are islands in the old form'), it.islands.length > 0 && it.islands.every(s => s.name && s.radius > 0 && s.land > 0 && Number.isFinite(s.peak) && s.x > 0 && s.x < WORLD));
  { const h = A.places.find(p => (p.peak ?? 0) > 200) ?? A.places[0], x = h.x + MID, z = h.z + MID, top = it.heightAt(x, z); check(say('a hill stands in the way, and nothing does high over it'), !it.landBetween({ x: x - 9000, y: 1900, z }, { x: x + 9000, y: 1900, z }) && (top < 60 || it.landBetween({ x: x - 9000, y: top * 0.4, z }, { x: x + 9000, y: top * 0.4, z }))); }
  if (A.over && A.id === 'desert') { const { ARCH } = await import('../src/areas/desert.js'); let hit = false; for (let y = ARCH.floor; y < ARCH.floor + 500; y += 4) if (it.heightAt(ARCH.x + MID, ARCH.z + MID, y) > y) hit = true; check(say('its arch counts for whoever flies inside its stone, and not for who asks from the ground'), hit && it.heightAt(ARCH.x + MID, ARCH.z + MID) < ARCH.floor + 30); }
}
// ---- going and coming, with a stand-in for what draws
{
  const log = [], frames = []; let alive = 0, homeIn = true, answers = 'home', fail = false; globalThis.requestAnimationFrame = f => { frames.push(f); };
  const hooks = { build: it => { alive++; return { *making() { for (let k = 0; k < 40; k++) { if (fail && k === 20) throw new Error('no room'); if (k === 5) yield Promise.resolve(); yield k / 40; const t = performance.now(); while (performance.now() - t < 1); } }, show() {}, gone() { alive--; } }; }, home: on => { homeIn = on; }, answer: it => { answers = it ? it.id : 'home'; } };
  const A = installAreas({ emit: (n, id) => log.push(`${n} ${id}`), hooks }), run = async p => { let over = false; p.then(() => { over = true; }, () => { over = true; }); for (let k = 0; k < 4000 && !over; k++) { frames.splice(0).forEach(f => f()); await null; if (k % 50 === 0) await new Promise(r => setTimeout(r)); } return p; };
  check('it begins at home', A.at === 'home' && A.busy === 0 && A.list.length === 8 && !A.list.some(a => a.land));
  await run(A.go('desert')); check('go: the desert is up, home put aside', A.at === 'desert' && A.up && !homeIn && answers === 'desert' && alive === 1 && A.busy === 0, log.join(', '));
  check('no frame carried more than its share', A.steps.longest < 30, `longest step ${A.steps.longest.toFixed(1)} ms`);
  const same = A.up; await run(A.go('desert')); check('asked for again it is not made again', A.up === same && alive === 1);
  await run(A.go('north')); check('to the north: home\'s own world, and the desert given back', A.at === 'north' && homeIn && answers === 'home' && alive === 0 && !A.up);
  for (let k = 0; k < 5; k++) { await run(A.go('desert')); await run(A.go('home')); } check('five times to and fro: nothing left', alive === 0 && homeIn && A.at === 'home');
  const p = A.go('desert'); frames.splice(0).forEach(f => f()); await run(A.go('home')); await run(p); check('turned back half way: home, and the half made land given back', A.at === 'home' && alive === 0 && homeIn && answers === 'home' && A.busy === 0);
  fail = true; let told = ''; await run(A.go('desert')).catch(e => { told = e.message; }); fail = false; check('it cannot be made: home stays, and whoever asked is told', told === 'no room' && A.at === 'home' && alive === 0 && homeIn && A.busy === 0);
  await run(A.go('desert')); check('and the next time it comes', A.at === 'desert' && alive === 1);
  let no = ''; await A.go('delta').catch(e => { no = e.message; }); check('a country that is not made yet is refused', /No such/.test(no) && A.at === 'desert');
}
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
