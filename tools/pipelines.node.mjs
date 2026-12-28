// What does an iPhone still have to build when a thing is drawn for the first time? Not the shader: that is ordered ahead (main.js, order). But its chip draws with a "pipeline": a shader together with how the numbers of the
// shape lie, what the picture drawn into is made of, and how colours are mixed; and that is made at the first draw that needs it (WebKit's way from WebGL to Metal), some 5 to 30 ms each by what is told of it (not
// measured here: no iPhone). This counts them: the real game in Node behind a stand-in page (tools/wholepage.mjs), every draw's pipeline written down, and which were new in which frame.
//   [GAME=<another copy>] node --expose-gc tools/pipelines.node.mjs [list] [hall] [seconds of each flight, 25] [mission,mission]
import { openPage, startGame, frame, asked, root } from './wholepage.mjs';
import { preprocess } from './glslcount.mjs';
import * as THREE from 'three';
const LIST = process.argv.includes('list'), SECS = +(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 25), WHICH = process.argv.slice(2).find(a => /-/.test(a))?.split(',') ?? ['last-light'];
const { MISSIONS } = await import(root + '/src/mission-data.js');
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300)); console.warn = () => {}; process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 300)));
let at = 0, phase = 'the start', bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const seen = new Map(), by = new Map(), reads = new Map();
const attrs = p => { let s = reads.get(p.id); if (s) return s; const src = asked.src.get(p.vertexShader) ?? ''; let T = src; try { T = preprocess(src).text; } catch { /* as it is */ } s = new Set(); for (const m of T.matchAll(/\b(?:attribute|in)\s+(?:(?:highp|mediump|lowp)\s+)?\w+\s+(\w+)/g)) if ((T.match(new RegExp('\\b' + m[1] + '\\b', 'g'))?.length ?? 0) > 1) s.add(m[1]); reads.set(p.id, s); return s; };
const lay = (n, a) => { const i = a.isInterleavedBufferAttribute ? a.data : a; return `${n}:${i.array?.constructor.name.replace('Array', '')}${a.itemSize}${a.normalized ? 'n' : ''}${a.isInterleavedBufferAttribute ? 's' + i.stride : ''}${i.isInstancedBufferAttribute || i.isInstancedInterleavedBuffer ? 'i' : ''}`; };
function hook(r) {
  const real = r.renderBufferDirect, early = new Set((r.info.programs ?? []).map(p => p.id));      // (what was built while main.js began was drawn then too, before anybody counted: the tone curve's table)
  r.renderBufferDirect = function (cam, sc, geo, mat, o, group) {
    const drew = asked.draws; real.call(this, cam, sc, geo, mat, o, group); if (asked.draws === drew) return;      // (a pool with nothing in it asks for nothing)
    const p = r.properties.get(mat).currentProgram; if (!p) return; const use = attrs(p), rt = r.getRenderTarget(), A = geo.attributes, n = [];
    for (const k in A) if (use.has(k)) n.push(lay(k, A[k])); if (o.isInstancedMesh) { n.push('instanceMatrix'); if (o.instanceColor) n.push('instanceColor'); }
    const mix = mat.blending === THREE.NoBlending || mat.blending === THREE.NormalBlending && !mat.transparent ? 'none' : `${mat.blending}${mat.premultipliedAlpha ? 'p' : ''}${mat.blending === THREE.CustomBlending ? [mat.blendSrc, mat.blendDst, mat.blendEquation, mat.blendSrcAlpha, mat.blendDstAlpha, mat.blendEquationAlpha].join() : ''}`;
    const into = rt ? `${rt.textures.map(t => `${t.format}/${t.type}/${t.internalFormat ?? ''}`).join('+')} s${rt.samples} d${rt.depthBuffer ? rt.depthTexture ? 't' + rt.depthTexture.type : 1 : 0}` : 'screen';
    const key = `${p.id}|${n.sort().join()}|${mix}|${mat.colorWrite}|${mat.alphaToCoverage}|${o.isPoints ? 'p' : o.isLine ? 'l' : 't'}|${into}`;
    if (seen.has(key)) return; const what = `${mat.name || mat.type}${mat.id} on ${o.name || o.parent?.name || o.type}${o.name || o.parent?.name ? '' : ` (${o.geometry.type} of ${(o.geometry.attributes.position?.count ?? 0)}, ${Object.keys(o.geometry.attributes).join(' ')}; reads ${[...(asked.src.get(p.fragmentShader) ?? '').matchAll(/uniform\s+\S+\s+(u[A-Z]\w*)/g)].slice(0, 7).map(m => m[1]).join(' ')})`} (${p.name}) mix ${mix}, into ${into}`; seen.set(key, what);
    if (early.has(p.id) && !rt?.depthBuffer) return;
    const w = by.get(phase) ?? by.set(phase, []).get(phase); w.push([at, what]);
  };
}
await startGame(); const g = () => globalThis.__game; let hooked = false;
const soon = process.env.JOINED ? new Proxy({}, { get: (_, k) => g()?.[k] }) : (await import(root + '/src/game.js')).game;
const run = async (n, done) => { for (let i = 0; i < n; i++) { at++; if (!hooked && soon.renderer) { hook(soon.renderer); hooked = true; }      // (round 23: as soon as there is one. Until then it was hooked on after the title's first picture, whose pipelines so were counted in the frame after it)
  await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); phase = 'title'; const t0 = at; await run(3000, () => g().warm); const warmAt = at; await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(700);
if (process.argv.includes('hall')) {      // (the hall where the aircraft is chosen, before the first flight)
  phase = 'the hall'; at = 0; g().hangar.open(); await run(500); phase = 'the hall, another aircraft'; at = 0; const A = await import(root + '/src/ahead.js'); await run(900, () => g().ahead.want('jet:vg31', () => A.aircraftAhead('vg31', g().jet), true)); g().jet.setAirframe('vg31'); g().jet.paintNow?.(); await run(300); g().hangar.close(); phase = 'title again'; await run(400);
  const $ = id => doc.getElementById(id); $('front-go')?.click(); await run(60); $('campaign').click(); await run(120); const row = doc.querySelector('button[data-mission="last-light"]'); phase = 'the first briefing'; at = 0; row?.click(); await run(3); if (!g().missions.briefed) { row?.click(); await run(2); } await run(900); if (!g().table?.on) console.log('     (no table was seen)'); $('mission-back')?.click(); $('br-back')?.click(); phase = 'title again'; await run(200); }
const TITLE = process.argv.includes('title');      // (`title`: no flights, a quarter of the time)
const flight = async (name, go) => { phase = name + ', getting ready'; at = 0; go(); await run(600, () => !doc.body.classList.contains('holding')); phase = name; at = 0;
  await run(SECS * 60, () => { const c = g().combat, p = c.player; if (at % 90 === 0) c.fireMissile?.(); if (at === 200) c.flare?.(); if (at % 300 === 250) g().rig.mode = ['chase', 'cockpit', 'nose'][at / 300 & 3] ?? 'chase'; p.damage = 0; return false; }); };
if (!TITLE) await flight('free flight', () => { g().begin({ mode: 'free' }); g().combat.spawnFriends?.(2, {}); }); if (!TITLE) { g().end(); phase = 'after'; await run(200); }
for (const id of TITLE ? [] : WHICH) { await flight('mission ' + id, () => g().missions.start(id)); g().missions.leave?.(); g().end(); phase = 'after'; await run(200); }
const crowd = l => { const f = new Map(); for (const [a] of l) f.set(a, (f.get(a) ?? 0) + 1); return [...f].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a, n]) => `${n} in frame ${a}`).join(', '); };
console.log(`warm at frame ${warmAt - t0} of the title; ${seen.size} pipelines in all, ${g().renderer.info.programs.length} shaders`);
for (const [p, l] of by) { console.log(`${p}: ${l.length} new; most: ${crowd(l)}`); if (LIST || /flight$|hall|briefing|^mission \S+$/.test(p)) for (const [a, w] of l.slice(0, LIST ? 400 : 12)) console.log(`     frame ${a}: ${w}`); }
const most = l => Math.max(0, ...[...(l ?? []).reduce((m, [a]) => m.set(a, (m.get(a) ?? 0) + 1), new Map()).values()]);
check('nor has a frame of the start, the first picture with it', most(by.get('the start')) <= 12, `${most(by.get('the start'))}`); check('behind the title no frame has more than eight to build', most(by.get('title')) <= 8, `${most(by.get('title'))}`);
if (by.has('the hall')) check('the hall: no frame of it has more than eight to build', most(by.get('the hall')) <= 8, `${most(by.get('the hall'))}`);
for (const [p, l] of by) if (/flight$|^mission \S+$/.test(p)) check(`${p}: none is left to build in it`, l.length === 0, `${l.length}`);
check('nothing went wrong', !errors.length, errors.slice(0, 3).join(' | ')); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
