// Smoke that is one body (FIRE, round 18): the column over a burning depot, a wreck, a ship. It was fourteen puffs standing on one another, and
// however they were sized one saw fourteen puffs. Now it is one strip that follows the way the smoke has gone, always turned to the eye, and on it the face of
// a real slab of boiling soot (art/boil.webp, made by tools/bakeboil.py: which way the light leans, how bright, how far it stands out). The bulges rise with
// the smoke, grow with it by going over into larger ones (that is the boiling), and stand out past its edge, so the edge is theirs and not a line. The body as a whole has a
// bright side and a dark one, and each bulge its own; the fire lights them from below; the top thins, tears and spreads on the wind.
//
// Everything follows from the clock: nothing is kept from frame to frame. One draw call for all of them, one layer of smoke instead of up to fourteen.
import * as THREE from 'three';
import { FAR_PARS, lights } from './effects.js';
import { AIR_GLSL } from './air.js';
import { FIRELIGHT_PARS } from './fire-light.js';
import { wantBoil } from './boil-picture.js';
import { COVER, COVERS } from './smoke-cover.js';

export const BODIES = 24;
const SEG = 26, IN = 20;          // (IN: numbers a body)
const _q = new THREE.Vector3();

export class Bodies {
  constructor(far, noise) {
    this.count = 0; this.rows = Array.from({ length: BODIES }, () => ({ far: 0, v: new Float32Array(IN) }));
    const g = new THREE.InstancedBufferGeometry(), P = [], X = [];
    for (let i = 0; i <= SEG; i++) for (let j = -1; j < 2; j++) P.push(j, Math.pow(i / SEG, 1.35), 0);          // (closer together near the foot, where it widens fast)
    for (let i = 0; i < SEG; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; X.push(a, a + 1, a + 4, a, a + 4, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(X); g.instanceCount = 0;
    this.data = new THREE.InstancedInterleavedBuffer(new Float32Array(BODIES * IN), IN).setUsage(THREE.DynamicDrawUsage);
    ['aFoot', 'aTime', 'aSize', 'aGo', 'aLay'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.data, 4, i * 4)));
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...far, ...lights(far), uNoise: { value: noise }, uBoil: wantBoil(), uSunDir: far.uSunDir ?? { value: new THREE.Vector3(0.4, 0.8, 0.4) } },
      // aFoot: where it stands, seed. aTime: how long it has been burning, for how long in all, the seconds smoke takes from the fire to nothing, how high it climbs in them.
      // aSize: half its width at the foot, what it gains on the way up, how pale, how much fire there is in its foot. aGo: the wind (x, z), how much smoke there is, how big its fire is. aLay: the height of the ground there and how it slopes (x, z); how fast its smoke is drawn out if that is far more than it climbs (behind the fortress its bulges were ten times too large: streaks), and that must not change with the clock
      vertexShader: /* glsl */`
        attribute vec4 aFoot, aTime, aSize, aGo, aLay; uniform float uHazeB; uniform vec3 uSunDir;
        varying vec4 vAt, vHow, vEnd; varying vec3 vSun, vUp, vLeft, vFire, vWay; varying float vDist, vHead;
        ${AIR_GLSL}${FIRELIGHT_PARS}
        vec3 way(float u) {
          float t = u * aTime.z, ph = 17.0 * (aTime.x - t) / aTime.z + aFoot.w * 40.0, A = (aSize.x + aSize.y) * 0.22 * (0.03 + u);
          return aFoot.xyz + vec3(aGo.x * t * (0.55 + 1.05 * u) + A * (sin(ph) + 0.22 * sin(ph * 2.3 + 1.0)), aTime.w * (1.0 - pow(max(1.0 - u, 0.0), 1.55)), aGo.y * t * (0.55 + 1.05 * u) + A * (cos(ph * 0.83) + 0.2 * sin(ph * 2.1)));
        }
        void main() {
          float u = position.y, t = u * aTime.z, tau = aTime.x - t, ph = 17.0 * tau / aTime.z + aFoot.w * 70.0, e = 0.08;
          vec3 p = way(u), go = (way(min(u + e, 1.0)) - way(max(u - e, 0.0))) / ((min(u + e, 1.0) - max(u - e, 0.0)) * aTime.z), to = cameraPosition - p; vDist = length(to); to /= vDist;
          float V = max(length(go), 0.5); vec3 along = go / V, side = cross(along, to); float f = max(length(side), 1e-3); side /= f;
          // (looking down along it there is no telling which way is across: there the whole of it says so, or the strip turned over and folded)
          vec3 all = way(0.7) - way(0.05), over1 = cross(all, cameraPosition - way(0.5)); over1 /= max(length(over1), 1e-3); if (dot(side, over1) < 0.0) side = -side; side = normalize(mix(over1, side, 0.75 * smoothstep(0.35, 0.85, f))); vec3 face = normalize(cross(side, along)); if (dot(face, to) < 0.0) face = -face;
          // (its head: what left first rolls out wide)
          float hd = (tau - 0.10 * aTime.z) / (0.09 * aTime.z), head = exp(-hd * hd);          // (not pow: of a number below nothing it is whatever the card likes)
          float w = (aSize.x * (0.55 + 0.45 * smoothstep(0.0, 0.05, u)) + aSize.y * pow(u, 0.72)) * (1.0 + 0.15 * sin(ph * 2.1) + 0.11 * sin(ph * 4.7 + 1.3) + 0.45 * head);
          float run = length(p - aFoot.xyz); p += side * position.x * w; vDist = length(cameraPosition - p);
          // how the picture lies on it: it goes up with the smoke, and is taken twice as large each time the smoke has grown to twice the width
          float V0 = max(aTime.w * 1.55 / aTime.z, aLay.w), rate = V0 / (3.4 * (aSize.x + 0.12 * aSize.y)), M = V / rate;
          vAt = vec4(position.x, position.x * w / M, tau * rate, clamp(log2(3.4 * w * max(f, 0.3) / M), 0.0, 6.0));
          vHead = tau * V / w; float left = pow(max(1.0 - u, 0.0), 0.95), over = clamp((aTime.y - tau) / min(25.0, 0.4 * aTime.z) + 0.1, 0.0, 1.0);
          float near = clamp((vDist / w - 0.8) * 0.8, 0.0, 1.0);          // (flown through, it thins out before it fills the picture)
          vHow = vec4(aGo.z * over * near * smoothstep(0.08, 0.40, f) * smoothstep(0.0, 0.8, run / w), u, aSize.z, left);
          float high = p.y - (aLay.x + dot(aLay.yz, p.xz - aFoot.xz));
          vEnd = vec4(high / (0.35 * w), aSize.w * exp(-run / (9.0 * aGo.w)), aFoot.w, 0.45 + 0.55 * f);
          vSun = vec3(dot(uSunDir, side), dot(uSunDir, along), dot(uSunDir, face)); vUp = vec3(side.y, along.y, face.y);
          vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), vDist);
          vFire = vec3(0.0); vWay = vec3(0.0); if (uFireHue[0].r > 0.0) { vec3 q; vFire = fireOn(p + to * w * 0.4, q); vWay = vec3(dot(q, side), dot(q, along), dot(q, face)); }
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uBoil; uniform vec3 uSmokeSun, uSmokeSky, uHaze; uniform float uFireK;
        varying vec4 vAt, vHow, vEnd; varying vec3 vSun, vUp, vLeft, vFire, vWay; varying float vDist, vHead;
        ${FAR_PARS}
        vec4 boil(vec2 p, vec2 gx, vec2 gy, float L, float f, float s) {
          float k = exp2(-L) * s; vec4 t = textureGrad(uBoil, p * k + vec2(0.37, 0.61) * L + vEnd.z * 3.0, gx * k, gy * k);
          if (f > 0.0) { k *= 0.5; t = mix(t, textureGrad(uBoil, p * k + vec2(0.37, 0.61) * (L + 1.0) + vEnd.z * 3.0, gx * k, gy * k), f); }
          return t;
        }
        void main() {
          float dens = vHow.x, px = fwidth(vAt.x); if (px > 0.8 || dens < 0.02 || vHead < -0.6 || !gl_FrontFacing) discard;          // (in a sharp bend its inner side would fold back over itself)
          float c = vAt.x, u = vHow.y, L = floor(vAt.w), f = smoothstep(0.15, 0.85, vAt.w - L); vec2 p = vAt.yz, gx = dFdx(p), gy = dFdy(p);
          vec4 A = boil(p, gx, gy, L, f, 1.0), B = px < 0.07 ? boil(p + (A.rg - 0.5) * 0.10, gx, gy, L, f, 3.7) : vec4(0.50196, 0.50196, 0.5, 0.46); float fine = 1.0 - smoothstep(0.03, 0.07, px); B = mix(vec4(0.50196, 0.50196, 0.5, 0.46), B, fine);
          float h = A.a * 0.72 + B.a * 0.28, old = 1.0 - vHow.w, m = A.b + (B.b - 0.5) * 0.55; vec2 lean = (A.rg - 0.50196) * 2.0 + (B.rg - 0.50196) * 1.1;
          // how far inside it we are: out to where its bulges stand; the older the more of it is holes, and the softer
          float in1 = 0.70 - abs(c) + (h - 0.46) * (0.62 + 0.5 * old) - old * old * (0.30 + 0.75 * (0.62 - h)), head = vHead * 0.8 - 1.0 + sqrt(max(1.0 - c * c, 0.0)) + (h - 0.46) * 0.9, soft = 0.09 + 0.55 * old * old + 0.10 * old;
          float a = smoothstep(0.0, soft, min(in1, head) - (1.0 - dens) * 0.35) * (1.0 - 0.75 * old * old) * smoothstep(0.0, 0.12, vHow.w) * (0.35 + 0.65 * dens) * smoothstep(-0.1, 1.0, vEnd.x + (h - 0.5)); a = min(a, 0.985);
          if (a < 0.004) discard;
          // the light: on the whole of it, round as it is, and on each bulge
          float x = clamp(c / 0.86, -1.0, 1.0), z = sqrt(max(1.0 - x * x, 0.0)), body = clamp(0.42 + 0.72 * (x * vSun.x + z * vSun.z + 0.25 * vSun.y), 0.06, 1.0), rim = max(-vSun.z, 0.0);
          float sun = body * max(m * 1.25 - 0.10 + 1.25 * dot(lean, vSun.xy) + 0.30 * vSun.z * (h - 0.2), 0.0) + rim * rim * (1.0 - a) * 1.1, sky = m * (0.95 + 0.35 * (x * vUp.x + z * vUp.z + 0.5 * vUp.y)) + 0.45 * dot(lean, vUp.xy);
          float night = 1.0 - smoothstep(0.12, 0.30, uSmokeSky.g), shade = vHow.z * (0.75 + 1.9 * old) * max(mix(1.0, 5.0 - 2.2 * old, night), 2.1 - 1.1 * smoothstep(0.45, 1.3, uSmokeSky.g + uSmokeSun.g));          // (by night the eye is wide open: soot that gave back what it does by day was a hole in the stars)
          vec3 col = shade * mix(vec3(1.0, 0.91, 0.77), vec3(1.0, 0.85, 0.69), (1.0 - a) * (1.0 - night)) * (uSmokeSun * sun * 1.45 + uSmokeSky * max(sky, 0.04) * 1.25
            ) + vFire * vec3(1.0, 0.86, 0.7) * mix(0.10, 0.17, night) * max(m * 0.7 + dot(lean, vWay.xy) * 1.7 + 0.30 * vWay.z, 0.0);
          // and the fire that is still in it, down in the creases of its foot
          float T = clamp(vEnd.y * 1.25 + (0.42 - m) * 1.6 + (0.4 - h) * 0.8 - 0.25, 0.0, 1.1) * smoothstep(0.02, 0.2, vEnd.y); vec3 glow = vec3(12.0, 5.4, 0.8) * pow(vec3(T), vec3(1.8, 2.8, 4.0)) * vec3(1.0, 0.45 + 0.55 * uFireK, uFireK * uFireK) * uFireK * mix(0.62, 1.0, smoothstep(0.48, 0.85, uFireK)) * smoothstep(0.0, 0.2, a); col *= 1.0 - 0.85 * min(1.0, glow.r * 0.4);          // (soot that glows is not lit as well: a peach's skin)
          gl_FragColor = vec4(mix(uHaze, col, vLeft) * a + glow * vLeft * a, a) * (1.0 - cloudInFront(vDist));
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3.5; this.mesh.visible = false;
  }
  begin() { this.count = 0; }
  // One body of smoke: from (x, y, z), burning since `age` seconds, for `burns` in all; `every`: the seconds the smoke lasts, `H`: how high it climbs in them; w0, w1: half its width at the foot, and what it gains;
  // pale: 0.07 oil, more for grey; hot: fire in its foot (0 to 1), k: how big that is; much: how much smoke; floor, gx, gz: the ground there and how it slopes
  add(S, x, y, z, seed, age, burns, every, H, w0, w1, pale, hot, k, much, wx, wz, floor, gx = 0, gz = 0, run = 0) {
    if (this.count >= BODIES || age > burns + every || much < 0.03) return;
    // (from over its head, or under it, a strip shows its edge: there some old puffs of smoke stand in for it, and it draws back)
    const cx = wx * every * 1.3, cz = wz * every * 1.3, ax = S.ex - x - cx * 0.4, ay = S.ey - y - H * 0.65, az = S.ez - z - cz * 0.4, q = (cx * ax + H * ay + cz * az) ** 2 / ((cx * cx + H * H + cz * cz) * (ax * ax + ay * ay + az * az) + 1), end = Math.min(1, (q - 0.70) * 5);
    if (end > 0.03) { S.floor = floor; S.gx = gx; S.gz = gz; for (let j = 0; j < 5; j++) {
      const u = 0.12 + 0.17 * j, t = u * every; if (t > age || age - t > burns) continue; const b = t * (0.55 + 1.05 * u), size = w0 + w1 * Math.pow(u, 0.72); _q.set(x + wx * b, y + H * (1 - Math.pow(1 - u, 1.55)), z + wz * b);
      const near = Math.min(1, (Math.hypot(_q.x - S.ex, _q.y - S.ey, _q.z - S.ez) / size - 1.2) * 0.7); if (near > 0.05) S.add(_q, size, 0, 0, 0, end * near * much * 0.85 * Math.pow(1 - u, 0.6), j + 0.3 + 0.2 * u + seed * 4, 2, 0.07 + 0.12 * u);
    } S.floor = S.gx = S.gz = 0; }
    const R = this.rows, d = (x - S.ex) ** 2 + (z - S.ez) ** 2; let i = this.count++; const r = R[i], v = r.v;          // (the furthest first)
    v[0] = x; v[1] = y; v[2] = z; v[3] = seed; v[4] = age; v[5] = burns; v[6] = every; v[7] = H; v[8] = w0; v[9] = w1; v[10] = pale; v[11] = hot; v[12] = wx; v[13] = wz; v[14] = much; v[15] = k; v[16] = floor; v[17] = gx; v[18] = gz; v[19] = run; r.far = d;
    while (i > 0 && R[i - 1].far < d) { R[i] = R[i - 1]; i--; } R[i] = r;
  }
  // The three great ones nearest the eye, for what stands behind them (src/smoke-cover.js)
  cover() {
    const A = COVER.uCovAt.value, G = COVER.uCovGo.value, W = COVER.uCovHow.value; let n = 0;
    for (let i = this.count - 1; i >= 0 && n < COVERS; i--) {
      const v = this.rows[i].v; if (v[7] < 120 || v[14] < 0.4) continue;
      A[n].set(v[0], v[1], v[2], v[7]); G[n].set(v[12] * v[6], v[13] * v[6], v[8], v[9]); W[n++].set(Math.min(1, v[14]), (v[4] - v[5]) / v[6], v[4] / v[6], 0);
    }
    for (; n < COVERS; n++) W[n].x = 0;
  }
  finish(warm) {
    this.cover();
    const n = this.count, D = this.data; this.mesh.geometry.instanceCount = n; this.mesh.visible = n > 0 || !!warm; if (!n) return;
    for (let i = 0; i < n; i++) D.array.set(this.rows[i].v, i * IN);
    D.clearUpdateRanges(); D.addUpdateRange(0, n * IN); D.needsUpdate = true;
  }
}
