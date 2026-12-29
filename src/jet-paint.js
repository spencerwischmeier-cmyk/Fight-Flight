// The aircraft's paint: one sheet that holds the top view, the underside and both faces of a fin, drawn in code
// from the outlines every aircraft brings (`paint` in docs/AIRCRAFT.md). Three versions are drawn together: colour,
// a roughness-and-metal sheet, and a height sheet for the seams, fasteners and hatches, which is then turned into
// a normal map (normalFromHeight). What separates one panel from the next is a slight change of grey and of sheen,
// as on a real machine; the seams themselves are one pixel wide and faint. Nothing here needs WebGL, and the page
// is only asked for canvases, so tools/lookjointest.node.mjs runs the whole painter in plain Node behind a stand-in.
import * as THREE from 'three';
import { mulberry32 } from './textures.js';
import { drawPattern, drawEdges, drawBadge } from './paint-patterns.js';
import { coatLayers } from './paint-coats.js';
import { dressOf, markOf, finMarkOf, touchy, drawNumber, drawFlank, finTouch, tipTouch, badgeOnFin, fits } from './paint-marks.js';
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
// How an aircraft is skinned (`paint.finish`): flush and saw-toothed, plain sheet metal, riveted laps, radar tiles, hot alloy, armour.
export const FINISHED = ['smooth', 'plain', 'riveted', 'tiles', 'hot', 'armoured'];
// The first ten do not say; the letters of their serial number do: riveted laps (early), plain sheet metal with straight frames (classic).
const BY_SERIAL = { CJ: 'riveted', ST: 'plain', VG: 'plain', AJ: 'armoured' };
const finishOf = P => (FINISHED.includes(P?.finish) ? P.finish : BY_SERIAL[String(P?.serial ?? '').slice(0, 2)] ?? 'smooth');
// Little pictures, made once and tinted (32 KB each at most): a stain with a soft uneven outline, and a run drawn back by the air (threads of
// different lengths that start together and thin out). Nothing on a real skin ends in the round cap of a drawn line.
const sprites = new Map();
function sprite(kind, rgb) {
  const key = kind + rgb; if (sprites.has(key)) return sprites.get(key);
  const c = document.createElement('canvas'), run = kind !== 'stain', W = run ? 48 : 64, H = run ? 128 : 64; c.width = W; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData?.(W, H), d = im?.data, col = rgb.split(',').map(Number);
  if (d?.length) {
    const R = mulberry32(run ? 31 + 7 * kind.charCodeAt(3) : 9), T = Array.from({ length: 9 }, (_, i) => { const mid = 1 - Math.abs(i - 4) / 4.6; return [(0.25 + 0.75 * R()) * mid, (0.25 + 0.75 * R()) * (0.45 + 0.55 * mid), R() * 6.3]; }), A = Array.from({ length: 5 }, () => R() * 6.3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W, v = (y + 0.5) / H; let a;
      if (run) {
        const q = u * 8, i = Math.floor(q), f = q - i, m = (t, w) => { return t[0] * Math.max(0, 1 - v / t[1]) * w; }, s = f * f * (3 - 2 * f), e = Math.min(1, u * 4.5, (1 - u) * 4.5);
        a = (m(T[i], 1 - s) + m(T[i + 1], s)) * e * e * (3 - 2 * e) * Math.min(1, v * 22) * (1 - 0.35 * v) * (0.86 + 0.14 * Math.sin(v * 9 + T[4][2]));
      } else {
        const dx = u * 2 - 1, dy = v * 2 - 1, w = Math.atan2(dy, dx), r = Math.hypot(dx, dy) * (1.22 + 0.13 * Math.sin(2 * w + A[0]) + 0.1 * Math.sin(3 * w + A[1]) + 0.07 * Math.sin(5 * w + A[2])), e = Math.max(0, 1 - r);
        a = e * e * (3 - 2 * e) * (0.82 + 0.18 * Math.sin(dx * 7 + A[3]) * Math.sin(dy * 6 + A[4])) * 1.15;
      }
      const o = (y * W + x) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = Math.min(255, 255 * a);
    }
    g.putImageData(im, 0, 0);
  }
  if (sprites.size > 90) sprites.clear();
  sprites.set(key, c); return c;
}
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
  const finish = finishOf(P), plates = finish === 'armoured', thin = finish === 'riveted', tiled = finish === 'tiles', hot = finish === 'hot', saw = finish === 'smooth' || tiled;      // (saw: seams across the airflow are saw-toothed)
  const BASE = { c: scheme.base ?? '#888d92', o: { smooth: 'rgb(0,116,128)', plain: 'rgb(0,116,130)', riveted: 'rgb(0,112,140)', tiles: 'rgb(0,132,84)', hot: 'rgb(0,124,166)', armoured: 'rgb(0,142,92)' }[finish], b: 'rgb(128,128,128)' };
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
            seamsOf = [];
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
  const whole = it => { while (!it.next().done); };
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
  // What hands, rags and rain leave beside a seam (round 19): soft smudges a hand to a forearm wide, drawn along it, dark ones and rubbed pale ones, thick
  // here and missing there. Before, a band 12 cm wide with a ruled edge. Of its own dice (`D`), so that the other two sheets stay in step.
  const soil = (g, pts, close, much) => {
    const D = mulberry32(Math.round(much * 9973) + Math.abs(Math.round(pts[0][0] * 531 + pts[0][1] * 773)));
    for (let i = 0; i < pts.length - (close ? 0 : 1); i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); if (!(L > 0.12)) continue;
      const turn = Math.atan2(dz, dx);
      for (let t = D() * 0.4; t < L; t += 0.18 + D() * 0.6) {
        const a = D(), pale = D() < 0.24, w = 0.12 + 0.34 * D(), h = 0.035 + 0.09 * D() * D() * 2, side = (D() - 0.5) * 0.06; if (a < 0.3) continue;
        g.save(); g.translate(p[0] + dx * t / L, p[1] + dz * t / L); g.rotate(turn + (D() - 0.5) * 0.16); g.globalAlpha = Math.min(1, much * (pale ? 0.10 : 0.17) * (a - 0.15));
        g.drawImage(sprite('stain', pale ? '214,212,204' : D() < 0.75 ? '20,20,21' : '52,40,30'), -w, side - h, w * 2, h * 2); g.restore();
      }
    }
    g.globalAlpha = 1;
  };
  let rivets = false, seamsOf = [];          // (seamsOf: the seams of the region being drawn on the roughness sheet, for `film`)
  const line = (g, k, pts, w = 0.022, close = false) => {
    g.lineJoin = 'miter'; g.lineCap = 'butt';
    const R = mulberry32(Math.abs(Math.round(pts[0][0] * 317 + pts[0][1] * 1031 + pts[pts.length - 1][0] * 71 + pts.length * 13)) + 1), f = 0.5 + 0.75 * R(), kind = R();
    const fv = (f - 0.5) / 0.75, seen = 0.22 + 0.22 * fv + 0.72 * fv * fv * fv;      // (round 19: how plainly this seam shows. Most are hardly there, one in five is dark: from 8 m all of them were one even black pen line)
    const main = w >= 0.02;                         // a main seam; the rest (hatches, ribs) are fainter still
    if (rivets) {
      if (k !== 'b' || w < 0.016 || tiled) return;
      // Fasteners. On a flush skin they are filled and painted over: a faint row of pinpricks, the paint gone from some lengths of it.
      // A riveted skin has domes that stand out, armour has bolts a hand apart, a hot skin two rows of countersunk ones, set off.
      const row = (dot, gap, out, col) => { g.lineCap = 'butt'; g.setLineDash([dot, gap]); path(g, pts, close); g.strokeStyle = col; g.lineWidth = out * 2 + dot; g.stroke(); g.setLineDash([]); path(g, pts, close); g.strokeStyle = BASE.b; g.lineWidth = out * 2 - dot; g.stroke(); };
      if (plates) { if (main) row(0.026, 0.15 + 0.05 * kind, 0.055, f > 0.85 ? 'rgb(108,124,108)' : 'rgb(108,96,108)'); }
      else if (thin) row(0.014, 0.03 + 0.008 * kind, 0.035, f > 0.95 ? 'rgb(137,166,137)' : 'rgb(137,133,137)');
      else if (hot) { row(0.012, 0.045, 0.06, 'rgb(119,104,119)'); g.lineDashOffset = 0.028; row(0.012, 0.045, 0.036, 'rgb(119,104,119)'); g.lineDashOffset = 0; }
      else if (f > 0.62) row(0.0085, 0.034 + 0.012 * kind, 0.034, f > 1.05 && main ? 'rgb(123,158,123)' : 'rgb(123,113,123)');
      return;
    }
    const again = [0.15 + R() * 0.9, 0.3 + R() * 1.6, 0.1 + R() * 0.5, 0.2 + R() * 0.9], off = R() * 3;
    const twice = (k = 1) => { g.setLineDash(k === 1 ? again : again.map(v => v * k)); g.lineDashOffset = off; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; };
    // three kinds of joint: taped over (a flat pale band), filled with sealant (a band of another grey, hardly a line in it), and an open gap
    const tape = main && !thin && !plates && kind < 0.3, filled = main && !thin && !plates && (tiled ? !tape : kind >= 0.3 && kind < 0.68), dirt = tape ? 0.5 : filled ? 0.45 : 1;
    if (k === 'c') {
      if (tape || filled) { path(g, pts, close); g.strokeStyle = tape ? 'rgba(226,231,235,0.085)' : off < 1.5 ? 'rgba(20,24,30,0.13)' : 'rgba(196,192,176,0.10)'; g.lineWidth = tape ? 0.085 : 0.038 + 0.02 * kind; g.stroke(); }
      soil(g, pts, close, (main ? 1 : 0.6) * (0.5 + 0.6 * seen));
      path(g, pts, close); g.strokeStyle = LINE.c; g.lineWidth = PX * (plates || hot ? 1.4 : 0.9);
      g.globalAlpha = (main ? 0.24 : 0.16) * (0.3 + 0.7 * seen) * dirt; g.stroke(); g.globalAlpha = (main ? 0.40 : 0.24) * seen * dirt; twice(); g.globalAlpha = (main ? 0.30 : 0.16) * seen * dirt; twice(0.31); g.globalAlpha = 1;
      if (main || w >= 0.014) seamsOf.push([pts, close, (main ? 1 : 0.6) * f]);
    } else if (k === 'o') {
      if (main || w >= 0.014) seamsOf.push([pts, close, (main ? 1 : 0.6) * f]);
      if (main) { g.globalAlpha = tape ? 0.5 : filled ? 0.55 : 0.3; path(g, pts, close); g.strokeStyle = tape ? 'rgb(0,84,120)' : filled ? 'rgb(0,74,60)' : LINE.o; g.lineWidth = tape ? 0.085 : filled ? 0.045 : PX * 2.2; g.stroke(); g.globalAlpha = 1; }
    } else {
      // (a gap of three millimetres is no trench: the light should find it only at a slant)
      const deep = Math.round((main ? (plates || hot ? 30 : 19) : 10) * (0.45 + 0.55 * f) * dirt), a = 128 - deep, foul = (0.25 + 0.75 * seen) * dirt;
      if (thin && main) { g.save(); g.translate(0.004, -0.011); path(g, pts, close); g.strokeStyle = 'rgb(138,136,138)'; g.lineWidth = 0.02; g.stroke(); g.restore(); }      // (a lapped sheet: one edge lies on the next)
      path(g, pts, close); g.strokeStyle = `rgb(${a},${Math.max(0, Math.round(a - (main ? 38 : 20) * foul))},${a})`; g.lineWidth = PX * (hot ? 2.6 : plates ? 2 : 1.2); g.stroke();
      g.strokeStyle = `rgb(${a - (main ? 9 : 5)},${Math.max(0, Math.round(a - (main ? 80 : 44) * foul))},${a})`; twice();
    }
  };
  // Where oil creeps out of the seams and is drawn back by the air: streaks in the RED of the roughness sheet, which three.js
  // leaves alone; how much of it is seen is the flight's doing (WORN in jet-worn.js). One small picture of a streak, put
  // down behind every seam that lies across the airflow, thicker where the hatches weep and round the engines.
  // `fin`: that strip is laid with the airflow along x. 1200 or so on a whole aircraft.
  let smear = null;
  const film = (g, seed, much, spots = [], fin = false) => {
    smear = [0, 1, 2, 3].map(i => sprite('run' + i, '255,0,0'));
    const R = mulberry32(seed), was = seamsOf; seamsOf = [];
    g.save(); g.globalCompositeOperation = 'lighter';
    if (fin) g.transform(0, 1, 1, 0, 0, 0);                  // (x and y change places: the airflow is down the page again)
    const put = (x, z, w, len, a) => { g.globalAlpha = Math.min(1, a); g.drawImage(smear[Math.floor(R() * 4)], x - w / 2, z, w, len); };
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
  // The same in the colour, always there: dirt that starts at a fastener or a door's lower edge and runs back with the air.
  const weep = (g, seed, much, fin = false) => {
    const R = mulberry32(seed), was = seamsOf; seamsOf = [];
    g.save(); if (fin) g.transform(0, 1, 1, 0, 0, 0);
    for (const [pts, close, k] of was) for (let i = 0; i < pts.length - (close ? 0 : 1); i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], [x0, z0, x1, z1] = fin ? [p[1], p[0], q[1], q[0]] : [p[0], p[1], q[0], q[1]], wide = Math.abs(x1 - x0);
      if (!(wide > 0.06) || wide < 0.35 * Math.abs(z1 - z0)) continue;
      for (let n = Math.min(26, Math.ceil(wide / 0.3)), j = 0; j < n; j++) {
        const t = (j + R()) / n, s = R(), a = R(), c = R(); if (a < 0.42) continue;
        const w = 0.03 + 0.16 * s * s, len = 0.18 + 1.5 * R() * R() * (0.4 + s);
        g.globalAlpha = Math.min(1, much * k * (0.10 + 0.42 * (a - 0.42))); g.drawImage(sprite('run' + Math.floor(s * 97 % 4), c < 0.62 ? '18,18,20' : c < 0.8 ? '58,42,30' : '206,208,206'), x0 + (x1 - x0) * t - w / 2, z0 + (z1 - z0) * t, w, len);
      }
    }
    g.restore();
  };
  const fill = (g, k, pts, col, alpha = 1) => { if (!col[k]) return; g.globalAlpha = k === 'c' ? alpha : 1; path(g, pts); g.fillStyle = col[k]; g.fill(); g.globalAlpha = 1; };
  // a stripe of colour just inside part of an outline
  const band = (g, k, outline, edge, width, col) => {
    if (!col[k]) return;
    g.save(); path(g, outline); g.clip(); path(g, edge, false);
    if (k === 'c') g.globalAlpha = 0.5;             // (a lighter edge, not a painted outline)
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
  // Nor do two panels lie quite in one plane: the height sheet's blue says which way each leans, by a degree or so (normalFromHeight).
  const tone = (g, k, R, pts, strength = 1) => {
    const t = (R() * 2 - 1) * strength, u = (R() * 2 - 1) * strength;
    path(g, pts);
    if (k === 'b') { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgb(0,0,${Math.round(28 + 13 * t + 13 * u)})`; g.fill(); g.globalCompositeOperation = 'source-over'; return; }
    g.fillStyle = k === 'c' ? (t > 0 ? `rgba(236,240,244,${(0.075 * t).toFixed(3)})` : `rgba(8,10,12,${(-0.115 * t).toFixed(3)})`)
      : `rgba(0,${u > 0 ? 66 : 182},${u > 0 ? 146 : 112},${(0.46 * Math.abs(u)).toFixed(3)})`;
    g.fill();
  };
  // a panel that was changed (`t` picks how it differs), with its own seam round it
  const swap = (g, k, pts, t) => {
    if (!rivets && k !== 'b') {
      path(g, pts);
      g.fillStyle = k === 'c' ? (t < 0.4 ? 'rgba(222,225,224,0.13)' : t < 0.8 ? 'rgba(30,36,44,0.15)' : 'rgba(150,146,112,0.13)') : `rgba(0,${t < 0.4 ? 72 : t < 0.8 ? 158 : 178},${t < 0.8 ? 138 : 60},0.6)`;
      g.fill();
      if (k === 'c' && !wearOnly && !coatOnly) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = scheme.layers ? 'rgba(0,0,0,0.14)' : 'rgba(0,0,0,0.28)'; g.fill(); g.globalCompositeOperation = 'source-over'; }      // (and it is of the coat's other finish: SKIN in jet.js, `m` in paint-coats.js. Less where there are layers, which may have cut 0.4 already: under a half is a hole from the pilot's seat)
    }
    line(g, k, pts, 0.018, true);
  };
  // soft uneven patches inside the panels: sun-faded, handled, washed
  const mottle = (g, k, R, n, x0, x1, z0, z1, along) => {
    if (k === 'b') return;
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), r = 0.22 + R() * 1.3, a = R(), big = i % 9 === 0 ? 1.9 : 1, w = r * (along ? 0.7 : 1.7) * big, h = r * (along ? 1.7 : 0.7) * big;
      if (along && Math.abs(x) - w * 0.8 > reach(z)) continue;      // (half of the sheet is nobody's skin)
      g.globalAlpha = k === 'c' ? (a < 0.5 ? 0.055 : 0.068) : 0.17;
      g.drawImage(sprite('stain', k === 'c' ? (a < 0.5 ? '255,255,255' : '0,0,0') : a < 0.5 ? '0,60,138' : '0,196,120'), x - w, z - h, w * 2, h * 2);
    }
    g.globalAlpha = 1;
  };
  // shading baked into the paint where one part meets another: a soft dark line, widest and faintest first
  const shade = (g, k, pts, w, a, close = false) => {
    if (k !== 'c') return;
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (let m = 1; m > 0.1; m -= 0.2) { path(g, pts, close); g.strokeStyle = `rgba(6,7,9,${a * 0.6})`; g.lineWidth = w * m; g.stroke(); }
    g.lineCap = 'butt'; g.lineJoin = 'miter';
  };
  // a leading edge: the paint worn thin in places, and chipped through to the metal in smaller ones
  // (chips of every shape, in clusters: primer round the larger ones, metal in the middle; and a thin rubbed line that comes and goes. Round 25: a third as large, crowded at the
  // very edge and drawn out the way the air goes: grit makes them. As large as a hand they were a row of pale dots along every wing)
  const edgeWear = (g, k, clip, a, b, seed, much = 1) => {
    const R = mulberry32(seed), dash = [], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / (L || 1), uz = (b[1] - a[1]) / (L || 1);
    for (let i = 0; i < 14; i++) dash.push(0.02 + R() * R() * 0.4, 0.15 + R() * 0.9);
    inside(g, clip, () => {
      g.lineCap = 'butt'; path(g, [a, b], false); g.setLineDash(dash);
      if (k === 'b') { g.strokeStyle = 'rgb(128,146,128)'; g.lineWidth = 0.045; g.stroke(); g.setLineDash(dash.map(v => v * 0.61)); g.strokeStyle = 'rgb(127,172,127)'; g.lineWidth = 0.018; g.stroke(); }
      else { g.strokeStyle = k === 'c' ? 'rgba(170,173,172,0.2)' : 'rgba(0,84,170,0.4)'; g.lineWidth = 0.11; g.stroke(); }
      g.setLineDash([]);
      let t = R() * 0.2;
      for (let i = 0; i < L * 11 * much && t < L; i++) {
        t += R() < 0.6 ? R() * 0.05 : R() * R() * 0.75; const r = 0.004 + 0.013 * R() * R() * R() * much, deep = R() * R() * R() * 0.045, side = R() < 0.5 ? 1 : -1, n = [0, 1, 2, 3, 4, 5].map(q => [q * 1.047 + R() * 0.7, 0.5 + 0.7 * R()]);
        const cx = a[0] + ux * t - uz * side * deep, cz = a[1] + uz * t + ux * side * deep, chip = m => { path(g, n.map(([w, q]) => [cx + Math.sin(w) * r * q * m, cz + (Math.cos(w) * 2.2 + 1.2) * r * q * m])); g.fill(); };
        if (k === 'c') { if (r > 0.009) { g.fillStyle = 'rgba(112,112,92,0.4)'; chip(1.5); } g.fillStyle = 'rgba(166,168,166,0.6)'; chip(1); }
        else { g.fillStyle = k === 'b' ? 'rgb(124,214,124)' : 'rgba(0,70,225,0.7)'; chip(1); }
      }
    });
  };
  // a stain dragged back by the airflow, fading as it goes
  const streak = (g, x, z, len, w, rgb, a, dx = 0) => {
    if (!(len > 0.01)) return;
    g.save(); g.transform(1, 0, dx / len, 1, x, z); g.globalAlpha = Math.min(1, a * 1.5); g.drawImage(sprite('run' + Math.floor(Math.abs(x * 37.7 + z * 91.3) % 4), rgb), -w, 0, w * 2, len); g.restore();
  };
  // ---- pieces of another material (`paint.zones`): laid over the coat with a hard joint round them, on all three sheets.
  // `from` is where the heat comes from ([x, z]; left out: the piece's aft end).
  const STUFF = {      // colour, roughness and metal
    titanium: ['#8f8c87', 'rgb(0,120,148)'], steel: ['#b2b4b5', 'rgb(0,88,200)'], carbon: ['#25272a', 'rgb(0,164,16)'], radome: [scheme.darker ?? '#596066', 'rgb(0,176,8)'],
    tiles: ['#46474a', 'rgb(0,206,10)'], walk: ['#45484b', 'rgb(0,226,14)'], armour: [null, 'rgb(0,150,84)'], fill: [null, null],
  };
  // heat on bare metal, from the hot end: grey-blue, violet, brown, straw, and then the metal's own grey
  const HEAT = [[0, '92,92,102', 0.5], [0.16, '92,106,140', 0.44], [0.32, '122,96,122', 0.4], [0.5, '156,122,92', 0.36], [0.74, '158,140,106', 0.28], [1, '146,136,116', 0]];
  const heat = (g, pts, from, reach, k = 1) => { const gr = g.createRadialGradient(from[0], from[1], 0, from[0], from[1], reach); for (const [t, c, a] of HEAT) gr.addColorStop(t, `rgba(${c},${(a * k).toFixed(3)})`); path(g, pts); g.fillStyle = gr; g.fill(); };
  const zone = (g, k, kind, pts, from = null, seed = 0, fin = false) => {
    const [paint, orm] = STUFF[kind] ?? [], col = kind === 'radome' && P.radomeTone === 'pale' ? '#a7a698' : paint, xs = pts.map(q => q[0]), zs = pts.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), R = mulberry32(Math.abs(Math.round(x0 * 91 + z0 * 577 + seed * 13)) + 3);
    const at = from ?? (fin ? [x1, (z0 + z1) / 2] : [(x0 + x1) / 2, kind === 'soot' ? z0 : z1]), far = Math.max(0.3, ...pts.map(q => Math.hypot(q[0] - at[0], q[1] - at[1])));
    if (kind === 'soot') { if (k === 'c') inside(g, pts, () => { for (let i = 0; i < 26; i++) { const w = 0.1 + R() * 0.3; streak(g, at[0] + (R() - 0.5) * (x1 - x0) * 0.5, at[1] - 0.1, (z1 - at[1]) * (0.35 + R() * 0.75), w, '9,8,8', 0.2, (R() - 0.5) * (x1 - x0) * 0.7); } }); return; }
    if (k === 'c' && col) { path(g, pts); g.fillStyle = col; g.globalAlpha = kind === 'walk' ? 0.42 : 1; g.fill(); g.globalAlpha = 1; }
    if (k === 'o' && orm) { path(g, pts); g.fillStyle = orm; g.fill(); }
    if (k === 'b') { path(g, pts); g.fillStyle = kind === 'walk' ? 'rgb(128,118,128)' : BASE.b; g.fill(); }      // (no fasteners of the coat's show through)
    inside(g, pts, () => {
      if (kind === 'tiles') {
        // tiles a hand across, in bond; replaced ones paler; each a little higher or lower than the next; scorched in a fan
        const d = Math.max(0.13, Math.sqrt((x1 - x0) * (z1 - z0) / 900));
        for (let r = 0, z = z0; z < z1; z += d, r++) for (let x = x0 - (r % 2) * d / 2; x < x1; x += d) {
          const t = R(), u = R(), e = 0.0045;
          if (k === 'c') { g.fillStyle = t < 0.035 ? 'rgba(140,137,128,0.22)' : t < 0.55 ? `rgba(0,0,0,${(0.02 + 0.13 * u).toFixed(3)})` : `rgba(190,188,180,${(0.045 * u).toFixed(3)})`; g.fillRect(x + e, z + e, d - 2 * e, d - 2 * e); }
          else if (k === 'b') { const h = Math.round(128 + (u - 0.5) * 5); g.fillStyle = 'rgb(115,100,115)'; g.fillRect(x, z, d, d); g.fillStyle = `rgb(${h},${h},${128 + Math.round(t * 60)})`; g.fillRect(x + e, z + e, d - 2 * e, d - 2 * e); }
        }
        if (k === 'c') { const gr = g.createRadialGradient(at[0], at[1], 0, at[0], at[1], far); gr.addColorStop(0, 'rgba(150,138,120,0.35)'); gr.addColorStop(0.25, 'rgba(20,17,15,0.45)'); gr.addColorStop(1, 'rgba(12,11,10,0)'); g.fillStyle = gr; g.fillRect(x0, z0, x1 - x0, z1 - z0); }
      } else if (kind === 'titanium' || kind === 'steel') {
        // sheets cut across, each from another melt; then the heat; then the soot that settles in the joints
        const n = Math.max(2, Math.min(7, Math.round((fin ? x1 - x0 : z1 - z0) / 0.55)));
        for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, q = fin ? [[x0 + (x1 - x0) * a, z0], [x0 + (x1 - x0) * b, z0], [x0 + (x1 - x0) * b, z1], [x0 + (x1 - x0) * a, z1]] : [[x0, z0 + (z1 - z0) * a], [x1, z0 + (z1 - z0) * a], [x1, z0 + (z1 - z0) * b], [x0, z0 + (z1 - z0) * b]]; tone(g, k, R, q, 1); }
        if (k === 'c' && kind === 'titanium') { heat(g, pts, at, far); for (let i = 0; i < 12; i++) { const w = 0.15 + R() * 0.4; g.globalAlpha = 0.16; g.drawImage(sprite('stain', R() < 0.5 ? '40,46,70' : '128,92,52'), x0 + R() * (x1 - x0) - w, z0 + R() * (z1 - z0) - w, w * 2, w * 2); } g.globalAlpha = 1; }
        for (let i = 1; i < n; i++) line(g, k, fin ? [[x0 + (x1 - x0) * i / n, z0], [x0 + (x1 - x0) * i / n, z1]] : [[x0, z0 + (z1 - z0) * i / n], [x1, z0 + (z1 - z0) * i / n]], 0.018);
      } else if (kind === 'carbon') {
        // (the plies: bands a few shades apart, on the slant)
        for (let i = 0; i < 16; i++) { const z = z0 - 1 + (z1 - z0 + 2) * i / 16; tone(g, k, R, [[x0, z], [x1, z + 0.6], [x1, z + 0.6 + (z1 - z0 + 2) / 16], [x0, z + (z1 - z0 + 2) / 16]], 0.55); }
      } else if (kind === 'radome') { if (k === 'c') for (let i = 0; i < 14; i++) streak(g, x0 + R() * (x1 - x0), z0 + R() * (z1 - z0) * 0.6, 0.4 + R(), 0.03 + 0.06 * R(), R() < 0.5 ? '210,210,206' : '12,12,14', 0.09); }
      else if (kind === 'armour') tone(g, k, R, pts, 1);
      else if (kind === 'walk' && k === 'c') for (let i = 0; i < 9; i++) { const w = 0.12 + R() * 0.25; g.globalAlpha = 0.13; g.drawImage(sprite('stain', '176,172,164'), x0 + R() * (x1 - x0) - w, z0 + R() * (z1 - z0) - w, w * 2, w * 2.6); g.globalAlpha = 1; }
    });
    if (kind === 'armour' && k === 'b') { g.setLineDash([0.028, 0.14]); path(g, inset(pts, 0.94), true); g.strokeStyle = 'rgb(106,96,106)'; g.lineWidth = 0.028; g.stroke(); g.setLineDash([]); }
    if (kind === 'fill') { path(g, pts); g.lineWidth = 0.05; g.strokeStyle = k === 'c' ? 'rgba(20,24,30,0.2)' : k === 'o' ? 'rgb(0,82,50)' : 'rgb(128,122,128)'; g.stroke(); return; }
    // the joint: a hard edge with a bead of sealant along it
    // (round 19: the bead is another grey than the paint, not a black ring; the dirt in it lies in lengths)
    const D = mulberry32(seed * 7 + 11), some = () => { g.setLineDash([0.08 + D() * 0.5, 0.1 + D() * 0.6, 0.04 + D() * 0.2, 0.2 + D() * 0.5]); g.lineDashOffset = D(); };
    path(g, pts); g.lineWidth = 0.03; g.strokeStyle = k === 'c' ? 'rgba(26,28,31,0.24)' : k === 'o' ? 'rgb(0,88,60)' : 'rgb(122,113,122)'; g.stroke();
    if (k === 'c') { g.lineWidth = PX * 1.2; g.strokeStyle = 'rgba(16,17,19,0.34)'; some(); g.stroke(); some(); g.stroke(); }
    if (k === 'b') { g.lineWidth = PX * 1.3; g.strokeStyle = 'rgb(106,88,106)'; g.stroke(); g.strokeStyle = 'rgb(102,62,102)'; some(); g.stroke(); }
    g.setLineDash([]);
  };
  // hot alloy: the leading edges straw, violet and blue in bands, a hand's breadth each, never quite straight
  const heatEdges = (g, wings) => { for (const { W, full } of wings) inside(g, full, () => { const c = centre(W), R = mulberry32(19); for (const [d, w, col, a] of [[0.05, 0.16, '34,36,48', 0.45], [0.2, 0.16, '62,82,132', 0.32], [0.36, 0.2, '102,68,108', 0.28], [0.56, 0.24, '140,96,54', 0.24], [0.82, 0.34, '164,140,92', 0.14]]) { const [p, q] = offset(W[0], W[1], d, c); for (let i = 0; i < 18; i++) { const t = (i + R()) / 18, r = w * (0.8 + 0.5 * R()), l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 18; g.save(); g.translate(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); g.globalAlpha = a; g.drawImage(sprite('stain', col), -l * 1.5, -r, l * 3, r * 2); g.restore(); } } }); };
  const LOUD = ['NO STEP', 'FUEL', 'HOIST', 'NO PUSH', 'GROUND', 'JACK PAD', 'LIFT HERE', 'OXYGEN'];
  const QUIET = ['TURN TO CLOSE', 'DRAIN DAILY', 'HYD OIL ONLY', 'CHECK SEAL', 'PRESS TO TEST', 'LATCH BOTH ENDS', 'VENT', 'DO NOT PAINT', '24 V DC', 'EARTH HERE', 'TORQUE 40', 'SEE CARD 7'];

  // The scheme's own colours: a different coat for the underside or the fins, then its flat shapes, laid over
  // the base coat before the weathering and the panel lines go on. The plain grey has none.
  const touchOf = d => (Array.isArray(scheme.touch) ? scheme.touch : scheme.touch ? [d[0], scheme.touch] : d);      // (a coat's own colour for the touch, or its own touch altogether)
  const livery = function* (g, where) {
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
    yield* coatLayers(g, where, scheme, P);      // (an aircraft's own coat, paint-coats.js; on a paint from the shop what the weather has done to it)
    if (scheme.edge) drawEdges(g, where, scheme, P);
    if (touches && where === 'fin' && dress.fin && P.TAIL && P.tailFull) finTouch(g, touchOf(dress.fin), P.TAIL, P.tailFull, !scheme.plain && !scheme.coat);
    if (touches && where !== 'fin' && dress.tip) tipTouch(g, touchOf(dress.tip), P.WING, P.wingFull);
    if (hot && !scheme.coat) { g.fillStyle = 'rgba(16,17,20,0.4)'; if (where === 'fin') g.fillRect(3.2, -0.2, 6.2, 3.5); else g.fillRect(-7.4, -10.7, 14.8, 21.8); }      // (a coated alloy is dark under any colour)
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
  P.mark = markOf(P); P.finMark = finMarkOf(P);
  P.more = (Array.isArray(P.more) ? P.more : []).filter(m => good(m?.pts, 2));
  P.gaps = Array.isArray(P.gaps) && P.gaps.length ? P.gaps.filter(q => good(q?.uv, 2)) : null;
  P.wings = (Array.isArray(P.wings) ? P.wings : []).filter(m => good(m?.pts, 4));
  P.zones = (Array.isArray(P.zones) ? P.zones : []).filter(m => m?.kind && good(m.pts, 3));
  P.vents = (Array.isArray(P.vents) ? P.vents : []).filter(v => Array.isArray(v) && Number.isFinite(v[0]) && Number.isFinite(v[1]));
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

  // how far out there is any skin at all, by z: stains are not painted where nobody sees them (with room to spare for pods and booms)
  const far = new Float32Array(48), reach = z => far[Math.max(0, Math.min(47, Math.round((z + 11.5) * 2)))];
  { const out = (x, z) => { for (let i = Math.round((z + 11.5) * 2), d = -1; d < 2; d++) if (i + d >= 0 && i + d < 48) far[i + d] = Math.max(far[i + d], Math.abs(x) + 0.7); };
    for (const pts of [outline, P.wingFull, P.STAB, ...P.wings.map(m => m.pts), ...P.zones.map(m => m.pts), ...P.more.map(m => m.pts)]) if (pts) pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (let t = 0; t <= 1; t += 0.04) out(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); }); }
  // is a point on the wing (either one)?
  const within = (x, z) => { x = Math.abs(x); let hit = false; for (let i = 0, W = P.WING, j = W.length - 1; i < W.length; j = i++) { const a = W[i], b = W[j]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])) hit = !hit; } return hit; };
  // the badge on one wing and the number on the other; and what stands on the fin (`at` turns the strip round, see `fin`)
  const badge = scheme.badge ?? 'ring', number = scheme.number ?? '07';
  const dress = dressOf(P), touches = touchy(scheme);      // (each aircraft's own hand: paint-marks.js)
  const wingMarks = (g, isTop) => {
    const where = isTop ? 'top' : 'bottom', own = scheme.coat && dress.ink ? `rgba(${dress.ink},0.74)` : null, col = own ?? mark(where, 'rgba(196,201,205,0.8)'), M = P.mark;
    if (isTop) drawFlank(g, P.side, number, dress.cut, mark('top', 'rgba(204,208,211,0.72)'));
    if (!M) return;
    // (the underside wears them the other way round: seen from below each is again on the wing it is on from above)
    dress.wings.forEach((what, i) => {
      const s = (i ? 1 : -1) * (isTop ? 1 : -1), x = i ? M.tx : M.x, z = i ? M.tz : M.z;
      if (what === 'badge') { const r = fits(wingFull, x, z, 0.44 * dress.badge, 2.1, 2.1); if (badge === 'ring') roundel(g, s * x, z, r, col); else drawBadge(g, badge, s * x, z, r * 1.05, col, isTop ? 1 : -1); }
      else if (what === 'num') drawNumber(g, number, s * x, z, fits(wingFull, x, z, 0.72 * Math.max(0.8, dress.num), 1.0, 0.8), dress.cut, own ?? mark(where, 'rgba(196,201,205,0.62)'), !isTop);
    });
  };
  const finMarks = (g, far, at) => {
    const FM = P.finMark, col = mark('fin', 'rgba(200,205,209,0.74)'), full = P.tailFull;
    const size = full ? fits(full, FM.x, FM.y, 0.66 * dress.num, 1.0, 0.8) : 0.66; drawNumber(g, number, at(FM.x), FM.y, size, dress.cut, col, far, true);
    text(g, P.serial ?? '', at(FM.sx), FM.sy, 0.15, { flipY: true, flipX: far, col });
    if (badge !== 'ring') { drawBadge(g, badge, at(FM.rx), FM.ry, 0.27, col, far ? -1 : 1, -1); return; }
    if (touches && (dress.ring === false || dress.wings.every(w => w === 'badge'))) return;      // (it is on both wings already, or a strip lies there)
    const r = 0.2 * dress.badge, b = touches ? badgeOnFin(P.TAIL, FM, r * 1.1, size, dress.fin && touchOf(dress.fin)[0]) : { x: FM.rx, y: FM.ry }; if (!b) return;
    g.save(); g.translate(at(b.x), b.y); g.scale(1, -1); g.rotate(-Math.PI / 2); roundel(g, 0, 0, r, col); g.restore();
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
    if (Number.isFinite(P.radome)) { cuts[0] = P.radome; for (let i = 1; i < cuts.length; i++) cuts[i] = Math.max(cuts[i], cuts[0] + 0.5 * i); }
    // (saw-toothed on a skin that hides; a plain ring on honest sheet metal. And the nose cone ends in a ring on every painted aircraft, round 26: only the tiled ones keep teeth there. Grey cone against sand, it was a row of shark's teeth)
    const cutLine = z => (saw && (tiled || z !== cuts[0]) ? zig(z, halfAt(z) * 1.02, z < zf(-8) ? 0.14 : 0.16, z < zf(-8) ? 0.3 : 0.46) : [-1, -0.5, 0, 0.5, 1].map(t => [t * halfAt(z) * 1.02, z]));
    const wings = [1, -1].map(s => ({ s, W: s > 0 ? P.WING : mirror(P.WING), full: s > 0 ? wingFull : mirror(wingFull), ST: P.STAB ? (s > 0 ? P.STAB : mirror(P.STAB)) : null, ribs, main: true }));
    // (further wings, `paint.wings`: a box wing's rear pair, foreplanes: the same seams, tones and wear)
    for (const m of P.wings) if (m.on === undefined || m.on === 'both' || m.on === (isTop ? 'top' : 'bottom')) {
      const q = m.pts.length > 4 ? m.pts : [m.pts[0], m.pts[1], m.pts[2], [(m.pts[2][0] + m.pts[3][0]) / 2, (m.pts[2][1] + m.pts[3][1]) / 2], m.pts[3]], rb = [0.25, 0.5, 0.75].map(t => q[0][0] + (q[1][0] - q[0][0]) * t).map(Math.abs);
      for (const s of m.mirror === false ? [Math.sign(q[1][0]) || 1] : [1, -1]) { const W = s * (q[1][0] || 1) > 0 ? q : mirror(q); wings.push({ s, W, full: W, ST: null, ribs: [...rb, rb[2]], main: false }); }
    }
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
      for (const { s, W, full, ST, ribs, main } of wings) {
        const c = centre(W), deep = main ? 1 : Math.min(1, Math.abs(W[4][1] - W[0][1]) / 3.4);
        inside(g, full, () => {
          const le = offset(W[0], W[1], 0.62 * deep, c), fl = offset(W[4], W[3], 1.12 * deep, c), ai = offset(W[3], W[2], main ? 0.86 : 1.12 * deep, c);
          line(g, k, le, 0.022);                               // leading-edge flap
          if (!P.gaps) line(g, k, [fl[0], [W[3][0] * 0.97 + c[0] * 0.03, fl[1][1] + (main ? 0.12 : 0)], ai[1]], 0.024);   // flap and aileron hinge (where the shapes do not say: `gaps`)
          for (const x of ribs) line(g, k, [[s * x, -11], [s * x, 11]], 0.014);
          // one or two changed panels between two ribs, and the hinges weep
          const S2 = mulberry32(151 + side + (s > 0 ? 0 : 7));
          for (let i = 0; i < 2; i++) {
            const j = Math.floor(S2() * 3), t0 = 0.2 + S2() * 0.4, len = 0.45 + S2() * 0.7, u = S2(), zc = c[1] - 1.1 + 2.2 * t0;
            swap(g, k, [[s * ribs[j], zc], [s * ribs[j + 1], zc + 0.3], [s * ribs[j + 1], zc + 0.3 + len], [s * ribs[j], zc + len]], u);
          }
          if (!rivets) for (let i = 0; i < 11; i++) { const t = S2(), l = i % 3 ? [fl[0], [W[3][0] * 0.97 + c[0] * 0.03, fl[1][1] + 0.12]] : le; stains.push([l[0][0] + (l[1][0] - l[0][0]) * t, l[0][1] + (l[1][1] - l[0][1]) * t, 0.3 + 0.5 * S2()]); }
        });
        if (ST) inside(g, ST, () => { for (const t of [0.3, 0.78]) line(g, k, [[ST[0][0] + (ST[1][0] - ST[0][0]) * t, ST[0][1] + (ST[1][1] - ST[0][1]) * t], [ST[3][0] + (ST[2][0] - ST[3][0]) * t, ST[3][1] + (ST[2][1] - ST[3][1]) * t]], 0.018); });
        if (ST && P.stabHinge && !P.gaps) inside(g, ST, () => line(g, k, [[s * P.stabHinge[0][0], P.stabHinge[0][1]], [s * P.stabHinge[1][0], P.stabHinge[1][1]]], 0.016));
      }
      // (a riveted skin shows every frame and stringer it is fastened to; armour and hot metal only their own joints)
      if (rivets && thin) { g.lineCap = 'round'; g.setLineDash([0.001, 0.036]); g.lineWidth = 0.011; g.strokeStyle = 'rgb(134,130,134)';
        inside(g, body, () => { for (let z = P.NOSE_Z + 1.4; z < P.TAIL_Z; z += 0.5) { path(g, [[-1.6, z], [1.6, z]], false); g.stroke(); } for (let x = -1.35; x < 1.5; x += 0.3) { path(g, [[x, P.NOSE_Z + 1], [x, P.TAIL_Z]], false); g.stroke(); } });
        for (const { s, W, full } of wings) { const c = centre(W); inside(g, full, () => { for (let i = 1; i < 6; i++) { const f = i / 6, a = [W[0][0] + (W[4][0] - W[0][0]) * f, W[0][1] + (W[4][1] - W[0][1]) * f], b = [W[1][0] + (W[2][0] - W[1][0]) * f, W[1][1] + (W[2][1] - W[1][1]) * f]; path(g, [a, b], false); g.stroke(); } for (let x = 0.5; x < 7.2; x += 0.42) { path(g, [[s * x, -11], [s * x, 11]], false); g.stroke(); } }); }
        g.setLineDash([]); g.lineCap = 'butt'; }
      // what the aircraft adds of its own: booms, a second tail, gloves, the hinge lines of its movers
      for (const m of P.more) {
        line(g, k, m.pts, m.width ?? 0.02, !!m.closed);
        if (m.mirror !== false) line(g, k, mirror(m.pts), m.width ?? 0.02, !!m.closed);
      }
    };

    if (k === 'c') yield* livery(g, isTop ? 'top' : 'bottom');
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
      for (const { s, W, full, ST, ribs, main } of wings) {
        const c = centre(W), xs = [0, ...ribs, 9];
        inside(g, full, () => {
          for (let j = 0; j < xs.length - 1; j++) tone(g, k, R, [[s * xs[j], -11], [s * xs[j + 1], -11], [s * xs[j + 1], 11], [s * xs[j], 11]]);
          if (!main) return;
          const fl = offset(W[4], W[3], 1.12, c), ai = offset(W[3], W[2], 0.86, c);
          tone(g, k, R, [fl[0], [W[3][0] * 0.97 + c[0] * 0.03, fl[1][1] + 0.12], ai[1], [W[2][0] * 1.3, W[2][1] + 3], [W[4][0] * 0.5, W[4][1] + 3]], 0.8);      // the flap and aileron
        });
        if (ST) tone(g, k, R, ST, 0.8);
      }
    }
    yield;
    mottle(g, k, mulberry32(21 + side + (k === 'o' ? 7 : 0)), 210, -7, 7, -10.5, 10.5, true);
    // darker panels set into the wings and tailplanes, lighter edging round everything
    for (const { s, W, full, ST, ribs: rib, main } of wings) {
      // (the darker middle of a wing ends where its panels do: at the slat, the last rib and the flap's hinge)
      if (main) { const c = centre(W), le = offset(W[0], W[1], 0.62, c), fl = offset(W[4], W[3], 1.12, c), x = s * rib[3], on = (a, b) => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / ((b[0] - a[0]) || 1)]; inside(g, full, () => fill(g, k, [le[0], on(le[0], le[1]), on(fl[0], [W[3][0] * 0.97 + c[0] * 0.03, fl[1][1] + 0.12]), fl[0]], DARK, 0.55)); }
      band(g, k, full, main ? (s > 0 ? wingEdge : mirror(wingEdge)) : [W[0], W[1], W[2]], main ? 0.26 : 0.16, LIGHT);
      if (!ST) continue;
      { const R = mulberry32(17 + side), at = t => [[ST[0][0] + (ST[1][0] - ST[0][0]) * t, ST[0][1] + (ST[1][1] - ST[0][1]) * t], [ST[3][0] + (ST[2][0] - ST[3][0]) * t, ST[3][1] + (ST[2][1] - ST[3][1]) * t]], a = at(0.3), b = at(0.78);      // (three panels out along it, the middle one the darker)
        fill(g, k, [a[0], b[0], b[1], a[1]], DARK, 0.4); inside(g, ST, () => { tone(g, k, R, [ST[0], a[0], a[1], ST[3]], 0.9); tone(g, k, R, [b[0], ST[1], ST[2], b[1]], 0.9); }); }
      band(g, k, ST, s > 0 ? stabEdge : mirror(stabEdge), 0.16, LIGHT);
    }
    if (saw) band(g, k, body, body, 0.18, LIGHT);
    inside(g, body, () => {
      // nose cone
      if (P.radome !== false) zone(g, k, hot ? 'carbon' : 'radome', [[-1.6, P.NOSE_Z - 0.2], [1.6, P.NOSE_Z - 0.2], ...cutLine(cuts[0]).reverse()]);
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
      // bare titanium round the jet pipes, blued and straw-coloured by the heat, its front edge a joint like any other
      for (const [ex, ez] of P.soot) {
        const s = ex < 0 ? -1 : 1, a = Math.abs(ex), l = saw ? 0.12 : 0;
        zone(g, k, 'titanium', [[s * (a - 0.64), ez - 0.72], [s * (a - 0.32), ez - 0.72 - l], [s * a, ez - 0.72], [s * (a + 0.33), ez - 0.72 - l], [s * (a + 0.66), ez - 0.72], [s * (a + 0.66), ez + 0.1], [s * (a - 0.64), ez + 0.1]], [ex, ez + 0.25], isTop ? 1 : 2);
      }
    });
    yield;
    // ---- shading where parts meet: along the body's sides and the wing roots, and where each tailplane joins
    const soft = saw ? 0.6 : 1;          // (a blended skin has no crease to be dark in)
    shade(g, k, body, 0.62, 0.05 * soft, true);
    for (const { s, W, ST } of wings) {
      const root = outline.filter(p => p[1] > W[0][1] - 0.6 && p[1] < W[4][1] + 0.6).map(p => [s * p[0], p[1]]);
      if (root.length > 1) shade(g, k, root, 1.0, (isTop ? 0.055 : 0.085) * soft);
      if (ST) shade(g, k, [ST[0], ST[3]], 0.6, 0.07);
    }
    if (k === 'c' && !isTop) { g.fillStyle = 'rgba(6,8,10,0.07)'; g.fillRect(-7.4, -10.7, 14.8, 21.8); }       // the belly sits in its own shade

    yield;
    seams();

    // ---- wear: leading edges, and where the crews walk
    for (const { s, W, full, ST, main } of wings) {
      edgeWear(g, k, full, W[0], W[1], 71 + side + (s > 0 ? 0 : 1) + (main ? 0 : 20), plates ? 1.8 : 1);
      if (ST) edgeWear(g, k, ST, ST[0], ST[1], 75 + side + (s > 0 ? 0 : 1));
      if (!isTop || k === 'b' || !main) continue;
      const cx = (W[0][0] + W[4][0]) / 2 + s * 0.55, cz = (W[0][1] + W[4][1]) / 2 + 0.5;
      const gr = g.createRadialGradient(cx, cz, 0.1, cx, cz, 1.35);
      gr.addColorStop(0, k === 'c' ? 'rgba(20,20,22,0.13)' : 'rgba(0,60,150,0.42)'); gr.addColorStop(1, k === 'c' ? 'rgba(20,20,22,0)' : 'rgba(0,60,150,0)');
      inside(g, full, () => { g.fillStyle = gr; g.fillRect(cx - 1.4, cz - 1.4, 2.8, 2.8); });
      if (k === 'c') {
        const R = mulberry32(81 + (s > 0 ? 0 : 1));
        g.lineWidth = PX * 1.1; g.strokeStyle = 'rgba(214,217,219,0.075)';
        for (let i = 0; i < 26; i++) { const x = cx + (R() - 0.5) * 2, z = cz + (R() - 0.5) * 2.2, a = R() * 6.3, l = 0.04 + R() * R() * 0.3; g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.cos(a) * l, z + Math.sin(a) * l); g.stroke(); }
        // boots: pairs of soft dark marks where the crew steps up and turns
        for (let i = 0; i < 14; i++) { const x = cx + (R() - 0.6) * 1.3, z = cz + (R() - 0.5) * 2.4; g.globalAlpha = 0.05 + 0.07 * R(); for (const d of [0, 0.15 + 0.1 * R()]) g.drawImage(sprite('stain', i % 4 ? '20,19,18' : '150,140,122'), x + d, z + 0.5 * d * (R() - 0.5), 0.14 + 0.14 * R(), 0.3 + 0.5 * R()); } g.globalAlpha = 1;
      }
    }
    yield;
    // the walkway at each wing's root: a rough black-grained coat, darker and dead matt, inside a thin broken line
    if (isTop) for (const { s, W, full, main } of wings) {
      if (!main) continue;
      const x0 = W[0][0] + s * 0.12, x1 = x0 + s * 0.62, z0 = W[0][1] + (W[4][1] - W[0][1]) * 0.24, z1 = W[0][1] + (W[4][1] - W[0][1]) * 0.78, way = [[x0, z0], [x1, z0 + 0.42], [x1, z1 - 0.1], [x0, z1]];
      inside(g, full, () => { if (k !== 'b') { path(g, way); g.fillStyle = k === 'c' ? 'rgba(38,40,43,0.2)' : 'rgba(0,224,24,0.85)'; g.fill(); } else { path(g, way); g.fillStyle = 'rgb(128,120,128)'; g.fill(); }
        if (k === 'c') { const R = mulberry32(83 + s); for (let i = 0; i < 9; i++) { const w = 0.1 + R() * 0.22; g.globalAlpha = 0.16; g.drawImage(sprite('stain', '150,147,140'), x0 + s * R() * 0.6 - w, z0 + R() * (z1 - z0) - w, w * 2, w * 3); } g.globalAlpha = 1; } });
    }
    // the materials the aircraft brings of its own
    for (const [i, m] of P.zones.entries()) if (m.on === undefined ? isTop : m.on === 'both' || m.on === (isTop ? 'top' : 'bottom')) { const f = good([m.from ?? 0], 1) ? m.from : null; zone(g, k, m.kind, m.pts, f, i); if (m.mirror !== false) zone(g, k, m.kind, mirror(m.pts), f && [-f[0], f[1]], i + 40); }
    if (hot && k === 'c') heatEdges(g, wings);
    if (k === 'c') P.strokes?.(g, isTop, mulberry32(isTop ? 88 : 90));          // (marks of an aircraft's own, drawn by its shape's file in metres seen from above: the HD-90's burnt flecks)
    yield;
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
    if (!tiled) weep(g, 61 + side, isTop ? 0.8 : 1.15); seamsOf = [];
    for (const [x, z, face, w = 0.2] of P.vents) if (face === 'both' || (face === 'bottom') !== isTop) for (const s of P.vents.some(v => v[0] === -x && v[1] === z) ? [1] : [1, -1]) {
      g.fillStyle = 'rgba(8,8,9,0.7)'; for (let i = 0; i < 4; i++) g.fillRect(s * x - w / 2, z + (i - 2) * 0.045, w, 0.02);
      for (let i = 0; i < 4; i++) streak(g, s * x + (i - 1.5) * w * 0.22, z + 0.08, 0.7 + 0.5 * i * w * 3, w * 0.3, '14,13,12', 0.24);
      if (Math.abs(x) < 0.05) break;
    }
    { // the same stains in the colour: brown under the belly, faint on top; then streaks dragged back by the airflow
      const R = mulberry32(91 + side);
      for (let i = 0; i < (isTop ? 8 : 20); i++) { const z = P.NOSE_Z + 2 + R() * (P.TAIL_Z - P.NOSE_Z - 4), x = (R() * 2 - 1) * (halfAt(z) + 1.2); streak(g, x, z, 0.5 + R() * 2.2, 0.04 + R() * 0.08, '34,26,18', isTop ? 0.12 : 0.26); }
      const Q = mulberry32(33 + side);
      for (let i = 0; i < 90; i++) { const x = (Q() - 0.5) * 13.4, z = -9.5 + Q() * 18.5, len = 0.4 + Q() * Q() * 3; if (Math.abs(x) < reach(z)) streak(g, x, z, len, 0.03 + Q() * 0.12, Q() < 0.7 ? '16,17,19' : '224,226,228', 0.04 + Q() * 0.06, (Q() - 0.5) * 0.06); }
      // places touched up by hand: a small patch each, square or brushed, from a tin that never quite matches
      for (let i = 0; i < (isTop ? 15 : 11); i++) {
        const z = P.NOSE_Z + 1.6 + Q() * (P.TAIL_Z - P.NOSE_Z - 2.4), x = (Q() * 2 - 1) * (halfAt(z) * 0.9 + (Q() < 0.4 ? 2.6 : 0)), w = 0.07 + 0.22 * Q() * Q(), h = 0.07 + 0.3 * Q() * Q(), t = Q(), col = t < 0.4 ? '216,220,222' : t < 0.8 ? '34,40,48' : '150,146,120';
        g.save(); g.translate(x, z); g.rotate((Q() - 0.5) * 0.12); if (i % 3) { g.fillStyle = `rgba(${col},${(0.09 + 0.08 * Q()).toFixed(3)})`; g.fillRect(-w, -h, w * 2, h * 2); } else { g.globalAlpha = 0.24; g.drawImage(sprite('stain', col), -w * 1.8, -h * 1.8, w * 3.6, h * 3.6); } g.restore();
      }
      if (isTop) { // years of sun on whatever faces up; and hands along the cockpit's sills
        for (let i = 0; i < 16; i++) { const z = P.NOSE_Z + 2 + (P.TAIL_Z - P.NOSE_Z - 2) * (i + Q()) / 16, x = (Q() - 0.5) * (i % 2 ? 1.2 : 8), w = 0.8 + Q() * 1.2, h = 1.2 + Q() * 1.6; g.globalAlpha = 0.075; g.drawImage(sprite('stain', '232,232,226'), x - w, z - h, w * 2, h * 2); }
        const zw = well ? well.map(q => q[1]) : null; if (zw) { const a = Math.min(...zw), b = Math.max(...zw); for (let i = 0; i < 22; i++) { const z = a + (b - a) * Q() * 1.15, x = (Q() < 0.5 ? -1 : 1) * halfAt(z) * (0.62 + 0.3 * Q()), w = 0.05 + 0.12 * Q(); g.globalAlpha = 0.06 + 0.08 * Q(); g.drawImage(sprite('stain', i % 5 ? '24,21,18' : '196,192,184'), x - w, z - w * 1.6, w * 2, w * 3.2); } }
        g.globalAlpha = 1;
      }
      // what the wheels throw up and their wells let go: pale runway dust in a fan behind each tyre, thin red-brown hydraulic oil from the well
      const W = mulberry32(57), nosewheel = Math.min(...(P.gear ?? []).map(q => q[1]));
      if (!isTop) for (const [gx, gz] of P.gear ?? []) {
        for (let i = 0; i < 11; i++) { const x = (W() - 0.5) * 0.7; streak(g, gx + x, gz + 0.25 + W() * 0.7, 1.3 + W() * 2.6, 0.05 + W() * 0.17, i % 3 ? '128,119,104' : '14,13,13', i % 3 ? 0.15 : 0.13, x * 0.9); }
        for (let i = 0; i < 3; i++) streak(g, gx + (W() - 0.5) * 0.8, gz - 0.5 + W() * 1.1, 0.9 + W() * 1.7, 0.02 + W() * 0.03, '46,20,12', 0.42);
        if (gz > nosewheel + 1) for (let i = 0; i < 9; i++) { const w = 0.10 + 0.22 * W(), h = w * (1.2 + W()); g.globalAlpha = 0.10 + 0.12 * W(); g.drawImage(sprite('stain', i % 3 ? '38,31,27' : '70,52,40'), gx + (W() - 0.5) * 0.7 - w, gz - 0.35 + W() * 0.9 - h, w * 2, h * 2); g.globalAlpha = 1; }      // (round 19: what the brakes grind off, brown-black, on the doors beside the main wheels; a nose wheel has none)
      }
      // soot: a smudge round each jet pipe and streaks trailing back from it, and a long stain behind the gun
      for (const [ex, ez] of P.soot) {
        // (round 16: the gas goes aft, so little of it lies ahead of the mouth: bare metal stays metal, and only the last hand's breadth is black)
        const gr = g.createRadialGradient(ex, ez + 0.25, 0.1, ex, ez + 0.25, 0.95);
        gr.addColorStop(0, 'rgba(16,15,14,0.42)'); gr.addColorStop(0.5, 'rgba(16,15,14,0.16)'); gr.addColorStop(1, 'rgba(16,15,14,0)');
        g.fillStyle = gr; g.fillRect(ex - 1, ez - 0.75, 2, 2);
        for (let i = 0; i < 7; i++) streak(g, ex + (Q() - 0.5) * 1.5, ez - 1.3 + Q() * 1.1, 0.8 + Q() * 1.5, 0.03 + Q() * 0.1, i % 3 ? '18,16,15' : '92,70,46', 0.13);
      }
      if (P.gun && isTop === !(P.gun[2] < 0)) {              // (on the view the skin there is painted from: gunPlan in jet-mount.js)
        const [gx, muzzle] = P.gun, gz = P.gun[3] ?? muzzle, f = Math.abs(P.gun[2] ?? 1), d = gx < 0 ? -f : f;
        // (round 19: the muzzle's own plate has been hot a hundred times: straw outside, brown, blue at the hole; the paint round it is gone in flecks)
        for (const [r, col, a] of [[0.34, '150,128,92', 0.30], [0.23, '104,76,62', 0.34], [0.15, '62,68,92', 0.42]]) { g.globalAlpha = a; g.drawImage(sprite('stain', col), gx - r * f, gz - r * 0.7, r * 2 * f, r * 2.6); }
        for (let i = 0; i < 16; i++) { const w = i * 2.4, r = 0.13 + 0.17 * ((i * 0.618) % 1), e = 0.006 + 0.012 * ((i * 0.377) % 1); g.globalAlpha = 0.5; g.fillStyle = i % 3 ? 'rgb(150,150,146)' : 'rgb(112,110,90)'; g.fillRect(gx + Math.cos(w) * r * f, gz + 0.1 + Math.sin(w) * r, e * f, e * 2.2); }
        g.globalAlpha = 1;
        streak(g, gx, gz - 0.05, 2.9, 0.34 * f, '14,13,12', 0.27, d * 0.16); streak(g, gx, gz - 0.05, 1.6, 0.15 * f, '8,8,8', 0.46, d * 0.05);
        for (let i = 0; i < 5; i++) streak(g, gx + (Q() - 0.5) * 0.24 * f, gz + 0.2 + Q() * 0.5, 1 + Q() * 2.2, 0.03 * f, '6,6,7', 0.2, d * 0.1);
        g.strokeStyle = 'rgba(5,5,6,0.9)'; g.lineWidth = 0.06 * f; if (gz - muzzle < 0.2) { g.beginPath(); g.moveTo(gx, gz - 0.1); g.lineTo(gx, gz + 0.16); g.stroke(); }
      }
    }
    yield;
    // markings
    const fx = !isTop, small = stencil(isTop, 'rgba(206,211,215,0.82)');
    if (!wearOnly) wingMarks(g, isTop);
    for (const s of [1, -1]) {
      // (round 18: a hand high, no more, and on each wing where its own edges run: before the trailing edge, behind the leading one. They stood at the first jet's places on all twenty)
      const W = P.WING, own = P.well !== undefined, on = (t, back) => { const x = Math.abs(W[0][0]) + (Math.abs(W[1][0]) - Math.abs(W[0][0])) * t, l = back ? [W[4], W[3], W[2]] : [W[0], W[1]]; for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], x0 = Math.abs(a[0]), x1 = Math.abs(b[0]); if (x >= Math.min(x0, x1) - 1e-6 && x <= Math.max(x0, x1) + 1e-6 && Math.abs(x1 - x0) > 0.05) { const k = (b[1] - a[1]) / (x1 - x0); return [x, a[1] + (x - x0) * k, k]; } } return null; };
      const back = own ? on(0.34, true) : [3.0, 5.4, 0.287], fore = own ? on(0.46, false) : [1.9, -1.15, 0];
      if (back) text(g, 'NO STEP', s * back[0], back[1] - 0.15, 0.09, { flipX: fx, rot: s * Math.atan(back[2]), col: small });
      if (fore) text(g, 'NO STEP', s * fore[0], fore[1] + (own ? 0.26 : 0.15), 0.085, { flipX: fx, rot: s * Math.atan(fore[2]), col: small });
      // fuel and service points
      for (const [px, z] of s > 0 ? [[2.55, 1.2], [0.78, -3.3]] : [[1.25, 4.3], [2.55, 1.2]]) {
        // (one that falls near the body's outline is moved in toward the middle: out there the sheet is stretched
        // down a steep flank and a small ring comes out as a tall red mark)
        const hw = halfAt(z), x = px < hw * 1.3 ? Math.min(px, hw * 0.5) : px;
        g.strokeStyle = 'rgba(142,50,43,0.55)'; g.lineWidth = 0.01; g.beginPath(); g.arc(s * x, z, 0.052, 0, 7); g.stroke(); g.fillStyle = 'rgba(16,17,19,0.14)'; g.beginPath(); g.arc(s * x, z, 0.044, 0, 7); g.fill(); g.strokeStyle = 'rgba(16,17,19,0.5)'; g.lineWidth = 0.008; path(g, [[s * x - 0.03, z], [s * x + 0.03, z]], false); g.stroke();      // (a filler cap with its slot)
      }
    }
    if (isTop && P.well === undefined) {
      // (on the right, where it reads the right way up; the left side of the cockpit has the kill marks: jet-tally.js)
      text(g, 'RESCUE', 0.86, -5.1, 0.1, { rot: -Math.PI / 2, col: 'rgba(214,190,96,0.85)' });
      g.fillStyle = 'rgba(214,190,96,0.85)'; path(g, [[0.72, -5.65], [0.92, -5.53], [0.92, -5.77]]); g.fill();
    }
    // the small print: a line or two of real words at each service point (at ten metres the larger ones can be read)
    const D = mulberry32(44 + side), pick = l => l[Math.floor(D() * l.length)];
    for (let i = 0; i < 34; i++) {
      const big = i % 9 === 0, code = i % 3 === 1, z = -8 + D() * 15.5, onWing = i % 3 === 2, x = onWing ? (D() < 0.5 ? -1 : 1) * (2.2 + D() * 3) : (D() * 2 - 1) * halfAt(z) * 0.44;      // (kept off the flanks, where the sheet is stretched)
      if (onWing && !within(x, z)) continue;
      const col = !big && D() < 0.45 ? 'rgba(16,18,22,0.75)' : stencil(isTop, 'rgba(214,218,221,0.74)'), size = big ? 0.075 : 0.04 + 0.012 * D(); g.globalAlpha = big ? 0.7 : 0.55;
      for (let r = 0; r < (big || code ? 1 : 1 + Math.floor(D() * 3)); r++) text(g, big ? pick(LOUD) : code ? `${100 + Math.floor(D() * 800)}-${10 + Math.floor(D() * 80)}` : pick(QUIET), x, z + r * size * 1.15, size, { flipX: fx, col, align: 'left' });
      if (big && i % 2) { g.strokeStyle = col; g.lineWidth = 0.01; g.strokeRect(x - (fx ? 0.41 : 0.04), z - 0.065, 0.45, 0.13); }
      if (!big && !code && D() < 0.4) { g.strokeStyle = g.fillStyle = col; g.lineWidth = 0.009; path(g, [[x, z - 0.06], [x, z - 0.17]], false); g.stroke(); path(g, [[x - 0.018, z - 0.15], [x + 0.018, z - 0.15], [x, z - 0.2]]); g.fill(); }      // (an arrow to what it means)
      g.globalAlpha = 1;
    }
    // the red triangles by the cockpit: a seat with a rocket under it
    if (isTop) for (const s of [1, -1]) {
      const z = zf(-1.75), x = s * Math.min(0.42, halfAt(z) * 0.36), q = Math.min(1, 0.35 + 0.5 * halfAt(z));      // (smaller on a narrow body, whose flanks stretch it)
      g.strokeStyle = 'rgba(140,44,37,0.75)'; g.lineWidth = 0.02 * q; path(g, [[x - 0.06 * q, z + 0.05 * q], [x + 0.06 * q, z + 0.05 * q], [x, z - 0.06 * q]], true); g.stroke();
      text(g, 'DANGER', x, z + 0.12 * q, 0.065 * q, { col: 'rgba(140,44,37,0.7)' });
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
    on('top', () => whole(livery(g, 'top'))); on('bottom', () => whole(livery(g, 'bottom')));
    if (fins) for (const r of ['tailOut', 'tailIn', 'tailFlip']) on(r, () => whole(livery(g, 'fin')));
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
      if (!P.gaps) line(g, k, offset(T[3], T[2], 1.0, c), 0.022);               // rudder hinge
      line(g, k, [[6.9, 0.32], [8.4, 0.32]], 0.018);
      line(g, k, [[7.5, 2.4], [8.8, 2.4]], 0.018);
      line(g, k, [[4.2, 0.2], [8.2, 0.2]], 0.014);
      line(g, k, [[3, 1.15], [9.6, 1.15]], 0.014);
      line(g, k, [[3, 2.05], [9.6, 2.05]], 0.014);
      if (rivets && thin) { g.lineCap = 'round'; g.setLineDash([0.001, 0.036]); g.lineWidth = 0.011; g.strokeStyle = 'rgb(134,130,134)'; for (let i = 1; i < 6; i++) { const f = i / 6; path(g, [[T[0][0] + (T[3][0] - T[0][0]) * f, T[0][1]], [T[1][0] + (T[2][0] - T[1][0]) * f, T[1][1]]], false); g.stroke(); } for (let y = 0.4; y < 3; y += 0.38) { path(g, [[3, y], [9.6, y]], false); g.stroke(); } g.setLineDash([]); g.lineCap = 'butt'; }
    });
    if (k === 'c') whole(livery(g, 'fin'));
    if (k === 'b') { rivets = true; try { seams(); } finally { rivets = false; } }
    { const R = mulberry32(11 + seed);
      inside(g, full, () => { for (const [a, b] of [[-0.5, 1.15], [1.15, 2.05], [2.05, 3.6]]) tone(g, k, R, [[3, a], [9.6, a], [9.6, b], [3, b]]); }); }
    mottle(g, k, mulberry32(21 + seed + (k === 'o' ? 7 : 0)), 28, 3.6, 9, 0, 2.9, false);
    { const h = offset(T[3], T[2], 1.0, c), at = (a, b, y) => [a[0] + (b[0] - a[0]) * (y - a[1]) / ((b[1] - a[1]) || 1), y], l0 = offset(T[0], T[1], 0.24, c); inside(g, full, () => fill(g, k, [at(l0[0], l0[1], 0.2), at(l0[0], l0[1], 2.05), at(h[0], h[1], 2.05), at(h[0], h[1], 0.2)], DARK, 0.55)); }
    band(g, k, full, [T[0], T[1], T[2], T[3]], 0.17, LIGHT);
    if (k === 'c') {      // the foot of the fin sits in the shade of the body
      const gr = g.createLinearGradient(0, -0.3, 0, 0.75);
      gr.addColorStop(0, 'rgba(6,7,9,0.3)'); gr.addColorStop(1, 'rgba(6,7,9,0)');
      g.fillStyle = gr; g.fillRect(3.2, -0.4, 6.4, 1.2);
    }
    seams();
    edgeWear(g, k, full, T[0], T[1], 79 + seed);
    for (const [i, m] of P.zones.entries()) if (m.on === 'fin') zone(g, k, m.kind, m.pts, good([m.from ?? 0], 1) ? m.from : null, i, true);
    if (k === 'o') film(g, 97 + seed, 0.7, [], true);
    if (k !== 'c') return;
    if (!tiled) weep(g, 61 + seed, 0.8, true); seamsOf = [];
    const Q = mulberry32(33 + seed);
    for (let i = 0; i < 40; i++) {
      const z = 4 + Q() * 4.4, s = Q() * 2.7;
      g.save(); g.transform(0, 1, 1, 0, 0, 0); streak(g, s, z, 0.4 + Q() * 1.3, 0.03 + Q() * 0.08, i % 4 ? '16,17,19' : '222,224,226', 0.05 + Q() * 0.06); g.restore();
    }
    if (outer && P.finMark && !wearOnly) finLetters(g, far);
  };
  if (P.TAIL && P.tailFull) {                                        // (null: no fin)
    safe('the fin', () => draw('tailOut', fin(true)));
    safe('the inside of the fin', () => draw('tailIn', fin(false)));
    safe('the far face of the fin', () => draw('tailFlip', fin(true, true)));
  }

  // Where the shapes' own moving pieces meet the skin (`gaps`, round 16; JETS): each one soft dark line, laid where the shape says it is (uv, the
  // sheet's own). Paint is filtered as it shrinks and a real slit is not: that broke into black and white dashes. Close to, a hollow and a hard core.
  if (P.gaps) for (const L of layers) run(() => safe('the hinge lines', () => {
    const g = L.g, n = L.n, R = mulberry32(77); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = 'round'; g.lineCap = 'butt';
    // (round 19) what comes out of a louvre is hot and a little oily: brown threads aft of each, longer the more of them stand in a row; a paler rim where it has baked the paint
    if (L.k === 'c') for (const q of P.gaps) if (q.kind === 'slat' && q.uv[0][1] < 0.75) {
      const xs = q.uv.map(p => p[0] * n), x0 = Math.min(...xs), wide = Math.max(...xs) - x0, y = Math.max(...q.uv.map(p => p[1])) * n, m = n / 28.6; if (wide < 0.04 * m) continue;
      for (let i = 0; i < 3; i++) { const t = R(), w = wide * (0.25 + 0.5 * R()), len = (0.35 + 1.5 * R() * R()) * m; g.globalAlpha = 0.10 + 0.13 * R(); g.drawImage(sprite('run' + Math.floor(t * 3.99), i ? '26,21,17' : '74,54,36'), x0 + wide * t - w / 2, y - 1, w, len); }
      g.globalAlpha = 0.10; g.drawImage(sprite('stain', '150,136,112'), x0 - 0.1 * m, y - 0.1 * m, wide + 0.2 * m, 0.34 * m); g.globalAlpha = 1;
    }
    for (const q of P.gaps) {
      const a = q.uv[0], slat = q.kind === 'slat', w = Math.max(L.k === 'o' ? 1 : 1.5, (q.w ?? 0.024) * n / (a[1] > 0.751 ? 17.5 : 28.6)), draw = (wide, col) => { g.beginPath(); q.uv.forEach((p, i) => (i ? g.lineTo(p[0] * n, p[1] * n) : g.moveTo(p[0] * n, p[1] * n))); g.lineWidth = wide; g.strokeStyle = col; g.stroke(); }, v = R();
      if (L.k === 'c' && slat) { draw(w * 1.5, 'rgba(10,11,13,0.24)'); draw(w * 0.9, 'rgba(8,9,10,0.70)'); }      // (a louvre: dark all through, and no halo: ten of them side by side)
      else if (L.k === 'c') {
        // (round 18) in a photograph such a gap is a thin line that comes and goes: dark where dirt sits in it, hardly there where the light looks in. One black line
        // from end to end read as drawn with a marker. So: a faint even line, and over it lengths of a darker one, no two alike.
        // (round 19) A shut door or hatch (`edge`) has no gap one could see into: a hair, dark in places. All of them were too black and too even from 8 m still.
        const m = n / (a[1] > 0.751 ? 17.5 : 28.6), door = q.kind === 'edge', k = (door ? 0.5 : 0.64) * (0.65 + 0.7 * v);
        draw(w * 3.4, `rgba(20,19,18,${(0.045 * k).toFixed(3)})`); draw(w * (door ? 0.6 : 0.8), `rgba(14,15,17,${(0.26 * k).toFixed(3)})`);
        for (const [wide, al, u] of [[1.5, 0.12, 0.8], [0.75, 0.30, 0.55], [0.6, 0.24, 0.17]]) { g.setLineDash([(0.12 + R() * 0.7) * m * u, (0.2 + R() * 0.8) * m * u, (0.06 + R() * 0.3) * m * u, (0.3 + R() * 0.6) * m * u]); g.lineDashOffset = R() * m; draw(w * wide * (door ? 0.8 : 1), `rgba(12,12,13,${(al * k).toFixed(3)})`); } g.setLineDash([]);
      }
      else if (L.k === 'o') draw(w * 1.6, 'rgba(0,196,36,0.8)');
      else if (slat) { draw(w * 2.2, 'rgb(120,114,120)'); draw(w * 0.9, 'rgb(98,64,98)'); }
      else {
        const m = n / (a[1] > 0.751 ? 17.5 : 28.6), door = q.kind === 'edge';
        draw(w * (door ? 1.4 : 2), door ? 'rgb(122,118,122)' : 'rgb(121,115,121)'); draw(w * (door ? 0.7 : 0.9), door ? 'rgb(110,100,110)' : 'rgb(102,84,102)');
        g.setLineDash([(0.1 + R() * 0.5) * m, (0.15 + R() * 0.8) * m, (0.05 + R() * 0.25) * m, (0.2 + R() * 0.5) * m]); g.lineDashOffset = R() * m; draw(w * (door ? 0.7 : 0.9), door ? 'rgb(106,74,106)' : 'rgb(98,64,98)'); g.setLineDash([]);
      }
    }
    g.restore();
  }));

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
  // (burnt metal is rough: smooth, the flat end walls round the pipes threw the light at the gate straight back, white rings round every pipe; round 25)
  run(() => { patch(0.95, '#050506', 'rgb(0,230,0)'); patch(0.89, '#b98a3a', 'rgb(0,26,255)'); patch(0.83, '#403a36', 'rgb(0,188,200)'); patch(0.77, '#878b80', 'rgb(0,150,40)'); patch(0.71, '#8c1d18', 'rgb(0,120,20)');
    patch(0.64, '#191b1e', 'rgb(0,128,36)'); patch(0.58, '#8b8e91', 'rgb(0,72,248)'); patch(0.52, '#c79a1e', 'rgb(0,130,20)'); });      // (then the pale paint inside doors and their red rims; carbon, bare steel and yellow: a propeller's blades, drum and tips)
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
  const og = out.getContext('2d'), h = new Uint8Array(n * n), fin = new Uint8Array(n * n), way = new Uint8Array(n * n);
  // (`fin`: the finish, see `line` in paintJet: 128 is paint, more is bare metal, less is grime)
  const read = () => { const h4 = src.getContext('2d').getImageData(0, 0, n, n).data; for (let i = 0, j = 0, t = 128; i < h.length; i++, j += 4) { h[i] = h4[j]; if (h4[j] === 128 && h4[j + 2] > 127) t = h4[j + 2]; else if (h4[j] === 128) t = 128; way[i] = t; const v = 128 + h4[j + 1] - h4[j]; fin[i] = v < 0 ? 0 : v > 255 ? 255 : v; } };
  // the skin's slow unevenness (as tables: a row and a column each). The swelling of each bay between its frames is
  // too gentle for 256 steps and is worked out where the skin is drawn: SKIN in jet.js
  const tab = (period, phase, fn) => { const t = new Float32Array(n); for (let i = 0; i < n; i++) t[i] = fn(i * 2 * Math.PI / period + phase); return t; };
  const k = n / 2048;
  const s2x = tab(211 * k, 1.9, Math.sin), c2x = tab(211 * k, 1.9, Math.cos), s2y = tab(337 * k, 0.3, Math.sin), c2y = tab(337 * k, 0.3, Math.cos);
  // (`way`, the blue: which way each panel leans as a whole, `tone` in paintJet. Two neighbours a degree apart take the light differently)
  const LX = new Float32Array(256), LY = new Float32Array(256); for (let i = 129; i < 256; i++) { const c = (i - 128) / 100; LX[i] = 0.017 * Math.sin(c * 8.3); LY[i] = 0.017 * Math.sin(c * 5.9 + 0.4) * Math.min(1, c * 6); }
  const K = 0.0011, T2 = 0.011;      // gentle: a seam should be felt in the light, not seen as a bright line
  const rows = (y0, y1) => {
    const img = og.createImageData(n, y1 - y0), o = img.data;
    for (let y = y0; y < y1; y++) {
      const a = (y > 0 ? y - 1 : y) * n, b = y * n, c = (y < n - 1 ? y + 1 : y) * n, row = (y - y0) * n;
      for (let x = 0; x < n; x++) {
        const l = x > 0 ? x - 1 : x, r = x < n - 1 ? x + 1 : x;
        const gx = h[a + r] + 2 * h[b + r] + h[c + r] - h[a + l] - 2 * h[b + l] - h[c + l];
        const gy = h[c + l] + 2 * h[c + x] + h[c + r] - h[a + l] - 2 * h[a + x] - h[a + r];
        const w = way[b + x], nx = -gx * K + T2 * c2x[x] * s2y[y] + LX[w], ny = -gy * K + T2 * s2x[x] * c2y[y] + LY[w];
        const q = nx * nx + ny * ny, inv = q < 0.01 ? 127.5 - 63.7 * q : 127.5 / Math.sqrt(q + 1), i = (row + x) * 4;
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
    const r = job.steps[job.i](); if (r === 'wait') return false;      // (nothing more for this frame: src/painter.js)
    if (!r) job.i++;
    if (performance.now() - t0 >= ms) break;
  }
  return job.i >= job.steps.length;
}

// Matt, satin, gloss or metal: the sheets are the same, how strongly they count is the scheme's (no new sheet, no repaint).
// Under the showroom's lamps, two arm's lengths off, chalk and bare metal burnt out to one white shape on top: no panel line, no pattern left. A
// photographer closes the iris for a white car; here only the pale paint itself gives back less, the paler the more, and nothing dark or mid grey changes.
// (uVeilOn is 0 in the showroom alone)
export const PALE_INDOORS = /* glsl */`
float pale = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), inkK = uInk.x * (1.0 - smoothstep(0.07, 0.20, pale));
if (pale > 0.24) { if (uVeilOn < 0.5) diffuseColor.rgb *= (0.24 + (pale - 0.24) * mix(0.36, 0.25, metalnessFactor)) / pale; }
else diffuseColor.rgb *= 1.0 + (0.8 - 0.55 * inkK) * smoothstep(0.006, 0.02, pale) * (1.0 - smoothstep(0.04, 0.14, pale));      // (and the near blacks are lifted: as a photographer opens up for a dark aircraft in a hall, and, round 25, out of doors too, where no
// paint that has seen a summer is darker than a tenth: slate and soot were one black cut-out on the side away from a noon sun; true black, a duct or a well, stays black)
`;
// `other`: the coat's second finish [roughness, metal], laid where its layers say so (`m`, paint-coats.js); `brush`: how much its grain shows close by (SKIN in jet.js).
const HEADS = { smooth: 0.3, plain: 0.8, riveted: 1, tiles: 0, hot: 0.6, armoured: 0.7 };
export const coatOf = (scheme, P) => [scheme.other?.[0] ?? 0.62, scheme.other?.[1] ?? 0.12, HEADS[finishOf(P)], scheme.brush ?? 0.4];
// `ink`: how black a coat is meant to be, 0 to 1: said in the coat, or by its ground colour (round 27).
export const inkOf = s => { if (s.ink != null) return s.ink; const m = /^#(..)(..)(..)$/.exec(s.base ?? ''); if (!m) return 0; const l = [1, 2, 3].reduce((n, i) => n + [0, 0.2126, 0.7152, 0.0722][i] * (parseInt(m[i], 16) / 255) ** 2.2, 0), k = Math.min(1, Math.max(0, (0.09 - l) / 0.055)); return k * k * (3 - 2 * k); };
export function finishSkin(skin, scheme, P = null) { if (skin.userData) skin.userData.inkOf = inkOf(scheme); skin.roughness = scheme.rough ?? 1; skin.metalness = scheme.metal ?? 1; skin.envMapIntensity = scheme.shine ?? 1; skin.userData?.coat?.value.set(...coatOf(scheme, P)); }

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

// The outside of a jet pipe (round 16): heat-resisting steel, not soot. From the ring aft the metal's own grey, then what the heat drew on it:
// straw, bronze, violet, blue; dull and dark only in the last hand's breadth before the lip, along the petals' edges and in thin streaks. The
// colours are the metal's true ones (the material multiplies them by 1). Across the sheet lie two petals (a real plate is half of it wide, as the
// shapes are cut); no gaps are painted, the shapes have real ones. Smooth cones take u 0.02 to 0.08 only, so nothing hard may stand there.
export function paintNozzle() {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), R = mulberry32(5), gr = g.createLinearGradient(0, 0, 0, H);
  for (const [t, col] of [[0, '#8f8b86'], [0.3, '#99958f'], [0.46, '#9d988f'], [0.57, '#9b907e'], [0.66, '#8d7a68'], [0.745, '#7a696a'], [0.82, '#6f717c'], [0.90, '#6d6d70'], [0.955, '#575250'], [1, '#383330']]) gr.addColorStop(t, col);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // no two plates came to the same heat: each its own drift of the bands, up or down, and clouds of them that end nowhere
  for (let i = 0; i < 46; i++) {
    const hot = R(), y = H * (0.36 + 0.6 * hot), w = 26 + R() * 90, h = 14 + R() * 34, x = R() * W;
    g.globalAlpha = 0.07 + R() * 0.15;
    for (const o of [0, W, -W]) if (x + o > -w && x + o < W + w) g.drawImage(sprite('stain', hot < 0.3 ? '176,158,112' : hot < 0.55 ? (i % 2 ? '142,96,58' : '170,140,92') : hot < 0.8 ? (i % 3 ? '92,86,120' : '122,84,72') : (i % 2 ? '70,82,108' : '40,37,36')), x + o - w, y - h, w * 2, h * 2);
  }
  g.globalAlpha = 1;
  // drawn along by the gas: fine scratches, bright and dark, and a few thin streaks of soot from the lip forward
  for (let i = 0; i < 90; i++) { const x = R() * W, y = H * (0.02 + R() * 0.8), l = 10 + R() * 60; g.fillStyle = i % 3 ? `rgba(24,21,20,${(0.05 + R() * 0.12).toFixed(3)})` : `rgba(226,216,200,${(0.04 + R() * 0.09).toFixed(3)})`; g.fillRect(x, y, 0.8 + R() * 1.6, l); }
  for (let i = 0; i < 26; i++) { const x = R() * W, l = H * (0.08 + 0.3 * R() * R()), w = 2 + R() * 6; g.save(); g.translate(x, H); g.scale(1, -1); g.globalAlpha = 0.3 + 0.3 * R(); g.drawImage(sprite('run' + (i % 4), '20,18,17'), -w, 0, w * 2, l); g.restore(); }
  g.globalAlpha = 1;
  for (const x of [0, W / 2]) {
    // the plate's two edges: rubbed bright, and a shadow of grease beside them; a stiffener pressed down its middle
    g.fillStyle = 'rgba(16,14,13,0.5)'; g.fillRect(x, H * 0.4, 6, H); g.fillRect(x + W / 2 - 6, H * 0.4, 6, H);
    g.fillStyle = 'rgba(222,210,190,0.2)'; g.fillRect(x + 7, H * 0.44, 2, H * 0.5); g.fillRect(x + W / 2 - 10, H * 0.44, 2, H * 0.5);
    g.fillStyle = 'rgba(20,18,17,0.24)'; g.fillRect(x + 112, H * 0.48, 3, H * 0.44); g.fillRect(x + 141, H * 0.48, 3, H * 0.44); g.fillStyle = 'rgba(230,220,204,0.12)'; g.fillRect(x + 115, H * 0.48, 26, H * 0.44);
    for (let i = 0; i < 4; i++) for (const q of [40, 76, 180, 216]) { g.fillStyle = 'rgba(22,19,18,0.55)'; g.fillRect(x + q, H * (0.475 + i * 0.022), 3, 3); }      // (rivets at the hinge)
  }
  // the ring ahead of the petals: a weld round it, spots of rust, and the dark joint the petals hinge on
  g.fillStyle = 'rgba(30,27,25,0.35)'; g.fillRect(0, H * 0.13, W, 2); g.fillStyle = 'rgba(226,214,190,0.22)'; g.fillRect(0, H * 0.13 + 3, W, 2);
  g.fillStyle = 'rgba(14,12,11,0.6)'; g.fillRect(0, H * 0.445, W, 5); g.fillRect(0, 0, W, 4);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4;
  return t;
}
