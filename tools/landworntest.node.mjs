// What rain and rivers have made of Harrow (src/land-worn.js), in plain Node: that nothing people built was moved, that boats keep their water, and that
// the pictures the land's shader reads are there and the right size. Run tools/bakeland.mjs again if the first of these fail.
// usage: node tools/landworntest.node.mjs
import { existsSync, readFileSync } from 'node:fs';
import { buildIslands, findBase, findHeadland, levelPad, heightAt, countTriangles } from '../src/island-shape.js';
import { FIELD, layoutBase } from '../src/base.js';
import { TOWNS, PAD, frameOf, spotOf, roadSegments } from '../src/town.js';
import { wear, unpack, PICTURES } from '../src/land-worn.js';
import { WORN } from '../src/land-worn-data.js';
let fails = 0; const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
const make = () => {
  const islands = buildIslands(), big = islands.find(s => s.name === 'Harrow'), spot = findBase(big), field = layoutBase(spot), head = findHeadland(big, 8);
  for (const [u, v, l, w] of FIELD.flat) { const m = field.at(u, v); levelPad(big, m.x - big.x, m.z - big.z, spot.heading, spot.height, l, w, FIELD.skirt); }
  for (const t of TOWNS) { const isl = islands.find(s => s.name === t.island), m = spotOf(t, 0, PAD.mid), f = frameOf(t); levelPad(isl, m.x - isl.x, m.z - isl.z, Math.atan2(f.az, f.ax), t.height, PAD.along, PAD.across, PAD.skirt); }
  return { islands, big, spot, field, head, at: (x, z) => heightAt(islands, x, z) };
};
const A = make(), B = make(), t0 = performance.now(); check(wear(B.big), `Harrow's grid is laid over (${(performance.now() - t0).toFixed(0)} ms)`);
check(B.big.n === 320 && B.big.cell === 30 && B.big.h.every(Number.isFinite), 'a point every 30 metres');
let off = 0; for (let u = -640; u <= 640; u += 20) for (let v = -290; v <= 190; v += 20) { const p = B.field.at(u, v); off = Math.max(off, Math.abs(A.at(p.x, p.z) - B.at(p.x, p.z))); } check(off < 0.6, `the airfield lies where it lay (off by ${off.toFixed(2)} m)`);
const t = TOWNS[0]; off = 0; for (let u = -300; u <= 300; u += 20) for (let v = -90; v <= 300; v += 20) { const p = spotOf(t, u, v); off = Math.max(off, Math.abs(A.at(p.x, p.z) - B.at(p.x, p.z))); } check(off < 0.6, `so does ${t.name} (off by ${off.toFixed(2)} m)`);
off = 0; for (const [x0, z0, x1, z1] of roadSegments(t)) for (let k = 0; k <= 1; k += 0.05) off = Math.max(off, Math.abs(A.at(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k) - B.at(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k))); check(off < 4, `the road out of it is as level as it was (off by ${off.toFixed(1)} m)`);
check(Math.abs(A.at(A.head.x, A.head.z) - B.at(A.head.x, A.head.z)) < 1.5, 'the lighthouse stands as high as it did');
let more = 0, less = 0; for (let x = 31400; x < 41000; x += 40) for (let z = 23600; z < 33200; z += 40) { const a = A.at(x, z), b = B.at(x, z); if (a <= 0 && b > 1) more++; if (a > 1 && b <= 0) less++; } check(more < 40, `no new land in the way of a boat (${more} spots of 57,600); ${less} spots are bays now`);
let peak = 0; for (const v of B.big.h) peak = Math.max(peak, v); check(peak > 1330 && peak <= 1385, `the summit is ${peak.toFixed(0)} m`);
check(countTriangles(B.big, 2) < countTriangles(A.big, 1) * 1.05, `drawn from every other point it has ${countTriangles(B.big, 2)} triangles, before ${countTriangles(A.big, 1)}`);
let steep = 0; for (let j = 0; j < 320; j++) for (let i = 0; i < 320; i++) steep = Math.max(steep, Math.abs(B.big.h[j * 321 + i] - B.big.h[j * 321 + i + 1])); check(steep < 130, `no step in the ground higher than ${steep.toFixed(0)} m in 30`);
for (const [name, n] of Object.entries(PICTURES)) { const f = new URL(`../art/land-${name.toLowerCase().replace(/\W+/g, '-')}.webp`, import.meta.url), b = existsSync(f) && readFileSync(f); check(b && (b.readUInt16LE(26) & 16383) === n * 2, `the picture of ${name}, ${n} squared (${b ? (b.length / 1024).toFixed(0) : 0} KB)`); }
const u = unpack(Uint8Array.from({ length: 16 }, (_, i) => i), 2); check([...u].join() === '0,2,8,10,1,3,9,11,4,6,12,14,5,7,13,15', 'four pictures in one are taken apart');
check(Object.keys(WORN).join() === 'Harrow', 'and only Harrow has been moved');
console.log(fails ? `${fails} checks FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
