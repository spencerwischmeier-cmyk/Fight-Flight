// A stand-in canvas that writes an SVG, for looking at the display without a browser (tools/hudlook.mjs, tools/hudland.mjs).
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export class Ctx {
  constructor() { this.out = []; this.m = [1, 0, 0, 1, 0, 0]; this.stack = []; this.d = ''; this.n = 0; this.calls = 0; Object.assign(this, { strokeStyle: '#fff', fillStyle: '#fff', lineWidth: 1, globalAlpha: 1, font: '11px sans-serif', textAlign: 'center', textBaseline: 'middle', clipId: '' }); }
  save() { this.stack.push({ m: [...this.m], s: this.strokeStyle, f: this.fillStyle, w: this.lineWidth, a: this.globalAlpha, t: this._font, l: this.textAlign, b: this.textBaseline, c: this.clipId }); }
  restore() { const o = this.stack.pop(); if (o) Object.assign(this, { m: o.m, strokeStyle: o.s, fillStyle: o.f, lineWidth: o.w, globalAlpha: o.a, _font: o.t, textAlign: o.l, textBaseline: o.b, clipId: o.c }); }
  get font() { return this._font; } set font(f) { this._font = f; }          // (as a real canvas has it: src/hud-size.js puts its own in front)
  setTransform(a, b, c, d, e, f) { this.m = [a, b, c, d, e, f]; }
  _mul(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  translate(x, y) { this._mul(1, 0, 0, 1, x, y); } scale(x, y) { this._mul(x, 0, 0, y, 0, 0); } rotate(a) { const c = Math.cos(a), s = Math.sin(a); this._mul(c, s, -s, c, 0, 0); }
  P(x, y) { const m = this.m; return `${(m[0] * x + m[2] * y + m[4]).toFixed(1)} ${(m[1] * x + m[3] * y + m[5]).toFixed(1)}`; }
  beginPath() { this.d = ''; } moveTo(x, y) { this.d += `M${this.P(x, y)}`; } lineTo(x, y) { this.d += (this.d ? 'L' : 'M') + this.P(x, y); } closePath() { this.d += 'Z'; }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  arc(x, y, r, a, b, ccw) { if (b - a > 6.28) b = a + 6.28; const k = Math.max(6, Math.ceil(Math.abs(b - a) * 5)); for (let i = 0; i <= k; i++) { const t = a + (b - a) * i / k; this.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } }
  ellipse(x, y, rx, ry) { for (let i = 0; i <= 24; i++) this.lineTo(x + Math.cos(i / 24 * 6.283) * rx, y + Math.sin(i / 24 * 6.283) * ry); }
  quadraticCurveTo(a, b, x, y) { this.d += `Q${this.P(a, b)} ${this.P(x, y)}`; }
  _w() { return this.lineWidth * Math.hypot(this.m[0], this.m[1]); } _c() { return `opacity="${this.globalAlpha}"${this.clipId ? ` clip-path="url(#${this.clipId})"` : ''}`; }
  stroke() { this.calls++; if (this.d) this.out.push(`<path d="${this.d}" fill="none" stroke="${this.strokeStyle}" stroke-width="${this._w().toFixed(2)}" ${this._c()}/>`); }
  fill() { this.calls++; if (this.d) this.out.push(`<path d="${this.d}" fill="${this.fillStyle}" ${this._c()}/>`); }
  clip() { this.clipId = `c${Ctx.id = (Ctx.id ?? 0) + 1}`; this.out.push(`<clipPath id="${this.clipId}"><path d="${this.d}"/></clipPath>`); }
  fillRect(x, y, w, h) { const d = this.d; this.d = ''; this.rect(x, y, w, h); this.fill(); this.d = d; } strokeRect(x, y, w, h) { const d = this.d; this.d = ''; this.rect(x, y, w, h); this.stroke(); this.d = d; }
  clearRect() { this.out = []; this.calls = 0; } setLineDash() {} drawImage(im, x, y, w, h) { const a = this.globalAlpha, f = this.fillStyle; this.calls++; this.fillStyle = 'rgba(168,186,140,0.5)'; this.beginPath(); this.arc(x + w / 2, y + h / 2, w * 0.33, 0, 7); this.fill(); this.fillStyle = f; this.globalAlpha = a; }
  measureText(t) { return { width: String(t).length * this._px() * 0.6 }; } _px() { return +(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 11); }
  _t(t, x, y, how) { this.calls++; const m = this.m, up = this.textBaseline === 'middle' ? this._px() * 0.35 : this.textBaseline === 'top' ? this._px() * 0.8 : 0; this.out.push(`<text transform="matrix(${m.join(' ')})" x="${x}" y="${y + up}" font-family="DejaVu Sans Condensed,Arial" font-size="${this._px()}" font-weight="${/^\d+/.exec(this.font)?.[0] ?? 400}" text-anchor="${{ left: 'start', right: 'end' }[this.textAlign] ?? 'middle'}" ${how} ${this._c()}>${esc(t)}</text>`); }
  fillText(t, x, y) { this._t(t, x, y, `fill="${this.fillStyle}"`); } strokeText(t, x, y) { this._t(t, x, y, `fill="none" stroke="${this.strokeStyle}" stroke-width="${this.lineWidth}"`); }
}
