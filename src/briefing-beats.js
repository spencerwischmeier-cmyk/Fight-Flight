// How the eye goes at the great foes, by hand, to the recorded voice (round 41). Everywhere else it follows rules (glance() in briefing-table.js); here each of the five has its own few shots: from low over the table, looking
// up at it; first at the place where it is not yet, then it stands there; along its side while its weak places are named; and at the last word him, very small, before it.
//   line, t: when (the line that is read, and how far through it, 0 to 1: the pauses of the recording); the shot holds until the next one
//   on: what it is about: 'it' (the great one, or the room it will take), 'him' (the great one and him before it), 'place' (a stretch of the table: at, r)
//   yaw: which way, in degrees from the line that he flies in on (0: from behind him); pitch: under 0 the eye looks up
//   fill: how much of the free part of the screen it takes (over 1: it goes over the edge); lift: how high in it, -1 to 1
//   rise, hold: how many degrees higher the eye comes meanwhile, and after how many seconds: it begins under the thing, and as it rises the place comes into sight below (the page's words lie over the lowest third: from quite low one sees the thing and no longer where it is)
//   turn, push: degrees a second it goes round, and how much nearer it comes in ten seconds; lens: how long; w: how quickly the eye goes there (1.55 the usual)
// Pure data and sums; no page, no three.js.
export const BEATS = {
  nightwharf: [
    { line: 0, t: 0, on: 'it', yaw: 64, pitch: -2, fill: 0.86, lift: 0.1, turn: 1.4, push: 0.10, lens: 1.1, w: 1.1 },
    { line: 0, t: 0.40, on: 'it', yaw: 52, pitch: -12, rise: 16, hold: 2.2, fill: 1.12, lift: 0.22, turn: -3.2, push: 0.10, lens: 1.05, w: 0.85 },
    { line: 1, t: 0.02, on: 'it', yaw: 24, pitch: -2, rise: 8, fill: 1.0, lift: 0.2, turn: -2.4, push: 0.05, lens: 1.2, w: 0.8 },
    { line: 1, t: 0.52, on: 'him', yaw: 2, pitch: 6, fill: 0.98, lift: 0.08, turn: 1.2, push: 0.06, lens: 1.1, w: 0.9 },
  ],
  'old-patience': [
    { line: 0, t: 0, on: 'it', yaw: 70, pitch: -10, fill: 1.3, lift: 0.1, turn: 1.6, push: 0.1, lens: 1.1, w: 1.1 },
    { line: 0, t: 0.30, on: 'it', yaw: 58, pitch: -9, rise: 12, hold: 1.2, fill: 1.2, lift: 0.14, turn: -3, push: 0.08, lens: 1.05, w: 0.85 },
    { line: 1, t: 0.02, on: 'it', yaw: 22, pitch: -3, fill: 1.05, lift: 0.04, turn: -2.6, push: 0.08, lens: 1.25, w: 0.8 },
    { line: 2, t: 0.02, on: 'him', yaw: 0, pitch: 7, fill: 0.95, turn: 1.2, push: 0.05, lens: 1.1, w: 0.9 },
  ],
  'the-ferryman': [
    { line: 0, t: 0.42, on: 'it', yaw: 60, pitch: 13, fill: 0.86, lift: 0.75, turn: 1.6, push: 0.12, lens: 1.1, w: 1.0 },
    { line: 1, t: 0.01, on: 'it', yaw: 48, pitch: -12, rise: 15, hold: 3, fill: 1.12, lift: 0.16, turn: -3, push: 0.08, lens: 1.05, w: 0.85 },
    { line: 2, t: 0.02, on: 'it', yaw: 20, pitch: -3, rise: 7, fill: 1.05, lift: 0.14, turn: -2.4, push: 0.10, lens: 1.25, w: 0.8 },
    { line: 2, t: 0.58, on: 'him', yaw: 0, pitch: 7, fill: 0.95, turn: 1.2, push: 0.05, lens: 1.1, w: 0.9 },
  ],
  'the-stairkeeper': [
    { line: 0, t: 0, on: 'it', yaw: 66, pitch: -4, fill: 1.0, lift: 0.1, turn: 1.4, push: 0.1, lens: 1.1, w: 1.1 },
    { line: 0, t: 0.29, on: 'it', yaw: 56, pitch: -6, fill: 1.2, lift: 0.05, turn: -4, push: 0.08, lens: 1.05, w: 0.85 },
    { line: 1, t: 0.02, on: 'it', yaw: 18, pitch: -3, fill: 1.05, turn: -2.6, push: 0.06, lens: 1.25, w: 0.8 },
    { line: 2, t: 0.04, on: 'him', yaw: 0, pitch: 7, fill: 0.95, turn: 1.2, push: 0.05, lens: 1.1, w: 0.9 },
  ],
  'the-bellows': [
    { line: 1, t: 0.02, on: 'it', yaw: 24, pitch: -7, rise: 10, hold: 1.2, fill: 0.84, lift: 0.02, turn: -3, push: 0.05, lens: 1.05, w: 0.95 },
    { line: 2, t: 0.02, on: 'it', yaw: 4, pitch: -3, fill: 0.84, lift: 0.02, turn: -2.2, push: 0.08, lens: 1.15, w: 0.8 },
    { line: 2, t: 0.62, on: 'him', yaw: 0, pitch: 7, fill: 0.95, turn: 1.2, push: 0.05, lens: 1.1, w: 0.9 },
  ],
  'the-countinghouse': [
    { line: 0, t: 0.05, on: 'it', yaw: 28, pitch: -8, rise: 8, hold: 1.2, fill: 0.86, lift: 0.04, turn: -4, push: 0.05, lens: 1.05, w: 0.95 },
    { line: 1, t: 0.02, on: 'it', yaw: 8, pitch: -4, fill: 0.92, lift: 0.04, turn: -4, push: 0.08, lens: 1.15, w: 0.9 },
    { line: 2, t: 0.45, on: 'him', yaw: 0, pitch: 7, fill: 0.95, turn: 1.2, push: 0.05, lens: 1.1, w: 0.9 },
  ],
  'the-crown': [
    { line: 0, t: 0.45, on: 'it', yaw: 30, pitch: -9, rise: 8, hold: 1.2, fill: 0.86, lift: 0.06, turn: -4, push: 0.05, lens: 1.05, w: 0.95 },
    { line: 1, t: 0.02, on: 'it', yaw: 12, pitch: -5, fill: 0.92, lift: 0.04, turn: -5, push: 0.08, lens: 1.15, w: 0.9 },
    { line: 2, t: 0.45, on: 'him', yaw: 0, pitch: 7, fill: 0.95, turn: 1.2, push: 0.05, lens: 1.1, w: 0.9 },
  ],
  evensong: [
    { line: 2, t: 0.30, on: 'it', yaw: 40, pitch: -12, rise: 16, hold: 4, fill: 1.0, lift: 0.18, turn: -2.6, push: 0.08, lens: 1.1, w: 1.35 },
  ],
};
// The six rivals (their lines are not spoken, but read at reading speed), each as he flies: the thief close by and quick round him; the old bank from right under its bow, hardly moving; the one of the gorge from as low as the eye
// can go; the lamplighter over the roofs; the one who comes out of the sun from far below; and the one who wore the number before him: straight on, and nearer, and nearer.
const rival = (a, b, c = {}) => [{ line: 0, t: 0, on: 'it', yaw: 62, pitch: -4, fill: 0.9, lift: 0.1, turn: 1.5, push: 0.1, lens: 1.1, w: 1.1, ...a }, { line: 0, t: 0.16, on: 'it', yaw: 50, pitch: -8, rise: 14, hold: 1.4, fill: 0.95, lift: 0.3, turn: -3, push: 0.08, lens: 1.15, w: 0.85, ...b }, { line: 1, t: 0.12, on: 'him', yaw: 4, pitch: 6, fill: 0.95, lift: 0.04, turn: 1.4, push: 0.06, lens: 1.1, w: 0.9, ...c }];
Object.assign(BEATS, {
  'rival-magpie': rival({ yaw: 74 }, { yaw: 60, pitch: -10, rise: 18, fill: 1.0, turn: -7, w: 1.05 }),
  'rival-tollgate': rival({ yaw: 50, pitch: -10, w: 1.3 }, { yaw: 44, pitch: -11, rise: 17, fill: 1.0, turn: -1.2, push: 0.14, w: 0.7 }),
  'rival-wren': rival({ yaw: 66, pitch: -10, w: 1.3 }, { yaw: 58, pitch: -5, rise: 14, fill: 0.9, turn: -5.5, w: 1.0 }, { pitch: 4 }),
  'rival-lamplighter': rival({ yaw: 60 }, { yaw: 48, pitch: -6, rise: 16, fill: 0.95, turn: -2.2, push: 0.12, w: 0.8 }, { pitch: 8 }),
  'rival-daybreak': rival({ yaw: 60, pitch: -10 }, { yaw: 52, pitch: -16, rise: 15, fill: 0.95, lift: 0.2, turn: -2.6, w: 0.9 }, { pitch: 3 }),
  'rival-oldseven': rival({ yaw: 40, pitch: -9, w: 1.3 }, { yaw: 30, pitch: -10, rise: 17, fill: 0.9, turn: -1.6, push: 0.30, lens: 1.3, w: 0.8 }, { yaw: 0, pitch: 5 }),
});
// the shot of this moment, or null
export function beatAt(id, line, f) { const L = BEATS[id]; if (!L || line < 0) return null; let b = null; for (const s of L) if (s.line < line || s.line === line && s.t <= f) b = s; return b; }
