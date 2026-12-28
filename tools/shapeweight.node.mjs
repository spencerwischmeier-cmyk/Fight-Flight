// What the shapes on the graphics chip weigh, list by list: the real game in Node (tools/wholepage.mjs), title, a free flight and a mission, then every list of numbers three.js has sent and still holds: whose, what
// it says of a corner (places, directions, colours ...), how many corners, in how many bytes.
//   [GAME=<another copy>] node --expose-gc tools/shapeweight.node.mjs [top, 40] [mission]
import { openPage, startGame, frame, asked, root } from './wholepage.mjs';
const A = process.argv.slice(2), TOP = +(A.find(a => /^\d+$/.test(a)) ?? 40), ID = A.find(a => /-/.test(a)) ?? 'long-swell';
const { MISSIONS } = await import(root + '/src/mission-data.js'), T = await import('three').catch(() => import(root + '/node_modules/three/build/three.module.js')), sent = new Map(); console.warn = () => {};
{ let was = T.BufferAttribute.prototype.onUploadCallback; Object.defineProperty(T.BufferAttribute.prototype, 'onUploadCallback', { configurable: true, set(v) { was = v; }, get() { return function () { if (!this.isInterleavedBufferAttribute) sent.set(this, [this.array.byteLength, this.array.constructor.name.replace('Array', ''), this.array.length, this.itemSize]); return was.call(this); }; } }); }
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))), 'sft-school': 'done', 'sft-flown': '1' });
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(1200);
g().begin({ mode: 'free' }); await run(60); g().takeoff?.skip?.(); await run(600); g().end(); await run(300); g().missions.start(ID); await run(60); g().takeoff?.skip?.(); await run(900);
const tops = new Set(); for (const o of [g().scene, g().jet?.scene, g().jet?.group, g().world?.scene, g().hangar?.scene, g().missions?.table?.scene].filter(Boolean)) { let r = o; while (r.parent) r = r.parent; tops.add(r); }
const whose = new Map(); for (const S of tops) S.traverse(o => { const G = o.geometry; if (!G) return; let n = o.name || '', p = o; while (!n && p.parent) { p = p.parent; if (p.name) n = `(in ${p.name})`; } n = (n || o.type) + (o.parent?.name && n === o.name && n ? '' : ''); if (!o.name) { let c = o.geometry.attributes, path = []; for (p = o.parent; p && path.length < 4; p = p.parent) path.push(p.name || p.type[0]); n += ` ${path.join('<')} [${o.material?.name || o.material?.type || ''}]`; } if (G.index) whose.set(G.index, [n, 'index', o.visible]); for (const k in G.attributes) whose.set(G.attributes[k].data ?? G.attributes[k], [n, k, o.visible]); if (o.instanceMatrix) whose.set(o.instanceMatrix, [n, 'instanceMatrix', o.visible]); });
const P = g().renderer.properties, buf = asked.mem.buf; let on = 0; for (const v of buf.values()) on += v?.bytes ?? v ?? 0;
const by = {}, kinds = {}, things = {}; let all = 0, lost = 0; for (const [a, [bytes, kind, len, size]] of sent) { const w = whose.get(a); if (!w) { lost += bytes; continue; } all += bytes; const k = `${w[0].padEnd(64).slice(0, 64)} ${w[1].padEnd(12)} ${kind}x${size}`; (by[k] ??= [0, 0]); by[k][0] += bytes; by[k][1] += len / size; const q = `${w[1]} ${kind}x${size}`; kinds[q] = (kinds[q] ?? 0) + bytes; things[w[0]] = (things[w[0]] ?? 0) + bytes; }
const M = b => (b / 1048576).toFixed(2).padStart(7);
console.log(`the chip's buffers together ${M(on)} MB; of things in the scenes ${M(all)}, of others (put away, or never told) ${M(lost)}`);
console.log('by what they say:'); for (const [k, b] of Object.entries(kinds).sort((x, y) => y[1] - x[1]).slice(0, 22)) console.log(M(b), k);
console.log('by thing:'); for (const [k, b] of Object.entries(things).sort((x, y) => y[1] - x[1]).slice(0, 24)) console.log(M(b), k);
console.log('list by list:'); for (const [k, [b, n]] of Object.entries(by).sort((x, y) => y[1][0] - x[1][0]).slice(0, TOP)) console.log(M(b), k, Math.round(n), 'corners');
process.exit(0);
