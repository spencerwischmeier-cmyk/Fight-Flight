// The aircraft's paint: one sheet that holds the top view, the underside and both faces of a fin, drawn in code
// from the outlines every aircraft brings (`paint` in docs/AIRCRAFT.md). Three versions are drawn together: colour,
// a roughness-and-metal sheet, and a height sheet for the seams, fasteners and hatches, which is then turned into
// a normal map (normalFromHeight). What separates one panel from the next is a slight change of grey and of sheen,
// as on a real machine; the seams themselves are one pixel wide and faint. Nothing here needs WebGL, and the page
// is only asked for canvases, so tools/lookjointest.node.mjs runs the whole painter in plain Node behind a stand-in.
import * as THREE from 'three';
import { mulberry32 } from './textures.js';
import { drawPattern, drawEdges, drawBadge } from './paint-patterns.js';
import { fus, WING, STAB, TAIL, ENGINE_X, NOSE_Z, TAIL_Z, wellOutline } from './jet-shape.js';

// `scheme` is a paint scheme from paint.js; anything it leaves out comes out as the plain grey. Given `own`, a
// colour canvas of the player's, only the colour is painted, onto that: the other two sheets are the same for
// every scheme, so the player's jet shares them (`extra` = { o, n } canvases paints those too: another aircraft).
export const SHEET = 2048;
// where a fin's far face goes on the sheet: u is moved by `u`, and v from 0.76 + 0.23 h to `v` + `tall` h (h: height over 3.1 m)
export const FAR_FIN = { u: 0.75, v: 0.756, tall: 0.19 };
// The outlines the painter works from. P0 is the first jet's, with the numbers that used to be written into the
// painter itself; the other jets bring their own (airframe-shape.js), so the panels, the hinge lines and the
// markings land on their wings and fins.
export const P0 = {
  fus, NOSE_Z, TAIL_Z, WING, wingFull: [[1.4, -2.4], ...WING, [1.4, 6.2]], STAB, stabHinge: [[1.95, 8.55], [4.6, 9.75]],
  TAIL, tailFull: [[3.2, -0.4], TAIL[0], TAIL[1], TAIL[2], TAIL[3], [8.2, -0.4]],
  soot: [[ENGINE_X, 8.5], [-ENGINE_X, 8.5]], mark: { x: 4.55, z: 3.35, tx: 4.5, tz: 3.45 },
  finMark: { x: 6.35, y: 1.42, sx: 6.2, sy: 0.74, rx: 7.05, ry: 2.25 }, serial: 'SF 26-117',
};
// `later`, an empty list, spreads the work: nothing is drawn now, the list is filled with small steps to be called
// one after another over the coming frames (a step that gives back true wants calling again). See runSteps below.
export function paintJet(renderer, scheme = {}, own = null, P = P0, extra = null, later = null) {
  // `scheme.layer` splits the colour sheet for the paint shop (src/paint-shop.js), which changes colours with every tap:
  // 'wear' paints all that no choice of colours changes (seams, stains, small print) on a clear canvas, once; 'coat' lays
  // colours, that canvas (`scheme.wear`) and the marks over each other in one go, a few thousandths of a second.
  const S = SHEET, H = 1024, wearOnly = scheme.layer === 'wear', coatOnly = scheme.layer === 'coat';
  const mk = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const all = !own || !!(extra?.o && extra?.n);            // paint the roughness and height sheets as well as the colour
  const cc = own ?? mk(S), oc = all ? extra?.o ?? mk(H) : null, bc = all ? mk(S) : null;      // (bc: the height sheet, given back once the normal map is made)
  const layers = [{ g: cc.getContext('2d'), n: S, k: 'c' }];
  if (all) layers.push({ g: oc.getContext('2d'), n: H, k: 'o' }, { g: bc.getContext('2d', { willReadFrequently: true }), n: S, k: 'b' });      // (the height sheet is read back to make the normal map)
  // the coating: a soft metallic sheen (roughness in green, metal in blue), level height
  const BASE = { c: scheme.base ?? '#888d92', o: 'rgb(0,108,138)', b: 'rgb(128,128,128)' };
  if (wearOnly) cc.getContext('2d').clearRect(0, 0, S, S);
  else for (const L of layers) { L.g.globalCompositeOperation = 'source-over'; L.g.globalAlpha = 1; L.g.fillStyle = BASE[L.k]; L.g.fillRect(0, 0, L.n, L.n); }
  // marking colours: a scheme may give its own for the top, the underside and the fins
  const M = scheme.marks ?? {};
  const mark = (where, plain) => M[where] ?? M.top ?? plain;
  const stencil = (isTop, plain) => (isTop ? M.stencil : M.stencilUnder ?? M.stencil) ?? plain;

  const REG = {
    top: n => [n * 0.5 / 14.4, n * 0.74 / 21, n * 0.25, n * 10.5 * 0.74 / 21, [0, 0, n * 0.5, n * 0.75]],
    bottom: n => [-n * 0.5 / 14.4, n * 0.74 / 21, n * 0.75, n * 10.5 * 0.74 / 21, [n * 0.5, 0, n * 0.5, n * 0.75]],
    tailOut: n => [n * 0.25 / 5.8, n * 0.23 / 3.1, -3.4 * n * 0.25 / 5.8, n * 0.76, [0, n * 0.752, n * 0.25, n * 0.248]],
    tailIn: n => [n * 0.25 / 5.8, n * 0.23 / 3.1, n * 0.25 - 3.4 * n * 0.25 / 5.8, n * 0.76, [n * 0.25, n * 0.752, n * 0.25, n * 0.248]],
    // the fin face that is laid on the sheet the other way round (see `fin` below) has this strip to itself on the
    // player's aircraft: the same strip as tailOut, mirrored end to end, three quarters of a sheet to the right and
    // a little lower (it stops short of the flat patches in the corner; the strip next to tailIn is not free: the
    // heavy enemy's shape uses it). FAR_FIN says the same to jet-mount.js, which moves the face's corners here.
    tailFlip: n => [-n * 0.25 / 5.8, n * FAR_FIN.tall / 3.1, n * FAR_FIN.u + 9.2 * n * 0.25 / 5.8, n * FAR_FIN.v, [n * FAR_FIN.u, n * 0.752, n * 0.25, n * 0.198]],
  };
  // One region of the sheet, on every layer. `fn` may be a generator (it yields between its stages, so a spread
  // paint can stop there for this frame): nothing else draws on that layer until it has finished.
  const draw = (region, fn) => {
    for (const L of layers) {
      let it = null;
      const step = () => {
        const g = L.g;
        try {
          if (!it) {
            const [a, d, e, f, clip] = REG[region](L.n);
            g.save(); g.beginPath(); g.rect(...clip); g.clip(); g.setTransform(a, 0, 0, d, e, f);
            it = fn(g, L.k) ?? {};
          }
          if (it.next && !it.next().done) return true;
        } catch (e) { console.warn(`The painter skipped part of ${region}:`, e?.message ?? e); }
        g.restore();
        return false;
      };
      if (later) later.push(step); else while (step());
    }
  };
  const run = fn => { if (later) later.push(() => { fn(); }); else fn(); };
  const PX = 14.4 / (S * 0.5);                    // one pixel of the colour sheet, in metres
  const path = (g, pts, close = true) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); };
  const mirror = pts => pts.map(p => [-p[0], p[1]]);
  const centre = pts => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  const inset = (pts, k, dx = 0, dz = 0) => { const c = centre(pts); return pts.map(p => [c[0] + dx + (p[0] - c[0]) * k, c[1] + dz + (p[1] - c[1]) * k]); };
  const LINE = { c: scheme.line ?? 'rgba(24,27,31,0.72)', o: 'rgb(0,160,120)', b: 'rgb(58,58,58)' };
  const LIGHT = { c: scheme.light ?? '#a9aeb1', o: 'rgb(0,98,134)' };
  const DARK = { c: scheme.dark ?? '#6f757b', o: 'rgb(0,122,128)' };
  const DARKER = { c: scheme.darker ?? '#596066', o: 'rgb(0,150,40)' };       // the nose cone: not metal, and matt
  // A seam between two panels. In the colour it is one pixel wide and faint, with a little grime settled along it;
  // most of it is felt through the height sheet (a fine groove) and the roughness. While `rivets` is set the same
  // call lays a row of fasteners either side of the seam instead: a dotted stroke with its middle wiped out again.
  // No two seams are alike, and none is the same from end to end (round 10): each has a strength of its own, taken
  // from where it starts so the three sheets agree, and goes over some lengths of itself a second time. Along about
  // half the main seams runs a flat band of sealing tape, a shade lighter and smoother than the paint.
  // The height sheet carries a second thing, the FINISH: green over red is worn or bare metal, under it is grime (a
  // plain grey is neither). normalFromHeight puts it in the normal map's third number, which was going to waste.
  let rivets = false, seamsOf = [];          // (seamsOf: the seams of the region being drawn on the roughness sheet, for `film`)
  const line = (g, k, pts, w = 0.022, close = false) => {
    g.lineJoin = 'miter'; g.lineCap = 'butt';
    const R = mulberry32(Math.abs(Math.round(pts[0][0] * 317 + pts[0][1] * 1031 + pts[pts.length - 1][0] * 71 + pts.length * 13)) + 1), f = 0.5 + 0.75 * R(), kind = R();
    if (rivets) {
      if (k !== 'b' || w < 0.016) return;
      g.setLineDash([0.02, 0.05 + 0.03 * kind]); path(g, pts, close); g.strokeStyle = f > 0.8 ? 'rgb(116,204,116)' : 'rgb(116,166,116)'; g.lineWidth = 0.125; g.stroke();
      g.setLineDash([]); path(g, pts, close); g.strokeStyle = BASE.b; g.lineWidth = 0.082; g.stroke();
      return;
    }
    const main = w >= 0.02;                         // a main seam; the rest (hatches, ribs) are fainter still
    const again = [0.15 + R() * 0.9, 0.3 + R() * 1.6, 0.1 + R() * 0.5, 0.2 + R() * 0.9], off = R() * 3;
    const twice = () => { g.setLineDash(again); g.lineDashOffset = off; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; };
    const tape = main && kind < 0.55;
    if (k === 'c') {
      path(g, pts, close); g.strokeStyle = tape ? 'rgba(226,231,235,0.075)' : `rgba(14,16,19,${main ? 0.05 : 0.028})`; g.lineWidth = w * (tape ? 6 : 5); g.stroke();
      path(g, pts, close); g.strokeStyle = LINE.c; g.lineWidth = PX * 1.1;
      g.globalAlpha = (main ? 0.36 : 0.24) * f; g.stroke(); g.globalAlpha = main ? 0.3 : 0.24; twice(); g.globalAlpha = 1;
    } else if (k === 'o') {
      if (main || w >= 0.014) seamsOf.push([pts, close, (main ? 1 : 0.6) * f]);
      if (main) { g.globalAlpha = tape ? 0.45 : 0.3; path(g, pts, close); g.strokeStyle = tape ? 'rgb(0,84,120)' : LINE.o; g.lineWidth = tape ? w * 6 : PX * 2.2; g.stroke(); g.globalAlpha = 1; }
    } else {
      const deep = Math.round((main ? 44 : 22) * f), a = 128 - deep;
      path(g, pts, close); g.strokeStyle = `rgb(${a},${Math.max(0, a - (main ? 60 : 30))},${a})`; g.lineWidth = PX * 1.4; g.stroke();
      g.strokeStyle = `rgb(${a - (main ? 22 : 12)},${Math.max(0, a - (main ? 100 : 60))},${a})`; twice();
    }
  };
  // Where oil creeps out of the seams and is drawn back by the air: streaks in the RED of the roughness sheet, which three.js
  // leaves alone; how much of it is seen is the flight's doing (WORN in jet-worn.js). One small picture of a streak, put
  // down behind every seam that lies across the airflow, thicker where the hatches weep and round the engines.
  // `fin`: that strip is laid with the airflow along x. 1200 or so on a whole aircraft.
  let smear = null;
  const film = (g, seed, much, spots = [], fin = false) => {
    if (!smear) {
      smear = mk(64); const q = smear.getContext('2d'), a = q.createLinearGradient(0, 0, 0, 64), b = q.createLinearGradient(0, 0, 64, 0);
      a.addColorStop(0, 'rgba(255,0,0,0.75)'); a.addColorStop(0.12, 'rgba(255,0,0,1)'); a.addColorStop(0.5, 'rgba(255,0,0,0.42)'); a.addColorStop(1, 'rgba(255,0,0,0)');
      b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.3, '#000'); b.addColorStop(0.7, '#000'); b.addColorStop(1, 'rgba(0,0,0,0)');
      q.fillStyle = a; q.fillRect(0, 0, 64, 64); q.globalCompositeOperation = 'destination-in'; q.fillStyle = b; q.fillRect(0, 0, 64, 64);
    }
    const R = mulberry32(seed), was = seamsOf; seamsOf = [];
    g.save(); g.globalCompositeOperation = 'lighter';
    if (fin) g.transform(0, 1, 1, 0, 0, 0);                  // (x and y change places: the airflow is down the page again)
    const put = (x, z, w, len, a) => { g.globalAlpha = Math.min(1, a); g.drawImage(smear, x - w / 2, z, w, len); };
    const aft = z => (fin ? 0.7 : 0.55 + 0.65 * Math.min(1, Math.max(0, (z + 2) / 7)));      // (the engines are behind)
    for (const [pts, close, k] of was) for (let i = 0; i < pts.length - (close ? 0 : 1); i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], [x0, z0, x1, z1] = fin ? [p[1], p[0], q[1], q[0]] : [p[0], p[1], q[0], q[1]], wide = Math.abs(x1 - x0);
      if (!(wide > 0.06) || wide < 0.35 * Math.abs(z1 - z0)) continue;
      for (let n = Math.min(60, Math.ceil(wide / 0.17)), j = 0; j < n; j++) {
        const t = (j + R()) / n, s = R(), a = R(); if (a < 0.3) continue;
        put(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0.07 + 0.3 * s * s, 0.25 + 1.5 * R() * R() + 0.3 * s, much * k * (0.16 + 0.75 * (a - 0.3)) * aft(z0));
      }
    }
    for (const [x, z, a] of spots) put(x, z, 0.09 + 0.08 * R(), 0.7 + 1.4 * R(), 0.9 * a * much);
    g.restore();
  };
  const fill = (g, k, pts, col, alpha = 1) => { if (!col[k]) return; g.globalAlpha = k === 'c' ? alpha : 1; path(g, pts); g.fillStyle = col[k]; g.fill(); g.globalAlpha = 1; };
  // a stripe of colour just inside part of an outline
  const band = (g, k, outline, edge, width, col) => {
    if (!col[k]) return;
    g.save(); path(g, outline); g.clip(); path(g, edge, false);
    if (k === 'c') g.globalAlpha = 0.72;            // (a lighter edge, not a painted outline)
    g.strokeStyle = col[k]; g.lineWidth = width * 2; g.lineJoin = 'miter'; g.stroke(); g.restore();
  };
  const inside = (g, outline, fn) => { g.save(); path(g, outline); g.clip(); try { fn(); } finally { g.restore(); } };
  // a line parallel to a-b, moved `dist` toward `toward`
  const offset = (a, b, dist, toward) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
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
  // One panel's own tone: a touch lighter or darker than its neighbours, and a touch smoother or rougher.
  // (`R` is asked for its two numbers whatever the sheet, so the three sheets stay in step with each other.)
  const tone = (g, k, R, pts, strength = 1) => {
    const t = (R() * 2 - 1) * strength, u = (R() * 2 - 1) * strength;
    if (k === 'b') return;
    path(g, pts);
    g.fillStyle = k === 'c' ? (t > 0 ? `rgba(236,240,244,${(0.085 * t).toFixed(3)})` : `rgba(8,10,12,${(-0.105 * t).toFixed(3)})`)
      : `rgba(0,${u > 0 ? 58 : 176},${u > 0 ? 150 : 126},${(0.34 * Math.abs(u)).toFixed(3)})`;
    g.fill();
  };
  // a panel that was changed (`t` picks how it differs), with its own seam round it
  const swap = (g, k, pts, t) => {
    if (!rivets && k !== 'b') {
      path(g, pts);
      g.fillStyle = k === 'c' ? (t < 0.4 ? 'rgba(222,225,224,0.13)' : t < 0.8 ? 'rgba(30,36,44,0.15)' : 'rgba(150,146,112,0.13)') : `rgba(0,${t < 0.4 ? 72 : t < 0.8 ? 158 : 178},${t < 0.8 ? 138 : 60},0.6)`;
      g.fill();
    }
    line(g, k, pts, 0.018, true);
  };
  // soft uneven patches inside the panels: sun-faded, handled, washed
  const mottle = (g, k, R, n, x0, x1, z0, z1, along) => {
    if (k === 'b') return;
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), r = 0.15 + R() * 1.1, a = R(), big = i % 9 === 0 ? 2.2 : 1;
      g.fillStyle = k === 'c' ? (a < 0.5 ? `rgba(255,255,255,${big > 1 ? 0.018 : 0.024})` : `rgba(0,0,0,${big > 1 ? 0.024 : 0.032})`) : `rgba(0,${a < 0.5 ? 56 : 200},138,0.075)`;
      g.beginPath(); g.ellipse(x, z, r * (along ? 0.6 : 1.7) * big, r * (along ? 1.7 : 0.6) * big, 0, 0, 7); g.fill();
    }
  };
  // shading baked into the paint where one part meets another: a soft dark line, widest and faintest first
  const shade = (g, k, pts, w, a, close = false) => {
    if (k !== 'c') return;
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const m of [1, 0.62, 0.3]) { path(g, pts, close); g.strokeStyle = `rgba(6,7,9,${a})`; g.lineWidth = w * m; g.stroke(); }
    g.lineCap = 'butt'; g.lineJoin = 'miter';
  };
  // a leading edge: the paint worn thin in places, and chipped through to the metal in smaller ones
  const edgeWear = (g, k, clip, a, b, seed) => {
    const R = mulberry32(seed), dash = [];
    for (let i = 0; i < 14; i++) dash.push(0.03 + R() * R() * 0.5, 0.05 + R() * 0.55);
    inside(g, clip, () => {
      g.lineCap = 'butt';
      if (k === 'b') {      // (the finish: worn along the very edge, gone to metal in chips)
        path(g, [a, b], false); g.setLineDash(dash); g.strokeStyle = 'rgb(128,172,128)'; g.lineWidth = 0.09; g.stroke();
        g.setLineDash(dash.map(v => v * 0.37)); g.strokeStyle = 'rgb(126,250,126)'; g.lineWidth = 0.045; g.stroke(); g.setLineDash([]);
        return;
      }
      path(g, [a, b], false); g.setLineDash(dash); g.strokeStyle = k === 'c' ? 'rgba(170,173,172,0.3)' : 'rgba(0,80,205,0.5)'; g.lineWidth = 0.14; g.stroke();
      path(g, [a, b], false); g.setLineDash(dash.map(v => v * 0.37)); g.strokeStyle = k === 'c' ? 'rgba(198,200,198,0.5)' : 'rgba(0,62,235,0.7)'; g.lineWidth = 0.05; g.stroke();
      g.setLineDash([]);
    });
  };
  // a stain dragged back by the airflow, fading as it goes
  const streak = (g, x, z, len, w, rgb, a, dx = 0) => {
    const gr = g.createLinearGradient(x, z, x + dx, z + len);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.strokeStyle = gr; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, z); g.lineTo(x + dx, z + len); g.stroke(); g.lineCap = 'butt';
  };

  const LOUD = ['NO STEP', 'FUEL', 'HOIST', 'NO PUSH', 'GROUND', 'JACK PAD', 'LIFT HERE', 'OXYGEN'];
  const QUIET = ['TURN TO CLOSE', 'DRAIN DAILY', 'HYD OIL ONLY', 'CHECK SEAL', 'PRESS TO TEST', 'LATCH BOTH ENDS', 'VENT', 'DO NOT PAINT', '24 V DC', 'EARTH HERE', 'TORQUE 40', 'SEE CARD 7'];

  // The scheme's own colours: a different coat for the underside or the fins, then its flat shapes, laid over
  // the base coat before the weathering and the panel lines go on. The plain grey has none.
  const livery = (g, where) => {
    if (wearOnly) return;
    if (where === 'bottom' && scheme.under) { g.fillStyle = scheme.under; g.fillRect(-7.4, -10.7, 14.8, 21.8); }
    if (where === 'fin' && scheme.fin) { g.fillStyle = scheme.fin; g.fillRect(3.2, -0.2, 6.2, 3.5); }
    for (const f of scheme.shapes ?? []) {
      if (!f.on.includes(where)) continue;
      g.fillStyle = f.col;
      path(g, f.pts); g.fill();
      if (where !== 'fin' && f.mirror !== false) { path(g, mirror(f.pts)); g.fill(); }
    }
    if (scheme.pattern) drawPattern(g, where, scheme, P);
    if (scheme.edge) drawEdges(g, where, scheme, P);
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
  if (!good([P.gun ?? 0], 1)) P.gun = null;                 // [x, z, face] of the gun's muzzle (gunPlan), if jet.js passed it on
  // An aircraft brings its own cockpit opening (`well`), or null for none; left out, it is the first jet's.
  const well = P.well === undefined ? wellOutline() : good(P.well, 3) ? P.well : null;
  const halfAt = z => { let w; try { w = P.fus(z)?.w; } catch { w = 0; } return Number.isFinite(w) ? Math.max(0.02, w) : 0.02; };
  // where the first jet's seams fall along its body, carried over to a body of another length
  const zf = z => P.NOSE_Z + (z - NOSE_Z) * (P.TAIL_Z - P.NOSE_Z) / (TAIL_Z - NOSE_Z);
  const outline = [];
  for (let i = 0; i <= 70; i++) { const z = P.NOSE_Z + (P.TAIL_Z - P.NOSE_Z) * i / 70; outline.push([halfAt(z), z]); }
  const body = [...outline, ...mirror(outline).reverse()];
  const wingEdge = [P.WING[0], P.WING[1], P.WING[2], P.WING[3], P.WING[4]];
  const wingFull = P.wingFull;
  const stabEdge = P.STAB ? [P.STAB[0], P.STAB[1], P.STAB[2], P.STAB[3]] : null;      // (null: no tailplane)
  const ribs = [0.22, 0.44, 0.63, 0.82].map(t => P.WING[0][0] + (P.WING[1][0] - P.WING[0][0]) * t);      // where the wing's panels meet, out along the span

  // is a point on the wing (either one)?
  const within = (x, z) => { x = Math.abs(x); let hit = false; for (let i = 0, W = P.WING, j = W.length - 1; i < W.length; j = i++) { const a = W[i], b = W[j]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])) hit = !hit; } return hit; };
  // the badge on one wing and the number on the other; and what stands on the fin (`at` turns the strip round, see `fin`)
  const badge = scheme.badge ?? 'ring', number = scheme.number ?? '07';
  const wingMarks = (g, isTop) => {
    const where = isTop ? 'top' : 'bottom';
    if (!P.mark) return;
    const x = isTop ? -P.mark.x : P.mark.x, col = mark(where, 'rgba(196,201,205,0.8)');
    if (badge === 'ring') roundel(g, x, P.mark.z, 0.44, col); else drawBadge(g, badge, x, P.mark.z, 0.46, col, isTop ? 1 : -1);
    text(g, number, isTop ? P.mark.tx : -P.mark.tx, P.mark.tz, 0.72, { flipX: !isTop, col: mark(where, 'rgba(196,201,205,0.62)') });
  };
  const finMarks = (g, far, at) => {
    const FM = P.finMark, col = mark('fin', 'rgba(200,205,209,0.74)');
    text(g, number, at(FM.x), FM.y, 0.66, { flipY: true, flipX: far, col });
    text(g, P.serial ?? '', at(FM.sx), FM.sy, 0.15, { flipY: true, flipX: far, col });
    if (badge !== 'ring') { drawBadge(g, badge, at(FM.rx), FM.ry, 0.27, col, far ? -1 : 1, -1); return; }
    g.save(); g.translate(at(FM.rx), FM.ry); g.scale(1, -1); g.rotate(-Math.PI / 2); roundel(g, 0, 0, 0.2, col); g.restore();
  };
  const finLetters = (g, far) => {
    const FM = P.finMark, full = P.tailFull;
    finMarks(g, far, z => z);
    if (far) return;
    // One of the two outer faces is laid on the sheet the other way round, so its lettering reads the right way
    // (the right face of a single fin, the outside of a right-hand fin): it sees this strip mirrored end to end
    // about its middle. Where a fin sits to one end of the strip that face would see no markings at all, so
    // they are painted once more at the mirrored place, but only if the first face cannot see them there.
    const flip = z => 3.4 + 9.2 - z;
    const within = (z, y) => { let hit = false; for (let i = 0, j = full.length - 1; i < full.length; j = i++) { const a = full[i], b = full[j]; if ((a[1] > y) !== (b[1] > y) && z < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) hit = !hit; } return hit; };
    const z0 = Math.min(FM.x - 0.45, FM.sx - 0.6, FM.rx - 0.25), z1 = Math.max(FM.x + 0.45, FM.sx + 0.6, FM.rx + 0.25);
    const y0 = Math.min(FM.y, FM.sy, FM.ry) - 0.3, y1 = Math.max(FM.y, FM.sy, FM.ry) + 0.3;
    let seen = false;
    for (let i = 0; i <= 4 && !seen; i++) for (let j = 0; j <= 4 && !seen; j++) seen = within(flip(z0 + (z1 - z0) * i / 4), y0 + (y1 - y0) * j / 4);
    if (!seen) finMarks(g, false, flip);
  };
  const plan = isTop => function* (g, k) {
    const side = isTop ? 0 : 500;
    const cuts = (isTop ? [-8.45, -6.95, -2.25, -0.55, 1.45, 3.3, 5.1, 6.7, 7.85] : [-8.45, -6.2, -3.9, -1.4, 3.9, 5.6, 7.85]).map(zf);
    const cutLine = z => zig(z, halfAt(z) * 1.02, z < zf(-8) ? 0.14 : 0.16, z < zf(-8) ? 0.3 : 0.46);
    const wings = [1, -1].map(s => ({ s, W: s > 0 ? P.WING : mirror(P.WING), full: s > 0 ? wingFull : mirror(wingFull), ST: P.STAB ? (s > 0 ? P.STAB : mirror(P.STAB)) : null }));
    const stains = [];      // where something behind a hatch or a hinge weeps: [x, z, how strongly] (filled by seams())
    // Every seam. Called once to lay the fasteners in the height sheet, and again further down for the seams themselves.
    const seams = () => {
      const R = mulberry32(7 + side);
      inside(g, body, () => {
        for (const z of cuts) line(g, k, cutLine(z), 0.024);
        for (const s of [1, -1]) {
          if (isTop) {
            line(g, k, [[s * 0.5, zf(-2.25)], [s * 0.5, zf(8.5)]], 0.02);
            line(g, k, [[s * 1.56, zf(1.45)], [s * 1.56, zf(8.5)]], 0.02);
            line(g, k, [[s * 1.02, zf(1.6)], [s * 1.02, zf(7.7)]], 0.014);
          } else {
            line(g, k, [[s * 0.85, zf(-1.4)], [s * 0.85, zf(3.9)]], 0.022);
            line(g, k, [[0, zf(-1.4)], [0, zf(3.9)]], 0.018);
            line(g, k, [[s * 1.15, zf(0.2)], [s * 1.9, zf(0.2)], [s * 1.9, zf(3.4)], [s * 1.15, zf(3.4)]], 0.02, true);
            line(g, k, [[s * 0.2, zf(-6.0)], [s * 0.2, zf(-4.2)]], 0.016);
          }
        }
        // small access hatches: each a shade off its surroundings, some standing a hair proud of the skin
        for (let i = 0; i < (isTop ? 16 : 13); i++) {
          const z = zf(-9 + R() * 17), w = halfAt(z) * 0.82, x = (R() * 2 - 1) * w, a = 0.14 + R() * 0.3, b = 0.14 + R() * 0.36, t = R();
          const box = [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
          if (!rivets) {
            path(g, box);
            if (k === 'b') { if (t < 0.3) { g.fillStyle = 'rgb(137,137,137)'; g.fill(); } }
            else if (k === 'c') { g.fillStyle = t < 0.5 ? `rgba(240,243,246,${(0.02 + t * 0.08).toFixed(3)})` : `rgba(6,8,10,${(0.02 + (t - 0.5) * 0.1).toFixed(3)})`; g.fill(); }
            else { g.fillStyle = `rgba(0,${t < 0.5 ? 66 : 172},138,0.24)`; g.fill(); }
          }
          line(g, k, box, 0.016, true);
          if (!rivets) stains.push([x + (t - 0.5) * a, z + b, t < 0.35 ? 1 : 0.45]);
        }
        // panels that were changed: a sheet of skin from another aircraft or a newer tin of paint, plainly a different
        // grey, with fasteners all round
        const S2 = mulberry32(131 + side);
        for (let i = 0; i < 5; i++) {
          const z = zf(-7.4 + (i + S2() * 0.7) * 2.9), w = halfAt(z), x0 = (S2() * 1.3 - 0.75) * w, x1 = x0 + 0.3 + S2() * 0.55, d = 0.3 + S2() * 0.55, cut = 0.1 * S2(), t = S2();
          swap(g, k, [[x0 + cut, z], [x1, z], [x1, z + d - cut], [x1 - cut, z + d], [x0, z + d], [x0, z + cut]], t);
        }
      });
      for (const { s, W, full, ST } of wings) {
        const c = centre(W);
        inside(g, full, () => {
          const le = offset(W[0], W[1], 0.62, c), fl = offset(W[4], W[3], 1.12, c), ai = offset(W[3], W[2], 0.86, c);
          line(g, k, le, 0.022);                               // leading-edge flap
          line(g, k, [fl[0], [W[3][0] * 0.97 + c[0] * 0.03, fl[1][1] + 0.12 * 1], ai[1]], 0.024);   // flap and aileron hinge
          for (const x of ribs) line(g, k, [[s * x, -11], [s * x, 11]], 0.014);
          // one or two changed panels between two ribs, and the hinges weep
          const S2 = mulberry32(151 + side + (s > 0 ? 0 : 7));
          for (let i = 0; i < 2; i++) {
            const j = Math.floor(S2() * 3), t0 = 0.2 + S2() * 0.4, len = 0.45 + S2() * 0.7, u = S2(), zc = c[1] - 1.1 + 2.2 * t0;
            swap(g, k, [[s * ribs[j], zc], [s * ribs[j + 1], zc + 0.3], [s * ribs[j + 1], zc + 0.3 + len], [s * ribs[j], zc + len]], u);
          }
          if (!rivets) for (let i = 0; i < 11; i++) { const t = S2(), l = i % 3 ? [fl[0], [W[3][0] * 0.97 + c[0] * 0.03, fl[1][1] + 0.12]] : le; stains.push([l[0][0] + (l[1][0] - l[0][0]) * t, l[0][1] + (l[1][1] - l[0][1]) * t, 0.3 + 0.5 * S2()]); }
        });
        if (ST && P.stabHinge) inside(g, ST, () => line(g, k, [[s * P.stabHinge[0][0], P.stabHinge[0][1]], [s * P.stabHinge[1][0], P.stabHinge[1][1]]], 0.016));
      }
      // what the aircraft adds of its own: booms, a second tail, gloves, the hinge lines of its movers
      for (const m of P.more) {
        line(g, k, m.pts, m.width ?? 0.02, !!m.closed);
        if (m.mirror !== false) line(g, k, mirror(m.pts), m.width ?? 0.02, !!m.closed);
      }
    };

    if (k === 'c') livery(g, isTop ? 'top' : 'bottom');
    if (k === 'b') { rivets = true; try { seams(); } finally { rivets = false; } }
    // ---- tone: bands of panels along the body, strips out along each wing, each a little different
    { const R = mulberry32(11 + side);
      inside(g, body, () => {
        const zs = [P.NOSE_Z - 0.4, ...cuts, P.TAIL_Z + 0.4];
        for (let i = 0; i < zs.length - 1; i++) {
          const a = i ? cutLine(zs[i]) : [[0, zs[i]]], b = i < zs.length - 2 ? cutLine(zs[i + 1]) : [[0, zs[i + 1]]];
          tone(g, k, R, [[-8, a[0][1]], ...a, [8, a[a.length - 1][1]], [8, b[b.length - 1][1]], ...b.slice().reverse(), [-8, b[0][1]]]);
        }
        const xs = isTop ? [0, 0.5, 1.02, 1.56, 8] : [0, 0.85, 1.9, 8];
        for (let j = 0; j < xs.length - 1; j++) for (const s of [1, -1]) tone(g, k, R, [[s * xs[j], -11], [s * xs[j + 1], -11], [s * xs[j + 1], 11], [s * xs[j], 11]], 0.55);
      });
      for (const { s, W, full, ST } of wings) {
        const c = centre(W), xs = [0, ...ribs, 9];
        inside(g, full, () => {
          for (let j = 0; j < xs.length - 1; j++) tone(g, k, R, [[s * xs[j], -11], [s * xs[j + 1], -11], [s * xs[j + 1], 11], [s * xs[j], 11]]);
          const fl = offset(W[4], W[3], 1.12, c), ai = offset(W[3], W[2], 0.86, c);
          tone(g, k, R, [fl[0], [W[3][0] * 0.97 + c[0] * 0.03, fl[1][1] + 0.12], ai[1], [W[2][0] * 1.3, W[2][1] + 3], [W[4][0] * 0.5, W[4][1] + 3]], 0.8);      // the flap and aileron
        });
        if (ST) tone(g, k, R, ST, 0.8);
      }
    }
    yield;
    mottle(g, k, mulberry32(21 + side + (k === 'o' ? 7 : 0)), 620, -7, 7, -10.5, 10.5, true);
    // darker panels set into the wings and tailplanes, lighter edging round everything
    for (const { s, W, full, ST } of wings) {
      fill(g, k, inset(W, 0.66, s * 0.25, 0.1), DARK, 0.7);
      band(g, k, full, s > 0 ? wingEdge : mirror(wingEdge), 0.4, LIGHT);
      if (!ST) continue;
      fill(g, k, inset(ST, 0.56, s * 0.1, 0), DARK, 0.7);
      band(g, k, ST, s > 0 ? stabEdge : mirror(stabEdge), 0.3, LIGHT);
    }
    band(g, k, body, body, 0.25, LIGHT);
    inside(g, body, () => {
      // nose cone
      g.fillStyle = DARKER[k] ?? 'rgba(0,0,0,0)';
      if (DARKER[k]) { path(g, [[-1.2, P.NOSE_Z - 0.2], [1.2, P.NOSE_Z - 0.2], ...cutLine(cuts[0]).reverse()]); g.fill(); }
      if (isTop) {
        // engine bay covers, and the dark surround of the canopy
        for (const [ex, ez] of P.soot) { const s = ex < 0 ? -1 : 1, a = Math.abs(ex); fill(g, k, [[s * (a - 0.52), zf(1.7)], [s * (a + 0.54), zf(1.45)], [s * (a + 0.54), ez - 0.8], [s * (a - 0.52), ez - 0.8]], DARK, 0.7); }
        if (k === 'c' && well) {
          g.fillStyle = scheme.surround ?? '#34383d';
          if (P.well === undefined) {
            g.beginPath();
            for (let i = 0; i <= 40; i++) {
              const t = i / 40, z = -6.9 + 4.75 * t, w = 0.1 + 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.75);
              i ? g.lineTo(w, z) : g.moveTo(w, z);
            }
            for (let i = 40; i >= 0; i--) { const t = i / 40, z = -6.9 + 4.75 * t, w = 0.1 + 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.75); g.lineTo(-w, z); }
            g.closePath();
          } else path(g, inset(well, 1.22));
          g.fill();
        }
      } else {
        // weapon bay and wheel doors
        fill(g, k, [[-0.85, zf(-1.4)], [0.85, zf(-1.4)], [0.85, zf(3.9)], [-0.85, zf(3.9)]], DARK, 0.7);
      }
      // bare metal round the jet pipes, blued and straw-coloured by the heat
      const HOT = { c: '#5b5651', o: 'rgb(0,88,235)' };
      for (const [ex, ez] of P.soot) {
        const s = ex < 0 ? -1 : 1, a = Math.abs(ex), box = [[s * (a - 0.64), ez - 0.65], [s * (a + 0.66), ez - 0.65], [s * (a + 0.66), ez + 0.1], [s * (a - 0.64), ez + 0.1]];
        fill(g, k, box, HOT);
        if (k === 'c') {
          const gr = g.createLinearGradient(0, ez - 0.65, 0, ez + 0.1);
          gr.addColorStop(0, 'rgba(132,104,62,0.42)'); gr.addColorStop(0.45, 'rgba(84,78,104,0.4)'); gr.addColorStop(1, 'rgba(40,44,58,0.5)');
          path(g, box); g.fillStyle = gr; g.fill();
        }
      }
    });
    yield;
    // ---- shading where parts meet: along the body's sides and the wing roots, and where each tailplane joins
    shade(g, k, body, 0.62, 0.05, true);
    for (const { s, W, ST } of wings) {
      const root = outline.filter(p => p[1] > W[0][1] - 0.6 && p[1] < W[4][1] + 0.6).map(p => [s * p[0], p[1]]);
      if (root.length > 1) shade(g, k, root, 1.0, isTop ? 0.055 : 0.085);
      if (ST) shade(g, k, [ST[0], ST[3]], 0.6, 0.07);
    }
    if (k === 'c' && !isTop) { g.fillStyle = 'rgba(6,8,10,0.07)'; g.fillRect(-7.4, -10.7, 14.8, 21.8); }       // the belly sits in its own shade

    yield;
    seams();

    // ---- wear: leading edges, and where the crews walk
    for (const { s, W, full, ST } of wings) {
      edgeWear(g, k, full, W[0], W[1], 71 + side + (s > 0 ? 0 : 1));
      if (ST) edgeWear(g, k, ST, ST[0], ST[1], 75 + side + (s > 0 ? 0 : 1));
      if (!isTop || k === 'b') continue;
      const cx = (W[0][0] + W[4][0]) / 2 + s * 0.55, cz = (W[0][1] + W[4][1]) / 2 + 0.5;
      const gr = g.createRadialGradient(cx, cz, 0.1, cx, cz, 1.35);
      gr.addColorStop(0, k === 'c' ? 'rgba(20,20,22,0.13)' : 'rgba(0,60,150,0.42)'); gr.addColorStop(1, k === 'c' ? 'rgba(20,20,22,0)' : 'rgba(0,60,150,0)');
      inside(g, full, () => { g.fillStyle = gr; g.fillRect(cx - 1.4, cz - 1.4, 2.8, 2.8); });
      if (k === 'c') {
        const R = mulberry32(81 + (s > 0 ? 0 : 1));
        g.lineWidth = PX * 1.1; g.strokeStyle = 'rgba(214,217,219,0.075)';
        for (let i = 0; i < 60; i++) { const x = cx + (R() - 0.5) * 2, z = cz + (R() - 0.5) * 2.2, a = R() * 6.3, l = 0.08 + R() * 0.3; g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.cos(a) * l, z + Math.sin(a) * l); g.stroke(); }
      }
    }
    yield;
    // the walkway at each wing's root: a rough black-grained coat, darker and dead matt, inside a thin broken line
    if (isTop) for (const { s, W, full } of wings) {
      const x0 = W[0][0] + s * 0.12, x1 = x0 + s * 0.62, z0 = W[0][1] + (W[4][1] - W[0][1]) * 0.24, z1 = W[0][1] + (W[4][1] - W[0][1]) * 0.78, way = [[x0, z0], [x1, z0 + 0.42], [x1, z1 - 0.1], [x0, z1]];
      inside(g, full, () => {
        path(g, way); g.fillStyle = k === 'c' ? 'rgba(18,20,23,0.17)' : k === 'o' ? 'rgba(0,196,60,0.85)' : 'rgb(128,112,128)'; g.fill();
        if (k === 'c') { g.setLineDash([0.16, 0.1]); path(g, way, true); g.strokeStyle = stencil(true, 'rgba(206,211,215,0.6)'); g.globalAlpha = 0.55; g.lineWidth = 0.022; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      });
    }
    // what weeps from hatches and hinges, drawn back by the air: glossy, and a little dark
    for (const [x, z, a] of stains) {
      const Q = Math.abs(Math.sin(x * 91.7 + z * 37.3)), len = 0.35 + Q * 1.3;
      if (k === 'c') streak(g, x, z, len, 0.025 + 0.04 * Q, Q < 0.6 ? '20,19,20' : '44,32,22', 0.26 * a);
      else if (k === 'o') streak(g, x, z, len, 0.05, '0,64,138', 0.5 * a);
    }
    if (k === 'o') {      // oil and hydraulic fluid dry glossy: the stains are smoother than the paint round them
      const R = mulberry32(91 + side);
      for (let i = 0; i < (isTop ? 8 : 20); i++) { const z = P.NOSE_Z + 2 + R() * (P.TAIL_Z - P.NOSE_Z - 4), x = (R() * 2 - 1) * (halfAt(z) + 1.2); streak(g, x, z, 0.5 + R() * 2.2, 0.04 + R() * 0.08, '0,46,138', 0.6); }
      yield;
      film(g, 97 + side, isTop ? 0.8 : 1.3, stains);
    }
    if (k !== 'c') return;
    { // the same stains in the colour: brown under the belly, faint on top; then streaks dragged back by the airflow
      const R = mulberry32(91 + side);
      for (let i = 0; i < (isTop ? 8 : 20); i++) { const z = P.NOSE_Z + 2 + R() * (P.TAIL_Z - P.NOSE_Z - 4), x = (R() * 2 - 1) * (halfAt(z) + 1.2); streak(g, x, z, 0.5 + R() * 2.2, 0.04 + R() * 0.08, '34,26,18', isTop ? 0.12 : 0.26); }
      const Q = mulberry32(33 + side);
      for (let i = 0; i < 210; i++) {
        const x = (Q() - 0.5) * 13.4, z = -9.5 + Q() * 18.5, len = 0.3 + Q() * Q() * 2.6;
        g.strokeStyle = Q() < 0.75 ? `rgba(16,17,19,${0.03 + Q() * 0.06})` : `rgba(230,232,235,${0.025 + Q() * 0.045})`;
        g.lineWidth = 0.02 + Q() * 0.07; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, z); g.lineTo(x + (Q() - 0.5) * 0.06, z + len); g.stroke();
      }
      g.lineCap = 'butt';
      // what the wheels throw up and their wells let go: pale runway dust in a fan behind each tyre, thin red-brown hydraulic oil from the well
      const W = mulberry32(57);
      if (!isTop) for (const [gx, gz] of P.gear ?? []) {
        for (let i = 0; i < 11; i++) { const x = (W() - 0.5) * 0.7; streak(g, gx + x, gz + 0.25 + W() * 0.7, 1.3 + W() * 2.6, 0.05 + W() * 0.17, i % 3 ? '128,119,104' : '14,13,13', i % 3 ? 0.15 : 0.13, x * 0.9); }
        for (let i = 0; i < 3; i++) streak(g, gx + (W() - 0.5) * 0.8, gz - 0.5 + W() * 1.1, 0.9 + W() * 1.7, 0.02 + W() * 0.03, '46,20,12', 0.42);
      }
      // soot: a smudge round each jet pipe and streaks trailing back from it, and a long stain behind the gun
      for (const [ex, ez] of P.soot) {
        const gr = g.createRadialGradient(ex, ez, 0.1, ex, ez, 1.5);
        gr.addColorStop(0, 'rgba(12,11,10,0.55)'); gr.addColorStop(1, 'rgba(12,11,10,0)');
        g.fillStyle = gr; g.fillRect(ex - 1.5, ez - 1.9, 3, 3);
        for (let i = 0; i < 7; i++) streak(g, ex + (Q() - 0.5) * 1.5, ez - 1.7 + Q() * 1.1, 1.1 + Q() * 1.8, 0.05 + Q() * 0.16, '10,9,8', 0.24);
      }
      if (P.gun && isTop === !(P.gun[2] < 0)) {              // (on the view the skin there is painted from: gunPlan in jet-mount.js)
        const [gx, gz] = P.gun, f = Math.abs(P.gun[2] ?? 1), d = gx < 0 ? -f : f;
        streak(g, gx, gz + 0.1, 2.9, 0.34 * f, '9,9,10', 0.24, d * 0.16); streak(g, gx, gz + 0.1, 1.6, 0.14 * f, '6,6,7', 0.42, d * 0.05);
        for (let i = 0; i < 5; i++) streak(g, gx + (Q() - 0.5) * 0.24 * f, gz + 0.2 + Q() * 0.5, 1 + Q() * 2.2, 0.03 * f, '6,6,7', 0.2, d * 0.1);
        g.strokeStyle = 'rgba(5,5,6,0.9)'; g.lineWidth = 0.06 * f; g.beginPath(); g.moveTo(gx, gz - 0.1); g.lineTo(gx, gz + 0.16); g.stroke();
      }
    }
    yield;
    // markings
    const fx = !isTop, small = stencil(isTop, 'rgba(206,211,215,0.82)');
    if (!wearOnly) wingMarks(g, isTop);
    for (const s of [1, -1]) {
      text(g, 'NO STEP', s * 3.0, 5.25, 0.13, { flipX: fx, rot: s * 0.28, col: small });
      text(g, 'NO STEP', s * 1.9, -1.0, 0.12, { flipX: fx, col: small });
      // fuel and service points
      for (const [px, z] of [[2.55, 1.2], [1.25, 4.3], [0.78, -3.3]]) {
        // (one that falls near the body's outline is moved in toward the middle: out there the sheet is stretched
        // down a steep flank and a small ring comes out as a tall red mark)
        const hw = halfAt(z), x = px < hw * 1.3 ? Math.min(px, hw * 0.5) : px;
        g.strokeStyle = 'rgba(176,52,44,0.9)'; g.lineWidth = 0.022; g.beginPath(); g.arc(s * x, z, 0.075, 0, 7); g.stroke();
      }
    }
    if (isTop && P.well === undefined) {
      // (on the right, where it reads the right way up; the left side of the cockpit has the kill marks: jet-tally.js)
      text(g, 'RESCUE', 0.86, -5.1, 0.12, { rot: -Math.PI / 2, col: 'rgba(214,190,96,0.85)' });
      g.fillStyle = 'rgba(214,190,96,0.85)'; path(g, [[0.72, -5.65], [0.92, -5.53], [0.92, -5.77]]); g.fill();
    }
    // the small print: a line or two of real words at each service point (at ten metres the larger ones can be read)
    const D = mulberry32(44 + side), pick = l => l[Math.floor(D() * l.length)];
    for (let i = 0; i < 30; i++) {
      const big = i % 5 === 0, z = -8 + D() * 15.5, onWing = i % 3 === 2, x = onWing ? (D() < 0.5 ? -1 : 1) * (2.2 + D() * 3) : (D() * 2 - 1) * halfAt(z) * 0.6;      // (kept off the flanks, where the sheet is stretched)
      if (onWing && !within(x, z)) continue;
      const col = stencil(isTop, 'rgba(214,218,221,0.74)'), size = big ? 0.12 : 0.068; g.globalAlpha = big ? 0.8 : 0.6;
      for (let r = 0; r < (big ? 1 : 2 + Math.floor(D() * 2)); r++) text(g, big ? pick(LOUD) : pick(QUIET), x, z + r * size * 1.05, size, { flipX: fx, col, align: 'left' });
      if (big) { g.strokeStyle = col; g.lineWidth = 0.014; g.strokeRect(x - (fx ? 0.62 : 0.05), z - 0.1, 0.67, 0.2); }
      g.globalAlpha = 1;
    }
    // the red triangles by the cockpit: a seat with a rocket under it
    if (isTop) for (const s of [1, -1]) {
      const z = zf(-1.75), x = s * halfAt(z) * 0.42;
      g.strokeStyle = 'rgba(178,48,40,0.92)'; g.lineWidth = 0.026; path(g, [[x - 0.07, z + 0.06], [x + 0.07, z + 0.06], [x, z - 0.07]], true); g.stroke();
      text(g, 'DANGER', x, z + 0.15, 0.085, { col: 'rgba(178,48,40,0.9)' });
    }
  };
  // a painting step that fails leaves a gap in the paint, never a jet that cannot be drawn
  const safe = (what, fn) => { try { fn(); } catch (e) { console.warn(`The painter skipped ${what}:`, e?.message ?? e); } };
  // The opening where the pilot sits. From the pilot's seat the skin is cut away along this line to show the
  // cockpit underneath (alpha under 0.5 is cut: see `alphaTest` in jet.js). From outside it is not cut: the well
  // is left as a dark floor under the glass, with the seat and the pilot standing out of it.
  const openWell = () => safe('the cockpit opening', () => {
    const [a, d, e, f] = REG.top(S), g = layers[0].g;
    g.save(); g.setTransform(a, 0, 0, d, e, f);
    path(g, well); g.fillStyle = '#0b0c0e'; g.fill();
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.7; path(g, well); g.fill(); g.restore();
  });
  if (coatOnly) {
    const g = layers[0].g, on = (region, fn) => safe(region, () => { const [a, d, e, f, clip] = REG[region](S); g.save(); try { g.beginPath(); g.rect(...clip); g.clip(); g.setTransform(a, 0, 0, d, e, f); fn(); } finally { g.restore(); } });
    const fins = !!(P.TAIL && P.tailFull);
    on('top', () => livery(g, 'top')); on('bottom', () => livery(g, 'bottom'));
    if (fins) for (const r of ['tailOut', 'tailIn', 'tailFlip']) on(r, () => livery(g, 'fin'));
    if (scheme.wear) g.drawImage(scheme.wear, 0, 0);      // (not there yet for the first second in the shop: flat colours until it is dry)
    on('top', () => wingMarks(g, true)); on('bottom', () => wingMarks(g, false));
    if (fins && P.finMark) { on('tailOut', () => finLetters(g, false)); on('tailFlip', () => finLetters(g, true)); }
    if (well) openWell();
    return null;
  }
  safe('the top', () => draw('top', plan(true)));
  safe('the underside', () => draw('bottom', plan(false)));

  // `far`: the strip of the face laid the other way round, where everything is painted in its true place and only
  // the lettering is turned to read right
  const fin = (outer, far = false) => (g, k) => {
    const T = P.TAIL, c = centre(T), full = P.tailFull, seed = outer ? 600 : 700;
    const seams = () => inside(g, full, () => {
      line(g, k, offset(T[3], T[2], 1.0, c), 0.022);               // rudder hinge
      line(g, k, [[6.9, 0.32], [8.4, 0.32]], 0.018);
      line(g, k, [[7.5, 2.4], [8.8, 2.4]], 0.018);
      line(g, k, [[4.2, 0.2], [8.2, 0.2]], 0.014);
      line(g, k, [[3, 1.15], [9.6, 1.15]], 0.014);
      line(g, k, [[3, 2.05], [9.6, 2.05]], 0.014);
    });
    if (k === 'c') livery(g, 'fin');
    if (k === 'b') { rivets = true; try { seams(); } finally { rivets = false; } }
    { const R = mulberry32(11 + seed);
      inside(g, full, () => { for (const [a, b] of [[-0.5, 1.15], [1.15, 2.05], [2.05, 3.6]]) tone(g, k, R, [[3, a], [9.6, a], [9.6, b], [3, b]]); }); }
    mottle(g, k, mulberry32(21 + seed + (k === 'o' ? 7 : 0)), 90, 3.6, 9, 0, 2.9, false);
    fill(g, k, inset(T, 0.6, -0.15, 0), DARK, 0.7);
    band(g, k, full, [T[0], T[1], T[2], T[3]], 0.24, LIGHT);
    if (k === 'c') {      // the foot of the fin sits in the shade of the body
      const gr = g.createLinearGradient(0, -0.3, 0, 0.75);
      gr.addColorStop(0, 'rgba(6,7,9,0.3)'); gr.addColorStop(1, 'rgba(6,7,9,0)');
      g.fillStyle = gr; g.fillRect(3.2, -0.4, 6.4, 1.2);
    }
    seams();
    edgeWear(g, k, full, T[0], T[1], 79 + seed);
    if (k === 'o') film(g, 97 + seed, 0.7, [], true);
    if (k !== 'c') return;
    const Q = mulberry32(33 + seed);
    for (let i = 0; i < 40; i++) {
      const z = 4 + Q() * 4.4, s = Q() * 2.7;
      g.strokeStyle = `rgba(16,17,19,${0.03 + Q() * 0.06})`; g.lineWidth = 0.02 + Q() * 0.05;
      g.beginPath(); g.moveTo(z, s); g.lineTo(z + 0.3 + Q() * 1.2, s); g.stroke();
    }
    if (outer && P.finMark && !wearOnly) finLetters(g, far);
  };
  if (P.TAIL && P.tailFull) {                                        // (null: no fin)
    safe('the fin', () => draw('tailOut', fin(true)));
    safe('the inside of the fin', () => draw('tailIn', fin(false)));
    safe('the far face of the fin', () => draw('tailFlip', fin(true, true)));
  }

  // The floor under the glass: the skin under the whole canopy (`P.glass`: its triangles seen from above, from
  // jet.js) is dark, so thin glass shows a dark cockpit with the pilot in it, not pale paint. It is not cut out.
  if (P.glass && P.glass.length >= 6) run(() => safe('the floor under the glass', () => {
    const [a, d, e, f] = REG.top(S), g = layers[0].g, q = P.glass;
    g.save(); g.setTransform(a, 0, 0, d, e, f);
    g.fillStyle = g.strokeStyle = '#0b0c0e'; g.lineWidth = 0.03; g.lineJoin = 'round';
    for (let i = 0; i + 5 < q.length; i += 6) {
      if (!(Number.isFinite(q[i] + q[i + 1] + q[i + 2] + q[i + 3] + q[i + 4] + q[i + 5]))) continue;
      g.beginPath(); g.moveTo(q[i], q[i + 1]); g.lineTo(q[i + 2], q[i + 3]); g.lineTo(q[i + 4], q[i + 5]); g.closePath(); g.fill(); g.stroke();
    }
    g.restore();
  }));

  if (well) run(openWell);      // (last, so that no paint lies over the hole)

  // flat patches in one corner: black for the insides of intakes, plus gold glass and burnt metal
  // for the enemy jets, whose canopy and jet pipes share this sheet
  const patch = (u, col, orm) => {
    layers[0].g.fillStyle = col; layers[0].g.fillRect(S * u, S * 0.95, S * 0.05, S * 0.05);
    if (layers[1]) { layers[1].g.fillStyle = orm; layers[1].g.fillRect(H * u, H * 0.95, H * 0.05, H * 0.05); }
  };
  run(() => { patch(0.95, '#050506', 'rgb(0,230,0)'); patch(0.89, '#b98a3a', 'rgb(0,26,255)'); patch(0.83, '#453f3b', 'rgb(0,112,215)'); patch(0.77, '#878b80', 'rgb(0,150,40)'); patch(0.71, '#8c1d18', 'rgb(0,120,20)'); });      // (the last two: the pale paint inside doors, and their red rims)
  const free = c => { c.width = c.height = 0; };            // (a phone has little room for canvases: hand this one back at once)
  if (own) {
    if (all && later) { normalFromHeight(bc, extra.n, later); later.push(() => { free(bc); }); }
    else if (all) { safe('the normal map', () => normalFromHeight(bc, extra.n)); free(bc); }
    return null;
  }

  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.flipY = false; t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  let nc = bc;
  safe('the normal map', () => { nc = normalFromHeight(bc); free(bc); });
  return { map: tex(cc, true), orm: tex(oc, false), normal: tex(nc, false) };
}

// Turn a height sheet (grey: 128 is level, darker is cut in, lighter stands proud) into a normal map on `out`
// (a new canvas if none is given): red and green are the lean of the surface, and blue is the FINISH (128 paint, more
// bare metal, less grime), because the third number of a normal follows from the other two: the skin's shader (SKIN
// in jet.js) works it out. Drawn with a plain three.js material this sheet would come out wrong.
// Given `later` (a list of steps, see paintJet) the work is split into strips, one a step.
export function normalFromHeight(src, out = null, later = null) {
  const n = src.width;
  if (!out) { out = document.createElement('canvas'); out.width = out.height = n; }
  const og = out.getContext('2d'), h = new Uint8Array(n * n), fin = new Uint8Array(n * n);
  // (`fin`: the finish, see `line` in paintJet: 128 is paint, more is bare metal, less is grime)
  const read = () => { const h4 = src.getContext('2d').getImageData(0, 0, n, n).data; for (let i = 0, j = 0; i < h.length; i++, j += 4) { h[i] = h4[j]; const v = 128 + h4[j + 1] - h4[j]; fin[i] = v < 0 ? 0 : v > 255 ? 255 : v; } };
  // the skin's slow unevenness (as tables: a row and a column each). The swelling of each bay between its frames is
  // too gentle for 256 steps and is worked out where the skin is drawn: SKIN in jet.js
  const tab = (period, phase, fn) => { const t = new Float32Array(n); for (let i = 0; i < n; i++) t[i] = fn(i * 2 * Math.PI / period + phase); return t; };
  const k = n / 2048;
  const s2x = tab(211 * k, 1.9, Math.sin), c2x = tab(211 * k, 1.9, Math.cos), s2y = tab(337 * k, 0.3, Math.sin), c2y = tab(337 * k, 0.3, Math.cos);
  const K = 0.0011, T2 = 0.011;      // gentle: a seam should be felt in the light, not seen as a bright line
  const rows = (y0, y1) => {
    const img = og.createImageData(n, y1 - y0), o = img.data;
    for (let y = y0; y < y1; y++) {
      const a = (y > 0 ? y - 1 : y) * n, b = y * n, c = (y < n - 1 ? y + 1 : y) * n, row = (y - y0) * n;
      for (let x = 0; x < n; x++) {
        const l = x > 0 ? x - 1 : x, r = x < n - 1 ? x + 1 : x;
        const gx = h[a + r] + 2 * h[b + r] + h[c + r] - h[a + l] - 2 * h[b + l] - h[c + l];
        const gy = h[c + l] + 2 * h[c + x] + h[c + r] - h[a + l] - 2 * h[a + x] - h[a + r];
        const nx = -gx * K + T2 * c2x[x] * s2y[y], ny = -gy * K + T2 * s2x[x] * c2y[y];
        const inv = 127.5 / Math.sqrt(nx * nx + ny * ny + 1), i = (row + x) * 4;
        o[i] = 127.5 + nx * inv; o[i + 1] = 127.5 + ny * inv; o[i + 2] = fin[b + x]; o[i + 3] = 255;
      }
    }
    og.putImageData(img, 0, y0);
  };
  if (later) {
    const STRIPS = 12;
    later.push(() => { read(); });
    for (let i = 0; i < STRIPS; i++) later.push(() => { rows(Math.floor(n * i / STRIPS), Math.floor(n * (i + 1) / STRIPS)); });
  } else { read(); rows(0, n); }
  return out;
}

// Call the steps of a spread paint for about `ms` thousandths of a second (at least one step). `job` is
// { steps, i }; gives back true once every step has been called.
export function runSteps(job, ms = 5) {
  const t0 = performance.now();
  while (job.i < job.steps.length) {
    if (!job.steps[job.i]()) job.i++;
    if (performance.now() - t0 >= ms) break;
  }
  return job.i >= job.steps.length;
}

// Matt, satin, gloss or metal: the sheets are the same, how strongly they count is the scheme's (no new sheet, no repaint).
// Under the showroom's lamps, two arm's lengths off, chalk and bare metal burnt out to one white shape on top: no panel line, no pattern left. A
// photographer closes the iris for a white car; here only the pale paint itself gives back less, the paler the more, and nothing dark or mid grey changes.
// (uVeilOn is 0 in the showroom alone: out of doors this is one comparison a pixel)
export const PALE_INDOORS = /* glsl */`
if (uVeilOn < 0.5) { float pale = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); if (pale > 0.24) diffuseColor.rgb *= (0.24 + (pale - 0.24) * mix(0.36, 0.25, metalnessFactor)) / pale; }
`;
export function finishSkin(skin, scheme) { skin.roughness = scheme.rough ?? 1; skin.metalness = scheme.metal ?? 1; skin.envMapIntensity = scheme.shine ?? 1; }

// Canopy frame: a dark sill and one hoop, for aircraft that bring no frame of their own (white is glass).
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

// The outside of a jet pipe: dark burnt metal in overlapping petals, each with a pale worn edge and a gap of shadow.
export function paintNozzle() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d'), R = mulberry32(5);
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#2f2c2a'); gr.addColorStop(0.5, '#262220'); gr.addColorStop(0.82, '#3a2f29'); gr.addColorStop(1, '#5d4a3a');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 8; i++) {
    const x = i * 64;
    g.fillStyle = `rgba(${R() < 0.5 ? '70,58,48' : '18,16,15'},${0.1 + R() * 0.16})`; g.fillRect(x, 0, 64, 128);      // each petal burnt its own shade
    g.fillStyle = 'rgba(0,0,0,0.82)'; g.fillRect(x, 0, 5, 128);                                                       // the gap between two petals
    g.fillStyle = 'rgba(214,188,160,0.2)'; g.fillRect(x + 5, 0, 3, 128);                                              // a worn edge
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + 46, 0, 18, 128);                                                 // tucked under the next one
    for (let j = 0; j < 7; j++) { g.fillStyle = `rgba(8,7,7,${0.08 + R() * 0.16})`; g.fillRect(x + 8 + R() * 44, R() * 100, 1 + R() * 3, 20 + R() * 60); }      // soot streaks
  }
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 36, 512, 2); g.fillRect(0, 0, 512, 3);                               // the ring the petals hinge on
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  return t;
}
