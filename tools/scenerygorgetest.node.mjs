// The gorge on Cleftmoor: its shape, its arches, what other parts are told of it, and that a jet flown into its walls is held
// off them instead of being thrown over the top. No browser: the real flight model over the real ground.
// usage: node tools/scenerygorgetest.node.mjs
import { Flight } from '../src/flight.js';
import { buildIslands, heightAt } from '../src/island-shape.js';
import { LINES, airMesh, archAt, archBetween, archMesh, archNear, archTop, arches, keepOut, publish } from '../src/gorge.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const islands = buildIslands(), isl = islands.find(i => i.kind === 'gorge'), ground = (x, z) => heightAt(islands, x, z);
const air = airMesh((x, z) => ground(isl.x + x, isl.z + z)), line = publish(isl, ground, air.falls);
const all = [line, ...line.arms.map(a => a.line)], range = a => `${Math.min(...a)} to ${Math.max(...a)}`;

// ---- the line down the middle
check('it stands alone: no other island within 15 km', islands.every(i => i === isl || Math.hypot(...[i.x - isl.x, i.z - isl.z].map(d => d - 65536 * Math.round(d / 65536))) > 15000 + i.radius));
check('the line runs from open sea to open sea', [line[0], line.at(-1)].every(p => Math.abs(p.x - isl.x) > 3800) && line.length > 80, `${line.length} points`);
check('water all the way down the middle of the gorge and both arms', all.every(L => L.every(p => p.floor === 0)));
check('the water is 200 to 350 m wide in the gorge', line.every(p => p.width >= 200 && p.width <= 350), range(line.map(p => p.width)));
let least = 1e9;
for (const L of all) for (let i = 1; i < L.length - 1; i++) { const d = L[i + 1].heading - L[i - 1].heading, t = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); if (t > 1e-6) least = Math.min(least, Math.hypot(L[i + 1].x - L[i - 1].x, L[i + 1].z - L[i - 1].z) / t); }
check('no bend tighter than 450 m round (the gorge itself 1,000 m)', least > 450, `${Math.round(least)} m`);
{
  let sheer = 0, n = 0;
  for (const p of line) if (Math.abs(p.x - isl.x) < 2900) for (const s of [-1, 1]) {
    const nx = -Math.sin(p.heading) * s, nz = Math.cos(p.heading) * s;
    n++; for (let d = p.width / 2; d < p.width / 2 + 330; d += 10) if (ground(p.x + nx * d, p.z + nz * d) > 200) { sheer++; break; }
  }
  check('walls over 200 m high on both sides nearly all the way', sheer / n > 0.9, `${Math.round(sheer / n * 100)}%`);
}
check('the south arm comes out at the sea, the other ends under a waterfall', line.arms[1].open && ground(line.arms[1].line.at(-1).x, line.arms[1].line.at(-1).z + 300) === 0 && !line.arms[0].open && line.falls[0].top > 200, JSON.stringify(line.falls.map(f => f.top)));

// ---- the arches
for (const [i, a] of arches.entries()) {
  const P = line.arches[i], on = (s, y, u = 0, room = 0) => archAt(a.x + a.nx * s + a.nz * u, y, a.z + a.nz * s - a.nx * u, room);
  let clear = true; for (let s = -80; s <= 80; s += 10) for (let y = 40; y <= 120; y += 10) for (const u of [-60, 0, 60]) if (on(s, y, u, 14)) clear = false;
  check(`arch ${i + 1}: room to fly under, 160 m wide and from 40 to 120 m up`, clear, `under ${P.under} m, water ${P.gap} m wide`);
  check(`arch ${i + 1}: solid rock in the bar, open sky above it`, !!on(0, (P.under + P.top) / 2) && !!on(90, P.top - 20) && !on(0, P.top + 40));
  check(`arch ${i + 1}: both ends are buried in the walls`, [-1, 1].every(s => ground(isl.x + a.x + a.nx * a.half * s * 0.97, isl.z + a.z + a.nz * a.half * s * 0.97) > P.top - 25));
}
{ // what is drawn and what is solid are the same: corners of the drawn bar lie close to the solid one's skin
  const m = archMesh(); let off = 0; const n = m.pos.length / 3;
  for (let v = 0; v < n; v++) { const [x, y, z] = [m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]]; if (!archAt(x, y, z, 16)) off++; }
  check('the drawn arches and the solid ones agree to 16 m', off / n < 0.05, `${off} of ${n} corners outside`);
}

// ---- flown: straight into the walls, and under the arches
const key = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false };
const fly = (x, y, z, hdg, secs, input = {}, speed = 260) => {
  const f = new Flight({ pitch: 0 }); f.ground = ground; f.walls = f => keepOut(f, isl, ground);
  f.pos.set(x, y, z); f.heading = hdg; f.pitch = f.bank = 0; f.speed = speed; f._sync();
  let up = 0, inside = 0, move = 0, touched = 0;
  for (let i = 0; i < secs * 60; i++) {
    const ox = f.pos.x, oy = f.pos.y, oz = f.pos.z;
    const w = f.walls; f.walls = g => { if (w(g)) touched++; };
    f.update(1 / 60, { ...key, ...input }); f.walls = w;
    up = Math.max(up, f.pos.y - oy); move = Math.max(move, Math.hypot(f.pos.x - ox, f.pos.z - oz));
    if (ground(f.pos.x, f.pos.z) > f.pos.y || archAt(f.pos.x - isl.x, f.pos.y, f.pos.z - isl.z)) inside++;
  }
  return { f, up, inside, move, touched };
};
let worst = { up: 0, move: 0 }, inside = 0, touched = 0, runs = 0, bad = '';
for (const L of all) for (let i = 4; i < L.length - 4; i += 5) for (const off of [0.6, 1.2, -0.6, -1.2, 1.57]) {
  const p = L[i], fx = Math.cos(p.heading + off), fz = Math.sin(p.heading + off), r = fly(p.x, 110, p.z, Math.atan2(-fx, -fz), 5);
  runs++; inside += r.inside; if (r.touched) touched++;
  if (r.up > worst.up) bad = `at ${Math.round(p.x - isl.x)}, ${Math.round(p.z - isl.z)}`;
  worst.up = Math.max(worst.up, r.up); worst.move = Math.max(worst.move, r.move);
}
check('flown into the walls 5 s at a time: never inside the rock', inside === 0, `${runs} runs, ${touched} touched a wall, ${inside} frames inside`);
check('...and never thrown upward by one (under 14 m in a frame)', worst.up < 14, `${worst.up.toFixed(1)} m ${bad}`);
check('...nor sideways by more than 60 m', worst.move < 60, `${worst.move.toFixed(1)} m`);
for (const [i, a] of line.arches.entries()) {
  const fx = Math.cos(a.heading), fz = Math.sin(a.heading), r = fly(a.x - fx * 500, 90, a.z - fz * 500, Math.atan2(-fx, -fz), 3);
  const past = (r.f.pos.x - a.x) * fx + (r.f.pos.z - a.z) * fz;
  check(`arch ${i + 1} can be flown under at 90 m without a touch`, r.touched === 0 && past > 100, `${r.touched} touches, ${Math.round(past)} m past`);
  const h = fly(a.x - fx * 300, (a.top + a.under) / 2, a.z - fz * 300, Math.atan2(-fx, -fz), 4), gone = (h.f.pos.x - a.x) * fx + (h.f.pos.z - a.z) * fz;
  check(`arch ${i + 1} flown straight at is solid`, h.touched > 0 && h.inside === 0 && h.up < 45 && gone > 60, `${h.touched} frames against it, then ${Math.round(gone)} m past, up ${h.up.toFixed(0)} m at most in a frame`);
}
{ // the arches, for missiles, rounds, locks and whoever flies by the ground ahead
  let steps = 0, wrong = 0;
  for (const a of line.arches) {
    const fx = Math.cos(a.heading), fz = Math.sin(a.heading), x = a.x - isl.x, z = a.z - isl.z, mid = (a.top + a.under) / 2;
    check('inside an arch is under its top; under it, over it and beside it is not', Math.abs(archTop(x, mid, z) - a.top) < 8 && !archTop(x, a.under - 12, z) && !archTop(x, a.top + 12, z) && !archTop(x + fx * 120, mid, z + fz * 120));
    check('it stands in the way through it and not in the way below it', archBetween(x - fx * 900, mid, z - fz * 900, fx * 1800, 0, fz * 1800) && !archBetween(x - fx * 900, 60, z - fz * 900, fx * 1800, 0, fz * 1800) && !archBetween(x - fx * 900, mid, z - fz * 900, fx * 700, 0, fz * 700));
    check('...nor over it, and it is found from any distance', !archBetween(x - fx * 4000, a.top + 60, z - fz * 4000, fx * 8000, 0, fz * 8000) && archBetween(x - fx * 4000, mid, z - fz * 4000, fx * 8000, 0, fz * 8000));
    check('a jet told of it 700 m off', archNear(x - fx * 690, z - fz * 690) > a.top && archNear(x - fx * 900, z - fz * 900) === 0);
    // a missile at 900 m/s in sixtieths of a second never slips through
    for (let off = 0; off < 15; off++) { let hit = false; for (let s = -200 + off; s < 200; s += 15) if (archTop(x + fx * s, mid, z + fz * s)) hit = true; steps++; if (!hit) wrong++; }
  }
  check('nothing at 900 m/s slips through one', wrong === 0, `${steps} tries`);
}
{ // away from Cleftmoor nothing is different
  let any = 0; for (const p of [[25600, 60, 38400], [36200, 1300, 28400], [25350, 200, 12750]]) { const f = new Flight({ pitch: 0 }); f.pos.set(...p); if (keepOut(f, isl, ground)) any++; }
  check('over every other island and the open sea it does nothing', any === 0);
}
check('the falls and mist are one small mesh', air.idx.length / 3 < 3500, `${air.idx.length / 3} triangles`);
console.log(`scenery gorge: ${fails ? fails + ' FAILED' : 'all passed'}`);
process.exit(fails ? 1 : 0);
