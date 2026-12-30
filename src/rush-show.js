// What "Rush Hour" shows that no other mission does (src/mission-rushhour.js): five amber arrows that stand in the air across the far side of a square and run toward the way he is to turn, as the boards do at a sharp bend; on the display a cab's turn sign with the metres to
// the corner, and BRAKE under it when he's too fast for it; and over the bay a sign that says whether he's over water or over town. Fetched as the mission begins; it asks for nothing while another is flown. One draw.
import * as THREE from 'three';
import { game, on } from './game.js';
const N = 5, VERT = /* glsl */`
precision highp float; attribute vec3 position; attribute float aN; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uAt, uTo, cameraPosition; uniform float uSize; varying float vN, vFar;
void main() { vN = aN; vec3 p = uAt + uTo * ((aN - 1.6) * 1.18 + position.x) * uSize + vec3(0.0, position.y * uSize, 0.0); vFar = distance(p, cameraPosition); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, FRAG = /* glsl */`
precision highp float; uniform float uTime, uK; varying float vN, vFar; void main() { float run = fract(uTime * 1.5 - vN / 5.0), on = 0.30 + 0.70 * smoothstep(0.55, 0.0, run), a = uK * smoothstep(110.0, 260.0, vFar); gl_FragColor = vec4(vec3(1.0, 0.56, 0.06) * (1.9 * on * a), 0.55 * a * on); }`;
let mesh = null, of = null;
function make() {
  const pos = [], num = [], idx = [], t = 0.30; for (let k = 0; k < N; k++) for (const s of [-1, 1]) { const o = num.length; for (const [x, y] of [[-0.30, s * 0.5], [-0.30 + t, s * 0.5], [0.12 + t, 0], [0.12, 0]]) { pos.push(x, y, 0); num.push(k); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Float32Array(num), 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ name: 'cab arrows', vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uAt: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3(1, 0, 0) }, uSize: { value: 52 }, uTime: { value: 0 }, uK: { value: 0 } } }));
  m.name = 'cab arrows'; m.frustumCulled = false; m.renderOrder = 5; m.visible = false; return m;
}
/** the arrows of one flight: `gone()` when it is over */
export function hang(job) { const scene = game.jet?.scene; if (!scene?.add) return null; if (!mesh) { mesh = make(); scene.add(mesh); } of = job; return { gone() { if (of === job) of = null; if (mesh && !of) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; } } }; }
const AMBER = '#ffb52e', INK = 'rgba(12,14,18,0.72)', PALE = 'rgba(255,250,240,0.94)', _p = new THREE.Vector3(); let k1 = 0, k2 = 0, then = 0, askT = 0, top = 84;
on('hud', (hud, camera, now = 0) => {
  const J = of, g = hud?.g; if (!J || !g || game.missions?.job !== J) { if (mesh) mesh.visible = false; return; } const dt = Math.min(0.1, Math.max(0, now - then)), over = !!game.missions.run?.over, c = J.cab, w = J.where; then = now;
  const show = !over && c.on && c.d < 1500 && c.d > -160 ? 1 : 0; k1 += (show - k1) * Math.min(1, dt * 6); k2 += ((!over && w.on ? 1 : 0) - k2) * Math.min(1, dt * 4);
  if (mesh) { const u = mesh.material.uniforms, up = show && c.turn !== 0; u.uK.value += ((up ? 1 : 0) - u.uK.value) * Math.min(1, dt * 5); mesh.visible = u.uK.value > 0.02; if (up) { J.world(c.x + c.ax * 175 + c.bx * 45, c.z + c.az * 175 + c.bz * 45, 118, _p); u.uAt.value.copy(_p); u.uTo.value.set(c.bx, 0, c.bz); } u.uTime.value = now; }
  if (k1 < 0.02 && k2 < 0.02) return; if (now > askT || now < askT - 1) { askT = now + 0.5; const o = globalThis.document?.querySelector?.('#objective')?.getBoundingClientRect?.(); top = Math.max(hud.h * 0.235, o?.height && o.right > hud.w * 0.36 ? o.bottom + 40 : 0); }
  const x = hud.w / 2, y = top; g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (k1 > 0.02) {
    // the sign: an arrow that blinks as a turn signal does, the word, the metres
    g.globalAlpha = k1; const wide = 132, high = 36, blink = c.turn === 0 || (now * 2.6) % 1 < 0.62; g.fillStyle = INK; g.beginPath(); g.roundRect?.(x - wide / 2, y, wide, high, 8); g.fill(); g.strokeStyle = AMBER; g.lineWidth = 1.5; g.stroke();
    const ax = x - wide / 2 + 22, ay = y + high / 2, a = c.turn > 0 ? 0 : c.turn < 0 ? Math.PI : -Math.PI / 2; g.save(); g.translate(ax, ay); g.rotate(a); g.fillStyle = AMBER; g.globalAlpha = k1 * (blink ? 1 : 0.25); g.beginPath(); g.moveTo(12, 0); g.lineTo(1, -10); g.lineTo(1, -4); g.lineTo(-11, -4); g.lineTo(-11, 4); g.lineTo(1, 4); g.lineTo(1, 10); g.closePath(); g.fill(); g.restore();
    g.fillStyle = PALE; g.font = '700 13px system-ui, sans-serif'; g.fillText(c.turn > 0 ? 'RIGHT' : c.turn < 0 ? 'LEFT' : 'STRAIGHT', x + 19, y + 12.5); g.font = '600 11px system-ui, sans-serif'; g.fillStyle = AMBER; g.fillText(c.d > 40 ? `${Math.round(c.d / 50) * 50} m` : 'NOW', x + 19, y + 26);
    if (c.brake) { g.globalAlpha = k1 * ((now * 4) % 1 < 0.7 ? 1 : 0.35); g.fillStyle = '#ff5a3c'; g.beginPath(); g.roundRect?.(x - 38, y + high + 5, 76, 20, 6); g.fill(); g.fillStyle = '#fff'; g.font = '800 12px system-ui, sans-serif'; g.fillText('BRAKE', x, y + high + 15.5); }
  }
  if (k2 > 0.02) { g.globalAlpha = k2; const wet = w.k > 0.5, t = wet ? 'OVER WATER: TAKE THEM' : 'OVER TOWN: HOLD YOUR FIRE', wide = 208; g.fillStyle = INK; g.beginPath(); g.roundRect?.(x - wide / 2, y, wide, 26, 8); g.fill(); g.strokeStyle = wet ? '#59d0ff' : AMBER; g.lineWidth = 1.5; g.stroke(); g.fillStyle = wet ? '#9be6ff' : AMBER; g.font = '700 12px system-ui, sans-serif'; g.fillText(t, x, y + 13.5); }
  g.restore();
});
