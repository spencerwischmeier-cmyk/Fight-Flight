// What missions 41 to 43 draw on the display that no other does: the timetable of "The Timetable" (src/mission-timetable.js writes it, `table`): three lines, where a train comes out and in how many seconds, like the board in a station.
// Fetched as that mission begins, and it asks for nothing while another is flown.
import * as THREE from 'three';
import { game, on } from './game.js';
import { FAR_PARS, lights } from './effects.js';
import { AIR_GLSL } from './air.js';
import { wantBoil } from './boil-picture.js';
const FONT = "600 13px 'Saira', system-ui, sans-serif", SMALL = "600 10.5px 'Saira', system-ui, sans-serif", INK = 'rgba(255,250,240,0.96)', DIM = 'rgba(255,250,240,0.62)', AMBER = '#ffc766', GOOD = '#a8f0b0', CALM = '#a9d4ff';
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let shown = 0, then = 0, right = 0, top = 0, askT = 0;
// (at the right, under the round buttons and the lines of the mission, wherever they end on this screen: at the left the radio's words stand under the figures. Asked twice a second)
function place(now, hud) {
  if (now > askT || now < askT - 1) { askT = now + 0.5; const box = q => globalThis.document?.querySelector?.(q)?.getBoundingClientRect?.(), t = box('.tools'), o = box('#objective'); right = t?.width ? t.right : hud.w - 14; top = Math.max(t?.height ? t.bottom : 62, o?.height ? o.bottom : 0) + (hud.h > hud.w ? 42 : 7); }          // (upright the notices stand there first)
}
function board(hud, now) {
  const J = game.missions?.job, L = J?.table, g = hud.g; if (!L || !g) return; const dt = Math.min(0.1, Math.max(0, now - then)); then = now; const on = L.length > 0 && !game.missions?.run?.over; shown += ((on ? 1 : 0) - shown) * Math.min(1, dt * 6); if (shown < 0.02 || !L.length) return;
  const W = hud.w, w = Math.min(196, W * (hud.h > W ? 0.52 : 0.262)), row = 21, h = 20 + row * L.length + 5, x = (place(now, hud), right - w), y = top;
  g.save(); g.globalAlpha = shown; g.textBaseline = 'middle'; g.fillStyle = 'rgba(9,14,22,0.52)'; g.beginPath(); g.roundRect?.(x, y, w, h, 7); g.fill(); g.font = SMALL; g.textAlign = 'left'; g.fillStyle = DIM; g.fillText((L.head ?? 'Timetable'), x + 10, y + 11);
  L.forEach((r, i) => {
    const cy = y + 20 + row * (i + 0.5), soon = !r.now && !r.off && r.in < 10, col = r.off ? DIM : r.now ? GOOD : r.kind === 'ours' ? CALM : soon ? AMBER : INK; if (r.now) { g.fillStyle = 'rgba(120,230,150,0.16)'; g.fillRect(x + 4, cy - row / 2 + 1, w - 8, row - 2); }
    g.font = FONT; g.textAlign = 'left'; g.fillStyle = col; g.fillText(r.name, x + 10, cy); g.textAlign = 'right'; g.fillText(r.off ? 'cancelled' : r.now ? `now  ${time(r.left)}` : r.verb && r.in < 0.5 ? r.verb : time(r.in), x + w - 10, cy);
    if (r.off) { g.strokeStyle = DIM; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 9, cy); g.lineTo(x + 12 + g.measureText(r.name).width, cy); g.stroke(); }
  });
  g.restore();
}
on('hud', (hud, camera, now) => { if (game.missions?.job?.table) board(hud, now ?? 0); });

// ---- the long trails of the five in "Thin Air" (src/mission-thinair.js, `Trails`): five bands that turn to the eye, one draw. Smooth, for each has a point every fifty metres and all of them drift together in long slow bends; they widen and
// fray as they grow old. Sent: the newest point of each, and all of one when it has a new point (four times a second). Made when such a mission is first flown, and out of the picture when none is.
let sky = null;
const VERT = /* glsl */`
attribute vec4 aAt; attribute vec3 aWay; attribute vec3 aHow; uniform float uNow, uLast, uHazeB; uniform vec2 uBase; varying vec2 vUv; varying vec3 vK, vLeft, vSun; varying float vDist; uniform vec3 uSunDir;
${AIR_GLSL}
void main() {
  float gone1 = step(aAt.w, -5.0e5), secs = max(uNow - aAt.w - 1.0e6 * gone1, 0.0), old = max(min(secs / uLast, 1.0), gone1), run = aHow.y; vec3 p = vec3(aAt.x + uBase.x, aAt.y, aAt.z + uBase.y);
  p += vec3(3.2, 0.4, 1.5) * secs + vec3(sin(run * 0.0031 + aHow.z), sin(run * 0.0043 + aHow.z * 2.0) * 0.7, cos(run * 0.0037 + aHow.z * 3.0)) * secs * 1.1 + vec3(sin(run * 0.013 + aHow.z * 5.0), sin(run * 0.016), cos(run * 0.0145)) * secs * old * 0.42;
  vec3 to = cameraPosition - p; vDist = length(to); to /= max(vDist, 1.0); vec3 side = cross(normalize(aWay + vec3(1.0e-4, 0.0, 0.0)), to); float across = length(side); side /= max(across, 0.05);
  float w = max(0.9 + 15.0 * pow(old, 0.62), vDist * 0.00085); p += side * aHow.x * w; vUv = vec2(aHow.x, run); vK = vec3(old, w, aHow.z); vSun = vec3(dot(uSunDir, side) * aHow.x, dot(uSunDir, to), across);
  vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), vDist); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG = /* glsl */`
uniform sampler2D uBoil; uniform vec3 uSmokeSun, uSmokeSky, uHaze; varying vec2 vUv; varying vec3 vK, vLeft, vSun; varying float vDist;
${FAR_PARS}
void main() {
  float old = vK.x, r = abs(vUv.x); vec4 A = texture2D(uBoil, vec2(vUv.y / (38.0 + 60.0 * old) + vK.z, vUv.x * 0.22 + vK.z * 1.7)), B = texture2D(uBoil, vec2(vUv.y / 21.0 + vK.z * 3.0, vUv.x * 0.45)), C = texture2D(uBoil, vec2(vUv.y / 730.0 + vK.z, 0.37));
  float h = A.a * 0.62 + B.a * 0.38, fray = 0.25 + 1.15 * old, a = smoothstep(0.0, 0.30 + 0.45 * old, 0.92 - r + (h - 0.50) * fray - 0.18 * old) * pow(1.0 - old, 0.75) * (0.92 - 0.45 * old * smoothstep(0.35, 0.75, C.a)) * smoothstep(0.0, 0.012, old); a *= smoothstep(8.0, 90.0, vDist); if (a < 0.006) discard;
  float round1 = sqrt(max(1.0 - r * r, 0.0)), sun = 0.62 + 0.30 * vSun.x + 0.25 * round1 + (A.b - 0.5) * 0.55 + pow(max(-vSun.y, 0.0), 4.0) * (1.0 - a) * 0.8, grey = dot(uSmokeSun, vec3(0.30, 0.59, 0.11));
  vec3 col = mix(uSmokeSun, vec3(grey), 0.35) * sun * 1.35 + mix(uSmokeSky, vec3(dot(uSmokeSky, vec3(0.25, 0.60, 0.15))), 0.35) * (1.2 + 0.8 * A.b);
  gl_FragColor = vec4(mix(uHaze, col, vLeft) * a, a) * (1.0 - cloudInFront(vDist));
}`;
function build(T, LONG) {
  const far = game.jet.far, n = T.n * LONG, g = new THREE.BufferGeometry(), dyn = k => new THREE.BufferAttribute(new Float32Array(n * 2 * k), k).setUsage(THREE.DynamicDrawUsage), X = [];
  for (let k = 0; k < T.n; k++) for (let i = 0; i < LONG - 1; i++) { const o = (k * LONG + i) * 2; X.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  g.setAttribute('aAt', dyn(4)); g.setAttribute('aWay', dyn(3)); g.setAttribute('aHow', dyn(3)); g.setAttribute('position', g.attributes.aWay); g.setIndex(X);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'long trails', uniforms: { ...far, ...lights(far), uBoil: wantBoil(), uSunDir: far.uFarSun ?? { value: new THREE.Vector3(0.4, 0.8, 0.4) }, uNow: { value: 0 }, uLast: { value: 26 }, uBase: { value: new THREE.Vector2() } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
  m.name = 'long trails'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 3.6; game.jet.scene.add(m); return { m, long: LONG, seen: new Int32Array(T.n).fill(-1), of: null };
}
function trailsOf(J) {
  const T = J?.sky; if (!T?.at || !game.jet?.scene) { if (sky) sky.m.visible = false; return; } const LONG = T.run.length / T.n; if (!sky || sky.seen.length !== T.n || sky.long !== LONG) { sky?.m.removeFromParent(); sky = build(T, LONG); } if (sky.of !== T) { sky.of = T; sky.seen.fill(-1); }
  const U = sky.m.material.uniforms, G = sky.m.geometry.attributes, A = G.aAt, W = G.aWay, H = G.aHow, b = J.here(0, 0, 0, sky.b ??= new THREE.Vector3()); U.uNow.value = J.t; U.uBase.value.set(b.x, b.z); for (const a of [A, W, H]) a.clearUpdateRanges(); let any = false;
  for (let k = 0; k < T.n; k++) {
    const len = T.len[k], full = sky.seen[k] !== T.laid[k], o = k * LONG; if (len < 2) { if (full) { sky.seen[k] = T.laid[k]; for (let i = 0; i < LONG * 2; i++) A.array[(o * 2 + i) * 4 + 3] = -1e6; A.addUpdateRange(o * 8, LONG * 8); any = true; } continue; } const upTo = full ? LONG : 2; sky.seen[k] = T.laid[k];
    for (let i = 0; i < upTo; i++) {
      const j = Math.min(i, len - 1), p = (o + j) * 4, q = (o + Math.max(0, j - 1)) * 4, r = (o + Math.min(len - 1, j + 1)) * 4, gone = i >= len - 1;
      for (let s = 0; s < 2; s++) { const v = (o + i) * 2 + s, a = v * 4, w = v * 3; A.array[a] = T.at[p]; A.array[a + 1] = T.at[p + 1]; A.array[a + 2] = T.at[p + 2]; A.array[a + 3] = gone ? T.at[p + 3] - 1e6 : T.at[p + 3];          // (its end is all faded, but stands where it was laid: told as a million seconds old it had drifted to the horizon, and a black line went there)
        W.array[w] = T.at[q] - T.at[r]; W.array[w + 1] = T.at[q + 1] - T.at[r + 1]; W.array[w + 2] = T.at[q + 2] - T.at[r + 2]; H.array[w] = s ? 1 : -1; H.array[w + 1] = T.run[o + j]; H.array[w + 2] = k * 0.37 + 0.11; }
    }
    A.addUpdateRange(o * 8, upTo * 8); W.addUpdateRange(o * 6, upTo * 6); H.addUpdateRange(o * 6, upTo * 6); any = true;
  }
  if (any) A.needsUpdate = W.needsUpdate = H.needsUpdate = true; sky.m.visible = true;
}
on('camera', () => { const J = game.missions?.job; if (J?.sky || sky?.m.visible) trailsOf(J); });
export const ready = true;
