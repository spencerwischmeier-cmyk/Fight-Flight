// Kill marks: a neat row of small painted signs on the left of the body, along the lower edge of the canopy. One for each
// rival beaten (the sign from his own aircraft), one for each big ship and each gunship brought down, one dart for each ten aircraft brought down and
// one ember for each hundred. All from the pilot's record (game.progress), so nothing new is saved.
//
// It is a strip of paint of its own laid on the skin (about 200 triangles, a sheet of 1024 by 128), not part of the coat:
// on the coat's sheet a mark would be ten pixels tall, and the plain grey would need a sheet of its own (22 MB). It costs a
// draw call only while a mark is big enough to be read (`near`): never from the chase view. It is made again only on the
// title and in the hangar (`refresh`, called by jet.js there), never in flight.
import * as THREE from 'three';
import { drawBadge, luma } from './paint-patterns.js';
import { RIVAL_PAINTS } from './rival-paints.js';
import { sidePlan } from './paint-marks.js';

// the missions whose end is a ship too big to miss, and her sign
export const BIG = { nightwharf: 'ship', ironwake: 'ship', 'long-arms': 'boat' };
const BIGS = Object.keys(BIG);
export const RIVALS = RIVAL_PAINTS.map(p => p.id);
const cleared = (r, id) => (r?.missions?.[id]?.cleared ?? 0) > 0;
export const bigsOf = r => Math.min(6, r?.stats?.gunships ?? 0);      // (the gunships: heavy four-engined ones)
export const tensOf = r => Math.floor(((r?.stats?.missileKills ?? 0) + (r?.stats?.gunKills ?? 0)) / 10);

// What the row says, as a list of signs: badges first, then ships, hundreds and tens. The same record gives the same row.
export const MOST = 34;                                    // two rows of seventeen
export function tallyOf(r) {
  const out = [], tens = tensOf(r);
  for (const p of RIVAL_PAINTS) if (cleared(r, p.id)) out.push('badge:' + (p.badge && p.badge !== 'none' ? p.badge : p.number));
  for (const id of BIGS) if (cleared(r, id)) out.push(BIG[id]);
  for (let i = 0; i < bigsOf(r); i++) out.push('big');
  // (a very long war: embers for hundreds, and what no longer fits is left off from the small end)
  for (let i = 0; i < Math.floor(tens / 10); i++) out.push('ember');
  for (let i = 0; i < tens % 10; i++) out.push('dart');
  return out.slice(0, MOST);
}
// one number that changes when the row does (asked every frame on the title, so no lists and no strings)
export function tallyKey(r) {
  let k = tensOf(r) * 8192 + bigsOf(r) * 1024;
  for (let i = 0; i < RIVALS.length; i++) if (cleared(r, RIVALS[i])) k += 1 << i;
  for (let i = 0; i < BIGS.length; i++) if (cleared(r, BIGS[i])) k += 64 << i;
  return k;
}

// ---- the strip of skin it lies on
export const HIGH = 0.17, GAP = 0.05, ROWS = 2;            // a row's height and what is left bare above it, in metres
const PITCH = 0.17;                                        // from one sign to the next
// Walks from the canopy's lower edge out and down over the skin at `n` places along the cockpit, and lays a net there.
// Gives { geo, long } (`long`: metres along the body), or null where a shape has no room for it.
const strips = new WeakMap();
export function stripFor(model) { stripWork(model, 1e9); return strips.get(model); }
// A little of it, `ms` thousandths of a second: true once it is known. (It was 40 ms in one go, in the frame in which the first flight with a kill was won.)
const underWay = new WeakMap();
export function stripWork(model, ms) {
  if (strips.has(model)) return true;
  let it = underWay.get(model); if (!it) underWay.set(model, it = makeStrip(model));
  try { const t = performance.now(); let r; do r = it.next(); while (!r.done && performance.now() - t < ms); if (!r.done) return false; strips.set(model, r.value); } catch (e) { console.warn('No room for the kill marks:', e?.message ?? e); strips.set(model, null); }
  underWay.delete(model); return true;
}
function* makeStrip(model) {
  const glass = model?.parts?.canopy, skin = model?.parts?.skin;
  if (!glass?.attributes?.position || !skin?.attributes?.position) return null;
  const each = function* (g, fn) { const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count; for (let i = 0; i + 2 < n; i += 3) { fn(p, ix ? ix.getX(i) : i, ix ? ix.getX(i + 1) : i + 1, ix ? ix.getX(i + 2) : i + 2); if (i % 1800 === 1797) yield; } };
  glass.computeBoundingBox(); const B = glass.boundingBox, z0 = B.min.z, z1 = B.max.z;
  const own = model.paint?.tally;            // (a shape may name a place of its own: { from, to, at(z) => [x, y] on the skin, left }: the HD-90, whose panes are too short)
  let from = own?.from ?? z0 + (z1 - z0) * 0.22, to = own?.to ?? z0 + (z1 - z0) * 0.92;
  // (the number on the flank may stand beside the glass, `sidePlan`: the row keeps clear of it)
  const num = sidePlan(model), nk = model.paint?.k ?? 1; if (num) { const a = (num.z - num.d) / nk - 0.05, b = (num.z + num.d) / nk + 0.05; if (a < to && b > from) { if (from + to > a + b) from = b; else to = a; } }
  const N = 26, M = 7, wide = GAP + HIGH * ROWS, net = [], pitch = (to - from) / N;
  // what a cut across the shape at each of the N + 1 places gives, on the left side: a list of short lines [x, y] to [x, y]
  const cuts = function* (g) { const out = Array.from({ length: N + 1 }, () => []), t = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    yield* each(g, (p, ...n) => {
      const za = p.getZ(n[0]), zb = p.getZ(n[1]), zc = p.getZ(n[2]), i0 = Math.max(0, Math.ceil((Math.min(za, zb, zc) - from) / pitch)), i1 = Math.min(N, Math.floor((Math.max(za, zb, zc) - from) / pitch));
      if (i0 > i1) return;
      n.forEach((v, k) => { t[k][0] = p.getX(v); t[k][1] = p.getY(v); t[k][2] = p.getZ(v); });
      if (Math.min(t[0][0], t[1][0], t[2][0]) > 0.02 || Math.max(t[0][0], t[1][0], t[2][0]) < -2) return;
      for (let i = i0; i <= i1; i++) { const z = from + pitch * i, q = [];
        for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if ((a[2] <= z) !== (b[2] <= z)) { const f = (z - a[2]) / (b[2] - a[2]); q.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } }
        if (q.length === 2) out[i].push(q); }
    });
    return out; };
  const G = yield* cuts(glass), S = yield* cuts(skin);
  const nearest = (segs, x, y) => { let best = null, d = 1e9;
    for (const [a, b] of segs) { const ux = b[0] - a[0], uy = b[1] - a[1], l = ux * ux + uy * uy, t = l > 1e-12 ? Math.min(1, Math.max(0, ((x - a[0]) * ux + (y - a[1]) * uy) / l)) : 0, px = a[0] + ux * t, py = a[1] + uy * t, e = (px - x) ** 2 + (py - y) ** 2; if (e < d) { d = e; best = [px, py]; } }
    return best && [best, Math.sqrt(d)]; };
  for (let i = 0; i <= N; i++) {
    yield; const z = from + pitch * i, g = G[i].flat(), segs = S[i];
    if (!(own || g.length) || !segs.length) return null;
    const edge = own ? own.at(z) : g.reduce((a, b) => (b[0] < a[0] - 1e-6 ? b : a)), row = [];
    let at = nearest(segs, edge[0], edge[1])[0], dir = [-0.75, -0.66], gone = 0;
    const step = 0.02, stops = Array.from({ length: M + 1 }, (_, j) => GAP + (wide - GAP) * j / M);
    // (first out from under the glass, then the net's own corners at even lengths along the skin)
    for (let n = 0; n < 90 && row.length <= M; n++) {
      const [p, off] = nearest(segs, at[0] + dir[0] * step, at[1] + dir[1] * step), dx = p[0] - at[0], dy = p[1] - at[1], l = Math.hypot(dx, dy);
      if (l < step * 0.2 || off > 0.05) return null;            // (the skin ends here)
      dir = [dir[0] * 0.5 + dx / l * 0.5, dir[1] * 0.5 + dy / l * 0.5]; const k = Math.hypot(...dir); dir = [dir[0] / k, dir[1] / k];
      at = p; gone += l;
      while (row.length <= M && gone >= stops[row.length] - 1e-6) row.push([at[0] + dir[1] * 0.005, at[1] - dir[0] * 0.005, z, dir[0], dir[1]]);
    }
    if (row.length <= M) return null;
    net.push(row);
  }
  const pos = [], nor = [], uv = [], idx = [];
  net.forEach((row, i) => row.forEach((p, j) => { pos.push(p[0], p[1], p[2]); nor.push(p[4], -p[3], 0); uv.push(i / N, j / M); }));      // (seen from the left the nose is on the left; the first row lies along the glass)
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  return { geo, long: to - from, net };
}

// ---- the signs
// One row if they fit in one; else the badges and ships in the first and the hundreds and tens in the second.
export function rowsOf(signs, room) {
  if (signs.length <= room) return [signs];
  const many = signs.findIndex(s => s === 'ember' || s === 'dart'), cut = many > 0 && many <= room ? many : room;
  return [signs.slice(0, cut), signs.slice(cut, cut + room)];
}
const dice = n => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
const W = 1024, H = 128;
export function drawTally(g, signs, long, col) {
  g.clearRect(0, 0, W, H);
  const px = W / long, py = H / (HIGH * ROWS), room = Math.max(1, Math.floor(long / PITCH));
  g.fillStyle = g.strokeStyle = col;
  rowsOf(signs, room).forEach((list, row) => list.forEach((s, i) => {
    const x = (i + 0.5) * PITCH, y = (row + 0.5) * HIGH, r = 0.058;
    g.save(); g.setTransform(px, 0, 0, py, x * px, y * py); g.fillStyle = g.strokeStyle = col;
    if (s === 'dart') { g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.68, r * 0.82); g.lineTo(0, r * 0.42); g.lineTo(-r * 0.68, r * 0.82); g.closePath(); g.fill(); }
    else if (s === 'ember') drawBadge(g, 'flame', 0, 0, r * 1.1, col);
    else if (s === 'ship') { const b = q => { g.beginPath(); for (let k = 0; k < q.length; k += 2) (k ? g.lineTo : g.moveTo).call(g, q[k] * r * 1.35, q[k + 1] * r * 1.35); g.closePath(); g.fill(); };
      b([-1, 0.16, 1, 0.16, 0.76, 0.62, -0.78, 0.62]); b([-0.4, 0.06, -0.4, -0.22, 0.34, -0.22, 0.34, 0.06]); b([-0.12, -0.3, -0.06, -0.78, 0.06, -0.78, 0.1, -0.3]); b([-0.86, 0.06, -0.86, -0.1, -0.56, -0.1, -0.56, 0.06]); }
    else if (s === 'boat') { const b = q => { g.beginPath(); for (let k = 0; k < q.length; k += 2) (k ? g.lineTo : g.moveTo).call(g, q[k] * r * 1.35, q[k + 1] * r * 1.35); g.closePath(); g.fill(); };      // (a submarine from the side)
      b([-1, 0.24, -0.88, 0.1, 0.78, 0.1, 1, 0.3, 0.82, 0.5, -0.86, 0.5]); b([-0.3, 0.04, -0.24, -0.34, 0.14, -0.34, 0.2, 0.04]); b([-0.1, -0.4, -0.1, -0.7, 0, -0.7, 0, -0.4]); }
    else if (s === 'big') { const b = q => { g.beginPath(); for (let k = 0; k < q.length; k += 2) (k ? g.lineTo : g.moveTo).call(g, q[k] * r * 1.3, q[k + 1] * r * 1.3); g.closePath(); g.fill(); };      // (a broad aircraft from above, nose to the left)
      b([-0.95, -0.12, -0.7, -0.17, 0.8, -0.1, 0.8, 0.1, -0.7, 0.17, -0.95, 0.12]); b([-0.36, -0.95, -0.12, -0.95, 0.12, 0, -0.12, 0.95, -0.36, 0.95, -0.42, 0]); b([0.62, -0.42, 0.8, -0.42, 0.86, 0, 0.8, 0.42, 0.62, 0.42]); }
    else { const id = s.slice(6); if (/^\d/.test(id)) { g.font = `700 ${r * 2.3}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(id, 0, 0.004, PITCH * 0.92); } else drawBadge(g, id, 0, 0, r * 1.18, col); }
    g.restore();
  }));
  // (stencilled by hand, and flown with since: a little of the paint is gone again)
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.75)';
  const R = dice(signs.length * 7 + 3); for (let i = 0; i < 420; i++) g.fillRect(R() * W, R() * H, 1 + R() * 5, 1 + R() * 2.5);
  g.restore();
}

// The strip on the aircraft. `material` is made by jet.js (its own handling of light and cloud); one of these a jet.
export class Tally {
  constructor(material) {
    this.key = -1; this.model = null; this.ink = null; this.shown = 0;
    this.material = material;
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.mesh.name = 'tally'; this.mesh.visible = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true;
  }
  // On the title and in the hangar, every frame: does nothing unless the record, the aircraft or the paint has changed.
  // (`ms`: how long it may think in this frame about where on this aircraft they go; the marks are there once it knows)
  refresh(record, model, scheme, ms = 1e9) {
    const key = tallyKey(record);
    if (key === this.key && model === this.model && scheme === this.scheme) return false;
    const signs = tallyOf(record); if (signs.length && !stripWork(model, ms)) { if (model !== this.model) this.shown = 0; return false; }
    this.key = key; this.model = model; this.scheme = scheme;
    const strip = signs.length ? stripFor(model) : null;
    this.shown = strip ? signs.length : 0;
    if (!strip) { this.mesh.visible = false; return true; }
    this.mesh.geometry = strip.geo;
    if (!this.canvas) {
      this.canvas = document.createElement('canvas'); this.canvas.width = W; this.canvas.height = H;
      const t = this.material.map = new THREE.CanvasTexture(this.canvas); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
    }
    drawTally(this.canvas.getContext('2d'), signs, strip.long, inkFor(scheme));
    this.material.map.needsUpdate = true;
    return true;
  }
  // `px`: how many pixels a metre is at the aircraft. With a sign under nine pixels there is nothing to read, and it is left
  // off (the chase view has about 40 a metre on a phone).
  near(px, inside) { const on = this.shown > 0 && !inside && px > 75; if (this.mesh.visible !== on) this.mesh.visible = on; }
}
// painted in white or in black, whichever the coat under it calls for
export const inkFor = scheme => (luma(scheme?.base ?? '#888d92') > 0.36 ? 'rgba(24,27,31,0.88)' : 'rgba(216,216,206,0.86)');
