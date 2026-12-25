// How the finished picture is graded under each sky, as a photographer would after the flight. Plain numbers, no graphics:
// src/post.js hands them to the last pass and the glow, src/jet.js takes `day`. tools/gradelab.py tries them without a browser.
//
//   exposure   how much light the picture is given (0.5 is what the game was tuned with)
//   black      how much haze is taken off the darkest tones: this is what gives a picture real blacks
//   power      over 1 darkens the middle tones, under 1 lifts them
//   s          contrast round the middle: [in the shade, in the light]. Little in the light keeps the sun's disc apart from its glow
//   sat        colourfulness; shade, light: a tint on the dark and on the bright tones (cool shade, warm sun)
//   bloom      strength of the glow; from: [starts, full], how bright a thing must be to glow. Too low, and every white
//              cloud glows and lays a veil over the whole picture
//   corner     how much light the corners keep; grain: film grain (it also hides steps in smooth skies: not under 0.01)
//   sharp      how much edges are sharpened (free: the last pass reads those neighbours anyway to smooth edges)
//   day        how much of the sun and of the sky's soft light the aircraft's paint gives back. A camera would close its iris at
//              noon, and under a grey sky a grey aircraft is darker than the cloud behind it
//   snow       what the grade does over the cold north, a part of it by nearness (overSnow): [exposure times, power times, colour times,
//              contrast added in the light, how far the warm tint on the bright tones goes back to white]. A white country at noon is a
//              stop brighter than the sea: the camera closes a little, or it is a sheet of paper. Under cloud it opens, or snow is grey
//   facing     how far the camera closes its iris as it turns toward the sun (Post.sunAt): most over a white floor of mist
//   low        what the grade does close over a runway or a deck (overGround): [exposure times, power times, black times, how much bluer the
//              shade]. With the sun at the horizon the shadow side of everything is lit by a whole blue sky: with its blacks taken off it was a hole. From the air a low sun lights
//              slopes, waves and clouds; level concrete gets next to nothing of it, and with the ground filling half the picture a camera opens
//   others     the same for enemies and friends, on top of `day`: their paint is mixed lighter than the player's
const BASE = {
  exposure: 0.5, black: 0.045, power: 1, s: [0.9, 0.9], sat: 0.98, shade: [0.95, 0.99, 1.04], light: [1.02, 1, 0.97],
  bloom: 0.082, from: [0.9, 2.6], corner: 0.68, grain: 0.014, sharp: 0.3, day: [1, 1], others: 0.8, snow: [1, 1, 1.06, 0, 0.5], facing: 0.08, low: [1.1, 0.97, 1, 0],
};
export const GRADES = {
  dusk: { low: [1.85, 0.92, 0.55, 0.07], black: 0.04, power: 1.02, s: [0.9, 0.15], sat: 1, shade: [0.92, 0.95, 1.14], light: [1.03, 1, 0.96], bloom: 0.072, from: [1.2, 4], snow: [1.22, 0.92, 0.94, 0.2, 0.3] },
  dawn: { low: [1.7, 0.92, 0.55, 0.05], black: 0.05, s: [1, 0.5], shade: [0.96, 0.96, 1.09], bloom: 0.072, from: [1.5, 5] },
  noon: { low: [0.97, 1, 0.8, 0.02], exposure: 0.57, power: 1.04, s: [1, 1], sat: 0.88, shade: [0.97, 1, 1.02], from: [2, 6], day: [0.50, 0.42], others: 0.58, snow: [0.84, 1.06, 1.24, 0, 0.9] },
  overcast: { black: 0.05, power: 0.95, s: [1, 0.9], from: [1.5, 5], day: [1, 0.52], others: 0.7, snow: [1.1, 0.95, 1, 0.1, 1] },
  night: { low: [1.2, 0.95, 0.5, 0], black: 0.015, power: 0.95, s: [0.55, 0.4], others: 1 },
  // Sea mist at dawn: a white floor with the sun on it. Its hollows have to be seen or it is a sheet of paper: contrast in the light,
  // a cool shade against the cream, and a glow that waits for the sun itself
  mist: { low: [1.1, 0.97, 0.5, 0.02], exposure: 0.48, black: 0.045, power: 1.05, s: [0.9, 1], sat: 1.04, shade: [0.94, 0.98, 1.08], light: [1.02, 1, 0.97], bloom: 0.066, from: [1.8, 6], day: [1, 0.6], others: 0.75, facing: 0.24 },
  // An evening after rain: washed air, so clean darks but an open middle (the sea lay under a mauve veil), and colours a little fuller for the bow
  rainbow: { low: [1.35, 0.93, 0.45, 0.04], exposure: 0.54, black: 0.068, power: 0.98, s: [0.95, 0.5], sat: 1.08, shade: [0.95, 0.99, 1.04], light: [1.03, 1, 0.97], bloom: 0.068, from: [1.6, 5], day: [0.95, 0.85] },
  storm: { low: [1.08, 0.98, 1, 0], black: 0.055, power: 0.86, s: [0.8, 0.7], day: [1, 0.46], others: 0.8 },
  // the showroom: a dark room with soft lights, so the shade is left open and the lights roll off gently
  studio: { black: 0.012, s: [0.55, 0.45], sat: 1, shade: [0.96, 0.99, 1.06], light: [1.02, 1, 0.98], corner: 0.6 },
};
for (const k in GRADES) GRADES[k] = { ...BASE, ...GRADES[k] };

// From the pilot's seat half the picture is the inside of a dark cockpit: the eye opens up, or it is a black hole
const seats = new Map();
export function gradeFor(name, seat = false) {
  const g = GRADES[name] ?? GRADES.dusk;
  if (!seat) return g;
  if (!seats.has(g)) seats.set(g, { ...g, black: Math.min(g.black, 0.008), s: [g.s[0] * 0.55, g.s[1]] });
  return seats.get(g);
}

// Over snow, k of the way (0 to 1: src/jet.js has the nearness): a fresh grade for every fiftieth, nothing at all in between.
const snowy = [null, null];
export function overSnow(g, k, seat = false) {
  const n = Math.round(k * 50); if (n < 1) return g;
  const was = snowy[+seat]; if (was && was.of === g && was.n === n) return was.g;
  const [e, p, c, s, w] = g.snow, t = n / 50, by = m => 1 + (m - 1) * t;
  const out = { ...g, exposure: g.exposure * by(e), power: g.power * by(p), sat: g.sat * by(c), s: [g.s[0], Math.min(1, g.s[1] + s * t)], light: g.light.map(v => v + (1 - v) * w * t) };
  snowy[+seat] = { of: g, n, g: out };
  return out;
}

// Close over a runway or a deck, k of the way: in the same small steps.
const lowly = [null, null];
export function overGround(g, k, seat = false) {
  const n = Math.round(k * 50); if (n < 1) return g;
  const was = lowly[+seat]; if (was && was.of === g && was.n === n) return was.g;
  const t = n / 50, [e, p, b, cool] = g.low, by = m => 1 + (m - 1) * t;
  const out = { ...g, exposure: g.exposure * by(e), power: g.power * by(p), black: g.black * by(b), shade: cool ? [g.shade[0] - 0.6 * cool * t, g.shade[1], g.shade[2] + cool * t] : g.shade };
  lowly[+seat] = { of: g, n, g: out };
  return out;
}
