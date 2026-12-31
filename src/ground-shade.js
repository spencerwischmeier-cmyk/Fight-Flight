// The jet standing and rolling on flat ground (the airfield, the carrier's deck): its shadow, the dark under its belly and round its
// tyres, and the light of its lamps and its burner on the concrete. Neither the ground's shader nor the deck's knows about any of it:
// one sheet lies a few centimetres over the ground and says of each pixel by how much what is already there is to be multiplied
// (light that falls there now, by light that fell there before). So whatever the ground is made of, its grain, paint, joints and
// puddles stay, and nobody else's file has to change. Two draws at the most, none over 400 m up or away from both places.
//
//   new GroundShade(jet), then update(camera, world, seen, inside, dark, sun) once a frame before the scene is drawn.
//   jet.floorUnder is how high the flat ground under the jet is (null: none), for the burner's light (src/moment.js).
import * as THREE from 'three';
import { game } from './game.js';
import { MOMENT } from './moment.js';

export const SHADE_VERT = /* glsl */`
uniform mat4 uRel; uniform float uPull; uniform vec4 uFieldAt; varying vec3 vP; varying vec2 vF;
void main() {
  vP = (uRel * vec4(position, 1.0)).xyz;                     // from the jet's middle, in the world's directions
  vF = vec2(dot(vP.xz - uFieldAt.xy, uFieldAt.zw), dot(vP.xz - uFieldAt.xy, vec2(-uFieldAt.w, uFieldAt.z)));
  vec4 v = modelViewMatrix * vec4(position, 1.0); v.xyz *= 1.0 - uPull;      // (drawn a hair nearer the eye, at the same spot of the picture: it never fights the ground for the pixel)
  gl_Position = projectionMatrix * v;
}`;
const PARS = /* glsl */`
uniform vec3 uSunDir, uSunLow, uAmbSky; uniform float uAmbK, uSunK, uFill, uFade, uField; uniform sampler2D uProbe; varying vec3 vP; varying vec2 vF;
vec3 sunHere() { return uSunLow * (uSunK * max(uSunDir.y, 0.0) * 0.3183 * texture2D(uProbe, vec2(0.5)).r); }      // (the land's own sums, src/scenery.js, for level ground)
vec3 skyHere() { return (uAmbSky * 2.6 + vec3(0.8, 0.95, 1.15) * uFill) * uAmbK + 1e-4; }
float onField() { return uField > 0.5 ? clamp(min(675.0 - abs(vF.x), 195.0 - abs(vF.y)) / 12.0, 0.0, 1.0) : 1.0; }
`;
export const SHADE_FRAG = PARS + /* glsl */`
uniform highp sampler2DShadow uMap; uniform mat4 uShade; uniform mat3 uInv; uniform vec4 uSize, uWheels[6]; uniform sampler2D uUnder; uniform vec4 uUnderAt; uniform vec3 uBurnAt, uBurn, uEye, uSkyLow; uniform float uSunOn, uSoft, uWetG; uniform int uTaps;
// how much of the sky over a point a strip x from it, half w wide and h up takes away, one way
float strip(float x, float w, float h) { float a = x + w, b = x - w; return 0.5 * (a * inversesqrt(a * a + h * h) - b * inversesqrt(b * b + h * h)); }
void main() {
  vec3 S = sunHere(), A = skyHere();
  float hid = 0.0, open = 1.0, D = max(-dot(vP, uSunDir), 0.0);      // (D: how far back toward the sun the jet is)
  vec2 q = (uShade * vec4(vP, 1.0)).xy, e = abs(q - 0.5);
  // (nothing of the jet is ever in the corner of its shadow map: where even that is in shade the chip has no map to show, and all of it would lie there as one black square)
  if (uSunOn > 0.0 && max(e.x, e.y) < 0.5 && texture(uMap, vec3(0.006, 0.006, 0.98)) > 0.5) {                 // the jet's own shadow map: anything in it at all stands between here and the sun
    // the sun is a disc: the edge is sharp at the tyres and a metre wide from a hundred metres up
    float r = (0.012 + uSoft * min(D, 40.0) + 0.0062 * max(D - 40.0, 0.0)) / 26.0, turn = r > 0.004 ? 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) : 0.6;
    for (int i = 0; i < uTaps; i++) {
      float a = turn + 2.39996 * float(i), k = sqrt((float(i) + 0.5) / float(uTaps)) * r;
      hid += 1.0 - texture(uMap, vec3(q + k * vec2(cos(a), sin(a)), 0.98));
    }
    hid *= 0.91 * uSunOn / float(uTaps) * (1.0 - smoothstep(220.0, 640.0, D));
  }
  vec3 l = uInv * vP;                                        // in the jet's own metres: x right, z aft
  if (-l.y < 26.0 && dot(l.xz, l.xz) < 900.0) {
    float h = max(-l.y - 0.45, 0.25);
    if (uUnderAt.w < 0.99) open = (1.0 - 0.92 * strip(l.x, uSize.x, h) * strip(l.z, uSize.y, h)) * (1.0 - 0.88 * strip(l.x, uSize.z, h + 0.35) * strip(l.z - 1.5, uSize.w, h + 0.35));
    // (on its wheels: its true outline, worked out once from its own shapes, src/nooks.js)
    if (uUnderAt.w > 0.0) { vec2 at = vec2(l.x * uUnderAt.x + 0.5, (l.z - uUnderAt.y) * uUnderAt.z), out2 = abs(at - 0.5); float seen = max(out2.x, out2.y) < 0.5 ? texture2D(uUnder, at).r : 1.0; open = mix(open, seen < 0.07 ? 1.0 : seen, uUnderAt.w); }      // (never under 0.14 in the picture itself: black is a picture that did not get there)
    for (int i = 0; i < 6; i++) { if (uWheels[i].w <= 0.0) continue; vec2 d = (l.xz - uWheels[i].xy) * vec2(1.35, 1.0); open *= 1.0 - 0.8 * uWheels[i].w * exp(-dot(d, d) / uWheels[i].z); }
  }
  // wet: concrete and deck mirror the sky, and the aircraft stands in that mirror, dark and upside down, drawn out toward whoever looks: its body (a rod), its
  // wings (a plate) and its tail (another, upright), each asked whether the look goes through it on its way up from the water
  float stood = 1.0;
  if (uWetG > 0.02 && -l.y < 26.0) {
    vec3 rd = normalize(vP - uEye), r = uInv * vec3(rd.x, 0.02 - rd.y, rd.z), a = l + vec3(0.0, 0.05, 0.0);
    float q2 = max(dot(r.xy, r.xy), 1e-4), t = max(-dot(a.xy, r.xy) / q2, 0.0), blur = 0.12 + 0.05 * t, z = a.z + t * r.z;
    float rod = (1.0 - smoothstep(uSize.x - blur, uSize.x + blur, length(a.xy + t * r.xy))) * (1.0 - smoothstep(uSize.y * 0.9, uSize.y * 1.2, abs(z)));
    t = -a.y / max(r.y, 0.01); vec2 w = a.xz + t * r.xz; blur = 0.25 + 0.06 * t;
    float plate = (1.0 - smoothstep(-blur, blur, abs(w.x) - uSize.z * 1.15)) * (1.0 - smoothstep(-blur, blur, abs(w.y - 1.5) - uSize.w * 1.5 * (1.0 - 0.055 * abs(w.x))));
    t = -a.x / (abs(r.x) > 0.02 ? r.x : 0.02); w = a.yz + t * r.yz; blur = 0.2 + 0.05 * t;
    float tail = t < 0.0 ? 0.0 : smoothstep(0.2, 0.7, w.x) * (1.0 - smoothstep(2.3 - blur, 2.3 + blur, w.x)) * (1.0 - smoothstep(-blur, blur, abs(w.y - uSize.y * 0.82) - uSize.y * 0.22));
    float down = clamp(-rd.y, 0.0, 1.0), f = uWetG * (0.03 + 0.97 * pow(1.0 - down, 5.0)) * 0.8; vec3 sky = uSkyLow * f, own = (S + A) * 0.17 * (1.0 - f);
    stood = 1.0 - 0.80 * (1.0 - (1.0 - rod) * (1.0 - plate) * (1.0 - tail)) * dot(sky, vec3(0.3333)) / dot(sky + own, vec3(0.3333));
  }
  vec3 M = vec3(0.0);                                        // the burner's light on the land (momentLand, src/moment.js) is not the sun's: no shadow falls on it
  if (uBurn.x > 0.0) { vec3 d = uBurnAt - vP; float l2 = dot(d, d) + 1.0; M = uBurn * (max(d.y, 0.0) / (sqrt(l2) * (l2 + 9.0)) * 0.3183); }
  vec3 c = mix(vec3(1.0), (S * (1.0 - hid) + A * open + M) * stood / (S + A + M), uFade * onField());
  gl_FragColor = vec4(all(greaterThanEqual(c, vec3(0.004))) ? c : vec3(1.0), 1.0);      // (what is no number at all is drawn black by a phone: then the ground stays as it is)
}`;
export const GLOW_FRAG = PARS + /* glsl */`
uniform vec3 uLampAt, uLampDir, uLamp, uFireAt, uFireDir, uFire, uTipAt[3], uTip[3], uEye, uFireGlow; uniform float uFireLen, uWet;
// a light seen in a wet floor: a streak toward the eye, long because the film of water is not quite flat
vec3 streak(vec3 at, vec3 c, vec3 rd) {
  vec3 d = at - vP; float r2 = dot(d, d) + 0.2; vec3 h = normalize(d * inversesqrt(r2) - rd); float hy = max(h.y, 0.05), s = (1.0 - hy * hy) / (hy * hy);
  return c * ((exp(-s / 0.010) + 0.12 * exp(-s / 0.06)) / (hy * hy * hy * hy) * (0.02 + 0.98 * pow(1.0 - clamp(dot(-rd, h), 0.0, 1.0), 5.0)) / (r2 * max(-rd.y, 0.08)));
}
void main() {
  vec3 E = vec3(0.0);
  if (uLamp.x > 0.0) {                                       // the landing lamp: a beam, and a little spilled round it
    vec3 d = vP - uLampAt; float r2 = dot(d, d), ir = inversesqrt(r2), c = dot(d, uLampDir) * ir;
    E += uLamp * ((exp((c - 1.0) * 80.0) + 0.14 * exp((c - 1.0) * 12.0)) * max(-d.y, 0.0) * ir / (r2 + 0.5));
  }
  if (uFire.x > 0.0) {                                       // the burner: a glowing line, not a point
    vec3 f = vP - uFireAt; float t = dot(f, uFireDir), d2 = max(dot(f, f) - t * t, 0.4), b = uFireLen - t;
    E += uFire * (max(-f.y, 0.0) / d2 * (b * inversesqrt(b * b + d2) + t * inversesqrt(t * t + d2)));
  }
  for (int i = 0; i < 3; i++) { vec3 d = vP - uTipAt[i]; float r2 = dot(d, d) + 0.3; E += uTip[i] * (max(-d.y, 0.0) * inversesqrt(r2) / r2); }      // wingtips and beacon
  vec3 was = sunHere() + skyHere() + 0.004;                  // (and a trace of whatever other lamps stand about)
  vec3 k = E * 0.3183 / was;
  if (uWet > 0.0) {
    vec3 rd = normalize(vP - uEye), m = uFireGlow.x > 0.0 ? streak(uFireAt + uFireDir * (uFireLen * 0.5), uFireGlow, rd) : vec3(0.0);
    for (int i = 0; i < 3; i++) m += streak(uTipAt[i], uTip[i], rd);
    k += m * (uWet * 17.0) / (was * 0.25 + 0.004);
  }
  vec3 c = 1.0 + k * (uFade * onField() * 18.0 / (18.0 + max(k.r, max(k.g, k.b))));
  gl_FragColor = vec4(all(greaterThanEqual(c, vec3(1.0))) ? c : vec3(1.0), 1.0);
}`;

const TIPS = [[0.12, 1, 0.42], [1, 0.10, 0.07], [1, 0.12, 0.08]], WHERE = [0, 1, 3];      // the lamps that show on the ground: right, left, the beacon (their places in Jet.lamps)
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0), _o = new THREE.Vector3(), _q = new THREE.Quaternion(), _look = new THREE.Matrix4();
const HALF = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

// The deck as a flat shape in the ship's own metres, found by asking the ship where its deck is (once).
export function deckShape(ship) {
  const p = [], idx = [], at = (x, z) => { ship.toWorld([x, 0, z], _v); return ship.deckAt(_v.x, _v.z); }, Y = at(0, 0); if (Y === null) return null;
  const edge = (z, s) => { let a = 0, b = 60 * s; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (at(m, z) === null) b = m; else a = m; } return a; };
  for (let i = 0; i <= 60; i++) { const z = -149.9 + i * 4.996; if (at(0, z) === null) continue; const n = p.length / 3; p.push(edge(z, -1), Y, z, edge(z, 1), Y, z); if (n) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(idx);
  return { geometry: g, y: Y };
}

export class GroundShade {
  constructor(jet) {
    this.jet = jet; this.deck = null; this.deckOf = null; jet.floorUnder = null;
    this.flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const u = value => ({ value }), V = () => new THREE.Vector3(), all = {
      uSunDir: u(V()), uSunLow: u(V()), uAmbSky: u(V()), uAmbK: u(1), uSunK: u(1), uFill: u(0.13), uFade: u(1), uField: u(1), uFieldAt: u(new THREE.Vector4(0, 0, 1, 0)), uPull: u(0), uProbe: jet.shared.uProbe,
    };
    this.all = all;
    const sheet = (name, fragmentShader, own, order) => {
      const m = new THREE.Mesh(this.flat, new THREE.ShaderMaterial({ name, uniforms: { ...all, uRel: u(new THREE.Matrix4()), ...own }, vertexShader: SHADE_VERT, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
      m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = order; jet.scene.add(m); return m;      // (after all that is solid, before anything that is seen through)
    };
    this.shade = sheet('the jet\'s shadow', SHADE_FRAG, { uMap: u(null), uShade: u(new THREE.Matrix4()), uInv: u(new THREE.Matrix3()), uSize: u(new THREE.Vector4(1, 8, 5, 2)), uWheels: u(Array.from({ length: 6 }, () => new THREE.Vector4())), uBurnAt: u(V()), uBurn: u(V()), uSunOn: u(0), uSoft: u(0.0062), uUnder: u(null), uUnderAt: u(new THREE.Vector4()), uEye: u(V()), uSkyLow: u(V()), uWetG: u(0), uTaps: u(10) }, -6);
    this.glow = sheet('the jet\'s lamps on the ground', GLOW_FRAG, { uLampAt: u(V()), uLampDir: u(V()), uLamp: u(V()), uFireAt: u(V()), uFireDir: u(V()), uFire: u(V()), uFireLen: u(6), uTipAt: u([V(), V(), V()]), uTip: u([V(), V(), V()]), uEye: u(V()), uFireGlow: u(V()), uWet: u(0) }, -5);
    // (the shadow map is made as the scene is first drawn, so it is asked for at the last moment)
    this.shade.onBeforeRender = () => { const U = this.shade.material.uniforms, t = jet.sun.shadow.map?.depthTexture ?? null; U.uMap.value = t; if (!t) U.uSunOn.value = 0; };
  }

  // The flat ground under p: { y, field } or null. The deck comes first: the airfield's own rectangle has no sea in it.
  _floor(p) {
    const ship = game.carrier;
    if (ship?.on && ship.deckAt && Math.hypot(p.x - ship.pos.x, p.z - ship.pos.z) < 420) {
      if (this.deckOf !== ship) { this.deckOf = ship; this.deck = deckShape(ship); }
      if (this.deck && p.y > this.deck.y - 1) return this.at = { ship, y: ship.pos.y + this.deck.y };
    }
    const b = game.scenery?.base; if (!b) return null;
    const W = 65536, x = p.x - b.x - W * Math.round((p.x - b.x) / W), z = p.z - b.z - W * Math.round((p.z - b.z) / W), c = Math.cos(b.heading), s = Math.sin(b.heading);
    return Math.abs(x * c + z * s) < 760 && Math.abs(z * c - x * s) < 280 ? { base: b, y: b.height, x, z, c, s } : null;
  }

  // a sheet over the ground: from a to b metres along (dx, dz) from the jet, w to each side
  _lay(mesh, F, p, dx, dz, a, b, w) {
    const M = mesh.matrix, R = mesh.material.uniforms.uRel.value;
    if (F.ship) { mesh.geometry = this.deck.geometry; M.copy(F.ship.body); } else {
      const h = (b - a) / 2, m = (a + b) / 2; mesh.geometry = this.flat;
      M.set(-dz * w, 0, dx * h, p.x + dx * m, 0, 1, 0, F.y, dx * w, 0, dz * h, p.z + dz * m, 0, 0, 0, 1);
    }
    R.copy(M); R.elements[12] -= p.x; R.elements[13] -= p.y; R.elements[14] -= p.z;
    mesh.matrixWorldNeedsUpdate = true; mesh.visible = true;
  }

  // The runway's and the deck's own shaders know a rough jet (a plate and a box) and its landing light, for when this one is not there. Two
  // shadows of one jet would be one too many: just before the picture is drawn theirs is told that the jet is far off, or has no size.
  _field() { return this.own ??= this.jet.scene.children.find(o => o.material?.uniforms?.uJetWay)?.material.uniforms; }
  _hush(F) {
    if (F.ship) { const u = F.ship.close?.u; if (u?.uJet) u.uJet.value.y = 999; return; }
    const u = this._field(); if (!u) return;
    u.uJetWay.value.z = u.uJetWay.value.w = 0; if (this.glow.visible && u.uJetLamp) u.uJetLamp.value = 0;
  }

  update(camera, world, seen, inside, dark, sun) {
    const J = this.jet, p = J.group.position, U = this.all, F = seen ? this._floor(p) : null, up = F ? p.y - F.y : 1e9;
    J.floorUnder = F ? F.y : null; this.shade.visible = this.glow.visible = false;
    const far = camera.position.distanceTo(p); if (!F || up > 400 || up < -2 || far > 1400) return;
    // the light the land is lit by: the very numbers its shader has (found once, on any piece of land: they share them; else the sky's plain ones)
    const L = this.land ??= J.scene.children.find(o => o.material?.uniforms?.uSunLow && o.material.uniforms.uFill)?.material.uniforms;
    if (L) for (const k of ['uSunLow', 'uAmbSky', 'uAmbK', 'uSunK', 'uFill']) { const v = L[k].value; if (v?.isVector3) U[k].value.copy(v); else U[k].value = v; }
    else { U.uSunLow.value.fromArray(J.moment.light); U.uAmbSky.value.fromArray(J.atmo.ambSky); }
    const own = F.base ? this._field() : null; if (own?.uAround) U.uAmbK.value *= 1 + 0.65 * own.uAround.value * (1 - THREE.MathUtils.smoothstep(J.atmo.sunDir.y, 0.04, 0.22));      // (the land's own lift at dusk: dusky() in src/around.js)
    // (the sun behind a hill, late: what lights the ground is the glow over the ridge, Jet._ridge, and its shadow is as soft as that lamp is wide)
    const k = J.ridge ?? 0, lamp = J.moment.light; U.uSunDir.value.copy(k > 0 ? sun : J.atmo.sunDir); if (k > 0) U.uSunLow.value.lerp(_w.fromArray(lamp), k);
    U.uField.value = F.base ? 1 : 0; if (F.base) U.uFieldAt.value.set(-F.x, -F.z, F.c, F.s);
    U.uPull.value = Math.min(0.12, 0.06 / Math.max(0.4, camera.position.y - F.y)); U.uFade.value = 1 - THREE.MathUtils.smoothstep(far, 700, 1400);
    const q = J.group.quaternion, box = J.model?.size, R = Math.min(13, Math.max(box?.span ?? 11, box?.length ?? 16) / 2 + 1);

    // the shadow (not from the pilot's seat: the shadow map holds the cockpit alone then, and the wing's shadow is out of sight)
    if (!inside) {
      const S = this.shade.material.uniforms, D = k > 0 ? sun : J.atmo.sunDir, flat = Math.hypot(D.x, D.z) || 1e-3, tan = Math.max(0.03, D.y / flat), dx = -D.x / flat, dz = -D.z / flat, first = up > 26 ? (up - 3) / tan - R : -R, last = Math.min(680, (up + 4) / tan + R);
      const lit = D.y > 0.01 && J.sun.castShadow && !(J.moment.struck > 0);
      if ((lit || up < 26) && last > first) {
        S.uSunOn.value = lit ? 1 : 0; S.uSoft.value = 0.0062 + 0.10 * k; S.uTaps.value = world.qualityName === 'smooth' ? 6 : 12;
        _v.copy(sun).multiplyScalar(40); _look.lookAt(_v, _o, _u).setPosition(_v).invert();      // (the shadow map's own way of looking, but from the jet's middle: what is in it moves with the jet between two drawings of it)
        S.uShade.value.copy(HALF).multiply(J.sun.shadow.camera.projectionMatrix).multiply(_look);
        S.uInv.value.setFromMatrix4(_look.makeRotationFromQuaternion(_q.copy(q).invert()));
        S.uSize.value.set(0.95, (box?.length ?? 16) * 0.42, (box?.span ?? 11) * 0.40, (box?.length ?? 16) * 0.13);
        S.uBurn.value.copy(MOMENT.uMoAc.value).multiplyScalar(F.ship ? 0 : 1); S.uBurnAt.value.set(MOMENT.uMoA.value.x - p.x, MOMENT.uMoA.value.y - p.y, MOMENT.uMoA.value.z - p.z);
        const N = J.nooks?.at?.ground; S.uUnder.value = N?.texture ?? null; if (N) S.uUnderAt.value.set(0.5 / N.X, N.z0, 1 / N.long, 1 - THREE.MathUtils.smoothstep(up + N.foot, 0.15, 2.2)); else S.uUnderAt.value.w = 0;
        // (the runway's own wetness, which outlasts the rain, or the deck's)
        S.uWetG.value = up < 26 ? (F.ship ? 0.8 * (F.ship.close?.u?.uWet?.value ?? game.scenery?.wet ?? 0) : own?.uWetGround?.value ?? 0) : 0; S.uEye.value.copy(camera.position).sub(p); S.uSkyLow.value.fromArray(J.atmo.ambHorizon ?? J.atmo.ambSky);
        const G = J.model?.anchors?.gear ?? [];
        S.uWheels.value.forEach((w, i) => { const g = G[i]; if (!g) { w.w = 0; return; } const lift = _v.copy(g).applyQuaternion(q).y + up; w.set(g.x, g.z, 0.30, Math.max(0, 1 - Math.max(0, lift) / 0.5)); });
        this._lay(this.shade, F, p, dx, dz, up < 26 ? -R : first, lit ? last : R, R);
      }
    }

    // the lamps, and on the deck the burner (the land's own shader has the burner's light already)
    const fire = J.burnNow > 0.5 ? J.burnNow * (0.25 + 0.75 * dark) : 0, wet = game.scenery?.wet ?? 0;
    if (up < 60 && (dark > 0.12 || (fire > 0 && (F.ship || wet > 0.1)))) {
      const S = this.glow.material.uniforms, A = J.lamps.geometry.attributes, on = A.aOn, put = (i, out) => out.set(A.position.getX(i), A.position.getY(i), A.position.getZ(i)).applyQuaternion(q), k = Math.max(0, J.landingOn) * dark * dark * dark * 11000;      // (against a sky that still glows it is a third of what it is at night)
      S.uLamp.value.set(k, k * 0.95, k * 0.84);
      if (k > 0) { put(4, S.uLampAt.value); S.uLampDir.value.set(0, -0.045, -1).normalize().applyQuaternion(q); }
      const t = J.lamps.material.uniforms.uTime.value * 0.85, flash = THREE.MathUtils.smoothstep(t - Math.floor(t), 0.9, 0.96) * 2.4;      // (in step with the lamp itself: makeLamps)
      WHERE.forEach((i, n) => { const s = (on.getX(i) ? dark : 0) * (n === 2 ? 9 * flash : 2.6); S.uTip.value[n].fromArray(TIPS[n]).multiplyScalar(s); put(i, S.uTipAt.value[n]); });
      const long = 2 + 5 * (J.burner?.reach ?? 0); S.uFireLen.value = long;
      S.uFireGlow.value.set(1, 0.50, 0.22).multiplyScalar(fire); S.uFire.value.copy(S.uFireGlow.value).multiplyScalar(F.ship && !F.ship.close?.ready ? 2.8 / long : 0);      // (the deck seen from close by has the burner's light in its own shader)
      if (fire > 0) { _v.copy(J.pipes); _v.z += 0.6; S.uFireAt.value.copy(_v.applyQuaternion(q)); S.uFireDir.value.set(0, 0, 1).applyQuaternion(q); }
      S.uWet.value = wet > 0.05 ? wet : 0; S.uEye.value.copy(camera.position).sub(p);
      _w.set(0, 0, -1).applyQuaternion(q); const n = Math.hypot(_w.x, _w.z) || 1;
      this._lay(this.glow, F, p, _w.x / n, _w.z / n, F.ship || !(wet > 0.05) ? -14 : -40, 110, 20);
    }
    if (this.shade.visible) this._hush(F);
  }
}
