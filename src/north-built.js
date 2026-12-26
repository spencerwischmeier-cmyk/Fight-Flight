// What people have built on Hoarfell (north.js): Candle Bay, a harbour of red and yellow houses under the mountains near the
// mouth of the Sound, and Farwatch, a station of domes, masts and huts on legs on a shelf that looks across at the glacier.
// Plain lists of numbers for the towns' own material (scenery.js), 1 draw call for all of it. Nothing here can be hit.
import { house, frameOf } from './town.js';
import { NORTH, TOWN, STATION, STATION_PADS } from './north.js';
import { townShapes, oneHouse, boat, cabin, HULLS } from './town-near.js';

const RED = [0.38, 0.055, 0.04], YELLOW = [0.55, 0.36, 0.08], WHITE = [0.62, 0.63, 0.64], SNOW = [0.70, 0.75, 0.82], WOOD = [0.20, 0.15, 0.11], STEEL = [0.17, 0.18, 0.19], BLUE = [0.10, 0.20, 0.30], TARRED = [0.10, 0.075, 0.055], ORANGE = [0.52, 0.17, 0.03], GREY = [0.36, 0.37, 0.38], DARK = [0.05, 0.055, 0.06];
const PANES = 2.4;                                          // (a face with this glow has windows: scenery.js)
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const placeOf = t => ({ x: NORTH.x + t.x, z: NORTH.z + t.z, inland: t.inland });
// a ball standing on the ground: rings of `n` sides
function ball(B, u, v, y, r, n, col) {
  let y0 = y, r0 = r * 0.72;
  for (const a of [-0.35, 0.15, 0.62, 1.06]) { const y1 = y + r * (0.7 + Math.sin(a)), r1 = r * Math.cos(a); B.drum(u, v, y0, y1, r0, r1, n, col); y0 = y1; r0 = r1; }
  B.drum(u, v, y0, y + r * 1.7, r0, 0, n, col);
}

// a mast: three legs drawn together, arms across
function mast(B, u, v, y, h, col) {
  B.drum(u, v, y - 2, y + h, 2.3 * Math.min(1, h / 45), 0.5, 3, col);
  for (const k of [0.55, 0.75, 0.92]) B.box(u, v, y + h * k, y + h * k + 0.5, 9 - 5 * k, 0.5, STEEL);
}

export function buildNorth(B, ground) {
  // ---- Candle Bay: u along the shore, v inland (the water at -v)
  {
    const t = placeOf(TOWN), f = frameOf(t), y = TOWN.height, rnd = mulberry(311), on = (u, v) => Math.max(3, ground(t.x + f.ax * u - f.az * v, t.z + f.az * u + f.ax * v));
    const T = townShapes(B, t), back = () => { T.pad(); return B.at(t.x, t.z, 0, f.ax, f.az); }, pick = l => l[Math.floor(rnd() * l.length)]; B.own = T.own; B.pad = T.pad;
    // a house of boards under snow, painted by town-paint.js like those of the harbour towns (roof 4 is snow)
    const boards = (u, v, g, w, d, eaves, wall, more) => oneHouse(T, { u, v, c: Math.cos(more?.turn ?? 0), s: Math.sin(more?.turn ?? 0), g, w, d, eaves, pitch: 0.85, wall, kind: 3, roof: 4, tone: SNOW, seed: 0.02 + 0.96 * ((u * 0.0371 + v * 0.0173 + 9) % 1), gable: false, dormers: 0, chimneys: 1, alone: true, ...more }, false);
    B.at(t.x, t.z, 0, f.ax, f.az);
    T.at(0, -14, 0).box(0, 0, -0.7, y + 0.35, 250, 26, WOOD, 9.4, 4, SNOW, 4.7);              // the quay, two piers, and boat sheds on legs
    for (const u of [-70, 45]) { T.at(u, -58, 0, 0, 1).box(0, 0, -0.7, y - 0.5, 66, 9, WOOD, 9.6, 4, SNOW, 4.2); for (let d = -30; d < 33; d += 9) for (const e of [-4.6, 4.6]) T.box(d, e, -0.7, y + 0.5, 0.4, 0.4, TARRED, 1, 0, null); } back();
    for (let k = 0; k < 6; k++) boards(-205 + k * 22 + (k > 2 ? 292 : 0), -8, y, 13, 17, 5, k % 3 ? RED : TARRED, { gable: true, chimneys: 0, pitch: 0.68, kind: 3 });
    for (let r = 0; r < 4; r++) for (let u = -190 + r * 22; u < 190 - r * 26;) {
      const w = 9 + rnd() * 5, v = 34 + r * 38 + (rnd() - 0.5) * 12, k = rnd();
      if (Math.abs(u + 6) > 24 || r !== 1) { const d = 7 + rnd() * 1.6, high = rnd() < 0.4, g = on(u, v), own = (u * 0.7548 + v * 0.5698 + 50) % 1; boards(u, v, g, Math.min(w, 12), d, high ? 5.7 : 3.4, (k < 0.5 ? RED : k < 0.82 ? YELLOW : k < 0.92 ? WHITE : BLUE).map(x => x * (0.75 + 0.4 * own)), { turn: (own - 0.5) * 0.35, dormers: high ? 0 : 1, chimneys: own > 0.7 ? 2 : 1, wing: own < 0.4 ? { x: (own < 0.2 ? -1 : 1) * w * 0.22, w: w * 0.4, d: 2.8, h: 2.3 } : undefined }); }
      u += w + 15 + rnd() * 14;
    }
    { const v = 74, g = on(0, v); T.at(0, v, g).hall({ w: 11, d: 24, eaves: 7, rise: 6.6, wall: WHITE, kind: 3, tone: SNOW, roof: 4, seed: 0.37, windows: 13, ends: 13, gable: true, over: 0.4, verge: 0.3 }); back().box(0, v - 15, g - 2, g + 17, 6, 6, WHITE, 0.1).drum(0, v - 15, g + 17, g + 34, 4.6, 0, 4, RED); }
    for (const [u, v, c] of [[-58, -52, RED], [-83, -70, YELLOW], [57, -44, WHITE], [58, -72, RED]]) { const seed = (u * 0.317 + 40) % 1; T.at(u, v, 0, 0, 1); boat(T, 15, 4.6, 1.8, 1.4, HULLS[(u + 90) % 6], seed); cabin(T, 2.6, 1.3, 3.2, 2.9, 2.9, seed); T.box(-4, 0, 1.3, 7.6, 0.2, 0.2, STEEL).box(-4, 0, 4.2, 4.5, 0.2, 3.6, STEEL); }
    for (let k = 0; k < 15; k++) { const u = -110 + k * 15.5 + rnd() * 5, v = -21 + rnd() * 15; T.at(u, v, y + 0.35, 0.9, 0.43); if (k % 3) for (let i = 0; i < 3; i++) T.box(i * 1.3, 0, 0, 0.4 * (1 + Math.floor(rnd() * 4)), 1.1, 0.8, pick([[0.05, 0.16, 0.34], [0.42, 0.33, 0.05], [0.13, 0.10, 0.07]]), 15.4); else T.blob(0, 0.3, 0, 1.6, 0.6, 1.1, [0.30, 0.12, 0.03], 7.4, rnd()); }
    back();
    for (const [u, v] of [[118, 26], [138, 30]]) B.drum(u, v, y - 3, y + 10, 8, 8, 20, GREY).drum(u, v, y + 10, y + 11.6, 8.1, 0, 20, SNOW);
  }
  // ---- Farwatch
  {
    const t = placeOf(STATION), f = frameOf(t), y = STATION.height;
    B.at(t.x, t.z, 0, f.ax, f.az);
    for (const [u, v, h] of [[62, 142, 30], [-72, 148, 24]]) mast(B, u, v, y, h, STEEL);       // two short masts for the weather
    for (const [u, v, w, c] of [[-70, 44, 46, ORANGE], [-8, 40, 58, ORANGE], [58, 46, 44, ORANGE], [-34, 74, 40, WHITE], [26, 78, 48, WHITE]]) {       // huts on legs, joined by a covered way
      B.box(u, v, y + 2.6, y + 8.4, w, 11, c, PANES).box(u, v, y + 8.4, y + 9.1, w + 0.8, 11.8, SNOW);
      for (const du of [-0.4, 0, 0.4]) for (const dv of [-4, 4]) B.box(u + du * w, v + dv, y - 2, y + 2.6, 1, 1, STEEL, 0, false);
    }
    B.box(-6, 60, y + 4, y + 7, 5, 24, GREY, 0).box(24, 42, y + 4, y + 7, 14, 4, GREY).box(-40, 42, y + 4, y + 7, 12, 4, GREY);
    house(B, 118, 62, y, 30, 40, 9, 5, GREY, SNOW, 0.10);                                    // the shed for the tractors
    for (let k = 0; k < 3; k++) B.drum(-126 + k * 15, 52, y - 2, y + 9, 5.5, 5.5, 9, ORANGE).drum(-126 + k * 15, 52, y + 9, y + 10.5, 5.5, 0, 9, SNOW);
    B.drum(-20, 4, y - 6, y + 0.9, 17, 17, 14, STEEL).drum(-20, 4, y + 0.9, y + 1, 17, 0, 14, ORANGE).drum(-20, 4, y + 1, y + 1.2, 13, 0, 14, DARK);   // where a helicopter lands
    B.drum(70, 104, y - 1, y + 7, 1.6, 1.2, 6, STEEL); B.drum(70, 104, y + 7, y + 11, 1, 9, 12, WHITE);        // a dish, looking up
    // last of all what stands on the level places of a fight's targets (STATION_PADS) while nobody fights here: two domes and the great
    // mast. scenery.js leaves everything from here on out of the picture when they are the enemy's (north.standIns(false)).
    B.standFrom = B.idx.length;
    for (const [what, u, v] of STATION_PADS) {
      if (what === 'dome') { B.drum(u, v, y - 4, y + 5, 12, 11.4, 12, GREY, 0); ball(B, u, v, y + 4, 15, 12, WHITE); }
      else if (what === 'mast') mast(B, u, v, y, 62, ORANGE);
    }
  }
  B.pad();
  return B;
}

// Their lamps, in base.js's form: [x, y, z, r, g, b, size, seconds between flashes, where in the cycle]
export function northLamps(ground) {
  const out = [], AMBER = [1, 0.62, 0.28], WARM = [1, 0.80, 0.52], RED1 = [1, 0.12, 0.08], GREEN = [0.2, 1, 0.45], COOL = [0.75, 0.9, 1];
  const put = (t, u, v, h, c, size, period = 0, phase = 0) => { const p = placeOf(t), f = frameOf(p); out.push([p.x + f.ax * u - f.az * v, h, p.z + f.az * u + f.ax * v, ...c, size, period, phase]); };
  const y = TOWN.height, s = STATION.height;
  for (let u = -110; u <= 110; u += 44) put(TOWN, u, -24, y + 7, AMBER, 3);
  for (let r = 0; r < 4; r++) for (let u = -150 + r * 26; u < 160 - r * 26; u += 58) put(TOWN, u, 50 + r * 38, y + 7 + r * 1.5, r % 2 ? WARM : AMBER, 2.2);
  put(TOWN, -70, -90, y + 3, GREEN, 4.5, 3, 0.1); put(TOWN, 45, -90, y + 3, RED1, 4.5, 3, 0.6);
  put(STATION, 10, 150, s + 63, RED1, 4, 2, 0); out[out.length - 1].standIn = true; put(STATION, 62, 142, s + 31, RED1, 3, 2, 0.3); put(STATION, -72, 148, s + 25, RED1, 3, 2, 0.6);
  for (const [u, v] of [[-70, 34], [-8, 30], [58, 36], [-34, 64], [26, 68], [100, 40]]) put(STATION, u, v, s + 9, COOL, 2.6);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; put(STATION, -20 + Math.cos(a) * 16, 4 + Math.sin(a) * 16, s + 1.8, GREEN, 1.6); }
  return out;
}
