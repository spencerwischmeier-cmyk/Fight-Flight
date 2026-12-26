// The high wisps, ten kilometres up: mares' tails. Plain numbers and one small picture, so it runs in plain Node.
//
// They used to be noise bent by noise, and looked like the marbled paper in an old book: evenly combed, everywhere at once. What is really up there is ice falling out of small
// white tufts. The tuft goes along with the fast wind; what falls out of it is left behind by the slower air below, so each draws a strand: a hooked head, a long tail that lies
// back up the wind, wider, thinner and more broken the further it is from its head. They come in groups, whose hooks all turn one way; between the groups the sky is empty.
//
// So they are drawn one by one, once, into a picture that repeats every 131 km along the wind and 98 km across (512 x 1024 points of one byte: 0.7 MB with its smaller copies).
// BACKGROUND_FRAG lays it over the sky and draws the single hairs into it with one look at the noise.
export const WISPS = { w: 512, h: 1024, along: 131072, across: 98304 };

const at = (a, b, c) => { let h = Math.imul(a + 71, 374761393) ^ Math.imul(b + 13, 668265263) ^ Math.imul(c + 5, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); h = Math.imul(h ^ h >>> 16, 2246822519); return ((h ^ h >>> 15) >>> 0) / 4294967296; };

export function drawWisps() {
  const { w: W, h: H, along, across } = WISPS, sum = new Float32Array(W * H), px = along / W, py = across / H;
  // a soft dot, longer along the wind than across it as the picture's points are: x, y and its reach r in metres
  const dot = (x, y, r, k) => {
    const cx = x / px, cy = y / py, rx = Math.max(r / px, 0.75), ry = Math.max(r / py, 0.75);
    for (let j = Math.ceil(cy - ry * 1.6); j <= cy + ry * 1.6; j++) for (let i = Math.ceil(cx - rx * 1.6); i <= cx + rx * 1.6; i++) {
      const a = (i - cx) / rx, b = (j - cy) / ry, q = a * a + b * b; if (q < 2.56) sum[(j & H - 1) * W + (i & W - 1)] += k * (1 - q / 2.56) ** 2;
    }
  };
  // one strand: from its head (x, y) round the hook (turn: how far, and to which side) and back along the wind, `long` metres; bend: how the tail curves; broad: a veil's are.
  // (the hook in dots; the tail, which only ever goes along, a column at a time: a fifth of the work)
  const strand = (x, y, long, turn, tilt, bend, k, seed, broad = 1, veil = false) => {
    const hook = 700 + long * 0.055; let gap = 1, next = 1, s = 0;
    for (let i = 0; s < long; i++) {
      const f = s / long, way = tilt + turn * Math.exp(-s / hook) + bend * f, round = Math.abs(way) > 0.75;
      gap = next + (gap - next) * 0.78; if (i % 9 === 0) next = 0.40 + 0.95 * at(seed, i, 7);
      const wide = (95 + 300 * f + 120 * Math.exp(-s / 500)) * broad, thin = k * (veil ? 4 * f * gap : (i < 4 ? 0.55 + 0.15 * i : 1) * (0.55 + 0.9 * Math.exp(-s / (long * 0.22))) * (f > 0.25 ? gap : 1)) * Math.pow(1 - f, 0.8);
      if (round) { dot(x, y, wide, thin); x += Math.cos(way) * 230; y += Math.sin(way) * 230; s += 230; continue; }
      const cx = Math.round(x / px) & W - 1, cy = y / py, ry = Math.max(wide / py, 0.75) * 1.6, up = 1.75 * thin / (ry * ry * ry * ry);      // (1.75: what its neighbours' dots would have added)
      for (let j = Math.ceil(cy - ry); j <= cy + ry; j++) { const q = ry * ry - (j - cy) * (j - cy); sum[(j & H - 1) * W + cx] += up * q * q; }
      const go = px / Math.cos(way); x += px; y += Math.sin(way) * go; s += go;
    }
  };
  for (let g = 0; g < 30; g++) {
    const gx = at(g, 1, 0) * along, gy = (g + 0.2 + 0.6 * at(g, 2, 0)) * across / 30 * 7 % across, big = at(g, 3, 0) ** 1.4, side = at(g, 4, 0) < 0.72 ? 1 : -1;
    const tilt = (at(g, 5, 0) - 0.5) * 0.42, bend = side * (0.05 + 0.35 * at(g, 6, 0)), n = Math.round(5 + 26 * big), wide = 2500 + 9000 * big, len = 7000 + 21000 * at(g, 7, 0) * (0.4 + 0.6 * big), k = 0.13 + 0.20 * at(g, 8, 0);
    for (let m = 0; m < n; m++) {
      const v = (at(g, m, 11) * 2 - 1), hx = gx + (at(g, m, 12) - 0.5) * len * 0.8 + v * v * len * 0.35, hy = gy + v * wide, long = len * (0.35 + 0.85 * at(g, m, 13)), turn = side * (0.9 + 1.0 * at(g, m, 14));
      const own = tilt + (at(g, m, 15) - 0.5) * 0.10 + v * 0.07, fibres = 3 + Math.floor(4 * at(g, m, 16));
      for (let q = 0; q < fibres; q++) strand(hx + (at(g * 40 + m, q, 21) - 0.5) * 3200, hy + (at(g * 40 + m, q, 22) - 0.5) * 1700, long * (0.45 + 0.6 * at(g * 40 + m, q, 23)), turn * (0.75 + 0.4 * at(g * 40 + m, q, 24)), own + (at(g * 40 + m, q, 25) - 0.5) * 0.07, bend * (0.8 + 0.4 * at(g * 40 + m, q, 26)), k * (0.15 + 1.1 * at(g * 40 + m, q, 27) ** 2) * (0.45 + 0.9 * at(g, m, 17)), g * 997 + m * 31 + q, 0.8 + 1.1 * at(g * 40 + m, q, 28) ** 2);      // (no two as strong or as broad, or they lie there like a comb)
    }
  }
  // and here and there only a veil: a few broad, faint, very long ones side by side, no hooks
  for (let g = 0; g < 7; g++) for (let m = 0; m < 12; m++) strand((at(g, 1, 50) + 0.16 * at(g, m, 51)) * along, (at(g, 2, 50) + 0.13 * at(g, m, 52)) * across, 26000 + 30000 * at(g, m, 53), 0.1, (at(g, 3, 50) - 0.5) * 0.3 + (at(g, m, 54) - 0.5) * 0.08, 0.12, 0.05 + 0.05 * at(g, m, 55), g * 71 + m, 1.5 + 3 * at(g, m, 56), true);
  const data = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) data[i] = Math.round(255 * (1 - Math.exp(-1.25 * sum[i])));
  return data;
}
