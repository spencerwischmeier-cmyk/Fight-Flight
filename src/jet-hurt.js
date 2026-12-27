// Battle damage in the paint of the player's own aircraft: round every hole the paint is burnt away, further out it has
// browned and blistered down to primer and bare metal, soot is dragged back over the skin by the airflow, splinters have
// scratched it, and from some holes oil runs. Worked out where the skin is drawn, from a few balls in the body's space
// (`uWound`: x, y, z and size) and four reads of the game's own noise: nothing is repainted, no sheet is added, and a whole
// aircraft pays for one question (`uHurt`). The holes themselves are the shape's (HURT_SPOTS, the same places); jet.js
// joins the two in withScorch. The numbers' side is plain sums, tested in tools/lookhurttest.node.mjs.
import * as THREE from 'three';
import { HURT_SPOTS } from './aircraft/hurt-spots.js';

export const WOUNDS = 8;                     // how many the shader looks at
// how much damage (0 to 1) brings on the places of stage 1, 2 and 3 (as `hurtStage` in src/aircraft/hurt.js cuts the holes)
export const STAGE_AT = [0, 0.2, 0.48, 0.74];

export const HURT_PARS = /* glsl */`
uniform float uHurt; uniform vec4 uWound[${WOUNDS}];
varying vec3 vHurtAt;`;
// (needs skinAt, metres on the sheet with y along the airflow, and uGrain: SKIN in jet.js)
export const HURT = /* glsl */`
float hurtSoot = 0.0, hurtTorn = 0.0, hurtOil = 0.0;
if (uHurt > 0.01) {
  vec4 rag = texture2D(uGrain, skinAt * vec2(0.83, 0.61)), run = texture2D(uGrain, skinAt * vec2(0.53, 0.052) + 0.37);
  vec4 nick = texture2D(uGrain, skinAt * vec2(2.7, 0.9) + 0.61), fine = texture2D(uGrain, skinAt * vec2(1.9, 0.11) + 0.13);
  float burnt = 0.0, heat = 0.0, drag = 0.0, near = 0.0;
  for (int i = 0; i < ${WOUNDS}; i++) {
    float r = abs(uWound[i].w);
    if (r < 0.02) continue;
    // everything in sizes of the hole; z runs back along the aircraft, as the air does
    vec3 d = (vHurtAt - uWound[i].xyz) / r;
    float side = length(d.xy), back = max(d.z, 0.0);
    if (d.z < -6.4 || side > max(7.0, 3.6 + 0.228 * back)) continue;      // (round 23: so far off to the side, or so far ahead of it, every sum below comes to nothing, whatever the noise says: most of the skin, for most of the holes)
    float egg = length(vec2(side, d.z > 0.0 ? d.z * 0.5 : d.z * 1.1));
    float torn = egg + (rag.r - 0.5) * 2.8 + (nick.g - 0.5) * 1.3;
    burnt = max(burnt, 1.0 - smoothstep(0.9, 1.75, torn));
    heat = max(heat, 1.0 - smoothstep(1.2, 2.6, torn));
    near = max(near, 1.0 - smoothstep(2.0, 7.0, egg));
    // the soot: as wide as the hole, a little wider further back, frayed at its sides, gone after some six metres
    float len = back * r, wide = side * r / (r * 0.95 + len * 0.06) + (fine.r - 0.5) * 2.9 + (run.r - 0.5) * 1.6;
    drag += smoothstep(-0.9, 1.0, d.z) * exp(-len * 0.33) * (1.0 - smoothstep(0.0, 1.5, wide));
    // oil: thin runs from the lower lip of the hole, dark and wet
    if (uWound[i].w < 0.0) hurtOil = max(hurtOil, smoothstep(0.4, 1.2, d.z) * (1.0 - smoothstep(0.6, 5.5, len + fine.r * 4.0)) * (1.0 - smoothstep(0.45, 0.55, side * 0.35 + (0.62 - fine.g) * 3.4)));
  }
  // the paint browns, then lifts: primer shows first, and bare metal in the middle of each blister
  float lift = nick.g * 0.45 + rag.b * 0.4 + heat * 0.34, some = step(0.02, heat);
  float primer = smoothstep(0.71, 0.735, lift) * some;
  hurtTorn = smoothstep(0.775, 0.80, lift) * some;
  // scratches from flying splinters: thin, along the airflow
  hurtTorn = max(hurtTorn, (1.0 - smoothstep(0.012, 0.045, fine.b)) * smoothstep(0.35, 0.75, near + (rag.g - 0.5) * 1.6) * 0.75);
  // and the whole machine is dirtier the more it has been through
  float haze = smoothstep(0.46, 0.8, run.g * 0.6 + rag.r * 0.4 + uHurt * 0.1) * uHurt * 0.24;
  hurtSoot = max(burnt, 1.0 - exp(-5.5 * drag * max(0.0, 0.2 + 2.4 * (fine.g - 0.25))));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.27, 0.215, 0.17), heat * 0.92);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.092, 0.05), primer * 0.7);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.365, 0.36), hurtTorn * 0.8);
  hurtTorn *= 1.0 - burnt;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.009, 0.0082, 0.0078), max(max(hurtSoot * (1.0 - 0.4 * hurtTorn), haze), burnt) * 0.95);
  hurtOil *= 1.0 - burnt;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.022, 0.014, 0.008), hurtOil * 0.85);
}`;
// what the same marks do to roughness and to metal; and the ribs and torn edges inside a hole (the burnt-metal patch of the sheet, which
// withRibs in hurt.js has just made pale): scorched in clouds, so they are not cleaner than the skin round them
export const HURT_ROUGH = 'if (uHurt > 0.01 && vNormalMapUv.y > 0.952 && vNormalMapUv.x > 0.832 && vNormalMapUv.x < 0.878) { vec4 fire = textureLod(uGrain, vHurtAt.xz * vec2(1.7, 1.3) + vHurtAt.y * 2.1, 0.0); diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.62, 0.62, 0.5), vec3(0.018, 0.015, 0.013), 0.92 * smoothstep(0.36, 0.6, fire.r * 0.65 + fire.g * 0.35)); hurtSoot = 0.5; hurtOil = 0.0; }\n' + 'if (uHurt > 0.01) { roughnessFactor = mix(mix(roughnessFactor, 0.42, hurtTorn), 0.95, hurtSoot * (1.0 - 0.6 * hurtTorn)); roughnessFactor = mix(roughnessFactor, 0.2, hurtOil * 0.85); }';
export const HURT_METAL = 'if (uHurt > 0.01) metalnessFactor = mix(mix(metalnessFactor, 0.85, hurtTorn), 0.0, max(hurtSoot * (1.0 - 0.6 * hurtTorn), hurtOil));';

const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The skin's damage: `value` (0 to 1) and `wounds` are what the shader reads. fit(spots) when an aircraft goes on,
// show(damage, dt, side) every frame. No soot without a hole: a place burns when its stage has come, as the holes are cut
// (hurtStage in src/aircraft/hurt.js), over a third of a second; a fresh aircraft is clean at once. `side`: -1 when the shape
// has opened its holes on the other side (jet.hurtSide), all else as the table has it.
export class Hurt {
  constructor(value = 0) {
    this.value = 0;
    this.wounds = { value: Array.from({ length: WOUNDS }, () => new THREE.Vector4(0, 0, 0, 0)) };
    this.spots = []; this.open = new Float32Array(WOUNDS); this.side = 1;
    this.shown = -1;
    if (value) this.show(value, 9);
  }
  // spots: [{ at: [x, y, z], r, stage, oil }]; the first of each stage are kept if there are too many
  fit(spots) {
    const all = (Array.isArray(spots) ? spots : []).filter(s => s?.at?.length === 3 && s.at.every(Number.isFinite) && s.r > 0);
    this.spots = all.map((s, i) => [s, i]).sort((a, b) => (a[0].stage ?? 1) - (b[0].stage ?? 1) || a[1] - b[1]).slice(0, WOUNDS).map(x => x[0]);
    for (let i = 0; i < WOUNDS; i++) { const s = this.spots[i]; this.wounds.value[i].set((s?.at[0] ?? 0) * this.side, s?.at[1] ?? 0, s?.at[2] ?? 0, 0); }
    this.open.fill(0); this.shown = -1;
    this._size();
  }
  show(damage, dt, side = 1) {
    const v = this.value, still = !(dt > 0) || dt > 0.25;      // (a still picture: all there at once)
    this.value = damage < v ? damage : Math.min(damage, v + dt * 1.5); if (still) this.value = damage;
    let moving = this.value !== this.shown;
    for (let i = 0; i < this.spots.length; i++) {
      const to = damage > 0 && damage >= STAGE_AT[Math.min(3, Math.max(1, this.spots[i].stage ?? 1))] - 1e-6 ? 1 : 0, o = this.open[i];
      if (o !== to) { this.open[i] = to && !still ? Math.min(1, o + dt * 3) : to; moving = true; }
    }
    side = side === -1 ? -1 : 1;
    if (side !== this.side) { this.side = side; for (let i = 0; i < this.spots.length; i++) this.wounds.value[i].x = this.spots[i].at[0] * side; }
    if (moving) this._size();
  }
  _size() {
    this.shown = this.value;
    for (let i = 0; i < this.spots.length; i++) {
      const s = this.spots[i], on = STAGE_AT[Math.min(3, Math.max(1, s.stage ?? 1))];
      // (and it spreads a little more after)
      const o = this.open[i], k = o * o * (3 - 2 * o) * (0.85 + 0.35 * step(on, on + 0.4, this.value));
      this.wounds.value[i].w = s.r * k * (s.oil ? -1 : 1);
    }
  }
}

// Where an aircraft is hit: the shape's own table, or, for one that has none, places found on it: [across as a share
// of the half span, along as a share of the wing's depth there, size in metres, stage, oil].
const GUESS = [[0.46, 0.55, 0.17, 1], [-0.24, 0.8, 0.14, 1], [-0.62, 0.45, 0.2, 2], [0.2, 0.3, 0.16, 2, true], [0.72, 0.5, 0.17, 3], [-0.36, 0.28, 0.22, 3]];
const guessed = new WeakMap();
export function guessSpots(model) {
  if (guessed.has(model)) return guessed.get(model);
  const out = [], box = model?.size?.box, half = box ? box.max.x : 0;
  const geos = [[model?.parts?.skin, null], ...(model?.movers ?? []).filter(m => (m.material ?? 'skin') === 'skin').map(m => [m.geo, m.rest])];
  // the top of the skin over (x, z), and how far the wing runs fore and aft at x
  const over = (x, z) => {
    let y = -1e9;
    for (const [g, at] of geos) {
      const p = g?.attributes?.position, ix = g?.index;
      if (!p) continue;
      const X = x - (at?.x ?? 0), Z = z - (at?.z ?? 0), n = ix ? ix.count : p.count;
      for (let i = 0; i + 2 < n; i += 3) {
        const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
        const ax = p.getX(a) - X, az = p.getZ(a) - Z, bx = p.getX(b) - X, bz = p.getZ(b) - Z, cx = p.getX(c) - X, cz = p.getZ(c) - Z;
        const u = bx * cz - bz * cx, v = cx * az - cz * ax, w = ax * bz - az * bx, s = u + v + w;
        if (Math.abs(s) < 1e-9 || u * s < 0 || v * s < 0 || w * s < 0) continue;
        y = Math.max(y, (u * p.getY(a) + v * p.getY(b) + w * p.getY(c)) / s + (at?.y ?? 0));
      }
    }
    return y;
  };
  const W = model?.paint?.wingFull ?? model?.paint?.WING;
  if (half && Array.isArray(W)) for (const [u, k, r, stage, oil] of GUESS) {
    const x = Math.abs(u) * half, zs = [];
    for (let i = 0; i < W.length; i++) { const a = W[i], b = W[(i + 1) % W.length]; if ((a[0] - x) * (b[0] - x) < 0) zs.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); }
    if (zs.length < 2) continue;
    const z = Math.min(...zs) + (Math.max(...zs) - Math.min(...zs)) * k, y = over(x * Math.sign(u), z);
    if (y > -1e8) out.push({ at: [x * Math.sign(u), y, z], n: [0, 1, 0], r, stage, oil: !!oil });
  }
  if (model) guessed.set(model, out);
  return out;
}
// (a panel gone from the back and a door hanging below are where the pipes run: oil comes from those)
export const hurtSpots = model => (HURT_SPOTS[model?.id] ?? guessSpots(model)).map(s => ({ ...s, oil: s.oil ?? (s.kind === 'panel' || s.kind === 'door') }));

// ---------------------------------------------------------------- the others' aircraft
// Enemies and friends seen close (foe-look.js, friend-shape.js): the same soot on shapes that have no sheets and no noise to read.
// Two places, on the side it was hit: a hole burnt in the wing, and the tail, where the smoke comes out (hits.js); scorched, streaked
// back by the air, spreading as its life goes. One number an aircraft: how hurt, its sign the side. A whole one asks one question.
//   uScar  x, z and size of the place on the wing, and where the tail ends: scarOf(geometry, the badge's x, z and size)
export const FAR_SOOT_PARS = /* glsl */`
uniform vec4 uScar; float farGlow = 0.0;
float sootHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float sootNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(sootHash(i), sootHash(i + vec2(1.0, 0.0)), f.x), mix(sootHash(i + vec2(0.0, 1.0)), sootHash(i + 1.0), f.x), f.y); }
// how black it is there (px: a pixel in metres)
float farSoot(vec3 at, float hurt, float px) {
  float k = abs(hurt), x = hurt < 0.0 ? -at.x : at.x, big = max(uScar.z, 0.4);
  vec2 on = vec2(x + at.y * 0.7, at.z);
  float rag = sootNoise(on * vec2(1.7, 1.1) / big + 3.0) - 0.5, fine = (sootNoise(on * vec2(4.6, 0.5) + 17.0) - 0.5) * clamp(1.4 - px * 7.0, 0.0, 1.0);
  // the wing: a ragged hole, and what is dragged back from it
  vec2 d = vec2(x - uScar.x, at.z - uScar.y) / big; float open = smoothstep(0.12, 0.6, k), back = max(d.y, 0.0);
  float edge = length(vec2(d.x, d.y > 0.0 ? d.y * 0.62 : d.y * 1.15)) / (0.35 + 0.65 * open) + rag * 0.75 + fine * 0.45, hole = 1.0 - smoothstep(0.42, 0.6, edge);
  // past half its life it burns: the hole's torn edge glows in patches (round 14)
  farGlow = smoothstep(0.45, 0.85, k) * smoothstep(0.24, 0.46, edge) * (1.0 - smoothstep(0.46, 0.58, edge)) * smoothstep(0.46, 0.80, mix(0.62, sootNoise(on * 5.5 + 9.0), clamp(1.4 - px * 7.0, 0.0, 1.0)));
  float brown = 1.0 - smoothstep(0.5, 1.25, length(vec2(d.x, d.y * 0.7)) / (0.4 + 0.75 * open) + rag * 0.9 + fine * 0.3);
  float run = smoothstep(-0.2, 0.4, d.y) * exp(-back * 0.26 / (0.35 + open)) * (1.0 - smoothstep(0.35, 1.1, abs(d.x) / (0.7 + 0.1 * back) + fine * 1.3 + rag * 0.5));
  // the tail: from the pipe forward, further the worse it is
  float reach = uScar.w * (0.12 + 0.62 * smoothstep(0.3, 1.0, k)), near = 1.0 - smoothstep(0.8, 1.9, abs(x - 0.35) / big);
  float tail = smoothstep(uScar.w - reach, uScar.w - reach * 0.2, at.z + rag * 1.7 * big + fine * 1.6) * near * smoothstep(0.24, 0.5, k);
  return clamp(max(hole, 1.0 - (1.0 - brown * 0.6) * (1.0 - run * 0.92) * (1.0 - tail * 0.88)), 0.0, 1.0) * smoothstep(0.08, 0.24, k);
}`;
// (`sooty`: the number; `px`: worked out just before)
export const FAR_SOOT = 'if (abs(sooty) > 0.08) { sootAt = farSoot(vBody.xyz, sooty, px); diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.0), vec3(0.66, 0.58, 0.5), sootAt), vec3(0.011, 0.01, 0.0095), sootAt * 0.94); totalEmissiveRadiance += vec3(2.6, 0.42, 0.035) * farGlow; }';
export function scarOf(geo, x, z, r) {
  const P = geo.attributes.position; let end = -1e9, half = 0;
  for (let i = 0; i < P.count; i++) half = Math.max(half, P.getX(i));
  for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < half * 0.22) end = Math.max(end, P.getZ(i));
  return P.count && half > 0 ? [x * 0.72, z + r * 0.35, r * 1.6, end] : [x, z, r, 99];
}
// How hurt, 0 to 1, with the side as its sign. `keep`: something of that aircraft's own to remember the side in: it is burnt
// where it was first hit, whichever way it turns after.
export function sootOf(e, keep) {
  const k = !e.alive ? 1 : e.maxHp > 0 ? Math.min(1, Math.max(0, 1 - e.hp / e.maxHp)) : 0;
  if (k < 0.02) { keep.scar = 0; return 0; }
  keep.scar ||= e.side < 0 ? 1 : -1;
  return k * keep.scar;
}
