// How big his jet is to what it flies past, in one place (Dec 30: "I need to be able to get closer to objects before it registers as me hitting the object"). Plain numbers: nothing is imported, so everybody may ask.
// Metres from its middle to its side: half its wings when it is level, no more than its body when it stands on a wing tip. A little less than is drawn: a hair's breadth is a miss, not a hit.
// f: the flight ({ right, span }: span, from tip to tip, is set by main.js for the aircraft he flies)
export const reach = f => {
  const r = f.right, half = (f.span ?? 13.4) / 2; if (!r) return 0.88 * half;
  return Math.min(11, Math.max(3, 0.88 * half * Math.hypot(r.x, r.z) + 2.4 * Math.abs(r.y)));
};
// How high what grows on the ground stands at a place, by a country's own lists of what is sown there (AREA.scatter: { size: [least, most], where(x, z, h, slope) }): metres, 0 where nothing taller than a man's house does.
// `h` its ground, `slope` how steep it is there. (AREA.woodHigh: the closed forest is part of the height already, and only single great trees stand out of its roof)
export function grownAt(A, x, z, h, slope) {
  if (A.woodHigh) return A.woodHigh(x, z) > 2 ? 8 : 0; let top = 0; if (!A.scatter) return top;
  for (const s of A.scatter) { const most = s.size?.[1] ?? 0; if (most < 7 || most <= top || !s.where) continue; if (s.where(x, z, h, slope) > 0.25) top = s.size[0] + 0.7 * (most - s.size[0]); }
  return top;
}
