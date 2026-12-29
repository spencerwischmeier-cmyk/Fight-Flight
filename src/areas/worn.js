// What takes long to work out about a country and never changes: its worn land (`AREA.shape`: the desert is rained on for a second and a half) and the lie of the world round it (heights.js, rimSteps). `node tools/wornland.mjs <id>`
// works both out once and writes them into one file (art/land-<id>-<its stamp>.bin, named in worn-files.js); the threads that make the country and the briefing's table take them from there, in a few milliseconds, instead of each
// wearing the same land again. No file, one that does not come, or a browser that cannot unpack it: it is worked out as before. No page, no three.js.
//
// AREA.shape: { ready, making() (a generator, stopping for breath), build() (all of it now), gone(), lists() (what is kept of it: [{ a: a square list of numbers, lo, step }]: a list of whole numbers needs no lo, and step says of how many steps apart is near enough),
//   take(lists) (a generator: the same lists, out of the file) }. At the end of making() `rounded(lists())` must be called: then what is worked out and what comes out of the file are the same to the last digit.
import { WORN } from './worn-files.js';
import { RIM_N, RIM_STEP } from './heights.js';

const side = a => Math.round(Math.sqrt(a.length));
export function rounded(lists) { for (const { a, lo = 0, step } of lists) if (step) for (let i = 0; i < a.length; i++) a[i] = lo + step * Math.round((a[i] - lo) / step); }

// Each number is told by how far it is from what its three neighbours lead one to expect: small numbers, that pack to a fifth
export function pack(lists) {
  const parts = [];
  for (const { a, lo = 0, step = 0 } of lists) {
    const n = side(a), two = a.BYTES_PER_ELEMENT > 1, v = new Int32Array(a.length), out = new Uint8Array(a.length * (two ? 2 : 1)); for (let i = 0; i < a.length; i++) v[i] = step ? Math.round((a[i] - lo) / step) : a[i];
    for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) { const w = i ? v[o - 1] : 0, u = j ? v[o - n] : 0, c = i && j ? v[o - n - 1] : 0; let d = v[o] - (i && j ? w + u - c : i ? w : u); if (two) { d = (d << 16) >> 16; d = d < 0 ? -2 * d - 1 : 2 * d; out[o] = d & 255; out[a.length + o] = d >> 8; } else { d = (d << 24) >> 24; out[o] = d < 0 ? -2 * d - 1 : 2 * d; } }
    parts.push(out);
  }
  const all = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all;
}
// (`lists`: empty lists of the right size, filled here, some rows at a time)
export function* unpack(all, lists) {
  let at = 0;
  for (const { a, lo = 0, step = 0 } of lists) {
    const n = side(a), m = a.length, two = a.BYTES_PER_ELEMENT > 1; let was = new Int32Array(n), now = new Int32Array(n);
    for (let j = 0, o = 0; j < n; j++) {
      let w = 0, c = 0;
      if (two) for (let i = 0; i < n; i++, o++) { const q = all[at + o] | (all[at + m + o] << 8), d = q & 1 ? -((q + 1) >> 1) : q >> 1, u = was[i]; w = now[i] = (d + (i && j ? w + u - c : i ? w : u)) & 65535; c = u; a[o] = step ? lo + step * w : w; }
      else for (let i = 0; i < n; i++, o++) { const q = all[at + o], d = q & 1 ? -((q + 1) >> 1) : q >> 1, u = was[i]; w = now[i] = (d + (i && j ? w + u - c : i ? w : u)) & 255; c = u; a[o] = step ? w * step : w; }
      const t = was; was = now; now = t; if (j % 24 === 23) yield;
    }
    at += m * (two ? 2 : 1);
  }
  if (at !== all.length) throw new Error('not the size it should be');
}

const coming = new Map();                                 // (area's id: { done, all }: the file, on its way or here)
// Everything of `heights` (a Heights) and its country that lies in the file. A generator: stops for breath, and with a promise while it waits; true at its end if all of it is there. `base`: where the page lies (a thread's own address is another)
export function* takeWorn(heights, base) {
  const A = heights.area, S = A.shape, file = WORN[A.id], has = !!S?.lists; if (heights.far && (!has || S.ready)) return true;
  if (!file || typeof fetch !== 'function' || typeof DecompressionStream !== 'function') return false;
  let it = coming.get(A.id);
  if (!it) {
    coming.set(A.id, it = { done: null, all: null }); const stop = typeof AbortController === 'function' ? new AbortController() : null, late = setTimeout(() => stop?.abort(), 5000);      // (a line so slow that it would have been worked out sooner)
    it.done = (async () => { try { const r = await fetch(new URL(file, base), stop ? { signal: stop.signal } : {}); if (r.ok) it.all = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { /* worked out instead */ } clearTimeout(late); })();
  }
  if (!it.all) yield it.done;
  if (!it.all) return false;
  try { const far = new Uint16Array(RIM_N * RIM_N), lists = has ? S.lists(true) : []; yield* unpack(it.all, [{ a: far, step: RIM_STEP }, ...lists]); if (has && !S.ready) yield* S.take(lists); heights.far ??= far; } catch (e) { console.warn('The worn land is worked out here:', e); return false; } finally { coming.delete(A.id); }
  return true;
}
// ...the same in what a frame has to spare (the briefing's table): true while it is on its way, so many milliseconds of it done; false when it is there, or has to be worked out
export function bringing(heights, ms, base = document.baseURI) {
  let w = heights.worn; if (w === false || (!w && heights.far && (!heights.area.shape?.lists || heights.area.shape.ready))) return false;
  w ??= heights.worn = { it: takeWorn(heights, base), wait: false }; if (w.wait) return true;
  const end = performance.now() + ms; do { const r = w.it.next(); if (r.done) { heights.worn = r.value ? null : false; return false; } if (r.value) { w.wait = true; r.value.then(() => { w.wait = false; }); return true; } } while (performance.now() < end); return true;
}
