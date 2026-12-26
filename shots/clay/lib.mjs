// Clay studies for the BX-27: a body that is one skin over a chined plate and the round things inside it, and a small
// renderer with one sun, its shadows and soft corners.
import fs from 'fs';
import zlib from 'zlib';
import * as THREE from 'three';
import * as K from '../../src/airframe-kit.js';
const { DEG, lerp, clamp } = K;
export const top = (x, y, z) => K.uvTop(x, z), bottom = (x, y, z) => K.uvBottom(x, z);

// a smooth curve through [z, a, b, ...] rows that never overshoots them
export function curve(rows) {
  const n = rows.length, m = rows[0].length - 1, S = rows.map(() => new Float64Array(m));
  for (let j = 0; j < m; j++) {
    const d = rows.slice(1).map((r, i) => (r[j + 1] - rows[i][j + 1]) / (r[0] - rows[i][0]));
    for (let i = 0; i < n; i++) {
      if (i === 0) S[i][j] = d[0]; else if (i === n - 1) S[i][j] = d[n - 2];
      else if (d[i - 1] * d[i] <= 0) S[i][j] = 0;
      else { const h0 = rows[i][0] - rows[i - 1][0], h1 = rows[i + 1][0] - rows[i][0], a = 2 * h1 + h0, b = h1 + 2 * h0; S[i][j] = (a + b) / (a / d[i - 1] + b / d[i]); }
    }
  }
  return z => {
    let i = 0; while (i < n - 2 && z > rows[i + 1][0]) i++;
    const a = rows[i], b = rows[i + 1], h = b[0] - a[0], t = clamp((z - a[0]) / h, 0, 1), u = 1 - t;
    return Array.from({ length: m }, (_, j) => a[j + 1] * u * u * (1 + 2 * t) + S[i][j] * h * t * u * u + b[j + 1] * t * t * (3 - 2 * t) - S[i + 1][j] * h * t * t * u);
  };
}
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const round = (d, p) => { const D = 0.95; if (d <= D) return (1 - d ** p) ** (1 / p); const q = 1 - D ** p, v = q ** (1 / p), s = -(D ** (p - 1)) * q ** (1 / p - 1); return v + s * (d - D); };
// base rows: [z, half-width, top, bottom, chine height, a, b, a under, b under]; tubes: { from, rows: [z, x, y, rx, up, down, p, pDown], k, kDown, lean }
// `edge(z)`: half the thickness the skin ends with at its side (the wing's, where a wing goes on from it)
export function body({ base, tubes = [], edge = () => 0, sharp = 16, chine = null, wide = 99 }) {          // (`chine`: the outline seen from above, up to `wide`, in place of the rows' own)
  const C = chine && curve(chine);
  const B = curve(base), T = tubes.map(t => ({ k: 0.25, kDown: t.k ?? 0.25, lean: 0, ...t, at: curve(t.rows), z0: t.rows[0][0], z1: t.rows[t.rows.length - 1][0] }));
  const kept = new Map();
  const sec = z => {
    let s = kept.get(z); if (s) return s;
    let [w, yt, yb, yc, a, b, au, bu] = B(z); if (C && z < chine[chine.length - 1][0]) w = Math.min(wide, C(z)[0]);
    s = { w: Math.max(0.02, w), yt, yb, yc, a, b, au, bu, e: edge(z), T: T.filter(t => z >= t.z0 && z <= t.z1 + 1e-6).map(t => ({ t, v: t.at(z) })) };
    if (kept.size > 4000) kept.clear(); kept.set(z, s); return s;
  };
  const h = (z, x, up) => {
    const s = sec(z), xh = Math.min(1, Math.abs(x) / s.w), full = up ? s.yt - s.yc : s.yc - s.yb;
    let H = s.e + (full - s.e) * Math.max(0, 1 - xh ** (up ? s.a : s.au)) ** (up ? s.b : s.bu);
    for (const { t, v } of s.T) {
      const [cx, cy, rx, ru, rd, p, pd] = v, one = side => round(Math.abs(x - side * (cx + (up ? 1 : -1) * t.lean)) / rx, up ? p : pd ?? p) * (up ? ru : rd) + (up ? cy - s.yc : s.yc - cy);
      const q = cx > 0.01 ? smax(one(1), one(-1), 0.12) : one(1); H = smax(H, q, up ? t.k : t.kDown);
    }
    return s.e + (H - s.e) * Math.max(0, 1 - xh ** sharp) ** 0.7;
  };
  return { sec, fus: sec, topY: (z, x) => sec(z).yc + h(z, x, true), bottomY: (z, x) => sec(z).yc - h(z, x, false), noseZ: base[0][0], tailZ: base[base.length - 1][0] };
}
// piecewise straight lines [[x, v], ...]
export const line = pts => x => { let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
export const wing = ({ LE, TE, Y, thick }) => sign => x => { const st = { le: [sign * x, Y(x, 0), LE(x)], te: [sign * x, Y(x, 1), TE(x)], s: x }; st.t = Math.max(0.03, K.chordOf(st) * thick(x)); return st; };
export const finOf = ({ x, y, cant, le, te, thick = 0.045, bow = 0 }) => sign => s => { const c = cant * DEG, st = { le: [sign * (x + s * Math.sin(c)), y + s * Math.cos(c), le(s)], te: [sign * (x + s * Math.sin(c)), y + s * Math.cos(c), te(s)], s }; st.t = Math.max(0.03, K.chordOf(st) * thick); return st; };
export const finN = (sign, cant) => [sign * Math.cos(cant * DEG), -Math.sin(cant * DEG), 0];

export function shape() {
  const P = { skin: [], dark: [], glass: [], frame: [], nozzle: [] };
  const surf = (o, moved = true) => { const r = K.flyingSurface({ uvUp: top, uvDown: bottom, K: 14, ...o }); P.skin.push(...r.fixed); if (r.moving) { const h = r.hinge.origin; r.moving.translate(h.x, h.y, h.z); P.skin.push(r.moving); P.dark.push(...r.dark); } return r; };
  return { P, surf,
    pipe(o) { const n = K.nozzle({ petals: 14, n: 30, ...o }); P.nozzle.push(...n.shell, n.bore); P.dark.push(...n.dark, n.disc); },
    mouth(o) { const i = K.intake({ uv: K.uvTop, n: 40, ...o }); P.skin.push(i.skin); P.dark.push(i.inside); },
    hood(H, bowZ, slant = 0.25) { const c = K.canopy({ hood: H, bowZ, bow: 0.03, slant, uvSkin: K.uvTop }); P.glass.push(c.glass); P.skin.push(c.fairing); P.frame.push(c.frame); },
    done() { return Object.entries(P).flatMap(([kind, l]) => l.map(geo => ({ kind, geo }))); } };
}

// ---- the renderer
const SUN = new THREE.Vector3(-0.62, 0.74, 0.02).normalize();
const COL = { skin: [0.47, 0.48, 0.495], dark: [0.035, 0.036, 0.04], soot: [0.2, 0.19, 0.18], glass: [0.02, 0.026, 0.04], frame: [0.05, 0.05, 0.055], nozzle: [0.30, 0.285, 0.27] };
const NAMES = Object.keys(COL);
function raster(parts, vp, w, h, full) {
  const zb = new Float32Array(w * h).fill(1e9), nb = full && new Float32Array(w * h * 3), pb = full && new Float32Array(w * h * 3), kb = full && new Uint8Array(w * h), e = vp.elements;
  for (const { kind, geo } of parts) {
    const p = geo.attributes.position.array, n = geo.attributes.normal.array, u = geo.attributes.uv.array, I = geo.index.array, N = p.length / 3, X = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], W = e[3] * x + e[7] * y + e[11] * z + e[15]; X[i * 3] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / W * 0.5 + 0.5) * w; X[i * 3 + 1] = (0.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / W * 0.5) * h; X[i * 3 + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) / W; }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = X[a], ay = X[a + 1], bx = X[b], by = X[b + 1], cx = X[c], cy = X[c + 1], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (!area || (full && area > 0 && kind !== 'nozzle')) continue;
      const q = I[t] * 2, k = full && (kind === 'skin' && u[q] > 0.98 && u[q + 1] > 0.98 ? 1 : kind === 'skin' && u[q] === Math.fround(0.665) && u[q + 1] === Math.fround(0.975) ? 2 : NAMES.indexOf(kind));
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, f = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area, g = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area, r = 1 - f - g; if (f < -1e-4 || g < -1e-4 || r < -1e-4) continue;
        const z = f * X[a + 2] + g * X[b + 2] + r * X[c + 2], i = y * w + x; if (z >= zb[i]) continue; zb[i] = z; if (!full) continue;
        kb[i] = k; for (let j = 0; j < 3; j++) { nb[i * 3 + j] = f * n[a + j] + g * n[b + j] + r * n[c + j]; pb[i * 3 + j] = f * p[a + j] + g * p[b + j] + r * p[c + j]; }
      }
    }
  }
  return { zb, nb, pb, kb };
}
export function shadowOf(parts) {
  const cam = new THREE.OrthographicCamera(-11, 11, 11, -11, 1, 60); cam.position.copy(SUN).multiplyScalar(30); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const vp = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), n = 1100; return { vp, n, zb: raster(parts, vp, n, n, false).zb };
}
export function picture(parts, sh, { from, at, fov, up = [0, 1, 0] }, W, H, S = 2) {
  const w = W * S, h = H * S, cam = new THREE.PerspectiveCamera(fov, w / h, 1, 200); cam.position.set(...from); cam.up.set(...up); cam.lookAt(...at); cam.updateMatrixWorld();
  const vp = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), { zb, nb, pb, kb } = raster(parts, vp, w, h, true), out = new Float32Array(w * h * 3), s = sh.vp.elements, e = vp.elements;
  const lin = z => 2 * 200 / (201 - z * 199), F = h / 2 / Math.tan(fov * DEG / 2);
  const spots = Array.from({ length: 12 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 12); return [Math.cos(a) * r, Math.sin(a) * r]; });
  const eye = cam.position;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, j = i * 3, t = y / h;
    if (zb[i] > 1e8) { out[j] = 0.20 + 0.20 * t; out[j + 1] = 0.36 + 0.21 * t; out[j + 2] = 0.62 + 0.13 * t; continue; }
    let nx = nb[j], ny = nb[j + 1], nz = nb[j + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const px = pb[j], py = pb[j + 1], pz = pb[j + 2]; let vx = eye.x - px, vy = eye.y - py, vz = eye.z - pz; const d = Math.hypot(vx, vy, vz); vx /= d; vy /= d; vz /= d;
    let nv = nx * vx + ny * vy + nz * vz; const k = kb[i]; if (nv < 0 && k === 5) { nx = -nx; ny = -ny; nz = -nz; nv = -nv; } nv = Math.max(nv, 0);
    // the sun, and whether something stands in it
    const ox = px + nx * 0.05, oy = py + ny * 0.05, oz = pz + nz * 0.05, sx = ((s[0] * ox + s[4] * oy + s[8] * oz + s[12]) * 0.5 + 0.5) * sh.n, sy = (0.5 - (s[1] * ox + s[5] * oy + s[9] * oz + s[13]) * 0.5) * sh.n, sz = s[2] * ox + s[6] * oy + s[10] * oz + s[14] - 0.0012;
    let lit = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = Math.floor(sy + a * 1.1) * sh.n + Math.floor(sx + b * 1.1); lit += !(sh.zb[q] < sz); } lit /= 9;
    const nl = Math.max(0, nx * SUN.x + ny * SUN.y + nz * SUN.z) * lit;
    // soft corners: how much of what is round it stands in front of it
    let occ = 0; const z0 = lin(zb[i]);
    for (const R of [0.28, 0.8]) for (const [a, b] of spots) { const X = Math.round(x + a * R * F / z0), Y = Math.round(y + b * R * F / z0); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (zb[q] > 1e8) continue; const qx = pb[q * 3] - px, qy = pb[q * 3 + 1] - py, qz = pb[q * 3 + 2] - pz, L = Math.hypot(qx, qy, qz) + 1e-4; occ += Math.max(0, (qx * nx + qy * ny + qz * nz) / L - 0.12) * Math.max(0, 1 - L / (R * 2.2)); }
    const ao = clamp(1 - occ / 24 * 3.2, 0.2, 1), sky = 0.5 + 0.5 * ny, base = COL[NAMES[k]], fres = k === 1 || k === 2 || k === 4 ? 0 : (k === 3 ? 0.05 : 0.03) + (k === 3 ? 0.95 : 0.35) * (1 - nv) ** 5;
    const ry = 2 * nv * ny - vy, rx = 2 * nv * nx - vx, rz = 2 * nv * nz - vz, up = clamp(ry * 1.6 + 0.35, 0, 1), sp = Math.max(0, rx * SUN.x + ry * SUN.y + rz * SUN.z), g = k === 3 ? 3.2 * sp ** 600 + 0.10 * sp ** 14 : (k === 1 || k === 2 ? 0 : 0.10 * sp ** 18) * lit;
    for (let c = 0; c < 3; c++) out[j + c] = base[c] * (nl * [1.42, 1.33, 1.18][c] + ao * lerp([0.13, 0.13, 0.135][c], [0.27, 0.35, 0.47][c], sky)) + fres * ao * lerp([0.2, 0.2, 0.2][c], [0.5, 0.65, 0.85][c], up) + g;
  }
  const px = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let v = 0; for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) v += out[((y * S + a) * w + x * S + b) * 3 + c]; px[(y * W + x) * 3 + c] = 255 * clamp(v / (S * S), 0, 1) ** (1 / 1.35); }
  return px;
}
const FONT = { S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], A: ['01110', '11011', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'], C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'] };
export function letter(px, W, L, X = 16, Y = 14, k = 5) { for (const [o, v] of [[2, 20], [0, 255]]) FONT[L].forEach((r, j) => [...r].forEach((b, i) => { if (+b) for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) px.fill(v, ((Y + j * k + y + o) * W + X + i * k + x + o) * 3, ((Y + j * k + y + o) * W + X + i * k + x + o) * 3 + 3); })); }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function save(file, pics, cols, W, H) {
  const rows = Math.ceil(pics.length / cols), TW = W * cols, TH = H * rows, raw = Buffer.alloc((TW * 3 + 1) * TH);
  pics.forEach((p, i) => { for (let y = 0; y < H; y++) Buffer.from(p.buffer, y * W * 3, W * 3).copy(raw, (Math.floor(i / cols) * H + y) * (TW * 3 + 1) + 1 + (i % cols) * W * 3); });
  const chunk = (type, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(type, 4, 'latin1'); d.copy(b, 8); let c = 0xffffffff; for (const x of b.subarray(4, 8 + d.length)) c = crcT[(c ^ x) & 255] ^ (c >>> 8); b.writeUInt32BE((c ^ 0xffffffff) >>> 0, 8 + d.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(TW, 0); head.writeUInt32BE(TH, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 5 })), chunk('IEND', Buffer.alloc(0))]));
}
