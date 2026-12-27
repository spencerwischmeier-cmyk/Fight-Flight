// The list of scripts in index.html that the browser fetches at once (tools/preload.mjs) against what the game really
// asks for, and the library in lib/ against the original it was made from.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { scripts, listed, shapeFiles, smallJets, addresses } from './preload.mjs';
import { slim } from './slimthree.mjs';
const root = path.resolve(import.meta.dirname, '..'); let fails = 0;
const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const need = scripts(), have = listed(), missing = need.filter(f => !have.includes(f)), extra = have.filter(f => !need.includes(f));
check('every script on the list exists', have.every(f => fs.existsSync(path.join(root, f))), have.filter(f => !fs.existsSync(path.join(root, f))).join(' '));
// (a new script that is not on the list still loads, a little later: that is said, and is a failure only when it is many)
if (missing.length || extra.length) console.log(`note: run node tools/preload.mjs (not on the list: ${missing.join(' ') || 'none'}; no longer needed: ${extra.join(' ') || 'none'})`);
check('the list is up to date, or nearly', missing.length + extra.length <= 8, `${have.length} scripts`);
check('the parked aircraft without their long numbers are those of base-yard-jets.js (tools/preload.mjs writes them)', fs.readFileSync(path.join(root, 'src/base-yard-small.js'), 'utf8') === await smallJets());
{ const own = shapeFiles(need), kept = JSON.parse(fs.readFileSync(path.join(root, 'src/aircraft/shapes.json'), 'utf8')), off = own.filter(f => !kept.includes(f));
  if (off.length) console.log(`note: run node tools/preload.mjs (aircraft files that would not be kept for playing with no signal: ${off.join(' ')})`);
  check('no aircraft\'s own shape is fetched at the start', !need.some(f => own.includes(f)), `${own.length} files, as they are wanted`);
  check('and they are kept for playing with no signal, or nearly all', off.length <= 24 && kept.every(f => fs.existsSync(path.join(root, f)))); }
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
{ const map = JSON.parse(/<script type="importmap">(.*?)<\/script>/s.exec(html)[1]).imports, now = addresses(), old = Object.keys(now).filter(k => map[k] !== now[k]), gone = Object.keys(map).filter(k => k.startsWith('./src/') && !now[k]);
  // (not a failure: sw.js asks the network about such a one, as it did about all of them. But the start is slower for each)
  if (old.length || gone.length) console.log(`note: run node tools/preload.mjs (${old.length} scripts have changed since their addresses were written, ${gone.length} are gone)`);
  const list = [...html.matchAll(/<link rel="modulepreload" href="(src\/[^"]+)"/g)].map(m => m[1]), twice = list.filter(f => (map['./' + f.replace(/\?.*/, '')] ?? './' + f) !== './' + f);
  check('the list and the import map give each script the same address (else it is fetched twice)', !twice.length, twice.slice(0, 5).join(' ')); }
check('the import map comes before the list (Safari ignores one that comes after)', html.indexOf('type="importmap"') < html.indexOf('rel="modulepreload"'));
const dir = path.join(root, path.dirname(JSON.parse(/<script type="importmap">(.*?)<\/script>/s.exec(html)[1]).imports.three)), from = path.join(root, 'node_modules/three/build');
check('the library is the version the checks run on', dir.endsWith('three-' + JSON.parse(fs.readFileSync(path.join(root, 'node_modules/three/package.json'))).version));
for (const f of ['three.module.js', 'three.core.js']) check(`${f} is the original without its comments`, slim(fs.readFileSync(path.join(from, f), 'utf8')) === fs.readFileSync(path.join(dir, f), 'utf8'));
const L = await import(path.join(dir, 'three.module.js')), ka = Object.keys(THREE), kb = Object.keys(L);
check('it offers the same things, and the same shaders', ka.length === kb.length && ka.every((k, i) => k === kb[i]) && Object.keys(THREE.ShaderChunk).every(k => THREE.ShaderChunk[k] === L.ShaderChunk[k]), `${kb.length} of them`);
const tricky = 'const a = 1 / 2; // half\nconst r = /[/*]\\/\\/x/g, s = "// not", t = `a // ${ { b: `/* in */ ${1/* gone */+2}` }.b } */ b`; /* gone\n too */ let q = a\n  * r;\n';
check('strings, templates and patterns are left alone', slim(tricky) === 'const a = 1 / 2;\nconst r = /[/*]\\/\\/x/g, s = "// not", t = `a // ${ { b: `/* in */ ${1 +2}` }.b } */ b`;\n let q = a\n* r;\n');
console.log(fails ? `${fails} checks FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
