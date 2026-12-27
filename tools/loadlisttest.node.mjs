// The joined files a player's page starts (game/, tools/join.mjs): are they made from the sources as they are now, whole, and all there? The list of the sources for a page that starts those
// (src/sources.js, tools/preload.mjs) against what the game really asks for; and the library in lib/ against the original it was made from.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { scripts, listed, shapeFiles, smallJets, addresses, sources } from './preload.mjs';
import { madeFrom, joinedOf, sumOf } from './join.mjs';
import { slim } from './slimthree.mjs';
const root = path.resolve(import.meta.dirname, '..'); let fails = 0;
const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const need = scripts(), have = listed(), missing = need.filter(f => !have.includes(f)), extra = have.filter(f => !need.includes(f));
check('every script on the list exists', have.every(f => fs.existsSync(path.join(root, f))), have.filter(f => !fs.existsSync(path.join(root, f))).join(' '));
// (a new script that is not on the list still loads, a little later: that is said, and is a failure only when it is many)
if (missing.length || extra.length) console.log(`note: run node tools/preload.mjs (not on the list: ${missing.join(' ') || 'none'}; no longer needed: ${extra.join(' ') || 'none'})`);
check('the list is up to date, or nearly', missing.length + extra.length <= 8, `${have.length} scripts`);
check('the parked aircraft without their long numbers are those of base-yard-jets.js (tools/preload.mjs writes them)', fs.readFileSync(path.join(root, 'src/base-yard-small.js'), 'utf8') === await smallJets());
{ const own = shapeFiles(need); check('no aircraft\'s own shape is fetched at the start', !need.some(f => own.includes(f)), `${own.length} files, as they are wanted`); }
{ const map = sources().imports, now = addresses(), old = Object.keys(now).filter(k => map[k] !== now[k]), gone = Object.keys(map).filter(k => k.startsWith('./src/') && !now[k]);
  if (old.length || gone.length) console.log(`note: run node tools/preload.mjs (${old.length} scripts have changed since their addresses were written, ${gone.length} are gone)`); }
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
{ // what the player gets. On a bot's own branch (r21-land) they are allowed to be behind: the lead joins them once, after the last merge
  const J = joinedOf(html), list = JSON.parse(fs.readFileSync(path.join(root, 'game/list.json'), 'utf8')), files = fs.readdirSync(path.join(root, 'game')).filter(f => f !== 'list.json');
  let branch = ''; try { branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { /* no git here */ }
  const fresh = !!J && J.from === madeFrom() && list.from === J.from;
  if (!fresh && /^r\d+-/.test(branch)) console.log(`note: game/ is made from older sources${J ? ', and the page still starts it: run node tools/preload.mjs' : ' and not started'} (the lead runs node tools/preload.mjs join after merging)`);
  else check('the joined files are made from the sources as they are now (else: node tools/preload.mjs join)', fresh, `${J?.files.length} files`);
  if (J) {
  check('every joined file the page names is there, and is what it was made as', !!J && J.files.length === Object.keys(list.now).length && J.files.every(([n]) => list.now[n] && files.includes(n) && sumOf(fs.readFileSync(path.join(root, 'game', n), 'utf8')) === list.now[n]));
  check('the ones the live version may still ask for too, and nothing else is in the folder', Object.entries(list.before).every(([n, sum]) => files.includes(n) && sumOf(fs.readFileSync(path.join(root, 'game', n), 'utf8')) === sum) && files.every(f => list.now[f] || list.before[f]), `${Object.keys(list.before).length} files`);
  // (each file asks only for files of its own version, and the page knows them all)
  const asks = J.files.flatMap(([n]) => [...fs.readFileSync(path.join(root, 'game', n), 'utf8').matchAll(/(?:from|import|import\()\s*"\.\/([\w.-]+-[A-Z0-9]{8}\.js)"/g)].map(m => m[1])), names = new Set(J.files.map(f => f[0]));
  check('they ask for one another only, and for no script by a bare name', asks.length > 40 && asks.every(n => names.has(n)) && J.files.every(([n]) => !/(?:from|import|import\()\s*"(?:three|\.\.?\/src)/.test(fs.readFileSync(path.join(root, 'game', n), 'utf8'))), `${asks.length} times`);
  check('few of them at the start, and every aircraft and what comes later has its name', J.files.filter(f => f[2]).length <= 14 && J.files.some(f => f[2] === 1 && f[0] === J.main) && [...shapeFiles(need)].filter(f => /^src\/aircraft\/[a-z]+\d+\.js$/.test(f)).every(f => names.has(J.at[f.slice(4)])), `${J.files.filter(f => f[2]).length}, ${J.files.reduce((a, f) => a + (f[2] ? f[1] : 0), 0)} KB; before the game begins ${J.files.reduce((a, f) => a + (f[2] === 1 ? f[1] : 0), 0)} KB`);
  }
  check('the page decides before any script is asked for', html.indexOf('window.__joined = ') < html.indexOf('src/sources.js') && html.indexOf('src/sources.js') < html.indexOf('<style>') && !/<link rel="modulepreload"/.test(html.replace(/`[^`]*`/g, ''))); }
const three = sources().imports.three;
const dir = path.join(root, path.dirname(three)), from = path.join(root, 'node_modules/three/build');
check('the library is the version the checks run on', dir.endsWith('three-' + JSON.parse(fs.readFileSync(path.join(root, 'node_modules/three/package.json'))).version));
for (const f of ['three.module.js', 'three.core.js']) check(`${f} is the original without its comments`, slim(fs.readFileSync(path.join(from, f), 'utf8')) === fs.readFileSync(path.join(dir, f), 'utf8'));
const L = await import(path.join(dir, 'three.module.js')), ka = Object.keys(THREE), kb = Object.keys(L);
check('it offers the same things, and the same shaders', ka.length === kb.length && ka.every((k, i) => k === kb[i]) && Object.keys(THREE.ShaderChunk).every(k => THREE.ShaderChunk[k] === L.ShaderChunk[k]), `${kb.length} of them`);
const tricky = 'const a = 1 / 2; // half\nconst r = /[/*]\\/\\/x/g, s = "// not", t = `a // ${ { b: `/* in */ ${1/* gone */+2}` }.b } */ b`; /* gone\n too */ let q = a\n  * r;\n';
check('strings, templates and patterns are left alone', slim(tricky) === 'const a = 1 / 2;\nconst r = /[/*]\\/\\/x/g, s = "// not", t = `a // ${ { b: `/* in */ ${1 +2}` }.b } */ b`;\n let q = a\n* r;\n');
console.log(fails ? `${fails} checks FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
