// Checks the islands' shapes and the "where is the ground" answers, with no graphics.
// usage: node tools/scenerytest.node.mjs
import { WORLD, buildIslands, heightAt, landBetween, shadeIsland, countTriangles, nearestCopy } from '../src/island-shape.js';
import { Flight } from '../src/flight.js';
const cpuNow = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };      // (this process's own time: another busy program must not fail a check)

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

const t0 = cpuNow();
const islands = buildIslands();
const ms = cpuNow() - t0;
const at = (x, z) => heightAt(islands, x, z);
const byName = n => islands.find(s => s.name === n);
check('islands build quickly', ms < 1500, `${Math.round(ms)} ms here for ${islands.length} islands`);

// the same every time
{
  const again = buildIslands();
  let same = again.length === islands.length;
  for (let k = 0; same && k < islands.length; k++) for (let i = 0; i < islands[k].h.length; i += 7) if (again[k].h[i] !== islands[k].h[i]) { same = false; break; }
  check('the islands are the same every time', same);
}

// the big one: about 9 km across, summit about 1,400 m and under the cloud base
{
  const s = byName('Harrow'), n1 = s.n + 1;
  let top = 0, where = 0, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, minU = 1e9, maxU = -1e9;
  for (let i = 0; i < s.h.length; i++) {
    if (s.h[i] > top) { top = s.h[i]; where = i; }
    if (s.h[i] > 0) {
      const x = (i % n1) * s.cell - s.radius, z = Math.floor(i / n1) * s.cell - s.radius, u = x * 0.94 + z * 0.342;
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); minU = Math.min(minU, u); maxU = Math.max(maxU, u);
    }
  }
  const px = s.x + (where % n1) * s.cell - s.radius, pz = s.z + Math.floor(where / n1) * s.cell - s.radius;
  check('the mountain is about 9 km long', maxU - minU > 8000 && maxU - minU < 9800, `${Math.round(maxU - minU)} m along its length, ${Math.round(maxX - minX)} x ${Math.round(maxZ - minZ)} m on the map`);
  check('its summit is about 1,400 m, below the cloud base', top > 1300 && top < 1400, `${Math.round(top)} m`);
  check('heightAt finds the summit', Math.abs(at(px, pz) - top) < 0.5, `${at(px, pz).toFixed(1)} m at (${Math.round(px)}, ${Math.round(pz)})`);
  // the world repeats: the same answer a whole world away in any direction, and for places given as negative numbers
  let worst = 0;
  for (const [ox, oz] of [[WORLD, 0], [-WORLD, 0], [0, WORLD], [0, -WORLD], [WORLD, -WORLD], [-3 * WORLD, 2 * WORLD]]) {
    for (let k = 0; k < 40; k++) {
      const x = px + (k - 20) * 173, z = pz + (k % 7 - 3) * 311;
      worst = Math.max(worst, Math.abs(at(x + ox, z + oz) - at(x, z)));
    }
  }
  check('the same ground a whole world away', worst < 0.01, `worst difference ${worst.toFixed(4)} m`);
  // walk out from the summit to open sea: the ground comes down to 0 at the shore and stays there
  for (const [dx, dz, name] of [[1, 0, 'east'], [-1, 0, 'west'], [0, 1, 'south'], [0, -1, 'north']]) {
    let shore = null, neg = false, after = 0;
    for (let d = 0; d < 9000; d += 10) {
      const v = at(px + dx * d, pz + dz * d);
      if (v < 0) neg = true;
      if (shore === null && v === 0) shore = d;
      if (shore !== null && d > shore + 900) after = Math.max(after, v);
    }
    check(`walking ${name} from the summit reaches the shore`, shore !== null && shore > 500 && shore < 7000 && !neg && after === 0, `shore after ${shore} m`);
  }
  const high = { x: px - 3000, y: 3000, z: pz }, low = { x: px - 3000, y: 500, z: pz };
  check('the mountain blocks a low line of sight', landBetween(islands, low, { x: px + 3000, y: 500, z: pz }) === true);
  check('but not one that passes over the top', landBetween(islands, high, { x: px + 3000, y: 3000, z: pz }) === false);
  // a jet flown straight at the mountain, low, stays above the ground all the way over
  const f = new Flight({ pos: [px - 6500, 300, pz], hdg: -90, pitch: 0 });
  f.ground = at;
  let least = 1e9, finite = true, topAlt = 0;
  const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false };
  for (let i = 0; i < 60 * 45; i++) {
    f.update(1 / 60, { ...still, y: f.pos.y > 320 ? -0.35 : 0 });       // the pilot keeps pushing the nose down
    least = Math.min(least, f.pos.y - at(f.pos.x, f.pos.z)); topAlt = Math.max(topAlt, f.pos.y);
    if (![f.pos.x, f.pos.y, f.pos.z, f.speed, f.quat.w].every(Number.isFinite)) finite = false;
  }
  check('a jet pushed down onto the mountain skims over it', finite && least > 39 && topAlt > 600, `never closer than ${least.toFixed(1)} m to the ground, climbed to ${Math.round(topAlt)} m`);
}

// placing: open sea at the start and along the run toward the sun, with the mountain in view off to one side
{
  const sx = 25600, sz = 38400, fx = 0.342, fz = -0.94;
  let near = 0;
  for (let a = 0; a < 6.283; a += 0.05) for (let r = 0; r <= 4000; r += 100) near = Math.max(near, at(sx + Math.cos(a) * r, sz + Math.sin(a) * r));
  check('open sea for 4 km round the start', near === 0);
  let ahead = 0;
  for (let d = 0; d < 12000; d += 50) ahead = Math.max(ahead, at(sx + fx * d, sz + fz * d));
  check('open sea for 12 km ahead of the start', ahead === 0);
  const h = byName('Harrow'), d = Math.hypot(h.x - sx, h.z - sz), off = Math.acos(((h.x - sx) * fx + (h.z - sz) * fz) / d) * 180 / Math.PI;
  check('the mountain is in the distance ahead of the start', d > 9000 && d < 20000 && off < 60, `${Math.round(d)} m away, ${Math.round(off)} degrees off the nose`);
  check('nothing over the start point', at(sx, sz) === 0 && landBetween(islands, { x: sx, y: 100, z: sz }, { x: sx + fx * 9000, y: 100, z: sz + fz * 9000 }) === false);
}

// every island: sea all round the edge of its grid, some land, and the kinds asked for
{
  let rimOk = true, landOk = true;
  for (const s of islands) {
    const n1 = s.n + 1;
    for (let i = 0; i < n1; i++) for (const o of [i, s.n * n1 + i, i * n1, i * n1 + s.n]) if (s.h[o] > -8) rimOk = false;
    if (!(s.peak > 5)) landOk = false;
    if (heightAt(islands, s.x + s.radius + 5, s.z) < 0) rimOk = false;
  }
  check('every island is ringed by deep water', rimOk);
  check('every island has land', landOk, islands.map(s => `${s.name} ${Math.round(s.peak)} m`).join(', '));
  const kinds = islands.map(s => s.kind);
  check('a mountain, a cliff island, an atoll, stacks and rocks', ['mountain', 'cliffs', 'atoll', 'stacks', 'rocks'].every(k => kinds.includes(k)));
  const c = byName('Stonewake'), n1 = c.n + 1;
  let steepest = 0;
  for (let j = 0; j < c.n; j++) for (let i = 0; i < c.n; i++) if (c.h[j * n1 + i] > 0) steepest = Math.max(steepest, Math.abs(c.h[j * n1 + i + 1] - c.h[j * n1 + i]) / c.cell, Math.abs(c.h[(j + 1) * n1 + i] - c.h[j * n1 + i]) / c.cell);
  check('the cliff island has cliffs', steepest > 1.7, `steepest ground ${Math.round(Math.atan(steepest) * 180 / Math.PI)} degrees`);
  const a = byName('Lantern Atoll');
  check('the atoll has a lagoon in the middle and is low', at(a.x, a.z) === 0 && a.peak < 20, `highest sand ${a.peak.toFixed(1)} m`);
}

// the repeating world: an island is drawn at its copy nearest the camera, and nothing jumps at the seam
{
  const s = byName('Harrow'), a = { dx: 0, dz: 0, fade: 0 }, b = { dx: 0, dz: 0, fade: 0 };
  let jump = 0, fadeJump = 0, far = 0, flip = 0;
  for (const z of [100, 20000, 40000, 65000]) {
    // the jet crosses x = WORLD and is stepped back to x = 0: the island must stay put as the camera sees it
    nearestCopy(s, WORLD - 2, z, a); nearestCopy(s, 2, z, b);
    jump = Math.max(jump, Math.abs((b.dx - a.dx) - (-4)), Math.abs(b.dz - a.dz)); fadeJump = Math.max(fadeJump, Math.abs(b.fade - a.fade));
    nearestCopy(s, z, WORLD - 2, a); nearestCopy(s, z, 2, b);
    jump = Math.max(jump, Math.abs((b.dz - a.dz) - (-4)), Math.abs(b.dx - a.dx)); fadeJump = Math.max(fadeJump, Math.abs(b.fade - a.fade));
  }
  for (let x = 0; x < WORLD; x += 97) {
    nearestCopy(s, x, s.z, a);
    far = Math.max(far, Math.abs(a.dx));
    if (Math.abs(a.dx) > WORLD / 2 - 1200) flip = Math.max(flip, a.fade);      // about to change copy: must be invisible by now
  }
  check('crossing the seam leaves every island where it was', jump < 1e-6 && fadeJump < 0.003, `largest jump ${jump.toExponential(1)} m, fade changed by at most ${fadeJump.toFixed(4)} over the 4 m flown`);
  check('an island is never drawn more than half a world away, and has faded out before it changes copy', far <= WORLD / 2 && flip === 0, `furthest ${Math.round(far)} m`);
  nearestCopy(s, s.x - 25000, s.z, a);
  check('an island 25 km away is still drawn in full', a.fade === 1 && a.dx === 25000);
}

// cost, and the light worked out in advance
{
  let best = 0, smooth = 0;
  for (const s of islands) { const far = s.kind === 'gorge' ? 4 : 1; best += countTriangles(s, far); smooth += countTriangles(s, far * 2); }      // (Cleftmoor as it is drawn from anywhere else; close to, in parts: scenerygorgetest)
  check('at most about 60,000 triangles on Best looking, far fewer on Smoothest', best <= 63000 && smooth < best / 3, `${best} and ${smooth}`);
  const s = byName('Harrow'), t = cpuNow(), sh = shadeIsland(s, 0.342, -0.94, 0.0244), n1 = s.n + 1;
  let lit = 0, dark = 0, land = 0;
  for (let i = 0; i < s.h.length; i++) if (s.h[i] > 0) { land++; if (sh.lit[i] > 200) lit++; else if (sh.lit[i] < 50) dark++; }
  check('the low sun lights some of the mountain and leaves long shadows on the rest', lit > land * 0.1 && dark > land * 0.2, `${Math.round(lit / land * 100)}% lit, ${Math.round(dark / land * 100)}% in shadow, ${Math.round(cpuNow() - t)} ms`);
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
