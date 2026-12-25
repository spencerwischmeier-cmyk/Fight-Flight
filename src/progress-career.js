// A pilot's career: ten grades from cadet up, by what the saved record says has been done, and the run through the
// gorge. Pure logic with no page in it (tools/careertest.node.mjs). progress.js keeps the grade and pays for a new one;
// hangar.js shows it (the nameplate, the Record tab, the card when a pilot rises).
//
// Merit is counted afresh from the record every time and everything in it only ever grows, so a grade is never lost,
// nothing runs out, and there is nothing to come back for on a given day.

export const MERIT = {
  kill: 10,                                    // each aircraft, ship or gun post brought down
  minute: 3,                                   // each minute flown
  medal: 60,
  mission: 150, again: 30,                     // a mission, a duel or a daily sortie won: the first time, and each time after
  rank: { S: 100, A: 60, B: 30, C: 0 },        // the best rank on it
  proving: { bronze: 20, silver: 40, gold: 70 },
};

// `at`: the merit it takes; `pay`: credits, once. An hour's flying is worth 1,000 to 1,500, with the first hour, when every
// win and medal is new, worth more: a cadet is a wingman after a flight or two, the last grade takes a dozen hours.
export const GRADES = [
  { name: 'Cadet', at: 0, pay: 0 },
  { name: 'Wingman', at: 150, pay: 150 },
  { name: 'Pilot', at: 500, pay: 250 },
  { name: 'Senior pilot', at: 1100, pay: 350 },
  { name: 'Section lead', at: 2000, pay: 450 },
  { name: 'Flight lead', at: 3200, pay: 600 },
  { name: 'Squadron lead', at: 4800, pay: 750 },
  { name: 'Wing lead', at: 7000, pay: 900 },
  { name: 'Group lead', at: 10000, pay: 1050 },
  { name: 'Air chief', at: 14000, pay: 1500 },
];
export const GRADE_PAY = GRADES.reduce((n, g) => n + g.pay, 0);      // all of them together: paid once in a pilot's life

const n = v => (Number.isFinite(v) && v > 0 ? v : 0);
export function merit(r) {
  const s = r?.stats ?? {};
  let m = (n(s.missileKills) + n(s.gunKills)) * MERIT.kill + Math.floor(n(s.time) / 60) * MERIT.minute + Object.keys(r?.medals ?? {}).length * MERIT.medal;
  for (const v of Object.values(r?.missions ?? {})) {
    if (!(v?.cleared > 0)) continue;
    m += MERIT.mission + (v.cleared - 1) * MERIT.again + (MERIT.rank[v.rank] ?? 0);
  }
  for (const v of Object.values(r?.proving ?? {})) m += MERIT.proving[v] ?? 0;
  return m;
}
export const gradeFor = points => { let i = 0; while (i + 1 < GRADES.length && points >= GRADES[i + 1].at) i++; return i; };
// Where a pilot stands: { grade (0 to 9), name, merit, next (the grade above, or null), togo, part (0 to 1 of the way there) }.
// `held` is the grade the record holds: a rise is given out at the end of a flight, never in the middle of one.
export function standing(r, held = r?.grade) {
  const points = merit(r), grade = Math.min(GRADES.length - 1, Number.isInteger(held) && held >= 0 ? held : gradeFor(points));
  const g = GRADES[grade], next = GRADES[grade + 1] ?? null;
  return { grade, name: g.name, merit: points, next, togo: next ? Math.max(0, next.at - points) : 0, part: next ? Math.min(1, Math.max(0, (points - g.at) / (next.at - g.at))) : 1 };
}

// The badge of a grade, drawn (an SVG as text): a cadet's empty diamond; one to three chevrons; one to three bars under a
// diamond; the same under wings. Our own drawing: it is no air force's.
export function insignia(grade, size = 44) {
  const tier = grade <= 0 ? 0 : Math.min(3, Math.ceil(grade / 3)), count = grade <= 0 ? 0 : (grade - 1) % 3 + 1, out = [];
  const gem = (y, r, solid) => `<path d="M24 ${y - r}L${24 + r} ${y}L24 ${y + r}L${24 - r} ${y}Z"${solid ? ' fill="currentColor"' : ''}/>`;
  if (tier === 0) out.push(gem(24, 11, false));
  if (tier === 1) for (let i = 0; i < count; i++) { const y = 24 + (count - 1) * 5 - i * 10; out.push(`<path d="M9 ${y + 7}L24 ${y - 5}L39 ${y + 7}"/>`); }
  if (tier >= 2) {
    out.push(gem(13, 7, true));
    if (tier === 3) out.push('<path d="M14 15C10 11 6 10 2 10C4 15 9 18 15 18M34 15C38 11 42 10 46 10C44 15 39 18 33 18"/>');
    for (let i = 0; i < count; i++) out.push(`<path d="M10 ${27 + i * 7}H38"/>`);
  }
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${out.join('')}</svg>`;
}

// The length of the gorge, flown low. `line` is the scenery's list of points down its middle, sea to sea. step() is told
// where the jet is a few times a second and says true once, when it comes out of one end having gone in at the other,
// below the rim all the way (a second or two over it is forgiven).
export class GorgeRun {
  constructor(line) { this.line = line; this.reset(); this.done = false; }
  reset() { this.from = -1; this.at = -1; this.lost = 0; }
  step(x, y, z, dt = 0.25) {
    const L = this.line, last = L.length - 1;
    if (this.done || last < 20) return false;
    // the nearest point: anywhere at all while outside, near the last one found while inside
    const a = this.at < 0 ? 0 : Math.max(0, this.at - 8), b = this.at < 0 ? last : Math.min(last, this.at + 8);
    let best = Infinity, i = -1;
    for (let k = a; k <= b; k++) { const dx = L[k].x - x, dz = L[k].z - z, d = dx * dx + dz * dz; if (d < best) { best = d; i = k; } }
    const p = L[i], reach = p.width * 0.5 + 220, inside = best < reach * reach && y < p.floor + 260;
    if (!inside) { if (this.at >= 0 && (this.lost += dt) > 2.5) this.reset(); return false; }
    this.lost = 0;
    if (this.from < 0) {                       // it only counts from an end
      if (i <= 6) this.from = 0; else if (i >= last - 6) this.from = last; else return false;
    }
    this.at = i;
    if (Math.abs(i - this.from) < last - 6) return false;
    this.reset(); this.done = true;
    return true;
  }
}
