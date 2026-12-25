// The light and the stuff of the cockpit's inside, seen from the pilot's seat (the LOOK bot's; the shapes are in
// src/aircraft/cockpits.js and src/cockpit.js puts them up). Three materials, all worked out where they are drawn from
// the game's own soft noise (`world.noise`): no new picture is loaded and no pass is added.
// - `seatSurface`: paint with a grain, worn to metal here and there, dust on what faces up, a coaming of matt cloth
//   with a soft sheen, and the screens' own green light on whatever is near them;
// - `behindGlass`: a screen's picture lies a little way behind its glass, in the shade of its frame, and the glass
//   has a sheen of sky; a dial's glass is a dome with a small bright crescent;
// - `makeHood`: the canopy from inside: clear straight ahead, a sheen where it curves away, fine scratches that light up
//   round the sun, the screens' faint image overhead, and in rain drops that run back along it.
// Everything is measured from the pilot's eye in the aircraft's own coordinates (x right, y up, z back), metres.
import * as THREE from 'three';

// What all three share. `light` below keeps it true once a frame.
export function seatLook(grain, probe, day) {
  const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
  return {
    uGrain: { value: grain ?? null },
    uSeatEye: v3(),                       // the pilot's eye, in the aircraft's coordinates
    uSunSeat: v3(0, 1, 0), uSunCol: v3(), // where the sun is as the aircraft lies, and its light
    uSkySeat: v3(), uUpSeat: v3(0, 1, 0), // the horizon's light, and which way is up
    uAcross: v3(1, 0, 0), uOver: v3(0, 0, 1),      // two directions square to the sun (the scratches go round it)
    uBox: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },      // each screen: x0, x1, y0, y1 from the eye (all 0: none there)
    uPanelZ: { value: -0.78 },            // how far ahead they stand
    uDaySeat: day ?? { value: new THREE.Vector2(1, 1) },      // how much of the sun and the sky the paint gives back (the jet's own: less at noon)
    uGlowTint: v3(0.16, 0.62, 0.38),      // the colour of what glows on the panel: green screens, or the warm lamps of round dials
    uGlowing: { value: 0.1 },             // how much of the screens' light is seen on other things: hardly any by day
    uWet: { value: 0 }, uSeatTime: { value: 0 },
    uSeatView: { value: new THREE.Matrix3() },       // from the aircraft's axes to the camera's
    uProbe: probe ?? { value: null },     // (one dot of picture, the jet's own: how much of the sun gets past the clouds)
  };
}

const PARS = /* glsl */`
uniform sampler2D uGrain; uniform vec3 uSunSeat, uSunCol, uSkySeat, uUpSeat; uniform vec4 uBox[3]; uniform float uPanelZ, uGlowing; uniform vec3 uGlowTint;`;
const AT = /* glsl */`
varying vec3 vSeatAt, vSeatN; uniform vec3 uSeatEye;`;

// A lit, vertex-coloured surface inside the cockpit. `m` has already been through the jet's own wrapper.
export function seatSurface(m, U) {
  const first = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    first(sh); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + AT)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeatAt = position - uSeatEye; vSeatN = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>' + PARS + '\nvarying vec3 vSeatAt, vSeatN; uniform vec2 uDaySeat;')
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        vec3 sN = normalize(vSeatN) * (gl_FrontFacing ? 1.0 : -1.0), sA = abs(sN);
        vec2 sAt = sA.y > max(sA.x, sA.z) ? vSeatAt.xz : sA.x > sA.z ? vSeatAt.zy : vSeatAt.xy;
        vec4 sFine = texture2D(uGrain, sAt * 5.3), sWide = texture2D(uGrain, sAt * 0.9 + 0.37);
        float sTone = max(vColor.r, max(vColor.g, vColor.b)), sUp = smoothstep(0.35, 0.8, sN.y);
        float sCloth = (1.0 - smoothstep(0.036, 0.05, sTone)) * sUp;                                  // (the coaming: the darkest thing that faces up)
        float sPaint = smoothstep(0.03, 0.05, sTone) * (1.0 - smoothstep(0.2, 0.26, sTone)) * (1.0 - sCloth);
        // rubbed through to the metal: where the broad cloud and the fine one both run high
        float sBare = sPaint * smoothstep(0.74, 0.84, sWide.r * 0.8 + sFine.b * 0.42);
        // and scuffed by boots and buckles, in long thin lines
        float sScuff = sPaint * smoothstep(0.075, 0.0, texture2D(uGrain, sAt.yx * vec2(0.6, 3.3) + 0.11).b) * smoothstep(0.46, 0.66, sWide.g);
        diffuseColor.rgb *= mix(1.0 + (sFine.r - 0.5) * 0.5 + (sWide.g - 0.5) * 0.9, 0.62 + 0.76 * sFine.a, sCloth);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.2, 0.195), sBare * 0.7 + sScuff * 0.35);
        diffuseColor.rgb += vec3(0.011, 0.0105, 0.0095) * sUp * smoothstep(0.35, 0.8, sWide.r);      // dust`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(mix(mix(roughnessFactor * (0.72 + 0.4 * sFine.g), 0.97, sCloth), 0.4, sBare), 0.2, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.7, sBare);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (sFine.rgb - 0.5) * mix(0.16, 0.3, sCloth));')
      .replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
        {
          // the deeper in the tub, the less sky there is to be lit by
          float open = mix(0.16, 1.0, smoothstep(-0.95, -0.12, vSeatAt.y)) * mix(0.6, 1.0, smoothstep(-0.5, 0.5, sN.y));
          reflectedLight.indirectDiffuse *= open * uDaySeat.y; reflectedLight.indirectSpecular *= open; reflectedLight.directDiffuse *= uDaySeat.x; reflectedLight.directSpecular *= uDaySeat.x;
          // cloth has a nap: it catches the light along its edge, warm toward the sun
          float graze = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
          reflectedLight.indirectSpecular += sCloth * graze * (uSkySeat * 0.055 + uSunCol * 0.0011 * max(uSunSeat.y + 0.15, 0.0));
          // the screens light what is near them and behind them
          vec3 near = vec3(0.0);
          for (int i = 0; i < 3; i++) {
            vec4 b = uBox[i]; if (b.y <= b.x) continue;
            vec3 d = vec3((b.x + b.y) * 0.5, (b.z + b.w) * 0.5, uPanelZ) - vSeatAt; float l2 = dot(d, d) + 0.004, l = sqrt(l2);
            near += uGlowTint * max(0.0, dot(sN, d) / l) * max(0.0, -d.z / l) * (b.y - b.x) * (b.w - b.z) / l2;
          }
          reflectedLight.indirectDiffuse += near * uGlowing * (diffuseColor.rgb + 0.02);
          #ifdef JET_PROBE
            float sSunny = jetProbe.r;
          #else
            float sSunny = texture2D(uProbe, vec2(0.5)).r;
          #endif
          // the sun that falls in on one side lights the other side from there: warm, with a low sun, where the sky's own light is blue
          reflectedLight.indirectDiffuse += uSunCol * vec3(1.0, 0.86, 0.7) * diffuseColor.rgb * (sSunny * 0.045 * uDaySeat.x * open * smoothstep(-0.3, 0.3, uSunSeat.y) * (0.55 - 0.45 * dot(sN, uSunSeat)));
        }`);
  };
  m.customProgramCacheKey = () => 'veil-seat';
  return m;
}

// A screen (a square of picture) or, with `dome`, a round dial's face, under glass. `m` is a MeshBasicMaterial with a map.
export function behindGlass(m, U, dome = false) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTilt, vPane; varying vec2 vFace; uniform mat3 uSeatView;')
      // (the line of sight and the way the glass faces, both in the aircraft's axes: a compass card turns, its glass does not)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vFace = uv; vTilt = normalize(-mvPosition.xyz) * uSeatView;
        vPane = normalize(mat3(modelViewMatrix) * ${dome ? 'vec3(position.xy * 0.62, 1.0)' : 'normal'}) * uSeatView;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + PARS + '\nuniform sampler2D uProbe; varying vec3 vTilt, vPane; varying vec2 vFace;')
      .replace('#include <map_fragment>', dome ? /* glsl */`
        diffuseColor *= texture2D(map, vMapUv);
        float fromMid = length(vFace - 0.5) * 2.0;
        diffuseColor.rgb *= 1.0 - 0.55 * smoothstep(0.72, 1.0, fromMid) - 0.25 * smoothstep(0.5, 1.0, fromMid);` : /* glsl */`
        // the picture is 5 mm behind the glass, so its frame hides a little of one edge and shades the rest
        vec2 q = vMapUv - vTilt.xy / max(vTilt.z, 0.3) * 0.028, e = min(q, 1.0 - q);
        diffuseColor *= texture2D(map, clamp(q, 0.0, 1.0));
        diffuseColor.rgb *= smoothstep(-0.004, 0.012, min(e.x, e.y)) * (0.8 + 0.2 * smoothstep(0.0, 0.16, min(e.x, e.y)));
        diffuseColor.rgb += vec3(0.0016, 0.0034, 0.0026);      // (a lit screen is never quite black)`)
      .replace('#include <opaque_fragment>', /* glsl */`
        {
          vec3 n = normalize(vPane), v = normalize(vTilt), r = reflect(-v, n); float edge = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
          vec4 rub = texture2D(uGrain, vFace * ${dome ? '0.35' : '0.8'} + 0.19);
          float sky = smoothstep(${dome ? '0.05, 0.42' : '-0.5, 0.5'}, dot(r, uUpSeat) + (rub.g - 0.5) * 0.25);
          outgoingLight += uSkySeat * sky * (${dome ? '0.075' : '0.016'} + 0.5 * edge) * (0.75 + 0.5 * rub.r);
          // the sun on the glass, when it is behind the pilot: a small hard glint with a smear of finger marks round it
          float s = max(dot(r, uSunSeat), 0.0); outgoingLight += uSunCol * texture2D(uProbe, vec2(0.5)).r * (pow(s, 700.0) * 0.05 + pow(s, 24.0) * 0.0006 * smoothstep(0.45, 0.75, rub.r));
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'seat-glass-' + (dome ? 'dome' : 'flat');
  return m;
}

// The canopy from inside, one draw over the view: everything is laid on thinly and most of the picture gets nothing.
export function makeHood(U) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uHoodCheap: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec3 vAt, vN; uniform vec3 uSeatEye; varying vec3 vTo;
      void main() { vAt = position - uSeatEye; vN = normal; vec4 mv = modelViewMatrix * vec4(position, 1.0); vTo = mv.xyz * mat3(modelViewMatrix); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: PARS + /* glsl */`
      uniform sampler2D uProbe; uniform vec3 uAcross, uOver; uniform float uWet, uSeatTime, uHoodCheap;
      varying vec3 vAt, vN, vTo;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vTo), n = normalize(vN); float lean = abs(dot(d, n)), f = pow(1.0 - lean, 5.0);
        vec3 col = uSkySeat * (0.1 + 0.9 * f) * (0.006 + 0.3 * f); float a = 0.004 + 0.16 * f;
        // fine scratches: only those square to the line to the sun light up, so they lie in arcs round it
        float c = dot(d, uSunSeat);
        if (c > 0.55 && uHoodCheap < 0.5) {
          vec2 p = vec2(dot(d, uAcross), dot(d, uOver)); float r = length(p), round = atan(p.y, p.x);
          float arc = texture2D(uGrain, vec2(r * 7.0, round * 0.48)).b, here = texture2D(uGrain, vAt.xz * 2.7 + vAt.y).r, fine = texture2D(uGrain, vec2(r * 19.0 + 0.3, round * 1.1)).a;
          float glint = smoothstep(0.13, 0.0, arc) * smoothstep(0.42, 0.66, here) + 0.10 * smoothstep(0.9, 1.0, fine) * here;
          col += uSunCol * texture2D(uProbe, vec2(0.5)).r * (glint * 0.1 * exp(-r * 6.0) + 0.004 * exp(-r * 10.0) * here) * smoothstep(0.01, 0.05, r);
        }
        // the screens' faint image overhead
        vec3 r = reflect(d, n);
        if (uGlowing > 0.02 && r.z < -0.05) {
          float t = (uPanelZ - vAt.z) / r.z;
          if (t > 0.0) { vec3 h = vAt + r * t; float see = 0.0;
            for (int i = 0; i < 3; i++) { vec4 b = uBox[i]; vec2 e = min(h.xy - b.xz, b.yw - h.xy); see += smoothstep(0.0, 0.035, min(e.x, e.y)); }
            col += uGlowTint * 0.32 * see * uGlowing * (0.07 + 0.6 * f); }
        }
        // rain is torn into thin runs that crawl back along the glass, each with a small bright bead at its head
        if (uWet > 0.01) {
          vec2 g = vec2(atan(vAt.x, vAt.y + 0.7) * 30.0, vAt.z * 3.4); g.x += (texture2D(uGrain, vec2(vAt.z * 0.9, floor(g.x) * 0.13)).r - 0.5) * 1.6;      // (none runs quite straight)
          float lane = floor(g.x), h = hash(vec2(lane, 3.0)); g.y -= uSeatTime * (1.4 + 3.4 * h) + h * 17.0;
          float row = floor(g.y); vec2 k = vec2(hash(vec2(lane, row)), hash(vec2(row, lane + 9.0))), q = vec2(fract(g.x) - 0.35 - 0.3 * k.x, 0.93 - fract(g.y));
          float on = step(1.0 - 0.6 * uWet, k.y), size = 0.42 + 0.45 * k.x;
          float bead = on * smoothstep(1.0, 0.6, length(vec2(q.x * 4.6, q.y * 24.0 - 0.6) / size));
          float run = on * smoothstep(0.16 * size, 0.02, abs(q.x)) * smoothstep(0.55 * size, 0.0, q.y) * step(0.0, q.y);
          col = mix(col, uSkySeat * (q.y * 24.0 < 0.7 ? 1.15 : 0.3), bead * 0.5) + uSkySeat * run * 0.16; a = max(a, max(bead * 0.5, run * 0.16));
          if (c > 0.55) col += uSunCol * texture2D(uProbe, vec2(0.5)).r * (bead + 0.35 * run) * 0.05 * (c - 0.55) * (c - 0.55);      // (and toward the sun they are lit through)
        }
        gl_FragColor = vec4(col, a);
      }`,
    transparent: true, depthWrite: false, side: THREE.BackSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}

// Once a frame from the seat. `turn` is the aircraft's own turn in the world, `sun` where the sun is there, `light` its
// colour and strength, `horizon` the sky's light low down, `dark` 0 at noon to 1 at night, `wet` 0 to 1.
const _q = new THREE.Quaternion();
const _m4 = new THREE.Matrix4();
export function lightSeat(U, turn, sun, light, horizon, dark, wet, time, camera) {
  U.uSeatView.value.setFromMatrix4(_m4.makeRotationFromQuaternion(_q.copy(camera.quaternion).invert().multiply(turn)));
  _q.copy(turn).invert();
  const S = U.uSunSeat.value.copy(sun).applyQuaternion(_q);
  U.uUpSeat.value.set(0, 1, 0).applyQuaternion(_q);
  U.uSunCol.value.set(light[0], light[1], light[2]); U.uSkySeat.value.set(horizon[0], horizon[1], horizon[2]);
  const A = U.uAcross.value.set(0, 1, 0); if (Math.abs(S.y) > 0.9) A.set(1, 0, 0);
  A.addScaledVector(S, -A.dot(S)).normalize(); U.uOver.value.crossVectors(S, A);
  U.uGlowing.value = 0.05 + 1.25 * Math.max(0, dark - 0.12); U.uWet.value = wet; U.uSeatTime.value = time % 512;
}
// Where the screens are, for the light they give and their image in the glass: `quads` are lists of corners, or null.
// A panel of round dials and no screen glows too, warm and fainter, from the middle of its dials (`dials`: seat.dials).
export function placeScreens(U, quads, eye, dials = []) {
  const only = !quads.some(Boolean) && dials.length > 0;
  if (only) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9, dz = 0; for (const d of dials) { const [x, y, at] = d.centre; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); dz += at / dials.length; }
    const w = Math.min(0.2, (x1 - x0) / 3), mid = (x0 + x1) / 2, lo = y0 + (y1 - y0) * 0.2, hi = y1 - (y1 - y0) * 0.2; quads = [mid - 1.4 * w, mid, mid + 1.4 * w].map(x => [[x - w / 2, lo, dz], [x + w / 2, hi, dz]]); }
  if (only) U.uGlowTint.value.set(0.42, 0.25, 0.12); else U.uGlowTint.value.set(0.16, 0.62, 0.38);
  let z = 0, n = 0;
  U.uBox.value.forEach((b, i) => {
    const q = quads[i]; b.set(0, 0, 0, 0); if (!q) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of q) { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); z += c[2]; n++; }
    b.set(x0 - eye.x, x1 - eye.x, y0 - eye.y, y1 - eye.y);
  });
  U.uPanelZ.value = n ? z / n - eye.z : -0.78;
  U.uSeatEye.value.copy(eye);
}
