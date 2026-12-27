// The late pictures (src/picture-slices.js): taken apart a strip a frame, do they come out as they did in one go, and does a picture that never comes hold nothing up?
import { inSlices, sortStrip, colourStrip, STRIP } from '../src/picture-slices.js';
import { unpack } from '../src/land-worn.js';
let fails = 0; const check = (t, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const n = 96, w = n * 2, grey = new Uint8ClampedArray(w * w * 4); for (let i = 0; i < w * w; i++) { const v = (i * 2654435761) >>> 24; grey[i * 4] = grey[i * 4 + 1] = grey[i * 4 + 2] = v; grey[i * 4 + 3] = 255; }
let reads = 0, drawn = 0; const q = []; globalThis.requestAnimationFrame = f => q.push(f);
globalThis.document = { createElement: () => ({ getContext: () => ({ drawImage() { drawn++; }, getImageData(x, y, W, H) { reads++; return { data: grey.slice(y * w * 4, (y + H) * w * 4) }; } }) }) };
const run = async () => { let k = 0; for (let i = 0; i < 400; i++) { await null; const f = q.splice(0); if (f.length) k++; for (const g of f) g(); } return k; };
let got = null, lost = 0;
inSlices({ decode: () => Promise.resolve() }, n, d => { got = d; }, () => lost++); await run();
const want = unpack(grey, n, 4); check('the same numbers as in one go', got?.length === want.length && got.every((v, i) => v === want[i]), `${reads} strips read`);
got = null; inSlices({ decode: () => Promise.reject(new Error('gone')), complete: true, naturalWidth: 0 }, n, d => { got = d; }, () => lost++); await run(); check('one that never comes says so, once', lost === 1 && !got);
const im = {}; inSlices(im, n, d => { got = d; }, () => lost++); im.onload(); await run(); check('and one on a page without decode() comes by its onload', got?.[5] === want[5] && lost === 1);
// (the trees: wider than high, colours above and how much below)
{ const hi = n; got = null; inSlices({ decode: () => Promise.resolve() }, w, d => { got = d; }, () => lost++, hi, colourStrip, 1); await run(); let bad = 0; for (let i = 0; i < w * hi; i++) for (let c = 0; c < 4; c++) if (got?.[i * 4 + c] !== (c < 3 ? grey[i * 4 + c] : grey[(i + w * hi) * 4])) bad++; check('a sheet of colours comes apart into colour and cover', bad === 0 && lost === 1, `${bad} wrong`); }
// (the real sizes: the smoke, 1024 a side)
{ const N = 1024, W = N * 2, rows = Math.ceil(STRIP / N), out = new Uint8Array(N * N * 4), top = new Uint8ClampedArray(W * rows * 4); let least = 1e9; for (let i = 0; i < 40; i++) { const t = performance.now(); sortStrip(out, N, 0, rows, top, top); least = Math.min(least, performance.now() - t); } check('a strip of the largest is sorted in under a millisecond', least < 1, `${least.toFixed(2)} ms, ${Math.ceil(N / rows)} frames`); }
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
