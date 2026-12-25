// Hoarfell, the cold north (src/north.js), in plain Node: where it is, its fjord, its ice, that what is drawn and what is solid
// agree, what it costs, that a jet cannot be flown into its walls, and that its name comes up. node tools/scenerynorthtest.node.mjs
import { buildIslands, heightAt, landBetween, shadeIsland } from '../src/island-shape.js';
import { NORTH, SOUND, BERGS, TOWN, STATION, bergAt, bergMesh, driftMesh, driftAt, publishNorth, floeTexels } from '../src/north.js';
import { buildNorth, northLamps } from '../src/north-built.js';
import { builder } from '../src/base.js';
import { keepOut } from '../src/gorge.js';
import { placeAt, installPlaces } from '../src/places.js';
import { game } from '../src/game.js';

let bad = 0;
const check = (ok, what) => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); };
const lap = d => d - 65536 * Math.round(d / 65536);
const islands = buildIslands(), N = islands.find(s => s.kind === 'north'), others = islands.filter(s => s !== N), at = (x, z) => heightAt(islands, N.x + x, N.z + z);

const nearest = others.map(s => [s.name, Math.hypot(lap(s.x - N.x), lap(s.z - N.z))]).sort((a, b) => a[1] - b[1])[0];
check(nearest[1] > 30000 && N.x + N.radius < 65536 && N.z - N.radius > 0, `more than 30 km from the middle of any other island (${nearest[0]}, ${Math.round(nearest[1] / 100) / 10} km), and clear of the world's seam`);

// asked before its grid is full, it gives the same land
const probe = []; for (let k = 0; k < 400; k++) probe.push([(k * 977 % 9000) - 4500, (k * 1931 % 9000) - 4500]);
const early = probe.map(p => at(...p));
const t0 = performance.now(); let slices = 0, longest = 0;
while (N.grow) { const t = performance.now(); N.grow(3); longest = Math.max(longest, performance.now() - t); slices++; }
const late = probe.map(p => at(...p)), off = early.map((h, i) => Math.abs(h - late[i])).sort((a, b) => a - b);
check(off[200] < 3 && off[380] < 30, `heights asked for before the grid is full are the same land (half within ${off[200].toFixed(1)} m, 95% within ${off[380].toFixed(1)} m)`);
console.log(`      the grid: ${Math.round(performance.now() - t0)} ms in ${slices} frames, the longest ${longest.toFixed(1)} ms`);

const n1 = N.n + 1; let peak = 0, reach = 0, high = 0, land = 0;
for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const h = N.h[j * n1 + i]; if (h > peak) peak = h; if (h > 0) { land++; if (h > 700) high++; reach = Math.max(reach, Math.hypot(i, j) && Math.hypot(i * N.cell - N.radius, j * N.cell - N.radius)); } }
check(peak < 1395 && peak > 1200 && Math.abs(peak - NORTH.peak) < 40 && Math.abs(reach - NORTH.land) < 250, `the summit is ${Math.round(peak)} m, under the clouds; its land reaches ${Math.round(reach)} m (both as written down in NORTH)`);
check(high / land > 0.12, `real mountains: ${Math.round(high / land * 100)}% of the land is above 700 m`);

// the Sound
const G = publishNorth(), L = G.sound; let wet = 0, tight = 1e9, narrow = 1e9, walls = 0;
for (const p of SOUND) { if (N.h[Math.round((p[1] + N.radius) / N.cell) * n1 + Math.round((p[0] + N.radius) / N.cell)] <= -2) wet++; narrow = Math.min(narrow, p[2] * 2); }
for (let i = 2; i < SOUND.length - 2; i++) { const [a, b, c] = [SOUND[i - 2], SOUND[i], SOUND[i + 2]], A = Math.hypot(b[0] - a[0], b[1] - a[1]), B = Math.hypot(c[0] - b[0], c[1] - b[1]), C = Math.hypot(c[0] - a[0], c[1] - a[1]), ar = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; tight = Math.min(tight, A * B * C / (4 * ar + 1e-9)); }
for (const q of L) for (const s of [-1, 1]) if (heightAt(islands, q.x - Math.sin(q.heading) * s * (q.width / 2 + 330), q.z + Math.cos(q.heading) * s * (q.width / 2 + 330)) > 250) walls++;
check(wet === SOUND.length && narrow > 500 && tight > 1400, `the Sound is deep water from end to end, never narrower than ${narrow | 0} m, no bend tighter than ${tight | 0} m round`);
check(walls > L.length * 0.9, `walls more than 250 m high stand 330 m back from the water along most of it (${walls} of ${L.length * 2})`);
let ice = 0; for (const q of G.glacier) { const h = heightAt(islands, q.x, q.z); if (h > 55 && N.ice[Math.round((q.z - N.z + N.radius) / N.cell) * n1 + Math.round((q.x - N.x + N.radius) / N.cell)] > 200) ice++; }
check(ice === G.glacier.length && heightAt(islands, G.glacier.at(-1).x, G.glacier.at(-1).z) > 550, 'the glacier is ice all the way from its cliff to the snowfield');

check(G.ledges.every(p => Math.abs(heightAt(islands, p.x, p.z) - p.y) < 3 && [[25, 0], [-25, 0], [0, 25], [0, -25]].every(([a, b]) => Math.abs(heightAt(islands, p.x + a, p.z + b) - p.y) < 9)), `${G.ledges.length} level places by the Sound for guns and radars`);

// the ice in the water: what is drawn is what is solid
const M = bergMesh(); let worst = 0, seen = 0;
for (let v = 0; v < M.pos.length; v += 9) { const x = (M.pos[v] + M.pos[v + 3] + M.pos[v + 6]) / 3, y = (M.pos[v + 1] + M.pos[v + 4] + M.pos[v + 7]) / 3, z = (M.pos[v + 2] + M.pos[v + 5] + M.pos[v + 8]) / 3; if (y < 0.5 || Math.hypot(x - 2150, z + 960) < 800) continue; seen++; worst = Math.max(worst, Math.abs(bergAt(x, z) - y)); }
check(seen > 500 && worst < 9, `the icebergs are solid where they are drawn (within ${worst.toFixed(1)} m on ${seen} faces)`);
let up = 0; for (let v = 0; v < M.nor.length; v += 9) if (M.pos[v + 1] > 0 && M.nor[v + 1] < -0.01) up++;
check(up === 0, 'and none of their faces is inside out');
let gap = 1e9, big = 0; for (const a of BERGS) if (a.x < -3000) { big++; for (const b of BERGS) if (a !== b) gap = Math.min(gap, Math.hypot(a.x - b.x, a.z - b.z) - a.reach - b.reach); }
check(big >= 10 && gap > 140, `${big} icebergs outside the mouth with ${gap | 0} m and more of water between them`);
check(BERGS.every(b => heightAt(others, N.x + b.x, N.z + b.z) === 0 && N.h[Math.round((b.z + N.radius) / N.cell) * n1 + Math.round((b.x + N.radius) / N.cell)] < 0), 'every iceberg floats');
const D = driftMesh((x, z) => N.h[Math.round((z + N.radius) / N.cell) * n1 + Math.round((x + N.radius) / N.cell)]);
check(D.idx.length / 3 < 2600 && D.pos.length > 900 && driftAt(0, 0, 40) === 0, `drift ice: ${D.idx.length / 3} triangles`);
{ const T = floeTexels(), N2 = 256; let jump = 0; for (let j = 0; j < N2; j++) jump = Math.max(jump, Math.abs(T[j * N2 * 2] - T[(j * N2 + 255) * 2])); check(jump < 70, 'its picture repeats without a seam'); }

// what is built
const B = builder(); buildNorth(B, (x, z) => heightAt(islands, x, z));
const level = t => { const c = Math.cos(t.inland), s = Math.sin(t.inland); let lo = 1e9, hi = -1e9; for (let u = -t.along; u <= t.along; u += 30) for (let v = t.mid - t.across; v <= t.mid + t.across; v += 20) { const h = at(t.x + c * v - s * u, t.z + s * v + c * u); lo = Math.min(lo, h); hi = Math.max(hi, h); } return [lo, hi]; };
for (const t of [TOWN, STATION]) { const [lo, hi] = level(t); check(lo > t.height - 4 && hi < t.height + 5, `${t.name} stands on level ground (${lo.toFixed(1)} to ${hi.toFixed(1)} m)`); }
check(B.idx.length / 3 < 3600 && northLamps().length < 60, `both together: ${B.idx.length / 3} triangles, ${northLamps().length} lamps`);

// flown at its walls and its ice, from the middle of the Sound and from the open water
const ground = (x, z) => heightAt(islands, x, z); let flown = 0, inside = 0, hops = 0;
const fly = (x, y, z, a, secs) => {
  if (ground(x, z) > 0) return;                             // (not from inside a hill)
  const f = { pos: { x, y, z }, forward: { x: Math.cos(a), y: 0, z: Math.sin(a) }, speed: 280, _turnWorld(ax, by) { const c = Math.cos(by), s = Math.sin(by), { x, z } = this.forward; this.forward.x = x * c + z * s; this.forward.z = z * c - x * s; } };
  flown++;
  for (let t = 0; t < secs; t += 1 / 60) {
    f.pos.x += f.forward.x * f.speed / 60; f.pos.z += f.forward.z * f.speed / 60;
    keepOut(f, N, ground, 40, false);
    const h = ground(f.pos.x, f.pos.z), lift = h + 40 - f.pos.y;
    if (lift > 0) { if (lift > 60) hops++; f.pos.y += lift; }
    if (f.pos.y < ground(f.pos.x, f.pos.z) + 5) inside++;
  }
};
for (let i = 6; i < L.length - 4; i += 5) for (const s of [-1, 1]) for (const k of [0.35, 0.8]) fly(L[i].x, 120, L[i].z, L[i].heading + s * k, 6);
for (const b of BERGS.slice(0, 13)) for (const a of [0.4, 2.2, 4.1]) fly(N.x + b.x - Math.cos(a) * 1200 + 40, 45, N.z + b.z - Math.sin(a) * 1200, a, 8);
check(inside === 0 && hops === 0, `flown ${flown} times at the walls and the ice: never inside, never thrown up over the top (${hops} hops)`);
check(landBetween(islands, { x: N.x - 1500, y: 300, z: N.z - 3500 }, { x: N.x - 1500, y: 300, z: N.z + 3500 }), 'its mountains hide a jet from a missile');
const sh = shadeIsland(N, 0.342, -0.94, 0.0244); let lit = 0; for (let i = 0; i < N.h.length; i++) if (N.h[i] > 0 && sh.lit[i] > 200) lit++;
check(lit > land * 0.05 && lit < land * 0.8, `the evening sun lights ${Math.round(lit / land * 100)}% of it`);

const S = { north: G, islands: islands.map(s => ({ name: s.name, kind: s.kind, x: s.x, z: s.z, land: s.land ?? s.radius * 0.8 })) };
check(placeAt(S, L[20].x, 200, L[20].z) === 'The Long Sound' && placeAt(S, N.x - 3000, 1800, N.z - 3000) === 'Hoarfell' && placeAt(S, 25600, 900, 38400) === null && placeAt(S, N.x - 65536, 1500, N.z) === 'Hoarfell', 'places know their names, across the seam as well');
{ // the name comes up on the display once, for four seconds, not under a warning; and on the map's rim in free flight
  const said = [], g = { save() {}, restore() {} }, hud = { g, w: 844, h: 390, warnY: 84, word: '', room: () => true, _text: t => said.push(t), _place: () => ({ rim: true, x: 500, y: 90, rx: 420, ry: 195 }) };
  Object.assign(game, { scenery: S, mode: 'free', flight: { pos: { x: L[20].x, y: 200, z: L[20].z } } });
  const draw = installPlaces(); let shown = 0, last = 0;
  for (let t = 0; t < 30; t += 0.1) { said.length = 0; hud.word = t > 1 && t < 1.5 ? 'TERRAIN' : ''; draw(hud, null, t); if (said.length) { shown++; last = t; check.words = said[0]; if (hud.word) shown += 1000; } }
  check(shown > 30 && shown < 45 && last < 5 && check.words === 'THE LONG SOUND', `its name comes up once as one gets there, for ${last.toFixed(1)} s, and gives way to a warning`);
  said.length = 0; hud.mapUp = true; game.flight.pos = { x: 25600, y: 900, z: 38400 }; draw(hud, null, 31);
  check(said.includes('HOARFELL 23') && said.length === 2, `the big map names what is off its edge: ${said.join(', ')}`);
}
// Farwatch and Candle Bay as places to fight over: their pads are level, and nothing that stays standing is on them
{
  const B = builder(); buildNorth(B, (x, z) => heightAt(islands, x, z));
  const fixed = []; for (let i = 0; i < B.standFrom; i++) { const o = B.idx[i] * 3; fixed.push([B.pos[o], B.pos[o + 2]]); }
  for (const t of [G.station, G.town]) {
    let steep = 0, met = 0, wet = 0;
    for (const p of t.pads) {
      for (let k = 0; k < 12; k++) { const h = heightAt(islands, p.x + Math.cos(k * 0.5236) * p.r, p.z + Math.sin(k * 0.5236) * p.r); if (p.what === 'ship') { if (h > 0) wet++; } else steep = Math.max(steep, Math.abs(h - p.y)); }
      if (fixed.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < p.r)) met++;
    }
    check(steep < 0.8 && !met && !wet, `${t.name}: ${t.pads.length} places for targets (${[...new Set(t.pads.map(p => p.what))].join(', ')}), level within ${steep.toFixed(2)} m, none with a house on it`);
  }
  check(B.standFrom < B.idx.length && B.idx.length - B.standFrom < 1500, `the domes and the mast that a fight takes away are the last ${(B.idx.length - B.standFrom) / 3} triangles`);
}
console.log(`for missions: mouth ${Math.round(G.mouth.x)}, ${Math.round(G.mouth.z)}; head ${Math.round(G.head.x)}, ${Math.round(G.head.z)}; town ${Math.round(G.town.x)}, ${Math.round(G.town.z)}; station ${Math.round(G.station.x)}, ${G.station.y}, ${Math.round(G.station.z)}`);
console.log(bad ? `scenery north: ${bad} FAILED` : 'scenery north: all passed');
process.exit(bad ? 1 : 0);
