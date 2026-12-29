// What a country's land is drawn from, worked out of its plain numbers (docs/AREAS.md): row by row, so that it can be done beside the game (making-worker.js, in as many threads as the phone has to spare) or, where
// there is none, a few rows a frame. Numbers in, numbers out: no page, no three.js.
//
//   lean     how the ground leans, east and south (two bytes a point, as the island's pictures have it: the root of the slope, 6 at most), 20 m apart
//   ground   how much of each of the country's first three grounds, sixteen steps each (the fourth is what is left), and hollow or back (0 a hollow, 15 the back of a ridge) in the last: two bytes a point
//   open     how much of the sky the ground there sees, every other point
//            A country that has more to tell of its ground (`tells(x, z, out)`: three numbers, 0 to 1) has four bytes there: the sky, and those. One with rivers or mist (`water`, `mist`) has: the sky, metres to the nearest shore (128: on it, over that: in the water), mist, white water; and in the lean of what is water, which way it runs
//   grows    how thickly each of the first four kinds of small things lies there (AREA.scatter), sixteen steps each, every other point
//   low, high, uneven      of every square of eight by eight steps (160 m): the lowest and the highest height in it, and by how much it is not even (from the sheet its four corners span; in the grid's own steps)
//   edge     by how many metres the ground clears the hills' shadow, or lies in it (128: just at its edge; an eighth of a metre a step): `shade`, for one place of the sun
import { Heights } from './heights.js';
export const LEAN_MOST = 6, EDGE_STEP = 1 / 8, FLOW = 0.06;      // (FLOW: a metre a second of running water is told as so steep a lean)
export const fourIn = A => (A.water || A.mist || A.tells ? 4 : 1);
const BESIDE = 26;                            // rows of land wanted on either side of those being worked on (how far `open` looks)

// Rows j0 to j1 (whole eights): heights, leans, grounds, and what is open to the sky. A generator, a stop for breath about every millisecond or two (how much of it is done, 0 to 1). `H`: a Heights whose own list is written into;
// `give`: the lists to write into, each beginning at row j0 (a worker's band) or null: the whole of them
export function* makeRows(H, j0, j1, out) {
  const { n, cell, half, step } = H, A = H.area, G = H.near, from = Math.max(0, j0 - BESIDE), kinds = (A.scatter ?? []).slice(0, 4), to = Math.min(n, j1 + BESIDE), all = (to - from) + (j1 - j0) * 0.8;
  for (let j = from; j < to; j++) { H.rows(j, j + 1); yield (j - from + 1) / all; }
  const per = step / (2 * cell), four = [0, 0, 0, 0], ground = A.ground, n2 = n >> 1, K = [2, 5, 11, 24], D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].map(([a, b]) => { const l = Math.hypot(a, b); return [a / l, b / l]; });
  // (the root of every lean there can be, asked eight million times: a list)
  const mostD = Math.ceil(LEAN_MOST / per) + 1, ROOT = new Uint8Array(mostD * 2 + 1); for (let i = -mostD; i <= mostD; i++) ROOT[i + mostD] = 128.5 + (i < 0 ? -127 : 127) * Math.min(1, Math.sqrt(Math.abs(i) * per / LEAN_MOST));
  const lean = d => ROOT[(d < -mostD ? -mostD : d > mostD ? mostD : d) + mostD];
  const reach = K.map(k => step / (k * cell)), dx = K.map(k => D.map(d => Math.round(d[0] * k))), dz = K.map(k => D.map(d => Math.round(d[1] * k)));
  // the grounds of a point. The country says so for every other one, east and south; one between two that are all but the same, and not steep, is as they are (the country's own words for a ground are the dearest thing here)
  const asked = (x, z, h, slope) => { four[0] = four[1] = four[2] = four[3] = 0; ground(x, z, h, slope, four); const k = 15 / (four[0] + four[1] + four[2] + four[3] || 1); return ((four[0] * k + 0.5) << 12) | ((four[1] * k + 0.5) << 8) | ((four[2] * k + 0.5) << 4); };
  const alike = (a, b) => { if ((a ^ b) < 16) return true; let d = (a >> 12) - (b >> 12); if (d > 1 || d < -1) return false; d = ((a >> 8) & 15) - ((b >> 8) & 15); if (d > 1 || d < -1) return false; d = ((a >> 4) & 15) - ((b >> 4) & 15); return d < 2 && d > -2; };
  const row = (j, odd) => {                              // (odd: the row over it and the one under it are done)
    const up = Math.max(j - 1, 0) * n, dn = Math.min(j + 1, n - 1) * n, at = j * n, z = j * cell - half, o0 = (j - j0) * n, a6 = Math.max(j - 4, 0) * n, b6 = Math.min(j + 4, n - 1) * n, Q = out.ground, T = out.lean;
    for (let turn = 0; turn < (odd ? 1 : 2); turn++) for (let i = turn; i < n; i += odd ? 1 : 2) {
      const l = i > 0 ? i - 1 : 0, r = i < n - 1 ? i + 1 : i, here = G[at + i], ex = G[at + r] - G[at + l], ez = G[dn + i] - G[up + i], o = o0 + i, slope = Math.sqrt(ex * ex + ez * ez) * per; T[o * 2] = lean(ex); T[o * 2 + 1] = lean(ez);
      const a = odd ? Q[o - n] : turn && i < n - 1 ? Q[o - 1] : 0, b = odd ? Q[o + n] : turn && i < n - 1 ? Q[o + 1] : 0xfff0;
      const g = slope < 0.3 && alike(a, b) ? ((i ^ j) & 2 ? a : b) & 0xfff0 : asked(i * cell - half, z, H.lo + here * step, slope);
      const i6 = i > 3 ? i - 4 : 0, i7 = i < n - 4 ? i + 4 : n - 1, back = 7.5 + (here - (G[at + i6] + G[at + i7] + G[a6 + i] + G[b6 + i]) / 4) * step * 0.42;      // (how far it stands over what lies eighty metres off)
      Q[o] = g | (back < 0 ? 0 : back > 15 ? 15 : back);
    }
  };
  const per4 = fourIn(A), water = A.water, mist = A.mist, W = { east: 0, south: 0, white: 0 };
  row(j0, false);
  for (let j = j0; j < j1; j++) {
    const up = Math.max(j - 1, 0) * n, dn = Math.min(j + 1, n - 1) * n, at = j * n, z = j * cell - half;
    if (!(j & 1)) { if (j + 2 < j1) row(j + 2, false); if (j + 1 < j1) row(j + 1, j + 2 < j1); }
    if (!(j & 1)) {
      const o2 = ((j >> 1) - (j0 >> 1)) * n2, m = n - 1;
      for (let i = 0; i < n; i += 2) {
        const h0 = G[at + i]; let sum = 0;
        for (let d = 0; d < 8; d++) {
          let most = 0;
          for (let q = 0; q < 4; q++) { let x = i + dx[q][d], y = j + dz[q][d]; x = x < 0 ? 0 : x > m ? m : x; y = y < from ? from : y >= to ? to - 1 : y; const t = (G[y * n + x] - h0) * reach[q]; if (t > most) most = t; }
          sum += 1 / (1 + most * most);
        }
        const p = (o2 + (i >> 1)) * per4; out.open[p] = sum * 31.875;
        if (A.tells) { const T3 = W.told ??= [0, 0, 0]; A.tells(i * cell - half, z, T3); out.open[p + 1] = 255 * T3[0]; out.open[p + 2] = 255 * T3[1]; out.open[p + 3] = 255 * T3[2]; }
        else if (per4 > 1) {
          const x = i * cell - half; let deep = -127; if (water) { W.white = W.east = W.south = 0; deep = water(x, z, W); }
          out.open[p + 1] = 128 + (deep < -127 ? -127 : deep > 127 ? 127 : deep); out.open[p + 2] = mist ? 255 * mist(x, z, H.lo + h0 * step) : 0; out.open[p + 3] = 255 * (W.white > 1 ? 1 : W.white);
          if (deep > 14) { const e = lean(Math.round(W.east * FLOW / per)), s = lean(Math.round(W.south * FLOW / per)); for (let v = 0; v < 2 && j + v < j1; v++) for (let u = 0; u < 2; u++) { const q = ((j + v - j0) * n + i + u) * 2; out.lean[q] = e; out.lean[q + 1] = s; } }
        }
        if (kinds.length) {
          const x = i * cell - half, a = i > 0 ? i - 1 : 0, b = i < m ? i + 1 : i, sx = (G[at + b] - G[at + a]) * per, sz = (G[dn + i] - G[up + i]) * per, slope = Math.sqrt(sx * sx + sz * sz), h = H.lo + h0 * step; let v = 0;
          for (let q = 0; q < kinds.length; q++) { const w = kinds[q].where(x, z, h, slope); v |= (w > 1 ? 15 : w > 0 ? w * 15 + 0.5 : 0) << (12 - 4 * q); } out.grows[o2 + (i >> 1)] = v;
        }
      }
    }
    if (!(j & 7)) {
      const o3 = ((j - j0) >> 3) * (n >> 3), last = n - 1;
      for (let i = 0; i < n; i += 8) {
        const e = i + 8 > last ? last : i + 8, f = j + 8 > last ? last : j + 8, A0 = G[at + i], B0 = G[at + e], C0 = G[f * n + i], D0 = G[f * n + e]; let lo = 65535, hi = 0, off = 0;
        for (let v = 0; v < 9; v++) { const r = Math.min(j + v, last) * n, t = v / 8, a = A0 + (C0 - A0) * t, b = (B0 + (D0 - B0) * t - a) / 8; for (let u = 0; u < 9; u++) { const h = G[r + (i + u > last ? last : i + u)]; if (h < lo) lo = h; if (h > hi) hi = h; const d = h - a - b * u; if (d > off) off = d; else if (-d > off) off = -d; } }
        out.low[o3 + (i >> 3)] = lo; out.high[o3 + (i >> 3)] = hi; out.uneven[o3 + (i >> 3)] = off;
      }
    }
    if (!(j & 1)) yield (to - from + (j - j0) * 0.8) / all;
  }
}
export const bandLists = (n, rows, four = 1) => ({ lean: new Uint8Array(n * rows * 2), ground: new Uint16Array(n * rows), open: new Uint8Array((n >> 1) * (rows >> 1) * four), grows: new Uint16Array((n >> 1) * (rows >> 1)), ...Object.fromEntries(['low', 'high', 'uneven'].map(k => [k, new Uint16Array((n >> 3) * (rows >> 3))])) });

// The hills' shadows under one sun: x, z the way to it (a unit vector), tan how steeply it stands. A row at a time from the sun's side: every point has the height the shadow reaches there, from the row
// before it, so it costs the same however long the shadows are. A generator; `edge`: a byte a point.
export function* shadeRows(H, x, z, tan, edge) {
  const { n, cell, step } = H, G = H.near, along = Math.abs(z) >= Math.abs(x), main = along ? z : x, side = (along ? x : z) / Math.abs(main), drop = tan * cell * Math.hypot(1, side) / step, one = step / EDGE_STEP, M = n - 1;
  let was = new Float32Array(n), now = new Float32Array(n); was.fill(-1e9);      // (the height of the shadow over each point of the last row, in the grid's own steps)
  const a = along ? 1 : n, b = along ? n : 1, first = main > 0 ? n - 1 : 0, way = main > 0 ? -1 : 1, low = (0 - H.lo) / step, put = Math.floor(side), t = side - put;
  for (let q = 0; q < n; q++) {
    const row = (first + way * q) * b;
    for (let i = 0; i < n; i++) {
      // (upstream: the row before, `side` points along)
      let u = i + put, v = u + 1; u = u < 0 ? 0 : u > M ? M : u; v = v < 0 ? 0 : v > M ? M : v;
      const s = was[u] + (was[v] - was[u]) * t - drop, o = row + i * a, h = G[o] > low ? G[o] : low, e = 128 + (h - s) * one; now[i] = s > h ? s : h;
      edge[o] = e < 0 ? 0 : e > 255 ? 255 : e;
    }
    const w = was; was = now; now = w;
    if (q % 8 === 7) yield q / n;
  }
}

// All of it here and now, a few rows a frame (no thread to give it to)
export function* makeHere(H) {
  const L = bandLists(H.n, H.n, fourIn(H.area)); yield 0.01; yield* H.rimSteps(); yield 0.05;
  yield* makeRows(H, 0, H.n, L); H.whole = true; return [{ j0: 0, j1: H.n, ...L }];
}

// ...or in threads of their own. A generator again, that stops with a promise while it waits and ends with the same lists, a band for each thread; null if there are no threads, or one of them failed. `job.stop()` ends them early
const threads = () => { const c = globalThis.navigator?.hardwareConcurrency ?? 2; return c > 5 ? 3 : 2; };
export function* makeAside(H, job) {
  if (typeof Worker === 'undefined' || typeof document === 'undefined') return null;
  const { n } = H, many = threads(), list = [], bands = [], part = new Array(many).fill(0), J = globalThis.__joined, own = J?.at?.['areas/making-worker.js']; if (J && !own) return null;      // (the joined game has it as one plain script, tools/join.mjs)
  let wrong = null, tell = () => {}; const stop = job.stop = () => { for (const w of list) w.terminate(); }, fail = m => { wrong ??= new Error(m); stop(); tell(); };
  for (let k = 0; k < many; k++) {
    const j0 = Math.round(n * k / many / 8) * 8, j1 = Math.round(n * (k + 1) / many / 8) * 8; let w;
    try { w = own ? new Worker(new URL(`game/${own}`, document.baseURI)) : new Worker(new URL('src/areas/making-worker.js', document.baseURI), { type: 'module' }); } catch (e) { stop(); return null; }
    list.push(w); w.onerror = e => { e.preventDefault?.(); fail(e.message || 'the thread did not start'); };
    w.onmessage = ({ data }) => { if (data.wrong) fail(data.wrong); else if (data.k != null) part[k] = data.k; else { bands.push({ j0, j1, ...data }); w.terminate(); tell(); } };
    w.postMessage({ id: H.area.id, j0, j1, far: k === 0, base: document.baseURI }); yield 0.01;
  }
  while (bands.length < many && !wrong) { yield Promise.race([new Promise(r => { tell = r; }), new Promise(r => setTimeout(r, 150))]); yield part.reduce((a, b) => a + b, 0) / many; }
  if (wrong) { console.warn('The land is made here and not beside:', wrong.message); return null; }
  bands.sort((a, b) => a.j0 - b.j0); const near = new Uint16Array(n * n); yield 0.99;
  for (const b of bands) { const step = 128 * n; for (let o = 0; o < b.near.length; o += step) { near.set(b.near.subarray(o, o + step), b.j0 * n + o); yield 0.99; } if (b.far) H.far = b.far; b.near = b.far = null; }
  H.near = near; H.whole = true; return bands;
}
