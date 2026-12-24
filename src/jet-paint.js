// The aircraft's paint: one sheet that holds the top view, the underside and both faces of a fin, drawn in code
// from the outlines every aircraft brings (`paint` in docs/AIRCRAFT.md). Three versions are drawn together: colour,
// a roughness-and-metal sheet, and a height sheet for the panel lines, rivets and dents (jet.js turns that one into
// a normal map). Nothing here needs WebGL, and the page is only asked for canvases, so tools/lookjointest.node.mjs
// runs the whole painter in plain Node behind a stand-in canvas.
import * as THREE from 'three';
import { mulberry32 } from './textures.js';
import { fus, WING, STAB, TAIL, ENGINE_X, NOSE_Z, TAIL_Z, wellOutline } from './jet-shape.js';
// `scheme` is a paint scheme from paint.js; anything it leaves out comes out as the plain grey. Given `own`, a
// colour canvas of the player's, only the colour is painted, onto that: the other two sheets are the same for
// every scheme, so the player's jet shares them.
export const SHEET = 2048;
// The outlines the painter works from. P0 is the first jet's, with the numbers that used to be written into the
// painter itself; the other jets bring their own (airframe-shape.js), so the panels, the hinge lines and the
// markings land on their wings and fins.
export const P0 = {
  fus, NOSE_Z, TAIL_Z, WING, wingFull: [[1.4, -2.4], ...WING, [1.4, 6.2]], STAB, stabHinge: [[1.95, 8.55], [4.6, 9.75]],
  TAIL, tailFull: [[3.2, -0.4], TAIL[0], TAIL[1], TAIL[2], TAIL[3], [8.2, -0.4]],
  soot: [[ENGINE_X, 8.5], [-ENGINE_X, 8.5]], mark: { x: 4.55, z: 3.35, tx: 4.5, tz: 3.45 },
  finMark: { x: 6.35, y: 1.42, sx: 6.2, sy: 0.74, rx: 7.05, ry: 2.25 }, serial: 'SF 26-117',
};
export function paintJet(renderer, scheme = {}, own = null, P = P0, extra = null) {
  const S = SHEET, H = 1024, rnd = mulberry32(42);
  const mk = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const cc = own ?? mk(S), oc = own ? extra?.o ?? null : mk(H), bc = own ? extra?.b ?? null : mk(H);
  const layers = [{ g: cc.getContext('2d'), n: S, k: 'c' }];
  if (oc && bc) layers.push({ g: oc.getContext('2d'), n: H, k: 'o' }, { g: bc.getContext('2d'), n: H, k: 'b' });
  const BASE = { c: scheme.base ?? '#888d92', o: 'rgb(0,116,96)', b: 'rgb(128,128,128)' };
  for (const L of layers) { L.g.fillStyle = BASE[L.k]; L.g.fillRect(0, 0, L.n, L.n); }
  // marking colours: a scheme may give its own for the top, the underside and the fins
  const M = scheme.marks ?? {};
  const mark = (where, plain) => M[where] ?? M.top ?? plain;
  const stencil = (isTop, plain) => (isTop ? M.stencil : M.stencilUnder ?? M.stencil) ?? plain;

  const REG = {
    top: n => [n * 0.5 / 14.4, n * 0.74 / 21, n * 0.25, n * 10.5 * 0.74 / 21, [0, 0, n * 0.5, n * 0.75]],
    bottom: n => [-n * 0.5 / 14.4, n * 0.74 / 21, n * 0.75, n * 10.5 * 0.74 / 21, [n * 0.5, 0, n * 0.5, n * 0.75]],
    tailOut: n => [n * 0.25 / 5.8, n * 0.23 / 3.1, -3.4 * n * 0.25 / 5.8, n * 0.76, [0, n * 0.752, n * 0.25, n * 0.248]],
    tailIn: n => [n * 0.25 / 5.8, n * 0.23 / 3.1, n * 0.25 - 3.4 * n * 0.25 / 5.8, n * 0.76, [n * 0.25, n * 0.752, n * 0.25, n * 0.248]],
  };
  const draw = (region, fn) => {
    for (const L of layers) {
      const [a, d, e, f, clip] = REG[region](L.n), g = L.g;
      g.save(); g.beginPath(); g.rect(...clip); g.clip(); g.setTransform(a, 0, 0, d, e, f);
      try { fn(g, L.k); } finally { g.restore(); }
    }
  };
  const path = (g, pts, close = true) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); };
  const mirror = pts => pts.map(p => [-p[0], p[1]]);
  const centre = pts => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  const inset = (pts, k, dx = 0, dz = 0) => { const c = centre(pts); return pts.map(p => [c[0] + dx + (p[0] - c[0]) * k, c[1] + dz + (p[1] - c[1]) * k]); };
  const LINE = { c: scheme.line ?? 'rgba(24,27,31,0.72)', o: 'rgb(0,196,80)', b: 'rgb(34,34,34)' };
  const LIGHT = { c: scheme.light ?? '#a9aeb1', o: 'rgb(0,100,96)' };
  const DARK = { c: scheme.dark ?? '#6f757b', o: 'rgb(0,136,90)' };
  const DARKER = { c: scheme.darker ?? '#596066', o: 'rgb(0,150,70)' };
  const line = (g, k, pts, w = 0.022, close = false) => {
    g.lineJoin = 'miter'; g.lineCap = 'butt';
    if (k === 'c') { path(g, pts, close); g.strokeStyle = 'rgba(18,20,23,0.11)'; g.lineWidth = w * 6; g.stroke(); }
    path(g, pts, close); g.strokeStyle = LINE[k]; g.lineWidth = k === 'c' ? w : w * 1.7; g.stroke();
  };
  const fill = (g, k, pts, col) => { if (!col[k]) return; path(g, pts); g.fillStyle = col[k]; g.fill(); };
  // a stripe of colour just inside part of an outline
  const band = (g, k, outline, edge, width, col) => {
    if (!col[k]) return;
    g.save(); path(g, outline); g.clip(); path(g, edge, false);
    g.strokeStyle = col[k]; g.lineWidth = width * 2; g.lineJoin = 'miter'; g.stroke(); g.restore();
  };
  const inside = (g, outline, fn) => { g.save(); path(g, outline); g.clip(); try { fn(); } finally { g.restore(); } };
  // a line parallel to a-b, moved `dist` toward `toward`
  const offset = (a, b, dist, toward) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    let nx = -dz / l, nz = dx / l;
    if ((toward[0] - a[0]) * nx + (toward[1] - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
    return [[a[0] + nx * dist - dx * 0.2, a[1] + nz * dist - dz * 0.2], [b[0] + nx * dist + dx * 0.2, b[1] + nz * dist + dz * 0.2]];
  };
  const zig = (z, half, amp = 0.15, tooth = 0.44) => {
    const n = Math.max(2, Math.round(2 * half / tooth)), pts = [];
    for (let i = 0; i <= n; i++) pts.push([-half + 2 * half * i / n, z + (i % 2 ? amp : 0)]);
    return pts;
  };
  const text = (g, str, x, z, size, { rot = 0, col = 'rgba(206,211,215,0.82)', flipX = false, flipY = false, align = 'center' } = {}) => {
    g.save(); g.translate(x, z); g.rotate(rot); g.scale((flipX ? -1 : 1) * size / 100, (flipY ? -1 : 1) * size / 100);
    g.font = '700 100px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'; g.textAlign = align; g.textBaseline = 'middle';
    g.fillStyle = col; g.fillText(str, 0, 0); g.restore();
  };
  // an invented squadron mark: a ring around a forward-pointing chevron
  const roundel = (g, x, z, r, col = 'rgba(196,201,205,0.8)') => {
    g.strokeStyle = col; g.lineWidth = r * 0.17; g.lineJoin = 'miter';
    g.beginPath(); g.arc(x, z, r, 0, Math.PI * 2); g.stroke();
    g.lineWidth = r * 0.2;
    path(g, [[x - r * 0.55, z + r * 0.28], [x, z - r * 0.42], [x + r * 0.55, z + r * 0.28]], false); g.stroke();
    path(g, [[x - r * 0.3, z + r * 0.52], [x, z + r * 0.08], [x + r * 0.3, z + r * 0.52]], false); g.stroke();
  };

  // The scheme's own colours: a different coat for the underside or the fins, then its flat shapes, laid over
  // the base coat before the weathering and the panel lines go on. The plain grey has none.
  const livery = (g, where) => {
    if (where === 'bottom' && scheme.under) { g.fillStyle = scheme.under; g.fillRect(-7.4, -10.7, 14.8, 21.8); }
    if (where === 'fin' && scheme.fin) { g.fillStyle = scheme.fin; g.fillRect(3.2, -0.2, 6.2, 3.5); }
    for (const f of scheme.shapes ?? []) {
      if (!f.on.includes(where)) continue;
      g.fillStyle = f.col;
      path(g, f.pts); g.fill();
      if (where !== 'fin' && f.mirror !== false) { path(g, mirror(f.pts)); g.fill(); }
    }
  };

  // (an aircraft whose outlines are missing or wrong gets what can be painted, never an error: see `safe` below)
  const good = (pts, n) => Array.isArray(pts) && pts.length >= n && pts.every(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));
  P = { ...P };
  if (typeof P.fus !== 'function') P.fus = () => ({ w: 0.9 });
  if (!Number.isFinite(P.NOSE_Z)) P.NOSE_Z = -10; if (!Number.isFinite(P.TAIL_Z)) P.TAIL_Z = 9.5;
  if (!good(P.WING, 5)) P.WING = [[0.5, -1], [0.6, -1], [0.6, -0.9], [0.55, -0.9], [0.5, -0.9]];      // (no wing given: nothing to see)
  if (!good(P.wingFull, 3)) P.wingFull = P.WING;
  if (!good(P.STAB, 4)) P.STAB = null;
  if (!good(P.stabHinge, 2)) P.stabHinge = null;
  if (!good(P.TAIL, 4)) P.TAIL = null;
  if (!good(P.tailFull, 3)) P.tailFull = P.TAIL;
  P.soot = (Array.isArray(P.soot) ? P.soot : []).filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));
  if (!(P.mark && ['x', 'z', 'tx', 'tz'].every(k => Number.isFinite(P.mark[k])))) P.mark = null;
  if (!(P.finMark && ['x', 'y', 'sx', 'sy', 'rx', 'ry'].every(k => Number.isFinite(P.finMark[k])))) P.finMark = null;
  P.more = (Array.isArray(P.more) ? P.more : []).filter(m => good(m?.pts, 2));
  const halfAt = z => { let w; try { w = P.fus(z)?.w; } catch { w = 0; } return Number.isFinite(w) ? Math.max(0.02, w) : 0.02; };
  const outline = [];
  for (let i = 0; i <= 70; i++) { const z = P.NOSE_Z + (P.TAIL_Z - P.NOSE_Z) * i / 70; outline.push([halfAt(z), z]); }
  const body = [...outline, ...mirror(outline).reverse()];
  const wingEdge = [P.WING[0], P.WING[1], P.WING[2], P.WING[3], P.WING[4]];
  const wingFull = P.wingFull;
  const stabEdge = P.STAB ? [P.STAB[0], P.STAB[1], P.STAB[2], P.STAB[3]] : null;      // (null: no tailplane)

  const plan = isTop => (g, k) => {
    if (k === 'c') livery(g, isTop ? 'top' : 'bottom');
    // uneven, slightly sun-faded paint
    if (k !== 'b') {
      for (let i = 0; i < 620; i++) {
        const x = (rnd() - 0.5) * 14, z = -10.5 + rnd() * 21, r = 0.15 + rnd() * 1.1;
        g.fillStyle = k === 'c' ? (rnd() < 0.5 ? 'rgba(255,255,255,0.024)' : 'rgba(0,0,0,0.032)') : `rgba(0,${rnd() < 0.5 ? 60 : 210},96,0.07)`;
        g.beginPath(); g.ellipse(x, z, r * 0.6, r * 1.7, 0, 0, 7); g.fill();
      }
    }
    // darker panels set into the wings and tailplanes, lighter edging round everything
    for (const s of [1, -1]) {
      const W = s > 0 ? wingFull : mirror(wingFull), WE = s > 0 ? wingEdge : mirror(wingEdge);
      fill(g, k, inset(s > 0 ? P.WING : mirror(P.WING), 0.66, s * 0.25, 0.1), DARK);
      band(g, k, W, WE, 0.4, LIGHT);
      if (!stabEdge) continue;
      const ST = s > 0 ? P.STAB : mirror(P.STAB), SE = s > 0 ? stabEdge : mirror(stabEdge);
      fill(g, k, inset(ST, 0.56, s * 0.1, 0), DARK);
      band(g, k, ST, SE, 0.3, LIGHT);
    }
    band(g, k, body, body, 0.25, LIGHT);
    inside(g, body, () => {
      // nose cone
      g.fillStyle = DARKER[k] ?? 'rgba(0,0,0,0)';
      if (DARKER[k]) { path(g, [[-1.2, P.NOSE_Z - 0.2], [1.2, P.NOSE_Z - 0.2], ...zig(-8.45, 0.6, 0.14, 0.3).reverse()]); g.fill(); }
      if (isTop) {
        // engine bay covers and the dark surround of the canopy
        for (const s of [1, -1]) fill(g, k, [[s * 0.5, 1.7], [s * 1.56, 1.45], [s * 1.56, 7.7], [s * 0.5, 7.7]], DARK);
        if (k === 'c') {
          g.fillStyle = scheme.surround ?? '#34383d'; g.beginPath();
          for (let i = 0; i <= 40; i++) {
            const t = i / 40, z = -6.9 + 4.75 * t, w = 0.1 + 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.75);
            i ? g.lineTo(w, z) : g.moveTo(w, z);
          }
          for (let i = 40; i >= 0; i--) { const t = i / 40, z = -6.9 + 4.75 * t, w = 0.1 + 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.75); g.lineTo(-w, z); }
          g.closePath(); g.fill();
        }
      } else {
        // weapon bay and wheel doors
        fill(g, k, [[-0.85, -1.4], [0.85, -1.4], [0.85, 3.9], [-0.85, 3.9]], DARK);
      }
      // bare metal round the jet pipes, sooted further back
      const HOT = { c: '#5b5651', o: 'rgb(0,96,215)' };
      for (const s of [1, -1]) fill(g, k, [[s * 0.38, 7.85], [s * 1.68, 7.85], [s * 1.68, 8.6], [s * 0.38, 8.6]], HOT);
    });

    // panel lines
    const cuts = isTop ? [-8.45, -6.95, -2.25, -0.55, 1.45, 3.3, 5.1, 6.7, 7.85] : [-8.45, -6.2, -3.9, -1.4, 3.9, 5.6, 7.85];
    inside(g, body, () => {
      for (const z of cuts) line(g, k, zig(z, halfAt(z) * 1.02, z < -8 ? 0.14 : 0.16, z < -8 ? 0.3 : 0.46), 0.024);
      for (const s of [1, -1]) {
        if (isTop) {
          line(g, k, [[s * 0.5, -2.25], [s * 0.5, 8.5]], 0.02);
          line(g, k, [[s * 1.56, 1.45], [s * 1.56, 8.5]], 0.02);
          line(g, k, [[s * 1.02, 1.6], [s * 1.02, 7.7]], 0.014);
        } else {
          line(g, k, [[s * 0.85, -1.4], [s * 0.85, 3.9]], 0.022);
          line(g, k, [[0, -1.4], [0, 3.9]], 0.018);
          line(g, k, [[s * 1.15, 0.2], [s * 1.9, 0.2], [s * 1.9, 3.4], [s * 1.15, 3.4]], 0.02, true);
          line(g, k, [[s * 0.2, -6.0], [s * 0.2, -4.2]], 0.016);
        }
      }
      // small access hatches
      for (let i = 0; i < (isTop ? 34 : 26); i++) {
        const z = -9 + rnd() * 17, w = halfAt(z) * 0.82, x = (rnd() * 2 - 1) * w, a = 0.14 + rnd() * 0.3, b = 0.14 + rnd() * 0.36;
        line(g, k, [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]], 0.012, true);
      }
    });
    for (const s of [1, -1]) {
      const W = s > 0 ? P.WING : mirror(P.WING), c = centre(W);
      inside(g, s > 0 ? wingFull : mirror(wingFull), () => {
        const le = offset(W[0], W[1], 0.62, c), fl = offset(W[4], W[3], 1.12, c), ai = offset(W[3], W[2], 0.86, c);
        line(g, k, le, 0.022);                               // leading-edge flap
        line(g, k, [fl[0], [W[3][0] * 0.97 + c[0] * 0.03, fl[1][1] + 0.12 * 1], ai[1]], 0.024);   // flap and aileron hinge
        line(g, k, [[s * 3.95, 5.6], [s * 3.95, 7.0]], 0.02);
        line(g, k, [[s * 5.55, 3.1], [s * 5.7, 5.4]], 0.016);
        line(g, k, [[s * 2.9, -0.2], [s * 3.3, 5.4]], 0.014);
        line(g, k, [[s * 4.6, 1.6], [s * 4.75, 4.9]], 0.014);
      });
      if (!stabEdge || !P.stabHinge) continue;
      const ST = s > 0 ? P.STAB : mirror(P.STAB);
      inside(g, ST, () => line(g, k, [[s * P.stabHinge[0][0], P.stabHinge[0][1]], [s * P.stabHinge[1][0], P.stabHinge[1][1]]], 0.016));
    }

    for (const m of P.more ?? []) {
      if (!Array.isArray(m?.pts) || m.pts.length < 2) continue;
      line(g, k, m.pts, m.width ?? 0.02, !!m.closed);
      if (m.mirror !== false) line(g, k, mirror(m.pts), m.width ?? 0.02, !!m.closed);
    }

    if (k !== 'c') return;
    // streaks dragged back by the airflow
    for (let i = 0; i < 300; i++) {
      const x = (rnd() - 0.5) * 13.4, z = -9.5 + rnd() * 18.5, len = 0.3 + rnd() * rnd() * 2.6;
      g.strokeStyle = rnd() < 0.75 ? `rgba(16,17,19,${0.035 + rnd() * 0.075})` : `rgba(230,232,235,${0.03 + rnd() * 0.05})`;
      g.lineWidth = 0.02 + rnd() * 0.07; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, z); g.lineTo(x + (rnd() - 0.5) * 0.06, z + len); g.stroke();
    }
    // rows of fasteners along the main seams
    g.fillStyle = 'rgba(20,22,25,0.5)';
    for (const s of [1, -1]) for (let z = -2.1; z < 8.3; z += 0.17) { g.fillRect(s * 0.5 - 0.075, z, 0.02, 0.02); g.fillRect(s * 0.5 + 0.055, z, 0.02, 0.02); }
    // soot behind the engines
    for (const [ex, ez] of P.soot ?? []) {
      const gr = g.createRadialGradient(ex, ez, 0.1, ex, ez, 1.5);
      gr.addColorStop(0, 'rgba(12,11,10,0.55)'); gr.addColorStop(1, 'rgba(12,11,10,0)');
      g.fillStyle = gr; g.fillRect(ex - 1.5, ez - 1.9, 3, 3);
    }
    // markings
    const fx = !isTop, side = isTop ? 'top' : 'bottom', small = stencil(isTop, 'rgba(206,211,215,0.82)');
    if (P.mark) {
      roundel(g, isTop ? -P.mark.x : P.mark.x, P.mark.z, 0.44, mark(side, 'rgba(196,201,205,0.8)'));
      text(g, '07', isTop ? P.mark.tx : -P.mark.tx, P.mark.tz, 0.72, { flipX: fx, col: mark(side, 'rgba(196,201,205,0.62)') });
    }
    for (const s of [1, -1]) {
      text(g, 'NO STEP', s * 3.0, 5.25, 0.13, { flipX: fx, rot: s * 0.28, col: small });
      text(g, 'NO STEP', s * 1.9, -1.0, 0.12, { flipX: fx, col: small });
      // fuel and service points
      for (const [x, z] of [[2.55, 1.2], [1.25, 4.3], [0.78, -3.3]]) {
        g.strokeStyle = 'rgba(176,52,44,0.9)'; g.lineWidth = 0.022; g.beginPath(); g.arc(s * x, z, 0.075, 0, 7); g.stroke();
      }
    }
    if (isTop) {
      text(g, 'RESCUE', -0.86, -5.1, 0.12, { rot: -Math.PI / 2, col: 'rgba(214,190,96,0.85)' });
      g.fillStyle = 'rgba(214,190,96,0.85)'; path(g, [[-0.74, -5.55], [-0.62, -5.75], [-0.86, -5.75]]); g.fill();
    }
    // blocks of small stencilled data
    for (let i = 0; i < 26; i++) {
      const z = -8 + rnd() * 15.5, x = (rnd() * 2 - 1) * halfAt(z) * 0.85;
      g.fillStyle = stencil(isTop, 'rgba(214,218,221,0.6)');
      for (let r = 0; r < 2 + Math.floor(rnd() * 3); r++) g.fillRect(x, z + r * 0.045, 0.1 + rnd() * 0.22, 0.018);
    }
  };
  const safe = (what, fn) => { try { fn(); } catch (e) { console.warn(`The painter skipped ${what}:`, e?.message ?? e); } };
  safe('the top', () => draw('top', plan(true)));
  safe('the underside', () => draw('bottom', plan(false)));

  const fin = outer => (g, k) => {
    const T = P.TAIL, c = centre(T);
    if (k === 'c') livery(g, 'fin');
    if (k !== 'b') for (let i = 0; i < 90; i++) {
      g.fillStyle = k === 'c' ? (rnd() < 0.5 ? 'rgba(255,255,255,0.024)' : 'rgba(0,0,0,0.032)') : `rgba(0,${rnd() < 0.5 ? 60 : 210},96,0.07)`;
      g.beginPath(); g.ellipse(3.6 + rnd() * 5.4, rnd() * 2.9, 0.3 + rnd() * 0.8, 0.15 + rnd() * 0.4, 0, 0, 7); g.fill();
    }
    const full = P.tailFull;
    fill(g, k, inset(T, 0.6, -0.15, 0), DARK);
    band(g, k, full, [T[0], T[1], T[2], T[3]], 0.24, LIGHT);
    inside(g, full, () => {
      line(g, k, offset(T[3], T[2], 1.0, c), 0.022);               // rudder hinge
      line(g, k, [[6.9, 0.32], [8.4, 0.32]], 0.018);
      line(g, k, [[7.5, 2.4], [8.8, 2.4]], 0.018);
      line(g, k, [[4.2, 0.2], [8.2, 0.2]], 0.014);
    });
    if (k !== 'c') return;
    for (let i = 0; i < 40; i++) {
      const z = 4 + rnd() * 4.4, s = rnd() * 2.7;
      g.strokeStyle = `rgba(16,17,19,${0.03 + rnd() * 0.06})`; g.lineWidth = 0.02 + rnd() * 0.05;
      g.beginPath(); g.moveTo(z, s); g.lineTo(z + 0.3 + rnd() * 1.2, s); g.stroke();
    }
    if (outer && P.finMark) {
      const col = mark('fin', 'rgba(200,205,209,0.74)');
      const FM = P.finMark;
      text(g, '07', FM.x, FM.y, 0.66, { flipY: true, col });
      text(g, P.serial ?? '', FM.sx, FM.sy, 0.15, { flipY: true, col });
      g.save(); g.translate(FM.rx, FM.ry); g.scale(1, -1); g.rotate(-Math.PI / 2); roundel(g, 0, 0, 0.2, col); g.restore();
    }
  };
  if (P.TAIL && P.tailFull) {                                        // (null: no fin)
    safe('the fin', () => draw('tailOut', fin(true)));
    safe('the inside of the fin', () => draw('tailIn', fin(false)));
  }

  // The opening where the pilot sits. No paint there: the canopy hides it from outside, and for the view
  // from the pilot's seat the skin is cut away along this line to show the cockpit underneath.
  // An aircraft brings its own opening (`well`), or null for none; left out, it is the first jet's.
  const well = P.well === undefined ? wellOutline() : P.well;
  if (Array.isArray(well) && well.length > 2) safe('the cockpit opening', () => {
    const [a, d, e, f] = REG.top(S), g = layers[0].g;
    g.save(); g.setTransform(a, 0, 0, d, e, f); g.globalCompositeOperation = 'destination-out'; path(g, well); g.fill(); g.restore();
  });

  // flat patches in one corner: black for the insides of intakes, plus gold glass and burnt metal
  // for the enemy jets, whose canopy and jet pipes share this sheet
  const patch = (u, col, orm) => {
    layers[0].g.fillStyle = col; layers[0].g.fillRect(S * u, S * 0.95, S * 0.05, S * 0.05);
    if (layers[1]) { layers[1].g.fillStyle = orm; layers[1].g.fillRect(H * u, H * 0.95, H * 0.05, H * 0.05); }
  };
  patch(0.95, '#050506', 'rgb(0,230,0)');
  patch(0.89, '#b98a3a', 'rgb(0,26,255)');
  patch(0.83, '#453f3b', 'rgb(0,112,215)');
  if (own) return null;

  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.flipY = false; t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: tex(cc, true), orm: tex(oc, false), bump: tex(bc, false) };
}

// Canopy frame: a dark sill and one hoop, drawn as a tint over the gold glass.
export function paintCanopy() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 256);
  g.fillStyle = '#24272b';
  g.fillRect(0, 0, 7, 256); g.fillRect(121, 0, 7, 256);      // sill, both sides
  g.fillRect(0, 0, 128, 10); g.fillRect(0, 232, 128, 24);    // front and back
  g.fillRect(0, 133, 128, 8);                                // the hoop behind the pilot's head
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  return t;
}

export function paintNozzle() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, '#4a4642'); gr.addColorStop(0.55, '#3a3431'); gr.addColorStop(1, '#5a4a3c');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(i * 32, 0, 3, 64);
    g.fillStyle = 'rgba(255,220,180,0.07)'; g.fillRect(i * 32 + 4, 0, 10, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  return t;
}
