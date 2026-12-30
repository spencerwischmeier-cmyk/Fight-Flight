// The jet: paint, materials, afterburners, wingtip trails, and how cloud and sunlight fall on it.
import * as THREE from 'three';
import { Pass, makeNoise2D, sendRenewed } from './textures.js';
import { CLOUD_FIELD } from './shaders.js';
import { EYE } from './jet-shape.js';
import { Cockpit } from './cockpit.js';
import { lightSeat } from './cockpit-look.js';
import { buildAircraft, anchorNow, turnNow, poseOf, steerFlame, shapeHere, wantShape } from './aircraft/index.js';
import { buildMissileShape } from './enemy-shapes.js';
import { game, emit, on } from './game.js';
import { SKIES } from './sky.js';
import { Hurt, hurtSpots, HURT_PARS, HURT, HURT_ROUGH, HURT_METAL } from './jet-hurt.js';
import { Worn, coldAt, WORN_PARS, WORN_LEAN, WORN } from './jet-worn.js';
import { Tally } from './jet-tally.js';
import { gunPlan, gearPlan } from './jet-mount.js';
import { sidePlan } from './paint-marks.js';
import { PAINTS } from './paint.js';
import { coatFor } from './paint-coats.js';
import { SkinGlow, GLOW_PARS, GLOW } from './skin-glow.js';
import { SHEET, finishSkin, paintJet, paintCanopy, paintNozzle, runSteps } from './jet-paint.js';
import { Painter } from './painter.js';
import { gradeFor, overSnow, overGround } from './grade.js';
import { Moment } from './moment.js';
import { GroundShade } from './ground-shade.js';
import { Glory, Trace } from './glory.js';
import { gradeBetween } from './sky-grade.js';
import { makePlume, dressPlume, setPlume, Burner, engineOf } from './plume.js';
import { airframeById, FIRST_JET } from './airframes.js';
import { makeSuit, turnHead } from './pilot-suit.js';
import { showHurt, withRibs } from './aircraft/hurt.js';
import { withMoves, places, placeJoints } from './jet-join.js';
import { withTub, fitTub, tubPlace } from './aircraft/tub-look.js';
import { Flex, FLEX_PARS, flexPlace, withFlex } from './jet-flex.js';
import { outlinesOnSheet } from './aircraft/sheet.js';
import { bladeMaterial, blurMaterial, ringUniforms, spinRings } from './aircraft/rings.js';
import { withGear } from './gear-look.js';
import { DUCT } from './aircraft/duct-look.js';
import { PIPE_METAL, metalOf } from './aircraft/pipe-look.js';
import { withStore } from './aircraft/store-look.js';
import { PALE_INDOORS } from './jet-paint.js';
import { wantSmoke } from './smoke-picture.js';
import { wantBoil } from './boil-picture.js';
import { ROPE } from './effects.js';
import { Tanks } from './aircraft/tanks.js';
import { Touch } from './aircraft/touch.js';
import { Nooks } from './nooks.js';
import { mountAircraft, Inputs, poseMovers, madeUpGear, dropShape, glassPlan, showWicks } from './jet-mount.js';

// The aircraft drawn first, whose plain grey sheet the enemy jets borrow. Nothing below knows any other aircraft
// by name: every one is drawn from what buildAircraft(id) gives (src/aircraft/index.js, docs/AIRCRAFT.md).
const FIRST = FIRST_JET;

// ---------------------------------------------------------------- cloud and sunlight on the jet
const VEIL_PARS = /* glsl */`
varying vec3 vVeilWorld;
uniform sampler2D uCloudTex, uProbe;
uniform vec2 uVeilRes;
uniform float uVeilOn;      // 0 in the showroom: no weather indoors
uniform vec4 uMurk;         // falling snow: its colour, and how much light a metre of it takes
uniform sampler2D uMist; uniform float uMistOn; uniform vec3 uMistAt;      // cloud between the eye and the aircraft (the probe's second dot): how thick it lies on the way to its middle, and how that changes over each metre away from there; whether there can be any (Jet._mist); and where the middle is
`;
// A cloud between the jet and the sun dims the sun, and only the sun: said where three.js reads that light, or the burner, a
// blast and a missile's motor (all by the one point light, src/moment.js) would go dark under every cloud as well.
const SUN_AT = 'getDirectionalLightInfo( directionalLight, directLight );';
const SUN_OK = !!THREE.ShaderChunk.lights_fragment_begin?.includes(SUN_AT);
// (the probe is one dot of picture: read once for each pixel, and whoever needs it after that takes it from here)
const PROBE_READ = '\n#define JET_PROBE\nvec4 jetProbe = texture2D(uProbe, vec2(0.5));\n';
const VEIL_LIGHT = SUN_OK ? '' : 'reflectedLight.directDiffuse *= jetProbe.r; reflectedLight.directSpecular *= jetProbe.r;';
// Light from below: sunlit land or a cloud deck under the jet lights its belly (the sea's own faint light is in the
// surroundings already). Land: `uGround`, from what the scenery says is under it; cloud: `uDeck`, as much of it as the
// probe finds under the jet. And from above, `uAloft`: the northern lights (aurora.js), 0 at any other time. Only on the paint that takes the sun by `uDay` (see withVeil).
// (`viaJ`: the way the eye's line goes on after the skin; `viewMatrix[1].xyz` is straight up as the camera sees it. Worked out once here for BELOW_LIGHT, FILM and NOOK, round 26: it was three times, and paid for the film)
const BELOW_LIGHT = /* glsl */`
vec3 viaJ = reflect(-geometryViewDir, normal); float viaUp = dot(viaJ, viewMatrix[1].xyz);
{ float down = 0.5 - 0.5 * dot(normal, viewMatrix[1].xyz);
  vec3 floorE = mix(uGround, uDeck, jetProbe.b * uVeilOn) * uDay.x;
  reflectedLight.indirectDiffuse += (floorE * (down * mix(1.0, down, uVeilOn)) + uAloft * ((1.0 - down) * (1.0 - down))) * BRDF_Lambert(diffuseColor.rgb * (1.0 - 0.6 * metalnessFactor));
  // (in the hall a flank sees as much lit floor and wall as it sees of anything: uVeilOn is 0 there. And in its polish: the surroundings it mirrors have dark sea below, whatever it stands on or flies over)
  float seen = smoothstep(0.05, -0.6, viaUp);
  reflectedLight.indirectSpecular += floorE * (seen * 0.3183) * mix(vec3(0.05), diffuseColor.rgb, metalnessFactor); }`;
// Inside a cloud there is no sky, no sea and no below: the same white light comes from every side, and nothing has a shadow. The surroundings a paint is lit by know
// nothing of that (they are the open sky's), so an aircraft in a cloud was a dark cut-out before white. Here they give way, by as much as the cloud hides of them, to the
// cloud's own picture: its colour, taken toward the side the skin faces. Only while the camera stands in cloud (the probe's green); at any other time one comparison.
const IN_CLOUD = share => /* glsl */`
{ float soup = min(2.2 * jetProbe.g, 1.0) * uVeilOn;      // (thin mist too: how much it hides is in its own picture)
  if (soup > 0.01) {
    vec4 cloudL = 0.5 * (textureLod(uCloudTex, vec2(0.5) + 0.40 * normal.xy, 0.0) + textureLod(uCloudTex, vec2(0.5) - 0.16 * normal.yx, 0.0)); vec3 light = cloudL.rgb * soup; float open = mix(1.0, cloudL.a, soup);
    ${share}
  } }`;
const CLOUD_SKIN = IN_CLOUD(/* glsl */`float rim = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0);
    light *= 1.4 + 0.5 * uDay.x;      // (round 39: a photographer opens up for him: at the paint's own few tenths of the mist he was a black cut-out in every cloud)
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * open + light * diffuseColor.rgb * (1.0 - 0.6 * metalnessFactor);
    reflectedLight.indirectSpecular = reflectedLight.indirectSpecular * open + light * (mix(vec3(0.05), diffuseColor.rgb, metalnessFactor) + 0.25 * rim * rim * rim * rim * (1.0 - roughnessFactor));`);
// (the inside of the cockpit, src/cockpit-look.js: the deeper in the tub, the less; and a breath of white over all of it, from the glass and the eye)
const CLOUD_SEAT = IN_CLOUD(/* glsl */`float tub = mix(0.22, 1.0, smoothstep(-1.0, -0.1, vSeatAt.y)) * mix(0.65, 1.0, smoothstep(-0.5, 0.5, sN.y));
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * open + light * (1.5 * tub) * diffuseColor.rgb;
    reflectedLight.indirectSpecular = reflectedLight.indirectSpecular * open + light * (0.034 + 0.04 * tub * (1.0 - 0.7 * roughnessFactor)); if (sMirror > 0.5) totalEmissiveRadiance = totalEmissiveRadiance * open + light * 0.8;      // (and its mirrors show the same white)`);
// Bare metal mirrors one spot of sky for each spot of itself, so a pipe seen against a low sun, with only the dark half of the
// sky behind the camera to mirror, went black and lost its shape. Real burnt metal is rough and dull: a share of all the light
// that falls on it, from every side, comes back as well.
const METAL_LIGHT = 'reflectedLight.indirectDiffuse += iblIrradiance * diffuseColor.rgb * (0.12 * metalnessFactor);\n';
// The sun's shine on paint. Our paint is half metal (it has to show some of the sky), which gives it four times the shine of a real flat grey under a high sun: every
// back that curved toward the sun was one white patch, brighter than the concrete it stood on. So paint gives half of it back and what is left is drawn together where it is
// strong; bare metal keeps its glints. (tools/paintmeter.mjs does the sum: 198 of 255 on a shoulder toward the sun at noon, 172 now, with the concrete at 200.)
const SUN_SHINE = /* glsl */`{ float bareK = smoothstep(0.58, 0.85, metalnessFactor); vec3 shone = reflectedLight.directSpecular;
  float shoneL = dot(shone, vec3(0.2126, 0.7152, 0.0722)); reflectedLight.directSpecular = shone * mix(0.5 / (1.0 + 0.6 * shoneL), 1.0 / (1.0 + 0.30 * shoneL * (1.0 - uVeilOn)), bareK); }
`;
// Where parts meet, the sky cannot get in (src/nooks.js: a small block of dots round the aircraft, one look for each pixel of it): the light from all
// round is dimmed by how much of it is shut out on the side the skin faces, and the picture in the polish by how much is shut out the way it mirrors.
// (One share in eight comes back: a corner is lit by its own two walls.)
const NOOK = /* glsl */`
{ mat3 toWorld = mat3(viewMatrix); vec3 nJ = uNookTurn * (normal * toWorld), rJ = uNookTurn * (viaJ * toWorld);
  vec4 nk = texture(uNook, vNook + nJ * uNookStep); vec3 way = nk.rgb - 0.502;
  reflectedLight.indirectDiffuse *= 1.0 - 0.88 * uNookK * (1.0 - clamp(nk.a + dot(way, nJ), 0.0, 1.0));
  reflectedLight.indirectSpecular *= 1.0 - 0.94 * uNookK * (1.0 - clamp((nk.a + 1.5 * dot(way, rJ)) / (0.5 + 0.75 * max(dot(nJ, rJ), 0.0)), 0.0, 1.0)); }`;
const VEIL_MAIN = /* glsl */`
{ // mist between the camera and this bit of the jet
  vec3 toFrag = vVeilWorld - cameraPosition;
  // (round 31: how thick, the probe says once for the whole aircraft. Three looks into the clouds for every point of its skin were a third of what that point cost, and grainy)
  vec4 mist = vec4(0.0); if (uMistOn > 0.5) mist = texture2D(uMist, vec2(0.5));
  float od = clamp(mist.w + dot(mist.xyz, vVeilWorld - uMistAt), 0.0, 2.0 * mist.w);
  if (od > 0.0) {
    float tv = 0.42 + 0.58 * exp(-od * length(toFrag) * 0.05);      // (0.05: SIGMA in shaders.js. Round 37: four tenths of his own aircraft always come through: in the thick of a cloud there were two flames and nobody before them)
    vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes);
    gl_FragColor.rgb = mix(cl.rgb / max(1.0 - cl.a, 0.25), gl_FragColor.rgb, tv);
  }
  if (uMurk.w > 0.0) gl_FragColor.rgb = mix(uMurk.rgb, gl_FragColor.rgb, exp(-uMurk.w * length(toFrag)));      // (falling snow, World.setMurk)
}`;

// The showroom's reflection is the aircraft's pieces once more, turned upside down under the floor (a model matrix
// that mirrors). Light must fall on such a piece as it falls on the real one, or its belly, which faces up at the
// floor, shines like a back in the sun. So a mirrored piece is lit from where the REAL point is, with the real
// normal and the real line of sight: each is the mirrored one put back through the floor (level, at uFloorY).
// The belly in the floor is then as dark as a belly is: lit only by what bounces. No material or program is added.
const LIT = THREE.ShaderChunk.lights_fragment_begin?.replace(SUN_AT, SUN_AT + ' directLight.color *= jetProbe.r;'), LIT_AT = 'vec3 geometryPosition = - vViewPosition;', LIT_EYE = 'normalize( vViewPosition )';
const MIRROR_OK = !!LIT && LIT.includes(LIT_AT) && LIT.includes(LIT_EYE);      // (if three.js words it differently one day, the reflection is lit as before)
const LIT_MIRRORED = MIRROR_OK ? LIT.replace(LIT_AT, 'vec3 geometryPosition = vMirror > 0.5 ? vRealView : - vViewPosition;').replace(LIT_EYE, 'mirrorUp( normalize( vViewPosition ) )') : '';
const MIRROR_PARS = /* glsl */`
varying float vMirror; varying vec3 vRealView;
vec3 mirrorUp(vec3 v) { if (vMirror < 0.5) return v; return reflect(v, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); }`;
function withVeil(mat, shared) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, shared);
    if (!sh.uniforms.uFloorY) sh.uniforms.uFloorY = { value: 0 };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVeilWorld, vNook; varying float vMirror; varying vec3 vRealView; uniform float uFloorY; uniform mat4 uNookAt;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vVeilWorld = (modelMatrix * (instanceMatrix * vec4(transformed, 1.0))).xyz;      // (the missiles on their rails)
        #else
          vVeilWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif
        vMirror = determinant(mat3(modelMatrix)) < 0.0 ? 1.0 : 0.0;
        vec4 vRealAt = vec4(vVeilWorld.x, 2.0 * uFloorY - vVeilWorld.y, vVeilWorld.z, 1.0);
        vRealView = (viewMatrix * vRealAt).xyz; vNook = (uNookAt * (vMirror > 0.5 ? vRealAt : vec4(vVeilWorld, 1.0))).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + VEIL_PARS + MIRROR_PARS)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + VEIL_LIGHT + (mat.userData.near ? CLOUD_SEAT : ''))
      .replace('#include <dithering_fragment>', (mat.userData.near ? '' : VEIL_MAIN) + '\n#include <dithering_fragment>');      // (near: the inside of the cockpit, an arm's length off: no mist can stand in between)
    // three.js takes no notice of a material's own envMapIntensity when the surroundings come from the scene (only of
    // the scene's), so a matt paint, a tyre or the inside of a pipe shone like everything else. `shine` puts it back.
    if (mat.userData.shine) {
      // (`day`, see render: how much of the sun and of the sky's light a surface gives back)
      sh.uniforms.uShine = { get value() { return mat.envMapIntensity; } }; sh.uniforms.uDay = mat.userData.day; sh.uniforms.uNookK = { value: mat.userData.nook ?? 1 };      // (nook: how much of the shade in corners it takes)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uShine, uNookK; uniform vec2 uDay; uniform vec3 uGround, uDeck, uAloft, uNookStep; uniform mat3 uNookTurn; uniform sampler3D uNook; varying vec3 vNook;')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= uDay.x; reflectedLight.directSpecular *= uDay.x;\n' + SUN_SHINE + METAL_LIGHT + 'reflectedLight.indirectDiffuse *= uShine * uDay.y; reflectedLight.indirectSpecular *= uShine * (0.5 + 0.5 * uDay.y);\n' + BELOW_LIGHT + CLOUD_SKIN + NOOK);
    }
    if (MIRROR_OK) sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = mirrorUp(normal);')
      .replace('#include <lights_fragment_begin>', PROBE_READ + LIT_MIRRORED);
    else sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', PROBE_READ + (LIT || '#include <lights_fragment_begin>'));
  };
  mat.customProgramCacheKey = () => (mat.userData.shine ? 'veil-shine-' : 'veil-') + mat.type;
  return mat;
}

const PROBE_FRAG = /* glsl */`
precision highp float;
precision highp sampler2D;
precision highp sampler3D;
#define saturate(x) clamp(x, 0.0, 1.0)
in vec2 vUv;
layout(location = 0) out vec4 fragColor;
layout(location = 1) out vec4 fragMist;      // (for VEIL_MAIN)
uniform mat3 uReach;        // the aircraft's right, up and tail, each as long as it reaches that way
uniform float uMistOn;
uniform vec3 uSunDir, uCamPos, uJetPos;
uniform float uStruck;      // 1 while a stroke of lightning stands in for the sun: no cloud is in its way
uniform float uHill;        // 1 while a hill stands between the jet and the sun (Jet._hill)
uniform sampler2D uSeen;    // the last finished picture, and...
uniform float uMeter, uOpen; // ...how bright this sky's pictures are as a rule (meter in grade.js); 0: do not measure, the iris stands at uOpen (1; wider for a moment on coming out of the hangar)
uniform sampler2D uWas, uWasMist; uniform vec2 uEase;      // the dot of the frame before, and how much of the way the iris goes in one frame: closing, and opening
float remap(float x, float a, float b, float c, float d) { return c + (x - a) / (b - a) * (d - c); }
` + CLOUD_FIELD + /* glsl */`
float thick(vec3 p) { vec4 w = weatherAt(leant(p)); return w.r > 0.004 ? cloudDensity(p, w, 0.0, true) : 0.0; }
void main() {
  // the mist between the eye and the aircraft: how thick it is on the whole on the way to its middle, and at its two tips, back and belly, nose and tail: whatever lies to one side has half of the difference on its own way there
  fragMist = vec4(0.0);
  if (uMistOn > 0.5) {
    float mean = 0.0, most = 0.0; for (int i = 0; i < 8; i++) mean += 0.125 * thick(mix(uCamPos, uJetPos, (float(i) + 0.5) / 8.0));
    for (int i = 0; i < 3; i++) { vec3 r = uReach[i]; float half1 = 0.125 * (thick(uJetPos + r) + thick(uJetPos + 0.5 * r) - thick(uJetPos - r) - thick(uJetPos - 0.5 * r)) * 1.3333; fragMist.xyz += r * (half1 / dot(r, r)); most = max(most, abs(half1)); }
    fragMist.w = max(mean, most);
  }
  // (round 39: eased over a sixth of a second, as is all the rest of what the cloud does to him: at five hundred knots the lumps go by twenty a second, and his aircraft was a grey ghost, a black cut-out and a ghost again)
  float soon = min(2.5 * uEase.x, 1.0); fragMist = mix(texelFetch(uWasMist, ivec2(0), 0), fragMist, soon);
  // how much sun reaches the jet, and how thick the air is at the camera
  float od = 0.0, s = 40.0, t = 0.0;
  for (int i = 0; i < 9; i++) {
    vec3 q = uJetPos + uSunDir * (t + s * 0.5);
    vec4 w = weatherAt(leant(q));
    if (w.r > 0.004) od += cloudDensity(q, w, 1.0, false) * s;
    t += s; s *= 1.6;
  }
  float sunIn = exp(-od * SIGMA * 0.5), low = CLOUD_BASE + LOOK.x, below = low - uJetPos.y;
  // Under the clouds the land and the sea take their shadow from the map alone (LAND_VERT in scenery.js), and nine long strides can step right over a cloud: at noon the runway
  // lay in a cloud's shade with an aircraft on it in full sun, a white cut-out. So below the clouds the aircraft is shaded by the very sum the ground under it is, and a
  // shadow that slides over a field goes over the aircraft above it as well. (Not with the sun low: its light comes in under them.)
  float same = smoothstep(0.0, 500.0, below) * smoothstep(0.10, 0.32, uSunDir.y);
  if (same > 0.0) {
    vec2 az = uSunDir.xz / uSunDir.y; vec4 wa = weatherAt(uJetPos.xz + az * (below + 300.0)), wb = weatherAt(uJetPos.xz + az * (below + 1800.0));
    sunIn = mix(sunIn, (1.0 - 0.9 * wa.r) * (1.0 - 0.9 * wb.r * smoothstep(0.3, 0.6, wb.g)), same);
  }
  vec4 wc = weatherAt(uCamPos.xz);
  float dc = wc.r > 0.004 ? cloudDensity(uCamPos, wc, 0.0, true) : 0.0;
  // (and round about the aircraft, six ways and eighty metres off: in a hollow of a cloud, or half out of it, its light still comes from the cloud and not from the open sky. By the one place alone he turned black there)
  float about = 0.0; for (int i = 0; i < 6; i++) { vec3 q = uJetPos + normalize(uReach[i / 2]) * ((i & 1) == 0 ? 80.0 : -80.0); vec4 w = weatherAt(leant(q)); if (w.r > 0.004) about += min(cloudDensity(q, w, 1.0, false), 0.5); } dc = max(dc, max(about - 0.6, 0.0) * 0.13);      // (two of the six at the least: beside a cloud he is still under the sky)
  // ...and how much cloud lies under the jet to light its belly: straight down, and the four sides out
  float deck = 0.0;
  for (int i = 0; i < 5; i++) {
    vec3 q = uJetPos + (i == 0 ? vec3(0.0) : i < 3 ? vec3(float(i) * 1400.0 - 2100.0, 0.0, 0.0) : vec3(0.0, 0.0, float(i) * 1400.0 - 4900.0));
    vec4 w = weatherAt(leant(q)); float under = 0.0;
    if (w.r > 0.004) for (int k = 0; k < 4; k++) { q.y = uJetPos.y - 150.0 - 420.0 * float(k); if (q.y > 0.0) under += cloudDensity(q, w, 1.0, true) * 420.0; }
    deck += 0.2 * (1.0 - exp(-under * SIGMA * 0.25));
  }
  // The camera's light meter: how bright the last picture was, as a photographer's camera takes it (twenty places, their logarithms,
  // the middle of the picture for more), and from that how far the iris opens: a third of the way to even it out, within bounds.
  // It goes into alpha, halved, eased from what the dot of the frame before says: at once blinded, slow to see in the dark, as an eye is (Jet._meter). Whoever reads it: FINAL_VERT in shaders.js.
  float iris = uOpen;
  if (uMeter > 0.0) {
    float sum = 0.0, all = 0.0;
    for (int i = 0; i < 20; i++) {
      vec2 uv = vec2((float(i % 5) + 0.5) / 5.0, (float(i / 5) + 0.5) / 4.0); float w = 1.5 - length((uv - 0.5) * vec2(1.0, 1.4));
      float l = dot(textureLod(uSeen, uv, 0.0).rgb, vec3(0.2126, 0.7152, 0.0722));
      if (l > 1e-4) { sum += w * log2(clamp(l / uMeter, 0.05, 6.0)); all += w; }
    }
    if (all > 0.0) iris = clamp(exp2(-0.34 * sum / all), 0.76, 1.36);
  }
  vec4 was = texelFetch(uWas, ivec2(0), 0); float had = 2.0 * was.a, ease = iris < had ? uEase.x : uEase.y; if (ease < 1.0) iris = mix(had, iris, ease);
  fragColor = vec4(max(mix(was.r, sunIn * (1.0 - uHill), min(4.0 * uEase.x, 1.0)), uStruck), mix(was.g, saturate(dc * 4.0), soon), saturate(deck), 0.5 * iris);
}`;

const AIR_NOW = [0, 0, 0], RIDGE = [0, 0, 0], OVER = [1.35, 1.55, 0.8];
// What blurs a sky into reflections for the chip. One, kept: a new one built its three shaders afresh each time, a
// stall in mid flight at the first change to every sky.
let pmremKept = null;
let skyBall = null;                          // (and the sky it is shown, for the same reason)
const restBlur = it => { (it._sourceTarget ?? it._pingPongRenderTarget)?.dispose(); };      // (its working picture, some 6 MB, is not kept between times. Round 23: three.js 0.187 has another name for it, and it was kept)
const pmremFor = renderer => (pmremKept?.for === renderer ? pmremKept.it : (pmremKept = { for: renderer, it: new THREE.PMREMGenerator(renderer) }).it);

// The sky as the jet's paint and canopy see it, for reflections. `cloudy`: how much of it is cloud (src/grade.js). It used to be bare blue under every sky,
// so whatever the sun did not reach was navy: in truth half the light in an aircraft's shade at noon comes from sunlit cloud all round it, white, and at sunset
// from the pink ones across the sky. So there are heaps in it, lit from the sun's side, grey underneath: the paint's shade is grey with a little blue in
// it, and what the polish and the canopy mirror has a shape.
function makeEnvironment(renderer, atmo, water = [0.010, 0.060, 0.085], cloudy = 0.2) {
  const scene = new THREE.Scene();
  const a = atmo.ambSky, e = atmo.sunIrradiance(2.6);
  // the sea as it is really drawn (the light out of the water: `body` in ocean(), shaders.js), so that what lights the belly is what lies under it.
  // (It was a third of that at noon, and the belly black.)
  const up = Math.max(atmo.sunDir.y, 0), low = 1 - THREE.MathUtils.smoothstep(up, 0.02, 0.30), w = [water[0] * (1 + 0.75 * low), water[1] * (1 - 0.26 * low), water[2] * (1 + 0.02 * low)];
  const sea = new THREE.Vector3(...w.map((v, i) => v * (a[i] * (2.6 + 1.8 * low) + e[i] * (0.10 - 0.09 * low + 0.45 * up)) * (1 + 1.9 * cloudy * (1 - low)) + 0.009 * e[i] * up));      // (and white in it: the glitter of a high sun, and the clouds it mirrors)
  const mat = skyBall ??= new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uSkyLut: { value: atmo.texture }, uSunAz: { value: atmo.sunAz }, uSea: { value: sea }, uCloudy: { value: 0 }, uCloudSun: { value: new THREE.Vector3() }, uCloudAmb: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D uSkyLut; uniform vec2 uSunAz; uniform vec3 uSea, uCloudSun, uCloudAmb, uSunDir; uniform float uCloudy; varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float lump(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
      vec3 skyLut(vec3 d) {
        float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
        vec2 h = d.xz / max(length(d.xz), 1e-5);
        float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
        return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
      }
      void main() {
        vec3 d = normalize(vDir), c;
        if (d.y >= 0.0) c = skyLut(d);
        else {
          vec3 hz = skyLut(normalize(vec3(d.x, 0.004, d.z)));
          vec3 up = skyLut(normalize(vec3(d.x, -d.y + 0.05, d.z)));
          float graze = pow(1.0 + d.y, 6.0);
          c = mix(uSea + up * (0.03 + 0.5 * graze), hz, graze * 0.85);
        }
        if (d.y > 0.0) {                                     // the heaps: on one level, so they crowd together toward the horizon and are gone in its haze
          vec2 q = d.xz / (d.y + 0.16) * 1.7; float n = 0.55 * lump(q) + 0.28 * lump(q * 2.3 + 7.1) + 0.17 * lump(q * 5.1 + 3.7);
          float there = smoothstep(0.0, 0.10, n - 0.70 + 0.62 * uCloudy) * step(0.001, uCloudy) * smoothstep(0.03, 0.16, d.y), front = 0.5 - 0.5 * dot(d, uSunDir);
          c = mix(c, uCloudSun * mix(0.30, 1.0, front) * mix(1.0, 0.45, smoothstep(0.25, 0.9, d.y)) + uCloudAmb, 0.9 * there);
        }
        // (a deep blue sky in paint with nothing but sky to reflect turned every shaded side navy: a grey aircraft's shade
        // is grey with a little blue in it, so only what is bluer than white is drawn back toward grey)
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(c, vec3(l), 0.55 * smoothstep(0.1, 0.7, (c.b - c.r) / max(c.b, 1e-5)));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  mat.uniforms.uSkyLut.value = atmo.texture; mat.uniforms.uSunAz.value = atmo.sunAz; mat.uniforms.uSea.value = sea;
  { const u = mat.uniforms, k = 0.2546 * (0.15 + 0.35 * THREE.MathUtils.smoothstep(up, 0.05, 0.5)); u.uCloudy.value = cloudy; u.uSunDir.value.copy(atmo.sunDir); u.uCloudSun.value.set(e[0] * k, e[1] * k, e[2] * k); u.uCloudAmb.value.set(a[0], a[1], a[2]).multiplyScalar(2); }      // (measured off the game's own clouds: a low sun reaches them through a great deal of air and through each other)
  const ball = new THREE.SphereGeometry(50, 48, 24);
  scene.add(new THREE.Mesh(ball, mat));
  const pmrem = pmremFor(renderer);
  const rt = pmrem.fromScene(scene, 0, 0.1, 200);
  restBlur(pmrem); ball.dispose();
  rt.texture.userData.free = () => rt.dispose();      // (whoever keeps it can give its memory back: 3 MB)
  return rt.texture;
}

// ---------------------------------------------------------------- the canopy's glass
// Glass you see into: one blended layer, no copy of the picture. The blend is
//   picture = what the glass reflects + what is behind it * how much it lets through
// (premultiplied). What it reflects is worked out here, not by the material's own light: the sky and the sea as they
// lie round the aircraft, with the horizon drawn as a crisp line where the glass really mirrors it (the reflection
// table is far too coarse for one, which is what made it swim), a little of it looking straight in and a great deal
// along the glass, in the colour of the coating; and the sun, a hard point with a thin bright line through it where
// the glass is curved one way only. `coat` says whose glass it is: gold on the modern ones, smoke on the older
// ones, clear on the earliest. `map` is a painted frame (dark is frame), or null.
//   coat   what it reflects looking straight in, as a colour         through   how much of what is behind comes through
export const COATS = {
  gold:  { coat: [0.25, 0.156, 0.047], through: 0.64 },
  smoke: { coat: [0.085, 0.088, 0.092], through: 0.62 },
  clear: { coat: [0.048, 0.050, 0.052], through: 0.86 },
};
const coatOf = era => COATS[era === 'early' ? 'clear' : era === 'classic' ? 'smoke' : 'gold'];
const GLASS_PARS = /* glsl */`
uniform vec4 uCoat; uniform vec3 uSunAt, uSunLit;      // uSunAt: toward the sun, in the camera's coordinates
uniform vec2 uWet; varying vec3 vGlassAt, vGlassAft;    // uWet: how wet (0 to 1), and the time
vec3 glassSky(vec3 d, float blur) { return textureLod(envMap, envMapRotation * d, blur).rgb; }`;
const GLASS = /* glsl */`
{
  float gFrame = 0.0;
  #ifdef USE_MAP
    gFrame = 1.0 - smoothstep(0.25, 0.7, sampledDiffuseColor.g);
  #endif
  vec3 gEye = mirrorUp(normalize(vViewPosition));                          // (in the floor's reflection this and the normal are the real ones)
  float gNdv = saturate(dot(normal, gEye));
  float gRim = 1.0 - saturate(gNdv + 0.7 * fwidth(gNdv)), gEdge = gRim * gRim; gEdge *= gEdge * gRim;      // (at the very rim, turned away within one dot, it takes that dot's middle: it was a row of black and white dots round every canopy)
  // rain: drops running back over the outside, each a little lens that mirrors another bit of sky. Only close up (they fade
  // before they are two pixels wide) and only when wet: dry glass pays for one comparison
  vec3 gFace = normal; float gRing = 0.0, gDry = 1.0;
  if (uWet.x > 0.03) {
    float seen = clamp(1.6 - 110.0 * length(fwidth(vGlassAt)), 0.0, 1.0), hand = vGlassAt.x < 0.0 ? -1.0 : 1.0;
    vec2 at = vec2(abs(vGlassAt.x) - vGlassAt.y, vGlassAt.z) * vec2(17.0, 10.0);
    float lane = floor(at.x), run = fract(sin(lane * 78.233 + hand * 3.7) * 43758.5);
    at.y -= uWet.y * (0.4 + 2.6 * run * run);
    float k = fract(sin(dot(vec2(lane + hand * 0.5, floor(at.y)), vec2(12.9898, 4.1414))) * 43758.5), k2 = fract(k * 17.31);
    vec2 q = (fract(at) - 0.5 - 0.3 * (vec2(k, k2) - 0.5)) / mix(0.09, 0.30, fract(k * 7.3)) * vec2(1.0, 0.75); float d = dot(q, q);
    if (d < 1.0 && k2 < 0.25 + 0.6 * uWet.x) {
      vec3 aft = normalize(vGlassAft), across = cross(aft, normal) * hand;
      gFace = normalize(normal + (across * q.x + aft * q.y) * 0.9 * seen); gRing = smoothstep(0.45, 1.0, d) * seen; gDry = 0.0;      // (gDry: no hard glint of the sun in a bead, it was one white pixel that jumped about)
    }
  }
  vec3 gAway = reflect(-gEye, gFace), gDir = normalize((vec4(gAway, 0.0) * viewMatrix).xyz);
  vec3 gPic;
  #ifdef ENVMAP_TYPE_PMREM
    if (uVeilOn > 0.5) {      // out of doors: sky above, sea below, and the line between them where it truly is
      float gW = clamp(fwidth(gDir.y) * 1.2, 0.004, 0.08);
      vec3 gUp = glassSky(normalize(vec3(gDir.x, max(gDir.y, 0.035), gDir.z)), 0.0), gLow = glassSky(normalize(vec3(gDir.x, min(gDir.y, -0.05), gDir.z)), 0.0);
      gPic = mix(gLow * 0.72, gUp, smoothstep(-mix(gW, 0.30, gEdge), gW, gDir.y));      // (round 20: at its very rim the glass mirrors what stands just beyond it, and that is the haze over the horizon, not dark water: against the sky the water was a black dotted line over the top of every canopy)
    } else gPic = glassSky(gDir, clamp(log2(1.0 + 60.0 * length(fwidth(gDir))), 0.4, 3.0)) * 0.85;      // (the studio's lamps have hard edges: softened as far as the glass is curved)
  #else
    gPic = vec3(0.4);
  #endif
  vec3 gMirror = uCoat.rgb + (1.0 - uCoat.rgb) * gEdge;                    // how much of it the glass mirrors, by angle
  float gSun = saturate(dot(gAway, uSunAt));
  #ifdef JET_PROBE
    float gLit = jetProbe.r * uVeilOn;
  #else
    float gLit = uVeilOn;
  #endif
  float gLog = log2(max(gSun, 1e-4));      // (three powers of one number: one logarithm)
  vec3 gGlint = uSunLit * gLit * (90.0 * gDry * exp2(gLog * 6000.0) + (0.4 + 1.8 * gDry) * exp2(gLog * 420.0) + 0.05 * exp2(gLog * 24.0));
  vec3 gShine = gMirror * (gPic + gGlint) + reflectedLight.directSpecular * (0.35 - 0.2 * uVeilOn) + totalDiffuse * 0.004;      // (and a breath of dust)
  outgoingLight = mix(gShine, totalDiffuse * 0.12, gFrame);
  diffuseColor.a = 1.0 - mix(uCoat.a * (1.0 - gEdge) * (0.80 + 0.20 * gNdv) * (1.0 - 0.35 * gRing), 0.0, gFrame);
}`;
// (mist between the eye and the glass: the glass fades out of the picture; what is behind it is already misted)
const GLASS_VEIL = VEIL_MAIN.replace('gl_FragColor.rgb = mix(cl.rgb / max(1.0 - cl.a, 0.25), gl_FragColor.rgb, tv);', 'gl_FragColor *= tv;');
const glassLook = () => ({ uCoat: { value: new THREE.Vector4(...COATS.gold.coat, COATS.gold.through) }, uSunAt: { value: new THREE.Vector3(0, 1, 0) }, uSunLit: { value: new THREE.Vector3() }, uWet: { value: new THREE.Vector2() } });
function makeGlass(veil, map, look = glassLook()) {
  const m = veil(new THREE.MeshStandardMaterial({
    map, color: 0xffffff, metalness: 0, roughness: 0.05, transparent: true, depthWrite: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,      // (the picture's own alpha is left as it was)
  }));
  const veiled = m.onBeforeCompile;
  m.userData.look = look;
  m.onBeforeCompile = sh => {
    veiled(sh);
    Object.assign(sh.uniforms, look);
    sh.fragmentShader = sh.fragmentShader.replace(VEIL_MAIN, GLASS_VEIL).replace('#include <opaque_fragment>', GLASS + '\n#include <opaque_fragment>')
      .replace('void main() {', GLASS_PARS + '\nvoid main() {');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlassAt, vGlassAft;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlassAt = position; vGlassAft = normalMatrix * vec3(0.0, 0.0, 1.0);');
    // (the model viewer has no weather and no floor: it gets a plain "no cloud, full sun")
    if (!sh.uniforms.uVeilOn) sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'const float uVeilOn = 1.0; vec3 mirrorUp(vec3 v) { return v; }\nvoid main() {');
  };
  m.customProgramCacheKey = () => 'veil-glass6-' + (map ? 'framed' : 'clear');
  return m;
}

// ---------------------------------------------------------------- nozzle petals
// The mouth of each jet pipe closes down at cruise and opens wide in afterburner. The petals are not separate
// pieces on most aircraft, so the last metre of the pipe is drawn in toward its own middle line as it is drawn
// (outside and inside alike). `U.uPipe` holds each pipe's middle and where it ends; `U.uPinch` how far closed.
function withPetals(m, U) {
  const veiled = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    veiled(sh);
    sh.uniforms.uPipe = U.uPipe; sh.uniforms.uPinch = U.uPinch; sh.uniforms.uPinchFrom = U.uPinchFrom ??= { value: 1.1 }; sh.uniforms.uHot = U.uHot; sh.uniforms.uMetal = U.uMetal ??= { value: new THREE.Vector3(0.5, 0.2, 1) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aHome; uniform vec3 uPipe[4]; uniform float uPinch, uPinchFrom; varying vec3 vPipe;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ax = uPipe[0]; vec2 off = transformed.xy - ax.xy; float best = dot(off, off);
          for (int i = 1; i < 4; i++) { off = transformed.xy - uPipe[i].xy; float d = dot(off, off); if (d < best) { best = d; ax = uPipe[i]; } }
          transformed.xy = mix(transformed.xy, ax.xy, smoothstep(ax.z - uPinchFrom, ax.z + 0.15, transformed.z) * uPinch);
          // which side of the pipe's wall this is (over 0: its inside faces us), and how deep in
          vec3 pipeAt = position + aHome;      // (a lid or a paddle is built round its own hinge)
          vPipe = vec3(-dot(normal.xy, pipeAt.xy - ax.xy), smoothstep(ax.z + 0.1, ax.z - 1.9, pipeAt.z), fract(sin(floor(uv.x * 2.0 + 0.02) * 12.99 + ax.x * 7.0) * 437.58)); }`);      // (the third: each plate's own shade)
    // the inside of a pipe sees no sky: dark, darker the deeper, and lit by its own heat (uHot.x how hot the metal
    // is, uHot.y how bright the fire in it burns now)
    sh.fragmentShader = sh.fragmentShader.replace('(0.12 * metalnessFactor)', '(0.2 * metalnessFactor)')      // (METAL_LIGHT: the roughest metal there is on an aircraft)
      .replace('#include <common>', '#include <common>\nvarying vec3 vPipe; uniform vec2 uHot; uniform vec3 uMetal;')
      // (no two plates alike; and soot is matt and no metal, where the bare steel shines. Its last dot, turned away, keeps its normal: round 27, SKIN_NORMAL)
      .replace('#include <map_fragment>', '#include <map_fragment>\n#ifndef USE_MAP\ndiffuseColor.rgb *= vec3(0.80, 0.79, 0.78) + vec3(0.36, 0.38, 0.42) * vPipe.z;\n#endif')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + PIPE_METAL)      // (JETS, round 26: collar, petals and their inner faces: aircraft/pipe-look.js)
      .replace('#include <opaque_fragment>', `if ((vPipe.x > 0.0) == gl_FrontFacing) {
        outgoingLight *= mix(0.45, 0.05, vPipe.y);
        outgoingLight += vec3(1.0, 0.27, 0.05) * uHot.x * uHot.x * (0.12 + 1.5 * vPipe.y * vPipe.y) + (vec3(1.0, 0.50, 0.17) * ((0.06 + 1.05 * vPipe.y * vPipe.y) * (0.72 + 0.56 * vPipe.z)) + vec3(0.16, 0.17, 0.46) * (1.0 - vPipe.y)) * uHot.y;      // (round 27: gold deep in, plate by plate, and a breath of violet at the lip. It was one lilac light all the way: the whole pipe was a white lamp)
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'veil-petals-' + m.type;
  return m;
}

// Where the drawing-in begins, in metres ahead of the pipe's end: behind the collar, never before it (round 20). It was 1.1 for all, right for the first jet's long pipe; on
// eight with shorter ones the collar shrank with the petals, and one to seven centimetres of the body's sooty end wall stood open round it: the black dashed ring of every picture.
// The end wall is known by its paint, one flat patch of the sheet (airframe-kit.js).
export function pinchFrom(model) {
  const f = model.anchors.flames?.[0], g = model.parts.skin, P = g?.attributes.position, U = g?.attributes.uv; if (!f || !U) return 1.1;
  const rows = new Map(), half = model.id === 'lb09' ? 0.2 : 0.3; let tail = null, most = 0;      // (lb09: its pipe is half sunk in the skin and stands out a hand and a half ; the row of its points nearest the pipe with the most of them: a boat tail's far edge wears the same patch)
  for (let i = 0; i < P.count; i++) { const z = P.getZ(i); if (Math.abs(U.getX(i) - 0.665) > 0.002 || Math.abs(U.getY(i) - 0.975) > 0.002 || z > f.z - half || Math.hypot(P.getX(i) - f.x, P.getY(i) - f.y) > 1.1) continue; const k = Math.round(z * 100), n = (rows.get(k) ?? 0) + 1; rows.set(k, n); if (n > most) { most = n; tail = z; } }
  if (tail === null) return 1.1;
  return Math.min(1.1, Math.max(half + 0.05, f.z - tail - 0.1));
}

// ---------------------------------------------------------------- the pipes
// What each flame needs to know of its pipe, from the lit disc at the back of the pipe nearest to it: how tall the
// mouth is against its width (1 for a round pipe, about 0.4 for a flat exhaust: the plume is squashed to match) and
// how deep the pipe is (the fire starts at its back wall), in metres. Whatever the aircraft.
function pipeShapes(model) {
  const discs = (model.discs ?? []).map(d => { if (!d.boundingBox) d.computeBoundingBox(); return d.boundingBox; });
  return (model.anchors.flames ?? []).map(at => {
    let best = null, near = Infinity;
    for (const b of discs) {
      const d = Math.hypot((b.min.x + b.max.x) / 2 - at.x, (b.min.y + b.max.y) / 2 - at.y);
      if (d < near) { near = d; best = b; }
    }
    const w = best ? best.max.x - best.min.x : 0, h = best ? best.max.y - best.min.y : 0;
    const flat = model.anchors.flameFlat?.[model.anchors.flames.indexOf(at)];
    return { tall: flat ? flat : w > 0.01 && h > 0.01 ? Math.min(1.5, Math.max(0.3, h / w)) : 1, deep: best ? Math.min(2.4, Math.max(0.4, at.z - best.max.z)) : 1.2 };
  });
}
const PIPE_R = 0.66;                                // the radius of a pipe's mouth where an aircraft's `flameWide` is 1, metres
// The back wall itself: looking up a real pipe you see the turbine's cone, and round it the rings and spokes that hold
// the flame. They glow first, with darkness between them; in full burner the gaps are fire too, but one still sees the rings (round 27: it was all one white glare). (Its disc's own uv.)
// (round 24: the mist lies on it as on everything else. It had none: in a cloud two black leaves stood in the tail of a white aircraft.)
function makeGlow(veil = null) {
  const bare = new THREE.MeshBasicMaterial({ color: 0x000000 }), m = veil ? veil(bare) : bare, veiled = m.onBeforeCompile;
  m.defines = { USE_UV: '' };
  m.onBeforeCompile = sh => {
    veiled(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{
      vec2 g = vUv * 2.0 - 1.0; float r = length(g), a = atan(g.y, g.x) * 0.15915494;
      vec3 k = (vec3(r) - vec3(0.44, 0.67, 0.90)) * 26.0; k = exp(-k * k);
      float s = abs(fract(a * 14.0) - 0.5) * r * 0.449 * 26.0;
      float iron = max(max(k.x, max(k.y, k.z)), exp(-s * s * 1.6) * smoothstep(0.24, 0.32, r) * 0.8);
      iron = mix(iron, 0.30 + 0.35 * g.y, smoothstep(0.30, 0.25, r));
      outgoingLight *= mix(0.16 + 1.15 * iron, 0.46 + 0.80 * iron, smoothstep(0.8, 6.0, diffuse.r));
    }
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (veil ? 'veil-' : '') + 'pipe-glow';
  return m;
}
// How the back wall of a pipe glows, from how hot it is (0 cold iron, 1 in full burner): black, dull red, orange,
// yellow-white, as metal does; it cools back down through the same colours.
function hotIron(c, heat, dry = 0.05) { const h = heat * heat; return c.setRGB(dry + 6.4 * h * (0.35 + 0.65 * heat), 0.42 * dry + 2.9 * h * h, 0.12 * dry + 1.0 * h * h * h); }

// ---------------------------------------------------------------- lamps
// Navigation lights: green on the right wingtip, red on the left, white at the tail, and a red beacon that
// flashes. Four soft points drawn in one go. `uOn` is how dark the sky is (0 at noon: no lamps at all).
function makeLamps(flex = flexPlace()) {
  const g = new THREE.BufferGeometry();
  // (the fifth is the landing lamp on the nose leg: white, lit by day as well, seen from ahead only)
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(15), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([0.15, 1, 0.35, 1, 0.1, 0.08, 1, 0.95, 0.85, 1, 0.12, 0.08, 1.7, 1.62, 1.4]), 3));
  g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 2]), 1));   // 1: the beacon, 2: the landing lamp
  g.setAttribute('aOn', new THREE.BufferAttribute(new Float32Array(5), 1));                   // 0: this aircraft has no such lamp (or the lamp is out)
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uScale: { value: 400 }, uLand: { value: 0.5 }, uFlex: flex },
    vertexShader: /* glsl */`
      attribute vec3 color; attribute float aKind, aOn; uniform float uTime, uOn, uScale, uLand; varying vec3 vCol;${FLEX_PARS}
      void main() {
        vec4 mv = modelViewMatrix * vec4(position + vec3(0.0, flexUp(position.x), 0.0), 1.0);
        float flash = aKind > 1.5 ? 1.0 : mix(1.0, smoothstep(0.9, 0.96, fract(uTime * 0.85)) * 2.4, aKind);
        // the landing lamp looks forward: it is bright from ahead and not seen from behind; it does not wait for dusk
        float ahead = smoothstep(-0.15, 0.55, dot(normalize((modelViewMatrix * vec4(0.0, 0.0, -1.0, 0.0)).xyz), normalize(-mv.xyz)));
        vCol = color * flash * (aKind > 1.5 ? ahead : uOn) * aOn;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uScale * (aKind > 1.5 ? uLand : 0.34) / max(0.5, -mv.z), 2.0, aKind > 1.5 ? 60.0 : 46.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vCol;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = smoothstep(0.3, 0.0, d), halo = pow(max(0.0, 1.0 - d), 2.4);
        gl_FragColor = vec4(vCol * (core * 5.0 + halo * 1.1), 1.0);
      }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return p;
}

// ---------------------------------------------------------------- vapour over the wings
// In a hard pull the air over the wings turns to mist for a moment. One sheet a wing, arched over it from just behind
// the leading edge to past the trailing edge: it starts along a crisp line, is thickest over the inner wing, and is torn
// to threads as it streams away. `aAt`: along the span (0 root, 1 tip), along the chord (0 front, 1 behind the wing).
export function makeVapour(noise = null, flex = flexPlace()) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAmount: { value: 0 }, uColor: { value: new THREE.Vector3(1, 1, 1) }, uNoise: { value: noise }, uPuffs: wantSmoke(), uFlex: flex },
    vertexShader: /* glsl */`
      attribute vec2 aAt; varying vec2 vAt; varying vec3 vP;${FLEX_PARS}
      void main() { vAt = aAt; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, flexUp(position.x), 0.0), 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uAmount; uniform vec3 uColor; uniform sampler2D uNoise, uPuffs; varying vec2 vAt; varying vec3 vP;
      void main() {
        // threads drawn out along the airflow, and slower lumps in them. (Both go by at half a metre or less a frame: at twice that
        // no eye could follow them, and six frames in a row looked like six other wings: it boiled)
        float threads = texture2D(uNoise, vec2(vP.x * 0.21, vP.z * 0.035 - uTime * 1.05)).r;
        // (FIRE, round 17: the lumps are real bulges with a bright side and a dark one, out of the picture of smoke, and each wing has its own stretch of it)
        vec4 t = texture2D(uPuffs, vec2(vP.z * 0.055 - uTime * 0.55 + (vP.x < 0.0 ? 0.43 : 0.0) + threads * 0.04, 0.892 + 0.092 * vAt.x), 2.0);
        float lumps = 0.25 + 0.55 * t.b, body = (1.0 - vAt.x * vAt.x * 0.75) * smoothstep(0.0, 0.22, vAt.y - 0.10 * (threads - 0.5)) * (1.0 - vAt.y) * smoothstep(1.0, 0.86, vAt.x) * smoothstep(0.0, 0.12, vAt.x);
        // (the further aft, the more of it has dried up between the threads)
        float a = body * 1.35 * smoothstep(0.26 + 0.36 * vAt.y, 0.68 + 0.30 * vAt.y, threads * 0.55 + lumps * 0.45 + 0.2 * uAmount);
        gl_FragColor = vec4(uColor * (0.36 + 0.95 * t.b + 0.35 * (t.g - 0.502) + 0.14 * threads), min(a, 1.0) * uAmount);          // (thick and thin: one flat white was a sheet of paper)
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m);
  mesh.frustumCulled = false; mesh.visible = false;
  return mesh;
}
// The collar of mist that stands round an aircraft for a moment as it goes through the speed of sound: a bell opening
// backward from behind the cockpit, thin at the front, thickest at its rear rim, where the shock wave cuts it off clean.
function makeCollar(noise = null) {
  const line = []; for (let i = 0; i <= 7; i++) { const t = i / 7; line.push(new THREE.Vector2(1.15 + 4.3 * Math.pow(t, 0.72), -2.6 + 4.4 * t)); }
  const g = new THREE.LatheGeometry(line, 30);
  g.rotateX(Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: { uAmount: { value: 0 }, uColor: { value: new THREE.Vector3(1, 1, 1) }, uNoise: { value: noise } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: /* glsl */`
      uniform float uAmount; uniform vec3 uColor; uniform sampler2D uNoise; varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        float facing = abs(dot(normalize(vN), normalize(vV)));      // (mist is thick where its wall is seen edge on)
        float torn = texture2D(uNoise, vec2(vUv.x * 3.0, vUv.y * 0.16 + uAmount * 0.5)).r;
        float a = smoothstep(0.02, 0.75, vUv.y) * (1.0 - smoothstep(0.93, 1.0, vUv.y)) * (0.10 + 0.90 * pow(1.0 - facing, 1.6)) * smoothstep(0.34, 0.95, torn + 0.30 * vUv.y);
        gl_FragColor = vec4(uColor, a * uAmount);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.visible = false;
  return mesh;
}
// The sheets' shape for one aircraft, from its wings' outlines seen from above ([out, aft] corners): at each of 8 places
// along the span the front and the back of the wing, and an arch between them that runs on a little behind. Most have one
// pair of wings, as high as their tips; `anchors.mist` lists them for one that has two pairs, or a wing that rides a mover.
const mistOf = model => (model.anchors.mist?.length ? model.anchors.mist : [{ wing: model.paint?.WING, y: model.anchors.wingtips?.[0]?.y ?? 0, rise: 0, on: null }]);
export function vapourGeometry(geo, sheets) {
  const pos = [], at = [], idx = [], ALONG = 8, BACK = 6;
  for (const { wing, y, rise } of sheets) {
    if (!(Array.isArray(wing) && wing.length >= 3 && wing.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])))) continue;
    const first = pos.length / 3;
    const x0 = Math.min(...wing.map(p => p[0])), x1 = Math.max(...wing.map(p => p[0]));
    for (const s of [1, -1]) for (let i = 0; i <= ALONG; i++) {
      const u = i / ALONG, x = x0 + (x1 - x0) * (0.004 + 0.985 * u);
      let front = Infinity, back = -Infinity;
      for (let k = 0; k < wing.length; k++) {
        const p = wing[k], q = wing[(k + 1) % wing.length], lo = Math.min(p[0], q[0]), hi = Math.max(p[0], q[0]);
        if (x < lo || x > hi || hi - lo < 1e-6) continue;
        const z = p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]);
        front = Math.min(front, z); back = Math.max(back, z);
      }
      const chord = back - front, from = front + chord * 0.10, long = chord * 1.12 + 0.5;
      for (let j = 0; j <= BACK; j++) {
        const v = j / BACK;
        pos.push(s * x, y + rise * x + 0.16 + (0.10 + 0.085 * chord) * Math.sin(Math.PI * Math.pow(v, 0.7)) * (1 - 0.55 * u), from + long * v); at.push(u, v);
        if (i < ALONG && j < BACK) { const a = first + (s > 0 ? 0 : (ALONG + 1) * (BACK + 1)) + i * (BACK + 1) + j, b = a + BACK + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      }
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2));
  geo.setIndex(idx);
  return pos.length > 0;
}

// ---------------------------------------------------------------- vapour trails off the wingtips
// rope: 0 a smooth thread; else which rope of smoke it is drawn from (src/smoke-picture.js): 0.75 fresh and thick, 0.875 old and torn.
export class Trail {
  constructor(n = 56, thin = 0.08, spread = 1.5, rope = 0) {
    this.n = n; this.thin = thin; this.spread = spread;      // how wide it starts, and how much wider it gets
    this.rope = rope; this.run = new Float32Array(n); this.sun = new THREE.Vector3(0.4, 0.8, 0.4);      // (metres laid; the way to the sun)
    this.lead = 2; this.fall = 2.2;                          // over how many points its head fades in; how soon it thins out
    this.pts = new Float32Array(n * 3); this.str = new Float32Array(n); this.count = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3); this.misc = new Float32Array(n * 2 * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aMisc', new THREE.BufferAttribute(this.misc, 4).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setIndex(idx);
    this.material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Vector3(1, 1, 1) }, ...(rope ? { uPuffs: wantSmoke(), uBoil: wantBoil() } : {}) },
      vertexShader: rope ? 'attribute vec4 aMisc; varying vec4 vMisc; varying vec3 vEye; varying float vMuch; void main() { vMisc = aMisc; vMuch = floor(aMisc.x * 0.5) / 16384.0; vMisc.x = mod(aMisc.x, 2.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); vEye = mv.xyz; gl_Position = projectionMatrix * mv; }' : 'attribute vec4 aMisc; varying vec3 vMisc; void main() { vMisc = aMisc.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // (lumps of smoke, each with its bright side to the sun; far off, where it is a thread, an even one)
      fragmentShader: rope ? `uniform sampler2D uPuffs, uBoil; uniform vec3 uColor; varying vec4 vMisc; varying vec3 vEye; varying float vMuch;
        ${ROPE}
        void main() {          // (FIRE, round 18: as the missiles' trails: its bulges as long as they are wide however it is seen, and a face close by)
          float u = vMisc.x * 2.0 - 1.0, v = 0.5 - u * 0.47, px = fwidth(u), fine = 1.0 - smoothstep(0.008, 0.022, px), much = clamp(log2(max(vMuch * length(vEye), 0.125)), -3.0, 5.0); vec2 dx = vec2(dFdx(vMisc.z), dFdx(v) * 0.125), dy = vec2(dFdy(vMisc.z), dFdy(v) * 0.125);
          vec4 t = rope(vMisc.z, ${rope.toFixed(3)} + v * 0.125, dx, dy, much); if (fine > 0.0) boilOn(t, vMisc.z, v, dx, dy, much, fine);
          t = mix(t, vec4(0.502, 0.502 + u * 0.26, 0.46, 0.8 * (1.0 - u * u)), smoothstep(0.35, 1.1, px));
          float lit = 0.12 + 0.72 * max(t.b + (t.g - 0.502) * 2.0 * vMisc.w, 0.0), a = min(1.0, vMisc.y * 1.35) * smoothstep(0.02, 0.62, t.a) * (1.0 - smoothstep(0.30, 0.98, abs(u)));          // (SKY, round 25: thin at its sides, as smoke is: cut off sharp there it was a string of dumplings)
          gl_FragColor = vec4(uColor * lit, a);
        }` : `uniform vec3 uColor; varying vec3 vMisc;
        // (a wingtip's thread: a bright core that wavers in a thin veil, stronger here and weaker there. It was a white wedge cut with a ruler)
        void main() {
          float u = vMisc.x * 2.0 - 1.0, z = vMisc.z, far = smoothstep(0.25, 0.9, fwidth(u)), d = u - 0.20 * sin(z * 1.9 + 1.3 * sin(z * 0.67)) * (1.0 - far), v = 1.0 - u * u;
          float a = mix(exp(-d * d * 13.0) * 0.85 + 0.26 * v * v, 0.75 * v, far) * (0.74 + 0.26 * sin(z * 0.83 + 2.0 * sin(z * 0.29)));
          gl_FragColor = vec4(uColor, vMisc.y * a * v);
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false;
    this._t = new THREE.Vector3(); this._s = new THREE.Vector3(); this._c = new THREE.Vector3();
  }
  push(p, strength) {
    this.pts.copyWithin(3, 0, (this.n - 1) * 3); this.str.copyWithin(1, 0, this.n - 1);
    const x = p.x - this.pts[3], y = p.y - this.pts[4], z = p.z - this.pts[5], far = Math.sqrt(x * x + y * y + z * z); this.run.copyWithin(1, 0, this.n - 1); this.run[0] = this.count > 0 && far < 400 ? this.run[1] + far : 0;
    this.pts[0] = p.x; this.pts[1] = p.y; this.pts[2] = p.z; this.str[0] = strength;
    this.count = Math.min(this.n, this.count + 1);
  }
  shift(v) { for (let i = 0; i < this.n; i++) { this.pts[i * 3] += v.x; this.pts[i * 3 + 2] += v.z; } }
  rebuild(cam) {
    const n = this.n, P = this.pts;
    for (let i = 0; i < n; i++) {
      const last = Math.max(0, this.count - 1), j = Math.min(i, last), a = Math.max(0, j - 1), b = Math.min(last, j + 1);
      const px = P[j * 3], py = P[j * 3 + 1], pz = P[j * 3 + 2];
      this._t.set(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
      this._c.set(cam.x - px, cam.y - py, cam.z - pz);
      this._s.crossVectors(this._t, this._c);
      const l = this._s.length() || 1, age = i / (n - 1), w = (this.thin + this.spread * age) / l;
      const o = i * 6;
      this.pos[o] = px + this._s.x * w; this.pos[o + 1] = py + this._s.y * w; this.pos[o + 2] = pz + this._s.z * w;
      this.pos[o + 3] = px - this._s.x * w; this.pos[o + 4] = py - this._s.y * w; this.pos[o + 5] = pz - this._s.z * w;
      const alpha = i < this.count ? this.str[j] * Math.pow(1 - age, this.fall) * Math.min(1, i / this.lead) : 0;
      const m = i * 8, M = this.misc, along = this.rope ? this.run[j] / (4 + 9 * this.spread) : this.run[j] / 6, side = this.rope ? -(this._s.x * this.sun.x + this._s.y * this.sun.y + this._s.z * this.sun.z) / l : 0;
      // (how many times shorter it looks than it is, by the metre from the eye: `much` in effects.js)
      const T = this._t, cd = this._c.length(), stretch = this.rope && i < this.count ? (Math.max(0.125, Math.min(32, 16 * w * l / (4 + 9 * this.spread) * cd * T.length() / l)) / (cd + 0.01) * 16384 | 0) * 2 : 0;
      M[m] = stretch; M[m + 4] = stretch + 1; M[m + 1] = M[m + 5] = alpha; M[m + 2] = M[m + 6] = along; M[m + 3] = M[m + 7] = side;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.aMisc.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- the skin (its battle damage: src/jet-hurt.js)
// The skin seen from close to. What the sheets cannot hold is worked out here, from two reads of the game's own noise
// (nothing new to load) and a few sums, all in metres on the sheet and each let go as a pixel grows to cover it, so
// nothing sparkles at a distance (and all of it gentler on a glossy or polished finish, `skinSoft`, so lacquer is lacquer):
// - the FINISH, in the normal sheet's third number (jet-paint.js): bare metal on fasteners and worn edges, grime in seams;
// - a sheen that is never even: rubbed, washed and rained on, in streaks along the airflow; it moves the roughness more
//   than the colour, so it is the light that finds it;
// - each bay of thin skin swells a little between its frames, some more than others (it shows when the sun is low).
const SKIN_PARS = /* glsl */`
uniform sampler2D uGrain; uniform float uSoak, uAgainst;
uniform vec4 uCoat; uniform vec4 uInk;      // the coat's other finish: its roughness and its metal; how much its fasteners show, how much its brush marks (finishSkin, jet-paint.js)`;
// (round 18) A coat has two finishes: satin and matt, bare metal and the paint on it. How much of the other one lies where is in the colour sheet's own
// ALPHA, which was going to waste (1 the coat's own, 0.6 all the other: coatLayers in paint-coats.js).
// And from nearer than some twelve metres what the sheet, 14 mm a dot, cannot hold: a hard core in each seam, rows of fasteners along the frames (some
// painted over, some rubbed bright), the brush or the rolling mill's grain along the airflow. Further off none of it is worked out.
const SKIN = /* glsl */`
float skinOther = clamp((1.0 - diffuseColor.a) * 2.5, 0.0, 1.0);
vec4 skinN = texture2D(normalMap, vNormalMapUv);
bool skinFin = vNormalMapUv.y > 0.751;
vec2 skinAt = skinFin ? vNormalMapUv.yx * vec2(13.5, 23.2) : vNormalMapUv * vec2(28.8, 28.4);      // (y runs along the airflow)
float skinPx = max(length(dFdx(skinAt)), length(dFdy(skinAt)));      // how many metres of skin a pixel covers
float skinThin = smoothstep(0.30, 0.95, length(fwidth(vNormal)));      // (1 where the skin turns away within one dot: a rounded edge from afar)
// (JETS, round 27: the black inside of a gap, met by one dot in a rim thinner than that dot, takes the coat's tone: black beads along the rear edges. And half of it wherever a dot is wider than any gap, three centimetres: a hinge line was a row of black dashes)
vec3 skinGoX = dFdx(vViewPosition), skinGoY = dFdy(vViewPosition);
if (min(vNormalMapUv.x, vNormalMapUv.y) > 0.97) diffuseColor.rgb = mix(diffuseColor.rgb, uBase, max(skinThin, 0.6 * smoothstep(0.012, 0.035, max(length(skinGoX), length(skinGoY)))));
float skinBare = max(skinN.b * 2.0 - 1.01, 0.0), skinGrime = max(1.0 - skinN.b * 2.0, 0.0);
vec4 skinSheen = texture2D(uGrain, skinAt * vec2(0.21, 0.05));
float skinNear = 1.0 - smoothstep(0.006, 0.0125, skinPx), skinBrush = 0.0, skinGrain = 0.0;
// (round 19: no large sheet is one tone. Broad drifts, warmer where they are pale and cooler where they are dark, and thin tracks where rain has run, all along the airflow; less on a gloss coat)
float skinHand = (skinSheen.r - 0.5) * min(1.0, 0.45 + 0.6 * roughness), skinRun = max(1.0 - skinSheen.b * 6.5, 0.0);
diffuseColor.rgb *= 1.0 + skinHand * vec3(0.30, 0.26, 0.17) - skinRun * vec3(0.045, 0.05, 0.055) * min(1.0, roughness);
float skinFoul = skinSheen.g;      // (how much dirt lies in a seam here: it comes and goes, by the metre and, close by, by the hand)
if (skinNear > 0.0) {
  // (the grain, dots of 2 mm, was read from any distance, and from the chase view its average is nothing: that look is saved there)
  float d256 = log2(max(skinPx * 256.0, 0.004));
  vec4 skinFine = textureLod(uGrain, skinAt * vec2(1.9, 1.2), max(d256 + 0.7, 0.0));
  skinGrain = (skinFine.a - 0.5) * skinNear; skinFoul = mix(skinFoul, 0.45 * skinFoul + 0.55 * skinFine.g, skinNear);
  diffuseColor.rgb *= 1.0 + skinGrain * 0.05;
  float skinDrawn = textureLod(uGrain, skinAt * vec2(5.3, 0.31), d256 + 2.4).r - 0.5; skinBrush = skinDrawn * uCoat.w * skinNear;
  float skinSeam = skinGrime; skinGrime *= mix(1.0, 1.25 * smoothstep(0.32, 0.62, skinFoul), skinNear);
  diffuseColor.rgb *= (1.0 - 0.34 * smoothstep(0.15, 0.36, skinGrime) * skinNear) * (1.0 + skinBrush * 0.34);
  // (round 26: the joint itself, a dark hair in the middle of each seam the painter drew for THIS aircraft: there the sheet of bumps is level between its two slopes, which is known to a millimetre though a dot of
  // the sheet is fourteen. Round 25 had joints on a grid of its own, the same on all twenty, and they ran across the painted panels. Round 27: the hair is there where no dirt lies too, only fainter: from three metres hardly one was left)
  vec2 slopeN = skinN.xy * 2.0 - 1.0; diffuseColor.rgb *= 1.0 - 0.52 * skinNear * smoothstep(0.08, 0.24, skinSeam) * (1.0 - smoothstep(0.02, 0.09 + 9.0 * skinPx, length(slopeN)));
  if (uCoat.z > 0.01) {
    vec2 bayN = skinAt * vec2(2.78, 2.0), rib = floor(bayN + 0.5), cellN = floor(bayN), to = abs(bayN - rib) * vec2(0.36, 0.5), at = abs(fract(skinAt * 29.0) - 0.5) / 29.0;
    // (each length of a frame has its own: none where the sheet is glued, dark with dirt or rubbed bright)
    vec2 own = fract(sin(vec2(dot(vec2(rib.x, cellN.y), vec2(12.99, 78.23)), dot(vec2(cellN.x, rib.y), vec2(39.35, 11.14)))) * 43758.5);
    vec2 far = vec2(length(vec2(to.x, at.y)), length(vec2(at.x, to.y))), e = vec2(0.0042 - 0.55 * skinPx, 0.0042 + 0.55 * skinPx);
    vec2 head = (1.0 - smoothstep(e.x, e.y, far)) * step(0.45, own) * min(1.0, 0.0045 / skinPx) * uCoat.z * skinNear;
    vec2 shade = mix(vec2(-0.42), vec2(0.30), step(0.86, own));
    diffuseColor.rgb *= 1.0 + dot(head, shade);
  }
}
else skinGrime *= clamp(skinFoul * 2.8 - 0.55, 0.4, 1.3);
diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.5 * skinGrime), vec3(0.47, 0.475, 0.48) * min(1.0, 0.28 + 3.6 * diffuseColor.g), skinBare * 0.75);      // (on a dark coat what shows through is primer and dull metal: as pale as on a grey one it was a row of white dots)
if (uSoak > 0.0) diffuseColor.rgb *= 1.0 - 0.24 * uSoak * smoothstep(0.015, 0.16, dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)));      // (wet paint is darker, and shines: see the roughness below. What is nearly black already has no light left in it to lose)`;
const SKIN_NORMAL = /* glsl */`
{
  vec2 lean = skinN.xy * 2.0 - 1.0, bay = skinAt * vec2(2.78, 2.0), cell = floor(bay); bay = (bay - cell) * 3.14159265;
  float swell = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5); swell = (swell * swell * 1.3 - 0.12) * 0.042 * (1.0 - smoothstep(0.05, 0.16, skinPx));
  vec2 si = sin(bay), sw = si * cos(bay) * si.yx * si.yx * swell;
  lean += skinFin ? sw.yx : sw;
${WORN_LEAN}
  normal = normalize(tbn * vec3(lean * normalScale, sqrt(max(0.05, 1.0 - dot(lean, lean)))));
  // (JETS, round 27: a rounded edge thinner than a dot keeps its own normal, which is nearly that of the sheet beside it. Round 25 turned it toward the eye: from behind, no sun and no sheen falls on
  // that, and every aircraft wore a dotted black line round wings, fins and mouths, a dot for each step of the edge. What it was for, one dot of such an edge catching the lamp, is skinThin in FILM)
${WORN}
}`;
// (`uAgainst`, round 23: how much the camera looks into a low sun or moon past this aircraft, 0 to 1. The side it sees is the dark one: it was as pale as the haze behind it,
// a mauve ghost before the sunset. So it gets a good deal less of the sky, and what the sun does along its edges, where it grazes the skin, is a line of light)
const PAINT_SKY = 'reflectedLight.indirectDiffuse *= uInk.w;\nif (uAgainst > 0.0) { float edge = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); edge *= edge; edge *= edge; reflectedLight.directSpecular *= 1.0 + 5.0 * uAgainst * edge * edge; }';
// (round 26) Two things real paint does and ours did not, which is why it was a flat shape from the chase camera.
// A matt coat is chalk under a thin film: it gives back a few hundredths of the sky whatever its colour (that is why a black aircraft at noon is grey, blue above and pale from
// the sea below), and along the skin, where one looks at it slantwise, a good deal more: so a wing pales as it rolls away. three.js gives a rough surface hardly any of either.
// A satin or waxed coat has a clear skin that mirrors by itself, sharper than the paint under it: the horizon lies in it as a line, pale sky over dark sea, and runs round body and wings in a roll.
// And the sun: besides the broad shine there is a small sharp one, a line as wide as a hand that runs over a round back and along the edges as the aircraft rolls; each sheet of the skin leans a little
// (`tone`), so both lines break at the joints. Little on a matt coat, all of it on wax.
const FILM = /* glsl */`
{ float mattK = smoothstep(0.42, 0.78, roughnessFactor), paintK = 1.0 - smoothstep(0.5, 0.8, metalnessFactor), slantK = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), s4 = slantK * slantK; s4 *= s4;
  float lineK = mix(1.0, 0.3 + 1.5 * smoothstep(-0.09, 0.05, viaUp), uVeilOn);
  float shadeK = reflectedLight.indirectDiffuse.g / (reflectedLight.indirectDiffuse.g + reflectedLight.directDiffuse.g + 1e-4);      // (1 in the shade, a third in full sun: there the sun drowns it, and a back that had both was one pale sheet without its pattern. And four tenths of it indoors: the hall's pale floor made black and gold a dusty grey)
  reflectedLight.indirectSpecular *= 1.0 - inkK * (0.62 - 0.36 * s4); reflectedLight.directSpecular *= 1.0 - 0.4 * inkK;
  reflectedLight.indirectSpecular += radiance * ((1.0 - 0.46 * inkK) * paintK * shadeK * uInk.y * mix((0.02 + 0.40 * s4 * slantK) * lineK, 0.10 * max(0.2, 1.0 - 3.2 * diffuseColor.g) + 0.20 * s4, mattK));
#if NUM_DIR_LIGHTS > 0
  if (directLight.color.r + directLight.color.g + directLight.color.b > 0.0) reflectedLight.directSpecular += directLight.color * (uDay.x * (0.5 + 0.5 * uVeilOn) * (1.0 - 0.85 * mattK * paintK) * (0.08 + 0.50 * skinSheen.r) * exp2(-720.0 * (1.0 - dot(normal, normalize(directLight.direction + geometryViewDir)))));
  // (round 27: a rounded edge thinner than a dot covers a part of that dot, so it gives a part of its light: against a low sun every front edge was a string of bright beads)
  reflectedLight.directSpecular *= 1.0 - 0.9 * skinThin; reflectedLight.directDiffuse *= 1.0 - (0.15 + 0.65 * uAgainst) * skinThin;
#endif
}`;
const COAT0 = [0.5, 0.2, 0, 0.3];
function withScorch(m, U, grain = { value: null }, soak = { value: 0 }, worn = new Worn(), glow = new SkinGlow(), against = { value: 0 }) {
  const veiled = m.onBeforeCompile, coat = m.userData.coat = { value: new THREE.Vector4(...COAT0) }, ink = m.userData.ink = { value: new THREE.Vector4(0, 1, 1, 1) };
  m.onBeforeCompile = sh => {
    veiled(sh); sh.uniforms.uCoat = coat; sh.uniforms.uInk = ink;
    // (paint: a matt finish gives back less of the sky's PICTURE, not less of its light. Its `shine` took both, so every matt coat went black in its own shade
    // and under a storm, round 17; and what a sky's grade holds back of the sky's light, made for a skin half metal, is let through to it for the most part.)
    sh.fragmentShader = sh.fragmentShader.replace('reflectedLight.indirectDiffuse *= uShine * uDay.y;', PAINT_SKY).replace(BELOW_LIGHT, BELOW_LIGHT + FILM).replace('reflectedLight.indirectSpecular *= uShine * (0.5 + 0.5 * uDay.y);', 'reflectedLight.indirectSpecular *= uInk.z;');      // (and a matt coat under water is no longer matt: it gives back the whole sky. Round 23: 0.62 of it, for the surroundings are laid on two to three times as bright as they are, as fill light, and a wet back that mirrored them so was whiter than the sky)
    sh.uniforms.uHurt = U; sh.uniforms.uWound = U.wounds ?? new Hurt().wounds; sh.uniforms.uGrain = grain; sh.uniforms.uSoak = soak; sh.uniforms.uAgainst = against; sh.uniforms.uWorn = worn.worn; sh.uniforms.uNose = worn.nose; sh.uniforms.uGlowAt = glow.at; sh.uniforms.uGlowTo = glow.to; sh.uniforms.uGlowCol = glow.col; sh.uniforms.uGlowOn = glow.on;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHurtAt; attribute vec3 aHome;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHurtAt = position + aHome;');
    sh.uniforms.uBase = m.userData.tone ??= { value: new THREE.Color(0x7c8186) };      // (the coat's tone, a shade darker, as the strips in the gaps have it: withSlits)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBase;\n' + HURT_PARS + SKIN_PARS + WORN_PARS + GLOW_PARS)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + GLOW)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + SKIN + HURT)
      .replace('#include <normal_fragment_maps>', SKIN_NORMAL)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat skinSoft = min(1.0, roughness); roughnessFactor = mix(clamp(roughnessFactor + ((skinSheen.g - 0.5) * 0.42 + skinGrain * 0.12) * skinSoft + skinGrime * 0.2, 0.24 * mix(skinSoft, 1.0, smoothstep(0.02, 0.07, skinPx)), 1.0), 0.32 * skinSoft, skinBare);\nroughnessFactor = clamp(mix(roughnessFactor, uCoat.x + (skinSheen.g - 0.5) * 0.3, skinOther * (1.0 - skinBare)) + skinBrush * 0.55, 0.06, 1.0);\nif (uSoak > 0.0) { float far = smoothstep(0.012, 0.03, skinPx); roughnessFactor = mix(roughnessFactor, mix(0.13 + 0.22 * skinSheen.g, 0.27 + 0.08 * skinSheen.g, far), uSoak * mix(0.70 + 0.30 * smoothstep(0.35, 0.6, skinSheen.r), 0.95, far)); }\n' + HURT_ROUGH)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(mix(metalnessFactor, uCoat.y, skinOther) * (1.0 - 0.6 * skinGrime), 0.85, skinBare);\n' + HURT_METAL + PALE_INDOORS);
  };
  m.customProgramCacheKey = () => 'veil-skin';
  return m;
}

// ---------------------------------------------------------------- the showroom
// What a photographer's studio shows in polished paint and glass: one big soft light overhead, a band of light
// all round at shoulder height (it draws a line down a fuselage from any side), dim walls and a dark floor.
function makeStudioEnvironment(renderer) {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        // (x is the aircraft's right, z its tail: render() turns the surroundings with it)
        // The big light overhead is one long soft box down the length of the aircraft, as a car is photographed: it lays
        // a single long highlight along the back. A crisp edge and thin ribs, so that in glass and polished paint it is
        // a shape with lines in it that slides as the eye moves
        vec2 r = d.y > 0.02 ? d.xz / d.y : vec2(9.0);
        float top = (1.0 - smoothstep(0.62, 0.68, abs(r.x))) * (1.0 - smoothstep(2.5, 2.65, abs(r.y + 0.3)));
        top *= 0.30 + 0.70 * smoothstep(0.012, 0.034, abs(mod(r.y, 0.66) - 0.33));
        // low strips to either side, the left the stronger, so one flank is modelled and the other falls away; and one behind
        float az = d.x / max(length(d.xz), 1e-4);
        float low = 1.0 - smoothstep(0.05, 0.13, abs(d.y - 0.24));
        float band = low * (smoothstep(0.62, 0.86, -az) + 0.35 * smoothstep(0.70, 0.90, az));
        float rim = (1.0 - smoothstep(0.05, 0.10, abs(d.y - 0.34))) * smoothstep(0.80, 0.90, d.z / max(length(d.xz), 1e-4));
        float wall = 0.022 + 0.05 * smoothstep(-0.1, 0.5, d.y);
        // (below: the lit floor round the aircraft, bouncing a little light up at the belly and the legs)
        vec3 under = vec3(0.02) + vec3(0.15, 0.155, 0.165) * smoothstep(-0.12, -0.85, d.y);
        gl_FragColor = vec4(vec3(1.0, 0.97, 0.93) * top * 2.3 + vec3(0.86, 0.93, 1.0) * (band * 1.7 + rim * 4.0) + vec3(0.8, 0.87, 1.0) * wall + (d.y < 0.0 ? under : vec3(0.0)), 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), mat));
  const pmrem = pmremFor(renderer);
  const rt = pmrem.fromScene(scene, 0, 0.1, 200);
  restBlur(pmrem); mat.dispose();
  return rt.texture;
}
// What the aircraft stands over in the showroom: dark walls all round (they hide the world outside), a polished
// floor that fades into them, and a soft pool of shadow right under the aircraft. All of it is drawn with the jet,
// in the jet's own picture: no pass is added.
function makeStage() {
  const group = new THREE.Group(); group.name = 'stage';
  const wall = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,      // (it writes depth: whatever the game draws after the jet, far off, stays behind the wall)
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        // a big dark hangar: a wash of cool light low on the far wall, bright behind the aircraft and gone at the sides, cut by
        // the pillars that stand in front of it, and the faint line of the roof beams above. No light, only a painted wall
        float round = atan(d.x, -d.z) * 3.8197186, bay = abs(fract(round) - 0.5) * 2.0;      // (24 bays; 1 at a pillar)
        float wash = exp(-abs(d.y - 0.02) * 7.0) * (0.45 + 0.55 * cos(round * 0.2617994 * 2.0)) * (0.72 + 0.28 * sin(floor(round) * 12.9898));
        float pillar = smoothstep(0.84, 0.90, bay) * smoothstep(0.62, 0.40, d.y);
        float beams = smoothstep(0.90, 0.97, abs(fract(length(d.xz) / max(d.y, 0.05) * 1.6) - 0.5) * 2.0) * smoothstep(0.16, 0.30, d.y) * smoothstep(0.75, 0.45, d.y);
        vec3 c = vec3(0.007, 0.0085, 0.0115) + vec3(0.150, 0.176, 0.215) * wash * (1.0 - 0.72 * pillar) + vec3(0.012, 0.014, 0.018) * beams;
        gl_FragColor = vec4(c * (d.y < 0.0 ? 0.55 : 1.0), 1.0);
      }`,
  }));
  wall.renderOrder = -20; wall.frustumCulled = false;
  const soft = stops => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, v] of stops) gr.addColorStop(at, `rgb(${v},${v},${v})`);
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(38, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
    color: 0x15171b, roughness: 0.42, metalness: 0, alphaMap: soft([[0, 255], [0.28, 255], [0.6, 110], [0.9, 0], [1, 0]]), transparent: true, opacity: 0.9,
    // a soft pool of light on the floor round the aircraft (the pool of shadow lies over its middle): the legs and
    // the belly stand against it from a low look. It is the floor's own glow: no light and nothing drawn is added.
    emissive: 0xc4d2ff, emissiveIntensity: 0.028, emissiveMap: soft([[0, 255], [0.2, 240], [0.36, 110], [0.55, 0], [1, 0]]),
  }));
  // (a polished floor gives back more the lower one looks along it: the reflection under it shows through more;
  // and the lamps' own glare is left out: a bare round blot on the floor in front of the aircraft)
  floor.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight -= reflectedLight.directSpecular; diffuseColor.a *= mix(0.72, 0.98, smoothstep(0.05, 0.6, dot(normal, normalize(vViewPosition))));\n#include <opaque_fragment>'); };
  floor.receiveShadow = true; floor.renderOrder = -3;
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    color: 0x000000, alphaMap: soft([[0, 255], [0.35, 190], [0.7, 60], [1, 0]]), transparent: true, depthWrite: false, opacity: 0.62,
  }));
  pool.renderOrder = -2;
  // a small dark patch where each tyre meets the floor (one mesh drawn once for all of them; _park places them)
  const wheels = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    color: 0x000000, alphaMap: soft([[0, 255], [0.3, 220], [0.65, 70], [1, 0]]), transparent: true, depthWrite: false, opacity: 0.88,
  }), 8);
  wheels.count = 0; wheels.renderOrder = -1.5; wheels.frustumCulled = false; wheels.name = 'wheel-shadows';
  group.add(wall, floor, pool, wheels);
  return { group, wall, floor, pool, wheels };
}
// everything at rest: what turns the moving parts of a parked aircraft
// (and the undercarriage down: a parked aircraft stands on its wheels)
const REST = { pitch: 0, roll: 0, yaw: 0, sweep: 0, brake: 0, flap: 0, thrust: 0, gear: 1, bay: 1, hook: 0, squat: 0, bar: 0, press: 0, dip: 0, spin: 0, spinN: 0, fold: 0, trait: 0 };          // (the weapon bay stands open, so its missiles are seen)
const UP = new THREE.Vector3(0, 1, 0), ACROSS = new THREE.Vector3(1, 0, 0);
// How many painted sets are kept on the graphics card for going back to (see setPaint).
// One point of colour, of finish and of level skin: what an aircraft wears while its own sheets are being painted.
function primer(anisotropy) {
  const dot = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.anisotropy = anisotropy; t.needsUpdate = true; return t; };
  const map = dot(136, 141, 146); map.colorSpace = THREE.SRGBColorSpace;
  return { map, orm: dot(0, 108, 138), normal: dot(128, 128, 128) };
}
const KEEP = 2;      // (the lead, at the round 5 merge: 3 sets were 144 MB on the card, too much to risk on a phone nobody has measured)
// Spray off the sea: none from this height up, and all of it from this height down (metres over the water)
const SPRAY_TOP = 78, SPRAY_FULL = 44;
// The two ribbons of a wake: how wide each starts (half its width, metres), how much wider it gets, over how many
// points its head fades in, and how opaque it is at its strongest. Thin and soft on purpose (see the constructor).
const SPRAY = { thin: 1.6, spread: 30, lead: 10, alpha: 0.10, rope: 0.875 }, FURROW = { thin: 1.2, spread: 7, lead: 10, alpha: 0.3 };
const wakeTrail = k => { const t = new Trail(48, k.thin, k.spread, k.rope); t.lead = k.lead; return t; };
// How strongly the studio's lights reflect (an odd number on purpose: render() tells by it whether the scenery
// has put a sky's own strength back while the showroom is open).
const STUDIO_ENV = 1.6375;
const _turn = new THREE.Euler(), _nose = new THREE.Vector3();
export const WAY_LAMP = { dusk: 2.1, dawn: 1.2, rainbow: 1.2, front: 1, night: 2.2, mist: 9, overcast: 1, storm: 1.5, noon: 0 };      // (Jet._wayLamp; in mist he stands before the bright haze round the sun, and the picture is exposed for that: it takes far more)

// ---------------------------------------------------------------- stores
// The missile for a rail until the shape bots' own (src/aircraft/stores.js) has loaded, or if it never does.
function standInStore(kind) {
  const long = kind === 'long', geo = buildMissileShape(long ? 'long' : 'short');
  return { geo, length: long ? 4.2 : 2.9, radius: long ? 0.1 : 0.064, hang: (long ? 0.1 : 0.064) + 0.07 };
}

// ---------------------------------------------------------------- materials
// Every kind of surface a model can name. `veil` adds the jet's own handling of cloud and sunlight to a material
// (the model viewer passes one that changes nothing); `paint` is the three sheets from paintJet.
// The pilot is one piece (helmet and shoulders): everything within a helmet's reach of `uHead` is the pale,
// glossy helmet, the rest a dull olive flying suit with a dark harness across it.
function makePilot(veil, head) {
  const m = veil(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.0, roughness: 0.5, emissive: 0x22382d, emissiveIntensity: 0 }));
  const veiled = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    veiled(sh);
    sh.uniforms.uHead = head;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPilot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPilot = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPilot; uniform vec3 uHead;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float helmet = 1.0 - smoothstep(0.17, 0.185, distance(vPilot, uHead));
          float strap = step(0.045, abs(abs(vPilot.x - uHead.x) - 0.1)) * 0.6 + 0.4;
          diffuseColor.rgb = mix(vec3(0.16, 0.17, 0.11) * strap, vec3(0.62, 0.64, 0.61), helmet); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.85, 0.3, 1.0 - smoothstep(0.17, 0.185, distance(vPilot, uHead)));`);
  };
  m.customProgramCacheKey = () => 'veil-pilot';
  return m;
}

// The dark strips down in the gaps round a control surface are 14 mm wide: thinner than a pixel from the chase view, where
// a pixel hits one or misses it, and the hinge line broke into black dots. `markSlits` (jet-mount.js) marks them, and
// here a strip takes the paint's own colour (`tone`) as the gap shrinks under a pixel: the painted hinge line, which the
// sheet's smaller copies soften properly, is what is left. (Round 19: close to, a gap is painted inside as well, in its own shadow: a third of the paint, not black.)
function withSlits(m) {
  const veiled = m.onBeforeCompile;
  m.userData.tone = { value: new THREE.Color(0x7c8186) };
  m.onBeforeCompile = sh => {
    veiled(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - 0.8 * slit; roughnessFactor = mix(roughnessFactor, 0.7, slit);');      // (round 18: it kept the dark metal's own half-metal, and stayed a black bead)
    sh.uniforms.uTone = m.userData.tone;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSlit; varying float vSlit; varying vec2 vDuct;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSlit = aSlit; vDuct = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSlit; varying vec2 vDuct; uniform vec3 uTone; float slit;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + DUCT)      // (down an intake: aircraft/duct-look.js)
      .replace('#include <map_fragment>', '#include <map_fragment>\nslit = vSlit * mix(0.3, 1.0, smoothstep(0.004, 0.011, length(cross(dFdx(vVeilWorld), dFdy(vVeilWorld))) / max(length(dFdx(vVeilWorld)), 1e-5))); diffuseColor.rgb = mix(diffuseColor.rgb, uTone, slit);');
  };
  m.customProgramCacheKey = () => 'veil-slits';
  return m;
}

function makeMaterials(veil, paint, petals, head = { value: new THREE.Vector3(0, 0.86, -4.8) }, hurt = { value: 0 }, day = { value: new THREE.Vector2(1, 1) }, grain = { value: null }, soak = { value: 0 }, worn = undefined, rings = ringUniforms(), glow = undefined, tub = tubPlace(), against = undefined) {
  // (`own`: takes its envMapIntensity as its own share of the surroundings' light, see withVeil)
  const own = m => { m.userData.shine = true; m.userData.day = day; return veil(m); };
  // (the pipes' picture is painted in the metal's true colours since round 16: nothing to lift)
  const burnt = new THREE.Color().setRGB(1, 1, 1);
  const look = glassLook();                                  // (both kinds of glass share one coating)
  const skin = withScorch(own(new THREE.MeshStandardMaterial({
    map: paint.map, roughnessMap: paint.orm, metalnessMap: paint.orm, normalMap: paint.normal,
    roughness: 1, metalness: 1, envMapIntensity: 1.0,
  })), hurt, grain, soak, worn, glow, against);
  // The cockpit opening is painted with a low alpha (see paintJet). From the pilot's seat it is cut out of the
  // skin (alpha under 0.5 goes); from outside it stays, as the dark floor under the glass. See render().
  skin.alphaTest = 0.15;
  withRibs(skin);                                            // (bare metal inside the holes: src/aircraft/hurt.js)
  withTub(skin, tub);                                        // (what is seen of the cockpit through the glass: src/aircraft/tub-look.js)
  const some = (m, k) => { m.userData.nook = k; return m; };      // (takes only a part of the shade in corners: src/nooks.js)
  const dark = some(withSlits(veil(new THREE.MeshStandardMaterial({ color: 0x0d0e10, metalness: 0.55, roughness: 0.4 }))), 0.65);      // (JETS, round 25: a duct darkens inward by its own paint, and took the shade in corners on top: black from the lip on)
  skin.userData.tone = dark.userData.tone;
  return {
    skin,
    // blades, probes, visors: dark, but lit like everything else (unlit they read as holes against a bright sky)
    dark,
    // the canopy: glass you see into. One for an aircraft that brings its own frame, one with a frame painted on.
    canopy: makeGlass(veil, null, look), canopyFramed: makeGlass(veil, paintCanopy(), look),
    nozzles: some(withPetals(own(new THREE.MeshStandardMaterial({ map: paintNozzle(), color: burnt, metalness: 0.9, roughness: 0.48, side: THREE.DoubleSide })), petals), 0.45),
    bores: some(withPetals(own(new THREE.MeshStandardMaterial({ color: 0x1b1614, metalness: 0.2, roughness: 0.9, envMapIntensity: 0.3 })), petals), 0.45),
    // under the glass: the canopy's frame, the seat, and a pilot in a pale helmet
    // (round 20: of both sides, for one looks through the glass at the inside of its far half, which was only its two rims, two dotted lines)
    frame: withSeal(own(new THREE.MeshStandardMaterial({ color: 0x121417, metalness: 0, roughness: 0.82, envMapIntensity: 0.6, side: THREE.DoubleSide })), dark.userData.tone),      // (dark and matt, so the glass is the bright thing)
    seat: Object.assign(some(makeSuit(own), 0.6), { emissive: new THREE.Color(0x0b110e) }),      // (the pilot's own program: src/aircraft/seat-show.js says what is what by its `uv`. A material of its own, so that the seat stays when he has left)
    pilot: some(makeSuit(own), 0.6),
    // formation-light strips: pale and dull by day, glowing when the sky is dark (see render)
    lights: veil(new THREE.MeshStandardMaterial({ color: 0x8a9076, metalness: 0, roughness: 0.5, emissive: 0xc8ff9a, emissiveIntensity: 0 })),
    // the kill marks beside the cockpit: flat paint on a strip that lies on the skin (src/jet-tally.js)
    tally: own(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.6, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    // the undercarriage: legs, hubs and the insides of doors in satin pale grey metal; tyres in matt black rubber
    gear: withGear(own(new THREE.MeshStandardMaterial({ color: 0xb4b9bf, metalness: 0.7, roughness: 0.42 }))),      // (dirt, grease, chrome, stripes: gear-look.js)
    tyre: withGear(own(new THREE.MeshStandardMaterial({ color: 0x0c0c0d, metalness: 0, roughness: 0.93, envMapIntensity: 0.5 }))),
    // a pusher's blades, and the ring they are smeared into as they go faster (src/aircraft/rings.js)
    blade: some(bladeMaterial(own, rings), 0), blur: some(blurMaterial(own, rings), 0),
  };
}

// The canopy's frame: outside it wears the coat, a shade darker, as a real one does (black all over, it was a line drawn round the glass with a pen), and the black against glare
// inside. And the black seal round the glass, let go into the paint beside it where a dot is wider than it is (`markSeal`, jet-mount.js, says which and how wide).
function withSeal(m, tone) {
  const veiled = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    veiled(sh); sh.uniforms.uTone = tone;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSeal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeal = uv.y > 1.5 ? uv.x : 0.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSeal; uniform vec3 uTone;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat frameFar = smoothstep(0.012, 0.035, max(length(dFdx(vViewPosition)), length(dFdy(vViewPosition))));\nif (vSeal > 0.0) { vec3 a = dFdx(vVeilWorld), b = dFdy(vVeilWorld); float dot1 = length(cross(a, b)) / max(max(length(a), length(b)), 1e-6); diffuseColor.rgb = mix(uTone, diffuseColor.rgb, smoothstep(0.4, 1.8, vSeal / max(dot1, 1e-5))); }\nelse diffuseColor.rgb = gl_FrontFacing ? mix(diffuseColor.rgb, uTone, 0.72 + 0.18 * frameFar) : mix(diffuseColor.rgb * 1.6, uTone, 0.60 * frameFar);')      // (round 27: its black inside, from the chase camera, was a broken black line round the glass)
      // (round 28: and from there it takes as much of the sky's light as the coat beside it: on the side away from the sun six tenths of that was black, a row of black dots along every hoop)
      .replace('indirectDiffuse *= uShine * uDay.y; reflectedLight.indirectSpecular *= uShine *', 'indirectDiffuse *= uShine * (1.0 + 2.6 * frameFar) * uDay.y; reflectedLight.indirectSpecular *= uShine * (1.0 + 2.6 * frameFar) *');
  };
  m.customProgramCacheKey = () => 'veil-seal';
  return m;
}

// One aircraft as the game paints it, standing still: for the model viewer, which needs no world or sky.
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/jet.js:lookPreview shots/x.png '{"args":["sf26",{"paint":"grey"}],"ownMaterials":true}'
// opts: paint (a scheme's id from paint.js, or a scheme), input (what turns the moving parts, see poseOf), dark (0 to 1: light strips), gear ('made-up')
export async function lookPreview(id, opts = {}) {
  const { paintFor } = await import('./paint-own.js'); await wantShape(id);
  // (`gear: 'made-up'` puts the look tests' made-up undercarriage on; `input: { gear: 1 }` lets any gear down)
  const model = opts.gear === 'made-up' ? madeUpGear(buildAircraft(id)) : buildAircraft(id);
  const scheme = typeof opts.paint === 'string' ? paintFor(opts.paint, id) : opts.paint ?? {};
  const paint = paintJet({ capabilities: { getMaxAnisotropy: () => 8 } }, scheme, null, outlinesOnSheet({ ...model.paint, gun: gunPlan(model), glass: glassPlan(model), gear: gearPlan(model), side: sidePlan(model) }));
  // (no cloud and no showroom floor in the viewer, but the slits between the nozzles' plates ask where they are in the world)
  const plain = m => { m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVeilWorld;').replace('#include <project_vertex>', '#include <project_vertex>\nvVeilWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVeilWorld;');
  }; return m; };
  const petals = { uPipe: { value: [0, 1, 2, 3].map(i => (model.anchors.flames[Math.min(i, model.anchors.flames.length - 1)] ?? new THREE.Vector3(0, 0, 99)).clone()) }, uPinch: { value: opts.pinch ?? 0.2 }, uPinchFrom: { value: pinchFrom(model) }, uMetal: { value: new THREE.Vector3(...metalOf(model.id)) }, uHot: { value: new THREE.Vector2(opts.boost ?? 0, opts.boost ?? 0) } };
  const hurt = new Hurt(opts.hurt ?? 0); hurt.fit(opts.spots ?? hurtSpots(model));
  const rings = ringUniforms(); rings.uFast.value = opts.fast ?? 0; rings.uRound.value = opts.input?.turn ?? 0;      // (`fast`: a pusher's blades, 0 to be counted, 1 a blur)
  const mats = makeMaterials(plain, paint, petals, { value: (model.anchors.head ?? model.anchors.eye).clone() }, hurt, undefined, { value: makeNoise2D() }, { value: opts.wet ?? 0 }, new Worn().set(opts.worn), rings);
  finishSkin(mats.skin, scheme, model.paint);
  // (that asks whether it stands in the showroom, which only the game's own veil says: out of doors, here)
  { const m = mats.skin, was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); if (!/uVeilOn;/.test(sh.fragmentShader)) sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'const float uVeilOn = 1.0;\nvoid main() {'); }; }
  mats.lights.emissiveIntensity = 1.3 * (opts.dark ?? 0);
  if (!model.parts.frame) mats.canopy = mats.canopyFramed;
  const glow = makeGlow();
  const body = mountAircraft(model, mats, glow);
  poseMovers(model, body.movers, opts.input ?? {}, {});
  // (the viewer draws what is hidden as well: the shut doors over the wheels stood out as red lines, and a ring nobody has blurred as a black disc)
  for (const m of body.movers) if (!m.mesh.visible) m.mesh.removeFromParent();
  if (!opts.fast) for (const m of [...body.group.children]) if (m.material === mats.blur) m.removeFromParent();
  if (body.mesh.canopy) body.mesh.canopy.renderOrder = 1;
  // (no flames here: the viewer bakes every piece's place into its shape, which a plume cannot take. See them with
  // tools/jetlookroom.mjs, in the game's own light.)
  const b = opts.boost ?? 0;
  hotIron(glow.color, b); petals.uPinch.value *= 1 - b;
  if (opts.record) { const t = new Tally(mats.tally); t.refresh(opts.record, model, scheme); t.near(500, false); body.group.add(t.mesh); }      // (the kill marks of a pilot's record)
  if (opts.shock) {                                          // the collar of mist at the speed of sound
    const c = makeCollar(); c.name = 'collar'; c.visible = true; c.material.uniforms.uAmount.value = opts.shock;
    c.position.set(0, 0, (model.size.box.min.z + model.size.box.max.z) / 2 + 1.2); c.scale.setScalar(model.size.span / 13.4);
    body.group.add(c);
  }
  if (opts.mist) {                                           // the mist over the wings in a hard pull
    const v = makeVapour(); v.name = 'mist'; v.visible = true; v.material.uniforms.uAmount.value = opts.mist;
    if (vapourGeometry(v.geometry, mistOf(model))) body.group.add(v);
  }
  return body.group;
}

// ---------------------------------------------------------------- the jet itself
export class Jet {
  // `start`: the aircraft to begin with, the one the pilot flies (main.js reads it from the record): the first jet is not built for nothing
  constructor(renderer, world, atmo, start = null) {
    this.atmo = atmo; this.sky = world ?? {};
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const model = buildAircraft(start ?? FIRST);
    // Bare primer until setPaint() has painted sheets of its own for the aircraft: one point each, of no weight. (Until round 12 this
    // was the first aircraft's full set, 48 MB on the graphics card and 36 in canvases, kept whatever was flown.)
    const paint = this.paint = primer(Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() ?? 1));
    this.renderer = renderer;
    this.paintId = null;                        // (nothing painted yet: the hangar puts the pilot's own on at start-up, else see render)
    // painted sheets kept for going back to, and the one being painted a little a frame (see setPaint)
    this.coats = new Map(); this.looks = new Map(); this.job = null; this.drawn = 0; this.lastDraw = -1e9;
    this.scene = new THREE.Scene();
    this.scene.environment = this.skyEnv = makeEnvironment(renderer, atmo);
    this.scene.environmentIntensity = 2.6;      // a little fill light, so the jet reads against a bright sky
    this.group = new THREE.Group();
    this.scene.add(this.group);

    const dot = () => { const t = new THREE.WebGLRenderTarget(1, 1, { count: 2, depthBuffer: false, type: THREE.HalfFloatType }); for (const x of t.textures) x.minFilter = x.magFilter = THREE.NearestFilter; return t; };      // (one dot; half floats, or the iris could not move by less than a step that is seen)
    this.probeRT = dot(); this.probeWas = dot();       // (two of them, turn about: each frame's reads the one before, _meter)
    this.probe = new Pass(PROBE_FRAG, { uSunDir: world.shared.uSunDir, uCamPos: world.shared.uCamPos, uJetPos: { value: new THREE.Vector3() }, uReach: { value: new THREE.Matrix3() }, uMistOn: { value: 0 }, uHill: { value: 0 }, uStruck: { value: 0 }, uSeen: { value: null }, uWasMist: { value: null }, uMeter: { value: 0 }, uOpen: { value: 1 }, uWas: { value: null }, uEase: { value: new THREE.Vector2(1, 1) }, ...world.field });
    this.moment = new Moment(); this.burnNow = 0;      // what else throws light: blasts, motors, lightning (src/moment.js)
    this.hill = 0; this.hillIn = 0;
    this.shared = { uCloudTex: { value: null }, uProbe: { value: this.probeRT.texture }, uVeilRes: { value: new THREE.Vector2(1, 1) }, uVeilOn: { value: 1 }, uGround: { value: new THREE.Vector3() }, uAloft: { value: new THREE.Vector3() }, uDeck: { value: new THREE.Vector3() }, uMist: { value: this.probeRT.textures[1] }, uMistOn: { value: 0 }, uMistAt: { value: new THREE.Vector3() }, ...(this.nooks = new Nooks()).uniforms, ...world.field };
    this.clearSky = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1); this.clearSky.needsUpdate = true;      // "nothing between the jet and the light", for the showroom
    // for everything further away than the player's own jet: enemies, missiles, smoke
    this.far = {
      uCloudTex: this.shared.uCloudTex, uVeilRes: this.shared.uVeilRes, uCloudDist: { value: null },
      uHaze: { value: new THREE.Vector3() }, uSmoke: { value: new THREE.Vector3(1, 1, 1) }, uSmokeSun: { value: new THREE.Vector3(1, 1, 1) }, uSmokeSky: { value: new THREE.Vector3(0.3, 0.3, 0.3) }, uFireK: { value: 1 }, uHazeB: world.haze ?? { value: 0 }, uMurk: this.shared.uMurk ?? { value: new THREE.Vector4() },
      ...(world.field?.uWeather ? { uFarMap: world.field.uWeather, uFarDrift: world.field.uDrift, uFarSun: world.shared.uSunDir, uFarLow: { value: 1400 }, uFarBelow: this.shared.uGround } : null),      // (clouds' shadows on them, light from below: withFar in effects.js)
    };

    const veil = m => withVeil(m, this.shared);
    this.glow = makeGlow(veil);
    this.petals = { uPipe: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, 0, 99)) }, uPinch: { value: 0 }, uPinchFrom: { value: 1.1 }, uMetal: { value: new THREE.Vector3(0.5, 0.2, 1) }, uHot: { value: new THREE.Vector2() } };
    // every kind of surface a model can name (anything else is drawn like skin)
    this.head = { value: new THREE.Vector3() };                  // the middle of the pilot's helmet, for the pilot's colours
    this.hurt = new Hurt();                                      // how scorched the skin is, 0 to 1 (the fight's damage)
    this.day = { value: new THREE.Vector2(1, 1) };                // how much of the sun and the sky the paint gives back (see render)
    this.flown = new Worn();                                      // salt, oil and frost on the skin (jet-worn.js)
    this.soak = { value: 0 };                                     // how wet the rain has made the skin, 0 to 1 (it dries a good deal slower than it wets)
    // (enemies and friends stand in the same light: withFar in effects.js. Their paint is mixed about half as light again
    // as the player's, so each sky takes a little more off it: `others` in src/grade.js)
    this.far.uDay = this.farDay = { value: new THREE.Vector2(1, 1) };
    this.mats = makeMaterials(veil, paint, this.petals, this.head, this.hurt, this.day, { value: world?.noise ?? null }, this.soak, this.flown, this.rings = ringUniforms(), this.lampGlow = new SkinGlow(), this.tub = tubPlace(), this.against = { value: 0 });
    this.veil = veil;
    this.own = m => { m.userData.shine = true; m.userData.day = this.day; return veil(m); };      // (as makeMaterials does for the jet's own surfaces)
    // (its flaps and rudders in one drawing, its legs in another: src/jet-join.js; the canopy's frame wears the legs' program)
    this.flex = new Flex(); this.skin = withMoves(this.mats.skin, places(this.flex.place)); withFlex(this.mats.dark, this.flex.place); withFlex(this.mats.lights, this.flex.place); const legs = places(this.flex.place); for (const k of ['gear', 'tyre', 'frame']) withMoves(this.mats[k], legs); withMoves(this.mats.blade);
    this.glass = { clear: this.mats.canopy, framed: this.mats.canopyFramed };

    // what the pilot sees around them, shown only in the cockpit view. It was built round the first jet's seat:
    // on another aircraft it moves with the pilot's eye (see _mount)
    this.cockpit = new Cockpit(veil, model.parts.canopy, world?.noise ?? null, this.shared.uProbe, this.day);
    this.cockpit.look.uSeatCoat = this.mats.dark.userData.tone;      // (its own tail in the mirrors wears the coat)
    this.cockpitShape = model.parts.canopy;     // (never given back: see _keepShapes)
    this.group.add(this.cockpit.group);

    this.flames = [];                           // as many as the aircraft has engines (made when first needed)
    this.burner = new Burner();                 // what the fire in them is doing (all engines together: src/plume.js)
    this.bend = new THREE.Vector2(); this.lastQuat = new THREE.Quaternion(); this.turnV = new THREE.Vector3();      // how the plume is left behind in a turn

    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 4, far: 80 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.035; this.sun.shadow.radius = 1.8;
    this.scene.add(this.sun, this.sun.target);

    this.trails = [new Trail(56, 0.045, 0.85), new Trail(56, 0.045, 0.85)];      // (threads, not ropes)
    for (const t of this.trails) t.fall = 3;
    // high up the engines leave a short white trail of their own, wider than the wingtips'
    this.contrail = new Trail(64, 0.5, 3.4, 0.875);
    // a damaged engine smokes: thin and grey at first, thick and black when the aircraft is nearly done for
    this.smoke = new Trail(48, 0.5, 3.0, 0.75); this.smokeAt = new THREE.Vector3(); this.smokeT = 0; this.sooty = 0;
    this.smoke.mesh.visible = false;
    for (const t of [...this.trails, this.contrail, this.smoke]) this.scene.add(t.mesh);
    // low over the sea at speed the jet drags a wake of white spray behind it, and a faint dark furrow on the water
    // under it: two ribbons, drawn only while there is any (`wet` is how strong, 0 to 1; `sprayT` how long it lingers)
    // (the flight model's lowest height is 40 m: that IS the low pass, so the wake is at its strongest there)
    // Thin and soft on purpose: seen from 40 m up a strong one reads as a white bar lying on the sea. It starts
    // narrow, comes in over ten points and is never more than a third opaque. `sprayOn = false` switches it off.
    this.spray = wakeTrail(SPRAY); this.furrow = wakeTrail(FURROW); this.wet = 0; this.sprayT = 0; this.sprayOn = true;
    this.furrow.mesh.renderOrder = -0.4; this.spray.mesh.renderOrder = -0.3;
    this.spray.mesh.visible = this.furrow.mesh.visible = false;
    this.scene.add(this.furrow.mesh, this.spray.mesh);
    this.lamps = makeLamps(this.flex.place); this.group.add(this.lamps);
    this.vapour = makeVapour(world?.noise ?? null, this.flex.place); this.group.add(this.vapour);
    this.collar = makeCollar(world?.noise ?? null); this.group.add(this.collar);
    // the afterburners light the tail (it shows at dusk and at night; by day the sun drowns it)
    // (it sits in the scene, not on the jet: hiding the jet must not change how many lights the shaders are built for)
    this.burn = new THREE.PointLight(new THREE.Color(1, 0.56, 0.30), 0, 13, 1.6);
    this.burnAt = new THREE.Vector3();
    this.scene.add(this.burn);
    this.dark = 0.7;                            // how dark the sky is, 0 (noon) to 1 (night): lamps and light strips
    this.film = false;                          // the take-off film was on at the last update (see update)
    this._v = new THREE.Vector3(); this._f = new THREE.Vector3();
    this.time = 0;
    this.scheme = null;
    this.inputs = new Inputs(); this.pose = {}; this.touch = new Touch();      // (touch: the legs as the wheels meet the ground)
    // the showroom's moving parts on show (see show): what is asked for, and the same easing as in flight
    this.shown = null; this.showIn = new Inputs(); this.pose2 = {};
    this.worn = [];                             // the aircraft whose shapes are on the graphics card, oldest first (see _mount)
    this.eye = new THREE.Vector3();
    this._m = new THREE.Matrix4();
    // the showroom. floorY is the floor's height in the world while it is on (the hangar's camera stays above it)
    // and null when it is off; floorAt and tilt say where the floor is in the aircraft's own coordinates.
    this.studio = false; this.stage = null; this.mirror = null; this.floorY = null; this.floorAt = -2; this.tilt = 0;
    this.shared.uFloorY = { value: 0 };
    this._q = new THREE.Quaternion(); this._s = new THREE.Matrix4(); this._si = new THREE.Matrix4();
    // what hangs on the rails: one drawn-many-times mesh a kind of store. `gone` counts each rail's seconds until its
    // missile is back; `told` is set once the fight sends its own news of the rails.
    this.stores = { build: null, mesh: {}, hang: {}, rails: [], kind: [], gone: [], next: 0, told: false };
    this._mount(model);
    // the showroom is built a moment after start-up, between frames, so the hangar's first opening does not wait for it
    // (and not in a flight, if he was quicker: it is a long frame. SMOOTH)
    let tries = 0;          // (nor while a slow chip still builds the title's shaders: the showroom's own would stand behind them all, and the page with it. Round 43)
    const build = () => { if (globalThis.document?.body?.classList?.contains('flying') || (tries++ < 24 && this.renderer?.info?.programs?.some(p => p.isReady && !p.isReady()))) return wait(); try { this._stage(); } catch (e) { console.warn('The showroom could not be built:', e?.message ?? e); } }, wait = () => setTimeout(build, 2500)?.unref?.();
    wait();
    this._storeKit(standInStore);
    // (the shape bots' stores arrive in their own file at the merge; until it is there, or if it fails, the stand-in
    // stays. The path is put together here so that the check of every import does not look for the file yet.)
    import('./aircraft/stores.js').then(m => { if (typeof m.buildStore === 'function') this._storeKit(m.buildStore); }).catch(() => {});
    // (the fight sends 'rail' (index, the kind fired) as a missile leaves and 'rail:load' (index) when that rail is
    // loaded again: a rail stays empty until it is told otherwise)
    // (rockets come from pods: they send 'rail' too, with their own name, and take no missile off the rail. The
    // fight's player.loaded is already right when the news goes out, and _stores reads it every frame where it is.)
    on('rail', (i, what) => {
      if (this.model?.anchors.rails?.[i]?.bay) this.inputs.openBay();          // (it leaves from inside: the weapon bay's doors open for it)
      else if (this.model?.anchors.rails?.[i]) this.flex.letGo(anchorNow(this.model, this.pose, this.model.anchors.rails[i], this._v).x);      // (and the wing springs up without it)
      this.stores.told = true;
      if (typeof what === 'string') { const L = game.combat?.player?.loaded; if (Array.isArray(L) ? L[i] !== false : what === 'cinder') return; }
      this._rail(i, typeof what === 'string' ? 1e9 : what);
    });
    on('rail:load', i => this._rail(i, true));
    on('launch', m => { const S = this.stores; if (!S.told && m?.mine && S.rails.length) this._rail(S.next++ % S.rails.length, 2); });
    this.tanks = new Tanks(this, game, on);          // (drop tanks from the take-off to the first fight)
    on('respawn', () => this.stores.gone.fill(0));
    on('begin', () => { this.stores.gone.fill(0); this.begun = performance.now(); this.paintNow(); this._thin(1); Painter.rest(); });      // flying never starts in half-painted sheets
  }

  // ---- stores. `build(kind)` gives { geo, length, radius } with its origin on the rail and its nose along -Z
  // (`hang`, the stand-in's own, is how far under the rail its middle line sits).
  _storeKit(build) {
    const S = this.stores;
    for (const kind of ['short', 'long']) {
      let made = null;
      try { made = build(kind); } catch (e) { console.warn(`No ${kind} store:`, e?.message ?? e); }
      if (!made?.geo?.isBufferGeometry) continue;
      if (!made.geo.attributes.normal) made.geo.computeVertexNormals();
      const tinted = !!made.geo.attributes.color;
      const old = S.mesh[kind];
      const mat = old?.material ?? withStore(this.own(new THREE.MeshStandardMaterial({ color: tinted ? 0xffffff : 0xcdd1d4, vertexColors: tinted, metalness: 0.25, roughness: 0.5 })));      // (sections, screws, small print: store-look.js)
      if (old) { this.group.remove(old); old.dispose?.(); mat.vertexColors = tinted; mat.color.set(tinted ? 0xffffff : 0xcdd1d4); mat.needsUpdate = true; }
      const mesh = new THREE.InstancedMesh(made.geo, mat, 12);
      mesh.name = 'stores-' + kind; mesh.count = 0; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
      this.group.add(mesh);
      S.mesh[kind] = mesh; S.hang[kind] = made.hang ?? 0;
    }
    S.build = build;
    this._hang();
    if (this.studio) this._park();              // (the reflection's missiles are made from these)
  }
  // which rail carries what on this aircraft: the outermost pair short-range missiles, every other pair long-range ones
  _hang() {
    const S = this.stores, rails = this.model.anchors.rails ?? [];
    const far = rails.reduce((a, r) => Math.max(a, Math.abs(r.x)), 0);
    S.rails = rails; S.kind = rails.map((r, i) => this.model.anchors.stores?.[i] ?? (Math.abs(r.x) > far - 0.05 ? 'short' : 'long')); S.gone = rails.map(() => 0); S.next = 0;
  }
  // News of a rail: (i) or (i, false) its missile has gone (back by itself in 3.2 s, the standard reload),
  // (i, seconds) gone for that long, (i, true) back now.
  _rail(i, state) {
    const S = this.stores;
    if (!(i >= 0 && i < S.gone.length)) return;
    S.gone[i] = state === true ? 0 : typeof state === 'number' && state > 0 ? state : 3.2;
  }
  // put a missile on every loaded rail, wherever the rail is now (a rail may ride a swinging wing)
  _bent(v) { v.y += this.flex.lift(v.x); return v; }      // (a place on a wing, where the wing has bent to)
  _stores(dt) {
    const S = this.stores, L = this.studio ? null : game.combat?.player?.loaded;
    // the fight says which rails are loaded, where it keeps one answer a rail; else this code's own clocks do
    const truth = Array.isArray(L) && L.length === S.rails.length && S.rails.length > 0;
    for (const k in S.mesh) S.mesh[k].count = 0;
    for (let i = 0; i < S.rails.length; i++) {
      if (truth) { S.gone[i] = 0; if (L[i] === false) continue; }
      else if (S.gone[i] > 0 && !this.studio) { S.gone[i] -= dt; if (S.gone[i] > 0) continue; }
      const kind = S.mesh[S.kind[i]] ? S.kind[i] : 'short', mesh = S.mesh[kind];
      if (!mesh || mesh.count >= 12) continue;
      anchorNow(this.model, this.pose, S.rails[i], this._v); this._v.y += this.flex.lift(this._v.x);      // (and up with the wing as it bends)
      // (a rail on a folded or an askew wing: its missile leans with the wing, hanging from the rail as before)
      const q = turnNow(this.model, this.pose, S.rails[i], this._qs ??= new THREE.Quaternion()), hang = (this._vh ??= new THREE.Vector3()).set(0, -S.hang[kind], 0).applyQuaternion(q);
      mesh.setMatrixAt(mesh.count++, this._m.makeRotationFromQuaternion(q).setPosition(this._v.x + hang.x, this._v.y + hang.y, this._v.z + hang.z));
    }
    for (const k in S.mesh) { const m = S.mesh[k], any = m.count > 0; if (m.visible !== any) m.visible = any; if (any) m.instanceMatrix.needsUpdate = true; }      // (none of a kind left on the rails: no drawing, and no shadow, of nothing)
    // (the reflection's missiles are the same ones: they share the places just worked out)
    const R = this.mirror?.stores;
    if (R) for (const k in R) R[k].count = S.mesh[k]?.count ?? 0;
  }

  // ---- the showroom: the aircraft parked under studio lights (the hangar switches it on and off). Level, nothing
  // moving, no flames, pipes closed, lamps lit, every rail loaded; walls, a floor with a soft shadow and a faint
  // reflection of the aircraft in it. The lights are the jet's own two, turned to new work: no light is added.
  setStudio(on) {
    on = !!on;
    if (on === this.studio) return;
    // (a showroom that cannot be built is left out: the hangar still opens, on the aircraft as it flies)
    if (on) { try { this._stage(); } catch (e) { console.warn('The showroom could not be built:', e?.message ?? e); } if (!this.stage) return; }
    this.studio = on;
    if (on) Painter.wake(); if (!on) { this.floorY = null; this.tilt = 0; if (!this.job) this._thin(1); } this.shut = !on && !!this.job;      // (the hangar is shut: only what is worn is kept)
    this.stage.group.visible = on;
    // the studio's reflections in place of the sky's (the sky's, and how strong the scenery wants them, are kept)
    if (on) { this.skyEnv = this.scene.environment; this.skyShine = this.scene.environmentIntensity; }
    this.scene.environment = on ? this.studioEnv : this.skyEnv;
    this.scene.environmentIntensity = on ? STUDIO_ENV : this.skyShine ?? 2.6; if (!on) this.scene.environmentRotation.set(0, 0, 0);
    this.shared.uProbe.value = on ? this.clearSky : this.probeRT.texture;
    this.shared.uVeilOn.value = on ? 0 : 1;
    // the burners' light becomes the rim light: cool, high behind the tail, far enough to light the whole aircraft
    this.burn.distance = on ? 0 : 13; this.burn.decay = on ? 2 : 1.6;
    this.burn.color.setRGB(on ? 0.72 : 1, on ? 0.85 : 0.56, on ? 1 : 0.3);
    for (const t of [...this.trails, this.contrail, this.smoke]) { t.mesh.visible = !on && t !== this.smoke; t.count = 0; }
    this.spray.count = this.furrow.count = 0; this.sprayT = 0;
    this.inputs.fresh = true; this.showIn.fresh = true;
    if (!on) this.shown = null;
    this._park();
  }
  // Moving parts on show (the hangar's button): in the showroom, pose the parked aircraft with these inputs on top
  // of rest, eased as in flight: { flap: 1 }, { brake: 1 }, { sweep: 1 }, { pitch: 0.6, roll: -0.6 }, { thrust: 1 }
  // (the pipes open; no flame is lit). null puts everything back. The gear stays down whatever is asked. Outside
  // the showroom it does nothing; closing the showroom forgets it.
  show(inputs = null) {
    this.shown = inputs && typeof inputs === 'object' ? { ...inputs } : null;
    return this.shown;
  }
  // where the parked aircraft's inputs are this frame
  _parked(dt) {
    const w = this.showIn.want, a = this.shown;
    for (const k in REST) {
      const v = +(a?.[k] ?? 0);
      w[k] = Math.min(1, Math.max(k === 'pitch' || k === 'roll' || k === 'yaw' ? -1 : 0, REST[k] + (v === v ? v : 0)));
    }
    w.gear = a?.jacks ? 0 : 1;          // (up only when it stands on jacks: src/hangar-works.js)
    return this.showIn.ease(dt, w);
  }
  // A made-up undercarriage on the aircraft now worn (or off again), to see the showroom's floor at the wheels
  // before the shapes bring their own. For tests and pictures only: nothing in the game calls it.
  tryGear(on = true, nose = 0.3) {
    const base = buildAircraft(this.model.id);
    this._mount(on ? madeUpGear(base, nose) : base);
    return this.model.anchors.gear?.length ?? 0;
  }
  // the showroom's walls, floor and reflections are built once: when first wanted, or a moment after start-up
  // (a timer in the constructor), so that opening the hangar for the first time does not wait for them
  _stage() {
    if (this.stage) return;
    const env = makeStudioEnvironment(this.renderer), stage = makeStage();
    stage.group.visible = false; this.group.add(stage.group);
    this.studioEnv = env; this.stage = stage;
  }
  // fit the showroom to the aircraft on show: the floor's height, the pool of shadow, and its reflection in the floor
  // the pool of shadow takes the aircraft's own outline as soon as that is worked out (src/nooks.js); until then it is a round one
  _pool(fresh) {
    const S = this.stage, b = this.nooks.at?.ground, m = S.pool.material; if (!fresh && this.poolOf === b) return;
    S.round ??= m.alphaMap; this.poolOf = b; if (m.alphaMap !== S.round) m.alphaMap.dispose(); m.alphaMap = S.round; if (!b) return;
    const px = new Uint8Array(b.gx * b.gz * 4); for (let k = 0; k < b.gz; k++) for (let i = 0; i < b.gx; i++) px.fill(255 - b.px[k * b.gx + i], 4 * ((b.gz - 1 - k) * b.gx + i), 4 * ((b.gz - 1 - k) * b.gx + i) + 4);
    const t = m.alphaMap = new THREE.DataTexture(px, b.gx, b.gz); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    S.pool.position.z = b.z0 + b.long / 2; S.pool.scale.set(2 * b.X, 1, b.long); m.opacity = 0.82;      // (not more: the reflection has to show through it)
  }

  _park() {
    if (this.mirror) { this.group.remove(this.mirror.group); this.mirror = null; }
    if (!this.studio || !this.stage) return;
    const box = this.model.size?.box, span = this.model.size?.span ?? 13, long = box ? box.max.z - box.min.z : 19;
    // Where the floor is, in the aircraft's own coordinates: height = a + b * (distance back along the aircraft).
    // An aircraft with wheels stands ON it: the floor is the plane its tyres rest on (anchors.gear), so a long nose
    // leg gives a nose-high stance. One without hangs level, three quarters of a metre over it, as before.
    const G = this.model.anchors.gear ?? [], S = this.stage;
    let a = (box ? box.min.y : -1.2) - 0.75, b = 0;
    if (G.length >= 3) {
      let sz = 0, sy = 0, szz = 0, szy = 0;
      for (const p of G) { sz += p.z; sy += p.y; szz += p.z * p.z; szy += p.z * p.y; }
      const n = G.length, d = n * szz - sz * sz;
      b = Math.abs(d) > 1e-6 ? Math.min(0.25, Math.max(-0.25, (n * szy - sz * sy) / d)) : 0;
      a = (sy - b * sz) / n;
    }
    this.floorAt = a; this.tilt = -Math.atan(b);
    // the stage is tilted to that plane here, and update() tilts the whole aircraft back: the floor ends up level
    S.group.position.set(0, a, 0); S.group.rotation.set(this.tilt, 0, 0);
    S.floor.position.y = 0;
    S.pool.position.set(0, 0.03, box ? (box.min.z + box.max.z) / 2 : 0);
    S.pool.scale.set(span * 1.25, 1, long * 1.2);
    S.pool.material.opacity = G.length >= 3 ? 0.7 : 0.62;      // (a little darker under an aircraft that stands close to the floor)
    this._pool(true);
    this._s.makeRotationX(this.tilt).setPosition(0, a, 0); this._si.copy(this._s).invert();
    // a patch of shadow under each wheel
    S.wheels.count = 0;
    if (G.length >= 3) for (const p of G) {
      if (S.wheels.count >= 8) break;
      this._v.copy(p).applyMatrix4(this._si);
      S.wheels.setMatrixAt(S.wheels.count++, this._m.makeScale(0.95, 1, 1.3).setPosition(this._v.x, 0.02, this._v.z));
    }
    S.wheels.instanceMatrix.needsUpdate = true;
    // the reflection: the same pieces once more, turned over through the floor, seen faintly through it
    const m = this.mirror = mountAircraft(this.model, this.mats, this.glow);
    // (the glass in the floor is drawn before the floor: the floor writes depth, and glass drawn after it was not drawn at all)
    m.group.traverse(o => { o.castShadow = false; o.receiveShadow = false; if (o.material === this.glass.clear || o.material === this.glass.framed) o.renderOrder = -4; });
    poseMovers(this.model, m.movers, REST, this.pose2);
    // what hangs on the rails is in the floor too: each kind once more, sharing the real ones' shape, material and
    // places (the same list of matrices: nothing is worked out twice)
    m.stores = {};
    for (const k in this.stores.mesh) {
      const real = this.stores.mesh[k], twin = new THREE.InstancedMesh(real.geometry, real.material, 12);
      twin.instanceMatrix = real.instanceMatrix; twin.count = real.count; twin.frustumCulled = false; twin.name = 'stores-' + k + '-mirrored';
      m.group.add(twin); m.stores[k] = twin;
    }
    m.group.matrixAutoUpdate = false;
    m.group.matrix.copy(this._s).multiply(this._m.makeScale(1, -1, 1)).multiply(this._si);
    this.group.add(m.group);
    this._floor();
  }
  // the floor's height in the world, for the hangar's camera and for lighting the reflection
  _floor() {
    this.floorY = this.studio && this.stage ? this.group.position.y + this.floorAt * Math.cos(this.tilt) : null;
    this.shared.uFloorY.value = this.floorY ?? 0;
  }

  // The shapes of the last KEEP aircraft stay on the graphics card, like their sheets; an older one's are given
  // back (its vertex buffers, and the copies made for a fin's own strip). buildAircraft keeps the numbers themselves,
  // so an aircraft worn again is simply sent again. What a kept aircraft, the cockpit or the stores still use stays.
  _keepShapes(model) {
    const W = this.worn, at = W.indexOf(model), shapes = m => [...Object.values(m.parts ?? {}), ...(m.discs ?? []), ...(m.movers ?? []).map(v => v?.geo)].filter(g => g?.isBufferGeometry);
    if (at >= 0) W.splice(at, 1);
    W.push(model);
    while (W.length > KEEP) {
      const old = W.shift(), kept = new Set(W.flatMap(shapes));
      if (this.cockpitShape) kept.add(this.cockpitShape);
      for (const g of shapes(old)) if (!kept.has(g)) dropShape(g);
    }
  }

  // Put an aircraft's pieces on the jet: the fixed parts, the lit backs of the pipes, every mover on its hinge,
  // a flame at each engine. It also says where the trails start and where the pilot's eye is.
  _mount(model) {
    if (this.body) this.group.remove(this.body.group);
    this._keepShapes(model);
    this.mats.canopy = model.parts.frame ? this.glass.clear : this.glass.framed;
    if (this.cockpit) this.cockpit.canopy = model.parts.canopy;              // (the same glass from inside: put up with the seat)
    this.outlines = outlinesOnSheet({ ...model.paint, gun: gunPlan(model), glass: glassPlan(model), gear: gearPlan(model), side: sidePlan(model) });      // what the painter works from
    const body = this.body = mountAircraft(model, this.mats, this.glow);
    this.group.add(body.group);
    body.group.add((this.tally ??= new Tally(this.mats.tally)).mesh);
    this.mesh = { ...body.mesh, discs: body.discs }; this.movers = body.movers; if (body.movers.joints) placeJoints(body.movers.joints);
    // what sits under the glass (by its material, whatever the piece is called): hidden in the cockpit view
    const M = this.mats;
    this.under = [];
    // the glass (a fixed canopy, or one that opens) goes down before the smoke and the trails
    body.group.traverse(m => {
      if (m.material === M.frame || m.material === M.pilot || m.material === M.seat) this.under.push(m);
      if (m.material === this.glass.clear || m.material === this.glass.framed) m.renderOrder = -1;
    });
    // (and the wheels, folded or down, with their wells: on ten aircraft the nose wheel stood between the pilot's feet. Never to be seen from up there. By their layer: who is `visible` is poseMovers' to say)
    this.belly = [...(body.movers.joints ?? []).filter(j => j.mesh.name === 'wheels').map(j => j.mesh), ...body.movers.filter(m => (m.gearOnly || m.name === 'launchBar') && m.mesh.layers.mask).map(m => m.mesh)];
    this.model = model; this.flex.fit(model);
    this.airframe = this.airframeId = model.id;             // (airframeId is the older name: the hangar reads it)
    this.eye.copy(model.anchors.eye);
    this.head.value.copy(model.anchors.head ?? model.anchors.eye); fitTub(this.tub, model);
    this.hurt.fit(hurtSpots(model));
    const at = model.anchors.flames ?? [];
    while (this.flames.length < at.length) { const f = makePlume({ probe: this.shared.uProbe }); this.group.add(f); this.flames.push(f); }
    const pipes = pipeShapes(model), engine = engineOf(airframeById(model.id)?.era, at.length);
    this.flameWide = model.anchors.flameWide ?? 1;
    const none = !!model.anchors.flameless;      // (a pusher's turbine: its breath leaves by the sides and turns the blades, and nothing burns behind them)
    this.flames.forEach((f, i) => {
      const own = model.anchors.flameWides?.[i] ?? this.flameWide;
      f.visible = f.userData.on = i < at.length && !none; f.userData.tall = pipes[i]?.tall ?? 1; f.userData.wide = own / this.flameWide;
      if (!f.visible) return;
      f.position.copy(at[i]); dressPlume(f, engine, (pipes[i]?.deep ?? 1.2) / (PIPE_R * own));
    });
    this.burner.fresh = true;
    const coat = coatOf(airframeById(model.id)?.era);
    this.glass.clear.userData.look.uCoat.value.set(...coat.coat, coat.through);
    this.wingtips = model.anchors.wingtips;
    for (const t of this.trails) t.count = 0;
    this.contrail.count = 0;
    // the middle of the jet pipes: the engines' trail starts here, and the burners' light sits just behind it
    this.pipes = at.length ? at.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / at.length) : new THREE.Vector3(0, 0, model.size?.box?.max.z ?? 9);
    this.burnAt.copy(this.pipes); this.burnAt.z += 1.6; this.burnAt.y += 0.5;
    this.smokeAt.copy(at[at.length - 1] ?? this.pipes);       // the engine that smokes when the aircraft is badly hit
    this.smoke.count = 0;
    // the petals: each pipe's middle line and end. An aircraft whose petals are real moving pieces (driven by
    // `thrust`) closes its own, so the pipes are left alone there.
    this.petals.uPinchFrom.value = pinchFrom(this.model); this.petals.uMetal.value.set(...metalOf(this.model.id));
    this.petals.uPipe.value.forEach((v, i) => v.copy(at[Math.min(i, at.length - 1)] ?? v.set(0, 0, 99)));
    // (also left alone with more than four pipes: each bit of pipe is drawn in toward the nearest of four)
    // (...and with a flat slot: that is a box in the body's skin and has no petals to close; drawn in, it left a black slit under the bw52's lip: round 20)
    this.pinch = at.length && at.length <= 4 && !model.anchors.flameless && !model.movers.some(m => m.by?.thrust) && pipeShapes(model)[0].tall > 0.7 ? 0.2 : 0;
    this.lampGlow.fit(model.anchors, model.parts.lights);
    const L = model.anchors.lights ?? {}, lp = this.lamps.geometry.attributes.position, lo = this.lamps.geometry.attributes.aOn;
    [L.right, L.left, L.tail, L.beacon].forEach((p, i) => { lo.setX(i, p ? 1 : 0); if (p) lp.setXYZ(i, p.x * 1.01, p.y + (i === 3 ? 0.06 : 0), p.z); });
    lp.needsUpdate = lo.needsUpdate = true;
    // a lamp may ride a moving piece (a swinging wing's tip): update() then puts it where the piece is each frame
    this.lampAt = [L.right, L.left, L.tail, L.beacon]; this.lampRide = this.lampAt.some(p => p?.on);
    // the landing lamp: a quarter of the way down the nose leg, looking forward. It rides the leg (see update), is
    // lit while the gear is down and out when it is up. The nose leg is the foremost gear-metal piece on a hinge of
    // its own; the lamp's place is worked out with the leg down and carried back to where the leg is stowed.
    this.landing = null; this.landingOn = -1; lo.setX(4, 0);
    const G = model.anchors.gear ?? [], legs = model.movers.filter(m => m?.material === 'gear' && !m.parent && m.by?.gear && m.rest);
    const tyres = model.movers.filter(m => m?.material === 'tyre' && m.rest && model.moverByName?.[m.name]);
    if (G.length >= 3 && tyres.length) {
      // (the lead, at the round 7 merge: a leg now rides a bush that rides a hinge pin, so the lamp rides what the
      // nose wheel rides; its place is found with the gear down, half-way down the leg and a hand ahead of it, and
      // carried back through the whole chain of hinges to where it lies stowed)
      const carrier = (t => { while (t.by && !t.by.gear && model.moverByName[t.parent]) t = model.moverByName[t.parent]; return t; })(tyres.reduce((a, m) => (m.rest.z < a.rest.z ? m : a))), z0 = G.reduce((a, p) => Math.min(a, p.z), 1e9);
      const foot = new THREE.Vector3(); let n = 0;
      for (const p of G) if (p.z < z0 + 0.3 && p.x > -0.5) { foot.add(p); n++; }      // (of two hulls' nose wheels the right one)
      foot.multiplyScalar(1 / n);
      const down = poseOf(model, { gear: 1 }, {});
      const probe = (x, y, z) => { const p = new THREE.Vector3(x, y, z); p.on = carrier.name; return anchorNow(model, down, p, new THREE.Vector3()); };
      const o = probe(0, 0, 0), T = new THREE.Matrix4().makeBasis(probe(1, 0, 0).sub(o), probe(0, 1, 0).sub(o), probe(0, 0, 1).sub(o)).setPosition(o);
      const hinge = probe(carrier.rest.x, carrier.rest.y, carrier.rest.z);
      const at = foot.clone().sub(hinge).multiplyScalar(0.5).add(hinge); at.y += 0.05; at.z -= 0.2;
      at.applyMatrix4(T.invert());
      at.on = carrier.name; this.landing = at;
    } else if (G.length >= 3 && legs.length) {
      const leg = legs.reduce((a, m) => (m.rest.z < a.rest.z ? m : a)), z0 = G.reduce((a, p) => Math.min(a, p.z), 1e9);
      const foot = new THREE.Vector3(); let n = 0;
      for (const p of G) if (p.z < z0 + 0.3 && p.x > -0.5) { foot.add(p); n++; }      // (of two hulls' nose wheels the right one)
      foot.multiplyScalar(1 / n);
      const down = Math.min(leg.max ?? 9, Math.max(-(leg.max ?? 9), typeof leg.by.gear === 'number' ? leg.by.gear : leg.by.gear[1]));
      const at = foot.sub(leg.rest).multiplyScalar(0.26).add(leg.rest); at.y += 0.06; at.z -= 0.16;
      at.sub(leg.rest).applyAxisAngle(leg.axis ?? ACROSS, -down).add(leg.rest);
      at.on = leg.name; this.landing = at;
    }
    const mist = mistOf(model);
    this.vapour.userData.ok = vapourGeometry(this.vapour.geometry, mist); this.vapour.position.set(0, 0, 0); this.vapour.quaternion.identity();
    this.mistOn = model.moverByName?.[mist[0].on] ?? null;      // (a wing that is all one mover carries its mist round with it)
    const box = model.size?.box;
    this.collar.position.set(0, 0, box ? (box.min.z + box.max.z) / 2 + 1.2 : 1.2);
    this.collar.scale.setScalar((model.size?.span ?? 13.4) / 13.4);
    this.shock = 0; this.wasFast = null;
    // the cockpit's inside goes where this pilot sits. A cockpit that can do that itself (setEye, called by its
    // own listener for the news 'airframe') is left to it, so it is never moved twice.
    if (typeof this.cockpit.setEye !== 'function') this.cockpit.group.position.copy(this.eye).sub(EYE);
    this.inputs.sweepAt = model.sweepAt ?? null; this.ringed = model.movers.some(m => m.by?.turn);
    this.mats.blur.visible = false;
    this.inputs.fresh = this.showIn.fresh = true;           // the moving parts start where they should be, not from zero
    if (this.stores?.build) this._hang();
    this.nooks.fit(model); this._park();                      // (the shade in its corners: worked out over the next frames, see render)
  }

  // Change the jet's shape to another airframe (an id from airframes.js; anything unknown gives the first jet).
  // Like setPaint() this is for when the choice changes, never for every frame: it builds the shape the first time
  // it is asked for and paints the sheets again to fit it. The enemy jets are not touched.
  setAirframe(id, scheme = this.scheme) {
    this.wanted = id;          // (its script may still be on the way, src/aircraft/shapes.js: then as soon as it is here, unless another has been asked for meanwhile)
    if (!shapeHere(id)) { wantShape(id).then(() => { if (this.wanted === id) this.setAirframe(id, scheme); }); return; }
    const model = buildAircraft(id);
    if (model.id === this.airframeId) return;
    this._mount(model);
    // the paint has to be laid out again for this shape
    this.paintId = null;
    this.setPaint(scheme ?? { id: 'grey', plain: true });
    emit('airframe', model.id);
  }

  // Put a paint scheme from paint.js on the player's jet. The enemy jets are not touched.
  // Painting a set of sheets takes a third of a second, so two things keep a change of aircraft from being felt:
  // - sets already painted are kept on the graphics card for going back to: the colour sheets of the last KEEP
  //   aircraft-and-scheme pairs and the roughness and normal sheets of the last KEEP aircraft in the hangar, of one in flight (48 MB a full set
  //   there; the canvases are handed back as soon as a sheet has been sent, so they cost nothing more);
  // - a set that has to be painted while the game is being drawn is painted a little each frame (see render),
  //   in primer until it is ready. At start-up, for a still picture (the test rig) and when flying
  //   begins it is painted at once (paintNow).
  setPaint(scheme) {
    if (scheme?.id === 'grey') scheme = coatFor(this.model.id, PAINTS[0]);      // (the factory's: this aircraft's own, whichever one it was asked for)
    if (!scheme || (scheme.id === this.paintId && (scheme.code ?? '') === (this.scheme?.code ?? ''))) return;      // (`code`: what is in a slot of the player's own paint, src/paint-own.js)
    const before = this.skin.map;
    this.scheme = scheme; this.paintId = scheme.id;
    finishSkin(this.skin, scheme, this.model.paint);      // a matt night scheme, a polished display one
    this.flown?.keep(scheme.dirt);
    this.mats.dark.userData.tone?.value.set(scheme.base ?? '#888d92').multiplyScalar(0.62);      // (see withSlits)
    this._dropJob();
    const id = this.model.id, key = id + '|' + (scheme.code ?? scheme.id);
    const touch = (map, k) => { const v = map.get(k); if (v) { map.delete(k); map.set(k, v); } return v; };
    const coat = touch(this.coats, key), look = touch(this.looks, id);
    if (coat && look) { this.wornBy = id; return this._wear(coat, look); }
    const sheet = (n, srgb) => {
      const c = document.createElement('canvas'); c.width = c.height = n;
      const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = this.paint.map.anisotropy;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    // (beside the game where it can be: the sheets then come as numbers and go to the chip in strips, src/painter.js. Only what is missing: another coat of an aircraft that is known is its colours)
    const P = game.params, still = !!(P?.has?.('still') || (P && !P.has && P.still != null));
    // (spread only on the title screen and in the hangar: a change as flying begins, a test flight, is painted at once)
    const now = performance.now();
    const live = !still && this.spread !== false && !game.started && now - (this.begun ?? -1e9) > 1000 && this.drawn > 2 && now - this.lastDraw < 400;
    const far = live && !coat ? Painter.ask(scheme, this.outlines, !look) : null, make = far ? (n, srgb) => Painter.sheet(n, srgb, this.paint.map.anisotropy) : sheet;
    const job = { key, id, far, steps: [], i: 0, coat: coat ?? make(SHEET, true), look: look ?? { orm: make(1024, false), normal: make(SHEET, false) }, fresh: [] };
    if (!coat) job.fresh.push(job.coat);
    if (!look) job.fresh.push(job.look.orm, job.look.normal);
    // (the roughness and normal sheets depend on the aircraft only, so they are painted once for all its schemes)
    if (far) job.steps.push(() => { const how = Painter.look(far); if (how === 'failed') { this._dropJob(); this.paintId = null; this.setPaint(scheme); return 'wait'; } if (how === 'wait') return 'wait'; });
    else paintJet(this.renderer, scheme, job.coat.image, this.outlines, look ? null : { o: job.look.orm.image, n: job.look.normal.image }, live ? job.steps : null);
    if (!live) return this._done(job);
    // primer in the scheme's own colour until its sheets are ready (or what this aircraft wears now, if it is the same one in other colours)
    const same = look && this.wornBy === id;
    if (!same) this._prime(scheme);
    job.steps.push(() => { this._thin(KEEP - 1, id, same ? before : null); });      // (the oldest make room before the new ones come, not after)
    for (const t of job.fresh) job.steps.push(far ? Painter.fill(this.renderer, t, () => { const g = far.got, k = t === job.coat ? 'coat' : t === job.look.orm ? 'orm' : 'normal', b = g[k]; g[k] = null; return b; }) : () => { this._send(t); });      // then one sheet a frame goes to the graphics card
    this.job = job;
    this._wear(same ? before : this.paint.map, look ?? this.paint);
  }
  // hand a painted sheet to the graphics card, and its canvas back to the page
  _send(t) {
    if (t.userData.sent) return;
    t.userData.sent = true; t.needsUpdate = true;
    if (typeof this.renderer.initTexture === 'function' && t.image?.width > 0) { this.renderer.initTexture(t); t.image.width = t.image.height = 0; }
  }
  _wear(coat, look) {
    const skin = this.skin;
    skin.map = coat;
    if (skin.roughnessMap !== look.orm) { skin.roughnessMap = skin.metalnessMap = look.orm; skin.normalMap = look.normal; }
  }
  // a set has been painted: send what is new, keep it, let the oldest go, and put it on
  _done(job) {
    if (job.fresh.some(t => !t.userData.sent)) this._thin(KEEP - 1, job.id, this.wornBy === job.id ? this.skin.map : null);
    for (const t of job.fresh) this._send(t);
    this.coats.set(job.key, job.coat); this.looks.set(job.id, job.look);
    this._wear(job.coat, job.look); this.wornBy = job.id;
    this._thin(this.shut ? 1 : KEEP, job.id, job.coat); this.shut = false;      // (the hangar may have been shut while it was being painted: then only what is worn is kept)
  }
  // Give back painted sheets, the oldest first, until no more than `n` aircraft's are left, and as many colour sheets; what aircraft `id` needs
  // and the colour sheet `worn` stay in any case. In flight one set is kept, 48 MB: nobody changes aircraft in the air.
  _thin(n, id = this.wornBy, worn = this.skin.map) {
    const drop = t => { t.dispose(); if (t.image) t.image.width = t.image.height = 0; };
    for (const [k, look] of this.looks) {
      if (this.looks.size <= n) break;
      if (k === id) continue;
      this.looks.delete(k); drop(look.orm); drop(look.normal);
      for (const [c, t] of this.coats) if (c.startsWith(k + '|') && t !== worn) { this.coats.delete(c); drop(t); }
    }
    for (const [k, t] of this.coats) {
      if (this.coats.size <= n) break;
      if (t === worn) continue;
      this.coats.delete(k); drop(t);
    }
  }
  _prime(scheme) {
    const t = this.paint.map, c = new THREE.Color(scheme.base ?? '#888d92').getHex(), d = t.image.data;
    d[0] = c >> 16; d[1] = c >> 8 & 255; d[2] = c & 255; t.needsUpdate = true;
  }
  _dropJob() {
    const j = this.job;
    if (!j) return;
    this.job = null; if (j.far) Painter.drop(j.far);
    for (const t of j.fresh) { t.dispose(); if (t.image) t.image.width = t.image.height = 0; }
  }
  // finish at once whatever is still being painted
  paintNow() {
    const j = this.job;
    if (!j) return;
    if (j.far && !j.far.got) { const s = this.scheme, was = this.spread; this._dropJob(); this.paintId = null; this.spread = false; try { this.setPaint(s); } finally { this.spread = was; } return; }      // (it cannot be waited for: painted here after all)
    while (!runSteps(j, 1e9));
    this.job = null; this._done(j);
  }

  update(dt, flight) {
    this.time += dt;
    { const rain = this.studio ? 0 : Math.max(game.scenery?.rain ?? 0, 0.45 * (game.scenery?.wet ?? 0)), s = this.soak;      // (in a cloud the skin goes damp)
    s.value += (rain - s.value) * (dt > 0.25 || dt < 1e-5 ? 1 : 1 - Math.exp(-dt * (rain > s.value ? 1.2 : 0.18))); }
    const studio = this.studio;
    this.group.position.copy(flight.pos);
    // (in the showroom the aircraft stands level, facing the way it was heading)
    // (on its wheels, at the stance they give: _park tilted the floor to the tyres, this tilts both back)
    if (studio) {
      this._f.set(0, 0, -1).applyQuaternion(flight.quat); this.group.quaternion.setFromAxisAngle(UP, Math.atan2(-this._f.x, -this._f.z));
      if (this.tilt) this.group.quaternion.multiply(this._q.setFromAxisAngle(ACROSS, -this.tilt));
    } else this.group.quaternion.copy(flight.quat);
    this._floor();
    // every moving part follows the pilot and the air: the stick's surfaces at once, the heavy ones slowly
    // (the take-off film begins with the legs down and ends in a cut to a flight with the legs up: at both the legs
    // go where the flight says at once, so none unfold on the runway and none hang in the flight after the cut)
    const film = !!game.takeoff?.on;
    if (film !== this.film || (film && game.takeoff.t < 0.3)) { this.film = film; if (!studio) this.inputs.gearNow(flight.gear); }
    if (film && !studio) this.inputs.foldNow(flight.fold);
    // (its outer wings are heard on their way, down on the catapult and up after the wire: once each time they start)
    { const f = flight.fold ?? 0, moves = !studio && !!this.model.size?.folds && f > 0.02 && f < 0.98; if (moves && !this.folding) game.sound?.play?.('wingFold', { pos: flight.pos, ref: 300 }); this.folding = moves; }
    const input = studio ? this._parked(dt) : this.inputs.update(dt, flight);
    if (!studio) this.touch.update(dt, flight, this.model.anchors.gear, input, film); else if (this.touch.busy) this.touch.rest();
    // (the wings bend: src/jet-flex.js)
    if (studio || film) this.flex.rest(); else this.flex.update(dt, flight.g ?? 1, this.inputs.now.roll, flight.buffet ?? 0, input.gear);
    poseMovers(this.model, this.movers, input, this.pose, this.flex);
    { const H = this.tub.hand.value, k = Math.min(1, dt * 9), S = studio ? null : flight; H.x += ((S?.stickX ?? 0) - H.x) * k; H.y += ((S?.stickY ?? 0) - H.y) * k; H.z += (Math.min(1, S ? Math.max(S.spool ?? 0, S.boost ?? 0) : 0) - H.z) * k; }      // (his arms go with stick and throttle, seen through the glass)
    if (this.ringed && this.staged) this.inputs.ring = this.inputs.ringWant ?? this.inputs.ring;      // (a staged picture: as they would be by then)
    if (this.ringed) spinRings(this.rings, this.mats, studio ? 0 : this.inputs.ring, input.turn ?? 0);
    if (!studio && input.gear > 0.001) { const T = this.touch; T.lean(this.group, this.model.anchors.gear, input.squat); T.brakes(this.group, this.model, input.press, this.dark); T.sparks(dt, flight, this.group, this.model); }      // (on the catapult, and at touch-down)
    turnHead(this.mats.pilot, dt, studio ? null : flight, game.combat?.target);      // (the pilot looks at the chosen enemy, or into the turn)
    if (studio && this.mirror) poseMovers(this.model, this.mirror.movers, input, this.pose2);      // (the reflection moves with it)
    this._stores(dt); this.tanks.update(dt, studio, flight, !(flight.gear > 0.001));
    if (this.lampRide) {
      const lp = this.lamps.geometry.attributes.position;
      let moved = false;
      for (let i = 0; i < 4; i++) {
        const p = this.lampAt[i];
        if (!p?.on) continue;
        anchorNow(this.model, this.pose, p, this._v);
        const x = this._v.x * 1.01, z = this._v.z;
        if (Math.abs(lp.getX(i) - x) > 1e-4 || Math.abs(lp.getZ(i) - z) > 1e-4) { lp.setXYZ(i, x, this._v.y + (i === 3 ? 0.06 : 0), z); moved = true; }
      }
      if (moved) lp.needsUpdate = true;
    }
    if (this.landing) {
      const A = this.lamps.geometry.attributes, lit = Math.min(1, Math.max(0, (input.gear - 0.55) / 0.4));
      if (Math.abs(lit - this.landingOn) > 0.004) { this.landingOn = lit; A.aOn.setX(4, lit); A.aOn.needsUpdate = true; }
      if (lit > 0) {
        anchorNow(this.model, this.pose, this.landing, this._v);
        if (Math.abs(A.position.getY(4) - this._v.y) > 1e-4 || Math.abs(A.position.getZ(4) - this._v.z) > 1e-4 || Math.abs(A.position.getX(4) - this._v.x) > 1e-4) { A.position.setXYZ(4, this._v.x, this._v.y, this._v.z); A.position.needsUpdate = true; }
      }
    }
    showHurt(this, game.combat?.player?.damage ?? 0, studio, dt, game);      // (holes, torn plates, a lost fin tip)
    // the fight's damage shows on the skin (it comes on over a moment; a fresh aircraft is clean at once)
    const hurt = studio ? 0 : Math.min(1, Math.max(0, (game.combat?.player?.damage ?? 0) / 100));
    this.hurt.show(hurt, dt, this.hurtSide);
    if (studio) this.flown.wash();
    else { const p = flight.pos, S = game.scenery; this.flown.update(dt, { low: p.y - Math.max(0, this.groundY ?? 0), sea: !((this.groundY ?? 0) > 1), rain: S?.rain ?? 0, cloud: S?.wet ?? 0, cold: coldAt(S?.north, p.x, p.z), mach: flight.mach ?? 0.8 }); }
    // the engines (their own power as they wind up, where the flight model gives it; else the throttle)
    const b = studio || this.model.anchors.flameless ? 0 : flight.spool ?? flight.boost ?? 0, shut = this.pinch * (1 - input.thrust), wide = PIPE_R * this.flameWide * (1 - shut);
    this.petals.uPinch.value = shut;
    const fire = this.burner;
    // (the test rig draws one staged picture after another: a throttle that jumps there is a new picture, not a burner catching)
    if (this.staged == null && game.params) this.staged = !!game.params.has?.('still');
    if (this.staged && Math.abs(b - (this.lastB ?? b)) > 0.3) fire.fresh = true;
    this.lastB = b;
    if (studio) fire.fresh = true; else { fire.update(dt, b, flight.pos.y, flight.mach ?? 0.8); this._bend(dt, flight); }
    for (let i = 0; i < this.flames.length; i++) {
      const f = this.flames[i];
      f.visible = !!f.userData.on && !studio;
      if (!f.visible) continue;
      const w = wide * f.userData.wide; f.scale.set(w, w * f.userData.tall, w); steerFlame(this.model, this.pose, i, f);      // (pipes that steer carry their flame round with them)
      setPlume(f, fire, this.time, this.bend, i * 0.37);
    }
    // the pipes' back walls and their insides: a dull red at cruise, white-hot in afterburner, and slow to cool
    // (nearly cold in the showroom)
    const hot = studio ? 0 : fire.heat, surge = fire.flash * fire.flash;
    hotIron(this.glow.color, hot, studio ? 0.02 : 0.10 + 0.25 * b);
    this.petals.uHot.value.set(studio ? 0 : hot + 0.12 * b, studio ? 0 : fire.power * fire.reach + 2 * surge);
    if (studio) {                                            // the rim light, high behind the tail
      this.burn.intensity = 850;
      this.burn.position.set(8, 7.5, 13).applyQuaternion(this.group.quaternion).add(flight.pos);
    } else {
      // (it follows the turbulence, slow and uneven, and jumps as the burner catches)
      this.burn.intensity = (24 + 30 * this.dark) * fire.power * fire.reach * (0.9 + 0.1 * Math.sin(this.time * 23 + 2 * Math.sin(this.time * 9.1))) + 60 * surge;
      this.burn.position.copy(this.burnAt).applyQuaternion(flight.quat).add(flight.pos);
      this.burnNow = this.burn.intensity;
    }
    this.lamps.material.uniforms.uTime.value = this.time;
    this.vapour.material.uniforms.uTime.value = this.time;
    // vapour: trails off the wingtips when the jet is pulled hard, mist over the wings when it is pulled harder
    // still (more readily low down, where the air is damp), and high up a short white trail behind the engines
    // (how hard: from the G through the seat where the flight model gives it, 1 level and about 6 in a full pull,
    // with a little more when the nose leads the flight path; else from how hard the jet is being turned)
    const pull = studio ? 0 : flight.g != null ? Math.max(0, (Math.abs(flight.g) - 1) / 6.5) + Math.min(0.25, Math.abs(flight.aoa ?? 0)) : flight.turn ?? 0, alt = flight.pos.y;
    // going through the speed of sound, either way: a collar of mist round the wing roots for a moment
    const fast = !!flight.supersonic;
    if (fast !== this.wasFast) { if (this.wasFast != null && !studio) this.shock = 1; this.wasFast = fast; }
    this.shock = Math.max(0, (this.shock ?? 0) - dt / 0.9);
    this.collar.visible = this.shock > 0.01;
    this.collar.material.uniforms.uAmount.value = Math.sin(Math.PI * Math.min(1, this.shock * 1.15)) * 0.5;
    const inCloud = studio ? 0 : Math.max(0, Math.min(1, game.scenery?.wet ?? 0) - (game.scenery?.rain ?? 0));      // (in a cloud, and for a second out of it, the air is ready to turn to mist by itself)
    const s = Math.max(Math.min(1, Math.max(0, (pull - 0.3) / 0.5)) * 0.4, 0.1 * inCloud);
    const damp = 1 - 0.5 * Math.min(1, Math.max(0, (alt - 2500) / 6000));
    const sea = this.overLand > 0.05 ? 0 : Math.max(0, 1 - alt / 1600), mist = Math.max(Math.min(1, Math.max(0, (pull - 0.62 + 0.13 * sea) / 0.45)) * damp * 0.9, 0.42 * inCloud);      // (sea: low over water the air is wettest)
    this.mist = (this.mist ?? 0) + (mist - (this.mist ?? 0)) * Math.min(1, dt * (mist > (this.mist ?? 0) ? 7 : 2.5));      // it forms fast and thins slowly
    this.vapour.visible = !!this.vapour.userData.ok && this.mist > 0.004;
    this.vapour.material.uniforms.uAmount.value = this.mist;
    if (this.mistOn && this.vapour.visible) { const M = this.mistOn, V = this.vapour; V.quaternion.setFromAxisAngle(M.axis, this.pose[M.name] ?? 0); V.position.copy(M.rest).sub(this._v.copy(M.rest).applyQuaternion(V.quaternion)); }
    const high = Math.min(1, Math.max(0, (alt - 6500) / 1500)) * 0.55;
    // smoke from one engine: thin and grey past half damage, thick and black past 80
    this.sooty = Math.min(1, Math.max(0, (hurt - 0.5) / 0.3));
    const smoke = hurt > 0.5 ? 0.5 + 0.5 * this.sooty : 0;
    this.smoke.spread = 3 + 4.5 * this.sooty;
    this.smokeT = smoke > 0 ? 1.2 : Math.max(0, this.smokeT - dt);
    // spray off the sea: on the deck over open water (full at 44 m and under: the flight model holds the jet at 40;
    // none from 78 m up), stronger the lower and the faster; nothing over land (the scenery says how high the
    // ground is: 0 is water) and nothing while slow
    let wet = 0;
    if (!studio && this.sprayOn && !game.takeoff?.on && alt < SPRAY_TOP && alt > -5) {
      const fast = Math.min(1, Math.max(0, ((flight.speed ?? 0) - 90) / 170));
      if (fast > 0 && (game.scenery?.heightAt?.(flight.pos.x, flight.pos.z) ?? 0) < 0.5) wet = Math.min(1, (SPRAY_TOP - alt) / (SPRAY_TOP - SPRAY_FULL)) * (0.35 + 0.65 * fast);
    }
    if (wet > 0.01 && this.sprayT <= 0) this.spray.count = this.furrow.count = 0;      // (a new wake does not join the last one)
    this.wet = wet; this.sprayT = wet > 0.01 ? 1.6 : Math.max(0, this.sprayT - dt);
    if (flight.shift.lengthSq() > 0) { for (const t of this.trails) t.shift(flight.shift); this.contrail.shift(flight.shift); this.smoke.shift(flight.shift); this.spray.shift(flight.shift); this.furrow.shift(flight.shift); }
    this.seaWash?.(studio ? 0 : dt, flight, wet);
    if (dt > 0.0005 && !studio) {
      // (a wingtip may ride a swinging wing: the trail starts where the tip is now)
      for (let i = 0; i < 2; i++) this.trails[i].push(this._bent(anchorNow(this.model, this.pose, this.wingtips[i], this._v)).applyQuaternion(flight.quat).add(flight.pos), s * (0.66 + 0.34 * Math.sin(this.time * 37 + i * 2.1) * Math.sin(this.time * 61 + i)));      // (never even: it stays in the air as it was made, so it streams)
      this.contrail.push(this._v.copy(this.pipes).applyQuaternion(flight.quat).add(flight.pos), high);
      if (this.smokeT > 0) this.smoke.push(this._v.copy(this.smokeAt).applyQuaternion(flight.quat).add(flight.pos), smoke);
      if (this.sprayT > 0) {
        // the water is torn under the tail: the spray stands a little off the surface, the furrow lies on it
        this._v.copy(this.pipes).applyQuaternion(flight.quat).add(flight.pos);
        const x = this._v.x, z = this._v.z;
        this.spray.push(this._v.set(x, 1.0 + 3.0 * wet, z), wet * SPRAY.alpha);
        this.furrow.push(this._v.set(x, 0.2, z), wet * FURROW.alpha);
      }
    }
  }

  // The gas is thrown out along where the aircraft pointed a moment ago: in a turn the plume trails off toward the
  // outside. From how fast the aircraft is turning, in its own coordinates (its roll does not matter), eased.
  _bend(dt, flight) {
    const q = this._q.copy(this.lastQuat).invert().multiply(flight.quat);
    this.lastQuat.copy(flight.quat);
    let up = 0, side = 0;
    if (dt > 0.002 && dt < 0.25 && Math.abs(q.w) > 0.9) { const k = 2 * Math.sign(q.w) / dt; up = q.x * k; side = -q.y * k; }
    const e = 1 - Math.exp(-dt * 7), lim = v => Math.min(1.6, Math.max(-1.6, v));
    // (per pipe radius squared: about a metre at the tail in the hardest pull)
    this.bend.x += (lim(side) * 0.0095 - this.bend.x) * e; this.bend.y += (lim(up) * 0.0095 - this.bend.y) * e;
  }

  // The mist between the eye and the aircraft, for VEIL_MAIN: whether there can be any (hardly ever, but among clouds: then nobody asks), and which way the aircraft reaches: the probe looks there
  _mist(world, camera, pos, studio) {
    const c = camera.matrixWorld.elements, R = this.group.matrixWorld.elements, S = this.model.size, x = c[12], y = c[13], z = c[14], span = 0.4 * (S?.span ?? 13), long = S?.box ? 0.4 * (S.box.max.z - S.box.min.z) : 7;
    const on = !studio && world.cloudsOn !== false && !!world.cloudNear?.((x + pos.x) / 2, Math.max(y, pos.y), (z + pos.z) / 2, 25 + 0.5 * Math.hypot(x - pos.x, y - pos.y, z - pos.z)) ? 1 : 0;
    this.probe.u.uMistOn.value = this.shared.uMistOn.value = on; if (!on) return;
    this.probe.u.uReach.value.set(R[0] * span, R[4] * 3, R[8] * long, R[1] * span, R[5] * 3, R[9] * long, R[2] * span, R[6] * 3, R[10] * long); this.shared.uMistAt.value.copy(pos);
  }

  // The camera's iris follows what is in the picture, in about a second and a half (the probe measures and eases it: PROBE_FRAG). From the
  // seat the dark cockpit fills half of the picture and is not what the eye is set by. The first time it is put there at once.
  _meter(world, studio, inside) {
    const u = this.probe.u, dt = this.time - (this.meterT ?? -1e9), key = studio || !world.hdr ? 0 : this.meterKey ?? 0;
    // (a flight that begins out of the hangar's dark: the eye is still wide open, everything two thirds of a stop too bright, and closes over the first two seconds)
    const out = this.inHall && !studio && game.started, jump = out || dt > 0.5 || !(dt >= 0); this.inHall = studio; u.uOpen.value = out ? 1.55 : 1;
    // (round 21: it closes in four tenths of a second and opens in a little over one. Out of a cloud into the sun the picture is white for a blink; into shade it comes up slowly)
    if (jump) u.uEase.value.set(1, 1); else u.uEase.value.set(1 - Math.exp(-dt / 0.4), 1 - Math.exp(-dt / 1.1));
    const was = this.probeRT; this.probeRT = this.probeWas; this.probeWas = was; u.uWas.value = was.texture; u.uWasMist.value = was.textures?.[1] ?? null;
    if (this.shared.uProbe.value === was.texture) this.shared.uProbe.value = this.probeRT.texture; const F = game.post?.final?.u; if (F?.uProbe) F.uProbe.value = this.probeRT.texture;
    u.uSeen.value = world.hdr?.texture ?? null; u.uMeter.value = jump ? 0 : key * (inside ? 0.6 : 1); this.meterT = this.time;
  }

  // The sky has changed (scenery.js, setSky): paint the jets' reflections again from the new one.
  // (in the showroom the studio's own reflections stay on; the sky's are kept for when it closes)
  // (`water`: the colour of that sky's sea, which lights the belly)
  skyChanged(water = this.sky.water, name = game.scenery?.sky) {
    this.skyEnv = makeEnvironment(this.renderer, this.atmo, water, gradeFor(name).cloudy);
    if (!this.studio) this.scene.environment = this.skyEnv;
    return this.skyEnv;
  }

  // How much of the sun a hill hides from p, 0 to 1 (its edge is as soft as the sun is wide). Two dozen looks at the ground at most,
  // further apart the further off; nothing stands over 1,400 m.
  _hill(p, sun) {
    const ground = game.scenery?.heightAt; if (!ground || p.y > 4200) return 0;
    let open = 1;
    for (let t = 70; t < 9000 && open > 0; t *= 1.22) {
      const y = p.y + sun.y * t; if (y > 1400) break;
      const g = ground(p.x + sun.x * t, p.z + sun.z * t); if (g > 0.5) open = Math.min(open, 0.5 + (y - g) / (0.018 * t + 8));
    }
    return 1 - Math.max(0, open);
  }

  // The sun is low and stands behind a hill, as it does behind the airfield all evening. Its own light is gone from here, but over the ridge the sky
  // round it burns on, and the clouds it still reaches: a great soft lamp a quarter of the way up the sky, some eighth of the sun's strength. That is
  // what gives everything a warm side and a cool one at that hour; with nothing in its place the aircraft on the runway was one flat grey. So the
  // light itself is exchanged (its place, its colour), shadow and glints with it; under a high sun a hill's shade is the sky's alone, as before (uHill in the probe).
  _ridge(M, studio) {
    if (--this.hillIn < 0) { this.hillIn = 14; this.hill = studio ? 0 : this._hill(this.group.position, this.atmo.sunDir); }
    this.hillNow = (this.hillNow ?? this.hill) + (this.hill - (this.hillNow ?? this.hill)) * 0.12;
    const S = this.atmo.sunDir, late = 1 - THREE.MathUtils.smoothstep(S.y, 0.08, 0.20), k = this.ridge = studio || M.struck > 0 ? 0 : this.hillNow * late;
    this.probe.u.uHill.value = this.hillNow * (1 - late);
    if (k < 0.01) return;
    const flat = Math.hypot(S.x, S.z) || 1, sky = this.atmo.sample?.(S.x / flat * 0.96, 0.28, S.z / flat * 0.96, RIDGE) ?? this.atmo.ambHorizon;
    for (let i = 0; i < 3; i++) M.light[i] += (0.10 * M.light[i] + OVER[i] * sky[i] - M.light[i]) * k;
    M.sun.set(S.x / flat, S.y + (0.40 - S.y) * k, S.z / flat).normalize();
  }

  // Behind the title and the main menu he is seen large and from close by, and mostly from the side the sun is not on: at dawn and by night that was a black cut-out (round 28). So there, and only
  // there, a lamp stands on the camera's side, over its shoulder and a little ahead of him, as a photographer's does from the other aircraft: the one point light all his materials take already
  // (src/moment.js), so it costs nothing. In the colour of the sky it stands in for, and the less of it the more of the side we see is in the sun. WAY_LAMP: how strong, by the sky.
  _wayLamp(M, camera) {
    if (game.started || game.replay?.on || !globalThis.document?.body?.classList?.contains?.('wayin')) return;
    const pos = this.group.position, q = this.group.quaternion, d = this._v.copy(camera.position).sub(pos).normalize(), a = this.atmo.ambSky, top = Math.max(a[0], a[1], a[2], 1e-5);
    const side = _nose.set(1, 0, 0).applyQuaternion(q), sunny = side.dot(this.atmo.sunDir) * Math.sign(side.dot(d) || 1);      // (how squarely the sun stands on the flank we see; under 0: behind it)
    const k = (WAY_LAMP[game.scenery?.sky] ?? 0) * (1 - THREE.MathUtils.smoothstep(sunny, 0.05, 0.5)), B = this.burn; if (k <= 0) return;
    d.y += 0.3; d.addScaledVector(_nose.set(0, 0, -1).applyQuaternion(q), 0.35).normalize();
    B.color.setRGB(0.55 + 0.45 * a[0] / top, 0.55 + 0.45 * a[1] / top, 0.55 + 0.45 * a[2] / top); B.intensity = k * 3600; B.distance = 0; B.decay = 2; B.position.copy(pos).addScaledVector(d, 60); M.lent = true;      // (lent: the burner has it back as soon as a flight begins)
  }

  // The cold north (game.scenery.north): how near the camera is, for the grade (0 from 15 km out, 1 from 7; less from high up, where
  // it is a white patch in a blue picture), and how white it is under the jet. Asked four times a second.
  _snow(north, pos, eye) {
    this.snowNear = this.snowUnder = 0; if (!north) return;
    const off = (p, W = 65536) => { const x = p.x - north.x, z = p.z - north.z; return Math.hypot(x - W * Math.round(x / W), z - W * Math.round(z / W)); };
    const S = THREE.MathUtils.smoothstep, d = off(eye);
    this.snowNear = (1 - S(d, 7000, 15000)) * (1 - 0.7 * S(eye.y, 3000, 9000));
    this.snowUnder = (1 - S(off(pos), 4600, 7500)) * (this.groundY > 1 ? 0.9 : 0.3) * Math.min(1, 2500 / Math.max(pos.y, 1));
    if (Math.abs(d - (this.snowOff ?? 1e9)) > 4000) this.snowy = this.snowNear;      // (put down there, not flown: no change to watch)
    this.snowOff = d;
  }

  // Draws the jet on top of the scenery already in world.hdr. `inside` is the view from the pilot's seat.
  render(renderer, camera, world, visible = true, inside = false) {
    const pos = this.group.position, a = this.atmo.ambSky, hz = this.atmo.ambHorizon, studio = this.studio;
    // (the light the aircraft stand in this instant, and where it comes from: the sun's, or for a blink a stroke of lightning's)
    const now = performance.now(), M = this.moment;
    M.update({ jet: this, world, combat: game.combat, camera, burnAt: this._f.copy(this.burnAt).applyQuaternion(this.group.quaternion).add(pos), fire: this.burnNow, inside, dt: Math.min(0.1, (now - this.lastDraw) / 1000), feel: game.rig?.feel ?? 1, studio });
    this._ridge(M, studio); if (!studio && !inside) this._wayLamp(M, camera);
    const e = M.light, sunDir = M.sun;
    // a set of sheets still being painted gets a few thousandths of a second of this frame
    if (this.paintId === null && !this.job) this.setPaint(this.scheme ?? { id: 'grey', plain: true });
    this.drawn++; this.lastDraw = performance.now();
    // (the static wicks, two centimetres thick, are left off where they would be under a pixel)
    const perMetre = (world.height ?? 390) / (2 * Math.tan((camera.fov ?? 60) * Math.PI / 360) * Math.max(1, camera.position.distanceTo(pos) - 5));
    if (this.body?.wicks) showWicks(this.body.wicks, 0.022 * perMetre);
    // (the kill marks: made again on the title or in the hangar only, and drawn only where they can be read)
    if (studio || !game.started) this.tally.refresh(game.progress?.record, this.model, this.scheme, game.params?.has?.('still') ? 1e9 : 2);
    this.tally.near(perMetre, inside);
    if (this.job && runSteps(this.job, 7)) { const j = this.job; this.job = null; this._done(j); }
    // (the shade where its parts meet: worked out in slices after a change of aircraft, all at once for a still; and where it lies now)
    if (this.nooks.job) this.nooks.work(game.params?.has?.('still') ? Infinity : game.started ? 2 : 4);
    this.nooks.follow(this.group); if (studio && this.stage) this._pool();
    // (the scenery may have put a sky's reflections on while the showroom was open, or the other way about)
    if (studio) {
      if (this.scene.environment !== this.studioEnv) { this.skyEnv = this.scene.environment; this.scene.environment = this.studioEnv; }
      this.scene.environmentRotation.set(0, _turn.setFromQuaternion(this.group.quaternion, 'YXZ').y, 0);      // (the lamps hang over the aircraft, whichever way it stands)
      if (this.scene.environmentIntensity !== STUDIO_ENV) { this.skyShine = this.scene.environmentIntensity; this.scene.environmentIntensity = STUDIO_ENV; }
    }
    if (this.mirror) this.mirror.group.visible = camera.position.y > (this.floorY ?? pos.y - 2) + 0.4;      // (never seen from under the floor)
    if (this.mirror && this.mirror !== this._bare) { this._bare = this.mirror; this.mirror.group.traverse(o => { if (o.material === this.mats.pilot) o.visible = false; }); }      // (nor anybody in the seat of its reflection)
    this.group.visible = visible;
    const cut = inside || !!this.hoodUp;                     // (its canopy stands open in the showroom: src/hangar-hood.js)
    this.cockpit.group.visible = cut; this.cockpit.hang?.(this.scene, cut);
    // from the pilot's seat the outside model's canopy frame, pilot and seat are in the way (a bow across the
    // panel, a helmet round the camera): the cockpit has its own inside, so they are hidden, on every aircraft
    for (const m of this.under) m.visible = !inside && !(this.studio && m.material === this.mats.pilot);          // (and nobody sits in it in the hangar)
    for (const m of this.belly) m.layers.mask = inside ? 0 : 1;
    this.tub.crew.value = this.studio ? 0 : 1;
    this.skin.alphaTest = cut ? 0.42 : 0.15;               // the opening in the skin: cut out from the seat, a dark floor from outside
    // shadows: drawn tight round the cockpit from the pilot's seat, so the canopy frame's shadow is crisp; wide otherwise
    const sh = this.sun.shadow, half = inside ? 3 : 13;
    if (sh.camera.right !== half || this.ridgeWas !== this.ridge > 0.5) {
      this.ridgeWas = this.ridge > 0.5;                      // (a wide soft lamp throws a wide soft shadow)
      Object.assign(sh.camera, { left: -half, right: half, top: half, bottom: -half });
      sh.camera.updateProjectionMatrix();
      sh.radius = inside ? 1 : 1.8 + 3 * (this.ridge > 0.5);                          // (a wing's shadow on the body has a soft edge of some ten centimetres, as the sun's own size gives it)
      sh.bias = inside ? -0.0004 : -0.0006; sh.normalBias = inside ? 0.010 : 0.035;      // (inside: near two dots of the map)
    }
    const focus = inside ? this._f.copy(this.eye).applyQuaternion(this.group.quaternion).add(pos) : pos;
    this.cockpit.light(inside, hz, e);
    if (cut) {
      this.cockpit.glass.uniforms.uHoodCheap.value = world.qualityName === 'smooth' ? 1 : 0;
      lightSeat(this.cockpit.look, this.group.quaternion, sunDir, e, hz, SKIES[game.scenery?.sky]?.lamps ?? 0.7, game.scenery?.wet ?? 0, this.time ?? 0, camera);
    }
    // (a hill in the way of the sun: the jet in its shadow is lit by the sky alone, as the land and the water beside it are. Asked four times a second)
    // (or, with the sun low, by what glows over the ridge as well: _ridge, above)
    this._mist(world, camera, pos, studio);
    this.probe.u.uJetPos.value.copy(pos); this.probe.u.uStruck.value = M.struck > 0 ? 1 : 0;
    this._meter(world, studio, inside);
    this.probe.render(renderer, this.probeRT); this.shared.uMist.value = this.probeRT.textures?.[1] ?? null;
    this.smoke.mesh.visible = !studio && this.smokeT > 0;
    if (this.smoke.mesh.visible) {
      this.smoke.sun.copy(sunDir); this.smoke.rebuild(camera.position);
      const k = 0.75 - 0.57 * this.sooty;                    // grey, then black
      this.smoke.material.uniforms.uColor.value.set((a[0] * 3.2 + e[0] * 0.085) * k, (a[1] * 3.2 + e[1] * 0.085) * k, (a[2] * 3.2 + e[2] * 0.085) * k);
    }
    this.shared.uCloudTex.value = world.cloudTexture;
    this.shared.uVeilRes.value.set(world.width, world.height);
    this.far.uCloudDist.value = world.cloudRT.textures[1]; if (this.far.uFarLow) this.far.uFarLow.value = 1400 + (world.cloudLift ?? 0);
    // (the colour of the air is the sky's at the horizon the way the camera looks, as it is for the land and the sea: src/air.js)
    const see = camera.matrixWorld.elements, air = this.atmo.sample?.(-see[8], 0.004, -see[10], AIR_NOW) ?? hz, late = 0.8 * (1 - THREE.MathUtils.smoothstep(sunDir.y, 0.06, 0.24)), grey = 0.78 * (0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]), near = i => air[i] + (Math.min(air[i], (0.22 * a[i] + grey) * 2.2) - air[i]) * late;
    this.far.uHaze.value.set(near(0), near(1), near(2));      // (airColor, for something four kilometres off)
    this.far.uSmoke.value.set(a[0] * 3.2 + e[0] * 0.085, a[1] * 3.2 + e[1] * 0.085, a[2] * 3.2 + e[2] * 0.085);
    { const k = 0.105 * (game.smokeSun ?? 1); this.far.uSmokeSun.value.set(e[0] * k, e[1] * k, e[2] * k); } this.far.uSmokeSky.value.set(a[0] * 3.2, a[1] * 3.2, a[2] * 3.2);      // (the same two apart: smoke has a bright side and a dark one)
    this.far.uFireK.value = 0.48 + 0.52 * Math.min(1, (0.3 * e[0] + 0.6 * e[1] + 0.1 * e[2]) / 13);      // (the darker the hour the wider the eye is open: flames came out cream at dusk)
    if (studio) {                                            // the key light: soft white, high off the nose to the right
      this.sun.color.setRGB(2.3, 2.2, 2.1);
      this.sun.position.copy(focus).add(this._v.set(-0.46, 0.68, -0.57).normalize().multiplyScalar(40).applyQuaternion(this.group.quaternion));
    } else {
      this.sun.color.setRGB(e[0], e[1], e[2]);
      this.sun.position.copy(focus).addScaledVector(sunDir, 40);
    }
    this.sun.target.position.copy(focus);
    { const q = this._qt ??= new THREE.Quaternion(); q.copy(this.group.quaternion).invert(); this.tub.eye.value.copy(camera.position).sub(pos).applyQuaternion(q); this.tub.sun.value.copy(this.sun.position).sub(focus).normalize().applyQuaternion(q); }      // (whoever looks into the cockpit from outside)
    if (this.flown.frost > 0.01) this.flown.nose.value.set(0, 0, -1).applyQuaternion(this.group.quaternion).transformDirection(camera.matrixWorldInverse);
    const G = this.glass.clear.userData.look; G.uSunLit.value.set(e[0], e[1], e[2]); G.uWet.value.set(studio ? 0 : this.soak.value, (this.time ?? 0) % 3600); G.uSunAt.value.copy(sunDir); if (camera.matrixWorldInverse) { camera.updateMatrixWorld(); G.uSunAt.value.transformDirection(camera.matrixWorldInverse); }
    for (const t of this.trails) {
      if (studio) break;
      t.rebuild(camera.position);
      t.material.uniforms.uColor.value.set(a[0] * 3 + e[0] * 0.1, a[1] * 3 + e[1] * 0.1, a[2] * 3 + e[2] * 0.1);
    }
    const spray = !studio && this.sprayT > 0;
    this.spray.mesh.visible = spray; this.furrow.mesh.visible = spray && !this.seaWash;      // (sea-wash.js lies in the furrow's place)
    if (spray) {
      this.spray.sun.copy(sunDir); this.spray.rebuild(camera.position); this.furrow.rebuild(camera.position);
      // white in whatever light there is; the furrow is the sea a good deal darker
      this.spray.material.uniforms.uColor.value.set(a[0] * 3.5 + e[0] * 0.15, a[1] * 3.5 + e[1] * 0.15, a[2] * 3.5 + e[2] * 0.15);
      this.furrow.material.uniforms.uColor.value.set(a[0] * 0.12, a[1] * 0.16, a[2] * 0.2);
    }
    this.contrail.mesh.visible = pos.y > 6000 && !studio;    // (nothing to draw lower down)
    if (this.contrail.mesh.visible) { this.contrail.sun.copy(sunDir); this.contrail.rebuild(camera.position); }
    this.contrail.material.uniforms.uColor.value.set(a[0] * 3.4 + e[0] * 0.13, a[1] * 3.4 + e[1] * 0.13, a[2] * 3.4 + e[2] * 0.13);
    // (no whiter than a cloud is under this sky: at noon it was half as bright again as any, a sheet of paper laid over the wings. And with a low sun behind it, mist glows. Round 23)
    { const k = 0.12 * (1 + 1.2 * this.against.value), C = this.vapour.material.uniforms.uColor.value.set(a[0] * 3.2 + e[0] * k, a[1] * 3.2 + e[1] * k, a[2] * 3.2 + e[2] * k), l = 0.2126 * C.x + 0.7152 * C.y + 0.0722 * C.z; if (l > 1.2) C.multiplyScalar(1.2 / l); }
    this.collar.material.uniforms.uColor.value.copy(this.vapour.material.uniforms.uColor.value);
    // lamps and formation strips: lit by how dark the sky is (the scenery's own number for its lamps), off at noon
    // (the plumes: a good deal of their light is lost against a noon sky)
    const turning = studio ? null : game.scenery?.turning;                // (one sky passing into another: the lamps, the paint and the grade go over with it)
    const out = SKIES[game.scenery?.sky]?.lamps ?? 0.7, dark = studio ? (this.stage?.wall.visible === false ? 0.10 + 0.30 * Math.min(1, out) : 0.45) : turning?.lamps ?? SKIES[game.scenery?.sky]?.lamps ?? 0.7;      // (in the showroom every lamp is on, but low: in a dark hall their pools coloured a whole nose green)
    this.dark = dark;
    // light from below: what the ground under the jet sends up (asked for four times a second, eased), and what a cloud
    // deck would (the probe says how much of one is there: BELOW_LIGHT)
    if (!studio && (this.groundIn = (this.groundIn ?? 0) - 1) < 0) { this.groundIn = 15; this.groundY = game.scenery?.heightAt?.(pos.x, pos.z) ?? 0; this.overLand = this.groundY > 1 ? Math.min(1, 2500 / Math.max(pos.y, 1)) : 0; this._snow(game.scenery?.north, pos, camera.position); }
    this.landLit = (this.landLit ?? 0) + ((this.overLand ?? 0) - (this.landLit ?? 0)) * 0.05;
    const up = Math.max(0.06, this.atmo.sunDir.y), lit = studio ? 0 : 1, below = k => lit * (e[k] * up + a[k] * 3);
    this.shared.uDeck.value.set(below(0), below(1), below(2)).multiplyScalar(0.62);
    // (snow sends up six times what green land does, and white: over it the belly is lit as over a cloud deck; drift ice, a third of that)
    const white = this.snowLit = (this.snowLit ?? 0) + ((this.snowUnder ?? 0) - (this.snowLit ?? 0)) * 0.05, green = Math.max(0, this.landLit - white);
    // (and what the sea sends up besides the colour of its water, which is in the surroundings already: the glitter, foam, and the lit air between: `under` in the grade.
    // Without it every belly at noon was a black cut-out. More of it is air the higher one flies, as pale as the haze is)
    const sea = (this.underNow ?? 0) * (1 - 0.8 * green - white) * (0.7 + 0.5 * Math.min(1, pos.y / 3000)), land = green;
    this.shared.uGround.value.set(below(0) * (0.23 * land + 0.96 * white + 0.88 * sea), below(1) * (0.22 * land + 1.01 * white + 0.98 * sea), below(2) * (0.14 * land + 1.08 * white + 1.04 * sea));
    if (studio && this.floorGlow) this.shared.uGround.value.fromArray(this.floorGlow);      // (what the lit floor of the hangar's hall sends up: hangar-room.js)
    // (standing or rolling: concrete under it is twice as bright as grass, a deck a third; and right over the ground the jet takes the sun off what it sees)
    const off = this.floorUnder == null ? 1e9 : pos.y - this.floorUnder;
    if (!studio && off < 60) {
      const k = 1 - off / 60, own = 1 - 0.5 * Math.max(0, 1 - off / 8), G = this.shared.uGround.value, onDeck = this.floorUnder > (this.groundY ?? 0) + 5, c = i => (onDeck ? 0.055 : 0.30 - 0.02 * i) * own;
      G.set(G.x + (below(0) * c(0) - G.x) * k, G.y + (below(1) * c(1) - G.y) * k, G.z + (below(2) * c(2) - G.z) * k);
      // after dark: the lamps along the runway's edges, fifty metres apart, light it from both sides one after another as it rolls by; a deck's floodlights lie still
      const b = game.scenery?.base, glow = dark, x = b ? pos.x - b.x : 0, z = b ? pos.z - b.z : 0, c1 = b ? Math.cos(b.heading) : 1, s1 = b ? Math.sin(b.heading) : 0;
      const pass = Math.cos((x * c1 + z * s1) * Math.PI / 50) ** 2, by = onDeck ? 0.06 : b && Math.abs(z * c1 - x * s1) < 30 && Math.abs(x * c1 + z * s1) < 520 ? 0.02 + 0.09 * pass * pass : 0.02, lampE = glow * by * Math.max(0, 1 - off / 25);
      G.x += lampE; G.y += lampE * 0.76; G.z += lampE * 0.46;
    }
    this.snowy = studio ? 0 : (this.snowy ?? 0) + THREE.MathUtils.clamp((this.snowNear ?? 0) - (this.snowy ?? 0), -0.01, 0.01);      // (the grade comes over in about two seconds at the most sudden)
    // How much of the sun and the sky the paint gives back, and the picture's grade, both by the sky (src/grade.js)
    const look = studio ? (this.stage?.wall.visible ? 'studio' : 'hall') : game.scenery?.sky ?? 'dusk';      // (the hangar's hall stands in for the painted wall as soon as it has been fetched)
    const grade = turning ? gradeBetween(turning) : gradeFor(look); world.setAir?.(grade.air ?? world.air); this.meterKey = grade.meter ?? 0; this.underNow = grade.under ?? 0.06; this.day.value.fromArray(grade.day); this.farDay.value.copy(this.day.value).multiplyScalar(grade.others);
    // (the camera looks past the aircraft into a low sun or the moon: PAINT_SKY. All of it within some twenty degrees, nothing beyond seventy; half when a hill has the sun)
    { const v = this._v.copy(pos).sub(camera.position), d = v.length(); this.against.value = studio || inside || d < 1 ? 0 : (1 - THREE.MathUtils.smoothstep(sunDir.y, 0.12, 0.5)) * THREE.MathUtils.smoothstep(v.dot(sunDir) / d, 0.35, 0.92) * (1 - 0.5 * (this.hillNow ?? 0)); this.day.value.y *= 1 - 0.3 * this.against.value; }
    // (round 27: what is one number for the whole skin is worked out here, once a frame, and not at every point: how black the coat is let be (a dark METAL never less than four tenths: by moonlight HD-90 was white), then how much of the surroundings its film,
    // its polish and its colour give back: FILM, PAINT_SKY)
    { const u = this.skin.userData, S = this.skin.envMapIntensity, ag = this.against.value, D = this.day.value.y, k = grade.ink ?? 0, half = 0.5 + 0.5 * D, wet = this.soak.value;
      u.ink?.value.set((u.inkOf ?? 0) * (this.skin.metalness > 0.8 ? 0.4 + 0.6 * Math.max(0, k) : k), (studio ? 0.4 : 1) * half * (1 - 0.4 * ag), (S + (0.62 * Math.max(S, 1) - S) * wet) * half * (1 - 0.4 * ag), Math.max(S, 1) * (0.6 + 0.4 * D) * (1 - 0.5 * ag)); }
    // (over a runway or a deck: there at once when put down on it for a film, else over about two seconds)
    const low = studio || this.floorUnder == null ? 0 : (1 - THREE.MathUtils.smoothstep(pos.y - this.floorUnder, 15, 220)) * (this.floorUnder > (this.groundY ?? 0) + 5 ? 0.6 : 1);      // (a deck out at sea has no hill beside it: it needs less)
    this.lowly = low > 0.59 && this.floorWas == null ? low : (this.lowly ?? 0) + THREE.MathUtils.clamp(low - (this.lowly ?? 0), -0.008, 0.008); this.floorWas = this.floorUnder;
    game.post?.look?.(turning || this.snowy > 0 || this.lowly > 0 ? overGround(overSnow(turning ? gradeBetween(turning, inside) : gradeFor(look, inside), this.snowy, inside), studio ? 0 : this.lowly, inside) : look, inside && !studio);
    const steps = (world.qualityName === 'smooth' ? 7 : 10) - (this.model.anchors.flames.length > 2 ? 3 : 0);                     // (fewer steps through the fire where the phone asks for less work)
    const noon = this.noon = Math.max(Math.min(1, (0.3 * e[0] + 0.6 * e[1] + 0.1 * e[2]) / 13), 0.9 * (1 - Math.min(1, dark * 1.6)));      // (how much day there is, by the sun or under a grey sky by how few lamps are lit: src/plume.js)
    for (const f of this.flames) { const u = f.material.uniforms; u.uSteps.value = steps; u.uNoon.value = studio ? 0.35 : noon * noon; u.uGain.value = (1.12 - 0.17 * Math.min(1, dark * 1.4)) * (1 - 0.3 * Math.min(1, (0.3 * e[0] + 0.6 * e[1] + 0.1 * e[2]) / 13));      // (against a noon sky there is not much of it to see; at dusk it is the brightest thing there is)
      u.uAir.value.set(a[0] * 1.6 + e[0] * 0.05, a[1] * 1.6 + e[1] * 0.05, a[2] * 1.6 + e[2] * 0.05); }
    this.lamps.visible = (dark > 0.01 || this.landingOn > 0) && !inside;      // (the landing lamp is lit by day too)
    this.lamps.material.uniforms.uOn.value = dark > 0.01 ? 0.55 + 0.45 * dark : 0;
    this.lamps.material.uniforms.uScale.value = world.height ?? 400;
    // (the landing lamp is a glare on the runway, six times a wingtip lamp across; in the showroom it stays a small lamp)
    this.lamps.material.uniforms.uLand.value = studio ? 0.5 : 2.0;
    this.mats.lights.emissiveIntensity = 1.3 * dark;
    this.lampGlow.show(camera, this.group, this.lamps.geometry.attributes.position, inside ? 0 : dark, this.time);      // (the lamps' light on the skin beside them: skin-glow.js)
    this.mats.pilot.emissiveIntensity = this.mats.seat.emissiveIntensity = dark; this.tub.more.value.y = 0.12 + 0.5 * dark; this.tub.more.value.w = dark;      // the instruments' glow on the pilot, seen through the glass after dark
    game.post?.sunAt?.(camera, this.atmo.sunDir, world.sunAtCamera, studio ? 0 : world.bgPass?.u.uSunDisc.value ?? 0, this.moment);
    // the air behind the pipes shakes: no pass of its own, the last pass of the picture (shaders.js) reads that one spot
    // of it a little to the side. Where it is on the screen: a plume's length behind the pipes.
    const heat = game.post?.final?.u.uHeat?.value;
    if (heat) {
      const way = game.post.final.u.uHeatWay.value.set(0, 1, 1); heat.w = 0;
      if (visible && !inside && !studio) {
        const still = off < 6 ? (1 - THREE.MathUtils.smoothstep(game.flight?.speed ?? 99, 15, 70)) * Math.min(1, this.burnNow / 12) : 0;      // (standing with the burner lit the hot air stays where it is, and piles up: a patch twice as wide, further back)
        // (a pusher's hot air leaves by the slots in its sides, ahead of the blades: a smaller patch, just behind them)
        const slots = this.model.anchors.slots, side = this.model.anchors.flameless && slots?.length > 0, v = this._v.copy(this.pipes);
        if (side) { v.set(0, 0, 0); for (const p of slots) v.add(p); v.multiplyScalar(1 / slots.length); v.z += 1.6; } else v.z += 3 + 6.5 * this.burner.reach * this.burner.length + 3.5 * still;
        // (LOOK, round 22: `beam`, 0 from right behind, 1 from the side. There it is no round patch but a trail, narrower and reaching further back, and what shakes in it runs away along it)
        const aft = (this._aft ??= new THREE.Vector3()).set(0, 0, 1).applyQuaternion(this.group.quaternion), beam = side ? 0 : Math.sqrt(Math.max(0, 1 - ((aft.x * (camera.position.x - pos.x) + aft.y * (camera.position.y - pos.y) + aft.z * (camera.position.z - pos.z)) / (camera.position.distanceTo(pos) || 1)) ** 2));
        const slim = 1 - 0.5 * beam, long = v.z - this.pipes.z + 5 * beam; if (!side) v.z += 5 * beam;
        v.applyQuaternion(this.group.quaternion).add(pos); aft.multiplyScalar(long).add(v);
        const far = v.distanceTo(camera.position); v.project(camera);
        if (v.z < 1 && far > 4) heat.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, Math.min(0.35, (side ? 1.7 : 2.6 + 0.7 * this.noon * this.burner.power + 3.2 * still) * slim * camera.projectionMatrix.elements[5] * 0.5 / far), side ? 0.004 + 0.003 * this.inputs.now.thrust : 0.004 + (0.010 + 0.011 * this.noon) * this.burner.power + 0.005 * still);      // (by day the shaking of the air is most of what there is to see of the burner)
        if (heat.w > 0 && !side) { aft.project(camera); const x = (aft.x - v.x) * 0.5 * camera.aspect, y = (aft.y - v.y) * 0.5, l = Math.hypot(x, y); if (aft.z < 1 && l > 1e-3) way.set(x / l, y / l, Math.min(6, Math.max(1, l / heat.z))); }
      }
    }
    if (heat && game.takeoff?.haze > 0) { heat.set(0.5, 0.42, 1.05, game.takeoff.haze); game.post.final.u.uHeatWay.value.set(0, 1, 1); }      // (a long lens down the runway: all of the picture trembles, src/takeoff.js)
    (this.groundShade ??= new GroundShade(this)).update(camera, world, visible && !studio, inside, dark, sunDir);      // its shadow and its lamps on runway and deck
    (this.glory ??= new Glory(this)).update(camera, world, this.atmo.sunDir, visible && !studio && this.ridge < 0.01);      // its shadow on the cloud below it, and the rings round that
    (this.trace ??= new Trace(this)).update(camera, world, this.atmo.sunDir, visible && !studio && this.hill < 0.5);      // ...and on open land and sea
    this._twin(renderer, world, camera);
    sendRenewed(renderer);      // (pictures that have changed go to the chip now, not in the middle of the scene: textures.js)
    renderer.setRenderTarget(world.hdr);
    // (with the sky and sea in the scene the picture is wiped by the renderer itself, after the shadows: see World.makeBackdrop)
    if (world.backdrop?.parent) renderer.autoClear = true; else renderer.clear(false, true, false);
    try { renderer.render(this.scene, camera); } finally { renderer.autoClear = false; }
    world.finish?.();
  }
  // Round 25: in the hangar's hall its reflection is a small picture of its own, which the concrete then shows soft and drawn out toward whoever looks (hangar-room.js, `twinIn`).
  // Drawn at full size straight through the floor, as it still is over the plain walls that stand in for the hall, it was sharp in every point: bright scraps of missiles, legs and rivets under
  // each aircraft, which no concrete shows. A quarter of the points, so it costs less than it did.
  _twin(renderer, world, camera) {
    const M = this.mirror, soft = this.studio && !!M && this.stage?.wall.visible === false, U = this.twinIn; if (U) U.value.z = 0;
    if (!soft || !U || !M.group.visible || typeof renderer.getClearAlpha !== 'function') { if (!this.studio && this.twinRT) { this.twinRT.dispose(); this.twinRT = null; } return; }
    const w = Math.min(TWIN, Math.max(8, Math.round((world.width ?? 844) / 2))), h = Math.max(8, Math.round(w * (world.height ?? 390) / (world.width || 844)));
    if (!this.twinRT) { this.twinRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.twinRT.texture.name = 'twin'; }
    else if (this.twinRT.width !== w || this.twinRT.height !== h) this.twinRT.setSize(w, h);
    const bit = 1 << 9, map = renderer.shadowMap, auto = map.autoUpdate, due = map.needsUpdate, wiped = renderer.autoClear, seen = camera.layers.mask, clear = renderer.getClearColor(this._cc ??= new THREE.Color()), alpha = renderer.getClearAlpha();
    M.group.traverse(o => { if (o.layers.mask) o.layers.mask |= bit; }); this.sun.layers.mask |= bit; this.burn.layers.mask |= bit; if (this.cockpit?.flood) this.cockpit.flood.layers.mask |= bit;      // (the same lamps as for the picture itself: another count of them would be other shaders)
    try {
      camera.layers.mask = bit; map.autoUpdate = map.needsUpdate = false; renderer.autoClear = true; renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(this.twinRT); renderer.render(this.scene, camera);
    } finally { camera.layers.mask = seen; map.autoUpdate = auto; map.needsUpdate = due; renderer.autoClear = wiped; renderer.setClearColor(this._cc, alpha); M.group.visible = false; }
    U.value.set(1 / (world.width || 844), 1 / (world.height || 390), 1); this.twinMap.value = this.twinRT.texture;
    // (where in the picture it can be at all: the floor asks for it only there)
    const B = this.model.size?.box, at = this.twinBox?.value; if (!at) return; at.set(0, 0, 1, 1); if (!B) return;
    let x0 = 1, y0 = 1, x1 = 0, y1 = 0; for (let i = 0; i < 8; i++) { const v = this._v.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z).applyMatrix4(M.group.matrixWorld).applyMatrix4(camera.matrixWorldInverse); if (v.z > -0.2) return; v.applyMatrix4(camera.projectionMatrix); const x = 0.5 + 0.5 * v.x, y = 0.5 + 0.5 * v.y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    at.set(x0 - 0.03, y0 - 0.06, x1 + 0.03, y1 + 0.06);
  }
}
const TWIN = 640;      // how wide that picture is at most, points

// The wake over the sea as the game builds it, laid on a flat blue sea with an aircraft 40 m above it: for the model
// viewer, to judge its width and softness without flying (the light is the viewer's, not the game's).
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/jet.js:sprayPreview shots/x.png '{"ownMaterials":true,"sky":"noon"}'
export async function sprayPreview(id = FIRST, opts = {}) {
  const group = new THREE.Group(), wet = opts.wet ?? 1, step = opts.step ?? 5.3, v = new THREE.Vector3();
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 330).rotateX(-Math.PI / 2).translate(0, 0, 110), new THREE.MeshBasicMaterial({ color: 0x0c3f63 }));
  const spray = wakeTrail(SPRAY), furrow = wakeTrail(FURROW);
  for (let i = 47; i >= 0; i--) { spray.push(v.set(0, 1.0 + 3.0 * wet, 8 + i * step), wet * SPRAY.alpha); furrow.push(v.set(0, 0.2, 8 + i * step), wet * FURROW.alpha); }
  for (const t of [furrow, spray]) t.rebuild(v.set(0, 300, 60));      // (laid flat: the game turns it to face the camera)
  spray.material.uniforms.uColor.value.set(1, 1, 1); furrow.material.uniforms.uColor.value.set(0.02, 0.05, 0.08);
  const jet = await lookPreview(id, { paint: 'grey' });
  jet.position.y = opts.height ?? 40;
  group.add(sea, furrow.mesh, spray.mesh, jet);
  return group;
}
