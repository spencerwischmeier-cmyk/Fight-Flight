// Where he flew: the debrief's second side, "Flight path". While a mission is flown a point is kept every second and a half, and where each enemy went down; on the
// debrief the islands from above, the line drawing itself across them, and the marks coming up as it reaches them. menus.js fetches this behind the title.
import { game, on } from './game.js';
import { WORLD } from './island-shape.js';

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

export function installPath({ still = () => true } = {}) {
  const track = new Track(), cv = document.getElementById('db-chart'), words = document.getElementById('db-flown'), sheet = document.getElementById('mission-debrief'); let on_ = false, land = null, go = 0;
  on('begin', o => { on_ = o?.mode === 'mission'; if (on_) track.clear(); land = null; });
  on('tick', dt => { const f = on_ && game.flight; if (f?.pos) track.step(dt, f.pos.x, f.pos.y, f.pos.z, f.speed); });
  on('kill', (left, how, e) => { if (on_ && e?.pos) track.mark(e.site ? 'site' : e.ship ? 'ship' : 'jet', e.pos.x, e.pos.z); });
  on('down', () => { const f = on_ && game.flight; if (f?.pos) track.mark('lost', f.pos.x, f.pos.z); });
  on('mission:end', () => { on_ = false; });
  // the ground, once a flight: light by its height, and a pale edge where it meets the sea
  function ground(w, h, F) {
    const c = document.createElement('canvas'), s = 2, W = c.width = Math.ceil(w / s), H = c.height = Math.ceil(h / s), k = c.getContext('2d'), im = k.createImageData(W, H), up = game.scenery?.heightAt; if (!up) return null;
    for (let j = 0, q = 0; j < H; j++) for (let i = 0; i < W; i++, q += 4) { const y = up(F.x + (i + 0.5) * s / F.k, F.z + (j + 0.5) * s / F.k); if (y <= 0) continue; const v = y < 14 ? 190 : 84 + Math.min(110, y * 0.17); im.data[q] = v; im.data[q + 1] = v * 0.95; im.data[q + 2] = v * 0.86; im.data[q + 3] = Math.min(235, 60 + y * 30); }
    k.putImageData(im, 0, 0); return c;
  }
  function draw(part) {
    const box = cv.getBoundingClientRect(), dpr = Math.min(2, globalThis.devicePixelRatio || 1), w = Math.round(box.width), h = Math.round(box.height); if (!(w > 40 && h > 40)) return;
    if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; land = null; }
    const c = cv.getContext('2d'), F = track.frame(w, h); land ??= { F, im: ground(w, h, F) };
    const X = x => (x - F.x) * F.k, Y = z => (z - F.z) * F.k, end = Math.max(1, Math.floor((track.n - 1) * part));
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(9,15,23,.86)'; c.fillRect(0, 0, w, h); if (land.im) { c.imageSmoothingEnabled = true; c.drawImage(land.im, 0, 0, land.im.width * 2, land.im.height * 2); }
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
  function show() {
    const mine = ++go, t0 = performance.now(), ms = Math.min(2600, 700 + track.n * 9);
    if (words) words.textContent = track.n > 1 ? `${num(track.far / 1852)} nautical miles flown, highest ${num(track.high * 3.281)} ft, fastest ${num(track.fast * 1.944)} kt` : 'Nothing was kept of this flight.';
    if (document.body.classList.contains('holo')) return;          // (the hologram table tells it)
    if (still()) { draw(1); return; }
    const step = () => { if (mine !== go || sheet.hidden || cv.offsetParent === null) return; const f = Math.min(1, (performance.now() - t0) / ms); draw(f * f * (3 - 2 * f)); if (f < 1) requestAnimationFrame(step); }; step();
  }
  globalThis.addEventListener?.('resize', () => { if (cv?.offsetParent && !sheet.hidden) { go++; draw(1); } });
  return { track, show, get any() { return track.n > 8; } };
}
