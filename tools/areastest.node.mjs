// The countries without a page (src/areas/): the heights, the rim, the bands the threads make, the hills' shadows, and going from one to another.   node tools/areastest.node.mjs
import { AREAS, areaOf, installAreas, worldOf } from '../src/areas/areas.js';
import { Heights, MID, WORLD, curve } from '../src/areas/heights.js';
import fs from 'fs';
import { takeWorn } from '../src/areas/worn.js';
import { WORN } from '../src/areas/worn-files.js';
import { makeRows, bandLists, shadeRows, EDGE_STEP, fourIn } from '../src/areas/making.js';
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
let seed = 7; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647, spot = (r = 20000) => (dice() * 2 - 1) * r;

check('eight countries, one an act', AREAS.length === 8 && AREAS.every((a, i) => a.act === i + 1 && a.id && a.name && a.line));
check('home is asked elsewhere, and what is not made yet is null', areaOf('home') === null && areaOf('charter') === null && worldOf('north') === 'home');
for (const A of process.env.ONLY ? [] : AREAS.filter(a => a.land).map(a => a.land)) {
  const say = w => `${A.id}: ${w}`, it = areaOf(A.id), H = it.heights, n = H.n;
  // asked one by one (as a mission's stand-ins do), before anything is made
  const pts = Array.from({ length: 3000 }, () => [spot(), spot()]), t0 = performance.now(), lazy = pts.map(([x, z]) => H.at(x, z)); console.log(`     ${A.id}: 3,000 heights out of the blue ${Math.round(performance.now() - t0)} ms`);
  check(say('a point of the grid has the height the country gives it'), Array.from({ length: 500 }, () => [Math.round(spot(H.half - 660) / A.cell) * A.cell, Math.round(spot(H.half - 660) / A.cell) * A.cell]).every(([x, z]) => Math.abs(H.at(x, z) - A.height(x, z)) <= H.step * 0.51));
  check(say('nothing goes out of its range'), pts.every(([x, z]) => { const h = A.height(x, z); return h > H.lo && h < H.lo + 65535 * H.step; }));
  // in bands, as the threads make them
  const whole = new Heights(A), L = bandLists(n, n, fourIn(A)); for (const _ of makeRows(whole, 0, n, L)); whole.whole = true; whole.rim();
  check(say('the whole grid says what the single questions said'), pts.every(([x, z], i) => Math.abs(whole.at(x, z) - lazy[i]) < 1e-9));
  { const j0 = 704, j1 = 960, B = new Heights(A), b = bandLists(n, j1 - j0, fourIn(A)); for (const _ of makeRows(B, j0, j1, b)); const same = (a, w, from) => { for (let i = 0; i < a.length; i++) if (a[i] !== w[from + i]) return false; return true; };
    check(say('a band made by itself is the same as in the whole'), same(b.lean, L.lean, j0 * n * 2) && same(b.ground.subarray(0, (j1 - j0 - 1) * n), L.ground, j0 * n) &&      // (its last row has no neighbour to lean on: the country is asked for all of it)
      same(b.open, L.open, (j0 >> 1) * (n >> 1) * fourIn(A)) && same(b.grows, L.grows, (j0 >> 1) * (n >> 1)) && same(b.uneven, L.uneven, (j0 >> 3) * (n >> 3)) && same(b.high, L.high, (j0 >> 3) * (n >> 3))); }
  { const G = whole.near, bad = []; for (let k = 0; k < 4000; k++) { const i = 2 + Math.floor(dice() * (n - 5)), j = 2 + Math.floor(dice() * (n - 5)), o = j * n + i, c = [G[o], G[o + 1], G[o + n], G[o + n + 1]], h = (whole.at((i + dice()) * A.cell - whole.half, (j + dice()) * A.cell - whole.half) - whole.lo) / whole.step; if (Math.max(Math.abs((i + 1) * A.cell - whole.half), Math.abs((j + 1) * A.cell - whole.half)) < whole.half - 700 && (h < Math.min(...c) - 0.01 || h > Math.max(...c) + 0.01)) bad.push(h); } check(say('between four points it never swings past them'), !bad.length, String(bad.length)); }
  // how uneven a square of 160 m is: every height in it lies no farther from the sheet between its corners
  { const m = n >> 3; let wrong = 0, tight = 0; for (let k = 0; k < 400; k++) { const i = Math.floor(dice() * (m - 1)), j = Math.floor(dice() * (m - 1)), u = dice(), v = dice(), at = (a, b) => whole.at((i + a) * 8 * A.cell - whole.half, (j + b) * 8 * A.cell - whole.half), d = Math.abs(at(u, v) - (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) - (at(0, 1) * (1 - u) + at(1, 1) * u) * v), said = L.uneven[j * m + i] * whole.step; if (d > said + 2) wrong++; if (said < 1) tight++; } check(say('it knows how uneven each square is'), wrong < 5 && tight > 0, `${wrong} of 400 wrong, ${tight} all but flat`); }
  // rivers that lie higher than the sea: the ground there is their surface, all but level from shore to shore; and the picture of shores says so
  if (A.water) { const o = {}; let inn = 0, tilted = 0, dry = 0, said = 0, m = n >> 1; for (let k = 0; k < 60000 && inn < 600; k++) { const i = 20 + Math.floor(dice() * (m - 40)), j = 20 + Math.floor(dice() * (m - 40)), x = i * 2 * A.cell - whole.half, z = j * 2 * A.cell - whole.half, deep = A.water(x, z, o); if (deep < 70 || o.white > 0 || whole.at(x, z) < 1) continue; inn++; if (Math.abs(whole.at(x + 40, z) - whole.at(x - 40, z)) + Math.abs(whole.at(x, z + 40) - whole.at(x, z - 40)) > 1.2) tilted++; if (whole.at(x, z) <= 0) dry++; if (L.open[(j * m + i) * 4 + 1] > 128 + 60) said++; }
    check(say('its rivers lie level, over the sea, and the picture of shores knows them'), (A.range?.[1] > 3000 ? inn > 3 : inn > 300 && tilted < inn * 0.02) && !dry && said === inn, `${inn} places in rivers, ${tilted} tilted`); }
  // out of the file (tools/wornland.mjs) as worked out here
  if (WORN[A.id]) {
    const was = globalThis.fetch; globalThis.fetch = async u => new Response(fs.readFileSync(new URL(`../${String(u).split('/').slice(-2).join('/')}`, import.meta.url))); const fresh = (A.shape?.lists?.() ?? []).map(q => q.a), F = new Heights(A); A.shape?.gone(); let k = 0, worst = 0, got = false; const it = takeWorn(F, 'http://x/');
    for (;;) { const t = performance.now(), r = it.next(); worst = Math.max(worst, performance.now() - t); k++; if (r.done) { got = r.value; break; } if (r.value) await r.value; } globalThis.fetch = was; const now = (A.shape?.lists?.() ?? []).map(q => q.a);
    check(say('its worn land comes out of the file as it is worked out here (if not: node tools/wornland.mjs)'), got && (A.shape?.lists ? A.shape.ready : true) && fresh.every((a, i) => a.every((v, o) => v === now[i][o])) && F.far.every((v, i) => v === whole.far[i]), `${k} steps, the longest ${worst.toFixed(1)} ms`);
    check(say('and has the same heights'), pts.every(([x, z], i) => Math.abs(F.at(x, z) - lazy[i]) < 1e-9));
  }
  // the rim: no step where the country ends, none where the world begins again
  let most = 0, seam = 0; for (let k = 0; k < 60; k++) { const a = spot(); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let was = null; for (let d = whole.half - 1500; d < whole.half + 1500; d += 5) { const h = whole.at(x ? x * d : a, z ? z * d : a); if (was !== null) most = Math.max(most, Math.abs(h - was)); was = h; } seam = Math.max(seam, Math.abs(whole.at(x ? MID - 0.5 : a, z ? MID - 0.5 : a) - whole.at(x ? MID + 0.5 : a, z ? MID + 0.5 : a))); } }
  check(say('no wall at its edge'), most < (A.range?.[1] > 3000 ? 60 : 12), `steepest 5 m: ${most.toFixed(1)} m`); check(say('and no step where the world begins again'), seam < 1.5, `${seam.toFixed(2)} m`);
  { const far = []; for (let k = 0; k < 4000; k++) { const x = spot(MID), z = spot(MID); if (Math.max(Math.abs(x), Math.abs(z)) > whole.half + 3000) far.push(whole.at(x, z)); } console.log(`     ${A.id}: past its edge ${far.length} looks, ${Math.min(...far).toFixed(0)} to ${Math.max(...far).toFixed(0)} m, ${(far.filter(h => h > 0).length / far.length * 100).toFixed(0)} % land`); }
  // the hills' shadows against a walk toward the sun, point by point
  for (const [az, el] of [[20, 1.4], [51, 48], [200, 9], [284, 30]]) {
    const x = Math.sin(az / 57.2958), z = -Math.cos(az / 57.2958), tan = Math.tan(el / 57.2958), edge = new Uint8Array(n * n); for (const _ of shadeRows(whole, x, z, tan, edge)); let wrong = 0, many = 0;
    for (let k = 0; k < 1500; k++) { const i = 60 + Math.floor(dice() * (n - 120)), j = 60 + Math.floor(dice() * (n - 120)), px = i * A.cell - whole.half, pz = j * A.cell - whole.half, h = Math.max(whole.at(px, pz), 0), said = (edge[j * n + i] - 128) * EDGE_STEP; if (Math.abs(said) < 6) continue; let least = 1e9; for (let d = A.cell; d < 1300 / tan && Math.max(Math.abs(px + x * d), Math.abs(pz + z * d)) < whole.half - 700; d += A.cell * 0.5) least = Math.min(least, h + d * tan - whole.at(px + x * d, pz + z * d)); many++; if (least > 6 !== said > 0 && Math.abs(least) > 6) wrong++; }
    check(say(`the shadows of a sun ${el} degrees up lie where they belong`), wrong / many < (it.area.id === 'fire' || it.area.id === 'city' ? 0.07 : 0.03), `${wrong} of ${many} points wrong`);
  }
  check(say('its places are islands in the old form'), it.islands.length > 0 && it.islands.every(s => s.name && s.radius > 0 && s.land > 0 && Number.isFinite(s.peak) && s.x > 0 && s.x < WORLD));
  { const h = A.places.find(p => (p.peak ?? 0) > 200) ?? A.places[0], x = h.x + MID, z = h.z + MID, top = it.heightAt(x, z); check(say('a hill stands in the way, and nothing does high over it'), !it.landBetween({ x: x - 9000, y: Math.max(1900, A.range?.[1] ?? 0), z }, { x: x + 9000, y: Math.max(1900, A.range?.[1] ?? 0), z }) && (top < 60 || it.landBetween({ x: x - 9000, y: top * 0.4, z }, { x: x + 9000, y: top * 0.4, z }))); }
  if (A.over && A.id === 'desert') { const { ARCH, CANYON } = await import('../src/areas/desert.js'); let hit = false; for (let y = ARCH.floor; y < ARCH.floor + 500; y += 4) if (it.heightAt(ARCH.x + MID, ARCH.z + MID, y) > y) hit = true; check(say('its arch counts for whoever flies inside its stone, and not for who asks from the ground'), hit && it.heightAt(ARCH.x + MID, ARCH.z + MID) < ARCH.floor + 30);
    const L = CANYON.line, n1 = L.slice(20, -20), inn = n1.filter(q => it.walled({ x: q[0] + MID, y: q[4] + 70, z: q[1] + MID })).length / n1.length, out = Array.from({ length: 600 }, () => [spot(), spot()]).filter(([x, z]) => L.every(q => Math.hypot(q[0] - x, q[1] - z) > 1200) && it.walled({ x: x + MID, y: it.heightAt(x + MID, z + MID) + 120, z: z + MID })).length;
    check(say('between the walls of its canyon he is between walls, and out over the plains he is not'), inn > 0.8 && out < 12, `${Math.round(inn * 100)} % of the canyon, ${out} of 600 places outside it`); }
}
// ---- the squares it is drawn from: every one meets its neighbours, wherever the eye is (the sums of the vertex shader over again)
{
  const { GreatLand } = await import('../src/areas/land.js'), { M, K, BEGIN, END } = await import('../src/areas/land-shader.js'), H = areaOf('desert').heights, G = Object.create(GreatLand.prototype), heap = () => ({ n: 0, list: new Float32Array(6000 * 4) }); let evens = 0, cracks = 0, sides = 0, most = 0, gaps = 0;
  Object.assign(G, { H, rimLow: 0, rimHigh: 200, bounds: [128, 64, 32, 16, 8, 4].map(m => ({ m, lo: new Uint16Array(m * m).fill(6000), hi: new Uint16Array(m * m).fill(9000), off: Uint16Array.from({ length: m * m }, () => (dice() < 0.5 ? 0 : 60000)) })), sides: new Float32Array(12), made: true, most: 6000, group: { visible: true }, u: { uReach: {}, uEye: { value: { set() {} } } }, lend: { world: {} }, scatter: { see() {} }, kit: { see() {} }, laid: {} });
  for (let k = 0; k < 24; k++) {
    G.solid = { ...heap(), g: {}, mesh: {}, a: { clearUpdateRanges() {}, addUpdateRange() {} } }; G.shore = { ...G.solid, ...heap() }; G.even = { ...G.solid, ...heap() }; const ex = spot(26000), ez = spot(26000), up = k % 3 ? 20 + dice() * 400 : dice() * 9000; G.ex = ex; G.ez = ez; G.ey = 300; G.up = up; G.r = k % 4 === 3 ? 64 : K; G.lay = null;
    const size = 2 * M * 5 * 128, i0 = Math.floor(ex / size), j0 = Math.floor(ez / size); for (let r = 0; r <= 5; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += Math.abs(j) === r ? 1 : Math.max(1, 2 * r)) G._visit(7, (i0 + i) * size, (j0 + j) * size, size);
    const L = G.solid.n > G.shore.n ? G.solid : G.shore, all = []; most = Math.max(most, G.solid.n + G.shore.n + G.even.n); evens += G.even.n; for (const l of [G.solid, G.shore, G.even]) for (let i = 0; i < l.n; i++) all.push([l.list[i * 4], l.list[i * 4 + 1], l.list[i * 4 + 2]]);
    const at = new Map(); for (const p of all) at.set(p.join(), p); const slide = (x, z, i, j, c) => { const d = Math.sqrt((x + i * c - ex) ** 2 + (z + j * c - ez) ** 2 + up * up) / (c * G.r), q = Math.min(1, Math.max(0, (d - BEGIN) / (END - BEGIN))); return [x + (i - (i & 1) * q) * c, z + (j - (j & 1) * q) * c]; };
    let area = 0; for (const [x, z, c] of all) {
      area += (M * c) ** 2;
      for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {      // the coarser one next door, if there is one: does every corner of this side stand on one of its corners?
        const s = M * c, X = Math.floor((x + (dx > 0 ? s : dx < 0 ? -1 : 0)) / (2 * s)) * 2 * s, Z = Math.floor((z + (dz > 0 ? s : dz < 0 ? -1 : 0)) / (2 * s)) * 2 * s, n = at.get([X, Z, 2 * c].join()); if (!n) continue; sides++;
        const theirs = new Set(); for (let q = 0; q <= M; q++) for (const w of [0, M]) theirs.add(slide(X, Z, dx ? w : q, dx ? q : w, 2 * c).join()); for (let q = 0; q <= M; q++) { const p = slide(x, z, dx > 0 ? M : dx < 0 ? 0 : q, dz > 0 ? M : dz < 0 ? 0 : q, c); if (!theirs.has(p.join())) cracks++; }
      }
    }
    const seen = new Set(); for (const [x, z, c] of all) { const s = M * c; for (const [X, Z] of [[x + s, z], [x - s, z], [x, z + s], [x, z - s]]) { if (Math.hypot(X + s / 2 - ex, Z + s / 2 - ez) > 40000) continue; const twice = [Math.floor(X / 2 / s) * 2 * s, Math.floor(Z / 2 / s) * 2 * s, 2 * c].join(), half = [X < x ? X + s / 2 : X, Z < z ? Z + s / 2 : Z, c / 2].join(); if (!at.has([X, Z, c].join()) && !at.has(twice) && !at.has(half)) seen.add(X + ' ' + Z); } } gaps += seen.size;
  }
  check('every square meets the larger one beside it, corner on corner', sides > 500 && cracks === 0, `${cracks} corners off, ${sides} sides, ${most} squares at most (all round)`); check('some of them are even ones, with a quarter of the triangles', evens > 1000, String(evens)); check('and there is no hole, nor a square beside one four times its size', gaps === 0, String(gaps));
}
// ---- going and coming, with a stand-in for what draws
{
  const log = [], frames = []; let alive = 0, homeIn = true, answers = 'home', fail = false; globalThis.requestAnimationFrame = f => { frames.push(f); };
  const hooks = { build: it => { alive++; return { *making() { for (let k = 0; k < 40; k++) { if (fail && k === 20) throw new Error('no room'); if (k === 5) yield Promise.resolve(); yield k / 40; const t = performance.now(); while (performance.now() - t < 1); } }, show() {}, gone() { alive--; } }; }, home: on => { homeIn = on; }, answer: it => { answers = it ? it.id : 'home'; } };
  const A = installAreas({ emit: (n, id) => log.push(`${n} ${id}`), hooks }), run = async p => { let over = false; p.then(() => { over = true; }, () => { over = true; }); for (let k = 0; k < 4000 && !over; k++) { frames.splice(0).forEach(f => f()); await null; if (k % 50 === 0) await new Promise(r => setTimeout(r)); } return p; };
  check('it begins at home', A.at === 'home' && A.busy === 0 && A.list.length === 8 && !A.list.some(a => a.land));
  await run(A.go('desert')); check('go: the desert is up, home put aside', A.at === 'desert' && A.up && !homeIn && answers === 'desert' && alive === 1 && A.busy === 0, log.join(', '));
  check('it is carried in steps, a frame\'s share at a time', A.steps.n >= 40, `${A.steps.n} steps, the longest ${A.steps.longest.toFixed(1)} ms`);
  const same = A.up; await run(A.go('desert')); check('asked for again it is not made again', A.up === same && alive === 1);
  await run(A.go('north')); check('to the north: home\'s own world, and the desert given back', A.at === 'north' && homeIn && answers === 'home' && alive === 0 && !A.up);
  for (let k = 0; k < 5; k++) { await run(A.go('desert')); await run(A.go('home')); } check('five times to and fro: nothing left', alive === 0 && homeIn && A.at === 'home');
  const p = A.go('desert'); frames.splice(0).forEach(f => f()); await run(A.go('home')); await run(p); check('turned back half way: home, and the half made land given back', A.at === 'home' && alive === 0 && homeIn && answers === 'home' && A.busy === 0);
  fail = true; let told = ''; await run(A.go('desert')).catch(e => { told = e.message; }); fail = false; check('it cannot be made: home stays, and whoever asked is told', told === 'no room' && A.at === 'home' && alive === 0 && homeIn && A.busy === 0);
  await run(A.go('desert')); check('and the next time it comes', A.at === 'desert' && alive === 1);
  let no = ''; await A.go('charter').catch(e => { no = e.message; }); check('a country that is not made yet is refused', /No such/.test(no) && A.at === 'desert');
}
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
