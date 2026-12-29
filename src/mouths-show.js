// What missions 31 to 35 draw on the display that no other does: the finder of the camera in "Under the Edge" and the three pictures he takes with it (true ones, out of the picture on the screen as the shutter goes).
// Fetched as such a mission begins (src/mission-under.js), and it asks for nothing while none is flown.
import { game, on } from './game.js';
import * as THREE from 'three';
const _p = new THREE.Vector3(), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), FONT = "600 13px 'Saira', system-ui, sans-serif", SMALL = "600 11px 'Saira', system-ui, sans-serif", INK = 'rgba(255,250,240,0.95)', AMBER = '#ffc766', GOOD = '#a8f0b0';
const prints = []; let last = null, whose = null, flash = 0, box = 1, then = 0;
const word = (g, t, x, y, col = INK) => { g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(8,10,8,0.62)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };

// The picture itself: what is in the finder, from the canvas that has just been drawn (in the same turn: it is empty afterwards)
function take(hud, x, y, w, h, snap) {
  const from = game.renderer?.domElement; if (!from || typeof document === 'undefined') return; const c = document.createElement('canvas'); c.width = 264; c.height = 176; const g = c.getContext('2d'), k = from.width / hud.w; if (!g) return;
  try { g.drawImage(from, clamp(x * k, 0, from.width - 8), clamp(y * k, 0, from.height - 8), w * k, h * k, 0, 0, c.width, c.height); } catch (e) { return; } prints.push({ c, name: snap.name, at: snap.now, turn: [-0.05, 0.035, -0.02][prints.length % 3] });
}
function finder(hud, camera, now) {
  const J = game.missions?.job, F = J?.frame; if (J !== whose) { whose = J; prints.length = 0; last = J?.snap ?? null; box = 1; } if (!F) return; const g = hud.g, W = hud.w, H = hud.h, fl = game.flight, dt = clamp(now - then, 0, 0.1); then = now;
  const tall = H > W, h0 = tall ? W * 0.44 : H * 0.35, w0 = h0 * 1.5, n = hud._project(_p.copy(fl.pos).addScaledVector(fl.forward, 1500), camera), cx = clamp(n.x ?? W / 2, w0 * 0.6, W - w0 * 0.6), cy = clamp(n.y ?? H / 2, h0 * 0.62, H - h0 * 0.62);
  if (J.snap && J.snap !== last) { last = J.snap; last.now = now; flash = 1; take(hud, cx - w0 * 0.36, cy - h0 * 0.36, w0 * 0.72, h0 * 0.72, last); }
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (F.on && !game.combat?.player?.dead) {
    const hold = F.why === 'Hold it'; box += ((hold ? 0.72 - 0.0 * F.k : 1) - box) * Math.min(1, dt * 7); const w = w0 * box, h = h0 * box, a = w * 0.17, x = cx - w / 2, y = cy - h / 2, col = hold ? GOOD : INK;
    for (const [wide, c] of [[4.5, 'rgba(8,10,8,0.45)'], [1.8, col]]) { g.lineWidth = wide; g.strokeStyle = c; g.beginPath(); for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) { g.moveTo(px + a * sx, py); g.lineTo(px, py); g.lineTo(px, py + a * sy); } g.stroke(); }
    if (F.k > 0) { g.fillStyle = 'rgba(8,10,8,0.5)'; g.fillRect(x, y + h + 6, w, 5); g.fillStyle = GOOD; g.fillRect(x, y + h + 6, w * F.k, 5); }
    g.font = FONT; word(g, F.name ? `${F.name}: ${F.why.toLowerCase()}` : F.why, cx, y + h + 23, hold ? GOOD : AMBER); g.font = SMALL; word(g, `${J.taken.length} / 3`, x + w - 20, y + h - 12, INK);
    // where it is, when it is not in the frame: a tick on the frame's edge toward it
    if (!hold && F.name) { const p = hud._project(F.at, camera), dx = (p.x ?? cx) - cx, dy = (p.y ?? cy) - cy, l = Math.hypot(dx, dy); if (l > w * 0.5) { const ux = dx / l, uy = dy / l, r = Math.min(w / 2 / Math.max(Math.abs(ux), 1e-3), h / 2 / Math.max(Math.abs(uy), 1e-3)) + 9; g.fillStyle = AMBER; g.beginPath(); g.moveTo(cx + ux * (r + 9), cy + uy * (r + 9)); g.lineTo(cx + ux * r - uy * 6, cy + uy * r + ux * 6); g.lineTo(cx + ux * r + uy * 6, cy + uy * r - ux * 6); g.fill(); } }
  }
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${(0.85 * flash * flash).toFixed(3)})`; g.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 4.2); }
  // the prints: each for four seconds at the side as it is taken; all of them at the end
  const over = !!game.missions?.run?.over, size = Math.min(tall ? W * 0.3 : W * 0.16, 150), ph = size * 0.667; let i = 0;
  for (const p of prints) { const t = now - p.at, up = over ? 1 : t < 0 ? 0 : t < 4.4 ? Math.min(1, t * 3.2, (4.4 - t) * 3) : 0; const k = i++; if (up <= 0) continue; const x = over ? W / 2 + (k - 1) * (size + 16) : tall ? 16 + size / 2 - (1 - up) * size * 1.6 : W * 0.86 + (1 - up) * size * 1.6, y = over ? H * (tall ? 0.66 : 0.72) : H * (tall ? 0.3 : 0.37);          // (at the right, between the rows at the top and the buttons: at the left it lay over the figures and the radio's words)
   
    g.save(); g.translate(x, y); g.rotate(p.turn); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 9; g.fillStyle = '#f3efe4'; g.fillRect(-size / 2 - 5, -ph / 2 - 5, size + 10, ph + 24); g.shadowBlur = 0; g.drawImage(p.c, -size / 2, -ph / 2, size, ph); g.font = SMALL; g.fillStyle = '#3b382f'; g.fillText(p.name, 0, ph / 2 + 10); g.restore(); }
  g.restore();
}
on('hud', (hud, camera, now) => { if (game.missions?.job?.frame) finder(hud, camera, now ?? 0); });

// ---- the light on the sea behind him, low over it at night ("Sea Fire"): a band through the places the mission has written down (`J.gleam`: src/mission-seafire.js), brightest where he has just been, broader and
// fainter as it grows old, broken up as stirred water is. One draw, nothing sent but the places; it is there only while such a mission is flown.
let band = null, bandOf = null;
const VERT = /* glsl */`
uniform vec4 uTrail[TRAIL]; uniform float uNow, uHead, uLast; attribute vec2 aAt; varying vec2 vSide; varying float vK; varying vec3 vWorld;
void main() {
  int i = int(mod(uHead + aAt.x, float(TRAIL))), j = int(mod(uHead + aAt.x + 1.0, float(TRAIL))); vec4 a = uTrail[i], b = uTrail[j]; float old = max(0.0, uNow - mix(a.z, b.z, 0.0)); vec2 d = b.xy - a.xy; float l = max(length(d), 0.01); d /= l;
  float wide = 7.0 + 12.0 * (1.0 - exp(-old * 0.35)), on = step(l, 420.0) * step(0.001, b.w) * step(aAt.x, float(TRAIL) - 2.0); vK = on * a.w * exp(-old / uLast) * smoothstep(0.0, 0.25, old + 0.12); if (a.w <= 0.0) vK = on * b.w * exp(-old / uLast);
  float end = aAt.y; vec2 p = mix(a.xy, b.xy, step(1.5, abs(end))); float side = sign(end); p += vec2(-d.y, d.x) * side * wide; vSide = vec2(side, mix(0.0, l, step(1.5, abs(end)))); vWorld = vec3(p.x, 1.5 + min(13.0, 0.0085 * distance(cameraPosition.xz, p)), p.y);          // (a little higher the farther off it is, or the swell eats it)
  gl_Position = on > 0.5 ? projectionMatrix * viewMatrix * vec4(vWorld, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FRAG = /* glsl */`
uniform float uNow; varying vec2 vSide; varying float vK; varying vec3 vWorld;
float spot(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
void main() {
  vec2 p = mod(vWorld.xz, 512.0); float s = abs(vSide.x), n = spot(p * 0.42 + uNow * 0.21) * 0.6 + spot(p * 1.3 - uNow * 0.33) * 0.4, core = exp(-s * s * 7.0), edge = (1.0 - s) * smoothstep(0.42, 0.78, n);
  float d = distance(cameraPosition, vWorld), air = exp(-d * 1.1e-4); gl_FragColor = vec4(mix(vec3(0.05, 0.62, 0.60), vec3(0.55, 1.0, 0.92), core * 0.8) * (core * (0.55 + 0.75 * n) + 0.55 * edge) * vK * 2.3 * air, 1.0);
}`;
function gleam(J, now) {
  const S = game.jet?.scene, T = J?.gleam; if (!S) return; if (!T) { if (band) band.visible = false; return; }
  if (!band) {
    const g = new THREE.BufferGeometry(), at = [], ix = []; for (let i = 0; i < T.n - 1; i++) { at.push(i, -1, i, 1, i, -2, i, 2); const o = i * 4; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at.length / 2 * 3), 3)); g.setAttribute('aAt', new THREE.BufferAttribute(new Float32Array(at), 2)); g.setIndex(ix);
    band = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'gleam', uniforms: { uTrail: { value: null }, uNow: { value: 0 }, uHead: { value: 0 }, uLast: { value: 30 } }, vertexShader: VERT.replaceAll('TRAIL', String(T.n)), fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); band.frustumCulled = false; band.renderOrder = 4; band.name = 'gleam'; S.add(band);
  }
  if (bandOf !== T) { bandOf = T; band.material.uniforms.uTrail.value = Array.from({ length: T.n }, () => new THREE.Vector4()); } const U = band.material.uniforms, V = U.uTrail.value; if (T.sent !== T.head) { T.sent = T.head; for (let i = 0; i < T.n; i++) V[i].fromArray(T.pts, i * 4); } U.uHead.value = T.head; U.uNow.value = game.combat.now; U.uLast.value = T.last ?? 30; band.visible = true; void now;
}
on('camera', () => { const J = game.missions?.job; if (J?.gleam || band?.visible) gleam(J, 0); });
export const ready = true;
