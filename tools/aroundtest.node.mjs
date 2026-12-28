// The country round the airfield (src/around.js), checked without a browser: made in small goes, on the ground, out of the way, and no more than was promised.
// usage: node tools/aroundtest.node.mjs
import { buildIslands, findBase, heightAt, levelPad } from '../src/island-shape.js';
import { FIELD, layoutBase, builder } from '../src/base.js';
import { makeNoise2D } from '../src/textures.js';
import { RELIEF, PICS, aroundPlan, aroundStones, treePictures } from '../src/around.js';
let fails = 0; const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };

const islands = buildIslands(), big = islands.find(s => s.name === 'Harrow'), spot = findBase(big), L = layoutBase(spot), ground = (x, z) => heightAt(islands, x, z);
for (const [fu, fv, fl, fw] of FIELD.flat) { const m = L.at(fu, fv); levelPad(big, m.x - big.x, m.z - big.z, spot.heading, spot.height, fl, fw, FIELD.skirt); }
const noise = makeNoise2D().image, plan = aroundPlan(big, L, ground, noise.data, noise.width), pics = treePictures(), b = builder(), stones = aroundStones(b, big, L, ground);
const times = [], cpu = () => process.cpuUsage().user / 1000;
for (const j of [...plan.jobs, ...pics.jobs, ...stones]) { const t = cpu(); j(); times.push(cpu() - t); }
const sorted = [...times].sort((a, c) => a - c);
console.log(`     ${times.length} goes, the middle one ${sorted[sorted.length >> 1].toFixed(0)} ms, the longest ${sorted.at(-1).toFixed(0)} ms, ${times.reduce((a, c) => a + c, 0).toFixed(0)} ms in all`);
check(sorted[Math.floor(sorted.length * 0.9)] < 40, 'nine goes in ten take less than 40 ms on this machine');

const n = plan.spots.length / 4, uv = (x, z) => { const dx = x - L.x, dz = z - L.z; return [dx * L.ax + dz * L.az, dz * L.ax - dx * L.az]; };
let off = 0, onField = 0, wet = 0, kinds = Array(24).fill(0), over = 0;
for (let i = 0; i < n; i++) {
  const [x, y, z, tall] = plan.spots.slice(i * 4, i * 4 + 4), g = ground(x, z), [u, v] = uv(x, z); kinds[plan.looks[i * 3] % 30]++; if (Math.abs(u) > 560 && Math.abs(v) < 48 + 0.13 * (Math.abs(u) - 560) && tall > 5) over++;
  if (plan.looks[i * 3] % 30 < 7.5) off = Math.max(off, Math.abs(g - y - 0.35 - 0.03 * tall)); if (Math.abs(u) < 640 && Math.abs(v + 42) < 142) onField++; if (g < 3) wet++;
}
check(n > 4000 && n <= 17000, `${n} trees and bushes, all of them drawn (firs ${kinds[0]}, pines ${kinds[1]}, birches ${kinds[2]}, bushes ${kinds[3]}, old firs ${kinds[4]}, bent trees ${kinds[5]}, reeds ${kinds[6]}, brambles ${kinds[7]}, patches of wood ${kinds[8] + kinds[10] + kinds[18] + kinds[20]})`);
check(over === 0, `no tree in the way of whoever comes in to land (${over})`);
check(off < 0.01 && onField === 0 && wet === 0, `each stands on the ground (off by ${off.toFixed(2)} m), none on the airfield (${onField}) or in the water (${wet})`);
const tris = n * 2 + b.idx.length / 3; check(tris <= 43000, `${tris} triangles, ${n * 2} of them trees`);
check(b.pos.length / 3 < 65536, `the walls and stones have ${b.pos.length / 3} corners`);
let stone = 0; for (let i = 0; i < b.pos.length; i += 3) { const [u, v] = uv(b.pos[i], b.pos[i + 2]); if (Math.abs(u) < 640 && Math.abs(v + 42) < 142) stone++; }
check(stone === 0 && b.pos.every(Number.isFinite), 'none of them on the airfield');

// the relief: nothing on the airfield and nothing at the map's edge, so no seam shows; something on the hill
const N = RELIEF.n, cell = RELIEF.size / N, at = (u, v) => (Math.floor((v - RELIEF.v) / cell) * N + Math.floor((u - RELIEF.u) / cell)) * 4;
let flat = 0, edge = 0, hill = 0;
for (let u = -560; u <= 560; u += 15) for (let v = -190; v <= 140; v += 15) for (let c = 0; c < 3; c++) flat = Math.max(flat, Math.abs(plan.map[at(u, v) + c] - 128));
for (let i = 0; i < N; i++) for (const o of [i, (N - 1) * N + i, i * N, i * N + N - 1]) for (let c = 0; c < 3; c++) edge = Math.max(edge, Math.abs(plan.map[o * 4 + c] - 128));
for (let i = 0; i < N * N; i++) hill += Math.abs(plan.map[i * 4 + 1] - 128) > 12;
check(flat === 0 && edge === 0, `the relief is level on the airfield (${flat}) and at its own edge (${edge})`);
check(hill > N * N * 0.1, `${(hill / N / N * 100).toFixed(0)}% of it leans by more than 7 degrees or so`);

const share = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { let s = 0; for (let y = 0; y < PICS.h; y++) for (let x = 0; x < PICS.one; x++) s += pics.data[(y * PICS.w + k * PICS.one + x) * 2 + 1] > 0; return s / PICS.h / PICS.one; });
check(share.every(s => s > 0.15 && s < 0.7), `the eight pictures are filled ${share.map(s => (s * 100).toFixed(0) + '%').join(', ')}`);
let rim = 0; for (let k = 0; k < PICS.many; k++) for (let y = 0; y < PICS.h; y++) rim += pics.data[(y * PICS.w + k * PICS.one) * 2 + 1] + pics.data[(y * PICS.w + k * PICS.one + PICS.one - 1) * 2 + 1];
check(rim === 0, 'and none of them reaches its neighbour');
{ const { SHEET, paintedSheet } = await import('../src/around.js'), { ART } = await import('../src/shell.js'), { colourStrip } = await import('../src/picture-slices.js'), { statSync } = await import('node:fs');
  const size = statSync(new URL('../' + SHEET.file, import.meta.url)).size; check(size > 5e4 && size < 5e5 && ART.some(f => f.includes(SHEET.file.slice(4, -5))) && SHEET.w / SHEET.h === (PICS.w + 2 * PICS.one) / PICS.h, `the photographs of trees are there (${Math.round(size / 1000)} KB), known to the shell and laid out like the painted ones`);
  const p = paintedSheet(pics.data); let sum = 0, n = 0; for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { sum += 0.2126 * p[i] ** 2 + 0.7152 * p[i + 1] ** 2 + 0.0722 * p[i + 2] ** 2; n++; } check(Math.abs(sum / n / 65025 - 0.10) < 0.02, `painted ones stand in with the same brightness (${(sum / n / 65025).toFixed(3)}, 0.10 wanted)`);
  const o = new Uint8Array(8); colourStrip(o, 1, 1, 2, [9, 8, 7, 255], [66, 66, 66, 255]); check(o.join() === '0,0,0,0,9,8,7,66', 'a strip of the sheet is taken apart: colour from above, how much from below'); }

console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
