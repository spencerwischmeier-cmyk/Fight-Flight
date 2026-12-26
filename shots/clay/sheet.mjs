// node shots/clay/sheet.mjs <out> <letters> <views> [w] [h] [s]
import { picture, shadowOf, letter, save } from './lib.mjs';
const [, , out, ids = 'ABC', views = 'chase,front,top', W = '640', H = '400', S = '2'] = process.argv;
const V = {
  chase: { from: [-5.5, 8.6, 21], at: [0.15, -0.15, 0.9], fov: 30.5 }, front: { from: [-10.5, 2.3, -18], at: [0.1, 0.3, -1.3], fov: 32 }, top: { from: [0, 34, 0.0], at: [0, 0, 0.1], fov: 25, up: [1, 0, 0] },
  under: { from: [-9, -9, -18], at: [0, 0, 0], fov: 33 }, side: { from: [-32, 1, 0], at: [0, 0, 0], fov: 24 }, nose: { from: [-3, 0.6, -21], at: [0, -0.1, 0], fov: 30 }, back: { from: [0, 4.2, 23], at: [0, 0, 0], fov: 32 }, close: { from: [-6, 1.2, -13], at: [-0.6, -0.1, -3.6], fov: 30 },
};
const pics = [];
for (const id of ids) { const parts = (await import(`./${id.toLowerCase()}.mjs`)).build(), sh = shadowOf(parts); for (const v of views.split(',')) { const p = picture(parts, sh, V[v], +W, +H, +S); letter(p, +W, id); pics.push(p); } }
save(out, pics, views.split(',').length, +W, +H); console.log('saved', out);
