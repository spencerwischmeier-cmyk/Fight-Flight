// A graphics card that writes down everything three.js asks of it (in plain Node), for tools/glreplay.py to do on this machine's software
// graphics: real pictures from the game's real renderer, shadows and all, with no browser and no queue. Used by tools/seatlab.mjs.
//   const { gl, canvas, save, play } = await record(folder)   then   new THREE.WebGLRenderer({ canvas, context: gl }) ... save(name, w, h) with the
//   render target still bound (it writes name.hdr, half floats, as tools/gradelab.py reads them) ... play()
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawnSync } from 'node:child_process';
import { Ctx } from './svgcanvas.mjs';
const here = import.meta.dirname, py = path.join(here, 'glreplay.py');
// (the numbers behind the names: from TypeScript's list of what a browser has)
const dom = ['/opt/npm-tools/node_modules/typescript/lib/lib.dom.d.ts', '/opt/node-tools/node_modules/typescript/lib/lib.dom.d.ts'].find(f => fs.existsSync(f));
const K = {}; if (dom) for (const m of fs.readFileSync(dom, 'utf8').matchAll(/readonly ([A-Z][A-Z0-9_]+): (0x[0-9A-Fa-f]+|\d+);/g)) K[m[1]] ??= Number(m[2]);
Object.assign(K, { ACTIVE_UNIFORMS: 0x8B86, ACTIVE_ATTRIBUTES: 0x8B89 });
export function drawnCanvas() {
  const c = { width: 64, height: 64, style: {}, addEventListener() {}, removeEventListener() {} }; let g = null;
  c.getContext = kind => { if (kind !== '2d') return null; if (g) return g; g = new Ctx(); g.canvas = c; for (const k of ['createRadialGradient', 'createLinearGradient', 'createPattern']) g[k] ??= () => { const s = []; const o = { addColorStop: (a, q) => { s.push(q); }, toString: () => s[s.length >> 1] ?? '#888' }; return o; };
    g.getImageData ??= g.createImageData ??= (...a) => { const [w, h] = a.length > 2 ? a.slice(2) : a; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }; g.putImageData ??= () => {};
    g.createImageData ??= g.getImageData; g.bezierCurveTo ??= (a, b, q, d, x, y) => g.lineTo(x, y); g.roundRect ??= (x, y, w, h) => g.rect(x, y, w, h); g.transform ??= (...a) => g._mul(...a); return g; };
  // (what a frame has painted over is dropped, or a screen's list grows for ever)
  c.svg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="0 0 ${c.width} ${c.height}">${g ? g.out.join('') : ''}</svg>`;
  return c;
}
// (COUNT=1, round 30: every shader of a lit thing puts out what it cost instead of its colour, x sums, y looks, z looks in 3D or round the sky, w 1; what is see-through puts out nothing. The
// lit ones are told by three.js's own word in them; whatever makes shadows and reflections draws as ever. COUNT=<words of a shader>: only those that have them, the rest count as nought)
const COUNT = process.env.COUNT ?? '';
function told(f) {
  if (!/#define STANDARD/.test(f)) return f;
  const none = f.replace(/\bvoid main\(\) \{/, 'void main_() {') + '\nvoid main() { pc_fragColor = vec4(0.0, 0.0, 0.0, 1.0); }\n', glass = f.includes('vGlassAt') && f.includes('gMirror');
  if (glass) return f.replace(/\bvoid main\(\) \{/, 'void main_() {') + '\nvoid main() { pc_fragColor = vec4(0.0); }\n';
  if (COUNT !== '1' && !f.includes(COUNT)) return none;
  const r = spawnSync('node', [path.join(here, 'pixelcost.mjs'), '--write'], { input: JSON.stringify([f]), encoding: 'utf8', maxBuffer: 1 << 26 }), g = JSON.parse(r.stdout)[0];
  if (g.error) { console.log('not counted:', g.error); return none; } return g.text;
}
export function record(folder) {
  fs.mkdirSync(folder, { recursive: true });
  const ops = [], bits = []; let at = 0, id = 1;
  const keep = v => { if (v == null) return null; const u = ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : new Uint8Array(v); while (at % 8) { bits.push(Buffer.alloc(1)); at++; } const o = { b: at, n: u.byteLength }; bits.push(Buffer.from(u)); at += u.byteLength; return o; };
  const H = x => (x == null ? null : x.id), out = (...a) => { ops.push(a); }, list = v => Array.from(v, Number);
  const cache = path.join(folder, 'reflect'); fs.mkdirSync(cache, { recursive: true });
  const look = p => { if (p.seen) return p.seen; const text = JSON.stringify({ vert: p.v, frag: p.f, binds: p.binds }), f = path.join(cache, crypto.createHash('sha1').update(text).digest('hex')); if (!fs.existsSync(f + '.out')) { fs.writeFileSync(f, text); const r = spawnSync('python3', ['-I', py, 'reflect', f], { encoding: 'utf8' }); if (r.stderr.trim()) console.log('SHADER', p.v.match(/SHADER_NAME (\S+)/)?.[1] ?? '', r.stderr.trim().slice(0, 1500)); fs.writeFileSync(f + '.out', r.stdout || '{"uniforms":[],"attribs":[]}'); } return p.seen = JSON.parse(fs.readFileSync(f + '.out')); };
  const make = kind => () => { const o = { id: id++, kind }; out('create' + kind, o.id); return o; };
  const pic = s => (s == null ? null : s.svg ? { svg: s.svg() } : s.data ? keep(s.data) : keep(s));
  let bound = null;
  const G = {
    canvas: null, drawingBufferWidth: 64, drawingBufferHeight: 64, drawingBufferColorSpace: 'srgb',
    getContextAttributes: () => ({ alpha: true, depth: true }), getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getSupportedExtensions: () => [], isContextLost: () => false, getError: () => 0,
    getExtension: k => (['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear'].includes(k) ? {} : k === 'EXT_texture_filter_anisotropic' ? { TEXTURE_MAX_ANISOTROPY_EXT: 34046, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 34047 } : null),
    getParameter: k => (k === K.VERSION ? 'WebGL 2.0' : k === K.SHADING_LANGUAGE_VERSION ? 'WebGL GLSL ES 3.00' : k === K.SCISSOR_BOX || k === K.VIEWPORT ? [0, 0, 64, 64] : k === 34047 ? 8 : k === K.MAX_TEXTURE_IMAGE_UNITS ? 16 : k === K.MAX_COMBINED_TEXTURE_IMAGE_UNITS || k === K.MAX_VERTEX_TEXTURE_IMAGE_UNITS ? 32 : k === K.MAX_SAMPLES ? 4 : 4096),
    createShader: t => ({ t }), shaderSource: (s, text) => { s.text = text; }, compileShader() {}, getShaderParameter: () => true, getShaderInfoLog: () => '', getProgramInfoLog: () => '', deleteShader() {},
    createProgram: () => ({ id: id++, s: [], binds: [] }), attachShader: (p, s) => { p[s.t === K.VERTEX_SHADER ? 'v' : 'f'] = s.text; }, bindAttribLocation: (p, i, n) => { p.binds.push([i, n]); }, linkProgram: p => { p.f = p.f.replace(/#define GGX_SAMPLES \d+/, '#define GGX_SAMPLES 24'); out('program', p.id, p.v, COUNT ? told(p.f) : p.f, p.binds); },
    getProgramParameter: (p, k) => (k === K.ACTIVE_UNIFORMS ? look(p).uniforms.length : k === K.ACTIVE_ATTRIBUTES ? look(p).attribs.length : true), getActiveUniform: (p, i) => look(p).uniforms[i], getActiveAttrib: (p, i) => look(p).attribs[i], getAttribLocation: (p, n) => look(p).attribs.find(a => a.name === n)?.at ?? -1,
    getUniformLocation: (p, n) => ({ n }), getUniformBlockIndex: () => 0, useProgram: p => out('useProgram', H(p)), deleteProgram() {}, checkFramebufferStatus: () => K.FRAMEBUFFER_COMPLETE,
    createTexture: make('Texture'), createBuffer: make('Buffer'), createFramebuffer: make('Framebuffer'), createRenderbuffer: make('Renderbuffer'), createVertexArray: make('VertexArray'),
    bindTexture: (t, o) => out('bindTexture', t, H(o)), bindBuffer: (t, o) => out('bindBuffer', t, H(o)), bindFramebuffer: (t, o) => { bound = o; out('bindFramebuffer', t, H(o)); }, bindRenderbuffer: (t, o) => out('bindRenderbuffer', t, H(o)), bindVertexArray: o => out('bindVertexArray', H(o)),
    framebufferTexture2D: (a, b, c, o, l) => out('framebufferTexture2D', a, b, c, H(o), l), framebufferRenderbuffer: (a, b, c, o) => out('framebufferRenderbuffer', a, b, c, H(o)),
    bufferData: (t, d, u) => out('bufferData', t, typeof d === 'number' ? d : keep(d), u), bufferSubData: (t, o, d, s = 0, n = 0) => out('bufferSubData', t, o, keep(s || n ? d.subarray(s, n ? s + n : undefined) : d)),
    texImage2D: (...a) => out('texImage2D', ...(a.length === 6 ? [a[0], a[1], a[2], a[5].width, a[5].height, 0, a[3], a[4], pic(a[5])] : [...a.slice(0, 8), pic(a[8])])), texSubImage2D: (...a) => out('texSubImage2D', ...(a.length === 7 ? [a[0], a[1], a[2], a[3], a[6].width, a[6].height, a[4], a[5], pic(a[6])] : [...a.slice(0, 8), pic(a[8])])),
    texSubImage3D: (...a) => out('texSubImage3D', ...a.slice(0, 10), pic(a[10])), texImage3D: (...a) => out('texImage3D', ...a.slice(0, 9), pic(a[9])), drawBuffers: v => out('drawBuffers', list(v)), invalidateFramebuffer() {}, readPixels() {}, blitFramebuffer: (...a) => out('blitFramebuffer', ...a),
    pixelStorei: (k, v) => out('pixelStorei', k, Number(v)), finish() {}, flush() {}, fenceSync: () => ({}),
  };
  for (const n of [1, 2, 3, 4]) for (const t of ['f', 'i', 'ui']) { G[`uniform${n}${t}`] = (l, ...v) => { if (l) out(`uniform${n}${t}`, l.n, ...v.map(Number)); }; G[`uniform${n}${t}v`] = (l, v) => { if (l) out(`uniform${n}${t}v`, l.n, list(v)); }; }
  for (const n of [2, 3, 4]) G[`uniformMatrix${n}fv`] = (l, t, v) => { if (l) out(`uniformMatrix${n}fv`, l.n, list(v)); };
  const gl = new Proxy(G, { get: (t, k) => { if (k in t) return t[k]; if (k in K) return K[k]; if (typeof k !== 'string') return undefined; if (/^(delete|is|get)/.test(k)) return () => null; if (/^[A-Z]/.test(k)) return undefined; return t[k] = (...a) => out(k, ...a.map(x => (typeof x === 'boolean' ? +x : x))); } });
  const canvas = drawnCanvas(); canvas.getContext = () => gl; G.canvas = canvas;
  return { gl, canvas, ops, save: (name, w, h) => out('save', path.resolve(name), w, h), play() { fs.writeFileSync(path.join(folder, 'ops.json'), JSON.stringify(ops)); fs.writeFileSync(path.join(folder, 'blob.bin'), Buffer.concat(bits)); const r = spawnSync('python3', ['-I', py, 'play', folder], { encoding: 'utf8', maxBuffer: 1 << 26 }); const say = (r.stdout + r.stderr).split('\n').filter(l => l && !/MESA|libEGL/.test(l)); if (say.length) console.log(say.slice(0, 40).join('\n')); return r.status; } };
}
