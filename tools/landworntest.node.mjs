// What rain and rivers have made of Harrow (src/land-worn.js), in plain Node: that nothing people built was moved, that boats keep their water, and that
// the pictures the land's shader reads are there and the right size. Run tools/bakeland.mjs again if the first of these fail.
// usage: node tools/landworntest.node.mjs
import { existsSync, readFileSync } from 'node:fs';
import { buildIslands, findBase, findHeadland, levelPad, heightAt, countTriangles, shadeIsland } from '../src/island-shape.js';
import { FIELD, layoutBase } from '../src/base.js';
import { TOWNS, PAD, frameOf, spotOf, roadSegments } from '../src/town.js';
import { wear, unpack, PICTURES, fileOf } from '../src/land-worn.js';
import { placesOn, gorgeLines } from './landplaces.mjs';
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
for (const [name, n] of Object.entries(PICTURES)) { const f = new URL('../' + fileOf(name), import.meta.url), b = existsSync(f) && readFileSync(f); check(b && (b.readUInt16LE(26) & 16383) === n * 2, `the picture of ${name}, ${n} squared (${b ? (b.length / 1024).toFixed(0) : 0} KB)`); }
{ // the hills' shadow says by how much the sun clears them: more than half where it is seen, less where it is not
  const sh = shadeIsland(B.big, 0.9, -0.42, Math.tan(40 * Math.PI / 180)); let wrong = 0, between = 0; for (let q = 0; q < sh.lit.length; q++) { if (sh.lit[q] === 255 && sh.edge[q] < 128 || sh.lit[q] === 0 && sh.edge[q] > 127 && B.big.h[q] > 0) wrong++; if (sh.edge[q] > 0 && sh.edge[q] < 255) between++; }
  check(wrong === 0 && between > 2000, `the edge of the hills' shadow agrees with the shadow (${wrong} points do not) and is finer than it (${between} points between yes and no)`);
}
check(Object.keys(PICTURES).every(n => fileOf(n).includes(n === 'Hoarfell' ? 'worn' : 'brook')), 'every island but the north has its burns drawn into its picture');
const u = unpack(Uint8Array.from({ length: 16 }, (_, i) => i), 2); check([...u].join() === '0,2,8,10,1,3,9,11,4,6,12,14,5,7,13,15', 'four pictures in one are taken apart');
// the other four: nothing that stands on them, or is stood on them by a mission, has the ground taken from under it; no boat runs aground; the gorge is the gorge
for (const isl of B.islands) {
  if (isl === B.big || !WORN[isl.name]) continue;
  const n0 = isl.n, was = A.islands.find(s => s.name === isl.name); isl.grow?.length; check(wear(isl) && isl.n === n0, `${isl.name} is laid over, on the grid it had`); was.grow?.(); isl.grow?.();
  let off = 0, up = 0, moved = 0; const places = placesOn(isl); for (const [x, z] of places) for (let u = -45; u <= 45; u += 15) for (let v = -45; v <= 45; v += 15) off = Math.max(off, Math.abs(A.at(isl.x + x + u, isl.z + z + v) - B.at(isl.x + x + u, isl.z + z + v)));
  check(off < 1.5, `  its ${places.length} places are as they were (off by ${off.toFixed(2)} m)`);
  off = 0; for (const [x0, z0, x1, z1] of gorgeLines(isl)) for (let q = -260; q <= 260; q += 40) { const l = Math.hypot(x1 - x0, z1 - z0), x = isl.x + x0 - (z1 - z0) / l * q, z = isl.z + z0 + (x1 - x0) / l * q; off = Math.max(off, Math.abs(A.at(x, z) - B.at(x, z))); } check(off < 1.5, `  nothing moved in a gorge (${off.toFixed(2)} m)`);
  for (let q = 0; q < isl.h.length; q++) { if (was.h[q] <= 0 && isl.h[q] > 1) up++; if (Math.abs(was.h[q] - isl.h[q]) > 3) moved++; } check(up < 12 && moved > 500, `  ${moved} points of the grid moved, ${up} of them came up out of the sea; peak ${Math.max(...isl.h).toFixed(0)} m`);
  const head = ['cliffs'].includes(isl.kind) && findHeadland(was, 8); if (head) check(Math.abs(A.at(head.x, head.z) - B.at(head.x, head.z)) < 1.5, '  its lighthouse stands as high as it did');
  for (const t of TOWNS) if (t.island === isl.name) { off = 0; for (let u = -300; u <= 300; u += 20) for (let v = -90; v <= 300; v += 20) { const p = spotOf(t, u, v); off = Math.max(off, Math.abs(A.at(p.x, p.z) - B.at(p.x, p.z))); } for (const [x0, z0, x1, z1] of roadSegments(t)) for (let k = 0; k <= 1; k += 0.1) off = Math.max(off, Math.abs(A.at(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k) - B.at(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k)) - 2); check(off < 1, `  ${t.name} and its road lie where they lay (off by ${off.toFixed(2)} m)`); }
}
// (round 18) the sheet of tree pictures grew: whoever reads it must know how many stand in it, or every tree is a slice of two
{
  const { PICS, treePictures } = await import('../src/around.js'), src = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), n = `${PICS.many}.0`;
  const by = [[/side \* 0\.97\) \/ ([\d.]+)/g, 'trees.js', 1], [/\* 0\.97\) \/ ([\d.]+)/g, 'around.js', 2], [/vPic\.x \* ([\d.]+)/g, 'around.js', 1], [/0\.97 : -0\.97\)\) \/ ([\d.]+)/g, 'scenery.js', 1]];
  check(PICS.w === PICS.one * PICS.many && by.every(([re, f, k]) => { const m = [...src(f).matchAll(re)]; return m.length === k && m.every(x => x[1] === n); }), `whoever reads the sheet of tree pictures knows that there are ${PICS.many} in it`);
  const p = treePictures(); p.jobs.forEach(j => j()); let bare = 0; for (let k = 0; k < PICS.many; k++) { let c = 0; for (let y = 0; y < PICS.h; y++) for (let x = 0; x < PICS.one; x++) c += p.data[(y * PICS.w + k * PICS.one + x) * 2 + 1] > 0; if (c < 2500) bare++; } check(bare === 0, 'and each of them is painted');
  // and what is written within 40 m of a burn is not read as a hollow (it was: dark bars 80 m wide across the fields)
  check(/worn\.b < 0\.215/.test(src('land-worn.js')) && /worn\.b < 0\.215/.test(src('trees.js')), 'the strip beside a burn is not taken for a deep hollow, by the land or by its trees');
}
console.log(fails ? `${fails} checks FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
