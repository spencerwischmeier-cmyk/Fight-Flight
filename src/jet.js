// The jet: paint, materials, afterburners, wingtip trails, and how cloud and sunlight fall on it.
import * as THREE from 'three';
import { Pass } from './textures.js';
import { CLOUD_FIELD } from './shaders.js';
import { EYE } from './jet-shape.js';
import { Cockpit } from './cockpit.js';
import { buildAircraft } from './aircraft/index.js';
import { emit } from './game.js';
import { SHEET, paintJet, paintCanopy, paintNozzle } from './jet-paint.js';
import { mountAircraft, Inputs, poseMovers } from './jet-mount.js';

// The aircraft drawn first, whose plain grey sheet the enemy jets borrow. Nothing below knows any other aircraft
// by name: every one is drawn from what buildAircraft(id) gives (src/aircraft/index.js, docs/AIRCRAFT.md).
const FIRST = buildAircraft().id;

// ---------------------------------------------------------------- cloud and sunlight on the jet
const VEIL_PARS = /* glsl */`
varying vec3 vVeilWorld;
uniform sampler2D uCloudTex, uProbe;
uniform vec2 uVeilRes;
float remap(float x, float a, float b, float c, float d) { return c + (x - a) / (b - a) * (d - c); }
` + CLOUD_FIELD;
const VEIL_LIGHT = /* glsl */`
{ // a cloud between the jet and the sun dims the direct light
  float sunVis = texture2D(uProbe, vec2(0.5)).r;
  reflectedLight.directDiffuse *= sunVis; reflectedLight.directSpecular *= sunVis;
}`;
const VEIL_MAIN = /* glsl */`
{ // mist between the camera and this bit of the jet
  vec3 toFrag = vVeilWorld - cameraPosition;
  float jv = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float od = 0.0;
  for (int i = 0; i < 3; i++) {
    vec3 q = cameraPosition + toFrag * ((float(i) + jv) / 3.0);
    vec4 w = weatherAt(q.xz);
    if (w.r > 0.004) od += cloudDensity(q, w, 0.0, true);
  }
  if (od > 0.0) {
    float tv = exp(-od / 3.0 * length(toFrag) * SIGMA);
    vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes);
    gl_FragColor.rgb = mix(cl.rgb / max(1.0 - cl.a, 0.25), gl_FragColor.rgb, tv);
  }
}`;

function withVeil(mat, shared) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, shared);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVeilWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvVeilWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + VEIL_PARS)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + VEIL_LIGHT)
      .replace('#include <dithering_fragment>', VEIL_MAIN + '\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = () => 'veil-' + mat.type;
  return mat;
}

const PROBE_FRAG = /* glsl */`
precision highp float;
precision highp sampler2D;
precision highp sampler3D;
#define saturate(x) clamp(x, 0.0, 1.0)
in vec2 vUv;
out vec4 fragColor;
uniform vec3 uSunDir, uCamPos, uJetPos;
float remap(float x, float a, float b, float c, float d) { return c + (x - a) / (b - a) * (d - c); }
` + CLOUD_FIELD + /* glsl */`
void main() {
  // how much sun reaches the jet, and how thick the air is at the camera
  float od = 0.0, s = 40.0, t = 0.0;
  for (int i = 0; i < 9; i++) {
    vec3 q = uJetPos + uSunDir * (t + s * 0.5);
    vec4 w = weatherAt(q.xz);
    if (w.r > 0.004) od += cloudDensity(q, w, 1.0, false) * s;
    t += s; s *= 1.6;
  }
  vec4 wc = weatherAt(uCamPos.xz);
  float dc = wc.r > 0.004 ? cloudDensity(uCamPos, wc, 0.0, true) : 0.0;
  fragColor = vec4(exp(-od * SIGMA * 0.5), saturate(dc * 4.0), 0.0, 1.0);
}`;

// The sky as the jet's paint and canopy see it, for reflections.
function makeEnvironment(renderer, atmo) {
  const scene = new THREE.Scene();
  const a = atmo.ambSky, e = atmo.sunIrradiance(2.6);
  const sea = new THREE.Vector3(0.010 * (a[0] * 2.6 + e[0] * 0.14), 0.060 * (a[1] * 2.6 + e[1] * 0.14), 0.085 * (a[2] * 2.6 + e[2] * 0.14));
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uSkyLut: { value: atmo.texture }, uSunAz: { value: atmo.sunAz }, uSea: { value: sea } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D uSkyLut; uniform vec2 uSunAz; uniform vec3 uSea; varying vec3 vDir;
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
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), mat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0, 0.1, 200);
  pmrem.dispose(); mat.dispose();
  return rt.texture;
}

// ---------------------------------------------------------------- afterburner flame
function makeFlame() {
  const geo = new THREE.CylinderGeometry(0.14, 0.44, 1, 20, 10, true);
  geo.rotateX(Math.PI / 2); geo.translate(0, 0, 0.5);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 }, uLength: { value: 1 } },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uPower, uLength; varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        float along = vUv.y;                  // 0 at the nozzle, 1 at the tip of the flame
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float body = pow(facing, 1.7) * pow(1.0 - along, 2.1);
        float rings = 0.42 + 0.58 * pow(abs(sin(along * uLength * 3.2 + 0.6)), 3.0) * (1.0 - along);
        float flick = 0.88 + 0.12 * sin(uTime * 83.0 + along * 31.0) * sin(uTime * 47.0);
        vec3 col = mix(vec3(0.55, 0.72, 1.0), vec3(1.0, 0.36, 0.07), smoothstep(0.0, 0.42, along));
        gl_FragColor = vec4(col * body * rings * flick * uPower, 1.0);
      }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geo, mat);
}

// ---------------------------------------------------------------- vapour trails off the wingtips
class Trail {
  constructor(n = 56) {
    this.n = n;
    this.pts = new Float32Array(n * 3); this.str = new Float32Array(n); this.count = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3); this.misc = new Float32Array(n * 2 * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aMisc', new THREE.BufferAttribute(this.misc, 2).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setIndex(idx);
    this.material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: 'attribute vec2 aMisc; varying vec2 vMisc; void main() { vMisc = aMisc; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uColor; varying vec2 vMisc; void main() { float soft = sin(3.14159 * vMisc.x); gl_FragColor = vec4(uColor, vMisc.y * soft * soft); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false;
    this._t = new THREE.Vector3(); this._s = new THREE.Vector3(); this._c = new THREE.Vector3();
  }
  push(p, strength) {
    this.pts.copyWithin(3, 0, (this.n - 1) * 3); this.str.copyWithin(1, 0, this.n - 1);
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
      const l = this._s.length() || 1, age = i / (n - 1), w = (0.08 + 1.5 * age) / l;
      const o = i * 6;
      this.pos[o] = px + this._s.x * w; this.pos[o + 1] = py + this._s.y * w; this.pos[o + 2] = pz + this._s.z * w;
      this.pos[o + 3] = px - this._s.x * w; this.pos[o + 4] = py - this._s.y * w; this.pos[o + 5] = pz - this._s.z * w;
      const alpha = i < this.count ? this.str[j] * Math.pow(1 - age, 2.2) * Math.min(1, i / 2) : 0;
      this.misc[i * 4] = 0; this.misc[i * 4 + 1] = alpha; this.misc[i * 4 + 2] = 1; this.misc[i * 4 + 3] = alpha;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.aMisc.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- the jet itself
export class Jet {
  constructor(renderer, world, atmo) {
    this.atmo = atmo;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const model = buildAircraft(FIRST);
    // The plain grey sheet. The enemy jets borrow it (combat.js), so it stays as it is whatever the player
    // chooses: setPaint() below gives the player's jet a colour sheet of its own.
    const paint = paintJet(renderer, {}, null, model.paint);
    this.paint = paint;
    this.renderer = renderer;
    this.paintId = 'grey'; this.ownSheet = null; this.ownMap = null;
    this.scene = new THREE.Scene();
    this.scene.environment = makeEnvironment(renderer, atmo);
    this.scene.environmentIntensity = 2.6;      // a little fill light, so the jet reads against a bright sky
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.probeRT = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.probeRT.texture.minFilter = this.probeRT.texture.magFilter = THREE.NearestFilter;
    this.probe = new Pass(PROBE_FRAG, { uSunDir: world.shared.uSunDir, uCamPos: world.shared.uCamPos, uJetPos: { value: new THREE.Vector3() }, ...world.field });
    this.shared = { uCloudTex: { value: null }, uProbe: { value: this.probeRT.texture }, uVeilRes: { value: new THREE.Vector2(1, 1) }, ...world.field };
    // for everything further away than the player's own jet: enemies, missiles, smoke
    this.far = {
      uCloudTex: this.shared.uCloudTex, uVeilRes: this.shared.uVeilRes, uCloudDist: { value: null },
      uHaze: { value: new THREE.Vector3() }, uSmoke: { value: new THREE.Vector3(1, 1, 1) },
    };

    const veil = m => withVeil(m, this.shared);
    const skin = veil(new THREE.MeshStandardMaterial({
      map: paint.map, roughnessMap: paint.orm, metalnessMap: paint.orm, bumpMap: paint.bump, bumpScale: 0.8,
      roughness: 1, metalness: 1, envMapIntensity: 1.0,
    }));
    skin.alphaTest = 0.5;                       // cuts the unpainted cockpit opening out of the skin (see paintJet)
    this.skin = skin;
    const glass = veil(new THREE.MeshStandardMaterial({ map: paintCanopy(), color: 0xb98a3a, metalness: 1, roughness: 0.08, envMapIntensity: 0.75 }));
    const bore = veil(new THREE.MeshStandardMaterial({ color: 0x1b1614, metalness: 0.2, roughness: 0.9, envMapIntensity: 0.08 }));
    const pipe = veil(new THREE.MeshStandardMaterial({ map: paintNozzle(), color: 0xffffff, metalness: 0.85, roughness: 0.42, side: THREE.DoubleSide }));
    const dark = veil(new THREE.MeshBasicMaterial({ color: 0x040405 }));
    // under the glass: the canopy's frame, the seat, and a pilot in a flying suit and a pale helmet
    const frame = veil(new THREE.MeshStandardMaterial({ color: 0x23262a, metalness: 0.6, roughness: 0.5 }));
    const seat = veil(new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.1, roughness: 0.85 }));
    const pilot = veil(new THREE.MeshStandardMaterial({ color: 0x8d9189, metalness: 0.0, roughness: 0.62 }));
    // formation-light strips: pale and dull by day, glowing when the sky is dark (see render)
    const lights = veil(new THREE.MeshStandardMaterial({ color: 0xb9c29a, metalness: 0, roughness: 0.6, emissive: 0xc8ff9a, emissiveIntensity: 0 }));
    this.glow = new THREE.MeshBasicMaterial({ color: 0x000000 });
    // every kind of surface a model can name (anything else is drawn like skin)
    this.mats = { skin, dark, canopy: glass, nozzles: pipe, bores: bore, frame, pilot, seat, lights };

    // what the pilot sees around them, shown only in the cockpit view. It was built round the first jet's seat:
    // on another aircraft it moves with the pilot's eye (see _mount)
    this.cockpit = new Cockpit(veil, model.parts.canopy);
    this.group.add(this.cockpit.group);

    this.flames = [];                           // as many as the aircraft has engines (made when first needed)

    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 4, far: 80 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun, this.sun.target);

    this.trails = [new Trail(), new Trail()];
    for (const t of this.trails) this.scene.add(t.mesh);
    this._v = new THREE.Vector3(); this._f = new THREE.Vector3();
    this.time = 0;
    this.scheme = null;
    this.ownOrm = null; this.ownBump = null;
    this.inputs = new Inputs(); this.pose = {};
    this.eye = new THREE.Vector3();
    this._mount(model);
  }

  // Put an aircraft's pieces on the jet: the fixed parts, the lit backs of the pipes, every mover on its hinge,
  // a flame at each engine. It also says where the trails start and where the pilot's eye is.
  _mount(model) {
    if (this.body) this.group.remove(this.body.group);      // (the geometries are buildAircraft's, kept for next time)
    const body = this.body = mountAircraft(model, this.mats, this.glow);
    this.group.add(body.group);
    this.mesh = { ...body.mesh, discs: body.discs }; this.movers = body.movers;
    this.model = model;
    this.airframe = this.airframeId = model.id;             // (airframeId is the older name: the hangar reads it)
    this.eye.copy(model.anchors.eye);
    const at = model.anchors.flames ?? [];
    while (this.flames.length < at.length) { const f = makeFlame(); this.group.add(f); this.flames.push(f); }
    this.flames.forEach((f, i) => { f.visible = i < at.length; if (f.visible) f.position.copy(at[i]); });
    this.flameWide = model.anchors.flameWide ?? 1;
    this.wingtips = model.anchors.wingtips;
    for (const t of this.trails) t.count = 0;
    this.cockpit.group.position.copy(this.eye).sub(EYE);    // the cockpit's inside goes where this pilot sits
    this.inputs.fresh = true;                               // the moving parts start where they should be, not from zero
  }

  // Change the jet's shape to another airframe (an id from airframes.js; anything unknown gives the first jet).
  // Like setPaint() this is for when the choice changes, never for every frame: it builds the shape the first time
  // it is asked for and paints the sheets again to fit it. The enemy jets are not touched.
  setAirframe(id, scheme = this.scheme) {
    const model = buildAircraft(id);
    if (model.id === this.airframeId) return;
    this._mount(model);
    // the paint has to be laid out again for this shape
    this.paintId = null;
    this.setPaint(scheme ?? { id: 'grey', plain: true });
    emit('airframe', model.id);
  }

  // Put a paint scheme from paint.js on the player's jet. This repaints a 2048 x 2048 sheet, so it is for when
  // the choice changes (the hangar, start-up), never for every frame. The enemy jets are not touched.
  setPaint(scheme) {
    if (!scheme || scheme.id === this.paintId) return;
    this.scheme = scheme;
    const skin = this.skin, other = this.model.id !== FIRST ? this.model : null;      // other: not the first jet, so every sheet is its own
    if (scheme.plain && !other) skin.map = this.paint.map;
    else {
      if (!this.ownSheet) {
        this.ownSheet = document.createElement('canvas');
        this.ownSheet.width = this.ownSheet.height = SHEET;
        this.ownMap = new THREE.CanvasTexture(this.ownSheet);
        this.ownMap.flipY = false; this.ownMap.anisotropy = this.paint.map.anisotropy;
        this.ownMap.colorSpace = THREE.SRGBColorSpace;
      }
      if (other && !this.ownOrm) {
        const sheet = () => {
          const c = document.createElement('canvas'); c.width = c.height = 1024;
          const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = this.paint.map.anisotropy;
          return t;
        };
        this.ownOrm = sheet(); this.ownBump = sheet();
      }
      if (other) {
        paintJet(this.renderer, scheme, this.ownSheet, other.paint, { o: this.ownOrm.image, b: this.ownBump.image });
        this.ownOrm.needsUpdate = this.ownBump.needsUpdate = true;
      } else paintJet(this.renderer, scheme, this.ownSheet, this.model.paint);
      this.ownMap.needsUpdate = true;
      skin.map = this.ownMap;
    }
    // the roughness and bump sheets: the first jet shares the plain grey one's, another jet has its own
    const orm = other ? this.ownOrm : this.paint.orm, bump = other ? this.ownBump : this.paint.bump;
    if (skin.roughnessMap !== orm) { skin.roughnessMap = skin.metalnessMap = orm; skin.bumpMap = bump; }
    this.skin.envMapIntensity = scheme.shine ?? 1.0;      // a matt night scheme, a polished display one
    this.paintId = scheme.id;
  }

  update(dt, flight) {
    this.time += dt;
    this.group.position.copy(flight.pos);
    this.group.quaternion.copy(flight.quat);
    // every moving part follows the pilot and the air: the stick's surfaces at once, the heavy ones slowly
    const input = this.inputs.update(dt, flight);
    poseMovers(this.model, this.movers, input, this.pose);
    const b = flight.boost;
    for (const f of this.flames) {
      if (!f.visible) continue;
      f.scale.set(this.flameWide, this.flameWide, 0.4 + 5.2 * b);
      f.material.uniforms.uTime.value = this.time;
      f.material.uniforms.uPower.value = 0.08 + 6.0 * b * b;
      f.material.uniforms.uLength.value = 0.4 + 5.2 * b;
    }
    this.glow.color.setRGB(1.0 * (0.06 + 14 * b), 0.42 * (0.06 + 14 * b), 0.12 * (0.06 + 14 * b));
    // trails show when the jet is being pulled hard
    const s = Math.min(1, Math.max(0, (flight.turn - 0.3) / 0.5)) * 0.4;
    if (flight.shift.lengthSq() > 0) for (const t of this.trails) t.shift(flight.shift);
    if (dt > 0.0005) {
      for (let i = 0; i < 2; i++) this.trails[i].push(this._v.copy(this.wingtips[i]).applyQuaternion(flight.quat).add(flight.pos), s);
    }
  }

  // The sky has changed (scenery.js, setSky): paint the jets' reflections again from the new one.
  skyChanged() { return (this.scene.environment = makeEnvironment(this.renderer, this.atmo)); }

  // Draws the jet on top of the scenery already in world.hdr. `inside` is the view from the pilot's seat.
  render(renderer, camera, world, visible = true, inside = false) {
    const pos = this.group.position, e = world.sunAtCamera, a = this.atmo.ambSky, hz = this.atmo.ambHorizon;
    this.group.visible = visible;
    this.cockpit.group.visible = inside;
    // from the pilot's seat the pilot and the seat seen from outside are in the way (the cockpit has its own seat)
    if (this.mesh.pilot) this.mesh.pilot.visible = !inside;
    if (this.mesh.seat) this.mesh.seat.visible = !inside;
    // shadows: drawn tight round the cockpit from the pilot's seat, so the canopy frame's shadow is crisp; wide otherwise
    const sh = this.sun.shadow, half = inside ? 3 : 13;
    if (sh.camera.right !== half) {
      Object.assign(sh.camera, { left: -half, right: half, top: half, bottom: -half });
      sh.camera.updateProjectionMatrix();
      sh.bias = inside ? -0.0003 : -0.0006; sh.normalBias = inside ? 0.006 : 0.035;
    }
    const focus = inside ? this._f.copy(this.eye).applyQuaternion(this.group.quaternion).add(pos) : pos;
    this.cockpit.light(inside, hz, e);
    this.probe.u.uJetPos.value.copy(pos);
    this.probe.render(renderer, this.probeRT);
    this.shared.uCloudTex.value = world.cloudTexture;
    this.shared.uVeilRes.value.set(world.width, world.height);
    this.far.uCloudDist.value = world.cloudRT.textures[1];
    this.far.uHaze.value.set(hz[0], hz[1], hz[2]);
    this.far.uSmoke.value.set(a[0] * 3.2 + e[0] * 0.085, a[1] * 3.2 + e[1] * 0.085, a[2] * 3.2 + e[2] * 0.085);
    this.sun.color.setRGB(e[0], e[1], e[2]);
    this.sun.position.copy(focus).addScaledVector(this.atmo.sunDir, 40);
    this.sun.target.position.copy(focus);
    for (const t of this.trails) {
      t.rebuild(camera.position);
      t.material.uniforms.uColor.value.set(a[0] * 3 + e[0] * 0.1, a[1] * 3 + e[1] * 0.1, a[2] * 3 + e[2] * 0.1);
    }
    renderer.setRenderTarget(world.hdr);
    renderer.clear(false, true, false);
    renderer.render(this.scene, camera);
  }
}
