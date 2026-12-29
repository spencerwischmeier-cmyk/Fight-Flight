// How the Ferryman is drawn: his iron, his doors and wheels, his cranes, the old stone man and his lamp in one paint (the Nightwharf's, src/fortress-look.js, with weed, earth and hewn stone worked into it); the forest on his back, which
// slides off him; the water that runs down him and boils round him; the birds that leave him; and the wall of water he throws. Near by some seventeen draws, 45,000 triangles; far off five and 8,000.
import * as THREE from 'three';
import { withFar } from './effects.js';
import { fortressMaterial, PART_SLOTS } from './fortress-look.js';
import { heads } from './areas/crowns.js';
import { HANDS } from './ferryman-stone.js';
import { SCALE, PARTS, CORE, HOUSES, FRONT, PIT, PIPES, STAND, MAN, LAMP, CHAIN, DECK, STONED, STEEP, DRY, wideAt, deckAt, ferrymanSteps, buildFerryman, stoneManSteps, buildFerryPiece, buildStoneMan, forest } from './ferryman-shape.js';

const TURRETS = PARTS.filter(p => p.kind === 'turret'), CRANES = PARTS.filter(p => p.kind === 'radar'), ENGINES = PARTS.filter(p => p.kind === 'engine'), PIECES = { leaf: 8, wheel: 4, arm: 4, shin: 4, pipe: PIPES.length, lid: 2, house: 6, barrels: 6 };
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _flat = new THREE.Vector3(1.04, 0.5, 1.04), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t);
const f1 = x => x.toFixed(5);

// ---- the paint. state: x: his lamps burn as far aft as this (his own z), y: how hot his fires are, z: how wet he is, w: how far the weed has been under water (his own height)
function paint(far, life, lights, state, lampOn) {
  const mat = fortressMaterial(far, life, lights, 0, { scale: SCALE, marks: false, thin: 0.5, ports: [70, 31.6, 35.4, 0.42] }), first = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    first(sh); sh.uniforms.uFerry = state; sh.uniforms.uLampOn = lampOn;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSky; varying vec3 vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vSky = normal.y; vNl = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uFerry; uniform float uLampOn; varying float vSky; varying vec3 vNl;')
      .replace('diffuseColor.rgb *= vTag.x < 0.999 ?', `
          { bool stone = abs(vTag.y - ${f1(STONED)}) < 0.0006, earth = abs(vTag.y - ${f1(STEEP)}) < 0.0006, dry = abs(vTag.y - ${f1(DRY)}) < 0.0006; float pm2 = max(length(dFdx(vShip)), length(dFdy(vShip))) * uGrow.x;
            vec2 at2 = vec2(vFace.x > vFace.z ? vShip.z : vShip.x, vShip.y); vec4 g1 = texture2D(uGrit, vShip.xz * 0.021 + vShip.y * vec2(0.013, 0.019)), g2 = texture2D(uGrit, at2 * vec2(0.19, 0.17) + 0.4), g3 = texture2D(uGrit, vec2(at2.x * 0.11, at2.y * 0.012 + 0.2)), g4 = texture2D(uGrit, at2 * 0.83 + 0.1);
            if (stone) {          // (hewn four thousand years ago: courses in the rock, black where water has run, moss where it lies, pits near by)
              float bed = texture2D(uGrit, vec2(0.37, vShip.y * 0.035 + 0.02 * g1.r)).g, run = smoothstep(0.50, 0.66, g3.g * 0.7 + g2.r * 0.3), wet = uFerry.z;
              diffuseColor.rgb = vColor.rgb * (0.62 + 0.8 * g1.r) * (0.80 + 0.45 * bed) * (0.84 + 0.36 * g2.g) * (0.86 + 0.30 * g4.r); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.38, 0.36, 0.32), run * (0.45 + 0.35 * wet));
              float moss = smoothstep(0.46, 0.66, g1.g * 0.6 + g2.r * 0.35 + 0.22 * vSky) * smoothstep(-0.55, 0.35, vSky); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.040, 0.062, 0.018) * (0.6 + 0.9 * g4.g) * (vColor.r * 3.4), moss * 0.8);
              weather = 0.18 - 0.42 * wet * (0.5 + 0.5 * run); swells = 0.0;
            } else if (earth) { diffuseColor.rgb = vColor.rgb * (0.45 + 1.1 * g1.r) * (0.55 + 0.9 * g2.g) * (0.72 + 0.56 * g4.r); weather = 0.16 - 0.2 * uFerry.z * g2.r; swells = 0.0; }
            else if (vTag.y < 0.01 || dry) {
              float side2 = step(vFace.y, 0.7), low = dry ? 0.0 : smoothstep(uFerry.w + 3.0, uFerry.w - 22.0, vShip.y + (g1.r - 0.5) * 22.0 + (g3.g - 0.5) * 16.0), hangs = smoothstep(0.42, 0.62, g3.g * 0.65 + g2.r * 0.35);
              // (what has been under water for years: slime, weed in long beards, mussels low down; over that black iron, rust run from every ledge)
              vec3 weed = mix(vec3(0.020, 0.030, 0.012), vec3(0.062, 0.098, 0.026), hangs) * (0.55 + 0.9 * g4.g); diffuseColor.rgb = mix(diffuseColor.rgb, weed, low * (0.50 + 0.45 * hangs)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.135, 0.128, 0.108) * (0.5 + g4.r), dry ? 0.0 : smoothstep(9.0, 1.0, vShip.y + (g2.g - 0.5) * 9.0) * smoothstep(0.50, 0.60, g2.r) * 0.55 * side2);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.150, 0.058, 0.024) * (0.6 + 0.8 * g4.r), (1.0 - low) * side2 * smoothstep(0.52, 0.70, g3.r * 0.6 + g2.g * 0.4) * 0.55);
              weather -= uFerry.z * (0.16 + 0.24 * hangs); if (dry) swells *= 0.3;
            } }
          diffuseColor.rgb *= vTag.x < 0.999 ?`)
      // (his fires come up from bow to stern as he wakes, and breathe; a flicker runs along them)
      .replace('totalEmissiveRadiance += vColor.rgb * vTag.y * (uSea > 1.5 ? uLights : uLights * uLights)', 'float lit5 = smoothstep(uFerry.x + 6.0, uFerry.x - 6.0, vShip.z), warm5 = step(vColor.b * 9.0, vColor.r) * step(0.05, vTag.y), burn5 = texture2D(uGrit, vec2(vShip.z * 0.021 + uFerry.y * 0.31, vShip.y * 0.045 - uFerry.y * 0.5)).r; vec3 fire5 = mix(vec3(1.0, 0.115, 0.012), vec3(1.0, 0.36, 0.07), clamp((burn5 - 0.5) * 3.2 + 0.62 - 0.018 * vShip.y, 0.0, 1.0)) * (0.75 + 1.1 * burn5); totalEmissiveRadiance += mix(vColor.rgb, fire5, warm5) * vTag.y * lit5 * mix(1.0, uFerry.y * 1.25, warm5) * (uLights * uLights)')
      .replace('vec3(0.5, 0.3, 0.14) * max(vTag.x - 1.0, 0.0) + deckGlow', 'vec3(0.5, 0.3, 0.14) * max(vTag.x - 1.0, 0.0) + deckGlow * lit5')
      // (what the lamp in his hand throws on him and on the deck; and at night old stone is a shade paler than the dark behind it)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { bool st9 = abs(vTag.y - ${f1(STONED)}) < 0.0006; if (st9) reflectedLight.indirectDiffuse += diffuseColor.rgb * uHaze * (0.42 + 2.2 * max(-uLampOn, 0.0)) * (0.55 + 0.45 * vSky); if (uLampOn > 0.01 && (st9 || vShip.y > 30.0)) { vec3 to9 = (st9 ? vec3(${[HANDS.left[0], HANDS.left[1] - CHAIN, HANDS.left[2]].map(f1).join(', ')}) : vec3(${LAMP.map(f1).join(', ')})) - vShip; float d9 = dot(to9, to9), n9 = dot(normalize(vNl), to9 / sqrt(d9)); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.52, 0.18) * uLampOn * (max(n9, 0.0) * 0.85 + 0.15) * 5200.0 / (d9 + 260.0); } }`);
  };
  mat.customProgramCacheKey = () => 'far-ferryman'; return mat;
}

// ---- the forest on his back. Each tree is a stem and three heads (the delta's own: src/areas/crowns.js), cards that turn to the eye; where it slides, when, and how it falls the chip works out: nothing is written while it goes
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); return g; };
class Forest {
  constructor(far) {
    const T = forest(), R = []; let k = 0; const r = () => { k = (k * 16807 + 11) % 2147483647; return k / 2147483647; }; k = 77;
    for (const t of T) { const h = t[3] * (0.80 + 0.35 * r()), pic = () => Math.floor(r() * 4); R.push([t, [0, h, 0], t[3], pic()], [t, [0, h, 0], 0.55, 4]); { const a = r() * 6.28, q = t[3] * 0.42; R.push([t, [Math.cos(a) * q, h * (0.72 + 0.2 * r()), Math.sin(a) * q], t[3] * (0.55 + 0.2 * r()), pic()]); } if (r() < 0.6) R.push([t, [0, -0.9, 0], 3 + 2 * r(), 5 + pic() * 0]); }
    const g = this.g = quad(), n = R.length, A = new Float32Array(n * 4), O = new Float32Array(n * 4), H = new Float32Array(n * 3); R.forEach(([t, o, w, p], i) => { A.set([t[0], t[1], t[2], w], i * 4); O.set([t[6], p, Math.max(t[4], 0), t[5]], i * 4); H.set(o, i * 3); });
    g.setAttribute('aTree', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aOwn', new THREE.InstancedBufferAttribute(O, 4)); g.setAttribute('aOff', new THREE.InstancedBufferAttribute(H, 3)); g.instanceCount = n; this.many = n;
    this.go = { value: new Float32Array(8).fill(-1) }; this.u = { value: new THREE.Vector4(0, 1, 0, 0) }; this.pics = { value: new THREE.DataTexture(new Uint8Array([128, 200, 160, 255]), 1, 1) };
    const mat = withFar(new THREE.MeshLambertMaterial({ color: 0xffffff }), far), first = mat.onBeforeCompile; mat.onBeforeCompile = sh => {
      first(sh); Object.assign(sh.uniforms, { uGo: this.go, uTree: this.u, uHeads: this.pics });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aTree, aOwn; attribute vec3 aOff; uniform float uGo[8]; uniform vec4 uTree; varying vec2 vLeaf; varying vec4 vHead; varying vec3 vUp1; varying float vDeep; varying float vDown;`)
        .replace('#include <project_vertex>', `
        // (aTree: its foot, its width; aOwn: its own throw, which head (4: the stem), how far it is to the edge, with whom it goes)
        float t1 = uGo[int(aOwn.w + 0.5)] - aOwn.x * 7.0 - aOwn.z * 0.09, side1 = aTree.x < 0.0 ? -1.0 : 1.0, edge1 = aOwn.z + 1.5, drop1 = 0.0, away1 = 0.0, tilt1 = uTree.w * side1 * 0.5; vec3 foot = aTree.xyz;
        if (t1 > 0.0) { float a1 = 2.4, te = sqrt(2.0 * edge1 / a1); if (t1 < te) away1 = 0.5 * a1 * t1 * t1; else { float tf = t1 - te; away1 = edge1 + a1 * te * tf * 0.7; drop1 = 1.9 * tf * tf; tilt1 += 0.9 * tf; } tilt1 += 0.55 * smoothstep(0.0, 1.6, t1); foot.x += side1 * away1; foot.y -= drop1; }
        float stem1 = step(3.5, aOwn.y) * step(aOwn.y, 4.5), ball1 = step(4.5, aOwn.y); vec3 off = aOff; off.x += sin(uTree.x * (0.7 + aOwn.x) + aOwn.x * 40.0) * 0.045 * off.y * uTree.y; float c1 = cos(tilt1), s1 = sin(tilt1) * side1; off.xy = vec2(off.x * c1 + off.y * s1, off.y * c1 - off.x * s1);
        vec3 mid = (modelMatrix * vec4(foot + (stem1 > 0.5 ? vec3(0.0) : off), 1.0)).xyz, in1 = normalize(mid - cameraPosition), right1 = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), up1 = cross(right1, in1), treeW; float w1 = aTree.w * ${f1(SCALE * 0.5)};
        if (stem1 > 0.5) { vec3 axis = (modelMatrix * vec4(off, 0.0)).xyz; treeW = mid + axis * (position.y * 0.5 + 0.5) + right1 * position.x * w1 * (1.3 - 0.4 * position.y); } else treeW = mid + (right1 * position.x + up1 * position.y) * w1 - in1 * w1 * 0.55;
        if (foot.y < uTree.z - 5.0) treeW = cameraPosition - vec3(0.0, 0.0, 1e5) * 0.0 + vec3(0.0, -1e5, 0.0);
        vLeaf = position.xy; vHead = vec4(ball1 > 0.5 ? floor(aOwn.x * 3.99) : aOwn.y, aOwn.x < 0.5 ? 1.0 : -1.0, fract(aOwn.x * 17.3), stem1 + 2.0 * ball1); vUp1 = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; vDeep = clamp(off.y / 9.0, 0.0, 1.0); vDown = ball1 > 0.5 ? 1.0 : smoothstep(0.42, 0.66, -in1.y);
        vec4 mvPosition = viewMatrix * vec4(treeW, 1.0); gl_Position = projectionMatrix * mvPosition;`).replace('vFarWorld = (modelMatrix * farPos).xyz;', 'vFarWorld = treeW;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uHeads; varying vec2 vLeaf; varying vec4 vHead; varying vec3 vUp1; varying float vDeep; varying float vDown; vec3 leafN = vec3(0.0, 0.0, 1.0);')
        .replace('#include <color_fragment>', `
        if (vHead.w > 0.5 && vHead.w < 1.5) { diffuseColor.rgb = vec3(0.30, 0.27, 0.215) * (0.5 + 0.5 * vHead.z); leafN = normalize(vec3(vLeaf.x, 0.2, 0.7)); }
        else { float u3 = (vHead.x + 0.5 + vLeaf.x * 0.494 * vHead.y) / 4.0; vec4 t = texture2D(uHeads, vec2(u3, (vLeaf.y * 0.494 + 0.5) / 4.0)); if (vDown > 0.0) t = mix(t, texture2D(uHeads, vec2(u3, (vLeaf.y * 0.494 + 1.5) / 4.0)), vDown); if (t.a < 0.36) discard;          // (the delta's own sheet: four trees from the side, the same four from above under them)
          vec2 n2 = (t.rg - 0.498) * 2.0; n2.x *= vHead.y; leafN = normalize(vec3(n2, sqrt(max(1.0 - dot(n2, n2), 0.0))) + vUp1 * 0.45);
          diffuseColor.rgb = vec3(0.046, 0.083, 0.022) * mix(vec3(0.72, 0.84, 0.86), vec3(1.42, 1.18, 0.88), vHead.z) * (0.22 + 1.25 * t.b) * (0.62 + 0.38 * smoothstep(-0.9, 0.5, vLeaf.y)); if (vHead.z > 0.985) diffuseColor.rgb *= vec3(1.8, 1.15, 1.0); if (vHead.w > 1.5) diffuseColor.rgb = vec3(0.105, 0.066, 0.036) * (0.4 + 1.2 * t.b); }`)
        .replace('#include <normal_fragment_maps>', 'normal = leafN;');
    }; { const w = mat.onBeforeCompile; mat.onBeforeCompile = sh => { w(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * uHaze * 0.9;'); }; } mat.customProgramCacheKey = () => 'far-ferry-forest'; mat.side = THREE.DoubleSide;
    this.mesh = new THREE.Mesh(g, mat);
  }
  // the four heads the country's own trees have, drawn again if nobody has them here
  *leaves() { const lent = globalThis.window?.__game?.areas?.up?.T?.heads; if (lent) { this.pics.value = lent; return; } const N = 128, one = yield* heads(N, 4), d = new Uint8Array(one.length * 4); for (let k = 0; k < 4; k++) d.set(one, k * one.length); const t = new THREE.DataTexture(d, N * 4, N * 4, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; this.pics.value = t; }
}

// ---- the water: sheets of it that run off him, white water all round where he meets the river, a bow wave, what the wheels throw out, and the wide broken road behind him
class Waters {
  constructor(far) {
    const P = [], O = [], I = [], add = (rows, cols, fn) => { const b = P.length / 3; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const [p, o] = fn(i / rows, j / cols); P.push(...p); O.push(...o); } for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = b + i * (cols + 1) + j; I.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1); } };
    // (aRun: which, how far along him, down or out from him (0 to 1), how far it stands off at the foot)
    for (const s of [1, -1]) { const cuts = [-203, -97, -47, 29, 79, 201]; for (let c = 0; c < 5; c++) { const a = cuts[c], b = cuts[c + 1], front = c === 1 || c === 3; add(front ? 6 : 16, 4, (u, v) => { const z = a + (b - a) * u, w = front ? FRONT.x + 1.6 : wideAt(z) * 0.985 + 1.6, top = front ? FRONT.eaves : deckAt(z) + 0.3; return [[s * w, top, z], [front ? 1 : 0, z, v, s * (front ? 2 : 3.4)]]; }); } }
    const ring = [], N = 72; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, z = -Math.cos(a) * 205, s = Math.sin(a) >= 0 ? 1 : -1; ring.push([s * (Math.abs(z) > 204.9 ? 0 : wideAt(z)) , z]); }
    add(N, 3, (u, v) => { const i = Math.round(u * N), [x, z] = ring[i], [xa, za] = ring[Math.max(0, i - 1)], [xb, zb] = ring[Math.min(N, i + 1)], l = Math.hypot(xb - xa, zb - za) || 1, nx = -(zb - za) / l * -1, nz = (xb - xa) / l * -1, q = v * (15 + 14 * clamp((-z - 60) / 140)); return [[x - (x ? Math.sign(x) * 2 : 0) + nx * q, 0, z + nz * q], [2, u * 260, v, 0]]; });
    for (const [z, s] of HOUSES) add(8, 4, (u, v) => { const q = v * 2 - 1; return [[s * (FRONT.x - 3 + 92 * u), 0, z + q * (12 + 20 * u)], [4, u, q, 0]]; });
    add(22, 8, (u, v) => { const z = 170 + 520 * u, w = 58 + 150 * u; return [[(v * 2 - 1) * w, 0, z], [3, z, v, u]]; });
    const g = this.g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aRun', new THREE.BufferAttribute(new Float32Array(O), 4)); g.setIndex(I);
    this.u = { value: new THREE.Vector4(0, 0, 0, 0) }; this.v = { value: new THREE.Vector4(0, 0, 0, 1) }; this.w = { value: 0 };          // uUnder: his fires seen through the water before he is out of it          // uPour: the clock, how much runs off him, how much lower he lies than when he is up (his own units), how fast he goes (0 to 1); uChurn: how far the wheels turn in the open, how hot, broken water round him, his lamps
    const mat = withFar(new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }), far), first = mat.onBeforeCompile; mat.onBeforeCompile = sh => {
      first(sh); Object.assign(sh.uniforms, { uPour: this.u, uChurn: this.v, uUnder: this.w, uGrit: far?.uGrit ?? { value: null } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRun; uniform vec4 uPour, uChurn; varying vec4 vRun; varying float vHigh;').replace('#include <begin_vertex>', `vec3 transformed = position; vRun = aRun; vHigh = position.y;
        if (aRun.x < 1.5) { float v = aRun.z, top6 = position.y + uPour.z, fall = max(top6, 0.0); transformed.y = top6 - fall * v; transformed.x += aRun.w * sqrt(v) * min(1.0, fall / 20.0); vHigh = fall; } else { float near6 = length((modelMatrix * vec4(position.x, 0.0, position.z, 1.0)).xyz - cameraPosition); transformed.y = clamp(near6 * 0.0011, 0.12, 2.6) * 0.4 + (aRun.x < 2.5 ? 1.4 * (1.0 - aRun.z) * uChurn.z * smoothstep(-110.0, -200.0, position.z) : 0.0); }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uPour, uChurn; uniform float uUnder; uniform sampler2D uGrit; varying vec4 vRun; varying float vHigh; float warm6 = 0.0;')
        .replace('#include <color_fragment>', `
        float t6 = uPour.x, a6 = 0.0, v6 = vRun.z, shade6 = 1.0; vec2 at6 = vFarWorld.xz;
        if (vRun.x < 1.5) { float y6 = v6 * vHigh, big = texture2D(uGrit, vec2(vRun.y * 0.021, y6 * 0.0035 - t6 * 0.11)).r, thin = texture2D(uGrit, vec2(vRun.y * 0.17, y6 * 0.011 - t6 * 0.43)).g, fine6 = texture2D(uGrit, vec2(vRun.y * 0.61, y6 * 0.045 - t6 * 0.9)).r;
          float much = uPour.y, where6 = (big * 0.62 + thin * 0.50 + 0.14 * fine6 - 0.63) * 5.0 + 0.5 - 0.10 * v6; a6 = smoothstep(1.04 - 0.50 * much, 1.42 - 0.50 * much, where6) * smoothstep(0.0, 0.05, much) * (0.45 + 0.55 * smoothstep(0.35, 0.65, fine6)); a6 *= smoothstep(0.0, 2.0, vHigh); warm6 = smoothstep(30.0, 14.0, abs(y6 - 12.0) + 14.0) * a6; shade6 = 0.75 + 0.5 * fine6; }
        else if (vRun.x < 2.5) { float n6 = texture2D(uGrit, at6 * 0.0061 + t6 * vec2(0.011, 0.007)).r * 0.6 + texture2D(uGrit, at6 * 0.027 - t6 * vec2(0.021, 0.013)).g * 0.6; n6 = (n6 - 0.6) * 4.5 + 0.5; a6 = smoothstep(0.62 + 0.75 * v6, 1.0 + 0.6 * v6, n6 + 0.55 * uChurn.z) * smoothstep(1.0, 0.7, v6) * min(1.0, 1.3 * uChurn.z) * 0.9; shade6 = 0.6 + 0.5 * n6; warm6 = 0.5 * a6 * (1.0 - v6); if (uUnder > 0.01) { float u7 = uUnder * smoothstep(0.03, 0.14, (cameraPosition.y - vFarWorld.y) / length(vFarWorld - cameraPosition)) * pow(1.0 - v6, 1.5) * (0.35 + 0.65 * clamp(n6, 0.0, 1.0)); warm6 += 3.4 * u7; a6 = max(a6, 0.6 * u7); } }
        else if (vRun.x > 3.5) { float n6 = texture2D(uGrit, at6 * vec2(0.031, 0.027) + t6 * vec2(0.031, -0.024)).r * 0.55 + texture2D(uGrit, at6 * 0.11 - t6 * vec2(0.05, 0.04)).g * 0.5; n6 = clamp((n6 - 0.52) * 5.0 + 0.5, 0.0, 1.0); float g6 = uChurn.x * uChurn.w * pow(1.0 - vRun.y, 1.6) * (1.0 - vRun.z * vRun.z); a6 = 0.75 * g6 * n6; warm6 = 9.0 * g6 * n6 * (0.4 + 0.6 * n6); shade6 = 0.1; }
        else { float x6 = abs(v6 * 2.0 - 1.0), n6 = texture2D(uGrit, at6 * 0.0047 + 0.3).r * 0.6 + texture2D(uGrit, at6 * 0.019 + t6 * vec2(0.006, -0.009)).g * 0.6, u6 = vRun.w; n6 = (n6 - 0.6) * 3.6 + 0.5; a6 = smoothstep(0.62 + 0.45 * u6, 1.05 + 0.42 * u6, n6 + 0.25 * smoothstep(0.55, 0.95, x6) + 0.22 * exp(-x6 * x6 * 9.0)) * smoothstep(1.0, 0.9, x6) * smoothstep(1.0, 0.6, u6) * smoothstep(0.0, 0.04, u6) * uPour.w; shade6 = 0.65 + 0.5 * n6; }
        if (a6 < 0.01) discard; diffuseColor = vec4(vec3(0.60, 0.585, 0.53) * shade6, clamp(a6, 0.0, 0.93));`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.36, 0.09) * warm6 * 0.16 * uChurn.w;').replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);');
    }; { const w = mat.onBeforeCompile; mat.onBeforeCompile = sh => { w(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * uHaze * 0.35;'); }; } mat.customProgramCacheKey = () => 'far-ferry-water'; mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2; this.mesh = new THREE.Mesh(g, mat); this.mesh.renderOrder = 2;
  }
}

// ---- the wall of water he throws: a bow of it that goes out over river and forest. put(x, water, z, which way (radians), how far out, how high, 0 to 1 how much of it there is)
export class Flood {
  constructor(far) {
    const cols = 60, rows = 9, P = [], I = []; for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) P.push(i / cols * 2 - 1, j / rows, 0); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j; I.push(a, a + 1, a + rows + 1, a + 1, a + rows + 2, a + rows + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
    this.a = { value: new THREE.Vector4() }; this.b = { value: new THREE.Vector4() };          // uWall: where he stands (x, the water, z), which way; uSurge: how far out, how high, how much, the clock
    const mat = withFar(new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: true, side: THREE.DoubleSide }), far), first = mat.onBeforeCompile; mat.onBeforeCompile = sh => {
      first(sh); Object.assign(sh.uniforms, { uWall: this.a, uSurge: this.b, uGrit: far?.uGrit ?? { value: null } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uWall, uSurge; uniform sampler2D uGrit; varying vec3 vWall; varying vec3 vOut;')
        .replace('#include <project_vertex>', `
        float a7 = position.x * 1.15, v7 = position.y, h7 = uWall.w + a7, r7 = uSurge.x, n7 = textureLod(uGrit, vec2(a7 * r7 * 0.0011, uSurge.w * 0.02), 0.0).r, m7 = textureLod(uGrit, vec2(a7 * r7 * 0.0052 + 0.4, uSurge.w * 0.05), 0.0).g;
        float high7 = uSurge.y * (0.55 + 0.75 * n7 + 0.25 * m7) * (1.0 - pow(abs(position.x), 5.0)) * uSurge.z, prof = v7 < 0.72 ? sin(v7 / 0.72 * 1.5708) : 1.0 - 0.16 * (v7 - 0.72) / 0.28, run = -1.5 * uSurge.y * pow(1.0 - min(v7 / 0.72, 1.0), 2.0) + 0.34 * uSurge.y * smoothstep(0.5, 1.0, v7);          // (a long back, a steep face, its crest thrown forward)
        vec3 out7 = vec3(-sin(h7), 0.0, -cos(h7)); vec3 treeW = vec3(uWall.x, uWall.y - 2.0, uWall.z) + out7 * (r7 + run) + vec3(0.0, high7 * prof, 0.0); vWall = vec3(a7 * r7, v7, high7); vOut = out7; vec4 mvPosition = viewMatrix * vec4(treeW, 1.0); gl_Position = projectionMatrix * mvPosition;`).replace('vFarWorld = (modelMatrix * farPos).xyz;', 'vFarWorld = treeW;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uSurge; uniform sampler2D uGrit; varying vec3 vWall; varying vec3 vOut; float foam7 = 0.0;')
        .replace('#include <color_fragment>', `
        { float t7 = uSurge.w, y7 = vWall.y; vec4 p7 = texture2D(uGrit, vec2(vWall.x * 0.0042, y7 * 0.34 - t7 * 0.16)), q7 = texture2D(uGrit, vec2(vWall.x * 0.017, y7 * 0.9 - t7 * 0.42)), s7 = texture2D(uGrit, vec2(vWall.x * 0.055, y7 * 2.6 - t7 * 1.1));
          foam7 = clamp(smoothstep(0.55, 0.98, y7 + (p7.r - 0.5) * 0.9 + (q7.g - 0.5) * 0.5) + 0.8 * smoothstep(0.60, 0.80, q7.r * 0.6 + s7.g * 0.4) * smoothstep(0.1, 0.5, y7), 0.0, 1.0); float run7 = smoothstep(0.50, 0.78, texture2D(uGrit, vec2(vWall.x * 0.019 + 0.3 * p7.b, y7 * 0.62 - t7 * 0.46)).g * 0.6 + q7.b * 0.4) * smoothstep(0.10, 0.60, y7); foam7 = max(foam7, max(0.42 * run7, smoothstep(0.10, 0.0, y7 + (s7.g - 0.5) * 0.10) * 0.45));
          vec3 brown = vec3(0.120, 0.098, 0.062) * (0.35 + 1.2 * p7.g) * (1.0 - 0.55 * smoothstep(0.30, 0.72, y7)); diffuseColor.rgb = mix(brown, vec3(0.66, 0.645, 0.60) * (0.72 + 0.5 * s7.r), foam7);
          float ragged = smoothstep(1.02, 0.80, y7 + (q7.g - 0.5) * 0.55 + (s7.r - 0.5) * 0.35); diffuseColor.a = ragged * smoothstep(0.02, 0.25, uSurge.z); if (diffuseColor.a < 0.02) discard; }`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(vec3(0.0, 0.55 + 0.6 * vWall.y, 0.0) + vOut * 0.7), 0.0)).xyz);');
    }; { const w = mat.onBeforeCompile; mat.onBeforeCompile = sh => { w(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * uHaze * 0.9; { float near7 = exp(-uSurge.x / 1500.0) * smoothstep(0.25, 0.95, vWall.y); reflectedLight.indirectDiffuse += vec3(1.0, 0.42, 0.14) * near7 * (0.04 + 0.20 * foam7); }'); }; } mat.customProgramCacheKey = () => 'far-ferry-flood'; this.mesh = new THREE.Mesh(g, mat); this.mesh.renderOrder = 3; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.matrixAutoUpdate = false;
  }
  put(x, y, z, way, out, high, much, now) { this.mesh.visible = much > 0.01; this.a.value.set(x, y, z, way); this.b.value.set(out, high, much, now % 1000); }
}

// ---- the birds that lived on him: three hundred white ones that go up all at once and draw off over the forest
class Birds {
  constructor(far) {
    const N = 300, g = new THREE.InstancedBufferGeometry(), A = new Float32Array(N * 4), B = new Float32Array(N * 4), T = forest(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(0, 0, -0.5, 0, 0, 0.4, -1, 0, 0.1, 0, 0, 0.4, 0, 0, -0.5, 1, 0, 0.1), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(18).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    for (let i = 0; i < N; i++) { const t = T[(i * 37) % T.length], r = k => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5; return s - Math.floor(s); }; A.set([t[0], t[1] + 6, t[2], r(1) * 2.4], i * 4); B.set([r(2) * 6.283, 0.7 + 0.6 * r(3), r(4), r(5)], i * 4); } g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aHow', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = N;
    this.u = { value: new THREE.Vector4(-1, 0, 0, 0) }; const mat = withFar(new THREE.MeshLambertMaterial({ color: new THREE.Color(1.0, 1.0, 0.94), side: THREE.DoubleSide }), far), first = mat.onBeforeCompile; mat.onBeforeCompile = sh => {
      first(sh); sh.uniforms.uBird = this.u; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFrom, aHow; uniform vec4 uBird;')          // (uBird: seconds since they went up)
        .replace('#include <project_vertex>', `float t8 = uBird.x - aFrom.w; vec3 at8 = (modelMatrix * vec4(aFrom.xyz, 1.0)).xyz; float up8 = 1.0 - exp(-max(t8, 0.0) * 0.45), a8 = aHow.x + 0.35 * sin(t8 * 0.6 + aHow.w * 9.0), s8 = 24.0 * aHow.y * max(t8 - 0.3, 0.0) * smoothstep(0.0, 3.0, t8); vec3 go8 = vec3(cos(a8), 0.0, sin(a8));
          at8 += go8 * s8 + vec3(0.0, up8 * (70.0 + 130.0 * aHow.z) + 6.0 * sin(t8 * 1.3 + aHow.w * 20.0), 0.0); float flap = sin(t8 * (9.0 + 5.0 * aHow.w) + aHow.z * 30.0), span8 = max(4.2, length(at8 - cameraPosition) * 0.0034); vec3 side8 = vec3(-go8.z, 0.0, go8.x);
          vec3 treeW = at8 + (side8 * position.x * (1.0 - 0.25 * abs(flap)) + go8 * -position.z * 0.8 + vec3(0.0, abs(position.x) * flap * 0.7, 0.0)) * span8; if (t8 < 0.0 || t8 > 26.0 || length(at8 - cameraPosition) < 110.0) treeW = vec3(0.0, -1e5, 0.0); vec4 mvPosition = viewMatrix * vec4(treeW, 1.0); gl_Position = projectionMatrix * mvPosition;`).replace('vFarWorld = (modelMatrix * farPos).xyz;', 'vFarWorld = treeW;');
    }; { const w = mat.onBeforeCompile; mat.onBeforeCompile = sh => { w(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * uHaze * 1.6;'); }; } mat.customProgramCacheKey = () => 'far-ferry-birds'; this.mesh = new THREE.Mesh(g, mat);
  }
}

export class FerrymanMeshes {
  constructor(far, many) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 }; this.state = { value: new THREE.Vector4(300, 1, 1, 33) }; this.lampOn = { value: 0 }; this.mat = paint(far, this.life, this.lights, this.state, this.lampOn);
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const own = m => { m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; }, one = () => own(new THREE.Mesh(speck, this.mat));
    this.hull = one(); this.simple = one(); this.man = one(); this.lamp = one(); for (const k in PIECES) { this[k] = many(speck, PIECES[k]); this[k].material = this.mat; } this.pieces = Object.keys(PIECES).map(k => this[k]);
    this.forest = new Forest(far); this.waters = new Waters(far); this.birds = new Birds(far); this.flood = new Flood(far); for (const o of [this.forest, this.waters, this.birds]) own(o.mesh);
    this.all = [this.hull, this.simple, this.man, this.lamp, ...this.pieces, this.forest.mesh, this.waters.mesh, this.birds.mesh, this.flood.mesh]; this.built = false; this.manAt = new THREE.Matrix4(); this.lampAt = new THREE.Matrix4();
  }
  *ahead() {
    if (this.built) return; this.hull.geometry = yield* ferrymanSteps(); yield; this.simple.geometry = yield* ferrymanSteps(true); yield; for (const k in PIECES) { this[k].geometry = buildFerryPiece(k); yield; } this.man.geometry = yield* stoneManSteps(); yield; this.lamp.geometry = buildFerryPiece('lamp'); yield* this.forest.leaves(); this.built = true;
  }
  build() { for (const _ of this.ahead()) void _; }
  hide() { for (const m of this.all) { m.visible = false; if (m.isInstancedMesh) m.count = 0; } }
  _put(mesh, body, m, shade) { _n.multiplyMatrices(body, m); const i = mesh.count++, c = mesh.instanceColor.array; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = shade; mesh.setMatrixAt(i, _n); }
  // where he is: lying in the pit (up 0) to standing (1)
  stood(up, out) { const k = ease(clamp(up)), y = STAND[1] - 27 * (1 - k); return out.compose(_p.set(STAND[0], y, STAND[2]), _q.setFromEuler(_e.set((1 - k) * Math.PI / 2, 0, 0)), _s.set(MAN, MAN, MAN)); }
  // state: { near, aim, doors: [0..1 of each house], wheels: [angle], pipes: 0..1, lids: 0..1, up: 0..1 (the stone man), man: his own place in the world if he stands by himself, swing: [x, z] of the lamp, cranes: [[reach, turn, lift, down], ...], leafy: is any of the forest left, birds }
  draw(halves, st) {
    const L = this.life.value, body = halves[0], lit = p => { const l = L[p.tag]; return l > 0.5 ? 1 + (l - 1) * 1.6 : 0; }; this.hull.visible = st.near; this.simple.visible = !st.near; (st.near ? this.hull : this.simple).matrixWorld.copy(body); for (const m of this.pieces) m.count = 0;
    for (let i = 0; i < HOUSES.length; i++) { const [z, s] = HOUSES[i], d = st.doors[i], alive = lit(ENGINES[i]); for (const q of [1, -1]) { _q.setFromEuler(_e.set(0, (q > 0 ? 0 : Math.PI) + q * s * ease(d) * 1.9, alive ? 0 : q * s * 0.05)); this._put(this.leaf, body, _m.compose(_p.set(s * (FRONT.x - 6), alive ? 0 : q > 0 ? -1.4 : 0, z - q * FRONT.door), _q, _one), alive ? Math.min(alive, 1.6) : 0.3); } if ((st.near || d > 0.05) && !(st.up > 0)) this._put(this.wheel, body, _m.compose(_p.set(s * 50, FRONT.axle, z), _q.setFromEuler(_e.set(st.wheels[i], 0, 0)), _one), alive ? 1 : 0.35); }
    for (let i = 0; i < PIPES.length; i++) { const [x, z, h, r] = PIPES[i], k = ease(clamp(st.pipes * 1.9 - (i >> 1) * 0.11)); if (k <= 0.001) continue; this._put(this.pipe, body, _m.compose(_p.set(x, DECK + 2, z), _q.setFromEuler(_e.set((1 - k) * 1.5, 0, 0)), _s.set(r, h, r)), 1); }
    for (const s of [1, -1]) this._put(this.lid, body, _m.compose(_p.set(-s * (PIT.half + 0.6), DECK + 3.4, (PIT.z0 + PIT.z1) / 2), _q.setFromEuler(_e.set(0, s > 0 ? 0 : Math.PI, ease(clamp(st.lids)) * 2.1)), _one), 1);
    for (let i = 0; i < TURRETS.length; i++) { const p = TURRETS[i], s = lit(p), [h, v] = st.aim[i], y = p.at[1] - 9 * (1 - ease(clamp(st.guns[i]))); this._put(this.house, body, _m.compose(_p.set(p.at[0], y, p.at[2]), _q.setFromEuler(_e.set(0, h, s ? 0 : 0.12)), s ? _one : _flat), s || 0.14); this._put(this.barrels, body, _m.compose(_p.set(p.at[0], y + (s ? 1.2 : -1.2), p.at[2]), _q.setFromEuler(_e.set(s ? Math.min(v, 0.95) : -0.14, h, 0)), _one), s || 0.14); }
    for (let i = 0; i < CRANES.length; i++) { const p = CRANES[i], c = st.cranes[i], s = lit(p); if (c[0] <= 0.002) continue; _m.compose(_p.fromArray(p.at), _q.setFromEuler(_e.set(c[2], c[1], 0)), _one); this._put(this.arm, body, _m, s || 0.25); _m.multiply(_hinge.compose(_p.set(0, 0, -40), _q.setFromEuler(_e.set(c[3], 0, 0)), _one)); this._put(this.shin, body, _m, s || 0.25); }
    for (const m of this.pieces) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
    // the stone man, and the lamp that hangs from his hand and swings
    const seen = st.up > 0.001; this.man.visible = this.lamp.visible = seen; if (seen) { if (st.man) this.manAt.copy(st.man); else this.manAt.multiplyMatrices(body, this.stood(st.up, _m)); this.man.matrixWorld.copy(this.manAt); _p.set((LAMP[0] - STAND[0]) / MAN, (LAMP[1] - STAND[1]) / MAN + CHAIN, (LAMP[2] - STAND[2]) / MAN); const lie = (1 - ease(clamp(st.up))) * -Math.PI / 2; this.lampAt.multiplyMatrices(this.manAt, _m.compose(_p, _q.setFromEuler(_e.set(lie + st.swing[0], 0, st.swing[1])), _one)); this.lamp.matrixWorld.copy(this.lampAt); if (st.dead) this.lamp.visible = false; }
    this.forest.mesh.visible = !!st.leafy; if (st.leafy) this.forest.mesh.matrixWorld.copy(body); this.waters.mesh.visible = st.water !== false; this.waters.mesh.matrixWorld.copy(st.level ?? body); this.birds.mesh.visible = this.birds.u.value.x >= 0 && this.birds.u.value.x < 28; if (this.birds.mesh.visible) this.birds.mesh.matrixWorld.copy(st.birds ?? body);
  }
}
const _hinge = new THREE.Matrix4();
void CORE;
