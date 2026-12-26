// What a paint scheme can ask for besides flat shapes: a pattern that fits itself to the aircraft's own outlines, coloured
// wing tips and trailing edges, and a badge. Drawn by jet-paint.js on the colour sheet, in its measure (metres; on 'top'
// and 'bottom' [x, z], z from nose to tail; on 'fin' [z, height]). Only a 2d context is asked for; the paint shop
// (paint-shop.js) draws its badge buttons with the same `drawBadge`.

export const PATTERNS = ['plain', 'twotone', 'splinter', 'stripes', 'waves', 'digital', 'metal'];
export const EDGES = ['none', 'tips', 'tail', 'both'];
export const BADGES = ['none', 'ring', 'flame', 'bolt', 'peaks', 'wave', 'wolf', 'kestrel', 'lantern', 'anchor', 'crown', 'spear', 'comet', 'stag', 'ram', 'owl', 'compass', 'hornet', 'orca'];      // (add at the end: a design keeps the place)

// ---- colours: '#rrggbb' in and out
const parts = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const hex = v => '#' + v.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const p = parts(a), q = parts(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
export const luma = c => { const [r, g, b] = parts(c); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
export const rgba = (c, a) => `rgba(${parts(c).join(',')},${a})`;
// Paint is never as loud or as black as a screen: pull a colour toward what a tin of it looks like out of doors.
export function asPaint(c) {
  const p = parts(c), l = p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11, spread = Math.max(...p) - Math.min(...p), k = spread > 150 ? 150 / spread : 1;
  const dull = p.map(v => l + (v - l) * k), top = Math.max(...dull), low = Math.min(...dull);
  const up = low < 18 ? 18 - low : 0, down = top > 234 ? 234 / top : 1;
  return hex(dull.map(v => (v + up) * down));
}

// ---- small dice and a smooth random field, the same every time
function dice(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const cell = (i, j, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 69069) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function field(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (cell(i, j, s) * (1 - a) + cell(i + 1, j, s) * a) * (1 - b) + (cell(i, j + 1, s) * (1 - a) + cell(i + 1, j + 1, s) * a) * b;
}
export const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const path = (g, pts, close = true) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); };
const BOX = { top: [-7.2, -10.5, 14.4, 21], bottom: [-7.2, -10.5, 14.4, 21], fin: [3.4, -0.25, 5.8, 3.35] };

// A colour laid on through a small mask: `fn(x, y)` says how much of it there is (0 to 1) at each cell of `size` metres.
// Stretched smoothly the edge is as soft as a spray gun's (about two cells); not smoothed, it is squares of cloth.
export function spray(g, where, size, col, fn, soft = true) {
  const [x0, y0, w, h] = BOX[where], n = Math.ceil(w / size), m = Math.ceil(h / size), c = document.createElement('canvas');
  c.width = n; c.height = m;
  const q = c.getContext('2d'), im = q.createImageData(n, m), d = im.data, [r, gr, b] = parts(col);
  for (let j = 0, o = 0; j < m; j++) for (let i = 0; i < n; i++, o += 4) {
    d[o] = r; d[o + 1] = gr; d[o + 2] = b; d[o + 3] = 255 * fn(x0 + (i + 0.5) * size, y0 + (j + 0.5) * size, i, j);
  }
  q.putImageData(im, 0, 0);
  const was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = soft;
  g.drawImage(c, x0, y0, n * size, m * size);
  g.imageSmoothingEnabled = was; c.width = c.height = 0;
}

// The measures every pattern needs, whatever the aircraft: how far out the wing goes, where its root is, and so on.
export function sizes(P) {
  const W = P.WING, T = P.TAIL, span = Math.max(...W.map(p => Math.abs(p[0])));
  const out = { span, nose: P.NOSE_Z, tail: P.TAIL_Z, root: W[0][1], back: W[4][1], sweep: (W[1][1] - W[0][1]) / Math.max(0.5, Math.abs(W[1][0] - W[0][0])) };
  if (T) { const z = T.map(p => p[0]), y = T.map(p => p[1]); out.fin = { z0: Math.min(...z), z1: Math.max(...z), top: Math.max(...y), lean: (T[1][0] - T[0][0]) / Math.max(0.5, T[1][1] - T[0][1]) }; }
  return out;
}

// scheme.pattern = { kind, a: the main colour (already on), b: the second, c: the trim, seed }
export function drawPattern(g, where, scheme, P) {
  const p = scheme.pattern, S = sizes(P), fin = where === 'fin', seed = p.seed ?? 5, F = S.fin ?? { z0: 4, z1: 9, top: 2.7, lean: 0.8 };
  if (p.kind === 'twotone') {
    if (where === 'bottom') return;
    // broad soft-edged areas, as grey fighters wear them: outer wings, nose, tail, the top of the fin
    const wob = (x, y) => (field(x * 0.8 + 40, y * 0.8 + 40, seed) - 0.5) * 0.9;
    spray(g, where, 0.1, p.b, fin ? (z, h) => step(-0.12, 0.12, h - F.top * 0.62 + (z - F.z0) * 0.08 + wob(z, h) * 0.3)
      : (x, z) => { x = Math.abs(x); const k = wob(x, z);
        return Math.max(step(-0.14, 0.14, x - S.span * 0.56 - (z - S.root) * 0.1 + k * 0.5), step(-0.14, 0.14, S.nose + 2.7 - x * 1.2 - z + k * 0.4), step(-0.14, 0.14, z - S.tail + 2.3 - x * 0.45 + k * 0.4)); });
  } else if (p.kind === 'waves') {
    if (where === 'bottom') return;
    // bands sprayed freehand across the whole aircraft, wandering as they go
    spray(g, where, 0.09, p.b, (x, z) => { const y = fin ? -z * 1.3 : z, u = fin ? x * 0.9 : x;
      return step(-0.17, 0.17, Math.sin(y * 1.02 + u * 0.42 + 5.4 * field(u * 0.34 + 9, y * 0.24 + 9, seed) + 1.2 * field(u * 0.9, y * 0.8 + 30, seed + 1)) + 0.05); });
    if (p.d) spray(g, where, 0.09, p.d, (x, z) => { const y = fin ? -z * 1.3 : z; return step(-0.1, 0.1, field(x * 0.42 + 70, y * 0.36 + 70, seed + 2) - 0.68); });
  } else if (p.kind === 'digital') {
    if (where === 'bottom') return;
    // the same sort of patches, made of squares: big ones first, their edges broken up by small ones
    const size = 0.17, blob = (i, j, s) => field(i * size * 0.55 + 20, j * size * 0.42 + 20, s) + (cell(i >> 1, j >> 1, s) - 0.5) * 0.2 + (cell(i, j, s + 9) - 0.5) * 0.12;
    spray(g, where, size, p.b, (x, y, i, j) => (blob(i, j, seed) > 0.53 ? 1 : 0), false);
    spray(g, where, size, mix(p.a, p.b, 0.5), (x, y, i, j) => (blob(i, j, seed + 3) > 0.64 ? 1 : 0), false);
    spray(g, where, size, mix(luma(p.a) < luma(p.b) ? p.a : p.b, '#15181b', 0.35), (x, y, i, j) => (blob(i, j, seed + 6) > 0.74 ? 1 : 0), false);
  } else if (p.kind === 'splinter') {
    if (where === 'bottom') return;
    // hard-edged shards, long ones lying across the airflow, each scattered in its own patch so none leaves a bald side
    const R = dice(seed * 31 + (fin ? 7 : 0)), cols = [p.b, mix(p.a, p.b, 0.52), p.b, p.d ?? mix(p.a, p.b, 0.52)], nx = fin ? 3 : 4, ny = fin ? 2 : 6;
    const [x0, y0, w, h] = fin ? [F.z0, 0, F.z1 - F.z0, F.top] : [-S.span, S.nose + 0.4, S.span * 2, S.tail - S.nose];
    let k = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const cx = x0 + w * (i + 0.1 + R() * 0.8) / nx, cy = y0 + h * (j + 0.1 + R() * 0.8) / ny, r = (fin ? 0.95 : 1.75) * (0.7 + R() * 0.6), turn = R() * 6.28, long = 1.15 + R() * 0.6, lie = 0.5 + R() * 0.9, n = 3 + (R() < 0.6 ? 1 : 0), pts = [];
      for (let q = 0; q < n; q++) { const a = turn + (q + R() * 0.4) * 6.283 / n, u = Math.cos(a) * r * long, v = Math.sin(a) * r / long; pts.push([cx + u * Math.cos(lie) - v * Math.sin(lie), cy + u * Math.sin(lie) + v * Math.cos(lie)]); }
      g.fillStyle = cols[k++ % cols.length]; path(g, pts); g.fill();
    }
  } else if (p.kind === 'stripes') {
    // two swept bands from the spine to the wing tips, a thin line of the trim along each, and one up the fin
    const bar = (z, wide, col) => { g.fillStyle = col; const k = fin ? F.lean : lean;
      if (fin) { path(g, [[z, -0.4], [z + wide, -0.4], [z + wide + k * 3.6, 3.2], [z + k * 3.6, 3.2]]); g.fill(); }
      else for (const s of [1, -1]) { path(g, [[0, z], [s * 7.4, z + 7.4 * k], [s * 7.4, z + 7.4 * k + wide], [0, z + wide]]); g.fill(); } };
    // (ahead of the badge and the number on the wing, behind them on the fin: they are never lost in a band)
    const lean = Math.max(0.55, Math.min(1.1, S.sweep)), M = P.mark, FM = P.finMark, k = fin ? 0.55 : 1;
    const at = fin ? (FM ? FM.x + 0.55 - F.lean * (FM.y + 0.4) : F.z0 + (F.z1 - F.z0) * 0.34) : Math.min(S.root - 0.7, M ? M.z - 3.5 - Math.abs(M.x) * lean : 99);
    bar(at, 1.7 * k, p.b); bar(at + 1.86 * k, 0.2 * k, p.c); bar(at + 2.3 * k, 0.62 * k, p.b);
    if (!fin) { g.fillStyle = p.b; path(g, [[-2, S.nose - 0.5], [2, S.nose - 0.5], [2, S.nose + 1.2], [0, S.nose + 2.2], [-2, S.nose + 1.2]]); g.fill(); }
  } else if (p.kind === 'metal') {
    // polished skin: no two sheets of it off the same roll, the main colour on the nose, the fin and a band at the tail
    const R = dice(seed * 17 + (fin ? 3 : where === 'top' ? 0 : 1)), [x0, y0, w, h] = BOX[where], nx = fin ? 5 : 11, ny = fin ? 3 : 17;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const t = R(), x = x0 + w * i / nx, y = y0 + h * j / ny + (i % 2) * 0.4;
      g.fillStyle = t < 0.5 ? `rgba(60,66,74,${0.44 * (0.5 - t)})` : t > 0.9 ? 'rgba(150,132,104,0.24)' : `rgba(250,252,255,${0.5 * (t - 0.5)})`; g.fillRect(x, y, w / nx, h / ny);
    }
    if (fin) { g.fillStyle = p.b; path(g, [[3, F.top * 0.36], [9.4, F.top * 0.36], [9.4, 3.4], [3, 3.4]]); g.fill(); g.fillStyle = p.c; g.fillRect(3, F.top * 0.36 - 0.09, 6.4, 0.09); }
    else {
      g.fillStyle = p.b; path(g, [[-2, S.nose - 0.5], [2, S.nose - 0.5], [2, S.nose + 1.5], [0, S.nose + 2.3], [-2, S.nose + 1.5]]); g.fill();
      g.fillRect(-7.4, S.tail - 1.5, 14.8, 0.55); g.fillStyle = p.c; g.fillRect(-7.4, S.tail - 1.68, 14.8, 0.1);
      if (where === 'top') { g.fillStyle = '#2b2f33'; path(g, [[-0.34, S.nose + 1.4], [0.34, S.nose + 1.4], [0.42, S.nose + 5], [-0.42, S.nose + 5]]); g.fill(); }      // (no glare in the pilot's eyes)
    }
  }
}

// scheme.edge = { col, tips, tail }: the last half metre of the wings and the fin, or a band along what trails
export function drawEdges(g, where, scheme, P) {
  const { col, tips, tail } = scheme.edge, S = sizes(P), W = P.WING, T = P.TAIL;
  const band = (clip, pts, wide) => { g.save(); path(g, clip); g.clip(); path(g, pts, false); g.lineJoin = 'miter'; g.strokeStyle = col; g.lineWidth = wide * 2; g.stroke(); g.restore(); };
  g.fillStyle = col;
  if (where === 'fin') {
    if (!T) return;
    if (tips) g.fillRect(3, Math.max(S.fin.top - 0.34, (P.finMark?.ry ?? 0) + 0.31), 6.5, 1);
    if (tail) band(P.tailFull ?? T, [T[2], T[3]], 0.3);
    return;
  }
  for (const s of [1, -1]) {
    const flip = l => l.map(p => [p[0] * s, p[1]]);
    if (tips) g.fillRect(s > 0 ? S.span - 0.5 : -S.span - 0.6, -11, 1.1, 22);
    if (tail) { band(flip(P.wingFull ?? W), flip([W[2], W[3], W[4]]), 0.3); if (P.STAB) band(flip(P.STAB), flip([P.STAB[2], P.STAB[3]]), 0.24); }
  }
}

// ---- badges: invented, one colour, drawn in a box from -1 to 1 with y down the page and the front to the left
const poly = (...n) => { const out = []; for (let i = 0; i < n.length; i += 2) out.push([n[i], n[i + 1]]); return out; };
const SHAPES = {
  bolt: [poly(0.3, -1, -0.55, 0.14, -0.06, 0.14, -0.34, 1, 0.58, -0.26, 0.08, -0.26)],
  peaks: [poly(-1, 0.62, -0.32, -0.62, 0.02, -0.02, 0.3, -0.42, 1, 0.62), poly(-0.32, -0.3, -0.53, 0.1, -0.36, 0.0, -0.26, 0.14, -0.12, 0.06)],
  crown: [poly(-0.9, 0.5, -1, -0.5, -0.48, 0, 0, -0.78, 0.48, 0, 1, -0.5, 0.9, 0.5), poly(-0.9, 0.64, 0.9, 0.64, 0.9, 0.86, -0.9, 0.86)],
  spear: [poly(0, -1, 0.32, -0.3, 0.09, -0.12, 0.09, 1, -0.09, 1, -0.09, -0.12, -0.32, -0.3), poly(-0.62, 0.02, -0.2, 0.14, -0.2, 0.36, -0.62, 0.62), poly(0.62, 0.02, 0.2, 0.14, 0.2, 0.36, 0.62, 0.62)],
  // a wolf's head from the front
  wolf: [poly(-0.86, -0.95, -0.34, -0.5, 0.34, -0.5, 0.86, -0.95, 0.84, -0.05, 0.98, 0.3, 0.5, 0.36, 0.2, 0.92, -0.2, 0.92, -0.5, 0.36, -0.98, 0.3, -0.84, -0.05), poly(-0.58, -0.1, -0.14, 0.14, -0.5, 0.16), poly(0.58, -0.1, 0.14, 0.14, 0.5, 0.16), poly(-0.14, 0.62, 0.14, 0.62, 0, 0.78)],
  // a small falcon stooping to the left, wings half shut
  kestrel: [poly(-1, 0.3, -0.7, 0, -0.34, -0.02, 0.1, -0.5, 0.86, -0.92, 0.6, -0.46, 0.94, -0.52, 0.52, -0.1, 0.84, -0.1, 0.36, 0.2, 0.98, 0.56, 0.86, 0.72, 0.2, 0.5, -0.2, 0.86, -0.24, 0.5, -0.56, 0.34, -0.78, 0.36)],
  lantern: [poly(-0.42, -0.5, 0.42, -0.5, 0.56, 0.62, -0.56, 0.62), poly(-0.26, -0.32, 0.26, -0.32, 0.36, 0.46, -0.36, 0.46), poly(0, -0.2, 0.17, 0.16, 0, 0.36, -0.17, 0.16), poly(-0.66, 0.72, 0.66, 0.72, 0.66, 0.92, -0.66, 0.92), poly(-0.3, -0.58, 0.3, -0.58, 0.12, -0.8, -0.12, -0.8)],
};
// Six more (round 13), with curves. Written as strokes of a pen (M L Q C Z, as in an SVG picture) and turned once, when first
// drawn, into plain outlines: solid pieces all wound one way and holes the other, laid down in ONE fill, so pieces may lie
// over each other and a see-through colour still comes out even. `half`: only the right half is written, the left mirrors it.
const trace = d => {
  const out = []; let at = [0, 0];
  for (const [, c, n] of d.matchAll(/([MLQC])([^MLQCZ]*)/g)) {
    const v = n.trim().split(/[\s,]+/).map(Number);
    if (c === 'M' || c === 'L') for (let i = 0; i < v.length; i += 2) out.push(at = [v[i], v[i + 1]]);
    else for (let i = 0, m = c === 'Q' ? 4 : 6; i < v.length; i += m) {
      const b = [at, ...Array.from({ length: m / 2 }, (_, j) => [v[i + j * 2], v[i + j * 2 + 1]])];
      for (let k = 1; k <= 12; k++) { let q = b; while (q.length > 1) q = q.slice(1).map((p, j) => [q[j][0] + (p[0] - q[j][0]) * k / 12, q[j][1] + (p[1] - q[j][1]) * k / 12]); out.push(q[0]); }
      at = b[b.length - 1];
    }
  }
  return out;
};
// a horn or an antler: a line that starts `w0` wide and ends `w1` wide
const horn = (line, w0, w1) => {
  const n = line.length, off = s => line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = s * (w0 + (w1 - w0) * i / (n - 1)) / 2; return [p[0] - (b[1] - a[1]) / l * w, p[1] + (b[0] - a[0]) / l * w]; });
  return [...off(1), ...off(-1).reverse()];
};
const spiral = (x, y, a0, a1, r0, r1, n = 40) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = a0 + (a1 - a0) * t, r = r0 + (r1 - r0) * t; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const disc = (x, y, r, n = 24) => spiral(x, y, 0, 2 * Math.PI * (n - 1) / n, r, r, n);
const DRAWN = {
  stag: () => ({ half: true, solid: [trace('M0 -0.16 L0.15 -0.2 L0.2 -0.06 C0.34 -0.2 0.46 -0.22 0.6 -0.2 C0.54 0 0.42 0.1 0.24 0.1 L0.2 0.4 C0.18 0.56 0.17 0.66 0.16 0.78 C0.14 0.92 0.08 0.98 0 0.98'),
    horn(trace('M0.08 -0.16 C0.16 -0.52 0.86 -0.3 0.66 -1'), 0.13, 0.03), horn(trace('M0.32 -0.4 C0.36 -0.52 0.26 -0.66 0.32 -0.92'), 0.09, 0.02), horn(trace('M0.6 -0.5 C0.78 -0.46 0.94 -0.54 0.98 -0.8'), 0.09, 0.02), horn(trace('M0.12 -0.28 C0.12 -0.4 0.06 -0.44 0.08 -0.62'), 0.08, 0.02)],
    hole: [trace('M0.08 0.16 L0.18 0.08 L0.16 0.22'), trace('M0 0.78 L0.08 0.74 L0.05 0.84 L0 0.88'), trace('M0.3 -0.02 C0.38 -0.1 0.44 -0.12 0.5 -0.13 C0.46 -0.02 0.4 0.02 0.3 0.03')] }),
  ram: () => { const h = spiral(0.54, -0.14, -2.7, 3.6, 0.44, 0.13), w = i => 0.32 + (0.05 - 0.32) * i / 39;
    return { half: true, solid: [trace('M0 -0.56 L0.16 -0.52 C0.27 -0.2 0.24 0.1 0.2 0.36 C0.18 0.54 0.19 0.64 0.18 0.72 C0.16 0.88 0.1 0.96 0 0.96'), horn(h, 0.32, 0.05)],
      hole: [trace('M0.07 0.06 L0.19 -0.04 L0.18 0.11'), trace('M0.03 0.76 L0.12 0.7 L0.08 0.82'), ...[7, 11, 15, 19, 23, 27].map(i => { const p = h[i], a = Math.atan2(p[1] + 0.14, p[0] - 0.54), r = Math.hypot(p[0] - 0.54, p[1] + 0.14), o = r + w(i) * 0.52, n = r - w(i) * 0.12; return [[a - 0.05, o], [a + 0.05, o], [a + 0.02, n]].map(([b, q]) => [0.54 + Math.cos(b) * q, -0.14 + Math.sin(b) * q]); })] }; },
  owl: () => ({ half: true, solid: [trace('M0 -0.76 C0.12 -0.76 0.2 -0.82 0.38 -1 C0.42 -0.76 0.42 -0.52 0.32 -0.34 L0.3 -0.2 C0.36 0.16 0.26 0.5 0 0.62'), trace('M0.3 -0.3 C0.46 -0.62 0.76 -0.74 1 -0.72 L0.98 -0.36 L0.87 -0.38 L0.85 -0.06 L0.73 -0.1 L0.69 0.2 L0.57 0.13 L0.5 0.4 L0.36 0.28 L0.24 0.34'), trace('M0 0.5 L0.15 0.48 L0.21 0.9 L0.11 0.84 L0.06 1 L0 0.92')],
    hole: [disc(0.175, -0.55, 0.125), trace('M0 -0.46 L0.05 -0.4 L0 -0.22'), trace('M0 -0.04 L0.13 -0.12 L0.13 -0.06 L0 0.02'), trace('M0 0.14 L0.15 0.05 L0.14 0.12 L0 0.21'), trace('M0 0.32 L0.12 0.24 L0.11 0.3 L0 0.39'), trace('M0.4 -0.34 C0.54 -0.5 0.7 -0.58 0.9 -0.6 L0.9 -0.55 C0.7 -0.52 0.56 -0.44 0.43 -0.29')], more: [disc(0.165, -0.55, 0.06)] }),
  compass: () => { const o = { solid: [], hole: [] };
    for (let k = 7; k >= 0; k--) { const a = k * Math.PI / 4, long = k % 2 ? 0.52 : 0.88, b = k % 2 ? 0.17 : 0.2, at = (t, r) => [Math.sin(a + t) * r, -Math.cos(a + t) * r];
      o.solid.push([[0, 0], at(-Math.PI / 4, b), at(0, long), at(Math.PI / 4, b)]); if (!(k % 2)) o.hole.push([at(0.13, 0.17), at(0.028, long - 0.17), at(0.72, b * 0.86)]); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.16; const p = Array.from({ length: 12 }, (_, i) => a + (Math.PI / 2 - 0.32) * i / 11); o.solid.push([...p.map(t => [Math.sin(t) * 0.98, -Math.cos(t) * 0.98]), ...p.reverse().map(t => [Math.sin(t) * 0.86, -Math.cos(t) * 0.86])]); }
    return o; },
  hornet: () => ({ half: true, solid: [trace('M0 -0.78 C0.16 -0.78 0.24 -0.64 0.17 -0.5 L0 -0.46'), horn(trace('M0.07 -0.72 C0.1 -0.86 0.18 -0.96 0.34 -1'), 0.06, 0.03), trace('M0 -0.48 C0.26 -0.48 0.3 -0.2 0.17 -0.04 L0 0'), trace('M0 -0.02 L0.09 -0.01 C0.36 0.08 0.34 0.44 0.2 0.68 C0.12 0.82 0.05 0.88 0 1'),
    trace('M0.16 -0.38 C0.46 -0.76 0.96 -0.66 1 -0.36 C0.98 -0.14 0.6 -0.12 0.18 -0.26'), trace('M0.17 -0.2 C0.5 -0.14 0.8 0.04 0.76 0.3 C0.6 0.4 0.32 0.16 0.14 -0.08')],
    hole: [trace('M0 0.18 Q0.18 0.22 0.36 0.14 L0.36 0.24 Q0.18 0.32 0 0.28'), trace('M0 0.42 Q0.16 0.46 0.36 0.38 L0.36 0.47 Q0.16 0.55 0 0.51'), trace('M0 0.63 Q0.1 0.66 0.3 0.6 L0.3 0.67 Q0.1 0.74 0 0.71'), trace('M0.09 -0.7 L0.18 -0.66 L0.14 -0.58'), trace('M0.34 -0.4 C0.54 -0.56 0.8 -0.54 0.88 -0.42 C0.76 -0.46 0.56 -0.46 0.34 -0.34')] }),
  orca: () => ({ solid: [trace('M-0.98 0.1 C-0.86 -0.36 -0.36 -0.62 0.02 -0.52 C0.06 -0.7 0.14 -0.88 0.3 -1 C0.3 -0.8 0.32 -0.6 0.36 -0.42 C0.6 -0.24 0.74 0.06 0.76 0.36 C0.82 0.5 0.9 0.58 1 0.64 C0.88 0.7 0.76 0.68 0.68 0.6 C0.68 0.74 0.64 0.88 0.54 0.98 C0.46 0.84 0.46 0.64 0.55 0.44 C0.4 0.2 0.14 0.1 -0.14 0.16 C-0.16 0.34 -0.24 0.5 -0.38 0.62 C-0.48 0.48 -0.5 0.32 -0.44 0.18 C-0.66 0.26 -0.86 0.26 -0.98 0.1')],
    hole: [trace('M-0.68 -0.16 C-0.62 -0.28 -0.48 -0.32 -0.38 -0.26 C-0.44 -0.16 -0.56 -0.12 -0.68 -0.16'), trace('M-0.88 0.1 C-0.62 0.16 -0.3 0.06 0 0.04 C0.26 0.04 0.44 0.16 0.52 0.32 C0.36 0.16 0.12 0.08 -0.14 0.12 C-0.42 0.18 -0.7 0.24 -0.88 0.1'), trace('M0.28 -0.3 C0.42 -0.24 0.52 -0.12 0.58 0.02 C0.46 -0.08 0.36 -0.14 0.22 -0.18')] }),
};
const outlines = new Map(), turn = (p, s) => (Math.sign(p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0)) === s ? p : [...p].reverse());
const outlineOf = id => { let o = outlines.get(id); if (!o) { const d = DRAWN[id](), both = l => (d.half ? l.flatMap(p => [p, p.map(q => [-q[0], q[1]])]) : l); outlines.set(id, o = [...both([...d.solid, ...(d.more ?? [])]).map(p => turn(p, 1)), ...both(d.hole).map(p => turn(p, -1))]); } return o; };
// `side`: -1 draws it the other way round (an underside, a far face); `up`: -1 where the sheet's own measure runs up
export function drawBadge(g, id, x, y, r, col, side = 1, up = 1) {
  if (!id || id === 'none') return;
  g.save(); g.translate(x, y); g.scale(r * side, r * up);
  g.fillStyle = g.strokeStyle = col; g.lineJoin = 'miter'; g.lineCap = 'butt';
  if (SHAPES[id]) { g.beginPath(); for (const s of SHAPES[id]) { s.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); } g.fill('evenodd'); }
  else if (DRAWN[id]) { g.beginPath(); for (const s of outlineOf(id)) { s.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); } g.fill(); }
  else if (id === 'flame') {
    g.beginPath(); g.moveTo(0.1, -1); g.bezierCurveTo(0.2, -0.5, 0.75, -0.2, 0.7, 0.38); g.bezierCurveTo(0.66, 0.8, 0.34, 1, 0, 1); g.bezierCurveTo(-0.4, 1, -0.7, 0.72, -0.7, 0.3);
    g.bezierCurveTo(-0.7, 0, -0.5, -0.2, -0.42, -0.5); g.bezierCurveTo(-0.26, -0.36, -0.2, -0.24, -0.16, -0.08); g.bezierCurveTo(0.02, -0.34, 0.1, -0.6, 0.1, -1); g.closePath();
    g.moveTo(0.02, 0.1); g.bezierCurveTo(0.1, 0.32, 0.32, 0.4, 0.28, 0.62); g.bezierCurveTo(0.24, 0.82, -0.24, 0.84, -0.27, 0.58); g.bezierCurveTo(-0.28, 0.4, -0.06, 0.34, 0.02, 0.1); g.closePath(); g.fill('evenodd');
  } else if (id === 'wave') {
    g.lineWidth = 0.2;
    for (const y0 of [-0.42, 0.06, 0.54]) { g.beginPath(); g.moveTo(-1, y0 + 0.1); g.bezierCurveTo(-0.66, y0 - 0.42, -0.42, y0 - 0.42, -0.16, y0); g.bezierCurveTo(0.1, y0 + 0.4, 0.4, y0 + 0.4, 1, y0 - 0.2); g.stroke(); }
  } else if (id === 'anchor') {
    g.lineWidth = 0.18; g.beginPath(); g.arc(0, -0.72, 0.18, 0, 6.3); g.stroke();
    g.beginPath(); g.moveTo(0, -0.52); g.lineTo(0, 0.86); g.moveTo(-0.44, -0.24); g.lineTo(0.44, -0.24); g.moveTo(-0.76, 0.2); g.quadraticCurveTo(-0.62, 0.86, 0, 0.86); g.quadraticCurveTo(0.62, 0.86, 0.76, 0.2); g.stroke();
    for (const s of [1, -1]) { path(g, poly(s * 0.78, -0.02, s * 0.98, 0.42, s * 0.52, 0.32)); g.fill(); }
  } else if (id === 'comet') {
    g.beginPath(); g.arc(-0.5, 0.36, 0.4, 0, 6.3); g.fill();
    for (const [a, b, c, d] of [[-0.42, -0.1, 0.94, -0.86], [-0.16, 0.12, 1, -0.4], [-0.08, 0.4, 0.86, 0.1]]) { path(g, poly(a, b, c, d, a + 0.12, b + 0.22)); g.fill(); }
  } else {      // 'ring': the squadron's own mark, a ring round two chevrons (here pointing up the page)
    g.lineWidth = 0.17; g.beginPath(); g.arc(0, 0, 0.92, 0, 6.3); g.stroke(); g.lineWidth = 0.2;
    path(g, poly(-0.5, 0.26, 0, -0.4, 0.5, 0.26), false); g.stroke(); path(g, poly(-0.28, 0.5, 0, 0.1, 0.28, 0.5), false); g.stroke();
  }
  g.restore();
}
