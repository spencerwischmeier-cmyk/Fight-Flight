// Where he flew: the debrief's second side, "Flight path". While a mission is flown a point is kept every second and a half, and where each enemy went down; on the
// debrief the islands from above, the line drawing itself across them, and the marks coming up as it reaches them. menus.js fetches this behind the title.
import { game, on } from './game.js';
import { WORLD } from './island-shape.js';
import { areaOf } from './areas/areas.js';

const num = n => Math.round(n).toLocaleString('en-US'), MANY = 720, EVERY = 1.5;
// One flight's track. Pure but for what it is told (tools/menupagestest.node.mjs).
export class Track {
  constructor() { this.x = new Float64Array(MANY); this.z = new Float64Array(MANY); this.clear(); }
  clear() { this.n = 0; this.marks = []; this.wait = 0; this.every = EVERY; this.far = this.high = this.fast = 0; this.px = this.pz = NaN; this.ox = this.oz = 0; }
  // (the world repeats: a jump of half of it is the edge crossed, and the line goes on)
  step(dt, x, y, z, speed = 0) {
    if (Number.isNaN(this.px)) { this.px = x; this.pz = z; }
    const h = WORLD / 2; if (x - this.px > h) this.ox -= WORLD; else if (this.px - x > h) this.ox += WORLD; if (z - this.pz > h) this.oz -= WORLD; else if (this.pz - z > h) this.oz += WORLD;
    this.px = x; this.pz = z; if (y > this.high) this.high = y; if (speed > this.fast) this.fast = speed; this.far += speed * dt;
    if ((this.wait -= dt) > 0) return; this.wait = this.every;
    // (full: every other point goes, and from here on half as many come)
    if (this.n === MANY) { for (let i = 0; i < MANY / 2; i++) { this.x[i] = this.x[i * 2]; this.z[i] = this.z[i * 2]; } this.n = MANY / 2; for (const m of this.marks) m.at >>= 1; this.every *= 2; }
    this.x[this.n] = x + this.ox; this.z[this.n] = z + this.oz; this.n++;
  }
  mark(kind, x, z) { if (this.marks.length < 80) this.marks.push({ kind, x: near(x + this.ox, this.px + this.ox), z: near(z + this.oz, this.pz + this.oz), at: Math.max(0, this.n - 1) }); }
  // The piece of the world that holds it all, in the shape of the picture: { x, z (its corner), size (metres across), k (pixels to a metre) }.
  frame(w, h, least = 9000) {
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; const take = (x, z) => { if (x < a) a = x; if (x > b) b = x; if (z < c) c = z; if (z > d) d = z; };
    for (let i = 0; i < this.n; i++) take(this.x[i], this.z[i]); for (const m of this.marks) take(m.x, m.z); if (!(b >= a)) { a = b = c = d = 0; }
    const across = Math.max(least, (b - a) * 1.16, (d - c) * 1.16 * w / h); return { x: (a + b - across) / 2, z: (c + d - across * h / w) / 2, size: across, k: w / across };
  }
}
const near = (v, to) => v - Math.round((v - to) / WORLD) * WORLD;

// The islands from above as a chart shows them: ground shaded by a light from the north-west, a line round it, a contour every `step` metres, the shallows a little lighter than
// the deep. `up(i, j)`: the height at that picture point (0 is the sea); `m`: metres from one point to the next. Fills `out` (RGBA), a few rows at a time: whoever runs it says how many a frame. Pure.
export function* relief(out, W, H, up, m, step = 150) {
  const w = W + 2, h = new Float32Array(w * (H + 2)), wet = new Float32Array(W * H), R = Math.max(2, Math.round(W / 70));
  for (let j = 0, k = 0; j < H + 2; j++) { for (let i = 0; i < w; i++) h[k++] = up(i - 1, j - 1); if (j % 4 === 3) yield; }
  // (how near the land is: two sweeps of a running mean, along and across)
  for (let j = 0; j < H; j++) for (let i = 0, n = 0; i < W + R; i++) { if (i < W) n += h[(j + 1) * w + i + 1] > 0; if (i > R * 2) n -= h[(j + 1) * w + i - R * 2] > 0; if (i >= R) wet[j * W + i - R] = n / (R * 2 + 1); }
  const col = new Float32Array(H); for (let i = 0; i < W; i++) { let n = 0; for (let j = 0; j < H; j++) col[j] = wet[j * W + i]; for (let j = 0; j < H + R; j++) { if (j < H) n += col[j]; if (j > R * 2) n -= col[j - R * 2 - 1]; if (j >= R) wet[(j - R) * W + i] = n / (R * 2 + 1); } }
  for (let j = 0, q = 0; j < H; j++) { if (j % 24 === 0) yield; for (let i = 0; i < W; i++, q += 4) {
    const k = (j + 1) * w + i + 1, y = h[k];
    if (y <= 0) { const s = Math.min(1, wet[j * W + i] * 2.2); out[q] = 9 + 17 * s; out[q + 1] = 15 + 38 * s; out[q + 2] = 23 + 45 * s; out[q + 3] = 225; continue; }
    const gx = (h[k + 1] - h[k - 1]) / (2 * m) * 1.8, gz = (h[k + w] - h[k - w]) / (2 * m) * 1.8, lit = (gx * 0.62 + gz * 0.62 + 0.5) / Math.sqrt(gx * gx + gz * gz + 1), t = Math.min(1, y / 700);
    let v = 0.42 + 1.15 * Math.max(0, lit); if (Math.floor(y / step) !== Math.floor(h[k + 1] / step) || Math.floor(y / step) !== Math.floor(h[k + w] / step)) v *= 0.8;
    const edge = !(h[k - 1] > 0 && h[k + 1] > 0 && h[k - w] > 0 && h[k + w] > 0) ? 1 : 0;
    out[q] = edge ? 206 : (74 + 66 * t) * v; out[q + 1] = edge ? 192 : (74 + 52 * t) * v; out[q + 2] = edge ? 160 : (58 + 46 * t) * v; out[q + 3] = 255;
  } }
}
// A picture of the ground made behind whatever moves, some four milliseconds a frame; `done(canvas)` when it is there. Returns what calls it off.
function chartOf(W, H, x, z, m, step, done, up = game.scenery?.heightAt) {
  if (!up || !(W > 0 && H > 0)) return () => {};
  const c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d'), im = k.createImageData(W, H), job = relief(im.data, W, H, (i, j) => up(x + (i + 0.5) * m, z + (j + 0.5) * m), m, step); let off = false;
  const go = () => { if (off) return; const t0 = performance.now(); do if (job.next().done) { k.putImageData(im, 0, 0); done(c); return; } while (performance.now() - t0 < 4); requestAnimationFrame(go); }; go();
  return () => { off = true; };
}

export function installPath({ still = () => true } = {}) {
  const track = new Track(); let cv = document.getElementById('db-chart'), words = document.getElementById('db-flown'), sheet = document.getElementById('mission-debrief'), on_ = false, land = null, go = 0, last = 0, quit = () => {};
  on('begin', o => { on_ = (o?.mode ?? 'free') === 'mission' || (o?.mode ?? 'free') === 'free'; if (on_) track.clear(); land = null; });
  on('tick', dt => { const f = on_ && game.flight; if (f?.pos) track.step(dt, f.pos.x, f.pos.y, f.pos.z, f.speed); });
  on('kill', (left, how, e) => { if (on_ && e?.pos) track.mark(e.site ? 'site' : e.ship ? 'ship' : 'jet', e.pos.x, e.pos.z); });
  on('down', () => { const f = on_ && game.flight; if (f?.pos) track.mark('lost', f.pos.x, f.pos.z); });
  on('mission:end', () => { on_ = false; }); on('end', () => { on_ = false; });
  // (the ground has come after the line had been drawn: it comes up under it)
  function shown() { if (cv.offsetParent === null || last < 1) return; const mine = go, up = () => { if (mine !== go || cv.offsetParent === null) return; draw(1); if (performance.now() - land.at < 320) requestAnimationFrame(up); }; up(); }
  function draw(part) {
    last = part;    const box = cv.getBoundingClientRect(), dpr = Math.min(2, globalThis.devicePixelRatio || 1), w = Math.round(box.width), h = Math.round(box.height); if (!(w > 40 && h > 40)) return;
    if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; land = null; }
    const c = cv.getContext('2d'), F = track.frame(w, h); if (!land) { quit(); land = { F, im: null }; const mine = land; quit = chartOf(Math.ceil(w), Math.ceil(h), F.x, F.z, 1 / F.k, F.size > 40000 ? 400 : 150, im => { mine.im = im; mine.at = performance.now(); if (land === mine) shown(); }); }
    const X = x => (x - F.x) * F.k, Y = z => (z - F.z) * F.k, end = Math.max(1, Math.floor((track.n - 1) * part));
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(9,15,23,.86)'; c.fillRect(0, 0, w, h); if (land.im) { c.globalAlpha = still() ? 1 : Math.min(1, (performance.now() - land.at) / 300); c.drawImage(land.im, 0, 0); c.globalAlpha = 1; }
    // a line every five nautical miles
    const mile = 9260; c.strokeStyle = 'rgba(246,236,218,.12)'; c.lineWidth = 1; c.beginPath(); for (let x = Math.ceil(F.x / mile) * mile; X(x) < w; x += mile) { c.moveTo(X(x), 0); c.lineTo(X(x), h); } for (let z = Math.ceil(F.z / mile) * mile; Y(z) < h; z += mile) { c.moveTo(0, Y(z)); c.lineTo(w, Y(z)); } c.stroke();
    if (track.n > 1) {
      c.lineJoin = c.lineCap = 'round'; const line = () => { c.beginPath(); c.moveTo(X(track.x[0]), Y(track.z[0])); for (let i = 1; i <= end; i++) c.lineTo(X(track.x[i]), Y(track.z[i])); c.stroke(); };
      c.strokeStyle = 'rgba(5,8,12,.7)'; c.lineWidth = 4.5; line(); c.strokeStyle = '#ffb45e'; c.lineWidth = 1.8; line();
      c.fillStyle = '#f6ecda'; c.beginPath(); c.arc(X(track.x[0]), Y(track.z[0]), 3.4, 0, 7); c.fill();
      const i = Math.max(1, end), a = Math.atan2(track.z[i] - track.z[i - 1], track.x[i] - track.x[i - 1]); c.save(); c.translate(X(track.x[i]), Y(track.z[i])); c.rotate(a); c.fillStyle = '#ffd9a3'; c.beginPath(); c.moveTo(8, 0); c.lineTo(-5, 5); c.lineTo(-2, 0); c.lineTo(-5, -5); c.fill(); c.restore();
    }
    for (const m of track.marks) if (m.at <= end) { const x = X(m.x), y = Y(m.z), r = 4.2; c.lineWidth = 1.8; c.strokeStyle = m.kind === 'lost' ? '#ff5c4d' : '#f6ecda'; c.beginPath(); if (m.kind === 'jet' || m.kind === 'lost') { c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); } else if (m.kind === 'ship') { c.moveTo(x - 5, y); c.lineTo(x, y - 3.4); c.lineTo(x + 5, y); c.lineTo(x, y + 3.4); c.closePath(); } else c.rect(x - 3.6, y - 3.6, 7.2, 7.2); c.stroke(); }
  }
  // (on the debrief, or on the page at the end of a free flight: its canvas, its line of words, and the page)
  function show(canvas = document.getElementById('db-chart'), line = document.getElementById('db-flown'), on = document.getElementById('mission-debrief')) {
    if (cv !== canvas) { cv = canvas; land = null; } words = line; sheet = on;
    const mine = ++go, t0 = performance.now(); last = 0; const ms = Math.min(2600, 700 + track.n * 9);
    if (words) words.textContent = track.n > 1 ? `${num(track.far / 1852)} nautical miles flown, highest ${num(track.high * 3.281)} ft, fastest ${num(track.fast * 1.944)} kt` : 'Nothing was kept of this flight.';
    if (document.body.classList.contains('holo')) return;          // (the hologram table tells it)
    // (where the table may take the flight up it is given two frames to do so, before the flat ground is worked out for nothing)
    const step = () => { if (mine !== go || sheet.hidden || cv.offsetParent === null || document.body.classList.contains('holo')) return; const f = still() ? 1 : Math.min(1, (performance.now() - t0) / ms); draw(f * f * (3 - 2 * f)); if (f < 1) requestAnimationFrame(step); };
    if (game.table?.reviews && cv.id === 'db-chart') requestAnimationFrame(() => requestAnimationFrame(step)); else step();
  }
  // (once the page has settled into its new shape: its cards may find other room, and the picture with them)
  let turned = 0; globalThis.addEventListener?.('resize', () => { clearTimeout(turned); turned = setTimeout(() => { if (cv?.offsetParent && !sheet.hidden && !document.body.classList.contains('holo')) { go++; draw(1); } }, 90); });
  // the whole world, small, for the list of missions: made once, behind the menu; `then` is told when it is there
  // (`id`: of a country of its own instead, from edge to edge, asked of its plain numbers before it is made: its shape first, a little a frame)
  const lands = new Map();
  function country(id, then) {
    let it = lands.get(id); if (it) { it.tell = then ?? it.tell; return it.map; } const L = areaOf(id); if (!L) return null; lands.set(id, it = { map: null, tell: then }); const A = L.area, S = A.shape;
    const draw_ = () => chartOf(256, 256, WORLD / 2 - A.size / 2, WORLD / 2 - A.size / 2, A.size / 256, 200, c => { it.map = c; it.tell?.(); }, L.heightAt);
    const go = () => { if (S?.making && !S.ready && !L.heights.whole) { const t0 = performance.now(), job = S.making(); do if (job.next().done) { requestAnimationFrame(draw_); return; } while (performance.now() - t0 < 4); requestAnimationFrame(go); } else draw_(); }; go(); return null;
  }
  let world = null, asked = false, tell = null;
  function whole(then, id = null) { if (id && areaOf(id)) return country(id, then); if (world) return world; tell = then ?? tell; if (!asked) { asked = true; chartOf(256, 256, 0, 0, WORLD / 256, 400, c => { world = c; tell?.(); }); } return null; }
  return { track, show, whole, get any() { return track.n > 8; } };
}
