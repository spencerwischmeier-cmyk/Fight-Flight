// A band of a country's rows, worked out in a thread of its own (making.js, makeAside). Started by making.js only.
import { AREAS } from './areas.js';
import { Heights } from './heights.js';
import { makeRows, bandLists, fourIn } from './making.js';
import { takeWorn } from './worn.js';
onmessage = async ({ data: { id, j0, j1, far, base } }) => {
  try {
    const H = new Heights(AREAS.find(a => a.id === id).land), L = bandLists(H.n, j1 - j0, fourIn(H.area)); let t = performance.now();
    for (const it = takeWorn(H, base); ;) { const r = it.next(); if (r.done) break; if (r.value) await r.value; } postMessage({ k: 0.03 });      // (its worn land out of the file; if there is none, the first height asked wears it here)
    if (far) H.rim();
    for (const k of makeRows(H, j0, j1, L)) if (performance.now() - t > 60) { t = performance.now(); postMessage({ k }); }
    const near = H.near.slice(j0 * H.n, j1 * H.n);
    postMessage({ near, ...L, far: far ? H.far : null }, [near.buffer, L.lean.buffer, L.ground.buffer, L.open.buffer, L.grows.buffer, L.low.buffer, L.high.buffer, L.uneven.buffer]);
  } catch (e) { postMessage({ wrong: String(e?.message ?? e) }); }
};
