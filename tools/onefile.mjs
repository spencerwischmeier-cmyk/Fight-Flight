// To measure with, not yet to publish with: a copy of the game whose scripts are laid together into a few (esbuild, wherever it is: ESBUILD=<path>), so that the start on a phone's network can be set beside the
// game as it is (tools/loadscripts.chrome.mjs <this copy> <the game>). What comes at once and what comes later stays as src/main.js has it: its import()s cut the pieces.
// usage: ESBUILD=<path of esbuild> node tools/onefile.mjs <new or empty folder>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), to = path.resolve(process.argv[2] ?? ''), bin = process.env.ESBUILD;
if (!process.argv[2] || !bin || (fs.existsSync(to) && fs.readdirSync(to).length)) { console.log('usage: ESBUILD=<path of esbuild> node tools/onefile.mjs <new or empty folder>'); process.exit(1); }
fs.mkdirSync(to, { recursive: true }); for (const what of ['manifest.json', 'sw.js', 'icons', 'audio', 'art']) fs.symlinkSync(path.join(root, what), path.join(to, what));
const meta = path.join(to, 'meta.json');
execFileSync(bin, ['src/main.js', '--bundle', '--splitting', '--minify', '--format=esm', '--target=safari16', '--alias:three=./lib/three-0.187.0/three.module.js', `--outdir=${path.join(to, 'game')}`, '--chunk-names=[name]-[hash]', '--legal-comments=none', `--metafile=${meta}`, '--log-level=error'], { cwd: root });      // (in a folder beside art/, as src/ is)
const out = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(meta, 'utf8')).outputs).map(([f, o]) => ['game/' + path.basename(f), o])), kb = f => Math.max(1, Math.round(zlib.gzipSync(fs.readFileSync(path.join(to, f))).length / 1024));
const list = [], add = (f, first) => { if (list.some(x => x[0] === f)) return; list.push([f, first]); for (const i of out[f].imports) if (i.kind === 'import-statement') add('game/' + path.basename(i.path), first); };
add('game/main.js', true);      // what main.js needs to begin; then what it asks for at once by import() (its own source says which: not the aircraft's shapes, not what comes behind the title)
const asked = [...fs.readFileSync(path.join(root, 'src/main.js'), 'utf8').matchAll(/import\('\.\/([^']+)'\)/g)].map(m => 'src/' + m[1]).filter(f => !/shapes\.js/.test(f));
for (const f of asked) { const k = Object.keys(out).find(k => out[k].entryPoint === f); if (k) add(k, false); }
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script type="importmap">.*?<\/script>\n?/s, '').replace(/<link rel="modulepreload"[^>]*>\n?/g, '').replace('src="src/main.js"', 'src="game/main.js"');
html = html.replace('<!-- end of preload -->', list.map(([f, first]) => `<link rel="modulepreload" href="${f}" data-kb="${kb(f)}"${first ? '' : ' fetchpriority="low"'}>\n`).join('') + '<!-- end of preload -->');
fs.writeFileSync(path.join(to, 'index.html'), html); fs.rmSync(meta);
const sum = l => l.reduce((a, [f]) => a + kb(f), 0); console.log(`${list.length} scripts at the start, ${sum(list)} KB as sent; the game begins after ${list.filter(l => l[1]).length} of them, ${sum(list.filter(l => l[1]))} KB; ${Object.keys(out).length} in all`);
