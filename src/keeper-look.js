// How the Stairkeeper is drawn: all thirteen carriages in one draw (each corner knows its carriage, and the chip has a place for each: `uCars`), in the Nightwharf's paint (src/fortress-look.js) with four things worked into it that cost no
// triangles: walls with windows and rooms behind them, clocks that show the right time, glass over a lit hall, and snow that lies on every roof. What turns, opens or comes off are pieces: near by eleven draws and 45,000 triangles, far off three and 9,000.
import * as THREE from 'three';
import { fortressMaterial, PART_SLOTS } from './fortress-look.js';
import { SCALE, CARS, PARTS, ENGINES, GUN, WORKS, LIFT, WALL, CLOCK, GLASS, ROOF, TURNED, keeperSteps, buildKeeper, buildKeeperPiece } from './keeper-shape.js';

const TURRETS = PARTS.filter(p => p.kind === 'turret'), TOWERS = PARTS.filter(p => p.kind === 'radar'), FIRES = PARTS.filter(p => p.kind === 'engine'), PIECES = { jaw: 2, gear: 6, wing: 8, drive: 24, rod: 8, house: TURRETS.length, barrels: TURRETS.length, arm: 2 };
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _left = new THREE.Vector3(-1, 1, 1), _flat = new THREE.Vector3(1.05, 0.5, 1.05), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t);
const f1 = x => x.toFixed(5);
// the pieces that are mirrored for the other side need their triangles the other way round
const mirrored = g => { const h = g.clone(); for (const k of ['position', 'normal']) { const a = h.attributes[k], n = a.itemSize; for (let i = 0; i < a.count; i++) a.array[i * n] = -a.array[i * n]; } for (const k of Object.keys(h.attributes)) { const a = h.attributes[k], n = a.itemSize; for (let t = 0; t < a.count; t += 3) for (let q = 0; q < n; q++) { const i = (t + 1) * n + q, j = (t + 2) * n + q, v = a.array[i]; a.array[i] = a.array[j]; a.array[j] = v; } } return h; };

// uKeep: the hour hand and the minute hand (turns), how bright the clocks are, how hot the fires are; uCars: where each carriage stands, seen from `pos` (the last one: nowhere else than it is drawn)
function paint(far, life, lights, cars, keep) {
  const mat = fortressMaterial(far, life, lights, 0, { scale: SCALE, marks: false, thin: 0.5 }), first = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    first(sh); sh.uniforms.uCars = cars; sh.uniforms.uKeep = keep;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aCar; uniform mat4 uCars[${CARS.length + 1}]; varying float vUp;`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n mat4 car = uCars[int(aCar.x + 0.5)]; vUp = normal.y; objectNormal = mat3(car) * objectNormal;')
      .replace('#include <project_vertex>', 'transformed = (car * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec4 uKeep; varying float vUp; float iron9 = 0.0;
        float hash9(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
        float hand9(vec2 p, float turn, float len, float wide) { float a = turn * 6.28318, c = cos(a), s = sin(a); vec2 q = vec2(p.x * c - p.y * s, p.x * s + p.y * c); return max(abs(q.x) - wide * (1.0 - 0.55 * clamp(q.y / len, 0.0, 1.0)), max(q.y - len, -0.16 - q.y)); }`)
      .replace('diffuseColor.rgb *= vTag.x < 0.999 ?', `
          { float pm9 = max(length(dFdx(vShip)), length(dFdy(vShip))) * uGrow.x; vec4 g9 = texture2D(uGrit, vShip.xz * 0.031 + vShip.y * vec2(0.017, 0.023)), k9 = texture2D(uGrit, vec2(vFace.x > vFace.z ? vShip.z : vShip.x, vShip.y) * vec2(0.23, 0.21) + 0.4), r9 = texture2D(uGrit, vec2((vFace.x > vFace.z ? vShip.z : vShip.x) * 0.13, vShip.y * 0.013 + 0.2));
            if (abs(vTag.y - ${f1(WALL)}) < 0.0006) {
              // (a wall of a house: one field of it is some 4.6 m wide and a floor high. Iron plates between flat pillars, a tall window with a round head, its frame, snow on the sill; and behind the glass somebody has a lamp)
              vec2 w9 = vColor.rg * 25.5, c9 = floor(w9), q9 = (fract(w9) - 0.5) * vec2(4.6, 6.6); float id9 = floor(vColor.b * 255.0 + 0.5), px9 = max(pm9, 0.02), pick = hash9(id9 * 1.37), room = hash9(c9.x * 7.13 + c9.y * 31.7 + id9 * 3.1), far9 = smoothstep(1.7, 4.2, pm9);
              iron9 = 1.0; vec3 iron = pick < 0.46 ? vec3(0.015, 0.017, 0.021) : pick < 0.70 ? vec3(0.025, 0.025, 0.027) : pick < 0.88 ? vec3(0.012, 0.021, 0.020) : vec3(0.042, 0.010, 0.008);
              iron *= (0.62 + 0.75 * g9.r) * (0.8 + 0.4 * k9.g); iron = mix(iron, vec3(0.070, 0.030, 0.015), smoothstep(0.60, 0.80, r9.g * 0.6 + k9.r * 0.4) * 0.22); iron *= 1.0 - 0.35 * smoothstep(0.45, 0.7, r9.r);
              float pillar = clamp(0.5 - (2.3 - abs(q9.x) - 0.42) / px9, 0.0, 1.0), band9 = clamp(0.5 - (3.3 - abs(q9.y) - 0.26) / px9, 0.0, 1.0); iron *= 1.0 + (0.55 * pillar + 0.7 * band9) * (1.0 - far9);
              float d9 = max(abs(q9.x) - 1.12, max(-1.75 - q9.y, q9.y > 0.75 ? length(vec2(q9.x, q9.y - 0.75)) - 1.12 : -9.0)), pane = clamp(0.5 - d9 / px9, 0.0, 1.0), rim9 = clamp(0.5 - (d9 - 0.30) / px9, 0.0, 1.0) - pane, bars = max(clamp(0.5 - (abs(q9.x) - 0.07) / px9, 0.0, 1.0), clamp(0.5 - (abs(q9.y - 0.35) - 0.07) / px9, 0.0, 1.0)) * (1.0 - smoothstep(0.25, 0.7, pm9));
              iron = mix(iron, iron * 2.1 + 0.012, rim9 * (1.0 - far9)); float sill = step(abs(q9.x), 1.5) * clamp(0.5 - (abs(q9.y + 2.02) - 0.2) / px9, 0.0, 1.0) * step(0.25, hash9(room * 91.0)); iron = mix(iron, vec3(0.62, 0.66, 0.72), sill * (1.0 - far9));
              float burns = step(0.56, room), warm9 = hash9(room * 57.0), how = 0.45 + 1.15 * hash9(room * 23.0) * hash9(room * 23.0); vec3 lamp = mix(vec3(1.0, 0.44, 0.13), vec3(1.0, 0.70, 0.36), warm9); if (warm9 > 0.93) lamp = vec3(0.55, 0.86, 0.80);
              float curtain = 1.0 - 0.45 * step(0.62, hash9(room * 7.7)) * smoothstep(0.35, 1.0, abs(q9.x)), glow9 = burns * how * curtain * (0.72 + 0.42 * smoothstep(1.7, -1.4, q9.y)) * (1.0 - bars), mean9 = 0.44 * 0.22 * 0.86;
              diffuseColor.rgb = mix(iron, vec3(0.010, 0.012, 0.016), pane * (1.0 - far9)); deckGlow += mix(lamp * glow9 * pane, vec3(1.0, 0.56, 0.22) * mean9 * 0.5, far9) * uLights * 1.7 * step(0.5, vTag.x); weather = mix(0.1, -0.35, pane * (1.0 - far9)); swells = 0.0;
            } else if (abs(vTag.y - ${f1(CLOCK)}) < 0.0006) {
              vec2 p9 = vColor.rg * 2.0 - 1.0; float r8 = length(p9); if (r8 > 1.02) discard; float px8 = max(fwidth(p9.x), fwidth(p9.y)) + 0.004, a8 = atan(p9.x, p9.y) / 6.28318 * 12.0, big8 = abs(a8 - floor(a8 / 3.0 + 0.5) * 3.0) < 0.5 ? 1.0 : 0.0, tick = abs(fract(a8 + 0.5) - 0.5) / 12.0 * 6.28318 * r8;
              float ink = clamp(0.5 - (tick - (0.030 + 0.022 * big8)) / px8, 0.0, 1.0) * step(0.70 - 0.05 * big8, r8) * step(r8, 0.92); ink = max(ink, clamp(0.5 - (abs(r8 - 0.955) - 0.014) / px8, 0.0, 1.0)); ink = max(ink, clamp(0.5 - hand9(p9, uKeep.x, 0.50, 0.062) / px8, 0.0, 1.0)); ink = max(ink, clamp(0.5 - hand9(p9, uKeep.y, 0.80, 0.044) / px8, 0.0, 1.0)); ink = max(ink, clamp(0.5 - (r8 - 0.085) / px8, 0.0, 1.0));
              diffuseColor.rgb = mix(vec3(0.30, 0.285, 0.24), vec3(0.012), ink); deckGlow += mix(vec3(1.0, 0.86, 0.60), vec3(1.0, 0.72, 0.38), smoothstep(0.2, 1.0, r8)) * (1.0 - ink) * uKeep.z * (1.15 - 0.35 * r8); weather = -0.3; swells = 0.0;
            } else if (abs(vTag.y - ${f1(GLASS)}) < 0.0006) {
              vec2 w9 = vec2(vColor.r * 25.5, vColor.g * 14.0) * vec2(1.0, 2.0), e9 = min(fract(w9), 1.0 - fract(w9)); float px9 = max(fwidth(w9.x), fwidth(w9.y)) + 0.01, lead = clamp(0.5 - (min(e9.x, e9.y * 0.8) - 0.055) / px9, 0.0, 1.0), one = hash9(floor(w9.x) * 3.7 + floor(w9.y) * 17.3);
              diffuseColor.rgb = mix(vec3(0.05, 0.052, 0.05), vec3(0.03), lead); deckGlow += vec3(1.0, 0.63, 0.29) * (1.0 - lead) * (0.40 + 0.75 * one * one) * (0.65 + 0.35 * sin(vColor.g * 3.1416)) * uLights * 1.25; weather = -0.3; swells = 0.0;
              float lies = smoothstep(0.62, 0.70, g9.g * 0.55 + k9.r * 0.45) * smoothstep(0.55, 0.9, vUp); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.72), lies); deckGlow *= 1.0 - 0.8 * lies;
            } else if (abs(vTag.y - ${f1(TURNED)}) < 0.0006) {
              // (black steel off a lathe: rings, a bloom of heat along it, oil run down its flanks, a little snow on its back)
              float ring9 = texture2D(uGrit, vec2(vShip.z * 0.61, 0.3)).r, lies = smoothstep(0.55, 0.92, vUp) * smoothstep(0.50, 0.62, g9.g * 0.6 + k9.r * 0.4) * 0.75; iron9 = 1.0 - lies; diffuseColor.rgb = vColor.rgb * vec3(0.40, 0.46, 0.56) * (0.62 + 0.8 * ring9 * (1.0 - smoothstep(0.6, 1.6, pm9)) + 0.4 * smoothstep(0.6, 1.6, pm9)) * (0.8 + 0.4 * g9.r); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.73), lies); weather = mix(-0.12, 0.3, lies); swells = 0.0;
            } else if (vTag.y < 0.05) {
              diffuseColor.rgb *= vec3(0.40, 0.46, 0.56); iron9 = 1.0;          // (soot and wet iron: a low red sun makes gingerbread of anything lighter)
              // (snow: thick on what is a roof, blown thin on whatever else looks up; soot has fallen on it)
              float roof9 = step(abs(vTag.y - ${f1(ROOF)}), 0.0006), up9 = smoothstep(0.30, 0.62, vUp), n9 = g9.g * 0.5 + k9.r * 0.35 + g9.r * 0.15, lies = up9 * mix(smoothstep(0.56, 0.66, n9) * 0.55, smoothstep(0.34, 0.44, n9), roof9) * (1.0 - 0.7 * smoothstep(0.02, 0.05, vTag.y));
              if (roof9 > 0.5) { float slate = fract(vShip.y * 1.9 + 0.5 * step(0.5, fract((vShip.x + vShip.z) * 0.8))); diffuseColor.rgb = vec3(0.045, 0.049, 0.057) * (0.7 + 0.6 * k9.g) * (1.0 - 0.35 * smoothstep(0.8, 1.0, slate) * (1.0 - smoothstep(0.3, 1.0, pm9))); }
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.70, 0.77) * (0.82 + 0.3 * k9.g) * (1.0 - 0.28 * smoothstep(0.5, 0.7, r9.b)), lies); weather = mix(weather, 0.3, lies); swells *= 1.0 - lies; iron9 = 1.0 - lies;
            } }
          diffuseColor.rgb *= vTag.x < 0.999 ?`)
      // (black iron drinks the sun: half of it, and more of the red)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(0.40, 0.47, 0.60), iron9); reflectedLight.directSpecular *= mix(vec3(1.0), vec3(0.16, 0.19, 0.25), iron9); reflectedLight.indirectSpecular *= mix(vec3(1.0), vec3(0.42, 0.48, 0.58), iron9);')
      // (his fires: whatever is redder than it is blue breathes with uKeep.w)
      .replace('totalEmissiveRadiance += vColor.rgb * vTag.y * (uSea > 1.5 ? uLights : uLights * uLights)', 'float hot9 = step(vColor.b * 9.0, vColor.r) * step(0.05, vTag.y), burn9 = texture2D(uGrit, vec2(vShip.z * 0.033 + uKeep.w * 0.21, vShip.y * 0.05 - uKeep.w * 0.4)).r; totalEmissiveRadiance += mix(vColor.rgb, mix(vec3(1.0, 0.10, 0.012), vec3(1.0, 0.36, 0.07), clamp((burn9 - 0.45) * 3.0 + 0.4 * uKeep.w - 0.2, 0.0, 1.0)) * (0.6 + 0.9 * burn9) * uKeep.w, hot9) * step(0.05, vTag.y) * vTag.y * (uLights * uLights)');
  };
  mat.customProgramCacheKey = () => 'far-stairkeeper'; return mat;
}

export class KeeperMeshes {
  constructor(far, many) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 }; this.cars = { value: Array.from({ length: CARS.length + 1 }, () => new THREE.Matrix4()) }; this.keep = { value: new THREE.Vector4(0, 0, 1, 1) }; this.mat = paint(far, this.life, this.lights, this.cars, this.keep);
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2], ['aCar', 4]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const one = () => { const m = new THREE.Mesh(speck, this.mat); m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; }; this.hull = one(); this.simple = one(); this.gun = one(); this.works = one();
    for (const k in PIECES) { this[k] = many(speck, PIECES[k]); this[k].material = this.mat; } this.wing2 = many(speck, 4); this.wing2.material = this.mat; this.jaw2 = many(speck, 1); this.jaw2.material = this.mat; this.pieces = [...Object.keys(PIECES).map(k => this[k]), this.wing2, this.jaw2];
    this.all = [this.hull, this.simple, this.gun, this.works, ...this.pieces]; this.built = false; this.gunAt = new THREE.Matrix4(); this.heartAt = new THREE.Matrix4();
  }
  *ahead() {
    if (this.built) return; this.hull.geometry = yield* keeperSteps(); yield; this.simple.geometry = yield* keeperSteps(true); yield; this.gun.geometry = buildKeeperPiece('gun'); yield; this.works.geometry = buildKeeperPiece('works'); yield;
    for (const k in PIECES) { this[k].geometry = buildKeeperPiece(k); yield; } this.wing2.geometry = mirrored(this.wing.geometry); this.jaw2.geometry = mirrored(this.jaw.geometry); this.built = true;
  }
  build() { for (const _ of this.ahead()) void _; }
  hide() { for (const m of this.all) { m.visible = false; if (m.isInstancedMesh) m.count = 0; } }
  _put(mesh, body, m, shade) { _n.multiplyMatrices(body, m); const i = mesh.count++, c = mesh.instanceColor.array; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = shade; mesh.setMatrixAt(i, _n); }
  // where the gun is, and what comes up out of its breech: worked out for the drawing and for whoever asks where its heart hangs. gun: [turn, up, how far it has kicked back]; lift: 0 to 1
  aimed(car, gun, lift) { this.gunAt.multiplyMatrices(car, _m.compose(_p.fromArray(GUN), _q.setFromEuler(_e.set(gun[1], gun[0], 0)), _one)); if (gun[2]) this.gunAt.multiply(_m.makeTranslation(0, 0, gun[2])); const k = ease(clamp(lift)); this.heartAt.copy(this.gunAt).multiply(_m.compose(_p.set(0, LIFT * k, (WORKS[0] + WORKS[1]) / 2), _q.identity(), _s.setScalar(1 + 0.35 * k))); return this.heartAt; }
  // cars: where each of the thirteen stands in the world; pos: what they are drawn from. st: { near, aim, gun, lift, jaws, wings: [0..1 of each engine], roll (how far its wheels have turned), wheels: [a, b, c] (its clock's), towers (turn), fallen: the gun by itself, or null }
  draw(cars, pos, st) {
    const L = this.life.value, lit = p => { const l = L[p.tag]; return l > 0.5 ? 1 + (l - 1) * 1.6 : 0; }, U = this.cars.value; for (let i = 0; i < CARS.length; i++) { U[i].copy(cars[i]); const e = U[i].elements; e[12] -= pos.x; e[13] -= pos.y; e[14] -= pos.z; }
    this.hull.visible = st.near; this.simple.visible = !st.near; (st.near ? this.hull : this.simple).matrixWorld.makeTranslation(pos.x, pos.y, pos.z); for (const m of this.pieces) m.count = 0; if (st.fallen) this.gunAt.copy(st.fallen);
    this.gun.visible = true; this.gun.matrixWorld.copy(this.gunAt); const open = clamp(st.jaws), seen = open > 0.02 && !st.fallen; this.works.visible = seen; if (seen) this.works.matrixWorld.copy(this.heartAt); const dead = L[PARTS.length] < 0.5 ? 0.3 : 1;
    if (st.near || seen) { const a = 1.75 * ease(open); this._put(this.jaw, this.gunAt, _m.compose(_p.set(1.45, -5.5, 0), _q.setFromEuler(_e.set(0, 0, -a)), _one), dead); this._put(this.jaw2, this.gunAt, _m.compose(_p.set(-1.45, -5.5, 0), _q.setFromEuler(_e.set(0, 0, a)), _one), dead); }
    if (seen) for (const q of [1, -1]) for (let i = 0; i < 3; i++) { const [y, z, k] = WHEELS[i]; this._put(this.gear, this.heartAt, _m.compose(_p.set(q * 2.75, y, z), _q.setFromEuler(_e.set(st.wheels[i], 0, 0)), _s.setScalar(k)), 1.25); }
    for (let i = 0; i < ENGINES.length; i++) {
      const c = ENGINES[i], alive = lit(FIRES[i]), body = cars[c.i], o = ease(clamp(st.wings[i])); this._put(this.wing, body, _m.compose(_p.set(7.4, 15.4, c.mid), _q.setFromEuler(_e.set(0, 0, -(alive ? o * 1.85 : 2.3))), _one), alive || 0.4); this._put(this.wing2, body, _m.compose(_p.set(-7.4, 15.4, c.mid), _q.setFromEuler(_e.set(0, 0, alive ? o * 1.85 : 1.1)), _one), alive || 0.4);
      if (!st.near) continue; for (const s of [1, -1]) { for (let k = 0; k < 3; k++) this._put(this.drive, body, _m.compose(_p.set(s * 13.1, 4.2, c.mid + (k - 1) * 6.6), _q.setFromEuler(_e.set(s > 0 ? st.roll : -st.roll, s > 0 ? 0 : Math.PI, 0)), _one), 1); const r = st.roll; this._put(this.rod, body, _m.compose(_p.set(s * 14.2, 4.2 + 2 * Math.cos(r), c.mid + 2 * Math.sin(r)), _q.setFromEuler(_e.set(0, s > 0 ? 0 : Math.PI, 0)), _one), 1); }
    }
    for (let i = 0; i < TURRETS.length; i++) { const p = TURRETS[i], s = lit(p), [h, v] = st.aim[i], body = cars[p.half]; this._put(this.house, body, _m.compose(_p.fromArray(p.at), _q.setFromEuler(_e.set(0, h, s ? 0 : 0.13)), s ? _one : _flat), s || 0.14); this._put(this.barrels, body, _m.compose(_p.set(p.at[0], p.at[1] + (s ? 1.2 : -0.6), p.at[2]), _q.setFromEuler(_e.set(s ? Math.min(v, 0.95) : -0.16, h, 0)), _one), s || 0.14); }
    for (let i = 0; i < TOWERS.length; i++) { const p = TOWERS[i], s = lit(p); this._put(this.arm, cars[p.half], _m.compose(_p.set(p.at[0], p.at[1] + (i ? 0.6 : 3.2) - (s ? 0 : 1), p.at[2]), _q.setFromEuler(_e.set(0, st.towers[i], s ? 0 : 0.5)), _one), s || 0.2); }
    for (const m of this.pieces) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
}
// its clock's wheels: how high, how far along, how large
const WHEELS = [[0, -3.1, 1], [0, 4.7, 0.74], [4.6, 1.6, 0.5]];
void _left; void buildKeeper;
