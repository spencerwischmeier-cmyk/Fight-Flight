// Works out the light in the hangar's hall and keeps it: art/hangar-light-2.webp (the walls', the roof's and the floor's: red the lamps over the
// aircraft, green the evening through the gate, blue the day at the door and the windows, each the square root of a quarter of the light) and src/hangar-room-light.js (the
// same three for every corner of the mesh, in its order). Run it again when src/hangar-room-shape.js has changed.
// usage: node tools/hangarbake.mjs [quick]     (needs gcc, and python3 with PIL to pack the picture; three minutes, `quick` half a minute)
//        node tools/hangarbake.mjs check       says whether what is kept fits the shape as it is now
import fs from 'fs';
import { execFileSync } from 'child_process';
import { shell, furnish, HALL, LAMPS, TUBES, WINDOWS } from '../src/hangar-room-shape.js';
import { FOLK } from '../src/hangar-room-folk.js';
const root = new URL('..', import.meta.url).pathname, mode = process.argv[2] ?? '', quick = mode === 'quick';
const S = shell(), F = furnish(), count = F.pos.length / 3;
if (mode === 'check') { const { COUNT, SUM } = await import('../src/hangar-room-light.js'); const ok = COUNT === count && SUM === sum(); console.log(ok ? 'the kept light fits' : 'STALE: run node tools/hangarbake.mjs'); process.exit(ok ? 0 : 1); }
function sum() { let s = 0; for (let i = 0; i < F.pos.length; i++) s = (s * 31 + Math.round(F.pos[i] * 100)) | 0; return s; }
// (what is left of the tracing's grain is smoothed out of the floor, most under the crane, whose beam hangs right beside four of the lamps)
function soften() {
  const f = S.pieces[0]; execFileSync('python3', ['-c', `
from PIL import Image, ImageFilter
r=${JSON.stringify(root)}; i=Image.open(r+'shots/hangar-light.ppm'); w,h=${f.w},${f.h}; a=i.crop((0,0,w,h)); soft=a.filter(ImageFilter.GaussianBlur(0.9)); more=a.filter(ImageFilter.GaussianBlur(3.2))
m=Image.new('L',(1,h)); [m.putpixel((0,y),max(0,min(255,int((250-y)*255/60)))) for y in range(h)]
i.paste(Image.composite(more,soft,m.resize((w,h))),(0,0)); i.save(r+'art/hangar-light-2.webp',quality=90,method=6); i.save(r+'shots/hangar-light.png')`]);
}
if (mode === 'pack') { soften(); process.exit(0); }      // (only the last step again, from shots/hangar-light.ppm)
fs.mkdirSync(root + 'shots', { recursive: true });
execFileSync('gcc', ['-O3', '-march=native', '-ffast-math', '-o', root + 'shots/hangarbake', root + 'tools/hangarbake.c', '-lm', '-lpthread'], { stdio: ['ignore', 'ignore', 'ignore'] });
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
const tris = [], lin = v => (v / 255) ** 2.2;
for (const p of S.pieces) { const a = p.o, b = add(a, p.u), c = add(b, p.v), d = add(a, p.v), k = [0.27, 0.36, 0.3, 0.36][p.kind]; tris.push([...a, ...b, ...c, k], [...a, ...c, ...d, k]); }
for (let i = 0; i < F.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(j => F.idx[i + j]); if (F.glow[a * 4] || F.glow[a * 4 + 1]) continue; tris.push([...F.pos.slice(a * 3, a * 3 + 3), ...F.pos.slice(b * 3, b * 3 + 3), ...F.pos.slice(c * 3, c * 3 + 3), 0.05 + 0.85 * (0.3 * lin(F.col[a * 4]) + 0.6 * lin(F.col[a * 4 + 1]) + 0.1 * lin(F.col[a * 4 + 2]))]); }
const [d0, d1, dh] = HALL.door, [g0, g1, gh] = HALL.gate, panes = [[d0, 0, -HALL.z - 0.1, d1 - d0, 0, 0, 0, dh, 0, 1], [g1, 0, HALL.z + 0.1, g0 - g1, 0, 0, 0, gh, 0, -0.9]];
// (the people are not in the kept light: hangar-room-folk.js works theirs out. But they throw a shadow, as three boxes each)
for (const [, x, z] of FOLK) for (const [y, r] of [[0.35, 0.13], [1.05, 0.2], [1.62, 0.11]]) for (const [a, b] of [[r, 0], [0, r]]) { const h = 0.36, A = [x - a, y - h, z - b], B = [x + a, y - h, z + b], C = [x + a, y + h, z + b], D = [x - a, y + h, z - b]; tris.push([...A, ...B, ...C, 0.2], [...A, ...C, ...D, 0.2]); }
for (let i = 0; i < 2; i++) panes.push([-HALL.x + 0.02, WINDOWS.y[0], WINDOWS.z[0] + i * 31, 0, WINDOWS.y[1] - WINDOWS.y[0], 0, 0, 0, 31, 0.5]);
// the points: every texel for the light straight from the lamps, a coarse net for what comes back off things, every corner of the mesh for both
const pts = [], plan = [], step = quick ? 2 : 1;
const at = (p, x, y) => add(add(p.o, p.u, x), p.v, y);
for (const p of S.pieces) {
  const n = unit(cross(p.u, p.v)), fine = { p, w: Math.ceil(p.w / step), h: Math.ceil(p.h / step), at: pts.length }; plan.push(fine);
  for (let y = 0; y < fine.h; y++) for (let x = 0; x < fine.w; x++) pts.push([...at(p, (x + 0.5) / fine.w, (y + 0.5) / fine.h), ...n, quick ? 2 : p.kind ? 8 : 4, 0]);
  fine.net = { w: Math.max(3, Math.round(p.w / (p.kind ? 5 : 14))), h: Math.max(3, Math.round(p.h / (p.kind ? 5 : 14))), at: pts.length };
  for (let y = 0; y < fine.net.h; y++) for (let x = 0; x < fine.net.w; x++) pts.push([...at(p, (x + 0.5) / fine.net.w, (y + 0.5) / fine.net.h), ...n, 0, quick ? 200 : 900]);
}
const mesh = pts.length; for (let i = 0; i < count; i++) pts.push([...F.pos.slice(i * 3, i * 3 + 3), ...F.nor.slice(i * 3, i * 3 + 3), quick ? 1 : 4, quick ? 12 : 72]);
const file = (name, head, rows) => { const w = rows[0].length, b = Buffer.alloc(head.byteLength + rows.length * w * 4); Buffer.from(head.buffer).copy(b); const f = new Float32Array(rows.length * w); rows.forEach((r, i) => f.set(r, i * w)); Buffer.from(f.buffer).copy(b, head.byteLength); fs.writeFileSync(root + 'shots/' + name, b); };
file('room-tris.bin', new Int32Array([tris.length]), tris);
{ const h = new Int32Array([pts.length, LAMPS.length + TUBES.length, panes.length]), l = new Float32Array([...LAMPS, ...TUBES].flatMap(L => [L.x, L.y, L.z, L.own ?? L.bank])), q = new Float32Array(panes.flat()), f = new Float32Array(pts.length * 8); pts.forEach((r, i) => f.set(r, i * 8)); fs.writeFileSync(root + 'shots/room-points.bin', Buffer.concat([h, l, q, f].map(a => Buffer.from(a.buffer)))); }
const t0 = Date.now(); execFileSync(root + 'shots/hangarbake', ['room-tris.bin', 'room-points.bin', 'room-out.bin', '2'].map((n, i) => (i < 3 ? root + 'shots/' + n : n)));
const raw = fs.readFileSync(root + 'shots/room-out.bin'), E = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4); console.log(pts.length, 'points,', tris.length, 'triangles,', Math.round((Date.now() - t0) / 1000), 's');
const pack = e => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, e) / 4) * 255)));
const img = Buffer.alloc(S.width * S.height * 3, 8), look = (g, u, v, k) => { const x = Math.max(0, Math.min(g.w - 1.001, u * g.w - 0.5)), y = Math.max(0, Math.min(g.h - 1.001, v * g.h - 0.5)), i = x | 0, j = y | 0, a = x - i, b = y - j, e = (p, q) => E[(g.at + q * g.w + p) * 3 + k]; return (e(i, j) * (1 - a) + e(i + 1, j) * a) * (1 - b) + (e(i, j + 1) * (1 - a) + e(i + 1, j + 1) * a) * b; };
let top = 0, mean = [0, 0, 0], nFloor = 0;
for (const g of plan) for (let y = -1; y <= g.p.h; y++) for (let x = -1; x <= g.p.w; x++) {      // (a rim of one texel round each, so that a blend at its edge takes nothing from its neighbour)
  const X = g.p.at[0] + x, Y = g.p.at[1] + y; if (X < 0 || Y < 0 || X >= S.width || Y >= S.height) continue;
  for (let k = 0; k < 3; k++) { const e = look(g, (x + 0.5) / g.p.w, (y + 0.5) / g.p.h, k) + look(g.net, (x + 0.5) / g.p.w, (y + 0.5) / g.p.h, k); img[(Y * S.width + X) * 3 + k] = pack(e); top = Math.max(top, e); if (!g.p.kind) { mean[k] += e; if (!k) nFloor++; } }
}
fs.writeFileSync(root + 'shots/hangar-light.ppm', Buffer.concat([Buffer.from(`P6\n${S.width} ${S.height}\n255\n`), img]));
soften();
const v = Buffer.alloc(count * 3); for (let i = 0; i < count * 3; i++) v[i] = pack(E[mesh * 3 + i]);
fs.writeFileSync(root + 'src/hangar-room-light.js', `// The light at every corner of the hall's mesh: made by tools/hangarbake.mjs, do not edit. Three bytes a corner (lamps over the aircraft, the\n// evening through the gate, the day), the square root of a quarter of the light.\nexport const COUNT = ${count}, SUM = ${sum()};\nexport const LIGHT = '${v.toString('base64')}';\n`);
console.log('brightest', top.toFixed(2), 'floor on average', mean.map(m => (m / nFloor).toFixed(3)).join(' '), 'picture', fs.statSync(root + 'art/hangar-light-2.webp').size, 'mesh light', fs.statSync(root + 'src/hangar-room-light.js').size);
