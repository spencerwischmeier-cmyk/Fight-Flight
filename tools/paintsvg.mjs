// The painter (src/jet-paint.js) without a browser: a stand-in canvas that writes down what is drawn as SVG and has librsvg draw it.
// installPage() gives the painter its page; sheetsOf(id, scheme) paints an aircraft and gives { c, o, n }: raw RGBA of the colour
// (2048), roughness (1024) and normal (2048) sheets. Used by tools/skinview.mjs ("sheet": 1). Alone it saves the three as pictures:
//   node tools/paintsvg.mjs shots/sheet.png sf26 [paint] [x y w h of the 2048 colour sheet] [c|o|n]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const TMP = path.resolve(import.meta.dirname, '../shots/glsl' + (process.env.LANE ?? '')); fs.mkdirSync(TMP, { recursive: true });
const N = v => (Math.round(v * 1e4) / 1e4).toString(), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// (a PNG by hand: a stain is asked for thirty times, and starting another program for each is what took the time)
function png(w, h, px) { const T = zlib.crc32 ?? (b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; }), raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(px.buffer, px.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const part = (n, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(n, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(T(b.subarray(4, 8 + d.length)) >>> 0, 8 + d.length); return b; }, hd = Buffer.alloc(13); hd.writeUInt32BE(w); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', hd), part('IDAT', zlib.deflateSync(raw, { level: 1 })), part('IEND', Buffer.alloc(0))]); }
let ids = 0;
class Grad { constructor(kind, a) { this.kind = kind; this.a = a; this.stops = []; } addColorStop(t, c) { this.stops.push([t, c]); }
  svg(id) { const a = this.a.map(N), s = this.stops.map(([t, c]) => `<stop offset="${t}" stop-color="${c}"/>`).join('');
    return this.kind === 'l' ? `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}">${s}</linearGradient>` : `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${a[3]}" cy="${a[4]}" r="${a[5]}">${s}</radialGradient>`; } }
class Ctx {
  constructor(c) { this.canvas = c; this.reset(); }
  reset() { this.out = []; this.holes = null; this.defs = []; this.stack = []; this.m = [1, 0, 0, 1, 0, 0]; this.d = ''; this.clipId = ''; this.last = null; this.dash = []; Object.assign(this, { strokeStyle: '#000', fillStyle: '#000', lineWidth: 1, globalAlpha: 1, lineDashOffset: 0, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', lineCap: 'butt', lineJoin: 'miter', globalCompositeOperation: 'source-over', filter: 'none' }); this.px = null; }
  save() { const { m, clipId, dash, strokeStyle, fillStyle, lineWidth, globalAlpha, lineDashOffset, font, textAlign, textBaseline, lineCap, lineJoin, globalCompositeOperation } = this; this.stack.push({ m: [...m], clipId, dash, strokeStyle, fillStyle, lineWidth, globalAlpha, lineDashOffset, font, textAlign, textBaseline, lineCap, lineJoin, globalCompositeOperation }); }
  restore() { const o = this.stack.pop(); if (o) Object.assign(this, o); }
  setTransform(a, b, c, d, e, f) { this.m = [a, b, c, d, e, f]; }
  transform(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  translate(x, y) { this.transform(1, 0, 0, 1, x, y); } scale(x, y) { this.transform(x, 0, 0, y, 0, 0); } rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.transform(c, s, -s, c, 0, 0); }
  beginPath() { this.d = ''; } moveTo(x, y) { this.d += `M${N(x)} ${N(y)}`; } lineTo(x, y) { this.d += `${this.d ? 'L' : 'M'}${N(x)} ${N(y)}`; } closePath() { this.d += 'Z'; }
  rect(x, y, w, h) { this.d += `M${N(x)} ${N(y)}h${N(w)}v${N(h)}h${N(-w)}Z`; } quadraticCurveTo(a, b, x, y) { this.d += `Q${N(a)} ${N(b)} ${N(x)} ${N(y)}`; } bezierCurveTo(a, b, c, d, x, y) { this.d += `C${N(a)} ${N(b)} ${N(c)} ${N(d)} ${N(x)} ${N(y)}`; }
  ellipse(x, y, rx, ry, rot, a, b) { const n = 28, k = Math.min(6.2832, Math.abs(b - a)) * Math.sign(b - a || 1), c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i <= n; i++) { const t = a + k * i / n, p = Math.cos(t) * rx, q = Math.sin(t) * ry; i || !this.d ? this.lineTo(x + p * c - q * s, y + p * s + q * c) : this.moveTo(x + p * c - q * s, y + p * s + q * c); } }
  arc(x, y, r, a, b) { this.ellipse(x, y, r, r, 0, a, b); }
  setLineDash(d) { this.dash = d; }
  createLinearGradient(...a) { return new Grad('l', a); } createRadialGradient(...a) { return new Grad('r', a); }
  // (what is drawn as a hole, `destination-out`, goes on a sheet of its own, black on white: the alpha. What later covers a hole does not close it here, as it does in a browser)
  _put(s) { const key = this.clipId; if (this._skip()) { if (this.canvas.width > 1024) (this.holes ??= []).push(key ? `<g clip-path="url(#${key})">${s}</g>` : s); return; } if (this.last !== key) { if (this.last) this.out.push('</g>'); if (key) this.out.push(`<g clip-path="url(#${key})">`); this.last = key; } this.out.push(s); }
  _paint(p) { if (!(p instanceof Grad)) return p; const id = 'g' + ++ids; this._put(p.svg(id)); return `url(#${id})`; }
  _c() { const o = this.globalCompositeOperation; return `transform="matrix(${this.m.map(N).join(' ')})"${this.globalAlpha < 1 ? ` opacity="${N(Math.max(0, this.globalAlpha))}"` : ''}${o === 'lighter' ? ' style="mix-blend-mode:screen"' : ''}`; }
  _skip() { return this.globalCompositeOperation.startsWith('destination'); }
  fill() { if (this.d) this._put(`<path d="${this.d}" fill="${this._paint(this.fillStyle)}" ${this._c()}/>`); }
  stroke() { if (!this.d) return; const d = this.dash.length ? ` stroke-dasharray="${this.dash.map(N).join(' ')}" stroke-dashoffset="${N(this.lineDashOffset)}"` : ''; this._put(`<path d="${this.d}" fill="none" stroke="${this._paint(this.strokeStyle)}" stroke-width="${N(this.lineWidth)}" stroke-linecap="${this.lineCap}" stroke-linejoin="${this.lineJoin}"${d} ${this._c()}/>`); }
  clip() { const id = 'c' + ++ids, d = this.d || 'M0 0'; if (this.last) { this.out.push('</g>'); this.last = null; } const def = `<clipPath id="${id}"${this.clipId ? ` clip-path="url(#${this.clipId})"` : ''}><path d="${d}" transform="matrix(${this.m.map(N).join(' ')})"/></clipPath>`; this.out.push(def); this.defs.push(def); this.clipId = id; this.last = null; }
  fillRect(x, y, w, h) { const d = this.d; this.d = ''; this.rect(x, y, w, h); this.fill(); this.d = d; } strokeRect(x, y, w, h) { const d = this.d; this.d = ''; this.rect(x, y, w, h); this.stroke(); this.d = d; } clearRect() {}
  fillText(t, x, y) { const s = +(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 10), up = this.textBaseline === 'middle' ? s * 0.35 : 0; this._put(`<text x="${N(x)}" y="${N(y + up)}" font-family="Liberation Sans Narrow,DejaVu Sans Condensed,Arial" font-weight="700" font-size="${s}" text-anchor="${{ left: 'start', start: 'start', center: 'middle', right: 'end' }[this.textAlign]}" fill="${this._paint(this.fillStyle)}" ${this._c()}>${esc(t)}</text>`); }
  strokeText() {} measureText(t) { return { width: String(t).length * 5 }; }
  drawImage(im, x, y, w = im.width, h = im.height) { const u = im._uri?.(); if (u) this._put(`<image href="${u}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" ${this._c().replace('matrix(', 'matrix(').replace(/transform="(matrix\([^)]*\))"/, `transform="$1 translate(${N(x)} ${N(y)}) scale(${N(w)} ${N(h)})"`)}/>`); }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData(im, x, y) { const c = this.canvas; (this.px ??= new Uint8ClampedArray(c.width * c.height * 4)).set(im.data, y * c.width * 4); this.uri = null; }
  getImageData() { return { data: this.canvas.raw() }; }
}
class Canvas {
  constructor() { this._w = this._h = 8; this.style = {}; this.g = new Ctx(this); }
  get width() { return this._w; } set width(v) { this._w = v; if (v) this.g.reset(); } get height() { return this._h; } set height(v) { this._h = v; if (v) this.g.reset(); }
  getContext() { return this.g; }
  raw() { const g = this.g; if (g.px) return g.px; const px = this._draw(g.out.join('') + (g.last ? '</g>' : ''));
    if (g.holes) { const a = this._draw(`<rect width="${this._w}" height="${this._h}" fill="#fff"/>` + g.defs.join('') + g.holes.join('').replace(/fill="(?!none)[^"]*"/g, m => m.includes('rgba') ? m : 'fill="#000"')); for (let i = 0; i < a.length; i += 4) px[i + 3] = a[i]; }
    return px; }
  _draw(body) { const f = path.join(TMP, `sheet${++ids}`);
    fs.writeFileSync(f + '.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${this._w}" height="${this._h}"><g style="isolation:isolate">${body}</g></svg>`);
    let r = spawnSync('rsvg-convert', ['--unlimited', '-o', f + '.png', f + '.svg'], { encoding: 'utf8' }); if (r.status !== 0) throw Error(r.stderr?.slice(0, 400));
    r = spawnSync('convert', [f + '.png', '-depth', '8', 'rgba:-'], { maxBuffer: 1 << 28 }); fs.unlinkSync(f + '.svg'); fs.unlinkSync(f + '.png'); return new Uint8ClampedArray(r.stdout); }
  _uri() { const g = this.g; if (g.uri) return g.uri; if (!g.px && !g.out.length) return null; return g.uri = 'data:image/png;base64,' + png(this._w, this._h, this.raw()).toString('base64'); }
}
export function installPage() { globalThis.document = { createElement: () => new Canvas(), fonts: null }; }
export async function sheetsOf(id, scheme = {}) {
  installPage();
  const { buildAircraft } = await import('../src/aircraft/index.js'), { paintJet, paintNozzle } = await import('../src/jet-paint.js'), M = await import('../src/jet-mount.js'), { paintFor } = await import('../src/paint-own.js');
  const model = typeof id === 'string' ? buildAircraft(id) : id, s = typeof scheme === 'string' ? paintFor(scheme, model.id) : scheme;
  const mk = n => { const c = new Canvas(); c.width = c.height = n; return c; }, c = mk(2048), o = mk(1024), n = mk(2048);
  const { outlinesOnSheet } = await import('../src/aircraft/sheet.js'), { sidePlan } = await import('../src/paint-marks.js');
  paintJet({}, s, c, outlinesOnSheet({ ...model.paint, gun: M.gunPlan(model), glass: M.glassPlan(model), gear: M.gearPlan(model), side: sidePlan(model) }), { o, n });
  const z = paintNozzle().image;
  return { c: c.raw(), o: o.raw(), n: n.raw(), nozzle: { w: z.width, h: z.height, px: z.raw() } };
}
if (process.argv[1]?.endsWith('paintsvg.mjs')) {
  const [, , out = 'shots/sheet.png', id = 'sf26', paint = 'grey', x = 0, y = 0, w = 2048, h = 2048, which = 'c'] = process.argv, t0 = Date.now();
  const s = await sheetsOf(id, paint), k = which === 'o' ? 2 : 1;
  spawnSync('convert', ['-size', `${2048 / k}x${2048 / k}`, '-depth', '8', 'rgba:-', '-alpha', 'off', '-crop', `${w / k}x${h / k}+${x / k}+${y / k}`, '+repage', out], { input: Buffer.from(s[which]) });
  console.log(out, Date.now() - t0, 'ms');
}
