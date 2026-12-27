// What the undercarriage is painted with (the LOOK bot, round 14). Until then legs, wheels and tyres were three plain colours, and looked
// like plastic from the take-off film's low cameras. No picture is used: the kit (airframe-kit.js: gearLeg, wheel, well)
// leaves a number of what each piece is, and where on it a corner lies, in the shape's own picture coordinates, which these materials never needed:
//   uv.x = kind + how far round (0 to 0.9)      uv.y = how far along (0 to 1; on wheels, from one face over to the other)
// and the shader paints from that. It costs nothing in flight (nothing of it is drawn with the wheels up), no draw call and no texture.
import { WELL } from './aircraft/well-look.js';
export const PIECE = { frame: 0, tube: 1, chrome: 2, arm: 3, hub: 4, lamp: 5, wall: 6, lining: 7, tyre: 8 };

// A shape of the kit's told what it is. Its own coordinates (round and along, as three.js makes a tube and a turned shape) are kept in it.
export function tag(geo, kind, round = null) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, kind + 0.9 * (round ? round[i * 2] : 0), round ? round[i * 2 + 1] : 0.5);
  return geo;
}
// ...and a tube or a wheel, whose coordinates were wiped as it was put in its place: worked out again from how three.js lays them out
export const tagTube = (geo, kind, n) => {      // (a CylinderGeometry of n sides: two rings of n + 1 corners, upper first, then the ends)
  const uv = geo.attributes.uv, r = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) { const side = i < (n + 1) * 2; r[i * 2] = side ? (i % (n + 1)) / n : 0.5; r[i * 2 + 1] = side ? (i < n + 1 ? 1 : 0) : 0.5; }
  return tag(geo, kind, r);
};
export const tagWheel = (geo, kind, points) => {      // (a LatheGeometry: `points` corners to each step round)
  const uv = geo.attributes.uv, r = new Float32Array(uv.count * 2), steps = uv.count / points - 1;
  for (let i = 0; i < uv.count; i++) { r[i * 2] = Math.floor(i / points) / steps; r[i * 2 + 1] = (i % points) / (points - 1); }
  return tag(geo, kind, r);
};
// ...and a well's wall or its roof (`lie`: 0 a wall, 0.33 a roof long fore and aft, 0.67 one long across): how many metres up from the skin each corner stands
export function tagWall(geo, skinY, lie = 0, primer = 0) {
  const P = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, PIECE.wall + 0.9 * lie, primer + Math.min(1.2, Math.max(0, P.getY(i) - skinY(P.getX(i), P.getZ(i)))));
  return geo;
}

export const GEAR_PARS = /* glsl */`
varying vec3 vPieceAt; varying vec2 vPiece;
float gearDice(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gearNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f *= f * (3.0 - 2.0 * f);
  return mix(mix(mix(gearDice(i), gearDice(i + vec3(1.0, 0.0, 0.0)), f.x), mix(gearDice(i + vec3(0.0, 1.0, 0.0)), gearDice(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(gearDice(i + vec3(0.0, 0.0, 1.0)), gearDice(i + vec3(1.0, 0.0, 1.0)), f.x), mix(gearDice(i + vec3(0.0, 1.0, 1.0)), gearDice(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
// (1 inside a band w wide about c, soft over a pixel, and paler rather than flickering once it is thinner than one)
float gearBand(float x, float c, float w, float px) { return clamp((w - abs(x - c)) / max(px, 1e-4) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / max(px, 1e-4) + 0.15); }`;

// Sets diffuseColor.rgb, roughnessFactor and metalnessFactor
export const GEAR = /* glsl */`
{
  float pKind = floor(vPiece.x + 0.01), pRound = (vPiece.x - pKind) / 0.9, pAlong = vPiece.y;
  vec2 pPx = vec2(min(fwidth(vPiece.x) / 0.9, 0.2), fwidth(vPiece.y));
  vec3 pFace = cross(dFdx(vPieceAt), dFdy(vPieceAt));      // (which way the flat piece here looks)
  float pFar = length(fwidth(vPieceAt)), fine = clamp(1.6 - 45.0 * pFar, 0.0, 1.0);
  float cloud = gearNoise(vPieceAt * 9.0), grit = fine > 0.0 ? mix(0.5, 0.5 * gearNoise(vPieceAt * 71.0) + 0.5 * gearNoise(vPieceAt * vec3(190.0, 130.0, 190.0)), fine) : 0.5, grease = smoothstep(0.34, 0.98, cloud * 0.8 + grit * 0.3);      // (round 25: two sizes of grain and a soft edge: at one size legs and hubs had the spots of a cow)
  if (pKind > 7.5) {      // a tyre: the tread runs from 3/7 to 4/7 of the way over, the sides go down to the rim at 0 and 1
    float over = pAlong * 7.0, p7 = pPx.y * 7.0, tread = 1.0 - smoothstep(0.55, 0.75, abs(over - 3.5)), side = abs(over - 3.5);
    float grooves = max(max(gearBand(over, 3.10, 0.026, p7), gearBand(over, 3.366, 0.026, p7)), max(gearBand(over, 3.633, 0.026, p7), gearBand(over, 3.90, 0.026, p7)));
    // the tread is worn grey and carries the runway's dust; it is most worn in the middle and in patches (where the wheel locked)
    vec3 rubber = mix(vec3(0.040, 0.040, 0.041) * (0.85 + 0.3 * cloud), vec3(0.125, 0.119, 0.111), tread * (0.45 + 0.55 * cloud) * (0.8 + 0.4 * grit));
    rubber = mix(rubber, vec3(0.010), grooves * tread * 0.9);
    float shoulder = smoothstep(0.55, 0.9, side) * (1.0 - smoothstep(1.2, 2.2, side));
    rubber = mix(rubber, vec3(0.150, 0.138, 0.120), shoulder * 0.45 * smoothstep(0.35, 0.8, cloud * 0.6 + grit * 0.5));
    // the side: fine rings pressed in, raised letters in two arcs, and one painted mark over tyre and rim that shows if the tyre has slipped
    float ring = gearBand(side, 2.55, 0.03, p7) + gearBand(side, 3.2, 0.04, p7);
    float letters = gearBand(side, 2.88, 0.13, p7) * step(0.5, fract(pRound * 2.0 + 0.25)) * step(0.42, gearDice(vec3(floor(pRound * 90.0), 3.0, 7.0))) * clamp(1.5 - pPx.x * 90.0, 0.0, 1.0);
    rubber += vec3(0.055) * (ring + letters) * (1.0 - tread);
    rubber = mix(rubber, vec3(0.42, 0.035, 0.02), gearBand(pRound, 0.22, 0.008, pPx.x) * step(2.75, side) * (0.6 + 0.3 * grit));
    diffuseColor.rgb = rubber; metalnessFactor = 0.0; roughnessFactor = mix(0.62, 0.95, max(tread, shoulder)) + 0.05 * (grit - 0.5);
  } else {
    vec3 enamel = vec3(0.56, 0.57, 0.56), dirt = vec3(0.045, 0.037, 0.028), c = enamel; float metal = 0.0, rough = 0.34, soil = 0.16 + 0.5 * grease;
    if (pKind > 5.5) {      // a well's walls and roof, and the inside of its doors: aircraft/well-look.js
${WELL}
    } else if (pKind > 4.5) { c = vec3(0.62, 0.64, 0.66); metal = 0.6; rough = 0.16; soil = 0.05; }
    else if (pKind > 3.5) {      // a wheel: cap, nine bolts, a web with holes, the rim; black dust of the brakes, thickest at the rim's foot
      float v = pAlong * 9.0, f = min(v, 9.0 - v), p9 = pPx.y * 9.0, turn = fract(pRound * 9.0) - 0.5, tw = pPx.x * 9.0;
      float web = smoothstep(2.05, 2.05 + max(0.1, p9), f) * (1.0 - smoothstep(2.9, 2.9 + max(0.1, p9), f));
      float hole = 0.0;      // (the web's openings are shapes of their own, which turn with the wheel: wheelHoles in aircraft/gear.js)
      float bolt = clamp((0.16 - length(vec2(turn * 0.75, (f - 1.55) * 0.55))) / max(tw, 0.02) + 0.5, 0.0, 1.0);
      c = mix(enamel * 0.92, vec3(0.30, 0.30, 0.31), bolt); metal = 0.6 * bolt;
      soil = 0.18 + 0.52 * smoothstep(1.5, 3.1, f) * (0.72 + 0.28 * cloud) + 0.16 * smoothstep(1.25, 0.95, f) + 0.12 * grease;      // (dust of the brakes: thickest at the rim's foot and round the cap, thrown outward, not in blotches)
      c = mix(c, vec3(0.42, 0.035, 0.02), gearBand(pRound, 0.22, 0.010, pPx.x) * step(3.0, f) * 0.85);
      c = mix(c, vec3(0.006), hole); soil *= 1.0 - hole; dirt = vec3(0.028, 0.026, 0.025);
      // (round 25: the wheel has twelve sides, and from close by one counted them. Its rim is a true circle now: how far out this point is, in tyre's radii, and beyond half of one it is rubber; before that a turned lip)
      float out12 = (0.27 + 0.2564 * clamp(f - 2.0, 0.0, 1.0) + 0.0336 * clamp(f - 3.0, 0.0, 1.0)) * 0.9659 / cos((fract(pRound * 12.0) - 0.5) * 0.5236), pr = max(fwidth(out12), 0.002), bead = clamp((out12 - 0.497) / pr + 0.5, 0.0, 1.0), lip12 = gearBand(out12, 0.482, 0.011, pr);
      c = mix(c, vec3(0.50, 0.51, 0.52), lip12); metal = mix(metal, 0.55, lip12); soil *= 1.0 - 0.6 * lip12; c = mix(c, vec3(0.040, 0.040, 0.041), bead); metal *= 1.0 - bead; soil *= 1.0 - bead; rough = mix(rough, 0.85, bead);
    } else if (pKind > 2.5) soil = 0.14 + 0.55 * grease + 0.4 * smoothstep(0.36, 0.5, abs(pAlong - 0.5)) * (0.4 + 0.8 * cloud);      // (arms and stays: greased at both ends)
    else if (pKind > 1.5) {      // what slides: hard chrome, wet with its own oil, with a dirty ring where the seal stops
      c = vec3(0.60, 0.61, 0.62); metal = 1.0; rough = 0.13 + 0.2 * grit * cloud; soil = 0.10 * grease + 0.55 * gearBand(pAlong, 0.93, 0.05, pPx.y); dirt = vec3(0.03, 0.022, 0.014);
    } else if (pKind > 0.5) {      // the big tube: two hoses down it in clips, a plate with small print, red bands that say how far it may be turned, grease run down from its collar
      float hoses = max(gearBand(pRound, 0.30, 0.016, pPx.x), gearBand(pRound, 0.37, 0.012, pPx.x)), clip = gearBand(fract(pAlong * 5.0), 0.5, 0.05, pPx.y * 5.0) * gearBand(pRound, 0.335, 0.06, pPx.x);
      float plate = gearBand(pRound, 0.72, 0.055, pPx.x) * gearBand(pAlong, 0.58, 0.05, pPx.y), print = step(0.5, fract(pAlong * 90.0)) * step(0.3, gearDice(vec3(floor(pRound * 150.0), floor(pAlong * 90.0), 1.0))) * clamp(1.4 - pPx.y * 90.0, 0.0, 1.0);
      float red = max(gearBand(pAlong, 0.17, 0.011, pPx.y), gearBand(pAlong, 0.12, 0.011, pPx.y));
      c = mix(c, vec3(0.42, 0.035, 0.02), red * 0.9); c = mix(c, vec3(0.05) + 0.3 * print, plate);
      c = mix(c, vec3(0.012), hoses); c = mix(c, vec3(0.34), clip); metal = 0.7 * clip; rough = mix(rough, 0.55, hoses);
      soil = 0.12 + 0.5 * grease + 0.55 * smoothstep(0.3, 0.02, pAlong) * (0.35 + 0.9 * gearNoise(vPieceAt * vec3(40.0, 6.0, 6.0)));
    } else { c = (pAlong > 1.5 ? vec3(0.170, 0.190, 0.092) : enamel) * 0.62; soil = 0.2 + 0.5 * grease; rough = 0.5; }      // (frames and pipes in a well)
    // chips on the edges of enamel show dull metal; the dirt over all of it is greasy: darker, and a little wet where it is thick
    float chip = fine * smoothstep(0.74, 0.80, grit) * smoothstep(0.55, 0.8, cloud) * (1.0 - metal); c = mix(c, vec3(0.24, 0.24, 0.25), chip); metal = max(metal, chip * 0.8);
    soil = clamp(soil, 0.0, 0.92); diffuseColor.rgb = mix(c, dirt, soil); metalnessFactor = metal * (1.0 - soil); roughnessFactor = clamp(mix(rough, 0.46 - 0.12 * grease, soil * 0.8), 0.1, 1.0);
  }
}`;

// A material (legs or tyres) learns to paint so. Called before the joining's own words (withMoves), which it leaves alone.
export function withGear(m) {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    first?.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPieceAt; varying vec2 vPiece;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPieceAt = position; vPiece = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GEAR_PARS).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + GEAR);
  };
  m.customProgramCacheKey = () => key + '-gear';
  return m;
}
