// How the eye goes at the great foes, by hand, to the recorded voice (round 41). Everywhere else it follows rules (glance() in briefing-table.js); here each of the five has its own few shots: from low over the table, looking
// up at it; first at the place where it is not yet, then it stands there; along its side while its weak places are named; and at the last word him, very small, before it.
//   line, t: when (the line that is read, and how far through it, 0 to 1: the pauses of the recording); the shot holds until the next one
//   on: what it is about: 'it' (the great one, or the room it will take), 'him' (the great one and him before it), 'place' (a stretch of the table: at, r)
//   yaw: which way, in degrees from the line that he flies in on (0: from behind him); pitch: under 0 the eye looks up
//   fill: how much of the free part of the screen it takes (over 1: it goes over the edge); lift: how high in it, -1 to 1
//   turn, push: degrees a second it goes round, and how much nearer it comes in ten seconds; lens: how long; w: how quickly the eye goes there (1.55 the usual)
// Pure data and sums; no page, no three.js.
export const BEATS = {
  nightwharf: [
    { line: 0, t: 0, on: 'it', yaw: 64, pitch: 3, fill: 0.86, lift: 0, turn: 1.4, push: 0.10, lens: 1.1, w: 1.1 },
    { line: 0, t: 0.53, on: 'it', yaw: 52, pitch: -9, fill: 1.2, lift: 0.06, turn: -3.2, push: 0.10, lens: 1.05, w: 0.85 },
    { line: 1, t: 0.02, on: 'it', yaw: 24, pitch: -5, fill: 1.0, lift: 0.04, turn: -2.4, push: 0.05, lens: 1.2, w: 0.8 },
    { line: 1, t: 0.52, on: 'him', yaw: 2, pitch: 6, fill: 0.98, lift: 0.08, turn: 1.2, push: 0.06, lens: 1.1, w: 0.9 },
  ],
  'old-patience': [
    { line: 0, t: 0, on: 'it', yaw: 70, pitch: 5, fill: 0.9, turn: 1.6, push: 0.1, lens: 1.1, w: 1.1 },
    { line: 0, t: 0.30, on: 'it', yaw: 58, pitch: -7, fill: 1.2, lift: 0.06, turn: -3, push: 0.08, lens: 1.05, w: 0.85 },
    { line: 1, t: 0.02, on: 'it', yaw: 22, pitch: -3, fill: 1.05, lift: 0.04, turn: -2.6, push: 0.08, lens: 1.25, w: 0.8 },
    { line: 2, t: 0.02, on: 'him', yaw: 0, pitch: 7, fill: 0.95, turn: 1.2, push: 0.05, lens: 1.1, w: 0.9 },
  ],
  'the-ferryman': [
    { line: 0, t: 0.42, on: 'it', yaw: 60, pitch: 4, fill: 0.92, turn: 1.6, push: 0.12, lens: 1.1, w: 1.0 },
    { line: 1, t: 0.02, on: 'it', yaw: 48, pitch: -9, fill: 1.25, lift: 0.04, turn: -3, push: 0.08, lens: 1.05, w: 0.85 },
    { line: 2, t: 0.02, on: 'it', yaw: 20, pitch: -6, fill: 1.12, lift: 0.04, turn: -2.4, push: 0.10, lens: 1.25, w: 0.8 },
    { line: 2, t: 0.58, on: 'him', yaw: 0, pitch: 7, fill: 0.95, turn: 1.2, push: 0.05, lens: 1.1, w: 0.9 },
  ],
  'the-stairkeeper': [
    { line: 0, t: 0, on: 'it', yaw: 66, pitch: 6, fill: 0.9, turn: 1.4, push: 0.1, lens: 1.1, w: 1.1 },
    { line: 0, t: 0.29, on: 'it', yaw: 56, pitch: -6, fill: 1.2, lift: 0.05, turn: -4, push: 0.08, lens: 1.05, w: 0.85 },
    { line: 1, t: 0.02, on: 'it', yaw: 18, pitch: -3, fill: 1.05, turn: -2.6, push: 0.06, lens: 1.25, w: 0.8 },
    { line: 2, t: 0.04, on: 'him', yaw: 0, pitch: 7, fill: 0.95, turn: 1.2, push: 0.05, lens: 1.1, w: 0.9 },
  ],
  evensong: [
    { line: 2, t: 0.50, on: 'it', yaw: 40, pitch: -8, fill: 1.1, lift: 0.05, turn: -2.6, push: 0.08, lens: 1.1, w: 0.9 },
  ],
};
// the shot of this moment, or null
export function beatAt(id, line, f) { const L = BEATS[id]; if (!L || line < 0) return null; let b = null; for (const s of L) if (s.line < line || s.line === line && s.t <= f) b = s; return b; }
