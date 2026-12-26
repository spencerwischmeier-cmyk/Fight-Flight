// Things that glow, smoke and streak: sprites for fire and flares, ribbons for missile smoke,
// lines for gun tracers. All of them check the cloud picture so they hide behind clouds properly.
import * as THREE from 'three';
import { AIR_GLSL } from './air.js';

// Shared by every shader here: is there cloud between the camera and a point this far away?
export const FAR_PARS = /* glsl */`
uniform sampler2D uCloudTex, uCloudDist;
uniform vec2 uVeilRes;
float cloudInFront(float dist) {
  vec2 uv = gl_FragCoord.xy / uVeilRes;
  float through = texture2D(uCloudTex, uv).a;
  float cd = texture2D(uCloudDist, uv).r;
  return smoothstep(cd * 0.8, cd * 1.2 + 60.0, dist) * (1.0 - through);
}`;

// Lets a standard three.js material (the enemy jets) fade into haze and hide behind cloud.
export function withFar(mat, far) {
  const day = mat.metalness > 0.1 && !!far?.uDay;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, far);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFarWorld;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 farPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          farPos = instanceMatrix * farPos;
        #endif
        vFarWorld = (modelMatrix * farPos).xyz;`);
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
    if (day) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uDay;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= uDay.x; reflectedLight.directSpecular *= uDay.x; reflectedLight.indirectDiffuse *= uDay.y; reflectedLight.indirectSpecular *= 0.25 + 0.75 * uDay.y;');
  };
  mat.customProgramCacheKey = () => 'far-' + mat.type + (day ? '-day' : '');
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
    this.aPos = new Float32Array(max * 4); this.aCol = new Float32Array(max * 4); this.aMisc = new Float32Array(max * 3); this.aDir = new Float32Array(max * 3); this.streaks = 0;
    const attr = (arr, n) => new THREE.InstancedBufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aPos', attr(this.aPos, 4)); g.setAttribute('aCol', attr(this.aCol, 4)); g.setAttribute('aMisc', attr(this.aMisc, 3)); g.setAttribute('aDir', attr(this.aDir, 3));
    g.instanceCount = 0;
    this.material = new THREE.ShaderMaterial({
      uniforms: { ...far, uNoise: { value: noise }, uSunView: { value: new THREE.Vector3(0, 0, 1) } },
      vertexShader: /* glsl */`
        attribute vec4 aPos, aCol; attribute vec3 aMisc, aDir;
        varying vec2 vUv, vTurn; varying vec3 vMisc; varying vec4 vCol; varying float vDist;
        void main() {
          vec4 mv = viewMatrix * vec4(aPos.xyz, 1.0);
          vDist = length(mv.xyz);
          // a streak: the puff drawn out along the way it is going, as seen from here
          vec2 dir = mat3(viewMatrix)[0].xy * aDir.x + mat3(viewMatrix)[1].xy * aDir.y + mat3(viewMatrix)[2].xy * aDir.z;
          float len = length(dir);
          vTurn = position.xy;          // (the same corner as the picture has it: the sun does not turn with a streak)
          if (len > 1e-4) { dir /= len; vTurn = dir * position.y + vec2(dir.y, -dir.x) * position.x; mv.xy += dir * position.y * (aPos.w + len) + vec2(dir.y, -dir.x) * position.x * aPos.w; }          // (that way round: the other shows its back, and is not drawn)
          else mv.xy += position.xy * aPos.w;
          vUv = position.xy; vCol = aCol; vMisc = aMisc;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uNoise; uniform vec3 uSmoke, uSunView;
        varying vec2 vUv, vTurn; varying vec3 vMisc; varying vec4 vCol; varying float vDist;
        ${FAR_PARS}
        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;
          float n = texture2D(uNoise, vUv * 0.27 + vMisc.x).r, n2 = texture2D(uNoise, vUv * 0.5 - vMisc.x * 1.7).g;
          n = n * 2.3 - 0.65; n2 = n2 * 2.0 - 0.5;          // (nearly all of the noise lies between a third and two thirds: as it came every puff was a ball, and every flame an egg)
          float shape = smoothstep(1.0, 0.2, r + ((n - 0.5) * 1.1 + (n2 - 0.5) * 0.5) * vMisc.y);
          shape *= smoothstep(1.0, 0.84, r);          // (nothing at the rim itself: where the noise was thick a puff was cut off in an arc)
          float a = vCol.a * shape;
          if (a < 0.004 && vCol.r < 0.01) discard;          // (the holes and the frayed rim of smoke: nothing to see, and the cloud need not be asked)
          // smoke is shaded like a ball: brighter on the side that faces the sun
          vec3 nrm = vec3(vTurn, sqrt(max(0.0, 1.0 - r * r)));
          vec3 smoke = uSmoke * vMisc.z * (0.62 + 0.5 * dot(nrm, uSunView)) * (0.55 + 0.8 * n2);
          // fire is hottest in the middle and broken up toward the edge, and the cooler the redder (it was one bright disc in one colour)
          float heat = shape * max(0.0, 0.1 + 0.95 * n + 0.55 * n2);
          vec3 glow = vCol.rgb * mix(vec3(exp(-r * r * 5.0) * (1.0 - r * r)), heat * heat * vec3(1.0, 0.46 + 0.54 * heat, heat), vMisc.y);
          gl_FragColor = vec4(smoke * a + glow, max(a, vMisc.y * min(1.0, glow.r * 0.6))) * (1.0 - cloudInFront(vDist));          // (fire hides what is behind it: a red rim over blue sky came out pink)
        }`,
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  begin() { this.count = 0; this.streaks = 0; }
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
  // smoke: how much it covers; rag: 0 for a clean glow, 1 for a ragged puff; shade: how pale the smoke is
  add(p, size, r, g, b, smoke, seed, rag, shade = 1) {
    if (this.count >= this.max) return;
    const i = this.count++;
    this.aPos[i * 4] = p.x; this.aPos[i * 4 + 1] = p.y; this.aPos[i * 4 + 2] = p.z; this.aPos[i * 4 + 3] = size;
    this.aCol[i * 4] = r; this.aCol[i * 4 + 1] = g; this.aCol[i * 4 + 2] = b; this.aCol[i * 4 + 3] = smoke;
    this.aMisc[i * 3] = seed; this.aMisc[i * 3 + 1] = rag; this.aMisc[i * 3 + 2] = shade;
    if (this.aDir[i * 3] !== 0 || this.aDir[i * 3 + 1] !== 0 || this.aDir[i * 3 + 2] !== 0) { this.aDir[i * 3] = this.aDir[i * 3 + 1] = this.aDir[i * 3 + 2] = 0; this.streaks++; }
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
    if (this.streaks) { const d = g.attributes.aDir; d.clearUpdateRanges(); d.addUpdateRange(0, this.count * d.itemSize); d.needsUpdate = true; }          // (sent only while there are streaks, or one has just gone)
  }
}

// ---------------------------------------------------------------- smoke ribbons
// A pool of trails. Each remembers where its head has been and when, and thins out with age.
export class Ribbons {
  constructor(count, points, far, noise) {
    this.K = count; this.N = points;
    const nv = count * points * 2;
    this.pos = new Float32Array(nv * 3); this.misc = new Float32Array(nv * 4); this.age = new Float32Array(nv * 3);          // (age, and how the sun stands to it: along the width, and toward the eye)
    this.sun = new THREE.Vector3(0.4, 0.8, 0.4);          // (the way to the sun: the fight keeps it up to date)
    // smoke does not hang where it was left: it drifts with the wind (metres a second) and curls as it ages
    this.wind = new THREE.Vector3(5, 1.4, 2.5); this.curl = 1.6;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aMisc', new THREE.BufferAttribute(this.misc, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAge', new THREE.BufferAttribute(this.age, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let k = 0; k < count; k++) for (let i = 0; i < points - 1; i++) { const a = (k * points + i) * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setIndex(idx);
    this.material = new THREE.ShaderMaterial({
      uniforms: { ...far, uNoise: { value: noise } },
      vertexShader: /* glsl */`
        attribute vec4 aMisc; attribute vec3 aAge; varying vec4 vMisc; varying vec3 vAge; varying float vDist;
        void main() { vMisc = aMisc; vAge = aAge; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = length(mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uNoise; uniform vec3 uSmoke; varying vec4 vMisc; varying vec3 vAge; varying float vDist;
        ${FAR_PARS}
        void main() {
          float n = texture2D(uNoise, vec2(vMisc.z, vMisc.x * 0.22)).r;
          float n2 = texture2D(uNoise, vec2(vMisc.z * 0.31 + 0.5, vMisc.x * 0.45)).g;
          float u = vMisc.x * 2.0 - 1.0, across = abs(u);
          // fresh smoke is a solid rope; as it ages its edge frays and holes open in it, so it thins into wisps
          float old = smoothstep(0.12, 0.95, vAge.x);
          float soft = smoothstep(1.0, 0.15, across + (n - 0.5) * (0.7 + 0.8 * old));
          float wisp = smoothstep(old * 0.62 - 0.3, old * 0.62 + 0.1, n2 * 0.6 + n * 0.4);
          // lit as the round thing it stands for: the sun's side bright, the other in its own shadow, and with the sun
          // behind it the thin edges glow
          float sun = u * vAge.y + sqrt(max(0.0, 1.0 - u * u)) * vAge.z, thru = max(0.0, -vAge.z); thru *= thru * thru;
          float lit = 0.72 + 0.4 * smoothstep(-0.55, 0.9, sun) + 0.55 * thru * across;
          gl_FragColor = vec4(uSmoke * vMisc.w * lit * (0.8 + 0.5 * n), vMisc.y * soft * wisp * (0.6 + 0.8 * n) * (1.0 - cloudInFront(vDist)));
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
    this.items = Array.from({ length: count }, () => ({
      used: false, open: false, len: 0, pts: new Float32Array(points * 3), born: new Float32Array(points), way: new Float32Array(points * 6),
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
      P.copyWithin(3, 0, (this.N - 1) * 3); r.born.copyWithin(1, 0, this.N - 1); r.way.copyWithin(6, 0, (this.N - 1) * 6);
      const W = r.way, curl = this.curl, wob = now * 2.3 + k, q = now * 9.7 + k * 2;          // how this length will wander off, a metre a second or two: slowly, and in curls
      W[0] = Math.sin(wob) * curl; W[1] = Math.sin(wob * 1.7 + 1) * curl * 0.6; W[2] = Math.cos(wob * 1.3) * curl;
      W[3] = Math.sin(q) * curl * 0.75; W[4] = Math.cos(q * 1.13) * curl * 0.75; W[5] = Math.cos(q) * curl * 0.75;
      r.len = Math.min(this.N, r.len + 1); r.last = now; r.born[0] = now;
    }
    P[0] = p.x; P[1] = p.y; P[2] = p.z;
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
    let used = 0, top = 0;                      // top: one more than the highest trail touched (only that much is sent to the chip, and drawn)
    for (let k = 0; k < this.K; k++) {
      const r = this.items[k], base = k * N;
      if (!r.used) { if (r.dirty) { this.misc.fill(0, base * 8, (base + N) * 8); this.pos.fill(0, base * 6, (base + N) * 6); r.dirty = false; r.wrote = 0; top = k + 1; } continue; }
      used++; top = k + 1;
      if (r.rest > 0 && r.dirty && !jumped) {
        let out = false;
        if (view !== null && r.wide > 0) { const x = r.mx - ex, y = r.my - ey, z = r.mz - ez, deep = x * view.fx + y * view.fy + z * view.fz, side = deep * view.wide + r.wide * 1.6 + 90; out = side <= 0 || x * x + y * y + z * z - deep * deep > side * side; }
        if (out || (!r.open && r.rest < 3)) { r.rest--; continue; }
      }
      const P = r.pts, B = r.born, W = r.way, len = r.len, last = len > 0 ? len - 1 : 0, life = r.life, w0 = r.w0, w1 = r.w1, puff = r.puff, from = r.from, shade = r.shade, strength = r.strength;
      let any = false, i = 0, near = 1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      // (only as far as there is smoke: the first point past the end, or past its time, is laid down with no width,
      // and so are any beyond it left from a longer trail. What is not there costs nothing to work out or to draw.)
      for (; i < N; i++) {
        const j = i < last ? i : last, a = j > 0 ? j * 3 - 3 : 0, b = j < last ? j * 3 + 3 : last * 3, p = j * 3, q = j * 6, born = B[j];
        // where this bit of smoke has drifted to since it was left: with the wind, and wandering a little of its own
        // (a slow wander, and tighter curls that grow with its age: from a rope to a scrawl. Which way each length goes was
        // settled as it was laid: see feed.)
        const secs = now > born ? now - born : 0, tight = (secs < 4 ? secs * 0.25 : 1) * secs;
        const px = P[p] + (wx + W[q]) * secs + W[q + 3] * tight, py = P[p + 1] + (wy + W[q + 1]) * secs + W[q + 4] * tight, pz = P[p + 2] + (wz + W[q + 2]) * secs + W[q + 5] * tight;
        const tx = P[a] - P[b], ty = P[a + 1] - P[b + 1], tz = P[a + 2] - P[b + 2], cx = ex - px, cy = ey - py, cz = ez - pz;          // along it, and to the eye
        const ax = ty * cz - tz * cy, ay = tz * cx - tx * cz, az = tx * cy - ty * cx;          // across it, as seen
        const old = secs / life, age = old < 1 ? old : 1, l = Math.sqrt(ax * ax + ay * ay + az * az) || 1, cd = Math.sqrt(cx * cx + cy * cy + cz * cz), end = i > last || age >= 1;
        if (cd < near) near = cd;
        if ((i & 3) === 0 || i === last) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz; }          // (every fourth point is enough to know where it lies)
        const m = (base + i) * 8, o = (base + i) * 6, along = born * 1.7 + k * 0.37;
        let w = 0, alpha = 0;
        if (!end) {
          const thick = puff > 0 && born - from < 1.5 ? puff * Math.exp((from - born) * 3.2) : 0;          // (where the motor lit)
          // never thinner than about a pixel, so a trail still reads from miles away
          const wide = w0 + w1 * Math.sqrt(age) * (1 + thick) + thick * 1.1 * (secs < 0.4 ? secs * 2.5 : 1), least = cd * 0.0011;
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
        misc[m] = 0; misc[m + 1] = alpha; misc[m + 2] = along; misc[m + 3] = shade; misc[m + 4] = 1; misc[m + 5] = alpha; misc[m + 6] = along; misc[m + 7] = shade;
        const sa = -(ax * sx + ay * sy + az * sz) / l, sc = (cx * sx + cy * sy + cz * sz) / (cd || 1);
        ages[o] = ages[o + 3] = age; ages[o + 1] = ages[o + 4] = sa; ages[o + 2] = ages[o + 5] = sc;          // (across runs from the side named first to the other)
        if (!end) continue;
        i++;
        for (let n = i, e = Math.min(N, r.wrote ?? N); n < e; n++) {
          const q = (base + n) * 6, z = (base + n) * 8;
          pos[q] = pos[q + 3] = pos[o]; pos[q + 1] = pos[q + 4] = pos[o + 1]; pos[q + 2] = pos[q + 5] = pos[o + 2];
          misc[z + 1] = misc[z + 5] = 0;
        }
        break;
      }
      r.wrote = i; r.rest = near > 1500 ? 2 : near > 500 ? 1 : 0;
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
    const g = this.mesh.geometry, A = g.attributes, nv = top * N * 2;
    for (const a of [A.position, A.aMisc, A.aAge]) { a.clearUpdateRanges(); if (top) a.addUpdateRange(0, nv * a.itemSize); a.needsUpdate = true; }
    g.setDrawRange(0, warm ? Infinity : top * (N - 1) * 6);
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
      fragmentShader: 'varying vec2 vUv; varying vec3 vCol; void main() { float x = vUv.x * vUv.x, y = vUv.y, head = exp(-y * 7.0), body = (1.0 - x) * (1.0 - y) * (1.0 - 0.45 * y); gl_FragColor = vec4(vCol * body * (0.75 + 1.6 * head) + vec3(26.0, 22.0, 15.0) * head * max(0.0, 1.0 - 3.0 * x), 1.0); }',          // (a white-hot round with its light drawn out behind it)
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
      const s = this._s.crossVectors(d, c).normalize().multiplyScalar(foe ? Math.max(0.5, c.length() * 0.0026) : Math.max(0.26, c.length() * 0.0014) * fat);
      for (let j = 0; j < 12; j += 3) { col[o + j] = foe ? 7 : 15; col[o + j + 1] = foe ? 19 : 8.5; col[o + j + 2] = foe ? 8 : 2.4; }
      const p = t.pos, qx = p.x - d.x * len, qy = p.y - d.y * len, qz = p.z - d.z * len;
      a[o] = p.x - s.x; a[o + 1] = p.y - s.y; a[o + 2] = p.z - s.z; a[o + 3] = p.x + s.x; a[o + 4] = p.y + s.y; a[o + 5] = p.z + s.z;
      a[o + 6] = qx - s.x; a[o + 7] = qy - s.y; a[o + 8] = qz - s.z; a[o + 9] = qx + s.x; a[o + 10] = qy + s.y; a[o + 11] = qz + s.z;
    });
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.aCol.needsUpdate = true;
  }
}
