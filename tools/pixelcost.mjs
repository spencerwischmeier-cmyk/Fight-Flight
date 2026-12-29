// What does each shader cost a point of the picture, today and with your change? Counts it for real, by running it: looks at a picture (texture reads) and sums (single numbers
// multiplied, added, compared; a root or a division is four), as the branches and loops really went, in the machine's own software OpenGL. No browser, no queue, half a minute.
//   node tools/pixelcost.mjs [root=<your worktree>] [views=fight,noon,low,field,sea,dusksea,storm,clouds] [only=<part of a name>] [with=start (what it was when round 15 began), or another copy of the game] [json=<file>]
// The columns: `share` how much of the picture it colours (1.00: all of it; more where it lies over itself), `looks` and `sums` for each point it colours, `worst` the sums of its dearest
// points, `of the picture` its looks and sums spread over the whole picture: that column is what a frame pays, and it is what must not grow.
// The last pass is counted with its tone table (src/tone-table.js), as the game draws it; SUMS=1 counts it without.
// `most` is the shader with every branch taken. The clouds are counted per point of THEIR picture, a ninth or a sixteenth of the points: divide.
//   node tools/pixelcost.mjs [root=...] views=field hot=Harrow     where in that shader it really goes: its statements by what they cost over all the points of this view (a look counted as 30 sums)
//   node tools/pixelcost.mjs [root=...] views=clouds hot=clouds    the same of the clouds' march
//   node tools/pixelcost.mjs [root=...] dear=FINAL_FRAG [from=src/shaders.js]     the dearest statements of one shader, each once (a function is listed once, however often it is called)
//   node tools/pixelcost.mjs file=<shader.frag> ...     only `most`, for any finished fragment shader (tools/jetglsltest.node.mjs leaves the aircraft's in shots/jetglsl)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { counted, preprocess } from './glslcount.mjs';
import { LADDER } from '../src/governor.js';
import { cutTable } from '../src/tone-table.js';
const me = import.meta.filename, here = import.meta.dirname;

// a whole fragment shader, made to put out what it cost: sums, looks, looks in 3D pictures, and 1
// (`only`: three statements' numbers. Then it puts out what each of the three cost, a look counted as 30 sums, instead of the three kinds)
function countingShader(text, only = null) {
  const { heads, text: t } = preprocess(text), r = counted(t, { cost: (s, l, d, i) => (only ? (only.includes(i) ? `_k[${only.indexOf(i)}] += ${s + 30 * (l + d)}.0;` : '') : `_c += vec3(${s}.0, ${l}.0, ${d}.0);`) });
  let s = r.text, outName = null;
  s = s.replace(/^(layout[^;{]*?)?\bout ((?:highp|mediump|lowp) )?(vec4|vec3|float) (\w+) ;$/gm, (l, lay, _, ty, name) => { if (/location = [1-9]/.test(lay ?? '')) return `${ty} ${name} ;`; outName = name; return `${ty} ${name} ;`; });
  s = s.replace(/\bvoid main \( (?:void )?\)/, 'void _main()');
  if (only) {          // (thirty-one statements at a time, in eight pictures; the thirty-second number is 1)
    const outs = Array.from({ length: 8 }, (_, i) => `layout(location = ${i}) out highp vec4 _o${i};`).join(' ');
    return { text: `${heads.join('\n')}\n${s.search(/^precision/m) >= 0 ? '' : 'precision highp float; precision highp int; precision highp sampler3D;\n'}precision highp float;\n${outs}\nhighp float _k[32];\n${s}\nvoid main() { for (int i = 0; i < 32; i++) _k[i] = 0.0; _main(); _k[31] = 1.0; ${Array.from({ length: 8 }, (_, i) => `_o${i} = vec4(_k[${i * 4}], _k[${i * 4 + 1}], _k[${i * 4 + 2}], _k[${i * 4 + 3}]);`).join(' ')} }\n`, most: r.most, unknown: r.unknown, list: r.list };
  }
  const early = s.search(/^precision/m) >= 0 ? '' : 'precision highp float; precision highp int; precision highp sampler3D;\n', at = heads.join('\n') + '\n';
  return { text: `${at}${early}precision highp float;\nlayout(location = 0) out highp vec4 _out; highp vec3 _c;\n${s}\nvoid main() { _c = vec3(0.0); _main(); _out = vec4(_c, 1.0); }\n`, most: r.most, unknown: r.unknown, list: r.list };
}
if (process.argv[2] === '--write') {
  const all = JSON.parse(fs.readFileSync(0, 'utf8')).map(t => { try { return countingShader((process.env.SUMS ? null : cutTable(t))?.frag ?? t); } catch (e) { return { error: String(e.message).slice(0, 300) }; } });
  fs.writeSync(1, JSON.stringify(all)); process.exit(0);
}

if (process.argv[2] === '--hot') {          // every statement of one shader, thirty-one at a time (round 29: it was three, and took minutes and gigabytes)
  const t0 = fs.readFileSync(0, 'utf8'), t = (/smoothEdges/.test(t0) && !process.env.SUMS ? cutTable(t0)?.frag : null) ?? t0, { list } = countingShader(t), order = list.map((l, i) => [l.sums + 30 * l.looks, i]).sort((a, b) => b[0] - a[0]).slice(0, +(process.env.HOT_N ?? 900)).map(x => x[1]), out = [];
  for (let i = 0; i < order.length; i += 31) out.push({ only: order.slice(i, i + 31), text: countingShader(t, order.slice(i, i + 31)).text });
  fs.writeSync(1, JSON.stringify({ list: list.map(l => ({ in: l.in, sums: l.sums, looks: l.looks, text: l.text.slice(0, 230) })), out })); process.exit(0);
}
const arg = {}; const files = [];
for (const a of process.argv.slice(2)) { const m = /^(\w+)=(.*)$/.exec(a); if (m?.[1] === 'file') files.push(m[2]); else if (m) arg[m[1]] = m[2]; else files.push(a); }
if (files.length) {
  for (const f of files) try { const r = counted(preprocess(fs.readFileSync(f, 'utf8')).text, { cost: () => '' }); console.log(`${path.basename(f).padEnd(34)} most: ${String(Math.round(r.most[0])).padStart(6)} sums, ${r.most[1]} looks${r.most[2] ? `, ${r.most[2]} in 3D or round the sky` : ''}${r.unknown.length ? '   (not known: ' + r.unknown.join(' ') + ')' : ''}`); } catch (e) { console.log(f, e.message); }
  process.exit(0);
}

if (arg.dear) {
  const m = await import(path.resolve(arg.root ?? path.resolve(here, '..'), arg.from ?? 'src/shaders.js')), r = counted(preprocess(m[arg.dear]).text, { cost: () => '' });
  console.log(`${arg.dear}, every branch taken: ${Math.round(r.most[0])} sums, ${r.most[1] + r.most[2]} looks`);
  for (const l of r.list.sort((a, b) => b.sums + b.looks * 30 - a.sums - a.looks * 30).slice(0, +(arg.n ?? 24))) console.log(`${String(l.sums).padStart(5)} sums ${String(l.looks).padStart(3)} looks  ${l.in}: ${l.text.slice(0, 190)}`);
  process.exit(0);
}

// where the player looks: over the islands in a fight, an island in one look at noon, low over a town and its fields, on the runway, low over the sea
const BLAST = "C.ground = null; for (const e of C.enemies) e.alive = false; for (const p of C.parts) p.alive = false; C.explode(new THREE.Vector3(25600, 1500, 38400), 1.05);", AFTER = "C.laid = 99; for (let i = 0; i < 48; i++) { C.now += 1 / 60; C._particles(1 / 60); } C.prepare(cam);";
const BATTLE = "const V = (x, y, z) => cam.position.clone().set(25600 + x, 1500 + y, 38700 + z); C.laid = 99; const M = [0, 1, 2, 3, 4].map(i => { const r = C._smoke({ shape: i % 2 ? 'long' : 'standard' }, i % 2 === 0); return { r, p: V(-160 + 80 * i, -30 + 14 * i, -40 - 30 * i), d: V(0, 0, 0).set(0.3 - 0.16 * i, 0.10 - 0.04 * i, -1).normalize() }; }); for (let i = 0; i < 100; i++) { if (i === 5) C.explode(V(-60, 20, -420), 1); if (i === 30) C.explode(V(150, 60, -700), 1.2); if (i === 55) C.explode(V(70, -35, -260), 1); if (i === 82) C.explode(V(-28, 6, -150), 1); if (i === 40) C._flares(V(20, 10, -60), V(0, 0, 0).set(0, 0, -200), 6); C.now += 1 / 60; for (const m of M) { m.p.addScaledVector(m.d, 7); C.ribbons.feed(m.r, m.p, C.now, 0.05, 2); } C._particles(1 / 60); } C.prepare(cam);";
const VIEWS = {
  fight: { sky: 'dusk', at: [25600, 900, 38400], heading: 20, pitch: -8 },
  noon: { sky: 'noon', at: [30500, 1300, 33500], heading: 48, pitch: -10 },
  field: { sky: 'noon', field: [-250, 2.1, 27], to: [-120, 1, 6], fov: 45, run: 900 },
  low: { sky: 'noon', at: [34800, 0, 31600], above: 130, heading: 20, pitch: -6, run: 200 },
  sea: { sky: 'noon', at: [30000, 30, 60000], heading: 40, pitch: -4 },
  // low over act 1's hills and shores, and Hoarfell: the snow, a slope half snow half stone, Candle Bay, all of it from high up (NORTH, round 38)
  coast: { sky: 'noon', at: [31951, 110, 26812], heading: 105, pitch: -4 }, heath: { sky: 'noon', at: [39100, 0, 28200], above: 60, heading: 270, pitch: -5 }, slab: { sky: 'noon', at: [26126, 0, 13350], above: 70, heading: 300, pitch: -4 },
  nsnow: { sky: 'noon', at: [57641, 0, 9838], above: 32, heading: 20, pitch: -4 }, nedge: { sky: 'noon', at: [57285, 0, 11143], above: 120, heading: 70, pitch: -4 }, nbay: { sky: 'noon', at: [58191, 62, 12641], heading: 155, pitch: -12 }, nhigh: { sky: 'noon', at: [56465, 2300, 15714], heading: 35, pitch: -16 },
  dusksea: { sky: 'dusk', at: [30000, 30, 60000], heading: 20, pitch: -4 },
  // a kill seen from 300 m, the fire at its widest; and from 90 m, the most a burst can fill (round 21)
  burst: { sky: 'noon', at: [25600, 1500, 38700], heading: 0, with: './shipsin.mjs', fight: 1, photos: 0, worn: 0, does: BLAST, then: AFTER },
  burstnear: { sky: 'noon', at: [25600, 1500, 38500], heading: 0, with: './shipsin.mjs', fight: 1, photos: 0, worn: 0, does: BLAST, then: AFTER },
  // a big fight's worst moment (round 30): four hit within a second and a half, 150 to 700 m ahead, six flares falling through it, five missiles' smoke across it
  battle: { sky: 'noon', at: [25600, 1500, 38700], heading: 0, with: './shipsin.mjs', fight: 1, photos: 0, worn: 0, does: "let q9 = 7; Math.random = () => (q9 = (q9 * 16807) % 2147483647) / 2147483647; C.ground = null; for (const e of C.enemies) e.alive = false; for (const p of C.parts) p.alive = false;", then: BATTLE },
  // (nothing but sky: what does a point of it cost?)
  sky: { sky: 'noon', at: [25600, 1500, 38400], heading: 48, pitch: 38 }, skynight: { sky: 'night', at: [25600, 1500, 38400], heading: 20, pitch: 38 }, skydawn: { sky: 'dawn', at: [25600, 1500, 38400], heading: 200, pitch: 30 }, skydusk: { sky: 'dusk', at: [25600, 1500, 38400], heading: 20, pitch: 34 },
  storm: { sky: 'storm', at: [25600, 400, 38400], heading: 20, pitch: -8 },
  // on the ship: from behind who stands on the catapult, and the whole deck on the way in (round 29; tools/deckview.mjs draws them)
  deck: { viewer: 'deckview.mjs', sky: 'noon', at: [3, 24, -10], look: [9, 20, -60], fov: 50, stand: 1 },
  trap: { viewer: 'deckview.mjs', sky: 'noon', at: [0, 60, 170], look: [0, 19, 60], fov: 45 },
};
const RUNG = LADDER[+(process.env.RUNG ?? 2)];      // (the step of src/governor.js a phone starts at; RUNG=0 to 8 for another)
const CLOUDS = { 'clouds, among them': { sky: 'dusk', pos: [25600, 1500, 38400], hdg: 20, inside: 0.3, frames: 2, q: RUNG }, 'clouds, from below': { sky: 'noon', pos: [25600, 500, 38400], hdg: 20, pitch: 6, frames: 2, q: RUNG } };
const want = (arg.views ?? 'fight,noon,low,field,sea,clouds').split(',');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelcost-')), bin = path.join(tmp, 'bin'); fs.mkdirSync(bin);
if (!process.env.KEEP) process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
const which = n => spawnSync('sh', ['-c', 'command -v ' + n], { encoding: 'utf8' }).stdout.trim();
// (tools/sceneryview.mjs hands its scene to sceneryview.py through python3: while this runs, that one call comes here instead. So any copy's own viewer, with its own new things, is what is counted)
fs.writeFileSync(path.join(bin, 'python3'), `#!/bin/sh\ncase "$1" in *sceneryview.py) exec ${which('python3')} ${path.join(here, 'pixelcost.py')} "$2" "$1" ${me};; esac\nexec ${which('python3')} "$@"\n`, { mode: 0o755 });
fs.writeFileSync(path.join(bin, 'clang++'), `#!/bin/sh\nexec ${which('clang++')} -include ${path.join(tmp, 'count.h')} "$@"\n`, { mode: 0o755 });
const env = { ...process.env, ...(arg.hot ? { HOT: arg.hot } : {}), PATH: bin + ':' + process.env.PATH };

async function count(root) {
  root = path.resolve(root); const all = {};
  const names = want.filter(n => VIEWS[n]), views = names.map(n => ({ ...VIEWS[n] }));
  // (each view in a run of its own: what one leaves behind, the time and the field built, would change the next)
  for (const [i, v] of views.entries()) {
    const r = spawnSync('node', [path.join(root, 'tools', v.viewer ?? 'sceneryview.mjs'), path.join(tmp, 'x.png'), JSON.stringify([v])], { encoding: 'utf8', env, cwd: root, maxBuffer: 1 << 26 });
    const got = r.stdout.split('\n').filter(l => l.startsWith('PIXELS ')).map(l => JSON.parse(l.slice(7)))[0];
    if (!got) { console.log(`(${names[i]} not counted)`, (r.stdout + r.stderr).slice(-1500)); continue; }
    for (const l of r.stdout.split('\n')) if (l.startsWith('HOT ')) console.log(l.slice(4).replace('view 0', names[i]));
    all[names[i]] = { all: got.all, rows: got.rows };
  }
  if (want.includes('clouds')) {
    // tools/skysoft.mjs takes any copy of shaders.js: it gets one whose passes count themselves
    const S = await import(path.join(root, 'src/shaders.js') + '?' + Date.now()), over = [], tag = { CLOUDS_FRAG: 'the clouds', BACKGROUND_FRAG: 'sky and sea (under clouds)', CLOUD_ACCUM_FRAG: 'clouds blended' };
    let head = '#include <cstdio>\nstruct Cost_ { const char *n; double s = 0, l = 0, d = 0, c = 0, at[1200] = {}; Cost_(const char *q) : n(q) {} ~Cost_() { if (c > 0) { printf("COST %s|%g|%g|%g|%g\\n", n, c, s, l, d); for (int i = 0; i < 1200; i++) if (at[i] > 0) printf("AT %s|%d|%g\\n", n, i, at[i] / c); } } };\n';
    const most = {}, lists = {};
    for (const [k, name] of Object.entries(tag)) {
      const q = counted(preprocess(S[k]).text, { cost: (s, l, d, i) => `COST_${k}(${s}, ${l}, ${d}, ${i});` }); most[name] = q.most; lists[name] = q.list;
      over.push(`export const ${k} = ${JSON.stringify(q.text.replace(/\blayout \(/g, 'layout(').replace(/\bvoid main \( (?:void )?\) \{/, `void main() { ONCE_${k};`))};`);
      head += `static Cost_ C_${k}("${name}");\n#define COST_${k}(a, b, c_, i_) (C_${k}.s += a, C_${k}.l += b, C_${k}.d += c_, C_${k}.at[i_] += a + 30 * (b + c_))\n#define ONCE_${k} (C_${k}.c += 1)\n`;
    }
    fs.writeFileSync(path.join(tmp, 'count.h'), head); const copy = path.join(root, `src/shaders-counted-${process.pid}.js`);
    try {
      fs.writeFileSync(copy, `export * from './shaders.js';\n${over.join('\n')}\n`);
      for (const [name, v] of Object.entries(CLOUDS)) {
        const r = spawnSync('node', [path.join(root, 'tools/skysoft.mjs'), JSON.stringify([{ ...v, w: 422, h: 195, out: path.join(tmp, 'c.png') }]), copy], { encoding: 'utf8', env, cwd: root, maxBuffer: 1 << 26 }), rows = {};
        for (const m of r.stdout.matchAll(/^COST (.*?)\|(.*?)\|(.*?)\|(.*?)\|(.*)$/gm)) rows[m[1]] = { points: +m[2], sums: +m[3], looks: +m[4], looks3: +m[5], worst: 0, draws: 1, most: most[m[1]] };
        // (hot=clouds: the statements of the march by what they cost a cloud point, a look counted as 30 sums)
        if (arg.hot && 'the clouds'.includes(arg.hot)) { console.log(`${name}: the dearest statements, a cloud point`); for (const [, i, c] of [...r.stdout.matchAll(/^AT the clouds\|(\d+)\|(.*)$/gm)].sort((a, b) => b[2] - a[2]).slice(0, +(arg.n ?? 40))) { const l = lists['the clouds'][i]; console.log(`${(+c).toFixed(0).padStart(6)}  of ${String(l.sums).padStart(4)} sums ${l.looks} looks  ${l.in}: ${l.text.slice(0, 200)}`); } }
        if (!Object.keys(rows).length) console.log(name, r.status, r.signal, (r.stdout + r.stderr).slice(-900)); all[name] = { all: 0, rows };
      }
    } finally { if (!process.env.KEEP) fs.rmSync(copy, { force: true }); }
  }
  return all;
}
const A = await count(arg.root ?? path.resolve(here, '..')), START = path.join(here, 'pixelcost-start.json');
if (arg.with === 'start') arg.with = START;
const B = arg.with ? (arg.with.endsWith('.json') ? JSON.parse(fs.readFileSync(arg.with, 'utf8')) : await count(arg.with)) : null;
if (arg.json) fs.writeFileSync(arg.json, JSON.stringify(A));
// (an island drawn in pieces, "Harrow 16", "Harrow far parts", counts as one)
for (const set of [A, B ?? {}]) for (const v of Object.values(set)) {
  const by = {}; for (const [n, r] of Object.entries(v.rows)) { const k = n.replace(/ (\d+|far parts)$/, ''), q = by[k]; if (!q || r.error || q.error) by[k] = { ...r }; else { for (const x of ['points', 'sums', 'looks', 'looks3', 'draws']) q[x] += r[x]; q.worst = Math.max(q.worst, r.worst); } } v.rows = by;
}
const f = (x, w, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '').padStart(w);
for (const [view, a] of Object.entries(A)) {
  const b = B?.[view]; let L = 0, M = 0, L2 = 0, M2 = 0;
  console.log(`\n${view.padEnd(30)} share   looks    sums   worst | of the picture: looks    sums${b ? '  | before: looks    sums' : ''}`);
  if (b?.all) for (const q of Object.values(b.rows)) if (!q.error) { L2 += (q.looks + q.looks3) / b.all; M2 += q.sums / b.all; }
  const rows = Object.entries(a.rows).sort((x, y) => (y[1].sums ?? 0) - (x[1].sums ?? 0));
  for (const [n, r] of rows) {
    if (r.error) { console.log(`  ${n}: not counted (${r.error})`); continue; }
    const all = a.all || r.points, l = r.looks + r.looks3, q = b?.rows?.[n], qa = b?.all || q?.points; L += l / all; M += r.sums / all;
    if (arg.only && !n.includes(arg.only) || (!arg.only && r.sums / all < 1)) continue;
    console.log(`  ${n.slice(0, 28).padEnd(28)}${f(r.points / all, 6, 2)}${f(l / r.points, 8)}${f(r.sums / r.points, 8, 0)}${f(r.worst || NaN, 8, 0)} |${f(l / all, 22, 2)}${f(r.sums / all, 8, 0)}${q && !q.error ? `  |${f((q.looks + q.looks3) / qa, 15, 2)}${f(q.sums / qa, 8, 0)}` : b ? '  | new' : ''}   most: ${Math.round(r.most?.[0])} sums, ${(r.most?.[1] ?? 0) + (r.most?.[2] ?? 0)} looks`);
  }
  if (a.all) console.log(`  ${'all of it'.padEnd(58)} |${f(L, 22, 2)}${f(M, 8, 0)}${b ? `  |${f(L2, 15, 2)}${f(M2, 8, 0)}` : ''}`);
}
