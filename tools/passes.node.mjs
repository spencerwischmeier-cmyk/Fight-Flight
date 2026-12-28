// Every pass of a frame in the order it is drawn, and what a phone's chip carries for it: what it is drawn into (size, kind, bytes), whether the old picture is fetched first (it is, unless the pass
// begins with a clear or it has been thrown away), whether it is put away at the end (it is, unless thrown away), and which of the frame's own pictures it reads. The real game in plain Node
// (tools/wholepage.mjs), an iPhone's picture; no browser, no queue. Reckoned from how such chips work, measured on none.
// Round 32: and what is sent to the chip (pictures, lists) while a pass is going on: a phone's chip has to put that pass away half done and fetch it again for it. MANY=300 for more frames, SHORT=1 for the sums alone.
//   SCREEN=844x390 DPR=2 [GAME=<another copy>] [WHERE=seat, or field] node tools/passes.node.mjs [frames after the flight began, 400] [mission] [list: every pass, not only the sums]
process.env.SCREEN ??= '844x390'; process.env.DPR ??= '2';
const { openPage, startGame, frame, asked } = await import('./wholepage.mjs');
const N = +(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 400), WHICH = process.argv.slice(2).find(a => /-/.test(a)), LIST = process.argv.includes('list'), MANY = +(process.env.MANY ?? 8);
const missions = [...(await import('../src/mission-data.js')).MISSIONS, ...(await import('../src/mission-act2.js')).ACT_TWO ?? []];
const { doc } = openPage('http://localhost/index.html?nosw=1&gov=0' + (process.env.ASK ?? ''), { 'sft-missions': JSON.stringify(Object.fromEntries(missions.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
const err = console.error; console.error = () => {}; console.warn = () => {};

const PX = { RGBA8: 4, RGBA16F: 8, R8: 1, RG8: 2, RG16F: 4, R16F: 2, RGBA32F: 16, R11F_G11F_B10F: 4, RGB10_A2: 4, DEPTH_COMPONENT16: 2, DEPTH_COMPONENT24: 4, DEPTH_COMPONENT32F: 4, DEPTH24_STENCIL8: 4 };
const size = o => { const m = asked.mem.tex.get(o) ?? asked.mem.rb.get(o); return m?.s ?? '?'; };
const lvl0 = o => { const s = size(o), q = /^(\d+)x(\d+)(?:x\d+)? ?(\w+)?/.exec(s); return q ? q[1] * q[2] * (PX[q[3]] ?? 4) : 0; };      // (one face, its largest copy)
let passes = null, cur = null, fb = null, prog = null, unit = 0; const boundTex = {}, units = new WeakMap(), of = new WeakMap(), targets = new WeakSet(), thrown = new WeakSet(), SCREEN = { screen: true };
const parts = f => (f ? Object.fromEntries(Object.entries(of.get(f) ?? {}).filter(([k]) => k !== 'none' && !(of.get(f).none && /colour/.test(k)))) : {}), end = () => { if (cur && (cur.draws || cur.cleared.size)) passes?.push(cur); cur = null; };
const begun = () => (cur ??= { fb, into: Object.entries(parts(fb)).map(([k, o]) => [k, o, lvl0(o), size(o)]), draws: 0, tris: 0, first: null, cleared: new Set(), reads: new Map(), gone: new Set(), names: new Map(), blended: false, w: 0 });
let G = null, blend = false, lastName = '';
const see = {
  bindFramebuffer(t, f) { if (f !== fb) { end(); fb = f; } },
  framebufferTexture2D(t, a, k, o) { if (!fb) return; (of.get(fb) ?? of.set(fb, {}).get(fb))[a === G.DEPTH_ATTACHMENT ? 'depth' : `colour${a - G.COLOR_ATTACHMENT0 || ''}`] = o; targets.add(o); },
  drawBuffers(l) { if (fb) (of.get(fb) ?? of.set(fb, {}).get(fb)).none = l.every(x => !x || x === G.NONE); },
  framebufferRenderbuffer(t, a, k, o) { if (!fb) return; (of.get(fb) ?? of.set(fb, {}).get(fb)).depth = o; },
  clear(bits) { const p = begun(); if (!p.draws) { p.cleared.add('wiped'); p.bits = (p.bits ?? 0) | bits; } },
  invalidateFramebuffer(t, l) { const p = cur ?? begun(); for (const a of l) { const k = a === 0x8D00 || a === G.DEPTH_ATTACHMENT || a === 0x1801 ? 'depth' : `colour${a - 0x8CE0 || ''}`; (p.draws ? p.gone : p.cleared).add(k); } },
  useProgram(p) { prog = p; }, activeTexture(u) { unit = u; }, bindTexture(t, o) { boundTex[unit] = o; },
  uniform1i(l, v) { if (prog && l?.name) (units.get(prog) ?? units.set(prog, new Map()).get(prog)).set(l.name, v); },
  uniform1iv(l, v) { if (prog && l?.name) (units.get(prog) ?? units.set(prog, new Map()).get(prog)).set(l.name, v[0]); },
  // (what is sent to the chip while a pass is going on: a phone's may have to put the picture away half made and fetch it again for it)
  texImage2D(...a) { sent('texImage2D', a); }, texSubImage2D(...a) { sent('texSubImage2D', a); }, texSubImage3D(...a) { sent('texSubImage3D', a); }, bufferData(...a) { sent('bufferData', a); }, bufferSubData(...a) { sent('bufferSubData', a); }, generateMipmap(...a) { sent('generateMipmap', a); }, copyTexSubImage2D(...a) { sent('copyTexSubImage2D', a); },
  enable(k) { if (k === G.BLEND) blend = true; }, disable(k) { if (k === G.BLEND) blend = false; },
};
function drew(tris) {
  const p = begun(); if (p.due) { for (const k of p.due) midway.set(k, (midway.get(k) ?? 0) + 1); p.due = null; } p.draws++; p.tris += tris; p.blended ||= blend; const u = asked.of.get(prog), name = u?.name ?? '?'; p.names.set(name, (p.names.get(name) ?? 0) + 1);
  const frag = u?.parts?.find(t => /gl_FragCoord|out (highp )?vec4|gl_FragColor/.test(t) && !/gl_Position/.test(t)) ?? '';      // (what only the corners ask for is a few looks, not a reading)
  for (const [n, k] of units.get(prog) ?? []) { if (frag && !frag.includes(n)) continue; const o = boundTex[G.TEXTURE0 + k]; if (o && targets.has(o) && u?.uniforms.some(q => q.name === n && /SAMPLER/.test(Object.keys(kinds).find(x => kinds[x] === q.type) ?? 'SAMPLER'))) p.reads.set(o, n); }
}
const midway = new Map(), sent = (what, a) => {      // (by the name the shader has for that picture)
  if (!cur?.draws || !passes) return; const n = /tex|Mip/i.test(what) ? [...units.get(prog) ?? []].find(([, k]) => G.TEXTURE0 + k === unit)?.[0] ?? '?' : 'buffer', k = `${what} ${n} ${n === 'buffer' ? '' : size(boundTex[unit])} into ${cur.into.map(i => i[3]).join(' + ') || 'the screen'}`; (cur.due ??= []).push(k); };      // (it counts once something more is drawn into the same picture: at a pass's end nothing has to be fetched back)
const kinds = {};
see.drawArrays = (m, f, n) => drew(n / 3); see.drawElements = (m, n) => drew(n / 3); see.drawArraysInstanced = (m, f, n, k) => drew(n * k / 3); see.drawElementsInstanced = (m, n, t, o, k) => drew(n * k / 3);
const P = HTMLCanvasElement.prototype, real = P.getContext;
P.getContext = function (kind, ...a) { const c = real.call(this, kind, ...a); if (!/webgl/.test(kind)) return c; return this.__seen ??= G = new Proxy({}, { get(_, k) { const v = k === 'COLOR_ATTACHMENT0' ? 0x8CE0 : k === 'DEPTH_ATTACHMENT' ? 0x8D00 : c[k]; return k in see ? (...x) => { see[k](...x); return v?.(...x); } : v; } }); };

await startGame();
const run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return; } }, g = () => globalThis.__game;
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(900);
if (WHICH) { doc.getElementById('campaign').click(); await run(600); g().missions.start(WHICH); } else if (process.env.AT !== 'title') g().begin({ mode: 'free' });
const held = () => { const G = g(); if (process.env.WHERE === 'seat') G.rig.mode = 'cockpit'; else if (process.env.WHERE === 'field') { const B = G.scenery.base; G.flight.pos.set(B.x - 500 * Math.cos(B.heading), B.height + 60, B.z - 500 * Math.sin(B.heading)); G.flight.heading = Math.atan2(-Math.cos(B.heading), -Math.sin(B.heading)); G.flight.pitch = G.flight.bank = 0; } };      // (WHERE=seat: from the pilot's seat; field: hung over the end of the runway)
await run(N, () => held());
const mb = b => (b / 1048576).toFixed(2).padStart(6), all = { fetched: 0, put: 0, read: 0 }; const told = [];
for (let f = 0; f < MANY; f++) {      // (some frames running: shadows come every second one)
  held(); passes = []; await frame(); end();
  for (const p of passes) {
    const wiped = p.cleared.has('wiped'), screen = !p.fb; if (screen) p.into = [['screen', SCREEN, 1688 * 780 * 4, 'the screen']];
    const fetched = p.into.filter(([k]) => !wiped && !p.cleared.has(k) && k !== 'screen'), put = p.into.filter(([k]) => !p.gone.has(k)), reads = [...p.reads.keys()].filter(o => !p.into.some(i => i[1] === o) && !/^1x1 /.test(size(p.into[0]?.[1])));      // (the probe is one point: it reads a few)
    const a = fetched.reduce((s, i) => s + i[2], 0), b = put.reduce((s, i) => s + i[2], 0), c = reads.reduce((s, o) => s + lvl0(o), 0); all.fetched += a; all.put += b; all.read += c;
    const n = [...p.names.keys()][0] ?? ''; if (LIST || f === 0) told.push([`${p.into.map(i => i[3]).join(' + ').padEnd(46)} fetched ${mb(a)}  put away ${mb(b)}  read ${mb(c)}  ${String(p.draws).padStart(3)} draws ${wiped ? 'wiped first' : 'NOT wiped  '} ${p.names.size > 1 ? `${p.names.size} shaders` : n}${reads.length ? '  <- ' + reads.map(o => `${p.reads.get(o)} ${size(o)}`).join(', ') : ''}`, f]);
  }
  if (LIST || f === 0) told.push(['', f]);
}
if (!process.env.SHORT) console.log(told.map(t => t[0].slice(0, 420)).join('\n'));
console.log(`a frame, the mean of ${MANY}: fetched ${mb(all.fetched / MANY)} MB, put away ${mb(all.put / MANY)}, read (each picture once a pass) ${mb(all.read / MANY)}, all ${mb((all.fetched + all.put + all.read) / MANY)}`);
console.log(`sent to the chip in the middle of a pass, in ${MANY} frames: ${[...midway].map(([k, n]) => `${n} x ${k}`).join('; ') || 'nothing'}`);
process.exit(0);
