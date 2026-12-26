// How much the thin things on an aircraft crawl: hinge lines, frames, louvres. No browser. The game draws one sample a dot (there is
// no multisampling, only FXAA after), so whatever is narrower than a dot comes out as dashes. Drawn here with the real paint, seen
// from the chase camera: once with one sample a dot, once with 9 (what an eye would see), and both once more a twentieth of a second on.
//   dashes: dots where the first differs from the second by more than a tenth;  flips: dots where the first changes by more than a tenth
//   in that twentieth of a second and the second does not
// usage: node tools/crawl.mjs shots/x.png sf26,dl9 [w] [h] ['{"scheme":"grey"}'] ["x,y,z;x,y,z;fov"]
//   prints a row an aircraft; the sheet shows the plain picture and beside it the dashes in red. The paint is kept in shots/crawl between
//   runs (painting is what takes the time): SRC=.../shots/old/src looks at an older copy of the shapes, PAINT=1 paints afresh, after a change to the painter or to an outline.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const here = import.meta.dirname, root = path.resolve(here, '..'), [, , out = 'shots/crawl.png', ids = 'sf26', W = '640', H = '350', what = '{}', from = '6.5,5,21;0,0.4,0;44'] = process.argv, w = +W, h = +H, N = 3;
const dir = path.join(root, 'shots/crawl'); fs.mkdirSync(dir, { recursive: true });
const src = n => fs.readFileSync(path.join(here, 'skinview.mjs'), 'utf8').replaceAll("'../src/", `'${process.env.SRC ?? root + '/src'}/`).replaceAll("'./", `'${here}/`).replaceAll('import.meta.dirname', `'${here}'`)
  .replace(', S = 2,', `, S = ${n},`).replace("'-resize', '50%'", `'-filter', 'box', '-resize', '${W}x${H}!'`).replace(/'-annotate', '\+6\+15', `/, "'-annotate', '+6-90', `").replaceAll('shots/glsl', 'shots/crawl/g' + n).replace('what.sheet ? 20 : 96', '10')
  .replace('await sheetsOf(id,', `await kept(id,`).replace('const root =', `const kept = async (id, s) => { const f = '${dir}/' + id + s, all = ['c', 'o', 'n']; if (process.env.PAINT || !fs.existsSync(f + 'n.raw')) { const q = await sheetsOf(id, s); for (const n of all) fs.writeFileSync(f + n + '.raw', q[n]); } return Object.fromEntries(all.map(n => [n, fs.readFileSync(f + n + '.raw')])); };\nconst root =`);
const [a, b, fov] = from.split(';'), p = a.split(',').map(Number), later = [p[0] + 0.05, p[1] + 0.035, p[2]].join(), list = ids.split(',');
const shots = n => { const f = path.join(dir, `s${n}.mjs`), o = path.join(dir, `all${n}.png`); fs.writeFileSync(f, src(n)); fs.mkdirSync(path.join(dir, 'g' + n), { recursive: true });
  const r = spawnSync('node', [f, o, JSON.stringify(list.flatMap(id => [from, `${later};${b};${fov}`].map(c => [id, { sheet: 1, ...JSON.parse(what) }, c]))), '2', W, H], { cwd: root, encoding: 'utf8', env: { ...process.env, ...(n > 1 && { PAINT: '' }) } });
  if (r.status) { console.log(r.stdout, r.stderr.slice(-1500)); process.exit(1); } return spawnSync('convert', [o, '-depth', '8', 'gray:-'], { maxBuffer: 1e9 }).stdout; };
const one = shots(1), many = shots(N), red = Buffer.alloc(one.length * 3);
list.forEach((id, k) => { let dash = 0, flip = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (k * h + y) * 2 * w + x, j = i + w, d = Math.abs(one[i] - many[i]) > 25, f = Math.abs(one[i] - one[j]) > 25 && Math.abs(many[i] - many[j]) < 12; dash += d; flip += f;
    red[i * 3] = red[i * 3 + 1] = red[i * 3 + 2] = one[i]; red[j * 3] = d ? 255 : one[i] * 0.6; red[j * 3 + 1] = red[j * 3 + 2] = d ? 0 : one[i] * 0.6; }
  console.log(id.padEnd(6), 'dashes', String(dash).padStart(6), ' flips', String(flip).padStart(6)); });
fs.writeFileSync(path.join(dir, 'red.raw'), red); spawnSync('convert', ['-size', `${2 * w}x${h * list.length}`, '-depth', '8', 'rgb:' + path.join(dir, 'red.raw'), path.resolve(out)]);
