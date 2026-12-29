// How the finished picture is graded under each sky, as a photographer would after the flight. Plain numbers, no graphics:
// src/post.js hands them to the last pass and the glow, src/jet.js takes `day`. tools/gradelab.py tries them without a browser.
//
//   exposure   how much light the picture is given (0.5 is what the game was tuned with)
//   black      how much haze is taken off the darkest tones: this is what gives a picture real blacks
//   power      over 1 darkens the middle tones, under 1 lifts them
//   s          contrast round the middle: [in the shade, in the light]. Little in the light keeps the sun's disc apart from its glow
//   sat        colourfulness; shade, light: a tint on the dark and on the bright tones (cool shade, warm sun)
//   dull       how much of its colour the dark of the picture loses (0 to 1), down from the middle tones. A photograph's shade is never pure: without it the red in deep water, in a night sky and in a shaded flank was nought
//   foot       how dark the darkest may be, in the curve's own numbers (0.07: some 9 of 255 on the screen): a lens scatters a little of all the light over the whole picture
//   seat       times the exposure, from the pilot's seat: there hardly any black is taken off, and the light that goes with it here would be too much there
//   bloom      strength of the glow; from: [starts, full], how bright a thing must be to glow. Too low, and every white
//              cloud glows and lays a veil over the whole picture
//   corner     how much light the corners keep; grain: film grain (it also hides steps in smooth skies: not under 0.01)
//   sharp      how much edges are sharpened (free: the last pass reads those neighbours anyway to smooth edges)
//   day        how much of the sun and of the sky's soft light the aircraft's paint gives back. A camera would close its iris at
//              noon, and under a grey sky a grey aircraft is darker than the cloud behind it. At night and in a storm a little more than all of the sky's: a black one was a hole in the picture
//   snow       what the grade does over the cold north, a part of it by nearness (overSnow): [exposure times, power times, colour times,
//              contrast added in the light, how far the warm tint on the bright tones goes back to white]. A white country at noon is a
//              stop brighter than the sea: the camera closes a little, or it is a sheet of paper. Under cloud it opens, or snow is grey
//   facing     how far the camera closes its iris as it turns toward the sun (Post.sunAt): most with a low sun, as anybody does who photographs a sunset. At a twelfth (round 13 to 21) the evening ahead was pale and an aircraft before it a pink ghost
//   low        what the grade does close over a runway or a deck (overGround): [exposure times, power times, black times, how much bluer (and less
//              lilac) the shade, contrast added in the light, colour times]. With the sun at the horizon the shadow side of everything is lit by a whole blue sky: with its blacks taken off it was a hole. From the air a low sun lights
//              slopes, waves and clouds; level concrete gets next to nothing of it, and with the ground filling half the picture a camera opens
//   air        how thick the haze is at sea level, per metre (src/air.js, World.setAir). 6e-5 is a clear day by the sea: a hill ten
//              kilometres off has lost half its contrast. The one number for the sea, the land, ships, clouds and aircraft alike
//   meter      how bright pictures under this sky are as a rule (the middle of their logarithms, before the exposure). A picture that is
//              brighter or darker than that has the iris closed or opened a third of the way (PROBE_FRAG in jet.js). 0: never
//   cloudy     how much of the sky is cloud, as the aircraft's paint sees it (makeEnvironment in jet.js): white light in its shade, heaps in its polish
//   under      how much of the light that falls on the sea comes up again to a belly, besides the colour of the water (glitter, foam, the lit air between): BELOW_LIGHT in jet.js
//   ink        how far a black coat is let be black (0: as any dark paint is lifted; under 0: lifted more, by night). FILM in jet.js, round 27
//   others     the same for enemies and friends, on top of `day`: their paint is mixed lighter than the player's
const BASE = {
  exposure: 0.5, black: 0.045, power: 1, s: [0.9, 0.9], sat: 0.98, dull: 0, foot: 0, seat: 1, shade: [0.95, 0.99, 1.04], light: [1.02, 1, 0.97],
  bloom: 0.082, from: [0.9, 2.6], corner: 0.72, grain: 0.014, sharp: 0.3, day: [1, 1], others: 0.8, snow: [1, 1, 1.06, 0, 0.5], facing: 0.08, low: [1.1, 0.97, 1, 0, 0, 1], air: 6e-5, meter: 0, cloudy: 0, under: 0.09, ink: 1,
};
export const GRADES = {
  // (the sun at the horizon: the camera opens until the shaded half of the sea and a hill's dark side can be read, as anybody taking the picture would)
  dusk: { ink: 0.2, under: 0.16, cloudy: 0.28, day: [0.70, 1], air: 6.5e-5, meter: 0.14, low: [1.06, 1.01, 0.85, 0.035, 0.35, 1.14], exposure: 0.86, black: 0.048, power: 0.97, s: [0.9, 0.25], sat: 0.98, shade: [0.97, 0.98, 1.03], light: [1.035, 0.993, 0.96], bloom: 0.052, from: [1.2, 4], snow: [1.0, 0.94, 0.94, 0.2, 0.3], corner: 0.77, dull: 0.35, foot: 0.055, seat: 0.92, facing: 0.30 },
  dawn: { ink: 0.5, cloudy: 0.24, day: [1, 0.9], air: 7e-5, meter: 0.18, low: [1.10, 1.02, 1.1, 0.03, 0.2, 1.05], exposure: 0.95, black: 0.068, power: 1.01, s: [1, 1], sat: 0.96, shade: [0.97, 0.99, 1.02], light: [1.015, 1.003, 0.98], bloom: 0.064, from: [1.5, 5], corner: 0.8, dull: 0.35, foot: 0.055, seat: 0.83, facing: 0.24 },
  // (white is white at noon, and under every sky without a low sun, round 23: the light itself has all the warmth there is; tinted once more here, a cloud was the colour of wool)
  noon: { under: 0.24, cloudy: 0.26, air: 3.6e-5, meter: 0.43, low: [0.97, 1, 0.8, 0.02], exposure: 0.72, black: 0.095, power: 1.1, s: [1, 0.95], sat: 0.96, shade: [0.985, 1, 1.01], light: [1, 1, 1], from: [2, 6], day: [0.66, 0.77], others: 0.8, snow: [0.82, 1.06, 1.16, 0, 0.9], corner: 0.8, dull: 0.35, foot: 0.07, seat: 0.84, facing: 0.10 },
  overcast: { light: [1, 1, 1], under: 0.36, air: 6.5e-5, meter: 0.47, exposure: 0.62, black: 0.085, power: 1.03, s: [1, 0.95], sat: 0.94, grain: 0.017, from: [1.5, 5], day: [1, 0.80], others: 0.7, snow: [1.05, 0.95, 1, 0.1, 1], corner: 0.8, dull: 0.25, foot: 0.07, seat: 0.9 },
  night: { ink: -0.5, light: [1, 1, 1], cloudy: 0.15, air: 5e-5, meter: 0.09, low: [1.12, 0.98, 0.65, 0], exposure: 0.54, black: 0.020, power: 0.97, s: [0.75, 0.4], sat: 0.63, grain: 0.022, day: [1.05, 1.1], others: 1, dull: 0.45, foot: 0.03, corner: 0.76 },
  // Sea mist at dawn: a white floor with the sun on it. Its hollows have to be seen or it is a sheet of paper: contrast in the light,
  // a cool shade against the cream, and a glow that waits for the sun itself
  mist: { air: 7e-5, meter: 0.52, low: [1.1, 0.97, 0.5, 0.02], exposure: 0.50, black: 0.050, power: 1.02, s: [1, 0.95], sat: 0.84, shade: [0.96, 0.985, 1.05], light: [0.99, 1, 1.025], bloom: 0.066, from: [1.8, 6], day: [1, 0.95], others: 0.7, facing: 0.16, dull: 0.25, foot: 0.06, corner: 0.8 },
  // An evening after rain: washed air, so clean darks but an open middle (the sea lay under a mauve veil), and colours a little fuller for the bow
  rainbow: { ink: 0.4, cloudy: 0.28, air: 4.4e-5, meter: 0.19, low: [1.2, 0.95, 0.5, 0.03], exposure: 0.83, black: 0.08, power: 0.98, s: [0.95, 0.85], sat: 0.91, shade: [0.97, 0.99, 1.02], light: [1.03, 1, 0.97], bloom: 0.054, from: [1.6, 5], day: [1, 0.9], corner: 0.8, dull: 0.35, foot: 0.055, seat: 0.82, facing: 0.20 },
  // A front that stands: gold on one side, slate on the other, and both have to keep their depth
  front: { ink: 0.4, cloudy: 0.30, air: 3.8e-5, meter: 0.20, low: [1.14, 0.97, 0.6, 0.02], exposure: 0.78, black: 0.083, power: 1.06, s: [1, 0.85], sat: 0.95, shade: [0.96, 0.99, 1.04], light: [1.03, 1, 0.965], bloom: 0.054, from: [1.6, 5], day: [1, 0.9], corner: 0.8, dull: 0.35, foot: 0.055, seat: 0.8, facing: 0.20 },
  // (round 28: in so dark a picture the iris stands open, and with the usual glow an enemy's burner at 400 m was a white disc that hid the aircraft. And his paint gives back a third more: he was black before a black cloud)
  storm: { ink: 0.7, light: [1, 1, 1], under: 0.36, air: 6.8e-5, meter: 0.17, low: [1.12, 0.98, 0.8, 0], exposure: 0.64, black: 0.085, power: 0.92, s: [1, 0.9], sat: 0.74, grain: 0.02, bloom: 0.055, from: [1.5, 5], day: [1, 1.08], others: 1.0, corner: 0.78, dull: 0.4, foot: 0.06, seat: 0.9 },
  // (the warm rain of the Thousand Mouths, areas/delta-sky.js: the veil it hangs before everything is taken off, and the greens under it kept)
  rain: { ink: 0.6, light: [1.01, 1, 0.985], shade: [0.965, 1, 1.02], under: 0.36, cloudy: 0.28, air: 5.6e-5, meter: 0.30, low: [1.08, 0.98, 0.8, 0], exposure: 1.34, black: 0.135, power: 1.0, s: [1.1, 0.7], sat: 0.93, grain: 0.017, bloom: 0.055, from: [1.5, 5], day: [1, 0.92], others: 0.85, corner: 0.8, dull: 0.35, foot: 0.055, seat: 0.88 },
  // the showroom: a dark room with soft lights, so the shade is left open and the lights roll off gently
  // (white balanced for its lamps, as a camera does it: at first the whole hall was brown)
  studio: { ink: 0.4, exposure: 0.66, black: 0.012, s: [0.6, 0.55], sat: 0.96, shade: [0.96, 0.99, 1.06], light: [0.985, 1, 1.03], corner: 0.68, meter: 0 },
  // the hangar's hall of an evening (round 20): lamps in a dark shed. Real blacks at the edges, the lamps a clean white, and the gate's evening keeps its gold
  hall: { ink: 0.4, exposure: 0.74, black: 0.026, power: 1.0, s: [0.85, 0.75], sat: 1.06, shade: [0.97, 0.99, 1.04], light: [1.02, 1, 0.975], bloom: 0.075, corner: 0.66, meter: 0 },
};
for (const k in GRADES) GRADES[k] = { ...BASE, ...GRADES[k] };

// From the pilot's seat half the picture is the inside of a dark cockpit: the eye opens up, or it is a black hole
const seats = new Map();
export function gradeFor(name, seat = false) {
  const g = GRADES[name] ?? (name === 'moonless' ? GRADES.night : GRADES.dusk);      // (a country's own night without a moon: areas/delta-sky.js)
  if (!seat) return g;
  if (!seats.has(g)) seats.set(g, { ...g, exposure: g.exposure * g.seat, black: Math.min(g.black, 0.008), s: [g.s[0] * 0.55, g.s[1]], corner: Math.max(g.corner, 0.86) });      // (an eye, not a lens: the corners, where the instruments are, stay lit and sharp)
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
  const t = n / 50, [e, p, b, cool, s = 0, c = 1] = g.low, by = m => 1 + (m - 1) * t;
  const out = { ...g, exposure: g.exposure * by(e), power: g.power * by(p), black: g.black * by(b), sat: g.sat * by(c), s: s ? [g.s[0], Math.min(1, g.s[1] + s * t)] : g.s, shade: cool ? [g.shade[0] - cool * t, g.shade[1] + 0.5 * cool * t, g.shade[2] + 0.5 * cool * t] : g.shade };
  lowly[+seat] = { of: g, n, g: out };
  return out;
}
