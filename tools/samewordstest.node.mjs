// Does the chip end up told the very same with fewer words (src/few-words.js, src/one-list.js)? The real game in Node; what three.js says is written down above the layer and what comes to the chip below it, and at every
// draw the two are held against each other: every number of the shader in use, which picture each of its samplers finds, the switches, the blending, what is drawn into, and the lists sent again.
//   node --expose-gc tools/samewordstest.node.mjs [frames a scene, 150] [all: the ship and every mission too]
import { openPage, startGame, frame, chip, asked } from './wholepage.mjs';
const N = +(process.argv[2] ?? 150), { MISSIONS } = await import('../src/mission-data.js'); console.warn = () => {}; const errors = []; console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 200));
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
const F = Math.fround, bad = new Map(); let draws = 0, calls = [0, 0], held = 0; const wrong = (w, d) => { if (!bad.has(w)) bad.set(w, d); };
// one side's record of the chip
const side = () => ({ p: null, u: new Map(), unit: 0, t: {}, caps: {}, mask: null, cut: null, view: null, blend: null, eq: null, face: null, fb: null, func: null, col: null, vao: null, buf: null, data: new Map() });
const A = side(), B = side(), nameOf = new Map(), noted = new WeakMap(), GL = chip;      // (nameOf: a place -> [shader, name])
const VALUE = /^uniform(Matrix)?[1-4]?[fi]?v?/, note = (S, k, a) => {
  if (/^uniform[1-4]|^uniformM/.test(k)) { const l = a[0]; if (!l) return; let m = S.u.get(S.p); if (!m) S.u.set(S.p, m = new Map()); const v = a.slice(/Matrix/.test(k) ? 2 : 1), flat = v[0]?.length !== undefined ? (v.length > 2 ? Array.from(v[0]).slice(v[1], v[1] + v[2]) : Array.from(v[0])) : v, nm = nameOf.get(l)?.[1] ?? l.name, was = m.get(nm); if (was && was.length > flat.length) flat.forEach((x, i) => { was[i] = F(x); }); else m.set(nm, flat.map(F)); return; }
  if (k === 'useProgram') S.p = a[0]; else if (k === 'activeTexture') S.unit = a[0] - GL.TEXTURE0; else if (k === 'bindTexture') (S.t[S.unit] ??= {})[a[0]] = a[1]; else if (k === 'enable') S.caps[a[0]] = true; else if (k === 'disable') S.caps[a[0]] = false; else if (k === 'depthMask') S.mask = a[0]; else if (k === 'depthFunc') S.func = a[0]; else if (k === 'colorMask') S.col = a.join();
  else if (k === 'scissor') S.cut = a.join(); else if (k === 'viewport') S.view = a.join(); else if (/^blendFunc/.test(k)) S.blend = a.join(); else if (/^blendEq/.test(k)) S.eq = a.join(); else if (k === 'frontFace') S.face = a[0]; else if (k === 'bindFramebuffer') S.fb = a[1]; else if (k === 'bindVertexArray') S.vao = a[0]; else if (k === 'bindBuffer' && a[0] === GL.ARRAY_BUFFER) S.buf = a[1];
  else if (k === 'deleteTexture') { for (const u of Object.values(S.t)) for (const w in u) if (u[w] === a[0]) u[w] = null; } else if (k === 'deleteBuffer') { S.data.delete(a[0]); if (S.buf === a[0]) S.buf = null; }
  else if (k === 'bufferData' && a[0] === GL.ARRAY_BUFFER) { if (ArrayBuffer.isView(a[1]) && a[1].length <= 4096) S.data.set(S.buf, Array.from(a[1])); else S.data.delete(S.buf); } else if (k === 'bufferSubData' && a[0] === GL.ARRAY_BUFFER) { const o = S.data.get(S.buf); if (o) { const [, to, d, from = 0, n] = a, len = n || d.length - from, at = to / d.BYTES_PER_ELEMENT; for (let i = 0; i < len; i++) o[at + i] = d[from + i]; } }
};
const ALL = ['useProgram', 'activeTexture', 'bindTexture', 'enable', 'disable', 'depthMask', 'depthFunc', 'colorMask', 'scissor', 'viewport', 'blendFunc', 'blendFuncSeparate', 'blendEquation', 'blendEquationSeparate', 'frontFace', 'bindFramebuffer', 'bindVertexArray', 'bindBuffer', 'deleteTexture', 'deleteBuffer', 'bufferData', 'bufferSubData', 'uniform1i', 'uniform1iv', ...[1, 2, 3, 4].flatMap(n => [`uniform${n}f`, `uniform${n}fv`]), 'uniformMatrix2fv', 'uniformMatrix3fv', 'uniformMatrix4fv'];
const { special } = asked; if (!special) { console.log('FAIL the stand-in does not show its own calls'); process.exit(1); }
for (const k of ALL) { const f = special[k]; special[k] = (...a) => { calls[1]++; note(B, k, a); return f?.(...a); }; }
const samplers = new Map();                   // shader -> its samplers' names and sorts
const SORTS = new Map([[0x8b5e, 'TEXTURE_2D'], [0x8b5f, 'TEXTURE_3D'], [0x8b60, 'TEXTURE_CUBE_MAP'], [0x8b62, 'TEXTURE_2D']]);
function above(r) {                           // (put on as soon as the game has made its renderer and laid its own over the chip)
  const S = r.state, over = (o, k, f) => { const was = o[k].bind(o); o[k] = (...a) => { calls[0]++; f(...a); return was(...a); }; };
  for (const k of ALL) if (!/exture/.test(k) || k === 'deleteTexture') { const was = GL[k]; over({ get [k]() { return was; }, set [k](v) { GL[k] = v; } }, k, (...a) => note(A, k, a)); }
  const place = GL.getUniformLocation; GL.getUniformLocation = (p, n) => { const l = place(p, n); if (l && typeof l === 'object') nameOf.set(l, [p, n]); return l; };
  const named = GL.getActiveUniform; GL.getActiveUniform = (p, i) => { const q = named(p, i); if (q && SORTS.has(q.type)) { let m = samplers.get(p); if (!m) samplers.set(p, m = new Map()); m.set(q.name, SORTS.get(q.type)); } return q; };
  // (three.js's slots, as its own record would have had them)
  let slot = 0; over(S, 'activeTexture', s => { slot = s === undefined ? 15 : s - GL.TEXTURE0; }); over(S, 'bindTexture', (type, t, s) => { if (s !== undefined) slot = s - GL.TEXTURE0; (A.t[slot] ??= {})[type] = t ?? 'nothing'; });
  // the check itself stands under every draw
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = special[k]; special[k] = (...a) => { check(r); return f(...a); }; }
}
function check(r) {
  draws++; const p = B.p; if (A.p !== p) { wrong('another shader', ''); return; } const mine = A.u.get(p), its = B.u.get(p), box = its?.get('uList[0]'), name = asked.of.get(p)?.name ?? '?';
  for (const [n, v] of mine ?? []) {
    const sort = samplers.get(p)?.get(n);
    if (sort) { const want = A.t[v[0]]?.[GL[sort]], unit = its?.get(n)?.[0], has = B.t[unit]?.[GL[sort]]; if (want === undefined) continue; if (want === 'nothing' ? !has : want !== has) wrong(`picture ${n}`, `${name}: slot ${v[0]} for three.js, ${unit} on the chip`); held++; continue; }
    const at = spotOf(r, p, n), got = at ? at.map(i => box?.[i]) : its?.get(n); if (!got) { if (v.some(x => x)) wrong(`number ${n} never came`, name); continue; } held++; for (let i = 0; i < v.length; i++) if (!Object.is(F(got[i] ?? 0) + 0, v[i] + 0)) { wrong(`number ${n}`, `${name}: ${v.slice(0, 4)} said, ${got.slice(0, 4)} there`); break; }
  }
  for (const [id, on] of Object.entries(A.caps)) if (!!B.caps[id] !== on) wrong('a switch', id); if (A.mask !== null && A.mask !== B.mask) wrong('depth written or not', name); if (A.caps[GL.SCISSOR_TEST] && A.cut !== B.cut) wrong('the cut', ''); for (const k of ['view', 'blend', 'eq', 'face', 'fb', 'vao', 'func', 'col']) if (A[k] !== null && A[k] !== B[k]) wrong(k, `${name}: ${A[k]} / ${B[k]}`);
}
const LONG = { 0x1406: [0], 0x8b50: [0, 1], 0x8b51: [0, 1, 2], 0x8b52: [0, 1, 2, 3], 0x8b5b: [0, 1, 2, 4, 5, 6, 8, 9, 10], 0x8b5c: Array.from({ length: 16 }, (_, i) => i) }, spots = new Map();
function spotOf(r, p, n) { let m = spots.get(p); if (!m) spots.set(p, m = new Map()); if (m.has(n)) return m.get(n); let at = null; for (const [l, [q, w]] of nameOf) if (q === p && w === n && typeof l.at === 'number') { let sort = null; const k = GL.getProgramParameter(p, GL.ACTIVE_UNIFORMS); for (let i = 0; i < k; i++) { const u = GL.getActiveUniform(p, i); if (u?.name === n) sort = u.type; } at = LONG[sort].map(i => l.at + i); } m.set(n, at); return at; }
const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
// (the renderer is there before the first frame: main.js hands it to `game` in the same breath)
const { game } = await import('../src/game.js'); let up = false; Object.defineProperty(game, 'words', { configurable: true, set(v) { Object.defineProperty(game, 'words', { value: v, writable: true, configurable: true }); if (v && !up) { up = true; above(v.renderer); } } });
await startGame(); await run(3000, () => doc.body.classList.contains('ready')); await run(600, () => g()?.warm); const scene = async (n, f, most = N) => { const d = draws; await f(); await run(most); console.log(`${n}: ${draws - d} draws held against each other, ${bad.size} kinds of difference so far`); };
await scene('title', () => {}); await scene('take-off', () => g().begin({ mode: 'free' })); await scene('air', () => g().takeoff?.skip?.()); await scene('seat', () => { g().rig.mode = 'cockpit'; }); await scene('fight', () => { g().rig.mode = 'chase'; const c = g().combat; c.spawnFriends?.(2, {}); c.fireMissile(); c.fireSpecial?.(); const e = c.enemies.find(e => e.alive); if (e) c._hitEnemy(e, 99999); });
await scene('the phone turned', () => { const w = globalThis.innerWidth; globalThis.innerWidth = globalThis.innerHeight; globalThis.innerHeight = w; globalThis.dispatchEvent(new Event('resize')); }); await scene('and a coarser picture', () => { g().world.setQuality?.('smooth'); }); await scene('and back', () => { g().world.setQuality?.('best'); });
await scene('storm', () => g().scenery.setSky('storm')); await scene('night', () => g().scenery.setSky('night')); await scene('hangar', () => { g().end(); g().hangar.open?.({ snap: true }); }, N * 2); await scene('a mission', () => { g().hangar.close?.({ snap: true }); g().missions.start(MISSIONS[0].id); }, N * 2);
if (process.argv.includes('all')) { await scene('the ship', () => { g().missions.leave?.(); g().end(); doc.querySelector('[data-takeoff="2"]')?.click?.(); g().begin({ mode: 'free' }); }, N * 2); for (const m of MISSIONS.slice(1)) await scene(m.id, () => { g().missions.leave?.(); g().end(); g().missions.start(m.id); }, N * 2); }
let lists = 0; for (const [b, o] of A.data) { const q = B.data.get(b); if (!q) continue; lists++; if (o.some((x, i) => x !== q[i])) wrong('a list of corners or places', o.length); }
const ok = (n, t, w = '') => { console.log(t ? 'PASS' : 'FAIL', n, w); if (!t) process.exitCode = 1; };
ok('the layer was there', up); ok(`at ${draws} draws the chip knew just what three.js had said (${held} numbers and pictures looked at)`, !bad.size && draws > 5000, [...bad].slice(0, 12).map(x => x.join(': ')).join('\n   ')); ok(`and ${lists} short lists are the same to the last number`, lists > 20); ok(`with fewer words: ${calls[0]} calls above, ${calls[1]} below`, calls[1] < calls[0] * 0.6); ok('nothing thrown', !errors.length, errors.slice(0, 3).join(' | '));
process.exit(process.exitCode ?? 0);
