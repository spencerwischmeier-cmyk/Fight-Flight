// What stands about in the Cinnabar, built in Node: triangles, meshes and lamps a place, nothing that is not a number, nothing in the air or under the ground.   node tools/desertthings.node.mjs [part]
import * as THREE from 'three'; import { builder } from '../src/base.js'; import { height, Shape } from '../src/areas/desert.js'; import { PARTS } from '../src/areas/desert-things.js'; import { shapes } from '../src/areas/desert-kit.js';
Shape.build(); const MID = 32768; let all = 0, draws = 0, lamps = 0, bad = 0;
export const kitOf = list => ({ THREE, X: x => x + MID, Z: z => z + MID, heightAt: height, builder, list: [], lamp() { lamps++; }, solid() {}, each() {}, use: t => t, lend: { builtLook: () => ({ vertexShader: '} else if (aHouse.w > 17.0 && aHouse.w < 18.0) wp.xyz void main() {', fragmentShader: '' }) },
  mesh(b, o) { this.list.push({}); draws++; list.push([{ pos: b.pos, nor: b.nor, tint: b.tint, idx: b.idx, own: b.own }, o]); return { visible: true }; } });
for (const [name, f] of Object.entries(PARTS)) {
  if (process.argv[2] && process.argv[2] !== name) continue; const list = [], t = performance.now(), l0 = lamps, kit = kitOf(list); f(kit, name === 'arch' ? null : shapes(kit)); const ms = performance.now() - t;
  for (const [b, o] of list) { const n = b.pos.length / 3; let wrong = 0, low = 1e9, high = -1e9; for (const v of b.pos) if (!Number.isFinite(v)) wrong++; for (const v of b.nor) if (!Number.isFinite(v)) wrong++; for (const v of b.tint) if (!Number.isFinite(v)) wrong++; if (b.own && b.own.length !== n * 4 || b.tint.length !== n * 4 || b.nor.length !== n * 3) wrong++; for (const i of b.idx) if (!(i < n)) wrong++;
    for (let v = 0; v < n; v++) { const x = b.pos[v * 3] - MID, z = b.pos[v * 3 + 2] - MID; if (b.own?.[v * 4 + 3] > 21) continue; if (Math.abs(x) > 21000 || Math.abs(z) > 21000) { wrong++; continue; } const d = b.pos[v * 3 + 1] - Math.max(-30, height(x, z)); low = Math.min(low, d); high = Math.max(high, d); }
    if (wrong) bad++; all += b.idx.length / 3; console.log(`${wrong ? 'FAIL' : 'ok  '} ${o.name.padEnd(22)} ${String(b.idx.length / 3).padStart(6)} triangles ${String(n).padStart(6)} corners  ${low.toFixed(0)} to ${high.toFixed(0)} m over the ground${wrong ? `, ${wrong} wrong` : ''}`); }
  console.log(`     ${name}: ${ms.toFixed(0)} ms, ${lamps - l0} lamps`);
}
console.log(`${draws} draws, ${all} triangles, ${lamps} lamps${bad ? `, ${bad} FAILED` : ''}`); process.exit(bad ? 1 : 0);
