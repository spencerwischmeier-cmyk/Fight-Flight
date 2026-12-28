// The airfield on Harrow and the lighthouses: where everything stands, and its shapes as plain lists of numbers.
// Nothing here touches the page or the graphics chip (tools/scenerybasetest.node.mjs runs it in plain Node);
// scenery.js turns the lists into one mesh for everything built and one set of points for every lamp.
//
// The airfield is laid out in its own two directions from the middle of the runway: u metres along the runway
// (the sea end is at -u on Harrow) and v metres across it. Everything built stands on the -v side.
// The paving (runway, taxiway, apron and their paint) is not geometry at all: the land's own shader paints it
// onto the levelled ground from these same numbers, so it can never flicker against the ground under it.

export const FIELD = {
  runL: 500, runW: 22,                  // the runway: half its length and half its width
  taxiV: -62, taxiW: 8, taxiL: 470,     // the taxiway beside it, and how far each way it runs
  links: [-462, 0, 462],                // where short lengths join the two
  apron: [-30, -110, 220, 40],          // the concrete in front of the hangars: middle u, v and half sizes
  // the ground levelled for all of it, as boxes (middle u, v and half sizes): the runway's strip and the block the
  // buildings stand on, with 170 m to spare round the paving for the coarse land of "Smoothest" (110 m behind the
  // buildings, where the hill climbs steeply and more would mean quarrying a cliff)
  flat: [[0, 0, 675, 195], [-30, -155, 460, 155]],
  names: ['05', '23'],                  // the runway's number at its sea end and at the other: its compass heading in tens of degrees
  skirt: 240,                           // metres over which the levelled ground runs back into the hillside
};

// the strokes of a figure 0 to 9: [side to side -1..1, up and down -1..1, lies down, stands up]
const FIGURES = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const STROKE = { a: [0, 1, 1, 0], g: [0, 0, 1, 0], d: [0, -1, 1, 0], b: [1, 0.5, 0, 1], c: [1, -0.5, 0, 1], f: [-1, 0.5, 0, 1], e: [-1, -0.5, 0, 1] };
export const strokes = n => [...FIGURES[n]].map(s => STROKE[s]);
const nameGLSL = name => [...name].flatMap((n, k) => strokes(n).map(([s, q, lies]) =>
  `bandK(up, ${(q * 8.2).toFixed(1)}, ${lies ? '0.8' : '4.1'}, inW.x) * bandK(s, ${((k ? 4 : -4) + s * 2).toFixed(1)}, ${lies ? '2.7' : '0.7'}, inW.y)`)).join(' + ');

// The same numbers as GLSL constants, for the land's shader.
export const FIELD_GLSL = `
const vec2 RUN = vec2(${FIELD.runL.toFixed(1)}, ${FIELD.runW.toFixed(1)});
const vec3 TAXI = vec3(${FIELD.taxiV.toFixed(1)}, ${FIELD.taxiW.toFixed(1)}, ${FIELD.taxiL.toFixed(1)});
const vec3 LINKS = vec3(${FIELD.links.map(v => v.toFixed(1)).join(', ')});
const vec4 APRON = vec4(${FIELD.apron.map(v => v.toFixed(1)).join(', ')});
float bandK(float x, float c, float hw, float k);
// the runway's number at each end, 18 m tall, painted to be read by whoever comes in over that end: how much of a pixel is paint
float runwayName(vec2 b, vec2 w) {
  float up = RUN.x - 65.0 - abs(b.x), s = b.x < 0.0 ? b.y : -b.y, c = 0.0;
  if (abs(up) > 12.0 + w.x || abs(s) > 9.0 + w.y) return 0.0;
  vec2 inW = 1.0 / w;
  if (b.x < 0.0) c = ${nameGLSL(FIELD.names[0])};
  else c = ${nameGLSL(FIELD.names[1])};
  return min(c, 1.0);
}
`;

const WALL = [0.42, 0.41, 0.38], ROOF = [0.22, 0.25, 0.24], DARK = [0.035, 0.04, 0.045], WHITE = [0.62, 0.62, 0.6];
const TANK = [0.55, 0.56, 0.55], HUT = [0.3, 0.33, 0.24], RED = [0.5, 0.07, 0.05], GLASS = [0.05, 0.07, 0.08], STEEL = [0.2, 0.2, 0.2];

// Where the airfield's things stand: kind, u, v, the height of the thing, and about how far it reaches.
export const PLAN = [
  { kind: 'hangar', u: -200, v: -176, h: 16, r: 34 }, { kind: 'hangar', u: -120, v: -176, h: 16, r: 34 }, { kind: 'hangar', u: -40, v: -176, h: 16, r: 34 },
  { kind: 'tower', u: 62, v: -178, h: 27, r: 8 },
  { kind: 'radar', u: 132, v: -186, h: 20, r: 10 },
  { kind: 'tank', u: 215, v: -152, h: 12, r: 11 }, { kind: 'tank', u: 245, v: -152, h: 12, r: 11 }, { kind: 'tank', u: 230, v: -180, h: 12, r: 11 },
  { kind: 'hut', u: -300, v: -122, h: 5.5, r: 10 }, { kind: 'hut', u: -300, v: -148, h: 5.5, r: 10 },
  { kind: 'hut', u: -274, v: -122, h: 5.5, r: 10 }, { kind: 'hut', u: -274, v: -148, h: 5.5, r: 10 },
];

// Everything about the airfield that is only numbers. `spot` is { x, z, height, heading } in world metres.
// parts: [{ kind, x, y, z, h, r }] with y the height of the middle of the thing above the sea.
export function layoutBase(spot) {
  const ax = Math.cos(spot.heading), az = Math.sin(spot.heading), y0 = spot.height;
  const at = (u, v) => ({ x: spot.x + ax * u - az * v, z: spot.z + az * u + ax * v });
  const parts = [{ kind: 'runway', ...at(0, 0), y: y0, h: 0, r: FIELD.runL }];
  for (const p of PLAN) { const w = at(p.u, p.v); parts.push({ kind: p.kind, x: w.x, y: y0 + p.h / 2, z: w.z, h: p.h, r: p.r }); }
  for (const p of parts) { p.x = Math.round(p.x * 10) / 10; p.z = Math.round(p.z * 10) / 10; p.y = Math.round(p.y * 10) / 10; }
  return { x: spot.x, z: spot.z, height: y0, heading: spot.heading, ax, az, at, parts };
}

// ---- shapes. A builder collects flat-sided solids as triangles: position, a normal facing outward, a colour and
// how much the face glows after dark (windows, an open hangar).
export function builder() {
  const pos = [], nor = [], tint = [], idx = [];
  let frame = { x: 0, z: 0, y: 0, ax: 1, az: 0 }, mid = [0, 0, 0];
  const world = p => [frame.x + frame.ax * p[0] - frame.az * p[2], frame.y + p[1], frame.z + frame.az * p[0] + frame.ax * p[2]];
  const face = (pts, col, glow = 0) => {                 // a flat face of three or four corners, given as [u, y, v]
    // (square to its two diagonals: right too for a face of which two corners fall together. Written out number by number, with no small lists made on the way: a tenth of the airfield's making was here)
    const many = pts.length, four = many === 4, a = pts[0], q = pts[1], b = four ? pts[2] : q, e = four ? pts[3] : pts[2], a0 = a[0], a1 = a[1], a2 = a[2];
    const x1 = b[0] - a0, y1 = b[1] - a1, z1 = b[2] - a2, x2 = four ? a0 + e[0] - q[0] - a0 : e[0] - a0, y2 = four ? a1 + e[1] - q[1] - a1 : e[1] - a1, z2 = four ? a2 + e[2] - q[2] - a2 : e[2] - a2;
    let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= l; ny /= l; nz /= l;
    let cx = 0, cy = 0, cz = 0; for (let i = 0; i < many; i++) { const p = pts[i]; cx += p[0]; cy += p[1]; cz += p[2]; }
    cx /= many; cy /= many; cz /= many;
    if (nx * (cx - mid[0]) + ny * (cy - mid[1]) + nz * (cz - mid[2]) < 0) { nx = -nx; ny = -ny; nz = -nz; }   // outward from the solid's middle
    const { x: fx, y: fy, z: fz, ax, az } = frame, n0 = ax * nx - az * nz, n2 = az * nx + ax * nz, c0 = col[0], c1 = col[1], c2 = col[2], o = pos.length / 3;
    for (let i = 0; i < many; i++) { const p = pts[i], u = p[0], v = p[2]; pos.push(fx + ax * u - az * v, fy + p[1], fz + az * u + ax * v); nor.push(n0, ny, n2); tint.push(c0, c1, c2, glow); }
    if (four) idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else idx.push(o, o + 1, o + 2);
  };
  const B = {
    pos, nor, tint, idx,
    at(x, z, y, ax = 1, az = 0) { frame = { x, z, y, ax, az }; return B; },
    // one corner with a normal of its own, for round things: its colour is the caller's to add
    point(p, n) { pos.push(...world(p)); nor.push(frame.ax * n[0] - frame.az * n[2], n[1], frame.az * n[0] + frame.ax * n[2]); },
    solid(u, y, v) { mid = [u, y, v]; return B; },          // the middle of the solid being built, for its normals
    face,
    // an upright box: middle (u, v), from y0 up to y1, su by sv; `top` false leaves it open above
    box(u, v, y0, y1, su, sv, col, glow = 0, top = true) {
      const a = u - su / 2, b = u + su / 2, c = v - sv / 2, d = v + sv / 2;
      B.solid(u, (y0 + y1) / 2, v);
      face([[a, y0, c], [b, y0, c], [b, y1, c], [a, y1, c]], col, glow); face([[a, y0, d], [b, y0, d], [b, y1, d], [a, y1, d]], col, glow);
      face([[a, y0, c], [a, y0, d], [a, y1, d], [a, y1, c]], col, glow); face([[b, y0, c], [b, y0, d], [b, y1, d], [b, y1, c]], col, glow);
      if (top) face([[a, y1, c], [b, y1, c], [b, y1, d], [a, y1, d]], col, 0);
      return B;
    },
    // a round thing of `n` sides whose radius changes from r0 at y0 to r1 at y1 (r1 = 0 makes a cone)
    drum(u, v, y0, y1, r0, r1, n, col, glow = 0) {
      B.solid(u, (y0 + y1) / 2, v);
      for (let k = 0; k < n; k++) {
        const t0 = k / n * 6.2832, t1 = (k + 1) / n * 6.2832, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
        const lo0 = [u + c0 * r0, y0, v + s0 * r0], lo1 = [u + c1 * r0, y0, v + s1 * r0];
        if (r1 > 0) face([lo0, lo1, [u + c1 * r1, y1, v + s1 * r1], [u + c0 * r1, y1, v + s0 * r1]], col, glow);
        else face([lo0, lo1, [u, y1, v]], col, glow);
      }
      return B;
    },
  };
  return B;
}

// The airfield's buildings, into a builder already set to the airfield's frame (B.at(x, z, height, ax, az)).
export function buildField(B) {
  for (const p of PLAN) {
    const { u, v } = p;
    if (p.kind === 'hangar') {
      // an arched shed, its open mouth toward the runway
      const prof = [[-30, 0], [-30, 9], [-21, 13.5], [-9, 16], [9, 16], [21, 13.5], [30, 9], [30, 0]], f = v + 22, b = v - 22;
      B.solid(u, 7, v);
      for (let k = 0; k < prof.length - 1; k++) {
        const p0 = prof[k], p1 = prof[k + 1];
        B.face([[u + p0[0], p0[1], b], [u + p1[0], p1[1], b], [u + p1[0], p1[1], f], [u + p0[0], p0[1], f]], k === 0 || k === 6 ? WALL : ROOF);
      }
      for (const [w, col, glow] of [[b, WALL, 0], [f, DARK, 0.35]]) {
        for (let k = 1; k < prof.length - 2; k++) B.face([[u + prof[0][0], 0, w], [u + prof[k][0], prof[k][1], w], [u + prof[k + 1][0], prof[k + 1][1], w]], col, glow);
        B.face([[u + prof[0][0], 0, w], [u + prof[6][0], prof[6][1], w], [u + prof[7][0], 0, w]], col, glow);
      }
    } else if (p.kind === 'tower') {
      B.box(u, v, -1, 20, 8, 8, WALL).box(u, v, 20, 25, 12, 12, GLASS, 1).box(u, v, 25, 26, 13.5, 13.5, ROOF).box(u, v, 26, 27, 2, 2, STEEL);
      B.box(u - 16, v + 4, -1, 6, 20, 12, WALL);              // the low block at its foot
    } else if (p.kind === 'radar') {
      B.box(u, v, -1, 7, 15, 15, WALL);
      // the dome: a ball of flat panels sitting in the roof
      const R = 8.5, cy = 11, rings = [-0.45, 0.1, 0.6, 1.05, 1.4];
      for (let k = 0; k < rings.length; k++) {
        const e0 = rings[k], e1 = rings[k + 1] ?? 1.5708;
        B.drum(u, v, cy + R * Math.sin(e0), cy + R * Math.sin(e1), R * Math.cos(e0), k === rings.length - 1 ? 0 : R * Math.cos(e1), 10, WHITE);
        B.solid(u, cy, v);
      }
    } else if (p.kind === 'tank') {
      B.drum(u, v, -1, 10, 11, 11, 12, TANK).drum(u, v, 10, 12, 11, 0, 12, WHITE);
    } else if (p.kind === 'hut') {
      B.box(u, v, -1, 3.5, 20, 10, HUT, 0, false);
      B.solid(u, 3, v);
      B.face([[u - 10, 3.5, v - 5], [u + 10, 3.5, v - 5], [u + 10, 5.5, v], [u - 10, 5.5, v]], ROOF); B.face([[u - 10, 3.5, v + 5], [u + 10, 3.5, v + 5], [u + 10, 5.5, v], [u - 10, 5.5, v]], ROOF);
      B.face([[u - 10, 3.5, v - 5], [u - 10, 3.5, v + 5], [u - 10, 5.5, v]], HUT); B.face([[u + 10, 3.5, v - 5], [u + 10, 3.5, v + 5], [u + 10, 5.5, v]], HUT);
    }
  }
  // masts for the lamps over the apron
  for (const u of MASTS) B.box(u, -152, -1, 18, 0.9, 0.9, STEEL);
  return B;
}
export const MASTS = [-240, -160, -80, 0, 80, 160];

// A lighthouse, into a builder set to its own spot: a white tower with a red band, a lit lantern and a cap.
export const LIGHTHOUSE = { h: 29, lamp: 25.5 };
export function buildLighthouse(B) {
  B.drum(0, 0, -3, 9, 4.2, 3.6, 8, WHITE).drum(0, 0, 9, 15, 3.6, 3.2, 8, RED).drum(0, 0, 15, 23.5, 3.2, 2.7, 8, WHITE);
  B.drum(0, 0, 23.5, 24, 3.8, 3.8, 8, STEEL).drum(0, 0, 24, 27, 2.1, 2.1, 8, GLASS, 1).drum(0, 0, 27, 29, 2.6, 0, 8, RED);
  return B;
}

// ---- lamps: [x, y, z, r, g, b, size in metres, seconds between flashes (0 = steady), where in the cycle it starts]
const WARM = [1, 0.82, 0.55], SODIUM = [1, 0.62, 0.28], GREEN = [0.2, 1, 0.45], REDL = [1, 0.12, 0.08], BLUE = [0.25, 0.45, 1], BEAM = [1, 0.96, 0.85];

// The four boxes left of the runway's sea end that show white to who is above their own angle and red to who is under it: [u, v, degrees].
// The way down the landing asks for (3.2 degrees, to 150 m in) shows two of each.
export const SLOPE_LAMPS = [[-FIELD.runL + 150, -33, 3.7], [-FIELD.runL + 150, -39, 3.37], [-FIELD.runL + 150, -45, 3.03], [-FIELD.runL + 150, -51, 2.7]];
// The bars of the approach lights out toward the sea: [u, height over the runway, half their width]. They stand level, like the runway's own lamps.
export const approachBars = () => Array.from({ length: 7 }, (_, i) => [-FIELD.runL - 60 * (i + 1), 1.9 - 0.15 * i, i === 4 ? 13.4 : 5]);
// (a lamp whose third number is 10 or more looks along the runway, both ways; 20 or more, only at who comes in from the sea;
// one whose second is under 0 is a box of the way down, and minus that is its angle)

// The airfield's lamps. `ground(x, z)` gives the height of the ground, for the approach lights that run out
// beyond the levelled pad.
export function fieldLamps(L, ground) {
  const out = [], y0 = L.height;
  const put = (u, v, y, col, size, period = 0, phase = 0) => { const w = L.at(u, v); out.push([w.x, y, w.z, col[0], col[1], col[2], size, period, phase]); };
  for (let u = -FIELD.runL; u <= FIELD.runL; u += 50) { put(u, -FIELD.runW - 2, y0 + 0.4, WARM, 2.6, 0, 10); put(u, FIELD.runW + 2, y0 + 0.4, WARM, 2.6, 0, 10); }
  for (let v = -20; v <= 20; v += 8) { put(-FIELD.runL - 4, v, y0 + 0.4, GREEN, 2.6, 0, 20); put(FIELD.runL + 4, v, y0 + 0.4, REDL, 2.6, 0, 10); }
  for (let u = -400; u <= 400; u += 25) put(u, 0, y0 + 0.2, u > 250 ? REDL : BEAM, 0.9, 0, 10);         // small ones let into its middle line, red where it ends
  approachBars().forEach(([u, y, half], i) => {            // approach lights running out toward the sea, one after another
    put(u, 0, y0 + y, BEAM, 3.4, 1.5, 20 + (i + 1) * 0.12);
    for (const v of half > 6 ? [-12.6, -9.8, -7, -4.6, -2.3, 2.3, 4.6, 7, 9.8, 12.6] : [-4.6, -2.3, 2.3, 4.6]) put(u, v, y0 + y, WARM, 1.5, 0, 20);
  });
  for (const [u, v, deg] of SLOPE_LAMPS) put(u - 0.6, v, y0 + 0.6, BEAM, 3.2, -deg, 0);
  for (let u = -450; u <= 450; u += 75) put(u, FIELD.taxiV - FIELD.taxiW - 2, y0 + 0.4, BLUE, 2.0);
  for (const u of MASTS) put(u, -151.2, y0 + 18.2, SODIUM, 5.5);
  put(-396, 62, y0 + 6.7, REDL, 1.6); put(404, 62, y0 + 6.7, REDL, 1.6); put(-317, 66, y0 + 14.4, REDL, 2.2);      // the windsocks, the landing beam's mast
  [86, 208, 330, 452].forEach((u, k) => put(u + (k % 2 ? -14.2 : 14.2), 82.4, y0 + 5.45, SODIUM, 2.2)); for (const u of [58, 76]) put(u, -156.8, y0 + 3.8, SODIUM, 1.5);      // (the posts beside the shelters and along the path: base-yard.js)
  for (const p of PLAN) {
    if (p.kind === 'hangar') { put(p.u - 18, p.v + 24.2, y0 + 11.7, SODIUM, 3); put(p.u + 18, p.v + 24.2, y0 + 11.7, SODIUM, 3); }
    else if (p.kind === 'tower') { put(p.u - 1, p.v - 3.4, y0 + 31.7, REDL, 3.6, 1.6, 0); put(p.u + 4.2, p.v + 1.5, y0 + 27.9, GREEN, 3, 4, 0.3); }
    else if (p.kind === 'radar') put(p.u, p.v, y0 + 20.5, REDL, 3);
    else if (p.kind === 'tank') put(p.u, p.v, y0 + 13, REDL, 2.6);
    else if (p.kind === 'hut') put(p.u - 3, p.v + 6.2, y0 + 2.5, SODIUM, 2);
  }
  return out;
}

// A lighthouse's two lamps: the slow sweep seen from miles off, and the glow of the lantern between flashes.
export function lighthouseLamps(spot, k = 0) {
  const y = spot.height + LIGHTHOUSE.lamp;
  return [[spot.x, y, spot.z, BEAM[0], BEAM[1], BEAM[2], 9, 5 + k * 1.3, k * 0.37], [spot.x, y, spot.z, WARM[0], WARM[1], WARM[2], 2.4, 0, 0]];
}
