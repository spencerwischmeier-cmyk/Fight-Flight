// The jet: paint, materials, afterburners, wingtip trails, and how cloud and sunlight fall on it.
import * as THREE from 'three';
import { Pass, mulberry32 } from './textures.js';
import { CLOUD_FIELD } from './shaders.js';
import { buildJetGeometry, fus, WING, STAB, TAIL, WINGTIP, STAB_PIVOT, ENGINE_X, NOSE_Z, TAIL_Z, EYE, wellOutline } from './jet-shape.js';
import { Cockpit } from './cockpit.js';
import { buildAirframeGeometry, airframeShape } from './airframe-shape.js';

const DEG = Math.PI / 180;
const FIRST = 'sf26';                         // the first jet's id (airframes.js): its shape is the one in jet-shape.js

// ---------------------------------------------------------------- paint
// One sheet holds the top view, the underside and both faces of a fin. Three versions are drawn
// together: colour, a roughness/metal map, and a bump map for the panel lines.
//
// `scheme` is a paint scheme from paint.js; anything it leaves out comes out as the plain grey. Given `own`, a
// colour canvas of the player's, only the colour is painted, onto that: the other two sheets are the same for
// every scheme, so the player's jet shares them.
const SHEET = 2048;
// The outlines the painter works from. P0 is the first jet's, with the numbers that used to be written into the
// painter itself; the other jets bring their own (airframe-shape.js), so the panels, the hinge lines and the
// markings land on their wings and fins.
const P0 = {
  fus, NOSE_Z, TAIL_Z, WING, wingFull: [[1.4, -2.4], ...WING, [1.4, 6.2]], STAB, stabHinge: [[1.95, 8.55], [4.6, 9.75]],
  TAIL, tailFull: [[3.2, -0.4], TAIL[0], TAIL[1], TAIL[2], TAIL[3], [8.2, -0.4]],
  soot: [[ENGINE_X, 8.5], [-ENGINE_X, 8.5]], mark: { x: 4.55, z: 3.35, tx: 4.5, tz: 3.45 },
  finMark: { x: 6.35, y: 1.42, sx: 6.2, sy: 0.74, rx: 7.05, ry: 2.25 }, serial: 'SF 26-117',
};
function paintJet(renderer, scheme = {}, own = null, P = P0, extra = null) {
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
      fn(g, L.k); g.restore();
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
  const inside = (g, outline, fn) => { g.save(); path(g, outline); g.clip(); fn(); g.restore(); };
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

  const outline = [];
  for (let i = 0; i <= 70; i++) { const z = P.NOSE_Z + (P.TAIL_Z - P.NOSE_Z) * i / 70; outline.push([P.fus(z).w, z]); }
  const body = [...outline, ...mirror(outline).reverse()];
  const wingEdge = [P.WING[0], P.WING[1], P.WING[2], P.WING[3], P.WING[4]];
  const wingFull = P.wingFull;
  const stabEdge = [P.STAB[0], P.STAB[1], P.STAB[2], P.STAB[3]];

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
      const ST = s > 0 ? P.STAB : mirror(P.STAB), SE = s > 0 ? stabEdge : mirror(stabEdge);
      fill(g, k, inset(s > 0 ? P.WING : mirror(P.WING), 0.66, s * 0.25, 0.1), DARK);
      band(g, k, W, WE, 0.4, LIGHT);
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
      for (const z of cuts) line(g, k, zig(z, P.fus(z).w * 1.02, z < -8 ? 0.14 : 0.16, z < -8 ? 0.3 : 0.46), 0.024);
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
        const z = -9 + rnd() * 17, w = P.fus(z).w * 0.82, x = (rnd() * 2 - 1) * w, a = 0.14 + rnd() * 0.3, b = 0.14 + rnd() * 0.36;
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
      const ST = s > 0 ? P.STAB : mirror(P.STAB);
      inside(g, ST, () => line(g, k, [[s * P.stabHinge[0][0], P.stabHinge[0][1]], [s * P.stabHinge[1][0], P.stabHinge[1][1]]], 0.016));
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
    for (const [ex, ez] of P.soot) {
      const gr = g.createRadialGradient(ex, ez, 0.1, ex, ez, 1.5);
      gr.addColorStop(0, 'rgba(12,11,10,0.55)'); gr.addColorStop(1, 'rgba(12,11,10,0)');
      g.fillStyle = gr; g.fillRect(ex - 1.5, ez - 1.9, 3, 3);
    }
    // markings
    const fx = !isTop, side = isTop ? 'top' : 'bottom', small = stencil(isTop, 'rgba(206,211,215,0.82)');
    roundel(g, isTop ? -P.mark.x : P.mark.x, P.mark.z, 0.44, mark(side, 'rgba(196,201,205,0.8)'));
    text(g, '07', isTop ? P.mark.tx : -P.mark.tx, P.mark.tz, 0.72, { flipX: fx, col: mark(side, 'rgba(196,201,205,0.62)') });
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
      const z = -8 + rnd() * 15.5, x = (rnd() * 2 - 1) * P.fus(z).w * 0.85;
      g.fillStyle = stencil(isTop, 'rgba(214,218,221,0.6)');
      for (let r = 0; r < 2 + Math.floor(rnd() * 3); r++) g.fillRect(x, z + r * 0.045, 0.1 + rnd() * 0.22, 0.018);
    }
  };
  draw('top', plan(true));
  draw('bottom', plan(false));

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
    if (outer) {
      const col = mark('fin', 'rgba(200,205,209,0.74)');
      const FM = P.finMark;
      text(g, '07', FM.x, FM.y, 0.66, { flipY: true, col });
      text(g, P.serial ?? '', FM.sx, FM.sy, 0.15, { flipY: true, col });
      g.save(); g.translate(FM.rx, FM.ry); g.scale(1, -1); g.rotate(-Math.PI / 2); roundel(g, 0, 0, 0.2, col); g.restore();
    }
  };
  draw('tailOut', fin(true));
  draw('tailIn', fin(false));

  // The opening where the pilot sits. No paint there: the canopy hides it from outside, and for the view
  // from the pilot's seat the skin is cut away along this line to show the cockpit underneath.
  { const [a, d, e, f] = REG.top(S), g = layers[0].g;
    g.save(); g.setTransform(a, 0, 0, d, e, f); g.globalCompositeOperation = 'destination-out'; path(g, wellOutline()); g.fill(); g.restore(); }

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
function paintCanopy() {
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

function paintNozzle() {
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

// ---------------------------------------------------------------- cloud and sunlight on the jet
const VEIL_PARS = /* glsl */`
varying vec3 vVeilWorld;
uniform sampler2D uCloudTex, uProbe;
uniform vec2 uVeilRes;
float remap(float x, float a, float b, float c, float d) { return c + (x - a) / (b - a) * (d - c); }
` + CLOUD_FIELD;
const VEIL_LIGHT = /* glsl */`
{ // a cloud between the jet and the sun dims the direct light
  float sunVis = texture2D(uProbe, vec2(0.5)).r;
  reflectedLight.directDiffuse *= sunVis; reflectedLight.directSpecular *= sunVis;
}`;
const VEIL_MAIN = /* glsl */`
{ // mist between the camera and this bit of the jet
  vec3 toFrag = vVeilWorld - cameraPosition;
  float jv = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float od = 0.0;
  for (int i = 0; i < 3; i++) {
    vec3 q = cameraPosition + toFrag * ((float(i) + jv) / 3.0);
    vec4 w = weatherAt(q.xz);
    if (w.r > 0.004) od += cloudDensity(q, w, 0.0, true);
  }
  if (od > 0.0) {
    float tv = exp(-od / 3.0 * length(toFrag) * SIGMA);
    vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes);
    gl_FragColor.rgb = mix(cl.rgb / max(1.0 - cl.a, 0.25), gl_FragColor.rgb, tv);
  }
}`;

function withVeil(mat, shared) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, shared);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVeilWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvVeilWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + VEIL_PARS)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + VEIL_LIGHT)
      .replace('#include <dithering_fragment>', VEIL_MAIN + '\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = () => 'veil-' + mat.type;
  return mat;
}

const PROBE_FRAG = /* glsl */`
precision highp float;
precision highp sampler2D;
precision highp sampler3D;
#define saturate(x) clamp(x, 0.0, 1.0)
in vec2 vUv;
out vec4 fragColor;
uniform vec3 uSunDir, uCamPos, uJetPos;
float remap(float x, float a, float b, float c, float d) { return c + (x - a) / (b - a) * (d - c); }
` + CLOUD_FIELD + /* glsl */`
void main() {
  // how much sun reaches the jet, and how thick the air is at the camera
  float od = 0.0, s = 40.0, t = 0.0;
  for (int i = 0; i < 9; i++) {
    vec3 q = uJetPos + uSunDir * (t + s * 0.5);
    vec4 w = weatherAt(q.xz);
    if (w.r > 0.004) od += cloudDensity(q, w, 1.0, false) * s;
    t += s; s *= 1.6;
  }
  vec4 wc = weatherAt(uCamPos.xz);
  float dc = wc.r > 0.004 ? cloudDensity(uCamPos, wc, 0.0, true) : 0.0;
  fragColor = vec4(exp(-od * SIGMA * 0.5), saturate(dc * 4.0), 0.0, 1.0);
}`;

// The sky as the jet's paint and canopy see it, for reflections.
function makeEnvironment(renderer, atmo) {
  const scene = new THREE.Scene();
  const a = atmo.ambSky, e = atmo.sunIrradiance(2.6);
  const sea = new THREE.Vector3(0.010 * (a[0] * 2.6 + e[0] * 0.14), 0.060 * (a[1] * 2.6 + e[1] * 0.14), 0.085 * (a[2] * 2.6 + e[2] * 0.14));
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uSkyLut: { value: atmo.texture }, uSunAz: { value: atmo.sunAz }, uSea: { value: sea } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D uSkyLut; uniform vec2 uSunAz; uniform vec3 uSea; varying vec3 vDir;
      vec3 skyLut(vec3 d) {
        float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
        vec2 h = d.xz / max(length(d.xz), 1e-5);
        float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
        return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
      }
      void main() {
        vec3 d = normalize(vDir), c;
        if (d.y >= 0.0) c = skyLut(d);
        else {
          vec3 hz = skyLut(normalize(vec3(d.x, 0.004, d.z)));
          vec3 up = skyLut(normalize(vec3(d.x, -d.y + 0.05, d.z)));
          float graze = pow(1.0 + d.y, 6.0);
          c = mix(uSea + up * (0.03 + 0.5 * graze), hz, graze * 0.85);
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), mat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0, 0.1, 200);
  pmrem.dispose(); mat.dispose();
  return rt.texture;
}

// ---------------------------------------------------------------- afterburner flame
function makeFlame() {
  const geo = new THREE.CylinderGeometry(0.14, 0.44, 1, 20, 10, true);
  geo.rotateX(Math.PI / 2); geo.translate(0, 0, 0.5);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 }, uLength: { value: 1 } },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uPower, uLength; varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        float along = vUv.y;                  // 0 at the nozzle, 1 at the tip of the flame
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float body = pow(facing, 1.7) * pow(1.0 - along, 2.1);
        float rings = 0.42 + 0.58 * pow(abs(sin(along * uLength * 3.2 + 0.6)), 3.0) * (1.0 - along);
        float flick = 0.88 + 0.12 * sin(uTime * 83.0 + along * 31.0) * sin(uTime * 47.0);
        vec3 col = mix(vec3(0.55, 0.72, 1.0), vec3(1.0, 0.36, 0.07), smoothstep(0.0, 0.42, along));
        gl_FragColor = vec4(col * body * rings * flick * uPower, 1.0);
      }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geo, mat);
}

// ---------------------------------------------------------------- vapour trails off the wingtips
class Trail {
  constructor(n = 56) {
    this.n = n;
    this.pts = new Float32Array(n * 3); this.str = new Float32Array(n); this.count = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3); this.misc = new Float32Array(n * 2 * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aMisc', new THREE.BufferAttribute(this.misc, 2).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setIndex(idx);
    this.material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: 'attribute vec2 aMisc; varying vec2 vMisc; void main() { vMisc = aMisc; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uColor; varying vec2 vMisc; void main() { float soft = sin(3.14159 * vMisc.x); gl_FragColor = vec4(uColor, vMisc.y * soft * soft); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false;
    this._t = new THREE.Vector3(); this._s = new THREE.Vector3(); this._c = new THREE.Vector3();
  }
  push(p, strength) {
    this.pts.copyWithin(3, 0, (this.n - 1) * 3); this.str.copyWithin(1, 0, this.n - 1);
    this.pts[0] = p.x; this.pts[1] = p.y; this.pts[2] = p.z; this.str[0] = strength;
    this.count = Math.min(this.n, this.count + 1);
  }
  shift(v) { for (let i = 0; i < this.n; i++) { this.pts[i * 3] += v.x; this.pts[i * 3 + 2] += v.z; } }
  rebuild(cam) {
    const n = this.n, P = this.pts;
    for (let i = 0; i < n; i++) {
      const last = Math.max(0, this.count - 1), j = Math.min(i, last), a = Math.max(0, j - 1), b = Math.min(last, j + 1);
      const px = P[j * 3], py = P[j * 3 + 1], pz = P[j * 3 + 2];
      this._t.set(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
      this._c.set(cam.x - px, cam.y - py, cam.z - pz);
      this._s.crossVectors(this._t, this._c);
      const l = this._s.length() || 1, age = i / (n - 1), w = (0.08 + 1.5 * age) / l;
      const o = i * 6;
      this.pos[o] = px + this._s.x * w; this.pos[o + 1] = py + this._s.y * w; this.pos[o + 2] = pz + this._s.z * w;
      this.pos[o + 3] = px - this._s.x * w; this.pos[o + 4] = py - this._s.y * w; this.pos[o + 5] = pz - this._s.z * w;
      const alpha = i < this.count ? this.str[j] * Math.pow(1 - age, 2.2) * Math.min(1, i / 2) : 0;
      this.misc[i * 4] = 0; this.misc[i * 4 + 1] = alpha; this.misc[i * 4 + 2] = 1; this.misc[i * 4 + 3] = alpha;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.aMisc.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- the jet itself
export class Jet {
  constructor(renderer, world, atmo) {
    this.atmo = atmo;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const geo = buildJetGeometry();
    // The plain grey sheet. The enemy jets borrow it (combat.js), so it stays as it is whatever the player
    // chooses: setPaint() below gives the player's jet a colour sheet of its own.
    const paint = paintJet(renderer);
    this.paint = paint;
    this.renderer = renderer;
    this.paintId = 'grey'; this.ownSheet = null; this.ownMap = null;
    this.scene = new THREE.Scene();
    this.scene.environment = makeEnvironment(renderer, atmo);
    this.scene.environmentIntensity = 2.6;      // a little fill light, so the jet reads against a bright sky
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.probeRT = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.probeRT.texture.minFilter = this.probeRT.texture.magFilter = THREE.NearestFilter;
    this.probe = new Pass(PROBE_FRAG, { uSunDir: world.shared.uSunDir, uCamPos: world.shared.uCamPos, uJetPos: { value: new THREE.Vector3() }, ...world.field });
    this.shared = { uCloudTex: { value: null }, uProbe: { value: this.probeRT.texture }, uVeilRes: { value: new THREE.Vector2(1, 1) }, ...world.field };
    // for everything further away than the player's own jet: enemies, missiles, smoke
    this.far = {
      uCloudTex: this.shared.uCloudTex, uVeilRes: this.shared.uVeilRes, uCloudDist: { value: null },
      uHaze: { value: new THREE.Vector3() }, uSmoke: { value: new THREE.Vector3(1, 1, 1) },
    };

    const skin = withVeil(new THREE.MeshStandardMaterial({
      map: paint.map, roughnessMap: paint.orm, metalnessMap: paint.orm, bumpMap: paint.bump, bumpScale: 0.8,
      roughness: 1, metalness: 1, envMapIntensity: 1.0,
    }), this.shared);
    const glass = withVeil(new THREE.MeshStandardMaterial({ map: paintCanopy(), color: 0xb98a3a, metalness: 1, roughness: 0.08, envMapIntensity: 0.75 }), this.shared);
    const bore = withVeil(new THREE.MeshStandardMaterial({ color: 0x1b1614, metalness: 0.2, roughness: 0.9, envMapIntensity: 0.08 }), this.shared);
    const pipe = withVeil(new THREE.MeshStandardMaterial({ map: paintNozzle(), color: 0xffffff, metalness: 0.85, roughness: 0.42, side: THREE.DoubleSide }), this.shared);
    const dark = withVeil(new THREE.MeshBasicMaterial({ color: 0x040405 }), this.shared);
    this.glow = new THREE.MeshBasicMaterial({ color: 0x000000 });

    const add = (g, m, shadow = true) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = shadow; this.group.add(mesh); return mesh; };
    skin.alphaTest = 0.5;                       // cuts the unpainted cockpit opening out of the skin (see paintJet)
    this.skin = skin;
    // (the meshes are kept by name: setAirframe() below gives them another jet's shape)
    this.mesh = { skin: add(geo.skin, skin), canopy: add(geo.canopy, glass) };
    this.mesh.canopy.castShadow = false;        // glass: the sun comes through it into the cockpit
    // what the pilot sees around them, shown only in the cockpit view
    this.cockpit = new Cockpit(m => withVeil(m, this.shared), geo.canopy);
    this.group.add(this.cockpit.group);
    this.mesh.nozzles = add(geo.nozzles, pipe);
    this.mesh.bores = add(geo.bores, bore, false);
    this.mesh.dark = add(geo.dark, dark, false);
    this.mesh.discs = geo.discs.map(d => add(d, this.glow, false));
    this.stabR = add(geo.stabR, skin); this.stabR.position.set(STAB_PIVOT.x, STAB_PIVOT.y, STAB_PIVOT.z);
    this.stabL = add(geo.stabL, skin); this.stabL.position.set(-STAB_PIVOT.x, STAB_PIVOT.y, STAB_PIVOT.z);

    this.flames = [1, -1].map(s => { const f = makeFlame(); f.position.set(s * ENGINE_X, 0.02, 9.6); this.group.add(f); return f; });

    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 4, far: 80 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun, this.sun.target);

    this.trails = [new Trail(), new Trail()];
    for (const t of this.trails) this.scene.add(t.mesh);
    this._v = new THREE.Vector3(); this._f = new THREE.Vector3();
    this.time = 0;
    // which jet this is. The first one's parts are the ones just built; the others are built when first asked for.
    this.airframeId = FIRST; this.shape = null; this.scheme = null;
    this._geo = { [FIRST]: geo }; this._add = add;
    this.wingtip = WINGTIP; this.stabPitch = 1; this.stabRoll = 1; this.flameWide = 1;
    this.ownOrm = null; this.ownBump = null;
  }

  // Change the jet's shape to another airframe (an id from airframes.js; anything unknown gives the first jet).
  // Like setPaint() this is for when the choice changes, never for every frame: it builds the shape the first time
  // it is asked for and paints the sheets again to fit it. The enemy jets are not touched.
  setAirframe(id, scheme = this.scheme) {
    const shape = airframeShape(id);
    id = shape ? id : FIRST;
    if (id === this.airframeId) return;
    const geo = this._geo[id] ?? (this._geo[id] = buildAirframeGeometry(id)), m = this.mesh;
    m.skin.geometry = geo.skin; m.canopy.geometry = geo.canopy; m.nozzles.geometry = geo.nozzles; m.bores.geometry = geo.bores; m.dark.geometry = geo.dark;
    this.stabR.geometry = geo.stabR; this.stabL.geometry = geo.stabL;
    for (const d of m.discs) this.group.remove(d);
    m.discs = geo.discs.map(d => this._add(d, this.glow, false));
    const pivot = shape ? shape.pivot : STAB_PIVOT;
    this.stabR.position.set(pivot.x, pivot.y, pivot.z); this.stabL.position.set(-pivot.x, pivot.y, pivot.z);
    this.stabPitch = shape ? shape.stabPitch : 1; this.stabRoll = shape ? shape.stabRoll : 1;
    const flames = shape ? shape.flames : [[ENGINE_X, 0.02, 9.6], [-ENGINE_X, 0.02, 9.6]];
    this.flames.forEach((f, i) => { f.visible = i < flames.length; if (f.visible) f.position.set(...flames[i]); });
    this.flameWide = shape ? shape.flameWide : 1;
    this.wingtip = shape ? shape.wingtip : WINGTIP;
    for (const t of this.trails) t.count = 0;
    this.airframeId = id; this.shape = shape;
    // the paint has to be laid out again for this shape
    this.paintId = null;
    this.setPaint(scheme ?? { id: 'grey', plain: true });
  }

  // Put a paint scheme from paint.js on the player's jet. This repaints a 2048 x 2048 sheet, so it is for when
  // the choice changes (the hangar, start-up), never for every frame. The enemy jets are not touched.
  setPaint(scheme) {
    if (!scheme || scheme.id === this.paintId) return;
    this.scheme = scheme;
    const skin = this.skin, other = this.shape;      // other: a jet that is not the first, which needs every sheet its own
    if (scheme.plain && !other) skin.map = this.paint.map;
    else {
      if (!this.ownSheet) {
        this.ownSheet = document.createElement('canvas');
        this.ownSheet.width = this.ownSheet.height = SHEET;
        this.ownMap = new THREE.CanvasTexture(this.ownSheet);
        this.ownMap.flipY = false; this.ownMap.anisotropy = this.paint.map.anisotropy;
        this.ownMap.colorSpace = THREE.SRGBColorSpace;
      }
      if (other && !this.ownOrm) {
        const sheet = () => {
          const c = document.createElement('canvas'); c.width = c.height = 1024;
          const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = this.paint.map.anisotropy;
          return t;
        };
        this.ownOrm = sheet(); this.ownBump = sheet();
      }
      if (other) {
        paintJet(this.renderer, scheme, this.ownSheet, { ...other.paint, serial: other.serial }, { o: this.ownOrm.image, b: this.ownBump.image });
        this.ownOrm.needsUpdate = this.ownBump.needsUpdate = true;
      } else paintJet(this.renderer, scheme, this.ownSheet);
      this.ownMap.needsUpdate = true;
      skin.map = this.ownMap;
    }
    // the roughness and bump sheets: the first jet shares the plain grey one's, another jet has its own
    const orm = other ? this.ownOrm : this.paint.orm, bump = other ? this.ownBump : this.paint.bump;
    if (skin.roughnessMap !== orm) { skin.roughnessMap = skin.metalnessMap = orm; skin.bumpMap = bump; }
    this.skin.envMapIntensity = scheme.shine ?? 1.0;      // a matt night scheme, a polished display one
    this.paintId = scheme.id;
  }

  update(dt, flight) {
    this.time += dt;
    this.group.position.copy(flight.pos);
    this.group.quaternion.copy(flight.quat);
    // tailplanes follow the stick: together to pitch, opposite ways to roll
    const p = flight.stickY * 13 * DEG, r = flight.stickX * 8 * DEG;
    this.stabR.rotation.x = -(p * this.stabPitch + r * this.stabRoll);      // (both 1 on the first jet; foreplanes tilt the other way)
    this.stabL.rotation.x = -(p * this.stabPitch - r * this.stabRoll);
    const b = flight.boost;
    for (const f of this.flames) {
      f.scale.set(this.flameWide, this.flameWide, 0.4 + 5.2 * b);
      f.material.uniforms.uTime.value = this.time;
      f.material.uniforms.uPower.value = 0.08 + 6.0 * b * b;
      f.material.uniforms.uLength.value = 0.4 + 5.2 * b;
    }
    this.glow.color.setRGB(1.0 * (0.06 + 14 * b), 0.42 * (0.06 + 14 * b), 0.12 * (0.06 + 14 * b));
    // trails show when the jet is being pulled hard
    const s = Math.min(1, Math.max(0, (flight.turn - 0.3) / 0.5)) * 0.4;
    if (flight.shift.lengthSq() > 0) for (const t of this.trails) t.shift(flight.shift);
    if (dt > 0.0005) {
      const tip = this.wingtip;
      this.trails[0].push(this._v.copy(tip).applyQuaternion(flight.quat).add(flight.pos), s);
      this._v.set(-tip.x, tip.y, tip.z);
      this.trails[1].push(this._v.applyQuaternion(flight.quat).add(flight.pos), s);
    }
  }

  // The sky has changed (scenery.js, setSky): paint the jets' reflections again from the new one.
  skyChanged() { return (this.scene.environment = makeEnvironment(this.renderer, this.atmo)); }

  // Draws the jet on top of the scenery already in world.hdr. `inside` is the view from the pilot's seat.
  render(renderer, camera, world, visible = true, inside = false) {
    const pos = this.group.position, e = world.sunAtCamera, a = this.atmo.ambSky, hz = this.atmo.ambHorizon;
    this.group.visible = visible;
    this.cockpit.group.visible = inside;
    // shadows: drawn tight round the cockpit from the pilot's seat, so the canopy frame's shadow is crisp; wide otherwise
    const sh = this.sun.shadow, half = inside ? 3 : 13;
    if (sh.camera.right !== half) {
      Object.assign(sh.camera, { left: -half, right: half, top: half, bottom: -half });
      sh.camera.updateProjectionMatrix();
      sh.bias = inside ? -0.0003 : -0.0006; sh.normalBias = inside ? 0.006 : 0.035;
    }
    const focus = inside ? this._f.copy(EYE).applyQuaternion(this.group.quaternion).add(pos) : pos;
    this.cockpit.light(inside, hz, e);
    this.probe.u.uJetPos.value.copy(pos);
    this.probe.render(renderer, this.probeRT);
    this.shared.uCloudTex.value = world.cloudTexture;
    this.shared.uVeilRes.value.set(world.width, world.height);
    this.far.uCloudDist.value = world.cloudRT.textures[1];
    this.far.uHaze.value.set(hz[0], hz[1], hz[2]);
    this.far.uSmoke.value.set(a[0] * 3.2 + e[0] * 0.085, a[1] * 3.2 + e[1] * 0.085, a[2] * 3.2 + e[2] * 0.085);
    this.sun.color.setRGB(e[0], e[1], e[2]);
    this.sun.position.copy(focus).addScaledVector(this.atmo.sunDir, 40);
    this.sun.target.position.copy(focus);
    for (const t of this.trails) {
      t.rebuild(camera.position);
      t.material.uniforms.uColor.value.set(a[0] * 3 + e[0] * 0.1, a[1] * 3 + e[1] * 0.1, a[2] * 3 + e[2] * 0.1);
    }
    renderer.setRenderTarget(world.hdr);
    renderer.clear(false, true, false);
    renderer.render(this.scene, camera);
  }
}
