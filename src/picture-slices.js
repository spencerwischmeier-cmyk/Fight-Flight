// A picture made into numbers without holding up a frame. The land's own pictures, the rock, the soil and the smoke are four grey ones laid side by side, two by two, and
// are taken apart into the four numbers of each point: unpacking the file, reading a million points back and sorting them was 20 to 60 ms in one go, and for the
// two far countries (the gorge, the north) that fell in the middle of a flight, as somebody came near. Now the browser unpacks the file aside, and the rest is done a strip a frame.
//   inSlices(image, n, done)     image: an <img> that has its `src`; n: points along a side of each of the four; done(Uint8Array of n * n * 4), some n * n / 50,000 frames later. If the picture never comes, or may not be read, `failed` is told.
export const STRIP = 50000;             // points of the finished picture a frame: about a millisecond

// The strip of rows y0 to y1 out of `top` and `low`, the same rows of the upper and the lower two pictures (four bytes a point, as a page gives them)
export function sortStrip(out, n, y0, y1, top, low) {
  const w = n * 2;
  for (let y = y0, o = y0 * n * 4; y < y1; y++) for (let x = 0, a = (y - y0) * w * 4; x < n; x++, a += 4, o += 4) { out[o] = top[a]; out[o + 1] = top[a + n * 4]; out[o + 2] = low[a]; out[o + 3] = low[a + n * 4]; }
}
// The same strip of a picture that has its colours above and how much of it is there below, as a grey one (the trees: tools/baketrees.py)
export function colourStrip(out, n, y0, y1, top, low) {
  for (let o = y0 * n * 4, a = 0, end = y1 * n * 4; o < end; a += 4, o += 4) { out[o] = top[a]; out[o + 1] = top[a + 1]; out[o + 2] = top[a + 2]; out[o + 3] = low[a]; }
}
// (`high`: rows of each, where they are not square; `sort`: how a strip is taken apart, `across`: how many of them lie side by side)
export function inSlices(im, n, done, failed = () => {}, high = n, sort = sortStrip, across = 2) {
  const frame = globalThis.requestAnimationFrame ?? (f => setTimeout(f, 16)), w = n * across, rows = Math.max(1, Math.ceil(STRIP / n));
  const begin = () => frame(() => { try {
    const c = document.createElement('canvas'); c.width = w; c.height = high * 2; const g = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(n * high * 4); let y = 0;
    g.drawImage(im, 0, 0, w, high * 2);
    const step = () => { try {
      const to = Math.min(high, y + rows); sort(out, n, y, to, g.getImageData(0, y, w, to - y).data, g.getImageData(0, y + high, w, to - y).data); y = to;
      if (y < high) frame(step); else { c.width = c.height = 1; done(out); }
    } catch (e) { failed(e); } };
    frame(step);
  } catch (e) { failed(e); } });      // (a page that may not read its own pictures)
  if (im.decode) im.decode().then(begin, () => { if (im.complete && im.naturalWidth > 0) begin(); else failed(); }); else { im.onload = begin; im.onerror = failed; }
}
// The same in one go, for whoever has the numbers already and nobody waiting. (It stands here and not in land-worn.js, whose 320 KB of heights would come along with it.)
// (the four are laid side by side in one grey picture, two by two: a photograph's way of packing keeps grey sharp and blurs colour)
export function unpack(grey, n, stride = 1) {
  const out = new Uint8Array(n * n * 4), w = n * 2;
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
    const a = (y * w + x) * stride, b = ((y + n) * w + x) * stride;
    out[o] = grey[a]; out[o + 1] = grey[a + n * stride]; out[o + 2] = grey[b]; out[o + 3] = grey[b + n * stride];
  }
  return out;
}
