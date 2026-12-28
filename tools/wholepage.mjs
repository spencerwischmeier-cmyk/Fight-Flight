// A page for the whole game in plain Node: index.html read into a small tree of elements, a graphics chip that says yes to everything and writes down what it is asked, a clock and frames
// that go when they are told to. With it src/main.js itself starts, title, briefing, flight and all, with nothing drawn. For counting (tools/wholegame.node.mjs), not for looking.
import fs from 'node:fs';
import path from 'node:path';
import { performance as real } from 'node:perf_hooks';
import { preprocess } from './glslcount.mjs';
export const root = path.resolve(process.env.GAME ?? path.resolve(import.meta.dirname, '..'));      // (GAME: another copy of the game)

// ---- the clock: `now` moves when a frame is asked for, and within one by the processor's own time (work that stops when its few milliseconds are up must see them go by)
export const clock = { now: 1000, frames: [], timers: [], n: 1 };
const setT = (f, ms = 0, ...a) => { const id = clock.n++; clock.timers.push({ id, at: clock.now + (+ms || 0), f: () => f(...a) }); return id; }, clearT = id => { clock.timers = clock.timers.filter(t => t.id !== id); };

// ---- elements
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr|path|circle|line|rect|polyline|polygon)$/;
const camel = s => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());
const soft = (base = {}) => new Proxy(base, { get(t, k) { if (k in t) return t[k]; if (/create(Radial|Linear|Conic)Gradient|createPattern/.test(String(k))) return () => ({ addColorStop() {}, setTransform() {} }); if (k === 'measureText') return s => ({ width: String(s).length * 6 });
  if (k === 'getImageData' || k === 'createImageData') return (...a) => { const w = a.length > 2 ? a[2] : a[0], h = a.length > 2 ? a[3] : a[1]; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }; if (k === 'getTransform') return () => ({ a: 1, d: 1 }); return () => {}; }, set(t, k, v) { t[k] = v; return true; } });
class Heard { constructor() { this._on = new Map(); } addEventListener(k, f, o) { if (!f) return; (this._on.get(k) ?? this._on.set(k, []).get(k)).push([f, o?.once]); } removeEventListener(k, f) { this._on.set(k, (this._on.get(k) ?? []).filter(x => x[0] !== f)); }
  dispatchEvent(e) { e.target ??= this; e.preventDefault ??= () => {}; e.stopPropagation ??= () => { e.stopped = true; }; e.stopImmediatePropagation ??= e.stopPropagation; e.composedPath ??= () => []; for (let n = this; n && !e.stopped; n = n.parentNode ?? (n === globalThis.document ? globalThis.window : n === globalThis.window ? null : globalThis.document)) { e.currentTarget = n; for (const x of [...n._on?.get(e.type) ?? []]) { (x[0].handleEvent ?? x[0]).call(n, e); if (x[1]) n.removeEventListener(e.type, x[0]); } n['on' + e.type]?.(e); if (n === globalThis.window) break; } return true; } }
class El extends Heard {
  constructor(tag) { super(); this.tagName = tag.toUpperCase(); this.nodeName = this.tagName; this.nodeType = 1; this.childNodes = []; this.parentNode = null; this.attrs = new Map(); this.style = soft({ setProperty() {}, removeProperty() {}, getPropertyValue: () => '' }); this._text = ''; this.scrollTop = 0; this.value = '';
    this.dataset = new Proxy({}, { get: (_, k) => (typeof k === 'string' ? this.attrs.get('data-' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())) : undefined), set: (_, k, v) => { this.attrs.set('data-' + String(k).replace(/[A-Z]/g, c => '-' + c.toLowerCase()), String(v)); return true; }, has: (_, k) => this.attrs.has('data-' + String(k)), deleteProperty: (_, k) => { this.attrs.delete('data-' + String(k)); return true; } });
    const el = this, list = () => (el.attrs.get('class') ?? '').split(/\s+/).filter(Boolean), put = l => el.attrs.set('class', l.join(' '));
    this.classList = { contains: c => list().includes(c), add: (...c) => put([...new Set([...list(), ...c])]), remove: (...c) => put(list().filter(x => !c.includes(x))), toggle: (c, on = !list().includes(c)) => { put(on ? [...new Set([...list(), c])] : list().filter(x => x !== c)); return on; } };
    if (tag === 'canvas') { this.width = 300; this.height = 150; } }
  get id() { return this.attrs.get('id') ?? ''; } set id(v) { this.attrs.set('id', v); } get className() { return this.attrs.get('class') ?? ''; } set className(v) { this.attrs.set('class', v); }
  get hidden() { return this.attrs.has('hidden'); } set hidden(v) { if (v) this.attrs.set('hidden', ''); else this.attrs.delete('hidden'); } get disabled() { return this.attrs.has('disabled'); } set disabled(v) { if (v) this.attrs.set('disabled', ''); else this.attrs.delete('disabled'); }
  get children() { return this.childNodes.filter(n => n.nodeType === 1); } get firstChild() { return this.childNodes[0] ?? null; } get lastChild() { return this.childNodes.at(-1) ?? null; } get firstElementChild() { return this.children[0] ?? null; } get lastElementChild() { return this.children.at(-1) ?? null; } get childElementCount() { return this.children.length; }
  get nextSibling() { const l = this.parentNode?.childNodes; return l?.[l.indexOf(this) + 1] ?? null; } get nextElementSibling() { const l = this.parentNode?.children; return l?.[l.indexOf(this) + 1] ?? null; } get previousElementSibling() { const l = this.parentNode?.children; return l?.[l.indexOf(this) - 1] ?? null; } get parentElement() { return this.parentNode; } get isConnected() { return true; }
  get textContent() { return this.nodeType === 3 ? this._text : this.childNodes.map(n => n.textContent).join(''); } set textContent(v) { if (this.nodeType === 3) { this._text = String(v); return; } const t = text(String(v)); t.parentNode = this; this.childNodes = v === '' ? [] : [t]; } get innerText() { return this.textContent; } set innerText(v) { this.textContent = v; } get data() { return this._text; } set data(v) { this._text = String(v); } get nodeValue() { return this._text; } set nodeValue(v) { this._text = String(v); }
  set innerHTML(v) { this.childNodes = []; parse(String(v), this); } get innerHTML() { return ''; } insertAdjacentHTML(w, v) { parse(String(v), this); }
  append(...l) { for (let n of l) { if (!(n instanceof El)) n = text(String(n)); if (n.tagName === '#FRAGMENT') { this.append(...n.childNodes.slice()); continue; } n.remove(); n.parentNode = this; this.childNodes.push(n); } } appendChild(n) { this.append(n); return n; } prepend(...l) { const was = this.childNodes; this.childNodes = []; this.append(...l); this.childNodes.push(...was); } insertBefore(n, b) { n.remove?.(); n.parentNode = this; const i = this.childNodes.indexOf(b); this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, n); return n; } before(n) { this.parentNode?.insertBefore(n, this); } after(n) { this.parentNode?.insertBefore(n, this.nextSibling); } removeChild(n) { n.remove(); return n; } replaceChildren(...l) { this.childNodes = []; this.append(...l); } replaceWith(n) { this.parentNode?.insertBefore(n, this); this.remove(); }
  remove() { const p = this.parentNode; if (p) { p.childNodes = p.childNodes.filter(n => n !== this); this.parentNode = null; } } contains(n) { for (; n; n = n.parentNode) if (n === this) return true; return false; } cloneNode() { const e = new El(this.tagName.toLowerCase()); for (const [k, v] of this.attrs) e.attrs.set(k, v); e._text = this._text; e.nodeType = this.nodeType; for (const c of this.childNodes) e.append(c.cloneNode(true)); return e; }
  getAttribute(k) { return this.attrs.get(k) ?? null; } setAttribute(k, v) { this.attrs.set(k, String(v)); } setAttributeNS(_, k, v) { this.attrs.set(k, String(v)); } removeAttribute(k) { this.attrs.delete(k); } hasAttribute(k) { return this.attrs.has(k); } toggleAttribute(k, on = !this.attrs.has(k)) { if (on) this.attrs.set(k, ''); else this.attrs.delete(k); }
  *all() { for (const c of this.children) { yield c; yield* c.all(); } } querySelectorAll(q) { const out = []; for (const e of this.all()) if (e.matches(q)) out.push(e); return out; } querySelector(q) { const T0 = real.now(); try { return this._first(q); } finally { asked.own += real.now() - T0; } } _first(q) { for (const e of this.all()) if (e.matches(q)) return e; return null; } getElementsByTagName(t) { return this.querySelectorAll(t); } closest(q) { for (let n = this; n?.matches; n = n.parentNode) if (n.matches(q)) return n; return null; }
  matches(q) { return q.split(/,(?![^(]*\))/).some(s => { const parts = s.trim().replace(/\s*>\s*/g, ' >').split(/\s+/); let e = this, i = parts.length - 1; if (!one(e, parts[i].replace('>', ''))) return false; for (; i > 0; i--) { const up = parts[i - 1].replace('>', ''); if (parts[i].startsWith('>')) { e = e.parentNode; if (!e?.matches || !one(e, up)) return false; } else { do e = e.parentNode; while (e?.matches && !one(e, up)); if (!e?.matches) return false; } } return true; }); }
  focus() { document.activeElement = this; } blur() {} click() { if (!this.disabled) this.dispatchEvent({ type: 'click', bubbles: true, isTrusted: true, clientX: 0, clientY: 0, detail: 1 }); } scrollIntoView() {} scrollTo() {} scrollBy() {} animate() { return { finished: Promise.resolve(), cancel() {}, addEventListener() {} }; } getAnimations() { return []; } setPointerCapture() {} releasePointerCapture() {} hasPointerCapture() { return false; } requestFullscreen() { return Promise.resolve(); }
  getBoundingClientRect() { return { left: 0, top: 0, x: 0, y: 0, width: W, height: H, right: W, bottom: H }; } getClientRects() { return [this.getBoundingClientRect()]; } get clientWidth() { return W; } get clientHeight() { return H; } get offsetWidth() { return W; } get offsetHeight() { return 160; } get offsetLeft() { return 0; } get offsetTop() { return 0; } get scrollWidth() { return 320; } get scrollHeight() { return 160; } get offsetParent() { return this.parentNode; }
  getContext(kind) { return (this.ctx ??= /webgl/.test(kind) ? chip : soft({ canvas: this })); } toDataURL() { return 'data:,'; } toBlob(f) { f({ size: 1 }); }
  play() { return Promise.resolve(); } pause() {} load() {} canPlayType() { return 'maybe'; }
}
const text = s => { const e = new El('#text'); e.nodeType = 3; e._text = s; return e; };
function one(e, s) {
  const nots = [], q = s.replace(/:not\(([^)]*)\)/g, (_, x) => (nots.push(x), '')).replace(/:is\(([^)]*)\)/g, ''); if (nots.some(x => e.matches(x))) return false;
  for (const m of q.matchAll(/([.#]?)([\w-]+)|\[([\w-]+)(?:([~^$*]?)="?([^"\]]*)"?)?\]|\*|:([\w-]+)/g)) {
    if (m[3]) { const v = e.attrs.get(m[3]); if (v === undefined || m[5] !== undefined && (m[4] === '^' ? !v.startsWith(m[5]) : m[4] === '*' ? !v.includes(m[5]) : v !== m[5])) return false; }
    else if (m[6]) { if (m[6] === 'first-child' && e.parentNode?.children[0] !== e) return false; if (m[6] === 'disabled' && !e.disabled) return false; } else if (m[1] === '#') { if (e.id !== m[2]) return false; } else if (m[1] === '.') { if (!e.classList.contains(m[2])) return false; } else if (m[2] && e.tagName.toLowerCase() !== m[2].toLowerCase()) return false;
  } return true;
}
function parse(html, into) {
  const stack = [into]; html = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<!doctype[^>]*>/i, '');
  for (const m of html.matchAll(/<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g)) {
    const top = stack.at(-1);
    if (m[1]) { const t = m[1].toUpperCase(), i = stack.findLastIndex(e => e.tagName === t); if (i > 0) stack.length = i; }
    else if (m[2]) { const e = new El(m[2].toLowerCase()); for (const a of m[3].matchAll(/([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+)))?/g)) e.attrs.set(a[1], a[2] ?? a[3] ?? a[4] ?? ''); if (e.attrs.has('value')) e.value = e.attrs.get('value'); if (m[2] === 'p' && top.tagName === 'P') stack.pop(); stack.at(-1).append(e); if (!m[4] && !VOID.test(m[2])) stack.push(e); }
    else if (m[5].trim()) top.append(text(m[5]));
  }
}

// ---- the chip. `chipLog(kind, what, bytes)` is told of every shader linked and every picture and shape sent
export const asked = { log: () => {}, src: new WeakMap(), of: new WeakMap(), draws: 0, tris: 0, most: [], own: 0 };      // (own: milliseconds this stand-in itself has spent reading shaders)
const [W, H] = (process.env.SCREEN ?? '320x160').split('x').map(Number);      // (SCREEN=844x390 DPR=3: an iPhone's, for what the picture's own targets take)
const E = { VERSION: 0x1F02, SCISSOR_BOX: 0x0C10, VIEWPORT: 0x0BA2 }, names = {}; let n = 1000;
const BUILD = +(process.env.BUILD ?? 0), built = new WeakMap(); let builder = 0;      // (BUILD=40: a chip that takes so many milliseconds of the page's clock for each shader, one after another; else they are ready at once)
const bytes = a => { const d = a.find(x => ArrayBuffer.isView(x)); return d?.byteLength ?? 0; }, dims = im => (im ? `${im.width ?? im.videoWidth ?? '?'}x${im.height ?? '?'}` : '');
const special = {
  getParameter: p => (p === E.VERSION ? 'WebGL 2.0 (stand-in)' : p === E.SCISSOR_BOX || p === E.VIEWPORT ? [0, 0, 320, 160] : p === names.MAX_TEXTURE_SIZE || p === names.MAX_CUBE_MAP_TEXTURE_SIZE || p === names.MAX_RENDERBUFFER_SIZE ? 4096 : p === names.MAX_SAMPLES ? 4 : p === 0x8dfb || p === 0x8dfd ? 1024 : 32),
  getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getContextAttributes: () => ({ antialias: false }), getSupportedExtensions: () => [], getExtension: x => (/parallel|float|aniso|half/i.test(x) ? soft({ COMPLETION_STATUS_KHR: 37297, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 34047, TEXTURE_MAX_ANISOTROPY_EXT: 34046 }) : null),
  getProgramParameter: (p, w) => (w === 37297 ? !BUILD || clock.now >= (built.get(p) ?? 0) : w === names.ACTIVE_UNIFORMS ? asked.of.get(p)?.uniforms.length ?? 0 : w === names.ACTIVE_ATTRIBUTES ? 0 : true), getShaderParameter: () => true, getProgramInfoLog: () => '', getShaderInfoLog: () => '', checkFramebufferStatus: () => names.FRAMEBUFFER_COMPLETE, getAttribLocation: () => 0, getUniformBlockIndex: () => 0, isContextLost: () => false, getError: () => 0,
  getActiveUniform: (p, i) => asked.of.get(p)?.uniforms[i], getUniformLocation: (p, name) => ({ name }), clientWaitSync: () => names.ALREADY_SIGNALED, fenceSync: () => ({}), getSyncParameter: () => names.SIGNALED,
  shaderSource: (s, t) => asked.src.set(s, t), attachShader: (p, s) => { const l = asked.of.get(p) ?? { parts: [], from: [], uniforms: [] }; l.from.push(s); asked.of.set(p, l); },      // (its text may come after: src/one-list.js)
  linkProgram: p => { const T0 = real.now(); linkIt(p); asked.own += real.now() - T0; },
};
const linkIt = p => { if (BUILD) built.set(p, builder = Math.max(builder, clock.now) + BUILD); const l = asked.of.get(p); if (!l) return; l.parts = l.from.map(s => asked.src.get(s) ?? ''); let T = ''; for (const t of l.parts) try { T += preprocess(t).text + '\n'; } catch (e) { T += t; } const seen = new Set();      // (its uniforms as they are left once every #if is settled, so that three.js binds just the pictures it reads)
    for (const m of T.matchAll(/\buniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;]+);/g)) for (const v of m[2].split(',')) { const q = /^\s*(\w+)\s*(\[)?/.exec(v); if (!q || seen.has(q[1]) || (T.match(new RegExp('\\b' + q[1] + '\\b', 'g'))?.length ?? 0) < 2) continue; seen.add(q[1]); const type = { sampler2D: names.SAMPLER_2D, sampler3D: names.SAMPLER_3D, samplerCube: names.SAMPLER_CUBE, sampler2DShadow: names.SAMPLER_2D_SHADOW }[m[1]]; if (type && q[2]) l.lists = (l.lists ?? 0) + 1; if (type && !q[2]) l.uniforms.push({ name: q[1], type, size: 1 }); }
    l.name = `${/#define SHADER_NAME (\S+)/.exec(l.parts.join(''))?.[1] ?? '?'} [${[...seen].filter(u => /^u[A-Z]/.test(u)).slice(0, 5).join(' ')}]`; asked.most.push([l.uniforms.length + (l.lists ?? 0), l.name, l.uniforms.map(u => u.name).join(' ')]);
    asked.log('shader', l.name, T.length); };
Object.assign(special, {
  drawElements: (m, n) => { asked.draws++; asked.tris += n / 3; }, drawArrays: (m, f, n) => { asked.draws++; asked.tris += n / 3; }, drawElementsInstanced: (m, n, t, o, k) => { asked.draws++; asked.tris += n * k / 3; }, drawArraysInstanced: (m, f, n, k) => { asked.draws++; asked.tris += n * k / 3; },
  bufferData: (...a) => asked.log('shape', '', a[1]?.byteLength ?? 0, a[1]), bufferSubData: (t, o, d, from, n) => asked.log('part', '', n ? n * d.BYTES_PER_ELEMENT : d?.byteLength ?? 0, d),      // ('part': some of a shape's numbers sent again)
  readPixels: (...a) => { a.find(ArrayBuffer.isView)?.fill?.(128); },
});
for (const k of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D']) special[k] = (...a) => { const im = a.find(x => x && typeof x === 'object' && !ArrayBuffer.isView(x)), w = k === 'texSubImage2D' ? 4 : 3, b = bytes(a); if (im || b) asked.log('picture', im ? dims(im) : `${a[w]}x${a[w + 1]}`, b || (im.width ?? 0) * (im.height ?? 0) * 4, a.find(x => ArrayBuffer.isView(x)) ?? im); };
for (const k of ['SAMPLER_2D', 'SAMPLER_3D', 'SAMPLER_CUBE', 'SAMPLER_2D_SHADOW', 'ACTIVE_UNIFORMS', 'ACTIVE_ATTRIBUTES', 'MAX_TEXTURE_SIZE', 'MAX_CUBE_MAP_TEXTURE_SIZE', 'MAX_RENDERBUFFER_SIZE', 'MAX_SAMPLES', 'FRAMEBUFFER_COMPLETE', 'ALREADY_SIGNALED', 'SIGNALED']) names[k] = ++n;
// ---- what the chip holds: every picture (with its smaller copies), every buffer and depth buffer that has been made and not given back. `asked.held()` → { MB of pictures, shapes, depth, and what they are }
{
  const M = asked.mem = { tex: new Map(), buf: new Map(), rb: new Map() }, at = {}, cur = { unit: 0, b: {}, rb: null }, PX = { RGBA8: 4, SRGB8_ALPHA8: 4, RGBA16F: 8, RGBA32F: 16, R8: 1, RG8: 2, RG16F: 4, R16F: 2, R32F: 4, RG32F: 8, R11F_G11F_B10F: 4, RGB10_A2: 4, RGBA: 4, RED: 1, DEPTH_COMPONENT16: 2, DEPTH_COMPONENT24: 4, DEPTH_COMPONENT32F: 4, DEPTH24_STENCIL8: 4 };
  const word = f => Object.keys(names).find(k => names[k] === f && k in PX) ?? 'RGBA8', wrap = (k, f) => { const was = special[k]; special[k] = (...a) => { f(a); return was?.(...a); }; };
  const cube = t => t === names.TEXTURE_CUBE_MAP || /^TEXTURE_CUBE_MAP_(POS|NEG)/.test(Object.keys(names).find(k => names[k] === t) ?? ''), here = t => at[cur.unit + (cube(t) ? 'cube' : ':' + t)];
  const put = (t, w, h, d, lv, f) => { const o = here(t); if (!o) return; let q = 0; for (let i = 0; i < lv; i++) q += Math.max(1, w >> i) * Math.max(1, h >> i) * (d > 1 ? Math.max(1, d >> i) : 1); const k = word(f), faces = cube(t) ? 6 : 1; M.tex.set(o, { b: q * faces * PX[k], s: `${w}x${h}${d > 1 ? 'x' + d : ''}${faces > 1 ? 'x6' : ''} ${k}${lv > 1 ? ' mips' : ''}`, by: asked.mark }); };
  wrap('activeTexture', a => { cur.unit = a[0]; }); wrap('bindTexture', a => { at[cur.unit + (cube(a[0]) ? 'cube' : ':' + a[0])] = a[1]; }); wrap('deleteTexture', a => M.tex.delete(a[0]));
  wrap('texStorage2D', a => put(a[0], a[3], a[4], 1, a[1], a[2])); wrap('texStorage3D', a => put(a[0], a[3], a[4], a[5], a[1], a[2]));
  wrap('texImage2D', a => { if (a[1] === 0) put(a[0], a.length > 6 ? a[3] : a[5]?.width ?? 0, a.length > 6 ? a[4] : a[5]?.height ?? 0, 1, 1, a[2]); }); wrap('texImage3D', a => { if (a[1] === 0) put(a[0], a[3], a[4], a[5], 1, a[2]); });
  wrap('bindBuffer', a => { cur.b[a[0]] = a[1]; }); wrap('bufferData', a => { const b = cur.b[a[0]]; if (b) M.buf.set(b, { b: typeof a[1] === 'number' ? a[1] : a[1]?.byteLength ?? 0 }); }); wrap('deleteBuffer', a => M.buf.delete(a[0]));
  wrap('bindRenderbuffer', a => { cur.rb = a[1]; }); wrap('renderbufferStorage', a => { if (cur.rb) M.rb.set(cur.rb, { b: a[2] * a[3] * PX[word(a[1])], s: `${a[2]}x${a[3]}` }); }); wrap('renderbufferStorageMultisample', a => { if (cur.rb) M.rb.set(cur.rb, { b: a[3] * a[4] * PX[word(a[2])] * Math.max(1, a[1]), s: `${a[3]}x${a[4]}` }); }); wrap('deleteRenderbuffer', a => M.rb.delete(a[0]));
  asked.held = () => { const sum = m => { let b = 0; for (const x of m.values()) b += x.b; return b / 1048576; }, by = {}; for (const x of M.tex.values()) { const g = by[x.s] ??= [0, 0]; g[0]++; g[1] += x.b / 1048576; } return { pictures: sum(M.tex), n: M.tex.size, shapes: sum(M.buf), depth: sum(M.rb), by: Object.entries(by).sort((a, b) => b[1][1] - a[1][1]) }; };
}
asked.special = special;
Object.assign(names, { SAMPLER_2D: 0x8b5e, SAMPLER_3D: 0x8b5f, SAMPLER_CUBE: 0x8b60, SAMPLER_2D_SHADOW: 0x8b62 });      // (three.js knows these by number)
export const chip = new Proxy({}, { get(_, k) { if (typeof k !== 'string') return undefined; if (Object.hasOwn(_, k)) return _[k];      // (what the game itself lays over the chip: src/few-words.js)
  if (k in special) return special[k]; if (k in E) return E[k]; if (k in names) return names[k]; if (/^[A-Z][A-Z0-9_]+$/.test(k)) return names[k] = ++n; if (k === 'drawingBufferWidth') return W; if (k === 'drawingBufferHeight') return H; if (k === 'canvas') return null; if (/^create/.test(k)) return () => ({}); return () => {}; } });

// ---- the page round it
export function openPage(address = 'http://localhost/index.html?nosw=1', saved = {}) {
  const doc = new El('#document'); parse(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), doc); const ids = new Map(); for (const e of doc.all()) if (e.id) ids.set(e.id, e);
  Object.assign(doc, { getElementById: id => { let e = ids.get(id); if (e) return e; for (const x of doc.all()) if (x.id === id) { ids.set(id, x); return x; } return null; }, createElement: t => new El(t.toLowerCase()), createElementNS: (_, t) => new El(t.toLowerCase()), createTextNode: text, createDocumentFragment: () => new El('#fragment'), visibilityState: 'visible', readyState: 'complete', fullscreenElement: null, fonts: { ready: Promise.resolve(), load: () => Promise.resolve([]), check: () => true }, hasFocus: () => true, activeElement: null });
  Object.defineProperty(doc, 'hidden', { get: () => !!asked.away }); doc.documentElement = doc.querySelector('html') ?? doc; doc.body = doc.querySelector('body') ?? doc; doc.head = doc.querySelector('head') ?? doc;
  const store = new Map(Object.entries(saved)), keep = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), get length() { return store.size; }, key: i => [...store.keys()][i] ?? null }, w = new Heard();
  const url = new URL(address), G = globalThis, set = (k, v) => Object.defineProperty(G, k, { value: v, writable: true, configurable: true });
  G._on = w._on; for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) set(k, w[k].bind(G));
  for (const [k, v] of Object.entries({ window: G, self: G, document: doc, localStorage: keep, sessionStorage: keep, location: { href: address, search: url.search, pathname: url.pathname, hash: '', origin: url.origin, protocol: 'http:', hostname: 'localhost', reload() {} }, innerWidth: W, innerHeight: H, devicePixelRatio: +(process.env.DPR ?? 1), screen: { width: W, height: H, orientation: { type: 'landscape-primary', angle: 0, addEventListener() {}, lock: () => Promise.reject(new Error('no')) } },
    navigator: { userAgent: 'stand-in', language: 'en', onLine: true, maxTouchPoints: 5, getGamepads: () => [], vibrate: () => false, webdriver: true, platform: 'x', storage: {} }, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} }), getComputedStyle: () => soft({ getPropertyValue: () => '0px' }), history: { replaceState() {}, pushState() {} },
    requestAnimationFrame: f => { clock.frames.push(f); return clock.n++; }, cancelAnimationFrame() {}, setTimeout: setT, clearTimeout: clearT, setInterval: () => 0, clearInterval() {}, ResizeObserver: class { observe() {} disconnect() {} unobserve() {} }, IntersectionObserver: class { observe() {} disconnect() {} }, MutationObserver: class { observe() {} disconnect() {} }, PerformanceObserver: class { observe() {} },
    HTMLElement: El, HTMLCanvasElement: El, HTMLImageElement: class {}, HTMLVideoElement: class {}, ImageBitmap: class {}, OffscreenCanvas: undefined, KeyboardEvent: class { constructor(type, o) { Object.assign(this, { type }, o); } }, Event: class { constructor(type, o) { Object.assign(this, { type }, o); } }, CustomEvent: class { constructor(type, o) { Object.assign(this, { type }, o); } }, WebGL2RenderingContext: class {},
    Image: class extends El { constructor() { super('img'); this.naturalWidth = this.naturalHeight = this.width = this.height = 1024; this.complete = false; } set src(v) { this._src = v; setT(() => { this.complete = true; this.dispatchEvent({ type: 'load' }); }, 300); } get src() { return this._src; } decode() { return new Promise(r => setT(r, 320)); } },
    Audio: class extends El { constructor() { super('audio'); this.paused = true; this.volume = 1; this.currentTime = 0; } },
    fetch: async u => { const f = path.join(root, decodeURIComponent(new URL(u, address).pathname)); if (!fs.existsSync(f)) return { ok: false, status: 404, headers: { get: () => null } }; const b = fs.readFileSync(f); return { ok: true, status: 200, headers: { get: () => null }, json: async () => JSON.parse(b), text: async () => b.toString(), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), blob: async () => ({}) }; } })) set(k, v);
  Object.defineProperty(G, 'performance', { value: { now: () => clock.now + (clock.began ? Math.min(cpu() - clock.began, 1e4) : 0), mark() {}, measure() {}, getEntriesByType: () => [], timeOrigin: 0 }, configurable: true, writable: true });
  return { doc, store };
}
// The game itself: src/main.js, or with JOINED=1 the joined files a player's page starts (game/, tools/join.mjs), as index.html would start them. (What the sources read there and then
// in Node, they fetch as a browser does: `process` says it is no Node to them.)
export async function startGame() {
  if (!process.env.JOINED) return import(root + '/src/main.js');
  globalThis.process = Object.create(process, { versions: { value: {} } }); globalThis.__joined = JSON.parse(/window\.__joined = (\{[\s\S]*?\});<\/script>/.exec(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))[1]);
  return import(path.join(root, 'game', globalThis.__joined.main));
}
export const cpu = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };      // (the processor's own time: other programs' turns are not in it)
// one frame: what is due is called, then the page's frame. Gives the milliseconds of script it took.
export const slow = [];      // (SLOW=<file>: when each frame began and ended, for laying beside a --cpu-prof of the run)
if (process.env.SLOW) process.on('exit', () => fs.writeFileSync(process.env.SLOW, JSON.stringify(slow)));
export async function frame(ms = 1000 / 60) {
  clock.now += ms; const t = clock.began = cpu(), h0 = process.env.SLOW ? Number(process.hrtime.bigint() / 1000n) : 0;
  for (const d of clock.timers.filter(x => x.at <= clock.now)) { clearT(d.id); d.f(); }
  for (const f of clock.frames.splice(0)) f(clock.now);
  const took = cpu() - t; clock.began = 0; if (process.env.SLOW) slow.push([asked.mark ?? '', asked.at ?? 0, took, h0, Number(process.hrtime.bigint() / 1000n)]); await new Promise(r => setImmediate(r)); return took;
}
