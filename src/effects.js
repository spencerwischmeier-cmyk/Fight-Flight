// Things that glow, smoke and streak: sprites for fire and flares, ribbons for missile smoke,
// lines for gun tracers. All of them check the cloud picture so they hide behind clouds properly.
import * as THREE from 'three';
import { AIR_GLSL } from './air.js';
import { wantSmoke } from './smoke-picture.js';
import { wantBoil } from './boil-picture.js';
import { BURST, HEAT, SIDE, PX, N as BURST_N, wantBurst } from './burst-picture.js';
import { FIRELIGHT, FIRELIGHT_PARS } from './fire-light.js';
import { COVER, COVER_PARS } from './smoke-cover.js';
import { InSight } from './in-sight.js';

// Shared by every shader here: is there cloud between the camera and a point this far away?
export const FAR_PARS = /* glsl */`
uniform sampler2D uCloudTex, uCloudDist;
uniform vec2 uVeilRes;
float cloudInFront(float dist) {
  vec2 uv = gl_FragCoord.xy / uVeilRes;
  float through = texture2D(uCloudTex, uv).a; if (through > 0.998) return 0.0;          // (clear air: how far off a cloud is need not be asked)
  float cd = textureLod(uCloudDist, uv, 0.0).r;
  return smoothstep(cd * 0.8, cd * 1.2 + 60.0, dist) * (1.0 - through);
}`;

// What lights smoke: the sun and the sky apart (jet.js sets both each frame), and the air in front of it.
// what earth thrown up looks like (rag 3: dust, clods), red green and blue: grey-brown at home, and a country whose ground is red says so while it is up
export const EARTH = { value: new THREE.Vector3(1, 0.82, 0.62) };
export const lights = far => ({ uSmokeSun: far.uSmokeSun ?? { value: new THREE.Vector3(1.3, 1.2, 1.05) }, uSmokeSky: far.uSmokeSky ?? { value: new THREE.Vector3(0.3, 0.36, 0.45) }, uHaze: far.uHaze ?? { value: new THREE.Vector3(0.5, 0.6, 0.7) }, uHazeB: far.uHazeB ?? { value: 0 }, uFireK: far.uFireK ?? { value: 1 }, uPuffs: wantSmoke(), ...FIRELIGHT, ...COVER });

// Lets a standard three.js material (the enemy jets) fade into haze and hide behind cloud.
export function withFar(mat, far) {
  const day = mat.metalness > 0.1 && !!far?.uDay;
  // (LIGHT, round 17: under the clouds it goes dark where the land and the sea below it do: the same sum as the player's, PROBE_FRAG in jet.js, once a corner)
  const under = day && !!far.uFarMap, shade = under ? `
        vFarSun = 1.0; { float below = uFarLow - vFarWorld.y, same = smoothstep(0.0, 500.0, below) * smoothstep(0.10, 0.32, uFarSun.y);
          if (same > 0.0) { vec2 az = uFarSun.xz / uFarSun.y, q = vFarWorld.xz - uFarDrift.xy; vec4 wa = textureLod(uFarMap, (q + az * (below + 300.0)) / 65536.0, 0.0), wb = textureLod(uFarMap, (q + az * (below + 1800.0)) / 65536.0, 0.0);
            vFarSun = mix(1.0, (1.0 - 0.9 * wa.r) * (1.0 - 0.9 * wb.r * smoothstep(0.3, 0.6, wb.g)), same); } }` : '';
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, far);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFarWorld;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 farPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          farPos = instanceMatrix * farPos;
        #endif
        vFarWorld = (modelMatrix * farPos).xyz;${shade}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFarWorld;\nuniform vec3 uHaze; uniform float uHazeB;\n' + AIR_GLSL + FAR_PARS)
      .replace('#include <dithering_fragment>', `{
          float dist = length(vFarWorld - cameraPosition);
          vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes);
          vec3 col = mix(uHaze, gl_FragColor.rgb, airLeft(uHazeB * dist * airShare(cameraPosition.y, vFarWorld.y), dist));      // (src/air.js: as the sea and the land beside it)
          gl_FragColor.rgb = mix(col, cl.rgb / max(1.0 - cl.a, 0.2), cloudInFront(dist));
        }
        #include <dithering_fragment>`);
    // (LOOK, round 10) aircraft give back as much of the sun and the sky as the player's own does (`jet.day`: less of
    // both at noon, when grey paint came out white). Known by being metal: ships and sites are not (0.05).
    // (round 23: a quarter of what is held back of the sky is let through to them, so that sun to shade is four to one, as on the player's own paint, PAINT_SKY in jet.js; it was six to one)
    if (under) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFarMap; uniform vec3 uFarDrift, uFarSun; uniform float uFarLow; varying float vFarSun;');
      // (and what comes up from the sea and the land lights its belly, as the player's: BELOW_LIGHT)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFarBelow; varying float vFarSun;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= vFarSun; reflectedLight.directSpecular *= vFarSun;
        { float down = 0.5 - 0.5 * (vec4(normal, 0.0) * viewMatrix).y; reflectedLight.indirectDiffuse += uFarBelow * (down * down * uDay.x / max(uDay.y, 0.1)) * BRDF_Lambert(diffuseColor.rgb * (1.0 - 0.6 * metalnessFactor)); }`);
    }
    if (day) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uDay;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= uDay.x; reflectedLight.directSpecular *= uDay.x; reflectedLight.indirectDiffuse *= mix(uDay.y, 1.0, 0.25); reflectedLight.indirectSpecular *= 0.25 + 0.75 * uDay.y;');
  };
  mat.customProgramCacheKey = () => 'far-' + mat.type + (day ? '-day' : '') + (under ? '-shade' : '');
  return mat;
}

// ---------------------------------------------------------------- sprites
// Round, camera-facing puffs. Each has a glow colour (adds light) and a smoke amount (covers what is behind).
// One may be drawn out into a streak instead (round 9: a spark is a line of light, not a dot): see `streak`.
export class Sprites {
  constructor(max, far, noise) {
    this.max = max; this.count = 0; this.ex = this.ey = this.ez = this.fx = this.fy = 0.5; this.fz = -0.5; this.wide = 1e6; this.least = 1e-9;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aPos = new Float32Array(max * 4); this.aCol = new Float32Array(max * 4); this.aMisc = new Float32Array(max * 4); this.floor = this.gx = this.gz = 0; this.aLay = new Float32Array(max * 2); this.lays = 0; this.aDir = new Float32Array(max * 3); this.streaks = 0;
    const attr = (arr, n) => new THREE.InstancedBufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aPos', attr(this.aPos, 4)); g.setAttribute('aCol', attr(this.aCol, 4)); g.setAttribute('aMisc', attr(this.aMisc, 4)); g.setAttribute('aDir', attr(this.aDir, 3)); g.setAttribute('aLay', attr(this.aLay, 2));
    g.instanceCount = 0;
    wantBurst();
    this.material = new THREE.ShaderMaterial({
      uniforms: { ...far, ...lights(far), uNoise: { value: noise }, uBoil: wantBoil(), uBurst: BURST, uHeat: HEAT, uEarth: EARTH, uSunView: { value: new THREE.Vector3(0, 0, 1) } },
      // what a puff is, by `rag`: 0 a clean glow; up to 1 old soft smoke, or a flame if it glows; 2 hard rolling smoke (with fire in it if it glows); 3 the same as dust, the colour of earth;
      // (0 with `shade` 1.3: a spark, a line that is bright at its head and dies away behind it)
      // 4 a jet of water, 4.4 the same of earth; 5 soft smoke whatever it does; 6 the burst of a missile (src/burst-picture.js): g is which of its pictures, r how brightly it burns, `streak` half
      // its height along the way it flew; r under 0: water thrown up, whose pictures lie behind the burst's. `seed`: which lump (its whole part) and how it is turned (the rest: let that creep and it rolls).
      vertexShader: /* glsl */`
        attribute vec4 aPos, aCol, aMisc; attribute vec3 aDir; attribute vec2 aLay;
        uniform vec3 uSunView, uHaze, uSmokeSun, uSmokeSky, uEarth; uniform float uHazeB, uFireK;
        varying vec2 vUv, vQ, vUp; varying vec4 vCol; varying vec3 vSun, vLeft; flat varying vec4 vCell; varying vec4 vHow; varying vec3 vFire, vWay; varying float vSeen; flat varying vec4 vPart, vWhen; flat varying vec3 vTone;
        ${AIR_GLSL}${FIRELIGHT_PARS}${COVER_PARS}
        void main() {
          vSeen = uncovered(aPos.xyz); vec4 mv = viewMatrix * vec4(aPos.xyz, 1.0);
          float dist = length(mv.xyz), glow = aCol.r;
          // a streak: the puff drawn out along the way it is going, as seen from here
          vec2 dir = mat3(viewMatrix)[0].xy * aDir.x + mat3(viewMatrix)[1].xy * aDir.y + mat3(viewMatrix)[2].xy * aDir.z;
          float len = length(dir), rag = aMisc.y, kind = rag < 0.001 ? 0.0 : rag < 1.5 ? (glow > 1.0 ? 3.0 : 2.0) : rag < 3.5 ? 1.0 : rag < 4.5 ? 4.0 : rag < 5.5 ? 2.0 : 5.0;
          // (it stands by the world's own up, not the picture's: a lump that leaned over with every bank of the eye would be a card)
          vec2 up = viewMatrix[1].xy; up = dot(up, up) > 1e-4 ? normalize(up) : vec2(0.0, 1.0);
          vec2 y = len > 1e-4 ? dir / len : up, x = vec2(y.y, -y.x), off = x * position.x * aPos.w + y * position.y * (aPos.w + len);
          // (round 26: the ball a burst leaves leans over as the wind takes its top on faster than its foot: how far, 0 to 255, is packed over the picture's number)
          if (kind > 4.5 && aCol.r >= 0.0) off += (mat3(viewMatrix) * vec3(0.87, 0.0, 0.43)).xy * dot(off, up) * floor(aCol.g / 64.0) * 0.0032;
          mv.xy += off;
          float whole = floor(aMisc.x), turn = kind < 2.5 ? fract(aMisc.x) * 6.2831853 : 0.0, c = cos(turn), s = sin(turn), flip = mod(floor(whole * 0.25), 2.0) < 0.5 ? 1.0 : -1.0;
          mat2 R = mat2(c, -s, s, c);          // (from the puff's own axes to the lump's)
          vUv = position.xy; vQ = R * position.xy; vec2 sun = R * vec2(dot(uSunView.xy, x), dot(uSunView.xy, y)); vUp = R * vec2(dot(up, x), dot(up, y));
          vQ.x *= flip; sun.x *= flip; vUp.x *= flip; vSun = vec3(sun, uSunView.z);
          if (kind > 4.5) { vQ = vec2(vQ.y, vQ.x); vSun.xy = vSun.yx; vUp = vUp.yx; }          // (its pictures lie on their side: the way it flew is to the right in them)
          vCell = kind < 2.5 ? vec4(mod(whole, 4.0), kind - 1.0, kind, 0.0) : vec4(mod(whole, 2.0) + (kind > 3.5 ? 2.0 : 0.0), 2.0, kind, 0.0); if (rag > 2.5 && rag < 3.5) vCell.w = 1.0; if (rag > 1.5 && rag < 2.5) vCell.w = -fract(rag) * 2.0; if (rag > 4.2 && rag < 4.5) vCell.w = 1.0; if (kind > 4.5) vCell = vec4(floor(mod(aCol.g, 64.0)), fract(aCol.g), kind, 0.0);
          vCol = aCol; vHow = vec4(aMisc.z, dist, fract(aMisc.x * 0.37), 1.0);
          // (what would hang below the water, or the ground it stands on, fades out there: the sea is painted, and the land cut it off along a ruled line)
          vec3 out1 = vec3(off, 0.0); float high = aPos.y - aMisc.w + dot(viewMatrix[1].xyz, out1) - aLay.x * dot(viewMatrix[0].xyz, out1) - aLay.y * dot(viewMatrix[2].xyz, out1); vHow.w = high / aPos.w;          // (and along the slope of a hillside: aLay)
          vLeft = airLeft(uHazeB * dist * airShare(cameraPosition.y, aPos.y), dist);
          // (the fires round it: what falls on this corner of its face, and from where, in the lump's own axes as the sun's is)
          vFire = vec3(0.0); vWay = vec3(0.0);
          if (kind > 0.5 && uFireHue[0].r > 0.0) { vec3 way; vFire = fireOn(aPos.xyz + vec3(off, 0.3 * aPos.w) * mat3(viewMatrix), way); way = mat3(viewMatrix) * way; vWay = vec3(R * vec2(dot(way.xy, x), dot(way.xy, y)), way.z); vWay.x *= flip; if (kind > 4.5) vWay.xy = vWay.yx; }
          // (round 32: what is one and the same all over a puff is worked out here, at its four corners, and not at every point: how pale its smoke is, and how much of the light by night and of the fires it gives back; where on the
          // sheet a burst's two pictures lie, and by its age how far it has melted, cooled, and thinned)
          float pale = aMisc.z; vTone = pale * (0.8 + 0.2 * smoothstep(0.1, 0.6, pale)) * mix(mix(vec3(1.12, 1.0, 0.82), vec3(1.0, 0.97, 0.93), smoothstep(0.15, 0.5, pale)), uEarth, max(vCell.w, 0.0)) * (1.0 + max(3.6 * (1.0 - smoothstep(0.12, 0.30, uSmokeSky.g)), 1.5 - 1.5 * smoothstep(0.45, 1.3, uSmokeSky.g + uSmokeSun.g)) * (1.0 - smoothstep(0.06, 0.42, pale)));
          vFire *= mix(vec3(0.72, 0.50, 0.27), vec3(1.0), smoothstep(0.48, 0.85, uFireK)) * (1.0 + 0.10 * (1.0 - uFireK) * (1.0 / max(pale, 0.05) - 1.0));          // (after dark soot gives back more of a fire than it truly does: black smoke beside a fire at night was a hole in the picture)
          vPart = vWhen = vec4(0.0);
          if (kind > 4.5) { float at = vCell.x, when = vCell.x + vCell.y; vPart = vec4(mod(at, ${SIDE.toFixed(1)}), floor(at / ${SIDE.toFixed(1)} + 0.001), mod(at + 1.0, ${SIDE.toFixed(1)}), floor((at + 1.0) / ${SIDE.toFixed(1)} + 0.001)) * ${PX.toFixed(1)};
            vWhen = vec4(glow > 0.0 ? 1.0 - smoothstep(9.0, 26.0, when) : 0.0, at > 34.5 ? 1.0 : glow > 0.0 ? smoothstep(14.5, 25.0, when) : 0.0, smoothstep(20.0, 38.0, when), smoothstep(7.0, 21.0, when)); }
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uNoise, uPuffs, uBoil, uBurst, uHeat; uniform vec3 uSmokeSun, uSmokeSky, uHaze; uniform float uFireK;
        varying vec2 vUv, vQ, vUp; varying vec4 vCol; varying vec3 vSun, vLeft; flat varying vec4 vCell; varying vec4 vHow; varying vec3 vFire, vWay; varying float vSeen; flat varying vec4 vPart, vWhen; flat varying vec3 vTone;
        ${FAR_PARS}
        void main() {
          float r = length(vUv);
          if ((r > 1.0 && vCell.z < 4.5) || vSeen < 0.01) discard;
          if (vCell.z < 0.5) { gl_FragColor = vec4(vCol.rgb * (vHow.x > 1.25 && vHow.x < 1.35 ? exp(-vUv.x * vUv.x * 5.0) * (1.0 - r * r) * (0.10 + 0.90 * smoothstep(-0.9, 0.7, vUv.y)) : vHow.x > 1.5 ? exp(-r * 5.0) * (1.0 - r) * (1.0 - r) * 1.6 : exp(-r * r * 5.0) * (1.0 - r * r)) * (vHow.x > 1.2 ? uFireK * uFireK : 1.0) * vLeft, 0.0) * (1.0 - cloudInFront(vHow.y)) * vSeen; return; }
          vec2 n = texture2D(uNoise, vUv * 0.21 + vec2(vHow.z, vHow.z * 1.7)).rg * 2.2 - 0.6;          // (nearly all of the noise lies between a third and two thirds)
          vec2 q = vQ * 0.97 + (n - 0.5) * 0.07; vec4 t; float heat = 0.0, melt = 0.0, deep = 0.0, cool = 0.0;
          if (vCell.z > 4.5) {          // the burst: two of its pictures, one going over into the next
            vec2 p = clamp((vQ + (n - 0.5) * 0.035) * vec2(0.5, -0.5) + 0.5, 0.0, 1.0) * ${(PX - 2).toFixed(1)} + 1.0, gx = dFdx(vQ) * ${((PX - 2) / 2 / BURST_N).toFixed(6)}, gy = dFdy(vQ) * ${((PX - 2) / 2 / BURST_N).toFixed(6)};
            vec2 A = (vPart.xy + p) / ${BURST_N.toFixed(1)}, B = (vPart.zw + p) / ${BURST_N.toFixed(1)};
            t = mix(textureGrad(uBurst, A, gx, gy), textureGrad(uBurst, B, gx, gy), vCell.y); melt = vWhen.x; cool = vWhen.y; vec2 mx = vec2(melt * 0.0060, 0.0); heat = mix(textureGrad(uHeat, A, gx + mx, gy + mx.yx).r, textureGrad(uHeat, B, gx + mx, gy + mx.yx).r, vCell.y); if (vCol.r < 0.0) { t = vec4(0.502 + (n.x - 0.5) * 0.3, 0.502 + (n.y - 0.5) * 0.3, 0.36 + 0.3 * heat + (n.x - 0.5) * 0.3, heat * 0.97); heat = 0.0; } 
            // (round 26: deep: how hot it is thereabouts, read so coarse that a whole side of the ball is one value. cool: 0 at 0.4 s, 1 at 1.2 s. While it burns that fills what lies between its lumps, a glaring body and no
            // bunch of them; going out it lets the fire live on where the ball is hot as a whole and closes the rest: a few great openings and not a hundred small coals)
            if (vCell.x > 34.5) heat = 0.0; else if (vCol.r > 0.0) { deep = textureLod(uHeat, A, 4.0).r; heat = mix(heat, max(heat, deep * 1.05), min(1.0, melt * 1.25)) * mix(1.0, 1.12 * smoothstep(0.10 + 0.08 * cool, 0.44 + 0.06 * cool, deep + (n.x - 0.5) * 0.16), cool); }
            if (t.a + deep * melt < 0.004) discard;          // (round it there is a good deal of nothing: no more sums for that)
          } else t = texture2D(uPuffs, (vCell.xy + vec2(q.x, -q.y) * 0.5 + 0.5) * 0.25);
          vec2 qx = dFdx(vQ), qy = dFdy(vQ); float step1 = length(qx) + length(qy), fine = vCell.z > 2.5 && vCell.z < 4.5 ? 0.0 : 1.0 - (vCell.z > 4.5 ? smoothstep(0.012, 0.050, step1) : smoothstep(0.006, 0.014, step1));
          float a, m = t.b; vec3 col = vec3(0.0), glow = vec3(0.0), fireK = vec3(1.0, 0.45 + 0.55 * uFireK, uFireK * uFireK) * uFireK * mix(0.62, 1.0, smoothstep(0.48, 0.85, uFireK));          // (held back most in what would make it cream: with the eye wide open orange went to white)
          if (vCell.z > 2.5 && vCell.z < 3.5) {          // a flame: white-hot low in the middle, red where it is thin
            float lick = texture2D(uNoise, vec2(vUv.x * 0.85, vUv.y * 0.30) + vHow.z * vec2(2.3, 5.1)).g * 2.2 - 0.6, T = clamp(m * 1.20 - 0.14 + (n.x - 0.5) * 0.35 + (lick - 0.5) * 0.65 - 0.16 * vUv.y - 0.25 * vUv.x * vUv.x, 0.0, 1.25) * smoothstep(0.02, 0.5, t.a);          // (torn into licks along its length, hottest low in its middle: one even orange it was a sock)
            glow = vCol.rgb * pow(vec3(T), vec3(1.5, 2.4, 3.6)) * 1.15 * fireK * mix(vec3(0.75, 0.62, 0.4), vec3(1.0), smoothstep(0.55, 1.0, uFireK)); a = min(1.0, max(vCol.a * t.a * 0.6, glow.r * 0.5)); { float foot = smoothstep(-0.95, -0.55, vHow.w); glow *= foot; a *= foot; }
          } else {
            // the less there is of it, the more of it is holes: it goes in rags, and not all at once like a slide
            // (and it goes soft: what is left of a rolling lump has become an old one)
            float gone = max(1.0 - vCol.a, -vCell.w * 0.62); if (vCell.z < 1.5 && gone > 0.18) { t = mix(t, texture2D(uPuffs, (vCell.xy + vec2(0.0, 1.0) + vec2(q.x, -q.y) * 0.5 + 0.5) * 0.25), 0.9 * smoothstep(0.18, 0.62, gone)); m = t.b; }
            // (close by a lump of 256 points is a blur: there it has the face of the great columns, bulges of a metre or two)
            if (fine > 0.0) { float k = vCell.z > 4.5 ? 0.021 * vCol.b : 0.62; if (vCell.z > 4.5) fine *= 0.62; vec4 B = textureGrad(uBoil, vec2(q.x, -q.y) * k + (vCell.z > 4.5 ? 0.0 : vCell.x * 0.31) + vHow.z, qx * k, qy * k); heat = clamp(heat + (0.44 - B.b) * 0.55 * fine * min(1.0, heat * 3.0), 0.0, 1.0);
              // (a young fire is torn too: a finer look at the same face lays soot and brighter cracks over what was one smooth bright bag)
              if (vCell.z > 4.5 && vCol.r > 0.0 && heat > 0.15 && melt < 0.8 && cool < 0.7) { float k2 = k * 2.7, tear = textureGrad(uBoil, vec2(q.x, -q.y) * k2 + vHow.z * 1.7 + 0.31, qx * k2, qy * k2).b; heat *= 1.0 - (1.0 - 1.2 * melt) * (1.0 - smoothstep(0.02, 0.05, step1)) * clamp(1.5 * (tear - 0.40) + 1.1 * (B.b - 0.42), -0.12, 0.62) * (1.0 - 0.55 * smoothstep(0.7, 1.2, vCol.r)) * (1.0 - 1.4286 * cool); } m = max(m + (B.b - 0.5) * 0.55 * fine, 0.02); t.rg += (B.rg - 0.50196) * 0.62 * fine; t.a = clamp(t.a + (B.a - 0.46) * 0.5 * fine * smoothstep(0.0, 0.2, t.a) * (1.0 - t.a), 0.0, 1.0); }
            if (vCell.z > 4.5) { float e = gone * (0.50 + 0.75 * n.y); a = t.a * smoothstep(e - 0.02, e + 0.25 + 0.3 * gone + 0.35 * vWhen.z, t.a) * smoothstep(-0.05, 0.30, vHow.w); if (vCol.r > 0.0) { a *= mix(smoothstep(0.10, 0.10 + 0.38 + 0.25 * melt, heat), 1.0, vWhen.w); a = max(a, melt * 0.9 * smoothstep(0.16, 0.52, deep) * smoothstep(-0.05, 0.30, vHow.w)); } }          // (the burst has its own edge; what thins out goes in rags. In its first half second there is no soot round it yet: a dark line round the fire was a drawn one)
            else { float field = t.a * mix(1.0, 0.40 + 0.95 * n.y * (0.55 + 0.9 * m), min(1.0, gone * 1.5)), edge = gone * (vCell.z < 1.5 ? 0.66 : 0.52); a = smoothstep(edge, edge + (vCell.z < 1.5 ? 0.36 + 0.42 * gone : 0.75), field) * (1.0 - exp(-(1.05 - r * r) * 1.7 * vCol.a / max(1.03 - vCol.a, 0.03))) * smoothstep(-0.05, 0.30, vHow.w); }          // (thinning out it lets one see through its rim first and its middle last: evenly clear to a sharp edge it was a pane of glass)
            if (a < 0.004 && (vCol.r < 0.01 || vCell.z > 4.5 && a <= 0.0)) discard;          // (nothing to see, and the cloud need not be asked. A burst's fire goes with its body: where that is nothing, all of it is)
            vec2 lean = (t.rg - 0.50196) * 2.0;
            // the sun: bulge by bulge from the side it stands on; from behind, what is thin lets it through and shines at the rim
            float back = max(-vSun.z, 0.0), sun = max(m + dot(lean, vSun.xy) + 0.36 * vSun.z * t.a, 0.0) + back * back * (vCell.z > 4.5 ? 0.35 : 0.9 + 1.7 * min(vHow.x, 1.0)) * (1.0 - t.a * 0.95) * (1.0 - 0.6 * a) + 0.09 * min(vHow.x, 1.0), sky = m * 1.35 + 0.42 * dot(lean, vUp);
            col = vTone * (uSmokeSun * sun * 1.3 + uSmokeSky * max(sky, 0.05) * 1.15 + (vCell.z > 4.5 ? vec3(0.0) : vCol.rgb) * 0.16 * (1.0 - m)
              + vFire * (max(m * 0.8 + dot(lean, vWay.xy) * 1.2 + 0.4 * vWay.z * t.a, 0.0) + max(-vWay.z, 0.0) * 0.4 * (1.0 - t.a * 0.9)));
            if (vCell.z > 4.5) {          // the burst: as hot as it was worked out to be there: nearly white, yellow, orange, and the last of it deep orange down in the creases
              float T = heat * (0.80 + 0.20 * vCol.r + 0.22 * melt) + 0.05 * (n.x - 0.5) * heat,          // (melt: in its first half second it is one glaring body, brighter than an eye or a lens can take apart: lump by lump, each with an orange rim, it was popcorn)
                k = min(1.0, heat * 2.2) * max(vCol.r, 0.0);
              glow = vec3(16.0, 8.4, 1.9) * pow(vec3(T), vec3(2.3, 3.15, 5.6)) * max(vCol.r, 0.0) * a * fireK * mix(1.9, 1.0, smoothstep(0.5, 0.9, uFireK));          // (by night it is the brightest thing there is)
              // (and the soot round it is lit from inside: a dull red-brown that has no edge, where it was black between the coals)
              glow += vec3(2.9, 0.72, 0.075) * deep * deep * (0.35 + 0.9 * m) * cool * (1.0 - heat) * max(vCol.r, 0.0) * a * fireK;
              col *= 1.0 - 0.75 * k;
            } else if (vCol.r > 0.01) {          // the fire inside: it shows where the lump is open, down in its creases, and draws back into them as it cools
              // (round 19: what is left of it stays yellow in the depth of a crease and only the place it has grows less. It went dark all over at once instead, by way of crimson: a raspberry.
              // And it is torn by a finer noise than the lump's own bulges, or every bulge had its even patch)
              float k = clamp(vCol.r / 15.0, 0.0, 1.0), open = 1.0 - smoothstep(0.14, 0.52, m), rip = texture2D(uNoise, vUv * 0.62 + vHow.z * vec2(3.1, 1.3)).g * 2.2 - 0.6, T = clamp(k * 1.10 + (open - 0.5) * 0.95 + (n.x - 0.5) * 0.9 + (rip - 0.5) * 0.7 - (0.30 * dot(vQ, vUp) + 0.30 * r * r) * (1.0 - 0.6 * k) + 0.10 * min(1.0, k * 6.0) - 0.06, 0.0, 1.12);          // (black first at its rim and over its top)
              vec3 hue = vCol.rgb / max(vCol.r, 0.01) * vec3(1.0, T, T * T); hue.g = max(hue.g, mix(0.15, 0.44, T)); hue.b = max(hue.b, 0.10 * T * T * T);
              glow = hue * max(vCol.r, 0.45 * vCol.r + 5.0 * min(1.0, k * 3.0)) * pow(T, 1.7) * (1.15 - 0.45 * smoothstep(0.48, 0.85, uFireK)) * fireK * smoothstep(0.05, 0.6, t.a) * smoothstep(-0.05, 0.30, vHow.w); a = max(a, min(1.0, glow.r * 0.45)); col *= 1.0 - mix(0.72, 0.45, smoothstep(0.5, 0.9, uFireK)) * min(1.0, vCol.r * 0.25);          // (the soot between the flames stays black: lit up as cold soot is, it laid a pink veil over them)
            }
          }
          gl_FragColor = vec4(mix(uHaze, col, vLeft) * a + glow * vLeft, a) * (1.0 - cloudInFront(vHow.y)) * vSeen;          // (fire hides what is behind it: a red rim over blue sky came out pink)
        }`,
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  begin() { this.count = 0; this.streaks = 0; this.lays = 0; this.floor = this.gx = this.gz = 0; }
  // Who is looking: so that whoever has many puffs to lay out can ask what is in the picture first (`seen`: a ball, its middle and how far it reaches), and leave out
  // smoke that would be less than two points across in a picture `tall` points high (`least`, times the distance). Without a camera everything is.
  // (Asked before `add` and not inside it: a bigger `add` is no longer folded into its callers, and every number handed to it is made into an object: 18 KB a frame.)
  look(camera, tall = 500) {
    const e = camera.matrixWorld.elements, t = Math.tan((camera.fov ?? 60) * Math.PI / 360) / (camera.zoom || 1), a = camera.aspect || 1;
    this.ex = e[12]; this.ey = e[13]; this.ez = e[14]; this.fx = -e[8]; this.fy = -e[9]; this.fz = -e[10]; this.wide = t * Math.sqrt(1 + a * a); this.least = 2 * t / tall;
  }
  seen(p, reach) {          // (inside the cone round the picture's corners)
    const x = p.x - this.ex, y = p.y - this.ey, z = p.z - this.ez, deep = x * this.fx + y * this.fy + z * this.fz, side = deep * this.wide + reach * 1.6;
    return side > 0 && x * x + y * y + z * z - deep * deep < side * side;
  }
  // (this.floor: how high the ground is under what is added next, for whoever adds things that stand on it; the sea, 0, when nobody says)
  // smoke: how much it covers; rag: 0 for a clean glow, 1 for a ragged puff; shade: how pale the smoke is
  add(p, size, r, g, b, smoke, seed, rag, shade = 1) {
    if (this.count >= this.max) return;
    const i = this.count++;
    this.aPos[i * 4] = p.x; this.aPos[i * 4 + 1] = p.y; this.aPos[i * 4 + 2] = p.z; this.aPos[i * 4 + 3] = size;
    this.aCol[i * 4] = r; this.aCol[i * 4 + 1] = g; this.aCol[i * 4 + 2] = b; this.aCol[i * 4 + 3] = smoke;
    this.aMisc[i * 4] = seed; this.aMisc[i * 4 + 1] = rag; this.aMisc[i * 4 + 2] = shade; this.aMisc[i * 4 + 3] = this.floor;
    if (this.aDir[i * 3] !== 0 || this.aDir[i * 3 + 1] !== 0 || this.aDir[i * 3 + 2] !== 0) { this.aDir[i * 3] = this.aDir[i * 3 + 1] = this.aDir[i * 3 + 2] = 0; this.streaks++; }
    if (this.aLay[i * 2] !== this.gx || this.aLay[i * 2 + 1] !== this.gz) { this.aLay[i * 2] = this.gx; this.aLay[i * 2 + 1] = this.gz; this.lays++; }          // (gx, gz: how the ground slopes there; level when nobody says)
  }
  // The puff just added becomes a streak: (x, y, z) is half of it, in metres, along the way it is going.
  streak(x, y, z) {
    const i = this.count - 1;
    if (i < 0) return;
    this.aDir[i * 3] = x; this.aDir[i * 3 + 1] = y; this.aDir[i * 3 + 2] = z; this.streaks++;
  }
  finish() {
    const g = this.mesh.geometry;
    g.instanceCount = this.count;
    if (!this.count) return;
    for (const a of [g.attributes.aPos, g.attributes.aCol, g.attributes.aMisc]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.count * a.itemSize); }      // (only what is there is sent)
    g.attributes.aPos.needsUpdate = g.attributes.aCol.needsUpdate = g.attributes.aMisc.needsUpdate = true;
    if (this.lays) { const d = g.attributes.aLay; d.clearUpdateRanges(); d.addUpdateRange(0, this.count * 2); d.needsUpdate = true; }
    if (this.streaks) { const d = g.attributes.aDir; d.clearUpdateRanges(); d.addUpdateRange(0, this.count * d.itemSize); d.needsUpdate = true; }          // (sent only while there are streaks, or one has just gone)
  }
}

// What draws a rope of smoke (the trails here and the player's own in jet.js; both need uPuffs and uBoil).
export const ROPE = /* glsl */`
// The rope in that row, as long as it is wide however it is seen: end-on, up one's own missile's trail, its bulges were pressed flat into feathers, so there
// they are drawn longer by powers of two, one going over into the next
vec4 rope(float at, float row, vec2 gx, vec2 gy, float much) {
  float L = floor(much), f = much - L, k = exp2(-L); vec2 p = vec2(at * k + 0.31 * L, row);
  vec4 t = f < 1.0 ? textureGrad(uPuffs, p, gx * vec2(k, 1.0), gy * vec2(k, 1.0)) : vec4(0.0);
  if (f > 0.0) t = mix(t, textureGrad(uPuffs, vec2(at * k * 0.5 + 0.31 * (L + 1.0), row), gx * vec2(k * 0.5, 1.0), gy * vec2(k * 0.5, 1.0)), f);
  return t;
}
// And its face close by, out of art/boil.webp, at the same stretch. v: how far across, dx, dy: how z and the row change from point to point
void boilOn(inout vec4 t, float z, float v, vec2 dx, vec2 dy, float much, float fine) {
  float M = floor(much), f = much - M, k = 5.2 * exp2(-M), at = z * k; vec2 p = vec2(at + 0.31 * M, v * 0.72 + 0.4 * M), gx = vec2(dx.x * k, dx.y * 5.76), gy = vec2(dy.x * k, dy.y * 5.76);
  vec4 B = textureGrad(uBoil, p, gx, gy); if (f > 0.0) B = mix(B, textureGrad(uBoil, vec2(at * 0.5 + 0.31 * (M + 1.0), p.y + 0.4), gx * vec2(0.5, 1.0), gy * vec2(0.5, 1.0)), f);
  t.b = max(t.b + (B.b - 0.5) * 1.1 * fine, 0.02); t.rg += (B.rg - 0.50196) * 0.9 * fine; t.a = clamp(t.a + (B.a - 0.46) * 2.2 * fine * t.a * (1.0 - t.a), 0.0, 1.0);
}`;

// ---------------------------------------------------------------- smoke ribbons
// A pool of trails. Each remembers where its head has been and when, and thins out with age.
export class Ribbons {
  constructor(count, points, far, noise) {
    this.K = count; this.N = points;
    const nv = count * points * 2;
    this.pos = new Float32Array(nv * 3); this.misc = new Float32Array(nv * 4); this.age = new Int16Array(nv * 4);          // (in 32,767ths: age, and how the sun stands to it: along the width, toward the eye, and along its length)
    this.sun = new THREE.Vector3(0.4, 0.8, 0.4);          // (the way to the sun: the fight keeps it up to date)
    // smoke does not hang where it was left: it drifts with the wind (metres a second) and curls as it ages
    this.wind = new THREE.Vector3(5, 1.4, 2.5); this.curl = 3.1;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aMisc', new THREE.BufferAttribute(this.misc, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAge', new THREE.BufferAttribute(this.age, 4, true).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let k = 0; k < count; k++) for (let i = 0; i < points - 1; i++) { const a = (k * points + i) * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setIndex(idx);
    this.material = new THREE.ShaderMaterial({
      uniforms: { ...far, ...lights(far), uNoise: { value: noise }, uBoil: wantBoil() },
      vertexShader: /* glsl */`
        attribute vec4 aMisc, aAge; varying vec4 vMisc, vAge; varying float vDist, vMuch, vSeen; varying vec3 vLeft, vFire, vEye; varying vec4 vTone; uniform float uHazeB;
        ${AIR_GLSL}${FIRELIGHT_PARS}${COVER_PARS}
        void main() { vSeen = uncovered(position); vMisc = aMisc; vMuch = floor(aMisc.x * 0.5) / 16384.0; vMisc.x = mod(aMisc.x, 2.0); { float pale = smoothstep(0.15, 0.5, aMisc.w); vTone = vec4(aMisc.w * (0.8 + 0.2 * smoothstep(0.1, 0.6, aMisc.w)) * mix(vec3(1.0, 0.91, 0.78), vec3(1.0), pale), mix(0.13, 0.35, pale)); } vAge = aAge; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = length(mv.xyz); vEye = mv.xyz; vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, position.y), vDist); vec3 way; vFire = uFireHue[0].r > 0.0 ? fireOn(position, way) : vec3(0.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uPuffs, uBoil; uniform vec3 uSmokeSun, uSmokeSky, uHaze; varying vec4 vMisc, vAge; varying float vDist, vMuch, vSeen; varying vec3 vLeft, vFire, vEye; varying vec4 vTone;
        ${FAR_PARS}
        ${ROPE}
        void main() {
          if (vMisc.y < 0.003 || vSeen < 0.01) discard;
          // two ropes of smoke out of the picture (src/smoke-picture.js): fresh, and what it has become when it is old. How far along: in lengths of the picture
          // (as it ages it winds from side to side in the width it has, thick here and thin there, and comes apart in lengths; the black smoke of a wreck almost at once: for its first second it was a bar)
          float u = vMisc.x * 2.0 - 1.0, z = vMisc.z, late = smoothstep(0.0, vTone.w, vAge.x), w1 = sin(z * 2.3 + 1.7 * sin(z * 0.71)), w2 = sin(z * 5.9 + 2.1 * sin(z * 1.37 + 2.0)), px = fwidth(u);
          u = clamp(u * (1.0 + late * (0.42 - 0.24 * w1 * w2)) + late * (0.24 * w1 + 0.13 * w2), -1.0, 1.0);
          float v = 0.5 - u * 0.47, old = smoothstep(0.05, 0.42, vAge.x), apart = late * (0.16 + 0.30 * sin(z * 1.13 + 2.6 * sin(z * 0.43)) + 0.12 * w2);
          vec2 dx = vec2(dFdx(vMisc.z), dFdx(v) * 0.125), dy = vec2(dFdy(vMisc.z), dFdy(v) * 0.125); float much = clamp(log2(max(vMuch * length(vEye), 0.125)), -3.0, 5.0);          // (as the lengths say. What the picture itself says jumps from length to length, and even a seventh of it left a line across the smoke)
          vec4 t = vec4(0.0); if (old < 0.99) t = rope(vMisc.z, 0.75 + v * 0.125, dx, dy, much); if (old > 0.01) t = mix(t, rope(vMisc.z * 0.71 + 0.37, 0.875 + v * 0.125, dx * vec2(0.71, 1.0), dy * vec2(0.71, 1.0), much), old);
          // (close by, up one's own missile's trail, 128 points across are a blur: there it has the face of the great columns too, as long as it is wide)
          float fine = 1.0 - smoothstep(0.008, 0.022, px);
          if (fine > 0.0) boilOn(t, vMisc.z, v, dx, dy, much, fine);
          t = mix(t, vec4(0.50196, 0.50196 + u * 0.26, 0.46 + 0.13 * late * w1, 0.8 * smoothstep(1.0, 0.45, abs(u))), smoothstep(0.35, 1.1, px));          // (a thread two points wide has no bulges)
          float gone = smoothstep(0.25, 1.0, vAge.x) * 0.5 + max(apart, 0.0) * (0.35 + vAge.x), a = vMisc.y * (1.5 - 0.5 * vMisc.y) * smoothstep(gone, gone + 0.55, t.a);
          a *= min(1.0 - smoothstep(0.10, 0.45, px) * late * (0.18 + 0.34 * w2), 1.0);          // (but a thread is thick here and thin there all the same, every twenty to sixty metres: a flare's was a ruled pink line of one colour)
          a *= mix(1.0 - smoothstep(0.42, 0.98, abs(u)) * (0.72 + 0.28 * t.a), 1.0, smoothstep(0.15, 0.5, px));          // (one looks through less and less of it toward its side: as solid there as in its middle it was a rope of wool with a bright line down either edge)
          if (a < 0.003) discard;
          // (round 23: more of it from the side the sun stands on and less from nowhere: at dusk a trail is orange along one edge and the grey of the sky along the other. It was one salmon from edge to edge)
          // lit as the round thing it stands for, bulge by bulge; and with the sun behind it the thin edges shine
          vec2 lean = (t.rg - 0.50196) * 2.0; float back = max(-vAge.z, 0.0);
          float sun = max(t.b * 0.74 + 1.55 * (lean.x * vAge.w + lean.y * vAge.y) + 0.36 * (vAge.z > 0.0 ? vAge.z : vAge.z * (1.0 - 0.8 * min(vMisc.w, 1.0))) * t.a, 0.0) + back * back * 1.2 * mix(1.0 - t.a * 0.95, 0.45, smoothstep(0.06, 0.32, px)) + 0.09 * min(vMisc.w, 1.0);          // (white smoke hands the light round inside itself: its dark side is never dark)
          vec3 col = vTone.rgb * (uSmokeSun * sun * 1.3 + uSmokeSky * (t.b * 1.35 + 0.05) * 1.15 + vFire * (0.1 + t.b + 0.3 * lean.y * lean.y));
          gl_FragColor = vec4(mix(uHaze, col, vLeft), a * vSeen * (1.0 - cloudInFront(vDist)));
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
    this.items = Array.from({ length: count }, () => ({
      used: false, open: false, len: 0, pts: new Float32Array(points * 3), born: new Float32Array(points), run: new Float32Array(points), way: new Float32Array(points * 6), fat: new Float32Array(points),
      life: 3, w0: 0.3, w1: 4, strength: 0.7, shade: 1, last: -1e9, puff: 0, from: 0, gone: 0, dx: 0, dy: 0, dz: 0, dirty: false, wrote: 0, rest: 0, mx: 0, my: 0, mz: 0, wide: 0,          // (the ball it lies in)
    }));
    this._t = new THREE.Vector3(); this._c = new THREE.Vector3(); this._s = new THREE.Vector3();
  }
  // shade: 1 for white rocket smoke, lower for the dark smoke of something burning; puff: how much thicker it is where
  // it began (a motor lighting: 1 is twice as thick, dying away over the first half second of its flight).
  // With every trail in use the one that has been fading longest is given up: smoke now lasts ten seconds, and a
  // missile with none is worse than an old wisp gone early.
  open(life, w0, w1, strength, shade = 1, puff = 0) {
    let k = this.items.findIndex(r => !r.used);
    if (k < 0) {
      let most = -1;
      for (let i = 0; i < this.K; i++) { const r = this.items[i], a = r.open ? -1 : (this.clock - r.last) / r.life; if (a > most) { most = a; k = i; } }
      if (most < 0) return -1;
    }
    const r = this.items[k];
    r.used = r.open = true; r.len = 0; r.life = life; r.w0 = w0; r.w1 = w1; r.strength = strength; r.shade = shade; r.last = -1e9; r.puff = puff; r.from = -1e9; r.rest = 0;
    return k;
  }
  // Call every frame with the head's position. A new point is laid down every `every` seconds, or sooner in a turn (a
  // trail as straight as a rod needs few): slack is how much longer a straight one may go without.
  feed(k, p, now, every = 0.033, slack = 1) {
    if (k < 0) return;
    const r = this.items[k], P = r.pts, gap = now - r.last;
    let due = r.len === 0 || gap >= every * slack;
    if (!due && gap >= every) {          // (has it turned more than two degrees or so since the last length was laid?)
      const x = p.x - P[3], y = p.y - P[4], z = p.z - P[5], l = Math.sqrt(x * x + y * y + z * z) || 1;
      due = r.len < 3 || (x * r.dx + y * r.dy + z * r.dz) / l < 0.9994;
    }
    if (due) {
      if (r.len === 0) r.from = now;
      else if (r.len > 1) { const x = p.x - P[3], y = p.y - P[4], z = p.z - P[5], l = Math.sqrt(x * x + y * y + z * z) || 1; r.dx = x / l; r.dy = y / l; r.dz = z / l; }
      P.copyWithin(3, 0, (this.N - 1) * 3); r.born.copyWithin(1, 0, this.N - 1); r.run.copyWithin(1, 0, this.N - 1); r.way.copyWithin(6, 0, (this.N - 1) * 6); r.fat.copyWithin(1, 0, this.N - 1);
      // how this length will wander off, a metre a second or two: slowly, and in curls that grow. (By how many metres have been laid, not by the clock: a missile lays
      // six hundred a second, and its bends were a mile long: a ruled line. No two lengths of it alike: the bends themselves drift)
      const W = r.way, curl = this.curl, at = r.run[0] + k * 517, wob = at * 0.0105 + 1.9 * Math.sin(at * 0.0031), q = at * 0.029 + 2.3 * Math.sin(at * 0.0083 + k), much = curl * (0.55 + 0.45 * Math.sin(at * 0.0057 + k * 2.1));
      W[0] = Math.sin(wob) * much; W[1] = Math.sin(wob * 1.7 + 1) * much * 0.75; W[2] = Math.cos(wob * 1.3) * much;
      W[3] = Math.sin(q) * much; W[4] = Math.cos(q * 1.13) * much; W[5] = Math.cos(q) * much;
      r.fat[0] = 0.34 * Math.sin(at * 0.031 + 1.7 * Math.sin(at * 0.009 + k)) + 0.2 * Math.sin(at * 0.066 + 2.2 * Math.sin(at * 0.021));          // (how much thicker or thinner than the rest it will grow: an even rope has ruled edges. Its waves are no shorter than three lengths, 90 m, or it is a saw)
      r.len = Math.min(this.N, r.len + 1); r.last = now; r.born[0] = now;
    }
    P[0] = p.x; P[1] = p.y; P[2] = p.z;
    if (r.len > 1) { const x = p.x - P[3], y = p.y - P[4], z = p.z - P[5]; r.run[0] = r.run[1] + Math.sqrt(x * x + y * y + z * z); } else r.run[0] = 0;          // (how much smoke has been laid, in metres)
  }
  close(k) { if (k >= 0) this.items[k].open = false; }
  shift(v) { for (const r of this.items) if (r.used) for (let i = 0; i < r.len; i++) { r.pts[i * 3] += v.x; r.pts[i * 3 + 2] += v.z; } }
  // Smoke whose head is gone, and not close by, is laid out every second frame, or every third beyond a kilometre and a half: its drift is
  // centimetres a frame and the way it is turned to the eye a small part of a degree. (Not when the eye has jumped, or the world.)
  // The sums are written out, with no small vectors: this was the dearest thing in a fight, a quarter of its script.
  // view: the sprites, once they know who is looking (Sprites.look). A trail that was wholly out of the picture, and still is, is laid out every
  // fourth frame while something is at its head and every ninth after that: it stays in the world where it was, and nobody sees that it is late.
  rebuild(cam, now, view = null) {
    const N = this.N, wx = this.wind.x, wy = this.wind.y, wz = this.wind.z, pos = this.pos, misc = this.misc, ages = this.age;
    const ex = cam.x, ey = cam.y, ez = cam.z, sx = this.sun.x, sy = this.sun.y, sz = this.sun.z, was = this.eye ??= { x: 1e9, y: 0, z: 0 };
    const jumped = Math.abs(ex - was.x) + Math.abs(ey - was.y) + Math.abs(ez - was.z) > 40 || !(now >= this.clock && now - this.clock < 0.1);
    was.x = ex; was.y = ey; was.z = ez; this.clock = now;
    // (what is written is sent, trail by trail, and only the trails in the picture are drawn, each as far as there is smoke: in-sight.js. Up to the highest trail touched, all of it, it was 160 KB a frame for each of the two pools in a fight, of which 23 were new)
    let used = 0, top = 0; const S = this.sight ??= new InSight(this.mesh), sent = this.sent ??= []; sent.length = 0; S.start();
    const wrote = (from, to) => { const n = sent.length; if (n && from - sent[n - 1] < 200) sent[n - 1] = to; else sent.push(from, to); }, drawn = (k, far) => { if (far > 1) S.add(k * (N - 1) * 6, (k * (N - 1) + Math.min(far, N) - 1) * 6); };
    for (let k = 0; k < this.K; k++) {
      const r = this.items[k], base = k * N;
      if (!r.used) { if (r.dirty) { this.misc.fill(0, base * 8, (base + N) * 8); this.pos.fill(0, base * 6, (base + N) * 6); r.dirty = false; wrote(base * 2, (base + Math.max(1, r.wrote)) * 2); r.wrote = 0; top = k + 1; } continue; }
      used++; top = k + 1;
      if (r.rest > 0 && r.dirty && !jumped) {
        let out = false;
        if (view !== null && r.wide > 0) { const x = r.mx - ex, y = r.my - ey, z = r.mz - ez, deep = x * view.fx + y * view.fy + z * view.fz, side = deep * view.wide + r.wide * 1.6 + 90; out = side <= 0 || x * x + y * y + z * z - deep * deep > side * side; }
        if (out || (!r.open && r.rest < 3)) { r.rest--; if (!out) drawn(k, r.wrote); continue; }
      }
      const sl = r.dx * sx + r.dy * sy + r.dz * sz, P = r.pts, B = r.born, U = r.run, per = 1 / (6 + 9 * r.w1), W = r.way, F = r.fat, len = r.len, last = len > 0 ? len - 1 : 0, life = r.life, w0 = r.w0, w1 = r.w1, puff = r.puff, from = r.from, shade = r.shade, strength = r.strength;
      let any = false, i = 0, near = 1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, qx = 0, qy = 0, qz = 0;
      // (only as far as there is smoke: the first point past the end, or past its time, is laid down with no width,
      // and so are any beyond it left from a longer trail. What is not there costs nothing to work out or to draw.)
      for (; i < N; i++) {
        const j = i < last ? i : last, a = j > 0 ? j * 3 - 3 : 0, b = j < last ? j * 3 + 3 : last * 3, p = j * 3, q = j * 6, born = B[j];
        // where this bit of smoke has drifted to since it was left: with the wind, and wandering a little of its own
        // (a slow wander, and tighter curls that grow with its age: from a rope to a scrawl. Which way each length goes was
        // settled as it was laid: see feed.)
        const secs = now > born ? now - born : 0, tight = (secs < 2.5 ? secs * 0.4 : 1) * secs;
        const px = P[p] + (wx + W[q]) * secs + W[q + 3] * tight, py = P[p + 1] + (wy + W[q + 1]) * secs + W[q + 4] * tight, pz = P[p + 2] + (wz + W[q + 2]) * secs + W[q + 5] * tight;
        const tx = P[a] - P[b], ty = P[a + 1] - P[b + 1], tz = P[a + 2] - P[b + 2], cx = ex - px, cy = ey - py, cz = ez - pz;          // along it, and to the eye
        const ax = ty * cz - tz * cy, ay = tz * cx - tx * cz, az = tx * cy - ty * cx;          // across it, as seen
        const old = secs / life, age = old < 1 ? old : 1, l = Math.sqrt(ax * ax + ay * ay + az * az) || 1, cd = Math.sqrt(cx * cx + cy * cy + cz * cz), end = i > last || age >= 1;
        if (cd < near) near = cd;
        if ((i & 3) === 0 || i === last) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz; }          // (every fourth point is enough to know where it lies)
        const m = (base + i) * 8, o = (base + i) * 6, along = U[j] * per + k * 0.37;
        let w = 0, alpha = 0;
        if (!end) {
          const thick = puff > 0 && born - from < 1.5 ? puff * Math.exp((from - born) * 3.2) : 0;          // (where the motor lit)
          // never thinner than about a pixel, so a trail still reads from miles away
          const wide = w0 + w1 * Math.sqrt(age) * (1 + 0.9 * age + thick) * (1 + (secs < 0.8 ? secs * 1.25 : 1) * F[j]) + thick * 1.1 * (secs < 0.4 ? secs * 2.5 : 1), least = cd * 0.0011;
          w = (wide > least ? wide : least) / l;
          if (!(j === last && len < N)) {          // (nothing at the very point where it began, nor at its head)
            const full = strength * (1 + 0.5 * thick), live = (full < 0.95 ? full : 0.95) * (1 - age) * Math.sqrt(1 - age) * (i < 1.5 ? i / 1.5 : 1);
            if (live > 0.002) any = true;
            // smoke right beside the camera thins out, so flying up your own missile trail does not blank the view
            alpha = cd >= 90 ? live : cd > 10 ? live * (cd - 10) / 80 : 0;
          }
        }
        const dx = ax * w, dy = ay * w, dz = az * w;
        pos[o] = px + dx; pos[o + 1] = py + dy; pos[o + 2] = pz + dz; pos[o + 3] = px - dx; pos[o + 4] = py - dy; pos[o + 5] = pz - dz;
        // (how many times shorter it looks than it is: the shader draws its bulges so much longer; it rides along with the side in one number)
        let much = (16384 / (cd + 1) | 0) * 2;          // (1; and under 1 for a fresh trail, thin yet, whose bulges were drawn out into stripes)
        if (!end && cd < 1600) {
          const dx0 = i > 0 ? px - qx : tx, dy0 = i > 0 ? py - qy : ty, dz0 = i > 0 ? pz - qz : tz, ox = dy0 * cz - dz0 * cy, oy = dz0 * cx - dx0 * cz, oz = dx0 * cy - dy0 * cx, flat = 16 * w * l * per * cd * Math.sqrt((dx0 * dx0 + dy0 * dy0 + dz0 * dz0) / (ox * ox + oy * oy + oz * oz + 1e-6));
          much = ((flat < 0.125 ? 0.125 : flat < 32 ? flat : 32) / (cd + 0.01) * 16384 | 0) * 2;          // (by the metre from the eye, and the shader puts that back point by point: up one's own trail one length reaches from far ahead to behind the seat)
        }
        qx = px; qy = py; qz = pz;
        misc[m] = much; misc[m + 1] = alpha; misc[m + 2] = along; misc[m + 3] = shade; misc[m + 4] = much + 1; misc[m + 5] = alpha; misc[m + 6] = along; misc[m + 7] = shade;
        const sa = -(ax * sx + ay * sy + az * sz) / l, sc = (cx * sx + cy * sy + cz * sz) / (cd || 1);
        ages[m] = ages[m + 4] = age * 32767; ages[m + 1] = ages[m + 5] = sa * 32767; ages[m + 2] = ages[m + 6] = sc * 32767; ages[m + 3] = ages[m + 7] = sl * 32767;          // (across runs from the side named first to the other)
        if (!end) continue;
        i++;
        for (let n = i, e = Math.min(N, r.wrote ?? N); n < e; n++) {
          const q = (base + n) * 6, z = (base + n) * 8;
          pos[q] = pos[q + 3] = pos[o]; pos[q + 1] = pos[q + 4] = pos[o + 1]; pos[q + 2] = pos[q + 5] = pos[o + 2];
          misc[z + 1] = misc[z + 5] = 0;
        }
        break;
      }
      wrote(base * 2, (base + Math.max(i, r.wrote)) * 2); drawn(k, i); r.wrote = i; r.rest = near > 1500 ? 2 : near > 500 ? 1 : 0;
      r.mx = (x0 + x1) / 2; r.my = (y0 + y1) / 2; r.mz = (z0 + z1) / 2; r.wide = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0) + (z1 - z0) * (z1 - z0)) / 2 + w1;
      if (view !== null) { const x = r.mx - ex, y = r.my - ey, z = r.mz - ez, deep = x * view.fx + y * view.fy + z * view.fz, side = deep * view.wide + r.wide * 1.6 + 90; if (side <= 0 || x * x + y * y + z * z - deep * deep > side * side) r.rest = r.open ? 3 : 8; else if (r.open) r.rest = 0; } else if (r.open) r.rest = 0;
      r.dirty = true;
      if (!r.open && !any) r.used = false;        // faded right out: back in the pool
    }
    // with no smoke in the air there is nothing to draw, or to send to the graphics card (but the first few frames
    // are drawn regardless, empty, so the shader is built before the first missile is fired and not as it is)
    const warm = (this.built = (this.built ?? 0) + 1) < 6;
    this.mesh.visible = used > 0 || warm;
    if (!used && !warm) return;
    const g = this.mesh.geometry, A = g.attributes;
    // (three.js forgets the stretches once it has sent them. While the smoke is out of sight they add up, so that none is lost; when there are too many, all of it)
    if (sent.length || warm) for (let q = 0; q < 3; q++) {
      const a = q ? q > 1 ? A.aAge : A.aMisc : A.position, w = a.itemSize, R = a.updateRanges, old = R.length > 0, own = (this.ranges ??= [[], [], []])[q];
      if (R.length > 60) { R.length = 1; R[0] = { start: 0, count: a.array.length }; } else for (let i = 0; i < sent.length; i += 2) { const o = old ? {} : own[i >> 1] ??= { start: 0, count: 0 }; o.start = sent[i] * w; o.count = (sent[i + 1] - sent[i]) * w; R.push(o); }
      a.needsUpdate = true;
    }
    if (warm) { S.start(); g.setDrawRange(0, Infinity); } else S.end();
  }
}

// ---------------------------------------------------------------- pieces of a broken aircraft
// One torn panel: a swept, tapered slab a metre long. Stretched one way it is half a wing, another way a fin or a
// length of fuselage skin. The fight (combat.js) throws the pieces and moves them; this draws them all in one go.
// Its skin is white, so each piece takes the paint of the aircraft it came off (its instance colour); the torn
// edge at the root is burnt dark.
export function buildShardGeometry() {
  const h = 0.06, ht = 0.02;
  const P = [[0, h, -0.5], [0, h, 0.5], [1, ht, 0.3], [1, ht, -0.05], [0, -h, -0.5], [0, -h, 0.5], [1, -ht, 0.3], [1, -ht, -0.05]];
  const F = [[0, 1, 2, 3, 1], [7, 6, 5, 4, 0.8], [4, 5, 1, 0, 0.1], [3, 2, 6, 7, 0.5], [0, 3, 7, 4, 0.5], [1, 5, 6, 2, 0.5]];      // top, belly, torn root, tip, leading edge, trailing edge
  const pos = [], col = [];
  for (const [a, b, c, d, shade] of F) for (const i of [a, b, c, a, c, d]) { pos.push(P[i][0] - 0.5, P[i][1], P[i][2]); col.push(shade, shade, shade); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
export class Shards {
  constructor(max, far) {
    this.max = max;
    const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }), far);
    const m = this.mesh = new THREE.InstancedMesh(buildShardGeometry(), mat, max);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.count = 0; m.frustumCulled = false; m.visible = false;
    this._m = new THREE.Matrix4();
  }
  begin() { this.mesh.count = 0; }
  // One piece for this frame: where it is, how it is turned, how big (a vector: span, thickness, chord), its paint.
  add(pos, quat, scale, r, g, b) {
    const m = this.mesh;
    if (m.count >= this.max) return;
    const i = m.count++, c = m.instanceColor.array;
    c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b;
    m.setMatrixAt(i, this._m.compose(pos, quat, scale));
  }
  // (warm: leave it in the picture though it is empty, so its shader is built ahead of the first break-up)
  finish(warm = false) { const m = this.mesh; m.visible = warm || m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}

// ---------------------------------------------------------------- gun tracers
// Each round is a thin glowing streak, kept at least a pixel or so wide so it shows at any distance.
export class Tracers {
  constructor(max = 48) {
    this.max = max;
    this.items = Array.from({ length: max }, () => ({ alive: false, pos: new THREE.Vector3(), prev: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, age: 0, foe: false, dmg: 0, dim: false, fat: 1, by: null, wet: false }));
    this.arr = new Float32Array(max * 12);
    this.col = new Float32Array(max * 12);          // a colour for each corner: the player's rounds are amber, the other side's pale green
    const uv = new Float32Array(max * 8), idx = [];
    for (let i = 0; i < max; i++) {
      uv.set([-1, 0, 1, 0, -1, 1, 1, 1], i * 8);
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.arr, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      vertexShader: 'attribute vec3 aCol; varying vec2 vUv; varying vec3 vCol; void main() { vUv = uv; vCol = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // (a hot thread in a glow, pointed at both ends: with an even width and square ends the player's own, close by, were lamps out of a ceiling)
      fragmentShader: `varying vec2 vUv; varying vec3 vCol; void main() {
        float y = vUv.y, wide = smoothstep(0.0, 0.05, y) * (1.0 - 0.75 * y), x = abs(vUv.x) / max(wide, 0.02), glow = exp(-x * x * 2.6) * (1.0 - smoothstep(0.75, 1.0, abs(vUv.x))), core = exp(-x * x * 22.0), along = (1.0 - y) * (1.0 - 0.45 * y);
        gl_FragColor = vec4(vCol * along * (0.42 * glow + 0.9 * core * (0.6 + 1.6 * exp(-y * 7.0))) + vCol.r * vec3(1.0, 0.75, 0.4) * core * exp(-y * 9.0) * smoothstep(0.0, 0.03, y), 1.0);
      }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    this._d = new THREE.Vector3(); this._s = new THREE.Vector3(); this._c = new THREE.Vector3();
  }
  // Returns the round, so whoever fired it can mark it (a ship's or a bomber's rounds are marked foe and given
  // the damage they do); a round is the player's own unless marked.
  fire(pos, vel, life = 1.5) {
    const t = this.items.find(i => !i.alive);
    if (!t) return null;
    t.alive = true; t.pos.copy(pos); t.prev.copy(pos); t.vel.copy(vel); t.life = life; t.age = 0; t.foe = false; t.dmg = 0;
    t.dim = false; t.fat = 1; t.by = null; t.wet = false;          // dim: a round that is not a tracer (not drawn); fat: a bigger gun's; by: the friend that fired it
    return t;
  }
  update(dt) {
    for (const t of this.items) {
      if (!t.alive) continue;
      t.prev.copy(t.pos); t.pos.addScaledVector(t.vel, dt); t.life -= dt; t.age += dt;
      if (t.life <= 0) t.alive = false; else if (t.pos.y < 0) { t.alive = false; t.wet = true; }          // (wet: into the sea. The fight throws up a little water for it.)
    }
  }
  shift(v) { for (const t of this.items) if (t.alive) { t.pos.add(v); t.prev.add(v); } }
  rebuild(cam) {
    const a = this.arr, col = this.col;
    this.items.forEach((t, i) => {
      const o = i * 12;
      if (!t.alive || t.dim) { a.fill(0, o, o + 12); return; }
      const d = this._d.copy(t.vel).normalize(), c = this._c.subVectors(cam, t.pos);
      // a round from a ship or a gun site is fatter, longer and pale green: it has to be seen coming, against a
      // bright sky as well as a dark one, and never mistaken for the player's own
      const foe = t.foe, fat = t.fat || 1, len = Math.min(foe ? 70 : 46 * fat, t.age * t.vel.length());                       // grows out of the muzzle
      const dim = foe ? 1 : Math.min(1, 0.25 + c.length() / 110);          // (close to the eye it whips past: a dim streak, not a tube of light)
      const s = this._s.crossVectors(d, c).normalize().multiplyScalar(foe ? Math.max(0.5, c.length() * 0.0026) : Math.max(0.085, c.length() * 0.0018) * fat);
      for (let j = 0; j < 12; j += 3) { col[o + j] = foe ? 7 : 15 * dim; col[o + j + 1] = foe ? 19 : 6.8 * dim; col[o + j + 2] = foe ? 8 : 1.5 * dim; }
      const p = t.pos, qx = p.x - d.x * len, qy = p.y - d.y * len, qz = p.z - d.z * len;
      a[o] = p.x - s.x; a[o + 1] = p.y - s.y; a[o + 2] = p.z - s.z; a[o + 3] = p.x + s.x; a[o + 4] = p.y + s.y; a[o + 5] = p.z + s.z;
      a[o + 6] = qx - s.x; a[o + 7] = qy - s.y; a[o + 8] = qz - s.z; a[o + 9] = qx + s.x; a[o + 10] = qy + s.y; a[o + 11] = qz + s.z;
    });
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.aCol.needsUpdate = true;
  }
}
