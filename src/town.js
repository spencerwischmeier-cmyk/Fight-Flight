// The two harbour towns (Harrow and Stonewake), the country round them, and the trees: where everything stands and
// its shapes as plain lists of numbers. Nothing here touches the graphics chip (tools/scenerytowntest.node.mjs runs it
// in plain Node); scenery.js turns the lists into meshes, using the builder and the land shader the airfield uses.
//
// (What the towns themselves are made of: town-plan.js says where every house stands, town-near.js shapes it, town-paint.js paints it, town-mesh.js
// puts it on the graphics chip, town-lamps.js lights it. Here: where the towns are, their quays, the roads and the country round them.)
// A town is laid out from the middle of its waterfront: u metres along the shore, v metres inland (the sea is at -v).
// What is built is geometry; the fields, streets, roads and the dark of the woods are painted by the land's own shader
// (COUNTRY_GLSL), so they cannot flicker against the ground and fade properly with distance. The trees are one set of
// instances that follows the camera: the graphics chip works out where each stands, from the island's heights and the
// same woods the ground is painted with, so nothing is built or sent while flying.

// Where each town is (the shore's middle), which way is inland (radians, 0 along +X), the level it stands on, and the
// roads out of it: found once by a search over the islands' heights and written down here (the islands never change).
export const TOWNS = [
  { island: 'Harrow', name: 'Harrow Quay', x: 34149, z: 30523, inland: 5.306, height: 6, seed: 5, cranes: [-232, 171, 211], tanks: 5,
    roads: [[[34400, 30380], [34700, 30680], [34940, 31160], [35120, 31340], [35360, 31460], [35720, 31460], [36080, 31640], [37220, 31640], [37640, 31460]]],
    lanes: [[[35550, 31460], [35566, 31540]]], hamlet: { road: [35372, 31460, 35712, 31460], jetty: [35566, 31536, 35574, 31618] } },      // (a lane is a road without traffic; the hamlet lies along the road to the airfield)
  { island: 'Stonewake', mirror: true, name: 'Stonewake Harbour', x: 23411, z: 12886, inland: 5.69, height: 6, seed: 9, cranes: [-232, 198], tanks: 3,
    roads: [[[23625, 12713], [24080, 13010]], [[23775, 13013], [23963, 13125], [24225, 13388], [24413, 13500]]] },
];
export const PAD = { along: 310, across: 135, mid: 130, skirt: 170 };      // the ground levelled for a town: half sizes, and how far inland its middle is
// the concrete along the water: from u -280 to 280, back at v 22; its front is at v -98 where the cranes are, and in the middle the old fishing harbour bites into it as far as v -50
export const QUAY = { half: 280, front: -98, back: 22, inner: -50, basin: [-185, 95] };
export const frontAt = u => (u > QUAY.basin[0] && u < QUAY.basin[1] ? QUAY.inner : QUAY.front);
export const PIERS = [{ u: -150, half: 4.5, end: -205 }, { u: 40, half: 6.5, end: -243 }];
// The harbour has been dredged: no beach in front of the quay and no surf inside the breakwater, but fourteen metres of water. Call it after the town's ground is levelled.
export function dredge(isl, t) {
  const { n, cell, h, radius } = isl, f = frameOf(t), n1 = n + 1, x = t.x - isl.x, z = t.z - isl.z, reach = 640, clip = a => Math.min(n, Math.max(0, a)), [b0, b1] = QUAY.basin;
  for (let j = clip(Math.floor((z + radius - reach) / cell)); j <= clip(Math.ceil((z + radius + reach) / cell)); j++) for (let i = clip(Math.floor((x + radius - reach) / cell)); i <= clip(Math.ceil((x + radius + reach) / cell)); i++) {
    const dx = i * cell - radius - x, dz = j * cell - radius - z, u = dx * f.ax + dz * f.az, v = dz * f.ax - dx * f.az, o = j * n1 + i;
    if (v > (u > b0 - 34 && u < b1 + 34 ? -20 : -68)) continue;      // (the coarse grid slopes up from here to the town: all of that slope lies under the concrete)
    const out = Math.hypot(Math.max(-262 - u, u - 296, 0), Math.max(-385 - v, 0)), k = Math.max(0, 1 - out / 130);
    h[o] = Math.min(h[o], h[o] + (-15 - h[o]) * k * k * (3 - 2 * k));
  }
}
export const STACK = { u: 214, v: 6, high: 34 };                              // the power house on the quay: where its middle is, and how high its chimney
export const SEGS = 14;                                                     // the most lengths of road one island can have

export const frameOf = t => ({ ax: Math.sin(t.inland), az: -Math.cos(t.inland) });   // +u along the shore, +v inland
export const spotOf = (t, u, v) => { const f = frameOf(t); return { x: t.x + f.ax * u - f.az * v, z: t.z + f.az * u + f.ax * v }; };
export function roadSegments(t) {                                            // [x0, z0, x1, z1] in world metres
  const out = [];
  for (const r of [...t.roads, ...(t.lanes ?? [])]) for (let i = 1; i < r.length; i++) out.push([...r[i - 1], ...r[i]]);
  return out;
}

const CONCRETE = [0.36, 0.355, 0.34], STEEL = [0.16, 0.17, 0.18], SHED = [0.30, 0.34, 0.36];
const QUAYSIDE = [0.222, 0.210, 0.190];      // (concrete that has stood forty years by the sea)
const TANK = [0.30, 0.315, 0.29], WHITE = [0.47, 0.475, 0.46], RED = [0.5, 0.07, 0.05], ROCK = [0.16, 0.15, 0.14];

// A house (or a shed, or a whole row of houses): walls and a ridged roof, the ridge along its longer side.
// `rough` leaves out the ends of the roof's shape and the windows, for the far version.
export function house(B, u, v, y, w, d, h, roof, wall, tile, glow) {
  const a = u - w / 2, b = u + w / 2, c = v - d / 2, e = v + d / 2, t = y + h, r = t + roof;
  B.solid(u, y + h / 2, v);
  B.face([[a, y - 4, c], [b, y - 4, c], [b, t, c], [a, t, c]], wall, glow); B.face([[a, y - 4, e], [b, y - 4, e], [b, t, e], [a, t, e]], wall, glow);
  if (w >= d) {
    B.face([[a, y - 4, c], [a, y - 4, e], [a, t, e], [a, t, c]], wall, glow); B.face([[b, y - 4, c], [b, y - 4, e], [b, t, e], [b, t, c]], wall, glow);
    B.face([[a, t, c], [b, t, c], [b, r, v], [a, r, v]], tile); B.face([[a, t, e], [b, t, e], [b, r, v], [a, r, v]], tile);
    B.face([[a, t, c], [a, t, e], [a, r, v]], wall); B.face([[b, t, c], [b, t, e], [b, r, v]], wall);
  } else {
    B.face([[a, y - 4, c], [a, y - 4, e], [a, t, e], [a, t, c]], wall, glow); B.face([[b, y - 4, c], [b, y - 4, e], [b, t, e], [b, t, c]], wall, glow);
    B.face([[a, t, c], [a, t, e], [u, r, e], [u, r, c]], tile); B.face([[b, t, c], [b, t, e], [u, r, e], [u, r, c]], tile);
    B.face([[a, t, c], [b, t, c], [u, r, c]], wall); B.face([[a, t, e], [b, t, e], [u, r, e]], wall);
  }
}

export const CRANES = [[0.31, 0.15, 0.058], [0.10, 0.17, 0.22], [0.33, 0.21, 0.05]];      // (not all of one maker)
// A dockside crane: four legs on the quay, a portal, a tall frame and a long arm out over the water. 38 m at the top.
function crane(B, u, v, y, n = 0) {
  const CRANE = CRANES[n % 3];
  for (const du of [-7, 7]) for (const dv of [-8, 8]) B.box(u + du, v + dv, y, y + 24, 1.3, 1.3, CRANE, 0, false);
  for (const dv of [-8, 8]) B.box(u, v + dv, y + 12, y + 13.4, 15, 1.2, CRANE);
  for (const du of [-7, 7]) B.box(u + du, v, y + 23, y + 24.6, 1.4, 17, CRANE);
  for (const du of [-3, 3]) B.box(u + du, v - 22, y + 25, y + 26.8, 0.9, 74, CRANE);         // the arm: 59 m out from the legs' middle
  B.box(u, v - 59, y + 25, y + 26.6, 7, 1, CRANE).box(u, v + 10, y + 24.6, y + 29.5, 9, 8, SHED, 0);
  B.box(u, v - 6, y + 26.8, y + 36, 1.2, 1.2, CRANE).box(u, v - 3, y + 34.6, y + 36, 1, 7, CRANE);
  const out = u > 100 ? -26 : -12, low = u > 100 ? 17 : 7;                      // (the cab runs out along the arm with what hangs under it; those over the ship are at work: town-near.js, `atWork`)
  B.box(u, v + out - 4, y + 21.6, y + 25, 3.2, 3.4, WHITE, 0.5).box(u, v + out, y + low, y + low + 2.6, 12.2, 2.44, n % 2 ? [0.05, 0.14, 0.24] : [0.33, 0.33, 0.31]).box(u, v + out, y + low + 2.7, y + low + 3.3, 12, 1.4, [0.40, 0.27, 0.05]);
  for (const e of [-4.5, 4.5]) B.face([[u + e - 0.06, y + low + 3.3, v + out], [u + e + 0.06, y + low + 3.3, v + out], [u + e * 0.5 + 0.06, y + 25, v + out], [u + e * 0.5 - 0.06, y + 25, v + out]], STEEL);
  B.solid(u, y + 30, v - 6); B.face([[u - 0.3, y + 36, v - 6], [u + 0.3, y + 36, v - 6], [u + 0.3, y + 26.8, v - 52], [u - 0.3, y + 26.8, v - 52]], STEEL);      // the stay
}

// The quay with its piers and breakwater, the cranes, the power house's chimney and the fuel tanks, into a builder set to the town's frame.
// All the rest of a town is town-plan.js (where) and town-near.js (what). `far` gives the tanks fewer sides.
export function buildQuay(B, t, far = false) {
  B.at(t.x, t.z, 0, Math.sin(t.inland), -Math.cos(t.inland));
  const y = t.height, q = QUAY;
  // (their tops are slabs with tar between them, rails, a painted edge: TOWN_WEAR)
  const paved = -12, top = (a, b, c, d, h) => B.face([[a, h, c], [b, h, c], [b, h, d], [a, h, d]], QUAYSIDE, paved);
  for (const [a, b, c, d] of [[-q.half, q.half, q.inner, q.back], [-q.half, q.basin[0], q.front, q.inner], [q.basin[1], q.half, q.front, q.inner]]) { B.box((a + b) / 2, (c + d) / 2, -0.7, y + 0.4, b - a, d - c, QUAYSIDE, -30, false); top(a, b, c, d, y + 0.4); }
  for (const p of PIERS) { B.box(p.u, (p.end + q.inner) / 2, -0.7, y - 0.6, p.half * 2, q.inner - p.end, QUAYSIDE, -30, false); top(p.u - p.half, p.u + p.half, p.end, q.inner + 0.5, y - 0.6); }
  for (const [u0, v0, u1, v1] of [[q.half - 8, q.front + 20, q.half + 40, q.front - 170], [q.half + 40, q.front - 170, q.half - 60, q.front - 290]]) {
    const L = Math.hypot(u1 - u0, v1 - v0), nx = -(v1 - v0) / L, nz = (u1 - u0) / L, w = 10, foot = -0.7, top = 5;      // (nothing goes deeper than the troughs of the waves: the sea is drawn behind what is built)
    B.solid((u0 + u1) / 2, -4, (v0 + v1) / 2);
    const at = (s, k, h) => [s ? u1 + nx * k : u0 + nx * k, h, s ? v1 + nz * k : v0 + nz * k];
    B.face([at(0, -w, foot), at(1, -w, foot), at(1, -4, top), at(0, -4, top)], ROCK, -50); B.face([at(0, w, foot), at(1, w, foot), at(1, 4, top), at(0, 4, top)], ROCK, -50);
    B.face([at(0, -4, top), at(1, -4, top), at(1, 4, top), at(0, 4, top)], CONCRETE); B.face([at(1, -w, foot), at(1, w, foot), at(1, 4, top), at(1, -4, top)], ROCK, -50);
  }
  B.drum(q.half - 60, q.front - 290, 4, 13, 2.2, 1.6, far ? 4 : 8, RED);
  if (far) t.cranes.forEach((u, n) => crane(B, u, q.front + 16, y + 0.4, n));      // (near by they are made of girders: town-near.js)
  B.drum(STACK.u + 6, STACK.v, y + 8, y + STACK.high, 2.4, 1.6, far ? 4 : 10, [0.24, 0.11, 0.07]);
  for (let k = 0; k < t.tanks; k++) {
    const u = q.half + 4 - (k % 2) * 30, v = q.back + 32 + Math.floor(k / 2) * 32;
    if (far) { B.drum(u, v, y - 3, y + 12, 12, 12, 8, TANK); continue; }
    const o = B.pos.length / 3, n = 28;                      // (round, so shaded round; the flat cone of its roof over it, a rail round that, and the stair that winds up its side)
    for (let i = 0; i <= n; i++) { const a = i / n * 6.28319, c = Math.cos(a), s = Math.sin(a); for (const h of [y - 3, y + 11]) { B.point([u + 12 * c, h, v + 12 * s], [c, 0, s]); B.tint.push(...TANK, 0); } }
    for (let i = 0; i < n; i++) B.idx.push(o + i * 2, o + i * 2 + 2, o + i * 2 + 3, o + i * 2, o + i * 2 + 3, o + i * 2 + 1);
    B.drum(u, v, y + 11, y + 12.6, 12.2, 0, 28, [0.27, 0.275, 0.255]); B.solid(u, y, v);
    for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.13, b = a + 0.13, h = y + i * 1.24, P = (t, r, q) => [u + r * Math.cos(t), q, v + r * Math.sin(t)]; B.face([P(a, 12.05, h), P(b, 12.05, h + 1.24), P(b, 13.1, h + 1.24), P(a, 13.1, h)], STEEL); B.face([P(a, 13.1, h + 1.0), P(b, 13.1, h + 2.24), P(b, 13.1, h + 2.4), P(a, 13.1, h + 1.16)], STEEL); }
  }
  return B;
}

// ---- the country, for the land's shader and the trees' (both must agree, or trees would stand in the plough).
// f is metres along the shore and inland from the town (u, v), warped a little so no field is quite square.
// What time has done to all of it, for the land's shader where it draws what is built (alb, p, mid, fine, big and glow are its own)
export const TOWN_WEAR = `
  float seenT = fwidth(vWorld.x) + fwidth(vWorld.z) + fwidth(vWorld.y);      // (about how many metres a pixel covers)
  if (glow < -40.0) {                                        // the side of a breakwater: broken stone tipped anyhow, dark between, weed on the lowest
    vec2 w1 = normalize(vec2(-Ng.z, Ng.x) + 1e-4), on = vec2(dot(p, w1), vWorld.y * 1.45) / 1.6, ci = floor(on), cf = fract(on), who = vec2(0.5); float d1 = 9.0, d2 = 9.0, near1 = 1.0 - smoothstep(1.0, 3.0, seenT);
    if (near1 > 0.0) for (int k = 0; k < 9; k++) { vec2 o = vec2(float(k % 3) - 1.0, float(k / 3) - 1.0), at1 = mod(ci + o, 997.0), h = fract(sin(vec2(dot(at1, vec2(12.71, 31.17)), dot(at1, vec2(26.95, 18.33)))) * 4375.85); float q = length(o + h - cf); if (q < d1) { d2 = d1; d1 = q; who = h; } else d2 = min(d2, q); }
    float grit = textureLod(uNoise, on / 3.1, log2(max(seenT, 0.03) * 52.0)).g; alb *= 0.75 + 0.6 * grit;
    alb = mix(alb, alb * (0.55 + 0.85 * who.x) * (1.25 - 0.80 * d1) * (0.80 + 0.45 * smoothstep(0.7, 0.1, cf.y - 0.4 * who.y)) * (1.0 - 0.55 * smoothstep(0.16 + 0.22 * who.y + 0.4 * (grit - 0.5), 0.0, d2 - d1)), near1); Ng = normalize(Ng + vec3(who.x - 0.5, 0.4 * (cf.y - 0.5), who.y - 0.5) * 1.3 * near1);
    alb = mix(alb, vec3(0.022, 0.028, 0.014), 0.85 * smoothstep(1.7, 0.5, vWorld.y + 0.9 * (who.y - 0.5))); glow = 0.0;
  } else if (glow < -20.0) {                                 // the wall of a quay: cast in lengths and lifts, lime run out of its joints, rust under the rings, weed as high as the tide goes
    vec2 w1 = normalize(vec2(-Ng.z, Ng.x) + 1e-4); vec2 on = vec2(dot(p, w1), vWorld.y); float lod = max(seenT, 0.03);
    float run = textureLod(uNoise, vec2(on.x / 7.0, on.y / 60.0), log2(lod * 37.0)).r, soft = textureLod(uNoise, on / vec2(23.0, 11.0) + 0.3, log2(lod * 23.0)).g, grit = textureLod(uNoise, on / 2.7 + 0.7, log2(lod * 95.0)).b, own = fract(sin(dot(floor(on / vec2(9.2, 2.3) + 0.35), vec2(12.99, 78.23))) * 437.5453);
    alb *= (0.70 + 0.34 * own) * (0.66 + 0.68 * run) * (0.82 + 0.36 * grit);
    vec2 e = (0.5 - abs(fract(on / vec2(9.2, 2.3) + 0.35) - 0.5)) * vec2(9.2, 2.3); float joint = clamp((0.035 + 0.5 * lod - min(e.x, e.y)) / lod, 0.0, 1.0) * min(1.0, 0.07 / lod);
    alb = mix(alb, vec3(0.30, 0.29, 0.265), 0.45 * smoothstep(0.58, 0.74, run + 0.12 * soft)); alb = mix(alb, vec3(0.15, 0.075, 0.040), 0.55 * smoothstep(0.60, 0.72, textureLod(uNoise, vec2(on.x / 5.0 + 0.5, on.y / 70.0), log2(lod * 51.0)).g)); alb *= 1.0 - 0.6 * joint;
    float tide = on.y - 1.7 - 2.6 * (soft - 0.5) - 0.9 * (grit - 0.5); alb = mix(alb, alb * vec3(0.50, 0.49, 0.45), smoothstep(1.5, 0.1, tide)); alb = mix(alb, mix(vec3(0.020, 0.028, 0.013), vec3(0.055, 0.062, 0.022), grit), 0.92 * smoothstep(0.25 + lod, -0.25 - lod, tide));
    glow = 0.0;
  } else if (glow < -9.0) {                                  // a quay or a pier
    vec2 on = vec2(dot(p, uTownAt.zw), dot(p, vec2(-uTownAt.w, uTownAt.z)));      // (the way the shore runs, exactly: told by the corner's own number, which has two bytes now, a slab forty kilometres from the world's middle came to lie a hundred metres off)
    vec2 slab = on / vec2(9.0, 7.0), id = floor(slab), e = (0.5 - abs(fract(slab) - 0.5)) * vec2(9.0, 7.0);
    float own = fract(sin(dot(mod(id, 997.0), vec2(12.99, 78.23))) * 437.5453), stain = textureLod(uNoise, on / vec2(61.0, 47.0), log2(max(seenT, 0.05) * 5.0)).r, spill = textureLod(uNoise, on / 19.0 + 0.4, log2(max(seenT, 0.05) * 13.0)).g;
    alb *= (0.84 + 0.26 * own) * (0.70 + 0.62 * stain) * (0.80 + 0.40 * spill);
    alb = mix(alb, vec3(0.075, 0.072, 0.067), 0.55 * smoothstep(0.55, 0.78, stain + 0.4 * (spill - 0.5)));      // (oil, and tar laid over the worst of it)
    alb *= 1.0 - 0.6 * clamp((0.10 + 0.5 * seenT - min(e.x, e.y)) / max(seenT, 0.05), 0.0, 1.0) * min(1.0, 0.20 / max(seenT, 0.05));
    alb = mix(alb, vec3(0.10, 0.075, 0.055), 0.6 * clamp((0.35 + 0.5 * seenT - abs(abs(mod(on.y + 6.0, 34.0) - 17.0) - 8.0)) / max(seenT, 0.05), 0.0, 1.0) * min(1.0, 0.7 / max(seenT, 0.05)));
    alb *= 0.70;
    {                                                        // the harbour road along it, bays for cars, the lanes for the lorries, the cranes' rails; all of it worn half away
      vec2 d1 = mod(p - uTownAt.xy + 32768.0, 65536.0) - 32768.0, q1 = vec2(dot(d1, uTownAt.zw), dot(d1, vec2(-uTownAt.w, uTownAt.z))); float w2 = max(seenT * 0.6, 0.02), worn1 = smoothstep(0.30, 0.62, spill + 0.3 * (stain - 0.5));
#define LINE1(x, half1) (clamp((half1 - abs(x)) / w2 + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half1 / w2))
      if (q1.y > -96.0) {
        float road1 = clamp((4.0 - abs(q1.y + 14.0)) / w2 + 0.5, 0.0, 1.0); alb = mix(alb, vec3(0.112, 0.109, 0.104) * (0.55 + 0.9 * stain) * (0.8 + 0.4 * spill), road1);
        float yard1 = step(q1.x, -185.0) + step(95.0, q1.x), berth1 = yard1 * step(q1.y, -36.0);      // (the crane yards at both ends; between them the old harbour, paved with setts and patched)
        alb = mix(alb, vec3(0.135, 0.128, 0.118) * (0.7 + 0.6 * spill), smoothstep(0.46, 0.60, textureLod(uNoise, q1 / 150.0 + 0.23, log2(max(seenT, 0.05) * 1.8)).b) * 0.7 * (1.0 - road1));      // (laid with tar where the concrete had gone)
        { vec2 lie1 = (q1 + vec2(7.0, 9.0)) / vec2(47.0, 31.0); lie1.x += 0.37 * floor(lie1.y); float laid1 = fract(sin(dot(floor(lie1), vec2(12.99, 78.23))) * 437.5453), tyre1 = textureLod(uNoise, vec2(q1.x / 130.0, q1.y / 9.0) + 0.1, log2(max(seenT, 0.05) * 9.0)).g;      // (laid anew a piece at a time over forty years, and where the lorries go)
          alb = mix(alb, laid1 < 0.42 ? vec3(0.088, 0.085, 0.080) * (0.6 + 0.8 * spill) : laid1 < 0.62 ? vec3(0.165, 0.145, 0.115) * (0.6 + 0.8 * stain) : alb * (0.80 + 0.5 * laid1), (0.45 + 0.4 * yard1) * (1.0 - road1)); alb *= 1.0 - 0.24 * smoothstep(0.52, 0.72, tyre1) * smoothstep(0.4, 0.6, stain) * step(q1.y, -8.0); }
        if (yard1 < 0.5) { vec2 st = q1 / vec2(0.22, 0.14); st.x += 0.5 * mod(floor(st.y), 2.0); alb = mix(alb, vec3(0.150, 0.140, 0.126) * mix(1.0, 0.62 + 0.76 * fract(sin(dot(mod(floor(st), 997.0), vec2(12.99, 78.23))) * 437.5453), 1.0 - smoothstep(0.08, 0.30, seenT)) * (0.62 + 0.76 * spill), 0.8 * smoothstep(-19.0, -22.0, q1.y) * smoothstep(0.62, 0.50, stain)); }
        float white1 = LINE1(q1.y + 10.2, 0.07) + LINE1(q1.y + 17.8, 0.07) + LINE1(q1.y + 14.0, 0.06) * step(0.5, fract(q1.x / 7.0)) + LINE1(mod(q1.x + 1.4, 2.75) - 1.37, 0.05) * step(abs(q1.y + 22.0), 2.6) * step(abs(q1.x + 6.0), 46.0);
        float yellow1 = (LINE1(q1.y + 70.5, 0.09) + LINE1(q1.y + 40.5, 0.09) + LINE1(mod(q1.x + 20.0, 40.0) - 20.0, 0.08) * step(abs(q1.y + 55.5), 15.0)) * berth1;
        alb = mix(alb, vec3(0.42, 0.41, 0.38), clamp(white1, 0.0, 1.0) * worn1 * 0.8); alb = mix(alb, vec3(0.40, 0.27, 0.05), clamp(yellow1, 0.0, 1.0) * worn1 * 0.7);
        if (q1.y > -9.6) {                                   // the wide floor between the warehouses: an old line let into setts behind them, bays painted for what waits, a gutter, what has dripped, where tyres have turned
          float setts1 = clamp((1.7 - abs(q1.y - 18.6)) / w2 + 0.5, 0.0, 1.0); alb = mix(alb, vec3(0.105, 0.100, 0.092) * (0.6 + 0.8 * spill), 0.8 * setts1);
          float bay2 = step(0.42, fract(sin(floor(q1.x / 39.0) * 12.9898 + 4.1) * 437.5453)), pale1 = (LINE1(mod(q1.x, 6.5) - 3.25, 0.08) * step(abs(q1.y - 5.0), 7.0) + (LINE1(q1.y - 12.0, 0.08) + LINE1(q1.y + 2.0, 0.08))) * bay2;
          alb = mix(alb, vec3(0.40, 0.385, 0.33), clamp(pale1, 0.0, 1.0) * worn1 * 0.75);
          alb = mix(alb, vec3(0.045, 0.036, 0.030), clamp(LINE1(abs(q1.y - 18.6) - 0.75, 0.09) + 0.7 * LINE1(q1.y + 8.9, 0.14), 0.0, 1.0));
        }
        if (seenT < 1.6) {
          vec2 c1 = q1 / 5.2, i1 = floor(c1); float o1 = fract(sin(dot(mod(i1, 997.0), vec2(41.3, 17.9))) * 437.5453), o2 = fract(o1 * 57.3), r1 = 0.15 + 1.1 * o2 * o2 * o2, near2 = 1.0 - smoothstep(0.7, 1.6, seenT);
          alb *= 1.0 - (0.14 + 0.34 * fract(o1 * 31.3)) * near2 * step(0.74, o1) * smoothstep(r1 + 0.35 + seenT, r1 - 0.25, length((c1 - i1 - 0.5) * 5.2 - 1.2 * (vec2(o2, fract(o1 * 91.7)) - 0.5) + 0.5 * (spill - 0.5)));
          vec2 c2 = q1 / 31.0, i2 = floor(c2); float o3 = fract(sin(dot(mod(i2, 997.0), vec2(23.7, 61.1))) * 437.5453); vec2 v3 = (c2 - i2 - 0.5) * 31.0 - 14.0 * (vec2(fract(o3 * 13.1), fract(o3 * 71.7)) - 0.5); float turn1 = length(v3) - 6.0 - 3.0 * o3; near2 *= smoothstep(-0.1, 0.6, dot(v3, vec2(cos(o3 * 50.0), sin(o3 * 50.0))) / (length(v3) + 0.1)) * step(0.35, o3);
          alb *= 1.0 - 0.26 * near2 * clamp(LINE1(turn1, 0.15) + LINE1(turn1 - 1.9, 0.15), 0.0, 1.0) * smoothstep(0.40, 0.62, stain + 0.3 * (o3 - 0.3));
        }
        alb = mix(alb, vec3(0.05, 0.036, 0.028), clamp(LINE1(q1.y + 90.0, 0.10) + LINE1(q1.y + 74.0, 0.10) + LINE1(abs(q1.y + 39.2) - 0.75, 0.08), 0.0, 1.0) * berth1);
      }
    }
    glow = 0.0;
  } else if (Ng.y < 0.3) {                                   // a wall: rain has run down it, damp has climbed it, weed grows where the tide reaches
    vec2 w1 = normalize(vec2(-Ng.z, Ng.x) + 1e-4); float along1 = dot(p, w1), run = textureLod(uNoise, vec2(along1 / 13.0, vWorld.y / 90.0), log2(max(seenT, 0.05) * 20.0)).r;
    alb *= 0.62 + 0.72 * run;
    alb = mix(alb, vec3(0.030, 0.036, 0.022), 0.85 * smoothstep(3.4, 0.6, vWorld.y + 1.4 * (run - 0.5)));
  } else {                                                   // roofs: every one weathered its own way, courses of tiles from near by
    float moss = textureLod(uNoise, p / 23.0, log2(max(seenT, 0.05) * 11.0)).r, rows1 = sin(vWorld.y * 14.0) * (1.0 - smoothstep(0.10, 0.35, seenT));
    alb *= (0.62 + 0.70 * moss) * (1.0 + 0.16 * rows1 * step(Ng.y, 0.96)); alb = mix(alb, vec3(dot(alb, vec3(0.33))) * vec3(0.95, 1.0, 0.86), 0.35 * smoothstep(0.45, 0.65, moss));
  }
`;
export const COUNTRY_GLSL = `
uniform vec4 uTown;          // the middle of the waterfront in the island's own metres, and the way the shore runs (cos, sin)
vec2 townUV(vec2 p) { vec2 d = p - uTown.xy; return vec2(dot(d, uTown.zw), dot(d, vec2(-uTown.w, uTown.z))); }
// how far this spot belongs to the farms round the town (0 to 1)
float farmland(vec2 f, float h, float steep) {
  vec2 q = (f - vec2(0.0, 380.0)) * vec2(0.8, 1.0); float far2 = dot(q, q); if (far2 > 2250000.0) return 0.0;      // (each only where it is neither all nor nothing: most of the fields lie well inside)
  float k = 1.0 - smoothstep(0.045, 0.10, steep); if (far2 > 902500.0) k *= 1.0 - smoothstep(950.0, 1500.0, sqrt(far2));
  if (h < 11.0) k *= smoothstep(7.0, 11.0, h); else if (h > 150.0) k *= 1.0 - smoothstep(150.0, 210.0, h);
  return k;
}
float inTown(vec2 f) { if (abs(f.x + 10.0) > 304.0 || abs(f.y - 146.0) > 190.0) return 0.0; vec2 d = abs(f - vec2(-10.0, 146.0)) - vec2(262.0 - 0.30 * max(f.y - 170.0, 0.0) + 20.0 * sin(f.y * 0.043), 148.0 + 20.0 * sin(f.x * 0.027 + 1.0)); return 1.0 - smoothstep(-6.0, 22.0, max(d.x, d.y)); }      // (it frays: narrower up the hill, and in and out between the fields)
// and to the woods: n is the tiling noise read at WOOD_AT(p) in world metres
#define WOOD_AT(p) ((p) / 1500.0 + 0.27)
float woodland(float n, float h, float steep, float farm, float town) {
  if (n <= 0.505) return 0.0;
  return smoothstep(0.505, 0.545, n) * smoothstep(9.0, 16.0, h) * (1.0 - smoothstep(420.0, 620.0, h)) * (1.0 - smoothstep(0.16, 0.27, steep)) * (1.0 - farm) * (1.0 - town);
}
`;
