// The painter beside the game: an aircraft's sheets (src/jet-paint.js) painted in a thread of their own, so that nothing stands still in the hangar meanwhile. Started by src/painter.js only.
// It is a file by itself, everything it needs in it (tools/join.mjs makes it, with a stand-in for three.js, of which the painter uses nothing here).
import { SHEET, paintJet } from './jet-paint.js';
import { heard } from './painter-words.js';
import { card } from './painter-card.js';
globalThis.document ??= { createElement: () => new OffscreenCanvas(1, 1) };      // (a canvas is all the painter asks a page for)
let want = 0;                                 // the last one asked for: what was asked before it is dropped half way
const canvas = n => { const c = new OffscreenCanvas(n, n); c.getContext('2d', { willReadFrequently: true }); return c; };
const taken = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer; c.width = c.height = 1; return d; };
async function paint({ id, scheme, outlines, look }) {
  const coat = canvas(SHEET), o = look ? canvas(1024) : null, n = look ? canvas(SHEET) : null, steps = [], all = [coat, o, n]; let t = performance.now();
  paintJet(null, scheme, coat, heard(outlines), look ? { o, n } : null, steps);
  for (let i = 0; i < steps.length;) { if (!steps[i]()) i++; if (performance.now() - t > 25) { await new Promise(r => setTimeout(r)); t = performance.now(); if (want !== id) { for (const c of all) if (c) c.width = c.height = 1; return; } } }
  const a = { id, coat: taken(coat), orm: look && taken(o), normal: look && taken(n) }; postMessage(a, [a.coat, a.orm, a.normal].filter(Boolean));
}
onmessage = ({ data }) => { want = data.id; if (data.scheme) paint(data).catch(e => postMessage({ id: data.id, wrong: String(e?.message ?? e) })); };
postMessage({ card: card(new OffscreenCanvas(1, 1)) });      // (before all else: does this thread draw as the page does?)
