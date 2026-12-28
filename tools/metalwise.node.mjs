// What of ours would an iPhone's chip have to turn round before it can draw? The real game in Node (tools/wholepage.mjs), title, free flight and a fight, then:
//  - numbers of a shape that do not begin on a fourth byte (three bytes a corner, three halves, one byte): Metal cannot read them, WebKit makes a second copy, once for a shape that stands, in every frame for one that is sent anew;
//  - shaders with `flat` values (src/phone.js, firstCorner); the most values handed from corner to point (15 is what every WebGL 2 chip has, an iPhone 31), the most pictures (16) and the longest lists of numbers in one shader.
//   node --expose-gc tools/metalwise.node.mjs [list]
import { openPage, startGame, frame, asked } from './wholepage.mjs';
import { preprocess } from './glslcount.mjs';
const LIST = process.argv.includes('list'); console.warn = () => {}; let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const { doc } = openPage('http://localhost/index.html?nosw=1' + (process.env.Q ? '&' + process.env.Q : ''), {}); await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return; } };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(600); g().begin({ mode: 'free' }); await run(900); g().combat.fireMissile?.(); await run(200);
const top = g().jet.scene, odd = new Map(), seen = new Map(), look = f => { const done = new Set(); let t = top; while (t.parent) t = t.parent; t.traverse(o => { for (const [k, a] of Object.entries({ ...o.geometry?.attributes, ...(o.instanceMatrix ? { instanceMatrix: o.instanceMatrix } : {}), ...(o.instanceColor ? { instanceColor: o.instanceColor } : {}) })) { const d = a.data ?? a; if (!d.array || done.has(d)) continue; done.add(d); f(o, k, a, d); } }); };
let all = 0, n = 0; look((o, k, a, d) => { const b = d.array.BYTES_PER_ELEMENT, wide = (d.stride ?? a.itemSize) * b; n++; all += d.array.byteLength; seen.set(d, d.version); if (wide % 4 || (a.offset ?? 0) * b % 4) odd.set(d, `${o.name || o.parent?.name || o.type} ${k} ${a.itemSize} x ${d.array.constructor.name}, ${(d.array.byteLength / 1024).toFixed(0)} KB`); });
await run(60); const live = []; look((o, k, a, d) => { if (odd.has(d) && seen.get(d) !== d.version) live.push(odd.get(d)); });
let KB = 0; for (const d of odd.keys()) KB += d.array.byteLength / 1024; console.log(`${odd.size} of ${n} lists of numbers do not lie as Metal wants them: ${KB.toFixed(0)} KB of ${(all / 1024).toFixed(0)}, copied once`);
if (LIST) for (const s of [...odd.values()].sort((a, b) => +/(\d+) KB/.exec(b)[1] - +/(\d+) KB/.exec(a)[1]).slice(0, 40)) console.log('   ' + s);
check('none of those is sent anew while flying', !live.length, live.slice(0, 6).join('; '));
// ---- the shaders
const P = g().renderer.info.programs, W = { float: 1, vec2: 1, vec3: 1, vec4: 1, mat3: 3, mat4: 4, int: 1, uint: 1, ivec4: 1, uvec4: 1 }, rows = [];
for (const p of P) { let v = '', f = ''; try { v = preprocess(asked.src.get(p.vertexShader)).text; f = preprocess(asked.src.get(p.fragmentShader)).text; } catch { continue; }
  let vary = 0, flat = 0, pics = 0, vecs = 0; const had = new Set(); for (const m of f.matchAll(/\b(flat\s+)?(?:in|varying)\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;()]+);/g)) for (const q of m[3].split(',')) { const x = /(\w+)\s*(?:\[\s*(\d+)\s*\])?/.exec(q); if (!x || had.has(x[1]) || !(m[2] in W)) continue; had.add(x[1]); vary += W[m[2]] * +(x[2] ?? 1); if (m[1]) flat++; }
  for (const m of f.matchAll(/\buniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;]+);/g)) for (const q of m[2].split(',')) { const x = /(\w+)\s*(?:\[\s*(\d+)\s*\])?/.exec(q), k = +(x?.[2] ?? 1); if ((f.match(new RegExp('\\b' + x[1] + '\\b', 'g'))?.length ?? 0) < 2) continue; if (/sampler/i.test(m[1])) pics += k; else vecs += (W[m[1]] ?? 1) * k; }
  const name = `${p.name} ${/#define SHADER_NAME (\S+)/.exec(asked.src.get(p.fragmentShader))?.[1] ?? ''}`; rows.push({ name, vary, flat, pics, vecs, long: f.length }); }
const most = k => rows.slice().sort((a, b) => b[k] - a[k]).slice(0, 3).map(r => `${r[k]} (${r.name.trim()})`).join(', ');
console.log(`${rows.length} shaders; ${rows.filter(r => r.flat).length} with flat values. The most values from corner to point: ${most('vary')}; pictures: ${most('pics')}; numbers told, in fours: ${most('vecs')}`);
check('no more values from corner to point than an iPhone hands over', rows.every(r => r.vary <= 30), most('vary')); check('and no more pictures than sixteen', rows.every(r => r.pics <= 16)); check('and no more told than it holds (1,024)', rows.every(r => r.vecs <= 1000));
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
