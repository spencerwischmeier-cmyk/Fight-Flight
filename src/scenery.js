// Scenery: islands, skies, ships and anything else that makes the world more than sea and cloud.
//
// Skies: setSky(name) near the bottom changes the whole world's light to one of the presets in sky.js.
// Islands: Their shapes come from island-shape.js (plain numbers, no graphics); this file turns each one
// into a mesh, colours and lights it to sit in the same sunset as the sea and the jets, and tells the flight model
// where the ground is. The meshes live in the jet's own scene, so land and jets hide each other properly.
import * as THREE from 'three';
import { half, ways } from './short-numbers.js';
import { game, on, emit } from './game.js';
import { leanMap } from './textures.js';
import { SEA_BED, SEA_VEIL, SURF } from './shore.js';          // (the water's side of a shore)
import { SEEN_DEPTH, buildIslands, shadeIsland, heightAt, landBetween, nearestCopy, findBase, levelPad, findHeadland } from './island-shape.js';
import { SKIES, duskFrom } from './sky.js';
import { skyFade } from './sky-fade.js';
import { makeSkyChange } from './sky-change.js';
import { EnvMelt } from './sky-env.js';
import { Hours, lateOf, keyOf } from './sky-hours.js';
import { makeSkyClouds, cloudSteps } from './sky-clouds.js';
import { Storm, rainPlaces } from './storm.js';
import { LIGHT, GLOW } from './aurora.js';
import { TOWNS, PAD, SEGS, STACK, dredge, COUNTRY_GLSL, TOWN_WEAR, frameOf, spotOf, roadSegments } from './town.js';
import { LAMP_SOFT, LAMP_FAR, LAMP_SOFT_FRAG, gleams, townGlow, townLamps } from './town-lamps.js';
import { TOWN_MAP_PARS, TOWN_PAINT_PARS, TOWN_PAINT, TOWN_PAINT_2, TOWN_LIGHT, TOWN_GROUND } from './town-paint.js';
import { TownMesh, noTown } from './town-mesh.js';
import { VILLAGES, Village, villageLamps, villageSmoke } from './town-villages.js';
import { HARBOUR, Harbour, harbourLamps, deckAt, chimney } from './harbour.js';
import { some, whole } from './in-steps.js';
import { Viaduct, VIADUCT, viaductLamps, stoneTop, rise as overLine } from './viaduct.js';
import { drivesOf } from './town-plan.js';
import { Trees } from './trees.js';
import { MOMENT, MOMENT_PARS, SNOW_LIGHT } from './moment.js';
import { AIR_VERT, AIR_FRAG, airMesh, archMesh, archTop, archBetween, archNear, keepOut, publish } from './gorge.js';
import { makeGround } from './ground.js';
import { wear, LandPictures, WORN_PARS, WORN_LEAN, ROCK_PARS, ROCK, CLOUD_SUN, DAY_SHADE, ramps, rampsIn, RAMP } from './land-worn.js';
import { AIR_GLSL } from './air.js';
import { Life, STOVE } from './life.js';
import { installPlaces } from './places.js';
import { CRAGS, TORS, findFeet, buildCrags, torsOn, buildTors, buildWalls } from './crags.js';
import { FLOE_VERT, FLOE_FRAG, bergMesh, driftMesh, floeTexels, publishNorth, TOWN as BAY, STATION as WATCH, THOLE } from './north.js';
import { northSteps, northLamps } from './north-built.js';
import { NORTH_PARS, NORTH_BEDS, NORTH_GROUND } from './north-ground.js';
import { banners, bannerLook, airOf } from './north-air.js';
import { behind, lost } from './behind.js';
import { GROUND, GROUND_PARS, GROUND_MAIN, GROUND_LIGHT, loadGround, photoIn, stepGround } from './base-ground.js';
import { FieldGround } from './base-lamps.js';
import { WEAR_PARS, WEAR, WEAR_PEEK, WEAR_ROOMS, WEAR_LOOK_IN, WEAR_INSIDE, WEAR_VAULT, WEAR_FLOOR, WEAR_TOWER, WEAR_OPEN, WEAR_CLOTH, WEAR_HILL, WEAR_STRIPS, WEAR_SOCK, WEAR_SOCK_PARS } from './base-wear.js';
import { NEAR as FIELD_NEAR, YARD, nearJobs, yardShadow } from './base-near.js';
import { ceilingOf } from './world.js';
import { InSight, lookFrom, seenAt, tidy } from './in-sight.js';
import { Around, AROUND_PARS, AROUND_LEAN, AROUND_GROUND, AROUND_OPEN, AROUND_WET, AROUND_STONE } from './around.js';
import { installCrew, yardLook } from './base-crew-mesh.js';
import { FIELD, layoutBase, builder, buildField, buildLighthouse, fieldLamps, lighthouseLamps } from './base.js';
import { bringAreas } from './areas/bring.js';
import { SEA_SUN, SEA_VEILS } from './areas/cloud-sea.js';

export const LAND_VERT = /* glsl */`
attribute vec2 aShade;       // sunlight that gets past the hills, and how open the spot is to the sky (worked out once)
uniform sampler2D uWeather;
uniform vec3 uDrift;
uniform vec3 uSunDir;
uniform float uShadeLow;         // how high the clouds are that throw shadows here, in metres
${CLOUD_SUN}${SEA_SUN}varying vec3 vWorld, vNormal, vShade;
#ifdef STRUCT
uniform float uTime;
attribute vec4 aTint;        // a built thing: its colour, and how much the face glows after dark
varying vec4 vTint;
#if !defined(CLOSE) && !defined(STONY)
uniform vec4 uTownAt;         // (which way a town lies: for its cranes)
attribute vec4 aHouse;       // a town's own metres on each face, and what it is made of (town-near.js; whatever has no such list is 0, 0, 0, 1)
varying vec4 vHouse;
#endif
#ifdef CLOSE
uniform vec4 uFieldAt;       // the airfield (base-near.js, base-crew.js): the middle of the runway, and the way it lies (cos, sin)
uniform float uFieldY; ${WEAR_SOCK_PARS}
varying vec3 vField;         // metres along the runway, up, across it
#ifdef MOVES
uniform highp sampler2D uBones;      // three rows of a matrix for each thing that moves by itself, or part of one
attribute float aBone;
varying vec3 vOwn;           // the thing's own metres
#ifdef MANY
attribute vec2 aFrom;        // (parked aircraft are one shape drawn several times: where this one's rows begin, and whether it stands under a roof)
#endif
#endif
#endif
#endif
#ifdef BASE
uniform vec4 uBaseAt;        // the middle of the runway in the island's own metres, and the way it lies (cos, sin)
varying vec2 vBase;          // metres along and across the runway
#endif
#ifdef TOWN
varying vec2 vHome;          // the island's own metres
varying vec2 vTown;          // and the harbour town's: townUV
uniform vec4 uTown;
varying float vRoad;         // how far the nearest road is from this corner (never more than it is): away from them no pixel asks (SMOOTH)
uniform vec4 uRoads[${SEGS}], uRoadIn;
uniform float uRoadK[${SEGS}];
#endif
varying float vHazeK;        // (how thick the haze is on the way here, a metre: it hangs on the height alone and changes slowly, so the corners say it. SMOOTH)
#ifndef STRUCT
varying vec3 vLeft, vSunE;   // (how much of its own light the land here keeps on its way to the eye, and how strong the sun is at this height: the ground's corners are near enough together to say both. Round 29)
uniform vec3 uSunLow, uSunHigh, uAmbSky; uniform float uSunK;
#endif
uniform float uHazeB;
${AIR_GLSL}#ifndef STRUCT
varying vec2 vIsle;          // the same, for every island
// what changes slowly is asked for at the corners of the mesh and not at every point: two broad waves of noise, the air's colour that way at the horizon, and
// the sky's own just over it toward the sun, to the side and away from it (as a curve through the three: skyA + c * skyB + c * c * skyC)
uniform sampler2D uNoise, uSkyLut;
uniform vec2 uSunAz;
varying vec2 vSlow;
varying vec3 vAir, vSkyA, vSkyB, vSkyC;
vec3 skyLow(vec2 d, float e) {
  float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989;
  return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb;
}
#endif
#ifdef NORTH
attribute float aIce;        // how much of the ground here is ice
varying float vIce, vHeath, vFold;    // (vHeath: a slow wave of noise, one for some hundred metres of ground: asked at the corners of the mesh; vFold: how the beds of the rock are folded, metres)
#endif
void main() {
#ifdef NORTH
  vIce = aIce;
#endif
  vec4 wp = modelMatrix * vec4(position, 1.0);
#ifdef STRUCT
  vec3 facing = normal;
#ifdef CLOSE
  vec2 off = position.xz - uFieldAt.xy;
  vField = vec3(dot(off, uFieldAt.zw), position.y - uFieldY, dot(off, vec2(-uFieldAt.w, uFieldAt.z)));
#ifdef MOVES
  int row = int(aBone + 0.5);
#ifdef MANY
  row += int(aFrom.x + 0.5);
#endif
  vec4 b0 = texelFetch(uBones, ivec2(0, row), 0), b1 = texelFetch(uBones, ivec2(1, row), 0), b2 = texelFetch(uBones, ivec2(2, row), 0), here = vec4(position, 1.0);
  vOwn = position; vField = vec3(dot(b0, here), dot(b1, here), dot(b2, here));
  wp = vec4(uFieldAt.x + uFieldAt.z * vField.x - uFieldAt.w * vField.z, uFieldY + vField.y, uFieldAt.y + uFieldAt.w * vField.x + uFieldAt.z * vField.z, 1.0);
  facing = vec3(dot(b0.xyz, normal), dot(b1.xyz, normal), dot(b2.xyz, normal));
  facing = vec3(uFieldAt.z * facing.x - uFieldAt.w * facing.z, facing.y, uFieldAt.w * facing.x + uFieldAt.z * facing.z);
#else
  wp = vec4(position, 1.0);
#endif
#else
  wp = vec4(position, 1.0);
#endif
  // built things are given in world metres; the world repeats, so each is drawn at its copy nearest the camera
  wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
  vTint = aTint;
#if !defined(CLOSE) && !defined(STONY)
  vHouse = aHouse;
  if (aHouse.w > 5.0 && aHouse.w < 6.0) {                    // a tree in a town: its picture turned to the camera, leaning back for whoever looks down on it
    vec3 in1 = normalize(wp.xyz - cameraPosition), right = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(right, in1), 0.72 * smoothstep(0.15, 0.85, -in1.y)));
    float pic = floor(aTint.a), own = fract(aTint.a), tall = aHouse.z;
    wp.xyz += right * (aHouse.x * tall * (pic == 3.0 ? 1.55 : pic == 2.0 || pic == 5.0 ? 0.90 : 0.62) * (0.88 + 0.3 * own) + aHouse.y * aHouse.y * tall * 0.010 * sin(uTime * 1.3 + own * 40.0)) + up * aHouse.y * tall;
    vHouse.z = (pic + 0.5 + aHouse.x * (own < 0.5 ? 0.97 : -0.97)) / 10.0;
  } else if (aHouse.w > 8.0 && aHouse.w < 9.0) {             // the shadow of a house out in the fields: the walls away from the sun, laid down along the ground (its slope there is aHouse.xy)
    float flat1 = max(length(uSunDir.xz), 1e-3), high = aHouse.z; vec2 from = uSunDir.xz / flat1;
    vec2 run = dot(normal.xz, from) > 0.0 ? vec2(0.0) : -from * min(high * flat1 / max(uSunDir.y, 0.01), 32.0);
    wp.xz += run; wp.y += dot(aHouse.xy, run) - step(0.01, high); vHouse.z = 0.60 * smoothstep(0.05, 0.20, uSunDir.y);
  } else if (aHouse.w > 17.0 && aHouse.w < 18.0) wp.xyz = mix(wp.xyz, cameraPosition, aTint.b > aTint.r ? 0.005 : 0.012);      // (a path lies on the ground: drawn a little nearer, in the same place of the picture, or a slope would hide it here and there; in the snow less, or it lay across the walls of the houses it leads to)
  else if (aHouse.w > 18.0 && aHouse.w < 19.0) {                              // what hangs from a crane at work: up out of the ship, along the arm, down on a lorry, and back without its box (town-near.js, atWork)
    float t1 = fract(uTime / 78.0 + aHouse.w), ashore = smoothstep(0.17, 0.36, t1) - smoothstep(0.62, 0.82, t1), up1 = smoothstep(0.05, 0.17, t1) * (1.0 - smoothstep(0.36, 0.49, t1)) + smoothstep(0.52, 0.62, t1) * (1.0 - smoothstep(0.84, 0.97, t1));
    wp.xz += vec2(-uTownAt.w, uTownAt.z) * ashore * 30.0; if (aHouse.z < 1.5) wp.y -= (1.0 - up1) * mix(12.0, 15.8, ashore);
    if (aHouse.z < 0.5 && t1 > 0.505) wp.xyz = vec3(0.0, -9.0, 0.0);
    vHouse.zw = vec2(0.0, aHouse.z < 0.5 ? 15.4 : 1.0);
  }
#endif
#ifdef CLOSE
${WEAR_SOCK}  if (aTint.a < -2.5 && aTint.a > -4.5) { float k = -3.0 - aTint.a; wp.xyz += k * vec3(0.5, 0.35, 0.5) * sin(uTime * vec3(2.3, 3.1, 1.9) - k * 4.0 + position.x); }      // a windsock, a flag (not plating or netting, which are further down the scale)
#endif
#endif
#ifdef BASE
  vec2 fromMid = position.xz - uBaseAt.xy;
  vBase = vec2(dot(fromMid, uBaseAt.zw), dot(fromMid, vec2(-uBaseAt.w, uBaseAt.z)));
#endif
#ifdef TOWN
  vHome = position.xz; { vec2 d = vHome - uTown.xy; vTown = vec2(dot(d, uTown.zw), dot(d, vec2(-uTown.w, uTown.z))); }
  { vec2 o = max(max(uRoadIn.xy - vHome, vHome - uRoadIn.zw), 0.0); vRoad = length(o);
    if (vRoad == 0.0) { vRoad = 1e9; for (int i = 0; i < ${SEGS}; i++) { vec2 ab = uRoads[i].zw, q = vHome - uRoads[i].xy, d = q - ab * clamp(dot(q, ab) * uRoadK[i], 0.0, 1.0); vRoad = min(vRoad, dot(d, d)); } vRoad = sqrt(vRoad); } }
#endif
#ifndef STRUCT
  vIsle = position.xz;
#ifdef NORTH
  vFold = 330.0 * sin(wp.x / 1130.0 + 1.3 * sin(wp.z / 1900.0)) + 290.0 * sin(wp.z / 970.0 + 2.0 * sin(wp.x / 2300.0));
  vHeath = 0.5 + 1.5 * (textureLod(uNoise, (wp.xz + wp.y * vec2(0.30, 0.20)) / 870.0 + 0.37, 4.3).r - 0.5);      // (nothing finer than the coarsest mesh can say: or the snow would move where one mesh gives way to the next)
#endif
  vSlow = vec2(textureLod(uNoise, wp.xz / 2900.0, 1.0).r, textureLod(uNoise, wp.xz / 2300.0 + 0.61, 1.0).r);
  vec3 sky0 = min(skyLow(uSunAz, 0.0997), vec3(0.4)), sky1 = min(skyLow(vec2(-uSunAz.y, uSunAz.x), 0.0997), vec3(0.4)), sky2 = min(skyLow(-uSunAz, 0.0997), vec3(0.4));
  vSkyA = sky1; vSkyB = 0.5 * (sky0 - sky2); vSkyC = 0.5 * (sky0 + sky2) - sky1;
#endif
  vWorld = wp.xyz;
#ifdef STRUCT
  vNormal = facing;
#else
  vNormal = normal;
#endif
  // cloud banks toward the sun dim the land the same way they dim the sea (see ocean() in shaders.js)
  vec2 sea1 = seaOver(wp.xyz, cloudSun(wp.xz)); vShade = vec3(aShade.x, aShade.y * sea1.y, sea1.x);
#ifdef STRUCT
#ifdef MANY
  if (aFrom.y > 0.5) vShade.xy = vec2(0.0, 0.16);
#endif
  gl_Position = projectionMatrix * viewMatrix * wp;
#else
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#endif
  vHazeK = uHazeB * airShare(cameraPosition.y, wp.y);
#ifndef STRUCT
  float dist = length(wp.xyz - cameraPosition); vLeft = airLeft(vHazeK * dist, thinAir(dist, cameraPosition.y));
  vAir = airColor(skyLow(wp.xz - cameraPosition.xz, 0.004), uAmbSky, dist, uSunDir.y);
  vSunE = mix(uSunLow, uSunHigh, clamp(wp.y / 1400.0, 0.0, 1.0)) * uSunK;        // summits catch more of it
#endif
}`;

export const LAND_FRAG = rampsIn(/* glsl */`
uniform sampler2D uSkyLut, uNoise, uCover, uCloudTex;
uniform vec2 uSunAz, uVeilRes;
uniform vec3 uSunDir, uSunLow, uSunHigh, uAmbSky;
uniform float uTime, uFade, uBare, uAmbK, uSunK, uFill;
uniform vec4 uDayK;        // what the sun's height alone decides (dayNumbers, below): the hills' shadow's edge, how far the lie of the ground moves it, how much of a day it is, how low the sun stands
#define DAY_K uDayK.z
varying vec3 vWorld, vNormal, vShade;
#ifdef NORTH
#define SHADE_GREY 0.20
#else
#define SHADE_GREY 0.58
#endif
${DAY_SHADE}${RAMP}// The hills' shadow. The grid of heights says by how much the sun clears the hills there (island-shape.js, edge), 30 metres from one point to the next; the shadow
// ends where that is nought, moved by the lie of the ground (rough: a hollow is in shade first, a back last), so its edge is a torn line and not a ruled one
vec3 shadeHere;
void hillSun(float rough) {
  shadeHere = vShade;
#ifndef STRUCT
  shadeHere.x = clamp((vShade.x + rough * uDayK.y - 0.5) / max(uDayK.x, 1.2 * fwidth(vShade.x)) + 0.5, 0.0, 1.0);
#endif
}
#define vShade shadeHere
${MOMENT_PARS}${SNOW_LIGHT}
#if defined(STRUCT) && !defined(CLOSE) && !defined(STONY)
${TOWN_PAINT_PARS}#endif
#ifdef STRUCT
uniform float uLamps;        // how brightly windows glow under this sky
varying vec4 vTint;
#ifdef STONY
uniform sampler2D uCliff;
#define STONE_DUSK 0.65
#else
#define STONE_DUSK 0.42
#endif
#ifdef CLOSE
varying vec3 vField;
uniform sampler2D uSteel, uWall, uPlate;      // photographs: corrugated sheet, cast concrete, riveted plating (art/, by way of base-yard.js)
uniform vec4 uFieldAt;
#ifdef MOVES
varying vec3 vOwn;
#endif
// What the airfield's own lamps throw on whatever stands there: the masts over the apron (every 80 m) and the two lamps over each shed's doors.
vec3 yardLight(vec3 p, vec3 n) {
  float u0 = clamp(floor((p.x + 240.0) / 80.0) * 80.0 - 240.0, -240.0, 80.0), c = clamp(floor((p.x + 240.0) / 80.0), 0.0, 2.0) * 80.0 - 200.0, e = 0.0;
  for (int i = 0; i < 2; i++) {
    vec3 l = vec3(u0 + 80.0 * float(i), 18.2, -150.6) - p, k = vec3(c - 18.0 + 36.0 * float(i), 11.5, -128.8) - p; float d = dot(l, l), q = dot(k, k);
    // (LIGHT, round 17: these are hooded lamps that look down. They used to shine every way alike and hardly fade, and whole sheds, roofs and the tower to its top stood there as by day)
    float dl = sqrt(d), ql = sqrt(q);
    e += (0.05 + 0.95 * max(dot(n, l) / dl, 0.0)) * smoothstep(0.02, 0.62, l.y / dl) * 290.0 / (d + 190.0) * min(1.0, 900.0 / d) + (0.34 + 0.66 * max(dot(n, k) / ql, 0.0)) * smoothstep(-0.05, 0.60, k.y / ql) * 90.0 / (q + 16.0) * step(p.x, 20.0);
  }
  // and the runway's edge lamps, half a metre up and fifty apart: who stands beside one has its light on his legs
  if (abs(p.x) < 530.0 && abs(p.z) < 60.0) { vec3 r = vec3(floor(p.x / 50.0 + 0.5) * 50.0, 0.5, p.z < 0.0 ? -24.5 : 24.5) - p; float d = dot(r, r); e += (0.12 + 0.88 * max(dot(n, r) / sqrt(d), 0.0)) * 9.0 / (d + 1.5); }
  return vec3(1.0, 0.74, 0.44) * e;
}
${WEAR_PARS}#endif
#endif
#ifdef BASE
varying vec2 vBase;
uniform float uLamps;
uniform sampler2D uYard;     // round the buildings: how much sun and how much sky reach the ground past them (base-near.js)
${AROUND_PARS}${GROUND_PARS}
#endif
#ifndef STRUCT
${WORN_PARS}
varying vec2 vSlow;
varying vec3 vAir, vSkyA, vSkyB, vSkyC;
uniform sampler2D uCliff;
#define CRISP9
${ROCK_PARS}#endif
// (the edge of a wood is ragged by the size of a tree)
// (and it runs up the gullies and leaves the backs of the ridges bare)
#define RAGGED (0.045 * (cover.r - 0.42) + 0.10 * (mid - 0.5) + 0.05 * (fine - 0.5) - 0.030 * spur)
#ifdef TOWN
varying vec2 vHome, vTown;
varying float vRoad;
uniform float uRoadNear;             // (36 m, and as far as a point can lie from the corners of its triangle)
uniform vec4 uRoads[${SEGS}];         // lengths of road, end to end, in the island's own metres: where one begins, and how it runs
uniform vec4 uRoadEnd;        // where up to two of them run out among the fields
uniform float uRoadK[${SEGS}];        // (one over the square of its length)
uniform vec4 uRoadIn;                // the square they all lie in, and a little more
${COUNTRY_GLSL}
${TOWN_MAP_PARS}
#ifndef BASE
uniform float uLamps;
#endif
#endif
#ifdef NORTH
varying float vIce, vHeath, vFold;
${NORTH_PARS}#endif
#if !defined(TOWN) && !defined(NORTH) && !defined(GORGE) && !defined(STRUCT)
#define WILD                         // (an island without a town: woods where it has a picture of its slopes, which of these only Kiln Head has)
#endif
#if defined(GORGE) || defined(WILD)
#define uTown vec4(9e5, 9e5, 1.0, 0.0)
${COUNTRY_GLSL.replace(/uniform vec4 uTown;[^\n]*\n/, '')}
#endif

uniform vec3 uFront;       // the gale, as the sea has it (shore.js: the surf)
uniform float uHazeB;      // the sea's haze, so shore and water fade together
varying float vHazeK;
#ifndef STRUCT
varying vec3 vLeft, vSunE;
#endif
${AIR_GLSL}
uniform float uCloudLow;                            // the bottom of this sky's clouds, in metres
#ifdef STRUCT
${SEA_VEILS}#endif

vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
  float u = acos(clamp(dot(d.xz, uSunAz) * inversesqrt(max(dot(d.xz, d.xz), 1e-10)), -1.0, 1.0)) * 0.31830989;
  return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
}

void main() {
  vec3 toFrag = vWorld - cameraPosition;
  float dist = length(toFrag);
  vec3 rd = toFrag / dist;
  vec2 p = vWorld.xz;
  // the grid of heights is coarse; noise carries the detail between its points
  // (looked up a little aslant, so a cliff face gets pattern down its height instead of vertical streaks; but only a little: with as much of the height in it as there
  // was, a slope of 45 degrees that faced that way undid the one with the other, and grass and rock there were combed out into fur. trees.js has the same sum)
  vec2 q = p + vWorld.y * vec2(0.30, 0.20);
#if defined(STRUCT) && !defined(CLOSE) && !defined(STONY)
  float mid = 0.5, big = 0.5, fine = 0.5; if (vHouse.w < 1.999 || floor(vHouse.w) == 6.0) { mid = texture2D(uNoise, q / 330.0).r; big = texture2D(uNoise, p / 2900.0).r; fine = texture2D(uNoise, q / 41.0).g; }      // (what a town is made of brings its own patterns, face by face: town-paint.js)
#else
  float mid = texture2D(uNoise, q / 330.0).r;
#endif
#ifdef STRUCT
#if defined(CLOSE) || defined(STONY)
  float big = texture2D(uNoise, p / 2900.0).r, fine = texture2D(uNoise, q / 41.0).g;
#endif
#else
  float metres; {                                           // (how much ground a pixel covers)
  vec2 px1 = dFdx(p), px2 = dFdy(p); metres = max(length(abs(px1) + abs(px2)), 0.02); metres = mix(max(sqrt(abs(px1.x * px2.y - px1.y * px2.x)), 0.26 * metres), metres, uPlain); }      // (seen level a pixel is long and narrow: from low down it would all be a blur)
  // the small patterns are laid from above on gentle ground and against the slope on steep ground, east or south, whichever it faces more: laid from above
  // on a steep one, tufts and stones were drawn out down the hill
  // (goX, goY: how far one goes over them from one pixel to the next. Looked along, a pixel is long and thin, and the photographs are asked with its true shape, by
  // the chip's own filter: with one size for both ways they were drawn out into fur across the line of sight)
  // (HUMPS, round 39: the ground stands up. A glance that comes in low meets a hump sooner than the level ground under it, so whatever lies on the ground is asked for where the glance meets it, and the humps
  // have a sunny side: painted on a level, every pattern was drawn out into strokes across the line of sight, and a hillside was combed like a coat. hit9: where the glance meets the ground; way9: how far that
  // moves for a metre of height; up9: how high the hump is; lean9: how it leans)
  vec3 hit9 = vWorld, lean9 = vec3(0.0);
#ifndef NORTH
  float dry9 = clamp(0.1 * vWorld.y - 0.1, 0.0, 1.0), up9 = 14.0 * (mid - 0.5) * dry9; vec3 way9 = vec3(0.0);
  if (uPlain < 0.5) { float k9 = max(-dot(rd, vNormal), 0.0); way9 = (rd + vNormal * k9) / max(k9, 0.14); hit9 -= way9 * up9; p = hit9.xz; q = p + hit9.y * vec2(0.30, 0.20); }
#endif
  float lodM = log2(metres);      // (which copy of a picture to ask is this and a number: a power of two each time was twelve of them)
  vec2 laid = p, sunLaid = uSunAz; float how9 = 0.0; vec3 goX3 = dFdx(vWorld), goY3 = dFdy(vWorld); vec2 goX = goX3.xz, goY = goY3.xz;
  if (vNormal.y < 0.74) {
    // (with 0.41 of the way downhill in it, so that a slope of 45 degrees is as long as it is: see ROCK in land-worn.js)
    bool east = abs(vNormal.x) > abs(vNormal.z); vec2 falls = 0.41 * (east ? vec2(sign(vNormal.x), 0.0) : vec2(0.0, sign(vNormal.z))); laid = vec2(east ? p.y : p.x, hit9.y - dot(p, falls)); how9 = east ? 1.0 : 2.0; sunLaid = vec2(east ? uSunAz.y : uSunAz.x, uSunDir.y - dot(uSunAz, falls));
    goX = vec2(east ? goX3.z : goX3.x, goX3.y - dot(goX3.xz, falls)); goY = vec2(east ? goY3.z : goY3.x, goY3.y - dot(goY3.xz, falls));
#ifndef NORTH
    way9.xz = vec2(east ? way9.z : way9.x, way9.y - dot(way9.xz, falls));
#endif
  }
  if (uPlain > 0.5) { goX = vec2(metres, 0.0); goY = vec2(0.0, metres); goX3 = vec3(metres, 0.0, 0.0); goY3 = vec3(0.0, metres, metres); }
  float big = vSlow.x, fine = textureLod(uNoise, laid / 41.0, (lodM + 2.632268)).g;
  vec2 step9 = vec2(0.0);      // (from here to a place 1.7 m nearer the sun, in points of the picture across and up)
#ifndef NORTH
  { float one9 = goX.x * goY.y - goX.y * goY.x, thin9 = abs(one9) / max(dot(goX, goX), dot(goY, goY)); one9 = 1.0 / (abs(one9) < 1e-7 ? 1e-7 : one9);      // (thin9: how long and thin a point of the picture is on the ground, 1 for a square)
    laid -= way9.xz * ((how9 == 0.0 ? 2.6 : 3.6) * (fine - 0.5) * dry9 * clamp(4.4 * thin9 - 0.35, 0.0, 1.0));      // (and small humps on the large ones. They move what lies on them and have no lean: from one point to the next that was noise, stitches along the edge of a hill)
    // (and from close by no lean: a point of the noise is 1.3 m wide, and between two of them its lean is one and the same: little squares on the corn)
    vec2 a9 = vec2(dFdx(up9), dFdy(up9)) * one9, g9 = clamp(vec2(a9.x * goY.y - a9.y * goX.y, a9.y * goX.x - a9.x * goY.x), -0.8, 0.8) * clamp(9.0 * thin9 - 0.40, 0.0, 1.0) * clamp(1.7 * metres - 0.65, 0.0, 1.0); lean9 = how9 == 0.0 ? vec3(g9.x, 0.0, g9.y) : how9 == 1.0 ? vec3(0.0, g9.y, g9.x) : vec3(g9, 0.0);
    step9 = 1.7 * one9 * vec2(sunLaid.x * goY.y - sunLaid.y * goY.x, goX.x * sunLaid.y - goX.y * sunLaid.x); step9 *= min(1.0, 2.5 / max(max(abs(step9.x), abs(step9.y)), 1e-3)) * clamp(7.0 * thin9 - 0.4, 0.0, 1.0); }
#endif
  goX = vec2(goX.x * 0.966 - goX.y * 0.259, goX.x * 0.259 + goX.y * 0.966) / 117.0; goY = vec2(goY.x * 0.966 - goY.y * 0.259, goY.x * 0.259 + goY.y * 0.966) / 117.0;      // (as cu, below)
#endif
#ifdef STRUCT
  vec3 Ng = normalize(vNormal + vec3(0.0, 1e-5, 0.0));      // (a sliver of a shape can have a normal of nothing, and the unit vector of nothing is no number: a black square of 4 by 4 points beside a parked aircraft, round 32)
#else
${WORN_LEAN}#endif
#ifdef BASE
${AROUND_LEAN}  if (relief.b == 0.5) hollow = spur;
#endif
#ifdef STRUCT
  hillSun(0.0);
#else
  hillSun(0.34 * (fine - 0.5) + 0.22 * (mid - 0.5) + 0.12 * spur);
#endif
#ifdef STRUCT
  float steep = 1.0 - Ng.y;
#else
  float steep = 1.0 - min(Ng.y, vNormal.y + 0.15);          // (where the mesh is a wall there is no meadow, whatever the picture of the slopes says)
#ifndef NORTH
  if (vNormal.y < 0.86) { vec3 own1 = cross(goX3, goY3); steep = max(steep, 0.86 - abs(own1.y) * inversesqrt(max(dot(own1, own1), 1e-12))); }      // (and on a wall the triangle's own lean: between a corner that looks up and one that looks out the way of the two is a gentle slope, and flat grey-green bars ran down Harrow's crags, cut with a ruler, round 38)
#endif
#endif
#ifdef NORTH
  steep += min(fwidth(vNormal.y) / metres, 0.02) * 30.0 * (0.6 * fine + 0.4 * mid - 0.5);      // (where the mesh breaks off, within one of its squares, the edge is torn: a bar of rock cut with a ruler lay over Farwatch)
#endif
  // a ragged waterline rather than a ruled one: moved in and out by some eight metres along a shore of any slope, so that the straight
  // edges of the grid do not show (but not on a cliff, where it would climb the rock)
  float stir = 1.6; if (abs(vWorld.y) < 9.0) { float lean = sqrt(max(1.0 - Ng.y * Ng.y, 0.0)) / max(Ng.y, 0.2); if (lean < 0.65) stir += 15.0 * lean * (1.0 - smoothstep(0.25, 0.65, lean)) * (1.0 - smoothstep(3.0, 9.0, abs(vWorld.y))); }
  float h = vWorld.y + (mid - 0.5) * stir;
#ifdef STRUCT
  vec2 bump = vec2(fine, mid) - 0.5;
#else
  // the ground close to (ground.js): treetops, tussocks, rock and bushes in one look, and a second one a step nearer the sun, so
  // that whatever stands up is lit on one side and dark on the other. Their smaller copies fade all of it to its own average
  vec2 cu = vec2(laid.x * 0.966 - laid.y * 0.259, laid.x * 0.259 + laid.y * 0.966) / 117.0, sunward = vec2(0.0);
#ifndef NORTH
  sunward = vec2(sunLaid.x * 0.966 - sunLaid.y * 0.259, sunLaid.x * 0.259 + sunLaid.y * 0.966) * (1.7 / 117.0);
#endif
  vec4 cover = vec4(0.419, 0.469, 0.505, 0.0), toSun = cover, sunny = vec4(0.0);      // (sunny: which side of a thing is the bright one)
#ifdef BASE
  bool onField = inField && steep < 0.1;      // (runway, taxiway, apron and the grass between: base-ground.js puts colours of its own over all of it. No wood, farm, road, heather or rock to ask about)
#else
  const bool onField = false;
#endif
  vec4 soil = vec4(0.5); vec2 sq = vec2(cu.y, -cu.x);
#ifdef NORTH
  float tuft = 0.0; if (steep < 0.55 && metres < 0.65) soil += (textureGrad(uSoil, sq * 9.75, vec2(goX.y, -goX.x) * 9.75, vec2(goY.y, -goY.x) * 9.75) - 0.5) * (1.0 - smoothstep(0.35, 0.65, metres));      // (nothing grows there: of all that follows only the broken stone is asked for, from near by)
#else
  if (steep < 0.55 && !onField) { cover = textureGrad(uCover, cu, goX, goY); float near2 = 2.4 - 1.7 * uEase, k9 = 1.0 - smoothstep(0.6 * near2, near2, metres); step9 *= k9; if (metres < 0.4) toSun = textureGrad(uCover, cu + sunward, goX, goY); }      // (nothing stands on a sheer wall)
  // (a second look a step nearer the sun says which side of a thing is the sunny one; where a point is as large as a third of that step its neighbours say the same for nothing, round 39)
  sunny = metres < 0.4 ? cover - toSun : -(dFdx(cover) * step9.x + dFdy(cover) * step9.y);
  float tuft = cover.g - 0.469;
  // photographs of the ground itself (land-worn.js, art/soil-2.webp): tussocks and stones at their own size from low down, and once more four times as
  // large, where a pixel has outgrown them
  if (steep < 0.55 && !onField && metres < 3.2) {
    float small1 = 0.0, large1 = 0.0; if (metres < 0.65) small1 = 1.0 - smoothstep(0.35, 0.65, metres); else large1 = smoothstep(0.65, 1.0, metres) * (1.0 - smoothstep(1.8, 3.2, metres)) * 0.8;      // (never both at once)
    if (small1 > 0.0) soil += (textureGrad(uSoil, sq * 9.75, vec2(goX.y, -goX.x) * 9.75, vec2(goY.y, -goY.x) * 9.75) - 0.5) * small1;
    else if (large1 > 0.0 && uPlain < 0.5 && uEase < 0.5) soil += (textureGrad(uSoil, cu * 2.3 + 0.37, goX * 2.3, goY * 2.3) - 0.5) * large1;
    tuft = max(tuft * (1.0 - 0.66 * small1) + (0.42 + 0.85 * small1 + 0.62 * large1) * max(soil.g - 0.5, -0.17), -0.50);      // (never less: the cracks in the photograph came out as black holes in the grass and under the trees)
  }
#endif
  float dryK = smoothstep(-0.4, 1.2, h);
#ifdef NORTH
  vec2 bump = vec2(fine - 0.5, mid - 0.5) * (0.3 + 0.7 * dryK);
#else
  float bedRim = fwidth(worn.b) / metres; float level1 = smoothstep(0.015, 0.20, abs(dot(rd, Ng))); tuft *= dryK * (0.45 + 0.55 * level1);       // (no tussocks on the bed of the sea; and seen level, light and dark are drawn out into streaks: less of them there)
  vec2 bump = vec2(fine - 0.5, mid - 0.5) * (0.3 + 0.7 * dryK); bump.x += 0.35 * dryK * sunny.g * min(0.10 + 1.8 * metres, 1.0);      // (close to, the drawn tussocks are bigger than their own picture is fine: every slope was strewn with the same black commas)
#endif
#endif
#ifdef STRUCT
  vec3 alb = vec3(0.0); float rocky = 0.0, wood = 0.0, lift = 0.0, beach = 1.0;
#else
  // rock on steep ground and high up, green on gentle ground, pale sand low down by the water. Where one gives way to the other
  // it does so tuft by tuft and ledge by ledge, not as a blur
  float rocky = 0.0;
  if (!onField) { float upHill = steep + (mid - 0.5) * 0.20 + 0.03 * tuft; if (h > 650.0) upHill += 0.22 * smoothstep(650.0, 1250.0, h); rocky = max(uBare, smoothstep(0.21, 0.33, upHill)); }
  // where the shore is a beach, and where rock and boulders go down into the water (an atoll is all beach, the airfield's shore too)
  float beach = 1.0;
#ifndef NORTH
  bool byWater = h < 14.0 && !onField;      // (higher up there is no shore of any kind)
  if (byWater && uWornK > 0.0) beach = smoothstep(0.47, 0.55, vSlow.y + 0.22 * (mid - 0.5) - 0.5 * steep);
#ifdef BASE
  if (byWater && baseR < 1700.0) beach = max(beach, 1.0 - smoothstep(900.0, 1700.0, baseR));
#endif
  // (sand is blown further in than boulders are thrown: behind those it is grass at once, or a level point was a grey desert 300 m wide)
  float low = 0.0; if (byWater) low = (1.0 - smoothstep(mix(1.2, 3.0, beach), mix(3.8, 6.5, beach), h + (big - 0.5) * 3.0 + 3.0 * tuft + 2.5 * (fine - 0.5))) * (1.0 - smoothstep(0.2, 0.45, steep)) * (1.0 - min(1.2 * uBare, 1.0));
  if (low > 0.0 && low < 1.0) { float far9 = 0.16 * smoothstep(0.3, 1.8, metres); low = smoothstep(0.36 - far9, 0.60 + far9, low + 4.0 * low * (1.0 - low) * (0.55 * (fine - 0.5) + (0.60 - 1.8 * far9) * tuft + 0.35 * (mid - 0.5))); }      // (turf ends in tongues and tussocks: over 300 m of level shore it faded into the sand, round 38)
  float sandy = low * beach; if (sandy > 0.0 && beach < 1.0) sandy = low * smoothstep(0.30, 0.70, beach + 0.9 * (fine - 0.5) + 1.1 * (mid - 0.5) + 0.8 * tuft);
#endif
  float damp = smoothstep(0.05, -0.65, spur);
  // beds, facets and ledges of rock, along whichever way the face runs, and up it (only where there is rock)
  vec3 rock = vec3(0.17, 0.158, 0.14), cut = vec3(0.0);
  float shelf9 = 0.0, bed9 = 0.0, face = 0.0, strata = 0.5, crag = 0.0, ledge = 0.08, far = log2(max(metres, 0.6 * fwidth(vWorld.y)));
  if (rocky > 0.01) {
#ifdef GORGE
    strata = textureLod(uNoise, vec2((p.x + p.y) / 1300.0, vWorld.y / 52.0), far + 2.3).r;      // uneven layers across a rock face
#endif
#ifdef NORTH
${ramps(NORTH_BEDS)}#endif
${ramps(ROCK)}#ifndef NORTH
    rock = mix(rock, vec3(0.098, 0.100, 0.070) * (0.7 + 0.6 * fine), 0.62 * smoothstep(0.70, 0.90, Ng.y) * (1.0 - uBare));      // (where it lies nearly level it is old: moss and lichen)
    // (as far up as the sea throws its spray it is dark: weed below, then black lichen)
    if (h < 22.0) rock = mix(rock, mix(vec3(0.030, 0.032, 0.020), vec3(0.062, 0.057, 0.050), smoothstep(1.0, 4.0, h)) * clamp(1.0 + 2.0 * face, 0.3, 2.0), 0.86 * (1.0 - smoothstep(3.0, 17.0, h * (1.0 + 1.6 * uBare) + 12.0 * (mid - 0.5) + 5.0 * (fine - 0.5))));
    // (skerries and stacks, round 26: over the black of the tide a belt of yellow lichen, and white tops where the gulls sit. Dark all over, Gull Rocks were holes cut in the sea)
    if (uBare > 0.5 && h > 2.0) {
      rock = mix(rock, vec3(0.200, 0.148, 0.048) * (0.6 + 0.8 * fine), 0.45 * uBare * smoothstep(2.5, 5.0, h) * smoothstep(13.0, 7.0, h) * smoothstep(0.50, 0.66, fine + 0.3 * (mid - 0.5)));
      rock = mix(rock, vec3(0.400, 0.385, 0.340) * (0.75 + 0.5 * fine), 0.62 * uBare * smoothstep(6.0, 12.0, h) * smoothstep(0.50, 0.70, mid + 0.55 * (fine - 0.5) + 0.10 * smoothstep(0.80, 0.97, Ng.y)) * clamp(1.0 + 1.6 * face, 0.3, 1.0));
    }
    // (black where water runs down it, grass on its ledges and in its gullies, more of it the less steep it is)
    rock *= 1.0 - 0.38 * damp * smoothstep(0.35, 0.60, mid);
    float soft = 0.04 + 0.14 * smoothstep(0.5, 5.0, metres), edge = rocky + 0.60 * crag - (1.05 - 0.75 * smoothstep(0.35, 0.75, steep)) * (ledge - 0.08) * (1.0 - uBare) - 0.22 * damp * (1.0 - smoothstep(0.35, 0.60, steep)) - 0.42;      // (from near its edge is an edge)
    // (but never one cut with scissors, round 24: the turf frays, blade and crumb, and beside it the stone is dark with moss and earth)
    // (and on gentle ground rock comes out as a back of stone here and there, some metres across, not as shreds and splinters all over the turf, round 26)
    float gentle9 = 1.0 - smoothstep(0.24, 0.42, steep); edge += gentle9 * (1.0 - uBare) * (1.5 * (fine - 0.5) - 0.42 * crag - 0.10);
    soft = max(soft, 0.10 + 0.06 * gentle9); edge += 0.30 * (soil.g - 0.5) + 0.12 * tuft; rock = mix(rock, vec3(0.074, 0.076, 0.046) * (0.5 + fine), 0.62 * smoothstep(0.26, 0.02, edge) * (1.0 - uBare));
    rocky = smoothstep(-soft, soft, edge);
#endif
  }
  // what grows: grass, deep green where water gathers and thin and straw-coloured on the backs of the ridges; heather in patches with an edge of
  // their own; bracken; bare earth where the slope has slipped. Which one it is, is asked of how the ground lies, not only of noise
  float heathN = 0.5; vec3 green = vec3(0.07);
#ifdef NORTH
  heathN = vHeath;
#else
  if (rocky < 0.99 && low < 0.99 && !onField) {
    heathN = textureLod(uNoise, q / 870.0 + 0.37, (lodM - 1.766112)).r;
    green = mix(vec3(0.050, 0.069, 0.024), vec3(0.112, 0.118, 0.044), smoothstep(0.30, 0.70, big + 0.55 * (mid - 0.5)));
    green = mix(green, vec3(0.166, 0.138, 0.074), 0.70 * smoothstep(0.36, 0.82, 0.5 + 0.60 * (mid - 0.5) + 0.42 * tuft + 0.26 * (fine - 0.5) + 0.20 * spur + 0.40 * (big - 0.5) + 0.30 * clamp((h - 250.0) / 650.0, 0.0, 1.0) * (0.6 + spur)));
    if (damp > 0.01) green = mix(green, vec3(0.046, 0.066, 0.027), 0.75 * damp * smoothstep(0.30, 0.55, mid + 0.4 * tuft + 0.35 * damp));
    float heather = heathN - 0.535 + 0.34 * tuft + 0.22 * (fine - 0.5) + 0.06 * spur, heath = smoothstep(0.015, 0.120, heather);
    if (heath > 0.0) { heath *= smoothstep(14.0, 60.0, h) * (1.0 - smoothstep(700.0, 1000.0, h)); 
      // (a moor is never one brown: old heather nearly black in clumps, what was burnt off some years ago paler and redder beside it, and grass coming through. All one tone it was a ploughed field, round 39)
      green = mix(green, mix(vec3(0.038, 0.032, 0.023), vec3(0.094, 0.068, 0.046), clamp(0.5 + 2.3 * (fine - 0.5) + 1.2 * tuft + 1.4 * (mid - 0.5), 0.0, 1.0)), heath * clamp(0.82 + 1.6 * (0.52 - fine) - 0.45 * tuft, 0.45, 0.90)); }
    // (straw and green run into each other, and from further off a tussock is less of a light and a dark, round 39: with an edge to every patch a hillside was a soldier's coat)
    green *= 1.0 + mix(1.25, 0.82, clamp(1.6 * metres - 0.5, 0.0, 1.0)) * tuft + 0.9 * (mid - 0.5) + 0.5 * (heathN - 0.5);
    // meadows are never one green: buttercup, sorrel and clover in drifts a few metres wide, on the lower ground
    if (metres < 2.0 && h < 330.0 && steep < 0.24 && heather < 0.02) {
      float drift1 = smoothstep(0.54, 0.64, fine + 0.35 * tuft); if (drift1 > 0.0) drift1 *= smoothstep(0.47, 0.55, heathN + 0.3 * (mid - 0.5)) * smoothstep(330.0, 180.0, h) * smoothstep(0.24, 0.12, steep) * (1.0 - smoothstep(0.8, 2.0, metres)) * smoothstep(0.02, -0.07, heather);          // (well away from the heather: up to its very edge they drew a yellow line round every patch of it)
      if (drift1 > 0.0) green = mix(green, mix(vec3(0.185, 0.160, 0.026), vec3(0.150, 0.078, 0.044), smoothstep(0.48, 0.56, mid + 0.4 * (heathN - 0.5))) * (0.7 + 1.2 * soil.g), 0.42 * drift1);
    }
    // where sheep have gone along the slope for longer than anybody knows: narrow treads one above the other, worn through here and there
    if (metres < 0.9 && steep > 0.055 && steep < 0.24) {      // (they run along the slope. With seven parts of noise to one of height in them they ran along the noise, and were worms all over the hill, round 38)
      float tread = abs(fract(vWorld.y / 2.3 + 1.30 * mid + 0.75 * fine) - 0.5) * 2.0;
      green *= 1.0 + 0.7 * (0.11 * smoothstep(0.50, 0.85, tread) - 0.17 * (1.0 - smoothstep(0.10, 0.45, tread))) * smoothstep(0.40, 0.56, fine + 0.3 * tuft) * smoothstep(0.055, 0.10, steep) * smoothstep(0.24, 0.17, steep) * (1.0 - smoothstep(0.35, 0.9, metres)) * smoothstep(0.42, 0.60, heathN + 0.5 * (mid - 0.5));
    }
    // scree: grey stones under the steep places and down the gullies out of them, coarser and paler the longer they have lain
    float scree = smoothstep(0.125, 0.180, steep + 0.12 * (fine - 0.5) + 0.12 * tuft);
    if (scree > 0.0 && h > 40.0) {
      scree *= smoothstep(0.47, 0.60, 0.47 + 0.9 * (mid - 0.5) + 0.14 * (soil.b - 0.5) + 0.08 * tuft + 0.42 * (fine - 0.5) + 0.12 * damp + 0.22 * smoothstep(180.0, 800.0, h) - 0.10 * heath) * smoothstep(40.0, 130.0, h);
      green = mix(green, mix(vec3(0.104, 0.099, 0.078), vec3(0.176, 0.162, 0.140), smoothstep(150.0, 600.0, h)) * (0.55 + 0.9 * fine) * (1.0 + 0.6 * tuft) * (0.48 + 1.04 * mix(soil.b, fine, 0.30)), 0.70 * scree);
    }
    // the stones in the bed of a burn, where water has washed them bare (not on the rim 40 m from it, where b runs through the same numbers: see burn, below)
    // (a wide bed of them where it comes down steep; through fields and meadows it runs between its banks, and there was a grey road of stones 30 m wide)
    if (abs(worn.b - 0.1) < 0.07 && uWornK > 0.0) { float hilly = smoothstep(0.03, 0.13, steep) * smoothstep(60.0, 240.0, h), bedWide = mix(0.0055, 0.024, hilly); green = mix(green, mix(vec3(0.068, 0.072, 0.056), vec3(0.165, 0.156, 0.134), smoothstep(0.36, 0.66, fine + 0.6 * tuft)) * (0.4 + 1.2 * soil.a), (0.30 + 0.35 * hilly) * smoothstep(0.30, 0.18, steep) * smoothstep(0.34, 0.56, mid + 0.5 * (fine - 0.5)) * smoothstep(1.0, 0.25, (abs(worn.b - 0.1) + (0.012 + 0.45 * bedWide) * (fine - 0.5)) / bedWide) * smoothstep(0.018, 0.010, bedRim) * smoothstep(2.0, 6.0, h)); }
  }
#endif
  vec3 alb = green; float lift = 0.0, wood = 0.0;
#ifndef NORTH
  if (!onField) {
  if (shelf9 > 0.0) green = mix(green, mix(vec3(0.030, 0.043, 0.015), vec3(0.082, 0.092, 0.034), smoothstep(0.62, 0.36, fine + 0.8 * tuft)), 0.85 * shelf9);      // (bushes and long grass on the benches of a wall: ROCK)
  // (what holds on to a wall is no meadow: dull, and in the light and shade of the stone it grows on. As bright and flat as the field below it was a sticker)
  if (steep > 0.24 && rocky < 0.99) { float hold9 = smoothstep(0.24, 0.40, steep); green = mix(green, vec3(0.050, 0.057, 0.028), 0.62 * hold9) * (1.0 + hold9 * clamp(1.7 * face, -0.6, 0.5)); if (crag != 0.0) rocky = max(rocky, 0.30 * hold9 * (1.0 - shelf9)); }      // (and thin: stone shows through it)
  alb = mix(mix(green, rock, rocky), vec3(0.44, 0.375, 0.275) * (1.0 + 0.5 * tuft) * (0.86 + 0.28 * mid), sandy);
  // (what the last high water left on the sand: weed and sticks in a broken line)
  if (sandy > 0.01 && metres < 4.0) alb = mix(alb, vec3(0.058, 0.046, 0.030), 0.75 * sandy * (1.0 - smoothstep(0.10, 0.45, abs(h - 2.5 - 1.6 * (big - 0.5)))) * smoothstep(0.50, 0.62, fine + 0.7 * tuft) * (1.0 - smoothstep(1.5, 4.0, metres)));
  float stones9 = max(low - sandy, 0.0);
  if (stones9 > 0.0) {      // (dry and pale above the tide, black where it is wet, brown weed on what the tide covers; every boulder lit on its sunny side: lift, below)
    float block9 = mix(0.5, textureGrad(uSoil, sq * 3.6 + 0.21, vec2(goX.y, -goX.x) * 3.6, vec2(goY.y, -goY.x) * 3.6).a, 0.35 + 0.65 * smoothstep(0.36, 0.58, mid));      // (and boulders of a man's height among them, more in one place than in the next, round 39: from 60 m the small ones run together, and the shore was a grey smear)
    vec3 stone1 = mix(vec3(0.112, 0.106, 0.095), vec3(0.182, 0.172, 0.153), smoothstep(1.6, 4.2, h + 1.6 * (fine - 0.5))) * (0.78 + 0.44 * fine) * (0.80 + 0.40 * smoothstep(0.30, 0.72, cover.b)) * (1.0 + 0.6 * tuft) * (0.40 + 1.20 * soil.a) * (0.24 + 1.52 * block9);
    stone1 = mix(stone1, vec3(0.092, 0.078, 0.030) * (0.5 + 1.0 * soil.a), 0.75 * smoothstep(1.9, 0.7, h) * smoothstep(0.44, 0.58, fine + 0.5 * (cover.b - 0.5)));
    alb = mix(alb, stone1, 0.92 * stones9);
  }      // (boulders and dark wet rock along the rest of the shore)
  alb *= 1.0 + (0.14 + 0.26 * level1) * (fine - 0.5); if (h < 1.4) alb *= mix(0.62, 1.0, smoothstep(0.0, 1.4, h));                // wet at the water's edge
  // what stands up out of the ground: bushes and boulders in the open, in some places more than others, and the tops of the woods
  // (from close by they were flat discs, and there trees.js has stones and bushes that stand)
  if (max(cover.a, cover.a - sunny.a) > 0.04) {      // (nowhere else is there any)
  float bare = max(smoothstep(0.22, 0.75, metres), uPlain) * (1.0 - rocky) * (1.0 - sandy) * smoothstep(0.40, 0.60, mid + 0.5 * (big - 0.5) + 0.2 * damp), bush = smoothstep(0.10, 0.45, cover.a) * bare * (1.0 - 0.65 * smoothstep(1.0, 3.0, metres));
  lift = clamp(sunny.a, -0.35, 0.35) * bare * 1.2;
  alb = mix(alb, mix(vec3(0.045, 0.062, 0.022), rock * 0.9, step(0.55, fract(big * 37.0))), bush);
  }
  lift += stones9 * 1.5 * sunny.b;
  }
#endif
#endif
#ifdef GORGE
  // the gorge's own rock: warm beds of sandstone, pale and rust, darkened by the damp below, with streaks of water stain; and woods on the ledges and the top
  if (rocky > 0.01) {
    float bed = textureLod(uNoise, vec2((p.x - p.y) / 5200.0, (vWorld.y + (mid - 0.5) * 9.0) / 210.0), far + 0.3).r, stain = textureLod(uNoise, vec2((p.x + p.y) / 190.0, vWorld.y / 900.0), far + 0.4).g;
    vec3 sand = mix(vec3(0.24, 0.135, 0.08), vec3(0.46, 0.345, 0.225), smoothstep(0.36, 0.64, bed)) * (0.62 + 0.76 * strata) * (0.80 + 0.4 * fine) * clamp(1.0 + 1.9 * face, 0.12, 2.2);
    sand *= mix(1.0, 0.55, smoothstep(0.50, 0.66, stain)) * (0.62 + 0.38 * smoothstep(0.0, 130.0, h)) * mix(0.38, 1.0, smoothstep(1.0, 12.0, h + 9.0 * (mid - 0.5)));
    alb = mix(alb, sand, rocky);
  }
#endif
#if defined(GORGE) || defined(WILD)
  if (rocky < 0.99 && uWornK > 0.0) wood = woodland(textureLod(uNoise, WOOD_AT(p), (lodM - 2.547932)).r + RAGGED, h, steep, 0.0, 0.0);
#endif
#ifdef NORTH
  float glow9 = 0.0, fast9 = 0.0; vec3 ice9 = vec3(0.0);
${ramps(NORTH_GROUND)}#endif
  float depth = max(-h, 0.0);
#ifdef NORTH
  if (depth > 0.0) {      // (stones and weed under clear cold water, pale and green close to the shore. All one black it was a moat round the snow)
    vec3 bed9 = mix(vec3(0.140, 0.143, 0.168), vec3(0.046, 0.058, 0.070), smoothstep(0.44, 0.58, 0.6 * mid + 0.4 * fine)) * (0.75 + 0.5 * soil.a); bed9 = mix(bed9, vec3(0.190, 0.285, 0.345), smoothstep(1.6, 0.2, depth + 1.5 * (fine - 0.5)));
    alb = mix(alb, mix(bed9, vec3(0.24, 0.62, 0.68), vIce), smoothstep(0.0, 1.0, depth));
  }
#else
${SEA_BED}#endif
  float paved = 0.0;
#ifdef TOWN
  float townSun = 1.0, townOpen = 1.0, townLamp = 0.0;      // (what the town's own map says of sun, sky and street lamps here: town-paint.js)
  // the country round the harbour town (town.js): woods, a patchwork of fields, the town's own ground, and the roads.
  // As on the airfield, each is how much of the pixel it covers, so it fades with distance instead of sparkling
  vec2 homeW = fwidth(vHome);
  float metre = max(max(homeW.x, homeW.y), 0.05), timber = 0.0, kept1 = 0.0;      // (kept1: how far farms, town and airfield have it here, for the woods' shadow below)
  if (h > 9.0 && h < 620.0 && steep < 0.27 && !onField) timber = texture2D(uNoise, WOOD_AT(p)).r;      // (no wood stands anywhere else)
  if (!onField) {
    vec2 uv5 = vTown, f = uv5 + (vec2(big, mid) - 0.5) * vec2(190.0, 40.0) + (vec2(mid, heathN) - 0.5) * vec2(46.0, 60.0);
    float farm = h > 7.0 && h < 210.0 && steep < 0.10 ? farmland(f, h, steep) : 0.0, town = inTown(uv5), busy = town;
#ifdef BASE
    if (abs(vBase.x) < 800.0 && abs(vBase.y + 60.0) < 350.0) busy = max(busy, 1.0 - smoothstep(0.85, 1.05, length((vBase + vec2(0.0, 60.0)) / vec2(760.0, 330.0))));      // (and nothing grows on the airfield)
#endif
    kept1 = max(farm, busy); if (timber > 0.36) wood = woodland(timber + RAGGED, h, steep, farm, busy);
    if (farm > 0.01) {
      vec2 g = f / vec2(178.0, 104.0); g.x += 0.37 * floor(g.y);
      vec2 id = floor(g), fr = fract(g);
      float k = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453), k2 = fract(k * 57.31);
      vec3 crop = k < 0.3 ? vec3(0.32, 0.25, 0.10) : k < 0.55 ? vec3(0.098, 0.136, 0.044) : k < 0.72 ? vec3(0.124, 0.092, 0.064) : k < 0.9 ? vec3(0.162, 0.176, 0.070) : vec3(0.37, 0.315, 0.095);
      // whoever works a field drives up and down it in straight lines, the same width every time: every second swath leans the other way and is a little paler; the plough leaves
      // furrows, the drill leaves rows; grass that is only grazed has none of it. (the lines are straighter than the hedges, and turned a little otherwise in every field)
      float turn9 = (k2 - 0.5) * 0.36, till = k < 0.3 || k > 0.9 ? 1.0 : k > 0.55 && k < 0.72 ? 0.8 : 0.35; vec2 f9 = uv5 + vec2(150.0, 60.0) * (big - 0.5); f9 = vec2(f9.x - turn9 * f9.y, f9.y + turn9 * f9.x);
      float along9 = k2 < 0.5 ? f9.x : f9.y, swath = clamp((abs(fract(along9 / 24.0) - 0.5) * 2.0 - 0.5) * 12.0 / (metre + 0.3), -1.0, 1.0) * 0.065, plough = k > 0.55 && k < 0.72 ? 1.0 : 0.0;
      if (metre < 0.42) swath += (0.12 + 0.12 * plough) * sin(along9 * (8.4 - 3.2 * plough)) * (1.0 - smoothstep(0.18, 0.42, metre));
      crop *= (0.80 + 0.36 * fract(k * 23.7)) * (k < 0.15 ? vec3(0.94, 0.96, 1.12) : vec3(1.0));      // (no two farmers sow on the same day; and where the corn is cut, stubble and earth)
      crop *= (0.93 + 0.14 * mid) * (1.0 + mix(1.1, 0.42, till) * tuft) * (1.0 + swath * till);
      vec2 e = min(fr, 1.0 - fr) * vec2(178.0, 104.0);
      // where the tractor goes, the same way every time: two ruts every 24 m through the crop, and once round along its edge
      if (metre < 5.0 && (k < 0.3 || k > 0.55)) {
        float over = along9, lane1 = abs(fract(over / 24.0) - 0.5) * 24.0, rut = abs(lane1 - 0.95), edge2 = abs(abs(min(e.x, e.y) - 7.0) - 0.95), w1 = 0.24 + 0.5 * metre;
        float ruts = max(1.0 - smoothstep(w1, w1 + 0.25 + 0.3 * metre, rut), 1.0 - smoothstep(w1, w1 + 0.25 + 0.3 * metre, edge2));
        crop *= 1.0 - 0.30 * ruts * min(1.0, 0.55 / metre + 0.12) * (1.0 - smoothstep(2.5, 5.0, metre)) * smoothstep(5.0, 7.0, min(e.x, e.y) + 1.5);
      }
      float hedge = 0.0, up1 = 0.0;
      if (min(e.x, e.y) < 10.0 + 1.4 * metre) {      // (only near its rim: nothing of all this reaches further in)
      hedge = (1.0 - smoothstep(2.0, 2.0 + 1.2 * metre + 1.0, min(e.x, e.y) + 7.0 * tuft + 3.0 * (fine - 0.5))) * min(1.0, 5.0 / metre) * step(0.18, fract(k * 91.3 + 0.13 * floor((f.x + f.y) / 60.0)));      // (trees and bushes in a row, thick here and thin there, with gaps)
      // (up the hill, over some twenty metres, the fields have dry walls instead: narrow, straighter, grey, dark along the foot of the side away from the light)
      up1 = smoothstep(19.0, 25.0, h); float edge1 = min(e.x, e.y) + 0.8 * (fine - 0.5), wall1 = up1 * step(0.10, fract(k * 91.3 + 0.13 * floor((f.x + f.y) / 60.0)));
      if (wall1 > 0.0) {
      crop = mix(crop, vec3(0.074, 0.088, 0.034) * (0.7 + 0.6 * fine), 0.75 * wall1 * (1.0 - smoothstep(1.2, 3.2 + metre, edge1 + 3.0 * tuft)) * min(1.0, 3.4 / metre));      // (nettles and long grass the plough does not reach)
      crop = mix(crop, vec3(0.036, 0.046, 0.020), 0.6 * wall1 * (1.0 - smoothstep(0.7, 1.5 + metre, edge1)) * min(1.0, 2.0 / metre));
      crop = mix(crop, vec3(0.158, 0.150, 0.128) * (0.35 + 1.3 * soil.b), 0.90 * wall1 * (1.0 - smoothstep(0.40, 0.60 + 0.8 * metre, edge1)) * min(1.0, 0.95 / metre));
      } }
      // a track to the farms along every third row of fields or so, beside its hedge: two pale ruts with grass between them, worn wide in soft places
      if (metre < 9.0 && fract(sin(id.y * 91.7) * 4375.5) > 0.64) {
        float off9 = abs(fr.y * 104.0 - 6.4 + 1.6 * (mid - 0.5) + 0.7 * (fine - 0.5)), wide9 = 1.30 + 0.5 * smoothstep(0.55, 0.70, mid);
        float worn9 = (1.0 - smoothstep(wide9, wide9 + 0.35 + metre, off9)) * min(1.0, 2.6 / metre), crown9 = (1.0 - smoothstep(0.40, 0.62 + 0.4 * metre, off9)) * (1.0 - smoothstep(0.5, 1.3, metre));
        crop = mix(crop, vec3(0.092, 0.108, 0.042) * (0.7 + 0.6 * fine), 0.70 * (1.0 - smoothstep(wide9 + 0.6, wide9 + 1.6 + metre, off9 + 2.0 * tuft)) * min(1.0, 4.0 / metre));      // (the verge it runs in)
        crop = mix(crop, mix(vec3(0.205, 0.172, 0.122), vec3(0.232, 0.212, 0.172), smoothstep(0.40, 0.62, fine)) * (0.78 + 0.44 * soil.b), 0.85 * worn9 * (1.0 - 0.85 * crown9)); hedge *= 1.0 - worn9;
      }
      if (uSunDir.y < 0.24) crop = mix(crop, vec3(dot(crop, vec3(0.30, 0.59, 0.11))) * vec3(1.03, 1.0, 0.88), 0.34 * (1.0 - smoothstep(0.03, 0.24, uSunDir.y))) * mix(0.74, 1.0, smoothstep(0.03, 0.24, uSunDir.y)) * (1.0 - 0.30 * smoothstep(4.8, 6.6, uLamps));      // (colour goes out of things with the light: after sunset the corn shone among black hills)
      float field9 = smoothstep(0.20, 0.58, farm + 0.36 * (fine - 0.5) + 0.20 * (mid - 0.5) + 0.60 * tuft) * (1.0 - busy); lift *= 1.0 - field9; rocky *= 1.0 - field9;      // (the light and dark of bushes and of the rock under it stayed on the corn without them: black cracks)
      alb = mix(alb, mix(crop, vec3(0.034, 0.050, 0.019) * (0.6 + 0.9 * fine), 0.9 * hedge * (1.0 - up1)), field9);      // (tilled or not: half a field laid over half a hillside showed the heather through the corn, and its corners as ruled lines on the hill)
    }
    if (town > 0.01 || abs(uv5.x) < 330.0 && abs(uv5.y - 160.0) < 190.0) {
${TOWN_GROUND}
    }
    if (vRoad < uRoadNear && metre < 24.0 && all(greaterThan(vHome, uRoadIn.xy)) && all(lessThan(vHome, uRoadIn.zw))) {
    float road = 1e9, part8 = 0.0; vec2 way8 = vec2(1.0, 0.0);
    for (int i = 0; i < ${SEGS}; i++) {
      vec2 ab = uRoads[i].zw, q = vHome - uRoads[i].xy; float s8 = clamp(dot(q, ab) * uRoadK[i], 0.0, 1.0); vec2 d = q - ab * s8;
      float r8 = dot(d, d); if (r8 < road) { road = r8; part8 = s8; way8 = ab; }
    }
    if (road < 1300.0) {
    float mid8 = sqrt(road); road = mid8 + (mid - 0.5) * 1.6 + (fine - 0.5) * 0.7;
    float lane = (1.0 - smoothstep(4.2, 4.6 + metre, road)) * min(1.0, 9.0 / metre) * step(1.0, h);
    float verge = (1.0 - smoothstep(6.0, 11.0 + metre, road)) * min(1.0, 14.0 / metre) * step(1.0, h);
    { vec2 t1 = abs(uv5 - vec2(0.0, 175.0)); float inside1 = 1.0 - smoothstep(-20.0, 0.0, max(t1.x - 330.0, t1.y - 175.0)); lane *= 1.0 - inside1; verge *= 1.0 - inside1; }      // (in the town the road is one of its streets)
    // (a road that ends among the fields does not stop as if cut off with a knife: the tar gives way to gravel, the gravel to two ruts)
    float end8 = smoothstep(20.0, 170.0, min(distance(vHome, uRoadEnd.xy), distance(vHome, uRoadEnd.zw)) + 60.0 * (mid - 0.5));
    verge *= 0.35 + 0.65 * end8; alb = mix(alb, vec3(0.27, 0.235, 0.165), 0.65 * verge);
    if (end8 < 1.0) { alb = mix(alb, vec3(0.190, 0.165, 0.125) * (0.6 + 0.8 * soil.b), (1.0 - end8) * (1.0 - smoothstep(1.5, 1.9 + metre, road)) * min(1.0, 3.6 / metre) * step(1.0, h)); lane *= end8; }
    vec3 tar = vec3(0.095, 0.094, 0.094);
    if (lane > 0.0 && metre < 2.5) {      // (from low down: laid in lengths, each with an age of its own, paler where the wheels go, darker down the middle; a broken line there and one along each edge, half worn away)
      float along8 = part8 * length(way8), len8 = along8 / 37.0, own8 = fract(sin(floor(len8) * 12.9898 + way8.x * 0.37) * 437.5453), near8 = 1.0 - smoothstep(1.2, 2.5, metre), w8 = metre * 0.6 + 0.03;
      tar *= (0.80 + 0.42 * own8) * (0.72 + 0.56 * soil.b) * (1.0 + 0.20 * (1.0 - smoothstep(0.35, 0.80, abs(abs(mid8 - 2.05) - 0.8))) * near8);
      float line8 = clamp((0.075 - mid8) / w8 + 0.5, 0.0, 1.0) * step(0.55, fract(along8 / 9.0)) + clamp((0.065 - abs(mid8 - 3.65)) / w8 + 0.5, 0.0, 1.0) * 0.8;
      tar = mix(tar, vec3(0.42, 0.41, 0.38), clamp(line8, 0.0, 1.0) * min(1.0, 0.16 / w8) * (0.45 + 0.5 * smoothstep(0.35, 0.6, fine)) * near8);
    }
    alb = mix(alb, tar, lane);
    paved = max(paved, 0.8 * lane);
    // where a burn runs under it, a bridge: a low wall of stone along either side, a little longer than the water is wide, and the dark under the arch beyond it
    if (abs(worn.b - 0.1) < 0.030 && uWornK > 0.0 && h > 2.5 && metre < 6.0) {
      float span = (1.0 - smoothstep(0.018, 0.024, abs(worn.b - 0.1))) * smoothstep(0.018, 0.010, bedRim), wall5 = abs(road - 4.9), w5 = 0.42 + 0.5 * metre;
      alb = mix(alb, vec3(0.028, 0.030, 0.024), 0.75 * span * (1.0 - smoothstep(0.004, 0.009, abs(worn.b - 0.1))) * smoothstep(4.6, 5.2, road) * (1.0 - smoothstep(6.4, 7.6 + metre, road)));
      float stone5 = span * (1.0 - smoothstep(w5, w5 + 0.25 + 0.3 * metre, wall5)) * min(1.0, 1.1 / metre);
      alb = mix(alb, vec3(0.235, 0.220, 0.195) * (0.45 + 1.1 * soil.b), 0.95 * stone5); paved = max(paved, stone5);
    }
    } }
  }
#endif
#ifndef STRUCT
  float woodShade = 1.0, crownLight = 0.0;
#if defined(TOWN) || defined(GORGE) || defined(WILD)
  // a wood stands ten to twenty metres high: the open ground beside it, away from the sun, lies in its shadow
#ifdef TOWN
  bool near1 = timber > 0.44;
#else
  bool near1 = uWornK > 0.0;
#endif
  if (!onField && near1 && wood < 0.98 && h > 9.0 && steep < 0.27 && metres < 7.0 - 6.0 * uEase) {
    float high = min(15.0 / max(uSunDir.y, 0.12), 70.0), beside = textureLod(uNoise, WOOD_AT(p + uSunAz * high), (max(lodM, 1.584963) - 2.547932)).r + RAGGED;
    if (beside > 0.515) woodShade = 1.0 - 0.80 * smoothstep(0.515, 0.545, beside) * (1.0 - wood) * smoothstep(9.0, 16.0, h) * (1.0 - smoothstep(420.0, 620.0, h)) * (1.0 - smoothstep(0.16, 0.27, steep));
#ifdef TOWN
    woodShade = mix(woodShade, 1.0, kept1);
#endif
  }
#endif
  if (wood > 0.0) {                                         // treetops: dark between them, each a green of its own, in clumps of taller and lower ones, firs here and broad crowns there
    // (close to, a photograph of a wood from straight above, 95 m a side; further off, where it would repeat, whole clumps out of the drawn one)
    float nearK = 1.0 - smoothstep(1.6, 4.5, metres), crown = 0.5, crownSun = 0.5;
    if (nearK > 0.0) { vec2 c4 = cu * 1.2316 + 0.21; float l4 = (lodM + 2.432959); crown = mix(0.5, textureLod(uSoil, c4, l4).r, nearK); crownSun = metres < 0.4 ? mix(0.5, textureLod(uSoil, c4 + sunward * 1.7, l4).r, nearK) : crown; }
    if (metres >= 0.4) crownSun += clamp(1.38 * (dFdx(crown) * step9.x + dFdy(crown) * step9.y), -0.3, 0.3);      // (at a wood's rim the next point may never have asked for its crowns: whatever a chip says there stays small)
    vec2 c3 = vec2(cu.y, -cu.x) * 0.27 + 0.31; float l3 = (lodM - 0.962969), clump = 0.42, clumpSun; if (metres > 0.8) clump = mix(0.42, textureLod(uCover, c3, l3).r, smoothstep(0.8, 1.6, metres)); clumpSun = clump; if (metres > 1.6 && metres < 14.0 - 12.0 * uEase) clumpSun = textureLod(uCover, c3 + vec2(sunward.y, -sunward.x) * 1.9, l3).r;
    // (seen along the ground, as far as trees stand on it, the painted crowns were drawn out into brush strokes between them: there it is shade, with little in it)
    float flat9 = (1.0 - smoothstep(0.45, 0.85, abs(dot(rd, Ng)))) * (1.0 - smoothstep(650.0, 1000.0, dist)) * (1.0 - uPlain), crownC = mix(cover.r, 0.30, 0.8 * flat9); crown = mix(crown, 0.34, 0.8 * flat9); crownSun = mix(crownSun, 0.34, 0.8 * flat9);
    float kind = smoothstep(0.40, 0.60, heathN + 0.4 * (cover.r - 0.42) - 0.10 * damp);
    vec3 leaf = mix(mix(vec3(0.034, 0.047, 0.015), vec3(0.074, 0.078, 0.024), clamp(0.5 + 2.4 * (mid - 0.5) + 1.2 * (fine - 0.5), 0.0, 1.0)), vec3(0.016, 0.029, 0.014), kind) * vec3(0.82, 0.92, 1.12); leaf = mix(leaf, vec3(0.040, 0.050, 0.026) * mix(1.7, 1.0, smoothstep(0.04, 0.25, uSunDir.y)), 0.7 * flat9);
    alb = mix(alb, leaf * mix(0.22 + 1.85 * crownC, 0.06 + 1.95 * crown, nearK) * (0.45 + 1.3 * clump) * (0.50 + 1.0 * mix(fine, 0.5, 0.6 * flat9)), wood);
    lift = mix(lift, (mix(1.6 * sunny.r, 1.5 * (crown - crownSun), nearK) + 1.5 * (clump - clumpSun)) * (1.0 - 0.8 * flat9), wood); crownLight = wood * (0.3 + mix(cover.r, crown, nearK));
    // (and from low down, among the trees that stand there, not the crowns but the floor under them: needles, moss, old leaves)
    float floor1 = wood * (1.0 - smoothstep(0.22, 0.70, metres)) * (1.0 - uPlain) * (1.0 - 0.6 * flat9 * smoothstep(90.0, 200.0, dist));
    if (floor1 > 0.0) { alb = mix(alb, mix(vec3(0.120, 0.095, 0.058), vec3(0.098, 0.120, 0.048), smoothstep(0.42, 0.60, fine)) * (1.0 + 1.2 * tuft * (1.0 - flat9)) * (1.0 - 0.45 * flat9 * wood) * mix(1.0, 0.45, smoothstep(0.45, 0.95, wood) * smoothstep(30.0, 150.0, dist)), floor1); lift *= 1.0 - floor1; crownLight *= 1.0 - floor1; }      // (and what shows between the crowns from further off is their shade)
    rocky *= 1.0 - 0.92 * wood;      // (moss and needles lie on what rock there is under trees: lit by its facets alone it was black specks all over the floor)
  }
#endif
#ifndef STRUCT
  // a burn, where the baker found that enough water comes together (tools/bakeburns.mjs: worn.b is 0.1 on its middle line and changes by 0.1 in 40 m to either side):
  // peat-dark, mirroring the sky, and white where the hill is steep enough for it to fall
  float burn = 0.0;
#ifndef NORTH
  if (abs(worn.b - 0.1) < 0.016 + 0.005 * metres && uWornK > 0.0 && metres < 9.0 && h > 2.0 && !onField) {
    // (how fast it changes says how far the line is, and tells it from the rim of the 40 m, where b runs through 0.1 again but five times as fast)
    vec2 wu = vIsle * uWornAt + 0.5; float e1 = 1.0 / float(textureSize(uWorn, 0).x), wb = textureLod(uWorn, wu, 0.0).b, sway = 0.030 * (fine - 0.5);
    float fast = length(vec2(textureLod(uWorn, wu + vec2(e1, 0.0), 0.0).b, textureLod(uWorn, wu + vec2(0.0, e1), 0.0).b) - wb) * uWornAt / e1, off1 = abs(wb - 0.1 + sway) / max(fast, 0.0016);
    float thread = mix(0.95, 1.0, smoothstep(30.0, 450.0, h)) * (0.35 + 0.8 * mid + 0.9 * smoothstep(0.42, 0.62, fine)),      // (a pool here, a trickle between stones there)
      core = (1.0 - smoothstep(thread, thread + 0.3 + 0.5 * metres, off1)) * min(1.0, 2.2 * thread / metres) * (1.0 - smoothstep(0.0090, 0.0150, fast)) * smoothstep(3.5, 7.0, h) * (1.0 - smoothstep(4.0, 9.0, metres)) * (1.0 - paved);      // (it sinks into the sand)
#ifdef TOWN
    core *= (1.0 - inTown(vTown)) * (1.0 - 0.97 * smoothstep(0.10, 0.32, kept1));      // (through a field it runs in a ditch under its rushes: broken black threads over the corn were cracks in a painting)
#endif
#ifdef BASE
    core *= smoothstep(0.90, 1.10, length((vBase + vec2(0.0, 60.0)) / vec2(760.0, 330.0)));
#endif
    // (rushes and willow along its banks where the ground is gentle)
    float bank5 = 0.86;
#ifdef TOWN
    bank5 -= 0.30 * min(1.5 * kept1, 1.0);      // (between fields it is long grass with a few alders, not a stroke of ink)
#endif
    alb = mix(alb, vec3(0.046, 0.062, 0.027) * (0.55 + 1.05 * fine) * (1.0 + 1.4 * tuft), bank5 * smoothstep(0.34, 0.54, mid + 0.8 * (heathN - 0.5) + 0.10) * (1.0 - smoothstep(thread + 1.0, thread + 7.5, off1 + 9.0 * clamp(tuft, -0.3, 0.3) + 7.0 * (fine - 0.5))) * (1.0 - smoothstep(0.0090, 0.0150, fast)) * smoothstep(0.10, 0.04, steep) * smoothstep(5.0, 9.0, h) * (1.0 - paved) * (1.0 - smoothstep(4.0, 9.0, metres)));
    if (core > 0.0) {
      float fall = textureLod(uNoise, vNormal.y < 0.74 ? vec2(laid.x / 7.0, vWorld.y / 60.0 + 0.12 * uTime) : laid / 13.0 + 0.04 * uTime, (lodM + 4.807355)).g, white = smoothstep(0.05, 0.26, steep) * smoothstep(0.46, 0.64, fall + 0.16 * smoothstep(0.14, 0.45, steep) + 0.30 * (mid - 0.5)) * mix(1.0, 0.62, smoothstep(0.5, 3.0, metres));      // (from further off the dark pools and stones between the falls take their share of it: a white line down every hill was a road)
      alb = mix(alb, mix(vec3(0.036, 0.035, 0.026), vec3(0.50, 0.53, 0.54), white), 0.92 * core); burn = core * (1.0 - white) * (1.0 - 0.75 * smoothstep(0.025, 0.11, steep)); rocky *= 1.0 - core; wood *= 1.0 - core; lift *= 1.0 - core;
    }
  }
#endif
#endif
#ifdef BASE
${AROUND_GROUND}#endif
#ifdef BASE
${GROUND_MAIN}
#endif
#ifdef STRUCT
  alb = vTint.rgb * (0.8 + 0.4 * fine); paved = 1.0; depth = 0.0;
  float ribs = 0.0;
  // a face whose glow is over 2 has windows: panes 3.4 m apart along the wall and one row to a floor, some lit after dark
  float glow = vTint.a, gloss = 0.0;
#ifdef STONY
${AROUND_STONE}#endif
#if !defined(CLOSE) && !defined(STONY)
${TOWN_PAINT}${TOWN_WEAR}${TOWN_PAINT_2}#endif
#ifdef CLOSE
  // base-yard-kit.js says what each number is made of. A face's own two directions, in metres: along it level, and up it.
${WEAR_PEEK}  float net = 1.0, code = vTint.a, indoors = 1.0 - smoothstep(0.2, 0.4, vShade.y);
  vec3 lie = normalize(vec3(-Ng.z, 0.0, Ng.x) + vec3(1e-4, 0.0, 0.0)), rise = cross(lie, Ng);
  vec3 from = vec3(vWorld.x - uFieldAt.x, vField.y, vWorld.z - uFieldAt.y);
  from.xz = mod(from.xz + 32768.0, 65536.0) - 32768.0;
  if (rise.y < 0.0) rise = -rise;
  vec2 on = abs(Ng.y) > 0.98 ? vField.xz : vec2(dot(from, lie), dot(from, rise));
${WEAR_VAULT}  vec2 dx = dFdx(on), dy = dFdy(on);
  float away = max(length(dx), length(dy));
  if (code < 0.0) {
    if (code > -0.5) gloss = 0.35; else if (code > -1.5) { gloss = 1.0; if (code < -1.1) net = 0.42; }
    glow = 0.0;
  } else if (code > 3.9) glow = step(fract(uTime * 1.35 + code), 0.22) * 9.0;      // a beacon
  else if (code > 2.9) glow = 0.0;
#endif
  {
    vec2 wall = normalize(vec2(-Ng.z, Ng.x) + 1e-4), at = vec2(dot(vWorld.xz, wall) / 3.4, vWorld.y / 3.0), aw = max(fwidth(at), vec2(1e-3));
#ifdef CLOSE
    if (abs(code + 2.0) < 0.5) {                             // corrugated sheet: the photograph, each four metres of it moved up or down by its own amount
      float tile = floor(on.x / 4.0 - 0.016), h1 = fract(sin(tile * 91.7) * 437.5), far = smoothstep(0.08, 0.5, away);
      vec3 t = textureGrad(uSteel, vec2(on.x, on.y + h1 * 4.0) / 4.0, dx / 4.0, dy / 4.0).rgb / vec3(0.280, 0.287, 0.239);
      float rust = clamp((t.r - t.b) * 1.1 - 0.12, 0.0, 1.0);
      alb = vTint.rgb * mix(vec3(dot(t, vec3(0.33))), t, 0.55 + 0.45 * smoothstep(0.4, 0.62, mid)) * (0.84 + 0.30 * h1);
      float q = fract(on.x * 1.75 - 0.10 + 0.5) - 0.5; ribs = 9.0 * q * exp(-q * q * 130.0) * (1.0 - far);
      alb = mix(alb, vec3(0.17, 0.085, 0.045), 0.5 * smoothstep(0.52, 0.74, textureLod(uNoise, vec2(on.x / 7.1, on.y / 160.0), log2(away * 38.0)).r + 0.10 * (1.0 - smoothstep(0.0, 1.6, vField.y))));      // streaks of rust
      alb *= 0.62 + 0.38 * smoothstep(0.0, 1.9, vField.y + 1.6 * (mid - 0.5)) ;
    } else if (code > 2.9 && code < 3.4 || code > 2.0 && code < 2.9) {      // cast concrete, plain or with windows in it
      float turn2 = smoothstep(0.42, 0.58, textureLod(uNoise, on / 37.0, 3.0).r);
      vec3 t = mix(textureGrad(uWall, on / 6.0, dx / 6.0, dy / 6.0).rgb, textureGrad(uWall, on / 6.0 + vec2(0.37, 0.348), dx / 6.0, dy / 6.0).rgb, turn2) / vec3(0.297, 0.293, 0.268);
      alb = vTint.rgb * mix(vec3(1.0), t, vault ? 0.55 - 0.38 * smoothstep(0.25, 0.75, abs(Ng.y)) : abs(Ng.y) > 0.7 || code < 2.9 ? 0.5 - 0.36 * indoors : 0.9) * (0.84 + 0.32 * textureLod(uNoise, vec2(on.x / 5.3, on.y / (vault ? 9.0 : 60.0)), log2(away * 48.0)).r) * (0.70 + 0.30 * smoothstep(0.0, 1.2, vField.y + 0.8 * (mid - 0.5)));
    } else if (code < -5.5) {                                // wire netting: diamonds 7 cm wide close to, a thin veil further off
      vec2 g = abs(fract(vec2(on.x + on.y, on.x - on.y) / 0.10) - 0.5) * 0.10; float seen2 = smoothstep(0.02, 0.006, away);
      net = mix(0.055, clamp((0.004 + away * 0.6 - min(g.x, g.y)) / max(away, 1e-4), 0.0, 1.0) * min(1.0, 0.006 / max(away, 1e-4)), seen2);
      if (net < 0.02) discard;
    } else if (code < -4.5) {                                // riveted plating, painted long ago
      // (laid flat on each facet: along a round tank's own smooth normal the picture was squeezed to a blur)
      vec3 fx = dFdx(vField), fy = dFdy(vField), fn = cross(fx, fy); vec2 al = abs(Ng.y) > 0.9 ? vec2(1.0, 0.0) : normalize(vec2(-fn.z, fn.x) + 1e-7), q = abs(Ng.y) > 0.9 ? vField.xz : vec2(dot(vField.xz, al), vField.y);
      vec2 qx = abs(Ng.y) > 0.9 ? fx.xz : vec2(dot(fx.xz, al), fx.y), qy = abs(Ng.y) > 0.9 ? fy.xz : vec2(dot(fy.xz, al), fy.y); float pw = max(length(qx), length(qy)), row = floor(q.y / 1.86 - 0.29);
      vec3 t = textureGrad(uPlate, q / 6.0, qx / 6.0, qy / 6.0).rgb / vec3(0.323, 0.332, 0.325);
      float seam = clamp((0.022 + pw * 0.5 - abs(q.y - (row + 0.29 + (fract(q.y / 1.86 - 0.29) > 0.5 ? 1.0 : 0.0)) * 1.86)) / pw, 0.0, 1.0) * min(1.0, 0.044 / pw), run = textureLod(uNoise, vec2(q.x / 6.1, q.y / 110.0), log2(pw * 60.0 + 3.0)).r;
      alb = vTint.rgb * mix(vec3(1.0), t, 0.8) * (0.70 + 0.30 * smoothstep(0.0, 1.8, vField.y)) * (0.90 + 0.16 * fract(sin(row * 12.99 + floor(al.x * 9.0) * 78.2) * 437.5)) * (1.0 - 0.45 * seam) * (0.80 + 0.36 * run);
      alb = mix(alb, vec3(0.16, 0.085, 0.045), 0.60 * smoothstep(0.50, 0.80, run + 0.07 * seam) * step(abs(Ng.y), 0.9)); gloss = 0.12;      // (rust that has run down from the seams)
    } else if (code >= 0.0 && code < 1.1 && Ng.y < 0.5) {    // anything else plain: dust and damp from the ground up
      alb *= (0.84 + 0.30 * textureLod(uNoise, vec2(on.x / 2.3, on.y / 9.0), log2(away * 111.0)).r) * (0.72 + 0.28 * smoothstep(0.0, 0.9, vField.y));
    }
#ifdef MOVES
    if (gloss > 0.3 && gloss < 0.5 && code < -0.3) {         // painted skin close to: panel lines, a tone of its own to each panel, dirt that has run
      vec2 g = vec2(vOwn.x + 0.35 * step(0.0, vOwn.z), vOwn.y * 0.8 + abs(vOwn.z)) / vec2(1.35, 0.92), id = floor(g), e = (0.5 - abs(fract(g) - 0.5)) * vec2(1.35, 0.92);
      float ow = max(length(fwidth(vOwn)), 0.002), line = clamp((0.012 + ow * 0.5 - min(e.x, e.y)) / ow, 0.0, 1.0) * min(1.0, 0.016 / ow);
      alb *= (0.90 + 0.18 * fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5)) * (0.86 + 0.26 * textureLod(uNoise, vec2(vOwn.x / 2.7, (vOwn.y + vOwn.z) / 1.3), log2(ow * 160.0)).r) * (1.0 - 0.62 * line);
      alb = mix(alb, vec3(0.13, 0.11, 0.085), 0.55 * (1.0 - smoothstep(0.25, 1.15, vField.y + 0.5 * (mid - 0.5))));
      gloss = 0.22;
${WEAR_OPEN}    } else if (code == 0.0) {                                // cloth and small parts: folds, wear
${WEAR_CLOTH}    }
#endif
#endif
#ifdef CLOSE
${WEAR}    if (code > 2.0 && code < 2.9) {
#else
    if (glow > 2.0) {
#endif
      vec2 fr = abs(fract(at) - 0.5), pane = clamp((vec2(0.17, 0.24) - fr) / aw + 0.5, 0.0, 1.0);
      float share = mix(pane.x * pane.y, 0.16, smoothstep(0.35, 0.9, max(aw.x, aw.y)));
      vec2 id = floor(at);
      float lit = mix(step(0.52, fract(sin(dot(id, vec2(12.99, 78.23)) + floor(vTint.r * 97.0)) * 43758.5453)), 0.48, smoothstep(0.35, 0.9, max(aw.x, aw.y)));
#ifdef CLOSE
      // the frame and its sill stand out pale round the panes, a bar divides them, blinds hang to a height of their own, and rain has run from the sill
      float seen = 1.0 - smoothstep(0.02, 0.09, max(aw.x, aw.y)), hid = fract(sin(dot(id, vec2(39.3, 11.1))) * 951.1);
      vec2 rim = clamp((vec2(0.197, 0.272) - fr) / aw + 0.5, 0.0, 1.0), pq = fract(at) - 0.5;
      float bars = max(clamp((0.011 - abs(pq.x)) / aw.x + 0.5, 0.0, 1.0), clamp((0.010 - abs(pq.y - 0.07)) / aw.y + 0.5, 0.0, 1.0)) * seen;
      alb = mix(alb, vec3(0.40, 0.40, 0.385), rim.x * rim.y * (1.0 - pane.x * pane.y) * seen);
      alb *= 1.0 - 0.35 * step(pq.y, -0.272) * smoothstep(-0.5, -0.27, pq.y) * rim.x * seen * mid * 1.6;
      share *= 1.0 - 0.9 * bars;
      float blind = step(0.24 - 0.46 * hid * step(0.35, hid), pq.y) * (0.72 + 0.28 * sin(vWorld.y * 95.0) * seen);
      alb = mix(alb, mix(vec3(0.03, 0.035, 0.04), vec3(0.30, 0.29, 0.26), blind), share);
      glow = share * lit * mix(2.6 + 1.6 * hid + 2.0 * pq.y, 1.5, blind);
      gloss = share * (1.0 - blind) * (1.0 - 0.7 * lit * step(0.02, uLamps));
${WEAR_ROOMS}#else
      alb = mix(alb, vec3(0.03, 0.035, 0.04), share);
      glow = share * lit * 7.0;
#endif
    }
  }
#if !defined(CLOSE) && !defined(STONY)
  glow += townGlow * 6.0;
#endif
#endif

  // light: the low sun where the hills and clouds let it through, the sky above, and the glow of whichever
  // horizon the slope faces
#ifdef STRUCT
  vec3 N = normalize(Ng + vec3(bump.x, 0.0, bump.y) * (0.25 + 0.45 * rocky) * (1.0 - 0.9 * paved));
#else
  vec3 N = Ng; N.xz += bump * ((0.25 + 0.25 * rocky) * (1.0 - 0.9 * paved)); if (rocky > 0.0) N -= cut * (0.62 * rocky); N -= lean9 * (1.0 - paved); N = normalize(N);
#endif
#ifdef CLOSE
  N = normalize(N + ribs * vec3(-Ng.z, 0.0, Ng.x));
#endif
#ifdef STRUCT
  vec3 sunE = mix(uSunLow, uSunHigh, clamp(vWorld.y / 1400.0, 0.0, 1.0)) * uSunK;        // summits catch more of it
#else
  vec3 sunE = vSunE;
#endif
  float sun = vShade.x * vShade.z * clamp(1.0 + lift * (1.0 - paved), 0.15, 2.0), up = max(N.y, 0.0);
  float lowSun = uDayK.w;
#ifdef STRUCT
  if (lowSun > 0.0) sunE = mix(sunE, dot(sunE, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), STONE_DUSK * lowSun);      // (as on the land, below)
  vec3 facing = min(skyLut(normalize(vec3(N.x, 0.1, N.z + 1e-4))), vec3(0.4));
#else
  float eased = 1.0 + mix(0.45 * (1.0 - vShade.x * woodShade), 0.55, lowSun);
  float round1 = dot(N.xz, uSunAz) / max(length(N.xz), 1e-3); vec3 facing = max(vSkyA + round1 * (vSkyB + round1 * vSkyC), 0.0);
  // (the last red of the sun turned grey stone to brick and hay to rust: an eye that has got used to it sees warm stone)
  if (lowSun > 0.0) sunE = mix(sunE, dot(sunE, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), (0.55 + 0.10 * rocky) * lowSun);
#endif
  float open = mix(0.5, 1.0, vShade.y);
#ifndef STRUCT
  open = min(open, mix(1.0, 0.46 + 0.54 * worn.a, uWornK)); sun *= woodShade; if (rocky > 0.0) sun *= mix(1.0, smoothstep(-0.12, 0.24, dot(Ng, uSunDir)), rocky);      // (a face turned from the sun shades its own facets;
  // of the two that say how much sky there is the lesser counts, not the one times the other, or a ravine is black at noon)
  // (the eye gets used to the dark: with a low sun the shaded land is given back some of what the sky sheds on it, as round the airfield, around.js)
#ifdef BASE
  eased = mix(1.0, eased, max(baseFar, 1.0 - uAround));
#endif
  open *= eased;
#endif
#ifdef BASE
  sun *= yard.x * (1.0 + unevenness * 1.4); open *= yard.y * (1.0 + unevenness * 0.35);
${AROUND_OPEN}#endif
#ifndef STRUCT
  if (lowSun > 0.0) open *= 1.0 + 0.65 * lowSun * smoothstep(0.5, 4.0, h);      // (late, the whole sky is brighter than its few numbers say: a wood in a hill's shadow was black. Round 22 everywhere, before that only round the airfield)
#endif
#if defined(TOWN) || (defined(STRUCT) && !defined(CLOSE) && !defined(STONY))
  sun *= townSun; open *= townOpen;
#endif
#ifdef CLOSE
${WEAR_INSIDE}  open = mix(mix(0.12, 1.0, vShade.y), mix(0.10, 0.45, dayIn), indoors);      // (inside a shed what light there is comes in at the door)
#endif
  // (uFill follows the sea's own brightness, which grows as the camera climbs, so land and water keep in step)
  if (uBigAt.w > 0.0) { vec2 big1 = bigShade(vWorld, uSunDir); sun *= big1.x; open *= big1.y; }      // (the shadow of a boss: castBig in src/moment.js)
  vec3 amb = (uAmbSky * (0.78 + 1.82 * up) + facing * ((0.52 + 0.676 * lowSun) * (1.0 - up)) + vec3(0.8, 0.95, 1.15) * (uFill * (0.45 + 0.55 * up))) * (uAmbK * open);
#ifdef CLOSE
  amb = mix(amb, vec3(dot(amb, vec3(0.25, 0.60, 0.15))) * mix(vec3(1.0), vec3(1.12, 1.0, 0.82), max(-N.y, 0.0)), max(0.6 * indoors, 0.7 * max(-N.y, 0.0)));      // (under a roof and under eaves the light comes back from the ground, not from the blue)
#endif
#ifdef CLOSE
  if (indoors < 0.5)
#endif
  amb = dayShade(amb, sunE, up, open, vShade.z);
#if !defined(STRUCT) && !defined(NORTH)
  amb *= 1.0 + 0.85 * max(rocky, clamp(7.0 * steep - 1.8, 0.0, 1.0)) * uDayK.z * smoothstep(1.5, 4.0, sunE.g);      // (a crag's shady side at noon is grey stone, not a hole: round 38. Under cloud there is no such side)
#endif
  vec3 col;
#ifndef NORTH
  col = alb * (sunE * max(dot(N, uSunDir), 0.0) * sun * 0.3183 + amb);
#else
  if (sunE.g < 4.0) { float night9 = smoothstep(5.0, 6.8, uLamps), veil9 = uDayK.z * (1.0 - smoothstep(1.5, 4.0, sunE.g)); amb *= 1.0 + veil9 * mix(0.42 * dot(N.xz, uSunAz) - 0.30 * rocky + 0.6 * lift, 0.25 * dot(N.xz, uSunAz) + 0.38 * rocky + 0.6 * lift, night9); }      // (under a grey sky too there is a side the light comes from, and stone is dark against snow. By night the eye finds its way about in the stone as well: black, it was holes in the snow)
  col = snowLight(alb, 1.0 - rocky, dot(N, uSunDir), sunE, sun, amb, vShade.y, smoothstep(450.0, 1050.0, vWorld.y));      // (LIGHT: src/moment.js)
#endif
#if !defined(STRUCT) && !defined(NORTH)
  if (sandy > 0.0 && h < 1.1) burn = max(burn, 0.60 * sandy * smoothstep(1.1, 0.2, h) * step(-0.1, h));      // (wet sand mirrors the sky too)
  if (burn > 0.0) { float low1 = 1.0 - max(-rd.y, 0.0); low1 *= low1; col += burn * (0.03 + 0.13 * low1 * low1) * max(vSkyA + vSkyB * dot(rd.xz, uSunAz), 0.0) * open; }
  if (crownLight > 0.0) { float back = max(dot(rd, uSunDir), 0.0); back *= back; col += vec3(0.050, 0.066, 0.020) * sunE * (0.30 * (1.0 - 0.6 * lowSun) * crownLight * back * back * vShade.x * vShade.z * worn.a); }      // (leaves with the sun behind them)
#endif
  if (uMoAc.x + uMoBc.x > 0.0) col += alb * momentLand(vWorld, N) * 0.3183;      // (LIGHT: fires and lightning, src/moment.js)
#ifdef STRUCT
#ifdef CLOSE
${WEAR_LOOK_IN}  if (gloss > 0.0) {                                         // glass and polished paint: the sky, and the sun in it
    vec3 r = reflect(rd, dot(Ng, rd) > 0.0 ? -Ng : Ng);
    float f = gloss * (0.09 + 0.91 * pow(max(1.0 - abs(dot(Ng, rd)), 0.0), 5.0)) * mix(0.25, 1.0, vShade.y);
    col = mix(col, mix(vec3(0.05) * amb + 0.04 * sunE * max(uSunDir.y, 0.0), skyLut(normalize(vec3(r.x, abs(r.y) + 0.02, r.z))) * ${WEAR_HILL}, smoothstep(-0.02, 0.10, r.y)), f) + f * sunE * sun * 0.6 * pow(max(dot(r, uSunDir), 0.0), 160.0);
  }
#endif
#ifdef CLOSE
  {
    // the field's lamps on it, and inside the sheds the strip lights under the roof
    vec3 nf = vec3(dot(N.xz, uFieldAt.zw), N.y, dot(N.xz, vec2(-uFieldAt.w, uFieldAt.z)));
    if (indoors < 0.5) {
      if (uLamps > 0.05) col += alb * yardLight(vField, nf) * uLamps * 0.36;
      // (what lies flat takes the late light as the paving round it does: base-ground.js, late; or the forecourts were black patches on it)
      float late = max(1.0 - smoothstep(0.10, 0.45, uSunDir.y / max(length(uSunDir.xz), 0.05)), min(uLamps * 0.12, 0.7)) * smoothstep(0.5, 0.95, Ng.y) * vShade.y;
      if (late > 0.0) { vec3 over = skyLut(normalize(vec3(rd.x, 0.45, rd.z))); col += late * ((skyLut(normalize(vec3(uSunDir.x, 0.16, uSunDir.z))) * 0.55 + mix(over, vec3(dot(over, vec3(0.25, 0.60, 0.15))), 0.5) * 0.65) * (alb + 0.010) * 1.1 + skyLut(normalize(vec3(rd.x, abs(rd.y) + 0.10, rd.z))) * 0.06 * pow(1.0 - max(-rd.y, 0.0), 3.0)); }
    }
    else col += alb * vec3(0.95, 1.0, 0.93) * (0.55 + 0.45 * nf.y + 0.12 * nf.z) * (0.55 + 0.45 * smoothstep(-0.5, 11.0, vField.y)) * (0.55 + 0.16 * uLamps) * ${WEAR_STRIPS};
${WEAR_TOWER}    if (indoors > 0.5) ${WEAR_FLOOR}    if (abs(code - 1.0) < 0.01) { col = mix(col, vec3(0.93, 1.0, 0.95) * mix(0.42, 2.7, smoothstep(0.2, 0.9, -Ng.y)), indoors); glow *= 1.0 - indoors; }       // the strip lights burn by day too: a white tray, and the tubes under it (all one grey they were bars hung in the air)
    if (code > 3.9) { col += glow * vec3(1.0, 0.42, 0.06) * 0.35; glow = 0.0; }
  }
#endif
  vec3 shine = vec3(1.0, 0.7, 0.38);
#if !defined(CLOSE) && !defined(STONY)
  if (hk > 1.5) shine = townShine;
${TOWN_LIGHT}#endif
#ifdef CLOSE
  if (code > 0.2 && code < 1.1) shine = vTint.rgb * 1.25;    // (lamps on vehicles, wands: their own colour)
#endif
  col += glow * uLamps * shine * 0.1;                      // lit windows, an open hangar, a lighthouse's lantern
#endif

#ifdef BASE
${GROUND_LIGHT}
#endif

#if defined(TOWN) && !defined(STRUCT)
  if (townLamp > 0.004 && uLamps > 0.05) col += alb * LAMPLIGHT * (townLamp * uLamps * 0.36);      // (pools of light under the street lamps)
#endif
#ifdef NORTH
  if (glow9 > 0.004 && uLamps > 0.05) col += alb * vec3(2.9, 1.62, 0.68) * (glow9 * uLamps * 0.36);      // (the lamps of Candle Bay on the snow)
#endif
  // under water: the sea soaks up red first, hides the bottom as it deepens, and from low down mirrors the sky instead
  if (depth > 0.0) col *= exp(-depth * vec3(0.42, 0.075, 0.11));             // (green over a reef or a sandbank, before it is blue)
${SEA_VEIL}
#if defined(STRUCT) && !defined(CLOSE) && !defined(STONY)
  alpha *= townThin;                                         // (a path over the grass has no edge: town-paint.js)
#endif
#ifdef CLOSE
  alpha *= net;
#endif

#ifdef BASE
${AROUND_WET}#endif
${SURF}#ifdef NORTH
  if (fast9 > 0.0) { col = mix(col, ice9 * (sunE * (max(uSunDir.y, 0.0) * vShade.x * vShade.z * 0.3183) + amb), fast9); alpha = max(alpha, fast9); }      // (the ice along the shores of the Sound: north-ground.js)
#endif
  // haze: thick near the sea, thin up high
#ifdef STRUCT
  vec3 air = airColor(skyLut(normalize(vec3(rd.x, 0.004, rd.z))), uAmbSky, dist, uSunDir.y);
#else
  vec3 air = vAir;
#endif
#ifdef BASE
  air = airBefore(air, dist, vShade.x);
#endif
#ifdef STRUCT
  vec3 left1 = airLeft(vHazeK * dist, thinAir(dist, cameraPosition.y));
#else
  vec3 left1 = vLeft; if (dist < 150.0) left1 = 1.0 - (vHazeK + AIR_BLUE) * dist;      // (close to, where one triangle reaches from his feet to thirty metres off: the sum itself, which is a straight line there)
#endif
  col = mix(air, col, left1
#ifdef BASE
    * (1.0 - valley(dist, vWorld.y))
#endif
  );
  // cloud: seen from above the cloud base, all the cloud on this line of sight is in front of the land;
  // seen from below it, none is
  // (and a summit that stands up into a low cloud goes into it)
  // (and in the storm, whose deck hangs at 950 m, the rain on the way to an island far off: the sea and the sky beside it are dark with it, and Hoarfell lay on the horizon as a pale plate, round 28)
  float rain1 = 0.0; if (uCloudLow > 700.0 && uCloudLow < 1000.0) rain1 = smoothstep(9000.0, 24000.0, dist);
#ifdef STRUCT
  if (uCloudSea.w > 0.5) col = throughSea(col, vWorld, dist); else
#endif
  if (cameraPosition.y > uCloudLow || vWorld.y > uCloudLow - 40.0 || rain1 > 0.0) {
    float above = max(smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y), smoothstep(uCloudLow - 40.0, uCloudLow + 160.0, vWorld.y));
    above *= 1.0 - step(uCloudLow, 700.0) * smoothstep(uCloudLow + 60.0, uCloudLow + 420.0, vWorld.y + 180.0 * smoothstep(uCloudLow + 110.0, uCloudLow + 200.0, cameraPosition.y)) * mix(0.45, 1.0, smoothstep(uCloudLow + 110.0, uCloudLow + 200.0, cameraPosition.y));      // (a hilltop stands clear out of a mist that lies on the sea)
    above = max(above, rain1);
    vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = col * mix(1.0, cl.a, above) + cl.rgb * above;
  }
  gl_FragColor = vec4(col, alpha * uFade);
}`, ['  vec4 soil = vec4(0.5); vec2 sq', '  float depth = max(-h, 0.0);'], ['    if (farm > 0.01) {', '    if (town > 0.01 ||'], ['  float woodShade = 1.0', '  float burn = 0.0;']);

// What the land's shader asks of the sun's height alone (uDayK): it was worked out at every point of every hill.
const soft01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function dayNumbers(sun, out) {
  return out.set(0.006 / Math.max(0.006, 0.2 * sun.y / Math.max(Math.hypot(sun.x, sun.z), 1e-3)), soft01(0.12, 0.40, sun.y), soft01(0.08, 0.34, sun.y), 1 - soft01(0.04, 0.22, sun.y));
}

// One island's mesh: only the grid squares that can be seen (land, and sea bed shallow enough to show through).
// step 2 uses every other grid point, a quarter of the triangles. `part` is [i0, i1, j0, j1], to build only those squares.
// `skirt` hangs that many metres of curtain from the edges of a part, so that no gap shows where a finer one meets a coarser one.
function landGeometry(isl, shade, step, part = [0, isl.n, 0, isl.n], skirt = 0) {
  const { n, cell, h, radius } = isl, n1 = n + 1;
  const id = new Int32Array(n1 * n1).fill(-1), pos = [], nor = [], from = [], idx = [];
  const vert = (i, j) => {
    const o = j * n1 + i;
    if (id[o] >= 0) return id[o];
    const i0 = Math.max(0, i - step), i1 = Math.min(n, i + step), j0 = Math.max(0, j - step), j1 = Math.min(n, j + step);
    const sx = (h[j * n1 + i1] - h[j * n1 + i0]) / ((i1 - i0) * cell), sz = (h[j1 * n1 + i] - h[j0 * n1 + i]) / ((j1 - j0) * cell);
    const l = 1 / Math.hypot(sx, 1, sz);
    pos.push(i * cell - radius, h[o], j * cell - radius); nor.push(-sx * l, l, -sz * l); from.push(o);
    return (id[o] = pos.length / 3 - 1);
  };
  for (let j = part[2]; j < part[3]; j += step) for (let i = part[0]; i < part[1]; i += step) {
    const a = h[j * n1 + i], b = h[j * n1 + i + step], c = h[(j + step) * n1 + i], d = h[(j + step) * n1 + i + step];
    if (Math.max(a, b, c, d) < SEEN_DEPTH) continue;
    const va = vert(i, j), vb = vert(i + step, j), vc = vert(i, j + step), vd = vert(i + step, j + step);
    // split each square along its flatter diagonal, which keeps ridges and cliff edges sharp
    if (Math.abs(a - d) < Math.abs(b - c)) idx.push(va, vc, vd, va, vd, vb); else idx.push(va, vc, vb, vb, vc, vd);
  }
  if (skirt) {
    const [i0, i1, j0, j1] = part, low = v => { pos.push(pos[v * 3], pos[v * 3 + 1] - skirt, pos[v * 3 + 2]); nor.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); from.push(from[v]); return pos.length / 3 - 1; };
    for (const [ax, az, bx, bz] of [[i1, j0, i0, j0], [i0, j1, i1, j1], [i0, j0, i0, j1], [i1, j1, i1, j0]]) {      // (each edge walked so that its curtain faces out)
      const du = Math.sign(bx - ax) * step, dv = Math.sign(bz - az) * step, count = Math.max(Math.abs(bx - ax), Math.abs(bz - az)) / step;
      let was = -1, wasLow = -1;
      for (let k = 0; k <= count; k++) {
        const v = id[(az + dv * k) * n1 + ax + du * k], l = v >= 0 ? low(v) : -1;
        if (v >= 0 && was >= 0) idx.push(was, wasLow, v, v, wasLow, l);
        was = v; wasLow = l;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(from.length * 2), 2, true));
  if (isl.ice) g.setAttribute('aIce', new THREE.BufferAttribute(new Uint8Array(from.map(o => isl.ice[o])), 1, true));
  g.userData.from = new Uint32Array(from);
  reshade(g, shade);
  g.setIndex(new THREE.BufferAttribute(pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  g.computeBoundingSphere();
  return g;
}

// Only the light on it has changed (a new sky): the same mesh with new shadows.
const reshade = (g, shade) => whole(reshadeSteps(g, shade));
function* reshadeSteps(g, shade) {
  const at = g.userData.from, s = g.attributes.aShade, a = s.array, edge = shade.edge ?? shade.lit, open = shade.open;
  for (let v = 0; v < at.length; v++) { a[v * 2] = edge[at[v]]; a[v * 2 + 1] = open[at[v]]; if (v % 8000 === 7999) yield; }
  s.needsUpdate = true;
}

// How far an island's land reaches from its middle, in metres (for drawing it on a radar).
function landReach(isl) {
  const { n, cell, h, radius } = isl, n1 = n + 1;
  let far = 0;
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
    if (h[j * n1 + i] > 0) far = Math.max(far, Math.hypot(i * cell - radius, j * cell - radius));
  }
  return Math.round(far);
}

// Lamps: every light of the airfield and the lighthouses, drawn as one set of points that add their light to the
// picture. A lamp far away is drawn no smaller than a couple of pixels and dimmed instead, so a runway's lights
// still read as two strings of beads from miles off.
export const LAMP_VERT = /* glsl */`
attribute vec3 aCol, aLamp;      // colour; size in metres, seconds between flashes (0 is steady), where in the cycle it starts
uniform float uTime, uLamps, uHazeB;
uniform vec2 uVeilRes, uAlong;  // (uAlong: which way the airfield's runway lies)
uniform vec4 uCloudSea; varying float vOver;
varying vec3 vCol;
varying vec4 vGlass;             // the glass: its radius in the point, the point's size in pixels, which way its glow leans
varying float vClose;
varying vec2 vSoft;              // what kind of light it is (0 a lamp, 1 its gleam on the water, 2 the glow of a whole town in the air), and how narrow a gleam
void main() {
  vec3 p = position;             // world metres; the world repeats, so each lamp is drawn at its copy nearest the camera
  p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
  vSoft = vec2(0.0);
${LAMP_SOFT}  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = length(mv.xyz);
  // (its glow is in the eye, not on the ground: drawn a little nearer than it stands, or the ground would cut the glow's lower half away)
  float vz = mv.z * (1.0 - min(0.12, 1.3 * aLamp.x / (abs(cameraPosition.y - p.y) + 1.0)));
  gl_Position.z = (projectionMatrix[2][2] * vz + projectionMatrix[3][2]) / -vz * gl_Position.w;
  // (close to, a lamp is a small bright glass in a faint halo, not a ball of light)
  vClose = 1.0 - smoothstep(60.0, 1100.0, dist);
  // (the glow is made in the lens, so a long lens does not swell it as it swells the glass: only a little, or the lamps along a runway were a row of balls)
  float scale = projectionMatrix[1][1] * uVeilRes.y * 0.5 / max(gl_Position.w, 1.0), n = fract(sin(dot(floor(position.xz), vec2(0.1271, 0.3117))) * 43758.5453);
  float px = aLamp.x * mix(2.4, 0.62, vClose) * scale * pow(max(projectionMatrix[1][1] / 2.1, 1.0), -0.72), glass = 0.075 * sqrt(aLamp.x) * scale;
  float least = uVeilRes.y / 190.0;
  px = max(px, 2.4 * glass);
  gl_PointSize = clamp(px, least, uVeilRes.y / 14.0);
  vGlass = vec4(clamp(2.0 * glass / gl_PointSize, 2.2 / gl_PointSize, 0.8), gl_PointSize, cos(n * 40.0), sin(n * 40.0));
  vClose *= smoothstep(4.0, 14.0, px);                       // (too small to have a halo: a soft dot)
  float on = aLamp.y > 0.0 ? 0.06 + pow(max(sin(6.2832 * (uTime / aLamp.y - aLamp.z)), 0.0), 6.0) : 1.0;
  // the sea's own haze (shaders.js), and gone by the distance at which the islands themselves fade out
  float h0 = cameraPosition.y, h1 = max(p.y, 0.0), dh = h0 - h1;
  float thick = abs(dh) > 1.0 ? 1300.0 * (exp(-h1 / 1300.0) - exp(-h0 / 1300.0)) / dh : exp(-h0 / 1300.0);
  float far = clamp(1800.0 / dist, 0.16, 1.0) * exp(-uHazeB * dist * thick) * (1.0 - smoothstep(27000.0, 31500.0, dist));
  // (by day all are out but those that lead whoever lands: the bars before the runway, its green end, the four boxes of the way down)
  float lit1 = aLamp.z >= 20.0 || aLamp.y < 0.0 ? max(uLamps, 0.62) : uLamps; if (aLamp.y == 0.0 && aLamp.z > 0.0 && aLamp.z < 1.0) lit1 *= smoothstep(0.0, 0.05, uLamps - 0.42 - 0.42 * aLamp.z);      // (lamps that people light, one after the other as it gets dark: kit.lamp with a phase and no blink)
  if (lit1 < 0.002) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vCol = aCol * (lit1 * on * far * (0.6 + 0.4 * min(aLamp.x / 3.0, 3.0))); vOver = uCloudSea.w > 0.5 ? 1.0 - smoothstep(uCloudSea.y - 60.0, uCloudSea.y + 40.0, p.y) : 1.0;      // (a lamp on a mountain that stands out of a sea of cloud has that cloud behind it)
  // (some have been wiped this week and some have not: dimmer, and yellower with it)
  vCol *= mix(vec3(0.50, 0.44, 0.33), vec3(1.1), smoothstep(0.0, 0.75, n));
${LAMP_FAR}  // a runway's lamps look along it, and dazzle who stands in their way; the four boxes of the way down are white from above their own angle and red from below it (base.js)
  vec3 to = cameraPosition - p; float flat2 = max(length(to.xz), 1.0), along = dot(to.xz, uAlong) / flat2;
  if (aLamp.z >= 20.0) vCol *= 0.05 + 1.9 * smoothstep(0.35, 0.99, -along); else if (aLamp.z >= 10.0) vCol *= 0.26 + 0.34 * smoothstep(0.30, 0.90, abs(along)) + 0.95 * smoothstep(0.86, 0.997, abs(along));
  if (aLamp.y < 0.0) vCol *= (0.02 + 2.2 * smoothstep(0.5, 0.95, -along)) * mix(vec3(1.0, 0.07, 0.04), vec3(1.0), smoothstep(-0.03, 0.03, degrees(atan(to.y, flat2)) + aLamp.y));
}`;
export const LAMP_FRAG = /* glsl */`
uniform sampler2D uCloudTex;
uniform vec2 uVeilRes;
uniform float uCloudLow;
varying vec3 vCol; varying float vOver;
varying vec4 vGlass;
varying float vClose;
varying vec2 vSoft;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(c, c), a = max(1.0 - d2, 0.0), d = sqrt(d2), r = d / vGlass.x;
  // the glass, hard and small; round it what the lens and the damp air make of so bright a point: steep, and not the same to every side
  vec2 q = vec2(c.x * vGlass.z + c.y * vGlass.w, c.y * vGlass.z - c.x * vGlass.w) / max(d, 1e-3);
  float uneven = 1.0 + (0.45 * (q.x * q.x - q.y * q.y) + 0.35 * q.x * (q.x * q.x - 3.0 * q.y * q.y)) * smoothstep(10.0, 34.0, vGlass.y);      // (a small one is only a soft dot, or it looks like an asterisk)
  float core = clamp((1.0 - r) * vGlass.x * vGlass.y * 0.5 + 0.5, 0.0, 1.0), halo = a * a * uneven / (1.0 + 1.3 * r * r);
  core *= mix(1.0, 0.045 + 1.1 * exp(-7.0 * dot(c - vec2(0.05, -0.1) * vGlass.x, c - vec2(0.05, -0.1) * vGlass.x) / (vGlass.x * vGlass.x)), smoothstep(3.0, 9.0, vGlass.x * vGlass.y));      // (large in the lens one sees into it: the wire burns, the glass round it only glows)
  float pure = 1.0 - min(vCol.r, min(vCol.g, vCol.b)) / max(max(vCol.r, max(vCol.g, vCol.b)), 1e-4);      // (a coloured glass lets less through, and must not burn out to white)
  // cloud between the camera and the ground hides a lamp as it hides the land
  vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes);
  float above = smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y) * vOver;
${LAMP_SOFT_FRAG}  gl_FragColor = vec4(vCol * mix(a * a, (1.5 * core + 0.16 * halo) * mix(1.0, 0.42, smoothstep(0.5, 0.9, pure)), vClose) * mix(1.0, cl.a, above), 1.0);
}`;
// a sky's `lamps` (0 to 1) as the brightness the lamps are drawn with
const skyLamps = k => 7 * (k ?? 0);
// How much more of the sky's light the green land of act 1 is given in the hours of little light (NORTH, round 38): grass and firs throw back a twentieth of what they get, so at dusk a third of the land, by night half and in the storm four
// fifths were under 22 of 255, black behind an aircraft that shone. A camera opened for such an hour sees grass. Not over Hoarfell (snow needs none of it), nor in the countries beyond, which have light of their own
// (round 39: and under a grey sky and in the mist, where a fifth of a hillside was still black below a white sky)
const LAND_LIFT = { dusk: 1.75, night: 2.3, storm: 2.9, dawn: 1.3, overcast: 1.5, mist: 1.7, front: 1.15 };
const HOME_KEY = 'scenery.sky';                            // where the player's choice of sky for free flight is kept
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const HEADLANDS = { mountain: 8, cliffs: 8, atoll: 4 };    // kinds of island that get a lighthouse, and the least ground it needs

// Called once by main.js when the game has been built, before the title screen shows.
export function install() {
  const { world, atmo, jet, flight, params } = game;
  const t0 = performance.now();
  const off = params?.get('islands') === '0';                   // ?islands=0 leaves the sea empty, for comparing
  const islands = off ? [] : buildIslands();

  // the airfield: on the most level low strip of the largest island, with the ground levelled under it before
  // anything is shaded or drawn, so the mesh, the shadows and heightAt() all know the same ground
  // (everything of the home islands goes into the scene by way of `stand`: while another country is up, src/areas/areas.js, all of it is out of the picture and out of the walk, and what is made meanwhile waits)
  const stand = { list: [], in: true, add(...m) { for (const o of m) { this.list.push(o); if (this.in) jet.scene.add(o); } return this; }, remove(...m) { for (const o of m) { const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1); jet.scene.remove(o); } return this; },
    show(on) { if (on === this.in) return; this.in = on; if (on) for (const o of this.list) jet.scene.add(o); else for (const o of this.list) jet.scene.remove(o); } };
  const big = islands.reduce((a, b) => (b.kind !== 'north' && (!a || b.size > a.size) ? b : a), null);
  const lighthouses = islands.filter(s => HEADLANDS[s.kind]).map(s => ({ isl: s, at: findHeadland(s, HEADLANDS[s.kind]) })).filter(l => l.at);
  const spot = big && findBase(big);
  const field = spot ? layoutBase(spot) : null;
  if (field) for (const [fu, fv, fl, fw] of FIELD.flat) {
    const mid = field.at(fu, fv);
    levelPad(big, mid.x - big.x, mid.z - big.z, spot.heading, spot.height, fl, fw, FIELD.skirt);
  }
  // the harbour towns: their ground is levelled too, before the lighthouses are stood on theirs
  const towns = TOWNS.map(t => ({ ...t, isl: islands.find(s => s.name === t.island) })).filter(t => t.isl);
  for (const t of towns) {
    const mid = spotOf(t, 0, PAD.mid), f = frameOf(t);
    t.map = noTown().uTownMap;
    levelPad(t.isl, mid.x - t.isl.x, mid.z - t.isl.z, Math.atan2(f.az, f.ax), t.height, PAD.along, PAD.across, PAD.skirt); dredge(t.isl, t);
  }
  if (params?.get('worn') !== '0') for (const s of islands) wear(s);           // (and then what rain and rivers have made of the larger islands: valleys, gullies, bays, and finer heights for the largest; land-worn.js)
  for (const l of lighthouses) l.at.height = heightAt(islands, l.at.x, l.at.z);

  const sun = atmo.sunDir, flat = Math.hypot(sun.x, sun.z) || 1;
  const shades = islands.map(s => (s.grow ? null : shadeIsland(s, sun.x / flat, sun.z / flat, sun.y / flat)));      // (the north has its own time: see below)

  // what every island's material shares; the sky, cloud and noise are the ones the sea and the jets already use
  const look = { amb: 1, sun: 1, lift: LAND_LIFT.dusk };       // strength of skylight and sunlight on the land; and by how much act 1's is lifted now
  const low = atmo.sunIrradiance(0.03), high = atmo.sunIrradiance(1.4), a = atmo.ambSky;
  const shared = {
    uSkyLut: world.shared.uSkyLut, uSunDir: world.shared.uSunDir, uSunAz: world.shared.uSunAz,
    uWeather: world.field.uWeather, uDrift: world.field.uDrift, uCloudSea: world.field.uCloudSea ?? { value: new THREE.Vector4() }, uNoise: { value: world.noise }, uCover: { value: makeGround() },
    uCloudTex: jet.far.uCloudTex, uVeilRes: jet.far.uVeilRes, uCloudDist: jet.far.uCloudDist,
    uSunLow: { value: new THREE.Vector3(low[0], low[1], low[2]) }, uSunHigh: { value: new THREE.Vector3(high[0], high[1], high[2]) },
    uAmbSky: { value: new THREE.Vector3(a[0], a[1], a[2]) },
    uCloudLow: { value: 1400 }, uShadeLow: { value: 1400 }, uTime: { value: 0 }, uDayK: { value: dayNumbers(sun, new THREE.Vector4()) }, uFront: world.bgPass?.u?.uFront ?? { value: new THREE.Vector3() }, uHazeB: world.haze ?? { value: 4.6e-5 }, uAmbK: { value: look.amb }, uSunK: { value: look.sun }, uFill: { value: 0.13 }, uPlain: { value: 0 }, uEase: { value: 0 }, ...MOMENT,
  };
  const lamps = { value: skyLamps(0.7) };                  // how brightly lamps and windows show under this sky
  // the shadows round the airfield's buildings (base-near.js): plain daylight until they are worked out
  const yardMap = new Uint8Array(YARD.w * YARD.h * 2).fill(255), yardTex = new THREE.DataTexture(yardMap, YARD.w, YARD.h, THREE.RGFormat);
  yardTex.magFilter = yardTex.minFilter = THREE.LinearFilter; yardTex.needsUpdate = true;
  // what the land's shader (and the trees') needs to know of an island's town and roads
  const townOf = isl => { const t = towns.find(t => t.isl === isl); return t ? { uLamps: lamps, uTownMap: t.map } : {}; };
  const countryOf = isl => {
    const t = towns.find(t => t.isl === isl);
    if (!t) return {};
    const f = frameOf(t), segs = roadSegments(t).slice(0, SEGS);
    return { uTown: { value: new THREE.Vector4(t.x - isl.x, t.z - isl.z, f.ax, f.az) },
      uRoads: { value: Array.from({ length: SEGS }, (_, i) => { const s = segs[Math.min(i, segs.length - 1)]; return new THREE.Vector4(s[0] - isl.x, s[1] - isl.z, s[2] - s[0], s[3] - s[1]); }) },
      uRoadK: { value: Array.from({ length: SEGS }, (_, i) => { const s = segs[Math.min(i, segs.length - 1)]; return 1 / Math.max(1, (s[2] - s[0]) ** 2 + (s[3] - s[1]) ** 2); }) },
      uRoadEnd: { value: (([a = [1e6, 1e6], b = a]) => new THREE.Vector4(a[0] - isl.x, a[1] - isl.z, b[0] - isl.x, b[1] - isl.z))(isl === big ? [] : t.roads.map(r => r.at(-1))) },
      uRoadNear: { value: 36.1 + 0.72 * 4 * isl.cell },       // (the coarsest mesh takes every fourth point of the grid)
      uRoadIn: { value: new THREE.Vector4(Math.min(...segs.flatMap(s => [s[0], s[2]])) - isl.x - 40, Math.min(...segs.flatMap(s => [s[1], s[3]])) - isl.z - 40, Math.max(...segs.flatMap(s => [s[0], s[2]])) - isl.x + 40, Math.max(...segs.flatMap(s => [s[1], s[3]])) - isl.z + 40) } };
  };
  // the country round the airfield (around.js): gullies in the hills, every tree, walls and stones
  const around = field ? new Around({ scene: stand, isl: big, layout: field, heightAt: (x, z) => heightAt(islands, x, z), noise: world.noise, shared, builder }) : null;
  const pictures = new LandPictures();
  if (around) shared.uCliff = around.u.uCliff; else { const t = new THREE.DataTexture(Uint8Array.of(128, 128, 128, 0), 1, 1); t.needsUpdate = true; shared.uCliff = { value: t }; }      // (the photograph of rock is every island's now)
  shared.uSoil = pictures.soil; pictures.also = () => around?._photo();
  const BARE = { mountain: 0, cliffs: 0.08, atoll: 0, stacks: 0.8, rocks: 1, gorge: 0 };
  const items = islands.map((isl, k) => {
    const fade = { value: 1 };
    // drawn with the solid things (so smoke and trails sort against it properly) but blended, for the see-through shallows
    const paved = field && isl === big;                    // this island's ground carries the airfield's paving
    const material = new THREE.ShaderMaterial({
      uniforms: { ...shared, uFade: fade, uBare: { value: BARE[isl.kind] ?? 0 },
        ...(paved ? { ...GROUND, ...around.u, uLamps: lamps, uYard: { value: yardTex }, uBaseAt: { value: new THREE.Vector4(spot.x - big.x, spot.z - big.z, field.ax, field.az) } } : {}),
        ...(isl.kind === 'north' ? { uLamps: lamps, uCandle: { value: 1 } } : {}),
        ...countryOf(isl), ...townOf(isl), ...pictures.uniforms(isl) },
      defines: { ...(paved ? { BASE: 1 } : {}), ...(towns.some(t => t.isl === isl) ? { TOWN: 1 } : {}), ...(isl.kind === 'gorge' ? { GORGE: 1 } : {}), ...(isl.kind === 'north' ? { NORTH: 1 } : {}) },
      vertexShader: LAND_VERT, fragmentShader: LAND_FRAG,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    mesh.name = isl.name;
    stand.add(mesh);
    return { isl, shade: shades[k], mesh, fade };
  });

  // ---- the two finely gridded islands, the gorge and the north, are drawn in SPLIT x SPLIT parts when the camera is near, only those in the
  // picture: each from every point of the grid if it is within `full` metres of the camera, from every other within `half`, and from every third beyond. On
  // "Smoothest" too the ones the jet is next to are drawn in full, or its wing would dip into rock that is not drawn.
  // Nobody starts near either, so the parts are built one a frame when somebody comes, or all at once if a flight begins there.
  const SPLIT = 5, BESIDE = 260;
  const splitUp = (it, name, blank) => {
    const isl = it.isl, S = isl.n / SPLIT, far = new THREE.Mesh(blank(), it.mesh.material);
    far.name = name + ' far parts'; far.visible = far.frustumCulled = false; far.renderOrder = -0.1; stand.add(far);
    it.parts = []; it.joined = { mesh: far, key: -1, list: null };
    for (let q = 0; q < SPLIT * SPLIT; q++) {
      const i = (q % SPLIT) * S, j = Math.floor(q / SPLIT) * S, m = new THREE.Mesh(blank(), it.mesh.material);
      m.name = name + ' ' + q; m.visible = false; m.renderOrder = -0.2; stand.add(m);      // (what is near is drawn first, and hides the rest before it costs anything)
      it.parts.push({ mesh: m, at: [i, i + S, j, j + S], x: (i + S / 2) * isl.cell - isl.radius, z: (j + S / 2) * isl.cell - isl.radius, half: S / 2 * isl.cell, fine: null, rough: null, bare: null });
    }
  };
  const remake = (it, o, key, step, part, skirt) => {        // (only the light has changed: the same mesh with new shadows)
    if (o[key]?.userData.step === step) { reshade(o[key], it.shade); return; }
    o[key]?.dispose(); o[key] = landGeometry(it.isl, it.shade, step, part, skirt); o[key].userData.step = step;
  };
  const partTasks = it => it.parts.flatMap(q => [() => remake(it, q, 'fine', 1, q.at, 140), it.home ? () => remake(it, q, 'bare', detail === 2 ? 4 : 2, q.at, 140) : () => { remake(it, q, 'rough', 2, q.at, 140); remake(it, q, 'bare', 3, q.at, 140); }]).concat(() => joinFar(it));
  // The far parts (`bare`) are one mesh, so one draw call for up to twenty-five of them: their corners stand one after the other in `it.joined`,
  // and each frame says which stretches of the one list of triangles are drawn, the nearest first (in-sight.js): nothing is written or sent again for it.
  const joinFar = it => {
    const G = it.parts.map(q => q.bare), sum = (n, f) => n + f, corners = G.map(g => g.attributes.position.count).reduce(sum, 0), triples = G.map(g => g.index.count).reduce(sum, 0);
    const F = it.joined, old = F.mesh.geometry;
    const all = (name, Kind, size, unit) => { const a = new Kind(corners * size); let o = 0; for (const g of G) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } return new THREE.BufferAttribute(a, size, unit); };
    F.key = -1;
    if (F.list && old.attributes.position.count === corners) { const s = old.attributes.aShade; let o = 0; for (const g of G) { const a = g.attributes.aShade.array; s.array.set(a, o); o += a.length; } s.needsUpdate = true; return; }      // (only the light has changed: written into the list that is there. A new one in its place left the old one on the chip at every change of sky)
    const g = new THREE.BufferGeometry(), Kind = corners > 65535 ? Uint32Array : Uint16Array;
    g.setAttribute('position', all('position', Float32Array, 3)); g.setAttribute('normal', all('normal', Float32Array, 3)); g.setAttribute('aShade', all('aShade', Uint8Array, 2, true));
    if (G[0].attributes.aIce) g.setAttribute('aIce', all('aIce', Uint8Array, 1, true));
    const list = new Kind(triples); let o = 0, i = 0; F.list = G.map(a => { const from = o, start = i, S = a.boundingSphere ?? (a.computeBoundingSphere(), a.boundingSphere); list.set(Kind.from(a.index.array, v => v + from), i); o += a.attributes.position.count; i += a.index.count; return { x: S.center.x, y: S.center.y, z: S.center.z, r: S.radius, from: start, to: i }; });
    g.setIndex(new THREE.BufferAttribute(list, 1)); g.setDrawRange(0, 0); F.sight ??= new InSight(F.mesh);
    old.dispose(); F.mesh.geometry = g;
  };
  const showParts = (it, c, near, full, half) => {
    const p = it.mesh.position, F = it.joined;
    let key = 0, bit = 1;
    for (const q of it.parts) {
      q.mesh.visible = near && q.fine.index.count > 0;
      if (q.mesh.visible) {
        q.mesh.position.copy(p);
        const d = Math.hypot(Math.max(Math.abs(c.dx + q.x) - q.half, 0), Math.max(Math.abs(c.dz + q.z) - q.half, 0));
        if (d >= half) { key |= bit; q.mesh.visible = false; } else q.mesh.geometry = d < full ? q.fine : q.rough;
      }
      bit <<= 1;
    }
    F.mesh.visible = key !== 0; F.mesh.position.copy(p);
    if (!key) return;
    if (key !== F.key) { F.key = key; F.order = it.parts.map((q, k) => [k, Math.hypot(c.dx + q.x, c.dz + q.z)]).filter(q => key & (1 << q[0])).sort((a, b) => a[1] - b[1]).map(q => F.list[q[0]]); }
    F.sight.start(); for (const q of F.order) if (seenAt(p.x + q.x, p.y + q.y, p.z + q.z, q.r) >= 0) F.sight.add(q.from, q.to); F.sight.end();      // (only those in the picture)
  };

  // ---- the worn mountain (land-worn.js): its grid is as fine as the gorge's. The parts beside the camera are drawn from every point, all the rest as one
  // mesh from every other, as many triangles as the whole island had before; from further off that one alone. Made a part a frame behind the title.
  const RANGE = 12500, mount = big?.worn ? items.find(it => it.isl === big) : null;
  if (mount) { splitUp(mount, big.name, () => new THREE.BufferGeometry()); mount.home = true; }
  const seeHome = (c, fade) => {
    if (mount.tasks?.length) { mount.tasks.shift()(); if (!mount.tasks.length) mount.made = true; } else if (mount.soft?.length) mount.soft.shift()();
    const near = !!mount.made && Math.hypot(c.dx, c.dz) < RANGE && fade > 0.004, full = world.qualityName === 'smooth' ? BESIDE : 1300;
    mount.mesh.visible = !near && fade > 0.004;
    showParts(mount, c, near, full, full);
  };

  // ---- the gorge (gorge.js). Its walls need a finer grid than the other islands have, so within CLOSE metres of its middle it is
  // drawn in parts; further off as one coarse mesh. The arches are one more mesh in the same material, and the waterfalls and the mist another.
  // (an arch or an iceberg stands over the ground the picture of the worn land knows of: the same shader, but lit by its own mesh)
  const aloft = m => new THREE.ShaderMaterial({ uniforms: { ...m.uniforms, uWornK: { value: 0 } }, defines: m.defines, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, blending: m.blending, blendSrc: m.blendSrc, blendDst: m.blendDst, blendSrcAlpha: m.blendSrcAlpha, blendDstAlpha: m.blendDstAlpha });
  const CLOSE = 9500, cleft = items.find(it => it.isl.kind === 'gorge');
  let gorge = null, air = null;
  if (cleft) {
    const isl = cleft.isl, here = (x, z) => heightAt(islands, isl.x + x, isl.z + z);
    const solidMesh = name => { const m = new THREE.Mesh(new THREE.BufferGeometry(), cleft.mesh.material); m.name = name; m.visible = false; stand.add(m); return m; };
    splitUp(cleft, 'gorge', () => new THREE.BufferGeometry());
    const A = archMesh(), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(A.nor, 3));
    g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(A.pos.length / 3 * 2).fill(225), 2, true)); g.setIndex(A.idx); g.computeBoundingSphere();
    cleft.arch = solidMesh('arches'); cleft.arch.geometry = g; cleft.arch.material = aloft(cleft.mesh.material);
    const W = airMesh(here), w = new THREE.BufferGeometry();
    w.setAttribute('position', new THREE.BufferAttribute(new Float32Array(W.pos), 3)); w.setAttribute('air', new THREE.BufferAttribute(new Float32Array(W.air), 4)); w.setIndex(W.idx); w.computeBoundingSphere();
    air = new THREE.Mesh(w, new THREE.ShaderMaterial({ uniforms: { ...shared, uFade: cleft.fade }, vertexShader: AIR_VERT, fragmentShader: AIR_FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    air.name = 'falls and mist'; air.visible = false; stand.add(air);
    gorge = publish(isl, (x, z) => heightAt(islands, x, z), W.falls);
  }
  const seeGorge = (c, fade) => {
    const d = Math.hypot(c.dx, c.dz), near = d < CLOSE && fade > 0.004, p = cleft.mesh.position;
    if (cleft.tasks.length && d < CLOSE + 7000) do cleft.tasks.shift()(); while (near && cleft.tasks.length);
    else if (cleft.soft?.length && d < CLOSE + 7000) cleft.soft.shift()();
    cleft.mesh.visible = !near && fade > 0.004;
    if (world.qualityName === 'smooth') showParts(cleft, c, near, BESIDE, 1500); else showParts(cleft, c, near, 2300, 5000);
    cleft.arch.visible = fade > 0.004; cleft.arch.position.copy(p);
    air.visible = Math.hypot(c.dx, c.dz) < 16000; air.position.copy(p);
  };

  // ---- the cold north (north.js). It is 42 km from the start, so nothing of it is worked out before the game shows: its heights are
  // filled in a few rows a frame behind the title, its meshes one a frame once the camera is within COMING metres of its middle, and
  // all at once only if a flight begins there. Within NEARBY metres it is drawn in parts, further off as one coarse mesh.
  // Is the hidden harbour behind Hoarfell, as he sees it? Five places of it, 80 m up, one asked every sixth frame; only when the land hides all of them is it left out of the picture (13,000 triangles that nobody saw, in half the views of the north)
  const PARTS = [[-1400, -700], [-1900, 300], [-1200, 900], [-1700, 2000], [-600, 100]], walls = { n: 0, k: 0, to: { x: 0, y: 80, z: 0 } };
  const walled = (c, x, z, d) => {
    if (d < 3500 || c.y > 1000) { walls.n = 0; return false; }
    if (++walls.k % 6 === 0) { const q = PARTS[walls.k / 6 % 5]; walls.to.x = c.x + x + q[0]; walls.to.z = c.z + z + q[1]; walls.n = landBetween(islands, c, walls.to) ? walls.n + 1 : 0; }
    return walls.n >= 5;
  };
  const COMING = 36000, NEARBY = 10500, frost = items.find(it => it.isl.kind === 'north');
  let north = null, seeNorth = null, northNear = 1e9, lights = null; const LIVED = [BAY, THOLE, WATCH];      // (in the order in which north-built.js makes them)
  if (frost) {
    const isl = frost.isl, mat = frost.mesh.material, k = items.indexOf(frost), extras = [];
    // (one speck of each kind, so that the warm-up behind the title builds the shaders)
    const speck = (size, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); if (!extra) { g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(6), 2, true)); g.setAttribute('aIce', new THREE.BufferAttribute(new Uint8Array(3), 1, true)); } return g; };
    const thing = (name, material, geometry) => { const m = new THREE.Mesh(geometry, material); m.name = name; m.visible = false; stand.add(m); return m; };
    frost.mesh.geometry = speck(); frost.lazy = true; splitUp(frost, 'north', () => speck());
    const bergs = thing('icebergs', aloft(mat), speck()), floes = { value: null };
    const drift = thing('drift ice', new THREE.ShaderMaterial({ uniforms: { ...shared, uFade: frost.fade, uFloes: floes }, vertexShader: FLOE_VERT, fragmentShader: FLOE_FRAG, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), speck(0, true));
    const flying = bannerLook(THREE, { ...shared, uFade: frost.fade }), windy = thing('snow off the ridges, stoves', flying, speck(0, true)); windy.renderOrder = 5.6; windy.frustumCulled = false;
    const plates = new Uint8Array(256 * 256 * 2), depthAt = (x, z) => isl.h[Math.round(Math.min(isl.n, Math.max(0, (z + isl.radius) / isl.cell))) * (isl.n + 1) + Math.round(Math.min(isl.n, Math.max(0, (x + isl.radius) / isl.cell)))];      // (heightAt says 0 for all water)
    let huts9 = null, hutsJob = null;
    extras.push(() => {
      const M = bergMesh(), g = new THREE.BufferGeometry();
      for (const [name, a, n, unit] of [['position', M.pos, 3], ['normal', M.nor, 3], ['aShade', M.shade, 2, true], ['aIce', M.ice, 1, true]]) g.setAttribute(name, new THREE.BufferAttribute(a, n, unit));
      g.setIndex(new THREE.BufferAttribute(M.idx, 1)); g.computeBoundingSphere(); bergs.geometry = g;
      g.userData.at = M.at.map(([x, z]) => Math.round((z + isl.radius) / isl.cell) * (isl.n + 1) + Math.round((x + isl.radius) / isl.cell));
    }, ...[0, 1, 2, 3, 4, 5, 6].map(q => () => { floeTexels(plates, q * 32, q * 32 + 32); }), () => {
      const t = new THREE.DataTexture(floeTexels(plates, 224, 256), 256, 256, THREE.RGFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; floes.value = t;
    }, () => {
      const M = driftMesh(depthAt), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(M.pos, 3)); g.setIndex(new THREE.BufferAttribute(M.idx, 1)); g.computeBoundingSphere(); drift.geometry = g;
    }, () => { huts9 = builder(); hutsJob = northSteps(huts9, (x, z) => heightAt(islands, x, z)); hutsJob.next(); }, () => { hutsJob.next(); }, () => { hutsJob.next(); }, () => { hutsJob.next(); }, () => { while (!hutsJob.next().done); }, () => {      // (one frame for each `yield` of northSteps; whatever is left, the last of them does)
      const b = huts9, g = new THREE.BufferGeometry(); huts9 = hutsJob = null;
      for (const [name, a, n] of [['position', b.pos, 3], ['aHouse', b.own, 4]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(a), n)); g.setAttribute('normal', ways(b.nor)); g.setAttribute('aTint', half(b.tint, 4));
      g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(b.pos.length / 3 * 2).fill(255), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.idx), 1));
      const m = new THREE.Mesh(g, townMat); m.name = 'northern houses'; m.frustumCulled = false; m.visible = false; stand.add(m); frost.huts = { isl, meshes: [m], all: b.idx.length, fixed: b.standFrom, marks: b.marks }; north.standIns(north.stands !== false);
    });
    extras.push(() => { windy.geometry = banners(THREE, isl); });
    // (a berg, or a tower of the ice front, is in the shadow that lies on the water where it stands)
    const shadeBergs = () => {
      const s = bergs.geometry.attributes.aShade, at = bergs.geometry.userData.at;
      for (let v = 0; v < at.length; v++) s.array[v * 2] = frost.shade.lit[at[v]];
      s.needsUpdate = true;
    };
    // the work still to do, in order. A new sky, or a change to or from "Smoothest", asks for the shadows and meshes over again
    let tasks = [], ready = 0;                               // ready: 0 nothing, 1 to be seen from afar, 2 all of it
    const plan = () => {
      ready = 0;
      // (its shadows in sixteen goes. Which sky it is, is asked as the first of these is done: this may be called in the middle of a change)
      tasks = [() => {
        const sh = shadeFor.get(sky), p = skies[sky], old = hours.k < 0.1, el = old || !late[sky] ? p.el : p.el + (late[sky].el - p.el) * hours.k, az = p.az * Math.PI / 180, tan = Math.tan(el * Math.PI / 180), n = (isl.n + 1) ** 2, into = { lit: new Uint8Array(n), open: new Uint8Array(n) };
        tasks.unshift(...(sh[k] && old ? [] : Array.from({ length: 16 }, (_, q) => () => { shadeIsland(isl, Math.sin(az), -Math.cos(az), tan, q * 16, q < 15 ? q * 16 + 16 : 1e9, into); if (q === 15 && old) sh[k] = into; })), () => { frost.shade = sh[k] && old ? sh[k] : into; });      // (the sun may have moved since this sky went up, sky-hours.js: then with the sun where it is)
      }, () => { remake(frost, frost, 'mid', 3 * (detail || 1)); remake(frost, frost, 'far', 6); ready = 1; }, ...extras.map(f => () => { if (!f.done) { f.done = true; f(); } }), () => { const sh = [...shadeFor.get(sky)]; sh[k] = frost.shade; shadeThing(frost.huts, sh); for (const q of crags) if (q.isl === isl) shadeThing(q, sh); shadeBergs(); },
        ...partTasks(frost), () => { ready = 2; }];
    };
    frost.plan = () => { if (frost.planned) plan(); };
    seeNorth = (c, fade, camera) => {
      const d = northNear = Math.hypot(c.dx, c.dz), p = frost.mesh.position;
      // (asked for by the longer side, not the distance: across a corner it can be seen from 44 km, and was then made all at once, a frame of 18 ms)
      const soon = Math.max(Math.abs(c.dx), Math.abs(c.dz)) < COMING;
      if (isl.grow) isl.grow(soon ? 6 : 3);
      else if (soon && !frost.planned) { frost.planned = true; plan(); }
      if (soon) {
        if (!frost.planned && fade > 0.004) { isl.grow?.(); frost.planned = true; plan(); }
        if (tasks.length) tasks.shift()();
        while (tasks.length && ((fade > 0.004 && ready < 1) || (d < NEARBY && ready < 2))) tasks.shift()();      // (a flight that begins here, or a new sky over it)
      }
      const seen = fade > 0.004 && ready > 0, near = seen && d < NEARBY && ready === 2;
      frost.mesh.visible = seen && !near; if (seen) frost.mesh.geometry = d < 17000 ? frost.mid : frost.far;
      if (world.qualityName === 'smooth') showParts(frost, c, near, BESIDE, 1500); else showParts(frost, c, near, 1700, 5000);
      bergs.visible = seen && ready === 2 && d < 20000; bergs.position.copy(p);
      drift.visible = seen && ready === 2 && d < 16000; drift.position.copy(p);
      const flies = airOf(sky); flying.uniforms.uMany.value.set(flies[0], flies[1]); windy.visible = seen && ready === 2 && d < 15000 && flies[0] > 0; windy.position.copy(p);
      if (frost.huts) {      // (the town, the village and the station are one draw: from the first that he can see to the last, none when all three are behind him)
        camera.getWorldDirection(look3); const H = frost.huts, m = H.meshes[0], top = north.stands === false ? H.fixed : H.all; let a = top, b = 0;
        if (seen && ready === 2 && d < 15000) for (let i = 0; i < 3; i++) { const t = LIVED[i], x = c.dx + t.x, z = c.dz + t.z, r = Math.hypot(x, z); if (r < 900 || (r < 9000 && x * look3.x + z * look3.z > 0.25 * r)) { a = Math.min(a, H.marks[i]); b = i === 2 ? top : H.marks[i + 1]; } }
        m.visible = b > a; if (m.visible) m.geometry.setDrawRange(a, b - a);
      }
      world.chill?.(1 - smoothstep(9000, 17000, d));        // (dark cold water)
    };
    north = publishNorth();
    // the domes and the great mast of Farwatch, and its lamp: taken away while a fight has its own standing there
    // (NORTH: the lamps of Candle Bay out, and lit again: mission 16)
    north.lamps = on => { mat.uniforms.uCandle.value = on ? 1 : 0; if (!lights) return; const a = lights.geometry.attributes.aCol, T = north.town; lampList.forEach((l, i) => { if (Math.hypot(l[0] - T.x, l[2] - T.z) < 520) a.setXYZ(i, on ? l[3] : 0, on ? l[4] : 0, on ? l[5] : 0); }); a.needsUpdate = true; };
    north.standIns = on => {
      north.stands = on;
      if (lights) { const a = lights.geometry.attributes.aCol; lampList.forEach((l, i) => { if (l.standIn) a.setXYZ(i, on ? l[3] : 0, on ? l[4] : 0, on ? l[5] : 0); }); a.needsUpdate = true; }
    };
  }

  // ---- everything built: the airfield's buildings and the lighthouses are one mesh, drawn with the land's own
  // shader (so haze, cloud and every sky treat them as they treat the land), and every lamp is one set of points.
  let built = null, builtShade = null, plainField = 0, close = null;      // (plainField: how much of the list of triangles is the airfield as seen from far off)
  const B = builder(), sites = [], lampList = [];
  if (field) {
    B.at(spot.x, spot.z, spot.height, field.ax, field.az);
    buildField(B); plainField = B.idx.length;
    sites.push({ isl: big, x: spot.x, z: spot.z, to: B.pos.length / 3 });
    lampList.push(...fieldLamps(field, (x, z) => heightAt(islands, x, z)));
  }
  lighthouses.forEach((l, k) => {
    B.at(l.at.x, l.at.z, l.at.height);
    buildLighthouse(B);
    sites.push({ isl: l.isl, x: l.at.x, z: l.at.z, to: B.pos.length / 3 });
    lampList.push(...lighthouseLamps(l.at, k));
  });
  for (const t of towns) {
    const over = (x, z) => heightAt(islands, x, z), ground = (u, v) => { const p = spotOf(t, u, v); return over(p.x, p.z); };
    ground.world = over; t.ground = ground;
    lampList.push(...townLamps(t, ground));
  }
  const villages = VILLAGES.map(t => ({ ...t, isl: islands.find(s => s.name === t.island) })).filter(t => t.isl);      // (a few houses each on the islands without a harbour: town-villages.js)
  for (const t of villages) lampList.push(...villageLamps(t, (x, z) => heightAt(islands, x, z)));
  const haven = islands.find(s => s.name === HARBOUR.island) ?? null; if (haven) lampList.push(...harbourLamps());      // (the hidden harbour under Cleftmoor: harbour.js)
  if (frost) lampList.push(...northLamps());
  if (islands.some(s => s.name === VIADUCT.island)) lampList.push(...viaductLamps());
  lampList.push(...gleams(lampList, (x, z) => heightAt(islands, x, z)), ...towns.map(townGlow), ...(field ? [townGlow({ x: spot.x, z: spot.z, height: spot.height, wide: 420 })] : []));      // (their light on the water, and in the air over each place: town-lamps.js)
  // the hills' shadow on each built thing is the shadow on the ground it stands on
  const shadeBuilt = sh => {
    if (!built) return;
    const a = builtShade.array;
    let v = 0;
    for (const site of sites) {
      const isl = site.isl, k = islands.indexOf(isl), n1 = isl.n + 1;
      const o = Math.round((site.z - isl.z + isl.radius) / isl.cell) * n1 + Math.round((site.x - isl.x + isl.radius) / isl.cell);
      for (; v < site.to; v++) { a[v * 2] = sh[k].lit[o]; a[v * 2 + 1] = sh[k].open[o]; }
    }
    builtShade.needsUpdate = true;
  };
  const builtLook = () => ({
    uniforms: { ...shared, uFade: { value: 1 }, uBare: { value: 0 }, uLamps: lamps, ...noTown(around?.uPics) },
    defines: { STRUCT: 1 }, vertexShader: LAND_VERT, fragmentShader: LAND_FRAG, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  if (B.idx.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.pos), 3));
    g.setAttribute('normal', ways(B.nor));
    g.setAttribute('aTint', half(B.tint, 4));
    g.setAttribute('aShade', builtShade = new THREE.BufferAttribute(new Uint8Array(B.pos.length / 3 * 2), 2, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(B.idx), 1));
    built = new THREE.Mesh(g, new THREE.ShaderMaterial(builtLook()));
    built.name = 'built'; built.frustumCulled = false;      // (placed in the shader, a copy of the world at a time)
    stand.add(built);
    shadeBuilt(shades);
  }
  // the airfield from close to (base-near.js), in place of its plain shapes: made a piece a frame on the title screen, or when somebody
  // comes near first. One mesh, about 23,000 triangles, drawn within FIELD_NEAR metres (1,400 on "Smoothest") when it is in the picture.
  if (field) {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ ...builtLook(), uniforms: { ...builtLook().uniforms, ...yardLook(field) }, defines: { STRUCT: 1, CLOSE: 1 }, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    for (const [k, n] of [['position', 3], ['normal', 3], ['aTint', 4], ['aShade', 2]]) m.geometry.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));      // (a speck, so that the warm-up builds the shader)
    m.name = 'airfield close to'; m.frustumCulled = false; m.visible = false; m.renderOrder = 0.5; stand.add(m);
    const b = builder(), N = nearJobs(b, field, (x, z) => heightAt(islands, x, z), FIELD.runL);
    close = { mesh: m, dim: null, tasks: N.jobs, casts: N.casts, yard: [], ready: false, crew: installCrew({ scene: stand, look: builtLook, field, sun: () => atmo.sunDir }) };      // (crew: people, vehicles, parked aircraft: base-crew.js)
    close.ground = new FieldGround({ scene: stand, field, ground: (x, z) => heightAt(islands, x, z), material: m.material, shared: { ...shared, uLamps: lamps } }); close.tasks.push(...close.ground.tasks);      // (its lamps and its grass: base-lamps.js)
    let nor, col, pos;                                        // (into the graphics chip's lists, in three parts)
    close.tasks.push(() => {
      const n = b.pos.length / 3; nor = new Int8Array(n * 4);      // (four bytes a normal, the last unused: graphics chips want them in fours)
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(b.nor[i * 3 + k] * 127);
    }, () => {
      col = half(b.tint, 4); pos = new Float32Array(b.pos); close.dim = new Uint8Array(b.dim.length); for (let i = 0; i < b.dim.length; i++) close.dim[i] = b.dim[i] * 255;
    }, () => {
      const g = new THREE.BufferGeometry(), n = b.pos.length / 3;
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aTint', col);
      g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(n * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx), 1));
      b.pos.length = b.nor.length = b.tint.length = b.idx.length = b.dim.length = 0;
      m.geometry.dispose(); m.geometry = g; close.sight = new InSight(m, N.places); close.ready = true; shadeClose(items[islands.indexOf(big)].shade);
    });
  }
  // the hills' shadow on it is the shadow on the middle of the buildings; and its own shadows on the ground, a few things a frame
  // (`soon`: as the hour moves, a piece a frame (seeField): all of it was 15 ms of one frame, every few seconds of a flight. What stands there knows only two numbers, how much sun and
  // how much sky, and is painted again only once they have changed by a hundredth)
  function shadeClose(sh, soon, d = atmo.sunDir, give = false) {      // (`give`: only what is to be done, a list)
    const list = []; if (sh && around) list.push(() => around.shade(sh.lit));
    if (close?.ready && sh) {
      const n1 = big.n + 1, at = field.at(-20, -150), o = Math.round((at.z - big.z + big.radius) / big.cell) * n1 + Math.round((at.x - big.x + big.radius) / big.cell);
      const lit = sh.lit[o] / 255, open = Math.max(sh.open[o], 190) / 255, was = close.was, other = !soon || !was || Math.abs(was[0] - lit) + Math.abs(was[1] - open) > 0.012;
      if (other) {
        close.was = [lit, open];
        list.push(() => {
          const a = close.mesh.geometry.attributes.aShade;
          for (let i = 0; i < close.dim.length; i++) { a.array[i * 2] = close.dim[i] > 250 ? lit * 255 : 0; a.array[i * 2 + 1] = close.dim[i] * open; }
          a.needsUpdate = true;
        }, () => close.ground.shade(lit, open));
      }
      list.push(() => close.crew.shade(lit, open, other), () => {
        const flat = Math.hypot(d.x, d.z) || 1;
        close.yard = yardShadow(yardMap, close.casts, { u: (d.x * field.ax + d.z * field.az) / flat, v: (d.z * field.ax - d.x * field.az) / flat, tan: d.y / flat }); close.yard.push(() => { yardTex.needsUpdate = true; });
      });
    }
    if (give) return list;
    if (soon && close) close.soft = list; else { if (close) close.soft = null; for (const f of list) f(); }
  }
  const here = { field, sun: atmo.sunDir, renderer: world.renderer };      // (what base-ground.js is told each frame: one object, used again)
  const HERE = { u: 0, y: 0, v: 0 };                         // the player's aircraft, in the airfield's own metres
  // what is still to be made there, a piece a frame, and more while they are short: `most` thousandths of a second (a piece is not begun after that)
  const makeSome = most => {
    const t0 = performance.now();
    do { const f = (!close.ready ? close.tasks : close.yard.length ? close.yard : close.crew.tasks.length && (behind('parked') || lost('parked')) ? close.crew.tasks : around.tasks).shift(); if (!f) return; f(); } while (performance.now() - t0 < most);      // (the crew once the parked aircraft's numbers are here: src/behind.js)
    return true;
  };
  // Fly was pressed before the airfield was made (a cold start, main.js: hold): what is left of it is made while the flight waits, or in the film's first second the runway lay there without its people and in its
  // second the woods came up out of the ground. True while there is more; nothing for a start from the ship
  const fieldSoon = most => { const F = game.takeoff; if (!close || !F?.on || F.plan?.ship) return false; const more = !!makeSome(most); if (around?.ready && !around.share && world.qualityName !== 'smooth') around.share = 1; return more; };
  const seeField = camera => {
    if (!close) return;
    const c = camera.position, x = wrap(spot.x - c.x), z = wrap(spot.z - c.z), d = Math.hypot(x, z);
    if (close.soft?.length) close.soft.shift()(); else if (d < 11000 || !game.started && !jobs.length) makeSome(game.started ? 2 : 4);      // (behind the title from wherever it hangs, once the skies are done: else it was all made as one first flew home)
    if (d >= 6000 && !game.started && close.ready && !close.yard.length && !jobs.length) { loadGround(); photoIn(world.renderer); }      // (its photographs too, last of all: sent in flight they were a long frame each)
    if (d < 6000) {                                          // the ground there (base-ground.js): its photographs, the wet, the jet's shadow
      const model = jet.model; if (close.ready) loadGround();
const h = here; h.time = shared.uTime.value; h.sky = sky; h.rain = storm.rain; h.flight = game.flight; h.smooth = world.qualityName === 'smooth'; h.flying = game.started; h.spare = world.spare ?? 0;
      h.combat = game.combat; h.gear = model?.anchors?.gear; h.size = model?.size?.length > 1 ? model.size : null; stepGround(h);
    }
    camera.getWorldDirection(look3); trees?.stood(around.see(c, d, x, z, look3, world.qualityName === 'smooth', undefined, world.spare), c);
    camera.getWorldDirection(look3);
    const near = close.ready && d < (world.qualityName === 'smooth' ? 1400 : FIELD_NEAR) && c.y < spot.height + 1500;
    close.mesh.visible = near && (d < 900 || x * look3.x - c.y * look3.y + z * look3.z + 700 > 0);
    close.ground.update(camera, x, z, near, world.qualityName === 'smooth', sky, world.spare);
    close.mesh.visible = near && (d < 900 || x * look3.x - c.y * look3.y + z * look3.z + 700 > 0);
    if (close.mesh.visible) close.sight.see();              // (what of it is in the picture: in-sight.js)
    const thrift = world.qualityName === 'smooth', f = game.flight?.pos, px = f ? wrap(f.x - spot.x) : 0, pz = f ? wrap(f.z - spot.z) : 0;
    HERE.u = px * field.ax + pz * field.az; HERE.v = pz * field.ax - px * field.az; HERE.y = f ? f.y - spot.height : 1e4;
    close.crew.see(close.mesh.visible && d < (thrift ? 700 : 1700), shared.uTime.value, HERE, thrift, d, camera, world.spare);
    built.geometry.setDrawRange(near ? plainField : 0, Infinity);
  };
  // the harbour towns: each is two meshes in the same material, one for near and one for beyond FAR metres, and only
  // one of the two is drawn (neither when the town is behind the camera or lost in the haze)
  const townMat = new THREE.ShaderMaterial(builtLook());
  if (around) { around.stones.material = new THREE.ShaderMaterial({ ...builtLook(), defines: { STRUCT: 1, STONY: 1 } }); around.onReady = () => { const sh = items.map(i => i.shade); around.shade(sh[islands.indexOf(big)].lit); shadeThing(around, sh); }; }
  for (const t of towns) { t.mesh = new TownMesh({ t, scene: stand, look: builtLook, sun: () => atmo.sunDir, shade: m => shadeThing({ isl: t.isl, meshes: [m] }, items.map(i => i.shade)) }); t.map.value = t.mesh.tex; }
  // the rocks at the foot of the cliffs (crags.js): one mesh an island in the same material, drawn from within 5 km of its shore
  const crags = islands.filter(s => CRAGS[s.kind] || s === big).map(isl => {
    const b = builder(), g = new THREE.BufferGeometry(), kind = CRAGS[isl.kind];
    if (kind) buildCrags(b, isl, findFeet(isl, kind.most), kind.stone);
    // (and ribs of rock out on the hills, clear of the airfield, the towns, the villages and the roads)
    if (TORS.most[isl.name]) {
      const tors = torsOn(isl, { spot: isl === big ? spot : null, towns: towns.filter(t => t.isl === isl), villages: villages.filter(t => t.isl === isl) });
      buildTors(b, isl, tors, kind?.stone ?? TORS.stone, (x, z) => heightAt(islands, x, z));
      if (isl === big) buildWalls(b, towns.filter(t => t.isl === isl).flatMap(t => t.roads), (x, z) => heightAt(islands, x, z), (x, z) => towns.every(t => (x - t.x) ** 2 + (z - t.z) ** 2 > 430 ** 2) && villages.every(t => (x - t.x) ** 2 + (z - t.z) ** 2 > 90 ** 2));      // (and dry walls along the coast road)
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.pos), 3)); g.setAttribute('normal', ways(b.nor)); g.setAttribute('aTint', half(b.tint, 4));
    g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(b.pos.length / 3 * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.idx), 1));
    const places = tidy(b.pos, g.index.array, 0, b.idx.length, { cell: 500, nor: b.nor });
    const m = new THREE.Mesh(g, around?.stones.material ?? townMat); m.name = isl.name + ' rocks'; m.userData.sight = new InSight(m, places); m.frustumCulled = false; m.visible = false; stand.add(m);
    return { isl, meshes: [m] };
  });
  for (const t of villages) { const q = new Village(t, null, townMat, m => thingSteps({ isl: t.isl, meshes: [m] }, items.map(i => i.shade))); stand.add(q.meshes[0]); crags.push(q); }      // (shaded with the rocks, whenever the light changes)
  if (haven) { const q = new Harbour(haven, (x, z) => heightAt(islands, x, z), townMat, m => thingSteps({ isl: haven, meshes: [m] }, items.map(i => i.shade))); stand.add(q.meshes[0]); crags.push(q); }
  { const isl = islands.find(q => q.name === VIADUCT.island); if (isl) { const q = new Viaduct(isl, (x, z) => heightAt(islands, x, z), townMat, m => thingSteps({ isl, meshes: [m] }, items.map(i => i.shade))); stand.add(q.meshes[0]); crags.push(q); } }      // (the old line over the cove: viaduct.js)
  // the hills' shadow on every wall of a town, from the shadow on the ground it stands on
  let hourly = null;      // (the hour's shadows on one thing, half laid: shadePart)
  // (a loop of its own: a quarter quicker than inside the steps)
  const shadeRun = (p, a, from, to, { x, z, radius, cell, n: most }, n1, lit, open) => {
    for (let v = from; v < to; v++) {
      const i = Math.min(most, Math.max(0, Math.round((p[v * 3] - x + radius) / cell))), j = Math.min(most, Math.max(0, Math.round((p[v * 3 + 2] - z + radius) / cell))), o = j * n1 + i;
      a[v * 2] = lit[o]; a[v * 2 + 1] = Math.max(open[o], 170);
    }
  };
  const shadeThing = (t, sh) => whole(thingSteps(t, sh));
  function* thingSteps(t, sh) {
    const isl = t.isl, k = islands.indexOf(isl), n1 = isl.n + 1;
    if (!sh[k]) { if (!t.unlit) for (const m of t.meshes) { const s = m.geometry.attributes.aShade; s.array.fill(235); s.needsUpdate = true; } t.unlit = true; return; }          // (NORTH: the harbour stands on Hoarfell now, whose shadows are not made until somebody comes near: they are laid then, in frost's plan)
    for (const m of t.meshes) {
      const p = m.geometry.attributes.position.array, s = m.geometry.attributes.aShade, a = s.array;
      for (let v = 0, n = s.count; v < n; v += 3000) { shadeRun(p, a, v, Math.min(n, v + 3000), isl, n1, sh[k].lit, sh[k].open); if (v + 3000 <= n) yield; }
      s.needsUpdate = true; yield;
    }
  }
  const shadeTowns = (sh, only) => { for (const t of only ? [only] : [...towns, ...crags, ...(around ? [around] : [])]) { shadeThing(t, sh); t.mesh?.moved?.(); } };
  shadeTowns(shades);
  const wrap = d => d - 65536 * Math.round(d / 65536), look3 = new THREE.Vector3();
  const seeTowns = camera => {
    const c = camera.position, wide = 1 / Math.max(0.2, Math.cos(Math.min(1.3, Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, camera.aspect)))));
    camera.getWorldDirection(look3);
    for (const t of towns) {
      const x = wrap(t.x - c.x), y = -c.y, z = wrap(t.z - c.z), d = Math.hypot(x, y, z);
      // in the picture, give or take the 700 m the town (and 2,200 m its farms and the hamlet) reaches?
      const ahead = x * look3.x + y * look3.y + z * look3.z, seen = d < 24000 && (d < 2400 || ahead + 2200 > (d - 2200) / wide);
      t.mesh.see(d, seen, game.started ? 1 : 4, world.qualityName === 'smooth');
    }
    for (const r of crags) {
      if (r.small) { const x = wrap(r.t.x - c.x), z = wrap(r.t.z - c.z); const far9 = Math.hypot(x, c.y, z); r.see(far9, x * look3.x - c.y * look3.y + z * look3.z); if (r.t === HARBOUR && r.meshes[0].visible && walled(c, x, z, far9)) r.meshes[0].visible = false; continue; }
      const x = wrap(r.isl.x - c.x), z = wrap(r.isl.z - c.z), d = Math.hypot(x, z), R = r.isl.radius;
      r.meshes[0].visible = world.qualityName !== 'smooth' && c.y < 3500 && d < R + 4000 && (d < R || x * look3.x + z * look3.z + R > 0); if (r.meshes[0].visible) r.meshes[0].userData.sight?.see();
    }
  };
  // the trees of the woods on the same islands (trees.js)
  const trees = towns.length ? new Trees({ scene: stand, shared, pics: around?.uPics, homes: towns.map(t => ({ isl: t.isl, lie: pictures.of.get(t.isl.name)?.u, uTown: countryOf(t.isl).uTown.value, roads: countryOf(t.isl),
    shade: () => items.find(it => it.isl === t.isl).shade, fine: !!t.isl.worn, field: field && t.isl === big ? new THREE.Vector4(spot.x - big.x, spot.z - big.z, field.ax, field.az) : null }))
    .concat(cleft ? [{ isl: cleft.isl, lie: pictures.of.get(cleft.isl.name)?.u, uTown: new THREE.Vector4(9e5, 9e5, 1, 0), shade: () => cleft.shade, field: null, fine: true }] : [])
    .concat(islands.filter(s => s.name === 'Kiln Head' && s.worn).map(isl => ({ isl, lie: pictures.of.get(isl.name)?.u, uTown: new THREE.Vector4(9e5, 9e5, 1, 0), shade: () => items.find(it => it.isl === isl).shade, field: null, fine: true })))
    // (and the thorn on the atoll: it has no picture of its slopes, so level ones are lent it)
    .concat(islands.filter(s => s.kind === 'atoll' && s.name === 'Lantern Atoll').map(isl => { const lie = pictures.uniforms(isl); return { isl, lie, uTown: new THREE.Vector4(9e5, 9e5, 1, 0), reef: new THREE.Vector4(21815 - isl.x, 31320 - isl.z, 19530 - isl.x, 30940 - isl.z), shade: () => items.find(it => it.isl === isl).shade, field: null, fine: true }; })) }) : null;

  if (trees && around) trees.wanting = () => around.tasks.shift()?.();      // (somebody has flown to a wood before its trees were painted: a little a frame)

  if (lampList.length) {
    const n = lampList.length, lp = new Float32Array(n * 3), lc = new Float32Array(n * 3), ll = new Float32Array(n * 3);
    lampList.forEach((l, i) => { lp.set(l.slice(0, 3), i * 3); lc.set(l.slice(3, 6), i * 3); ll.set(l.slice(6, 9), i * 3); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(lc, 3));
    g.setAttribute('aLamp', new THREE.BufferAttribute(ll, 3));
    lights = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uHazeB: shared.uHazeB, uLamps: lamps, uVeilRes: shared.uVeilRes, uCloudTex: shared.uCloudTex, uCloudLow: shared.uCloudLow, uCloudSea: shared.uCloudSea, uAlong: { value: new THREE.Vector2(field?.ax ?? 1, field?.az ?? 0) } },
      vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    }));
    lights.name = 'lamps'; lights.frustumCulled = false;
    stand.add(lights);
  }

  // boats, birds, whales, smoke, cars and beams (life.js)
  const life = off ? null : new Life({ scene: stand, shared, lamps, heightAt: (x, z) => heightAt(islands, x, z), roads: towns.flatMap(t => [...t.roads, ...drivesOf(t)]), grid: towns.flatMap(t => t.roads),
    lighthouses: lampList.length ? lighthouses.map((l, k) => { const [x, y, z] = lighthouseLamps(l.at, k)[0]; return { x, y, z }; }) : [],
    chimneys: towns.map(t => { const p = spotOf(t, STACK.u + 6, STACK.v); return { x: p.x, z: p.z, y: t.height + STACK.high, size: 6 }; }).concat(villages.flatMap(t => villageSmoke(t, (x, z) => heightAt(islands, x, z)).map(p => ({ ...p, ...STOVE })))).concat(haven ? [chimney()] : []), towns });

  // "Smoothest" draws the land from every other grid point
  let detail = 0, triangles = 0;
  const copy = { dx: 0, dz: 0, fade: 1 };
  let falls = 0;
  const setDetail = step => {
    detail = step; triangles = 0;
    for (const it of items) detailOne(it, step);
    trees?.refresh(step);
  };
  function detailOne(it, step) {
    if (it.lazy) { it.plan(); return; }
    remake(it, it.mesh, 'geometry', it.home ? step * 2 : it.parts ? step * 4 : step);
    triangles += it.mesh.geometry.index.count / 3;
    if (it.parts) it.tasks = partTasks(it);
  }
  setDetail(world.qualityName === 'smooth' ? 2 : 1);

  // Just before each frame is drawn: put every island at its copy nearest the camera. (The jet's hop across the
  // world's seam moves the camera a whole world along, and this moves the islands with it in the same frame.)
  world.onRender = (camera, time) => {
    if (game.areas?.up) { abroad(game.areas.up, camera, time); return; }      // (another country lies there: src/areas/)
    const step = world.qualityName === 'smooth' ? 2 : 1;
    if (step !== detail) setDetail(step);
    const cx = camera.position.x, cz = camera.position.z; lookFrom(camera, world.height);
    for (let k = 0; k < items.length; k++) {
      const it = items[k], c = nearestCopy(it.isl, cx, cz, copy);
      it.mesh.visible = c.fade > 0.004;
      it.mesh.position.set(cx + c.dx, 0, cz + c.dz);
      it.fade.value = c.fade;
      if (it.lazy) seeNorth(c, c.fade, camera); else if (it.home) seeHome(c, c.fade); else if (it.parts) seeGorge(c, c.fade);
    }
    const e = world.sunAtCamera;
    shared.uFill.value = 0.065 * (0.2126 * e[0] + 0.7152 * e[1] + 0.0722 * e[2]);
    shared.uPlain.value = step - 1; shared.uEase.value = (world.spare ?? 0) / 3; if (time > 1.5) for (const it of items) if (it.fade.value > 0.004 || !(it.lazy || it.isl.kind === 'gorge')) pictures.want(it.isl.name);      // (the far countries' pictures only when they can be seen)
    dayNumbers(shared.uSunDir.value, shared.uDayK.value);
    { const to = LAND_LIFT[sky] ?? 1; look.lift = !(time > look.at) || time - look.at > 1 ? to : look.lift + (to - look.lift) * Math.min(1, (time - look.at) / 6); look.at = time; }      // (a sky that turns into another takes this with it)
    shared.uTime.value = time; shared.uAmbK.value = look.amb * (1 + (look.lift - 1) * smoothstep(9000, 15000, northNear)); shared.uSunK.value = look.sun;
    if (lights) { const F = game.scenery?.base; lights.visible = lamps.value > 0.001 || !!F && Math.hypot(camera.position.x - F.x, camera.position.z - F.z) < 9000; }      // (by day only what leads in to the runway is lit)
    seeTowns(camera); seeField(camera);
    trees?.update(camera, step === 2, world.spare);
    life?.update(camera, step === 2);
    // how near the closest waterfall is, 1 at its foot and 0 from 1,500 m on, for whoever makes its sound
    let fall = 1500;
    if (gorge) for (const f of gorge.falls) fall = Math.min(fall, Math.hypot(wrap(f.x - cx), wrap(f.z - cz), Math.max(0, camera.position.y - f.top)));
    falls = (1 - fall / 1500) ** 2;
    change.step(time); hours.step(time, game.started && !change.to && !jet.studio);
    northernLight();
    if (jet.studio) { if (storm.on || storm.wet || storm.shreds?.mesh.visible) storm.rest(); }      // (it does not rain in the hangar's showroom)
    else if (storm.on) weather(camera, time); else { storm.strength = 0.45 + 0.55 * (game.rig?.feel ?? 1); storm.update(camera, time); }
  };

  // ...and the same while another country is up (src/areas/): the light, the sky's changes and the weather are the same; the land is its own
  const abroad = (land, camera, time) => {
    lookFrom(camera, world.height); const e = world.sunAtCamera; shared.uFill.value = 0.065 * (0.2126 * e[0] + 0.7152 * e[1] + 0.0722 * e[2]);
    shared.uPlain.value = world.qualityName === 'smooth' ? 1 : 0; shared.uEase.value = (world.spare ?? 0) / 3; dayNumbers(shared.uSunDir.value, shared.uDayK.value);
    shared.uTime.value = time; shared.uAmbK.value = look.amb; shared.uSunK.value = look.sun; world.chill?.(0); falls = 0;
    change.step(time); hours.step(time, game.started && !change.to && !jet.studio); northernLight(); if (!game.hid) land.relight(); land.update(camera, time);
    if (jet.studio) { if (storm.on || storm.wet || storm.shreds?.mesh.visible) storm.rest(); } else if (storm.on) weather(camera, time); else { storm.strength = 0.45 + 0.55 * (game.rig?.feel ?? 1); storm.update(camera, time); }
  };

  // ---- foul weather (storm.js): asleep under every sky but 'storm'. It is made now, with everything else, so the
  // warm-up behind the title has built its shaders before anyone flies into it
  const storm = new Storm({ scene: jet.scene, world, heightAt: (x, z) => (game.areas?.up ? game.scenery.heightAt(x, z) : heightAt(islands, x, z)), shared,
    tell: s => emit('lightning', s), thunder: distance => {
      // a stroke within 4 km cracks, one further off only rolls; either is quieter the further it has come
      if (distance < 4000) game.sound?.play?.('thunderNear', { gain: 1.15 - distance / 6500 });
      else game.sound?.play?.('thunderFar', { gain: Math.max(0.25, 1.15 - distance / 15000) });
      emit('thunder', { distance });
    } });
  // the storm's own music, for as long as someone is flying under it
  let moody = false;
  const mood = again => {
    const want = !!game.started && sky === 'storm';
    if (want === moody && !(want && again)) return;
    moody = want; game.sound?.setMood?.(want ? 'storm' : null);
  };
  // the northern lights (aurora.js) lend their colour to the snow, everything built and the aircraft under them
  let lent = 0;
  const northernLight = () => {
    const n = world.aurora?.light ?? 0; if (n === lent) return;
    lent = n; const am = atmo.ambSky, g = GLOW * n;
    shared.uAmbSky.value.set(am[0] + LIGHT[0] * g, am[1] + LIGHT[1] * g, am[2] + LIGHT[2] * g);
    jet.shared?.uAloft?.value.set(LIGHT[0], LIGHT[1], LIGHT[2]).multiplyScalar(14 * g);
  };
  let lit = 0;
  const weather = (camera, time) => {
    storm.strength = 0.45 + 0.55 * (game.rig?.feel ?? 1);   // (gentler flashes for anyone who has turned shaking and darkening down)
    storm.update(camera, time);
    const k = Math.max(storm.flash, (storm.lent ?? 0) * 0.8);      // (lent: a stroke in the ash of act 6, src/areas/fire-air.js)
    if (k > 0 || lit > 0) {                                 // a stroke close by lights the land and the jets as well
      const am = atmo.ambSky;
      shared.uAmbSky.value.set(am[0] + 0.5 * k, am[1] + 0.58 * k, am[2] + 0.7 * k);
      if (!jet.studio) jet.scene.environmentIntensity = (change.to ? shine : skies[sky].env) * (1 + 1.6 * k);
      lit = k;
    }
  };

  // solid ground: the jet skims over land the way it skims over the sea
  const ground = (x, z) => heightAt(islands, x, z);
  if (!off) flight.ground = (x, z) => Math.max(ground(x, z), overLine(x, z));      // (and he is held over the old line's viaduct)
  // the same with a height: a point inside one of the gorge's arches is under its top, as a point inside a hill is (for missiles, rounds and wrecks)
  const homeOf = d => d - 65536 * Math.round(d / 65536);
  const solid = (x, z, y) => {
    let h = haven ? Math.max(heightAt(islands, x, z), deckAt(x, z)) : heightAt(islands, x, z);      // (and the quays of the hidden harbour)
    if (y !== undefined && y < 60 && y > h) h = Math.max(h, stoneTop(x, z, y));      // (and the old line's viaduct)
    return y === undefined || y > 300 || !cleft || y < h ? h : Math.max(h, archTop(homeOf(x - cleft.isl.x), y, homeOf(z - cleft.isl.z)));
  };
  // ...but a sheer wall or an arch holds it off instead of throwing it up over the top (flight.js asks before it looks at the ground)
  // (a touch is heard and felt as a skim over the ground is, at most twice a second for as long as it is leaned on)
  let scraped = -9;
  // what stands on the ground of the islands, so many metres high: the base with its trees, the towns, the hidden harbour, the lights. Elsewhere the woods are painted on the land, and it is as bare as it is said to be
  if (!off) {
    const near = (x, z, p, r) => { const dx = homeOf(x - p.x), dz = homeOf(z - p.z); return dx * dx + dz * dz < r * r; };
    flight.stands = (x, z, g) => {
      let up = 0; const b = game.scenery?.base; if (b && near(x, z, b, 2300)) { const c = Math.cos(b.heading), s = Math.sin(b.heading), dx = homeOf(x - b.x), dz = homeOf(z - b.z), u = dx * c + dz * s, v = dz * c - dx * s; if (Math.abs(v) > 60 && u > -1520 && u < 1720 && v > -1580 && v < 680) up = 18; for (const p of b.parts) if (p.h > 0 && near(x, z, p, p.r + 12)) up = Math.max(up, p.h + 5); }
      for (const t of towns) if (near(x, z, t, 900)) up = Math.max(up, 22); if (haven && near(x, z, HARBOUR, 500)) up = 40; for (const l of lighthouses) if (near(x, z, l.at, 25)) up = 40;
      const N = game.scenery?.north; if (N) for (const p of [N.town, N.station]) if (p && near(x, z, p, 600)) up = Math.max(up, 22);
      return Math.max(up, stoneTop(x, z, g + 3) - g);
    };
  }
  if (cleft) flight.walls = f => {
    const hit = keepOut(f, cleft.isl, ground) || (!!frost && keepOut(f, frost.isl, ground, undefined, false));      // (the walls of the Sound and the icebergs too)
    if (hit && game.started && !game.combat?.player?.dead) { const now = performance.now() / 1000; if (now - scraped > 0.55) { scraped = now; game.combat?.emit?.('skim', Math.round(f.speed * 0.1), 'land'); } }
    return hit;
  };

  // ---- skies. 'dusk' is the sky everything was built under a moment ago, kept exactly; the others are worked
  // out the first time they are asked for (a fraction of a second) and kept, so going back to one is instant.
  const skies = { dusk: duskFrom(atmo), ...SKIES }, duskFirst = skies.dusk.cloud;
  const shadeFor = new Map([['dusk', shades]]), envFor = new Map([['dusk', jet.scene.environment]]);
  atmo.keep('dusk');
  lamps.value = skyLamps(skies.dusk.lamps);
  // each sky's own clouds: a weather map made the first time the sky is wanted, then kept
  const duskClouds = world.weather ? { cov: world.weather.cov, top: world.weather.top, N: world.weather.N, data: world.weather.texture?.image?.data } : null;
  const cloudsFor = new Map([['dusk', duskClouds]]);
  const cloudsOf = name => {
    let m = cloudsFor.get(name);
    if (!m && duskClouds) cloudsFor.set(name, m = leanMap(makeSkyClouds(skies[name].cloud, duskClouds, { data: world.noise.image.data, N: world.noise.image.width })));      // (its tables of cover and height are let go: textures.js)
    return m;
  };
  // A country's own skies over the ones there are (areas/desert-sky.js: { noon: { ... }, ... }): what a sky's name stands for while that country is up; null: home's again. What was worked out for the
  // old ones is let go, and the sky that is up is laid anew. Behind the briefing: it is a fifth of a second
  const plainSkies = { ...skies }; let overSky = null, oldSky = false, skyDue = false; const away = () => !!(game.areas?.up || overSky);
  const skiesOver = (over = null) => {
    if (over === overSky) return; if (over) tintSkies(null); if (world.aurora) world.aurora.away = !!over; const were = overSky ?? {}; overSky = over; if (change.to) change.stop();
    // (every step toward what these names stood for a moment ago is dropped, the ones put aside for after a flight too: a country's own sky is gone when the country goes, and a step that came later asked for the clouds of nothing. Round 41)
    const gone = new Set([...Object.keys(were), ...Object.keys(over ?? {})]); for (const l of [jobs, aside]) for (let i = l.length - 1; i >= 0; i--) if (gone.has(l[i].sky)) l.splice(i, 1);
    for (const n of gone) {
      const p = plainSkies[n], o = over?.[n]; if (o) skies[n] = { ...(p ?? plainSkies.noon), ...o }; else if (p) skies[n] = p; else delete skies[n];
      const c = cloudsFor.get(n); cloudsFor.delete(n); if (c && c !== duskClouds) setTimeout(() => c.texture?.dispose?.(), 200); if (n === 'dusk' && !o) cloudsFor.set('dusk', duskClouds);
      const e = envFor.get(n); envFor.delete(n); if (e?.userData?.free) setTimeout(() => { if (e !== jet.scene.environment && e !== jet.skyEnv && e !== jet.studioEnv) e.userData.free(); }, 200);
      atmo.kept.delete(n); asked.delete(n);      // (the shadows on the home islands stay: under a country's sky none are ever worked out for them)
    }
    if (!skies[sky]) sky = 'noon';
    // (behind a briefing nobody sees the sky that is up: the one he will fly under is got ready in steps, and the other laid only if he goes back. All of it at once was a third of a second of the briefing, and as much again as he pressed Launch)
    const b = !game.started && game.hid ? game.missions?.briefed?.sky : null; if (b && skies[b]) { oldSky = true; prepareSky(b); } else setSky(sky, true, true);
  };
  // A mission's own light over home's skies (`light` in its data, { dawn: { el: 2, ... }, ... }: the ten of the north are ten different hours): what such a sky's name stands for while that mission is read about and flown.
  // Worked out behind the briefing, in steps, as any sky is; and home's own again a while after he has left it (not at once: Restart comes in the same breath)
  let tinted = null, tintEnds = 0; const place = p => `${p?.el} ${p?.az}`;
  const tintSkies = m => {
    const want = away() ? null : m?.light ?? null; tintEnds = 0; if (want === tinted) return; const were = tinted ?? {}; tinted = want; if (change.to) change.stop();
    for (const n of new Set([...Object.keys(were), ...Object.keys(want ?? {})])) {
      const p = plainSkies[n], old = skies[n]; if (!p || !old) continue;      // (a country's own sky, which home has not: its light is that country's)
      const now = skies[n] = want?.[n] ? { ...p, ...want[n] } : p, l = lateOf(n, now), k = keyOf(n); if (l) late[n] = l;
      if (old.cloud !== now.cloud) { const c = cloudsFor.get(n); cloudsFor.delete(n); if (c && c !== duskClouds) setTimeout(() => c.texture?.dispose?.(), 200); if (now.cloud === duskFirst) cloudsFor.set(n, duskClouds); }
      const e = envFor.get(n); envFor.delete(n); if (e?.userData?.free) setTimeout(() => { if (e !== jet.scene.environment && e !== jet.skyEnv && e !== jet.studioEnv) e.userData.free(); }, 200);
      if (place(old) !== place(now)) { shadeFor.delete(n); shadeFor.delete(k); if (between.name === n) between.name = null; if (laid === n) laid = 'nothing since another hour'; }
      for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].sky === n) jobs.splice(i, 1);      // (steps toward what it stood for a moment ago)
      for (const q of [n, k]) { atmo.kept.delete(q); asked.delete(q); }
      if (n === sky) { if (game.started) oldSky = true; else { oldSky = !!game.hid; skyDue = !game.hid; } }
    }
    storm.nightSnow = want?.night?.snows ?? 0; storm.greySnow = want?.overcast?.snows ?? 0.30;          // (snow by night: how far it closes the air in)
    if (world.aurora) { const q = want?.night; world.aurora.strong = q?.lights ?? 1; world.aurora.red = q?.red ?? 0; }
    if (m?.sky) prepareSky(m.sky); else prepareSky(sky);
  };
  on('end', () => { if (tinted) tintEnds = 150; });
  on('area:change', () => skiesOver(game.areas?.up?.A?.sky ?? null)); on('area:going', A => { if (game.hid && !game.started) skiesOver(A?.sky ?? null); });      // (sent for behind a briefing: its skies first, so that the one of the mission is there when it is)
  // the hills' shadows under a sky, an island at a time (so they can be worked out ahead, a little each frame)
  const shadesOf = (name, only, p = skies[name]) => {
    let sh = shadeFor.get(name);
    if (!sh) shadeFor.set(name, sh = new Array(islands.length).fill(null));
    const az = p.az * Math.PI / 180, tanEl = Math.tan(p.el * Math.PI / 180);
    for (let k = 0; k < islands.length; k++) {
      if (!sh[k] && (only === k || (only == null && !items[k]?.lazy))) sh[k] = shadeIsland(islands[k], Math.sin(az), -Math.cos(az), tanEl);
    }
    return sh;
  };
  // ...and of one island in lengths, for work done ahead: the great ones were 20 to 40 ms of one frame, behind the title and in the first seconds of a briefing
  const shadeSteps = (name, k, p = skies[name]) => {
    const isl = islands[k], n1 = isl.n + 1, many = Math.min(16, Math.max(1, Math.round(n1 * n1 / (isl.n > 200 ? 4 : 1) / 2500))), rows = Math.ceil(n1 / many / 2) * 2, az = p.az * Math.PI / 180, tanEl = Math.tan(p.el * Math.PI / 180); let into = null;
    return Array.from({ length: many }, (_, q) => () => {
      let sh = shadeFor.get(name); if (!sh) shadeFor.set(name, sh = new Array(islands.length).fill(null)); if (sh[k]) return;      // (it was wanted at once meanwhile)
      into = shadeIsland(isl, Math.sin(az), -Math.cos(az), tanEl, q * rows, q < many - 1 ? (q + 1) * rows : 1e9, into); if (q === many - 1) sh[k] = into;
    });
  };
  let sky = 'dusk', skyMs = 0, shine = 1;
  let shading = 0;
  // (as the weather turns in flight: a piece a frame, where all at once it was a frame of 12 ms)
  const shadeSoon = name => {
    if (away()) { stale = true; return; }
    const sh = shadesOf(name), mine = ++shading, go = f => jobs.push(() => { if (mine === shading) f(); });
    for (let k = 0; k < items.length; k++) if (!items[k].lazy) items[k].shade = sh[k];
    if (items.length) go(() => setDetail(detail));
    go(() => shadeBuilt(sh)); for (const t of [...towns, ...crags]) go(() => shadeTowns(sh, t)); go(() => shadeClose(sh[islands.indexOf(big)], true));
  };
  // A mission's sky is laid out behind its briefing, where nothing of the world is seen (game.hid): the shadows on every island, town and house a piece a frame, and what the aircraft mirror under it.
  // All at once, as the picture cut to the flight, they were its longest frame. Back at the menu the sky that is up is laid again, the same way.
  let laid = null, laying = null, laidField = false, owed = 0;                         // the sky whose shadows lie on the land in place of those of the sky that is up; whose are being laid
  // While another country is up (src/areas/) nothing of all that is laid on the home islands: `stale` says that it is owed them, and they have it as they come back. The country's own shadows are laid behind the briefing the same way
  let stale = false, readied = null; const halfAsked = new Set(), homeAgain = () => { for (const n of halfAsked) asked.delete(n); halfAsked.clear(); if (!shadeFor.get(sky)) shadeFor.set(sky, new Array(islands.length).fill(null)); if (!stale) return; stale = false; shading++; laying = null; laid = 'nothing since another country'; owed = 1; }, sunOf = new THREE.Vector3();
  const layAbroad = L => {
    const b = (game.missions?.briefed ?? game.menus?.picking)?.sky, to = !game.started && game.hid && b && skies[b] ? b : sky, S = to === sky ? null : atmo.kept.get(to); if (to !== sky && !S) return;
    if (!game.started) L.relight?.(game.hid ? 4 : 2, S ? sunOf.set(Math.sin(S.az) * Math.cos(S.el), Math.sin(S.el), -Math.cos(S.az) * Math.cos(S.el)) : atmo.sunDir);
    if (to === sky) { readied = null; return; } if (readied === to || change.to || jobs.some(j => j.sky === to)) return; readied = to;
    push(to, () => { const m = cloudsFor.get(to); if (m) { rainPlaces(m); ceilingOf(m); } }, () => { if (game.hid && !jet.studio) { freeMirrors(to); mirrorOf(to); } });
  };
  const layAhead = () => {
    if (tinted && !game.started) { const b = game.missions?.briefed; if (b?.light === tinted) tintEnds = 0; else if (!tintEnds) tintEnds = 60; else if (--tintEnds === 0) tintSkies(null); }
    if (skyDue && !game.started && atmo.kept.has(home) && cloudsFor.get(home)) { skyDue = false; setSky(home, true, true); }
    if (oldSky && !change.to && (!game.hid || game.started)) setSky(sky, true, true);
    if (away()) { if (game.areas.up) layAbroad(game.areas.up); else if (!game.hid || game.started) skiesOver(null); return; }      // (its skies are here already and it is still on the way: if he turns back meanwhile, home has its own again)
    const b = (game.missions?.briefed ?? game.menus?.picking)?.sky, to = !game.started && game.hid && b && b !== sky && skies[b] ? b : sky;
    if (to === sky && !laid && !laying) return;           // (as nearly always)
    if (owed) { if (--owed) return; if (!game.hid && !game.started) { shadeLand(sky); return; } }      // (a flight has just ended under another sky: is the world still to be seen, once its page is up?)
    if (game.started) { shadeLand(sky); return; }         // (off into another sky than the one that was read about: at once)
    if (to === (laying ?? laid) || change.to || jobs.some(j => j.sky === to)) return;      // (its shadows themselves are still being worked out)
    const sh = shadesOf(to), mine = ++shading, step = detail, owing = [], go = f => jobs.push(() => { if (mine === shading) f(); }); laying = to;
    items.forEach((it, k) => { if (!it.lazy) go(() => { const n = triangles; it.shade = sh[k]; detailOne(it, step); triangles = n; }); });
    if (frost && !frost.isl.grow) for (const f of shadeSteps(to, items.indexOf(frost))) go(f);      // (the north lies within reach of nearly every start: its shadows were sixteen pieces, the dearest thing in each of the flight's first sixteen frames)
    go(() => { const m = cloudsFor.get(to); if (m) { rainPlaces(m); ceilingOf(m); } });      // (where rain falls under it and how high its clouds stand: half of the press on Launch)
    go(() => trees?.refresh(step)); go(() => shadeBuilt(sh)); for (const t of bearers) go(() => shadeTowns(sh, t)); owing.push(() => trees?.fresh?.(), capsLook);      // (the trees' ground pictures under that sky, and where cloud hangs on the hills: drained below)
    // (what lies on the ground beside houses, sheds and parked aircraft asks where the sun stands: where it will. Those lists are worked through here, for nobody draws the world now)
    const S = atmo.kept.get(to), d = to === sky || !S ? atmo.sunDir : new THREE.Vector3(Math.sin(S.az) * Math.cos(S.el), Math.sin(S.el), -Math.cos(S.az) * Math.cos(S.el));
    const drain = more => { const f = () => { if (mine === shading && more()) jobs.unshift(f); }; jobs.push(f); };
    for (const f of owing) drain(f);
    for (const t of towns) { go(() => t.mesh?.moved?.(d)); drain(() => { const q = t.mesh?.dark; q?.shift()?.(); return q?.length > 0; }); }
    for (const f of shadeClose(sh[islands.indexOf(big)], true, d, true)) go(f); drain(() => { close?.yard.shift()?.(); return close?.yard.length > 0; });
    if (to !== sky) go(() => { if (game.hid && !jet.studio) { freeMirrors(to); mirrorOf(to); } });
    if (skies[to].stars > 0.3) go(() => world.aurora?._ready?.());      // (the northern lights' shader is ordered now, not in the flight's first frame)
    const whole = !!close?.ready;
    go(() => { laid = to === sky ? null : to; laying = null; laidField = whole; });
  };
  const shadeLand = name => {                             // the shadows the hills throw with the sun where that sky has it
    if (away()) { stale = true; shading++; laid = laying = null; return; }
    const sh = shadesOf(name); shading++; const there = laid === name && !laying; laid = laying = null;
    if (there) { for (const it of items) if (it.lazy) it.plan(); if (laidField !== !!close?.ready) shadeClose(sh[islands.indexOf(big)]); for (const t of towns) t.mesh?.moved?.(); return; }      // (laid behind the briefing: only what has been built since)
    for (let k = 0; k < items.length; k++) if (!items[k].lazy) items[k].shade = sh[k];      // (the north sees to its own: its plan)
    if (items.length) setDetail(detail);
    shadeBuilt(sh); shadeTowns(sh); shadeClose(sh[islands.indexOf(big)]);
  };
  const lowOf = name => 1400 + (skies[name].cloud?.lift ?? 0), wake = name => storm.set(name === 'storm' || !!skies[name].wall, overSky ? null : cloudsOf(name), lowOf(name), [atmo.ambSky[0] * 1.5, atmo.ambSky[1] * 1.5, atmo.ambSky[2] * 1.5], overSky ? { snows: skies[name].snows } : { night: name === 'night', grey: name === 'overcast', lamps: skies[name].lamps, wall: skies[name].wall });
  const setSky = (name, again, later) => {      // (`later`: the shadows on the land can follow a piece a frame, if a page lies over the world by the next one: layAhead)
    hourly = null;
    const p = skies[name];
    if (!p) return false;
    if (change.to) { change.stop(); again = true; }       // (a slow change under way is dropped)
    if (name === sky && !again && !oldSky && !skyDue) return true; oldSky = false; if (name === home) skyDue = false;
    const t = performance.now();
    atmo.use(name, p);                                    // the sky's colours, the sun or moon, the ambient light
    world.dusty = p.air ?? 1; world.applyAtmosphere(p);                             // sea, clouds, the disc, stars, the high cloud sheet
    if (world.setClouds) world.setClouds(cloudsOf(name), p.cloud);    // and the clouds themselves
    lamps.value = skyLamps(p.lamps);
    // the land: its light, and the shadows the hills throw with the sun where it now stands
    const lo = atmo.sunIrradiance(0.03), hi = atmo.sunIrradiance(1.4), am = atmo.ambSky;
    shared.uSunLow.value.set(lo[0], lo[1], lo[2]); shared.uSunHigh.value.set(hi[0], hi[1], hi[2]);
    shared.uAmbSky.value.set(am[0], am[1], am[2]);
    look.amb = p.landAmb; look.sun = p.landSun; look.at = undefined;      // (a new sky at once: its lift too)
    if (later && !away()) { laid = laid && laid !== name ? laid : `${sky} as it was`; laying = null; owed = 2; shading++; } else shadeLand(name);
    // the jets: what their paint and canopies reflect
    let env = envFor.get(name);
    if (!env && jet.skyChanged) envFor.set(name, env = jet.skyChanged(undefined, name));
    if (env) jet.scene.environment = jet.skyEnv = env;
    jet.scene.environmentIntensity = p.env;
    melt.end();                                           // (the blend of two reflections a slow change was using)
    freeMirrors(name);
    shared.uCloudLow.value = shared.uShadeLow.value = lowOf(name); wake(name);
    if (overSky && (name === 'storm' || p.rains)) storm.set(true, cloudsOf(name), lowOf(name), [atmo.ambSky[0] * 1.5, atmo.ambSky[1] * 1.5, atmo.ambSky[2] * 1.5], { lamps: p.lamps, warm: p.warm, calm: p.calm, snows: p.snows });      // (it rains over other countries too: the delta)
    lit = 0; if (!storm.on) world.setFlash?.(0, 0, 0, 0);
    const was = sky;
    sky = name; skyMs = Math.round(performance.now() - t);
    hours.sky(name); if (game.started && hours.spent.get(name) > 2) hours.to(hours.spent.get(name));      // (back from photo mode: the hour it was)
    mood();
    if (was !== name) emit('sky:change', name);
    return true;
  };
  // Work a sky out ahead of time, a little each frame, without changing to it: its clouds, the hills' shadows and
  // its table of colours. Ask when a briefing opens and the flight starts without a pause. True if the name is known.
  const jobs = [], asked = new Set(['dusk']);
  // (whoever presses Fly while the other skies are still being worked out does not fly through that work: what this flight has no use for is put aside until it is over, or paused. SMOOTH)
  const aside = []; let held = false;
  const need = n => n === undefined || n === sky || n === home || turnsTo.has(n), push = (n, ...f) => { for (const j of f) { j.sky = n; jobs.push(j); } };
  const hold = on => { held = on; if (!on) { jobs.push(...aside.splice(0)); return; } for (const j of jobs.splice(0)) (need(j.sky) ? jobs : aside).push(j); };
  // `mirrors`: what the aircraft reflect under it too (4 MB, and one longer frame): for a sky the weather is sure to turn to in this flight.
  const prepareSky = (name, mirrors) => {
    if (!skies[name]) return false;
    if (mirrors) turnsTo.add(name);
    if (aside.length) for (const j of aside.splice(0)) (j.sky === name ? jobs : aside).push(j);          // (it is wanted after all)
    if (away()) halfAsked.add(name);              // (without the shadows of the home islands: those are asked for once they are back)
    if (asked.has(name)) { if (mirrors) push(name, () => mirrorOf(name)); prepareLate(name); return true; }
    asked.add(name);
    let slices = null;                                    // (its clouds, a slice a frame: in one go they were a tenth of a second)
    const slice = () => {
      if (cloudsFor.get(name) || !duskClouds) return;
      const r = (slices ??= cloudSteps(skies[name].cloud, duskClouds, { data: world.noise.image.data, N: world.noise.image.width })).next();
      if (r.done) cloudsFor.set(name, r.value === duskClouds ? r.value : leanMap(r.value)); else jobs.unshift(slice);
    };
    push(name, slice);
    if (!away()) for (let k = 0; k < islands.length; k++) if (!items[k].lazy || northNear < COMING) push(name, ...shadeSteps(name, k));
    push(name, ...atmo.pieces(name, skies[name]));
    if (mirrors) push(name, () => mirrorOf(name));
    prepareLate(name);
    return true;
  };
  // and its later hour (sky-hours.js: time passes in a long flight): the shadows and the colours at the far end of it
  const late = {}, prepareLate = name => {
    const key = keyOf(name); if (!late[name] || asked.has(key)) return;
    asked.add(key);
    if (!away()) for (let k = 0; k < islands.length; k++) if (!items[k].lazy) push(name, ...shadeSteps(key, k, late[name]));
    push(name, ...atmo.pieces(key, late[name]));
  };
  for (const name in skies) { const l = lateOf(name, skies[name]); if (l) late[name] = l; }
  // (where cloud hangs on each island's hills, sky-caps.js: all of it was looked for in the first frame of the first flight near one)
  const bare = () => { const C = storm.caps; return C?._look && C.found && (game.scenery?.islands ?? islands).find(s => (s.peak ?? 0) > 220 && s.kind !== 'north' && !s.place && !C.found.has(s)); }, capsLook = () => { const isl = bare(); if (isl) storm.caps._look(isl, 4); return !!isl; };
  const capsAhead = () => { const C = storm.caps, isl = bare(); const small = crags.find(r => r.small && !r.built && r.build); if (isl && (!small || idle % 2)) C._look(isl, 3); else small?.work(2.5); };      // (and the villages, the harbour and the viaduct, a little in every other frame: built whole as he came near, or in the first frame of who begins on the ship, they were 4 to 30 ms of it)
  let idle = 0;
  on('frame', () => { const fly = !!game.started && !game.paused; if (fly !== held) hold(fly); layAhead(); turnOn(); if (jobs.length) { const t0 = performance.now(); do jobs.shift()(); while (jobs.length && performance.now() - t0 < (game.started ? 2 : game.areas?.hurry ? 14 : 2.5)); } else if (!game.started) { if (++idle > 90 && close) (close.ready ? around.tasks : close.tasks).shift()?.(); if (idle === 400) prepareLate(home); if (idle > 400) capsAhead(); } });      // (the title screen has time for it)
  // the slow way from one sky to another, for weather that turns in the middle of a flight (sky-change.js)
  // What the jets mirror under the sky that is coming is made as the change begins, in a frame of its own; a sky's are kept.
  const melt = new EnvMelt(world.renderer); on('ahead', () => melt.ready());
  // A picture of the surroundings is 3 MB, and one was kept for every sky ever seen. Only those that may be wanted at any moment are
  // now: the home sky's, the one that is up (`name`), and those the weather is to turn to in this flight. Another is made afresh, in the
  // same frame as the rest of its sky, under the fade.
  const turnsTo = new Set();
  const freeMirrors = name => {
    for (const [n, env] of envFor) {
      if (n === name || n === home || turnsTo.has(n) || n === change.from || n === change.to || !env?.userData?.free || env === jet.scene.environment || env === jet.skyEnv || env === jet.studioEnv) continue;
      envFor.delete(n); env.userData.free();
    }
  };
  const mirrorOf = name => {
    if (envFor.get(name) || !jet.skyChanged || change.k > 0) return;
    const now = sky, had = jet.scene.environment;
    atmo.use(name, skies[name]); envFor.set(name, jet.skyChanged(skies[name].water, name)); atmo.use(now, skies[now]); if (had) jet.scene.environment = had;
    hours.again();
  };
  // The hills' shadows on one thing (an island, everything built, a town), k of the way to the sky's later hour
  const between = { name: null, sh: [] }, bearers = [...towns, ...crags, ...(around ? [around] : [])];
  // (`slowly`: a part at a time as the hour turns, a millisecond of it a frame; a part was one frame of 7 to 13 ms the first time round)
  const turnOn = () => { if (hourly && some(hourly, 0.7)) hourly = null; };
  const shadePart = (i, name, k, slowly) => { if (game.areas?.up) return; if (hourly) { whole(hourly); hourly = null; } const it = partSteps(i, name, k); if (slowly) hourly = it; else whole(it); };
  const partSteps = function* (i, name, k) {
    const a = shadesOf(name), b = shadesOf(keyOf(name), null, late[name]);
    if (between.name !== name) { const sh = []; for (const s of a) { sh.push(s && { lit: s.lit.slice(), open: s.open, edge: s.edge.slice() }); yield; } between.name = name; between.sh = sh; }
    if (items[i]?.lazy) return;                             // (the north's are made when one comes near, for the hour it is then, and stay: in ten minutes at most 9 points in 100 of it change, dusk's 2)
    if (i < items.length) {
      const it = items[i], m = between.sh[i].lit, p = a[i].lit, q = b[i].lit;
      for (let v = 0; v < m.length; v++) { m[v] = p[v] + (q[v] - p[v]) * k + 0.5; if (v % 8000 === 7999) yield; }
      { const e = between.sh[i].edge, p = a[i].edge, q = b[i].edge; for (let v = 0; v < e.length; v++) { e[v] = p[v] + (q[v] - p[v]) * k + 0.5; if (v % 8000 === 7999) yield; } }
      it.shade = between.sh[i];
      if (it.mesh.geometry.attributes.aShade) yield* reshadeSteps(it.mesh.geometry, it.shade);
      if (it.parts?.every(q => q.bare)) it.soft = partTasks(it);      // (the gorge's parts one a frame, when somebody is near: see seeGorge)
      for (const h of trees?.homes ?? []) if (h.isl === it.isl) h.stale = true;
    } else if (i === items.length) { shadeBuilt(between.sh); yield; shadeClose(between.sh[islands.indexOf(big)], true); }
    else { const t = bearers[i - items.length - 1]; yield* thingSteps(t, between.sh); t.mesh?.moved?.(); }
  };
  const light = p => {                                    // the land's light, the lamps and how strongly the aircraft mirror the sky, from a mixed preset
    lamps.value = skyLamps(p.lamps); storm.lamps = p.lamps; storm.tint(atmo.ambSky);
    const lo = atmo.sunIrradiance(0.03), hi = atmo.sunIrradiance(1.4), am = atmo.ambSky;
    shared.uSunLow.value.set(lo[0], lo[1], lo[2]); shared.uSunHigh.value.set(hi[0], hi[1], hi[2]); shared.uAmbSky.value.set(am[0], am[1], am[2]);
    look.amb = p.landAmb; look.sun = p.landSun; shine = p.env;
    if (!jet.studio) jet.scene.environmentIntensity = p.env;
  };
  const hours = new Hours({ atmo, world, skies, late, light, shade: shadePart, parts: items.length + 1 + bearers.length,
    ready: name => !!late[name] && atmo.kept.has(keyOf(name)) && (game.areas?.up || !!shadeFor.get(keyOf(name))?.every((s, k) => s || items[k]?.lazy)) });
  hours.sky(sky);
  const change = makeSkyChange({ atmo, world, skies, storm, setSky, hour: () => hours.here(), prepareSky: name => prepareSky(name, true), now: () => sky, busy: () => jobs.length > 0,
    clouds: cloudsOf, shade: shadeSoon, weather: wake, turned: name => { hours.spent.delete(name); if (sky !== name) { sky = name; mood(); emit('sky:change', name); } },
    mirror: (from, to, k) => {
      if (jet.studio) return;
      if (!melt.rt && !(envFor.get(from) && envFor.get(to) && melt.begin(envFor.get(from), envFor.get(to)))) return;
      const t = melt.step(k); if (t) jet.scene.environment = t;
    },
    light: (p, k) => {
      light(p);
      if (!change.front) return;
      // (two layers at two heights, sky-change.js: what stands on the ground looks through the lower one, and a storm's rain falls from the storm's own)
      const a = lowOf(change.from), b = lowOf(change.to), low = shared.uShadeLow.value = a + (b - a) * k, two = !!world.meet?.split;
      shared.uCloudLow.value = two ? Math.min(a, b) : low; storm.low = storm.uLow.value = !two ? low : change.from === 'storm' ? a : b;
    } });
  const flown = new THREE.Vector3(), turning = { from: '', to: '', k: 0, lamps: 0 };
  const changeSky = (name, seconds) => {
    const f = game.flight, at = f?.pos ? flown.set(0, 0, -1).applyQuaternion(f.quat ?? new THREE.Quaternion()) : null, l = at && Math.hypot(at.x, at.z);
    return change.start(name, seconds, at && { x: f.pos.x, z: f.pos.z, fx: l > 0.1 ? at.x / l : 0, fz: l > 0.1 ? at.z / l : 0 });
  };

  on('mission:brief', m => prepareSky(m?.sky));           // (if the missions part says when a briefing opens)

  // every flight starts from the home sky unless a mission asks for another: back to it when flying ends.
  // The home sky is the player's own choice for free flight and the title screen, kept on the device.
  const asHome = name => (skies[name] ? name : null);
  let home = asHome(params?.get('sky')) ?? asHome(game.store?.get?.(HOME_KEY, 'dusk')) ?? 'dusk';
  const setHomeSky = name => {
    if (!skies[name]) return false;
    home = name;
    game.store?.set?.(HOME_KEY, name);
    if (!game.started || game.mode === 'free') { if (home !== sky) skyFade(); setSky(home); }     // on the title screen and in free flight it shows at once
    else prepareSky(home);                                // a mission keeps its own sky; this one is ready for afterwards
    emit('sky:home', name);
    return true;
  };
  // (over another country the home sky is one of its own that nobody has asked for yet: got ready in steps, and up when it is there. All at once it was a quarter of a second of every Restart, for a sky that was gone again in the same breath)
  on('end', () => { turnsTo.clear(); if (away() && home !== sky) { skyDue = true; prepareSky(home); } else setSky(home, hours.begin(), true); freeMirrors(sky); mood(); if (north?.stands === false) north.standIns(true); });
  on('begin', o => { if (skyDue) { skyDue = false; if (o?.mode !== 'mission') setSky(home); } if (hours.begin()) setSky(sky, true); prepareLate(sky); mood(true); });

  // the base on the largest island (missions send bombers at it): where it is, and everything that stands there
  const base = spot ? { x: spot.x, y: spot.height, z: spot.z, height: spot.height, heading: spot.heading, island: big.name,
    length: FIELD.runL * 2, parts: field.parts } : null;

  game.scenery = {
    // x, z: the middle; radius: half the square it sits in (sea included); land: how far the land itself reaches
    islands: islands.map(s => ({ name: s.name, kind: s.kind, x: s.x, z: s.z, radius: s.radius, n: s.n, land: s.land ?? landReach(s), peak: s.peak })),
    ships: [], pictures,                                  // none yet; what the land's shader reads of each island (land-worn.js), for the tools
    heightAt: solid,                                      // metres of ground above the sea at (x, z); 0 over water. With a height as well, (x, z, y), an arch counts for what is inside it
    // is there land, or an arch, in the way between two points?
    landBetween: (p, q) => landBetween(islands, p, q) || (!!cleft && archBetween(homeOf(p.x - cleft.isl.x), p.y, homeOf(p.z - cleft.isl.z), q.x - p.x, q.y - p.y, q.z - p.z)),
    stoneAt: (x, y, z) => stoneTop(x, z, y) > y,          // inside the masonry of the old line's viaduct? (missiles ask, as they ask for the gorge's arches)
    archNear: (x, z) => (cleft ? archNear(homeOf(x - cleft.isl.x), homeOf(z - cleft.isl.z)) : 0),      // how high an arch within 700 m stands, for whoever flies by the ground ahead; 0 if none
    get falls() { return falls; },                        // how near the camera is to a waterfall, 0 to 1
    setWeather(name) { return setSky(name); },            // (the weather comes with the sky)
    setSky(name) { if (skies[name] && name !== sky && game.photo?.on) skyFade(); return setSky(name); },      // 'dusk' | 'dawn' | 'mist' | 'noon' | 'overcast' | 'night' | 'storm' | 'rainbow'; false if unknown
    changeSky,                                            // (name, seconds): the weather turns: that sky, over so many seconds (16; 30 to 60 is weather one can watch come), without a jump
    // while it turns: { from, to, k (how far the light has gone over, 0 to 1), lamps }; otherwise null
    get turning() { if (!change.to || !change.k) return null; turning.from = change.from; turning.to = change.to; turning.k = change.light; turning.lamps = storm.lamps; return turning; },
    hours,                                                // time that passes (sky-hours.js): hours.k 0 to 1; hours.to(seconds) as if so long had been flown (staged pictures)
    change,                                               // (sky-change.js itself, for the tests and staged pictures)
    get front() { return change.front; },                 // the line the new weather comes in along (sky-front.js), or null
    get sky() { return sky; },
    light: tintSkies,                                     // (a mission, or null): the hour it is flown in, where it has one of its own (`light`)
    setHomeSky,                                           // the sky for free flight and the title screen; kept on the device
    get homeSky() { return home; },
    prepareSky,                                           // work a sky out ahead (when a briefing opens), a little each frame
    get preparing() { return jobs.length; },
    skies: Object.keys(skies),
    gust: storm.gust,                                     // the storm's wind: k 0 (none) to 1, and the way it pushes, x and z (a unit vector)
    get rain() { return storm.rain; },                    // how hard it is raining on the jet, 0 to 1
    get snow() { return storm.snow; },                    // how hard it is snowing on the jet, 0 to 1 (over the cold north, under an overcast or a storm)
    get wet() { return storm.wet; },                      // how wet its glass is: rain, or the inside of a cloud
    storm,
    get skyMs() { return skyMs; },                        // how long the last change of sky took
    around,
    base,                                                 // { x, y, z, height, heading, island, length, parts: [{ kind, x, y, z, h, r }] } or null
    lighthouses: lighthouses.map(l => ({ island: l.isl.name, x: l.at.x, y: l.at.height, z: l.at.z })),
    lamps: lampList.length,
    // the hidden harbour under Cleftmoor (harbour.js): where it is, and its own few lamps, which go out with its power house: power(false), power(true)
    harbour: haven ? { x: HARBOUR.x, z: HARBOUR.z, deckAt, power(on) {
      crags.find(c => c.power)?.power(on);          // (by what it can do, not by its place in the list: the viaduct was put behind it, and the night raid broke)
      const a = lights?.geometry.attributes.aCol; if (!a) return;
      lampList.forEach((l, i) => { if (Math.abs(l[0] - HARBOUR.x) < 2600 && Math.abs(l[2] - HARBOUR.z) < 2600) a.setXYZ(i, on ? l[3] : 0, on ? l[4] : 0, on ? l[5] : 0); }); a.needsUpdate = true;
    } } : null,
    // the harbour towns: { name, island, x, z (the middle of the waterfront), y, inland (the way inland, radians) }
    towns: towns.map(t => ({ name: t.name, island: t.island, x: t.x, z: t.z, y: t.height, inland: t.inland })),
    trees, life,
    fieldSoon, get fieldShort() { return !!close && (!close.ready || close.crew.tasks.length > 0 || around.tasks.length > 0); },      // (whether any of it is still to be made)
    finishTowns: near => { for (const t of towns) t.mesh.finish(near); for (let k = 0; k < 400 && trees?.wanting; k++) trees.wanting(); },      // (all of them at once, for pictures and tests)
    // the gorge on Cleftmoor: a list of points down its middle, sea to sea: { x, z, width (of the water), floor (its height), heading };
    // with .arms (the same lists), .arches { x, z, top, under, gap, heading } and .falls (gorge.js, publish). Null without islands
    gorge,
    // the cold north (north.js, publishNorth): { name, x, z, sound (the fjord's middle line, in the gorge's form), mouth, head, glacier, town, station, ledges, bergs }
    north,
    look,
    get triangles() { return triangles; },
    buildMs: Math.round(performance.now() - t0),
  };
  installPlaces();                                         // the name of a place as one gets there
  const lampMesh = list => {                                // lamps of a country's own, in the same points as home's
    const n = list.length, put = o => { const a = new Float32Array(n * 3); list.forEach((l, i) => a.set(l.slice(o, o + 3), i * 3)); return new THREE.BufferAttribute(a, 3); }, g = new THREE.BufferGeometry();
    g.setAttribute('position', put(0)); g.setAttribute('aCol', put(3)); g.setAttribute('aLamp', put(6)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: lights.material.uniforms, vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); m.name = 'lamps abroad'; m.frustumCulled = false; return m;
  };
  if (!off) bringAreas({ stand, homeAgain, leaves: around?.uPics, scene: jet.scene, renderer: world.renderer, camera: game.camera, world, shared, lamps, builtLook, builder, pictures, lampMesh, sun: () => atmo.sunDir, sky: () => sky });
  emit('scenery:ready');
  if (home !== 'dusk') setSky(home);                      // ?sky=night in the page address, for looking at one
}
